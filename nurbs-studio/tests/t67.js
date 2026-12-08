const L=require('./lib.js');
(async()=>{const T=await L();const {pg,W,ev,ok,hint,prompt,clk,type,objs,fresh}=T;
const mkP=async(a,b)=>{await type('Plane');await type(a.join(','));await type(b.join(','));const o=await objs();return o[o.length-1].id;};
const cont=()=>ev(()=>__t.cont());
await fresh();
const A=await mkP([-2,-1,0],[0,1,0]);const B=await mkP([0.1,-1,0],[2,1,0]);
// make the reference curved: rebuild 6x6 cubic and bend its rows near the shared edge (u end)
await ev(id=>{const o=__t.objs.find(o=>o.id===id);__t.sel([id]);},A);await type('Rebuild');await pg.fill('#o_rbU','6');await pg.fill('#o_rbV','6');await pg.click('#oapply');await W(150);
await ev(id=>{const o=__t.objs.find(o=>o.id===id);const n=o.cv.length;o.cv.forEach((r,i)=>r.forEach(q=>{const t=i/(n-1);q[2]=0.6*t*t*t+0.2*t*t;}));__t.sel([]);},A);
// derivatives across the shared edge (follower B edge ef, reference A edge er), homogeneous rows
const D=()=>ev(([a,b])=>{const A=__t.objs.find(o=>o.id===a),B=__t.objs.find(o=>o.id===b);const l=B.links&&B.links[0];if(!l)return null;
  const H=q=>[q[0]*q[3],q[1]*q[3],q[2]*q[3],q[3]];const out=[];
  for(const k of [1,3]){const rf=edgeRows(B,l.ef),rr=edgeRows(A,l.er),kk=l.rev?rr.na-1-k:k;
    const df=[0,1,2,3].map(m=>edgeDeriv(rf,[0,1,2,3].slice(0,m+1).map(r=>H(rf.get(r,k))),m)),dr=[0,1,2,3].map(m=>edgeDeriv(rr,[0,1,2,3].slice(0,m+1).map(r=>H(rr.get(r,kk))),m));
    const len=v=>Math.hypot(v[0],v[1],v[2]),lam=len(df[1])/len(dr[1]);
    const err=m=>len(df[m].map((x,i)=>x-((-lam)**m)*dr[m][i]))/Math.max(1e-9,len(df[m]));
    out.push({lam,e0:len(df[0].map((x,i)=>x-dr[0][i])),e1:err(1),e2:err(2),e3:err(3),d3:len(dr[3])});}
  return out;},[A,B]);
await type('SelNone');await type('Raccorder');await clk('top',[0.15,0.3,0]);await clk('top',[-0.05,0.3,0.5]);
ok(await ev(()=>document.querySelector('#opts').classList.contains('show')&&!!document.querySelector('#o_linkT')),'window opens with continuity + roundness');
await pg.screenshot({path:__dirname+'/out/RC1.png'});
console.log(await prompt());
// live preview: G3
await pg.selectOption('#o_linkG','G3');await W(200);
let d=await D();console.log('G3 preview',JSON.stringify(d));
ok(d&&d.every(r=>r.e0<1e-6&&r.e1<1e-6&&r.e2<1e-5&&r.e3<1e-4&&r.d3>1e-3),'G3: derivatives 0..3 match across the edge');
const lam1=d[0].lam;
// roundness slider: tension x2
await ev(()=>{const el=document.querySelector('#o_linkT');el.value='2';el.dispatchEvent(new Event('input'));});await W(200);
d=await D();console.log('rondeur 2',JSON.stringify(d.map(r=>r.lam)),await ev(()=>document.querySelector('#ov_linkT').textContent));
ok(Math.abs(d[0].lam/lam1-2)<1e-6&&d.every(r=>r.e3<1e-4),'roundness x2 doubles the cross tension, G3 kept');
await pg.screenshot({path:__dirname+'/out/RC2.png'});
// back and forth: no pile-up
await ev(()=>{const el=document.querySelector('#o_linkT');for(const v of ['2.5','0.5','2']){el.value=v;el.dispatchEvent(new Event('input'));}});await W(150);
d=await D();ok(Math.abs(d[0].lam/lam1-2)<1e-6,'slider back and forth does not pile up');
// Valider
const h0=await ev(()=>__t.hi);await pg.click('#oapply');await W(200);
ok(!(await T.busy())&&!(await ev(()=>document.querySelector('#opts').classList.contains('show'))),'Valider ends the command and closes the window');
ok(await ev(()=>__t.hi)===h0+1,'one undo step');console.log(await hint());
let links=await ev(id=>__t.objs.find(o=>o.id===id).links,B);ok(links&&links[0].g===3,'G3 link stored '+JSON.stringify(links));
// live enforcement after moving the reference: still G3, tension kept (not compounded)
await ev(id=>{const o=__t.objs.find(o=>o.id===id);o.cv[o.cv.length-2].forEach(q=>q[2]+=0.1);__t.sel([id]);},A);await type('Move');await type('0,0,0');await type('0,0,0.05');await W(200);
d=await D();console.log('after edit',JSON.stringify(d));ok(d.every(r=>r.e0<1e-6&&r.e3<1e-4),'still G3 after the reference changes');
const lamA=d[0].lam;await ev(id=>__t.sel([id]),A);await type('Move');await type('0,0,0');await type('0,0,0.05');await W(200);
d=await D();ok(Math.abs(d[0].lam-lamA)<1e-6,'tension stable across re-enforcement');
c=await cont();ok(c[0]&&c[0].lvl===2,'continuity display: green '+JSON.stringify(c));
// Escape cancels: the follower is put back
const before=await ev(id=>JSON.stringify(__t.objs.find(o=>o.id===id).cv),B);
await type('SelNone');await type('Raccorder');await clk('top',[0.15,0.3,0.15]);console.log('DBG1',await prompt(),await hint(),JSON.stringify(await ev(()=>__t.sigBad().map(x=>x[0]))),JSON.stringify(await ev(()=>__t.objs.map(o=>[o.id,o.cv.length,o.cv[0].length,o.cv[0][0].map(v=>+v.toFixed(2)),o.cv[o.cv.length-1][0].map(v=>+v.toFixed(2))]))));await clk('top',[-0.5,0.3,0.6]);console.log('DBG2',await prompt(),await hint());await pg.selectOption('#o_linkG','G1');await W(150);
const mid=await ev(id=>JSON.stringify(__t.objs.find(o=>o.id===id).cv),B);
await pg.keyboard.press('Escape');await W(200);
const after=await ev(id=>JSON.stringify(__t.objs.find(o=>o.id===id).cv),B);
links=await ev(id=>__t.objs.find(o=>o.id===id).links,B);
const md=(x,y)=>{const a=JSON.parse(x).flat(2),b=JSON.parse(y).flat(2);return a.length!==b.length?1:Math.max(...a.map((v,i)=>Math.abs(v-b[i])));};console.log('ESCDBG',md(mid,before),md(after,before));ok(md(mid,before)>1e-3&&md(after,before)<1e-9&&links[0].g===3&&!(await ev(()=>document.querySelector('#opts').classList.contains('show'))),'Escape cancels the preview and closes the window: '+await hint());
// typed option (scripts): G1 typed then done
await type('SelNone');await type('Raccorder');await clk('top',[0.15,0.3,0.15]);await clk('top',[-0.05,0.3,0.6]);await type('G1');await W(150);
links=await ev(id=>__t.objs.find(o=>o.id===id).links,B);ok(links[0].g===1&&!(await T.busy()),'typed G1 still works '+await hint());
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
