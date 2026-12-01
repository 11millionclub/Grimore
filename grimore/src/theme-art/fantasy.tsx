import { useId } from 'react';
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { crescent, ringPoints, star } from './shapes';
import type { Art, MotifProps, SceneProps, ThemeArt } from './types';

/**
 * Fantasy: enchanted in Light (parchment, lavender, soft gold), arcane in Dark
 * (deep plum and indigo, silver light). Castle and mountain silhouettes, a
 * crescent moon, star clusters and constellation arcs; the centre stays calm.
 */
const scene = (dark: boolean) =>
  dark
    ? { skyTop: '#120C22', skyBottom: '#3A2552', far: '#2C1F45', near: '#1D1430', castle: '#140D24', window: '#E8C77A', moon: '#D9DEEA', star: '#E6E9F2', glow: '#7E5FB0' }
    : { skyTop: '#E4D3F0', skyBottom: '#F8E9D4', far: '#C8B2DD', near: '#A68BC4', castle: '#6F5291', window: '#F6D58A', moon: '#FBF0C9', star: '#C5A66A', glow: '#FFFFFF' };

function castle(x: number, base: number, s: number, fill: string, win: string) {
  const t = (dx: number, w: number, h: number) => `M${x + dx * s},${base}L${x + dx * s},${base - h * s}L${x + (dx + w / 2) * s},${base - (h + w * 1.1) * s}L${x + (dx + w) * s},${base - h * s}L${x + (dx + w) * s},${base}Z`;
  return (
    <G>
      <Path d={`M${x},${base}L${x},${base - 22 * s}L${x + 60 * s},${base - 22 * s}L${x + 60 * s},${base}Z`} fill={fill} />
      <Path d={t(-4, 12, 34)} fill={fill} />
      <Path d={t(14, 10, 46)} fill={fill} />
      <Path d={t(30, 14, 60)} fill={fill} />
      <Path d={t(50, 10, 40)} fill={fill} />
      <Rect x={x + 35 * s} y={base - 44 * s} width={3 * s} height={5 * s} fill={win} />
      <Rect x={x + 18 * s} y={base - 34 * s} width={2.5 * s} height={4 * s} fill={win} />
      <Rect x={x + 53 * s} y={base - 30 * s} width={2.5 * s} height={4 * s} fill={win} />
    </G>
  );
}

const stars = (pts: [number, number, number][], color: string) => pts.map(([x, y, r], i) => <Path key={i} d={star(x, y, r, r * 0.3, 4)} fill={color} opacity={0.9} />);

function Sky({ dark, id }: { dark: boolean; id: string }) {
  const s = scene(dark);
  return (
    <Defs>
      <LinearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor={s.skyTop} />
        <Stop offset="1" stopColor={s.skyBottom} />
      </LinearGradient>
      <RadialGradient id={`${id}-glow`} cx="0.85" cy="0.3" r="0.35">
        <Stop offset="0" stopColor={s.glow} stopOpacity={0.45} />
        <Stop offset="1" stopColor={s.glow} stopOpacity={0} />
      </RadialGradient>
    </Defs>
  );
}

function Header({ width, height, dark }: SceneProps) {
  const s = scene(dark);
  const id = `fh${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <Svg width={width} height={height} viewBox="0 0 400 120" preserveAspectRatio="xMidYMid slice">
      <Sky dark={dark} id={id} />
      <Rect width={400} height={120} fill={`url(#${id}-sky)`} />
      <Rect width={400} height={120} fill={`url(#${id}-glow)`} />
      {stars([[120, 22, 3], [150, 40, 2], [250, 18, 2.5], [280, 34, 2], [300, 14, 1.6], [90, 12, 1.8]], s.star)}
      <Path d={crescent(346, 38, 17)} fill={s.moon} />
      <Path d="M0,98 L40,74 L70,90 L110,66 L150,92 L200,84 L250,94 L300,70 L340,88 L400,72 L400,120 L0,120 Z" fill={s.far} />
      <Path d="M0,110 L60,96 L130,108 L200,102 L270,110 L340,98 L400,106 L400,120 L0,120 Z" fill={s.near} />
      {castle(14, 104, 0.95, s.castle, s.window)}
      {castle(330, 108, 0.6, s.castle, s.window)}
    </Svg>
  );
}

function Banner({ width, height, dark }: SceneProps) {
  const s = scene(dark);
  const id = `fb${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <Svg width={width} height={height} viewBox="0 0 400 160" preserveAspectRatio="xMidYMid slice">
      <Sky dark={dark} id={id} />
      <Rect width={400} height={160} fill={`url(#${id}-sky)`} />
      <Rect width={400} height={160} fill={`url(#${id}-glow)`} />
      {stars([[60, 20, 2], [100, 44, 3], [140, 16, 2], [230, 26, 2.4], [270, 50, 1.8], [190, 12, 1.6], [30, 60, 1.6]], s.star)}
      {/* A constellation arc across the sky. */}
      <Path d="M60,20 L100,44 L140,16 L190,12 L230,26" fill="none" stroke={s.star} strokeWidth={0.6} opacity={0.6} />
      <Circle cx={336} cy={48} r={26} fill={s.moon} opacity={0.95} />
      <Circle cx={326} cy={42} r={5} fill={s.far} opacity={0.25} />
      <Path d="M0,128 L50,96 L90,118 L140,84 L190,120 L240,100 L290,122 L340,92 L400,118 L400,160 L0,160 Z" fill={s.far} />
      <Path d="M0,146 L80,130 L160,144 L240,134 L320,146 L400,134 L400,160 L0,160 Z" fill={s.near} />
      {castle(18, 140, 1.25, s.castle, s.window)}
      {castle(300, 146, 1.0, s.castle, s.window)}
    </Svg>
  );
}

const c1 = (p: Art, color?: string) => color ?? (p.dark ? '#AEB5C4' : p.c.accent);
const Starburst = (p: MotifProps) => (
  <Svg width={p.size} height={p.size} viewBox="0 0 40 40">
    <Path d={star(20, 20, 18, 4, 4)} fill={c1(p, p.color)} />
    <Path d={star(20, 20, 11, 2.5, 4, -45)} fill={c1(p, p.color)} opacity={0.7} />
  </Svg>
);
const Moon = (p: MotifProps) => (
  <Svg width={p.size} height={p.size} viewBox="0 0 40 40">
    <Path d={crescent(22, 20, 15)} fill={c1(p, p.color)} />
  </Svg>
);
const Cluster = (p: MotifProps) => (
  <Svg width={p.size} height={p.size} viewBox="0 0 40 40">
    <Path d={star(14, 20, 11, 2.6, 4)} fill={c1(p, p.color)} />
    <Path d={star(30, 10, 5, 1.3, 4)} fill={c1(p, p.color)} />
    <Path d={star(31, 29, 4, 1, 4)} fill={c1(p, p.color)} />
  </Svg>
);
const Constellation = (p: MotifProps) => (
  <Svg width={p.size} height={p.size * 0.5} viewBox="0 0 80 40">
    <Path d="M4,30 L22,14 L40,22 L58,8 L76,20" fill="none" stroke={c1(p, p.color)} strokeWidth={1} />
    {[[4, 30], [22, 14], [40, 22], [58, 8], [76, 20]].map(([x, y], i) => (
      <Circle key={i} cx={x} cy={y} r={2.4} fill={c1(p, p.color)} />
    ))}
  </Svg>
);
const Crystal = (p: MotifProps) => (
  <Svg width={p.size} height={p.size} viewBox="0 0 40 40">
    <Path d="M20,2 L30,14 L20,38 L10,14 Z" fill={c1(p, p.color)} opacity={0.85} />
    <Path d="M20,2 L24,14 L20,38 L16,14 Z" fill={p.dark ? '#FFFFFF' : '#FFFFFF'} opacity={0.35} />
  </Svg>
);
const ArcaneCircle = (p: MotifProps) => (
  <Svg width={p.size} height={p.size} viewBox="0 0 40 40">
    <Circle cx={20} cy={20} r={17} fill="none" stroke={c1(p, p.color)} strokeWidth={1.2} />
    <Circle cx={20} cy={20} r={12} fill="none" stroke={c1(p, p.color)} strokeWidth={0.7} strokeDasharray="2 3" />
    <Path d={star(20, 20, 9, 3.2, 4, -45)} fill={c1(p, p.color)} />
  </Svg>
);

export const fantasy: ThemeArt = {
  Header,
  Banner,
  motifs: { starburst: Starburst, moon: Moon, cluster: Cluster, constellation: Constellation, crystal: Crystal, arcane: ArcaneCircle },
  mark: 'starburst',
  dividers: [
    (p) => (
      <Svg width={p.width} height={18} viewBox={`0 0 ${p.width} 18`}>
        <Path d={`M0,9 L${p.width / 2 - 16},9 M${p.width / 2 + 16},9 L${p.width},9`} stroke={c1(p)} strokeWidth={1} opacity={0.7} />
        <Path d={star(p.width / 2, 9, 9, 2, 4)} fill={c1(p)} />
        <Path d={star(p.width / 2 - 24, 9, 3, 1, 4)} fill={c1(p)} />
        <Path d={star(p.width / 2 + 24, 9, 3, 1, 4)} fill={c1(p)} />
      </Svg>
    ),
    (p) => (
      <Svg width={p.width} height={18} viewBox={`0 0 ${p.width} 18`}>
        <Path d={`M0,9 L${p.width / 2 - 12},9 M${p.width / 2 + 12},9 L${p.width},9`} stroke={c1(p)} strokeWidth={0.8} strokeDasharray="1 4" />
        <Path d={crescent(p.width / 2 + 2, 9, 7)} fill={c1(p)} />
      </Svg>
    ),
  ],
  corners: [
    (p) => (
      <Svg width={p.size} height={p.size} viewBox="0 0 40 40">
        <Path d="M2,36 C2,16 16,2 36,2" fill="none" stroke={c1(p, p.color)} strokeWidth={1.2} />
        <Path d="M6,36 C6,20 20,6 36,6" fill="none" stroke={c1(p, p.color)} strokeWidth={0.6} />
        <Path d={star(9, 9, 6, 1.5, 4)} fill={c1(p, p.color)} />
      </Svg>
    ),
    (p) => (
      <Svg width={p.size} height={p.size} viewBox="0 0 40 40">
        <Path d="M2,30 L2,2 L30,2" fill="none" stroke={c1(p, p.color)} strokeWidth={1} />
        <Path d={crescent(10, 10, 5)} fill={c1(p, p.color)} />
      </Svg>
    ),
  ],
  Empty: (p) => (
    <Svg width={p.size} height={p.size * 0.7} viewBox="0 0 100 70">
      <Path d={crescent(60, 28, 18)} fill={c1(p)} opacity={0.9} />
      <Path d={star(28, 20, 7, 1.8, 4)} fill={c1(p)} />
      <Path d={star(40, 44, 4, 1, 4)} fill={c1(p)} />
      <Path d={star(82, 54, 3, 0.8, 4)} fill={c1(p)} />
      <Path d="M10,64 L90,64" stroke={c1(p)} strokeWidth={0.8} opacity={0.5} />
    </Svg>
  ),
  frames: [
    // Celestial ring: a fine circle set with small stars.
    (p) => (
      <Svg width={p.size} height={p.size} viewBox="0 0 100 100">
        <Circle cx={50} cy={50} r={46} fill="none" stroke={c1(p)} strokeWidth={2.2} />
        {ringPoints(50, 50, 46, 8).map((q, i) => (
          <Path key={i} d={star(q.x, q.y, i % 2 ? 3.2 : 5, 1.2, 4)} fill={c1(p)} />
        ))}
      </Svg>
    ),
    // Arcane filigree in the metallic tone (silver in Dark), a crescent at the top.
    (p) => (
      <Svg width={p.size} height={p.size} viewBox="0 0 100 100">
        <Circle cx={50} cy={50} r={47} fill="none" stroke={p.c.gold} strokeWidth={2} />
        <Circle cx={50} cy={50} r={43} fill="none" stroke={p.c.gold} strokeWidth={0.8} strokeDasharray="3 3" />
        <Path d={crescent(51, 5, 6)} fill={p.c.gold} />
      </Svg>
    ),
  ],
};
