const L=require('./lib.js');const fs=require('fs');const {execSync}=require('child_process');
// Make2D: views with hidden lines, dimensions, title block; PDF / AI / SVG
(async()=>{const T=await L();const {pg,W,ev,type,ok}=T;await T.fresh();
await type('Plane');await type('-1,-1,0');await type('1,1,0');await W(100);
await type('Sphere');await type('0,0,0.5');await type('0.4');await W(200);
const sel=async p=>{const [x,y]=await ev(p=>{const r=__t.panes[p].el.getBoundingClientRect();return [r.left+r.width/2,r.bottom-15]},p);await pg.mouse.click(x,y);await W(50);};
await sel('top');await type('Dim');await type('-1,-1,0');await type('1,-1,0');await type('0,-1.3,0');await W(150);
await ev(()=>__t.sel([]));await type('Make2D');await W(150);
ok(await ev(()=>!!document.querySelector('#oapply')),'Make2D: options card');
const t0=Date.now();await pg.click('#oapply');await W(1500);
ok(await ev(()=>document.querySelector('#modal').classList.contains('show')&&!!document.querySelector('#mk .sheet svg')),'sheet preview shown');console.log(await T.hint(),Date.now()-t0,'ms');
const svg=await ev(()=>document.querySelector('#mk .sheet').innerHTML);
ok(/stroke-dasharray/.test(svg),'hidden lines dashed (plane edges under the sphere, sphere back)');
ok(/>2000</.test(svg),'dimension 2000 in the top view');ok(/DESSUS/.test(svg)&&/FACE/.test(svg)&&/PERSPECTIVE/.test(svg),'view labels');ok(/Échelle 1:/.test(svg),'title block with scale');
ok(/#123f7a/.test(svg),'blueprint background');
// PDF bytes: valid for a PDF reader
const b=await ev(()=>{const sh=__t.make2D(__t.objs,{layout:'4',paper:'A3',style:'blue',hidden:'dash',dims:true,title:'Capot – essai'});sh.title='Capot – essai';return Array.from(__t.sheetPDF(sh));});
fs.writeFileSync(__dirname+'/out/plan.pdf',Buffer.from(b));
const info=execSync('pdfinfo '+__dirname+'/out/plan.pdf').toString();console.log(info.split('\n').filter(l=>/Pages|Page size|Title/.test(l)).join(' | '));
ok(/Pages:\s+1/.test(info)&&/1190\.55 x 841\.89/.test(info),'PDF: one A3 landscape page');
const txt=execSync('pdftotext '+__dirname+'/out/plan.pdf -').toString();ok(/2000/.test(txt)&&/DESSUS/.test(txt)&&/Échelle/.test(txt),'PDF texts readable: '+txt.replace(/\s+/g,' ').slice(0,80));
// white style, active view only
const s2=await ev(()=>{const sh=__t.make2D(__t.objs,{layout:'active',paper:'A4',style:'white',hidden:'off',dims:false});return {n:sh.n,svg:__t.sheetSVG(sh).length,bg:__t.sheetSVG(sh).includes('#123f7a')};});
ok(s2.n.hid===0&&!s2.bg&&s2.n.vis>0,'classic white sheet, hidden lines off');
await pg.screenshot({path:__dirname+'/out/M2D1.png'});
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
