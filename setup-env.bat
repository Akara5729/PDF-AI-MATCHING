@echo off
echo ========================================
echo   PDF Matching AI - Setup Environment
echo ========================================
echo.

if exist .env (
    echo .env file already exists.
    echo.
    choice /C YN /M "Do you want to edit it"
    if errorlevel 2 goto :end
    if errorlevel 1 goto :edit
) else (
    echo Creating .env file from template...
    copy .env.example .env >nul
    echo .env file created successfully!
    echo.
)

:edit
echo.
echo Please enter your Cloudflare credentials:
echo.

set /p ACCOUNT_ID="Cloudflare Account ID: "
set /p API_TOKEN="Cloudflare API Token: "

echo.
echo Writing credentials to .env file...

(
echo # Cloudflare Workers AI Configuration
echo.
echo CLOUDFLARE_ACCOUNT_ID=%ACCOUNT_ID%
echo CLOUDFLARE_API_TOKEN=%API_TOKEN%
echo.
echo # Server Configuration
echo PORT=3737
) > .env

echo.
echo ========================================
echo   Setup Complete!
echo ========================================
echo.
echo Credentials saved to .env file
echo You can now run: start.bat
echo.

:end
pause
