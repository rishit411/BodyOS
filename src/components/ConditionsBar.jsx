import { getLiveDeviceContext, SLOT_ICON, SLOT_MEAL } from "../utils/timeContext";
import { aqiColor } from "../utils/aiEngine";

export default function ConditionsBar({ weather, person, onAQIClick, bodySignals }) {
  const device = getLiveDeviceContext();
  const { slot, hour, steps, energyLevel } = device;
  const icon     = SLOT_ICON[slot];
  const meal     = SLOT_MEAL[slot];
  const aqi      = weather?.aqi;
  const aqiClr   = aqi ? aqiColor(aqi) : "var(--t3)";
  const energyColor = energyLevel > 0.75 ? "#22C55E" : energyLevel > 0.5 ? "#F59E0B" : "#EF4444";
  const now      = new Date();
  const timeStr  = now.toLocaleTimeString("en-IN", { hour:"2-digit", minute:"2-digit", hour12:true });

  return (
    <div style={{ background:"var(--surface)", borderBottom:"0.5px solid var(--border2)", padding:"9px 16px", display:"flex", alignItems:"center", gap:0, overflowX:"auto" }}>
      {/* Person indicator */}
      {person && (
        <>
          <div style={{ display:"flex", alignItems:"center", gap:5, flexShrink:0, marginRight:12 }}>
            <div style={{ width:22, height:22, borderRadius:"50%", background:person.isDefault?"var(--bodyos)":"var(--brand)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:10, fontWeight:800, color:"#fff", flexShrink:0 }}>{person.avatar}</div>
            <div>
              <p style={{ fontSize:11, fontWeight:700, color:"var(--t1)", lineHeight:1 }}>{person.name}</p>
              <p style={{ fontSize:9, color:"var(--t3)", lineHeight:1.2 }}>{person.area.split(",")[0]}</p>
            </div>
          </div>
          <div style={{ width:"0.5px", height:24, background:"var(--border2)", marginRight:12, flexShrink:0 }}/>
        </>
      )}

      {/* Time + slot */}
      <div style={{ display:"flex", alignItems:"center", gap:4, flexShrink:0, marginRight:12 }}>
        <span style={{ fontSize:14 }}>{icon}</span>
        <div>
          <p style={{ fontSize:11, fontWeight:700, color:"var(--t1)", lineHeight:1 }}>{timeStr}</p>
          <p style={{ fontSize:9, color:"var(--t3)", lineHeight:1.2 }}>{meal}</p>
        </div>
      </div>

      {aqi && (
        <>
          <div style={{ width:"0.5px", height:24, background:"var(--border2)", marginRight:12, flexShrink:0 }}/>
          <div onClick={onAQIClick} style={{ display:"flex", alignItems:"center", gap:4, flexShrink:0, cursor:"pointer", marginRight:12 }}>
            <div style={{ display:"flex", flexDirection:"column", alignItems:"center" }}>
              <span style={{ fontSize:11, fontWeight:800, color:aqiClr, fontFamily:"monospace", lineHeight:1 }}>{aqi}</span>
              <span style={{ fontSize:8, color:aqiClr, lineHeight:1.2 }}>AQI</span>
            </div>
            <div>
              <p style={{ fontSize:11, fontWeight:600, color:aqiClr, lineHeight:1 }}>{weather.aqiLabel}</p>
              <p style={{ fontSize:9, color:"var(--t3)", lineHeight:1.2 }}>PM2.5 {weather.pm25}μg</p>
            </div>
            {aqi > 100 && <span style={{ width:5, height:5, borderRadius:"50%", background:aqiClr, flexShrink:0, animation:"pulse 2s ease-in-out infinite" }}/>}
          </div>
        </>
      )}

      {weather && (
        <>
          <div style={{ width:"0.5px", height:24, background:"var(--border2)", marginRight:12, flexShrink:0 }}/>
          <div style={{ display:"flex", alignItems:"center", gap:4, flexShrink:0, marginRight:12 }}>
            <span style={{ fontSize:13 }}>{weather.temp>30?"🌡️":weather.rain?"🌧️":"🌤️"}</span>
            <div>
              <p style={{ fontSize:11, fontWeight:600, color:"var(--t1)", lineHeight:1 }}>{weather.temp}°C</p>
              <p style={{ fontSize:9, color:"var(--t3)", lineHeight:1.2 }}>{weather.humidity}% humidity</p>
            </div>
          </div>
        </>
      )}

      <div style={{ width:"0.5px", height:24, background:"var(--border2)", marginRight:12, flexShrink:0 }}/>
      <div style={{ display:"flex", alignItems:"center", gap:4, flexShrink:0 }}>
        <span style={{ fontSize:12 }}>⚡</span>
        <div>
          <div style={{ display:"flex", alignItems:"center", gap:3, marginBottom:2 }}>
            <div style={{ width:30, height:3, background:"var(--s3)", borderRadius:2, overflow:"hidden" }}>
              <div style={{ height:"100%", width:`${Math.round(energyLevel*100)}%`, background:energyColor, borderRadius:2 }}/>
            </div>
            <span style={{ fontSize:9, fontWeight:700, color:energyColor }}>{Math.round(energyLevel*100)}%</span>
          </div>
          <p style={{ fontSize:9, color:"var(--t3)", lineHeight:1 }}>energy</p>
        </div>
      </div>
    </div>
  );
}
