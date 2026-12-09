const L=require('./lib.js');
// Sweep2 on surface edges: the window sets the continuity of the edges (G0..G4) with the surfaces they were taken from; kept live
(async()=>{const T=await L();const {pg,W,ev,type,ok,P,hint}=T;await T.fresh();
await type('Plane');await type('-3,-1,0');await type('-1,1,0');await W(150);
await type('Plane');await type('1,-1,.5');await type('3,1,.5');await W(150);
await type('Line');await type('-1,-1,0');await type('1,-1,.5');await type('Line');await type('-1,1,0');await type('1,1,.5');await type('SelNone');
const z=await ev(()=>__t.objs.map(o=>o.type+':'+o.cv.flat().map(q=>q[2]).filter((v,i,a)=>a.indexOf(v)===i).join('/')));console.log(z);
const clickAt=async q=>{const [x,y]=await P('top',q);await pg.mouse.move(x,y);await W(50);await pg.mouse.click(x,y);await W(200);};
await type('Sweep2');await clickAt([-1,.3,0]);await clickAt([1,.3,.5]);
console.log(await T.prompt());
await clickAt([0,-1,.25]);await clickAt([0,1,.25]);await pg.keyboard.press('Enter');await W(400);
const radios=await ev(()=>[...document.querySelectorAll('#opts input[type=radio]')].map(x=>x.name+x.value+(x.disabled?'d':'')));console.log(radios.join(' '),await ev(()=>document.querySelector('#swInfo')?.innerText));ok(JSON.stringify(await ev(()=>[...document.querySelectorAll('#opts .gtab th')].map(t=>t.textContent)))==='["A","B","C","D"]'&&(await ev(()=>__t.hdlLabels())).join()==='A,B,C,D','edges named A, B, C, D in the window and in the view');
ok(radios.length===20&&radios.filter(r=>r.endsWith('d')).length===8,'window: 4 edges × G0..G4; the two profile edges (plain lines) only G0');
// rows next to rail A (x = -1) and rail B (x = 1): G1 = the first inner row stays flat (z of the plane), G2 = two rows
// the rows function needs per-row access
const rows2=()=>ev(()=>{const o=__t.objs[__t.objs.length-1],nu=o.cv.length,nv=o.cv[0].length,get=(e,k)=>e===0?o.cv[k]:e===1?o.cv[nu-1-k]:e===2?o.cv.map(r=>r[k]):o.cv.map(r=>r[nv-1-k]);
  const R={};for(let e=0;e<4;e++){const r0=get(e,0),x=r0[0][0];if(r0.every(q=>Math.abs(q[0]-x)<1e-6)&&Math.abs(Math.abs(x)-1)<1e-6)R[x<0?'A':'B']=[0,1,2,3].filter(k=>k<(e<2?nu:nv)).map(k=>Math.max(...get(e,k).map(q=>Math.abs(q[2]-(x<0?0:.5)))));}return R;});
let r0=await rows2();console.log('G0',r0);ok(r0.A&&r0.A[1]>1e-3,'preview in G0: the sweep leaves the plane at an angle');
await pg.click('#opts input[name=g0][value="1"]');await pg.click('#opts input[name=g1][value="2"]');await W(300);
let r=await rows2();console.log(r);ok(r.A[0]<1e-9&&r.A[1]<1e-9&&r.A[2]>1e-4&&r.B[0]<1e-9&&r.B[1]<1e-9&&r.B[2]<1e-9,'Rail A in G1 (one flat row), rail B in G2 (two flat rows)');
await pg.click('#opts input[name=g0][value="4"]');await pg.click('#opts input[name=g1][value="4"]');await W(300);
r=await rows2();console.log('G4',r,await ev(()=>{const o=__t.objs[__t.objs.length-1];return o.cv.length+'x'+o.cv[0].length}));ok(r.A.every(x=>x<1e-9)&&r.B.every(x=>x<1e-9),'G4 on both rails: four flat rows each side (rows added as needed)');
await pg.click('#opts input[name=g0][value="1"]');await pg.click('#opts input[name=g1][value="2"]');await W(300);
await pg.click('#dok');await W(300);
const res=await ev(()=>{const o=__t.objs[__t.objs.length-1];return {n:__t.objs.length,tmp:__t.objs.filter(x=>x.tmpEdge).length,links:(o.links||[]).map(l=>l.g)}});console.log(res,await hint());
ok(res.n===5&&res.tmp===0&&res.links.sort().join()==='1,2','accepted: the sweep, live links G1 and G2, no edge curve left');
r=await rows2();ok(r.A[1]<1e-9&&r.B[2]<1e-9,'continuity still there after Accept');
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
