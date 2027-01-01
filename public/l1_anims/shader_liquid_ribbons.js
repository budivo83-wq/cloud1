import { gpuFor, metaFor, renderByName } from "../shader_anim_engine.js";

export const meta = { ...metaFor("shader_liquid_ribbons"), name: "Liquid Ribbons", description: "Fluid spectral ribbons that breathe with mid energy and phrase motion." };
export const gpu = gpuFor("shader_liquid_ribbons");
export const prewarm = { priority: 62, samplePoints: 64, warmOnSelect: true, warmNeighbors: true };
export function render(x, y, t, params) { return renderByName("shader_liquid_ribbons", x, y, t, params); }
