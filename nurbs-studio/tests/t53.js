const L=require('./lib.js');
(async()=>{const T=await L();const {pg,W,ev,type,ok}=T;await T.fresh();
await type('Plane');await type('0,0,0');await type('1,1,0');await type('PointsOn');await type('SelPt');
ok(await ev(()=>__t.pointsOn?__t.pointsOn.size:-1)!==0,'points on');
await pg.keyboard.press('Escape');await W(150);
const n=await ev(()=>document.querySelector('#hint')?.textContent||'');console.log(n);
ok(/Points masqués/.test(await T.hint()),'Esc hides points');
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
