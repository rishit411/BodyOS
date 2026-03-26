import { useState } from "react";

export default function ProfileSwitcher({ profiles, activeId, onSwitch, onEdit }) {
  const [open, setOpen] = useState(false);
  const active = profiles.find(p => p.id === activeId) || profiles[0];

  return (
    <div style={{ position:"relative" }}>
      {/* Trigger */}
      <button onClick={() => setOpen(v=>!v)} style={{ display:"flex", alignItems:"center", gap:6, padding:"5px 10px", borderRadius:20, background:"var(--s2)", border:"0.5px solid var(--border2)", cursor:"pointer", fontFamily:"var(--sans)" }}>
        <div style={{ width:20, height:20, borderRadius:"50%", background:active.isDefault?"var(--bodyos)":"var(--brand)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:9, fontWeight:800, color:"#fff", flexShrink:0 }}>{active.avatar}</div>
        <span style={{ fontSize:11, fontWeight:700, color:"var(--t1)", maxWidth:60, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{active.name}</span>
        <span style={{ fontSize:10, color:"var(--t3)" }}>▾</span>
      </button>

      {/* Dropdown */}
      {open && (
        <div style={{ position:"absolute", top:"calc(100% + 6px)", right:0, background:"var(--surface)", border:"0.5px solid var(--border2)", borderRadius:14, padding:8, minWidth:200, zIndex:300, boxShadow:"var(--sh3)", animation:"popIn .2s ease both" }}>
          <p style={{ fontSize:10, fontWeight:700, color:"var(--t3)", letterSpacing:0.8, textTransform:"uppercase", padding:"4px 8px 8px" }}>Ordering for</p>
          {profiles.map(p => (
            <button key={p.id} onClick={() => { onSwitch(p.id); setOpen(false); }} style={{ width:"100%", display:"flex", alignItems:"center", gap:10, padding:"9px 10px", borderRadius:10, background:p.id===activeId?"var(--blight)":"transparent", border:"none", cursor:"pointer", fontFamily:"var(--sans)", transition:"background .15s" }}
              onMouseEnter={e=>p.id!==activeId&&(e.currentTarget.style.background="var(--s2)")}
              onMouseLeave={e=>p.id!==activeId&&(e.currentTarget.style.background="transparent")}>
              <div style={{ width:32, height:32, borderRadius:"50%", background:p.isDefault?"var(--bodyos)":"var(--brand)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:11, fontWeight:800, color:"#fff", flexShrink:0 }}>{p.avatar}</div>
              <div style={{ flex:1, textAlign:"left" }}>
                <p style={{ fontSize:13, fontWeight:700, color:p.id===activeId?"var(--bodyos)":"var(--t1)", marginBottom:1 }}>{p.name}</p>
                <p style={{ fontSize:10, color:"var(--t3)" }}>{p.relation} · {p.area.split(",")[0]}</p>
              </div>
              {p.id===activeId && <span style={{ fontSize:14, color:"var(--bodyos)" }}>✓</span>}
            </button>
          ))}
          <div style={{ height:"0.5px", background:"var(--border2)", margin:"6px 0" }}/>
          <button onClick={() => { onEdit(); setOpen(false); }} style={{ width:"100%", padding:"8px 10px", borderRadius:10, background:"transparent", border:"none", cursor:"pointer", fontFamily:"var(--sans)", fontSize:12, fontWeight:600, color:"var(--t2)", textAlign:"left" }}>
            ⚙ Manage profiles
          </button>
        </div>
      )}
      {open && <div style={{ position:"fixed", inset:0, zIndex:299 }} onClick={() => setOpen(false)}/>}
    </div>
  );
}
