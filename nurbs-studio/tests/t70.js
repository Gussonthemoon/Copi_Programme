const L=require('./lib.js');
// ViewCube and numeric keypad
(async()=>{const T=await L();const {pg,W,ev,type,ok}=T;await T.fresh();
await type('Sphere');await type('0,0,0');await type('0.5');await W(200);
ok(await ev(()=>document.querySelectorAll('.vcube').length)===4,'a cube in every view');
const dir=p=>ev(p=>{const c=__t.panes[p].cam,t=__t.panes[p].ctl.target;const d=c.position.clone().sub(t).normalize();return [d.x,d.y,d.z].map(x=>+x.toFixed(3))},p);
const sel=async p=>{const [x,y]=await ev(p=>{const r=__t.panes[p].el.getBoundingClientRect();return [r.left+r.width/2,r.bottom-15]},p);await pg.mouse.click(x,y);await W(50);};
await sel('persp');await pg.keyboard.press('Numpad7');await W(400);let d=await dir('persp');console.log('7',d);ok(d[2]>0.99,'Numpad7: Perspective looks from the top');
await pg.keyboard.press('Numpad1');await W(400);d=await dir('persp');ok(d[1]<-0.99,'Numpad1: from the front '+d);
await pg.keyboard.press('Numpad3');await W(400);d=await dir('persp');ok(d[0]>0.99,'Numpad3: from the right '+d);
await pg.keyboard.press('Numpad9');await W(400);d=await dir('persp');ok(d[0]<-0.99,'Numpad9: the other side '+d);
await pg.keyboard.press('Control+Numpad7');await W(400);d=await dir('persp');ok(d[2]<-0.99,'Ctrl+Numpad7: from below '+d);
ok(await ev(()=>!__t.panes.persp.cam.isPerspectiveCamera),'face view in Perspective: parallel projection');
await pg.keyboard.press('Numpad5');await W(200);ok(await ev(()=>__t.panes.persp.cam.isPerspectiveCamera),'Numpad5: perspective');
await pg.keyboard.press('Numpad5');await W(200);ok(await ev(()=>!__t.panes.persp.cam.isPerspectiveCamera),'Numpad5 again: parallel');
await pg.keyboard.press('Numpad5');await W(200);
// cube click in the Top view: becomes Front with its construction plane
await pg.keyboard.press('Numpad3');await W(400);
const face=await ev(()=>{const g=__t.panes.top.el.querySelector('.vcube g[data-v]');return g&&g.dataset.v;});console.log('top cube face',face);
await ev(()=>{const r=__t.panes.top.el.getBoundingClientRect();});
const g=await pg.$('.pane[data-p="top"] .vcube g[data-v="top"]');const bb=await g.boundingBox();await pg.mouse.click(bb.x+bb.width/2,bb.y+bb.height/2);await W(200);
ok(await ev(()=>__t.panes.top.name)==='Top','click on DESSUS keeps Top');
await sel('top');await pg.keyboard.press('Numpad1');await W(200);
let st=await ev(()=>({n:__t.panes.top.n,name:__t.panes.top.name,lab:__t.panes.top.el.querySelector('span').textContent}));console.log(JSON.stringify(st));
ok(st.name==='Front'&&st.n[1]===-1&&/Front/.test(st.lab),'Top view turned into Front, with its construction plane');
await pg.keyboard.press('Control+Numpad1');await W(200);ok(await ev(()=>__t.panes.top.name)==='Back','Ctrl+1: Back');
await pg.keyboard.press('Numpad9');await W(200);ok(await ev(()=>__t.panes.top.name)==='Front','9: back to Front');
await pg.keyboard.press('Numpad7');await W(200);
// typing a number in a prompt still types digits
await type('Circle');await type('0,0,0');await pg.keyboard.press('Numpad3');await W(100);ok(await ev(()=>__t.panes.top.name)==='Top','numpad does not change the view while a value is asked');
await pg.keyboard.press('Escape');await pg.keyboard.press('Escape');
await pg.screenshot({path:__dirname+'/out/VC1.png'});
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
