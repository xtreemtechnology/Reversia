// Mode configuration derived from profile.diabetesType:
//   "prevention"  -> Healthy Lifestyle (no clinical diabetes UI)
//   "prediabetes" -> Prediabetes (food-first + gentle glucose insights)
//   "type2"       -> Type 2 Diabetes (full glucose + reversal companion)

export function normalizeAppMode(diabetesType) {
  if (diabetesType === "prevention") return "prevention";
  if (diabetesType === "prediabetes") return "prediabetes";
  if (diabetesType === "gestational") return "gestational";
  return "type2";
}

export function getAppMode(diabetesType) {
  const mode = normalizeAppMode(diabetesType);

  if (mode === "prevention") {
    return {
      mode,
      label: "Healthy Lifestyle",
      isLifestyle: true,
      isPrediabetes: false,
      isType2: false,
      showGlucose: false,
      showPostMealSugarReminders: false,
      showMedication: true,
      showExerciseTypes: true,
      showHealthyHabits: true,
      planLabel: "Natural Energy Plan",
      planStartTitle: "Start your 12-week Natural Energy Plan",
      planStartBody:
        "Build steady daily energy with whole foods, movement, hydration, and restorative sleep.",
    };
  }

  if (mode === "prediabetes") {
    return {
      mode,
      label: "Prediabetes",
      isLifestyle: false,
      isPrediabetes: true,
      isType2: false,
      showGlucose: true,
      showPostMealSugarReminders: true,
      showMedication: true,
      showExerciseTypes: true,
      showHealthyHabits: true,
      planLabel: "Blood Sugar Reversal",
      planStartTitle: "Start your 12-week Reversal Plan",
      planStartBody:
        "Catch spikes early with natural foods, post-meal walks, and gentle sugar check-ins.",
    };
  }

  if (mode === "gestational") {
    return {
      mode,
      label: "Gestational Diabetes",
      isLifestyle: false,
      isPrediabetes: false,
      isType2: true,
      isGestational: true,
      showGlucose: true,
      showPostMealSugarReminders: true,
      showMedication: true,
      showExerciseTypes: true,
      showHealthyHabits: true,
      planLabel: "Pregnancy Sugar Care",
      planStartTitle: "Start your 12-week Sugar Care Plan",
      planStartBody:
        "Track meals, post-meal walks, and readings to share clearly with your OB/clinician.",
    };
  }

  return {
    mode: "type2",
    label: "Type 2 Diabetes",
    isLifestyle: false,
    isPrediabetes: false,
    isType2: true,
    showGlucose: true,
    showPostMealSugarReminders: true,
    showMedication: true,
    showExerciseTypes: true,
    showHealthyHabits: true,
    planLabel: "Reversal Plan",
    planStartTitle: "Start your 12-week Reversal Plan",
    planStartBody:
      "A gentle guide to steadier sugar — natural food, small habits, and a weekly check-in.",
  };
}

/**
 * Compute a 0-100 Daily Vitality Score from today's real logs.
 * Used in Healthy Lifestyle mode (and as a general wellness signal)
 * without making unvalidated "biological age" medical claims.
 */
export function computeDailyVitality(todayLogs = []) {
  const meals = todayLogs.filter((l) => l?.category === "meal").length;
  const water = todayLogs
    .filter((l) => l?.category === "water" || l?.category === "hydration")
    .reduce((sum, l) => {
      if (typeof l?.glasses === "number") return sum + l.glasses;
      if (typeof l?.liters === "number")
        return sum + Math.max(1, Math.round(l.liters / 0.25));
      return sum + 1;
    }, 0);
  const movement = todayLogs.filter((l) => l?.category === "movement").length;
  const sleep = todayLogs.some((l) => l?.category === "sleep");
  const habit = todayLogs.some(
    (l) => l?.category === "habit" || l?.category === "body_check"
  );

  let score = 0;
  score += Math.min(25, meals * 10); // up to 25 pts for meals
  score += Math.min(25, Math.round((water / 8) * 25)); // up to 25 pts for 8 glasses
  score += movement > 0 ? 25 : 0; // 25 pts for movement/exercise
  score += sleep ? 15 : 0; // 15 pts for logging sleep
  score += habit ? 10 : 0; // 10 pts for deep breaths / body check

  return {
    score: Math.min(100, score),
    meals,
    water,
    movement,
    sleep,
    habit,
  };
}
