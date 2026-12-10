// Generates a ~30 MB Atelier NURBS scene (JSON) like a big STEP import: trimmed and untrimmed degree-3 surfaces and curves.
// Deterministic (seeded), so timings compare across runs. Usage: node gen30.js [targetMB] > scene.json
const MB=+(process.argv[2]||30);let s=1;const R=()=>(s=(s*16807)%2147483647)/2147483647;
const kn=(n,p)=>{const k=[];for(let i=0;i<=p;i++)k.push(0);for(let i=1;i<n-p;i++)k.push(i/(n-p));for(let i=0;i<=p;i++)k.push(1);return k};
const objs=[];let id=1,size=0;const target=MB*1e6;
while(size<target){const gx=(id%60)*1.2,gy=Math.floor(id/60)%60*1.2,gz=Math.floor(id/3600)*1.5,n=6+Math.floor(R()*5),m=6+Math.floor(R()*5);
  if(id%7===0){const cv=[];for(let i=0;i<n*2;i++)cv.push([gx+i*.05,gy+R()*.3,gz+R()*.2,1]);objs.push({id:id++,type:'curve',name:'Courbe '+id,color:'#ffd27a',colorBy:'layer',layer:1,vis:true,sym:false,p:3,k:kn(n*2,3),cv});}
  else{const cv=[];for(let i=0;i<n;i++){const r=[];for(let j=0;j<m;j++)r.push([gx+i/(n-1),gy+j/(m-1),gz+Math.sin(i+j+id)*.1+R()*.05,1]);cv.push(r)}
    const o={id:id++,type:'surface',name:'Face '+id,color:'#c9ced6',colorBy:'layer',layer:1,vis:true,sym:false,pu:3,pv:3,ku:kn(n,3),kv:kn(m,3),cv};
    if(id%3===0){const N=120,uv=[];for(let t=0;t<N;t++){const a=t/N*2*Math.PI;uv.push([.5+.45*Math.cos(a)*(1+.05*Math.sin(5*a)),.5+.45*Math.sin(a)])}uv.push(uv[0]);o.trims=[{uv,keep:'in'}];}
    objs.push(o);}
  size+=JSON.stringify(objs[objs.length-1]).length;}
process.stdout.write(JSON.stringify({v:3,objs,nextId:id,layers:[{id:1,name:'Défaut',color:'#c9ced6',vis:true,lock:false}],curLayer:1,notes:[]}));
