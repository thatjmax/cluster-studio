# Cluster Studio

SimHub plugin for the Lian Li SM088X: the 8.8" cluster screen and its RGB LED ring (shift lights, effects), a studio to design dashes per game, and a small Windows app that installs it, keeps it updated and puts an icon in the tray.

## Install
1. Download `Cluster-Studio-Setup.exe` from the [latest release](../../releases/latest).
2. Antivirus first (Bitdefender):
   - Add the folder `C:\ClusterStudio` as an exception.
   - Advanced Threat Defense only accepts .exe files, so also add `C:\ClusterStudio\Cluster Studio.exe` and `C:\ClusterStudio\updates\Cluster-Studio-Setup.exe`.
   - For the very first install, save the setup file into `C:\ClusterStudio\updates\` and run it from there, so it's already covered.
   - If it's still flagged, note the threat name. The lasting fix is code signing (Microsoft Trusted Signing, about $10/month plus an identity check).
3. Run it. It installs to `C:\ClusterStudio`, puts the plugin into SimHub's folder (Windows may ask for admin rights once), and opens the status page `http://127.0.0.1:34600/pc`. Follow any yellow rows there.
4. Restart SimHub if the status page asks. If SimHub asks whether to enable **Lian Li Ring Shift Lights**, click Yes.

Later updates need no steps: every push to `main` publishes a release, installed copies download it to `C:\ClusterStudio\updates\` and install it when no game is running. When the plugin itself changed, the tray icon asks you to restart SimHub.

The repo is public, so no GitHub token is needed.

## Tray icon
Cluster Studio puts an icon by the clock. Windows hides new tray icons behind the ^ arrow; drag it onto the taskbar to keep it visible.
- Double-click: open the studio.
- Right-click: what's running (SimHub, game, LED ring, cluster screen), show or hide the cluster window, install an update, restart SimHub after an update, the status page, notifications, quit.
- Studio → Devices → Cluster Studio has the same notification switches and one to hide the tray icon.

## The cluster window
It's a Microsoft Edge window in full-screen kiosk mode, pinned to the cluster screen.
- Studio → Devices → 8.8″ display → **Cluster screen**: Automatic (the 1920×480 screen) or any screen you pick.
- **Not connected**: hide the window (default) or show it on the main screen instead. Hidden windows reopen by themselves when the screen is back.
- Hide or show it any time from the tray or Devices.

## Layout
- `LianLiRingPlugin.cs`, `EditorServer.cs`, `DashWindow.cs`, `WreckfestFeed.cs`, `Updater.cs` – the SimHub plugin (LED ring, studio server, cluster window, Wreckfest 2 telemetry)
- `studio/` – the studio and cluster page; `python studio/build.py` builds `editor.html` (embedded in the plugin)
- `installer/` – the standard Windows installer template (`tray.ps1` is the tray icon); `installer.config.json` – its settings
- `src/installer-entry.ts` – the app: puts the plugin into SimHub, status checks, tray menu (`src/tray-model.ts`, tested by `bun test src/`)
- `scripts/stage-plugin.mjs` – collects the plugin files into the installer payload
- `ci/stubs` – compile-only stand-ins for SimHub's DLLs; `ci/verify` – checks a build against a real SimHub install

## Releasing
Push to `main`. CI builds the plugin (Windows), checks the studio page, runs the tray tests and publishes `v<version>.<build>` with `Cluster-Studio-Setup.exe` (plus `LianLiRing.dll` and `editor.html` for older installs). Bump `version` in `installer.config.json` for bigger changes.

Before a plugin change, check it against a real SimHub install (CI builds against stand-ins, which only prove it compiles): build `ci/verify/Verify.cs`, put it next to SimHub's `SimHub.Plugins.dll` and `GameReaderCommon.dll` with the built `LianLiRing.dll`, and run `Verify.exe LianLiRing.dll <that folder>`. It must print `VERIFY OK`.

Test the app on Linux: `PLUGIN_DLL=<dll> node installer/build.mjs --linux --no-bump`, then run `release/cluster-studio-linux --install --quiet` with `INSTALLER_INSTALL_DIR=/tmp/x SIMHUB_DIR=<folder with SimHubWPF.exe>`.
