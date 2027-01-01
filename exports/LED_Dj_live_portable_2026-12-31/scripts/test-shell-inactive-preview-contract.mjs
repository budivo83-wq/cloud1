import assert from "node:assert/strict";
import fs from "node:fs";

const source = fs.readFileSync("public/runtime/render_pipeline.js", "utf8");

assert.match(
  source,
  /function isShellViewActive\(\)[\s\S]{0,520}return !shellViewOnly \|\| shellViewActivity\.active !== false;/,
  "shell preview must honor active/inactive view state"
);
assert.doesNotMatch(
  source,
  /function isShellViewActive\(\)[\s\S]{0,520}return true;/,
  "shell preview must not remain unconditionally active"
);
assert.match(source, /message\.type !== "led-shell-view-active"/);
assert.match(source, /shellViewActivity\.active = message\.active !== false/);
assert.match(source, /function isPreviewClockActive37CF\(\)[\s\S]{0,700}isShellViewActive\(\) \|\| detachedProjectionClockActive\(\)/,
  "detached preview must keep its clock alive when the source iframe is hidden");
assert.match(source, /if \(!isPreviewClockActive37CF\(\)\) \{[\s\S]{0,260}shellViewActivity\.skippedPreviewFrames/);
assert.match(source, /function shellInactivePreviewGapMs\(\)/);
assert.match(source, /const detachedAuthoritativeMonitor = detachedProjectionClockActive\(\)[\s\S]{0,180}acceptedAuthoritativeFrame/,
  "detached monitor should consume the runner frame without a duplicate compositor pass");
assert.match(source, /&& !detachedAuthoritativeMonitor[\s\S]{0,40}&& \(previewFrameInvalidated/,
  "fresh local composition must be skipped when the detached authoritative frame is current");

console.log("Shell inactive preview contract passed.");
