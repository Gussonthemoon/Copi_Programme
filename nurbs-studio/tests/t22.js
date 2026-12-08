const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const pg=await b.newPage({viewport:{width:1440,height:860}});
const errs=[];pg.on('pageerror',e=>errs.push('ERR '+e.message+' '+e.stack));
await pg.route("**/*",r=>r.request().url().startsWith("file:")?r.continue():r.abort());
await pg.goto('file://'+__dirname+'/dbg.html');await pg.evaluate(()=>localStorage.clear());await pg.reload();await pg.waitForTimeout(1200);
const w=await pg.evaluate(()=>__t.objs.find(o=>o.name==='Roue avant D').id);
try { await pg.evaluate(id=>__t.sel([id]), w); } catch(e) { console.log('EVAL', e.message); }
console.log(await pg.evaluate(()=>document.querySelector('#props').innerHTML.slice(0,300)));
console.log(errs.join('\n')||'no errors');await b.close();})();
