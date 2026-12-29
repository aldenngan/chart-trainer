// 訓練輔助：入場理由核對、錯題重考日期、戶口模擬。全部係純計算，唔掂畫面。
(function (g) {
  const E = ENG, DAY = 864e5, pc = (x, d = 1) => (x * 100).toFixed(d) + '%';
  // 每個理由：k 代號、t 名、f(F,i,c) 回傳 [係咪屬實, 數據]。c = {m 大市, spx 標普有冇企喺 50 日線上, en 入場價, base}
  const near = (F, i, hi) => { let b = null; for (const [k, t] of [['e9', '9 EMA'], ['s10', '10 日線'], ['e21', '21 EMA'], ['s20', '20 日線'], ['s50', '50 日線']]) { const x = Math.min(...[0, 1].map(d => Math.abs((hi ? F.h : F.l)[i - d] / F[k][i - d] - 1))); if (!b || x < b[0]) b = [x, t]; } return b; };
  const volDay = (F, i, up) => { let b = 0; for (let j = i - 4; j <= i; j++) if ((F.c[j] > F.c[j - 1]) === up) b = Math.max(b, F.v[j] / F.v50[j - 1]); return b; };
  const idx = (F, i, v) => (v / F.c[i] * 100).toFixed(1);
  const W = {
    long: [
      { k: 'brk', t: '突破高位', f: (F, i, c) => [F.c[i] > F.h40[i - 1] || c.en >= F.h20[i] * 0.998, `40 日高位 ${idx(F, i, F.h40[i - 1])}，20 日高位 ${idx(F, i, F.h20[i])}`] },
      { k: 'tight', t: '收窄整固', f: (F, i) => { const t = E.tight(F, i); return [!!t && t.w >= 5, t ? `最近 ${t.w} 日波幅 ${pc(t.r)}` : '近幾日波幅太闊']; } },
      { k: 'pull', t: '回調到均線', f: (F, i) => { const n = near(F, i); return [n[0] <= 0.01 && F.s50[i] > F.s50[i - 20], `低位離 ${n[1]} ${pc(n[0])}，50 日線${F.s50[i] > F.s50[i - 20] ? '向上' : '向下'}`]; } },
      { k: 'spr', t: '假跌穿收復', f: (F, i) => { for (let j = i; j > i - 4; j--) if (F.l[j] < F.l20[j - 1] && F.c[i] > F.l20[j - 1]) return [true, `${i - j ? i - j + ' 日前' : '今日'}跌穿 20 日低位後收復`]; return [false, '最近 4 日冇跌穿 20 日低位再收復']; } },
      { k: 'trend', t: '升勢完整', f: (F, i) => [E.up(F, i), `50 日線${F.s50[i] > F.s50[i - 20] ? '向上' : '向下'}，200 日線${F.s200[i] > F.s200[i - 20] ? '向上' : '向下'}，股價喺 50 日線${F.c[i] > F.s50[i] ? '上' : '下'}`] },
      { k: 'rs', t: '強過大市', f: (F, i, c) => [c.m.rs >= 80, `強過 ${Math.round(c.m.rs)}% 股份，要 80% 先算`] },
      { k: 'vol', t: '放量上升', f: (F, i) => { const v = volDay(F, i, true); return [v >= 1.5, `5 日內升市日最大成交係均量 ${v.toFixed(1)} 倍`]; } },
      { k: 'gap', t: '裂口消息', f: (F, i) => { let b = 0; for (let j = i - 9; j <= i; j++) b = Math.max(b, F.o[j] / F.c[j - 1] - 1); return [b >= 0.04, `10 日內最大裂口高開 ${pc(b)}`]; } },
      { k: 'mkt', t: '大市配合', f: (F, i, c) => [c.m.b50 >= 50 && c.spx, `市寬 ${Math.round(c.m.b50)}%，標普喺 50 日線${c.spx ? '上' : '下'}`] },
      { k: 'gut', t: '純直覺' }],
    short: [
      { k: 'bdn', t: '跌穿支持', f: (F, i, c) => [F.c[i] < F.l40[i - 1] || c.en <= F.l20[i] * 1.002, `40 日低位 ${idx(F, i, F.l40[i - 1])}，20 日低位 ${idx(F, i, F.l20[i])}`] },
      { k: 'rej', t: '反彈受阻', f: (F, i) => { const n = near(F, i, true); return [n[0] <= 0.01 && F.c[i] < F.s50[i] * 1.01 && F.s50[i] < F.s50[i - 20], `高位離 ${n[1]} ${pc(n[0])}，50 日線${F.s50[i] < F.s50[i - 20] ? '向下' : '向上'}`]; } },
      { k: 'dtr', t: '跌勢完整', f: (F, i) => [F.c[i] < F.s50[i] && F.c[i] < F.s200[i] && F.s50[i] < F.s50[i - 20] && F.s200[i] < F.s200[i - 20], `50 日線${F.s50[i] < F.s50[i - 20] ? '向下' : '向上'}，200 日線${F.s200[i] < F.s200[i - 20] ? '向下' : '向上'}`] },
      { k: 'weak', t: '弱過大市', f: (F, i, c) => [c.m.rs <= 30, `只強過 ${Math.round(c.m.rs)}% 股份，要 30% 以下先算`] },
      { k: 'cx', t: '高潮後轉弱', f: (F, i) => [!!E.climax(F, i) || F.c[i] / F.s50[i] - 1 >= Math.max(0.3, 6 * F.adr[i]), E.climax(F, i) ? '半年內有高潮式見頂' : `離 50 日線 ${pc(F.c[i] / F.s50[i] - 1, 0)}`] },
      { k: 'dvol', t: '放量下跌', f: (F, i) => { const v = volDay(F, i, false); return [v >= 1.5, `5 日內跌市日最大成交係均量 ${v.toFixed(1)} 倍`]; } },
      { k: 'dmk', t: '大市轉弱', f: (F, i, c) => [c.m.b50 < 50 && !c.spx, `市寬 ${Math.round(c.m.b50)}%，標普喺 50 日線${c.spx ? '上' : '下'}`] },
      { k: 'gut', t: '純直覺' }],
    none: [
      { k: 'flat', t: '冇方向', f: (F, i) => { const s = F.s50[i] / F.s50[i - 20] - 1; return [Math.abs(s) < 0.03, `50 日線 20 日變動 ${pc(s)}`]; } },
      { k: 'far', t: '離均線太遠', f: (F, i) => { const x = F.c[i] / F.s50[i] - 1; return [Math.abs(x) >= Math.max(0.15, 4 * F.adr[i]), `離 50 日線 ${pc(x, 0)}`]; } },
      { k: 'wide', t: '止蝕太闊', f: (F, i) => { const t = E.tight(F, i); return [!t || F.adr[i] >= 0.05, `日均波幅 ${pc(F.adr[i])}${t ? '' : '，近幾日未收窄'}`]; } },
      { k: 'unf', t: '形態未完成', f: (F, i) => { const t = E.tight(F, i); return [!(t && t.w >= 5) && !(F.c[i] > F.h40[i - 1]) && !(F.c[i] < F.l40[i - 1]), t && t.w >= 5 ? `已經收窄 ${t.w} 日` : F.c[i] > F.h40[i - 1] ? '已經突破 40 日高位' : F.c[i] < F.l40[i - 1] ? '已經跌穿 40 日低位' : '未收窄，亦未突破']; } },
      { k: 'bmk', t: '大市唔配合', f: (F, i, c) => [c.m.b50 < 50 || !c.spx, `市寬 ${Math.round(c.m.b50)}%，標普喺 50 日線${c.spx ? '上' : '下'}`] },
      { k: 'gut', t: '純直覺' }],
  };
  const why = (F, i, side, ks, c) => W[side].filter(w => ks.includes(w.k)).map(w => { const r = w.f ? w.f(F, i, c) : [null, '冇具體理由，核對唔到']; return { k: w.k, t: w.t, ok: r[0], v: r[1] }; });

  const won = h => h.w === undefined ? +(h.g === h.r) : h.w, key = h => h.f + '_' + h.k + '_' + h.i;
  // 重考：錯咗 7 日後再考；之後連續答啱，隔 21 日、60 日；第三次啱就畢業。未分勝負就 7 日後再嚟，唔影響進度
  const GAP = [7, 21, 60], Z0 = Date.UTC(2026, 11, 29); // 舊紀錄冇時間，當係 2026-12-29 作答
  // 隨機模式：上次重考之後最少做夠 10 題新題，之後每題兩成機會，平均大約十五題一次
  const mix = (hist, r) => { let n = 0; for (let i = hist.length - 1; i >= 0 && !hist[i].x; i--) n++; return n >= 10 && r < 0.2; };
  function reviews(hist) {
    const m = new Map(); hist.forEach(h => { const k = key(h), w = won(h); let r = m.get(k); if (w === 0) m.set(k, { h: r ? r.h : h, step: 0, due: (h.z || Z0) + GAP[0] * DAY }); else if (r && w === 1) { r.step++; r.step >= GAP.length ? r.due = Infinity : r.due = h.z + GAP[r.step] * DAY; } else if (r) r.due = h.z + GAP[0] * DAY; });
    const a = [...m.values()]; return { all: a, open: a.filter(r => r.due < Infinity), done: a.filter(r => r.due === Infinity).length, due: t => a.filter(r => r.due <= t).sort((x, y) => x.due - y.due) };
  }
  // 戶口：每單冒 q%（佔當時戶口），賺蝕 = q × R。唔用孖展，止蝕好窄時注碼最多係成個戶口
  const START = 1e5, size = (risk, en, st) => { const d = Math.abs(en - st) / en, pos = Math.min(1, risk / 100 / d); return { pos, q: pos * d * 100 }; };
  function account(hist, since = 0) {
    let v = START, top = START, dd = 0, run = 0, worst = 0, n = 0, bust = 0; const c = [START];
    for (const h of hist) { if (h.x || !h.q || h.u == null || (h.z || 0) < since) continue; n++; v = Math.max(0, v * (1 + h.q / 100 * h.u)); c.push(v); top = Math.max(top, v); dd = Math.max(dd, 1 - v / top); run = h.u < 0 ? run + 1 : 0; worst = Math.max(worst, run); }
    return { v, dd, worst, n, c };
  }
  // 合併本機同雲端紀錄：同一次作答只留一份，有離場結果嗰份優先
  function merge(a, b) { const m = new Map(); for (const h of [...a, ...b]) { const k = key(h) + '_' + (h.z || 0), o = m.get(k); if (!o || (o.d === undefined && h.d !== undefined)) m.set(k, h); } return [...m.values()].sort((x, y) => (x.z || 0) - (y.z || 0)); }
  g.COACH = { W, why, won, key, reviews, account, size, merge, mix, START, GAP };
})(globalThis);
