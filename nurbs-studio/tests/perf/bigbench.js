// Big-scene benchmark: opens a scene file through the real file picker, then times select (click), delete (Suppr),
// hide (Ctrl+H), undo (Ctrl+Z), orbit frame rate (right-drag in Perspective) and memory (JS heap + all browser processes).
// For each action: wall time, time spent in the event handlers (UI blocked), and JS render time.
// Usage (5th argument nowasm: without the Wasm core): node bigbench.js <scene file> [label] [dbg.html path]   (prints one JSON line; a failure is reported, not thrown)
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{execSync}=require('child_process');
const file=path.resolve(process.argv[2]),lab=process.argv[3]||'',page=process.argv[4]||path.join(__dirname,'..','dbg.html');
const out={lab,file:path.basename(file),MB:+(fs.statSync(file).size/1e6).toFixed(1)};const done=()=>{console.log(JSON.stringify(out));process.exit(0);};
const rss=()=>{try{return Math.round(execSync("ps -eo rss,args --no-headers").toString().trim().split('\n').filter(l=>/chrom|headless_shell/i.test(l)&&!/ps -eo/.test(l)).reduce((s,l)=>s+(+l.trim().split(/\s+/)[0]),0)/1024);}catch(e){return null}}; // every browser process (run one benchmark at a time)
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
const pg=await (await b.newContext({viewport:{width:1440,height:860}})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('crash',()=>{out.crash=true;});
await pg.route('**/*',r=>r.request().url().startsWith('file:')?r.continue():r.abort());
await pg.goto('file://'+page);await pg.evaluate(()=>localStorage.clear());await pg.reload();await pg.waitForTimeout(1500);
if(process.argv[5]==='nowasm')await pg.evaluate(()=>{__t.ev('WASM_USE').on=false;}); // the JavaScript only, to compare with the Wasm core
out.wasm=await pg.evaluate(()=>!!__t.ev('WASM')&&__t.ev('WASM_USE').on).catch(()=>null);
const ev=(f,a)=>pg.evaluate(f,a),W=t=>pg.waitForTimeout(t);
await ev(()=>{window.__h=[];let t0=null,ty='';for(const k of ['pointerdown','pointerup','pointermove','keydown','keyup']){addEventListener(k,()=>{t0=performance.now();ty=k;},true);addEventListener(k,()=>{if(t0!==null){__h.push({n:ty,s:t0,p:performance.now()-t0});t0=null;}},false);}
  const r=__t.renderer,o=r.render.bind(r);window.__fr=[];r.render=(...a)=>{const t=performance.now();o(...a);__fr.push({s:t,p:performance.now()-t});};});
const mark=()=>ev(()=>performance.now());
const meas=async(a,wall)=>{await W(400);return {wallMs:wall,...await ev(a=>{const H=__h.filter(e=>e.s>=a),F=__fr.filter(e=>e.s>=a),r=x=>Math.round(x*10)/10;
  return {handlerMs:r(H.reduce((s,e)=>s+e.p,0)),maxHandler:r(Math.max(0,...H.map(e=>e.p))),renderJsMs:r(F.reduce((s,e)=>s+e.p,0))}},a)};};
const timed=async f=>{const t=Date.now();await f();return Date.now()-t;};
let cdp=null;const mem=async()=>{try{if(!cdp)cdp=await pg.context().newCDPSession(pg);await cdp.send('HeapProfiler.collectGarbage');const h=await cdp.send('Runtime.getHeapUsage');
  return {heapMB:Math.round(h.usedSize/1e6),buffersMB:Math.round(h.backingStorageSize/1e6),processMB:rss()};}catch(e){return {heapMB:null,processMB:rss()};}}; // JS heap and ArrayBuffers after a GC; process: every browser process (GPU memory of the software renderer included)
// open: until the scene is in (objects drawn) or a failure message; first display = first frame with drawn objects
const t0=Date.now();let firstMs=null;
try{await ev(()=>{window.__first=null;const r=__t.renderer,o=r.render;r.render=(...a)=>{if(__first===null&&(__t.disp.size>0||(__t.P.lite&&__t.P.lite.size>0)))__first=performance.now();return o(...a);};window.__open0=performance.now();});
  await pg.setInputFiles('#fileIn',file);
  let st;for(;;){await W(500);if(out.crash)break;st=await ev(()=>({n:__t.objs.length,d:__t.disp.size,hint:document.querySelector('#hint').textContent,err:document.querySelector('#hint').classList.contains('err'),first:__first&&__first-__open0})).catch(e=>({fail:String(e)}));
    if(st.fail||st.err)break;if(/ouverte|restaur|ouvert/i.test(st.hint)&&st.n>1000)break;if(Date.now()-t0>900e3){st.timeout=true;break;}}
  out.open={ms:Date.now()-t0,firstDisplayMs:st&&st.first!=null?Math.round(st.first):null,objs:st&&st.n,hint:st&&st.hint&&st.hint.slice(0,90),fail:st&&(st.fail||st.err||st.timeout)?true:undefined,crash:out.crash};
}catch(e){out.open={fail:String(e).slice(0,200)};}
out.memAfterOpen=await mem();
if(out.crash||!out.open||out.open.fail){out.errs=errs.slice(0,3);await b.close().catch(()=>{});return done();}
await W(3000);
await ev(()=>__t.panes.persp.el.querySelector('span').dispatchEvent(new MouseEvent('dblclick',{bubbles:true})));await W(800);
// zoom on one car, pick a surface at the centre of the view
await ev(()=>{const L=__t.objs.filter(o=>o.type==='surface');const o=L[Math.floor(L.length/2)];const nb=L.filter(x=>Math.hypot(x.cv[0][0][0]-o.cv[0][0][0],x.cv[0][0][1]-o.cv[0][0][1])<3);__t.sel(nb.map(x=>x.id));__t.frame(true);__t.sel([]);});await W(2500);
const pick=async()=>ev(()=>{const P=__t.panes.persp,r=P.el.getBoundingClientRect();for(let k=0;k<400;k++){const x=r.left+r.width*(.3+.4*((k*37)%100)/100),y=r.top+r.height*(.3+.4*((k*61)%100)/100);
  const h=__t.P.objHit(P,{clientX:x,clientY:y,altKey:false,shiftKey:false});if(h&&h.o.type==='surface'&&!(__t.selObjs.includes(h.o.id)))return {x,y,id:h.o.id};}return null;});
const clickSel=async()=>{const p=await pick();if(!p)return null;await pg.mouse.move(p.x,p.y);await W(200);const a=await mark();const t=await timed(async()=>{await pg.mouse.down();await pg.mouse.up();});const m=await meas(a,t);m.ok=JSON.stringify(await ev(()=>__t.selObjs))===JSON.stringify([p.id]);return m;};
const key=async k=>{const a=await mark();const t=await timed(()=>pg.keyboard.press(k));return meas(a,t);};
out.select=await clickSel();
const n0=await ev(()=>__t.objs.length);out.delete=await key('Delete');out.delete.ok=(await ev(()=>__t.objs.length))===n0-1;
out.undo=await key('Control+z');out.undo.ok=(await ev(()=>__t.objs.length))===n0;
await W(1000);await clickSel();out.hide=await key('Control+h');out.hide.ok=await ev(()=>__t.objs.some(o=>o.vis===false));
await W(1000);
// orbit: right-drag in Perspective for 2 s, frames drawn per second
const c=await ev(()=>{const r=__t.panes.persp.el.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]});
const a=await mark();await pg.mouse.move(c[0],c[1]);await pg.mouse.down({button:'right'});const tS=Date.now();let k=0;while(Date.now()-tS<2000){await pg.mouse.move(c[0]+40*Math.sin(k/6),c[1]+20*Math.cos(k/6));k++;await W(16);}
await pg.mouse.up({button:'right'});const dur=(Date.now()-tS)/1000;out.orbit=await ev(([a,dur])=>{const F=__fr.filter(e=>e.s>=a);return {fps:+(F.length/dur).toFixed(1),renderJsMsPerFrame:+(F.reduce((s,e)=>s+e.p,0)/Math.max(1,F.length)).toFixed(1)}},[a,dur]);
out.memEnd=await mem();out.errs=errs.slice(0,3);await b.close().catch(()=>{});done();})().catch(e=>{out.error=String(e).slice(0,300);done();});
