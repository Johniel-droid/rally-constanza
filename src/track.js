const $=i=>document.getElementById(i), {sin,cos,abs,min,max,PI,floor,sqrt,atan,atan2,exp,hypot}=Math;
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const rng=s=>{let a=s>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}};
const hsh=(i,j)=>{let h=Math.imul(i,374761393)+Math.imul(j,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const vn=(x,z)=>{const i=floor(x),j=floor(z),u=x-i,v=z-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return lerp(lerp(hsh(i,j),hsh(i+1,j),a),lerp(hsh(i,j+1),hsh(i+1,j+1),a),b)}; // ruido 0..1
const fbm=(x,z)=>vn(x,z)*.55+vn(x*2.1+7,z*2.1+3)*.3+vn(x*4.3+1,z*4.3+9)*.15;

/* ───────── TRAMOS: ambiente, superficie y semilla del trazado ───────── */
const TEMAS={
 tierra:{sup:'Tierra',der:0.3,grip:1.52,pk:1,lad:2.7,ond:1.25,mix:['rampa','cresta','rampa','vado','lomas','rampa','ondas','rampa'],road:[0xa05a2c,0xc58a50,0x74401f,0x57301a],bank:0x7d4524,g:[0x66772c,0x8f8a3e,0x465f27],tuft:0x8d9440,trees:['pine','pine','broad'],dens:1,amp:7,
   sun:[.74,.46,-.3],sunC:0xffdca6,sunI:2.5,hemi:[0xb9d3f0,0x7a5a34,.62],sky:[0x2f76b8,0x7fb4d4,0xf7dca6],fog:0xc4cda8,fogD:[80,480],hill:0x4f7d42,exp:.82,dust:0xc99561},
 arena:{sup:'Arena',der:0.33,grip:1.38,pk:1.12,lad:1.3,ond:1.45,mix:['rampa','lomas','rampa','cresta','rampa','ondas'],road:[0xc79a5c,0xe0bd84,0xa87a42,0x946a38],bank:0xb98a4e,g:[0xd6b077,0xe5c793,0xbd9558],tuft:0xa3a154,trees:['cactus','cactus','palm','dry'],dens:.34,amp:11,
   sun:[.7,.55,-.25],sunC:0xffe3b4,sunI:2.35,hemi:[0xaed8ee,0xb08a54,.62],sky:[0x2f86bd,0x8fcbd8,0xf6e3bd],fog:0xe3d2a8,fogD:[80,520],hill:0xc7a468,exp:.74,dust:0xe2c08a},
 lodo:{sup:'Lodo',der:0.35,grip:1.28,pk:1.15,lad:2.8,ond:1.1,mix:['rampa','vado','rampa','lomas','rampa','ondas','cresta'],road:[0x5f3a22,0x80543a,0x43281a,0x35201a],bank:0x4b2d1c,g:[0x426b2c,0x637c36,0x2f5526],tuft:0x6f9038,trees:['broad','broad','palm','pine'],dens:1.1,amp:8,
   sun:[.6,.62,-.4],sunC:0xfff0d2,sunI:1.9,hemi:[0xc4dcdc,0x4f5a34,.8],sky:[0x7fa6ae,0xb7cdc6,0xdfe6d0],fog:0xb4c8b6,fogD:[36,300],hill:0x4f7a55,exp:.86,dust:0x7a5538},
 escarcha:{sup:'Escarcha',der:0.38,grip:1.18,pk:1.12,lad:2.9,ond:1.15,mix:['rampa','cresta','rampa','vado','rampa','lomas','ondas'],night:1,road:[0x8b8d94,0xc6d2dc,0x6a6a72,0x54525a],bank:0x5e5a5c,g:[0x8fa79c,0xc2d3d2,0x668078],tuft:0xb5cbc4,trees:['pine'],dens:1.05,amp:8,
   sun:[.6,.62,.35],sunC:0x9dbcff,sunI:1.1,hemi:[0x6f8cc4,0x39414f,.72],sky:[0x070d22,0x15233f,0x35507a],fog:0x1b2b45,fogD:[24,260],hill:0x2c4056,exp:.95,dust:0xc2d2e2},
 asfalto:{sup:'Asfalto',der:0.1,grip:1.88,pk:.78,lad:3.4,ond:.8,mix:['cresta','rampa','cresta','lomas','rampa'],liso:1,riel:1,road:[0x4a4b4d,0x565759,0x3f4042,0x343537],bank:0x7a5a3c,g:[0x426b30,0x66803a,0x2c5226],tuft:0x6f933c,trees:['pine','broad','pine'],dens:1.25,amp:11,
   sun:[.72,.4,-.35],sunC:0xffd2a0,sunI:2.4,hemi:[0xb4cdea,0x5f6a3c,.64],sky:[0x3a6fa8,0x93b8cc,0xf6d3a2],fog:0xc2cbbd,fogD:[60,430],hill:0x416f4c,exp:.84,dust:0xc4c4c0}};
const hoy=()=>{const d=new Date();return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate()};
const DIA=hoy(),dr=rng(DIA);
const LUG=['Padre Las Casas','Casabito','Baní','Jarabacoa','Valle Nuevo','Gajo de Monte','La Cumbre','Ocoa'];
const STC=(()=>{const i=floor(dr()*8),rev=dr()<.5||i<5;return[
 {id:'hoy-r3-'+DIA,name:'Tramo de hoy',tema:['tierra','arena','lodo','escarcha','asfalto'][floor(dr()*5)],seed:DIA,hoy:1,real:rev?-i-1:i,via:LUG[i]},
 {id:'r3-constanza',name:'Constanza',tema:'tierra',seed:725,real:0,via:'Camino Constanza a Padre Las Casas'},
 {id:'r3-casabito',name:'Casabito',tema:'asfalto',seed:58,real:1,via:'RD-12, subida de Casabito'},
 {id:'r3-bani',name:'Dunas de Baní',tema:'arena',seed:91,real:2,via:'Caminos al oeste de Baní'},
 {id:'r3-jarabacoa',name:'Jarabacoa',tema:'lodo',seed:4,real:3,via:'RD-28, Jarabacoa a Constanza'},
 {id:'r3-valle',name:'Valle Nuevo',tema:'escarcha',seed:33,real:4,via:'RD-41, Constanza a Ocoa'}]})();let STAGES=STC;

const MIXM={tierra:['mesa','dubis','rampa','doble','vado','mesa','rampa'],arena:['dubis','mesa','doble','rampa','dubis'],lodo:['mesa','rampa','vado','dubis','doble'],escarcha:['rampa','mesa','vado','doble','dubis'],asfalto:['mesa','rampa','dubis','mesa']};
const LARGO={cresta:66,salto:86,rampa:58,mesa:62,dubis:58,doble:112,ondas:58,lomas:80,vado:58};
/* saltos de motocross: cara cóncava, labio seco y recepción en bajada */
const cara=(u,a,b,h)=>u<=a?0:u>=b?h:h*Math.pow((u-a)/(b-a),1.55),LABM={salto:[28],rampa:[22],mesa:[25],doble:[27,75]},
obstM=(f,u)=>f==='salto'?(u<=28?cara(u,15,28,1.6):1.6*(1-ss(28,54,u))):f==='rampa'?(u<=22?cara(u,12,22,1.05):1.05*(1-ss(22,42,u))):f==='mesa'?(u<=25?cara(u,12,25,1.75):1.75*(1-ss(38,56,u))):f==='dubis'?(u>4&&u<53?.25*(1-cos((u-4)/7*2*PI)):0):
  f==='doble'?(u<=27?cara(u,14,27,1.55):u<75?max(1.55*(1-ss(27,36,u)),1.4*ss(37,45,u)*(1-ss(46,60,u)),cara(u,62,75,1.5)):1.5*(1-ss(75,100,u))):obst(f,u),
obst=(f,u)=>f==='cresta'?1.25*ss(4,30,u)*(1-ss(33,58,u)):f==='salto'?1.5*ss(6,28,u)*(1-ss(29.5,47,u)):f==='mesa'?1.95*ss(3,17,u)*(1-ss(28,44,u)):f==='dubis'?(u>4&&u<53?.24*(1-cos((u-4)/7*2*PI)):0):f==='rampa'?1.15*ss(2,20,u)*(1-ss(21,35,u)):f==='doble'?1.35*(ss(4,26,u)*(1-ss(28,45,u))+ss(54,76,u)*(1-ss(78,96,u))):f==='ondas'?(u>8&&u<50?.11*(1-cos((u-8)/7*2*PI)):0):f==='lomas'?(u>10&&u<70?.29*(1-cos((u-10)/20*2*PI)):0):0;

/* La semilla decide las piezas: rectas, crestas, un vado y curvas de todo tipo, siempre avanzando hacia el norte */
function piezas(seed,tema){if(seed===-1)return[{l:3000}]; // recta de pruebas
  const r=rng(seed*7919+13),out=[{l:104}],puerto=tema==='asfalto',rapido=tema==='arena';let h=0,bag=[],va=puerto,len=104,last=0;const goal=2250+r()*250;
  while(len<goal){if(!bag.length)bag=['cresta','lomas','ondas','salto','cresta'].sort(()=>r()-.5);let f=r()<(puerto?.28:.5)?bag.pop():null;if(puerto&&f==='ondas')f=null;if(!va&&len>goal*.45){f='vado';va=true}
    if(f){out.push({l:LARGO[f],f});len+=LARGO[f]}const q=r()<(rapido?.4:.22)?55+floor(r()*70):8+floor(r()*24);out.push({l:q});len+=q;
    const n=2+floor(r()*3.4);for(let i=0;i<n;i++){let s=r()<.5?1:-1;if(abs(h)>32)s=-Math.sign(h);else if(last&&r()<.75)s=-last;const c=r();let a,R;if(c<(puerto?.3:rapido?.08:.16)){a=100+r()*60;R=11.5+r()*4.5}else if(c<(rapido?.4:.6)){a=38+r()*58;R=21+r()*22}else{a=16+r()*36;R=48+r()*52}if(abs(h+s*a)>78)a=max(20,78+(Math.sign(h)===-s?abs(h):-abs(h)));const l=max(18,Math.round(a*PI/180*R));h+=s*a;last=s;out.push({l,a:s*a});len+=l;if(i<n-1){const g=3+floor(r()*13);out.push({l:g});len+=g}}
    out.push({l:10});len+=10}
  out.push({l:26},{l:150});return out}

/* TRAZADOS REALES. Curvatura cada 8 m y desnivel cada 32 m, sacados de OpenStreetMap (© colaboradores de OpenStreetMap, ODbL)
   y del relieve SRTM. Cada letra es un valor: 64 niveles con signo, más finos cerca de cero. */
const REAL=[
['mVZgkkheaXZeaYagfktuqwzrTJLKHGIDHQXo16420ysqojmtslkppnvwonpujHJOQVnpiRNSONVp2449ujonovsVKLWfhox01splgknqupXGAEOTltqpvoTUbabktvvwoXSVgejpqmbVTYUSWluulimpmbWVajjjis380rinWHVvutjZcaSJAADYgecYWcnxvjQQSSYdmqmpxtiZZcjihklnthDAAOXVSWmqwtonXLOou44wztocOMQJIOajluwnaWXdejqrnruojljhZQMWXUWdgkvzrhkqrlgjljhdXQKIRluws10pnnilstw0oROQYdddffjrtocSLRcmmfffeeedZYcrxsoyy34zuYWZWPACISXYdksuqw1uqqZQQntzukdgcZYbhegkpokp','AAAAAAAApnHAAAAAAAAAAAAAAFRMKMXssUKGBAAADOHCDFIMPNOly20wulNd89rOVlrz40hKFGIGIOhqtx3330y1++7mVvxlTXlX',41457],
['eeefhlmiegedZXbeeffflttlhmrokquqx0vyusvpqsnhaTTXWYbhdYVXgedbhqurrputkheZTTUTYdgegegebUTQNPLOVaowvtsourldZVTNMSkpuwrrolopcVWYQQUQRTSTPPVTUhov35zuuoggjmjVOSNKONPONPXVQUXbowxvqolWSMKOSUQVnuwyywuwvwyyxqoVMNHKPYcZUWbckrtvxwxzxwuplliegegehmpniggeggijjpttvqmnqqqrldbWUUTUNMVWYcknorqlhkhgcXXWUWTPNPVRTPNVgfffebYZnmmqqswqsqkkkdXWTPNORQQPScqtxvmZSPLKQattmoplkljfhnuvywzzxpjcdgdaZaXQVptu00vtvvqjegegegegegdZTWUS','111yyzwtx7++420x14421zvz7+8334562to5++++4k6+9OOz+93wuy4553566434455664101341resz027+7zy0yz6+9+++++3x',70792],
['YkmnjheegegegdaXZebUSXYVWedZWZnvy34zuohgfffffdaZdbTNRTZdeeghlmkpv0wtolcUSVVWQLKKQSNGKUcoqroXNGNapppmlljdgfgjouzwtrqkdZZcdgghlmihefffffffffffffffffdZXWRQQRSWegjonkotyxvrZWUSWVXjpu2xorqwyzwqombXVbaWYbdXSVPMQPVeefeZUWTRXjlrusslksvuuphnqneegegilkhggfffeddeegikijmopsrqpsvwwwnXTKEGPgqsrpmidaadgltsonjhcZZbhdZTSPSbcgYPKIKVjhghlnljoqtuutlUSNEGOXZWcoou1yurplggdaXYTORROQVWZdegcZXadaZdeimjTRXhsz1xrolgffffffed','WZVTVXdljeouvkSRXsvslWSVoutpmXUXlpkXWXZkokXUWjnnlcXXYblomaZcmlklllrsqjbWSRUjppniZaknlXTTTRRWkpqpsx1y',17756],
['fffffffeaXYZXZfhkolmnooookdgjmjhkqqnqopprvvwtqwuuyudQNNNRRVdfedmttsrpnnrmWUQPPORQTabjoqqqurmkigggffdZWafcdaXaooqqpupcZYYTUXSTWSVaddedZWTPSTUituw11zzwvsmZVOMLKMMNTadegijinrswz01yromeeffffffeZTSTSQPRUSSTioorvvsoYXXTOQQUXXUSVTPONSbcaZbWQRSRPluywvxvniheYVZoqsrrtwyvriZTRTWairutunpsljihgbVRQNMMJJLTZWXqxvyvnrskeffffffffffffgiljhcXRSTTVZcgeebWSQSURVVZmrvxz02zzxmYVWTURRSQQVSOSTYchlpvxwzwmhYUUSQTUbbYZcheeaV','10zzxy340z1212695tnx4993wy23tpz7+9++4WKn7+81kSXqw23xt141vrx48845998zXQSs586530yxsv154681lltw0550yxzz',47062],
['emdggegegegegegcXUZcjt0tlu2vp0znhgffZSQXcXOPYeeiotpjeebPDLYVMNOAEZgaROWceefnz2qpwy4372mcheegebTPVeegeglrojhoxvnmwxnbUPRKLEAQcWKLVggq65rl09ult61lgnspkkoohoywmdXVadeaRLSceeZXZgegedVNQZcQFMXnxzolqpkhgegegelw1rjpvqimz5tko36reegegbQEMZeegegegbXXiuyriheltwoffffffffbRNTcgecQAEXffaQMUegejrxrkdgffcUPVdgegegZRPYggffYQQXdeefffffffffffffdYXZdggmy3tifffit3wkhlw2skdefVHGVhgegenyzqejrwriggffdVLOZfaOFPdegeYQRYgcU','614+++++DO5+66++1IKs75tqx11487vUiwxvy5993zzzxrQKp40kWkYNMZqjOKJKHFKp57tIHQx330su6975QAAAAAzzwwwuty34',25572],
['jdbbegkqrkdZQMdwwwxxyoZbdbTHHPZpnmcLCJHPVQWddbcdktvnTILhv93sspjhlojhZRQXhgbVRXclrqjhkstmjrvrv2uquqhbXYaRNUWQUTRLJUddgegeeeZOJTw3urdMKURSbgkstotyqbSNKDOw8523yvqcYacYVZekpnZSUUMQXOLUkuwpcbbly4wuSFMWcionjbSPWgnojhmqojjlihebbXIDSdghhfffiptqu0rpuriekmlehmqmVTOLFJVcelpliffipuokt3whYVYflqoieghgkvzusvzyUILMPRMRxvcHFJV4+58vUSZlokVPPJNWWWbbZp20suoKIPYwzqaZbTPWaVQVdekpppwxonmiYQSYUOSahdTHMROXcdmwxniegmrphgfe','+++wvwtpssbVdot0++++8ZUblXQPUswrSLJKOQRUnx35zvx12xfRZ1++5aPXw5+++4MKRUVctzynTRo3++0v27++91xywsRDAAAJ',16491],
['qWUZklieeeffffinnjeZWWTOKIKKKRiroruvrrlTPPQYmotvotqlbVQNHLShrv1xy0wsnikjejnnorvtrmcacYYdfffffffffffcYWXVSPSRTVTTZdfffeaWWQNNTUWahgiqwxzxuvxvw01yqmXTVYntrqkUSQNMRYmuxyukhgffaUSRLJKTYddceebYXcaTSUTSVgnvxzz2zsrohggebWWVPNNVZXTXdZVSTXksvyzxvwxywywvrpnihegegegeggiigaXSKEEKPOWmldimnVRWYXYdekortvxvtmTSRMJKJLMNUabdejmnjnpprprplmmsvxyy0zwwtqolaWSLGFLRVVcpnmprwwsZRXZXYbrwxxvtonZRTWSTVUQTUSURPSUbdedcbYTWbZYh','Uy6+++5RSsxzywpo068766775448+9ydsvWJMXoRGEGKGDDEFBACJMKFDDENix23znIAAAAKYsUEAAAAAAk0nEAAAGLUZLAAAAAA',16043],
['ggegeeYSUbgegecaRGJOPauwzzwvkTPKLOSNRtxsyzwyriaVUOMNOSRXWOPlvw1wpsptwtsqijmmiegeeXPPSMJJSTYXPQahgegkqsmkookiorlhgegegegelw2tggltsUNTdYOPYdgjnmjXOQYXYbYjx0ypeVOOJMUYaddhpwvwwwvngegegcXWYURTSQOONKKWdefffffecYZcheegegegaURYcheegecWVbdeginnbMDPUKKXkolhehr40mhbTRWZMGSluumn07xyyVQWbTQWccRFMYdeefglsssuonvwqs7+6kdgegeeYRRYdegYNKUcYWZdgeWNMXgpzxxzqiggffeZSRaedXSVdeefis2ykXMNWaSKQadinnjfmy2qiefgkqpkhegijhff','QTMFAAOLAAAtpAAAFlOMMEAAAAAAAFNUTMGCCCDCDHHEBCGGHJJHFFEEFDCGSlQJMjqZUXu3778yLDHOJAABVYZtz1yz9+++HAAA',123]];
const ABC='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-',leer=(s,m)=>[...s].map(c=>{const v=(ABC.indexOf(c)-31)/31;return v*abs(v)*m});
/* i negativo: el mismo camino en sentido contrario */
const real=i=>{const r=i<0,q=REAL[r?-i-1:i];let k=leer(q[0],.088),e=leer(q[1],5.2);if(r){k=k.reverse().map(v=>-v);e=e.reverse().map(v=>-v)}
  const L=k.length*8,K0=[],E=[],H2=[0];for(const v of e)H2.push(H2[H2.length-1]+v);const pi=(A,u)=>{u=clamp(u,0,A.length-1.001);const j=floor(u);return lerp(A[j],A[j+1],u-j)};for(let s=0;s<L+110;s++){K0.push(s<L?pi(k,s/8-.5)*ss(20,60,s)*(1-ss(L-60,L-20,s)):0);E.push(pi(H2,s/32))}return{K0,E}};

let chA=[],ST,TH,N,K,X,Z,H,bump,hole,base,bkL,bkR,curves,pads,lips,notes,lag,FIN;const START=44,obstacles=[];let obIdx=null;let cre=[];let riel=[],lad=[],anc=[],pueb=[];const enPueblo=(s,m=0)=>pueb.some(p=>s>p.s-m&&s<p.s+p.l+m);
const bosque=(s,e)=>enPueblo(s,12)?.05:ss(.27,.47,vn(s*.0085+e*7+40,(ST.seed%71)+.5)); // 0 abierto, 1 monte cerrado
/* PISTA: qué se corre. En carrera el camino se ensancha; la moto trae más saltos */
const PISTA={moto:0,ancha:0};
const HW=3.7; // mitad del ancho del camino, en metros
function trazar(seed,tema,re){const K0=[],T={bump:[],hole:[],curves:[],pads:[],lips:[],notes:[],lag:-999};
  let RE=null;if(re!=null){RE=real(re);RE.K0.forEach(k=>{K0.push(k);T.bump.push(0);T.hole.push(0)})}else for(const g of piezas(seed,tema)){const k=(g.a||0)*PI/180/g.l,s=K0.length;
    if(g.a){T.curves.push({s,l:g.l,a:g.a});T.notes.push({s,l:g.l,a:g.a,r:1/abs(k)})}if(g.f)T.notes.push({s:s+10,f:g.f});
    if(g.f==='cresta'||g.f==='salto')T.lips.push({s:s+33,f:g.f});if(g.f==='vado')T.lag=s+31;
    for(let i=0;i<g.l;i++){K0.push(k);T.bump.push(obst(g.f,i));T.hole.push(g.f==='vado'?1.05*ss(12,25,i)*(1-ss(37,50,i)):0)}}
  const n=T.N=K0.length;const sv0=RE?4:9;T.K=K0.map((_,i)=>{let t=0;for(let j=-sv0;j<=sv0;j++)t+=K0[clamp(i+j,0,n-1)];return t/(2*sv0+1)});T.E=RE&&RE.E;
  if(RE)for(let i=20;i<n-100;){const g=Math.sign(T.K[i]);if(abs(T.K[i])<.0085){i++;continue}let e=i,a=0,pk=0,fl=0;while(e<n-60&&fl<6){const k=T.K[e]*g;if(k<.006)fl++;else fl=0;a+=k;pk=max(pk,k);e++}const l=e-i-fl,gr=a*180/PI;if(gr>13){const c={s:i,l,a:gr*g};T.curves.push(c);T.notes.push({s:i,l,a:gr*g,r:1/(.6*pk+.4*a/max(l,1))})}i=e+1}
  if(RE){ /* el trazado es el real; encima va lo que hace rally a un tramo: saltos, crestas, baches, lomas y un vado, siempre donde hay espacio para caer */
    const MT=PISTA.moto,M=MT?MIXM[tema]:TEMAS[tema].mix,ok=(a,l)=>{let t=0;for(let i=a;i<a+l;i++){const k=abs(T.K[i]);if(k>.026)return false;t+=k}return t/l<.012},caida=(a,l,m)=>{for(let i=a;i<a+l;i++)if(abs(T.K[i])>m)return true;return false};let q=(re+40)%M.length,u=150,vd=0,sj=0,us=-200;
    while(u<n-250){let f=sj<7&&u-us>(TEMAS[tema].liso?520:235)&&ok(u,70)&&!caida(u+50,46,.022)?(sj%3===1&&!TEMAS[tema].liso&&u+170<n-250&&ok(u,100)&&!caida(u+92,46,.022)?'doble':'salto'):null;if(f){sj++;us=u}for(let z=0;z<M.length&&!f;z++){const c=M[(q+z)%M.length];if(c==='vado'&&vd||c==='doble'&&!ok(u,100))continue;if(ok(u,LARGO[c]-(c==='ondas'||c==='dubis'?4:6))&&!(c==='lomas'&&caida(u+60,45,.03))&&!((c==='rampa'||c==='mesa')&&caida(u+34,34,.027))&&!(c==='cresta'&&caida(u+36,50,.03))){f=c;q+=z+1}}
      if(!f){u+=4;continue}for(let i=0;i<LARGO[f];i++){T.bump[u+i]=(MT?obstM:obst)(f,i);if(f==='vado')T.hole[u+i]=1.05*ss(12,25,i)*(1-ss(37,50,i))}
      T.notes.push({s:u+10,f});if(MT&&LABM[f])for(const l of LABM[f])T.lips.push({s:u+l,f});else if(f==='cresta'||f==='salto'||f==='rampa'||f==='mesa')T.lips.push({s:u+33,f});if(f==='doble'&&!MT)T.lips.push({s:u+29,f},{s:u+79,f});if(f==='vado'){T.lag=u+31;vd=1}u+=LARGO[f]+(f==='salto'||f==='doble'?70:62)}
    T.notes.sort((a,b)=>a.s-b.s)}
  T.X=[0];T.Z=[0];T.H=[0];for(let i=1;i<n;i++){T.H[i]=T.H[i-1]+T.K[i];T.X[i]=T.X[i-1]+sin(T.H[i]);T.Z[i]=T.Z[i-1]+cos(T.H[i])}return T}
/* relieve: la altura real del camino se extiende alrededor y encima van las ondulaciones del terreno */
let RL=null;const relieve=E=>{const C=30,x0=min(...X)-330,z0=min(...Z)-330,w=Math.ceil((max(...X)+330-x0)/C)+1,h=Math.ceil((max(...Z)+330-z0)/C)+1,A=new Float32Array(w*h);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const x=x0+i*C,z=z0+j*C;let t=0,q=0;for(let k=0;k<N;k+=20){const d=1/((x-X[k])**2+(z-Z[k])**2+500)**2;t+=d;q+=d*E[k]}A[j*w+i]=q/t}RL={A,C,x0,z0,w,h}};
const altR=(x,z)=>{const u=clamp((x-RL.x0)/RL.C,0,RL.w-1.001),v=clamp((z-RL.z0)/RL.C,0,RL.h-1.001),i=floor(u),j=floor(v),a=u-i,b=v-j,k=j*RL.w+i,A=RL.A;return lerp(lerp(A[k],A[k+1],a),lerp(A[k+RL.w],A[k+RL.w+1],a),b)};
const nat=(x,z)=>ST.seed===-1?0:ST.mx?(ST.alt||1)*(9*(fbm(x*.0075+ST.seed%97,z*.0075)-.5)+1.3*(vn(x*.035,z*.035+5)-.5)):(RL?altR(x,z):z*(ST.sube||0))+TH.amp*((fbm(x*.011+ST.seed%97,z*.011)-.5)*(RL?2:3)+(vn(x*.045,z*.045+5)-.5)*.55)+min(TH.amp,9)*(RL?2:4.4)*(vn(x*.0052+ST.seed%31,z*.0072)-.5);
function cargarTrazo(st){ST=st;TH=TEMAS[st.tema];const qT=st.mx?trazarMX(st):trazar(st.seed,st.tema,st.real);({N,K,X,Z,H,bump,hole,curves,pads,lips,notes,lag}=qT);per=[];FIN=N-86;obstacles.length=0;obIdx=null;let E=null;RL=null;if(st.real!=null){E=real(st.real).E;relieve(E)}
  const raw=E?E.slice():X.map((x,i)=>nat(x,Z[i]));base=raw.map((_,i)=>{let t=0;for(let j=-34;j<=34;j++)t+=raw[clamp(i+j,0,N-1)];return t/69});
  { // un camino real no pasa de cierta pendiente: se limita y se vuelve a suavizar
    const g=E?.125:.085+abs(st.sube||0)*.45,A=base.slice(),B=base.slice();for(let i=1;i<N;i++)A[i]=clamp(A[i],A[i-1]-g,A[i-1]+g);for(let i=N-2;i>=0;i--)B[i]=clamp(B[i],B[i+1]-g,B[i+1]+g);const M2=A.map((v,i)=>(v+B[i])/2);base=M2.map((_,i)=>{let t=0;for(let j=-26;j<=26;j++)t+=M2[clamp(i+j,0,N-1)];return t/53})}
  if(E){const o=TH.ond||0;base=base.map((v,i)=>v+o*((vn(i*.0145,st.seed%41+.5)-.5)*2.2+(vn(i*.031,st.seed%29+.5)-.5)*.7)*(1-.55*ss(.018,.045,max(abs(K[i]),abs(K[min(N-1,i+18)]))))*ss(START+20,START+90,i)*(1-ss(FIN-70,FIN-20,i)))}
  { // dos caseríos por tramo, donde el camino va más derecho
    pueb=[];if(E)for(const[a,b]of[[.24,.46],[.58,.82]]){let m=1e9,p=0;for(let s=floor(N*a);s<N*b;s+=6){let t=0;for(let i=s;i<s+105;i+=3)t+=abs(K[i])+(hole[i]>0?1:0)+(bump[i]>.6?.02:0);if(t<m){m=t;p=s}}pueb.push({s:p,l:105})}}
  { // el ancho cambia: angosto en el monte y en los pasos, amplio en las horquillas
    const f=PISTA.ancha?(PISTA.moto?1.2:1.16):PISTA.moto?.98:TH.liso?.8:.71,A=[];for(let i=0;i<N;i++){let v=f+(PISTA.ancha?.08:TH.liso?.09:PISTA.moto?.16:.26)*(vn(i*.013,st.seed%37+.5)-.5)*1.5;v=max(v,lerp(v,max(f+.04,.94),ss(.028,.055,abs(K[i]))));if(hole[i]>0)v=PISTA.ancha?1.1:.8;A.push(E?lerp(max(.92,f),clamp(v,.58,1.32),ss(START+20,START+70,i)*(1-ss(FIN-60,FIN-25,i))):f)}anc=A.map((_,i)=>{let t=0;for(let j=-14;j<=14;j++)t+=A[clamp(i+j,0,N-1)];return t/29})}
  if(lag>0){const b0=base[lag];base=base.map((v,i)=>lerp(v,b0,1-ss(15,44,abs(i-lag))))} // el vado queda a nivel
  if(E){let u=-200;for(let i=70;i<FIN-40;i++){const g1=(base[i]-base[i-16])/16,g2=(base[i+16]-base[i])/16;if(g1-g2>.075&&i-u>130&&abs(K[i])<.02&&!notes.some(q=>q.f&&q.s-i<45&&i-q.s<95)){u=i;lips.push({s:i,f:'cresta'});notes.push({s:i-14,f:'cresta'})}}notes.sort((a,b)=>a.s-b.s)}
  cre=base.map((v,i)=>max(0,((v-base[max(0,i-12)])-(base[min(N-1,i+12)]-v))/144));
  lad=base.map((_,i)=>{const q=vn(i*.0095,st.seed%53+.5)*2-1;return clamp(q*1.9,-1,1)*(TH.lad||0)*ss(START+30,START+75,i)*(1-ss(FIN-60,FIN-25,i))*(lag>0?ss(24,50,abs(i-lag)):1)*(1-pueb.reduce((m,p)=>max(m,ss(p.s-34,p.s-4,i)*(1-ss(p.s+p.l+4,p.s+p.l+34,i))),0))}); // + corte a la derecha y barranco a la izquierda
  if(st.seed===-1)lad.fill(0);
  { // cuánto bache hay en cada metro: mucho al frenar, algo al salir de la curva
    const q=new Array(N).fill(TH.liso?.001:.011);for(const c of curves){const f=clamp(34/(c.l/(abs(c.a)*PI/180)),.4,1.6);for(let i=c.s-30;i<c.s+5;i++)if(q[i]!=null)q[i]=max(q[i],.034*f*(TH.liso?.05:1)*ss(c.s-30,c.s-10,i));for(let i=c.s+c.l-6;i<c.s+c.l+20;i++)if(q[i]!=null)q[i]=max(q[i],.024*f*(TH.liso?.05:1)*(1-ss(c.s+c.l+4,c.s+c.l+20,i)))}
    chA=q.map((v,i)=>i<START+14||i>FIN-6||hole[i]>0?0:v*(1-min(1,(bump[max(0,i-3)]+bump[i]+bump[min(N-1,i+3)])*4)))}
  bkL=[];bkR=[];for(let i=0;i<N;i++){const e=(1-min(1,abs(K[i])*18))*(1-.7*min(1,bump[i]))*(enPueblo(i,6)?.15:1);bkL.push((.25+1.35*ss(.3,.8,vn(i*.05,3+st.seed)))*e);bkR.push((.25+1.35*ss(.3,.8,vn(i*.05,43+st.seed)))*e)}
  riel=[];if(TH.riel){riel=new Array(N).fill(0);for(const c of curves)for(let i=c.s-14;i<c.s+c.l+14;i++)if(i>START+20&&i<FIN-10&&!(hole[i]>0))riel[i]|=c.a>0?1:2;for(let i=START+22;i<FIN-10;i++){if(lad[i]<-1)riel[i]|=1;if(lad[i]>1)riel[i]|=2}}
  if(st.mx)cerrarMX(qT)}
const at=(A,s)=>{s=clamp(s,0,N-1.001);const i=floor(s);return A[i]+(A[i+1]-A[i])*(s-i)};
const surf=(s,d)=>{if(ST.seed===-1)return 0;const k=at(K,s),a=abs(d),o=d*(k>0?1:-1),l=at(lad,s)*(d>0?1:-1);
  return at(base,s)-at(hole,s)+at(bump,s)*(1-ss(5,8.5,a))
    -.022*min(a,HW)+clamp(o,-4.4,4.4)/4.4*min(.24,abs(k)*7)*(1-ss(4.6,8,a)) // lomo del camino y peralte
    -(ST.mx?.08:.26)*exp(-(((a-4.95)/.42)**2))+(ST.mx?berma(s,d):0)                                          // cuneta
    +at(d>0?bkR:bkL,s)*.55*ss(5,6.6,a)+(l>0?l*ss(5.2,7.5,a):l*ss(5.1,10.5,a))}; // corte y barranco
const chop=(s,d)=>s<0?0:at(chA,s)*(sin(s*2.17+d*.25)+.55*sin(s*1.37+d*.9))*(1-ss(3.5,4.7,abs(d)));
const near=(x,z,i0,r)=>{let b=1e9,j=0;const from=r?max(0,i0-r):0,to=r?min(N-1,i0+r):N-1;
  if(r)for(let i=from;i<=to;i++){const q=(x-X[i])**2+(z-Z[i])**2;if(q<b){b=q;j=i}}
  else{for(let i=0;i<N;i+=8){const q=(x-X[i])**2+(z-Z[i])**2;if(q<b){b=q;j=i}}return near(x,z,j,8)}
  const dx=x-X[j],dz=z-Z[j],sh=sin(H[j]),ch=cos(H[j]),d=-dx*ch+dz*sh;
  return{i:j,d:aCam(d,j),s:j+(dx*sh+dz*ch)/max(.4,1+K[j]*d)}};
const terr=(x,z,n)=>{const a=(n.i===0||n.i===N-1)?max(abs(n.d),hypot(x-X[n.i],z-Z[n.i])*.8):abs(n.d),w=ss(9,42,a);
  return w?lerp(surf(n.s,n.d),nat(x,z)+max(0,a-50)*.16,w):surf(n.s,n.d)};
const ground=(x,z,i0)=>{const n=near(x,z,i0,14);n.y=terr(x,z,n);return n};
const ANG=s=>anc.length?anc[clamp(floor(s),0,anc.length-1)]:.8,aReal=(d,s)=>{const f=anc.length?at(anc,s):.8,a=abs(d);return a<=6?d*f:d-Math.sign(d)*6*(1-f)},aCam=(d,s)=>{const f=ANG(s),a=abs(d);return a<=6*f?d/f:d+Math.sign(d)*6*(1-f)}; // ancho del camino: metros de diseño y metros reales
const place=(s,d)=>{d=aReal(d,s);s=clamp(s,0,N-1.001);const h=at(H,s);return{x:at(X,s)-cos(h)*d,z:at(Z,s)+sin(h)*d,h}};
const Y=(x,z)=>terr(x,z,near(x,z));
