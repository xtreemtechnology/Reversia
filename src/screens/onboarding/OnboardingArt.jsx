import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from "react-native-svg";
import { FONTS } from "../../theme/tokens";

function UnderstandArt() {
  return (
    <View style={styles.scene}>
      <Svg width="100%" height={150} viewBox="0 0 320 150">
        <Defs>
          <LinearGradient id="uFill" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#1B5E3A" stopOpacity="0.22" />
            <Stop offset="100%" stopColor="#1B5E3A" stopOpacity="0.02" />
          </LinearGradient>
        </Defs>
        <Line
          x1="20"
          y1="40"
          x2="300"
          y2="40"
          stroke="#E4EAE3"
          strokeDasharray="4 4"
        />
        <Line
          x1="20"
          y1="80"
          x2="300"
          y2="80"
          stroke="#E4EAE3"
          strokeDasharray="4 4"
        />
        <Line
          x1="20"
          y1="120"
          x2="300"
          y2="120"
          stroke="#E4EAE3"
          strokeDasharray="4 4"
        />
        <Path
          d="M 24 108 C 70 108, 92 52, 138 52 C 184 52, 206 94, 248 82 C 272 75, 286 62, 298 60 L 298 135 L 24 135 Z"
          fill="url(#uFill)"
        />
        <Path
          d="M 24 108 C 70 108, 92 52, 138 52 C 184 52, 206 94, 248 82 C 272 75, 286 62, 298 60"
          fill="none"
          stroke="#1B5E3A"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <Circle cx="138" cy="52" r="5" fill="#D97706" />
        <Circle cx="248" cy="82" r="5" fill="#2E7D4F" />
      </Svg>

      <View style={styles.liveDotWrap}>
        <View style={styles.liveDotRing} />
        <View style={styles.liveDotCore} />
      </View>

      <View style={styles.chipRow}>
        <View style={styles.chip}>
          <Text style={styles.chipText}>Food</Text>
        </View>
        <View style={styles.chip}>
          <Text style={styles.chipText}>Sleep</Text>
        </View>
        <View style={styles.chip}>
          <Text style={styles.chipText}>Movement</Text>
        </View>
      </View>
    </View>
  );
}

function LocalArt() {
  return (
    <View style={styles.scene}>
      <Svg width={150} height={150} viewBox="0 0 150 150">
        <Circle
          cx="75"
          cy="75"
          r="64"
          fill="#F7F8F6"
          stroke="#DDE7D2"
          strokeWidth="3"
        />
        <Path
          d="M 75 19 A 56 56 0 0 0 75 131 Z"
          fill="#1B5E3A"
          fillOpacity="0.88"
        />
        <Path
          d="M 75 19 A 56 56 0 0 1 131 75 L 75 75 Z"
          fill="#2E7D4F"
          fillOpacity="0.65"
        />
        <Path
          d="M 131 75 A 56 56 0 0 1 75 131 L 75 75 Z"
          fill="#D97706"
          fillOpacity="0.72"
        />
        <Circle
          cx="75"
          cy="75"
          r="56"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2.5"
        />
        <Line
          x1="75"
          y1="19"
          x2="75"
          y2="131"
          stroke="#FFFFFF"
          strokeWidth="2.5"
        />
        <Line
          x1="75"
          y1="75"
          x2="131"
          y2="75"
          stroke="#FFFFFF"
          strokeWidth="2.5"
        />
      </Svg>

      <View style={styles.plateLabels}>
        <View style={[styles.chip, { backgroundColor: "#E6EFE8" }]}>
          <Text style={styles.chipText}>50% Greens</Text>
        </View>
        <View style={[styles.chip, { backgroundColor: "#FEF3C7" }]}>
          <Text style={[styles.chipText, { color: "#B45309" }]}>
            25% Carbs
          </Text>
        </View>
      </View>
    </View>
  );
}

function ReverseArt() {
  return (
    <View style={styles.scene}>
      <Svg width="100%" height={140} viewBox="0 0 320 140">
        <Defs>
          <LinearGradient id="rFill" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#2E7D4F" stopOpacity="0.24" />
            <Stop offset="100%" stopColor="#2E7D4F" stopOpacity="0.02" />
          </LinearGradient>
        </Defs>
        <Rect x="20" y="66" width="280" height="44" rx="10" fill="#EFF3EE" />
        <Path
          d="M 24 100 C 70 100, 100 22, 150 22 C 200 22, 235 96, 296 92"
          fill="none"
          stroke="#D97706"
          strokeWidth="2.5"
          strokeDasharray="6 5"
        />
        <Path
          d="M 24 100 C 75 100, 105 68, 155 68 C 205 68, 240 90, 296 86 L 296 125 L 24 125 Z"
          fill="url(#rFill)"
        />
        <Path
          d="M 24 100 C 75 100, 105 68, 155 68 C 205 68, 240 90, 296 86"
          fill="none"
          stroke="#1B5E3A"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <Circle cx="155" cy="68" r="5.5" fill="#1B5E3A" />
      </Svg>

      <View style={styles.chipRow}>
        <View style={[styles.chip, { backgroundColor: "#FEF3C7" }]}>
          <Text style={[styles.chipText, { color: "#B45309" }]}>
            Without walk
          </Text>
        </View>
        <View style={[styles.chip, { backgroundColor: "#E6EFE8" }]}>
          <Text style={styles.chipText}>With 10m walk</Text>
        </View>
      </View>
    </View>
  );
}

function ReadyArt() {
  return (
    <View style={styles.scene}>
      <Svg width={140} height={140} viewBox="0 0 140 140">
        <Circle
          cx="70"
          cy="70"
          r="54"
          fill="none"
          stroke="#E4EAE3"
          strokeWidth="12"
        />
        <Circle
          cx="70"
          cy="70"
          r="54"
          fill="none"
          stroke="#1B5E3A"
          strokeWidth="12"
          strokeDasharray="260 340"
          strokeLinecap="round"
          transform="rotate(-90 70 70)"
        />
        <Circle cx="70" cy="70" r="34" fill="#E6EFE8" />
        <Path
          d="M 56 70 L 66 80 L 86 60"
          fill="none"
          stroke="#1B5E3A"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>

      <View style={styles.chipRow}>
        <View style={styles.chip}>
          <Text style={styles.chipText}>Daily Rhythm Ready</Text>
        </View>
      </View>
    </View>
  );
}

export default function OnboardingArt({ id }) {
  if (id === "understand") return <UnderstandArt />;
  if (id === "local") return <LocalArt />;
  if (id === "reverse") return <ReverseArt />;
  return <ReadyArt />;
}

const styles = StyleSheet.create({
  scene: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  liveDotWrap: {
    position: "absolute",
    right: 26,
    top: 46,
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  liveDotRing: {
    position: "absolute",
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "rgba(27,94,58,0.22)",
  },
  liveDotCore: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#1B5E3A",
  },
  chipRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 4,
  },
  plateLabels: {
    position: "absolute",
    bottom: 12,
    flexDirection: "row",
    gap: 8,
  },
  chip: {
    backgroundColor: "#EFF3EE",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  chipText: {
    fontFamily: FONTS.body,
    fontSize: 11,
    fontWeight: "700",
    color: "#1B5E3A",
  },
});
