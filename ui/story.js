/* ストーリーで学ぶ：場景故事（原創劇本，草稿）。插圖放在 assets/story/<故事ID>/<畫面>.webp，沒有圖時顯示備用畫面。 */
(()=>{
let ST=null,loading=false;
const load=async()=>{if(ST||loading)return;loading=true;try{ST=await fetch("data/app/stories.json").then(r=>{if(!r.ok)throw 0;return r.json()})}catch(e){ST=null}loading=false};
const prog=()=>(S.sty??={});
const sts=()=>ST?ST.stories:[];
const lessons=()=>Object.values(S.days||{}).reduce((a,x)=>a+(x.n||0),0);
const COST=30,tk=()=>S.tk||0;
const md=d=>{const x=new Date(d);return `${x.getMonth()+1}/${x.getDate()}（一）`};
const locked=s=>{if(!s.after)return false;const g=prog()[s.after];if(!g||!g.done)return true;if((prog()[s.id]||{}).early)return false;return !!s.release&&TODAY()<s.release};
const lockMsg=s=>{const g=prog()[s.after];if(!g||!g.done)return"先看完上一話。";const ok=tk()>=COST;return`每週一更新，${md(s.release)}開放。<br>你有 <b>${tk()}</b> 代幣；用 ${COST} 代幣可搶先看。${ok?"":`<br>做課程可賺代幣（每課首次完成 +2，還差約 ${Math.ceil((COST-tk())/2)} 課）。`}`};
const earlyBtn=s=>{const g=prog()[s.after];return g&&g.done?`<button class="btn pri" data-a="syearly" data-v="${s.id}" ${tk()>=COST?"":"disabled"}>用 ${COST} 代幣搶先看</button>`:""};
window.KBS={load:()=>load().then(()=>{if(V.v==='today')render()}),ready:()=>!!ST,sts,locked,prog,tk,md,COST};
const ev=(n,p)=>{try{typeof track==="function"&&track(n,p)}catch(e){}};
const stage=(s,p)=>`<div class="sy-st"><div class="sy-bg" style="background-image:url(assets/worlds/${s.bg}.webp)"></div><div class="sy-mc">${MASCOT("idle",96,1)}</div><img class="sy-im" src="assets/story/${s.id}/${p.img}.webp" alt="" onload="this.parentNode.classList.add('has')" onerror="this.remove()">${p.who?`<span class="sy-nm">${esc(p.who)}</span>`:""}</div>`;

VIEWS.sl=()=>{
  if(!ST){load().then(()=>{if(V.v==="sl")render()});return`<div class="kana sy"><p class="mute c">読み込み中…</p></div>`}
  return`<div class="kana sy"><div class="k-hd">${MASCOT("point",84,1)}<div><h2>ストーリーで学ぶ</h2><p>場景故事：跟著主角在日本生活，邊看邊選出自然的日文。</p></div></div>
  <div class="sy-list">${sts().map(s=>{const g=prog()[s.id];const lk=locked(s);return lk?`<div class="sy-c lock"><span class="sy-lv">第 ${sts().indexOf(s)+1} 話</span><b>🔒 ${esc(s.title)}</b><small>${lockMsg(s)}</small>${earlyBtn(s)}</div>`:`<button class="sy-c" data-a="sy" data-v="${s.id}"><span class="sy-lv">第 ${sts().indexOf(s)+1} 話・${s.level}</span><b>${esc(s.title)}</b><small>學完你能：${esc(s.goal)}</small><em>${g?.done?`✓ 完成・最佳 ${g.best}%`:"未完成"}</em></button>`}).join("")}</div>
  <div class="sy-c lock"><span class="sy-lv">第 ${sts().length+1} 話</span><b>🔒 はじめてのアルバイト（仮）</b><small>製作中。第 3 話結尾的邀請，答案在下一話。</small></div><p class="mute small">🪙 代幣 ${tk()}　每課首次完成 +2；每週一更新新的一話。</p><p class="mute small">劇本與題目為原創草稿，尚未經母語者校對；插圖製作中。</p></div>`};

VIEWS.sp=()=>{const q=st.sp;if(!q)return VIEWS.sl();const s=q.s,n=s.panels.length;
  if(q.i>=n){const tot=q.tot,pc=tot?Math.round(100*q.ok/tot):100;
    return`<div class="kana sy kr">${MASCOT(pc>=80?"celebrate":"cheer",170,1)}<h2>ストーリー完了！</h2>
    <div class="sy-cd"><small>你現在能</small><b>${esc(s.goal)}</b></div>
    <p>選擇題答對 ${q.ok} / ${tot}（${pc}%）</p>
    ${s.teaser?`<div class="sy-tz"><small>次回予告</small><p>${rb(s.teaser)}</p></div>`:""}
    ${q.miss.length?`<div class="pt-miss"><h3>再看一次</h3>${q.miss.map(m=>`<div class="pt-m"><p>${rb(m.line)}</p><small>${rb(m.why)}</small></div>`).join("")}</div>`:""}
    <div class="k-go">${(()=>{const nx=sts().find(x=>x.after===s.id);return nx?(locked(nx)?`<p class="sy-wait">${lockMsg(nx)}</p>${earlyBtn(nx)}<button class="btn big" data-a="tab" data-v="gmap">去做課程賺代幣 ▶</button>`:`<button class="btn pri big" data-a="sy" data-v="${nx.id}">下一話：${esc(nx.title)} ▶</button>`):`<p class="mute small">下一話製作中，敬請期待。</p>`})()}<button class="btn big" data-a="syagain" data-v="${s.id}">再玩一次</button><button class="btn big" data-a="sylist">回故事清單</button></div></div>`}
  const p=s.panels[q.i],pk=p.pick,done=q.sel!=null,zh=q.zh;
  const blank=pk&&pk.s?pk.s.includes("（　）"):false;
  const a=pk?pk.o[pk.a]:"";
  const line=pk?(blank?pk.s.replace("（　）",a):a):"";
  let pickH="";
  if(pk){
    const opts=q.ord.map(i=>{const o=pk.o[i];return`<button class="k-o sy-o ${done?(i===pk.a?"ok":(q.sel===i?"ng":"")):""}" ${done?"disabled":""} data-a="syans" data-v="${i}">${rb(o)}</button>`}).join("");
    const ss=blank?`<p class="sy-s">${rb(pk.s).replace("（　）",`<span class="pt-b ${done?"ok":""}">${done?esc(a):"　　"}</span>`)}</p>`:"";
    pickH=`<div class="sy-pk"><p class="sy-ask">${esc(pk.ask)}</p>${ss}<div class="${blank?"k-opts":"sy-ops"}">${opts}</div>
    ${done?`<div class="k-fb ${q.good?"ok":"ng"}"><div class="pt-why"><b>${q.good?"正確！":`答案：「${rb(a)}」`}</b><span>${rb(line)}　<em>${esc(pk.zh)}</em></span><span>${rb(pk.why)}</span></div></div>`:""}</div>`}
  const speak=p.ja?`<button class="sy-sp" data-a="sysay" aria-label="朗讀">🔊</button>`:"";
  const nextBtn=(!pk||done)?`<button class="btn pri big sy-nx" data-a="synext">${q.i+1>=n?"おわり":"つぎへ ▶"}</button>`:"";
  return`<div class="kana sy"><div class="k-qh"><div class="k-bar"><i style="width:${q.i/n*100}%"></i></div><span>${q.i+1}/${n}</span><button class="sy-t" data-a="syzh">${zh?"中文：開":"中文：關"}</button></div>
  ${stage(s,p)}
  <div class="sy-bx">${p.n?`<p class="sy-n">${esc(p.n)}</p>`:""}${p.ja?`<div class="sy-l"><p class="ja">${rb(p.ja)}</p>${zh?`<p class="zh">${esc(p.zh)}</p>`:""}${speak}</div>`:""}</div>
  ${pickH}${nextBtn}</div>`};

const start=id=>{const s=sts().find(x=>x.id===id);if(!s)return;H.push(V);V={v:"sp",p:{}};st={...st,sp:{s,i:0,sel:null,good:false,ok:0,tot:0,miss:[],zh:st.sp?.zh??true,ord:[]}};prep();ev("story_start",{story:id});render(1);scrollTo(0,0)};
const prep=()=>{const q=st.sp,p=q.s.panels[q.i];q.sel=null;q.good=false;q.ord=p&&p.pick?shuf(p.pick.o.map((_,i)=>i)):[]};
Object.assign(A,{
 sy:v=>start(v),
 syagain:v=>{const z=st.sp?.zh;const s=sts().find(x=>x.id===v);st.sp={s,i:0,sel:null,good:false,ok:0,tot:0,miss:[],zh:z??true,ord:[]};prep();render(1);scrollTo(0,0)},
 sylist:()=>{let n=0;while(V.v!=="sl"&&H.length&&n++<8)back()},
 syzh:()=>{st.sp.zh=!st.sp.zh;render()},
 sysay:()=>{const q=st.sp,p=q.s.panels[q.i];if(p.ja)say(plain(p.ja))},
 syans:v=>{const q=st.sp;if(q.sel!=null)return;const p=q.s.panels[q.i],pk=p.pick;q.sel=+v;q.good=q.sel===pk.a;q.tot++;
  if(q.good){q.ok++;sfx("good")}else{sfx("bad");q.miss.push({line:pk.s&&pk.s.includes("（　）")?pk.s.replace("（　）",pk.o[pk.a]):pk.o[pk.a],why:pk.why})}
  render()},
 syearly:v=>{const s=sts().find(x=>x.id===v);if(!s||tk()<COST)return;S.tk=tk()-COST;(prog()[s.id]??={best:0,plays:0}).early=true;save();sfx&&sfx("good");A.sy(v)},
 synext:()=>{const q=st.sp;q.i++;prep();if(q.i>=q.s.panels.length){const pc=q.tot?Math.round(100*q.ok/q.tot):100,g=(prog()[q.s.id]??={best:0,plays:0});g.done=true;g.best=Math.max(g.best,pc);g.plays++;g.last=TODAY();S.xp=(S.xp||0)+5+q.ok*3;save();sfx("done");ev("story_complete",{story:q.s.id,ok:q.ok,total:q.tot})}render();scrollTo(0,0)}
});
const _l4=VIEWS.learn;VIEWS.learn=()=>`<div class="mylink k-entry"><button class="btn pri" data-a="go2" data-v="sl">📖 ストーリーで學ぶ：咖啡店、便利商店</button></div>`+_l4();
Object.assign(GRP,{sl:"learn",sp:"learn"});Object.assign(TITLES,{sl:"ストーリー",sp:"ストーリー"});
const _sp=VIEWS.sp;VIEWS.sp=()=>{const h=_sp(),q=st.sp;if(q&&q.i===0&&q.s&&q.s.recap)return h.replace(/(<div class="kana sy[^"]*">)/,`$1<div class="sy-rc"><small>前回のあらすじ</small><p>${esc(q.s.recap)}</p></div>`);return h};
})();
