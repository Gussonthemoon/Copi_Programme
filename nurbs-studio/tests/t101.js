const L=require('./lib.js');
// EdgeOfControl: a row of surface control points placed where you click (an exact row added when none is close), dragged as
// one edge (Alt: one point), its hardness (weight) set live; click elsewhere for another row; cancel restores; one undo step.
// The CV panel "Dureté" slider sets the weight of the selected points without moving them.
(async()=>{const T=await L();const {pg,W,ev,type,ok,P,hint}=T;await T.fresh();
await type('Plane');await type('0,0,0');await type('4,1,0');await type('SelNone');
const S=()=>ev(()=>{const o=__t.objs.find(o=>o.type==='surface');return {nu:o.cv.length,nv:o.cv[0].length,cv:JSON.stringify(o.cv),ku:o.ku,kv:o.kv};});const s0=await S();
await type('EdgeOfControl');let [x,y]=await P('top',[1.9,.5,0]);await pg.mouse.click(x,y);await W(300);
const s1=await S();console.log('ku',s1.ku,s1.kv);ok(s1.ku.concat(s1.kv).some(k=>Math.abs(k-1.9/4)<2e-3),'the new knot is at the click');const pts=await ev(()=>__t.hdlPts());console.log(await ev(()=>document.querySelector('#eocRow')?.innerText),s1.nu,s1.nv,pts.map(q=>q.map(v=>+v.toFixed(3))));
ok(s1.nu*s1.nv===s0.nu*s0.nv+(s1.nu===s0.nu?s0.nu:s0.nv)&&pts.every(q=>Math.abs(q[0]-1.9)<0.35),'a new row of points at the click (x = 1.9), knot inserted there');
const shape=await ev(()=>{const o=__t.objs.find(o=>o.type==='surface');return [0.1,0.33,0.77].map(t=>__t.srfPt(o,t,0.5).map(v=>+v.toFixed(9)))});console.log(shape);
// drag the row in Top: the whole row follows
[x,y]=await P('top',pts[0]);const mid=pts[Math.floor(pts.length/2)];[x,y]=await P('top',mid);
await pg.mouse.move(x,y);await pg.mouse.down();await pg.mouse.move(x+40,y,{steps:6});await pg.mouse.up();await W(200);
const pts2=await ev(()=>__t.hdlPts()),dx=pts2.map((q,i)=>q[0]-pts[i][0]);console.log(dx);
ok(dx.every(d=>d>0.05&&Math.abs(d-dx[0])<1e-9),'the whole row dragged together');
await ev(()=>{const r=document.querySelector('#eocW');r.value=Math.log10(3);r.dispatchEvent(new Event('input'));});await W(100);
const w=await ev(()=>__t.objs.find(o=>o.type==='surface').cv.flat().map(q=>q[3]));
ok(w.filter(v=>Math.abs(v-3)<0.05).length===pts.length&&w.filter(v=>v===1).length===w.length-pts.length,'hardness ×3 on that row only');
// click elsewhere: another row
[x,y]=await P('top',[3.3,.5,0]);await pg.mouse.click(x,y);await W(200);const pts3=await ev(()=>__t.hdlPts());console.log('pts3',pts3,await ev(()=>document.querySelector('#eocRow')?.innerText));
ok(pts3.every(q=>Math.abs(q[0]-3.3)<0.4),'clicking elsewhere on the surface places the next row there');
await pg.click('#dno');await W(300);const s2=await S();ok(s2.cv===s0.cv&&JSON.stringify(s2.ku)===JSON.stringify(s0.ku),'cancel puts the surface back');
await type('EdgeOfControl');[x,y]=await P('top',[2,.5,0]);await pg.mouse.click(x,y);await W(300);
await ev(()=>{const r=document.querySelector('#eocW');r.value=Math.log10(2);r.dispatchEvent(new Event('input'));});await W(100);
await pg.click('#dok');await W(300);console.log(await hint());const s3=await S();ok(s3.cv!==s0.cv,'accepted');
await pg.keyboard.press('Control+z');await W(300);ok((await S()).cv===s0.cv,'one undo step');
// clicking again and again at the same place never stacks knots (a knot repeated p times = a break in the surface)
await type('EdgeOfControl');for(let i=0;i<4;i++){[x,y]=await P('top',[2.5,.5,0]);await pg.mouse.click(x,y);await W(120);}await pg.click('#dok');await W(200);
const kk=await ev(()=>{const o=__t.objs.find(o=>o.type==='surface');const m=K=>Math.max(0,...K.slice(4,-4).map(x=>K.filter(y=>Math.abs(y-x)<1e-9).length));return [m(o.ku),m(o.kv),o.ku.length+o.kv.length];});console.log(kk);
ok(kk[0]<=1&&kk[1]<=1&&kk[2]===(s0.ku.length+s0.kv.length)+1,'four clicks at one place: a single simple knot, no break');
await pg.keyboard.press('Control+z');await W(300);
// CV panel slider
await ev(()=>{__t.sel([__t.objs.find(o=>o.type==='surface').id]);});await type('PointsOn');await W(200);
[x,y]=await P('top',[0,0,0]);await pg.mouse.click(x,y);await W(200);
const has=await ev(()=>({n:__t.selCV().length,w:!!document.querySelector('#cvW')}));ok(has.n>0&&has.w,'Dureté slider in the control point panel');
const pos=()=>ev(()=>JSON.stringify(__t.objs.find(o=>o.type==='surface').cv.map(r=>r.map(q=>q.slice(0,3)))));const p0=await pos();
await ev(()=>{const r=document.querySelector('#cvW');r.value=Math.log10(4);r.dispatchEvent(new Event('input'));r.dispatchEvent(new Event('change'));});await W(200);
const k=await ev(()=>{const [id,i,j]=__t.selCV()[0].split('|').map(Number);return __t.objs.find(o=>o.id===id).cv[i][j][3];});
ok(Math.abs(k-4)<0.03&&await pos()===p0,'the selected point ×4, nothing moved');
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
