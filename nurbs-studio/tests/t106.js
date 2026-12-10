const L=require('./lib.js');const fs=require('fs');
// Workers: tessellation and STEP reading/writing give exactly what the page computes; the worker holds every function
// the page's tessellation and STEP code call (none missing), and a STEP opened through the worker matches one read here
(async()=>{const T=await L();const {pg,W,ev,ok}=T;
// 1. every top-level function reached from the worker's roots is in the worker
const miss=await ev(()=>{const fr=document.createElement('iframe');document.body.appendChild(fr);const PW=fr.contentWindow;
  const have=new Set(Object.keys(__t.ev('WK_FN()'))),seen=new Set(),q=[...have],out=[];
  const LOCAL=new Set(['n','hi','band','STEP','mt','objs','layers','$','edgeSamples','edgeInfo','geomTag','tcache','T','tessQ','tessH','nextId','curLayer','ac','iso']);
  while(q.length){const n=q.shift();if(seen.has(n))continue;seen.add(n);let v;try{v=__t.ev(n)}catch(e){continue}if(n in PW)continue;
    if(typeof v!=='function'){continue}if(!have.has(n)&&!LOCAL.has(n))out.push(n);
    for(const id of new Set(v.toString().match(/(?<![\w$])(?<!(?<!\.)\.)[A-Za-z_$][\w$]*/g)||[]))if(!seen.has(id))q.push(id);}
  fr.remove();return out;});
ok(miss.length===0,'the worker has every function it may call: missing '+JSON.stringify(miss));
// 2. tessellation in the workers = on the page
const r=await ev(async()=>{const S=__t.objs.filter(o=>o.type==='surface');const P=__t.ev('pretess'),tc=__t.ev('tcache'),key=__t.ev('tessKey');
  const page=S.map(o=>JSON.stringify(__t.ev('tessEntry')(o,false)));for(const o of S)tc.delete(o.id);
  const C=[];for(let k=1;k<=10;k++)C.push(...S.map(o=>({...o,id:o.id+1e6*k})));await P(S.concat(C),false);
  return {n:S.length,same:S.every((o,i)=>{const c=tc.get(o.id);return c&&c.k===key(o,false)&&JSON.stringify({t:c.t,iso:c.iso,E:c.E,nbF:c.nbF})===page[i]}),wk:!!__t.ev('wk').pool,failed:__t.ev('wk').failed};});
ok(r.wk&&!r.failed,'workers started');ok(r.same,'worker tessellation identical to the page ('+r.n+' surfaces)');
// 3. STEP read in a worker = read on the page; written in a worker = written on the page
const step=fs.readFileSync(__dirname+'/lay214.step','utf8');
const s=await ev(async t=>{const a=await __t.ev('wkRun')('fromSTEP',{text:t,zUp:true});const nid=__t.ev('nextId');const b=await __t.ev('fromSTEP')(t,true,()=>{});
  const strip=o=>JSON.stringify(o.objs.map(x=>({...x,id:0})));return {same:strip(a)===strip(b),n:b.objs.length,ids:a.objs[0].id===nid};},step);
ok(s.same&&s.n>0,'STEP read in a worker = on the page ('+s.n+' objects)');ok(s.ids,'ids continue from the scene');
const x=await ev(async()=>{const a=await __t.ev('wkRun')('toSTEP',{objs:__t.objs.map(o=>({...o})),layers:__t.layers,schema:'214',zUp:true});const b=__t.toSTEP('214',true);
  const clean=t=>t.replace(/FILE_NAME\([^;]*;/,'');return clean(a.text)===clean(b.text)&&a.nf===b.nf;});
ok(x,'STEP written in a worker = on the page');
console.log('FAILS',T.fails());await T.b.close();process.exit(0);})();
