const L=require('./lib.js');
// Weight (Poids): the weight of the selected control points, live, exact value, presets, cancel, one undo step
(async()=>{const T=await L();const {pg,W,ev,type,ok,P,hint}=T;await T.fresh();
await type('Plane');await type('0,0,0');await type('2,2,0');await type('SelAll');await type('Weight');await W(200);
ok(/sélectionnez les points/.test(await hint()),'Weight without points: shows the points and asks for them');
let [x,y]=await P('top',[0,0,0]);await pg.mouse.click(x,y);await W(150);await type('Weight');await W(200);
ok(await ev(()=>!!document.querySelector('#wtR')),'Weight window open');
await pg.click('[data-w="5"]');await W(100);const k=()=>ev(()=>__t.objs.find(o=>o.type==='surface').cv[0][0][3]);
ok(Math.abs(await k()-5)<1e-9,'×5 live');await pg.click('#dno');await W(200);ok(await k()===1,'cancel restores');
await type('Weight');await W(200);await pg.fill('#wtN','2.5');await pg.dispatchEvent('#wtN','change');await pg.click('#dok');await W(200);
ok(Math.abs(await k()-2.5)<1e-9,'exact weight 2.5 accepted');await pg.keyboard.press('Control+z');await W(300);ok(await k()===1,'one undo step');
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
