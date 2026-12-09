const L=require('./lib.js');
// Picking curves shows the point a click takes before the click (MatchCrv: point 1 on the end that moves, point 2 on the target),
// and Osnap sticks it to the curve's ends and middle (real mouse, Top view)
(async()=>{const T=await L();const {pg,W,ev,type,ok,P}=T;await T.fresh();
const tip=()=>ev(()=>{const t=document.querySelector('#penTip');return t&&!t.hidden?t.textContent:''});
const marks=()=>ev(()=>__t.pickN());
const at=async(q,dx=0,dy=0)=>{const [x,y]=await P('top',q);await pg.mouse.move(x+dx,y+dy,{steps:2});await W(80);return [x+dx,y+dy]};
const endA=()=>ev(()=>{const o=__t.objs[__t.objs.length-1];return __t.crvAt(o,1)}); // MatchCrv: the new curve, from point 1 to point 2
const setup=async()=>{await T.fresh();await type('Line');await type('-2,1,0');await type('-0.6,0.4,0');await W(80);await type('Line');await type('0,-0.5,0');await type('2,1.5,0');await W(80);await type('ZoomExtents');await W(300);};
await setup();
await type('MatchCrv');await W(100);ok(/Point 1/.test(await T.prompt()),'the prompt names point 1');
await at([-.9,.55,0]);ok(/Point 1/.test(await tip())&&(await marks()).labels.includes('1'),'hovering the curve to change shows point 1 before the click');
ok(await ev(()=>{const m=__t.pickN();return m.pts.some(q=>Math.hypot(q[0]+.9,q[1]-.55)<.02)}),'point 1 sits where the pen is, inside the curve (like point 2)');
{await at([-.6,.4,0],6,-4);ok(/Point 1 · Bout/.test(await tip()),'near the end point 1 sticks to it (tip: Bout)');}
let [x,y]=await at([-.9,.55,0]);await pg.mouse.click(x,y);await W(120);
ok(/Point 2/.test(await T.prompt())&&(await marks()).labels.includes('1'),'point 1 stays shown while the target is picked');
// aimant : bout
await at([0,-.5,0],7,-5);ok(/Point 2 · Bout/.test(await tip()),'near the target’s end the point sticks to it (tip: Bout)');
[x,y]=await at([0,-.5,0],7,-5);await pg.mouse.click(x,y);await W(200);
ok(await ev(()=>document.querySelectorAll('#opts input[type=radio]').length)===10,'the dialog opens (continuity of 1 and 2)');
ok(await ev(()=>__t.hdlLabels().join(''))==='12','the dialog shows points 1 and 2');
await pg.keyboard.press('Enter');await W(200);let e=await endA();ok(Math.hypot(e[0],e[1]+.5,e[2])<1e-9,'the end moved exactly onto the target’s end');
// aimant : milieu
await setup();await type('MatchCrv');[x,y]=await at([-.9,.55,0]);await pg.mouse.click(x,y);await W(120);
await at([1,.5,0],6,4);ok(/Point 2 · Milieu/.test(await tip()),'near the target’s middle the point sticks to it (tip: Milieu)');
[x,y]=await at([1,.5,0],6,4);await pg.mouse.click(x,y);await W(200);
// dragging point 2 in the dialog sticks to the far end
const h2=await P('top',[1,.5,0]);await pg.mouse.move(h2[0],h2[1]);await pg.mouse.down();const e2=await P('top',[2,1.5,0]);await pg.mouse.move(e2[0]-6,e2[1]+5,{steps:6});await W(60);
ok(/Point 2 · Bout/.test(await tip()),'dragging point 2 near the other end: it sticks (tip: Bout)');await pg.mouse.up();await W(100);
await pg.keyboard.press('Enter');await W(200);e=await endA();ok(Math.hypot(e[0]-2,e[1]-1.5,e[2])<1e-9,'the end moved exactly onto the far end');
// Osnap off: no sticking, the clicked point is taken
await setup();await type('MatchCrv');[x,y]=await at([-.9,.55,0]);await pg.mouse.click(x,y);await W(120);
await ev(()=>toggleOsnap&&0).catch(()=>{});await pg.click('#osnapBtn');await W(80);
await at([1,.5,0],6,4);ok(await tip()==='Point 2','Osnap off: no sticking');
[x,y]=await at([1,.5,0],6,4);await pg.mouse.click(x,y);await W(200);await pg.keyboard.press('Enter');await W(200);e=await endA();
ok(Math.hypot(e[0]-1,e[1]-.5)>1e-4&&Math.hypot(e[0]-1,e[1]-.5)<.08,'and the end goes where the click was, on the target');
await pg.click('#osnapBtn');await W(50);
// BlendCrv, as in Rhino's video: 1 and 2 shown while picking, then dragged along their curves (tip SurCourbe), handles on dotted tangents
await setup();await type('BlendCrv');await W(100);await at([-.9,.55,0]);ok(/Point 1/.test(await tip())&&(await marks()).labels.join('')==='1','BlendCrv: point 1 shown on hover, on the near end');
[x,y]=await at([-.9,.55,0]);await pg.mouse.click(x,y);await W(120);
await at([.3,-.2,0]);let m=await marks();ok(m.labels.join('')==='12','BlendCrv: point 1 kept, point 2 shown on hover of the second curve');
ok(m.pts.some(q=>Math.hypot(q[0],q[1]+.5)<1e-6),'point 2 sits on the second curve’s near end');
[x,y]=await at([.3,-.2,0]);await pg.mouse.click(x,y);await W(200);
ok(await ev(()=>__t.hdlLabels().join(''))==='12','BlendCrv dialog shows 1 and 2');
ok(await ev(()=>__t.hdlDashed()),'tangent lines are dotted');
ok(await ev(()=>__t.hdlPts().every(q=>{const [x,y]=__t.scr('top',q);return !document.querySelector('#opts').contains(document.elementFromPoint(x,y))})),'the card steps aside: it hides none of the points in the view in use');
{const r0=await ev(()=>{const r=document.querySelector('#opts').getBoundingClientRect();return [r.left,r.top]}),h=await ev(()=>{const r=document.querySelector('#opts h3').getBoundingClientRect();return [r.left+40,r.top+8]});
await pg.mouse.move(h[0],h[1]);await pg.mouse.down();await pg.mouse.move(h[0]-60,h[1]+50,{steps:4});await pg.mouse.up();await W(60);
const r1=await ev(()=>{const r=document.querySelector('#opts').getBoundingClientRect();return [r.left,r.top]});ok(Math.abs(r1[0]-r0[0]+60)<2&&Math.abs(r1[1]-r0[1]-50)<2,'the card moves by its title');
await pg.mouse.move(r1[0]+40,r1[1]+8);await pg.mouse.down();await pg.mouse.move(r0[0]+40,r0[1]+8,{steps:4});await pg.mouse.up();await W(60);}
let H=await ev(()=>__t.hdlPts());let s0=await P('top',H[0]);await pg.mouse.move(s0[0],s0[1]);await pg.mouse.down();
let s1=await P('top',[-1,4/7,0]);await pg.mouse.move(s1[0],s1[1],{steps:6});await W(60);ok(/Point 1 · SurCourbe/.test(await tip()),'dragging 1 along its curve: tip SurCourbe');
await pg.mouse.up();await W(80);H=await ev(()=>__t.hdlPts());ok(Math.hypot(H[0][0]+1,H[0][1]-4/7)<.03,'point 1 followed the drag along the curve');
s1=await P('top',[-1.3,.7,0]);s0=await P('top',H[0]);await pg.mouse.move(s0[0],s0[1]);await pg.mouse.down();await pg.mouse.move(s1[0]+5,s1[1]+4,{steps:6});await W(60);
ok(/Point 1 · Milieu/.test(await tip()),'and it sticks to the curve’s middle');await pg.mouse.up();await W(80);H=await ev(()=>__t.hdlPts());ok(Math.hypot(H[0][0]+1.3,H[0][1]-.7)<1e-6,'exactly on the middle');
s0=await P('top',H[1]);const s2=await P('top',[H[1][0]+(H[1][0]-H[0][0]),H[1][1]+(H[1][1]-H[0][1]),0]);await pg.mouse.move(s0[0],s0[1]);await pg.mouse.down();await pg.mouse.move(s2[0],s2[1],{steps:6});await W(60);
ok(/Galbe 1 · SurLigne/.test(await tip()),'dragging a handle: it slides on the tangent (tip)');await pg.mouse.up();await W(80);
await pg.keyboard.press('Enter');await W(200);ok(await ev(()=>__t.objs.length)===3&&!(await tip()),'Enter adds the blend, tip gone');
// MatchCrv: point 1 slides along its curve (sticks to the middle); Inverser 1 keeps the other side, the part past 1 is dropped
await setup();await type('MatchCrv');[x,y]=await at([-.9,.55,0]);await pg.mouse.click(x,y);await W(120);[x,y]=await at([0,-.5,0],7,-5);await pg.mouse.click(x,y);await W(200);
ok(await ev(()=>!!document.querySelector('#binv1')&&!!document.querySelector('#binv2')),'MatchCrv: Inverser 1 and Inverser 2');
H=await ev(()=>__t.hdlPts());s0=await P('top',H[0]);await pg.mouse.move(s0[0],s0[1]);await pg.mouse.down();s1=await P('top',[-1.3,.7,0]);await pg.mouse.move(s1[0]+5,s1[1]+4,{steps:6});await W(60);
ok(/Point 1 · Milieu/.test(await tip()),'MatchCrv: dragging point 1 along its curve sticks to its middle');await pg.mouse.up();await W(80);
H=await ev(()=>__t.hdlPts());ok(Math.hypot(H[0][0]+1.3,H[0][1]-.7)<1e-6,'point 1 exactly on the middle');
await pg.click('#binv1');await W(80);await pg.click('#dok');await W(200);
{const q=await ev(()=>{const o=__t.objs[0];return [__t.crvAt(o,0),__t.crvAt(o,1)]});ok(q.some(v=>Math.hypot(v[0]+.6,v[1]-.4)<1e-6)&&q.some(v=>Math.hypot(v[0]+1.3,v[1]-.7)<1e-6),'Inverser 1: the far side of curve 1 kept, cut at point 1');
 const n=await ev(()=>{const o=__t.objs[__t.objs.length-1];return [__t.crvAt(o,0),__t.crvAt(o,1)]});ok(Math.hypot(n[0][0]+1.3,n[0][1]-.7)<1e-6&&Math.hypot(n[1][0],n[1][1]+.5)<1e-9,'the new curve runs from point 1 to point 2');}
// MatchCrv handles, as in Rhino's blend adjustment: point 1 stays where it is, handles on the dotted tangents set the bulge
await setup();await type('MatchCrv');[x,y]=await at([-.9,.55,0]);await pg.mouse.click(x,y);await W(120);[x,y]=await at([0,-.5,0],7,-5);await pg.mouse.click(x,y);await W(200);
H=await ev(()=>__t.hdlPts());ok(H.length===6&&Math.hypot(H[0][0]+.9,H[0][1]-.55)<.02,'G2 / G2: point 1 where clicked, two handles on each tangent ('+H.length+')');
ok(await ev(()=>__t.hdlDashed()),'tangent lines dotted');
const c0=H[1],P0=H[0];s0=await P('top',c0);s1=await P('top',[c0[0]+(c0[0]-P0[0])*1.5,c0[1]+(c0[1]-P0[1])*1.5,0]);
await pg.mouse.move(s0[0],s0[1]);await pg.mouse.down();await pg.mouse.move(s1[0],s1[1],{steps:6});await W(60);ok(/Galbe 1 · SurLigne/.test(await tip()),'a handle slides on the tangent (tip Galbe 1)');await pg.mouse.up();await W(80);
const c1=await ev(()=>__t.hdlPts()[1]);ok(Math.hypot(c1[0]-P0[0],c1[1]-P0[1])>1.5*Math.hypot(c0[0]-P0[0],c0[1]-P0[1]),'the handle moved away: more bulge');
await pg.click('#dok');await W(200);e=await endA();ok(Math.hypot(e[0],e[1]+.5)<1e-9,'the new curve lands on the target');
{const q=await ev(()=>{const o=__t.objs[0];return __t.crvAt(o,1)});ok(Math.hypot(q[0]+.9,q[1]-.55)<.02,'curve 1 kept as it is, up to point 1');}
// the marks go away with the command
await type('MatchCrv');await at([-.9,.55,0]);await pg.keyboard.press('Escape');await W(100);ok((await marks()).pts.length===0&&!(await tip()),'Escape clears the marks and the tip');
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
