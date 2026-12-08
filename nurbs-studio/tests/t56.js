const L=require('./lib.js');
(async()=>{const T=await L();const {pg,W,ev,type,ok,objs,P}=T;await T.fresh();
await type('Curve');for(const q of ['-2,1,0','0,2,0','2,1,0'])await type(q);await pg.keyboard.press('Enter');await W(100);
const C=(await objs())[0].id;
const on=await ev(id=>__t.crvAt(__t.objs.find(o=>o.id===id),0.37).slice(0,3),C);
await type('Curve');
let [x,y]=await P('top',[on[0],on[1]-0.12,0]);   // ~ some px off the curve
await pg.keyboard.down('Alt');await pg.mouse.move(x,y);await pg.mouse.click(x,y);await pg.keyboard.up('Alt');await W(100);
[x,y]=await P('top',[0,-1,0]);await pg.mouse.click(x,y);await pg.keyboard.press('Enter');await W(150);
const o=await objs();const n=o[o.length-1].id;
const r=await ev(([n,c])=>{const N=__t.objs.find(o=>o.id===n),Cc=__t.objs.find(o=>o.id===c);const q=__t.crvAt(N,0);let d=1e9;for(let i=0;i<=2000;i++){const p=__t.crvAt(Cc,i/2000);d=Math.min(d,Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]));}return [q,d];},[n,C]);
console.log(JSON.stringify(r));ok(r[1]<2e-3,'Alt+click lands on the curve: gap '+r[1].toExponential(2));
// without Alt, same place is not on the curve
const on2=await ev(id=>__t.crvAt(__t.objs.find(o=>o.id===id),0.7).slice(0,3),C);await type('Curve');[x,y]=await P('top',[on2[0],on2[1]-0.12,0]);await pg.mouse.click(x,y);[x,y]=await P('top',[0,-1,0]);await pg.mouse.click(x,y);await pg.keyboard.press('Enter');await W(150);
const o2=await objs();const r2=await ev(([n,c])=>{const N=__t.objs.find(o=>o.id===n),Cc=__t.objs.find(o=>o.id===c);const q=__t.crvAt(N,0);let d=1e9;for(let i=0;i<=2000;i++){const p=__t.crvAt(Cc,i/2000);d=Math.min(d,Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]));}return d;},[o2[o2.length-1].id,C]);
ok(r2>0.02,'plain click stays free: '+r2.toFixed(3));
// screenshot of the hover marker
await type('Curve');[x,y]=await P('top',[on[0]+0.3,on[1]-0.1,0]);await pg.keyboard.down('Alt');await pg.mouse.move(x,y,{steps:3});await W(150);await pg.screenshot({path:__dirname+'/out/M1.png'});await pg.keyboard.up('Alt');
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
