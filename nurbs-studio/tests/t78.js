const L=require('./lib.js');
// Curve tools: Fillet, MatchCrv, BlendCrv
(async()=>{const T=await L();const {pg,W,ev,type,ok}=T;await T.fresh();
const sel=async p=>{const [x,y]=await ev(p=>{const r=__t.panes[p].el.getBoundingClientRect();return [r.left+r.width/2,r.bottom-15]},p);await pg.mouse.click(x,y);await W(50);};
await sel('top');
const geo=()=>ev(()=>__t.objs.filter(o=>o.type==='curve'&&!o.dim).map(o=>({id:o.id,p:o.p,n:o.cv.length,a:__t.crvAt(o,0).slice(0,3),b:__t.crvAt(o,1).slice(0,3)})));
const near=(a,b,e=1e-6)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])<e;
// two lines in an L: fillet r=0.2, joined
await type('Line');await type('0,0,0');await type('2,0,0');await W(80);await type('Line');await type('0,0,0');await type('0,2,0');await W(80);
await type('Fillet');await type('0.2');await type('1.5,0,0');await type('0,1.5,0');await W(200);let h=await T.hint();console.log(h);
let g=await geo();console.log(JSON.stringify(g));
ok(g.length===1&&/jointes/.test(h),'Fillet: one joined curve');
const ends=[g[0].a,g[0].b];ok(ends.some(e=>near(e,[2,0,0]))&&ends.some(e=>near(e,[0,2,0])),'Fillet keeps the far ends');
// the arc: radius 0.2 centred (0.2,0.2), the point at 45° lies at distance 0.2 from the centre
const arc=await ev(id=>{const o=__t.objs.find(o=>o.id===id);let m=1e9,M=0;for(let i=0;i<=400;i++){const q=__t.crvAt(o,i/400);const d=Math.hypot(q[0]-.2,q[1]-.2);if(q[0]<.2&&q[1]<.2){m=Math.min(m,d);M=Math.max(M,d);}}
  let dmin=1e9;for(let i=0;i<=2000;i++){const q=__t.crvAt(o,i/2000);dmin=Math.min(dmin,Math.hypot(q[0],q[1]));}return {m,M,dmin};},g[0].id);console.log(JSON.stringify(arc));
ok(Math.abs(arc.m-.2)<1e-6&&Math.abs(arc.M-.2)<1e-6,'Fillet: arc of radius 0.2 tangent at (0.2,0) and (0,0.2)');ok(Math.abs(arc.dmin-(Math.SQRT2*.2-.2))<1e-4,'Fillet: corner rounded');
await type('Undo');await W(150);g=await geo();ok(g.length===2,'Undo restores the two lines');
// fillet without join: an arc is added, the lines trimmed
await type('Fillet');await type('Joindre');await type('0.3');await type('1,0,0');await type('0,1,0');await W(200);g=await geo();console.log(JSON.stringify(g));
ok(g.length===3&&g.some(c=>c.p===2&&[c.a,c.b].some(e=>near(e,[.3,0,0]))),'Fillet Joindre=Non: arc + 2 trimmed lines');
await ev(()=>{__t.objs.splice(0);});await type('SelNone');
// MatchCrv G2: a curved target, a straight-ish curve matched to its start
await type('Curve');await type('0,0,0');await type('1,0.5,0');await type('2,0,0');await type('3,1,0');await pg.keyboard.press('Enter');await W(150);
await type('Curve');await type('-2,1,0');await type('-1.5,1.4,0');await type('-1,0.6,0');await type('-0.5,0.5,0');await pg.keyboard.press('Enter');await W(150);
g=await geo();const [B,A]=g;
await type('MatchCrv');await type('-0.5,0.5,0');await type('0,0,0');await W(150);
ok(await ev(()=>document.querySelectorAll('#opts input[type=radio]').length===10),'MatchCrv dialog: G0..G4 on each side');
await pg.click('#opts input[name=g0][value="2"]');await pg.click('#opts input[name=g1][value="2"]');await pg.keyboard.press('Enter');await W(200);h=await T.hint();console.log(h);
// the new curve (point 1 = the end of A, point 2 = the start of B): G2 to B; A itself unchanged
const m=await ev(([ia,ib])=>{const a=__t.objs[__t.objs.length-1],a0=__t.objs.find(o=>o.id===ia),b=__t.objs.find(o=>o.id===ib),[Pa,a1,a2]=__t.crvD2(a,1),[Pb,b1,b2]=__t.crvD2(b,0),n=v=>Math.hypot(...v),u=v=>v.map(x=>x/n(v));
  const ka=__t.curvVec(a1,a2),kb=__t.curvVec(b1,b2);return {g0:n(Pa.map((x,i)=>x-Pb[i])),g1:n(u(a1).map((x,i)=>x-u(b1)[i])),ka,kb,g2:n(ka.map((x,i)=>x-kb[i])),start:__t.crvAt(a0,0).slice(0,3)};},[A.id,B.id]);console.log(JSON.stringify(m));
ok(m.g0<1e-9&&m.g1<1e-6&&m.g2<1e-4*(1+Math.hypot(...m.kb)),'MatchCrv G2: position, tangent and curvature match');ok(near(m.start,[-2,1,0]),'MatchCrv: the other end stays');
// MatchCrv G4: derivatives up to 4 equal (same speed, so C4)
await type('Undo');await W(100);await type('MatchCrv');await type('-0.5,0.5,0');await type('0,0,0');await W(150);await pg.click('#opts input[name=g0][value="4"]');await pg.click('#opts input[name=g1][value="4"]');await pg.click('#dok');await W(200);
const m4=await ev(([ia,ib])=>{const a=__t.objs[__t.objs.length-1],b=__t.objs.find(o=>o.id===ib),n=v=>Math.hypot(...v),DA=__t.crvDn(a,1,4),DB=__t.crvDn(b,0,4),s=n(DA[1])/n(DB[1]);
  return {p:a.p,e:[1,2,3,4].map(k=>n(DA[k].map((x,i)=>x-DB[k][i]*s**k))/Math.max(n(DA[k]),1e-6))};},[A.id,B.id]);console.log(JSON.stringify(m4));ok(m4.p>=4&&m4.e.every(x=>x<1e-5),'MatchCrv G4: derivatives 1-4 continue those of the target');
await type('Undo');await W(100);await type('MatchCrv');await type('-0.5,0.5,0');await type('0,0,0');await W(100);await pg.click('#opts input[name=g0][value="2"]');await pg.keyboard.press('Enter');await W(200);
await type('Undo');await W(100); // back to the two curves
// BlendCrv: Rhino-style dialog, G2 / G1, a handle dragged in the view
await type('SelNone');await type('BlendCrv');await type('3,1,0');await type('-2,1,0');await W(200);
const vis=await ev(()=>document.querySelector('#opts').classList.contains('show')&&!!document.querySelector('#binv1'));ok(vis,'BlendCrv dialog shown');
await pg.click('#opts input[name=g1][value="1"]');await W(50);
let hp=await ev(()=>__t.hdlPts());console.log('handles',hp.length);ok(hp.length===5,'5 points: 2 blend points + 2 + 1 handles');
const h0=hp[1],L0=Math.hypot(h0[0]-hp[0][0],h0[1]-hp[0][1]);let [sx,sy]=await ev(q=>__t.scr('top',q),h0);
const [ex,ey]=await ev(([a,b])=>{const d=[b[0]-a[0],b[1]-a[1],0];return __t.scr('top',[a[0]+d[0]*2,a[1]+d[1]*2,0]);},[hp[0],h0]);
await pg.mouse.move(sx,sy);await pg.mouse.down();await pg.mouse.move((sx+ex)/2,(sy+ey)/2);await pg.mouse.move(ex,ey);await pg.mouse.up();await W(100);
hp=await ev(()=>__t.hdlPts());const L1=Math.hypot(hp[1][0]-hp[0][0],hp[1][1]-hp[0][1]);console.log('handle',L0,L1);ok(Math.abs(L1/L0-2)<.05,'dragging the handle doubles it');
await pg.click('#dok');await W(200);
g=await geo();const bl=g[g.length-1];console.log(JSON.stringify(bl));ok(g.length===3&&bl.p===4,'BlendCrv: degree 4 for G2/G1');
const bc=await ev(([ib,ia,ic])=>{const b=__t.objs.find(o=>o.id===ib),a=__t.objs.find(o=>o.id===ia),c=__t.objs.find(o=>o.id===ic),n=v=>Math.hypot(...v),u=v=>v.map(x=>x/n(v)),dd=(x,y)=>n(x.map((v,i)=>v-y[i]));
  const [P0,c1,c2]=__t.crvD2(c,0),[Q,b1,b2]=__t.crvD2(b,1),[P1,d1]=__t.crvD2(c,1),[R,e1]=__t.crvD2(a,0);
  return {g0a:dd(P0,Q),g1a:dd(u(c1),u(b1)),g2a:dd(__t.curvVec(c1,c2),__t.curvVec(b1,b2)),g0b:dd(P1,R),g1b:dd(u(d1),u(e1))};},[B.id,A.id,bl.id]);console.log(JSON.stringify(bc));
ok(bc.g0a<1e-9&&bc.g1a<1e-6&&bc.g2a<1e-5,'BlendCrv: G2 at the first end');ok(bc.g0b<1e-9&&bc.g1b<1e-6,'BlendCrv: G1 at the second end');
// G4 both sides, joined
await type('Undo');await W(100);await type('BlendCrv');await type('3,1,0');await type('-2,1,0');await W(150);
await pg.click('#opts input[name=g0][value="4"]');await pg.click('#opts input[name=g1][value="4"]');await pg.click('#bjoin');await pg.click('#dok');await W(200);
g=await geo();console.log(JSON.stringify(g));ok(g.length===1&&g[0].p===9,'BlendCrv G4/G4 joined: one curve of degree 9');
await type('ZoomExtents');await W(300);await pg.screenshot({path:__dirname+'/out/CRVT1.png'});
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
