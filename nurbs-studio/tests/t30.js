const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const pg=await (await b.newContext({viewport:{width:1440,height:860}})).newPage();
pg.on('pageerror',e=>console.log('ERR '+e.message));
await pg.route("**/*",r=>r.request().url().startsWith("file:")?r.continue():r.abort());
await pg.goto('file://'+__dirname+'/dbg.html');await pg.evaluate(()=>localStorage.clear());await pg.reload();await pg.waitForTimeout(1200);
const ev=(f,a)=>pg.evaluate(f,a), hint=()=>ev(()=>document.querySelector('#hint').textContent), ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
const fr={x:80,y:456};
const hold=async(x0,y0,x1,y1,mod)=>{if(mod)await pg.keyboard.down(mod);await pg.mouse.move(x0,y0);await pg.mouse.down();await pg.waitForTimeout(420);await pg.mouse.move(x1,y1,{steps:6});if(x1===x0)await pg.waitForTimeout(10);await pg.mouse.up();if(mod)await pg.keyboard.up(mod);await pg.waitForTimeout(80);};
// hold w/o moving
await hold(fr.x+40,fr.y+40,fr.x+40,fr.y+40); ok(/maintenez puis glissez/.test(await hint()),'hold+release: '+await hint());
// window on rear half of car (front view x 300..620)
await hold(fr.x+300,fr.y+80,fr.x+520,fr.y+330); const n1=+(await hint()).match(/\d+/)[0]; ok(n1>0,'points window: '+await hint());
await pg.screenshot({path:__dirname+'/out/P2.png'});
await hold(fr.x+60,fr.y+80,fr.x+200,fr.y+330,'Shift'); const n2=+(await hint()).match(/\d+/)[0]; ok(n2>n1,'Shift adds: '+n2);
await hold(fr.x+60,fr.y+80,fr.x+200,fr.y+330,'Control'); const n3=+(await hint()).match(/\d+/)[0]; ok(n3===n1,'Ctrl removes: '+n3);
// undo stack untouched by selection; then move selected points with Move typed? drag a selected point: use __t
const hi=await ev(()=>__t.hi);
// quick drag still object window
await ev(()=>__t.runCmd('PointsOff'));
await pg.mouse.move(fr.x+15,fr.y+60); await pg.mouse.down(); await pg.mouse.move(fr.x+535,fr.y+365,{steps:6}); await pg.mouse.up(); await pg.waitForTimeout(80);
ok(/Fenêtre : \d+ objet/.test(await hint()),'quick drag = objects: '+await hint());
// click on object quick still selects; quick drag on object still moves it
await ev(()=>__t.sel([])); 
await b.close();})();
