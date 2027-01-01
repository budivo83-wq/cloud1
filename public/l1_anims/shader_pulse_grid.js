import { gpuFor, metaFor, renderByName } from "../shader_anim_engine.js";

export const meta = { ...metaFor("shader_pulse_grid"), name: "Pulse Grid", description: "Beat-locked luminous grid with four manual and audio-reactive controls." };
export const gpu = gpuFor("shader_pulse_grid");

export function render(x, y, t, params) {
  return renderByName("shader_pulse_grid", x, y, t, params);
}
