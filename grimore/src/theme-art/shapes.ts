/**
 * Geometry helpers for the theme artwork (SVG path strings). Every theme's
 * header, banner and motif pack is drawn from these, so all art scales to any
 * screen width and adapts to the theme's light or dark palette.
 */
const f = (n: number) => Math.round(n * 100) / 100;

/** An n-pointed star: outer radius R, inner radius r. */
export function star(cx: number, cy: number, R: number, r: number, n = 4, rot = -90) {
  const pts: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = ((rot + (i * 180) / n) * Math.PI) / 180;
    const rad = i % 2 ? r : R;
    pts.push(`${f(cx + rad * Math.cos(a))},${f(cy + rad * Math.sin(a))}`);
  }
  return `M${pts.join('L')}Z`;
}

/** A crescent moon facing left, made of two arcs. */
export function crescent(cx: number, cy: number, r: number, cut = 0.62) {
  const top = `${f(cx)},${f(cy - r)}`;
  const bottom = `${f(cx)},${f(cy + r)}`;
  return `M${top}A${f(r)},${f(r)} 0 1,0 ${bottom}A${f(r * cut)},${f(r)} 0 1,1 ${top}Z`;
}

/** A gear with square-ish teeth. */
export function gear(cx: number, cy: number, r: number, teeth = 12, depth = 0.18) {
  const pts: string[] = [];
  const step = (Math.PI * 2) / (teeth * 4);
  for (let i = 0; i < teeth * 4; i++) {
    const outer = i % 4 === 1 || i % 4 === 2;
    const rad = outer ? r : r * (1 - depth);
    const a = i * step;
    pts.push(`${f(cx + rad * Math.cos(a))},${f(cy + rad * Math.sin(a))}`);
  }
  return `M${pts.join('L')}Z`;
}

/** A pointed leaf from (x, y), length len, at angle deg. */
export function leaf(x: number, y: number, len: number, deg: number, width = 0.42) {
  const a = (deg * Math.PI) / 180;
  const ex = x + len * Math.cos(a);
  const ey = y + len * Math.sin(a);
  const nx = -Math.sin(a) * len * width;
  const ny = Math.cos(a) * len * width;
  const mx = (x + ex) / 2;
  const my = (y + ey) / 2;
  return `M${f(x)},${f(y)}Q${f(mx + nx)},${f(my + ny)} ${f(ex)},${f(ey)}Q${f(mx - nx)},${f(my - ny)} ${f(x)},${f(y)}Z`;
}

/** A rose head seen from above: spiral of petals as concentric arcs. */
export function roseRings(cx: number, cy: number, r: number) {
  const rings: string[] = [];
  for (let i = 0; i < 4; i++) {
    const rr = r * (1 - i * 0.22);
    const off = i * 0.7;
    const a0 = off;
    const a1 = off + Math.PI * 1.55;
    rings.push(
      `M${f(cx + rr * Math.cos(a0))},${f(cy + rr * Math.sin(a0))}A${f(rr)},${f(rr * 0.92)} 0 1,1 ${f(cx + rr * Math.cos(a1))},${f(cy + rr * Math.sin(a1))}`,
    );
  }
  return rings;
}

/** A pointed (gothic) arch window outline from the sill at y with width w and height h. */
export function gothicArch(x: number, y: number, w: number, h: number) {
  const r = w * 0.9;
  return `M${f(x)},${f(y)}L${f(x)},${f(y - h + w * 0.55)}A${f(r)},${f(r)} 0 0,1 ${f(x + w / 2)},${f(y - h)}A${f(r)},${f(r)} 0 0,1 ${f(x + w)},${f(y - h + w * 0.55)}L${f(x + w)},${f(y)}Z`;
}

/** A jagged ruined skyline between x0 and x1 along base y, from a fixed seed. */
export function ruinedSkyline(x0: number, x1: number, base: number, maxH: number, seed = 7) {
  let s = seed;
  const rnd = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  let x = x0;
  let d = `M${f(x0)},${f(base)}`;
  while (x < x1) {
    const w = 6 + rnd() * 16;
    const h = maxH * (0.3 + rnd() * 0.7);
    const broken = rnd() > 0.55;
    d += `L${f(x)},${f(base - h)}`;
    if (broken) d += `L${f(x + w * 0.4)},${f(base - h + 4 + rnd() * 6)}L${f(x + w * 0.7)},${f(base - h - 3)}`;
    d += `L${f(Math.min(x1, x + w))},${f(base - h)}L${f(Math.min(x1, x + w))},${f(base)}`;
    x += w + rnd() * 3;
  }
  return `${d}L${f(x1)},${f(base)}Z`;
}

/** Rolling hills across the width at base y. */
export function hills(w: number, base: number, amp: number, n = 3, phase = 0) {
  let d = `M0,${f(base)}`;
  const steps = 24;
  for (let i = 0; i <= steps; i++) {
    const x = (i / steps) * w;
    const y = base - amp * (0.5 + 0.5 * Math.sin(phase + (i / steps) * Math.PI * n));
    d += `L${f(x)},${f(y)}`;
  }
  return `${d}L${f(w)},${f(base + 200)}L0,${f(base + 200)}Z`;
}

/** A wave line across the width. */
export function waveLine(x0: number, x1: number, y: number, amp: number, n: number) {
  let d = `M${f(x0)},${f(y)}`;
  const seg = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const a = x0 + i * seg;
    d += `Q${f(a + seg / 4)},${f(y - amp)} ${f(a + seg / 2)},${f(y)}T${f(a + seg)},${f(y)}`;
  }
  return d;
}

/** Points evenly spread on a circle (for frame ornaments). */
export function ringPoints(cx: number, cy: number, r: number, n: number, start = -90) {
  return Array.from({ length: n }, (_, i) => {
    const a = ((start + (i * 360) / n) * Math.PI) / 180;
    return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a), deg: start + (i * 360) / n };
  });
}
