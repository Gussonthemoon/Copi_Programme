const L=require('./lib.js');
// Gumball rotation: stays on its pivot, its axes turn with the part, protractor while turning
(async()=>{const T=await L();const {pg,W,ev,type,ok,objs,P}=T;await T.fresh();
await type('Polyline');await type('0,0,0');await type('2,0,0');await type('2,1,0');await pg.keyboard.press('Enter');await W(150);const id=(await objs()).pop().id;
await ev(id=>__t.sel([id]),id);await W(100);
const ext=()=>ev(id=>{const o=__t.objs.find(o=>o.id===id);return o.cv.map(q=>q.slice(0,3).map(x=>+x.toFixed(4)));},id);
const G=()=>ev(()=>{const g=__t.gz();return {c:g.c&&g.c.slice(),s:g.s.top,rr:g.rr,A:g.A,pro:g.pro,proN:g.proN}});
let g=await G();console.log(JSON.stringify(g.c));const c0=g.c;
// turn 45° about Z with Shift, in Top
const turn=async(deg,mods=['Shift'],chk)=>{const g=await G(),c=g.c,R=g.rr*g.s,u=g.A[0],w=g.A[1],a0=45*Math.PI/180;
  const pt=a=>[c[0]+R*(u[0]*Math.cos(a)+w[0]*Math.sin(a)),c[1]+R*(u[1]*Math.cos(a)+w[1]*Math.sin(a)),c[2]];
  let [x,y]=await P('top',pt(a0));await pg.mouse.move(x,y);for(const m of mods)await pg.keyboard.down(m);await pg.mouse.down();
  for(let i=1;i<=8;i++){const r=await P('top',pt(a0+deg*Math.PI/180*i/8));await pg.mouse.move(r[0],r[1]);}
  if(chk)await chk();await pg.mouse.up();for(const m of mods)await pg.keyboard.up(m);await W(200);};
await turn(40,['Shift'],async()=>{const g=await G();ok(g.pro&&g.proN>10,'protractor shown while turning ('+g.proN+' parts)');await pg.screenshot({path:__dirname+'/out/GZ3.png'});});
g=await G();console.log(JSON.stringify(g),await T.hint());
ok(!g.pro,'protractor hidden after');
ok(/Rotation de 45/.test(await T.hint()),'45°');
ok(Math.hypot(g.c[0]-c0[0],g.c[1]-c0[1])<1e-6,'gumball stays on its pivot after the rotation');
ok(Math.abs(g.A[0][0]-Math.SQRT1_2)<1e-6&&Math.abs(g.A[0][1]-Math.SQRT1_2)<1e-6,'gumball X axis turned 45° with the part');
// second turn about the turned axes: again 45° about Z through the same pivot -> 90° in all
await turn(40);let e=await ext();console.log(JSON.stringify(e));
// (0,0)->rotate 90° about (1,0.5): (1.5,-0.5)
ok(Math.abs(e[0][0]-1.5)<1e-3&&Math.abs(e[0][1]+0.5)<1e-3,'two turns: 90° about the same pivot');
// undo resets the gumball frame
await pg.keyboard.press('Control+z');await pg.keyboard.press('Control+z');await W(200);g=await G();
ok(Math.abs(g.A[0][0]-1)<1e-9,'undo: gumball axes back to world');
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
