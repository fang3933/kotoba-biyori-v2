/* 單字題型強化：近音／近形／近義干擾選項 + 日文輸入題 */
(()=>{
const hira=s=>String(s||"").replace(/[\u30a1-\u30f6]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
const norm=s=>hira(plain(String(s||""))).replace(/[\s　・･\-\u2010-\u2015（）()「」。、．.,!?！？〜~]/g,"").toLowerCase();
const kj=w=>Array.from(String(w||"")).filter(c=>/[\u4e00-\u9fff]/.test(c));
function lev(a,b){a=Array.from(a);b=Array.from(b);const m=a.length,n=b.length;if(!m)return n;if(!n)return m;let p=Array.from({length:n+1},(_,j)=>j);
  for(let i=1;i<=m;i++){const c=[i];for(let j=1;j<=n;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[n]}
const pickTop=(arr,k,top=8)=>{const s=arr.slice(0,top);for(let i=s.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[s[i],s[j]]=[s[j],s[i]]}return s.slice(0,k)};
/* 與 v 相似度：越小越像 */
function dist(v,x){const sk=kj(v.word).filter(c=>kj(x.word).includes(c)).length;let d=lev(hira(v.kana),hira(x.kana));
  if(Array.isArray(v.confusable)&&v.confusable.includes(x.word))d-=5;if(sk)d-=2*sk;if(v.pos&&x.pos===v.pos)d-=.5;
  if(hira(v.kana).slice(-2)===hira(x.kana).slice(-2))d-=.5;if(hira(v.kana)[0]===hira(x.kana)[0])d-=.3;return d}
function nearV(v,P,pred){const c=P.V.filter(x=>x.id!==v.id&&pred(x));c.sort((a,b)=>dist(v,a)-dist(v,b));return c}
function simOpts(v,P,field,k=3){const seen=new Set([field(v)]);const out=[];for(const x of pickTop(nearV(v,P,x=>field(x)&&!seen.has(field(x))),12,10)){const f=field(x);if(!seen.has(f)){seen.add(f);out.push(f);if(out.length>=k)break}}
  if(out.length<k)return null;const o=shuf([field(v),...out]);return{opts:o,a:o.indexOf(field(v))}}
const _mean=Qb.mean,_read=Qb.read,_listen=Qb.listen;
Qb.mean=function(s,i){const q=_mean(s,i);if(!q)return q;const P=gPools(s.lv),v=D.v.find(x=>x.id===q.refs[0]);if(!v)return q;
  const m=simOpts(v,P,x=>x.meaning);return m?{...q,...m}:q};
Qb.read=function(s,i){const q=_read(s,i);if(!q)return q;const P=gPools(s.lv),v=D.v.find(x=>x.id===q.refs[0]);if(!v)return q;
  const m=simOpts(v,P,x=>x.kana);return m?{...q,...m}:q};
Qb.listen=function(s,i){const q=_listen(s,i);if(!q)return q;const P=gPools(s.lv),v=D.v.find(x=>x.id===q.refs[0]);if(!v)return q;
  const m=simOpts(v,P,x=>x.word);return m?{...q,...m}:q};
/* 日文輸入題 */
QL.typ="単語・入力";QL.typr="読み・入力";
const pickV=(s,i,pred)=>{const L=s.V.filter(pred);return L.length?L[i%L.length]:null};
Qb.typ=function(s,i){const v=pickV(s,i,x=>x.kana&&x.meaning&&Array.from(x.kana).length<=8);if(!v)return null;
  return{t:"typ",refs:[v.id],ask:"日本語で入力しよう（ひらがなでOK）",zh:v.meaning,pos:v.pos||"",len:Array.from(v.kana).length,first:Array.from(v.kana)[0],acc:[norm(v.kana),norm(v.word)],ans:v.word===v.kana?v.kana:`${v.word}（${v.kana}）`,why:`${v.word}（${v.kana}）＝${v.meaning}`+(v.example?`\n例：${plain(v.example)}`:"")}};
Qb.typr=function(s,i){const v=pickV(s,i,x=>x.kana&&/[\u4e00-\u9fff]/.test(x.word)&&Array.from(x.kana).length<=8);if(!v)return null;
  return{t:"typr",refs:[v.id],ask:"読み方をひらがなで入力しよう",pw:v.word,zh:v.meaning,len:Array.from(v.kana).length,acc:[norm(v.kana)],ans:v.kana,why:`${v.word}は「${v.kana}」。意味：${v.meaning}`}};
const _build=gBuild;
gBuild=function(lv,n){const g=_build(lv,n),s=g.s;const idx=t=>g.qs.findIndex(q=>q.t===t);
  const swap=(from,mk,seed)=>{const k=idx(from);if(k<0)return;const q=Qb[mk](s,seed);if(q&&!g.qs.some(o=>o.t===q.t&&o.refs[0]===q.refs[0]))g.qs[k]=q};
  if(n%3===0)swap("mean","typ",n);else if(n%3===1)swap("read","typr",n);else{swap("mean","typ",n+1);swap("read","typr",n+1)}
  return g};
const _qb=qBody;
qBody=function(q){if(q.t!=="typ"&&q.t!=="typr")return _qb(q);
  const res=GQ.res,val=GQ.sel||"",head=q.t==="typ"?`<div class="pz">${esc(q.zh)}</div><div class="pk">${esc(q.pos)}　${q.len} 文字・はじめは「${esc(q.first)}」</div>`:`<div class="pw">${esc(q.pw)}</div><div class="pk">${esc(q.zh)}　${q.len} 文字</div>`;
  return`<div class="qc"><div class="pq">${q.ask}</div>${head}</div><input id="tin" class="tin ${res?(GQ.ok1?"good":"bad"):""}" type="text" lang="ja" inputmode="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="ここに入力" value="${esc(val)}" ${res?"disabled":""}>${res&&!GQ.ok1?`<p class="tans">正解：<b>${esc(q.ans)}</b></p>`:""}<small class="mute">日本語キーボードに切り替えて入力してください。</small>`};
const _gc=A.gcheck;A.gcheck=function(){const q=GQ.qs[GQ.i];if(q&&(q.t==="typ"||q.t==="typr")){if(GQ.res||!GQ.sel)return;gFinishQ(q.acc.includes(norm(GQ.sel)));return}return _gc()};
document.addEventListener("input",e=>{if(e.target&&e.target.id==="tin"){GQ.sel=e.target.value.trim()||null;const b=document.querySelector('[data-a="gcheck"]');if(b)b.disabled=!GQ.sel}});
document.addEventListener("keydown",e=>{if(e.target&&e.target.id==="tin"&&e.key==="Enter"&&!e.isComposing&&GQ.sel){e.preventDefault();A.gcheck()}});
})();

/* 首題先易後難：每課第一題固定是選擇題（意思／讀音／聽解），輸入題與重組題往後放 */
(()=>{const _b=gBuild;gBuild=function(){const r=_b.apply(this,arguments);try{const qs=r&&r.qs;if(qs&&qs.length>1&&!["mean","read","listen","fill"].includes(qs[0].t)){const j=qs.findIndex(q=>["mean","read","listen","fill"].includes(q.t));if(j>0){const x=qs[0];qs[0]=qs[j];qs[j]=x}}}catch(e){}return r};
/* 觸覺回饋（支援才震動）＋ 答錯提示收進錯題本 */
const _c=A.gcheck;A.gcheck=function(){const r=_c.apply(this,arguments);try{setTimeout(()=>{const res=GQ&&GQ.res;if(S.set&&S.set.vib===false)return;if(res==="y")navigator.vibrate&&navigator.vibrate(30);else if(res==="n"){navigator.vibrate&&navigator.vibrate([25,40,25]);const m=document.querySelector(".qm");if(m&&!m.querySelector(".bk-note"))m.insertAdjacentHTML("beforeend",'<p class="bk-note">已收進錯題本，之後可以在「復習」重做。</p>')}},60)}catch(e){}return r};
})();
