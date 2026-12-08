const L=require('./lib.js');
(async()=>{const T=await L();const {pg,W,ev,type,ok,objs,clk}=T;await T.fresh();
const mk=async(pts)=>{await type('Curve');for(const q of pts)await type(q);await pg.keyboard.press('Enter');await W(100);const o=await objs();return o[o.length-1].id;};
const A=await mk(['-2,0,0','-1,1,0','1,-1,0','2,0,0']);const B=await mk(['-2.5,0,0','2.5,0.0001,0']);
console.log(JSON.stringify(await objs()));
await type('SelNone');await type('Split');console.log('1',await T.prompt());
await clk('top',[-1.2,0.55,0]);console.log('2',await T.prompt(),await ev(()=>__t.selObjs?__t.selObjs:0));await pg.keyboard.press('Enter');await W(100);console.log('3',await T.prompt());
await clk('top',[2.3,0,0]);console.log('4',await T.hint());await pg.keyboard.press('Enter');await W(400);console.log('5',await T.hint());
await T.b.close();})();
