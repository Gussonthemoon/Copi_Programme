const {chromium}=require('playwright');const fs=require('fs');const S=__dirname+'/';
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const pg=await b.newPage({viewport:{width:1440,height:860}});
const errs=[];pg.on('pageerror',e=>errs.push('ERR '+e.message));
await pg.route("**/*",r=>r.request().url().startsWith("file:")?r.continue():r.abort());
await pg.goto('file:///home/user/Copi_Programme/nurbs-studio/index.html');await pg.waitForTimeout(1200);
await pg.click('.it[data-id="1"]');await pg.click('#pUntrim');
await pg.click('[data-cmd=stepout]');await pg.click('#oapply');fs.writeFileSync(S+'untrim.step',await pg.inputValue('#mx'));
console.log(errs.join('\n')||'no errors');await b.close();})();
