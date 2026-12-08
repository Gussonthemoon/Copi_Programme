const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const pg=await b.newPage({viewport:{width:1440,height:860}});
const errs=[];pg.on('pageerror',e=>errs.push('ERR '+e.message));
await pg.route("**/*",r=>r.request().url().startsWith("file:")?r.continue():r.abort());
await pg.goto('file:///home/user/Copi_Programme/nurbs-studio/index.html');await pg.waitForTimeout(1200);
const W=ms=>pg.waitForTimeout(ms||150), hint=()=>pg.textContent('#hint'), prompt=()=>pg.textContent('#cmdprompt'), info=()=>pg.textContent('#selinfo');
const type=async s=>{await pg.keyboard.type(s);await W(50);}, key=async k=>{await pg.keyboard.press(k);await W(120);};
const pane=async id=>(await pg.locator(`.pane[data-p=${id}]`).boundingBox());
const log=(...a)=>console.log(...a);
// Bug 1: New clears the views
await pg.click('body',{position:{x:700,y:845}}); await type('New'); 
log('AC:', (await pg.$$eval('#ac .ac b',e=>e.map(x=>x.textContent))).join(','));
await key('Enter'); await W(300); await pg.screenshot({path:__dirname+'/out/n1.png'}); log('after New:', await info(), '|', await hint());
// Autocomplete list
await type('lo'); log('AC lo:', (await pg.$$eval('#ac .ac b',e=>e.map(x=>x.textContent))).join(',')); await key('Escape');
// Curve by typed coordinates (with Space as Enter)
await type('Curve'); await key('Enter'); log('prompt:', await prompt());
for (const q of ['-1,-1,0','0,-1.3,0','1,-1,0']) { await type(q); await key('Enter'); }
await key('Enter'); log('curve:', await info(), '|', await hint());
await type('curve '); for (const q of ['-1,1,0','0,1.4,0.3','1,1,0']) { await type(q+' '); } await key('Enter'); log('curve2:', await info());
// Loft with window selection in Top (drag left->right over everything)
let t=await pane('top'); await type('ZoomExtents '); 
await pg.mouse.move(t.x+5,t.y+30); await pg.mouse.down(); await pg.mouse.move(t.x+t.width-5,t.y+t.height-5,{steps:5}); await pg.mouse.up(); log('window sel:', await info(), await hint());
await type('Loft'); await key('Enter'); const ob=await pg.locator('#opts').boundingBox(); log('opts box', JSON.stringify(ob), 'visible', await pg.isVisible('#opts'));
await pg.screenshot({path:__dirname+'/out/n2.png'});
await key('Enter'); log('loft:', await info(), await hint(), 'opts visible', await pg.isVisible('#opts'));
// Right click repeats last command (Loft) -> needs selection: currently the loft surface selected -> asks
// Plane by typed corners, then circle, then Trim clicking the center (inside circle)
await type('New '); await type('Plane '); await type('-1,-1,0 '); await type('1,1,0 '); log('plane:', await info(), await hint());
await type('Circle '); await type('0,0,0 '); await type('0.4 '); log('circle:', await info(), await hint());
await type('ZoomExtents '); t=await pane('top');
await type('Trim '); log('trim prompt:', await prompt());
await pg.mouse.click(t.x+t.width/2, t.y+t.height/2); await W(300); log('after click:', await prompt(), '|', await hint());
await key('Enter'); await W(200); await pg.screenshot({path:__dirname+'/out/n3.png'});
// Split with a line
await type('Undo '); await type('SelNone ');
await type('Line '); await type('-2,0.3,0 '); await type('2,0.5,0 ');
log('line:', await info());
// select the plane by clicking near its corner in top
await pg.mouse.click(t.x+t.width/2+ t.height*0.2, t.y+t.height/2+t.height*0.25); await W(200); log('click sel:', await info());
await pg.keyboard.down('Shift'); await pg.mouse.click(t.x+t.width/2+5, t.y+t.height/2 - t.height*0.4*(0.4/1.0)); await pg.keyboard.up('Shift'); await W(200); log('shift sel:', await info());
await type('Split '); await W(300); log('split:', await info(), await hint());
await pg.screenshot({path:__dirname+'/out/n4.png'});
console.log(errs.join('\n')||'no errors');await b.close();})();
