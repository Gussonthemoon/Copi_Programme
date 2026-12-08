const L=require('./lib.js');
(async()=>{const T=await L();const {pg,W,ev,type,ok,objs,clk}=T;await T.fresh();
const mk=async(pts)=>{await type('Curve');for(const q of pts)await type(q);await pg.keyboard.press('Enter');await W(100);const o=await objs();return o[o.length-1].id;};
// curved surface: loft of 3 curves
await mk(['-1,-1,0','0,-1,0.4','1,-1,0']);await mk(['-1,0,0.2','0,0,0.6','1,0,0.2']);await mk(['-1,1,0','0,1,0.4','1,1,0']);
await type('SelAll');await type('Loft');await pg.click('#oapply');await W(200);
let o=await objs();const S=o.find(x=>!x.crv).id;const before=await ev(id=>{const s=__t.objs.find(o=>o.id===id);return JSON.stringify(s.cv);},S);
const K=await mk(['-0.3,-1.6,0','0.2,0,0','-0.1,1.6,0']);     // wavy cut across the whole surface (in Top)
await type('Top');await ev(ids=>__t.sel(ids),[S,K]);await type('Split');await W(500);console.log(await T.hint());
o=await objs();const P=o.filter(x=>!x.crv);console.log(P.map(x=>x.name+' '+x.cvn+' trims '+x.trims).join(' | '));
ok(P.length===2&&P.every(x=>x.trims===0),'both parts untrimmed');
// every CV of each part lies within (roughly) its side of the cut: x range of part CVs
const xr=await ev(([ids,k])=>{const c=__t.objs.find(o=>o.id===k),C=[];for(let i=0;i<=400;i++)C.push(__t.crvAt(c,i/400));
 return ids.map(id=>{const s=__t.objs.find(o=>o.id===id);let best=1e9;for(let e=0;e<4;e++){let m=0;for(const t of [.05,.3,.5,.7,.95]){const q=__t.edgePt(s,e,t);m=Math.max(m,Math.min(...C.map(p=>Math.hypot(p[0]-q[0],p[1]-q[1]))));}best=Math.min(best,m);}return best;});},[P.map(x=>x.id),K]);
console.log(JSON.stringify(xr));ok(xr.every(d=>d<0.01),'each part has an edge on the cut (seen from Top)');
// surface points sit on the original surface: check a few against the old shape (z of original at same x,y)
await type('SelAll');await type('PointsOn');await type('SelNone');await type('Perspective');await type('ZoomExtents');await pg.screenshot({path:__dirname+'/out/SH1.png'});
// corner cut with a closed hole: keeps trim (hole)
await T.fresh();await type('4View');await type('Plane');await type('-1,-1,0');await type('1,1,0');const Pl=(await objs())[0].id;await type('Circle');await type('0,0,0');await type('0.3');const Ci=(await objs())[1].id;
await type('SelNone');await type('Trim');await clk('top',[0.3,0,0]);await pg.keyboard.press('Enter');await W(100);await clk('top',[0,0,0]);await W(300);await pg.keyboard.press('Enter');await W(200);
console.log('hole',await T.hint());o=await objs();ok(o.find(x=>x.id===Pl).trims===1,'hole stays a trim');
// Trim with a line across a plane: kept half untrimmed
await T.fresh();await type('Plane');await type('-1,-1,0');await type('1,1,0');const Q=(await objs())[0].id;await mk(['0.2,-1.5,0','0.2,1.5,0']);
await type('SelNone');await type('Trim');await clk('top',[0.2,1.3,0]);await pg.keyboard.press('Enter');await W(100);await clk('top',[0.6,0,0]);await W(300);await pg.keyboard.press('Enter');await W(200);
console.log('trim',await T.hint());const q=await ev(id=>{const s=__t.objs.find(o=>o.id===id);const xs=s.cv.flat().map(q=>q[0]);return [s.trims?s.trims.length:0,Math.min(...xs),Math.max(...xs)];},Q);
ok(q[0]===0&&Math.abs(q[2]-0.2)<1e-3&&Math.abs(q[1]+1)<1e-6,'trimmed plane rebuilt on x in [-1, 0.2]: '+JSON.stringify(q));
await type('Undo');await W(200);ok(await ev(id=>{const s=__t.objs.find(o=>o.id===id);return Math.max(...s.cv.flat().map(q=>q[0]))>0.9},Q),'undo restores');
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
