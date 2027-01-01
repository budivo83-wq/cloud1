import { applySingleFxRuntime, applySingleFxRuntimeInto, prepareSingleFxRuntime, blendWithModeRuntime, blendWithModeRuntimeInto } from "../fx_controls.js";

export const FRAME_COMPOSER_VERSION = "3B-extracted";

export function createFrameComposer(deps) {
  const {
    clamp01,
    easeInOut,
    getBeatPosition,
    getLayerVisibility,
    getLayerColor,
    getLayerState,
    getLayerRuntime,
    getTransitions,
    getTransitionProgress,
    getState,
    getVisualTime = () => performance.now() / 1000,
    performanceDiagnostics = null
  } = deps;

  // A blend transition is constant for every pixel in one composed frame.
  // Cache its progress once per frame; the old path called performance.now(),
  // fetched state and evaluated easing for every pixel during a fade.
  let frameBlend = { initialized: false, state: null, transition: null, mode: null, progress: 1 };
  let frameLayerRuntime = null;
  let frameLayerStates = null;
  let frameLayerVisibility = null;
  let frameBeat = null;
  const transitionPreviousColor = [0, 0, 0];
  const transitionCurrentColor = [0, 0, 0];
  const fxRuntimeDeps = {
    clamp01,
    getBeatPosition: () => frameBeat == null ? getVisualTime() : frameBeat
  };
  // Cache profiler methods once. The wrappers are intentionally sparse, but
  // this keeps the diagnostics hook from repeatedly resolving object members
  // in the per-pixel compositor loop.
  const profileStart = performanceDiagnostics?.start;
  const profileEnd = performanceDiagnostics?.end;
  const blendRuntimeDeps = {
    clamp01,
    getBeatPosition: () => frameBeat == null ? getVisualTime() : frameBeat,
    state: null
  };

  function beginFrame() {
    frameLayerRuntime = getLayerRuntime();
    frameLayerRuntime?.beginFrame?.();
    const state = getState();
    // FX/blend animation uses a monotonic visual clock. Audio beat timing is
    // an input to Audio Router only and must not become an implicit clock.
    frameBeat = getVisualTime();
    frameLayerStates = {
      l1: getLayerState("l1"),
      l2: getLayerState("l2")
    };
    frameLayerVisibility = {
      l1: getLayerVisibility(frameLayerStates.l1),
      l2: getLayerVisibility(frameLayerStates.l2)
    };
    const transition = getTransitions()?.blend || null;
    const progress = transition ? getTransitionProgress(transition) : 1;
    frameBlend = {
      initialized: true,
      state,
      transition,
      mode: state?.blendMode,
      progress
    };
    blendRuntimeDeps.state = state;
  }

  function applyOutputCorrectionCore(color) {
    const layerRuntime = frameLayerRuntime || getLayerRuntime();
    return layerRuntime ? layerRuntime.applyOutputCorrection(color) : color;
  }

  function applyOutputCorrection(color) {
    const token = profileStart?.("Correction");
    try { return applyOutputCorrectionCore(color); } finally { profileEnd?.(token); }
  }

  function applyOutputCorrectionInPlaceCore(color, target) {
    const layerRuntime = frameLayerRuntime || getLayerRuntime();
    if (layerRuntime?.applyOutputCorrectionInPlace) {
      return layerRuntime.applyOutputCorrectionInPlace(color, target);
    }
    const corrected = layerRuntime ? layerRuntime.applyOutputCorrection(color) : color;
    target[0] = corrected[0];
    target[1] = corrected[1];
    target[2] = corrected[2];
    return target;
  }

  function applyOutputCorrectionInPlace(color, target) {
    const token = profileStart?.("Correction");
    try { return applyOutputCorrectionInPlaceCore(color, target); } finally { profileEnd?.(token); }
  }

  function renderPixelColorCore(layerKey, x, y, mix) {
    const layerState = frameLayerStates?.[layerKey] || getLayerState(layerKey);
    if (!layerState) return [0, 0, 0];
    const visibility = frameLayerVisibility?.[layerKey] ?? getLayerVisibility(layerState);
    const gain = visibility * mix * layerState.master;
    if (gain <= 0) return [0, 0, 0];
    const base = getLayerColor(layerKey, x, y);
    if (gain === 1) return base;
    return [base[0] * gain, base[1] * gain, base[2] * gain];
  }

  function renderPixelColor(layerKey, x, y, mix) {
    const token = profileStart?.(layerKey === "l2" ? "L2" : "L1");
    try { return renderPixelColorCore(layerKey, x, y, mix); } finally { profileEnd?.(token); }
  }

  // The CPU compositor already reuses scratch RGB buffers for FX and blend
  // stages. Keep layer sampling on the same allocation-free path; allocating
  // two short arrays per pixel otherwise dominates small LED frames.
  function renderPixelColorInPlaceCore(layerKey, x, y, mix, target) {
    const layerState = frameLayerStates?.[layerKey] || getLayerState(layerKey);
    if (!layerState) {
      target[0] = 0;
      target[1] = 0;
      target[2] = 0;
      return target;
    }
    const visibility = frameLayerVisibility?.[layerKey] ?? getLayerVisibility(layerState);
    const gain = visibility * mix * layerState.master;
    if (gain <= 0) {
      target[0] = 0;
      target[1] = 0;
      target[2] = 0;
      return target;
    }
    const base = getLayerColor(layerKey, x, y);
    target[0] = base[0] * gain;
    target[1] = base[1] * gain;
    target[2] = base[2] * gain;
    return target;
  }

  function renderPixelColorInPlace(layerKey, x, y, mix, target) {
    const token = profileStart?.(layerKey === "l2" ? "L2" : "L1");
    try { return renderPixelColorInPlaceCore(layerKey, x, y, mix, target); } finally { profileEnd?.(token); }
  }

  function applySingleFxCore(color, fx, x, y, phaseOffset) {
    return applySingleFxRuntime(fxRuntimeDeps, color, fx, x, y, phaseOffset);
  }

  function applySingleFx(color, fx, x, y, phaseOffset) {
    const stage = Number(phaseOffset) >= 2 ? "Master FX" : Number(phaseOffset) === 1 ? "FX2" : "FX1";
    const token = profileStart?.(stage);
    try { return applySingleFxCore(color, fx, x, y, phaseOffset); } finally { profileEnd?.(token); }
  }

  function applySingleFxInPlaceCore(color, fx, x, y, phaseOffset, target) {
    return applySingleFxRuntimeInto(fxRuntimeDeps, color, fx, x, y, phaseOffset, target);
  }

  function applySingleFxInPlace(color, fx, x, y, phaseOffset, target) {
    const stage = Number(phaseOffset) >= 2 ? "Master FX" : Number(phaseOffset) === 1 ? "FX2" : "FX1";
    const token = profileStart?.(stage);
    try { return applySingleFxInPlaceCore(color, fx, x, y, phaseOffset, target); } finally { profileEnd?.(token); }
  }

  function prepareSingleFx(fx, phaseOffset = 0) {
    return prepareSingleFxRuntime(fxRuntimeDeps, fx, phaseOffset);
  }

  function blendCore(a, b) {
    if (!frameBlend.initialized) beginFrame();
    const state = frameBlend.state;
    const transition = frameBlend.transition;
    const cachedProgress = frameBlend.progress;
    if (!transition) return blendWithMode(a, b, state.blendMode);

    const progress = cachedProgress;
    if (progress >= 1) return blendWithMode(a, b, state.blendMode);

    const previous = blendWithModeRuntimeInto(blendRuntimeDeps, a, b, transition.mode, transitionPreviousColor);
    const current = blendWithModeRuntimeInto(blendRuntimeDeps, a, b, state.blendMode, transitionCurrentColor);
    const amount = easeInOut(progress);
    const keep = 1 - amount;
    transitionPreviousColor[0] = previous[0] * keep + current[0] * amount;
    transitionPreviousColor[1] = previous[1] * keep + current[1] * amount;
    transitionPreviousColor[2] = previous[2] * keep + current[2] * amount;
    const transitioned = transitionPreviousColor;
    // A failed/empty previous blend result must not black out Pixel preview
    // while the GPU shader already has a valid current result.
    if ((current[0] > 0 || current[1] > 0 || current[2] > 0)
      && !(transitioned[0] > 0 || transitioned[1] > 0 || transitioned[2] > 0)) {
      return current;
    }
    return transitioned;
  }

  function blend(a, b) {
    const token = profileStart?.("Blend");
    try { return blendCore(a, b); } finally { profileEnd?.(token); }
  }

  function blendInPlaceCore(a, b, target) {
    if (!frameBlend.initialized) beginFrame();
    const state = frameBlend.state;
    const transition = frameBlend.transition;
    if (!transition || frameBlend.progress >= 1) {
      return blendWithModeRuntimeInto(blendRuntimeDeps, a, b, state.blendMode, target);
    }
    blendWithModeRuntimeInto(blendRuntimeDeps, a, b, transition.mode, transitionPreviousColor);
    blendWithModeRuntimeInto(blendRuntimeDeps, a, b, state.blendMode, transitionCurrentColor);
    const amount = easeInOut(frameBlend.progress);
    const keep = 1 - amount;
    target[0] = transitionPreviousColor[0] * keep + transitionCurrentColor[0] * amount;
    target[1] = transitionPreviousColor[1] * keep + transitionCurrentColor[1] * amount;
    target[2] = transitionPreviousColor[2] * keep + transitionCurrentColor[2] * amount;
    if ((transitionCurrentColor[0] > 0 || transitionCurrentColor[1] > 0 || transitionCurrentColor[2] > 0)
      && !(target[0] > 0 || target[1] > 0 || target[2] > 0)) {
      target[0] = transitionCurrentColor[0];
      target[1] = transitionCurrentColor[1];
      target[2] = transitionCurrentColor[2];
    }
    return target;
  }

  function blendInPlace(a, b, target) {
    const token = profileStart?.("Blend");
    try { return blendInPlaceCore(a, b, target); } finally { profileEnd?.(token); }
  }

  function blendWithMode(a, b, mode) {
    blendRuntimeDeps.state = frameBlend.initialized ? frameBlend.state : getState();
    return blendWithModeRuntime(blendRuntimeDeps, a, b, mode);
  }

  return {
    applyOutputCorrection,
    applyOutputCorrectionInPlace,
    // STEP38AA: the CPU compositor calls these once per LED pixel. Keep the
    // diagnostic wrappers above for external probes, but use the direct core
    // methods in the render loop so sparse profiling does not still pay for a
    // try/finally + optional profiler lookup on every pixel.
    applyOutputCorrectionInPlaceFast: applyOutputCorrectionInPlaceCore,
    renderPixelColor,
    renderPixelColorInPlace,
    renderPixelColorInPlaceFast: renderPixelColorInPlaceCore,
    applySingleFx,
    applySingleFxInPlace,
    applySingleFxInPlaceFast: applySingleFxInPlaceCore,
    prepareSingleFx,
    beginFrame,
    blend,
    blendInPlace,
    blendInPlaceFast: blendInPlaceCore,
    blendWithMode
  };
}
