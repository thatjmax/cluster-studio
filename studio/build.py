import os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
import re
s=open('shell.html').read()
a=open('app.js').read().replace("F('Name',tx('p.Game',p.Game.split('|')[0]===p.Game?p.Game:p.Game))","F('Game name',tx('p.Game',p.Game))")
out=s.replace('/*CORE*/',open('core.js').read()).replace('/*RING*/',open('ring.js').read()).replace('/*APP*/',a).replace('/*KIOSK*/',open('kiosk.js').read())
ver=re.search(r"\$version = '([0-9.]+)'",open('../install.ps1').read()).group(1)
api=re.search(r"ApiLevel = ([0-9]+)",open('../Updater.cs').read()).group(1)
out=out.replace('/*VER*/',ver).replace('/*API*/',api)
open('../editor.html','w').write(out)  # the plugin embeds editor.html
open('/tmp/s.js','w').write(re.findall(r'<script>(.*?)</script>',out,re.S)[0])
