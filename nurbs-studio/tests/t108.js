const L=require('./lib.js'),fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
// No full refresh after an edit: on a scene of several hundred objects, Delete, Hide/Show, Lock/Unlock, a layer toggled and
// undo/redo redraw only the objects concerned (every other object keeps its very drawing), the mesh size set at open does not
// change, and every drawing still matches its object
(async()=>{const T=await L();const {pg,W,ev,ok,type}=T;
const scene=path.join(__dirname,'out','batch_scene.json');if(!fs.existsSync(scene))fs.writeFileSync(scene,execFileSync('node',[path.join(__dirname,'perf','gen30.js'),'1.5'],{maxBuffer:1<<28}));
await ev(async t=>{await __t.P.loadSceneText('s.json',t,'open');},fs.readFileSync(scene,'utf8'));await W(1500);
const n=await ev(()=>__t.objs.length);console.log('objects',n);ok(n>300,'a scene of several hundred objects');
// tag every drawing, then count the drawings that were replaced
const tag=()=>ev(()=>{window.__k=(window.__k||0)+1;for(const g of __t.disp.values())g.userData.tag=window.__k;});
const redrawn=(skip=[])=>ev(skip=>[...__t.disp].filter(([id,g])=>g.userData.tag!==window.__k&&!skip.includes(id)).length,skip);
const good=async m=>{ok(await ev(()=>__t.sigBad().length===0),m+': every drawing matches its object');ok(await ev(()=>__t.objs.every(o=>!__t.shown(o)||__t.disp.has(o.id))),m+': every shown object is drawn');};
const h0=await ev(()=>__t.P.tessH);ok(h0>0,'mesh size set at open');
const ids=await ev(()=>__t.objs.slice(10,15).map(o=>o.id));
await tag();await ev(ids=>__t.sel(ids),ids);await W(100);await tag();
await ev(()=>__t.P.runCmd('Delete'));await W(200);
ok(await ev(ids=>ids.every(id=>!__t.objs.some(o=>o.id===id)&&!__t.disp.has(id)),ids),'Delete: objects and drawings gone');
let r=await redrawn();ok(r===0,'Delete: no other object redrawn ('+r+')');ok(await ev(()=>__t.P.tessH)===h0,'Delete: mesh size unchanged');await good('Delete');
await tag();await ev(()=>__t.P.undo());await W(200);
ok(await ev(ids=>ids.every(id=>__t.objs.some(o=>o.id===id)&&__t.disp.has(id)),ids),'undo: objects back and drawn');
ok(await ev(ids=>JSON.stringify(__t.objs.slice(10,15).map(o=>o.id))===JSON.stringify(ids),ids),'undo: back at their place in the list');
r=await redrawn(ids);ok(r===0,'undo: only the restored objects drawn ('+r+' others)');ok(await ev(()=>__t.P.tessH)===h0,'undo: mesh size unchanged');await good('undo');
await tag();await ev(()=>__t.P.redo());await W(200);r=await redrawn();ok(r===0&&await ev(ids=>ids.every(id=>!__t.disp.has(id)),ids),'redo: deleted again, nothing else redrawn');
await ev(()=>__t.P.undo());await W(100);
// hide / show
await ev(ids=>__t.sel(ids),ids);await tag();await ev(()=>__t.P.runCmd('Hide'));await W(200);
ok(await ev(ids=>ids.every(id=>__t.objs.find(o=>o.id===id).vis===false),ids),'Hide: hidden');r=await redrawn();ok(r<=ids.length,'Hide: only the hidden objects redrawn ('+r+')');await good('Hide');
await tag();await ev(()=>__t.P.runCmd('Show'));await W(200);r=await redrawn();ok(r<=ids.length,'Show: only the shown objects redrawn ('+r+')');await good('Show');
// lock / unlock
await ev(ids=>__t.sel(ids),ids);await tag();await ev(()=>__t.P.runCmd('Lock'));await W(200);r=await redrawn();ok(r<=ids.length,'Lock: only the locked objects redrawn ('+r+')');await good('Lock');
await tag();await ev(()=>__t.P.runCmd('Unlock'));await W(200);r=await redrawn();ok(r<=ids.length,'Unlock: only those redrawn ('+r+')');await good('Unlock');
// a layer hidden: its objects only
await ev(ids=>{document.querySelector('#lyNew').click();const l=__t.layers[__t.layers.length-1];for(const id of ids){const o=__t.objs.find(o=>o.id===id);o.layer=l.id;__t.P.refresh(o);}__t.P.record();},ids);await W(100);
const ly=await ev(()=>{const c=new Map();__t.objs.forEach(o=>c.set(o.layer,(c.get(o.layer)||0)+1));return [...c].sort((a,b)=>a[1]-b[1])[0];});
if(ly&&await ev(()=>__t.layers.length)>1&&ly[0]!==await ev(()=>__t.curLayer)){await tag();await ev(id=>document.querySelector(`#lyrs .ly[data-ly="${id}"] [data-lvis]`).click(),ly[0]);await W(200);
  r=await redrawn();ok(r<=ly[1],'layer hidden: only its objects redrawn ('+r+' of '+ly[1]+')');await good('layer hidden');
  await tag();await ev(()=>__t.P.undo());await W(200);r=await redrawn();ok(r<=ly[1],'undo layer: only its objects redrawn ('+r+')');await good('undo layer');}
else console.log('one layer only: layer case skipped');
ok(await ev(()=>String(__t.hist[__t.hi])===__t.ev('JSON.stringify({v: 3, objs: objs.filter(o => !o.tmpEdge), nextId, layers, curLayer, notes})')),'the current step reads as the full scene');
console.log("FAILS",T.fails());await T.b.close();process.exit(0);})();
