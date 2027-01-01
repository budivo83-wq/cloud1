/**
 * Stable shader gallery selection. Keep the two layer lists explicit so the
 * gallery, runtime module loader and server expose the same 10 + 10 shaders.
 */
export const CURATED_SHADER_CATALOG_VERSION = "CURATED-SHADERS-30-V2";

export const CURATED_SHADER_FILES = Object.freeze({
  l1: Object.freeze([
    "shader_prism_field.js",
    "shader_pulse_grid.js",
    "shader_orbit_bloom.js",
    "shader_aurora_blade_reactor.js",
    "shader_fractal_wave.js",
    "shader_holographic_city.js",
    "shader_laser_bloom_engine.js",
    "shader_quantum_bloom.js",
    "shader_riftstorm.js",
    "shader_spectral_rain.js",
    "shader_liquid_ribbons.js",
    "shader_stellar_gate.js",
    "shader_electric_flower.js",
    "shader_resonant_kaleidoscope.js",
    "shader_nebula_rift.js"
  ]),
  l2: Object.freeze([
    "shader_bass_cathedral.js",
    "shader_bass_prism_choir.js",
    "shader_drop_harmonics.js",
    "shader_echo_archipelago.js",
    "shader_groove_radar.js",
    "shader_kick_comet.js",
    "shader_melodic_constellation.js",
    "shader_syncopated_prism.js",
    "shader_treble_cathedral.js",
    "shader_vocal_lattice.js",
    "shader_chromatic_tunnel.js",
    "shader_quantum_shatterwave.js",
    "shader_lissajous_cascade.js",
    "shader_bass_vortex.js",
    "shader_treble_prism_rain.js"
  ])
});

const CURATED_BY_FILE = new Map(
  Object.entries(CURATED_SHADER_FILES).flatMap(([layer, files]) => files.map((file) => [file, layer]))
);

export function curatedShaderFilesForLayer(layer) {
  const key = String(layer || "").trim().toLowerCase();
  return Array.isArray(CURATED_SHADER_FILES[key]) ? [...CURATED_SHADER_FILES[key]] : [];
}

export function isCuratedShaderFile(file) {
  return CURATED_BY_FILE.has(String(file || "").trim());
}

export function curatedLayerForShaderFile(file) {
  return CURATED_BY_FILE.get(String(file || "").trim()) || null;
}
