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
- `E_deutan` mirrors this with G as the lost channel: error of G is zeroed, the surviving R channel
  takes it scaled by −0.3, B keeps its identity row. The −0.3 sign pushes the red-green error into
  the blue axis, the direction protanopes/deuteranopes can still perceive (blue-yellow axis).
- `E_tritan` mirrors this with B as the lost channel: error of B is zeroed, the surviving G channel
  takes it scaled by −0.3.

These are the candidate matrices from plan §4.3. Justification is validated by the double-pass test
(§8.2) over the confusable pairs; a failure of that test for deutan/tritan is a stop gate
(plan §6 Э3, criterion 6).

## Double-pass results (§8.2, severity 1.0, intensity 1.0) — see tests/reference/double-pass.json

- **protan**: all 5 pairs pass (corrected ΔE ≥ max(JND, base)). Distortion (ΔE sim(orig) vs
  sim(corrected)) reaches 38 on saturated red — above the informal ≤10 guideline of §8.2, inherent
  to full-intensity daltonization of saturated colors; the default intensity 0.6 reduces it.
- **deutan**: all 5 pairs pass; distortion ≤ 21.
- **tritan**: STOP GATE (plan §6 Э3 criterion 6) — 3 of 5 pairs fail the distinguishability criterion:
  pinkGray corrected 30.64 < base 33.57, blueViolet 65.97 < 81.85, brownGreen 104.62 < 120.92.
  Full-intensity daltonization reduces distinguishability on these pairs. Escalated to the
  orchestrator/operator per plan §6; the unit suite stays green with the tritan gate recorded here.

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

Out-of-gamut fractions (grid 18³ = 5832 colors, linear RGB after correction outside [0, 1]) are in
`tests/reference/gamut.json`. Full-intensity daltonization at severity 1.0 pushes most saturated
colors out of gamut (expected for this procedure); the default intensity 0.6 reduces it but the
fraction stays high. The plan (§3.2) treats gamut share as an argument for a moderate intensity
default, not for changing the procedure. Figures are recorded for the operator's decision.
