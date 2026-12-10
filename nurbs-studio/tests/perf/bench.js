// Latency of the five everyday actions on a big scene (click-select, drag one control point, undo, hover, record()),
// through real pointer and key events: time spent in the event handlers, in the renders, and the main functions run
// (deferred work included: batch flush and continuity pass run on timers). Usage: node gen30.js 30 > scene.json, then
// node bench.js scene.json [label]   (prints one JSON line; run python3 ../regen.py first)
const L=require('../lib.js'),fs=require('fs');
(async()=>{const T=await L();const {pg,W,ev}=T;const txt=fs.readFileSync(process.argv[2],'utf8');const lab=process.argv[3]||'';
const t0=Date.now();await ev(async t=>{await __t.P.loadSceneText('s.json',t,'open');},txt);const load=Date.now()-t0;await W(1500);
await ev(()=>__t.panes.persp.el.querySelector('span').dispatchEvent(new MouseEvent('dblclick',{bubbles:true})));await W(500);
// profile with the Chrome CPU profiler: self time per function during the action and the 1.5 s after it (timers included)
const cdp=await pg.context().newCDPSession(pg);await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:200});
const prof0=()=>cdp.send('Profiler.start');
const prof=async()=>{const {profile:P}=await cdp.send('Profiler.stop');const by=new Map(),dt=P.timeDeltas,id2=new Map(P.nodes.map(n=>[n.id,n]));
  for(let i=0;i<P.samples.length;i++){const n=id2.get(P.samples[i]),f=n.callFrame.functionName||'(anon)';by.set(f,(by.get(f)||0)+(dt[i]||0)/1000);}
  const skip=new Set(['(idle)','(program)','(garbage collector)']);const tot=[...by].filter(([k])=>!skip.has(k)).reduce((s,[,v])=>s+v,0);
  return {jsMs:Math.round(tot),gc:Math.round(by.get('(garbage collector)')||0),top:Object.fromEntries([...by].filter(([k])=>!skip.has(k)).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([k,v])=>[k,Math.round(v)]))};};
const pt=(q)=>ev(q=>{const p=__t.panes.persp,r=p.el.getBoundingClientRect();const s=__t.proj('persp',q);return s},q);
// zoom on a few faces of the top level of the scene (as when working on a part), then pick one under the cursor
await ev(()=>{const L=__t.objs.filter(o=>o.type==='surface'&&!(o.trims&&o.trims.length));const o=L[L.length-40];const nb=L.filter(x=>Math.hypot(x.cv[0][0][0]-o.cv[0][0][0],x.cv[0][0][1]-o.cv[0][0][1])<2.5&&Math.abs(x.cv[0][0][2]-o.cv[0][0][2])<1);__t.sel(nb.map(x=>x.id));__t.frame(true);__t.sel([]);});await W(1500);
// a surface well inside the view
const S=await ev(()=>{const P=__t.panes.persp,r=P.el.getBoundingClientRect();const L=__t.objs.filter(o=>o.type==='surface'&&!(o.trims&&o.trims.length));
  for(const o of L){const q=__t.srfPt(o,.5,.5),s=__t.proj('persp',q);if(s[0]>r.left+r.width*.3&&s[0]<r.left+r.width*.7&&s[1]>r.top+r.height*.3&&s[1]<r.top+r.height*.7){const h=__t.P.objHit(P,{clientX:s[0],clientY:s[1],altKey:false,shiftKey:false});if(h&&h.o.id===o.id)return {id:o.id,q};}}});
const [cx,cy]=await pt(S.q);
const fire=(type,x,y,extra={})=>ev(([type,x,y,extra])=>{const el=__t.panes.persp.el;const e=new PointerEvent(type,{clientX:x,clientY:y,bubbles:true,pointerId:1,button:0,buttons:type==='pointerup'?0:1,...extra});const t=performance.now();(type==='pointermove'?el:document.elementFromPoint(x,y)||el).dispatchEvent(e);return performance.now()-t;},[type,x,y,extra]);
// handler time of the input events (Event Timing API): processing only, without the frame drawn after
await ev(()=>{window.__ev=[];window.__h=[];let t0=null,ty='';
  for(const ty2 of ['pointermove','pointerdown','pointerup','keydown']){addEventListener(ty2,e=>{t0=performance.now();ty=ty2;},true);addEventListener(ty2,e=>{if(t0!==null){__h.push({n:ty,s:t0,p:performance.now()-t0});t0=null;}},false);}
  const r=__t.renderer,o=r.render.bind(r);window.__fr=[];r.render=(...a)=>{const t=performance.now();o(...a);__fr.push({s:t,p:performance.now()-t});};new PerformanceObserver(l=>{for(const e of l.getEntries())__ev.push({n:e.name,s:e.startTime,p:e.processingEnd-e.processingStart,d:e.duration})}).observe({type:'event',buffered:false,durationThreshold:16});});
const evs=async(a)=>{await W(300);return ev(a=>{const H=__h.filter(e=>e.s>=a),F=__fr.filter(e=>e.s>=a),L=__ev.filter(e=>e.s>=a);const r=x=>Math.round(x*10)/10;
  return {handlerMs:r(H.reduce((s,e)=>s+e.p,0)),maxHandler:r(Math.max(0,...H.map(e=>e.p))),nEv:H.length,evTimingMs:r(L.reduce((s,e)=>s+e.p,0)),renderJsMs:r(F.reduce((s,e)=>s+e.p,0)),frames:F.length}},a);};
const now=()=>ev(()=>performance.now());
const out={lab,load,n:await ev(()=>__t.objs.length)};
const timed=async f=>{const a=Date.now();await f();return Date.now()-a;};
// 1. click-select
await ev(()=>__t.sel([]));await W(1500);
await pg.mouse.move(cx,cy);await W(300);let a0=await now();await prof0();let t=await timed(async()=>{await pg.mouse.down();await pg.mouse.up();});let E=await evs(a0);await W(1500);
const got=await ev(()=>__t.selObjs.slice());out.select={ms:t,ok:got.length===1,...E,...await prof()};
// 2. move one control point: points on for that surface, drag its middle point
S.id=got[0];if(!(await ev(id=>__t.objs.find(o=>o.id===id).type==='surface',S.id)))throw new Error('picked a curve');
await pg.keyboard.type('PointsOn');await pg.keyboard.press('Enter');await W(2500);
const cvq=await ev(id=>{const o=__t.objs.find(o=>o.id===id);const i=o.cv.length>>1,j=o.cv[0].length>>1;return o.cv[i][j].slice(0,3)},S.id);const [px,py]=await pt(cvq);
await pg.mouse.move(px,py);await W(300);a0=await now();await prof0();
const tdown=await timed(()=>pg.mouse.down());const tmove=await timed(()=>pg.mouse.move(px,py-24,{steps:6}));const tup=await timed(()=>pg.mouse.up());E=await evs(a0);await W(1500);
out.movePoint={down:tdown,move6:tmove,up:tup,moved:+(await ev(([id,q])=>{const o=__t.objs.find(o=>o.id===id);const i=o.cv.length>>1,j=o.cv[0].length>>1;return Math.hypot(...o.cv[i][j].slice(0,3).map((v,k)=>v-q[k]))},[S.id,cvq])).toFixed(3),...E,...await prof()};
// 3. undo
a0=await now();await prof0();t=await timed(()=>pg.keyboard.press('Control+z'));E=await evs(a0);await W(1500);out.undo={ms:t,...E,...await prof()};
// 4. hover
a0=await now();await prof0();const hv=[];for(let k=0;k<9;k++)hv.push(await timed(()=>pg.mouse.move(cx+k*9,cy+k*5)));E=await evs(a0);out.hover={median:hv.sort((a,b)=>a-b)[4],...E,...await prof()};
// 5. record() after a small edit (rename)
await prof0();t=await ev(()=>{const o=__t.objs[5];o.name+='x';const a=performance.now();__t.P.record();return performance.now()-a});await W(1500);out.record={ms:+t.toFixed(1),...await prof()};
out.frameMs=await ev(()=>{const a=performance.now();__t.renderer&&0;return 0});out.heapMB=await ev(()=>performance.memory?Math.round(performance.memory.usedJSHeapSize/1e6):null);
console.log(JSON.stringify(out));
await T.b.close();})();
