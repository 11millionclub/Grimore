import Svg, { Circle, G, Line, Path, Polygon, Rect } from 'react-native-svg';

import type { MotifProps, SceneProps, ThemeArt } from './types';

/**
 * Minimalist: whitespace is the decoration. A clean field, a fine rule and a
 * small open-book mark; no leaves, stars, texture or scenery.
 */
const book = (cx: number, cy: number, w: number, color: string, sw = 1.2) => (
  <G fill="none" stroke={color} strokeWidth={sw} strokeLinejoin="round">
    <Path d={`M${cx},${cy - w * 0.28} C${cx - w * 0.2},${cy - w * 0.38} ${cx - w * 0.38},${cy - w * 0.36} ${cx - w * 0.5},${cy - w * 0.3} L${cx - w * 0.5},${cy + w * 0.28} C${cx - w * 0.38},${cy + w * 0.22} ${cx - w * 0.2},${cy + w * 0.22} ${cx},${cy + w * 0.32} Z`} />
    <Path d={`M${cx},${cy - w * 0.28} C${cx + w * 0.2},${cy - w * 0.38} ${cx + w * 0.38},${cy - w * 0.36} ${cx + w * 0.5},${cy - w * 0.3} L${cx + w * 0.5},${cy + w * 0.28} C${cx + w * 0.38},${cy + w * 0.22} ${cx + w * 0.2},${cy + w * 0.22} ${cx},${cy + w * 0.32} Z`} />
  </G>
);

function Header({ width, height, c }: SceneProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 400 120" preserveAspectRatio="xMidYMid slice">
      <Rect width={400} height={120} fill={c.bg} />
      <Rect y={0} width={400} height={120} fill={c.surface2} opacity={0.35} />
      {/* Fine architectural linework at the edges; the centre stays empty for the title. */}
      <G stroke={c.lineStrong} strokeWidth={0.8} fill="none">
        <Path d="M16,104 L16,22 L58,22" />
        <Path d="M22,104 L22,28 L52,28" opacity={0.6} />
        <Path d="M384,104 L384,22 L342,22" />
        <Path d="M378,104 L378,28 L348,28" opacity={0.6} />
      </G>
      <Line x1={30} y1={112} x2={370} y2={112} stroke={c.lineStrong} strokeWidth={0.6} />
      {book(200, 112, 16, c.accent, 1)}
    </Svg>
  );
}

function Banner({ width, height, c }: SceneProps) {
  return (
    <Svg width={width} height={height} viewBox="0 0 400 160" preserveAspectRatio="xMidYMid slice">
      <Rect width={400} height={160} fill={c.surface2} />
      {/* A calm abstract composition: two soft planes and a thin horizon. */}
      <Path d="M0,120 L140,92 L260,108 L400,84 L400,160 L0,160 Z" fill={c.surface3} opacity={0.7} />
      <Path d="M0,138 L120,122 L300,134 L400,118 L400,160 L0,160 Z" fill={c.bg} opacity={0.8} />
      <Line x1={40} y1={70} x2={160} y2={70} stroke={c.lineStrong} strokeWidth={0.7} />
      <Line x1={240} y1={70} x2={360} y2={70} stroke={c.lineStrong} strokeWidth={0.7} />
      <Circle cx={330} cy={42} r={14} fill="none" stroke={c.accent} strokeWidth={0.9} opacity={0.7} />
    </Svg>
  );
}

const Rule = ({ size, c, color }: MotifProps) => (
  <Svg width={size} height={size * 0.25} viewBox="0 0 100 25">
    <Line x1={2} y1={12.5} x2={40} y2={12.5} stroke={color ?? c.lineStrong} strokeWidth={1.2} />
    <Polygon points="50,7 55.5,12.5 50,18 44.5,12.5" fill={color ?? c.accent} />
    <Line x1={60} y1={12.5} x2={98} y2={12.5} stroke={color ?? c.lineStrong} strokeWidth={1.2} />
  </Svg>
);
const Book = ({ size, c, color }: MotifProps) => (
  <Svg width={size} height={size} viewBox="0 0 40 40">
    {book(20, 20, 34, color ?? c.accent, 1.6)}
  </Svg>
);
const CornerRule = ({ size, c, color }: MotifProps) => (
  <Svg width={size} height={size} viewBox="0 0 40 40">
    <Path d="M2,38 L2,2 L38,2" fill="none" stroke={color ?? c.lineStrong} strokeWidth={1.4} />
    <Path d="M7,38 L7,7 L38,7" fill="none" stroke={color ?? c.lineStrong} strokeWidth={0.8} opacity={0.6} />
  </Svg>
);
const Diamond = ({ size, c, color }: MotifProps) => (
  <Svg width={size} height={size} viewBox="0 0 20 20">
    <Polygon points="10,2 18,10 10,18 2,10" fill="none" stroke={color ?? c.accent} strokeWidth={1.4} />
    <Polygon points="10,7 13,10 10,13 7,10" fill={color ?? c.accent} />
  </Svg>
);

export const minimalist: ThemeArt = {
  Header,
  Banner,
  motifs: { rule: Rule, book: Book, corner: CornerRule, diamond: Diamond },
  mark: 'diamond',
  dividers: [
    ({ width, c }) => (
      <Svg width={width} height={12} viewBox={`0 0 ${width} 12`}>
        <Line x1={0} y1={6} x2={width} y2={6} stroke={c.line} strokeWidth={1} />
      </Svg>
    ),
    ({ width, c }) => (
      <Svg width={width} height={16} viewBox={`0 0 ${width} 16`}>
        <Line x1={0} y1={8} x2={width / 2 - 14} y2={8} stroke={c.line} strokeWidth={1} />
        {book(width / 2, 8, 16, c.accent, 1)}
        <Line x1={width / 2 + 14} y1={8} x2={width} y2={8} stroke={c.line} strokeWidth={1} />
      </Svg>
    ),
  ],
  corners: [CornerRule, ({ size, c }) => (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Path d="M2,20 L2,2 L20,2" fill="none" stroke={c.accent} strokeWidth={1.2} />
    </Svg>
  )],
  Empty: ({ size, c }) => (
    <Svg width={size} height={size * 0.6} viewBox="0 0 100 60">
      <Line x1={10} y1={50} x2={90} y2={50} stroke={c.line} strokeWidth={1} />
      {book(50, 30, 40, c.accent, 1.4)}
    </Svg>
  ),
  frames: [
    // Fine double line.
    ({ size, c }) => (
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Circle cx={50} cy={50} r={48} fill="none" stroke={c.accent} strokeWidth={2} />
        <Circle cx={50} cy={50} r={44} fill="none" stroke={c.accent} strokeWidth={0.8} />
      </Svg>
    ),
    // Thin ring with a small diamond.
    ({ size, c }) => (
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Circle cx={50} cy={50} r={47} fill="none" stroke={c.ink} strokeWidth={1.2} />
        <Polygon points="50,0 55,5 50,10 45,5" fill={c.accent} />
      </Svg>
    ),
  ],
};
