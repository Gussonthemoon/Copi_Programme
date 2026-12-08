const L=require('./lib.js');
(async()=>{const T=await L();const {pg,W,ev,type,ok,objs}=T;await T.fresh();
const mk=async(pts)=>{await type('Curve');for(const q of pts)await type(q);await pg.keyboard.press('Enter');await W(100);const o=await objs();return o[o.length-1].id;};
await mk(['-1,-1,0','0,-1,0.4','1,-1,0']);await mk(['-1,0,0.2','0,0,0.6','1,0,0.2']);await mk(['-1,1,0','0,1,0.4','1,1,0']);
await type('SelAll');await type('Loft');await pg.click('#oapply');await W(200);
const S=(await objs()).find(o=>!o.crv).id;
const samp=id=>ev(id=>{const s=__t.objs.find(o=>o.id===id);const r=[];for(let i=0;i<=6;i++)for(let j=0;j<=6;j++)r.push(__t.srfPt(s,s.ku[s.pu]+(s.ku[s.cv.length]-s.ku[s.pu])*i/6,s.kv[s.pv]+(s.kv[s.cv[0].length]-s.kv[s.pv])*j/6));return r;},id);
const a=await samp(S);
await ev(id=>__t.sel([id]),S);await type('Densifier');await W(150);await pg.click('#oapply');await W(200);console.log(await T.hint());
const b=await samp(S);let d=0;a.forEach((p,i)=>d=Math.max(d,Math.hypot(p[0]-b[i][0],p[1]-b[i][1],p[2]-b[i][2])));
const n=(await objs()).find(o=>o.id===S).cvn;ok(n!=='3x3','more points: '+n);ok(d<1e-9,'same shape: '+d);
await pg.selectOption('#o_refDir','u').catch(()=>{});
// curve, x3, Ctrl+Z
const C=(await objs()).find(o=>o.crv).id;await ev(id=>__t.sel([id]),C);await type('Refine');await W(150);await pg.selectOption('#o_refN','3');await pg.click('#oapply');await W(200);console.log(await T.hint());
await pg.keyboard.press('Control+z');await W(200);ok((await objs()).find(o=>o.id===C).cvn===3,'undo');
await type('SelAll');await type('PointsOn');await type('SelNone');await type('Perspective');await type('ZoomExtents');await pg.screenshot({path:__dirname+'/out/RF1.png'});
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
