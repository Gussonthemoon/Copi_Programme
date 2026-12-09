const L=require('./lib.js');
// Gumball: Ctrl+drag moves it alone; arcs rotate about X/Y/Z
(async()=>{const T=await L();const {pg,W,ev,type,ok,objs,P}=T;await T.fresh();
await type('Line');await type('0,0,0');await type('1,0,0');await W(100);const id=(await objs()).pop().id;
await ev(id=>__t.sel([id]),id);await W(100);
const ext=()=>ev(id=>{const o=__t.objs.find(o=>o.id===id);return o.cv.map(q=>q.slice(0,3).map(x=>+x.toFixed(4)));},id);
const gc=()=>ev(()=>__t.gz().c.slice());
// Ctrl + drag the Y arrow: the gumball moves, not the line
let c=await gc();let s=await ev(()=>__t.gz().s.top);let q=c.slice();q[1]+=s*.4;let [x,y]=await P('top',q);let t=await P('top',[c[0],c[1]+1,0]);
await pg.mouse.move(x,y);await pg.keyboard.down('Control');await pg.mouse.down();await pg.mouse.move(x,t[1]+(y-(await P('top',c))[1]),{steps:6});await pg.mouse.up();await pg.keyboard.up('Control');await W(200);
let e=await ext(),c2=await gc();console.log(JSON.stringify(e),JSON.stringify(c2),await T.hint());
ok(Math.abs(e[0][1])<1e-9&&Math.abs(e[1][1])<1e-9,'Ctrl: the line did not move');
ok(Math.abs(c2[1]-c[1]-1)<0.06&&Math.abs(c2[0]-c[0])<1e-6,'Ctrl: the gumball moved 1 in Y');
// Z arc from the moved centre (0.5,1): rotate 90° in Top
s=await ev(()=>__t.gz().s.top);c=c2;const R=.58*s,a0=45*Math.PI/180;
[x,y]=await P('top',[c[0]+R*Math.cos(a0),c[1]+R*Math.sin(a0),0]);const to=await P('top',[c[0]+R*Math.cos(a0+Math.PI/2),c[1]+R*Math.sin(a0+Math.PI/2),0]);
await pg.mouse.move(x,y);ok(await ev(()=>__t.gz().hot)==='rot','arc highlighted under the cursor');
await pg.mouse.down();await pg.keyboard.down('Shift');for(let i=1;i<=8;i++){const a=a0+Math.PI/2*i/8;const r=await P('top',[c[0]+R*Math.cos(a),c[1]+R*Math.sin(a),0]);await pg.mouse.move(r[0],r[1]);}await pg.keyboard.up('Shift');await pg.mouse.up();await W(200);
e=await ext();console.log(JSON.stringify(e),await T.hint());
// rotating (0,0)-(1,0) by 90° about (0.5,1): (0,0)->(1.5,0.5), (1,0)->(1.5,1.5)
ok(Math.abs(e[0][0]-1.5)<1e-3&&Math.abs(e[0][1]-0.5)<1e-3&&Math.abs(e[1][0]-1.5)<1e-3&&Math.abs(e[1][1]-1.5)<1e-3,'90° about Z through the moved gumball');
ok(/Rotation de 90/.test(await T.hint()),'one undo step with the angle');
await pg.keyboard.press('Control+z');await W(200);e=await ext();ok(Math.abs(e[1][0]-1)<1e-9&&Math.abs(e[1][1])<1e-9,'undo');
// Shift: 45° steps; Shift+Ctrl: 10° steps (drag about 33°)
const turn=async(mods,deg)=>{const c=await gc(),s=await ev(()=>__t.gz().s.top),R=.58*s;const [x,y]=await P('top',[c[0]+R*Math.cos(a0),c[1]+R*Math.sin(a0),0]);
  await pg.mouse.move(x,y);for(const m of mods)await pg.keyboard.down(m);await pg.mouse.down();for(let i=1;i<=6;i++){const a=a0+deg*Math.PI/180*i/6;const r=await P('top',[c[0]+R*Math.cos(a),c[1]+R*Math.sin(a),0]);await pg.mouse.move(r[0],r[1]);}
  await pg.mouse.up();for(const m of mods)await pg.keyboard.up(m);await W(200);const h=await T.hint();await pg.keyboard.press('Control+z');await W(150);return h;};
let h=await turn(['Shift'],33);console.log(h);ok(/Rotation de 45\.0°/.test(h),'Shift: snapped to 45°');
h=await turn(['Shift','Control'],33);console.log(h);ok(/Rotation de 30\.0°/.test(h),'Shift+Ctrl: snapped to 10° (30°), not a gumball move');
// click on the arc: type an angle
c=await gc();s=await ev(()=>__t.gz().s.top);[x,y]=await P('top',[c[0]+.58*s*Math.cos(a0),c[1]+.58*s*Math.sin(a0),0]);
await pg.mouse.click(x,y);await W(150);ok(await ev(()=>!!document.querySelector('#gzin')),'click on an arc: angle box');
await pg.keyboard.type('180');await pg.keyboard.press('Enter');await W(200);e=await ext();console.log(JSON.stringify(e));
ok(Math.abs(e[1][0]-(2*c[0]-1))<1e-3&&Math.abs(e[1][1]-2*c[1])<1e-3,'typed 180° about Z');
await pg.screenshot({path:__dirname+'/out/GZ2.png'});
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
