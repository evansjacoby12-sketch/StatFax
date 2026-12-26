import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)))
function load(rel) { return JSON.parse(readFileSync(resolve(root, rel), 'utf8')) }
const tr = load('dist/nfl/tracking.json')
const settled = tr.records.filter((r) => r.status === 'settled')
const td = settled.filter((r) => r.marketId === 'anytime_td' || r.marketId === 'first_td')
console.log('settled TD records:', td.length)

function p(o) { return o && typeof o.probability === 'number' ? o.probability : null }

for (const mkt of ['anytime_td', 'first_td']) {
  const sub = td.filter((r) => r.marketId === mkt && (r.outcome === 0 || r.outcome === 1))
  const n = sub.length
  if (!n) { console.log(`${mkt}: none`); continue }
  let sumOpen = 0, sumClos = 0, hits = 0, sumB = 0, nB = 0
  for (const r of sub) {
    const o = p(r.opened), c = p(r.closing)
    if (o != null) sumOpen += o
    if (c != null) sumClos += c
    hits += r.outcome === 1 ? 1 : 0
    if (typeof r.brier === 'number') { sumB += r.brier; nB++ }
  }
  const meanO = sumOpen / n, meanC = sumClos / n, emp = hits / n
  console.log(`${mkt}: n=${n} | meanOpened=${meanO.toFixed(4)} meanClosing=${meanC.toFixed(4)} | empirical hit=${emp.toFixed(4)} | Brier=${(sumB / Math.max(nB, 1)).toFixed(4)} (${nB})`)
}

// combined anytime+first
{
  const sub = td.filter((r) => r.outcome === 0 || r.outcome === 1)
  const n = sub.length
  let sumOpen = 0, sumClos = 0, hits = 0
  for (const r of sub) {
    const o = p(r.opened), c = p(r.closing)
    if (o != null) sumOpen += o
    if (c != null) sumClos += c
    hits += r.outcome === 1 ? 1 : 0
  }
  console.log(`COMBINED: n=${n} meanOpened=${(sumOpen / n).toFixed(4)} meanClosing=${(sumClos / n).toFixed(4)} hit=${(hits / n).toFixed(4)}`)
  console.log(`  => over/under confidence: meanPred(open)=${(sumOpen / n).toFixed(4)} vs empir=${(hits / n).toFixed(4)} (diff ${((sumOpen / n) - hits / n).toFixed(4)})`)
}
// projection markets live: MAE/actual
for (const mkt of ['passing_yards', 'receiving_yards', 'rushing_yards', 'rushing_receiving_yards', 'passing_rushing_yards', 'receptions']) {
  const sub = settled.filter((r) => r.marketId === mkt && r.observations && typeof r.observations === 'object')
  const errs = []
  for (const r of sub) {
    const predLine = r.opened?.line
    const obs = r.observations?.value ?? r.observations?.actual
    if (typeof predLine === 'number' && typeof obs === 'number') errs.push(Math.abs(predLine - obs))
  }
  if (errs.length) console.log(`${mkt}: n=${errs.length} live MAE=${(errs.reduce((a, b) => a + b, 0) / errs.length).toFixed(2)} (predicted line vs observed)`)
  else console.log(`${mkt}: no numeric line/obs pairs`)
}
