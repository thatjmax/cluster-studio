@echo off
REM Cluster Studio installer / updater. Double-click to install or update (it asks for admin rights).
REM Your layouts and settings are kept, and backed up first.
REM Optional: Install-ClusterStudio.bat "D:\Games\SimHub" if SimHub is installed somewhere else.
REM Cluster Studio runs this with -Quiet when you click "Install update".
net session >nul 2>&1
if errorlevel 1 (
  powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -ArgumentList '%*' -Verb RunAs"
  exit /b
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0install.ps1" %*
if errorlevel 1 (
  echo.
  echo The installer stopped early. If you didn't see an error, antivirus may have closed it.
  echo A log is saved at %TEMP%\ClusterStudio-install.log
  pause
)
