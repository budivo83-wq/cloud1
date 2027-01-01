import assert from 'node:assert/strict';
import fs from 'node:fs';

const source = fs.readFileSync(new URL('../public/audio_analysis.js', import.meta.url), 'utf8');
const tempoStart = source.indexOf('function updateAutocorrelationTempo(');
const tempoEnd = source.indexOf('function updateValue(', tempoStart);
assert.ok(tempoStart >= 0 && tempoEnd > tempoStart, 'tempo tracker boundary must exist');
const tempo = source.slice(tempoStart, tempoEnd);

assert.match(source, /const TEMPO_MIN_BPM = 50/, 'tempo lower bound must be explicit');
assert.match(source, /const TEMPO_MAX_BPM = 220/, 'tempo upper bound must be explicit');
assert.match(source, /let tempoLockState = 'SEARCHING'/, 'tempo lock state must start in searching mode');
assert.match(tempo, /tempoLockState = .*'LOCKED'/, 'tempo tracker must expose a locked state');
assert.match(tempo, /tempoLockState = 'LOST'/, 'tempo tracker must expose a lost state');
assert.match(tempo, /tempoLockState = .*'RELOCKING'/, 'tempo tracker must expose relocking state');
assert.match(tempo, /tempoStableCount >= 3/, 'tempo must require repeated stable candidates before locking');
assert.match(source, /const normalizedInterval = normalizeTempoInterval\(interval\)/, 'event timing must share the same tempo normalization');
assert.match(source, /const predicted = lastBeatAt \+ steps \* beatPeriodMs/, 'locked beat must use predicted phase');
assert.match(source, /error \* 0\.18/, 'phase correction must be gradual');
assert.match(source, /tempoPhaseErrorMs/, 'phase error must be observable');

console.log('Audio tempo lock contract: PASS (unified range, confidence lock, loss/relock states, gradual phase correction).');
