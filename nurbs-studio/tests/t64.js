const L=require('./lib.js');
(async()=>{const T=await L();const {pg,W,ev,type,ok,objs,P}=T;await T.fresh();
const mk=async(pts)=>{await type('Curve');for(const q of pts)await type(q);await pg.keyboard.press('Enter');await W(100);const o=await objs();return o[o.length-1].id;};
const A=await mk(['-1,-1,0','0,-1,0.4','1,-1,0']),B=await mk(['-1,0,0.2','0,0,0.6','1,0,0.2']),C=await mk(['-1,1,0','0,1,0.4','1,1,0']);
await type('SelAll');await type('Loft');await pg.click('#oapply');await W(200);
const S=(await objs()).find(o=>!o.crv).id;
const mid=()=>ev(id=>{const s=__t.objs.find(o=>o.id===id);return __t.srfPt(s,(s.ku[s.pu]+s.ku[s.cv.length])/2,(s.kv[s.pv]+s.kv[s.cv[0].length])/2)[2]},S);
const z0=await mid();
// drag the middle CV of curve B up in Front
await type('SelNone');await ev(id=>__t.sel([id]),B);await type('PointsOn');await type('SelNone');
const q=await ev(id=>__t.objs.find(o=>o.id===id).cv[1].slice(0,3),B);let [x,y]=await P('front',q);
await pg.mouse.move(x,y);await pg.mouse.down();await pg.mouse.move(x,y-50,{steps:6});await W(100);
const zmid=await mid();await pg.mouse.up();await W(300);const z1=await mid();
console.log(z0,zmid,z1);ok(z1>z0+0.05,'surface follows the curve: '+z0.toFixed(3)+' -> '+z1.toFixed(3));ok(zmid>z0+0.02,'live during the drag');
ok(await ev(id=>!!__t.objs.find(o=>o.id===id).hist,S),'history kept');
// undo restores both
await pg.keyboard.press('Control+z');await W(200);ok(Math.abs(await mid()-z0)<1e-9,'undo');
// edit the surface directly -> history ends on next curve change
await type('Redo');await W(100);await type('PointsOff');
await ev(id=>{const s=__t.objs.find(o=>o.id===id);s.cv[1][1][2]+=0.3;__t.refresh?0:0;},S);
await ev(id=>__t.sel([id]),A);await type('Move');await type('0,0,0');await type('0,0,0.1');await W(200);console.log(await T.hint());
ok(await ev(id=>!__t.objs.find(o=>o.id===id).hist,S),'direct edit ends history');
// revolve + sweep + extrude history
await T.fresh();const Rc=await mk(['1,0,0','1.3,0,0.5','1,0,1']);await type('SelNone');await ev(id=>__t.sel([id]),Rc);await type('Revolve');await type('0,0,0');await type('0,0,1');await type('360');await W(200);
const Rv=(await objs()).find(o=>!o.crv).id;const r0=await ev(id=>__t.objs.find(o=>o.id===id).cv[1][0][0],Rv);
await ev(id=>__t.sel([id]),Rc);await type('Scale1D').catch(()=>{});await pg.keyboard.press('Escape');
await ev(id=>__t.sel([id]),Rc);await type('Move');await type('0,0,0');await type('0.2,0,0');await W(200);
const r1=await ev(id=>__t.objs.find(o=>o.id===id).cv[1][0][0],Rv);ok(Math.abs(r1-r0-0.2)<1e-6,'revolve follows: '+r0+' -> '+r1);
// copy of a surface has no history
await ev(id=>__t.sel([id]),Rv);await type('Copy');await type('0,0,0');await type('3,0,0');await pg.keyboard.press('Enter');await W(200);
ok(await ev(()=>__t.objs.filter(o=>o.hist).length)===1,'copy is free');
// sym loft keeps history
await T.fresh();const a1=await mk(['0,0,0','0.5,0,0.2','1,0,0']),a2=await mk(['0,1,-0.2','0.5,1,0','1,1,-0.2']);
await type('SelAll');await type('Loft');await pg.click('#oapply');await W(200);await type('SelLast');await type('Symmetry');await W(200);
const S2=(await objs()).find(o=>!o.crv).id;await ev(id=>__t.sel([id]),a2);await type('Move');await type('0,0,0');await type('0,0,0.2');await W(200);
ok(await ev(id=>!!__t.objs.find(o=>o.id===id).hist,S2),'symmetric loft keeps its history: '+await T.hint());
await type('SelAll');await type('Move');await type('0,0,0');await type('0,2,0');await W(200);ok(await ev(id=>!!__t.objs.find(o=>o.id===id).hist,S2),'moving curves and surface together keeps history');
await ev(id=>__t.sel([id]),a1);await type('Move');await type('0,0,0');await type('0,0,0.1');await W(200);ok(await ev(id=>!!__t.objs.find(o=>o.id===id).hist,S2),'and it still follows');
await ev(id=>__t.sel([id]),S2);await W(200);await pg.screenshot({path:__dirname+'/out/HS1.png'});
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
