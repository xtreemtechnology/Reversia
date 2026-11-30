// src/features/profile/components/DeleteAccountModal.jsx
//
// Password prompt for account deletion (fix brief 0.4.3). The Profile
// screen shows the permanent-warning confirmation first (via confirm());
// this modal then collects the account password for re-authentication.
/* eslint-disable react-native/no-inline-styles */

import React, { useState } from "react";
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useTheme } from "../../../theme/ThemeProvider";

export default function DeleteAccountModal({
  visible,
  deleting,
  onConfirm,
  onCancel,
}) {
  const { colors } = useTheme();
  const [password, setPassword] = useState("");

  const close = () => {
    setPassword("");
    onCancel?.();
  };

  const confirm = () => {
    const value = password;
    setPassword("");
    onConfirm?.(value);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={close}
    >
      <View style={styles.backdrop}>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.title, { color: "#EF4444" }]}>
            Delete your account?
          </Text>
          <Text style={[styles.body, { color: colors.foreground }]}>
            This permanently deletes your account, all your logs, meal photos,
            and settings. This cannot be undone.
          </Text>
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="Enter your account password"
            placeholderTextColor={colors.mutedForeground}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="current-password"
            editable={!deleting}
            returnKeyType="done"
            onSubmitEditing={confirm}
            style={[
              styles.input,
              { borderColor: colors.border, color: colors.foreground },
            ]}
          />
          <Text style={[styles.hint, { color: colors.mutedForeground }]}>
            Forgot your password? Cancel, sign out, and use “Forgot password” on
            the sign-in screen first.
          </Text>
          <TouchableOpacity
            onPress={confirm}
            activeOpacity={0.85}
            disabled={deleting}
            style={[
              styles.deleteBtn,
              { backgroundColor: "#EF4444", opacity: deleting ? 0.6 : 1 },
            ]}
          >
            {deleting ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.deleteText}>Delete my account</Text>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            onPress={close}
            activeOpacity={0.7}
            disabled={deleting}
            style={styles.cancelBtn}
          >
            <Text
              style={[styles.cancelText, { color: colors.mutedForeground }]}
            >
              Cancel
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
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
  },
  body: {
    fontSize: 14,
    lineHeight: 21,
  },
  input: {
    borderWidth: 1.5,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  hint: {
    fontSize: 12,
    lineHeight: 17,
  },
  deleteBtn: {
    borderRadius: 999,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
  },
  deleteText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  cancelBtn: {
    paddingVertical: 10,
    alignItems: "center",
  },
  cancelText: {
    fontSize: 14,
    fontWeight: "600",
  },
});
