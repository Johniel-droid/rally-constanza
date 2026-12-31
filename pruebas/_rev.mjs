import { abrir, navegador } from './comun.mjs';
import { revisar } from './pistas.mjs';
const B=await navegador();const [,,veh,...L]=process.argv;const pg=await abrir(B,'dist/index.html',{guardado:'{"cal":4,"dano":"suave","v":5,"fab":2}'});
for(const t of L.map(Number)){const r=await revisar(pg,+veh,t);console.log(r.nombre,'dentro',JSON.stringify(r.dentro).slice(0,200),'escalon',r.escalon,'salto',JSON.stringify(r.salto),'vuelve',r.vuelve);
 console.log('  ',await pg.evaluate(()=>{const o=[];for(const [m,sk] of [['tt',1],['tt',.95],['tt',.9]]){rally.semilla=5;rally.start(m);rally.D.auto=sk;let i=0,h=0,p=0,w=[],g=0;while(rally.info()[0]!=='done'&&i++<60*600){rally.tick(1/60);const b=rally.b;h=Math.min(h,b.P.y-.52-rally.terreno(b.P.x,b.P.z,b.i).y);if(b.pen>p){p=b.pen;w.push(b.s|0)}if((b.caidas||0)>g){g=b.caidas;w.push('c'+(b.s|0))}}o.push(sk+': '+rally.info()[1]+'s daño '+rally.b.dn.tot.toFixed(2)+' hondo '+h.toFixed(2)+' cae '+w)}return o.join(' | ')}));}
console.log(pg.errores);await B.close();
