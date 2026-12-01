import os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
import re
s=open('shell.html').read()
a=open('app.js').read().replace("F('Name',tx('p.Game',p.Game.split('|')[0]===p.Game?p.Game:p.Game))","F('Game name',tx('p.Game',p.Game))")
out=s.replace('/*CORE*/',open('core.js').read()).replace('/*RING*/',open('ring.js').read()).replace('/*APP*/',a).replace('/*KIOSK*/',open('kiosk.js').read())
open('../editor.html','w').write(out)  # the plugin embeds editor.html
open('/tmp/s.js','w').write(re.findall(r'<script>(.*?)</script>',out,re.S)[0])
