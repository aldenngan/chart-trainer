const fs=require('fs'),R=JSON.parse(fs.readFileSync('study.json'));const seen=new Set,out=[];
const pick=(L,w,N)=>{const cs=['breakout','vcp','pull','ep','pb50','spring'],ds=[202,201,200,199,198,197];let c=0,tries=0;while(c<N&&tries<400){const k=cs[tries%6],d=ds[(tries+Math.floor(tries/6))%6];tries++;const x=L.filter(e=>e.w===w&&e.k===k&&(e.d/1e5|0)===d/10*10&&!seen.has(e.t)).sort((a,b)=>b.dv-a.dv)[0];if(!x)continue;seen.add(x.t);out.push(x);c++}};
R.win.forEach(e=>{});const fix=L=>L.map(e=>e);const dd=e=>Math.floor(e.d/1e5);
const pick2=(L,w,N)=>{const cs=['breakout','vcp','pull','ep','pb50','spring'],ds=[202,201,200,199,198,197];let c=0;for(let r=0;r<40&&c<N;r++)for(let a=0;a<6&&c<N;a++){const k=cs[a],d=ds[(a+r)%6];const x=L.filter(e=>e.w===w&&e.k===k&&dd(e)===d&&!seen.has(e.t)).sort((p,q)=>q.dv-p.dv)[0];if(!x)continue;seen.add(x.t);out.push(x);c++}};
pick2(R.win,'S',18);pick2(R.win,'M',24);pick2(R.win,'L',24);pick2(R.fail,'F',24);
fs.writeFileSync('gal.json',JSON.stringify(out));console.log(out.map(e=>[e.w,e.k,e.t,e.d,e.a,e.b,e.l].join(' ')).join('\n'));
