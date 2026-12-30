# 睇圖訓練場

用真實美股歷史走勢練睇圖：先揀 J Law 或者 Martin Luk 方法，決定買入、沽空定唔入場，再放入場、止蝕、止賺三條線。按有冇跟足規則（日線近似版）計決策分，之後先睇結果。紀錄只存喺瀏覽器，可以喺成績頁匯出同匯入。

純靜態網頁，冇後端。本機試用：`python3 -m http.server`，再開 http://localhost:8000 。成績存喺瀏覽器。

- `index.html`：版面同測驗流程
- `engine.js`：形態、入場規則、模擬成交（網頁同研究共用）
- `coach.js`：入場理由核對、錯題重考日期、戶口模擬
- `select.js`：選股訓練，題目喺 `data/p*.json`
- `chart.js`：圖表、均線、縮放、拖線、標普 500、市寬同相對強度線
- `data/`：400 隻隨機抽樣股票、升浪圖鑑、大市闊度
- `research/`：統計同打包程式。路徑寫死咗原本嘅工作環境，重跑前要改。`page.html` 係 `index.html` 嘅範本，由 `build.js` 填入統計。

數據：[us_stocks](https://github.com/eshaanmattoo/us_stocks)（Yahoo Finance）同 Huge Stock Market Dataset，更新到 2026-12-11，已調整拆細同派息。
標普 500：Yahoo Finance，由 `.github/workflows/spx.yml` 手動更新。
圖表引擎：[TradingView](https://www.tradingview.com/) Lightweight Charts 4.2.3，Apache 2.0。

學習用途，唔係投資建議。
