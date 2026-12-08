const {chromium}=require('playwright');const fs=require('fs');const S=__dirname+'/';
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const pg=await b.newPage({viewport:{width:1440,height:860}});
const errs=[];pg.on('pageerror',e=>errs.push('ERR '+e.message));
await pg.route("**/*",r=>r.request().url().startsWith("file:")?r.continue():r.abort());
await pg.goto('file:///home/user/Copi_Programme/nurbs-studio/index.html');await pg.waitForTimeout(1200);
// add a sphere (rational, poles) too
await pg.click('[data-tool=sphere]');await pg.click('#oapply');
for(const ap of ['214','203']){await pg.click('[data-cmd=stepout]');await pg.selectOption('#o_stepSchema',ap);await pg.click('#oapply');
 fs.writeFileSync(S+`out${ap}.step`,await pg.inputValue('#mx'));console.log(ap,await pg.textContent('#mp'));await pg.click('#mclose');}
console.log(errs.join('\n')||'no errors');await b.close();})();
