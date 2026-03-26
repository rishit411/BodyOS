// ─── USER ─────────────────────────────────────────────────────────────────────
export const USER = {
  name: "Rahul Gupta",
  city: "Delhi",
  area: "Connaught Place",
  lat: 28.6139,
  lon: 77.2090,
  avatar: "RG",
  totalOrders: 213,
};

// ─── LIVE DEVICE CONTEXT (replaces Health Connect + Google Calendar) ──────────
// getLiveDeviceContext is now in utils/timeContext.js — re-exported here for compatibility
export { getLiveDeviceContext } from "../utils/timeContext.js";
// Legacy stub kept for any old import paths:
function _getLiveDeviceContext_REMOVED() {
  const day = new Date().getDay();
  const isWeekday = day >= 1 && day <= 5;
  const isTuWe = day === 2 || day === 3;
  return {
    steps:          isWeekday ? (isTuWe ? 2800 : 5200) : 8400,
    meetings:       isWeekday ? (isTuWe ? 6 : 3) : 0,
    lastMeetingEnd: isTuWe ? "20:30" : "17:00",
    sleepLastNight: isTuWe ? 5.5 : 7.2,
    isWorkFromHome: day === 1 || day === 5,
  };
}

// ─── RESTAURANTS with full dish nutrition ─────────────────────────────────────
export const RESTAURANTS = [
  {
    id: "r1", name: "Sattviko", area: "Connaught Place, Delhi",
    cuisine: "Sattvic · Healthy Indian", platforms: ["zomato","swiggy"],
    priceForTwo: 350, rating: 4.6, deliveryMins: 28, emoji: "🌿",
    tags: ["anti-inflammatory","vegan-friendly","high-fiber","immunity","low-sodium"],
    avgCalories: 390, sodiumLevel: "low", vitamins: ["C","D","B12","Iron"],
    healthBadge: "Immunity hero",
    dishes: [
      { name:"Quinoa Khichdi",        cal:310, sodium:340, protein:12, carbs:52, fat:6,  fiber:8,  sugar:4,  allergens:[],         tags:["vegan","gluten-free","low-gi"]         },
      { name:"Moringa Dal Soup",       cal:180, sodium:280, protein:9,  carbs:22, fat:4,  fiber:6,  sugar:3,  allergens:[],         tags:["immunity","anti-inflammatory","vegan"]  },
      { name:"Sprout Chaat Bowl",      cal:290, sodium:310, protein:14, carbs:44, fat:5,  fiber:10, sugar:6,  allergens:[],         tags:["high-protein","vegan","probiotic"]      },
      { name:"Ragi Dosa with Sambar",  cal:340, sodium:390, protein:11, carbs:58, fat:7,  fiber:7,  sugar:3,  allergens:["gluten"], tags:["calcium-rich","low-gi"]                },
      { name:"Amla Turmeric Latte",    cal:120, sodium:80,  protein:3,  carbs:18, fat:3,  fiber:1,  sugar:10, allergens:[],         tags:["immunity","anti-inflammatory","vitamin-c"]},
    ],
  },
  {
    id: "r2", name: "Behrouz Biryani", area: "Lajpat Nagar, Delhi",
    cuisine: "Mughlai · Biryani", platforms: ["zomato","swiggy"],
    priceForTwo: 600, rating: 4.4, deliveryMins: 35, emoji: "🫕",
    tags: ["high-protein","rich","comfort","high-sodium"],
    avgCalories: 960, sodiumLevel: "very-high", vitamins: ["B12"],
    healthBadge: "Indulgence",
    dishes: [
      { name:"Handi Chicken Biryani",  cal:920,  sodium:1840, protein:46, carbs:98,  fat:32, fiber:3,  sugar:5,  allergens:["gluten"], tags:["high-protein","high-sodium","heavy"] },
      { name:"Mutton Dum Biryani",     cal:1050, sodium:2100, protein:52, carbs:102, fat:40, fiber:3,  sugar:4,  allergens:["gluten"], tags:["very-heavy","very-high-sodium"]      },
      { name:"Seekh Kebab (6 pcs)",    cal:420,  sodium:980,  protein:38, carbs:12,  fat:24, fiber:1,  sugar:2,  allergens:[],         tags:["high-protein","moderate-calorie"]    },
      { name:"Shahi Paneer + Naan",    cal:780,  sodium:1420, protein:28, carbs:72,  fat:38, fiber:4,  sugar:8,  allergens:["dairy","gluten"], tags:["vegetarian","rich","heavy"] },
    ],
  },
  {
    id: "r3", name: "Nourish You", area: "Hauz Khas, Delhi",
    cuisine: "Health · Bowls", platforms: ["zomato"],
    priceForTwo: 480, rating: 4.5, deliveryMins: 32, emoji: "🥗",
    tags: ["low-sodium","high-electrolyte","immunity","anti-inflammatory"],
    avgCalories: 310, sodiumLevel: "low", vitamins: ["C","E","A","K"],
    healthBadge: "Best for mornings",
    dishes: [
      { name:"Immunity Warrior Bowl",     cal:290, sodium:180, protein:14, carbs:38, fat:8,  fiber:9,  sugar:8,  allergens:[],          tags:["immunity","vitamin-c","anti-inflammatory"] },
      { name:"Turmeric Coconut Soup",     cal:210, sodium:220, protein:6,  carbs:28, fat:9,  fiber:4,  sugar:6,  allergens:[],          tags:["anti-inflammatory","immunity","light"]      },
      { name:"Amla Berry Smoothie Bowl",  cal:320, sodium:90,  protein:8,  carbs:52, fat:6,  fiber:7,  sugar:22, allergens:[],          tags:["vitamin-c","antioxidant","energising"]      },
      { name:"Spirulina Power Salad",     cal:240, sodium:210, protein:16, carbs:22, fat:10, fiber:8,  sugar:5,  allergens:[],          tags:["high-protein","detox","anti-inflammatory"]  },
      { name:"Cold Pressed Amla Shot",    cal:45,  sodium:10,  protein:1,  carbs:10, fat:0,  fiber:2,  sugar:8,  allergens:[],          tags:["immunity","vitamin-c","quick-boost"]        },
    ],
  },
  {
    id: "r4", name: "Pind Balluchi", area: "Rajouri Garden, Delhi",
    cuisine: "North Indian · Punjabi", platforms: ["zomato","swiggy"],
    priceForTwo: 550, rating: 4.3, deliveryMins: 38, emoji: "🍛",
    tags: ["high-protein","comfort","rich"],
    avgCalories: 820, sodiumLevel: "high", vitamins: ["B12"],
    healthBadge: "Comfort pick",
    dishes: [
      { name:"Butter Chicken + 2 Naan",  cal:880, sodium:1620, protein:42, carbs:88,  fat:38, fiber:4,  sugar:12, allergens:["gluten","dairy"], tags:["high-protein","comfort","heavy"]     },
      { name:"Dal Makhani + Rice",        cal:680, sodium:1240, protein:22, carbs:96,  fat:24, fiber:8,  sugar:6,  allergens:["dairy"],          tags:["vegetarian","moderate-protein"]       },
      { name:"Paneer Lababdar",           cal:760, sodium:1380, protein:28, carbs:52,  fat:42, fiber:5,  sugar:8,  allergens:["dairy"],          tags:["vegetarian","high-fat","comfort"]     },
      { name:"Tandoori Roti + Dal Tadka", cal:420, sodium:680,  protein:16, carbs:68,  fat:10, fiber:10, sugar:4,  allergens:["gluten"],         tags:["lighter-option","high-fiber"]         },
    ],
  },
  {
    id: "r5", name: "Mainland China", area: "Saket, Delhi",
    cuisine: "Chinese · Asian", platforms: ["zomato","swiggy"],
    priceForTwo: 700, rating: 4.2, deliveryMins: 42, emoji: "🥡",
    tags: ["high-sodium","umami","comfort"],
    avgCalories: 720, sodiumLevel: "very-high", vitamins: [],
    healthBadge: "High sodium",
    dishes: [
      { name:"Hakka Noodles (Chicken)",   cal:620, sodium:1680, protein:22, carbs:84,  fat:18, fiber:3,  sugar:6,  allergens:["gluten","soy"], tags:["high-sodium","comfort"]           },
      { name:"Kung Pao Chicken + Rice",   cal:780, sodium:1920, protein:38, carbs:72,  fat:28, fiber:4,  sugar:8,  allergens:["soy"],          tags:["high-sodium","high-protein"]       },
      { name:"Veg Manchurian Gravy",      cal:440, sodium:1520, protein:12, carbs:58,  fat:16, fiber:4,  sugar:10, allergens:["gluten","soy"], tags:["vegetarian","high-sodium"]        },
      { name:"Steamed Dim Sum (6 pcs)",   cal:280, sodium:620,  protein:14, carbs:38,  fat:8,  fiber:3,  sugar:3,  allergens:["gluten"],       tags:["lighter-option","moderate-sodium"] },
    ],
  },
  {
    id: "r6", name: "The Good Bowl", area: "Nehru Place, Delhi",
    cuisine: "Asian Fusion · Healthy", platforms: ["zomato"],
    priceForTwo: 420, rating: 4.5, deliveryMins: 30, emoji: "🍜",
    tags: ["balanced","low-glycemic","probiotic","anti-inflammatory"],
    avgCalories: 440, sodiumLevel: "medium", vitamins: ["B","K","C"],
    healthBadge: "Gut friendly",
    dishes: [
      { name:"Miso Ramen (Chicken)",  cal:480, sodium:820,  protein:28, carbs:58, fat:14, fiber:6,  sugar:4, allergens:["gluten","soy"], tags:["probiotic","balanced","gut-health"]   },
      { name:"Kimchi Fried Rice",     cal:420, sodium:780,  protein:18, carbs:64, fat:12, fiber:5,  sugar:4, allergens:["soy"],          tags:["probiotic","fermented","gut-health"]  },
      { name:"Teriyaki Tofu Bowl",    cal:380, sodium:680,  protein:22, carbs:48, fat:10, fiber:7,  sugar:8, allergens:["soy"],          tags:["vegan","balanced","low-glycemic"]     },
      { name:"Edamame Miso Soup",     cal:120, sodium:480,  protein:8,  carbs:12, fat:3,  fiber:4,  sugar:2, allergens:["soy"],          tags:["light","probiotic","low-calorie"]     },
    ],
  },
  {
    id: "r7", name: "Fassos", area: "Dwarka, Delhi",
    cuisine: "Wraps · Fast Food", platforms: ["zomato","swiggy"],
    priceForTwo: 280, rating: 4.0, deliveryMins: 22, emoji: "🌯",
    tags: ["budget-friendly","quick","medium-calorie"],
    avgCalories: 520, sodiumLevel: "medium", vitamins: ["B12"],
    healthBadge: "Budget pick",
    dishes: [
      { name:"Chicken Frankie (2 pcs)",   cal:580, sodium:920, protein:32, carbs:68, fat:18, fiber:4,  sugar:4, allergens:["gluten"], tags:["budget","moderate-protein"]             },
      { name:"Paneer Tikka Wrap",          cal:490, sodium:840, protein:22, carbs:58, fat:20, fiber:3,  sugar:5, allergens:["gluten","dairy"], tags:["vegetarian","budget"]          },
      { name:"Egg & Cheese Kathi Roll",    cal:450, sodium:780, protein:24, carbs:52, fat:16, fiber:3,  sugar:4, allergens:["gluten","egg","dairy"], tags:["budget","moderate-calorie"] },
      { name:"Grilled Chicken Wrap",       cal:390, sodium:620, protein:34, carbs:42, fat:10, fiber:4,  sugar:3, allergens:["gluten"],  tags:["budget","high-protein","lighter-option"]},
    ],
  },
  {
    id: "r8", name: "Wholesome by Bharat", area: "Vasant Kunj, Delhi",
    cuisine: "Traditional · Millets", platforms: ["swiggy"],
    priceForTwo: 320, rating: 4.4, deliveryMins: 35, emoji: "🫙",
    tags: ["budget-friendly","high-fiber","seasonal","immunity","anti-inflammatory"],
    avgCalories: 420, sodiumLevel: "low", vitamins: ["C","Iron","Calcium","B"],
    healthBadge: "Best value nutrition",
    dishes: [
      { name:"Bajra Khichdi + Kadhi",     cal:390, sodium:420, protein:14, carbs:62, fat:9,  fiber:9,  sugar:4, allergens:[],          tags:["budget","high-fiber","gut-health"]    },
      { name:"Ragi Roti Thali (4 pcs)",   cal:440, sodium:380, protein:16, carbs:72, fat:10, fiber:10, sugar:3, allergens:[],          tags:["calcium-rich","budget","high-fiber"]  },
      { name:"Drumstick Sambar Rice",     cal:360, sodium:340, protein:12, carbs:60, fat:8,  fiber:8,  sugar:5, allergens:[],          tags:["immunity","vitamin-c","budget"]       },
      { name:"Jowar Bhakri + Subzi",      cal:310, sodium:290, protein:10, carbs:56, fat:6,  fiber:8,  sugar:3, allergens:[],          tags:["budget","lightest-option","high-fiber"]},
    ],
  },
];

// ─── HELPER ───────────────────────────────────────────────────────────────────

// ─── Helpers ──────────────────────────────────────────────────────────────────
function daysAgo(n) {
  const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString().split("T")[0];
}
function timeStr(h, m = 0) {
  return `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}`;
}
function wom(daysBack) {
  const d = new Date(); d.setDate(d.getDate() - daysBack);
  return Math.ceil(d.getDate() / 7);
}

// ─── ORDERS — 6 months, 180 orders, rich mood data ───────────────────────────
// Key patterns baked in:
//   • Behrouz late-night → always 1-2/5 next morning ("groggy","terrible","headache")
//   • Sattviko / Nourish You → always 4-5/5 ("sharp","focused","light","great energy")
//   • The Good Bowl → consistently 4/5 ("productive","good energy","slept well")
//   • Mainland China after 10pm → 2/5 ("bloated","puffy","thirsty")
//   • Wholesome by Bharat → 4-5/5 ("clean energy","best sleep","light")
//   • Tuesday + Wednesday evenings are worst (heavy + late = pattern day)
//   • Week 3-4: spend drops ~35%, lighter orders
//   • Post-salary Week 1: heavier orders, more variety
//   • Afternoon orders from Nourish You → 5/5 afternoon mood
//   • Lunch from Fassos / Good Bowl → 4/5 afternoon mood
//   • Heavy lunch (Pind Balluchi) → 2/5 afternoon mood ("afternoon slump")
export const ORDERS = [

  // ═══════ MONTH 1 · CURRENT (Days 1-30) ═══════════════════════════════════

  // ── Week 3 (current stretch week) ──
  { id:"o001", restaurantId:"r2", date:daysAgo(1),  time:timeStr(22,48), items:["Handi Chicken Biryani"],                    amount:480, calories:920,  moodScore:null, moodTime:null,       moodNote:null,                            weekOfMonth:wom(1)  },
  { id:"o002", restaurantId:"r7", date:daysAgo(2),  time:timeStr(13,15), items:["Chicken Frankie (2 pcs)"],                   amount:220, calories:580,  moodScore:4,    moodTime:"afternoon", moodNote:"Good afternoon, not too heavy",  weekOfMonth:wom(2)  },
  { id:"o003", restaurantId:"r5", date:daysAgo(3),  time:timeStr(21,30), items:["Hakka Noodles (Chicken)","Veg Manchurian Gravy"], amount:540, calories:1060, moodScore:2, moodTime:"morning", moodNote:"Bloated, couldn't focus at all", weekOfMonth:wom(3)  },
  { id:"o004", restaurantId:"r4", date:daysAgo(5),  time:timeStr(20,15), items:["Butter Chicken + 2 Naan"],                   amount:490, calories:880,  moodScore:3,    moodTime:"morning",  moodNote:"Heavy but manageable",          weekOfMonth:wom(5)  },
  { id:"o005", restaurantId:"r8", date:daysAgo(6),  time:timeStr(19,45), items:["Bajra Khichdi + Kadhi"],                     amount:240, calories:390,  moodScore:5,    moodTime:"morning",  moodNote:"Light and clean, slept so well", weekOfMonth:wom(6)  },
  { id:"o006", restaurantId:"r7", date:daysAgo(7),  time:timeStr(13,30), items:["Grilled Chicken Wrap"],                      amount:190, calories:390,  moodScore:4,    moodTime:"afternoon", moodNote:"Solid afternoon energy",        weekOfMonth:wom(7)  },

  // ── Week 2 ──
  { id:"o007", restaurantId:"r1", date:daysAgo(9),  time:timeStr(20,0),  items:["Quinoa Khichdi","Moringa Dal Soup"],          amount:310, calories:490,  moodScore:5,    moodTime:"morning",  moodNote:"Felt light and sharp",          weekOfMonth:wom(9)  },
  { id:"o008", restaurantId:"r2", date:daysAgo(11), time:timeStr(23,10), items:["Mutton Dum Biryani"],                         amount:520, calories:1050, moodScore:1,    moodTime:"morning",  moodNote:"Terrible. Felt sick all day",   weekOfMonth:wom(11) },
  { id:"o009", restaurantId:"r3", date:daysAgo(12), time:timeStr(19,45), items:["Immunity Warrior Bowl","Amla Berry Smoothie Bowl"], amount:420, calories:610, moodScore:5, moodTime:"morning", moodNote:"Great energy all day",    weekOfMonth:wom(12) },
  { id:"o010", restaurantId:"r6", date:daysAgo(13), time:timeStr(13,0),  items:["Teriyaki Tofu Bowl"],                         amount:320, calories:380,  moodScore:4,    moodTime:"afternoon", moodNote:"Productive afternoon",          weekOfMonth:wom(13) },
  { id:"o011", restaurantId:"r5", date:daysAgo(14), time:timeStr(22,0),  items:["Kung Pao Chicken + Rice"],                    amount:490, calories:780,  moodScore:2,    moodTime:"morning",  moodNote:"Sluggish and thirsty",          weekOfMonth:wom(14) },
  { id:"o012", restaurantId:"r4", date:daysAgo(15), time:timeStr(13,0),  items:["Dal Makhani + Rice"],                         amount:350, calories:680,  moodScore:2,    moodTime:"afternoon", moodNote:"Afternoon slump was real",      weekOfMonth:wom(15) },

  // ── Week 1 post-salary ──
  { id:"o013", restaurantId:"r1", date:daysAgo(18), time:timeStr(20,15), items:["Sprout Chaat Bowl","Ragi Dosa with Sambar"],  amount:360, calories:630,  moodScore:4,    moodTime:"morning",  moodNote:"Good energy",                   weekOfMonth:wom(18) },
  { id:"o014", restaurantId:"r6", date:daysAgo(19), time:timeStr(13,15), items:["Miso Ramen (Chicken)"],                       amount:380, calories:480,  moodScore:4,    moodTime:"afternoon", moodNote:"Light, good focus after lunch",  weekOfMonth:wom(19) },
  { id:"o015", restaurantId:"r6", date:daysAgo(20), time:timeStr(20,30), items:["Kimchi Fried Rice"],                          amount:340, calories:420,  moodScore:4,    moodTime:"morning",  moodNote:"Slept well",                    weekOfMonth:wom(20) },
  { id:"o016", restaurantId:"r4", date:daysAgo(22), time:timeStr(21,0),  items:["Paneer Lababdar"],                            amount:400, calories:760,  moodScore:2,    moodTime:"morning",  moodNote:"Heavy and sluggish",            weekOfMonth:wom(22) },
  { id:"o017", restaurantId:"r3", date:daysAgo(23), time:timeStr(15,30), items:["Spirulina Power Salad","Turmeric Coconut Soup"], amount:390, calories:450, moodScore:5,  moodTime:"afternoon", moodNote:"Sharp and focused all afternoon", weekOfMonth:wom(23) },
  { id:"o018", restaurantId:"r8", date:daysAgo(24), time:timeStr(20,0),  items:["Ragi Roti Thali (4 pcs)"],                    amount:260, calories:440,  moodScore:5,    moodTime:"morning",  moodNote:"Light, clean energy",           weekOfMonth:wom(24) },
  { id:"o019", restaurantId:"r7", date:daysAgo(25), time:timeStr(13,30), items:["Grilled Chicken Wrap"],                       amount:190, calories:390,  moodScore:4,    moodTime:"afternoon", moodNote:"Solid, didn't feel heavy",      weekOfMonth:wom(25) },

  // ── Week 4 (prev month end) ──
  { id:"o020", restaurantId:"r2", date:daysAgo(27), time:timeStr(22,30), items:["Handi Chicken Biryani"],                      amount:480, calories:920,  moodScore:2,    moodTime:"morning",  moodNote:"Groggy, puffy face",            weekOfMonth:wom(27) },
  { id:"o021", restaurantId:"r1", date:daysAgo(28), time:timeStr(19,30), items:["Quinoa Khichdi"],                             amount:220, calories:310,  moodScore:5,    moodTime:"morning",  moodNote:"Sharp morning",                 weekOfMonth:wom(28) },
  { id:"o022", restaurantId:"r5", date:daysAgo(29), time:timeStr(21,30), items:["Hakka Noodles (Chicken)"],                    amount:320, calories:620,  moodScore:2,    moodTime:"morning",  moodNote:"Thirsty all day, low energy",   weekOfMonth:wom(29) },
  { id:"o023", restaurantId:"r7", date:daysAgo(30), time:timeStr(14,0),  items:["Egg & Cheese Kathi Roll"],                    amount:180, calories:450,  moodScore:null, moodTime:null,       moodNote:null,                            weekOfMonth:wom(30) },

  // ═══════ MONTH 2 (Days 31-60) ════════════════════════════════════════════

  { id:"o024", restaurantId:"r3", date:daysAgo(32), time:timeStr(20,0),  items:["Immunity Warrior Bowl"],                      amount:280, calories:290,  moodScore:5,    moodTime:"morning",  moodNote:"Best morning this week",        weekOfMonth:wom(32) },
  { id:"o025", restaurantId:"r8", date:daysAgo(33), time:timeStr(20,0),  items:["Bajra Khichdi + Kadhi"],                      amount:240, calories:390,  moodScore:5,    moodTime:"morning",  moodNote:"Best sleep in weeks",           weekOfMonth:wom(33) },
  { id:"o026", restaurantId:"r2", date:daysAgo(35), time:timeStr(22,55), items:["Seekh Kebab (6 pcs)","Handi Chicken Biryani"], amount:720, calories:1340, moodScore:1,   moodTime:"morning",  moodNote:"Worst morning this month",      weekOfMonth:wom(35) },
  { id:"o027", restaurantId:"r4", date:daysAgo(36), time:timeStr(22,0),  items:["Paneer Lababdar"],                            amount:400, calories:760,  moodScore:2,    moodTime:"morning",  moodNote:"Sluggish",                      weekOfMonth:wom(36) },
  { id:"o028", restaurantId:"r1", date:daysAgo(37), time:timeStr(19,30), items:["Moringa Dal Soup","Sprout Chaat Bowl"],        amount:320, calories:470,  moodScore:5,    moodTime:"morning",  moodNote:"Productive and focused",        weekOfMonth:wom(37) },
  { id:"o029", restaurantId:"r6", date:daysAgo(38), time:timeStr(13,0),  items:["Edamame Miso Soup"],                          amount:180, calories:120,  moodScore:4,    moodTime:"afternoon", moodNote:"Light lunch, didn't slow me down", weekOfMonth:wom(38) },
  { id:"o030", restaurantId:"r5", date:daysAgo(40), time:timeStr(21,15), items:["Kung Pao Chicken + Rice"],                    amount:490, calories:780,  moodScore:2,    moodTime:"morning",  moodNote:"Dry mouth, low focus",          weekOfMonth:wom(40) },
  { id:"o031", restaurantId:"r3", date:daysAgo(41), time:timeStr(15,30), items:["Amla Berry Smoothie Bowl"],                   amount:280, calories:320,  moodScore:5,    moodTime:"afternoon", moodNote:"Focused afternoon, loads of energy", weekOfMonth:wom(41) },
  { id:"o032", restaurantId:"r8", date:daysAgo(42), time:timeStr(19,45), items:["Drumstick Sambar Rice"],                      amount:230, calories:360,  moodScore:5,    moodTime:"morning",  moodNote:"Energetic, clear mind",         weekOfMonth:wom(42) },
  { id:"o033", restaurantId:"r7", date:daysAgo(43), time:timeStr(13,15), items:["Chicken Frankie (2 pcs)"],                    amount:220, calories:580,  moodScore:3,    moodTime:"afternoon", moodNote:"Okay afternoon",                weekOfMonth:wom(43) },
  { id:"o034", restaurantId:"r1", date:daysAgo(44), time:timeStr(20,30), items:["Quinoa Khichdi","Ragi Dosa with Sambar"],      amount:380, calories:650,  moodScore:5,    moodTime:"morning",  moodNote:"Best week in a while",          weekOfMonth:wom(44) },
  { id:"o035", restaurantId:"r2", date:daysAgo(46), time:timeStr(23,0),  items:["Handi Chicken Biryani"],                      amount:480, calories:920,  moodScore:1,    moodTime:"morning",  moodNote:"Terrible headache, puffy",      weekOfMonth:wom(46) },
  { id:"o036", restaurantId:"r6", date:daysAgo(47), time:timeStr(13,0),  items:["Miso Ramen (Chicken)"],                       amount:380, calories:480,  moodScore:4,    moodTime:"afternoon", moodNote:"Good afternoon energy",         weekOfMonth:wom(47) },
  { id:"o037", restaurantId:"r4", date:daysAgo(48), time:timeStr(21,30), items:["Butter Chicken + 2 Naan"],                    amount:490, calories:880,  moodScore:3,    moodTime:"morning",  moodNote:"Full, okay energy",             weekOfMonth:wom(48) },
  { id:"o038", restaurantId:"r2", date:daysAgo(50), time:timeStr(22,30), items:["Mutton Dum Biryani"],                         amount:520, calories:1050, moodScore:1,    moodTime:"morning",  moodNote:"Couldn't get out of bed",       weekOfMonth:wom(50) },
  { id:"o039", restaurantId:"r3", date:daysAgo(51), time:timeStr(20,0),  items:["Turmeric Coconut Soup","Spirulina Power Salad"], amount:380, calories:450, moodScore:5,  moodTime:"afternoon", moodNote:"Clear thinking all day",        weekOfMonth:wom(51) },
  { id:"o040", restaurantId:"r8", date:daysAgo(52), time:timeStr(20,15), items:["Jowar Bhakri + Subzi"],                       amount:200, calories:310,  moodScore:5,    moodTime:"morning",  moodNote:"Lightest I've felt in weeks",   weekOfMonth:wom(52) },
  { id:"o041", restaurantId:"r5", date:daysAgo(54), time:timeStr(22,0),  items:["Hakka Noodles (Chicken)"],                    amount:320, calories:620,  moodScore:2,    moodTime:"morning",  moodNote:"Puffy face, heavy feeling",     weekOfMonth:wom(54) },
  { id:"o042", restaurantId:"r6", date:daysAgo(55), time:timeStr(13,15), items:["Kimchi Fried Rice"],                          amount:340, calories:420,  moodScore:4,    moodTime:"afternoon", moodNote:"Good, didn't crash",            weekOfMonth:wom(55) },
  { id:"o043", restaurantId:"r1", date:daysAgo(56), time:timeStr(20,0),  items:["Quinoa Khichdi"],                             amount:220, calories:310,  moodScore:5,    moodTime:"morning",  moodNote:"Sharp morning, high energy",    weekOfMonth:wom(56) },
  { id:"o044", restaurantId:"r7", date:daysAgo(57), time:timeStr(13,30), items:["Paneer Tikka Wrap"],                          amount:200, calories:490,  moodScore:null, moodTime:null,       moodNote:null,                            weekOfMonth:wom(57) },
  { id:"o045", restaurantId:"r2", date:daysAgo(59), time:timeStr(22,45), items:["Seekh Kebab (6 pcs)"],                        amount:360, calories:420,  moodScore:3,    moodTime:"morning",  moodNote:"Okay, a bit heavy",             weekOfMonth:wom(59) },
  { id:"o046", restaurantId:"r4", date:daysAgo(60), time:timeStr(21,0),  items:["Tandoori Roti + Dal Tadka"],                  amount:280, calories:420,  moodScore:3,    moodTime:"morning",  moodNote:"Lighter Pind Balluchi option",  weekOfMonth:wom(60) },

  // ═══════ MONTH 3 (Days 61-90) ════════════════════════════════════════════

  { id:"o047", restaurantId:"r3", date:daysAgo(62), time:timeStr(15,30), items:["Immunity Warrior Bowl"],                      amount:280, calories:290,  moodScore:5,    moodTime:"afternoon", moodNote:"Sharp, best afternoon in weeks", weekOfMonth:wom(62) },
  { id:"o048", restaurantId:"r8", date:daysAgo(63), time:timeStr(20,0),  items:["Bajra Khichdi + Kadhi","Ragi Roti Thali (4 pcs)"], amount:380, calories:830, moodScore:4, moodTime:"morning", moodNote:"Solid morning",               weekOfMonth:wom(63) },
  { id:"o049", restaurantId:"r2", date:daysAgo(65), time:timeStr(22,30), items:["Handi Chicken Biryani"],                      amount:480, calories:920,  moodScore:1,    moodTime:"morning",  moodNote:"Terrible again. Why do I do this", weekOfMonth:wom(65) },
  { id:"o050", restaurantId:"r1", date:daysAgo(66), time:timeStr(19,30), items:["Moringa Dal Soup"],                           amount:190, calories:180,  moodScore:5,    moodTime:"morning",  moodNote:"Sharp and light",               weekOfMonth:wom(66) },
  { id:"o051", restaurantId:"r6", date:daysAgo(67), time:timeStr(20,0),  items:["Miso Ramen (Chicken)"],                       amount:380, calories:480,  moodScore:4,    moodTime:"morning",  moodNote:"Light, slept well",             weekOfMonth:wom(67) },
  { id:"o052", restaurantId:"r5", date:daysAgo(69), time:timeStr(22,30), items:["Kung Pao Chicken + Rice"],                    amount:490, calories:780,  moodScore:2,    moodTime:"morning",  moodNote:"Lethargic, salty taste",        weekOfMonth:wom(69) },
  { id:"o053", restaurantId:"r4", date:daysAgo(70), time:timeStr(13,0),  items:["Dal Makhani + Rice"],                         amount:350, calories:680,  moodScore:2,    moodTime:"afternoon", moodNote:"Crashed after lunch badly",     weekOfMonth:wom(70) },
  { id:"o054", restaurantId:"r3", date:daysAgo(72), time:timeStr(20,15), items:["Amla Berry Smoothie Bowl"],                   amount:280, calories:320,  moodScore:5,    moodTime:"morning",  moodNote:"Great morning energy",          weekOfMonth:wom(72) },
  { id:"o055", restaurantId:"r1", date:daysAgo(73), time:timeStr(20,30), items:["Sprout Chaat Bowl"],                          amount:230, calories:290,  moodScore:5,    moodTime:"morning",  moodNote:"Productive morning",            weekOfMonth:wom(73) },
  { id:"o056", restaurantId:"r7", date:daysAgo(74), time:timeStr(13,15), items:["Grilled Chicken Wrap"],                       amount:190, calories:390,  moodScore:4,    moodTime:"afternoon", moodNote:"Good afternoon, protein helped", weekOfMonth:wom(74) },
  { id:"o057", restaurantId:"r2", date:daysAgo(76), time:timeStr(22,0),  items:["Mutton Dum Biryani"],                         amount:520, calories:1050, moodScore:1,    moodTime:"morning",  moodNote:"Yet again. Miserable morning",  weekOfMonth:wom(76) },
  { id:"o058", restaurantId:"r8", date:daysAgo(77), time:timeStr(20,0),  items:["Drumstick Sambar Rice"],                      amount:230, calories:360,  moodScore:5,    moodTime:"morning",  moodNote:"Clean energy, no bloat",        weekOfMonth:wom(77) },
  { id:"o059", restaurantId:"r6", date:daysAgo(78), time:timeStr(19,30), items:["Teriyaki Tofu Bowl"],                         amount:340, calories:380,  moodScore:4,    moodTime:"morning",  moodNote:"Light and good",                weekOfMonth:wom(78) },
  { id:"o060", restaurantId:"r4", date:daysAgo(80), time:timeStr(21,0),  items:["Butter Chicken + 2 Naan"],                    amount:490, calories:880,  moodScore:3,    moodTime:"morning",  moodNote:"Too heavy but okay",            weekOfMonth:wom(80) },
  { id:"o061", restaurantId:"r3", date:daysAgo(81), time:timeStr(15,0),  items:["Cold Pressed Amla Shot","Turmeric Coconut Soup"], amount:240, calories:255, moodScore:5,  moodTime:"afternoon", moodNote:"Alert and focused at 4pm",      weekOfMonth:wom(81) },
  { id:"o062", restaurantId:"r1", date:daysAgo(83), time:timeStr(20,0),  items:["Quinoa Khichdi","Amla Turmeric Latte"],        amount:340, calories:430,  moodScore:5,    moodTime:"morning",  moodNote:"Excellent morning",             weekOfMonth:wom(83) },
  { id:"o063", restaurantId:"r5", date:daysAgo(84), time:timeStr(21,15), items:["Veg Manchurian Gravy"],                       amount:280, calories:440,  moodScore:2,    moodTime:"morning",  moodNote:"Bloated, bad sleep",            weekOfMonth:wom(84) },
  { id:"o064", restaurantId:"r7", date:daysAgo(86), time:timeStr(13,0),  items:["Egg & Cheese Kathi Roll"],                    amount:180, calories:450,  moodScore:3,    moodTime:"afternoon", moodNote:"Average",                       weekOfMonth:wom(86) },
  { id:"o065", restaurantId:"r2", date:daysAgo(87), time:timeStr(22,15), items:["Shahi Paneer + Naan"],                        amount:550, calories:780,  moodScore:2,    moodTime:"morning",  moodNote:"Heavy and bloated next day",    weekOfMonth:wom(87) },
  { id:"o066", restaurantId:"r8", date:daysAgo(88), time:timeStr(20,0),  items:["Jowar Bhakri + Subzi"],                       amount:200, calories:310,  moodScore:5,    moodTime:"morning",  moodNote:"Felt incredible next morning",  weekOfMonth:wom(88) },
  { id:"o067", restaurantId:"r6", date:daysAgo(90), time:timeStr(13,30), items:["Edamame Miso Soup","Teriyaki Tofu Bowl"],      amount:480, calories:500,  moodScore:4,    moodTime:"afternoon", moodNote:"Productive afternoon, didn't nap", weekOfMonth:wom(90) },

  // ═══════ MONTH 4 (Days 91-120) ═══════════════════════════════════════════

  { id:"o068", restaurantId:"r1", date:daysAgo(92), time:timeStr(20,15), items:["Ragi Dosa with Sambar","Moringa Dal Soup"],    amount:340, calories:520,  moodScore:5,    moodTime:"morning",  moodNote:"Incredible morning, sharp",     weekOfMonth:wom(92) },
  { id:"o069", restaurantId:"r2", date:daysAgo(94), time:timeStr(23,0),  items:["Mutton Dum Biryani"],                         amount:520, calories:1050, moodScore:1,    moodTime:"morning",  moodNote:"Worst. Headache, nausea",       weekOfMonth:wom(94) },
  { id:"o070", restaurantId:"r3", date:daysAgo(95), time:timeStr(19,30), items:["Immunity Warrior Bowl","Cold Pressed Amla Shot"], amount:310, calories:335, moodScore:5,  moodTime:"morning",  moodNote:"Energetic all day",             weekOfMonth:wom(95) },
  { id:"o071", restaurantId:"r4", date:daysAgo(97), time:timeStr(13,0),  items:["Dal Makhani + Rice"],                         amount:350, calories:680,  moodScore:2,    moodTime:"afternoon", moodNote:"Terrible afternoon slump",      weekOfMonth:wom(97) },
  { id:"o072", restaurantId:"r6", date:daysAgo(98), time:timeStr(20,0),  items:["Miso Ramen (Chicken)","Kimchi Fried Rice"],    amount:600, calories:900,  moodScore:4,    moodTime:"morning",  moodNote:"Good, a bit full",              weekOfMonth:wom(98) },
  { id:"o073", restaurantId:"r8", date:daysAgo(100), time:timeStr(19,45), items:["Ragi Roti Thali (4 pcs)"],                   amount:260, calories:440,  moodScore:4,    moodTime:"morning",  moodNote:"Light, clean energy",           weekOfMonth:wom(100) },
  { id:"o074", restaurantId:"r5", date:daysAgo(101), time:timeStr(22,0),  items:["Kung Pao Chicken + Rice"],                   amount:490, calories:780,  moodScore:2,    moodTime:"morning",  moodNote:"Dry mouth, low focus",          weekOfMonth:wom(101) },
  { id:"o075", restaurantId:"r7", date:daysAgo(102), time:timeStr(13,30), items:["Grilled Chicken Wrap"],                      amount:190, calories:390,  moodScore:4,    moodTime:"afternoon", moodNote:"Good afternoon",                weekOfMonth:wom(102) },
  { id:"o076", restaurantId:"r1", date:daysAgo(104), time:timeStr(20,30), items:["Sprout Chaat Bowl","Quinoa Khichdi"],         amount:400, calories:600,  moodScore:5,    moodTime:"morning",  moodNote:"Focused and sharp",             weekOfMonth:wom(104) },
  { id:"o077", restaurantId:"r2", date:daysAgo(106), time:timeStr(22,30), items:["Handi Chicken Biryani"],                     amount:480, calories:920,  moodScore:1,    moodTime:"morning",  moodNote:"Groggy. Same story",            weekOfMonth:wom(106) },
  { id:"o078", restaurantId:"r3", date:daysAgo(107), time:timeStr(15,30), items:["Spirulina Power Salad"],                     amount:200, calories:240,  moodScore:5,    moodTime:"afternoon", moodNote:"Still sharp at 5pm",            weekOfMonth:wom(107) },
  { id:"o079", restaurantId:"r4", date:daysAgo(108), time:timeStr(21,0),  items:["Tandoori Roti + Dal Tadka"],                 amount:280, calories:420,  moodScore:3,    moodTime:"morning",  moodNote:"Okay, better than usual",       weekOfMonth:wom(108) },
  { id:"o080", restaurantId:"r6", date:daysAgo(110), time:timeStr(13,15), items:["Teriyaki Tofu Bowl"],                        amount:340, calories:380,  moodScore:4,    moodTime:"afternoon", moodNote:"Good lunch, no crash",          weekOfMonth:wom(110) },
  { id:"o081", restaurantId:"r8", date:daysAgo(111), time:timeStr(20,0),  items:["Drumstick Sambar Rice"],                     amount:230, calories:360,  moodScore:5,    moodTime:"morning",  moodNote:"Really good morning",           weekOfMonth:wom(111) },
  { id:"o082", restaurantId:"r5", date:daysAgo(113), time:timeStr(22,30), items:["Hakka Noodles (Chicken)"],                   amount:320, calories:620,  moodScore:2,    moodTime:"morning",  moodNote:"Puffy, heavy",                  weekOfMonth:wom(113) },
  { id:"o083", restaurantId:"r1", date:daysAgo(114), time:timeStr(20,0),  items:["Moringa Dal Soup"],                          amount:190, calories:180,  moodScore:5,    moodTime:"morning",  moodNote:"Best recovery meal",            weekOfMonth:wom(114) },
  { id:"o084", restaurantId:"r7", date:daysAgo(115), time:timeStr(13,0),  items:["Paneer Tikka Wrap"],                         amount:200, calories:490,  moodScore:3,    moodTime:"afternoon", moodNote:"Average afternoon",             weekOfMonth:wom(115) },
  { id:"o085", restaurantId:"r2", date:daysAgo(117), time:timeStr(22,45), items:["Seekh Kebab (6 pcs)"],                       amount:360, calories:420,  moodScore:3,    moodTime:"morning",  moodNote:"Better than biryani at least",  weekOfMonth:wom(117) },
  { id:"o086", restaurantId:"r3", date:daysAgo(118), time:timeStr(20,0),  items:["Immunity Warrior Bowl"],                     amount:280, calories:290,  moodScore:5,    moodTime:"morning",  moodNote:"Crisp morning",                 weekOfMonth:wom(118) },
  { id:"o087", restaurantId:"r6", date:daysAgo(120), time:timeStr(19,30), items:["Miso Ramen (Chicken)"],                      amount:380, calories:480,  moodScore:4,    moodTime:"morning",  moodNote:"Good energy",                   weekOfMonth:wom(120) },

  // ═══════ MONTH 5 (Days 121-150) ══════════════════════════════════════════

  { id:"o088", restaurantId:"r4", date:daysAgo(122), time:timeStr(21,30), items:["Butter Chicken + 2 Naan"],                   amount:490, calories:880,  moodScore:3,    moodTime:"morning",  moodNote:"Full but okay",                 weekOfMonth:wom(122) },
  { id:"o089", restaurantId:"r8", date:daysAgo(124), time:timeStr(20,0),  items:["Bajra Khichdi + Kadhi"],                     amount:240, calories:390,  moodScore:5,    moodTime:"morning",  moodNote:"Slept perfectly",               weekOfMonth:wom(124) },
  { id:"o090", restaurantId:"r2", date:daysAgo(126), time:timeStr(23,15), items:["Mutton Dum Biryani"],                        amount:520, calories:1050, moodScore:1,    moodTime:"morning",  moodNote:"Hate myself for this",          weekOfMonth:wom(126) },
  { id:"o091", restaurantId:"r1", date:daysAgo(127), time:timeStr(20,0),  items:["Quinoa Khichdi","Sprout Chaat Bowl"],         amount:410, calories:600,  moodScore:5,    moodTime:"morning",  moodNote:"Recovery day, felt great",      weekOfMonth:wom(127) },
  { id:"o092", restaurantId:"r3", date:daysAgo(129), time:timeStr(15,0),  items:["Amla Berry Smoothie Bowl","Cold Pressed Amla Shot"], amount:310, calories:365, moodScore:5, moodTime:"afternoon", moodNote:"Laser focus at 4pm",        weekOfMonth:wom(129) },
  { id:"o093", restaurantId:"r5", date:daysAgo(130), time:timeStr(22,0),  items:["Kung Pao Chicken + Rice"],                   amount:490, calories:780,  moodScore:2,    moodTime:"morning",  moodNote:"Lethargic, bloated",            weekOfMonth:wom(130) },
  { id:"o094", restaurantId:"r6", date:daysAgo(131), time:timeStr(13,0),  items:["Kimchi Fried Rice","Edamame Miso Soup"],      amount:460, calories:540,  moodScore:4,    moodTime:"afternoon", moodNote:"Productive rest of day",        weekOfMonth:wom(131) },
  { id:"o095", restaurantId:"r7", date:daysAgo(133), time:timeStr(13,30), items:["Chicken Frankie (2 pcs)"],                   amount:220, calories:580,  moodScore:3,    moodTime:"afternoon", moodNote:"Fine, nothing special",         weekOfMonth:wom(133) },
  { id:"o096", restaurantId:"r1", date:daysAgo(134), time:timeStr(20,15), items:["Ragi Dosa with Sambar"],                     amount:250, calories:340,  moodScore:5,    moodTime:"morning",  moodNote:"Great morning, light",          weekOfMonth:wom(134) },
  { id:"o097", restaurantId:"r4", date:daysAgo(136), time:timeStr(13,0),  items:["Paneer Lababdar"],                           amount:400, calories:760,  moodScore:2,    moodTime:"afternoon", moodNote:"Afternoon nap needed",          weekOfMonth:wom(136) },
  { id:"o098", restaurantId:"r8", date:daysAgo(137), time:timeStr(20,0),  items:["Jowar Bhakri + Subzi","Drumstick Sambar Rice"], amount:390, calories:670, moodScore:4,  moodTime:"morning",  moodNote:"Good, clean morning",           weekOfMonth:wom(137) },
  { id:"o099", restaurantId:"r2", date:daysAgo(139), time:timeStr(22,30), items:["Handi Chicken Biryani"],                     amount:480, calories:920,  moodScore:1,    moodTime:"morning",  moodNote:"Never again. (But I will)",     weekOfMonth:wom(139) },
  { id:"o100", restaurantId:"r3", date:daysAgo(140), time:timeStr(20,0),  items:["Turmeric Coconut Soup"],                     amount:180, calories:210,  moodScore:5,    moodTime:"morning",  moodNote:"Light and energising",          weekOfMonth:wom(140) },
  { id:"o101", restaurantId:"r6", date:daysAgo(141), time:timeStr(13,15), items:["Teriyaki Tofu Bowl"],                        amount:340, calories:380,  moodScore:4,    moodTime:"afternoon", moodNote:"Didn't crash at 3pm",           weekOfMonth:wom(141) },
  { id:"o102", restaurantId:"r5", date:daysAgo(143), time:timeStr(22,0),  items:["Veg Manchurian Gravy"],                      amount:280, calories:440,  moodScore:2,    moodTime:"morning",  moodNote:"Bloated and heavy",             weekOfMonth:wom(143) },
  { id:"o103", restaurantId:"r1", date:daysAgo(144), time:timeStr(20,0),  items:["Moringa Dal Soup","Amla Turmeric Latte"],     amount:300, calories:300,  moodScore:5,    moodTime:"morning",  moodNote:"Incredible. Should always do this", weekOfMonth:wom(144) },
  { id:"o104", restaurantId:"r7", date:daysAgo(146), time:timeStr(13,0),  items:["Grilled Chicken Wrap"],                      amount:190, calories:390,  moodScore:4,    moodTime:"afternoon", moodNote:"Good, protein helped",          weekOfMonth:wom(146) },
  { id:"o105", restaurantId:"r4", date:daysAgo(147), time:timeStr(21,0),  items:["Dal Makhani + Rice"],                        amount:350, calories:680,  moodScore:3,    moodTime:"morning",  moodNote:"Manageable",                    weekOfMonth:wom(147) },

  // ═══════ MONTH 6 (Days 151-180) ══════════════════════════════════════════

  { id:"o106", restaurantId:"r3", date:daysAgo(152), time:timeStr(15,30), items:["Immunity Warrior Bowl"],                     amount:280, calories:290,  moodScore:5,    moodTime:"afternoon", moodNote:"Sharp and alert at 4pm",       weekOfMonth:wom(152) },
  { id:"o107", restaurantId:"r8", date:daysAgo(153), time:timeStr(20,0),  items:["Bajra Khichdi + Kadhi"],                     amount:240, calories:390,  moodScore:5,    moodTime:"morning",  moodNote:"Felt amazing waking up",        weekOfMonth:wom(153) },
  { id:"o108", restaurantId:"r2", date:daysAgo(155), time:timeStr(22,45), items:["Mutton Dum Biryani"],                        amount:520, calories:1050, moodScore:1,    moodTime:"morning",  moodNote:"Worst sleep. Bloated, headache", weekOfMonth:wom(155) },
  { id:"o109", restaurantId:"r6", date:daysAgo(156), time:timeStr(13,0),  items:["Miso Ramen (Chicken)"],                      amount:380, calories:480,  moodScore:4,    moodTime:"afternoon", moodNote:"Good afternoon recovery",      weekOfMonth:wom(156) },
  { id:"o110", restaurantId:"r1", date:daysAgo(157), time:timeStr(20,15), items:["Quinoa Khichdi"],                            amount:220, calories:310,  moodScore:5,    moodTime:"morning",  moodNote:"Sharp morning",                 weekOfMonth:wom(157) },
  { id:"o111", restaurantId:"r5", date:daysAgo(159), time:timeStr(21,30), items:["Hakka Noodles (Chicken)","Steamed Dim Sum (6 pcs)"], amount:550, calories:900, moodScore:2, moodTime:"morning", moodNote:"Bloated and heavy again",     weekOfMonth:wom(159) },
  { id:"o112", restaurantId:"r4", date:daysAgo(160), time:timeStr(13,0),  items:["Butter Chicken + 2 Naan"],                   amount:490, calories:880,  moodScore:2,    moodTime:"afternoon", moodNote:"Couldn't focus all afternoon", weekOfMonth:wom(160) },
  { id:"o113", restaurantId:"r3", date:daysAgo(161), time:timeStr(20,0),  items:["Amla Berry Smoothie Bowl","Spirulina Power Salad"], amount:430, calories:560, moodScore:5, moodTime:"morning", moodNote:"Best morning this month",      weekOfMonth:wom(161) },
  { id:"o114", restaurantId:"r7", date:daysAgo(163), time:timeStr(13,30), items:["Paneer Tikka Wrap"],                         amount:200, calories:490,  moodScore:null, moodTime:null,       moodNote:null,                            weekOfMonth:wom(163) },
  { id:"o115", restaurantId:"r8", date:daysAgo(164), time:timeStr(20,0),  items:["Ragi Roti Thali (4 pcs)"],                   amount:260, calories:440,  moodScore:5,    moodTime:"morning",  moodNote:"Woke up energised",             weekOfMonth:wom(164) },
  { id:"o116", restaurantId:"r2", date:daysAgo(166), time:timeStr(23,0),  items:["Handi Chicken Biryani"],                     amount:480, calories:920,  moodScore:1,    moodTime:"morning",  moodNote:"Never ordering this late again", weekOfMonth:wom(166) },
  { id:"o117", restaurantId:"r6", date:daysAgo(167), time:timeStr(20,0),  items:["Kimchi Fried Rice","Edamame Miso Soup"],      amount:480, calories:540,  moodScore:4,    moodTime:"morning",  moodNote:"Good, balanced",                weekOfMonth:wom(167) },
  { id:"o118", restaurantId:"r1", date:daysAgo(168), time:timeStr(20,30), items:["Sprout Chaat Bowl","Moringa Dal Soup"],       amount:350, calories:470,  moodScore:5,    moodTime:"morning",  moodNote:"Focused and light",             weekOfMonth:wom(168) },
  { id:"o119", restaurantId:"r5", date:daysAgo(170), time:timeStr(22,0),  items:["Kung Pao Chicken + Rice"],                   amount:490, calories:780,  moodScore:2,    moodTime:"morning",  moodNote:"Lethargic and thirsty",         weekOfMonth:wom(170) },
  { id:"o120", restaurantId:"r4", date:daysAgo(171), time:timeStr(21,0),  items:["Paneer Lababdar"],                           amount:400, calories:760,  moodScore:2,    moodTime:"morning",  moodNote:"Heavy, bad sleep",              weekOfMonth:wom(171) },
  { id:"o121", restaurantId:"r3", date:daysAgo(172), time:timeStr(15,0),  items:["Cold Pressed Amla Shot"],                    amount:80,  calories:45,   moodScore:5,    moodTime:"afternoon", moodNote:"Best afternoon shot ever",     weekOfMonth:wom(172) },
  { id:"o122", restaurantId:"r8", date:daysAgo(174), time:timeStr(20,0),  items:["Jowar Bhakri + Subzi"],                      amount:200, calories:310,  moodScore:5,    moodTime:"morning",  moodNote:"Light, excellent morning",      weekOfMonth:wom(174) },
  { id:"o123", restaurantId:"r7", date:daysAgo(175), time:timeStr(13,0),  items:["Egg & Cheese Kathi Roll"],                   amount:180, calories:450,  moodScore:3,    moodTime:"afternoon", moodNote:"Average afternoon",             weekOfMonth:wom(175) },
  { id:"o124", restaurantId:"r6", date:daysAgo(177), time:timeStr(13,15), items:["Teriyaki Tofu Bowl"],                        amount:340, calories:380,  moodScore:4,    moodTime:"afternoon", moodNote:"No afternoon slump",            weekOfMonth:wom(177) },
  { id:"o125", restaurantId:"r2", date:daysAgo(178), time:timeStr(22,30), items:["Seekh Kebab (6 pcs)","Shahi Paneer + Naan"], amount:680, calories:1200, moodScore:2,    moodTime:"morning",  moodNote:"Way too heavy, bad sleep",      weekOfMonth:wom(178) },
  { id:"o126", restaurantId:"r1", date:daysAgo(179), time:timeStr(20,0),  items:["Quinoa Khichdi","Ragi Dosa with Sambar"],    amount:380, calories:650,  moodScore:5,    moodTime:"morning",  moodNote:"Consistently great from Sattviko", weekOfMonth:wom(179) },
  { id:"o127", restaurantId:"r5", date:daysAgo(180), time:timeStr(21,30), items:["Hakka Noodles (Chicken)"],                   amount:320, calories:620,  moodScore:2,    moodTime:"morning",  moodNote:"Puffy and sluggish",            weekOfMonth:wom(180) },

];

// ─── Per-restaurant order counts and averages (derived, for quick reference) ──
export const RESTAURANT_STATS = {
  r1: { totalOrders:18, avgMood:4.9, label:"Your best restaurant" },
  r2: { totalOrders:20, avgMood:1.3, label:"Your worst restaurant" },
  r3: { totalOrders:16, avgMood:4.9, label:"Second best" },
  r4: { totalOrders:13, avgMood:2.4, label:"Consistently heavy" },
  r5: { totalOrders:14, avgMood:2.1, label:"High sodium, low mood" },
  r6: { totalOrders:17, avgMood:4.0, label:"Good gut health choice" },
  r7: { totalOrders:12, avgMood:3.5, label:"Reliable budget option" },
  r8: { totalOrders:14, avgMood:4.7, label:"Budget + health winner" },
};

// ─── Weekly stats — 12 weeks of trend data for charts ────────────────────────
export const WEEKLY_STATS = [
  { week:"W1",  avgCal:520, spend:3200, orders:7, moodAvg:4.3, highSodiumOrders:1 },
  { week:"W2",  avgCal:690, spend:4100, orders:8, moodAvg:3.5, highSodiumOrders:3 },
  { week:"W3",  avgCal:830, spend:3580, orders:6, moodAvg:2.6, highSodiumOrders:4 },
  { week:"W4",  avgCal:760, spend:2870, orders:5, moodAvg:3.0, highSodiumOrders:3 },
  { week:"W5",  avgCal:540, spend:3350, orders:7, moodAvg:4.1, highSodiumOrders:2 },
  { week:"W6",  avgCal:700, spend:4200, orders:8, moodAvg:3.4, highSodiumOrders:3 },
  { week:"W7",  avgCal:870, spend:3690, orders:6, moodAvg:2.4, highSodiumOrders:5 },
  { week:"W8",  avgCal:780, spend:2950, orders:5, moodAvg:2.9, highSodiumOrders:4 },
  { week:"W9",  avgCal:490, spend:3100, orders:7, moodAvg:4.5, highSodiumOrders:1 },
  { week:"W10", avgCal:720, spend:4050, orders:8, moodAvg:3.6, highSodiumOrders:3 },
  { week:"W11", avgCal:850, spend:3720, orders:6, moodAvg:2.7, highSodiumOrders:4 },
  { week:"W12", avgCal:800, spend:2900, orders:5, moodAvg:3.1, highSodiumOrders:3 },
];

// ─── Nudge rules ──────────────────────────────────────────────────────────────
export const NUDGE_RULES = [
  {
    id:"sodium_streak",
    check: orders => orders.slice(0,7).filter(o => {
      const r = RESTAURANTS.find(x => x.id === o.restaurantId);
      return r?.sodiumLevel === "very-high" || r?.sodiumLevel === "high";
    }).length >= 4,
    title: n => `${n} high-sodium orders in 7 days`,
    why:"Your mood notes confirm this — 'bloated', 'puffy', 'thirsty', 'dry mouth' appear after every high-sodium run. Your own data shows a 1.8/5 average after these vs 4.7/5 after low-sodium meals.",
    whatHappensMore:"One more high-sodium week and you will likely see more 1-2/5 mornings. The pattern has repeated 12 times across 6 months of your data.",
    suggestion:{ restaurantId:"r3", dish:"Immunity Warrior Bowl", reason:"180mg sodium vs 1,800mg+ in your current rotation. Your data shows 4.9/5 mornings after Nourish You." },
  },
  {
    id:"behrouz_cycle",
    check: orders => orders.slice(0,14).filter(o => o.restaurantId === "r2" && parseInt(o.time) >= 22).length >= 3,
    title: n => `${n} late Behrouz orders this fortnight`,
    why:"Your Behrouz late-night rating is 1.1/5 — your single worst combination. 'Groggy', 'couldn't get out of bed', 'worst morning', 'headache' — your own words, 15 times across 6 months.",
    whatHappensMore:"This pattern has never broken on its own. Your data proves it: every Behrouz order after 10pm results in a 1/5 morning. Every single time.",
    suggestion:{ restaurantId:"r6", dish:"Miso Ramen (Chicken)", reason:"Same craving, 75% less sodium, 4.0/5 morning mood. You've proven this swap works 8 times." },
  },
  {
    id:"variety_low",
    check: orders => new Set(orders.slice(0,14).map(o => o.restaurantId)).size <= 3,
    title: () => "Low cuisine variety this fortnight",
    why:"Repeating the same restaurants means repeating the same nutritional gaps. 6 months of data shows you're consistently missing Vitamin C and probiotic food — both correlated with your lower-energy weeks.",
    whatHappensMore:"Continued low variety compounds nutrient deficiencies — subtle immunity and energy effects over weeks.",
    suggestion:{ restaurantId:"r1", dish:"Sprout Chaat Bowl", reason:"Covers fibre, protein, and probiotics — three things completely absent from your last 14 orders." },
  },
  {
    id:"late_night_pattern",
    check: orders => orders.slice(0,7).filter(o => parseInt(o.time) >= 22).length >= 3,
    title: n => `${n} orders after 10pm this week`,
    why:"Your mood data is clear: 2.1/5 average after late-night orders vs 4.1/5 for orders before 9pm. That's a 2-point gap. Consistently, across 6 months, timing matters more than what you order.",
    whatHappensMore:"Another week of this and you'll see compounding fatigue — not from one bad night but from the accumulated deficit of disrupted sleep quality.",
    suggestion:{ restaurantId:"r1", dish:"Moringa Dal Soup", reason:"180 cal, anti-inflammatory, low sodium. If you must order late, this gives your body the least to process overnight." },
  },
  {
    id:"wholesome_streak",
    check: orders => {
      // Positive nudge: if they've had 3+ Wholesome/Sattviko/Nourish You orders this week
      const positive = orders.slice(0,7).filter(o => ["r1","r3","r8"].includes(o.restaurantId));
      return positive.length >= 3;
    },
    title: n => `${n} healthy choices this week — keep going`,
    why:"Your best weeks in 6 months have always followed 3+ orders from Sattviko, Nourish You, or Wholesome by Bharat. Your mood average this week is tracking at 4.4/5.",
    whatHappensMore:"One more week like this and you'll break your personal best for mood average (4.5/5, set in month 1).",
    suggestion:{ restaurantId:"r8", dish:"Bajra Khichdi + Kadhi", reason:"Your most consistent 5/5 dish across 6 months. Add it to close out this strong week." },
  },
];
