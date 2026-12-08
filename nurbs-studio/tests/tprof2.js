const L=require('./lib.js');
(async()=>{const T=await L();const {pg}=T;
const cdp=await pg.context().newCDPSession(pg);await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:1000});await cdp.send('Profiler.start');
await pg.setInputFiles('#fileIn',__dirname+'/big'+(process.argv[2]||5)+'.step');
for(let i=0;i<300;i++){await pg.waitForTimeout(500);if(/STEP :/.test(await T.hint()))break;}
const {profile}=await cdp.send('Profiler.stop');
const byId=new Map(profile.nodes.map(n=>[n.id,n]));const par=new Map();profile.nodes.forEach(n=>(n.children||[]).forEach(c=>par.set(c,n.id)));
const self=new Map(),tot=new Map();profile.samples.forEach((id,i)=>{const d=profile.timeDeltas[i]||0;const n=byId.get(id);const k=n.callFrame.functionName+':'+n.callFrame.lineNumber;self.set(k,(self.get(k)||0)+d);
 const seen=new Set();for(let x=id;x;x=par.get(x)){const m=byId.get(x);const kk=m.callFrame.functionName+':'+m.callFrame.lineNumber;if(!seen.has(kk)){seen.add(kk);tot.set(kk,(tot.get(kk)||0)+d);}}});
console.log('SELF');[...self].sort((a,b)=>b[1]-a[1]).slice(0,8).forEach(([k,v])=>console.log(Math.round(v/1000),k));
console.log('TOTAL');[...tot].sort((a,b)=>b[1]-a[1]).slice(0,60).forEach(([k,v])=>console.log(Math.round(v/1000),k));
await T.b.close();})();
