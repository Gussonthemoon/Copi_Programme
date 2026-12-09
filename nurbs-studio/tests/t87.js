const L=require('./lib.js');
// Top bar: Fichier and Vue menus (mouse and keyboard), recent files (kept copy), Save as, Quit; Rhino-style tabs showing all their tools, fold, hidden left bar; pink control-point dots
(async()=>{const T=await L();const {pg,W,ev,type,ok}=T;await T.fresh();
ok(await ev(()=>document.querySelectorAll('#tabs .tab').length)===12&&await ev(()=>document.querySelector('#tabs .tab.on').textContent)==='Standard','12 tabs, Standard open');
const tools=()=>ev(()=>[...document.querySelectorAll('#ribbon [data-tool]')].map(b=>b.dataset.tool));
ok((await tools()).includes('Save')&&(await tools()).includes('Move'),'Standard shows file, edit and transform tools');
await pg.click('#tabs [data-tab="5"]');await W(100);let tl=await tools();ok(tl.includes('Curve')&&tl.includes('BlendCrv')&&tl.includes('Fair')&&tl.length>20,'Courbes shows all the curve tools ('+tl.length+')');
ok(await ev(()=>[...document.querySelectorAll('#ribbon [data-tool]')].every(b=>!/IC\.cmd/.test(b.innerHTML)))&&await ev(()=>!document.querySelector('#ribbon [data-tool="Curve"] svg').innerHTML.includes('rect x')),'curve icon uses dots, not squares');
ok(await ev(()=>document.querySelectorAll('#ribbon [data-tool="Curve"] circle').length===4&&!document.querySelector('#ribbon [data-tool="Curve"] circle[fill="#ff4fa3"]')),'Curve icon: 4 white dots, not pink, told apart from Points de contrôle');
ok(await ev(()=>[...document.querySelectorAll('#left button')].find(b=>/\(PointsOn\)/.test(b.title)).querySelectorAll('circle[fill="#ff4fa3"]').length)===4,'Points de contrôle icon keeps its 4 pink dots');
await pg.click('#ribbon [data-tool="Circle"]');await W(100);ok(/Centre/i.test(await T.prompt()),'a ribbon button runs its tool');await pg.keyboard.press('Escape');await pg.keyboard.press('Escape');
const vpH=()=>ev(()=>document.querySelector('#vp').getBoundingClientRect().height);const h0=await vpH();
await pg.click('#tabs [data-tab="5"]');await W(150);ok(await ev(()=>document.querySelector('#ribbon').classList.contains('fold'))&&await vpH()>h0+20,'clicking the open tab folds the tool row: the views grow');
await pg.click('#tabs [data-tab="7"]');await W(150);ok(!await ev(()=>document.querySelector('#ribbon').classList.contains('fold'))&&(await tools()).includes('Loft'),'another tab opens it again (Surfaces)');
await pg.focus('#tabs [data-tab="7"]');await pg.keyboard.press('ArrowRight');await W(80);ok(await ev(()=>document.querySelector('#tabs .tab.on').textContent)==='Outils de surfaces'&&(await tools()).includes('FilletSrf'),'arrow keys move between tabs');
// menus
await pg.click('[data-menu="file"]');await W(150);ok(await ev(()=>!document.querySelector('#menu').hidden&&/Ouvrir récemment/.test(document.querySelector('#menu').textContent)&&/Quitter/.test(document.querySelector('#menu').textContent)),'Fichier: Nouveau, Ouvrir, Ouvrir récemment… Quitter');
await pg.hover('[data-menu="view"]');await W(150);await pg.click('[data-menu="view"]');await W(150);ok(await ev(()=>!document.querySelector('#menu').hidden&&/Perspective/.test(document.querySelector('#menu').textContent)),'sliding to Vue then clicking it keeps the Vue menu open');
await pg.click('#menu [data-mi="!view:top"]');await W(150);ok(await ev(()=>document.querySelector('#panes').classList.contains('single')&&document.querySelector('.pane.max').dataset.p==='top')&&await ev(()=>document.querySelector('#menu').hidden),'Vue › Dessus maximises the Top view');
await pg.click('[data-menu="view"]');await W(150);ok(await ev(()=>document.querySelector('#menu [data-mi="!view:top"]').getAttribute('aria-checked'))==='true','the current view is checked');
await pg.keyboard.press('Escape');await W(80);ok(await ev(()=>document.querySelector('#menu').hidden),'Échap closes the menu');
await pg.focus('[data-menu="view"]');await pg.keyboard.press('Enter');await W(150);await pg.keyboard.press('ArrowDown');await pg.keyboard.press('Enter');await W(150);ok(await ev(()=>document.querySelector('.pane.max')?.dataset.p)==='top','keyboard: Enter opens, arrows move, Enter picks (Dessus)');
await pg.click('[data-menu="view"]');await W(120);await pg.click('#menu [data-mi="!view:quad"]');await W(100);
await pg.click('[data-menu="view"]');await W(120);await pg.click('#menu [data-mi="!left"]');await W(200);ok(await ev(()=>document.querySelector('#app').classList.contains('noleft')&&document.querySelector('#left').getBoundingClientRect().width<2),'Vue › Barre d’outils de gauche hides it');
await pg.click('[data-menu="view"]');await W(120);await pg.click('#menu [data-mi="!left"]');await W(200);ok(await ev(()=>document.querySelector('#left').getBoundingClientRect().width>40),'and shows it again');
// recent files: open a .json through the file input, then reopen it from the menu
await type('Sphere');await type('0,0,0');await type('1');await W(100);const json=await ev(()=>JSON.stringify({app:'atelier-nurbs',v:3,objs:__t.objs,nextId:99,layers:__t.layers,curLayer:__t.curLayer}));
await type('New');await type('Open');await pg.setInputFiles('#fileIn',{name:'capot.json',mimeType:'application/json',buffer:Buffer.from(json)});await W(800);ok((await T.n())===1,'Ouvrir reads the file');
await type('New');await W(100);await pg.click('[data-menu="file"]');await W(300);ok(await ev(()=>!!document.querySelector('#menu [data-recent="capot.json"]')),'Ouvrir récemment lists capot.json');
await pg.click('#menu [data-recent="capot.json"]');await W(800);ok((await T.n())===1&&/ouverte/.test(await T.hint()),'and reopens it from the kept copy');
await pg.reload();await W(1500);await pg.click('[data-menu="file"]');await W(300);ok(await ev(()=>!!document.querySelector('#menu [data-recent="capot.json"]')),'recent files survive a reload');await pg.keyboard.press('Escape');
ok(await ev(()=>document.querySelector('#tabs .tab.on').textContent)==='Outils de surfaces','the open tab is remembered');
// save as
const dl=pg.waitForEvent('download');await type('SaveAs');await type('maquette');const d=await dl;ok(d.suggestedFilename()==='maquette.json','Enregistrer sous: maquette.json');
// small screen: the tabs keep their width (no overlap), arrows and the wheel reach the hidden ones, the open tab stays in sight
await pg.setViewportSize({width:1024,height:700});await W(300);
const tabsAt=()=>ev(()=>{const T=[...document.querySelectorAll('#tabs .tab')].map(b=>{const r=b.getBoundingClientRect();return [r.left,r.right,b.scrollWidth<=b.clientWidth+1]});let ov=0;for(let i=1;i<T.length;i++)if(T[i][0]<T[i-1][1]-.5)ov++;return {ov,fit:T.every(t=>t[2])}});
let ta=await tabsAt();ok(ta.ov===0&&ta.fit,'1024 px: tabs do not overlap, each label fits');
ok(await ev(()=>!document.querySelector('#tabR').hidden&&document.querySelector('#tabL').hidden),'a › arrow shows that more tabs follow');
await pg.click('#tabR');await W(600);ok(await ev(()=>document.querySelector('#tabs').scrollLeft>50&&!document.querySelector('#tabL').hidden),'› scrolls the tabs, ‹ appears');
await ev(()=>{document.querySelector('#tabs').scrollLeft=0});await W(100);await pg.hover('#tabs');await pg.mouse.wheel(0,600);await W(200);ok(await ev(()=>document.querySelector('#tabs').scrollLeft>50),'the wheel scrolls the tabs');
await ev(()=>{document.querySelector('#tabs').scrollLeft=0});await W(100);await ev(()=>document.querySelector('#tabs [data-tab="11"]').click());await W(200);
ok(await ev(()=>{const n=document.querySelector('#tabs'),b=n.querySelector('.tab.on'),r=b.getBoundingClientRect(),q=n.getBoundingClientRect();return b.dataset.tab==='11'&&r.left>=q.left-1&&r.right<=q.right+1}),'the open tab (Stylet) is scrolled into sight');
await pg.setViewportSize({width:1440,height:860});await W(300);
await type('Quit');await W(300);ok(/fermez l’onglet/.test(await T.hint()),'Quitter explains how to close (scene saved)');
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
