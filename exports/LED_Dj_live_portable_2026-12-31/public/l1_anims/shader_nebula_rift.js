import { gpuFor, metaFor, renderByName } from "../shader_anim_engine.js";

export const meta = { ...metaFor("shader_nebula_rift"), name: "Nebula Rift", description: "Layered cosmic mist with a bright audio-reactive singularity." };
export const gpu = gpuFor("shader_nebula_rift");
export const prewarm = { priority: 58, samplePoints: 64, warmOnSelect: true, warmNeighbors: true };
export function render(x, y, t, params) { return renderByName("shader_nebula_rift", x, y, t, params); }
