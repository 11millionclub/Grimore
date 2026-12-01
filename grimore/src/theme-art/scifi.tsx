import { useId } from 'react';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Polygon, RadialGradient, Rect, Stop } from 'react-native-svg';

import { ringPoints, star } from './shapes';
import type { Art, MotifProps, SceneProps, ThemeArt } from './types';

/**
 * Sci-Fi: minimal and luminous. A ringed planet, orbital arcs, thin circuit
 * traces and HUD brackets in turquoise. Light and Dark share the accent; only
 * the background and contrast change.
 */
const scene = (dark: boolean) =>
  dark
    ? { top: '#081218', bottom: '#12303A', line: '#20C5D0', faint: '#1E4A55', planet: '#2E5E78', planet2: '#163648', ring: '#7FE6EE', star: '#D8F7F8', glass: '#20C5D0' }
    : { top: '#F2FAFA', bottom: '#D6ECEC', line: '#0F8C97', faint: '#A9D3D4', planet: '#8FC3D6', planet2: '#5C9AB3', ring: '#18A9B5', star: '#0F8C97', glass: '#18A9B5' };
const useUid = () => useId().replace(/[^a-zA-Z0-9]/g, '');

function planet(cx: number, cy: number, r: number, s: ReturnType<typeof scene>, id: string) {
  return (
    <G>
      <Circle cx={cx} cy={cy} r={r} fill={`url(#${id}-planet)`} />
      <Path d={`M${cx - r * 0.9},${cy - r * 0.2} Q${cx},${cy - r * 0.45} ${cx + r * 0.9},${cy - r * 0.1}`} stroke={s.planet2} strokeWidth={r * 0.12} fill="none" opacity={0.6} />
      <Ellipse cx={cx} cy={cy} rx={r * 1.75} ry={r * 0.42} fill="none" stroke={s.ring} strokeWidth={2} transform={`rotate(-14 ${cx} ${cy})`} />
      <Ellipse cx={cx} cy={cy} rx={r * 2.05} ry={r * 0.5} fill="none" stroke={s.ring} strokeWidth={0.7} opacity={0.6} transform={`rotate(-14 ${cx} ${cy})`} />
    </G>
  );
}
const hud = (x: number, y: number, w: number, h: number, color: string, flip = false) => {
  const d = flip ? `M${x + w},${y + 10} L${x + w},${y} L${x + w - 18},${y} M${x + w},${y + h - 10} L${x + w},${y + h} L${x + w - 18},${y + h}` : `M${x},${y + 10} L${x},${y} L${x + 18},${y} M${x},${y + h - 10} L${x},${y + h} L${x + 18},${y + h}`;
  return <Path d={d} stroke={color} strokeWidth={1.4} fill="none" />;
};
function Defsx({ id, dark }: { id: string; dark: boolean }) {
  const s = scene(dark);
  return (
    <Defs>
      <LinearGradient id={`${id}-bg`} x1="0" y1="0" x2="1" y2="1">
        <Stop offset="0" stopColor={s.top} />
        <Stop offset="1" stopColor={s.bottom} />
      </LinearGradient>
      <RadialGradient id={`${id}-planet`} cx="0.35" cy="0.3" r="0.8">
        <Stop offset="0" stopColor={s.planet} />
        <Stop offset="1" stopColor={s.planet2} />
      </RadialGradient>
    </Defs>
  );
}
const grid = (w: number, h: number, color: string) => (
  <G stroke={color} strokeWidth={0.4} opacity={0.5}>
    {Array.from({ length: Math.floor(w / 25) + 1 }, (_, i) => (
      <Path key={`v${i}`} d={`M${i * 25},0 L${i * 25},${h}`} />
    ))}
    {Array.from({ length: Math.floor(h / 25) + 1 }, (_, i) => (
      <Path key={`h${i}`} d={`M0,${i * 25} L${w},${i * 25}`} />
    ))}
  </G>
);

function Header({ width, height, dark }: SceneProps) {
  const s = scene(dark);
  const id = `sh${useUid()}`;
  return (
    <Svg width={width} height={height} viewBox="0 0 400 120" preserveAspectRatio="xMidYMid slice">
      <Defsx id={id} dark={dark} />
      <Rect width={400} height={120} fill={`url(#${id}-bg)`} />
      {grid(400, 120, s.faint)}
      {planet(58, 62, 26, s, id)}
      <Path d="M230,104 C300,96 350,70 392,30" stroke={s.line} strokeWidth={1} fill="none" />
      <Path d="M250,112 C320,104 368,80 400,50" stroke={s.line} strokeWidth={0.6} fill="none" opacity={0.6} />
      {hud(316, 14, 70, 40, s.line, true)}
      {[[150, 20], [180, 96], [270, 24], [300, 60], [120, 100]].map(([x, y], i) => (
        <Path key={i} d={star(x, y, 3, 0.6, 4)} fill={s.star} />
      ))}
    </Svg>
  );
}
function Banner({ width, height, dark }: SceneProps) {
  const s = scene(dark);
  const id = `sb${useUid()}`;
  return (
    <Svg width={width} height={height} viewBox="0 0 400 160" preserveAspectRatio="xMidYMid slice">
      <Defsx id={id} dark={dark} />
      <Rect width={400} height={160} fill={`url(#${id}-bg)`} />
      {grid(400, 160, s.faint)}
      {planet(320, 56, 32, s, id)}
      <Circle cx={92} cy={40} r={8} fill={s.planet} opacity={0.8} />
      {/* A glass horizon and a far city of light. */}
      <Path d="M0,128 L400,118 L400,160 L0,160 Z" fill={s.glass} opacity={0.15} />
      <Path d="M0,128 L400,118" stroke={s.line} strokeWidth={1.2} />
      {[20, 46, 70, 104, 150, 170, 210, 250].map((x, i) => (
        <Rect key={x} x={x} y={128 - 10 - (i % 3) * 8} width={10} height={10 + (i % 3) * 8} fill={s.line} opacity={0.35} />
      ))}
      {hud(12, 12, 80, 50, s.line)}
      {[[140, 22], [200, 40], [240, 14], [180, 80]].map(([x, y], i) => (
        <Path key={i} d={star(x, y, 3, 0.6, 4)} fill={s.star} />
      ))}
    </Svg>
  );
}

const col = (p: Art, c?: string) => c ?? scene(p.dark).line;
const Trace = (p: MotifProps) => (
  <Svg width={p.size} height={p.size * 0.5} viewBox="0 0 80 40">
    <Path d="M2,30 L30,30 L42,14 L78,14" stroke={col(p, p.color)} strokeWidth={1.6} fill="none" />
    <Path d="M2,36 L32,36 L44,20 L78,20" stroke={col(p, p.color)} strokeWidth={1} fill="none" opacity={0.6} />
  </Svg>
);
const Nodes = (p: MotifProps) => (
  <Svg width={p.size} height={p.size} viewBox="0 0 40 40">
    {[[12, 12], [28, 12], [20, 26]].map(([x, y], i) => (
      <Polygon key={i} points={`${x},${y - 7} ${x + 6},${y - 3.5} ${x + 6},${y + 3.5} ${x},${y + 7} ${x - 6},${y + 3.5} ${x - 6},${y - 3.5}`} fill="none" stroke={col(p, p.color)} strokeWidth={1.4} />
    ))}
  </Svg>
);
const Circuit = (p: MotifProps) => (
  <Svg width={p.size} height={p.size * 0.5} viewBox="0 0 80 40">
    <Path d="M8,10 L40,10 L50,20 L72,20 M8,30 L44,30 L54,20" stroke={col(p, p.color)} strokeWidth={1.3} fill="none" />
    {[[8, 10], [8, 30], [72, 20]].map(([x, y], i) => (
      <Circle key={i} cx={x} cy={y} r={3} fill="none" stroke={col(p, p.color)} strokeWidth={1.3} />
    ))}
  </Svg>
);
const Orbit = (p: MotifProps) => (
  <Svg width={p.size} height={p.size} viewBox="0 0 40 40">
    <Circle cx={20} cy={20} r={6} fill={col(p, p.color)} />
    <Ellipse cx={20} cy={20} rx={17} ry={6} fill="none" stroke={col(p, p.color)} strokeWidth={1.2} transform="rotate(-20 20 20)" />
  </Svg>
);
const Bracket = (p: MotifProps) => (
  <Svg width={p.size} height={p.size} viewBox="0 0 40 40">
    <Path d="M14,4 L4,4 L4,14 M26,4 L36,4 L36,14 M4,26 L4,36 L14,36 M36,26 L36,36 L26,36" stroke={col(p, p.color)} strokeWidth={1.6} fill="none" />
    <Circle cx={20} cy={20} r={2.5} fill={col(p, p.color)} />
  </Svg>
);

export const scifi: ThemeArt = {
  Header,
  Banner,
  motifs: { trace: Trace, nodes: Nodes, circuit: Circuit, orbit: Orbit, bracket: Bracket },
  mark: 'orbit',
  dividers: [
    (p) => (
      <Svg width={p.width} height={14} viewBox={`0 0 ${p.width} 14`}>
        <Path d={`M0,7 L${p.width / 2 - 20},7 L${p.width / 2 - 12},2 L${p.width / 2 + 12},2 L${p.width / 2 + 20},7 L${p.width},7`} stroke={col(p)} strokeWidth={1.2} fill="none" />
        <Circle cx={p.width / 2} cy={7} r={2} fill={col(p)} />
      </Svg>
    ),
    (p) => (
      <Svg width={p.width} height={10} viewBox={`0 0 ${p.width} 10`}>
        <Path d={`M0,5 L${p.width},5`} stroke={col(p)} strokeWidth={1} strokeDasharray="12 4 2 4" />
      </Svg>
    ),
  ],
  corners: [Bracket, (p) => (
    <Svg width={p.size} height={p.size} viewBox="0 0 40 40">
      <Path d="M2,24 L2,2 L24,2 M8,2 L2,8" stroke={col(p, p.color)} strokeWidth={1.4} fill="none" />
      <Circle cx={24} cy={2} r={1.8} fill={col(p, p.color)} />
    </Svg>
  )],
  Empty: (p) => (
    <Svg width={p.size} height={p.size * 0.7} viewBox="0 0 100 70">
      <Circle cx={50} cy={34} r={14} fill={scene(p.dark).planet} />
      <Ellipse cx={50} cy={34} rx={30} ry={8} fill="none" stroke={col(p)} strokeWidth={1.4} transform="rotate(-14 50 34)" />
      <Path d={star(18, 14, 3, 0.7, 4)} fill={col(p)} />
      <Path d={star(84, 56, 3, 0.7, 4)} fill={col(p)} />
    </Svg>
  ),
  frames: [
    // Circuit ring: segments and nodes.
    (p) => (
      <Svg width={p.size} height={p.size} viewBox="0 0 100 100">
        <Circle cx={50} cy={50} r={46} fill="none" stroke={col(p)} strokeWidth={2} strokeDasharray="22 6" />
        {ringPoints(50, 50, 46, 6, -60).map((q, i) => (
          <Circle key={i} cx={q.x} cy={q.y} r={2.6} fill={col(p)} />
        ))}
      </Svg>
    ),
    // Orbital frame: a tilted orbit around the ring.
    (p) => (
      <Svg width={p.size} height={p.size} viewBox="0 0 100 100">
        <Circle cx={50} cy={50} r={46} fill="none" stroke={col(p)} strokeWidth={1.4} />
        <Ellipse cx={50} cy={50} rx={49} ry={16} fill="none" stroke={col(p)} strokeWidth={1} transform="rotate(-25 50 50)" opacity={0.8} />
        <Circle cx={92} cy={30} r={3.2} fill={col(p)} />
      </Svg>
    ),
  ],
};
