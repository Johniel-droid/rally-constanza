// perfil lateral [z,y] extruido a lo ancho; x es el centro
const ladoM=(pts,w,x=0,bev=.012)=>{const s=new T.Shape(pts.map(p=>new T.Vector2(p[0],p[1])));const g=new T.ExtrudeGeometry(s,{depth:max(.004,w-2*bev),bevelEnabled:bev>0,bevelThickness:bev,bevelSize:bev,bevelSegments:2,steps:1});g.translate(0,0,-max(.004,w-2*bev)/2);g.rotateY(-PI/2);g.translate(x,0,0);return g};
const tuboM=(pts,r,seg=20)=>new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),seg,r,8);
const ruedaM=(aro=0x2b2d30)=>{const P=[],a=(k,c,g)=>P.push({k,c,g:g.rotateY(PI/2)}),blk=0x1a1918;a('c',blk,new T.TorusGeometry(.295,.056,9,36));
  for(let i=0;i<26;i++){const t=i/26*2*PI;for(const e of i%2?[-.042,.042]:[0])a('c',0x232120,box(.046,.03,i%2?.034:.05,0,.35,0).translate(0,0,e).rotateZ(t))}
  a('m',aro,new T.TorusGeometry(.246,.016,6,36));for(let i=0;i<18;i++){const t=i/18*2*PI;a('m',0xc9ced2,cyl([.035*cos(t+1),.035*sin(t+1),i%2?.035:-.035],[.24*cos(t),.24*sin(t),0],.0035,.0035,3))}
  a('m',0xb0b6ba,new T.CylinderGeometry(.036,.036,.13,12).rotateX(PI/2));a('m',0x9aa0a5,new T.RingGeometry(.075,.118,24).translate(0,0,.062));a('m',0x9aa0a5,new T.RingGeometry(.075,.118,24).rotateY(PI).translate(0,0,.058));return P};
const numM=(n,bg,fg)=>tex(128,96,(g,w,h)=>{g.clearRect(0,0,w,h);if(bg){g.fillStyle=bg;g.fillRect(0,0,w,h)}g.fillStyle=fg;g.font='italic 900 74px Kanit,Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(n,w/2,h/2+5,w*.9)});
function hacerMoto({c1,c2,c3=0xf4efe4,rc=0x2b2d30,n,ghost,mm=0,md=0,cas=null}){const Mo=MOTOS[mm]||MOTOS[0],cH=cas??c1,cP=[c1,c1,c2,c1][md]??c1,cQ=[c2,c1,c1,c3][md]??c2,cR=[c3,c2,c3,c2][md]??c3;
  const root=new T.Group(),body=new T.Group(),fork=new T.Group(),rider=new T.Group(),hd=new T.Group(),rear=new T.Group(),front=new T.Group(),legs=[new T.Group(),new T.Group()];root.rotation.order='YXZ';root.add(body,rear);body.add(fork,rider);fork.add(front);rider.add(hd,...legs);
  rear.position.set(0,.36,-.72);front.position.set(0,.36,.76);
  const blk=0x1c1b1b,dos=Mo.dos,tb=Mo.tubo,asi=Mo.asi??0x1c1b1b,pan=Mo.panel??cR,gu2=tb?.036:.031,sil=0xc3c8cc,wht=cR,gold=0xc08a2e,skin=0x9a6544,al=tb?c1:mm===0?0xc4c9cd:0x9ca2a8;
  const fin=(G,P)=>{if(!BM.gl)BM.gl=BM.g.clone();for(const k of['g','gl','m','c']){const q=P.filter(p=>p.k===k);if(!q.length)continue;const o=new T.Mesh(merge(q),ghost?GM:BM[k]);o.castShadow=!ghost;o.receiveShadow=!ghost;o.frustumCulled=false;G.add(o)}};
  let P=ruedaM(rc);fin(rear,P);fin(front,ruedaM(rc));
  // cuadro, motor, escape
  P=[];const a=(k,c,g)=>P.push({k,c,g});
  for(const e of[-1,1]){a('m',al,tuboM([[0,.98,.44],[e*.08,.86,.34],[e*.13,.72,.06],[e*.12,.58,-.17],[e*.11,.4,-.2]],tb?.019:mm===0?.033:.026));if(tb)a('m',al,tuboM([[0,.92,.45],[e*.09,.74,.3],[e*.12,.6,.02],[e*.115,.5,-.18]],.013));a('m',al,tuboM([[0,.94,.45],[e*.05,.66,.38],[e*.09,.36,.26],[e*.1,.3,.02],[e*.11,.36,-.18]],.019));a('m',al,cyl([e*.1,.72,-.12],[e*.075,.9,-.62],.014));a('m',al,cyl([e*.11,.56,-.18],[e*.075,.86,-.6],.012));
    a('m',0xaeb4b9,ladoM([[-.13,.52],[-.13,.42],[-.74,.33],[-.76,.39],[-.4,.47]],.035,e*.1));a('m',0x6d7276,box(.13,.022,.06,e*.2,.4,-.13));
    // tapas y plásticos
    {const F=dos?[[.42,.99],[.5,.9],[.42,.78],[.3,.7],[.2,.7],[.12,.8],[0,.9],[-.06,.94],[.2,.98]]:tb?[[.46,.99],[.56,.86],[.4,.66],[.24,.58],[.2,.72],[.06,.87],[-.04,.93],[.2,.975]]:mm===3?[[.44,1.0],[.55,.93],[.5,.77],[.36,.62],[.22,.55],[.18,.68],[.04,.84],[-.06,.93],[.2,.985]]:mm===4?[[.45,1.01],[.52,.88],[.48,.7],[.3,.56],[.16,.6],[.14,.74],[0,.87],[-.06,.94],[.2,.99]]:[[.44,1.0],[.53,.9],[.45,.74],[.31,.6],[.2,.57],[.16,.7],[.02,.86],[-.06,.93],[.2,.985]],
      F2=dos?[[.42,.95],[.46,.89],[.06,.86],[0,.9]]:tb?[[.5,.9],[.53,.85],[.28,.62],[.25,.7]]:mm===3?[[.46,.9],[.5,.8],[.36,.64],[.25,.6],[.24,.72],[.12,.84]]:mm===4?[[.44,.9],[.47,.74],[.3,.6],[.19,.62],[.3,.76],[.18,.86]]:[[.42,.93],[.47,.86],[.34,.68],[.24,.645],[.22,.74],[.1,.88]];a('g',cP,ladoM(F,.034,e*.155));a('g',cQ,ladoM(F2,.03,e*.164,.006))}a('g',wht,ladoM([[.33,.915],[.37,.875],[.28,.75],[.24,.76]],.03,e*.169,.004));
    a('g',blk,ladoM([[.44,.86],[.4,.64],[.28,.62],[.3,.86]],.06,e*.12));a('g',md===2?c1:cP,ladoM([[-.02,.88],[-.12,.68],[-.24,.62],[-.6,.8],[-.72,.92],[-.4,.89]],.026,e*.128));a('g',pan,ladoM([[-.16,.845],[-.23,.665],[-.48,.755],[-.58,.86]],.026,e*.137,.005))}
  a('c',asi,ladoM([[-.8,.965],[-.45,.925],[-.1,.945],[.18,1.02],[.33,1.05],[.36,.98],[.1,.9],[-.3,.85],[-.76,.9]],.17,0,.03));a('g',c2,ladoM([[-.8,.985],[-.62,.958],[-.6,.92],[-.78,.93]],.182,0,.01));
  a('g',c1,ladoM([[-.56,.9],[-.8,.95],[-1.0,1.02],[-1.2,1.115],[-1.21,1.09],[-1.0,.965],[-.8,.89],[-.56,.85]],.17,0,.012));a('g',0xc4210f,box(.09,.03,.02,0,1.055,-1.19,.4));
  a('m',0x6f757a,new T.CylinderGeometry(.155,.155,.2,18).rotateZ(PI/2).translate(0,.45,.02));a('m',0x7f858a,new T.CylinderGeometry(.115,.115,.24,16).rotateZ(PI/2).translate(0,.49,-.14));a('m',0x3a3d40,new T.CylinderGeometry(.1,.1,.26,16).rotateZ(PI/2).translate(0,.45,.05));a('m',0x575c60,box(.2,.16,.3,0,.4,-.03));
  for(let i=0;i<7;i++)a('m',i>4?0x7b8186:0x54585c,box(.175,.014,.19,0,.6+i*.031,.1+i*.004,-.16));a('m',0x4a4e52,box(.13,.24,.14,0,.7,.1,-.16));
  if(mm===0)a('c',c1,ladoM([[-.78,.972],[-.45,.932],[-.42,.9],[-.76,.92]],.176,0,.012));
  if(dos){const R3=[[.02,.7,.24,.03],[.05,.62,.4,.045],[.1,.46,.42,.075],[.13,.36,.3,.095],[.145,.34,.12,.09],[.15,.42,-.06,.055],[.16,.56,-.22,.032],[.165,.68,-.38,.024]];for(let i=0;i<R3.length-1;i++){const[p,q]=[R3[i],R3[i+1]];a('m',0xd5dadd,cyl(p.slice(0,3),q.slice(0,3),p[3],q[3],14));a('m',0xd5dadd,bola(q[3]*1.005,q[0],q[1],q[2],1,1,1,12))}a('m',0xb9bfc4,cyl([.165,.68,-.38],[.16,.78,-.68],.036,.036,12));a('c',blk,cyl([.16,.78,-.68],[.16,.795,-.73],.037,.022,12))}else{
  a('m',tb?0x8f959a:0xa8793c,tuboM([[.02,.74,.2],[.04,.7,.34],[.09,.5,.37],[.13,.38,.24],[.15,.42,.02],[.165,.58,-.18],[.165,.7,-.36]],.024,28));a('m',0xb9bfc4,cyl([.165,.7,-.36],[.16,.87,-.84],.05,.055,14));a('c',blk,cyl([.16,.87,-.84],[.159,.885,-.885],.056,.04,14));a('c',blk,cyl([.165,.695,-.345],[.165,.715,-.4],.052,.054,14));if(mm===0){a('m',0xa8793c,tuboM([[-.02,.74,.2],[-.06,.62,.02],[-.15,.6,-.18],[-.165,.7,-.36]],.022,20));a('m',0xb9bfc4,cyl([-.165,.7,-.36],[-.16,.87,-.84],.05,.055,14));a('c',blk,cyl([-.16,.87,-.84],[-.159,.885,-.885],.056,.04,14));a('c',blk,cyl([-.165,.695,-.345],[-.165,.715,-.4],.052,.054,14))}}
  a('m',c2,tuboM([...Array(29)].map((_,i)=>[.045*cos(i*1.5),.5+i*.0115,-.24+i*.004+.045*sin(i*1.5)]),.0085,90));a('m',sil,cyl([0,.46,-.25],[0,.86,-.13],.016));
  a('c',0x2a2a2a,box(.012,.018,.56,-.13,.45,-.42,-.09));a('c',0x2a2a2a,box(.012,.018,.56,-.13,.35,-.42,.04));a('m',0x888e92,new T.CylinderGeometry(.095,.095,.012,18).rotateZ(PI/2).translate(-.13,.365,-.72));
  fin(body,P);
  // horquilla y manubrio
  P=[];for(const e of[-1,1]){a('m',sil,cyl([e*.105,.34,.765],[e*.105,.72,.61],.023));a('m',tb?0xd8dcdf:mm===3?0x24272a:gold,cyl([e*.105,.62,.65],[e*.105,1.07,.47],gu2));a('g',c1,ladoM([[.82,.34],[.73,.62],[.69,.61],[.75,.33]],.05,e*.115,.008))}
  a('m',0x33363a,box(.29,.045,.1,0,1.04,.475,-.38));a('m',0x33363a,box(.29,.045,.1,0,.86,.55,-.38));a('m',0x777d82,cyl([-.13,.36,.76],[.13,.36,.76],.014));a('m',0x4a4e52,box(.05,.11,.07,-.075,.47,.67));
  a('g',c1,ladoM([[.42,.83],[.62,.875],[.84,.875],[1.06,.82],[1.26,.71],[1.25,.685],[1.04,.78],[.84,.825],[.62,.825],[.43,.79]],.13,0,.012));a('g',c1,ladoM([[.54,.86],[.84,.87],[1.0,.835],[.98,.815],[.82,.84],[.56,.82]],.2,0,.012));
  a('g',wht,ladoM([[.57,1.13],[.63,1.1],[.7,.9],[.67,.88],[.6,.94]],.2,0,.012));
  a('m',0x3f4347,tuboM([[-.41,1.155,.27],[-.27,1.165,.32],[-.13,1.12,.4],[0,1.105,.42],[.13,1.12,.4],[.27,1.165,.32],[.41,1.155,.27]],.013,30));a('c',c2,new T.CylinderGeometry(.028,.028,.2,12).rotateZ(PI/2).translate(0,1.165,.37));
  for(const e of[-1,1]){a('c',blk,cyl([e*.3,1.163,.31],[e*.415,1.155,.268],.019,.019,10));a('m',sil,cyl([e*.28,1.16,.345],[e*.4,1.15,.33],.006,.006,5));a('g',c1,ladoM([[.36,1.2],[.4,1.17],[.4,1.11],[.35,1.1],[.33,1.16]],.15,e*.37,.012))}
  fin(fork,P);
  // piloto: torso y brazos
  P=[];a('c',c2,bola(.15,0,1.17,-.4,1.1,.85,.95));a('c',c1,cyl([0,1.17,-.4],[0,1.52,-.1],.135,.175,14).applyMatrix4(new T.Matrix4().makeScale(1.12,1,1)));a('c',c1,bola(.17,0,1.5,-.11,1.2,.85,.9));a('c',blk,cyl([0,1.19,-.385],[0,1.215,-.365],.152,.153,14).applyMatrix4(new T.Matrix4().makeScale(1.1,1,1)));
  a('c',wht,cyl([0,1.58,-.05],[0,1.63,0],.075,.07,10));
  for(const e of[-1,1]){miembro(P,'c',c1,[e*.2,1.52,-.09],[e*.44,1.36,.02],.077,.06);miembro(P,'c',c2,[e*.44,1.36,.02],[e*.375,1.2,.22],.058,.046);a('c',c2,bola(.064,e*.442,1.362,.0,1,1,1,8));a('c',blk,box(.09,.075,.11,e*.365,1.175,.275,.2,0,0));a('c',0x2c2c2c,box(.09,.035,.06,e*.36,1.135,.29,.2))}
  fin(rider,P);
  // casco
  P=[];a('gl',cH,bola(.148,0,0,-.01,.92,1,1.08,20));a('gl',wht,bola(.149,0,.012,-.012,.3,1,1.08,16));a('gl',cH,bola(.128,0,-.072,.034,1.02,.6,1.1,20));a('gl',wht,bola(.129,0,-.076,.036,.62,.42,1.1,16));a('c',blk,box(.075,.03,.02,0,-.082,.172));
  a('c',blk,bola(.146,0,.014,.022,.97,.47,1.07,24));a('gl',0xff8a26,bola(.139,0,.018,.04,.84,.33,1.06,24));a('gl',c2,ladoM([[-.05,.142],[.08,.152],[.2,.148],[.262,.118],[.255,.108],[.18,.122],[.08,.1],[-.02,.12]],.19,0,.01));
  hd.position.set(0,1.755,.06);fin(hd,P);
  // piernas: separadas para sacar el pie en las curvas
  [-1,1].forEach((e,i)=>{P=[];const h=[0,0,0],k=[e*.1,-.27,.36],f=[e*.085,-.66,.24];miembro(P,'c',c2,h,k,.098,.075);a('c',c1,bola(.082,...k,1,1.15,.9,10));miembro(P,'c',c2,k,[lerp(k[0],f[0],.35),lerp(k[1],f[1],.35),lerp(k[2],f[2],.35)],.072,.07);
    a('g',wht,cyl([lerp(k[0],f[0],.3),lerp(k[1],f[1],.3),lerp(k[2],f[2],.3)],f,.078,.058,10));a('g',c1,box(.05,.17,.05,(k[0]+f[0])/2+e*.02,(k[1]+f[1])/2-.02,(k[2]+f[2])/2+.06,-.28));a('g',wht,ladoM([[f[2]-.07,f[1]+.05],[f[2]+.09,f[1]+.02],[f[2]+.21,f[1]-.045],[f[2]+.21,f[1]-.08],[f[2]-.07,f[1]-.08]],.09,f[0],.012));a('c',blk,box(.1,.022,.3,f[0],f[1]-.1,f[2]+.06));for(let q=0;q<3;q++)a('m',0x3a3d40,box(.012,.016,.09,f[0]+e*.06,f[1]+.06+q*.085,f[2]+.005+q*.02));
    legs[i].position.set(e*.105,1.13,-.38);fin(legs[i],P)});
  if(!ghost){const pl=(G,w,h,x,y,z,rx,ry,m)=>{const o=new T.Mesh(new T.PlaneGeometry(w,h),m);o.rotation.order='YXZ';o.position.set(x,y,z);o.rotation.set(rx,ry,0);G.add(o)},m1=new T.MeshStandardMaterial({map:numM(n,null,'#15110d'),transparent:true,roughness:.5}),m3=Mo.panel!=null?new T.MeshStandardMaterial({map:numM(n,null,'#fff8ea'),transparent:true,roughness:.5}):m1,m2=new T.MeshStandardMaterial({map:numM(n,null,'#fff8ea'),transparent:true,roughness:.9});
    pl(fork,.17,.17,0,1.02,.685,-.3,0,m1);pl(body,.2,.13,.158,.785,-.36,0,PI/2,m3);pl(body,.2,.13,-.158,.785,-.36,0,-PI/2,m3);pl(rider,.25,.2,0,1.49,-.355,-.71,PI,m2);root.userData.mats=m3===m1?[m1,m2]:[m1,m2,m3]}
  return{moto:1,Mo,root,body,fork,rider,front,rear,hd,legs}}
const HAND=new T.Vector3(0,1.16,.28),MIDM=new T.Vector3(0,.85,0),EJE=new T.Vector3(1,0,0),tvM=new T.Vector3();
/* al caer, el piloto se suelta de la moto y rueda por su cuenta */
const CENM=new T.Vector3(0,1.15,-.2),rqM=new T.Quaternion(),reM=new T.Euler();
const soltarM=(m,b)=>{if(m.rag)return;m.root.updateMatrixWorld(true);S.attach(m.rider);const r=()=>Math.random()-.5,p=CENM.clone().applyMatrix4(m.rider.matrixWorld);m.rag={p,v:new T.Vector3(b.vx*.85+r()*3,4.5+b.v*.1,b.vz*.85+r()*3),w:new T.Vector3(5+b.v*.18,r()*5,r()*5).applyAxisAngle(new T.Vector3(0,1,0),b.h),i:b.i,t:0,bx:0}};
const montarM=m=>{if(!m.rag)return;m.body.add(m.rider);m.rider.scale.set(1,1,1);m.rag=null};
const rodarM=(m,b,dt)=>{const g=m.rag;g.t+=dt;g.v.y-=15*dt;g.p.addScaledVector(g.v,dt);const q=ground(g.p.x,g.p.z,g.i);g.i=q.i;if(g.p.y<q.y+.32){g.p.y=q.y+.32;if(g.v.y<-2)puffP({x:g.p.x,y:q.y,z:g.p.z,h:b.h,vx:g.v.x,vz:g.v.z},6,1.2);g.v.y=abs(g.v.y)*.32;g.v.x*=.8;g.v.z*=.8;g.w.multiplyScalar(.72)}const a=g.w.length()*dt;if(a>1e-5)m.rider.quaternion.premultiply(rqM.setFromAxisAngle(tvM.copy(g.w).normalize(),a));m.rider.position.copy(g.p).sub(tvM.copy(CENM).applyQuaternion(m.rider.quaternion));const f=min(1,g.v.length()*.12);m.legs.forEach((l,i)=>l.rotation.set(sin(g.t*11+i*2)*.7*f-.2,0,(i?1:-1)*.35))};
