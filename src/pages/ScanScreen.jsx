import { useState, useRef, useMemo, useCallback } from "react";
import { RESTAURANTS } from "../data/dummyData";
import { scanDishPhoto, scanDishInline, DEMO_SCAN, getHouseholdCompatibility } from "../utils/aiEngine";
import { computeUserProfile, buildPreOrderPrediction } from "../utils/inferProfile";
import { getTimeSlot, SLOT_MEAL, SLOT_ICON } from "../utils/timeContext";
import ConditionsBar from "../components/ConditionsBar";

function MacroBar({ label, value, max, color }) {
  const pct=Math.min(100,Math.round((value/max)*100));
  return (
    <div className="macro-row">
      <span className="macro-label">{label}</span>
      <div className="macro-track"><div className="macro-fill" style={{width:`${pct}%`,background:color}}/></div>
      <span className="macro-val">{value}{label==="Calories"?" kcal":"g"}</span>
    </div>
  );
}

function SodiumGauge({ sodium, personName, isSensitive }) {
  const pct=Math.min(100,Math.round((sodium/2300)*100));
  const color=sodium>1800?"#7F1D1D":sodium>1200?"#EF4444":sodium>800?"#F59E0B":"#22C55E";
  const label=sodium>1800?"Critical":sodium>1200?"Very High":sodium>800?"High":sodium>400?"Moderate":"Low";
  const bg=sodium>1200?"var(--red-bg)":sodium>800?"var(--amber-bg)":"var(--green-bg)";
  return (
    <div style={{padding:"12px 14px",background:bg,borderRadius:12,border:`0.5px solid ${sodium>1200?"rgba(220,38,38,0.25)":sodium>800?"rgba(217,119,6,0.25)":"rgba(22,163,74,0.25)"}`,marginBottom:12}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
        <span style={{fontSize:13,fontWeight:700,color}}>Sodium — {label}</span>
        <span style={{fontSize:12,fontWeight:600,color}}>{sodium.toLocaleString()}mg · {pct}% daily</span>
      </div>
      <div style={{height:7,background:"rgba(0,0,0,0.06)",borderRadius:4,overflow:"hidden"}}>
        <div style={{height:"100%",width:`${pct}%`,background:color,borderRadius:4,transition:"width .8s ease",boxShadow:`0 0 8px ${color}60`}}/>
      </div>
      {sodium>1200&&<p style={{fontSize:11,color,marginTop:6,lineHeight:1.5}}>{sodium>1800?"Exceeds entire daily sodium limit in one meal.":isSensitive?`${personName} is sodium-sensitive — expect mood impact next morning.`:"Above recommended daily limit."}</p>}
    </div>
  );
}

function ScanResult({ result, weather, isPhoto, person }) {
  const m=result.macros||{};
  const sodium=m.sodium||0;
  const slot=getTimeSlot(), mealLbl=SLOT_MEAL[slot];
  const profile=computeUserProfile([], person); // minimal profile for display
  const calCap=slot==="morning"?500:slot==="lunch"?700:slot==="late_night"||slot==="midnight"?400:800;
  const calStatus=m.calories>calCap*1.3?"heavy":m.calories>calCap?"moderate":"fine";
  const calNote=calStatus==="heavy"?`${m.calories} cal is heavy for ${person.name}'s ${mealLbl}${slot==="late_night"?" — expect disrupted sleep":""}`
               :calStatus==="moderate"?`On the higher end for ${mealLbl}`:null;

  return (
    <div className="enter-1">
      <div style={{padding:"14px 16px 0"}}>
        <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:12}}>
          <div>
            <p style={{fontSize:10,fontWeight:700,letterSpacing:0.8,color:"var(--t3)",marginBottom:4,textTransform:"uppercase"}}>{isPhoto?`${SLOT_ICON[slot]} ${person.name}'s ${mealLbl} scan · ${result.confidence}% confident`:`${SLOT_ICON[slot]} ${person.name}'s ${mealLbl} analysis`}</p>
            <h2 style={{fontSize:22,marginBottom:2}}>{result.dish}</h2>
            <p style={{fontSize:12,color:"var(--t3)"}}>{result.cuisine||result.restaurant}</p>
          </div>
          {result.portionNote&&<span style={{fontSize:11,fontWeight:700,color:result.portionNote.includes("larger")?"var(--red)":"var(--green)",background:result.portionNote.includes("larger")?"var(--red-bg)":"var(--green-bg)",padding:"3px 8px",borderRadius:8,flexShrink:0,marginLeft:8,maxWidth:110,lineHeight:1.35}}>{result.portionNote}</span>}
        </div>
      </div>

      <div style={{padding:"0 16px"}}>
        <div style={{background:"var(--surface)",borderRadius:14,padding:"14px 16px",border:"0.5px solid var(--border2)",boxShadow:"var(--sh1)",marginBottom:12}}>
          <MacroBar label="Calories" value={m.calories||m.cal||0} max={1400} color="#EF4444"/>
          <MacroBar label="Protein"  value={m.protein||0} max={80} color="#22C55E"/>
          <MacroBar label="Carbs"    value={m.carbs||0}   max={160} color="#F59E0B"/>
          <MacroBar label="Fat"      value={m.fat||0}     max={70}  color="#A78BFA"/>
          <MacroBar label="Fibre"    value={m.fiber||0}   max={35}  color="#38BDF8"/>
        </div>

        {calNote&&<div style={{padding:"9px 12px",background:calStatus==="heavy"?"var(--red-bg)":"var(--amber-bg)",borderRadius:10,border:`0.5px solid ${calStatus==="heavy"?"rgba(220,38,38,0.2)":"rgba(217,119,6,0.2)"}`,marginBottom:12}}><p style={{fontSize:12,color:calStatus==="heavy"?"var(--red)":"var(--amber)",fontWeight:600}}>{SLOT_ICON[slot]} {calNote}</p></div>}

        <SodiumGauge sodium={sodium} personName={person.name} isSensitive={person.notes?.toLowerCase().includes("sodium")||false}/>

        {/* Person-specific warnings */}
        {result.elderlyWarning&&<div style={{padding:"10px 12px",background:"var(--amber-bg)",borderRadius:11,border:"0.5px solid rgba(217,119,6,0.22)",marginBottom:10}}><p style={{fontSize:12,color:"var(--amber)",lineHeight:1.55}}>{result.elderlyWarning}</p></div>}
        {result.diabeticWarning&&<div style={{padding:"10px 12px",background:"var(--red-bg)",borderRadius:11,border:"0.5px solid rgba(220,38,38,0.22)",marginBottom:10}}><p style={{fontSize:12,color:"var(--red)",lineHeight:1.55}}>{result.diabeticWarning}</p></div>}

        {result.aqiConflict&&weather?.aqi>60&&<div style={{padding:"12px 14px",background:"var(--red-bg)",borderRadius:13,border:"0.5px solid rgba(220,38,38,0.22)",marginBottom:12}}><p style={{fontSize:10,fontWeight:800,letterSpacing:0.8,color:"var(--red)",marginBottom:5,textTransform:"uppercase"}}>⚠ AQI {weather.aqi} conflict for {person.name}</p><p style={{fontSize:13,color:"var(--t1)",lineHeight:1.65}}>{result.aqiConflictReason}</p></div>}
        {result.aqiNote&&!result.aqiConflict&&<div style={{padding:"12px 14px",background:"var(--green-bg)",borderRadius:13,border:"0.5px solid rgba(22,163,74,0.2)",marginBottom:12}}><p style={{fontSize:13,color:"var(--green)",lineHeight:1.65}}>{result.aqiNote}</p></div>}

        {result.personalInsight&&<div style={{padding:"12px 14px",background:"var(--surface)",borderRadius:13,border:"0.5px solid var(--border2)",boxShadow:"var(--sh1)",marginBottom:10,borderLeft:"3px solid var(--bodyos)"}}><p style={{fontSize:10,fontWeight:700,letterSpacing:0.8,color:"var(--t3)",marginBottom:5,textTransform:"uppercase"}}>{person.name}'s data</p><p style={{fontSize:13,color:"var(--t1)",lineHeight:1.65}}>{result.personalInsight}</p></div>}
        {result.tomorrowPrediction&&<div style={{padding:"12px 14px",background:"var(--amber-bg)",borderRadius:13,border:"0.5px solid rgba(217,119,6,0.18)",marginBottom:10}}><p style={{fontSize:10,fontWeight:700,letterSpacing:0.8,color:"var(--amber)",marginBottom:5,textTransform:"uppercase"}}>{slot==="morning"?"Rest of day for "+person.name:slot==="lunch"?"Afternoon":person.name+"'s tomorrow"}</p><p style={{fontSize:13,color:"var(--t1)",lineHeight:1.65}}>{result.tomorrowPrediction}</p></div>}
        {(result.betterOption||result.betterOptionWhy)&&<div style={{padding:"12px 14px",background:"var(--green-bg)",borderRadius:13,border:"0.5px solid rgba(22,163,74,0.2)",marginBottom:4}}><p style={{fontSize:10,fontWeight:700,letterSpacing:0.8,color:"var(--green)",marginBottom:5,textTransform:"uppercase"}}>Better for {person.name} right now</p><p style={{fontSize:14,fontWeight:700,color:"var(--t1)",marginBottom:3}}>{result.betterOption}</p><p style={{fontSize:12,color:"var(--green)",lineHeight:1.55}}>{result.betterOptionWhy}</p></div>}
      </div>
    </div>
  );
}

function InlineModal({ result, onClose, person, weather, allProfiles, allOrdersMap, apiKey, householdLoading, setHouseholdLoading, householdResult, setHouseholdResult }) {
  const m=result.macros, slot=getTimeSlot();
  return (
    <div className="modal-bg" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="modal-sheet">
        <div className="modal-handle"/>
        <div style={{marginBottom:14,paddingBottom:12,borderBottom:"0.5px solid var(--border2)"}}>
          <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:4}}>
            <span style={{fontSize:22}}>{result.emoji}</span>
            <p style={{fontSize:10,fontWeight:700,letterSpacing:0.8,color:"var(--t3)",textTransform:"uppercase"}}>{SLOT_ICON[slot]} {person.name}'s {SLOT_MEAL[slot]} scan</p>
          </div>
          <h3 style={{fontSize:20,marginBottom:1}}>{result.dish}</h3>
          <p style={{fontSize:12,color:"var(--t3)"}}>{result.restaurant}</p>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8,marginBottom:12}}>
          {[["Cal",m.cal,"kcal","#EF4444"],["Protein",m.protein,"g","#22C55E"],["Carbs",m.carbs,"g","#F59E0B"],["Fat",m.fat,"g","#A78BFA"],["Fibre",m.fiber,"g","#38BDF8"],["Sugar",m.sugar,"g","#FB923C"]].map(([l,v,u,c])=>(
            <div key={l} style={{background:"var(--s2)",borderRadius:9,padding:"9px 8px",textAlign:"center"}}>
              <p style={{fontSize:v>999?15:20,fontWeight:800,color:c,fontFamily:"monospace",lineHeight:1}}>{v}</p>
              <p style={{fontSize:9,color:"var(--t3)",fontWeight:600,marginTop:2,textTransform:"uppercase"}}>{l} {u}</p>
            </div>
          ))}
        </div>
        <SodiumGauge sodium={m.sodium} personName={person.name} isSensitive={false}/>
        {result.elderlyWarning&&<div style={{padding:"9px 11px",background:"var(--amber-bg)",borderRadius:10,marginBottom:9}}><p style={{fontSize:12,color:"var(--amber)"}}>{result.elderlyWarning}</p></div>}
        {result.diabeticWarning&&<div style={{padding:"9px 11px",background:"var(--red-bg)",borderRadius:10,marginBottom:9}}><p style={{fontSize:12,color:"var(--red)"}}>{result.diabeticWarning}</p></div>}
        {result.aqiNote&&<div style={{padding:"10px 12px",background:result.isImmunityDish?"var(--green-bg)":"var(--red-bg)",borderRadius:11,border:`0.5px solid ${result.isImmunityDish?"rgba(22,163,74,0.2)":"rgba(220,38,38,0.2)"}`,marginBottom:10}}><p style={{fontSize:12,color:result.isImmunityDish?"var(--green)":"var(--red)",lineHeight:1.55}}>{result.aqiNote}</p></div>}
        {result.moodContext&&<div style={{padding:"12px 14px",background:"var(--s2)",borderRadius:12,borderLeft:`3px solid ${result.moodContext.avg>=4?"var(--green)":result.moodContext.avg<=2.5?"var(--red)":"var(--amber)"}`,marginBottom:10}}><p style={{fontSize:10,fontWeight:700,letterSpacing:0.8,color:"var(--t3)",marginBottom:4,textTransform:"uppercase"}}>{person.name}'s {result.moodContext.source} history</p><p style={{fontSize:13,color:"var(--t1)",lineHeight:1.65}}>{result.moodContext.note}</p></div>}
        {result.betterOption&&<div style={{padding:"12px 14px",background:"var(--green-bg)",borderRadius:12,border:"0.5px solid rgba(22,163,74,0.2)",marginBottom:14}}><p style={{fontSize:10,fontWeight:700,letterSpacing:0.8,color:"var(--green)",marginBottom:5,textTransform:"uppercase"}}>Better for {person.name} right now</p><p style={{fontSize:14,fontWeight:700,color:"var(--t1)",marginBottom:2}}>{result.betterOption.dish}</p><p style={{fontSize:12,color:"var(--green)"}}>{result.betterOption.reason}</p></div>}
        <div style={{display:"flex",flexWrap:"wrap",gap:5,marginBottom:14}}>{result.tags?.slice(0,5).map(t=><span key={t} className="pill p-bos" style={{fontSize:10}}>{t}</span>)}{result.allergens?.map(a=><span key={a} className="pill p-red" style={{fontSize:10}}>⚠ {a}</span>)}</div>
        {allProfiles && allProfiles.length > 1 && (
          <button onClick={async()=>{
            if(!householdLoading){
              setHouseholdLoading(true);
              const restaurant=RESTAURANTS.find(r=>r.id===result.restaurant||r.name===result.restaurant);
              if(restaurant){
                const dishes=restaurant.dishes.filter(d=>d.name===result.dish);
                if(dishes.length){
                  const r=await getHouseholdCompatibility(dishes,restaurant.id,allProfiles,allOrdersMap||{},apiKey);
                  setHouseholdResult(r);
                }
              }
              setHouseholdLoading(false);
            }
          }} style={{width:"100%",padding:"11px 14px",borderRadius:12,border:"0.5px solid var(--border2)",background:"var(--s2)",fontSize:13,fontWeight:600,color:"var(--t2)",cursor:"pointer",fontFamily:"var(--sans)",marginBottom:8,display:"flex",alignItems:"center",justifyContent:"center",gap:6}}>
            {householdLoading?<><span className="spinner" style={{width:14,height:14,border:"2px solid var(--s3)",borderTopColor:"var(--bodyos)",borderRadius:"50%",display:"inline-block"}}/>Checking…</>:<>👨‍👩‍👧 Check for all profiles</>}
          </button>
        )}
        <button onClick={onClose} className="btn btn-bos btn-block" style={{fontSize:14,padding:"13px"}}>Got it</button>
      </div>
    </div>
  );
}

function RestRow({ r, platform, orders, weather, person, onScan }) {
  const [open,setOpen]=useState(false);
  if(!r.platforms.includes(platform))return null;
  return (
    <div style={{background:"var(--surface)",border:"0.5px solid var(--border2)",borderRadius:"var(--r-lg)",marginBottom:9,overflow:"hidden",boxShadow:"var(--sh1)"}}>
      <div style={{padding:"12px 14px",display:"flex",gap:12,alignItems:"center",cursor:"pointer"}} onClick={()=>setOpen(v=>!v)}>
        <div style={{width:46,height:46,borderRadius:10,background:"var(--s2)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:24,flexShrink:0}}>{r.emoji}</div>
        <div style={{flex:1}}>
          <p style={{fontSize:14,fontWeight:700,marginBottom:1}}>{r.name}</p>
          <p style={{fontSize:11,color:"var(--t3)"}}>{r.cuisine} · {r.deliveryMins} min · ₹{r.priceForTwo}/2</p>
        </div>
        <span style={{fontSize:13,color:"var(--t4)",transform:open?"rotate(180deg)":"none",transition:"transform .2s"}}>▾</span>
      </div>
      {open&&(
        <div style={{borderTop:"0.5px solid var(--border2)",background:"var(--s2)"}} className="slide-down">
          <p style={{padding:"7px 14px 3px",fontSize:10,fontWeight:700,color:"var(--t3)",letterSpacing:0.5,textTransform:"uppercase"}}>Tap ⬡ for {person.name}'s personal analysis + AQI impact</p>
          {r.dishes.map((dish,i)=>(
            <div key={i} style={{display:"flex",alignItems:"center",gap:10,padding:"10px 14px",borderTop:"0.5px solid var(--border)"}}>
              <div style={{flex:1}}>
                <p style={{fontSize:13,fontWeight:600,color:"var(--t1)",marginBottom:2}}>{dish.name}</p>
                <div style={{display:"flex",gap:6,flexWrap:"wrap",alignItems:"center"}}>
                  <span style={{fontSize:11,color:"var(--t3)"}}>{dish.cal} cal</span>
                  <span style={{fontSize:11,color:"var(--t3)"}}>{dish.protein}g protein</span>
                  <span style={{fontSize:11,color:dish.sodium>1200?"var(--red)":"var(--t3)"}}>{dish.sodium}mg Na</span>
                  {dish.sugar>15&&<span style={{fontSize:9,color:"var(--amber)",background:"var(--amber-bg)",padding:"1px 5px",borderRadius:6}}>{dish.sugar}g sugar</span>}
                  {dish.tags?.filter(t=>["vitamin-c","anti-inflammatory","immunity"].includes(t)).slice(0,1).map(t=><span key={t} className="pill p-bos" style={{fontSize:9,padding:"1px 5px"}}>{t}</span>)}
                </div>
              </div>
              <div style={{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:4}}>
                {(() => {
                  const pred = orders.length >= 5 ? buildPreOrderPrediction(orders, dish, r, null) : null;
                  return pred && pred.sampleSize >= 3 ? (
                    <span title={`Based on ${pred.sampleSize} similar situations (${pred.basis}). ${pred.notes?.length?'"'+pred.notes[0]+'"':''}`}
                      style={{fontSize:9,fontWeight:700,color:pred.isRisk?"var(--red)":pred.isGood?"var(--green)":"var(--amber)",background:pred.isRisk?"var(--red-bg)":pred.isGood?"var(--green-bg)":"var(--amber-bg)",padding:"2px 6px",borderRadius:6,whiteSpace:"nowrap",cursor:"help"}}>
                      {pred.emoji} {pred.predicted}/5 predicted · {pred.confidence}%
                    </span>
                  ) : null;
                })()}
                <button onClick={()=>onScan(scanDishInline(dish,r,orders,weather,person))} style={{padding:"7px 12px",background:"var(--blight)",border:"0.5px solid rgba(26,107,74,0.25)",borderRadius:9,color:"var(--bodyos)",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"var(--sans)",flexShrink:0}}>⬡ Scan</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Household compatibility report ───────────────────────────────────────────
function HouseholdReport({ result, onClose }) {
  if (!result) return null;
  return (
    <div className="modal-bg" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="modal-sheet">
        <div className="modal-handle"/>
        <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:14}}>
          <span style={{fontSize:24}}>👨‍👩‍👧</span>
          <div>
            <h3 style={{fontSize:18,marginBottom:1}}>Household compatibility</h3>
            <p style={{fontSize:11,color:"var(--t3)"}}>Checked across {result.report.length} profiles</p>
          </div>
        </div>

        {/* Overall verdict */}
        <div style={{padding:"11px 13px",background:result.everyone?"var(--green-bg)":"var(--red-bg)",borderRadius:12,border:`0.5px solid ${result.everyone?"rgba(22,163,74,0.22)":"rgba(220,38,38,0.22)"}`,marginBottom:14}}>
          <p style={{fontSize:13,fontWeight:700,color:result.everyone?"var(--green)":"var(--red)"}}>
            {result.everyone?"✓ Works for everyone":"⚠ Issues for some profiles"}
          </p>
          {result.aiSummary&&<p style={{fontSize:12,color:"var(--t2)",marginTop:5,lineHeight:1.6}}>{result.aiSummary}</p>}
        </div>

        {/* Per-person breakdown */}
        {result.report.map(p=>(
          <div key={p.person} style={{background:"var(--s2)",borderRadius:12,padding:"11px 13px",marginBottom:9}}>
            <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:p.issues.length?8:0}}>
              <div style={{width:28,height:28,borderRadius:"50%",background:p.allCompatible?"var(--green-bg)":"var(--red-bg)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:800,color:p.allCompatible?"var(--green)":"var(--red)",flexShrink:0}}>{p.avatar}</div>
              <div style={{flex:1}}>
                <p style={{fontSize:13,fontWeight:700,color:"var(--t1)"}}>{p.person}<span style={{fontWeight:400,color:"var(--t3)",fontSize:11}}> · {p.relation}</span></p>
                {p.restAvg&&<p style={{fontSize:10,color:"var(--t3)"}}>Rates this restaurant {p.restAvg}/5</p>}
              </div>
              <span style={{fontSize:16}}>{p.allCompatible?"✅":"❌"}</span>
            </div>
            {p.issues.map((issue,i)=>(
              <p key={i} style={{fontSize:12,color:"var(--red)",lineHeight:1.55,paddingLeft:36}}>• {issue}</p>
            ))}
            {p.dishReports.filter(d=>d.positives.length>0).flatMap(d=>d.positives).map((pos,i)=>(
              <p key={i} style={{fontSize:12,color:"var(--green)",lineHeight:1.55,paddingLeft:36}}>• {pos}</p>
            ))}
          </div>
        ))}

        {/* Alternatives */}
        {result.alternatives?.length>0&&(
          <div style={{padding:"10px 12px",background:"var(--blight)",borderRadius:11,border:"0.5px solid rgba(26,107,74,0.2)",marginBottom:12}}>
            <p style={{fontSize:12,fontWeight:600,color:"var(--bodyos)",marginBottom:3}}>Better options for everyone</p>
            <p style={{fontSize:12,color:"var(--t2)"}}>{result.alternatives.join(" or ")}</p>
          </div>
        )}
        <button onClick={onClose} className="btn btn-bos btn-block" style={{padding:"12px"}}>Got it</button>
      </div>
    </div>
  );
}

export default function ScanScreen({ orders, weather, person, apiKey, platform, allProfiles, allOrdersMap, bodySignals }) {
  const [mode,setMode]=useState("menu"),[imgSrc,setImgSrc]=useState(null),[b64,setB64]=useState(null),[mime,setMime]=useState("image/jpeg");
  const [result,setResult]=useState(null),[loading,setLoading]=useState(false),[inline,setInline]=useState(null);
  const [householdResult,setHouseholdResult]=useState(null),[householdLoading,setHouseholdLoading]=useState(false);
  const fileRef=useRef();
  const slot=getTimeSlot(), mealLbl=SLOT_MEAL[slot];

  const onFile=e=>{
    const f=e.target.files?.[0];if(!f)return;
    setMime(f.type||"image/jpeg");setImgSrc(URL.createObjectURL(f));
    const r=new FileReader();r.onload=ev=>setB64(ev.target.result.split(",")[1]);r.readAsDataURL(f);setResult(null);
  };
  const analyse=async()=>{setLoading(true);setResult(null);const r=await scanDishPhoto(b64,mime,orders,weather,person,apiKey);setResult(r);setLoading(false);};
  const runDemo=async()=>{setLoading(true);setResult(null);await new Promise(r=>setTimeout(r,1400));setResult(DEMO_SCAN);setLoading(false);};

  return (
    <div style={{paddingBottom:16}}>
      {inline&&<InlineModal result={inline} onClose={()=>setInline(null)} person={person} weather={weather}/>}
      <ConditionsBar weather={weather} person={person} bodySignals={bodySignals}/>

      <div style={{padding:"12px 16px 0"}}>
        <div style={{display:"flex",background:"var(--s2)",borderRadius:12,padding:3,border:"0.5px solid var(--border2)",marginBottom:14}}>
          {[["menu","📋 Menu scan"],["photo","📷 Photo scan"]].map(([id,lbl])=>(
            <button key={id} onClick={()=>{setMode(id);setResult(null);setImgSrc(null);setB64(null);}} style={{flex:1,padding:"9px 4px",borderRadius:10,border:"none",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"var(--sans)",background:mode===id?"var(--surface)":"transparent",color:mode===id?"var(--t1)":"var(--t3)",boxShadow:mode===id?"var(--sh1)":"none",transition:"all .18s"}}>{lbl}</button>
          ))}
        </div>
        {weather?.aqi>60&&!result&&<div style={{padding:"9px 12px",background:weather.aqi>150?"var(--red-bg)":weather.aqi>100?"#FFF7ED":"var(--green-bg)",borderRadius:11,border:`0.5px solid ${weather.aqi>150?"rgba(220,38,38,0.22)":weather.aqi>100?"rgba(217,119,6,0.22)":"rgba(22,163,74,0.18)"}`,marginBottom:14}}><p style={{fontSize:12,fontWeight:600,color:weather.aqi>150?"var(--red)":weather.aqi>100?"var(--amber)":"var(--green)"}}>{SLOT_ICON[slot]} AQI {weather.aqi} active — each scan includes current air quality impact for {person.name}</p></div>}
      </div>

      {mode==="photo"&&(
        <div style={{padding:"0 16px"}}>
          {!result&&(
            <>
              <div onClick={()=>!imgSrc&&fileRef.current?.click()} style={{borderRadius:16,border:`1.5px dashed ${imgSrc?"var(--border2)":"var(--border)"}`,background:"var(--surface)",overflow:"hidden",minHeight:imgSrc?"auto":180,display:"flex",alignItems:"center",justifyContent:"center",cursor:imgSrc?"default":"pointer",marginBottom:12,boxShadow:"var(--sh1)"}}
                onMouseEnter={e=>!imgSrc&&(e.currentTarget.style.borderColor="var(--bodyos)")}
                onMouseLeave={e=>!imgSrc&&(e.currentTarget.style.borderColor="var(--border)")}>
                {imgSrc?<img src={imgSrc} alt="dish" style={{width:"100%",maxHeight:300,objectFit:"cover",display:"block"}}/>:(
                  <div style={{textAlign:"center",padding:"36px 20px"}}>
                    <div style={{fontSize:40,marginBottom:12}}>📷</div>
                    <p style={{fontSize:14,fontWeight:700,color:"var(--t1)",marginBottom:6}}>Photograph {person.name}'s {mealLbl}</p>
                    <p style={{fontSize:12,color:"var(--t3)",lineHeight:1.65}}>Gemini Vision identifies it, calculates macros, checks AQI impact, and predicts how {person.name} will feel</p>
                  </div>
                )}
                <input ref={fileRef} type="file" accept="image/*" capture="environment" onChange={onFile} style={{display:"none"}}/>
              </div>
              <div style={{display:"flex",flexDirection:"column",gap:8}}>
                {imgSrc&&<button onClick={analyse} disabled={loading} className="btn btn-bos btn-block" style={{padding:"13px"}}>{loading?"Gemini Vision is analysing…":`Analyse ${person.name}'s ${mealLbl}`}</button>}
                {!imgSrc&&<button onClick={runDemo} disabled={loading} className="btn btn-soft btn-block">{loading?"Running…":"Run demo — Biryani analysis"}</button>}
                {imgSrc&&<button onClick={()=>{setImgSrc(null);setB64(null);}} className="btn btn-soft btn-block">Clear</button>}
              </div>
            </>
          )}
          {loading&&!result&&<div style={{textAlign:"center",padding:"32px 0"}}><div className="spinner" style={{margin:"0 auto 12px"}}/><p style={{fontSize:13,fontWeight:600,color:"var(--t1)",marginBottom:5}}>Gemini Vision analysing for {person.name}</p><p style={{fontSize:11,color:"var(--t3)",lineHeight:1.65}}>Identifying dish · Calculating macros<br/>Checking AQI impact · Cross-referencing {person.name}'s history</p></div>}
          {result&&!loading&&<><ScanResult result={result} weather={weather} isPhoto person={person}/><div style={{padding:"14px 16px 0"}}><button onClick={()=>{setResult(null);setImgSrc(null);setB64(null);}} className="btn btn-soft btn-block">Scan another dish</button></div></>}
        </div>
      )}

      {mode==="menu"&&(
        <div style={{padding:"0 16px"}}>
          <p style={{fontSize:13,color:"var(--t2)",lineHeight:1.65,marginBottom:14}}>{SLOT_ICON[slot]} Tap ⬡ on any dish for {person.name}'s personal {mealLbl} analysis — macros, mood history, AQI impact{person.isElderly?" and age-appropriate flags":person.notes?.toLowerCase().includes("diabet")?" and diabetic flags":""}.</p>
          {RESTAURANTS.map(r=><RestRow key={r.id} r={r} platform={platform} orders={orders} weather={weather} person={person} onScan={setInline}/>)}
        </div>
      )}
    </div>
  );
}
