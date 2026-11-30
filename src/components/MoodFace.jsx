import React from "react";
import { View, StyleSheet } from "react-native";
import {
  Smiley,
  SmileyMeh,
  SmileyNervous,
  SmileySad,
  SmileyWink,
} from "phosphor-react-native";

const MOOD_META = {
  great: { Icon: SmileyWink, bg: "#FEF3C7", fg: "#B45309" },
  good: { Icon: Smiley, bg: "#E6EFE8", fg: "#1B5E3A" },
  okay: { Icon: SmileyMeh, bg: "#EFF3EE", fg: "#4B5E52" },
  low: { Icon: SmileySad, bg: "#E8EEF8", fg: "#335C9E" },
  rough: { Icon: SmileyNervous, bg: "#FCE8EE", fg: "#B43E5C" },
};

export default function MoodFace({
  mood = "okay",
  size = 44,
  selected = false,
}) {
  const meta = MOOD_META[mood] || MOOD_META.okay;
  const { Icon, bg, fg } = meta;
  const iconSize = Math.round(size * 0.58);

  return (
    <View
      accessibilityLabel={`${mood} mood`}
      style={[
        styles.circle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: bg,
          borderColor: selected ? fg : "#FFFFFF",
          borderWidth: selected ? 2 : 1.5,
        },
      ]}
    >
      <Icon size={iconSize} color={fg} weight="duotone" />
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: "center",
    justifyContent: "center",
  },
});
