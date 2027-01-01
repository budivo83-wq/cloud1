import assert from "node:assert/strict";
import { createLayerRuntime } from "../public/layer_runtime.js";

globalThis.document = {};
const clamp01 = value => Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
const runtime = createLayerRuntime({
  state: { master: 1 },
  settings: { brightnessLimit: 1, gamma: 1, contrast: 1 },
  clamp01,
  clamp: value => Math.max(0, Math.min(255, Number.isFinite(value) ? value : 0)),
  WRef: () => 1,
  HRef: () => 1,
  tRef: () => 0,
  RAW_PREVIEW_FPS: 30
});

assert.deepEqual(runtime.applyOutputCorrection([0, 128, 255]), [0, 128, 255]);
assert.deepEqual(runtime.applyOutputCorrection([-10, 300, Infinity]), [0, 255, 0]);
const target = [0, 0, 0];
assert.equal(runtime.applyOutputCorrectionInPlace([NaN, 300, -5], target), target);
assert.deepEqual(target, [0, 255, 0]);

const contrasted = createLayerRuntime({
  state: { master: 1 },
  settings: { brightnessLimit: 1, gamma: 1, contrast: 1.35 },
  clamp01,
  clamp: value => Math.max(0, Math.min(255, Number.isFinite(value) ? value : 0)),
  WRef: () => 1,
  HRef: () => 1,
  tRef: () => 0,
  RAW_PREVIEW_FPS: 30
});
const expectedContrast = value => Math.max(0, Math.min(255,
  (((value / 255 - 0.5) * 1.35 + 0.5) * 255) | 0));
assert.deepEqual(contrasted.applyOutputCorrection([64, 128, 192]), [
  expectedContrast(64), expectedContrast(128), expectedContrast(192)
]);

console.log("Output correction contract: PASS (RGB clamp + GPU-order contrast/gamma parity).");
