@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js nebyl nalezen. Nainstaluj Node.js LTS a spust tento soubor znovu.
  pause
  exit /b 1
)
if not exist "%~dp0node_modules\express\package.json" (
  echo Chybi zavislosti. Spoustim npm install...
  call npm.cmd install
  if errorlevel 1 (
    echo Instalace zavislosti selhala.
    pause
    exit /b 1
  )
)
start "" wscript.exe "%~dp0launch.vbs"
