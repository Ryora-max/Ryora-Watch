@echo off
rem WATCHDOG — jagain watcher tetep hidup. Kalau watch.cjs exit/crash,
rem loop ini restart dia setelah 10 detik. Jangan ditutup.
:loop
node deploy\watch.cjs
echo [loop] watcher keluar — restart dalam 10 detik...
timeout /t 10 /nobreak >nul
goto loop
