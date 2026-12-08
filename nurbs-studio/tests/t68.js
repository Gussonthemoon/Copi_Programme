const L=require('./lib.js');
// Project: curves onto several surfaces, with live history
(async()=>{const T=await L();const {pg,W,ev,type,ok,objs,P}=T;await T.fresh();
const mkP=async(a,b)=>{await type('Plane');await type(a);await type(b);const o=await objs();return o[o.length-1].id;};
const A=await mkP('-2,-1,0','0,1,0'),B=await mkP('0,-1,0','2,1,0');
// bend both surfaces: z = 0.2 x^2 (refresh through a selection change)
await ev(ids=>{for(const id of ids){const o=__t.objs.find(o=>o.id===id);o.cv.forEach(r=>r.forEach(q=>q[2]=0.2*q[0]*q[0]));}__t.sel([]);},[A,B]);
await type('Curve');for(const q of ['-1.5,0,1','-0.5,0.6,1','0.5,-0.6,1','1.5,0,1'])await type(q);await pg.keyboard.press('Enter');await W(100);
const C=(await objs()).pop().id;
// on-surface check: every point of every projected curve at z = surface height under it
const onSrf=()=>ev(()=>{const out=__t.objs.filter(o=>o.proj&&!o.proj.idle);let m=0;
  // surface height under (x, y): Newton on (u, v) with finite differences
  const zAt=(s,x,y)=>{const a=s.ku[s.pu],b=s.ku[s.cv.length],c=s.kv[s.pv],d=s.kv[s.cv[0].length];let u=(a+b)/2,v=(c+d)/2;
    for(let it=0;it<40;it++){const S=__t.srfPt(s,u,v),h=1e-6,Su=__t.srfPt(s,u+h,v),Sv=__t.srfPt(s,u,v+h);
      const J=[[(Su[0]-S[0])/h,(Sv[0]-S[0])/h],[(Su[1]-S[1])/h,(Sv[1]-S[1])/h]],F=[S[0]-x,S[1]-y],det=J[0][0]*J[1][1]-J[0][1]*J[1][0];
      u-=(J[1][1]*F[0]-J[0][1]*F[1])/det;v-=(-J[1][0]*F[0]+J[0][0]*F[1])/det;u=Math.min(b,Math.max(a,u));v=Math.min(d,Math.max(c,v));}
    return __t.srfPt(s,u,v)[2];};
  for(const o of out){const s=__t.objs.find(x=>x.id===o.proj.srf);for(let i=0;i<=50;i++){const q=__t.crvAt(o,i/50);m=Math.max(m,Math.abs(q[2]-zAt(s,q[0],q[1])));}}
  return {n:out.length,dev:m,names:out.map(o=>o.name)};});
await ev(id=>__t.sel([id]),C);await ev(ids=>{__t.sel(ids)},[C,A,B]);
await type('Project');await W(100);
ok(await ev(()=>!!document.querySelector('#o_projDir')),'options window');
await pg.selectOption('#o_projDir','z');await pg.click('#oapply');await W(300);
let r=await onSrf();console.log(JSON.stringify(r),await T.hint());
ok(r.n===2&&r.dev<1e-4,'one projected curve per surface, on the surfaces (dev '+r.dev.toExponential(2)+')');
const ends=()=>ev(()=>__t.objs.filter(o=>o.proj&&!o.proj.idle).map(o=>[__t.crvAt(o,0),__t.crvAt(o,1)].map(q=>+q[0].toFixed(5))));
console.log('ends',JSON.stringify(await ends()));
const e=await ends();ok(e.some(x=>Math.abs(x[0]-0)<1e-4||Math.abs(x[1]-0)<1e-4),'pieces end at the shared edge x = 0');
// live: drag a control point of the curve in Top
await type('SelNone');await ev(id=>__t.sel([id]),C);await type('PointsOn');await type('SelNone');
const q=await ev(id=>__t.objs.find(o=>o.id===id).cv[1].slice(0,3),C);let [x,y]=await P('top',q);
const y0=await ev(()=>__t.objs.find(o=>o.proj&&o.proj.k===0).cv.map(q=>q[1]).reduce((a,b)=>a+b));
await pg.mouse.move(x,y);await pg.mouse.down();await pg.mouse.move(x,y-60,{steps:6});await W(100);
const ymid=await ev(()=>__t.objs.filter(o=>o.proj).map(o=>o.cv.map(q=>q[1]).reduce((a,b)=>a+b)));
await pg.mouse.up();await W(300);r=await onSrf();
console.log('drag',y0,JSON.stringify(ymid),JSON.stringify(r));
ok(ymid.some(v=>Math.abs(v-y0)>0.05),'projection follows live during the drag');
ok(r.n===2&&r.dev<1e-4,'still on the surfaces after the drag');
ok(await ev(()=>__t.hi)>0,'one undo step');
// surface edit: lift surface B, its projected curve follows
await type('PointsOff');
await ev(id=>{const o=__t.objs.find(o=>o.id===id);o.cv.forEach(r=>r.forEach(q=>q[2]+=0.3));__t.sel([]);},B);await W(100);
const zB=await ev(id=>{const o=__t.objs.find(o=>o.proj&&o.proj.srf===id);return __t.crvAt(o,0.5)[2]},B);
const xB=await ev(id=>{const o=__t.objs.find(o=>o.proj&&o.proj.srf===id);return __t.crvAt(o,0.5)[0]},B);
r=await onSrf();ok(r.dev<1e-4&&zB>0.3,'follows the surface: z '+zB.toFixed(4)+' dev '+r.dev.toExponential(2));
// move the curve off the surfaces: outputs wait hidden; back: they return
await ev(id=>__t.sel([id]),C);await type('Move');await type('0,0,0');await type('0,5,0');await W(300);
let st=await ev(()=>__t.objs.filter(o=>o.proj).map(o=>({idle:!!o.proj.idle,shown:__t.shown(o)})));console.log('off',JSON.stringify(st));
ok(st.length>=1&&st.every(s=>s.idle&&!s.shown),'off the surfaces: projected curves hidden, waiting');
await ev(id=>__t.sel([id]),C);await type('Move');await type('0,0,0');await type('0,-5,0');await W(300);
r=await onSrf();ok(r.n===2&&r.dev<1e-4,'back on the surfaces: projected again ('+r.n+')');
// undo / redo keep it consistent
await pg.keyboard.press('Control+z');await W(200);st=await ev(()=>__t.objs.filter(o=>o.proj).map(o=>!!o.proj.idle));ok(st.every(Boolean),'undo: back to the waiting state');
await pg.keyboard.press('Control+y');await W(200);r=await onSrf();ok(r.n===2,'redo');
// a copy of a projected curve is free
await ev(()=>__t.sel([__t.objs.find(o=>o.proj).id]));await type('Copy');await type('0,0,0');await type('0,0,1');await pg.keyboard.press('Enter');await W(200);
ok(await ev(()=>__t.objs.filter(o=>o.proj).length)===2,'copy has no history');
// direct edit ends the history of that curve
const pid=await ev(()=>__t.objs.find(o=>o.proj).id);await ev(id=>{const o=__t.objs.find(o=>o.id===id);o.cv[1][2]+=0.2;__t.sel([]);},pid);
await ev(id=>__t.sel([id]),C);await type('Move');await type('0,0,0');await type('0.1,0,0');await W(300);
ok(await ev(id=>!__t.objs.find(o=>o.id===id).proj,pid),'direct edit ends history: '+await T.hint());
ok(await ev(()=>__t.objs.filter(o=>o.proj).length)===1,'the other one still follows');
// no history option
await T.fresh();const S=await mkP('-1,-1,0','1,1,0');await type('Line');await type('-2,0,1');await type('2,0,1');await W(100);
await type('SelAll');await type('Project');await pg.selectOption('#o_projDir','z');await pg.selectOption('#o_projHist','off');await pg.click('#oapply');await W(200);
const pr=await ev(()=>__t.objs.filter(o=>__t.isCrv(o)&&/sur/.test(o.name)).map(o=>({h:!!o.proj,a:__t.crvAt(o,0),b:__t.crvAt(o,1)})));console.log(JSON.stringify(pr));
ok(pr.length===1&&!pr[0].h&&Math.abs(Math.abs(pr[0].a[0])-1)<1e-6&&Math.abs(pr[0].b[2])<1e-9,'line clipped exactly at the edges, no history');
// a surface missed at first: the projection appears when the curve comes over it
await T.fresh();const S1=await mkP('-1,-1,0','1,1,0'),S2=await mkP('3,-1,0','5,1,0');await type('Line');await type('-0.5,0,1');await type('0.5,0,1');await W(100);
const Ln=(await objs()).pop().id;await type('SelAll');await type('Project');await pg.selectOption('#o_projDir','z');await pg.selectOption('#o_projHist','on');await pg.click('#oapply');await W(200);console.log(await T.hint());
let vis=()=>ev(()=>__t.objs.filter(o=>o.proj).map(o=>[o.proj.srf,!!o.proj.idle]).sort((a,b)=>a[0]-b[0]));console.log(JSON.stringify(await vis()));
ok(JSON.stringify(await vis())===JSON.stringify([[S1,false],[S2,true]]),'a visible curve on the first surface, one waiting for the second');
await ev(id=>__t.sel([id]),Ln);await type('Move');await type('0,0,0');await type('4,0,0');await W(300);
ok(JSON.stringify(await vis())===JSON.stringify([[S1,true],[S2,false]]),'moved over the second surface: it appears there, the first waits');
await pg.selectOption('#o_projHist','on').catch(()=>{});
await pg.screenshot({path:__dirname+'/out/PJ1.png'});
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
