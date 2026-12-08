const L=require('./lib.js');
(async()=>{const T=await L();const {pg,W,ev,type,ok}=T;await T.fresh();
await type('Capot');let h='';for(let i=0;i<400&&!/Capot terminé/.test(h);i++){await W(500);h=await T.hint();}
await type('Show');await W(200);
const before=await ev(()=>__t.cont());console.log(JSON.stringify(before));
const n=await ev(()=>__t.objs.filter(o=>o.hist).length);ok(n===2,'both hood panels have history: '+n);
// move one side section up a bit
const cid=await ev(()=>{const c=__t.objs.filter(o=>__t.isCrv(o));return c[c.length-3].id;});
await type('SelNone');await ev(id=>__t.sel([id]),cid);await type('Move');await type('0,0,0');await type('0,0,0.02');await W(400);
const after=await ev(()=>__t.cont());console.log(JSON.stringify(after),await T.hint());
ok(await ev(()=>__t.objs.filter(o=>o.hist).length)===2,'history still on after moving a section');
ok(after.some(r=>r.lvl===1&&r.b),'style line still G1');
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
