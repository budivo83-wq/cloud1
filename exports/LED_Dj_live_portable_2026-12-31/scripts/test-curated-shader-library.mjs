import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  CURATED_SHADER_CATALOG_VERSION,
  CURATED_SHADER_FILES,
  curatedLayerForShaderFile,
  curatedShaderFilesForLayer,
  isCuratedShaderFile
} from "../public/curated_shader_catalog.js";
import {
  CURATED_SHADER_CATALOG_VERSION as SERVER_CURATED_SHADER_CATALOG_VERSION,
  CURATED_SHADER_FILES as SERVER_CURATED_SHADER_FILES,
  curatedLayerForShaderFile as serverCuratedLayerForShaderFile,
  isCuratedShaderFile as serverIsCuratedShaderFile
} from "../src/server/curated_shader_catalog.js";
import { gpuFor, metaFor } from "../public/shader_anim_engine.js";
import { registerAnimationLibraryRoutes } from "../src/server/animation_library_routes.js";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const publicDir = path.join(root, "public");
const libraryFile = path.join(root, "data", "animation-library.json");

assert.equal(CURATED_SHADER_CATALOG_VERSION, "CURATED-SHADERS-30-V2");
assert.equal(SERVER_CURATED_SHADER_CATALOG_VERSION, CURATED_SHADER_CATALOG_VERSION);
assert.deepEqual(SERVER_CURATED_SHADER_FILES, CURATED_SHADER_FILES);
assert.equal(curatedShaderFilesForLayer("l1").length, 15);
assert.equal(curatedShaderFilesForLayer("l2").length, 15);
assert.equal(new Set([...CURATED_SHADER_FILES.l1, ...CURATED_SHADER_FILES.l2]).size, 30);

for (const [layer, files] of Object.entries(CURATED_SHADER_FILES)) {
  for (const file of files) {
    assert.equal(isCuratedShaderFile(file), true, `${file} must be curated`);
    assert.equal(curatedLayerForShaderFile(file), layer, `${file} must belong to ${layer}`);
    assert.equal(serverIsCuratedShaderFile(file), true, `${file} must be curated on the server`);
    assert.equal(serverCuratedLayerForShaderFile(file), layer, `${file} must belong to ${layer} on the server`);
    const name = file.replace(/\.js$/i, "");
    assert.ok(gpuFor(name), `${name} must have a GPU implementation`);
    assert.deepEqual(metaFor(name).params, ["Scale", "Speed", "Shape", "Intensity"]);
    const module = await import(`../public/l1_anims/${file}`);
    assert.equal(typeof module.render, "function", `${file} must export render()`);
    assert.ok(module.gpu, `${file} must expose its GPU shader`);
  }
}

const handlers = new Map();
const app = {
  get(route, handler) { handlers.set(`GET ${route}`, handler); },
  post(route, handler) { handlers.set(`POST ${route}`, handler); }
};
registerAnimationLibraryRoutes(app, { publicDir, libraryFile });

async function get(route, query = {}) {
  let payload;
  await handlers.get(`GET ${route}`)({ query }, { json(value) { payload = value; } });
  return payload;
}

const gallery = await get("/api/animations/library");
const builtin = gallery.items.filter((item) => item.origin === "builtin");
assert.equal(builtin.length, 51, "gallery must expose the complete builtin shader catalog");
assert.deepEqual(
  builtin.filter((item) => item.enabledFor.includes("l1")).length,
  51,
  "gallery must expose every builtin to L1 management"
);
assert.deepEqual(
  builtin.filter((item) => item.enabledFor.includes("l2")).length,
  51,
  "gallery must expose every builtin to L2 management"
);
assert.ok(builtin.every((item) => item.params.length === 4), "every curated shader needs four params");

for (const layer of ["l1", "l2"]) {
  const listed = await get("/api/animations/list", { layer });
  const selected = listed.items.filter((item) => item.origin === "builtin");
  assert.equal(selected.length, 51, `${layer} runtime source list must expose the complete builtin catalog`);
  assert.ok(selected.every((item) => item.enabledFor.includes(layer)));
}

const animationsHtml = fs.readFileSync(path.join(publicDir, "animations.html"), "utf8");
const animationsJs = fs.readFileSync(path.join(publicDir, "animations.js"), "utf8");
const loaderJs = fs.readFileSync(path.join(publicDir, "runtime", "module_list_loader.js"), "utf8");
assert.match(animationsHtml, /id="param4"/);
assert.match(animationsJs, /'param1', 'param2', 'param3', 'param4'/);
assert.match(animationsJs, /'param1Label', 'param2Label', 'param3Label', 'param4Label'/);
assert.match(animationsJs, /params: \["Scale", "Speed", "Shape", "Intensity"\]/);
assert.match(animationsJs, /params\.map\(\(input\) => Number\(input\?\.value \|\| 0\.5\)\)/);
assert.match(loaderJs, /curatedShaderFilesForLayer/);

console.log(`curated shader library contract ok · ${builtin.length} gallery shaders · 15 L1 + 15 L2 curated · 4 params each`);
