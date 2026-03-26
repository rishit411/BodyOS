/**
 * timeContext.js
 * Single source of truth for all real-time context.
 * Every "tonight" string, every hour check, every device simulation lives here.
 */

// ── Time of day slots ─────────────────────────────────────────────────────────
export function getTimeSlot(hour = new Date().getHours()) {
  if (hour >= 5  && hour < 12) return "morning";
  if (hour >= 12 && hour < 15) return "lunch";
  if (hour >= 15 && hour < 18) return "afternoon";
  if (hour >= 18 && hour < 21) return "evening";
  if (hour >= 21)              return "late_night";
  return "midnight"; // 0–4
}

// Human-readable slot labels
export const SLOT_LABELS = {
  morning:    "this morning",
  lunch:      "for lunch",
  afternoon:  "this afternoon",
  evening:    "tonight",
  late_night: "right now (late night)",
  midnight:   "right now",
};

// Meal context per slot
export const SLOT_MEAL = {
  morning:    "breakfast",
  lunch:      "lunch",
  afternoon:  "a snack or early dinner",
  evening:    "dinner",
  late_night: "a late meal",
  midnight:   "a late-night meal",
};

// Icon per slot
export const SLOT_ICON = {
  morning:    "🌅",
  lunch:      "☀️",
  afternoon:  "🌤️",
  evening:    "🌆",
  late_night: "🌙",
  midnight:   "🌑",
};

// ── Device context — realistic simulation keyed to actual time + day ──────────
export function getLiveDeviceContext() {
  const now  = new Date();
  const hour = now.getHours();
  const day  = now.getDay();   // 0=Sun, 1=Mon ... 6=Sat
  const slot = getTimeSlot(hour);
  const isWeekday = day >= 1 && day <= 5;
  const isMidweek = day >= 2 && day <= 4; // Tue–Thu = busier

  // Steps accumulate through the day
  const baseSteps = isWeekday ? (isMidweek ? 3200 : 5800) : 9200;
  const stepsByHour = hour < 9 ? 0.15 : hour < 12 ? 0.35 : hour < 15 ? 0.55 : hour < 18 ? 0.75 : hour < 21 ? 0.9 : 1.0;
  const steps = Math.round(baseSteps * stepsByHour);

  // Meetings happen during work hours on weekdays
  const meetingsTotal = isWeekday ? (isMidweek ? 6 : 3) : 0;
  const meetingsDone  = hour < 9  ? 0
    : hour < 12 ? Math.round(meetingsTotal * 0.3)
    : hour < 15 ? Math.round(meetingsTotal * 0.6)
    : hour < 18 ? Math.round(meetingsTotal * 0.9)
    : meetingsTotal;

  // Sleep — last night's hours
  const sleepLastNight = isMidweek ? 5.5 : isWeekday ? 6.8 : 8.2;

  // Energy level: low early, peaks mid-morning, dips post-lunch, recovers evening
  const energyByHour = { 5:0.4, 6:0.5, 7:0.65, 8:0.75, 9:0.85, 10:0.9, 11:0.88, 12:0.82, 13:0.72, 14:0.68, 15:0.74, 16:0.8, 17:0.78, 18:0.75, 19:0.72, 20:0.65, 21:0.55, 22:0.45, 23:0.35 };
  const energyLevel = energyByHour[hour] ?? 0.5;

  // Last meal time (approximated)
  const lastMealHour = hour < 10 ? null : hour < 14 ? 8 : hour < 19 ? 13 : 19;
  const hoursSinceLastMeal = lastMealHour !== null ? hour - lastMealHour : null;
  const isHungry = hoursSinceLastMeal !== null && hoursSinceLastMeal >= 4;

  return {
    hour, slot, day, isWeekday, isMidweek,
    steps, meetings: meetingsDone, meetingsTotal,
    sleepLastNight,
    energyLevel,  // 0–1
    lastMealHour,
    hoursSinceLastMeal,
    isHungry,
    isWorkFromHome: day === 1 || day === 5,
    isLateNight: hour >= 21,
    isEarlyMorning: hour < 9,
  };
}

// ── Time-aware body state description ────────────────────────────────────────
export function describeBodyState(device, weather, recentOrders) {
  const { slot, hour, energyLevel, isHungry, sleepLastNight, meetings, steps } = device;
  const aqi = weather?.aqi || 0;

  // What the body needs RIGHT NOW by slot
  const mealContext = {
    morning:    isHungry ? "Your body needs fuel to start — light and energising." : "Good time for a nutritious, moderate meal.",
    lunch:      "Mid-day meal. Energy dip is coming at 2pm — protein and complex carbs prevent it.",
    afternoon:  isHungry ? "Afternoon hunger — a light meal now beats a heavy dinner later." : "You've already eaten. If you're ordering, keep it light.",
    evening:    "Dinner time. How you eat now affects your sleep and tomorrow's energy.",
    late_night: "Late night. Your digestion slows significantly after 10pm. Lighter is always better.",
    midnight:   "Very late. Your body is preparing for sleep — heavy food now disrupts recovery.",
  };

  // Urgency signals
  const signals = [];
  if (aqi > 100)           signals.push(`AQI ${aqi} — ${aqi>150?"hazardous":"poor"} air right now`);
  if (sleepLastNight < 6)  signals.push(`${sleepLastNight}h sleep last night`);
  if (meetings >= 5)       signals.push(`${meetings} meetings today`);
  if (steps < 2000 && hour > 14) signals.push(`low movement today (${steps.toLocaleString()} steps)`);
  if (energyLevel < 0.6)  signals.push("energy is lower than usual right now");

  return {
    slot,
    mealLabel:   SLOT_MEAL[slot],
    timeLabel:   SLOT_LABELS[slot],
    icon:        SLOT_ICON[slot],
    mealContext: mealContext[slot],
    signals,
    isHighStress: signals.length >= 3,
  };
}

// ── Dynamic prompt/label helpers ─────────────────────────────────────────────
export function nowLabel() {
  const slot = getTimeSlot();
  return SLOT_LABELS[slot];
}

export function mealLabel() {
  const slot = getTimeSlot();
  return SLOT_MEAL[slot];
}

export function timeGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  return "evening";
}
