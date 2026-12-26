/**
 * barrel-vs-hot.mjs — the decisive test for whether barrelReady earns a score
 * contribution. The fresh within-grade audit shows barrelReady lifting STRONG
 * by ~+3.1 (n463) and PRIME by ~+2.1 (n324), among the strongest clean edges of
 * any unweighted candidate. BUT barrelReady REQUIRES form>=60, which correlates
 * with `hot`. Before proposing an additive score contribution we must rule out
 * that the lift is just hot-selection. This splits the top tiers by
 * barrelReady x hot and checks whether barrelReady&!hot still beats
 * !barrelReady&!hot (clean incremental effect).
 *
 *   node model-lab/barrel-vs-hot.mjs
 */
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadFreshestBacktest } from './lib/loadBacktest.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const SOURCES = [resolve(__dirname, 'data/backtest-log.json'), resolve(__dirname, '../dist/backtest-log.json')]
const { log, path, coverage } = loadFreshestBacktest(SOURCES)
console.log(`[data] ${path} · latest ${coverage.latestDate} · ${coverage.days} day(s) via ${coverage.source}`)

const rows = []
for (const d of log.dates || []) {
  for (const r of log.records?.[d] || []) {
    if (r.actuallyPlayed === false) continue
    if (typeof r.homered !== 'boolean') continue
    rows.push({
      grade: r.grade || 'SKIP',
      badges: Array.isArray(r.badges) ? r.badges : [],
      hr: r.homered ? 1 : 0,
    })
  }
}
if (!rows.length) { console.error('no rows'); process.exit(1) }

const GRADES = ['PRIME', 'STRONG', 'LEAN', 'SKIP']
const pct = (x) => (x * 100).toFixed(1) + '%'
const rate = (rs) => (rs.length ? rs.reduce((s, r) => s + r.hr, 0) / rs.length : 0)
function waldZ(rsA, rsB) {
  const nA = rsA.length, nB = rsB.length
  if (!nA || !nB) return 0
  const xA = rsA.reduce((s, r) => s + r.hr, 0)
  const xB = rsB.reduce((s, r) => s + r.hr, 0)
  const p = (xA + xB) / (nA + nB)
  const se = Math.sqrt(p * (1 - p) * (1 / nA + 1 / nB))
  return se === 0 ? 0 : (xA / nA - xB / nB) / se
}

const br = (r) => r.badges.includes('barrelReady')
const hot = (r) => r.badges.includes('hot')

console.log(`\nbarrelReady x hot  —  ${rows.length} reconciled bats, base HR ${pct(rate(rows))}`)
console.log(`\nTop tiers; "incremental" = barrelReady&!hot vs !barrelReady&!hot (controls for hot)`)
for (const g of GRADES) {
  const inG = rows.filter((r) => r.grade === g)
  if (inG.length < 10) continue
  console.log(`\n── ${g} (n${inG.length})`)
  const cells = [
    ['br&hot  ', inG.filter((r) => br(r) && hot(r))],
    ['br&!hot ', inG.filter((r) => br(r) && !hot(r))],
    ['!br&hot ', inG.filter((r) => !br(r) && hot(r))],
    ['!br&!hot', inG.filter((r) => !br(r) && !hot(r))],
  ]
  for (const [label, rs] of cells) {
    if (rs.length) console.log(`    ${label} ${pct(rate(rs))} (n${rs.length})`)
    else console.log(`    ${label} (n0)`)
  }
  const clean = inG.filter((r) => br(r) && !hot(r))
  const base_no = inG.filter((r) => !br(r) && !hot(r))
  if (clean.length >= 5 && base_no.length >= 5) {
    const d = (rate(clean) - rate(base_no)) * 100
    const z = waldZ(clean, base_no)
    console.log(`    → INCREMENTAL br&!hot vs !br&!hot: ${d >= 0 ? '+' : ''}${d.toFixed(1)}pts · z=${z.toFixed(2)} · n${clean.length} vs n${base_no.length}`)
  }
  // also: within tier, does barrelReady separate holders (any) from non-holders?
  const anyBr = inG.filter(br)
  const noBr = inG.filter((r) => !br(r))
  if (anyBr.length >= 5 && noBr.length >= 5) {
    const d = (rate(anyBr) - rate(noBr)) * 100
    console.log(`    → ALL barrelReady vs !barrelReady within ${g}: ${d >= 0 ? '+' : ''}${d.toFixed(1)}pts (n${anyBr.length} vs n${noBr.length})`)
  }
}

// Overlap diagnostic: of barrelReady holders in top tiers, how many also hot?
const top = rows.filter((r) => r.grade === 'PRIME' || r.grade === 'STRONG')
const holders = top.filter(br)
const holdersHot = holders.filter(hot)
console.log(`\n── Overlap: top-tier barrelReady holders: ${holders.length}, of which also-hot ${holdersHot.length} (${pct(holders.length ? holdersHot.length / holders.length : 0)})`)

// Does barrelReady coincide with barrelKing (hard >=13% barrel cut)?
if (holders.length) {
  const alsoKing = holders.filter((r) => r.badges.includes('barrelKing'))
  console.log(`── Overlap: top-tier barrelReady holders that are ALSO barrelKing: ${alsoKing.length} (${pct(alsoKing.length / holders.length)})`)
}
