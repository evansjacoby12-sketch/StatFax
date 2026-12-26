// Inspect dist/nba/daily.json for mode/roster provenance after the fetch fix.
import { readFileSync } from 'node:fs';

const j = JSON.parse(readFileSync('dist/nba/daily.json', 'utf8'));
console.log('top keys:', Object.keys(j).join(', '));

const ser = JSON.stringify(j);
for (const pat of ['mode', 'source', 'status', 'generated', 'fetchedAt', 'version', 'games']) {
  const re = new RegExp(`"${pat}"(\\s*:\\s*)("?[^,}"]*)`, 'g');
  let m;
  let out = [];
  while ((m = re.exec(ser))) {
    const v = m[2].replace(/^"/, '').replace(/"$/, '');
    if (v && v.length < 80) out.push(v);
  }
  console.log(`${pat}:`, out.slice(0, 12).join(' | '));
}

// Inspect a game to see roster / players provenance
function walk(o, path, depth) {
  if (!o || typeof o !== 'object' || depth > 3) return;
  for (const k of Object.keys(o)) {
    const v = o[k];
    if (k === 'games' && Array.isArray(v)) {
      console.log(`${path}.games.length =`, v.length);
      if (v.length) {
        console.log('first game keys:', Object.keys(v[0]).join(', '));
        const g = v[0];
        for (const gk of Object.keys(g)) {
          const gv = g[gk];
          if (Array.isArray(gv)) {
            console.log(`  ${gk}: array len ${gv.length}; [0] =`, JSON.stringify(gv[0]).slice(0, 200));
          } else if (gv && typeof gv === 'object' && !Array.isArray(gv)) {
            console.log(`  ${gk}: object keys`, Object.keys(gv).join(','));
          } else if (typeof gv === 'string') {
            console.log(`  ${gk}: ${gv.slice(0, 60)}`);
          }
        }
      }
      return;
    }
    if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
      // top-level scalar provenance
    }
    walk(v, `${path}.${k}`, depth + 1);
  }
}
walk(j, 'root', 0);
