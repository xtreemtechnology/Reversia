import React from "react";
import {
  Bed,
  Bell,
  BookOpen,
  Camera,
  CaretRight,
  CircleIcon,
  ClockCounterClockwise,
  Coffee,
  Drop,
  Footprints,
  ForkKnife,
  House,
  Info,
  MagnifyingGlass,
  Microphone,
  Moon,
  PlusCircle,
  Smiley,
  Sparkle,
  Sun,
  SunHorizon,
  Target,
  TrendUp,
  User,
  UserCircle,
  X,
} from "phosphor-react-native";

const PHOSPHOR_MAP = {
  "alt-arrow-right-linear": { Icon: CaretRight, weight: "bold" },
  "bell-bing-bold-duotone": { Icon: Bell, weight: "duotone" },
  "camera-bold-duotone": { Icon: Camera, weight: "duotone" },
  "cup-bold-duotone": { Icon: Coffee, weight: "duotone" },
  close: { Icon: X, weight: "bold" },
  "history-bold-duotone": { Icon: ClockCounterClockwise, weight: "duotone" },
  "home-smile-linear": { Icon: House, weight: "regular" },
  "info-circle-bold-duotone": { Icon: Info, weight: "duotone" },
  "magnifer-linear": { Icon: MagnifyingGlass, weight: "regular" },
  "microphone-bold-duotone": { Icon: Microphone, weight: "duotone" },
  "moon-sleep-bold-duotone": { Icon: Moon, weight: "duotone" },
  "sleeping-bold-duotone": { Icon: Bed, weight: "duotone" },
  "graph-up-bold": { Icon: TrendUp, weight: "bold" },
  "plate-bold-duotone": { Icon: ForkKnife, weight: "duotone" },
  "smile-circle-bold-duotone": { Icon: Smiley, weight: "duotone" },
  "star-fall-bold-duotone": { Icon: Sparkle, weight: "duotone" },
  "sun-fog-bold": { Icon: SunHorizon, weight: "duotone" },
  "user-rounded-linear": { Icon: User, weight: "regular" },
  "add-circle-linear": { Icon: PlusCircle, weight: "regular" },
  "book-bookmark-linear": { Icon: BookOpen, weight: "regular" },
  "water-sun-bold-duotone": { Icon: Drop, weight: "duotone" },
  walk: { Icon: Footprints, weight: "duotone" },
  "walking-round-bold-duotone": { Icon: Footprints, weight: "duotone" },
  "home-smile-bold": { Icon: House, weight: "fill" },
  "home-smile-bold-duotone": { Icon: House, weight: "duotone" },
  "add-circle-bold": { Icon: PlusCircle, weight: "fill" },
  "add-circle-bold-duotone": { Icon: PlusCircle, weight: "duotone" },
  "book-bookmark-bold": { Icon: BookOpen, weight: "fill" },
  "book-bookmark-bold-duotone": { Icon: BookOpen, weight: "duotone" },
  "user-circle-bold": { Icon: UserCircle, weight: "fill" },
  "user-circle-bold-duotone": { Icon: UserCircle, weight: "duotone" },
  "home-bottomnav-bold": { Icon: House, weight: "fill" },
  "body-check-bold": { Icon: Smiley, weight: "duotone" },
  "repeat-meal-bold": { Icon: ClockCounterClockwise, weight: "duotone" },
  "focus-star-bold": { Icon: Target, weight: "duotone" },
  "sun-bold": { Icon: Sun, weight: "duotone" },
};

export default function SolarIcon({ name, size = 24, color, ...rest }) {
  const entry = PHOSPHOR_MAP[name];
  if (entry) {
    const { Icon, weight } = entry;
    return <Icon size={size} color={color} weight={weight} {...rest} />;
  }
  return <CircleIcon size={size} color={color} weight="duotone" {...rest} />;
}
