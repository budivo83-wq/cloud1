import assert from "node:assert/strict";
import fs from "node:fs";

const source = fs.readFileSync("public/shell.js", "utf8");

assert.match(source, /MAX_CACHED_UI_FRAMES = 2/);
assert.match(source, /UI_FRAME_EVICTION_DELAY_MS = 1800/);
assert.match(source, /function evictInactiveUiFrames\(\)/);
assert.match(source, /const protectedViews = new Set\(\[activeView\]\)/);
assert.match(source, /protectedViews\.add\(DEFAULT_VIEW\)/);
assert.match(source, /uiFramesByView\.delete\(viewName\)/);
assert.match(source, /frame\.remove\(\)/);
assert.match(source, /scheduleUiFrameEviction\(\)/);
assert.match(source, /recordBootEvent\("ui", "iframe-evicted", viewName\)/);

console.log("Shell frame cache contract passed.");
