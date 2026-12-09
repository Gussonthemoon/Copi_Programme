const L=require('./lib.js');
// Trim / Split with a circle: the new edge follows the circle (no "potato" refit)
(async()=>{const T=await L();const {pg,W,ev,type,ok,objs,clk}=T;
const meshXY=id=>ev(id=>{const g=__t.disp.get(id);const P=[];g.traverse(x=>{if(x.isMesh&&x.geometry.index){const a=x.geometry.attributes.position.array,I=x.geometry.index.array;for(let t=0;t<I.length;t+=3){const c=[0,1,2].map(d=>(a[3*I[t]+d]+a[3*I[t+1]+d]+a[3*I[t+2]+d])/3);P.push(c);for(let e=0;e<3;e++)P.push([a[3*I[t+e]],a[3*I[t+e]+1],a[3*I[t+e]+2],1]);}}});return P;},id);
const run=async(cmd)=>{await T.fresh();
  await type('Plane');await type('-1,-1,0');await type('1,1,0');const S=(await objs()).pop().id;
  await ev(id=>{const o=__t.objs.find(o=>o.id===id);o.cv.forEach(r=>r.forEach(q=>q[2]=0.3*q[0]*q[0]+0.1*q[1]));__t.sel([]);},S);
  await ev(()=>{const r=__t.panes.top.el.getBoundingClientRect();const e=new PointerEvent('pointerdown',{clientX:r.right-20,clientY:r.bottom-20,bubbles:true,button:0});});{const [x,y]=await ev(()=>{const r=__t.panes.top.el.getBoundingClientRect();return [r.right-20,r.bottom-20]});await pg.mouse.click(x,y);await W(50);}console.log('active',await ev(()=>__t.active));await type('Circle');await type('0.8,0,1.5');await type('0.5');await W(100);const C=(await objs()).pop().id;
  if(cmd==='Trim'){await ev(id=>__t.sel([id]),C);await type('Trim');console.log(await T.prompt());await clk('persp',[0.8,0,0.3*0.64]);await W(300);console.log(await T.hint());await pg.keyboard.press('Escape');await W(300);}
  else{{const [x,y]=await ev(()=>{const r=__t.panes.persp.el.getBoundingClientRect();return [r.right-20,r.bottom-20]});await pg.mouse.click(x,y);await W(50);}await ev(ids=>__t.sel(ids),[S,C]);await type('Split');await W(300);}
  console.log(cmd,await T.hint());
  const ids=(await objs()).filter(o=>!o.crv).map(o=>o.id);let bad=0,near=0;
  for(const id of ids){const P=await meshXY(id);let ins=0,out=0;
    for(const q of P){const r=Math.hypot(q[0]-0.8,q[1]);if(q[3]){if(Math.abs(r-0.5)<2e-3)near++;continue;}if(r<0.5-3e-3)ins++;if(r>0.5+3e-3)out++;}
    console.log(' surface',id,'in',ins,'out',out);bad+=Math.min(ins,out);}  // each piece entirely on one side of the circle
  ok(bad===0&&near>10&&ids.length===(cmd==='Trim'?1:2),`${cmd}: mesh follows the circle (${bad} points on the wrong side, ${near} on the circle, ${ids.length} surface(s))`);
  await pg.screenshot({path:__dirname+'/out/TC_'+cmd+'.png'});};
await run('Trim');await run('Split');
// a circle biting a corner (five sides left): the surface is rebuilt on the kept part, control points only there
for(const [cx,cy,r] of [[0.7,-0.8,0.9],[0.9,-0.9,0.7]]){await T.fresh();
  await type('Plane');await type('-1,-1,0');await type('1,1,0');const S=(await objs()).pop().id;
  await ev(id=>{const o=__t.objs.find(o=>o.id===id);o.cv.forEach(r=>r.forEach(q=>q[2]=0.3*q[0]*q[0]+0.1*q[1]));__t.sel([]);},S);
  {const [x,y]=await ev(()=>{const r=__t.panes.persp.el.getBoundingClientRect();return [r.right-20,r.bottom-20]});await pg.mouse.click(x,y);}
  await type('Circle');await type(`${cx},${cy},1.5`);await type(String(r));await W(100);const C=(await objs()).pop().id;
  await ev(id=>__t.sel([id]),C);await type('Trim');await clk('persp',[cx,cy,0.3*cx*cx+0.1*cy]);await W(300);const h=await T.hint();await pg.keyboard.press('Escape');
  const st=await ev(([id,cx,cy,r])=>{const o=__t.objs.find(o=>o.id===id);let bad=0,edge=0;const nu=o.cv.length,nv=o.cv[0].length;const [u0,u1,v0,v1]=[o.ku[o.pu],o.ku[nu],o.kv[o.pv],o.kv[nv]];
    for(let i=0;i<=40;i++)for(let j=0;j<=40;j++){const q=__t.srfPt(o,u0+(u1-u0)*i/40,v0+(v1-v0)*j/40),d=Math.hypot(q[0]-cx,q[1]-cy);if(d<r-3e-4)bad++;if(Math.abs(d-r)<3e-4)edge++;}
    return {n:[nu,nv],trims:(o.trims||[]).length,bad,edge};},[S,cx,cy,r]);
  console.log(h,JSON.stringify(st));
  ok(st.trims===0&&st.bad===0&&st.edge>5&&st.n[0]<=11&&st.n[1]<=11,`corner bite (${cx},${cy},${r}): rebuilt without trim on the kept part, ${st.n.join(' x ')} points`);}

console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
