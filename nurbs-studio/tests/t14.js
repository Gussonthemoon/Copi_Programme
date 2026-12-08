const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const pg=await b.newPage({viewport:{width:1440,height:860}});
const errs=[];pg.on('pageerror',e=>errs.push('ERR '+e.message));
await pg.route("**/*",r=>r.request().url().startsWith("file:")?r.continue():r.abort());
await pg.goto('file:///home/user/Copi_Programme/nurbs-studio/index.html');await pg.waitForTimeout(1000);
const st=()=>pg.evaluate(()=>(document.querySelector('.pane.max')||{}).dataset?.p||'4 vues');
for (const v of ['top','persp','front','right']) { await pg.dblclick(`.pane[data-p=${v}] span`); await pg.waitForTimeout(250); const a=await st();
  if (v==='front') await pg.screenshot({path:__dirname+'/out/m1.png'});
  await pg.dblclick(`.pane[data-p=${v}] span`); await pg.waitForTimeout(250); console.log(v, '->', a, '-> back:', await st()); }
console.log(errs.join('\n')||'no errors');await b.close();})();
