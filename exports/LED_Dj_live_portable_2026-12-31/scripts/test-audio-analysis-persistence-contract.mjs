import assert from "node:assert/strict";
import fs from "node:fs";

const source = fs.readFileSync("public/audio_analysis.js", "utf8");
const worklet = fs.readFileSync("public/runtime/audio_analysis_worklet.js", "utf8");

assert.match(source, /audioContext\.audioWorklet\.addModule/);
assert.match(source, /led-dj-audio-analysis-clock/);
assert.match(source, /node\.port\.onmessage/);
assert.match(source, /paint\(now\)/);
assert.match(source, /if \(audioClockStarted\) analysisScheduler\.stop\(\)/);
assert.match(source, /else analysisScheduler\.start\(\)/);
assert.match(source, /document\.addEventListener\('visibilitychange'/);
assert.match(source, /resumeAudioContextIfNeeded/);
assert.match(source, /stopAudioClock\(\)/);
assert.match(worklet, /extends AudioWorkletProcessor/);
assert.match(worklet, /registerProcessor\("led-dj-audio-analysis-clock"/);
assert.match(worklet, /this\.port\.postMessage/);

console.log("Audio analysis persistence contract passed.");
