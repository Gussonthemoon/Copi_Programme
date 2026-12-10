// Benchmark scenes like a big car-body import: many cars side by side, each a body of degree-3 NURBS patches (half of them
// trimmed: windows, wheel arches, rounded outlines) plus character-line curves, on three layers. Deterministic (seeded).
// The file is written as it is built (a 1 GB scene never sits in memory as one string).
// Usage: node genbig.js <MB> <out.json>      e.g. node genbig.js 500 scene500.json
const fs=require('fs');const MB=+(process.argv[2]||100),out=process.argv[3]||('scene'+MB+'.json');
let seed=1;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
const kn=(n,p)=>{const k=[];for(let i=0;i<=p;i++)k.push(0);for(let i=1;i<n-p;i++)k.push(i/(n-p));for(let i=0;i<=p;i++)k.push(1);return k};
const fd=fs.openSync(out,'w');let buf=[],bl=0,size=0;const w=s=>{buf.push(s);bl+=s.length;size+=s.length;if(bl>1<<22){fs.writeSync(fd,buf.join(''));buf=[];bl=0;}};
// car body: s along the length (0 front .. 1 rear), t around the half section (0 sill .. 1 roof centre), side = ±1
const L=4.6,W=0.92,H=1.38;
function body(s,t,side,ox,oy){const x=s*L,sw=Math.sin(Math.PI*Math.min(1,Math.max(0,(s+.04)/1.06))),nose=Math.pow(sw,.35);
  const roof=Math.exp(-Math.pow((s-.55)/.23,2)),hz=.28+.42*nose+.68*roof,th=Math.PI*t/2,a=W*(.78+.22*nose)*(1-.25*roof*t*t);
  return [ox+x,oy+side*a*Math.cos(th),.18+hz*Math.sin(th)+.05*Math.sin(6*s)*Math.cos(th)];}
const r6=x=>Math.round(x*1e6)/1e6;
const trimLoop=k=>{const N=60+Math.floor(R()*80),uv=[],c=k%3,ex=.06+.04*R();for(let i=0;i<N;i++){const a=i/N*2*Math.PI;
  if(c===0)uv.push([r6(.5+.42*Math.cos(a)),r6(.5+.42*Math.sin(a))]); // round hole (wheel arch, lamp)
  else{const p=6,co=Math.cos(a),si=Math.sin(a),rr=Math.pow(Math.pow(Math.abs(co),p)+Math.pow(Math.abs(si),p),-1/p)*(.5-ex);uv.push([r6(.5+rr*co),r6(.5+rr*si)]);}} // rounded rectangle (window, panel)
  uv.push(uv[0]);return [{uv,keep:k%2?'in':'out'}];};
w('{"v":3,"objs":[');let id=1,first=true,car=0;
const put=o=>{w((first?'':',')+JSON.stringify(o));first=false;};
while(size<MB*1e6){const ox=(car%40)*6,oy=Math.floor(car/40)*3.2;const NU=24,NV=10;
  for(const side of [1,-1])for(let a=0;a<NU;a++)for(let b=0;b<NV;b++){const n=6+Math.floor(R()*5),m=6+Math.floor(R()*5),cv=[];
    for(let i=0;i<n;i++){const row=[];for(let j=0;j<m;j++){const s=(a+i/(n-1))/NU,t=(b+j/(m-1))/NV,q=body(s,t,side,ox,oy);row.push([r6(q[0]),r6(q[1]),r6(q[2]+.002*(R()-.5)),1]);}cv.push(row);}
    const glass=b>=7&&a>8&&a<18,o={id,type:'surface',name:(glass?'Vitre ':'Panneau ')+id,color:'#c9ced6',colorBy:'layer',layer:glass?2:1,vis:true,sym:false,pu:3,pv:3,ku:kn(n,3),kv:kn(m,3),cv};
    if((a*7+b*3+car)%2===0)o.trims=trimLoop(a+b+car);put(o);id++;}
  for(let c=0;c<14;c++){const t=.1+.8*c/13,side=c%2?1:-1,n=12+Math.floor(R()*8),cv=[];for(let i=0;i<n;i++){const q=body(i/(n-1),t,side,ox,oy);cv.push([r6(q[0]),r6(q[1]),r6(q[2]),1]);}
    put({id,type:'curve',name:'Ligne '+id,color:'#ffd27a',colorBy:'layer',layer:3,vis:true,sym:false,p:3,k:kn(n,3),cv});id++;}
  car++;}
w(`],"nextId":${id},"layers":[{"id":1,"name":"Caisse","color":"#c9ced6","vis":true,"lock":false},{"id":2,"name":"Vitrage","color":"#5a8fb8","vis":true,"lock":false},{"id":3,"name":"Lignes","color":"#ffd27a","vis":true,"lock":false}],"curLayer":1,"notes":[]}`);
fs.writeSync(fd,buf.join(''));fs.closeSync(fd);console.error(`${out}: ${(size/1e6).toFixed(1)} MB, ${id-1} objects, ${car} cars`);
