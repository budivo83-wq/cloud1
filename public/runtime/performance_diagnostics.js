const DEFAULT_FRAME_BUDGET_MS = 1000 / 60;
const DEFAULT_SAMPLE_EVERY = 64;
const STAGES = Object.freeze([
  "L1",
  "L2",
  "FX1",
  "FX2",
  "Blend",
  "Master FX",
  "Correction",
  "Mapping",
  "Output",
  "Preview"
]);

function safeNow(performanceRef) {
  try {
    return typeof performanceRef?.now === "function" ? performanceRef.now() : Date.now();
  } catch {
    return Date.now();
  }
}

function finite(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function round(value, decimals = 3) {
  const factor = 10 ** decimals;
  return Math.round(finite(value) * factor) / factor;
}

function createStageState() {
  return { calls: 0, sampledCalls: 0, sampledMs: 0, estimatedMs: 0, lastMs: 0, maxMs: 0 };
}

function createStageMap() {
  return Object.fromEntries(STAGES.map((stage) => [stage, createStageState()]));
}

function clone(value) {
  try {
    return JSON.parse(JSON.stringify(value));
  } catch {
    return value;
  }
}

/**
 * Low-overhead runtime profiler for the render/output hot path.
 * Stage timings use sparse sampling so diagnostics cannot turn into the FPS
 * problem they are intended to find.
 */
export function createPerformanceDiagnostics(options = {}) {
  const performanceRef = options.performanceRef || globalThis.performance;
  const windowRef = options.windowRef || (typeof window !== "undefined" ? window : null);
  const documentRef = options.documentRef || (typeof document !== "undefined" ? document : null);
  const sampleEvery = Math.max(1, Math.floor(finite(options.sampleEvery, DEFAULT_SAMPLE_EVERY)));
  const frameBudgetMs = Math.max(1, finite(options.frameBudgetMs, DEFAULT_FRAME_BUDGET_MS));
  const startedAt = safeNow(performanceRef);
  const stages = createStageMap();
  const memory = [];
  const recentFrames = [];
  const recentOutputs = [];
  let frameCount = 0;
  let droppedFrames = 0;
  let lateFrames = 0;
  let outputCount = 0;
  let outputDropped = 0;
  let transportSent = 0;
  let transportDropped = 0;
  let previewCount = 0;
  let longTasks = 0;
  let longTaskMs = 0;
  let lastFrame = null;
  let lastOutput = null;
  let observer = null;
  let memoryTimer = 0;

  function remember(list, item, limit = 120) {
    list.push(item);
    while (list.length > limit) list.shift();
  }

  function start(stage) {
    const key = STAGES.includes(stage) ? stage : String(stage || "unknown");
    const state = stages[key] || (stages[key] = createStageState());
    state.calls += 1;
    if (state.calls % sampleEvery !== 0) return null;
    return { key, startedAt: safeNow(performanceRef) };
  }

  function end(token) {
    if (!token) return 0;
    const state = stages[token.key] || (stages[token.key] = createStageState());
    const elapsed = Math.max(0, safeNow(performanceRef) - token.startedAt);
    state.sampledCalls += 1;
    state.sampledMs += elapsed;
    state.estimatedMs += elapsed * sampleEvery;
    state.lastMs = elapsed;
    state.maxMs = Math.max(state.maxMs, elapsed);
    return elapsed;
  }

  function measure(stage, callback) {
    const token = start(stage);
    try {
      return callback();
    } finally {
      end(token);
    }
  }

  function beginFrame(meta = {}) {
    return {
      frameId: finite(meta.frameId, 0),
      startedAt: safeNow(performanceRef),
      scheduledAt: finite(meta.scheduledAt, 0)
    };
  }

  function endFrame(token, meta = {}) {
    const finishedAt = safeNow(performanceRef);
    const renderMs = Math.max(0, finishedAt - finite(token?.startedAt, finishedAt));
    const lateByMs = Math.max(0, finite(meta.lateByMs, 0));
    const dropped = Math.max(0, Math.floor(finite(meta.dropped, 0)));
    const late = meta.late === true || lateByMs > frameBudgetMs;
    frameCount += 1;
    droppedFrames += dropped;
    if (late) lateFrames += 1;
    const sample = {
      frameId: finite(meta.frameId, token?.frameId || 0),
      renderer: String(meta.renderer || "cpu"),
      renderMs: round(renderMs),
      budgetMs: round(frameBudgetMs),
      budgetOverrunMs: round(Math.max(0, renderMs - frameBudgetMs)),
      lateByMs: round(lateByMs),
      dropped,
      late,
      at: finishedAt
    };
    lastFrame = sample;
    remember(recentFrames, sample);
    return sample;
  }

  function recordOutput(meta = {}) {
    const tickMs = Math.max(0, finite(meta.tickMs, 0));
    const dropped = Math.max(0, Math.floor(finite(meta.droppedDelta ?? meta.dropped, 0)));
    outputCount += 1;
    outputDropped += dropped;
    const sample = {
      frameId: finite(meta.frameId ?? meta.outputFrameId, 0),
      tickMs: round(tickMs),
      frameAgeMs: round(meta.frameAgeMs, 2),
      sendMs: round(meta.sendMs ?? meta.lastSendMs, 2),
      latencyMs: round(meta.latencyMs ?? meta.lastLatencyMs, 2),
      dropped,
      at: safeNow(performanceRef)
    };
    lastOutput = sample;
    remember(recentOutputs, sample);
    return sample;
  }

  function recordPreview(meta = {}) {
    previewCount += 1;
    return {
      previewCount,
      drawMs: round(meta.drawMs ?? meta.tickMs, 3),
      lateByMs: round(meta.lateByMs, 3),
      dropped: Math.max(0, Math.floor(finite(meta.dropped, 0))),
      at: safeNow(performanceRef)
    };
  }

  function recordTransport(meta = {}) {
    transportSent = Math.max(transportSent, Math.floor(finite(meta.sent, transportSent)));
    transportDropped = Math.max(transportDropped, Math.floor(finite(meta.dropped, transportDropped)));
    return { sent: transportSent, dropped: transportDropped };
  }

  function sampleMemory() {
    const memoryRef = performanceRef?.memory;
    if (!memoryRef) return null;
    const sample = {
      usedJSHeapSize: finite(memoryRef.usedJSHeapSize),
      totalJSHeapSize: finite(memoryRef.totalJSHeapSize),
      jsHeapSizeLimit: finite(memoryRef.jsHeapSizeLimit),
      at: safeNow(performanceRef)
    };
    remember(memory, sample, 60);
    return sample;
  }

  function observeLongTasks() {
    if (observer || typeof PerformanceObserver === "undefined") return false;
    try {
      observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const duration = Math.max(0, finite(entry.duration));
          longTasks += 1;
          longTaskMs += duration;
        }
      });
      observer.observe({ type: "longtask", buffered: true });
      return true;
    } catch {
      observer = null;
      return false;
    }
  }

  function stageSnapshot() {
    const result = {};
    for (const [name, state] of Object.entries(stages)) {
      const averageSampleMs = state.sampledCalls > 0 ? state.sampledMs / state.sampledCalls : 0;
      result[name] = {
        calls: state.calls,
        sampledCalls: state.sampledCalls,
        estimatedMs: round(state.estimatedMs),
        averageCallMs: round(averageSampleMs, 5),
        lastMs: round(state.lastMs, 5),
        maxMs: round(state.maxMs, 5)
      };
    }
    return result;
  }

  function snapshot() {
    const now = safeNow(performanceRef);
    const elapsedMs = Math.max(1, now - startedAt);
    const result = {
      version: "performance-diagnostics-v1",
      uptimeMs: Math.round(elapsedMs),
      frameBudgetMs: round(frameBudgetMs),
      targetFps: round(1000 / frameBudgetMs, 2),
      frames: frameCount,
      renderFps: round(frameCount * 1000 / elapsedMs, 2),
      droppedFrames,
      lateFrames,
      dropRatio: round(droppedFrames / Math.max(1, frameCount + droppedFrames), 6),
      outputFrames: outputCount,
      outputDropped,
      transportSent,
      transportDropped,
      previewFrames: previewCount,
      longTasks,
      longTaskMs: round(longTaskMs),
      memory: memory.length ? memory[memory.length - 1] : null,
      stages: stageSnapshot(),
      lastFrame: clone(lastFrame),
      lastOutput: clone(lastOutput),
      recentFrames: clone(recentFrames.slice(-30)),
      recentOutputs: clone(recentOutputs.slice(-30))
    };
    try { windowRef.__ledPerformanceDiagnostics = result; } catch {}
    return clone(result);
  }

  function exportJson() {
    return JSON.stringify(snapshot(), null, 2);
  }

  function benchmarkEffects({ effects = {}, iterations = 2000, input } = {}) {
    const count = Math.max(1, Math.min(100000, Math.floor(finite(iterations, 2000))));
    const results = {};
    for (const [name, effect] of Object.entries(effects || {})) {
      if (typeof effect !== "function") continue;
      const started = safeNow(performanceRef);
      let errors = 0;
      let value = input;
      for (let index = 0; index < count; index += 1) {
        try { value = effect(value, index); } catch { errors += 1; }
      }
      const elapsedMs = Math.max(0, safeNow(performanceRef) - started);
      results[name] = {
        iterations: count,
        elapsedMs: round(elapsedMs, 4),
        averageUs: round((elapsedMs * 1000) / count, 4),
        errors,
        lastResultType: typeof value
      };
    }
    const result = { version: "effect-benchmark-v1", iterations: count, results, at: Date.now() };
    try { windowRef.__ledEffectBenchmark = result; } catch {}
    return clone(result);
  }

  function dispose() {
    try { observer?.disconnect?.(); } catch {}
    observer = null;
    if (memoryTimer) clearInterval(memoryTimer);
    memoryTimer = 0;
  }

  observeLongTasks();
  sampleMemory();
  if (typeof globalThis.setInterval === "function") memoryTimer = globalThis.setInterval(sampleMemory, 1000);

  const api = {
    frameBudgetMs,
    start,
    end,
    measure,
    beginFrame,
    endFrame,
    recordOutput,
    recordPreview,
    recordTransport,
    sampleMemory,
    benchmarkEffects,
    snapshot,
    exportJson,
    dispose
  };
  try { windowRef.__ledPerformanceDiagnosticsApi = api; } catch {}
  return api;
}
