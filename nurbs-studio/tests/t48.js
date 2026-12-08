const L=require('./lib.js');
(async()=>{const T=await L();const {pg,W,ev,hint,type}=T;const fs=require('fs');
await type('Script');await W(200);await pg.fill('#o_scriptDelay','0');await pg.dispatchEvent('#o_scriptDelay','change');await pg.fill('#scriptTxt',fs.readFileSync('hood2.txt','utf8'));await pg.click('#oapply');
for(let i=0;i<900&&!/terminé|arrêté/.test(await hint());i++)await W(200);console.log(await hint());
// look from the front, above, like the photo: orbit the Perspective with the arrow keys
const P0=await ev(()=>{const r=__t.panes.persp.el.getBoundingClientRect();return [r.right-20,r.bottom-20]});await pg.mouse.click(P0[0],P0[1]);
for(const [k,n] of [['ArrowLeft',+process.argv[2]||0],['ArrowRight',+process.argv[3]||0],['ArrowUp',+process.argv[4]||0],['ArrowDown',+process.argv[5]||0]])for(let i=0;i<n;i++){await pg.keyboard.press(k);await W(20);}
await W(500);await pg.screenshot({path:__dirname+'/out/V1.png'});
await type('Shaded');await type('CurvatureAnalysis');await pg.keyboard.press('Enter');await W(800);await pg.screenshot({path:__dirname+'/out/V2.png'});
await T.b.close();})();
