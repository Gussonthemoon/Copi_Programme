const L=require('./lib.js');
// Pen mode is visible: ✎ Stylet button (enter / leave, last pen tool), pencil pointer over the views, eraser pointer with the Gomme,
// pink frame on the active view; a pen dragging a selection window outside pen mode is told how to draw
(async()=>{const T=await L();const {pg,W,ev,type,ok}=T;const {scr,stroke,line}=require('./penlib.js')(T);await T.fresh();
await ev(()=>localStorage.setItem('atelier-pen-tuto-off','1'));
const st=()=>ev(()=>{const vp=document.querySelector('#vp'),b=document.querySelector('#penBtn'),pane=document.querySelector('.pane[data-p="top"]');
  return {mode:vp.classList.contains('penmode'),era:vp.classList.contains('erasing'),on:b.classList.contains('on'),pressed:b.getAttribute('aria-pressed'),lbl:b.textContent.trim(),cur:getComputedStyle(pane).cursor,cmd:__t.cur()}});
let s=await st();ok(!s.mode&&!s.on&&s.lbl==='Stylet'&&!/url\(/.test(s.cur),'not in pen mode: plain button, ordinary pointer');
// a pen dragging on empty space outside pen mode: selection window, and a tip on how to draw
const c=await scr('top',[0,0,0]);await stroke('top',line([c[0]-80,c[1]-60],[c[0]+80,c[1]+60],10));
ok(await ev(()=>!document.querySelector('#fullTip').hidden&&/✎ Stylet/.test(document.querySelector('#fullTip').textContent)),'a pen selection window outside pen mode tells how to draw');
// ✎ Stylet: enter pen mode (Trait juste first time)
await pg.click('#penBtn');await W(200);s=await st();
ok(s.mode&&s.on&&s.pressed==='true'&&/Stylet : Trait juste/.test(s.lbl),'✎ Stylet enters pen mode: button lit with the tool name ('+s.lbl+')');
ok(/url\("data:image\/svg\+xml/.test(s.cur),'pencil pointer over the views');
ok(await ev(()=>/rgb\(255, 79, 163\)/.test(getComputedStyle(document.querySelector('.pane.act')).boxShadow)),'pink frame on the active view');
// hovering keeps the pencil (the gumball hover used to reset the pointer)
await pg.mouse.move(c[0]+20,c[1]+20,{steps:3});await W(80);ok(/url\(/.test(await ev(()=>getComputedStyle(document.querySelector('.pane[data-p="top"]')).cursor)),'the pencil stays while hovering');
// a stroke draws
await stroke('top',line([c[0]-80,c[1]],[c[0]+80,c[1]-30],20));ok(await ev(()=>__t.objs.filter(o=>__t.isCrv(o)).length)===1,'the pen draws in pen mode');
// Gomme: eraser pointer
await ev(()=>document.activeElement?.blur());await pg.keyboard.press('e');await W(80);s=await st();ok(s.era&&/Gomme/.test(s.lbl)&&/url\(/.test(s.cur)&&s.cur!==(await ev(()=>getComputedStyle(document.documentElement).getPropertyValue('--penCur'))),'Gomme: eraser pointer and the button says so');
await pg.keyboard.press('e');await W(80);ok(!(await st()).era,'E again: pencil');
// ✎ Stylet again leaves
await pg.click('#penBtn');await W(200);s=await st();ok(!s.mode&&!s.on&&s.lbl==='Stylet'&&!s.cmd&&!/url\(/.test(s.cur),'✎ Stylet again leaves pen mode');
// the last pen tool comes back
await type('Markup');await W(200);ok((await st()).lbl==='Stylet : Remarques'||/Stylet : /.test((await st()).lbl),'any pen tool lights the button');await pg.keyboard.press('Enter');await W(150);
await pg.click('#penBtn');await W(200);s=await st();ok(s.mode&&/Remarques|Markup/.test(s.lbl),'✎ Stylet reopens the last pen tool ('+s.lbl+')');await pg.keyboard.press('Enter');await W(150);
ok(!(await st()).mode,'Entrée ends pen mode');
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
