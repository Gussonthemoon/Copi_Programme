const {chromium}=require('playwright');const fs=require('fs');const S=__dirname+'/';
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const pg=await b.newPage({viewport:{width:1440,height:860}});
const errs=[];pg.on('pageerror',e=>errs.push('ERR '+e.message));
await pg.route("**/*",r=>r.request().url().startsWith("file:")?r.continue():r.abort());
await pg.goto('file:///home/user/Copi_Programme/nurbs-studio/index.html');await pg.waitForTimeout(1200);
const H=async(t)=>console.log('>',t,'|',await pg.textContent('#hint'),'|',await pg.textContent('#selinfo'));
await pg.click('[data-view=persp]');await pg.waitForTimeout(200);
for(let i=0;i<4;i++){await pg.mouse.move(560,560);await pg.mouse.wheel(0,-300);await pg.waitForTimeout(100);}
await pg.waitForTimeout(400);await pg.screenshot({path:S+'e1.png'});
await pg.click('[data-mode=zebra]');await pg.waitForTimeout(500);await pg.screenshot({path:S+'e2.png'});await pg.click('[data-mode=shade]');
// IGES
await pg.click('[data-cmd=iges]');const ig=await pg.inputValue('#mx');fs.writeFileSync(S+'out2.igs',ig);await pg.click('#mclose');
// UI trim on a plane with a circle
await pg.click('[data-cmd=new]');await pg.click('[data-tool=plane]');await pg.click('#oapply');
await pg.click('[data-tool=circle]');await pg.fill('#o_circleR','0.4');await pg.selectOption('#o_circlePl','XZ');await pg.fill('#o_cX','0.3');await pg.fill('#o_cY','0.5');await pg.click('#oapply');
// also a circle crossing the edge
await pg.click('[data-tool=circle]');await pg.fill('#o_cX','-1');await pg.fill('#o_cZ','0');await pg.click('#oapply');
await pg.click('.it[data-id]:nth-child(1)');await pg.click('.it[data-id]:nth-child(2)',{modifiers:['Shift']});await pg.click('.it[data-id]:nth-child(3)',{modifiers:['Shift']});
await pg.click('[data-tool=trim]');await pg.selectOption('#o_trimDir','Y');await pg.click('#oapply');await H('trim');
await pg.click('[data-cmd=frame]');await pg.waitForTimeout(400);await pg.screenshot({path:S+'e3.png'});
await pg.click('[data-cmd=undo]');await H('undo');await pg.click('[data-cmd=redo]');await H('redo');
await pg.click('[data-tool=reverse]');await H('reverse');await pg.click('[data-tool=swapuv]');await H('swap');
await pg.click('[data-cmd=obj]');console.log('obj',(await pg.inputValue('#mx')).length);await pg.click('#mclose');
await pg.waitForTimeout(300);await pg.screenshot({path:S+'e4.png'});
console.log(errs.join('\n')||'no errors');await b.close();})();
