const L=require('./lib.js');
// Pen modelling: ElasticLine (pull a point / the whole line, hardness, undo inside the mode, eraser), CharacterLine, PushPull, SketchSection, SketchHighlight
(async()=>{const T=await L();const {pg,W,ev,type,ok}=T;const {scr,stroke,along,line}=require('./penlib.js')(T);await T.fresh();
await ev(()=>localStorage.setItem('atelier-pen-tuto-off','1'));
const zAt=(u,v)=>ev(([u,v])=>{const o=__t.objs.find(o=>!__t.isCrv(o));const a=o.ku[o.pu],b=o.ku[o.ku.length-1-o.pu],c=o.kv[o.pv],d=o.kv[o.kv.length-1-o.pv];return __t.srfPt(o,a+(b-a)*u,c+(d-c)*v)[2]},[u,v]);
const zGrid=()=>ev(()=>{const o=__t.objs.find(o=>!__t.isCrv(o)),r=[];const a=o.ku[o.pu],b=o.ku[o.ku.length-1-o.pu],c=o.kv[o.pv],d=o.kv[o.kv.length-1-o.pv];for(let i=0;i<=20;i++)for(let j=0;j<=20;j++){const q=__t.srfPt(o,a+(b-a)*i/20,c+(d-c)*j/20);r.push(q)}return r});
const plane=async()=>{await T.fresh();await type('Plane');await type('0,0,0');await type('2,2,0');await W(100);};
const ptOn=async(x,y)=>{const P=await ev(([x,y])=>{const o=__t.objs.find(o=>!__t.isCrv(o));return __t.srfClosest(o,[x,y,10])},[x,y]);return P.S;};
// --- Trait élastique
await plane();await type('ElasticLine');await W(100);ok(await ev(()=>!!document.querySelector('#elH')),'ElasticLine opens its card');
await stroke('persp',await along('persp',[[.4,1,0],[1.6,1,0]],20));console.log(await T.hint());
let st=await ev(()=>{const o=__t.objs[0];return o.elastic&&{n:o.elastic.lines.length,np:o.elastic.lines[0].P.length,h:o.elastic.lines[0].h[3]}});
ok(st&&st.n===1&&st.np>=12&&Math.abs(st.h-(.5-.12)/.7)<1e-9,'a stroke on the surface becomes an elastic line (pen pressure 0.5 → hardness '+(st&&st.h)+')');
ok(Math.abs(await zAt(.5,.5))<1e-12,'laying the line does not change the shape');
const m=await scr('persp',[1,1,0]);await stroke('persp',line(m,[m[0],m[1]-15],10));console.log(await T.hint());
let zc=await zAt(.5,.5),G=await zGrid();console.log('pull z',zc);
ok(zc>.05&&zc<.5,'pulling the middle of the line lifts the surface ('+zc.toFixed(3)+')');
{const n=await ev(()=>{const o=__t.objs[0];return [o.cv.length,o.cv[0].length,o.pu,o.pv]});console.log('CV',n);ok(n[0]<=40&&n[1]<=40&&n[2]>=3&&n[3]>=3,'few control points, degree 3: light and curvature continuous ('+n[0]+' × '+n[1]+')');}
ok(Math.max(...G.filter(q=>Math.hypot(q[0]-1,q[1]-1)>1.3).map(q=>Math.abs(q[2])))<1e-9,'the pull stays local: corners untouched');
const prof=[0,.1,.2,.3,.4].map(d=>G.filter(q=>Math.abs(q[0]-1)<1e-9&&Math.abs(Math.abs(q[1]-1)-d)<1e-9).map(q=>q[2])[0]);console.log('across',prof.map(x=>x.toFixed(4)).join(' '));
ok(prof.every((z,i)=>!i||z<=prof[i-1]+1e-9),'across the line the surface falls smoothly');
const al=[.2,.35,.5,.65,.8].map(u=>G.find(q=>Math.abs(q[1]-1)<1e-9&&Math.abs(q[0]-2*u)<1e-9)[2]);ok(al[2]>al[0]&&al[2]>al[4],'pulling one point: the line bends around it ('+al.map(x=>x.toFixed(3)).join(' ')+')');
// hardness slider: hard = narrower ridge
const ratio=async()=>(await zAt(.5,.56))/(await zAt(.5,.5));const r0=await ratio();
await ev(()=>{const e=document.querySelector('#elH');e.value=1;e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'))});await W(200);const r1=await ratio();console.log('ratio soft/hard',r0,r1);
ok(r1<r0-.05,'hardness 1 gives a tighter crest ('+r0.toFixed(3)+' → '+r1.toFixed(3)+')');
// Ctrl+Z inside the mode
await pg.keyboard.press('Control+z');await W(200);ok(Math.abs(await ratio()-r0)<1e-6&&await ev(()=>__t.cur()),'Ctrl+Z undoes the hardness and the tool stays open');
// whole line with Shift: every point of the line moves by the same amount
const linePt=()=>ev(()=>{const L=__t.objs[0].elastic.lines[0];const i=L.P.length>>1;return L.P[i].map((x,k)=>x+L.D[i][k])});const D0=await ev(()=>__t.objs[0].elastic.lines[0].D);
let m2=await scr('persp',await linePt());await stroke('persp',line(m2,[m2[0],m2[1]-40],10),{shift:true});
const dD=await ev(D0=>__t.objs[0].elastic.lines[0].D.map((d,i)=>d.map((x,k)=>x-D0[i][k])),D0);const dz=dD.map(d=>d[2]);console.log('whole',Math.min(...dz),Math.max(...dz));
ok(Math.min(...dz)>0&&Math.max(...dz)-Math.min(...dz)<1e-9&&(await ev(()=>__t.objs[0].elastic.lines.length))===1,'Shift pulls the whole line evenly');
// eraser removes the line and the surface comes back
m2=await scr('persp',await linePt());await stroke('persp',[m2,m2],{eraser:true});ok(Math.abs(await zAt(.5,.5))<1e-9&&(await ev(()=>__t.objs[0].elastic.lines.length))===0,'the eraser removes the line: the surface returns flat');
// Ctrl: a straight elastic line, even from a wobbly hand
const nl0=await ev(()=>__t.objs[0].elastic.lines.length);
const wob=[];for(let i=0;i<=20;i++){const q=await scr('persp',[.4+1.2*i/20,1+.08*Math.sin(i*1.9),0]);wob.push(q)}await stroke('persp',wob,{ctrl:true});
const Ls=await ev(()=>{const L=__t.objs[0].elastic.lines;return L[L.length-1].P});const a=Ls[0],b=Ls[Ls.length-1],yd=Math.max(...Ls.map(q=>Math.abs(q[1]-(a[1]+(b[1]-a[1])*(q[0]-a[0])/(b[0]-a[0])))));
ok((await ev(()=>__t.objs[0].elastic.lines.length))===nl0+1&&yd<1e-3,'Ctrl + stroke lays a straight elastic line (off by '+yd.toFixed(4)+')');
await pg.keyboard.press('Control+z');await W(150);
// a stroke started beside the surface takes it as soon as the pen crosses it; one that never touches a surface says so; no text gets selected
await stroke('persp',await along('persp',[[-.6,1,0],[1.4,1,0]],24));ok((await ev(()=>__t.objs[0].elastic.lines.length))===1,'a stroke started off the surface still lays a line on it');
const L1=await ev(()=>__t.objs[0].elastic.lines[0].P);ok(L1.every(q=>q[0]>-1e-6),'the line keeps only the part on the surface');
await pg.keyboard.press('Control+z');await W(150);
await stroke('persp',await along('persp',[[3,3,0],[4,3.5,0]],10));ok(/aucune surface/.test(await T.hint())&&(await ev(()=>__t.objs[0].elastic.lines.length))===0,'a stroke that touches no surface says so');
const bx=await ev(()=>{const r=__t.panes.persp.el.getBoundingClientRect();return [r.left+r.width-40,r.top+r.height-40]});await pg.mouse.move(bx[0],bx[1]);await pg.mouse.down();await pg.mouse.move(bx[0]-200,bx[1]-150,{steps:8});await pg.mouse.up();await W(100);
ok(await ev(()=>getSelection().toString()==='')&&/aucune surface|trop court/.test(await T.hint()),'a real mouse drag selects no page text and says why nothing was laid ('+JSON.stringify(await ev(()=>getSelection().toString().slice(0,40)))+' / '+(await T.hint())+')');
await pg.keyboard.press('Escape');await W(150);ok(!(await ev(()=>__t.cur())),'Escape ends the mode');
// --- Ligne de caractère (strong pressure = hard crest, pulled automatically)
await plane();await type('CharacterLine');await stroke('persp',await along('persp',[[.3,1,0],[1.7,1,0]],20),{p:.95});console.log(await T.hint());
zc=await zAt(.5,.5);st=await ev(()=>__t.objs[0].elastic.lines[0].h);ok(zc>.02&&Math.min(...st.slice(2,-2))>.9&&/arête vive/.test(await T.hint()),'CharacterLine: a strong stroke raises a hard crest (z '+zc.toFixed(3)+')');
await pg.keyboard.press('Escape');await W(100);
await plane();await type('CharacterLine');await stroke('persp',await along('persp',[[.3,1,0],[1.7,1,0]],20),{p:.1});ok(Math.abs(await zAt(.5,.5))<1e-12&&/douce/.test(await T.hint()),'CharacterLine: a light stroke leaves a soft line without a pull');await pg.keyboard.press('Escape');await W(100);
// --- Pousser
await plane();await type('PushPull');const c=await scr('persp',[1,1,0]);await stroke('persp',line([c[0]-10,c[1]],[c[0]+10,c[1]],6),{p:1});zc=await zAt(.5,.5);console.log('push',zc,await T.hint());
ok(zc>0&&/bombée/.test(await T.hint()),'PushPull bulges the surface toward the viewer');
await stroke('persp',line([c[0]-10,c[1]],[c[0]+10,c[1]],6),{p:1,alt:true});await stroke('persp',line([c[0]-10,c[1]],[c[0]+10,c[1]],6),{p:1,alt:true});const z2=await zAt(.5,.5);ok(z2<zc&&/creusée/.test(await T.hint()),'Alt digs');
const br=await ev(()=>{const p=__t.panes.persp;return p.cam.position.distanceTo(new p.cam.position.constructor(1,1,0))*2*Math.tan(p.cam.fov*Math.PI/360)/p.el.clientHeight});const reach=br*(40*1.5+10);console.log('brush reach',reach);
G=await zGrid();ok(Math.max(...G.filter(q=>Math.hypot(q[0]-1,q[1]-1)>reach*1.05).map(q=>Math.abs(q[2])))<1e-9&&G.some(q=>Math.hypot(q[0]-1,q[1]-1)>reach*1.05),'the brush stays local (reach '+reach.toFixed(2)+')');await pg.keyboard.press('Escape');await W(100);
// --- Coupe voulue: in the Front view, a flat top drawn over a sphere becomes its section
await T.fresh();await type('Sphere');await type('0,0,0');await type('1');await W(100);await type('SketchSection');
const fr=await Promise.all(Array.from({length:25},(_,i)=>scr('front',[-.55+1.1*i/24,0,.8])));await stroke('front',fr,{wait:3000});console.log(await T.hint());
const top=await ev(()=>{const o=__t.objs[0],c=__t.srfClosest(o,[0,-.3,2]);return {z:c.S[2],y:c.S[1]}});const side=await ev(()=>__t.srfClosest(__t.objs[0],[0,-3,0]).S);console.log('top',top,side);
ok(/Coupe redessinée/.test(await T.hint())&&top.z<.9,'SketchSection: the top of the sphere is flattened toward the drawn line (z '+top.z.toFixed(3)+')');
const res=+(await T.hint()).match(/écart restant ([\d.,]+)/)[1].replace(',','.');ok(res<30,'the section follows the stroke within '+res+' mm');
ok(Math.abs(Math.hypot(...side)-1)<1e-6,'away from the stroke the sphere is unchanged');await pg.keyboard.press('Escape');await W(100);
// --- Redessiner le reflet (sphere)
await T.fresh();await type('Sphere');await type('0,0,0');await type('1');await W(100);await type('SketchHighlight');ok(await ev(()=>__t.analysis())==='zebra','SketchHighlight turns the zebra on');
const S0=await ev(()=>{const o=__t.objs[0],cam=__t.panes.persp.cam.position.toArray(),d=Math.hypot(...cam);const n=cam.map(x=>x/d);const e1=[-n[1],n[0],0].map(x=>x/Math.hypot(n[0],n[1]));const e2=[n[1]*e1[2]-n[2]*e1[1],n[2]*e1[0]-n[0]*e1[2],n[0]*e1[1]-n[1]*e1[0]];return Array.from({length:21},(_,i)=>{const t=(i/20-.5)*1.2;const q=[0,1,2].map(k=>n[k]*Math.cos(t*.5)+e1[k]*Math.sin(t)*.8+e2[k]*.2);const l=Math.hypot(...q);return q.map(x=>x/l)})});
await stroke('persp',await Promise.all(S0.map(q=>scr('persp',q))),{wait:6000});console.log(await T.hint());const mm=(await T.hint()).match(/([\d.]+) → ([\d.]+)/);
ok(mm&&+mm[2]<+mm[1],'SketchHighlight: the stripe edge moves toward the drawn line ('+(mm&&mm[0])+')');
await pg.keyboard.press('Escape');await W(100);
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
