const L=require('./lib.js');
// RemoveStackedKnots: a surface with an inner knot repeated (as older EdgeOfControl could leave) is broken along that line
// (G0); the repair keeps one knot per line, the surface is smooth again and stays close; points mode warns about it.
(async()=>{const T=await L();const {pg,W,ev,type,ok,P,hint}=T;await T.fresh();
await type('Plane');await type('0,0,0');await type('6,6,0');await type('SelNone');
await ev(()=>{const o=__t.objs.find(o=>o.type==='surface');const ins=(U,x)=>{const i=U.findIndex(y=>y>x);U.splice(i,0,x)};
  // stack 0.4 three times and 0.6 three times along u and v: Bezier pieces that only touch
  const s={ku:[0,0,0,0,.4,.4,.4,.6,.6,.6,1,1,1,1],kv:[0,0,0,0,.4,.4,.4,.6,.6,.6,1,1,1,1]};o.ku=s.ku;o.kv=s.kv;
  const n=10;o.cv=[...Array(n)].map((_,i)=>[...Array(n)].map((_,j)=>[6*i/(n-1),6*j/(n-1),0,1]));o.cv[4][5][2]=1.5;o.cv[5][5][2]=1.2;__t.sel([o.id]);});
const kink=()=>ev(()=>{const o=__t.objs.find(o=>o.type==='surface'),d=1e-4,f=u=>__t.srfPt(o,u,.5)[2];
  const sl=(u)=>[(f(u)-f(u-d))/d,(f(u+d)-f(u))/d];return Math.max(...[.4,.6].map(u=>{const [a,b]=sl(u);return Math.abs(a-b)}));});
const k0=await kink();console.log('kink before',k0);ok(k0>0.05,'the stacked surface has a slope break');
await type('PointsOn');await W(200);ok(/nœuds empilés/.test(await hint()),'points mode warns: '+await hint());
await type('PointsOff');await type('SelAll');await type('RemoveStackedKnots');await W(300);console.log(await hint());
const r=await ev(()=>{const o=__t.objs.find(o=>o.type==='surface');return {ku:o.ku,kv:o.kv}});console.log(r);
const k1=await kink();console.log('kink after',k1);
ok(r.ku.join()==='0,0,0,0,0.4,0.6,1,1,1,1'&&r.kv.join()===r.ku.join(),'one knot per line');ok(k1<1e-3,'no slope break any more (smooth)');
console.log("FAILS",T.fails(),"ERRS",T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
