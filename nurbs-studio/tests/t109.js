const L=require('./lib.js'),fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
// Light drawing of a big scene (forced here from 100 objects): idle objects keep no meshes of their own (the batch draws
// them), the picture is the same, a click still picks the object under the cursor, and select / delete / undo work as before
(async()=>{const T=await L();const {pg,W,ev,ok}=T;
const scene=path.join(__dirname,'out','batch_scene.json');if(!fs.existsSync(scene))fs.writeFileSync(scene,execFileSync('node',[path.join(__dirname,'perf','gen30.js'),'1.5'],{maxBuffer:1<<28}));
await ev(()=>{__t.P.LITE.min=100;});
await ev(async t=>{await __t.P.loadSceneText('s.json',t,'open');},fs.readFileSync(scene,'utf8'));await W(1800);
const n=await ev(()=>__t.objs.length);console.log('objects',n);
await ev(()=>__t.panes.persp.el.querySelector('span').dispatchEvent(new MouseEvent('dblclick',{bubbles:true})));await W(800);
const clip=await ev(()=>{const r=__t.panes.persp.el.getBoundingClientRect();return {x:r.left+4,y:r.top+30,width:r.width-8,height:r.height-40}});
const shot=async()=>{await ev(()=>__t.P.req());await W(300);return (await pg.screenshot({clip})).toString('base64');};
const diff=(a,b)=>ev(async([a,b])=>{const ld=s=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src='data:image/png;base64,'+s});const [A,B]=await Promise.all([ld(a),ld(b)]);
  const c=document.createElement('canvas');c.width=A.width;c.height=A.height;const x=c.getContext('2d');x.drawImage(A,0,0);const da=x.getImageData(0,0,c.width,c.height).data;x.clearRect(0,0,c.width,c.height);x.drawImage(B,0,0);const db=x.getImageData(0,0,c.width,c.height).data;
  let d=0;for(let i=0;i<da.length;i+=4)if(Math.abs(da[i]-db[i])>48||Math.abs(da[i+1]-db[i+1])>48||Math.abs(da[i+2]-db[i+2])>48)d++;return d/(da.length/4);},[a,b]);
const nl=()=>ev(()=>__t.P.lite.size);
let k=await nl();ok(k>n*0.8,'most objects drawn light ('+k+' of '+n+')');ok(await ev(()=>__t.disp.size)<n*0.2,'few objects keep their own meshes');
// reference: the same scene with every object keeping its meshes (all drawn one by one)
const A=await shot();
await ev(()=>{__t.P.LITE.min=1e9;__t.P.rebuildBatch();});await W(900);ok(await nl()===0,'light drawing off: every object drawn again');
await ev(()=>{for(const p of __t.batch.parts)p.visible=false;for(const L of __t.batch.hid.values())for(const x of L)x.visible=true;});const B=await shot();
await ev(()=>{for(const p of __t.batch.parts)p.visible=true;for(const L of __t.batch.hid.values())for(const x of L)x.visible=false;});
let d=await diff(A,B);console.log('diff',d.toFixed(5));ok(d<0.004,'light picture = objects drawn one by one');
await ev(()=>{__t.P.LITE.min=100;__t.P.rebuildBatch();});await W(900);k=await nl();ok(k>n*0.8,'light again ('+k+')');
// a click picks the surface under the cursor
const tgt=await ev(()=>{const S=__t.objs.filter(o=>o.type==='surface');for(const o of S.slice(40)){const p=__t.srfPt(o,0.5,0.5);const s=__t.scr('persp',p);const r=__t.panes.persp.el.getBoundingClientRect();if(s[0]>r.left+20&&s[0]<r.right-20&&s[1]>r.top+40&&s[1]<r.bottom-20&&__t.P.lite.has(o.id))return {id:o.id,s};}return null;});
ok(!!tgt,'a light surface on screen');
await pg.mouse.click(tgt.s[0],tgt.s[1]);await W(400);const sel=await ev(()=>__t.selObjs.slice());console.log('picked',sel,'want',tgt.id);
ok(sel.length===1,'a click picks one object');
const pid=sel[0];ok(await ev(i=>!__t.P.lite.has(i)&&__t.disp.has(i),pid),'selected: drawn on its own');ok(await ev(()=>__t.P.pickCache.size)>0,'picking built drawings on demand');
// what was picked is what the full drawing picks
await ev(()=>{__t.P.LITE.min=1e9;__t.P.rebuildBatch();});await W(900);await ev(()=>__t.sel([]));await W(300);
await pg.mouse.click(tgt.s[0],tgt.s[1]);await W(400);const sel2=await ev(()=>__t.selObjs.slice());ok(JSON.stringify(sel2)===JSON.stringify(sel),'the same object as with full drawings ('+sel2+')');
await ev(()=>{__t.P.LITE.min=100;__t.sel([]);__t.P.rebuildBatch();});await W(1200);ok(await ev(i=>__t.P.lite.has(i),pid),'deselected: light again');
const C=await shot();d=await diff(A,C);ok(d<0.004,'picture unchanged after select / deselect ('+d.toFixed(5)+')');
// delete then undo
await ev(i=>__t.sel([i]),pid);await W(200);await ev(()=>__t.P.runCmd('Delete'));await W(600);
ok(await ev(i=>!__t.objs.some(o=>o.id===i)&&!__t.P.lite.has(i)&&!__t.disp.has(i)&&!__t.batch.of.has(i),pid),'deleted: no drawing left');
await ev(()=>__t.P.undo());await W(1200);ok(await ev(i=>__t.objs.some(o=>o.id===i)&&(__t.P.lite.has(i)||__t.disp.has(i)),pid),'undo: drawn again');
await ev(()=>__t.sel([]));await W(1200);const D=await shot();d=await diff(A,D);ok(d<0.004,'picture back after undo ('+d.toFixed(5)+')');
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
