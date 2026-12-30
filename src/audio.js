
/* ═════════ SONIDO: todo se sintetiza aquí, sin archivos ═════════ */
const FS=32000,ar=rng(4242),rz=()=>ar()*2-1,buf=s=>new Float32Array(Math.round(s*FS));
const filtro=(t,f,q=.7)=>{const w=2*PI*min(f,FS*.46)/FS,c=cos(w),a=sin(w)/(2*q),d=1+a;let b0,b1,b2;if(t==='lp'){b1=(1-c)/d;b0=b2=b1/2}else if(t==='hp'){b1=-(1+c)/d;b0=b2=-b1/2}else{b0=a/d;b1=0;b2=-b0}const a1=-2*c/d,a2=(1-a)/d;let x1=0,x2=0,y1=0,y2=0;return x=>{const y=b0*x+b1*x1+b2*x2-a1*y1-a2*y2;x2=x1;x1=x;y2=y1;y1=y;return y}};
const pasar=(o,...f)=>{for(let i=0;i<o.length;i++){let x=o[i];for(const g of f)x=g(x);o[i]=x}return o};
const norm=(o,rms,pk=.95)=>{let s=0,m=0;for(const v of o){s+=v*v;m=max(m,abs(v))}s=sqrt(s/o.length)||1;const k=rms?min(rms/s,pk/m):pk/(m||1);for(let i=0;i<o.length;i++)o[i]*=k;return o};
const lazo=(o,X)=>{const n=Math.round(X*FS),L=o.length-n,r=o.slice(0,L);for(let i=0;i<n;i++){const u=i/n;r[i]=o[i]*sqrt(u)+o[L+i]*sqrt(1-u)}return r};
const modos=(o,t0,fs,am,dec)=>{const s=Math.round(t0*FS);fs.forEach((f,k)=>{const a=am*(.5+ar()*.5)/(1+k*.25),d=dec*(.6+ar()*.8)/(1+k*.15),p=ar()*6;for(let i=s;i<min(o.length,s+d*7*FS);i++){const t=(i-s)/FS;o[i]+=a*exp(-t/d)*sin(2*PI*f*t+p)}})};
const bum=(o,t0,f0,f1,a,d)=>{const s=Math.round(t0*FS);let p=0;for(let i=s;i<min(o.length,s+d*6*FS);i++){const t=(i-s)/FS;p+=2*PI*(f1+(f0-f1)*exp(-t/(d*.35)))/FS;o[i]+=a*exp(-t/d)*sin(p)}};
const ruido=(o,t0,a,at0,d,...f)=>{const s=Math.round(t0*FS);for(let i=s;i<min(o.length,s+(at0+d*6)*FS);i++){const t=(i-s)/FS;let x=rz();for(const g of f)x=g(x);o[i]+=a*x*min(1,t/at0)*exp(-max(0,t-at0)/d)}};

/* Motor turbo de 4 cilindros: cada explosión excita el escape (guía de onda). Los cilindros no suenan igual entre sí,
   y de ahí sale el tono ronco. Se generan bucles a varias rpm, con gas y sin gas, y en vivo se mezclan los dos más cercanos. */
const RPM=[950,1700,2700,3800,5000,6300,7600];
function motorLazo(rpm,gas){const cy=30/rpm*FS,n=max(16,Math.round(rpm/120)*4),L=Math.round(n*cy),o=new Float32Array(L),e=new Float32Array(L),A=[1,.74,.93,.66],F=[0,.055,-.03,.04];
  for(let k=0;k<n;k++){const c=k%4,am=A[c]*(gas?1+rz()*.09:(ar()<.12?.4:.72)+rz()*.18),p0=k*cy+F[c]*cy+rz()*cy*(gas?.012:.03),t1=gas?.0008:.0012,t2=gas?.0036:.005;
    for(let j=0;j<.022*FS;j++){const t=j/FS,i=((Math.round(p0)+j)%L+L)%L;e[i]+=am*((t/t1)*exp(1-t/t1)-.42*(t/t2)*exp(1-t/t2))+(gas?.42:.18)*am*rz()*exp(-t/.0034)}
    for(const m of[.2,.55,.85]){const i0=Math.round(p0+cy*m);for(let j=0;j<40;j++)e[((i0+j)%L+L)%L]+=.05*exp(-j/8)*sin(j*(1.1+m*.4))}}
  const D=148,ln=new Float32Array(D),D2=53,l2=new Float32Array(D2);let i1=0,i2=0,lp=0,lp3=0;const b1=filtro('bp',118,1.2),b2=filtro('bp',310,1.4),b3=filtro('bp',760,1.3),b4=filtro('bp',1900,1),hp=filtro('hp',58),pz=filtro('bp',1250,.5),pq=filtro('hp',300),lo=filtro('lp',gas?6200:2100,.6);
  for(let v=0;v<2;v++)for(let i=0;i<L;i++){const r=ln[i1];lp+=.48*(r-lp);let x=e[i]-.62*lp;ln[i1]=x;i1=(i1+1)%D;const r2=l2[i2];lp3+=.6*(r2-lp3);x+=-.34*lp3;l2[i2]=x;i2=(i2+1)%D2;
    let y=x*.3+b1(x)*.6+b2(x)*1.5+b3(x)*(gas?2.1:1)+b4(x)*(gas?1.7:.4);y=Math.tanh(y*(gas?2.2:1.2));y=y*.55+pq(y)*.5+pz(y)*(gas?.8:.4);y=lo(hp(y));if(v)o[i]=y}
  return norm(o,.2,.98)}

/* motor de moto: un cilindro, seco y agudo */
const RPMD=[1900,3400,5600,8200,11300];
const RPMM=[1700,2600,3900,5500,7300,9300,11400];
function motorMoto(rpm,gas,dos){const cy=(dos?60:120)/rpm*FS,n=max(8,Math.round(.95*rpm/(dos?60:120))),L=Math.round(n*cy),o=new Float32Array(L),e=new Float32Array(L);
  for(let k=0;k<n;k++){const am=gas?1+rz()*.13:(ar()<.16?.35:.75)+rz()*.2,p0=k*cy+rz()*cy*(gas?.008:.02),t1=gas?.00075:.0011,t2=gas?.0034:.005;
    for(let j=0;j<.03*FS;j++){const t=j/FS,i=((Math.round(p0)+j)%L+L)%L;e[i]+=am*((t/t1)*exp(1-t/t1)-.42*(t/t2)*exp(1-t/t2))+(gas?.55:.22)*am*rz()*exp(-t/.0042)}
    const q=p0+cy*.52;for(let j=0;j<.012*FS;j++){const t=j/FS,i=((Math.round(q)+j)%L+L)%L;e[i]+=(gas?.2:.05)*rz()*sin(PI*t/.012)}
    for(const m of[.12,.38,.63,.87]){const i0=Math.round(p0+cy*m);for(let j=0;j<60;j++)e[((i0+j)%L+L)%L]+=.075*exp(-j/9)*sin(j*(1.05+m*.35))}}
  const D=dos?71:106,ln=new Float32Array(D),D2=39,l2=new Float32Array(D2);let i1=0,i2=0,lp=0,lp3=0;const kz=dos?1.55:1,b1=filtro('bp',165*kz,1.3),b2=filtro('bp',420*kz,1.6),b3=filtro('bp',980*kz,1.4),b4=filtro('bp',2300*kz,1.1),hp=filtro('hp',70),pz=filtro('bp',1500,.5),pq=filtro('hp',330),lo=filtro('lp',gas?6800:2300,.6);
  for(let v=0;v<2;v++)for(let i=0;i<L;i++){const r=ln[i1];lp+=.52*(r-lp);let x=e[i]-.66*lp;ln[i1]=x;i1=(i1+1)%D;const r2=l2[i2];lp3+=.6*(r2-lp3);x+=-.36*lp3;l2[i2]=x;i2=(i2+1)%D2;
    let y=x*.3+b1(x)*.5+b2(x)*1.5+b3(x)*(gas?2.3:1.1)+b4(x)*(gas?2:.45);y=Math.tanh(y*(gas?2.4:1.3));y=y*.5+pq(y)*.55+pz(y)*(gas?.9:.45);y=lo(hp(y));if(v)o[i]=y}
  return norm(o,.2,.98)}

const RP2=[3800,6800,10600];
const GEN={}; // nombre → función que devuelve la muestra
RPM.forEach((r,i)=>{GEN['g'+i]=()=>motorLazo(r,true);GEN['c'+i]=()=>motorLazo(r,false)});
RPMD.forEach((r,i)=>{GEN['d'+i]=()=>motorMoto(r,true,true);GEN['f'+i]=()=>motorMoto(r,false,true)});
RPMM.forEach((r,i)=>{GEN['h'+i]=()=>motorMoto(r,true);GEN['k'+i]=()=>motorMoto(r,false)});
Object.assign(GEN,{
 rasca(){const o=buf(.5);const f=filtro('bp',1900,.8),g=filtro('bp',720,1.2);for(let i=0;i<o.length;i++){const t=i/FS,d=abs(sin(t*PI*(92-40*t)))**5;o[i]=(f(rz())+g(rz())*1.3)*(.15+d)*ss(0,.02,t)*(1-ss(.34,.48,t))}modos(o,0,[830,1410,2230],.25,.05);return norm(o,0,.8)},
 calado(){const o=buf(.8);[0,.1,.23,.4].forEach((t,k)=>{bum(o,t,95-k*14,38,1-k*.18,.05);modos(o,t,[210,480],.16,.03)});ruido(o,.42,.3,.03,.09,filtro('bp',900,.6));return norm(o,0,.85)},
 arranque(){const o=buf(.75);const f=filtro('bp',1100,.8);let p=0;for(let i=0;i<o.length;i++){const t=i/FS,w=.6+.4*sin(t*2*PI*9);p+=(180+60*w)/FS;o[i]=((p%1)*2-1)*.35*w+f(rz())*.5*w}return norm(pasar(o,filtro('lp',2600)),0,.55)},
 pitido(){const o=buf(3.4);for(let i=0;i<o.length;i++){const t=i/FS;o[i]=(sin(2*PI*3920*t)+.6*sin(2*PI*3934*t))*ss(0,.12,t)*exp(-t/.95)}return norm(o,0,.3)},
 vapor(){const o=buf(2.8);const f=filtro('bp',5200,.6),g=filtro('hp',1800);for(let i=0;i<o.length;i++){const t=i/FS;o[i]=(f(rz())+g(rz())*.35)*ss(0,.08,t)*(1-ss(.9,2.7,t))*(.8+.2*vn(t*14,3))}return norm(o,0,.55)},
 goma(){const o=buf(.42);const f=filtro('bp',620,1.1),g=filtro('bp',1500,2);for(let i=0;i<o.length;i++){const t=i/FS;o[i]=(f(rz())+g(rz())*.5*(1+.6*sin(t*2*PI*34)))*sin(PI*min(1,t/.42))**.7}return norm(o,0,.5)},
 palanca(){const o=buf(.34);for(let k=0;k<6;k++)modos(o,k*.026,[1500+k*90,2700,3900],.5-.04*k,.006);bum(o,.15,150,60,.6,.03);ruido(o,.15,.4,.001,.02,filtro('bp',1500,.8));return norm(o,0,.7)},
 vidrio(){const o=buf(1.1);ruido(o,0,.8,.001,.03,filtro('hp',3000));for(let k=0;k<34;k++)modos(o,ar()*ar()*.6,[2600+ar()*5200],.2,.012+ar()*.03);return norm(o,0,.75)},
 chapa(){const o=buf(.7);modos(o,0,[310,547,893,1490,2310],.5,.07);modos(o,.13,[420,980,1760],.22,.05);ruido(o,0,.35,.001,.02,filtro('bp',2400,.6));return norm(o,0,.75)},
 choqueG(){const o=buf(1.3);bum(o,0,105,36,1,.1);ruido(o,0,1,.001,.05,filtro('lp',3200));ruido(o,.02,.7,.01,.13,filtro('bp',1300,.5));modos(o,.003,[187,331,560,910,1480,2350],.5,.11);modos(o,.09,[260,710,1220],.3,.08);modos(o,.22,[390,1040],.16,.06);return norm(pasar(o,x=>Math.tanh(x*2)),0,.97)},
 valvula(){const o=buf(.42);const f=filtro('hp',2300),g=filtro('bp',4200,.8);for(let i=0;i<o.length;i++){const t=i/FS;o[i]=(f(rz())*.5+g(rz()))*min(1,t*300)*exp(-t/.085)*(1+.5*sin(t*2*PI*42))}return norm(o,0,.6)},
 silba(){const o=buf(1.6),f=filtro('bp',2300,1.6),g=filtro('bp',3400,1.1),h=filtro('hp',900);for(let i=0;i<o.length;i++){const w=rz();o[i]=h(f(w)+g(w)*.5)*(.8+.2*vn(i/FS*17,3))}return norm(lazo(o,.3),.12)}, // soplo del turbo: aire, sin tono
 engrane(){const o=buf(1.8),f=filtro('bp',420,1.3),g=filtro('bp',830,1.5);let p=0;for(let i=0;i<o.length;i++){p+=(300+26*vn(i/FS*23,5))/FS;const w=rz();o[i]=(f(w)+g(w)*.45)*(.7+.3*sin(2*PI*p))}return norm(lazo(o,.3),.13)}, // rumor de la caja
 chilla(){const o=buf(1.6);let p=0,q=0;const f=filtro('bp',1250,2);for(let i=0;i<o.length;i++){const t=i/FS,w=vn(t*13,5);p+=(960+130*w)/FS;q+=(1430+190*w)/FS;o[i]=(sin(2*PI*p)+.6*sin(2*PI*q))*(.45+.5*vn(t*31,8))+f(rz())*1.2}return norm(lazo(o,.3),.14)},
 choque(){const o=buf(.3);ruido(o,0,.9,.001,.018,filtro('bp',1500,.7));modos(o,0,[260,610,1080,1900],.5,.03);modos(o,.045,[480,1420],.3,.02);return norm(o,0,.85)},
 verja(){const o=buf(.9);[0,.07,.13].forEach((t,k)=>{modos(o,t,[165,390,702,1130,1890,2750],.8/(1+k),.12);ruido(o,t,.7/(1+k),.001,.02,filtro('bp',2200,.6))});bum(o,0,130,50,.7,.07);return norm(pasar(o,x=>Math.tanh(x*1.5)),0,.95)},
 sub(){const o=buf(.5);bum(o,0,88,34,1,.13);return norm(o,0,.95)},
 golpe(){const o=buf(.6);bum(o,0,120,40,1,.09);ruido(o,0,.8,.002,.035,filtro('lp',900));ruido(o,.012,.5,.01,.09,filtro('bp',1700,.6));modos(o,.004,[287,431,768,1210],.12,.05);modos(o,.05,[640,1130],.05,.04);return norm(pasar(o,x=>Math.tanh(x*1.6)),0,.9)},
 caida(){const o=buf(1.9);[0,.17,.4,.66,.98,1.25].forEach((t,k)=>{const a=1/(1+k*.45);bum(o,t,140-ar()*30,45,.9*a,.08);ruido(o,t,.8*a,.001,.03,filtro('bp',1300+ar()*1500,.7));modos(o,t+.004,[...Array(6)].map(()=>380+ar()*ar()*3900),.3*a,.13)});ruido(o,.1,.55,.15,.42,filtro('bp',2100,.5));return norm(pasar(o,x=>Math.tanh(x*1.5)),0,.95)},
 agua(){const o=buf(1.7);bum(o,0,90,35,.8,.12);ruido(o,0,1,.012,.24,filtro('lp',3800),filtro('hp',180));ruido(o,.12,.6,.14,.3,filtro('bp',3200,.5));for(let k=0;k<44;k++){const t0=.12+ar()*1.2,f=380+ar()*1300,s=Math.round(t0*FS),d=.018+ar()*.03;for(let i=0;i<d*5*FS&&s+i<o.length;i++){const t=i/FS;o[s+i]+=.13*exp(-t/d)*sin(2*PI*(f*t+f*3.2*t*t))}}return norm(o,0,.9)},
 charco(){const o=buf(.35);ruido(o,0,1,.006,.06,filtro('bp',2600,.5));return norm(o,0,.6)},
 pop(){const o=buf(.24);ruido(o,0,1.3,.0008,.012,filtro('lp',4200));bum(o,0,260,90,.9,.022);const D=118;for(let i=D;i<o.length;i++)o[i]-=.6*o[i-D];return norm(pasar(o,x=>Math.tanh(x*2)),0,.9)},
 cambio(){const o=buf(.12);modos(o,0,[210,520,1340,2600],.5,.016);ruido(o,0,.4,.001,.007,filtro('bp',2400,.8));return norm(o,0,.6)},
 turbo(){const o=buf(1.25);const f=filtro('lp',9000);let a=0,b2=0,p=0;for(let i=0;i<o.length;i++){const t=i/FS,q=.03+.24*ss(0,.45,t);a+=q*(f(rz())-a-b2*.9);b2+=q*a;p+=(170+520*ss(0,.7,t))/FS;o[i]=(a*1.6+.12*((p%1)*2-1))*ss(0,.05,t)*exp(-max(0,t-.25)/.3)}return norm(o,0,.8)},
 giro(){const o=buf(.55);let a=0,b2=0;for(let i=0;i<o.length;i++){const t=i/FS/.55,q=.05+.17*sin(t*PI);a+=q*(rz()-a*.5-b2);b2+=q*a;o[i]=a*sin(t*PI)**2}return norm(o,0,.7)},
 perfecto(){const o=buf(1.1);[[0,784],[.06,1175],[.12,1568]].forEach(([t,f])=>modos(o,t,[f,f*2.01,f*3.02],.5,.16));return norm(o,0,.6)},
 parcial(){const o=buf(.6);modos(o,0,[988,1976],.5,.07);modos(o,.09,[1319,2638],.6,.12);return norm(o,0,.6)},
 cuenta(){const o=buf(.32);for(let i=0;i<o.length;i++){const t=i/FS;o[i]=(sin(2*PI*520*t)+.4*sin(2*PI*1040*t)+.25*sin(2*PI*1560*t))*min(1,t*400)*exp(-t/.09)}return norm(o,0,.65)},
 salida(){const o=buf(.95);modos(o,0,[190,417,733,1290,2150],.7,.09);ruido(o,0,.6,.001,.03,filtro('bp',1800,.6));const f=filtro('lp',4200);for(let i=0;i<o.length;i++){const t=i/FS;let x=0;for(const q of[780,784,1170])x+=((q*t)%1)*2-1;o[i]+=.2*f(x)*ss(0,.01,t)*(1-ss(.5,.8,t))}return norm(o,0,.8)},
 clic(){const o=buf(.06);modos(o,0,[1500,2900],.5,.007);return norm(o,0,.4)},
 grava(){const o=buf(1.8);const fs=[filtro('bp',900,.8),filtro('bp',2100,.9),filtro('bp',4300,.8)],e=[0,0,0];for(let i=0;i<o.length;i++){let y=0;for(let k=0;k<3;k++){if(ar()<.012*(k+1))e[k]=ar()**3;e[k]*=.985-.004*k;y+=fs[k](rz()*e[k])*(1.3-k*.25)}o[i]=y}return norm(lazo(o,.25),.14)},
 viento(){const o=buf(5.5);const p=[0,0,0],f1=filtro('lp',750),f2=filtro('bp',620,.5),h1=filtro('hp',150);for(let i=0;i<o.length;i++){const w=rz();p[0]=.99765*p[0]+w*.099;p[1]=.963*p[1]+w*.2965;p[2]=.57*p[2]+w*1.0527;const x=p[0]+p[1]+p[2]+w*.1848,t=i/FS;o[i]=h1(f1(x)*.55+f2(x)*1.3)*(.72+.28*vn(t*3.1,1)+.25*vn(t*9,4))}return norm(lazo(o,1),.17)},
 rugido(){const o=buf(3.2);const f=filtro('bp',1500,.45),g=filtro('hp',300);for(let i=0;i<o.length;i++)o[i]=g(f(rz()))*(.55+.9*vn(i/FS*17,2));return norm(lazo(o,.4),.17)},
 lluvia(){const o=buf(3.4);const f=filtro('hp',2600),g=filtro('bp',900,.5);for(let i=0;i<o.length;i++)o[i]=f(rz())*.35+g(rz())*.12;for(let k=0;k<900;k++){const s=floor(ar()*(o.length-400)),q=1300+ar()*4200,a=ar()**4*1.6;for(let j=0;j<300;j++)o[s+j]+=a*exp(-j/45)*sin(j*q*2*PI/FS)}return norm(lazo(o,.4),.12)},
 cencerro(){const o=buf(.5);const f=filtro('bp',1150,.7);for(let i=0;i<o.length;i++){const t=i/FS;o[i]=f((sin(2*PI*587*t)>0?1:-1)+(sin(2*PI*869*t)>0?1:-1))*(exp(-t/.018)*.7+exp(-t/.11)*.3)}return norm(o,0,.6)},
 bocina(){const o=buf(1.1);const f=filtro('lp',3300),g=filtro('bp',1250,.8);let ps=[0,0,0];for(let i=0;i<o.length;i++){const t=i/FS,b=1-.12*exp(-t/.03);let x=0;[311,374,467].forEach((q,k)=>{ps[k]+=q*b/FS;x+=((ps[k]%1)*2-1)});x=Math.tanh(x*1.3);o[i]=(f(x)*.5+g(x)*.8)*ss(0,.025,t)*(1-ss(.8,1.02,t))}return norm(o,0,.7)},
 silbido(){const o=buf(.8);let p=0;for(let i=0;i<o.length;i++){const t=i/FS,q=t<.32?1700+1500*ss(0,.28,t):3200-1500*ss(.36,.72,t);p+=q/FS;o[i]=(sin(2*PI*p)+rz()*.07)*ss(0,.03,t)*(1-ss(.62,.78,t))*(t>.31&&t<.37?.15:1)}return norm(o,0,.5)},
 ave1(){const o=buf(.9);for(let k=0;k<5;k++){let p=0;const s=Math.round((k*.15+ar()*.02)*FS),f=3300+ar()*900;for(let i=0;i<.085*FS;i++){const t=i/FS/.085;p+=(f+1300*sin(t*PI))/FS;o[s+i]+=sin(2*PI*p)*sin(t*PI)**1.5}}return norm(o,0,.5)},
 ave2(){const o=buf(1.1);[[0,2500,2100,.26],[.34,2100,2900,.2],[.6,2900,1900,.36]].forEach(([t0,a,b,d])=>{let p=0;const s=Math.round(t0*FS);for(let i=0;i<d*FS;i++){const t=i/FS/d;p+=(lerp(a,b,t)+90*sin(i/FS*190))/FS;o[s+i]+=sin(2*PI*p)*sin(t*PI)**.7}});return norm(o,0,.45)},
 coqui(){const o=buf(.6);let p=0;for(let i=0;i<.1*FS;i++){const t=i/FS/.1;p+=1180/FS;o[i]=sin(2*PI*p)*sin(t*PI)*.7}const s=Math.round(.14*FS);for(let i=0;i<.24*FS;i++){const t=i/FS/.24;p+=(1950+420*t)/FS;o[s+i]=sin(2*PI*p)*sin(t*PI)}return norm(o,0,.4)},
 grillos(){const o=buf(2.4);for(let c=0;c<4;c++){const f=3900+c*330,r=2.5+Math.round(c*1.4)/1.2,ph=ar();for(let i=0;i<o.length;i++){const t=i/FS,u=(t*r+ph)%1,q=u<.42?max(0,sin(u/.42*PI))*max(0,sin(t*2*PI*(31+c*2))):0;o[i]+=q*sin(2*PI*f*t)*(.4+.2*c)}}return norm(lazo(o,.2),.07)},
 trueno(){const o=buf(5);const f=filtro('lp',210,.8),g=filtro('lp',1400,.6),h=[0,.12,.5,.9,1.6].map(t=>[t+ar()*.15,.35+ar()*.9]);for(let i=0;i<o.length;i++){const t=i/FS;let e=0;for(const[a,d]of h)if(t>a)e+=min(1,(t-a)*30)*exp(-(t-a)/d);const w=rz();o[i]=f(w)*e*3+g(w)*(t<.35?exp(-t/.07)*.9:0)}return norm(pasar(o,x=>Math.tanh(x*1.4)),0,.9)},
 fuego(){const o=buf(2.6);const f=filtro('lp',260),g=filtro('bp',2800,.6);let e=0;for(let i=0;i<o.length;i++){if(ar()<.0009)e=.3+ar();e*=.994;o[i]=f(rz())*.9+g(rz())*e*1.9}return norm(lazo(o,.3),.12)},
 // música
 bombo(){const o=buf(.36);bum(o,0,190,47,1,.1);ruido(o,0,.35,.0005,.004,filtro('hp',2000));return norm(pasar(o,x=>Math.tanh(x*1.7)),0,.95)},
 tam1(){const o=buf(.3);bum(o,0,265,176,1,.06);modos(o,0,[352,497],.25,.035);ruido(o,0,.4,.0005,.008,filtro('bp',1900,.7));return norm(o,0,.85)},
 tam2(){const o=buf(.42);bum(o,0,150,92,1,.11);ruido(o,0,.28,.0008,.012,filtro('lp',1300));return norm(o,0,.9)},
 palo(){const o=buf(.09);modos(o,0,[1720,2440,3600],.6,.009);return norm(o,0,.6)},
 guiL(){const o=buf(.17);const f=filtro('hp',3600),g=filtro('bp',6800,.7);for(let i=0;i<o.length;i++){const t=i/FS,d=abs(sin(t*PI*(330+900*t)));o[i]=(f(rz())*.5+g(rz()))*(.3+.7*d**6)*ss(0,.02,t)*(1-ss(.1,.165,t))}return norm(o,0,.6)},
 guiC(){const o=buf(.055);const f=filtro('hp',4200);for(let i=0;i<o.length;i++){const t=i/FS;o[i]=f(rz())*min(1,t*900)*exp(-t/.013)}return norm(o,0,.55)},
 palma(){const o=buf(.26);const f=filtro('bp',1500,.9);for(let i=0;i<o.length;i++){const t=i/FS;let e=0;for(const a of[0,.011,.023])if(t>=a)e+=exp(-(t-a)/.005);if(t>.023)e+=exp(-(t-.023)/.05)*.7;o[i]=f(rz())*e}return norm(o,0,.8)},
 bajo(){const o=buf(.5);let a=0,b=0,p=0;for(let i=0;i<o.length;i++){const t=i/FS;p+=65.41/FS;const x=((p%1)*2-1)*.6+(p%1<.5?.35:-.35)+sin(2*PI*p)*.7,q=.035+.17*exp(-t/.07);a+=q*(x-b);b+=q*(a-b);o[i]=b*min(1,t*300)*exp(-t/.28)}return norm(pasar(o,x=>Math.tanh(x*1.8)),0,.9)},
 metal(){const o=buf(.62);const ps=[0,0,0,0];let a=0,b=0;for(let i=0;i<o.length;i++){const t=i/FS,s=1-.05*exp(-t/.018)+.004*sin(t*36);let x=0;[1,1.006,.994,2.003].forEach((k,j)=>{ps[j]+=261.63*k*s/FS;x+=((ps[j]%1)*2-1)*(j===3?.35:.5)});const q=.08+.5*ss(0,.035,t)*exp(-t/.33);a+=q*(x-a);b+=q*(a-b);o[i]=b*ss(0,.014,t)*exp(-max(0,t-.09)/.16)}return norm(o,0,.7)},
 acor(){const o=buf(.42);const ps=[0,0,0];const f=filtro('bp',1500,.6),g=filtro('hp',240);for(let i=0;i<o.length;i++){const t=i/FS;let x=0;[1,1.008,2.01].forEach((k,j)=>{ps[j]+=261.63*k/FS;x+=(ps[j]%1<.32?.7:-.33)*(j===2?.5:1)});o[i]=g(x*.45+f(x)*.8)*ss(0,.01,t)*(1-ss(.17,.34,t))}return norm(o,0,.6)}
});
const MU={};let cola=Object.keys(GEN);const cocinar=ms=>{const t=performance.now();while(cola.length&&performance.now()-t<ms){const k=cola.shift();MU[k]=GEN[k]()}if(cola.length)setTimeout(()=>cocinar(12),16)}; // se generan de a poco, sin trabar la página

/* mezcla */
let ac=null,sound=true,B={},AB={},VM=null,VC=null,VO=null,VO2=null,VRo=[],VRc=[],VR=[],LZ={},listo=false;const hora=()=>ac.currentTime,sua=(p,v,k=.05)=>p.setTargetAtTime(v,hora(),k);
const VOL={motor:.9,efectos:.95,ambiente:.8,musica:.4,voz:1};
const G=(v,...d)=>{const g=ac.createGain();g.gain.value=v;d.forEach(x=>g.connect(x));return g};
const lazar=(k,dst,rate=1)=>{const s=ac.createBufferSource();s.buffer=AB[k];s.loop=true;s.playbackRate.value=rate;const g=G(0,dst);s.connect(g);s.start(0,ar()*AB[k].duration*.9);return{s,g:g.gain,r:s.playbackRate}};
class Motor{ // dos familias de bucles: con gas y sin gas
  constructor(dst,ids,full,pre='g',rp=RPM){this.rp=rp;this.pan=ac.createStereoPanner?ac.createStereoPanner():G(1);this.lp=ac.createBiquadFilter();this.lp.type='lowpass';this.lp.frequency.value=12000;this.out=G(0,this.lp);this.lp.connect(this.pan);this.pan.connect(dst);this.eco=G(0,B.eco);this.lp.connect(this.eco);this.ids=ids;this.a=ids.map(i=>lazar(pre+i,this.out));this.c=full?ids.map(i=>lazar((pre==='h'?'k':pre==='d'?'f':'c')+i,this.out)):null}
  set(rpm,gas,vol,pan=0,dop=1,corte=14000){const R2=this.ids.map(i=>this.rp[i]),n=R2.length;let k=0;while(k<n-2&&rpm>R2[k+1])k++;const u=clamp(Math.log(rpm/R2[k])/Math.log(R2[k+1]/R2[k]),0,1);for(let i=0;i<n;i++){const w=i===k?cos(u*PI/2):i===k+1?sin(u*PI/2):0,q=rpm*dop/R2[i];this.a[i].r.setTargetAtTime(q,hora(),.012);sua(this.a[i].g,w*(this.c?sqrt(gas):.45+.55*gas),.025);if(this.c){this.c[i].r.setTargetAtTime(q,hora(),.012);sua(this.c[i].g,w*sqrt(1-gas)*.62,.03)}}
    sua(this.out.gain,vol,.03);sua(this.lp.frequency,corte,.05);sua(this.eco.gain,.22,.1);if(this.pan.pan)sua(this.pan.pan,pan,.04)}}
const mezclar=()=>{if(!ac||!B.motor)return;for(const k in VOL)if(B[k])sua(B[k].gain,VOL[k]**1.4*1.35,.05);sua(B.todo.gain,sound&&!callado()?.6:0,.04)};
function montarAudio(ctx){ac=ctx;while(cola.length){const k=cola.shift();MU[k]=GEN[k]()}for(const k in MU){const b=ac.createBuffer(1,MU[k].length,FS);b.getChannelData(0).set(MU[k]);AB[k]=b}
  const lim=ac.createDynamicsCompressor();lim.threshold.value=-5;lim.ratio.value=8;lim.knee.value=8;lim.attack.value=.004;lim.release.value=.16;lim.connect(G(.8,ac.destination));B.todo=G(.6,lim);
  // eco de valle: rebotes tempranos y cola corta
  const ir=ac.createBuffer(2,ac.sampleRate*1.7|0,ac.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);let lp=0;for(let i=0;i<d.length;i++){const t=i/ac.sampleRate;lp+=(.5-.25*min(1,t))*(rz()-lp);d[i]=lp*exp(-t/.3)*(t>.02?1:0)*.5}for(const[t,a]of[[.031,.5],[.058,.4],[.11,.34],[.27,.3],[.52,.18]])d[(t+c*.006)*ac.sampleRate|0]+=a}
  const cv=ac.createConvolver();cv.buffer=ir;cv.connect(G(.5,B.todo));B.eco=G(1,cv);
  for(const k of['motor','efectos','ambiente','musica'])B[k]=G(0,B.todo);B.baja=G(1,B.motor);B.mus=G(1);B.mf=ac.createBiquadFilter();B.mf.type='lowpass';B.mf.frequency.value=16000;B.mus.connect(B.mf);B.bomba=G(1,B.musica);B.mus2=G(1,B.bomba);B.mf.connect(B.mus2);
  VC=new Motor(B.baja,[0,1,2,3,4,5,6],true);VO=new Motor(B.baja,[0,1,2,3,4,5,6],true,'h',RPMM);VO2=new Motor(B.baja,[0,1,2,3,4],true,'d',RPMD);VM=VC;VRo=(coarse?[0,1]:[0,1,2]).map(()=>new Motor(B.motor,[1,3,5],false,'h',RPMM));VR=(coarse?[0,1]:[0,1,2]).map(()=>new Motor(B.motor,[1,3,5],false));
  const pano=(d)=>{const p=ac.createStereoPanner?ac.createStereoPanner():G(1);p.connect(d);return p};
  for(const[k,b]of[['grava','efectos'],['rugido','efectos'],['viento','ambiente'],['lluvia','ambiente'],['grillos','ambiente'],['fuego','ambiente'],['silba','motor'],['engrane','motor'],['chilla','efectos']])LZ[k]=lazar(k,B[b]);LZ.derrape=lazar('rugido',B.efectos,.62);LZ.brisa=lazar('viento',B.ambiente,.55);
  LZ.pub=[];listo=true;mezclar()}
const audio=()=>{if(ac){if(ac.state==='suspended')ac.resume().catch(()=>{});return}try{const C=window.AudioContext||window.webkitAudioContext;montarAudio(new C())}catch(e){ac=null;listo=false}};
const sfx=(k,{v=1,r=1,pan=0,t=0,bus='efectos',eco=.12}={})=>{if(!listo||!sound)return;const s=ac.createBufferSource();s.buffer=AB[k];s.playbackRate.value=r;const g=G(v);s.connect(g);let o=g;if(pan&&ac.createStereoPanner){o=ac.createStereoPanner();o.pan.value=clamp(pan,-1,1);g.connect(o)}o.connect(B[bus]);if(eco)o.connect(G(eco,B.eco));s.start(hora()+t)};
const agachar=(s=1)=>{if(!listo)return;const n=hora();for(const[g,v]of[[B.baja.gain,.55],[B.mus.gain,.45]]){g.cancelScheduledValues(n);g.setTargetAtTime(v,n,.06);g.setTargetAtTime(1,n+s,.25)}};

/* Merengue: güira, tambora, bajo, acordeón y metales. Las capas entran según la intensidad de la carrera. */
const Mu={t:0,n:0,on:false,int:0},Qm=60/152/4,ACO=[[45,[57,60,64]],[43,[55,59,62]],[41,[53,57,60]],[40,[52,56,59]],[45,[57,60,64]],[50,[53,57,62]],[52,[52,56,62]],[45,[57,60,64]]];
const RIF=[[0,76],[3,76],[6,74],[8,72],[11,74],[14,76]],RIF2=[[0,81],[2,79],[4,76],[8,77],[10,76],[12,74],[14,71]],MON=[[0,0],[2,1],[3,2],[6,1],[8,0],[10,2],[11,1],[14,2]];
const nm=(k,m,t,v,b=60)=>{const s=ac.createBufferSource();s.buffer=AB[k];s.playbackRate.value=2**((m-b)/12);const g=G(v,B.mus);s.connect(g);s.start(t)},hit=(k,t,v,r=1)=>{const s=ac.createBufferSource();s.buffer=AB[k];s.playbackRate.value=r;const g=G(v,B.mus);s.connect(g);s.start(t)};
const paso=(n,t)=>{const i=n%16,bar=floor(n/16),br=bar%8,sec=floor(bar/8)%4,I=Mu.int,[raiz,ac3]=ACO[br],llena=I>.25&&!(sec===3&&br<4),fin=br===7;
  if(i%4===0)hit('guiL',t,.6);else if(i%4>1)hit('guiC',t,i%4===2?.55:.4);if(I<.12&&i%8)return;
  if(llena){if(i%4===0){hit('bombo',t,.4);const g=B.bomba.gain;g.setValueAtTime(.62,t);g.linearRampToValueAtTime(1,t+Qm*2.6)}
    for(const q of fin?[0,3,6,8,10,11,12,13,14,15]:[0,6,8,11,14])if(i===q)hit(q===14||q===6||(fin&&q>11)?'tam1':'tam2',t,.5,fin&&q>11?1+(15-q)*.06:1);if(i===3||i===13)hit('palo',t,.2);if(i%8===4)hit('palma',t,.3)}
  for(const[q,d]of[[0,0],[4,7],[8,0],[11,7],[14,12]])if(i===q&&(llena||q===0))nm('bajo',raiz+(d===12?0:d)-(raiz+d>52?12:0),t,.27,36);
  if(I>.15)for(const[q,k]of MON)if(i===q)nm('acor',ac3[k]+12,t,.36+(q%8===0?.08:0));
  if(I>.5&&(sec===1||sec===2||I>.85)){const R3=sec===2?RIF2:RIF;if(br%2===0||sec===2)for(const[q,m]of R3)if(i===q){const mm=m+[0,-2,-3,-1,0,1,-1,0][br];nm('metal',mm,t,.42);nm('metal',mm-(sec===2?5:4),t,.28)}}
  if(sec===0&&I>.4&&i===0&&br%2===0)ac3.forEach(m=>nm('metal',m+12,t,.2))};
const compas=()=>{if(!listo||!Mu.on||!sound||ac.state!=='running')return;const n=hora();if(Mu.t<n-.2)Mu.t=n+.06;while(Mu.t<n+.28){paso(Mu.n++,Mu.t);Mu.t+=Qm}};setInterval(compas,60);

const rev={rpm:1000,gas:0,cut:0,pop:0,boost:0,g:0};
const espacio=(x,y,z,o,dt)=>{const dx=x-cam.position.x,dy=y-cam.position.y,dz=z-cam.position.z,d=hypot(dx,dy,dz),e=cam.matrixWorld.elements,vr=o.d&&dt>0?clamp((o.d-d)/dt,-60,60):0;o.vr=abs((o.d||d)-d)>12?0:lerp(o.vr||0,vr,min(1,dt*9));o.d=d;return{d,pan:clamp((dx*e[0]+dy*e[1]+dz*e[2])/max(d,2.5),-1,1)*.85,dop:clamp(343/(343-o.vr*1.25),.76,1.32),vol:1/(1+(d/8.5)**1.9),lp:clamp(15000/(1+(d/28)**1.4),700,14000)}};
const oy={me:{},r:[]};let pasa=0,vivoT=0,rayoT=6,rayo=0,animo=0;
/* mezcla en vivo: motor, turbo, caja, ruedas, viento, público y ambiente */
const sonar=dt=>{if(!listo||!TH)return;{const q=callado();if(q!==sonar.q){sonar.q=q;mezclar()}if(q){Mu.on=false;return}}const esc=ESC.q.on,run=state==='run'||state==='count',rep=state==='replay',juego=run||rep||state==='done',dentro=camM===2&&run,M0=esc?ESC.q.m:b.m;{if(!VRc.length)VRc=VR;const mo=VEH&&!esc,n=mo?(MOTOS[(rep?sv.mm:b.mm)||0].dos?VO2:VO):VC;if(VM!==n){VM.set(1200,0,0);VM=n;VR.forEach(q=>q.set(2500,0,0));VR=mo?VRo:VRc}}const MOT=VEH&&!esc;
  {const gas=esc?ESC.q.gas:run?b.gasE*(b.cd>0&&b.modo!=='manual'?.1:1):rep?b.gasE:0,q=rep?b.rpm:M0?M0.we*RPS:900,sue=b.sue=rev.gas>.5&&gas<.15&&(rev.rpm>(MOT?6500:3600));
    rev.rpm=lerp(rev.rpm,q,min(1,dt*30));rev.gas=lerp(rev.gas,gas,min(1,dt*16));if(M0&&M0.lim>0)rev.cut=.03;rev.cut=max(0,rev.cut-dt);
    if(sue&&!rev.s0){if(rev.boost>.45)sfx('valvula',{v:.55*rev.boost,eco:.2,bus:'motor'});rev.pop=.8}rev.s0=sue;rev.boost=lerp(rev.boost,gas*ss(1900,4300,rev.rpm),min(1,dt*(gas>.3?2.6:7)));
    if(rev.pop>0){rev.pop-=dt;if(!esc&&Math.random()<dt*11&&rev.rpm>3000){const v=.25+Math.random()*.45;sfx('pop',{v,r:.7+Math.random()*.3,eco:.35,bus:'motor'});if(b.P&&v>.42)flama(b)}}
    const on=(juego&&state!=='done')||esc||state==='done'&&!$('hud').hidden,vivo=!M0||M0.on!==false,vv=on&&vivo?(rev.cut>0?.2:.24+.92*rev.gas**1.1)*(esc?.7:1):0;
    if(rep){const s=espacio(b.x,b.y+.8,b.z,oy.me,dt);VM.set(max(700,rev.rpm),rev.gas,vv*2*s.vol,s.pan,s.dop,s.lp)}else{oy.me.d=0;VM.set(max(500,rev.rpm),clamp(rev.gas*1.4,0,1),vv,0,1,dentro?1300+3600*rev.gas:2300+9000*rev.gas)}
    const u=on&&vivo&&!rep&&!MOT?1:0;sua(LZ.silba.g,u*rev.boost**2*.13,.06);LZ.silba.r.setTargetAtTime(.35+rev.rpm/6200*(.5+.5*rev.boost),hora(),.08);
    const om=esc?ESC.q.m.om:M0?M0.om:0,gg=M0?M0.g:0;sua(LZ.engrane.g,u*(gg?.03+.1*rev.gas:.0)*min(1,abs(om)/30)*(dentro?1.4:1),.05);LZ.engrane.r.setTargetAtTime(clamp(abs(om*CAJA[gg+1])/330,.05,3.2),hora(),.03)}
  // rivales: los más cercanos, con distancia, lado y efecto Doppler
  {const L=juego?riv.map((q,i)=>({q,o:oy.r[i]=oy.r[i]||{},i})):[];L.forEach(l=>l.s=espacio(l.q.x,l.q.y+.8,l.q.z,l.o,dt));L.sort((x,y)=>x.s.d-y.s.d);VR.forEach((m,k)=>{const l=L[k];if(!l){m.set(2500,0,0);return}m.set(clamp((l.q.rpm||3000)*(1+(l.i-2)*.02),900,MOT?11600:7700),l.q.gasE||.6,l.s.d<120?1.2*l.s.vol:0,l.s.pan,l.s.dop,l.s.lp)})}
  // lo que pasa zumbando a los lados: árboles, pacas, arcos
  if(run&&b.vel>10){pasa=max(0,pasa-dt);const s0=rev.s||b.s;if(b.s>s0&&b.s-s0<4)for(const o of obstacles)if(o.s>s0&&o.s<=b.s&&pasa<=0){const l=-(o.x-b.x)*cos(b.h)+(o.z-b.z)*sin(b.h);if(abs(l)<15){pasa=.06;sfx('giro',{v:min(.8,b.vel*.03*(5/max(3.5,abs(l)))),r:1.1+Math.random()*.6+b.vel*.012,pan:clamp(l/6,-1,1),eco:.1})}}}rev.s=b.s;
  const suelo=juego&&!b.air,sp=rep?1/(1+(oy.me.d||9)/9):1,mj=TH.liso?.22:ST.tema==='lodo'?.75:ST.tema==='escarcha'?1.15:1,ve=b.vel||0,am2=suelo?at(chA,b.s)*min(1,ve/15):0,sl=b.slip||0;
  sua(LZ.grava.g,suelo?((.08+min(.95,ve*.021))*mj+am2*3)*(ve>1?1:0)*sp:0,.03);LZ.grava.r.setTargetAtTime(.5+ve*.034,hora(),.05);
  sua(LZ.derrape.g,suelo&&!TH.liso&&sl>1&&ve>2?min(.95,sl*.13+(b.mn||0)*.5)*sp:0,.04);sua(LZ.chilla.g,suelo&&TH.liso&&sl>.8&&ve>3?min(.7,(sl-.5)*.2)*sp:0,.04);LZ.chilla.r.setTargetAtTime(.8+min(.4,ve*.01),hora(),.08);
  sua(LZ.rugido.g,juego&&(b.chispa>.05||b.raspa>.4)?.6*max(b.chispa||0,min(1,b.raspa||0)):0,.03);
  sua(LZ.viento.g,run?min(1,(ve/33)**1.8*.55*(b.air?1.5:1)*(dentro?.8:1)):0,.12);LZ.viento.r.setTargetAtTime(.65+ve*.03,hora(),.1);
  // ambiente de cada tramo
  const tm=ST.tema,cal=esc?.3:run?.6:1;sua(LZ.brisa.g,({tierra:.2,arena:.62,lodo:.2,escarcha:.5,asfalto:.3})[tm]*cal*(.75+.35*sin(anim.value*.37)+.2*sin(anim.value*.9)),.4);sua(LZ.lluvia.g,tm==='lodo'?.75*cal:0,.4);sua(LZ.grillos.g,tm==='escarcha'&&state!=='run'&&!esc?.07:0,.4);
  {let d=99;for(const f of fogatas)d=min(d,hypot(f.x-cam.position.x,f.z-cam.position.z));sua(LZ.fuego.g,tm==='escarcha'?.8*(1-ss(4,26,d)):0,.1)}
  if((vivoT-=dt)<=0){vivoT=(run?1.6:.7)+Math.random()*2.4;const p=Math.random()*1.8-.9,o={v:.1+Math.random()*.16,pan:p,r:.85+Math.random()*.35,bus:'ambiente',eco:.4};if(tm==='tierra'||tm==='asfalto')sfx(Math.random()<.5?'ave1':'ave2',o);else if(tm==='lodo')for(let i=0,n=1+Math.random()*3|0;i<n;i++)sfx('coqui',{...o,t:i*.55,v:o.v*1.2})}
  if(tm==='lodo'&&(rayoT-=dt)<=0){rayoT=11+Math.random()*16;rayo=.42;sfx('trueno',{v:.5+Math.random()*.4,t:.5+Math.random()*1.4,pan:Math.random()-.5,r:.85+Math.random()*.25,bus:'ambiente',eco:.4})}
  // público: crece cerca de las zonas y con lo que haces
  let z=99;if(!esc&&(juego||state==='menu')){for(const l of lips)z=min(z,abs(l.s-b.s));z=min(z,abs(START-b.s),abs(FIN-b.s))}const cer=1-ss(9,62,z);animo=max(0,animo-dt*.45);if((b.air||sl>4)&&cer>.2&&juego)animo=min(1,animo+dt*1.4);const pb=state==='menu'?.05*cer:cer*(.3+1.1*animo)+(state==='done'?.6:0);LZ.pub.forEach((l,i)=>{sua(l.g,pb*(.85+.2*sin(anim.value*1.7+i*2)),.18);l.r.setTargetAtTime((i?1.07:.96)*(1+.13*animo),hora(),.2)});
  // música según la intensidad; en la escuela se apaga para oír el motor
  Mu.on=VOL.musica>.01&&!esc;const recta=run&&b.s>FIN-190;sua(B.mus2.gain,esc?0:state==='run'||state==='count'?(recta?.85:.3):state==='pause'?.5:1,.4);const I=state==='menu'?.3:state==='pause'?.05:state==='count'?.2:state==='done'?.6:clamp(.4+(b.s/FIN)*.35+(mode==='race'&&order<3?.15:0),0,1);Mu.int=lerp(Mu.int,I,min(1,dt*1.5));sua(B.mf.frequency,state==='pause'?500:state==='menu'?5200:b.crash>0?700:16000,.12)};
