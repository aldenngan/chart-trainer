const fs=require('fs');require('/home/claude/site/engine.js');
exports.each=function(part,fn){const idx=JSON.parse(fs.readFileSync(`p${part}.json`)),fd=fs.openSync(`p${part}.bin`,'r');
 for(const [t,src,n,pos] of idx){const b=Buffer.alloc(n*48);fs.readSync(fd,b,0,n*48,pos);const a=new Float64Array(b.buffer,b.byteOffset,n*6),g=k=>a.subarray(k*n,k*n+n);fn({t,src,part,pos,d:g(0),o:g(1),h:g(2),l:g(3),c:g(4),v:g(5)})}}
// 流動性門檻：以 2026 年 500 萬美元日成交額計，向前按年 6% 折減
exports.liq=(F,i)=>F.c[i]*F.v50[i]>=Math.max(1e5,5e6*Math.pow(1.06,F.d[i]/10000-2026));
