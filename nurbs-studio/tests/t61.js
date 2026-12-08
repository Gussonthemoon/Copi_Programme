const L=require('./lib.js');
(async()=>{const T=await L();const {pg,W,ev,type,ok,objs,clk,P}=T;await T.fresh();
const mk=async(pts)=>{await type('Curve');for(const q of pts)await type(q);await pg.keyboard.press('Enter');await W(100);const o=await objs();return o[o.length-1].id;};
// two long wavy rails like the screenshot, a surface lofted between part of them, a cutting curve crossing it
const A=await mk(['-2,-1,0','-1,-1.2,0','0,-0.6,0','1,-1.1,0','2,-0.8,0']);
const B=await mk(['-2,0.6,0','-1,1,0','0,0.8,0','1,0.5,0','2,0.9,0']);
await type('SelNone');await ev(ids=>__t.sel(ids),[A,B]);await type('Loft');await pg.click('#oapply');await W(200);
const S=(await objs()).find(o=>!o.crv).id;
const K=await mk(['-0.6,2,0','-0.3,0,0','-0.5,-2,0']);
await type('Perspective');await W(200);
await type('SelNone');await type('Trim');
// pick the cutter where it is visible
const kq=await ev(id=>__t.crvAt(__t.objs.find(o=>o.id===id),0.9).slice(0,3),K);await clk('persp',kq);await pg.keyboard.press('Enter');await W(100);
const sq=await ev(id=>{const s=__t.objs.find(o=>o.id===id);return __t.srfPt?__t.srfPt(s,0.8,0.5):null},S);console.log('sq',JSON.stringify(sq));
await clk('persp',sq);await W(400);await pg.keyboard.press('Enter');await W(200);
console.log(await T.hint());
const r=await ev(id=>{const s=__t.objs.find(o=>o.id===id);const xs=s.cv.flat().map(q=>q[0]);return [s.cv.length+'x'+s.cv[0].length,(s.trims||[]).length,Math.min(...xs).toFixed(2),Math.max(...xs).toFixed(2)]},S);console.log(JSON.stringify(r));
await ev(id=>__t.sel([id]),S);await type('PointsOn');await W(200);await pg.screenshot({path:__dirname+'/out/U1.png'});
console.log('ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
