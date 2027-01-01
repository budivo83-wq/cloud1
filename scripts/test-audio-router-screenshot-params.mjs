import assert from 'node:assert/strict';
import fs from 'node:fs';

const router = await import('../public/runtime/audio_router.js');
const audioAnalysis = fs.readFileSync('public/audio_analysis.js', 'utf8');
const quickStep = fs.readFileSync('public/runtime/quick_step_automator.js', 'utf8');
const orchestration = fs.readFileSync('public/runtime/gpu_scene_orchestration.js', 'utf8');
const renderer = fs.readFileSync('public/gpu_renderer.js', 'utf8');
const audioFrame = fs.readFileSync('public/runtime/audio_frame.js', 'utf8');

const screenshotSources = [
  'bass', 'mid', 'treble', 'energy', 'groove', 'kick', 'snare', 'hihat',
  'beatPulse', 'onset', 'impact', 'drop', 'downbeat', 'brightness', 'air',
  'spectralFlux', 'lowAttack', 'highAttack', 'clap', 'tom', 'vocal', 'motion',
  'pulse', 'beatPhase', 'barPhase', 'confidence', 'bpm'
];
const screenshotTargets = [
  'shaderParam0', 'shaderParam1', 'shaderParam2', 'shaderParam3', 'master',
  'l1Level', 'l2Level', 'crossfader', 'fx1Amount', 'fx1Rate', 'fx2Amount',
  'fx2Rate', 'masterFxAmount', 'masterFxRate', 'allowDropScenes', 'stepDensity'
];

const sourceKeys = router.AUDIO_ROUTER_SOURCES.map(([key]) => key);
const targetKeys = router.AUDIO_ROUTER_TARGETS.map(([key]) => key);
assert.deepEqual(sourceKeys, screenshotSources, 'Audio Router sources differ from the screenshot list');
assert.deepEqual(targetKeys, screenshotTargets, 'Audio Router targets differ from the screenshot list');

for (const key of screenshotSources) {
  const fieldPattern = new RegExp(`\\b${key}\\s*(?::|,)`);
  assert.match(audioAnalysis, fieldPattern, `${key} is not published by the analysis bridge`);
}
assert.match(audioAnalysis, /beatPulse:\s*clamp01\(signals\.beatPulse\)/, 'Beat pulse is not published as its own signal');
assert.match(audioAnalysis, /onset,/, 'Onset is not published as its own signal');

for (const key of ['shaderParam0', 'shaderParam1', 'shaderParam2', 'shaderParam3']) {
  assert.match(renderer, new RegExp(`shaderTargets\\.${key}`), `${key} has no GPU uniform consumer`);
}
assert.match(orchestration, /masterMultiplier/, 'Master has no output multiplier consumer');
for (const key of ['l1Level', 'l2Level', 'crossfader', 'fx1Amount', 'fx1Rate', 'fx2Amount', 'fx2Rate', 'masterFxAmount', 'masterFxRate']) {
  assert.match(orchestration, new RegExp(key), `${key} has no scene orchestration consumer`);
}
assert.match(audioFrame, /allowDropScenes/, 'Allow drop scenes is missing from the shared audio frame');
assert.match(quickStep, /allowDropScenes/, 'Allow drop scenes has no sequencer consumer');
assert.match(quickStep, /const isDropMoment = allowDropScenes/, 'Allow drop scenes does not gate generated drop moments');
assert.match(quickStep, /stepDensity/, 'StepSeq density has no sequencer consumer');

// Every source must produce a non-zero route contribution when the bridge is
// populated with a representative signal. BPM is supplied in native units.
const sourceAudio = Object.fromEntries(screenshotSources.map(key => [key, key === 'bpm' ? 120 : 1]));
const trace = router.getAudioRouterRouteTrace(sourceAudio, {}, {
  active: true,
  routes: screenshotSources.map(source => ({ source, target: 'shaderParam0', mode: 'add', amount: 1, curve: 'linear', enabled: true }))
});
assert.equal(trace.length, screenshotSources.length, 'not every screenshot source reaches the router');
for (const entry of trace) assert.ok(entry.input > 0 && entry.contribution > 0, `${entry.source} has no usable route contribution`);

console.log(`Audio Router screenshot params: PASS (${screenshotSources.length} sources, ${screenshotTargets.length} targets, bridge and consumers checked).`);
