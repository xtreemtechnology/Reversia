// screens/HomeScreen.js
// Redesigned — fresh light look, following the soft-green reference:
// header → headline → ask pill → plan hero → quick tiles →
// today's tasks → glucose → clarity → mood → focus → wins → momentum.

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  Image,
  RefreshControl,
  TouchableOpacity,
  SafeAreaView,
  Platform,
  StatusBar,
} from "react-native";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  BookOpen,
  CaretRight,
  ChartLineUp,
  Check,
  CheckCircle,
  CircleIcon,
  ForkKnife,
  Info,
  Pulse,
  Sparkle,
  TrendUp,
  Trophy,
} from "phosphor-react-native";
import SolarIcon from "../../../components/SolarIcon";
import { useUserLogs } from "../../../hooks/useUserLogs";
import { useUserProfile } from "../../../hooks/useUserProfile";
import GlucoseTrendChart from "../components/GlucoseTrendChart";
import FadeIn from "../components/FadeIn";
import PressScale from "../components/PressScale";
import PlanHeroCard from "../../reversal/components/PlanHeroCard";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../../../config/firebase";
import { getReversalPlan } from "../../reversal/services/reversalService";
import { getFoodById } from "../../food-guide/services/foodGuideService";
import { getDayPlan } from "../../meal-plan/services/mealPlanService";
import { buildFoodSugarSummary } from "../../insights/services/foodSugarService";
import { computeDailyVitality, getAppMode } from "../../../utils/appMode";
import { hapticSuccess, hapticTap } from "../../../utils/haptics";
import { showNotification } from "../../../utils/notificationService";
import {
  getFoodPhoto,
  FOOD_PHOTO_STRIP_IDS,
} from "../../food-guide/foodPhotos";
import { FONTS } from "../../../theme/tokens";
import { useTheme } from "../../../theme/ThemeProvider";
import CompanionBuddy from "../../../components/CompanionBuddy";
import CompanionSpeech from "../../../components/CompanionSpeech";
import CountUp from "../../../components/CountUp";
import PopOnActive from "../../../components/PopOnActive";
import ProgressRing from "../../../components/ProgressRing";
import MoodFace from "../../../components/MoodFace";

// ─────────────────────────────────────────────
// Data helpers — derive everything from logs
// ─────────────────────────────────────────────
/** Convert a Firestore Timestamp / Date / ISO string to a JS Date.
 * Log `createdAt` values arrive as Firestore Timestamps (writers use
 * serverTimestamp()), and `new Date(timestamp)` is Invalid Date — so
 * every date parse below goes through this helper. Same helper as the
 * insights screens. */
function toDate(ts) {
  if (!ts) return null;
  if (ts?.toDate) return ts.toDate();
  if (ts instanceof Date) return ts;
  return new Date(ts);
}

function useDerivedState(logs = [], showGlucose = true) {
  return useMemo(() => {
    const today = new Date();
    const todayStr = today.toDateString();

    const currentWeekStart = new Date(today);
    currentWeekStart.setDate(today.getDate() - 6);
    currentWeekStart.setHours(0, 0, 0, 0);

    const previousWeekStart = new Date(today);
    previousWeekStart.setDate(today.getDate() - 13);
    previousWeekStart.setHours(0, 0, 0, 0);

    const currentWeekEnd = new Date(today);
    currentWeekEnd.setHours(23, 59, 59, 999);

    const previousWeekEnd = new Date(currentWeekStart);
    previousWeekEnd.setMilliseconds(-1);

    const getLogDate = (log) => toDate(log?.createdAt);

    const getWaterGlasses = (log) => {
      if (typeof log?.glasses === "number") return log.glasses;
      if (typeof log?.liters === "number") {
        return Math.max(1, Math.round(log.liters / 0.25));
      }
      return 1;
    };

    const isHydrationLog = (log) =>
      log?.category === "water" || log?.category === "hydration";

    const getWindow = (date) => {
      if (!date) return null;
      if (date >= currentWeekStart && date <= currentWeekEnd) return "current";
      if (date >= previousWeekStart && date <= previousWeekEnd)
        return "previous";
      return null;
    };

    const formatTime = (value) => {
      const date = toDate(value);
      if (!date || Number.isNaN(date.getTime())) return null;
      return date.toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      });
    };

    const todayLogs = logs.filter((l) => {
      const d = toDate(l?.createdAt);
      return d && d.toDateString() === todayStr;
    });

    // Body check
    const bodyCheckToday = todayLogs.some((l) => l?.category === "body_check");

    // Evening reflection: a body check-in logged after 6 PM. A morning
    // check-in counts for "Body Check" only, so this step is only
    // completable in the evening.
    const eveningReflectionDone = todayLogs.some(
      (l) =>
        l?.category === "body_check" && toDate(l?.createdAt)?.getHours() >= 18
    );

    const weekBuckets = {
      current: { hydration: 0, meal: 0, bodyCheck: 0 },
      previous: { hydration: 0, meal: 0, bodyCheck: 0 },
    };

    logs.forEach((log) => {
      const windowName = getWindow(getLogDate(log));
      if (!windowName) return;

      if (isHydrationLog(log)) {
        weekBuckets[windowName].hydration += getWaterGlasses(log);
      }
      if (log?.category === "meal") {
        weekBuckets[windowName].meal += 1;
      }
      if (log?.category === "body_check") {
        weekBuckets[windowName].bodyCheck += 1;
      }
    });

    // Water / hydration
    const waterLogs = todayLogs.filter(isHydrationLog);
    const waterCount = waterLogs.reduce(
      (sum, log) => sum + getWaterGlasses(log),
      0
    );
    const waterGoal = 8;

    // Meals
    const mealLogs = todayLogs.filter((l) => l?.category === "meal");
    const breakfastLogged = mealLogs.some(
      (l) => l?.type?.toLowerCase() === "breakfast"
    );
    const lunchLogged = mealLogs.some(
      (l) => l?.type?.toLowerCase() === "lunch"
    );
    const dinnerLogged = mealLogs.some(
      (l) => l?.type?.toLowerCase() === "dinner"
    );

    // Latest meal (any day)
    const latestMeal = logs.find((l) => l?.category === "meal") || null;

    const latestMealLabel =
      latestMeal?.type || latestMeal?.name || "latest meal";

    const clarity = (() => {
      if (latestMeal && waterCount > 0) {
        return {
          title: `${latestMealLabel} is shaping your day`,
          body: latestMeal?.notes
            ? latestMeal.notes
            : "Your latest meal and hydration logs give the app a real anchor point for the next suggestion.",
          confidenceLabel: "Moderate",
          confidenceLevel: 4,
          patternText: `${latestMealLabel} · recent meal pattern`,
        };
      }

      if (latestMeal) {
        return {
          title: `${latestMealLabel} is shaping your day`,
          body: latestMeal?.notes
            ? latestMeal.notes
            : "Your latest meal log gives the app a real anchor point for the next suggestion.",
          confidenceLabel: "Building",
          confidenceLevel: 3,
          patternText: `${latestMealLabel} · recent meal pattern`,
        };
      }

      if (waterCount > 0) {
        return {
          title: "Hydration is starting to show",
          body: `You logged ${waterCount} glass${
            waterCount !== 1 ? "es" : ""
          } of water today. That helps the app read your energy pattern more accurately.`,
          confidenceLabel: "Building",
          confidenceLevel: Math.min(4, 2 + Math.ceil(waterCount / 3)),
          patternText: `Hydration · ${waterCount} glass${
            waterCount !== 1 ? "es" : ""
          } logged`,
        };
      }

      return {
        title: "Clarity is emerging",
        body: "Your energy levels were noticeably more stable yesterday afternoon. This may be linked to your earlier lunch and improved hydration throughout the morning.",
        confidenceLabel: "Low",
        confidenceLevel: 2,
        patternText: "Pattern detected · 4-day window",
      };
    })();

    // Story progress steps (tailored to mode)
    const storySteps = [
      { label: "Body Check", done: bodyCheckToday },
      showGlucose
        ? {
            label: "Glucose",
            done: todayLogs.some((l) => l?.category === "glucose"),
          }
        : {
            label: "Movement",
            done: todayLogs.some((l) => l?.category === "movement"),
          },
      { label: "Breakfast Logged", done: breakfastLogged },
      { label: "Water Check-In", done: waterCount >= 4 },
      { label: "Lunch", done: lunchLogged },
      { label: "Evening Reflection", done: eveningReflectionDone },
    ];
    const storyCompleted = storySteps.filter((s) => s.done).length;
    const vitality = computeDailyVitality(todayLogs);

    // Data-driven wins
    const wins = [];
    const latestBodyCheck = [...todayLogs]
      .filter((log) => log?.category === "body_check")
      .sort(
        (a, b) =>
          (toDate(b?.createdAt)?.getTime() || 0) -
          (toDate(a?.createdAt)?.getTime() || 0)
      )[0];
    const latestHydration = [...waterLogs].sort(
      (a, b) =>
        (toDate(b?.createdAt)?.getTime() || 0) -
        (toDate(a?.createdAt)?.getTime() || 0)
    )[0];
    const latestBreakfast = [...mealLogs]
      .filter((log) => log?.type?.toLowerCase() === "breakfast")
      .sort(
        (a, b) =>
          (toDate(b?.createdAt)?.getTime() || 0) -
          (toDate(a?.createdAt)?.getTime() || 0)
      )[0];

    if (latestBreakfast) {
      const time = formatTime(latestBreakfast.createdAt);
      wins.push({
        text: time ? `Logged breakfast at ${time}` : "Logged breakfast today",
        when: latestBreakfast.foods?.length
          ? `${latestBreakfast.foods.length} food item${
              latestBreakfast.foods.length === 1 ? "" : "s"
            }`
          : "Breakfast",
      });
    }
    if (latestHydration) {
      const time = formatTime(latestHydration.createdAt);
      wins.push({
        text: time
          ? `Logged ${waterCount} glass${
              waterCount !== 1 ? "es" : ""
            } at ${time}`
          : `Logged ${waterCount} glass${
              waterCount !== 1 ? "es" : ""
            } of water today`,
        when: "Hydration",
      });
    }
    if (latestBodyCheck) {
      const time = formatTime(latestBodyCheck.createdAt);
      wins.push({
        text: time
          ? `Completed a body check-in at ${time}`
          : "Completed a body check-in today",
        when: latestBodyCheck.mood ? `Mood: ${latestBodyCheck.mood}` : "Today",
      });
    }

    // Header subtitle — rotates based on state
    let headerSub = "Your story continues today.";
    if (!bodyCheckToday && !breakfastLogged && waterCount === 0) {
      headerSub = "Here's what your body has been noticing.";
    } else if (storyCompleted >= 5) {
      headerSub = "You've captured most of today — well done.";
    } else if (storyCompleted >= 2) {
      headerSub = `${storyCompleted} moments captured. Keep going.`;
    }

    const momentum = [
      {
        label: "Hydration",
        current: weekBuckets.current.hydration,
        previous: weekBuckets.previous.hydration,
        unit: "glasses",
      },
      {
        label: "Meals logged",
        current: weekBuckets.current.meal,
        previous: weekBuckets.previous.meal,
        unit: "logs",
      },
      {
        label: "Body check-ins",
        current: weekBuckets.current.bodyCheck,
        previous: weekBuckets.previous.bodyCheck,
        unit: "logs",
      },
    ];

    // Food preferences, learned from logged meals: the foods this
    // account logs most, across all history. Only foods logged at
    // least twice count as a preference — a one-off is not a habit.
    const foodCounts = new Map();
    logs.forEach((log) => {
      if (log?.category !== "meal") return;
      (log?.foods || []).forEach((food) => {
        const name = food?.name?.trim();
        if (!name) return;
        foodCounts.set(name, (foodCounts.get(name) || 0) + 1);
      });
    });
    const topFoods = Array.from(foodCounts.entries())
      .filter(([, count]) => count >= 2)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 4)
      .map(([name, count]) => ({ name, count }));

    // The week's one-line takeaway: the biggest mover vs last week,
    // up or down, in plain counts. Null when there is no change and
    // no data — the card already shows the numbers.
    const momentumInsight = getMomentumInsight(momentum);

    return {
      bodyCheckToday,
      // Today's mood and latest check-in identity, for the companion:
      // the buddy reacts when a new check-in lands and mirrors the
      // mood of the day. The id is the stable identity (a fresh fetch
      // returns new Timestamp objects); the ms value bounds recency.
      todayMood: latestBodyCheck?.mood || null,
      latestBodyCheckId: latestBodyCheck?.id || null,
      latestBodyCheckAtMs: toDate(latestBodyCheck?.createdAt)?.getTime() || 0,
      waterCount,
      waterGoal,
      breakfastLogged,
      lunchLogged,
      dinnerLogged,
      latestMeal,
      storySteps,
      storyCompleted,
      vitality,
      wins,
      headerSub,
      clarity,
      momentum,
      momentumInsight,
      topFoods,
      // Visibility gates — these sections stay off Home until there is
      // real data behind them (see the render below).
      hasClarityData: Boolean(latestMeal) || waterCount > 0,
      hasMomentumData: momentum.some(
        (item) => item.current > 0 || item.previous > 0
      ),
    };
  }, [logs, showGlucose]);
}

// ─────────────────────────────────────────────
// Companion speech — what the buddy says, from real data only.
// Priority: a fully done day > today's mood > progress so far >
// time of day. Never an invented pattern, never a medical claim.
// ─────────────────────────────────────────────
function companionMessage({ todayMood, storyCompleted, storyTotal }) {
  if (storyTotal > 0 && storyCompleted >= storyTotal) {
    return "Everything's done today. Well done.";
  }
  if (todayMood === "great") return "Feeling great — love that energy.";
  if (todayMood === "good") return "Feeling good today. Keep it going.";
  if (todayMood === "rough" || todayMood === "low") {
    return "Rough days happen. One gentle step is enough.";
  }
  if (todayMood === "okay") return "Thanks for checking in. Steady does it.";
  if (storyCompleted > 0) {
    return `${storyCompleted} of ${storyTotal} done already — nice.`;
  }
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning — a fresh day. Start small.";
  if (hour < 18) return "Good afternoon — still plenty of day left.";
  return "Good evening — a gentle check-in goes a long way.";
}

// ─────────────────────────────────────────────
// Up next — the daily loop's one clear action.
// ─────────────────────────────────────────────
// Copy for the next action, keyed by the story-step label. The title
// is the short noun, the action is the instruction, the why is the
// user-facing reason (never a medical claim), and the cta is the
// button verb. The water reason names the count, so the helper builds
// it instead of storing it here.
const NEXT_ACTION_COPY = {
  "Body Check": {
    title: "Body check",
    cta: "Check in",
    action: "Take a quick moment to check in with your body.",
    why: "A check-in shows how today is starting.",
  },
  Glucose: {
    title: "Glucose",
    cta: "Log a reading",
    action: "Log a fasting sugar reading.",
    why: "A reading now gives today a starting point to compare against.",
  },
  "Breakfast Logged": {
    title: "Breakfast",
    cta: "Log breakfast",
    action: "Log what you ate this morning — it only takes a moment.",
    why: "A morning meal gives the day a steady start.",
  },
  "Water Check-In": {
    title: "Water",
    cta: "Log a glass of water",
    action: "Log a glass of water.",
  },
  Lunch: {
    title: "Lunch",
    cta: "Log lunch",
    action: "Log what you ate for lunch.",
    why: "A balanced lunch keeps the afternoon steady.",
  },
  "Evening Reflection": {
    title: "Evening reflection",
    cta: "Reflect on the day",
    action: "Take a moment to reflect on how the day went.",
    why: "A quick reflection closes the day out.",
  },
};

// Steps that are only actionable at certain times of day. Evening
// Reflection cannot complete before 6 PM; breakfast is a morning
// step and lunch a midday one, so suggesting them late reads stale.
function isActionableNow(label, hour) {
  if (label === "Evening Reflection") return hour >= 18;
  if (label === "Breakfast Logged") return hour < 12;
  if (label === "Lunch") return hour < 18;
  return true;
}

// The single next action: the first incomplete step that is
// actionable now. If every incomplete step is out of its time
// window, fall back to the first incomplete step — suggesting
// something stale beats claiming the day is done when it is not.
// Returns null only when every step is done.
function getNextAction(storySteps, waterCount) {
  const hour = new Date().getHours();
  const firstIncomplete = storySteps.find((s) => !s.done) || null;
  if (!firstIncomplete) return null;
  const timely =
    storySteps.find((s) => !s.done && isActionableNow(s.label, hour)) ||
    firstIncomplete;
  const copy = NEXT_ACTION_COPY[timely.label];
  const route = TASK_ROUTES[timely.label];
  if (!copy || !route) return null;
  const why =
    timely.label === "Water Check-In"
      ? `You're at ${waterCount} of 4 glasses — one more keeps you on track.`
      : copy.why;
  return { ...copy, why, route };
}

// The week's one-line takeaway from the momentum rows: the biggest
// mover vs last week, up or down, in plain counts. Null when every
// row is unchanged with no data behind it.
function getMomentumInsight(momentum) {
  if (!momentum?.length) return null;
  let best = null;
  let bestDelta = 0;
  momentum.forEach((item) => {
    const delta = item.current - item.previous;
    if (Math.abs(delta) > Math.abs(bestDelta)) {
      best = item;
      bestDelta = delta;
    }
  });
  if (!best || bestDelta === 0) {
    const anyData = momentum.some(
      (item) => item.current > 0 || item.previous > 0
    );
    return anyData ? "Same as last week across the board." : null;
  }
  const direction = bestDelta > 0 ? "up" : "down";
  return `${best.label} ${direction} ${Math.abs(bestDelta)} ${
    best.unit
  } vs last week.`;
}

// ─────────────────────────────────────────────
// Today's suggestion — the next meal from the 7-day plan. The plan
// rotates with the week (Monday is Day 1, Sunday is Day 7), and after
// 8 PM the next meal is tomorrow's breakfast. Pure apart from the
// clock, so the copy is always from the real plan, never invented.
// ─────────────────────────────────────────────
function getTodaysSuggestion(now = new Date()) {
  const hour = now.getHours();
  let day = now.getDay();
  day = day === 0 ? 7 : day; // Monday = 1 .. Sunday = 7
  let slot = hour < 11 ? "breakfast" : hour < 16 ? "lunch" : "dinner";
  let label = "Suggested for today";
  if (hour >= 20) {
    day = day === 7 ? 1 : day + 1;
    slot = "breakfast";
    label = "Suggested for tomorrow";
  }
  const dayPlan = getDayPlan(day);
  const meal = dayPlan?.meals?.find((m) => m.slot === slot) || null;
  if (!meal) return null;
  return {
    label,
    day,
    dayTitle: dayPlan.title,
    slot,
    mealTitle: meal.title,
  };
}

// ─────────────────────────────────────────────
// Today's Tasks — the day's remaining moments as a tappable list, built
// from the same story steps the old ring hero used. Done rows show a
// green check; open rows show where to go next.
// ─────────────────────────────────────────────
const TASK_ROUTES = {
  "Body Check": "BodyCheck",
  Glucose: "GlucoseLog",
  Movement: "Track",
  "Breakfast Logged": "LogMeal",
  "Water Check-In": "LogWater",
  Lunch: "LogMeal",
  "Evening Reflection": "BodyCheck",
};

function TasksList({ storySteps, navigation }) {
  const { colors } = useTheme();
  const tl = makeTl(colors);
  return (
    <View style={tl.card}>
      {storySteps.map((step, i) => {
        const route = TASK_ROUTES[step.label];
        const row = (
          <View style={tl.row}>
            <PopOnActive active={step.done}>
              <View style={[tl.iconBadge, step.done && tl.iconBadgeDone]}>
                {step.done ? (
                  <Check
                    size={15}
                    color={colors.primaryForeground}
                    weight="bold"
                  />
                ) : (
                  <CircleIcon
                    size={15}
                    color={colors.mutedForeground}
                    weight="regular"
                  />
                )}
              </View>
            </PopOnActive>
            <Text style={[tl.label, step.done && tl.labelDone]}>
              {step.label}
            </Text>
            {route && !step.done ? (
              <CaretRight
                size={15}
                color={colors.mutedForeground}
                weight="bold"
              />
            ) : null}
          </View>
        );
        if (!route) {
          return <View key={i}>{row}</View>;
        }
        return (
          <PressScale
            key={i}
            onPress={() => navigation?.navigate(route)}
            accessibilityLabel={step.label}
          >
            {row}
          </PressScale>
        );
      })}
    </View>
  );
}

function makeTl(colors) {
  return StyleSheet.create({
    card: {
      backgroundColor: colors.card,
      borderRadius: 24,
      marginHorizontal: 20,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: colors.border,
      paddingVertical: 6,
      paddingHorizontal: 14,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingVertical: 11,
    },
    iconBadge: {
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: colors.muted,
      alignItems: "center",
      justifyContent: "center",
    },
    iconBadgeDone: {
      backgroundColor: colors.secondary,
    },
    label: {
      fontFamily: FONTS.body,
      fontSize: 14,
      fontWeight: "600",
      color: colors.text,
      flex: 1,
    },
    labelDone: {
      color: colors.mutedForeground,
    },
  });
}
// ─────────────────────────────────────────────
// ③ Clarity Insight Card
// ─────────────────────────────────────────────
function ClarityCard({ clarity }) {
  const { colors } = useTheme();
  const cc = makeCc(colors);
  return (
    <View style={cc.card}>
      <View style={cc.glowTopRight} />
      <View style={cc.glowBottomLeft} />
      <View style={cc.headerRow}>
        <View style={cc.iconBadge}>
          <SolarIcon name="focus-star-bold" size={20} color={colors.primary} />
        </View>
        <View style={cc.headerTextCol}>
          <Text style={cc.title}>{clarity.title}</Text>
          <View style={cc.confidenceRow}>
            <Text style={cc.confidenceLabel}>Confidence</Text>
            <View style={cc.dotRow}>
              {[1, 2, 3, 4, 5].map((d) => (
                <View
                  key={d}
                  style={[cc.dot, d <= clarity.confidenceLevel && cc.dotFilled]}
                />
              ))}
            </View>
            <Text style={cc.confidenceVal}>{clarity.confidenceLabel}</Text>
          </View>
        </View>
      </View>
      <Text style={cc.body}>{clarity.body}</Text>
      <View style={cc.patternChip}>
        <Sparkle
          size={12}
          color={colors.primary}
          weight="duotone"
          style={cc.patternIcon}
        />
        <Text style={cc.patternText}>{clarity.patternText}</Text>
      </View>
    </View>
  );
}

function makeCc(colors) {
  return StyleSheet.create({
    card: {
      backgroundColor: colors.card,
      borderRadius: 28,
      padding: 22,
      marginHorizontal: 20,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: "hidden",
    },
    glowTopRight: {
      position: "absolute",
      top: -20,
      right: -20,
      width: 100,
      height: 100,
      borderRadius: 50,
      backgroundColor: "rgba(139,195,74,0.07)",
    },
    glowBottomLeft: {
      position: "absolute",
      bottom: -20,
      left: -20,
      width: 100,
      height: 100,
      borderRadius: 50,
      backgroundColor: "rgba(139,195,74,0.05)",
    },
    headerRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      marginBottom: 12,
    },
    headerTextCol: { flex: 1 },
    iconBadge: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: "rgba(139,195,74,0.14)",
      alignItems: "center",
      justifyContent: "center",
      marginRight: 14,
      marginTop: 2,
    },
    title: {
      fontFamily: FONTS.display,
      fontSize: 18,
      fontWeight: "700",
      color: colors.text,
      marginBottom: 6,
    },
    confidenceRow: { flexDirection: "row", alignItems: "center", gap: 6 },
    confidenceLabel: {
      fontFamily: FONTS.body,
      fontSize: 11,
      color: colors.mutedForeground,
    },
    dotRow: { flexDirection: "row", gap: 3 },
    dot: {
      width: 7,
      height: 7,
      borderRadius: 4,
      backgroundColor: colors.muted,
      borderWidth: 1,
      borderColor: colors.border,
    },
    dotFilled: { backgroundColor: colors.primary, borderColor: colors.primary },
    confidenceVal: {
      fontFamily: FONTS.body,
      fontSize: 11,
      color: colors.primary,
      fontWeight: "600",
    },
    body: {
      fontFamily: FONTS.body,
      fontSize: 14,
      color: colors.mutedForeground,
      lineHeight: 21,
      marginBottom: 14,
    },
    patternChip: {
      flexDirection: "row",
      alignItems: "center",
      alignSelf: "flex-start",
      backgroundColor: "rgba(139,195,74,0.10)",
      borderRadius: 20,
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderWidth: 1,
      borderColor: "rgba(139,195,74,0.25)",
    },
    patternIcon: { marginRight: 5 },
    patternText: {
      fontFamily: FONTS.body,
      fontSize: 11,
      color: colors.primary,
      fontWeight: "600",
    },
  });
}

// ─────────────────────────────────────────────
// ④ Today's Focus Card
// ─────────────────────────────────────────────
// ─────────────────────────────────────────────
// Up next — the daily loop's one clear action. The card answers three
// questions from real state: what now (the first incomplete step),
// why today (a short user-facing reason), and what is the satisfying
// result (the all-done state). The button takes the user straight to
// the action. The latest meal already has its story told in the
// Clarity card — this card is for what comes next.
// ─────────────────────────────────────────────
function TodaysFocusCard({
  storySteps,
  storyCompleted,
  waterCount,
  navigation,
}) {
  const { colors } = useTheme();
  const tf = makeTf(colors);
  const nextAction = getNextAction(storySteps, waterCount);

  if (!nextAction) {
    return (
      <View style={tf.outer}>
        <View style={tf.headerRow}>
          <CheckCircle size={18} color={colors.primary} weight="fill" />
          <Text style={tf.overline}>ALL DONE</Text>
        </View>
        <Text style={tf.headline}>You&apos;re done for today</Text>
        <Text style={tf.doneBody}>
          {storyCompleted} of {storySteps.length} moments captured — tomorrow
          starts fresh.
        </Text>
      </View>
    );
  }

  return (
    <View style={tf.outer}>
      <View style={tf.headerRow}>
        <SolarIcon name="sun-fog-bold" size={18} color={colors.primary} />
        <Text style={tf.overline}>UP NEXT</Text>
      </View>
      <Text style={tf.headline}>{nextAction.title}</Text>
      <View style={tf.actionBox}>
        <View style={tf.actionLabelRow}>
          <ArrowRight
            size={15}
            color={colors.primary}
            weight="bold"
            style={tf.actionIcon}
          />
          <Text style={tf.actionLabel}>RECOMMENDED ACTION</Text>
        </View>
        <Text style={tf.actionBody}>{nextAction.action}</Text>
      </View>
      <View style={tf.whyBox}>
        <View style={tf.whyRow}>
          <Info
            size={17}
            color={colors.mutedForeground}
            weight="duotone"
            style={tf.whyIcon}
          />
          <View style={tf.whyTextCol}>
            <Text style={tf.whyTitle}>Why this matters</Text>
            <Text style={tf.whyBody}>{nextAction.why}</Text>
          </View>
        </View>
      </View>
      <PressScale
        onPress={() => navigation?.navigate(nextAction.route)}
        style={tf.ctaButton}
        accessibilityRole="button"
        accessibilityLabel={nextAction.cta}
      >
        <Text style={tf.ctaText}>{nextAction.cta}</Text>
      </PressScale>
    </View>
  );
}

function TodaysSuggestion({ navigation }) {
  const { colors } = useTheme();
  const ts = makeTs(colors);
  const suggestion = getTodaysSuggestion();
  if (!suggestion) return null;
  return (
    <View style={ts.outer}>
      <View style={ts.headerRow}>
        <ForkKnife size={18} color={colors.primary} weight="duotone" />
        <Text style={ts.overline}>{suggestion.label.toUpperCase()}</Text>
      </View>
      <Text style={ts.mealTitle}>{suggestion.mealTitle}</Text>
      <Text style={ts.dayLine}>
        Day {suggestion.day} · {suggestion.dayTitle} ·{" "}
        {suggestion.slot.charAt(0).toUpperCase() + suggestion.slot.slice(1)}
      </Text>
      <PressScale
        onPress={() => navigation?.navigate("Plan", { screen: "MealPlan" })}
        style={ts.planButton}
        accessibilityRole="button"
        accessibilityLabel="See the full meal plan"
      >
        <Text style={ts.planButtonText}>See the full plan</Text>
      </PressScale>
    </View>
  );
}

function makeTs(colors) {
  return StyleSheet.create({
    outer: {
      backgroundColor: colors.card,
      borderRadius: 28,
      padding: 20,
      marginHorizontal: 20,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: colors.border,
    },
    headerRow: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
    overline: {
      fontFamily: FONTS.body,
      fontSize: 11,
      fontWeight: "700",
      color: colors.primary,
      letterSpacing: 0.6,
      marginLeft: 8,
    },
    mealTitle: {
      fontFamily: FONTS.display,
      fontSize: 20,
      fontWeight: "700",
      color: colors.text,
      lineHeight: 26,
      marginBottom: 6,
    },
    dayLine: {
      fontFamily: FONTS.body,
      fontSize: 13,
      color: colors.mutedForeground,
      lineHeight: 19,
      marginBottom: 12,
    },
    planButton: {
      backgroundColor: colors.muted,
      borderRadius: 14,
      paddingVertical: 12,
      alignItems: "center",
    },
    planButtonText: {
      fontFamily: FONTS.body,
      fontSize: 14,
      fontWeight: "700",
      color: colors.text,
    },
  });
}

function makeTf(colors) {
  return StyleSheet.create({
    outer: {
      backgroundColor: colors.card,
      borderRadius: 28,
      padding: 20,
      marginHorizontal: 20,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: colors.border,
    },
    headerRow: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
    overline: {
      fontFamily: FONTS.body,
      fontSize: 11,
      fontWeight: "700",
      color: colors.primary,
      letterSpacing: 1.2,
      textTransform: "uppercase",
      marginLeft: 8,
    },
    headline: {
      fontFamily: FONTS.display,
      fontSize: 22,
      fontWeight: "700",
      color: colors.text,
      lineHeight: 30,
      letterSpacing: -0.3,
      marginBottom: 14,
    },
    actionBox: {
      backgroundColor: "rgba(139,195,74,0.08)",
      borderRadius: 14,
      padding: 14,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: "rgba(139,195,74,0.20)",
    },
    actionLabelRow: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 6,
    },
    actionIcon: { marginRight: 7 },
    actionLabel: {
      fontFamily: FONTS.body,
      fontSize: 11,
      fontWeight: "700",
      color: colors.primary,
      letterSpacing: 0.6,
    },
    actionBody: {
      fontFamily: FONTS.body,
      fontSize: 13,
      color: colors.text,
      lineHeight: 19,
      opacity: 0.85,
    },
    whyBox: {
      backgroundColor: colors.muted,
      borderRadius: 14,
      padding: 13,
    },
    whyRow: { flexDirection: "row", alignItems: "flex-start" },
    whyIcon: { marginRight: 9, marginTop: 1 },
    whyTextCol: { flex: 1 },
    whyTitle: {
      fontFamily: FONTS.display,
      fontSize: 13,
      fontWeight: "700",
      color: colors.text,
      marginBottom: 4,
    },
    whyBody: {
      fontFamily: FONTS.body,
      fontSize: 13,
      color: colors.mutedForeground,
      lineHeight: 19,
    },
    doneBody: {
      fontFamily: FONTS.body,
      fontSize: 14,
      color: colors.mutedForeground,
      lineHeight: 21,
    },
    ctaButton: {
      backgroundColor: colors.primary,
      borderRadius: 16,
      paddingVertical: 14,
      alignItems: "center",
      marginTop: 12,
    },
    ctaText: {
      fontFamily: FONTS.body,
      fontSize: 16,
      fontWeight: "700",
      color: colors.primaryForeground,
    },
  });
}

// ─────────────────────────────────────────────
// Quick tiles — three in a row, like the reference's Math Solver /
// Give Answer / Textbooks. Each opens a real flow: log a meal, the
// Food Guide, or a glucose check.
// ─────────────────────────────────────────────
function QuickActions({ navigation, showGlucose = true }) {
  const { colors } = useTheme();
  const qa = makeQa(colors);
  const tiles = [
    {
      Icon: ForkKnife,
      label: "Log Meal",
      onPress: () => navigation?.navigate("LogMeal"),
    },
    {
      Icon: BookOpen,
      label: "Food Guide",
      onPress: () => navigation?.navigate("Foods"),
    },
    showGlucose
      ? {
          Icon: Pulse,
          label: "Check Sugar",
          onPress: () => navigation?.navigate("GlucoseLog"),
        }
      : {
          Icon: TrendUp,
          label: "Workout",
          onPress: () => navigation?.navigate("Track"),
        },
  ];

  return (
    <View style={qa.row}>
      {tiles.map((tile) => {
        const TileIcon = tile.Icon;
        return (
          <PressScale
            key={tile.label}
            style={qa.card}
            onPress={tile.onPress}
            accessibilityLabel={tile.label}
          >
            <View style={qa.iconBadge}>
              <TileIcon size={24} color={colors.secondary} weight="duotone" />
            </View>
            <Text style={qa.label}>{tile.label}</Text>
          </PressScale>
        );
      })}
    </View>
  );
}

function makeQa(colors) {
  return StyleSheet.create({
    row: {
      flexDirection: "row",
      gap: 12,
      paddingHorizontal: 20,
      marginBottom: 16,
    },
    card: {
      flex: 1,
      backgroundColor: colors.card,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: colors.border,
      paddingVertical: 18,
      alignItems: "center",
      gap: 10,
    },
    iconBadge: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: colors.muted,
      alignItems: "center",
      justifyContent: "center",
    },
    label: {
      fontFamily: FONTS.display,
      fontSize: 13,
      fontWeight: "700",
      color: colors.text,
      textAlign: "center",
    },
  });
}
// ─────────────────────────────────────────────
// ⑥ Recent Wins — data-driven
// ─────────────────────────────────────────────
// Only ever rendered when wins.length > 0 (HomeScreen gates it) —
// there is no empty state here by design: the section appears
// when the first real win arrives.
function RecentWins({ wins }) {
  const { colors } = useTheme();
  const rw = makeRw(colors);
  const subtitle =
    wins.length === 1
      ? "1 real win pulled from your logs"
      : `${wins.length} real wins pulled from your logs`;

  return (
    <View style={rw.card}>
      <View style={rw.headerRow}>
        <View style={rw.iconBadge}>
          <Trophy size={18} color={colors.primary} weight="duotone" />
        </View>
        <View>
          <Text style={rw.title}>Recent Wins</Text>
          <Text style={rw.subtitle}>{subtitle}</Text>
        </View>
      </View>
      {wins.map((w, i) => (
        <View key={i} style={rw.winRow}>
          <View style={rw.timelineCol}>
            <View style={rw.dot} />
            {i < wins.length - 1 && <View style={rw.line} />}
          </View>
          <View style={rw.winTextCol}>
            <Text style={rw.winText}>{w.text}</Text>
            <Text style={rw.winWhen}>{w.when}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

function makeRw(colors) {
  return StyleSheet.create({
    card: {
      backgroundColor: colors.card,
      borderRadius: 28,
      padding: 22,
      marginHorizontal: 20,
      marginBottom: 24,
      borderWidth: 1,
      borderColor: colors.border,
    },
    headerRow: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 20,
      gap: 12,
    },
    iconBadge: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: "rgba(139,195,74,0.12)",
      alignItems: "center",
      justifyContent: "center",
    },
    title: {
      fontFamily: FONTS.display,
      fontSize: 16,
      fontWeight: "700",
      color: colors.text,
    },
    subtitle: {
      fontFamily: FONTS.body,
      fontSize: 12,
      color: colors.mutedForeground,
      marginTop: 2,
    },
    winRow: { flexDirection: "row", alignItems: "flex-start" },
    timelineCol: { width: 20, alignItems: "center", marginRight: 14 },
    dot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.primary,
      marginTop: 5,
    },
    line: {
      width: 1.5,
      flex: 1,
      backgroundColor: "rgba(139,195,74,0.25)",
      marginTop: 4,
      minHeight: 22,
    },
    winTextCol: { flex: 1, paddingBottom: 18 },
    winText: {
      fontFamily: FONTS.body,
      fontSize: 14,
      color: colors.text,
      fontWeight: "500",
      lineHeight: 20,
    },
    winWhen: {
      fontFamily: FONTS.body,
      fontSize: 11,
      color: colors.mutedForeground,
      marginTop: 3,
    },
  });
}

// ─────────────────────────────────────────────
// ⑦ Weekly Momentum
// ─────────────────────────────────────────────
// Only ever rendered when there is data (HomeScreen gates it) —
// there is no empty state here by design: the section appears
// when this week or last week has logged activity.
function WeeklyMomentum({ momentum, insight }) {
  const { colors } = useTheme();
  const wm = makeWm(colors);
  return (
    <View style={wm.card}>
      <View style={wm.headerRow}>
        <View style={wm.iconBadge}>
          <TrendUp size={18} color={colors.primary} weight="bold" />
        </View>
        <View>
          <Text style={wm.title}>Weekly Momentum</Text>
          <Text style={wm.subtitle}>Compared to last week</Text>
        </View>
      </View>
      {momentum.map((item, index) => {
        const delta = item.current - item.previous;
        const deltaColor = delta >= 0 ? colors.primary : colors.destructive;
        const deltaLabel =
          item.previous === 0
            ? item.current > 0
              ? `New this week · ${item.current} ${item.unit}`
              : `No ${item.unit} last week`
            : `${delta >= 0 ? "+" : ""}${delta} vs last week`;

        return (
          <View
            key={item.label}
            style={[
              wm.trendRow,
              index < momentum.length - 1 && wm.trendRowBorder,
            ]}
          >
            <Text style={wm.trendLabel}>{item.label}</Text>
            <View style={wm.trendRight}>
              <CountUp
                value={item.current}
                suffix={` ${item.unit}`}
                style={wm.trendCurrent}
              />
              {delta >= 0 ? (
                <ArrowUp
                  size={12}
                  color={deltaColor}
                  weight="bold"
                  style={wm.trendArrow}
                />
              ) : (
                <ArrowDown
                  size={12}
                  color={deltaColor}
                  weight="bold"
                  style={wm.trendArrow}
                />
              )}
              <Text style={[wm.trendDelta, { color: deltaColor }]}>
                {deltaLabel}
              </Text>
            </View>
          </View>
        );
      })}
      {insight ? (
        <>
          <View style={wm.insightDivider} />
          <Text style={wm.insight}>{insight}</Text>
        </>
      ) : null}
    </View>
  );
}

function makeWm(colors) {
  return StyleSheet.create({
    card: {
      backgroundColor: colors.card,
      borderRadius: 28,
      padding: 22,
      marginHorizontal: 20,
      marginBottom: 32,
      borderWidth: 1,
      borderColor: colors.border,
    },
    headerRow: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 18,
      gap: 12,
    },
    iconBadge: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: "rgba(139,195,74,0.12)",
      alignItems: "center",
      justifyContent: "center",
    },
    title: {
      fontFamily: FONTS.display,
      fontSize: 16,
      fontWeight: "700",
      color: colors.text,
    },
    subtitle: {
      fontFamily: FONTS.body,
      fontSize: 12,
      color: colors.mutedForeground,
      marginTop: 2,
    },
    trendRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingVertical: 13,
    },
    trendRowBorder: {
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    trendLabel: {
      fontFamily: FONTS.body,
      fontSize: 14,
      color: colors.text,
      fontWeight: "500",
    },
    trendRight: { flexDirection: "row", alignItems: "center" },
    trendCurrent: {
      fontFamily: FONTS.body,
      fontSize: 12,
      color: colors.text,
      fontWeight: "600",
      marginRight: 6,
    },
    trendArrow: { marginRight: 3 },
    trendDelta: {
      fontFamily: FONTS.body,
      fontSize: 14,
      fontWeight: "700",
    },
    insightDivider: {
      height: 1,
      backgroundColor: colors.border,
      marginTop: 16,
      marginBottom: 12,
    },
    insight: {
      fontFamily: FONTS.body,
      fontSize: 14,
      color: colors.text,
      lineHeight: 20,
    },
  });
}

// ─────────────────────────────────────────────
// From the Food Guide — horizontal photo strip of guide foods that have
// a real photo. Tapping a card opens that food in the Food Guide. The
// "Logged often" row underneath is preference learning: the foods this
// account actually logs most, counted from the meal logs.
// ─────────────────────────────────────────────
function FoodGuideStrip({ navigation, topFoods }) {
  const { colors } = useTheme();
  const fg = makeFg(colors);
  const foods = FOOD_PHOTO_STRIP_IDS.map((id) => getFoodById(id)).filter(
    Boolean
  );
  if (!foods.length) return null;
  return (
    <View style={fg.section}>
      <View style={fg.headerRow}>
        <Text style={fg.title}>From the Food Guide</Text>
        <TouchableOpacity
          onPress={() => navigation?.navigate("Foods")}
          activeOpacity={0.7}
        >
          <Text style={fg.viewAll}>View All</Text>
        </TouchableOpacity>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={fg.strip}
      >
        {foods.map((food) => {
          const photo = getFoodPhoto(food.id);
          const badgeColor =
            food.rating === "safe"
              ? colors.success
              : food.rating === "caution"
              ? colors.warning
              : colors.destructive;
          return (
            <PressScale
              key={food.id}
              style={fg.card}
              onPress={() =>
                navigation?.navigate("Foods", {
                  screen: "FoodDetail",
                  params: { foodId: food.id },
                })
              }
              accessibilityLabel={`${food.name}, rated ${food.rating}`}
            >
              {photo ? (
                <Image
                  source={photo}
                  style={fg.photo}
                  resizeMode="cover"
                  accessibilityLabel={`Photo of ${food.name}`}
                />
              ) : null}
              <View style={fg.body}>
                <Text style={fg.name} numberOfLines={1}>
                  {food.name}
                </Text>
                <View
                  style={[fg.badge, { backgroundColor: `${badgeColor}1F` }]}
                >
                  <Text style={[fg.badgeText, { color: badgeColor }]}>
                    {food.rating.charAt(0).toUpperCase() + food.rating.slice(1)}
                  </Text>
                </View>
              </View>
            </PressScale>
          );
        })}
      </ScrollView>
      {topFoods?.length > 0 ? (
        <View style={fg.oftenRow}>
          <Text style={fg.oftenLabel}>LOGGED OFTEN</Text>
          <View style={fg.oftenChips}>
            {topFoods.map((food) => (
              <View key={food.name} style={fg.oftenChip}>
                <Text style={fg.oftenChipText} numberOfLines={1}>
                  {food.name} ×{food.count}
                </Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}

function makeFg(colors) {
  return StyleSheet.create({
    section: { marginBottom: 32 },
    headerRow: {
      flexDirection: "row",
      alignItems: "baseline",
      justifyContent: "space-between",
      paddingHorizontal: 22,
      marginBottom: 14,
      marginTop: 4,
    },
    title: {
      fontFamily: FONTS.display,
      fontSize: 18,
      fontWeight: "700",
      color: colors.text,
    },
    viewAll: {
      fontFamily: FONTS.body,
      fontSize: 13,
      fontWeight: "600",
      color: colors.mutedForeground,
    },
    strip: {
      paddingHorizontal: 20,
      gap: 12,
    },
    card: {
      width: 160,
      backgroundColor: colors.card,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: "hidden",
    },
    photo: {
      width: "100%",
      height: 110,
    },
    body: {
      padding: 12,
      gap: 8,
    },
    name: {
      fontFamily: FONTS.display,
      fontSize: 14,
      fontWeight: "700",
      color: colors.text,
    },
    badge: {
      borderRadius: 999,
      paddingVertical: 5,
      paddingHorizontal: 10,
      alignSelf: "flex-start",
    },
    badgeText: {
      fontFamily: FONTS.body,
      fontSize: 11,
      fontWeight: "700",
    },
    oftenRow: { paddingHorizontal: 22, marginTop: 16 },
    oftenLabel: {
      fontFamily: FONTS.body,
      fontSize: 11,
      fontWeight: "700",
      color: colors.mutedForeground,
      letterSpacing: 0.6,
      marginBottom: 8,
    },
    oftenChips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    oftenChip: {
      backgroundColor: colors.muted,
      borderRadius: 999,
      paddingVertical: 7,
      paddingHorizontal: 12,
      maxWidth: "100%",
    },
    oftenChipText: {
      fontFamily: FONTS.body,
      fontSize: 13,
      fontWeight: "600",
      color: colors.text,
    },
  });
}

// ─────────────────────────────────────────────
// Theme colors passed to chart components
// ─────────────────────────────────────────────
function makeHomeColors(colors) {
  return {
    card: colors.card,
    border: colors.border,
    text: colors.text,
    textMuted: colors.mutedForeground,
    accent: colors.primary,
    green: colors.primary,
    amber: colors.warning,
    red: colors.destructive,
    background: colors.background,
  };
}

// ─────────────────────────────────────────────
// Root HomeScreen — fresh reference layout:
// header → headline → ask pill → plan hero → quick tiles →
// today's tasks → glucose → clarity → mood → focus → wins → momentum.
// ─────────────────────────────────────────────
export default function HomeScreen({ navigation }) {
  const { colors } = useTheme();
  const styles = makeStyles(colors);
  const homeColors = makeHomeColors(colors);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const { logs } = useUserLogs(200, refreshTrigger);
  const foodSugarSummary = useMemo(() => buildFoodSugarSummary(logs), [logs]);
  const {
    userData,
    displayName,
    loading: profileLoading,
    refetch: refetchProfile,
  } = useUserProfile();
  const appMode = getAppMode(userData?.diabetesType);
  const showGlucoseUI = !profileLoading && appMode.showGlucose;
  const derived = useDerivedState(logs, showGlucoseUI);
  const [plan, setPlan] = useState(null);
  const [lifestyleToast, setLifestyleToast] = useState(null);

  const handleRefresh = () => {
    hapticTap();
    setRefreshing(true);
    setRefreshTrigger((n) => n + 1);
    refetchProfile?.().catch(() => {});
    setTimeout(() => setRefreshing(false), 650);
  };

  const streakDays = useMemo(() => {
    const days = new Set();
    (logs || []).forEach((l) => {
      const d = toDate(l?.createdAt);
      if (d) days.add(d.toISOString().slice(0, 10));
    });
    let count = 0;
    const cursor = new Date();
    while (count < 60) {
      const key = cursor.toISOString().slice(0, 10);
      if (days.has(key)) {
        count += 1;
        cursor.setDate(cursor.getDate() - 1);
      } else if (count === 0) {
        cursor.setDate(cursor.getDate() - 1);
        if (!days.has(cursor.toISOString().slice(0, 10))) break;
      } else {
        break;
      }
    }
    return count;
  }, [logs]);

  const logLifestyleAction = async (label, payload) => {
    const uid = auth?.currentUser?.uid;
    if (!uid) return;
    try {
      await addDoc(collection(db, "users", uid, "logs"), {
        ...payload,
        date: new Date().toISOString().slice(0, 10),
        createdAt: serverTimestamp(),
        source: "home_quick",
      });
      hapticSuccess();
      showNotification({
        type: "success",
        title: "Logged",
        message: `${label} added to today's log.`,
        persistToServer: false,
      });
      setLifestyleToast(`Logged ${label} ✓`);
      setTimeout(() => {
        setLifestyleToast((cur) =>
          cur === `Logged ${label} ✓` ? null : cur
        );
      }, 2400);
    } catch (_) {}
  };

  useEffect(() => {
    const uid = auth?.currentUser?.uid;
    if (!uid) return;
    let mounted = true;
    getReversalPlan(uid)
      .then((loaded) => {
        if (mounted) setPlan(loaded);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const {
    storySteps,
    storyCompleted,
    wins,
    clarity,
    momentum,
    momentumInsight,
    topFoods,
    hasClarityData,
    hasMomentumData,
    waterCount,
    bodyCheckToday,
    todayMood,
    latestBodyCheckId,
    latestBodyCheckAtMs,
  } = derived;

  // Companion reactions: bump bounceKey when a NEW body check-in
  // lands while Home is showing (the user just came back from the
  // body check-in). The first render only records what is already
  // there, and only a check-in from the last minute counts — so
  // opening the app to an older check-in never pops the buddy.
  const [bounceKey, setBounceKey] = useState(0);
  const lastCheckInIdRef = useRef(null);
  const firstCheckInRenderRef = useRef(true);
  useEffect(() => {
    if (firstCheckInRenderRef.current) {
      firstCheckInRenderRef.current = false;
      lastCheckInIdRef.current = latestBodyCheckId;
      return;
    }
    if (latestBodyCheckId && latestBodyCheckId !== lastCheckInIdRef.current) {
      lastCheckInIdRef.current = latestBodyCheckId;
      if (latestBodyCheckAtMs && Date.now() - latestBodyCheckAtMs < 60000) {
        setBounceKey((k) => k + 1);
      }
    }
  }, [latestBodyCheckId, latestBodyCheckAtMs]);

  // The buddy mirrors the day: celebrating when everything is done,
  // happy on a great/good check-in, neutral otherwise — it never
  // mirrors a low or rough mood back at the user.
  const buddyExpression =
    storySteps.length > 0 && storyCompleted >= storySteps.length
      ? "celebrating"
      : todayMood === "great" || todayMood === "good"
      ? "happy"
      : "neutral";
  const speechMessage = companionMessage({
    todayMood,
    storyCompleted,
    storyTotal: storySteps.length,
  });

  const firstName =
    userData?.firstName ||
    displayName?.split(" ")[0] ||
    userData?.displayName?.split(" ")[0] ||
    userData?.name?.split(" ")[0] ||
    "there";
  const avatarUri = userData?.photoURL || userData?.profileImage || null;
  const avatarInitial = firstName.charAt(0).toUpperCase();

  const todayLabel = useMemo(
    () =>
      new Date().toLocaleDateString(undefined, {
        weekday: "long",
        month: "short",
        day: "numeric",
      }),
    []
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* ── Compact editorial header ── */}
        <View style={styles.header}>
          <View style={styles.headerTextWrap}>
            <Text style={styles.dateEyebrow}>{todayLabel.toUpperCase()}</Text>
            <Text style={styles.greetingTitle}>Hello, {firstName}</Text>
          </View>
          <View style={styles.headerRight}>
            {streakDays > 0 ? (
              <View style={styles.streakPill}>
                <TrendUp size={14} color={colors.primary} weight="bold" />
                <Text style={styles.streakText}>{streakDays}d</Text>
              </View>
            ) : null}
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.avatarWrap}
              onPress={() => navigation.navigate("Profile")}
              accessibilityLabel="Open your profile"
            >
              {avatarUri ? (
                <Image source={{ uri: avatarUri }} style={styles.avatarImage} />
              ) : (
                <View style={styles.avatarFallback}>
                  <Text style={styles.avatarFallbackText}>{avatarInitial}</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* ── Ask pill: tap to ask the Reversia Guide ── */}
        <View style={styles.askPill}>
          <TouchableOpacity
            style={styles.askTextWrap}
            activeOpacity={0.8}
            onPress={() => navigation.navigate("Guide")}
            accessibilityLabel="Ask Reversia Guide"
          >
            <Sparkle size={18} color={colors.primary} weight="duotone" />
            <Text style={styles.askText}>Ask Reversia Guide...</Text>
          </TouchableOpacity>
          <CaretRight
            size={16}
            color={colors.mutedForeground}
            weight="bold"
            style={{ marginRight: 6 }}
          />
        </View>

        {/* ── Primary Hero: Glucose Trend (diabetes/prediabetes) or Daily Vitality (lifestyle) ── */}
        {showGlucoseUI ? (
          <FadeIn delay={0}>
            <GlucoseTrendChart
              logs={logs}
              colors={homeColors}
              diagnosis={userData?.diabetesType}
              onPress={() => navigation.navigate("GlucoseLog")}
            />
          </FadeIn>
        ) : (
          <FadeIn delay={0}>
            <PressScale
              onPress={() => navigation.navigate("Track")}
              style={styles.vitalityCard}
              accessibilityLabel="Daily Vitality Score"
            >
              <View style={styles.vitalityTop}>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={styles.insightsPreviewEyebrow}>
                    DAILY VITALITY
                  </Text>
                  <Text style={styles.vitalityTitle}>
                    {derived.vitality.score >= 75
                      ? "Thriving today"
                      : derived.vitality.score >= 40
                      ? "Building momentum"
                      : "Fresh start today"}
                  </Text>
                  <Text style={styles.insightsPreviewSub}>
                    Meals, water, movement, sleep &amp; mindful habits
                  </Text>
                </View>
                <ProgressRing
                  progress={derived.vitality.score / 100}
                  size={64}
                  color={colors.primary}
                  trackColor={colors.border}
                >
                  <Text style={styles.vitalityScoreText}>
                    <CountUp value={derived.vitality.score} />
                  </Text>
                </ProgressRing>
              </View>
              <View style={styles.vitalityPills}>
                <View style={styles.vitalityPill}>
                  <Text style={styles.vitalityPillText}>
                    {derived.vitality.meals} meals
                  </Text>
                </View>
                <View style={styles.vitalityPill}>
                  <Text style={styles.vitalityPillText}>
                    {derived.vitality.water}/8 water
                  </Text>
                </View>
                <View style={styles.vitalityPill}>
                  <Text style={styles.vitalityPillText}>
                    {derived.vitality.movement} workout
                  </Text>
                </View>
                <View style={styles.vitalityPill}>
                  <Text style={styles.vitalityPillText}>
                    {derived.vitality.sleep ? "Sleep ✓" : "Sleep –"}
                  </Text>
                </View>
              </View>
            </PressScale>

            {/* Interactive Habits & Exercise hub right on Home for Healthy Lifestyle */}
            <View style={styles.lifestyleHubCard}>
              <View style={styles.lifestyleHubHeader}>
                <Text style={styles.insightsPreviewEyebrow}>
                  QUICK HABITS &amp; EXERCISE
                </Text>
                {lifestyleToast ? (
                  <Text style={styles.lifestyleToastText}>
                    {lifestyleToast}
                  </Text>
                ) : null}
              </View>
              <View style={styles.lifestyleChipGrid}>
                {[
                  {
                    label: "+1 Water",
                    payload: { category: "water", glasses: 1, liters: 0.25 },
                  },
                  {
                    label: "15m Post-meal Walk",
                    payload: {
                      category: "movement",
                      type: "post_meal_walk",
                      name: "15m post-meal walk",
                      minutes: 15,
                      afterMeal: true,
                    },
                  },
                  {
                    label: "20m Brisk Walk",
                    payload: {
                      category: "movement",
                      type: "brisk_walk",
                      name: "20m brisk walk",
                      minutes: 20,
                    },
                  },
                  {
                    label: "15 Squats",
                    payload: {
                      category: "movement",
                      type: "squats",
                      name: "15 squats",
                      reps: 15,
                    },
                  },
                  {
                    label: "10 Push-ups",
                    payload: {
                      category: "movement",
                      type: "pushups",
                      name: "10 push-ups",
                      reps: 10,
                    },
                  },
                  {
                    label: "10m Climb Stairs",
                    payload: {
                      category: "movement",
                      type: "stairs",
                      name: "10m stair climb",
                      minutes: 10,
                    },
                  },
                ].map((item) => (
                  <TouchableOpacity
                    key={item.label}
                    activeOpacity={0.8}
                    onPress={() => logLifestyleAction(item.label, item.payload)}
                    style={styles.lifestyleChip}
                  >
                    <Text style={styles.lifestyleChipText}>{item.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </FadeIn>
        )}

        {/* ── Today's Tasks ── */}
        <FadeIn delay={60}>
          <View style={styles.tasksHeader}>
            <Text style={styles.tasksTitle}>Today&apos;s Tasks</Text>
            <ProgressRing
              progress={
                storySteps.length ? storyCompleted / storySteps.length : 0
              }
              size={44}
              color={colors.primary}
              trackColor={colors.border}
              style={styles.tasksRing}
            >
              <Text style={styles.tasksRingLabel}>
                <CountUp value={storyCompleted} />
                {`/${storySteps.length}`}
              </Text>
            </ProgressRing>
            <TouchableOpacity
              onPress={() => navigation.navigate("Track")}
              activeOpacity={0.7}
            >
              <Text style={styles.viewAll}>View All</Text>
            </TouchableOpacity>
          </View>
          <TasksList storySteps={storySteps} navigation={navigation} />
        </FadeIn>

        {/* ── Post-meal walk card (Prediabetes & Type 2) ── */}
        {showGlucoseUI ? (
          <FadeIn delay={90}>
            <View style={styles.postMealWalkCard}>
              <View style={{ gap: 2 }}>
                <Text style={styles.insightsPreviewEyebrow}>
                  POST-MEAL WALK
                </Text>
                <Text style={styles.insightsPreviewTitle}>
                  Just ate? Blunt the blood sugar rise
                </Text>
                <Text style={styles.insightsPreviewSub}>
                  Pick a meal to estimate your rise and start a guided walk.
                </Text>
              </View>
              <View style={styles.postMealSlotRow}>
                {["Breakfast", "Lunch", "Dinner"].map((slot) => (
                  <TouchableOpacity
                    key={slot}
                    activeOpacity={0.8}
                    onPress={() =>
                      navigation.navigate("PostMealWalk", { mealType: slot })
                    }
                    style={styles.postMealSlotBtn}
                  >
                    <Text style={styles.postMealSlotText}>{slot}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </FadeIn>
        ) : null}

        {/* ── Food-to-Sugar Insights Preview (hidden in Healthy Lifestyle mode) ── */}
        {showGlucoseUI ? (
          <FadeIn delay={120}>
            <PressScale
              onPress={() =>
                navigation.navigate("Learn", { screen: "FoodSugarInsights" })
              }
              style={styles.insightsPreviewCard}
              accessibilityLabel="Open Food to Sugar Insights"
            >
              <View style={styles.insightsPreviewRow}>
                <View style={styles.insightsPreviewIcon}>
                  <ChartLineUp
                    size={22}
                    color={colors.primary}
                    weight="duotone"
                  />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.insightsPreviewEyebrow}>
                    FOOD → SUGAR INSIGHTS
                  </Text>
                  <Text style={styles.insightsPreviewTitle}>
                    {foodSugarSummary.totals.pairedReadings > 0
                      ? `${foodSugarSummary.totals.pairedReadings} meal–sugar pair${
                          foodSugarSummary.totals.pairedReadings === 1 ? "" : "s"
                        } tracked`
                      : "See which foods keep you steady"}
                  </Text>
                  <Text style={styles.insightsPreviewSub}>
                    {foodSugarSummary.byFood.length > 0
                      ? `${
                          foodSugarSummary.byFood.filter(
                            (f) => f.verdict === "steady"
                          ).length
                        } steady · ${
                          foodSugarSummary.byFood.filter(
                            (f) =>
                              f.verdict === "moderate" || f.verdict === "sharp"
                          ).length
                        } watch closely`
                      : "Log a meal and a 2-hour reading to unlock personal verdicts."}
                  </Text>
                </View>
                <CaretRight
                  size={18}
                  color={colors.mutedForeground}
                  weight="bold"
                />
              </View>
            </PressScale>
          </FadeIn>
        ) : null}

        {/* ── Reversal Plan hero (Prediabetes & Type 2 only) ── */}
        {!appMode.isLifestyle ? (
          <FadeIn delay={180}>
            <PlanHeroCard
              plan={plan}
              appMode={appMode}
              onPress={() => navigation.navigate("Plan")}
            />
          </FadeIn>
        ) : null}

        {/* ── Suggested for today ── */}
        <FadeIn delay={220}>
          <TodaysSuggestion navigation={navigation} />
        </FadeIn>

        {/* ── Quick tiles (Prediabetes & Type 2 only; Lifestyle uses its own hub above) ── */}
        {!appMode.isLifestyle ? (
          <FadeIn delay={260}>
            <QuickActions
              navigation={navigation}
              showGlucose={appMode.showGlucose}
            />
          </FadeIn>
        ) : null}

        {/* ── Clarity Insight (Type 2 & Prediabetes) ── */}
        {!appMode.isLifestyle && hasClarityData ? (
          <FadeIn delay={240}>
            <ClarityCard clarity={clarity} />
          </FadeIn>
        ) : null}

        {/* Companion check-in (Type 2 only) */}
        {appMode.isType2 ? (
          <FadeIn delay={300}>
          <View style={styles.moodCard}>
            <CompanionSpeech message={speechMessage} />
            <View style={styles.moodCardHeader}>
              <View style={styles.moodCardCopy}>
                <Text style={styles.moodEyebrow}>A MOMENT FOR YOU</Text>
                <Text style={styles.moodTitle}>How are you feeling today?</Text>
                <Text style={styles.moodSubtitle}>
                  A quick check-in helps Reversia understand your day.
                </Text>
              </View>
              <View style={styles.moodBuddy}>
                <CompanionBuddy
                  size={66}
                  expression={buddyExpression}
                  bounceKey={bounceKey}
                />
              </View>
            </View>
            <View style={styles.moodChoices}>
              {[
                { key: "great", label: "Great" },
                { key: "good", label: "Good" },
                { key: "okay", label: "Okay" },
                { key: "low", label: "Low" },
                { key: "rough", label: "Rough" },
              ].map((mood) => (
                <TouchableOpacity
                  key={mood.key}
                  activeOpacity={0.78}
                  accessibilityRole="button"
                  accessibilityLabel={`Feeling ${mood.label}. Continue to body check-in`}
                  onPress={() =>
                    navigation.navigate("BodyCheck", { initialMood: mood.key })
                  }
                  style={styles.moodChoice}
                >
                  <View style={styles.moodEmojiWrap}>
                    <MoodFace mood={mood.key} size={44} />
                  </View>
                  <Text style={styles.moodChoiceLabel}>{mood.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
            {bodyCheckToday ? (
              <View style={styles.moodDoneRow}>
                <CheckCircle
                  size={16}
                  color={colors.primary}
                  weight="fill"
                />
                <Text style={styles.moodDoneText}>
                  You&apos;ve checked in today — you can add another anytime.
                </Text>
              </View>
            ) : null}
          </View>
        </FadeIn>
        ) : null}

        {/* ── Recent Wins — hidden until there is a real win to show. ── */}
        {wins.length > 0 ? (
          <FadeIn delay={420}>
            <Text style={styles.sectionTitle}>Recent Wins</Text>
            <RecentWins wins={wins} />
          </FadeIn>
        ) : null}

        {/* ── Weekly Momentum — hidden until this week or last week
            has any logged activity. ── */}
        {hasMomentumData ? (
          <FadeIn delay={480}>
            <Text style={styles.sectionTitle}>Weekly Momentum</Text>
            <WeeklyMomentum momentum={momentum} insight={momentumInsight} />
          </FadeIn>
        ) : null}

        {/* ── From the Food Guide ── */}
        <FadeIn delay={540}>
          <FoodGuideStrip navigation={navigation} topFoods={topFoods} />
        </FadeIn>
      </ScrollView>
    </SafeAreaView>
  );
}

function makeStyles(colors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    scrollView: { backgroundColor: colors.background },
    scrollContent: { paddingBottom: 120, gap: 16 },

    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 20,
      paddingTop:
        Platform.OS === "android" ? (StatusBar.currentHeight ?? 0) + 12 : 12,
      paddingBottom: 4,
    },
    headerTextWrap: {
      gap: 2,
    },
    headerRight: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    streakPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 999,
      paddingHorizontal: 10,
      paddingVertical: 6,
    },
    streakText: {
      fontFamily: FONTS.display,
      fontSize: 12.5,
      fontWeight: "800",
      color: colors.primary,
    },
    dateEyebrow: {
      fontFamily: FONTS.body,
      fontSize: 11,
      fontWeight: "700",
      letterSpacing: 1,
      color: colors.mutedForeground,
    },
    greetingTitle: {
      fontFamily: FONTS.display,
      fontSize: 28,
      fontWeight: "800",
      letterSpacing: -0.5,
      color: colors.text,
    },
    avatarWrap: {
      width: 44,
      height: 44,
      borderRadius: 22,
      overflow: "hidden",
      borderWidth: 1.5,
      borderColor: colors.border,
    },
    avatarImage: { width: "100%", height: "100%" },
    avatarFallback: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.muted,
    },
    avatarFallbackText: {
      fontFamily: FONTS.display,
      color: colors.primary,
      fontSize: 17,
      fontWeight: "800",
    },

    askPill: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 18,
      marginHorizontal: 20,
      marginTop: 2,
      marginBottom: 4,
      paddingLeft: 14,
      paddingRight: 8,
      shadowColor: "#121C16",
      shadowOpacity: 0.04,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 4 },
      elevation: 2,
      paddingVertical: 6,
      gap: 4,
    },
    askTextWrap: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingVertical: 10,
    },
    askText: {
      fontFamily: FONTS.body,
      fontSize: 15,
      color: colors.mutedForeground,
    },
    askIcon: {
      width: 38,
      height: 38,
      borderRadius: 19,
      alignItems: "center",
      justifyContent: "center",
    },

    tasksHeader: {
      flexDirection: "row",
      alignItems: "baseline",
      justifyContent: "space-between",
      paddingHorizontal: 22,
      marginBottom: 12,
      marginTop: 4,
    },
    tasksTitle: {
      fontFamily: FONTS.display,
      fontSize: 18,
      fontWeight: "700",
      color: colors.text,
    },
    tasksRingLabel: {
      fontFamily: FONTS.body,
      fontSize: 12,
      fontWeight: "700",
      color: colors.text,
    },
    tasksRing: {
      alignSelf: "center",
    },
    viewAll: {
      fontFamily: FONTS.body,
      fontSize: 13,
      fontWeight: "600",
      color: colors.mutedForeground,
    },

    moodCard: {
      backgroundColor: colors.card,
      marginHorizontal: 20,
      marginBottom: 16,
      padding: 18,
      borderRadius: 28,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: "hidden",
    },
    moodCardHeader: {
      flexDirection: "row",
      alignItems: "flex-start",
      justifyContent: "space-between",
    },
    moodCardCopy: { flex: 1, paddingRight: 12 },
    moodEyebrow: {
      fontFamily: FONTS.body,
      color: colors.secondary,
      fontSize: 10,
      fontWeight: "800",
      letterSpacing: 1.25,
      marginBottom: 7,
    },
    moodTitle: {
      fontFamily: FONTS.display,
      color: colors.text,
      fontSize: 19,
      lineHeight: 25,
      fontWeight: "800",
      letterSpacing: -0.35,
    },
    moodSubtitle: {
      fontFamily: FONTS.body,
      color: colors.mutedForeground,
      fontSize: 12,
      lineHeight: 18,
      marginTop: 5,
      maxWidth: 280,
    },
    moodBuddy: {
      width: 68,
      height: 68,
      alignItems: "center",
      justifyContent: "center",
      marginTop: -8,
      marginRight: -5,
    },
    moodChoices: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginTop: 18,
      gap: 5,
    },
    moodChoice: { flex: 1, alignItems: "center", gap: 7 },
    moodEmojiWrap: {
      width: 46,
      height: 46,
      borderRadius: 23,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.muted,
    },
    moodChoiceLabel: {
      fontFamily: FONTS.body,
      color: colors.mutedForeground,
      fontSize: 10,
      fontWeight: "600",
    },
    moodDoneRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      marginTop: 14,
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    moodDoneText: {
      fontFamily: FONTS.body,
      color: colors.secondary,
      fontSize: 11,
      flex: 1,
    },
    sectionTitle: {
      fontFamily: FONTS.display,
      fontSize: 18,
      fontWeight: "700",
      color: colors.text,
      paddingHorizontal: 22,
      marginBottom: 14,
      marginTop: 4,
    },
    insightsPreviewCard: {
      backgroundColor: colors.card,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: colors.border,
      marginHorizontal: 20,
      padding: 16,
    },
    insightsPreviewRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    insightsPreviewIcon: {
      width: 44,
      height: 44,
      borderRadius: 14,
      backgroundColor: colors.primaryLight || "rgba(139,195,74,0.14)",
      alignItems: "center",
      justifyContent: "center",
    },
    insightsPreviewEyebrow: {
      fontFamily: FONTS.body,
      fontSize: 10,
      fontWeight: "800",
      letterSpacing: 0.7,
      color: colors.primary,
    },
    insightsPreviewTitle: {
      fontFamily: FONTS.display,
      fontSize: 15,
      fontWeight: "700",
      color: colors.text,
    },
    insightsPreviewSub: {
      fontFamily: FONTS.body,
      fontSize: 12.5,
      color: colors.mutedForeground,
      lineHeight: 17,
    },
    vitalityCard: {
      backgroundColor: colors.card,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: colors.border,
      marginHorizontal: 20,
      padding: 18,
      gap: 14,
    },
    vitalityTop: {
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
    },
    vitalityTitle: {
      fontFamily: FONTS.display,
      fontSize: 20,
      fontWeight: "800",
      color: colors.text,
    },
    vitalityScoreText: {
      fontFamily: FONTS.display,
      fontSize: 17,
      fontWeight: "800",
      color: colors.primary,
    },
    vitalityPills: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },
    vitalityPill: {
      backgroundColor: colors.muted,
      borderRadius: 999,
      paddingHorizontal: 10,
      paddingVertical: 5,
    },
    vitalityPillText: {
      fontFamily: FONTS.body,
      fontSize: 12,
      fontWeight: "600",
      color: colors.text,
    },
    lifestyleHubCard: {
      backgroundColor: colors.card,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: colors.border,
      marginHorizontal: 20,
      marginTop: 12,
      padding: 16,
      gap: 12,
    },
    lifestyleHubHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    lifestyleToastText: {
      fontFamily: FONTS.body,
      fontSize: 12,
      fontWeight: "700",
      color: colors.primary,
    },
    lifestyleChipGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },
    lifestyleChip: {
      backgroundColor: colors.muted,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    lifestyleChipText: {
      fontFamily: FONTS.body,
      fontSize: 12.5,
      fontWeight: "700",
      color: colors.text,
    },
    postMealWalkCard: {
      backgroundColor: colors.card,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: colors.border,
      marginHorizontal: 20,
      padding: 16,
      gap: 12,
    },
    postMealSlotRow: {
      flexDirection: "row",
      gap: 8,
    },
    postMealSlotBtn: {
      flex: 1,
      backgroundColor: colors.muted,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
      paddingVertical: 10,
      alignItems: "center",
    },
    postMealSlotText: {
      fontFamily: FONTS.body,
      fontSize: 13,
      fontWeight: "700",
      color: colors.primary,
    },
  });
}
