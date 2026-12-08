@echo off
rem WATCHDOG — jagain watcher tetep hidup. Kalau watch.cjs exit/crash,
rem loop ini restart dia setelah 10 detik. Jangan ditutup.
rem Output node dialihkan ke FILE — menulis ke console interaktif Windows
rem itu sinkron; jendela macet/select-mode dulu membekukan SELURUH rantai.
:loop
node deploy\watch.cjs >> deploy\node-outer.log 2>&1
echo [loop] watcher keluar — restart dalam 10 detik...
timeout /t 10 /nobreak >nul
goto loop
