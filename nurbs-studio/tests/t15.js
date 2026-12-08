const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const pg=await b.newPage({viewport:{width:1440,height:860}});
const errs=[];pg.on('pageerror',e=>errs.push('ERR '+e.message));pg.on('console',m=>m.type()==='error'&&errs.push('CON '+m.text()));
await pg.route("**/*",r=>r.request().url().startsWith("file:")?r.continue():r.abort());
await pg.goto('file://'+__dirname+'/dbg.html');await pg.evaluate(()=>localStorage.clear());await pg.reload();await pg.waitForTimeout(1000);
const st=()=>pg.evaluate(()=>({n:__t.objs.length,hi:__t.hi,h:__t.hist.length,hint:document.querySelector('#hint')?.textContent?.slice(0,60), focus:document.activeElement.id||document.activeElement.tagName}));
console.log('start',await st());
await pg.mouse.click(700,300); console.log('after click',await st());
await pg.evaluate(()=>__t.sel(0)); await pg.keyboard.press('Delete'); console.log('after delete',await st());
await pg.keyboard.press('Control+z'); await pg.waitForTimeout(100); console.log('after ctrl+z',await st());
await pg.keyboard.press('Control+y'); await pg.waitForTimeout(100); console.log('after ctrl+y',await st());
await pg.keyboard.press('Control+z');
// drag an object
const box=await pg.locator('.pane[data-p=top]').boundingBox();
for (let i=0;i<4;i++){ await pg.mouse.move(box.x+box.width/2,box.y+box.height/2); await pg.mouse.down(); await pg.mouse.move(box.x+box.width/2+40,box.y+box.height/2+20,{steps:5}); await pg.mouse.up(); }
console.log('after drags',await st());
await pg.keyboard.press('Control+z'); console.log('ctrl+z',await st());
// toolbar button click then ctrl+z
await pg.click('[data-run=Undo]'); console.log('button undo',await st());
// type a command name then ctrl+z
await pg.keyboard.type('Mo'); await pg.keyboard.press('Control+z'); console.log('typed Mo ctrl+z',await st());
console.log(errs.join('\n')||'no errors');await b.close();})();
