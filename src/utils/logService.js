// Shared log mutation helpers (quick meal logging, editing, deleting).
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { auth, db } from "../config/firebase";
import { normalizeMealForFirestore } from "./mealNormalizer";
import { enqueueFailedWrite } from "./offlineQueue";
import {
  refreshMealReminders,
  schedulePostMealGlucoseReminder,
} from "./notificationService";

function parseMacroNumber(value) {
  if (typeof value === "number" && !Number.isNaN(value)) return value;
  const parsed = parseFloat(String(value || "").replace(/[^0-9.]/g, ""));
  return Number.isNaN(parsed) ? 0 : parsed;
}

/**
 * Infer a reasonable mealType ("Breakfast" | "Lunch" | "Dinner" | "Snack")
 * from an optional Meal Plan slot or the current hour of day.
 */
export function inferMealType(slotOrHour) {
  if (typeof slotOrHour === "string") {
    const s = slotOrHour.toLowerCase();
    if (s === "breakfast") return "Breakfast";
    if (s === "lunch") return "Lunch";
    if (s === "dinner") return "Dinner";
    if (s === "snack") return "Snack";
  }
  const hour =
    typeof slotOrHour === "number" ? slotOrHour : new Date().getHours();
  if (hour < 11) return "Breakfast";
  if (hour < 16) return "Lunch";
  if (hour < 21) return "Dinner";
  return "Snack";
}

/**
 * Log a meal directly from MealDetailScreen, FoodDetailScreen, or quick actions.
 * Returns { ok: boolean, offline?: boolean }.
 */
export async function logQuickMeal({
  name,
  mealType,
  calories = 0,
  protein = 0,
  carbs = 0,
  fat = 0,
  foods = [],
  source = "quick",
}) {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error("Please sign in before logging a meal.");
  }

  const normalized = normalizeMealForFirestore({
    name,
    mealType: mealType || inferMealType(),
    calories: parseMacroNumber(calories),
    protein: parseMacroNumber(protein),
    carbs: parseMacroNumber(carbs),
    fat: parseMacroNumber(fat),
    source,
    date: new Date().toISOString().slice(0, 10),
  });

  const payload = {
    ...normalized,
    category: "meal",
    foods,
    uid,
    createdAt: serverTimestamp(),
  };

  try {
    await addDoc(collection(db, "users", uid, "logs"), payload);
    refreshMealReminders(uid);
    schedulePostMealGlucoseReminder(normalized.name, { uid });
    return { ok: true, offline: false };
  } catch (err) {
    await enqueueFailedWrite({
      path: `users/${uid}/logs`,
      data: {
        ...normalized,
        category: "meal",
        foods,
        uid,
      },
    });
    return { ok: true, offline: true };
  }
}

/**
 * Update an existing log document in users/{uid}/logs/{logId}.
 */
export async function updateUserLog(logId, updates = {}) {
  const uid = auth.currentUser?.uid;
  if (!uid || !logId) {
    throw new Error("Missing user or log id");
  }
  const ref = doc(db, "users", uid, "logs", logId);
  await updateDoc(ref, {
    ...updates,
    updatedAt: serverTimestamp(),
  });
}

/**
 * Delete an existing log document from users/{uid}/logs/{logId}.
 */
export async function deleteUserLog(logId) {
  const uid = auth.currentUser?.uid;
  if (!uid || !logId) {
    throw new Error("Missing user or log id");
  }
  const ref = doc(db, "users", uid, "logs", logId);
  await deleteDoc(ref);
}
