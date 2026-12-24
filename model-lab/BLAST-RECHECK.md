# ⏰ BLAST re-check — ~2026-06-29 (≈2 weeks out)

Blast rate was folded into the HR score on **2026-06-15** as a bounded nudge
(`server/fetch-slate.mjs`: `BLAST_MAX_DELTA=4`, `BLAST_DELTA_K=0.4`, centered on
`LEAGUE_AVG_BLAST=15`). The size was set off a **season-blast proxy** on 22 days.
Now that **game-time blast is logged on every row**, re-confirm on real,
forward-collected data and decide whether to widen, hold, or pull the nudge.

## Run
```bash
npm run lab:pull         # refresh the backtest log (should be ~35+ days by now)
npm run lab:blast        # within-grade lift (the decisive test)
npm run lab:blast-model  # blast → probability on a held-out time split
```

## Baseline to beat (2026-06-15, 22-day proxy)
- **lab:blast within-grade:** PRIME **+6.9 pts (z 1.9)**, SKIP **+5.2 (z 2.8)**, STRONG/LEAN flat.
- **lab:blast-model held-out Δ (blast − score-only):** Brier **−0.0010**, LogLoss **−0.0033**, AUC **+0.0087**; blast weight **+0.15**.

## Decision rule
- **PRIME within-grade lift holds and z ≥ 2 (now on real forward data)** → safe to **widen** the nudge: bump `BLAST_MAX_DELTA` 4 → 6 and re-validate with `lab:blast-model` (Δ must still improve all three metrics out-of-sample).
- **Lift fades toward 0 / goes negative** → **pull or shrink** the nudge (drop `BLAST_DELTA_K`, or set `BLAST_MAX_DELTA=0` to disable cleanly). The proxy oversold it.
- **Roughly stable** → hold as-is; re-check again in another 2 weeks.

## Notes
- Prefer the **forward window only** (records dated ≥ 2026-06-15) for the cleanest read — that's the first data scored WITH game-time blast logged, no proxy.
- If `lab:blast` is still joining *season* blast (proxy), switch it to read the logged per-row `blastRate` once enough forward days carry it.

---

## Re-check outcome — 2026-12-24 (forward window, logged game-time blast)

`lab:blast` and `lab:blast-model` were switched to prefer the logged per-row `feat.blast`
(identical to the production nudge input: recent blast-per-contact with ≥25 swings, else season
`blastPerContact`). The season-proxy Savant path is kept as a network fallback only.
Earliest logged-blast day: 2026-07-16. Coverage: 6,698 reconciled bats (81.1%) over 31 days
(2026-07-16 … 2026-08-15), base HR 11.2%.

**lab:blast (forward window)**
- Univariate elite (≥25%) 14.9% vs 11.0% below (lift 1.36, z 2.4). Tertiles: 9.8% → 10.4% → 13.5% (low→high).
- Within-grade (top half vs bottom half blast inside each grade):
  - PRIME +2.7pts (z 0.9)   · STRONG +0.6pts (z 0.5)
  - LEAN +0.9pts (z 0.7)     · SKIP +2.2pts (z 1.5)

**lab:blast-model (time split, train <2026-08-06):**
- Brier 0.0981 → 0.0979 (−0.0001) · LogLoss 0.3454 → 0.3448 (−0.0007)
- AUC 0.5819 → 0.5892 (+0.0074) · blast weight +0.055 (proxy: +0.15)

**Decision:** The within-grade lift has faded — PRIME +6.9pts/z 1.9 → +2.7pts/z 0.9 (the 2026-06-15
baseline), SKIP +5.2/z 2.8 → +2.2/z 1.5. The widening gate (PRIME within-grade z ≥ 2) is missed.
The probability-side Δ shrank to −0.0001 Brier / +0.0074 AUC (proxy: −0.0010 / +0.0087).
**Verdict: keep the nudge DISABLED (`BLAST_MAX_DELTA = 0`).** Do not re-enable the ±4 nudge and do
not widen to ±6. The proxy oversold it. The logged-blast wiring is in place for the next window;
re-check again after ~2 more weeks of forward data.
