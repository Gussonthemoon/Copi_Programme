// Converts a benchmark scene to .anurbs with the page itself (streamed open, then the binary save)
// Usage: node mkanurbs.js <scene.json> <out.anurbs> [dbg.html]
const {chromium}=require('playwright'),path=require('path');
(async()=>{const [src,out,page=path.join(__dirname,'..','dbg.html')]=process.argv.slice(2);
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--js-flags=--max-old-space-size=12000']});const pg=await b.newPage({viewport:{width:1400,height:900},acceptDownloads:true});
await pg.goto('file://'+path.resolve(page));await pg.evaluate(()=>localStorage.clear());await pg.reload();await pg.waitForTimeout(1500);
const t0=Date.now();await pg.setInputFiles('#fileIn',src);
for(;;){await pg.waitForTimeout(1000);const h=await pg.evaluate(()=>[document.querySelector('#hint').textContent,!!__t.P.loading]);if(/ouverte|impossible/.test(h[0])&&!h[1]){console.log(h[0]);break;}}
console.log('open s',(Date.now()-t0)/1000);const t1=Date.now();const dl=pg.waitForEvent('download',{timeout:900e3});await pg.evaluate(()=>{__t.P.OPEN.fsa=false;return __t.P.saveBig('x.anurbs');});const d=await dl;await d.saveAs(out);
console.log('save s',(Date.now()-t1)/1000);await b.close();})();
