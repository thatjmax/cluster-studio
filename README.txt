CLUSTER STUDIO - Lian Li 8.8" cluster + LED ring for SimHub

INSTALL / UPDATE
1. Unzip anywhere.
2. Double-click Install-ClusterStudio.bat (it asks for admin rights).
   It builds everything, closes SimHub, installs, restarts and opens
   Cluster Studio. Run it again for every update: it replaces the old
   version in place and keeps your layouts.
3. First time only: if SimHub asks to enable "Lian Li Ring Shift Lights",
   click Yes.
If SimHub lives somewhere else: Install-ClusterStudio.bat "D:\SimHub"

OPEN
Start menu or Desktop > Cluster Studio. It is its own app (no browser).
It starts SimHub in the background if needed, and its loading screen says
exactly what it is waiting for if something is wrong.

UNINSTALL
Windows Settings > Apps > Installed apps > Cluster Studio > Uninstall.
You can keep your layouts (LianLiRing.json) for a later reinstall.

WHAT'S WHERE
SimHub\LianLiRing.dll         the SimHub plugin (drives ring + screen)
SimHub\LianLiRing.json        your profiles, layouts and settings
SimHub\LianLiRing.log         plugin log (Devices > Show log)
SimHub\LianLiRing\           Cluster Studio app, ring USB driver files

STUDIO
Screen   design the 1920x480 cluster, multiple pages per profile
Ring     drag across the LEDs to draw zones
Effects  edge lights per side (shift, spotter, brake, flags...) + effects
Devices  ring/screen status, test effects and patterns, Stream Deck
Test bench (bottom bar) drives the real hardware with values you set.

STREAM DECK / BUTTON BOXES (web requests, GET)
  http://127.0.0.1:34568/api/action/page-next      (also page-prev, page?value=2)
  http://127.0.0.1:34568/api/action/brightness-up  (also brightness-down)
  http://127.0.0.1:34568/api/action/ring-toggle
  http://127.0.0.1:34568/api/action/effects-toggle
Stream Deck: built-in "Website" action, tick "GET request in background".

CUSTOM GAMES (UDP)
Send to 127.0.0.1:34567: {"health":72,"armor":40,"hit":1} or health=72;ammo=30
Use custom:health etc. as data in gauges, zones and edge lights.

Keys the combat layouts use (send any you have, ~10-30 times a second):
  health 0-100   armor 0-100   special 0-1   hit 1 (then 0)   kills
  weapon "Missiles"   (text: shown as-is in the Weapon gauge)
  weapon_slot 2       (or a number; the gauge maps it to its name list)
  ammo 12   ammo_max 30
BeamNG Lua (in your mod), once per update:
  local s = s or require('socket').udp()
  s:sendto(jsonEncode({health=h, weapon=name, weapon_slot=i, ammo=a, ammo_max=m}), '127.0.0.1', 34567)

UPDATING
Cluster Studio checks GitHub by itself and shows a green "Update to x.y"
button (also Devices > Check for updates). Click it: the screens update
straight away. If the plugin changed too, it finishes the next time SimHub
starts. No installer, no admin prompt. Offline? Devices > Install from file,
and pick the release zip.
Backups: Import / export > Backups (one every 10 minutes while editing, and
before every update).

TROUBLESHOOTING
Ring not connecting: Devices > LED ring shows the reason; quit L-Connect 3
(and its service), which locks the ring.
Build errors: send the red lines from the installer window.
