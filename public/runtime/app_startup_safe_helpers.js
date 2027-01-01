export function isTypingTargetRuntime(target) {
  return ["INPUT", "SELECT", "TEXTAREA"].includes(target?.tagName) || Boolean(target?.isContentEditable);
}

export function createShaderSwitchCpuFallbackMs({ headless = false, shellViewOnly = false } = {}) {
  return function shaderSwitchCpuFallbackMsRuntime() {
    if (headless) return 0;
    if (shellViewOnly) return 0;
    return 250;
  };
}

