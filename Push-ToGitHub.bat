@echo off
REM One-time: uploads Cluster Studio to github.com/thatjmax/cluster-studio.
REM GitHub opens in your browser to sign in the first time.
cd /d "%~dp0"
where git >nul 2>&1 || (
  echo Installing Git...
  winget install --id Git.Git -e --silent --accept-source-agreements --accept-package-agreements
  set "PATH=%PATH%;%ProgramFiles%\Git\cmd"
)
git push -u https://github.com/thatjmax/cluster-studio.git main
if errorlevel 1 ( echo. & echo Upload failed. Copy the lines above and send them over. ) else ( echo. & echo Done. The 6.8 release appears under Releases in about a minute. )
pause
