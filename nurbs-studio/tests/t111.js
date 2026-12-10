const L=require('./lib.js'),fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
// Opening a big scene by streaming (forced here from 100 kB): the file is read in a worker and drawn by batches; the scene,
// the picture and the first undo step are those of the plain open; selection works during the load, a command that
// changes the scene waits; delete and undo work afterwards
(async()=>{const T=await L();const {pg,W,ev,ok}=T;
const scene=path.join(__dirname,'out','batch_scene.json');if(!fs.existsSync(scene))fs.writeFileSync(scene,execFileSync('node',[path.join(__dirname,'perf','gen30.js'),'1.5'],{maxBuffer:1<<28}));
// a name with braces and quotes in a string, to test the reader's string handling
const d=JSON.parse(fs.readFileSync(scene,'utf8'));d.objs[3].name='a {b} [c] "d" \\ e';const big=path.join(__dirname,'out','stream_scene.json');fs.writeFileSync(big,JSON.stringify(d));
const full=()=>ev(()=>JSON.stringify({objs:__t.objs.filter(o=>!o.tmpEdge),layers:__t.layers,nextId:__t.ev('nextId')}));
const clip=await ev(()=>{const r=__t.panes.persp.el.getBoundingClientRect();return {x:r.left+4,y:r.top+30,width:r.width-8,height:r.height-40}});
const shot=async()=>{await ev(()=>__t.P.req());await W(400);return (await pg.screenshot({clip})).toString('base64');};
const diff=(a,b)=>ev(async([a,b])=>{const ld=s=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src='data:image/png;base64,'+s});const [A,B]=await Promise.all([ld(a),ld(b)]);
  const c=document.createElement('canvas');c.width=A.width;c.height=A.height;const x=c.getContext('2d');x.drawImage(A,0,0);const da=x.getImageData(0,0,c.width,c.height).data;x.clearRect(0,0,c.width,c.height);x.drawImage(B,0,0);const db=x.getImageData(0,0,c.width,c.height).data;
  let d=0;for(let i=0;i<da.length;i+=4)if(Math.abs(da[i]-db[i])>48||Math.abs(da[i+1]-db[i+1])>48||Math.abs(da[i+2]-db[i+2])>48)d++;return d/(da.length/4);},[a,b]);
const until=async f=>{for(let i=0;i<240;i++){if(await ev(f))return true;await W(250);}return false;};
// plain open
await pg.setInputFiles('#fileIn',big);ok(await until(()=>/ouverte/.test(document.querySelector('#hint').textContent)),'plain open');await W(1500);
const A=await full(),PA=await shot();const histA=await ev(()=>String(__t.hist[__t.hi]));
await ev(()=>__t.P.runCmd('New'));await W(800);
// streamed open
await ev(()=>{__t.P.OPEN.stream=1e5;__t.P.OPEN.batch=40;});
await pg.setInputFiles('#fileIn',big);
let sawLoading=false,selDuring=false,blocked=false;
for(let i=0;i<240;i++){const s=await ev(()=>({l:!!__t.P.loading,h:document.querySelector('#hint').textContent,n:__t.disp.size+__t.P.lite.size}));
  if(s.l){sawLoading=true;if(!selDuring&&s.n>0){const sid=await ev(()=>{const o=__t.objs.find(o=>__t.disp.has(o.id)||__t.P.lite.has(o.id));__t.sel([o.id]);return o.id;});selDuring=await ev(()=>__t.selObjs.length===1);
    blocked=await ev(async i=>{const was=!!__t.P.loading;await __t.P.runCmd('Delete');return was&&__t.objs.some(o=>o.id===i);},sid);await ev(()=>__t.sel([]));}}
  if(/ouverte/.test(s.h)&&!s.l)break;await W(50);}
ok(sawLoading,'the open streamed');ok(selDuring,'selection works during the load');ok(blocked,'a changing command waits for the end');
await W(1500);const B=await full();ok(A===B,'the same scene as the plain open');
ok(await ev(()=>__t.objs[3].name)==='a {b} [c] "d" \\ e','a name with braces and quotes read back');
const PB=await shot();const dd=await diff(PA,PB);console.log('diff',dd.toFixed(5));ok(dd<0.004,'the same picture');
console.log(await ev(()=>__t.hist.map(s=>s.ch.length+':'+s.ch.slice(0,3).map(c=>c[0]+(c[1]&&c[2]?'~':'')).join())));ok(await ev(()=>__t.hist.length===1&&__t.hi===0),'one undo step');
ok(await ev(()=>String(__t.hist[__t.hi]))===histA,'the first step reads as the plain open');
// delete then undo
const id=await ev(()=>__t.objs[5].id);await ev(i=>__t.sel([i]),id);await W(200);await ev(()=>__t.P.runCmd('Delete'));await W(500);
ok(await ev(i=>!__t.objs.some(o=>o.id===i),id),'deleted');await ev(()=>__t.P.undo());await W(800);ok(await full()===B,'undo gives back the scene');
// .anurbs: written from the scene, read back the same (scene, picture, one undo step)
const dl=pg.waitForEvent('download');await ev(()=>{__t.P.OPEN.fsa=false;return __t.P.saveBig('scene.anurbs');});const D=await dl;const an=path.join(__dirname,'out','scene.anurbs');await D.saveAs(an);
const sz=fs.statSync(an).size;console.log('anurbs bytes',sz,'json bytes',fs.statSync(big).size);ok(sz>1000&&sz<fs.statSync(big).size,'the .anurbs is smaller than the JSON');
// written to the disk block by block (File System Access, faked here): the same bytes as the download
const fsa=await ev(async()=>{window.showSaveFilePicker=async()=>({name:'x.anurbs',createWritable:async()=>{const parts=[];return {write:async u=>{parts.push(u.slice());},close:async()=>{window.__fsa=new Blob(parts);}};}});
  __t.P.OPEN.fsa=true;await __t.P.saveBig('scene.anurbs');for(let i=0;i<100&&!window.__fsa;i++)await new Promise(r=>setTimeout(r,50));const b=new Uint8Array(await window.__fsa.arrayBuffer());let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s);});
ok(Buffer.from(fsa,'base64').equals(fs.readFileSync(an)),'written block by block: the same file');
const C=await full();await ev(()=>__t.P.runCmd('New'));await W(800);
await pg.setInputFiles('#fileIn',an);ok(await until(()=>/ouverte/.test(document.querySelector('#hint').textContent)&&!__t.P.loading),'the .anurbs opens');await W(1500);
const C2=await full();ok(C2===C,'the same scene read back from .anurbs');if(C2!==C){const a=JSON.parse(C),b=JSON.parse(C2);for(let i=0;i<a.objs.length;i++)if(JSON.stringify(a.objs[i])!==JSON.stringify(b.objs[i])){console.log(JSON.stringify(a.objs[i]).slice(0,300));console.log(JSON.stringify(b.objs[i]).slice(0,300));break;}}
const PC=await shot();const dc=await diff(PA,PC);console.log('diff anurbs',dc.toFixed(5));ok(dc<0.004,'the same picture from .anurbs');
ok(await ev(()=>__t.hist.length===1&&__t.hi===0),'one undo step');
// the autosave of a big scene, by transactions (forced here from 100 kB): read back the same after a reload
await ev(async()=>{__t.P.OPEN.idbChunk=1e5;__t.P.persist();await __t.ev('flushSave')();});const E=await full();
await pg.reload();await W(2500);for(let i=0;i<40&&await ev(()=>__t.objs.length)<100;i++)await W(250);await W(1000);
ok(await full()===E,'the autosave by transactions restores the scene');
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
