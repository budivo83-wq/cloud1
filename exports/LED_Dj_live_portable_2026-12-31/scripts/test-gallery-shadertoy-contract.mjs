import assert from "node:assert/strict";
import fs from "node:fs";

const html = fs.readFileSync("public/animations.html", "utf8");
const js = fs.readFileSync("public/animations.js", "utf8");
const css = fs.readFileSync("public/animations.css", "utf8");

for (const id of [
  "shadertoyStatus",
  "shadertoyCode",
  "shadertoyValidateBtn",
  "shadertoyPreviewBtn",
  "shadertoySaveDraftBtn",
  "shadertoyToEditorBtn",
  "shadertoyImportBtn",
  "shadertoyExportBtn",
  "shadertoyImportFile",
  "shadertoyDraftInfo",
  "shadertoyErrorPanel",
  "shadertoyPreviewCanvas"
]) {
  assert.match(html, new RegExp(`id=["']${id}["']`), `Missing ShaderToy element: ${id}`);
}

assert.match(html, /data-view="shadertoy"/);
assert.match(html, /href="shadertoy\.html"/);
assert.match(html, /id="studioTabGallery"[^>]+role="tab"/);
assert.match(html, /id="studioTabEditor"[^>]+aria-controls="studioViewEditor"/);
assert.match(html, /id="studioViewShadertoy"[^>]+role="tabpanel"/);
assert.match(html, /id="editorBackToGalleryBtn"/);
assert.match(html, /id="editorOpenShaderToyBtn"/);
assert.match(js, /function renderShadertoyPreview\(/);
assert.match(js, /if \(activeTab === 'shadertoy'\) renderShadertoyPreview\(t\);/);
assert.match(js, /function readStudioTabFromLocation\(/);
assert.match(js, /STUDIO_HASH_PREFIX = '#studio-'/);
assert.match(js, /window\.addEventListener\('hashchange'/);
assert.match(js, /editorBackToGalleryBtn\?\.addEventListener\('click', \(\) => setActiveTab\('gallery'\)\)/);
assert.match(js, /editorOpenShaderToyBtn\?\.addEventListener\('click', \(\) => setActiveTab\('shadertoy'\)\)/);
assert.match(js, /getContext\('webgl',/);
assert.doesNotMatch(js, /shadertoyPreviewCanvas\?\.getContext\?\.\('2d'/);
assert.match(css, /\.shadertoy-workspace\s*\{/);
assert.match(css, /#shadertoyPreviewCanvas\s*\{/);

console.log("Gallery ShaderToy workspace contract passed.");
