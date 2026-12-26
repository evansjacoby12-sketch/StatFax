// Temporary lab analysis: within-grade cold vs hot lift on the freshest backtest.
// Reads the same freshest log as loadFreshestBacktest uses. Not committed.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const file = resolve(process.cwd(), 'dist', 'backtest-log.json');
const log = JSON.parse(readFileSync(file, 'utf8'));

const rows = [];
for (const d of log.dates) {
  for (const r of log.records[d] ?? []) {
    if (r.actuallyPlayed === false) continue;
    if (r.homered !== true && r.homered !== false) continue;
    rows.push({ grade: r.grade, badges: r.badges ?? [], hr: r.homered === true });
  }
}
const fmt = (x) => `${100 * x}`.padStart(6).slice(0, 6);
const stat = (label, grp) => {
  const n = grp.length;
  if (!n) { console.log(`${label.padEnd(40)} n=0`); return null; }
  const h = grp.filter((r) => r.hr).length;
  const rate = h / n;
  console.log(`${label.padEnd(44)} n=${String(n).padStart(5)}  HR=${String(h).padStart(4)}  (${fmt(rate)}%)`);
  return { n, rate };
};

console.log(`TOTAL n=${rows.length}  base HR=${fmt(rows.filter((r) => r.hr).length / rows.length)}`);
for (const g of ['PRIME', 'STRONG', 'LEAN', 'SKIP']) {
  const all = rows.filter((r) => r.grade === g);
  const cold = all.filter((r) => r.badges.includes('cold'));
  const noCold = all.filter((r) => !r.badges.includes('cold'));
  const a = stat(`[${g}] all`, all);
  const c = stat(`[${g}] cold`, cold);
  const n = stat(`[${g}] no-cold`, noCold);
  if (c && n && c.n >= 3) console.log(`${''.padEnd(44)}  cold-minus-grademate = ${(c.rate * 100 - n.rate * 100).toFixed(1)} pts`);
}

console.log('--- hot SKIP / cold SKIP detail ---');
for (const g of ['SKIP']) {
  const all = rows.filter((r) => r.grade === g);
  const hot = all.filter((r) => r.badges.includes('hot'));
  const noHot = all.filter((r) => !r.badges.includes('hot'));
  const h = stat(`[SKIP] hot`, hot);
  const nh = stat(`[SKIP] no-hot`, noHot);
  if (h && nh) console.log(`${''.padEnd(44)}  hot-minus-grademate = ${(h.rate * 100 - nh.rate * 100).toFixed(1)} pts`);
}

// cold holders across all grades: how many, and HR rate, to size the penalty tail.
const coldAll = rows.filter((r) => r.badges.includes('cold'));
const cHead = stat('cold holders (all grades)', coldAll);
const noColdAll = rows.filter((r) => !r.badges.includes('cold'));
const nHead = stat('no-cold (all grades)', noColdAll);
console.log('  cold-minus-global = ' + ((cHead.rate * 100 - nHead.rate * 100).toFixed(1)) + ' pts');
