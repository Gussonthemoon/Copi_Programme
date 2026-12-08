const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const ctx=await b.newContext({viewport:{width:1440,height:860}});const pg=await ctx.newPage();
const errs=[];pg.on('pageerror',e=>errs.push('ERR '+e.message));
await pg.route("**/*",r=>r.request().url().startsWith("file:")?r.continue():r.abort());
// v1 migration: Y-up scene with a curve point at (1,2,3)
await pg.goto('file:///home/user/Copi_Programme/nurbs-studio/index.html');await pg.waitForTimeout(800);
await pg.evaluate(()=>{localStorage.clear();localStorage.setItem('atelier-nurbs-scene-v1',JSON.stringify({objs:[{id:1,type:'curve',name:'v1',p:1,k:[0,0,1,1],cv:[[0,0,0,1],[1,2,3,1]],color:'#ffd27a',vis:true,sym:false}],nextId:2}));});
await pg.reload();await pg.waitForTimeout(1000);
const W=ms=>pg.waitForTimeout(ms||150), hint=()=>pg.textContent('#hint');
const type=async s=>{await pg.keyboard.type(s);await W(60);}, key=async k=>{await pg.keyboard.press(k);await W(150);};
console.log('migration:', await hint(), JSON.stringify((await pg.evaluate(()=>JSON.parse(localStorage.getItem('atelier-nurbs-scene-v2')))).objs[0].cv[1]));
// car + STEP export / import round trip
await type('New '); await type('CarBase '); await W(500);
await type('Export '); await W(); await pg.selectOption('#o_expFmt','step214'); await pg.click('#oapply'); await W(600);
const step=await pg.inputValue('#mx'); fs.writeFileSync('rt214.step',step); console.log('export:', await pg.textContent('#mp'));
await pg.click('#mclose'); await type('New ');
await pg.setInputFiles('#fileIn','rt214.step'); await W(2500); console.log('open step:', await hint(), await pg.textContent('#selinfo'));
await pg.screenshot({path:__dirname+'/out/n9.png'});
// JSON save/open round trip
const js=await (async()=>{await type('Save ');await W(300);const v=await pg.inputValue('#mx');await pg.click('#mclose');return v;})();
fs.writeFileSync('rt.json',js); await type('New '); await pg.setInputFiles('#fileIn','rt.json'); await W(800); console.log('open json:', await hint(), await pg.textContent('#selinfo'));
// Zebra via command, CurvatureAnalysis with option
await type('Zebra '); await W(400); await pg.screenshot({path:__dirname+'/out/n10.png'}); console.log('zebra:', await hint());
await type('CurvatureAnalysis '); console.log('prompt:', await pg.textContent('#cmdprompt')); await type('m '); await W(400); console.log('curv:', await hint());
await type('Shaded ');
console.log(errs.join('\n')||'no errors');await b.close();})();
