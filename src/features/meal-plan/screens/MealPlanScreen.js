// src/features/meal-plan/screens/MealPlanScreen.js
// Home screen of the 7-day meal plan: one card per day with its three
// meals (and snack where the day has one), tapping a meal opens its
// recipe, and the grouped weekly shopping list at the bottom. Carb
// notes are a simple guide from the food data — not measured
// glycaemic index values.

import React, { useEffect, useMemo, useState } from "react";
import {
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  ArrowsLeftRight,
  CaretLeft,
  CaretRight,
  CheckCircle,
  CheckSquare,
  Square,
  X,
} from "phosphor-react-native";
import { useTheme } from "../../../theme/ThemeProvider";
import { FONTS } from "../../../theme/tokens";
import FadeIn from "../../home/components/FadeIn";
import PressScale from "../../home/components/PressScale";
import {
  MEAL_PLAN,
  MEAL_PLAN_DISCLAIMER,
  SLOT_LABELS,
} from "../data/mealPlanData";
import { getMealById, getMealsForSlot } from "../services/mealPlanService";

const SHOPPING_CHECKED_KEY = "@reversia_shopping_checked";
const MEAL_SWAPS_KEY = "@reversia_meal_plan_swaps";

function carbLabel(carbNote) {
  return carbNote === "low" ? "Low carb note" : "Medium carb note";
}

export default function MealPlanScreen({ navigation }) {
  const { colors } = useTheme();
  const [checkedItems, setCheckedItems] = useState({});
  const [swaps, setSwaps] = useState({});
  const [swapTarget, setSwapTarget] = useState(null);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      AsyncStorage.getItem(SHOPPING_CHECKED_KEY),
      AsyncStorage.getItem(MEAL_SWAPS_KEY),
    ])
      .then(([checkedRaw, swapsRaw]) => {
        if (!mounted) return;
        if (checkedRaw) setCheckedItems(JSON.parse(checkedRaw) || {});
        if (swapsRaw) setSwaps(JSON.parse(swapsRaw) || {});
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const toggleShopItem = (ingredient) => {
    setCheckedItems((prev) => {
      const next = { ...prev };
      if (next[ingredient]) delete next[ingredient];
      else next[ingredient] = true;
      AsyncStorage.setItem(SHOPPING_CHECKED_KEY, JSON.stringify(next)).catch(
        () => {}
      );
      return next;
    });
  };

  const clearCheckedItems = () => {
    setCheckedItems({});
    AsyncStorage.removeItem(SHOPPING_CHECKED_KEY).catch(() => {});
  };

  const applySwap = (originalMealId, replacementMealId) => {
    setSwaps((prev) => {
      const next = { ...prev };
      if (!replacementMealId || replacementMealId === originalMealId) {
        delete next[originalMealId];
      } else {
        next[originalMealId] = replacementMealId;
      }
      AsyncStorage.setItem(MEAL_SWAPS_KEY, JSON.stringify(next)).catch(
        () => {}
      );
      return next;
    });
    setSwapTarget(null);
  };

  const effectivePlan = useMemo(
    () =>
      MEAL_PLAN.map((dayPlan) => ({
        ...dayPlan,
        meals: dayPlan.meals.map((meal) => {
          const swapped = swaps[meal.id] ? getMealById(swaps[meal.id]) : null;
          return swapped
            ? { ...swapped, originalId: meal.id, isSwapped: true }
            : { ...meal, originalId: meal.id, isSwapped: false };
        }),
      })),
    [swaps]
  );

  const shoppingList = useMemo(() => {
    const counts = new Map();
    effectivePlan.forEach((dayPlan) => {
      dayPlan.meals.forEach((meal) => {
        (meal.ingredients || []).forEach((ingredient) => {
          counts.set(ingredient, (counts.get(ingredient) || 0) + 1);
        });
      });
    });
    return Array.from(counts.entries())
      .map(([ingredient, count]) => ({ ingredient, count }))
      .sort(
        (a, b) => b.count - a.count || a.ingredient.localeCompare(b.ingredient)
      );
  }, [effectivePlan]);

  const swapOptions = useMemo(() => {
    if (!swapTarget) return [];
    return getMealsForSlot(swapTarget.slot).filter(
      (m) => m.id !== swapTarget.currentId
    );
  }, [swapTarget]);

  const checkedCount = Object.keys(checkedItems).length;
  const weekTotals = useMemo(() => {
    let meals = 0;
    let snacks = 0;
    MEAL_PLAN.forEach((dayPlan) => {
      dayPlan.meals.forEach((meal) => {
        if (meal.slot === "snack") snacks += 1;
        else meals += 1;
      });
    });
    return { days: MEAL_PLAN.length, meals, snacks };
  }, []);

  const styles = makeStyles(colors);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <TouchableOpacity
          onPress={() => navigation?.goBack()}
          activeOpacity={0.8}
          style={styles.backRow}
        >
          <CaretLeft size={18} color={colors.primary} weight="bold" />
          <Text style={styles.backText}>Plan</Text>
        </TouchableOpacity>

        <FadeIn delay={0}>
          <View style={styles.header}>
            <Text style={styles.title}>7-Day Meal Plan</Text>
            <Text style={styles.subtitle}>
              A week of natural-food meals from the Food Guide — breakfast,
              lunch and dinner, with a snack on some days.
            </Text>
          </View>
        </FadeIn>

        <FadeIn delay={60}>
          <View style={styles.heroCard}>
            <Text style={styles.heroOverline}>Your week at a glance</Text>
            <Text style={styles.heroBig}>
              {weekTotals.days} days · {weekTotals.meals} meals
            </Text>
            <Text style={styles.heroSub}>
              {weekTotals.snacks > 0
                ? `Plus ${weekTotals.snacks} snacks — every meal from the Food Guide.`
                : "Every meal from the Food Guide."}
            </Text>
          </View>
        </FadeIn>

        {effectivePlan.map((dayPlan, dayIndex) => (
          <FadeIn key={dayPlan.day} delay={Math.min(120 + dayIndex * 60, 420)}>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>
                Day {dayPlan.day} — {dayPlan.title}
              </Text>
              {dayPlan.meals.map((meal, index) => (
                <View key={meal.originalId}>
                  <View style={styles.mealRow}>
                    <PressScale
                      onPress={() =>
                        navigation?.navigate("MealDetail", { mealId: meal.id })
                      }
                      style={styles.mealTextWrap}
                      accessibilityLabel={`${SLOT_LABELS[meal.slot]}: ${
                        meal.title
                      }`}
                    >
                      <Text style={styles.slotLabel}>
                        {SLOT_LABELS[meal.slot]}
                        {meal.isSwapped ? " · Swapped" : ""}
                      </Text>
                      <Text style={styles.mealName}>{meal.title}</Text>
                      <Text style={styles.mealMeta}>
                        {meal.prepTime} min · {carbLabel(meal.carbNote)}
                      </Text>
                    </PressScale>
                    <TouchableOpacity
                      onPress={() =>
                        setSwapTarget({
                          originalId: meal.originalId,
                          currentId: meal.id,
                          slot: meal.slot,
                        })
                      }
                      activeOpacity={0.8}
                      style={styles.swapBtn}
                      accessibilityLabel={`Swap ${meal.title}`}
                    >
                      <ArrowsLeftRight
                        size={16}
                        color={colors.primary}
                        weight="duotone"
                      />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() =>
                        navigation?.navigate("MealDetail", { mealId: meal.id })
                      }
                      activeOpacity={0.8}
                    >
                      <CaretRight
                        size={18}
                        color={colors.mutedForeground}
                        weight="bold"
                      />
                    </TouchableOpacity>
                  </View>
                  {index < dayPlan.meals.length - 1 ? (
                    <View style={styles.divider} />
                  ) : null}
                </View>
              ))}
            </View>
          </FadeIn>
        ))}

        <FadeIn delay={180}>
          <View style={styles.card}>
            <View style={styles.shopHeaderRow}>
              <Text style={styles.cardTitle}>Shopping list for the week</Text>
              {checkedCount > 0 ? (
                <TouchableOpacity onPress={clearCheckedItems} activeOpacity={0.8}>
                  <Text style={styles.clearText}>
                    Clear ({checkedCount})
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
            <Text style={styles.muted}>
              Tap items to check them off as you shop.
            </Text>
            {shoppingList.map((item) => {
              const checked = !!checkedItems[item.ingredient];
              return (
                <TouchableOpacity
                  key={item.ingredient}
                  onPress={() => toggleShopItem(item.ingredient)}
                  activeOpacity={0.75}
                  style={styles.shopRow}
                >
                  {checked ? (
                    <CheckSquare
                      size={20}
                      color={colors.primary}
                      weight="fill"
                    />
                  ) : (
                    <Square
                      size={20}
                      color={colors.mutedForeground}
                      weight="regular"
                    />
                  )}
                  <Text
                    style={[
                      styles.shopIngredient,
                      checked && styles.shopIngredientChecked,
                    ]}
                  >
                    {item.ingredient}
                  </Text>
                  <Text style={styles.shopCount}>× {item.count}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </FadeIn>

        <FadeIn delay={240}>
          <View style={[styles.card, styles.disclaimerCard]}>
            <Text style={styles.muted}>{MEAL_PLAN_DISCLAIMER}</Text>
          </View>
        </FadeIn>
      </ScrollView>

      <Modal
        visible={!!swapTarget}
        transparent
        animationType="fade"
        onRequestClose={() => setSwapTarget(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.shopHeaderRow}>
              <Text style={styles.cardTitle}>
                Swap {swapTarget ? SLOT_LABELS[swapTarget.slot] : "meal"}
              </Text>
              <TouchableOpacity onPress={() => setSwapTarget(null)}>
                <X size={20} color={colors.mutedForeground} weight="bold" />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 320 }}>
              {swapOptions.map((opt) => (
                <TouchableOpacity
                  key={opt.id}
                  onPress={() => applySwap(swapTarget.originalId, opt.id)}
                  style={styles.swapOptionRow}
                  activeOpacity={0.8}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.mealName}>{opt.title}</Text>
                    <Text style={styles.mealMeta}>
                      {opt.prepTime} min · {carbLabel(opt.carbNote)}
                    </Text>
                  </View>
                  <CheckCircle
                    size={20}
                    color={colors.primary}
                    weight="duotone"
                  />
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function makeStyles(colors) {
  return StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: colors.background,
    },
    scroll: {
      paddingHorizontal: 20,
      paddingTop: 16,
      paddingBottom: 120,
      gap: 16,
    },
    backRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 2,
      alignSelf: "flex-start",
    },
    backText: {
      fontFamily: FONTS.body,
      fontSize: 15,
      fontWeight: "600",
      color: colors.primary,
    },
    header: {
      gap: 4,
    },
    title: {
      fontFamily: FONTS.display,
      fontSize: 30,
      fontWeight: "800",
      color: colors.text,
      letterSpacing: -0.5,
    },
    subtitle: {
      fontFamily: FONTS.body,
      fontSize: 15,
      color: colors.mutedForeground,
      lineHeight: 21,
    },
    heroCard: {
      backgroundColor: colors.muted,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 28,
      padding: 22,
      gap: 4,
    },
    heroOverline: {
      fontFamily: FONTS.body,
      fontSize: 11,
      fontWeight: "800",
      color: colors.primary,
      letterSpacing: 1.1,
      textTransform: "uppercase",
    },
    heroBig: {
      fontFamily: FONTS.display,
      fontSize: 26,
      fontWeight: "800",
      color: colors.text,
      letterSpacing: -0.5,
      lineHeight: 32,
    },
    heroSub: {
      fontFamily: FONTS.body,
      fontSize: 14,
      color: colors.mutedForeground,
      lineHeight: 20,
    },
    card: {
      backgroundColor: colors.card,
      borderRadius: 24,
      paddingHorizontal: 20,
      paddingVertical: 18,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 4,
    },
    disclaimerCard: {
      backgroundColor: colors.muted,
    },
    cardTitle: {
      fontFamily: FONTS.display,
      fontSize: 17,
      fontWeight: "700",
      color: colors.text,
      marginBottom: 4,
    },
    mealRow: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 10,
      gap: 12,
    },
    mealTextWrap: {
      flex: 1,
      gap: 2,
    },
    slotLabel: {
      fontFamily: FONTS.body,
      fontSize: 12,
      fontWeight: "700",
      color: colors.primary,
      textTransform: "uppercase",
    },
    mealName: {
      fontFamily: FONTS.display,
      fontSize: 15,
      fontWeight: "700",
      color: colors.text,
    },
    mealMeta: {
      fontFamily: FONTS.body,
      fontSize: 13,
      color: colors.mutedForeground,
      lineHeight: 18,
    },
    divider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: colors.border,
    },
    shopRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
      paddingVertical: 6,
    },
    shopHeaderRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
    },
    clearText: {
      fontFamily: FONTS.body,
      fontSize: 13,
      fontWeight: "700",
      color: colors.primary,
    },
    shopIngredient: {
      flex: 1,
      fontFamily: FONTS.body,
      fontSize: 14,
      color: colors.text,
      lineHeight: 20,
    },
    shopIngredientChecked: {
      textDecorationLine: "line-through",
      color: colors.mutedForeground,
    },
    swapBtn: {
      padding: 6,
      borderRadius: 999,
      backgroundColor: `${colors.primary}15`,
    },
    modalBackdrop: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.5)",
      justifyContent: "center",
      padding: 20,
    },
    modalCard: {
      backgroundColor: colors.card,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 18,
      gap: 12,
    },
    swapOptionRow: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 10,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
      gap: 10,
    },
    shopCount: {
      fontFamily: FONTS.body,
      fontSize: 14,
      fontWeight: "700",
      color: colors.mutedForeground,
    },
    muted: {
      fontFamily: FONTS.body,
      fontSize: 14,
      color: colors.mutedForeground,
      lineHeight: 20,
    },
  });
}
