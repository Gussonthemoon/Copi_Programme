const L=require('./lib.js');
(async()=>{const T=await L();const {pg,W,ev,type,ok,objs,clk,clkObj}=T;await T.fresh();
const mk=async(a,b)=>{await type('Plane');await type(a);await type(b);const o=await objs();return o[o.length-1].id;};
const A=await mk('0,0,0','1,1,0'),B=await mk('2,0,0','3,1,0'),C=await mk('4,0,0','5,1,0');
const st=()=>ev(()=>__t.objs.map(o=>(o.vis?'v':'h')+(o.lock?'L':'-')).join(' '));
await ev(id=>__t.sel([id]),A);await type('Hide');await ev(id=>__t.sel([id]),B);await type('Hide');console.log(await st());
// ShowSelected: pick only B with the mouse
await type('ShowSelected');await clk('top',[2.5,0.5,0]);await pg.keyboard.press('Enter');await W(200);
ok((await st())==='h- v- v-','ShowSelected brings back the picked one only: '+await st());
await type('Show');await ev(id=>__t.sel([id]),A);await type('HideUnselected');ok((await st())==='v- h- h-','Isolate: '+await st());
await type('HideSwap');ok((await st())==='h- v- v-','HideSwap: '+await st());
await type('Show');await ev(id=>__t.sel([id]),C);await type('LockUnselected');ok((await st())==='vL vL v-','LockUnselected: '+await st());
await type('SelNone');await type('UnlockSelected');await clk('top',[0.5,0.5,0]);await pg.keyboard.press('Enter');await W(200);ok((await st())==='v- vL v-','UnlockSelected: '+await st());
await type('LockSwap');ok((await st())==='vL v- vL','LockSwap: '+await st());
// Escape during ShowSelected keeps everything hidden
await type('Unlock');await type('SelAll');await type('Hide');await type('ShowSelected');await pg.keyboard.press('Escape');await W(150);ok((await st())==='h- h- h-','Esc restores: '+await st());
await type('Show');await type('SelNone');await pg.click('.tb[data-tool="Hide"], .tb[aria-label="Masquer"]',{button:'right'}).catch(()=>{});
console.log('FAILS',T.fails(),'ERRS',T.errs.filter(e=>!/Failed to load/.test(e)));await T.b.close();})();
