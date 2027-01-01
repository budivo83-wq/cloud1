# Phase 3 — GPU-first transitions

## Stav

První runtime zásah je hotový. Při aktivním fade už `renderFreshFrame()` nejde automaticky do CPU compositoru. Nejprve zkusí připravený GPU transition frame z `renderGpuFrame()`; CPU blend zůstává fallbackem pro cold shader, neúspěšný readback nebo držený poslední GPU frame.

## Proč

Runtime audit ukázal, že výstupní hodiny při zapnutém outputu žádají čerstvý frame na každý tick. Staré pořadí při aktivním fade vždy spustilo CPU složení a teprve mimo fade použilo GPU. Tím se při každém přepnutí zbytečně násobila práce a právě přechod byl méně plynulý než běžná animace.

## Změna

- GPU transition je první volba.
- `gpu-buffer-hold` se nepovažuje za dokončený transition frame a nechává prostor CPU fallbacku.
- Při úspěšném GPU transitionu se zachovává poslední frame cache i diagnostika rendereru.
- Přidán contract check, který hlídá GPU-first větev.

## Ověření

- `npm.cmd run check:js` — PASS, 583 aktivních JS souborů.
- `npm.cmd run test:transition-contract` — PASS.
- `npm.cmd run test:render-backend-policy` — PASS.
- `npm.cmd run test:gpu-scene-audio` — PASS.
- `npm.cmd run test:preview-budget-pressure-contract` — PASS.
- `npm.cmd run test:animation-webgl-transition-matrix` — PASS, 4 dávky / 63 kombinací.

## Co ještě není potvrzené

Čistý desktopový benchmark nové verze proti starému fade zatím není k dispozici. Existující Edge běh ukázal preview 60 FPS, live output kolem 53 FPS, CPU přibližně 35 % a RAM přibližně 91 %, ale běžel přes již existující server na portu 3000. Další krok je změřit stejnou kopii s odděleným serverem a sledovat `renderMs`, `output tickMs`, `outputFrameAgeMs` a skutečný drop/late poměr při 10–20 rychlých přepnutích scén.
