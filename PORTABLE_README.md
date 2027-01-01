# LED Dj Live – přenositelná verze

## Spuštění ve Windows

1. Rozbal celý ZIP do běžné složky, například `C:\LED_Dj_live`.
2. Spusť `Start_LED_Engine.cmd`.
3. Launcher otevře aplikaci v samostatném okně Edge na `http://localhost:3000`.
4. Pro ukončení zavři okno aplikace. Launcher ukončí i vlastní Node server.

## Požadavky

- Windows 10/11
- Node.js LTS s příkazem `node` a `npm`
- Microsoft Edge nebo Google Chrome
- pro fyzický výstup správně nastavená síťová karta, Art-Net node nebo sériové zařízení

Balíček obsahuje aktuální `node_modules`. Pokud se na novém počítači nespustí kvůli rozdílné verzi Node.js, otevři PowerShell v této složce a spusť:

```powershell
npm install
```

Potom znovu spusť `Start_LED_Engine.cmd`.

## Síť a LED výstup

Před prvním fyzickým výstupem zkontroluj:

- `.env.local` – výchozí Art-Net IP, port, počet pásků a pixely na pásek,
- `data/artnet-live-config.json` – uložené nastavení z aplikace,
- stránku `Settings` a následně `Mapping`.

IP adresy jsou přeneseny z tohoto počítače a na jiné síti je může být nutné změnit. Po startu je fyzický výstup bezpečně vypnutý; zapínej ho až po kontrole cílové IP a mapování.

## Co je součástí

- Performance, Settings, Mapping a Shorts
- Gallery, Editor, Selector a ShaderToy workspace
- všech 51 GPU shaderů
- 10 aktivních barevných palet
- audio analýza, beat/phrase UI, sequencer a runtime server
- uložená knihovna animací, mapování a bezpečný runtime stav
- Windows launcher a serverové závislosti

## Co není součástí

Git historie, lokální Edge profil, dočasné soubory, testovací cache a staré logy. Tyto soubory nejsou pro běh aplikace potřebné a na novém počítači se vytvoří znovu.
