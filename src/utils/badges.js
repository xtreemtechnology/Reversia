// Computes user challenges & earned badges from real Firestore logs.

export function computeUserBadges(logs = []) {
  const all = Array.isArray(logs) ? logs : [];
  const meals = all.filter((l) => l?.category === "meal");
  const glucose = all.filter((l) => l?.category === "glucose");
  const walks = all.filter(
    (l) => l?.category === "movement" && l?.afterMeal
  );
  const workouts = all.filter((l) => l?.category === "movement");

  // Group water glasses by date string
  const waterByDay = {};
  all
    .filter((l) => l?.category === "water" || l?.category === "hydration")
    .forEach((l) => {
      const d =
        l.date ||
        (l.createdAt?.toDate
          ? l.createdAt.toDate().toISOString().slice(0, 10)
          : l.createdAt
          ? new Date(l.createdAt).toISOString().slice(0, 10)
          : null);
      if (!d) return;
      waterByDay[d] = (waterByDay[d] || 0) + (Number(l.glasses) || 1);
    });
  const maxWaterDay = Math.max(0, ...Object.values(waterByDay));

  // Count unique active days
  const activeDays = new Set();
  all.forEach((l) => {
    const d =
      l.date ||
      (l.createdAt?.toDate
        ? l.createdAt.toDate().toISOString().slice(0, 10)
        : l.createdAt
        ? new Date(l.createdAt).toISOString().slice(0, 10)
        : null);
    if (d) activeDays.add(d);
  });

  const badges = [
    {
      id: "first_log",
      title: "First Step",
      description: "Log your very first meal, reading, or activity",
      current: Math.min(1, all.length),
      target: 1,
      unlocked: all.length >= 1,
    },
    {
      id: "hydration_hero",
      title: "Hydration Hero",
      description: "Reach 8 glasses of water in a single day",
      current: Math.min(8, maxWaterDay),
      target: 8,
      unlocked: maxWaterDay >= 8,
    },
    {
      id: "post_meal_walker",
      title: "Post-Meal Walker",
      description: "Complete 3 post-meal walks",
      current: Math.min(3, walks.length),
      target: 3,
      unlocked: walks.length >= 3,
    },
    {
      id: "natural_eater",
      title: "Natural Eater",
      description: "Log 10 meals in your diary",
      current: Math.min(10, meals.length),
      target: 10,
      unlocked: meals.length >= 10,
    },
    {
      id: "active_mover",
      title: "Active Mover",
      description: "Log 5 workouts or walks",
      current: Math.min(5, workouts.length),
      target: 5,
      unlocked: workouts.length >= 5,
    },
    {
      id: "sugar_tracker",
      title: "Consistent Tracker",
      description: "Log 5 blood sugar readings",
      current: Math.min(5, glucose.length),
      target: 5,
      unlocked: glucose.length >= 5,
    },
    {
      id: "seven_day_streak",
      title: "7-Day Rhythm",
      description: "Stay active across 7 different days",
      current: Math.min(7, activeDays.size),
      target: 7,
      unlocked: activeDays.size >= 7,
    },
  ];

  const unlockedCount = badges.filter((b) => b.unlocked).length;
  return { badges, unlockedCount, totalCount: badges.length };
}
