import { useState, useEffect, useCallback, useRef } from "react";
import { ORDERS, RESTAURANTS } from "./data/dummyData";
import { fetchWeatherAQI, aqiColor, aqiLabel, getMorningBriefing, onGeminiKeyError, getLowRatingInsight, getProactiveSuggestion } from "./utils/aiEngine";
import { getLiveDeviceContext, SLOT_ICON, SLOT_MEAL } from "./utils/timeContext";
import { getProfiles, getOrdersWithRatings, saveRating, saveProfile, getTodaySignals, saveBodySignals, getUnpromptedOrders, markRatingPrompted } from "./utils/profileStore";
import AQIScreen      from "./pages/AQIScreen";
import ScanScreen     from "./pages/ScanScreen";
import EatScreen      from "./pages/EatScreen";
import HistoryScreen  from "./pages/HistoryScreen";
import WeeklyPlanner  from "./pages/WeeklyPlanner";
import ApiModal       from "./components/ApiModal";
import ProfileSwitcher from "./components/ProfileSwitcher";
import BodyCheckIn    from "./components/BodyCheckIn";

const NAV = [
  { id:"eat",     icon:"🫀",  label:"Ask BodyOS"   },
  { id:"aqi",     icon:"🌬️", label:"Air Quality"  },
  { id:"scan",    icon:"📷",  label:"Scan Dish"    },
  { id:"week",    icon:"📅",  label:"Week Plan"    },
  { id:"history", icon:"📋",  label:"My Data"      },
];

function useLiveClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const id=setInterval(()=>setNow(new Date()),60_000); return()=>clearInterval(id); }, []);
  return now;
}

// ── Profile edit modal ────────────────────────────────────────────────────────
function ProfileEditModal({ profile, onSave, onClose }) {
  const [notes, setNotes] = useState(profile.notes||"");
  const [area,  setArea]  = useState(profile.area||"");
  const [goal,  setGoal]  = useState(profile.goalHint||"");
  const [diet,  setDiet]  = useState(profile.dietHint||"");
  return (
    <div className="modal-bg" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="modal-sheet">
        <div className="modal-handle"/>
        <h3 style={{fontSize:18,marginBottom:4}}>{profile.name}'s profile</h3>
        <p style={{fontSize:12,color:"var(--t3)",marginBottom:16}}>BodyOS infers most things from orders. Add notes for things it can't know.</p>
        <div style={{display:"flex",flexDirection:"column",gap:12}}>
          <div>
            <label style={{fontSize:12,fontWeight:600,color:"var(--t2)",display:"block",marginBottom:4}}>Location</label>
            <input value={area} onChange={e=>setArea(e.target.value)} placeholder="e.g. Gurgaon, Haryana"
              style={{width:"100%",padding:"9px 12px",background:"var(--s2)",border:"0.5px solid var(--border2)",borderRadius:9,fontSize:13,fontFamily:"var(--sans)",color:"var(--t1)",outline:"none",boxSizing:"border-box"}}/>
          </div>
          <div>
            <label style={{fontSize:12,fontWeight:600,color:"var(--t2)",display:"block",marginBottom:4}}>Diet</label>
            <select value={diet} onChange={e=>setDiet(e.target.value)} style={{width:"100%",padding:"9px 12px",background:"var(--s2)",border:"0.5px solid var(--border2)",borderRadius:9,fontSize:13,fontFamily:"var(--sans)",color:"var(--t1)",outline:"none"}}>
              <option value="">Auto-detect from orders</option>
              <option value="non-veg">Non-vegetarian</option>
              <option value="vegetarian">Vegetarian</option>
              <option value="vegan">Vegan</option>
            </select>
          </div>
          <div>
            <label style={{fontSize:12,fontWeight:600,color:"var(--t2)",display:"block",marginBottom:4}}>Goal</label>
            <select value={goal} onChange={e=>setGoal(e.target.value)} style={{width:"100%",padding:"9px 12px",background:"var(--s2)",border:"0.5px solid var(--border2)",borderRadius:9,fontSize:13,fontFamily:"var(--sans)",color:"var(--t1)",outline:"none"}}>
              <option value="">Auto-infer from orders</option>
              <option value="energy">More energy</option>
              <option value="sleep">Better sleep</option>
              <option value="health">Lighter eating / health</option>
              <option value="budget">Smart spending</option>
            </select>
          </div>
          <div>
            <label style={{fontSize:12,fontWeight:600,color:"var(--t2)",display:"block",marginBottom:4}}>Notes for BodyOS</label>
            <textarea value={notes} onChange={e=>setNotes(e.target.value)}
              placeholder="e.g. diabetic, lactose intolerant, gym 3x/week, big presentation on Thursdays…"
              rows={3} style={{width:"100%",padding:"9px 12px",background:"var(--s2)",border:"0.5px solid var(--border2)",borderRadius:9,fontSize:13,fontFamily:"var(--sans)",color:"var(--t1)",outline:"none",resize:"none",boxSizing:"border-box"}}/>
            <p style={{fontSize:11,color:"var(--t3)",marginTop:4}}>These notes directly affect every recommendation. Be specific.</p>
          </div>
        </div>
        <div style={{display:"flex",gap:8,marginTop:18}}>
          <button onClick={()=>{onSave({notes,area:area||profile.area,goalHint:goal||null,dietHint:diet||null});onClose();}} className="btn btn-bos" style={{flex:1,padding:"12px"}}>Save</button>
          <button onClick={onClose} className="btn btn-soft" style={{padding:"12px 16px"}}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

// ── Morning rating card ───────────────────────────────────────────────────────
function MorningRatingCard({ order, person, onRate, onDismiss }) {
  const rest = RESTAURANTS.find(r => r.id === order.restaurantId);
  const [done, setDone] = useState(false);
  const MOODS = [{s:1,e:"😞"},{s:2,e:"😕"},{s:3,e:"😐"},{s:4,e:"😊"},{s:5,e:"🤩"}];
  return (
    <div style={{margin:"8px 16px 0",background:"var(--surface)",borderRadius:14,padding:"14px 15px",border:"0.5px solid var(--border2)",boxShadow:"var(--sh2)"}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:8}}>
        <p style={{fontSize:12,fontWeight:700,color:"var(--t1)"}}>How's {person.name} feeling after {rest?.name || "last night's order"}?</p>
        <button onClick={()=>{markRatingPrompted(person.id,order.id);onDismiss();}} style={{fontSize:16,color:"var(--t4)",background:"none",border:"none",cursor:"pointer",padding:0}}>×</button>
      </div>
      {!done ? (
        <div style={{display:"flex",gap:8,justifyContent:"space-between"}}>
          {MOODS.map(m=>(
            <button key={m.s} onClick={()=>{onRate(order.id,m.s,"morning",null);markRatingPrompted(person.id,order.id);setDone(true);}}
              style={{flex:1,padding:"8px 4px",borderRadius:10,border:"0.5px solid var(--border2)",background:"var(--surface)",cursor:"pointer",fontSize:22,lineHeight:1,transition:"all .15s"}}
              onMouseEnter={e=>e.currentTarget.style.background="var(--blight)"}
              onMouseLeave={e=>e.currentTarget.style.background="var(--surface)"}>
              {m.e}
            </button>
          ))}
        </div>
      ) : (
        <p style={{fontSize:12,color:"var(--bodyos)",fontWeight:600}}>✓ Rated — your model just got sharper</p>
      )}
    </div>
  );
}

// ── Low rating insight card ──────────────────────────────────────────────────
function LowRatingCard({ insight, onDismiss }) {
  if (!insight) return null;
  return (
    <div style={{margin:"8px 16px 0",padding:"12px 14px",background:"var(--surface)",borderRadius:14,border:"0.5px solid var(--border2)",boxShadow:"var(--sh2)",borderLeft:"3px solid var(--red)"}}>
      <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:6}}>
        <p style={{fontSize:12,fontWeight:700,color:"var(--red)"}}>📊 Here's what likely happened</p>
        <button onClick={onDismiss} style={{fontSize:16,color:"var(--t4)",background:"none",border:"none",cursor:"pointer",padding:0,lineHeight:1}}>×</button>
      </div>
      <p style={{fontSize:13,color:"var(--t1)",lineHeight:1.65,marginBottom:6}}>{insight.why}</p>
      {insight.pattern&&<p style={{fontSize:12,color:"var(--amber)",lineHeight:1.55,marginBottom:6,fontStyle:"italic"}}>{insight.pattern}</p>}
      <p style={{fontSize:12,color:"var(--bodyos)",fontWeight:600,lineHeight:1.55}}>→ {insight.recovery}</p>
    </div>
  );
}

// ── Proactive bar ─────────────────────────────────────────────────────────────
function ProactiveBar({ suggestion, onDismiss, onAction }) {
  if (!suggestion) return null;
  const color = suggestion.urgency==="high"?"var(--red)":suggestion.urgency==="medium"?"var(--amber)":"var(--bodyos)";
  const bg    = suggestion.urgency==="high"?"var(--red-bg)":suggestion.urgency==="medium"?"var(--amber-bg)":"var(--blight)";
  return (
    <div style={{margin:"8px 16px 0",padding:"10px 13px",background:bg,borderRadius:12,border:`0.5px solid ${color}30`,display:"flex",alignItems:"center",gap:10}}>
      <p style={{flex:1,fontSize:12,color:"var(--t1)",lineHeight:1.55}}>{suggestion.message}</p>
      <div style={{display:"flex",gap:6,flexShrink:0}}>
        {suggestion.action&&<button onClick={onAction} style={{fontSize:11,fontWeight:700,padding:"5px 10px",borderRadius:20,background:color,color:"#fff",border:"none",cursor:"pointer",fontFamily:"var(--sans)",whiteSpace:"nowrap"}}>{suggestion.action}</button>}
        <button onClick={onDismiss} style={{fontSize:16,color:"var(--t4)",background:"none",border:"none",cursor:"pointer",padding:"0 2px"}}>×</button>
      </div>
    </div>
  );
}

// ── Morning briefing bar ──────────────────────────────────────────────────────
function MorningBriefingBar({ briefing, onDismiss }) {
  if (!briefing) return null;
  const [exp, setExp] = useState(false);
  return (
    <div style={{margin:"8px 16px 0",background:"var(--blight)",borderRadius:14,border:"0.5px solid rgba(26,107,74,0.25)",overflow:"hidden"}}>
      <div style={{padding:"11px 14px",display:"flex",alignItems:"flex-start",gap:10}}>
        <span style={{fontSize:18,flexShrink:0}}>🌅</span>
        <div style={{flex:1}}>
          <p style={{fontSize:13,fontWeight:700,color:"var(--t1)",marginBottom:2}}>{briefing.greeting}</p>
          <p style={{fontSize:12,color:"var(--t2)",lineHeight:1.55}}>{briefing.bodyStatus}</p>
        </div>
        <div style={{display:"flex",gap:6,flexShrink:0}}>
          <button onClick={()=>setExp(v=>!v)} style={{fontSize:10,color:"var(--bodyos)",background:"none",border:"none",cursor:"pointer",fontFamily:"var(--sans)",fontWeight:600}}>{exp?"Less":"More"}</button>
          <button onClick={onDismiss} style={{fontSize:16,color:"var(--t4)",background:"none",border:"none",cursor:"pointer",padding:0}}>×</button>
        </div>
      </div>
      {exp&&(
        <div style={{padding:"0 14px 12px",borderTop:"0.5px solid rgba(26,107,74,0.15)"}} className="slide-down">
          {briefing.foodInsight&&<p style={{fontSize:12,color:"var(--t2)",lineHeight:1.6,marginBottom:6,marginTop:8}}>{briefing.foodInsight}</p>}
          {briefing.recommendation&&<p style={{fontSize:12,color:"var(--bodyos)",fontWeight:600,lineHeight:1.5}}>{briefing.recommendation}</p>}
          {briefing.aqiNote&&<p style={{fontSize:11,color:"var(--amber)",marginTop:5}}>{briefing.aqiNote}</p>}
        </div>
      )}
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────────────────────
export default function App() {
  const [tab,          setTab]          = useState("eat");
  const [apiKey,       setApiKey]       = useState(() => localStorage.getItem("bos_key")||"");
  const [showModal,    setShowModal]    = useState(false);
  const [platform,     setPlatform]     = useState("zomato");
  const [activeProfileId, setActiveProfileId] = useState("rahul");
  const [profiles,     setProfiles]     = useState(() => getProfiles());
  const [ordersMap,    setOrdersMap]    = useState({});
  const [weatherMap,   setWeatherMap]   = useState({});
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [proactive,    setProactive]    = useState(null);
  const [briefing,     setBriefing]     = useState(null);
  const [showCheckIn,  setShowCheckIn]  = useState(false);
  const [bodySignals,  setBodySignals]  = useState(null);
  const [morningOrder, setMorningOrder] = useState(null); // unrated order to prompt
  const [lowRatingInsight, setLowRatingInsight] = useState(null); // post 1-2/5 insight
  const [loadingAQI,   setLoadingAQI]   = useState(true);
  const [aiStatus,     setAiStatus]     = useState("ok"); // "ok"|"error"|"checking"

  const proactiveLoaded = useRef({});

  // Handle navigation events from child screens (e.g. "Go to week plan" button)
  useEffect(() => {
    const handler = (e) => setTab(e.detail);
    window.addEventListener('bodyos-nav', handler);
    return () => window.removeEventListener('bodyos-nav', handler);
  }, []);

  // Register Gemini key error callback — shows error state in topbar
  useEffect(() => {
    onGeminiKeyError(() => setAiStatus("error"));
  }, []);

  const now    = useLiveClock();
  const device = getLiveDeviceContext();
  const slot   = device.slot;
  const hour   = now.getHours();
  const isMorning = hour >= 6 && hour < 11;

  const activePerson  = profiles.find(p=>p.id===activeProfileId)||profiles[0];
  const activeOrders  = ordersMap[activeProfileId] || getOrdersWithRatings(activeProfileId);
  const activeWeather = weatherMap[activeProfileId] || null;

  // Load orders for all profiles
  useEffect(()=>{
    const map = {};
    getProfiles().forEach(p=>{ map[p.id] = getOrdersWithRatings(p.id); });
    setOrdersMap(map);
  },[]);

  // Load today's body signals
  useEffect(()=>{
    const signals = getTodaySignals(activeProfileId);
    setBodySignals(signals);
    // Show check-in prompt in morning if no signals yet
    if (isMorning && !signals && activeProfileId === "rahul") {
      setTimeout(() => setShowCheckIn(true), 2000);
    }
  },[activeProfileId]);

  // Find unrated morning order
  useEffect(()=>{
    if (!isMorning || !activeOrders.length) return;
    const unprompted = getUnpromptedOrders(activeProfileId, activeOrders);
    if (unprompted.length > 0) setMorningOrder(unprompted[0]);
  },[activeProfileId, activeOrders.length]);

  // AQI fetch per profile
  const fetchAQIForProfile = useCallback(async (profile) => {
    const w = await fetchWeatherAQI(profile.lat, profile.lon);
    setWeatherMap(prev => ({ ...prev, [profile.id]:w }));
    return w;
  }, []);

  useEffect(()=>{
    setLoadingAQI(true);
    fetchAQIForProfile(activePerson).then(()=>setLoadingAQI(false));
  },[activePerson.id, activePerson.lat, activePerson.lon]); // eslint-disable-line

  useEffect(()=>{
    profiles.filter(p=>p.id!==activeProfileId).forEach(p=>fetchAQIForProfile(p));
  },[profiles]); // eslint-disable-line

  // Morning briefing (once per morning per profile)
  useEffect(()=>{
    if (!isMorning || !activeWeather || !activeOrders.length) return;
    const key = `bos_briefed_${activeProfileId}_${new Date().toDateString()}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    getMorningBriefing(activeOrders, activeWeather, activePerson, bodySignals, apiKey)
      .then(b => setBriefing(b));
  },[activeWeather, isMorning, bodySignals]); // eslint-disable-line

  // Proactive suggestion
  useEffect(()=>{
    if (!activeWeather || !activeOrders.length || proactiveLoaded.current[activeProfileId]) return;
    proactiveLoaded.current[activeProfileId] = true;
    getProactiveSuggestion(activeOrders, activeWeather, activePerson, apiKey, bodySignals)
      .then(s => { if (s && !isMorning) setProactive(s); });
  },[activeWeather, activeOrders.length]); // eslint-disable-line

  const saveKey = k => { const v=k.trim(); localStorage.setItem("bos_key",v); setApiKey(v); setAiStatus("ok"); setShowModal(false); };

  const rateMood = useCallback((orderId, score, moodTime="morning", moodNote=null) => {
    saveRating(activeProfileId, orderId, score, moodTime, moodNote);
    setOrdersMap(prev => ({
      ...prev,
      [activeProfileId]: (prev[activeProfileId]||[]).map(o=>o.id===orderId?{...o,moodScore:score,moodTime,moodNote}:o),
    }));
    // Fire AI insight for low ratings
    if (score <= 2) {
      const order = activeOrders.find(o => o.id === orderId);
      if (order) {
        const rest = RESTAURANTS.find(r => r.id === order.restaurantId);
        if (rest) {
          getLowRatingInsight(order, rest, activeOrders, activePerson, apiKey)
            .then(ins => setLowRatingInsight(ins));
        }
      }
    }
  }, [activeProfileId, activeOrders, activePerson, apiKey]);

  const handleSwitchProfile = useCallback((id) => {
    setActiveProfileId(id);
    setProactive(null); setBriefing(null); setBodySignals(null); setMorningOrder(null);
  }, []);

  const handleEditSave = (changes) => {
    saveProfile(activeProfileId, changes);
    setProfiles(getProfiles());
    const updated = getProfiles().find(p=>p.id===activeProfileId);
    if (updated) fetchAQIForProfile(updated);
  };

  const handleCheckInComplete = (signals) => {
    setBodySignals(signals);
    setShowCheckIn(false);
    // Regenerate briefing with new signals
    if (activeWeather) {
      getMorningBriefing(activeOrders, activeWeather, activePerson, signals, apiKey)
        .then(b => setBriefing(b));
    }
  };

  const brand = platform==="zomato"?"#E23744":"#FC8019";
  useEffect(()=>{ document.documentElement.style.setProperty("--brand",brand); },[brand]);

  const aqi     = activeWeather?.aqi || 0;
  const aqiBadge= aqi>0 ? { color:aqiColor(aqi), bg:aqi>150?"#FEF2F2":aqi>100?"#FFF7ED":aqi>60?"#FFFBEB":"#F0FDF4" } : null;
  const timeStr = now.toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit",hour12:true});
  const activePersonWithPlatform = { ...activePerson, activePlatform: platform };

  const sharedProps = {
    orders:  activeOrders,
    weather: activeWeather,
    person:  activePersonWithPlatform,
    apiKey,
    platform,
    onRate:  rateMood,
  };

  return (
    <>
      {showModal && <ApiModal currentKey={apiKey} onSave={saveKey} onClose={()=>setShowModal(false)}/>}
      {showEditProfile && <ProfileEditModal profile={activePerson} onSave={handleEditSave} onClose={()=>setShowEditProfile(false)}/>}
      {showCheckIn && (
        <BodyCheckIn person={activePerson} onComplete={handleCheckInComplete} onDismiss={()=>setShowCheckIn(false)}/>
      )}

      {/* Topbar */}
      <header className="topbar">
        <div style={{display:"flex",alignItems:"center",gap:7}}>
          <span className="topbar-brand" style={{color:brand}}>{platform==="zomato"?"Zomato":"Swiggy"}</span>
          <div style={{display:"flex",alignItems:"center",gap:4,padding:"3px 8px",borderRadius:20,background:"var(--s2)",border:"0.5px solid var(--border2)"}}>
            <span style={{fontSize:11}}>{SLOT_ICON[slot]}</span>
            <span style={{fontSize:10,fontWeight:600,color:"var(--t2)"}}>{timeStr}</span>
            <span style={{fontSize:9,color:"var(--t3)"}}>· {SLOT_MEAL[slot]}</span>
          </div>
          {/* Body signals indicator */}
          {bodySignals && (
            <button onClick={()=>setShowCheckIn(true)} style={{display:"flex",alignItems:"center",gap:3,padding:"3px 8px",borderRadius:20,background:"var(--blight)",border:"0.5px solid rgba(26,107,74,0.25)",cursor:"pointer",fontFamily:"var(--sans)"}}>
              <span style={{fontSize:10}}>{"💤".repeat(Math.round(bodySignals.sleep/2))}</span>
              <span style={{fontSize:9,fontWeight:600,color:"var(--bodyos)"}}>signals ✓</span>
            </button>
          )}
          {!bodySignals && isMorning && (
            <button onClick={()=>setShowCheckIn(true)} style={{fontSize:10,fontWeight:600,padding:"3px 8px",borderRadius:20,background:"var(--amber-bg)",border:"0.5px solid rgba(217,119,6,0.25)",color:"var(--amber)",cursor:"pointer",fontFamily:"var(--sans)"}}>
              + signals
            </button>
          )}
        </div>

        <div style={{display:"flex",alignItems:"center",gap:5}}>
          {aqiBadge&&(
            <button onClick={()=>setTab("aqi")} style={{display:"flex",alignItems:"center",gap:4,padding:"4px 8px",borderRadius:20,background:aqiBadge.bg,border:`0.5px solid ${aqiBadge.color}40`,cursor:"pointer",fontFamily:"var(--sans)"}}>
              <span style={{width:5,height:5,borderRadius:"50%",background:aqiBadge.color,display:"inline-block",animation:aqi>100?"pulse 2s ease-in-out infinite":"none"}}/>
              <span style={{fontSize:10,fontWeight:700,color:aqiBadge.color}}>AQI {aqi}</span>
              {activePerson.id!=="rahul"&&<span style={{fontSize:8,color:aqiBadge.color,opacity:0.7}}>{activePerson.area.split(",")[0]}</span>}
            </button>
          )}
          <div className="plat-wrap">
            {["zomato","swiggy"].map(p=>(
              <button key={p} className={`plat-btn ${platform===p?"on":""}`} onClick={()=>setPlatform(p)} style={platform===p?{background:p==="zomato"?"#E23744":"#FC8019"}:{}}>{p==="zomato"?"Z":"S"}</button>
            ))}
          </div>
          <ProfileSwitcher profiles={profiles} activeId={activeProfileId} onSwitch={handleSwitchProfile} onEdit={()=>setShowEditProfile(true)}/>
          <button onClick={()=>{setShowModal(true);setAiStatus("ok");}} style={{fontSize:10,fontWeight:700,padding:"5px 8px",borderRadius:16,border:`0.5px solid ${aiStatus==="error"?"var(--red)":apiKey?"var(--bodyos)":"var(--border2)"}`,background:aiStatus==="error"?"var(--red-bg)":apiKey?"var(--blight)":"var(--surface)",color:aiStatus==="error"?"var(--red)":apiKey?"var(--bodyos)":"var(--t3)",cursor:"pointer",whiteSpace:"nowrap",transition:"all .2s",fontFamily:"var(--sans)"}}>
            {apiKey?(aiStatus==="error"?"⚠ Key invalid":"✦ AI on"):"+ Gemini key"}
          </button>
        </div>
      </header>

      {/* Morning rating prompt */}
      {morningOrder && isMorning && (
        <MorningRatingCard order={morningOrder} person={activePerson} onRate={rateMood} onDismiss={()=>setMorningOrder(null)}/>
      )}

      {/* Low rating insight */}
      {lowRatingInsight && (
        <LowRatingCard insight={lowRatingInsight} onDismiss={()=>setLowRatingInsight(null)}/>
      )}

      {/* Morning briefing */}
      {briefing && isMorning && (
        <MorningBriefingBar briefing={briefing} onDismiss={()=>setBriefing(null)}/>
      )}

      {/* Proactive nudge */}
      {proactive && !briefing && (
        <ProactiveBar suggestion={proactive} onDismiss={()=>setProactive(null)}
          onAction={()=>{ setTab(proactive.action==="See immunity dishes"?"aqi":"eat"); setProactive(null); }}/>
      )}

      {/* Main */}
      <main style={{paddingBottom:72}}>
        {loadingAQI && !activeWeather ? (
          <div style={{minHeight:"60dvh",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:14,padding:32}}>
            <div className="spinner"/>
            <div style={{textAlign:"center"}}>
              <p style={{fontSize:13,color:"var(--t2)",lineHeight:1.8,marginBottom:!apiKey?12:0}}>
                {SLOT_ICON[slot]} Fetching live AQI for {activePerson.area.split(",")[0]}<br/>
                Loading {activePerson.name}'s profile<br/>
                Ready in a moment
              </p>
              {!apiKey&&(
                <div style={{padding:"11px 14px",background:"var(--blight)",borderRadius:12,border:"0.5px solid rgba(26,107,74,0.2)",maxWidth:280}}>
                  <p style={{fontSize:12,color:"var(--bodyos)",fontWeight:600,marginBottom:3}}>✦ Add a Gemini key for full AI</p>
                  <p style={{fontSize:11,color:"var(--t2)",lineHeight:1.55}}>Free at aistudio.google.com — unlocks live dish analysis, morning briefings, and personalised recommendations.</p>
                  <button onClick={()=>setShowModal(true)} style={{marginTop:8,fontSize:11,fontWeight:700,padding:"6px 14px",borderRadius:20,background:"var(--bodyos)",color:"#fff",border:"none",cursor:"pointer",fontFamily:"var(--sans)"}}>Add key →</button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <>
            {tab==="eat"     && <EatScreen   {...sharedProps} bodySignals={bodySignals}/>}
            {tab==="aqi"     && <AQIScreen   {...sharedProps} bodySignals={bodySignals}/>}
            {tab==="scan"    && <ScanScreen  {...sharedProps} allProfiles={profiles} allOrdersMap={ordersMap} bodySignals={bodySignals}/>}
            {tab==="week"    && <WeeklyPlanner orders={activeOrders} weather={activeWeather} person={activePersonWithPlatform} apiKey={apiKey} bodySignals={bodySignals}/>}
            {tab==="history" && <HistoryScreen orders={activeOrders} weather={activeWeather} person={activePersonWithPlatform} onRate={rateMood} bodySignals={bodySignals}/>}
          </>
        )}
      </main>

      {/* Nav */}
      <nav className="botnav">
        {NAV.map(n=>(
          <button key={n.id} className={`botnav-btn ${tab===n.id?"on":""}`} onClick={()=>setTab(n.id)} style={{position:"relative"}}>
            <span className="botnav-icon">{n.icon}</span>
            <span className="botnav-label">{n.label}</span>
            {n.id==="aqi"&&aqi>100&&<span style={{position:"absolute",top:2,right:"calc(50% - 14px)",width:7,height:7,borderRadius:"50%",background:aqiColor(aqi),border:"1.5px solid var(--surface)",animation:"pulse 2s ease-in-out infinite"}}/>}
            {n.id==="eat"&&!bodySignals&&isMorning&&<span style={{position:"absolute",top:2,right:"calc(50% - 10px)",width:7,height:7,borderRadius:"50%",background:"var(--amber)",border:"1.5px solid var(--surface)"}}/>}
          </button>
        ))}
      </nav>
    </>
  );
}
