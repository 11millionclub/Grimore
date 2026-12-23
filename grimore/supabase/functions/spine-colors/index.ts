// GriMore — spine-colors Edge Function
//
// POST { ids: string[] } (up to 60 book ids) with the reader's Supabase session
// in the Authorization header. For each book that has a cover and no spine yet,
// reads the cover and stores the spine's colours in books.spine:
//
//   bg      the cover's dominant colour (the spine's cloth)
//   accent  the strongest colour that stands apart from it (bands, author)
//   ink     the title colour: the accent if it reads well on bg, else ivory or ink
//
// Returns { spines: { [id]: spine } } for the ids asked. There is no public
// database of real book spines, so the spine is drawn in the app from these
// colours with the title and author. SUPABASE_URL, SUPABASE_ANON_KEY and
// SUPABASE_SERVICE_ROLE_KEY are provided by the platform.

import { createClient } from "npm:@supabase/supabase-js@2.119.0";
import jpeg from "npm:jpeg-js@0.4.4";

const VERSION = 1;
const MAX_IDS = 60;
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

type RGB = [number, number, number];
const hex = ([r, g, b]: RGB) => "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
const lum = ([r, g, b]: RGB) => {
  const f = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const contrast = (a: RGB, b: RGB) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
const dist = (a: RGB, b: RGB) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const sat = ([r, g, b]: RGB) => {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  return mx === 0 ? 0 : (mx - mn) / mx;
};
const IVORY: RGB = [244, 238, 226];
const INK: RGB = [26, 23, 20];

/** Dominant and accent colours of an image, from 4-bit buckets of a sampled grid. */
export function palette(data: Uint8Array, width: number, height: number) {
  const buckets = new Map<number, { n: number; r: number; g: number; b: number }>();
  const step = Math.max(1, Math.floor(Math.min(width, height) / 60));
  // Skip a thin frame: scans often have a white or black border.
  const mx = Math.floor(width * 0.04), my = Math.floor(height * 0.03);
  for (let y = my; y < height - my; y += step)
    for (let x = mx; x < width - mx; x += step) {
      const i = (y * width + x) * 4;
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const k = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
      const e = buckets.get(k) ?? { n: 0, r: 0, g: 0, b: 0 };
      e.n++; e.r += r; e.g += g; e.b += b;
      buckets.set(k, e);
    }
  // Merge neighbouring buckets into colours, largest first.
  const all = [...buckets.values()].map((e) => ({ n: e.n, c: [e.r / e.n, e.g / e.n, e.b / e.n] as RGB })).sort((a, b) => b.n - a.n);
  const groups: { n: number; c: RGB }[] = [];
  for (const e of all) {
    const g = groups.find((x) => dist(x.c, e.c) < 40);
    if (g) {
      const n = g.n + e.n;
      g.c = [(g.c[0] * g.n + e.c[0] * e.n) / n, (g.c[1] * g.n + e.c[1] * e.n) / n, (g.c[2] * g.n + e.c[2] * e.n) / n];
      g.n = n;
    } else groups.push({ ...e });
  }
  groups.sort((a, b) => b.n - a.n);
  const bg = groups[0].c;
  const total = groups.reduce((s, g) => s + g.n, 0);
  const accent = groups
    .filter((g) => g.n / total > 0.015 && dist(g.c, bg) > 90)
    .sort((a, b) => b.n * (0.4 + sat(b.c)) - a.n * (0.4 + sat(a.c)))[0]?.c ?? (lum(bg) > 0.4 ? INK : IVORY);
  const ink = contrast(accent, bg) >= 4.5 ? accent : contrast(IVORY, bg) >= contrast(INK, bg) ? IVORY : INK;
  return { v: VERSION, bg: hex(bg), ink: hex(ink), accent: hex(accent) };
}

async function spineOf(url: string) {
  // The medium Open Library size is plenty for colours and fast to decode.
  const src = url.replace(/-L\.jpg$/, "-M.jpg");
  const res = await fetch(src, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`cover ${res.status}`);
  const buf = new Uint8Array(await res.arrayBuffer());
  const img = jpeg.decode(buf, { useTArray: true, formatAsRGBA: true, maxMemoryUsageInMB: 64 });
  if (img.width < 8 || img.height < 8) throw new Error("tiny cover");
  return palette(img.data, img.width, img.height);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  const url = Deno.env.get("SUPABASE_URL")!;
  const auth = req.headers.get("Authorization") ?? "";
  const asUser = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } });
  const { data: who } = await asUser.auth.getUser();
  if (!who?.user) return json({ error: "not_signed_in" }, 401);

  let ids: string[] = [];
  try {
    const body = await req.json();
    ids = Array.isArray(body?.ids) ? body.ids.filter((x: unknown) => typeof x === "string" && /^[0-9a-f-]{36}$/i.test(x)).slice(0, MAX_IDS) : [];
  } catch {
    return json({ error: "bad_request" }, 400);
  }
  if (!ids.length) return json({ spines: {} });

  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: books, error } = await admin.from("books").select("id, cover_url, spine").in("id", ids);
  if (error) return json({ error: "db_error" }, 500);

  const out: Record<string, unknown> = {};
  const todo = (books ?? []).filter((b) => {
    if (b.spine?.v === VERSION) out[b.id] = b.spine;
    return b.cover_url && b.spine?.v !== VERSION && /^https:\/\/covers\.openlibrary\.org\//.test(b.cover_url);
  });
  // A few at a time, to be gentle with the cover server.
  for (let i = 0; i < todo.length; i += 6) {
    await Promise.all(
      todo.slice(i, i + 6).map(async (b) => {
        let spine: Record<string, unknown>;
        try {
          spine = await spineOf(b.cover_url);
        } catch {
          spine = { v: VERSION, failed: true };
        }
        out[b.id] = spine;
        await admin.from("books").update({ spine }).eq("id", b.id);
      }),
    );
  }
  return json({ spines: out });
});
