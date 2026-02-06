@echo off
title Farmasi SPH - Cloudflare Tunnel
echo ========================================
echo   Cloudflare Tunnel Manager
echo ========================================
echo.

:: Check if cloudflared is installed
where cloudflared >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Cloudflared is not installed.
    echo Visit: https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/install-and-setup/
    echo.
    pause
    exit /b 1
)

echo [INFO] Cloudflare Tunnel Auto-Restart Enabled
echo [INFO] Tunnel will automatically restart if it crashes
echo [INFO] Press Ctrl+C to stop
echo.
echo ========================================
echo.

:START
echo [%date% %time%] Starting Cloudflare Tunnel...
cloudflared tunnel --config "%USERPROFILE%\.cloudflared\platkaio-config.yml" run platkaio

:: If cloudflared exits (crash or error), wait 5 seconds and restart
echo.
echo [%date% %time%] Tunnel stopped. Restarting in 5 seconds...
echo [INFO] Press Ctrl+C now to cancel restart
timeout /t 5

goto START
