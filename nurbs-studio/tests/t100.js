const L=require('./lib.js');
// LigneDeForce: a new curve shaped on a surface edge between two crossings; ends fixed on the crossings, G0..G4 with what
// carries on beyond the crossing, control points dragged in the view; the surfaces do not move
(async()=>{const T=await L();const {pg,W,ev,type,ok,P,hint}=T;await T.fresh();
await type('Plane');await type('0,0,0');await type('1,1,0');await type('Plane');await type('1,0,0');await type('2,1,0');
await type('Curve');for(const q of ['1,1,0','1,1.4,.2','1.3,2,.7'])await type(q);await pg.keyboard.press('Enter');await W(150);await type('SelNone');
const before=await ev(()=>JSON.stringify(__t.objs.filter(o=>o.type==='surface').map(o=>o.cv)));const n0=await T.n();
await type('LigneDeForce');let [x,y]=await P('top',[1,.45,0]);await pg.mouse.move(x,y);await W(60);await pg.mouse.click(x,y);await W(300);
const menu=await ev(()=>!!document.querySelector('.selmenu'));if(menu){await pg.click('.selmenu button:nth-of-type(1)');await W(300);}
const st=await ev(()=>({dis:[...document.querySelectorAll('#opts input[type=radio]')].filter(x=>x.disabled).map(x=>x.name),info:document.querySelector('#lfInfo')?.innerText,lab:__t.hdlLabels()}));console.log(st);
ok(st.dis.length===4&&new Set(st.dis).size===1&&/prolonge/.test(st.info)&&/rien ne la prolonge/.test(st.info),'one end carried on by the curve (G0..G4), the other one G0 only');
ok(st.lab.join()==='1,2','ends labelled 1 and 2 in the view');
const free=st.dis[0]==='g0'?1:0;
await pg.click(`#opts input[name=g${free}][value="2"]`);await W(200);
const joint=()=>ev(e=>{const c=__t.objs.find(o=>o.name==='Ligne de force')||null;return c;},0);
// drag an inner point in Top
const pts=await ev(()=>__t.hdlPts());const mid=Math.floor(pts.length/2);[x,y]=await P('top',pts[mid]);
await pg.mouse.move(x,y);await pg.mouse.down();await pg.mouse.move(x+35,y-10,{steps:6});await pg.mouse.up();await W(200);
const pts2=await ev(()=>__t.hdlPts());
ok(Math.hypot(...pts2[mid].map((v,i)=>v-pts[mid][i]))>1e-3,'an inner control point dragged');
ok(Math.hypot(...pts2[0].map((v,i)=>v-pts[0][i]))<1e-9&&Math.hypot(...pts2[pts.length-1].map((v,i)=>v-pts[pts.length-1][i]))<1e-9,'the ends stay on the crossings');
await pg.click('#dok');await W(300);
const r=await ev(f=>{const c=__t.objs[__t.objs.length-1],B=__t.objs.find(o=>o.name!=='Ligne de force'&&o.type==='curve');
  const e=f,dc=__t.crvDn(c,e,2).map((v,k)=>e&&k%2?v.map(z=>-z):v),dB=__t.crvDn(B,0,2);
  const cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],L=v=>Math.hypot(...v),k=d=>{const c=cr(d[1],d[2]),l=L(d[1]);return c.map(z=>z/l**3)};
  const ang=Math.acos(Math.min(1,Math.abs(dc[1].reduce((s,v,i)=>s+v*dB[1][i],0))/L(dc[1])/L(dB[1])))*180/Math.PI,kc=k(dc),kB=k(dB);
  return {name:c.name,gap:L(dc[0].map((v,i)=>v-dB[0][i])),ang,dk:L(kc.map((v,i)=>v+kB[i]))/Math.max(1e-9,L(kB)),dk2:L(kc.map((v,i)=>v-kB[i]))/Math.max(1e-9,L(kB))};},free);
console.log(r,await hint());
ok(r.name==='Ligne de force'&&r.gap<1e-9&&r.ang<1e-4&&Math.min(r.dk,r.dk2)<1e-6,'accepted: the new curve continues the curve beyond the crossing in G2 (same tangent and curvature)');
ok(await T.n()===n0+1&&await ev(()=>JSON.stringify(__t.objs.filter(o=>o.type==='surface').map(o=>o.cv)))===before,'one new curve; the surfaces did not move');
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
