"""由 Yahoo Finance 攞標普 500（^GSPC）每日收市價，對齊 data/market.json 嘅交易日，寫入 data/spx.json。
50、200 日線用完整歷史計，所以第一日已經有數。"""
import json, time
import yfinance as yf

raw = None
for k in range(5):
    raw = yf.Ticker("^GSPC").history(start="1969-01-01", auto_adjust=False)
    if len(raw) > 14000:
        break
    time.sleep(20 * (k + 1))
c = raw["Close"].dropna()
c.index = [int(x.strftime("%Y%m%d")) for x in c.index]
assert len(c) > 14000 and c.index[0] < 19700101, (len(c), c.index[0])

m = json.load(open("data/market.json"))[0]
days, t = [], 0
for x in m["d"]:
    t += x
    days.append(t)
have = set(c.index)
miss = [d for d in days if d not in have]
assert len(miss) < 40, miss[:50]
out = {}
for k, s in {"c": c, "s50": c.rolling(50).mean(), "s200": c.rolling(200).mean()}.items():
    out[k] = [round(float(x), 2) for x in s.reindex(sorted(have | set(days))).ffill().loc[days]]
json.dump([out], open("data/spx.json", "w"), separators=(",", ":"))
print("rows", len(days), "missing", miss, "last", days[-1], out["c"][-1])
