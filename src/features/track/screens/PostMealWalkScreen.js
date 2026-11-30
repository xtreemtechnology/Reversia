import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Stop,
} from "react-native-svg";
import {
  ArrowLeft,
  Footprints,
  Pause,
  Play,
  Sparkle,
} from "phosphor-react-native";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../../../config/firebase";
import { useTheme } from "../../../theme/ThemeProvider";
import { FONTS } from "../../../theme/tokens";
import { useUserLogs } from "../../../hooks/useUserLogs";
import { useUserProfile } from "../../../hooks/useUserProfile";
import {
  buildFoodSugarSummary,
  matchGuideFoods,
} from "../../insights/services/foodSugarService";
import { toMgdl } from "../../../utils/glucose";
import { logQuickMeal } from "../../../utils/logService";
import { hapticSuccess, hapticTap } from "../../../utils/haptics";
import { showNotification } from "../../../utils/notificationService";

const QUICK_MEALS = [
  "Bread & Egg",
  "Jollof Rice & Grilled Fish",
  "Beans & Plantain",
  "Moi Moi & Fish",
  "Oatmeal & Nuts",
  "Swallow & Efo Riro",
];

const HIGH_CARB_KEYWORDS = [
  "rice",
  "bread",
  "yam",
  "garri",
  "eba",
  "fufu",
  "semo",
  "pasta",
  "spaghetti",
  "noodle",
  "sugar",
  "cake",
  "pastry",
  "soda",
  "juice",
  "plantain",
  "corn",
  "akamu",
  "pap",
];

const BUFFER_KEYWORDS = [
  "egg",
  "fish",
  "chicken",
  "meat",
  "beans",
  "moi moi",
  "akara",
  "vegetable",
  "salad",
  "avocado",
  "okro",
  "okra",
  "efo",
  "egusi",
  "nut",
  "ugu",
];

function parseGrams(val) {
  const num = parseFloat(String(val || "").replace(/[^0-9.]/g, ""));
  return Number.isNaN(num) ? 0 : num;
}

/**
 * Estimate predicted blood sugar rise using:
 * 1. User's own historical paired food-to-sugar readings (highest priority)
 * 2. Matched Food Guide carb load + protein/fiber buffer balance
 * 3. Latest pre-meal/fasting reading today (if elevated, adds walk time)
 */
function estimatePersonalizedRise(mealText, summary, latestGlucoseMgdl) {
  const text = String(mealText || "").trim();
  const lower = text.toLowerCase();
  const matched = matchGuideFoods(text);

  // 1. Check user's real historical response for matched foods
  let personalMatch = null;
  if (matched.length > 0 && summary?.byFood?.length > 0) {
    for (const food of matched) {
      const entry = summary.byFood.find((f) => f.id === food.id && f.verdict);
      if (entry) {
        personalMatch = entry;
        break;
      }
    }
  }

  // Compute macro balance from matched Food Guide items
  const totalCarbs = matched.reduce((s, f) => s + parseGrams(f.carbs), 0);
  const totalProtein = matched.reduce((s, f) => s + parseGrams(f.protein), 0);
  const hasBuffer =
    totalProtein >= 15 ||
    BUFFER_KEYWORDS.some((k) => lower.includes(k)) ||
    matched.some((f) => f.rating === "safe");

  let level = "low";
  let sourceNote = "Estimated from carb & protein balance";

  if (personalMatch) {
    level = personalMatch.verdict;
    const avgRise = Math.round(
      personalMatch.pairs.reduce((s, p) => s + (p.riseMgdl || 0), 0) /
        Math.max(1, personalMatch.pairs.length)
    );
    sourceNote = `Based on your own ${personalMatch.pairs.length} past reading${
      personalMatch.pairs.length === 1 ? "" : "s"
    } (${avgRise >= 0 ? "+" : ""}${avgRise} mg/dL avg)`;
  } else if (matched.length > 0) {
    const hasHigh = matched.some(
      (f) => f.load === "high" || f.rating === "avoid"
    );
    const hasMed = matched.some(
      (f) => f.load === "medium" || f.rating === "caution"
    );
    if (hasHigh && !hasBuffer) level = "sharp";
    else if (hasHigh && hasBuffer) level = "moderate";
    else if (hasMed && totalCarbs > 35 && !hasBuffer) level = "sharp";
    else if (hasMed) level = "moderate";
    else level = "low";
  } else {
    const highHits = HIGH_CARB_KEYWORDS.filter((k) => lower.includes(k)).length;
    const bufferHits = BUFFER_KEYWORDS.filter((k) => lower.includes(k)).length;
    if (highHits >= 2 && bufferHits === 0) level = "sharp";
    else if (highHits >= 1 && bufferHits === 0) level = "moderate";
    else if (highHits >= 1 && bufferHits >= 1) level = "moderate";
    else level = "low";
  }

  // Factor in latest glucose if elevated (>140 mg/dL)
  const elevatedStart =
    typeof latestGlucoseMgdl === "number" && latestGlucoseMgdl > 140;

  if (level === "sharp") {
    const minutes = elevatedStart ? 25 : 20;
    return {
      level: "sharp",
      badge: "Sharp rise",
      badgeBg: "#FEE2E2",
      badgeColor: "#B91C1C",
      curveColor: "#D97706",
      peakWithout: "+75 mg/dL",
      peakWithWalk: "+52 mg/dL",
      reductionMgdl: 23,
      headline: "Expect a stronger rise after this meal",
      explanation: `${text} is higher in fast carbs${
        elevatedStart ? " and your recent reading was elevated" : ""
      } — a ${minutes}-minute brisk walk right now will noticeably blunt the peak.`,
      sourceNote,
      minutes,
    };
  }

  if (level === "moderate") {
    const minutes = elevatedStart ? 20 : 15;
    return {
      level: "moderate",
      badge: "Moderate rise",
      badgeBg: "#FEF3C7",
      badgeColor: "#B45309",
      curveColor: "#D97706",
      peakWithout: "+45 mg/dL",
      peakWithWalk: "+30 mg/dL",
      reductionMgdl: 15,
      headline: "Expect a moderate rise after this meal",
      explanation: `${text} blends carbs with protein/fiber${
        hasBuffer ? " (which slows absorption)" : ""
      }. A ${minutes}-minute walk keeps your curve steady.`,
      sourceNote,
      minutes,
    };
  }

  const minutes = elevatedStart ? 15 : 10;
  return {
    level: "low",
    badge: "Low rise",
    badgeBg: "#DCFCE7",
    badgeColor: "#15803D",
    curveColor: "#22C55E",
    peakWithout: "+22 mg/dL",
    peakWithWalk: "+14 mg/dL",
    reductionMgdl: 8,
    headline: "Expect only a gentle rise after this meal",
    explanation: `${text} is low in fast carbs, so your blood sugar stays fairly flat. A light ${minutes}-minute walk supports insulin sensitivity.`,
    sourceNote,
    minutes,
  };
}

function DualGlucoseCurve({
  color = "#22C55E",
  showWalkComparison = false,
}) {
  const withoutWalkPath =
    "M 0 54 C 55 52, 85 88, 120 88 C 155 88, 175 22, 215 22 C 265 22, 315 62, 400 54";
  const withWalkPath =
    "M 0 54 C 55 52, 85 74, 120 74 C 155 74, 175 44, 215 44 C 265 44, 315 58, 400 54";

  const activePath = showWalkComparison ? withWalkPath : withoutWalkPath;
  const dotY = showWalkComparison ? 44 : 22;

  return (
    <View style={styles.curveWrap}>
      <Svg
        width="100%"
        height={122}
        viewBox="0 0 400 122"
        preserveAspectRatio="none"
      >
        <Defs>
          <LinearGradient id="curveBg" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={color} stopOpacity="0.14" />
            <Stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </LinearGradient>
        </Defs>
        <Path d={`${activePath} L 400 122 L 0 122 Z`} fill="url(#curveBg)" />
        {showWalkComparison ? (
          <Path
            d={withoutWalkPath}
            fill="none"
            stroke="#9CA3AF"
            strokeWidth={2}
            strokeDasharray="6 5"
          />
        ) : null}
        <Path d={activePath} fill="none" stroke={color} strokeWidth={2.75} />
        <Circle cx={215} cy={dotY} r={8} fill={color} fillOpacity={0.22} />
        <Circle cx={215} cy={dotY} r={4.5} fill={color} />
      </Svg>
    </View>
  );
}

export default function PostMealWalkScreen({ navigation, route }) {
  const { colors } = useTheme();
  const { logs } = useUserLogs(120);
  const { userData: profile } = useUserProfile();
  const initialMealType = route?.params?.mealType || "Breakfast";

  const [step, setStep] = useState("input"); // "input" | "estimate" | "recommend" | "timer"
  const [mealType, setMealType] = useState(initialMealType);
  const [mealText, setMealText] = useState("");
  const [alsoLogMeal, setAlsoLogMeal] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState(10 * 60);
  const [paused, setPaused] = useState(false);
  const [saving, setSaving] = useState(false);
  const timerRef = useRef(null);

  const summary = useMemo(() => buildFoodSugarSummary(logs), [logs]);

  const latestGlucoseMgdl = useMemo(() => {
    const todayStr = new Date().toDateString();
    const g = (logs || []).find((l) => {
      if (l?.category !== "glucose") return false;
      const d = l?.createdAt?.toDate
        ? l.createdAt.toDate()
        : l?.createdAt
        ? new Date(l.createdAt)
        : null;
      return d && d.toDateString() === todayStr;
    });
    return g ? toMgdl(g.value, g.unit) : null;
  }, [logs]);

  const estimate = useMemo(
    () => estimatePersonalizedRise(mealText, summary, latestGlucoseMgdl),
    [mealText, summary, latestGlucoseMgdl]
  );

  useEffect(() => {
    if (step !== "timer" || paused) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }
    timerRef.current = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [step, paused]);

  const startWalk = () => {
    hapticTap();
    setSecondsLeft(estimate.minutes * 60);
    setPaused(false);
    setStep("timer");
  };

  const finishWalk = async () => {
    if (saving) return;
    setSaving(true);
    if (timerRef.current) clearInterval(timerRef.current);
    const totalSeconds = estimate.minutes * 60;
    const elapsedMinutes = Math.max(
      1,
      Math.round((totalSeconds - secondsLeft) / 60) || estimate.minutes
    );
    const uid = auth.currentUser?.uid;
    if (uid) {
      try {
        if (alsoLogMeal && mealText.trim()) {
          const matched = matchGuideFoods(mealText.trim());
          const totals = matched.reduce(
            (acc, f) => ({
              cal: acc.cal + (Number(f.cal) || 0),
              protein: acc.protein + parseGrams(f.protein),
              carbs: acc.carbs + parseGrams(f.carbs),
              fat: acc.fat + parseGrams(f.fat),
            }),
            { cal: 0, protein: 0, carbs: 0, fat: 0 }
          );
          await logQuickMeal({
            name: mealText.trim(),
            mealType,
            calories: totals.cal,
            protein: totals.protein,
            carbs: totals.carbs,
            fat: totals.fat,
            foods: matched.map((f) => ({ id: f.id, name: f.name, cal: f.cal })),
            source: "post_meal_walk",
          });
        }

        await addDoc(collection(db, "users", uid, "logs"), {
          category: "movement",
          type: "post_meal_walk",
          mealType,
          mealName: mealText.trim(),
          minutes: secondsLeft === 0 ? estimate.minutes : elapsedMinutes,
          targetMinutes: estimate.minutes,
          afterMeal: true,
          name: `${
            secondsLeft === 0 ? estimate.minutes : elapsedMinutes
          }m post-meal walk (${mealType})`,
          date: new Date().toISOString().slice(0, 10),
          createdAt: serverTimestamp(),
          source: "post_meal_walk",
        });
        hapticSuccess();
        showNotification({
          type: "success",
          title: "Post-meal walk saved",
          message: `Great job! ${
            secondsLeft === 0 ? estimate.minutes : elapsedMinutes
          } min walk logged.`,
          persistToServer: false,
        });
      } catch (_) {}
    }
    setSaving(false);
    navigation?.goBack();
  };

  const handleBack = () => {
    if (step === "timer") setStep("recommend");
    else if (step === "recommend") setStep("estimate");
    else if (step === "estimate") setStep("input");
    else navigation?.goBack();
  };

  const minsDisplay = Math.floor(secondsLeft / 60);
  const secsDisplay = String(secondsLeft % 60).padStart(2, "0");
  const totalSeconds = estimate.minutes * 60;
  const progress =
    totalSeconds > 0 ? (totalSeconds - secondsLeft) / totalSeconds : 0;
  const liveDropMgdl = Math.round(estimate.reductionMgdl * progress);

  const coachingCue =
    secondsLeft === 0
      ? "Walk complete! Log a 2h sugar check to see your real curve."
      : progress < 0.3
      ? "Warming up — leg muscles are opening glucose channels."
      : progress < 0.75
      ? "Steady pace — muscles are actively pulling sugar from your blood."
      : "Final stretch — peak blunted, keep a comfortable stride.";

  const ringSize = 220;
  const strokeWidth = 14;
  const radius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - Math.min(1, Math.max(0, progress)));

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.card }]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.topBar}>
          <TouchableOpacity
            onPress={handleBack}
            activeOpacity={0.8}
            style={[styles.backCircle, { backgroundColor: colors.background }]}
            accessibilityLabel="Back"
          >
            <ArrowLeft size={20} color={colors.text} weight="bold" />
          </TouchableOpacity>
          <Text style={[styles.stepPill, { color: colors.mutedForeground }]}>
            {step === "input"
              ? "1 of 4"
              : step === "estimate"
              ? "2 of 4"
              : step === "recommend"
              ? "3 of 4"
              : "4 of 4"}
          </Text>
        </View>

        {step === "input" ? (
          <ScrollView
            contentContainerStyle={styles.bodyScroll}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.slotRow}>
              {["Breakfast", "Lunch", "Dinner"].map((slot) => {
                const active = mealType === slot;
                return (
                  <TouchableOpacity
                    key={slot}
                    onPress={() => setMealType(slot)}
                    style={[
                      styles.slotPill,
                      {
                        backgroundColor: active
                          ? colors.primary
                          : colors.background,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.slotPillText,
                        { color: active ? "#FFFFFF" : colors.text },
                      ]}
                    >
                      {slot}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.headline, { color: colors.text }]}>
              What did you eat for {mealType.toLowerCase()}?
            </Text>
            <Text style={[styles.subhead, { color: colors.mutedForeground }]}>
              We&apos;ll estimate your blood sugar rise using your food mix
              {profile?.diabetesType === "type2" || summary?.byFood?.length > 0
                ? " and past readings"
                : ""}
              , then set how long to walk.
            </Text>

            <TextInput
              value={mealText}
              onChangeText={setMealText}
              placeholder="e.g. Jollof Rice & Grilled Fish"
              placeholderTextColor={colors.mutedForeground}
              multiline
              style={[
                styles.mealInput,
                {
                  color: colors.text,
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                },
              ]}
            />

            <View
              style={[
                styles.toggleRow,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.toggleLabel, { color: colors.text }]}>
                Also save this meal to today&apos;s log
              </Text>
              <Switch
                value={alsoLogMeal}
                onValueChange={setAlsoLogMeal}
                trackColor={{ false: colors.border, true: colors.primary }}
              />
            </View>

            <Text style={[styles.quickLabel, { color: colors.mutedForeground }]}>
              Quick picks
            </Text>
            <View style={styles.quickWrap}>
              {QUICK_MEALS.map((sample) => (
                <TouchableOpacity
                  key={sample}
                  onPress={() => setMealText(sample)}
                  style={[
                    styles.quickChip,
                    {
                      backgroundColor: colors.background,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.quickChipText, { color: colors.text }]}>
                    {sample}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        ) : null}

        {step === "estimate" ? (
          <View style={styles.stageWrap}>
            <View style={styles.stageTextBlock}>
              <Text style={[styles.headline, { color: colors.text }]}>
                {estimate.headline}
              </Text>
              <Text style={[styles.subhead, { color: colors.mutedForeground }]}>
                {estimate.explanation}
              </Text>
              <View style={styles.sourceChip}>
                <Sparkle size={14} color={colors.primary} weight="duotone" />
                <Text style={[styles.sourceText, { color: colors.primary }]}>
                  {estimate.sourceNote}
                </Text>
              </View>
            </View>

            <View style={styles.curveCenter}>
              <View
                style={[
                  styles.riseBadge,
                  { backgroundColor: estimate.badgeBg },
                ]}
              >
                <Text
                  style={[styles.riseBadgeText, { color: estimate.badgeColor }]}
                >
                  {estimate.badge} ({estimate.peakWithout})
                </Text>
              </View>
              <DualGlucoseCurve color={estimate.curveColor} />
            </View>

            <View
              style={[
                styles.disclaimerBox,
                { backgroundColor: colors.background },
              ]}
            >
              <Text
                style={[
                  styles.disclaimerTitle,
                  { color: colors.mutedForeground },
                ]}
              >
                Estimated blood sugar rise
              </Text>
              <Text
                style={[
                  styles.disclaimerBody,
                  { color: colors.mutedForeground },
                ]}
              >
                This is an estimate from what you entered and can differ from
                person to person.
              </Text>
            </View>
          </View>
        ) : null}

        {step === "recommend" ? (
          <View style={styles.stageWrap}>
            <View style={styles.stageTextBlock}>
              <Text style={[styles.headline, { color: colors.text }]}>
                Walk{" "}
                <Text style={{ color: "#22C55E" }}>
                  {estimate.minutes} minutes
                </Text>{" "}
                now for a gentler rise
              </Text>
              <Text style={[styles.subhead, { color: colors.mutedForeground }]}>
                Moving muscles pull sugar out of your blood while it&apos;s
                rising — flattening your projected peak from{" "}
                <Text style={{ fontWeight: "700", color: colors.text }}>
                  {estimate.peakWithout}
                </Text>{" "}
                down to{" "}
                <Text style={{ fontWeight: "700", color: "#15803D" }}>
                  {estimate.peakWithWalk}
                </Text>
                .
              </Text>
            </View>

            <View style={styles.curveCenter}>
              <View style={styles.legendRow}>
                <View style={styles.legendItem}>
                  <View
                    style={[styles.legendDot, { backgroundColor: "#9CA3AF" }]}
                  />
                  <Text
                    style={[
                      styles.legendText,
                      { color: colors.mutedForeground },
                    ]}
                  >
                    Without walk
                  </Text>
                </View>
                <View style={styles.legendItem}>
                  <View
                    style={[styles.legendDot, { backgroundColor: "#22C55E" }]}
                  />
                  <Text style={[styles.legendText, { color: "#15803D" }]}>
                    With {estimate.minutes}m walk
                  </Text>
                </View>
              </View>
              <DualGlucoseCurve color="#22C55E" showWalkComparison />
            </View>

            <View
              style={[
                styles.disclaimerBox,
                { backgroundColor: colors.background },
              ]}
            >
              <Text
                style={[
                  styles.disclaimerTitle,
                  { color: colors.mutedForeground },
                ]}
              >
                Estimated blood sugar rise
              </Text>
              <Text
                style={[
                  styles.disclaimerBody,
                  { color: colors.mutedForeground },
                ]}
              >
                This is an estimate from what you entered, not a measurement.
                Results vary from person to person. If you have diabetes, talk
                to your doctor.
              </Text>
            </View>
          </View>
        ) : null}

        {step === "timer" ? (
          <View style={styles.timerStage}>
            <View
              style={[
                styles.timerBanner,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                },
              ]}
            >
              <View
                style={[
                  styles.timerIconBox,
                  { backgroundColor: "rgba(34,197,94,0.12)" },
                ]}
              >
                <Footprints size={22} color="#22C55E" weight="duotone" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.timerBannerTitle, { color: colors.text }]}>
                  Walk {estimate.minutes} minutes after {mealType.toLowerCase()}
                </Text>
                <Text
                  style={[
                    styles.timerBannerSub,
                    { color: colors.mutedForeground },
                  ]}
                >
                  {mealText.trim()} · Est. peak reduction -{liveDropMgdl} of -
                  {estimate.reductionMgdl} mg/dL
                </Text>
              </View>
            </View>

            <View style={styles.ringCenter}>
              <View style={styles.ringBox}>
                <Svg width={ringSize} height={ringSize}>
                  <Circle
                    cx={ringSize / 2}
                    cy={ringSize / 2}
                    r={radius}
                    stroke="#E5E7EB"
                    strokeWidth={strokeWidth}
                    fill="none"
                  />
                  <Circle
                    cx={ringSize / 2}
                    cy={ringSize / 2}
                    r={radius}
                    stroke="#22C55E"
                    strokeWidth={strokeWidth}
                    fill="none"
                    strokeDasharray={`${circumference} ${circumference}`}
                    strokeDashoffset={dashOffset}
                    strokeLinecap="round"
                    transform={`rotate(-90 ${ringSize / 2} ${ringSize / 2})`}
                  />
                </Svg>
                <View style={styles.ringOverlay}>
                  <Text style={[styles.timerDigits, { color: colors.text }]}>
                    {minsDisplay}:{secsDisplay}
                  </Text>
                  <Text
                    style={[
                      styles.timerSubDigits,
                      { color: colors.mutedForeground },
                    ]}
                  >
                    {paused ? "Paused" : "Walking"}
                  </Text>
                </View>
              </View>

              <View style={{ alignItems: "center", gap: 6, paddingHorizontal: 18 }}>
                <Text style={[styles.fallingText, { color: colors.text }]}>
                  {secondsLeft === 0
                    ? "Walk complete! Great job"
                    : "Your blood sugar is falling"}
                </Text>
                <Text
                  style={[
                    styles.coachingCue,
                    { color: colors.mutedForeground },
                  ]}
                >
                  {coachingCue}
                </Text>
              </View>
            </View>
          </View>
        ) : null}

        <View style={styles.bottomBar}>
          {step === "input" ? (
            <TouchableOpacity
              onPress={() => setStep("estimate")}
              disabled={!mealText.trim()}
              activeOpacity={0.85}
              style={[
                styles.primaryCta,
                {
                  backgroundColor: mealText.trim()
                    ? colors.primary
                    : colors.border,
                },
              ]}
            >
              <Text style={styles.primaryCtaText}>Analyze meal</Text>
            </TouchableOpacity>
          ) : null}

          {step === "estimate" ? (
            <TouchableOpacity
              onPress={() => setStep("recommend")}
              activeOpacity={0.85}
              style={[styles.primaryCta, { backgroundColor: colors.primary }]}
            >
              <Text style={styles.primaryCtaText}>Next</Text>
            </TouchableOpacity>
          ) : null}

          {step === "recommend" ? (
            <TouchableOpacity
              onPress={startWalk}
              activeOpacity={0.85}
              style={[styles.primaryCta, { backgroundColor: colors.primary }]}
            >
              <Text style={styles.primaryCtaText}>Start walking</Text>
            </TouchableOpacity>
          ) : null}

          {step === "timer" ? (
            <View style={{ flexDirection: "row", gap: 10 }}>
              {secondsLeft > 0 ? (
                <TouchableOpacity
                  onPress={() => setPaused((p) => !p)}
                  activeOpacity={0.85}
                  style={[
                    styles.primaryCta,
                    {
                      flex: 1,
                      backgroundColor: colors.background,
                      flexDirection: "row",
                      gap: 6,
                    },
                  ]}
                >
                  {paused ? (
                    <Play size={16} color={colors.text} weight="fill" />
                  ) : (
                    <Pause size={16} color={colors.text} weight="fill" />
                  )}
                  <Text style={[styles.primaryCtaText, { color: colors.text }]}>
                    {paused ? "Resume" : "Pause"}
                  </Text>
                </TouchableOpacity>
              ) : null}
              <TouchableOpacity
                onPress={finishWalk}
                disabled={saving}
                activeOpacity={0.85}
                style={[
                  styles.primaryCta,
                  {
                    flex: 1.4,
                    backgroundColor:
                      secondsLeft === 0 ? colors.primary : "#1C1E21",
                  },
                ]}
              >
                <Text style={styles.primaryCtaText}>
                  {saving
                    ? "Saving..."
                    : secondsLeft === 0
                    ? "Save completed walk"
                    : "Finish & save"}
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 6,
  },
  backCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  stepPill: {
    fontFamily: FONTS.body,
    fontSize: 12,
    fontWeight: "700",
  },
  bodyScroll: {
    paddingHorizontal: 22,
    paddingTop: 14,
    paddingBottom: 30,
    gap: 14,
  },
  slotRow: {
    flexDirection: "row",
    gap: 8,
  },
  slotPill: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  slotPillText: {
    fontFamily: FONTS.body,
    fontSize: 13,
    fontWeight: "700",
  },
  headline: {
    fontFamily: FONTS.display,
    fontSize: 27,
    fontWeight: "800",
    lineHeight: 33,
    letterSpacing: -0.4,
  },
  subhead: {
    fontFamily: FONTS.body,
    fontSize: 15,
    lineHeight: 22,
  },
  mealInput: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    minHeight: 90,
    fontFamily: FONTS.body,
    fontSize: 16,
    textAlignVertical: "top",
    marginTop: 4,
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  toggleLabel: {
    fontFamily: FONTS.body,
    fontSize: 13.5,
    fontWeight: "600",
  },
  quickLabel: {
    fontFamily: FONTS.body,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 2,
  },
  quickWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  quickChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  quickChipText: {
    fontFamily: FONTS.body,
    fontSize: 13,
    fontWeight: "600",
  },
  stageWrap: {
    flex: 1,
    justifyContent: "space-between",
    paddingTop: 14,
    paddingBottom: 12,
  },
  stageTextBlock: {
    paddingHorizontal: 22,
    gap: 10,
  },
  sourceChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 2,
  },
  sourceText: {
    fontFamily: FONTS.body,
    fontSize: 12.5,
    fontWeight: "700",
  },
  curveCenter: {
    alignItems: "center",
    gap: 10,
  },
  legendRow: {
    flexDirection: "row",
    gap: 18,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontFamily: FONTS.body,
    fontSize: 12,
    fontWeight: "700",
  },
  riseBadge: {
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  riseBadgeText: {
    fontFamily: FONTS.body,
    fontSize: 13,
    fontWeight: "700",
  },
  curveWrap: {
    width: "100%",
    height: 122,
  },
  disclaimerBox: {
    marginHorizontal: 22,
    borderRadius: 16,
    padding: 16,
    gap: 4,
  },
  disclaimerTitle: {
    fontFamily: FONTS.body,
    fontSize: 13,
    fontWeight: "700",
  },
  disclaimerBody: {
    fontFamily: FONTS.body,
    fontSize: 13,
    lineHeight: 19,
  },
  timerStage: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
    justifyContent: "space-between",
    paddingBottom: 24,
  },
  timerBanner: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  timerIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  timerBannerTitle: {
    fontFamily: FONTS.display,
    fontSize: 15,
    fontWeight: "700",
  },
  timerBannerSub: {
    fontFamily: FONTS.body,
    fontSize: 12.5,
    lineHeight: 18,
    marginTop: 2,
  },
  ringCenter: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 24,
  },
  ringBox: {
    width: 220,
    height: 220,
    alignItems: "center",
    justifyContent: "center",
  },
  ringOverlay: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  timerDigits: {
    fontFamily: FONTS.display,
    fontSize: 44,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },
  timerSubDigits: {
    fontFamily: FONTS.body,
    fontSize: 12,
    fontWeight: "700",
  },
  fallingText: {
    fontFamily: FONTS.display,
    fontSize: 20,
    fontWeight: "800",
    textAlign: "center",
  },
  coachingCue: {
    fontFamily: FONTS.body,
    fontSize: 13.5,
    lineHeight: 19,
    textAlign: "center",
  },
  bottomBar: {
    paddingHorizontal: 22,
    paddingBottom: 24,
    paddingTop: 8,
  },
  primaryCta: {
    borderRadius: 999,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryCtaText: {
    fontFamily: FONTS.display,
    fontSize: 16,
    fontWeight: "700",
    color: "#FFFFFF",
  },
});
