const L=require('./lib.js');
// Tab, as in Adobe apps: the 4 views full screen (only the command line stays), Tab again brings the panels back; Tab while picking a point still locks the direction
(async()=>{const T=await L();const {pg,W,ev,type,ok}=T;await T.fresh();
const box=s=>ev(s=>{const r=document.querySelector(s).getBoundingClientRect();return {w:r.width,h:r.height,vis:getComputedStyle(document.querySelector(s)).visibility}},s);
const vp0=await box('#vp');
await ev(()=>document.activeElement?.blur());await W(80);
// from a maximised view: Tab gives the 4 views
await pg.click('[data-menu="view"]');await W(120);await pg.click('#menu [data-mi="!view:persp"]');await W(150);ok(await ev(()=>document.querySelector('#panes').classList.contains('single')),'one view maximised first');
await pg.keyboard.press('Tab');await W(200);
const vp1=await box('#vp');
ok(await ev(()=>document.querySelector('#app').classList.contains('full')),'Tab: full screen');
ok(vp1.w>vp0.w+300&&vp1.h>vp0.h+60,`the views take the whole window (${vp0.w}×${vp0.h} → ${vp1.w}×${vp1.h})`);
ok(await ev(()=>!document.querySelector('#panes').classList.contains('single')&&[...document.querySelectorAll('.pane')].every(p=>p.getBoundingClientRect().width>200)),'the 4 views are shown');
for(const s of ['#app>header','#ribbon','#left','#right','#app>footer'])ok((await box(s)).vis==='hidden','hidden: '+s);
ok((await box('#cmdbar')).vis==='visible'&&(await box('#cmdbar')).h>20,'the command line stays');
ok(await ev(()=>!document.querySelector('#fullTip').hidden&&/Tab : revenir/.test(document.querySelector('#fullTip').textContent)),'a short tip says how to come back');
// commands still run, their messages show above the views
await type('Sphere');await type('0,0,0');await type('1');await W(150);ok((await T.n())===1,'a command runs in full screen');
await type('Sphere');await pg.keyboard.press('Escape');await W(80);await type('ZoomExtents');await W(120);
await ev(()=>hint('message de test'));ok(await ev(()=>document.querySelector('#fullTip').textContent)==='message de test','footer messages show in the tip');
// each view keeps its own menu to choose what it shows
await pg.click('.pane[data-p="top"] span');await W(450);ok(await ev(()=>!document.querySelector('#vmenu').hidden),'a view’s name opens its menu');await pg.keyboard.press('Escape');await W(80);
// Tab while picking a point: direction lock, not full screen
await ev(()=>document.activeElement?.blur());await W(60);
await type('Line');await type('0,0,0');const s=await ev(()=>{const p=__t.panes.top,r=p.el.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]});
await pg.mouse.move(s[0],s[1],{steps:2});await pg.mouse.move(s[0]+60,s[1]-20,{steps:3});await pg.keyboard.press('Tab');await W(80);
ok(await ev(()=>document.querySelector('#app').classList.contains('full'))&&/Direction verrouillée/.test(await T.hint()),'Tab while picking a point locks the direction, full screen stays');
await pg.keyboard.press('Escape');await pg.keyboard.press('Escape');await W(100);
// Tab again: panels back
await ev(()=>document.activeElement?.blur());await W(60);await pg.keyboard.press('Tab');await W(200);
ok(!await ev(()=>document.querySelector('#app').classList.contains('full'))&&Math.abs((await box('#vp')).w-vp0.w)<2&&(await box('#right')).vis==='visible','Tab again brings the panels back');
// Vue menu entry
await pg.click('[data-menu="view"]');await W(120);await pg.click('#menu [data-mi="!full"]');await W(200);ok(await ev(()=>document.querySelector('#app').classList.contains('full')),'Vue › Plein écran des 4 vues');
await pg.keyboard.press('Tab');await W(150);
// Ctrl+Tab is the browser’s; Tab in a card field still moves between fields
await type('Help');await W(300);ok(await ev(()=>/Plein écran des 4 vues/.test(document.querySelector('#modal').textContent)),'Help lists Tab');
await pg.screenshot({path:__dirname+'/out/t88.png'});
console.log('FAILS',T.fails(),'ERRS',JSON.stringify(T.errs.filter(e=>!/Failed to load resource/.test(e))));await T.b.close();})();
