import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createShutdownController } from "./src/server/shutdown_controller.js";
import { createSerialController } from "./src/server/serial_controller.js";
import { attachWsController } from "./src/server/ws_controller.js";
import { createArtNetTransportScheduler22P } from "./src/output/artnet_transport_scheduler_22p.js";
import { createMultiTransportOutputManager22U } from "./src/output/multi_transport_output_manager_22u.js";
import { createOutputRouter22F } from "./src/output/output_router_22f.js";
import { createStateStore } from "./src/server/state_store.js";
import { createLiveStateStore } from "./src/server/live_state_store.js";
import { createLiveServices } from "./src/server/live_services_factory.js";
import { parseBlxPacket, runDevicePowerCommand, canUseDebugApi } from "./src/server/runtime_utils.js";
import { createHttpWsTransport, closeHttpServer, closeWebSocketServer } from "./src/server/transport_factory.js";
import { registerRuntimeHooks } from "./src/server/runtime_hooks.js";
import { startServerWithLogs } from "./src/server/startup_logger.js";
import { createBlxUdpSocket, closeUdpSocket } from "./src/server/udp_adapter.js";
import { registerStaticAssets } from "./src/server/static_assets.js";
import { registerMiscRoutes } from "./src/server/misc_routes.js";
import { loadLocalEnv } from "./src/server/env_loader.js";
import { registerMainRoutes } from "./src/server/main_routes_registry.js";
import { createBlxControlService } from "./src/server/blx_control_service.js";
import { createArtnetControlService } from "./src/server/artnet_control_service.js";
import {
  createArtNetSchedulerOptions22P,
  createArtnetControlOptions,
  createBlxControlOptions,
  createLiveSenderOptions22DQ,
  createMultiTransportOptions22U
} from "./src/server/output_runtime_options.js";
import { createStep22DqLiveSender } from "./src/output/artnet_sync_live_sender_22dq.js";
import { artnetMasterFrameStore22EJ } from "./src/output/artnet_master_frame_store_22ej.js";
import { serverOutputRegistry37BC } from "./src/server/server_output_registry_37bc.js";
import { createRuntimeModeController } from "./src/server/runtime_mode_controller.js";
import { createServerPaths, assetFolderAliases } from "./src/server/server_paths.js";
import { pinWindowsPreviewTopmost } from "./src/server/windows_preview_topmost.js";
const app = express();
app.use(express.json({ limit: "512kb" }));
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envLoadResult = loadLocalEnv({ rootDir: __dirname });
const {
  publicDir,
  stateFile,
  runtimePrefsFile,
  liveStateFile,
  liveAuditFile,
  animationLibraryFile
} = createServerPaths(__dirname);
const {
  persistedRuntimePrefs,
  runtimePrefsStore,
  runtimeProfile,
  getRuntimeProfileRevision,
  setRuntimeMode
} = createRuntimeModeController({ runtimePrefsFile });
console.log("[runtime]", runtimeProfile, Object.keys(persistedRuntimePrefs).length ? "[restored prefs]" : "");
if (envLoadResult.loaded.length) console.log(`[env] loaded ${envLoadResult.loaded.join(", ")}`);
const stateStore = createStateStore({ stateFile });
const liveStateStore = createLiveStateStore({ stateFile: liveStateFile });
const liveServices = createLiveServices({
  env: process.env,
  liveStateStore,
  liveStateFile,
  liveAuditFile,
  runtimeProfile
});
const {
  physicalOutputEnabled,
  liveFullEnableTokenGate,
  liveAuditLog,
  liveTransportBoundary,
  liveEmergencyInterlock,
  liveSerialWriter,
  liveUdpWriter,
  liveHardwareTestMode,
  liveGuardedHardwareTestOutput,
  liveSerialArtnetProbe,
  liveOutputDriverBridge,
  liveOutputSmokeTest,
  liveOutputTargetConfig,
  liveOutputSendHistory,
  liveOutputPhysicalArmGate,
  liveOutputTestRunFlow,
  liveOutputVerification,
  liveOutputMinimalFrame12X,
  liveOutputMultiFrameStream12Y,
  liveOutputStreamTelemetry12Z,
  liveOutputReliabilityGate13A,
  liveSerialPortDiagnostics13C,
  liveArtnetTargetDiagnostics13D,
  liveOutputCoreDiagnostics,
  liveSerialDirectTest13F,
  liveReadinessSummary,
  livePhysicalReleasePreflight,
  liveRuntimeSync
} = liveServices;
const blxControlService = createBlxControlService(createBlxControlOptions(process.env));

const artnetScheduler22P = createArtNetTransportScheduler22P(createArtNetSchedulerOptions22P(process.env));
const multiTransport22U = createMultiTransportOutputManager22U(createMultiTransportOptions22U(process.env, artnetScheduler22P));
const artnetControlService = createArtnetControlService(createArtnetControlOptions(process.env));
const liveSender22DQ = createStep22DqLiveSender(createLiveSenderOptions22DQ(process.env));

const DEBUG_API_ENABLED = String(process.env.LED_DEBUG_API || "").trim() === "1";
const LEGACY_OUTPUT_ENABLED = String(process.env.LED_LEGACY_OUTPUT_ENABLE || "").trim() === "1";
const isDebugApiAllowed = (req) => canUseDebugApi(req, DEBUG_API_ENABLED);

// The local operator app is intentionally open: no login or session gate.

app.get("/api/output/server-route-registry", (req, res) => {
  res.json(serverOutputRegistry37BC.snapshot());
});

registerStaticAssets(app, { publicDir, expressRef: express });
registerMiscRoutes(app);

const { server, wss } = createHttpWsTransport(app);

let state = stateStore.startupState(stateStore.load());
liveStateStore.startupState();
const serialController = createSerialController();
const outputRouter22F = createOutputRouter22F({
  profile: process.env.LED_OUTPUT_PROFILE || "ESP32_4x40_RAW_SERIAL",
  serialController
});
const blxUdp = createBlxUdpSocket();
const shutdownController = createShutdownController({
  closeClients: () => {
    wss?.clients?.forEach((client) => {
      try { client.close(1001, "server shutdown"); } catch {}
    });
  },
  closeResources: [
    { name: "wss", close: () => closeWebSocketServer(wss) },
    { name: "http", close: () => closeHttpServer(server) },
    { name: "udp", close: () => closeUdpSocket(blxUdp) },
    { name: "serial", close: serialController.close }
  ]
});
const { shutdown } = shutdownController;

registerMainRoutes(app, {
  expressRef: express,
  runtimeProfile,
  getPersistedPrefs: runtimePrefsStore.read,
  getRuntimeProfileRevision,
  setRuntimeMode,
  serialController,
  legacyOutputEnabled: LEGACY_OUTPUT_ENABLED,
  outputRouter22F,
  artnetScheduler22P,
  liveSender22DQ,
  multiTransport22U,
  rootDir: __dirname,
  publicDir,
  animationLibraryFile,
  assetFolderAliases,
  canUseDebugApi: isDebugApiAllowed,
  shutdownController,
  shutdown,
  runDevicePowerCommand,
  wss,
  liveServices,
  liveStateStore,
  blxControlService,
  artnetControlService,
  pinPreviewWindow: pinWindowsPreviewTopmost
});

registerRuntimeHooks({ server, blxUdp, shutdown });

attachWsController({
  wss,
  getState: () => state,
  setState: (nextState) => { state = nextState; },
  saveState: stateStore.save,
  parseBlxPacket,
  onBlxSerial: (msg) => {
    serialController.write(msg, "BLX serial write error");
  },
  onBlxNet: (packet, blx) => {
    blxUdp.send(packet, blx.port, blx.targetIp, (error) => {
      if (error) console.warn("BLX net send error", error.message);
    });
  },
  onSerial: (msg) => {
    serialController.write(msg, "Serial write error");
  },
  legacyOutputEnabled: LEGACY_OUTPUT_ENABLED,
  artnetMasterFrameStore: artnetMasterFrameStore22EJ,
  onMasterFrameWs: (detail) => liveSender22DQ.sendLatestMasterEvent?.(detail)
});

const PORT = Number(process.env.PORT || 3000);
startServerWithLogs(server, { port: PORT });
