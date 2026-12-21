# 場景故事插圖：繪圖指令與規格

> 這份文件給你（或你的繪圖工具）使用。我（Claude）無法直接生成動漫插圖，所以這裡提供統一的風格設定與每一格的描述。圖放進指定資料夾後，app 會自動顯示；沒有圖的畫面會顯示備用畫面（世界背景＋饅頭）。

## 檔案規格
- 比例 16:10（建議 1280×800），格式 WebP，每張盡量 ≤ 200 KB
- 路徑：`assets/story/<故事ID>/<畫面ID>.webp`，例如 `assets/story/ST-01/p0.webp`
- 畫面裡**不要有文字**（日文／英文都不要），避免與介面文字重複或出現亂碼
- 左下角會疊上角色名牌，構圖時避免把臉放在左下角

## 統一風格（每一張都貼在提示詞最前面）
`soft pastel Japanese anime illustration, gentle watercolor texture, warm natural light, clean line art, cozy slice-of-life mood, 16:10 composition, no text, no letters, no watermark`

建議與現有 app 的「櫻花小鎮」插圖色調一致（粉、奶油、柔綠）。要保持角色一致，請用同一張角色設定圖當參考圖（image reference／角色鎖定）再生成各格。

## 角色設定（先生成一張角色設定圖，再用它當參考）
- **リン（Lin）**：台灣來的女留學生，約 20 歲，肩上短髮、別著小小的綠色髮飾，奶油色針織外套、綠色圍巾（呼應饅頭的綠色領巾），表情豐富，略帶緊張但好奇。
- **さくら（Sakura）**：咖啡店店員，溫柔笑容，咖啡色圍裙，頭髮低盤。
- **たなか（Tanaka）**：便利商店年輕店員，制服加帽子，動作俐落，親切。
- **饅頭（Mantou）**（客串）：白色蓬鬆的小狐狸狗，戴綠色花朵領巾。請用你已有的饅頭圖當參考，不要重新設計。

## 每一格的描述

### ST-01｜はじめてのカフェ（N5）

- **p0**｜劇情：日本に来て、二週間。リンは、駅の近くの小さなカフェに入ってみることにした。
  - 提示詞（接在統一風格後面）：Exterior of a small cozy cafe near a train station on a quiet street in Japan, morning light, wooden door, chalkboard sign without readable text, a young woman (Lin) standing outside looking curious and slightly nervous. Wide establishing shot.

- **p1**（さくら）｜劇情：いらっしゃいませ。お一人ですか。
  - 提示詞（接在統一風格後面）：Inside the cafe, the staff member Sakura greets the customer with a warm smile behind the counter, Lin stands at the counter entrance. Medium shot, soft light, cups and pastries in the background.

- **p2**（さくら）｜劇情：メニューをどうぞ。ご注文は？
  - 提示詞（接在統一風格後面）：Close-up over Lin's shoulder: Sakura offers a menu with a gentle smile, Lin looks at the menu thoughtfully. Counter with coffee machine.

- **p3**（さくら）｜劇情：ホットですか、アイスですか。
  - 提示詞（接在統一風格後面）：Sakura holds two glasses side by side, one hot cup and one iced drink, asking which one; Lin points at the iced drink. Medium shot at the counter.

- **p4**（さくら）｜劇情：こちらでお召し上がりですか、お持ち帰りですか。
  - 提示詞（接在統一風格後面）：Sakura gestures toward a few small tables by the window (eat-in) and a paper take-out bag on the counter (take-out), friendly expression; Lin considering. Warm cafe interior.

- **p5**（さくら）｜劇情：六百円です。
  - 提示詞（接在統一風格後面）：Lin holds a credit card toward a small payment terminal on the counter, Sakura smiling and waiting. Medium shot.

- **p6**（さくら）｜劇情：はい、だいじょうぶです。ごゆっくりどうぞ。
  - 提示詞（接在統一風格後面）：Sakura bows slightly and hands over a drink on a tray, Lin takes it with a grateful smile. Warm light.

- **p7**｜劇情：リンは、はじめて一人でカフェの注文ができた。「ここで、また来よう。」
  - 提示詞（接在統一風格後面）：Lin sitting at a window seat with an iced coffee, smiling happily, afternoon light through the window, tiny sakura petals outside. Calm, satisfied mood.

### ST-02｜夜のコンビニ（N5）

- **p0**｜劇情：夜、勉強のあとで、リンはおなかがすいた。近くのコンビニに行ってみよう。
  - 提示詞（接在統一風格後面）：Night street in Japan, Lin walking toward a brightly lit convenience store, studying bag on her shoulder, hungry expression. Wide establishing shot, blue night with warm store glow.

- **p1**（たなか）｜劇情：いらっしゃいませ。
  - 提示詞（接在統一風格後面）：Inside a Japanese convenience store at night, Lin asks the young clerk Tanaka something while pointing toward the shelves; Tanaka behind the register, friendly. Medium shot.

- **p2**（たなか）｜劇情：温めますか。
  - 提示詞（接在統一風格後面）：Tanaka holds up a rice ball and gestures toward the microwave behind the counter, asking if she wants it heated. Lin nods. Medium shot.

- **p3**（たなか）｜劇情：袋は、いりますか。
  - 提示詞（接在統一風格後面）：Tanaka holds up a small plastic bag while asking, Lin gently shakes her head and raises a hand politely (no thanks). Close medium shot.

- **p4**（たなか）｜劇情：合計、三百二十円です。
  - 提示詞（接在統一風格後面）：The register display area (no readable numbers) with Lin handing cash to Tanaka. Close shot of hands and money tray.

- **p5**（たなか）｜劇情：レシートです。ありがとうございました。
  - 提示詞（接在統一風格後面）：Tanaka bows and hands over the receipt and a warm rice ball in his hands, Lin accepts it with a smile.

- **p6**｜劇情：あたたかいおにぎりを持って、リンは帰り道を歩いた。今日の日本語は、ちょっと上手にできた。
  - 提示詞（接在統一風格後面）：Lin walking home on a quiet night street, holding a warm rice ball in a paper wrapper, a small smile, stars above, a tiny white fluffy fox-like dog mascot (Mantou, green flower bandana) trotting beside her. Peaceful ending shot.

## 後來新增的畫面（第 1 話結尾懸念、第 2 話後半）

### ST-01｜はじめてのカフェ（續）

- **p8**（リン）｜劇情：あれ…？これ、誰の財布だろう。（結尾懸念：椅子の下に財布）
  - 提示詞（接在統一風格後面）：Cafe interior in late afternoon, Lin crouching slightly beside her window seat and picking up a small wallet from under the chair, puzzled and curious expression, a half-finished iced coffee on the table. Slight low-angle close-up on the wallet in her hand, sense of mystery, warm light.

- **p9**｜劇情：財布の中には、あの夜のコンビニのポイントカードが一枚。（旁白，揭曉線索）
  - 提示詞（接在統一風格後面）：Extreme close-up of an open simple wallet held in two hands, a convenience-store style point card (no readable text, just a generic green-and-white striped card) peeking out of a card slot. Shallow depth of field, slightly dramatic lighting, a hint of suspense.

### ST-02｜夜のコンビニ（續）

- **p7**（リン）｜劇情：あの、これ、カフェで拾ったんですが…。
  - 提示詞（接在統一風格後面）：Convenience store counter at night, Lin holding out a wallet with both hands toward Tanaka, who looks surprised and recognizes it. Medium two-shot, bright store lighting.

- **p8**（たなか，接旁白）｜劇情：あ、これ…店長の財布です！たなかは、あわてて奥へ走っていった。しばらくして、ドアが開いた——。（結尾懸念）
  - 提示詞（接在統一風格後面）：Tanaka hurrying toward the back-room door behind the counter, wallet in hand, Lin left standing at the counter looking toward the door as it begins to open, a silhouette of a figure barely visible in the doorway, suspenseful but gentle mood, night store lighting. Do not show the figure's face.

## 給修圖軟體的小提醒
- 角色一致最重要：先做「リン／さくら／たなか」的角色設定圖，再用參考圖生成每一格。
- 第 2 話 p8 的人物剪影先不要露臉，第 3 話才揭曉（第 3 話尚未寫，揭曉的人物之後再補設定）。
- 目前網站內的插圖是我用程式畫的簡化版，檔名相同的 WebP 蓋過去即可，不用改程式。

## 第 3 話｜ひみつの店長（N5，2027-01-04 開放）
新角色：**山田さん**（男性，約 50 歲，リン的大家さん，也是便利商店店長）。外型要與第 2 話 p8 門口的匿名剪影一致：高個子、肩膀寬、短髮、深色上衣；溫和、略帶疲憊的笑容。在便利商店時外面加綠白條紋圍裙（與たなか制服同色系）。請先做一張山田さん的角色設定圖，再生成各格。

- **p0**｜旁白：ドアから出てきたのは、リンの大家さん、山田さんだった。
  - 提示詞（接在統一風格後面）：Back-room door of a Japanese convenience store at night opening, a tall middle-aged man (Yamada, short dark hair, kind tired smile, green-and-white striped apron over a dark cardigan) stepping out into the light, Lin in the foreground seen from behind looking surprised, Tanaka standing aside. The earlier anonymous silhouette now revealed. Warm store lighting.
- **p1**（山田さん）｜あら、リンさん！その財布、どこにありましたか。
  - 提示詞：Yamada at the counter, surprised and delighted, pointing gently at the wallet in Lin's hands; Lin looks slightly embarrassed but smiling. Medium two-shot, convenience store interior.
- **p2**（山田さん）｜拾ってくれて、ありがとう。
  - 提示詞：Yamada bowing his head slightly in thanks with a warm smile, hand on chest; Lin waves her hands modestly. Medium shot.
- **p3**（山田さん）｜昨日、カフェでコーヒーを飲みました。そのとき、財布を忘れたんです。
  - 提示詞：Yamada scratching the back of his head with a sheepish smile, looking embarrassed; a small inset-style background hint of the cafe from episode 1 (soft warm blur, no text). Medium shot.
- **p4**（山田さん）｜お礼に、おにぎりをどうぞ。
  - 提示詞：Yamada holding out a rice ball toward Lin with both hands; Lin raising one palm in a polite "no thank you" gesture, smiling. Close medium shot at the counter.
- **p5**（山田さん）｜じゃあ、あたたかいお茶はどうですか。
  - 提示詞：Yamada pouring hot tea from a small thermos into a paper cup behind the counter, steam rising; Lin smiling and nodding, accepting. Cozy mood.
- **p6**（リン）｜山田さんは、このコンビニの店長ですか。
  - 提示詞：Lin holding the paper cup of tea, tilting her head with curious eyes toward Yamada; Tanaka in the background pretending to arrange shelves. Medium shot.
- **p7**（山田さん）｜はい。このコンビニは、わたしの家族の店です。アパートも、わたしの家です。
  - 提示詞：Yamada explaining proudly with an open hand, a small framed family photo on the shelf behind the counter (no readable text); Lin listening with surprise. Medium shot, soft light.
- **p8**（山田さん）｜リンさん、このコンビニで、アルバイトをしませんか。
  - 提示詞：Yamada leaning slightly forward over the counter, offering a friendly invitation; a plain job-notice paper taped nearby with no readable text. Lin's eyes widening in surprise. Dramatic but gentle framing.
- **p9**｜旁白：リンは、すぐに答えられなかった。レジの向こうで、たなかが小さく笑っている——。
  - 提示詞：Lin in the foreground looking down in thought, hands wrapped around the tea cup; in the soft-focus background Tanaka at the register smiling quietly. Slightly melancholy-hopeful, end-of-episode cliffhanger.
