const L=require('./lib.js');
// Trim on curves: two crossing curves, both cutting each other; the clicked piece goes (real mouse, Top view)
(async()=>{const T=await L();const {pg,W,ev,type,ok,P}=T;await T.fresh();
await type('Line');await type('-2,0,0');await type('2,0,0');await W(80);await type('Line');await type('0,-2,0');await type('0,2,0');await W(80);await type('ZoomExtents');await W(300);
await type('SelAll');await W(80);await type('Trim');await W(120);
let [x,y]=await P('top',[0,1.2,0]);await pg.mouse.click(x,y);await W(200);
let r=await ev(()=>__t.objs.map(o=>[__t.crvAt(o,0),__t.crvAt(o,1)]));console.log(JSON.stringify(r));
ok(r.length===2&&r.some(([a,b])=>Math.hypot(a[0],a[1]+2)<1e-9&&Math.hypot(b[0],b[1])<1e-6),'the clicked half of the vertical curve is removed, it stops at the crossing');
[x,y]=await P('top',[-1.5,0,0]);await pg.mouse.click(x,y);await W(200);await pg.keyboard.press('Enter');await W(100);
r=await ev(()=>__t.objs.map(o=>[__t.crvAt(o,0),__t.crvAt(o,1)]));
ok(r.some(([a,b])=>Math.hypot(a[0],a[1])<1e-6&&Math.hypot(b[0]-2,b[1])<1e-9),'the horizontal curve too, cut by the other');
// a middle piece: two cutters, the curve splits in two
await T.fresh();await type('Line');await type('-2,0,0');await type('2,0,0');await type('Line');await type('-1,-1,0');await type('-1,1,0');await type('Line');await type('1,-1,0');await type('1,1,0');await W(80);await type('ZoomExtents');await W(300);
await type('SelAll');await type('Trim');await W(100);[x,y]=await P('top',[0,0,0]);await pg.mouse.click(x,y);await W(200);await pg.keyboard.press('Enter');await W(100);
ok(await ev(()=>__t.objs.length)===4,'removing a middle piece leaves two curves');
await type('Undo');await W(150);ok(await ev(()=>__t.objs.length)===3,'Ctrl+Z brings it back');
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
