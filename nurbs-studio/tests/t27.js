const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const pg=await (await b.newContext({viewport:{width:1440,height:860}})).newPage();
pg.on('pageerror',e=>console.log('ERR '+e.message));
await pg.route("**/*",r=>r.request().url().startsWith("file:")?r.continue():r.abort());
await pg.goto('file://'+__dirname+'/dbg.html');await pg.evaluate(()=>localStorage.clear());await pg.reload();await pg.waitForTimeout(1200);
const ev=(f,a)=>pg.evaluate(f,a), st=async m=>console.log(m, await ev(()=>document.querySelector('#hint').textContent), 'band:',await ev(()=>getComputedStyle(document.querySelector('#band')).display+' '+document.querySelector('#band').className));
const fr=await pg.locator('.pane[data-p=front]').boundingBox(); console.log(fr);
// 1 hold empty then drag
await pg.mouse.move(fr.x+60,fr.y+60); await pg.mouse.down(); await pg.waitForTimeout(450); await st('after hold empty:');
await pg.mouse.move(fr.x+300,fr.y+200,{steps:8}); await st('dragging:'); await pg.screenshot({path:__dirname+'/out/P1.png'}); await pg.mouse.up(); await st('up:');
await pg.keyboard.press('Escape'); await ev(()=>__t.runCmd('PointsOff'));
// 2 hold over object
await pg.mouse.move(fr.x+150,fr.y+170); await pg.mouse.down(); await pg.waitForTimeout(450); await st('after hold obj:');
await pg.mouse.move(fr.x+400,fr.y+260,{steps:8}); await pg.mouse.up(); await st('up obj:');
// 3 quick drag empty
await ev(()=>__t.runCmd('PointsOff'));
await pg.mouse.move(fr.x+60,fr.y+60); await pg.mouse.down(); await pg.mouse.move(fr.x+300,fr.y+200,{steps:8}); await pg.mouse.up(); await st('quick drag:');
await b.close();})();
