import { useState, useEffect, useCallback } from "react";
import { aqiColor, aqiLabel, getAQIDishRecommendations } from "../utils/aiEngine";
import { getTimeSlot, SLOT_MEAL, SLOT_ICON } from "../utils/timeContext";
import ConditionsBar from "../components/ConditionsBar";

const REFRESH_MS = 10 * 60 * 1000;

function AQIGauge({ aqi }) {
  const R=68, cx=90, cy=88, MAX=250;
  const pct=Math.min(aqi/MAX,1);
  const toRad=d=>(d*Math.PI)/180;
  const start=-210;
  const x1=cx+R*Math.cos(toRad(start)), y1=cy+R*Math.sin(toRad(start));
  const x2=cx+R*Math.cos(toRad(start+240)), y2=cy+R*Math.sin(toRad(start+240));
  const filled=pct*240;
  const xF=cx+R*Math.cos(toRad(start+filled)), yF=cy+R*Math.sin(toRad(start+filled));
  const color=aqiColor(aqi);
  return (
    <svg width={180} height={116} viewBox="0 0 180 116">
      <path d={`M ${x1} ${y1} A ${R} ${R} 0 1 1 ${x2} ${y2}`} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth={9} strokeLinecap="round"/>
      {pct>0.01&&<path d={`M ${x1} ${y1} A ${R} ${R} 0 ${filled>180?1:0} 1 ${xF} ${yF}`} fill="none" stroke={color} strokeWidth={9} strokeLinecap="round" style={{filter:`drop-shadow(0 0 10px ${color})`,transition:"all 1.2s ease"}}/>}
      <text x={cx} y={cx+8} textAnchor="middle" fill="#fff" fontSize={36} fontWeight="800" fontFamily="monospace">{aqi}</text>
      <text x={cx} y={cx+26} textAnchor="middle" fill="rgba(255,255,255,0.65)" fontSize={11} fontWeight="700" letterSpacing="1">{aqiLabel(aqi).toUpperCase()}</text>
    </svg>
  );
}

function PollutantBar({ p, idx }) {
  const over=p.level/p.safe;
  const pct=Math.min(100,Math.round((p.level/(p.safe*3.5))*100));
  const color=over>2?"#EF4444":over>1?"#F59E0B":"#22C55E";
  const label=over>2?`${Math.round(over)}× over limit`:over>1?`${Math.round((over-1)*100)}% over`:"Within limit";
  return (
    <div style={{marginBottom:14,animation:`popIn .35s ${idx*0.08}s ease both`}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:5}}>
        <div><span style={{fontSize:14,fontWeight:700,color:"#fff"}}>{p.name}</span><span style={{fontSize:10,color:"rgba(255,255,255,0.4)",marginLeft:8}}>safe &lt;{p.safe} {p.unit}</span></div>
        <div style={{textAlign:"right"}}><span style={{fontSize:16,fontWeight:800,fontFamily:"monospace",color,display:"block",lineHeight:1}}>{p.level}</span><span style={{fontSize:9,color}}>{label}</span></div>
      </div>
      <div style={{height:7,background:"rgba(255,255,255,0.1)",borderRadius:4,overflow:"hidden",marginBottom:5}}>
        <div style={{height:"100%",width:`${pct}%`,background:color,borderRadius:4,transition:"width 1.2s ease",boxShadow:`0 0 10px ${color}90`}}/>
      </div>
      <p style={{fontSize:11,color:"rgba(255,255,255,0.5)",lineHeight:1.55}}>{p.concern}</p>
    </div>
  );
}

function AQIDishCard({ d, rank, personName }) {
  const [open,setOpen]=useState(false);
  const isBest=rank===0;
  const immTags=d.tags.filter(t=>["vitamin-c","anti-inflammatory","immunity","antioxidant","probiotic","high-fiber"].includes(t));
  return (
    <div onClick={()=>setOpen(v=>!v)} style={{background:isBest?"rgba(255,255,255,0.13)":"rgba(255,255,255,0.06)",border:`0.5px solid ${isBest?"rgba(255,255,255,0.28)":"rgba(255,255,255,0.1)"}`,borderRadius:14,padding:"13px 14px",marginBottom:9,cursor:"pointer",transition:"all .2s",animation:`popIn .35s ${rank*0.07}s ease both`}}>
      <div style={{display:"flex",alignItems:"center",gap:10}}>
        <div style={{width:46,height:46,borderRadius:11,background:isBest?"rgba(34,197,94,0.2)":"rgba(255,255,255,0.1)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:24,flexShrink:0}}>{d.emoji}</div>
        <div style={{flex:1,minWidth:0}}>
          <div style={{display:"flex",alignItems:"center",gap:5,marginBottom:3,flexWrap:"wrap"}}>
            {isBest&&<span style={{fontSize:9,fontWeight:800,background:"rgba(34,197,94,0.3)",color:"#86EFAC",padding:"2px 8px",borderRadius:20,letterSpacing:0.8,textTransform:"uppercase"}}>Best for {personName}</span>}
            {d.restMoodAvg&&<span style={{fontSize:9,fontWeight:700,background:"rgba(255,255,255,0.1)",color:"rgba(255,255,255,0.75)",padding:"2px 7px",borderRadius:20}}>★ {d.restMoodAvg}/5 {personName}'s mood</span>}
          </div>
          <p style={{fontSize:14,fontWeight:700,color:"#fff",marginBottom:2}}>{d.dish}</p>
          <p style={{fontSize:11,color:"rgba(255,255,255,0.5)"}}>{d.restaurantName} · {d.deliveryMins} min · ₹{d.priceForTwo}/2</p>
        </div>
        <div style={{textAlign:"right",flexShrink:0}}>
          <p style={{fontSize:12,fontWeight:600,color:"rgba(255,255,255,0.6)",marginBottom:2}}>{d.cal} cal</p>
          <p style={{fontSize:11,color:d.sodium>1200?"#FCA5A5":"rgba(255,255,255,0.45)"}}>{d.sodium}mg Na</p>
          <span style={{fontSize:13,color:"rgba(255,255,255,0.35)",display:"block",marginTop:3,transition:"transform .2s",transform:open?"rotate(180deg)":"none"}}>▾</span>
        </div>
      </div>
      {open&&(
        <div style={{marginTop:11,paddingTop:11,borderTop:"0.5px solid rgba(255,255,255,0.12)"}} className="slide-down">
          {immTags.length>0&&<div style={{display:"flex",flexWrap:"wrap",gap:5,marginBottom:8}}>{immTags.map(t=><span key={t} style={{fontSize:10,fontWeight:600,padding:"2px 9px",borderRadius:20,background:"rgba(34,197,94,0.22)",color:"#86EFAC"}}>{t}</span>)}</div>}
          <p style={{fontSize:12,color:"rgba(255,255,255,0.68)",lineHeight:1.65}}>
            {d.tags.includes("vitamin-c")&&"Rich in Vitamin C — directly neutralises PM2.5 free radicals. "}
            {d.tags.includes("anti-inflammatory")&&"Blocks the NF-κB inflammatory pathway activated by NO₂. "}
            {d.tags.includes("immunity")&&"Boosts NK cell production — crucial on high-AQI days. "}
            {d.fiber>=6&&"High fibre activates the gut-lung immunity axis. "}
            {d.restMoodAvg>=4&&`${personName}'s data shows ${d.restMoodAvg}/5 mood after ordering from here.`}
          </p>
        </div>
      )}
    </div>
  );
}

function NutrientRow({ n, idx }) {
  const [open,setOpen]=useState(idx===0);
  return (
    <div style={{marginBottom:8,animation:`popIn .35s ${idx*0.08}s ease both`}}>
      <div onClick={()=>setOpen(v=>!v)} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"11px 13px",background:"rgba(255,255,255,0.08)",borderRadius:open?"11px 11px 0 0":11,border:"0.5px solid rgba(255,255,255,0.12)",cursor:"pointer",transition:"border-radius .15s"}}>
        <p style={{fontSize:13,fontWeight:700,color:"#fff"}}>{n.name}</p>
        <span style={{fontSize:12,color:"rgba(255,255,255,0.4)",transform:open?"rotate(180deg)":"none",transition:"transform .2s"}}>▾</span>
      </div>
      {open&&(
        <div style={{padding:"11px 13px",background:"rgba(255,255,255,0.05)",borderRadius:"0 0 11px 11px",border:"0.5px solid rgba(255,255,255,0.08)",borderTop:"none"}} className="slide-down">
          <p style={{fontSize:12,color:"rgba(255,255,255,0.7)",lineHeight:1.65,marginBottom:7}}>{n.why}</p>
          <div style={{display:"flex",flexWrap:"wrap",gap:5}}>{n.found.slice(0,4).map(d=><span key={d} style={{fontSize:10,padding:"2px 8px",borderRadius:20,background:"rgba(255,255,255,0.08)",color:"rgba(255,255,255,0.55)"}}>{d}</span>)}</div>
        </div>
      )}
    </div>
  );
}

export default function AQIScreen({ weather, orders, person, apiKey, onTabChange, bodySignals }) {
  const [data,setData]=useState(null),[loading,setLoading]=useState(true),[section,setSection]=useState("dishes");
  const [lastFetch,setLastFetch]=useState(null),[minAgo,setMinAgo]=useState(0);

  const load=useCallback(async()=>{
    if(!weather)return;
    setLoading(true);
    const d=await getAQIDishRecommendations(weather,orders,person,apiKey,bodySignals);
    setData(d);setLastFetch(Date.now());setMinAgo(0);setLoading(false);
  },[weather,apiKey,orders,person]);

  useEffect(()=>{load();},[weather,apiKey,person?.id]); // reload when person changes
  useEffect(()=>{const id=setInterval(()=>{load();},REFRESH_MS);return()=>clearInterval(id);},[load]);
  useEffect(()=>{if(!lastFetch)return;const id=setInterval(()=>setMinAgo(Math.round((Date.now()-lastFetch)/60000)),60000);return()=>clearInterval(id);},[lastFetch]);

  if(!weather||loading)return(
    <div style={{minHeight:"60dvh",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:14,padding:32}}>
      <div className="spinner"/>
      <p style={{fontSize:13,color:"var(--t3)",textAlign:"center",lineHeight:1.7}}>
        Fetching live AQI for {person?.area?.split(",")[0]||"your location"}<br/>
        Matching nutrients to pollutants<br/>
        Personalising for {person?.name||"you"}
      </p>
    </div>
  );

  const aqi=weather.aqi,color=aqiColor(aqi);
  const heroBg=aqi>150?"linear-gradient(155deg,#1C0000,#450A0A,#7F1D1D)":aqi>100?"linear-gradient(155deg,#1C0600,#7C2D12,#9A3412)":aqi>60?"linear-gradient(155deg,#1C1200,#78350F,#92400E)":"linear-gradient(155deg,#052E16,#14532D,#166534)";

  return (
    <div style={{paddingBottom:16}}>
      <ConditionsBar weather={weather} person={person} onAQIClick={()=>setSection("pollutants")} bodySignals={bodySignals}/>

      {/* Hero */}
      <div style={{background:heroBg,padding:"20px 16px 18px",position:"relative",overflow:"hidden"}} className="enter-1">
        <div style={{position:"absolute",top:-60,left:"50%",transform:"translateX(-50%)",width:280,height:280,borderRadius:"50%",background:color,opacity:0.07,filter:"blur(70px)",pointerEvents:"none"}}/>
        <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:4}}>
          <div style={{flex:1}}>
            <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:4}}>
              <p style={{fontSize:10,fontWeight:800,letterSpacing:1.2,color:"rgba(255,255,255,0.45)",textTransform:"uppercase"}}>{person?.area||"Delhi"} · live now</p>
              {minAgo>0&&<button onClick={load} style={{fontSize:9,fontWeight:600,color:"rgba(255,255,255,0.35)",background:"rgba(255,255,255,0.06)",border:"0.5px solid rgba(255,255,255,0.12)",borderRadius:20,padding:"2px 8px",cursor:"pointer",fontFamily:"var(--sans)"}}>{minAgo}m ago · refresh</button>}
            </div>
            <h2 style={{fontSize:22,fontWeight:700,color:"#fff",lineHeight:1.2,marginBottom:4}}>
              {aqi>150?"Hazardous air right now":aqi>100?"Poor air quality":aqi>60?"Moderate pollution":"Air is clean right now"}
            </h2>
            <p style={{fontSize:12,color:"rgba(255,255,255,0.5)"}}>{weather.temp}°C · {weather.humidity}% humidity · PM2.5 {weather.pm25}μg/m³</p>
          </div>
          <AQIGauge aqi={aqi}/>
        </div>

        {/* Body signal boost message */}
        {bodySignals && bodySignals.sleep <= 2 && aqi > 80 && (
          <div style={{padding:"8px 12px",background:"rgba(239,68,68,0.2)",borderRadius:10,border:"0.5px solid rgba(239,68,68,0.3)",marginTop:8}}>
            <p style={{fontSize:12,color:"#FCA5A5",lineHeight:1.5}}>⚠ Poor sleep + high AQI: your immune system is doubly stressed. Vitamin C and anti-inflammatory food are especially important today.</p>
          </div>
        )}
        {/* AI analysis */}
        {data?.aiNarrative?(
          <div style={{background:"rgba(255,255,255,0.09)",borderRadius:13,padding:"13px 15px",border:"0.5px solid rgba(255,255,255,0.13)",marginTop:11}}>
            <p style={{fontSize:10,fontWeight:800,letterSpacing:0.8,color:"rgba(255,255,255,0.4)",marginBottom:6,textTransform:"uppercase"}}>✦ AI analysis for {person?.name} · {SLOT_ICON[getTimeSlot()]} {SLOT_MEAL[getTimeSlot()]}</p>
            <p style={{fontSize:13,color:"rgba(255,255,255,0.88)",lineHeight:1.65,marginBottom:data.aiNarrative.topNutrient?10:0}}>{data.aiNarrative.bodyEffect}</p>
            {data.aiNarrative.topNutrient&&(
              <div style={{padding:"9px 11px",background:"rgba(255,255,255,0.07)",borderRadius:9}}>
                <p style={{fontSize:11,fontWeight:700,color,marginBottom:2}}>Priority for {person?.name} right now: {data.aiNarrative.topNutrient}</p>
                <p style={{fontSize:11,color:"rgba(255,255,255,0.6)",lineHeight:1.5}}>{data.aiNarrative.topNutrientWhy}</p>
              </div>
            )}
          </div>
        ):(
          <div style={{background:"rgba(255,255,255,0.07)",borderRadius:13,padding:"12px 14px",border:"0.5px solid rgba(255,255,255,0.1)",marginTop:11}}>
            <p style={{fontSize:13,color:"rgba(255,255,255,0.78)",lineHeight:1.65}}>
              {aqi>150?`PM2.5 at ${weather.pm25}μg/m³ — ${Math.round(weather.pm25/25)}× the safe limit. Fine particles enter the bloodstream and trigger systemic inflammation. Vitamin C and curcumin are the most effective food-based defence right now.`:aqi>100?`PM2.5 at ${weather.pm25}μg/m³ — ${(weather.pm25/25).toFixed(1)}× safe limit. Anti-inflammatory food reduces the body's oxidative stress response to these particles.`:`AQI ${aqi} is manageable. Vitamin C-rich food still helps clear accumulated particulates from the day.`}
            </p>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div style={{padding:"12px 16px 0"}}>
        <div style={{display:"flex",background:"var(--s2)",borderRadius:11,padding:3,border:"0.5px solid var(--border2)",marginBottom:16}}>
          {[["dishes","Best dishes 🍽"],["pollutants","In the air 🌬️"],["nutrients","Why nutrients 🧬"]].map(([id,lbl])=>(
            <button key={id} onClick={()=>setSection(id)} style={{flex:1,padding:"8px 4px",borderRadius:9,border:"none",fontSize:11,fontWeight:700,cursor:"pointer",fontFamily:"var(--sans)",background:section===id?"var(--surface)":"transparent",color:section===id?"var(--t1)":"var(--t3)",boxShadow:section===id?"var(--sh1)":"none",transition:"all .18s"}}>{lbl}</button>
          ))}
        </div>
      </div>

      {section==="dishes"&&(
        <div style={{padding:"0 16px"}}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:12}}>
            <p style={{fontSize:13,fontWeight:700,color:"var(--t1)"}}>{SLOT_ICON[getTimeSlot()]} Ranked for {person?.name}'s {SLOT_MEAL[getTimeSlot()]} · AQI {aqi}</p>
            <span style={{fontSize:11,color:"var(--t3)"}}>{data?.topDishes?.length||0} dishes</span>
          </div>
          <div style={{background:heroBg,borderRadius:16,padding:"14px",marginBottom:14}}>
            {data?.topDishes?.slice(0,5).map((d,i)=><AQIDishCard key={`${d.restaurantId}-${d.dish}`} d={d} rank={i} personName={person?.name||"you"}/>)}
          </div>
          <div style={{padding:"11px 13px",background:"var(--blight)",borderRadius:12,border:"0.5px solid rgba(26,107,74,0.2)"}}>
            <p style={{fontSize:12,color:"var(--bodyos)",fontWeight:600,marginBottom:3}}>✦ How this works</p>
            <p style={{fontSize:11,color:"var(--t2)",lineHeight:1.6}}>Scored by anti-pollution nutrients (Vitamin C, curcumin, quercetin, fibre) + {person?.name}'s personal mood history + {SLOT_MEAL[getTimeSlot()]} calorie needs{person?.age>=55?" + age-appropriate digestion priority":""}. Restaurants {person?.name} has ordered from rank higher.</p>
          </div>
        </div>
      )}

      {section==="pollutants"&&(
        <div style={{padding:"0 16px"}}>
          <div style={{background:heroBg,borderRadius:16,padding:"16px 14px",marginBottom:14}}>
            <p style={{fontSize:10,fontWeight:800,letterSpacing:0.8,color:"rgba(255,255,255,0.45)",marginBottom:14,textTransform:"uppercase"}}>Measured right now at {person?.area?.split(",")[0]||"Delhi"}</p>
            {data?.weather?.pollutants?.length?data.weather.pollutants.map((p,i)=><PollutantBar key={i} p={p} idx={i}/>):<p style={{fontSize:13,color:"rgba(255,255,255,0.55)",lineHeight:1.65}}>Detailed pollutant data unavailable. Using composite AQI {aqi}.</p>}
          </div>
          <div style={{padding:"11px 13px",background:"var(--red-bg)",borderRadius:12,border:"0.5px solid rgba(220,38,38,0.18)"}}>
            <p style={{fontSize:12,color:"var(--red)",fontWeight:700,marginBottom:4}}>Why does this affect what {person?.name} eats?</p>
            <p style={{fontSize:12,color:"var(--t2)",lineHeight:1.65}}>PM2.5 particles enter the bloodstream and trigger systemic oxidative stress. Vitamin C donates electrons to free radicals, curcumin blocks the NF-κB pathway, dietary fibre activates the gut-lung axis. Food choice on high-AQI days genuinely matters{person?.age>=55?" — especially at "+person.age+" when lung function is naturally reduced":""}{person?.notes?.toLowerCase().includes("diabet")?" — and air pollution worsens insulin resistance in diabetics":""}.
            </p>
          </div>
        </div>
      )}

      {section==="nutrients"&&(
        <div style={{padding:"0 16px"}}>
          <p style={{fontSize:12,color:"var(--t3)",lineHeight:1.6,marginBottom:14}}>Specific nutrients {person?.name} needs right now. Tap each to understand the mechanism.</p>
          <div style={{background:heroBg,borderRadius:16,padding:"14px"}}>
            {data?.nutrients?.map((n,i)=><NutrientRow key={i} n={n} idx={i}/>)}
          </div>
        </div>
      )}
    </div>
  );
}
