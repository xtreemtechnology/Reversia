import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Image,
  Modal,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../../../config/firebase";
import { useTheme } from "../../../theme/ThemeProvider";
import { useUserLogs } from "../../../hooks/useUserLogs";
import { useUserProfile } from "../../../hooks/useUserProfile";
import { getAppMode } from "../../../utils/appMode";
import { hapticSuccess, hapticTap } from "../../../utils/haptics";
import { showNotification } from "../../../utils/notificationService";
import secureStorage from "../../../utils/secureStorage";
import { deleteUserLog, updateUserLog } from "../../../utils/logService";
import {
  Drop,
  DropHalfBottom,
  Fire,
  Footprints,
  ForkKnife,
  MagnifyingGlass,
  Moon,
  Pill,
  Trash,
} from "phosphor-react-native";
import SolarIcon from "../../../components/SolarIcon";
import { T, FONTS } from "../../../theme/tokens";
import FadeIn from "../../home/components/FadeIn";
import PressScale from "../../home/components/PressScale";
import CountUp from "../../../components/CountUp";
import AnimatedBar from "../../../components/AnimatedBar";

const FAVORITES_KEY = "@reversia_local_favorites";

const DEFAULT_FAVORITES = [
  {
    id: "jollof",
    name: "Jollof",
    subtitle: "Staple",
    image:
      "https://ggrhecslgdflloszjkwl.supabase.co/storage/v1/object/public/user-assets/pPgHdP4qecK/components/X16anVRGLVq.png",
    icon: "plate-bold-duotone",
    tint: "rgba(139,195,74,0.13)",
    accent: T.PRIMARY,
  },
  {
    id: "pounded-yam",
    name: "Pounded Yam",
    subtitle: "Traditional",
    image:
      "https://ggrhecslgdflloszjkwl.supabase.co/storage/v1/object/public/user-assets/pPgHdP4qecK/components/Uuwn4s5TRFb.png",
    icon: "plate-bold-duotone",
    tint: "rgba(139,195,74,0.12)",
    accent: T.SECONDARY,
  },
  {
    id: "akara",
    name: "Akara",
    subtitle: "Protein-rich",
    icon: "cup-bold-duotone",
    tint: "rgba(232,163,61,0.16)",
    accent: T.AMBER,
  },
  {
    id: "moi-moi",
    name: "Moi Moi",
    subtitle: "Steamed beans",
    icon: "book-bookmark-bold-duotone",
    tint: "rgba(139,195,74,0.14)",
    accent: T.SECONDARY,
  },
];

function getLatestMeal(logs) {
  return (logs || []).find((log) => log?.category === "meal") || null;
}

function mealLabel(meal) {
  return meal?.name || meal?.type || "Last meal";
}

function buildFavoriteFromMeal(meal) {
  const label = mealLabel(meal);
  return {
    id: `meal-${Date.now()}`,
    name: label,
    subtitle: meal?.type || "From your story",
    icon: "history-bold-duotone",
    tint: "rgba(139,195,74,0.16)",
    accent: T.PRIMARY,
    sourceMealType: meal?.type || "Lunch",
  };
}

function FavoriteCard({ item, onPress, onRemove, colors }) {
  return (
    <PressScale
      onPress={onPress}
      style={styles.favoriteCard}
      accessibilityLabel={item.name}
    >
      <View style={styles.favoriteMedia}>
        {item.image ? (
          <Image source={{ uri: item.image }} style={styles.favoriteImage} />
        ) : (
          <View
            style={[styles.favoriteFallback, { backgroundColor: item.tint }]}
          >
            <SolarIcon
              name={item.icon || "plate-bold-duotone"}
              size={22}
              color={item.accent}
            />
          </View>
        )}
        <TouchableOpacity
          onPress={onRemove}
          activeOpacity={0.85}
          style={styles.removeChip}
        >
          <Text style={styles.removeChipText}>×</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.favoriteBody}>
        <Text
          style={[styles.favoriteTitle, { color: colors.foreground }]}
          numberOfLines={1}
        >
          {item.name}
        </Text>
        <Text
          style={[styles.favoriteSubtitle, { color: colors.mutedForeground }]}
          numberOfLines={1}
        >
          {item.subtitle}
        </Text>
      </View>
    </PressScale>
  );
}

export default function TrackScreen({ navigation, route }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const { logs } = useUserLogs(120, refreshTrigger);
  const {
    userData: profile,
    loading: profileLoading,
    refetch: refetchProfile,
  } = useUserProfile();
  const appMode = getAppMode(profile?.diabetesType);
  const showGlucoseUI = !profileLoading && appMode.showGlucose;

  const handleRefresh = () => {
    hapticTap();
    setRefreshing(true);
    setRefreshTrigger((n) => n + 1);
    refetchProfile?.().catch(() => {});
    setTimeout(() => setRefreshing(false), 650);
  };
  const latestMeal = getLatestMeal(logs);
  const latestMealName = mealLabel(latestMeal);

  // Today's progress — the hero moment for this screen, derived from the
  // same logs the rest of the tab already reads. Four moments make a full
  // day: a meal, enough water, a glucose reading, and a body check-in.
  const todayProgress = useMemo(() => {
    const todayStr = new Date().toDateString();
    const todayLogs = (logs || []).filter(
      (log) =>
        log?.createdAt && new Date(log.createdAt).toDateString() === todayStr
    );
    const meals = todayLogs.filter((log) => log?.category === "meal").length;
    const water = todayLogs
      .filter(
        (log) => log?.category === "water" || log?.category === "hydration"
      )
      .reduce((sum, log) => {
        if (typeof log?.glasses === "number") return sum + log.glasses;
        if (typeof log?.liters === "number")
          return sum + Math.max(1, Math.round(log.liters / 0.25));
        return sum + 1;
      }, 0);
    const glucose = todayLogs.filter(
      (log) => log?.category === "glucose"
    ).length;
    const movement = todayLogs.filter(
      (log) => log?.category === "movement"
    ).length;
    const habit = todayLogs.some(
      (log) => log?.category === "habit" || log?.category === "body_check"
    );
    const bodyCheck = todayLogs.some((log) => log?.category === "body_check");
    const moments = showGlucoseUI
      ? (meals > 0 ? 1 : 0) +
        (water >= 4 ? 1 : 0) +
        (glucose > 0 ? 1 : 0) +
        (bodyCheck ? 1 : 0)
      : (meals > 0 ? 1 : 0) +
        (water >= 4 ? 1 : 0) +
        (movement > 0 ? 1 : 0) +
        (habit ? 1 : 0);
    return { meals, water, glucose, movement, habit, bodyCheck, moments };
  }, [logs, showGlucoseUI]);

  const [favorites, setFavorites] = useState(DEFAULT_FAVORITES);
  const [favoritesReady, setFavoritesReady] = useState(false);
  const [bodyCheckVisible, setBodyCheckVisible] = useState(false);
  const [bodyCheckSaving, setBodyCheckSaving] = useState(false);
  const [selectedMood, setSelectedMood] = useState(null);

  const [movementVisible, setMovementVisible] = useState(false);
  const [movementType, setMovementType] = useState("post_meal_walk");
  const [movementMinutes, setMovementMinutes] = useState(15);
  const [movementAfterMeal, setMovementAfterMeal] = useState(true);
  const [movementSaving, setMovementSaving] = useState(false);

  const [medVisible, setMedVisible] = useState(false);
  const [medName, setMedName] = useState("");
  const [medSaving, setMedSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(null);

  const showSavedBanner = (msg) => {
    hapticSuccess();
    showNotification({
      type: "success",
      title: "Saved",
      message: msg.replace(" ✓", ""),
      persistToServer: false,
    });
    setSavedBanner(msg);
    setTimeout(() => {
      setSavedBanner((cur) => (cur === msg ? null : cur));
    }, 2500);
  };

  const [editingLog, setEditingLog] = useState(null);
  const [editPrimaryValue, setEditPrimaryValue] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [editSaving, setEditSaving] = useState(false);

  useEffect(() => {
    if (route?.params?.focus === "body-check") {
      setBodyCheckVisible(true);
      navigation?.setParams?.({ focus: undefined });
    }
  }, [navigation, route?.params?.focus]);

  useEffect(() => {
    let mounted = true;

    const loadFavorites = async () => {
      try {
        const stored = await secureStorage.getItem(FAVORITES_KEY);
        if (!mounted) return;

        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setFavorites(parsed);
          }
        }
      } catch (_) {
        if (mounted) setFavorites(DEFAULT_FAVORITES);
      } finally {
        if (mounted) setFavoritesReady(true);
      }
    };

    loadFavorites();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!favoritesReady) return;
    secureStorage
      .setItem(FAVORITES_KEY, JSON.stringify(favorites))
      .catch(() => {});
  }, [favorites, favoritesReady]);

  const smartSuggestion = useMemo(() => {
    if (latestMeal) {
      return {
        title: latestMealName,
        body:
          latestMeal?.notes ||
          "This is the last meal Reversia saw in your story, so it can anchor the next suggestion to it.",
        why: "This matters because your next suggestion is sharper when it can compare against the exact last meal you had.",
      };
    }

    return {
      title: "Log your last meal to unlock suggestions",
      body: "Once you add a meal, Reversia can repeat it or compare it with your next log.",
      why: "This matters because smart suggestions become useful only after the app can see what you actually ate.",
    };
  }, [latestMeal, latestMealName]);

  const addLastMeal = () => {
    if (!latestMeal) return;
    const nextFavorite = buildFavoriteFromMeal(latestMeal);
    setFavorites((current) => {
      const normalized = latestMealName.trim().toLowerCase();
      const exists = current.some(
        (item) => item.name.trim().toLowerCase() === normalized
      );
      if (exists) return current;
      return [nextFavorite, ...current];
    });
  };

  const removeFavorite = (id) => {
    setFavorites((current) => current.filter((item) => item.id !== id));
  };

  const glucoseAction = () => navigation?.navigate("GlucoseLog");
  const mealAction = () => navigation?.navigate("MealEntry");
  const sleepAction = () => navigation?.navigate("SleepEntry");

  const [waterSaving, setWaterSaving] = useState(false);
  const quickAddWater = async () => {
    const uid = auth.currentUser?.uid;
    if (!uid || waterSaving) return;
    setWaterSaving(true);
    try {
      await addDoc(collection(db, "users", uid, "logs"), {
        category: "water",
        glasses: 1,
        liters: 0.25,
        date: new Date().toISOString().slice(0, 10),
        createdAt: serverTimestamp(),
        source: "quick",
      });
      showSavedBanner("Added 1 glass of water ✓");
    } catch (_) {
      Alert.alert("Could not log water", "Please try again in a moment.");
    } finally {
      setWaterSaving(false);
    }
  };

  const saveBodyCheck = async () => {
    const mood = selectedMood;
    const uid = auth.currentUser?.uid;

    if (!uid || !mood || bodyCheckSaving) {
      return;
    }

    setBodyCheckSaving(true);
    try {
      await addDoc(collection(db, "users", uid, "logs"), {
        category: "body_check",
        type: "body_check",
        value: mood,
        createdAt: serverTimestamp(),
        source: "manual",
      });
      setBodyCheckVisible(false);
      setSelectedMood(null);
    } finally {
      setBodyCheckSaving(false);
    }
  };

  const saveMovement = async () => {
    const uid = auth.currentUser?.uid;
    if (!uid || movementSaving) return;
    setMovementSaving(true);
    try {
      const EXERCISE_LABELS = {
        post_meal_walk: `${movementMinutes}m post-meal walk`,
        brisk_walk: `${movementMinutes}m brisk walk`,
        squats: `${movementMinutes} squats`,
        pushups: `${movementMinutes} push-ups`,
        stairs: `${movementMinutes}m stair climb`,
        steps: `${movementMinutes * 100} steps`,
      };
      const isReps = movementType === "squats" || movementType === "pushups";
      const isSteps = movementType === "steps";
      await addDoc(collection(db, "users", uid, "logs"), {
        category: "movement",
        type: movementType,
        minutes: isReps || isSteps ? 0 : movementMinutes,
        reps: isReps ? movementMinutes : null,
        steps: isSteps ? movementMinutes * 100 : null,
        afterMeal:
          movementType === "post_meal_walk" ? true : movementAfterMeal,
        name: EXERCISE_LABELS[movementType] || `${movementMinutes}m walk`,
        date: new Date().toISOString().slice(0, 10),
        createdAt: serverTimestamp(),
        source: "manual",
      });
      setMovementVisible(false);
      showSavedBanner(
        `Logged ${EXERCISE_LABELS[movementType] || "movement"} ✓`
      );
    } catch (_) {
      Alert.alert("Could not save", "Please try again in a moment.");
    } finally {
      setMovementSaving(false);
    }
  };

  const saveMedication = async () => {
    const uid = auth.currentUser?.uid;
    const label = medName.trim();
    if (!uid || !label || medSaving) return;
    setMedSaving(true);
    try {
      await addDoc(collection(db, "users", uid, "logs"), {
        category: "medication",
        name: label,
        taken: true,
        date: new Date().toISOString().slice(0, 10),
        createdAt: serverTimestamp(),
        source: "manual",
      });
      setMedName("");
      setMedVisible(false);
      showSavedBanner(`Logged ${label} ✓`);
    } catch (_) {
      Alert.alert("Could not save", "Please try again in a moment.");
    } finally {
      setMedSaving(false);
    }
  };

  const openEditLog = (log) => {
    setEditingLog(log);
    if (log.category === "glucose") {
      setEditPrimaryValue(String(log.value ?? ""));
    } else if (log.category === "meal") {
      setEditPrimaryValue(String(log.name || log.type || ""));
    } else if (log.category === "water" || log.category === "hydration") {
      setEditPrimaryValue(String(log.glasses ?? 1));
    } else if (log.category === "movement") {
      setEditPrimaryValue(String(log.minutes || log.reps || log.steps || 15));
    } else if (log.category === "habit" || log.category === "medication") {
      setEditPrimaryValue(String(log.name || ""));
    } else {
      setEditPrimaryValue(String(log.value ?? log.hours ?? ""));
    }
    setEditNotes(String(log.notes || ""));
  };

  const saveEditLog = async () => {
    if (!editingLog?.id || editSaving) return;
    setEditSaving(true);
    try {
      const updates = { notes: editNotes.trim() };
      if (editingLog.category === "glucose") {
        const num = parseFloat(editPrimaryValue);
        if (Number.isNaN(num) || num <= 0) {
          Alert.alert("Invalid value", "Enter a valid glucose number.");
          setEditSaving(false);
          return;
        }
        updates.value = num;
      } else if (editingLog.category === "meal") {
        if (!editPrimaryValue.trim()) {
          Alert.alert("Invalid meal", "Meal name cannot be empty.");
          setEditSaving(false);
          return;
        }
        updates.name = editPrimaryValue.trim();
      } else if (
        editingLog.category === "water" ||
        editingLog.category === "hydration"
      ) {
        const num = parseInt(editPrimaryValue, 10);
        if (Number.isNaN(num) || num <= 0) {
          Alert.alert("Invalid glasses", "Enter a positive number of glasses.");
          setEditSaving(false);
          return;
        }
        updates.glasses = num;
      } else if (editingLog.category === "movement") {
        const num = parseInt(editPrimaryValue, 10);
        if (Number.isNaN(num) || num <= 0) {
          Alert.alert("Invalid value", "Enter a positive number.");
          setEditSaving(false);
          return;
        }
        updates.minutes = num;
        updates.name = editingLog.afterMeal
          ? `${num}m post-meal walk`
          : `${num}m walk`;
      } else if (
        editingLog.category === "habit" ||
        editingLog.category === "medication"
      ) {
        if (!editPrimaryValue.trim()) {
          Alert.alert("Invalid entry", "Name cannot be empty.");
          setEditSaving(false);
          return;
        }
        updates.name = editPrimaryValue.trim();
      } else if (editPrimaryValue.trim()) {
        updates.value = editPrimaryValue.trim();
      }
      await updateUserLog(editingLog.id, updates);
      setEditingLog(null);
    } catch (_) {
      Alert.alert("Update failed", "Could not update this log.");
    } finally {
      setEditSaving(false);
    }
  };

  const confirmDeleteLog = (log) => {
    if (!log?.id) return;
    Alert.alert(
      "Delete log?",
      "This removes the entry from your history, insights, and reports.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteUserLog(log.id);
              if (editingLog?.id === log.id) setEditingLog(null);
            } catch (_) {
              Alert.alert("Delete failed", "Could not delete this log.");
            }
          },
        },
      ]
    );
  };

  const recentLogs = useMemo(() => (logs || []).slice(0, 8), [logs]);

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      <Modal
        visible={bodyCheckVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setBodyCheckVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.foreground }]}>
                Body Check
              </Text>
              <TouchableOpacity
                onPress={() => setBodyCheckVisible(false)}
                style={styles.modalClose}
              >
                <SolarIcon
                  name="close"
                  size={18}
                  color={colors.mutedForeground}
                />
              </TouchableOpacity>
            </View>
            <Text style={[styles.modalBody, { color: colors.mutedForeground }]}>
              How are you feeling right now?
            </Text>
            <View style={styles.moodGrid}>
              {[
                "Energetic",
                "Tired",
                "Hungry",
                "Craving sugar",
                "Stressed",
                "Normal",
              ].map((mood) => {
                const active = selectedMood === mood;
                return (
                  <TouchableOpacity
                    key={mood}
                    activeOpacity={0.9}
                    onPress={() => setSelectedMood(mood)}
                    style={[
                      styles.moodChip,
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
                        styles.moodChipText,
                        {
                          color: active
                            ? colors.primaryForeground
                            : colors.foreground,
                        },
                      ]}
                    >
                      {mood}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={saveBodyCheck}
              disabled={!selectedMood || bodyCheckSaving}
              style={[
                styles.modalSave,
                {
                  backgroundColor: selectedMood ? colors.primary : colors.muted,
                },
              ]}
            >
              <Text
                style={[
                  styles.modalSaveText,
                  { color: colors.primaryForeground },
                ]}
              >
                {bodyCheckSaving ? "Saving..." : "Save body check"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 124 },
        ]}
      >
        <View style={styles.header}>
          <Text style={[styles.heading, { color: colors.foreground }]}>
            Daily Log
          </Text>
          <Text style={[styles.subheading, { color: colors.mutedForeground }]}>
            {appMode.label} · Tap any card to log in seconds
          </Text>
        </View>

        {savedBanner ? (
          <View
            style={[
              styles.savedBanner,
              {
                backgroundColor: "rgba(27,94,58,0.12)",
                borderColor: colors.primary,
              },
            ]}
          >
            <Text style={[styles.savedBannerText, { color: colors.primary }]}>
              {savedBanner}
            </Text>
          </View>
        ) : null}

        {/* Hero — today's progress at a glance */}
        <FadeIn delay={0}>
          <View style={styles.heroCard}>
            <Text style={styles.heroEyebrow}>Today&apos;s progress</Text>
            <Text style={styles.heroBig}>
              {todayProgress.moments} of 4 moments captured
            </Text>
            <AnimatedBar
              percent={(todayProgress.moments / 4) * 100}
              trackStyle={styles.heroBarTrack}
              fillStyle={styles.heroBarFill}
            />
            <View style={styles.heroStats}>
              <View style={styles.heroStat}>
                <CountUp
                  value={todayProgress.meals}
                  style={styles.heroStatNum}
                />
                <Text style={styles.heroStatLabel}>Meals</Text>
              </View>
              <View style={styles.heroStat}>
                <CountUp
                  value={todayProgress.water}
                  style={styles.heroStatNum}
                />
                <Text style={styles.heroStatLabel}>Glasses</Text>
              </View>
              {showGlucoseUI ? (
                <>
                  <View style={styles.heroStat}>
                    <CountUp
                      value={todayProgress.glucose}
                      style={styles.heroStatNum}
                    />
                    <Text style={styles.heroStatLabel}>Sugar checks</Text>
                  </View>
                  <View style={styles.heroStat}>
                    <Text style={styles.heroStatNum}>
                      {todayProgress.bodyCheck ? "✓" : "–"}
                    </Text>
                    <Text style={styles.heroStatLabel}>Body check</Text>
                  </View>
                </>
              ) : (
                <>
                  <View style={styles.heroStat}>
                    <CountUp
                      value={todayProgress.movement}
                      style={styles.heroStatNum}
                    />
                    <Text style={styles.heroStatLabel}>Workouts</Text>
                  </View>
                  <View style={styles.heroStat}>
                    <Text style={styles.heroStatNum}>
                      {todayProgress.habit ? "✓" : "–"}
                    </Text>
                    <Text style={styles.heroStatLabel}>Habits</Text>
                  </View>
                </>
              )}
            </View>
          </View>
        </FadeIn>

        {/* Primary 5-second actions: mode-aware */}
        <FadeIn delay={40}>
          <View style={styles.primaryTrackRow}>
            {showGlucoseUI ? (
              <>
                <PressScale
                  onPress={glucoseAction}
                  style={[
                    styles.primaryTrackBtn,
                    {
                      backgroundColor: colors.primary,
                    },
                  ]}
                  accessibilityLabel="Log Glucose"
                >
                  <Drop size={22} color={T.WHITE} weight="fill" />
                  <Text style={[styles.primaryTrackTitle, { color: T.WHITE }]}>
                    Log Glucose
                  </Text>
                  <Text style={styles.primaryTrackSub}>Fasting or post-meal</Text>
                </PressScale>

                <PressScale
                  onPress={mealAction}
                  style={[
                    styles.primaryTrackBtn,
                    {
                      backgroundColor: colors.card,
                      borderWidth: 1,
                      borderColor: colors.border,
                    },
                  ]}
                  accessibilityLabel="Log Meal"
                >
                  <ForkKnife
                    size={22}
                    color={colors.primary}
                    weight="duotone"
                  />
                  <Text
                    style={[
                      styles.primaryTrackTitle,
                      { color: colors.foreground },
                    ]}
                  >
                    Log Meal
                  </Text>
                  <Text
                    style={[
                      styles.primaryTrackSub,
                      { color: colors.mutedForeground },
                    ]}
                  >
                    Search or quick-add
                  </Text>
                </PressScale>
              </>
            ) : (
              <>
                <PressScale
                  onPress={mealAction}
                  style={[
                    styles.primaryTrackBtn,
                    {
                      backgroundColor: colors.primary,
                    },
                  ]}
                  accessibilityLabel="Log Meal"
                >
                  <ForkKnife size={22} color={T.WHITE} weight="fill" />
                  <Text style={[styles.primaryTrackTitle, { color: T.WHITE }]}>
                    Log Meal
                  </Text>
                  <Text style={styles.primaryTrackSub}>
                    Natural food &amp; fuel
                  </Text>
                </PressScale>

                <PressScale
                  onPress={() => setMovementVisible(true)}
                  style={[
                    styles.primaryTrackBtn,
                    {
                      backgroundColor: colors.card,
                      borderWidth: 1,
                      borderColor: colors.border,
                    },
                  ]}
                  accessibilityLabel="Log Workout"
                >
                  <Fire size={22} color={colors.primary} weight="duotone" />
                  <Text
                    style={[
                      styles.primaryTrackTitle,
                      { color: colors.foreground },
                    ]}
                  >
                    Log Workout
                  </Text>
                  <Text
                    style={[
                      styles.primaryTrackSub,
                      { color: colors.mutedForeground },
                    ]}
                  >
                    Walk, squats, stairs
                  </Text>
                </PressScale>
              </>
            )}
          </View>
        </FadeIn>

        {/* Clean 2-column quick-log grid (strictly tailored per mode) */}
        <FadeIn delay={80}>
          <View style={styles.quickGrid}>
            <PressScale
              onPress={quickAddWater}
              style={[
                styles.quickTile,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                },
              ]}
              accessibilityLabel="Add 1 glass of water"
            >
              <View
                style={[
                  styles.quickTileIcon,
                  { backgroundColor: "rgba(27,94,58,0.10)" },
                ]}
              >
                <DropHalfBottom
                  size={20}
                  color={colors.primary}
                  weight="duotone"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.quickTileTitle, { color: colors.foreground }]}>
                  {waterSaving ? "Adding..." : "+1 Glass Water"}
                </Text>
                <Text
                  style={[styles.quickTileSub, { color: colors.mutedForeground }]}
                >
                  {todayProgress.water}/8 today
                </Text>
              </View>
            </PressScale>

            <PressScale
              onPress={() =>
                appMode.isLifestyle
                  ? setMovementVisible(true)
                  : navigation?.navigate("PostMealWalk", {
                      mealType: "Breakfast",
                    })
              }
              style={[
                styles.quickTile,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                },
              ]}
              accessibilityLabel="Log Exercise or Steps"
            >
              <View
                style={[
                  styles.quickTileIcon,
                  { backgroundColor: "rgba(27,94,58,0.10)" },
                ]}
              >
                <Footprints
                  size={20}
                  color={colors.primary}
                  weight="duotone"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.quickTileTitle, { color: colors.foreground }]}>
                  {appMode.isLifestyle ? "Exercise & Steps" : "Post-meal Walk"}
                </Text>
                <Text
                  style={[styles.quickTileSub, { color: colors.mutedForeground }]}
                >
                  {appMode.isLifestyle
                    ? "Walk, squats, stairs"
                    : "Lower post-meal rise"}
                </Text>
              </View>
            </PressScale>

            {(appMode.isLifestyle || appMode.isType2) && (
              <PressScale
                onPress={() => setMedVisible(true)}
                style={[
                  styles.quickTile,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                  },
                ]}
                accessibilityLabel="Log Medication or Vitamins"
              >
                <View
                  style={[
                    styles.quickTileIcon,
                    { backgroundColor: "rgba(27,94,58,0.10)" },
                  ]}
                >
                  <Pill size={20} color={colors.primary} weight="duotone" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.quickTileTitle, { color: colors.foreground }]}>
                    {appMode.isLifestyle ? "Vitamins" : "Medication"}
                  </Text>
                  <Text
                    style={[styles.quickTileSub, { color: colors.mutedForeground }]}
                  >
                    Daily check-in
                  </Text>
                </View>
              </PressScale>
            )}

            <PressScale
              onPress={sleepAction}
              style={[
                styles.quickTile,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                },
              ]}
              accessibilityLabel="Log Sleep"
            >
              <View
                style={[
                  styles.quickTileIcon,
                  { backgroundColor: "rgba(27,94,58,0.10)" },
                ]}
              >
                <Moon size={20} color={colors.primary} weight="duotone" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.quickTileTitle, { color: colors.foreground }]}>
                  Log Sleep
                </Text>
                <Text
                  style={[styles.quickTileSub, { color: colors.mutedForeground }]}
                >
                  Hours &amp; quality
                </Text>
              </View>
            </PressScale>

            {!appMode.isLifestyle && (
              <PressScale
                onPress={() => setBodyCheckVisible(true)}
                style={[
                  styles.quickTile,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                  },
                ]}
                accessibilityLabel="Body Check-In"
              >
                <View
                  style={[
                    styles.quickTileIcon,
                    { backgroundColor: "rgba(27,94,58,0.10)" },
                  ]}
                >
                  <SolarIcon
                    name="body-check-bold"
                    size={20}
                    color={colors.primary}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.quickTileTitle, { color: colors.foreground }]}>
                    Body Check
                  </Text>
                  <Text
                    style={[styles.quickTileSub, { color: colors.mutedForeground }]}
                  >
                    Mood &amp; energy
                  </Text>
                </View>
              </PressScale>
            )}
          </View>
        </FadeIn>

        <FadeIn delay={120}>
          <View style={styles.sectionGap}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
                Smart Suggestions
              </Text>
              <View style={styles.badge}>
                <Text
                  style={[styles.badgeText, { color: colors.mutedForeground }]}
                >
                  Based on your story
                </Text>
              </View>
            </View>

            <PressScale
              onPress={mealAction}
              style={styles.suggestionCard}
              accessibilityLabel="Smart suggestion"
            >
              <View style={styles.suggestionInnerRow}>
                <View
                  style={[
                    styles.suggestionIcon,
                    { backgroundColor: "rgba(139,195,74,0.13)" },
                  ]}
                >
                  <SolarIcon
                    name="history-bold-duotone"
                    size={24}
                    color={colors.primary}
                  />
                </View>
                <View style={styles.suggestionTextWrap}>
                  <Text
                    style={[
                      styles.suggestionTitle,
                      { color: colors.foreground },
                    ]}
                  >
                    {smartSuggestion.title}
                  </Text>
                  <Text
                    style={[
                      styles.suggestionBody,
                      { color: colors.mutedForeground },
                    ]}
                  >
                    {smartSuggestion.body}
                  </Text>
                </View>
                <SolarIcon
                  name="alt-arrow-right-linear"
                  size={18}
                  color={colors.mutedForeground}
                />
              </View>
              <View style={styles.whyBlock}>
                <View style={styles.whyRow}>
                  <SolarIcon
                    name="info-circle-bold-duotone"
                    size={18}
                    color={colors.mutedForeground}
                  />
                  <View style={styles.whyTextWrap}>
                    <Text
                      style={[styles.whyTitle, { color: colors.foreground }]}
                    >
                      Why this matters
                    </Text>
                    <Text
                      style={[
                        styles.whyBody,
                        { color: colors.mutedForeground },
                      ]}
                    >
                      {smartSuggestion.why}
                    </Text>
                  </View>
                </View>
              </View>
            </PressScale>
          </View>
        </FadeIn>

        <FadeIn delay={180}>
          <View style={styles.sectionGap}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
                Local Favorites
              </Text>
              <TouchableOpacity
                activeOpacity={0.82}
                onPress={addLastMeal}
                style={styles.addButton}
              >
                <SolarIcon
                  name="add-circle-bold"
                  size={14}
                  color={colors.primary}
                />
                <Text style={[styles.addButtonText, { color: colors.primary }]}>
                  Add last meal
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.favoritesGrid}>
              {favorites.map((item) => (
                <FavoriteCard
                  key={item.id}
                  item={item}
                  colors={colors}
                  onPress={() =>
                    navigation?.navigate("MealEntry", {
                      mealName: item.name,
                      mealType: item.sourceMealType || item.name,
                    })
                  }
                  onRemove={() => removeFavorite(item.id)}
                />
              ))}
            </View>
          </View>
        </FadeIn>

        <FadeIn delay={240}>
          <PressScale
            onPress={() => navigation?.navigate("MealEntry")}
            style={styles.searchButton}
            accessibilityLabel="Search other meals"
          >
            <MagnifyingGlass size={18} color={T.WHITE} weight="bold" />
            <Text style={[styles.searchButtonText, { color: T.WHITE }]}>
              Search other meals
            </Text>
          </PressScale>
        </FadeIn>

        {recentLogs.length > 0 ? (
          <FadeIn delay={280}>
            <View style={styles.sectionGap}>
              <View style={styles.sectionHeader}>
                <Text
                  style={[styles.sectionTitle, { color: colors.foreground }]}
                >
                  Recent Logs
                </Text>
                <Text
                  style={[styles.badgeText, { color: colors.mutedForeground }]}
                >
                  Tap to edit
                </Text>
              </View>
              <View style={{ gap: 10 }}>
                {recentLogs.map((log) => {
                  const title =
                    log.category === "glucose"
                      ? `${log.value} ${log.unit || "mg/dL"} (${log.context || "reading"})`
                      : log.category === "meal"
                      ? log.name || log.type || "Meal"
                      : log.category === "water" || log.category === "hydration"
                      ? `${log.glasses || 1} glass(es) water`
                      : log.category === "movement"
                      ? log.name || `${log.minutes || 15}m walk`
                      : log.category === "habit"
                      ? log.name || "2-min deep breaths"
                      : log.category === "medication"
                      ? log.name || "Medication"
                      : log.category === "sleep"
                      ? `Sleep: ${log.hours || log.value || ""}h`
                      : `Body check: ${log.value || ""}`;
                  const when = log.createdAt
                    ? new Date(
                        log.createdAt?.toDate
                          ? log.createdAt.toDate()
                          : log.createdAt
                      ).toLocaleTimeString([], {
                        hour: "numeric",
                        minute: "2-digit",
                      })
                    : "";
                  return (
                    <View
                      key={log.id}
                      style={[
                        styles.recentLogRow,
                        {
                          backgroundColor: colors.card,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <TouchableOpacity
                        style={{ flex: 1 }}
                        activeOpacity={0.75}
                        onPress={() => openEditLog(log)}
                      >
                        <Text
                          style={[
                            styles.recentLogTitle,
                            { color: colors.foreground },
                          ]}
                          numberOfLines={1}
                        >
                          {title}
                        </Text>
                        <Text
                          style={[
                            styles.recentLogMeta,
                            { color: colors.mutedForeground },
                          ]}
                          numberOfLines={1}
                        >
                          {log.category}
                          {when ? ` · ${when}` : ""}
                          {log.notes ? ` · ${log.notes}` : ""}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => confirmDeleteLog(log)}
                        activeOpacity={0.75}
                        style={styles.recentDeleteBtn}
                        accessibilityLabel="Delete log"
                      >
                        <Trash
                          size={18}
                          color={T.DANGER || "#D9534F"}
                          weight="duotone"
                        />
                      </TouchableOpacity>
                    </View>
                  );
                })}
              </View>
            </View>
          </FadeIn>
        ) : null}
      </ScrollView>

      {/* Movement / Post-meal Walk Modal */}
      <Modal
        visible={movementVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setMovementVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.foreground }]}>
                Log Exercise &amp; Steps
              </Text>
              <TouchableOpacity
                onPress={() => setMovementVisible(false)}
                style={styles.modalClose}
              >
                <Text style={{ color: colors.mutedForeground, fontSize: 18 }}>
                  ×
                </Text>
              </TouchableOpacity>
            </View>
            <View style={styles.moodGrid}>
              {[
                { key: "post_meal_walk", label: "Post-meal Walk" },
                { key: "brisk_walk", label: "Brisk Walk" },
                { key: "squats", label: "Squats" },
                { key: "pushups", label: "Push-ups" },
                { key: "stairs", label: "Climb Stairs" },
                { key: "steps", label: "Steps" },
              ].map((ex) => {
                const active = movementType === ex.key;
                return (
                  <TouchableOpacity
                    key={ex.key}
                    onPress={() => setMovementType(ex.key)}
                    style={[
                      styles.moodChip,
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
                        styles.moodChipText,
                        { color: active ? T.WHITE : colors.foreground },
                      ]}
                    >
                      {ex.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <View style={styles.moodGrid}>
              {[10, 15, 20, 30, 45].map((val) => {
                const active = movementMinutes === val;
                const unitLabel =
                  movementType === "squats" || movementType === "pushups"
                    ? `${val} reps`
                    : movementType === "steps"
                    ? `${val * 100} steps`
                    : `${val} min`;
                return (
                  <TouchableOpacity
                    key={val}
                    onPress={() => setMovementMinutes(val)}
                    style={[
                      styles.moodChip,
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
                        styles.moodChipText,
                        { color: active ? T.WHITE : colors.foreground },
                      ]}
                    >
                      {unitLabel}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <TouchableOpacity
              onPress={() => setMovementAfterMeal((v) => !v)}
              activeOpacity={0.8}
              style={[
                styles.moodChip,
                {
                  alignSelf: "flex-start",
                  backgroundColor: movementAfterMeal
                    ? "rgba(139,195,74,0.16)"
                    : colors.background,
                  borderColor: movementAfterMeal
                    ? colors.primary
                    : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.moodChipText,
                  {
                    color: movementAfterMeal
                      ? colors.primary
                      : colors.foreground,
                  },
                ]}
              >
                {movementAfterMeal ? "✓ After a meal" : "After a meal?"}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={saveMovement}
              disabled={movementSaving}
              style={[styles.modalSave, { backgroundColor: colors.primary }]}
            >
              <Text style={[styles.modalSaveText, { color: T.WHITE }]}>
                {movementSaving ? "Saving..." : "Save movement"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Medication / Vitamins Modal */}
      <Modal
        visible={medVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setMedVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.foreground }]}>
                {appMode.isLifestyle
                  ? "Log Vitamins / Supplements"
                  : "Log Medication"}
              </Text>
              <TouchableOpacity
                onPress={() => setMedVisible(false)}
                style={styles.modalClose}
              >
                <Text style={{ color: colors.mutedForeground, fontSize: 18 }}>
                  ×
                </Text>
              </TouchableOpacity>
            </View>
            <View style={styles.moodGrid}>
              {(appMode.isLifestyle
                ? ["Multivitamin", "Vitamin D", "Magnesium", "Omega-3"]
                : ["Metformin", "Insulin", "Blood pressure med", "Vitamin D"]
              ).map((preset) => (
                <TouchableOpacity
                  key={preset}
                  onPress={() => setMedName(preset)}
                  style={[
                    styles.moodChip,
                    {
                      backgroundColor:
                        medName === preset ? colors.primary : colors.background,
                      borderColor:
                        medName === preset ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.moodChipText,
                      {
                        color:
                          medName === preset ? T.WHITE : colors.foreground,
                      },
                    ]}
                  >
                    {preset}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <TextInput
              value={medName}
              onChangeText={setMedName}
              placeholder="Or type name & dose..."
              placeholderTextColor={colors.mutedForeground}
              style={[
                styles.editInput,
                {
                  color: colors.foreground,
                  borderColor: colors.border,
                  backgroundColor: colors.background,
                },
              ]}
            />
            <TouchableOpacity
              onPress={saveMedication}
              disabled={medSaving || !medName.trim()}
              style={[
                styles.modalSave,
                {
                  backgroundColor: medName.trim()
                    ? colors.primary
                    : colors.border,
                },
              ]}
            >
              <Text style={[styles.modalSaveText, { color: T.WHITE }]}>
                {medSaving ? "Saving..." : "Save check-in"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Edit Log Modal */}
      <Modal
        visible={!!editingLog}
        transparent
        animationType="fade"
        onRequestClose={() => setEditingLog(null)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.foreground }]}>
                Edit {editingLog?.category || "log"}
              </Text>
              <TouchableOpacity
                onPress={() => setEditingLog(null)}
                style={styles.modalClose}
              >
                <Text style={{ color: colors.mutedForeground, fontSize: 18 }}>
                  ×
                </Text>
              </TouchableOpacity>
            </View>
            <TextInput
              value={editPrimaryValue}
              onChangeText={setEditPrimaryValue}
              placeholder="Value"
              placeholderTextColor={colors.mutedForeground}
              keyboardType={
                editingLog?.category === "meal" ? "default" : "numeric"
              }
              style={[
                styles.editInput,
                {
                  color: colors.foreground,
                  borderColor: colors.border,
                  backgroundColor: colors.background,
                },
              ]}
            />
            <TextInput
              value={editNotes}
              onChangeText={setEditNotes}
              placeholder="Notes (optional)"
              placeholderTextColor={colors.mutedForeground}
              style={[
                styles.editInput,
                {
                  color: colors.foreground,
                  borderColor: colors.border,
                  backgroundColor: colors.background,
                },
              ]}
            />
            <View style={{ flexDirection: "row", gap: 10 }}>
              <TouchableOpacity
                onPress={() => confirmDeleteLog(editingLog)}
                style={[
                  styles.modalSave,
                  {
                    flex: 1,
                    backgroundColor: "rgba(217,83,79,0.12)",
                  },
                ]}
              >
                <Text style={[styles.modalSaveText, { color: "#D9534F" }]}>
                  Delete
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={saveEditLog}
                disabled={editSaving}
                style={[
                  styles.modalSave,
                  { flex: 2, backgroundColor: colors.primary },
                ]}
              >
                <Text style={[styles.modalSaveText, { color: T.WHITE }]}>
                  {editSaving ? "Saving..." : "Save changes"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  content: {
    paddingHorizontal: 24,
    paddingTop: 20,
    gap: 22,
  },
  header: { gap: 8 },
  heading: {
    fontFamily: FONTS.display,
    fontSize: 30,
    lineHeight: 34,
    fontWeight: "700",
  },
  subheading: {
    fontFamily: FONTS.body,
    fontSize: 15,
  },
  heroCard: {
    backgroundColor: T.SURFACE,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: T.BORDER,
    padding: 20,
    gap: 12,
  },
  heroEyebrow: {
    fontFamily: FONTS.body,
    fontSize: 11,
    fontWeight: "700",
    color: T.SECONDARY,
    letterSpacing: 1.2,
    textTransform: "uppercase",
  },
  heroBig: {
    fontFamily: FONTS.display,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: "800",
    color: T.TEXT,
    letterSpacing: -0.3,
  },
  heroBarTrack: {
    height: 8,
    backgroundColor: T.PRIMARY_LIGHT,
    borderRadius: 4,
    overflow: "hidden",
  },
  heroBarFill: {
    height: "100%",
    backgroundColor: T.PRIMARY,
    borderRadius: 4,
  },
  heroStats: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
  },
  heroStat: {
    flex: 1,
    backgroundColor: T.PRIMARY_LIGHT,
    borderRadius: 16,
    paddingVertical: 12,
    alignItems: "center",
    gap: 2,
  },
  heroStatNum: {
    fontFamily: FONTS.display,
    fontSize: 22,
    fontWeight: "800",
    color: T.SECONDARY,
  },
  heroStatLabel: {
    fontFamily: FONTS.body,
    fontSize: 10,
    fontWeight: "600",
    color: T.MUTED,
  },
  actionRow: {
    flexDirection: "row",
    gap: 14,
  },
  voiceCard: {
    flex: 1,
    backgroundColor: T.SURFACE,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: T.BORDER,
    padding: 16,
    gap: 12,
    alignItems: "center",
  },
  actionCircle: {
    width: 42,
    height: 42,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  voiceLabel: {
    fontSize: 14,
    fontWeight: "700",
  },
  sectionGap: { gap: 14 },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: {
    fontFamily: FONTS.display,
    fontSize: 18,
    fontWeight: "700",
  },
  badge: {
    backgroundColor: T.SURFACE,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  badgeText: {
    fontSize: 10,
    letterSpacing: 0.8,
    textTransform: "uppercase",
    fontWeight: "700",
  },
  suggestionCard: {
    backgroundColor: T.SURFACE,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: T.BORDER,
    padding: 20,
    gap: 16,
  },
  suggestionInnerRow: {
    flexDirection: "row",
    gap: 14,
    alignItems: "center",
  },
  suggestionIcon: {
    width: 48,
    height: 48,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  suggestionTextWrap: {
    flex: 1,
    gap: 6,
  },
  suggestionTitle: {
    fontSize: 16,
    fontWeight: "700",
  },
  suggestionBody: {
    fontSize: 13,
    lineHeight: 19,
  },
  whyBlock: {
    backgroundColor: T.PRIMARY_LIGHT,
    borderRadius: 20,
    padding: 15,
  },
  whyRow: {
    flexDirection: "row",
    gap: 10,
  },
  whyTextWrap: { flex: 1 },
  whyTitle: {
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 6,
  },
  whyBody: {
    fontSize: 13,
    lineHeight: 19,
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: T.SURFACE,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  addButtonText: {
    fontSize: 11,
    fontWeight: "700",
  },
  favoritesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 14,
  },
  favoriteCard: {
    width: "48%",
    backgroundColor: T.SURFACE,
    borderRadius: 24,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: T.BORDER,
  },
  favoriteMedia: {
    height: 128,
    position: "relative",
  },
  favoriteImage: {
    width: "100%",
    height: "100%",
  },
  favoriteFallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  removeChip: {
    position: "absolute",
    right: 10,
    top: 10,
    width: 26,
    height: 26,
    borderRadius: 999,
    backgroundColor: "rgba(30,43,26,0.75)",
    alignItems: "center",
    justifyContent: "center",
  },
  removeChipText: {
    fontSize: 18,
    lineHeight: 20,
    fontWeight: "700",
    marginTop: -1,
    color: T.WHITE,
  },
  favoriteBody: {
    padding: 14,
    gap: 4,
  },
  favoriteTitle: {
    fontSize: 15,
    fontWeight: "700",
  },
  favoriteSubtitle: {
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  searchButton: {
    backgroundColor: T.PRIMARY,
    borderRadius: 22,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 15,
    marginTop: 4,
  },
  searchButtonText: {
    fontSize: 15,
    fontWeight: "700",
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "center",
    padding: 24,
  },
  modalCard: {
    borderRadius: 28,
    borderWidth: 1,
    padding: 20,
    gap: 16,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  modalClose: {
    width: 34,
    height: 34,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
  },
  modalBody: {
    fontSize: 14,
    lineHeight: 20,
  },
  moodGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  moodChip: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  moodChipText: {
    fontSize: 12,
    fontWeight: "700",
  },
  modalSave: {
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
  },
  modalSaveText: {
    fontSize: 14,
    fontWeight: "800",
  },
  recentLogRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  recentLogTitle: {
    fontSize: 14,
    fontWeight: "700",
  },
  recentLogMeta: {
    fontSize: 12,
    marginTop: 2,
  },
  recentDeleteBtn: {
    padding: 6,
  },
  editInput: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
  },
  primaryTrackRow: {
    flexDirection: "row",
    gap: 12,
  },
  primaryTrackBtn: {
    flex: 1,
    borderRadius: 24,
    padding: 16,
    gap: 6,
  },
  primaryTrackTitle: {
    fontFamily: FONTS.display,
    fontSize: 16,
    fontWeight: "800",
  },
  primaryTrackSub: {
    fontFamily: FONTS.body,
    fontSize: 12,
    color: "rgba(255,255,255,0.85)",
  },
  savedBanner: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  savedBannerText: {
    fontFamily: FONTS.body,
    fontSize: 13,
    fontWeight: "700",
    textAlign: "center",
  },
  quickGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  quickTile: {
    width: "48.3%",
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 18,
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  quickTileIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  quickTileTitle: {
    fontFamily: FONTS.display,
    fontSize: 13.5,
    fontWeight: "700",
  },
  quickTileSub: {
    fontFamily: FONTS.body,
    fontSize: 11.5,
    marginTop: 1,
  },
});
