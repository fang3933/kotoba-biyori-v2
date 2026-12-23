/* 首頁「今日」：主要 CTA、依進度推薦下一個任務、單字／文法／復習／完成進度。只讀既有學習紀錄，不改舊欄位。 */
(()=>{
const DAILY_GOAL=2,REVIEW_FIRST=10;
const hour=()=>new Date().getHours();
const isNew=()=>!S.pr&&!Object.keys(S.gp||{}).length&&!Object.keys(S.it||{}).length;
const resumeTest=()=>S.pt&&S.pt.log&&S.pt.log.length>0&&!S.pr;
function recommend(){
  const lv=gLv(),n=gCur(lv),dueN=due().length,today=(S.days[TODAY()]||{}).n||0;
  if(resumeTest())return{kind:"resume_test",lv,sub:"上次的程度測驗還沒做完，繼續做完就能得到專屬路徑。",why:"繼續程度測驗"};
  if(isNew())return{kind:"test",lv,sub:"先做約 3 分鐘的程度測驗，我們幫你找到合適的起點。",why:"新使用者先測程度"};
  if(dueN>=REVIEW_FIRST)return{kind:"review",lv,sub:`有 ${dueN} 題待複習，先清一清再往前走。`,why:"待複習題數偏多"};
  const sp=gSpec(lv,n);
  return{kind:"lesson",lv,n,sub:`${lv}・第${n+1}話「${gTitle(sp)}」`,why:today>=DAILY_GOAL?"今日目標已達成，再挑戰一課":"依進度的下一課"}}
const ring=(a,b)=>{const p=b?Math.min(1,a/b):0;return`<svg viewBox="0 0 36 36" class="tr"><circle cx="18" cy="18" r="15" fill="none" stroke="#ecd9b0" stroke-width="5"/><circle cx="18" cy="18" r="15" fill="none" stroke="#e0524a" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(p*94.2).toFixed(1)} 94.2" transform="rotate(-90 18 18)"/></svg>`};

const season=(lv,N,done,today,vl,gl)=>{
  const left=N-done,eta=Math.ceil(left/DAILY_GOAL),stories=Object.values(S.sty||{}).filter(x=>x&&x.done).length,pt=Object.values((S.pc||{}).i||{}).filter(x=>x&&x[0]>0).length;
  const dots=Array.from({length:N},(_,n)=>`<i class="${gp(lv,n)?"on":n===gCur(lv)?"cur":""}"></i>`).join("");
  const fin=left<=0;
  return`<div class="td-ss ${fin?"fin":""}"><div class="td-sh"><span>${lv} 學習進度</span><b>${fin?`${lv} 這一段走完了 🎉`:`已走了 ${done} 話 ／ ${N} 話`}</b></div>
   <div class="td-dots">${dots}</div>
   <p class="td-eta">${fin?`你走完了 ${lv} 全部 ${N} 話。學習沒有終點，下一段可以接著走。`:`照每天 ${DAILY_GOAL} 話的節奏，約 <b>${eta}</b> 天可以走完 ${lv} 這一段。${today?`今天已推進 <b>${today}</b> 話。`:"今天推進 1 話，就比昨天更遠一點。"}`}</p>
   <div class="td-wk"><b>走過的足跡</b><span>會的單字 ${vl}</span><span>會的文法 ${gl}</span><span>助詞題 ${pt}</span><span>故事 ${stories}</span></div></div>`};

const hook=(lv,N,done,today)=>{const left=N-done,s=streak(),y=(S.days[addD(TODAY(),-1)]||{}).n||0;
  if(left>0&&left<=5)return`再 <b>${left}</b> 話，${lv} 這一段就走完了。`;
  if(today===1)return`今天已完成 1 課，<b>再 1 課</b>就補滿今日目標。`;
  const hist=Object.keys(S.days||{}).filter(d=>(S.days[d].n||0)>0&&d<addD(TODAY(),-1));
  if(today===0&&!y&&hist.length&&s<3&&done>0)return`歡迎回來。不用從頭來，從第 <b>${done+1}</b> 話接著學。`;
  if(today===0&&s>=3&&y>0)return`目前連續 <b>${s}</b> 天。今天做 1 課，就能繼續往上疊。`;
  if(today===0&&s>=3&&!y)return`昨天休息日已用掉；今天學 1 課，連續紀錄才不會斷。`;
  if(done>0&&done<N)return`下一話：第 ${done+1} 話。做完它，進度格就多亮一格。`;
  return"";};
const serial=()=>{const K=window.KBS;if(!K)return"";if(!K.ready()){K.load();return""}
  const L=K.sts(),P=K.prog(),t=TODAY();if(!L.length)return"";
  const open=L.filter(s=>!K.locked(s)),unread=open.find(s=>!(P[s.id]||{}).done),nx=L.find(s=>K.locked(s)&&(!s.after||(P[s.after]||{}).done)),n=i=>`第 ${i+1} 話`;
  const dots=L.map((s,i)=>{const dn=(P[s.id]||{}).done;return`<i class="${dn?"on":K.locked(s)?"lk":"nw"}" title="${n(i)}"></i>`}).join("")+`<i class="lk" title="製作中"></i>`;
  let body;
  if(unread){const i=L.indexOf(unread);body=`<p class="sr-t"><b class="sr-new">NEW</b> ${n(i)}「${esc(unread.title)}」公開中</p><button class="btn pri" data-a="go2" data-v="sl">看這一話 ▶</button>`}
  else if(nx){const i=L.indexOf(nx),dl=Math.max(0,Math.ceil((new Date(nx.release)-new Date(t))/864e5));
    body=`<p class="sr-t">次回 ${n(i)}「${esc(nx.title)}」　<b>あと ${dl} 日</b>（${K.md(nx.release)}開放）</p>${(()=>{const pv=L.find(x=>x.id===nx.after);return pv&&pv.teaser?`<p class="sr-z"><small>次回予告</small><br>${rb(pv.teaser)}</p>`:""})()}<p class="sr-k">🪙 ${K.tk()} 代幣　${K.COST} 代幣可搶先看　<button class="lnk" data-a="syearly" data-v="${nx.id}" ${K.tk()>=K.COST?"":"disabled"}>搶先看</button></p>`}
  else body=`<p class="sr-t">追上最新話了。第 ${L.length+1} 話製作中，每週一更新。</p>`;
  return`<div class="td-sr"><div class="td-sh"><span>連載・ことば日和ストーリー</span><div class="sr-d">${dots}</div></div>${body}</div>`};
VIEWS.today=()=>{
  const R=recommend(),lv=R.lv,I=GI[lv],today=(S.days[TODAY()]||{}).n||0,goalDone=today>=DAILY_GOAL;
  const vs=D.v.filter(x=>x.level===lv),gs=D.g.filter(x=>x.level===lv&&x.tier!=="index");
  const vl=vs.filter(x=>S.it[x.id]).length,gl=gs.filter(x=>S.it[x.id]).length,dueN=due().length,wr=Object.keys(S.wrong||{}).length;
  const N=gN(lv),done=gLvDone(lv),s=streak();
  const h=hour(),greet=h<11?"おはようございます":h<18?"こんにちは":"こんばんは";
  const mood=goalDone?"cheer":R.kind==="test"||R.kind==="resume_test"?"greeting":h>=22||h<5?"sleep":"study";
  const msg=goalDone?"今日の目標、達成！すごいね。":R.kind==="test"?"はじめまして！まずは今の力を見てみよう。":s>1?`連続 ${s} 日。今日も一緒にいこう。`:"今日も、少しずつ。";
  const newU=R.kind==="test"||R.kind==="resume_test";
  const ctaLabel="今日の学習を始める";
  if(!st.hv){st.hv=1;track("home_view",{user_type:newU?"new":"returning",rec:R.kind,level:lv})}
  return`<div class="td" data-lv="${lv}"><img class="td-bg" src="${WSRC(lv)}" alt="" decoding="async" draggable="false">
  <header class="td-hud"><img class="hud-logo" src="assets/ui/logo.webp" alt="ことば日和" width="64" height="48"><div class="td-hl"><small>${greet}</small><b>${lv}・${I.t}</b></div><div class="td-chips"><span>🔥 ${s}</span><span>★ ${S.xp||0}</span></div></header>
  <div class="td-body"><section class="td-hero"><div class="td-mc">${MASCOT(mood,150,1)}</div><div class="td-bub">${msg}</div>
    <p class="td-rec"><small>おすすめ</small>${esc(R.sub)}</p>${(()=>{const t=TODAY(),ds=Object.keys(S.days||{}).filter(d=>(S.days[d].n||0)>0&&d<t).sort(),ld=ds[ds.length-1],dn=gLvDone(lv);if(!ld||!dn||R.kind==="test"||R.kind==="resume_test")return"";const diff=Math.round((new Date(t)-new Date(ld))/864e5);let ti="";try{ti=gTitle(gSpec(lv,dn-1))}catch(e){}return`<p class="td-last">上次學到：${lv}・第 ${dn} 話${ti?`「${esc(ti)}」`:""}${diff>0?`（${diff} 天前）`:""}</p>`})()}
    ${(()=>{const t=hook(lv,N,done,today);return t?`<p class="td-hook">${t}</p>`:""})()}<button class="td-cta" data-a="tdgo" data-v="${R.kind}">${ctaLabel}<i>›</i></button>
    ${newU?`<div class="td-alt"><button data-a="go2" data-v="kana">50音から始める</button><button data-a="tdskip">N5からはじめる</button></div>`:`<div class="td-alt"><button data-a="tab" data-v="gmap">探索マップ</button><button data-a="tab" data-v="rev">復習する</button></div>`}
  </section>
  <section class="td-side">${serial()}${season(lv,N,done,today,vl,gl)}<h3>今日の進み具合</h3>
   <div class="td-grid">
    <div class="td-t"><div class="rw">${ring(Math.min(today,DAILY_GOAL),DAILY_GOAL)}<b>${Math.min(today,DAILY_GOAL)}/${DAILY_GOAL}</b></div><span>今日の課</span></div>
    <div class="td-t"><div class="rw">${ring(vl,vs.length)}<b>${vl}</b></div><span>単語 ${vl}/${vs.length}</span></div>
    <div class="td-t"><div class="rw">${ring(gl,gs.length)}<b>${gl}</b></div><span>文法 ${gl}/${gs.length}</span></div>
    <div class="td-t ${dueN?"warn":""}"><div class="rw">${ring(dueN?0:1,1)}<b>${dueN}</b></div><span>待複習${wr?`（錯題 ${wr}）`:""}</span></div>
   </div>
   <div class="td-path"><div class="td-pl"><span>${lv} 全体の進み</span><b>${done}/${N}</b></div><div class="td-pb"><i style="width:${Math.round(done/N*100)}%"></i></div></div>
   <p class="td-why">推薦理由：${esc(R.why)}</p>
   <p class="td-why">連續學習：每學滿 6 天，可休息 1 天而不中斷。</p>
   <div class="td-links"><button data-a="tab" data-v="learn">練習</button><button data-a="tab" data-v="rl">読解</button><button data-a="go2" data-v="sl">故事</button><button data-a="go2" data-v="pt">助詞</button><button data-a="go2" data-v="kana">50音</button></div>
  </section></div>
  <footer class="td-ft"><button data-a="tdpriv">資料使用說明</button></footer></div>`};
const _tab=A.tab;
Object.assign(A,{
 tdgo:k=>{const R=recommend();track("home_cta_click",{kind:k,level:R.lv,lesson:R.n!=null?R.n+1:undefined});window.KB_SRC="home_cta";
  if(k==="test"||k==="resume_test")return k==="test"?A.ptgo():A.ptgo();
  if(k==="review")return tab("rev");
  A.gstart(R.n)},
 tdskip:()=>{track("home_cta_click",{kind:"skip_to_n5"});S.glv="N5";S.set.level="N5";S.onboarded=true;save();window.KB_SRC="home_cta";A.gstart(gCur("N5"))},
 tdpriv:()=>{const d=document.createElement("div");d.className="kbc kbp";d.innerHTML=`<p><b>資料使用說明</b><br>學習紀錄只存在這台裝置的瀏覽器裡。${KB_GA_ID?`分析工具（Google Analytics）目前：<b>${kbConsent()==="yes"?"已同意":kbConsent()==="no"?"不同意":"尚未選擇"}</b>。只統計匿名的點擊與完成課程等事件，不含姓名或聯絡資料。`:"目前未啟用任何分析工具，不會送出任何使用資料。"}</p><div>${KB_GA_ID?'<button data-kc="yes">同意分析</button><button data-kc="no">不同意</button>':""}<button data-kc="close">關閉</button></div>`;
  d.addEventListener("click",e=>{const v=e.target.dataset?.kc;if(!v)return;if(v==="close")d.remove();else{kbSetConsent(v);d.remove()}});document.body.appendChild(d)}
});
/* 事件：開始／完成課程（首堂課 = 尚未完成過任何一課） */
const _gs=A.gstart;A.gstart=function(v){const lv=gLv();S.fl??={};track("lesson_start",{level:lv,lesson:+v+1,first_lesson:!S.fl.d,source:window.KB_SRC||"other"});window.KB_SRC=null;return _gs.call(this,v)};
const _gF=gFinish;gFinish=function(){const first=!(S.fl&&S.fl.d);_gF();const o=GQ&&GQ.out;if(!o)return;
  track("lesson_complete",{level:o.lv,lesson:o.n+1,accuracy:Math.round(o.acc*100),seconds:o.secs,first_lesson:first});
  S.fl??={};if(first){S.fl.d=TODAY();save()}else if(S.fl.d&&S.fl.d!==TODAY()){track("return_study",{days_since_first:Math.round((new Date(TODAY())-new Date(S.fl.d))/864e5)})}};
/* 導覽：今日成為第一個分頁與預設首頁 */
NAV.splice(0,NAV.length,["today","今日"],["gmap","探索"],["learn","練習"],["rl","閱讀"],["rev","複習"],["me","我的"]);
NAVI.today='<img src="assets/ui/nav_today.webp" alt="" width="48" height="56" decoding="async" draggable="false">';
Object.assign(GRP,{home:"today",today:"today",gmap:"gmap",kana:"learn",kq:"learn"});TITLES.today="今日";
const _r=render;render=function(a){if(V.v==="cover"||V.v==="home"){V={v:"today",p:{}};H=[]}_r(a);
  if(V.v==="today"){$("shell").classList.add("gmode");$("top").innerHTML=""}};
})();
/* 課程完成畫面：顯示走了幾話與下一話預告 */
(()=>{const _c=VIEWS.clear;VIEWS.clear=()=>{let h=_c();const o=GQ&&GQ.out;if(!o)return h;
  const lv=o.lv,N=gN(lv),d=gLvDone(lv),left=N-d;let nx="";try{if(o.n+1<N)nx=gTitle(gSpec(lv,o.n+1))}catch(e){}
  const blk=`<div class="gc-ss"><div class="td-sh"><span>${lv} 學習進度</span><b>${left>0?`已走了 ${d} ／ ${N} 話`:`${lv} 這一段走完了 🎉`}</b></div><div class="td-pb"><i style="width:${Math.round(d/N*100)}%"></i></div>
   <p>${left>0?`又前進一話。這一段還有 <b>${left}</b> 話。${nx?`<br>次回予告：第${o.n+2}話「${esc(nx)}」`:""}`:`你走完了 ${lv} 全部 ${N} 話。學習沒有終點，下一段可以接著走。`}</p></div>`;
  return h.replace('<div class="gc-msg">',blk+'<div class="gc-msg">')}})();

/* 代幣：每課首次完成 +2；可用來搶先看連載故事 */
(()=>{const _f=gFinish;gFinish=function(){try{if(GQ&&!gp(GQ.s.lv,GQ.n)){S.tk=(S.tk||0)+2;save()}}catch(e){}return _f.apply(this,arguments)}
const _c=VIEWS.clear;VIEWS.clear=()=>{let h=_c();const o=GQ&&GQ.out;if(!o||!o.first)return h;return h.replace('<div class="gc-msg">',`<p class="gc-tk">🪙 代幣 +2（共 ${S.tk||0}）　用來搶先看連載故事</p><div class="gc-msg">`)}})();

/* 結算小知識：每次過關隨機一則日本生活／職場小知識 */
(()=>{const TIPS=["在日本搭電車，通常不在車內講電話，手機也多半設成靜音。","「すみません」可以用來道歉、道謝，也可以用來叫店員。","吃飯前說「いただきます」，吃完說「ごちそうさまでした」。","「お疲れ様です」是職場常見的招呼，見面和下班時都能用。","「よろしくお願いします」用途很廣：初次見面、拜託別人、郵件結尾都會用。","遞名片時用雙手，收到後不要馬上收進口袋。","日本的垃圾要依地區規定分類，不同種類在不同日子收。","日文同時使用平假名、片假名和漢字，通常混合書寫。","便利商店可以繳帳單，例如有繳費單的水電費和瓦斯費。","出門說「いってきます」，家裡的人會回「いってらっしゃい」。","店員常說「少々お待ちください」，意思是「請稍候」。","「とりあえずビール」是居酒屋的經典說法，意思是「總之先來杯啤酒」。","月台廣播常聽到「白線の内側にお下がりください」，意思是請退到白線內側。","進家門要脫鞋，很多餐廳的榻榻米座位也要脫鞋。","報帳時常需要「領収書」（收據），店家會問你要寫什麼抬頭。"];
const _c3=VIEWS.clear;VIEWS.clear=()=>{let h=_c3();try{const o=GQ&&GQ.out;if(!o)return h;const w=Object.keys(S.wrong||{}).length;return h.replace('<div class="gc-b">',`<p class="gc-tip"><small>今日小知識</small><br>${TIPS[Math.floor(Math.random()*TIPS.length)]}${w?`<br><span class="mute">錯題本裡有 ${w} 題，可到「復習」重做。</span>`:""}</p><div class="gc-b">`)}catch(e){return h}}})();
