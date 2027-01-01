import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync('public/settings.js', 'utf8');
const start = source.indexOf('function syncArtNetTargetIpIntoMapping(');
const end = source.indexOf('const ARTNET_PRESETS', start);
assert.ok(start >= 0 && end > start, 'mapping target preservation helper must exist');

let mapping = {
  version: 2,
  segments: [
    { id: 'strip_1', physical: { output: 'artnet', outputIp: '192.168.1.30', targetIp: '192.168.1.30', artnetPort: 6454, targetPort: 6454 } },
    { id: 'strip_2', physical: { output: 'artnet', outputIp: '192.168.1.31', targetIp: '192.168.1.31', artnetPort: 6454, targetPort: 6454 } },
    { id: 'preview', physical: { output: 'preview' } }
  ]
};
const state = {
  artnetMultiOutRoutes: JSON.stringify([
    { strip: 0, from: 0, count: 300, ip: '192.168.1.30', port: 6454 },
    { strip: 1, from: 0, count: 300, ip: '192.168.1.31', port: 6454 }
  ]),
  artnetMultiOutDefaultIp: '',
  artnetPort: 6454
};
let saveCount = 0;
const context = vm.createContext({
  state,
  ARTNET_STANDARD_PORT38A: 6454,
  localStorage: {},
  document: { activeElement: null },
  $: () => null,
  safeJsonParse: (raw, fallback = {}) => { try { return JSON.parse(raw); } catch { return fallback; } },
  loadMappingV2: () => mapping,
  saveMappingV2: (next) => { saveCount += 1; mapping = next; return next; },
  mappingV2ToLegacyExport: (next) => next,
  saveMultiOutConfig: () => {}
});
vm.runInContext(source.slice(start, end), context);

context.syncArtNetTargetIpIntoMapping('192.168.1.50', 6454);
assert.deepEqual(
  mapping.segments.filter((segment) => segment.physical.output === 'artnet').map((segment) => segment.physical.outputIp),
  ['192.168.1.30', '192.168.1.31'],
  'opening Settings must preserve per-strip Art-Net IPs'
);
const routes = JSON.parse(state.artnetMultiOutRoutes);
assert.deepEqual(routes.map((route) => route.ip), ['192.168.1.30', '192.168.1.31'], 'Settings must preserve Multi-Out route IPs');

mapping = { version: 2, segments: [{ id: 'missing', physical: { output: 'artnet' } }] };
state.artnetMultiOutRoutes = '';
context.syncArtNetTargetIpIntoMapping('192.168.1.50', 6454);
assert.equal(mapping.segments[0].physical.outputIp, '192.168.1.50', 'missing Art-Net IP should use the configured default');
assert.equal(saveCount, 1, 'only a missing target should cause a mapping write');

console.log('Settings mapping preservation: PASS (per-strip and multi-output IPs survive Settings reload).');
