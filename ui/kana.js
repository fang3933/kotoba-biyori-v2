/* 50音（ひらがな／カタカナ）：從 0 開始的入門區。內容皆為原創整理。 */
(()=>{
const K2=h=>String.fromCharCode(h.charCodeAt(0)+0x60);
/* 平假名表：[假名,羅馬字]；null 為空格 */
const R=(s,r)=>{const a=[...s],b=r.split(" ");return a.map((c,i)=>c==="　"?null:[c,b[i]])};
const SEI=[R("あいうえお","a i u e o"),R("かきくけこ","ka ki ku ke ko"),R("さしすせそ","sa shi su se so"),R("たちつてと","ta chi tsu te to"),R("なにぬねの","na ni nu ne no"),R("はひふへほ","ha hi fu he ho"),R("まみむめも","ma mi mu me mo"),R("や　ゆ　よ","ya x yu x yo"),R("らりるれろ","ra ri ru re ro"),R("わ　ん　を","wa x n x wo")];
const DAK=[R("がぎぐげご","ga gi gu ge go"),R("ざじずぜぞ","za ji zu ze zo"),R("だぢづでど","da ji zu de do"),R("ばびぶべぼ","ba bi bu be bo"),R("ぱぴぷぺぽ","pa pi pu pe po")];
const Y=(a,r)=>a.split(" ").map((c,i)=>[c,r.split(" ")[i]]);
const YOUON=[Y("きゃ きゅ きょ","kya kyu kyo"),Y("しゃ しゅ しょ","sha shu sho"),Y("ちゃ ちゅ ちょ","cha chu cho"),Y("にゃ にゅ にょ","nya nyu nyo"),Y("ひゃ ひゅ ひょ","hya hyu hyo"),Y("みゃ みゅ みょ","mya myu myo"),Y("りゃ りゅ りょ","rya ryu ryo"),Y("ぎゃ ぎゅ ぎょ","gya gyu gyo"),Y("じゃ じゅ じょ","ja ju jo"),Y("びゃ びゅ びょ","bya byu byo"),Y("ぴゃ ぴゅ ぴょ","pya pyu pyo")];
/* 範例字：[單字讀音,中文] */
const HW={あ:"あめ|雨",い:"いぬ|狗",う:"うみ|海",え:"えき|車站",お:"おかね|錢",か:"かさ|傘",き:"き|樹",く:"くつ|鞋子",け:"けしき|景色",こ:"こえ|聲音",さ:"さかな|魚",し:"しお|鹽",す:"すし|壽司",せ:"せみ|蟬",そ:"そら|天空",た:"たまご|蛋",ち:"ちず|地圖",つ:"つくえ|桌子",て:"てがみ|信",と:"とけい|時鐘",な:"なつ|夏天",に:"にく|肉",ぬ:"ぬの|布",ね:"ねこ|貓",の:"のり|海苔",は:"はな|花",ひ:"ひこうき|飛機",ふ:"ふね|船",へ:"へや|房間",ほ:"ほし|星星",ま:"まど|窗戶",み:"みず|水",む:"むし|蟲",め:"めがね|眼鏡",も:"もも|桃子",や:"やま|山",ゆ:"ゆき|雪",よ:"よる|夜晚",ら:"らいねん|明年",り:"りんご|蘋果",る:"るす|不在家",れ:"れきし|歷史",ろ:"ろうそく|蠟燭",わ:"わたし|我",ん:"ほん|書",を:"（助詞）ほんを よむ|讀書（を 只當助詞用）",
が:"がっこう|學校",ぎ:"ぎんこう|銀行",ぐ:"ぐあい|狀況",げ:"げんき|有精神",ご:"ごはん|飯",ざ:"ざっし|雜誌",じ:"じかん|時間",ず:"ちず|地圖",ぜ:"ぜんぶ|全部",ぞ:"ぞう|大象",だ:"だいがく|大學",ぢ:"はなぢ|鼻血（很少用）",づ:"こづつみ|小包（很少用）",で:"でんわ|電話",ど:"どうぶつ|動物",ば:"ばん|晚上",び:"びょういん|醫院",ぶ:"ぶた|豬",べ:"べんとう|便當",ぼ:"ぼうし|帽子",ぱ:"いっぱい|很多",ぴ:"えんぴつ|鉛筆",ぷ:"ぷりん|布丁",ぺ:"ぺらぺら|流利",ぽ:"さんぽ|散步",
きゃ:"きゃく|客人",きゅ:"きゅうり|小黃瓜",きょ:"きょう|今天",しゃ:"しゃしん|照片",しゅ:"しゅみ|興趣",しょ:"しょくじ|用餐",ちゃ:"おちゃ|茶",ちゅ:"ちゅうい|注意",ちょ:"ちょきん|存款",にゃ:"にゃんこ|貓咪（口語）",にゅ:"にゅうがく|入學",ひゃ:"ひゃく|一百",ひょ:"ひょう|表格",みょ:"みょうじ|姓氏",りゅ:"りゅうがく|留學",りょ:"りょこう|旅行",ぎゃ:"ぎゃく|相反",ぎゅ:"ぎゅうにゅう|牛奶",ぎょ:"ぎょうざ|煎餃",じゃ:"じゃがいも|馬鈴薯",じゅ:"じゅう|十",じょ:"じょうず|拿手",びょ:"びょういん|醫院",びゃ:"さんびゃく|三百",ぴゃ:"ろっぴゃく|六百"};
const KW={ア:"アイス|冰淇淋",イ:"インク|墨水",ウ:"ウール|羊毛",エ:"エアコン|冷氣",オ:"オレンジ|柳橙",カ:"カメラ|相機",キ:"キウイ|奇異果",ク:"クラス|班級",ケ:"ケーキ|蛋糕",コ:"コーヒー|咖啡",サ:"サラダ|沙拉",シ:"シャツ|襯衫",ス:"スープ|湯",セ:"セーター|毛衣",ソ:"ソース|醬汁",タ:"タクシー|計程車",チ:"チーズ|起司",ツ:"ツアー|旅行團",テ:"テレビ|電視",ト:"トマト|番茄",ナ:"ナイフ|小刀",ニ:"ニュース|新聞",ヌ:"ヌードル|麵",ネ:"ネクタイ|領帶",ノ:"ノート|筆記本",ハ:"ハンバーガー|漢堡",ヒ:"ヒーター|暖氣",フ:"フルーツ|水果",ヘ:"ヘルメット|安全帽",ホ:"ホテル|飯店",マ:"マスク|口罩",ミ:"ミルク|牛奶",ム:"ムービー|電影",メ:"メール|電子郵件",モ:"モデル|模特兒",ヤ:"タイヤ|輪胎",ユ:"ユニフォーム|制服",ヨ:"ヨーグルト|優格",ラ:"ラジオ|收音機",リ:"リボン|緞帶",ル:"ルール|規則",レ:"レモン|檸檬",ロ:"ロボット|機器人",ワ:"ワイン|葡萄酒",ン:"パン|麵包",ヲ:"（助詞用平假名「を」；片假名ヲ幾乎不用）|—",
ガ:"ガス|瓦斯",ギ:"ギター|吉他",グ:"グラス|玻璃杯",ゲ:"ゲーム|遊戲",ゴ:"ゴルフ|高爾夫",ザ:"ピザ|披薩",ジ:"ジーンズ|牛仔褲",ズ:"ズボン|褲子",ゼ:"ゼロ|零",ゾ:"リゾート|度假村",ダ:"サラダ|沙拉",デ:"デザート|甜點",ド:"ドア|門",バ:"バナナ|香蕉",ビ:"ビール|啤酒",ブ:"ブラシ|刷子",ベ:"ベッド|床",ボ:"ボール|球",パ:"パソコン|電腦",ピ:"ピアノ|鋼琴",プ:"プール|游泳池",ペ:"ペン|筆",ポ:"ポスト|郵筒",
キャ:"キャベツ|高麗菜",キュ:"キュート|可愛",シャ:"シャワー|淋浴",シュ:"シュークリーム|泡芙",ショ:"ショップ|商店",チャ:"チャイム|門鈴",チュ:"チューリップ|鬱金香",チョ:"チョコレート|巧克力",ニュ:"ニュース|新聞",リュ:"リュック|背包",ギャ:"ギャグ|搞笑梗",ジャ:"ジャム|果醬",ジュ:"ジュース|果汁",ジョ:"ジョギング|慢跑"};
const cells=(rows,sc)=>rows.map(r=>r.map(x=>x?{c:sc==="k"?[...x[0]].map(K2).join(""):x[0],r:x[1],h:x[0]}:null));
const SETS={sei:{n:"清音",rows:SEI,col:5},daku:{n:"濁音・半濁音",rows:DAK,col:5},you:{n:"拗音",rows:YOUON,col:3}};
const pool=(sc,set)=>{const o=[];for(const k of set==="all"?["sei","daku","you"]:[set])for(const r of cells(SETS[k].rows,sc))for(const x of r)if(x&&x.r!=="x"&&!/^[ぢづ]/.test(x.h))o.push(x);return o};
const stat=()=>(S.kana??={st:{},rounds:0,best:0});
const word=(x,sc)=>{const t=(sc==="k"?KW:HW)[sc==="k"?x.c:x.h];if(!t)return null;const[a,b]=t.split("|");return{w:a,z:b}};
const speakable=x=>x.c.replace(/ヲ/,"を").replace(/ヂ/,"じ").replace(/ヅ/,"ず");

VIEWS.kana=()=>{const sc=st.sc||S.kanaSc||"h",se=st.se||"sei",D=SETS[se],cs=cells(D.rows,sc),sel=st.pk,x=sel&&cs.flat().find(c=>c&&c.c===sel),w=x&&word(x,sc);
  const prog=stat(),mast=pool(sc,"all").filter(p=>{const s=prog.st[p.c];return s&&s[0]>=3&&s[0]>s[1]*2}).length,tot=pool(sc,"all").length;
  return`<div class="kana"><div class="k-hd">${MASCOT("study",96,1)}<div><h2>50音（${sc==="h"?"ひらがな":"カタカナ"}）</h2><p>從 0 開始：先點字聽發音，再用小測驗記起來。已熟悉 <b>${mast}</b> / ${tot}</p></div></div>
  <div class="k-seg">${[["h","ひらがな"],["k","カタカナ"]].map(([k,t])=>`<button class="${sc===k?"on":""}" data-a="ksc" data-v="${k}">${t}</button>`).join("")}</div>
  <div class="k-seg s2">${Object.entries(SETS).map(([k,v])=>`<button class="${se===k?"on":""}" data-a="kse" data-v="${k}">${v.n}</button>`).join("")}</div>
  <div class="k-det ${x?"on":""}">${x?`<div class="k-big">${x.c}</div><div class="k-info"><b>${x.r}</b><span>${w?`${w.w}　${w.z}`:"（此音較少用，沒有範例字）"}</span><div class="k-bt"><button class="btn" data-a="ksay" data-v="${x.c}">🔊 發音</button>${w&&!/^（/.test(w.w)?`<button class="btn" data-a="ksayw" data-v="${w.w}">🔊 範例字</button>`:""}</div></div>`:`<p class="mute">點下面任何一個字，會顯示讀音與範例字。</p>`}</div>
  <div class="k-grid c${D.col}">${cs.map(r=>r.map(c=>c?`<button class="kc ${sel===c.c?"on":""}" data-a="kpick" data-v="${c.c}"><b>${c.c}</b><small>${c.r}</small></button>`:`<i class="kc empty"></i>`).join("")).join("")}</div>
  ${se==="sei"?`<p class="k-note">ん 是單獨的鼻音；を 讀作「お」，現代日文只當助詞用。や行・わ行有空格是因為該位置沒有字。</p>`:se==="daku"?`<p class="k-note">濁音＝在清音右上加「゛」，半濁音＝加「゜」。じ／ぢ、ず／づ 讀音相同，日常幾乎都寫 じ、ず。</p>`:`<p class="k-note">拗音＝大字＋小的「ゃ・ゅ・ょ」合成<b>一拍</b>，例如 きゃ 是 kya，不是「き」＋「や」兩拍。另有小「っ」（促音，停頓一拍，如 きって）與長音（ー／あ段＋あ 等延長一拍）。</p>`}
  <div class="k-go"><button class="btn pri big" data-a="kstart" data-v="read">看字選讀音　小測驗</button><button class="btn big" data-a="kstart" data-v="pair">平假名 ↔ 片假名　對照</button>${"speechSynthesis"in window?`<button class="btn big" data-a="kstart" data-v="hear">聽音選字　小測驗</button>`:""}${Object.entries(prog.st).some(([c,v])=>v[1]>v[0])?`<button class="btn" data-a="kstart" data-v="weak">只練我常錯的字</button>`:""}</div>
  <p class="k-note">小測驗範圍：目前選的「${D.n}」。已完成 ${prog.rounds} 回，最高 ${prog.best}/10。<br>※ 筆順請另查筆順圖；本頁目前不含筆順動畫。語音依裝置的日文語音而定，聽起來不一定自然。</p></div>`};

VIEWS.kq=()=>{const q=st.q;if(!q)return VIEWS.kana();const n=q.list.length;
  if(q.i>=n){const ok=q.ok,ng=q.ng;return`<div class="kana kr">${MASCOT(ok>=8?"celebrate":ok>=5?"cheer":"encourage",180,1)}<h2>${ok} / ${n} 題答對</h2><p>${ok>=8?"很棒！這組字已經很穩了。":ok>=5?"不錯，再練一次會更熟。":"沒關係，先看下面的字再重來一次。"}</p>${q.miss.length?`<div class="k-miss"><h3>要再看一次的字</h3><div>${q.miss.map(m=>`<button class="kc" data-a="ksay" data-v="${m.c}"><b>${m.c}</b><small>${m.r}</small></button>`).join("")}</div></div>`:""}<div class="k-go"><button class="btn pri big" data-a="kstart" data-v="${q.mode}">再來一回</button><button class="btn big" data-a="back">回 50音 表</button></div></div>`}
  const it=q.list[q.i],done=q.sel!=null;
  const head=`<div class="k-qh"><div class="k-bar"><i style="width:${q.i/n*100}%"></i></div><span>${q.i+1}/${n}</span></div>`;
  let body;
  if(q.mode==="hear")body=`<div class="k-qc">${MASCOT(done?(q.good?"cheer":"encourage"):"thinking",110,1)}<button class="k-spk" data-a="ksay" data-v="${speakable(it.a)}" aria-label="播放">🔊</button><p class="mute">點喇叭聽，選出你聽到的字</p></div>`;
  else body=`<div class="k-qc">${MASCOT(done?(q.good?"cheer":"encourage"):"thinking",110,1)}<div class="k-q">${it.a.c}</div><p class="mute">${q.mode==="pair"?"選出對應的"+(q.sc==="h"?"片假名":"平假名"):"這個字怎麼讀？"}</p></div>`;
  const opt=it.o.map((o,i)=>{const lab=q.mode==="hear"?o.c:q.mode==="pair"?o.alt:o.r;const cl=done?(o===it.a?"ok":(q.sel===i?"ng":"")):"";return`<button class="k-o ${cl}" ${done?"disabled":""} data-a="kans" data-v="${i}">${lab}</button>`}).join("");
  return`<div class="kana kq">${head}${body}<div class="k-opts">${opt}</div>${done?`<div class="k-fb ${q.good?"ok":"ng"}">${q.good?"正確！":`答案：${it.a.c}（${it.a.r}）`}<button class="btn pri" data-a="knext">${q.i+1>=n?"看結果":"下一題"}</button></div>`:""}</div>`};

const other=(x,sc)=>sc==="h"?[...x.c].map(K2).join(""):[...x.c].map(c=>String.fromCharCode(c.charCodeAt(0)-0x60)).join("");
Object.assign(A,{
 ksc:v=>{S.kanaSc=v;save();st={...st,sc:v,pk:null};render()},
 kse:v=>{st={...st,se:v,pk:null};render()},
 kpick:v=>{st.pk=v;render();const s=speakable({c:v});try{say(s)}catch(e){}},
 ksay:v=>say(v),ksayw:v=>say(v),
 kstart:m=>{const sc=st.sc||S.kanaSc||"h",se=st.se||"sei";let p=m==="weak"?pool(sc,"all").filter(x=>{const s=stat().st[x.c];return s&&s[1]>s[0]}):pool(sc,se);
  if(m==="pair"){p=p.filter(x=>x.r!=="x")}
  if(p.length<4){alert("目前沒有足夠的字可以出題，請先做一般小測驗。");return}
  const all=p.length>=8?p:pool(sc,"all"),list=shuf(p).slice(0,10).map(a=>{const d=shuf(all.filter(x=>x.c!==a.c&&(m==="hear"?true:x.r!==a.r))).slice(0,3);
    if(m==="pair"){a.alt=other(a,sc);d.forEach(x=>x.alt=other(x,sc))}return{a,o:shuf([a,...d])}});
  H.push(V);V={v:"kq",p:{}};st={q:{mode:m==="weak"?"read":m,sc,list,i:0,ok:0,ng:0,miss:[],sel:null,good:false}};render(1);scrollTo(0,0)},
 kans:v=>{const q=st.q;if(q.sel!=null)return;const it=q.list[q.i],o=it.o[+v];q.sel=+v;q.good=o===it.a;const s=(stat().st[it.a.c]??=[0,0]);
  if(q.good){q.ok++;s[0]++;sfx("good")}else{q.ng++;s[1]++;q.miss.push(it.a);sfx("bad")}save();render()},
 knext:()=>{const q=st.q;q.i++;q.sel=null;if(q.i>=q.list.length){const k=stat();k.rounds++;k.best=Math.max(k.best,q.ok);S.xp=(S.xp||0)+q.ok;save();sfx("done")}render()}
});
GRP.kana="learn";GRP.kq="learn";FOCUS.add("kq");THEME.kana="g";THEME.kq="g";TITLES.kana="50音";TITLES.kq="50音 小測驗";
/* 入口：練習頁卡片、地圖頁按鈕 */
const _l2=VIEWS.learn;VIEWS.learn=()=>`<div class="mylink k-entry"><button class="btn pri" data-a="go2" data-v="kana">🌱 從 0 開始：50音（ひらがな・カタカナ）</button></div>`+_l2();
const _gm=VIEWS.gmap;VIEWS.gmap=()=>_gm().replace('<button class="lvp diag"','<button class="lvp diag kn" data-a="go2" data-v="kana">50音（從0開始）</button><button class="lvp diag"');
VIEWS.home=VIEWS.cover=VIEWS.gmap;
})();
