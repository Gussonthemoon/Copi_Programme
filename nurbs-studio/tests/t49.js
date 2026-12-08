const L=require('./lib.js');
(async()=>{const T=await L();const {pg,W,ev,hint,type}=T;const fs=require('fs');
await type('Script');await W(200);await pg.fill('#o_scriptDelay',process.argv[2]);await pg.dispatchEvent('#o_scriptDelay','change');await pg.fill('#scriptTxt',fs.readFileSync('hood2.txt','utf8'));await pg.click('#oapply');
let last='';for(let i=0;i<200;i++){await W(250);const h=await hint()+' | '+await ev(()=>document.querySelector('#selinfo').textContent)+' | '+await ev(()=>document.querySelector('#cmdprompt').textContent);if(h!==last){console.log(i,h);last=h;}if(/terminé|arrêté/.test(h))break;}
await T.b.close();})();
