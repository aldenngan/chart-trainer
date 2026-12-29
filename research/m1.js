const {each,liq}=require('./lib'),fs=require('fs'),part=+process.argv[2],D=new Map();const B=240;
each(part,s=>{const F=ENG.feat(s);for(let i=252;i<F.n;i++){if(!liq(F,i))continue;let r=D.get(F.d[i]);if(!r)D.set(F.d[i],r={n:0,a:0,b:0,w:0,x:0,h:new Uint32Array(B)});r.n++;if(F.c[i]>F.s50[i])r.a++;if(F.c[i]>F.s200[i])r.b++;
 const w=F.c[i-1]*F.v50[i-1];r.w+=w;r.x+=w*(F.c[i]/F.c[i-1]-1);const q=ENG.rsRaw(F,i);r.h[Math.max(0,Math.min(B-1,Math.floor((q+1)/0.0125)))]++}});
fs.writeFileSync(`m${part}.json`,JSON.stringify([...D].map(([d,r])=>[d,r.n,r.a,r.b,r.w,r.x,[...r.h]])));
