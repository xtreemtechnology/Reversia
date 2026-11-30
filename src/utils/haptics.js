// Safe cross-platform haptic feedback helpers (no-op on web).
import { Platform } from "react-native";

let Haptics = null;
if (Platform.OS !== "web") {
  try {
    Haptics = require("expo-haptics");
  } catch (_) {
    Haptics = null;
  }
}

export function hapticTap() {
  if (!Haptics) return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

export function hapticSelection() {
  if (!Haptics) return;
  Haptics.selectionAsync().catch(() => {});
}

export function hapticSuccess() {
  if (!Haptics) return;
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
    () => {}
  );
}
