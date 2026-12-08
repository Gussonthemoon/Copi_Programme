const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const pg=await (await b.newContext({viewport:{width:1440,height:860}})).newPage();
pg.on('pageerror',e=>console.log('ERR '+e.message));
await pg.route("**/*",r=>r.request().url().startsWith("file:")?r.continue():r.abort());
await pg.goto('file://'+__dirname+'/dbg.html');await pg.evaluate(()=>localStorage.clear());await pg.reload();await pg.waitForTimeout(1200);
const ev=(f,a)=>pg.evaluate(f,a), ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m), hint=()=>ev(()=>document.querySelector('#hint').textContent), prompt=()=>ev(()=>document.querySelector('#cmdprompt').textContent);
const open=()=>ev(()=>!document.querySelector('#pie').hidden);
// middle click opens
await pg.mouse.click(900,250,{button:'middle'}); await pg.waitForTimeout(150);
ok(await open(),'middle click opens pie'); ok(await ev(()=>document.querySelectorAll('#pie .pi').length)===8,'8 favourites');
await pg.mouse.move(900,140,{steps:4}); await pg.waitForTimeout(80);
ok(await ev(()=>document.querySelector('#pie .pi.hot span')?.textContent)==='Courbe (points de contrôle)','aim up highlights Curve');
await pg.screenshot({path:__dirname+'/out/PIE1.png'});
await pg.mouse.click(900,140); await pg.waitForTimeout(100); ok(!(await open()) && /courbe/i.test(await prompt()),'click runs Curve: '+await prompt());
await pg.keyboard.press('Escape'); await pg.keyboard.press('Escape');
// middle drag pans: pie not opened
await pg.mouse.move(900,250); await pg.mouse.down({button:'middle'}); await pg.mouse.move(960,290,{steps:5}); await pg.mouse.up({button:'middle'}); await pg.waitForTimeout(100);
ok(!(await open()),'middle drag pans, no pie');
// digit 2 -> display sub pie, then 4 -> wireframe in persp
await pg.mouse.click(900,250,{button:'middle'}); await pg.waitForTimeout(100); await pg.keyboard.press('2'); await pg.waitForTimeout(100);
ok(await ev(()=>document.querySelector('#pie .ptt')?.textContent)==='Affichage · Perspective','2 opens display pie');
await pg.screenshot({path:__dirname+'/out/PIE2.png'});
await pg.keyboard.press('4'); await pg.waitForTimeout(100); ok(await ev(()=>__t.panes.persp.dm)==='wire'&&!(await open()),'4 = Filaire on Perspective');
// Escape closes
await pg.mouse.click(900,250,{button:'middle'}); await pg.waitForTimeout(80); await pg.keyboard.press('Escape'); ok(!(await open()),'Escape closes');
// edit: remove Mirror (W=6), add Explode via picker
await pg.mouse.click(900,300,{button:'middle'}); await pg.waitForTimeout(80);
await pg.click('#pie [data-pe=edit]'); await pg.waitForTimeout(80);
await pg.click('#pie [data-x="6"]'); ok((await ev(()=>__t.fav()))[6]===null,'✕ removes Mirror');
await pg.click('#pie .pi.empty[data-d="6"]'); await pg.waitForTimeout(150);
await pg.keyboard.type('explo'); await pg.waitForTimeout(80);
await pg.screenshot({path:__dirname+'/out/PIE3.png'});
await pg.keyboard.press('Enter'); await pg.waitForTimeout(80);
ok((await ev(()=>__t.fav()))[6]==='Explode','picker adds Explode: '+(await ev(()=>__t.fav()))[6]);
await pg.click('#pie [data-pe=done]'); await pg.keyboard.press('Escape');
ok(JSON.parse(await ev(()=>localStorage.getItem('atelier-nurbs-pie-v1')))[6]==='Explode','persisted');
// ctrl+click sidebar adds/removes
await pg.click('[data-sb] >> nth=0'); // noop arrow
const zi=await ev(()=>[...document.querySelectorAll('[data-sb]')].find(x=>x.getAttribute('aria-label')==='Zébrures').dataset.sb);
await pg.click(`[data-sb="${zi}"]`,{modifiers:['Control'],position:{x:10,y:10}}); await pg.waitForTimeout(80);
ok(/Les 8 favoris sont pris/.test(await hint()),'full -> message: '+await hint());
const li=await ev(()=>[...document.querySelectorAll('[data-sb]')].find(x=>x.getAttribute('aria-label')==='Loft').dataset.sb);
await pg.click(`[data-sb="${li}"]`,{modifiers:['Control'],position:{x:10,y:10}}); ok(!(await ev(()=>__t.fav())).includes('Loft'),'ctrl+click removes Loft: '+await hint());
await pg.click(`[data-sb="${zi}"]`,{modifiers:['Control'],position:{x:10,y:10}}); ok((await ev(()=>__t.fav())).includes('Zebra'),'ctrl+click adds Zebra: '+await hint());
ok(!(await ev(()=>!!(__t.cur&&__t.cur()))),'ctrl+click did not run a command');
// Explode: polyline 4 pts -> 3 lines; joined curve -> 2
const r=await ev(()=>{const c={p:1,k:[0,0,1/3,2/3,1,1],cv:[[0,0,0,1],[1,0,0,1],[1,1,0,1],[2,1,0,1]]};const P=__t.explodeCrv(c);return P.map(s=>s.cv.length+':'+s.k.join(','))});
ok(r.length===3,'polyline explodes into 3: '+r.join(' | '));
const r2=await ev(()=>{const a=__t.mkCurve({p:3,k:[0,0,0,0,1,1,1,1],cv:[[0,0,0,1],[1,1,0,1],[2,1,0,1],[3,0,0,1]]}),b=__t.mkCurve({p:3,k:[0,0,0,0,1,1,1,1],cv:[[3,0,0,1],[4,-1,0,1],[5,-1,0,1],[6,0,0,1]]});const j=__t.joinCurves([a,b],1e-4);const P=__t.explodeCrv(j.c);return P.map(s=>JSON.stringify(s.cv.map(q=>q[0]))+' '+s.k.join(','))});
ok(r2.length===2,'joined curve explodes into 2: '+r2.join(' | '));
// Explode command on a drawn polyline through UI
await ev(()=>{__t.runCmd('SelNone')}); const n0=await ev(()=>__t.objs.length);
await ev(()=>{__t.runCmd('Polyline')}); for(const [x,y] of [[200,600],[300,560],[400,640],[480,600]]){await pg.mouse.click(x,y);await pg.waitForTimeout(50);} await pg.keyboard.press('Enter'); await pg.waitForTimeout(80);
await ev(()=>{__t.runCmd('Explode')}); await pg.waitForTimeout(150);
ok(await ev(()=>__t.objs.length)===n0+3,'Explode polyline -> 3 objects: '+await hint());
await ev(()=>{__t.runCmd('Undo')}); await pg.waitForTimeout(80); ok(await ev(()=>__t.objs.length)===n0+1,'undo explode');
await pg.screenshot({path:__dirname+'/out/PIE4.png'});
await b.close();})();
