const L=require('./lib.js'),fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
// Level of detail of a big scene (forced here from 100 objects): far cells draw coarse meshes, a cell zoomed on gets the
// full mesh (computed in the workers), zooming out frees it; with every cell full the picture is the plain drawing's,
// and picking, delete and undo work as before
(async()=>{const T=await L();const {pg,W,ev,ok}=T;
const scene=path.join(__dirname,'out','batch_scene.json');if(!fs.existsSync(scene))fs.writeFileSync(scene,execFileSync('node',[path.join(__dirname,'perf','gen30.js'),'1.5'],{maxBuffer:1<<28}));
const txt=fs.readFileSync(scene,'utf8');
const open=async()=>{await ev(async t=>{await __t.P.loadSceneText('s.json',t,'open');},txt);await W(1800);};
const idle=async()=>{for(let i=0;i<60;i++){await W(250);if(!await ev(()=>!!__t.P.lodJob||__t.P.batchQ.size>0))return;}};
await ev(()=>{__t.P.LITE.min=100;__t.P.LOD.min=100;});await open();
await ev(()=>__t.panes.persp.el.querySelector('span').dispatchEvent(new MouseEvent('dblclick',{bubbles:true})));await W(800);await idle();
const n=await ev(()=>__t.objs.length);console.log('objects',n);
const st=()=>ev(()=>{const S=__t.objs.filter(o=>o.type==='surface');let c=0,f=0;for(const o of S)if(__t.P.lodOf(o))c++;else f++;
  let v=0;for(const m of __t.batch.parts)if(m.isMesh&&m.geometry.userData.nV)v+=m.geometry.userData.nV;return {c,f,fine:__t.P.tcache.size,coarse:__t.P.tcacheC.size,cells:__t.P.CHUNK.box.size,v};});
let s=await st();console.log('far',JSON.stringify(s));
ok(await ev(()=>__t.P.LOD.on),'LOD on');ok(s.cells>1,'several cells');ok(s.c>s.f,'most surfaces coarse from far');ok(s.fine+s.coarse<n*0.2,'merged surfaces keep no meshes of their own in the cache');
// zoom on one surface: its cell turns full
const id=await ev(()=>{const S=__t.objs.filter(o=>o.type==='surface');return S[Math.floor(S.length/2)].id;});
await ev(i=>{__t.sel([i]);__t.P.runCmd('ZoomSelected');__t.sel([]);},id);await W(300);await idle();await ev(()=>__t.P.req());await idle();
const zf=await ev(i=>__t.P.lodOf(__t.objs.find(o=>o.id===i)),id);ok(zf===0,'zoomed in: the cell is drawn full');

const s2=await st();console.log('near',JSON.stringify(s2));ok(s2.f>s.f,'more full surfaces when zoomed');ok(s2.v>s.v,'more vertices drawn when zoomed ('+s.v+' -> '+s2.v+')');
// pick the zoomed surface at its middle
const p=await ev(i=>{const o=__t.objs.find(o=>o.id===i);return __t.scr('persp',__t.srfPt(o,0.5,0.5));},id);
await pg.mouse.click(p[0],p[1]);await W(400);const sel=await ev(()=>__t.selObjs.slice());ok(sel.length===1,'a click picks one surface ('+sel+')');
await ev(()=>__t.sel([]));await W(300);
// zoom out: the full meshes go
await ev(()=>__t.P.runCmd('ZoomExtents'));await W(300);await idle();await ev(()=>__t.P.req());await idle();
const s3=await st();console.log('out',JSON.stringify(s3));ok(s3.f<=s.f+2,'zoomed out: coarse again');ok(s3.v<=s.v*1.05,'full meshes freed ('+s3.v+')');
// every cell full: the picture is the plain drawing's
const clip=await ev(()=>{const r=__t.panes.persp.el.getBoundingClientRect();return {x:r.left+4,y:r.top+30,width:r.width-8,height:r.height-40}});
const shot=async()=>{await ev(()=>__t.P.req());await W(300);return (await pg.screenshot({clip})).toString('base64');};
const diff=(a,b)=>ev(async([a,b])=>{const ld=s=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src='data:image/png;base64,'+s});const [A,B]=await Promise.all([ld(a),ld(b)]);
  const c=document.createElement('canvas');c.width=A.width;c.height=A.height;const x=c.getContext('2d');x.drawImage(A,0,0);const da=x.getImageData(0,0,c.width,c.height).data;x.clearRect(0,0,c.width,c.height);x.drawImage(B,0,0);const db=x.getImageData(0,0,c.width,c.height).data;
  let d=0;for(let i=0;i<da.length;i+=4)if(Math.abs(da[i]-db[i])>48||Math.abs(da[i+1]-db[i+1])>48||Math.abs(da[i+2]-db[i+2])>48)d++;return d/(da.length/4);},[a,b]);
await ev(()=>{__t.P.LOD.fineAt=-1;__t.P.LOD.coarseAt=-2;__t.P.LOD.sig='';__t.P.req();});await W(300);await idle();await W(300);await idle();
const s4=await st();console.log('all full',JSON.stringify(s4));ok(s4.c===0,'every surface full');
const A=await shot();
await ev(()=>{__t.P.LOD.min=1e9;__t.P.LITE.min=1e9;});await open();await idle();ok(!await ev(()=>__t.P.LOD.on),'LOD off');
const B=await shot();let d=await diff(A,B);console.log('diff',d.toFixed(5));ok(d<0.004,'full cells = the plain drawing');
// delete and undo with LOD on
await ev(()=>{__t.P.LITE.min=100;__t.P.LOD.min=100;__t.P.LOD.fineAt=4;__t.P.LOD.coarseAt=3;});await open();await idle();
await ev(i=>__t.sel([i]),id);await W(200);await ev(()=>__t.P.runCmd('Delete'));await W(600);
ok(await ev(i=>!__t.objs.some(o=>o.id===i)&&!__t.P.lite.has(i)&&!__t.disp.has(i)&&!__t.batch.of.has(i),id),'deleted: no drawing left');
await ev(()=>__t.P.undo());await W(1200);ok(await ev(i=>__t.objs.some(o=>o.id===i)&&(__t.P.lite.has(i)||__t.disp.has(i)),id),'undo: drawn again');
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
