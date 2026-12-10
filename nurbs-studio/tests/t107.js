const L=require('./lib.js'),fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
// Big scenes: the outliner builds only the rows in sight (a few dozen among hundreds), scrolling shows the next ones at
// their place, a click on a row selects its object; picking through the boxes and the BVH finds what a full search finds
(async()=>{const T=await L();const {pg,W,ev,ok}=T;
const scene=path.join(__dirname,'out','batch_scene.json');if(!fs.existsSync(scene))fs.writeFileSync(scene,execFileSync('node',[path.join(__dirname,'perf','gen30.js'),'1.5'],{maxBuffer:1<<28}));
await ev(async t=>{await __t.P.loadSceneText('s.json',t,'open');},fs.readFileSync(scene,'utf8'));await W(1500);
const n=await ev(()=>__t.objs.length);ok(n>300,'scene of '+n+' objects');
let r=await ev(()=>{const el=document.querySelector('#outl');return {rows:el.querySelectorAll('.it').length,h:el.scrollHeight,first:el.querySelector('.it').dataset.id}});
ok(r.rows>5&&r.rows<80,'only the rows in sight are built: '+r.rows);ok(r.first==String(await ev(()=>__t.objs[0].id)),'first row = first object');
await ev(()=>{const el=document.querySelector('#outl');el.scrollTop=el.scrollHeight/2;el.dispatchEvent(new Event('scroll'));});await W(200);
r=await ev(()=>{const el=document.querySelector('#outl'),b=el.getBoundingClientRect();const it=[...el.querySelectorAll('.it')].find(x=>{const q=x.getBoundingClientRect();return q.top>=b.top&&q.bottom<=b.bottom});
  const k=__t.objs.findIndex(o=>String(o.id)===it.dataset.id);return {k,id:+it.dataset.id,x:it.getBoundingClientRect().left+20,y:it.getBoundingClientRect().top+5,name:it.querySelector('span').textContent}});
ok(Math.abs(r.k-n/2)<n*0.1,'scrolled half way: row '+r.k+' of '+n+' in sight');
ok(r.name===await ev(id=>__t.objs.find(o=>o.id===id).name,r.id),'row shows its object');
await pg.mouse.click(r.x,r.y);await W(200);ok(JSON.stringify(await ev(()=>__t.selObjs))===JSON.stringify([r.id]),'clicking the row selects its object');
// picking: same object as a search through every drawing (no box, no BVH)
const cmp=await ev(()=>{const P=__t.panes.persp,R=P.el.getBoundingClientRect();let same=0,tot=0,hits=0;const rc=__t.ev('rayCandidates'),w=__t.ev('world');
  for(let i=1;i<30;i++)for(let j=1;j<20;j++){const e={clientX:R.left+R.width*i/30,clientY:R.top+R.height*j/20};
    const a=__t.P.objHit(P,e);__t.ev('rayCandidates = () => world.children');const b=__t.P.objHit(P,e);__t.ev('rayCandidates = '+rc.toString());
    tot++;if(a)hits++;if((a&&a.o.id)===(b&&b.o.id))same++;}
  return {same,tot,hits};});
console.log(JSON.stringify(cmp));ok(cmp.same===cmp.tot&&cmp.hits>20,'picking with boxes and BVH = full search ('+cmp.same+'/'+cmp.tot+', '+cmp.hits+' hits)');
console.log('FAILS',T.fails());await T.b.close();process.exit(0);})();
