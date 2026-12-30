const fs=require('fs');for(const f of['engine','coach','score'])require('/home/claude/site/'+f+'.js');const E=ENG,S='/home/claude/site/data/';const M=JSON.parse(fs.readFileSync(S+'market.json'))[0];let a=0;M.d=M.d.map(x=>a+=x);
const R={};const rec=(k,r)=>{(R[k]=R[k]||[]).push({ds:r.total,hp:r.has?1:0,p:r.parts})};let tech=0,nt=0;
for(let f=0;f<80;f++)for(const s of JSON.parse(fs.readFileSync(S+'s'+f+'.json'))){const x=E.decode(s);x.d=x.di.map(k=>M.d[k]);const F=E.feat(x),by={},last={};for(let i=272;i<F.n-60;i++){const c=E.cat(F,i);if(!c)continue;const fr=i-(last[c]??-99)>5;last[c]=i;if(fr&&E.usable(F,i))(by[c]=by[c]||[]).push(i)}
const cs=Object.keys(by);if(!cs.length)continue;for(let z=0;z<20;z++){const B=by[cs[Math.floor(Math.random()*cs.length)]],i=B[Math.floor(Math.random()*B.length)],m=F.di[i],mk={b50:M.b50[m],rs:E.pct(M.q[Math.min(M.q.length-1,Math.floor(m/5))].map(v=>v/1000),E.rsRaw(F,i))},J=E.bplan(F,i,mk),L=E.pplan(F,i,mk),c=F.c[i],b={F,i,base:c,J,L,risk:1,cap:1,wy:[{ok:true}]};
 const n=Math.random()<.5?'J':'L',g=q=>SCORE.score({...b,...q});
 rec('次次唔入場',g({n,o:'none'}));
 const o=Math.random()<.5?'long':'short',sg=o==='long'?1:-1,d=Math.min(.08,Math.max(.03,1.5*F.adr[i]));rec('次次亂買賣(預設止蝕)',g({n,o,en:c,st:c*(1-sg*d),tp:c*(1+sg*2*d)}));
 const d2=.02+Math.random()*.06,r=g({n,o,en:c,st:c*(1-sg*d2),tp:c*(1+sg*2*d2)});nt++;tech+=r.parts[1].p===25;
 const P=J.act==='buy'?J:L.act==='buy'?L:null;rec('跟足規則',P?(o=>g({n:P===J?'J':'L',o,en:P.en,st:P.st,tp:P.en+(P.en-P.st)*2}))(P.side||'long'):g({n:'J',o:'none'}));}}
for(const k in R)console.log(k,'平衡分',SCORE.bal(R[k]).toFixed(1),'簡單平均',SCORE.mean(R[k].map(h=>h.ds)).toFixed(1));console.log('隨機止蝕撞中技術位',(tech/nt*100).toFixed(0)+'%');
