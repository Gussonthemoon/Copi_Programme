const L=require('./lib.js');
(async()=>{const T=await L();const {pg,W,ev,type,hint}=T;
await type('Plane');await type('0,0,0');await type('1,1,0');await type('SelSrf');await W(200);
console.log(await ev(()=>[!!document.querySelector('#props #pCol'),document.querySelector('#props').innerHTML.slice(0,200)]));
await type('Script');await pg.fill('#scriptTxt','Set pMat solid\nSet pRcol #70767c');await pg.click('#oapply');await W(3000);console.log(await hint());
console.log(await ev(()=>JSON.stringify(__t.objs.map(o=>[o.rmat,o.color,o.colorBy]))));await T.b.close();})();
