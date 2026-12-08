const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const pg=await b.newPage({viewport:{width:1440,height:860}});
const errs=[];pg.on('pageerror',e=>errs.push('ERR '+e.message));
await pg.route("**/*",r=>r.request().url().startsWith("file:")?r.continue():r.abort());
await pg.goto('file://'+__dirname+'/dbg.html');await pg.evaluate(()=>localStorage.clear());await pg.reload();await pg.waitForTimeout(1000);
const st=()=>pg.evaluate(()=>`n=${__t.objs.length} hi=${__t.hi}/${__t.hist.length} « ${document.querySelector('#hint')?.textContent} »`);
// AZERTY Ctrl+Z: key 'z' on physical KeyW; Ctrl+Y: key 'y' on KeyY; Ctrl+A: key 'a' on KeyQ
const kd=(key,code,extra={})=>pg.evaluate(([key,code,extra])=>document.body.dispatchEvent(new KeyboardEvent('keydown',{key,code,ctrlKey:true,bubbles:true,cancelable:true,...extra})),[key,code,extra]);
await pg.evaluate(()=>__t.sel([__t.objs[0].id])); await pg.keyboard.press('Delete'); console.log('delete     ',await st());
await kd('z','KeyW'); console.log('AZERTY ^Z  ',await st());
await kd('z','KeyW'); console.log('AZERTY ^Z  ',await st());
await kd('y','KeyY'); console.log('AZERTY ^Y  ',await st());
await kd('Z','KeyW',{shiftKey:true}); console.log('AZ ^Maj+Z  ',await st());
await kd('w','KeyZ'); console.log('AZ ^W(KeyZ)',await st());
await kd('я','KeyZ'); console.log('cyr ^Z     ',await st());
await kd('a','KeyQ'); console.log('AZERTY ^A  ',await pg.evaluate(()=>document.querySelector('#hint').textContent));
await pg.keyboard.press('Control+z'); console.log('QWERTY ^Z  ',await st());
// empty window-select drag adds no step
const box=await pg.locator('.pane[data-p=top]').boundingBox(); const h0=await pg.evaluate(()=>__t.hist.length);
await pg.mouse.move(box.x+20,box.y+box.height-20); await pg.mouse.down(); await pg.mouse.move(box.x+60,box.y+box.height-40,{steps:5}); await pg.mouse.up();
console.log('empty window drag: steps', h0, '->', await pg.evaluate(()=>__t.hist.length));
console.log(errs.join('\n')||'no errors');await b.close();})();
