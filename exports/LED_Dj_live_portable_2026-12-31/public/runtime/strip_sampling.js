// LED centres fall halfway between shader samples when the two lengths
// have opposite parity. Rounding the origin would move the symmetry axis.
export function centeredStripStart(width, length) {
  return (width - length) / 2;
}

/**
 * Return the shader-space x sample for one physical pixel.
 *
 * The strip is centered on the virtual row first. Direction is applied to
 * the logical pixel index after centering, so reverse never moves the strip
 * away from the same center axis.
 */
export function stripSampleX(width, length, pixelIndex, direction = "forward") {
  const count = Math.max(1, Number(length) || 1);
  const index = Math.max(0, Number(pixelIndex) || 0);
  const logicalIndex = String(direction).toLowerCase() === "reverse"
    ? count - 1 - index
    : index;
  return centeredStripStart(width, count) + logicalIndex;
}

export function sampleStripChannel(frame, rowByte, width, x, channel) {
  const left = Math.floor(x);
  const offset = rowByte + left * 3 + channel;
  const a = left >= 0 && left < width ? frame[offset] || 0 : 0;
  if (left === x) return a;
  const b = left + 1 >= 0 && left + 1 < width ? frame[offset + 3] || 0 : 0;
  return (a + b + 1) >> 1;
}

export function sampleStripPixel(frame, rowByte, width, length, pixelIndex, direction = "forward") {
  const x = stripSampleX(width, length, pixelIndex, direction);
  return [0, 1, 2].map((channel) => sampleStripChannel(frame, rowByte, width, x, channel));
}
