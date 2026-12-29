// 抽 360 題，每題同一日 6 隻，隨機抽，唔睇之後結果；每 12 題一個檔
const {each}=require('./lib'),fs=require('fs');const R=[0,1].flatMap(p=>JSON.parse(fs.readFileSync(`k${p}.json`)));const D=new Map();for(const r of R){if(!D.has(r[0]))D.set(r[0],[]);D.get(r[0]).push(r)}
let sd=20261229;const rnd=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296};const Z=[...D.entries()].filter(([,g])=>new Set(g.map(r=>r[14])).size>=20);for(let i=Z.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[Z[i],Z[j]]=[Z[j],Z[i]]}
const used={},Q=[];for(const [m,g] of Z){if(Q.length===360)break;const a=[],u=new Set();let t=0;while(a.length<6&&t++<400){const r=g[Math.floor(rnd()*g.length)];if(u.has(r[14])||(used[r[14]]||0)>=3)continue;u.add(r[14]);a.push(r)}if(a.length<6)continue;a.forEach(r=>used[r[14]]=(used[r[14]]||0)+1);Q.push({m,a})}
const M=JSON.parse(fs.readFileSync('mkt_full.json')),mi=new Map(M.d.map((d,i)=>[d,i])),need=new Map();Q.forEach((q,x)=>q.a.forEach((r,y)=>{const k=r[1]+':'+r[2];if(!need.has(k))need.set(k,[]);need.get(k).push([x,y,r[3]])}));
for(const p of[0,1])each(p,s=>{const N=need.get(p+':'+s.pos);if(!N)return;for(const[x,y,i]of N){const ix=[];let at=0;for(let k=i-400;k<=i+60;k++)if(mi.has(s.d[k])){if(k<i)at++;ix.push(k)}
 const n=ix.length,q=new Uint16Array(n*6);let lo=1e99,hi=0,vl=1e99,vh=0;for(const k of ix){lo=Math.min(lo,s.l[k]);hi=Math.max(hi,s.h[k]);vl=Math.min(vl,s.v[k]);vh=Math.max(vh,s.v[k])}const p0=Math.log(lo),ps=(Math.log(hi)-p0)/65535,v0=Math.log(vl),vs=(Math.log(vh)-v0)/65535||1e-9;
 [s.o,s.h,s.l,s.c].forEach((a,z)=>ix.forEach((k,j)=>q[z*n+j]=Math.round((Math.log(a[k])-p0)/ps)));ix.forEach((k,j)=>{q[4*n+j]=Math.round((Math.log(s.v[k])-v0)/vs);q[5*n+j]=j?mi.get(s.d[k])-mi.get(s.d[ix[j-1]]):0});
 Q[x].a[y]={t:s.t,n,i:at,i0:mi.get(s.d[ix[0]]),p0,ps,v0,vs,b:Buffer.from(q.buffer).toString('base64')}}});
const S='/home/claude/site/data/';for(let i=0;i<30;i++)fs.writeFileSync(S+'p'+i+'.json',JSON.stringify(Q.slice(i*12,i*12+12).map(q=>q.a)));
const bad=Q.filter(q=>q.a.some(a=>!a.b||a.n-a.i!==61)).length;console.log('題',Q.length,'壞',bad,'不同股票',Object.keys(used).length,'年代',JSON.stringify(Q.reduce((o,q)=>{const k=String(M.d[q.m]).slice(0,3)+'0s';o[k]=(o[k]||0)+1;return o},{})));
