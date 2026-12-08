const L=require('./lib.js');
(async()=>{const T=await L();const {pg,ev}=T;const s=process.argv[2];
 await ev(()=>{window.__gap=0;let last=performance.now();(function f(){const n=performance.now();window.__gap=Math.max(window.__gap,n-last);last=n;requestAnimationFrame(f);})();});
 const t0=Date.now();await pg.setInputFiles('#fileIn',__dirname+'/big'+s+'.step');
 let h='';for(let i=0;i<400;i++){await pg.waitForTimeout(500);h=await T.hint();if(/STEP :|impossible|Aucune/.test(h))break;}
 console.log(s+'MB',(Date.now()-t0)/1000+'s','max freeze ms',Math.round(await ev(()=>__gap)),await ev(()=>__t.objs.length),'|',h.slice(0,120));await T.b.close();})();
