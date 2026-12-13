@echo off
setlocal
echo 1/3 Bagimliliklar yukleniyor...
call npm install --legacy-peer-deps
if errorlevel 1 exit /b 1

echo 2/3 Web derlemesi aliniyor (dist/)...
call npm run build
if errorlevel 1 exit /b 1

echo 3/3 Windows setupli EXE (NSIS) olusturuluyor...
call npx electron-builder --win nsis
if errorlevel 1 exit /b 1

echo.
echo Setup EXE hazir! Dosya konumu:
echo   release\Uyanik Setup 1.0.0.exe
pause
