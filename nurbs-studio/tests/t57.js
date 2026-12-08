const L=require('./lib.js');
(async()=>{const T=await L();const {pg,W,ev,type,ok,objs,clk}=T;await T.fresh();
const mk=async(pts)=>{await type('Curve');for(const q of pts)await type(q);await pg.keyboard.press('Enter');await W(100);const o=await objs();return o[o.length-1].id;};
const A=await mk(['-2,0,0','-1,1,0','1,-1,0','2,0,0']);          // S curve crossing y=0 three times
const B=await mk(['-2.5,0.1,0','2.5,-0.1,0']);                   // nearly the x axis (degree... 2 pts)
await type('SelNone');await type('Split');
const qa=await ev(id=>__t.crvAt(__t.objs.find(o=>o.id===id),0.15).slice(0,3),A);await clk('top',qa);await pg.keyboard.press('Enter');await W(100);   // pick A
await clk('top',[2.3,0,0]);await pg.keyboard.press('Enter');await W(400);       // cutter B
console.log(await T.hint());
let o=await objs();console.log(o.map(x=>x.name).join(' | '));
ok(o.filter(x=>/Courbe.* \d$/.test(x.name)).length===4,'S curve in 4 pieces');
// pieces join back exactly
const g=await ev(()=>{const C=__t.objs.filter(o=>/ \d$/.test(o.name));let m=0;for(let i=0;i+1<C.length;i++){const a=__t.crvAt(C[i],1),b=__t.crvAt(C[i+1],0);m=Math.max(m,Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]));}return m;});
ok(g<1e-9,'pieces meet exactly: '+g);
// 3D curves not touching but crossing in Top: apparent intersection
await T.fresh();const C1=await mk(['-1,0,0','1,0,0']);const C2=await ev(()=>0);
await type('Curve');await type('0,-1,0.5');await type('0,1,0.5');await pg.keyboard.press('Enter');await W(100);
await ev(id=>__t.sel([id]),C1);await type('Split');await clk('top',[0,0.8,0.5]);await pg.keyboard.press('Enter');await W(300);
o=await objs();ok(o.length===3,'apparent crossing in Top splits: '+o.map(x=>x.name).join(' | ')+' '+await T.hint());
// circle cut by a line: 2 pieces
await T.fresh();await type('Circle');await type('0,0,0');await type('1');await W(100);const Ci=(await objs())[0].id;
await mk(['-2,0,0','2,0,0']);await ev(id=>__t.sel([id]),Ci);await type('Split');await clk('top',[1.7,0,0]);await pg.keyboard.press('Enter');await W(300);
o=await objs();ok(o.filter(x=>/Cercle|Circle|Courbe/.test(x.name)).length===3&&o.length===3,'circle in 2 pieces: '+o.map(x=>x.name).join(' | '));
// surface split still works (preselected surface + curve)
await T.fresh();await type('Plane');await type('-1,-1,0');await type('1,1,0');const P=(await objs())[0].id;const K=await mk(['0,-2,0','0,2,0']);
await ev(ids=>__t.sel(ids),[P,K]);await type('Split');await W(300);o=await objs();ok(o.length===3,'surface split: '+await T.hint());
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
