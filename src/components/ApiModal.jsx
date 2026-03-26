import { useState } from "react";
export default function ApiModal({ currentKey, onSave, onClose }) {
  const [key, setKey] = useState(currentKey || "");
  return (
    <div className="modal-bg" onClick={e => e.target===e.currentTarget&&onClose()}>
      <div className="modal-sheet">
        <div className="modal-handle"/>
        <h3 style={{ fontSize:18, fontWeight:700, marginBottom:8 }}>Gemini API key</h3>
        <p style={{ fontSize:13, color:"var(--t2)", lineHeight:1.65, marginBottom:18 }}>
          Get a free key at <strong style={{ color:"var(--t1)" }}>aistudio.google.com</strong> — no billing needed. Free tier covers hundreds of requests/day and unlocks live AI body state, real dish photo scanning, and AI-written food personality.
        </p>
        <input type="password" value={key} onChange={e=>setKey(e.target.value)}
          onKeyDown={e=>e.key==="Enter"&&onSave(key)} placeholder="AIzaSy..."
          style={{ width:"100%", padding:"11px 13px", marginBottom:10, background:"var(--s2)", border:"1px solid var(--border2)", borderRadius:10, color:"var(--t1)", fontSize:14, fontFamily:"var(--sans)", outline:"none", letterSpacing:key?2:0 }}/>
        <div style={{ display:"flex", gap:8, marginBottom:14 }}>
          <button onClick={()=>onSave(key)} className="btn btn-bos" style={{ flex:1 }}>Save key</button>
          {currentKey && <button onClick={()=>onSave("")} className="btn btn-outline">Remove</button>}
          <button onClick={onClose} className="btn btn-soft">Cancel</button>
        </div>
        <p style={{ fontSize:11, color:"var(--t4)", lineHeight:1.55 }}>Stored in localStorage only. Never sent anywhere except directly to Google Gemini API from your browser.</p>
      </div>
    </div>
  );
}
