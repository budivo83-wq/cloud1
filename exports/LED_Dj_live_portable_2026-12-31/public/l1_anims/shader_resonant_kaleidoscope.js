import { gpuFor, metaFor, renderByName } from "../shader_anim_engine.js";

export const meta = { ...metaFor("shader_resonant_kaleidoscope"), name: "Resonant Kaleidoscope", description: "Symmetric mirrored rays and ring harmonics for melodic passages." };
export const gpu = gpuFor("shader_resonant_kaleidoscope");
export const prewarm = { priority: 64, samplePoints: 64, warmOnSelect: true, warmNeighbors: true };
export function render(x, y, t, params) { return renderByName("shader_resonant_kaleidoscope", x, y, t, params); }
