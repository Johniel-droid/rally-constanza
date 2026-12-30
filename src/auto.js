
/* ═════════ FÍSICA DEL CARRO ═════════
   Cuerpo rígido en 3D con cuatro ruedas. Cada rueda tiene suspensión y su propio agarre; el motor pasa por
   embrague y caja. Los choques son impulsos en el punto del golpe: empujan, hacen girar y abollan. */
const DT=1/120,RR=.32; // paso de tiempo y radio de la rueda
const AUTO={
  masa:1190, inercia:[1450,1250,560],           // kg; cabeceo, guiñada, balanceo
  muelle:27000, amort:3900, barra:15000,        // suspensión
  freno:4300, frenoMano:1,                      // par de freno por eje
  giroMax:.6, ayuda:1                           // ángulo de dirección; ayuda de estabilidad (0 a 1)
};
/* CAJA: cuánto multiplica cada marcha la fuerza del motor (reversa, neutro, 1.ª a 5.ª) */
const CAJA=[-16.5,0,16.6,11.2,8.4,6.7,5.4];
const PAR=[[0,0],[600,130],[1200,215],[2000,350],[2800,450],[4000,460],[5200,405],[6200,325],[7000,240],[7300,170],[7900,0]]; // rpm → fuerza (Nm)
const par=r=>{for(let i=1;i<PAR.length;i++)if(r<PAR[i][0]){const[a,x]=PAR[i-1],[c,y]=PAR[i];return x+(y-x)*(r-a)/(c-a)}return 0};
const RPS=60/(2*PI),VMAX=g=>7200/RPS/CAJA[g+1]*RR; // velocidad (m/s) a 7200 rpm en cada marcha
const motorNuevo=()=>({we:95,g:0,on:true,lim:0,om:0,tc:0});
/* TREN MOTRIZ: motor → embrague → caja → ruedas. Lo usan igual la pista y la escuela de cambios.
   emb: 1 = pedal pisado (motor suelto), 0 = pedal arriba (motor unido a las ruedas) */
function tren(m,gas,emb,dt,I,carga,pot=1){const n=8,h=dt/n,rel=CAJA[m.g+1],cap=820*(1-emb)**1.7;let tc=0;m.calo=false;
  for(let k=0;k<n;k++){const rpm=m.we*RPS;m.lim=max(0,m.lim-h);if(rpm>7450)m.lim=.045;
    let te=0;if(m.on){te=(m.lim>0?0:par(rpm)*clamp(gas*1.15-rpm/8000*(1-gas)*.9,0,1)*pot)-(18+rpm*.0125);if(rpm<950)te+=min(150,(950-rpm)*.75)}else te=-m.we*1.2;
    tc=m.g?clamp((m.we-m.om*rel)*13,-cap,cap):0;m.we=max(0,m.we+(te-tc)/.2*h);
    m.om+=(tc*rel*.92-carga(m.om))/I*h}
  if(m.on&&m.we*RPS<430){m.on=false;m.calo=true}m.tc=tc;m.resb=m.g?m.we-m.om*rel:0;return tc}

const _v=()=>new T.Vector3(),vA=_v(),vB=_v(),vC=_v(),vD=_v(),vE=_v(),vF=_v(),vN=_v(),fw=_v(),up=_v(),lf=_v(),FT=_v(),TT=_v(),qi=new T.Quaternion(),qa=new T.Quaternion(),EY=new T.Vector3(0,1,0);
const CGY=.52,SUSP=.74,RU=[[.76,.12,1.27],[-.76,.12,1.27],[.76,.12,-1.23],[-.76,.12,-1.23]]; // izquierda es +x
const suelo=(x,z,i)=>{let n=near(x,z,i,12);if(abs(n.d)>13)n=near(x,z);n.y=terr(x,z,n)+chop(n.s,n.d)*.3;return n};
const PC=[[.78,-.19,1.98],[-.78,-.19,1.98],[.78,-.17,-1.95],[-.78,-.17,-1.95],[.84,.3,1.7],[-.84,.3,1.7],[.84,.36,-1.8],[-.84,.36,-1.8],[.6,.88,.15],[-.6,.88,.15],[.6,.9,-1.05],[-.6,.9,-1.05]];
const PH=[[.84,1.98],[-.84,1.98],[.84,-1.95],[-.84,-1.95],[0,2.02],[0,-2],[.86,.7],[-.86,.7],[.86,-.7],[-.86,-.7]];

function fresh(s,d,o){const p=place(s,d),g=suelo(p.x,p.z,floor(s)),c={P:new T.Vector3(p.x,g.y+CGY+.05,p.z),Q:new T.Quaternion().setFromAxisAngle(EY,p.h),V:_v(),A:_v(),m:motorNuevo(),modo:'auto',emb:1,sus:[.1,.1,.1,.1],cont:[1,1,1,1],giro:0,ry:[0,0,0,0],dn:{motor:0,dir:0,tot:0},golpes:[],pow:1,lane:d,falls:0,i:floor(s),s,d,air:false,airT:0,slip:0,cd:0,quieto:0,volc:0,pen:0,gasE:0,ev:null,hit:0};Object.assign(c,o);{const g2=suelo(p.x+sin(p.h)*1.25,p.z+cos(p.h)*1.25,floor(s)).y,g3=suelo(p.x-sin(p.h)*1.25,p.z-cos(p.h)*1.25,floor(s)).y,g4=suelo(p.x+cos(p.h)*.76,p.z-sin(p.h)*.76,floor(s)).y,g5=suelo(p.x-cos(p.h)*.76,p.z+sin(p.h)*.76,floor(s)).y;c.Q.setFromEuler(new T.Euler(-atan((g2-g3)/2.5),p.h,atan((g4-g5)/1.52),'YXZ'));c.P.y=max(g.y,(g2+g3)/2)+CGY+.03}espejo(c);return c}
/* copia los datos que usan la cámara, el sonido y el marcador */
function espejo(c){fw.set(0,0,1).applyQuaternion(c.Q);up.set(0,1,0).applyQuaternion(c.Q);lf.set(1,0,0).applyQuaternion(c.Q);c.x=c.P.x;c.y=c.P.y-CGY;c.z=c.P.z;c.h=atan2(fw.x,fw.z);c.vx=c.V.x;c.vz=c.V.z;c.v=c.V.dot(fw);c.vel=c.V.length();c.pitch=Math.asin(clamp(fw.y,-1,1));c.lean=clamp(lf.y,-1,1)*1.2;c.crash=up.y<.25?1:0;c.rpm=c.m.we*RPS;c.g=c.m.g}
function recolocar(c,pen=0){const s=clamp(c.s,START,N-8),n=fresh(s,clamp(c.lane||0,-1,1));c.P.copy(n.P);c.Q.copy(n.Q);c.V.set(0,0,0);c.A.set(0,0,0);c.m=motorNuevo();c.emb=1;c.lejos=false;c.rev=false;c.revT=0;c.st=c.bd=c.wv=0;c.gT2=1;c.i=n.i;c.s=n.s;c.d=n.d;c.quieto=c.volc=0;c.pen+=pen;c.ev='vuelve';espejo(c)}

/* impulso en un punto; r = del centro al punto, n = normal que empuja al carro. Devuelve la velocidad del golpe */
const invI=(c,v)=>{qi.copy(c.Q).conjugate();v.applyQuaternion(qi);v.x/=AUTO.inercia[0];v.y/=AUTO.inercia[1];v.z/=AUTO.inercia[2];return v.applyQuaternion(c.Q)};
function impulso(c,r,n,e,mu,mx=1e9,otra=null){vC.copy(c.A).cross(r).add(c.V);if(otra)vC.sub(otra.vp);const vn=vC.dot(n);if(vn>=0)return 0;
  vD.copy(r).cross(n);const k1=1/AUTO.masa+invI(c,vE.copy(vD)).cross(r).dot(n)+(otra?otra.k:1/mx);const J=-(1+(vn<-1.5?e:0))*vn/k1;vF.copy(n).multiplyScalar(J);
  vB.copy(vC).addScaledVector(n,-vn);const vt=vB.length();if(vt>.05){vB.multiplyScalar(-1/vt);vF.addScaledVector(vB,min(mu*J,vt*AUTO.masa*.35))}
  c.V.addScaledVector(vF,1/AUTO.masa);c.A.add(invI(c,vE.copy(r).cross(vF)));return -vn}
/* registra el golpe: abolladura para el dibujo y daño para la mecánica */
const DANO={real:true},LIM={arbol:10.5,piedra:11,tronco:10.5,torre:10.5,casa:10,poste:13,riel:14,carro:12.5,suelo:12.5};
/* con daños reales un golpe fuerte, o muchos medianos, deja el carro sin funcionar */
function romper(c,tipo){if(c.muerto)return;c.muerto={tipo,kmh:Math.round((c.vel||0)*3.6)};c.m.on=false;c.ev='golpe'}
function danar(c,lx,ly,lz,n,vi,tipo){if(vi<2.2)return;const sev=clamp((vi-1.8)/13,0,1);let rueda=-1,fuera=false;c.hit=max(c.hit,vi);c.ev='golpe';if(tipo!=='paca'&&tipo!=='suelo')c.gT2=min(c.gT2??1,1-clamp((vi-3)/7,0,1));
  if(tipo!=='paca'&&vi>6.5&&abs(lx)>.5&&abs(abs(lz)-1.4)<.75){rueda=(lz>0?0:2)+(lx>0?0:1);fuera=vi*(c.duro||1)>11.5;if(DANO.real&&!(c.duro&&!fuera)){c.llanta=c.llanta||[0,0,0,0];if(!c.llanta[rueda])c.ev2='llanta';c.llanta[rueda]=max(c.llanta[rueda],fuera?2:1)}}
  qi.copy(c.Q).conjugate();c.golpes.push({p:new T.Vector3(lx,ly,lz),n:n.clone().applyQuaternion(qi),sev,vi,tipo,rueda,fuera});
  if(tipo==='paca'){c.dn.tot=min(.9,c.dn.tot+sev*.08);return} // una paca abolla, pero no rompe el carro
  if(lz>.7)c.dn.motor=min(1,c.dn.motor+sev*(DANO.real?.6:.24)*(c.duro||1));if(abs(lx)>.5&&sev>.12)c.dn.dir=clamp(c.dn.dir+(lx>0?1:-1)*sev*(DANO.real?.12:.05),-.14,.14);c.dn.tot=min(1,c.dn.tot+sev*(DANO.real?.5:.24)*(c.duro||1));
  if(DANO.real&&(vi*(c.duro||1)>=(LIM[tipo]||99)||c.dn.tot>=1||c.dn.motor>=1))romper(c,tipo)}

function cambiar_(c,dg){if(c.moto)return marchaM(c,dg);const g=c.m.g+dg;if(g<-1||g>5||c.cd>0)return false;
  if(c.modo==='manual'&&c.emb<.55){const obj=c.m.om*CAJA[g+1]*RPS,ok=g===0||(c.m.g!==-1&&g>0&&abs(obj-c.rpm)<350&&c.v>3);if(!ok){c.ev2='rasca';return false}} // sin embrague solo entra si las rpm coinciden
  if(c.modo!=='manual'&&g>0&&dg<0&&c.v/VMAX(g)>1.06){c.ev2='pasada';return false}
  c.m.g=g;c.cd=c.modo==='manual'?.05:.14;c.ev2=dg>0?'sube':'baja';return true}

/* DIRECCIÓN GUIADA. Una tecla es todo o nada; un volante no. Se calcula cuánto giro pide el camino aquí y la tecla se
   mezcla con eso: al sostenerla en una curva el carro traza la curva, y en recta cambia de línea con suavidad.
   Nunca maneja solo: sin tecla apenas acompaña, y si vienes pasado de velocidad te sales igual. */
function guiar(c,L,sp,g,inp){if(!c.guia||inp.mano||sp<5||abs(c.d)>6.2)return L;const lk=5+sp*.6,ca=clamp(c.d,-1.9,1.9),p=place(c.s+lk,ca),hv=atan2(c.V.x,c.V.z);let e=atan2(p.x-c.P.x,p.z-c.P.z)-hv;e=atan2(sin(e),cos(e));if(abs(e)>1.1)return L;
  const need=clamp(2*sin(e)/lk*sp/min(sp/7.2,g/max(sp,5)),-1,1),a=min(1,abs(L)*2.5),k=lerp(.42,.74,a)*(L*need<0?.62:1)*c.guia*(1-ss(4.4,6.2,abs(c.d))*.3);return lerp(L,need,k)}
function step(c,inp){if(c.moto)return stepMoto(c,inp);c.ev=null;if(c.muerto)inp={steer:c.dn.dir*4,gas:0,brake:.3};const m=AUTO.masa;fw.set(0,0,1).applyQuaternion(c.Q);up.set(0,1,0).applyQuaternion(c.Q);lf.set(1,0,0).applyQuaternion(c.Q);
  const vl=c.V.dot(fw),vt=c.V.dot(lf),sp=c.V.length();c.st=(c.st||0)+((+inp.steer||0)-(c.st||0))*(1-exp(-DT*22));c.acc=(c.acc||0)+(clamp((vl-(c.vl0??vl))/DT,-18,14)-(c.acc||0))*(1-exp(-DT*7));c.vl0=vl;c.gT2=min(1,(c.gT2==null?1:c.gT2)+DT/.7);
  const w=c.muerto||inp.quieto?0:ss(2.5,6.5,(c.mn||0)>.03&&vl>-3?max(vl,sp):vl)*c.gT2; // cuánto manda el modelo de derrape (abajo)
  let gas=+inp.gas||0,fr=+inp.brake||0;
  // ── caja y embrague
  c.cd=max(0,c.cd-DT);const rin=abs(vl/RR*CAJA[c.m.g+1])*RPS;
  if(c.modo!=='manual'){
    if(!inp.quieto){if(c.rev){if(gas>.1&&vl>-1.5){c.rev=false;c.m.g=1}else{const q=gas;gas=fr;fr=q}}else if(!c.muerto&&fr>.5&&vl<.6&&sp<1){c.revT=(c.revT||0)+DT;if(c.revT>.35){c.rev=true;c.m.g=-1}}else c.revT=0;
      if(!c.rev&&c.m.g<1)c.m.g=1}else c.m.g=0;
    if(c.modo==='auto'&&!c.rev&&c.m.g>0&&c.cd<=0){const v=max(0,vl),g=c.m.g,r=v/RR*CAJA[g+1]*RPS,sube=5200+1500*gas,baja=g>1?v/RR*CAJA[g]*RPS:9999;c.esp=max(0,(c.esp||0)-DT);if(g<5&&(r>sube||c.rpm>7300&&r>4900&&!c.air)&&c.esp<=0){cambiar_(c,1);c.esp=.45}else if(g>1&&baja<(gas>.5?5300:3900)&&c.esp<=0){cambiar_(c,-1);c.esp=.3}}
    const lento=rin<1900?clamp(1-(c.rpm-1100)/(gas>.1?2500:900),gas>.05?0:.75,1):0;c.emb=inp.quieto?1:c.cd>0?1:lento;if(!c.m.on){c.m.on=true;c.m.we=100}
  }else{const q=clamp(+inp.emb||0,0,1);c.emb=c.emb<q?min(q,c.emb+DT*9):max(q,c.emb-DT*(inp.embA?20:2.1));if(!c.m.on){c.arr=(c.emb>.7||c.m.g===0)?(c.arr||0)+DT:0;if(c.arr>.55){c.m.on=true;c.m.we=105;c.arr=0;c.ev2='arranca'}}}
  if(c.muerto){c.m.on=false;c.m.we*=.97;c.m.g=0;c.emb=1}
  c.gasE=gas;const pot=(c.pow||1)*(1-.6*c.dn.motor);
  // ── altura del suelo bajo cada rueda y normal del plano
  let ny=0;const gy=c._g||(c._g=[0,0,0,0]),gd=c._d||(c._d=[0,0,0,0]),rw=c._r||(c._r=RU.map(_v));let gi=c.i;
  for(let i=0;i<4;i++){const r=rw[i].set(...RU[i]).applyQuaternion(c.Q),g=suelo(c.P.x+r.x,c.P.z+r.z,gi);gy[i]=g.y;gd[i]=g.d;if(i===0){}}
  const hx=sin(c.h),hz=cos(c.h),sf=clamp((gy[0]+gy[1]-gy[2]-gy[3])/5,-.9,.9),sl=clamp((gy[0]+gy[2]-gy[1]-gy[3])/3.04,-.9,.9);vN.set(-hx*sf-hz*sl,1,-hz*sf+hx*sl).normalize();
  // ── suspensión
  const N4=[0,0,0,0];let tot=0,suel=0;for(let i=0;i<4;i++){const len=(c.P.y+rw[i].y-gy[i])/max(.35,up.y),co=up.y>.15?SUSP-len:0,pr=c.sus[i];if(co>0){let n=AUTO.muelle*co+AUTO.amort*clamp((co-pr)/DT,-4,4);if(co>.22)n+=110000*(co-.22);N4[i]=c.llanta&&c.llanta[i]===2?0:clamp(n,0,42000)}c.sus[i]=clamp(co,-.12,.34)}
  for(const[a,z]of[[0,1],[2,3]]){const q=(max(0,c.sus[a])-max(0,c.sus[z]))*AUTO.barra;if(N4[a]>0)N4[a]=max(0,N4[a]+q);if(N4[z]>0)N4[z]=max(0,N4[z]-q)}
  for(const n of N4){tot+=n;if(n>0)suel++}
  // ── dirección: gira menos a alta velocidad y contravolantea un poco sola
  const be=sp>4&&vl>2?atan2(vt,vl):0,dmx=AUTO.giroMax/(1+max(0,vl)*.036),obj=clamp(-c.st*dmx+clamp(be,-.55,.55)*.62*ss(4,11,vl)+c.dn.dir*.5,-.6,.6);c.giro+=clamp(obj-c.giro,-7*DT,7*DT);
  // ── ruedas motrices (4x4): el par del motor contra el agarre
  const pk=(1.3+.085*sp)*TH.pk,mu=TH.grip*(c.muK||1),curva=q=>q<1?sin(q*PI/2):.85+.15*exp(-(q-1)*.9),abp=fr*AUTO.freno*1.55;
  const cargaR=om=>{const s0=om*RR-vl,q=hypot(s0,vt*.6)/pk,F=q>1e-4?tot*mu*curva(q)*s0/(q*pk):0;return F*RR+clamp(om*40,-1,1)*(abp+(inp.mano?500:0)+tot*.004)};
  if(inp.quieto){c.m.om=0;tren(c.m,gas,1,DT,1e9,()=>0)}else tren(c.m,gas,c.emb,DT,9,cargaR,pot);if(c.m.calo)c.ev2='calado';if(fr>.3&&sp>3&&c.m.om*RR<vl*.72&&vl>0)c.m.om=vl*.72/RR;
  // ── fuerzas de cada rueda
  FT.set(0,-9.81*m,0);TT.set(0,0,0);let slip=0,dseg=0,am=0,na=0;{ // diferenciales: el eje reparte según la velocidad media de las ruedas
    for(let i=0;i<4;i++)if(N4[i]>0){vC.copy(rw[i]).addScaledVector(up,-(SUSP-c.sus[i])*.66);vD.copy(c.A).cross(vC).add(c.V);const q=i<2?c.giro:0;am+=vD.dot(fw)*cos(q)+vD.dot(lf)*sin(q);na++}am=na?am/na:0}
  for(let i=0;i<4;i++){const n=N4[i];c.cont[i]=n>0?1:0;const del=i<2,om=!del&&inp.mano&&(sp>7||vl<1||gas<.1&&abs(c.st)<.2)?0:c.m.om;c.ry[i]+=om*DT;if(n<=0)continue;
    const de=del?c.giro:0,cd=cos(de),sd=sin(de);vA.copy(fw).multiplyScalar(cd).addScaledVector(lf,sd);vA.addScaledVector(vN,-vA.dot(vN)).normalize();vB.copy(vN).cross(vA); // vB apunta a la izquierda
    vC.copy(rw[i]).addScaledVector(up,-(SUSP-c.sus[i])*.66);vD.copy(c.A).cross(vC).add(c.V);const a=vD.dot(vA),l=vD.dot(vB),sx=om*RR-(om===0?a:lerp(a,am,.85)),sy=-l,q=hypot(sx,sy*(1-w*.75))/pk,g=mu*(abs(gd[i])>4.5?.74:1)*(del?1.04:1)*(c.llanta&&c.llanta[i]?.45:1),F=q>1e-4?n*g*curva(q)/(q*pk):0;
    vE.copy(vA).multiplyScalar(F*sx).addScaledVector(vB,F*sy*(1-w)).addScaledVector(vN,n);if(inp.quieto)vE.set(0,n,0);FT.add(vE);TT.add(vF.copy(vC).cross(vE));slip=max(slip,hypot(sx*.7,sy)-1.1);if(abs(gd[i])>4.8&&ST.seed!==-1)dseg+=.25}
  c.slip=max(0,slip);c.N4=N4;
  /* DERRAPE CONTROLADO. El volante pide dos cosas: cuánto dobla la trayectoria y cuánto se atraviesa el carro.
     La trompa busca ese ángulo de forma progresiva, lo sostiene mientras giras y se alinea sola al soltar. */
  /* FRENO DE MANO: suelta la cola al instante, el carro se cruza y la trayectoria se cierra. Al soltarlo, el derrape sigue vivo
     mientras das gas y el motor te saca de la curva. mn va de 0 a 1 y dice cuánto manda. */
  {const tira=inp.mano&&suel>=2&&vl>3;if(tira&&!c.mnA&&vl>5){const q=abs(c.st)>.15?-c.st:0;c.A.addScaledVector(up,clamp(q*1.5,-1.5,1.5));c.ev2=c.ev2||'mano'}c.mnA=tira;c.mn=c.mn||0;c.mn=tira?c.mn+(1-c.mn)*(1-exp(-DT*15)):c.mn*exp(-DT/(gas>.3?.62:.26));if(c.mn<.004)c.mn=0}
  const mn=c.mn;
  if(suel>=2&&w>0){let L0=-c.st;if(inp.mano&&abs(L0)<.2&&c.guia){const kk=at(K,c.s+5+sp*.4);if(abs(kk)>.014)L0=Math.sign(kk)*.85}const L=guiar(c,L0,sp,9.81*mu,inp)+c.dn.dir*1.2,B=-clamp(atan2(vt,vl),-1.4,1.4),yb=abs(c.d)>4.6&&ST.seed!==-1?.8:1,G9=9.81*mu*yb*(c.llanta?.65:1),fre=fr>.3&&vl>8?1:0,
      bd=clamp(L*TH.der*(c.der||1)*ss(6,17,sp)*(.6+.4*gas+.35*fre)+L*.74*(c.der||1)*mn*ss(3.5,8,sp),-.85-.2*mn,.85+.2*mn);c.bd=(c.bd||0)+(bd-(c.bd||0))*(1-exp(-DT*(9+8*mn)));
    const tope=G9*(1+.1*fre*(1-gas)+.42*mn*min(1,abs(B)*1.7))/max(sp,4),Lc=L*(1.12-.12*min(1,abs(L))),de=(B-c.bd)*((B-c.bd)*L<0?.15:1), // al entrar en curva la trayectoria responde ya, sin esperar a que la trompa llegue
      wd=clamp(Lc*min(sp/(7.2-3*mn),tope*1.03)+2.3*de,-tope*1.08,tope*1.08);c.wv=(c.wv||0)+(wd-(c.wv||0))*(1-exp(-DT*15));
    vA.copy(c.V).addScaledVector(vN,-c.V.dot(vN)).normalize();vB.copy(vN).cross(vA);const car=min(1,tot/(m*7));
    {const Fx=FT.dot(fw),r=min(1,abs(c.wv)/tope);if(Fx>0)FT.addScaledVector(fw,Fx*(-.5*r*r*(1-mn)+.22*mn*(inp.mano?0:1))*w)} // lo que la goma gasta doblando no lo tiene para empujar
    vE.copy(vB).multiplyScalar(m*sp*c.wv*w*car);FT.add(vE);TT.add(vF.copy(up).multiplyScalar(-.16).cross(vE));
    FT.addScaledVector(vA,-m*w*car*min(7,abs(B)*(inp.mano?2.6:2.3-1.3*mn)+(inp.mano?1.1*ss(5,11,sp):0)));
    const wy=c.wv+5.4*(c.bd-B)*(mn>.05&&abs(B)>1.05&&(c.bd-B)*B<0?1.8:1);TT.addScaledVector(up,(clamp(wy,-2.6-1.7*mn,2.6+1.7*mn)-c.A.dot(up))*AUTO.inercia[1]*20*w*car)}
  // resistencia del aire, yerba y agua
  const ag=at(hole,c.s)>.12&&suel?1:0;FT.addScaledVector(c.V,-(1.15*sp+(gas<.08&&suel?46:0)+dseg*95+ag*420));if(ag&&!c.ag&&sp>5)c.ev='agua';c.ag=ag;
  // ayudas: estabilidad en el suelo, y que no quede dando vueltas en el aire
  if(suel>=2){const des=-c.st*min(max(vl,0)/4.6,10.4*mu/max(vl,5))*(inp.mano?1.15:1)*(gas<.1&&vl>9?1.1:1);TT.addScaledVector(up,(des-c.A.dot(up))*AUTO.inercia[1]*5.2*AUTO.ayuda*ss(1.5,6,vl)*(inp.mano?.9:1)*(c.llanta?.5:1)*(1-w));TT.addScaledVector(fw,-c.A.dot(fw)*900).addScaledVector(lf,-c.A.dot(lf)*1500)}
  else if(suel===0&&up.y>.3)TT.add(vA.copy(up).cross(EY).multiplyScalar(2600)).addScaledVector(c.A,-420);
  if(up.y>.35&&up.y<.94&&suel)TT.addScaledVector(vA.copy(up).cross(vN),11000*AUTO.ayuda); // cuesta más volcarse
  // ── integrar
  c.V.addScaledVector(FT,DT/m);c.A.add(invI(c,vA.copy(TT)).multiplyScalar(DT));c.A.multiplyScalar(exp(-.35*DT));const wl=c.A.length();if(wl>9)c.A.multiplyScalar(9/wl);if(inp.quieto||c.muerto&&sp<.7&&suel>1||c.modo==='manual'&&sp<1.2&&suel>2&&(c.m.g===0||c.m.g===1&&c.emb>.6)){c.V.x=c.V.z=0;c.A.y=0} // parado no rueda cuesta abajo
  c.P.addScaledVector(c.V,DT);const an=wl*DT;if(an>1e-7)c.Q.premultiply(qa.setFromAxisAngle(vA.copy(c.A).normalize(),min(wl,9)*DT)).normalize();
  const n0=near(c.P.x,c.P.z,c.i,16);c.i=n0.i;c.s=n0.s;c.d=n0.d;
  // ── choques: chapa contra el suelo
  let raspa=0;for(const p of PC){vA.set(...p).applyQuaternion(c.Q);const wx=c.P.x+vA.x,wz=c.P.z+vA.z,wy=c.P.y+vA.y;if(wy>c.P.y+.1&&up.y>.6)continue;const g=near(wx,wz,c.i,10),hy=terr(wx,wz,g),pe=hy-wy;if(pe<=0)continue;const e=.35,hX=terr(wx+e,wz,near(wx+e,wz,c.i,10)),hZ=terr(wx,wz+e,near(wx,wz+e,c.i,10)),nn=vB.set(-(hX-hy)/e,1,-(hZ-hy)/e).normalize().clone(),vi=impulso(c,vA.clone(),nn,.12,.45);c.P.addScaledVector(nn,min(pe,.5)*.35*nn.y);if(vi>4)danar(c,...p,nn,(vi-2)*.7,'suelo');raspa=max(raspa,vi)}
  // árboles, piedras, pacas y troncos
  const ch=cos(c.h),sh=sin(c.h);const B0=obIdx?floor(c.s/8)-1:0,B1=obIdx?B0+2:0;for(let bq=B0;bq<=B1;bq++)for(const o of obIdx?obIdx[bq]||[]:obstacles){if(o.off||abs(o.s-c.s)>8)continue;const rx=o.x-c.P.x,rz=o.z-c.P.z;if(rx*rx+rz*rz>(2.3+(o.rr||.35))**2)continue;const lx=rx*ch-rz*sh,lz=rx*sh+rz*ch,cx=clamp(lx,-.86,.86),cz=clamp(lz,-2,2.02);let dx=cx-lx,dz=cz-lz,di=hypot(dx,dz);const R0=o.rr||.35;if(di>=R0||c.P.y-CGY>o.y+(o.alto||9))continue;let px=cx,pz=cz;if(di<1e-3){if(.86-abs(lx)<2-abs(lz)){dx=-Math.sign(lx)||1;dz=0;px=Math.sign(lx)*.86}else{dx=0;dz=-Math.sign(lz)||1;pz=Math.sign(lz)*2}di=1}dx/=di;dz/=di;
    const nn=vB.set(dx*ch+dz*sh,0,-dx*sh+dz*ch).clone(),r=vA.set(px,-.05,pz).applyQuaternion(c.Q).clone(),bl=o.k==='paca',vi=impulso(c,r,nn,bl?.05:.08,.35,bl?120:1e9);if(!bl){const pe=min(.3,R0-min(di,R0));c.P.addScaledVector(nn,pe*.6)}if(vi>2.2){danar(c,px,-.02,pz,nn,bl?vi*.25:vi,o.k);if(bl){o.off=1;if(o.o)for(const w of obstacles)if(w.o===o.o)w.off=1;o.fly={v:new T.Vector3(-nn.x*vi*.9+rr(2),2.5+vi*.25,-nn.z*vi*.9+rr(2)),w:new T.Vector3(rr(9),rr(5),rr(9)),y0:o.y}}}}
  // barandas de la carretera
  if(riel.length&&abs(c.d)>3.4){for(let k=0;k<4;k++){vA.set(PH[k][0],-.05,PH[k][1]).applyQuaternion(c.Q);const g=near(c.P.x+vA.x,c.P.z+vA.z,c.i,10),e=g.d>0?1:-1;if(!(riel[clamp(floor(g.s),0,N-1)]&(e>0?1:2))||abs(g.d)<5.3||abs(g.d)>7||c.P.y-CGY-terr(c.x,c.z,n0)>1.1)continue;const h0=at(H,g.s),nn=vB.set(cos(h0)*e,0,-sin(h0)*e).clone(),vi=impulso(c,vA.clone(),nn,.18,.22);c.P.addScaledVector(nn,min(.3,abs(g.d)-5.3)*.6);if(vi>2.2)danar(c,PH[k][0],0,PH[k][1],nn,vi*.85,'riel');c.chispa=max(c.chispa||0,min(1,sp/18))}}
  // ── estado
  const antes=c.air;c.air=suel===0;if(c.air){if(raspa>.05||up.y<.5)c.airT=0;else c.airT+=DT}else{if(antes&&c.airT>.35){c.ev=c.ev||'cae';c.hit=max(c.hit,min(14,tot/m/6));c.lastAir=c.airT}c.airT=0}
  c.raspa=raspa;espejo(c);c.volc=(up.y<.35&&sp<4)?c.volc+DT:0;c.quieto=sp<.8&&!inp.quieto?c.quieto+DT:0;if(abs(c.d)>42||c.P.y<gy[0]-6)c.lejos=true}

/* carro contra carro */
function entre(a,o){if(a.moto)return entreMoto(a,o);const dx=o.P.x-a.P.x,dz=o.P.z-a.P.z;if(dx*dx+dz*dz>20||abs(a.P.y-o.P.y)>1.3)return;for(const[A,Bc]of[[a,o],[o,a]]){const ch=cos(Bc.h),sh=sin(Bc.h);for(const p of PH){vA.set(p[0],-.02,p[1]).applyQuaternion(A.Q);const wx=A.P.x+vA.x-Bc.P.x,wz=A.P.z+vA.z-Bc.P.z,lx=wx*ch-wz*sh,lz=wx*sh+wz*ch,ox=.86-abs(lx),oz=2-abs(lz);if(ox<=0||oz<=0)continue;let nx=0,nz=0,pe;if(ox<oz){nx=Math.sign(lx)||1;pe=ox}else{nz=Math.sign(lz)||1;pe=oz}
      const n=new T.Vector3(nx*ch+nz*sh,0,-nx*sh+nz*ch),rA=vA.clone(),rB=new T.Vector3(wx,0,wz),vp=Bc.A.clone().cross(rB).add(Bc.V),k=1/AUTO.masa+invI(Bc,rB.clone().cross(n)).cross(rB).dot(n),v0=A.V.clone();const vi=impulso(A,rA,n,.2,.25,1e9,{vp,k});if(vi>0){const J=v0.sub(A.V).multiplyScalar(AUTO.masa);Bc.V.addScaledVector(J,1/AUTO.masa);Bc.A.add(invI(Bc,rB.clone().cross(J)));if(vi>2.2){danar(A,p[0],0,p[1],n,vi*.75,'carro');danar(Bc,clamp(lx,-.86,.86),0,clamp(lz,-2,2),n.clone().negate(),vi*.75,'carro')}}
      A.P.addScaledVector(n,min(pe,.25)*.3);Bc.P.addScaledVector(n,-min(pe,.25)*.3)}}}

/* PILOTO AUTOMÁTICO: rivales y tiempos de medalla */
const bot=(c,skill=1,all)=>{let lane=c.lane||0;if(all)for(const o of all)if(o!==c&&o.s>c.s&&o.s-c.s<14&&abs(o.d-lane)<(c.moto?1.2:2))lane=o.d+(o.d>0?-2.5:2.5);
  const v=max(0,c.v),lk=5+v*.52,kk=at(K,c.s+lk);lane=clamp(lane-clamp(kk*(ST.mx?-22:34),-1.5,1.5),-(PISTA.ancha?2.8:2.1),PISTA.ancha?2.8:2.1);const p=place(c.s+lk,lane);const vj=ss(5,9,c.vel)*(c.v>0?.75:0);let hh=c.vel>1?atan2(c.vx,c.vz)-c.h:0;hh=atan2(sin(hh),cos(hh));let e=atan2(p.x-c.x,p.z-c.z)-c.h-hh*vj;e=atan2(sin(e),cos(e));
  let lim=99;const ag=9.81*TH.grip*(c.muK||1)*skill;for(let j=0;j<90;j+=3){const q=abs(at(K,c.s+j));if(q>.006)lim=min(lim,sqrt(ag*.57/q+2*ag*.4*j));const kc=at(cre,c.s+j);if(kc>.004&&!c.moto)lim=min(lim,sqrt(9.81*.8/kc+2*ag*.35*j));const f=at(bump,c.s+j);if(f>.75)lim=min(lim,sqrt((c.moto?16.2:22)**2+2*ag*.5*j))}
  if(c.lejos||c.volc>1.6||c.quieto>3.2&&!c.air)c.pide=true;
  return{steer:clamp(-e*2.5,-1,1),gas:c.v<lim-.4?clamp((lim-c.v)*.6,.25,1)*(abs(e)>.5?.5:1)*(abs(c.d)>3&&abs(e)>.2?.25:1):0,brake:abs(c.d)>4&&c.v>13&&abs(e)>.3?.5:c.v>lim+.6?clamp((c.v-lim)*.28,.2,1):0,mano:0}};
