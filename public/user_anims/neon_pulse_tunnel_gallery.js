// LED Dj Live - Neon Pulse Tunnel
// Standalone JavaScript animation for the Gallery editor.
// Contract: render(x, y, t, p) -> [r, g, b] in the range 0..1.

export const meta = {
  id: 'neon_pulse_tunnel_gallery',
  name: 'Neon Pulse Tunnel',
  description: 'Rotating neon tunnel with rings, rays and beat-like pulses.',
  params: ['Scale', 'Speed', 'Shape', 'Intensity']
};

const clamp01 = (v) => Math.max(0, Math.min(1, v));

function palette(t) {
  const tau = Math.PI * 2;
  return [
    0.08 + 0.55 * (0.5 + 0.5 * Math.cos(tau * (t + 0.00))),
    0.02 + 0.42 * (0.5 + 0.5 * Math.cos(tau * (t + 0.22))),
    0.16 + 0.75 * (0.5 + 0.5 * Math.cos(tau * (t + 0.55)))
  ];
}

export function render(x, y, t, p = []) {
  const scale = clamp01(p[0] ?? 0.55);
  const speed = clamp01(p[1] ?? 0.60);
  const shape = clamp01(p[2] ?? 0.55);
  const intensity = clamp01(p[3] ?? 0.85);

  let qx = (x - 0.5) * 2.0;
  let qy = (y - 0.5) * 2.0;
  const aspect = 1.65;
  qx *= aspect;

  const time = t * (0.35 + speed * 1.45);
  const r = Math.hypot(qx, qy) + 0.002;
  let a = Math.atan2(qy, qx);

  // Rotating/twisting tunnel.
  a += Math.sin(r * (4.0 + scale * 8.0) - time * 1.8) * (0.18 + shape * 0.5);
  const depth = 1.0 / r + time * (2.0 + scale * 2.5);

  const pulse = Math.pow(0.5 + 0.5 * Math.sin(time * 3.2), 8.0);
  const pulse2 = Math.pow(0.5 + 0.5 * Math.sin(time * 1.6 + 1.4), 5.0);

  // Bright rings moving through the tunnel.
  let ring = Math.abs((depth * (0.12 + scale * 0.12)) % 1.0 - 0.5);
  ring = 1.0 - Math.min(1.0, ring * (24.0 + intensity * 38.0));
  ring = Math.max(0, ring) * (0.35 + pulse * 1.9);

  // Radial neon rays and spiral lattice.
  const rays = Math.pow(Math.max(0, Math.cos(a * (7.0 + shape * 18.0) + time * 1.7)), 14.0);
  const spiralA = Math.sin(a * (5.0 + shape * 12.0) + depth * 0.75 - time * 2.0);
  const spiralB = Math.sin(a * (11.0 + scale * 18.0) - depth * 0.32 + time * 1.3);
  const spiral = Math.pow(Math.max(0, 1.0 - Math.abs(spiralA * spiralB)), 7.0);

  const core = Math.exp(-r * (6.0 - pulse * 2.5)) * (0.22 + pulse * 1.15);
  const edgeGlow = Math.exp(-Math.abs(r - (0.32 + pulse2 * 0.12)) * 18.0) * (0.2 + pulse2);
  const vignette = Math.max(0, 1.0 - Math.min(1, Math.pow(r * 0.58, 1.8)));

  const energy = (ring + spiral * (0.35 + pulse2) + rays * (0.25 + pulse2) + core + edgeGlow) * intensity;
  const col = palette(a * 0.12 + depth * 0.018 + time * 0.025);

  return [
    clamp01((col[0] * energy + pulse * 0.30) * vignette),
    clamp01((col[1] * energy + spiral * 0.04) * vignette),
    clamp01((col[2] * energy + core * 0.18) * vignette)
  ];
}
