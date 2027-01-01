import assert from 'node:assert/strict';
import fs from 'node:fs';

const app = fs.readFileSync('public/app.js', 'utf8');
const bindings = fs.readFileSync('public/ui_bindings.js', 'utf8');
const layerRuntime = fs.readFileSync('public/layer_runtime.js', 'utf8');
const bpmEngine = await import('../public/bpm_engine.js');

assert.match(app, /const audioBpmEnabled = \(\) => state\.bpmSource === "audio"/, 'Audio BPM is not controlled by BPM SOURCE');
assert.doesNotMatch(app, /audioBpmRouteEnabled/, 'Audio BPM still depends on an Audio Router quantize route');
assert.match(bindings, /state\.performanceBlackout = next/, 'BLACKOUT has no persistent render-time hold state');
assert.match(bindings, /setPerformanceBlackout\(true\)[\s\S]*setPerformanceBlackout\(false\)/, 'BLACKOUT has no release path');
assert.match(layerRuntime, /if \(state\.performanceBlackout\) return 0/, 'GPU/CPU layer visibility ignores BLACKOUT hold state');

const state = { bpm: 120, manualBpm: 120, bpmSource: 'audio', beat: { resetId: 0 } };
let synced = 0;
const engine = bpmEngine.createBpmEngine({
  state,
  getBeatStartedAt: () => 0,
  setBeatStartedAt: () => {},
  getLastBeatResetId: () => 0,
  setLastBeatResetId: () => {},
  getLastTap: () => 0,
  setLastTap: () => {},
  syncControls: () => { synced += 1; },
  commitState: () => {}
});
assert.equal(engine.setAudioBpm(128, 1), true, 'Audio BPM cannot update when source is AUDIO');
assert.equal(state.bpm, 128, 'Audio BPM did not reach the transport state');
assert.equal(engine.setAudioBpm(87.3, 0.27, false), false, 'Candidate Audio Analysis BPM must not drive the transport');
assert.equal(state.bpm, 128, 'Candidate Audio Analysis BPM changed the transport');
assert.equal(engine.setAudioBpm(87.3, 0.8, true), true, 'Locked Audio Analysis BPM must reach the transport');
assert.equal(state.bpm, 87.3, 'Locked Audio Analysis BPM did not reach the transport');
state.bpmSource = 'manual';
assert.equal(engine.setAudioBpm(132, 1), false, 'Manual source still accepts Audio BPM');
assert.equal(state.bpm, 87.3, 'Manual source was unexpectedly changed by Audio BPM');
assert.ok(synced > 0, 'Audio BPM update did not refresh controls');

console.log('BPM source + BLACKOUT pad contract: PASS');
