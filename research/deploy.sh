#!/bin/sh
# 由已打包嘅網站資料夾更新 GitHub 版，並加版本號，避免瀏覽器混用新舊檔案
# 用法：research/deploy.sh <網站資料夾>
set -e
cd "$(dirname "$0")/.."
cp "$1/index.html" "$1/engine.js" "$1/chart.js" "$1/coach.js" "$1/score.js" "$1/select.js" "$1/lightweight-charts.js" .
cp "$1"/data/*.json data/
V=$(cat index.html engine.js chart.js coach.js score.js select.js data/*.json | sha1sum | cut -c1-8)
sed -i -E "s#src=\"(engine|coach|score|select|chart|lightweight-charts)\.js\"#src=\"\1.js?v=$V\"#g; s#'\.json'\)#'.json?v=$V')#" index.html
# GitHub 版唔俾搜尋器收錄
sed -i 's#<meta charset="utf-8">#<meta charset="utf-8"><meta name="robots" content="noindex">#' index.html
grep -oE "[a-z/'+-]*\.js(on)?\?v=[0-9a-f]+" index.html
