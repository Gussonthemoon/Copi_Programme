const L=require('./lib.js');
(async()=>{const T=await L();const {pg,W,ev,type,hint}=T;await T.fresh();
await ev(()=>{__t.prefs?0:0});await pg.evaluate(()=>{localStorage.setItem('x','1')});
await type('Capot');let h='';for(let i=0;i<400&&!/terminé|arrêté/.test(h);i++){await W(500);h=await hint();}
console.log(h);const c=await ev(()=>__t.cont());console.log(JSON.stringify(c));
await pg.screenshot({path:__dirname+'/out/D1.png'});console.log('ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
