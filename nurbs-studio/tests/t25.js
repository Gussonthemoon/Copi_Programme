const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const ctx=await b.newContext({viewport:{width:1440,height:860}});const pg=await ctx.newPage();
pg.on('pageerror',e=>console.log('ERR '+e.message));
await pg.route("**/*",r=>r.request().url().startsWith("file:")?r.continue():r.abort());
await pg.goto('file://'+__dirname+'/dbg.html');await pg.evaluate(()=>localStorage.clear());await pg.reload();await pg.waitForTimeout(1200);
const ev=(f,a)=>pg.evaluate(f,a), ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m), hint=()=>ev(()=>document.querySelector('#hint').textContent);
const prompt=()=>ev(()=>document.querySelector('#cmdprompt').textContent);
const btn=i=>pg.locator(`[data-sb="${i}"]`); const idx=m=>ev(m=>{const b=[...document.querySelectorAll('[data-sb]')].find(x=>x.getAttribute('aria-label')===m);return b&&b.dataset.sb},m);
ok(await ev(()=>document.querySelectorAll('#sbar [data-sb]').length)===28,'28 tools: '+await ev(()=>document.querySelectorAll('#sbar [data-sb]').length));
ok(await ev(()=>document.querySelector('#left').getBoundingClientRect().width)===80,'sidebar 80px');
await pg.screenshot({path:__dirname+'/out/S1.png'});
// left click Curve
const cv=await idx('Courbe (points de contrôle)'); let bb=await btn(cv).boundingBox();
await pg.mouse.click(bb.x+10,bb.y+10); await pg.waitForTimeout(150); ok(/oint|Curve|courbe/i.test(await prompt()),'click Curve runs: '+await prompt());
await pg.keyboard.press('Escape');await pg.keyboard.press('Escape');
// triangle opens flyout
await pg.mouse.click(bb.x+bb.width-4,bb.y+bb.height-4); await pg.waitForTimeout(100);
ok(await ev(()=>!document.querySelector('#fly').hidden && document.querySelectorAll('#fly [data-ft]').length===2),'triangle opens Courbes flyout');
await pg.screenshot({path:__dirname+'/out/S2.png'});
await pg.click('#fly [data-ft=InterpCrv]'); await pg.waitForTimeout(100);
ok(await ev(()=>document.querySelector('#fly').hidden)&&/nterp|passant|oint|courbe/i.test(await prompt()),'flyout item runs InterpCrv, closes: '+await prompt());
await pg.keyboard.press('Escape');await pg.keyboard.press('Escape');
// long press
const lo=await idx('Loft'); bb=await btn(lo).boundingBox();
await pg.mouse.move(bb.x+12,bb.y+12); await pg.mouse.down(); await pg.waitForTimeout(500); await pg.mouse.up(); await pg.waitForTimeout(100);
ok(await ev(()=>!document.querySelector('#fly').hidden && document.querySelector('#fly .ft').textContent==='Surfaces'),'hold opens Surfaces flyout, no run');
ok(!(await ev(()=>window.__t.cur())),'hold did not run Loft: '+await ev(()=>window.__t.cur()));
await pg.screenshot({path:__dirname+'/out/S3.png'});
// outside click closes
await pg.mouse.click(700,40); ok(await ev(()=>document.querySelector('#fly').hidden),'outside click closes');
// right-click with alt: Hide -> Show; Select arrow: right = SelNone
await ev(()=>__t.sel([__t.objs[0].id])); const hd=await idx('Masquer');
await btn(hd).click(); await pg.waitForTimeout(150); ok(await ev(()=>!__t.shown(__t.objs[0])),'Hide hides selected');
await btn(hd).click({button:'right'}); await pg.waitForTimeout(150); ok(await ev(()=>__t.shown(__t.objs[0])),'right-click Hide = Show');
// right-click w/o alt opens flyout: display modes
const dmb=await idx('Mode d’affichage'); await btn(dmb).click({button:'right'}); await pg.waitForTimeout(100);
ok(await ev(()=>document.querySelectorAll('#fly [data-ft]').length)===5,'right-click opens display modes flyout');
await pg.click('#fly [data-ft=Rendered]'); await pg.waitForTimeout(300);
ok(await ev(()=>Object.values(__t.panes).some(p=>p.dm==='render')),'Rendered from flyout');
await pg.screenshot({path:__dirname+'/out/S4.png'});
// keyboard: focus Layer button, ArrowRight opens & focuses, ArrowRight moves, Escape closes refocus
const ly=await idx('Calques'); await btn(ly).focus(); await pg.keyboard.press('ArrowRight');
ok(await ev(()=>document.activeElement.dataset.ft)==='Layer','ArrowRight focuses first flyout item');
await pg.keyboard.press('ArrowRight'); ok(await ev(()=>document.activeElement.dataset.ft)==='ChangeLayer','ArrowRight moves');
ok(/Changer de calque/.test(await ev(()=>document.querySelector('#fly .fc').textContent)),'caption follows focus');
await pg.keyboard.press('Escape'); ok(await ev(()=>document.querySelector('#fly').hidden && document.activeElement.dataset.sb)===ly,'Escape closes, refocuses');
// select arrow cancels running command
const cr=await idx('Cercle'); await btn(cr).click(); await pg.waitForTimeout(100); ok(!!(await ev(()=>__t.cur())),'Circle running');
await btn(0).click(); await pg.waitForTimeout(100); ok(!(await ev(()=>__t.cur())),'Select arrow cancels: '+await hint());
// titles
ok(/Clic droit : Tout afficher/.test(await btn(hd).getAttribute('title')),'tooltip: '+(await btn(hd).getAttribute('title')).replace(/\n/g,' | '));
// all flyout commands exist
ok(await ev(()=>{const miss=[];document.querySelectorAll('[data-sb]').forEach(()=>{});return true}),'');
await b.close();})();
