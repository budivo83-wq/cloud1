import { gpuFor, metaFor, renderByName } from "../shader_anim_engine.js";

export const meta = { ...metaFor("shader_chromatic_tunnel"), name: "Chromatic Tunnel", description: "Deep prismatic tunnel with beat rings and treble spokes." };
export const gpu = gpuFor("shader_chromatic_tunnel");
export const prewarm = { priority: 72, samplePoints: 64, warmOnSelect: true, warmNeighbors: true };
export function render(x, y, t, params) { return renderByName("shader_chromatic_tunnel", x, y, t, params); }
