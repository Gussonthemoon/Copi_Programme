const L=require('./lib.js');
(async()=>{const T=await L();const {pg,W,ev,ok,hint,type}=T;const fs=require('fs');
const script=fs.readFileSync(process.argv[2]||'hood.txt','utf8');const shots=(process.argv[3]||'').split(',').filter(Boolean);
await type('Script');await W(200);await pg.fill('#o_scriptDelay','40');await pg.dispatchEvent('#o_scriptDelay','change');await pg.fill('#scriptTxt',script);await pg.click('#oapply');
const hints=[];let last='';const t0=Date.now();
for(;;){await W(150);const h=await hint();if(h!==last){hints.push(h);last=h;if(/^\[ERR\]/.test(h))console.log('HINT',h);
  const m=shots.find(s=>h.includes(s));if(m)await pg.screenshot({path:__dirname+'/out/H_'+shots.indexOf(m)+'.png'});}
 if(/terminé|arrêté/.test(h)||Date.now()-t0>240000)break;}
console.log(hints.filter(h=>/Capot|Loft|Raccord|Symétrie|ERR|terminé|arrêté/.test(h)).join('\n'));
console.log('objs',JSON.stringify(await ev(()=>__t.objs.filter(o=>o.type==='surface').map(o=>[o.name,o.sym,o.links,o.rmat,o.color,o.colorBy]))));
console.log('cont',JSON.stringify(await ev(()=>__t.cont())));
await W(800);await pg.screenshot({path:__dirname+'/out/H_end.png'});
console.log('ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
