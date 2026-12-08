const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const pg=await (await b.newContext({viewport:{width:1440,height:860}})).newPage();
pg.on('pageerror',e=>console.log('ERR '+e.message));
await pg.route("**/*",r=>r.request().url().startsWith("file:")?r.continue():r.abort());
await pg.goto('file://'+__dirname+'/dbg.html');await pg.evaluate(()=>localStorage.clear());await pg.reload();await pg.waitForTimeout(1200);
const ev=(f,a)=>pg.evaluate(f,a), ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m), hint=()=>ev(()=>document.querySelector('#hint').textContent), prompt=()=>ev(()=>document.querySelector('#cmdprompt').textContent);
const rc=async()=>{await pg.mouse.click(300,700,{button:'right'});await pg.waitForTimeout(120);};
const n=()=>ev(()=>__t.objs.length);
// Circle waiting for centre: right-click quits
await ev(()=>{__t.runCmd('Circle');}); await pg.waitForTimeout(100); ok(await ev(()=>__t.cur()),'Circle running: '+await prompt());
await rc(); ok(!(await ev(()=>__t.cur())),'right-click quits Circle: '+await hint());
// Curve with 3 points then right-click: creates curve
const n0=await n(); await ev(()=>{__t.runCmd('Curve');}); await pg.waitForTimeout(80);
for(const [x,y] of [[200,600],[300,560],[400,640]]){await pg.mouse.click(x,y);await pg.waitForTimeout(60);}
await rc(); ok(await n()===n0+1 && !(await ev(()=>__t.cur())),'right-click finishes curve: '+await hint());
// Curve with 0 points: right-click quits
await ev(()=>{__t.runCmd('Curve');}); await pg.waitForTimeout(80); await rc(); ok(!(await ev(()=>__t.cur())),'right-click quits empty curve: '+await hint());
// Loft with nothing selected: right-click quits
await ev(()=>__t.sel([])); await ev(()=>{__t.runCmd('Loft');}); await pg.waitForTimeout(80); ok(await ev(()=>__t.cur()),'Loft waits: '+await prompt());
await rc(); ok(!(await ev(()=>__t.cur())),'right-click quits Loft: '+await hint());
// no command: repeats last
await rc(); ok(await ev(()=>__t.cur()),'right-click w/o command repeats last: '+await prompt()); await pg.keyboard.press('Escape');
// right drag in Perspective still rotates (no quit trigger): start Circle then right-drag in persp
await ev(()=>{__t.runCmd('Circle');}); await pg.waitForTimeout(80);
await pg.mouse.move(900,250); await pg.mouse.down({button:'right'}); await pg.mouse.move(980,280,{steps:6}); await pg.mouse.up({button:'right'}); await pg.waitForTimeout(100);
ok(await ev(()=>__t.cur()),'right-drag rotates, command kept');
await b.close();})();
