import assert from "node:assert/strict";
import fs from "node:fs";

const source = fs.readFileSync("public/animations.js", "utf8");
const css = fs.readFileSync("public/animations_editor.css", "utf8");

assert.match(source, /function drawEditorCpuPreview\(/);
assert.match(source, /options\?\.editorCpu === true && drawEditorCpuPreview\(canvas, mod, t, p\)/);
assert.match(source, /drawPreview\(editorPreviewCanvas, mod, 1\.25,[\s\S]{0,180}editorCpu: true/);
assert.match(source, /selected\.id === '__editor_preview' \? \{ editorCpu: true \}/);
assert.match(source, /inspectType\.textContent = selected\.id === '__editor_preview'/);
assert.doesNotMatch(source, /mod\.__galleryGpuFallback\s*=/);
assert.match(css, /body\.editor-mode \.editor-workspace-mainlike[\s\S]{0,260}grid-template-areas: "form split preview"/);
assert.match(css, /body\.editor-mode \.editor-preview-pane[\s\S]{0,220}grid-area: preview/);

console.log("Editor preview contract passed (CPU render path remains animated and isolated).");
