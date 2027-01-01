import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const server = await readFile(new URL("../server.js", import.meta.url), "utf8");
assert.doesNotMatch(server, /createAuthGate|createAuthController|authController/);
console.log("Local access contract passed (server has no login/session gate).");
