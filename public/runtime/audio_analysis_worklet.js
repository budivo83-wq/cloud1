class LedDjAudioAnalysisClockProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.samplesSinceTick = 0;
    this.samplesPerTick = sampleRate / 30;
  }

  process(inputs) {
    const input = inputs[0]?.[0];
    if (!input?.length) return true;
    this.samplesSinceTick += input.length;
    if (this.samplesSinceTick >= this.samplesPerTick) {
      this.samplesSinceTick %= this.samplesPerTick;
      this.port.postMessage({ type: "led-dj-audio-clock", at: currentTime });
    }
    return true;
  }
}

registerProcessor("led-dj-audio-analysis-clock", LedDjAudioAnalysisClockProcessor);
