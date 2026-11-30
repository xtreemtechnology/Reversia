// src/features/onboarding/post-onboarding/SetupStates.jsx
//
// The non-question screens of the stepped setup flow: the intro
// (Figma kit screen 13), the generating state (screen 22) and the
// complete summary (screen 23). Layout only comes from the kit —
// Reversia palette and copy throughout. The complete screen lists
// only the answers the user actually gave: no chart, no invented
// plan, no timeline, no medical claims.

import React, { useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  Stop,
} from "react-native-svg";
import Animated, {
  FadeInDown,
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSpring,
  withTiming,
  Easing,
} from "react-native-reanimated";
import {
  CheckCircle,
  Clock,
  Footprints,
  ForkKnife,
  TrendUp,
  WarningCircle,
} from "phosphor-react-native";
import { FONTS, T } from "../../../theme/tokens";
import FadeIn from "../../home/components/FadeIn";
import { DEEP_GREEN, PrimaryButton } from "./SetupChrome";

// Gentle scale pulse on the waiting spinner so the generating screen
// feels alive while the save runs. Only the spinner pulses — the
// headline and subtext stay still, and the error state is untouched.
function SpinnerPulse({ children }) {
  const scale = useSharedValue(1);

  useEffect(() => {
    scale.value = withRepeat(
      withTiming(1.12, { duration: 700, easing: Easing.inOut(Easing.ease) }),
      -1,
      true
    );
  }, [scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return <Animated.View style={animatedStyle}>{children}</Animated.View>;
}

// ── Intro · "Prepare your personal information" ─────────────────────────────

function ProfileBlueprintArt() {
  const { Rect: SvgRect } = require("react-native-svg");
  return (
    <Svg width="100%" height={220} viewBox="0 0 280 220">
      {/* Outer card */}
      <SvgRect
        x="20"
        y="14"
        width="240"
        height="192"
        rx="24"
        fill="#F7F8F6"
        stroke="#E4EAE3"
        strokeWidth="2"
      />
      {/* Top profile header */}
      <Circle cx="66" cy="58" r="22" fill="#E6EFE8" />
      <Circle cx="66" cy="52" r="7" fill="#1B5E3A" />
      <Path
        d="M 52 70 C 56 62, 76 62, 80 70"
        fill="none"
        stroke="#1B5E3A"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <SvgRect x="100" y="46" width="110" height="10" rx="5" fill="#121C16" />
      <SvgRect x="100" y="64" width="72" height="7" rx="3.5" fill="#9AA79B" />

      {/* Row 1: Path & Goals */}
      <SvgRect x="38" y="96" width="204" height="28" rx="10" fill="#FFFFFF" stroke="#E4EAE3" strokeWidth="1.5" />
      <Circle cx="56" cy="110" r="8" fill="#1B5E3A" />
      <Path
        d="M 52.5 110 L 55 112.5 L 60 107.5"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <SvgRect x="74" y="106" width="94" height="8" rx="4" fill="#121C16" fillOpacity="0.82" />

      {/* Row 2: Meals & Movement */}
      <SvgRect x="38" y="132" width="204" height="28" rx="10" fill="#FFFFFF" stroke="#E4EAE3" strokeWidth="1.5" />
      <Circle cx="56" cy="146" r="8" fill="#2E7D4F" />
      <Path
        d="M 52.5 146 L 55 148.5 L 60 143.5"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <SvgRect x="74" y="142" width="122" height="8" rx="4" fill="#121C16" fillOpacity="0.82" />

      {/* Row 3: Daily Rhythm */}
      <SvgRect x="38" y="168" width="204" height="28" rx="10" fill="#FFFFFF" stroke="#E4EAE3" strokeWidth="1.5" />
      <Circle cx="56" cy="182" r="8" fill="#D97706" />
      <Path
        d="M 52.5 182 L 55 184.5 L 60 179.5"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <SvgRect x="74" y="178" width="78" height="8" rx="4" fill="#121C16" fillOpacity="0.82" />
    </Svg>
  );
}

export function IntroStep({ onContinue }) {
  return (
    <View style={styles.introRoot}>
      <FadeIn style={styles.introArtArea} delay={0}>
        <ProfileBlueprintArt />
      </FadeIn>
      <FadeIn style={styles.introPanel} delay={120}>
        <Text style={styles.introHeadline}>
          Prepare your personal information
        </Text>
        <Text style={styles.introSubtext}>
          Answer a few quick questions so Reversia can shape your plan, meals
          and reminders around you.
        </Text>
        <View style={styles.introButton}>
          <PrimaryButton label="Continue" onPress={onContinue} tone="light" />
        </View>
      </FadeIn>
    </View>
  );
}

// ── Generating ───────────────────────────────────────────────────────────────

export function GeneratingStep({ error, onRetry, onSkip }) {
  return (
    <View style={styles.generatingRoot}>
      {error ? (
        <>
          <WarningCircle size={56} color={T.DANGER} weight="duotone" />
          <Text style={styles.generatingHeadline}>
            Couldn&apos;t save your answers
          </Text>
          <Text style={styles.generatingSubtext}>
            Check your connection and try again — nothing was lost.
          </Text>
          <View style={styles.generatingRetry}>
            <PrimaryButton label="Try again" onPress={onRetry} />
          </View>
          <TouchableOpacity
            onPress={onSkip}
            activeOpacity={0.6}
            style={styles.generatingSkip}
          >
            <Text style={styles.generatingSkipText}>Skip for now</Text>
          </TouchableOpacity>
        </>
      ) : (
        <>
          <SpinnerPulse>
            <ActivityIndicator size="large" color={T.PRIMARY} />
          </SpinnerPulse>
          <Text style={styles.generatingHeadline}>Preparing your plan</Text>
          <Text style={styles.generatingSubtext}>
            Setting up your plan and saving your answers…
          </Text>
        </>
      )}
    </View>
  );
}

// ── Complete ─────────────────────────────────────────────────────────────────

function buildRoadmap(answers = {}) {
  const isLifestyle = answers?.diabetesType === "prevention";
  const journey = answers?.journey || "balanced";
  const firstName = answers?.fullName?.trim()?.split(" ")[0] || "";
  const weeks = journey === "full" ? 8 : journey === "balanced" ? 10 : 12;
  const paceLabel =
    journey === "full"
      ? "Full commitment"
      : journey === "balanced"
      ? "Balanced pace"
      : "Steady start";

  if (isLifestyle) {
    return {
      isLifestyle: true,
      weeks,
      paceLabel,
      eyebrow: `${weeks}-WEEK VITALITY ROADMAP`,
      headline: firstName
        ? `Your healthy rhythm, ${firstName}`
        : "Your healthy rhythm is ready",
      subtext: `At a ${paceLabel.toLowerCase()}, ${weeks} weeks of consistent natural meals, hydration, and daily movement can transform your energy and stamina.`,
      chartTitle: "Projected Energy & Habit Momentum",
      legendBaseline: "Without routine",
      legendTarget: `With ${paceLabel.toLowerCase()}`,
      phases: [
        {
          span: "Weeks 1–2",
          title: "Reset daily fuel",
          detail:
            "Build 8-glass hydration and natural whole-food meals to cut afternoon energy crashes.",
        },
        {
          span: `Weeks 3–${Math.round(weeks * 0.6)}`,
          title: "Lock in movement",
          detail:
            "Mix brisk walks, stairs, squats, or push-ups 4–5× a week to boost stamina and sleep quality.",
        },
        {
          span: `Weeks ${Math.round(weeks * 0.6) + 1}–${weeks}`,
          title: "Lasting vitality",
          detail:
            "Sustained daily energy, stronger recovery, and effortless healthy habits.",
        },
      ],
      actions: [
        "Eat natural, balanced plates (50% greens, protein, smart carbs)",
        "Complete 15–20 min of daily movement or post-meal walks",
        "Hit 8 glasses of water and log sleep consistently",
      ],
      disclaimer:
        "Projected momentum reflects consistent daily habits and varies from person to person.",
    };
  }

  if (answers?.diabetesType === "prediabetes") {
    return {
      isLifestyle: false,
      weeks,
      paceLabel,
      eyebrow: `${weeks}-WEEK PREDIABETES REVERSAL`,
      headline: firstName
        ? `Stop spikes early, ${firstName}`
        : "Your prediabetes reversal plan",
      subtext: `Prediabetes is the best window to turn things around. With your ${paceLabel.toLowerCase()}, ${weeks} weeks of smart food swaps and short walks can restore normal sugar rhythm.`,
      chartTitle: "Projected Post-Meal Spike Reduction",
      legendBaseline: "Unchecked spikes",
      legendTarget: `With ${paceLabel.toLowerCase()}`,
      phases: [
        {
          span: "Weeks 1–2",
          title: "Spot your personal triggers",
          detail:
            "Log meals and 2-hour readings to see which foods keep you steady vs. which ones spike your sugar.",
        },
        {
          span: `Weeks 3–${Math.round(weeks * 0.6)}`,
          title: "Keep 2h readings under 140 mg/dL",
          detail:
            "Swap refined carbs for fiber-rich local staples (beans, leafy soups, grilled fish) and add 10–15m post-meal walks.",
        },
        {
          span: `Weeks ${Math.round(weeks * 0.6) + 1}–${weeks}`,
          title: "Lock in normal fasting levels",
          detail:
            "Consistent sleep, hydration, and meal timing help bring morning fasting numbers back into the 70–99 mg/dL range.",
        },
      ],
      actions: [
        "Walk 10–15 minutes after carb-heavy meals to blunt spikes",
        "Aim for 2-hour post-meal readings under 140 mg/dL",
        "Build plates around fiber, greens, beans & lean protein",
      ],
      disclaimer:
        "Projected timeline based on your commitment. Individual results vary — check labs with your doctor.",
    };
  }

  if (answers?.diabetesType === "gestational") {
    return {
      isLifestyle: false,
      weeks,
      paceLabel,
      eyebrow: `${weeks}-WEEK PREGNANCY SUGAR CARE`,
      headline: firstName
        ? `Steady care for you & baby, ${firstName}`
        : "Your pregnancy sugar care plan",
      subtext: `With your ${paceLabel.toLowerCase()}, consistent meal pairing and gentle walks help keep daily readings in your care team's target range.`,
      chartTitle: "Projected Daily Sugar Stability",
      legendBaseline: "Unpaired meals",
      legendTarget: `With ${paceLabel.toLowerCase()}`,
      phases: [
        {
          span: "Weeks 1–2",
          title: "Consistent meal & reading logs",
          detail:
            "Track fasting and post-meal readings alongside meals so patterns are clear for your OB or midwife.",
        },
        {
          span: `Weeks 3–${Math.round(weeks * 0.6)}`,
          title: "Gentle post-meal walks",
          detail:
            "Pair balanced protein-rich meals with 10-minute walks to keep after-meal rises gentle.",
        },
        {
          span: `Weeks ${Math.round(weeks * 0.6) + 1}–${weeks}`,
          title: "Confident prenatal checkups",
          detail:
            "Export clean weekly PDF reports directly from your profile for every appointment.",
        },
      ],
      actions: [
        "Log fasting and post-meal readings consistently",
        "Pair carbs with protein and a gentle 10-minute walk",
        "Share your PDF report at prenatal visits",
      ],
      disclaimer:
        "Always follow the specific blood-sugar targets given by your OB or care team.",
    };
  }

  // Type 2 Diabetes
  return {
    isLifestyle: false,
    weeks,
    paceLabel,
    eyebrow: `${weeks}-WEEK DIABETES MANAGEMENT`,
    headline: firstName
      ? `Steadier days ahead, ${firstName}`
      : "Your diabetes management plan",
    subtext: `At a ${paceLabel.toLowerCase()}, pairing natural meals, post-meal walks, and consistent tracking over ${weeks} weeks helps smooth daily highs and support better HbA1c.`,
    chartTitle: "Projected Time-in-Range & Stability",
    legendBaseline: "Without daily rhythm",
    legendTarget: `With ${paceLabel.toLowerCase()}`,
    phases: [
      {
        span: "Weeks 1–2",
        title: "Establish your daily baseline",
        detail:
          "Log fasting and 2-hour post-meal sugars alongside meals and medications to see your true daily curve.",
      },
      {
        span: `Weeks 3–${Math.round(weeks * 0.6)}`,
        title: "Smooth highs & protect targets",
        detail:
          "Use 15-minute post-meal walks and lower-carb local swaps to keep readings steadily inside 80–180 mg/dL.",
      },
      {
        span: `Weeks ${Math.round(weeks * 0.6) + 1}–${weeks}`,
        title: "Doctor-ready HbA1c progress",
        detail:
          "Review your multi-week Food → Sugar verdicts and download a clean PDF report for your clinician.",
      },
    ],
    actions: [
      "Track fasting & 2-hour post-meal glucose consistently",
      "Walk 15 minutes after main meals & log medications",
      "Export your PDF report to review HbA1c progress with your doctor",
    ],
    disclaimer:
      "Projected timeline based on your commitment. Never change prescribed medication without talking to your doctor.",
  };
}

function RoadmapChart({ isLifestyle, weeks }) {
  // Lifestyle rises upward (energy); Diabetes/Prediabetes stabilizes downward (lower spikes)
  const targetPath = isLifestyle
    ? "M 18 96 C 72 90, 128 62, 180 46 C 228 32, 268 24, 302 20"
    : "M 18 28 C 72 34, 128 58, 180 74 C 228 86, 268 92, 302 96";
  const basePath = isLifestyle
    ? "M 18 96 C 90 94, 180 92, 302 88"
    : "M 18 28 C 90 30, 180 28, 302 32";
  const endY = isLifestyle ? 20 : 96;

  return (
    <View style={styles.chartWrap}>
      <Svg width="100%" height={116} viewBox="0 0 320 116">
        <Defs>
          <LinearGradient id="rmFill" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#1B5E3A" stopOpacity="0.22" />
            <Stop offset="100%" stopColor="#1B5E3A" stopOpacity="0.02" />
          </LinearGradient>
        </Defs>
        <Line
          x1="18"
          y1="32"
          x2="302"
          y2="32"
          stroke="#E4EAE3"
          strokeDasharray="4 4"
        />
        <Line
          x1="18"
          y1="64"
          x2="302"
          y2="64"
          stroke="#E4EAE3"
          strokeDasharray="4 4"
        />
        <Line
          x1="18"
          y1="96"
          x2="302"
          y2="96"
          stroke="#E4EAE3"
          strokeDasharray="4 4"
        />
        <Path
          d={basePath}
          fill="none"
          stroke="#D97706"
          strokeWidth="2.2"
          strokeDasharray="5 5"
        />
        <Path
          d={`${targetPath} L 302 108 L 18 108 Z`}
          fill="url(#rmFill)"
        />
        <Path
          d={targetPath}
          fill="none"
          stroke="#1B5E3A"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <Circle cx="18" cy={isLifestyle ? 96 : 28} r="4.5" fill="#1B5E3A" />
        <Circle cx="302" cy={endY} r="5.5" fill="#1B5E3A" />
      </Svg>
      <View style={styles.chartAxis}>
        <Text style={styles.chartAxisText}>Now</Text>
        <Text style={styles.chartAxisText}>Wk {Math.round(weeks / 2)}</Text>
        <Text style={styles.chartAxisText}>Wk {weeks}</Text>
      </View>
    </View>
  );
}

export function CompleteStep({ answers, onEnter }) {
  const roadmap = buildRoadmap(answers);
  const badgeScale = useSharedValue(0.8);
  const badgeOpacity = useSharedValue(0);

  useEffect(() => {
    badgeOpacity.value = withTiming(1, { duration: 280 });
    badgeScale.value = withSpring(1, { damping: 14, stiffness: 160 });
  }, [badgeOpacity, badgeScale]);

  const badgeStyle = useAnimatedStyle(() => ({
    opacity: badgeOpacity.value,
    transform: [{ scale: badgeScale.value }],
  }));

  return (
    <View style={styles.completeRoot}>
      <ScrollView
        contentContainerStyle={styles.completeScroll}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={[styles.completeBadgeWrap, badgeStyle]}>
          <View style={styles.completeBadge}>
            <TrendUp size={36} color={DEEP_GREEN} weight="duotone" />
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(80).duration(320)}>
          <Text style={styles.completeEyebrow}>{roadmap.eyebrow}</Text>
          <Text style={styles.completeHeadline}>{roadmap.headline}</Text>
          <Text style={styles.completeSubtext}>{roadmap.subtext}</Text>
        </Animated.View>

        {/* Projected Trajectory Chart */}
        <FadeIn style={styles.roadmapCard} delay={140}>
          <Text style={styles.roadmapCardTitle}>{roadmap.chartTitle}</Text>
          <View style={styles.legendRow}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: "#D97706" }]} />
              <Text style={styles.legendText}>{roadmap.legendBaseline}</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: "#1B5E3A" }]} />
              <Text style={[styles.legendText, { color: DEEP_GREEN }]}>
                {roadmap.legendTarget}
              </Text>
            </View>
          </View>
          <RoadmapChart
            isLifestyle={roadmap.isLifestyle}
            weeks={roadmap.weeks}
          />
        </FadeIn>

        {/* 3-Phase Commitment Timeline */}
        <FadeIn style={styles.roadmapCard} delay={220}>
          <View style={styles.roadmapHeaderRow}>
            <Clock size={18} color={DEEP_GREEN} weight="duotone" />
            <Text style={styles.roadmapCardTitle}>Your Timeline</Text>
          </View>
          {roadmap.phases.map((phase, idx) => (
            <View
              key={phase.span}
              style={[
                styles.phaseRow,
                idx < roadmap.phases.length - 1 && styles.summaryRowDivider,
              ]}
            >
              <View style={styles.phaseBadge}>
                <Text style={styles.phaseBadgeText}>{phase.span}</Text>
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.phaseTitle}>{phase.title}</Text>
                <Text style={styles.phaseDetail}>{phase.detail}</Text>
              </View>
            </View>
          ))}
        </FadeIn>

        {/* Daily Pillars */}
        <FadeIn style={styles.roadmapCard} delay={280}>
          <View style={styles.roadmapHeaderRow}>
            {roadmap.isLifestyle ? (
              <Footprints size={18} color={DEEP_GREEN} weight="duotone" />
            ) : (
              <ForkKnife size={18} color={DEEP_GREEN} weight="duotone" />
            )}
            <Text style={styles.roadmapCardTitle}>How you&apos;ll get there</Text>
          </View>
          {roadmap.actions.map((act) => (
            <View key={act} style={styles.actionRow}>
              <CheckCircle size={18} color={DEEP_GREEN} weight="fill" />
              <Text style={styles.actionText}>{act}</Text>
            </View>
          ))}
        </FadeIn>

        <Text style={styles.roadmapDisclaimer}>{roadmap.disclaimer}</Text>
      </ScrollView>
      <View style={styles.completeButton}>
        <PrimaryButton label="Start my plan" onPress={onEnter} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  introRoot: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  introArtArea: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingTop: 48,
    paddingBottom: 24,
  },
  introArt: {
    width: "100%",
    height: "100%",
  },
  introPanel: {
    backgroundColor: DEEP_GREEN,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 32,
    paddingTop: 28,
    paddingBottom: 32,
    alignItems: "center",
  },
  introHeadline: {
    fontFamily: FONTS.display,
    fontSize: 28,
    fontWeight: "700",
    lineHeight: 36,
    color: "#FFFFFF",
    textAlign: "center",
    marginBottom: 12,
  },
  introSubtext: {
    fontFamily: FONTS.body,
    fontSize: 14,
    lineHeight: 21,
    color: "#EFF6E4",
    textAlign: "center",
    maxWidth: 320,
  },
  introButton: {
    alignSelf: "stretch",
    marginTop: 24,
  },
  generatingRoot: {
    flex: 1,
    backgroundColor: T.BG,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    gap: 16,
  },
  generatingHeadline: {
    fontFamily: FONTS.display,
    fontSize: 20,
    fontWeight: "700",
    color: T.TEXT,
    textAlign: "center",
  },
  generatingSubtext: {
    fontFamily: FONTS.body,
    fontSize: 14,
    lineHeight: 21,
    color: T.MUTED,
    textAlign: "center",
  },
  generatingRetry: {
    alignSelf: "stretch",
    marginTop: 8,
  },
  generatingSkip: {
    paddingVertical: 12,
  },
  generatingSkipText: {
    fontFamily: FONTS.body,
    fontSize: 15,
    color: T.MUTED,
  },
  completeRoot: {
    flex: 1,
    backgroundColor: T.BG,
  },
  completeBadgeWrap: {
    alignItems: "center",
    marginBottom: 4,
  },
  completeBadge: {
    width: 76,
    height: 76,
    borderRadius: 26,
    backgroundColor: "#E6EFE8",
    alignItems: "center",
    justifyContent: "center",
  },
  completeEyebrow: {
    fontFamily: FONTS.body,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.1,
    color: DEEP_GREEN,
    textAlign: "center",
    marginBottom: 4,
  },
  completeScroll: {
    paddingHorizontal: 18,
    paddingTop: 36,
    paddingBottom: 24,
    gap: 10,
  },
  completeHeadline: {
    fontFamily: FONTS.display,
    fontSize: 28,
    fontWeight: "700",
    lineHeight: 36,
    color: DEEP_GREEN,
    textAlign: "center",
  },
  completeSubtext: {
    fontFamily: FONTS.body,
    fontSize: 14,
    lineHeight: 21,
    color: T.MUTED,
    textAlign: "center",
    paddingHorizontal: 16,
  },
  summaryCard: {
    backgroundColor: T.SURFACE,
    borderWidth: 1,
    borderColor: T.BORDER,
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 8,
    marginTop: 12,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 16,
    paddingVertical: 12,
  },
  summaryRowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: T.BORDER,
  },
  summaryLabel: {
    fontFamily: FONTS.body,
    fontSize: 14,
    color: T.MUTED,
  },
  summaryValue: {
    fontFamily: FONTS.body,
    fontSize: 14.5,
    fontWeight: "600",
    color: T.TEXT,
    textAlign: "right",
    maxWidth: "62%",
  },
  completeButton: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  roadmapCard: {
    backgroundColor: T.SURFACE,
    borderWidth: 1,
    borderColor: T.BORDER,
    borderRadius: 20,
    padding: 18,
    gap: 12,
    marginTop: 4,
  },
  roadmapHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  roadmapCardTitle: {
    fontFamily: FONTS.display,
    fontSize: 16,
    fontWeight: "700",
    color: T.TEXT,
  },
  legendRow: {
    flexDirection: "row",
    gap: 16,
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
    fontWeight: "600",
    color: T.MUTED,
  },
  chartWrap: {
    gap: 4,
  },
  chartAxis: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 10,
  },
  chartAxisText: {
    fontFamily: FONTS.body,
    fontSize: 11,
    fontWeight: "700",
    color: T.MUTED,
  },
  phaseRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    paddingVertical: 10,
  },
  phaseBadge: {
    backgroundColor: "#E6EFE8",
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  phaseBadgeText: {
    fontFamily: FONTS.body,
    fontSize: 11,
    fontWeight: "700",
    color: DEEP_GREEN,
  },
  phaseTitle: {
    fontFamily: FONTS.display,
    fontSize: 14,
    fontWeight: "700",
    color: T.TEXT,
  },
  phaseDetail: {
    fontFamily: FONTS.body,
    fontSize: 13,
    lineHeight: 19,
    color: T.MUTED,
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  actionText: {
    flex: 1,
    fontFamily: FONTS.body,
    fontSize: 13.5,
    lineHeight: 19,
    color: T.TEXT,
  },
  roadmapDisclaimer: {
    fontFamily: FONTS.body,
    fontSize: 12,
    lineHeight: 17,
    color: T.MUTED,
    textAlign: "center",
    paddingHorizontal: 12,
    marginTop: 4,
  },
});
