// src/utils/aiConsent.js
//
// Explicit AI consent (fix brief 0.4.2).
//
// Before the app sends anything to an AI backend (voice transcription,
// meal-photo analysis, health insights, Guide chat), the user must agree
// in plain language. The decision is stored on the user profile in
// Firestore as aiConsentAt (when) + aiConsentVersion (which wording).
// Without it, the AI services fall back to manual/local-only paths and
// never call the backend — the check lives in the services themselves,
// so a missed call site cannot silently send data.

import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../config/firebase";

// Bump this when the consent wording changes; users who agreed to an
// older version are asked again.
export const AI_CONSENT_VERSION = 1;

export const AI_CONSENT_TEXT =
  "Reversia's AI features can transcribe your voice logs, analyse meal " +
  "photos, spot patterns in your logs, and answer questions in the Guide. " +
  "To do that, the app sends your voice recording, your meal photo, or a " +
  "short summary of your logs to Google (Gemini) or OpenAI, who process " +
  "it and send back the answer. Your data is only sent when you use one " +
  "of these features, and only the piece that feature needs. AI answers " +
  "are general guidance, not medical advice — they never replace your " +
  "doctor. You can keep using Reversia without AI: type your meals, log " +
  "manually, and use the Guide's on-device answers instead.";

/**
 * Pure check: has this profile (or consent-status object) agreed to the
 * current consent wording? Testable without Firestore.
 */
export function hasConsented(profile) {
  return (
    !!profile?.aiConsentAt && profile?.aiConsentVersion === AI_CONSENT_VERSION
  );
}

/**
 * Read the stored consent fields for a user. Returns
 * { aiConsentAt, aiConsentVersion } or null when there is no user, no
 * Firestore connection, or no profile document yet.
 */
export async function getAiConsentStatus(uid) {
  if (!uid || !db) return null;
  try {
    const snap = await getDoc(doc(db, "users", uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      aiConsentAt: data?.aiConsentAt ?? null,
      aiConsentVersion: data?.aiConsentVersion ?? null,
    };
  } catch (_) {
    return null;
  }
}

/** Store the user's agreement on their profile document. */
export async function saveAiConsent(uid) {
  if (!uid || !db) {
    throw new Error("Cannot save AI consent: not signed in.");
  }
  await setDoc(
    doc(db, "users", uid),
    {
      aiConsentAt: serverTimestamp(),
      aiConsentVersion: AI_CONSENT_VERSION,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

/**
 * Does the currently signed-in user have current AI consent? Used by the
 * AI services as the backstop before any backend call. Fails closed:
 * no user, no connection, or no stored consent all mean "not consented".
 */
export async function hasCurrentUserConsented() {
  const uid = auth?.currentUser?.uid;
  if (!uid) return false;
  const status = await getAiConsentStatus(uid);
  return hasConsented(status);
}
