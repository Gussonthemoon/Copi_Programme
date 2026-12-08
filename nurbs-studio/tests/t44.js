const L=require('./lib.js');
(async()=>{const T=await L();const {pg,W,ev,ok,type,fresh}=T;
await fresh();await type('Sphere');await type('0,0,0');await type('0.5');console.log('sphere',JSON.stringify(await ev(()=>__t.cont())));
await fresh();await type('CarBase');await W(300);
const t=await ev(()=>{const a=performance.now();for(let i=0;i<5;i++)__t.cont();return (performance.now()-a)/5});console.log('buildCont car ms',t.toFixed(1));
console.log('ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
