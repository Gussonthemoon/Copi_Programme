const L=require('./lib.js');
// Floating palettes torn off the sidebar
(async()=>{const T=await L();const {pg,W,ev,type,ok}=T;await T.fresh();
const sb=await ev(()=>{const b=[...document.querySelectorAll('#sbar [data-sb]')].find(b=>/Congé entre deux courbes/.test(b.title));const r=b.getBoundingClientRect();return [r.right-4,r.bottom-4];});
await pg.mouse.click(sb[0],sb[1]);await W(100);ok(await ev(()=>!document.querySelector('#fly').hidden),'flyout open');
await pg.click('#fly .fdet');await W(100);
let pal=await ev(()=>[...document.querySelectorAll('.pal')].map(e=>({t:e.querySelector('.ph span').textContent,n:e.querySelectorAll('[data-pt]').length,x:e.offsetLeft,y:e.offsetTop})));console.log(JSON.stringify(pal));
ok(pal.length===1&&pal[0].t==='Outils de courbes'&&pal[0].n>=3,'palette detached');ok(await ev(()=>document.querySelector('#fly').hidden),'flyout closed');
// a tool of the palette runs, and the palette stays
await pg.click('.pal [data-pt="BlendCrv"]');await W(100);ok(/première courbe/i.test(await T.prompt()),'tool from the palette runs: '+await T.prompt());await pg.keyboard.press('Escape');await W(50);
ok(await ev(()=>document.querySelectorAll('.pal').length===1),'palette stays open');
// drag by its title
const [hx,hy]=await ev(()=>{const r=document.querySelector('.pal .ph span').getBoundingClientRect();return [r.left+5,r.top+5]});
await pg.mouse.move(hx,hy);await pg.mouse.down();await pg.mouse.move(hx+200,hy+100,{steps:4});await pg.mouse.up();await W(50);
const p2=await ev(()=>{const e=document.querySelector('.pal');return [e.offsetLeft,e.offsetTop]});ok(Math.abs(p2[0]-pal[0].x-200)<2&&Math.abs(p2[1]-pal[0].y-100)<2,'palette dragged');
// tear off by dragging the flyout title
const sb2=await ev(()=>{const b=[...document.querySelectorAll('#sbar [data-sb]')].find(b=>/Raccords sans cassure/.test(b.title));const r=b.getBoundingClientRect();return [r.right-4,r.bottom-4];});
await pg.mouse.click(sb2[0],sb2[1]);await W(100);
const [fx,fy]=await ev(()=>{const r=document.querySelector('#fly .ft span').getBoundingClientRect();return [r.left+5,r.top+5]});
await pg.mouse.move(fx,fy);await pg.mouse.down();await pg.mouse.move(fx+300,fy+250,{steps:6});await pg.mouse.up();await W(80);
pal=await ev(()=>[...document.querySelectorAll('.pal')].map(e=>e.querySelector('.ph span').textContent));console.log(pal);ok(pal.length===2&&pal.includes('Raccords sans cassure'),'palette torn off by dragging the title');
// kept after a reload
await pg.reload();await W(1200);pal=await ev(()=>[...document.querySelectorAll('.pal')].map(e=>[e.querySelector('.ph span').textContent,e.offsetLeft,e.offsetTop]));console.log(JSON.stringify(pal));
ok(pal.length===2&&pal.some(p=>p[0]==='Outils de courbes'&&Math.abs(p[1]-p2[0])<2),'palettes restored after reload');
await pg.screenshot({path:__dirname+'/out/PAL1.png'});
await pg.click('.pal .ph .x');await W(50);ok(await ev(()=>document.querySelectorAll('.pal').length===1),'closed with ×');
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
