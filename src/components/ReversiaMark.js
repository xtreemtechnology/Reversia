import React from "react";
import { SvgXml } from "react-native-svg";

// Bespoke Reversia emblem:
// A crisp botanical leaf/seed silhouette bisected by a turning
// steady-rhythm wave (symbolizing reversing spikes through natural food),
// set on a deep botanical emerald squircle.
const SVG_XML = `
<svg viewBox="0 0 400 400" width="400" height="400" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="revBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#14452B"/>
      <stop offset="55%" stop-color="#1B5E3A"/>
      <stop offset="100%" stop-color="#2E7D4F"/>
    </linearGradient>
  </defs>

  <rect x="20" y="20" width="360" height="360" rx="92" fill="url(#revBg)"/>

  <!-- Upper botanical crest -->
  <path
    d="M 200 84 C 266 96 306 144 304 202 C 258 176 218 176 176 202 C 148 220 124 222 98 206 C 96 144 136 96 200 84 Z"
    fill="#FFFFFF"
  />

  <!-- Lower turning reversal wave -->
  <path
    d="M 102 232 C 132 252 166 248 196 226 C 228 204 262 204 298 228 C 284 282 244 316 200 318 C 152 316 114 282 102 232 Z"
    fill="#D9F99D"
  />
</svg>
`;

export default function ReversiaMark({ size = 80 }) {
  return <SvgXml xml={SVG_XML} width={size} height={size} />;
}
