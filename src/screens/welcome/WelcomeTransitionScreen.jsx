import React, { useEffect } from "react";
import { View, Text, StyleSheet } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
  runOnJS,
} from "react-native-reanimated";
import ReversiaMark from "../../components/ReversiaMark";
import { useTheme } from "../../theme/ThemeProvider";
import { FONTS } from "../../theme/tokens";

export default function WelcomeTransitionScreen({ userName, onFinish }) {
  const { colors } = useTheme();
  const markScale = useSharedValue(0.84);
  const markOpacity = useSharedValue(0);
  const textOpacity = useSharedValue(0);
  const textY = useSharedValue(14);
  const subOpacity = useSharedValue(0);
  const barProgress = useSharedValue(0);
  const exitOpacity = useSharedValue(1);

  const rawFirst = userName?.trim()?.split(" ")[0] || "";
  const hasRealName =
    rawFirst.length > 0 && rawFirst.toLowerCase() !== "there";

  useEffect(() => {
    const ease = Easing.out(Easing.cubic);

    markOpacity.value = withTiming(1, { duration: 280, easing: ease });
    markScale.value = withSpring(1, { damping: 15, stiffness: 150 });

    textOpacity.value = withDelay(
      160,
      withTiming(1, { duration: 360, easing: ease })
    );
    textY.value = withDelay(
      160,
      withTiming(0, { duration: 360, easing: ease })
    );

    subOpacity.value = withDelay(
      320,
      withTiming(1, { duration: 360, easing: ease })
    );

    barProgress.value = withDelay(
      120,
      withTiming(1, { duration: 1000, easing: Easing.inOut(Easing.cubic) })
    );

    exitOpacity.value = withDelay(
      1250,
      withTiming(
        0,
        { duration: 380, easing: Easing.in(Easing.cubic) },
        (done) => {
          "worklet";
          if (done && onFinish) {
            runOnJS(onFinish)();
          }
        }
      )
    );
  }, [
    onFinish,
    markScale,
    markOpacity,
    textOpacity,
    textY,
    subOpacity,
    barProgress,
    exitOpacity,
  ]);

  const markStyle = useAnimatedStyle(() => ({
    opacity: markOpacity.value,
    transform: [{ scale: markScale.value }],
  }));
  const textStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
    transform: [{ translateY: textY.value }],
  }));
  const subStyle = useAnimatedStyle(() => ({
    opacity: subOpacity.value,
  }));
  const barStyle = useAnimatedStyle(() => ({
    width: `${barProgress.value * 100}%`,
  }));
  const exitStyle = useAnimatedStyle(() => ({ opacity: exitOpacity.value }));

  return (
    <Animated.View
      style={[styles.root, { backgroundColor: colors.background }, exitStyle]}
    >
      <View style={styles.inner}>
        <Animated.View style={markStyle}>
          <ReversiaMark size={80} />
        </Animated.View>

        <Animated.View style={textStyle}>
          {hasRealName ? (
            <>
              <Text
                style={[styles.welcomeLabel, { color: colors.mutedForeground }]}
              >
                Welcome back,
              </Text>
              <Text style={[styles.userName, { color: colors.foreground }]}>
                {rawFirst}
              </Text>
            </>
          ) : (
            <Text style={[styles.userName, { color: colors.foreground }]}>
              Welcome to Reversia
            </Text>
          )}
        </Animated.View>

        <Animated.Text
          style={[styles.subtitle, { color: colors.mutedForeground }, subStyle]}
        >
          {hasRealName
            ? "Your personalized space is ready."
            : "Let\u2019s set up your space."}
        </Animated.Text>
      </View>

      <View style={[styles.barTrack, { backgroundColor: colors.border }]}>
        <Animated.View
          style={[
            styles.barFill,
            { backgroundColor: colors.primary },
            barStyle,
          ]}
        />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  inner: {
    alignItems: "center",
    gap: 18,
    paddingHorizontal: 28,
  },
  welcomeLabel: {
    fontSize: 17,
    fontFamily: FONTS.body,
    textAlign: "center",
  },
  userName: {
    fontSize: 34,
    fontFamily: FONTS.display,
    fontWeight: "800",
    letterSpacing: -0.8,
    textAlign: "center",
    marginTop: 2,
  },
  subtitle: {
    fontSize: 15,
    fontFamily: FONTS.body,
    textAlign: "center",
    lineHeight: 22,
  },
  barTrack: {
    position: "absolute",
    bottom: 56,
    width: 96,
    height: 4,
    borderRadius: 2,
    overflow: "hidden",
  },
  barFill: {
    height: "100%",
    borderRadius: 2,
  },
});
