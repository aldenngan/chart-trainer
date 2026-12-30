// 決策分：只用答題當日已知嘅數據，同之後升跌無關。純計算，唔掂畫面。
(function (g) {
  const E = ENG, MAX = { en: 35, st: 25, rr: 15, sz: 10, why: 15 }, NAME = { en: '入場', st: '止蝕', rr: '賺蝕比', sz: '注碼', why: '理由', miss: '有位冇做' }, WHO = { J: '突破', L: '回調' };
  const pct = (x, d = 1) => (Math.abs(x) * 100).toFixed(d) + '%';
  const sideOf = p => p.side === 'short' ? 'short' : 'long', ACT = { long: '買入', short: '沽空' };
  // 止蝕可以放喺後面嘅技術位
  function levels(F, i, side, P) {
    const s = side === 'long', ex = s ? F.l : F.h, m3 = s ? Math.min(ex[i], ex[i - 1], ex[i - 2]) : Math.max(ex[i], ex[i - 1], ex[i - 2]), t = E.tight(F, i), w = s ? '低位' : '高位', a = [['今日' + w, ex[i]], ['3 日' + w, m3], ['10 日' + w, (s ? F.l10 : F.h10)[i]], ['20 日' + w, (s ? F.l20 : F.h20)[i]], ['20 日線', F.s20[i]], ['21 EMA', F.e21[i]], ['50 日線', F.s50[i]]];
    if (t) a.push(['緊窄區' + w, s ? t.L : t.H]); if (P && P.act === 'buy' && sideOf(P) === side) a.push(['方法止蝕位', P.st]); return a;
  }
  // q：{F,i,base,J,L,n 方法,o 決定,en,st,tp,risk,cap,wy 理由核對}
  function score(q) {
    const { F, i, base, J, L, n, o } = q, P = n === 'L' ? L : J, y = v => (v / base * 100).toFixed(1), has = J.act === 'buy' || L.act === 'buy';
    if (o === 'none') { const w = [['J', J], ['L', L]].filter(([, p]) => p.act === 'buy').map(([k, p]) => `${WHO[k]}${ACT[sideOf(p)]}位`).join('，'); return { total: has ? 40 : 100, has, parts: [{ k: 'miss', t: '唔入場', max: 100, p: has ? 40 : 100, v: has ? `其實有位：${w}` : '突破同回調當日都冇位' }], lost: has ? 'miss' : null, sx: 0, rx: 0 }; }
    const s = o === 'short' ? -1 : 1, A = F.adr[i], same = P.act !== 'skip' && sideOf(P) === o, parts = [], add = (k, p, v) => parts.push({ k, t: NAME[k], max: MAX[k], p: Math.round(p), v });
    if (P.act === 'buy' && same) { const d = Math.abs(q.en / P.en - 1), tol = Math.max(.01, .5 * A), f = Math.max(0, Math.min(1, (d - tol) / .04)); add('en', 35 - 20 * f, d <= tol ? `貼近${WHO[n]}入場位 ${y(P.en)}` : `離${WHO[n]}入場位 ${y(P.en)} 有 ${pct(d)}`); }
    else if (same) add('en', 15, `背景啱但未到位${P.zone ? `，等 ${y(Math.min(...P.zone))} 至 ${y(Math.max(...P.zone))}` : ''}`);
    else { const X = n === 'L' ? J : L, alt = X.act === 'buy' && sideOf(X) === o; add('en', 0, alt ? `呢題係${WHO[n === 'L' ? 'J' : 'L']}位，唔係${WHO[n]}位` : P.act === 'skip' ? `當日冇${WHO[n]}位` : `當日${WHO[n]}係睇${P.side ? '沽空' : '買入'}`); }
    const w = Math.abs(q.st / q.en - 1), ok8 = w <= .0805, tol = Math.max(.006, .4 * A), lv = levels(F, i, o, P).filter(([, v]) => s * (q.en - v) > 0), hit = lv.map(([t, v]) => [t, v, s * (v - q.st) / v]).filter(x => x[2] >= -.0005 && x[2] <= tol).sort((a, b) => a[2] - b[2])[0], best = lv.filter(([, v]) => Math.abs(v * (1 - s * .003) / q.en - 1) <= .08).sort((a, b) => Math.abs(a[1] - q.st) - Math.abs(b[1] - q.st))[0];
    add('st', (ok8 ? 10 : 0) + (hit ? 15 : 0), `${ok8 ? '' : `止蝕闊 ${pct(w)}，超過 8%。`}${hit ? `啱啱喺${hit[0]}（${y(hit[1])}）外面` : best ? `冇貼住技術位，最近嘅係${best[0]} ${y(best[1])}` : '8% 以內搵唔到技術位，應該唔做'}`);
    const R = Math.abs(q.tp - q.en) / Math.abs(q.en - q.st); add('rr', 15 * Math.min(1, R / 1.995), `${R.toFixed(1)} 比 1${R < 1.995 ? '，未夠 2 比 1' : ''}`);
    const over = q.risk > q.cap; add('sz', over ? 0 : 10, `冒險 ${q.risk}%，上限 ${q.cap}%`);
    const f = q.wy.filter(x => x.ok !== null), g1 = f.filter(x => x.ok).length; add('why', f.length ? 15 * g1 / f.length : 0, f.length ? `${f.length} 個理由，${g1} 個屬實` : '純直覺，冇得核對');
    const l = [...parts].sort((a, b) => (b.max - b.p) - (a.max - a.p))[0]; return { total: parts.reduce((a, p) => a + p.p, 0), has, parts, lost: l.max - l.p > 0 ? l.k : null, sx: ok8 ? 0 : 1, rx: over ? 1 : 0 };
  }
  const TIP = { en: '落單前先分清係突破定回調，再講得出買賣位喺邊，講唔出就唔做', st: '先搵技術位，再將止蝕放喺外面少少，最後先睇係咪 8% 以內', rr: '止賺最少要係止蝕距離嘅兩倍，做唔到就換另一隻', sz: '每單冒險唔好超過自己定嘅上限', why: '揀理由之前，喺圖上指得出證據先好揀', miss: '唔入場之前，先逐個檢查突破、回調同跌穿三種位' };
  function lesson(r, q) {
    if (!r.lost) return q.o === 'none' ? '冇位就唔做，做得啱。' : '五項都跟足規則，照呢個做法重複落去。'; const p = r.parts.find(x => x.k === r.lost), W = WHO[q.n];
    return r.lost === 'miss' ? `今次有位你冇做。${p.v}。` : r.lost === 'en' ? (p.p === 0 ? (/唔係/.test(p.v) ? `睇錯形態。${p.v}。` : `你揀咗${W}，但${p.v}，呢單唔應該落。`) : p.p === 15 && /未到位/.test(p.v) ? `心急咗。${p.v}先出手。` : `入場位唔夠準，${p.v}。`) : r.lost === 'st' ? `止蝕位要改善。${p.v}。` : r.lost === 'rr' ? `回報唔夠，只有 ${p.v}。` : r.lost === 'sz' ? `注碼過大，${p.v}。` : `理由同圖唔符，${p.v}。`;
  }
  const mean = a => a.length ? a.reduce((x, v) => x + v, 0) / a.length : null;
  // 有位題同冇位題各佔一半，唔可以靠次次唔入場攞高分
  function bal(a) { const x = mean(a.filter(h => h.hp).map(h => h.ds)), z = mean(a.filter(h => !h.hp).map(h => h.ds)); return x === null ? z : z === null ? x : (x + z) / 2; }
  const day = z => { const d = new Date(z); return d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate(); };
  // 最多失分嘅一項
  function worst(a) { const m = {}; a.forEach(h => { if (h.s === 'none') { if (h.ds < 100) m.miss = (m.miss || 0) + 100 - h.ds; } else Object.keys(MAX).forEach((k, i) => { const l = MAX[k] - h.dp[i]; if (l > 0) m[k] = (m[k] || 0) + l; }); }); return Object.entries(m).sort((x, z) => z[1] - x[1])[0]?.[0] || null; }
  const GOAL = { n: 150, t: 40, s: 80 };
  function goal(a) { const l = a.slice(-50), t = a.filter(h => h.s !== 'none').length, b = bal(l), bad = l.filter(h => h.sx || h.rx).length, r = [{ t: `做夠 ${GOAL.n} 題，最少 ${GOAL.t} 題有落單`, v: `${a.length} 題，${t} 題有落單`, f: Math.min(1, a.length / GOAL.n, t / GOAL.t) }, { t: `最近 50 題決策分平均 ${GOAL.s} 或以上`, v: l.length < 50 ? `${l.length} 題，暫時 ${b === null ? '—' : b.toFixed(0)} 分` : `${b.toFixed(0)} 分`, f: l.length < 50 ? Math.min(.99, l.length / 50) : Math.min(1, b / GOAL.s) }, { t: '最近 50 題冇止蝕超過 8%，亦冇超出風險上限', v: bad ? `犯咗 ${bad} 次` : l.length < 50 ? `${l.length} 題都守住` : '全部守住', f: l.length < 50 ? Math.min(.99, l.length / 50) * (bad ? 0 : 1) : bad ? 0 : 1 }]; return { r, ok: r.every(x => x.f >= 1) }; }
  g.SCORE = { score, lesson, bal, day, worst, goal, levels, TIP, NAME, MAX, WHO, mean };
})(globalThis);
