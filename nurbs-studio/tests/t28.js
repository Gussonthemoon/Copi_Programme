const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const pg=await (await b.newContext({viewport:{width:1440,height:860}})).newPage();
pg.on('pageerror',e=>console.log('ERR '+e.message));
await pg.route("**/*",r=>r.request().url().startsWith("file:")?r.continue():r.abort());
await pg.goto('file://'+__dirname+'/dbg.html');await pg.waitForTimeout(1200);
const ev=(f,a)=>pg.evaluate(f,a);
await ev(()=>{for(const t of ['pointerdown','pointermove','pointerup','lostpointercapture','pointercancel'])document.querySelector('.pane[data-p=front]').addEventListener(t,e=>(window.L=window.L||[]).push(t+' '+e.clientX+','+e.clientY+' band='+JSON.stringify(__t.band&&{m:__t.band.moved,pts:__t.band.pts})))});
await pg.mouse.move(140,516); await pg.mouse.down();
for(let i=0;i<5;i++){await pg.waitForTimeout(100); console.log(i, JSON.stringify(await ev(()=>__t.band&&{m:__t.band.moved,pts:__t.band.pts,t:!!__t.band.t})));}
await pg.mouse.up(); console.log(await ev(()=>window.L.join('\n')));
await b.close();})();
