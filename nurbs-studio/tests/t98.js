const L=require('./lib.js');
// EdgeSrf with 3 curves: an open U gets the straight 4th edge between its free ends; a closed triangle gets a degenerate 4th edge
(async()=>{const T=await L();const {pg,W,ev,type,ok,hint}=T;await T.fresh();
const mk=async Q=>{await type('Curve');for(const q of Q)await type(q);await pg.keyboard.press('Enter');await W(120);return ev(()=>__t.objs[__t.objs.length-1].id);};
const ids=[await mk(['-1,-1,0','0,-1.2,.2','1,-1,0']),await mk(['1,-1,0','1.2,0,.2','1,1,0']),await mk(['-1,1,0','-1.2,0,.2','-1,-1,0'])];
await ev(i=>__t.sel(i),ids);await type('EdgeSrf');await W(200);
let r=await ev(()=>{const o=__t.objs[__t.objs.length-1];if(o.type!=='surface')return null;const P=[[0,0],[1,0],[0,1],[1,1]].map(([u,v])=>__t.srfPt(o,u,v));return {P,n:__t.objs.length,hist:o.hist&&o.hist.op};});
console.log(JSON.stringify(r),await hint());
const has=(P,q)=>P.some(p=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])<1e-6);
ok(r&&has(r.P,[-1,1,0])&&has(r.P,[1,1,0])&&has(r.P,[-1,-1,0])&&has(r.P,[1,-1,0]),'open U: surface on the 3 curves, 4th edge between the free ends');
ok(r.hist==='edge3','history kept (it follows its 3 curves)');
await T.fresh();
const t=[await mk(['0,0,0','1,-.1,.1','2,0,0']),await mk(['2,0,0','1.1,1.1,.1','0,2,0']),await mk(['0,2,0','-.1,1,.1','0,0,0'])];
await ev(i=>__t.sel(i),t);await type('EdgeSrf');await W(300);
r=await ev(()=>{const o=__t.objs[__t.objs.length-1];if(o.type!=='surface')return null;let bad=0;for(let i=0;i<=10;i++)for(let j=0;j<=10;j++){const q=__t.srfPt(o,i/10,j/10);if(q.some(x=>!isFinite(x)))bad++;}return {bad,c:__t.srfPt(o,.5,.5)}});
console.log(JSON.stringify(r),await hint());
ok(r&&r.bad===0&&r.c[0]>0&&r.c[1]>0&&r.c[0]+r.c[1]<2,'closed triangle: a valid surface inside the triangle (one degenerate edge)');
await type('SetDisplayMode');await W(100);await pg.keyboard.press('Escape');
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
