import assert from "node:assert/strict";
import { createPerformanceDiagnostics } from "../public/runtime/performance_diagnostics.js";

let clock = 0;
const performanceRef = {
  now() {
    clock += 1;
    return clock;
  },
  memory: {
    usedJSHeapSize: 10,
    totalJSHeapSize: 20,
    jsHeapSizeLimit: 100
  }
};

const diagnostics = createPerformanceDiagnostics({
  performanceRef,
  windowRef: {},
  sampleEvery: 1,
  frameBudgetMs: 16.666
});

const frame = diagnostics.beginFrame({ frameId: 7 });
const token = diagnostics.start("L1");
diagnostics.end(token);
diagnostics.endFrame(frame, { frameId: 7, renderer: "cpu", lateByMs: 20, dropped: 1 });
diagnostics.recordPreview({ drawMs: 3, lateByMs: 2, dropped: 1 });
diagnostics.recordOutput({ frameId: 7, tickMs: 4, frameAgeMs: 5, dropped: 2 });
diagnostics.recordTransport({ sent: 9, dropped: 3 });

const benchmark = diagnostics.benchmarkEffects({
  iterations: 3,
  input: 1,
  effects: { increment: (value) => value + 1 }
});
const snapshot = diagnostics.snapshot();

assert.equal(snapshot.version, "performance-diagnostics-v1");
assert.equal(snapshot.frames, 1);
assert.equal(snapshot.droppedFrames, 1);
assert.equal(snapshot.lateFrames, 1);
assert.equal(snapshot.outputFrames, 1);
assert.equal(snapshot.outputDropped, 2);
assert.equal(snapshot.transportSent, 9);
assert.equal(snapshot.transportDropped, 3);
assert.equal(snapshot.previewFrames, 1);
assert.equal(snapshot.stages.L1.calls, 1);
assert.equal(benchmark.results.increment.iterations, 3);
assert.equal(benchmark.results.increment.errors, 0);

diagnostics.dispose();
console.log("performance diagnostics contract: ok");
