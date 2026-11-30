// src/hooks/useAiConsent.js
//
// Hook that asks for AI consent before an AI use (fix brief 0.4.2).
//
// Usage in a screen:
//   const { consentVisible, requestConsent, handleAgree, handleDecline } =
//     useAiConsent();
//   await requestConsent(doAiThing, useManualPath);
//   <AiConsentModal visible={consentVisible} onAgree={handleAgree}
//     onDecline={handleDecline} />
//
// If consent is already stored, the action runs at once. If not, the
// modal is shown and the action runs only if the user agrees; on "Not
// now" the decline handler runs instead (manual/local path). A decline
// means "not this time": the app asks again on the next launch, but not
// again in the same session, so it never nags on every single use.

import { useCallback, useRef, useState } from "react";
import { auth } from "../config/firebase";
import {
  getAiConsentStatus,
  hasConsented,
  saveAiConsent,
} from "../utils/aiConsent";

// UIDs asked once this session.
const promptedThisSession = new Set();

export function useAiConsent() {
  const [consentVisible, setConsentVisible] = useState(false);
  const pendingRef = useRef(null);

  const requestConsent = useCallback(async (action, onDecline) => {
    const uid = auth?.currentUser?.uid;
    if (!uid) {
      onDecline?.();
      return;
    }
    let status = null;
    try {
      status = await getAiConsentStatus(uid);
    } catch (_) {
      status = null;
    }
    if (hasConsented(status)) {
      await action?.();
      return;
    }
    if (promptedThisSession.has(uid)) {
      onDecline?.();
      return;
    }
    promptedThisSession.add(uid);
    pendingRef.current = { action, onDecline };
    setConsentVisible(true);
  }, []);

  const handleAgree = useCallback(async () => {
    const uid = auth?.currentUser?.uid;
    setConsentVisible(false);
    const pending = pendingRef.current;
    pendingRef.current = null;
    if (uid) {
      try {
        await saveAiConsent(uid);
      } catch (_) {
        // Consent could not be saved (offline): do not run the AI action.
        pending?.onDecline?.();
        return;
      }
    }
    if (pending?.action) await pending.action();
  }, []);

  const handleDecline = useCallback(() => {
    setConsentVisible(false);
    const pending = pendingRef.current;
    pendingRef.current = null;
    pending?.onDecline?.();
  }, []);

  return { consentVisible, requestConsent, handleAgree, handleDecline };
}

export default useAiConsent;
