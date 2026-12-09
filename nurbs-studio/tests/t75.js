const L=require('./lib.js');
// Perspective view: face views go parallel, orbiting brings the perspective back; panning/zooming does not
(async()=>{const T=await L();const {pg,W,ev,type,ok}=T;await T.fresh();
await type('Sphere');await type('0,0,0');await type('0.5');await W(200);
const persp=()=>ev(()=>__t.panes.persp.cam.isPerspectiveCamera);
const r=await ev(()=>{const r=__t.panes.persp.el.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]});
await pg.mouse.click(r[0],r[1]+80);await W(50);
await pg.keyboard.press('Numpad1');await W(450);ok(!await persp(),'Front from the keypad: parallel');
await pg.mouse.move(r[0],r[1]);await pg.mouse.wheel(0,-200);await W(150);ok(!await persp(),'zooming keeps it parallel');
await pg.mouse.move(r[0]+40,r[1]+60);await pg.mouse.down({button:'right'});for(let i=1;i<=8;i++)await pg.mouse.move(r[0]+40+i*15,r[1]+60);await pg.mouse.up({button:'right'});await W(200);
ok(await persp(),'orbiting away: back to perspective');
// middle-button pan in a parallel face view keeps it parallel
await pg.keyboard.press('Numpad3');await W(450);ok(!await persp(),'Right: parallel');
await pg.mouse.move(r[0]+40,r[1]+60);await pg.mouse.down({button:'middle'});for(let i=1;i<=8;i++)await pg.mouse.move(r[0]+40+i*15,r[1]+60);await pg.mouse.up({button:'middle'});await W(200);
ok(!await persp(),'panning keeps it parallel');console.log(await T.hint());
// the cube does the same
const g=await pg.$('.pane[data-p="persp"] .vcube g[data-v]');const v=await g.evaluate(e=>e.dataset.v);const bb=await g.boundingBox();await pg.mouse.click(bb.x+bb.width/2,bb.y+bb.height/2);await W(450);
ok(!await persp(),'cube face '+v+': parallel');
// a parallel projection chosen with 5 stays when orbiting
await pg.keyboard.press('Numpad5');await W(100);ok(await persp(),'5: perspective');await pg.keyboard.press('Numpad5');await W(100);
await pg.mouse.move(r[0]+40,r[1]+60);await pg.mouse.down({button:'right'});for(let i=1;i<=8;i++)await pg.mouse.move(r[0]+40+i*15,r[1]+60);await pg.mouse.up({button:'right'});await W(200);
ok(!await persp(),'parallel chosen with 5 stays when orbiting');
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
