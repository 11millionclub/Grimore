import { useId } from 'react';
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { gear, ringPoints } from './shapes';
import type { Art, MotifProps, SceneProps, ThemeArt } from './types';

/**
 * Steampunk (single theme): aged wood and riveted metal, brass and copper
 * gears, pipes and gauge faces at the edges, warm amber light. No holographic
 * turquoise, so it never reads as Sci-Fi.
 */
const S = { wood: '#3A2418', wood2: '#24160E', brass: '#C49A55', brass2: '#8E6A32', copper: '#B7793E', copper2: '#7E4A22', amber: '#F2B45A', face: '#EFE2C2', ink: '#2A1A10' };
const useUid = () => useId().replace(/[^a-zA-Z0-9]/g, '');

function cog(cx: number, cy: number, r: number, fill: string, edge: string, teeth = 12) {
  return (
    <G>
      <Path d={gear(cx, cy, r, teeth)} fill={fill} stroke={edge} strokeWidth={1} />
      <Circle cx={cx} cy={cy} r={r * 0.55} fill="none" stroke={edge} strokeWidth={r * 0.08} />
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <Path key={a} d={`M${cx},${cy} L${cx + r * 0.55 * Math.cos((a * Math.PI) / 180)},${cy + r * 0.55 * Math.sin((a * Math.PI) / 180)}`} stroke={edge} strokeWidth={r * 0.07} />
      ))}
      <Circle cx={cx} cy={cy} r={r * 0.16} fill={edge} />
    </G>
  );
}
function gauge(cx: number, cy: number, r: number) {
  return (
    <G>
      <Circle cx={cx} cy={cy} r={r + 3} fill={S.brass} />
      <Circle cx={cx} cy={cy} r={r} fill={S.face} />
      {ringPoints(cx, cy, r * 0.82, 12).map((q, i) => (
        <Circle key={i} cx={q.x} cy={q.y} r={i % 3 ? 0.9 : 1.6} fill={S.ink} />
      ))}
      <Path d={`M${cx},${cy} L${cx + r * 0.6},${cy - r * 0.35}`} stroke={S.ink} strokeWidth={1.6} />
      <Path d={`M${cx},${cy} L${cx - r * 0.1},${cy - r * 0.7}`} stroke={S.ink} strokeWidth={1.1} />
      <Circle cx={cx} cy={cy} r={1.8} fill={S.ink} />
    </G>
  );
}
const pipe = (d: string, w = 7) => (
  <G>
    <Path d={d} stroke={S.copper2} strokeWidth={w + 2} fill="none" strokeLinecap="round" />
    <Path d={d} stroke={S.copper} strokeWidth={w} fill="none" strokeLinecap="round" />
  </G>
);
const rivets = (x0: number, x1: number, y: number) =>
  Array.from({ length: Math.floor((x1 - x0) / 16) + 1 }, (_, i) => <Circle key={i} cx={x0 + i * 16} cy={y} r={1.6} fill={S.brass} />);
function Defsx({ id }: { id: string }) {
  return (
    <Defs>
      <LinearGradient id={`${id}-wood`} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor={S.wood} />
        <Stop offset="1" stopColor={S.wood2} />
      </LinearGradient>
      <RadialGradient id={`${id}-amber`} cx="0.5" cy="0.5" r="0.5">
        <Stop offset="0" stopColor={S.amber} stopOpacity={0.5} />
        <Stop offset="1" stopColor={S.amber} stopOpacity={0} />
      </RadialGradient>
    </Defs>
  );
}

function Header({ width, height }: SceneProps) {
  const id = `ph${useUid()}`;
  return (
    <Svg width={width} height={height} viewBox="0 0 400 120" preserveAspectRatio="xMidYMid slice">
      <Defsx id={id} />
      <Rect width={400} height={120} fill={`url(#${id}-wood)`} />
      <Circle cx={200} cy={60} r={90} fill={`url(#${id}-amber)`} />
      <Rect x={0} y={0} width={400} height={8} fill={S.brass2} />
      <Rect x={0} y={112} width={400} height={8} fill={S.brass2} />
      {rivets(8, 392, 4)}
      {rivets(8, 392, 116)}
      {cog(34, 70, 40, S.brass, S.brass2, 14)}
      {cog(86, 30, 20, S.copper, S.copper2, 10)}
      {pipe('M118,112 L118,84 Q118,74 128,74 L150,74')}
      {gauge(356, 58, 30)}
      {cog(304, 100, 16, S.copper, S.copper2, 9)}
    </Svg>
  );
}
function Banner({ width, height }: SceneProps) {
  const id = `pb${useUid()}`;
  return (
    <Svg width={width} height={height} viewBox="0 0 400 160" preserveAspectRatio="xMidYMid slice">
      <Defsx id={id} />
      <Rect width={400} height={160} fill={`url(#${id}-wood)`} />
      <Circle cx={200} cy={80} r={120} fill={`url(#${id}-amber)`} />
      {/* A workshop wall: big gears turning together, pipes and a clock. */}
      {cog(46, 104, 58, S.brass, S.brass2, 16)}
      {cog(118, 46, 30, S.copper, S.copper2, 11)}
      {cog(158, 120, 20, S.brass, S.brass2, 9)}
      {pipe('M0,22 L60,22 Q72,22 72,34 L72,60', 8)}
      {pipe('M260,160 L260,120 Q260,108 272,108 L300,108', 8)}
      {gauge(344, 64, 40)}
      {cog(380, 136, 24, S.copper, S.copper2, 10)}
      <Rect x={0} y={150} width={400} height={10} fill={S.brass2} />
      {rivets(8, 392, 155)}
    </Svg>
  );
}

const Gear = (p: MotifProps) => (
  <Svg width={p.size} height={p.size} viewBox="0 0 40 40">
    {cog(20, 20, 18, S.brass, S.brass2, 12)}
  </Svg>
);
const Gears = (p: MotifProps) => (
  <Svg width={p.size} height={p.size} viewBox="0 0 40 40">
    {cog(14, 22, 12, S.copper, S.copper2, 9)}
    {cog(29, 13, 9, S.brass, S.brass2, 8)}
    {cog(30, 32, 7, S.brass, S.brass2, 7)}
  </Svg>
);
const Elbow = (p: MotifProps) => (
  <Svg width={p.size} height={p.size} viewBox="0 0 40 40">
    {pipe('M6,36 L6,18 Q6,8 16,8 L36,8', 8)}
    <Rect x={2} y={30} width={8} height={4} fill={S.brass} />
    <Rect x={30} y={4} width={4} height={8} fill={S.brass} />
  </Svg>
);
const Plate = (p: MotifProps) => (
  <Svg width={p.size} height={p.size * 0.4} viewBox="0 0 80 32">
    <Rect x={2} y={6} width={76} height={20} rx={10} fill={S.copper} stroke={S.copper2} strokeWidth={1.4} />
    {[12, 40, 68].map((x) => (
      <Circle key={x} cx={x} cy={16} r={2.6} fill={S.brass} stroke={S.copper2} strokeWidth={0.8} />
    ))}
  </Svg>
);
const Gauge = (p: MotifProps) => (
  <Svg width={p.size} height={p.size} viewBox="0 0 40 40">
    {gauge(20, 20, 15)}
  </Svg>
);
const metal = (p: Art) => (p.dark ? S.brass : S.brass2);

export const steampunk: ThemeArt = {
  Header,
  Banner,
  motifs: { gear: Gear, gears: Gears, elbow: Elbow, plate: Plate, gauge: Gauge },
  mark: 'gear',
  dividers: [
    (p) => (
      <Svg width={p.width} height={18} viewBox={`0 0 ${p.width} 18`}>
        <Rect x={0} y={6} width={p.width} height={6} rx={3} fill={S.copper} />
        {Array.from({ length: Math.max(2, Math.floor(p.width / 40)) }, (_, i) => (
          <Circle key={i} cx={20 + i * 40} cy={9} r={2} fill={S.brass} />
        ))}
        {cog(p.width / 2, 9, 9, S.brass, S.brass2, 9)}
      </Svg>
    ),
    (p) => (
      <Svg width={p.width} height={10} viewBox={`0 0 ${p.width} 10`}>
        <Path d={`M0,5 L${p.width},5`} stroke={metal(p)} strokeWidth={1.6} />
        <Path d={`M0,8 L${p.width},8`} stroke={metal(p)} strokeWidth={0.6} />
      </Svg>
    ),
  ],
  corners: [
    (p) => (
      <Svg width={p.size} height={p.size} viewBox="0 0 40 40">
        <Path d="M3,38 L3,3 L38,3" stroke={metal(p)} strokeWidth={3} fill="none" />
        <Circle cx={3} cy={3} r={2.4} fill={S.brass} />
        <Circle cx={3} cy={20} r={1.6} fill={S.brass} />
        <Circle cx={20} cy={3} r={1.6} fill={S.brass} />
      </Svg>
    ),
    (p) => (
      <Svg width={p.size} height={p.size} viewBox="0 0 40 40">
        {cog(8, 8, 8, S.brass, S.brass2, 8)}
      </Svg>
    ),
  ],
  Empty: (p) => (
    <Svg width={p.size} height={p.size * 0.7} viewBox="0 0 100 70">
      {cog(38, 36, 22, S.brass, S.brass2, 14)}
      {cog(66, 22, 13, S.copper, S.copper2, 10)}
      {cog(70, 52, 10, S.brass, S.brass2, 9)}
    </Svg>
  ),
  frames: [
    // Brass cog ring.
    (p) => (
      <Svg width={p.size} height={p.size} viewBox="0 0 100 100">
        <Path d={gear(50, 50, 50, 28, 0.07)} fill="none" stroke={S.brass} strokeWidth={2} />
        <Circle cx={50} cy={50} r={44} fill="none" stroke={S.brass2} strokeWidth={1} />
      </Svg>
    ),
    // Riveted copper ring.
    (p) => (
      <Svg width={p.size} height={p.size} viewBox="0 0 100 100">
        <Circle cx={50} cy={50} r={46} fill="none" stroke={S.copper} strokeWidth={5} />
        {ringPoints(50, 50, 46, 12).map((q, i) => (
          <Circle key={i} cx={q.x} cy={q.y} r={1.6} fill={S.brass} />
        ))}
      </Svg>
    ),
  ],
};
