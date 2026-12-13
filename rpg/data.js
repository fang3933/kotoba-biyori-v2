/* 獨立資料庫：素材、裝備、技能、敵人、關卡、任務 */
const MATS={
 crystal:{n:"言葉の結晶",rar:"N",use:"在冒險者小屋換成經驗值（1 個＝25 XP）",src:"擊敗任何敵人（機率掉落）"},
 leaf:{n:"記憶の葉",rar:"N",use:"在鍛造工坊製作回復藥（3 片＝1 瓶）",src:"史萊姆、蘑菇兵掉落"},
 stone:{n:"文法の石",rar:"R",use:"強化技能（提高技能效果）",src:"幽靈、石像掉落；3 星通關"},
 shard:{n:"星の欠片",rar:"R",use:"裝備強化、製作護符",src:"3 星通關、隱藏寶箱、石像"},
 book:{n:"古代の書",rar:"SR",use:"製作稀有裝備、解鎖稱號",src:"Boss、隱藏寶箱"},
 cloth:{n:"魔法の布",rar:"N",use:"製作帽子、衣服、披風",src:"蝙蝠、蘑菇兵掉落；商店購買"},
 ore:{n:"銀の鉱石",rar:"R",use:"製作武器與鞋子",src:"石像、幽靈掉落"},
 gold:{n:"金幣",rar:"N",use:"商店交易、製作與強化的費用",src:"每場戰鬥、任務"}};
const SLOTS={weapon:"武器",hat:"帽子",body:"上衣",cape:"披風",shoes:"鞋子",acc:"飾品",bag:"背包"};
const GEAR={
 w_sword:{n:"初心者之劍",slot:"weapon",kind:"sword",col:"#cfd6e0",atk:3},
 w_staff:{n:"初心者之杖",slot:"weapon",kind:"staff",col:"#9ad4ff",atk:3},
 w_book:{n:"記憶魔法書",slot:"weapon",kind:"book",col:"#c9a2ff",atk:3},
 w_silver:{n:"銀の剣",slot:"weapon",kind:"silver",col:"#e8f0ff",atk:8,rec:{ore:4,gold:80}},
 w_star:{n:"星辰法杖",slot:"weapon",kind:"staff",col:"#ffe08a",atk:12,rec:{shard:5,book:1,gold:150}},
 h_hat:{n:"旅人の帽子",slot:"hat",col:"#4a8a5a",def:2,rec:{cloth:2,gold:30}},
 b_tunic:{n:"旅人の上衣",slot:"body",col:"#3f9a8a",hp:12,rec:{cloth:3,gold:40}},
 c_forest:{n:"森林旅人披風",slot:"cape",col:"#4f9a58",def:3,hp:8,rec:{cloth:4,leaf:2,gold:60}},
 s_boots:{n:"旅人の靴",slot:"shoes",col:"#8a5a33",def:1,hp:6,rec:{ore:2,cloth:1,gold:30}},
 w_moon:{n:"月影の杖",slot:"weapon",kind:"staff",col:"#cbb8ff",atk:26,rec:{ore:8,shard:6,book:1,gold:400}},
 c_moon:{n:"月影のマント",slot:"cape",col:"#4a3a8a",def:9,hp:25,rec:{cloth:8,shard:3,gold:300}},
 w_dragon:{n:"竜牙の剣",slot:"weapon",kind:"sword",col:"#ff9a6a",atk:36,rec:{ore:10,shard:8,book:2,gold:700}},
 c_star:{n:"星空のマント",slot:"cape",col:"#2a3a8a",def:12,hp:35,rec:{cloth:10,shard:5,gold:500}},
 a_dragon:{n:"竜の護符",slot:"acc",col:"#ff7a4a",atk:5,def:5,hp:20,rec:{shard:4,book:1,gold:400}},
 w_wave:{n:"波紋の剣",slot:"weapon",kind:"silver",col:"#8ad0ff",atk:18,rec:{ore:6,shard:4,gold:250}},
 h_cap:{n:"船乗りの帽子",slot:"hat",col:"#3a5a9a",def:4,hp:6,rec:{cloth:4,gold:100}},
 c_sea:{n:"港町の外套",slot:"cape",col:"#2f6a9a",def:6,hp:15,rec:{cloth:6,shard:2,gold:150}},
 b_pack:{n:"小背包",slot:"bag",col:"#a8783a",hp:10,def:1,rec:{cloth:3,gold:30}},
 h_magic:{n:"魔法の帽子",slot:"hat",col:"#6a4aa8",atk:4,def:1,rec:{cloth:5,shard:2,gold:120}},
 b_knight:{n:"騎士の鎧",slot:"body",kind:"knight",col:"#c9d2de",def:7,hp:22,rec:{ore:6,shard:3,gold:200}},
 a_collar:{n:"魔法項圈",slot:"acc",col:"#8a5ad8",atk:3,hp:10,rec:{shard:2,stone:2,gold:90}},
 a_moon:{n:"月光護符",slot:"acc",col:"#b9d8ff",hp:20,def:1,rec:{shard:3,book:1,gold:100}}};
const SKILLS={
 sword:{n:"言葉の剣",cost:4,lv:1,d:"立即造成 3 倍攻擊傷害（技能 Lv 越高越強）"},
 guess:{n:"旅人の直感",cost:2,lv:2,d:"移除目前題目的一個錯誤選項"},
 heal:{n:"記憶の光",cost:5,lv:3,d:"恢復 HP（最大 HP 的 35%，技能 Lv 越高越多）"},
 shield:{n:"知識の盾",cost:3,lv:4,d:"下一次受到的傷害減少 60%（技能 Lv 越高越多，最多 80%）"},
 time:{n:"時の魔法",cost:2,lv:5,d:"答題計時開啟時，這一題增加 8 秒（需在設定開啟計時）"},
 grammar:{n:"文法の導き",cost:2,lv:6,d:"顯示接續／讀音提示，並排除一個錯誤選項"}};
const ENEMIES={
 slime:{n:"緑スライム",hp:28,atk:7,col:"#6bd08a",drops:{leaf:.5,crystal:.4,cloth:0}},
 bat:{n:"森コウモリ",hp:30,atk:8,col:"#7a66b8",drops:{cloth:.45,crystal:.4}},
 mush:{n:"きのこ兵",hp:38,atk:9,col:"#d85a4a",drops:{leaf:.5,cloth:.35,crystal:.4}},
 ghost:{n:"迷い火",hp:40,atk:10,col:"#cfe6ff",drops:{stone:.3,ore:.3,crystal:.45}},
 golem:{n:"石のゴーレム",hp:62,atk:13,col:"#8a8f98",drops:{ore:.55,shard:.3,stone:.35,crystal:.5}},
 goblin:{n:"ゴブリン",hp:36,atk:9,col:"#7fbf5a",drops:{cloth:.4,crystal:.45,ore:.15}},
 skel:{art:"skeleton",n:"骸骨兵",hp:44,atk:11,col:"#9ad4ff",drops:{ore:.4,stone:.25,crystal:.45}},
 mimic:{n:"宝箱モンスター",hp:64,atk:12,col:"#d8402a",drops:{shard:.5,stone:.3,cloth:.4,crystal:.6}},
 gking:{n:"ゴブリン王",hp:95,atk:15,col:"#6aa84a",drops:{}},
 dragon:{n:"ドラゴン",hp:150,atk:19,col:"#6ab0e8",drops:{}},
 lampy:{art:"ghost",n:"月影のランプ霊",hp:48,atk:12,col:"#cbb8ff",drops:{stone:.35,crystal:.45,cloth:.25}},
 tome:{art:"mimic",n:"暴れる魔導書",hp:70,atk:14,col:"#8a5ad8",drops:{book:.12,shard:.45,stone:.3,crystal:.6}},
 knight:{art:"skeleton",n:"亡霊の騎士",hp:62,atk:15,col:"#c9a2ff",drops:{ore:.45,shard:.3,crystal:.5}},
 garg:{art:"golem",n:"ガーゴイル",hp:78,atk:14,col:"#7a7f9a",drops:{ore:.5,stone:.3,shard:.3,crystal:.5}},
 bat2:{art:"bat",n:"月夜のコウモリ",hp:46,atk:12,col:"#5a4a9a",drops:{cloth:.5,crystal:.4}},
 sage:{art:"witch",n:"月影の賢者",hp:100,atk:17,col:"#5a3a9a",drops:{}},
 yeti:{art:"golem",n:"雪の巨人",hp:85,atk:15,col:"#e6f0fa",drops:{ore:.5,stone:.3,shard:.3,crystal:.5}},
 fbat:{art:"bat",n:"吹雪コウモリ",hp:55,atk:14,col:"#bfe0ff",drops:{cloth:.5,crystal:.4}},
 sknight:{art:"skeleton",n:"天空の騎士",hp:72,atk:17,col:"#ffe27a",drops:{ore:.45,shard:.35,crystal:.5}},
 stard:{art:"ghost",n:"星屑の精",hp:58,atk:14,col:"#fff2a8",drops:{stone:.4,shard:.3,crystal:.45}},
 rmimic:{art:"mimic",n:"古代の宝箱竜",hp:80,atk:16,col:"#3a8ad8",drops:{book:.15,shard:.5,stone:.35,crystal:.6}},
 sslime:{art:"slime",n:"海スライム",hp:30,atk:7,col:"#5ab0e0",drops:{leaf:.5,crystal:.4,cloth:.2}},
 gull:{art:"bat",n:"港のカモメ",hp:32,atk:8,col:"#9ad0f0",drops:{cloth:.45,crystal:.4}},
 crab:{art:"golem",n:"岩ガニ",hp:60,atk:12,col:"#e07a5a",drops:{ore:.5,shard:.3,stone:.3,crystal:.5}},
 lamp:{art:"ghost",n:"幽霊船の灯",hp:42,atk:10,col:"#8ad8d0",drops:{stone:.3,ore:.3,crystal:.45}},
 captain:{art:"witch",n:"嵐の船長",hp:90,atk:14,col:"#3a5a9a",drops:{}},
 witch:{n:"忘れ霧の魔女",hp:90,atk:14,col:"#8a5ad8",drops:{}}};
/* 四季の森：10 關。type = 題型池 */
const STAGES=[
 {lv:"N4",id:1,n:"はじまりの森口",th:"spring",w:["slime","slime"],q:["mean","read"],x:400,y:1380,lore:"森の入口。ことばの光が、ほんのりと道を照らしている。"},
 {lv:"N4",id:2,n:"さくら並木",th:"spring",w:["slime","bat"],q:["read","mean"],x:250,y:1290,chest:true,lore:"桜の花びらが舞う並木道。読み方を思い出せ。"},
 {lv:"N4",id:3,n:"小さな橋",th:"spring",w:["bat","goblin"],q:["fill","read"],x:520,y:1200,lore:"橋を渡るには、正しい助詞が必要だ。"},
 {lv:"N4",id:4,n:"きのこの村",th:"summer",w:["mush","slime","bat"],q:["conn","mean"],x:300,y:1090,npc:"村人のミホ",lore:"きのこ兵が村を荒らしている。"},
 {lv:"N4",id:5,n:"夏の湖畔",th:"summer",w:["ghost","mush"],q:["mean","fill","conn"],x:560,y:990,chest:true,lore:"湖のほとりに、迷い火が揺れている。"},
 {lv:"N4",id:6,n:"風の洞窟",th:"summer",w:["bat","ghost","goblin"],q:["gmean","fill","read"],x:330,y:880,lore:"洞窟の奥から、不思議な風が吹いてくる。"},
 {lv:"N4",id:7,n:"紅葉の丘",th:"autumn",w:["golem","ghost"],q:["conn","gmean","mean"],x:560,y:770,npc:"商人のタロウ",lore:"丘の上の古い石像が動き出した。"},
 {lv:"N4",id:8,n:"古代遺跡",th:"autumn",w:["goblin","ghost","golem"],q:["fill","conn","read","mean"],x:300,y:660,chest:true,lore:"遺跡の壁に、古い文字が刻まれている。"},
 {lv:"N4",id:9,n:"ゴブリン野営地",th:"autumn",w:["goblin","goblin","gking"],q:["fill","conn","gmean","read","mean"],x:520,y:550,lore:"森の奥にゴブリンの野営地がある。王が見張っている。"},
 {lv:"N4",id:10,n:"忘れ霧の城",th:"winter",w:["witch","witch","witch"],q:["fill","conn","gmean","read","mean"],x:400,y:380,boss:true,lore:"言葉を忘れさせる魔女が、城で待っている。"}];
const QUESTS=[
 {id:"q1",n:"初陣",d:"完成 1 場戰鬥",chk:s=>s.st.battles>=1,r:{potion:2}},
 {id:"q2",n:"單字修行",d:"累計答對 30 題",chk:s=>s.st.correct>=30,r:{cloth:2}},
 {id:"q3",n:"連擊の達人",d:"達成 5 連擊",chk:s=>s.st.maxCombo>=5,r:{stone:1}},
 {id:"q4",n:"森の探索者",d:"通過「夏の湖畔」（第 5 關）",chk:s=>(s.cleared[5]||0)>0,r:{shard:2},title:"森の探索者"},
 {id:"q5",n:"錯題克服",d:"在錯題複習中答對 5 題",chk:s=>s.st.wrongCleared>=5,r:{leaf:3}},
 {id:"q6",n:"鍛冶見習い",d:"製作 1 件裝備",chk:s=>s.st.crafted>=1,r:{gold:120}},
 {id:"q7",n:"森の魔女討伐",d:"擊敗 Boss「忘れ霧の魔女」",chk:s=>(s.cleared[10]||0)>0,r:{book:1,gold:200},title:"森の守護者"},
 {id:"q8",n:"連擊王",d:"達成 10 連擊",chk:s=>s.st.maxCombo>=10,r:{shard:1},title:"連擊王"}];

const N3S=[
 {lv:"N3",id:101,n:"港の入口",th:"summer",w:["sslime","sslime"],q:["mean","read"],x:400,y:1380,lore:"潮の香りがする港町の入口。ことばの風が吹いている。"},
 {lv:"N3",id:102,n:"市場通り",th:"summer",w:["sslime","gull"],q:["read","mean"],x:250,y:1290,lore:"魚と野菜が並ぶ市場。読み方を思い出せ。"},
 {lv:"N3",id:103,n:"灯台の道",th:"summer",w:["gull","crab"],q:["fill","read"],x:520,y:1200,chest:true,lore:"白い灯台へ続く坂道。正しい文法が道を照らす。"},
 {lv:"N3",id:104,n:"漁師の家",th:"summer",w:["crab","sslime","gull"],q:["conn","mean"],x:300,y:1090,npc:"漁師のケンジ",lore:"網が破られて困っている漁師がいる。"},
 {lv:"N3",id:105,n:"桟橋",th:"autumn",w:["lamp","crab"],q:["mean","fill","conn"],x:560,y:990,lore:"夕暮れの桟橋に、青い火が揺れている。"},
 {lv:"N3",id:106,n:"海辺の洞窟",th:"autumn",w:["gull","lamp","crab"],q:["gmean","fill","read"],x:330,y:880,chest:true,lore:"波の音が響く洞窟。奥に何かが光っている。"},
 {lv:"N3",id:107,n:"風車の丘",th:"autumn",w:["crab","lamp"],q:["conn","gmean","mean"],x:560,y:770,npc:"旅芸人のハナ",lore:"丘の風車が止まってしまった。"},
 {lv:"N3",id:108,n:"難破船",th:"autumn",w:["skel","mimic","skel"],q:["fill","conn","read","mean"],x:300,y:660,chest:true,lore:"浜に打ち上げられた古い船。中には宝が眠る。"},
 {lv:"N3",id:109,n:"嵐の岬",th:"winter",w:["crab","lamp","crab"],q:["fill","conn","gmean","read","mean"],x:520,y:550,lore:"雷が鳴り、波が高くなる。船長の気配が近い。"},
 {lv:"N3",id:110,n:"嵐の船長",th:"winter",w:["captain","captain","captain"],q:["fill","conn","gmean","read","mean"],x:400,y:380,boss:true,lore:"嵐を呼ぶ幽霊船の船長が、岬の先で待っている。"}];
STAGES.push(...N3S);
QUESTS.push(
 {id:"q9",n:"港町の旅人",d:"通過風の港町第 5 關（桟橋）",chk:s=>(s.cleared[105]||0)>0,r:{shard:2,gold:150},title:"港町の旅人"},
 {id:"q10",n:"嵐を越えて",d:"擊敗 Boss「嵐の船長」",chk:s=>(s.cleared[110]||0)>0,r:{book:1,gold:300},title:"嵐の航海士"},
 {id:"q11",n:"波紋の剣士",d:"製作「波紋の剣」",chk:s=>!!(s.gear.owned.w_wave!==undefined),r:{stone:2}});

const PETS={
 slime:{n:"小史萊姆",art:"slime",col:"#7fd8a0",unlock:"通關四季の森第 2 關",chk:s=>(s.cleared[2]||0)>0,eff:"答對時恢復 2 HP"},
 cat:{n:"小黑貓",art:"cat",col:"#3a3446",unlock:"通關四季の森第 5 關",chk:s=>(s.cleared[5]||0)>0,eff:"每答對 4 題，技能能量 +1"},
 fox:{n:"小狐狸",art:"fox",col:"#e9a84f",unlock:"累計答對 100 題",chk:s=>s.st.correct>=100,eff:"通關經驗值 +8%"},
 goblin:{n:"小哥布林",art:"goblin",col:"#7fbf5a",unlock:"通關ゴブリン野営地（第 9 關）",chk:s=>(s.cleared[9]||0)>0,eff:"通關金幣 +10%"},
 dragon:{n:"小飛龍",art:"dragon",col:"#6ab0e8",unlock:"打倒嵐の船長（N3 Boss）",chk:s=>(s.cleared[110]||0)>0,eff:"攻擊力 +3"}};

const N2S=[
 {lv:"N2",id:201,n:"月門の広場",th:"winter",w:["bat2","lampy"],q:["mean","read"],x:400,y:1380,lore:"月の光に照らされた都の入口。石畳が淡く光る。"},
 {lv:"N2",id:202,n:"魔法市場",th:"winter",w:["lampy","bat2","lampy"],q:["read","mean"],x:560,y:1290,lore:"不思議な品が並ぶ夜市。言葉の使い方が値段を決める。"},
 {lv:"N2",id:203,n:"星見の塔",th:"winter",w:["garg","lampy"],q:["fill","read"],x:260,y:1200,chest:true,lore:"星を観測する塔。らせん階段の先に何かある。"},
 {lv:"N2",id:204,n:"古書店",th:"autumn",w:["tome","lampy","bat2"],q:["conn","mean"],x:540,y:1100,npc:"司書のミナ",lore:"埃っぽい古書店。司書が困った顔をしている。"},
 {lv:"N2",id:205,n:"魔導図書館",th:"autumn",w:["tome","garg"],q:["mean","fill","conn"],x:300,y:990,lore:"天井まで本が積まれた大図書館。本が勝手に動いている。"},
 {lv:"N2",id:206,n:"月光の庭園",th:"autumn",w:["bat2","knight","lampy"],q:["gmean","fill","read"],x:540,y:880,chest:true,lore:"白い花が咲く静かな庭。奥で何かが光っている。"},
 {lv:"N2",id:207,n:"時計塔",th:"winter",w:["garg","knight"],q:["conn","gmean","mean"],x:280,y:770,npc:"時計職人のロイ",lore:"都の大時計が止まっている。職人が助けを求めている。"},
 {lv:"N2",id:208,n:"地下書庫",th:"winter",w:["tome","knight","tome"],q:["fill","conn","read","mean"],x:520,y:660,chest:true,lore:"禁じられた本が眠る地下。読み間違えると本が襲ってくる。"},
 {lv:"N2",id:209,n:"城の大階段",th:"winter",w:["knight","garg","knight"],q:["fill","conn","gmean","read","mean"],x:320,y:540,lore:"月影城へ続く長い階段。亡霊の騎士が見張っている。"},
 {lv:"N2",id:210,n:"月影の賢者",th:"winter",w:["sage","sage","sage"],q:["fill","conn","gmean","read","mean"],x:400,y:380,boss:true,lore:"月影城の主、都を守る賢者が試練を与える。"}];
STAGES.push(...N2S);
const REG={N4:{n:"四季の森",base:1,mul:1,short:"魔女",title:"森の守護者",bossGold:150,win:"忘れ霧の魔女を討伐！"},N3:{n:"風の港町",base:1.7,mul:1.6,short:"船長",title:"嵐の航海士",bossGold:300,win:"嵐の船長を討伐！"},N2:{n:"月影の都",base:2.6,mul:2.4,short:"賢者",title:"月影の導き手",bossGold:500,win:"月影の賢者を討伐！"}};
QUESTS.push(
 {id:"q12",n:"月影の都の旅人",d:"通過月影の都第 5 關（魔導図書館）",chk:s=>(s.cleared[205]||0)>0,r:{shard:3,gold:250},title:"月影の旅人"},
 {id:"q13",n:"月光の試練",d:"擊敗 Boss「月影の賢者」",chk:s=>(s.cleared[210]||0)>0,r:{book:2,gold:500},title:"月影の導き手"},
 {id:"q14",n:"月影の杖",d:"製作「月影の杖」",chk:s=>!!(s.gear.owned.w_moon!==undefined),r:{stone:3}});

const N1S=[
 {lv:"N1",id:301,n:"雪原の入口",th:"winter",w:["fbat","stard"],q:["mean","read"],x:400,y:1380,lore:"白い雪原の果て。吹く風が、難しいことばを運んでくる。"},
 {lv:"N1",id:302,n:"凍てつく峠",th:"winter",w:["fbat","yeti"],q:["read","mean"],x:260,y:1290,lore:"凍った峠道。足元の氷に、古い文字が刻まれている。"},
 {lv:"N1",id:303,n:"氷の洞窟",th:"winter",w:["yeti","stard","fbat"],q:["fill","read"],x:540,y:1200,chest:true,lore:"青く光る洞窟。氷の奥に宝箱が見える。"},
 {lv:"N1",id:304,n:"山小屋",th:"winter",w:["stard","yeti"],q:["conn","mean"],x:300,y:1090,npc:"登山家のユキ",lore:"吹雪で動けない登山家が、小屋で助けを待っている。"},
 {lv:"N1",id:305,n:"雪山の頂",th:"winter",w:["yeti","sknight","fbat"],q:["mean","fill","conn"],x:540,y:980,lore:"雲の上にそびえる頂。空の道がここから始まる。"},
 {lv:"N1",id:306,n:"天空の橋",th:"spring",w:["sknight","stard","sknight"],q:["gmean","fill","read"],x:280,y:870,chest:true,lore:"雲の上にかかる光の橋。落ちないように、正しく答えよう。"},
 {lv:"N1",id:307,n:"空の神殿",th:"spring",w:["sknight","rmimic"],q:["conn","gmean","mean"],x:520,y:760,npc:"星読みのソラ",lore:"星を読む神官が、古い言葉の意味を尋ねている。"},
 {lv:"N1",id:308,n:"浮遊庭園",th:"spring",w:["rmimic","stard","rmimic"],q:["fill","conn","read","mean"],x:300,y:650,chest:true,lore:"空に浮かぶ庭園。宝を守る竜の宝箱が潜んでいる。"},
 {lv:"N1",id:309,n:"竜の遺跡",th:"winter",w:["sknight","yeti","rmimic"],q:["fill","conn","gmean","read","mean"],x:520,y:540,lore:"巨大な竜の骨が眠る遺跡。空気が震えている。"},
 {lv:"N1",id:310,n:"ドラゴン",th:"winter",w:["dragon","dragon","dragon"],q:["fill","conn","gmean","read","mean"],x:400,y:380,boss:true,lore:"星の果てに棲む古の竜。ことばの力を試される最後の戦い。"}];
STAGES.push(...N1S);
REG.N1={n:"星の果て",base:3.6,mul:3.5,short:"竜",title:"星を超えし者",bossGold:800,win:"ドラゴンを討伐！ 星の果てに到達した！"};
QUESTS.push(
 {id:"q15",n:"雪山を越えて",d:"通過星の果て第 5 關（雪山の頂）",chk:s=>(s.cleared[305]||0)>0,r:{shard:4,gold:350},title:"雪山の旅人"},
 {id:"q16",n:"星の果ての主",d:"擊敗 Boss「ドラゴン」",chk:s=>(s.cleared[310]||0)>0,r:{book:3,gold:800},title:"星を超えし者"},
 {id:"q17",n:"竜牙の剣",d:"製作「竜牙の剣」",chk:s=>!!(s.gear.owned.w_dragon!==undefined),r:{stone:4}});
