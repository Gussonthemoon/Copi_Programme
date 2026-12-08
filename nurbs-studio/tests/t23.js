const {chromium}=require('playwright'); const fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const pg=await b.newPage({viewport:{width:1440,height:860}});
pg.on('pageerror',e=>console.log('ERR '+e.message));
await pg.route("**/*",r=>r.request().url().startsWith("file:")?r.continue():r.abort());
await pg.goto('file://'+__dirname+'/dbg.html');await pg.evaluate(()=>localStorage.clear());await pg.reload();await pg.waitForTimeout(1200);
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
// give one wheel its own colour and a sublayer to test paths
await pg.evaluate(()=>{const w=__t.objs.find(o=>o.name==='Roue avant D'); w.colorBy='object'; w.color='#11aa66';});
const st=await pg.evaluate(()=>__t.toSTEP('214',true)); fs.writeFileSync('lay214.step', st.text);
console.log('STEP', st.nf, st.nt, st.nc, 'layers', st.nl);
const st3=await pg.evaluate(()=>__t.toSTEP('203',true)); fs.writeFileSync('lay203.step', st3.text);
ok(!/STYLED_ITEM|PRESENTATION_LAYER/.test(st3.text), 'AP203 has no presentation entities');
fs.writeFileSync('lay.igs', await pg.evaluate(()=>__t.toIGES())); fs.writeFileSync('lay.obj', await pg.evaluate(()=>__t.toOBJ()));
// re-import STEP through the real file input (open mode)
await pg.evaluate(()=>__t.runCmd('Open'));
await pg.setInputFiles('#fileIn', 'lay214.step'); await pg.waitForTimeout(2500);
const r=await pg.evaluate(()=>({layers:__t.layers.map(l=>l.name+':'+l.color), objs:__t.objs.map(o=>o.name+'@'+__t.layerOf(o).name+'/'+o.colorBy+'/'+__t.dcol(o)), hint:document.querySelector('#hint').textContent}));
console.log(JSON.stringify(r,null,1));
ok(r.objs.some(s=>/Roue avant D@Roues\/object\/#11aa66/.test(s)) && r.objs.some(s=>/Caisse \(demi\)@Caisse\/layer\/#b8302c/.test(s)) && r.objs.some(s=>/Ligne de caisse@Courbes\/layer\/#ffd27a/.test(s)), 'STEP round trip keeps layers & colours');
// old-format JSON (v2, no layers) opens with colours kept per object
const old={app:'atelier-nurbs',v:2,nextId:3,objs:[{id:1,type:'curve',name:'Vieille',p:1,k:[0,0,1,1],cv:[[0,0,0,1],[1,0,0,1]],color:'#123456',vis:true,sym:false}]};
fs.writeFileSync('old.json', JSON.stringify(old));
await pg.evaluate(()=>__t.runCmd('Open')); await pg.setInputFiles('#fileIn','old.json'); await pg.waitForTimeout(800);
const r2=await pg.evaluate(()=>({layers:__t.layers.map(l=>l.name), o:__t.objs.map(o=>o.name+'@'+__t.layerOf(o).name+'/'+o.colorBy+'/'+__t.dcol(o))}));
ok(r2.layers.join()==='Défaut' && r2.o[0]==='Vieille@Défaut/object/#123456', 'v2 JSON opens on Défaut with its own colour '+JSON.stringify(r2));
// import (merge) a v3 JSON with layers
const v3=JSON.parse(await pg.evaluate(()=>{ return JSON.stringify({v:3,objs:[{id:5,type:'curve',name:'Neuve',p:1,k:[0,0,1,1],cv:[[0,0,0,1],[1,1,0,1]],color:'#ffffff',colorBy:'layer',layer:2,vis:true}],layers:[{id:1,name:'Ext',color:'#ff0000',vis:true,lock:false,parent:null,mat:{type:'paint',color:''}},{id:2,name:'Int',color:'#00ff00',vis:true,lock:false,parent:1,mat:{type:'plastic',color:''}}],curLayer:1}); }));
fs.writeFileSync('v3.json', JSON.stringify(v3));
await pg.evaluate(()=>__t.runCmd('Import')); await pg.click('#oapply'); await pg.setInputFiles('#fileIn','v3.json'); await pg.waitForTimeout(800);
const r3=await pg.evaluate(()=>({layers:__t.layers.map(l=>l.name+(l.parent?'<'+__t.layers.find(x=>x.id===l.parent).name:'')), o:__t.objs.map(o=>o.name+'@'+__t.layerOf(o).name+'/'+__t.dcol(o))}));
ok(r3.o.includes('Neuve@Int/#00ff00') && r3.layers.includes('Int<Ext'), 'JSON import merges layer tree '+JSON.stringify(r3));
await b.close();})();
