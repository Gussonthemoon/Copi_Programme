const L=require('./lib.js');
// Opening a Rhino .3dm (rhino3dm embedded, offline): curves, surfaces, trimmed faces, extrusions, layers, colours, units (mm → m)
(async()=>{const T=await L();const {pg,W,ev,type,ok}=T;await T.fresh();
await type('Open');await pg.setInputFiles('#fileIn',__dirname+'/rhino.3dm');
for(let i=0;i<60&&!/Rhino 3DM/.test(await T.hint());i++)await W(250);
const h=await T.hint();console.log(h);ok(/Rhino 3DM/.test(h),'the .3dm opens and says so');
const r=await ev(()=>__t.objs.map(o=>({t:o.type,n:o.name,tr:(o.trims||[]).length,lay:__t.layers.find(l=>l.id===o.layer)?.name,col:o.colorBy==='object'?o.color:null,b:o.type==='curve'?__t.crvAt(o,0):null,cv:o.cv.length})));console.log(JSON.stringify(r));
const disk=r.find(o=>o.n==='Disque'),circ=r.find(o=>o.n==='Cercle');
ok(disk&&disk.t==='surface'&&disk.tr===1&&disk.lay==='Carrosserie','trimmed plane: one surface with its outer loop, on its layer');
ok(circ&&circ.t==='curve'&&circ.lay==='Courbes'&&circ.col==='#0000ff','circle: a curve, its layer and its own colour');
ok(circ&&Math.abs(circ.b[0]-1.2)<1e-9&&Math.abs(circ.b[1])<1e-9,'millimetres become metres, rational points exact ('+(circ&&circ.b)+')');
ok(r.filter(o=>o.t==='surface').length===5,'extrusion: side and two caps; sphere surface');
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
