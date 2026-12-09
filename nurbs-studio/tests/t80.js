const L=require('./lib.js');
// Curve tools: ChamferCrv, Extend, Offset, Convert, CrvSeam, Smooth, FitCrv, ChangeDegree, Fair, SetPt, CloseCrv, MakePeriodic, InsertControlPoint, InsertKink, RemoveControlPoint, RemoveKnot, TweenCurves
(async()=>{const T=await L();const {pg,W,ev,type,ok}=T;await T.fresh();
const sel=async p=>{const [x,y]=await ev(p=>{const r=__t.panes[p].el.getBoundingClientRect();return [r.left+r.width/2,r.bottom-15]},p);await pg.mouse.click(x,y);await W(50);};
await sel('top');
const geo=()=>ev(()=>__t.objs.filter(o=>o.type==='curve'&&!o.dim).map(o=>({id:o.id,p:o.p,n:o.cv.length,a:__t.crvAt(o,0).slice(0,3),b:__t.crvAt(o,1).slice(0,3)})));
const near=(a,b,e=1e-6)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])<e;
const clear=async()=>{await ev(()=>{__t.objs.splice(0)});await type('SelNone');};
const all=id=>ev(id=>{const o=__t.objs.find(o=>o.id===id);return [...Array(201)].map((_,i)=>__t.crvAt(o,i/200).slice(0,3))},id);
// Chamfer 0.2 x 0.3 on an L
await type('Line');await type('0,0,0');await type('2,0,0');await type('Line');await type('0,0,0');await type('0,2,0');
await type('ChamferCrv');await type('0.2');await type('0.3');await type('1.5,0,0');await type('0,1.5,0');await W(150);let g=await geo();console.log(await T.hint(),JSON.stringify(g));
const P=await ev(id=>__t.objs.find(o=>o.id===id).cv.map(q=>q.slice(0,3)),g[0].id);ok(g.length===1&&P.some(q=>near(q,[.2,0,0],1e-3))&&P.some(q=>near(q,[0,.3,0],1e-3))&&!P.some(q=>near(q,[0,0,0],.05)),'ChamferCrv 0.2 x 0.3, joined');
await clear();
// Extend: smooth by a length, then to a boundary in line mode
await type('Curve');await type('0,0,0');await type('1,0.5,0');await type('2,0,0');await pg.keyboard.press('Enter');await W(100);
let c=(await geo())[0];const len0=await ev(id=>{const o=__t.objs.find(o=>o.id===id);let l=0,q=__t.crvAt(o,0);for(let i=1;i<=2000;i++){const r=__t.crvAt(o,i/2000);l+=Math.hypot(r[0]-q[0],r[1]-q[1],r[2]-q[2]);q=r}return l},c.id);
await type('Extend');await pg.keyboard.press('Enter');await W(80);await type('0.5');await type('2,0,0');await pg.keyboard.press('Enter');await W(150);
const len1=await ev(id=>{const o=__t.objs.find(o=>o.id===id);let l=0,q=__t.crvAt(o,0);for(let i=1;i<=2000;i++){const r=__t.crvAt(o,i/2000);l+=Math.hypot(r[0]-q[0],r[1]-q[1],r[2]-q[2]);q=r}return l},c.id);
console.log(await T.hint(),len0,len1);ok(Math.abs(len1-len0-.5)<2e-3,'Extend smooth by 0.5');
const smooth=await ev(id=>{const o=__t.objs.find(o=>o.id===id),P=[...Array(2001)].map((_,i)=>__t.crvAt(o,i/2000)),a=[];for(let i=1;i<P.length;i++)a.push(Math.atan2(P[i][1]-P[i-1][1],P[i][0]-P[i-1][0]));let m=0;for(let i=1;i<a.length;i++)m=Math.max(m,Math.abs(a[i]-a[i-1]));return m},c.id);ok(smooth<2e-3,'extension has no kink: '+smooth);
await type('Undo');await W(100);await type('Line');await type('3,-2,0');await type('3,2,0');
await type('Extend');await type('Type');await W(50);await type('3,1,0');await type('2,0,0');await pg.keyboard.press('Enter');await W(150);g=await geo();const ce=g.find(x=>x.id===c.id);console.log(await T.hint(),JSON.stringify(ce));
ok([ce.a,ce.b].some(e=>near(e,[3,-.5,0],1e-3)),'Extend in line to the boundary x=3');
await clear();
// Offset of a polyline (mitred) and of a circle
await type('Polyline');await type('0,0,0');await type('1,0,0');await type('1,1,0');await pg.keyboard.press('Enter');await W(100);
await type('Offset');await type('0.1');await type('0.5,0.5,0');await W(150);g=await geo();console.log(JSON.stringify(g[1]));
const pts=await ev(id=>__t.objs.find(o=>o.id===id).cv.map(q=>q.slice(0,3)),g[1].id);ok(near(pts[0],[0,.1,0])&&near(pts[1],[.9,.1,0])&&near(pts[2],[.9,1,0]),'Offset polyline inside, mitred');
await clear();await type('Circle');await type('0,0,0');await type('1');await W(100);
await type('Offset');await type('Nombre');await type('2');await type('0.2');await type('0,0,0');await W(200);g=await geo();
const rr=await ev(ids=>ids.map(id=>{const o=__t.objs.find(o=>o.id===id);let a=9,b=0;for(let i=0;i<=400;i++){const q=__t.crvAt(o,i/400),r=Math.hypot(q[0],q[1]);a=Math.min(a,r);b=Math.max(b,r)}return [a,b]}),g.map(x=>x.id));console.log(JSON.stringify(rr));
ok(g.length===3&&Math.abs(rr[1][0]-.8)<1e-4&&Math.abs(rr[1][1]-.8)<1e-4&&Math.abs(rr[2][0]-.6)<1e-4,'Offset circle twice inward: r 0.8, 0.6');
// Convert, MakePeriodic, CrvSeam on the circle
await ev(id=>__t.sel([id]),g[0].id);await type('Convert');await type('0.001');await W(100);let cc=(await geo()).find(x=>x.id===g[0].id);ok(cc.p===1&&cc.n>10,'Convert: polyline '+cc.n);
await type('Undo');await W(80);await ev(id=>__t.sel([id]),g[0].id);await type('MakePeriodic');await W(150);
const per=await ev(id=>{const o=__t.objs.find(o=>o.id===id),d=t=>{const h=1e-4,a=__t.crvAt(o,t),b=__t.crvAt(o,t+h);return [(b[0]-a[0])/h,(b[1]-a[1])/h]},d0=d(0),d1=d(1-1e-4);let e=0;for(let i=0;i<=200;i++){const q=__t.crvAt(o,i/200);e=Math.max(e,Math.abs(Math.hypot(q[0],q[1])-1))}
  return {e,k:o.k.length,ang:Math.abs(Math.atan2(d0[1],d0[0])-Math.atan2(d1[1],d1[0])),closed:Math.hypot(...__t.crvAt(o,0).map((x,i)=>x-__t.crvAt(o,1)[i]))}},g[0].id);console.log(JSON.stringify(per));
ok(per.e<2e-3&&per.ang<1e-2&&per.closed<1e-9,'MakePeriodic: closed, smooth at the seam, round');
await type('CrvSeam');await type('0,1,0');await W(100);cc=(await geo()).find(x=>x.id===g[0].id);ok(near(cc.a,[0,1,0],1e-4)&&near(cc.b,[0,1,0],1e-4),'CrvSeam moves the start to (0,1)');
await clear();
// FitCrv, ChangeDegree, Fair, Smooth on a dense curve
await type('InterpCrv');for(let i=0;i<=12;i++)await pg.keyboard.type(`${i/4},${Math.sin(i/2)*.3},0\n`);await pg.keyboard.press('Enter');await W(150);c=(await geo())[0];console.log('interp',c.n);
const before=await all(c.id);await type('FitCrv');await type('0.002');await W(200);cc=(await geo())[0];
const dev=await ev(([id,P])=>{const o=__t.objs.find(o=>o.id===id);return Math.max(...P.map(q=>{const t=__t.crvClosest(o,q),r=__t.crvPt(o,t);return Math.hypot(q[0]-r[0],q[1]-r[1],q[2]-r[2])}))},[c.id,before]);console.log(await T.hint(),dev);ok(dev<=0.0021&&cc.n<c.n+20,'FitCrv within tolerance');
await type('ChangeDegree');await type('5');await W(150);cc=(await geo())[0];ok(cc.p===5,'ChangeDegree 5');
await type('Fair');await type('0.001');await W(200);const dev2=await ev(([id,P])=>{const o=__t.objs.find(o=>o.id===id);return Math.max(...P.map(q=>{const t=__t.crvClosest(o,q),r=__t.crvPt(o,t);return Math.hypot(q[0]-r[0],q[1]-r[1],q[2]-r[2])}))},[c.id,before]);ok(dev2<0.0035,'Fair stays near: '+dev2);
const nb=(await geo())[0].n;await type('RemoveKnot');await W(100);ok((await geo())[0].n===nb-1,'RemoveKnot: one point fewer');
await type('Smooth');await type('0.5');await W(100);ok(/Lissé/.test(await T.hint()),'Smooth');
// SetPt: all points to z=0.5
await type('SetPt');await type('Z');await type('0,0,0.5');await W(100);ok(await ev(id=>__t.objs.find(o=>o.id===id).cv.every(q=>Math.abs(q[2]-.5)<1e-12),c.id),'SetPt Z');
await clear();
// InsertControlPoint / InsertKink / RemoveControlPoint
await type('Curve');await type('0,0,0');await type('1,1,0');await type('2,0,0');await type('3,1,0');await pg.keyboard.press('Enter');await W(100);c=(await geo())[0];const shape=await all(c.id);
await type('InsertControlPoint');await type('1.5,0.5,0');await pg.keyboard.press('Enter');await W(100);cc=(await geo())[0];
const same=await ev(([id,P])=>{const o=__t.objs.find(o=>o.id===id);return Math.max(...P.map((q,i)=>{const r=__t.crvAt(o,i/200);return Math.hypot(q[0]-r[0],q[1]-r[1])}))},[c.id,shape]);ok(cc.n===c.n+1&&same<1e-9,'InsertControlPoint: +1 point, same shape');
await type('InsertKink');await type('2,0.2,0');await W(100);cc=(await geo())[0];ok(cc.n===c.n+1+3||cc.n>=c.n+3,'InsertKink adds points: '+cc.n);
await type('RemoveControlPoint');await W(80);ok((await geo())[0].n===cc.n-1,'RemoveControlPoint removes the selected one');
await clear();
// CloseCrv, TweenCurves
await type('Polyline');await type('0,0,0');await type('1,0,0');await type('1,1,0');await pg.keyboard.press('Enter');await W(100);await type('CloseCrv');await W(100);cc=(await geo())[0];ok(near(cc.a,cc.b),'CloseCrv closes');
await type('Line');await type('0,2,0');await type('2,2,0');await type('Line');await type('0,3,0');await type('2,4,0');await ev(()=>__t.sel(__t.objs.slice(-2).map(o=>o.id)));
await type('TweenCurves');await type('3');await W(100);g=await geo();ok(g.length===6&&near(g[3].a,[0,2.25,0])&&near(g[3].b,[2,2.5,0]),'TweenCurves 3');
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
