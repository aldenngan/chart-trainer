const {each}=require('./lib'),fs=require('fs');const S='/home/claude/site/data/';fs.rmSync(S,{recursive:true,force:true});fs.mkdirSync(S,{recursive:true});
const M=JSON.parse(fs.readFileSync('mkt_full.json')),mi=new Map(M.d.map((d,i)=>[d,i]));
let sd=20261228;const rnd=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296};
const enc=(s,a,b)=>{const ix=[];for(let i=a;i<b;i++)if(mi.has(s.d[i]))ix.push(i);const n=ix.length,q=new Uint16Array(n*6);let lo=1e99,hi=0,vl=1e99,vh=0;for(const i of ix){lo=Math.min(lo,s.l[i]);hi=Math.max(hi,s.h[i]);vl=Math.min(vl,s.v[i]);vh=Math.max(vh,s.v[i])}
 const p0=Math.log(lo),ps=(Math.log(hi)-p0)/65535,v0=Math.log(vl),vs=(Math.log(vh)-v0)/65535||1e-9;[s.o,s.h,s.l,s.c].forEach((x,k)=>ix.forEach((i,j)=>q[k*n+j]=Math.round((Math.log(x[i])-p0)/ps)));ix.forEach((i,j)=>{q[4*n+j]=Math.round((Math.log(s.v[i])-v0)/vs);q[5*n+j]=j?mi.get(s.d[i])-mi.get(s.d[ix[j-1]]):0});
 return{t:s.t,n,i0:mi.get(s.d[ix[0]]),p0,ps,v0,vs,b:Buffer.from(q.buffer).toString('base64')}};
const gal=JSON.parse(fs.readFileSync('gal.json')),gk=new Map(gal.map(e=>[e.part+':'+e.pos,e]));const C=[];
for(const p of[0,1])each(p,s=>{const e=gk.get(p+':'+s.pos);if(e){const a=Math.max(0,e.i-560),b=Math.min(s.d.length,e.i+(e.w==='L'?253:131));const x=enc(s,a,b);const D=s.d[e.i];x.w=e.w;x.k=e.k;x.d=D;x.i=null;let j=0;for(let i=a;i<e.i;i++)if(mi.has(s.d[i]))j++;x.i=j;e.x=x}
 const F=ENG.feat(s);let u=0,f=0,l=0;for(let i=272;i<F.n;i+=5)if(mi.has(s.d[i])&&ENG.usable(F,i)){u++;f=f||i;l=i}if(u>=120)C.push([p,s.pos,s.t,f,l,s.d[f]/1e5|0])});
fs.writeFileSync(S+'gallery.json',JSON.stringify(gal.map(e=>e.x)));
// 隨機抽股票，唔睇之後表現；每個年代平均抽
const want=new Map(),B={};for(const c of C)(B[Math.max(197,c[5])]=B[Math.max(197,c[5])]||[]).push(c);console.log(Object.entries(B).map(([k,v])=>k+':'+v.length)+'');
const seen=new Set;const ks=Object.keys(B);let g=0;while(want.size<400&&g++<9000){const L=B[ks[g%ks.length]];if(!L.length)continue;const c=L.splice(Math.floor(rnd()*L.length),1)[0];if(seen.has(c[2]))continue;seen.add(c[2]);want.set(c[0]+':'+c[1],c)}
const out=[];for(const p of[0,1])each(p,s=>{const c=want.get(p+':'+s.pos);if(!c)return;let a=Math.max(0,c[3]-280),b=Math.min(s.d.length,c[4]+70);if(b-a>4000){const z=a+Math.floor(rnd()*(b-a-4000));a=z;b=z+4000}out.push(enc(s,a,b))});
for(let i=out.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[out[i],out[j]]=[out[j],out[i]]}
for(let i=0;i<out.length;i+=5)fs.writeFileSync(S+'s'+(i/5)+'.json',JSON.stringify(out.slice(i,i+5)));
const w=M.q.filter((_,i)=>i%5===0).map(q=>q.map(x=>Math.round(x*1000)));let pv=0;fs.writeFileSync(S+'market.json',JSON.stringify([{d:M.d.map(d=>{const r=d-pv;pv=d;return r}),ix:M.ix.map(x=>+x.toPrecision(5)),b50:M.b50.map(Math.round),b200:M.b200.map(Math.round),q:w}]));
const R=JSON.parse(fs.readFileSync('study.json'));delete R.win;delete R.fail;fs.writeFileSync('study_small.json',JSON.stringify(R));
console.log(out.length,out.reduce((a,x)=>a+x.n,0),[...new Set(out.map(x=>M.d[x.i0]/1e5|0))]+'');
