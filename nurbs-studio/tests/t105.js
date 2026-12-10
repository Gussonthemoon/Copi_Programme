const L=require('./lib.js');
// Undo steps by object: every Ctrl+Z / Ctrl+Y gives back exactly the scene recorded (compared with a full JSON of the scene),
// edits made without a redraw (rename) are kept, and the autosave (IndexedDB, localStorage on page close) survives a reload
(async()=>{const T=await L();const {pg,W,ev,type,ok}=T;
const full=()=>ev(()=>JSON.stringify({objs:__t.objs.filter(o=>!o.tmpEdge),layers:__t.layers}));
const S=[await full()];
await type('Plane');await type('0,0,0');await type('2,2,0');await W(100);S.push(await full());
await ev(()=>{const o=__t.objs[__t.objs.length-1];__t.sel([o.id]);});await type('Move');await type('0,0,0');await type('0,0,1');await W(150);S.push(await full());
await ev(()=>{const o=__t.objs[0];o.name='Renommé sans redessin';__t.P.record();});S.push(await full());
await ev(()=>{const o=__t.objs[__t.objs.length-1];o.cv[1][1][2]+=0.5;__t.P.refresh(o);__t.P.record();});S.push(await full());
await ev(()=>__t.sel([]));await type('Delete');await ev(()=>{__t.sel([__t.objs[2].id]);});await type('Delete');await W(100);S.push(await full());
ok(await ev(()=>String(__t.hist[__t.hi])===__t.ev('JSON.stringify({v: 3, objs: objs.filter(o => !o.tmpEdge), nextId, layers, curLayer, notes})')),'the current step reads as the full scene JSON (the format saved before)');
for(let i=S.length-2;i>=0;i--){await ev(()=>__t.P.undo());{const f=await full();if(f!==S[i]){const a=JSON.parse(f),b=JSON.parse(S[i]);console.log('n',a.objs.length,b.objs.length,a.objs.filter((o,k)=>JSON.stringify(o)!==JSON.stringify(b.objs[k])).map(o=>o.id+':'+o.name).slice(0,5), JSON.stringify(a.layers)===JSON.stringify(b.layers));}ok(f===S[i],'undo back to step '+i);}}
for(let i=1;i<S.length;i++){await ev(()=>__t.P.redo());ok(await full()===S[i],'redo to step '+i);}
ok(await ev(()=>__t.objs.every(o=>__t.disp.has(o.id))),'every object is drawn after undo/redo');
ok(await ev(()=>{const o=__t.objs[__t.objs.length-1];return __t.sigBad().length===0}),'every drawing matches its object');
await ev(()=>__t.P.undo());const before=await full();
await pg.reload();await W(1500);ok(await full()===before,'the scene comes back after a reload (saved on page close)');
await W(2600);ok(await ev(()=>localStorage.getItem('atelier-nurbs-scene-v2')),'marker or scene in localStorage');
await ev(()=>{__t.objs[0].name='IDB';__t.P.refresh(__t.objs[0]);__t.P.record();});await W(2600);
ok(await ev(()=>localStorage.getItem('atelier-nurbs-scene-v2')==='idb2'),'autosave went to IndexedDB after 2 s');const b2=await full();
await ev(()=>window.dispatchEvent(new Event('noop')));await pg.goto(pg.url());await W(1500);ok(await full()===b2,'scene read back from IndexedDB');
console.log("FAILS",T.fails());await T.b.close();process.exit(0);})();
