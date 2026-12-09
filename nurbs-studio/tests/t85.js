const L=require('./lib.js');
// Pen drawing: Sketch (clean curve, merged passes, overdraw, light construction strokes, end snap, closed loop, eraser), TapeLine, FrenchCurve, live symmetry
(async()=>{const T=await L();const {pg,W,ev,type,ok}=T;const {scr,stroke,along,line}=require('./penlib.js')(T);await T.fresh();
await ev(()=>localStorage.setItem('atelier-pen-tuto-off','1'));
const crvs=()=>ev(()=>__t.objs.filter(o=>__t.isCrv(o)).map(o=>({id:o.id,name:o.name,n:o.cv.length,p:o.p,sym:o.sym,P:Array.from({length:41},(_,i)=>__t.crvAt(o,i/40))})));
const wob=(x0,x1,y,amp,ph=0,n=40)=>Array.from({length:n+1},(_,i)=>{const x=x0+(x1-x0)*i/n;return [x,y+amp*Math.sin(i*1.7+ph)]});
const toS=async(pid,Q)=>Promise.all(Q.map(([x,y])=>scr(pid,[x,y,0])));
// --- Trait juste (Top view, construction plane)
await type('Sketch');await stroke('top',await toS('top',wob(-1,1,0,.01)));let C=await crvs();console.log(await T.hint());
ok(C.length===1&&C[0].n<=12&&C[0].P.every(q=>Math.abs(q[1])<.03&&Math.abs(q[2])<1e-9),'Sketch: a wobbly stroke becomes one clean curve on the plane ('+(C[0]&&C[0].n)+' points)');
await stroke('top',await toS('top',wob(-1,1,.04,.01,2)));C=await crvs();console.log(await T.hint());
ok(C.length===1&&/2 passages/.test(await T.hint()),'a second pass over it merges into the same curve');
const ym=C[0].P.slice(5,-5).map(q=>q[1]);ok(ym.every(y=>y>.005&&y<.04),'the merged line runs between the passes');
await stroke('top',await toS('top',wob(-1,1,.3,.01)),{p:.1});C=await crvs();ok(C.length===1&&/construction/.test(await T.hint()),'a light stroke is only a construction line');
// overdraw: from x=-0.4 to 0.4, bulging to y=0.2
const before=C[0].P;await new Promise(r=>setTimeout(r,15500));
const od=Array.from({length:31},(_,i)=>{const x=-.4+.8*i/30;return [x,.02+.18*Math.sin(Math.PI*i/30)]});await stroke('top',await toS('top',od));C=await crvs();console.log(await T.hint());
const midY=C[0].P.filter(q=>Math.abs(q[0])<.05).map(q=>q[1]),endY=C[0].P.filter(q=>Math.abs(q[0])>.8).map(q=>q[1]);
ok(C.length===1&&/repassée/.test(await T.hint())&&Math.max(...midY)>.15&&endY.every(y=>Math.abs(y)<.05),'overdraw changes only the part between the stroke ends');
// end snap: a stroke starting at the curve end
const end=C[0].P[40];await stroke('top',await toS('top',[[end[0],end[1]+.002],[end[0]+.2,end[1]+.3],[end[0]+.3,end[1]+.6]].flatMap((q,i,a)=>i?Array.from({length:10},(_,k)=>[a[i-1][0]+(q[0]-a[i-1][0])*(k+1)/10,a[i-1][1]+(q[1]-a[i-1][1])*(k+1)/10]):[q])));
C=await crvs();const nc=C.find(c=>c.id!==C[0].id);ok(C.length===2&&nc&&Math.hypot(nc.P[0][0]-end[0],nc.P[0][1]-end[1])<1e-9,'a stroke started on a curve end is snapped to it exactly');
// closed loop
await new Promise(r=>setTimeout(r,100));const loop=Array.from({length:41},(_,i)=>[-.5+.3*Math.cos(2*Math.PI*i/40*1.0),-.8+.3*Math.sin(2*Math.PI*i/40)]);loop[40]=[loop[0][0]+.01,loop[0][1]];
await stroke('top',await toS('top',loop));C=await crvs();const lc=C[C.length-1];ok(/fermé/.test(await T.hint())&&Math.hypot(lc.P[0][0]-lc.P[40][0],lc.P[0][1]-lc.P[40][1])<1e-9,'a stroke back to its start closes');
const rr=lc.P.map(q=>Math.hypot(q[0]+.5,q[1]+.8));ok(Math.max(...rr)-Math.min(...rr)<.03,'the closed curve stays round ('+(Math.max(...rr)-Math.min(...rr)).toFixed(4)+')');
// Ctrl at the start: a perfectly straight stroke, whatever the hand did
let nb=(await crvs()).length;await stroke('top',await toS('top',wob(-.8,.6,-.5,.06,1)),{ctrl:true});C=await crvs();const sc=C.find(c=>c.id===Math.max(...C.map(x=>x.id)));
const sdev=Math.max(...sc.P.map(q=>Math.abs(q[1]-(sc.P[0][1]+(sc.P[40][1]-sc.P[0][1])*(q[0]-sc.P[0][0])/(sc.P[40][0]-sc.P[0][0]||1)))));
ok(C.length===nb+1&&sdev<1e-6&&Math.abs(sc.P[0][0]+.8)<.02&&Math.abs(sc.P[40][0]-.6)<.02,'Ctrl + stroke: a perfectly straight curve from the press to the release (deviation '+sdev.toExponential(1)+')');
ok(await ev(()=>!document.querySelector('.pane[data-p="top"] svg.penov')?.innerHTML),'the straight preview is gone after the release');
await pg.keyboard.press('Control+z');await W(150);ok((await crvs()).length===nb,'Ctrl+Z removes it');
// eraser
const ep=await scr('top',lc.P[10]);await stroke('top',[ep,ep],{eraser:true});ok((await crvs()).length===2,'the eraser deletes the curve under it');
await pg.keyboard.press('Control+z');await W(150);ok((await crvs()).length===3&&await ev(()=>__t.cur()),'Ctrl+Z brings it back, the tool stays open');
// a pen without an eraser end: the Gomme switch, from the E key or the card box
await pg.keyboard.press('e');await W(80);ok(await ev(()=>document.querySelector('#pErase').checked)&&/^Gomme/.test(await T.prompt())&&await ev(()=>!document.querySelector('#cmdin').value),'E turns the Gomme on (box checked, prompt says so, nothing typed)');
await stroke('top',[ep,ep]);ok((await crvs()).length===2,'with the Gomme on, the plain pen tip erases');
await pg.keyboard.press('Control+z');await W(150);await pg.keyboard.press('e');await W(80);ok(!await ev(()=>document.querySelector('#pErase').checked)&&!/^Gomme/.test(await T.prompt()),'E again: back to the pencil');
await ev(()=>document.activeElement?.blur());await pg.keyboard.type('Ex');await W(80);ok(!await ev(()=>document.querySelector('#pErase').checked)&&await ev(()=>document.querySelector('#cmdin').value)==='Ex','typing a command that starts with E (Ex…) types it, the Gomme stays off');
await ev(()=>{const c=document.querySelector('#cmdin');c.value='';c.blur()});await W(50);
await pg.click('#pErase');await W(80);await stroke('top',[ep,ep]);ok((await crvs()).length===2,'the card box turns the Gomme on too');
await pg.keyboard.press('Escape');await W(100);await type('Sketch');await W(100);ok(!await ev(()=>document.querySelector('#pErase').checked),'the Gomme is off again when the tool reopens');await pg.keyboard.press('Control+z');await W(150);
await pg.keyboard.press('Escape');await W(100);
// --- symmetry + Sketch
await T.fresh();await type('Sketch');await ev(()=>{const e=document.querySelector('#penSym');e.checked=true;e.dispatchEvent(new Event('change'))});await stroke('top',await toS('top',wob(.2,1,.5,.005)));C=await crvs();
ok(C.length===1&&C[0].sym===true,'live symmetry: the new curve is mirrored (sym)');await ev(()=>{const e=document.querySelector('#penSym');e.checked=false;e.dispatchEvent(new Event('change'))});await pg.keyboard.press('Escape');await W(100);
// --- Ruban : a jittery slow stroke gives a smooth taut line; Shift gives a straight line
await T.fresh();await type('TapeLine');const jit=Array.from({length:81},(_,i)=>[-1+2*i/80,.04*((i*7919)%13/13-.5)]);await stroke('top',await toS('top',jit));C=await crvs();console.log(await T.hint());
const dev=Math.max(...C[0].P.map(q=>Math.abs(q[1])));ok(C.length===1&&dev<.02&&C[0].n<=10,'TapeLine: the string smooths the jitter (dev '+dev.toFixed(4)+', '+C[0].n+' points)');
await stroke('top',await toS('top',[[-1,.5],[-.3,.62],[.2,.4],[1,.5]]),{shift:true});C=await crvs();const sl=C[1];ok(sl&&sl.p===1&&sl.n===2&&Math.abs(sl.P[0][1]-.5)<1e-6&&Math.abs(sl.P[40][1]-.5)<1e-6,'Shift: a straight line between the ends');
await pg.keyboard.press('Escape');await W(100);
// --- Pistolet : trace along the template edge (read from the overlay), curvature grows steadily
await T.fresh();await type('FrenchCurve');await W(150);await ev(()=>__t.panes.top.el.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,clientX:__t.panes.top.el.getBoundingClientRect().left+5,clientY:__t.panes.top.el.getBoundingClientRect().top+40,pointerType:'pen',buttons:0})));
const E=await ev(()=>{const s=__t.panes.top.el.querySelector('svg.penov polyline'),r=__t.panes.top.el.getBoundingClientRect();return s?s.getAttribute('points').split(' ').map(p=>p.split(',').map(Number)).map(([x,y])=>[x+r.left,y+r.top]):null});
ok(E&&E.length>100,'the template is drawn in the view');
await stroke('top',E.slice(20,140).map(q=>[q[0]+3,q[1]+2]));C=await crvs();console.log(await T.hint());
const K=await ev(()=>{const o=__t.objs[0];return Array.from({length:9},(_,i)=>{const t=.1+.8*i/8,h=1e-3,a=__t.crvAt(o,t-h),b=__t.crvAt(o,t),c=__t.crvAt(o,t+h),A=Math.hypot(a[0]-b[0],a[1]-b[1]),B=Math.hypot(b[0]-c[0],b[1]-c[1]),Cc=Math.hypot(a[0]-c[0],a[1]-c[1]),cr=Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]));return 2*cr/(A*B*Cc)})});console.log('K',K.map(k=>k.toFixed(2)).join(' '));
ok(C.length===1&&C[0].name==='Pistolet'&&K.every((k,i)=>!i||k>K[i-1]*.97),'FrenchCurve: the traced curve has a steadily growing curvature (clothoid)');
const P0=E[0];await stroke('top',[[P0[0]+120,P0[1]+120],[P0[0]+160,P0[1]+140]]);const E2=await ev(()=>{const s=__t.panes.top.el.querySelector('svg.penov polyline');return s.getAttribute('points').split(' ')[0].split(',').map(Number)});
ok((await crvs()).length===1,'dragging away from the edge moves the template without drawing');
await ev(()=>{const el=__t.panes.top.el,r=el.getBoundingClientRect();el.dispatchEvent(new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:-100,altKey:true,clientX:r.left+200,clientY:r.top+200}))});const E3=await ev(()=>{const s=__t.panes.top.el.querySelector('svg.penov polyline');return s.getAttribute('points').split(' ')[0].split(',').map(Number)});
ok(Math.hypot(E3[0]-E2[0],E3[1]-E2[1])>1,'Alt + wheel turns the template');
await pg.keyboard.press('Escape');await W(100);ok(await ev(()=>!__t.panes.top.el.querySelector('svg.penov')||!__t.panes.top.el.querySelector('svg.penov').innerHTML),'the template goes away with the tool');
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
