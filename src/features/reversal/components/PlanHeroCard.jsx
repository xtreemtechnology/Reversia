// components/reversal/PlanHeroCard.jsx
//
// The green hero card from the fresh reference: one bold card that shows
// where the 12-week Reversal Plan stands. Used on Home and on Profile so
// the plan looks the same everywhere. No Pro tier, no paywall — the plan
// is the app's own feature.

import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { ArrowRight, Target } from "phosphor-react-native";
import { T, FONTS } from "../../../theme/tokens";
import PressScale from "../../home/components/PressScale";
import {
  calculateProgress,
  getPhaseForWeek,
  getNextMilestone,
} from "../services/reversalService";

export default function PlanHeroCard({ plan, onPress, style, appMode }) {
  const startTitle =
    appMode?.planStartTitle || "Start your 12-week Reversal Plan";
  const startBody =
    appMode?.planStartBody ||
    "A gentle guide to steadier sugar — natural food, small habits, and a weekly check-in.";
  const planLabel = appMode?.planLabel || "Reversal Plan";

  if (!plan?.startDate) {
    return (
      <PressScale
        style={[styles.card, style]}
        onPress={onPress}
        accessibilityLabel={startTitle}
      >
        <View style={styles.iconCircle}>
          <Target size={22} color="#FFFFFF" weight="duotone" />
        </View>
        <Text style={styles.title}>{startTitle}</Text>
        <Text style={styles.body}>{startBody}</Text>
        <View style={styles.cta}>
          <Text style={styles.ctaText}>Start the plan</Text>
          <ArrowRight size={15} color={T.PRIMARY} weight="bold" />
        </View>
      </PressScale>
    );
  }

  const progress = calculateProgress(plan.startDate);
  const phase = getPhaseForWeek(progress.week);
  const next = getNextMilestone(progress.week);

  return (
    <PressScale
      style={[styles.card, style]}
      onPress={onPress}
      accessibilityLabel={`${planLabel}, week ${progress.week} of 12`}
    >
      <View style={styles.topRow}>
        <View style={styles.iconCircle}>
          <Target size={22} color="#FFFFFF" weight="duotone" />
        </View>
        <Text style={styles.overline}>
          {planLabel} · Week {progress.week} of 12
        </Text>
      </View>
      <Text style={styles.title}>
        {phase ? `${phase.title} phase` : "Your reversal plan"}
      </Text>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${progress.percent}%` }]} />
      </View>
      <Text style={styles.body}>
        {phase ? phase.focus : "Keep going — small steps, every day."}
      </Text>
      {next ? (
        <Text style={styles.next}>
          Next: {next.title} — week {next.week}
        </Text>
      ) : (
        <Text style={styles.next}>
          Final week — review your numbers with your doctor.
        </Text>
      )}
      <View style={styles.cta}>
        <Text style={styles.ctaText}>View your plan</Text>
        <ArrowRight size={15} color={T.PRIMARY} weight="bold" />
      </View>
    </PressScale>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: T.PRIMARY,
    borderRadius: 22,
    padding: 20,
    marginHorizontal: 20,
    marginBottom: 4,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
  overline: {
    fontFamily: FONTS.body,
    fontSize: 11,
    fontWeight: "800",
    color: "rgba(255,255,255,0.82)",
    letterSpacing: 1.1,
    textTransform: "uppercase",
    flex: 1,
  },
  title: {
    fontFamily: FONTS.display,
    fontSize: 22,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: -0.4,
    lineHeight: 27,
    marginBottom: 12,
  },
  track: {
    height: 7,
    borderRadius: 4,
    backgroundColor: "rgba(255,255,255,0.22)",
    overflow: "hidden",
    marginBottom: 12,
  },
  fill: {
    height: "100%",
    borderRadius: 4,
    backgroundColor: "#FFFFFF",
  },
  body: {
    fontFamily: FONTS.body,
    fontSize: 14,
    color: "rgba(255,255,255,0.9)",
    lineHeight: 20,
    marginBottom: 6,
  },
  next: {
    fontFamily: FONTS.body,
    fontSize: 12,
    fontWeight: "700",
    color: "rgba(255,255,255,0.78)",
    marginBottom: 14,
  },
  cta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    paddingVertical: 13,
    gap: 6,
  },
  ctaText: {
    fontFamily: FONTS.display,
    fontSize: 14,
    fontWeight: "800",
    color: T.PRIMARY,
  },
});
