const fs=require('fs'),path=require('path');const part=+process.argv[2];
const A=[];for(const ex of['nyse','nasdaq'])for(const t of fs.readdirSync('/home/claude/ds/us_stocks/'+ex)){const p=`/home/claude/ds/us_stocks/${ex}/${t}/${t}.csv`;if(fs.existsSync(p))A.push([t,p,'Y'])}
const have=new Map(A.map(x=>[x[0],+fs.readFileSync(x[1],'latin1').slice(0,200).split('\n')[1]?.slice(0,10).replace(/-/g,'')||0]));const K='/home/claude/ds/kaggle-boris-huge-stock-market-dataset/Stocks/';
for(const f of fs.readdirSync(K)){const t=f.replace('.us.txt','').toUpperCase();if(!/[_-]/.test(t))A.push([t,K+f,'K',have.get(t)||99999999])}
A.sort((a,b)=>a[0]+a[2]<b[0]+b[2]?-1:1);
const out=fs.openSync(`p${part}.bin`,'w'),idx=[];let pos=0;
A.forEach(([t,p,src,end=99999999],ix)=>{if(ix%2!==part)return;const L=fs.readFileSync(p,'latin1').split('\n');let segs=[[]],pc=0,pd=0;
 for(let i=1;i<L.length;i++){const a=L[i].split(',');if(a.length<6)continue;const d=+(a[0].slice(0,4)+a[0].slice(5,7)+a[0].slice(8,10));if(d>=end)break;let o=+a[1],h=+a[2],l=+a[3],c=+a[4],v=+a[5];
  if(!(c>0)||!(v>0))continue;if(!(o>0))o=c;h=Math.max(h||0,o,c);l=l>0?Math.min(l,o,c):Math.min(o,c);
  if(h/l>3)continue;const jd=Date.UTC(d/10000|0,(d/100|0)%100-1,d%100)/864e5;
  if(pc&&(c/pc>2.5||c/pc<.3||jd-pd>25))segs.push([]);segs[segs.length-1].push([d,o,h,l,c,v]);pc=c;pd=jd}
 for(const s of segs){if(s.length<400)continue;const n=s.length,b=new Float64Array(n*6);s.forEach((r,i)=>{for(let k=0;k<6;k++)b[k*n+i]=r[k]});fs.writeSync(out,Buffer.from(b.buffer));idx.push([t,src,n,pos]);pos+=n*48}});
fs.writeFileSync(`p${part}.json`,JSON.stringify(idx));console.log(part,idx.length,pos/1e9);
