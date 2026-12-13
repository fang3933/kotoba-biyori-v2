# ことば日和 美術素材需求清單與生成提示詞

目前網站使用的美術是**程式繪製的暫用向量素材**（`ui/mascot.js` 饅頭、`ui/scenes.js` 五個區域場景、`ui/game.css` 按鈕／面板／導覽）。品質是「統一風格的簡化插畫」，**沒有達到參考圖的手繪 CG 精緻度**——我沒有圖片生成能力。若要提升到參考圖水準，請用下列規格以其他 AI 工具生成後交給我整合（替換程式繪製的版本，介面文字與按鈕仍由 HTML/CSS 實作）。

## 共通規則
- 風格：日系 2D 動漫手遊插畫，手繪質感、柔和自然光、櫻花與季節元素、乾淨線條、暖色系；**不要出現任何文字、LOGO、浮水印**（文字由網頁負責）；**不要金幣、鑽石、體力、禮物等道具**。
- 格式：背景用 WebP（品質 80–85）；角色與圖示用透明背景 PNG（或 WebP alpha）。單張 ≤ 400 KB（背景）／≤ 150 KB（角色）／≤ 30 KB（圖示）。
- 檔名：小寫英數與底線，放 `assets/` 下，如 `assets/scene/n5_sakura_town_far.webp`。
- 角色一致性：每張都要附上同一份「饅頭角色設定」，並以第一張通過的角色圖當參考圖（image reference）。

## 饅頭角色設定（附在每個角色提示詞前）
> A fluffy white Japanese Spitz-style fox-dog mascot named "Mantou", round chibi anime proportions, thick layered white fur with cream-tinted chest and forehead, pink inner ears, big dark glossy eyes with two highlights, small black nose, rosy cheeks, a small green Japanese-style scarf with a tiny gold bell, fluffy curled tail. Clean anime cel-shading, soft rim light, transparent background, no text. (參考：你的真實饅頭照片可作為 reference image。)

## 1. 饅頭立繪（透明 PNG，1024×1024，檔名 `assets/mantou/<state>.png`）
| 檔名 | 狀態 | 提示詞補充 |
|---|---|---|
| welcome | 歡迎 | waving one paw, cheerful open smile, sitting |
| blink | 眨眼／待機 | calm smile, one eye mid-blink (另產 eyes-open 版) |
| wag | 搖尾巴 | happy, tail motion lines, sitting |
| wait | 等待 | relaxed sitting, looking at viewer, small "..." mood |
| think | 思考 | head tilted, one paw near chin, looking up |
| happy | 開心 | closed ^ ^ eyes, big smile |
| cheer | 鼓勵 | both paws raised, encouraging smile |
| celebrate | 答對慶祝 | jumping slightly, sparkles, open mouth |
| jump | 通關跳躍 | mid-air jump, arms up, confetti sparkles |
| sleep | 睡覺／休息 | curled up asleep, gentle "zzz" |

## 2. 區域場景背景（WebP，1170×2700，比例 13:30，直向捲動）
每個區域拆 **4 層**（透明 PNG/WebP），讓我做視差與粒子：`<id>_sky`（天空＋遠山，不透明）、`<id>_far`、`<id>_mid`（建築）、`<id>_near`（前景樹木／燈籠）。路徑留白：畫面中央需有一條蜿蜒的小路（寬約 12%）供關卡節點排列，節點位置見 `NPOS`（`ui/game.js`）。

| id | 區域 | 提示詞 |
|---|---|---|
| n5_sakura_town | N5 櫻花小鎮 | Japanese small town in full cherry blossom, tiled-roof houses, a red torii, Mt. Fuji far away, soft morning light, winding dirt path |
| n4_shotengai | N4 日式商店街 | Japanese shopping street, noren curtains, paper lanterns, wooden shopfronts, warm afternoon glow, a winding path through the street |
| n3_kyoto | N3 京都古都 | Kyoto old capital, pagoda, rows of vermilion torii, bamboo, golden-hour light, winding stone path |
| n2_tokyo | N2 東京城市生活 | Modern Tokyo city life, skyscrapers, Tokyo Tower, train, evening blue hour, cherry trees, a winding sidewalk path |
| n1_culture | N1 日本文化探索 | Japanese culture exploration, Mt. Fuji at dusk, castle, autumn maples, lake with torii, lanterns, winding path |

## 3. 品牌與介面素材
| 素材 | 規格 | 提示詞／說明 |
|---|---|---|
| LOGO「ことば日和」 | 透明 PNG 1600×600 | 書法風平假名＋漢字，櫻花與富士山裝飾，**文字由設計師排版**（AI 常寫錯日文，建議人工製作字形） |
| 按鈕底圖（主要／次要／停用） | 9-slice PNG 256×128 | 立體金邊、珊瑚紅漸層／米色／灰色，無文字 |
| 題目面板、對話框、結果面板 | 9-slice PNG 512×512 | 米黃羊皮紙＋櫻花角飾＋金邊，無文字 |
| 進度條（底、填充） | PNG 600×40 | 木紋底＋綠色填充，櫻花端點 |
| 關卡節點 ×4 狀態 | 透明 PNG 160×160 | 已完成（綠勾）／目前（橘色旗標發光）／未完成（灰石）／待複習（粉紅光環） |
| 底部導覽圖示 ×5（探索、練習、閱讀、複習、我的） | 透明 PNG 192×192，各 2 態 | 日系手遊圓形徽章風，探索＝羅盤／練習＝書與筆／閱讀＝書／複習＝循環箭頭／我的＝貓爪（改狐狸足跡） |
| 通關特效 | 透明 PNG／序列 | 金色星光、彩紙、櫻花花瓣 sprite，各 512×512 |
| 星星（3 星評價） | 透明 PNG 256×256 ×2（亮／暗） | 金色立體星 |

## 4. 整合方式（交給我時）
1. 檔案放進 `assets/`，附一份檔名清單。
2. 我會把 `MASCOT()`、`SCENE()` 改為載入圖片（保留程式繪製版作為載入失敗時的備援），並以 `loading=lazy` 與 WebP 控制載入效率。
3. 整合後重跑 320–430px 手機寬度測試。
