/* 助詞トレーニング：原創題庫 data/particles.json（草稿・未經母語者校對）。 */
(()=>{
let PT=null,loading=false;
const stp=()=>{S.pc??={g:{},i:{},rounds:0};S.pc.i??={};return S.pc};
const load=async()=>{if(PT||loading)return;loading=true;try{PT=await fetch("data/app/particles.json").then(r=>{if(!r.ok)throw 0;return r.json()})}catch(e){PT=null}loading=false};
const gs=()=>PT?PT.groups:[];
const all=()=>gs().flatMap(g=>g.items.map(it=>({it,g})));
const pct=id=>{const s=stp().g[id];return s&&s[0]+s[1]?Math.round(100*s[0]/(s[0]+s[1])):null};
const weak=()=>all().filter(x=>{const s=stp().i[x.it.id];return s&&s[1]>s[0]});
const mk=x=>({it:x.it,g:x.g,o:shuf([...x.it.o])});
const ans=it=>it.o[it.a];
const fill=(t,h)=>rb(t).replace("（　）",h);
const ev=(n,p)=>{try{typeof track==="function"&&track(n,p)}catch(e){}};

VIEWS.pt=()=>{
  if(!PT){load().then(()=>{if(V.v==="pt")render()});return`<div class="kana pt"><p class="mute c">読み込み中…</p></div>`}
  const wk=weak().length;
  return`<div class="kana pt"><div class="k-hd">${MASCOT("study",84,1)}<div><h2>助詞トレーニング</h2><p>助詞用對了，句子才通。每題都有解說。</p></div></div>
  <div class="k-go"><button class="btn pri big" data-a="ptmix">綜合練習　10 題</button>${wk?`<button class="btn big" data-a="ptweak">只練我常錯的（${wk} 題）</button>`:""}</div>
  <div class="pt-list">${gs().map(g=>{const p=pct(g.id);return`<button class="pt-g" data-a="ptg" data-v="${g.id}"><span class="pt-lv">${g.level}</span><b>${esc(g.title)}</b><small>${g.items.length} 題${p!=null?`・正確率 ${p}%`:"・還沒練習"}</small><i style="width:${p||0}%"></i></button>`}).join("")}</div>
  <p class="mute small">題目為原創草稿，尚未經母語者校對；發現錯誤歡迎回報。</p></div>`};

VIEWS.ptg=()=>{const g=gs().find(x=>x.id===st.pg);if(!g)return VIEWS.pt();
  return`<div class="kana pt"><div class="k-hd"><div><h2>${esc(g.title)}</h2><p>${g.level}・${g.items.length} 題</p></div></div>
  <div class="pt-card"><p>${esc(g.summary)}</p><ul>${g.tips.map(t=>`<li>${esc(t)}</li>`).join("")}</ul></div>
  <div class="k-go"><button class="btn pri big" data-a="ptstart" data-v="${g.id}">開始練習</button><button class="btn big" data-a="back">回助詞清單</button></div></div>`};

VIEWS.ptq=()=>{const q=st.pq;if(!q)return VIEWS.pt();const n=q.list.length;
  if(q.i>=n){const ok=q.ok;return`<div class="kana pt kr">${MASCOT(ok>=n*.8?"celebrate":ok>=n*.5?"cheer":"encourage",170,1)}<h2>${ok} / ${n} 題答對</h2><p>${ok>=n*.8?"很穩！這組助詞的用法抓到了。":ok>=n*.5?"不錯，錯的那幾題再看一次解說會更熟。":"沒關係，先看下面的解說再重來一次。"}</p>
  ${q.miss.length?`<div class="pt-miss"><h3>再看一次</h3>${q.miss.map(m=>`<div class="pt-m"><p>${fill(m.it.q,`<u>${esc(ans(m.it))}</u>`)}</p><small>${rb(m.it.why)}</small></div>`).join("")}</div>`:""}
  <div class="k-go"><button class="btn pri big" data-a="ptagain">再來一回</button><button class="btn big" data-a="ptlist">回助詞清單</button></div></div>`}
  const c=q.list[q.i],it=c.it,done=q.sel!=null,a=ans(it);
  const blank=`<span class="pt-b ${done?"ok":""}">${done?esc(a):"　　"}</span>`;
  const opts=c.o.map((o,i)=>`<button class="k-o ${done?(o===a?"ok":(q.sel===i?"ng":"")):""}" ${done?"disabled":""} data-a="ptans" data-v="${i}">${esc(o)}</button>`).join("");
  return`<div class="kana pt kq"><div class="k-qh"><div class="k-bar"><i style="width:${q.i/n*100}%"></i></div><span>${q.i+1}/${n}</span></div>
  <div class="pt-q"><small>${esc(c.g.title)}</small><p>${fill(it.q,blank)}</p></div>
  <div class="k-opts">${opts}</div>
  ${done?`<div class="k-fb ${q.good?"ok":"ng"}"><div class="pt-why"><b>${q.good?"正確！":`答案：「${esc(a)}」`}</b><span>${rb(it.why)}</span></div><button class="btn pri" data-a="ptnext">${q.i+1>=n?"看結果":"下一題"}</button></div>`:""}</div>`};

const begin=(list,mode,gid)=>{if(!list.length)return;H.push(V);V={v:"ptq",p:{}};st={...st,pq:{list:list.map(mk),i:0,ok:0,miss:[],sel:null,good:false,mode,gid}};ev("pt_start",{mode,group:gid||""});render(1);scrollTo(0,0)};
Object.assign(A,{
 ptlist:()=>{let n=0;while(V.v!=="pt"&&H.length&&n++<6)back()},
 ptg:v=>{st.pg=v;H.push(V);V={v:"ptg",p:{}};render(1);scrollTo(0,0)},
 ptstart:v=>{const g=gs().find(x=>x.id===v);if(g)begin(shuf(g.items.map(it=>({it,g}))),"group",v)},
 ptmix:()=>begin(shuf(all()).slice(0,10),"mix"),
 ptweak:()=>begin(shuf(weak()).slice(0,10),"weak"),
 ptagain:()=>{const q=st.pq;V={v:"ptq",p:{}};const l=q.mode==="group"?shuf(gs().find(x=>x.id===q.gid).items.map(it=>({it,g:gs().find(x=>x.id===q.gid)}))):q.mode==="weak"&&weak().length?shuf(weak()).slice(0,10):shuf(all()).slice(0,10);st.pq={...q,list:l.map(mk),i:0,ok:0,miss:[],sel:null,good:false};render(1);scrollTo(0,0)},
 ptans:v=>{const q=st.pq;if(!q||q.sel!=null)return;const c=q.list[q.i];q.sel=+v;q.good=c.o[+v]===ans(c.it);const P=stp(),gg=(P.g[c.g.id]??=[0,0]),ii=(P.i[c.it.id]??=[0,0]);
  if(q.good){q.ok++;gg[0]++;ii[0]++;sfx("good")}else{gg[1]++;ii[1]++;q.miss.push(c);sfx("bad")}save();render()},
 ptnext:()=>{const q=st.pq;q.i++;q.sel=null;if(q.i>=q.list.length){stp().rounds++;S.xp=(S.xp||0)+q.ok;save();sfx("done");ev("pt_complete",{mode:q.mode,ok:q.ok,total:q.list.length})}render();scrollTo(0,0)}
});
const _l3=VIEWS.learn;VIEWS.learn=()=>`<div class="mylink k-entry"><button class="btn pri" data-a="go2" data-v="pt">🧩 助詞練習：は・が・に・で 到底怎麼選？</button></div>`+_l3();
Object.assign(GRP,{pt:"learn",ptg:"learn",ptq:"learn"});Object.assign(TITLES,{pt:"助詞",ptg:"助詞",ptq:"助詞"});
})();
