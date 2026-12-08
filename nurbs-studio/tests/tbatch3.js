const L=require('./lib.js');
(async()=>{const T=await L();const {pg,ev}=T;
await pg.setInputFiles('#fileIn',__dirname+'/big5.step');
for(let i=0;i<300;i++){await pg.waitForTimeout(500);if(/STEP :/.test(await T.hint()))break;}
const id=await ev(()=>__t.objs.find(o=>o.type==='surface').id);await ev(i=>__t.sel([i]),id);await pg.waitForTimeout(3000);
await pg.screenshot({path:__dirname+'/out/BA.png'});
console.log('batched parts',await ev(()=>__t.batch.parts.length),'objs in batch',await ev(()=>__t.batch.of.size));
await ev(()=>{clearTimeout(__t.batch.timer);clearBatch();});await pg.waitForTimeout(600);await pg.screenshot({path:__dirname+'/out/BB.png'});
// edit: move one batched object -> it leaves the batch
const id2=await ev(()=>__t.objs.filter(o=>o.type==='surface')[5].id);await ev(()=>rebuildBatch());await ev(i=>{__t.sel([i]);},id2);await T.type('Move');await T.type('0,0,0');await T.type('0,0,0.5');await pg.waitForTimeout(1500);
console.log('after move: in batch?',await ev(i=>__t.batch.of.has(i),id2));
console.log('ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
