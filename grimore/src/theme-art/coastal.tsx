import { useId } from 'react';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { hills, ringPoints, star, waveLine } from './shapes';
import type { MotifProps, SceneProps, ThemeArt } from './types';

/**
 * Coastal (single theme, the bright lighthouse direction): pale sky, sea
 * horizon and waves, a lighthouse as the focal point, gulls, sea-glass teal,
 * weathered timber and rope. Breezy and light; no pirate styling.
 */
const S = { sky: '#CFE6EE', sky2: '#F3F7F2', sea: '#3E8FA0', sea2: '#286C78', foam: '#FFFFFF', land: '#7FA27A', rock: '#8C9A9C', tower: '#F7F5EE', stripe: '#B8564A', lamp: '#F6D27A', navy: '#203D56', rope: '#B89A6A', rope2: '#8A6E46', sand: '#E8D9B8' };
const useUid = () => useId().replace(/[^a-zA-Z0-9]/g, '');

function lighthouse(x: number, base: number, k = 1) {
  return (
    <G>
      <Path d={`M${x - 10 * k},${base} L${x - 6 * k},${base - 58 * k} L${x + 6 * k},${base - 58 * k} L${x + 10 * k},${base} Z`} fill={S.tower} />
      {[0.25, 0.55].map((t) => (
        <Path key={t} d={`M${x - 10 * k + 4 * k * t},${base - 58 * k * t} L${x + 10 * k - 4 * k * t},${base - 58 * k * t} L${x + 10 * k - 4 * k * (t + 0.12)},${base - 58 * k * (t + 0.12)} L${x - 10 * k + 4 * k * (t + 0.12)},${base - 58 * k * (t + 0.12)} Z`} fill={S.stripe} />
      ))}
      <Rect x={x - 7 * k} y={base - 70 * k} width={14 * k} height={12 * k} fill={S.lamp} />
      <Path d={`M${x - 9 * k},${base - 70 * k} L${x + 9 * k},${base - 70 * k} L${x},${base - 80 * k} Z`} fill={S.navy} />
      <Rect x={x - 9 * k} y={base - 59 * k} width={18 * k} height={2 * k} fill={S.navy} />
      <Path d={`M${x + 8 * k},${base - 64 * k} L${x + 60 * k},${base - 74 * k} L${x + 60 * k},${base - 56 * k} Z`} fill={S.lamp} opacity={0.35} />
    </G>
  );
}
const gull = (x: number, y: number, s = 1) => <Path d={`M${x - 6 * s},${y} Q${x - 3 * s},${y - 4 * s} ${x},${y} Q${x + 3 * s},${y - 4 * s} ${x + 6 * s},${y}`} stroke={S.navy} strokeWidth={1.2} fill="none" />;
function Defsx({ id }: { id: string }) {
  return (
    <Defs>
      <LinearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor={S.sky} />
        <Stop offset="1" stopColor={S.sky2} />
      </LinearGradient>
      <LinearGradient id={`${id}-sea`} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor={S.sea} />
        <Stop offset="1" stopColor={S.sea2} />
      </LinearGradient>
    </Defs>
  );
}

function Header({ width, height }: SceneProps) {
  const id = `oh${useUid()}`;
  return (
    <Svg width={width} height={height} viewBox="0 0 400 120" preserveAspectRatio="xMidYMid slice">
      <Defsx id={id} />
      <Rect width={400} height={120} fill={`url(#${id}-sky)`} />
      <Path d={hills(400, 82, 14, 1.5, 2)} fill={S.land} opacity={0.6} />
      <Rect x={0} y={84} width={400} height={36} fill={`url(#${id}-sea)`} />
      <Path d={waveLine(0, 400, 94, 3, 16)} stroke={S.foam} strokeWidth={1.2} fill="none" opacity={0.8} />
      <Path d={waveLine(0, 400, 106, 3, 12)} stroke={S.foam} strokeWidth={1} fill="none" opacity={0.6} />
      <Path d="M18,88 Q40,70 74,76 Q92,80 98,90 Z" fill={S.rock} />
      {lighthouse(54, 78, 0.95)}
      {gull(150, 30)}
      {gull(168, 40, 0.7)}
      {gull(300, 24, 0.9)}
      {/* A rope run along the bottom edge. */}
      <Path d="M260,116 L400,116" stroke={S.rope} strokeWidth={3} strokeDasharray="5 2" />
    </Svg>
  );
}
function Banner({ width, height }: SceneProps) {
  const id = `ob${useUid()}`;
  return (
    <Svg width={width} height={height} viewBox="0 0 400 160" preserveAspectRatio="xMidYMid slice">
      <Defsx id={id} />
      <Rect width={400} height={160} fill={`url(#${id}-sky)`} />
      <Circle cx={330} cy={40} r={20} fill="#FFF2C8" opacity={0.9} />
      <Path d={hills(400, 104, 22, 2, 0.4)} fill={S.land} opacity={0.65} />
      <Rect x={0} y={106} width={400} height={54} fill={`url(#${id}-sea)`} />
      {[114, 126, 140, 152].map((y, i) => (
        <Path key={y} d={waveLine(0, 400, y, 3, 14 + i * 2)} stroke={S.foam} strokeWidth={1} fill="none" opacity={0.7 - i * 0.1} />
      ))}
      <Path d="M300,112 Q330,90 372,96 Q392,100 400,112 Z" fill={S.rock} />
      {lighthouse(346, 98, 1.15)}
      <Path d="M0,160 L0,136 Q40,128 90,140 L120,160 Z" fill={S.sand} />
      {gull(120, 40)}
      {gull(142, 52, 0.8)}
      {gull(200, 30, 0.9)}
    </Svg>
  );
}

const ink = (c?: string) => c ?? S.sea2;
const Anchor = (p: MotifProps) => (
  <Svg width={p.size} height={p.size} viewBox="0 0 40 40">
    <Circle cx={20} cy={7} r={3.5} fill="none" stroke={ink(p.color)} strokeWidth={2} />
    <Path d="M20,10 L20,36 M12,16 L28,16 M6,26 Q8,36 20,36 Q32,36 34,26" stroke={ink(p.color)} strokeWidth={2.2} fill="none" strokeLinecap="round" />
  </Svg>
);
const Knot = (p: MotifProps) => (
  <Svg width={p.size} height={p.size * 0.4} viewBox="0 0 80 32">
    <Path d="M2,16 L24,16" stroke={S.rope} strokeWidth={4} strokeDasharray="4 2" />
    <Path d="M56,16 L78,16" stroke={S.rope} strokeWidth={4} strokeDasharray="4 2" />
    <Path d="M24,16 C30,2 44,2 40,16 C36,30 50,30 56,16 C50,2 36,2 40,16 C44,30 30,30 24,16 Z" fill="none" stroke={S.rope2} strokeWidth={3} />
  </Svg>
);
const Shell = (p: MotifProps) => (
  <Svg width={p.size} height={p.size} viewBox="0 0 40 40">
    <Path d="M20,36 L4,18 Q20,0 36,18 Z" fill={S.sand} stroke={S.rope2} strokeWidth={1.2} />
    {[-12, -6, 0, 6, 12].map((dx) => (
      <Path key={dx} d={`M20,36 L${20 + dx},${10 + Math.abs(dx) / 3}`} stroke={S.rope2} strokeWidth={1} />
    ))}
  </Svg>
);
const Wave = (p: MotifProps) => (
  <Svg width={p.size} height={p.size * 0.6} viewBox="0 0 50 30">
    <Path d="M2,26 Q10,4 26,8 Q40,12 34,22 Q30,16 22,20 Q16,24 18,28 Z" fill={ink(p.color)} />
    <Path d="M2,28 L48,28" stroke={ink(p.color)} strokeWidth={1.4} />
  </Svg>
);
const Compass = (p: MotifProps) => (
  <Svg width={p.size} height={p.size} viewBox="0 0 40 40">
    <Circle cx={20} cy={20} r={16} fill="none" stroke={ink(p.color)} strokeWidth={1.2} />
    <Path d={star(20, 20, 15, 3, 4)} fill={ink(p.color)} />
    <Path d={star(20, 20, 9, 2, 4, -45)} fill={S.rope} />
  </Svg>
);
const Lighthouse = (p: MotifProps) => (
  <Svg width={p.size} height={p.size} viewBox="0 0 40 40">
    {lighthouse(20, 38, 0.42)}
  </Svg>
);

export const coastal: ThemeArt = {
  Header,
  Banner,
  motifs: { anchor: Anchor, knot: Knot, shell: Shell, wave: Wave, compass: Compass, lighthouse: Lighthouse },
  mark: 'compass',
  dividers: [
    (p) => (
      <Svg width={p.width} height={14} viewBox={`0 0 ${p.width} 14`}>
        <Path d={waveLine(0, p.width, 8, 3, Math.max(4, Math.floor(p.width / 24)))} stroke={S.sea2} strokeWidth={1.4} fill="none" />
      </Svg>
    ),
    (p) => (
      <Svg width={p.width} height={14} viewBox={`0 0 ${p.width} 14`}>
        <Path d={`M0,7 L${p.width},7`} stroke={S.rope} strokeWidth={4} strokeDasharray="5 2" />
      </Svg>
    ),
  ],
  corners: [
    (p) => (
      <Svg width={p.size} height={p.size} viewBox="0 0 40 40">
        <Path d="M4,38 L4,4 L38,4" stroke={S.rope} strokeWidth={3.5} strokeDasharray="4 2" fill="none" />
      </Svg>
    ),
    (p) => (
      <Svg width={p.size} height={p.size} viewBox="0 0 40 40">
        <Path d={star(10, 10, 9, 2, 4)} fill={S.sea2} />
      </Svg>
    ),
  ],
  Empty: (p) => (
    <Svg width={p.size} height={p.size * 0.7} viewBox="0 0 100 70">
      <Path d={waveLine(0, 100, 60, 3, 6)} stroke={S.sea2} strokeWidth={1.4} fill="none" />
      {lighthouse(50, 58, 0.62)}
      {gull(76, 18)}
    </Svg>
  ),
  frames: [
    // Braided rope ring.
    (p) => (
      <Svg width={p.size} height={p.size} viewBox="0 0 100 100">
        <Circle cx={50} cy={50} r={46} fill="none" stroke={S.rope2} strokeWidth={5} />
        <Circle cx={50} cy={50} r={46} fill="none" stroke={S.rope} strokeWidth={4} strokeDasharray="5 3" />
      </Svg>
    ),
    // Wave ring with a compass star.
    (p) => (
      <Svg width={p.size} height={p.size} viewBox="0 0 100 100">
        <Circle cx={50} cy={50} r={46} fill="none" stroke={S.sea2} strokeWidth={2.2} />
        {ringPoints(50, 50, 46, 16).map((q, i) => (
          <Circle key={i} cx={q.x} cy={q.y} r={1.4} fill={S.sea} />
        ))}
        <Path d={star(50, 4, 6, 1.6, 4)} fill={S.navy} />
      </Svg>
    ),
  ],
};
