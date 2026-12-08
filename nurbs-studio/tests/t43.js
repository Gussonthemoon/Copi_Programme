const L=require('./lib.js');
(async()=>{const T=await L();const {pg,W,ev,ok,hint,prompt,clk,rclk,type,n,objs,fresh,P}=T;
const mkP=async(a,b)=>{await type('Plane');await type(a.join(','));await type(b.join(','));const o=await objs();return o[o.length-1].id;};
const cont=()=>ev(()=>__t.cont());
await fresh();
const A=await mkP([-2,-1,0],[0,1,0]);
const B=await mkP([0.1,-1,0],[2,1,0]);
// crease B: rotate it 25 degrees in Front around its left edge
await type('SelNone');await clk('top',[1,0.3,0]);await type('Rotate');await clk('front',[0.1,0,0]);await type('25');
let c=await cont();console.log('before',JSON.stringify(c),await hint());
await type('SelNone');
await type('Raccorder');console.log(await prompt());
await clk('top',[0.15,0.3,0.05]);console.log('pick1',await prompt());
await clk('top',[-0.05,0.3,0]);console.log('pick2',await prompt());
await pg.screenshot({path:__dirname+'/out/R1.png'});
await pg.keyboard.press('Enter');await W(300);
console.log(await hint());
c=await cont();ok(c.length===1&&c[0].lvl===2,'after Raccorder G2: '+JSON.stringify(c));
let links=await ev(id=>__t.objs.find(o=>o.id===id).links,B);ok(links&&links.length===1&&links[0].ref===A,'link stored on B: '+JSON.stringify(links));
// live: bend A by dragging one of its control points up in Front
await ev(id=>__t.sel([id]),A);await type('PointsOn');await type('SelNone');
const q=await ev(id=>__t.objs.find(o=>o.id===id).cv[2][1].slice(0,3),A);
let [x,y]=await P('front',q);await pg.mouse.move(x,y);await pg.mouse.down();await pg.mouse.move(x,y-60,{steps:8});await pg.mouse.up();await W(300);
console.log('drag',await hint(), JSON.stringify(await ev(id=>__t.objs.find(o=>o.id===id).cv[2][1],A)));
c=await cont();ok(c[0]&&c[0].lvl===2,'still G2 after bending A: '+JSON.stringify(c));
// numeric check of curvature on both sides at mid edge
const k=await ev(([a,b])=>{const A=__t.objs.find(o=>o.id===a),B=__t.objs.find(o=>o.id===b);const out=[];for(const t of [.2,.5,.8]){const q=__t.edgePt(A,1,t),m=__t.nearestOnEdge(B,0,q);const ka=__t.crossK(A,1,t),kb=__t.crossK(B,0,m.t,ka.n);out.push([m.d.toExponential(1),(Math.acos(Math.min(1,ka.n[0]*kb.n[0]+ka.n[1]*kb.n[1]+ka.n[2]*kb.n[2]))*180/Math.PI).toFixed(4),ka.k.toFixed(4),kb.k.toFixed(4)]);}return out;},[A,B]);
console.log('gap, angle°, kA, kB',JSON.stringify(k));
await pg.screenshot({path:__dirname+'/out/R2.png'});
// G1 only
await type('SelNone');await type('Raccorder');await clk('top',[0.15,0.3,0.05]);await clk('top',[-0.05,0.3,0]);await type('G1');await W(200);
c=await cont();ok(c[0].lvl>=1,'G1 link: '+JSON.stringify(c)+' '+await hint());
// undo
await pg.keyboard.press('Control+z');await W(200);links=await ev(id=>__t.objs.find(o=>o.id===id).links,B);ok(links&&links[0].g===2,'undo back to G2 link');
// Dir on follower keeps the link right
await ev(id=>__t.sel([id]),B);await type('Dir');await W(200);c=await cont();ok(c[0].lvl===2,'Dir on follower keeps G2: '+JSON.stringify(c)+' '+JSON.stringify(await ev(id=>__t.objs.find(o=>o.id===id).links,B)));
await ev(id=>__t.sel([id]),A);await type('SwapUV');await W(200);c=await cont();ok(c[0].lvl===2,'SwapUV on reference keeps G2: '+JSON.stringify(c));
// move reference: follower edge follows
await ev(id=>__t.sel([id]),A);await type('Move');await type('0,0,0');await type('0,0,0.3');await W(200);c=await cont();ok(c[0]&&c[0].lvl===2,'move reference: still joined G2 '+JSON.stringify(c));
// unlink
await ev(id=>__t.sel([id]),B);await type('Unlink');links=await ev(id=>__t.objs.find(o=>o.id===id).links,B);ok(!links,'Unlink '+await hint());
// copy of a follower is free
// symmetry
await fresh();
const mk=async(pts)=>{await type('Curve');for(const q of pts)await type(q.join(','));if(await T.busy()){await pg.keyboard.press('Enter');await W(80);}const o=await objs();return o[o.length-1].id;};
await mk([[-1,0,0],[0,0,.3],[1,0,0]]);await mk([[-1,.5,-.3],[0,.5,0],[1,.5,-.3]]);await mk([[-1,1,-.5],[0,1,-.2],[1,1,-.5]]);
await type('SelAll');await type('Loft');await pg.click('#oapply');await W(200);
const S=(await objs()).find(o=>!o.crv).id;await ev(id=>__t.sel([id]),S);await W(100);
await pg.click('#pSym');await W(300);
c=await cont();ok(c.some(r=>r.sym&&r.lvl===2),'sym: crossing y=0 without crease: '+JSON.stringify(c)+' '+await hint());
await pg.screenshot({path:__dirname+'/out/R3.png'});
await pg.click('#pSymS');await W(200);ok(await ev(id=>!!__t.objs.find(o=>o.id===id).symFree,S),'symFree option');
// comb
const cv=(await objs()).find(o=>o.crv).id;await ev(id=>__t.sel([id]),cv);await type('CurvatureGraph');ok((await ev(()=>__t.combOn())).includes(cv),'comb on '+await hint());
await type('ZoomExtents');await pg.screenshot({path:__dirname+'/out/R4.png'});
await type('CurvatureGraphOff');ok((await ev(()=>__t.combOn())).length===0,'comb off');
// rational reference: cylinder
await fresh();await type('Cylinder');await type('0,0,0');await type('0.5');await type('1');
const cy=(await objs())[0].id;
const pl=await mkP([0.6,-0.5,1.05],[1.6,0.5,1.05]);
await type('SelNone');await type('MatchSrf');await clk('top',[1.2,0,1.05]);await clk('top',[0,0.45,1]);await rclk();await W(100);
await pg.selectOption('#o_g1','G2');await pg.click('#oapply');await W(200);
console.log('matchsrf cyl',await hint());c=await cont();console.log('cyl cont',JSON.stringify(c));
// car template: sym edge shows
await fresh();await type('CarBase');await W(300);c=await cont();console.log('car',JSON.stringify(c));ok(c.some(r=>r.sym&&r.lvl===2),'car body: symmetry plane is G2');
await pg.screenshot({path:__dirname+'/out/R5.png'});
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
