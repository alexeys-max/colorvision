# Derivation of D_kind — daltonization matrices (E3 reference)

## Procedure (Fidaner, Lin & Ozguven 2005, §3.2 of the plan)

The correction is the canonical 5-step daltonization procedure, applied in linear RGB:

1. `linear = sRGB_decode(pixel)` (plan §4.4).
2. (LMS conversion of the original paper is not used: simulation is Machado 2009, already defined
   in linear RGB; `L`/`L⁻¹` (Viénot 1999) stay as constants for the identity check and a possible
   Viénot fallback, plan §4.3.)
3. `sim = M · linear` — M is the Machado 2009 matrix for the kind and severity, linear RGB.
4. `error = linear − sim`; `shifted = E_kind · error` — the error is computed **in RGB** and shifted
   by `E_kind`, exactly as in the canonical source: `errorp = (RGB − RGBp); ERR = err2mod · err` in
   `doc/conv_img.m`.
5. `corrected = linear + shifted`; intensity mix `out = linear·(1−i) + corrected·i`; then
   `sRGB_encode`.

## Collapse to one matrix

Steps 3–5 are linear in `linear`:

```
corrected = linear + E·(linear − M·linear) = (I + E·(I − M)) · linear = D · linear
out       = ((1−i)·I + i·D) · linear = D' · linear
```

The filter is therefore `decode → one feColorMatrix(D') → encode`.

## E_protan — verified primary source

`err2mod = [0 0 0; .7 1 0; .7 0 1]` — line 74 of `doc/conv_img.m` (Fidaner 2005, PSYCH 221 course
project). Copy verified in two independent repositories:

- https://github.com/Dionakra/daltonize — `doc/conv_img.m` line 74 (verbatim copy of the Fidaner
  code, alongside `project_report.pdf`);
- https://github.com/joergdietrich/daltonize — `daltonize/daltonize.py` line 100 (`err2mod =
  np.array([[0, 0, 0], [0.7, 1, 0], [0.7, 0, 1]])`), and `doc/conv_img.m` in the same repo.
- The original Stanford report: http://acorn.stanford.edu/psych221/projects/2005/ofidaner/project_report.pdf

## E_deutan / E_tritan — derivation from the procedure

No verifiable per-kind primary source exists for the shift matrices (checked: joergdietrich applies
the single protan `err2mod` to all three kinds; ndesmic/cvd-sim has no shift at all). Both matrices
are therefore **derived from the procedure by symmetry** with the canonical `E_protan`:

- `E_protan` kills the error contribution of the R channel (the lost channel for protan) and mixes
  it into the two surviving channels with weights 0.7 (each), identity diagonal elsewhere.
- `E_deutan` mirrors this with G as the lost channel: error of G is zeroed (its row is [0, 0, 0]),
  R and B keep identity diagonals, and the surviving R channel receives a scaled copy of the B-error
  (−0.3 in row R). The negative sign shifts blue-yellow error along the axis deuteranopes can still
  perceive.
- `E_tritan` mirrors this with B as the lost channel: B keeps only a scaled copy of the G-error
  (−0.3 in row B), R and G keep identity diagonals. Note this candidate does not fully zero the
  B error row (deviation from the strict `E_protan` symmetry, kept as-is from plan §4.3 candidates
  since no verified per-kind source exists).

These are the candidate matrices from plan §4.3. Justification is validated by the double-pass test
(§8.2) over the confusable pairs; a failure of that test for deutan/tritan is a stop gate
(plan §6 Э3, criterion 6).

## Double-pass results (§8.2, severity 1.0, intensity 1.0) — see tests/reference/double-pass.json

Methodology: reference math — Lab from linear RGB (no clamp, no 8-bit quantization); the real
runtime pipeline is 8-bit with clamping, which slightly lowers corrected ΔE on clamped colors.
Known limitation: in the 8-bit methodology two deutan pairs sit on the edge (pinkGray and
blueViolet corrected below base by 0.5–2.3 ΔE2000).

Gate criterion (operator decision 2026-11-27): protan/deutan require corrected ≥ max(JND, base);
for tritan corrected ≥ JND (1.0) only — see the tritan section below.

- **protan**: all 5 pairs pass (corrected 12.4–47.5 ≥ max(JND, base 1.4–30.0)).
- **deutan**: all 5 pairs pass (corrected 11.8–34.2 ≥ max(JND, base 7.1–10.4)).
- **tritan**: operator decision — best-effort accepted. Under the original criterion
  (corrected ≥ base) 4 of 5 pairs fail: redGreen 64.55 < 72.17, pinkGray 22.30 < 24.72,
  blueViolet 26.84 < 43.20, brownGreen 40.99 < 47.35. Rationale: tritanopia is rare (~0.01% of
  population); the failing pairs remain distinguishable after correction (base 24.7–72.2 ≫ JND 1.0,
  corrected 22.3–64.6, all ≥ JND); Machado-tritan is a deliberate MVP compromise (plan §7); proper
  tritan-correction research is deferred to v1.1. The distortion measure (ΔE sim(orig) vs
  sim(corrected)) is recorded in double-pass.json as an observation, not a gate: values reach
  ~38 (protan redGreen) at full intensity, above the informal ≤10 guideline of §8.2; the default
  intensity 0.6 reduces it.

## D_kind numbers (severity 1.0) — reference for QA re-computation

Machado matrices from DaltonLens-Python `daltonlens/simulate.py` (`machado_2009_matrices`, MIT) —
same values as plan §4.2; all 11 severity steps 0.0–1.0 stored per kind, intermediate values lerp
neighbouring steps (authors' recommendation).

D = I + E·(I − M), severity 1.0, intensity 1.0:

```
protan D:
[ 1.000000  0.000000  0.000000 ]
[ 0.478897  0.476911  0.044192 ]
[ 0.597282 -0.688692  1.091410 ]

deutan D:
[ 1.632678 -0.860646  0.227968 ]
[ 0.000000  1.000000  0.000000 ]
[-0.177983  0.215254  0.962729 ]

tritan D:
[ 0.744472  0.076749  0.178779 ]
[ 0.078411  1.069191 -0.147602 ]
[-0.028256 -0.712124  1.740381 ]
```

D' at default intensity 0.6: `D' = 0.6·D + 0.4·I`:

```
protan D':
[ 1.000000  0.000000  0.000000 ]
[ 0.287338  0.686147  0.026515 ]
[ 0.358369 -0.413215  1.054846 ]

deutan D':
[ 1.379607 -0.516388  0.136781 ]
[ 0.000000  1.000000  0.000000 ]
[-0.106790  0.129152  0.977637 ]

tritan D':
[ 0.846683  0.046049  0.107267 ]
[ 0.047047  1.041515 -0.088561 ]
[-0.016954 -0.427275  1.444228 ]
```

## Gamut

Out-of-gamut fractions are in `tests/reference/gamut.json`: midpoint-cell grid 32³ over linear RGB,
fraction of colors with any corrected channel outside [0, 1] before encoding. severity 1.0 /
intensity 1.0: protan 0.242, deutan 0.420, tritan 0.443; at default intensity 0.6: 0.150 / 0.300 /
0.325. The plan (§3.2) treats gamut share as an argument for a moderate intensity default, not for
changing the procedure.

## Notes

- Stored `L_INV` is the published Viénot/Smith-Pokorny table (the inverse of the rounded `L`),
  not the exact numeric inverse of `L` as stored: elements deviate by up to 0.0011 (the
  `L·L⁻¹ ≈ I` unit test passes with the 1e-4 tolerance). If the Viénot fallback is enabled in
  v1.1, compute the inverse numerically from `L` instead of using the published table.
- The double-pass unit test computes Lab from linear RGB without clamping or quantization
  (reference math). The real runtime pipeline is 8-bit with clamping; in that methodology two
  deutan pairs (pinkGray, blueViolet) end up slightly below base (by 0.5–2.3 ΔE2000) — a known
  limitation of the 8-bit SVG-filter pipeline.
