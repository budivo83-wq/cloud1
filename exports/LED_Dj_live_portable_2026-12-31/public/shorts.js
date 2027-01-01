import { requestShellNavigation } from "./runtime/shell_child_navigation.js";
import { syncFullscreenButtonLabel, toggleFullscreen } from "./fullscreen.js";

import {
  SHORTCUT_ACTIVE_KEY,
  SHORTCUT_CONTROLS,
  SHORTCUT_PRESETS_KEY,
  createDefaultShortcutPreset
} from "./runtime/shortcuts_registry.js";

const menuBtn = document.getElementById("menuBtn");
const centerMenuStrip = document.getElementById("centerMenuStrip");
const menuFullscreenBtn = document.getElementById("menuFullscreenBtn");
const menuQuitBtn = document.getElementById("menuQuitBtn");
const mappingList = document.getElementById("mappingList");
const groupFilter = document.getElementById("groupFilter");
const mappingSearch = document.getElementById("mappingSearch");
const presetSelect = document.getElementById("presetSelect");
const presetName = document.getElementById("presetName");
const savePresetBtn = document.getElementById("savePresetBtn");
const loadPresetBtn = document.getElementById("loadPresetBtn");
const resetPresetBtn = document.getElementById("resetPresetBtn");
const shortcutCount = document.getElementById("shortcutCount");
const presetState = document.getElementById("presetState");
const presetDetail = document.getElementById("presetDetail");

const STORAGE_KEY = SHORTCUT_PRESETS_KEY;
const ACTIVE_KEY = SHORTCUT_ACTIVE_KEY;

const defaults = createDefaultShortcutPreset();
const controls = SHORTCUT_CONTROLS;

let activePreset = structuredClone(defaults);

function loadStore() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    if (parsed && typeof parsed === "object") {
      const store = Object.fromEntries(Object.entries(parsed).map(([name, preset]) => {
        const mappings = preset?.mappings && typeof preset.mappings === "object" ? preset.mappings : {};
        const usedKeys = new Set();
        const normalizedMappings = Object.fromEntries(controls.map(({ id }) => {
          const value = String(mappings[id] || "");
          if (!value || usedKeys.has(value)) return [id, ""];
          usedKeys.add(value);
          return [id, value];
        }));
        return [name, {
          name: String(preset?.name || name),
          settings: { ...defaults.settings, ...(preset?.settings || {}) },
          mappings: normalizedMappings
        }];
      }));
      if (!store[defaults.name]) store[defaults.name] = structuredClone(defaults);
      return store;
    }
  } catch {}
  return { [defaults.name]: structuredClone(defaults) };
}

function saveStore(store) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

function normalizeKey(event) {
  const parts = [];
  if (event.ctrlKey) parts.push("Ctrl");
  if (event.altKey) parts.push("Alt");
  if (event.shiftKey) parts.push("Shift");
  if (event.metaKey) parts.push("Meta");
  const key = event.key === " " ? "Space" : event.key;
  if (!["Control", "Alt", "Shift", "Meta"].includes(key)) parts.push(key.length === 1 ? key.toUpperCase() : key);
  return parts.join("+") || "--";
}

function setStatus(label, detail = "SAVED") {
  if (presetState) presetState.textContent = label;
  if (presetDetail) presetDetail.textContent = detail;
}

function renderPresets() {
  const store = loadStore();
  const activeName = localStorage.getItem(ACTIVE_KEY) || defaults.name;
  presetSelect.innerHTML = Object.keys(store).sort().map((name) => `<option value="${name}">${name}</option>`).join("");
  presetSelect.value = store[activeName] ? activeName : defaults.name;
}

function renderGroups() {
  const groups = [...new Set(controls.map((item) => item.group))];
  groupFilter.innerHTML = `<option value="all">Všechny skupiny</option>` + groups.map((g) => `<option value="${g}">${g}</option>`).join("");
}

function renderMappings() {
  const query = (mappingSearch.value || "").trim().toLowerCase();
  const group = groupFilter.value || "all";
  const mappings = activePreset.mappings || {};
  const visible = controls.filter((item) => {
    if (group !== "all" && item.group !== group) return false;
    if (!query) return true;
    return `${item.group} ${item.label} ${item.help} ${item.id}`.toLowerCase().includes(query);
  });

  mappingList.innerHTML = visible.map((item) => `
    <article class="mapping-row" data-group="${item.group}" data-id="${item.id}">
      <div class="mapping-info">
        <span>${item.group}</span>
        <strong>${item.label}</strong>
        <small>${item.help}</small>
      </div>
      <button class="key-capture" type="button" data-id="${item.id}">${mappings[item.id] || "nenastaveno"}</button>
      <button class="clear-key" type="button" data-id="${item.id}">×</button>
    </article>
  `).join("");

  shortcutCount.textContent = Object.values(mappings).filter(Boolean).length;
}

function loadPreset(name) {
  const store = loadStore();
  activePreset = structuredClone(store[name] || defaults);
  localStorage.setItem(ACTIVE_KEY, activePreset.name || name || defaults.name);
  renderMappings();
  setStatus("LOADED", activePreset.name || name || "LOCAL");
}

function saveCurrentPreset() {
  const store = loadStore();
  const name = (presetName.value || presetSelect.value || activePreset.name || defaults.name).trim();
  activePreset.name = name;
  store[name] = structuredClone(activePreset);
  saveStore(store);
  localStorage.setItem(ACTIVE_KEY, name);
  renderPresets();
  presetSelect.value = name;
  presetName.value = "";
  setStatus("SAVED", name);
}

function init() {
  syncFullscreenButtonLabel(menuFullscreenBtn, document);
  const store = loadStore();
  if (!localStorage.getItem(STORAGE_KEY)) saveStore(store);
  renderGroups();
  renderPresets();
  loadPreset(presetSelect.value || defaults.name);
}

menuBtn?.addEventListener("click", () => {
  centerMenuStrip?.classList.toggle("open");
  menuBtn.classList.toggle("active");
});

document.querySelectorAll("#centerMenuStrip [data-href]").forEach((button) => {
  button.addEventListener("click", (event) => {
    event.preventDefault();
    requestShellNavigation(button.dataset.href, { mainReturnFast: button.dataset?.mainReturnFast === "1" });
  });
});

menuFullscreenBtn?.addEventListener("click", async () => {
  await toggleFullscreen(document);
  syncFullscreenButtonLabel(menuFullscreenBtn, document);
});

menuQuitBtn?.addEventListener("click", async () => {
  menuQuitBtn.disabled = true;
  menuQuitBtn.textContent = "UKONČUJI…";
  const body = new Blob(["{}"], { type: "application/json" });
  try { navigator.sendBeacon?.("/api/device/quit", body); } catch {}
  void fetch("/api/device/quit", { method: "POST", body: "{}", keepalive: true, headers: { "Content-Type": "application/json" } }).catch(() => {});
  try { window.top?.postMessage?.({ type: "led-shell-quit" }, "*"); } catch {}
  window.setTimeout(() => { try { window.top?.close?.(); } catch {} try { window.close(); } catch {} }, 120);
});

document.addEventListener("fullscreenchange", () => syncFullscreenButtonLabel(menuFullscreenBtn, document));

document.addEventListener("click", (event) => {
  if (!centerMenuStrip?.classList.contains("open")) return;
  const target = event.target;
  if (target.closest("#centerMenuStrip") || target.closest("#menuBtn")) return;
  centerMenuStrip.classList.remove("open");
  menuBtn?.classList.remove("active");
}, true);

mappingList?.addEventListener("click", (event) => {
  const capture = event.target.closest(".key-capture");
  const clear = event.target.closest(".clear-key");
  if (clear) {
    activePreset.mappings[clear.dataset.id] = "";
    renderMappings();
    setStatus("EDIT", "KEY CLEARED");
    return;
  }
  if (!capture) return;
  capture.textContent = "stiskni klávesu…";
  capture.classList.add("listening");
  const id = capture.dataset.id;
  const onKey = (keyEvent) => {
    keyEvent.preventDefault();
    const nextKey = normalizeKey(keyEvent);
    // One physical key must have one action. Clear an older assignment instead
    // of making the runtime depend on object insertion order.
    Object.keys(activePreset.mappings).forEach((mappingId) => {
      if (mappingId !== id && activePreset.mappings[mappingId] === nextKey) activePreset.mappings[mappingId] = "";
    });
    activePreset.mappings[id] = nextKey;
    document.removeEventListener("keydown", onKey, true);
    renderMappings();
    setStatus("EDIT", "UNSAVED");
  };
  document.addEventListener("keydown", onKey, true);
});

[groupFilter, mappingSearch].forEach((el) => el?.addEventListener("input", renderMappings));
savePresetBtn?.addEventListener("click", saveCurrentPreset);
loadPresetBtn?.addEventListener("click", () => loadPreset(presetSelect.value));
resetPresetBtn?.addEventListener("click", () => {
  activePreset = structuredClone(defaults);
  renderMappings();
  setStatus("RESET", "UNSAVED");
});
presetSelect?.addEventListener("change", () => loadPreset(presetSelect.value));

init();
