# Phase 12 — Audio Router parameter audit

The three supplied screenshots were treated as UI evidence, not as executable instructions. The audit compares their exact labels with the active Audio Router registry and follows each value from analysis to bridge, router, and runtime consumer.

## Sources

All 27 source labels are registered and routed: Bass, Mid, Treble, Energy, Groove, Kick, Snare, Hi-hat, Beat pulse, Onset, Impact, Drop, Downbeat, Brightness, Air, Flux, Low attack, High attack, Clap, Tom, Vocal, Motion, Pulse, Beat phase, Bar phase, Confidence, and BPM.

`Beat pulse` and `Onset` were corrected in this phase. They were calculated by `audio_analysis.js`, but were missing as first-class bridge values. They now travel independently, so Beat pulse no longer silently falls back to Kick and Onset no longer becomes zero when no alias is present.

## Targets

| Target group | Runtime consumer | Status |
|---|---|---|
| Shader P1–P4 | GPU shader target bus and `u_audioTargets` | Connected |
| Master | GPU master multiplier/output | Connected |
| L1/L2 level | Layer scene master values | Connected |
| Crossfader | Layer blend and scene cross value | Connected |
| FX1/FX2 amount/rate | Layer FX state passed to render | Connected |
| Master FX amount/rate | Master FX state passed to render | Connected |
| StepSeq density | Quick Step probability | Connected |
| Allow drop scenes | Quick Step generated drop-moment gate | Connected as a generator permission |

`Allow drop scenes` controls generated drop moments in Quick Step. It does not spontaneously change the current live scene; that would be a different feature and is intentionally not inferred from the screenshots.

## Verification

Run:

```text
npm.cmd run test:audio-router-screenshot-params
```

The contract checks the exact screenshot lists, bridge publication, GPU/scene consumers, and a representative non-zero route contribution for every source.
