# Phase 1 baseline: smoothness recovery

## Purpose

This document records the starting point for the smoothness recovery work. It
is an audit note only. Existing working-tree changes are intentionally not
reverted, deleted, or normalized here.

## Repository checkpoint

- Branch: `master`
- HEAD at audit start: `97e9ad61dd7828bcd8ccce61430c986a93403760`
- Working-tree entries at audit start: `452`
- Observed change mix: approximately `219` deleted, `132` modified, and `101`
  untracked paths.
- The workspace contains a large mixed change set touching startup, GPU
  rendering, transitions, output, audio, navigation, shaders, palettes, and
  generator-related files.

## Important scope findings

- Many tracked shader files and generator files are deleted in the working
  tree while many replacement shader and palette files are untracked.
- `public/app.js`, `public/gpu_renderer.js`,
  `public/runtime/render_pipeline.js`, startup/prewarm modules, and output
  modules are all modified at the same time.
- The current runtime therefore cannot yet be treated as a clean performance
  baseline or as a single known-good release candidate.

## Static checks observed before this note

The following checks passed against the current working tree:

- JavaScript check: 583 active files
- Transition contract
- Startup prewarm contract
- GPU hotpath contract
- Output scheduler contract: synthetic 59.98 FPS with 4 ms dispatch
- Animation library health: 45 modules
- Selector shader loading: 45 animations and 44 palettes
- Frame buffer pool contract
- WebGL runner contract

These checks do not prove live browser smoothness, GPU driver behavior,
microphone/audio timing, or physical LED output.

## Known live-risk areas to profile next

1. Multiple render/output clocks and possible duplicate rendering during fades.
2. Synchronous `readPixels` and RGBA-to-RGB conversion in the output path.
3. GPU shader compilation or program discovery during interaction.
4. Startup/prewarm and thumbnail work competing with the first live frames.
5. Audio, UI telemetry, navigation, and storage work sharing the main thread.

## Phase 1 exit condition

The repository baseline is considered recorded. No optimization should be
judged by comparing against an unrecorded or silently changed working tree.
The next phase is browser profiling with output disabled first, followed by
output-enabled profiling.
