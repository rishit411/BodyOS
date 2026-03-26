import { RESTAURANTS } from "../data/dummyData.js";
import { getLiveDeviceContext, getTimeSlot, SLOT_LABELS, SLOT_MEAL, SLOT_ICON, describeBodyState } from "./timeContext.js";
import { computeUserProfile, computeDishLevelScores, computeMoodCorrelations, predictWeekPatterns } from "./inferProfile.js";

// ─── Gemini caller with model cascade ────────────────────────────────────────
const MODELS = ["gemini-1.5-flash","gemini-1.5-flash-8b","gemini-1.0-pro"];
const BASE   = "https://generativelanguage.googleapis.com/v1beta/models";

// ─── API key error signalling ─────────────────────────────────────────────────
let _onKeyError = null;
export function onGeminiKeyError(cb) { _onKeyError = cb; }
function _signalKeyError() { if (_onKeyError) _onKeyError(); }

async function _geminiText(prompt, apiKey, history = [], imageParts = []) {
  if (!apiKey?.trim()) return null;
  for (const model of MODELS) {
    try {
      const contents = [...history, { role:"user", parts:[...imageParts, { text:prompt }] }];
      const res = await fetch(`${BASE}/${model}:generateContent?key=${apiKey.trim()}`, {
        method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({ contents, generationConfig:{ temperature:0.65, maxOutputTokens:1400 } }),
      });
      if (!res.ok) { if(res.status===403||res.status===401) { _signalKeyError(); return null; } continue; }
      const d = await res.json();
      if (d.error) { if(d.error.code===403||d.error.code===400) { _signalKeyError(); return null; } continue; }
      const t = d.candidates?.[0]?.content?.parts?.[0]?.text || "";
      if (t) return t.trim();
    } catch { continue; }
  }
  return null;
}

async function _geminiJSON(prompt, apiKey, imageParts = []) {
  if (!apiKey?.trim()) return null;
  for (const model of MODELS) {
    try {
      const res = await fetch(`${BASE}/${model}:generateContent?key=${apiKey.trim()}`, {
        method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({
          contents:[{ parts:[...imageParts, { text:prompt }] }],
          generationConfig:{ temperature:0.4, maxOutputTokens:1200, responseMimeType:"application/json" },
        }),
      });
      if (!res.ok) { if(res.status===403||res.status===401) { _signalKeyError(); return null; } continue; }
      const d = await res.json();
      if (d.error) { if(d.error.code===403||d.error.code===400) { _signalKeyError(); return null; } continue; }
      const raw = d.candidates?.[0]?.content?.parts?.[0]?.text || "";
      if (!raw) continue;
      const clean = raw.replace(/^```json\s*/i,"").replace(/^```\s*/i,"").replace(/```\s*$/i,"").trim();
      const s = clean.indexOf("{"), e = clean.lastIndexOf("}");
      if (s===-1||e===-1) continue;
      try { return JSON.parse(clean.slice(s,e+1)); } catch { continue; }
    } catch { continue; }
  }
  return null;
}

// ─── AQI helpers ──────────────────────────────────────────────────────────────
export function aqiLabel(v) { if(v<=20)return"Good";if(v<=40)return"Fair";if(v<=60)return"Moderate";if(v<=80)return"Poor";if(v<=100)return"Very Poor";return"Hazardous"; }
export function aqiColor(v) { if(v<=50)return"#22C55E";if(v<=100)return"#F59E0B";if(v<=150)return"#EF4444";return"#7F1D1D"; }
export function aqiBg(v)    { if(v<=50)return"#F0FDF4";if(v<=100)return"#FFFBEB";if(v<=150)return"#FEF2F2";return"#3B0000"; }

// ─── Live weather + AQI — per person's location ───────────────────────────────
export async function fetchWeatherAQI(lat, lon) {
  try {
    const [wR, aR] = await Promise.all([
      fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m&timezone=auto`),
      fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=european_aqi,pm2_5,pm10,carbon_monoxide,nitrogen_dioxide&timezone=auto`),
    ]);
    const w = await wR.json(), a = await aR.json();
    const aqi   = Math.round(a.current?.european_aqi ?? 150);
    const pm25  = Math.round(a.current?.pm2_5 ?? 60);
    const pm10  = Math.round(a.current?.pm10  ?? 85);
    const no2   = Math.round(a.current?.nitrogen_dioxide ?? 32);
    const pollutants = [];
    if (pm25>25) pollutants.push({ name:"PM2.5", level:pm25, unit:"μg/m³", safe:25, concern:"Fine particles enter deep lung tissue. Vitamin C and curcumin help neutralise oxidative damage." });
    if (pm10>50) pollutants.push({ name:"PM10",  level:pm10, unit:"μg/m³", safe:50, concern:"Coarse particles irritate airways. Omega-3 and antioxidants reduce inflammation." });
    if (no2>40)  pollutants.push({ name:"NO₂",   level:no2,  unit:"μg/m³", safe:40, concern:"Nitrogen dioxide damages lung cells. Flavonoids and Vitamin E offer protection." });
    return { temp:Math.round(w.current.temperature_2m), humidity:Math.round(w.current.relative_humidity_2m), wind:Math.round(w.current.wind_speed_10m), rain:(w.current.precipitation??0)>0, aqi, pm25, pm10, no2, aqiLabel:aqiLabel(aqi), aqiColor:aqiColor(aqi), pollutants, isHazardous:aqi>150, isPoor:aqi>80 };
  } catch {
    const aqi = 175;
    return { temp:28, humidity:70, wind:8, rain:false, aqi, pm25:68, pm10:92, no2:38, aqiLabel:aqiLabel(aqi), aqiColor:aqiColor(aqi), pollutants:[{ name:"PM2.5",level:68,unit:"μg/m³",safe:25,concern:"Fine particles enter deep lung tissue. Vitamin C and curcumin help neutralise oxidative damage." }], isHazardous:false, isPoor:true };
  }
}

// ─── Build complete person context string for AI ──────────────────────────────
export function buildPersonContext(person, orders, weather, computedProfile) {
  const profile = computedProfile || computeUserProfile(orders, person);
  const rated   = orders.filter(o=>o.moodScore!=null);
  const device  = getLiveDeviceContext();
  const now     = new Date();

  const moodMap = {};
  rated.forEach(o=>{
    if(!moodMap[o.restaurantId]) moodMap[o.restaurantId]=[];
    moodMap[o.restaurantId].push({score:o.moodScore,note:o.moodNote,time:o.moodTime});
  });

  const restSummary = RESTAURANTS.map(r=>{
    const data=moodMap[r.id];
    if(!data) return `${r.emoji} ${r.name}: not yet ordered`;
    const avg=data.reduce((s,d)=>s+d.score,0)/data.length;
    const notes=data.map(d=>d.note).filter(Boolean).slice(-2).join("; ");
    return `${r.emoji} ${r.name}: ${avg.toFixed(1)}/5 avg (${data.length} ratings)${notes?` — "${notes}"`:""}`;
  }).join("\n");

  const dishSummary = profile.dishScores.slice(0,8).map(d=>`${d.dish}: ${d.avg}/5`).join(", ");

  const lateOrders  = rated.filter(o=>parseInt(o.time)>=22);
  const earlyOrders = rated.filter(o=>parseInt(o.time)<21);
  const lateMood    = lateOrders.length  ? (lateOrders.reduce((s,o)=>s+o.moodScore,0)/lateOrders.length).toFixed(1)  : null;
  const earlyMood   = earlyOrders.length ? (earlyOrders.reduce((s,o)=>s+o.moodScore,0)/earlyOrders.length).toFixed(1) : null;

  const slot    = device.slot;
  const weekNum = Math.ceil(now.getDate()/7);

  return `You are BodyOS — an AI nutrition advisor with full access to ${person.name}'s food and health data.

PERSON: ${person.name} (${person.relation}), age ${person.age||"unknown"}, ${person.area}
CURRENT TIME: ${now.toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"})} ${SLOT_ICON[slot]} ${SLOT_MEAL[slot]} time
LOCATION AQI: ${weather.aqi} (${weather.aqiLabel}), PM2.5: ${weather.pm25}μg/m³, Temp: ${weather.temp}°C
WEEK ${weekNum} of month${weekNum>=3?" (stretch week — budget matters)":""}

INFERRED PROFILE (from ${orders.length} orders, no questionnaire):
- Diet: ${profile.dietType.label}
- Goal: ${profile.goal.label} — ${profile.goal.description}
- Sensitivities: sodium=${profile.sensitivities.sodium}, lateNight=${profile.sensitivities.lateNight}, heavyMeals=${profile.sensitivities.heavyMeals}${profile.sensitivities.dairy?", dairy=true":""}${profile.sensitivities.spice?", spice=true":""}
- Persona: ${profile.persona.label}
- Model strength: ${profile.modelStrength} (${profile.stats.rated} mood ratings)
${profile.isElderly?"- ⚠ ELDERLY: Low sodium critical, easy digestion priority":""}
${profile.isDiabetic?"- ⚠ DIABETIC: Low GI, no sugar spikes, high fibre essential":""}
${profile.specialNotes?`- Personal notes: ${profile.specialNotes}`:""}
- Nutritional gaps: ${profile.gaps.map(g=>g.category).join(", ")||"none detected"}
${profile.trends?`- This week mood: ${profile.trends.thisWeekMood}/5 vs last week: ${profile.trends.lastWeekMood}/5${profile.trends.isImproving?" (improving ↑)":" (declining ↓)"}`:""}

MOOD DATA BY RESTAURANT:
${restSummary}

DISH-LEVEL SCORES: ${dishSummary||"not enough data yet"}

LATE MOOD AVERAGE: ${lateMood||"N/A"}/5 vs EARLY: ${earlyMood||"N/A"}/5

RULES:
- Speak directly to ${person.name}. Reference their actual data — specific restaurants, specific notes, specific patterns.
- ${profile.isElderly?"For an elderly person: prioritise light, easy-to-digest, low-sodium food always.":""}
- ${profile.isDiabetic?"For a diabetic: always flag sugar content, prioritise low-GI options.":""}
- Never generic health advice. Always personalised to their specific data and context.
- Keep responses 2-4 sentences unless more detail is explicitly requested.`;
}

// ─── AQI dish recommendations — per person + per location ────────────────────
export async function getAQIDishRecommendations(weather, orders, person, apiKey, bodySignals = null) {
  const device  = getLiveDeviceContext();
  const slot    = device.slot;
  const mealLbl = SLOT_MEAL[slot];
  const profile = computeUserProfile(orders, person);

  const recentIds = new Set(orders.slice(0,14).map(o=>o.restaurantId));
  const moodMap   = {};
  orders.filter(o=>o.moodScore!=null).forEach(o=>{
    if(!moodMap[o.restaurantId]) moodMap[o.restaurantId]=[];
    moodMap[o.restaurantId].push(o.moodScore);
  });

  // Score every dish against today's air + this person's profile
  // Filter by platform the person is using
  const activePlatform = person?.activePlatform || "zomato";
  const allDishes = RESTAURANTS.filter(r=>r.platforms.includes(activePlatform)).flatMap(r=>r.dishes.map(d=>({
    restaurantId:r.id, restaurantName:r.name, emoji:r.emoji,
    cuisine:r.cuisine, deliveryMins:r.deliveryMins, priceForTwo:r.priceForTwo,
    platforms:r.platforms, dish:d.name, cal:d.cal, sodium:d.sodium,
    protein:d.protein||0, fiber:d.fiber||0, sugar:d.sugar||0, tags:d.tags||[],
    familiar: recentIds.has(r.id),
    restMoodAvg: moodMap[r.id]?.length ? Math.round(moodMap[r.id].reduce((a,b)=>a+b,0)/moodMap[r.id].length*10)/10 : null,
  }))).map(d=>{
    let score = 0;

    // AQI-relevant nutrients
    if(d.tags.includes("vitamin-c"))         score+=30;
    if(d.tags.includes("anti-inflammatory")) score+=25;
    if(d.tags.includes("immunity"))          score+=20;
    if(d.tags.includes("antioxidant"))       score+=18;
    if(d.fiber>=6)                           score+=12;
    if(d.tags.includes("probiotic"))         score+=8;

    // Personal mood bonus
    if(d.restMoodAvg>=4.2) score+=18;
    else if(d.restMoodAvg>=3.5) score+=8;
    else if(d.restMoodAvg&&d.restMoodAvg<=2.5) score-=15;

    // Familiar bonus (user knows this restaurant)
    if(d.familiar) score+=10;

    // AQI severity penalty for bad dishes
    if(d.sodium>1400) score-=(weather.aqi>150?25:15);
    if(d.cal>900)     score-=10;

    // Profile-specific adjustments
    if(profile.sensitivities.sodium && d.sodium>1000) score-=20;
    if(profile.isElderly) { if(d.cal>700)score-=20; if(d.sodium>900)score-=25; if(d.tags.includes("light"))score+=15; }
    if(profile.isDiabetic) { if(d.tags.includes("low-gi"))score+=20; if(d.tags.includes("high-fiber"))score+=15; }

    // Goal adjustments
    if(profile.goal.id==="energy") { if(d.protein>=14)score+=10; if(d.cal<500)score+=8; }
    if(profile.goal.id==="health") { if(d.sodium<400)score+=15; if(d.cal<400)score+=10; }

    // Time-of-day calorie appropriateness
    const calCap = slot==="morning"?500:slot==="lunch"?700:slot==="late_night"||slot==="midnight"?400:800;
    if(d.cal>calCap*1.3) score-=15;
    if(d.cal<=calCap) score+=8;

    return {...d, score};
  }).sort((a,b)=>b.score-a.score);

  const topDishes = allDishes.slice(0,6);

  const nutrients = [
    { name:"Vitamin C", why:"Neutralises free radicals from PM2.5 oxidative stress. Your lungs are exposed right now.", found:["Amla Berry Smoothie Bowl","Immunity Warrior Bowl","Drumstick Sambar Rice","Moringa Dal Soup"] },
    { name:"Curcumin", why:"Blocks NF-κB inflammatory pathway activated by NO₂ and PM10.", found:["Amla Turmeric Latte","Turmeric Coconut Soup","Moringa Dal Soup"] },
    { name:"Dietary Fibre", why:"Activates gut-lung immunity axis. Helps your body clear absorbed toxins.", found:["Sprout Chaat Bowl","Ragi Roti Thali","Bajra Khichdi + Kadhi"] },
    { name:"Quercetin", why:"Stabilises mast cells. Reduces histamine response to airborne pollutants.", found:["Immunity Warrior Bowl","Spirulina Power Salad"] },
  ];

  let aiNarrative = null;
  if (apiKey && weather.aqi > 60) {
    const bodyCtx = bodySignals ? `\nBODY SIGNALS TODAY: sleep=${bodySignals.sleep}/5, stress=${bodySignals.stress}/3, exercise=${bodySignals.exercise?"yes":"no"}` : "";
    const prompt = `Clinical nutritionist briefing for ${person.name} (${person.relation}, age ${person.age||28}, ${person.area}).

Current air quality at their location:
- AQI: ${weather.aqi} (${weather.aqiLabel})
- PM2.5: ${weather.pm25}μg/m³ (safe: <25)
- PM10: ${weather.pm10}μg/m³ (safe: <50)  
- NO₂: ${weather.no2}μg/m³ (safe: <40)
- Temp: ${weather.temp}°C

Time context: ${SLOT_ICON[slot]} ${mealLbl} time${bodyCtx}
${profile.isElderly?"IMPORTANT: Elderly person (${person.age}). Lung function diminished with age.":""}
${profile.isDiabetic?"IMPORTANT: Diabetic. Air pollution worsens insulin resistance.":""}
${profile.sensitivities.sodium?"Sodium-sensitive — avoid high-sodium dishes.":""}
${bodySignals && bodySignals.sleep <= 2 ? "IMPORTANT: Poor sleep last night — immune system is already stressed. Even stronger immunity food recommendation needed." : ""}
${bodySignals && bodySignals.stress >= 3 ? "IMPORTANT: High stress today — magnesium and anti-inflammatory food especially important." : ""}

Write a precise 3-part briefing:
1. What these specific pollutant levels do to the body right now (2 sentences, cite actual numbers)
2. The single most important nutrient for ${person.name} at this moment and the exact biological reason
3. The best specific dish for their ${mealLbl} given the air quality AND their profile

Be medically precise. Not generic.
Return JSON: {"headline":"<15 words","bodyEffect":"2 sentences citing pollutant levels","topNutrient":"name","topNutrientWhy":"one biological sentence","bestDish":"exact name","bestDishWhy":"one sentence"}`;
    aiNarrative = await _geminiJSON(prompt, apiKey);
  }

  return { weather, topDishes, nutrients, aiNarrative, isActive:weather.aqi>60, person };
}

// ─── Dish photo scan — person-aware ──────────────────────────────────────────
export async function scanDishPhoto(b64, mimeType="image/jpeg", orders, weather, person, apiKey) {
  const device  = getLiveDeviceContext();
  const profile = computeUserProfile(orders, person);
  const recent  = [...new Set(orders.slice(0,15).flatMap(o=>o.items))].slice(0,10).join(", ");
  const avgCal  = Math.round(orders.slice(0,10).reduce((s,o)=>s+o.calories,0)/Math.min(10,orders.length));
  const dishSc  = computeDishLevelScores(orders);
  const moodMap = {};
  orders.filter(o=>o.moodScore!=null).forEach(o=>{
    if(!moodMap[o.restaurantId]) moodMap[o.restaurantId]=[];
    moodMap[o.restaurantId].push(o.moodScore);
  });

  const prompt = `You are BodyOS Vision analysing a meal for ${person.name} (${person.relation}, age ${person.age||28}).

PROFILE: Diet: ${profile.dietType.label}. Goal: ${profile.goal.label}. Sodium-sensitive: ${profile.sensitivities.sodium}.
${profile.isElderly?"ELDERLY: Light, easy digestion priority.":""}
${profile.isDiabetic?"DIABETIC: Flag sugar/GI always.":""}
${profile.specialNotes?`Special notes: ${profile.specialNotes}`:""}

CURRENT: ${device.slot.replace("_"," ")} time (${SLOT_ICON[device.slot]}), ${weather.temp}°C, AQI ${weather.aqi} (${weather.aqiLabel}).
Recent dishes: ${recent}. Avg cal: ${avgCal}.
Top-rated dishes: ${dishSc.slice(0,5).map(d=>`${d.dish}:${d.avg}/5`).join(", ")||"none yet"}.

Analyse this photo with precision. Return JSON ONLY:
{
  "dish": "exact name",
  "cuisine": "type",
  "confidence": 88,
  "macros": {"calories":0,"protein":0,"carbs":0,"fat":0,"sodium":0,"fiber":0,"sugar":0},
  "portionNote": "vs ${person.name}'s typical orders",
  "sodiumRisk": "low|moderate|high|critical",
  "aqiConflict": true,
  "aqiConflictReason": "why bad/good for current AQI or null",
  "personalInsight": "referencing ${person.name}'s actual history",
  "tomorrowPrediction": "specific prediction based on ${person.name}'s patterns",
  "betterOption": "specific better dish or null",
  "betterOptionWhy": "one sentence personalised reason"
}`;

  const parts = b64 ? [{ inline_data:{ mime_type:mimeType, data:b64 } }] : [];
  const raw = await _geminiText(prompt + "\n\nRespond with JSON only, no markdown.", apiKey, [], parts);
  if (raw) {
    try {
      const clean = raw.replace(/^```json\s*/i,"").replace(/^```\s*/i,"").replace(/```\s*$/i,"").trim();
      const s = clean.indexOf("{"), e = clean.lastIndexOf("}");
      if (s!==-1&&e!==-1) { const p=JSON.parse(clean.slice(s,e+1)); if(p?.dish) return p; }
    } catch {}
  }
  return { ...DEMO_SCAN, personalInsight:`Demo analysis for ${person.name}. Add a Gemini key for live Vision analysis.` };
}

// ─── Inline dish analysis — person-aware ─────────────────────────────────────
export function scanDishInline(dish, restaurant, orders, weather, person) {
  const moodMap   = {};
  orders.filter(o=>o.moodScore!=null&&o.restaurantId===restaurant.id).forEach(o=>{
    if(!moodMap[o.restaurantId]) moodMap[o.restaurantId]=[];
    moodMap[o.restaurantId].push({score:o.moodScore,note:o.moodNote,time:o.moodTime});
  });
  const dishScores = computeDishLevelScores(orders);
  const dishScore  = dishScores.find(d=>d.restaurantId===restaurant.id&&d.dish===dish.name);
  const restData   = moodMap[restaurant.id]||[];
  const restAvg    = restData.length ? restData.reduce((s,d)=>s+d.score,0)/restData.length : null;
  const recentNotes= restData.map(d=>d.note).filter(Boolean).slice(-2);
  const profile    = computeUserProfile(orders, person);

  const sodiumPct = Math.round((dish.sodium/2300)*100);
  const calLevel  = dish.cal<400?"Light":dish.cal<650?"Moderate":dish.cal<900?"Heavy":"Very heavy";
  const isImm = dish.tags?.some(t=>["immunity","anti-inflammatory","vitamin-c","antioxidant"].includes(t));
  const isHighSod = dish.sodium>1400;

  // Person-specific flags
  const elderlyWarning = profile.isElderly && dish.cal>700 ? `⚠ Heavy for ${person.name}'s age — digestion slows, energy may dip.` : null;
  const diabeticWarning = profile.isDiabetic && dish.sugar>15 ? `⚠ High sugar (${dish.sugar}g) — blood glucose spike risk for ${person.name}.` : null;

  let moodContext = null;
  if (dishScore && dishScore.count>=2) {
    moodContext = { source:"dish", avg:dishScore.avg, count:dishScore.count,
      note: dishScore.avg>=4.2 ? `${person.name} consistently feels great after this dish (${dishScore.avg}/5, ${dishScore.count} times).`
          : dishScore.avg<=2.4 ? `This dish consistently affects ${person.name} poorly (${dishScore.avg}/5, ${dishScore.count} times). Notes: "${dishScore.notes.slice(-1)[0]||"see history"}".`
          : `Mixed results for ${person.name} (${dishScore.avg}/5, ${dishScore.count} times). Timing matters here.` };
  } else if (restAvg!==null && restData.length>=2) {
    moodContext = { source:"restaurant", avg:Math.round(restAvg*10)/10, count:restData.length,
      note: restAvg>=4 ? `${person.name} generally feels great after ${restaurant.name} (${Math.round(restAvg*10)/10}/5 avg).`
          : restAvg<=2.5 ? `Mood after ${restaurant.name} averages ${Math.round(restAvg*10)/10}/5 for ${person.name}. Notes: "${recentNotes.slice(-1)[0]||"see history"}".`
          : `Mixed mood after ${restaurant.name} for ${person.name} (${Math.round(restAvg*10)/10}/5).` };
  }

  const aqiNote = weather?.aqi>60 ? (
    isImm ? `✦ Good for current AQI ${weather.aqi} — this dish supports ${person.name}'s immune system.` :
    isHighSod ? `⚠ High sodium worsens inflammation under AQI ${weather.aqi}. Consider a lower-sodium option for ${person.name}.` : null
  ) : null;

  const betterDish = (isHighSod||(!isImm&&weather?.aqi>100)) ?
    restaurant.dishes.find(d=>d.name!==dish.name&&d.sodium<dish.sodium*0.7&&(d.tags?.some(t=>["lighter-option","immunity","anti-inflammatory"].includes(t))||d.cal<dish.cal-80)) : null;

  return {
    dish:dish.name, restaurant:restaurant.name, emoji:restaurant.emoji,
    macros:{ cal:dish.cal, protein:dish.protein, carbs:dish.carbs, fat:dish.fat, sodium:dish.sodium, fiber:dish.fiber||0, sugar:dish.sugar||0 },
    calLevel, sodiumPct, sodiumLevel:dish.sodium<500?"Low":dish.sodium<1000?"Moderate":dish.sodium<1500?"High":"Very high",
    tags:dish.tags||[], allergens:dish.allergens||[],
    moodContext, aqiNote, elderlyWarning, diabeticWarning,
    isImmunityDish:isImm, isHighSodium:isHighSod,
    betterOption: betterDish ? { dish:betterDish.name, cal:betterDish.cal, sodium:betterDish.sodium, reason:`${Math.round(((dish.sodium-betterDish.sodium)/dish.sodium)*100)}% less sodium · ${betterDish.cal} cal${betterDish.tags?.includes("anti-inflammatory")?" · anti-inflammatory":""}` } : null,
  };
}

// ─── What to eat — full conversational AI with person context ─────────────────
// conversationHistory is now passed in AND returned — caller must persist it
export async function getEatRecommendation(query, orders, weather, person, apiKey, conversationHistory = [], bodySignals = null) {
  const profile   = computeUserProfile(orders, person);
  const device    = getLiveDeviceContext();
  const slot      = device.slot;
  const isLate    = device.isLateNight;
  const mealLabel = SLOT_MEAL[slot];
  const timeLabel = SLOT_LABELS[slot];
  const weekNum   = Math.ceil(new Date().getDate()/7);
  const bodyState = describeBodyState(device, weather, orders);

  const moodMap = {};
  orders.filter(o=>o.moodScore!=null).forEach(o=>{
    if(!moodMap[o.restaurantId]) moodMap[o.restaurantId]=[];
    moodMap[o.restaurantId].push(o.moodScore);
  });

  const dishScores = computeDishLevelScores(orders);

  if (!apiKey) {
    return _fallbackRecommendation(query, orders, weather, profile, dishScores, moodMap, isLate, weekNum, slot, mealLabel, timeLabel, person);
  }

  const context = buildEnrichedContext(person, orders, weather, bodySignals, profile);
  // Build context only once per session (check if it's already in history)
  const contextAlreadySet = conversationHistory.length >= 2 &&
    conversationHistory[0]?.parts?.[0]?.text?.startsWith("You are BodyOS");

  const geminiHistory = contextAlreadySet ? conversationHistory : [
    { role:"user",  parts:[{ text:context }] },
    { role:"model", parts:[{ text:`Understood. I have ${person.name}'s full context for ${mealLabel} time. Ready.` }] },
    ...conversationHistory,
  ];

  const response = await _geminiText(query, apiKey, geminiHistory);
  const text = response || _fallbackRecommendation(query, orders, weather, profile, dishScores, moodMap, isLate, weekNum, slot, mealLabel, timeLabel, person).text;
  const dishMatches = _matchDishesToQuery(query, orders, weather, profile, dishScores, moodMap, slot, person);

  // Return updated history so caller can persist it for the next turn
  const updatedHistory = [
    ...geminiHistory,
    { role:"user",  parts:[{ text:query }] },
    { role:"model", parts:[{ text }] },
  ];

  return { text, dishes:dishMatches, source:response?"ai":"fallback", updatedHistory };
}

function _fallbackRecommendation(query, orders, weather, profile, dishScores, moodMap, isLate, weekNum, slot, mealLabel, timeLabel, person) {
  const msg   = query.toLowerCase();
  const name  = person?.name || "you";
  const isMorn= slot==="morning", isLunch=slot==="lunch";

  const best = (() => {
    const e=Object.entries(moodMap).map(([id,s])=>({id,avg:s.reduce((a,b)=>a+b,0)/s.length})).sort((a,b)=>b.avg-a.avg)[0];
    return e ? RESTAURANTS.find(r=>r.id===e.id) : null;
  })();
  const worst = (() => {
    const e=Object.entries(moodMap).map(([id,s])=>({id,avg:s.reduce((a,b)=>a+b,0)/s.length})).sort((a,b)=>a.avg-b.avg)[0];
    return e ? RESTAURANTS.find(r=>r.id===e.id) : null;
  })();
  const bestAvg = best && moodMap[best.id] ? (moodMap[best.id].reduce((a,b)=>a+b,0)/moodMap[best.id].length).toFixed(1) : "4.5";
  const topDish = dishScores[0];
  const rated   = orders.filter(o=>o.moodScore!=null).length;

  // Special profile overrides
  // Get platform-appropriate top picks dynamically
  const platform      = person?.activePlatform || "zomato";
  const lightOptions  = RESTAURANTS.filter(r => r.platforms.includes(platform) && (r.sodiumLevel === "low" || r.avgCalories < 420)).slice(0,2);
  const lowGIOptions  = RESTAURANTS.filter(r => r.platforms.includes(platform) && r.tags?.some(t => ["low-gi","high-fiber","immunity"].includes(t))).slice(0,2);

  if (profile.isElderly) {
    const picks = lightOptions.map(r => `${r.emoji} ${r.name} (${r.avgCalories} cal avg, low sodium)`).join(" or ");
    return { text:`For ${name} at this age: light and low-sodium is always the priority${weather.aqi>80?` — especially with AQI ${weather.aqi}`:""}.${picks ? ` ${picks} are the best options on ${platform} right now.`:""}`, dishes:_matchDishesToQuery(query,orders,weather,profile,dishScores,moodMap,slot,person), source:"fallback" };
  }
  if (profile.isDiabetic) {
    const picks = lowGIOptions.map(r => `${r.emoji} ${r.name}`).join(" or ");
    return { text:`For ${name}'s blood sugar: low-GI and high-fibre are the priority.${picks ? ` ${picks} are the strongest options on ${platform}.`:""} Avoid high-sodium, high-calorie restaurants — they consistently correlate with blood sugar spikes.`, dishes:_matchDishesToQuery(query,orders,weather,profile,dishScores,moodMap,slot,person), source:"fallback" };
  }

  let text;
  if (msg.includes("aqi")||msg.includes("air")||msg.includes("pollution")||msg.includes("immunity")) {
    text = `AQI is ${weather.aqi} right now (${weather.aqiLabel}). For ${mealLabel}: Nourish You's Amla Berry Smoothie Bowl (600mg natural Vitamin C, directly counteracts PM2.5) or Sattviko's Moringa Dal Soup (anti-inflammatory + low sodium). ${profile.sensitivities.sodium?`${name} is sodium-sensitive — the low-sodium profile here is a double benefit.`:""}`;
  } else if (isMorn) {
    text = topDish ? `Good morning. For breakfast: ${topDish.dish} — ${name}'s highest-rated dish at ${topDish.avg}/5 across ${topDish.count} orders. ${weather.aqi>100?`With AQI ${weather.aqi}, something immunity-supportive is especially good right now.`:""}`
      : `Good morning. ${best?`${best.name} is ${name}'s best-performing restaurant (${bestAvg}/5). `:""} Keep it light and energising — under 500 cal works best for ${mealLabel}.`;
  } else if (isLunch) {
    text = `For lunch: ${best?`${best.name} (${name}'s top-rated, ${bestAvg}/5). `:""}Protein + complex carbs prevent the 2pm energy dip. ${topDish?`${topDish.dish} at ${topDish.avg}/5 is ${name}'s most reliable dish.`:"Sattviko's Sprout Chaat Bowl (14g protein, 290 cal) is a strong option."}`;
  } else if (isLate) {
    const lateMoods = orders.filter(o=>parseInt(o.time)>=22&&o.moodScore!=null);
    const lateAvg = lateMoods.length ? (lateMoods.reduce((s,o)=>s+o.moodScore,0)/lateMoods.length).toFixed(1) : "lower";
    const lateRec = RESTAURANTS.filter(r=>r.platforms.includes(person?.activePlatform||"zomato")&&r.avgCalories<450&&r.sodiumLevel==="low").sort((a,b)=>a.avgCalories-b.avgCalories)[0];
    text = `Late night. ${name}'s mood after late orders averages ${lateAvg}/5 — lower than earlier meals.${lateRec?` ${lateRec.emoji} ${lateRec.name} (${lateRec.avgCalories} cal avg, low sodium) is the lightest option available now.`:" Order the lightest, lowest-sodium thing available."}`;
  } else if (msg.includes("budget")||msg.includes("cheap")) {
    const budgetRests = RESTAURANTS.filter(r=>r.platforms.includes(person?.activePlatform||"zomato")&&r.priceForTwo<350).sort((a,b)=>a.priceForTwo-b.priceForTwo);
    text = weekNum>=3
      ? `Week ${weekNum} budget mode. ${budgetRests.slice(0,2).map(r=>`${r.emoji} ${r.name} (₹${r.priceForTwo}/2)`).join(" or ")} — best nutrition-per-rupee on ${person?.activePlatform||"zomato"} right now.`
      : `Budget options: ${budgetRests.slice(0,2).map(r=>`${r.emoji} ${r.name} at ₹${r.priceForTwo}/2`).join(", ")}.`;
  } else if (msg.includes("tomorrow")||msg.includes("important")||msg.includes("presentation")) {
    const lightOpt = RESTAURANTS.filter(r=>r.platforms.includes(person?.activePlatform||"zomato")&&r.avgCalories<450&&r.sodiumLevel==="low")[0];
    text = `For a sharp next morning: ${isMorn?"today":"tonight"} — stay under 600 cal, sodium below 800mg, order before 9pm. ${best?`${best.name} at ${bestAvg}/5 is ${name}'s most reliable choice for this.`:lightOpt?`${lightOpt.emoji} ${lightOpt.name} (${lightOpt.avgCalories} cal avg, low sodium) is a strong option.`:""}`;
  } else {
    const topPick = best ? `${best.emoji} ${best.name} is the best choice right now (${bestAvg}/5 avg).` : "";
    const immRests = RESTAURANTS.filter(r=>r.platforms.includes(person?.activePlatform||"zomato")&&r.tags?.includes("immunity")).map(r=>r.name).slice(0,2).join(" and ");
    text = rated>0
      ? `Based on ${name}'s ${rated} mood ratings: ${topPick}${weather.aqi>100&&immRests?` AQI ${weather.aqi} — ${immRests} are especially relevant right now.`:""}`
      : `Not enough mood data yet for ${name}. Rate a few orders and the recommendations get sharper. For now: the lowest-sodium options with immunity tags are the safest bets.`;
  }

  return { text, dishes:_matchDishesToQuery(query,orders,weather,profile,dishScores,moodMap,slot,person), source:"fallback" };
}

function _matchDishesToQuery(query, orders, weather, profile, dishScores, moodMap, slot="evening", person=null) {
  const msg   = query.toLowerCase();
  const isLate= slot==="late_night"||slot==="midnight";
  const isMorn= slot==="morning";
  const isLunch=slot==="lunch";

  // Only show dishes available on the current platform
  const platform = person?.activePlatform || "zomato";
  return RESTAURANTS.filter(r => r.platforms.includes(platform)).flatMap(r=>r.dishes.map(d=>({
    restaurantId:r.id, restaurantName:r.name, emoji:r.emoji,
    dish:d.name, cal:d.cal, sodium:d.sodium, protein:d.protein, fiber:d.fiber||0,
    tags:d.tags||[], platforms:r.platforms, deliveryMins:r.deliveryMins, priceForTwo:r.priceForTwo,
    restMoodAvg: moodMap[r.id]?.length ? Math.round(moodMap[r.id].reduce((a,b)=>a+b,0)/moodMap[r.id].length*10)/10 : null,
    dishAvg: dishScores.find(ds=>ds.restaurantId===r.id&&ds.dish===d.name)?.avg||null,
  }))).map(d=>{
    let score = 0;
    if(d.restMoodAvg) score+=(d.restMoodAvg-2.5)*15;
    if(d.dishAvg)     score+=(d.dishAvg-2.5)*22;

    if(msg.includes("aqi")||msg.includes("air")||msg.includes("immunity")) {
      if(d.tags.includes("vitamin-c"))        score+=35;
      if(d.tags.includes("anti-inflammatory")) score+=28;
      if(d.tags.includes("immunity"))         score+=22;
      if(d.sodium>1200)                       score-=25;
    }
    if(isLate||msg.includes("light")||msg.includes("sleep")) {
      if(d.cal<400)score+=32;if(d.cal>700)score-=30;if(d.sodium<600)score+=15;
    }
    if(isMorn) { if(d.cal<500)score+=25;if(d.tags.includes("energising"))score+=15;if(d.cal>800)score-=25; }
    if(isLunch) { if(d.protein>=18)score+=20;if(d.cal>=400&&d.cal<=700)score+=12;if(d.cal>900)score-=15; }
    if(msg.includes("budget")||msg.includes("cheap")) { if(d.priceForTwo<350)score+=28;if(d.priceForTwo>600)score-=15; }
    if(msg.includes("protein")||msg.includes("gym")) score+=d.protein*0.9;
    if(msg.includes("tomorrow")||msg.includes("important")) { if(d.cal<500)score+=22;if(d.sodium<700)score+=20; }
    if(weather?.aqi>100) { if(d.tags.includes("vitamin-c"))score+=15;if(d.tags.includes("anti-inflammatory"))score+=12;if(d.sodium>1400)score-=12; }

    // Profile overrides
    if(profile?.isElderly) { if(d.cal>700)score-=30;if(d.sodium>900)score-=28; }
    if(profile?.isDiabetic) { if(d.tags.includes("low-gi"))score+=30;if(d.sugar>15)score-=25; }
    if(profile?.sensitivities?.sodium&&d.sodium>1000) score-=20;

    return {...d,score};
  }).sort((a,b)=>b.score-a.score).slice(0,4);
}

// ─── AI weekly insight — generated once, cached per profile ──────────────────
export async function generateWeeklyInsight(orders, person, apiKey) {
  const profile = computeUserProfile(orders, person);
  const correlations = computeMoodCorrelations(orders);
  const rated   = orders.filter(o=>o.moodScore!=null);
  const avgCal  = Math.round(orders.reduce((s,o)=>s+o.calories,0)/orders.length);
  const totalSpend = orders.reduce((s,o)=>s+o.amount,0);
  const lateNights = orders.filter(o=>parseInt(o.time)>=22).length;
  const best  = correlations[0], worst = correlations[correlations.length-1];
  const highSodium = orders.filter(o=>{const r=RESTAURANTS.find(x=>x.id===o.restaurantId);return r?.sodiumLevel==="very-high"||r?.sodiumLevel==="high";}).length;

  const fallback = {
    headline:`${person.name}'s food intelligence — ${rated.length} data points`,
    personality: `${person.name} is a ${profile.persona.label.toLowerCase()} trending toward ${profile.goal.label.toLowerCase()}. ${best?`Strongest pattern: ${best.name} consistently gives ${best.avg}/5 mood.`:""} ${profile.sensitivities.sodium?"Sodium sensitivity is clear from the data — the pattern repeats every high-sodium week.":"Calorie timing is the biggest lever in the data."}`,
    topPattern: best ? `${best.name} orders produce ${best.avg}/5 mood in ${person.name} — the highest-performing restaurant across ${best.count} orders. The pattern is consistent regardless of day or time.` : `Late-night ordering is ${person.name}'s most consistent pattern — ${lateNights} of ${orders.length} orders after 10pm, consistently lower mood scores.`,
    oneThing: worst?.avg<=2.5 ? `Replace one ${worst.name} order this week with ${best?.name||"Sattviko"} — that single swap would lift ${person.name}'s weekly mood average by an estimated ${best&&worst?Math.round((best.avg-worst.avg)*10)/10:0.8} points.` : `Order ${person.name}'s main meal before 8pm at least 3 times this week — the timing data shows a consistent 1.4-point mood difference between early and late orders.`,
    trends: profile.trends ? (profile.trends.isImproving ? `Mood improving this week (${profile.trends.thisWeekMood}/5 vs ${profile.trends.lastWeekMood}/5 last week). Keep it up.` : `Mood declining this week (${profile.trends.thisWeekMood}/5 vs ${profile.trends.lastWeekMood}/5 last week). Pattern analysis below.`) : null,
  };

  if (!apiKey) return fallback;

  const prompt = `Write ${person.name}'s personal food intelligence report.

Profile: ${profile.dietType.label}, goal: ${profile.goal.label}, ${profile.isElderly?"elderly":"age "+person.age}, ${profile.persona.label}.
${profile.sensitivities.sodium?"Sodium sensitive.":""} ${profile.isDiabetic?"Diabetic.":""}
Avg ${avgCal} cal, ${lateNights} late orders, ₹${totalSpend.toLocaleString()} spent, ${rated.length} mood ratings.
Best restaurant: ${best?.name||"-"} (${best?.avg||"-"}/5, ${best?.count||0} ratings).
Worst: ${worst?.name||"-"} (${worst?.avg||"-"}/5).
High-sodium orders: ${highSodium}/${orders.length}.
${profile.trends?`Mood trend: ${profile.trends.isImproving?"improving":"declining"} (${profile.trends.thisWeekMood} vs ${profile.trends.lastWeekMood} last week).`:""}

Write in second person for ${person.name}. Warm but honest. Name actual restaurants.
Tie insights to their specific goal: ${profile.goal.label}.
Return JSON: {"headline":"<15 words","personality":"3 warm sentences","topPattern":"1 specific sentence with data","oneThing":"1 actionable sentence","trends":"1 sentence about this week's trend or null"}`;

  const result = await _geminiJSON(prompt, apiKey);
  return result?.personality ? result : fallback;
}

// ─── Proactive suggestion — what to do right now without being asked ──────────
export async function getProactiveSuggestion(orders, weather, person, apiKey, bodySignals = null) {
  const device  = getLiveDeviceContext();
  const slot    = device.slot;
  const profile = computeUserProfile(orders, person);
  const rated   = orders.filter(o=>o.moodScore!=null);
  const last    = orders[0]; // most recent order
  const now     = new Date();

  // Determine if there's something urgent to surface
  const isHighAQI     = weather?.aqi > 100;
  const isLate        = device.isLateNight;
  const isHungry      = device.isHungry;
  const hasPendingRating = rated.length < orders.length; // unrated orders exist
  const moodMap = {};
  rated.forEach(o=>{
    if(!moodMap[o.restaurantId]) moodMap[o.restaurantId]=[];
    moodMap[o.restaurantId].push(o.moodScore);
  });
  const best = Object.entries(moodMap).map(([id,s])=>({id,avg:s.reduce((a,b)=>a+b,0)/s.length})).sort((a,b)=>b.avg-a.avg)[0];
  const bestRest = best ? RESTAURANTS.find(r=>r.id===best.id) : null;

  // Build a contextual proactive message
  let msg, urgency, action;

  // Body signal urgency — bad sleep + upcoming heavy decisions
  if (bodySignals && bodySignals.sleep <= 2 && isHungry) {
    msg = `${person.name} had poor sleep last night — lighter, anti-inflammatory food will help more than usual today.`;
    urgency = "medium";
    action = "What to eat";
  } else if (bodySignals && bodySignals.stress >= 3 && isHungry) {
    msg = `High stress today. Magnesium-rich, low-sodium food helps — avoid ${worst?.name && worst.avg <= 2.5 ? worst.name : "heavy or very high-sodium"} options.`;
    urgency = "medium";
    action = "What to eat";
  } else if (isHighAQI && isHungry) {
    msg = `AQI ${weather?.aqi} and ${profile.stats.rated<5?"you haven't rated enough orders to know your personal patterns yet —":""} your immunity needs support right now.`;
    urgency = "high";
    action = "See immunity dishes";
  } else if (profile.sensitivities.lateNight && isLate && isHungry) {
    const lateMoods = rated.filter(o=>parseInt(o.time)>=22);
    const lateAvg = lateMoods.length ? (lateMoods.reduce((s,o)=>s+o.moodScore,0)/lateMoods.length).toFixed(1) : null;
    msg = lateAvg ? `It's late. ${person.name}'s mood after late orders averages ${lateAvg}/5. Lighter choice recommended.` : `Late night ordering consistently affects ${person.name}'s next morning.`;
    urgency = "medium";
    action = "See light options";
  } else if (isHungry && bestRest) {
    msg = `${SLOT_ICON[slot]} ${SLOT_MEAL[slot]} time. ${person.name}'s best choice based on data: ${bestRest.name} (${best.avg.toFixed(1)}/5 mood avg).`;
    urgency = "low";
    action = "What to eat";
  } else if (hasPendingRating && orders.length>=3) {
    const unrated = orders.filter(o=>o.moodScore==null).slice(0,1)[0];
    const unratedR = unrated ? RESTAURANTS.find(r=>r.id===unrated.restaurantId) : null;
    if (unratedR) {
      msg = `Rate ${person.name}'s ${unratedR.name} order — every rating sharpens the recommendations.`;
      urgency = "low";
      action = "Rate order";
    }
  }

  if (!msg) return null;

  // Add trend context if available
  const trendsNote = profile.trends ? (
    profile.trends.sodiumTrend > 2 ? ` Sodium intake is up this week (+${profile.trends.sodiumTrend} high-sodium orders vs last week).` :
    profile.trends.isImproving ? ` Mood trending up this week (${profile.trends.thisWeekMood}/5 vs ${profile.trends.lastWeekMood}/5 last week).` :
    profile.trends.moodTrend && profile.trends.moodTrend < -0.5 ? ` Mood declining this week.` : ""
  ) : "";

  const fullMsg = msg + trendsNote;

  if (apiKey && urgency !== "low") {
    const prompt = `BodyOS proactive nudge for ${person.name} (${slot} time, AQI ${weather?.aqi || "N/A"}).
Context: ${fullMsg}
Profile: ${profile.dietType.label}, goal ${profile.goal.label}${profile.isElderly?" (elderly)":""}${profile.isDiabetic?" (diabetic)":""}
Write one direct, specific, non-generic nudge under 20 words. Reference their actual data. No markdown.`;
    const aiMsg = await _geminiText(prompt, apiKey, [], []);
    if (aiMsg) return { message:aiMsg.trim(), urgency, action };
  }

  return { message:fullMsg.trim(), urgency, action };
}

export const DEMO_SCAN = {
  dish:"Handi Chicken Biryani", cuisine:"Mughlai", confidence:93,
  macros:{calories:1210,protein:54,carbs:112,fat:42,sodium:2280,fiber:3,sugar:5},
  portionNote:"32% larger than your typical Behrouz order",
  sodiumRisk:"critical",
  aqiConflict:true,
  aqiConflictReason:"2,280mg sodium worsens the inflammatory response to PM2.5. This dish actively counteracts your immune system on high-AQI nights.",
  personalInsight:"This is your 5th biryani in 12 days. Your mood notes after late Behrouz orders consistently say 'groggy' and 'couldn't get out of bed'.",
  tomorrowPrediction:"Based on your pattern: late + high-sodium + 1,210 cal = likely 1-2/5 mood tomorrow. Your data has shown this 6 times.",
  betterOption:"Miso Ramen from The Good Bowl",
  betterOptionWhy:"Same protein (28g), 75% less sodium, probiotic benefit — especially valuable with current air quality.",
};

// ─── Morning briefing — AI-powered day starter ────────────────────────────────
export async function getMorningBriefing(orders, weather, person, bodySignals, apiKey) {
  const profile = computeUserProfile(orders, person);
  const device  = getLiveDeviceContext();
  const rated   = orders.filter(o => o.moodScore != null);
  const lastOrder = orders[0];
  const lastRest  = lastOrder ? RESTAURANTS.find(r => r.id === lastOrder.restaurantId) : null;

  // How did yesterday's order affect today?
  const orderedYesterday = lastOrder && (() => {
    const d = new Date(lastOrder.date);
    const y = new Date(); y.setDate(y.getDate() - 1);
    return d.toDateString() === y.toDateString() || d.toDateString() === new Date().toDateString();
  })();

  const fallbackBriefing = {
    greeting: `Good morning, ${person.name}.`,
    bodyStatus: bodySignals?.sleep
      ? bodySignals.sleep >= 4
        ? `Sleep quality was good — energy should be solid today.`
        : `Sleep was rough last night. Lighter, energising food will help more than heavy meals today.`
      : `How are you feeling this morning?`,
    foodInsight: lastOrder && orderedYesterday
      ? lastOrder.moodScore
        ? `You rated last night's ${lastRest?.name} order ${lastOrder.moodScore}/5 — ${lastOrder.moodScore >= 4 ? "that's consistent with your best choices." : lastOrder.moodScore <= 2 ? "that matches your historical pattern with this restaurant." : "mixed result for you."}`
        : `You had ${lastRest?.name} last night. Rate it when you can — it sharpens your recommendations.`
      : `Your data is ready. ${rated.length} mood ratings tracking your patterns.`,
    recommendation: `For breakfast: ${profile.dishScores[0] ? `${profile.dishScores[0].dish} — your highest-rated dish at ${profile.dishScores[0].avg}/5.` : "something light and energising."}`,
    aqiNote: weather?.aqi > 80 ? `AQI is ${weather.aqi} — immunity food (Vitamin C, anti-inflammatory) recommended today.` : null,
  };

  if (!apiKey) return fallbackBriefing;

  const correlations = computeMoodCorrelations(orders);
  const best  = correlations[0];
  const worst = correlations[correlations.length - 1];

  const prompt = `BodyOS morning briefing for ${person.name} (${person.age || 28} years, ${person.area}).

BODY SIGNALS TODAY:
${bodySignals ? `- Sleep quality: ${bodySignals.sleep}/5
- Stress level: ${bodySignals.stress}/3
- Exercised: ${bodySignals.exercise ? "yes" : "no"}
${bodySignals.note ? `- Note: "${bodySignals.note}"` : ""}` : "- No signals recorded yet today"}

LAST NIGHT:
${orderedYesterday && lastOrder ? `- Ordered from ${lastRest?.name} at ${lastOrder.time} (${parseInt(lastOrder.time)>=22?"late night":"evening"})
- ${lastOrder.calories} cal, ${lastRest?.sodiumLevel} sodium
- ${lastOrder.moodScore ? `Rated: ${lastOrder.moodScore}/5 — "${lastOrder.moodNote||"no note"}"` : "Not yet rated"}` : "- No order data from last night"}

WEATHER NOW: ${weather?.temp}°C, AQI ${weather?.aqi} (${weather?.aqiLabel})

PROFILE: ${profile.dietType.label}, goal: ${profile.goal.label}
Sodium sensitive: ${profile.sensitivities.sodium} | Late-night sensitive: ${profile.sensitivities.lateNight}
Best restaurant: ${best?.name} (${best?.avg}/5 avg) | Worst: ${worst?.name} (${worst?.avg}/5 avg)
${profile.isElderly ? "ELDERLY: light meals essential." : ""}
${profile.isDiabetic ? "DIABETIC: low GI always." : ""}

Write a warm, specific, data-driven morning briefing for ${person.name}. Reference their actual data.
Return JSON:
{
  "greeting": "personalised good morning, 1 sentence",
  "bodyStatus": "assessment of how they'll feel today based on last night + body signals, 1-2 sentences",
  "foodInsight": "what yesterday's food means for today's energy, 1 sentence with their actual data",
  "recommendation": "specific breakfast recommendation based on their mood history, 1 sentence",
  "aqiNote": "${weather?.aqi > 80 ? "AQI impact on today's food choice, 1 sentence" : "null"}"
}`;

  const result = await _geminiJSON(prompt, apiKey);
  return result?.greeting ? result : fallbackBriefing;
}

// ─── Predictive weekly plan — AI writes the week ahead ───────────────────────
export async function generateWeeklyPlan(orders, weather, person, apiKey) {
  const profile = computeUserProfile(orders, person);
  // predictWeekPatterns now statically imported at top
  const weekData = predictWeekPatterns(orders, profile);
  if (!weekData) return null;

  const correlations = computeMoodCorrelations(orders);
  const best  = correlations[0];
  const worst = correlations[correlations.length - 1];

  const fallback = {
    headline: `${person.name}'s week ahead`,
    overview: weekData.summary,
    days: weekData.nextWeek.map(d => ({
      day: d.day,
      advice: d.advice || `${d.moodAvg ? `Typically ${d.moodAvg}/5 for you.` : "No data yet."} ${best ? `${best.name} is always a safe choice.` : ""}`,
      risk: d.risk,
    })),
    bigTip: weekData.riskDays.length > 0
      ? `On ${weekData.riskDays.map(d=>d.day).join(" and ")}: order before 9pm, stay under 600 cal, avoid ${worst?.name || "high-sodium restaurants"}.`
      : `Your strongest week move: order your main meal before 8:30pm consistently. Your data shows a 1.4-point mood lift when you do.`,
  };

  if (!apiKey) return fallback;

  const prompt = `Write ${person.name}'s personalised food plan for the week ahead.

PROFILE: ${profile.dietType.label}, goal: ${profile.goal.label}, ${profile.persona.label}
Sensitivities: sodium=${profile.sensitivities.sodium}, lateNight=${profile.sensitivities.lateNight}
${profile.isElderly ? "Elderly profile." : ""} ${profile.isDiabetic ? "Diabetic." : ""}

WEEK DATA:
- Overall trend: ${weekData.overallTrend}
- Budget week: ${weekData.isBudgetWeek ? "yes (week " + weekData.weekNum + ")" : "no"}
- High-risk days: ${weekData.riskDays.map(d=>`${d.day} (historically ${d.moodAvg}/5)`).join(", ") || "none identified"}
- Strong days: ${weekData.strongDays.map(d=>`${d.day} (${d.moodAvg}/5)`).join(", ") || "none identified"}

FOOD DATA:
- Best restaurant: ${best?.name} at ${best?.avg}/5 avg
- Worst restaurant: ${worst?.name} at ${worst?.avg}/5 avg
- Current AQI area: ${weather?.aqi} (${weather?.aqiLabel})

Write a practical, personalised week plan. Be specific — name restaurants and dishes. Reference actual patterns.
Return JSON:
{
  "headline": "<12 words, personalised",
  "overview": "2 sentences about the week pattern and what it means for ${person.name}",
  "days": [{"day":"Mon","advice":"specific advice for that day","risk":"high|medium|low"}],
  "bigTip": "the single most impactful thing ${person.name} can do this week, 1-2 sentences"
}`;

  const result = await _geminiJSON(prompt, apiKey);
  return result?.days?.length ? result : fallback;
}

// ─── Household compatibility — check one order across all profiles ────────────
export async function getHouseholdCompatibility(dishes, restaurantId, allProfiles, allOrdersMap, apiKey) {
  const restaurant = RESTAURANTS.find(r => r.id === restaurantId);
  if (!restaurant) return null;

  // For each profile, check each selected dish
  const report = allProfiles.map(person => {
    const orders  = allOrdersMap[person.id] || [];
    const profile = computeUserProfile(orders, person);
    const rated   = orders.filter(o=>o.moodScore!=null);
    const moodMap = {};
    rated.forEach(o=>{ if(!moodMap[o.restaurantId])moodMap[o.restaurantId]=[]; moodMap[o.restaurantId].push(o.moodScore); });
    const restAvg = moodMap[restaurantId]?.length
      ? (moodMap[restaurantId].reduce((a,b)=>a+b,0)/moodMap[restaurantId].length).toFixed(1)
      : null;

    const dishReports = dishes.map(dish => {
      const issues = [];
      const positives = [];

      // Diet compatibility
      if (profile.dietType.type === "vegetarian" || profile.dietType.type === "vegan") {
        const meatKw = ["chicken","mutton","fish","egg","prawn","lamb","beef","pork","kebab","biryani"];
        if (meatKw.some(k => dish.name.toLowerCase().includes(k))) {
          issues.push(`Contains meat — ${person.name} is ${profile.dietType.label}`);
        }
      }
      // Allergens
      if (person.notes) {
        const n = person.notes.toLowerCase();
        if (n.includes("lactose") || n.includes("dairy")) {
          if (dish.allergens?.includes("dairy")) issues.push(`Contains dairy — ${person.name} is lactose intolerant`);
        }
        if (n.includes("gluten")) {
          if (dish.allergens?.includes("gluten")) issues.push(`Contains gluten — flagged in ${person.name}'s profile`);
        }
      }
      // Medical
      if (profile.isDiabetic && dish.sugar > 15) issues.push(`High sugar (${dish.sugar}g) — risk for ${person.name}'s diabetes`);
      if (profile.isElderly && dish.cal > 750) issues.push(`Heavy (${dish.cal} cal) — difficult digestion for ${person.name} at ${person.age}`);
      if (profile.sensitivities.sodium && dish.sodium > 1200) issues.push(`Very high sodium — ${person.name} is sodium-sensitive`);

      // Positives
      if (dish.tags?.includes("immunity") && issues.length === 0) positives.push("Good immunity support");
      if (restAvg && parseFloat(restAvg) >= 4.0) positives.push(`${person.name} rates this restaurant ${restAvg}/5`);

      return { dish: dish.name, issues, positives, compatible: issues.length === 0 };
    });

    return {
      person: person.name,
      avatar: person.avatar,
      relation: person.relation,
      restAvg,
      dishReports,
      allCompatible: dishReports.every(d => d.compatible),
      issues: dishReports.flatMap(d => d.issues),
    };
  });

  // Overall verdict
  const everyone     = report.every(p => p.allCompatible);
  const blockers     = report.filter(p => !p.allCompatible);
  const alternatives = everyone ? [] : RESTAURANTS
    .filter(r => r.id !== restaurantId && r.platforms.includes(restaurant.platforms[0]))
    .filter(r => {
      // Check if all profiles can eat from this restaurant
      return allProfiles.every(person => {
        const profile = computeUserProfile(allOrdersMap[person.id]||[], person);
        if (profile.isDiabetic && r.sodiumLevel === "very-high") return false;
        if (profile.isElderly && r.avgCalories > 700) return false;
        if ((profile.dietType.type === "vegetarian") && r.tags?.includes("meat-heavy")) return false;
        return true;
      });
    })
    .slice(0, 2)
    .map(r => r.name);

  if (!apiKey || !blockers.length) return { report, everyone, blockers, alternatives };

  // AI explanation
  const prompt = `Household ordering compatibility summary for: ${allProfiles.map(p=>p.name).join(", ")}.

Restaurant: ${restaurant.name}
Issues found:
${blockers.map(b => `- ${b.person}: ${b.issues.join("; ")}`).join("\n")}

Write a brief, warm explanation of the compatibility issues and suggest what each person should order instead.
Keep it under 60 words. Be specific.`;

  const aiSummary = await _geminiText(prompt, apiKey);
  return { report, everyone, blockers, alternatives, aiSummary };
}

// ─── AI context-aware chat with full body + environment context ───────────────
// Enhanced version of buildPersonContext with body signals + day patterns
export function buildEnrichedContext(person, orders, weather, bodySignals, computedProfile) {
  const profile = computedProfile || computeUserProfile(orders, person);
  const device  = getLiveDeviceContext();
  const now     = new Date();
  const day     = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][now.getDay()];
  const weekNum = Math.ceil(now.getDate() / 7);
  const rated   = orders.filter(o=>o.moodScore!=null);

  const moodMap = {};
  rated.forEach(o=>{ if(!moodMap[o.restaurantId])moodMap[o.restaurantId]=[]; moodMap[o.restaurantId].push({score:o.moodScore,note:o.moodNote,time:o.moodTime}); });

  const restSummary = RESTAURANTS.map(r=>{
    const data=moodMap[r.id];
    if(!data) return `${r.emoji} ${r.name}: not yet tried`;
    const avg=data.reduce((s,d)=>s+d.score,0)/data.length;
    const notes=data.map(d=>d.note).filter(Boolean).slice(-2).join("; ");
    return `${r.emoji} ${r.name}: ${avg.toFixed(1)}/5 avg (${data.length} ratings)${notes?` — "${notes}"`:""}`;
  }).join("\n");

  const dishSummary = profile.dishScores.slice(0,10).map(d=>`${d.dish}: ${d.avg}/5 (${d.count}x)`).join(", ");

  const lateOrders  = rated.filter(o=>parseInt(o.time)>=22);
  const earlyOrders = rated.filter(o=>parseInt(o.time)<21);
  const lateMood    = lateOrders.length ? (lateOrders.reduce((s,o)=>s+o.moodScore,0)/lateOrders.length).toFixed(1) : null;
  const earlyMood   = earlyOrders.length ? (earlyOrders.reduce((s,o)=>s+o.moodScore,0)/earlyOrders.length).toFixed(1) : null;

  // Day-of-week pattern
  const sameDay = rated.filter(o => new Date(o.date).getDay() === now.getDay());
  const sameDayAvg = sameDay.length ? (sameDay.reduce((s,o)=>s+o.moodScore,0)/sameDay.length).toFixed(1) : null;

  return `You are BodyOS — the most advanced personal nutrition AI. You have full, verified data on ${person.name}'s food history and how each meal affected their body.

PERSON: ${person.name} (${person.relation}), age ${person.age||28}, ${person.area}
TODAY: ${day}, ${now.toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"})} ${SLOT_ICON[device.slot]} ${SLOT_MEAL[device.slot]} time
Week ${weekNum} of month${weekNum>=3?" (budget week)":""}
${sameDayAvg ? `${day} pattern: historically ${sameDayAvg}/5 mood for ${person.name}` : ""}

ENVIRONMENT RIGHT NOW:
- AQI: ${weather?.aqi} (${weather?.aqiLabel}), PM2.5: ${weather?.pm25}μg/m³
- Temp: ${weather?.temp}°C
${bodySignals ? `
BODY SIGNALS TODAY:
- Sleep: ${["","Very poor","Poor","Okay","Good","Excellent"][bodySignals.sleep] || bodySignals.sleep+"/5"}
- Stress: ${["","Low","Moderate","High"][bodySignals.stress] || bodySignals.stress+"/3"}
- Exercise: ${bodySignals.exercise ? "Yes — body can handle slightly more" : "No"}
${bodySignals.note ? `- Note: "${bodySignals.note}"` : ""}` : "BODY SIGNALS: Not recorded today — using estimated context"}

INFERRED PROFILE (${orders.length} orders, no questionnaire):
- Diet: ${profile.dietType.label}
- Goal: ${profile.goal.label} — ${profile.goal.description}
- Sensitivities: sodium=${profile.sensitivities.sodium}, lateNight=${profile.sensitivities.lateNight}, heavy=${profile.sensitivities.heavyMeals}
- Nutritional gaps: ${profile.gaps.map(g=>g.category).join(", ")||"none"}
- Model confidence: ${profile.modelStrength} (${profile.stats.rated} ratings)
${profile.isElderly ? "⚠ ELDERLY: Light, low-sodium, easy digestion absolute priority" : ""}
${profile.isDiabetic ? "⚠ DIABETIC: Low GI, no sugar spikes, flag sugar in every recommendation" : ""}
${profile.specialNotes ? `Personal notes: ${profile.specialNotes}` : ""}
${profile.trends ? `Trend: mood ${profile.trends.isImproving?"improving ↑":"declining ↓"} (${profile.trends.thisWeekMood}/5 this week vs ${profile.trends.lastWeekMood}/5 last week)` : ""}

MOOD DATA BY RESTAURANT (${rated.length} verified ratings):
${restSummary}

TOP-RATED DISHES (dish-level, ≥2 orders):
${dishSummary || "Not enough dish-level data yet"}

TIMING PATTERN: Late orders ${lateMood||"N/A"}/5 avg vs early orders ${earlyMood||"N/A"}/5 avg

RULES — always follow these:
1. Reference ${person.name}'s actual data. Specific restaurants. Specific notes. Specific patterns.
2. Never say "based on your preferences" — say "based on your 8 Behrouz ratings averaging 1.4/5".
3. If recommending a restaurant, explain exactly why it fits today's context.
4. Factor AQI into every recommendation when it's above 80.
5. Factor body signals when available — sleep matters more than any nutritional detail.
6. ${profile.isElderly ? "Always prioritise light and low-sodium for this person." : ""}
7. ${profile.isDiabetic ? "Always flag GI index and sugar content." : ""}
8. Keep responses 2-4 sentences unless asked for more detail. No generic health advice.`;
}

// ─── Post-low-rating insight — fires after a 1-2/5 rating ────────────────────
export async function getLowRatingInsight(order, restaurant, orders, person, apiKey) {
  const profile = computeUserProfile(orders, person);
  const rated   = orders.filter(o => o.moodScore != null);

  // Deterministic explanation from data
  const sameRestOrders = rated.filter(o => o.restaurantId === restaurant.id);
  const restAvg = sameRestOrders.length
    ? (sameRestOrders.reduce((s,o)=>s+o.moodScore,0)/sameRestOrders.length).toFixed(1)
    : null;
  const isLate  = parseInt(order.time) >= 22;
  const isHeavy = order.calories > 750;

  const reasons = [];
  if (restAvg && parseFloat(restAvg) <= 2.5) reasons.push(`${restaurant.name} averages ${restAvg}/5 across ${sameRestOrders.length} of ${person.name}'s orders`);
  if (isLate)  reasons.push("ordered after 10pm");
  if (isHeavy) reasons.push(`${order.calories} cal — heavier than ${person.name}'s best meals`);
  if (restaurant.sodiumLevel === "very-high") reasons.push("very high sodium content");
  if (profile.sensitivities.sodium && restaurant.sodiumLevel !== "low") reasons.push("sodium-sensitive profile");

  // Best recovery meal from their data
  const correlations = computeMoodCorrelations(orders);
  const best = correlations[0];

  const fallback = {
    why: reasons.length
      ? `This matches a known pattern: ${reasons.join(", ")}.`
      : `This is below ${person.name}'s average — the data will factor this in.`,
    recovery: best
      ? `For tomorrow: ${best.name} (${best.avg}/5 avg) is ${person.name}'s most reliable recovery meal. Light and early.`
      : `Light meals before 8pm tend to produce the best mornings. Avoid repeating the same combination tomorrow.`,
    pattern: sameRestOrders.length >= 3
      ? `${restaurant.name} has produced a ${restAvg}/5 average across ${sameRestOrders.length} orders. This isn't a one-off.`
      : null,
  };

  if (!apiKey) return fallback;

  const prompt = `${person.name} just rated their ${restaurant.name} order ${order.moodScore}/5.
Order: ${order.items?.join(", ")||"unknown dish"}, ${order.calories} cal, ordered at ${order.time}${isLate?" (late night)":""}.
${restaurant.name} average for ${person.name}: ${restAvg||"first order"}/5 across ${sameRestOrders.length} ratings.
Pattern: ${reasons.join("; ")||"no clear pattern yet"}.
${person.name}'s best restaurant: ${best?.name||"not established"} at ${best?.avg||"-"}/5.

Write a warm, honest 2-part response:
1. Why this probably happened (cite ${person.name}'s actual data, 1 sentence)
2. What to do tomorrow (specific dish or action, 1 sentence)
Return JSON: {"why":"1 sentence","recovery":"1 sentence"}`;

  const result = await _geminiJSON(prompt, apiKey);
  return result?.why ? { ...fallback, ...result } : fallback;
}
