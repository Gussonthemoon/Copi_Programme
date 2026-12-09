const L=require('./lib.js');
// Dimensions, texts, leaders and measures
(async()=>{const T=await L();const {pg,W,ev,type,ok,objs}=T;await T.fresh();
const sel=async p=>{const [x,y]=await ev(p=>{const r=__t.panes[p].el.getBoundingClientRect();return [r.left+r.width/2,r.bottom-15]},p);await pg.mouse.click(x,y);await W(50);};
await sel('top');
const last=async()=>(await objs()).pop();
const dim=async id=>ev(id=>{const o=__t.objs.find(o=>o.id===id);return {dim:o.dim,type:o.type,n:o.cv.length}},id);
// horizontal: line placed above
await type('Dim');await type('0,0,0');await type('1.25,0.4,0');await type('0.5,0.8,0');await W(150);let o=await last();let h=await T.hint();console.log(h);
ok(o&&(await dim(o.id)).dim.k==='lin'&&/1250/.test(h),'Dim: horizontal 1250');
// vertical: line placed to the side
await type('Dim');await type('0,0,0');await type('1.25,0.4,0');await type('2,0.2,0');await W(150);h=await T.hint();console.log(h);ok(/: 400\b/.test(h),'Dim: vertical 400');
await type('DimAligned');await type('0,0,0');await type('0.3,0.4,0');await type('0,0.5,0');await W(150);h=await T.hint();ok(/: 500\b/.test(h),'DimAligned 500: '+h);
await type('DimAngle');await type('0,0,0');await type('1,0,0');await type('1,1,0');await type('0.5,0.2,0');await W(150);h=await T.hint();ok(/45°/.test(h),'DimAngle 45°: '+h);
await type('Circle');await type('3,0,0');await type('0.25');await W(150);const cid=(await last()).id;
await ev(id=>__t.sel([id]),cid);await type('DimRadius');await type('3.5,0.5,0');await W(150);h=await T.hint();ok(/R250/.test(h),'DimRadius R250: '+h);
await ev(id=>__t.sel([id]),cid);await type('DimDiameter');await type('3.5,-0.5,0');await W(150);h=await T.hint();ok(/Ø500/.test(h),'DimDiameter Ø500: '+h);
await type('Text');await type('0,-1,0');await type('Capot avant');await W(150);o=await last();console.log(JSON.stringify(await dim(o.id)),await T.hint());ok((await dim(o.id)).dim.t==='Capot avant','Text');
await type('Leader');await type('3,0.25,0');await type('3.6,1,0');await type('Rayon 250');await W(150);o=await last();ok((await dim(o.id)).dim.k==='lead','Leader');
// moving a dimension: it is a curve, the gumball and Move work
const before=await ev(id=>__t.objs.find(o=>o.id===id).cv[0].slice(),o.id);await ev(id=>__t.sel([id]),o.id);await type('Move');await type('0,0,0');await type('0,1,0');await W(150);
const after=await ev(id=>__t.objs.find(o=>o.id===id).cv[0].slice(),o.id);ok(Math.abs(after[1]-before[1]-1)<1e-9,'Move moves a leader');
// annotations are not exported as geometry
const st=await ev(()=>{const r=__t.toSTEP('214');return {nc:r.nc,cap:/Capot/.test(JSON.stringify(r))}});console.log(JSON.stringify(st));ok(st.nc===1&&!st.cap,'STEP: dimensions left out (only the circle)');
// curve commands ignore dimensions
ok(await ev(()=>{const o=__t.objs.find(o=>o.dim);return o&&o.type==='curve';}),'stored as annotated curves');
// measures
await type('Distance');await type('0,0,0');await type('0.3,0.4,0');await W(100);ok(/Distance 500 mm/.test(await T.hint()),'Distance');
await type('Angle');await type('0,0,0');await type('1,0,0');await type('0,1,0');await W(100);ok(/Angle 90°/.test(await T.hint()),'Angle');
await ev(id=>__t.sel([id]),cid);await type('Length');await W(100);ok(/Longueur 1570\.8 mm/.test(await T.hint()),'Length of a circle r=0.25: '+await T.hint());
await ev(id=>__t.sel([id]),cid);await type('Radius');await W(100);ok(/Rayon 250 mm/.test(await T.hint()),'Radius');
await type('Plane');await type('0,0,0');await type('2,1,0');await W(150);await type('Area');await W(150);ok(/Aire 2 m²/.test(await T.hint()),'Area 2 m²: '+await T.hint());
await ev(()=>__t.sel([]));await W(100);await pg.keyboard.press('Escape');await type('ZoomExtents');await W(300);
await pg.screenshot({path:__dirname+'/out/DIM1.png'});
// save / undo keep them
const nd=await ev(()=>__t.objs.filter(o=>o.dim).length);console.log('dims',nd);await pg.keyboard.press('Control+z');await W(100);await pg.keyboard.press('Control+y');await W(100);ok(nd===8&&await ev(()=>__t.objs.filter(o=>o.dim).length)===nd,'8 annotations after undo/redo');
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
