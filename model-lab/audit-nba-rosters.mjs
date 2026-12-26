import { readFileSync } from 'fs';

function parseBlocks(path) {
  const src = readFileSync(path, 'utf8');
  const blocks = {};
  for (const m of src.matchAll(/"([A-Z]{3})":\s*\[/g)) {
    const t = m[1];
    const start = src.indexOf(`"${t}":`);
    // find matching close: scan forward counting brackets from the '[' of this team
    const openIdx = src.indexOf('[', start);
    let depth = 0, i = openIdx;
    for (; i < src.length; i++) {
      if (src[i] === '[') depth++;
      else if (src[i] === ']') { depth--; if (depth === 0) break; }
    }
    blocks[t] = src.slice(openIdx, i + 1);
  }
  return blocks;
}

const full = parseBlocks('src/sports/nba/data/fullRosters.js'); // name+id
const starters = parseBlocks('src/sports/nba/data/teamRosters.js'); // players w/ id+name
const jb = parseBlocks('src/sports/nba/data/jumpBalls.js'); // centers

function entryNames(block, key) {
  // extract {name,id} pairs
  const out = [];
  const pat = /{([^{}]*?)}/g;
  let m;
  while ((m = pat.exec(block))) {
    const body = m[1];
    const nm = body.match(/"name"\s*:\s*"([^"]+)"/);
    const id = body.match(/"id"?\s*:\s*"([^"]+)"/) || body.match(/"id"\s*:\s*(\d+)/);
    if (nm) out.push({ name: nm[1], id: id ? id[1] : null });
  }
  return out;
}

const fullIds = new Set();
for (const t of Object.keys(full)) entryNames(full[t]).forEach((e) => fullIds.add(e.id));

console.log('=== Full roster per-team counts ===');
for (const t of Object.keys(full)) {
  const n = entryNames(full[t]);
  console.log(`${t}: full=${n.length}`);
}

console.log('\n=== Starters (teamRosters) NOT found in fullRosters (same id) ===');
const startersMissing = [];
for (const t of Object.keys(starters)) {
  for (const e of entryNames(starters[t])) {
    if (!fullIds.has(e.id)) startersMissing.push({ team: t, ...e });
  }
}
console.log('missing starters:', startersMissing.length);
for (const s of startersMissing) console.log(`  ${s.team}: ${s.name} (id ${s.id})`);

console.log('\n=== Jump-ball centers NOT in fullRosters by id ===');
const jbMissing = [];
for (const t of Object.keys(jb)) {
  for (const e of entryNames(jb[t])) {
    if (!fullIds.has(e.id)) jbMissing.push({ team: t, ...e });
  }
}
console.log('missing centers:', jbMissing.length);
for (const s of jbMissing) console.log(`  ${s.team}: ${s.name} (id ${s.id})`);

// duplicate ids within fullRosters
console.log('\n=== Duplicate ids across fullRosters (already on >1 team) ===');
const idTeams = new Map();
for (const t of Object.keys(full)) {
  for (const e of entryNames(full[t])) {
    if (!idTeams.has(e.id)) idTeams.set(e.id, []);
    idTeams.get(e.id).push(t);
  }
}
for (const [id, ts] of idTeams) if (ts.length > 1) console.log(`  id ${id} on ${ts.join(',')}`);
