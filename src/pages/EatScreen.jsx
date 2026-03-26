import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { RESTAURANTS, NUDGE_RULES } from "../data/dummyData";
import { getEatRecommendation } from "../utils/aiEngine";
import { computeUserProfile, computeDishLevelScores, computeMoodCorrelations, buildPreOrderPrediction } from "../utils/inferProfile";
import { getLiveDeviceContext, SLOT_LABELS, SLOT_MEAL, SLOT_ICON, describeBodyState, timeGreeting } from "../utils/timeContext";
import { getInsight } from "../utils/profileStore";
import ConditionsBar from "../components/ConditionsBar";

function getContextualPrompts(weather, orders, device, person, profile) {
  const { slot, isLateNight, isHungry } = device;
  const mealLabel = SLOT_MEAL[slot];
  const weekNum   = Math.ceil(new Date().getDate()/7);
  const rated     = orders.filter(o=>o.moodScore!=null).length;
  const prompts   = [];
  const name      = person.name;

  if (weather?.aqi>100) prompts.push({ label:`AQI ${weather.aqi} for ${name} 🌬️`, q:`AQI is ${weather.aqi} — what should ${name} eat for ${mealLabel} to protect their immune system?` });

  const slotPrompts = {
    morning:    { label:`Best breakfast for ${name} 🌅`, q:`What's the best breakfast for ${name} right now based on their data?` },
    lunch:      { label:`Best lunch for ${name} 🍱`, q:`What should ${name} order for lunch right now?` },
    afternoon:  { label:`Afternoon meal for ${name} 🌤️`, q:`${name} is hungry in the afternoon — what's a light but satisfying option?` },
    evening:    { label:`Dinner for ${name} 🌆`, q:`What should ${name} order for dinner based on their mood data?` },
    late_night: { label:`Light late meal for ${name} 🌙`, q:`It's late — what's the lightest option for ${name} that won't affect their morning?` },
    midnight:   { label:`Very light for ${name} 🌑`, q:`Very late — what's the lightest possible option for ${name}?` },
  };
  if (slotPrompts[slot]) prompts.push(slotPrompts[slot]);

  if (weekNum>=3) prompts.push({ label:`Budget this week 💰`, q:`Week ${weekNum} — best nutrition for ${name}'s budget right now?` });
  if (rated>=5)   prompts.push({ label:`${name}'s best choice 🏆`, q:`Based on ${name}'s mood data, what's the best thing to order right now?` });

  prompts.push({ label:"Big day tomorrow 🎯", q:`${name} has an important day tomorrow — what to eat now for the best morning?` });

  if (profile.sensitivities.sodium) prompts.push({ label:`Low sodium for ${name} 🧂`, q:`${name} is sodium-sensitive — what are the lowest-sodium options right now?` });
  if (profile.isElderly)            prompts.push({ label:`Easy digestion for ${name} 👴`, q:`What's the lightest, easiest-to-digest option for ${name} right now?` });
  if (profile.isDiabetic)           prompts.push({ label:`Blood sugar safe for ${name} 🩺`, q:`${name} is diabetic — what options are safe for blood sugar right now?` });
  if (weather?.aqi>60)              prompts.push({ label:`Immunity for ${name} 🛡️`, q:`What food boosts ${name}'s immunity given AQI ${weather.aqi} right now?` });

  return prompts.slice(0,6);
}

// ── Active nudge rules ────────────────────────────────────────────────────────
function useActiveNudges(orders) {
  return useMemo(() => {
    return NUDGE_RULES
      .filter(r => { try { return r.check(orders); } catch { return false; } })
      .map(r => {
        const matchCount = orders.slice(0,14).filter(o =>
          r.id === "sodium_streak" ? (() => { const rest=RESTAURANTS.find(x=>x.id===o.restaurantId); return rest?.sodiumLevel==="very-high"||rest?.sodiumLevel==="high"; })() :
          r.id === "behrouz_cycle" ? (o.restaurantId==="r2" && parseInt(o.time)>=22) :
          r.id === "late_night_pattern" ? parseInt(o.time) >= 22 :
          r.id === "variety_low" ? false :
          r.id === "wholesome_streak" ? ["r1","r3","r8"].includes(o.restaurantId) :
          false
        ).length;
        return { ...r, title: r.title(matchCount||""), isPositive: r.id === "wholesome_streak" };
      });
  }, [orders]); // eslint-disable-line
}

function ActiveNudge({ nudge }) {
  const [exp, setExp] = useState(false);
  const rec  = nudge.suggestion;
  const rest = rec ? RESTAURANTS.find(r=>r.id===rec.restaurantId) : null;
  const color = nudge.isPositive ? "var(--green)" : "var(--amber)";
  const bg    = nudge.isPositive ? "var(--green-bg)" : "var(--amber-bg)";
  const border= nudge.isPositive ? "rgba(22,163,74,0.2)" : "rgba(217,119,6,0.2)";

  return (
    <div style={{marginBottom:8,padding:"11px 13px",background:bg,borderRadius:12,border:`0.5px solid ${border}`}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:4}}>
        <p style={{fontSize:12,fontWeight:700,color}}>{nudge.isPositive?"✦":nudge.id==="sodium_streak"||nudge.id==="behrouz_cycle"?"⚠":"📊"} {nudge.title}</p>
        <button onClick={()=>setExp(v=>!v)} style={{fontSize:10,color:"var(--t3)",background:"none",border:"none",cursor:"pointer",padding:0}}>{exp?"▲":"details ▼"}</button>
      </div>
      {exp && (
        <div className="slide-down">
          <p style={{fontSize:12,color:"var(--t2)",lineHeight:1.65,marginBottom:8}}>{nudge.why}</p>
          {!nudge.isPositive && <p style={{fontSize:11,color:"var(--t2)",fontStyle:"italic",marginBottom:8,lineHeight:1.55}}>{nudge.whatHappensMore}</p>}
          {rec && rest && (
            <div style={{padding:"9px 11px",background:"var(--surface)",borderRadius:10,border:"0.5px solid var(--border2)"}}>
              <p style={{fontSize:10,fontWeight:700,color:"var(--bodyos)",marginBottom:4,textTransform:"uppercase",letterSpacing:0.5}}>Try instead</p>
              <p style={{fontSize:13,fontWeight:700,color:"var(--t1)",marginBottom:1}}>{rest.emoji} {rec.dish}</p>
              <p style={{fontSize:11,color:"var(--t3)",marginBottom:3}}>{rest.name}</p>
              <p style={{fontSize:12,color:"var(--bodyos)",fontWeight:500}}>{rec.reason}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ProfileBanner({ profile, person, orders }) {
  const [expanded, setExpanded] = useState(false);
  const rated      = orders.filter(o=>o.moodScore!=null).length;
  const correlations= computeMoodCorrelations(orders);
  const best  = correlations[0];
  const worst = correlations[correlations.length-1];
  const nudges = useActiveNudges(orders);
  if (rated < 2 && !profile.isElderly && !profile.isDiabetic && nudges.length === 0) return null;

  return (
    <div style={{margin:"10px 16px 0"}}>
      <div onClick={()=>setExpanded(v=>!v)} style={{padding:"11px 13px",background:"var(--blight)",borderRadius:12,border:"0.5px solid rgba(26,107,74,0.2)",cursor:"pointer"}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
          <div style={{display:"flex",alignItems:"center",gap:6}}>
            <span style={{fontSize:13}}>{profile.goal.emoji}</span>
            <div>
              <p style={{fontSize:12,fontWeight:700,color:"var(--bodyos)",lineHeight:1.1}}>{person.name} · {profile.goal.label}</p>
              <p style={{fontSize:10,color:"var(--t3)",lineHeight:1.2}}>{profile.dietType.label} · {profile.persona.label} · {rated} ratings</p>
            </div>
          </div>
          <div style={{display:"flex",alignItems:"center",gap:6}}>
            <span style={{fontSize:10,fontWeight:600,color:profile.modelStrength==="strong"?"var(--green)":profile.modelStrength==="building"?"var(--amber)":"var(--t3)",background:profile.modelStrength==="strong"?"var(--green-bg)":profile.modelStrength==="building"?"var(--amber-bg)":"var(--s2)",padding:"2px 7px",borderRadius:10}}>{profile.modelStrength==="strong"?"Model active":profile.modelStrength==="building"?"Building":profile.modelStrength==="early"?"Early data":"No data"}</span>
            <span style={{fontSize:12,color:"var(--t3)",transform:expanded?"rotate(180deg)":"none",transition:"transform .2s"}}>▾</span>
          </div>
        </div>
      </div>

      {expanded&&(
        <div style={{background:"var(--surface)",border:"0.5px solid rgba(26,107,74,0.15)",borderTop:"none",borderRadius:"0 0 12px 12px",padding:"10px 13px"}} className="slide-down">
          {profile.isElderly&&<div style={{padding:"8px 10px",background:"var(--amber-bg)",borderRadius:9,marginBottom:7,border:"0.5px solid rgba(217,119,6,0.18)"}}><p style={{fontSize:12,color:"var(--amber)",fontWeight:600}}>⚠ Elderly profile — light, low-sodium, easy digestion priority always.</p></div>}
          {profile.isDiabetic&&<div style={{padding:"8px 10px",background:"var(--red-bg)",borderRadius:9,marginBottom:7,border:"0.5px solid rgba(220,38,38,0.18)"}}><p style={{fontSize:12,color:"var(--red)",fontWeight:600}}>⚠ Diabetic — low GI, high fibre, no sugar spikes.</p></div>}
          {profile.specialNotes&&<div style={{padding:"8px 10px",background:"var(--s2)",borderRadius:9,marginBottom:7}}><p style={{fontSize:11,color:"var(--t2)"}}>Notes: {profile.specialNotes}</p></div>}
          <div style={{display:"flex",gap:8,marginBottom:7}}>
            {best&&<div style={{flex:1,padding:"8px 10px",background:"var(--green-bg)",borderRadius:10,border:"0.5px solid rgba(22,163,74,0.18)"}}><p style={{fontSize:9,fontWeight:700,color:"var(--green)",textTransform:"uppercase",letterSpacing:0.5,marginBottom:2}}>Best</p><p style={{fontSize:12,fontWeight:700,color:"var(--t1)"}}>{best.emoji} {best.name}</p><p style={{fontSize:10,color:"var(--green)"}}>{best.avg}/5 mood</p></div>}
            {worst&&worst.id!==best?.id&&worst.avg<3&&<div style={{flex:1,padding:"8px 10px",background:"var(--red-bg)",borderRadius:10,border:"0.5px solid rgba(220,38,38,0.18)"}}><p style={{fontSize:9,fontWeight:700,color:"var(--red)",textTransform:"uppercase",letterSpacing:0.5,marginBottom:2}}>Avoid</p><p style={{fontSize:12,fontWeight:700,color:"var(--t1)"}}>{worst.emoji} {worst.name}</p><p style={{fontSize:10,color:"var(--red)"}}>{worst.avg}/5 mood</p></div>}
          </div>
          {/* Detected sensitivities */}
          {(profile.sensitivities.sodium||profile.sensitivities.lateNight||profile.sensitivities.heavyMeals||profile.sensitivities.dairy||profile.sensitivities.spice)&&(
            <div style={{padding:"8px 10px",background:"var(--blue-bg,#EFF6FF)",borderRadius:9,marginBottom:7,border:"0.5px solid rgba(29,78,216,0.15)"}}>
              <p style={{fontSize:10,fontWeight:700,color:"var(--blue,#1D4ED8)",marginBottom:3,textTransform:"uppercase",letterSpacing:0.5}}>Detected sensitivities</p>
              <div style={{display:"flex",flexWrap:"wrap",gap:4}}>
                {profile.sensitivities.sodium && <span style={{fontSize:10,fontWeight:600,padding:"2px 7px",borderRadius:20,background:"var(--red-bg)",color:"var(--red)"}}>🧂 Sodium</span>}
                {profile.sensitivities.lateNight && <span style={{fontSize:10,fontWeight:600,padding:"2px 7px",borderRadius:20,background:"var(--amber-bg)",color:"var(--amber)"}}>🌙 Late-night</span>}
                {profile.sensitivities.heavyMeals && <span style={{fontSize:10,fontWeight:600,padding:"2px 7px",borderRadius:20,background:"var(--amber-bg)",color:"var(--amber)"}}>🍖 Heavy meals</span>}
                {profile.sensitivities.dairy && <span style={{fontSize:10,fontWeight:600,padding:"2px 7px",borderRadius:20,background:"var(--s2)",color:"var(--t2)"}}>🥛 Dairy</span>}
                {profile.sensitivities.spice && <span style={{fontSize:10,fontWeight:600,padding:"2px 7px",borderRadius:20,background:"var(--s2)",color:"var(--t2)"}}>🌶 Spice</span>}
              </div>
            </div>
          )}
          {/* Stats strip */}
          {profile.stats.rated >= 5 && (
            <div style={{display:"flex",gap:8,marginBottom:7,flexWrap:"wrap"}}>
              <div style={{padding:"6px 10px",background:"var(--s2)",borderRadius:9,textAlign:"center"}}>
                <p style={{fontSize:14,fontWeight:800,color:"var(--t1)",lineHeight:1}}>{profile.stats.rated}</p>
                <p style={{fontSize:9,color:"var(--t3)",lineHeight:1.2}}>ratings</p>
              </div>
              <div style={{padding:"6px 10px",background:profile.stats.highSodiumPct>40?"var(--red-bg)":"var(--s2)",borderRadius:9,textAlign:"center"}}>
                <p style={{fontSize:14,fontWeight:800,color:profile.stats.highSodiumPct>40?"var(--red)":"var(--t1)",lineHeight:1}}>{profile.stats.highSodiumPct}%</p>
                <p style={{fontSize:9,color:"var(--t3)",lineHeight:1.2}}>high-sodium</p>
              </div>
              <div style={{padding:"6px 10px",background:profile.stats.lateNightPct>30?"var(--amber-bg)":"var(--s2)",borderRadius:9,textAlign:"center"}}>
                <p style={{fontSize:14,fontWeight:800,color:profile.stats.lateNightPct>30?"var(--amber)":"var(--t1)",lineHeight:1}}>{profile.stats.lateNightPct}%</p>
                <p style={{fontSize:9,color:"var(--t3)",lineHeight:1.2}}>late-night</p>
              </div>
              <div style={{padding:"6px 10px",background:"var(--s2)",borderRadius:9,textAlign:"center"}}>
                <p style={{fontSize:14,fontWeight:800,color:"var(--t1)",lineHeight:1}}>{profile.stats.uniqueRests}</p>
                <p style={{fontSize:9,color:"var(--t3)",lineHeight:1.2}}>restaurants</p>
              </div>
            </div>
          )}
          {profile.gaps.length>0&&<div style={{padding:"8px 10px",background:"var(--amber-bg)",borderRadius:9,border:"0.5px solid rgba(217,119,6,0.15)"}}><p style={{fontSize:11,color:"var(--amber)",fontWeight:600}}>Nutritional gaps: {profile.gaps.map(g=>g.category).join(", ")}</p></div>}
          {profile.trends&&(
            <div style={{marginTop:6}}>
              <p style={{fontSize:11,color:profile.trends.isImproving?"var(--green)":"var(--red)",fontWeight:600,marginBottom:profile.trends.lateNightTrend>1||profile.trends.sodiumTrend>1?4:0}}>
                {profile.trends.isImproving?"↑ Mood improving this week":"↓ Mood declining this week"} — {profile.trends.thisWeekMood}/5 vs {profile.trends.lastWeekMood}/5
              </p>
              {profile.trends.lateNightTrend > 1 && <p style={{fontSize:11,color:"var(--amber)"}}>⚠ {profile.trends.lateNightTrend} more late-night orders this week vs last</p>}
              {profile.trends.sodiumTrend > 1 && <p style={{fontSize:11,color:"var(--red)"}}>⚠ {profile.trends.sodiumTrend} more high-sodium orders this week vs last</p>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function WeeklyInsightCard({ person, orders, onGoToWeekPlan }) {
  const rated = orders.filter(o=>o.moodScore!=null).length;
  if (rated < 5) return null;
  return (
    <div style={{margin:"10px 16px 0"}}>
      <button onClick={onGoToWeekPlan} style={{width:"100%",padding:"11px 14px",background:"var(--surface)",border:"0.5px solid var(--border2)",borderRadius:13,boxShadow:"var(--sh1)",display:"flex",alignItems:"center",gap:10,cursor:"pointer",fontFamily:"var(--sans)",textAlign:"left"}}>
        <span style={{fontSize:22}}>📅</span>
        <div style={{flex:1}}>
          <p style={{fontSize:13,fontWeight:700,color:"var(--t1)",marginBottom:1}}>{person.name}'s week plan</p>
          <p style={{fontSize:11,color:"var(--t3)"}}>AI day-by-day food forecast from {rated} mood ratings</p>
        </div>
        <span style={{fontSize:16,color:"var(--t3)"}}>›</span>
      </button>
    </div>
  );
}

function DishChip({ d, orders, bodySignals }) {
  const score = d.dishAvg || d.restMoodAvg;
  const col = score>=4?"var(--green)":score&&score<=2.5?"var(--red)":"var(--t3)";
  const bg  = score>=4?"var(--green-bg)":score&&score<=2.5?"var(--red-bg)":"var(--s2)";
  const rest = RESTAURANTS.find(r=>r.id===d.restaurantId);
  const pred = useMemo(()=>{
    if(!orders||!rest) return null;
    const dishObj = rest?.dishes?.find(dish=>dish.name===d.dish) || {cal:d.cal,sodium:d.sodium,name:d.dish};
    return buildPreOrderPrediction(orders, dishObj, rest, bodySignals);
  },[d.restaurantId,d.dish,orders?.length,bodySignals?.sleep]); // eslint-disable-line
  const showPred = pred && pred.sampleSize >= 3;
  const predColor = pred?.isGood?"var(--green)":pred?.isRisk?"var(--red)":"var(--amber)";
  const predBg    = pred?.isGood?"var(--green-bg)":pred?.isRisk?"var(--red-bg)":"var(--amber-bg)";
  return (
    <div style={{flexShrink:0,width:168,background:"var(--surface)",border:`0.5px solid ${showPred&&pred.isRisk?"rgba(220,38,38,0.3)":showPred&&pred.isGood?"rgba(22,163,74,0.3)":"var(--border2)"}`,borderRadius:12,padding:"11px 12px",boxShadow:"var(--sh1)"}}>
      <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:5}}>
        <span style={{fontSize:20}}>{d.emoji}</span>
        {score&&<span style={{fontSize:10,fontWeight:700,color:col,background:bg,padding:"2px 6px",borderRadius:8}}>★ {score}</span>}
      </div>
      <p style={{fontSize:13,fontWeight:700,color:"var(--t1)",marginBottom:1,lineHeight:1.3}}>{d.dish}</p>
      <p style={{fontSize:11,color:"var(--t3)",marginBottom:5}}>{d.restaurantName} · {d.deliveryMins}m</p>
      {showPred&&(
        <div title={`Based on ${pred.sampleSize} similar situations. Confidence = how consistently this pattern repeats.`}
          style={{padding:"5px 8px",background:predBg,borderRadius:8,marginBottom:5,border:`0.5px solid ${pred.isGood?"rgba(22,163,74,0.2)":"rgba(220,38,38,0.15)"}`,cursor:"help"}}>
          <p style={{fontSize:10,fontWeight:700,color:predColor,lineHeight:1.2}}>{pred.emoji} Tomorrow: {pred.predicted}/5 · {pred.confidence}%</p>
        </div>
      )}
      <div style={{display:"flex",gap:4,flexWrap:"wrap"}}>
        <span style={{fontSize:9,fontWeight:600,color:"var(--t3)",background:"var(--s2)",padding:"1px 6px",borderRadius:6}}>{d.cal} cal</span>
        <span style={{fontSize:9,fontWeight:600,color:d.sodium>1200?"var(--red)":"var(--t3)",background:d.sodium>1200?"var(--red-bg)":"var(--s2)",padding:"1px 6px",borderRadius:6}}>{d.sodium}mg Na</span>
      </div>
    </div>
  );
}

function Bubble({ m, isLast, orders, bodySignals }) {
  const isUser = m.role==="user";
  return (
    <div className={isLast?"fade-in":""} style={{marginBottom:12}}>
      {!isUser&&m.dishes?.length>0&&(
        <div style={{overflowX:"auto",display:"flex",gap:8,paddingBottom:4,marginBottom:8}}>
          {m.dishes.map((d,i)=><DishChip key={i} d={d} orders={orders} bodySignals={bodySignals}/>)}
        </div>
      )}
      <div style={{display:"flex",justifyContent:isUser?"flex-end":"flex-start"}}>
        {!isUser&&(
          <div style={{display:"flex",alignItems:"flex-start",gap:8,maxWidth:"88%"}}>
            <div style={{width:30,height:30,borderRadius:"50%",background:"var(--bodyos)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:15,flexShrink:0,marginTop:2,boxShadow:"0 2px 8px rgba(26,107,74,.3)"}}>🫀</div>
            <div style={{padding:"11px 14px",background:"var(--surface)",borderRadius:"16px 16px 16px 4px",border:"0.5px solid var(--border2)",boxShadow:"var(--sh1)"}}>
              <p style={{fontSize:13,color:"var(--t1)",lineHeight:1.7,whiteSpace:"pre-wrap"}}>{m.content}</p>
              {m.source==="ai"&&<p style={{fontSize:10,color:"var(--t4)",marginTop:4}}>✦ Gemini AI · {m.person||"your"} data</p>}
            </div>
          </div>
        )}
        {isUser&&<div style={{padding:"11px 14px",background:"var(--bodyos)",borderRadius:"16px 16px 4px 16px",boxShadow:"0 2px 10px rgba(26,107,74,.25)",maxWidth:"80%"}}><p style={{fontSize:13,color:"#fff",lineHeight:1.65}}>{m.content}</p></div>}
      </div>
    </div>
  );
}

export default function EatScreen({ orders, weather, person, apiKey, bodySignals }) {
  const [msgs,    setMsgs]    = useState([]);
  const [input,   setInput]   = useState("");
  const [loading, setLoading] = useState(false);
  const chatHistory = useRef([]);  // persistent Gemini conversation history
  const scrollRef   = useRef();
  const inputRef    = useRef();

  const device  = getLiveDeviceContext();
  const slot    = device.slot;
  const mealLbl = SLOT_MEAL[slot];
  const nudges  = useActiveNudges(orders);
  // Memoize — expensive computation only reruns when orders or person actually changes
  const profile = useMemo(() => computeUserProfile(orders, person), [orders, person?.id, person?.notes]); // eslint-disable-line
  const prompts = getContextualPrompts(weather, orders, device, person, profile);
  const rated   = orders.filter(o=>o.moodScore!=null).length;

  // Reset conversation history when person switches
  useEffect(()=>{ chatHistory.current = []; },[person.id]);

  // Build proactive opening when person changes or first load
  useEffect(()=>{
    const w       = weather;
    const bodyState=describeBodyState(device, w, orders);
    const greeting =timeGreeting();
    const icon     =SLOT_ICON[slot];
    const correlations=computeMoodCorrelations(orders);
    const best=correlations[0];
    let opening;

    // Body signals — the highest-priority context for the opening message
    if (bodySignals && bodySignals.sleep <= 2) {
      const lateOrders = orders.filter(o=>parseInt(o.time)>=22&&o.moodScore!=null);
      const lateAvg = lateOrders.length ? (lateOrders.reduce((s,o)=>s+o.moodScore,0)/lateOrders.length).toFixed(1) : null;
      opening = `${icon} Rough sleep last night, ${person.name}. On days like this, lighter food makes a bigger difference than usual.${lateAvg&&parseFloat(lateAvg)<3?` Your data already shows ${person.name}'s mood drops to ${lateAvg}/5 after heavy or late meals — today that gap will be even wider.`:""} I'll keep recommendations gentle today.`;
    } else if (bodySignals && bodySignals.stress >= 3) {
      opening = `${icon} High stress today, ${person.name}. Magnesium-rich, anti-inflammatory food helps more on days like this.${best?` ${best.name} (${best.avg}/5) is ${person.name}'s most consistent choice — a reliable call when energy matters.`:""} What are you thinking for ${mealLbl}?`;
    } else if (bodySignals && bodySignals.sleep >= 4 && bodySignals.exercise) {
      opening = `${icon} Good morning, ${person.name} — solid sleep and exercised today. Your body can handle a bit more calorie-wise. ${best?`${best.name} at ${best.avg}/5 is ${person.name}'s top-rated option.`:""} What would you like?`;
    } else if (profile.isDiabetic) {
      opening=`Good ${greeting}, ${person.name}. 🩺 Diabetic profile active — I'll always flag sugar and GI in recommendations. ${w?.aqi>100?`AQI is ${w.aqi} right now — that's extra relevant for you.`:""}What would you like for ${mealLbl}?`;
    } else if (profile.isElderly) {
      opening=`Good ${greeting}, ${person.name}. I'll keep recommendations light and easy-to-digest for your age${w?.aqi>100?` — and AQI ${w.aqi} makes anti-inflammatory food especially important right now`:""}.${best?` ${best.name} tends to work well — ${best.avg}/5 based on order history.`:""}`;
    } else if (!rated && orders.length === 0) {
      // Completely new profile — no orders at all
      opening=`Good ${greeting}, ${person.name}. ${icon} No order history yet for this profile. Once ${person.relation==="me"?"you order":"you order for "+person.name} through Zomato or Swiggy and rate a meal, I can start personalising. For now I'll work from ${person.name}'s profile — ${profile.dietType.label}, goal: ${profile.goal.label}.${w?.aqi>80?` AQI is ${w.aqi} right now — I'd recommend immunity-supporting dishes.`:""}`;
    } else if (!rated) {
      opening=`Good ${greeting}, ${person.name}. ${icon} ${orders.length} orders in history but no mood ratings yet. Rate your next meal after eating and the recommendations get sharper. ${w?.aqi>60?`AQI ${w.aqi} tonight — immunity food recommended.`:""}`;
    } else if (w?.aqi>150) {
      opening=`Good ${greeting}, ${person.name}. ${icon} AQI ${w.aqi} — hazardous. The single most important thing for ${mealLbl}: Vitamin C. Nourish You's Amla Berry Smoothie Bowl (600mg natural Vitamin C) directly counteracts PM2.5 at ${w?.pm25}μg/m³.`;
    } else if (w?.aqi>100) {
      opening=`Good ${greeting}, ${person.name}. ${icon} AQI ${w.aqi} (${w?.aqiLabel}) right now — ${person.name}'s ${mealLbl} should include anti-inflammatory or Vitamin C-rich food. I've already factored this in.`;
    } else if (slot==="morning") {
      const hungryNote=device.isHungry?`It's been a while since ${person.name} last ate — `:device.hoursSinceLastMeal?`${device.hoursSinceLastMeal}h since last meal — `:"";
      opening=`Good morning, ${person.name}. ${icon} ${hungryNote}${best?`Best breakfast option based on data: ${best.name} (${best.avg}/5 avg). `:""}What would you like?`;
    } else if (slot==="lunch") {
      opening=`${icon} Lunchtime, ${person.name}. ${device.meetings>2?`${device.meetings} meetings today — energy needs a boost. `:""}${best?`${best.name} is ${person.name}'s top-rated at ${best.avg}/5. `:""}What to order?`;
    } else if (slot==="late_night"||slot==="midnight") {
      const lateOrders=orders.filter(o=>parseInt(o.time)>=22&&o.moodScore!=null);
      const lateAvg=lateOrders.length?(lateOrders.reduce((s,o)=>s+o.moodScore,0)/lateOrders.length).toFixed(1):null;
      opening=`${icon} It's late, ${person.name}. ${lateAvg?`${person.name}'s mood after late orders averages ${lateAvg}/5 — lower than earlier meals. `:""} Lighter is strongly recommended right now.`;
    } else if (slot==="evening") {
      opening=`Good evening, ${person.name}. ${icon} ${bodyState.signals.length?`Signals: ${bodyState.signals.slice(0,2).join(", ")}. `:""}${best?`${person.name}'s best dinner choice: ${best.name} (${best.avg}/5). `:""}What's for dinner?`;
    } else {
      // Surface most urgent nudge in opening if one is active
      const urgentNudge = NUDGE_RULES.find(r => { try { return r.check(orders); } catch { return false; } });
      if (urgentNudge && !urgentNudge.id.includes("wholesome")) {
        opening = `${icon} Hi ${person.name}. Quick heads-up: ${urgentNudge.title(
          orders.slice(0,14).filter(o=>urgentNudge.id==="sodium_streak"?(() => { const r=RESTAURANTS.find(x=>x.id===o.restaurantId); return r?.sodiumLevel==="very-high"||r?.sodiumLevel==="high"; })():urgentNudge.id==="late_night_pattern"?parseInt(o.time)>=22:false).length||""
        ).toLowerCase()}. ${w?.aqi>100?`Also: AQI ${w.aqi} right now. `:""}What would you like for ${mealLbl}?`;
      } else {
        opening=`${icon} Hi ${person.name}. ${rated} mood ratings and current context${w?.aqi>60?` (AQI ${w.aqi})`:""}. What are you thinking for ${mealLbl}?`;
      }
    }

    setMsgs([{ role:"assistant", content:opening, dishes:[], person:person.name }]);
  },[person.id, slot]); // eslint-disable-line

  useEffect(()=>{if(scrollRef.current)scrollRef.current.scrollTop=scrollRef.current.scrollHeight;},[msgs,loading]);

  const send=useCallback(async(text)=>{
    if(!text.trim()||loading)return;
    setMsgs(prev=>[...prev,{role:"user",content:text}]);
    setInput("");
    setLoading(true);
    const result=await getEatRecommendation(text,orders,weather,person,apiKey,chatHistory.current,bodySignals);
    // Persist the updated history for the next turn
    if(result.updatedHistory) chatHistory.current = result.updatedHistory.slice(-20); // keep last 20 turns
    setMsgs(prev=>[...prev,{role:"assistant",content:result.text,dishes:result.dishes||[],source:result.source,person:person.name}]);
    setLoading(false);
  },[loading,orders,weather,person,apiKey]); // eslint-disable-line

  return (
    <div style={{display:"flex",flexDirection:"column",height:"calc(100dvh - 120px)"}}>
      <ConditionsBar weather={weather} person={person} bodySignals={bodySignals}/>
      <ProfileBanner profile={profile} person={person} orders={orders}/>
      <WeeklyInsightCard person={person} orders={orders} onGoToWeekPlan={()=>window.dispatchEvent(new CustomEvent('bodyos-nav',{detail:'week'}))}/>

      {/* Messages */}
      <div ref={scrollRef} style={{flex:1,overflowY:"auto",padding:"12px 16px 4px"}}>
        {msgs.map((m,i)=><Bubble key={i} m={m} isLast={i===msgs.length-1} orders={orders} bodySignals={bodySignals}/>)}
        {loading&&(
          <div style={{display:"flex",alignItems:"flex-start",gap:8,marginBottom:10}}>
            <div style={{width:30,height:30,borderRadius:"50%",background:"var(--bodyos)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:15,flexShrink:0}}>🫀</div>
            <div style={{padding:"12px 16px",background:"var(--surface)",borderRadius:"16px 16px 16px 4px",border:"0.5px solid var(--border2)"}}><div className="dot-pulse"><span/><span/><span/></div></div>
          </div>
        )}
      </div>

      {/* Active nudges — surface the most urgent one if chat is fresh */}
      {msgs.length<=2&&!loading&&nudges.length>0&&(
        <div style={{padding:"0 16px 4px"}}>
          <ActiveNudge nudge={nudges[0]}/>
        </div>
      )}

      {/* Chips */}
      {msgs.length<=2&&!loading&&(
        <div style={{padding:"6px 16px",flexShrink:0}}>
          <div style={{display:"flex",gap:6,overflowX:"auto",paddingBottom:4}}>
            {prompts.map(p=>(
              <button key={p.label} onClick={()=>send(p.q)} style={{flexShrink:0,fontSize:11,fontWeight:600,padding:"7px 12px",borderRadius:20,background:"var(--blight)",border:"0.5px solid rgba(26,107,74,0.25)",color:"var(--bodyos)",cursor:"pointer",fontFamily:"var(--sans)",whiteSpace:"nowrap",transition:"background .15s"}}
                onMouseEnter={e=>e.currentTarget.style.background="#D1F0E0"}
                onMouseLeave={e=>e.currentTarget.style.background="var(--blight)"}>{p.label}</button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <div style={{padding:"8px 12px 12px",borderTop:"0.5px solid var(--border2)",display:"flex",gap:8,alignItems:"flex-end",flexShrink:0,background:"var(--surface)"}}>
        <textarea ref={inputRef} value={input} onChange={e=>setInput(e.target.value)}
          onKeyDown={e=>e.key==="Enter"&&!e.shiftKey&&(e.preventDefault(),send(input))}
          placeholder={`Ask about ${person.name}'s ${mealLbl}…${weather?.aqi>100?` AQI ${weather.aqi} active`:""}`}
          rows={1} style={{flex:1,padding:"10px 14px",background:"var(--s2)",border:"0.5px solid var(--border2)",borderRadius:20,fontSize:13,fontFamily:"var(--sans)",color:"var(--t1)",outline:"none",resize:"none",lineHeight:1.5,transition:"border-color .2s"}}
          onFocus={e=>e.target.style.borderColor="var(--bodyos)"}
          onBlur={e=>e.target.style.borderColor="var(--border2)"}/>
        <button onClick={()=>send(input)} disabled={!input.trim()||loading} style={{width:40,height:40,borderRadius:"50%",background:input.trim()&&!loading?"var(--bodyos)":"var(--s3)",border:"none",display:"flex",alignItems:"center",justifyContent:"center",fontSize:17,cursor:input.trim()&&!loading?"pointer":"default",flexShrink:0,transition:"all .2s",boxShadow:input.trim()&&!loading?"0 2px 10px rgba(26,107,74,.3)":"none"}}>→</button>
      </div>
    </div>
  );
}
