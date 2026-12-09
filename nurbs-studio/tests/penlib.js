// Pen strokes for the tests: synthetic PointerEvents of type "pen" (pressure, eraser, modifiers) dispatched on a viewport
module.exports=T=>{const {ev,W}=T;
const stub=()=>T.pg.evaluate(()=>{for(const k of ['setPointerCapture','releasePointerCapture']){const f=Element.prototype[k];Element.prototype[k]=function(id){try{f.call(this,id)}catch(e){}}}});stub(); // synthetic pointers are not 'active': capture would throw
const scr=(pid,q)=>ev(([p,q])=>__t.scr(p,q),[pid,q]);
const stroke=async(pid,pts,o={})=>{await ev(([pid,pts,o])=>{const el=__t.panes[pid].el;
  const mk=(type,[x,y],pr,btn,bs)=>new PointerEvent(type,{bubbles:true,cancelable:true,composed:true,pointerId:7,isPrimary:true,pointerType:o.mouse?'mouse':'pen',clientX:x,clientY:y,pressure:pr,button:btn,buttons:bs,shiftKey:!!o.shift,altKey:!!o.alt,ctrlKey:!!o.ctrl,tiltX:o.tilt?o.tilt[0]:0,tiltY:o.tilt?o.tilt[1]:0});
  const pr=i=>Array.isArray(o.p)?o.p[i]:(o.p??.5), bs=o.eraser?32:1;
  el.dispatchEvent(mk('pointerdown',pts[0],pr(0),o.eraser?5:0,bs));for(let i=1;i<pts.length;i++)el.dispatchEvent(mk('pointermove',pts[i],pr(i),-1,bs));el.dispatchEvent(mk('pointerup',pts[pts.length-1],0,o.eraser?5:0,0));},[pid,pts,o]);await W(o.wait??150);};
// screen points along 3D points (linear interpolation in space, n steps per segment)
const along=async(pid,Q,n=12)=>{const out=[];for(let i=0;i+1<Q.length;i++)for(let k=0;k<(i+2<Q.length?n:n+1);k++){const t=k/n;out.push(await scr(pid,Q[i].map((x,d)=>x+(Q[i+1][d]-x)*t)));}return out;};
const line=(a,b,n=20)=>Array.from({length:n+1},(_,i)=>[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n]);
return {scr,stroke,along,line,stub};};
