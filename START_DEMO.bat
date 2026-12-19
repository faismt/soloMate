@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 20.19.6+ first. & pause & exit /b 1)
if not exist node_modules\express (
  echo Installing project dependencies...
  call npm ci
  if errorlevel 1 (echo Installation failed. See README.md. & pause & exit /b 1)
)
if not exist frontend\dist\solomate\browser\index.html (
  call npm run build
  if errorlevel 1 (echo Build failed. See README.md. & pause & exit /b 1)
)
echo.
echo When SoloMate API is listening, open http://localhost:4000
echo Stop the server with Ctrl+C.
call npm start
pause
