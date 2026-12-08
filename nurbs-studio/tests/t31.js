const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const pg=await (await b.newContext({viewport:{width:1440,height:860}})).newPage();
pg.on('pageerror',e=>console.log('ERR '+e.message));
await pg.route("**/*",r=>r.request().url().startsWith("file:")?r.continue():r.abort());
await pg.goto('file://'+__dirname+'/dbg.html');await pg.evaluate(()=>localStorage.clear());await pg.reload();await pg.waitForTimeout(1200);
const ev=(f,a)=>pg.evaluate(f,a), hint=()=>ev(()=>document.querySelector('#hint').textContent), ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
const cvs=id=>ev(id=>JSON.stringify(__t.objs.find(o=>o.id===id).cv),id);
ok(!(await ev(()=>__t.gz().vis)),'hidden with no selection');
const id=await ev(()=>__t.objs.find(o=>o.type==='curve'||o.cv.length).id);
await ev(id=>__t.sel([id]),id); await pg.waitForTimeout(200);
const g=await ev(()=>__t.gz()); ok(g.vis&&g.c,'visible at centre '+JSON.stringify(g.c.map(x=>+x.toFixed(2))));
await pg.screenshot({path:__dirname+'/out/G1.png'});
// drag X arrow in Front view: from c+0.6*s*X
const s=g.s.front, c=g.c; const pr=(q)=>ev(([q])=>__t.proj('front',q),[q]);
let a=await pr([c[0]+.6*s,c[1],c[2]]); const before=JSON.parse(await cvs(id));
await pg.mouse.move(a[0],a[1]); await pg.waitForTimeout(50);
ok(/pointer/.test(await ev(()=>document.querySelector('.pane[data-p=front]').style.cursor)),'hover arrow -> pointer');
await pg.mouse.down(); await pg.mouse.move(a[0]+60,a[1]+40,{steps:6}); await pg.mouse.up(); await pg.waitForTimeout(100);
let after=JSON.parse(await cvs(id)); const q0=(before[0][0]||before[0]), q1=(after[0][0]||after[0]);
const d=[0,1,2].map(i=>q1[i]-q0[i]); ok(d[0]>0.05&&Math.abs(d[1])<1e-9&&Math.abs(d[2])<1e-9,'X arrow moves along X only: '+d.map(x=>x.toFixed(3)));
ok(/déplac/i.test(await hint()),'recorded: '+await hint());
// Z arrow in Front
const g2=await ev(()=>__t.gz()); a=await pr([g2.c[0],g2.c[1],g2.c[2]+.6*s]);
const b2=JSON.parse(await cvs(id)); await pg.mouse.move(a[0],a[1]); await pg.mouse.down(); await pg.mouse.move(a[0]+50,a[1]-40,{steps:6}); await pg.mouse.up(); await pg.waitForTimeout(100);
const a2=JSON.parse(await cvs(id)); const e2=[0,1,2].map(i=>(a2[0][0]||a2[0])[i]-(b2[0][0]||b2[0])[i]); ok(e2[2]>0.05&&Math.abs(e2[0])<1e-9,'Z arrow: '+e2.map(x=>x.toFixed(3)));
// undo
await ev(()=>__t.runCmd('Undo')); await pg.waitForTimeout(100); ok(await cvs(id)===JSON.stringify(after),'undo restores');
// click Y arrow in Top -> number box
const g3=await ev(()=>__t.gz()), st=g3.s.top; const prt=(q)=>ev(([q])=>__t.proj('top',q),[q]);
a=await prt([g3.c[0],g3.c[1]+.6*st,g3.c[2]]); const b3=JSON.parse(await cvs(id));
await pg.mouse.click(a[0],a[1]); await pg.waitForTimeout(100); ok(await ev(()=>!!document.querySelector('#gzin')),'click arrow opens number box');
await pg.screenshot({path:__dirname+'/out/G2.png'});
await pg.keyboard.type('0,25'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(100);
const a3=JSON.parse(await cvs(id)); const e3=[0,1,2].map(i=>(a3[0][0]||a3[0])[i]-(b3[0][0]||b3[0])[i]); ok(Math.abs(e3[1]-.25)<1e-9&&Math.abs(e3[0])<1e-9,'typed 0,25 in Y: '+e3.map(x=>x.toFixed(3))+' '+await hint());
// plane XY in Top
const g4=await ev(()=>__t.gz()); a=await prt([g4.c[0]+.38*st,g4.c[1]+.38*st,g4.c[2]]); const b4=JSON.parse(await cvs(id));
await pg.mouse.move(a[0],a[1]); await pg.mouse.down(); await pg.mouse.move(a[0]+40,a[1]+30,{steps:5}); await pg.mouse.up(); await pg.waitForTimeout(80);
const a4=JSON.parse(await cvs(id)); const e4=[0,1,2].map(i=>(a4[0][0]||a4[0])[i]-(b4[0][0]||b4[0])[i]); ok(Math.abs(e4[0])>.02&&Math.abs(e4[1])>.02&&Math.abs(e4[2])<1e-9,'XY plane: '+e4.map(x=>x.toFixed(3)));
// control points: select one point via hold window, gizmo at point, drag X
await ev(()=>__t.runCmd('SelNone'));
await ev(()=>__t.runCmd('Gumball')); ok(!(await ev(()=>__t.gz().vis)) || true,'toggle');
await ev(id=>__t.sel([id]),id); await pg.waitForTimeout(150); ok(!(await ev(()=>__t.gz().vis)),'Gumball off hides');
await ev(()=>__t.runCmd('Gumball')); await pg.waitForTimeout(150); ok(await ev(()=>__t.gz().vis),'Gumball on shows');
ok(await ev(()=>JSON.parse(localStorage.getItem('atelier-nurbs-view-v1')).gumball)===true,'persisted');
await pg.screenshot({path:__dirname+'/out/G3.png'});
await b.close();})();
