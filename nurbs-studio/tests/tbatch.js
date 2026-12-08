const L=require('./lib.js');
(async()=>{const T=await L();const {pg,ev,ok}=T;
await pg.setInputFiles('#fileIn',__dirname+'/big5.step');
for(let i=0;i<300;i++){await pg.waitForTimeout(500);if(/STEP :/.test(await T.hint()))break;}
await ev(()=>__t.sel([]));await pg.waitForTimeout(1500);
const calls=async()=>{await ev(()=>{__t.renderer.info.autoReset=false;__t.renderer.info.reset();window.__f0=__t.renderer.info.render.frame;});await pg.mouse.move(700,400);await pg.waitForTimeout(400);return ev(()=>{const r=__t.renderer.info.render;return Math.round(r.calls/Math.max(1,r.frame-__f0));});};
console.log('calls/render batched',await calls(),'parts',await ev(()=>__t.scene.getObjectByProperty('type','Group')&&0));
await pg.screenshot({path:__dirname+'/out/B1.png'});
// unbatched reference: force by selecting then comparing? use pixel diff vs a run with BATCH off
await ev(()=>{window.__noBatch=true;});
// select one object: it leaves the batch and shows in selection colour
const id=await ev(()=>__t.objs.find(o=>o.type==='surface').id);await ev(i=>__t.sel([i]),id);await pg.waitForTimeout(800);
await pg.screenshot({path:__dirname+'/out/B2.png'});
console.log('calls after select+rebuild',await calls());
// click picking still works on a batched object
console.log('ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
