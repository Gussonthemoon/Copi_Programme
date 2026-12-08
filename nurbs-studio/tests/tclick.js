const L=require('./lib.js');
(async()=>{const T=await L();const {pg,ev}=T;
await pg.setInputFiles('#fileIn',__dirname+'/big10.step');
for(let i=0;i<300;i++){await pg.waitForTimeout(500);if(/STEP :/.test(await T.hint()))break;}
await pg.keyboard.press('Escape');await pg.waitForTimeout(4000);
console.log('sel before',await ev(()=>__t.selObjs.length));await ev(()=>__t.sel([]));await pg.waitForTimeout(1500);const id=await ev(()=>__t.objs.find(o=>o.type==='surface').id);const q=await T.mid(id);const [x,y]=await T.P('top',q);
const cdp=await pg.context().newCDPSession(pg);await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:200});await cdp.send('Profiler.start');
const t=await ev(([x,y])=>new Promise(r=>{const t0=performance.now();const el=document.elementFromPoint(x,y);const o={clientX:x,clientY:y,bubbles:true,button:0,pointerId:1,isPrimary:true};
 el.dispatchEvent(new PointerEvent('pointerdown',o));el.dispatchEvent(new PointerEvent('pointerup',o));el.dispatchEvent(new MouseEvent('click',o));r(performance.now()-t0);}),[x,y]);
const {profile}=await cdp.send('Profiler.stop');const byId=new Map(profile.nodes.map(n=>[n.id,n]));const par=new Map();profile.nodes.forEach(n=>(n.children||[]).forEach(c=>par.set(c,n.id)));const tot=new Map();profile.samples.forEach((id,i)=>{const d=profile.timeDeltas[i]||0;const seen=new Set();for(let q=id;q;q=par.get(q)){const m=byId.get(q);const kk=m.callFrame.functionName+':'+m.callFrame.lineNumber;if(!seen.has(kk)){seen.add(kk);tot.set(kk,(tot.get(kk)||0)+d);}}});const self=new Map();profile.samples.forEach((id,i)=>{let under=false,chain=[];for(let q=id;q;q=par.get(q)){const m=byId.get(q);chain.push(m.callFrame.functionName+':'+m.callFrame.lineNumber);if(m.callFrame.functionName==='refresh')under=true;}if(under){const k=chain.slice(0,3).join(' < ');self.set(k,(self.get(k)||0)+(profile.timeDeltas[i]||0));}});[...self].sort((a,b)=>b[1]-a[1]).slice(0,8).forEach(([k,v])=>console.log('   R',Math.round(v/1000),k));[...tot].sort((a,b)=>b[1]-a[1]).slice(1,14).forEach(([k,v])=>console.log('  ',Math.round(v/1000),k));
console.log('click handling ms',Math.round(t),'sel',JSON.stringify(await ev(()=>__t.selObjs.length)));
const t2=await ev(([x,y])=>{const t0=performance.now();const el=document.elementFromPoint(x,y);for(let i=0;i<10;i++)el.dispatchEvent(new PointerEvent('pointermove',{clientX:x+i,clientY:y,bubbles:true,pointerId:1}));return (performance.now()-t0)/10;},[x,y]);
console.log('hover move ms',t2.toFixed(1));await T.b.close();})();
