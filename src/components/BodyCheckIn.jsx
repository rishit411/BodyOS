import { useState } from "react";
import { saveBodySignals } from "../utils/profileStore";

const SLEEP_OPTIONS = [
  { value:1, emoji:"😴", label:"Terrible" },
  { value:2, emoji:"😞", label:"Poor" },
  { value:3, emoji:"😐", label:"Okay" },
  { value:4, emoji:"😊", label:"Good" },
  { value:5, emoji:"🌟", label:"Excellent" },
];
const STRESS_OPTIONS = [
  { value:1, emoji:"🟢", label:"Relaxed" },
  { value:2, emoji:"🟡", label:"Moderate" },
  { value:3, emoji:"🔴", label:"High stress" },
];

export default function BodyCheckIn({ person, onComplete, onDismiss }) {
  const [sleep,    setSleep]    = useState(null);
  const [stress,   setStress]   = useState(null);
  const [exercise, setExercise] = useState(null);
  const [note,     setNote]     = useState("");
  const [step,     setStep]     = useState(0); // 0=sleep, 1=stress+exercise, 2=done

  const canProceed = step === 0 ? sleep !== null : sleep !== null && stress !== null && exercise !== null;

  const handleNext = () => {
    if (step === 0 && sleep !== null) { setStep(1); return; }
    if (step === 1 && canProceed) {
      saveBodySignals(person.id, { sleep, stress, exercise, note: note.trim() || null });
      setStep(2);
      setTimeout(() => onComplete({ sleep, stress, exercise, note: note.trim() || null }), 800);
    }
  };

  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(8,6,4,.65)", backdropFilter:"blur(10px)", zIndex:500, display:"flex", alignItems:"flex-end", justifyContent:"center", animation:"fadeIn .2s ease" }}>
      <div style={{ background:"var(--surface)", borderRadius:"24px 24px 0 0", width:"100%", maxWidth:430, padding:"24px 20px 44px", boxShadow:"var(--sh4)", animation:"slideUp .32s cubic-bezier(.34,1.16,.64,1)" }}>
        <div style={{ width:36, height:4, background:"var(--s3)", borderRadius:2, margin:"0 auto 20px" }}/>

        {step < 2 && (
          <>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:4 }}>
              <div>
                <p style={{ fontSize:10, fontWeight:700, color:"var(--t3)", letterSpacing:0.8, textTransform:"uppercase", marginBottom:4 }}>Morning check-in</p>
                <h3 style={{ fontSize:19, fontWeight:700, color:"var(--t1)" }}>How's {person.name} feeling?</h3>
                <p style={{ fontSize:12, color:"var(--t3)", marginTop:2 }}>Takes 10 seconds. Improves every recommendation today.</p>
              </div>
              <button onClick={onDismiss} style={{ fontSize:20, color:"var(--t4)", background:"none", border:"none", cursor:"pointer", padding:4, lineHeight:1 }}>×</button>
            </div>

            {step === 0 && (
              <div style={{ marginTop:20 }}>
                <p style={{ fontSize:13, fontWeight:600, color:"var(--t2)", marginBottom:12 }}>Sleep quality last night</p>
                <div style={{ display:"flex", gap:8, justifyContent:"space-between" }}>
                  {SLEEP_OPTIONS.map(o => (
                    <button key={o.value} onClick={() => { setSleep(o.value); setTimeout(()=>setStep(1), 300); }}
                      style={{ flex:1, padding:"12px 4px", borderRadius:12, border:`1.5px solid ${sleep===o.value?"var(--bodyos)":"var(--border2)"}`, background:sleep===o.value?"var(--blight)":"var(--surface)", cursor:"pointer", transition:"all .15s", display:"flex", flexDirection:"column", alignItems:"center", gap:4 }}>
                      <span style={{ fontSize:26 }}>{o.emoji}</span>
                      <span style={{ fontSize:10, fontWeight:600, color:sleep===o.value?"var(--bodyos)":"var(--t3)" }}>{o.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 1 && (
              <div style={{ marginTop:20 }}>
                <p style={{ fontSize:13, fontWeight:600, color:"var(--t2)", marginBottom:10 }}>Stress level today</p>
                <div style={{ display:"flex", gap:8, marginBottom:18 }}>
                  {STRESS_OPTIONS.map(o => (
                    <button key={o.value} onClick={() => setStress(o.value)}
                      style={{ flex:1, padding:"11px 8px", borderRadius:11, border:`1.5px solid ${stress===o.value?"var(--bodyos)":"var(--border2)"}`, background:stress===o.value?"var(--blight)":"var(--surface)", cursor:"pointer", transition:"all .15s", display:"flex", alignItems:"center", justifyContent:"center", gap:6 }}>
                      <span style={{ fontSize:16 }}>{o.emoji}</span>
                      <span style={{ fontSize:12, fontWeight:600, color:stress===o.value?"var(--bodyos)":"var(--t2)" }}>{o.label}</span>
                    </button>
                  ))}
                </div>

                <p style={{ fontSize:13, fontWeight:600, color:"var(--t2)", marginBottom:10 }}>Exercised today?</p>
                <div style={{ display:"flex", gap:8, marginBottom:16 }}>
                  {[{v:true,l:"Yes 🏃",e:"💪"},{v:false,l:"No",e:"🛋"}].map(o => (
                    <button key={String(o.v)} onClick={() => setExercise(o.v)}
                      style={{ flex:1, padding:"11px 8px", borderRadius:11, border:`1.5px solid ${exercise===o.v?"var(--bodyos)":"var(--border2)"}`, background:exercise===o.v?"var(--blight)":"var(--surface)", cursor:"pointer", transition:"all .15s", display:"flex", alignItems:"center", justifyContent:"center", gap:6, fontSize:13, fontWeight:600, color:exercise===o.v?"var(--bodyos)":"var(--t2)", fontFamily:"var(--sans)" }}>
                      {o.e} {o.l}
                    </button>
                  ))}
                </div>

                <input value={note} onChange={e=>setNote(e.target.value)} placeholder="Anything else? (optional: 'feeling sick', 'big meeting at 3pm'…)"
                  style={{ width:"100%", padding:"10px 12px", background:"var(--s2)", border:"0.5px solid var(--border2)", borderRadius:10, fontSize:13, fontFamily:"var(--sans)", color:"var(--t1)", outline:"none", boxSizing:"border-box", marginBottom:16 }}/>

                <button onClick={handleNext} disabled={!canProceed}
                  className="btn btn-bos btn-block" style={{ padding:"13px", opacity:canProceed?1:0.45 }}>
                  Update my recommendations →
                </button>
              </div>
            )}
          </>
        )}

        {step === 2 && (
          <div style={{ textAlign:"center", padding:"20px 0" }}>
            <div style={{ fontSize:48, marginBottom:12 }}>✓</div>
            <p style={{ fontSize:16, fontWeight:700, color:"var(--bodyos)", marginBottom:4 }}>Signals recorded</p>
            <p style={{ fontSize:13, color:"var(--t3)" }}>Today's recommendations are updated for {person.name}</p>
          </div>
        )}
      </div>
    </div>
  );
}
