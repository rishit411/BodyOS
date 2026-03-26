import { useState, useEffect } from "react";
import { generateWeeklyPlan, generateWeeklyInsight } from "../utils/aiEngine";
import { predictWeekPatterns, computeUserProfile } from "../utils/inferProfile";
import ConditionsBar from "../components/ConditionsBar";

const RISK_COLOR = { high:"var(--red)", medium:"var(--amber)", low:"var(--green)" };
const RISK_BG    = { high:"var(--red-bg)", medium:"var(--amber-bg)", low:"var(--green-bg)" };
const RISK_BORDER= { high:"rgba(220,38,38,0.2)", medium:"rgba(217,119,6,0.2)", low:"rgba(22,163,74,0.2)" };
const RISK_LABEL = { high:"Tough day", medium:"Average", low:"Strong day" };

function DayCard({ day, i }) {
  const [open, setOpen] = useState(false);
  const color  = RISK_COLOR[day.risk];
  const bg     = RISK_BG[day.risk];
  const border = RISK_BORDER[day.risk];
  return (
    <div onClick={() => setOpen(v=>!v)} style={{ background:"var(--surface)", border:`0.5px solid ${border}`, borderRadius:14, padding:"13px 14px", marginBottom:9, cursor:"pointer", boxShadow:"var(--sh1)", animation:`popIn .35s ${i*0.06}s ease both` }}>
      <div style={{ display:"flex", alignItems:"center", gap:10 }}>
        <div style={{ width:44, height:44, borderRadius:10, background:bg, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
          <span style={{ fontSize:14, fontWeight:800, color, lineHeight:1 }}>{day.day}</span>
          <span style={{ fontSize:9, fontWeight:600, color, lineHeight:1.3 }}>{RISK_LABEL[day.risk]}</span>
        </div>
        <div style={{ flex:1 }}>
          <p style={{ fontSize:13, color:"var(--t1)", lineHeight:1.65 }}>{day.advice}</p>
        </div>
        <span style={{ fontSize:13, color:"var(--t4)", transform:open?"rotate(180deg)":"none", transition:"transform .2s", flexShrink:0 }}>▾</span>
      </div>
      {open && (
        <div style={{ marginTop:10, paddingTop:10, borderTop:"0.5px solid var(--border2)" }} className="slide-down">
          <p style={{ fontSize:12, color:"var(--t3)", lineHeight:1.6 }}>
            {day.risk === "high" && "⚠ This is historically one of your tougher days. Prioritise: order before 8:30pm, low-sodium, under 600 cal. Avoid late-night ordering."}
            {day.risk === "medium" && "Your average day. The usual rules apply — timing matters more than what you order."}
            {day.risk === "low" && "✦ Strong day predicted. Your body handles food well on days like this. Good time to try something new."}
          </p>
        </div>
      )}
    </div>
  );
}

export default function WeeklyPlanner({ orders, weather, person, apiKey, bodySignals }) {
  const [plan,    setPlan]    = useState(null);
  const [insight, setInsight] = useState(null);
  const [loading, setLoading] = useState(true);
  const profile  = computeUserProfile(orders, person);
  const patterns = predictWeekPatterns(orders, profile);

  useEffect(() => {
    if (!orders.length) { setLoading(false); return; }
    generateWeeklyPlan(orders, weather, person, apiKey, bodySignals)
      .then(p => { setPlan(p); setLoading(false); })
      .catch(() => setLoading(false));
  }, [person?.id, apiKey]); // eslint-disable-line

  const now = new Date();
  const isWeekend = [0,6].includes(now.getDay());

  return (
    <div style={{ paddingBottom:24 }}>
      <ConditionsBar weather={weather} person={person} bodySignals={bodySignals}/>

      {/* Header */}
      <div style={{ padding:"16px 16px 0" }}>
        <p style={{ fontSize:10, fontWeight:700, letterSpacing:0.8, color:"var(--t3)", textTransform:"uppercase", marginBottom:4 }}>
          {SLOT_ICON_FROM_DAY()} Week ahead · {person.name}
        </p>
        <h2 style={{ fontSize:22, marginBottom:4 }}>{plan?.headline || `${person.name}'s week plan`}</h2>
        <p style={{ fontSize:12, color:"var(--t3)" }}>AI prediction from {orders.filter(o=>o.moodScore!=null).length} mood ratings</p>
      </div>

      {loading && (
        <div style={{ padding:"32px 16px", textAlign:"center" }}>
          <div className="spinner" style={{ margin:"0 auto 12px" }}/>
          <p style={{ fontSize:13, color:"var(--t3)", lineHeight:1.7 }}>
            {apiKey ? "Gemini is analysing your week patterns…" : "Building your week plan from mood data…"}
          </p>
        </div>
      )}

      {!loading && (
        <>
          {/* Overview card */}
          {bodySignals && (
            <div style={{ margin:"14px 16px 0", padding:"10px 13px", background:"var(--s2)", borderRadius:12, border:"0.5px solid var(--border2)", display:"flex", gap:10, alignItems:"center" }}>
              <span style={{ fontSize:20 }}>{"💤".repeat(Math.max(1,Math.round(bodySignals.sleep/2)))}</span>
              <p style={{ fontSize:12, color:"var(--t2)", lineHeight:1.5 }}>
                Today's signals: Sleep {["","Very poor","Poor","Okay","Good","Excellent"][bodySignals.sleep]}, stress {["","Low","Moderate","High"][bodySignals.stress]}{bodySignals.exercise?" · exercised":""} — factored into this plan.
              </p>
            </div>
          )}
          {(plan?.overview || patterns?.summary) && (
            <div style={{ margin:"14px 16px 0", padding:"13px 15px", background:"var(--blight)", borderRadius:14, border:"0.5px solid rgba(26,107,74,0.2)" }}>
              <p style={{ fontSize:10, fontWeight:700, letterSpacing:0.8, color:"var(--bodyos)", marginBottom:6, textTransform:"uppercase" }}>
                {apiKey ? "✦ AI analysis" : "📊 Pattern analysis"}
              </p>
              <p style={{ fontSize:13, color:"var(--t1)", lineHeight:1.7 }}>{plan?.overview || patterns?.summary}</p>
            </div>
          )}

          {/* Budget week alert */}
          {patterns?.isBudgetWeek && (
            <div style={{ margin:"10px 16px 0", padding:"10px 13px", background:"var(--amber-bg)", borderRadius:12, border:"0.5px solid rgba(217,119,6,0.2)" }}>
              <p style={{ fontSize:12, fontWeight:600, color:"var(--amber)" }}>💰 Week {patterns.weekNum} — budget mode. Best nutrition per rupee this week.</p>
            </div>
          )}

          {/* Days */}
          {/* Personality report — the sharp, data-driven character analysis */}
          {insight && (
            <div style={{ margin:"12px 16px 0", background:"var(--surface)", border:"0.5px solid var(--border2)", borderRadius:14, padding:"14px 15px", boxShadow:"var(--sh1)" }}>
              <p style={{ fontSize:10, fontWeight:700, letterSpacing:0.8, color:apiKey?"var(--bodyos)":"var(--t3)", textTransform:"uppercase", marginBottom:6 }}>{apiKey?"✦ AI personality report":"📊 Pattern analysis"}</p>
              <p style={{ fontSize:13, color:"var(--t1)", lineHeight:1.75, marginBottom:10 }}>{insight.personality}</p>
              {insight.topPattern && (
                <div style={{ padding:"9px 11px", background:"var(--s2)", borderRadius:10, marginBottom:8, border:"0.5px solid var(--border2)" }}>
                  <p style={{ fontSize:10, fontWeight:700, letterSpacing:0.8, color:"var(--t3)", marginBottom:3, textTransform:"uppercase" }}>Biggest pattern</p>
                  <p style={{ fontSize:13, color:"var(--t1)", lineHeight:1.65 }}>{insight.topPattern}</p>
                </div>
              )}
              {insight.oneThing && (
                <div style={{ padding:"9px 11px", background:"var(--blight)", borderRadius:10, border:"0.5px solid rgba(26,107,74,0.2)" }}>
                  <p style={{ fontSize:10, fontWeight:700, letterSpacing:0.8, color:"var(--bodyos)", marginBottom:3, textTransform:"uppercase" }}>One thing this week</p>
                  <p style={{ fontSize:13, color:"var(--t1)", lineHeight:1.65 }}>{insight.oneThing}</p>
                </div>
              )}
            </div>
          )}

          {(plan?.days || patterns?.nextWeek) && (
            <div style={{ padding:"14px 16px 0" }}>
              <p style={{ fontSize:12, fontWeight:700, color:"var(--t2)", marginBottom:10 }}>Day-by-day forecast</p>
              {(plan?.days || patterns?.nextWeek).slice(0,7).map((d, i) => (
                <DayCard key={d.day} day={d} i={i}/>
              ))}
            </div>
          )}

          {/* Big tip */}
          {(plan?.bigTip || patterns) && (
            <div style={{ margin:"4px 16px 0", padding:"14px 15px", background:"var(--surface)", borderRadius:14, border:"0.5px solid var(--border2)", boxShadow:"var(--sh1)", borderLeft:"3px solid var(--bodyos)" }}>
              <p style={{ fontSize:10, fontWeight:700, letterSpacing:0.8, color:"var(--bodyos)", marginBottom:6, textTransform:"uppercase" }}>Your one thing this week</p>
              <p style={{ fontSize:13, color:"var(--t1)", lineHeight:1.7 }}>
                {plan?.bigTip || `On your toughest days (${patterns?.riskDays?.map(d=>d.day).join(", ") || "high-risk days"}): order before 9pm, stay under 600 cal, avoid high-sodium restaurants. That single change is worth ~1.4 points on your mood score.`}
              </p>
            </div>
          )}

          {/* No data state */}
          {!plan && !patterns && (
            <div style={{ padding:"32px 16px", textAlign:"center" }}>
              <p style={{ fontSize:40, marginBottom:12 }}>📊</p>
              <p style={{ fontSize:14, fontWeight:700, color:"var(--t1)", marginBottom:6 }}>Rate 10+ orders for week predictions</p>
              <p style={{ fontSize:12, color:"var(--t3)", lineHeight:1.65 }}>The more you rate, the more accurately BodyOS can predict which days will be tough and why.</p>
            </div>
          )}

          {/* Not yet Sunday nudge */}
          {!isWeekend && (
            <div style={{ margin:"12px 16px 0", padding:"10px 13px", background:"var(--s2)", borderRadius:11 }}>
              <p style={{ fontSize:11, color:"var(--t3)" }}>This plan updates every Sunday with your full week's data.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function SLOT_ICON_FROM_DAY() {
  const h = new Date().getHours();
  if (h < 12) return "🌅";
  if (h < 18) return "🌤️";
  return "🌆";
}
