// analiza el código unido: qué declaración de nivel superior usa o escribe a cuál otra
const fs=require('fs'),acorn=require('acorn'),esc=require('eslint-scope');
const orden=['track','circuito','world','auto','coche','choque','parabrisas','moto_modelo','moto','cine','fx','audio','escuela','game'];
const code=fs.readFileSync('/tmp/r.js','utf8');
const ast=acorn.parse(code,{ecmaVersion:2022,ranges:true,locations:true});
let cuerpo=ast.body; console.log('sentencias raiz',cuerpo.length,cuerpo.map(b=>b.type).slice(0,5).join());
const blk=cuerpo.find(b=>b.type==='BlockStatement'); if(blk)cuerpo=blk.body; console.log('en bloque',cuerpo.length);
const origen={};for(const f of fs.readdirSync('src').filter(f=>f.endsWith('.js'))){origen[f]=fs.readFileSync('src/'+f,'utf8')}
const archivo=s=>{const t=code.slice(s.start,Math.min(s.end,s.start+90));for(const f in origen)if(origen[f].includes(t))return f;return '?'};
const sm=esc.analyze(ast,{ecmaVersion:2022,sourceType:'script'});
const top=sm.scopes.find(s=>s.block===(blk||ast)&&(blk?s.type==='block':true));
const st=cuerpo.map((s,i)=>({i,s,f:archivo(s),d:[]}));
const donde=p=>{let a=0,b=st.length-1;while(a<b){const m=(a+b+1)>>1;if(st[m].s.start<=p)a=m;else b=m-1}return a};
const vars={};for(const v of top.variables){if(!v.defs.length)continue;const o=donde(v.defs[0].name.range[0]);st[o].d.push(v.name);vars[v.name]={o,uso:new Set,esc:new Set};for(const r of v.references){const q=donde(r.identifier.range[0]);if(q!==o){vars[v.name].uso.add(q);}if(r.isWrite()&&!r.init){vars[v.name].esc.add(q)}}}
module.exports={st,vars,code};
if(require.main===module){const pf={};for(const x of st)pf[x.f]=(pf[x.f]||0)+1;console.log(pf);
 const cruz=Object.entries(vars).filter(([n,v])=>[...v.esc].some(q=>st[q].f!==st[v.o].f));console.log('escritas desde otro archivo',cruz.map(([n,v])=>n+'('+st[v.o].f+'<-'+[...new Set([...v.esc].map(q=>st[q].f))].join('+')+')').join(' '));
 // SCC entre sentencias
 const adj=st.map(()=>new Set);for(const n in vars)for(const q of vars[n].uso)adj[q].add(vars[n].o);
 let idx=0,S=[],ix=[],lo=[],on=[],C=[];const go=v=>{ix[v]=lo[v]=idx++;S.push(v);on[v]=1;for(const w of adj[v]){if(ix[w]==null){go(w);lo[v]=Math.min(lo[v],lo[w])}else if(on[w])lo[v]=Math.min(lo[v],ix[w])}if(lo[v]===ix[v]){const c=[];let w;do{w=S.pop();on[w]=0;c.push(w)}while(w!==v);C.push(c)}};for(const x of st)if(ix[x.i]==null)go(x.i);
 for(const c of C.filter(c=>c.length>1))console.log('CICLO',c.length,c.map(i=>st[i].f+':'+(st[i].d[0]||'#'+i)).join(' '))}
