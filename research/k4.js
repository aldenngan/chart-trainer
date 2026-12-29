// 每個特質：喺同一日隨機六隻入面，有呢個特質嘅股做第一、包尾嘅機會，同埋比六隻平均多升幾多
const {each}=require('./lib'),fs=require('fs'),E=ENG,M=JSON.parse(fs.readFileSync('mkt_full.json')),mi=new Map(M.d.map((d,i)=>[d,i]));
const D=new Map();let K;
for(const p of[0,1]){const need=new Map();for(const r of JSON.parse(fs.readFileSync(`k${p}.json`))){if(!need.has(r[2]))need.set(r[2],[]);need.get(r[2]).push(r)}
 each(p,s=>{const N=need.get(s.pos);if(!N)return;const F=E.feat(s);for(const r of N){const i=r[3],m=mi.get(F.d[i]),t=E.traits(F,i,{rs:E.pct(M.q[m],E.rsRaw(F,i)),b50:M.b50[m]});K=K||t.map(x=>x.k);if(!D.has(r[0]))D.set(r[0],[]);D.get(r[0]).push([r[14],r[10],t.map(x=>x.ok?1:0),r[6]])}})}
const G=[...D.values()].filter(g=>new Set(g.map(r=>r[0])).size>=20);let sd=11;const rnd=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296};
const nK=K.length+3,per=G.map(g=>{const S=Array.from({length:nK},()=>[0,0,0,0]);for(let k=0;k<40;k++){const a=[],u=new Set();while(a.length<6){const r=g[Math.floor(rnd()*g.length)];if(u.has(r[0]))continue;u.add(r[0]);a.push(r)}const o=[...a].sort((x,y)=>y[1]-x[1]),m=a.reduce((x,r)=>x+r[1],0)/6;
 for(const r of a){const J=r[2].slice(0,7).reduce((x,y)=>x+y),L=r[2].slice(7).reduce((x,y)=>x+y);[...r[2],J===7?1:0,L===5?1:0,r[3]>=.04?1:0].forEach((v,z)=>{if(v){S[z][0]++;S[z][1]+=r===o[0];S[z][2]+=r===o[5];S[z][3]+=r[1]-m}})}}return S});
const agg=ix=>Array.from({length:nK},(_,z)=>{const t=[0,0,0,0];for(const i of ix)for(let q=0;q<4;q++)t[q]+=per[i][z][q];return[t[0]/ix.length/240,t[1]/t[0],t[2]/t[0],t[3]/t[0]]});
const all=agg(G.map((_,i)=>i)),B=[];for(let b=0;b<300;b++)B.push(agg(G.map(()=>Math.floor(rnd()*G.length))));
const se=(z,q)=>{const v=B.map(x=>x[z][q]),m=v.reduce((a,b)=>a+b)/v.length;return Math.sqrt(v.reduce((a,b)=>a+(b-m)**2,0)/v.length)};
console.log('日',G.length,'股日',[...D.values()].reduce((a,g)=>a+g.length,0));const O={};[...K,'J7','L5','adr4'].forEach((k,z)=>{const a=all[z];O[k]=a.map(v=>+v.toFixed(4));console.log(k.padEnd(6),'有',(a[0]*100).toFixed(0)+'%','第一',(a[1]*100).toFixed(1)+'±'+(196*se(z,1)).toFixed(1),'包尾',(a[2]*100).toFixed(1)+'±'+(196*se(z,2)).toFixed(1),'多升',(a[3]*100).toFixed(2)+'±'+(196*se(z,3)).toFixed(2))});
fs.writeFileSync('traits.json',JSON.stringify(O));
