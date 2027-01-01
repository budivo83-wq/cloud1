import assert from 'node:assert/strict';
import fs from 'node:fs';

const source = fs.readFileSync(new URL('../public/audio_analysis.js', import.meta.url), 'utf8');
const paintStart = source.indexOf('function paint(now)');
const paintEnd = source.indexOf('function renderAudioMeters(', paintStart);
assert.ok(paintStart >= 0 && paintEnd > paintStart, 'paint boundary must exist');
const paint = source.slice(paintStart, paintEnd);

assert.match(source, /option value="auto" selected>Auto · 2048\/4096/, 'audio quality must expose adaptive mode');
assert.match(source, /let analysisQualityMode = 'auto'/, 'adaptive quality must be the default mode');
assert.match(source, /function applyAnalysisFftSize\(nextSize/, 'FFT changes must use one buffer-safe helper');
assert.match(source, /function updateAdaptiveAnalysisQuality\(now, analysisCost\)/, 'adaptive quality must use measured analysis cost');
assert.match(source, /analysisCostEma > 7\.5/, 'adaptive quality must shed FFT load above the high-cost threshold');
assert.match(source, /analysisCostEma < 3\.2/, 'adaptive quality must restore detail below the low-cost threshold');
assert.match(source, /analysisCostHighFrames >= 45/, 'high-cost switching must be hysteresis protected');
assert.match(source, /analysisCostLowFrames >= 150/, 'low-cost switching must be hysteresis protected');
assert.match(source, /spectrumWarmupFrames = 1/, 'FFT changes must warm the spectrum without a false flux spike');
assert.match(paint, /if \(isAudioUiVisible\(\)\) renderAudioWaveform\(\)/, 'hidden analysis must skip waveform rendering');
assert.match(paint, /const analysisCost = performance\.now\(\) - analysisStartedAt/, 'paint must measure analysis cost once');
assert.match(paint, /updateAdaptiveAnalysisQuality\(now, analysisCost\)/, 'paint must feed cost into adaptive quality');

console.log('Audio adaptive quality contract: PASS (auto FFT hysteresis, safe buffer rebuild, hidden UI-free analysis).');
