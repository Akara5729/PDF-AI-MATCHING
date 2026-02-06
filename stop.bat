@echo off
echo ========================================
echo   PDF Matching AI - Stopping Servers
echo ========================================
echo.

echo Stopping Backend Server (Port 3737)...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :3737') do (
    taskkill /F /PID %%a >nul 2>nul
)

echo Stopping Frontend Server (Port 5757)...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :5757') do (
    taskkill /F /PID %%a >nul 2>nul
)

echo.
echo Closing server windows...
taskkill /FI "WindowTitle eq PDF-Matching-Backend*" /F >nul 2>nul
taskkill /FI "WindowTitle eq PDF-Matching-Frontend*" /F >nul 2>nul

echo.
echo ========================================
echo   All Servers Stopped!
echo ========================================
echo.
pause
