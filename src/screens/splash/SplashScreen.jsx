import React, { useEffect } from "react";
import { View, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Path } from "react-native-svg";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedProps,
  withTiming,
  withDelay,
  withSpring,
  Easing,
  runOnJS,
} from "react-native-reanimated";
import ReversiaMark from "../../components/ReversiaMark";
import { FONTS } from "../../theme/tokens";

const AnimatedPath = Animated.createAnimatedComponent(Path);

export default function SplashScreen({ onFinish }) {
  const badgeScale = useSharedValue(0.76);
  const badgeRotate = useSharedValue(-8);
  const badgeOpacity = useSharedValue(0);
  const wordmarkOpacity = useSharedValue(0);
  const wordmarkY = useSharedValue(14);
  const taglineOpacity = useSharedValue(0);
  const waveProgress = useSharedValue(1);
  const dotOpacity = useSharedValue(0);
  const screenOpacity = useSharedValue(1);

  useEffect(() => {
    const ease = Easing.out(Easing.cubic);

    badgeOpacity.value = withTiming(1, { duration: 240, easing: ease });
    badgeScale.value = withSpring(1, { damping: 16, stiffness: 180 });
    badgeRotate.value = withSpring(0, { damping: 16, stiffness: 160 });

    wordmarkOpacity.value = withDelay(
      100,
      withTiming(1, { duration: 280, easing: ease })
    );
    wordmarkY.value = withDelay(
      100,
      withTiming(0, { duration: 280, easing: ease })
    );

    waveProgress.value = withDelay(
      180,
      withTiming(0, { duration: 600, easing: Easing.inOut(Easing.cubic) })
    );
    dotOpacity.value = withDelay(620, withTiming(1, { duration: 220 }));

    taglineOpacity.value = withDelay(
      320,
      withTiming(1, { duration: 340, easing: ease })
    );

    screenOpacity.value = withDelay(
      1500,
      withTiming(
        0,
        { duration: 400, easing: Easing.in(Easing.cubic) },
        (finished) => {
          "worklet";
          if (finished && onFinish) runOnJS(onFinish)();
        }
      )
    );
  }, [
    badgeScale,
    badgeRotate,
    badgeOpacity,
    wordmarkOpacity,
    wordmarkY,
    taglineOpacity,
    waveProgress,
    dotOpacity,
    screenOpacity,
    onFinish,
  ]);

  const badgeStyle = useAnimatedStyle(() => ({
    opacity: badgeOpacity.value,
    transform: [
      { scale: badgeScale.value },
      { rotate: `${badgeRotate.value}deg` },
    ],
  }));

  const wordmarkStyle = useAnimatedStyle(() => ({
    opacity: wordmarkOpacity.value,
    transform: [{ translateY: wordmarkY.value }],
  }));

  const taglineStyle = useAnimatedStyle(() => ({
    opacity: taglineOpacity.value,
  }));

  const waveAnimatedProps = useAnimatedProps(() => ({
    strokeDashoffset: waveProgress.value * 220,
  }));

  const dotStyle = useAnimatedStyle(() => ({
    opacity: dotOpacity.value,
  }));

  const screenStyle = useAnimatedStyle(() => ({
    opacity: screenOpacity.value,
  }));

  return (
    <Animated.View style={[styles.wrap, screenStyle]}>
      <LinearGradient
        colors={["#0F3822", "#1B5E3A", "#266E46"]}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={styles.gradient}
      >
        <View style={styles.center}>
          <Animated.View style={badgeStyle}>
            <ReversiaMark size={92} />
          </Animated.View>

          <Animated.Text style={[styles.wordmark, wordmarkStyle]}>
            Reversia
          </Animated.Text>

          <View style={styles.waveWrap}>
            <Svg width={180} height={36} viewBox="0 0 180 36">
              <AnimatedPath
                d="M 8 22 C 38 22, 52 8, 82 14 C 112 20, 128 28, 172 12"
                fill="none"
                stroke="rgba(255,255,255,0.85)"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeDasharray="220"
                animatedProps={waveAnimatedProps}
              />
              <Circle cx={172} cy={12} r={3.5} fill="#D9F99D" opacity={0.9} />
            </Svg>
            <Animated.View style={[styles.waveGlowDot, dotStyle]} />
          </View>

          <Animated.Text style={[styles.tagline, taglineStyle]}>
            Natural food. Steady rhythm.
          </Animated.Text>
        </View>
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
  },
  gradient: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  center: {
    alignItems: "center",
    gap: 14,
  },
  wordmark: {
    fontFamily: FONTS.display,
    fontSize: 38,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: -1,
    marginTop: 4,
  },
  waveWrap: {
    width: 180,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  waveGlowDot: {
    position: "absolute",
    right: 2,
    top: 6,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "rgba(217,249,157,0.32)",
  },
  tagline: {
    fontFamily: FONTS.body,
    fontSize: 15,
    color: "rgba(255,255,255,0.84)",
    letterSpacing: 0.3,
  },
});
