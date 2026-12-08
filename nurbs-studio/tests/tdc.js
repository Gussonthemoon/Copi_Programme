const L=require('./lib.js');
(async()=>{const T=await L();const {pg,ev}=T;
await pg.setInputFiles('#fileIn',__dirname+'/big5.step');
for(let i=0;i<300;i++){await pg.waitForTimeout(500);if(/STEP :/.test(await T.hint()))break;}
await ev(()=>__t.sel([]));await pg.waitForTimeout(1500);
console.log(JSON.stringify(await ev(()=>{const c={};__t.scene.traverseVisible(o=>{if(o.isMesh||o.isLine||o.isPoints){const k=o.type+(o.material&&o.material.type?':'+o.material.type:'')+':L'+o.layers.mask;c[k]=(c[k]||0)+1;}});
 __t.renderer.info.autoReset=false;__t.renderer.info.reset();return {c,objs:__t.objs.length,panes:Object.keys(__t.panes).length};})));
await pg.waitForTimeout(100);await ev(()=>__t.frame&&__t.frame());await pg.waitForTimeout(500);
console.log(JSON.stringify(await ev(()=>__t.renderer.info.render)));
await T.b.close();})();
