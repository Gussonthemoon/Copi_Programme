const L=require('./lib.js');
// A surface edge counts as a curve in the building tools (Loft, Sweep, Blend…); a curve lying on the edge: Rhino's selection menu
(async()=>{const T=await L();const {pg,W,ev,type,ok,P,hint}=T;await T.fresh();
await type('Plane');await type('-2,-1,0');await type('2,1.5,0');await W(200);
await type('Line');await type('-2,1.5,0');await type('2,1.5,0');await W(200);await type('SelNone');
const n0=await T.n();
await type('Loft');await W(100);
let [x,y]=await P('top',[0.3,-1,0]);await pg.mouse.move(x,y);await W(60);await pg.mouse.click(x,y);await W(200);
ok(await ev(()=>__t.objs.some(o=>o.tmpEdge)&&__t.selObjs.length===1),'a click on a bare surface edge picks it as a curve');
[x,y]=await P('top',[0.3,1.5,0]);await pg.mouse.click(x,y);await W(200);
const menu=await ev(()=>[...document.querySelectorAll('.selmenu button')].map(b=>b.textContent));console.log(menu);
ok(menu.length===3&&/Courbe/.test(menu[0])&&/Bord de surface/.test(menu[1])&&menu[2]==='Aucun','curve on the edge: the selection menu offers curve, surface edge, none');
await pg.click('.selmenu button:nth-of-type(2)');await W(200);
ok(await ev(()=>__t.selObjs.length===2&&__t.objs.filter(o=>o.tmpEdge).length===2),'« Bord de surface » chosen: the edge, not the curve');
await pg.keyboard.press('Enter');await W(300);await pg.keyboard.press('Enter');await W(300);
const r=await ev(()=>({n:__t.objs.length,tmp:__t.objs.filter(o=>o.tmpEdge).length,last:__t.objs[__t.objs.length-1].type}));console.log(r,await hint());
ok(r.tmp===0&&r.n===n0+1&&r.last==='surface','Loft built from the two edges; the temporary edge curves are gone');
await type('Undo');await W(150);ok(await T.n()===n0,'Ctrl+Z: back, no edge curve left in the scene');
// a curve on the edge, menu → Courbe
await type('Loft');await W(100);[x,y]=await P('top',[0.3,1.5,0]);await pg.mouse.click(x,y);await W(200);await pg.click('.selmenu button:nth-of-type(1)');await W(150);
ok(await ev(()=>__t.selObjs.length===1&&!__t.objs.find(o=>o.id===__t.selObjs[0]).tmpEdge),'« Courbe » chosen: the curve itself');
await pg.keyboard.press('Escape');await W(150);await pg.keyboard.press('Escape');await W(150);
ok(await ev(()=>!__t.objs.some(o=>o.tmpEdge)),'Escape: no edge curve left');
// pick-type input (BlendCrv): a bare edge answers as a curve
await type('BlendCrv');await W(100);[x,y]=await P('top',[1.9,-1,0]);await pg.mouse.click(x,y);await W(200);
ok(/Point 2/.test(await T.prompt()),'BlendCrv: a surface edge is accepted as point 1');
await pg.keyboard.press('Escape');await W(150);await pg.keyboard.press('Escape');await W(150);
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
