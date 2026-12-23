/* 造句鷹架：1 重組排序（原有 order）→ 2 換字造句 → 3 骨架造句 → 4 自己造句（可偷看提示）
   題材全部取自文法教材的原創例句，不新增內容。 */
(()=>{
QL.sw="換字造句";QL.sk="骨架造句";QL.sx="自己造句";
const hira=s=>String(s||"").replace(/[\u30a1-\u30f6]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
const nz=s=>hira(plain(String(s||""))).replace(/[\s　・･\-（）()「」。、．.,!?！？〜~]/g,"").toLowerCase();
const PART=/^(.+?)((?:では|には|とは|でも|から|まで|より|ので|[はがをにとのへも]|で)、?)$/;
/* 讀點「、」歸前一塊 */
const chunks=ja=>{const o=[];gChunk(ja).forEach(c=>{if(c[0]==="、"&&o.length){o[o.length-1]+="、";c=c.slice(1)}if(c)o.push(c)});return o};
/* 把一個語塊拆成「內容＋助詞」 */
const split=c=>{const m=c.match(PART);return m&&Array.from(m[1]).length>=1?{b:m[1],p:m[2]}:{b:c,p:""}};
function cands(s){const gs=s.G.length?s.G:gPools(s.lv).G,out=[];
  gs.forEach(g=>g.examples.forEach(e=>{const ja=plain(e.ja),ch=chunks(ja);if(ch.length>=3&&ch.length<=6&&ch.join("")===ja)out.push({g,e,ja,ch:ch.map(split),rd:String(e.ruby||"").replace(/\[([^|\]]+)\|([^\]]+)\]/g,"$2")})}));return out}
const pick=(s,i)=>{const c=cands(s);return c.length?c[i%c.length]:null};
const bodies=s=>{const o=[];gPools(s.lv).G.forEach(g=>g.examples.forEach(e=>{const ja=plain(e.ja),ch=chunks(ja);if(ch.join("")===ja)ch.forEach(c=>{const x=split(c);if(x.p)o.push(x.b)})}));return o};

/* 2 換字：一個內容詞挖空，三個干擾項 */
Qb.sw=function(s,i){const c=pick(s,i);if(!c)return null;
  const ks=c.ch.map((x,k)=>k).filter(k=>c.ch[k].p);if(!ks.length)return null;const k=ks[i%ks.length],ans=c.ch[k].b;
  const m=mkOpts(ans,bodies(s),3,true);if(!m)return null;
  const sent=c.ch.map((x,j)=>(j===k?"（　　）":x.b)+x.p).join("");
  return{t:"sw",refs:[c.g.id],sent,zh:c.e.zh,ask:"（　）に入る言葉を選ぼう",...m,why:`正解：${c.ja}\n${c.e.zh||""}`}};
/* 3 骨架：助詞已經給好，把內容詞放進空格 */
Qb.sk=function(s,i){const c=pick(s,i+1);if(!c)return null;
  const bs=c.ch.map(x=>x.b),dis=shuf(uniq(bodies(s).filter(b=>!bs.includes(b)))).slice(0,1);
  const pool=shuf([...bs.map((t,k)=>({t,k})),...dis.map((t,k)=>({t,k:100+k}))]);
  return{t:"sk",refs:[c.g.id],ja:c.ja,zh:c.e.zh,sl:c.ch.map(x=>x.p),bs,pool,ans:c.ch.map(()=>null),ask:"骨組みに言葉を入れて文を作ろう",why:`正解：${c.ja}\n${c.e.zh||""}`}};
/* 4 自己造句：看中文打日文，3 段提示 */
Qb.sx=function(s,i){const c=pick(s,i+2);if(!c)return null;
  return{t:"sx",refs:[c.g.id],ja:c.ja,zh:c.e.zh,ch:c.ch,acc:[nz(c.ja),nz(c.rd)].filter(Boolean),hint:0,ask:"日本語で書いてみよう（ひらがなでOK）",why:`正解：${c.ja}\n${c.e.zh||""}`}};

/* 每課依序輪流：n%4 → 重組／換字／骨架／造句，換掉一題（不動第一題） */
const _b=gBuild;
gBuild=function(lv,n){const g=_b.apply(this,arguments);try{
  const t=["order","sw","sk","sx"][n%4];if(t==="order")return g;
  const q=Qb[t](g.s,n);if(!q||g.qs.some(o=>o.t===t))return g;
  let k=g.qs.findIndex((o,j)=>j>0&&o.t==="trans");if(k<0)k=g.qs.findIndex((o,j)=>j>0&&o.t==="order");if(k<0)k=g.qs.length-1;if(k>0)g.qs[k]=q;
}catch(e){}return g};

/* 畫面 */
const _qb=qBody;
qBody=function(q){
  if(q.t==="sw"){const o=q.opts.map((t,i)=>{const c=GQ.res?(i===q.a?" good":(i===GQ.sel?" bad":"")):(i===GQ.sel?" sel":"");return`<button class="opt${c}" data-a="gpick" data-v="${i}" ${GQ.res?"disabled":""}><b>${i+1}</b><span>${esc(t)}</span></button>`}).join("");
    return`<div class="qc"><div class="pq s">${q.ask}</div><div class="pj">${esc(q.sent)}</div><small class="mute">${esc(q.zh||"")}</small></div><div class="opts">${o}</div>`}
  if(q.t==="sk"){const cls=GQ.res?(GQ.ok1?"good":"bad"):"";
    const sl=q.sl.map((p,i)=>{const k=q.ans[i];return`<span class="sk-c"><button class="tile sk-b ${k!=null?"on":""}" data-a="gsku" data-v="${i}" ${GQ.res||k==null?"disabled":""}>${k!=null?esc(q.pool.find(x=>x.k===k).t):"＿＿"}</button><span class="sk-p">${esc(p)}</span></span>`}).join("");
    const pool=q.pool.map(x=>`<button class="tile ${q.ans.includes(x.k)?"used":""}" data-a="gsko" data-v="${x.k}" ${GQ.res||q.ans.includes(x.k)?"disabled":""}>${esc(x.t)}</button>`).join("");
    return`<div class="qc"><div class="pq s">${q.ask}</div><div class="pz">${esc(q.zh||"")}</div></div><div class="slots sk ${cls}">${sl}</div><div class="tiles">${pool}</div>`}
  if(q.t==="sx"){const res=GQ.res,val=GQ.sel||"";
    const sk=q.ch.map(x=>"＿＿"+x.p).join(" ");
    const h=q.hint>=1?`<p class="sx-h">① 文の形：<b>${esc(sk)}</b></p>`:"",h2=q.hint>=2?`<p class="sx-h">② 最初の言葉：<b>${esc(q.ch[0].b+q.ch[0].p)}</b></p>`:"",h3=q.hint>=3?`<p class="sx-h">③ 答え：<b>${esc(q.ja)}</b>（見たあとは練習として扱うよ）</p>`:"";
    const btn=!res&&q.hint<3?`<button class="bt sec sx-btn" data-a="gsxh">💡 ヒントをみる（${q.hint}/3）</button>`:"";
    return`<div class="qc"><div class="pq">${q.ask}</div><div class="pz">${esc(q.zh||"")}</div></div>${h}${h2}${h3}<input id="tin" class="tin ${res?(GQ.ok1?"good":"bad"):""}" type="text" lang="ja" inputmode="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="ここに入力" value="${esc(val)}" ${res?"disabled":""}>${btn}${res&&!GQ.ok1?`<p class="tans">正解：<b>${esc(q.ja)}</b></p>`:""}`}
  return _qb(q)};

/* 操作 */
const sync=q=>{GQ.sel=q.ans.every(k=>k!=null)?1:null};
Object.assign(A,{
  gsko:v=>{const q=GQ.qs[GQ.i];if(GQ.res)return;const j=q.ans.indexOf(null);if(j<0||q.ans.includes(+v))return;q.ans[j]=+v;sync(q);render()},
  gsku:v=>{const q=GQ.qs[GQ.i];if(GQ.res)return;q.ans[+v]=null;sync(q);render()},
  gsxh:()=>{const q=GQ.qs[GQ.i];if(GQ.res||q.hint>=3)return;q.hint++;const t=document.getElementById("tin");if(t)GQ.sel=t.value.trim()||null;render()}});
const _gc=A.gcheck;
A.gcheck=function(){const q=GQ.qs[GQ.i];if(!q||GQ.res)return _gc();
  if(q.t==="sk"){if(q.ans.some(k=>k==null))return;const ok=q.ans.every((k,i)=>q.pool.find(x=>x.k===k).t===q.bs[i]);
    if(!ok){const bad=q.ans.findIndex((k,i)=>q.pool.find(x=>x.k===k).t!==q.bs[i]);q.why=`「${q.sl[bad]||"文末"}」の前の言葉をもう一度見直そう。\n`+q.why}
    gFinishQ(ok);return}
  if(q.t==="sx"){if(!GQ.sel)return;const ok=q.acc.includes(nz(GQ.sel))&&q.hint<3;
    if(!ok){const g=nz(GQ.sel),r=q.acc[0];let h="";
      if(q.hint>=3)h="答えを見たので、今回は練習として確認しよう。";
      else{const miss=q.ch.find(x=>x.p&&!g.includes(nz(x.p)));h=miss?`助詞「${miss.p}」を使う場所がないか見直そう。`:(g.length<r.length*.6?"まだ言いたいことが足りないかも。ヒントも使ってみよう。":"語順や語尾をもう一度確認しよう。")}
      q.why=h+"\n"+q.why}
    gFinishQ(ok);return}
  return _gc()};
})();
