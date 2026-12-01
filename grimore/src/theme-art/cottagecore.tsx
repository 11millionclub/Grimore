import { useId } from 'react';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { hills, leaf, ringPoints } from './shapes';
import type { Art, MotifProps, SceneProps, ThemeArt } from './types';

/**
 * Cottagecore: a lived-in hobbit cottage reclaimed by plants. Large trailing
 * ivy and hanging leaves frame the edges, a warm lantern glows on one side and
 * a timbered cottage with a lit round window on the other. Leaves first,
 * flowers only as accents.
 */
const scene = (dark: boolean) =>
  dark
    ? { top: '#1E2418', bottom: '#3A2F1E', hill: '#2C3622', hill2: '#232B1B', leafA: '#5E7A3E', leafB: '#7E9A52', vine: '#4A3A22', wood: '#6E4A2A', roof: '#3E2C1A', glow: '#F3B65A', window: '#FFD27A', flower: '#E7A9A0' }
    : { top: '#EEE8D2', bottom: '#D8DFC2', hill: '#BFCB9F', hill2: '#A8B888', leafA: '#5F7D3A', leafB: '#86A55A', vine: '#6B4E2E', wood: '#8A5E36', roof: '#5E4026', glow: '#F6C46A', window: '#FFD98A', flower: '#E59A94' };

const useUid = () => useId().replace(/[^a-zA-Z0-9]/g, '');

/** A hanging ivy strand from (x, y) going down with leaves on alternate sides. */
function ivy(x: number, y: number, len: number, s: ReturnType<typeof scene>, sway = 6) {
  const pts = Array.from({ length: Math.floor(len / 9) }, (_, i) => ({ x: x + Math.sin(i * 0.7) * sway, y: y + i * 9 }));
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p.x},${p.y}`).join('');
  return (
    <G>
      <Path d={d} stroke={s.vine} strokeWidth={1.4} fill="none" />
      {pts.slice(1).map((p, i) => (
        <Path key={i} d={leaf(p.x, p.y, 9 + (i % 3) * 2, i % 2 ? 30 : 150)} fill={i % 3 ? s.leafA : s.leafB} />
      ))}
    </G>
  );
}

/** A spray of leaves growing from a corner point. */
function foliage(x: number, y: number, dir: 1 | -1, s: ReturnType<typeof scene>, scale = 1) {
  const angles = [10, 30, 50, 70, -10, 90, 110];
  return (
    <G>
      {angles.map((a, i) => (
        <Path key={i} d={leaf(x, y, (18 + (i % 3) * 6) * scale, dir === 1 ? a : 180 - a)} fill={i % 2 ? s.leafA : s.leafB} />
      ))}
    </G>
  );
}

function lantern(x: number, y: number, s: ReturnType<typeof scene>, id: string) {
  return (
    <G>
      <Path d={`M${x},0 L${x},${y - 12}`} stroke={s.vine} strokeWidth={1.2} />
      <Circle cx={x} cy={y} r={22} fill={`url(#${id}-glow)`} />
      <Path d={`M${x - 7},${y - 12} L${x + 7},${y - 12} L${x + 9},${y + 10} L${x - 9},${y + 10} Z`} fill={s.window} opacity={0.9} />
      <Path d={`M${x - 9},${y - 12} L${x + 9},${y - 12} L${x},${y - 18} Z`} fill={s.roof} />
      <Rect x={x - 10} y={y + 10} width={20} height={3} fill={s.roof} />
      <Path d={`M${x - 7},${y - 12} L${x - 9},${y + 10} M${x + 7},${y - 12} L${x + 9},${y + 10} M${x},${y - 12} L${x},${y + 10}`} stroke={s.roof} strokeWidth={1} />
    </G>
  );
}

function cottage(x: number, base: number, s: ReturnType<typeof scene>, k = 1) {
  return (
    <G>
      <Path d={`M${x},${base} L${x},${base - 26 * k} Q${x + 36 * k},${base - 64 * k} ${x + 72 * k},${base - 26 * k} L${x + 72 * k},${base} Z`} fill={s.wood} />
      <Path d={`M${x - 6 * k},${base - 24 * k} Q${x + 36 * k},${base - 74 * k} ${x + 78 * k},${base - 24 * k}`} stroke={s.roof} strokeWidth={6 * k} fill="none" />
      <Circle cx={x + 36 * k} cy={base - 22 * k} r={11 * k} fill={s.window} />
      <Path d={`M${x + 36 * k},${base - 33 * k} L${x + 36 * k},${base - 11 * k} M${x + 25 * k},${base - 22 * k} L${x + 47 * k},${base - 22 * k}`} stroke={s.roof} strokeWidth={1.5 * k} />
      <Rect x={x + 54 * k} y={base - 18 * k} width={10 * k} height={18 * k} rx={5 * k} fill={s.roof} />
    </G>
  );
}

function Defsx({ id, dark }: { id: string; dark: boolean }) {
  const s = scene(dark);
  return (
    <Defs>
      <LinearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor={s.top} />
        <Stop offset="1" stopColor={s.bottom} />
      </LinearGradient>
      <RadialGradient id={`${id}-glow`} cx="0.5" cy="0.5" r="0.5">
        <Stop offset="0" stopColor={s.glow} stopOpacity={0.7} />
        <Stop offset="1" stopColor={s.glow} stopOpacity={0} />
      </RadialGradient>
    </Defs>
  );
}

function Header({ width, height, dark }: SceneProps) {
  const s = scene(dark);
  const id = `ch${useUid()}`;
  return (
    <Svg width={width} height={height} viewBox="0 0 400 120" preserveAspectRatio="xMidYMid slice">
      <Defsx id={id} dark={dark} />
      <Rect width={400} height={120} fill={`url(#${id}-sky)`} />
      <Path d={hills(400, 118, 16, 2, 0.6)} fill={s.hill} opacity={0.7} />
      {/* Timber beam across the top with ivy trailing from it. */}
      <Rect x={0} y={0} width={400} height={9} fill={s.wood} />
      {ivy(30, 8, 80, s)}
      {ivy(64, 8, 46, s, 4)}
      {ivy(370, 8, 70, s)}
      {ivy(338, 8, 34, s, 3)}
      {foliage(0, 6, 1, s, 1.2)}
      {foliage(400, 6, -1, s, 1.2)}
      {lantern(100, 44, s, id)}
      {cottage(292, 118, s, 0.62)}
    </Svg>
  );
}

function Banner({ width, height, dark }: SceneProps) {
  const s = scene(dark);
  const id = `cb${useUid()}`;
  return (
    <Svg width={width} height={height} viewBox="0 0 400 160" preserveAspectRatio="xMidYMid slice">
      <Defsx id={id} dark={dark} />
      <Rect width={400} height={160} fill={`url(#${id}-sky)`} />
      <Path d={hills(400, 128, 26, 2.2, 0.2)} fill={s.hill} />
      <Path d={hills(400, 150, 18, 3, 1.4)} fill={s.hill2} />
      {cottage(268, 140, s, 1.15)}
      {/* Round trees and flowers on the hillside. */}
      <Ellipse cx={60} cy={116} rx={26} ry={22} fill={s.leafA} />
      <Ellipse cx={92} cy={122} rx={18} ry={16} fill={s.leafB} />
      <Rect x={58} y={128} width={4} height={14} fill={s.vine} />
      {[150, 172, 196, 220].map((x, i) => (
        <Circle key={x} cx={x} cy={146 - (i % 2) * 4} r={2.4} fill={s.flower} />
      ))}
      <Rect x={0} y={0} width={400} height={10} fill={s.wood} />
      {ivy(20, 9, 90, s)}
      {ivy(380, 9, 96, s)}
      {foliage(0, 8, 1, s, 1.4)}
      {foliage(400, 8, -1, s, 1.4)}
      {lantern(360, 70, s, id)}
    </Svg>
  );
}

const g = (p: Art) => scene(p.dark);
const Ivy = (p: MotifProps) => (
  <Svg width={p.size} height={p.size * 0.5} viewBox="0 0 80 40">
    <Path d="M2,20 Q20,8 40,20 T78,20" stroke={g(p).vine} strokeWidth={1.6} fill="none" />
    {[[14, 14, -60], [26, 18, 60], [40, 20, -50], [52, 22, 50], [66, 17, -60]].map(([x, y, a], i) => (
      <Path key={i} d={leaf(x, y, 12, a)} fill={i % 2 ? g(p).leafA : g(p).leafB} />
    ))}
  </Svg>
);
const Leaf = (p: MotifProps) => (
  <Svg width={p.size} height={p.size} viewBox="0 0 40 40">
    <Path d={leaf(6, 34, 36, -45, 0.45)} fill={p.color ?? g(p).leafA} />
    <Path d="M6,34 L30,10" stroke={g(p).vine} strokeWidth={1} />
  </Svg>
);
const Mushroom = (p: MotifProps) => (
  <Svg width={p.size} height={p.size} viewBox="0 0 40 40">
    <Path d="M16,22 L15,36 L25,36 L24,22 Z" fill="#F2E6CF" />
    <Path d="M4,22 Q20,0 36,22 Z" fill="#C0453A" />
    {[[14, 14], [24, 11], [29, 18], [10, 19]].map(([x, y], i) => (
      <Circle key={i} cx={x} cy={y} r={2} fill="#F7EFE0" />
    ))}
  </Svg>
);
const Sprig = (p: MotifProps) => (
  <Svg width={p.size} height={p.size} viewBox="0 0 40 40">
    <Path d="M20,38 Q18,24 22,10" stroke={g(p).vine} strokeWidth={1.4} fill="none" />
    <Path d={leaf(20, 30, 10, 200)} fill={g(p).leafA} />
    <Path d={leaf(20, 24, 10, -20)} fill={g(p).leafB} />
    {[[22, 8], [14, 14], [28, 16]].map(([x, y], i) => (
      <G key={i}>
        {[0, 72, 144, 216, 288].map((a) => (
          <Circle key={a} cx={x + 3 * Math.cos((a * Math.PI) / 180)} cy={y + 3 * Math.sin((a * Math.PI) / 180)} r={2} fill={g(p).flower} />
        ))}
        <Circle cx={x} cy={y} r={1.3} fill="#F2C46A" />
      </G>
    ))}
  </Svg>
);
const Lantern = (p: MotifProps) => {
  const s = g(p);
  return (
    <Svg width={p.size} height={p.size} viewBox="0 0 40 40">
      <Path d="M14,12 L26,12 L28,32 L12,32 Z" fill={s.window} />
      <Path d="M12,12 L28,12 L20,5 Z" fill={s.roof} />
      <Rect x={11} y={32} width={18} height={4} fill={s.roof} />
      <Path d="M14,12 L12,32 M26,12 L28,32 M20,12 L20,32" stroke={s.roof} strokeWidth={1.2} />
    </Svg>
  );
};

export const cottagecore: ThemeArt = {
  Header,
  Banner,
  motifs: { ivy: Ivy, leaf: Leaf, mushroom: Mushroom, sprig: Sprig, lantern: Lantern },
  mark: 'leaf',
  dividers: [
    (p) => (
      <Svg width={p.width} height={20} viewBox={`0 0 ${p.width} 20`}>
        <Path d={`M0,10 Q${p.width / 4},2 ${p.width / 2},10 T${p.width},10`} stroke={g(p).vine} strokeWidth={1.3} fill="none" />
        {Array.from({ length: Math.max(3, Math.floor(p.width / 36)) }, (_, i) => {
          const x = 18 + i * 36;
          return <Path key={i} d={leaf(x, 9, 10, i % 2 ? -50 : 50)} fill={i % 2 ? g(p).leafA : g(p).leafB} />;
        })}
      </Svg>
    ),
    (p) => (
      <Svg width={p.width} height={14} viewBox={`0 0 ${p.width} 14`}>
        <Rect x={0} y={5} width={p.width} height={4} rx={2} fill={g(p).wood} />
        <Path d={leaf(p.width / 2 - 2, 7, 12, 200)} fill={g(p).leafA} />
        <Path d={leaf(p.width / 2 + 2, 7, 12, -20)} fill={g(p).leafB} />
      </Svg>
    ),
  ],
  corners: [
    (p) => (
      <Svg width={p.size} height={p.size} viewBox="0 0 40 40">
        <Path d="M2,38 Q4,4 38,2" stroke={g(p).vine} strokeWidth={1.4} fill="none" />
        <Path d={leaf(4, 26, 12, -20)} fill={g(p).leafA} />
        <Path d={leaf(10, 12, 12, -60)} fill={g(p).leafB} />
        <Path d={leaf(24, 4, 12, -10)} fill={g(p).leafA} />
      </Svg>
    ),
    (p) => (
      <Svg width={p.size} height={p.size} viewBox="0 0 40 40">
        <Path d={leaf(2, 2, 22, 45)} fill={g(p).leafA} />
        <Path d={leaf(2, 2, 16, 20)} fill={g(p).leafB} />
        <Path d={leaf(2, 2, 16, 70)} fill={g(p).leafB} />
      </Svg>
    ),
  ],
  Empty: (p) => (
    <Svg width={p.size} height={p.size * 0.7} viewBox="0 0 100 70">
      <Path d="M10,66 L90,66" stroke={g(p).vine} strokeWidth={1.2} />
      <G transform="translate(30,26)">
        <Path d="M16,22 L15,40 L25,40 L24,22 Z" fill="#F2E6CF" />
        <Path d="M2,22 Q20,-2 38,22 Z" fill="#C0453A" />
        <Circle cx={14} cy={13} r={2.2} fill="#F7EFE0" />
        <Circle cx={25} cy={10} r={2.2} fill="#F7EFE0" />
      </G>
      <Path d={leaf(20, 66, 20, -70)} fill={g(p).leafA} />
      <Path d={leaf(76, 66, 22, -110)} fill={g(p).leafB} />
      <Path d={leaf(82, 66, 16, -60)} fill={g(p).leafA} />
    </Svg>
  ),
  frames: [
    // Ivy-wrapped ring.
    (p) => (
      <Svg width={p.size} height={p.size} viewBox="0 0 100 100">
        <Circle cx={50} cy={50} r={46} fill="none" stroke={g(p).vine} strokeWidth={2.2} />
        {ringPoints(50, 50, 46, 12).map((q, i) => (
          <Path key={i} d={leaf(q.x, q.y, 9, q.deg + (i % 2 ? 60 : -60))} fill={i % 2 ? g(p).leafA : g(p).leafB} />
        ))}
      </Svg>
    ),
    // Rustic wood ring with a small sprig.
    (p) => (
      <Svg width={p.size} height={p.size} viewBox="0 0 100 100">
        <Circle cx={50} cy={50} r={46} fill="none" stroke={g(p).wood} strokeWidth={4} />
        <Circle cx={50} cy={50} r={46} fill="none" stroke={g(p).roof} strokeWidth={0.8} strokeDasharray="6 4" />
        <Path d={leaf(44, 6, 12, 200)} fill={g(p).leafA} />
        <Path d={leaf(56, 6, 12, -20)} fill={g(p).leafB} />
      </Svg>
    ),
  ],
};
