// src/config/legal.js
//
// Privacy Policy and Terms of Use links (fix brief 0.4.1).
//
// OWNER DECISION: the policy/terms text and the hosted URLs come from the
// owner. Until the owner supplies them, the URLs below stay empty and the
// app shows "coming soon" instead of opening a dead link — do not point
// users at a placeholder domain.

import { Alert } from "react-native";
import * as WebBrowser from "expo-web-browser";

// The single config constants for the legal documents. Fill these in
// once the owner has published the policy and terms.
export const PRIVACY_POLICY_URL = "";
export const TERMS_URL = "";

export function isLegalUrlConfigured(url) {
  return typeof url === "string" && url.trim().length > 0;
}

/**
 * Open a legal document in the in-app browser. When the owner has not
 * published the document yet, say so instead of opening a dead link.
 */
export async function openLegalDocument(url, title) {
  if (!isLegalUrlConfigured(url)) {
    Alert.alert(
      `${title} coming soon`,
      "This document hasn't been published yet. Check back soon."
    );
    return;
  }
  try {
    await WebBrowser.openBrowserAsync(url);
  } catch (err) {
    Alert.alert("Could not open", "Please try again in a moment.");
  }
}

export function openPrivacyPolicy() {
  return openLegalDocument(PRIVACY_POLICY_URL, "Privacy Policy");
}

export function openTermsOfUse() {
  return openLegalDocument(TERMS_URL, "Terms of Use");
}
