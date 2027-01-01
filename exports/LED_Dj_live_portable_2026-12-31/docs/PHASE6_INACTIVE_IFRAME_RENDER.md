# Fáze 6 – zastavení skrytého iframe preview

## Co se změnilo

`render_pipeline` nyní respektuje `led-shell-view-active` i v `shellViewOnly` režimu. Po přechodu na jinou stránku skrytý Performance iframe přestane skládat plný preview frame.

## Co zůstává aktivní

Fyzický output a jeho autorita běží v `output-runner.html`, který není `shellViewOnly`. Tato změna tedy neuspává Art-Net/serial output; pouze odstraňuje duplicitní skryté UI renderování.

## Očekávaný dopad

- méně GPU kompozice po přechodu na Settings/Mapping/Audio,
- menší CPU/GPU špičky při navigaci,
- nižší tlak na RAM po více přechodech,
- Performance preview se po návratu znovu aktivuje přes shell notifikaci.

## Kontrola

Kontrakt vyžaduje, aby `isShellViewActive()` nebyla bezpodmínečně aktivní. Živé FPS a fyzické LED po změně zatím zůstávají neověřené kvůli timeoutu čistého browserového běhu.
