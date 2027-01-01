# Fáze 7 – omezený cache stránek

## Co se změnilo

Shell nyní drží maximálně dvě UI iframe stránky:

- aktivní stránku,
- Performance (`index.html`), pokud je načtená,
- případně jednu další nejnověji použitou sekundární stránku.

Starší sekundární iframe se po 1,8 s od posledního přechodu odebere z DOM. Při návratu se znovu načte, takže chování stránky zůstává dostupné, ale paměť a GPU/DOM zdroje se neuplatňují pro celý průchod aplikací.

## Očekávaný dopad

- nižší RAM po opakovaném přepínání stránek,
- méně skrytých JS/DOM listenerů,
- menší tlak na WebGL kontexty a kompozici,
- Performance iframe zůstává chráněný kvůli runner relé.

## Kontrola

- `npm.cmd run test:shell-frame-cache-contract` – PASS
- `npm.cmd run check:js` – PASS

Živý browser/LED výstup zůstává k ověření po odstranění timeoutu čistého Edge běhu.
