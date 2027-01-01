import assert from "node:assert/strict";
import {
  applySingleFxRuntime,
  applySingleFxRuntimeInto,
  prepareSingleFxRuntime
} from "../public/fx_controls.js";

const deps = {
  clamp01: (value) => Math.max(0, Math.min(1, value)),
  getBeatPosition: () => 1.234567
};
const color = [47.25, 118.5, 203.75];
const modes = ["pulse", "strobe", "shimmer", "spark", "gate", "wave", "crush", "invert", "strobeGate", "beatCut", "glitchMix"];

for (const mode of modes) {
  const fx = { mode, hold: true, amount: 0.63, rate: 0.72 };
  for (const phaseOffset of [0, 1, 2, 3]) {
    const prepared = prepareSingleFxRuntime(deps, fx, phaseOffset);
    const raw = applySingleFxRuntime(deps, color, fx, 17, 3, phaseOffset);
    const optimized = applySingleFxRuntime(deps, color, prepared, 17, 3, phaseOffset);
    assert.deepEqual(optimized, raw, `${mode} prepared output differs`);

    const rawTarget = [0, 0, 0];
    const optimizedTarget = [0, 0, 0];
    applySingleFxRuntimeInto(deps, color, fx, 17, 3, phaseOffset, rawTarget);
    applySingleFxRuntimeInto(deps, color, prepared, 17, 3, phaseOffset, optimizedTarget);
    assert.deepEqual(optimizedTarget, rawTarget, `${mode} in-place output differs`);
  }
}

console.log(`FX frame precompute contract: PASS (${modes.length} modes)`);
