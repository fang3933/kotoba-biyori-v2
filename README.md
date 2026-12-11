# kotoba-biyori-v2
ことば日和｜日本語学習室

## 教材資料庫
教材存放在 `data/*.json`（主檔）；`tools/kb.py build` 會把它轉成 `data/app/*.json` 給網站（`index.html`＋`app.js`）讀取。舊版單檔網站保留在 `legacy/`。

```bash
pip install -r tools/requirements.txt
python tools/kb.py update        # 待驗證區 → 檢查 → 併入 → 更新網站
python tools/kb.py check         # 只檢查，報告在 reports/content-report.md
python tools/kb.py check-sources # 檢查資料來源網址
```

- 新教材放在 `data/staging/`，通過檢查才會併入正式資料庫；沒通過的會放到 `data/staging/rejected/`，並附上原因。
- GitHub Actions（`.github/workflows/content-update.yml`）會在資料變更時自動執行，每週一也會定期檢查一次。
- 教材 ID 與 90 天課程順序固定不變，更新後學習進度不會遺失。
- 單字讀音以 JMdict（© EDRDG，CC BY-SA 4.0）校驗，振假名以 UniDic 自動標注。
- 級別皆為參考分級。JLPT 官方未公布單字與文法清單。
