# Fáze 9 – sériová GPU regresní zátěž

## Výsledek

Po fázích 5–7 proběhla kompletní transition matrix sériově:

- 4 batch průchody,
- 63 kombinací,
- každý batch dokončen,
- `cacheHits: 20` v plných batších,
- bez timeoutu při sériovém běhu.

Paralelní spuštění matrix spolu s output burn-inem jednou vyvolalo timeout prvního batchu. Samostatný první batch následně prošel za přibližně 32 s; šlo tedy o kolizi headless GPU zátěží, ne o reprodukovanou chybu změn shell cache.

## Další ověření

- output burn-in – PASS,
- server health – PASS,
- pixel preview 2D/WebGL – PASS,
- animation WebGL smoke – PASS.

GPU matrix je proto validována sériově; paralelní headless GPU testy se nemají spouštět současně.
