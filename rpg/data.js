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
