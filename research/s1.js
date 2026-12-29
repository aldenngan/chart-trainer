const {each,liq}=require('./lib'),fs=require('fs'),part=+process.argv[2],E=ENG;
const M=JSON.parse(fs.readFileSync('mkt_full.json')),mi=new Map(M.d.map((d,i)=>[d,i]));const Q=[5,10,20,30,40,50,60,70,80,90,95,99];
const pct=(q,x)=>{if(!(x>q[0]))return 3;for(let k=1;k<12;k++)if(x<=q[k])return Q[k-1]+(Q[k]-Q[k-1])*(x-q[k-1])/(q[k]-q[k-1]||1);return 99};
const FE=['trend','high','rs80','rs90','tight','dry','conv','near','newhi','prior','brk','accum','mkt','climax','vol','below','vcpq','lukq',...[0,1,2,3,4,5].map(x=>'q'+x),'vA','vB'];
const T=['S','M','L'];const st={};// st[t][strat]=[n,win,lose], feature: per t,f,strat n & win & lose
for(const t of T)st[t]={s:{},f:Object.fromEntries(FE.map(f=>[f,{}]))};
const cats={},cx={},mast={J:{},L:{}},win=[],fail=[],days={};let obs=0,stocks=new Set,ep={S:0,M:0,L:0},le={S:-999,M:-999,L:-999};
const add=(o,k,r)=>{const x=o[k]||(o[k]={n:0,up:0,down:0,side:0});x.n++;x[r]++};
const addM=(o,k,p,r)=>{const x=o[k]||(o[k]={n:0,buy:0,wait:0,hit:0,win:0,R:0,big:0,mx:0});x.n++;if(p.act==='buy')x.buy++;if(p.act==='wait')x.wait++;if(r&&r.hit){x.hit++;x.R+=Math.max(-2,Math.min(20,r.R));if(r.R>0)x.win++;if(r.mx>=2)x.big++}};
each(part,s=>{const F=E.feat(s),n=F.n;let used=false;const lc={};le={S:-999,M:-999,L:-999};
 const h20=new Float64Array(n);
 for(let i=272;i<n-20;i++){const m=mi.get(F.d[i]);if(m===undefined||!liq(F,i)||M.n[m]<20)continue;const c=F.c[i],A=F.adr[i];if(!(A>.008))continue;
  let flat=0;for(let j=i-20;j<=i;j++)if(F.h[j]===F.l[j])flat++;if(flat>3)continue;
  if(!used){used=true;stocks.add(s.t)}
  const mk={b50:M.b50[m],rs:pct(M.q[m],E.rsRaw(F,i))};
  const k=E.cat(F,i);if(k){const fresh=i-(lc[k]??-99)>5;lc[k]=i;if(fresh&&i+E.SIM<n){const r=E.result(F,i).k,ed=E.edges(F,i,mk),ne=ed.filter(e=>e.ok).length;add(cats,k,r);add(cx,k+(mk.b50>=50?'|m1':'|m0'),r);add(cx,k+(ne>=6?'|e2':ne>=4?'|e1':'|e0'),r);add(cx,'all|n'+ne,r);
    const pj=E.jlaw(F,i,mk,ed),pl=E.luk(F,i);const rj=pj.act==='buy'?E.runJ(F,i,pj):null,rl=E.runL(F,i,pl);addM(mast.J,k,pj,rj);addM(mast.L,k,pl,rl);addM(mast.J,'all'+(mk.b50>=50?1:0),pj,rj);addM(mast.L,'all'+(mk.b50>=50?1:0),pl,rl);
    if(pj.kind&&rj)addM(mast.J,'k:'+pj.kind,pj,rj);
    if(['breakout','vcp','pull','ep','pb50','spring'].includes(k)){let a=0,b=0,l=0;for(let j=i+1;j<Math.min(n,i+253);j++){const q=F.c[j]/c;if(j<=i+20)a=Math.max(a,q);if(j<=i+126)b=Math.max(b,q);l=Math.max(l,q)}
      let dd=1;for(let j=i+1;j<=Math.min(n-1,i+15);j++)dd=Math.min(dd,F.l[j]/c);
      const w=l>=3&&i+252<n?'L':b>=1.6?'M':a>=1.3?'S':null;if(r==='down'&&ne>=6&&E.result(F,i).j-i<=25&&b<1.12)fail.push({t:s.t,src:s.src,pos:s.pos,part,i,d:F.d[i],k,w:'F',ne,dv:c*F.v50[i]/Math.pow(1.06,F.d[i]/1e4),A:+A.toFixed(3)});if(w&&dd>1-2.2*A&&ne>=5)win.push({t:s.t,src:s.src,pos:s.pos,part,i,d:F.d[i],k,w,a:+a.toFixed(3),b:+b.toFixed(3),l:+l.toFixed(3),ne,dv:c*F.v50[i]/Math.pow(1.06,F.d[i]/1e4),A:+A.toFixed(3)})}}}
  if(i%5)continue;obs++;
  const spr=Math.max(F.e9[i],F.e21[i],F.e50[i])/Math.min(F.e9[i],F.e21[i],F.e50[i])-1;let acc=0;for(let j=i-9;j<=i;j++)if(F.v[j]>=2*F.v50[j-1]&&F.c[j]>F.c[j-1]&&F.c[j]>(F.h[j]+F.l[j])/2)acc=1;
  const f={trend:E.up(F,i),high:c>=.85*F.hi[i],rs80:mk.rs>=80,rs90:mk.rs>=90,tight:!!E.tight(F,i),dry:F.v10[i]<.85*F.v50[i],conv:spr<=A&&F.e21[i]>F.e21[i-5],near:Math.min(Math.abs(c/F.s10[i]-1),Math.abs(c/F.s20[i]-1))<=.5*A,newhi:F.h[i]>=F.hi[i]*.999,prior:E.ret(F,i,63)>=.25,brk:c>F.h40[i-1]&&F.v[i]>=1.5*F.v50[i-1],accum:!!acc,mkt:mk.b50>=50,climax:!!E.climax(F,i),vol:A>=.04,below:c<F.s200[i],vcpq:false,lukq:false};const qn=f.trend+f.high+f.rs90+f.tight+f.dry;for(let z=0;z<6;z++)f['q'+z]=qn===z;f.vA=qn===5&&F.d[i]<2e7;f.vB=qn===5&&F.d[i]>=2e7;f.vcpq=f.trend&&f.rs90&&f.tight&&f.dry&&f.high;f.lukq=E.stack(F,i)&&E.strong(F,i)&&E.touch(F,i)&&A>=.025&&!f.climax;
  const S=Math.min(11,Math.floor(A*200))+'_'+(F.d[i]/1e5|0);
  let mx=0,mn=1e12;for(let j=i+1;j<=i+20;j++){mx=Math.max(mx,F.c[j]);mn=Math.min(mn,F.c[j])}
  const o={S:[mx>=1.25*c,mn<=.8*c]};
  if(i+126<n){for(let j=i+21;j<=i+126;j++){mx=Math.max(mx,F.c[j]);mn=Math.min(mn,F.c[j])}o.M=[mx>=1.5*c,mn<=c/1.5]}
  if(i+252<n)o.L=[F.c[i+252]>=2*c,F.c[i+252]<=.5*c];
  for(const t in o){if(o[t][0]&&i-le[t]>40)ep[t]++;if(o[t][0])le[t]=i;const x=st[t].s[S]||(st[t].s[S]=[0,0,0]);x[0]++;x[1]+=+o[t][0];x[2]+=+o[t][1];for(const g of FE)if(f[g]){const y=st[t].f[g][S]||(st[t].f[g][S]=[0,0,0]);y[0]++;y[1]+=+o[t][0];y[2]+=+o[t][1]}}
 }});
fs.writeFileSync(`s${part}.json`,JSON.stringify({st,cats,cx,mast,win,fail,obs,stocks:[...stocks],ep}));
