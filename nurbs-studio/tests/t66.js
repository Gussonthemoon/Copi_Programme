const L=require('./lib.js');
(async()=>{const T=await L();const {pg,W,ev,type,ok,objs,P}=T;await T.fresh();
const mk=async(pts)=>{await type('Curve');for(const q of pts)await type(q);await pg.keyboard.press('Enter');await W(100);const o=await objs();return o[o.length-1].id;};
await type('Plane');await type('0,0,0');await type('1,1,0');const S=(await objs())[0].id;
const C=await mk(['-1.2,0.3,0','-0.6,0.8,0','-0.2,1.5,0']);
await type('SelNone');await ev(id=>__t.sel([id]),C);await type('PointsOn');await type('SelNone');
// drag first CV of C with Alt toward the plane's left edge (x=0) near y=0.5
let [x,y]=await P('top',[-1.2,0.3,0]);let [tx,ty]=await P('top',[-0.02,0.5,0]);
await pg.mouse.move(x,y);await pg.mouse.down();await pg.mouse.move((x+tx)/2,(y+ty)/2,{steps:4});await pg.keyboard.down('Alt');await pg.mouse.move(tx,ty,{steps:4});await W(100);
await pg.screenshot({path:__dirname+'/out/AM1.png'});await pg.mouse.up();await pg.keyboard.up('Alt');await W(200);
const q=await ev(id=>__t.objs.find(o=>o.id===id).cv[0],C);console.log(JSON.stringify(q));
ok(Math.abs(q[0])<1e-4&&q[1]>0.3&&q[1]<0.7,'CV landed on the plane edge x=0');
// Alt onto a corner point
[x,y]=await P('top',q);[tx,ty]=await P('top',[0.97,1.02,0]);
await pg.mouse.move(x,y);await pg.mouse.down();await pg.keyboard.down('Alt');await pg.mouse.move(tx,ty,{steps:6});await W(100);await pg.mouse.up();await pg.keyboard.up('Alt');await W(200);
const q2=await ev(id=>__t.objs.find(o=>o.id===id).cv[0],C);ok(Math.hypot(q2[0]-1,q2[1]-1)<1e-9,'CV on the corner: '+JSON.stringify(q2));
// without Alt: free
[x,y]=await P('top',q2);[tx,ty]=await P('top',[0.5,1.3,0]);
await pg.mouse.move(x,y);await pg.mouse.down();await pg.mouse.move(tx,ty,{steps:6});await pg.mouse.up();await W(200);
const q3=await ev(id=>__t.objs.find(o=>o.id===id).cv[0],C);ok(Math.abs(q3[1]-1.3)<0.03,'free drag without Alt: '+JSON.stringify(q3));
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
