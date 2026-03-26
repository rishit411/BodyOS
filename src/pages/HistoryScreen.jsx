import { useState, useMemo } from "react";
import { getSignalsHistory } from "../utils/profileStore";
import { RESTAURANTS } from "../data/dummyData";
import { computeMoodCorrelations, computeDishLevelScores, computeBodyFoodCorrelations } from "../utils/inferProfile";
import { getTimeSlot, SLOT_ICON } from "../utils/timeContext";
import ConditionsBar from "../components/ConditionsBar";

// ── Mood rating widget ────────────────────────────────────────────────────────
function MoodRater({ orderId, current, onRate }) {
  const [hovering, setHovering] = useState(null);
  const options = [
    { score:1, emoji:"😞", label:"Rough" },
    { score:2, emoji:"😕", label:"Low" },
    { score:3, emoji:"😐", label:"Okay" },
    { score:4, emoji:"😊", label:"Good" },
    { score:5, emoji:"🤩", label:"Great" },
  ];
  const active = hovering ?? current;
  return (
    <div style={{ display:"flex", gap:6, alignItems:"center" }}>
      {options.map(o => (
        <button key={o.score}
          onClick={() => onRate(orderId, o.score, "morning", null)}
          onMouseEnter={() => setHovering(o.score)}
          onMouseLeave={() => setHovering(null)}
          style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:2, padding:"4px 6px", borderRadius:9, border:`1px solid ${active===o.score?"var(--bodyos)":"var(--border2)"}`, background:active===o.score?"var(--blight)":"transparent", cursor:"pointer", opacity:current&&current!==o.score?0.5:1, transition:"all .15s" }}>
          <span style={{ fontSize:18, lineHeight:1 }}>{o.emoji}</span>
          <span style={{ fontSize:8, fontWeight:600, color:active===o.score?"var(--bodyos)":"var(--t4)" }}>{o.label}</span>
        </button>
      ))}
    </div>
  );
}

// ── Single order card ─────────────────────────────────────────────────────────
function OrderCard({ order, onRate }) {
  const [showRater, setShowRater] = useState(false);
  const rest = RESTAURANTS.find(r => r.id === order.restaurantId);
  const date = new Date(order.date);
  const dateStr = date.toLocaleDateString("en-IN", { weekday:"short", day:"numeric", month:"short" });
  const timeHour = parseInt(order.time);
  const slotIcon = SLOT_ICON[getTimeSlot(timeHour)];
  const isLate   = timeHour >= 22;
  const moodColor = !order.moodScore ? "var(--t4)"
    : order.moodScore >= 4 ? "var(--green)"
    : order.moodScore <= 2 ? "var(--red)"
    : "var(--amber)";

  return (
    <div style={{ background:"var(--surface)", border:"0.5px solid var(--border2)", borderRadius:14, padding:"13px 14px", marginBottom:9, boxShadow:"var(--sh1)" }}>
      <div style={{ display:"flex", alignItems:"flex-start", gap:10 }}>
        {/* Restaurant emoji */}
        <div style={{ width:42, height:42, borderRadius:10, background:"var(--s2)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:22, flexShrink:0 }}>
          {rest?.emoji || "🍽"}
        </div>

        <div style={{ flex:1, minWidth:0 }}>
          <div style={{ display:"flex", alignItems:"flex-start", justifyContent:"space-between", marginBottom:3 }}>
            <div>
              <p style={{ fontSize:13, fontWeight:700, color:"var(--t1)", marginBottom:1 }}>{rest?.name || order.restaurantId}</p>
              <p style={{ fontSize:11, color:"var(--t3)" }}>{dateStr} · {slotIcon} {order.time}{isLate && <span style={{ color:"var(--amber)", fontWeight:600 }}> · late</span>}</p>
            </div>
            {/* Mood indicator */}
            <div style={{ textAlign:"right", flexShrink:0 }}>
              {order.moodScore ? (
                <div>
                  <span style={{ fontSize:20 }}>
                    {["","😞","😕","😐","😊","🤩"][order.moodScore]}
                  </span>
                  <p style={{ fontSize:10, color:moodColor, fontWeight:700, lineHeight:1 }}>{order.moodScore}/5</p>
                  <p style={{ fontSize:9, color:"var(--t4)" }}>{order.moodTime||""}</p>
                </div>
              ) : (
                <button onClick={() => setShowRater(v=>!v)} style={{ fontSize:10, fontWeight:600, padding:"4px 8px", borderRadius:8, background:"var(--s2)", border:"0.5px solid var(--border2)", color:"var(--t2)", cursor:"pointer", fontFamily:"var(--sans)", whiteSpace:"nowrap" }}>
                  Rate ＋
                </button>
              )}
            </div>
          </div>

          {/* Items */}
          <p style={{ fontSize:12, color:"var(--t2)", marginBottom:3, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>
            {order.items.join(", ")}
          </p>

          {/* Macros row */}
          <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
            <span style={{ fontSize:10, color:"var(--t3)" }}>{order.calories} cal</span>
            <span style={{ fontSize:10, color:"var(--t3)" }}>₹{order.amount}</span>
            {rest?.sodiumLevel === "very-high" && <span style={{ fontSize:10, fontWeight:600, color:"var(--red)", background:"var(--red-bg)", padding:"1px 5px", borderRadius:5 }}>Very high sodium</span>}
            {rest?.sodiumLevel === "high" && <span style={{ fontSize:10, fontWeight:600, color:"var(--amber)", background:"var(--amber-bg)", padding:"1px 5px", borderRadius:5 }}>High sodium</span>}
          </div>

          {/* Mood note */}
          {order.moodNote && (
            <p style={{ fontSize:11, color:"var(--t2)", marginTop:5, fontStyle:"italic", lineHeight:1.5 }}>
              "{order.moodNote}"
            </p>
          )}

          {/* Rating widget */}
          {showRater && !order.moodScore && (
            <div style={{ marginTop:10, paddingTop:10, borderTop:"0.5px solid var(--border2)" }} className="slide-down">
              <p style={{ fontSize:11, color:"var(--t3)", marginBottom:6 }}>How did you feel the next morning?</p>
              <MoodRater orderId={order.id} current={order.moodScore} onRate={(id, score, time, note) => {
                onRate(id, score, time, note);
                setShowRater(false);
              }}/>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Pattern summary card ──────────────────────────────────────────────────────
function PatternCard({ orders }) {
  const correlations = useMemo(() => computeMoodCorrelations(orders), [orders]);
  const dishScores   = useMemo(() => computeDishLevelScores(orders), [orders]);
  const rated        = orders.filter(o => o.moodScore != null);
  const lateRated    = rated.filter(o => parseInt(o.time) >= 22);
  const earlyRated   = rated.filter(o => parseInt(o.time) < 21);
  const lateMood     = lateRated.length  ? (lateRated.reduce((s,o)=>s+o.moodScore,0)/lateRated.length).toFixed(1)  : null;
  const earlyMood    = earlyRated.length ? (earlyRated.reduce((s,o)=>s+o.moodScore,0)/earlyRated.length).toFixed(1) : null;
  const [tab, setTab] = useState("restaurants");

  // Calorie and spend trends
  const totalCal   = orders.reduce((s,o)=>s+o.calories,0);
  const avgCal     = orders.length ? Math.round(totalCal / orders.length) : 0;
  const totalSpend = orders.reduce((s,o)=>s+o.amount,0);
  const avgSpend   = orders.length ? Math.round(totalSpend / orders.length) : 0;
  const recent7    = orders.slice(0,7);
  const recent7Cal = recent7.length ? Math.round(recent7.reduce((s,o)=>s+o.calories,0)/recent7.length) : 0;
  const calTrend   = recent7Cal - avgCal; // + = eating more recently

  if (!rated.length) return null;

  return (
    <div style={{ margin:"0 16px 14px", background:"var(--surface)", border:"0.5px solid var(--border2)", borderRadius:16, overflow:"hidden", boxShadow:"var(--sh1)" }}>
      <div style={{ padding:"12px 14px 0" }}>
        <p style={{ fontSize:13, fontWeight:700, color:"var(--t1)", marginBottom:10 }}>Your patterns from {rated.length} ratings</p>
        {/* Nutrition summary strip */}
        <div style={{ display:"flex", gap:8, marginBottom:10, flexWrap:"wrap" }}>
          <div style={{ flex:1, padding:"9px 11px", background:"var(--s2)", borderRadius:10, minWidth:70 }}>
            <p style={{ fontSize:16, fontWeight:800, color:"var(--t1)", lineHeight:1 }}>{avgCal}</p>
            <p style={{ fontSize:9, color:"var(--t3)", marginTop:1 }}>avg cal/order</p>
          </div>
          <div style={{ flex:1, padding:"9px 11px", background:calTrend>100?"var(--amber-bg)":calTrend<-100?"var(--green-bg)":"var(--s2)", borderRadius:10, minWidth:70 }}>
            <p style={{ fontSize:16, fontWeight:800, color:calTrend>100?"var(--amber)":calTrend<-100?"var(--green)":"var(--t1)", lineHeight:1 }}>{calTrend>0?"+":""}{recent7Cal}</p>
            <p style={{ fontSize:9, color:"var(--t3)", marginTop:1 }}>last 7 days avg</p>
          </div>
          <div style={{ flex:1, padding:"9px 11px", background:"var(--s2)", borderRadius:10, minWidth:70 }}>
            <p style={{ fontSize:16, fontWeight:800, color:"var(--t1)", lineHeight:1 }}>₹{avgSpend}</p>
            <p style={{ fontSize:9, color:"var(--t3)", marginTop:1 }}>avg/order</p>
          </div>
        </div>
        {/* Timing gap */}
        {lateMood && earlyMood && parseFloat(earlyMood)-parseFloat(lateMood)>0.8 && (
          <div style={{ padding:"9px 11px", background:"var(--amber-bg)", borderRadius:10, border:"0.5px solid rgba(217,119,6,0.2)", marginBottom:10 }}>
            <p style={{ fontSize:12, color:"var(--amber)", fontWeight:600, marginBottom:2 }}>🌙 Timing matters for you</p>
            <p style={{ fontSize:11, color:"var(--t2)", lineHeight:1.6 }}>
              Early orders: <strong>{earlyMood}/5</strong> avg mood · Late orders: <strong style={{color:"var(--red)"}}>{lateMood}/5</strong> avg mood
              <br/>That's a {(parseFloat(earlyMood)-parseFloat(lateMood)).toFixed(1)}-point gap — timing is your biggest lever.
            </p>
          </div>
        )}
        {/* Tabs */}
        <div style={{ display:"flex", gap:0, background:"var(--s2)", borderRadius:8, padding:2, marginBottom:10 }}>
          {[["restaurants","By restaurant"],["dishes","By dish"]].map(([id,lbl]) => (
            <button key={id} onClick={()=>setTab(id)} style={{ flex:1, padding:"6px 4px", borderRadius:7, border:"none", fontSize:11, fontWeight:700, cursor:"pointer", fontFamily:"var(--sans)", background:tab===id?"var(--surface)":"transparent", color:tab===id?"var(--t1)":"var(--t3)", transition:"all .15s" }}>{lbl}</button>
          ))}
        </div>
      </div>

      {tab === "restaurants" && (
        <div>
          {correlations.slice(0,8).map((c, i) => (
            <div key={c.restaurantId} style={{ padding:"10px 14px", borderTop:i===0?"none":"0.5px solid var(--border)", display:"flex", alignItems:"center", gap:10 }}>
              <span style={{ fontSize:20, flexShrink:0 }}>{c.emoji}</span>
              <div style={{ flex:1, minWidth:0 }}>
                <p style={{ fontSize:13, fontWeight:600, color:"var(--t1)", marginBottom:1 }}>{c.name}</p>
                <p style={{ fontSize:11, color:"var(--t3)" }}>{c.count} orders{c.notes ? ` · "${c.notes.split(";")[0].trim()}"` : ""}</p>
              </div>
              <div style={{ textAlign:"right", flexShrink:0 }}>
                <p style={{ fontSize:16, fontWeight:800, color:c.labelColor, lineHeight:1, fontFamily:"monospace" }}>{c.avg}</p>
                <p style={{ fontSize:9, color:"var(--t3)", lineHeight:1.3 }}>/5 mood</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "dishes" && (
        <div>
          {dishScores.length === 0 && (
            <div style={{ padding:"16px 14px", textAlign:"center" }}>
              <p style={{ fontSize:12, color:"var(--t3)", lineHeight:1.65 }}>Order the same dish 2+ times and rate both to see dish-level mood scores.</p>
            </div>
          )}
          {dishScores.slice(0,10).map((d, i) => {
            const rest = RESTAURANTS.find(r => r.id === d.restaurantId);
            return (
              <div key={`${d.restaurantId}-${d.dish}`} style={{ padding:"10px 14px", borderTop:i===0?"none":"0.5px solid var(--border)", display:"flex", alignItems:"center", gap:10 }}>
                <span style={{ fontSize:18, flexShrink:0 }}>{rest?.emoji || "🍽"}</span>
                <div style={{ flex:1, minWidth:0 }}>
                  <p style={{ fontSize:12, fontWeight:700, color:"var(--t1)", marginBottom:1 }}>{d.dish}</p>
                  <p style={{ fontSize:10, color:"var(--t3)" }}>{rest?.name} · {d.count}×{d.notes.length ? ` · "${d.notes[d.notes.length-1]}"` : ""}</p>
                </div>
                <div style={{ textAlign:"right", flexShrink:0 }}>
                  <p style={{ fontSize:15, fontWeight:800, color:d.avg>=4?"var(--green)":d.avg<=2.5?"var(--red)":"var(--amber)", lineHeight:1, fontFamily:"monospace" }}>{d.avg}</p>
                  <p style={{ fontSize:9, color:d.avg>=4.2?"var(--green)":d.avg<=2.4?"var(--red)":"var(--t3)", lineHeight:1.3, fontWeight:600 }}>{d.label}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Main History Screen ───────────────────────────────────────────────────────
// ── Body signals history ─────────────────────────────────────────────────────
function SignalsTab({ person, orders }) {
  const history = getSignalsHistory(person.id, 14);
  const correlation = useMemo(() => computeBodyFoodCorrelations(orders, history), [orders, history]); // eslint-disable-line
  if (history.length === 0) return (
    <div style={{ padding:"32px 16px", textAlign:"center" }}>
      <p style={{ fontSize:40, marginBottom:12 }}>💤</p>
      <p style={{ fontSize:14, fontWeight:700, color:"var(--t1)", marginBottom:6 }}>No body signals yet</p>
      <p style={{ fontSize:12, color:"var(--t3)", lineHeight:1.65 }}>Complete a morning check-in to start tracking sleep, stress, and energy patterns alongside your food data.</p>
    </div>
  );
  const avgSleep = Math.round(history.reduce((s,d)=>s+(d.sleep||3),0)/history.length*10)/10;
  const avgStress = Math.round(history.reduce((s,d)=>s+(d.stress||2),0)/history.length*10)/10;
  const exerciseDays = history.filter(d=>d.exercise).length;
  return (
    <div style={{ padding:"0 16px" }}>
      <div style={{ display:"flex", gap:8, marginBottom:14 }}>
        <div style={{ flex:1, padding:"11px 12px", background:"var(--blight)", borderRadius:12, textAlign:"center", border:"0.5px solid rgba(26,107,74,0.2)" }}>
          <p style={{ fontSize:20, fontWeight:800, color:"var(--bodyos)", lineHeight:1 }}>{avgSleep}</p>
          <p style={{ fontSize:10, color:"var(--t3)", marginTop:2 }}>avg sleep /5</p>
        </div>
        <div style={{ flex:1, padding:"11px 12px", background:avgStress>=2.5?"var(--amber-bg)":"var(--green-bg)", borderRadius:12, textAlign:"center", border:`0.5px solid ${avgStress>=2.5?"rgba(217,119,6,0.2)":"rgba(22,163,74,0.2)"}` }}>
          <p style={{ fontSize:20, fontWeight:800, color:avgStress>=2.5?"var(--amber)":"var(--green)", lineHeight:1 }}>{avgStress}</p>
          <p style={{ fontSize:10, color:"var(--t3)", marginTop:2 }}>avg stress /3</p>
        </div>
        <div style={{ flex:1, padding:"11px 12px", background:"var(--s2)", borderRadius:12, textAlign:"center" }}>
          <p style={{ fontSize:20, fontWeight:800, color:"var(--t1)", lineHeight:1 }}>{exerciseDays}</p>
          <p style={{ fontSize:10, color:"var(--t3)", marginTop:2 }}>exercise days</p>
        </div>
      </div>
      {/* Body × Food correlation insights */}
      {correlation && (
        <div style={{ marginBottom:14 }}>
          <p style={{ fontSize:12, fontWeight:700, color:"var(--t2)", marginBottom:8 }}>How your body state affects food mood</p>

          {correlation.sleepCorrelation && Math.abs(correlation.sleepCorrelation.gap) >= 0.4 && (
            <div style={{ background:correlation.sleepCorrelation.gap>=0.4?"var(--green-bg)":"var(--amber-bg)", borderRadius:12, padding:"11px 13px", marginBottom:8, border:`0.5px solid ${correlation.sleepCorrelation.gap>=0.4?"rgba(22,163,74,0.2)":"rgba(217,119,6,0.2)"}` }}>
              <p style={{ fontSize:12, fontWeight:700, color:correlation.sleepCorrelation.gap>=0.4?"var(--green)":"var(--amber)", marginBottom:4 }}>💤 Sleep shifts your food mood by {correlation.sleepCorrelation.gap} points</p>
              <p style={{ fontSize:11, color:"var(--t2)", lineHeight:1.6 }}>
                Good sleep nights: {correlation.sleepCorrelation.goodAvg}/5 food mood ({correlation.sleepCorrelation.sampleGood} meals) · Poor sleep: {correlation.sleepCorrelation.poorAvg}/5 ({correlation.sleepCorrelation.samplePoor} meals)
              </p>
              {correlation.sleepCorrelation.gap >= 0.8 && <p style={{ fontSize:11, color:"var(--t2)", marginTop:3, fontStyle:"italic" }}>Sleep quality is your biggest lever — bigger even than which restaurant you order from.</p>}
            </div>
          )}

          {correlation.stressCorrelation && Math.abs(correlation.stressCorrelation.gap) >= 0.4 && (
            <div style={{ background:"var(--amber-bg)", borderRadius:12, padding:"11px 13px", marginBottom:8, border:"0.5px solid rgba(217,119,6,0.2)" }}>
              <p style={{ fontSize:12, fontWeight:700, color:"var(--amber)", marginBottom:4 }}>🔴 Stress shifts your food mood by {correlation.stressCorrelation.gap} points</p>
              <p style={{ fontSize:11, color:"var(--t2)", lineHeight:1.6 }}>
                Low stress: {correlation.stressCorrelation.lowAvg}/5 · High stress: {correlation.stressCorrelation.highAvg}/5 food mood
              </p>
            </div>
          )}

          {correlation.exerciseCorrelation && Math.abs(correlation.exerciseCorrelation.gap) >= 0.3 && (
            <div style={{ background:"var(--blight)", borderRadius:12, padding:"11px 13px", marginBottom:8, border:"0.5px solid rgba(26,107,74,0.2)" }}>
              <p style={{ fontSize:12, fontWeight:700, color:"var(--bodyos)", marginBottom:4 }}>🏃 Exercise {correlation.exerciseCorrelation.gap > 0 ? "boosts" : "affects"} food mood by {Math.abs(correlation.exerciseCorrelation.gap)} points</p>
              <p style={{ fontSize:11, color:"var(--t2)", lineHeight:1.6 }}>
                Active days: {correlation.exerciseCorrelation.activeAvg}/5 · Rest days: {correlation.exerciseCorrelation.restAvg}/5
              </p>
            </div>
          )}

          {correlation.restVariance.length > 0 && correlation.restVariance[0].gap >= 0.6 && (
            <div style={{ background:"var(--surface)", borderRadius:12, padding:"11px 13px", border:"0.5px solid var(--border2)", boxShadow:"var(--sh1)" }}>
              <p style={{ fontSize:12, fontWeight:700, color:"var(--t1)", marginBottom:6 }}>Most sleep-sensitive restaurant</p>
              {correlation.restVariance.slice(0,2).map(r => {
                const rest = RESTAURANTS.find(x=>x.id===r.restaurantId);
                return (
                  <div key={r.restaurantId} style={{ display:"flex", alignItems:"center", gap:8, marginBottom:4 }}>
                    <span style={{ fontSize:16 }}>{rest?.emoji||"🍽"}</span>
                    <div style={{ flex:1 }}>
                      <p style={{ fontSize:12, fontWeight:600, color:"var(--t1)" }}>{rest?.name}</p>
                      <p style={{ fontSize:11, color:"var(--t3)" }}>Good sleep: {r.goodSleepAvg}/5 · Poor sleep: {r.poorSleepAvg}/5 (gap: {r.gap})</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {!correlation && history.length >= 3 && (
        <div style={{ padding:"11px 13px", background:"var(--s2)", borderRadius:12, marginBottom:12 }}>
          <p style={{ fontSize:12, color:"var(--t3)", lineHeight:1.6 }}>Not enough matched data yet. Rate more orders and the sleep/stress correlation will surface automatically.</p>
        </div>
      )}

      {history.map((d, i) => {
        const date = new Date(d.date);
        const dateStr = date.toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short"});
        return (
          <div key={d.date} style={{ background:"var(--surface)", border:"0.5px solid var(--border2)", borderRadius:12, padding:"11px 13px", marginBottom:8, boxShadow:"var(--sh1)", display:"flex", alignItems:"center", gap:10, animation:`popIn .3s ${i*0.04}s ease both` }}>
            <div style={{ flexShrink:0, textAlign:"center", minWidth:44 }}>
              <p style={{ fontSize:11, fontWeight:700, color:"var(--t1)" }}>{dateStr.split(" ")[0]}</p>
              <p style={{ fontSize:10, color:"var(--t3)" }}>{dateStr.split(" ").slice(1).join(" ")}</p>
            </div>
            <div style={{ width:"0.5px", height:28, background:"var(--border2)", flexShrink:0 }}/>
            <div style={{ display:"flex", gap:12, flex:1 }}>
              <div style={{ textAlign:"center" }}>
                <p style={{ fontSize:14 }}>{"💤".repeat(Math.max(1,Math.round(d.sleep/2)))}</p>
                <p style={{ fontSize:9, color:"var(--t3)" }}>sleep {d.sleep}/5</p>
              </div>
              <div style={{ textAlign:"center" }}>
                <p style={{ fontSize:14 }}>{["","🟢","🟡","🔴"][d.stress]}</p>
                <p style={{ fontSize:9, color:"var(--t3)" }}>stress {d.stress}/3</p>
              </div>
              {d.exercise !== undefined && (
                <div style={{ textAlign:"center" }}>
                  <p style={{ fontSize:14 }}>{d.exercise?"🏃":"🛋"}</p>
                  <p style={{ fontSize:9, color:"var(--t3)" }}>{d.exercise?"active":"rest"}</p>
                </div>
              )}
            </div>
            {d.note && <p style={{ fontSize:11, color:"var(--t3)", fontStyle:"italic", maxWidth:100, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>"{d.note}"</p>}
          </div>
        );
      })}
    </div>
  );
}

export default function HistoryScreen({ orders, weather, person, onRate, bodySignals }) {
  const [filter, setFilter] = useState("all"); // "all"|"rated"|"unrated"|"high"|"low"
  const [tab,    setTab]    = useState("history"); // "history"|"patterns"

  const filtered = useMemo(() => {
    switch(filter) {
      case "rated":   return orders.filter(o => o.moodScore != null);
      case "unrated": return orders.filter(o => o.moodScore == null);
      case "high":    return orders.filter(o => o.moodScore >= 4);
      case "low":     return orders.filter(o => o.moodScore != null && o.moodScore <= 2);
      default:        return orders;
    }
  }, [orders, filter]);

  const rated   = orders.filter(o => o.moodScore != null).length;
  const unrated = orders.length - rated;

  return (
    <div style={{ paddingBottom:16 }}>
      <ConditionsBar weather={weather} person={person} bodySignals={bodySignals}/>

      {/* Tab selector */}
      <div style={{ padding:"12px 16px 0" }}>
        <div style={{ display:"flex", background:"var(--s2)", borderRadius:12, padding:3, border:"0.5px solid var(--border2)", marginBottom:14 }}>
          {[["history","🗂 Orders"],["patterns","📊 Patterns"],["signals","💤 Body Signals"]].map(([id,lbl]) => (
            <button key={id} onClick={()=>setTab(id)} style={{ flex:1, padding:"9px 4px", borderRadius:10, border:"none", fontSize:12, fontWeight:700, cursor:"pointer", fontFamily:"var(--sans)", background:tab===id?"var(--surface)":"transparent", color:tab===id?"var(--t1)":"var(--t3)", boxShadow:tab===id?"var(--sh1)":"none", transition:"all .18s" }}>
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {tab === "history" && (
        <>
          {/* Stats */}
          <div style={{ padding:"0 16px 10px", display:"flex", gap:8 }}>
            <div style={{ flex:1, padding:"10px 12px", background:"var(--blight)", borderRadius:11, border:"0.5px solid rgba(26,107,74,0.2)", textAlign:"center" }}>
              <p style={{ fontSize:20, fontWeight:800, color:"var(--bodyos)", lineHeight:1 }}>{rated}</p>
              <p style={{ fontSize:10, color:"var(--t3)", marginTop:2 }}>rated</p>
            </div>
            <div style={{ flex:1, padding:"10px 12px", background:unrated>5?"var(--amber-bg)":"var(--s2)", borderRadius:11, border:`0.5px solid ${unrated>5?"rgba(217,119,6,0.2)":"var(--border2)"}`, textAlign:"center" }}>
              <p style={{ fontSize:20, fontWeight:800, color:unrated>5?"var(--amber)":"var(--t1)", lineHeight:1 }}>{unrated}</p>
              <p style={{ fontSize:10, color:"var(--t3)", marginTop:2 }}>unrated</p>
            </div>
            <div style={{ flex:1, padding:"10px 12px", background:"var(--s2)", borderRadius:11, border:"0.5px solid var(--border2)", textAlign:"center" }}>
              <p style={{ fontSize:20, fontWeight:800, color:"var(--t1)", lineHeight:1 }}>{orders.length}</p>
              <p style={{ fontSize:10, color:"var(--t3)", marginTop:2 }}>total</p>
            </div>
          </div>

          {unrated > 0 && (
            <div style={{ margin:"0 16px 10px", padding:"10px 13px", background:"var(--amber-bg)", borderRadius:12, border:"0.5px solid rgba(217,119,6,0.2)" }}>
              <p style={{ fontSize:12, color:"var(--amber)", fontWeight:600 }}>⚡ {unrated} orders unrated — each rating sharpens {person.name}'s BodyOS model</p>
            </div>
          )}

          {/* Filter chips */}
          <div style={{ padding:"0 16px 10px" }}>
            <div style={{ display:"flex", gap:6, overflowX:"auto", paddingBottom:2 }}>
              {[["all","All"],["unrated","Unrated ⭐"],["rated","Rated"],["high","Best (4-5/5)"],["low","Rough (1-2/5)"]].map(([id,lbl]) => (
                <button key={id} onClick={()=>setFilter(id)} style={{ flexShrink:0, fontSize:11, fontWeight:600, padding:"6px 11px", borderRadius:20, background:filter===id?"var(--bodyos)":"var(--s2)", color:filter===id?"#fff":"var(--t2)", border:filter===id?"none":"0.5px solid var(--border2)", cursor:"pointer", fontFamily:"var(--sans)", transition:"all .15s" }}>
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          {/* Orders */}
          <div style={{ padding:"0 16px" }}>
            {filtered.length === 0 && (
              <div style={{ textAlign:"center", padding:"32px 16px" }}>
                <p style={{ fontSize:13, color:"var(--t3)", lineHeight:1.65 }}>No {filter==="unrated"?"unrated orders":filter==="high"?"high-rated orders":filter==="low"?"low-rated orders":"orders"} yet.</p>
              </div>
            )}
            {filtered.map(order => (
              <OrderCard key={order.id} order={order} onRate={onRate}/>
            ))}
          </div>
        </>
      )}

      {tab === "patterns" && <PatternCard orders={orders}/>}
      {tab === "signals" && <SignalsTab person={person} orders={orders}/>}
    </div>
  );
}
