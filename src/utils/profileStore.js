/**
 * profileStore.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Multi-profile system. Stores and evolves every person's BodyOS profile
 * across sessions using localStorage. Supports ordering for others.
 *
 * Key insight: the profile is NEVER static. Every mood rating sharpens it.
 */

import { ORDERS } from "../data/dummyData.js";

// ─── Default profiles (the "seed" data before the user customises) ─────────
export const DEFAULT_PROFILES = [
  {
    id: "rahul",
    name: "Rahul",
    avatar: "RG",
    relation: "me",
    lat: 28.6139, lon: 77.2090,
    area: "Connaught Place, Delhi",
    age: 28,
    isDefault: true,
    // Will be overridden by computed profile, but set sensible defaults
    dietHint: null,  // null = auto-detect from orders
    goalHint: null,
    notes: "",       // user can add free text: "lactose intolerant", "gym 3x/week"
  },
  {
    id: "priya",
    name: "Priya",
    avatar: "PR",
    relation: "partner",
    lat: 28.6129, lon: 77.2095,
    area: "Connaught Place, Delhi",
    age: 26,
    isDefault: false,
    dietHint: "vegetarian",
    goalHint: "energy",
    notes: "avoids spicy food, prefers lighter meals",
  },
  {
    id: "mom",
    name: "Mom",
    avatar: "MG",
    relation: "family",
    lat: 28.4595, lon: 77.0266,
    area: "Gurgaon, Haryana",
    age: 55,
    isDefault: false,
    dietHint: "vegetarian",
    goalHint: "health",
    notes: "diabetic, low sugar required, no late meals",
  },
];

// ─── Per-profile order storage ────────────────────────────────────────────────
const STORE_KEY  = "bos_profiles_v2";
const ORDERS_KEY = "bos_orders_v2";     // { profileId: [orders] }
const RATINGS_KEY= "bos_ratings_v2";    // { profileId: { orderId: {score,time,note} } }
const INSIGHTS_KEY="bos_insights_v2";   // { profileId: { weeklyInsight, lastUpdated } }

function load(key, fallback) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
  catch { return fallback; }
}
function save(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
}

// ─── Get all profiles (merged with any localStorage customisations) ───────────
export function getProfiles() {
  const stored = load(STORE_KEY, {});
  return DEFAULT_PROFILES.map(p => ({ ...p, ...(stored[p.id] || {}) }));
}

// ─── Persist a profile edit ───────────────────────────────────────────────────
export function saveProfile(profileId, changes) {
  const stored = load(STORE_KEY, {});
  stored[profileId] = { ...(stored[profileId] || {}), ...changes };
  save(STORE_KEY, stored);
}

// ─── Get orders for a profile ─────────────────────────────────────────────────
export function getOrdersForProfile(profileId) {
  const all = load(ORDERS_KEY, {});
  // Rahul starts with demo ORDERS; others start empty
  if (profileId === "rahul" && !all[profileId]) {
    return ORDERS;
  }
  return all[profileId] || [];
}

// ─── Save a mood rating ───────────────────────────────────────────────────────
export function saveRating(profileId, orderId, score, moodTime, moodNote) {
  const ratings = load(RATINGS_KEY, {});
  if (!ratings[profileId]) ratings[profileId] = {};
  ratings[profileId][orderId] = { score, moodTime, moodNote, ratedAt: Date.now() };
  save(RATINGS_KEY, ratings);

  // Also update orders in store
  const all = load(ORDERS_KEY, {});
  const profileOrders = all[profileId] || (profileId === "rahul" ? [...ORDERS] : []);
  const idx = profileOrders.findIndex(o => o.id === orderId);
  if (idx >= 0) {
    profileOrders[idx] = { ...profileOrders[idx], moodScore:score, moodTime, moodNote };
  }
  all[profileId] = profileOrders;
  save(ORDERS_KEY, all);
}

// ─── Get orders with ratings merged ──────────────────────────────────────────
export function getOrdersWithRatings(profileId) {
  const ratings = load(RATINGS_KEY, {})[profileId] || {};
  const orders  = getOrdersForProfile(profileId);
  return orders.map(o => {
    const r = ratings[o.id];
    return r ? { ...o, moodScore:r.score, moodTime:r.moodTime, moodNote:r.moodNote } : o;
  });
}

// ─── Save / get weekly AI insight ────────────────────────────────────────────
export function getInsight(profileId, ratedCount = 0) {
  const all = load(INSIGHTS_KEY, {});
  const cached = all[profileId];
  if (!cached) return null;
  // Invalidate if: older than 24h OR ratedCount has grown by 3+ since last generation
  const tooOld = (Date.now() - cached.savedAt) > 24 * 60 * 60 * 1000;
  const dataChanged = ratedCount > 0 && cached.ratedAtCount !== undefined && (ratedCount - cached.ratedAtCount) >= 3;
  if (tooOld || dataChanged) return null;
  return cached;
}
export function saveInsight(profileId, insight, ratedCount = 0) {
  const all = load(INSIGHTS_KEY, {});
  all[profileId] = { ...insight, savedAt: Date.now(), ratedAtCount: ratedCount };
  save(INSIGHTS_KEY, all);
}

// ─── Add a new order for a profile ───────────────────────────────────────────
export function addOrder(profileId, order) {
  const all = load(ORDERS_KEY, {});
  const base = all[profileId] || (profileId === "rahul" ? [...ORDERS] : []);
  all[profileId] = [order, ...base];
  save(ORDERS_KEY, all);
}

// ─── Body signals — sleep, stress, exercise per day ──────────────────────────
const SIGNALS_KEY = "bos_signals_v2"; // { profileId: { "2024-01-15": {sleep, stress, exercise, note} } }

export function saveBodySignals(profileId, signals) {
  // signals: { sleep: 1-5, stress: 1-3, exercise: bool, note: string }
  const all  = load(SIGNALS_KEY, {});
  const date = new Date().toISOString().split("T")[0];
  if (!all[profileId]) all[profileId] = {};
  all[profileId][date] = { ...signals, recordedAt: Date.now() };
  save(SIGNALS_KEY, all);
}

export function getTodaySignals(profileId) {
  const date = new Date().toISOString().split("T")[0];
  return load(SIGNALS_KEY, {})[profileId]?.[date] || null;
}

export function getSignalsHistory(profileId, days = 14) {
  const all = load(SIGNALS_KEY, {})[profileId] || {};
  const result = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const key = d.toISOString().split("T")[0];
    if (all[key]) result.push({ date: key, ...all[key] });
  }
  return result;
}

// ─── Morning rating prompt — track which orders need rating ──────────────────
const PROMPTED_KEY = "bos_prompted_v2"; // { profileId: [orderId, ...] }

export function markRatingPrompted(profileId, orderId) {
  const all = load(PROMPTED_KEY, {});
  if (!all[profileId]) all[profileId] = [];
  if (!all[profileId].includes(orderId)) all[profileId].push(orderId);
  save(PROMPTED_KEY, all);
}

export function getUnpromptedOrders(profileId, orders) {
  const prompted = load(PROMPTED_KEY, {})[profileId] || [];
  const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
  return orders.filter(o =>
    !o.moodScore &&
    !prompted.includes(o.id) &&
    new Date(o.date) >= yesterday
  );
}
