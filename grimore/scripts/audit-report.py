"""Summarises e2e-audit/report-*.json: counts by kind, then each distinct issue with where it occurs."""
import glob, json, sys, collections
rows = [r for f in glob.glob('e2e-audit/report-*.json') for r in json.load(open(f))]
by = collections.defaultdict(lambda: {'routes': set(), 'widths': set(), 'themes': set()})
for r in rows:
    k = (r['kind'], r['route'], r['detail'])
    by[k]['widths'].add(r['width']); by[k]['themes'].add(r['theme'])
kinds = collections.Counter(k[0] for k in by)
print('Distinct issues by kind:', dict(kinds))
limit = int(sys.argv[1]) if len(sys.argv) > 1 else 400
for (kind, route, detail), v in sorted(by.items())[:limit]:
    th = 'all themes' if len(v['themes']) >= 16 else ','.join(sorted(v['themes']))[:60]
    print(f"{kind:26} {route:28} w={','.join(map(str,sorted(v['widths'])))} [{th}] {detail[:110]}")
