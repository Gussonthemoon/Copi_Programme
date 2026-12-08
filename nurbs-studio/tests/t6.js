const {chromium}=require('playwright');const fs=require('fs');const S=__dirname+'/';
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const pg=await b.newPage({viewport:{width:1440,height:860}});
const errs=[];pg.on('pageerror',e=>errs.push('ERR '+e.message));
await pg.route("**/*",r=>r.request().url().startsWith("file:")?r.continue():r.abort());
await pg.goto('file:///home/user/Copi_Programme/nurbs-studio/index.html');await pg.waitForTimeout(1200);
for(const f of ['out214.step','occ_rewrite.step','occ_part.step']){
  await pg.click('[data-cmd=new]');await pg.click('[data-cmd=stepin]');
  const t0=Date.now();await pg.setInputFiles('#stepIn',S+f);
  await pg.waitForFunction(()=>/Import STEP|impossible|Aucune/.test(document.querySelector('#hint').textContent),null,{timeout:60000});
  console.log(f,(Date.now()-t0)+'ms |',await pg.textContent('#hint'));
  await pg.waitForTimeout(500);await pg.screenshot({path:S+'imp_'+f+'.png'});
}
console.log(errs.join('\n')||'no errors');await b.close();})();
