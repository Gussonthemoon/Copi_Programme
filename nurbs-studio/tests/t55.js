const L=require('./lib.js');
(async()=>{const T=await L();const {pg,W}=T;await T.fresh();
for(const [lbl,f] of [['Masquer','F1.png'],['Verrouiller','F2.png']]){const b=await pg.$(`.tb[aria-label="${lbl}"]`);const r=await b.boundingBox();
await pg.mouse.move(r.x+r.width/2,r.y+r.height/2);await pg.mouse.down();await W(600);await pg.mouse.up();await W(200);
await pg.screenshot({path:f,clip:{x:0,y:Math.max(0,r.y-80),width:420,height:200}});await pg.keyboard.press('Escape');await W(100);}
await T.b.close();})();
