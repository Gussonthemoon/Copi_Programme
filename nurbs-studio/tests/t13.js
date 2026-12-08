const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
for (const [w,h,n] of [[1440,860,'h1'],[390,800,'h2']]) { const pg=await b.newPage({viewport:{width:w,height:h}}); const errs=[];pg.on('pageerror',e=>errs.push('ERR '+e.message));
await pg.route("**/*",r=>r.request().url().startsWith("file:")?r.continue():r.abort());
await pg.goto('file:///home/user/Copi_Programme/nurbs-studio/index.html');await pg.waitForTimeout(1000);
if (n==='h1') { await pg.keyboard.press('F1'); await pg.waitForTimeout(300); await pg.screenshot({path:n+'.png'}); }
else { await pg.click('[data-run=Loft]'); await pg.waitForTimeout(300); await pg.keyboard.type('re'); await pg.waitForTimeout(200); await pg.screenshot({path:n+'.png'}); }
console.log(n, errs.join('\n')||'no errors'); await pg.close(); }
await b.close();})();
