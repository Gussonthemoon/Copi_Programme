const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const pg=await b.newPage({viewport:{width:1440,height:860}});
const errs=[];pg.on('pageerror',e=>errs.push('ERR '+e.message));
await pg.route("**/*",r=>r.request().url().startsWith("file:")?r.continue():r.abort());
await pg.goto('file:///home/user/Copi_Programme/nurbs-studio/index.html');await pg.waitForTimeout(1200);
const W=ms=>pg.waitForTimeout(ms||150), hint=()=>pg.textContent('#hint'), prompt=()=>pg.textContent('#cmdprompt'), info=()=>pg.textContent('#selinfo');
const type=async s=>{await pg.keyboard.type(s);await W(60);}, key=async k=>{await pg.keyboard.press(k);await W(120);};
const names=()=>pg.$$eval('#outl .it',e=>e.map(x=>x.querySelector('span').textContent+(x.classList.contains('sel')?'*':'')).join(', '));
const log=(...a)=>console.log(...a);
// bbox helper for top-view coordinates: [xmin,xmax,ymin,ymax,zmin,zmax]
let BB, tp; const scr=(x,y)=>{const s=Math.hypot(BB[1]-BB[0],BB[3]-BB[2],BB[5]-BB[4]),cx=(BB[0]+BB[1])/2,cy=(BB[2]+BB[3])/2,k=tp.height/2/(s*0.62);return [tp.x+tp.width/2+(x-cx)*k, tp.y+tp.height/2-(y-cy)*k];};
await type('New ');
// --- NetworkSrf: 3 x 3 curves crossing
await type('InterpCrv '); for(const q of ['0,0,0','0,1,0.2','0,2,0']) await type(q+' '); await key('Enter');
await type('InterpCrv '); for(const q of ['1,0,0.3','1,1,0.6','1,2,0.3']) await type(q+' '); await key('Enter');
await type('InterpCrv '); for(const q of ['2,0,0','2,1,0.2','2,2,0']) await type(q+' '); await key('Enter');
await type('InterpCrv '); for(const q of ['0,0,0','1,0,0.3','2,0,0']) await type(q+' '); await key('Enter');
await type('InterpCrv '); for(const q of ['0,1,0.2','1,1,0.6','2,1,0.2']) await type(q+' '); await key('Enter');
await type('InterpCrv '); for(const q of ['0,2,0','1,2,0.3','2,2,0']) await type(q+' '); await key('Enter');
await type('SelCrv '); await type('NetworkSrf '); await W(800); log('network:', await hint());
// --- Join: two lines then curve
await type('New '); await type('Line '); await type('0,0,0 '); await type('1,0,0 '); await type('Curve '); for(const q of ['1,0,0','1.5,0.5,0','2,0,0','3,0.5,0']) await type(q+' '); await key('Enter');
await type('SelAll '); await type('Join '); log('join:', await hint(), await names());
// --- Move / Rotate / Scale / Copy / Mirror with typed input on the joined curve
await type('Move '); log(await prompt()); await type('0,0,0 '); await type('0,1,0 '); log('move:', await hint());
await type('Rotate '); await type('0,1,0 '); await type('90 '); log('rotate:', await hint());
await type('Scale '); await type('0,1,0 '); await type('2 '); log('scale:', await hint());
await type('Copy '); await type('0,0,0 '); await type('5,0,0 '); await type('10,0,0 '); await key('Enter'); log('copy:', await hint(), await info());
await type('Mirror '); await type('0,-5,0 '); await type('0,5,0 '); log('mirror:', await hint(), await info());
// right click = Enter (repeat last command Mirror) -> mirror needs pick; press Esc
let t=await pg.locator('.pane[data-p=top]').boundingBox(); tp=t;
await pg.mouse.click(t.x+t.width/2,t.y+t.height/2,{button:'right'}); await W(); log('right click repeat prompt:', await prompt()); await key('Escape'); log('after esc:', await prompt());
// --- BlendSrf between 2 planes
await type('New '); await type('Plane '); await type('0,0,0 '); await type('1,1,0 '); await type('Plane '); await type('1.5,0,0.3 '); await type('2.5,1,0.3 ');
await type('SelSrf '); await type('BlendSrf '); log('blend:', await hint(), await names());
// --- Split plane by an open line, then crossing selection
await type('New '); await type('Plane '); await type('0,0,0 '); await type('2,2,0 '); await type('Line '); await type('-1,0.8,0 '); await type('3,1.2,0 ');
await type('SelAll '); await type('Split '); await W(300); log('split:', await hint(), await names());
await type('ZoomExtents '); BB=[-1,3,0,2,0,0];
await key('Escape'); // deselect
// crossing (right->left) over the small region around the line only
let [x1,y1]=scr(1.6,1.1),[x2,y2]=scr(1.4,0.95); await pg.mouse.move(x1,y1); await pg.mouse.down(); await pg.mouse.move(x2,y2,{steps:4}); await pg.mouse.up(); log('crossing:', await hint());
await key('Escape');
[x1,y1]=scr(1.6,1.1); [x2,y2]=scr(1.4,0.95); await pg.mouse.move(x2,y2); await pg.mouse.down(); await pg.mouse.move(x1,y1,{steps:4}); await pg.mouse.up(); log('window small:', await hint());
await pg.screenshot({path:__dirname+'/out/n5.png'});
// --- click select + shift/ctrl
await key('Escape'); let [cx,cy]=scr(0.3,0.3); await pg.mouse.click(cx,cy); await W(); log('click:', await names());
[cx,cy]=scr(1.7,1.8); await pg.keyboard.down('Shift'); await pg.mouse.click(cx,cy); await pg.keyboard.up('Shift'); await W(); log('shift add:', await names());
await pg.keyboard.down('Control'); await pg.mouse.click(cx,cy); await pg.keyboard.up('Control'); await W(); log('ctrl remove:', await names());
// --- drag object, Alt+drag copy
const n0=await info(); [cx,cy]=scr(0.3,0.3); await pg.mouse.move(cx,cy); await pg.mouse.down(); await pg.mouse.move(cx+40,cy,{steps:5}); await pg.mouse.up(); await W(); log('drag:', await hint(), await info());
[cx,cy]=scr(0.5,0.3); await pg.keyboard.down('Alt'); await pg.mouse.move(cx,cy); await pg.mouse.down(); await pg.mouse.move(cx,cy+60,{steps:5}); await pg.mouse.up(); await pg.keyboard.up('Alt'); await W(); log('alt drag:', await hint(), await info());
// --- keyboard: Ctrl+H, Ctrl+Alt+H, Ctrl+L, Ctrl+G, Ctrl+C/V, F10/F11, Ctrl+F1, Alt+arrows
await key('Control+h'); log('ctrl+h:', await hint());
await key('Control+Alt+h'); log('ctrl+alt+h:', await hint());
await key('Control+a'); await key('Control+g'); log('ctrl+g:', await hint(), await names());
await key('Control+c'); await key('Control+v'); log('ctrl+c/v:', await hint(), await info());
await key('Control+z'); log('undo:', await hint(), await info());
await key('Escape'); await pg.mouse.click(...scr(0.3,0.3)); await W(); log('click group:', await info());
await key('Control+l'); log('ctrl+l:', await hint(), await names());
await key('Control+Alt+l'); log('ctrl+alt+l:', await hint());
await pg.mouse.click(...scr(0.3,0.3)); await key('F10'); log('F10:', await hint(), await info());
await key('Alt+ArrowRight'); await W(500); log('alt+arrow:', await hint());
await key('F11'); log('F11:', await hint());
await key('Control+F1'); log('ctrl+F1 single?', await pg.$eval('#panes',e=>e.className), await pg.$eval('.pane.max',e=>e.dataset.p).catch(()=>'-'));
await key('Control+F1'); log('ctrl+F1 again:', await pg.$eval('#panes',e=>e.className));
await key('F8'); log('F8:', await hint()); await key('F8');
await key('F1'); log('help shown:', await pg.isVisible('#modal'), (await pg.$$('#mk h4')).length); await key('Escape');
console.log(errs.join('\n')||'no errors');await b.close();})();
