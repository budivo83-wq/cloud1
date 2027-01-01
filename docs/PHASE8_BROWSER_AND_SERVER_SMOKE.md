# Fáze 8 – oddělení HTTP diagnostiky od browseru

## Zjištění

Přímé připojení Edge z externí desktopové relace na dočasný port timeoutovalo. Projektový health test, který spouští server i klienta ve stejné relaci, ale prošel. Timeout proto neberu jako potvrzenou chybu HTML/server routingu.

## Ověřené testy

- `npm.cmd run test:server-health` – PASS
  - `/api/health`
  - `/`
  - shader asset
  - runtime manifest
- `npm.cmd run test:pixel-preview-browser` – PASS
  - 2D i WebGL backend
  - 300×16 LED matrix
  - 0 frame gaps
- `npm.cmd run test:animation-webgl-edge-smoke` – PASS
  - shader boot, thumbnails, fade/audio/pixels, warmup
  - 36 zero-weight transition cases

Tím je headless GPU/preview cesta ověřená. Fyzické LED a desktopový browser s aktuálním profilem stále vyžadují běh přímo v uživatelově lokální relaci.
