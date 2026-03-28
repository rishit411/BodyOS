# BodyOS — AI Nutrition Intelligence for Zomato & Swiggy
Vercel - https://body-os-ashy.vercel.app/

> **The layer Zomato and Swiggy will never build.**  
> Zomato optimises for the order. BodyOS optimises for how you feel the morning after.

BodyOS is a mobile-first AI nutrition system demonstrating what a genuinely intelligent food layer looks like — one that connects what you ordered to how you felt, and uses that feedback loop to get sharper over time.

Built with **React 18 + Vite + Google Gemini**. No backend. No database. No questionnaire. Everything is inferred from order history and mood ratings.

---

## The core thesis

Zomato and Swiggy have 100M+ users, collaborative filtering, delivery infrastructure, and payment rails. They will never build what this system does — because their incentive is structurally opposite. They make money when you order more. We tell you when not to order something.

The data proves why this matters. Across 6 months of Rahul's order history:

- **Late-night orders** (after 10pm): avg **1.62/5** morning mood · 26 orders
- **Early orders** (before 9pm): avg **4.35/5** morning mood · 83 orders
- That's a **2.73-point gap** — from *when* you order, not *what* you order
- **High-sodium restaurants**: avg **1.93/5** · **Low-sodium**: avg **4.92/5** — a **2.99-point gap**
- **Behrouz Biryani** late-night: avg **1.1/5** across 17 orders. Every single time.

The feedback loop is the product. Every mood rating makes the model sharper. After 50 ratings it knows you better than you know yourself.

---

## Features

### The moat — what Zomato cannot build

**Pre-order mood prediction**  
Before you confirm an order, BodyOS shows: *"⚠ Tomorrow: 1.3/5 predicted · 94% confidence · 8 similar situations."* Computed from your own verified mood data — same restaurant, same time pattern, same sodium level. Body signals (sleep, stress) adjust the score. No other food app does this because no other food app has the feedback loop.

**Body signals × food correlation**  
After logging sleep and stress each morning, the system cross-references with food mood scores: *"Sleep quality shifts your food mood by 1.4 points. Good sleep nights: 4.2/5 food mood. Poor sleep: 2.8/5."* The same biryani at 11pm hits differently after 4 hours of sleep than after 8. Nobody models this.

**Household compatibility**  
Select any dish and tap "Check for all profiles" — simultaneously checks Priya's vegetarian restriction, Mom's diabetic profile (flags high-sugar dishes), and Rahul's sodium sensitivity. Returns per-person ✅/❌ with specific issues and alternative suggestions.

**Morning briefing**  
Between 6–11am, an AI-generated briefing appears: what last night's food means for today's energy, how sleep quality affects the recommendation, current AQI impact, and the specific breakfast dish from your highest-rated history.

**Post-rating follow-up**  
Rate 1–2/5 and a card immediately appears: *"Here's what likely happened — Behrouz averages 1.4/5 across your 17 orders. For tomorrow: Sattviko (4.9/5) is your most reliable recovery meal."* The highest-signal moment in the product — when the user just confirmed they feel terrible — gets the most useful response.

---

### Complete feature list

| Feature | Description |
|---|---|
| 🫀 **Conversational AI** | Chat with full 6-month mood history as context. Body signals, AQI, time-of-day, day-of-week patterns in every Gemini prompt. History persists across turns. |
| 🌬️ **Live AQI per person** | Per-GPS live AQI from Open-Meteo. Rahul in Connaught Place, Mom in Gurgaon — different readings, different recommendations. Clinical-grade nutrient analysis citing PM2.5 and NO₂ pathways. |
| 📷 **Dish scan** | Photo scan via Gemini Vision + inline menu analysis. Macros, sodium gauge, AQI conflict detection, personal mood history, pre-order prediction on every dish. |
| 📅 **Week forecast** | AI-written day-by-day plan from day-of-week mood averages. Risk days flagged. Budget weeks detected. Personality report from full history. |
| 📋 **Order history** | 127 orders filterable by mood. Restaurant rankings, dish-level scores (30 dishes), timing gap analysis, body signals correlation tab. |
| 💤 **Body check-in** | 10-second morning check-in (sleep quality, stress, exercise). Drives the opening message, AQI recommendations, weekly plan, and prediction adjustments. |
| ⚡ **Nudge rules** | 5 pattern-based rules with expandable explanations and "try instead" dish suggestions: sodium streak, Behrouz cycle, late-night pattern, low variety, wholesome streak. |
| 👨‍👩‍👧 **Multi-profile** | Rahul (me), Priya (partner, vegetarian), Mom (family, diabetic, Gurgaon). Each gets their own AQI, recommendations, and compatibility checks. |
| 🔑 **API error detection** | When the Gemini key fails silently, the topbar turns red: "⚠ Key invalid." |

---

## Tech stack

```
React 18          UI framework
Vite 5            Build tool and dev server
Google Gemini     gemini-1.5-flash for AI responses, Vision, and JSON mode
Open-Meteo API    Live weather + AQI per GPS coordinate (free, no key needed)
localStorage      All persistence — no backend, no auth, no server
Pure CSS          Custom properties, no UI library, ~200 lines
```

**No backend. No database. No auth. No build-time secrets.**  
The Gemini key is entered by the user in the UI and stored in their browser's localStorage. Open-Meteo requires no key.

---

## Project structure

```
src/
├── App.jsx                    # Root: profiles, AQI fetch, morning flows, nav
│
├── pages/
│   ├── EatScreen.jsx          # Conversational AI with mood history context
│   ├── AQIScreen.jsx          # Live AQI gauge, pollutant analysis, immunity dishes
│   ├── ScanScreen.jsx         # Photo scan + menu analysis + household compatibility
│   ├── WeeklyPlanner.jsx      # Week forecast + AI personality report
│   └── HistoryScreen.jsx      # Order history, patterns, body signals correlation
│
├── components/
│   ├── BodyCheckIn.jsx        # Morning sleep/stress/exercise check-in sheet
│   ├── ConditionsBar.jsx      # Live strip: person, time, AQI, body signals
│   ├── ProfileSwitcher.jsx    # Multi-profile dropdown
│   └── ApiModal.jsx           # Gemini key management
│
├── utils/
│   ├── aiEngine.js            # All Gemini calls + deterministic fallbacks (1,005 lines)
│   ├── inferProfile.js        # Profile inference engine — no questionnaire (596 lines)
│   ├── profileStore.js        # localStorage persistence for all state
│   └── timeContext.js         # Time slots, device context, body state
│
└── data/
    └── dummyData.js           # 127 orders · 8 restaurants · 5 nudge rules · 12 weeks
```

---

## The inference engine

`inferProfile.js` infers everything from order history — no questionnaire required.

| Function | What it computes |
|---|---|
| `inferDietType` | Vegetarian / vegan / non-veg from item names |
| `inferSensitivities` | Sodium, late-night, heavy meals — from mood score gaps across categories |
| `inferGoal` | Energy / sleep / budget / health — from mood note keywords and spend patterns |
| `detectNutritionalGaps` | Missing Vitamin C, probiotics, fibre, protein in the recent 14 orders |
| `computeDishLevelScores` | Per-dish mood averages for the 30 dishes ordered 3+ times |
| `computeMoodCorrelations` | Per-restaurant mood averages with actual user notes |
| `computeTrends` | Week-over-week mood, calories, sodium count, late-night count |
| `buildPreOrderPrediction` | Predicts tomorrow's mood before an order is confirmed |
| `predictWeekPatterns` | Day-of-week mood averages → risk days for next 7 days |
| `computeBodyFoodCorrelations` | Sleep/stress/exercise × food mood — cross-referenced by date |

---

## The AI engine

`aiEngine.js` — 13 exported functions, every one with a complete deterministic fallback.

**`buildEnrichedContext`** — The Gemini system prompt (~1,200 characters) containing:
- Full restaurant mood history with actual user notes
- Dish-level scores for 30+ dishes
- Late vs early timing gap cited as exact numbers
- Today's day-of-week mood pattern
- Body signals (sleep quality, stress level, exercise)
- Live AQI + pollutant levels
- Week number + budget context
- Strict citation rules: must say *"based on your 8 Behrouz ratings averaging 1.4/5"* — never generic health advice

| Function | When it fires |
|---|---|
| `getEatRecommendation` | Every chat message. History persists across turns. |
| `getMorningBriefing` | 6–11am, once per day per profile |
| `getAQIDishRecommendations` | AQI tab load + every 10-minute refresh |
| `generateWeeklyInsight` | Week plan tab — personality report from full history |
| `generateWeeklyPlan` | Week plan tab — day-by-day AI forecast |
| `getHouseholdCompatibility` | "Check for all profiles" button in scan modal |
| `getLowRatingInsight` | Immediately after any 1–2/5 rating |
| `getProactiveSuggestion` | On app load per profile — body signals aware |
| `scanDishPhoto` | Photo uploaded in scan tab (Gemini Vision) |
| `buildPreOrderPrediction` | On dish chip render — deterministic, no API call |

**Model cascade:** `gemini-1.5-flash` → `gemini-1.5-flash-8b` → `gemini-1.0-pro`. Falls back on any error. If all fail, the deterministic fallback from mood data is returned — the app never breaks or shows an empty state.

---

## The data model

### 8 restaurants with full per-dish nutrition

| Restaurant | Platform | Sodium level | Avg cal | Mood avg |
|---|---|---|---|---|
| 🥗 Nourish You | Zomato only | Low | 310 | **5.0 / 5** |
| 🌿 Sattviko | Both | Low | 390 | **4.9 / 5** |
| 🫙 Wholesome by Bharat | Swiggy only | Low | 420 | **4.8 / 5** |
| 🍜 The Good Bowl | Zomato only | Medium | 440 | 4.0 / 5 |
| 🌯 Fassos | Both | Medium | 520 | 3.5 / 5 |
| 🍛 Pind Balluchi | Both | High | 820 | 2.5 / 5 |
| 🥡 Mainland China | Both | Very high | 720 | 2.0 / 5 |
| 🫕 Behrouz Biryani | Both | Very high | 960 | **1.4 / 5** |

Each dish has: `cal`, `sodium`, `protein`, `carbs`, `fat`, `fiber`, `sugar`, `allergens[]`, `tags[]`.

### 127 orders across 6 months

Every order has: date, time, items, calories, amount, mood score (1–5), when rated (morning / afternoon), free-text mood note. **97% rated.**

Key patterns built into the data:
- Behrouz late-night → always 1–2/5 ("groggy", "couldn't get out of bed", "terrible headache")
- Sattviko / Nourish You → always 4–5/5 ("sharp", "focused", "light", "great energy")
- Pind Balluchi at lunch → 2/5 afternoon ("afternoon slump was real")
- Week 3–4: spend drops ~35%, lighter orders — salary cycle detected
- Tuesdays historically worst day (2.9/5), Sundays best (4.1/5)

### 3 profiles

| Profile | Location | Notes |
|---|---|---|
| **Rahul** (me, 28) | Connaught Place, Delhi | 127 orders. Sodium-sensitive, late-night sensitive. Non-veg. |
| **Priya** (partner, 26) | Connaught Place, Delhi | Vegetarian. Energy goal. Avoids spicy food. No orders yet. |
| **Mom** (family, 55) | Gurgaon, Haryana | Diabetic. Vegetarian. No late meals. Gets Gurgaon AQI. |

---

## Getting started

### Prerequisites

- **Node.js v18+** — [nodejs.org](https://nodejs.org)
- A modern browser — Chrome recommended

### Install and run

```bash
# 1. Clone
git clone https://github.com/yourusername/bodyos.git
cd bodyos

# 2. Install
npm install

# 3. Run
npm run dev
```

Open **http://localhost:5173** in Chrome.

### View as a mobile app

BodyOS is designed for mobile. In Chrome:

1. `Cmd + Option + I` — open DevTools
2. Click the **phone icon** (Toggle device toolbar) in the top-left of DevTools
3. Select **iPhone 14 Pro** from the device dropdown
4. Refresh with `Cmd + R`

### Add a Gemini API key

The app works fully without a key — every AI feature has a deterministic fallback from the mood data. With a key you get live Gemini responses, morning briefings, photo scanning, and personalised weekly reports.

1. Go to **[aistudio.google.com](https://aistudio.google.com)** → Get API key → Create API key
2. It's **free**. No billing required. Hundreds of requests per day on the free tier.
3. In the app, tap **+ Gemini key** in the top-right corner
4. Paste and save — the button turns green: **✦ AI on**

> Keys are stored in `localStorage` only. Never sent anywhere except directly to the Google Gemini API from your browser.

### Build for production

```bash
npm run build
# Output in dist/ — ready to deploy to Vercel, Netlify, or any static host
```

---

## What's intentionally out of scope

Three things remain out of scope because they require native app infrastructure:

**Push notifications** — the morning rating prompt and body check-in rely on the user opening the app. A native app would push these at the right moment. The web version handles this with morning cards that appear when the app is opened.

**Health Connect / Apple Health** — the body signals check-in is a manual 10-second input. A native app would read sleep data directly from the device. The manual check-in is intentional: it creates a moment of conscious engagement with how you actually feel.

**Real order ingestion** — Zomato and Swiggy don't have public APIs. The 127 orders are the richest realistic demo dataset constructable: 6 months, 97% rated, real dish names, real nutritional values, real mood patterns with authentic notes. The entire intelligence layer is architected to receive real order data when a platform integration becomes available.

---

## Why this project

This was built to answer a specific question: *what does a food AI that actually optimises for the person look like, rather than for the platform?*

Zomato's recommendation engine surfaces what you're most likely to buy, not what will make you feel good. They will never build a feature that says "don't order Behrouz tonight — your data shows you'll feel terrible tomorrow morning" because that recommendation reduces orders and revenue.

BodyOS is the opposite incentive structure. It's built entirely around a feedback loop that gets sharper with every rating — with the explicit goal of improving how you feel, not how much you order.

The system works because the feedback loop is tight. Rate an order. Feel the pattern. The model updates. After 50 ratings, BodyOS knows your food-mood patterns better than you do consciously. That compound effect — verified personal data accumulating over time — is the moat that no feature copy can replicate.

---

## License

MIT — use it, fork it, build on it.

---

*React 18 · Vite 5 · Google Gemini · Open-Meteo · ~4,800 lines across 17 files*
