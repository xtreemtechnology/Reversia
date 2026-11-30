import React, { useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  Platform,
  StatusBar,
} from "react-native";
import { ArrowRight, CaretLeft } from "phosphor-react-native";
import { FONTS } from "../../theme/tokens";
import OnboardingArt from "./OnboardingArt";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withDelay,
  withSpring,
  withTiming,
  Easing,
} from "react-native-reanimated";
import PressScale from "../../features/home/components/PressScale";

const Dim = Dimensions;
const SW = Dim.get("window").width;

// Flagship botanical emerald tokens matching Reversia's brand palette
const C = {
  background: "#1B5E3A",
  primary: "#2E7D4F",
  secondary: "#E6EFE8",
  foreground: "#FFFFFF",
  muted: "rgba(255,255,255,0.28)",
  mutedFg: "rgba(255,255,255,0.88)",
  card: "rgba(255,255,255,0.14)",
};

const SLIDES = [
  {
    id: "understand",
    tag: "01 — UNDERSTAND",
    headline: "Your body\nhas a pattern.",
    body: "Whether you're managing blood sugar or building steady daily energy, Reversia connects your meals, movement, and sleep.",
    accentColor: "#FFFFFF",
    iconName: "pulse",
    art: "onboard-understand",
  },
  {
    id: "local",
    tag: "02 — BUILT FOR YOU",
    headline: "Real food.\nReal life.",
    body: "From garri to ogbono, jollof to grilled fish — Reversia recognises the foods you eat and guides balanced, natural choices.",
    accentColor: "#DCEED2",
    iconName: "restaurant",
    art: "onboard-local",
  },
  {
    id: "reverse",
    tag: "03 — TAILORED PATH",
    headline: "Your pace.\nYour plan.",
    body: "Managing diabetes, reversing prediabetes, or living a healthy lifestyle — your home screen, habits, and tools adapt to what you need.",
    accentColor: "#F2CC8F",
    iconName: "trending-up",
    art: "onboard-reverse",
  },
  {
    id: "ready",
    tag: "04 — START",
    headline: "Ready when\nyou are.",
    body: "No complicated setup. No clutter. Pick your path, log your day in seconds, and let Reversia do the rest.",
    accentColor: "#FFFFFF",
    iconName: "sparkles",
    art: "welcome-hero",
    isFinal: true,
  },
];

function AnimatedDot({ active, activeColor }) {
  const width = useSharedValue(active ? 24 : 6);
  const opacity = useSharedValue(active ? 1 : 0.45);

  useEffect(() => {
    width.value = withSpring(active ? 24 : 6, { damping: 18, stiffness: 220 });
    opacity.value = withTiming(active ? 1 : 0.45, { duration: 240 });
  }, [active, width, opacity]);

  const animStyle = useAnimatedStyle(() => ({
    width: width.value,
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        dotStyles.dot,
        { backgroundColor: active ? activeColor : "#FFFFFF" },
        animStyle,
      ]}
    />
  );
}

function Dots({ total, active, activeColor }) {
  return (
    <View style={dotStyles.row}>
      {Array.from({ length: total }).map((_, i) => (
        <AnimatedDot key={i} active={i === active} activeColor={activeColor} />
      ))}
    </View>
  );
}

const dotStyles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: { height: 6, borderRadius: 3 },
});

function Slide({ slide, isActive, direction }) {
  const containerOpacity = useSharedValue(isActive ? 1 : 0);
  const slideX = useSharedValue(isActive ? 0 : direction * 36);
  const tagOpacity = useSharedValue(isActive ? 1 : 0);
  const tagY = useSharedValue(isActive ? 0 : 10);
  const cardScale = useSharedValue(isActive ? 1 : 0.92);
  const cardOpacity = useSharedValue(isActive ? 1 : 0);
  const headlineOpacity = useSharedValue(isActive ? 1 : 0);
  const headlineY = useSharedValue(isActive ? 0 : 18);
  const bodyOpacity = useSharedValue(isActive ? 1 : 0);
  const bodyY = useSharedValue(isActive ? 0 : 18);

  React.useEffect(() => {
    if (isActive) {
      slideX.value = direction * 28;
      slideX.value = withSpring(0, { damping: 20, stiffness: 180 });
      containerOpacity.value = withTiming(1, { duration: 280 });

      tagOpacity.value = 0;
      tagY.value = 10;
      tagOpacity.value = withTiming(1, { duration: 300 });
      tagY.value = withTiming(0, {
        duration: 300,
        easing: Easing.out(Easing.cubic),
      });

      cardScale.value = 0.92;
      cardOpacity.value = 0;
      cardOpacity.value = withDelay(60, withTiming(1, { duration: 320 }));
      cardScale.value = withDelay(
        60,
        withSpring(1, { damping: 16, stiffness: 180 })
      );

      headlineOpacity.value = 0;
      headlineY.value = 18;
      headlineOpacity.value = withDelay(140, withTiming(1, { duration: 360 }));
      headlineY.value = withDelay(
        140,
        withTiming(0, { duration: 360, easing: Easing.out(Easing.cubic) })
      );

      bodyOpacity.value = 0;
      bodyY.value = 18;
      bodyOpacity.value = withDelay(230, withTiming(1, { duration: 380 }));
      bodyY.value = withDelay(
        230,
        withTiming(0, { duration: 380, easing: Easing.out(Easing.cubic) })
      );
    } else {
      containerOpacity.value = withTiming(0, { duration: 160 });
      slideX.value = withTiming(-direction * 22, { duration: 160 });
      cardScale.value = withTiming(0.92, { duration: 160 });
    }
  }, [
    isActive,
    direction,
    containerOpacity,
    slideX,
    tagOpacity,
    tagY,
    cardScale,
    cardOpacity,
    headlineOpacity,
    headlineY,
    bodyOpacity,
    bodyY,
  ]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: containerOpacity.value,
    transform: [{ translateX: slideX.value }],
  }));
  const tagAnimStyle = useAnimatedStyle(() => ({
    opacity: tagOpacity.value,
    transform: [{ translateY: tagY.value }],
  }));
  const cardAnimStyle = useAnimatedStyle(() => ({
    opacity: cardOpacity.value,
    transform: [{ scale: cardScale.value }],
  }));
  const headlineAnimStyle = useAnimatedStyle(() => ({
    opacity: headlineOpacity.value,
    transform: [{ translateY: headlineY.value }],
  }));
  const bodyAnimStyle = useAnimatedStyle(() => ({
    opacity: bodyOpacity.value,
    transform: [{ translateY: bodyY.value }],
  }));

  return (
    <Animated.View
      pointerEvents={isActive ? "auto" : "none"}
      style={[slideStyles.slide, animStyle]}
    >
      <Animated.Text
        style={[slideStyles.tag, { color: slide.accentColor }, tagAnimStyle]}
      >
        {slide.tag}
      </Animated.Text>
      <Animated.View style={[slideStyles.heroCard, cardAnimStyle]}>
        <OnboardingArt id={slide.id} />
      </Animated.View>
      <Animated.Text style={[slideStyles.headline, headlineAnimStyle]}>
        {slide.headline}
      </Animated.Text>
      <Animated.Text style={[slideStyles.body, bodyAnimStyle]}>
        {slide.body}
      </Animated.Text>
    </Animated.View>
  );
}

const slideStyles = StyleSheet.create({
  slide: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 32,
    paddingTop: 28,
    justifyContent: "center",
  },
  tag: {
    fontSize: 11,
    fontFamily: FONTS.display,
    letterSpacing: 1.5,
    marginBottom: 16,
    fontWeight: "600",
  },
  headline: {
    fontSize: 42,
    fontFamily: FONTS.display,
    color: C.foreground,
    lineHeight: 50,
    letterSpacing: -1,
    marginBottom: 28,
  },
  // Every slide's illustration sits in the same white card, because
  // the slides live on a green gradient — the drawings' own white
  // backgrounds would not blend with it the way they do on the sage
  // screens. Same card, same 200pt height on all four slides.
  heroCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    overflow: "hidden",
    height: 200,
    marginBottom: 20,
  },
  heroImage: {
    width: "100%",
    height: "100%",
  },
  body: {
    fontSize: 16,
    fontFamily: FONTS.body,
    color: C.mutedFg,
    lineHeight: 26,
    maxWidth: SW - 80,
  },
});

export default function OnboardingScreen({ onFinish }) {
  const [currentIndex, setCurrentIndex] = React.useState(0);
  const [direction, setDirection] = React.useState(1);
  const progressAnim = useSharedValue(0);

  const slide = SLIDES[currentIndex];
  const isLast = currentIndex === SLIDES.length - 1;

  useEffect(() => {
    progressAnim.value = withTiming((currentIndex + 1) / SLIDES.length, {
      duration: 400,
      easing: Easing.out(Easing.cubic),
    });
  }, [currentIndex, progressAnim]);

  const progressStyle = useAnimatedStyle(() => ({
    width: `${progressAnim.value * 100}%`,
  }));

  const goNext = () => {
    if (isLast) onFinish?.();
    else {
      setDirection(1);
      setCurrentIndex((i) => i + 1);
    }
  };

  const goBack = () => {
    if (currentIndex > 0) {
      setDirection(-1);
      setCurrentIndex((i) => i - 1);
    }
  };

  return (
    <LinearGradient
      colors={["#164A2E", "#1B5E3A", "#2E7D4F"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={obStyles.root}
    >
      <StatusBar barStyle="light-content" />
      <View style={obStyles.progressTrack}>
        <Animated.View
          style={[
            obStyles.progressFill,
            { backgroundColor: slide.accentColor },
            progressStyle,
          ]}
        />
      </View>

      <View style={obStyles.topNav}>
        <TouchableOpacity
          onPress={goBack}
          activeOpacity={0.6}
          style={[obStyles.navBtn, { opacity: currentIndex === 0 ? 0 : 1 }]}
          disabled={currentIndex === 0}
        >
          <CaretLeft size={20} color={C.mutedFg} weight="bold" />
        </TouchableOpacity>

        {!isLast && (
          <TouchableOpacity onPress={onFinish} activeOpacity={0.6}>
            <Text style={obStyles.skipText}>Skip</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={obStyles.slideArea}>
        {SLIDES.map((s) => (
          <Slide
            key={s.id}
            slide={s}
            isActive={SLIDES[currentIndex].id === s.id}
            direction={direction}
          />
        ))}
      </View>

      <View style={obStyles.bottom}>
        <Dots
          total={SLIDES.length}
          active={currentIndex}
          activeColor={slide.accentColor}
        />

        <PressScale
          onPress={goNext}
          style={[obStyles.cta, { backgroundColor: "#FFFFFF" }]}
          accessibilityLabel={isLast ? "Get Started" : "Continue"}
        >
          <Text style={[obStyles.ctaText, { color: "#1B5E3A" }]}>
            {isLast ? "Get Started" : "Continue"}
          </Text>
          <ArrowRight size={18} color="#1B5E3A" weight="bold" />
        </PressScale>
      </View>

      <View
        style={[
          obStyles.cornerAccent,
          { borderColor: slide.accentColor + "20" },
        ]}
      />
    </LinearGradient>
  );
}

const obStyles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: C.background,
    paddingBottom: Platform.OS === "ios" ? 44 : 28,
  },
  progressTrack: {
    height: 2,
    backgroundColor: C.muted,
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
  },
  progressFill: { height: "100%", borderRadius: 1 },
  topNav: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: Platform.OS === "ios" ? 60 : 40,
    paddingBottom: 8,
  },
  navBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: C.card,
    alignItems: "center",
    justifyContent: "center",
  },
  skipText: {
    fontSize: 14,
    color: C.mutedFg,
    fontFamily: FONTS.body,
    fontWeight: "500",
  },
  slideArea: { flex: 1, position: "relative" },
  bottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 32,
    paddingTop: 20,
  },
  cta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 28,
    paddingVertical: 16,
    borderRadius: 999,
  },
  ctaText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontFamily: FONTS.body,
    fontWeight: "600",
  },
  cornerAccent: {
    position: "absolute",
    bottom: 80,
    right: -60,
    width: 200,
    height: 200,
    borderRadius: 100,
    borderWidth: 1,
    opacity: 0.5,
  },
});
