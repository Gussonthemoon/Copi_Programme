const L=require('./lib.js');
(async()=>{const T=await L();const {pg,ev}=T;
await pg.setInputFiles('#fileIn',__dirname+'/big5.step');
for(let i=0;i<300;i++){await pg.waitForTimeout(500);if(/STEP :/.test(await T.hint()))break;}
await pg.waitForTimeout(1000);console.log(JSON.stringify(await ev(()=>{const O=__t.objs;let t0=performance.now();for(const o of O)geomSum(o);const a=performance.now()-t0;t0=performance.now();for(const o of O)__t.sigBad;let n=0,tr=0;for(const o of O){if(o.trims)for(const t of o.trims)tr+=t.uv.length;n+=o.type==='surface'?o.cv.length*o.cv[0].length:o.cv.length;}t0=performance.now();__t.sigBad();const b=performance.now()-t0;return {geomSum:a,sigAll:b,cvs:n,trimPts:tr,objs:O.length};})));await T.b.close();})();
