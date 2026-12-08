const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const pg=await b.newPage({viewport:{width:1440,height:860}});
const errs=[];pg.on('pageerror',e=>errs.push('ERR '+e.message));
await pg.route("**/*",r=>r.request().url().startsWith("file:")?r.continue():r.abort());
await pg.goto('file:///home/user/Copi_Programme/nurbs-studio/index.html');await pg.waitForTimeout(1200);
const W=ms=>pg.waitForTimeout(ms||150), hint=()=>pg.textContent('#hint'), prompt=()=>pg.textContent('#cmdprompt'), info=()=>pg.textContent('#selinfo');
const type=async s=>{await pg.keyboard.type(s);await W(60);}, key=async k=>{await pg.keyboard.press(k);await W(120);};
const names=()=>pg.$$eval('#outl .it',e=>e.map(x=>x.querySelector('span').textContent+(x.classList.contains('sel')?'*':'')).join(', '));
const scene=()=>pg.evaluate(()=>JSON.parse(localStorage.getItem('atelier-nurbs-scene-v2')));
const log=(...a)=>console.log(...a);
let BB, tp; const scr=(x,y)=>{const s=Math.hypot(BB[1]-BB[0],BB[3]-BB[2],BB[5]-BB[4]),cx=(BB[0]+BB[1])/2,cy=(BB[2]+BB[3])/2,k=tp.height/2/(s*0.62);return [tp.x+tp.width/2+(x-cx)*k, tp.y+tp.height/2-(y-cy)*k];};
tp=await pg.locator('.pane[data-p=top]').boundingBox();
await type('New ');
for (const pts of [['0,0,0','0,1,0.2','0,2,0'],['1,0,0.3','1,1,0.6','1,2,0.3'],['2,0,0','2,1,0.2','2,2,0'],['0,0,0','1,0,0.3','2,0,0'],['0,1,0.2','1,1,0.6','2,1,0.2'],['0,2,0','1,2,0.3','2,2,0']]) { await type('InterpCrv '); for (const q of pts) await type(q+' '); await key('Enter'); }
await type('SelCrv '); await type('NetworkSrf '); await W(800); log('network:', await hint());
let sc=await scene(); const ns=sc.objs.find(o=>o.type==='surface'); log('net cv', ns.cv.length, ns.cv[0].length, 'corner', ns.cv[0][0].map(x=>+x.toFixed(4)), ns.cv.at(-1).at(-1).map(x=>+x.toFixed(4)));
await pg.screenshot({path:__dirname+'/out/n6.png'});
// join exact
await type('New '); await type('Line '); await type('0,0,0 '); await type('1,0,0 '); await type('Curve '); for(const q of ['1,0,0','1.5,0.5,0','2,0,0','3,0.5,0']) await type(q+' '); await key('Enter');
await type('SelAll '); await type('Join '); log('join:', await hint()); sc=await scene(); const jc=sc.objs[0]; log('joined p', jc.p, 'k', jc.k.map(x=>+x.toFixed(3)).join(' '), 'n', jc.cv.length);
// window / crossing on empty start: two lines, select from empty space
await type('New '); await type('Line '); await type('0,0,0 '); await type('1,0,0 '); await type('Line '); await type('0,1,0 '); await type('2,1,0 ');
await type('ZoomExtents '); BB=[0,2,0,1,0,0]; await key('Escape');
// window from (-0.2,1.2) to (1.2,-0.2) left->right: only line 1 fully inside
let a=scr(-0.2,1.2), c=scr(1.2,-0.2); await pg.mouse.move(...a); await pg.mouse.down(); await pg.mouse.move(...c,{steps:4}); await pg.mouse.up(); log('window:', await hint(), await names());
await key('Escape');
await pg.mouse.move(...c); await pg.mouse.down(); await pg.mouse.move(...a,{steps:4}); log('band class:', await pg.$eval('#band',e=>e.className)); await pg.mouse.up(); log('crossing:', await hint(), await names());
// alt drag copy of line 1
await key('Escape'); let p0=scr(0.5,0); await pg.keyboard.down('Alt'); await pg.mouse.move(...p0); await pg.mouse.down(); await pg.mouse.move(p0[0],p0[1]+30,{steps:5}); await pg.mouse.up(); await pg.keyboard.up('Alt'); await W();
log('alt drag:', await hint(), await names());
// Tab direction lock during a Line
await type('Line '); await type('0,0,0 '); let q=scr(1,1); await pg.mouse.move(...q,{steps:3}); await key('Tab'); log('tab:', await hint()); q=scr(1.5,0.2); await pg.mouse.move(...q,{steps:3}); await pg.mouse.click(...q); await W();
sc=await scene(); const tl=sc.objs.at(-1); log('tab line end', tl.cv.at(-1).map(x=>+x.toFixed(3)));
// Ortho with shift: line from origin, click at (1,0.3) with shift -> (1,0,0)
await type('Line '); await type('0,0,0 '); q=scr(1,0.3); await pg.keyboard.down('Shift'); await pg.mouse.move(...q,{steps:2}); await pg.mouse.click(...q); await pg.keyboard.up('Shift'); await W();
sc=await scene(); log('ortho line end', sc.objs.at(-1).cv.at(-1).map(x=>+x.toFixed(3)));
// Ctrl+Shift+click sub-object on line 2
await key('Escape'); q=scr(2,1); await pg.keyboard.down('Control'); await pg.keyboard.down('Shift'); await pg.mouse.click(...q); await pg.keyboard.up('Shift'); await pg.keyboard.up('Control'); await W(); log('subobject:', await info());
// mouse: ctrl+right drag zoom in Top, shift+right pan, right drag in persp rotates
const zoomBefore=await pg.evaluate(()=>0); 
q=scr(1,0.5); await pg.keyboard.down('Control'); await pg.mouse.move(...q); await pg.mouse.down({button:'right'}); await pg.mouse.move(q[0],q[1]+80,{steps:6}); await pg.mouse.up({button:'right'}); await pg.keyboard.up('Control'); await W();
await pg.screenshot({path:__dirname+'/out/n7.png'}); log('ctrl+right done; prompt', await prompt());
await pg.keyboard.down('Shift'); await pg.mouse.move(...q); await pg.mouse.down({button:'right'}); await pg.mouse.move(q[0]+80,q[1],{steps:6}); await pg.mouse.up({button:'right'}); await pg.keyboard.up('Shift'); await W();
await pg.screenshot({path:__dirname+'/out/n8.png'});
console.log(errs.join('\n')||'no errors');await b.close();})();
