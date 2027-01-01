export const SHORTCUT_PRESETS_KEY = "leddj.shortcuts.presets.v13ap";
export const SHORTCUT_ACTIVE_KEY = "leddj.shortcuts.active.v13ap";

export const DEFAULT_SHORTCUT_SETTINGS = Object.freeze({
  faderSensitivity: "1.0",
  wheelSensitivity: "1.0",
  fineModifier: "CTRL",
  fastModifier: "SHIFT"
});

// This is the only keyboard mapping registry. The performance runtime and the
// SHORTS editor both consume it, so a key cannot silently exist in a second UI.
export const DEFAULT_SHORTCUT_MAPPINGS = Object.freeze({
  tapBpm: "Space",
  perfPadSync: "",
  perfPadBeatReset: "R",
  perfPadHalfSpeed: "",
  perfPadDoubleSpeed: "",
  perfPadDrop: "",
  perfPadBlackout: "B",
  perfPadL1Fx: "",
  perfPadL2Fx: "",
  perfPadMasterFx1: "",
  perfPadMasterFx2: "",
  resetBeat: "",
  randomL1Anim: "+",
  prevL1Anim: "A",
  nextL1Anim: "S",
  randomL2Anim: "E",
  prevL2Anim: "D",
  nextL2Anim: "F",
  prevL1Palette: "Z",
  nextL1Palette: "X",
  prevL2Palette: "C",
  nextL2Palette: "V",
  crossfaderLeft: "ArrowLeft",
  crossfaderRight: "ArrowRight",
  masterUp: "ArrowUp",
  masterDown: "ArrowDown",
  fx1Flash: "1",
  fx2Flash: "2",
  masterFlash: "3"
});

export const SHORTCUT_CONTROLS = Object.freeze([
  ["Pads", "tapBpm", "Pad TAP", "Rytmický tap pro BPM."],
  ["Pads", "perfPadSync", "Pad SYNC", "Dorovnání beatu jako sync v sequenceru."],
  ["Pads", "perfPadBeatReset", "Pad BEAT RESET", "Reset interního beatu / fráze."],
  ["Pads", "perfPadHalfSpeed", "Pad HHS", "Poloviční rychlost BPM."],
  ["Pads", "perfPadDoubleSpeed", "Pad DS", "Dvojnásobná rychlost BPM."],
  ["Pads", "perfPadDrop", "Pad DROP", "Hudební změna kombinace bez posunu beatu."],
  ["Pads", "perfPadBlackout", "Pad BLACKOUT", "Momentary blackout bez vypnutí LED/output."],
  ["Pads", "perfPadL1Fx", "Pad L1 FX", "Momentary flash efektoru Layer 1."],
  ["Pads", "perfPadL2Fx", "Pad L2 FX", "Momentary flash efektoru Layer 2."],
  ["Pads", "perfPadMasterFx1", "Pad MASTER FX1", "Momentary flash Master FX 1."],
  ["Pads", "perfPadMasterFx2", "Pad MASTER FX2", "Momentary flash Master FX 2."],
  ["Transport", "resetBeat", "Reset beat", "Reset interního beatu / fráze."],
  ["Layer 1", "randomL1Anim", "L1 random anim", "Náhodná animace první vrstvy."],
  ["Layer 1", "prevL1Anim", "L1 anim prev", "Předchozí animace L1."],
  ["Layer 1", "nextL1Anim", "L1 anim next", "Další animace L1."],
  ["Layer 1", "prevL1Palette", "L1 palette prev", "Předchozí paleta L1."],
  ["Layer 1", "nextL1Palette", "L1 palette next", "Další paleta L1."],
  ["Layer 2", "randomL2Anim", "L2 random anim", "Náhodná animace druhé vrstvy."],
  ["Layer 2", "prevL2Anim", "L2 anim prev", "Předchozí animace L2."],
  ["Layer 2", "nextL2Anim", "L2 anim next", "Další animace L2."],
  ["Layer 2", "prevL2Palette", "L2 palette prev", "Předchozí paleta L2."],
  ["Layer 2", "nextL2Palette", "L2 palette next", "Další paleta L2."],
  ["Mix", "crossfaderLeft", "Crossfader vlevo", "Krok crossfaderu směrem k L1."],
  ["Mix", "crossfaderRight", "Crossfader vpravo", "Krok crossfaderu směrem k L2."],
  ["Mix", "masterUp", "Master nahoru", "Zvýšení master brightness/intensity."],
  ["Mix", "masterDown", "Master dolů", "Snížení master brightness/intensity."],
  ["FX", "fx1Flash", "FX1 flash", "Krátký flash na FX1."],
  ["FX", "fx2Flash", "FX2 flash", "Krátký flash na FX2."],
  ["FX", "masterFlash", "Master flash", "Globální flash."]
].map(([group, id, label, help]) => Object.freeze({ group, id, label, help })));

export const SHORTCUT_IDS = new Set(SHORTCUT_CONTROLS.map((item) => item.id));

export function createDefaultShortcutPreset(name = "Default live") {
  return {
    name,
    settings: { ...DEFAULT_SHORTCUT_SETTINGS },
    mappings: { ...DEFAULT_SHORTCUT_MAPPINGS }
  };
}
