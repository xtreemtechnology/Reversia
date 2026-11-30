import React from "react";
import { StyleSheet, StatusBar } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

// Seamless emerald backdrop while auth/storage initializes, so
// SplashScreen is the first place the logo animates in.
export default function InlineSplash() {
  return (
    <LinearGradient
      colors={["#0F3822", "#1B5E3A", "#266E46"]}
      start={{ x: 0.1, y: 0 }}
      end={{ x: 0.9, y: 1 }}
      style={styles.container}
    >
      <StatusBar barStyle="light-content" backgroundColor="#0F3822" />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
