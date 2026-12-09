const L=require('./lib.js');
// Surface creation and solids: SrfPt, PlanarSrf, Plane3Pt, PlaneVertical, PlaneThroughPt, CutPlane, Sweep2, RailRevolve, ExtrudeCrv*, Ribbon, Patch, SrfPtGrid, Drape, Box, Cone, TruncatedCone, Paraboloid, Tube, Torus, Pipe
(async()=>{const T=await L();const {pg,W,ev,type,ok}=T;await T.fresh();
const sel=async p=>{const [x,y]=await ev(p=>{const r=__t.panes[p].el.getBoundingClientRect();return [r.left+r.width/2,r.bottom-15]},p);await pg.mouse.click(x,y);await W(50);};
await sel('top');
// every point sampled on the new surfaces (index >= from)
const S=from=>ev(f=>__t.objs.slice(f).filter(o=>!__t.isCrv(o)).map(o=>{const a=o.ku[o.pu],b=o.ku[o.ku.length-1-o.pu],c=o.kv[o.pv],d=o.kv[o.kv.length-1-o.pv],P=[];for(let i=0;i<=12;i++)for(let j=0;j<=12;j++)P.push(__t.srfPt(o,a+(b-a)*i/12,c+(d-c)*j/12));return {id:o.id,name:o.name,group:o.group,trims:(o.trims||[]).map(t=>t.keep||'out'),P}}),from);
const all=L=>L.flatMap(s=>s.P), bb=P=>[0,1,2].map(k=>[Math.min(...P.map(q=>q[k])),Math.max(...P.map(q=>q[k]))]);
const near=(a,b,e=1e-6)=>Math.abs(a-b)<e, clear=async()=>{await ev(()=>{__t.objs.splice(0);__t.sel([])});};
let n0, L1;
await type('SrfPt');await type('0,0,0');await type('2,0,0');await type('2,1,1');await type('0,1,0');await W(100);L1=await S(0);
let B=bb(all(L1));ok(L1.length===1&&near(B[0][1],2)&&near(B[2][1],1),'SrfPt 4 points '+JSON.stringify(B));await clear();
await type('Circle');await type('0,0,0');await type('1');await type('Circle');await type('0.2,0,0');await type('0.3');await type('SelAll');await type('PlanarSrf');await W(200);L1=await S(0);
console.log(await T.hint(),JSON.stringify(L1.map(s=>s.trims)));ok(L1.length===1&&L1[0].trims.join()==='in,out'&&all(L1).every(q=>near(q[2],0)),'PlanarSrf: disc with a hole');await clear();
await type('Plane3Pt');await type('0,0,0');await type('2,0,0');await type('1,1,0');await W(100);L1=await S(0);B=bb(all(L1));ok(L1.length===1&&near(B[0][0],0)&&near(B[0][1],2)&&near(B[1][1],1),'Plane3Pt '+JSON.stringify(B));await clear();
await type('PlaneVertical');await type('0,0,0');await type('1,0,0');await type('2');await W(100);L1=await S(0);B=bb(all(L1));ok(near(B[1][0],0)&&near(B[1][1],0)&&near(Math.abs(B[2][1]-B[2][0]),2),'PlaneVertical '+JSON.stringify(B));await clear();
await type('Circle');await type('0,0,0.5');await type('1');await type('SelAll');await type('PlaneThroughPt');await W(100);L1=await S(0);ok(L1.length===1&&all(L1).every(q=>near(q[2],.5)),'PlaneThroughPt: plane z=0.5');await clear();
await type('Sphere');await type('0,0,0');await type('1');await type('SelNone');await type('CutPlane');await type('-2,0,0');await type('2,0,0');await W(100);L1=await S(1);B=bb(all(L1));ok(L1.length===1&&all(L1).every(q=>near(q[1],0))&&B[2][0]<-1&&B[2][1]>1,'CutPlane through the sphere '+JSON.stringify(B));await clear();
// Sweep2: two parallel rails, an arch profile
await type('Line');await type('0,0,0');await type('0,4,0');await type('Line');await type('2,0,0');await type('2,4,0');await type('InterpCrv');await type('0,0,0');await type('1,0,1');await type('2,0,0');await pg.keyboard.press('Enter');await W(100);
await ev(()=>__t.sel([]));await type('Sweep2');await type('0,1,0');await type('2,1,0');await ev(()=>__t.sel([__t.objs[2].id]));await pg.keyboard.press('Enter');await W(300);console.log(await T.hint());L1=await S(3);
const mid2=await ev(()=>{const o=__t.objs[3];return o?__t.srfPt(o,.5,.5):null});console.log(JSON.stringify(mid2));ok(L1.length===1&&mid2&&near(mid2[0],1,1e-3)&&near(mid2[2],1,2e-2),'Sweep2: arch along the rails');await clear();
// RailRevolve: vertical segment around Z, rail = circle r=1 → cylinder
await type('Line');await type('1,0,0');await type('1,0,1');await type('Circle');await type('0,0,0');await type('1');await type('RailRevolve');await type('1,0,0.5');await type('0,1,0');await type('0,0,0');await type('0,0,1');await W(300);console.log(await T.hint());L1=await S(2);
ok(L1.length===1&&all(L1).every(q=>near(Math.hypot(q[0],q[1]),1,2e-3)),'RailRevolve: cylinder r=1');await clear();
await type('Circle');await type('0,0,0');await type('1');await type('SelAll');await type('ExtrudeCrvToPoint');await type('0,0,2');await W(100);L1=await S(1);ok(L1.length===1&&all(L1).every(q=>near(Math.hypot(q[0],q[1]),1-q[2]/2,1e-6)),'ExtrudeCrvToPoint: cone');await clear();
await type('Circle');await type('0,0,0');await type('0.5');await type('Line');await type('0,0,0');await type('3,0,1');await ev(()=>__t.sel([__t.objs[0].id]));await type('ExtrudeCrvAlongCrv');await type('0.1,0,0.033333');await W(100);L1=await S(2);B=bb(all(L1));ok(L1.length===1&&near(B[0][1],3.5)&&near(B[2][1],1),'ExtrudeCrvAlongCrv '+JSON.stringify(B));await clear();
await type('Circle');await type('0,0,0');await type('1');await type('SelAll');await type('ExtrudeCrvTapered');await type('1');await type('10');await W(200);L1=await S(1);const rt=1-Math.tan(10*Math.PI/180),top=all(L1).filter(q=>near(q[2],1));
console.log(await T.hint(),top.length,JSON.stringify(top.slice(0,2)));ok(L1.length===1&&top.length>5&&top.every(q=>near(Math.hypot(q[0],q[1]),rt,1e-3)),'ExtrudeCrvTapered: top r='+rt.toFixed(4));await clear();
await type('Line');await type('0,0,0');await type('2,0,0');await type('SelAll');await type('Ribbon');await type('0.5');await type('1,1,0');await W(100);L1=await S(1);B=bb(all(L1));ok(L1.length===1&&near(B[1][0],0)&&near(B[1][1],.5),'Ribbon width 0.5 '+JSON.stringify(B));await clear();
await type('Circle');await type('0,0,0');await type('1');await type('InterpCrv');await type('-1,0,0');await type('0,0,0.4');await type('1,0,0');await pg.keyboard.press('Enter');await type('SelAll');await type('Patch');await type('10');await W(800);console.log(await T.hint());L1=await S(2);
const cz=await ev(()=>{const o=__t.objs[2];return __t.srfClosest(o,[0,0,.4]).d});ok(L1.length===1&&L1[0].trims.join()==='in'&&cz<.03,'Patch over a circle and an arch (gap '+cz.toFixed(4)+')');await clear();
await type('SrfPtGrid');await type('2');await type('2');await type('0,0,0');await type('0,1,0');await type('1,0,0');await type('1,1,1');await W(100);L1=await S(0);B=bb(all(L1));ok(L1.length===1&&near(B[2][1],1),'SrfPtGrid 2x2');await clear();
await type('Sphere');await type('0,0,0');await type('1');await type('SelNone');await W(300);await type('Drape');await type('-1.5,-1.5,0');await type('1.5,1.5,0');await W(800);console.log(await T.hint());L1=await S(1);B=bb(all(L1));
const top0=await ev(()=>__t.srfPt(__t.objs[1],.5,.5));ok(L1.length===1&&near(top0[2],1,.06)&&B[2][0]<.2,'Drape over the sphere '+JSON.stringify(top0));await clear();
// Solids
await type('Box');await type('0,0,0');await type('1,2,0');await type('3');await W(100);L1=await S(0);B=bb(all(L1));ok(L1.length===6&&new Set(L1.map(s=>s.group)).size===1&&near(B[0][1],1)&&near(B[1][1],2)&&near(B[2][1],3),'Box 1x2x3 (6 grouped faces)');await clear();
await type('Cone');await type('0,0,0');await type('1');await type('2');await W(100);L1=await S(0);ok(L1.length===2&&all([L1[0]]).every(q=>near(Math.hypot(q[0],q[1]),1-q[2]/2,1e-9)),'Cone r=1 h=2');await clear();
await type('TruncatedCone');await type('0,0,0');await type('1');await type('2');await type('0.5');await W(100);L1=await S(0);ok(L1.length===3&&all([L1[0]]).every(q=>near(Math.hypot(q[0],q[1]),1-q[2]/4,1e-9)),'TruncatedCone 1 → 0.5');await clear();
await type('Paraboloid');await type('0,0,0');await type('1');await type('2');await W(100);L1=await S(0);ok(L1.length===2&&all([L1[0]]).every(q=>near(q[2],2*(q[0]*q[0]+q[1]*q[1]),1e-9)),'Paraboloid z=2r²');await clear();
await type('Tube');await type('0,0,0');await type('1');await type('2');await type('0.8');await W(100);L1=await S(0);ok(L1.length===4&&all(L1).every(q=>{const r=Math.hypot(q[0],q[1]);return r>.8-1e-9&&r<1+1e-9}),'Tube 0.8–1');await clear();
await type('Torus');await type('0,0,0');await type('1');await type('0.25');await W(100);L1=await S(0);ok(L1.length===1&&all(L1).every(q=>near((Math.hypot(q[0],q[1])-1)**2+q[2]**2,.0625,1e-9)),'Torus R=1 r=0.25');await clear();
await type('Line');await type('0,0,0');await type('3,0,0');await type('SelAll');await type('Pipe');await type('0.2');await W(200);L1=await S(1);console.log(await T.hint());ok(L1.length===3&&all(L1).every(q=>Math.hypot(q[1],q[2])<.2+1e-6)&&all([L1[0]]).every(q=>near(Math.hypot(q[1],q[2]),.2,1e-6)),'Pipe r=0.2 with flat caps');await clear();
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
