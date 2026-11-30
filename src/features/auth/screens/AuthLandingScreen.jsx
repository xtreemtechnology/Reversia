import React, { useEffect } from "react";
import { View, Text, StyleSheet, Platform, StatusBar } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { CheckCircle } from "phosphor-react-native";
import { useTheme } from "../../../theme/ThemeProvider";
import { FONTS } from "../../../theme/tokens";
import ReversiaMark from "../../../components/ReversiaMark";
import AuthButton from "../components/AuthButton";

const HIGHLIGHTS = [
  "Tailored to diabetes, prediabetes, or healthy lifestyle",
  "Built around real local & natural foods",
  "Simple daily logging for meals, movement & habits",
];

export default function AuthLandingScreen({ navigation }) {
  const { colors } = useTheme();
  const logoOpacity = useSharedValue(0);
  const logoScale = useSharedValue(0.88);
  const textOpacity = useSharedValue(0);
  const textY = useSharedValue(14);
  const cardOpacity = useSharedValue(0);
  const cardY = useSharedValue(22);

  useEffect(() => {
    const ease = Easing.out(Easing.cubic);
    logoOpacity.value = withTiming(1, { duration: 400, easing: ease });
    logoScale.value = withSpring(1, { damping: 16, stiffness: 140 });

    textOpacity.value = withDelay(
      140,
      withTiming(1, { duration: 400, easing: ease })
    );
    textY.value = withDelay(
      140,
      withTiming(0, { duration: 400, easing: ease })
    );

    cardOpacity.value = withDelay(
      260,
      withTiming(1, { duration: 420, easing: ease })
    );
    cardY.value = withDelay(
      260,
      withTiming(0, { duration: 420, easing: ease })
    );
  }, [logoOpacity, logoScale, textOpacity, textY, cardOpacity, cardY]);

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));
  const textStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
    transform: [{ translateY: textY.value }],
  }));
  const cardStyle = useAnimatedStyle(() => ({
    opacity: cardOpacity.value,
    transform: [{ translateY: cardY.value }],
  }));

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />

      <View style={styles.topSection}>
        <Animated.View style={logoStyle}>
          <ReversiaMark size={76} />
        </Animated.View>

        <Animated.View style={[styles.brandGroup, textStyle]}>
          <Text style={styles.wordmark}>
            <Text style={{ color: colors.primary }}>Re</Text>
            <Text style={{ color: colors.text }}>versia</Text>
          </Text>
          <Text style={[styles.tagline, { color: colors.mutedForeground }]}>
            Natural food. Steady energy. Daily clarity.
          </Text>
        </Animated.View>
      </View>

      <Animated.View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border },
          cardStyle,
        ]}
      >
        <View style={styles.cardHeader}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>
            Begin your journey
          </Text>
          <Text
            style={[styles.cardSubtitle, { color: colors.mutedForeground }]}
          >
            Create an account to save your habits, meals, and personalized
            insights across devices.
          </Text>
        </View>

        <View style={styles.highlightsList}>
          {HIGHLIGHTS.map((item) => (
            <View key={item} style={styles.highlightRow}>
              <CheckCircle size={18} color={colors.primary} weight="fill" />
              <Text style={[styles.highlightText, { color: colors.text }]}>
                {item}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.btnGroup}>
          <AuthButton
            label="Create an account"
            onPress={() => navigation.navigate("SignUp")}
            variant="primary"
          />
          <AuthButton
            label="Sign in"
            onPress={() => navigation.navigate("SignIn")}
            variant="outline"
          />
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: Platform.OS === "ios" ? 76 : 56,
  },
  topSection: {
    alignItems: "center",
    gap: 16,
    paddingHorizontal: 28,
    paddingTop: 18,
  },
  brandGroup: {
    alignItems: "center",
    gap: 6,
  },
  wordmark: {
    fontSize: 38,
    fontWeight: "800",
    fontFamily: FONTS.display,
    letterSpacing: -1,
  },
  tagline: {
    fontSize: 15,
    fontFamily: FONTS.body,
    textAlign: "center",
  },
  card: {
    width: "100%",
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 26,
    paddingTop: 28,
    paddingBottom: Platform.OS === "ios" ? 46 : 30,
    gap: 20,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    shadowColor: "#121C16",
    shadowOpacity: 0.05,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: -4 },
    elevation: 4,
  },
  cardHeader: {
    gap: 6,
  },
  cardTitle: {
    fontSize: 24,
    fontWeight: "800",
    fontFamily: FONTS.display,
    letterSpacing: -0.4,
  },
  cardSubtitle: {
    fontSize: 14,
    fontFamily: FONTS.body,
    lineHeight: 21,
  },
  highlightsList: {
    gap: 10,
  },
  highlightRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  highlightText: {
    flex: 1,
    fontSize: 13.5,
    fontFamily: FONTS.body,
    fontWeight: "600",
  },
  btnGroup: {
    gap: 12,
    marginTop: 4,
  },
});
