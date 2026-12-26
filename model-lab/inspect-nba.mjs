import { readFileSync } from 'fs';

const src = readFileSync('src/sports/nba/data/fullRosters.js', 'utf8');
const teamCount = (src.match(/"([A-Z]{3})":\s*\[/g) || []).length;
const nameEntries = (src.match(/"name":/g) || []).length;
const teams = [...src.matchAll(/"([A-Z]{3})":\s*\[/g)].map((m) => m[1]);
console.log('fullRosters teams:', teams.length, '| name entries:', nameEntries);

// Per-team first-5 names to eyeball alignment
for (const t of teams) {
  const seg = src.slice(src.indexOf(`"${t}":`));
  const block = seg.slice(0, seg.indexOf('\n  }'));
  const names = [...block.matchAll(/"name":\s*"([^"]+)"/g)].map((m) => m[1]);
  console.log(`${t}: ${names.slice(0, 6).join(', ')}`);
}

// duplicate names overall
const names = [...src.matchAll(/"name":\s*"([^"]+)"/g)].map((m) => m[1]);
const seen = new Map();
names.forEach((n) => seen.set(n, (seen.get(n) || 0) + 1));
const dup = [...seen].filter(([k, v]) => v > 1);
console.log('\nduplicate names overall:', dup.length, JSON.stringify(dup.slice(0, 25)));
