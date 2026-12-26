import test from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { pathToFileURL } from 'node:url'
import { buildModel } from '../server/build-model.mjs'

let coldBatPenalty

const season = { avg: 0.240, slg: 0.440 } // sISO = 0.200

// Build a window with the exact ISO we want (ISO = slg - avg) while keeping
// avgDrop = 0.240 - window.avg high enough to pass the >= 0.040 gate.
function windowWithISO(targetISO, avg = 0.180) {
  return { ab: 30, avg, slg: avg + targetISO }
}

// Old formula for comparison (the pre-v3 curve). Only light/moderate slumps
// (depth <= 0.65) may stay byte-identical; the deep tail is intentionally raised.
function oldPenalty(depth) {
  return Math.min(18, Math.round(5 + depth * 13))
}

function depthFromISO(iso) {
  const ratio = iso / 0.200 // season ISO is 0.200
  return Math.max(0, 0.60 - ratio) / 0.60
}

test.before(async () => {
  const result = await buildModel()
  const mod = await import(pathToFileURL(result.outfile).href)
  coldBatPenalty = mod.coldBatPenalty
})

test('light/moderate slumps keep the historical (pre-v3) curve unchanged', () => {
  // depth ~0 (boundary, ratio just below 0.60), depth 0.5, depth 0.63 - all
  // within the unchanged band (depth <= 0.65).
  for (const targetISO of [0.115, 0.060, 0.0445]) {
    const depth = depthFromISO(targetISO)
    assert.ok(depth <= 0.65, `fixture should stay in the unchanged band (depth=${depth})`)
    assert.equal(
      coldBatPenalty(season, null, windowWithISO(targetISO)),
      oldPenalty(depth),
      `penalty should equal old curve at depth ${depth.toFixed(3)}`
    )
  }
})

test('deep-slump tail raises the penalty above the old 18-pt cap only at the worst collapses', () => {
  // Near-total power collapse (ISO -> 0): depth ~0.917+ must exceed old cap.
  const nearZero = windowWithISO(0.010) // depth ~0.917
  const depthN = depthFromISO(0.010)
  const newPen = coldBatPenalty(season, null, nearZero)
  assert.ok(newPen > oldPenalty(depthN), `deep tail should exceed old curve (got ${newPen})`)
  assert.ok(newPen <= 24, 'deep tail must respect the 24-pt ceiling')

  // Total collapse (ISO = 0): depth = 1.0 -> capped at ~20.
  const total = windowWithISO(0.0)
  assert.equal(coldBatPenalty(season, null, total), 20)
})

test('gates are unchanged: AB floor, power floor, ISO ratio, and avg-drop', () => {
  // ab < 12 -> 0 even for a deep slump.
  assert.equal(coldBatPenalty(season, null, { ab: 10, avg: 0.160, slg: 0.160 }), 0)

  // sISO < 0.100 (below-average power hitter) -> noise dominates -> 0.
  const weakSeason = { avg: 0.240, slg: 0.300 } // sISO = 0.060
  assert.equal(coldBatPenalty(weakSeason, null, windowWithISO(0.0)), 0)

  // isoRatio >= 0.60 (on pace) -> 0.
  assert.equal(coldBatPenalty(season, null, windowWithISO(0.140)), 0) // ratio 0.70

  // avgDrop < 0.040 even though ISO collapsed -> 0 (contact quality gate).
  assert.equal(coldBatPenalty(season, null, { ab: 30, avg: 0.230, slg: 0.230 }), 0)
})

test('uses the 7-game window when present with >= 12 AB, else 15-game; null-safe', () => {
  // recent7 present and deep -> heavily penalized; recent15 shallow would be 0.
  const deep7 = { ab: 14, avg: 0.170, slg: 0.170 }
  assert.equal(coldBatPenalty(season, windowWithISO(0.120), deep7), 20)

  // No windows -> 0.
  assert.equal(coldBatPenalty(season, null, null), 0)
  assert.equal(coldBatPenalty(season, undefined, undefined), 0)
  assert.equal(coldBatPenalty(null, null, null), 0)
})
