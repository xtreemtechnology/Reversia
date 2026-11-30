// src/utils/deleteAccount.js
//
// Permanently delete the signed-in user's account (fix brief 0.4.3).
//
// The app only supports email/password sign-in, so re-authentication
// needs the account password — there is no Google/Apple sign-in to
// re-authenticate with. Users who forgot their password must reset it
// first ("Forgot password" on the sign-in screen).
//
// Steps, in order:
//   1. re-authenticate with the password (recent login is required to
//      delete an Auth user, and the Cloud Function needs a signed-in
//      caller, so this comes first);
//   2. call the deleteAccount Cloud Function, which deletes users/{uid}
//      and all subcollections, the aiUsage counters, and every Storage
//      file under users/{uid}/;
//   3. delete the Firebase Auth user;
//   4. wipe local storage (AsyncStorage + the SecureStore keys).
// The Auth user is deleted after the function on purpose: the function
// call would fail without a signed-in caller.

import {
  EmailAuthProvider,
  deleteUser,
  reauthenticateWithCredential,
} from "firebase/auth";
import { getFunctions, httpsCallable } from "firebase/functions";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { app, auth } from "../config/firebase";
import secureStorage from "./secureStorage";

// Keys also kept in SecureStore. secureStorage mirrors them to
// AsyncStorage, but the SecureStore copies need deleting by name —
// AsyncStorage.clear() alone does not remove them.
const SECURE_STORE_KEYS = [
  "@reversia_new_experiment_progress",
  "@reversia_experiment_start_date",
  "@reversia_past_discoveries",
];

/** Wipe everything the app stored locally for this user. */
export async function clearLocalAccountData() {
  try {
    await AsyncStorage.clear();
  } catch (_) {
    // Best effort: the account is already deleted server-side.
  }
  for (const key of SECURE_STORE_KEYS) {
    try {
      await secureStorage.removeItem(key);
    } catch (_) {}
  }
}

/**
 * Delete the account. Throws on a wrong password, a failed function
 * call, or a failed Auth-user delete — in each case nothing after the
 * failing step has run, so a retry is safe.
 */
export async function deleteMyAccount(password) {
  const user = auth?.currentUser;
  if (!user?.email) {
    throw new Error("You are not signed in.");
  }
  const credential = EmailAuthProvider.credential(user.email, password);
  await reauthenticateWithCredential(user, credential);
  const fn = httpsCallable(getFunctions(app), "deleteAccount");
  await fn({});
  await deleteUser(user);
  await clearLocalAccountData();
}
