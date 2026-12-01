import { useId } from 'react';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { gothicArch, leaf, ringPoints, roseRings } from './shapes';
import type { Art, MotifProps, SceneProps, ThemeArt } from './types';

/**
 * Romantic Gothic: classical stone pillars and pointed arches with rose
 * branches. Light reads as pale stone with DARK ROSE accents; Dark is deep
 * burgundy roses against dark stone with candlelit antique gold.
 */
const scene = (dark: boolean) =>
  dark
    ? { top: '#1A0C12', bottom: '#3A1420', stone: '#4A3438', stone2: '#2E1E22', rose: '#8E2038', rose2: '#B23A52', leaf: '#3E5A38', gold: '#C9A15C', glass: '#F2B866', glass2: '#9A3A4E' }
    : { top: '#F4ECE6', bottom: '#E6D3CC', stone: '#D8C8C0', stone2: '#C2AEA6', rose: '#98515E', rose2: '#B8707C', leaf: '#6E8A62', gold: '#B49A75', glass: '#F6D7A6', glass2: '#C98A92' };
const useUid = () => useId().replace(/[^a-zA-Z0-9]/g, '');

function rose(cx: number, cy: number, r: number, s: ReturnType<typeof scene>) {
  return (
    <G>
      <Circle cx={cx} cy={cy} r={r} fill={s.rose} />
      {roseRings(cx, cy, r * 0.92).map((d, i) => (
        <Path key={i} d={d} fill="none" stroke={s.rose2} strokeWidth={Math.max(0.8, r * 0.12)} />
      ))}
    </G>
  );
}
function branch(x: number, y: number, dir: 1 | -1, s: ReturnType<typeof scene>, k = 1) {
  return (
    <G>
      <Path d={`M${x},${y} Q${x + dir * 30 * k},${y + 20 * k} ${x + dir * 52 * k},${y + 54 * k}`} stroke={s.leaf} strokeWidth={1.8} fill="none" />
      {[0.2, 0.45, 0.7].map((t, i) => (
        <Path key={i} d={leaf(x + dir * 52 * k * t, y + 54 * k * t * t + 4, 10 * k, dir === 1 ? 20 + i * 30 : 160 - i * 30)} fill={s.leaf} />
      ))}
      {rose(x + dir * 14 * k, y + 14 * k, 12 * k, s)}
      {rose(x + dir * 42 * k, y + 40 * k, 9 * k, s)}
      {rose(x + dir * 6 * k, y + 42 * k, 7 * k, s)}
    </G>
  );
}
function archWindow(x: number, base: number, w: number, h: number, s: ReturnType<typeof scene>, id: string) {
  return (
    <G>
      <Path d={gothicArch(x - 5, base, w + 10, h + 8)} fill={s.stone} />
      <Path d={gothicArch(x, base, w, h)} fill={`url(#${id}-glass)`} />
      <Path d={`M${x + w / 2},${base} L${x + w / 2},${base - h + w * 0.3} M${x},${base - h * 0.45} L${x + w},${base - h * 0.45}`} stroke={s.stone2} strokeWidth={2} />
      <Circle cx={x + w / 2} cy={base - h + w * 0.42} r={w * 0.16} fill="none" stroke={s.stone2} strokeWidth={1.6} />
    </G>
  );
}
function Defsx({ id, dark }: { id: string; dark: boolean }) {
  const s = scene(dark);
  return (
    <Defs>
      <LinearGradient id={`${id}-bg`} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor={s.top} />
        <Stop offset="1" stopColor={s.bottom} />
      </LinearGradient>
      <LinearGradient id={`${id}-glass`} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor={s.glass} />
        <Stop offset="1" stopColor={s.glass2} />
      </LinearGradient>
      <RadialGradient id={`${id}-candle`} cx="0.5" cy="0.5" r="0.5">
        <Stop offset="0" stopColor={s.gold} stopOpacity={0.6} />
        <Stop offset="1" stopColor={s.gold} stopOpacity={0} />
      </RadialGradient>
    </Defs>
  );
}
const pillar = (x: number, top: number, base: number, s: ReturnType<typeof scene>) => (
  <G>
    <Rect x={x} y={top} width={14} height={base - top} fill={s.stone} />
    <Rect x={x - 3} y={top} width={20} height={6} fill={s.stone2} />
    <Rect x={x - 3} y={base - 6} width={20} height={6} fill={s.stone2} />
    {[4, 8].map((d) => (
      <Path key={d} d={`M${x + d},${top + 6} L${x + d},${base - 6}`} stroke={s.stone2} strokeWidth={0.8} />
    ))}
  </G>
);
const candle = (x: number, y: number, s: ReturnType<typeof scene>, id: string) => (
  <G>
    <Circle cx={x} cy={y - 14} r={14} fill={`url(#${id}-candle)`} />
    <Rect x={x - 2.5} y={y - 10} width={5} height={14} fill="#F3E8D6" />
    <Ellipse cx={x} cy={y - 13} rx={2} ry={3.5} fill={s.gold} />
  </G>
);

function Header({ width, height, dark }: SceneProps) {
  const s = scene(dark);
  const id = `gh${useUid()}`;
  return (
    <Svg width={width} height={height} viewBox="0 0 400 120" preserveAspectRatio="xMidYMid slice">
      <Defsx id={id} dark={dark} />
      <Rect width={400} height={120} fill={`url(#${id}-bg)`} />
      {archWindow(330, 120, 44, 96, s, id)}
      {pillar(306, 14, 120, s)}
      {branch(0, 0, 1, s, 1.3)}
      {candle(92, 112, s, id)}
      <Path d="M120,112 L280,112" stroke={s.gold} strokeWidth={0.8} opacity={0.7} />
    </Svg>
  );
}
function Banner({ width, height, dark }: SceneProps) {
  const s = scene(dark);
  const id = `gb${useUid()}`;
  return (
    <Svg width={width} height={height} viewBox="0 0 400 160" preserveAspectRatio="xMidYMid slice">
      <Defsx id={id} dark={dark} />
      <Rect width={400} height={160} fill={`url(#${id}-bg)`} />
      {/* An arcade of pointed arches with roses climbing the pillars. */}
      {[0, 1, 2].map((i) => archWindow(20 + i * 130, 160, 70, 130, s, id))}
      {[0, 1, 2, 3].map((i) => pillar(-2 + i * 130, 20, 160, s))}
      {branch(130, 18, -1, s, 1.1)}
      {branch(262, 18, 1, s, 1.1)}
      {candle(196, 150, s, id)}
      {candle(208, 152, s, id)}
    </Svg>
  );
}

const g = (p: Art) => scene(p.dark);
const Rose = (p: MotifProps) => (
  <Svg width={p.size} height={p.size} viewBox="0 0 40 40">
    <Path d={leaf(8, 32, 12, -40)} fill={g(p).leaf} />
    <Path d={leaf(32, 32, 12, -140)} fill={g(p).leaf} />
    {rose(20, 19, 14, g(p))}
  </Svg>
);
const Arch = (p: MotifProps) => (
  <Svg width={p.size} height={p.size} viewBox="0 0 40 40">
    <Path d={gothicArch(8, 38, 24, 34)} fill="none" stroke={p.color ?? g(p).rose} strokeWidth={1.8} />
    <Path d="M20,38 L20,14 M8,24 L32,24" stroke={p.color ?? g(p).rose} strokeWidth={1.2} />
    <Circle cx={20} cy={13} r={3.5} fill="none" stroke={p.color ?? g(p).rose} strokeWidth={1.2} />
  </Svg>
);
const Filigree = (p: MotifProps) => (
  <Svg width={p.size} height={p.size * 0.4} viewBox="0 0 80 32">
    <Path d="M4,16 L30,16 M50,16 L76,16" stroke={p.color ?? g(p).rose} strokeWidth={1.2} />
    <Path d="M30,16 Q36,4 40,16 Q44,28 50,16 M30,16 Q36,28 40,16 Q44,4 50,16" fill="none" stroke={p.color ?? g(p).rose} strokeWidth={1.2} />
    <Circle cx={40} cy={16} r={2.4} fill={p.color ?? g(p).rose} />
  </Svg>
);
const Candle = (p: MotifProps) => (
  <Svg width={p.size} height={p.size} viewBox="0 0 40 40">
    <Rect x={16} y={14} width={8} height={22} fill="#F3E8D6" stroke={g(p).gold} strokeWidth={0.8} />
    <Ellipse cx={20} cy={9} rx={3.2} ry={5.5} fill={g(p).gold} />
    <Rect x={11} y={35} width={18} height={3} fill={g(p).gold} />
  </Svg>
);
const Thorn = (p: MotifProps) => (
  <Svg width={p.size} height={p.size * 0.5} viewBox="0 0 80 40">
    <Path d="M2,24 Q40,8 78,24" stroke={g(p).leaf} strokeWidth={1.6} fill="none" />
    {[16, 32, 48, 64].map((x, i) => (
      <Path key={x} d={`M${x},${19 - (i === 1 || i === 2 ? 3 : 0)} l3,-6 l2,6`} fill={g(p).leaf} />
    ))}
    <Path d={leaf(40, 15, 10, -80)} fill={g(p).leaf} />
  </Svg>
);

export const gothic: ThemeArt = {
  Header,
  Banner,
  motifs: { rose: Rose, arch: Arch, filigree: Filigree, candle: Candle, thorn: Thorn },
  mark: 'rose',
  dividers: [
    (p) => (
      <Svg width={p.width} height={20} viewBox={`0 0 ${p.width} 20`}>
        <Path d={`M0,10 L${p.width / 2 - 26},10 M${p.width / 2 + 26},10 L${p.width},10`} stroke={g(p).rose} strokeWidth={1} />
        <Path d={`M${p.width / 2 - 26},10 Q${p.width / 2 - 14},0 ${p.width / 2 - 6},10 M${p.width / 2 + 26},10 Q${p.width / 2 + 14},0 ${p.width / 2 + 6},10`} fill="none" stroke={g(p).rose} strokeWidth={1} />
        {rose(p.width / 2, 10, 7, g(p))}
      </Svg>
    ),
    (p) => (
      <Svg width={p.width} height={16} viewBox={`0 0 ${p.width} 16`}>
        <Path d={`M0,8 L${p.width},8`} stroke={g(p).gold} strokeWidth={0.8} />
        {Array.from({ length: Math.max(2, Math.floor(p.width / 60)) }, (_, i) => (
          <Path key={i} d={`M${30 + i * 60},8 l4,-5 l4,5 l-4,5 Z`} fill={g(p).rose} />
        ))}
      </Svg>
    ),
  ],
  corners: [
    (p) => (
      <Svg width={p.size} height={p.size} viewBox="0 0 40 40">
        <Path d="M2,38 L2,10 Q2,2 10,2 L38,2" fill="none" stroke={g(p).rose} strokeWidth={1.3} />
        {rose(10, 10, 6, g(p))}
      </Svg>
    ),
    (p) => (
      <Svg width={p.size} height={p.size} viewBox="0 0 40 40">
        <Path d="M2,30 Q2,2 30,2" fill="none" stroke={g(p).gold} strokeWidth={1.2} />
        <Path d={leaf(4, 18, 9, -80)} fill={g(p).leaf} />
        <Path d={leaf(18, 4, 9, -10)} fill={g(p).leaf} />
      </Svg>
    ),
  ],
  Empty: (p) => (
    <Svg width={p.size} height={p.size * 0.7} viewBox="0 0 100 70">
      <Path d={gothicArch(34, 66, 32, 60)} fill="none" stroke={g(p).stone2} strokeWidth={2} />
      <Path d="M30,66 Q40,52 50,58" stroke={g(p).leaf} strokeWidth={1.4} fill="none" />
      {rose(40, 54, 8, g(p))}
      {rose(56, 60, 6, g(p))}
    </Svg>
  ),
  frames: [
    // Rose-vine ring.
    (p) => (
      <Svg width={p.size} height={p.size} viewBox="0 0 100 100">
        <Circle cx={50} cy={50} r={46} fill="none" stroke={g(p).leaf} strokeWidth={2} />
        {ringPoints(50, 50, 46, 10).map((q, i) => (i % 3 === 0 ? <G key={i}>{rose(q.x, q.y, 5, g(p))}</G> : <Path key={i} d={leaf(q.x, q.y, 7, q.deg + 70)} fill={g(p).leaf} />))}
      </Svg>
    ),
    // Carved-stone ring with antique gold filigree.
    (p) => (
      <Svg width={p.size} height={p.size} viewBox="0 0 100 100">
        <Circle cx={50} cy={50} r={46} fill="none" stroke={g(p).stone} strokeWidth={5} />
        <Circle cx={50} cy={50} r={46} fill="none" stroke={g(p).gold} strokeWidth={1} />
        <Path d="M42,4 Q50,-4 58,4 Q50,12 42,4 Z" fill={g(p).gold} />
      </Svg>
    ),
  ],
};
