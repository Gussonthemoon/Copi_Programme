const L=require('./lib.js');const fs=require('fs');
(async()=>{const T=await L();const {pg,ev}=T;
for(const s of process.argv.slice(2)){const txt=fs.readFileSync('big'+s+'.step','utf8');
 const r=await pg.evaluate(t=>{const t0=performance.now();const E=parseStep(t);const t1=performance.now();const r=__t.fromSTEP(t,true);const t2=performance.now();
   return {ent:E.size,parse:Math.round(t1-t0),full:Math.round(t2-t1),objs:r.objs.length,heap:Math.round(performance.memory.usedJSHeapSize/1e6)};},txt);
 console.log(s+'MB',JSON.stringify(r));}
await T.b.close();})();
