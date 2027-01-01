import assert from "node:assert/strict";
import express from "express";
import { WebSocket } from "ws";
import { setTimeout as sleep } from "node:timers/promises";
import { createHttpWsTransport } from "../src/server/transport_factory.js";
import { attachWsController } from "../src/server/ws_controller.js";

const app = express();
const { server, wss } = createHttpWsTransport(app);
attachWsController({
  wss,
  getState: () => ({ enabled: true }),
  logger: { warn() {}, log() {} }
});

function openSocket(url) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(url);
    socket.once("open", () => resolve(socket));
    socket.once("error", reject);
  });
}

function nextCommand(socket, timeoutMs = 1500) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("sync command timeout")), timeoutMs);
    socket.on("message", (bytes) => {
      try {
        const message = JSON.parse(bytes.toString());
        if (message?.type !== "command") return;
        clearTimeout(timer);
        resolve(message.command);
      } catch {}
    });
  });
}

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const url = `ws://127.0.0.1:${server.address().port}`;
const mobile = await openSocket(url);
const pc = await openSocket(url);
try {
  const mapping = { version: 2, virtual: { width: 300, height: 9 }, segments: [{ id: "strip_9", label: "STRIP 9" }] };
  const mappingPromise = nextCommand(pc);
  mobile.send(JSON.stringify({ type: "command", command: {
    kind: "mapping-state",
    payload: { mapping, legacyMapping: { count: 9 }, revision: 1 },
    persist: false,
    reason: "mapping-state-sync"
  } }));
  const mappingCommand = await mappingPromise;
  assert.equal(mappingCommand.kind, "mapping-state");
  assert.equal(mappingCommand.payload.mapping.segments[0].id, "strip_9");

  const transportPromise = nextCommand(pc);
  mobile.send(JSON.stringify({ type: "command", command: {
    kind: "transport-beat",
    payload: { action: "reset", resetId: 7 },
    persist: false,
    reason: "transport-reset"
  } }));
  const transportCommand = await transportPromise;
  assert.equal(transportCommand.kind, "transport-beat");
  assert.equal(transportCommand.payload.action, "reset");
  assert.equal(transportCommand.payload.resetId, 7);
  console.log("CROSS_DEVICE_SYNC: PASS (mapping snapshots and beat commands relay to peer)");
} finally {
  mobile.terminate();
  pc.terminate();
  for (const client of wss.clients) client.terminate();
  await new Promise((resolve) => wss.close(resolve));
  server.closeAllConnections?.();
  await new Promise((resolve) => server.close(resolve));
}
