/** Every image URL inside a game's data (covers in the payload, candidates, options...), without duplicates. */
export function gameImageUrls(data: unknown): string[] {
  const out = new Set<string>();
  const walk = (v: unknown, key: string) => {
    if (typeof v === 'string') {
      if (/^https?:\/\//.test(v) && (/cover|image|img|photo|thumb/i.test(key) || /\.(jpe?g|png|webp|gif|svg)(\?|$)/i.test(v))) out.add(v);
    } else if (Array.isArray(v)) v.forEach((x) => walk(x, key));
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, k);
  };
  walk(data, '');
  return [...out];
}
