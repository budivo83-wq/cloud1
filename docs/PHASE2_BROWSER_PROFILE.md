# Phase 2 browser profile: initial findings

## Scope

This phase tested the current working tree without changing runtime code. The
isolated server was started on port 3100, but the desktop Edge process could
not reach sandbox-local ports. The isolated server was stopped after testing.

## Results

### Basic preview

`test-pixel-preview-edge.mjs` passed for both preview backends:

- 2D: matrix `300x16`, scaled `1007x427`, gaps `0`;
- WebGL: matrix `300x16`, scaled `1007x427`, gaps `0`.

This confirms that the basic preview canvas path can render and resize.

### Full GPU scene smoke

`test-animation-webgl-edge.mjs --scene-smoke` timed out after reaching the
scene/transition validation path. The native-GPU retry produced these phases:

```text
boot
modules
thumbnails
fade-audio-pixels
timeout
```

The timeout occurs after the first fade/audio/pixel checks, while the runner
starts the larger equivalence and GPU compilation matrix. This is evidence of
a blocking or excessively large GPU preparation path, not a basic canvas
availability failure.

### Transition runner

The first run of `test-animation-webgl-transition-batch.mjs` and the transition
matrix failed before running the scene because the browser could not
dynamically import `gpu_renderer.js` from the temporary runner server.

The current `public/gpu_renderer.js` imports the new
`runtime/audio_router.js`, while the transition runner whitelist did not serve
that module. This was a test-harness/runtime dependency mismatch. The runner
was updated to serve `audio_router.js` and `audio_modulation_engine.js`.

After the repair:

- 3-bank transition batch passed: 7 sets in about 9.5 seconds;
- transition matrix passed: 4 sequential batches and 63 combinations;
- JavaScript check passed for 583 active files.

### Remaining smoke timeout

The smoke runner still times out after `fade-audio-pixels`, inside the larger
unpruned reference/equivalence stress section. This is separate from the
normal transition batch, which now passes. It should not be used as evidence
that every live transition freezes until that stress section is isolated or
bounded.

### Available live Edge instance

The already-open LED Dj live instance visibly reported `PREVIEW 60` and
`LIVE FPS 40` with output enabled. Its server ownership could not be proven
after the desktop browser window changed, so this is recorded as an observed
live symptom rather than a clean isolated benchmark.

## Diagnosis after phase 2

1. Basic preview rendering is not the primary failure.
2. The normal transition path passes after its test dependency mismatch was
   repaired.
3. The unpruned GPU equivalence stress section can exceed the smoke timeout.
4. The live output path is observably below the 60 FPS target in at least one
   running instance.

## Phase 2 exit condition

The next code change should be small and measurable: isolate or bound the
unpruned equivalence stress section, then profile the real output frame path.
The normal transition path is not to be redesigned until that output profile
identifies a production bottleneck.
