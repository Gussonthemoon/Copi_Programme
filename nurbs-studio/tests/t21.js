const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const ctx=await b.newContext({viewport:{width:1440,height:860}});const pg=await ctx.newPage();
const errs=[];pg.on('pageerror',e=>console.log('ERR '+e.message+' '+(e.stack||'').split('\n')[1]));pg.on('console',m=>{if(m.type()==='error'&&!/ERR_FAILED/.test(m.text()))errs.push('CON '+m.text().slice(0,300))});
await pg.route("**/*",r=>r.request().url().startsWith("file:")?r.continue():r.abort());
await pg.goto('file://'+__dirname+'/dbg.html');await pg.evaluate(()=>localStorage.clear());await pg.reload();await pg.waitForTimeout(1200);
const ev=(f,a)=>pg.evaluate(f,a), hint=()=>ev(()=>document.querySelector('#hint').textContent), dm=()=>ev(()=>Object.values(__t.panes).map(p=>p.id+'='+p.dm).join(' '));
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
// 1. title click opens menu, choose Rendu
await pg.click('.pane[data-p=persp] span'); await pg.waitForTimeout(400);
ok(await ev(()=>!document.querySelector('#vmenu').hidden), 'menu opens on title click');
await pg.screenshot({path:__dirname+'/out/M1.png'});
await pg.click('#vmenu [data-dm=render]'); ok((await dm()).includes('persp=render') && await ev(()=>document.querySelector('#vmenu').hidden), 'menu sets Rendered and closes: '+await dm());
// 2. right-click title on Top -> menu, Escape closes
await pg.click('.pane[data-p=top] span',{button:'right'}); await pg.waitForTimeout(100); ok(await ev(()=>!document.querySelector('#vmenu').hidden), 'right-click opens menu');
await pg.keyboard.press('Escape'); ok(await ev(()=>document.querySelector('#vmenu').hidden), 'Escape closes menu');
// 3. dblclick maximizes without menu
await pg.dblclick('.pane[data-p=front] span'); await pg.waitForTimeout(400);
ok(await ev(()=>document.querySelector('.pane.max')?.dataset.p)==='front' && await ev(()=>document.querySelector('#vmenu').hidden), 'dblclick maximizes, no menu');
await pg.dblclick('.pane[data-p=front] span'); await pg.waitForTimeout(300);
// 4. keyboard shortcuts on active (front now)
await pg.mouse.click(900,300); // focus persp area (click empty -> active persp)
await pg.keyboard.press('Control+Alt+g'); ok((await dm()).includes('persp=ghost'), 'Ctrl+Alt+G ghosted: '+await dm());
await pg.keyboard.press('Control+Alt+x'); ok((await dm()).includes('persp=xray'), 'Ctrl+Alt+X');
await pg.keyboard.press('Control+Alt+w'); ok((await dm()).includes('persp=wire'), 'Ctrl+Alt+W');
await pg.keyboard.press('Control+Alt+s'); ok((await dm()).includes('persp=shade'), 'Ctrl+Alt+S');
// 5. SetDisplayMode typed, all views
await pg.keyboard.type('SetDisplayMode'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(100);
await pg.keyboard.type('ToutesLesVues'); await pg.keyboard.press('Enter'); await pg.keyboard.type('Rendered'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(200);
ok((await dm())==='top=render persp=render front=render right=render', 'SetDisplayMode ToutesLesVues Rendered: '+await dm());
await pg.screenshot({path:__dirname+'/out/M2.png'});
await ev(()=>{for(const p of Object.values(__t.panes)) __t.setPaneMode(p, p.id==='persp'?'shade':'wire');});
// 6. pick in shaded persp: click body
const box=await pg.locator('.pane[data-p=persp]').boundingBox();
await pg.mouse.click(box.x+box.width*0.5, box.y+box.height*0.42); await pg.waitForTimeout(100);
const s1=await ev(()=>__t.selObjs.map(id=>__t.objs.find(o=>o.id===id).name)); ok(s1.includes('Caisse (demi)'), 'click selects body in shaded: '+s1);
// 7. layer bulb hides wheels; undo restores
const roues=await ev(()=>__t.layers.find(l=>l.name==='Roues').id);
await pg.click(`.ly[data-ly="${roues}"] [data-lvis]`); ok(await ev(()=>__t.objs.filter(o=>o.name.startsWith('Roue')).every(o=>!__t.shown(o))), 'bulb hides Roues');
await pg.keyboard.press('Control+z'); ok(await ev(()=>__t.objs.filter(o=>o.name.startsWith('Roue')).every(o=>__t.shown(o))), 'Ctrl+Z shows Roues again');
// 8. lock Caisse -> cannot pick
const caisse=await ev(()=>__t.layers.find(l=>l.name==='Caisse').id);
await pg.click(`.ly[data-ly="${caisse}"] [data-llock]`); await pg.mouse.click(box.x+5,box.y+box.height-5); // deselect
await pg.mouse.click(box.x+box.width*0.5, box.y+box.height*0.42); ok(!(await ev(()=>__t.selObjs.map(id=>__t.objs.find(o=>o.id===id).name))).includes('Caisse (demi)'), 'locked layer not pickable');
await pg.click(`.ly[data-ly="${caisse}"] [data-llock]`);
// 9. hide current layer refused
const cur=await ev(()=>__t.curLayer); await pg.click(`.ly[data-ly="${cur}"] [data-lvis]`); ok(/Impossible de masquer le calque courant/.test(await hint()), 'current layer cannot be hidden');
// 10. make Courbes current, draw a line -> on Courbes by layer
const courbes=await ev(()=>__t.layers.find(l=>l.name==='Courbes').id);
await pg.click(`.ly[data-ly="${courbes}"] [data-lcur]`); ok(await ev(()=>__t.curLayer)===courbes, 'check mark makes Courbes current');
await pg.mouse.click(box.x+5,box.y+box.height-5);
await pg.keyboard.type('Line'); await pg.keyboard.press('Enter'); await pg.keyboard.type('0,0,2'); await pg.keyboard.press('Enter'); await pg.keyboard.type('1,0,2'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(100);
const ln=await ev(()=>{const o=__t.objs[__t.objs.length-1]; return o.name+'@'+__t.layerOf(o).name+'/'+o.colorBy+'/'+__t.dcol(o);}); ok(/Ligne@Courbes\/layer\/#ffd27a/.test(ln), 'new line on current layer by layer colour: '+ln);
// 11. new layer, sublayer, rename, reparent
await pg.click('#lyNew'); const nl=await ev(()=>__t.layers[__t.layers.length-1].name); ok(nl==='Calque 01', 'new layer '+nl);
await pg.fill('#lyName','Vitrage'); await pg.press('#lyName','Enter'); await pg.waitForTimeout(50); ok(await ev(()=>__t.layers.some(l=>l.name==='Vitrage')), 'rename layer');
await pg.click('#lySub'); const sub=await ev(()=>{const l=__t.layers[__t.layers.length-1]; return l.name+' parent '+__t.layers.find(x=>x.id===l.parent)?.name;}); ok(/parent Vitrage/.test(sub), 'sublayer: '+sub);
await pg.selectOption('#lyMat','glass'); ok(await ev(()=>__t.layers[__t.layers.length-1].mat.type)==='glass', 'layer material glass');
// 12. props: select wheel, change colour by object, material chrome, change layer to Vitrage
const w=await ev(()=>__t.objs.find(o=>o.name==='Roue avant D').id); await ev(id=>__t.sel([id]), w);
await pg.selectOption('#pCby','object'); ok(await ev(id=>__t.objs.find(o=>o.id===id).colorBy,w)==='object','colorBy object');
await pg.evaluate(()=>{const i=document.querySelector('#pCol'); i.value='#00aa55'; i.dispatchEvent(new Event('change',{bubbles:true}));}); ok(await ev(id=>__t.dcol(__t.objs.find(o=>o.id===id)),w)==='#00aa55','object colour set');
await pg.selectOption('#pMat','chrome'); ok(await ev(id=>__t.objs.find(o=>o.id===id).rmat?.type,w)==='chrome','object material chrome');
const vit=await ev(()=>__t.layers.find(l=>l.name==='Vitrage').id); await pg.selectOption('#pLay', String(vit)); ok(await ev(id=>__t.layerOf(__t.objs.find(o=>o.id===id)).name,w)==='Vitrage','props change layer');
// 13. ChangeLayer command on two wheels -> Roues
const w2=await ev(()=>__t.objs.filter(o=>o.name.startsWith('Roue arrière')).map(o=>o.id)); await ev(ids=>__t.sel(ids), w2);
await pg.click('#cmdin'); await pg.keyboard.type('ChangeLayer'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(100);
await pg.selectOption('#o_chLayer', String(vit)); await pg.click('#oapply'); ok(await ev(ids=>ids.every(id=>__t.layerOf(__t.objs.find(o=>o.id===id)).name==='Vitrage'), w2), 'ChangeLayer moved 2 wheels');
// 14. SelLayer Vitrage
await pg.click('#cmdin'); await pg.keyboard.type('SelLayer'); await pg.keyboard.press('Enter'); await pg.selectOption('#o_slLayer', String(vit)); await pg.click('#oapply');
ok((await ev(()=>__t.selObjs.length))===3, 'SelLayer selects 3: '+await hint());
// 15. layer colour change by swatch, then undo
const pas=await ev(()=>__t.layers.find(l=>l.name==='Passages de roue').id);
await pg.evaluate(id=>{const i=document.querySelector(`.ly[data-ly="${id}"] [data-lcol]`); i.value='#ff00ff'; i.dispatchEvent(new Event('change',{bubbles:true}));}, pas);
ok(await ev(()=>__t.dcol(__t.objs.find(o=>o.name==='Passage de roue avant')))==='#ff00ff','layer colour drives by-layer objects');
await pg.keyboard.press('Escape'); await pg.mouse.click(box.x+5,box.y+box.height-5); await pg.keyboard.press('Control+z');
ok(await ev(()=>__t.dcol(__t.objs.find(o=>o.name==='Passage de roue avant')))==='#7fd6ff','undo layer colour');
// 16. delete layer Vitrage (with sublayer and 3 objects) -> objects move to current
await pg.click(`.ly[data-ly="${vit}"] .nm`); await pg.click('#lyDel'); const h16=await hint();
ok(!(await ev(()=>__t.layers.some(l=>l.name==='Vitrage'))) && await ev(()=>__t.objs.filter(o=>o.name.startsWith('Roue')).length)===4, 'delete layer keeps objects: '+h16);
await pg.keyboard.press('Control+z'); ok(await ev(()=>__t.layers.some(l=>l.name==='Vitrage')), 'undo delete layer');
await pg.screenshot({path:__dirname+'/out/M3.png'});
// 17. persistence: reload
await pg.reload(); await pg.waitForTimeout(1200);
ok(await ev(()=>__t.layers.some(l=>l.name==='Vitrage') && __t.objs.find(o=>o.name==='Roue avant D').rmat?.type==='chrome'), 'layers & materials persist after reload');
ok((await dm())==='top=wire persp=shade front=wire right=wire', 'view modes persist: '+await dm());
console.log(errs.join('\n')||'no errors');await b.close();})();
