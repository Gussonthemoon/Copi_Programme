const L=require('./lib.js');
(async()=>{const T=await L();const {pg,ev}=T;
await pg.setInputFiles('#fileIn',__dirname+'/big5.step');
for(let i=0;i<300;i++){await pg.waitForTimeout(500);if(/STEP :/.test(await T.hint()))break;}
await ev(()=>__t.sel([]));await pg.waitForTimeout(1500);
console.log(JSON.stringify(await ev(()=>{const masks=Object.values(__t.panes).map(p=>p.cam.layers.mask);const c={};
 __t.scene.traverseVisible(o=>{if(!(o.isMesh||o.isLine||o.isPoints))return;const inP=masks.filter(m=>o.layers.mask&m).length;if(!inP)return;const k=o.type+':'+(o.material.type)+(o.userData.batch?':B':'');c[k]=(c[k]||0)+inP;});return {masks,c};})));
await T.b.close();})();
