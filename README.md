# Cluster Studio

SimHub plugin for the Lian Li SM088X 8.8" screen: a telemetry cluster on the screen and shift lights on its RGB ring.

## Install
**Use Releases, not the green Code button.** Download the latest `ClusterStudio-x.y.zip` from [Releases](../../releases), unzip, run `Install-ClusterStudio.bat`.
After that, updates install from inside Cluster Studio (Devices → Check for updates, or the green **Update** button): the plugin downloads them itself, with no installer or admin prompt. The cluster window is a Microsoft Edge kiosk window on the 8.8" screen.

## Layout
- `LianLiRingPlugin.cs`, `EditorServer.cs` – SimHub plugin (ring over USB, local web server for the studio and cluster)
- `DashWindow.cs` – opens the cluster in Edge and keeps it on the 8.8" screen; `Updater.cs` – in-app updates; `WreckfestFeed.cs` – Wreckfest 2 telemetry
- `app/` – the old WebView2 app (not shipped since 6.24)
- `start.html` – what the Cluster Studio shortcut opens: finds SimHub and opens the studio
- `studio/` – studio and cluster front end; `python studio/build.py` writes `editor.html`
- `install.ps1` – first install (copies the ready-built plugin, makes shortcuts); `$version` here is the release version
- `libusb/` – libusb 1.0 (LGPL-2.1), x86 and x64

## Releasing
Before releasing a plugin change, check it against a real SimHub install (CI builds against stand-ins in `ci/stubs`, which only prove it compiles): build `ci/verify/Verify.cs`, put it next to SimHub's `SimHub.Plugins.dll` and `GameReaderCommon.dll` with the built `LianLiRing.dll`, and run `Verify.exe LianLiRing.dll <that folder>`. It must print `VERIFY OK` (it runs the plugin's update loop for real).

Bump `$version` in `install.ps1` and push to `main`. The Release workflow builds the plugin, packages the zip and publishes `v<version>` with `LianLiRing.dll` and `editor.html` attached; those two files are what in-app updates download.
