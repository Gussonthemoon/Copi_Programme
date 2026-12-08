const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const pg=await (await b.newContext({viewport:{width:1440,height:860}})).newPage();
pg.on('pageerror',e=>console.log('ERR '+e.message));
await pg.route("**/*",r=>r.request().url().startsWith("file:")?r.continue():r.abort());
await pg.goto('file://'+__dirname+'/dbg.html');await pg.evaluate(()=>localStorage.clear());await pg.reload();await pg.waitForTimeout(1200);
const ev=(f,a)=>pg.evaluate(f,a), ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
// hold-window points on rear of car in Front
await pg.mouse.move(80+300,456+80); await pg.mouse.down(); await pg.waitForTimeout(420); await pg.mouse.move(80+520,456+330,{steps:6}); await pg.mouse.up(); await pg.waitForTimeout(100);
const n=await ev(()=>document.querySelector('#hint').textContent); const snap=await ev(()=>JSON.stringify(__t.objs.map(o=>o.cv)));
const g=await ev(()=>__t.gz()); ok(g.vis,'gizmo on points: '+n);
const a=await ev(([q])=>__t.proj('front',q),[[g.c[0],g.c[1],g.c[2]+.6*g.s.front]]);
await pg.mouse.move(a[0],a[1]); await pg.mouse.down(); await pg.mouse.move(a[0],a[1]-50,{steps:5}); await pg.mouse.up(); await pg.waitForTimeout(100);
const g2=await ev(()=>__t.gz()); ok(g2.c[2]-g.c[2]>.05&&Math.abs(g2.c[0]-g.c[0])<1e-9,'points moved in Z: '+(g2.c[2]-g.c[2]).toFixed(3)+' '+await ev(()=>document.querySelector('#hint').textContent));
await pg.screenshot({path:__dirname+'/out/G4.png'});
await b.close();})();
