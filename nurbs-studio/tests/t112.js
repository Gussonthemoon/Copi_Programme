const L=require('./lib.js'),fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
// The Wasm core (Rust) makes bit for bit the meshes of the JavaScript: grid, normals, curvature, trimmed cuts, isocurves;
// on the page and in the workers (each with its own instance); a degree too high for it falls back to the JavaScript
(async()=>{const T=await L();const {W,ev,ok}=T;
const scene=path.join(__dirname,'out','batch_scene.json');if(!fs.existsSync(scene))fs.writeFileSync(scene,execFileSync('node',[path.join(__dirname,'perf','gen30.js'),'1.5'],{maxBuffer:1<<28}));
for(let i=0;i<40&&!await ev(()=>!!__t.ev('WASM'));i++)await W(100);
ok(await ev(()=>!!__t.ev('WASM')),'the Wasm core is running');
await ev(async t=>{await __t.P.loadSceneText('s.json',t,'open');},fs.readFileSync(scene,'utf8'));await W(1500);
// add surfaces of degree 1, 5 and 17 (the last above what the core takes), rational, and a plain patch
await ev(()=>{const mk=(p,n,w)=>{const kn=[];for(let i=0;i<=p;i++)kn.push(0);for(let i=1;i<n-p;i++)kn.push(i/(n-p));for(let i=0;i<=p;i++)kn.push(1);
  const cv=[];for(let i=0;i<n;i++){const r=[];for(let j=0;j<n;j++)r.push([i*.3,j*.3,Math.sin(i*1.3)*Math.cos(j*.7)*.4,w?1+.5*((i+j)%3):1]);cv.push(r);}
  return {id:__t.ev('nextId++'),type:'surface',pu:p,pv:p,ku:kn,kv:kn.slice(),cv,layer:1,vis:true};};
  for(const [p,n,w] of [[1,4,0],[3,6,1],[5,8,1],[17,19,0]])__t.objs.push(mk(p,n,w));});
const r=await ev(()=>{const S=__t.objs.filter(o=>o.type==='surface'),U=__t.ev('WASM_USE'),te=__t.ev('tessEntry');let bad=[],n=0;
  const eq=(x,y)=>x.length===y.length&&Array.prototype.every.call(x,(v,i)=>Object.is(v,y[i]));
  for(const wantK of [false,'gauss','mean'])for(const o of S){U.on=true;const a=te(o,wantK);U.on=false;const b=te(o,wantK);U.on=true;n++;
    for(const k of ['pos','nor','kv','uv','idx'])if(!eq(a.t[k],b.t[k]))bad.push(o.id+':'+k);if(!eq(a.iso,b.iso))bad.push(o.id+':iso');if(!eq(a.E,b.E))bad.push(o.id+':E');}
  return {n,bad:bad.slice(0,8),trimmed:S.filter(o=>o.trims&&o.trims.length).length};});
console.log(JSON.stringify(r));ok(r.n>600&&r.trimmed>10,'many surfaces compared, trimmed ones among them');ok(r.bad.length===0,'Wasm = JavaScript, bit for bit');
// in the workers (each its own Wasm instance) against the page's JavaScript
const w=await ev(async()=>{const S=__t.objs.filter(o=>o.type==='surface'),U=__t.ev('WASM_USE');__t.P.tcache.clear();__t.P.tcacheC.clear();
  await __t.ev('pretess')(S,false,null,()=>0);const got=S.map(o=>__t.P.tcache.get(o.id));U.on=false;const te=__t.ev('tessEntry');let bad=0;
  const eq=(x,y)=>x.length===y.length&&Array.prototype.every.call(x,(v,i)=>Object.is(v,y[i]));
  S.forEach((o,i)=>{const b=te(o,false),a=got[i];if(!a||!eq(a.t.pos,b.t.pos)||!eq(a.t.nor,b.t.nor)||!eq(a.t.idx,b.t.idx)||!eq(a.iso,b.iso))bad++;});U.on=true;
  return {n:S.length,bad,workers:(__t.ev('wk').pool||[]).length};});
const cores=await ev(()=>Promise.all((__t.ev('wk').pool||[]).map(()=>__t.ev('wkRun')('core',null))));console.log('worker cores',cores);ok(cores.length>0&&cores.every(x=>x),'every worker runs its Wasm instance');
console.log(JSON.stringify(w));ok(w.workers>0&&w.bad===0,'the workers\' Wasm meshes = the page\'s JavaScript');
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
