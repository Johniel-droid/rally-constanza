import base64,re
R=lambda f:open('src/'+f).read()
u=lambda f,t:'data:image/%s;base64,'%t+base64.b64encode(open(f,'rb').read()).decode()
g=R('game.js').replace('/*AUDIO*/',R('audio.js')).replace('/*ESCUELA*/',R('escuela.js'))
h=(R('head.html')+R('track.js')+'\n'+R('circuito.js')+R('world.js').replace('/* ───────── MODELOS','const calm=matchMedia("(prefers-reduced-motion:reduce)").matches;\n/* ───────── MODELOS',1)+R('auto.js')+R('coche.js')+R('choque.js')+R('parabrisas.js')+R('moto.js').replace('/*MODELO*/',R('moto_modelo.js'))+R('cine.js')+R('fx.js')+g).replace('@CART@',u('arte/carteles.jpg','jpeg'))
open('index.html','w').write(h)
open('/tmp/r.js','w').write(h.split('<script>\n')[-1].split('</script>')[0])
