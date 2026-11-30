// Lightweight notification service: subscribe to notifications and show via host
import { db, auth } from "../config/firebase";
import {
  collection,
  addDoc,
  serverTimestamp,
  getDocs,
  query,
  orderBy,
  limit,
} from "firebase/firestore";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getUsualMealTimes } from "./mealTimes";

// expo-notifications imports wrapped in try/catch to avoid crashing on web/simulators
let Notifications = null;
let Platform = null;
try {
  Notifications = require("expo-notifications");
  Platform = require("react-native").Platform;
} catch (_) {
  // expo-notifications not available — push features will be silently disabled
}

// Configure how notifications are handled when the app is in the foreground
try {
  if (Notifications) {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
  }
} catch (_) {}

const subscribers = new Set();

export function subscribeNotifications(cb) {
  subscribers.add(cb);
  return () => subscribers.delete(cb);
}

export function notify(notification) {
  for (const cb of Array.from(subscribers)) {
    try {
      cb(notification);
    } catch (e) {
      // swallow subscriber errors
    }
  }
}

export function showNotification({
  type = "info",
  title = "",
  message = "",
  duration = 4000,
  action,
  persistToServer = true,
  targetUserId,
} = {}) {
  const id = String(Date.now()) + Math.random().toString(36).slice(2, 8);
  const payload = { id, type, title, message, duration, action };

  // Broadcast locally immediately
  notify(payload);

  // Persist to Firestore for server-backed notifications and unread counts
  if (persistToServer) {
    try {
      const uid =
        targetUserId || (auth && auth.currentUser && auth.currentUser.uid);
      if (uid) {
        // write but don't await (fire-and-forget)
        addDoc(collection(db, "users", uid, "notifications"), {
          type,
          title: title || null,
          message: message || null,
          read: false,
          createdAt: serverTimestamp(),
          meta: { source: "client" },
        }).catch(() => {
          // ignore write errors
        });
      }
    } catch (e) {
      // ignore any runtime errors here
    }
  }

  return id;
}

export default {
  subscribeNotifications,
  showNotification,
};

// ─── Push / Scheduled Notification Helpers ───────────────────────────────────

const WATER_IDS_KEY = "@reversia_water_notif_ids";
const MEAL_IDS_KEY = "@reversia_meal_notif_ids";

/** Request OS permission for push notifications. Returns true if granted. */
export async function requestNotificationPermissions() {
  try {
    if (!Notifications) return false;

    // Create Android notification channel
    if (Platform && Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", {
        name: "Default",
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#FF231F7C",
      });
    }

    const { status } = await Notifications.requestPermissionsAsync();
    return status === "granted";
  } catch (_) {
    return false;
  }
}

/** Cancel all scheduled water reminder notifications and clear stored IDs. */
export async function cancelWaterReminders() {
  try {
    if (!Notifications) return;
    const raw = await AsyncStorage.getItem(WATER_IDS_KEY);
    if (raw) {
      const ids = JSON.parse(raw);
      for (const id of ids) {
        try {
          await Notifications.cancelScheduledNotificationAsync(id);
        } catch (_) {}
      }
    }
    await AsyncStorage.removeItem(WATER_IDS_KEY);
  } catch (_) {}
}

/** Schedule four daily water-hydration reminders. */
export async function scheduleWaterReminders() {
  try {
    if (!Notifications) return;
    await cancelWaterReminders();

    const reminders = [
      {
        hour: 10,
        minute: 0,
        title: "Time to drink water 💧",
        body: "Stay hydrated — your body will thank you.",
      },
      {
        hour: 12,
        minute: 30,
        title: "Midday hydration check",
        body: "Have you had 4 glasses yet?",
      },
      {
        hour: 15,
        minute: 0,
        title: "Afternoon reminder 💧",
        body: "Drink a glass of water before your next meal.",
      },
      {
        hour: 18,
        minute: 0,
        title: "Evening hydration",
        body: "Don't forget water with dinner.",
      },
    ];

    const ids = [];
    for (const r of reminders) {
      try {
        const id = await Notifications.scheduleNotificationAsync({
          content: { title: r.title, body: r.body, sound: true },
          trigger: { hour: r.hour, minute: r.minute, repeats: true },
        });
        ids.push(id);
      } catch (_) {}
    }

    await AsyncStorage.setItem(WATER_IDS_KEY, JSON.stringify(ids));
  } catch (_) {}
}

/** Cancel all scheduled meal reminder notifications and clear stored IDs. */
export async function cancelMealReminders() {
  try {
    if (!Notifications) return;
    const raw = await AsyncStorage.getItem(MEAL_IDS_KEY);
    if (raw) {
      const ids = JSON.parse(raw);
      for (const id of ids) {
        try {
          await Notifications.cancelScheduledNotificationAsync(id);
        } catch (_) {}
      }
    }
    await AsyncStorage.removeItem(MEAL_IDS_KEY);
  } catch (_) {}
}

const NOTIFICATIONS_ENABLED_KEY = (uid) =>
  `@reversia_notifications_enabled_${uid}`;

/** The fixed meal-reminder times, used until the user has a pattern. */
const DEFAULT_MEAL_TIMES = {
  breakfast: { hour: 7, minute: 30 },
  lunch: { hour: 13, minute: 0 },
  dinner: { hour: 19, minute: 30 },
};

/**
 * Schedule three daily meal-logging reminders. `usualTimes` (from
 * getUsualMealTimes) puts them at the user's real meal times; without
 * it the fixed defaults are used. Cancels the previous set first, so
 * re-scheduling never duplicates.
 */
export async function scheduleMealReminders(usualTimes) {
  try {
    if (!Notifications) return;
    await cancelMealReminders();

    const times = usualTimes || DEFAULT_MEAL_TIMES;
    const reminders = [
      {
        hour: times.breakfast.hour,
        minute: times.breakfast.minute,
        title: "Good morning",
        body: "Don't skip breakfast — log it in Reversia.",
      },
      {
        hour: times.lunch.hour,
        minute: times.lunch.minute,
        title: "Lunch time",
        body: "Log your lunch to keep your story complete.",
      },
      {
        hour: times.dinner.hour,
        minute: times.dinner.minute,
        title: "Dinner check-in",
        body: "Log dinner and do a quick body check.",
      },
    ];

    const ids = [];
    for (const r of reminders) {
      try {
        const id = await Notifications.scheduleNotificationAsync({
          content: { title: r.title, body: r.body, sound: true },
          trigger: { hour: r.hour, minute: r.minute, repeats: true },
        });
        ids.push(id);
      } catch (_) {}
    }

    await AsyncStorage.setItem(MEAL_IDS_KEY, JSON.stringify(ids));
  } catch (_) {}
}

/** Whether the OS notification module is available on this platform (it is not on web, where reminders cannot be scheduled). */
export function isReminderSchedulingSupported() {
  return !!Notifications;
}

/**
 * Request permissions then schedule all reminders (water + meal).
 * Returns true if permissions were granted and scheduling was attempted.
 * `usualMealTimes` (from getUsualMealTimes) times the meal reminders
 * to the user's real schedule; without it the fixed defaults are used.
 */
export async function scheduleAllReminders(usualMealTimes) {
  try {
    const granted = await requestNotificationPermissions();
    if (!granted) return false;
    await scheduleWaterReminders();
    await scheduleMealReminders(usualMealTimes);
    return true;
  } catch (_) {
    return false;
  }
}

/**
 * Re-time the meal reminders to the user's usual meal times, learned
 * from the last 100 logs. Called after a meal is saved, so the
 * schedule follows the user's real pattern as it changes. Does
 * nothing when reminders are off or cannot be scheduled (web), and
 * never throws — a failure here must never touch the saved meal.
 */
export async function refreshMealReminders(uid) {
  try {
    if (!uid || !Notifications) return;
    const enabled = await AsyncStorage.getItem(NOTIFICATIONS_ENABLED_KEY(uid));
    if (enabled !== "true") return;
    const snapshot = await getDocs(
      query(
        collection(db, "users", uid, "logs"),
        orderBy("createdAt", "desc"),
        limit(100)
      )
    );
    const logs = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
    await scheduleMealReminders(getUsualMealTimes(logs));
  } catch (_) {}
}

/**
 * Schedule a one-shot reminder 2 hours after a meal is logged so the user
 * remembers to check their post-meal blood sugar (powering Food-to-Sugar
 * insights). Never throws.
 */
export async function schedulePostMealGlucoseReminder(
  mealName,
  { uid, delaySeconds = 2 * 60 * 60, force = false } = {}
) {
  try {
    if (!Notifications) return { scheduled: false };
    const targetUid = uid || auth?.currentUser?.uid;
    if (!force) {
      if (!targetUid) return { scheduled: false };
      const enabled = await AsyncStorage.getItem(
        NOTIFICATIONS_ENABLED_KEY(targetUid)
      );
      if (enabled !== "true") return { scheduled: false };
    } else {
      const granted = await requestNotificationPermissions();
      if (!granted) return { scheduled: false };
    }

    const label = mealName ? `after ${mealName}` : "after your meal";
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: "2-hour sugar check",
        body: `Time to log your blood sugar ${label} to see how it responded.`,
        sound: true,
      },
      trigger: {
        seconds: Math.max(60, Math.round(delaySeconds)),
        repeats: false,
      },
    });
    return { scheduled: true, id };
  } catch (_) {
    return { scheduled: false };
  }
}

/** Cancel all water and meal reminders. */
export async function cancelAllReminders() {
  try {
    await cancelWaterReminders();
    await cancelMealReminders();
  } catch (_) {}
}
