const {chromium}=require('playwright');const fs=require('fs');
const D=__dirname+'/deps/package/',S=__dirname+'/';
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const pg=await b.newPage({viewport:{width:1440,height:860}});
const errs=[];pg.on('pageerror',e=>errs.push('ERR '+e.message));
await pg.route('**/*',r=>{const u=r.request().url();const m=u.match(/three@0\.147\.0\/(.*)$/);if(m)return r.fulfill({body:fs.readFileSync(D+m[1]),contentType:'text/javascript'});if(u.startsWith('file:'))return r.continue();return r.abort();});
await pg.goto('file:///home/user/Copi_Programme/nurbs-studio/index.html');await pg.waitForTimeout(1200);
const H=async(t)=>console.log('>',t,'|',await pg.textContent('#hint'),'|',await pg.textContent('#selinfo'));
// select body in side view by clicking at its center
await pg.mouse.click(470,615);await H('click body side');
await pg.keyboard.press('p');await pg.waitForTimeout(300);await H('points');
await pg.screenshot({path:S+'c1.png'});
// box select some CVs in side view (roof area) and drag
await pg.mouse.move(420,580);await pg.mouse.down();await pg.mouse.move(520,605,{steps:5});await pg.mouse.up();await H('box');
await pg.click('[data-mode=zebra]');await pg.waitForTimeout(400);await pg.screenshot({path:S+'c2.png'});
await pg.click('[data-mode=gauss]');await pg.waitForTimeout(400);await pg.screenshot({path:S+'c3.png'});
await pg.click('[data-mode=shade]');
// new scene + draw 3 curves in side view, loft
await pg.click('[data-cmd=new]');await pg.click('[data-view=side]');await pg.waitForTimeout(300);
for(const dy of [0,60,120]){await pg.click('[data-tool=curve]');for(const [x,y] of [[400,500],[550,420-dy/3],[700,400],[850,450],[950,520]]){await pg.mouse.click(x,y+dy-60);}await pg.keyboard.press('Enter');await H('curve');}
await pg.keyboard.down('Control');await pg.keyboard.press('a');await pg.keyboard.up('Control');await H('selall');
await pg.click('[data-tool=loft]');await pg.click('#oapply');await H('loft');
await pg.click('[data-view=quad]');await pg.waitForTimeout(300);
await pg.click('[data-tool=insert]');await pg.click('#oapply');await H('insert');
await pg.click('[data-tool=rebuild]');await pg.click('#oapply');await H('rebuild');
await pg.click('[data-cmd=frame]');await pg.waitForTimeout(300);
await pg.screenshot({path:S+'c4.png'});
await pg.click('[data-cmd=iges]');const ig=await pg.inputValue('#mx');fs.writeFileSync(S+'out.igs',ig);await pg.click('#mclose');
await pg.click('[data-cmd=undo]');await H('undo');
// coons test: base car then other features via tool funcs
await pg.click('[data-tool=sphere]');await pg.click('#oapply');await H('sphere');
await pg.click('[data-tool=circle]');await pg.click('#oapply');await H('circle');
await pg.click('[data-tool=extrude]');await pg.click('#oapply');await H('extrude');
await pg.click('[data-cmd=obj]');console.log('obj len',(await pg.inputValue('#mx')).length);await pg.click('#mclose');
console.log(errs.join('\n')||'no errors');await b.close();})();
