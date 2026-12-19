# 資工所衝刺站

台大資工所備考網站，包含 219 個知識點、10,011 題練習題、43 支教學影片、原卷模考、錯題複習與本機進度備份。

## 快速開始

1. 到 [Releases](https://github.com/thousandflame1000/cs-/releases) 下載最新的完整 ZIP 並解壓縮。
2. 安裝 [Python 3](https://www.python.org/downloads/)。
3. Windows 執行 `start.bat`。macOS／Linux 執行 `python3 server.py`。
4. 開啟 http://127.0.0.1:8765/ ，使用期間保持伺服器開啟。

完整操作請讀 [使用說明](使用說明.md)，涵蓋看影片、刷題、模考、備份與升級。

## 開發

使用 Python 標準函式庫執行 `python build.py`，可重建 `web/js/data.js` 與 `dist/single.html`。教材與題庫原稿位於 `content`。完整本機版的影片位於 `web/media` 和 `web/videos`。影片隨 Release ZIP 提供。使用 git clone 的開發者請從完整 ZIP 取出這兩個資料夾。

改教材後執行 `python3 tools/check.py`。排版硬規則：**題目一定排在教它的影片和文字後面**。`content/vcap.json` 是每支影片燒進畫面的字幕，附時間；check.py 的 H20 會用它找出「題目用到的詞，要到後面的影片才講」的情況。換影片或剪輯點時，要一起更新 vcap.json。

實驗範例的名稱以「例題」開頭，表示它是拿來對那一節例題答案的：例題做完前鎖著；最後一個例題做完，答案下面會自動播一次（`web/js/kp.js` 的 `lockEx`、`exLabHtml`）。所以 `@玩` 的任務文字不用再提它；真要提，要寫成「做完下面的例題…」，check.py 的 H21 會檢查。

## 進度資料

使用者的進度、對話、配對資料存放於本機瀏覽器與 `bridge`。儲存庫僅保留空目錄標記，發行包不含使用者紀錄。題庫解答尚未逐題全面覆核，原卷成績採人工核分。
