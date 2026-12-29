// 升跌證據：隨機日子，每個訊號偏升／偏跌時，之後 40 日先升、橫行、先跌嘅比率；再按淨訊號數分組
const {each}=require('./lib'),fs=require('fs'),E=ENG,M=JSON.parse(fs.readFileSync('mkt_full.json')),mi=new Map(M.d.map((d,i)=>[d,i]));
let sd=99;const rnd=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296};const T={},Y={};
// 按月分塊做誤差：同月嘅股票一齊升跌
const add=(k,r,mo)=>{const t=T[k]=T[k]||{up:0,side:0,down:0,n:0};t[r]++;t.n++;const y=(Y[k]=Y[k]||{}),z=y[mo]=y[mo]||[0,0,0];z[0]+=r==='up';z[1]+=r==='down';z[2]++};
for(const p of[0,1])each(p,s=>{if(s.d.length<400)return;let F=null;for(let i=272+Math.floor(rnd()*20);i<s.d.length-60;i+=10+Math.floor(rnd()*20)){const m=mi.get(s.d[i]);if(m===undefined||s.d[i]<19710701)continue;F=F||E.feat(s);if(!E.usable(F,i))continue;const mk={b50:M.b50[m],rs:E.pct(M.q[m],E.rsRaw(F,i))},g=E.signs(F,i,mk),r=E.result(F,i).k,mo=Math.floor(s.d[i]/100);
 add('all',r,mo);let u=0,d=0;for(const x of g){if(x.d){add(x.k+(x.d>0?'+':'-'),r,mo);x.d>0?u++:d++}}const n=u-d;add('net'+(n>=5?2:n>=2?1:n>-2?0:n>-5?-1:-2),r,mo)}});
const pc=x=>(100*x).toFixed(1);for(const k in T){const t=T[k],ms=Object.values(Y[k]),q=t.up/t.n-t.down/t.n,se=Math.sqrt(ms.reduce((a,z)=>a+(z[0]-z[1]-q*z[2])**2,0))/t.n;console.log(k.padEnd(8),String(t.n).padStart(8),'升',pc(t.up/t.n),'橫',pc(t.side/t.n),'跌',pc(t.down/t.n),'淨',pc(q)+'±'+pc(1.96*se))}
fs.writeFileSync('signs.json',JSON.stringify(T));
