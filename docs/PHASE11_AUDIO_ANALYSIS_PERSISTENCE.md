# Fáze 11 – Audio Analysis běží při minimalizaci

## Implementace

Audio Analysis nyní používá `AudioWorklet` jako audio-clock. Ten generuje analýzní tick z běžícího WebAudio grafu, takže analýza není závislá pouze na throttlovaném `setTimeout` hlavního UI.

- hlavní analýza dál publikuje přes BroadcastChannel, `postMessage` a localStorage snapshot,
- skrytí/minimalizace pouze zastaví kreslení UI,
- audio stream a analýza pokračují,
- při návratu stránky se obnoví UI,
- při nepodporovaném AudioWorkletu zůstává timer fallback,
- při `visibilitychange` se AudioContext znovu aktivuje, pokud byl suspendován.

## Smoke evidence

Headless Edge Audio Analysis test po opravě testovacího serveru ověřil:

- visible fáze: 135 analýzních pozorování,
- hidden fáze: 70 pozorování,
- hidden max stáří stavu: 33 ms,
- hidden waveform draws: 0,
- input track zůstal `live`,
- shown fáze znovu kreslila 91 frame,
- restart lifecycle prošel.

Celý historický audio browser test stále vrací FAIL pouze kvůli starší BPM accuracy podmínce syntetického 120 BPM fixture; persistence/lifecycle část prošla.
