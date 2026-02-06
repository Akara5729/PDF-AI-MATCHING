@echo off
echo ========================================
echo   PDF Matching AI - Starting Server
echo ========================================
echo.

REM Check if Bun is installed
where bun >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Bun is not installed!
    echo Please install Bun from https://bun.sh
    pause
    exit /b 1
)

echo [1/4] Checking dependencies...
if not exist "node_modules" (
    echo Installing root dependencies...
    call bun install
)

if not exist "frontend\node_modules" (
    echo Installing frontend dependencies...
    cd frontend
    call bun install
    cd ..
)

echo.
echo ========================================
echo   Choose Running Mode
echo ========================================
echo.
echo [1] Development Mode
echo     - Frontend dev server (Port 5757) with hot reload
echo     - Backend API (Port 3737)
echo     - Best for: Local development
echo.
echo [2] Production Mode
echo     - Backend serves everything (Port 3737)
echo     - Optimized build, no hot reload
echo     - Best for: Testing production setup / Public access
echo.

choice /c 12 /n /m "Select mode (1 or 2): "

if %ERRORLEVEL%==1 goto dev_mode
if %ERRORLEVEL%==2 goto prod_mode

:dev_mode
echo.
echo ========================================
echo   DEVELOPMENT MODE
echo ========================================
echo.

echo [2/4] Starting Backend Server (Port 3737)...
start "PDF-Backend-DEV" cmd /k "bun run backend/server.ts"
timeout /t 3 /nobreak >nul

echo [3/4] Starting Frontend Dev Server (Port 5757)...
start "PDF-Frontend-DEV" cmd /k "cd frontend && bun run dev"

echo.
echo [4/4] Servers started successfully!
echo.
echo ========================================
echo   Development Servers Running
echo ========================================
echo.
echo   Local Access:
echo   - Frontend:     http://localhost:5757
echo   - Backend API:  http://localhost:3737
echo.
echo   Public Access (via Cloudflare Tunnel):
echo   - Frontend:     https://docu.platka.io
echo   - Backend API:  https://docu-be.platka.io
echo.
echo ========================================
echo.
echo Press any key to open frontend in browser...
pause >nul

start http://localhost:5757

echo.
echo To stop servers, run stop.bat
echo.
exit /b 0

:prod_mode
echo.
echo ========================================
echo   PRODUCTION MODE
echo ========================================
echo.

REM Check if dist exists, if not build it
if not exist "frontend\dist" (
    echo [2/4] Frontend build not found. Building...
    cd frontend
    call bun run build
    set BUILD_ERROR=%ERRORLEVEL%
    cd ..

    REM Check if dist was actually created (real success indicator)
    if not exist "frontend\dist\index.html" (
        echo [ERROR] Frontend build failed! dist folder not created.
        pause
        exit /b 1
    )
    echo [SUCCESS] Frontend built successfully!
) else (
    echo [2/4] Rebuilding frontend for latest changes...
    cd frontend
    call bun run build
    set BUILD_ERROR=%ERRORLEVEL%
    cd ..

    REM Check if dist was actually created (real success indicator)
    if not exist "frontend\dist\index.html" (
        echo [ERROR] Frontend build failed! dist folder not created.
        pause
        exit /b 1
    )
    echo [SUCCESS] Frontend rebuilt successfully!
)

echo [3/4] Starting Production Server (Port 3737)...
start "PDF-Production" cmd /k "bun run backend/server.ts"

echo.
echo [4/4] Production server started successfully!
echo.
echo ========================================
echo   Production Server Running
echo ========================================
echo.
echo   Local Access:
echo   - Application:  http://localhost:3737
echo   - API:          http://localhost:3737/api
echo.
echo   Public Access (via Cloudflare Tunnel):
echo   - Application:  https://docu.platka.io
echo   - API:          https://docu-be.platka.io
echo.
echo ========================================
echo.
echo NOTE: Backend serves both frontend (static files)
echo       and API endpoints on the same port.
echo.
echo Press any key to open application in browser...
pause >nul

start http://localhost:3737

echo.
echo To stop servers, run stop.bat
echo.
exit /b 0
