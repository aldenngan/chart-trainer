const {each,liq}=require('./lib'),fs=require('fs'),vm=require('vm'),part=+process.argv[2],E=ENG;
const ctx={Math,Float64Array,Int32Array,Uint8Array,Uint16Array,atob};ctx.globalThis=ctx;vm.runInNewContext(fs.readFileSync('/tmp/engine.old.js','utf8'),ctx);const O=ctx.ENG;
const M=JSON.parse(fs.readFileSync('mkt_full.json')),mi=new Map(M.d.map((d,i)=>[d,i]));const mast={J:{},L:{},T:{}};let cmp=0,bad=0;
const add=(o,k,r)=>{const x=o[k]||(o[k]={n:0,hit:0,win:0,R:0});x.n++;if(r&&r.hit){x.hit++;x.R+=Math.max(-2,Math.min(20,r.R));if(r.R>0)x.win++}};
each(part,s=>{const F=E.feat(s),n=F.n,lc={};for(let i=272;i<n-60;i++){const m=mi.get(F.d[i]);if(m===undefined||!liq(F,i)||M.n[m]<20||!(F.adr[i]>.008))continue;let z=0;for(let j=i-20;j<=i;j++)if(F.h[j]===F.l[j])z++;if(z>3)continue;
 const k=E.cat(F,i);if(!k)continue;const fr=i-(lc[k]??-99)>5;lc[k]=i;if(!fr)continue;const mk={b50:M.b50[m],rs:E.pct(M.q[m],E.rsRaw(F,i))};
 if(i%7===0){const p=E.jlaw(F,i,mk),l=E.luk(F,i),w=r=>r&&JSON.stringify(r.hit?[r.f,r.px,r.x,r.xp,r.R,r.mx]:0);cmp++;if(w(E.runJ(F,i,p))!==w(O.runJ(F,i,p))||w(E.runL(F,i,l))!==w(O.runL(F,i,l)))bad++}
 const p=E.jshort(F,i,mk),l=E.lshort(F,i);if(p.act==='buy'){const r=E.runJ(F,i,p);add(mast.J,p.kind,r);add(mast.J,'all',r)}if(l.act!=='skip')add(mast.L,'all',E.runL(F,i,l));
 const c=F.c[i],d=1.5*F.adr[i];for(const[sd,g]of[['long',1],['short',-1]]){const r=E.run(F,i,{act:'buy',side:sd,type:'open',en:c,st:c*(1-g*d),tp:c*(1+g*2*d)},'s20');if(r.hit){const x=mast.T[sd]||(mast.T[sd]={tp:0,st:0,open:0,R:0});x[r.end]++;x.R+=r.R}}
}});fs.writeFileSync(`t${part}.json`,JSON.stringify({mast,cmp,bad}));
