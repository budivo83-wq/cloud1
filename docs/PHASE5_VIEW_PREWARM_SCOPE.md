# Fáze 5 – rozsah GPU prewarmu při přechodu mezi stránkami

## Co se změnilo

Shell view už nekompiluje celý GPU render bank při otevření každé stránky.

- `index.html` (Performance) a `shadertoy.html` zůstávají plně GPU-předhřáté.
- `settings.html`, `mapping.html`, `audio-analysis.html` a další UI view pouze nastartují UI; nepotřebují vlastní GPU bank.
- `strictStartupPrewarm` původní úplný prewarm stále vynutí.

## Proč

Každý nový iframe mohl při navigaci opakovat importy a synchronní driver kompilaci. To vytvářelo špičku CPU/RAM právě během přechodu a mohlo blokovat animaci. Změna odděluje UI stránku od GPU renderovacího view.

## Kontrola

- `npm.cmd run test:startup-prewarm-contract` – PASS
- `npm.cmd run check:js` – PASS, 583 aktivních JS souborů

Živé FPS po změně zatím nelze tvrdit jako ověřené: čistý port 3101 v Edge skončil `ERR_CONNECTION_TIMED_OUT`.
