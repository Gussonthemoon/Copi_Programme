const {chromium}=require('playwright');const fs=require('fs');
const D=__dirname+'/deps/package/',S=__dirname+'/';
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const pg=await b.newPage({viewport:{width:1440,height:860}});
const errs=[];pg.on('pageerror',e=>errs.push('ERR '+e.message));
await pg.route('**/*',r=>{const u=r.request().url();const m=u.match(/three@0\.147\.0\/(.*)$/);if(m)return r.fulfill({body:fs.readFileSync(D+m[1]),contentType:'text/javascript'});if(u.startsWith('file:'))return r.continue();return r.abort();});
await pg.goto('file:///home/user/Copi_Programme/nurbs-studio/index.html');await pg.waitForTimeout(1200);
const H=async(t)=>console.log('>',t,'|',await pg.textContent('#hint'),'|',await pg.textContent('#selinfo'));
await pg.click('.it[data-id="1"]');await pg.click('[data-view=side]');await pg.waitForTimeout(300);await pg.keyboard.press('p');await pg.waitForTimeout(300);
await pg.screenshot({path:S+'d0.png'});
// box select roof CVs
await pg.mouse.move(630,335);await pg.mouse.down();await pg.mouse.move(870,375,{steps:6});await pg.mouse.up();await H('box');
await pg.mouse.move(752,350);await pg.mouse.down();await pg.mouse.move(752,300,{steps:8});await pg.mouse.up();await H('drag');await pg.click('[data-view=quad]');await pg.waitForTimeout(300);
await pg.click('[data-cmd=undo]');await H('undo');await pg.click('[data-cmd=redo]');await H('redo');
await pg.screenshot({path:S+'d1.png'});
console.log(errs.join('\n')||'no errors');await b.close();})();
