
/* ═════════ EL PILOTO: un muñeco articulado ═════════
   Sale volando en los choques más bruscos y se sube al techo a celebrar en la meta. */
const HU=[[0,.92,0],[0,1.34,0],[0,1.66,.02],[.38,1.16,.05],[-.38,1.16,.05],[.36,.92,.16],[-.36,.92,.16],[.11,.49,.03],[-.11,.49,.03],[.12,.07,0],[-.12,.07,0],[.2,1.4,0],[-.2,1.4,0],[.1,.9,0],[-.1,.9,0]];
const HP=[[0,1],[1,2],[11,12],[1,11],[1,12],[2,11],[2,12],[13,14],[0,13],[0,14],[11,13],[12,14],[11,14],[12,13],[11,3],[3,5],[12,4],[4,6],[13,7],[7,9],[14,8],[8,10]].map(([a,b2])=>[a,b2,hypot(HU[a][0]-HU[b2][0],HU[a][1]-HU[b2][1],HU[a][2]-HU[b2][2])]);
let pil=null;const armarPiloto=()=>{if(pil){S.remove(pil.G);pil.G.traverse(o=>o.geometry&&o.geometry.dispose())}const G=new T.Group(),c1=sv.c1,c2=sv.c2,seg=(P)=>{const o=new T.Mesh(merge(P),BM.c);o.castShadow=true;o.frustumCulled=false;G.add(o);return o},tu=(r0,r1,k,x=[])=>seg([{c:k,g:cyl([0,0,0],[0,1,0],r0,r1,8)},...x]);
  const to=seg([{c:c2,g:new T.CylinderGeometry(.19,.145,.5,10).scale(1,1,.68).translate(0,.24,0)},{c:0xf4efe2,g:new T.CylinderGeometry(.196,.18,.09,10).scale(1,1,.69).translate(0,.36,0)},{c:0x15171a,g:new T.CylinderGeometry(.15,.15,.05,10).scale(1,1,.7).translate(0,.02,0)},{c:c2,g:bola(.15,0,-.03,0,1,.8,.75,8)},{c:0x15171a,g:cyl([0,.46,0],[0,.56,0],.06,.06,8)}]);
  const ca=seg([{c:c1,g:bola(.145,0,0,0,1,1.06,1.1,14)},{c:0x101315,g:bola(.128,0,-.005,.045,1,.62,1,12)},{c:c2,g:box(.05,.03,.3,0,.14,0)},{c:c1,g:box(.2,.07,.1,0,-.09,.1)}]);
  const br=[0,1].map(()=>tu(.062,.052,c2)),an=[0,1].map(()=>tu(.052,.042,c2)),mu=[0,1].map(()=>tu(.088,.066,c2)),pi=[0,1].map(()=>tu(.066,.052,c2)),mn=[0,1].map(()=>seg([{c:0x1b1d20,g:bola(.055,0,0,0,1,1.15,.9,8)}])),pe=[0,1].map(()=>seg([{c:0x1b1d20,g:box(.09,.09,.25,0,.0,.05)}]));
  G.visible=false;S.add(G);pil={G,to,ca,br,an,mu,pi,mn,pe,p:HU.map(()=>new T.Vector3()),q:HU.map(()=>new T.Vector3()),on:0,t:0}};
const _x=new T.Vector3(),_y=new T.Vector3(),_z=new T.Vector3(),_m4=new T.Matrix4(),_d1=new T.Vector3();
const dibujarPiloto=()=>{const P=pil.p,tubo=(o,a,b2)=>{_y.copy(P[b2]).sub(P[a]);const l=_y.length()||.01;o.position.copy(P[a]);o.quaternion.setFromUnitVectors(EY,_y.divideScalar(l));o.scale.set(1,l,1)},base=(o,at0,arr)=>{_y.copy(arr).normalize();_x.copy(P[11]).sub(P[12]).normalize();_z.crossVectors(_x,_y).normalize();_x.crossVectors(_y,_z);o.quaternion.setFromRotationMatrix(_m4.makeBasis(_x,_y,_z));o.position.copy(at0)};
  base(pil.to,P[0],_d1.copy(P[1]).sub(P[0]));base(pil.ca,P[2],_d1.copy(P[2]).sub(P[1]));for(const i of[0,1]){tubo(pil.br[i],11+i,3+i);tubo(pil.an[i],3+i,5+i);tubo(pil.mu[i],13+i,7+i);tubo(pil.pi[i],7+i,9+i);pil.mn[i].position.copy(P[5+i]);pil.mn[i].quaternion.copy(pil.an[i].quaternion);pil.pe[i].quaternion.setFromUnitVectors(EY,_y.copy(P[7+i]).sub(P[9+i]).normalize()).multiply(_ql.setFromAxisAngle(EY,Math.atan2(_z.x,_z.z)));pil.pe[i].position.copy(P[9+i])}};
/* pose de pie en un sitio: alza los brazos, salta o levanta el pulgar */
const dePie=(o,x,y,z,h,t,modo)=>{const s=sin(h),c=cos(h),j=modo==='fiesta'?abs(sin(t*5.2))*.2:0,ag=modo==='fiesta'?.05+.07*max(0,-sin(t*10.4)):0,w=sin(t*9)*.1;HU.forEach((q,i)=>{let[a,b2,d]=q;if(i<3||i>10)b2-=ag;if(i===7||i===8){d+=ag*1.6;b2-=ag*.4}
  if(modo==='fiesta'){if(i===3||i===4){const e=i===3?1:-1;a=e*.4;b2=1.6-ag;d=.05}if(i===5||i===6){const e=i===5?1:-1;a=e*(.36+w);b2=1.88-ag;d=.05}}else if(modo==='ok'){if(i===3){a=.36;b2=1.22;d=.18}if(i===5){a=.3;b2=1.44;d=.32}if(i===4){a=-.34;b2=1.15;d=-.03}if(i===6){a=-.2;b2=.98;d=.06}}
  o[i].set(x+a*c+d*s,y+b2+j,z-a*s+d*c)})};
const volarPiloto=(c,g)=>{armarPiloto();const D1=_d1.copy(g.n).applyQuaternion(c.Q).multiplyScalar(-1);D1.y=0;D1.normalize();const v=clamp(g.vi*.62,8.5,15),r=()=>Math.random()-.5;
  HU.forEach((q,i)=>{const w=pt(c,(c.moto?0:.36)+q[0]*.8,.42+q[1]*.62+(i>6&&i<11?.2:0),-.1+q[2]+(i>6&&i<11?.45:0)+(q[1]-.9)*.55);pil.p[i].copy(w);const al=(q[1]-.8)*3.2;pil.q[i].copy(w).sub(vA.set(D1.x*(v+al)+r()*1.6,2.9+q[1]*1.0+r(),D1.z*(v+al)+r()*1.6).multiplyScalar(DT))});
  pil.on=1;pil.lim=0;pil.t=0;pil.ac=0;pil.i=c.i;pil.D=D1.clone();pil.caido=0;pil.golpe=0;pil.G.visible=true;pil.h=Math.atan2(D1.x,D1.z)+PI;pil.lado=0;pil.cp=null;sfx('giro',{v:.7,r:.8,eco:.2})};
const animarPiloto=dt=>{if(!pil||!pil.on)return;if(pil.on===2){dibujarPiloto();return}pil.t+=dt;pil.ac+=dt;const P=pil.p,Qp=pil.q;
  if(pil.t<(pil.lim||2.7)){while(pil.ac>=DT){pil.ac-=DT;for(let i=0;i<15;i++){vA.copy(P[i]).sub(Qp[i]).multiplyScalar(.9993);Qp[i].copy(P[i]);P[i].add(vA);P[i].y-=9.81*DT*DT}
    for(let k=0;k<7;k++){for(const[a,b2,l]of HP){vA.copy(P[b2]).sub(P[a]);const d=vA.length()||1e-4,f=(d-l)/d*.5;P[a].addScaledVector(vA,f);P[b2].addScaledVector(vA,-f)}}
    const n=ground(P[0].x,P[0].z,pil.i);pil.i=n.i;for(let i=0;i<15;i++){const y=(i===0?n.y:Y(P[i].x,P[i].z))+(i===2?.15:i<2||i>10?.13:.06);if(P[i].y<y){const vy=P[i].y-Qp[i].y;if(i<3&&vy<-.02&&pil.t-pil.golpe>.12){pil.golpe=pil.t;const w=min(1,-vy/DT/9);sfx('golpe',{v:.35+.5*w,r:1.15});for(let q=0;q<9;q++)dust.add(P[i].x+rr(.5),y,P[i].z+rr(.5),rr(2),.6+Math.random(),rr(2),.9,tone(TH.dust,1),.4,1.7)}P[i].y=y;Qp[i].y=y+vy*.28;Qp[i].x=lerp(Qp[i].x,P[i].x,.13);Qp[i].z=lerp(Qp[i].z,P[i].z,.13)}}
    for(let b2=max(0,floor(n.s/8)-1);b2<=floor(n.s/8)+1;b2++)for(const o of obIdx[b2]||[]){if(o.k!=='arbol'&&o.k!=='casa'&&o.k!=='torre'||pil.t<.12)continue;for(const i of[0,1,2]){const dx=P[i].x-o.x,dz=P[i].z-o.z,R0=(o.rr||.3)+.16,d=hypot(dx,dz);if(d<R0&&d>1e-3&&P[i].y<o.y+7){P[i].x=o.x+dx/d*R0;P[i].z=o.z+dz/d*R0;Qp[i].x=lerp(Qp[i].x,P[i].x,.5);Qp[i].z=lerp(Qp[i].z,P[i].z,.5)}}}}}
  else{ // se levanta y avisa que está bien
    if(!pil.caido){pil.caido=1;pil.x=P[0].x;pil.z=P[0].z;pil.o=P.map(p=>p.clone());pil.de=HU.map(()=>new T.Vector3())}const u=ss(pil.lim||2.7,(pil.lim||2.7)+.9,pil.t);dePie(pil.de,pil.x,Y(pil.x,pil.z)+.05,pil.z,pil.hc??pil.h,pil.t,'ok');for(let i=0;i<15;i++){P[i].lerpVectors(pil.o[i],pil.de[i],u);P[i].y+=sin(u*PI)*(i<3?.02:0);Qp[i].copy(P[i])}}
  dibujarPiloto()};
const volando=()=>pil&&pil.on===1&&(b.muerto||b.cae>0);
/* cámara que persigue al piloto por el aire desde el costado más despejado */
const camVuelo=dt=>{const c=pil.p[1],D1=pil.D;if(!pil.cp){let mj=-1e9;for(const e of[1,-1]){let p=0;for(const o of obstacles){const X2=o.x-b.x,Z2=o.z-b.z,al=X2*D1.x+Z2*D1.z,la=(X2*D1.z-Z2*D1.x)*e;if(al>-3&&al<13&&la>.5&&la<6.5)p-=o.k==='arbol'?1:.4}const y=Y(b.x+D1.x*4+D1.z*e*5,b.z+D1.z*4-D1.x*e*5)-b.y;p-=max(0,y-1);if(p>mj){mj=p;pil.lado=e}}pil.cp=new T.Vector3(b.x-D1.x*1.5+D1.z*pil.lado*4.6,b.y+1.15,b.z-D1.z*1.5-D1.x*pil.lado*4.6);pil.cl=c.clone();fov=48}
  const lej=pil.t>2.7?3.4:4.6,at2=pil.t>2.7?-.2:-1.6;vA.set(c.x+D1.x*at2+D1.z*pil.lado*lej,c.y+.35,c.z+D1.z*at2-D1.x*pil.lado*lej);pil.cp.lerp(vA,1-exp(-dt*(pil.t>2.7?2:3.4)));pil.cp.y=max(pil.cp.y,ground(pil.cp.x,pil.cp.z,pil.i).y+.7);pil.cl.lerp(c,1-exp(-dt*9));cam.position.copy(pil.cp);cam.lookAt(pil.cl);pil.hc=Math.atan2(cam.position.x-c.x,cam.position.z-c.z);fov+=((pil.t>2.7?40:50)-fov)*min(1,dt*2)};

/* ═════════ CINEMÁTICA DE META ═════════ paso bajo el arco, seguimiento y celebración en el techo */
let cineT=-1,cineFn=null,cineS=0;const CON=[0xe8431c,0xf2a516,0xf4efe2,0x1f8a7d,0x1d5fb8,0xc92f5e];
const confeti=(x,y,z,n,vy,sp=5)=>{while(n-->0)conf.add(x+rr(.6),y,z+rr(.6),rr(sp*2),vy*(.5+Math.random()*.8),rr(sp*2),2.6+Math.random()*2,CON[Math.random()*6|0],.12+Math.random()*.08,.11)};
const cineIni=(tit,sub,fn)=>{cineT=0;cineS=0;cineFn=fn;$('cine').hidden=false;$('ct').textContent=tit;$('cs').textContent=sub;$('cn').textContent=ST.name;$('hud').hidden=true;requestAnimationFrame(()=>$('cine').classList.add('on'));for(const e of[-1,1]){const w=place(FIN,e*5.3);confeti(w.x,surf(FIN,e*5.3)+4.6,w.z,calm?20:110,5)}};
const cineOff=()=>{if(cineT<0)return;cineT=-1;$('cine').hidden=true;$('cine').classList.remove('on');if(pil){pil.on=0;pil.G.visible=false}};
const cineSalta=()=>{if(cineT>.6&&cineFn){const f=cineFn;cineFn=null;f()}};
const cineLento=()=>cineT>=0&&cineT<1.9&&!calm?.38:1;
const cine=dt=>{if(cineT<0)return false;cineT+=dt;animo=1;const quieto=b.vel<1.2;
  // humo de color y confeti en el arco
  if(cineT<5&&Math.random()<dt*26){const e=Math.random()<.5?-1:1,w=place(FIN+1,e*6.4);dust.add(w.x,surf(FIN,e*6)+.4,w.z,rr(1.2),1.6+Math.random()*1.6,rr(1.2),2.2,e>0?sv.c1:sv.c2,.5,3.2)}
  if(cineS<1&&cineT>1.9)cineS=1;if(cineS<2&&(cineT>3.4&&quieto||cineT>7.5)){cineS=2;cineT2=0;armarPiloto();pil.on=2;pil.G.visible=true;sfx('perfecto',{v:.6,r:1})}
  if(cineS===2){cineT2+=dt;const h=b.h,al=VEH?.03:max(MOD[sv.mod].C[1],1.39)+.03,w=pt(b,VEH?.85:0,al,-.2),cae=(1-ss(0,.35,cineT2))*.7;dePie(pil.p,w.x,w.y+cae,w.z,cineA+PI*0,cineT2,'fiesta');if(Math.random()<dt*(calm?6:55))confeti(b.x+rr(5),b.y+4.6,b.z+rr(5),2,.4,1.2);if(cineT2>4.6)cineSalta()}
  // tomas
  if(cineS===0){const e=(floor(FIN)%2?1:-1),w=place(FIN+13,e*4.3);cam.position.set(w.x,surf(FIN+13,e*4.3)+.62,w.z);look.set(b.x,b.y+.75,b.z);cam.lookAt(look);const d=cam.position.distanceTo(look);fov=clamp(2*Math.atan(3.4/max(d,1))*180/PI,24,62)}
  else if(cineS===1){const u=cineT-1.9,a=b.h+PI*.82-u*.34,D2=5.6;cam.position.set(b.x+sin(a)*D2,max(b.y+1.45+u*.22,ground(b.x+sin(a)*D2,b.z+cos(a)*D2,b.i).y+.6),b.z+cos(a)*D2);look.set(b.x,b.y+.8,b.z);cam.lookAt(look);cam.rotateZ(.05);fov=44}
  else{const a=b.h+.62-(calm?0:cineT2*.13),D2=(VEH?4.8:7.2)-.8*ss(0,4,cineT2);cineA=a;cam.position.set(b.x+sin(a)*D2,max(b.y+.75+cineT2*.12,ground(b.x+sin(a)*D2,b.z+cos(a)*D2,b.i).y+.5),b.z+cos(a)*D2);look.set(b.x+cos(a)*(innerWidth>640?.9:0),b.y+(VEH?1.05:1.72),b.z-sin(a)*(innerWidth>640?.9:0));cam.lookAt(look);fov=46}
  return true};let cineT2=0,cineA=0;
