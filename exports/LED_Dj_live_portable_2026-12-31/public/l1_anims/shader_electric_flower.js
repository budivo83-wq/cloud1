import { gpuFor, metaFor, renderByName } from "../shader_anim_engine.js";

export const meta = { ...metaFor("shader_electric_flower"), name: "Electric Flower", description: "Radiant petal bloom with treble shimmer and beat-lit core." };
export const gpu = gpuFor("shader_electric_flower");
export const prewarm = { priority: 68, samplePoints: 64, warmOnSelect: true, warmNeighbors: true };
export function render(x, y, t, params) { return renderByName("shader_electric_flower", x, y, t, params); }
