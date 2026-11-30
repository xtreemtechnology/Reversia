// src/__tests__/aiConsent.test.js
//
// Tests for the AI consent helper (fix brief 0.4.2). Pure-function tests
// only: no Firestore, no network.

import {
  AI_CONSENT_VERSION,
  AI_CONSENT_TEXT,
  hasConsented,
} from "../utils/aiConsent";

describe("hasConsented", () => {
  it("returns false for no profile", () => {
    expect(hasConsented(null)).toBe(false);
    expect(hasConsented(undefined)).toBe(false);
  });

  it("returns false when aiConsentAt is missing", () => {
    expect(hasConsented({})).toBe(false);
    expect(hasConsented({ aiConsentVersion: AI_CONSENT_VERSION })).toBe(false);
  });

  it("returns false when the stored version does not match the current one", () => {
    expect(
      hasConsented({
        aiConsentAt: "2026-11-30T00:00:00.000Z",
        aiConsentVersion: AI_CONSENT_VERSION + 1,
      })
    ).toBe(false);
    expect(
      hasConsented({
        aiConsentAt: "2026-11-30T00:00:00.000Z",
        aiConsentVersion: 0,
      })
    ).toBe(false);
  });

  it("returns true when aiConsentAt and the current version are stored", () => {
    expect(
      hasConsented({
        aiConsentAt: "2026-11-30T00:00:00.000Z",
        aiConsentVersion: AI_CONSENT_VERSION,
      })
    ).toBe(true);
  });

  it("accepts a Firestore Timestamp-like aiConsentAt", () => {
    expect(
      hasConsented({
        aiConsentAt: { seconds: 1764460000, nanoseconds: 0 },
        aiConsentVersion: AI_CONSENT_VERSION,
      })
    ).toBe(true);
  });
});

describe("AI consent text", () => {
  it("says what is sent", () => {
    expect(AI_CONSENT_TEXT).toMatch(/voice recording/i);
    expect(AI_CONSENT_TEXT).toMatch(/meal photo/i);
    expect(AI_CONSENT_TEXT).toMatch(/summary of your logs/i);
  });

  it("says who processes it", () => {
    expect(AI_CONSENT_TEXT).toMatch(/Google/i);
    expect(AI_CONSENT_TEXT).toMatch(/OpenAI/i);
  });

  it("says it is not medical advice and that manual use stays available", () => {
    expect(AI_CONSENT_TEXT).toMatch(/not medical advice/i);
    expect(AI_CONSENT_TEXT).toMatch(/without AI/i);
  });
});
