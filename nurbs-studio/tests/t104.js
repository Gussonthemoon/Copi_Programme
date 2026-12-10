const L=require('./lib.js'),fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
// Display batching on a scene of several hundred objects: after select / deselect / an edit / undo the merged display is
// the same picture as every object drawn on its own, the parts are kept (only the changed object's range is rewritten,
// no full rebuild) and the number of draw calls stays low.
(async()=>{const T=await L();const {pg,W,ev,ok}=T;
const scene=path.join(__dirname,'out','batch_scene.json');if(!fs.existsSync(scene))fs.writeFileSync(scene,execFileSync('node',[path.join(__dirname,'perf','gen30.js'),'1.5'],{maxBuffer:1<<28}));
await ev(async t=>{await __t.P.loadSceneText('s.json',t,'open');},fs.readFileSync(scene,'utf8'));await W(1500);
const n=await ev(()=>__t.objs.length);console.log('objects',n);
await ev(()=>__t.panes.persp.el.querySelector('span').dispatchEvent(new MouseEvent('dblclick',{bubbles:true})));await W(800);
const clip=await ev(()=>{const r=__t.panes.persp.el.getBoundingClientRect();return {x:r.left+4,y:r.top+30,width:r.width-8,height:r.height-40}});
const shot=async()=>{await ev(()=>__t.P.req());await W(250);return (await pg.screenshot({clip})).toString('base64');};
// pixels that differ by more than 48 in a channel, as a fraction (draw order can change a blended pixel here and there)
const diff=(a,b)=>ev(async([a,b])=>{const ld=s=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src='data:image/png;base64,'+s});const [A,B]=await Promise.all([ld(a),ld(b)]);
  const c=document.createElement('canvas');c.width=A.width;c.height=A.height;const x=c.getContext('2d');x.drawImage(A,0,0);const da=x.getImageData(0,0,c.width,c.height).data;x.clearRect(0,0,c.width,c.height);x.drawImage(B,0,0);const db=x.getImageData(0,0,c.width,c.height).data;
  let d=0;for(let i=0;i<da.length;i+=4)if(Math.abs(da[i]-db[i])>48||Math.abs(da[i+1]-db[i+1])>48||Math.abs(da[i+2]-db[i+2])>48)d++;return d/(da.length/4);},[a,b]);
// reference picture: the batch taken apart (every object draws itself), then the batch back
const same=async(label)=>{const a=await shot();
  await ev(()=>{for(const p of __t.batch.parts)p.visible=false;for(const L of __t.batch.hid.values())for(const x of L)x.visible=true;});const b=await shot();
  await ev(()=>{for(const p of __t.batch.parts)p.visible=true;for(const L of __t.batch.hid.values())for(const x of L)x.visible=false;});
  const d=await diff(a,b);console.log(label,'diff',d.toFixed(5));ok(d<0.004,label+': batched picture = objects drawn one by one');};
const calls=async()=>{await ev(()=>{__t.renderer.info.autoReset=false;__t.renderer.info.reset();window.__f0=__t.renderer.info.render.frame;});await ev(()=>__t.P.req());await W(400);
  return ev(()=>{const r=__t.renderer.info.render;return Math.round(r.calls/Math.max(1,r.frame-__f0));});};
const inBatch=await ev(()=>__t.batch.of.size);ok(inBatch>n*0.8,'most objects drawn from the batch ('+inBatch+')');
const c0=await calls();console.log('draw calls per frame',c0);ok(c0<n/2,'far fewer draw calls than objects');
await same('after load');await ev(()=>{window.__P0=__t.batch.parts.slice();});
// select one surface, then deselect it: it leaves the batch, then comes back by itself, the parts are kept
const id=await ev(()=>__t.objs.filter(o=>o.type==='surface')[40].id);
await ev(i=>__t.sel([i]),id);await W(900);ok(!(await ev(i=>__t.batch.of.has(i),id)),'a selected object is drawn on its own');
await ev(()=>__t.sel([]));await W(900);ok(await ev(i=>__t.batch.of.has(i),id),'deselected: back in the batch');
await same('after select / deselect');
ok(await ev(()=>__P0.every(p=>__t.batch.parts.includes(p))),'no full rebuild: the same parts are kept');
// an edit of one surface, then undo
await ev(i=>{const o=__t.objs.find(o=>o.id===i);o.cv[1][1][2]+=0.6;__t.P.refresh(o);__t.P.record('edit');},id);await W(900);
ok(await ev(i=>__t.batch.of.has(i),id),'edited: back in the batch');await same('after an edit');
await pg.keyboard.press('Control+z');await W(1200);await same('after undo');
const c1=await calls();console.log('draw calls per frame',c1);ok(c1<=c0+12,'draw calls stay low');
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
