"use strict";
const $=id=>document.getElementById(id);
const esc=x=>String(x??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const RB=/\[([^\]|]+)\|([^\]]+)\]/g;
const rb=t=>esc(t).replace(RB,"<ruby>$1<rt>$2</rt></ruby>"),plain=t=>String(t??"").replace(RB,"$1"),yomi=t=>String(t??"").replace(RB,"$2");
const norm=t=>plain(t).normalize("NFKC").replace(/[〜~～\s。、！？,.!?「」()（）]/g,"").toLowerCase();
const forms=t=>[...new Set([norm(t),norm(yomi(t))])];
const p2=n=>String(n).padStart(2,"0"),ymd=d=>d.getFullYear()+"-"+p2(d.getMonth()+1)+"-"+p2(d.getDate());
const TODAY=()=>ymd(new Date()),addD=(s,n)=>{const d=new Date(s+"T00:00:00");d.setDate(d.getDate()+n);return ymd(d)};
const DEF={level:"N3",mins:20,nv:10,ng:2,nr:10,nread:1,time:"21:00",goal:"日常",notify:false};
let S,D={};
function load(){let o=null;try{o=JSON.parse(localStorage.getItem("kotoba7"))}catch(e){}
  if(!o){o={v:7,set:{...DEF},onboarded:false,it:{},favs:{},plan:{},days:{},notes:{},read:{},wrong:{},vol:.7,mute:false,ruby:true,zh:true,rate:.9};migrate(o)}
  if(!o.favs)o.favs={};o.stamps??=[];o.xp??=0;S=o}
function migrate(o){ // 舊版 localStorage 鍵 "kotoba"（90 日課程）→ 以固定 ID（G001–G090）對應；原資料不刪除
  try{const old=JSON.parse(localStorage.getItem("kotoba"));if(!old)return;let n=0;const t=addD(TODAY(),1);
    for(const d of Object.keys(old.done||{}))if(old.done[d]){o.it["G"+String(d).padStart(3,"0")]={b:1,n:t,ok:1,ng:0,seen:TODAY()};n++}
    for(const k of Object.keys(old.wrong||{}))o.it["G"+String(+k+1).padStart(3,"0")]={b:1,n:TODAY(),ok:0,ng:1,seen:TODAY()};
    for(const k of Object.keys(old.notes||{}))o.notes["legacy:"+k]=old.notes[k];
    o.legacyWords=Object.keys(old.known||{});o.migrated=n;o.mute=!!old.mute;o.ruby=!old.hideRuby}catch(e){}}
function save(){try{(S.xl??={})[TODAY()]=S.xp||0}catch(e){}try{localStorage.setItem("kotoba7",JSON.stringify(S))}catch(e){}}
/* ---------- 音效（Web Audio；iOS 需在使用者操作中解鎖） ---------- */
let AC,unlocked=false;
function unlock(){try{AC??=new(window.AudioContext||window.webkitAudioContext)();if(AC.state!=="running")AC.resume();if(!unlocked){const s=AC.createBufferSource();s.buffer=AC.createBuffer(1,1,22050);s.connect(AC.destination);s.start(0);unlocked=true}}catch(e){}}
function note(f,t,d,type,v,f2){const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,v*(S.vol??.7)/.7),t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+d+.03)}
const SFX={tap:t=>note(700,t,.08,"sine",.12,1100),key:t=>note(1400,t,.04,"triangle",.06),
good:t=>[784,988,1319,1568].forEach((f,i)=>note(f,t+i*.07,.16,"triangle",.15)),
done:t=>[659,784,988,1319,1568].forEach((f,i)=>note(f,t+i*.08,.18,"triangle",.14)),bad:t=>{note(392,t,.16,"triangle",.15,330);note(294,t+.15,.26,"triangle",.15,220)}};
function sfx(k,force){if(S.mute&&!force)return;try{unlock();const go=()=>SFX[k](AC.currentTime);AC.state==="running"?go():AC.resume().then(go)}catch(e){}}

/* ---------- 資料 ---------- */
async function boot(){
  load();
  try{const n=["grammar","vocabulary","exercises","reading","travel","business"];
    const r=await Promise.all(n.map(x=>fetch("data/app/"+x+".json").then(r=>{if(!r.ok)throw 0;return r.json()})));
    [D.g,D.v,D.ex,D.r,D.t,D.b]=r;try{D.p=await fetch("data/app/phrases.json").then(x=>x.json())}catch(e){D.p=[]}
  }catch(e){$("app").innerHTML='<div class="card"><b>無法讀取教材資料。</b><p class="mute">請透過 GitHub Pages 或本機伺服器開啟（python3 -m http.server），不能直接雙擊 index.html。</p></div>';return}
  D.G=Object.fromEntries(D.g.map(x=>[x.id,x]));D.V=Object.fromEntries(D.v.map(x=>[x.id,x]));D.R=Object.fromEntries(D.r.map(x=>[x.id,x]));
  D.EX={};D.ex.forEach(e=>(D.EX[e.ref]??=[]).push(e));D.EXid=Object.fromEntries(D.ex.map(e=>[e.id,e]));
  if(S.legacyWords&&!S.legacyDone){const w=new Set(S.legacyWords);D.v.forEach(v=>{if(w.has(v.word)&&!S.it[v.id])S.it[v.id]={b:3,n:addD(TODAY(),7),ok:2,ng:0,seen:TODAY()}});S.legacyDone=1;save()}
  if("serviceWorker"in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
  document.body.classList.toggle("noruby",!S.ruby);
  V=S.onboarded?{v:"home",p:{}}:{v:"cover",p:{}};render(1);setInterval(remind,30000);
}
/* ---------- 間隔複習 ---------- */
const IV=[1,3,7,14,30];
function srs(id,res){ // ok 答對／ng 答錯／know 已熟悉／weak 需要複習／none 尚未掌握
  const t=TODAY(),it=S.it[id]??={b:0,n:t,ok:0,ng:0,seen:t};
  if(res==="ok"||res==="know"){it.b=Math.min(5,it.b+(res==="know"?2:1));it.ok++}
  else if(res==="weak"){it.b=Math.max(1,it.b);it.ng++}
  else{it.b=Math.max(1,it.b-2);it.ng++}
  it.b=Math.max(1,it.b);it.n=addD(t,res==="ng"||res==="none"||res==="weak"?1:IV[Math.min(it.b-1,4)]);it.last=t;save();
}
const kindOf=id=>id[0]==="G"?"g":id[0]==="V"?"v":"r";
const due=()=>Object.keys(S.it).filter(id=>S.it[id].n<=TODAY()&&(D.G[id]||D.V[id]));
const status=id=>{const i=S.it[id];return!i?"new":i.b>=4?"done":"learn"};
/* ---------- 每日任務 ---------- */
function plan(){
  const t=TODAY();let P=S.plan[t];if(P)return P;
  const prev=Object.keys(S.plan).sort().pop(),carry=prev?S.plan[prev].tasks.filter(x=>!x.done):[];
  const s=S.set,L=s.level,tasks=[...carry],has=(k,id)=>tasks.some(x=>x.k===k&&x.id===id);
  const add=(k,id,rev)=>{if(!has(k,id))tasks.push({k,id,rev,done:false})};
  due().slice(0,s.nr).forEach(id=>add(kindOf(id),id,1));
  D.g.filter(g=>g.level===L&&g.tier!=="index"&&!S.it[g.id]).slice(0,s.ng).forEach(g=>add("g",g.id));
  D.v.filter(v=>v.level===L&&!S.it[v.id]).slice(0,s.nv).forEach(v=>add("v",v.id));
  const un=D.r.filter(r=>!S.read[r.id]);[...un.filter(r=>r.level===L),...un.filter(r=>r.level!==L)].slice(0,s.nread).forEach(r=>add("r",r.id));
  return S.plan[t]={tasks};
}
function finish(k,id){const P=S.plan[TODAY()];P&&P.tasks.forEach(x=>{if(x.k===k&&x.id===id)x.done=true});
  const d=S.days[TODAY()]??={n:0,ok:0,tot:0};d.n++;S.xp=(S.xp||0)+8;save()}
/* ---------- 導覽 ---------- */
let V={v:"home",p:{}},H=[],REG=[],qz=null,st={};
const L=(v,p)=>REG.push([v,p])-1;
const b=(a,v,label,c="",x="")=>`<button class="btn ${c}" data-a="${a}" data-v="${esc(v)}" ${x}>${label}</button>`;
const nv=(label,v,p,c="",x="")=>b("nav",L(v,p),label,c,x);
function go(v,p={}){H.push(V);V={v,p};st={};render(1);scrollTo(0,0)}
function tab(v){H=[];V={v,p:{}};st={};render(1);scrollTo(0,0)}
function back(){V=H.pop()||{v:"home",p:{}};st={};render(1);scrollTo(0,0)}
const seqPager=()=>{const{ids,i}=V.p;if(!ids){BOT=b("back","","← 返回","pri main");return""}
  const last=i>=ids.length-1;PROG=(i+1)/ids.length;TOPT=`${i+1} / ${ids.length}`;
  BOT=`<div class="act">${b("seq","-1","← 上一個","ghost",i?"":"disabled")}${b("seq","1",last?(V.p.ses?"完成這組 ✓":"完成 ✓"):"下一個 →","pri main")}</div>`;return""};
function openSeq(ids,i,ses){const x=ids[i];go(x.k==="g"?"gdet":x.k==="v"?"vdet":"rdet",{ids,i,id:x.id,ses})}
/* ---------- 語音 ---------- */
let TT=[];
function say(t,r){if(!("speechSynthesis"in window))return alert("此瀏覽器不支援語音朗讀。");speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(plain(t));u.lang="ja-JP";u.rate=r||S.rate;const v=speechSynthesis.getVoices().find(x=>/^ja/i.test(x.lang));if(v)u.voice=v;speechSynthesis.speak(u)}
const tts=t=>`<span class="bar fit" style="display:inline-flex">${b("say",TT.push(t)-1,"▶ 朗讀","","style='min-height:34px;padding:2px 10px;font-size:13px'")}${b("sp","pause","❚❚","","style='min-height:34px;padding:2px 10px;font-size:13px'")}${b("sp","resume","▶▶","","style='min-height:34px;padding:2px 10px;font-size:13px'")}${b("sp","stop","■","","style='min-height:34px;padding:2px 10px;font-size:13px'")}</span>`;
/* ---------- 共用元件 ---------- */
const tier=g=>g.tier==="full"?`<span class="badge" style="color:var(--ok);border-color:var(--ok)">詳解（待校對）</span>`:g.tier==="draft"?`<span class="badge">草稿</span>`:`<span class="badge">索引・待補詳解</span>`;
const fav=id=>b("fav",id,S.favs[id]?"★ 已收藏":"☆ 收藏","","style='min-height:36px;padding:2px 12px;font-size:14px'");
const mark3=id=>`<h3>學完後標記</h3><div class="bar">${b("m3","know|"+id,"已經熟悉")}${b("m3","weak|"+id,"有點印象")}${b("m3","none|"+id,"還不會")}</div>`;
function gView(g){
  const ex=g.examples.map(e=>`<div class="ex"><p>${rb(e.ruby||e.ja)} ${tts(e.ja)}</p><p class="mute" style="font-size:15px">${esc(e.zh)}</p></div>`).join("");
  if(g.tier==="index")return`<div class="card"><p>本文法目前只有目錄索引（${esc(g.id)}），尚未撰寫詳解與例句，因此不列入每日新教材。</p><p class="mute">來源狀態：${esc(g.status)}</p></div>`;
  return`<div class="rule"><span class="k">接續 / STRUCTURE</span><p>${esc(g.connect)||"（待補）"}</p>${g.limit?`<p class="mute">限制：${esc(g.limit)}</p>`:""}</div>
  <h3>詳解</h3><p>${esc(g.detail)||"（待補）"}</p>${g.tier==="draft"?'<p class="mute small">此課尚缺：詳細解說／口語書面差異／錯例／相似文法，內容為自編草稿。</p>':""}
  <h3>例句（${g.examples.length}）</h3>${ex||'<p class="mute">（待補）</p>'}
  ${g.scene?`<h3>使用情境</h3><p>${esc(g.scene)}</p>`:""}${g.tone?`<h3>語氣・正式程度</h3><p>${esc(g.tone)}</p>`:""}${g.errors?`<h3>常見錯誤</h3><p>${esc(g.errors)}</p>`:""}${g.similar?`<h3>相似文法</h3><p>${esc(g.similar)}</p>`:""}`;
}
/* ---------- 畫面 ---------- */
const head=(k,t,sub="")=>`<div class="enter"><span class="k">${k}</span><h2>${t}</h2>${sub?`<p class="mute">${sub}</p>`:""}`;
const VIEWS={
home(){
  const P=plan(),open=P.tasks.filter(x=>!x.done),dn=P.tasks.length-open.length,d=new Date(),h=d.getHours();
  const wk=[...Array(7)].map((_,i)=>{const t=addD(TODAY(),i-6);return`<span class="${S.days[t]?.n?"on":""}">${"日月火水木金土"[new Date(t+"T00:00:00").getDay()]}</span>`}).join("");
  const pool=D.g.filter(g=>g.examples.length),q=pool[(d.getFullYear()*372+d.getMonth()*31+d.getDate())%pool.length],e=q.examples[0];
  const un=D.r.find(r=>!S.read[r.id]&&r.level===S.set.level)||D.r.find(r=>!S.read[r.id]);
  return`<header class="mast"><div class="row k"><span>KOTOBA BIYORI</span><span>${ymd(d)}</span></div><h1>${rb("ことば[日和|びより]。")}</h1><p class="mute">毎日、少しずつ。</p></header>
  <div class="cover enter"><div class="plate"><span class="k">${h<11?"おはようございます":h<18?"こんにちは":"こんばんは"}</span><div class="no" style="font-size:44px">${dn}<small style="font-size:20px"> / ${P.tasks.length}</small></div><p>今日のタスク・${S.set.level}</p><progress max="${P.tasks.length||1}" value="${dn}"></progress><br><br>${open.length?b("today","","今日の学習をはじめる →","","style='color:#fff;border-color:#fff'"):"<p>今日の分は完了です 🎉</p>"}</div><div class="vert">${rb("[毎日|まいにち]、[少|すこ]しずつ")}</div></div>
  ${S.last?`<div class="card">${b("cont","","▶ 前回の続きから")}</div>`:""}
  <div class="card"><span class="k">今日の一句</span><p style="font-size:19px">${rb(e.ruby||e.ja)}</p><p class="mute">${esc(e.zh)}（${esc(q.name)}）${tts(e.ja)}</p></div>
  ${un?`<div class="card"><span class="k">今日の読解</span><h3>${esc(un.title)}</h3>${nv("読む →","rdet",{id:un.id})}</div>`:""}
  <div class="card"><span class="k">THIS WEEK</span> 連續 ${streak()} 天<div class="wk" style="margin-top:6px">${wk}</div></div>
  <div class="bar">${b("tab","gl","文法")}${b("tab","vl","単語")}${b("tab","rl","読解")}</div><div class="bar">${b("tab","rev","復習")}${nv("旅の日本語","conv",{k:"t"})}${nv("仕事の日本語","conv",{k:"b"})}</div>`;
},
set(){const s=S.set,f=V.p.first;
  const sel=(k,o)=>`<select data-s="${k}">${o.map(x=>`<option ${String(s[k])===String(x)?"selected":""}>${x}</option>`).join("")}</select>`;
  return head("SETTINGS",f?"はじめまして":"學習設定",f?"先設定程度與每日量，之後都可以更改。":"")+`${S.migrated?`<div class="card">已從舊版匯入 ${S.migrated} 課進度（對應文法 G001–G${p2(90)}）。</div>`:""}
  <div class="card"><label>日文程度</label>${sel("level",["N5","N4","N3","N2","N1"])}<label>學習目的</label>${sel("goal",["日常","JLPT","旅遊","商務"])}<label>每日學習時間（分）</label>${sel("mins",[10,15,20,30,45,60])}
  <label>每日新單字</label>${sel("nv",[0,5,10,15,20])}<label>每日新文法</label>${sel("ng",[0,1,2,3,5])}<label>每日複習上限</label>${sel("nr",[5,10,20,30])}<label>每日閱讀（篇）</label>${sel("nread",[0,1,2,3])}</div>
  <div class="card"><label>每日提醒時間</label><input type="time" data-s="time" value="${s.time}"><div class="bar">${b("notify","",s.notify?"通知：開啟":"通知：關閉")}${b("ics","","加入行事曆提醒（建議）")}</div><p class="mute small">網頁無法在關閉後主動推播。iPhone 需「加入主畫面」後才可使用網頁通知，且只在開啟 App 時檢查；最可靠的方式是匯入行事曆提醒（.ics）。</p></div>
  <div class="card"><label>音量</label><input type="range" min="0" max="1" step=".05" value="${S.vol}" data-r="vol"><div class="bar">${b("snd","tap","按鈕")}${b("snd","flip","翻面")}${b("snd","good","答對")}${b("snd","bad","答錯")}${b("snd","done","完成")}</div>${b("mute","",S.mute?"音效：關閉":"音效：開啟")}<label>朗讀速度</label><select data-r="rate">${[.6,.75,.9,1,1.2].map(x=>`<option ${S.rate===x?"selected":""}>${x}</option>`).join("")}</select>${b("ruby","",S.ruby?"振假名：顯示":"振假名：隱藏")}${b("rm","",S.rm?"減少動態：開":"減少動態：關")}<p class="mute small">iPhone：靜音開關開啟時網頁音效不會響；第一次點擊後才會啟用聲音。</p></div>
  ${f?b("start","","開始學習 →","pri",'style="width:100%"'):`<div class="card"><h3>備份</h3><textarea id="bk" placeholder="匯出的 JSON 顯示在此；匯入請貼上"></textarea><div class="bar">${b("exp","","匯出")}${b("imp","","匯入")}${b("reset","","重設")}</div></div>`}</div>`},
gl(){return listView("g")},vl(){return listView("v")},
rl(){return head("READING","読解")+D.r.map((r,i)=>`<button class="item" data-a="nav" data-v="${L("rdet",{id:r.id,ids:D.r.map(x=>({k:"r",id:x.id})),i})}"><span class="tag">${r.level}</span>${S.read[r.id]?'<span class="tag fix">既読</span>':""}${esc(r.title)}</button>`).join("")+'<p class="mute small">目前 5 篇範例文章（待擴寫）；文章可在 reading.json 持續新增。</p></div>'},
rev(){const d=due(),w=Object.keys(S.wrong).map(id=>D.EXid[id]).filter(Boolean),fv=Object.keys(S.favs);
  return head("REVIEW","復習")+`<div class="card"><h3>到期複習：${d.length}</h3>${d.length?b("revgo","","開始複習 →","pri"):'<p class="mute">目前沒有到期項目。</p>'}</div>
  <div class="card"><h3>錯題本：${w.length}</h3>${w.length?b("wrongq","","重做錯題 →","pri"):'<p class="mute">答錯的題目會自動收進來，答對後移除。</p>'}</div>
  <div class="card"><h3>收藏：${fv.length}</h3>${fv.map(id=>nv(esc(D.G[id]?.name||D.V[id]?.word||id),kindOf(id)==="g"?"gdet":"vdet",{id},"","style='margin:3px'")).join("")}</div></div>`},
me(){const n=k=>Object.keys(S.it).filter(i=>kindOf(i)===k).length,wk=Object.values(S.days).slice(-7),ok=wk.reduce((a,x)=>a+x.ok,0),tot=wk.reduce((a,x)=>a+x.tot,0);
  const lv=["N5","N4","N3","N2","N1"].map(l=>{const a=D.g.filter(g=>g.level===l&&g.tier!=="index").concat(D.v.filter(v=>v.level===l)),m=a.filter(x=>status(x.id)==="done").length;return`<p>${l}：已掌握 ${m} / ${a.length}</p><progress max="${a.length||1}" value="${m}"></progress>`}).join("");
  const d=new Date(),y=d.getFullYear(),m=d.getMonth(),dim=new Date(y,m+1,0).getDate(),f=new Date(y,m,1).getDay();
  const cal=[...Array(f)].map(()=>"<span></span>").join("")+[...Array(dim)].map((_,i)=>`<span class="${S.days[`${y}-${p2(m+1)}-${p2(i+1)}`]?.n?"on":""}">${i+1}</span>`).join("");
  return head("MY STUDY","學習紀錄")+`<div class="card"><p>學習天數 ${Object.values(S.days).filter(x=>x.n).length}　連續 ${streak()} 天</p><p>已學文法 ${n("g")}／單字 ${n("v")}／閱讀 ${Object.keys(S.read).length}</p><p>近 7 日正確率 ${tot?Math.round(100*ok/tot):"—"}%　待複習 ${due().length}　錯題 ${Object.keys(S.wrong).length}</p></div>
  <div class="card"><h3>各程度掌握率</h3>${lv}</div><div class="card"><h3>${y}/${m+1} 學習日曆</h3><div class="cal">${cal}</div></div>${b("go2","set","設定、提醒、備份")}</div>`},
conv(){const k=V.p.k,A=k==="t"?D.t:D.b,bz=k==="b",w=bz?[...new Set(D.ex.filter(e=>e.orphan&&e.kind==="g").map(e=>e.ref))]:[];
  return head(bz?"BUSINESS":"TRAVEL",bz?rb("[仕事|しごと]の[日本語|にほんご]"):rb("[旅|たび]の[日本語|にほんご]"),"目前各 2 個示範情境；新增請編輯 Excel 後重新匯入。")+A.map(c=>`<button class="item" data-a="nav" data-v="${L("cdet",{k,id:c.id})}">${esc(c.scene)}</button>`).join("")+(bz?`<div class="card"><h3>敬語文法練習（${w.length} 組）</h3><p class="mute small">來自舊版商務課程的題目（對應的文法詳解尚未建立，故只提供練習）。</p>${w.map(g=>nv(g,"quiz",{list:D.EX[g],title:"商務文法 "+g},"","style='margin:3px;min-height:36px'")).join("")}</div>`:"")+"</div>"},
cdet(){const c=(V.p.k==="t"?D.t:D.b).find(x=>x.id===V.p.id),m=st.mask;
  return head(c.id,esc(c.scene))+c.lines.map((l,i)=>`<div class="ex"><p class="${m!==undefined&&i%2===m?"hide":""}">${rb(l.ruby||l.ja)}</p><p class="mute" style="font-size:15px">${esc(l.zh)}</p>${tts(l.ja)}</div>`).join("")+
  `<div class="bar">${b("mask","0","扮演 B（隱藏 A）")}${b("mask","1","扮演 A（隱藏 B）")}${b("mask","","顯示全部")}</div><div class="card"><h3>語法・敬語</h3><p>${esc(c.notes)||"（待補）"}</p><p class="mute small">${esc(c.practice)||"練習：（待補）"}　狀態：${esc(c.status)}</p></div>${b("back","","← 返回")}</div>`},
gdet(){const g=D.G[V.p.id],n=(D.EX[g.id]||[]).length;S.last={k:"g",id:g.id};
  return`<div class="enter"><span class="k">${g.level} / ${g.id}</span> ${tier(g)}<h2 style="font-size:30px">${esc(g.name)}</h2><p>${esc(g.meaning)}　${fav(g.id)}</p>${gView(g)}
  ${n?`<div class="bar">${nv(`練習（${n} 題）`,"quiz",{list:D.EX[g.id],title:g.name,ref:g.id},"pri")}</div>`:'<p class="mute small">此文法尚無練習題。</p>'}${g.tier!=="index"?mark3(g.id):""}${seqPager()}</div>`},
vdet(){const v=D.V[V.p.id],n=(D.EX[v.id]||[]).length,fl=st.flip,j=st.m==="cj";S.last={k:"v",id:v.id};
  const front=j?esc(v.meaning):`<ruby>${esc(v.word)}<rt>${esc(v.kana)}</rt></ruby>`,bk=j?`<ruby>${esc(v.word)}<rt>${esc(v.kana)}</rt></ruby>`:esc(v.meaning);
  return`<div class="enter"><span class="k">${v.level} / ${v.id}</span><span class="badge">${v.tier==="core"?"例句待補":"完成"}</span><div class="seg"><button class="${!j?"on":""}" data-a="vm" data-v="jc">日→中</button><button class="${j?"on":""}" data-a="vm" data-v="cj">中→日</button></div>
  <div class="flash" data-a="flip"><div>${fl?bk:front}</div>${fl?`<p class="mute" style="font-size:14px">${esc(v.pos)||"詞性：（待補）"}${v.collocation?"｜搭配："+esc(v.collocation):""}</p>`:'<p class="mute" style="font-size:13px">點擊翻面</p>'}</div>
  <div class="bar fit">${b("say2",v.word,"▶ 朗讀")}${fav(v.id)}</div>${v.example?`<div class="ex">${rb(v.example)}<p class="mute" style="font-size:15px">${esc(v.zh)}</p></div>`:""}
  ${v.col?.length?`<div class="card"><h3>常見搭配</h3>${v.col.map(c=>`<p>${rb(c.ruby.replace(/[{}]/g,""))}<span class="mute small">　${esc(c.zh)}</span></p>`).join("")}</div>`:""}${v.sim?`<div class="card"><h3>相似詞辨析</h3><p>${esc(v.similar)}</p></div>`:""}
  ${n?nv(`讀音測驗（${n}）`,"quiz",{list:D.EX[v.id],title:v.word,ref:v.id}):""}${mark3(v.id)}${seqPager()}</div>`},
rdet(){const r=D.R[V.p.id],zh=S.zh;S.last={k:"r",id:r.id};
  return`<div class="enter"><span class="k">${r.level} / ${r.id}</span><span class="badge">${esc(r.status)}</span><h2>${esc(r.title)}</h2>${tts(r.text)}<div class="ex">${rb(r.text)}</div>${b("zh","",zh?"隱藏中文翻譯":"顯示中文翻譯")}${zh?`<p class="mute">${esc(r.zh)}</p>`:""}
  <div class="card"><h3>重點單字／文法</h3><p>${esc(r.vocab)||"（待補）"}</p><p>${esc(r.grammar)||"（文法解析待補）"}</p></div>${b("fav",r.id,S.favs[r.id]?"★ 已收藏":"☆ 收藏")}
  ${nv("閱讀理解題","quiz",{list:r.qs.map(q=>({id:q.id,ref:r.id,kind:"r",type:"読解",q:q.q,a0:q.a,alts:[],mode:"self",why:q.why})),title:r.title,ref:r.id,read:r.id},"pri")}${seqPager()}</div>`},
quiz(){const p=V.p;if(!qz||qz.src!==p){qz={src:p,i:0,ok:0,res:null};}
  const list=p.list,q=list[qz.i];
  if(!q)return head("RESULT","結果")+`<div class="card"><h3>${qz.ok} / ${list.length}</h3><p class="mute">已加入錯題本的題目可在「復習」重做。</p></div>${(BOT=b("qdone","","完成 →","pri main"),"")}</div>`;
  const r=qz.res,kind=q.mode==="fixed"?'<span class="tag fix">固定答案</span>':'<span class="tag free">'+(q.mode==="free"?"自由作答":"自我檢查")+"</span>";
  let h=`<div class="enter"><span class="k">${esc(p.title)} · ${qz.i+1} / ${list.length}</span><p>${kind}<span class="tag">${esc(q.type)}</span></p><h2>${rb(q.q)}</h2>`;
  if(!r){h+=q.mode==="free"?`<textarea id="ans" placeholder="自由作答"></textarea>`:`<input id="ans" placeholder="輸入答案" autocomplete="off" autocapitalize="off">`;
    h+=`${(BOT=q.mode==="fixed"?b("qsub","","確認答案","pri main"):b("qshow","","顯示參考答案","pri main"),"")}${q.mode==="free"?'<p class="mute small">⚠ 無法自動批改文法；送出後請對照參考答案自我檢查。</p>':q.mode==="self"?'<p class="mute small">此題為人工對照：看完參考答案後自行判斷。</p>':""}`}
  else{h+=`<div class="fb ${r.ok===true?"good":r.ok===false?"bad":""} pop">你的答案：${esc(r.v)||"（空白）"}<br>${r.ok===true?(r.alt?"○ 也可以（替代說法）":"○ 正確"):r.ok===false?"✕ 不正確":"請自我檢查"}　參考答案：<b>${rb(q.a0)}</b>${q.alts.length?"<br>其他可接受："+esc(q.alts.join("、")):""}</div><p>解析：${esc(q.why)||"（待補）"}</p>${q.ref&&D.G[q.ref]?nv("相關文法："+esc(D.G[q.ref].name),"gdet",{id:q.ref}):""}`;
    BOT=r.ok===null?`<div class="act">${b("self","0","還要再練","ghost")}${b("self","1","我答對了","pri main")}</div>`:b("qnext","","下一題 →","pri main")}
  PROG=qz.i/list.length;TOPT=`${Math.min(qz.i+1,list.length)} / ${list.length}`;h+=fox(r?(r.ok===true?"happy":r.ok===false?"sad":"think"):"wait",56)+`<span class="hand"> ${r?(r.ok===true?"正解！すごい！":r.ok===false?"大丈夫、次はできるよ":"確認してみよう"):"がんばれ！"}</span>`;return h+"</div>"},
};
function listView(k){
  const f=S.f??={},lv=f.lv||S.set.level,q=(f.q||"").trim(),sf=f.s||"all",A=(k==="g"?D.g:D.v).filter(x=>x.level===lv&&(!q||(x.name||x.word+x.kana).includes(q)||x.meaning.includes(q))&&(sf==="all"||(sf==="fav"?S.favs[x.id]:status(x.id)===sf)));
  const ids=A.map(x=>({k,id:x.id}));
  return head(k==="g"?"GRAMMAR":"VOCABULARY",k==="g"?"文法":"単語")+`<div>${["N5","N4","N3","N2","N1"].map(l=>`<button class="pill ${lv===l?"on":""}" data-a="flt" data-v="lv|${l}">${l}</button>`).join("")}</div>
  <input data-f="q" value="${esc(q)}" placeholder="搜尋" style="margin:8px 0"><div>${[["all","全部"],["new","未學"],["learn","學習中"],["done","已熟悉"],["fav","收藏"]].map(([a,t])=>`<button class="pill ${sf===a?"on":""}" data-a="flt" data-v="s|${a}">${t}</button>`).join("")}</div>
  <p class="mute small">${A.length} 筆</p>${A.slice(0,80).map((x,i)=>`<button class="item" data-a="nav" data-v="${L(k==="g"?"gdet":"vdet",{id:x.id,ids,i})}">${k==="g"?`${esc(x.name)} ${x.tier==="index"?'<span class="badge">索引</span>':x.tier==="draft"?'<span class="badge">草稿</span>':""}<br><span class="mute small">${esc(x.meaning)}</span>`:`<ruby>${esc(x.word)}<rt>${esc(x.kana)}</rt></ruby>　<span class="mute">${esc(x.meaning)}</span>`} ${S.favs[x.id]?"★":""}</button>`).join("")}${A.length>80?'<p class="mute small">僅顯示前 80 筆，請用搜尋縮小範圍。</p>':""}</div>`;
}
function streak(){let n=0,t=TODAY();if(!S.days[t]?.n)t=addD(t,-1);while(S.days[t]?.n){n++;t=addD(t,-1)}return n}
/* ---------- 批改 ---------- */
const judge=(q,v)=>{const n=norm(v);if(!n)return{ok:false};const A=[q.a0,...q.alts];
  if(forms(q.a0).includes(n))return{ok:true};if(q.alts.some(a=>forms(a).includes(n)))return{ok:true,alt:1};
  if(q.q.includes("（　）")&&forms(q.q.replace("（　）",q.a0)).includes(n))return{ok:true};return{ok:false}};
function answer(q,v,ok){qz.res={v,ok:ok,alt:ok&&v&&judge(q,v).alt};
  if(ok!==null)rec(q,ok);sfx(ok===false?"bad":ok?"good":"tap");render()}
function rec(q,ok){skRec(q,ok);S.xp=(S.xp||0)+(ok?10:3);const d=S.days[TODAY()]??={n:0,ok:0,tot:0};d.tot++;if(ok){d.ok++;qz.ok++;delete S.wrong[q.id]}else S.wrong[q.id]={n:(S.wrong[q.id]?.n||0)+1,t:Date.now(),cat:({"填空":"文法接續","接續":"文法接續","單字讀音":"假名讀音","造句":"句子結構","中文理解":"文法語感","読解":"閱讀理解"})[q.type]||"其他"};save()}
/* ---------- 事件 ---------- */
const SPK=()=>{};
function remind(){const s=S.set;if(!s.notify||!("Notification"in window)||Notification.permission!=="granted")return;const d=new Date(),hm=p2(d.getHours())+":"+p2(d.getMinutes());
  if(hm===s.time&&S.notified!==TODAY()){S.notified=TODAY();save();const o={body:"今日のタスクが待っています。毎日、少しずつ。",icon:"icon.svg"};navigator.serviceWorker?.ready.then(r=>r.showNotification("ことば日和",o)).catch(()=>new Notification("ことば日和",o))}}
function ics(){const[h,m]=S.set.time.split(":"),d=ymd(new Date()).replace(/-/g,""),t=`${d}T${h}${m}00`;
  const x=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//kotoba-biyori//JP","BEGIN:VEVENT","UID:kotoba-daily@kotoba-biyori","DTSTAMP:"+d+"T000000","DTSTART:"+t,"DURATION:PT"+S.set.mins+"M","RRULE:FREQ=DAILY","SUMMARY:ことば日和：今日の学習","BEGIN:VALARM","TRIGGER:PT0M","ACTION:DISPLAY","DESCRIPTION:毎日、少しずつ","END:VALARM","END:VEVENT","END:VCALENDAR"].join("\r\n");
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([x],{type:"text/calendar"}));a.download="kotoba-biyori.ics";document.body.appendChild(a);a.click();a.remove()}
function sessionIds(){return plan().tasks.filter(x=>!x.done).map(x=>({k:x.k,id:x.id,rev:x.rev}))}
const A={mlv:v=>{MAPLV=v;render()},
 tab:v=>tab(v),nav:v=>go(...REG[v]),back:()=>back(),go2:v=>go(v),
 today:()=>{const ids=sessionIds();ids.length&&openSeq(ids,0,true)},cont:()=>{const l=S.last;go(l.k==="g"?"gdet":l.k==="v"?"vdet":"rdet",{id:l.id})},
 seq:v=>{const p=V.p,d=+v,x=p.ids[p.i];if(d>0&&p.ses){finish(x.k,x.id);if(x.k!=="r"&&!S.it[x.id])srs(x.id,"weak")}const i=p.i+d;
   if(i<0||i>=p.ids.length){H=[];V={v:"home",p:{}};if(d>0)sfx("done")}else{const y=p.ids[i];V={v:y.k==="g"?"gdet":y.k==="v"?"vdet":"rdet",p:{...p,i,id:y.id}}}
   st={};qz=null;render(1);scrollTo(0,0)},
 m3:v=>{const[r,id]=v.split("|");srs(id,r);finish(kindOf(id),id);sfx(r==="none"?"tap":"good");render()},
 fav:id=>{S.favs[id]=!S.favs[id];if(!S.favs[id])delete S.favs[id];save();render()},
 flip:()=>{st.flip=!st.flip;sfx("flip");render()},vm:v=>{st.m=v;st.flip=false;render()},
 say:i=>say(TT[i]),say2:v=>say(v),sp:v=>{try{speechSynthesis[v==="stop"?"cancel":v]()}catch(e){}},
 zh:()=>{S.zh=!S.zh;save();render()},ruby:()=>{S.ruby=!S.ruby;save();render()},mute:()=>{S.mute=!S.mute;save();render();if(!S.mute)sfx("good")},snd:v=>sfx(v==="tap"?"tap":v==="flip"?"key":v==="done"?"good":v,true),
 flt:v=>{const[a,x]=v.split("|");(S.f??={})[a]=x;render()},mask:v=>{st.mask=v===""?undefined:+v;render()},
 qsub:()=>{const q=qz.src.list[qz.i],v=$("ans").value,r=judge(q,v);answer(q,v,r.ok)},
 qshow:()=>{const q=qz.src.list[qz.i];answer(q,$("ans").value,null)},
 self:v=>{const q=qz.src.list[qz.i];rec(q,v==="1");sfx(v==="1"?"good":"bad");A.qnext()},
 qnext:()=>{qz.i++;qz.res=null;render(1);scrollTo(0,0)},
 qdone:()=>{const p=qz.src,n=p.list.length,ok=qz.ok;if(p.ref&&S.it[p.ref]!==null&&(D.G[p.ref]||D.V[p.ref]))srs(p.ref,ok/n>=.6?"ok":"ng");if(p.read){S.read[p.read]=TODAY();finish("r",p.read)}save();qz=null;sfx("done");back()},
 revgo:()=>{const ids=due().map(id=>({k:kindOf(id),id,rev:1}));openSeq(ids,0,false)},
 wrongq:()=>{const l=Object.keys(S.wrong).map(i=>D.EXid[i]).filter(Boolean);go("quiz",{list:l,title:"錯題本"})},
 start:()=>{S.onboarded=true;save();tab("home")},
 notify:async()=>{if(!S.set.notify){if(!("Notification"in window))return alert("此瀏覽器不支援網頁通知；請使用「加入行事曆提醒」。");const p=await Notification.requestPermission();S.set.notify=p==="granted";if(!S.set.notify)alert("未取得通知權限。")}else S.set.notify=false;save();render()},
 ics:()=>ics(),
 exp:()=>{const t=$("bk");t.value=JSON.stringify(S);t.select()},
 imp:()=>{try{const o=JSON.parse($("bk").value);if(!o||!o.it||!o.set)throw 0;S=o;save();alert("匯入完成");render()}catch(e){alert("匯入失敗：不是有效的備份。")}},
 reset:()=>{if(confirm("確定清除所有學習紀錄？建議先匯出備份。")){localStorage.removeItem("kotoba7");load();S.onboarded=true;V={v:"home",p:{}};H=[];render()}}
};
document.addEventListener("click",e=>{const el=e.target.closest("[data-a]");if(!el||el.disabled)return;unlock();if(!/^(qsub|qshow|self|m3|snd|mute)$/.test(el.dataset.a))sfx(el.dataset.a==="flip"?"key":"tap");A[el.dataset.a]?.(el.dataset.v)});
document.addEventListener("change",e=>{const t=e.target;if(t.dataset.s){S.set[t.dataset.s]=isNaN(t.value)||t.type==="time"?t.value:+t.value;save()}if(t.dataset.r){S[t.dataset.r]=+t.value;save()}});
document.addEventListener("input",e=>{const t=e.target;if(t.dataset.f){(S.f??={})[t.dataset.f]=t.value;const pos=t.selectionStart;render();const n=document.querySelector("[data-f]");n.focus();n.setSelectionRange(pos,pos)}});
document.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.id==="ans"&&e.target.tagName==="INPUT"&&!e.isComposing)A.qsub()});
document.addEventListener("touchstart",unlock,{once:true,passive:true});
/* ===== v8：吉祥物・封面・適應性測驗・護照・新版首頁與外殼 ===== */
let BOT="",TOPT="",PROG=null;
const LV=["N5","N4","N3","N2","N1"];
const SC=[["駅","搭上旅程的第一班電車","N5 單字・假名・助詞"],["喫茶店","在街角咖啡廳點餐","N4 文法・動詞變化"],["商店街","探索日本的日常生活","N3 文法・情境"],["オフィス","體驗日本的工作生活","N2 進階表達"],["本屋","翻開一本日本生活雜誌","N1 高階文法・語感"]];
const rnd=a=>a[Math.floor(Math.random()*a.length)],shuf=a=>a.map(x=>[Math.random(),x]).sort((p,q)=>p[0]-q[0]).map(x=>x[1]);
/* ---------- 吉祥物：白色狐狸犬（6 種狀態） ---------- */
function fox(m="wait",s=96,bag=false){
  const k="#2b3a38",dot=(y)=>`<circle cx="45" cy="${y}" r="3.8" fill="${k}"/><circle cx="75" cy="${y}" r="3.8" fill="${k}"/>`;
  const arc=`<path d="M39 56q6-9 12 0M69 56q6-9 12 0" stroke="${k}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;
  const eyes={wait:dot(54),hello:dot(54),think:dot(51),happy:arc,cheer:arc,sad:dot(55)+`<path d="M38 47l13 3M82 47l-13 3" stroke="${k}" stroke-width="2.4" stroke-linecap="round"/>`}[m];
  const open=`<path d="M52 70q8 11 16 0z" fill="#e58f7a" stroke="${k}" stroke-width="2" stroke-linejoin="round"/>`;
  const mouth={happy:open,cheer:open,sad:`<path d="M54 76q6-6 12 0" stroke="${k}" fill="none" stroke-width="2.4" stroke-linecap="round"/>`,think:`<circle cx="60" cy="72" r="2.4" fill="${k}"/>`}[m]||`<path d="M53 70q3.5 4 7 0q3.5 4 7 0" stroke="${k}" fill="none" stroke-width="2.2" stroke-linecap="round"/>`;
  const ex={cheer:`<path d="M12 22l3 7 7 3-7 3-3 7-3-7-7-3 7-3zM104 14l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#f3c969"/><ellipse cx="22" cy="86" rx="7" ry="11" fill="#fffdf8" stroke="#cfc8b8" stroke-width="2" transform="rotate(-25 22 86)"/><ellipse cx="98" cy="86" rx="7" ry="11" fill="#fffdf8" stroke="#cfc8b8" stroke-width="2" transform="rotate(25 98 86)"/>`,
    think:`<circle cx="96" cy="26" r="3" fill="#9fb8c8"/><circle cx="104" cy="15" r="5" fill="#9fb8c8"/><ellipse cx="68" cy="88" rx="8" ry="6" fill="#fffdf8" stroke="#cfc8b8" stroke-width="2"/>`,
    hello:`<ellipse class="wave" cx="100" cy="80" rx="7" ry="11" fill="#fffdf8" stroke="#cfc8b8" stroke-width="2"/>`}[m]||"";
  return`<svg class="fox ${m==="wait"||m==="hello"?"bob":""}" width="${s}" height="${s}" viewBox="0 0 120 120" role="img" aria-label="白色狐狸犬"><path d="M34 100q-22-4-16-30q8 8 16 12z" fill="#fffdf8" stroke="#cfc8b8" stroke-width="2"/>${bag?`<rect x="78" y="80" width="28" height="32" rx="10" fill="#e59a62"/><rect x="82" y="92" width="20" height="9" rx="4" fill="#d28147"/>`:""}<ellipse cx="60" cy="102" rx="27" ry="16" fill="#fffdf8" stroke="#cfc8b8" stroke-width="2"/><path d="M30 42L24 8l26 16zM90 42l6-34-26 16z" fill="#fffdf8" stroke="#cfc8b8" stroke-width="2" stroke-linejoin="round"/><path d="M32 34l-2-14 11 7zM88 34l2-14-11 7z" fill="#f2c9b8"/><ellipse cx="60" cy="58" rx="40" ry="34" fill="#fffdf8" stroke="#cfc8b8" stroke-width="2"/><path d="M21 62q-5 8 3 12q-2 6 6 9M99 62q5 8-3 12q2 6-6 9" fill="none" stroke="#cfc8b8" stroke-width="2"/><circle cx="33" cy="66" r="6" fill="#f0b090" opacity=".45"/><circle cx="87" cy="66" r="6" fill="#f0b090" opacity=".45"/><ellipse cx="60" cy="68" rx="15" ry="11" fill="#fff"/>${eyes}<ellipse cx="60" cy="63" rx="4.5" ry="3.2" fill="${k}"/>${mouth}<path d="M32 88q28 18 56 0l-3 12q-25 12-50 0z" fill="#7fa87f"/><path d="M70 98l4 16 9-3-3-14z" fill="#6f9970"/>${ex}</svg>`;
}
function sceneSVG(){return`<svg class="scene8" viewBox="0 0 390 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe0e6"/><stop offset="1" stop-color="#f6efdd"/></linearGradient></defs><rect width="390" height="700" fill="url(#sk)"/><circle cx="318" cy="300" r="38" fill="#f3dd9a"/><g class="cloud c1" fill="#fff" opacity=".85"><ellipse cx="80" cy="110" rx="46" ry="14"/><ellipse cx="110" cy="100" rx="30" ry="14"/></g><g class="cloud c2" fill="#fff" opacity=".7"><ellipse cx="250" cy="200" rx="40" ry="11"/><ellipse cx="274" cy="192" rx="24" ry="11"/></g><g fill="#c9d6c5"><rect x="0" y="330" width="70" height="150"/><rect x="82" y="300" width="56" height="180"/><rect x="300" y="320" width="90" height="160"/></g><g fill="#d9cfb8"><rect x="150" y="350" width="60" height="130"/><rect x="226" y="335" width="60" height="145"/></g><rect x="104" y="372" width="170" height="108" rx="4" fill="#efe3c8"/><path d="M96 372h186l-10 30H106z" fill="#e59a62"/><path d="M118 372l-6 30M146 372l-4 30M174 372l-2 30M202 372v30M230 372l2 30M258 372l4 30" stroke="#fbf3df" stroke-width="7"/><rect x="170" y="414" width="38" height="66" rx="3" fill="#7a9d7a"/><rect x="120" y="416" width="40" height="34" rx="3" fill="#9fb8c8"/><rect x="222" y="416" width="40" height="34" rx="3" fill="#9fb8c8"/><text x="189" y="394" font-size="14" text-anchor="middle" fill="#fff" font-family="serif">珈琲</text><g><rect x="30" y="420" width="8" height="60" fill="#8a6f55"/><circle cx="34" cy="400" r="30" fill="#8fb08d"/><rect x="338" y="410" width="8" height="70" fill="#8a6f55"/><circle cx="342" cy="388" r="34" fill="#7a9d7a"/></g><rect y="476" width="390" height="8" fill="#b9b3a2"/><g class="train"><rect x="-420" y="440" width="410" height="38" rx="8" fill="#ece6d6"/><rect x="-420" y="462" width="410" height="8" fill="#7fa87f"/><g fill="#9fb8c8"><rect x="-400" y="448" width="34" height="12" rx="2"/><rect x="-350" y="448" width="34" height="12" rx="2"/><rect x="-300" y="448" width="34" height="12" rx="2"/><rect x="-250" y="448" width="34" height="12" rx="2"/><rect x="-200" y="448" width="34" height="12" rx="2"/><rect x="-150" y="448" width="34" height="12" rx="2"/><rect x="-100" y="448" width="34" height="12" rx="2"/><rect x="-50" y="448" width="34" height="12" rx="2"/></g></g><rect y="500" width="390" height="200" fill="#d8cfb8"/><path d="M0 560h390" stroke="#f6efdd" stroke-width="3" stroke-dasharray="22 16"/><rect y="640" width="390" height="60" fill="#9db59a"/></svg>`}
/* ---------- 適應性測驗 ---------- */
function mkQ(lv,type,used){
  const level=LV[lv];
  if(type==="grammar"){
    const base=D.ex.filter(e=>e.kind==="g"&&e.type==="填空"&&e.level===level&&!e.orphan&&e.q.includes("（　）")&&e.a0);
    const pool=base.filter(e=>!used.has(e.id));if(!pool.length)return null;
    const e=rnd(pool),c=plain(e.a0),ds=shuf([...new Set(base.map(x=>plain(x.a0)).filter(x=>x!==c))]).slice(0,3);
    if(ds.length<3)return null;
    return{id:e.id,lv,type,q:e.q,opts:shuf([c,...ds]),a:c,why:e.why};
  }
  const all=D.v.filter(v=>v.level===level&&v.meaning&&v.kana),pool=all.filter(v=>!used.has(v.id));if(all.length<4||!pool.length)return null;
  const v=rnd(pool),rd=Math.random()<.4,key=rd?"kana":"meaning",c=v[key],ds=shuf([...new Set(all.map(x=>x[key]).filter(x=>x!==c))]).slice(0,3);
  if(ds.length<3)return null;
  return{id:v.id,lv,type:"vocab",q:rd?`「${v.word}」の読み方は？`:`「${v.word}（${v.kana}）」的意思是？`,opts:shuf([c,...ds]),a:c,why:`${v.word}（${v.kana}）：${v.meaning}`};
}
function nextQ(){const t=S.pt,used=new Set(t.used),n=k=>t.log.filter(x=>x.type===k).length;
  const order=n("vocab")<=n("grammar")?["vocab","grammar"]:["grammar","vocab"];
  for(const d of [0,-1,1,-2,2])for(const ty of order){const lv=t.lv+d;if(lv<0||lv>4)continue;const q=mkQ(lv,ty,used);if(q)return q}
  return null}
function tDone(){const t=S.pt,n=t.log.length;if(n>=25)return true;if(n<10)return false;
  const f=k=>{const s=t.st[k];return s&&s.ng>=2&&s.ng>s.ok},p=k=>{const s=t.st[k];return s&&s.ok>=2&&s.ok>s.ng};
  if(p(4))return true;for(let k=0;k<5;k++)if(f(k)&&(k===0||p(k-1)))return true;return false}
function tAnswer(pick){const t=S.pt,q=t.cur,ok=pick!==null&&q.opts[pick]===q.a,s=t.st[q.lv]??={ok:0,ng:0};
  t.log.push({id:q.id,lv:q.lv,type:q.type,q:q.q,opts:q.opts,a:q.a,why:q.why,pick:pick===null?null:q.opts[pick],ok});t.used.push(q.id);ok?s.ok++:s.ng++;
  const last=t.log.filter(x=>x.lv===q.lv).slice(-2);st={mood:"think",msg:"收到！下一題。"};
  if(last.length===2&&last.every(x=>x.ok)&&t.lv<4){t.lv++;st.stamp=q.lv;sfx("done")}else{if(last.length===2&&last.every(x=>!x.ok)&&t.lv>0)t.lv--;sfx("tap")}
  t.cur=null;
  if(tDone()||!(t.cur=nextQ())){finishTest();H=[];V={v:"result",p:{}}}else save();
  render(1)}
function finishTest(){const t=S.pt,p=k=>{const s=t.st[k];return s&&s.ok>=2&&s.ok>s.ng};let est=-1;for(let k=0;k<5;k++)if(p(k))est=k;
  const b0=Math.max(0,est),ab={vocab:{ok:0,n:0},grammar:{ok:0,n:0}};t.log.forEach(x=>{const a=ab[x.type];a.n++;if(x.ok)a.ok++});
  S.pr={date:TODAY(),level:LV[b0],idx:b0,noPass:est<0,ab,stamps:LV.filter((_,k)=>p(k)),mins:[15,15,20,25,30][b0],nv:[5,8,10,10,10][b0],ng:[1,1,2,2,2][b0],log:t.log};
  S.stamps=[...new Set([...(S.stamps||[]),...S.pr.stamps])];S.card1??={date:TODAY(),level:S.pr.level};S.onboarded=true;S.xp=(S.xp||0)+50;delete S.pt;save();sfx("done")}
/* ---------- 畫面 ---------- */
const NAV=[["home","首頁"],["learn","學習"],["explore","探索"],["col","收藏"],["me","我的"]];
const GRP={gl:"learn",vl:"learn",rl:"learn",rev:"learn",gdet:"learn",vdet:"learn",rdet:"learn",quiz:"learn",conv:"explore",cdet:"explore",set:"me"};
const FOCUS=new Set(["gdet","vdet","rdet","quiz","test","cdet","result","ptstart","adj","vg"]);
const TITLES={vg:"単語ゲーム",home:"今日の手帳",learn:"學習",explore:"探索",col:"收藏",me:"我的",gl:"文法",vl:"単語",rl:"読解",rev:"復習",conv:"會話",cdet:"會話",gdet:"文法",vdet:"単語",rdet:"読解",quiz:"練習",test:"日本語の旅へ！",result:"旅行護照",set:"設定",ptstart:"はじめに",adj:"選擇程度"};
const THEME={vg:"v",gl:"g",gdet:"g",vl:"v",vdet:"v",rl:"r",rdet:"r",conv:"t",cdet:"t",test:"t",result:"t",rev:"v"};
function topHtml(){const root=NAV.some(n=>n[0]===V.v);
  return`<div class="topin">${H.length&&!root?b("back","","‹","ghost icon",'aria-label="返回"'):'<span class="brand">ことば日和</span>'}<div class="ttl">${esc(TOPT||TITLES[V.v]||"")}</div><span class="chip">★ ${S.xp||0}</span></div>${PROG!==null?`<div class="pbar"><i style="width:${Math.round(PROG*100)}%"></i></div>`:""}`}
function render(anim){
  BOT="";PROG=null;TOPT="";REG=[];TT=[];
  const sc=$("app").scrollTop;
  document.body.classList.toggle("noruby",!S.ruby);document.body.classList.toggle("rm",!!S.rm);
  $("app").innerHTML=(VIEWS[V.v]||VIEWS.home)();
  if(!anim)$("app").querySelectorAll(".enter").forEach(e=>e.classList.remove("enter"));
  const full=V.v==="cover",focus=FOCUS.has(V.v),g=GRP[V.v]||V.v;
  $("shell").className=(full?"full ":"")+"th-"+(THEME[V.v]||"home");
  $("top").innerHTML=full?"":topHtml();
  $("bot").innerHTML=full?"":focus?`<div class="actbar">${BOT||b("back","","← 返回","pri main")}</div>`:`<div class="nav">${NAV.map(([k,t])=>`<button class="${g===k?"on":""}" data-a="tab" data-v="${k}"><i class="ic ic-${k}"></i>${t}</button>`).join("")}</div>`;
  $("app").scrollTop=anim?0:sc;
}
const tile=(c,k,t,sub,v,p={})=>`<button class="stk t-${c}" data-a="nav" data-v="${L(v,p)}"><b>${k}</b><span>${t}</span><small>${sub}</small></button>`;
Object.assign(VIEWS,{
cover(){const has=S.onboarded||S.migrated,pt=S.pt&&S.pt.log.length;
  return`<div class="cover8">${sceneSVG()}<div class="ctitle"><span class="k">KOTOBA BIYORI</span><h1>${rb("ことば[日和|びより]。")}</h1><p>日本語の旅、はじまり。</p><p class="hand">毎日、少しずつ。</p></div><div class="fox-wrap">${fox("hello",150,true)}</div><div class="cbtn">${b("ptgo","",pt?"繼續我的測驗":"開始我的日文冒險","pri big")}${has?b("resume","","繼續我的旅程","big"):""}${b("go2","adj","我已經知道自己的程度","link")}</div></div>`},
ptstart(){const o=[["完全沒學過",0],["學過一點（能說簡單句子）",1],["有一定基礎（日常對話沒問題）",2],["程度不錯（想挑戰進階內容）",3]];
  return`<div class="enter">${fox("hello",84)}<h2>${rb("[日本語|にほんご]の[旅|たび]へ！")}</h2><p>5 個場景、約 10～25 題。<br>你曾經學過日文嗎？（只用來決定起點）</p>${o.map(([t,v])=>`<button class="opt" data-a="pts" data-v="${v}">${t}</button>`).join("")}${S.pt?`<div class="card"><p>你有一場暫停中的測驗（已答 ${S.pt.log.length} 題）。</p>${b("ptresume","","繼續上次測驗","pri")}</div>`:""}<p class="mute small">測驗結果是平台內部的學習建議，並非正式 JLPT 成績。作答中不顯示對錯，完成後統一公布。</p></div>`},
test(){const t=S.pt;if(!t)return VIEWS.ptstart();if(!t.cur){t.cur=nextQ();if(!t.cur){finishTest();V={v:"result",p:{}};return VIEWS.result()}save()}
  const q=t.cur,sc=SC[q.lv];TOPT=`STAGE ${p2(q.lv+1)}｜${sc[0]}`;PROG=Math.min(1,t.log.length/25);
  BOT=`<div class="act">${b("tidk","","我不知道","ghost")}${b("tconf","","確認答案","pri main",st.sel===undefined?"disabled":"")}</div>`;
  return`<div class="enter stage s${q.lv}"><div class="stagecard"><span class="k">STAGE ${p2(q.lv+1)} / ${sc[2]}</span><b>${sc[0]}</b><p>${sc[1]}</p></div><div class="fox-row">${fox(st.mood||"wait",64)}<div class="bubble">${esc(st.msg||"どれかな？")}</div></div><h2 class="qtext">${rb(q.q)}</h2>${q.opts.map((o,i)=>`<button class="opt ${st.sel===i?"sel":""}" data-a="tsel" data-v="${i}">${rb(o)}</button>`).join("")}${st.stamp!==undefined?`<div class="stampfx"><b>${LV[st.stamp]}</b><span>旅行印章 GET</span></div>`:""}</div>`},
result(){const r=S.pr;if(!r)return VIEWS.ptstart();
  BOT=`<div class="act">${b("go2","adj","調整程度","ghost")}${b("passstart","","開始我的學習旅程","pri main")}</div>`;
  const m=(n,a)=>a.n>=4?`<p>${n}<b>${Math.round(100*a.ok/a.n)}%</b><small>（${a.ok}/${a.n}）</small></p><div class="meter"><i style="width:${100*a.ok/a.n}%"></i></div>`:`<p>${n}<small>尚未充分評估（作答 ${a.n} 題）</small></p><div class="meter dash"></div>`;
  const v=r.ab.vocab,g=r.ab.grammar,sv=v.n>=4&&g.n>=4,pv=v.ok/(v.n||1),pg=g.ok/(g.n||1);
  const strong=!sv?"資料不足，暫不判定":Math.abs(pv-pg)<.1?"單字與文法表現均衡":pv>pg?"單字":"文法",weak=!sv?"請多做幾題後再評估":Math.abs(pv-pg)<.1?"可往下一級挑戰":pv>pg?"文法":"單字";
  return`<div class="enter passport"><div class="ph"><span class="k">PASSPORT</span><b>日本語旅行護照</b></div><div class="plv"><div class="stamp">${r.level}</div><div><span class="mute small">建議學習程度</span><h2>${r.level}${r.noPass?"（基礎打底）":""}</h2><p class="mute small">${r.date}</p></div>${fox("cheer",84)}</div>
  ${m("單字能力　",v)}${m("文法能力　",g)}${m("閱讀能力　",{n:0,ok:0})}${m("情境理解　",{n:0,ok:0})}<p class="mute small">閱讀與情境題目目前教材不足，後續補齊後才會納入評估。</p>
  <div class="two"><div><span class="k">擅長</span><p>${strong}</p></div><div><span class="k">建議加強</span><p>${weak}</p></div></div>
  <div class="card"><span class="k">建議學習計畫</span><p>每日 ${r.mins} 分鐘：新單字 ${r.nv}、新文法 ${r.ng}、複習 10、閱讀 1 篇。</p></div>
  <div class="stamps">${LV.map(l=>`<span class="${r.stamps.includes(l)?"got":""}">${l}</span>`).join("")}</div><p class="hand c">第一張旅程紀念卡已放入「收藏」</p>
  <details class="card"><summary>答案與解析（${r.log.length} 題）</summary>${r.log.map((x,i)=>`<p><b>${i+1}.</b> ${rb(x.q)}<br>${x.ok?'<span class="good">○</span>':'<span class="bad">✕</span>'} 你的答案：${x.pick===null?"不知道":esc(x.pick)}　正解：${rb(x.a)}<br><span class="mute small">${esc(x.why)||""}</span></p>`).join("")}</details></div>`},
adj(){const cur=st.lv??LV.indexOf(S.set.level);
  BOT=`<div class="act">${b("adjok","","確認程度","pri main")}</div>`;
  return`<div class="enter">${fox("wait",84)}<h2>選擇你的學習程度</h2><p class="mute">之後可以隨時在設定中更改。</p>${LV.map((l,i)=>`<button class="opt ${cur===i?"sel":""}" data-a="adjsel" data-v="${i}"><b>${l}</b>　${["入門・基礎","初級・日常","中級・生活","中上級・工作","高級・語感"][i]}</button>`).join("")}</div>`},
home(){const P=plan(),T=P.tasks,d=new Date(),h=d.getHours(),dn=T.filter(x=>x.done).length,open=T.length-dn;
  const row=(n,f,u)=>{const a=T.filter(f),c=a.filter(x=>x.done).length;return a.length?`<li class="${c===a.length?"ok":""}"><span>${n}</span><b>${a.length}${u}</b><em>${c===a.length?"✓":c+"/"+a.length}</em></li>`:""};
  const rows=row("単語",x=>x.k==="v"&&!x.rev,"個")+row("文法",x=>x.k==="g"&&!x.rev,"個")+row("閱讀",x=>x.k==="r","篇")+row("復習",x=>x.rev,"題");
  const done=T.length&&!open,s=streak(),msg=done?"今日もよくできました！":s>1?`連續 ${s} 天，今天也一起走吧。`:"今日は何から始める？";
  const un=D.r.find(r=>!S.read[r.id]&&r.level===S.set.level)||D.r.find(r=>!S.read[r.id]);
  const pool=D.g.filter(g=>g.examples.length),q=pool[(d.getFullYear()*372+d.getMonth()*31+d.getDate())%pool.length],e=q.examples[0];
  return`<div class="enter home8"><div class="datebar"><span class="k">${ymd(d)}</span><span class="hand">${h<11?"おはようございます":h<18?"こんにちは":"こんばんは"}</span></div>
  <section class="journal"><i class="tape"></i><div class="jrow">${fox(done?"cheer":"hello",88)}<div class="bubble">${msg}</div></div><h2 class="jt">今日のミッション<small>今日學習任務・${S.set.level}</small></h2><ul class="mission">${rows||"<li><span>今日の分はありません</span></li>"}</ul><div class="meter"><i style="width:${T.length?100*dn/T.length:0}%"></i></div><p class="mute small">${dn} / ${T.length} 完成</p>${open?b("today","","開始今日學習 →","pri big"):'<p class="hand">全部完成！明天見。</p>'}</section>
  <div class="chips"><span>★ ${S.xp||0} XP</span><span>連續 ${s} 天</span><span>待複習 ${due().length}</span></div>
  ${S.last?`<div class="card">${b("cont","","▶ 繼續上次學習")}</div>`:""}
  ${un?`<div class="card"><span class="k">今日の読解</span><h3>${esc(un.title)}</h3>${nv("開始閱讀 →","rdet",{id:un.id})}</div>`:""}
  <div class="card"><span class="k">今日の一句</span><p style="font-size:18px">${rb(e.ruby||e.ja)}</p><p class="mute small">${esc(e.zh)}　${tts(e.ja)}</p></div>
  <div class="stks">${tile("g","文","文法","N5–N1","gl")}${tile("v","単","単語","翻卡","vl")}${tile("r","読","読解","每日一篇","rl")}${tile("t","旅","旅の日本語","旅遊會話","conv",{k:"t"})}${tile("b","仕","仕事の日本語","商務會話","conv",{k:"b"})}</div></div>`},
learn(){return`<div class="enter"><span class="k">STUDY</span><h2>今天想學什麼？</h2><div class="stks big2">${tile("g","文","文法","已學 "+Object.keys(S.it).filter(i=>i[0]==="G").length,"gl")}${tile("v","単","単語","已學 "+Object.keys(S.it).filter(i=>i[0]==="V").length,"vl")}${tile("r","読","読解","已讀 "+Object.keys(S.read).length,"rl")}${tile("b","復","復習","待複習 "+due().length,"rev")}</div></div>`},
explore(){return`<div class="enter"><span class="k">EXPLORE</span><h2>出かけよう</h2><p class="mute">選一個情境，跟著狐狸犬練習說日文。</p><div class="stks big2">${tile("t","旅","旅の日本語","旅遊情境",'conv',{k:"t"})}${tile("b","仕","仕事の日本語","商務情境","conv",{k:"b"})}</div><div class="card"><span class="k">COMING SOON</span><p class="mute">日本地圖與更多場景將在後續階段推出。</p></div></div>`},
col(){const sp=S.stamps||[],fv=Object.keys(S.favs);
  return`<div class="enter"><span class="k">COLLECTION</span><h2>旅行印章</h2><div class="stamps">${LV.map((l,i)=>`<span class="${sp.includes(l)?"got":""}" title="${SC[i][0]}">${sp.includes(l)?l:"？"}<small>${SC[i][0]}</small></span>`).join("")}</div>${sp.length?"":'<p class="mute small">完成「日本語の旅へ！」測驗即可取得印章。</p>'}
  <h3>旅程紀念卡</h3>${S.card1?`<div class="card souvenir">${fox("happy",64)}<div><b>第一張旅程紀念卡</b><p class="mute small">${S.card1.date}　起點 ${S.card1.level}</p></div></div>`:`<p class="mute">尚未取得。</p>`}
  <h3>收藏的教材（${fv.length}）</h3>${fv.map(id=>D.G[id]?nv(esc(D.G[id].name),"gdet",{id},"","style='margin:3px'"):D.V[id]?nv(esc(D.V[id].word),"vdet",{id},"","style='margin:3px'"):"").join("")||'<p class="mute">在文法或單字頁按「☆ 收藏」。</p>'}</div>`}
});
/* ---------- 事件 ---------- */
Object.assign(A,{
 ptgo:()=>go("ptstart"),resume:()=>{S.onboarded=true;save();tab("home")},
 pts:v=>{S.pt={lv:+v,start:+v,log:[],st:{},used:[],cur:null};save();go("test")},ptresume:()=>go("test"),
 tsel:v=>{st.sel=+v;st.stamp=undefined;st.mood="think";st.msg="";render()},
 tconf:()=>{if(st.sel!==undefined)tAnswer(st.sel)},tidk:()=>tAnswer(null),
 passstart:()=>{const r=S.pr;S.set.level=r.level;S.set.mins=r.mins;S.set.nv=r.nv;S.set.ng=r.ng;S.onboarded=true;delete S.plan[TODAY()];save();sfx("done");tab("home")},
 adjsel:v=>{st.lv=+v;render()},
 adjok:()=>{const i=st.lv??LV.indexOf(S.set.level),pr=S.pr;S.set.level=LV[i];if(pr&&pr.idx===i){S.set.mins=pr.mins}S.onboarded=true;delete S.plan[TODAY()];save();tab("home")},
 rm:()=>{S.rm=!S.rm;save();render()}
});
if(window.visualViewport){const fit=()=>{const e=$("shell");if(e)e.style.height=window.visualViewport.height+"px"};visualViewport.addEventListener("resize",fit);fit()}

/* ===== v9：ことば研究室・単語ゲーム・読みもの・会話ロールプレイ ===== */
const vw=()=>D._vw??=Object.fromEntries(D.v.map(v=>[v.word,v]));
const rbw=t=>esc(t).replace(RB,'<ruby class="w" data-a="word" data-v="$1|$2">$1<rt>$2</rt></ruby>');
const bump=ok=>{const d=S.days[TODAY()]??={n:0,ok:0,tot:0};d.tot++;if(ok)d.ok++;S.xp=(S.xp||0)+(ok?10:3);save()};
const splitPlus=s=>{const o=[];let d=0,c="";for(const ch of s){if("（(".includes(ch))d++;if("）)".includes(ch))d--;if((ch==="＋"||ch==="+")&&!d){o.push(c.trim());c=""}else c+=ch}if(c.trim())o.push(c.trim());return o};
const chipCls=t=>/動詞|辞書形|ます形|ない形|て形|た形|普通形|意向形|可能形/.test(t)?"cv":/名詞/.test(t)?"cn":/形容/.test(t)?"ca":"cg";
const gcore=g=>plain(g.name).split("／")[0].replace(/[〜～]/g,"");
function structure(g){const p=splitPlus(g.connect||"");if(!p.length)return'<p class="mute">（接續待補）</p>';
  const has=p.some(x=>x.includes(gcore(g)));
  return`<div class="struct">${p.map(x=>`<span class="ch ${chipCls(x)}">${esc(x)}</span>`).join("<i>＋</i>")}${has?"":`<i>＋</i><span class="ch cg main">${esc(gcore(g))}</span>`}<i>＋</i><span class="ch cx">後句</span></div><p class="mute small"><span class="ch cv">動詞</span><span class="ch cn">名詞</span><span class="ch ca">形容詞</span><span class="ch cg">文法／助詞</span></p>`}
function hasPat(g,v){const n=norm(v);return plain(g.name).split("／").some(a=>{const ps=a.split(/[〜～]/).map(s=>s.trim()).filter(Boolean);return ps.length&&ps.every(p=>n.includes(norm(p)))})}
function sheet(){const p=st.pop;if(!p)return"";
  if(p.g){const g=D.G[p.g];return`<div class="sheet"><b>${esc(g.name)}</b> <span class="tag">${g.level}</span><p>${esc(g.meaning)}</p><p class="mute small">接續：${esc(g.connect)}</p><div class="bar">${nv("完整教材 →","gdet",{id:g.id},"pri")}${b("popx","","關閉")}</div></div>`}
  const v=vw()[p.w];return`<div class="sheet"><ruby>${esc(p.w)}<rt>${esc(p.r)}</rt></ruby>${v?` <span class="tag">${v.level}</span><p>${esc(v.meaning)}</p><p class="mute small">${esc(v.pos)||"詞性：待補"}</p>`:'<p class="mute">本教材庫尚未收錄此單字。</p>'}<div class="bar">${b("myw",p.w+"|"+p.r,"＋ 加入單字本")}${b("popx","","關閉","pri")}</div></div>`}
/* ---------- 文法研究室（5 頁籤） ---------- */
const mcFrom=g=>{const e=(D.EX[g.id]||[]).find(x=>x.mode==="fixed"&&x.type==="填空"&&x.q.includes("（　）"));if(!e)return null;
  const c=plain(e.a0),ds=shuf([...new Set(D.ex.filter(x=>x.kind==="g"&&x.type==="填空"&&x.level===e.level&&x.a0&&plain(x.a0)!==c).map(x=>plain(x.a0)))]).slice(0,3);
  return ds.length<3?null:{q:e.q,opts:shuf([c,...ds]),a:c,why:e.why}};
const errOf=g=>{const m=(g.errors||"").match(/✕\s*(.+?)\s*→\s*○\s*([^（(\n]+)(?:[（(](.*?)[）)])?/);return m?{q:"哪一句才是正確的？",opts:shuf([m[1].trim(),m[2].trim()]),a:m[2].trim(),why:m[3]||g.errors}:null};
const chunk=s=>s.match(/.+?(?:から|まで|より|[はがをにでとものへやか、。]|$)/g).filter(Boolean);
function orderInit(g){const e=g.examples[(st.oi||0)%g.examples.length],ja=plain(e.ja),ch=chunkA(ja);st.or={ja,zh:e.zh,pool:shuf(ch.map((t,i)=>({t,i}))),ans:[],res:null}}
function gTab(g,T){
  if(g.tier==="index")return'<div class="card"><p>此文法目前只有目錄索引，尚未有詳解，因此不列入每日新教材。</p></div>';
  if(T==="解說")return`<h3>句型結構</h3>${structure(g)}<h3>詳解</h3><p>${esc(g.detail)||"（待補）"}</p><div class="rule"><span class="k">後方限制</span><p>${esc(g.limit)||"（待補）"}</p></div>${g.scene||g.tone?`<div class="rule"><span class="k">使用情境・語氣・正式程度</span><p>${esc(g.scene||"")}${g.scene&&g.tone?"／":""}${esc(g.tone||"")}</p></div>`:'<div class="rule"><span class="k">語感・正式程度・口語與書面</span><p class="mute">這幾項資料尚未建立（待補）。</p></div>'}${g.errors?`<h3>常見錯誤</h3><p>${esc(g.errors)}</p>`:""}${g.similar?`<h3>相似文法</h3><p>${esc(g.similar)}</p>`:""}`;
  if(T==="例句")return`<div class="bar fit">${b("slow","",st.slow?"語速：慢":"語速：正常")}${b("zhs","",st.hz?"顯示翻譯":"隱藏翻譯")}</div>`+g.examples.map((e,i)=>`<div class="ex"><p>${rbw(e.ruby||e.ja)}</p><p class="mute" style="font-size:15px;${st.hz?"visibility:hidden":""}">${esc(e.zh)}</p><div class="bar fit">${b("gsay",e.ja,"▶ 朗讀")}${b("fe",g.id+"#"+i,(S.fe||{})[g.id+"#"+i]?"★ 已收藏":"☆ 收藏")}</div></div>`).join("")+`<p class="mute small">目前 ${g.examples.length} 句（目標 5 句，其餘待補）。點擊帶振假名的單字可查看意思。</p>`;
  if(T==="比較"){const names=(g.similar||"").split(/[、，;；\n]/).map(x=>x.trim()).filter(Boolean),ex0=x=>x.examples[0]?rb(x.examples[0].ruby||x.examples[0].ja):"";
    const rows=names.map(n=>{const nm=n.replace(/[（(].*$/,"").replace(/[〜～]/g,""),o=D.g.find(x=>x.id!==g.id&&x.tier!=="index"&&plain(x.name).replace(/[〜～]/g,"")===nm);return o?`<tr><td><b>${esc(o.name)}</b></td><td>${esc(o.meaning)}<br><span class="mute small">${esc(o.connect)}</span></td><td>${ex0(o)}</td></tr>`:`<tr><td><b>${esc(n)}</b></td><td colspan="2" class="mute">本教材庫尚無此文法詳解</td></tr>`}).join("");
    return`<div class="card"><table><tr><td><b>${esc(g.name)}</b></td><td>${esc(g.meaning)}<br><span class="mute small">${esc(g.connect)}</span></td><td>${ex0(g)}</td></tr>${rows}</table></div>${g.similar?"":'<p class="mute">相似文法資料待補。</p>'}<p class="mute small">「同一情境不同文法的對照例句、語感與正式程度」尚未建立（待補）。</p>`}
  if(T==="應用"){const e=g.examples[0],r=st.cmp;return`<h3>自由造句</h3><p>請用「${esc(g.name)}」寫一句自己的句子。</p><textarea data-n="c${g.id}">${esc(S.notes["c"+g.id]||"")}</textarea><div class="bar">${b("gcmp","","檢查句型","pri")}${b("showref","","參考例句")}</div>${r?`<div class="fb ${r==="y"?"good":"bad"} pop">${r==="e"?"請先輸入句子。":r==="y"?"✓ 偵測到目標句型。":"未偵測到目標句型。"}</div>`:""}${st.ref?`<div class="ex">${rb(e.ruby||e.ja)}</div>`:""}<p class="mute small">⚠ 自由作答無法自動批改文法，只比對是否出現目標句型。</p><h3>中文翻日文</h3><div class="ex"><p>${esc(e.zh)}</p></div><textarea data-n="t${g.id}">${esc(S.notes["t"+g.id]||"")}</textarea>${b("showtr","","顯示參考答案")}${st.tr?`<div class="ex">${rb(e.ruby||e.ja)}</div>`:""}<p class="mute small">翻譯可有多種說法，請自行對照。</p>`}
  /* 練習 */
  const m=st.gp||"menu",ch=st.ch,o=st.or;
  if(m==="menu"||m==="cloze"||(m==="mc"||m==="err")&&!ch||m==="order"&&!o)return`<p class="mute">選一種練習方式：</p><div class="stks"><button class="stk t-g" data-a="gp" data-v="mc"><b>選</b><span>文法選擇</span></button><button class="stk t-v" data-a="gp" data-v="order"><b>組</b><span>句子重組</span></button><button class="stk t-r" data-a="gp" data-v="err"><b>誤</b><span>找出錯誤（二選一）</span></button><button class="stk t-t" data-a="gp" data-v="cloze"><b>填</b><span>填空練習（${(D.EX[g.id]||[]).length} 題）</span></button></div>${m==="mc"||m==="err"?'<p class="mute">此文法目前沒有這種題目（待補）。</p>':""}<p class="mute small">尚未製作：語感辨識。</p>`;
  if(m==="mc"||m==="err"){BOT=ch.res?`<div class="act">${b("gp","menu","練習選單","ghost")}${b("gnext","","下一個文法 →","pri main")}</div>`:`<div class="act">${b("gp","menu","返回","ghost")}${b("chok","","確認答案","pri main",ch.pick===undefined?"disabled":"")}</div>`;
    return`<h3>${m==="mc"?"選出最適合的文法":"找出錯誤"}</h3><div class="ex">${m==="mc"?rb(ch.q):esc(ch.q)}</div>${ch.opts.map((x,i)=>`<button class="opt ${ch.res?(x===ch.a?"right":i===ch.pick?"wrong":""):ch.pick===i?"sel":""}" data-a="chp" data-v="${i}" ${ch.res?"disabled":""}>${esc(x)}</button>`).join("")}${ch.res?`<div class="fb ${ch.res==="y"?"good":"bad"} pop">${ch.res==="y"?"○ 正確":"✕ 不正確"}　正解：${esc(ch.a)}<br>${esc(ch.why)||"（解析待補）"}</div>`:""}`}
  if(m==="order"){BOT=o.res?`<div class="act">${b("onext","","下一句","ghost")}${b("gnext","","下一個文法 →","pri main")}</div>`:`<div class="act">${b("oclr","","清除","ghost")}${b("ook","","確認答案","pri main",o.ans.length?"":"disabled")}</div>`;
    return`<h3>點擊詞語，排成完整句子</h3><p class="mute">${esc(o.zh)}</p><div class="ans">${o.ans.map((k,j)=>`<button class="ck on" data-a="orm" data-v="${j}">${esc(o.pool.find(x=>x.i===k).t)}</button>`).join("")||'<span class="mute small">（點下方詞語）</span>'}</div><div class="bank">${o.pool.map(x=>`<button class="ck" data-a="oadd" data-v="${x.i}" ${o.ans.includes(x.i)||o.res?"disabled":""}>${esc(x.t)}</button>`).join("")}</div>${o.res?`<div class="fb ${o.res==="y"?"good":"bad"} pop">${o.res==="y"?"○ 正確":"✕ 與原句不同"}　原句：${esc(o.ja)}</div>`:""}<p class="mute small">詞語切分為自動切分，語序可能不只一種；此處以原句為準。</p>`}
  return"";
}
VIEWS.gdet=function(){const g=D.G[V.p.id];S.last={k:"g",id:g.id};const T=st.gt||"解說";seqPager();
  return`<div class="enter gram"><span class="k">${g.level} / ${g.id}</span> ${tier(g)}<h2 class="gname">${esc(g.name)}</h2><p>${esc(g.meaning)}　${fav(g.id)}</p><div class="seg">${["解說","例句","比較","應用","練習"].map(t=>`<button class="${T===t?"on":""}" data-a="gt" data-v="${t}">${t}</button>`).join("")}</div>${gTab(g,T)}${sheet()}</div>`};
/* ---------- 単語ゲーム ---------- */
const vpool=()=>{let p=D.v.filter(v=>v.level===S.set.level&&v.kana&&v.meaning);if(p.length<8)p=D.v.filter(v=>v.kana&&v.meaning);return p};
const vopts=(v,key)=>shuf([v,...shuf(vpool().filter(x=>x.id!==v.id&&x[key]!==v[key])).slice(0,3)]);
const spellQ=()=>{const p=vpool().filter(x=>{const n=Array.from(x.kana).length;return n>=2&&n<=7}),v=rnd(p);return{v,tiles:shuf(Array.from(v.kana).map((c,i)=>({c,i}))),ans:[],res:null}};
const listenQ=()=>{const v=rnd(vpool());return{v,opts:vopts(v,"word"),pick:undefined,res:null}};
const timedQ=()=>{const v=rnd(vpool());return{v,opts:vopts(v,"meaning")}};
function vgEnd(ok,n){const g=st.vg;g.fin={ok,n};S.xp=(S.xp||0)+ok*5+15;save();sfx("done")}
function timedEnd(){const g=st.vg;if(!g||g.fin)return;const k="t"+g.dur,best=(S.best??={})[k]||0,nb=g.ok>best;if(nb)S.best[k]=g.ok;g.fin={ok:g.ok,n:g.n,nb};S.xp=(S.xp||0)+g.ok*3+(nb?20:5);save();sfx("done");render()}
VIEWS.vg=function(){const g=st.vg;TOPT="単語ゲーム";
  if(!g){BOT=b("back","","← 返回","pri main");const best=S.best||{};
    return`<div class="enter"><span class="k">VOCABULARY GAMES</span><h2>ことばコレクション</h2><p class="mute">出題範圍：${S.set.level} 單字（不足時混合各級）。</p><div class="stks"><button class="stk t-v" data-a="nav" data-v="${L("vl",{})}"><b>翻</b><span>翻卡記憶</span><small>單字列表</small></button><button class="stk t-g" data-a="vgo" data-v="match"><b>配</b><span>單字配對</span></button><button class="stk t-r" data-a="vgo" data-v="spell"><b>拼</b><span>假名拼字</span></button><button class="stk t-t" data-a="vgo" data-v="listen"><b>聽</b><span>聽音辨字</span></button><button class="stk t-b" data-a="vgo" data-v="t60"><b>60</b><span>記憶挑戰 60 秒</span><small>最佳 ${best.t60||0}</small></button><button class="stk t-b" data-a="vgo" data-v="t90"><b>90</b><span>記憶挑戰 90 秒</span><small>最佳 ${best.t90||0}</small></button></div><p class="mute small">情境填空：單字例句尚未建立，暫未開放。</p></div>`}
  const end=g.fin?`<div class="card pop"><h3>完成！</h3><p>${g.g==="timed"?`答對 ${g.fin.ok} 題${g.fin.nb?"（新紀錄！）":""}`:`答對 ${g.fin.ok} / ${g.fin.n}`}　${fox("cheer",64)}</p></div>`:"";
  if(g.fin)BOT=`<div class="act">${b("vgo","menu","遊戲選單","ghost")}${b("vgo",g.g==="timed"?"t"+g.dur:g.g,"再玩一次","pri main")}</div>`;
  if(g.g==="match"){if(!g.fin)BOT=`<div class="act">${b("vgo","menu","結束","ghost")}</div>`;const sel=(s,i)=>g.sel&&g.sel.s===s&&g.sel.i===i?"sel":"";
    return`<div class="enter"><h3>單字配對　<small>${Object.keys(g.done).length} / ${g.w.length}</small></h3><div class="mgrid"><div>${g.L.map(i=>`<button class="mt ${g.done[i]?"ok":""} ${sel("L",i)}" data-a="mp" data-v="L${i}" ${g.done[i]?"disabled":""}>${esc(g.w[i].word)}<small>${esc(g.w[i].kana)}</small></button>`).join("")}</div><div>${g.R.map(i=>`<button class="mt ${g.done[i]?"ok":""} ${sel("R",i)}" data-a="mp" data-v="R${i}" ${g.done[i]?"disabled":""}>${esc(g.w[i].meaning)}</button>`).join("")}</div></div><p class="mute small">失誤 ${g.miss} 次</p>${end}</div>`}
  if(g.g==="spell"){const v=g.v,ans=g.ans.map(k=>g.tiles.find(x=>x.i===k).c).join("");
    BOT=g.fin?BOT:g.res?`<div class="act">${b("vgo","menu","結束","ghost")}${b("snext","","下一題 →","pri main")}</div>`:`<div class="act">${b("sclr","","清除","ghost")}${b("sok","","確認答案","pri main")}</div>`;
    return`<div class="enter"><h3>假名拼字　<small>${g.n+1} / 5</small></h3><div class="ex"><b style="font-size:26px">${esc(v.word)}</b><p class="mute">${esc(v.meaning)}</p></div><div class="ans">${g.ans.map((k,j)=>`<button class="ck on" data-a="srm" data-v="${j}">${esc(g.tiles.find(x=>x.i===k).c)}</button>`).join("")||'<span class="mute small">（點下方假名，或直接輸入）</span>'}</div><div class="bank">${g.tiles.map(x=>`<button class="ck" data-a="sadd" data-v="${x.i}" ${g.ans.includes(x.i)||g.res?"disabled":""}>${esc(x.c)}</button>`).join("")}</div><input id="sp" placeholder="直接輸入假名" autocomplete="off" ${g.res?"disabled":""}>${g.res?`<div class="fb ${g.res==="y"?"good":"bad"} pop">${g.res==="y"?"○ 正確":"✕ 不正確"}　正解：${esc(v.kana)}</div>`:""}${end}</div>`}
  if(g.g==="listen"){BOT=g.fin?BOT:g.res?`<div class="act">${b("vgo","menu","結束","ghost")}${b("lnext","","下一題 →","pri main")}</div>`:`<div class="act">${b("lplay","","▶ 再播放","ghost")}${b("lok","","確認答案","pri main",g.pick===undefined?"disabled":"")}</div>`;
    return`<div class="enter"><h3>聽音辨字　<small>${g.n+1} / 5</small></h3><div class="bar fit">${b("lplay","","▶ 播放","pri")}${b("lslow","",g.slow?"慢速":"正常")}</div>${g.opts.map((o,i)=>`<button class="opt ${g.res?(o.id===g.v.id?"right":i===g.pick?"wrong":""):g.pick===i?"sel":""}" data-a="lpick" data-v="${i}" ${g.res?"disabled":""}>${esc(o.word)}</button>`).join("")}${g.res?`<div class="fb ${g.res==="y"?"good":"bad"} pop">${esc(g.v.word)}（${esc(g.v.kana)}）：${esc(g.v.meaning)}</div>`:""}${end}</div>`}
  if(g.g==="timed"){BOT=g.fin?BOT:`<div class="act">${b("vgo","menu","放棄","ghost")}</div>`;
    return`<div class="enter"><h3>記憶挑戰　<small>答對 ${g.ok}</small></h3>${g.fin?"":`<div class="chip" id="tm" style="display:inline-block">${Math.max(0,Math.ceil((g.end-Date.now())/1000))}s</div>`}${g.fin?"":`<div class="ex"><b style="font-size:26px">${esc(g.q.v.word)}</b></div>${g.q.opts.map((o,i)=>`<button class="opt" data-a="tpick" data-v="${i}">${esc(o.meaning)}</button>`).join("")}`}${end}</div>`}
};
/* ---------- 今日の読みもの ---------- */
VIEWS.rdet=function(){const r=D.R[V.p.id];S.last={k:"r",id:r.id};seqPager();const fs=S.fs||17,zh=S.zh,tx=plain(r.text);
  const ss=r.text.split("。").filter(x=>x.trim()).map(x=>x+"。"),pp=r.text.includes("\n")?r.text.split(/\n+/).filter(Boolean):ss.reduce((a,s,i)=>{if(i%2===0)a.push(s);else a[a.length-1]+=s;return a},[]);
  const gs=D.g.filter(x=>x.tier!=="index"&&gcore(x).length>=2&&tx.includes(gcore(x))).slice(0,6);
  const list=r.qs.map(q=>({id:q.id,ref:r.id,kind:"r",type:"読解",q:q.q,a0:q.a,alts:[],mode:"self",why:q.why}));
  return`<div class="enter mag"><div class="magcover"><span class="k">NO.${esc(r.id)} · ${r.level} · 約 ${Math.max(1,Math.round(tx.length/350))} 分鐘</span><h2>${esc(r.title)}</h2></div><div class="bar fit">${b("fs","-1","A−")}${b("fs","1","A＋")}${b("zh","",zh?"隱藏翻譯":"顯示翻譯")}${tts(r.text)}</div><div class="article" style="font-size:${fs}px">${pp.map(p=>`<p>${rbw(p)} ${b("gsay",p,"▶","ghost","style='min-height:30px;padding:0 8px'")}</p>`).join("")}</div>${zh?`<p class="mute">${esc(r.zh)}</p>`:""}
  ${gs.length?`<h3>文中文法</h3><div>${gs.map(x=>`<button class="pill" data-a="gpop" data-v="${x.id}">${esc(x.name)}</button>`).join("")}</div>`:""}
  <div class="card"><h3>重點單字／文法</h3><p>${esc(r.vocab)||"（待補）"}</p><p>${esc(r.grammar)||"（文法解析待補）"}</p><div class="bar fit">${b("addall","","＋ 全文單字加入複習")}${b("fav",r.id,S.favs[r.id]?"★ 已收藏":"☆ 收藏")}</div></div>
  ${nv("閱讀理解題（"+list.length+"）","quiz",{list,title:r.title,ref:r.id,read:r.id},"pri")}${sheet()}</div>`};
/* ---------- 会話ロールプレイ ---------- */
const cparse=c=>c.lines.map(l=>{const m=l.ja.match(/^([^：:]+)[：:]/),sp=m?m[1]:"",rm=(l.ruby||"").replace(/^[^：:]+[：:]/,"");return{sp,ja:l.ja.replace(/^[^：:]+[：:]/,""),ru:rm||l.ja.replace(/^[^：:]+[：:]/,""),zh:(l.zh||"").replace(/^[^：:]+[：:]/,"")}});
function cadv(c,L,i){let k=i;const H=c.hist;while(k<L.length&&L[k].sp!==L[c.role].sp){H.push(k);k++}
  c.i=k;c.res=null;c.opts=null;if(k<L.length){const all=[...D.t,...D.b].filter(x=>x.id!==c.id).flatMap(x=>cparse(x)).map(x=>x.ru).filter(x=>norm(x)!==norm(L[k].ru));c.opts=shuf([L[k].ru,...shuf([...new Set(all)]).slice(0,2)])}}
VIEWS.cdet=function(){const c0=(V.p.k==="t"?D.t:D.b).find(x=>x.id===V.p.id),L=cparse(c0),sps=[...new Set(L.map(x=>x.sp))].slice(0,2),c=st.c;TOPT=c0.scene;
  if(!c){BOT=b("back","","← 返回","pri main");return`<div class="enter">${fox("hello",84)}<h2>${esc(c0.scene)}</h2><p>選擇你要扮演的角色：</p>${sps.map((s,i)=>`<button class="opt" data-a="crole" data-v="${i}">我扮演「${esc(s)}」</button>`).join("")}<div class="card"><h3>語法・敬語</h3><p>${esc(c0.notes)||"（待補）"}</p></div><p class="mute small">${esc(c0.practice)||""}　狀態：${esc(c0.status)}</p></div>`}
  const hist=c.hist.map(k=>`<div class="cb ${L[k].sp===L[c.role].sp?"me":""}"><b>${esc(L[k].sp)}</b> ${rbw(L[k].ru)}<p class="mute small" style="margin:2px 0;${S.zh?"":"display:none"}">${esc(L[k].zh)}</p>${b("gsay",L[k].ja,"▶","ghost","style='min-height:28px;padding:0 8px'")}</div>`).join("");
  if(c.i>=L.length){BOT=`<div class="act">${b("crole",String(c.role),"再玩一次","ghost")}${b("back","","完成 →","pri main")}</div>`;return`<div class="enter">${hist}<div class="card pop"><h3>場景完成！</h3><p>選擇題 ○ ${c.ok} / ${c.tot}</p><div class="stampfx2"><b>${esc(c0.scene)}</b><span>旅行印章 GET</span></div>${fox("cheer",72)}</div></div>`}
  const ln=L[c.i],r=c.res;BOT=r?`<div class="act">${b("cnext","","下一句 →","pri main")}</div>`:c.mode==="choice"?`<div class="act">${b("cmode","input","改用輸入","ghost")}</div>`:`<div class="act">${b("cmode","choice","改用選擇","ghost")}${b("cin","","送出","pri main")}</div>`;
  return`<div class="enter">${hist}<div class="cb me now"><b>${esc(ln.sp)}（你）</b><p class="mute small" style="margin:2px 0">${esc(ln.zh)}</p></div>${r?"":c.mode==="choice"?c.opts.map((o,i)=>`<button class="opt" data-a="cpick" data-v="${i}">${rb(o)}</button>`).join(""):'<textarea id="cin" placeholder="用日文回答"></textarea>'}${r?`<div class="fb ${r.ok?"good":r.free?"":"bad"} pop">${r.ok?"○ 自然的說法":r.free?"與參考不同，不一定是錯。":"✕ 這句與目前對象或情境不符。"}<br>參考：${rb(ln.ru)}</div>`:""}<p class="mute small">${c.mode==="input"?"自由輸入只比對與參考是否相同；其他通順說法無法自動判斷。":"選項的錯誤原因為通用說明（各場景專屬解析待補）。"}</p></div>`};
/* ---------- 分頁包裝 ---------- */
const _rev=VIEWS.rev;VIEWS.rev=()=>{const h=_rev(),k={};Object.keys(S.wrong).forEach(i=>{const c=S.wrong[i].cat||"其他";k[c]=(k[c]||0)+1});const ch=Object.entries(k).map(([c,n])=>`<span class="pill">${c} ${n}</span>`).join("");return ch?h.replace('<div class="card"><h3>收藏：','<div class="card"><span class="k">錯題分類</span><p>'+ch+'</p></div><div class="card"><h3>收藏：'):h};
const _col=VIEWS.col;VIEWS.col=()=>{const h=_col(),cs=Object.keys(S.cs||{});return h.replace("<h3>旅程紀念卡</h3>",`<h3>場景印章（${cs.length}）</h3><div class="stamps">${[...D.t,...D.b].map(c=>`<span class="${(S.cs||{})[c.id]?"got":""}">${(S.cs||{})[c.id]?"✓":"？"}<small>${esc(c.scene.replace(/^情境[：:]?/,"").slice(0,5))}</small></span>`).join("")}</div><h3>旅程紀念卡</h3>`)};
const _learn=VIEWS.learn;VIEWS.learn=()=>_learn().replace('</div></div>','</div><button class="stk t-v wide" data-a="vgo" data-v="menu"><b>遊</b><span>単語ゲーム</span><small>配對・拼字・聽音・挑戰</small></button></div>');
function variant(e){const g=D.G[e.ref];if(!g||!g.examples.length)return null;const core=gcore(g);if(!core)return null;const cur=plain(e.q).replace("（　）",plain(e.a0)),c=g.examples.map(x=>plain(x.ja)).filter(s=>s.includes(core)&&s!==cur);if(!c.length)return null;return{...e,q:rnd(c).replace(core,"（　）"),a0:core,alts:[],mode:"fixed",type:"填空",why:"換了不同的例句，測驗同一個文法："+g.name}}
/* ---------- 事件 ---------- */
Object.assign(A,{
 gnext:()=>V.p.ids?A.seq("1"):back(),gt:v=>{st.gt=v;st.gp="menu";st.ch=st.or=null;render()},popx:()=>{st.pop=null;render()},word:v=>{const[w,r]=v.split("|");st.pop={w,r};render()},gpop:v=>{st.pop={g:v};render()},
 myw:v=>{const[w,r]=v.split("|");(S.mywords??={})[w]=r;const x=vw()[w];if(x)srs(x.id,"weak");st.pop=null;save();sfx("good");render()},
 addall:()=>{const r=D.R[V.p.id];let n=0;for(const m of r.text.matchAll(RB)){(S.mywords??={})[m[1]]=m[2];const x=vw()[m[1]];if(x&&!S.it[x.id])srs(x.id,"weak");n++}save();sfx("done");alert(`已加入 ${n} 個詞（庫內已有的單字會排入複習）。`)},
 fs:v=>{S.fs=Math.max(14,Math.min(26,(S.fs||17)+(+v)*2));save();render()},
 gsay:v=>say(v,st.slow?.6:null),slow:()=>{st.slow=!st.slow;render()},zhs:()=>{st.hz=!st.hz;render()},fe:v=>{(S.fe??={})[v]=!S.fe[v];save();render()},
 gcmp:()=>{const g=D.G[V.p.id],v=S.notes["c"+g.id]||"";st.cmp=!v.trim()?"e":hasPat(g,v)?"y":"n";sfx(st.cmp==="y"?"good":"tap");render()},showtr:()=>{st.tr=!st.tr;render()},
 gp:v=>{const g=D.G[V.p.id];st.gp=v;st.ch=st.or=null;if(v==="mc"||v==="err"){const q=v==="mc"?mcFrom(g):errOf(g);if(q)st.ch={...q,pick:undefined,res:null}}else if(v==="order"){st.oi=st.oi||0;orderInit(g)}else if(v==="cloze"){const l=D.EX[g.id]||[];if(l.length)return go("quiz",{list:l,title:g.name,ref:g.id})}render()},
 chp:v=>{st.ch.pick=+v;render()},chok:()=>{const c=st.ch,ok=c.opts[c.pick]===c.a;c.res=ok?"y":"n";bump(ok);srs(V.p.id,ok?"ok":"ng");sfx(ok?"good":"bad");render()},
 oadd:v=>{st.or.ans.push(+v);render()},orm:v=>{st.or.ans.splice(+v,1);render()},oclr:()=>{st.or.ans=[];render()},onext:()=>{st.oi++;orderInit(D.G[V.p.id]);render()},
 ook:()=>{const o=st.or,s=o.ans.map(k=>o.pool.find(x=>x.i===k).t).join(""),ok=s===o.ja;o.res=ok?"y":"n";bump(ok);srs(V.p.id,ok?"ok":"ng");sfx(ok?"good":"bad");render()},
 vgo:v=>{if(v==="menu"){st.vg=null;return render(1)}
  if(v==="match"){const w=shuf(vpool()).slice(0,5);st.vg={g:v,w,L:shuf(w.map((_,i)=>i)),R:shuf(w.map((_,i)=>i)),done:{},sel:null,miss:0,bad:{}}}
  else if(v==="spell")st.vg={g:v,n:0,ok:0,...spellQ()};else if(v==="listen")st.vg={g:v,n:0,ok:0,...listenQ()};
  else{const dur=v==="t90"?90:60;st.vg={g:"timed",dur,end:Date.now()+dur*1000,ok:0,n:0,q:timedQ()};const g=st.vg,iv=setInterval(()=>{if(V.v!=="vg"||st.vg!==g||g.fin){clearInterval(iv);return}const left=Math.max(0,Math.ceil((g.end-Date.now())/1000)),el=$("tm");if(el)el.textContent=left+"s";if(left<=0){clearInterval(iv);timedEnd()}},250)}
  render(1)},
 mp:v=>{const g=st.vg,s=v[0],i=+v.slice(1);if(g.done[i])return;if(!g.sel||g.sel.s===s){g.sel={s,i};return render()}
  const a=g.sel;g.sel=null;if(a.i===i){g.done[i]=1;sfx("good");if(Object.keys(g.done).length===g.w.length){g.w.forEach((w,k)=>{srs(w.id,g.bad[k]?"ng":"ok");bump(!g.bad[k])});vgEnd(g.w.length-Object.keys(g.bad).length,g.w.length)}}else{g.miss++;g.bad[a.s==="L"?a.i:i]=1;sfx("bad")}render()},
 sadd:v=>{st.vg.ans.push(+v);render()},srm:v=>{st.vg.ans.splice(+v,1);render()},sclr:()=>{st.vg.ans=[];render()},
 sok:()=>{const g=st.vg,t=g.ans.map(k=>g.tiles.find(x=>x.i===k).c).join(""),i=$("sp").value.trim(),s=t||i;if(!s)return;const ok=norm(s)===norm(g.v.kana);g.res=ok?"y":"n";if(ok)g.ok++;srs(g.v.id,ok?"ok":"ng");bump(ok);sfx(ok?"good":"bad");render()},
 snext:()=>{const g=st.vg;if(++g.n>=5){vgEnd(g.ok,5)}else Object.assign(g,spellQ());render()},
 lplay:()=>say(st.vg.v.kana||st.vg.v.word,st.vg.slow?.6:null),lslow:()=>{st.vg.slow=!st.vg.slow;render()},lpick:v=>{st.vg.pick=+v;render()},
 lok:()=>{const g=st.vg,ok=g.opts[g.pick].id===g.v.id;g.res=ok?"y":"n";if(ok)g.ok++;srs(g.v.id,ok?"ok":"ng");bump(ok);sfx(ok?"good":"bad");render()},
 lnext:()=>{const g=st.vg;if(++g.n>=5){vgEnd(g.ok,5)}else Object.assign(g,listenQ());render()},
 tpick:v=>{const g=st.vg;if(g.fin)return;const ok=g.q.opts[+v].id===g.q.v.id;g.n++;if(ok)g.ok++;srs(g.q.v.id,ok?"ok":"ng");sfx(ok?"good":"bad");g.q=timedQ();render()},
 crole:v=>{const c0=(V.p.k==="t"?D.t:D.b).find(x=>x.id===V.p.id),L=cparse(c0),sps=[...new Set(L.map(x=>x.sp))],role=L.findIndex(x=>x.sp===sps[+v]);st.c={id:c0.id,role,hist:[],ok:0,tot:0,mode:"choice"};cadv(st.c,L,0);render(1)},
 cmode:v=>{st.c.mode=v;render()},
 cpick:v=>{const c=st.c,L=cparse((V.p.k==="t"?D.t:D.b).find(x=>x.id===V.p.id)),ok=norm(c.opts[+v])===norm(L[c.i].ru);c.res={ok};c.tot++;if(ok)c.ok++;bump(ok);sfx(ok?"good":"bad");render()},
 cin:()=>{const c=st.c,L=cparse((V.p.k==="t"?D.t:D.b).find(x=>x.id===V.p.id)),n=norm($("cin").value);if(!n)return;const ok=[...forms(L[c.i].ru),...forms(L[c.i].ja)].includes(n);c.res=ok?{ok:true}:{ok:false,free:true};if(ok){c.tot++;c.ok++;bump(true)}sfx(ok?"good":"tap");render()},
 cnext:()=>{const c=st.c,c0=(V.p.k==="t"?D.t:D.b).find(x=>x.id===V.p.id),L=cparse(c0);c.hist.push(c.i);cadv(c,L,c.i+1);if(c.i>=L.length){(S.cs??={});if(!S.cs[c0.id]){S.cs[c0.id]=TODAY();S.xp=(S.xp||0)+30}save();sfx("done")}render()},
 wrongq:()=>{const l=Object.keys(S.wrong).map(i=>D.EXid[i]).filter(Boolean).map(e=>variant(e)||e);go("quiz",{list:l,title:"錯題本（換例句再測）"})}
});

/* ================= v10：N4 旅行闖關地圖・XP/等級・徽章・雷達圖・接續挑戰・聽音辨字 ================= */
const LVT=["旅の入口","見習い旅人","街あるき","電車のり","喫茶店の常連","書店めぐり","商店街の人気者","旅館の客","日本通","ことば名人"];
const lvOf=xp=>Math.floor(Math.sqrt((xp||0)/40))+1,lvNeed=l=>(l-1)*(l-1)*40,lvName=l=>LVT[Math.min(l-1,LVT.length-1)];
const SKS=["文法","單字","閱讀","聽力","會話"];
function skRec(q,ok){const sk=q.sk||(q.kind==="v"||q.type==="單字讀音"||q.type==="讀音填空"?"單字":q.type==="読解"?"閱讀":"文法");
  (S.sk??={})[sk]??={ok:0,n:0};S.sk[sk].n++;if(ok)S.sk[sk].ok++;
  if(qz){qz.bk??={};qz.bk[sk]??={ok:0,n:0};qz.bk[sk].n++;if(ok)qz.bk[sk].ok++;qz.combo=ok?(qz.combo||0)+1:0;qz.maxc=Math.max(qz.maxc||0,qz.combo)}}
const skAdd=(sk,ok)=>skRec({sk},ok);
/* --- 存檔時記錄每日累計 XP，用來算每週 XP --- */
/* --- 徽章：全由學習紀錄推算，不是固定給的 --- */
const BADGES=[["first","はじめの一歩","答對第一題",()=>Object.values(S.sk||{}).some(x=>x.ok>0)],
 ["s3","三日坊主を卒業","連續學習 3 天",()=>streak()>=3],["s7","一週間つづいた","連續學習 7 天",()=>streak()>=7],
 ["xp100","旅の資金100","累積 100 XP",()=>(S.xp||0)>=100],["xp500","旅の資金500","累積 500 XP",()=>(S.xp||0)>=500],
 ["st1","最初の駅","完成任一個關卡",()=>Object.values(S.map||{}).some(x=>x.s>0)],["st3","三つ星","任一關卡拿到 3 顆星",()=>Object.values(S.map||{}).some(x=>x.s>=3)],
 ["combo","連続正解","單次練習連擊 5 次",()=>(S.maxc||0)>=5],["boss","ボス撃破","通過 Boss 挑戰",()=>!!(S.map||{})["n4-boss"]?.s],
 ["ear","耳がいい","完成一次聽音辨字",()=>(S.sk?.聽力?.n||0)>=5],["conj","活用マスター","完成一次接續挑戰",()=>(S.sk?.文法?.n||0)>=5&&!!(S.map||{})["n4-conn"]?.s]];
const earned=()=>BADGES.filter(x=>{try{return x[3]()}catch(e){return false}}).map(x=>x[0]);
function chkBadge(){const e=earned(),old=S.bd||[],nw=e.filter(x=>!old.includes(x));if(nw.length){S.bd=e;S.newbd=[...(S.newbd||[]),...nw]}save();return nw}
/* --- N4 旅行地圖 --- */
const STN=[["eki","駅","車站","基礎文法","#4f8a8b"],["cafe","喫茶店","喫茶店","生活單字","#d9a441"],["book","書店","書店","閱讀理解","#8aa27a"],
 ["shop","商店街","商店街","日常會話","#c9776b"],["train","電車","電車","聽力練習","#5b7fa6"],["inn","旅館","旅館","綜合 Boss","#7a5c8a"]];
function chunkA(a,n){const r=[];for(let i=0;i<a.length;i+=n)r.push(a.slice(i,i+n));return r}
function exOf(ids,n){const l=ids.flatMap(i=>(D.EX[i]||[]).filter(e=>!e.orphan&&e.mode==="fixed"&&e.a0)).slice(0,n);return l.map(e=>({...e,sk:"文法"}))}
function vq(vs){return vs.filter(v=>v.kana&&/[一-鿿]/.test(v.word)).map(v=>({id:"VQ-"+v.id,ref:v.id,kind:"v",type:"單字讀音",sk:"單字",q:`「${v.word}」的平假名為何？`,a:v.kana,a0:v.kana,alts:[],mode:"fixed",why:`「${v.word}」讀作「${v.kana}」，意思是「${v.meaning}」。`}))}
const CSPLIT=t=>{const m=t.match(/^(.*)\{(.*)\}(.*)$/);return m?{pre:m[1],ans:m[2],post:m[3]}:null};
function colQs(cs,lv){const all=D.v.filter(x=>x.level===lv&&x.col).flatMap(x=>x.col).map(c=>({...c,...CSPLIT(c.ruby)})).filter(c=>c.ans!==undefined);
  const valid=new Set(all.map(c=>plain(c.pre+c.ans+c.post)));
  return shuf(cs.map(c=>({...c,...CSPLIT(c.ruby)}))).map(c=>{const cat=a=>{const t=plain(a);return/^[ぁ-んー]+$/.test(t)?"k":/い$/.test(t)?"a":/[るうくぐすつぬぶむ]$/.test(t)?"v":"n"},pool=[...new Set(all.map(x=>x.ans))].filter(a=>plain(a)!==plain(c.ans)&&!valid.has(plain(c.pre+a+c.post))),
      same=shuf(pool.filter(a=>cat(a)===cat(c.ans))),ds=[...same,...shuf(pool.filter(a=>cat(a)!==cat(c.ans)))].slice(0,3);
    const opts=shuf([c.ans,...ds]);return{s:c.pre+"（　）"+c.post,full:c.pre+c.ans+c.post,opts,a:opts.indexOf(c.ans),zh:c.zh,note:"",sk:"單字"}})}
function simQs(ps){return shuf(ps.flatMap(v=>{const p=v.sim;return p.qs.map(q=>({s:q.s,full:q.s,opts:[p.ra,p.rb],a:q.a,zh:"",note:p.note,sk:"單字"}))}))}
let MAPLV="N4";const MLVS=["N4","N3","N2","N1"];
function stages(lv){lv=lv||MAPLV;D._stg??={};if(D._stg[lv])return D._stg[lv];const P=lv.toLowerCase()+"-",T0=lv==="N4";
  const L=[],g=D.g.filter(x=>x.level===lv&&x.tier!=="index"&&(T0||exOf([x.id],1).length)),v=D.v.filter(x=>x.level===lv&&(T0||(x.kana&&/[一-鿿]/.test(x.word)))),R=D.r.filter(x=>x.level===lv),T=T0?D.t:[];
  (()=>{const c=chunkA(g,5);if(c.length>1&&c[c.length-1].length<3)c[c.length-2].push(...c.pop());return c})().forEach((c,i)=>{const ids=c.map(x=>x.id);L.push({id:P+"g"+(i+1),st:0,t:"quiz",name:"文法 "+(i+1)+"："+c.map(x=>plain(x.name)).slice(0,3).join("・"),sub:c.length+" 個文法",mk:()=>exOf(ids,6)})});
  L.push({id:P+"conn",st:0,t:"conn",name:"文法接續挑戰",sub:"選出正確的接續形"});
  chunkA(v,30).forEach((c,i)=>L.push({id:P+"v"+(i+1),st:1,t:"quiz",name:(T0?"生活單字 ":"單字 ")+(i+1),sub:"漢字讀音挑戰",mk:()=>shuf(vq(c)).slice(0,6)}));
  const CP=D.v.filter(x=>x.level===lv&&x.col?.length),SP=D.v.filter(x=>x.level===lv&&x.sim);
  (()=>{const c=chunkA(CP.flatMap(x=>x.col),16);if(c.length>1&&c[c.length-1].length<8)c[c.length-2].push(...c.pop());return c})().forEach((c,i)=>L.push({id:P+"col"+(i+1),st:1,t:"mc",name:"搭配詞 "+(i+1),sub:"選出最自然的搭配（每次抽 10 題）",mk:()=>colQs(c,lv).slice(0,10)}));
  chunkA(SP,5).forEach((c,i)=>L.push({id:P+"sim"+(i+1),st:1,t:"mc",name:"相似詞 "+(i+1),sub:"近義詞辨析",mk:()=>simQs(c)}));
  R.forEach((r,i)=>L.push({id:P+"r-"+r.id,st:2,t:"read",rid:r.id,name:"閱讀："+plain(r.title),sub:"讀文章並答題"}));
  T.forEach(c=>L.push({id:P+"c-"+c.id,st:3,t:"conv",cid:c.id,name:"會話："+c.scene,sub:"角色扮演"}));
  [1,2].forEach(i=>L.push({id:P+"l"+i,st:4,t:"lis",name:"聽音辨字 "+i,sub:"聽句子選答案"}));
  L.push({id:P+"boss",st:5,t:"boss",name:"章節 Boss 挑戰",sub:"單字＋文法＋閱讀綜合"});
  return D._stg[lv]=L}
function findStage(id){for(const l of MLVS){const x=stages(l).find(y=>y.id===id);if(x){x.lv=l;return x}}}
function stStat(s){const m=(S.map||{})[s.id];
  if(s.t==="read"){return S.read[s.rid]?{k:"done",s:3}:m?.att?{k:"prog",s:0}:{k:"todo",s:0}}
  if(s.t==="conv"){return S.cs?.[s.cid]?{k:"done",s:3}:{k:"todo",s:0}}
  if(!m)return{k:"todo",s:0};if(!m.s)return{k:"prog",s:0};
  const age=(new Date(TODAY())-new Date(m.d))/864e5;return{k:age>=7?"rev":"done",s:m.s}}
const STK={todo:"未完成",prog:"進行中",done:"已完成",rev:"待複習"};
const stars=n=>"★".repeat(n)+"☆".repeat(3-n);
function stageDone(id,ok,n){const r=n?ok/n:0,s=r>=.9?3:r>=.7?2:r>=.6?1:0,M=(S.map??={}),o=M[id]||{s:0,att:0};o.att++;
  const first=!o.s&&s>0;let gain=0;if(s>o.s){gain=first?20+10*s:10*(s-o.s);S.xp=(S.xp||0)+gain;o.s=s}
  o.d=TODAY();o.best=Math.max(o.best||0,Math.round(r*100));M[id]=o;
  const st=findStage(id);if(st){const all=stages(st.lv).filter(x=>x.st===st.st),sk=STN[st.st][0]+(st.lv==="N4"?"":"-"+st.lv);
    if(all.every(x=>stStat(x).k==="done"||stStat(x).k==="rev")&&!(S.stn??={})[sk]){S.stn[sk]=TODAY();S.xp+=50;S.sn=(st.lv==="N4"?"":st.lv+" ")+STN[st.st][2]}}
  if(S.maxc===undefined)S.maxc=0;if(qz?.maxc>S.maxc)S.maxc=qz.maxc;chkBadge();save();return{s,gain,first}}
function launch(id){const s=findStage(id);if(!s)return;const LV=s.lv;
  if(s.t==="quiz"){const l=s.mk();if(!l.length){alert("此關卡的題目尚未補齊，請先挑戰其他關卡。");return}go("quiz",{title:s.name,list:l,stn:id})}
  else if(s.t==="mc"){go("mc",{stn:id,title:s.name,list:s.mk()})}else if(s.t==="conn")go("conn",{stn:id});else if(s.t==="lis")go("lis",{stn:id});
  else if(s.t==="read")go("rdet",{id:s.rid});else if(s.t==="conv")go("cdet",{k:"t",id:s.cid});
  else if(s.t==="boss"){const g=exOf(D.g.filter(x=>x.level===LV&&x.tier!=="index").map(x=>x.id),20),vv=vq(D.v.filter(x=>x.level===LV)),
    rd=D.r.filter(x=>x.level===LV).flatMap(r=>r.qs.map(q=>({id:q.id,kind:"r",type:"読解",sk:"閱讀",q:plain(r.text)+"　／　"+q.q,a:q.a,a0:q.a,alts:[],mode:"self",why:q.why}))),
    l=[...shuf(g).slice(0,5),...shuf(vv).slice(0,3),...shuf(rd).slice(0,2)];go("quiz",{title:"Boss 挑戰",list:shuf(l),stn:id,boss:1})}}
function stageResult(){const p=qz.src,n=p.list.length,ok=qz.ok,r=ok/n,s=r>=.9?3:r>=.7?2:r>=.6?1:0;
  const bk=qz.bk||{},rows=Object.keys(bk).map(k=>`<li>${k}　${bk[k].ok}/${bk[k].n}　<progress max="${bk[k].n}" value="${bk[k].ok}"></progress></li>`).join("");
  const weak=Object.keys(bk).filter(k=>bk[k].ok/bk[k].n<.6);
  return`<div class="card pop"><div class="starsb">${stars(s)}</div><p>${s?"クリア！":"もう少し！60% 以上で通過"}　最高連擊 ${qz.maxc||0}</p>${rows?`<ul class="bk">${rows}</ul>`:""}${weak.length?`<p class="mute small">建議複習：${weak.join("、")}</p>`:""}</div>`}
VIEWS.map=function(){const L=stages(),first=L.find(x=>["todo","prog"].includes(stStat(x).k)),lv=lvOf(S.xp);
  let h=`<div class="enter"><span class="k">TRAVEL MAP</span><h2>${MAPLV} 日本小旅行</h2><div class="pills">${MLVS.map(l=>`<button class="pill ${l===MAPLV?"on":""}" data-a="mlv" data-v="${l}">${l}</button>`).join("")}</div><a href="rpg.html" style="display:block;margin:10px 0;padding:10px;border-radius:12px;background:#1d2a3a;color:#ffd878;text-align:center;font-weight:700;text-decoration:none">⚔ 言葉の旅人（問答 RPG・N4 四季の森）→</a><div class="card lvl"><b>Lv.${lv}　${lvName(lv)}</b><div class="meter"><i style="width:${Math.min(100,100*((S.xp||0)-lvNeed(lv))/(lvNeed(lv+1)-lvNeed(lv)))}%"></i></div><p class="mute small">${S.xp||0} XP　下一級需要 ${lvNeed(lv+1)} XP</p></div>`;
  if(S.newbd?.length){h+=`<div class="card pop">🎖 新徽章：${S.newbd.map(i=>BADGES.find(b=>b[0]===i)[1]).join("、")}</div>`;S.newbd=null;save()}
  if(S.sn){h+=`<div class="card pop">🏮 ${S.sn}全部通關，獲得旅行印章！</div>`;S.sn=null;save()}
  h+=first?`<div class="card goal"><span class="k">NEXT</span><p>下一個目標：<b>${esc(first.name)}</b></p>${b("stg",first.id,"出發 →","pri")}</div>`:`<div class="card">${L.length?MAPLV+" 全部通關！可以自由複習任何關卡。":MAPLV+" 的關卡內容尚在建置中。"}</div>`;
  STN.forEach((s,i)=>{const a=L.filter(x=>x.st===i);if(!a.length)return;const dn=a.filter(x=>["done","rev"].includes(stStat(x).k)).length;
    h+=`<section class="stn" style="--c:${s[4]}"><div class="stnh"><b>${s[1]}</b><span>${s[2]}・${s[3]}</span><em>${S.stn?.[s[0]+(MAPLV==="N4"?"":"-"+MAPLV)]?"🏮":dn+"/"+a.length}</em></div><div class="nodes">${a.map(x=>{const t=stStat(x);return`<button class="node ${t.k}" data-a="stg" data-v="${x.id}"><span>${esc(x.name)}</span><small>${esc(x.sub)}</small><i>${t.k==="todo"?STK.todo:t.k==="prog"?STK.prog:stars(t.s)+" "+STK[t.k]}</i></button>`}).join("")}</div></section>`});
  return h+`<p class="mute small">已完成的關卡可以隨時重新挑戰，拿到更高星星。</p></div>`};
/* --- 文法接續挑戰 --- */
const FN={dict:"辭書形",masu:"ます形（去ます）",te:"て形",ta:"た形",nai:"ない形"};
function conj(v){const w=v.w,k=v.k,out={};
  const mk=s=>{const f={};if(v.c===2){const t=s.slice(0,-1);f.dict=s;f.masu=t;f.te=t+"て";f.ta=t+"た";f.nai=t+"ない"}
   else if(v.c===3){if(s.endsWith("する")){const t=s.slice(0,-2);f.dict=s;f.masu=t+"し";f.te=t+"して";f.ta=t+"した";f.nai=t+"しない"}
     else{const [a,b2,c2,d2]=s[0]==="来"?["来","来","来","来"]:["く","き","き","こ"];f.dict=s;f.masu=s[0]==="来"?"来":"き";f.te=f.masu+"て";f.ta=f.masu+"た";f.nai=(s[0]==="来"?"来":"こ")+"ない"}}
   else{const t=s.slice(0,-1),l=s.slice(-1);const T={"う":["い","って","わ"],"く":["き","いて","か"],"ぐ":["ぎ","いで","が"],"す":["し","して","さ"],"つ":["ち","って","た"],"ぬ":["に","んで","な"],"ぶ":["び","んで","ば"],"む":["み","んで","ま"],"る":["り","って","ら"]}[l];
     f.dict=s;f.masu=t+T[0];f.te=s==="行く"||s==="いく"?t+"って":t+T[1];f.ta=f.te.replace(/て$/,"た").replace(/で$/,"だ");f.nai=t+T[2]+"ない"}
   return f};
  const W=mk(w),K=mk(k);for(const x in W)out[x]=[W[x],K[x]];return out}
const rbOf=(W,K)=>{if(W===K)return esc(W);let i=0;while(i<W.length&&i<K.length&&W[W.length-1-i]===K[K.length-1-i]&&!/[一-鿿]/.test(W[W.length-1-i]))i++;
  const a=W.slice(0,W.length-i),c=K.slice(0,K.length-i),s=W.slice(W.length-i);return`<ruby>${esc(a)}<rt>${esc(c)}</rt></ruby>${esc(s)}`};
const RULES=[["てから","te","から","先做前項，再做後項"],["ながら","masu","ながら","同時進行兩個動作"],["ておく","te","おく","事先做好"],["たことがある","ta","ことがある","有…的經驗"],
 ["ようになる","dict","ようになる","變得能夠／開始"],["たり〜たりする","ta","り","列舉動作"],["ないでください","nai","でください","請不要…"],["なければならない","nai","ければならない","必須…",1],
 ["たほうがいい","ta","ほうがいい","最好…"],["てもいい","te","もいい","可以…"],["てはいけない","te","はいけない","不可以…"],["たい","masu","たい","想要…"],
 ["ことにする","dict","ことにする","決定…"],["つもりだ","dict","つもりだ","打算…"],["ている","te","いる","正在…／狀態"],["ことができる","dict","ことができる","能夠…"]];
async function connInit(){if(!D.conj){try{D.conj=await fetch("data/app/conj.json").then(r=>r.json())}catch(e){D.conj=[]}}}
function connQ(){const v=rnd(D.conj),F=conj(v),r=rnd(RULES),need=r[1],cut=r[4];
  const form=k=>{const [w,y]=F[k];return cut&&k===need?[w.slice(0,-1),y.slice(0,-1)]:[w,y]};
  const mkO=k=>{const [w,y]=form(k);return{k,html:rbOf(w+r[2],y+r[2])}};
  const ks=shuf(Object.keys(FN).filter(k=>k!==need)).slice(0,3),opts=shuf([need,...ks]).map(mkO);
  return{v,r,need,opts,res:null}}
VIEWS.conn=function(){const g=st.cn;TOPT="接續挑戰";
  if(!g)return`<div class="card">載入中…</div>`;
  if(g.fin){const o=g.fin;return head("RESULT","接續挑戰 結果")+`<div class="card pop"><div class="starsb">${stars(o.s)}</div><h3>${g.ok} / 5</h3><p class="mute">+${o.gain} XP　最高連擊 ${g.maxc}</p></div>${(BOT=b("cend","","回到地圖","pri main"),"")}</div>`}
  const q=g.q,r=q.res;PROG=g.n/5;
  let h=`<div class="enter"><span class="k">文法接續 ${g.n+1} / 5</span><h2>${rbOf(q.v.w,q.v.k)}＋「${esc(q.r[0])}」</h2><p class="mute">${esc(q.v.zh)} ／ ${esc(q.r[3])}：哪個接續正確？</p><div class="opts">`;
  h+=q.opts.map((o,i)=>`<button class="opt ${r?(o.k===q.need?"sel good":i===q.pick?"bad":""):""}" data-a="cnpick" data-v="${i}" ${r?"disabled":""}>${o.html}</button>`).join("")+"</div>";
  if(r){const pk=q.opts[q.pick].k;h+=`<div class="fb ${r.ok?"good":"bad"} pop">${r.ok?"○ 正確！":"✕ 不正確"}<br>規則：<b>「${esc(q.r[0])}」接${FN[q.need]}</b>${r.ok?"":`<br>你選的是${FN[pk]}，「${esc(q.r[0])}」不能這樣接。`}</div>`;
    h+=fox(r.ok?"happy":"sad",56)+`<span class="hand">${r.ok?(g.combo>=2?g.combo+" 連擊！":"正解！"):"大丈夫、次はできるよ"}</span>`;BOT=b("cnnext","",g.n>=4?"看結果":"下一題 →","pri main")}
  else{h+=fox("think",56);BOT=""}
  return h+"</div>"};
/* --- 聽音辨字 --- */
function lisPool(){const L=D.g.filter(x=>x.level===MAPLV||(MAPLV==="N4"&&x.level==="N5")).flatMap(x=>x.examples.map(e=>({ja:plain(e.ruby||e.ja),ruby:e.ruby||e.ja,zh:e.zh})));return L.filter(e=>e.ja.length>=6&&e.ja.length<=28)}
function lisQ(){const P=lisPool(),c=rnd(P),ds=shuf(P.filter(x=>x.ja!==c.ja)).slice(0,3);return{c,opts:shuf([c,...ds]),res:null,pick:null}}
VIEWS.lis=function(){const g=st.ls;TOPT="聽音辨字";if(!g)return"";
  if(g.fin){const o=g.fin;return head("RESULT","聽音辨字 結果")+`<div class="card pop"><div class="starsb">${stars(o.s)}</div><h3>${g.ok} / 5</h3><p class="mute">+${o.gain} XP　最高連擊 ${g.maxc}</p></div>${(BOT=b("lend","","回到地圖","pri main"),"")}</div>`}
  const q=g.q,r=q.res;PROG=g.n/5;
  let h=`<div class="enter"><span class="k">聽力 ${g.n+1} / 5</span><h2>聽句子，選出正確的一句</h2><div class="act">${b("lpl","","▶ 播放","pri")}${b("lsl","",g.slow?"慢速 ✓":"慢速","ghost")}</div><div class="opts">`;
  h+=q.opts.map((o,i)=>`<button class="opt ${r?(o===q.c?"sel good":i===q.pick?"bad":""):""}" data-a="lspick" data-v="${i}" ${r?"disabled":""}>${r?rb(o.ruby):esc(o.ja)}</button>`).join("")+"</div>";
  if(r){h+=`<div class="fb ${r.ok?"good":"bad"} pop">${r.ok?"○ 正確":"✕ 不正確"}　${esc(q.c.zh)}</div>`+fox(r.ok?"happy":"sad",56);BOT=b("lsnext","",g.n>=4?"看結果":"下一題 →","pri main")}
  else{h+=fox("think",56);BOT=""}
  return h+"</div>"};
VIEWS.mc=function(){const g=st.mc;TOPT=V.p.title||"挑戰";if(!g)return"";const N=g.list.length;
  if(g.fin){const o=g.fin;return head("RESULT",esc(TOPT)+" 結果")+`<div class="card pop"><div class="starsb">${stars(o.s)}</div><h3>${g.ok} / ${N}</h3><p class="mute">+${o.gain} XP　最高連擊 ${g.maxc}</p></div>${(BOT=b("mcend","","回到地圖","pri main"),"")}</div>`}
  const q=g.list[g.n],r=q.res;PROG=g.n/N;
  let h=`<div class="enter"><span class="k">${esc(TOPT)} ${g.n+1} / ${N}</span><h2>${rb(q.s)}</h2><p class="mute small">${q.opts.length===2?"選出適合填入的詞":"選出最自然的搭配"}</p><div class="opts">`;
  h+=q.opts.map((o,i)=>`<button class="opt ${r?(i===q.a?"sel good":i===r.pick?"bad":""):""}" data-a="mcpick" data-v="${i}" ${r?"disabled":""}>${rb(o)}</button>`).join("")+"</div>";
  if(r){const full=q.full.replace("（　）",q.opts[q.a]).replace(/[{}]/g,"");h+=`<div class="fb ${r.ok?"good":"bad"} pop">${r.ok?"○ 正確":"✕ 不正確"}　${rb(full)}${q.zh?"　"+esc(q.zh):""}${q.note?`<p class="mute small">${esc(q.note)}</p>`:""}</div>`+fox(r.ok?"happy":"sad",56);BOT=b("mcnext","",g.n>=N-1?"看結果":"下一題 →","pri main")}
  else{h+=fox("think",56);BOT=""}
  return h+"</div>"};
function endGame(g,stn){const o=stn?stageDone(stn,g.ok,5):{s:0,gain:0};g.fin={...o};sfx("done")}
Object.assign(A,{
 stg:v=>launch(v),
 cnpick:v=>{const g=st.cn,q=g.q;if(q.res)return;q.pick=+v;const ok=q.opts[q.pick].k===q.need;q.res={ok};if(ok){g.ok++;g.combo++;g.maxc=Math.max(g.maxc,g.combo)}else g.combo=0;
   skAdd("文法",ok);S.xp=(S.xp||0)+(ok?10:3);save();sfx(ok?"good":"bad");render()},
 cnnext:()=>{const g=st.cn;if(++g.n>=5){qz=null;if((S.maxc||0)<g.maxc)S.maxc=g.maxc;endGame(g,V.p.stn)}else g.q=connQ();render()},
 cend:()=>{back()},
 lpl:()=>say(st.ls.q.c.ja,st.ls.slow?.6:null),lsl:()=>{st.ls.slow=!st.ls.slow;A.lpl();render()},
 lspick:v=>{const g=st.ls,q=g.q;if(q.res)return;q.pick=+v;const ok=q.opts[q.pick]===q.c;q.res={ok};if(ok){g.ok++;g.combo++;g.maxc=Math.max(g.maxc,g.combo)}else g.combo=0;
   skAdd("聽力",ok);S.xp=(S.xp||0)+(ok?10:3);save();sfx(ok?"good":"bad");render()},
 lsnext:()=>{const g=st.ls;if(++g.n>=5){if((S.maxc||0)<g.maxc)S.maxc=g.maxc;endGame(g,V.p.stn)}else{g.q=lisQ();setTimeout(A.lpl,50)}render()},
 lend:()=>{back()},
 mcpick:v=>{const g=st.mc,q=g.list[g.n];if(q.res)return;const ok=+v===q.a;q.res={ok,pick:+v};if(ok){g.ok++;g.combo++;g.maxc=Math.max(g.maxc,g.combo)}else g.combo=0;
   skAdd(q.sk,ok);S.xp=(S.xp||0)+(ok?10:3);save();sfx(ok?"good":"bad");render()},
 mcnext:()=>{const g=st.mc;if(++g.n>=g.list.length){if((S.maxc||0)<g.maxc)S.maxc=g.maxc;const o=V.p.stn?stageDone(V.p.stn,g.ok,g.list.length):{s:0,gain:0};g.fin={...o};sfx("done")}render()},
 mcend:()=>{back()}});
/* 進入遊戲畫面時初始化狀態 */
const _go=go;
go=function(v,p={}){_go(v,p);if(v==="conn"){connInit().then(()=>{if(!D.conj.length){alert("找不到動詞資料");return}st.cn={n:0,ok:0,combo:0,maxc:0,q:connQ()};render(1)})}
  if(v==="mc"){st.mc={n:0,ok:0,combo:0,maxc:0,list:p.list||[]};render(1)}
  if(v==="lis"){st.ls={n:0,ok:0,combo:0,maxc:0,q:lisQ(),slow:false};render(1);setTimeout(()=>say(st.ls.q.c.ja),150)}};
FOCUS.add("conn");FOCUS.add("lis");FOCUS.add("mc");Object.assign(TITLES,{map:"旅の地図",conn:"文法接續",lis:"聽音辨字",mc:"單字挑戰"});Object.assign(THEME,{map:"t",conn:"g",lis:"t",mc:"v"});GRP.map="explore";
/* --- 套用到現有畫面：結果星星、連擊提示、首頁任務、探索入口、我的／收藏 --- */
const _qd=A.qdone;A.qdone=()=>{const p=qz?.src;if(p?.stn){const n=p.list.length,ok=qz.ok;if((S.maxc||0)<(qz.maxc||0))S.maxc=qz.maxc;stageDone(p.stn,ok,n)}else chkBadge();_qd()};
const _quiz=VIEWS.quiz;VIEWS.quiz=function(){let h=_quiz();const p=V.p;
  if(qz&&!p.list[qz.i]&&p.stn)h=h.replace('<p class="mute">已加入錯題本',stageResult().replace(/^/,"")+'<p class="mute">已加入錯題本');
  else if(qz?.res?.ok===true&&qz.combo>=2)h=h.replace('<p>解析：',`<div class="combo pop">🔥 ${qz.combo} 連擊！</div><p>解析：`);return h};
const dayXp=()=>{const l=S.xl||{},t=TODAY();let base=0;for(const d of Object.keys(l).sort())if(d<=addD(t,-7))base=l[d];return Math.max(0,(S.xp||0)-base)};
const missions=()=>{const d=S.days[TODAY()]||{n:0,ok:0,tot:0},mp=Object.values(S.map||{}).some(x=>x.d===TODAY());return[["答 10 題",d.tot>=10,Math.min(d.tot,10)+"/10"],["學習 1 個教材",d.n>=1,Math.min(d.n,1)+"/1"],["完成 1 個關卡",mp,mp?"1/1":"0/1"]]};
function missionCard(){const m=missions(),all=m.every(x=>x[1]);if(all&&(S.dm??={})[TODAY()]!==1){S.dm[TODAY()]=1;S.xp=(S.xp||0)+30;save()}
  const lv=lvOf(S.xp);return`<div class="card"><span class="k">DAILY QUEST</span><b>Lv.${lv} ${lvName(lv)}</b><ul class="mission">${m.map(x=>`<li class="${x[1]?"ok":""}"><span>${x[0]}</span><em>${x[1]?"✓":x[2]}</em></li>`).join("")}</ul>${all?'<p class="hand">全部達成！+30 XP</p>':""}${nv("🗺 N4 旅行地圖 →","map")}</div>`}
const _home=VIEWS.home;VIEWS.home=function(){return _home().replace('<div class="stks">',missionCard()+'<div class="stks">')};
const _exp=VIEWS.explore;VIEWS.explore=function(){return _exp().replace('<div class="stks big2">',`${nv("🗺 N4 日本小旅行（闖關地圖）","map","","pri",'style="width:100%;margin-bottom:10px"')}<div class="stks big2">`)};
function radar(){const c=90,R=70,n=SKS.length,pt=(i,r)=>{const a=-Math.PI/2+2*Math.PI*i/n;return[c+r*Math.cos(a),c+r*Math.sin(a)]};
  const val=SKS.map(k=>{const s=(S.sk||{})[k];return s&&s.n>=3?s.ok/s.n:0}),pol=r=>SKS.map((_,i)=>pt(i,r).join(",")).join(" ");
  return`<svg viewBox="0 0 180 180" class="radar"><polygon points="${pol(R)}" class="rg"/><polygon points="${pol(R*.5)}" class="rg"/>${SKS.map((k,i)=>{const [x,y]=pt(i,R+14);return`<text x="${x}" y="${y+4}" text-anchor="middle">${k}</text>`}).join("")}<polygon points="${val.map((v,i)=>pt(i,R*v).join(",")).join(" ")}" class="rv"/></svg>`}
function growthCards(){const lv=lvOf(S.xp),wk=Object.entries(S.days).filter(([d])=>d>addD(TODAY(),-7)).map(x=>x[1]),tot=wk.reduce((a,x)=>a+x.tot,0),ok=wk.reduce((a,x)=>a+x.ok,0),e=earned(),few=SKS.filter(k=>(S.sk?.[k]?.n||0)<3);
  return`<div class="card"><span class="k">LEVEL</span><h3>Lv.${lv}　${lvName(lv)}</h3><div class="meter"><i style="width:${Math.min(100,100*((S.xp||0)-lvNeed(lv))/(lvNeed(lv+1)-lvNeed(lv)))}%"></i></div><p class="mute small">${S.xp||0} XP</p></div>
  <div class="card"><span class="k">WEEKLY</span><h3>本週學習成果</h3><p>本週 XP +${dayXp()}　答題 ${tot} 題　正確率 ${tot?Math.round(100*ok/tot):"—"}%　連續 ${streak()} 天</p></div>
  <div class="card"><span class="k">SKILLS</span><h3>個人能力雷達圖</h3>${radar()}<p class="mute small">${few.length?"資料不足（需 3 題以上）：「"+few.join("、")+"」尚未顯示。":"依實際答題正確率計算。"}</p></div>
  <div class="card"><span class="k">BADGES</span><h3>成就徽章 ${e.length} / ${BADGES.length}</h3><div class="bdg">${BADGES.map(x=>`<span class="${e.includes(x[0])?"got":""}" title="${x[2]}">${e.includes(x[0])?"🎖":"？"}<small>${x[1]}</small><i>${x[2]}</i></span>`).join("")}</div></div>`}
const _me=VIEWS.me;VIEWS.me=function(){const h=_me();return h.replace(/<div class="card"><h3>各程度掌握率/,growthCards()+'<div class="card"><h3>各程度掌握率')};
const _col10=VIEWS.col;VIEWS.col=function(){const h=_col10(),pg=STN.map(s=>`<span class="${S.stn?.[s[0]]?"got":""}">${S.stn?.[s[0]]?"🏮":"？"}<small>${s[1]}</small></span>`).join("");
  return h.replace("<h3>旅程紀念卡</h3>",`<h3>N4 旅行手帳</h3><div class="stamps">${pg}</div><h3>旅程紀念卡</h3>`)};

/* --- 商務句（資料庫 business.json）--- */
VIEWS.bizp=function(){const P=D.p||[];if(st.bi===undefined)st.bi=0;const i=st.bi,x=P[i];if(!x)return head("BUSINESS","商務句")+"<p class='mute'>尚無資料</p></div>";
  PROG=i/P.length;TOPT=`${i+1} / ${P.length}`;BOT=`<div class="act">${b("bprev","","‹ 上一句","ghost")}${b("bnext","","下一句 ›","pri main")}</div>`;
  return`<div class="enter"><span class="k">商務句 ${i+1} / ${P.length}</span><h2>${esc(x.prompt)}</h2>${st.bshow?`<div class="card pop"><p style="font-size:20px">${rb(x.answer)}</p>${tts(plain(x.answer))}</div>`:b("bshow","","顯示日文說法","pri")}</div>`};
Object.assign(A,{bshow:()=>{st.bshow=1;render()},bnext:()=>{st.bi=Math.min((st.bi||0)+1,D.p.length-1);st.bshow=0;render()},bprev:()=>{st.bi=Math.max((st.bi||0)-1,0);st.bshow=0;render()}});
FOCUS.add("bizp");TITLES.bizp="商務句";THEME.bizp="t";GRP.bizp="explore";
const _exp2=VIEWS.explore;VIEWS.explore=function(){return _exp2().replace('<div class="card"><span class="k">COMING SOON',`${nv("💼 商務句練習（"+(D.p||[]).length+" 句）","bizp","","ghost",'style="width:100%;margin:6px 0"')}<div class="card"><span class="k">COMING SOON`)};

boot();
