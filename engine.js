// 睇圖引擎：研究統計（Node）同網頁共用同一份規則，確保答案同統計一致。
// 所有判斷只用第 i 日收市前已知嘅數據；result()、run() 先會用到之後嘅日子。
(function (g) {
  const sma = (a, n) => { const r = new Float64Array(a.length).fill(NaN); let s = 0; for (let i = 0; i < a.length; i++) { s += a[i]; if (i >= n) s -= a[i - n]; if (i >= n - 1) r[i] = s / n; } return r; };
  const ema = (a, n) => { const r = new Float64Array(a.length), k = 2 / (n + 1); r[0] = a[0]; for (let i = 1; i < a.length; i++) r[i] = a[i] * k + r[i - 1] * (1 - k); return r; };
  // 滾動最高／最低（含當日）
  const roll = (a, n, sg) => { const r = new Float64Array(a.length), q = new Int32Array(a.length); let h = 0, t = 0; for (let i = 0; i < a.length; i++) { while (t > h && sg * a[q[t - 1]] <= sg * a[i]) t--; q[t++] = i; if (q[h] <= i - n) h++; r[i] = a[q[h]]; } return r; };

  // s = {d,o,h,l,c,v}，d 係 YYYYMMDD
  function feat(s) {
    const { o, h, l, c, v } = s, n = c.length, rg = new Float64Array(n);
    for (let i = 0; i < n; i++) rg[i] = h[i] / l[i] - 1;
    const F = { ...s, n, s10: sma(c, 10), s20: sma(c, 20), s50: sma(c, 50), s200: sma(c, 200), e9: ema(c, 9), e21: ema(c, 21), e50: ema(c, 50),
      adr: sma(rg, 20), v10: sma(v, 10), v50: sma(v, 50), hi: roll(h, 252, 1), lo: roll(l, 252, -1), h40: roll(h, 40, 1), l40: roll(l, 40, -1), h20: roll(h, 20, 1), l20: roll(l, 20, -1), h10: roll(h, 10, 1), l10: roll(l, 10, -1) };
    // 高潮日：離 50 日線極遠，而且 60 日內升咗最少五成
    F.cx = new Int32Array(n).fill(-1); let last = -1;
    for (let i = 0; i < n; i++) { if (i >= 60 && c[i] / F.s50[i] - 1 >= Math.max(0.3, 6 * F.adr[i]) && c[i] / l[i - 60] >= 1.5) last = i; F.cx[i] = last; }
    return F;
  }
  const ret = (F, i, k) => i >= k ? F.c[i] / F.c[i - k] - 1 : NaN;
  const rsRaw = (F, i) => 0.4 * ret(F, i, 63) + 0.2 * ret(F, i, 126) + 0.2 * ret(F, i, 189) + 0.2 * ret(F, i, 252);

  // 高潮後：10 至 120 日前出現過高潮，之後由頂回落最少兩成
  function climax(F, i) {
    const k = F.cx[i]; if (k < 0 || i - k > 120) return null;
    let p = 0, pi = k; for (let j = Math.max(0, k - 5); j <= i; j++) if (F.h[j] > p) { p = F.h[j]; pi = j; }
    let m = Infinity; for (let j = pi; j <= i; j++) m = Math.min(m, F.l[j]);
    return i - pi >= 10 && m <= 0.8 * p ? { p, pi } : null;
  }
  // 最近一段最長緊窄區（3 至 20 日）
  function tight(F, i) {
    const lim = Math.min(0.10, 2.5 * F.adr[i]); let H = 0, L = Infinity, best = null;
    for (let w = 1; w <= 20; w++) { const j = i - w + 1; H = Math.max(H, F.h[j]); L = Math.min(L, F.l[j]); if ((H - L) / F.c[i] > lim) break; if (w >= 3) best = { w, H, L, r: (H - L) / F.c[i] }; }
    return best;
  }
  const up = (F, i) => F.c[i] > F.s50[i] && F.c[i] > F.s200[i] && F.s50[i] > F.s50[i - 20] && F.s200[i] > F.s200[i - 20];
  const stack = (F, i) => F.e9[i] > F.e21[i] && F.e21[i] > F.e50[i] && F.e21[i] > F.e21[i - 5] && F.e50[i] > F.e50[i - 10];
  const strong = (F, i) => ret(F, i, 21) >= 0.15 || ret(F, i, 63) >= 0.25 || ret(F, i, 126) >= 0.4;
  const touch = (F, i) => F.l[i] <= F.e9[i] * 1.005 && F.c[i] >= F.e21[i] * 0.985 && F.h10[i] >= F.c[i] * (1 + F.adr[i]);

  const CATS = ['ep', 'parab', 'climax', 'breakdown', 'bounce', 'breakout', 'vcp', 'spring', 'pull', 'pb50', 'base', 'chop'];
  function cat(F, i) {
    if (i < 272) return null;
    const { o, h, l, c, v } = F, A = F.adr[i], s50 = F.s50[i], s200 = F.s200[i], vr = v[i] / F.v50[i - 1];
    if (!(A > 0.008)) return null;
    if (o[i] / c[i - 1] >= 1.06 && vr >= 2.5 && c[i] >= o[i] * 0.99 && c[i] > s50) return 'ep';
    if (c[i] / s50 - 1 >= Math.max(0.3, 6 * A)) return 'parab';
    const cl = climax(F, i);
    if (cl && c[i] >= 0.65 * cl.p && c[i] > s200) return 'climax';
    if (c[i] < F.l40[i - 1] && c[i] < s200 && c[i] < s50) return 'breakdown';
    if (F.e9[i] < F.e21[i] && F.e21[i] < F.e50[i] && c[i] < s200 && s50 < F.s50[i - 20] && h[i] >= F.e21[i] * 0.995 && c[i] <= F.e50[i] && F.l10[i] <= c[i] * (1 - 1.5 * A)) return 'bounce';
    const U = up(F, i);
    if (U && c[i] > F.h40[i - 1] && c[i - 1] <= F.h40[i - 2] && vr >= 1.4) return 'breakout';
    if (U && c[i] >= 0.85 * F.hi[i] && c[i] < F.h40[i - 1]) { const t = tight(F, i); if (t && t.w >= 5 && F.v10[i] < F.v50[i] * 0.95 && F.h40[i] / F.l40[i] - 1 >= 1.8 * t.r) return 'vcp'; }
    if (c[i] > s200 && s200 > F.s200[i - 20] && l[i] < F.l20[i - 1] && c[i] > F.l20[i - 1] && c[i] > (h[i] + l[i]) / 2) return 'spring';
    if (stack(F, i) && strong(F, i) && touch(F, i) && c[i] > s200) return 'pull';
    if (U && l[i] <= s50 * 1.01 && F.h40[i] >= c[i] * (1 + 2.5 * A)) return 'pb50';
    const s0 = F.s200[i - 60] || s200;
    if (Math.abs(s200 / s0 - 1) < 0.04 && F.hi[i] / F.lo[i] < 1.6 && Math.abs(c[i] / s200 - 1) < 0.1) return 'base';
    if (Math.abs(s50 / F.s50[i - 20] - 1) < 0.02 && Math.abs(c[i] / s50 - 1) < 0.05) return 'chop';
    return null;
  }

  const HZ = 40;
  const thr = (F, i) => Math.min(0.25, Math.max(0.08, 4 * F.adr[i]));
  // 之後 40 個交易日，收市價先觸及 +x 定 -x；兩邊都冇就係橫行
  function result(F, i) {
    const x = thr(F, i), e = Math.min(F.n - 1, i + HZ);
    for (let j = i + 1; j <= e; j++) { const r = F.c[j] / F.c[i] - 1; if (r >= x) return { k: 'up', j, x }; if (r <= -x) return { k: 'down', j, x }; }
    return { k: 'side', j: e, x };
  }

  // 背景檢查：m = {b50 大市闊度, rs 相對強度百分位}
  function edges(F, i, m) {
    const c = F.c[i], A = F.adr[i], t = tight(F, i), nr = Math.min(Math.abs(c / F.s10[i] - 1), Math.abs(c / F.s20[i] - 1), Math.abs(c / F.s50[i] - 1));
    return [
      { k: 'trend', ok: up(F, i), v: `${c > F.s50[i] ? '企' : '跌'}${c > F.s50[i] ? '喺' : '穿'} 50 日線，50 日線${F.s50[i] > F.s50[i - 20] ? '向上' : '向下'}，200 日線${F.s200[i] > F.s200[i - 20] ? '向上' : '向下'}` },
      { k: 'high', ok: c >= 0.85 * F.hi[i], v: `離 52 周高 ${pc(c / F.hi[i] - 1)}` },
      { k: 'rs', ok: m.rs >= 80, v: `強過 ${Math.round(m.rs)}% 股份` },
      { k: 'tight', ok: !!t, v: t ? `${t.w} 日波幅 ${pc(t.r, 1)}` : '近幾日波幅太闊' },
      { k: 'dry', ok: F.v10[i] < F.v50[i], v: `10 日均量係 50 日嘅 ${Math.round(F.v10[i] / F.v50[i] * 100)}%` },
      { k: 'near', ok: nr <= A, v: `離最近均線 ${pc(nr, 1)}，日均波幅 ${pc(A, 1)}` },
      { k: 'calm', ok: !climax(F, i) && c / F.s50[i] - 1 < Math.max(0.3, 6 * A), v: climax(F, i) ? '半年內出現過高潮式見頂' : `離 50 日線 ${pc(c / F.s50[i] - 1)}` },
      { k: 'mkt', ok: m.b50 >= 50, v: `${Math.round(m.b50)}% 股份企喺 50 日線上` },
    ];
  }
  const pc = (x, d = 0) => (d === 0 && x > 0 ? '+' : '') + (x * 100).toFixed(d) + '%';

  // J Law：多重優勢齊先出手；樞紐點突破、口袋樞紐，或者均線回調轉強
  function jlaw(F, i, m, E) {
    E = E || edges(F, i, m); const ok = k => E.find(e => e.k === k).ok, n = E.filter(e => e.ok).length, c = F.c[i];
    if (!ok('trend')) return { act: 'skip', why: '趨勢未對：要企喺 50 同 200 日線上，而且兩條線都向上' };
    if (!ok('calm')) return { act: 'skip', why: '升得太遠或者啱啱見過高潮頂，風險回報唔合理' };
    if (n < 5) return { act: 'skip', why: `八個優勢只得 ${n} 個，未夠多重優勢` };
    const cap = (en, st) => en / st - 1 > 0.08 ? null : st;
    const P = F.h40[i - 1];
    if (c > P && c <= P * 1.05) { const st = Math.max(F.l[i] * 0.998, c * 0.925); return { act: 'buy', type: 'open', kind: '突破日之後跟進', en: c, st, lim: P * 1.05, why: '收市突破 40 日樞紐點，未超過樞紐 5%，仍然喺可買區' }; }
    if (c > P * 1.05) return { act: 'skip', why: '已經高過樞紐點 5% 以上，唔追' };
    const mn = Math.min(F.l[i], F.l[i - 1], F.l[i - 2]);
    for (const [k, nm] of [['s20', '20'], ['s50', '50']]) if (Math.min(F.l[i], F.l[i - 1]) <= F[k][i] * 1.01 && c > F[k][i] && F.h20[i] >= c * (1 + 1.5 * F.adr[i])) {
      const en = F.h[i] * 1.001, st = cap(en, mn * 0.998); if (st) return { act: 'buy', type: 'stop', kind: `${nm} 日線回調轉強`, en, st, why: `回踩 ${nm} 日線企得穩，升穿今日高位先買，跌穿回調低位止蝕` };
    }
    const t = tight(F, i);
    if (t) { const en = t.H * 1.001; let st = cap(en, t.L * 0.998) || cap(en, mn * 0.998); if (st) return { act: 'buy', type: 'stop', kind: '樞紐點突破', en, st, why: `${t.w} 日緊窄區高位就係樞紐點，升穿先買，跌穿緊窄區低位止蝕` }; }
    return { act: 'wait', why: '背景夠好，但未收窄，搵唔到 8% 以內嘅技術止蝕位' };
  }
  // Martin Luk：唔追橫行突破，等強勢股回調入 9／21 EMA 再轉強
  function lukOK(F, i) {
    if (!stack(F, i)) return '9、21、50 EMA 未順序向上';
    if (!strong(F, i)) return '之前未有強勁升勢，唔係領頭股';
    if (F.adr[i] < 0.025) return '日均波幅低過 2.5%，股性太慢';
    if (climax(F, i)) return '高潮見頂之後嘅靚形態，多數係派貨陷阱';
    return '';
  }
  function lukAt(F, t) { if (lukOK(F, t) || !touch(F, t)) return null; const en = F.h[t] * 1.001, st = F.l[t] * 0.998; return en / st - 1 <= Math.min(0.08, 1.8 * F.adr[t]) ? { en, st } : null; }
  function luk(F, i) {
    const no = lukOK(F, i); if (no) return { act: 'skip', why: no };
    const a = lukAt(F, i);
    if (a) return { act: 'buy', type: 'stop', kind: '9／21 EMA 回調轉強', en: a.en, st: a.st, why: '強勢股回調入上升中嘅 9／21 EMA，升穿今日高位先買，止蝕放今日低位' };
    return { act: 'wait', zone: [F.e21[i], F.e9[i]], why: touch(F, i) ? '回調到位，但今日波幅太大，止蝕太闊，等細啲嘅日子' : '背景啱，但未回到均線，等股價返入 9／21 EMA 之間' };
  }

  // 沽空：將兩位嘅買入規則倒轉。J Law 主張沽空創新低嘅股票；Luk 會沽弱勢股反彈到向下均線嘅位置。
  const weakTrend = (F, i) => F.c[i] < F.s50[i] && F.c[i] < F.s200[i] && F.s50[i] < F.s50[i - 20] && F.s200[i] < F.s200[i - 20];
  function jshort(F, i, m) {
    const c = F.c[i], A = F.adr[i], no = why => ({ side: 'short', act: 'skip', why });
    if (!weakTrend(F, i)) return no('跌勢未確立：要跌穿 50 同 200 日線，而且兩條線都向下');
    if (m.rs > 30) return no('相對強度唔夠弱，唔係落後股');
    if (c / F.s50[i] - 1 < -Math.max(0.25, 5 * A)) return no('離 50 日線太遠，追沽容易遇到急彈');
    const P = F.l40[i - 1], ok = (en, st) => st / en - 1 <= 0.08, S = o => ({ side: 'short', act: 'buy', ...o });
    if (c < P && c >= P * 0.95) return S({ type: 'open', kind: '跌穿 40 日低位跟進', en: c, st: Math.min(F.h[i] * 1.002, c * 1.075), lim: P * 0.95, why: '收市跌穿 40 日低位，未超過 5%' });
    if (c < P) return no('已經低過跌穿位 5% 以上，唔追沽');
    const mx = Math.max(F.h[i], F.h[i - 1], F.h[i - 2]);
    for (const [k, nm] of [['s20', '20'], ['s50', '50']]) if (Math.max(F.h[i], F.h[i - 1]) >= F[k][i] * 0.99 && c < F[k][i] && F.l20[i] <= c * (1 - 1.5 * A)) { const en = F.l[i] * 0.999, st = mx * 1.002; if (ok(en, st)) return S({ type: 'stop', kind: `反彈到 ${nm} 日線受阻`, en, st, why: `反彈到 ${nm} 日線企唔返上去，跌穿今日低位先沽，升穿反彈高位止蝕` }); }
    const t = tight(F, i);
    if (t) { const en = t.L * 0.999, st = ok(en, t.H * 1.002) ? t.H * 1.002 : mx * 1.002; if (ok(en, st)) return S({ type: 'stop', kind: '跌穿緊窄區', en, st, why: `低位 ${t.w} 日緊窄整固，跌穿低位先沽，升穿高位止蝕` }); }
    return { side: 'short', act: 'wait', why: '跌勢啱，但搵唔到 8% 以內嘅技術止蝕位' };
  }
  function lukNoShort(F, i) {
    if (!(F.e9[i] < F.e21[i] && F.e21[i] < F.e50[i] && F.e21[i] < F.e21[i - 5] && F.e50[i] < F.e50[i - 10])) return '9、21、50 EMA 未順序向下';
    if (!(F.c[i] < F.s200[i] && (ret(F, i, 21) <= -0.1 || ret(F, i, 63) <= -0.2))) return '之前跌勢唔夠弱';
    if (F.adr[i] < 0.025) return '日均波幅低過 2.5%，股性太慢';
    return '';
  }
  const touchS = (F, i) => F.h[i] >= F.e9[i] * 0.995 && F.c[i] <= F.e21[i] * 1.015 && F.l10[i] <= F.c[i] * (1 - F.adr[i]);
  function lukAtS(F, t) { if (lukNoShort(F, t) || !touchS(F, t)) return null; const en = F.l[t] * 0.999, st = F.h[t] * 1.002; return st / en - 1 <= Math.min(0.08, 1.8 * F.adr[t]) ? { en, st } : null; }
  function lshort(F, i) {
    const no = lukNoShort(F, i); if (no) return { side: 'short', act: 'skip', why: no };
    const a = lukAtS(F, i); if (a) return { side: 'short', act: 'buy', type: 'stop', kind: '弱勢反彈到 9／21 EMA', en: a.en, st: a.st, why: '弱勢股反彈到向下嘅 9／21 EMA，跌穿今日低位先沽，止蝕放今日高位' };
    return { side: 'short', act: 'wait', zone: [F.e9[i], F.e21[i]], why: touchS(F, i) ? '反彈到位，但今日波幅太大，止蝕太闊' : '跌勢啱，但未反彈到均線，等股價返上 9／21 EMA 之間' };
  }
  const pick = (a, b) => a.act !== 'skip' ? a : b.act !== 'skip' ? b : a;
  const jplan = (F, i, m, E) => pick(jlaw(F, i, m, E), jshort(F, i, m)), lplan = (F, i) => pick(luk(F, i), lshort(F, i));

  // 按形態分兩類：突破（樞紐點、突破日；淡倉係跌穿）同回調（9／21 EMA、20 日線、50 日線；淡倉係反彈受阻）
  const no = (why, side) => ({ ...(side ? { side } : {}), act: 'skip', why });
  function gate(F, i, m, E) { E = E || edges(F, i, m); const ok = k => E.find(e => e.k === k).ok, n = E.filter(e => e.ok).length; return !ok('trend') ? '趨勢未對：要企喺 50 同 200 日線上，而且兩條線都向上' : !ok('calm') ? '升得太遠或者啱啱見過高潮頂，風險回報唔合理' : n < 5 ? `八個優勢只得 ${n} 個，未夠多重優勢` : ''; }
  function brk(F, i, m, E) {
    const g = gate(F, i, m, E); if (g) return no(g); const c = F.c[i], P = F.h40[i - 1];
    if (c > P * 1.05) return no('已經高過樞紐點 5% 以上，唔追');
    if (c > P) { const st = Math.max(F.l[i] * 0.998, c * 0.925); return { act: 'buy', type: 'open', kind: '突破日之後跟進', en: c, st, lim: P * 1.05, why: '收市突破 40 日樞紐點，未超過樞紐 5%，仍然喺可買區' }; }
    const t = tight(F, i), mn = Math.min(F.l[i], F.l[i - 1], F.l[i - 2]), cap = (en, st) => en / st - 1 > 0.08 ? null : st;
    if (t) { const en = t.H * 1.001, st = cap(en, t.L * 0.998) || cap(en, mn * 0.998); if (st) return { act: 'buy', type: 'stop', kind: '樞紐點突破', en, st, why: `${t.w} 日緊窄區高位就係樞紐點，升穿先買，跌穿緊窄區低位止蝕` }; }
    return { act: 'wait', why: '背景夠好，但未收窄，搵唔到 8% 以內嘅技術止蝕位' };
  }
  function pbk(F, i, m, E) {
    const a = luk(F, i); if (a.act === 'buy') return { ...a, ema: 1 }; const g = gate(F, i, m, E), c = F.c[i], mn = Math.min(F.l[i], F.l[i - 1], F.l[i - 2]);
    if (!g && c <= F.h40[i - 1]) for (const [k, nm] of [['s20', '20'], ['s50', '50']]) if (Math.min(F.l[i], F.l[i - 1]) <= F[k][i] * 1.01 && c > F[k][i] && F.h20[i] >= c * (1 + 1.5 * F.adr[i])) { const en = F.h[i] * 1.001, st = mn * 0.998; if (en / st - 1 <= 0.08) return { act: 'buy', type: 'stop', kind: `${nm} 日線回調轉強`, en, st, why: `回踩 ${nm} 日線企得穩，升穿今日高位先買，跌穿回調低位止蝕` }; }
    return a.act === 'wait' ? { ...a, ema: 1 } : no(g || a.why);
  }
  function sbrk(F, i, m) { const a = jshort(F, i, m); if (a.act !== 'buy' || !/反彈/.test(a.kind)) return a; const t = tight(F, i), mx = Math.max(F.h[i], F.h[i - 1], F.h[i - 2]), ok = (en, st) => st / en - 1 <= 0.08; if (t) { const en = t.L * 0.999, st = ok(en, t.H * 1.002) ? t.H * 1.002 : mx * 1.002; if (ok(en, st)) return { side: 'short', act: 'buy', type: 'stop', kind: '跌穿緊窄區', en, st, why: `低位 ${t.w} 日緊窄整固，跌穿低位先沽，升穿高位止蝕` }; } return { side: 'short', act: 'wait', why: '跌勢啱，但未跌穿亦未收窄' }; }
  function sbnc(F, i, m) { const a = lshort(F, i); if (a.act === 'buy') return { ...a, ema: 1 }; const b = jshort(F, i, m); if (b.act === 'buy' && /反彈/.test(b.kind)) return b; return a.act === 'wait' ? { ...a, ema: 1 } : no(b.act === 'skip' ? b.why : a.why, 'short'); }
  const bplan = (F, i, m, E) => pick(brk(F, i, m, E), sbrk(F, i, m)), pplan = (F, i, m, E) => pick(pbk(F, i, m, E), sbnc(F, i, m));

  // 由第 i 日收市後落單，模擬到 i+60。p.side 係 'short' 就倒轉計；有 p.tp 就先到止賺或止蝕離場，否則用均線離場。
  // 同一日止賺止蝕都掂到，一律當止蝕（保守）。end：tp 止賺、st 止蝕、line 均線、open 到期
  const SIM = 60;
  function run(F, i, p, line, win = 10) {
    if (!p || p.act !== 'buy') return null;
    const s = p.side === 'short' ? -1 : 1, Hi = s > 0 ? F.h : F.l, Lo = s > 0 ? F.l : F.h, ge = (a, b) => s * a >= s * b, le = (a, b) => s * a <= s * b, mx = (a, b) => ge(a, b) ? a : b, mn = (a, b) => le(a, b) ? a : b;
    const e = Math.min(F.n - 1, i + SIM); let f = -1, px = 0;
    for (let j = i + 1; j <= Math.min(e, i + win); j++) {
      if (p.type === 'open') { if ((p.lim && !le(F.o[j], p.lim)) || le(F.o[j], p.st)) return { hit: false, why: '翌日開市價唔喺可入場區' }; f = j; px = F.o[j]; break; }
      if (p.type === 'limit') { if (le(Lo[j], p.en)) { f = j; px = mn(F.o[j], p.en); break; } continue; }
      if (ge(Hi[j], p.en)) { if (s * (F.o[j] / p.en - 1) > 0.05) return { hit: false, why: '裂口開市超過 5%，唔追' }; f = j; px = mx(F.o[j], p.en); break; }
      if (s * F.c[j] < s * p.st) return { hit: false, why: '未觸發已經越過止蝕位，取消' };
    }
    if (f < 0) return { hit: false, why: `${win} 日內冇觸發` };
    const out = (x, xp, end) => ({ hit: true, f, px, x, xp, R: s * (xp - px) / risk, mx: best, end, open: end === 'open' });
    const risk = s * (px - p.st); let best = 0;
    if (risk <= 0) return { hit: true, f, px, x: f, xp: px, R: -1, mx: 0, end: 'st' };
    if (p.tp && ge(px, p.tp)) return { hit: false, why: '開市已經越過止賺位，冇得入場' };
    for (let j = f; j <= e; j++) {
      if (j > f && le(F.o[j], p.st)) return out(j, F.o[j], 'st');
      if (le(Lo[j], p.st)) return out(j, p.st, 'st');
      best = Math.max(best, s * (Hi[j] - px) / risk);
      if (p.tp) { if (j > f && ge(F.o[j], p.tp)) return out(j, F.o[j], 'tp'); if (ge(Hi[j], p.tp) && (j > f || p.type !== 'limit' || ge(F.c[j], p.tp))) return out(j, p.tp, 'tp'); }
      else if (j > f && s * F.c[j] < s * F[line][j]) return out(j, F.c[j], 'line');
    }
    return out(e, F.c[e], 'open');
  }
  // 到止賺之後改咗止蝕止賺，由第 j 日收市後繼續行到第 e 日。同一日兩邊都掂到當止蝕；冇設止賺就 tp 係 null
  function cont(F, j, e, p) {
    const s = p.side === 'short' ? -1 : 1, Hi = s > 0 ? F.h : F.l, Lo = s > 0 ? F.l : F.h;
    for (let k = j + 1; k <= e; k++) {
      if (s * F.o[k] <= s * p.st) return { x: k, xp: F.o[k], end: 'mv' };
      if (s * Lo[k] <= s * p.st) return { x: k, xp: p.st, end: 'mv' };
      if (p.tp && s * Hi[k] >= s * p.tp) return { x: k, xp: s * F.o[k] > s * p.tp ? F.o[k] : p.tp, end: 'tp' };
    }
    return { x: e, xp: F.c[e], end: 'exp' };
  }
  const runJ = (F, i, p) => run(F, i, p, 's20');
  // Luk：今日未到位就等，之後 10 日內邊日到位就用嗰日嘅高低位
  function runL(F, i, p) {
    if (p.act === 'skip') return null; const sh = p.side === 'short', at = sh ? lukAtS : lukAt;
    for (let t = i; t < Math.min(F.n - 1, i + 10); t++) { const a = t === i ? (p.act === 'buy' ? p : null) : at(F, t); if (!a) continue; const r = run(F, t, { side: p.side, act: 'buy', type: 'stop', en: a.en, st: a.st }, 'e21', 1); if (r && r.hit) return { ...r, st: a.st, t }; }
    return { hit: false, why: sh ? '10 日內冇出現反彈受阻' : '10 日內冇出現回調轉強' };
  }

  // 兩位交易員揀股會睇嘅指標，逐項對；選股訓練同統計共用
  function traits(F, i, m) {
    const c = F.c[i], A = F.adr[i], t = tight(F, i), P = F.h40[i - 1], x = c / F.s50[i] - 1, d9 = c / F.e9[i] - 1, cl = !!climax(F, i);
    return [
      { k: 'up', w: 'J', ok: up(F, i), v: `50 日線${F.s50[i] > F.s50[i - 20] ? '向上' : '向下'}，200 日線${F.s200[i] > F.s200[i - 20] ? '向上' : '向下'}` },
      { k: 'rs', w: 'J', ok: m.rs >= 80, v: `強過 ${Math.round(m.rs)}% 股份` },
      { k: 'high', w: 'J', ok: c >= 0.85 * F.hi[i], v: `離 52 周高 ${pc(c / F.hi[i] - 1)}` },
      { k: 'pivot', w: 'J', ok: c >= 0.95 * P && c <= 1.05 * P, v: `離 40 日高位 ${pc(c / P - 1, 1)}` },
      { k: 'tight', w: 'J', ok: !!t, v: t ? `${t.w} 日波幅 ${pc(t.r, 1)}` : '近幾日波幅太闊' },
      { k: 'dry', w: 'J', ok: F.v10[i] < F.v50[i], v: `10 日均量係 50 日嘅 ${Math.round(F.v10[i] / F.v50[i] * 100)}%` },
      { k: 'ext', w: 'J', ok: x < Math.max(0.3, 6 * A), v: `離 50 日線 ${pc(x)}` },
      { k: 'stack', w: 'L', ok: stack(F, i), v: `9、21、50 EMA ${stack(F, i) ? '順序向上' : '未順序向上'}` },
      { k: 'lead', w: 'L', ok: strong(F, i), v: `近 1 個月 ${pc(ret(F, i, 21))}，3 個月 ${pc(ret(F, i, 63))}` },
      { k: 'adr', w: 'L', ok: A >= 0.025, v: `日均波幅 ${pc(A, 1)}` },
      { k: 'ema', w: 'L', ok: touch(F, i), v: `離 9 EMA ${pc(d9, 1)}` },
      { k: 'top', w: 'L', ok: !cl, v: cl ? '半年內出現過高潮頂' : '半年內冇高潮頂' },
    ];
  }

  // 升跌證據：同一個指標，可以當係升定跌嘅訊號。d：1 偏升、-1 偏跌、0 中性；只用第 i 日收市前數據
  function signs(F, i, m) {
    const c = F.c[i], A = F.adr[i], x = c / F.s50[i] - 1, a = F.s50[i] > F.s50[i - 20], b = F.s200[i] > F.s200[i - 20], r1 = ret(F, i, 21), r3 = ret(F, i, 63), cl = climax(F, i), sg = (u, d) => u ? 1 : d ? -1 : 0; let U = 0, D = 0;
    for (let j = i - 19; j <= i; j++) if (F.c[j] > F.c[j - 1]) U += F.v[j]; else if (F.c[j] < F.c[j - 1]) D += F.v[j];
    const vr = U / (D || 1), dn = F.e9[i] < F.e21[i] && F.e21[i] < F.e50[i] && F.e21[i] < F.e21[i - 5] && F.e50[i] < F.e50[i - 10], sk = stack(F, i), hot = x >= Math.max(0.3, 6 * A);
    return [
      { k: 'trend', w: 'J', d: sg(up(F, i), weakTrend(F, i)), v: `股價喺 50 日線${c > F.s50[i] ? '上' : '下'}、200 日線${c > F.s200[i] ? '上' : '下'}，50 日線${a ? '向上' : '向下'}，200 日線${b ? '向上' : '向下'}` },
      { k: 'rs', w: 'J', d: sg(m.rs >= 80, m.rs <= 30), v: `強過 ${Math.round(m.rs)}% 股份` },
      { k: 'high', w: 'J', d: sg(c >= 0.85 * F.hi[i], c <= 0.7 * F.hi[i]), v: `離 52 周高 ${pc(c / F.hi[i] - 1)}` },
      { k: 'pivot', w: 'J', d: sg(c > F.h40[i - 1], c < F.l40[i - 1]), v: c > F.h40[i - 1] ? '收市升穿 40 日高位' : c < F.l40[i - 1] ? '收市跌穿 40 日低位' : '仍然喺 40 日高低位之間' },
      { k: 'vol', w: 'J', d: sg(vr >= 1.3, vr <= 0.77), v: `近 20 日，升市日成交係跌市日嘅 ${vr.toFixed(1)} 倍` },
      { k: 'mkt', w: 'J', d: sg(m.b50 >= 60, m.b50 <= 40), v: `${Math.round(m.b50)}% 股份企喺 50 日線上` },
      { k: 'stack', w: 'L', d: sg(sk, dn), v: `9、21、50 EMA ${sk ? '順序向上' : dn ? '順序向下' : '未排好次序'}` },
      { k: 'lead', w: 'L', d: sg(strong(F, i), r1 <= -0.1 || r3 <= -0.2), v: `近 1 個月 ${pc(r1)}，3 個月 ${pc(r3)}` },
      { k: 'ema', w: 'L', d: sg(sk && touch(F, i), dn && touchS(F, i)), v: `離 9 EMA ${pc(c / F.e9[i] - 1, 1)}，離 21 EMA ${pc(c / F.e21[i] - 1, 1)}` },
      { k: 'top', w: 'L', d: cl || hot ? -1 : 0, v: cl ? '半年內出現過高潮頂' : `離 50 日線 ${pc(x)}${hot ? '，升得太急' : '，未過熱'}` },
    ];
  }

  const runP = (F, i, p) => p.act === 'buy' && !p.ema ? run(F, i, p, 's20') : runL(F, i, p);

  // 可以出題嘅日子：夠歷史、夠成交、唔係冇波幅嘅舊報價
  function usable(F, i) {
    if (i < 272 || i + SIM >= F.n || F.c[i] * F.v50[i] < Math.max(1e5, 5e6 * Math.pow(1.06, F.d[i] / 1e4 - 2026))) return false;
    let z = 0; for (let j = i - 20; j <= i; j++) if (F.h[j] === F.l[j]) z++; return z <= 3;
  }
  const QP = [5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 95, 99];
  const pct = (q, x) => { if (!(x > q[0])) return 3; for (let k = 1; k < 12; k++) if (x <= q[k]) return QP[k - 1] + (QP[k] - QP[k - 1]) * (x - q[k - 1]) / (q[k] - q[k - 1] || 1); return 99; };
  // 數據解碼：對數價格量化成 16 位元
  function decode(s) {
    const b = atob(s.b), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    const q = new Uint16Array(u.buffer), n = s.n, pick = (k, lo, st) => { const r = new Float64Array(n); for (let i = 0; i < n; i++) r[i] = Math.exp(lo + q[k * n + i] * st); return r; };
    const di = new Int32Array(n); for (let i = 0, x = s.i0; i < n; i++) { x += q[5 * n + i]; di[i] = x; }
    return { di, o: pick(0, s.p0, s.ps), h: pick(1, s.p0, s.ps), l: pick(2, s.p0, s.ps), c: pick(3, s.p0, s.ps), v: pick(4, s.v0, s.vs) };
  }
  g.ENG = { feat, cat, CATS, traits, signs, result, thr, edges, usable, pct, jlaw, luk, jshort, lshort, jplan, lplan, bplan, pplan, run, runJ, runL, runP, cont, climax, tight, rsRaw, ret, up, stack, strong, touch, decode, sma, ema, HZ, SIM, pc };
})(globalThis);
