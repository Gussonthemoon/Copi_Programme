const L=require('./lib.js');
// Gumball scale boxes and axis letters
(async()=>{const T=await L();const {pg,W,ev,type,ok,objs,P}=T;await T.fresh();
await type('Line');await type('-1,0.5,0');await type('1,-0.5,0');await W(100);const id=(await objs()).pop().id;
await ev(id=>__t.sel([id]),id);await W(100);
ok(await ev(()=>__t.gz().vis),'gumball shown');
const box=k=>ev(k=>{const s=__t.gz().s.top,c=__t.gz().c;const q=c.slice();q[k]+=s*.66;return q;},k);
const ext=()=>ev(id=>{const o=__t.objs.find(o=>o.id===id);return o.cv.map(q=>q.slice(0,3).map(x=>+x.toFixed(4)));},id);
let q=await box(0);let [x,y]=await P('top',q);await pg.mouse.move(x,y);await pg.mouse.down();await pg.mouse.move(x+(x-(await P('top',[0,0,0]))[0]),y,{steps:5});await pg.mouse.up();await W(200);
let e=await ext();console.log(JSON.stringify(e),await T.hint());
ok(Math.abs(e[0][0]+2)<0.05&&Math.abs(e[1][0]-2)<0.05&&Math.abs(e[0][1]-0.5)<1e-9,'X box: twice as long in X only');
ok(/Échelle ×/.test(await T.hint()),'one undo step with the factor');
await pg.keyboard.press('Control+z');await W(200);e=await ext();ok(Math.abs(e[0][0]+1)<1e-9,'undo');
// Shift: uniform
q=await box(1);[x,y]=await P('top',q);const c0=await P('top',[0,0,0]);await pg.mouse.move(x,y);await pg.mouse.down();await pg.keyboard.down('Shift');await pg.mouse.move(x,y+(y-c0[1]),{steps:5});await pg.mouse.up();await pg.keyboard.up('Shift');await W(200);
e=await ext();console.log(JSON.stringify(e));ok(Math.abs(e[0][0]+2)<0.06&&Math.abs(e[0][1]-1)<0.03,'Shift: uniform scale x2');
// letters
ok(await ev(()=>{let n=0;__t.scene.traverse(o=>{if(o.isSprite)n++;});return n})>=3,'X/Y/Z letters on the gumball');
await pg.screenshot({path:__dirname+'/out/GZ1.png'});
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
