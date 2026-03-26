/**
 * inferProfile.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Infers everything about a person from their order + mood data.
 * The more ratings they give, the sharper every insight gets.
 * Works for any profile — Rahul, Priya, Mom — anyone.
 */

import { RESTAURANTS } from "../data/dummyData.js";

// ─── Diet inference ───────────────────────────────────────────────────────────
export function inferDietType(orders, profile) {
  // Hard override from profile hint
  if (profile?.dietHint) {
    const map = {
      vegan:        { type:"vegan",       label:"Vegan",       emoji:"🌱" },
      vegetarian:   { type:"vegetarian",  label:"Vegetarian",  emoji:"🥗" },
      "non-veg":    { type:"non-veg",     label:"Non-veg",     emoji:"🍗" },
      "non-vegetarian": { type:"non-veg", label:"Non-veg",     emoji:"🍗" },
    };
    if (map[profile.dietHint]) return map[profile.dietHint];
  }

  const recent = orders.slice(0, 30);
  const meatKw = ["chicken","mutton","fish","egg","prawn","lamb","beef","biryani","kebab","seekh","ramen","pork"];
  const dairyKw= ["paneer","butter","cheese","curd","lassi","naan","raita","cream","ghee","milk"];
  const hasMeat = recent.some(o => o.items.some(i => meatKw.some(m => i.toLowerCase().includes(m))));
  const hasDairy= recent.some(o => o.items.some(i => dairyKw.some(d => i.toLowerCase().includes(d))));

  if (!hasMeat && !hasDairy) return { type:"vegan",      label:"Vegan",      emoji:"🌱" };
  if (!hasMeat)              return { type:"vegetarian", label:"Vegetarian", emoji:"🥗" };
  return                            { type:"non-veg",    label:"Non-veg",    emoji:"🍗" };
}

// ─── Sensitivity detection — sharpens with every rating ──────────────────────
export function inferSensitivities(orders, profile) {
  const rated = orders.filter(o => o.moodScore != null);
  const sens  = { sodium:false, lateNight:false, heavyMeals:false, spice:false, dairy:false };

  if (rated.length < 3) return sens; // need data

  // Sodium sensitivity
  const highSodOrders = rated.filter(o => {
    const r = RESTAURANTS.find(x => x.id === o.restaurantId);
    return r?.sodiumLevel === "very-high" || r?.sodiumLevel === "high";
  });
  const lowSodOrders = rated.filter(o => {
    const r = RESTAURANTS.find(x => x.id === o.restaurantId);
    return r?.sodiumLevel === "low";
  });
  const highSodAvg = highSodOrders.length ? highSodOrders.reduce((s,o)=>s+o.moodScore,0)/highSodOrders.length : 3;
  const lowSodAvg  = lowSodOrders.length  ? lowSodOrders.reduce((s,o)=>s+o.moodScore,0)/lowSodOrders.length  : 3;
  if (highSodAvg < 2.8 && lowSodAvg > 3.6) sens.sodium = true;
  // Also detect from notes
  const sodiumWords = ["bloat","puffy","thirst","swel","heavy next day","water weight"];
  if (rated.some(o => o.moodNote && sodiumWords.some(w => o.moodNote.toLowerCase().includes(w)) && o.moodScore <= 2))
    sens.sodium = true;

  // Late-night sensitivity
  const lateRated  = rated.filter(o => parseInt(o.time) >= 21);
  const earlyRated = rated.filter(o => parseInt(o.time) < 21);
  if (lateRated.length >= 2 && earlyRated.length >= 2) {
    const lateMood  = lateRated.reduce((s,o)=>s+o.moodScore,0)/lateRated.length;
    const earlyMood = earlyRated.reduce((s,o)=>s+o.moodScore,0)/earlyRated.length;
    if (earlyMood - lateMood >= 1.0) sens.lateNight = true;
  }

  // Heavy meal sensitivity
  const heavyRated = rated.filter(o => o.calories > 800);
  const lightRated = rated.filter(o => o.calories < 500);
  if (heavyRated.length >= 2 && lightRated.length >= 2) {
    const heavyMood = heavyRated.reduce((s,o)=>s+o.moodScore,0)/heavyRated.length;
    const lightMood = lightRated.reduce((s,o)=>s+o.moodScore,0)/lightRated.length;
    if (lightMood - heavyMood >= 0.9) sens.heavyMeals = true;
  }

  // Profile-level notes override
  if (profile?.notes) {
    const n = profile.notes.toLowerCase();
    if (n.includes("lactose") || n.includes("dairy")) sens.dairy = true;
    if (n.includes("spice") || n.includes("spicy"))   sens.spice = true;
  }

  // Age-based defaults
  if (profile?.age >= 50) {
    sens.sodium = sens.sodium || true;   // sodium more impactful with age
    sens.heavyMeals = sens.heavyMeals || true;
  }

  return sens;
}

// ─── Goal inference ───────────────────────────────────────────────────────────
export function inferGoal(orders, sensitivities, profile) {
  if (profile?.goalHint) {
    const map = {
      energy: { id:"energy", label:"More energy",   emoji:"⚡", description:"Sharp, focused energy through the day." },
      sleep:  { id:"sleep",  label:"Better sleep",  emoji:"🌙", description:"Late or heavy meals consistently affect rest." },
      budget: { id:"budget", label:"Smart spending", emoji:"💰", description:"Best nutrition per rupee." },
      health: { id:"health", label:"Lighter eating", emoji:"🥗", description:"Lower calories, lower sodium." },
    };
    if (map[profile.goalHint]) return { ...map[profile.goalHint], signals:{}, secondGoal:"health" };
  }

  // Age-informed defaults
  if (profile?.age >= 50) {
    return { id:"health", label:"Heart health", emoji:"❤️", description:"Low sodium, anti-inflammatory, light meals — important at this age.", signals:{}, secondGoal:"sleep" };
  }
  if (profile?.notes?.toLowerCase().includes("diabet")) {
    return { id:"health", label:"Blood sugar control", emoji:"🩺", description:"Low GI, high fibre, avoid sugar spikes.", signals:{}, secondGoal:"energy" };
  }

  const rated     = orders.filter(o => o.moodScore != null);
  const moodNotes = rated.map(o => o.moodNote || "").join(" ").toLowerCase();

  const energyWords  = ["focus","sharp","energy","productiv","alert","clear","great morning","nailed"];
  const energySignal = energyWords.filter(w => moodNotes.includes(w)).length;
  const sleepSignal  = sensitivities.lateNight ? 2 : 0;

  const byWeek = {1:[],2:[],3:[],4:[]};
  orders.forEach(o => { if (byWeek[o.weekOfMonth]) byWeek[o.weekOfMonth].push(o.amount); });
  const w1avg = byWeek[1].length ? byWeek[1].reduce((a,b)=>a+b,0)/byWeek[1].length : 0;
  const w3avg = byWeek[3].length ? byWeek[3].reduce((a,b)=>a+b,0)/byWeek[3].length : 0;
  const budgetSignal = w1avg > 0 && w3avg > 0 && (w3avg/w1avg) < 0.65 ? 3 : 0;

  const half       = Math.floor(orders.length / 2);
  const firstHalf  = half > 0 ? orders.slice(half) : [];
  const secondHalf = half > 0 ? orders.slice(0, half) : [];
  const earlyAvg   = firstHalf.length  ? firstHalf.reduce((s,o)=>s+(o.calories||500),0)/firstHalf.length   : 0;
  const recentAvg  = secondHalf.length ? secondHalf.reduce((s,o)=>s+(o.calories||500),0)/secondHalf.length : 0;
  const healthSignal = earlyAvg > 0 && recentAvg > 0 && recentAvg < earlyAvg - 80 ? 2 : 0;

  const signals = { energy:energySignal, sleep:sleepSignal, budget:budgetSignal, health:healthSignal };
  const sorted  = Object.entries(signals).sort((a,b) => b[1]-a[1]);
  const topGoal = sorted[0][0];

  const GOALS = {
    energy: { id:"energy", label:"More energy",   emoji:"⚡", description:"Your notes show food directly affects your focus and alertness." },
    sleep:  { id:"sleep",  label:"Better sleep",  emoji:"🌙", description:"Late or heavy meals consistently affect your next day." },
    budget: { id:"budget", label:"Smart spending", emoji:"💰", description:"Weeks 3-4 show a clear spend drop — best nutrition per rupee matters." },
    health: { id:"health", label:"Lighter eating", emoji:"🥗", description:"You've been trending lighter — your body responds positively." },
  };

  return { ...GOALS[topGoal], signals, secondGoal: sorted[1][0] };
}

// ─── Nutritional gap detection ────────────────────────────────────────────────
export function detectNutritionalGaps(orders) {
  const recent14 = orders.slice(0, 14);
  const allTags  = recent14.flatMap(o => {
    const r = RESTAURANTS.find(x => x.id === o.restaurantId);
    return r?.tags || [];
  });
  const allVitamins = recent14.flatMap(o => {
    const r = RESTAURANTS.find(x => x.id === o.restaurantId);
    return r?.vitamins || [];
  });

  const gaps = [];

  if (!allTags.includes("probiotic") && !allTags.includes("fermented")) {
    gaps.push({
      id:"probiotic", severity:"moderate",
      category:"Probiotics / Fermented food",
      why:"Zero fermented or probiotic food in your last 14 orders affects gut health, immunity, and sustained energy.",
      dishSuggestions:[
        { restaurantId:"r6", dish:"Miso Ramen (Chicken)", reason:"Miso is a probiotic — gut health + your data shows 4.2/5 mornings after The Good Bowl" },
        { restaurantId:"r6", dish:"Kimchi Fried Rice", reason:"Fermented kimchi — best probiotic source available on Zomato right now" },
      ],
    });
  }

  if (!allVitamins.includes("C") && recent14.length >= 7) {
    gaps.push({
      id:"vitamin_c", severity:"high",
      category:"Vitamin C",
      why:"No Vitamin C-rich food in your last 14 orders. Immune function and iron absorption both depend on it.",
      dishSuggestions:[
        { restaurantId:"r3", dish:"Amla Berry Smoothie Bowl", reason:"600mg natural Vitamin C — 7× more than an orange" },
        { restaurantId:"r8", dish:"Drumstick Sambar Rice", reason:"Drumstick is one of the highest Vitamin C vegetables" },
      ],
    });
  }

  if (!allTags.some(t => t.includes("fiber") || t === "high-fiber")) {
    gaps.push({
      id:"fiber", severity:"moderate",
      category:"Dietary fibre",
      why:"Low fibre across your recent orders. Affects gut health, fullness, and blood sugar stability.",
      dishSuggestions:[
        { restaurantId:"r1", dish:"Sprout Chaat Bowl", reason:"10g fibre — 35% of your daily need in one dish" },
        { restaurantId:"r8", dish:"Ragi Roti Thali (4 pcs)", reason:"Ragi is one of the highest-fibre grains available through delivery" },
      ],
    });
  }

  const recentHighSodium = recent14.filter(o => {
    const r = RESTAURANTS.find(x => x.id === o.restaurantId);
    return r?.sodiumLevel === "very-high" || r?.sodiumLevel === "high";
  });
  if (!allTags.includes("anti-inflammatory") && recentHighSodium.length >= 5) {
    gaps.push({
      id:"antiinflam", severity:"high",
      category:"Anti-inflammatory food",
      why:`${recentHighSodium.length} high-sodium orders with zero anti-inflammatory balance. Chronic low-grade inflammation builds silently.`,
      dishSuggestions:[
        { restaurantId:"r1", dish:"Moringa Dal Soup", reason:"Moringa — one of the most potent anti-inflammatory ingredients available" },
        { restaurantId:"r3", dish:"Turmeric Coconut Soup", reason:"Curcumin in turmeric is clinically proven anti-inflammatory" },
      ],
    });
  }

  // Protein gap: mostly light/vegetarian orders, low protein across the board
  const avgProtein = recent14.flatMap(o => {
    const r = RESTAURANTS.find(x => x.id === o.restaurantId);
    return r ? r.dishes.map(d => d.protein || 0) : [];
  }).reduce((s,v,_,a) => s + v/a.length, 0);
  if (avgProtein < 12 && recent14.length >= 7) {
    gaps.push({
      id:"protein", severity:"moderate",
      category:"Protein",
      why:"Average protein in your recent orders is below 12g per meal. Low protein leads to slower recovery, more hunger, and afternoon energy crashes.",
      dishSuggestions:[
        { restaurantId:"r1", dish:"Sprout Chaat Bowl", reason:"14g protein, plant-based, high-fibre — complete amino profile for vegetarians" },
        { restaurantId:"r6", dish:"Miso Ramen (Chicken)", reason:"28g protein, gut-health benefit from miso" },
      ],
    });
  }

  return gaps;
}

// ─── Dish-level mood tracking ─────────────────────────────────────────────────
export function computeDishLevelScores(orders) {
  const dishMap = {};
  orders.filter(o => o.moodScore != null).forEach(o => {
    o.items.forEach(item => {
      const key = `${o.restaurantId}::${item}`;
      if (!dishMap[key]) dishMap[key] = { restaurantId:o.restaurantId, dish:item, scores:[], notes:[], times:[] };
      dishMap[key].scores.push(o.moodScore);
      if (o.moodNote) dishMap[key].notes.push(o.moodNote);
      if (o.moodTime) dishMap[key].times.push(o.moodTime);
    });
  });
  return Object.values(dishMap)
    .filter(d => d.scores.length >= 2)
    .map(d => {
      const avg = d.scores.reduce((a,b)=>a+b,0)/d.scores.length;
      return {
        ...d,
        avg:   Math.round(avg * 10) / 10,
        count: d.scores.length,
        label: avg >= 4.2 ? "Your best dish" : avg <= 2.4 ? "Consistently rough" : "Mixed results",
      };
    })
    .sort((a,b) => b.avg - a.avg);
}

// ─── Restaurant-level mood correlations ──────────────────────────────────────
export function computeMoodCorrelations(orders) {
  const byRest = {};
  orders.filter(o => o.moodScore != null).forEach(o => {
    if (!byRest[o.restaurantId]) byRest[o.restaurantId] = { scores:[], notes:[], times:[] };
    byRest[o.restaurantId].scores.push(o.moodScore);
    if (o.moodNote) byRest[o.restaurantId].notes.push(o.moodNote);
    if (o.moodTime) byRest[o.restaurantId].times.push(o.moodTime);
  });
  return Object.entries(byRest).map(([rid, data]) => {
    const avg = data.scores.reduce((a,b)=>a+b,0)/data.scores.length;
    const r   = RESTAURANTS.find(x => x.id === rid);
    const tc  = { morning:0, afternoon:0, evening:0 };
    data.times.forEach(t => { if (tc[t] !== undefined) tc[t]++; });
    const dt  = Object.entries(tc).sort((a,b)=>b[1]-a[1])[0][0];
    return {
      restaurantId:rid, name:r?.name||rid, emoji:r?.emoji||"🍽",
      avg: Math.round(avg*10)/10, count: data.scores.length,
      notes: data.notes.slice(-3).join("; "),
      dominantTime: dt,
      label: avg>=4.2 ? "Great energy after this" : avg<=2.4 ? "Consistently low energy" : "Mixed energy",
      labelColor: avg>=4.2 ? "#22C55E" : avg<=2.4 ? "#EF4444" : "#F59E0B",
    };
  }).sort((a,b) => b.avg - a.avg);
}

// ─── Trend analysis — week-over-week changes ──────────────────────────────────
export function computeTrends(orders) {
  if (orders.length < 14) return null;

  const now   = new Date();
  const week1 = orders.filter(o => {
    const d = new Date(o.date);
    return (now - d) <= 7 * 86400000;
  });
  const week2 = orders.filter(o => {
    const d = new Date(o.date);
    const ago = now - d;
    return ago > 7 * 86400000 && ago <= 14 * 86400000;
  });

  if (!week1.length || !week2.length) return null;

  const avgCal1  = week1.reduce((s,o)=>s+o.calories,0)/week1.length;
  const avgCal2  = week2.reduce((s,o)=>s+o.calories,0)/week2.length;
  const avgSpend1= week1.reduce((s,o)=>s+o.amount,0)/week1.length;
  const avgSpend2= week2.reduce((s,o)=>s+o.amount,0)/week2.length;

  const rated1  = week1.filter(o=>o.moodScore!=null);
  const rated2  = week2.filter(o=>o.moodScore!=null);
  const mood1   = rated1.length ? rated1.reduce((s,o)=>s+o.moodScore,0)/rated1.length : null;
  const mood2   = rated2.length ? rated2.reduce((s,o)=>s+o.moodScore,0)/rated2.length : null;

  // Additional trend signals
  const lateNight1 = week1.filter(o => parseInt(o.time) >= 22).length;
  const lateNight2 = week2.filter(o => parseInt(o.time) >= 22).length;
  const highSod1   = week1.filter(o=>{const r=RESTAURANTS.find(x=>x.id===o.restaurantId);return r?.sodiumLevel==="very-high"||r?.sodiumLevel==="high";}).length;
  const highSod2   = week2.filter(o=>{const r=RESTAURANTS.find(x=>x.id===o.restaurantId);return r?.sodiumLevel==="very-high"||r?.sodiumLevel==="high";}).length;

  // Best and worst this week
  const bestThisWeek  = [...rated1].sort((a,b)=>b.moodScore-a.moodScore)[0]?.restaurantId;
  const worstThisWeek = [...rated1].sort((a,b)=>a.moodScore-b.moodScore)[0]?.restaurantId;

  return {
    calorieTrend:   Math.round(avgCal1 - avgCal2),
    spendTrend:     Math.round(avgSpend1 - avgSpend2),
    moodTrend:      mood1 && mood2 ? Math.round((mood1-mood2)*10)/10 : null,
    thisWeekMood:   mood1 ? Math.round(mood1*10)/10 : null,
    lastWeekMood:   mood2 ? Math.round(mood2*10)/10 : null,
    isImproving:    mood1 && mood2 && mood1 > mood2,
    highSodiumPct:  week1.length ? Math.round(highSod1 / week1.length * 100) : 0,
    lateNightCount: lateNight1,
    lateNightTrend: lateNight1 - lateNight2,   // + = more late-night this week
    sodiumTrend:    highSod1 - highSod2,         // + = more high-sodium this week
    bestThisWeek,
    worstThisWeek,
    thisWeekOrders: week1.length,
    ratingCoverage: week1.length > 0 ? Math.round(rated1.length / week1.length * 100) : 0,
  };
}

// ─── Full profile ─────────────────────────────────────────────────────────────
export function computeUserProfile(orders, profile = null) {
  const dietType      = inferDietType(orders, profile);
  const sensitivities = inferSensitivities(orders, profile);
  const goal          = inferGoal(orders, sensitivities, profile);
  const gaps          = detectNutritionalGaps(orders);
  const dishScores    = computeDishLevelScores(orders);
  const correlations  = computeMoodCorrelations(orders);
  const trends        = computeTrends(orders);

  const highSodiumCount = orders.filter(o=>{const r=RESTAURANTS.find(x=>x.id===o.restaurantId);return r?.sodiumLevel==="very-high";}).length;
  const lateNightCount  = orders.filter(o=>parseInt(o.time)>=22).length;
  const uniqueRests     = new Set(orders.map(o=>o.restaurantId)).size;
  const rated           = orders.filter(o=>o.moodScore!=null).length;
  const modelStrength   = rated >= 20 ? "strong" : rated >= 10 ? "building" : rated >= 3 ? "early" : "no-data";

  const persona = uniqueRests <= 3 && orders.length >= 15
    ? { label:"Creature of habit", desc:"Nutritional variety is low — same restaurants, same gaps repeating." }
    : uniqueRests >= 6
    ? { label:"Food explorer", desc:"Good variety, but consistency in good choices is harder to track." }
    : { label:"Balanced orderer", desc:"Core rotation with occasional exploration." };

  return {
    dietType, sensitivities, goal, gaps, dishScores, correlations, trends, persona,
    modelStrength,
    stats: {
      highSodiumPct: Math.round((highSodiumCount / Math.max(orders.length, 1)) * 100),
      lateNightPct:  Math.round((lateNightCount  / Math.max(orders.length, 1)) * 100),
      uniqueRests, totalOrders: orders.length, rated,
    },
    // Age-specific flags
    isElderly:   (profile?.age || 28) >= 55,
    isDiabetic:  profile?.notes?.toLowerCase().includes("diabet") || false,
    specialNotes: profile?.notes || null,
  };
}

// ─── Pre-order mood prediction ────────────────────────────────────────────────
// Given a dish + context, predict the mood score tomorrow morning
export function buildPreOrderPrediction(orders, dish, restaurant, bodySignals) {
  const rated = orders.filter(o => o.moodScore != null);
  if (rated.length < 5) return null;

  const hour    = new Date().getHours();
  const isLate  = hour >= 21;
  const isHeavy = dish.cal > 750;
  const isHighSod = dish.sodium > 1200;

  // Find all similar past situations
  const similar = rated.filter(o => {
    const r      = RESTAURANTS.find(x => x.id === o.restaurantId);
    const wasLate = parseInt(o.time) >= 21;
    const wasHeavy = o.calories > 700;
    const wasHighSod = r?.sodiumLevel === "very-high" || r?.sodiumLevel === "high";
    // Match on same restaurant, or same pattern (late+heavy, etc.)
    const sameRest  = o.restaurantId === restaurant.id;
    const samePattern = (wasLate === isLate) && (wasHeavy === isHeavy);
    return sameRest || samePattern;
  });

  const sameRestOrders = rated.filter(o => o.restaurantId === restaurant.id);
  const patternOrders  = rated.filter(o => {
    const r = RESTAURANTS.find(x => x.id === o.restaurantId);
    const wasLate = parseInt(o.time) >= 21;
    const wasHighSod = r?.sodiumLevel === "very-high" || r?.sodiumLevel === "high";
    return wasLate === isLate && wasHighSod === isHighSod;
  });

  // Predicted score: weighted blend
  let predicted = 3.0;
  let confidence = 40;
  let basis = "general patterns";

  if (sameRestOrders.length >= 3) {
    const restAvg = sameRestOrders.reduce((s,o)=>s+o.moodScore,0)/sameRestOrders.length;
    predicted = restAvg;
    confidence = Math.min(95, 50 + sameRestOrders.length * 5);
    basis = `your ${sameRestOrders.length} previous orders from ${restaurant.name}`;
  } else if (patternOrders.length >= 3) {
    const patAvg = patternOrders.reduce((s,o)=>s+o.moodScore,0)/patternOrders.length;
    predicted = (predicted + patAvg) / 2;
    confidence = Math.min(85, 40 + patternOrders.length * 4);
    basis = `${patternOrders.length} similar ${isLate?"late-night":""} ${isHighSod?"high-sodium":""} situations`;
  }

  // Body signal adjustments
  if (bodySignals) {
    if (bodySignals.sleep <= 2 && isHeavy) { predicted -= 0.4; }
    if (bodySignals.stress >= 3)           { predicted -= 0.2; }
    if (bodySignals.exercise)              { predicted += 0.3; }
  }
  predicted = Math.max(1, Math.min(5, Math.round(predicted * 10) / 10));

  // Find best notes from similar orders
  const relevantNotes = sameRestOrders
    .map(o => o.moodNote).filter(Boolean).slice(-2);

  return {
    predicted,
    confidence,
    basis,
    isRisk:    predicted <= 2.4,
    isGood:    predicted >= 4.0,
    notes:     relevantNotes,
    sampleSize: sameRestOrders.length || patternOrders.length,
    label:     predicted >= 4.2 ? "Great morning predicted" :
               predicted >= 3.5 ? "Good morning predicted" :
               predicted >= 2.5 ? "Average morning predicted" :
               "Rough morning predicted",
    emoji:     predicted >= 4.2 ? "🌟" : predicted >= 3.5 ? "✓" :
               predicted >= 2.5 ? "~" : "⚠",
  };
}

// ─── Week-ahead prediction (deterministic, no AI needed for base) ─────────────
export function predictWeekPatterns(orders, profile) {
  const rated = orders.filter(o => o.moodScore != null);
  if (rated.length < 10) return null;

  const now     = new Date();
  const dayOfWk = now.getDay(); // 0=Sun
  const weekNum  = Math.ceil(now.getDate() / 7);

  // Day-of-week mood averages
  const byDay = {};
  rated.forEach(o => {
    const d = new Date(o.date).getDay();
    if (!byDay[d]) byDay[d] = [];
    byDay[d].push(o.moodScore);
  });
  const dayAvgs = Object.fromEntries(
    Object.entries(byDay).map(([d, scores]) => [d, scores.reduce((a,b)=>a+b,0)/scores.length])
  );

  const DAYS = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  const nextWeek = [];
  for (let i = 1; i <= 7; i++) {
    const d = (dayOfWk + i) % 7;
    const avg = dayAvgs[d];
    nextWeek.push({
      day:      DAYS[d],
      dayNum:   d,
      moodAvg:  avg ? Math.round(avg * 10) / 10 : null,
      risk:     avg && avg < 2.8 ? "high" : avg && avg < 3.5 ? "medium" : "low",
      advice:   avg && avg < 2.8
        ? `${DAYS[d]}s are your hardest days — historically ${avg.toFixed(1)}/5 mood. Choose lighter, earlier meals.`
        : avg && avg >= 4.0
        ? `${DAYS[d]}s are usually strong for you (${avg.toFixed(1)}/5). Good day to try something new.`
        : null,
    });
  }

  // Salary week context
  const isBudgetWeek = weekNum >= 3;
  const overallTrend = profile.trends?.isImproving ? "improving" : profile.trends?.moodTrend ? "declining" : "stable";

  // What the week looks like
  const riskDays    = nextWeek.filter(d => d.risk === "high");
  const strongDays  = nextWeek.filter(d => d.risk === "low" && d.moodAvg >= 4.0);

  return {
    nextWeek,
    riskDays,
    strongDays,
    isBudgetWeek,
    overallTrend,
    weekNum,
    summary: riskDays.length >= 2
      ? `${riskDays.map(d=>d.day).join(" and ")} historically your toughest. Plan lighter, earlier meals.`
      : strongDays.length >= 3
      ? `${strongDays.slice(0,3).map(d=>d.day).join(", ")} look strong based on your data.`
      : "Consistent week ahead. Focus on dinner timing — it's your biggest lever.",
  };
}

// ─── Body signals × mood correlation analysis ─────────────────────────────────
// Cross-references sleep/stress/exercise data with food mood scores to surface
// what nobody else can: "your food affects you differently based on how you slept"
export function computeBodyFoodCorrelations(orders, signalsHistory) {
  if (!signalsHistory?.length || !orders?.length) return null;

  const rated = orders.filter(o => o.moodScore != null);
  if (rated.length < 5) return null;

  // Build date-keyed maps
  const signalsByDate = {};
  signalsHistory.forEach(s => { signalsByDate[s.date] = s; });

  // Match orders to the signal recorded on the same day (or day before for late-night)
  const matched = rated
    .map(o => {
      const orderDate = o.date;
      const prevDate  = new Date(o.date); prevDate.setDate(prevDate.getDate() - 1);
      const prevKey   = prevDate.toISOString().split("T")[0];
      // Late night orders: check next morning's signal (that's when the effect is felt)
      const isLateNight = parseInt(o.time) >= 21;
      const signals = isLateNight
        ? signalsByDate[new Date(new Date(o.date).getTime()+86400000).toISOString().split("T")[0]]
        : signalsByDate[orderDate];
      return signals ? { ...o, signals } : null;
    })
    .filter(Boolean);

  if (matched.length < 3) return null;

  // Sleep correlation: compare mood scores on good sleep days vs bad sleep days
  const goodSleepOrders = matched.filter(o => o.signals.sleep >= 4);
  const poorSleepOrders = matched.filter(o => o.signals.sleep <= 2);
  const avgSleepGood  = goodSleepOrders.length  ? goodSleepOrders.reduce((s,o)=>s+o.moodScore,0)/goodSleepOrders.length  : null;
  const avgSleepPoor  = poorSleepOrders.length  ? poorSleepOrders.reduce((s,o)=>s+o.moodScore,0)/poorSleepOrders.length  : null;
  const sleepGap      = avgSleepGood && avgSleepPoor ? Math.round((avgSleepGood - avgSleepPoor)*10)/10 : null;

  // Stress correlation
  const lowStressOrders  = matched.filter(o => o.signals.stress === 1);
  const highStressOrders = matched.filter(o => o.signals.stress === 3);
  const avgStressLow  = lowStressOrders.length  ? lowStressOrders.reduce((s,o)=>s+o.moodScore,0)/lowStressOrders.length  : null;
  const avgStressHigh = highStressOrders.length ? highStressOrders.reduce((s,o)=>s+o.moodScore,0)/highStressOrders.length : null;
  const stressGap = avgStressLow && avgStressHigh ? Math.round((avgStressLow - avgStressHigh)*10)/10 : null;

  // Exercise correlation
  const exercisedOrders  = matched.filter(o => o.signals.exercise === true);
  const restDayOrders    = matched.filter(o => o.signals.exercise === false);
  const avgExercise  = exercisedOrders.length ? exercisedOrders.reduce((s,o)=>s+o.moodScore,0)/exercisedOrders.length : null;
  const avgRestDay   = restDayOrders.length   ? restDayOrders.reduce((s,o)=>s+o.moodScore,0)/restDayOrders.length    : null;
  const exerciseGap  = avgExercise && avgRestDay ? Math.round((avgExercise - avgRestDay)*10)/10 : null;

  // Which restaurants are most affected by sleep quality
  const restSleepImpact = {};
  matched.forEach(o => {
    if (!restSleepImpact[o.restaurantId]) restSleepImpact[o.restaurantId] = { good:[], poor:[] };
    if (o.signals.sleep >= 4) restSleepImpact[o.restaurantId].good.push(o.moodScore);
    if (o.signals.sleep <= 2) restSleepImpact[o.restaurantId].poor.push(o.moodScore);
  });

  const restVariance = Object.entries(restSleepImpact)
    .map(([id, data]) => {
      if (data.good.length < 2 || data.poor.length < 2) return null;
      const goodAvg = data.good.reduce((a,b)=>a+b,0)/data.good.length;
      const poorAvg = data.poor.reduce((a,b)=>a+b,0)/data.poor.length;
      return { restaurantId:id, goodSleepAvg:Math.round(goodAvg*10)/10, poorSleepAvg:Math.round(poorAvg*10)/10, gap:Math.round((goodAvg-poorAvg)*10)/10 };
    })
    .filter(Boolean)
    .sort((a,b) => Math.abs(b.gap) - Math.abs(a.gap));

  return {
    matchedCount: matched.length,
    sleepCorrelation:    sleepGap    !== null ? { gap:sleepGap,    goodAvg:Math.round((avgSleepGood||0)*10)/10,  poorAvg:Math.round((avgSleepPoor||0)*10)/10,  sampleGood:goodSleepOrders.length,  samplePoor:poorSleepOrders.length  } : null,
    stressCorrelation:   stressGap   !== null ? { gap:stressGap,   lowAvg:Math.round((avgStressLow||0)*10)/10,   highAvg:Math.round((avgStressHigh||0)*10)/10,  sampleLow:lowStressOrders.length,  sampleHigh:highStressOrders.length } : null,
    exerciseCorrelation: exerciseGap !== null ? { gap:exerciseGap, activeAvg:Math.round((avgExercise||0)*10)/10, restAvg:Math.round((avgRestDay||0)*10)/10,      sampleActive:exercisedOrders.length, sampleRest:restDayOrders.length   } : null,
    restVariance: restVariance.slice(0, 3),
    headline: sleepGap && Math.abs(sleepGap) >= 0.6
      ? `Sleep quality shifts food mood by ${Math.abs(sleepGap)} points`
      : stressGap && Math.abs(stressGap) >= 0.5
      ? `Stress levels affect food mood by ${Math.abs(stressGap)} points`
      : `${matched.length} meal-signal pairs analysed`,
  };
}
