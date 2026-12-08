const L=require('./lib.js');
(async()=>{const T=await L();const {pg,ev}=T;const s=process.argv[2]||'10';
await pg.setInputFiles('#fileIn',__dirname+'/big'+s+'.step');
for(let i=0;i<300;i++){await pg.waitForTimeout(500);if(/STEP :/.test(await T.hint()))break;}
await pg.waitForTimeout(3000);
const info=await ev(()=>{let n=0;__t.panes&&0;return {sel:__t.selObjs.length};});
const run=async(label,desel)=>{ if(desel){await ev(()=>__t.sel([]));await pg.waitForTimeout(2000);}
const cdp=await pg.context().newCDPSession(pg);await cdp.send('Profiler.enable');await cdp.send('Profiler.start');
await ev(()=>{window.__fr=0;(function f(){window.__fr++;requestAnimationFrame(f);})();});
const [x,y]=await ev(()=>{const b=__t.panes.persp?__t.panes.persp.el.getBoundingClientRect():document.querySelector('canvas').getBoundingClientRect();return [b.left+b.width/2,b.top+b.height/2];});
const t0=Date.now();await pg.mouse.move(x,y);await pg.mouse.down({button:'right'});for(let i=0;i<30;i++){await pg.mouse.move(x+i*5,y+i*2);}await pg.mouse.up({button:'right'});
for(let i=0;i<30;i++)await pg.mouse.move(x-100+i*7,y-50+i*3);
const dt=Date.now()-t0;const fr=await ev(()=>__fr);
const {profile}=await cdp.send('Profiler.stop');const byId=new Map(profile.nodes.map(n=>[n.id,n]));const par=new Map();profile.nodes.forEach(n=>(n.children||[]).forEach(c=>par.set(c,n.id)));
const tot=new Map();profile.samples.forEach((id,i)=>{const d=profile.timeDeltas[i]||0;const seen=new Set();for(let q=id;q;q=par.get(q)){const m=byId.get(q);const kk=m.callFrame.functionName+':'+m.callFrame.lineNumber;if(!seen.has(kk)){seen.add(kk);tot.set(kk,(tot.get(kk)||0)+d);}}});
console.log(label,'ms',dt,'frames',fr);[...tot].sort((a,b)=>b[1]-a[1]).slice(1,16).forEach(([k,v])=>console.log('  ',Math.round(v/1000),k));};
console.log(JSON.stringify(info),Object.keys(await ev(()=>Object.keys(__t.panes))));
await run('deselected',true);
await T.b.close();})();
