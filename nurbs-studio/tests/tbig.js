const L=require('./lib.js');
(async()=>{const T=await L();const {pg,ev}=T;
for(const s of process.argv.slice(2)){
 await ev(()=>{location.reload()});await pg.waitForTimeout(1500);
 const t0=Date.now();
 await pg.setInputFiles('#fileIn',__dirname+'/big'+s+'.step');
 let h='';for(let i=0;i<600;i++){await pg.waitForTimeout(500);h=await T.hint();if(/STEP :|impossible|Aucune/.test(h))break;}
 const dt=(Date.now()-t0)/1000;
 const m=await ev(()=>({n:__t.objs.length,heap:performance.memory?Math.round(performance.memory.usedJSHeapSize/1e6):-1}));
 const cdp=await pg.context().newCDPSession(pg);const met=(await cdp.send('Performance.enable'),await cdp.send('Performance.getMetrics')).metrics.filter(x=>/JSHeapUsedSize|JSHeapTotalSize/.test(x.name));
 console.log(s+'MB',dt+'s',JSON.stringify(m),met.map(x=>x.name+'='+Math.round(x.value/1e6)+'MB').join(' '),'|',h.slice(0,160));
}
console.log('ERRS',T.errs.slice(0,3));await T.b.close();})();
