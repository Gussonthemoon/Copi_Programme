const L=require('./lib.js');const fs=require('fs');
(async()=>{const T=await L();const {pg}=T;const s=process.argv[2];const txt=fs.readFileSync('big'+s+'.step','utf8');
 const r=await pg.evaluate(t=>{const r=__t.fromSTEP(t,true);const o=__t.objs;o.push(...r.objs);const t0=performance.now();__t.sel([]);const t1=performance.now();const snap=JSON.stringify({objs:__t.objs});const t2=performance.now();
   return {objs:r.objs.length,refresh:Math.round(t1-t0),snapshot:Math.round(t2-t1),snapMB:+(snap.length/1e6).toFixed(1),heap:Math.round(performance.memory.usedJSHeapSize/1e6)};},txt);
 console.log(s+'MB',JSON.stringify(r));await T.b.close();})();
