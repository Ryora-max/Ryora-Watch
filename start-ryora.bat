@echo off
title Ryora Watch
echo ==========================================
echo   RYORA WATCH - daily couple app
echo ==========================================
cd /d C:\Invest
rem Rantai deploy jalan TANPA jendela yang bisa ditutup/macet:
rem dulu window /min bisa ke-close tak sengaja = seluruh pohon proses
rem (cmd + watcher + server) ikut mati, dan mode select console bisa
rem membekukan semua output. Hidden + log ke file = dua vektor itu hilang.
powershell -NoProfile -Command "Start-Process cmd -ArgumentList '/c','deploy\loop.bat' -WorkingDirectory 'C:\Invest' -WindowStyle Hidden"
timeout /t 4 /nobreak >nul
rem pastikan Tailscale funnel aktif (URL tetap, bukan ganti-ganti)
"C:\Program Files\Tailscale\tailscale.exe" funnel --bg 3000 >nul 2>&1
echo.
echo App live 24/7 di:
echo   https://ryora.lyrebird-butterfly.ts.net
echo.
echo Log: deploy\server.log ^& deploy\watch.log
echo (selama laptop nyala — data aman di Turso cloud)
pause
