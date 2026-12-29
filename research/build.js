const fs=require('fs'),R=JSON.parse(fs.readFileSync('/home/claude/work/study_small.json'));const r3=x=>+x.toPrecision(4);
const all={n:0,up:0,down:0,side:0};for(const k in R.cats)for(const z in all)all[z]+=R.cats[k][z];
for(const t in R.lift){const L=R.lift[t];L.base=r3(L.base);L.dbase=r3(L.dbase);delete L.W;delete L.D;for(const f in L.f)for(const k in L.f[f])L.f[f][k]=r3(L.f[f][k])}
const pk=(o,ks)=>Object.fromEntries(ks.map(k=>[k,{hit:o[k].hit,win:o[k].win,R:r3(o[k].R)}]));
const sh=JSON.parse(fs.readFileSync('/home/claude/work/short.json'));for(const w of['J','L'])for(const k in sh[w])sh[w][k]={hit:sh[w][k].hit,win:sh[w][k].win,R:r3(sh[w][k].R)};
const HH=JSON.parse(fs.readFileSync('/home/claude/work/hold.json'));for(const k in HH)HH[k].hf=(HH[k].tp+HH[k].be)/2;
const S={sh:{J:{all:sh.J.all},L:{all:sh.L.all},T:sh.T,H:HH},obs:R.obs,stocks:R.stocks,cats:R.cats,all,lift:R.lift,mast:{J:pk(R.mast.J,Object.keys(R.mast.J).filter(k=>k.startsWith('k:'))),L:pk(R.mast.L,['pull'])}};
let h=fs.readFileSync('/home/claude/site/page.html','utf8').replace('/*STUDY*/0',JSON.stringify(S));const n=fs.readdirSync('/home/claude/site/data').filter(f=>/^s\d/.test(f)).length;h=h.replace('/*FILES*/200',n);const D='/home/claude/site/data/',used=new Set();for(const f of fs.readdirSync(D))if(!['market.json','spx.json'].includes(f))for(const x of JSON.parse(fs.readFileSync(D+f)).flat())used.add(x.t);
const live=[...used].filter(t=>['nyse','nasdaq'].some(e=>fs.existsSync(`/home/claude/ds/us_stocks/${e}/${t}/${t}.csv`)));h=h.replace('/*LIVE*/',live.join(' '));console.log('live',live.length,'of',used.size);
fs.writeFileSync('/home/claude/site/index.html',h);console.log(n,h.length);
