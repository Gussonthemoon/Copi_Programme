const L=require('./lib.js');
(async()=>{const T=await L();const {pg,W,ev,type,ok,objs}=T;await T.fresh();
// an old-style trimmed surface (as saved by the previous version): plane with a trim removing x > 0.2
await type('Plane');await type('-1,-1,0');await type('1,1,0');const Q=(await objs())[0].id;
await ev(id=>{const s=__t.objs.find(o=>o.id===id);s.trims=[{uv:[[0.6,-0.2],[1.2,-0.2],[1.2,1.2],[0.6,1.2]]}];},Q);
await type('SelNone');await ev(id=>__t.sel([id]),Q);
const g0=await ev(()=>__t.gz?null:0);
await type('PointsOn');await W(200);console.log(await T.hint());
const r=await ev(id=>{const s=__t.objs.find(o=>o.id===id);const xs=s.cv.flat().map(q=>q[0]);return [(s.trims||[]).length,Math.min(...xs),Math.max(...xs)]},Q);
ok(r[0]===0&&Math.abs(r[2]-0.2)<1e-3,'old trimmed plane brought onto kept part at PointsOn: '+JSON.stringify(r));
await pg.keyboard.press('Escape');await W(100);await ev(id=>__t.sel([id]),Q);await W(200);
await pg.screenshot({path:__dirname+'/out/G1.png'});
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
