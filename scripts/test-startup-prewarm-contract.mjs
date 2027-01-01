import assert from "node:assert/strict";
import fs from "node:fs";
import { runStartupWarmupFlow } from "../public/runtime/startup_warmup.js";

const read = (file) => fs.readFileSync(file, "utf8");
const startup = read("public/runtime/startup_warmup.js");
const preloadManager = read("public/runtime/shader_preload_manager.js");
const startupFlow = read("public/runtime/app_startup_flow.js");
const queue = read("public/runtime/gpu_warmup_queue.js");
const app = read("public/app.js");

assert.match(startup, /Thumbnail readiness is part of the normal desktop startup contract/);
assert.match(startup, /if \(!embeddedRuntime\)/);
assert.match(startup, /The shell view does not own hardware output/);
assert.match(startup, /safeAwait\("shell module cache", preloadShellViewStartup\)/);
assert.match(startup, /safeAwait\("shell thumbnail cache", safePreloadThumbnailCache\)/);
assert.doesNotMatch(startup, /startupThumbPreload === true && !skipStartupLoading && !embeddedRuntime/);
assert.match(queue, /isTransitionActive = \(\) => false/);
assert.match(queue, /if \(gpuWarmupQueue\.length && isTransitionActive\(\)\)/);
assert.match(queue, /setTimeout\(processGpuWarmupQueue, 180\)/);
assert.match(fs.readFileSync("public/runtime/app_runtime_constants.js", "utf8"), /GPU_PREWARM_DEFAULT_YIELD_MS = 16/);
assert.match(fs.readFileSync("public/runtime/app_startup_flow.js", "utf8"), /compile:\s*true/);
assert.match(fs.readFileSync("public/runtime/app_startup_flow.js", "utf8"), /compilePreviewShaders:\s*true/);
assert.match(fs.readFileSync("public/runtime/startup_warmup.js", "utf8"), /await safeAwait\("full startup preload"/);
assert.match(preloadManager, /yieldMs: 32/);
assert.doesNotMatch(preloadManager, /maxPairCount:\s*\d+/);
assert.match(preloadManager, /complete bank matrix/);
assert.match(startupFlow, /Never synchronously compile WebGL on the headless loading path/);
assert.match(fs.readFileSync("public/runtime/startup_sequence.js", "utf8"), /const awaitStartupPaint = \(\) => new Promise/);
assert.match(fs.readFileSync("public/runtime/startup_sequence.js", "utf8"), /await awaitStartupPaint\(\)/);
assert.doesNotMatch(fs.readFileSync("public/runtime/startup_sequence.js", "utf8"), /await new Promise\(\(resolve\) => requestAnimationFrame/);
assert.match(preloadManager, /Compiling preview shaders \$\{done\}\/\$\{total\}/);
assert.match(app, /isTransitionActive: \(\) => Object\.values\(transitions\)\.some\(\(entry\) =>/);
assert.match(fs.readFileSync("public/runtime/startup_sequence.js", "utf8"), /timed out after \$\{timeoutMs\}/);
assert.match(fs.readFileSync("public/runtime/startup_sequence.js", "utf8"), /awaitStartupStep\(loadSelectedModules\(\)/);
assert.doesNotMatch(fs.readFileSync("public/runtime/startup_sequence.js", "utf8"), /warmInitialSceneWhenIdle/);
assert.doesNotMatch(fs.readFileSync("public/runtime/startup_sequence.js", "utf8"), /setTimeout\(warmInitialSceneWhenIdle, 3000\)/);

async function runWarmup({ outputActive, shellViewOnly, strictStartupPrewarm = false, pathname = "/index.html" }) {
  const calls = { thumbnails: 0, shaders: 0, fullPrewarm: 0 };
  const windowRef = {
    __ledOutputPipelineStatus: { enabled: outputActive },
    location: { pathname },
    setTimeout(callback) {
      callback();
      return 1;
    }
  };
  await runStartupWarmupFlow({
    runtimeProfile: { startupThumbPreload: true },
    headless: false,
    shellViewOnly,
    skipStartupLoading: false,
    strictStartupPrewarm,
    embeddedRuntime: false,
    startupStep() {},
    preloadShellViewStartup: async () => {},
    preloadThumbnailCache: async () => { calls.thumbnails += 1; },
    preloadNeighborShaders: () => { calls.shaders += 1; },
    warmupStoredShaderScenes: async () => { calls.shaders += 1; },
    warmupStoredShaderModules: async () => { calls.shaders += 1; },
    preloadEverythingForStartup: async () => { calls.fullPrewarm += 1; },
    lists: {},
    state: {},
    windowRef
  });
  return calls;
}

assert.equal((await runWarmup({ outputActive: true, shellViewOnly: true })).thumbnails, 0);
assert.equal((await runWarmup({ outputActive: false, shellViewOnly: true })).thumbnails, 1);
assert.equal((await runWarmup({ outputActive: false, shellViewOnly: true, pathname: "/settings.html" })).fullPrewarm, 0);
assert.equal((await runWarmup({ outputActive: false, shellViewOnly: true, pathname: "/shadertoy.html" })).fullPrewarm, 1);
assert.deepEqual(
  await runWarmup({ outputActive: true, shellViewOnly: false, strictStartupPrewarm: true }),
  { thumbnails: 0, shaders: 4, fullPrewarm: 1 }
);

const transitionCalls = { shaders: 0 };
const deferredCallbacks = [];
let transitionActive = true;
await runStartupWarmupFlow({
  runtimeProfile: { startupThumbPreload: false },
  headless: false,
  shellViewOnly: false,
  skipStartupLoading: false,
  strictStartupPrewarm: false,
  embeddedRuntime: false,
  startupStep() {},
  preloadThumbnailCache: async () => {},
  preloadNeighborShaders: () => { transitionCalls.shaders += 1; },
  warmupStoredShaderScenes: async () => { transitionCalls.shaders += 1; },
  warmupStoredShaderModules: async () => { transitionCalls.shaders += 1; },
  preloadEverythingForStartup: async () => {},
  lists: {},
  state: {},
  isTransitionActive: () => transitionActive,
  windowRef: {
    setTimeout(callback) {
      deferredCallbacks.push(callback);
      return deferredCallbacks.length;
    }
  }
});
assert.equal(transitionCalls.shaders, 0);
transitionActive = false;
for (const callback of deferredCallbacks.splice(0)) callback();
await Promise.resolve();
await Promise.resolve();
assert.equal(transitionCalls.shaders, 2);

console.log("Startup preload contract passed (modules and GPU programs load before READY).");
