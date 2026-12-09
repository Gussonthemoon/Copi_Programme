const L=require('./lib.js');
// DupEdge: one edge with a click, several with Shift+click then Enter
(async()=>{const T=await L();const {pg,W,ev,type,ok,objs,clk}=T;await T.fresh();
await type('Plane');await type('-1,-1,0');await type('1,1,0');const S=(await objs()).pop().id;
await ev(id=>{const o=__t.objs.find(o=>o.id===id);o.cv.forEach(r=>r.forEach(q=>q[2]=0.2*q[0]*q[0]));__t.sel([]);},S);
const crvs=()=>ev(()=>__t.objs.filter(o=>__t.isCrv(o)).map(o=>({n:o.name,a:__t.crvAt(o,0).map(x=>+x.toFixed(6)),b:__t.crvAt(o,1).map(x=>+x.toFixed(6)),m:__t.crvAt(o,.5).map(x=>+x.toFixed(6))})));
await type('DupEdge');await clk('top',[0,-0.97,0]);await W(200);let c=await crvs();console.log(JSON.stringify(c),await T.hint());
ok(c.length===1&&Math.abs(c[0].m[1]+1)<1e-9&&Math.abs(c[0].a[2]-0.2)<1e-9,'a click: the edge y = -1 as an exact curve');
ok(!(await T.busy()),'a plain click ends the command');
await type('SelNone');await type('DupEdge');
await pg.keyboard.down('Shift');await clk('top',[0.97,0,0]);await clk('top',[0,0.97,0]);await clk('top',[-0.97,0,0]);await clk('top',[0,0.97,0]);await pg.keyboard.up('Shift');
console.log(await T.prompt());await pg.keyboard.press('Enter');await W(200);
c=await crvs();console.log(JSON.stringify(c.map(x=>x.m)));
ok(c.length===3&&c.some(x=>Math.abs(x.m[0]-1)<1e-9)&&c.some(x=>Math.abs(x.m[0]+1)<1e-9),'Shift+clicks add edges (a second Shift+click takes one back), Enter extracts them');
ok(await ev(()=>__t.selObjs.length)===2,'the new curves are selected');
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
