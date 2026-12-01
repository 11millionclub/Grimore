import { useId } from 'react';
import Svg, { Defs, G, LinearGradient, Path, Polygon, Rect, Stop } from 'react-native-svg';

import { leaf, ringPoints, ruinedSkyline } from './shapes';
import type { MotifProps, SceneProps, ThemeArt } from './types';

/**
 * Dystopian (single theme, the lighter direction): a warm dusk over an empty
 * industrial skyline, broken concrete and a fractured window, ivy reclaiming
 * the ruins, muted stone and olive with restrained rust. No gears or brass.
 */
const S = { sky: '#E8B98A', sky2: '#9A8F86', haze: '#C9A386', far: '#6E6660', near: '#4A4642', concrete: '#7A766E', concrete2: '#5E5A54', ivy: '#5E7A3E', ivy2: '#7E9A52', rust: '#A66B42', glass: '#C8D4D2', warn: '#C9A43A', crack: '#2E2C2A' };
const useUid = () => useId().replace(/[^a-zA-Z0-9]/g, '');

function ivyDrape(x: number, y: number, len: number) {
  const pts = Array.from({ length: Math.floor(len / 8) }, (_, i) => ({ x: x + Math.sin(i * 0.8) * 4, y: y + i * 8 }));
  return (
    <G>
      <Path d={pts.map((p, i) => `${i ? 'L' : 'M'}${p.x},${p.y}`).join('')} stroke={S.ivy} strokeWidth={1.2} fill="none" />
      {pts.slice(1).map((p, i) => (
        <Path key={i} d={leaf(p.x, p.y, 8, i % 2 ? 30 : 150)} fill={i % 3 ? S.ivy : S.ivy2} />
      ))}
    </G>
  );
}
function brokenWall(x: number, w: number, h: number, base: number) {
  return (
    <G>
      <Path d={`M${x},${base} L${x},${base - h} L${x + w * 0.4},${base - h + 10} L${x + w * 0.7},${base - h - 6} L${x + w},${base - h + 14} L${x + w},${base} Z`} fill={S.concrete} />
      {/* A fractured window. */}
      <Rect x={x + w * 0.25} y={base - h * 0.62} width={w * 0.5} height={h * 0.34} fill={S.glass} />
      <Path d={`M${x + w * 0.25},${base - h * 0.62} L${x + w * 0.5},${base - h * 0.45} L${x + w * 0.42},${base - h * 0.28} M${x + w * 0.5},${base - h * 0.45} L${x + w * 0.75},${base - h * 0.5}`} stroke={S.crack} strokeWidth={1} fill="none" />
      <Path d={`M${x + w * 0.5},${base - h * 0.62} L${x + w * 0.5},${base - h * 0.28} M${x + w * 0.25},${base - h * 0.45} L${x + w * 0.75},${base - h * 0.45}`} stroke={S.concrete2} strokeWidth={2} />
      <Path d={`M${x + 4},${base - h * 0.2} L${x + 12},${base - h * 0.3} L${x + 9},${base - h * 0.4}`} stroke={S.crack} strokeWidth={0.8} fill="none" />
      <Path d={`M${x + w - 6},${base} L${x + w - 6},${base - h * 0.2}`} stroke={S.rust} strokeWidth={2} />
    </G>
  );
}
function Defsx({ id }: { id: string }) {
  return (
    <Defs>
      <LinearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor={S.sky2} />
        <Stop offset="0.65" stopColor={S.sky} />
        <Stop offset="1" stopColor={S.haze} />
      </LinearGradient>
    </Defs>
  );
}

function Header({ width, height }: SceneProps) {
  const id = `dh${useUid()}`;
  return (
    <Svg width={width} height={height} viewBox="0 0 400 120" preserveAspectRatio="xMidYMid slice">
      <Defsx id={id} />
      <Rect width={400} height={120} fill={`url(#${id}-sky)`} />
      <Path d={ruinedSkyline(110, 300, 112, 34, 3)} fill={S.far} opacity={0.55} />
      <Path d={ruinedSkyline(0, 130, 120, 70, 11)} fill={S.near} />
      <Path d={ruinedSkyline(290, 400, 120, 66, 23)} fill={S.near} />
      {brokenWall(330, 54, 92, 120)}
      {ivyDrape(16, 0, 80)}
      {ivyDrape(44, 0, 50)}
      {ivyDrape(372, 20, 70)}
    </Svg>
  );
}
function Banner({ width, height }: SceneProps) {
  const id = `db${useUid()}`;
  return (
    <Svg width={width} height={height} viewBox="0 0 400 160" preserveAspectRatio="xMidYMid slice">
      <Defsx id={id} />
      <Rect width={400} height={160} fill={`url(#${id}-sky)`} />
      <Path d={ruinedSkyline(60, 340, 146, 52, 5)} fill={S.far} opacity={0.6} />
      <Path d={ruinedSkyline(0, 120, 160, 96, 17)} fill={S.near} />
      <Path d={ruinedSkyline(290, 400, 160, 100, 29)} fill={S.near} />
      {brokenWall(20, 80, 120, 160)}
      {ivyDrape(30, 40, 90)}
      {ivyDrape(84, 46, 60)}
      {ivyDrape(330, 0, 110)}
      {/* Rubble and a faded warning stripe. */}
      <Path d="M120,160 L134,148 L150,154 L166,146 L180,160 Z" fill={S.concrete2} />
      <G opacity={0.6}>
        {[0, 1, 2, 3].map((i) => (
          <Path key={i} d={`M${232 + i * 10},160 L${240 + i * 10},150 L${246 + i * 10},150 L${238 + i * 10},160 Z`} fill={i % 2 ? S.crack : S.warn} />
        ))}
      </G>
    </Svg>
  );
}

const Crack = (p: MotifProps) => (
  <Svg width={p.size} height={p.size} viewBox="0 0 40 40">
    <Path d="M4,36 L14,24 L12,18 L22,12 L26,4 M14,24 L22,26 L30,22 M22,12 L32,14" stroke={p.color ?? S.crack} strokeWidth={1.6} fill="none" strokeLinejoin="round" />
  </Svg>
);
const Ivy = (p: MotifProps) => (
  <Svg width={p.size} height={p.size * 0.6} viewBox="0 0 60 36">
    <Path d="M2,30 Q20,10 58,14" stroke={S.ivy} strokeWidth={1.4} fill="none" />
    {[[12, 22, -70], [22, 16, 60], [32, 14, -60], [44, 13, 50], [54, 14, -40]].map(([x, y, a], i) => (
      <Path key={i} d={leaf(x, y, 10, a)} fill={i % 2 ? S.ivy : S.ivy2} />
    ))}
  </Svg>
);
const Skyline = (p: MotifProps) => (
  <Svg width={p.size} height={p.size * 0.5} viewBox="0 0 80 40">
    <Path d={ruinedSkyline(2, 78, 40, 34, 13)} fill={p.color ?? S.near} />
  </Svg>
);
const Shard = (p: MotifProps) => (
  <Svg width={p.size} height={p.size} viewBox="0 0 40 40">
    <Polygon points="6,34 14,4 22,16 34,10 26,36" fill={S.glass} stroke={S.concrete2} strokeWidth={1.2} />
    <Path d="M14,4 L18,30 M22,16 L26,36" stroke={S.concrete2} strokeWidth={0.8} />
  </Svg>
);
const Rebar = (p: MotifProps) => (
  <Svg width={p.size} height={p.size} viewBox="0 0 40 40">
    <Polygon points="4,36 6,20 16,16 24,22 34,18 36,36" fill={S.concrete} />
    <Path d="M12,18 L8,2 M20,18 Q22,8 30,4 M28,20 L36,8" stroke={S.rust} strokeWidth={2} fill="none" strokeLinecap="round" />
  </Svg>
);
const Stripe = (p: MotifProps) => (
  <Svg width={p.size} height={p.size * 0.3} viewBox="0 0 80 24">
    {Array.from({ length: 8 }, (_, i) => (
      <Path key={i} d={`M${i * 10},24 L${i * 10 + 10},0 L${i * 10 + 16},0 L${i * 10 + 6},24 Z`} fill={i % 2 ? S.crack : S.warn} opacity={0.75} />
    ))}
  </Svg>
);

export const dystopian: ThemeArt = {
  Header,
  Banner,
  motifs: { crack: Crack, ivy: Ivy, skyline: Skyline, shard: Shard, rebar: Rebar, stripe: Stripe },
  mark: 'ivy',
  dividers: [
    (p) => (
      <Svg width={p.width} height={16} viewBox={`0 0 ${p.width} 16`}>
        <Path d={`M0,8 L${p.width * 0.3},8 L${p.width * 0.33},4 L${p.width * 0.37},11 L${p.width * 0.4},8 L${p.width},8`} stroke={S.concrete} strokeWidth={1.6} fill="none" />
        <Path d={leaf(p.width * 0.36, 7, 9, -60)} fill={S.ivy} />
      </Svg>
    ),
    (p) => (
      <Svg width={p.width} height={8} viewBox={`0 0 ${p.width} 8`}>
        {Array.from({ length: Math.ceil(p.width / 12) }, (_, i) => (
          <Path key={i} d={`M${i * 12},8 L${i * 12 + 6},0 L${i * 12 + 10},0 L${i * 12 + 4},8 Z`} fill={i % 2 ? S.crack : S.warn} opacity={0.5} />
        ))}
      </Svg>
    ),
  ],
  corners: [
    (p) => (
      <Svg width={p.size} height={p.size} viewBox="0 0 40 40">
        <Path d="M2,38 L2,14 L8,10 L6,2 L38,2" stroke={S.concrete} strokeWidth={2} fill="none" />
        <Path d={leaf(6, 18, 10, -60)} fill={S.ivy} />
        <Path d={leaf(16, 6, 10, -20)} fill={S.ivy2} />
      </Svg>
    ),
    (p) => (
      <Svg width={p.size} height={p.size} viewBox="0 0 40 40">
        <Path d="M2,22 L10,14 L8,8 L16,2" stroke={S.crack} strokeWidth={1.4} fill="none" />
      </Svg>
    ),
  ],
  Empty: (p) => (
    <Svg width={p.size} height={p.size * 0.7} viewBox="0 0 100 70">
      <Path d={ruinedSkyline(6, 94, 66, 40, 41)} fill={S.near} opacity={0.8} />
      {ivyDrape(30, 26, 36)}
      <Path d={leaf(70, 40, 12, -60)} fill={S.ivy2} />
    </Svg>
  ),
  frames: [
    // Cracked-concrete ring.
    (p) => (
      <Svg width={p.size} height={p.size} viewBox="0 0 100 100">
        <Circle50 />
        <Path d="M14,30 L20,34 L18,40 M80,74 L86,70 L84,62 M60,4 L58,10 L64,14" stroke={S.crack} strokeWidth={1.2} fill="none" />
      </Svg>
    ),
    // Rusted ring overgrown with ivy.
    (p) => (
      <Svg width={p.size} height={p.size} viewBox="0 0 100 100">
        <Path d="M50,4 A46,46 0 1,1 49.9,4" fill="none" stroke={S.rust} strokeWidth={4} />
        {ringPoints(50, 50, 46, 9, 120).slice(0, 5).map((q, i) => (
          <Path key={i} d={leaf(q.x, q.y, 9, q.deg + 70)} fill={i % 2 ? S.ivy : S.ivy2} />
        ))}
      </Svg>
    ),
  ],
};

function Circle50() {
  return <Path d="M50,4 A46,46 0 1,1 49.9,4" fill="none" stroke={S.concrete} strokeWidth={5} strokeDasharray="30 3 12 2" />;
}
