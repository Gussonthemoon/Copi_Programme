const L=require('./lib.js');
(async()=>{const T=await L();const {pg,W,ev,type,ok,objs,clk}=T;await T.fresh();
const mk=async(pts)=>{await type('Curve');for(const q of pts)await type(q);await pg.keyboard.press('Enter');await W(100);const o=await objs();return o[o.length-1].id;};
await mk(['-1,-1,0','0,-1,0.4','1,-1,0']);await mk(['-1,0,0.2','0,0,0.6','1,0,0.2']);await mk(['-1,1,0','0,1,0.4','1,1,0']);
await type('SelAll');await type('Loft');await pg.click('#oapply');await W(200);
let o=await objs();const S=o.find(x=>!x.crv).id;
console.log(await ev(()=>typeof keptSpan));
const K=await mk(['-0.3,-1.6,0','0.2,0,0','-0.1,1.6,0']);

await ev(ids=>__t.sel(ids),[S,K]);await type('Split');await W(500);await T.b.close();})();
