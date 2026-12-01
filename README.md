# Cluster Studio

SimHub plugin and Windows app for the Lian Li SM088X 8.8" screen: a telemetry cluster on the screen and shift lights on its RGB ring.

## Install
**Use Releases, not the green Code button.** Download the latest `ClusterStudio-x.y.zip` from [Releases](../../releases), unzip, run `Install-ClusterStudio.bat`.
After that, Cluster Studio updates itself: it shows **Install update** when a new release is out.

## Layout
- `LianLiRingPlugin.cs`, `EditorServer.cs` – SimHub plugin (ring over USB, local web server for the studio and cluster)
- `app/` – Cluster Studio window (WebView2)
- `studio/` – studio and cluster front end; `python studio/build.py` writes `editor.html`
- `install.ps1` – builds on the PC (needs SimHub installed) and installs; `$version` here is the release version
- `libusb/` – libusb 1.0 (LGPL-2.1), x86 and x64

## Releasing
Bump `$version` in `install.ps1` and push to `main`. The Release workflow packages the zip and publishes `v<version>`.
