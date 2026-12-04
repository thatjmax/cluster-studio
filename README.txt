CLUSTER STUDIO - Lian Li 8.8" cluster + LED ring for SimHub

INSTALL
1. Download Cluster-Studio-Setup.exe from the latest GitHub release.
2. Bitdefender: add C:\ClusterStudio as an exception, plus (Advanced Threat
   Defense) C:\ClusterStudio\Cluster Studio.exe and
   C:\ClusterStudio\updates\Cluster-Studio-Setup.exe. Save the setup file
   into C:\ClusterStudio\updates\ and run it from there the first time.
3. Run it. It puts the plugin into SimHub and opens a status page that says
   exactly what's left to do (restart SimHub, enable the plugin...).

UPDATES
Automatic, when no game is running. The tray icon tells you when SimHub
needs a restart to finish one.

OPEN
Double-click the tray icon, or Start menu > Cluster Studio for the status page.

UNINSTALL
Windows Settings > Apps > Cluster Studio. The plugin stays in SimHub until
you untick it in SimHub > Settings > Plugins (your layouts stay in
SimHub\LianLiRing.json).

WHAT'S WHERE
C:\ClusterStudio\              the app (tray, updates, status page)
SimHub\LianLiRing.dll         the SimHub plugin (drives ring + screen)
SimHub\LianLiRing.json        your profiles, layouts and settings
SimHub\LianLiRing.log         plugin log (Devices > Show log)
SimHub\LianLiRing\           ring USB driver files, studio launcher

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
See UPDATES above. The studio also shows "Update to x.y" when one is out.
Backups: Import / export > Backups (one every 10 minutes while editing, and
before every update).

TROUBLESHOOTING
Ring not connecting: Devices > LED ring shows the reason; quit L-Connect 3
(and its service), which locks the ring.
Build errors: send the red lines from the installer window.
