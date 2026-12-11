# ことば日和 — 教材資料庫作業規範（給 Claude）

站長（FANG）只會給一句指令（例：「幫我補齊 N2 單字」「新增 100 個國際貿易日文單字」「增加 N1 閱讀教材」「補充容易混淆的文法」「更新所有教材的振假名」）並確認成果。檢索、撰寫、校對、分類、入庫、更新網站都由你完成。

## 結構
- `index.html`＋`app.js`＋`styles.css`：網站本體（靜態檔，**不再由 kb.py 改寫**；改介面時才手改）。網站讀取 `data/app/*.json`，那是 `python tools/kb.py build`（`tools/export_site.py`）從資料庫轉出來的，**不要手改 `data/app/`**。
- `legacy/index.html`：合併前的舊版單檔網站，僅供回溯（網址 `/legacy/`）。
- `data/extra/*.json`：合併前（Excel 時期）的舊教材，唯讀；只在資料庫沒有同名項目時補進網站，並補充資料庫缺少的欄位（搭配詞、辨析、更多例句）。新教材請走 staging，不要改這裡。
- `data/lessons.json` 文法（`day` 1–90 = 90 天課程；`day: null` = 文法庫，尚未上網站）
- `data/vocab.json` 單字（`lesson_days` 決定出現在哪幾天的單字卡）
- `data/reading.json` 閱讀、`data/business.json` 商務句
- `data/sources.json` 來源登記簿（`usage`：own / verify / reference / reference-only / data-allowed）
- `data/config.json` 數量目標；`reports/content-report.md` 最新檢查報告
- `data/staging/` 待驗證區 → `merged/`（已併入）／`rejected/`（退回與原因）
- `data/changelog.jsonl` 異動紀錄；`data/history.jsonl` 每次更新前的舊版本

## 絕對規則
1. **不改既有 ID、不改 90 天課的 `day`、不刪課**。使用者進度以 Day 編號記錄，改了就會讓進度錯位。網站進度存在 localStorage `kotoba7`；舊鍵 `kotoba`（Day 進度）會自動搬進來並保留原資料。90 天課的網站 ID 固定為 `G001`–`G090`（= `day`），所以 `day` 不可改。
2. 新教材一律先寫進 `data/staging/<日期>-<名稱>.json`，再跑 `python tools/kb.py update`。不直接寫正式檔。
3. 例句、說明、題目全部原創。`reference-only` 來源（いろどり、NHK EASY、時雨の町、日本語の例文、N1et 等）只能拿來比對解釋與難度，**不得複製或改寫其文字**。いろどり 規約禁止拿來製作與該站無關的新教材。
4. 級別一律是「參考分級」；JLPT 官方未公布單字／文法清單。每筆都要寫 `level_basis`。
5. 新來源先查使用條款，登記進 `sources.json` 才能引用。

## 指令的標準流程
1. `python tools/kb.py check`，讀報告找缺口（數量、缺課、重複、振假名、接續、翻譯、解析）。
2. 用 WebSearch／WebFetch 查 2 個以上可靠來源，交叉比對意思、接續、讀音、詞性（shell 無法直接連日文網站，要用網頁工具）。
3. 撰寫 staging 批次（格式見下），`review_status: "draft"`。
4. `python tools/kb.py update`：自動編 ID → 補振假名 → 產生練習題 → 去重 → 驗證（含 JMdict 讀音校驗）→ 併入 → 重寫報告 → 更新網站。
5. 看 `data/staging/rejected/`，修正後重送。
   **自動振假名（UniDic）常見錯誤，併入前一定要檢查**：「〇曜日」「利用日」「納品日」「面接日」的日（び，常被標成ひ）、「一日」作日期時（ついたち）、「四月」（しがつ）、「〜四回」（よん）、「日本」（にほん）、「物」在「農作物（もつ）／洗濯物（もの）」、「御社」（おんしゃ）、「付け」接在名詞後（づけ）。可用腳本列出含數字與「日・方・人・物・間・分・上・下・生」等多音字的振假名逐一確認。
6. 執行 `python tools/kb.py build` 後，用 playwright 開 index.html（需用 http 伺服器，不可 file://）抽查：首頁、`/#` 各分頁、闖關地圖、文法／單字／閱讀頁沒有 JS 錯誤。
7. commit（若推送被拒，請站長安裝 Claude GitHub App，或把變更打包給站長）。
8. 向站長回報：新增／更新數量、被退回的項目、需要人工確認的地方。

## staging 格式
```json
{"batch": "名稱", "created": "YYYY-MM-DD", "generator": "claude", "request": "站長原始指令",
 "items": [
  {"kind": "vocab", "word": "輸出", "reading": "ゆしゅつ", "meaning": "出口", "pos": "名詞・サ變動詞",
   "level": "商業", "lesson_days": [], "example": "[製品|せいひん]を[海外|かいがい]に[輸出|ゆしゅつ]する。",
   "example_zh": "把產品出口到海外。", "tags": {"domain": ["business", "trade"]},
   "review_status": "draft", "level_basis": "參考分級：…",
   "sources": [{"source_id": "claude-original", "url": "", "note": ""}, {"source_id": "jmdict", "url": "", "note": "讀音校驗"}],
   "license": "ことば日和 原創教材"}
 ]}
```
- 不填 `id` = 新增；填既有 `id` = 更新（版本號 +1、舊版存入 history）。
- 振假名格式 `[漢字|かな]`，只標漢字部分（`[食|た]べる`）。
- lesson 必填：level, title, meaning, before, after, usage, example, translation, wrong, correct, reason, question, options, answer, day（或 null）。
- reading 必填：level, title, passage, translation, questions[{question, options, answer, explanation}]。
- 分類標籤 `tags`：domain（daily/business/travel/reading/trade…）、register（plain/polite/keigo，可自動判斷）、style（spoken/written/neutral）、frequency（high/mid/low/unrated）、similar（相似教材 ID）。

## 選填欄位（文法）
文法 staging 可加：`examples`（[{ruby, zh}] 額外例句）、`similar_note`（相似文法比較）、`scene`（使用情境）、`tone`（語氣／正式程度）。`kb.py build` 會輸出到網站；`day: null` 代表文法庫（不排進 90 天課）。
闖關地圖依級別（N4/N3/N2/N1）自動由資料庫產生關卡，N4 關卡 ID（`n4-…`）不可更動。
