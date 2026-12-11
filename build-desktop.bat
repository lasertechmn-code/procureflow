@echo off
setlocal EnableExtensions
cd /d "%~dp0"

rem Usage: build-desktop.bat [1|2|3] [--skip-install]

set "CHOICE=%~1"
set "SKIP_INSTALL="
if /i "%~1"=="--skip-install" set "SKIP_INSTALL=1" & set "CHOICE="
if /i "%~2"=="--skip-install" set "SKIP_INSTALL=1"

where npm >nul 2>&1
if errorlevel 1 (
    echo [ERROR] npm was not found on PATH. Install Node.js and try again.
    goto :fail
)

if defined CHOICE goto :validate

:menu
echo.
echo ============================================
echo   ProcureFlow Desktop Build
echo ============================================
echo   1. Standalone EXE ^(single portable file^)
echo   2. Portable folder ^(release\win-unpacked^)
echo   3. MSI installer
echo   Q. Quit
echo ============================================
set /p "CHOICE=Select an option: "

:validate
if /i "%CHOICE%"=="Q" goto :end
if "%CHOICE%"=="1" (
    set "TARGET=portable"
    set "LABEL=Standalone EXE"
    goto :build
)
if "%CHOICE%"=="2" (
    set "TARGET=dir"
    set "LABEL=Portable folder"
    goto :build
)
if "%CHOICE%"=="3" (
    set "TARGET=msi"
    set "LABEL=MSI installer"
    goto :build
)
echo Invalid option: %CHOICE%
set "CHOICE="
goto :menu

:build
echo.
echo ==^> Building: %LABEL%

if not defined SKIP_INSTALL (
    echo.
    echo ==^> Installing dependencies
    call npm install || goto :fail
)

echo.
echo ==^> Generating application icon
call npm run icon || goto :fail

echo.
echo ==^> Stopping running instances and cleaning dist
taskkill /f /im ProcureFlow.exe >nul 2>&1
if exist dist rmdir /s /q dist
if exist release\win-unpacked rmdir /s /q release\win-unpacked

echo.
echo ==^> Building web bundle
call npm run build || goto :fail

echo.
echo ==^> Packaging with electron-builder ^(%TARGET%^)
call npx electron-builder --win %TARGET% --x64 || goto :fail

echo.
echo ==^> Done. Output:
if "%TARGET%"=="dir" (
    echo   %~dp0release\win-unpacked\ProcureFlow.exe
) else (
    dir /b "release\*.exe" "release\*.msi" 2>nul
    echo   Location: %~dp0release
)
goto :end

:fail
echo.
echo [ERROR] Build failed.
endlocal
pause
exit /b 1

:end
endlocal
pause
exit /b 0
