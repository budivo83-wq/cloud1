# Phase 4 — Output telemetry split

## Stav

Do scheduler telemetry byl přidán rozpad mezi samotný render output frame a celý output tick.

Nově jsou dostupné hodnoty:

- `outputRenderMs` — čas posledního čerstvého renderu frame,
- `outputRenderer` — renderer/source posledního frame,
- `tickMs` — celkový čas output ticku,
- `outputFrameAgeMs` — stáří frame při předání do outputu,
- `driftMs` — odchylka output clocku.

## Proč

Samotné `LIVE FPS` neříká, jestli zdržuje WebGL readback, CPU fallback, timer/worker plánování nebo odeslání. Před touto změnou byl vidět jen souhrnný tick a stáří frame.

## Ověření

- `npm.cmd run check:js` — PASS, 583 aktivních JS souborů.
- `npm.cmd run test:output-burnin-metrics` — PASS.
- `npm.cmd run test:output-pipeline-scheduler` — PASS, 59,98 FPS při 4ms dispatchi.
- `npm.cmd run test:transition-contract` — PASS.

## Další měření

Při reálném běhu stačí sledovat `window.__ledTelemetryBus.snapshot()` nebo runtime detail a porovnat:

```text
outputRenderMs ≈ 0 ms, tickMs vysoké     → problém scheduler/transport/UI
outputRenderMs vysoké, tickMs podobné     → GPU/readback/render bottleneck
outputFrameAgeMs vysoké                   → fronta nebo ztráta autority frame
driftMs a lateFrames rostou               → output clock nestíhá deadline
```

Čistý izolovaný desktopový běh nové verze stále nebyl potvrzen, protože existující desktopová instance používala port 3000. Fyzický output proto zůstává mimo další diagnostické měření.
