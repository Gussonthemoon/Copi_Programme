const L=require('./lib.js');
(async()=>{const T=await L();const {pg,W,ev,type,hint,ok,objs}=T;await T.fresh();
await ev(()=>{});await type('Capot');let h='';for(let i=0;i<400&&!/Capot terminé/.test(h);i++){await W(500);h=await hint();}
let o=await objs();const n0=o.filter(x=>!x.crv).length;
// select every surface with a click-band equivalent: SelSrf, then Explode
await type('SelSrf');await type('Explode');await W(300);console.log(await hint());
o=await objs();const S=o.filter(x=>!x.crv);
ok(S.length===2*n0&&n0===2,'4 independent surfaces: '+S.map(x=>x.name).join(' | '));
const c=await ev(()=>__t.cont());console.log(JSON.stringify(c));
ok(await ev(()=>__t.objs.every(o=>!o.links)),'links released');
// move one mirror half away: it really is separate
await type('SelNone');await ev(id=>__t.sel([id]),S[S.length-1].id);await type('Move');await type('0,0,0');await type('0,-0.5,0');await W(300);const mv=await ev(id=>{const o=__t.objs.find(x=>x.id===id);return o.cv.flat().map(q=>q[1])},S[S.length-1].id);ok(Math.max(...mv)<-0.4,'mirror piece moved whole: max y '+Math.max(...mv).toFixed(3));
await type('ZoomExtents');await pg.screenshot({path:__dirname+'/out/X1.png'});
await type('SelNone');await type('SelCrv');await type('Explode');await W(200);console.log('crv',await hint());
// plain surface: message, no hang
await T.fresh();await type('Plane');await type('0,0,0');await type('1,1,0');await type('Explode');await W(200);console.log('plane',await hint(),await T.busy());
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
