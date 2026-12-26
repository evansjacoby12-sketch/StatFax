// NFL calibration diagnostic — read-only. Loads backtest buckets + live tracking,
// evaluates calibrateNFLProbability on a grid, and reports the mapping.
import { readFile } from 'node:fs/promises'

const clamp = (value, min = 0.002, max = 0.98) => Math.max(min, Math.min(max, value))
function calibrateNFLProbability(probability, calibration) {
  const value = Number(probability)
  const buckets = calibration?.buckets || []
  if (!Number.isFinite(value) || !buckets.length) return clamp(value)
  const points = buckets
    .filter((bucket) => bucket.samples >= 25 && Number.isFinite(bucket.predicted) && Number.isFinite(bucket.observed))
    .map((bucket) => ({ x: bucket.predicted, y: bucket.observed }))
    .sort((a, b) => a.x - b.x)
  if (!points.length) return clamp(value)
  if (value <= points[0].x) return clamp(points[0].y * (value / Math.max(points[0].x, .01)))
  if (value >= points.at(-1).x) return clamp(points.at(-1).y + (value - points.at(-1).x) * .35)
  const upperIndex = points.findIndex((point) => point.x >= value)
  const lower = points[upperIndex - 1]
  const upper = points[upperIndex]
  const ratio = (value - lower.x) / Math.max(.001, upper.x - lower.x)
  return clamp(lower.y + (upper.y - lower.y) * ratio)
}

const backtest = JSON.parse(await readFile('./dist/nfl/backtest.json', 'utf8'))
for (const [label, market] of Object.entries({ anytime_td: backtest.markets.anytime_td, first_td: backtest.markets.first_td })) {
  if (!market || market.type !== 'probability') continue
  console.log(`\n=== backtest ${label}: n=${market.samples} brier=${market.brier}`)
  console.log('bucket  predRaw -> obsRaw  (fn output at pred)')
  for (const b of market.buckets) {
    const out = calibrateNFLProbability(b.predicted, market)
    const delta = (b.predicted - b.observed)
    console.log(`  [${b.from}-${b.to}] pred=${b.predicted.toFixed(3)} obs=${b.observed.toFixed(3)} gap=${delta.toFixed(3)}  calibrated@pred=${out.toFixed(3)}`)
  }
  // grid sweep
  const grid = [0.02, 0.05, 0.10, 0.15, 0.20, 0.25, 0.30, 0.40, 0.50, 0.60, 0.70]
  console.log('grid:')
  for (const p of grid) {
    const o = calibrateNFLProbability(p, market)
    console.log(`    in=${p.toFixed(2)} -> out=${o.toFixed(3)}`)
  }
}

// live tracking settled TD rows
const tracking = JSON.parse(await readFile('./dist/nfl/tracking.json', 'utf8'))
const settled = (tracking.records || []).filter((r) => r.status === 'settled')
console.log(`\n=== live tracking settled=${settled.length}`)
for (const m of ['anytime_td', 'first_td']) {
  const rows = settled.filter((r) => r.marketId === m)
  if (!rows.length) { console.log(`  ${m}: none`); continue }
  const sumP = rows.reduce((s, r) => s + (r.opened?.probability ?? 0), 0)
  const hits = rows.reduce((s, r) => s + (r.outcome === 1 || r.outcome === true ? 1 : 0), 0)
  console.log(`  ${m}: n=${rows.length} meanOpened=${(sumP / rows.length).toFixed(4)} hit=${(hits / rows.length).toFixed(4)}`)
  // distribution
  const bins = {}
  for (const r of rows) { const k = Math.floor((r.opened?.probability ?? 0) * 10); bins[k] = (bins[k] || 0) + 1 }
  console.log('    dist binned:', JSON.stringify(bins))
}
