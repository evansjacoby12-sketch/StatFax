# HR engine forward audit — 2026-12-24

Offline HR-generation audit of the reconciled log. Scope: `ProbabilityEngine.js` (rule score),
the v2 probability pipeline, the blast nudge, the stacker/learned-blend paths, and the advisory
ceiling/form signals. No production scoring change was made this pass; nothing clears its gate.

**Data**: `dist/backtest-log.json` · modelHistory · 35 days · 2026-07-10 … 2026-08-15 ·
8,264 reconciled predictions · 922 HR · base 11.16%. Forward (exact-version) health: 8 dates,
1,926 rows, 208 HR (10.8%), Brier 0.0956 vs 0.0965 baseline, AUC 0.5846.

## Baseline (rule model)
- Per-grade hit rate: PRIME 16.4% (1.47x) · STRONG 13.3% (1.20x) · LEAN 9.6% (0.86x) · SKIP 7.6% (0.68x)
- Brier 0.0983 / LogLoss 0.3455 / AUC 0.5812 (vs base-rate Brier 0.0991, LogLoss 0.3498)
- Calibration: 0–10% bin predicted 8.5% obs 8.5% · 10–20% bin predicted 13.8% obs 13.8%

## Findings

### 1. Blast nudge — overdue re-check executed; stays disabled ✅ decision
- Forward window: logged `feat.blast` (the exact production nudge input: recent blast-per-contact
  with ≥25 swings, else season blastPerContact) — 6,698 bats (81.1%), 31 days, 2026-07-16 … 2026-08-15.
- lab:blast: tertiles 9.8% → 10.4% → 13.5% (low→high); elite (≥25%) 14.9% vs 11.0% (lift 1.36, z 2.4).
- WITHIN-GRADE (top vs bottom blast inside grade): PRIME **+2.7pts (z 0.9)** · STRONG +0.6 (z 0.5) ·
  LEAN +0.9 (z 0.7) · SKIP +2.2 (z 1.5) — faded from the 22-day proxy baseline (PRIME +6.9 / z 1.9, SKIP +5.2 / z 2.8).
- lab:blast-model (time split): Brier 0.0981 → 0.0979 (−0.0001) · LogLoss 0.3454 → 0.3448 (−0.0007) ·
  AUC 0.5819 → 0.5892 (+0.0074) · weight +0.055 (proxy was +0.15).
- **Decision: keep `BLAST_MAX_DELTA = 0`.** The PRIME within-grade lift fails the widening gate
  (z ≥ 2) and faded; not re-enable ±4, do not widen to ±6. The season proxy oversold it.
  Logged-blast wiring is in place (blast-audit.mjs / blast-model.mjs); re-check ~2 weeks out.

### 2. Stacker / learned blends — gates failed, not promoted
- **Walk-forward ensemble** (train 14d / holdout 7d): RULE Brier 0.0972, AUC 0.5702 · SHALLOW
  0.0980 / 0.5364 · RICH 0.0980 / 0.5696. Promotion gate `RICH holdout Brier < RULE Brier` fails
  (0.0980 ≥ 0.0972). Not ready.
- **LogReg on the production feature vector** (time split, train < 2026-08-07): Brier 0.1010,
  LogLoss 0.3601, AUC 0.5288 — worse than the rule model (0.0982 / 0.3459 / 0.5750). Not promoted.
- **EXPERIMENTAL_ML_RANK** (feat-model ranking blend): remains off —
  `quarantined-postgame-feature-leak`; the same held-out gate fails. The 2026-… blend-sweep comment
  (0.60 cap) is stale relative to this corpus; do not revisit this until the exact-version window
  matures.
- Blend sweep (RICH into rule): Brier 0.0969 @ w=0.00 → 0.0968 @ w=0.25 → 0.0971 @ w=0.60 →
  0.0980 @ w=1.00; AUC flat 0.573–0.576 across the band. No material gain to act on.

### 3. Matchup (phr9) — no held-out lift
- Brier 0.0958 vs 0.0957 (score-only) · LogLoss 0.3394 vs 0.3391 · AUC 0.5786 vs 0.5800 · phr9 weight +0.111.
- Within-grade HR-by-HR/9: PRIME +3.9pts, STRONG +2.2, LEAN +1.5, SKIP +4.5 — real signal the score
  already captures; layering phr9 adds nothing out-of-sample. Not up-weighted.

### 4. Advisory ceiling/form signals — POWER READY gates stay as graduated
- ceil AUC 0.5891 · form AUC 0.5724. Sweep (min 40 bats, base 11.2%): the current production gates
  (CEIL≥70 · MS≥70 · FORM≥60, rank #2/64) → 20.9% (n=258, +9.8pt). Exact board signal → 16.0% (n=539).
- Marginally-best shortlist (CEIL≥85 · MS≥70 · FORM≥60): 21.2% but n=99 — coverage cut of 62% for
  +0.3pt. Not worth it. Gates unchanged (already retuned/graduated 2026-08-24).
- Barrel Ready: cut from the combo menu (2026-08-24); BARREL READY badge remains display-only.

### 5. Signal-shape checks — no change
- `hot`: strong (1.69x univariate, 15.4% with vs 9.1% without; within-grade PRIME +3.1, SKIP +22.6).
- `due`: already zeroed (2026-06 falsification); univariate 10.7% vs 11.3% is flat/negative.
- `cold`: production penalty (within-grade SKIP −3.3pts; univariate 8.7% vs 11.4%, z −2.4).
- `hot&due` interaction: 14.0% (n442) vs 15.7% hot-alone — consistent with the removal of the
  due+hot bonus 2026-06. No change.

## Calibration / health notes
- Exact current-version rows: 9 dates / 2,196 rows — below the exact-takeover gate (2,500 rows / 10 dates),
  so calibration uses `clean-prior-generation-bridge` (5,147 rows / 21 dates). Exact calibration will
  take over automatically as the window grows.
- Forward reliability bins (expanding-window metric): 5–10% over-predicted (0.083 pred / 0.0774 obs);
  10–15% under-predicted (0.1187 pred / 0.131 obs); 15–20% strongly over-predicted (0.1604 pred / 0.1308 obs).
- Production composite (52% batter / 30% matchup / 18% environment), grade caps (PRIME normalized per
  game), and post-process nudges (hotness/park-weather capped) unchanged.

## Lab tooling fixed in this pass
- `model-lab/blast-audit.mjs`, `blast-model.mjs` — now prefer the logged per-row `feat.blast`
  (identical to the production nudge input) with the season-proxy Savant path as fallback only.
- `model-lab/validate-ceil.mjs` — stale "current board gates" markers updated from the superseded
  CEIL≥75 · MS≥60 · FORM≥35 to the graduated CEIL≥70 · MS≥70 · FORM≥60; sweep now flags those.

## What would change any of this
- Blast: ~2 weeks of forward logged-blast data where within-grade lift holds and PRIME z ≥ 2
  (widen to ±6) or fails again (stay parked; consider retiring the nudge code).
- Stacker/learned blends: 60+ exact-version rows across ≥3 dates, RICH holdout Brier < RULE, and a
  calibrated probability trace. Until then, keep the blend off.
- Calibration takeover: exact current-version rows ≥ 2,500 across ≥ 10 dates.
