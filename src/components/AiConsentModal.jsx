// src/components/AiConsentModal.jsx
//
// Plain-language AI consent prompt (fix brief 0.4.2). Shown before the
// first AI use — voice transcription, meal-photo analysis, or a Guide
// question. "I agree" stores the consent on the profile (via the caller);
// "Not now" keeps the user on the manual/local-only path.

import React from "react";
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useTheme } from "../theme/ThemeProvider";
import { AI_CONSENT_TEXT } from "../utils/aiConsent";

export default function AiConsentModal({ visible, onAgree, onDecline }) {
  const { colors } = useTheme();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onDecline}
    >
      <View style={styles.backdrop}>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.title, { color: colors.foreground }]}>
            Use Reversia AI?
          </Text>
          <ScrollView
            style={styles.bodyScroll}
            showsVerticalScrollIndicator={false}
          >
            <Text style={[styles.body, { color: colors.foreground }]}>
              {AI_CONSENT_TEXT}
            </Text>
          </ScrollView>
          <TouchableOpacity
            onPress={onAgree}
            activeOpacity={0.85}
            style={[styles.agreeBtn, { backgroundColor: colors.primary }]}
          >
            <Text style={styles.agreeText}>I agree — use AI</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={onDecline}
            activeOpacity={0.7}
            style={styles.declineBtn}
          >
            <Text
              style={[styles.declineText, { color: colors.mutedForeground }]}
            >
              Not now — stay manual
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    padding: 24,
  },
  card: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 20,
    gap: 14,
    maxHeight: "80%",
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
  },
  bodyScroll: {
    maxHeight: 320,
  },
  body: {
    fontSize: 14,
    lineHeight: 21,
  },
  agreeBtn: {
    borderRadius: 999,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
  },
  agreeText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  declineBtn: {
    paddingVertical: 10,
    alignItems: "center",
  },
  declineText: {
    fontSize: 14,
    fontWeight: "600",
  },
});
