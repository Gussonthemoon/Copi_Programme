const L=require('./lib.js');
// Pen review: Markup (notes with their view, merged strokes, text, diagnosis of a circled zone, measure mode: dimension and radius, eraser, saved with the scene, Make2D),
// Gestures (circle, V fillet, bridge, zigzag, arrow, scribble), mini tutorials, Pen guide, sidebar groups
(async()=>{const T=await L();const {pg,W,ev,type,ok}=T;const {scr,stroke,along,line,stub}=require('./penlib.js')(T);await T.fresh();
const notes=()=>ev(()=>JSON.parse(__t.hist[__t.hi]).notes||[]);
const crvs=()=>ev(()=>__t.objs.filter(o=>__t.isCrv(o)&&!o.dim).map(o=>({id:o.id,name:o.name,n:o.cv.length,P:Array.from({length:41},(_,i)=>__t.crvAt(o,i/40))})));
const toS=async(pid,Q)=>Promise.all(Q.map(([x,y,z])=>scr(pid,[x,y,z||0])));
const seg=(a,b,n=20)=>Array.from({length:n+1},(_,i)=>a.map((x,k)=>x+(b[k]-x)*i/n));
// --- mini tutorial: opens by itself the first time, not the second
await type('Markup');await W(150);ok(await ev(()=>!document.querySelector('#tuto').hidden&&/Mini tuto/.test(document.querySelector('#tuto h3').textContent)&&!!document.querySelector('#tuto svg animate')),'first use: the animated mini tutorial opens');
await ev(()=>document.querySelector('#tOk').click());await pg.keyboard.press('Escape');await W(100);await type('Markup');await W(150);ok(await ev(()=>document.querySelector('#tuto').hidden),'second use: it stays closed');
await ev(()=>document.querySelector('#dtuto').click());ok(await ev(()=>!document.querySelector('#tuto').hidden),'the card’s « Mini tuto » button opens it again');await ev(()=>document.querySelector('#tOk').click());
await pg.keyboard.press('Escape');await W(100);await ev(()=>localStorage.setItem('atelier-pen-tuto-off','1'));
// --- Remarques on a plane
await type('Plane');await type('0,0,0');await type('2,2,0');await W(100);await type('Markup');
await stroke('persp',await toS('persp',seg([.3,.3,0],[.8,.5,0])));let N=await notes();ok(N.length===1&&N[0].S.length===1&&N[0].cam.pane==='persp'&&N[0].kind==='note','a stroke on the model becomes note 1, with its view');
ok(N[0].S[0].every(q=>Math.abs(q[2])<1e-9),'the note lies on the surface');
await stroke('persp',await toS('persp',seg([.35,.45,0],[.6,.6,0])));N=await notes();ok(N.length===1&&N[0].S.length===2,'a nearby stroke right after completes the same note');
await ev(()=>{const i=document.querySelector('#ntList input');i.value='Adoucir ce pli';i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))});N=await notes();ok(N[0].txt==='Adoucir ce pli','the note’s text is edited in the card');
const cam0=await ev(()=>__t.panes.persp.cam.position.toArray());await ev(()=>{__t.panes.persp.cam.position.set(9,9,9);__t.panes.persp.ctl.update()});
await ev(()=>document.querySelector('[data-go="0"]').click());await W(500);const cam1=await ev(()=>__t.panes.persp.cam.position.toArray());ok(cam1.every((x,i)=>Math.abs(x-cam0[i])<1e-6),'« Voir » brings back the note’s view');
const e0=await scr('persp',N[0].S[1][5]);await stroke('persp',[e0,e0],{eraser:true});N=await notes();ok(N.length===1&&N[0].S.length===1,'the eraser removes one stroke of the note');
ok(await ev(()=>__t.scene.getObjectsByProperty?true:true)&&(await ev(()=>{let n=0;__t.scene.traverse(o=>{if(o.material&&o.material.uniforms&&o.material.uniforms.width&&o.renderOrder===21)n++});return n}))===1,'the note is drawn in the view');
// Make2D carries the notes in red
const m2=await ev(()=>{const r=__t.make2D(__t.objs,{paper:'A3',layout:'4'});return r.prim.filter(p=>p.k==='line'&&p.c==='#e0342b').length+'/'+r.prim.filter(p=>p.k==='text'&&/Adoucir/.test(p.s)).length});ok(m2==='4/4','Make2D draws the note and its text in each view ('+m2+')');
// saved with the scene: reload
await pg.reload();await W(1500);await stub();N=await notes();ok(N.length===1&&N[0].txt==='Adoucir ce pli','notes are saved with the scene (autosave reload)');
await ev(()=>localStorage.setItem('atelier-pen-tuto-off','1'));
// --- diagnosis: circle a zone on a sphere
await T.fresh();await type('Sphere');await type('0,0,0');await type('1');await W(100);await type('Markup');
const c=await scr('persp',await ev(()=>{const p=__t.panes.persp.cam.position.toArray(),d=Math.hypot(...p);return p.map(x=>x/d)}));const loop=Array.from({length:41},(_,i)=>[c[0]+40*Math.cos(2*Math.PI*i/40),c[1]+40*Math.sin(2*Math.PI*i/40)]);loop[40]=[loop[0][0]+3,loop[0][1]];
await stroke('persp',loop);N=await notes();console.log(N[0]&&N[0].txt);ok(N.length===1&&N[0].kind==='diag'&&/R mini 1[\s ]?000/.test(N[0].txt)&&!/selle/.test(N[0].txt),'circling a zone of a sphere answers « R mini 1000 mm », no saddle');
await pg.keyboard.press('Escape');await W(100);
// --- measure mode: straight stroke between two points = dimension, along a curve = radius
await T.fresh();await type('Line');await type('0,0,0');await type('1,0,0');await type('Circle');await type('0,2,0');await type('0.5');await W(100);await type('Markup');
await ev(()=>{const s=document.querySelector('#mkM');s.value='mes';s.dispatchEvent(new Event('change'))});
await stroke('top',await toS('top',seg([0,0,0],[1,0,0])));console.log(await T.hint());const dim=await ev(()=>__t.objs.find(o=>o.dim));
ok(dim&&dim.dim.k==='ali'&&Math.hypot(...dim.cv[0].slice(0,3))<1e-9&&Math.abs(dim.cv[1][0]-1)<1e-9,'Mesure: a straight stroke between two ends makes an exact aligned dimension');
const arc=Array.from({length:15},(_,i)=>{const a=.3+1.2*i/14;return [.5*Math.cos(a),2+.5*Math.sin(a),0]});await stroke('top',await toS('top',arc));N=await notes();console.log(N.map(n=>n.txt));
ok(N.length===1&&N[0].kind==='mes'&&/R 500/.test(N[0].txt),'Mesure along a circle gives its radius (R 500 mm)');
await pg.keyboard.press('Escape');await W(100);await ev(()=>{document.querySelector('#mkM')});
await type('NotesShow');ok((await ev(()=>{let n=0;__t.scene.traverse(o=>{if(o.renderOrder===21&&o.material&&o.material.uniforms&&o.material.uniforms.width)n++});return n}))===0,'NotesShow hides the notes');await type('NotesShow');
// --- Gestures
await T.fresh();await type('Line');await type('0,0,0');await type('1,0,0');await type('Line');await type('0,0,0');await type('0,1,0');await type('SelNone');await type('Gestures');
let C=await crvs();const L1=C[0].id;
const circ=Array.from({length:41},(_,i)=>[.5+.62*Math.cos(2*Math.PI*i/40),.25*Math.sin(2*Math.PI*i/40)-.02,0]);circ[40]=[circ[0][0]-.01,circ[0][1],0];await stroke('top',await toS('top',circ));
ok(JSON.stringify(await ev(()=>__t.selObjs))===JSON.stringify([L1])&&/entourer/.test(await T.hint()),'circle: selects what is inside');
await stroke('top',await toS('top',[...seg([.5,0,0],[.01,.01,0],10),...seg([.01,.01,0],[0,.5,0],10).slice(1)]));console.log(await T.hint());C=await crvs();
const dmin=Math.min(...C.flatMap(c=>c.P).map(q=>Math.hypot(q[0],q[1])));ok(/coin arrondi/.test(await T.hint())&&dmin>.1,'V on the corner: the corner is filleted (min distance to the old corner '+dmin.toFixed(3)+')');
const arcOK=C.flatMap(c=>c.P).filter(q=>q[0]<.5&&q[1]<.5&&q[0]>1e-6&&q[1]>1e-6).every(q=>Math.abs(Math.hypot(q[0]-.5,q[1]-.5)-.5)<1e-3);ok(arcOK,'the fillet arc touches where the V ends (r = 0.5)');
await type('SelNone');
await T.fresh();await type('Line');await type('0,0,0');await type('1,0,0');await type('Line');await type('1.5,0.5,0');await type('2.5,0.5,0');await type('Gestures');
const br=Array.from({length:21},(_,i)=>{const t=i/20;return [1+.5*t,.5*t*t*(3-2*t)+.15*Math.sin(Math.PI*t),0]});await stroke('top',await toS('top',br));console.log(await T.hint());C=await crvs();const rc=C.find(c=>c.name==='Raccord');
ok(rc&&Math.hypot(rc.P[0][0]-1,rc.P[0][1])<1e-9&&Math.hypot(rc.P[40][0]-1.5,rc.P[40][1]-.5)<1e-9,'bridge from one end to the other: a G2 blend curve');
const ar=[...seg([.5,0,0],[.5,.8,0],16),[.45,.7,0],[.4,.62,0]];await stroke('top',await toS('top',ar));console.log(await T.hint());ok(/flèche/.test(await T.hint())&&await ev(()=>__t.objs.some(o=>!__t.isCrv(o)&&o.name==='Extrusion')),'arrow from a curve: extrudes it');
await T.fresh();await type('Curve');for(const q of ['0,0,0','0.2,0.1,0','0.4,-0.1,0','0.6,0.1,0','0.8,-0.1,0','1,0,0'])await type(q);await pg.keyboard.press('Enter');await W(150);await type('Gestures');
const cv0=await ev(()=>JSON.stringify(__t.objs[0].cv));const zz=Array.from({length:13},(_,i)=>[.1+.8*i/12,(i%2?.04:-.04),0]);await stroke('top',await toS('top',zz));console.log(await T.hint());
ok(/zigzag/.test(await T.hint())&&await ev(cv0=>JSON.stringify(__t.objs[0].cv)!==cv0,cv0),'zigzag along a curve: fairs it');
const sc=Array.from({length:30},(_,i)=>[i%2?.7:.3,-.05+.1*i/29,0]);await stroke('top',await toS('top',sc));console.log(await T.hint());ok((await crvs()).length===0,'scribble: deletes what is under it');
await pg.keyboard.press('Control+z');await W(150);ok((await crvs()).length===1,'Ctrl+Z restores it (the mode stays open)');
await stroke('top',await toS('top',seg([2,2,0],[2.3,2.1,0],8)));ok(/non reconnu/.test(await T.hint()),'an unknown gesture explains the available ones');
await pg.keyboard.press('Escape');await W(100);
// --- Pen guide, pressure test, sidebar
await type('PenGuide');await W(100);ok(await ev(()=>document.querySelectorAll('#tuto [data-try]').length)===10,'Pen guide lists the 10 pen tools');
await ev(()=>{const c=document.querySelector('#pPad'),r=c.getBoundingClientRect();const e=(t,x,p)=>c.dispatchEvent(new PointerEvent(t,{bubbles:true,pointerType:'pen',pressure:p,clientX:r.left+x,clientY:r.top+40,buttons:1}));e('pointerdown',10,.3);e('pointermove',60,.7);e('pointerup',60,0)});
ok(/pression 0\.70.*fonctionne/.test(await ev(()=>document.querySelector('#pOut').textContent)),'the pressure test reads the pen ('+await ev(()=>document.querySelector('#pOut').textContent)+')');
await ev(()=>document.querySelector('#tuto [data-tuto="FrenchCurve"]').click());ok(await ev(()=>/Pistolet/.test(document.querySelector('#tuto h3').textContent)),'« Tuto » opens that tool’s mini tutorial');await ev(()=>document.querySelector('#tOk').click());
ok(await ev(()=>['Trait juste','Trait élastique','Remarques'].every(l=>document.querySelector(`#sbar [aria-label="${l}"]`))),'sidebar groups: Dessin au stylet, Modelage au stylet, Revue');
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
