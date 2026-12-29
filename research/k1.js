// 選股訓練：每個抽中嘅日子，記低所有合資格股份當日嘅特徵同之後 60 日結果（翌日開市買）
const {each}=require('./lib'),fs=require('fs'),part=+process.argv[2],E=ENG,M=JSON.parse(fs.readFileSync('mkt_full.json')),mi=new Map(M.d.map((d,i)=>[d,i]));
let sd=777;const rnd=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296};const c0=M.d.findIndex(d=>d>=19850101),pick=new Set();while(pick.size<2400)pick.add(c0+Math.floor(rnd()*(M.d.length-c0-65)));
const out=[];each(part,s=>{const n=s.d.length;let any=false;for(let i=272;i<n-60;i++){const m=mi.get(s.d[i]);if(m!==undefined&&pick.has(m)){any=true;break}}if(!any)return;const F=E.feat(s);
 for(let i=401;i<n-61;i++){const m=mi.get(F.d[i]);if(m===undefined||!pick.has(m)||!E.usable(F,i))continue;const c=F.c[i],A=F.adr[i];if(!(c>F.s50[i]&&c>F.s200[i]&&F.s200[i]>F.s200[i-20])||A<.012)continue;
  const mk={b50:M.b50[m],rs:E.pct(M.q[m],E.rsRaw(F,i))};if(mk.rs<50||c<.75*F.hi[i])continue;const ed=E.edges(F,i,mk),ne=ed.filter(e=>e.ok).length,o=F.o[i+1],st=c*(1-1.5*A);const x=E.cont(F,i,i+60,{side:'long',st,tp:null});
  out.push([m,part,s.pos,i,+mk.rs.toFixed(1),ne,+A.toFixed(4),ed[3].ok?1:0,ed[4].ok?1:0,+(c/F.hi[i]-1).toFixed(3),+(F.c[i+60]/o-1).toFixed(4),o<=st?-1:+((x.xp-o)/(o-st)).toFixed(2),+(c/F.s50[i]-1).toFixed(3),E.climax(F,i)?1:0,s.t])}});
fs.writeFileSync(`k${part}.json`,JSON.stringify(out));
