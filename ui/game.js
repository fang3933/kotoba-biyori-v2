"use strict";
/* ことば日和 新版介面層：探索地圖／關卡答題／通關畫面。
   - 教材來自 data/app/*.json（D.g/D.v/D.ex/D.r/D.t），不改教材 ID；學習紀錄寫入同一份 localStorage「kotoba7」（新增 S.gp / S.glv / S.gtime，舊欄位不動）。
   - 不含金幣、鑽石、體力、道具；成果＝關卡完成度、正確率、學習時間、單字／文法數、連續天數、錯題複習。 */
const GLV=["N5","N4","N3","N2","N1"],CH=8,QMAX=8;
/* 關卡總數依教材量計算：每關約 5 個單字、2 項文法，讓全部單字與文法都排進關卡；每 8 關為一章 */
function gN(lv){const P=gPools(lv);return Math.max(1,Math.ceil(P.V.length/5),Math.ceil(P.G.length/2))}
const gChN=lv=>Math.ceil(gN(lv)/CH);
const GI={N5:{ch:"第1章",t:"はじまりの町",s:"櫻花小鎮",c:"#e8668a"},N4:{ch:"第2章",t:"にぎやかな商店街",s:"日式商店街",c:"#e0873a"},N3:{ch:"第3章",t:"古都をあるく",s:"京都古都",c:"#b9553f"},N2:{ch:"第4章",t:"東京の街で",s:"東京城市生活",c:"#4a7fc0"},N1:{ch:"第5章",t:"日本文化の旅",s:"日本文化探索",c:"#7a5ab0"}};
const NPOS=[[105,810],[265,718],[122,624],[262,530],[116,436],[268,342],[126,248],[254,154]];
const QL={mean:"単語・意味",read:"単語・読み方",match:"単語配對",listen:"聴解",fill:"文法填空",order:"句子重組",err:"錯誤辨識",trans:"日中翻譯",comp:"閱讀理解",convo:"情境會話"};
/* 日文語順題的分詞：以助詞為界；「です」不拆，尾端過短的片段併入前一塊 */
function gChunk(ja){const ch=ja.match(/.+?(では|には|とは|でも|から|まで|より|ので|[はがをにとのへも]|で(?!す))|.+$/g)||[ja];while(ch.length>1&&Array.from(ch[ch.length-1]).length<=2){const l=ch.pop();ch[ch.length-1]+=l}return ch}
const hasK=t=>/[一-鿿]/.test(t||"");
const uniq=a=>[...new Set(a)];
let GQ=null;
const gLv=()=>{if(!S.glv)S.glv=(S.onboarded&&GLV.includes(S.set.level))?S.set.level:"N5";return S.glv};
const gp=(lv,n)=>(S.gp||{})[lv+"-"+(n+1)];

/* ---------- 教材與關卡 ---------- */
function gPools(lv){D._gp??={};if(D._gp[lv])return D._gp[lv];
  const cmp=(a,b)=>a.id<b.id?-1:1;
  const V=D.v.filter(v=>v.level===lv&&v.kana&&v.meaning).sort(cmp);
  const G=D.g.filter(g=>g.level===lv&&(g.examples||[]).some(e=>e.ja)).sort(cmp);
  const X=D.ex.filter(e=>e.level===lv&&e.kind==="g"&&e.mode==="fixed"&&e.a0&&!e.orphan&&Array.from(e.a0).length<=8);
  const R=D.r.filter(r=>r.level===lv&&(r.qs||[]).length);
  const T=D.t.filter(t=>t.level===lv);
  return D._gp[lv]={V,G,X,R,T}}
function gSpec(lv,n){const P=gPools(lv),L=gN(lv),take=(a,k,off)=>{const r=[];for(let i=0;i<Math.min(k,a.length);i++)r.push(a[(off+i)%a.length]);return r};
  const vs=Math.floor(n*P.V.length/L),gs=Math.floor(n*P.G.length/L),gk=Math.max(2,Math.ceil(P.G.length/L));
  return{lv,n,id:lv+"-"+(n+1),V:take(P.V,5,vs),G:take(P.G,gk,gs)}}
function gTitle(s){const g=s.G[0],v=s.V[0],prev=s.n>0?gSpec(s.lv,s.n-1).G[0]:null;
  if(g&&(!prev||prev.id!==g.id))return plain(g.name).replace(/^助詞・/,"助詞 ");
  return v?plain(v.word)+" など":(g?plain(g.name):"ことば")}
function gStatus(s){const items=[...s.V,...s.G],bad=items.filter(x=>x.proof==="未校對"||/待/.test(x.status||"")).length;return bad?`教材狀態：${items.some(x=>x.proof==="未校對")?"未校對":"待確認"}`:"教材狀態：已校對"}
function gNodeState(lv,n){const r=gp(lv,n),cur=gCur(lv);
  if(r){const s=gSpec(lv,n),dueN=[...s.V,...s.G].filter(x=>{const i=S.it[x.id];return i&&i.n<=TODAY()&&i.ng>0&&i.b<=2}).length;return dueN?"review":"done"}
  return n===cur?"cur":"todo"}
function gCur(lv){const N=gN(lv);for(let n=0;n<N;n++)if(!gp(lv,n))return n;return N-1}
function gLvDone(lv){let c=0;const N=gN(lv);for(let n=0;n<N;n++)if(gp(lv,n))c++;return c}

/* ---------- 題目產生 ---------- */
const nearLen=(arr,t,k)=>arr.filter(x=>x!==t).sort((a,b)=>Math.abs(Array.from(a).length-Array.from(t).length)-Math.abs(Array.from(b).length-Array.from(t).length)||(Math.random()-.5)).slice(0,k);
function mkOpts(right,pool,k=3,near){const p=uniq(pool.filter(x=>x&&x!==right));const d=near?nearLen(p,right,k):shuf(p).slice(0,k);if(d.length<k)return null;const o=shuf([right,...d]);return{opts:o,a:o.indexOf(right)}}
const Qb={
 mean(s,i){const P=gPools(s.lv),v=s.V[i%s.V.length];if(!v)return null;const m=mkOpts(v.meaning,P.V.filter(x=>x.meaning!==v.meaning).map(x=>x.meaning));if(!m)return null;
  return{t:"mean",refs:[v.id],pw:v.word,pk:v.kana,ask:"この言葉の意味は？",...m,why:`${v.word}（${v.kana}）＝${v.meaning}`+(v.example?`\n例：${plain(v.example)}`:"")}},
 read(s,i){const P=gPools(s.lv),v=s.V.filter(x=>hasK(x.word))[i%Math.max(1,s.V.filter(x=>hasK(x.word)).length)];if(!v)return null;const m=mkOpts(v.kana,P.V.map(x=>x.kana),3,true);if(!m)return null;
  return{t:"read",refs:[v.id],pw:v.word,ask:"正しい読み方は？",...m,why:`${v.word}は「${v.kana}」。意味：${v.meaning}`}},
 listen(s,i){if(!("speechSynthesis"in window))return null;const P=gPools(s.lv),v=s.V[(i+2)%s.V.length];if(!v)return null;const m=mkOpts(v.word,P.V.map(x=>x.word),3,true);if(!m)return null;
  return{t:"listen",refs:[v.id],say:v.kana,ask:"聞こえた言葉は？",...m,why:`${v.word}（${v.kana}）＝${v.meaning}`}},
 fill(s,i){const P=gPools(s.lv);const gid=new Set(s.G.map(g=>g.id));let X=P.X.filter(x=>gid.has(x.ref));if(!X.length)X=P.X;if(!X.length)return null;const x=X[i%X.length];
  const m=mkOpts(x.a0,P.X.map(y=>y.a0),3);if(!m)return null;return{t:"fill",refs:[x.ref],ex:x.id,q:x.q,ask:"（　）に入る、いちばん自然な言葉はどれ？",...m,why:x.why||""}},
 order(s,i){const gs=s.G.length?s.G:gPools(s.lv).G;const cands=[];gs.forEach(g=>g.examples.forEach(e=>{const ja=plain(e.ja),ch=gChunk(ja);if(ch.length>=3&&ch.length<=7&&ch.join("")===ja)cands.push({g,e,ja,ch})}));if(!cands.length)return null;const c=cands[i%cands.length];
  return{t:"order",refs:[c.g.id],ja:c.ja,zh:c.e.zh,ch:c.ch,pool:shuf(c.ch.map((t,k)=>({t,k}))),ans:[],ask:"正しい語順に並べよう",why:`正解：${c.ja}\n${c.e.zh||""}`}},
 err(s,i){const gs=(s.G.length?s.G:gPools(s.lv).G).filter(g=>/→/.test(g.errors||""));if(!gs.length)return null;const g=gs[i%gs.length];const m=(g.errors||"").match(/^(.+?)\s*→\s*(.+?)(?:（(.*)）)?\s*$/);if(!m)return null;
  const bad=m[1].trim(),good=m[2].trim();if(Array.from(bad).length>40||Array.from(good).length>40||bad===good)return null;const o=shuf([good,bad]);
  return{t:"err",refs:[g.id],ask:"正しい文はどちら？",opts:o,a:o.indexOf(good),why:(m[3]||"")+`\n正：${good}\n誤：${bad}`}},
 trans(s,i){const gs=s.G.length?s.G:gPools(s.lv).G,P=gPools(s.lv);const cs=[];gs.forEach(g=>g.examples.forEach(e=>{if(e.zh&&e.ja)cs.push({g,e})}));if(!cs.length)return null;const c=cs[i%cs.length],ja=plain(c.e.ja);
  const pool=P.G.flatMap(g=>g.examples.map(e=>plain(e.ja||"")));const m=mkOpts(ja,pool,3,true);if(!m)return null;return{t:"trans",refs:[c.g.id],zh:c.e.zh,ask:"対応する日本語はどれ？",...m,why:`${ja}\n${c.e.zh}`}},
 comp(s,i){const P=gPools(s.lv);if(!P.R.length)return null;const r=P.R[(s.n+i)%P.R.length],q=r.qs[i%r.qs.length];const m=mkOpts(q.a,P.R.flatMap(x=>x.qs.map(y=>y.a)),3);if(!m)return null;
  return{t:"comp",refs:[],passage:r.text,title:r.title,q:q.q,ask:q.q,...m,why:q.why||""}},
 convo(s,i){const T=gPools(s.lv).T;if(!T.length)return null;const sc=T[(s.n+i)%T.length],L=sc.lines;const k=[];L.forEach((l,j)=>{if(j+1<L.length)k.push(j)});if(!k.length)return null;const j=k[i%k.length];
  const rep=l=>plain(l.ja).replace(/^[^：]*：/,""),ask=L[j],right=rep(L[j+1]);const pool=T.flatMap(x=>x.lines.map(rep));const m=mkOpts(right,pool,3,true);if(!m)return null;
  return{t:"convo",refs:[],scene:sc.scene,ask:"適切な返事はどれ？",line:ask.ruby||ask.ja,lzh:ask.zh,...m,why:`${L[j+1].zh||""}`}},
 match(s,i){const V=s.V.slice(0,4);if(V.length<4)return null;const ms=V.map(v=>v.meaning);if(uniq(ms).length<4)return null;
  return{t:"match",refs:V.map(v=>v.id),L:V.map((v,k)=>({k,w:v.word,r:v.kana})),R:shuf(V.map((v,k)=>({k,m:v.meaning}))),done:[],sel:null,miss:0,ask:"ことばと意味をペアにしよう",why:V.map(v=>`${v.word}（${v.kana}）＝${v.meaning}`).join("\n")}}
};
function gBuild(lv,n){const s=gSpec(lv,n),T=n%2?["read","mean","listen","fill","trans","match","convo","comp"]:["mean","read","fill","match","order","listen","err","trans"];
  const out=[];let k=0;for(const t of T){const q=Qb[t](s,k++);if(q)out.push(q)}
  const alt=["mean","fill","read","trans","order","match"];let g=0;while(out.length<5&&g<18){const q=Qb[alt[g%alt.length]](s,out.length+g);g++;if(q&&!out.some(o=>o.t===q.t&&o.refs[0]===q.refs[0]))out.push(q)}
  return{s,qs:out.slice(0,QMAX)}}

/* ---------- 元件 ---------- */
const NAVI={
 gmap:'<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="17" fill="#fff6dc" stroke="#8a5a2a" stroke-width="3"/><path d="M24 11 L29 25 L24 22 L19 25Z" fill="#d9523d"/><path d="M24 37 L19 23 L24 26 L29 23Z" fill="#5a6a8a"/><circle cx="24" cy="24" r="2.4" fill="#8a5a2a"/></svg>',
 learn:'<svg viewBox="0 0 48 48"><rect x="11" y="8" width="24" height="32" rx="4" fill="#fff6dc" stroke="#8a5a2a" stroke-width="3"/><path d="M17 17h12M17 24h12M17 31h7" stroke="#c98a3a" stroke-width="3" stroke-linecap="round"/><path d="M33 30 L42 14 L45 17 L36 33 L31 35Z" fill="#e8668a" stroke="#8a5a2a" stroke-width="2.4" stroke-linejoin="round"/></svg>',
 rl:'<svg viewBox="0 0 48 48"><path d="M6 12 Q15 8 24 13 Q33 8 42 12 V37 Q33 33 24 38 Q15 33 6 37Z" fill="#fff6dc" stroke="#8a5a2a" stroke-width="3" stroke-linejoin="round"/><path d="M24 13 V38" stroke="#8a5a2a" stroke-width="2.6"/><path d="M11 19h8M11 25h8M29 19h8M29 25h8" stroke="#c98a3a" stroke-width="2.4" stroke-linecap="round"/></svg>',
 rev:'<svg viewBox="0 0 48 48"><path d="M10 22 A14 14 0 0 1 36 15" stroke="#5fa86a" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M38 26 A14 14 0 0 1 12 33" stroke="#e8668a" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M30 6 L40 14 L28 19Z" fill="#5fa86a"/><path d="M18 42 L8 34 L20 29Z" fill="#e8668a"/></svg>',
 me:'<svg viewBox="0 0 48 48"><ellipse cx="24" cy="31" rx="11" ry="9" fill="#fff6dc" stroke="#8a5a2a" stroke-width="3"/><circle cx="12" cy="21" r="5" fill="#fff6dc" stroke="#8a5a2a" stroke-width="2.6"/><circle cx="36" cy="21" r="5" fill="#fff6dc" stroke="#8a5a2a" stroke-width="2.6"/><circle cx="19" cy="12" r="5" fill="#fff6dc" stroke="#8a5a2a" stroke-width="2.6"/><circle cx="29" cy="12" r="5" fill="#fff6dc" stroke="#8a5a2a" stroke-width="2.6"/></svg>'};
const IC={lock:'<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="3" fill="#8a8a92"/><path d="M8 11V8a4 4 0 0 1 8 0v3" stroke="#8a8a92" stroke-width="2.6" fill="none"/></svg>',
 check:'<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7" stroke="#fff" stroke-width="3.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
 back:'<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" stroke="#8a5a2a" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
 snd:'<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="#8a5a2a"/><path d="M16 8.5a5 5 0 0 1 0 7M18.6 6a8.6 8.6 0 0 1 0 12" stroke="#8a5a2a" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
 mute:'<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z" fill="#8a5a2a"/><path d="M16 9l5 6M21 9l-5 6" stroke="#c0432f" stroke-width="2.4" stroke-linecap="round"/></svg>',
 gear:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.4" fill="none" stroke="#8a5a2a" stroke-width="2.6"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1" stroke="#8a5a2a" stroke-width="2.6" stroke-linecap="round"/></svg>',
 play:'<svg viewBox="0 0 24 24"><path d="M9 6l9 6-9 6z" fill="#fff"/></svg>',
 spk:'<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z" fill="#fff"/><path d="M15 8.5a5 5 0 0 1 0 7M17.6 6a8.6 8.6 0 0 1 0 12" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>'};
const STAR='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.4l3 6.4 7 .9-5.2 4.9 1.4 6.9L12 18l-6.2 3.5 1.4-6.9L2 9.7l7-.9z"/></svg>';
const gstars=(n,c="gs")=>[1,2,3].map(i=>`<i class="${c} ${i<=n?"on":""}">${STAR}</i>`).join("");
const starsOf=a=>a>=.9?3:a>=.7?2:1;
const petals=n=>`<div class="ptl" aria-hidden="true">${[...Array(n)].map((_,i)=>`<i style="left:${(i*37+11)%100}%;animation-delay:${-(i*1.7)%9}s;animation-duration:${8+(i*3)%6}s;--s:${.6+(i%4)*.25}"></i>`).join("")}</div>`;

/* ---------- 探索地圖 ---------- */
let GW=null;const mpos=n=>{const[x,y]=NPOS[n%CH],side=x<200?1:-1;return[((x+side*52)/3.9).toFixed(2),((y+8)/9).toFixed(2)]};
VIEWS.diary=VIEWS.home;
VIEWS.gmap=()=>{const lv=gLv(),I=GI[lv],N=gN(lv),done=gLvDone(lv),cur=gCur(lv),C=gChN(lv),ch=Math.min(C-1,st.ch??Math.floor(cur/CH)),b0=ch*CH,cnt=Math.min(CH,N-b0);
  const sel=(st.sel!=null&&st.sel>=b0&&st.sel<b0+cnt)?st.sel:(cur>=b0&&cur<b0+cnt?cur:b0),sp=gSpec(lv,sel),pd=gp(lv,sel);
  const pts=NPOS.slice(0,cnt);
  const seg=i=>{const[a,b]=[pts[i],pts[i+1]],my=(a[1]+b[1])/2;return`M${a[0]} ${a[1]} C${a[0]} ${my} ${b[0]} ${my} ${b[0]} ${b[1]}`};
  const path=pts.slice(0,-1).map((_,i)=>`<path d="${seg(i)}" class="pb"/><path d="${seg(i)}" class="pd ${gp(lv,b0+i)?"on":""}"/>`).join("");
  const nodes=pts.map(([x,y],k)=>{const n=b0+k,s=gNodeState(lv,n),r=gp(lv,n),g=gSpec(lv,n),lab=gTitle(g).slice(0,9);
    const ic=s==="done"||s==="review"?IC.check:s==="cur"?IC.play:`<b>${n+1}</b>`;
    return`<button class="node ${s} ${n===sel?"sel":""}" style="left:${x/3.9}%;top:${y/9}%" data-a="gsel" data-v="${n}" aria-label="第${n+1}話 ${esc(lab)}"><span class="nb">${ic}</span>${s==="review"?'<em class="rv">復習</em>':""}<span class="nl">${esc(lab)}</span>${r?`<span class="ns">${gstars(r.stars)}</span>`:""}</button>`}).join("");
  const mp=mpos(cur),pet=cur>=b0&&cur<b0+cnt?`<div class="mpet" style="left:${mp[0]}%;top:${mp[1]}%">${MASCOT("welcome")}<div class="say">${done?"つぎはここだよ！":"やっほー！いっしょに日本語の旅へ！"}</div></div>`:"";
  const pct=Math.round(done/N*100);
  const chn=`<div class="chrow"><button class="chb" data-a="gch" data-v="-1" ${ch<=0?"disabled":""} aria-label="前の章">‹</button><div class="chn"><b>第${ch+1}章</b> ／ 全${C}章<small>第${b0+1}〜${b0+cnt}話</small></div><button class="chb" data-a="gch" data-v="1" ${ch>=C-1?"disabled":""} aria-label="次の章">›</button></div>`;
  const lvp=GLV.map(l=>`<button class="lvp ${l===lv?"on":""}" data-a="glv" data-v="${l}">${l}</button>`).join("");
  const words=sp.V.slice(0,3).map(v=>plain(v.word)).join("・"),gn=sp.G[0]?plain(sp.G[0].name):"";
  return`<div class="gm gl-${lv}"><div class="hud"><div class="hud-l"><div class="hud-av">${MASCOT("happy")}</div><div class="hud-t"><small>${lv}・${I.s}</small><b>${I.t}</b><div class="hbar"><i style="width:${pct}%"></i></div></div></div>
   <div class="hud-r"><button class="ib" data-a="gsnd" aria-label="音效">${S.mute?IC.mute:IC.snd}</button><button class="ib" data-a="go2" data-v="set" aria-label="設定">${IC.gear}</button></div></div>
   <div class="lvrow">${lvp}<button class="lvp diag" data-a="ptgo">程度診斷</button></div>${chn}
   <div class="mapscroll" id="ms"><div class="mapw">${SCENE(lv)}${petals(10)}<svg class="mpath" viewBox="0 0 390 900" preserveAspectRatio="none" aria-hidden="true">${path}</svg>${nodes}
    ${pet}</div></div>
   <div class="lcard"><div class="lc-h"><span class="lc-k">${pd?"もういちど":"いまのレッスン"}</span><span class="lc-n">第${sel+1}話</span><span class="lc-p">${done}／${N}</span></div>
    <div class="lc-t">${esc(gTitle(sp))}</div><div class="lc-l"><span>単語：${esc(words)}</span><span>${gn?"文法："+esc(gn):""}</span></div>
    <div class="lc-f"><small class="stat">${esc(gStatus(sp))}${pd?`・前回 ${Math.round(pd.best*100)}%`:""}</small><button class="go" data-a="gstart" data-v="${sel}">${pd?"もう一度":"レッスンをはじめる"}</button></div></div></div>`};
VIEWS.home=VIEWS.gmap;VIEWS.cover=VIEWS.gmap;
Object.assign(A,{
 glv:v=>{S.glv=v;S.set.level=v;st={};save();render()},
 gch:v=>{const lv=gLv(),C=gChN(lv),c=Math.max(0,Math.min(C-1,(st.ch??Math.floor(gCur(lv)/CH))+(+v)));st={ch:c};render()},
 gsel:v=>{const m=$("ms");st.mst=m?m.scrollTop:null;st.sel=+v;render()},
 gsnd:()=>{S.mute=!S.mute;save();if(!S.mute)sfx("tap",true);render()},
 gstart:v=>{const lv=gLv();GQ=gBuild(lv,+v);GQ.n=+v;GQ.i=0;GQ.ok=0;GQ.t0=Date.now();GQ.log=[];GQ.res=null;GQ.sel=null;go("play")},
});

/* ---------- 答題 ---------- */
const blank=q=>rb(q).replace(/（　*）|\(　*\)/g,'<span class="bl">　　　</span>');
function qBody(q){const o=(arr,cls="")=>arr.map((t,i)=>{const c=GQ.res?(i===q.a?" good":(i===GQ.sel?" bad":"")):(i===GQ.sel?" sel":"");return`<button class="opt${cls}${c}" data-a="gpick" data-v="${i}" ${GQ.res?"disabled":""}><b>${i+1}</b><span>${q.t==="read"||q.t==="listen"||q.t==="mean"?esc(plain(t)):rb(t)}</span>${GQ.res&&i===q.a?`<u class="tick">${IC.check}</u>`:""}</button>`}).join("");
  switch(q.t){
  case"mean":return`<div class="qc"><div class="pw">${esc(q.pw)}</div><div class="pk">${esc(q.pk)}</div><div class="pq">${q.ask}</div></div><div class="opts">${o(q.opts)}</div>`;
  case"read":return`<div class="qc"><div class="pw">${esc(q.pw)}</div><div class="pq">${q.ask}</div></div><div class="opts">${o(q.opts)}</div>`;
  case"listen":return`<div class="qc"><button class="spk" data-a="gsay" aria-label="音声を再生">${IC.spk}</button><div class="pq">${q.ask}</div><small class="mute">※ 瀏覽器內建合成語音（非真人錄音）；若沒有聲音請確認靜音與音量。</small></div><div class="opts">${o(q.opts)}</div>`;
  case"fill":return`<div class="qc"><div class="pq s">${q.ask}</div><div class="pj">${blank(q.q)}</div></div><div class="opts">${o(q.opts)}</div>`;
  case"err":return`<div class="qc"><div class="pq">${q.ask}</div></div><div class="opts wide">${o(q.opts)}</div>`;
  case"trans":return`<div class="qc"><div class="pq s">${q.ask}</div><div class="pz">${esc(q.zh)}</div></div><div class="opts wide">${o(q.opts)}</div>`;
  case"comp":return`<div class="qc"><div class="pq s">${esc(q.title)}</div><div class="pas">${rb(q.passage)}</div><div class="pq">${esc(q.q)}</div></div><div class="opts wide">${o(q.opts)}</div>`;
  case"convo":return`<div class="qc"><div class="pq s">場面：${esc(q.scene)}</div><div class="pj">${rb(q.line)}</div><small class="mute">${esc(q.lzh||"")}</small><div class="pq">${q.ask}</div></div><div class="opts wide">${o(q.opts)}</div>`;
  case"order":{const ans=q.ans.map((k,ix)=>`<button class="tile on" data-a="gordu" data-v="${ix}" ${GQ.res?"disabled":""}>${esc(q.pool.find(x=>x.k===k).t)}</button>`).join("");
    const pool=q.pool.map(x=>`<button class="tile ${q.ans.includes(x.k)?"used":""}" data-a="gord" data-v="${x.k}" ${GQ.res||q.ans.includes(x.k)?"disabled":""}>${esc(x.t)}</button>`).join("");
    return`<div class="qc"><div class="pq s">${q.ask}</div><div class="pz">${esc(q.zh||"")}</div></div><div class="slots ${GQ.res?(GQ.ok1?"good":"bad"):""}">${ans||'<span class="mute">タップして並べる</span>'}</div><div class="tiles">${pool}</div>`}
  case"match":{const L=q.L.map(x=>`<button class="mt ${q.done.includes(x.k)?"ok":""} ${q.sel&&q.sel[0]==="L"&&q.sel[1]===x.k?"sel":""}" data-a="gmt" data-v="L${x.k}" ${q.done.includes(x.k)?"disabled":""}><b>${esc(x.w)}</b><small>${esc(x.r)}</small></button>`).join("");
    const R=q.R.map(x=>`<button class="mt ${q.done.includes(x.k)?"ok":""} ${q.sel&&q.sel[0]==="R"&&q.sel[1]===x.k?"sel":""}" data-a="gmt" data-v="R${x.k}" ${q.done.includes(x.k)?"disabled":""}>${esc(x.m)}</button>`).join("");
    return`<div class="qc"><div class="pq">${q.ask}</div><small class="mute">已配對 ${q.done.length}／4・失誤 ${q.miss}</small></div><div class="mtg"><div>${L}</div><div>${R}</div></div>`}}
  return""}
function exHTML(q){const x=(q.refs||[]).map(id=>D.G[id]||D.V[id]).filter(Boolean);let h="";
  x.forEach(it=>{if(it.name)h+=`<h4>${rb(it.name)}</h4><p><b>接續：</b>${esc(it.connect||"")}</p><p>${esc(it.detail||it.meaning||"")}</p>`+(it.examples?.[0]?`<p class="ex">${rb(it.examples[0].ruby||it.examples[0].ja)}<br><small>${esc(it.examples[0].zh||"")}</small></p>`:"")+(it.errors?`<p class="mute">常見錯誤：${esc(it.errors)}</p>`:"")+(it.similar?`<p class="mute">相似：${esc(it.similar)}</p>`:"");
    else h+=`<h4>${esc(it.word)}（${esc(it.kana)}）</h4><p>${esc(it.meaning)}</p>`+(it.collocation?`<p class="mute">搭配：${esc(it.collocation)}</p>`:"")+(it.example?`<p class="ex">${rb(it.example)}<br><small>${esc(it.zh||"")}</small></p>`:"")});
  return(h||"")+`<p class="why">${esc(q.why||"").replace(/\n/g,"<br>")}</p>`+`<p class="mute small">${x.some(i=>i.proof==="未校對")?"※ 此教材尚未人工校對，內容僅供參考。":""}</p>`}
const MSG={good:["正解！","すごい！","その調子！","いいね！"],bad:["おしい！","だいじょうぶ！","つぎはできるよ！"]};
VIEWS.play=()=>{if(!GQ||!GQ.qs.length)return`<div class="gm"><p class="c">教材不足，無法產生題目。</p><button class="go" data-a="gmap">返回地圖</button></div>`;
  const q=GQ.qs[GQ.i],lv=GQ.s.lv,tot=GQ.qs.length,res=GQ.res,mood=res?(res==="y"?"celebrate":"think"):"blink";
  const segs=GQ.qs.map((_,i)=>`<i class="${i<GQ.i?(GQ.log[i]?"ok":"ng"):i===GQ.i?"cur":""}"></i>`).join("");
  const canCheck=q.t==="order"?q.ans.length===q.ch.length:q.t==="match"?false:GQ.sel!==null;
  const fb=res?`<div class="fb ${res}"><div class="fb-h">${res==="y"?`<span class="fb-i">${IC.check}</span>${MSG.good[GQ.i%4]}`:`<span class="fb-i x">！</span>${MSG.bad[GQ.i%3]} 正しい答えを確認しよう`}</div><div class="fb-b">${esc((q.why||"").split("\n")[0]).replace(/\n/g,"<br>")}</div></div>`:"";
  const bar=res?`<button class="bt sec" data-a="gexp">解析を見る</button><button class="bt go" data-a="gnext">${GQ.i+1>=tot?"結果を見る":"つぎの問題へ"} ›</button>`:`<button class="bt go" data-a="gcheck" ${canCheck?"":"disabled"}>${q.t==="match"?"ペアを選ぼう":"答えを確認"}</button>`;
  return`<div class="gq gl-${lv}"><div class="qbg">${SCENE(lv)}</div><div class="qwash"></div>${petals(8)}
  <header class="qh"><button class="ib" data-a="gquit" aria-label="返回">${IC.back}</button><div class="qt"><small>${QL[q.t]}</small><b>${lv}・第${GQ.n+1}話　${esc(gTitle(GQ.s))}</b></div><button class="ib" data-a="gsnd" aria-label="音效">${S.mute?IC.mute:IC.snd}</button></header>
  <div class="qp"><div class="segs">${segs}</div><span>${GQ.i+1}/${tot}</span></div>
  <div class="qm"><div class="mrow"><div class="mc-w ${res==="y"?"jmp":""}">${MASCOT(res==="y"?"celebrate":res==="n"?"think":q.t==="listen"?"wait":"blink")}</div><div class="bub">${res?(res==="y"?"いい調子！":"だいじょうぶ、次で取り返そう！"):q.t==="match"?"ことばと意味を合わせてね":q.t==="order"?"語順を考えてみよう":"答えを選んでね"}</div></div>
  ${qBody(q)}${fb}</div><footer class="qbar">${bar}</footer>
  ${st.exp?`<div class="sheet"><div class="sh-in"><div class="sh-b">${exHTML(q)}</div><button class="bt go" data-a="gexp">閉じる</button></div></div>`:""}
  ${st.quit?`<div class="sheet"><div class="sh-in c"><p>レッスンをやめますか？<br><small class="mute">途中の進度は保存されません。</small></p><div class="row2"><button class="bt sec" data-a="gquit">つづける</button><button class="bt go" data-a="gquit2">やめる</button></div></div></div>`:""}</div>`};
function gFinishQ(ok){const q=GQ.qs[GQ.i];GQ.res=ok?"y":"n";GQ.ok1=ok;GQ.log[GQ.i]=ok;if(ok)GQ.ok++;
  (q.refs||[]).forEach(id=>{srs(id,ok?"ok":"ng");if(!ok&&S.it[id])S.it[id].n=TODAY()});
  if(q.ex){if(ok)delete S.wrong[q.ex];else S.wrong[q.ex]={n:(S.wrong[q.ex]?.n||0)+1,t:Date.now(),cat:"文法接續"}}
  const d=S.days[TODAY()]??={n:0,ok:0,tot:0};d.tot++;if(ok)d.ok++;S.xp=(S.xp||0)+(ok?10:3);save();sfx(ok?"good":"bad");render()}
Object.assign(A,{
 gpick:v=>{if(GQ.res)return;GQ.sel=+v;render()},
 gcheck:()=>{const q=GQ.qs[GQ.i];if(GQ.res)return;if(q.t==="order"){gFinishQ(q.ans.map(k=>q.pool.find(x=>x.k===k).t).join("")===q.ja);return}if(GQ.sel===null)return;gFinishQ(GQ.sel===q.a)},
 gord:v=>{const q=GQ.qs[GQ.i];if(GQ.res||q.ans.includes(+v))return;q.ans.push(+v);render()},
 gordu:v=>{const q=GQ.qs[GQ.i];if(GQ.res)return;q.ans.splice(+v,1);render()},
 gmt:v=>{const q=GQ.qs[GQ.i];if(GQ.res)return;const side=v[0],k=+v.slice(1);if(!q.sel||q.sel[0]===side){q.sel=[side,k];render();return}
   const l=side==="L"?k:q.sel[1],r=side==="R"?k:q.sel[1];q.sel=null;if(l===r){q.done.push(l);if(q.done.length===4){gFinishQ(q.miss===0);return}sfx("tap",true)}else{q.miss++;sfx("bad")}render()},
 gsay:()=>{const q=GQ.qs[GQ.i];if(S.mute)return;say(q.say,.8)},
 gexp:()=>{st.exp=!st.exp;render()},gquit:()=>{st.quit=!st.quit;render()},gquit2:()=>{GQ=null;H=[];tab("gmap")},
 gnext:()=>{st.exp=false;if(GQ.i+1>=GQ.qs.length){gFinish();return}GQ.i++;GQ.res=null;GQ.sel=null;GQ.ok1=null;render();const m=document.querySelector(".qm");m&&(m.scrollTop=0)},
 gmap:()=>{GQ=null;H=[];tab("gmap")},
 gnextlv:()=>{const lv=gLv();let n=GQ.n+1,l=lv;if(n>=gN(lv)){const i=GLV.indexOf(lv);if(i<GLV.length-1){l=GLV[i+1];n=0;S.glv=l;S.set.level=l}else return A.gmap()}A.gstart(n);},
});
/* ---------- 通關 ---------- */
function gFinish(){const lv=GQ.s.lv,n=GQ.n;{const m=mpos(gCur(lv));GW={lv,ch:Math.floor(gCur(lv)/CH),l:m[0]+'%',t:m[1]+'%'}}const tot=GQ.qs.length,acc=GQ.ok/tot,secs=Math.max(1,Math.round((Date.now()-GQ.t0)/1000)),prev=gp(lv,n);
  const vids=uniq(GQ.qs.flatMap(q=>q.refs||[]));const nv=vids.filter(i=>i[0]==="V").length,ng=vids.filter(i=>i[0]==="G").length;
  S.gp??={};const best=prev?Math.max(prev.best,acc):acc;S.gp[lv+"-"+(n+1)]={best,stars:starsOf(best),plays:(prev?.plays||0)+1,last:TODAY(),ok:GQ.ok,tot};
  (S.gtime??={})[TODAY()]=(S.gtime[TODAY()]||0)+secs;const d=S.days[TODAY()]??={n:0,ok:0,tot:0};d.n++;S.glast={lv,n};S.xp=(S.xp||0)+20;save();
  GQ.out={lv,n,tot,ok:GQ.ok,acc,secs,nv,ng,streak:streak(),stars:starsOf(acc),first:!prev};st={};sfx("done");V={v:"clear",p:{}};render(1)}
VIEWS.clear=()=>{const o=GQ?.out;if(!o)return VIEWS.gmap();const mm=Math.floor(o.secs/60),ss=o.secs%60,last=o.lv===GLV[4]&&o.n===gN(o.lv)-1;
  const conf=[...Array(40)].map((_,i)=>`<i style="left:${(i*29+7)%100}%;--d:${(i*0.13)%2.4}s;--c:${["#ff8fa8","#ffd34d","#7ad0a0","#8ab8ff","#fff"][i%5]};--r:${(i*47)%360}deg"></i>`).join("");
  const cell=(ico,k,v)=>`<div class="rc"><span class="ri">${ico}</span><small>${k}</small><b>${v}</b></div>`;
  return`<div class="gc gl-${o.lv}"><div class="qbg">${SCENE(o.lv)}</div><div class="qwash lite"></div>${petals(14)}<div class="conf">${conf}</div>
  <div class="gc-in"><div class="gc-st">${[1,2,3].map(i=>`<i class="bs ${i<=o.stars?"on":""}" style="animation-delay:${.5+i*.3}s">${STAR}</i>`).join("")}</div>
  <div class="gc-t"><small>LESSON COMPLETE！</small><h1>レッスンクリア！</h1><p>${o.lv}・第${o.n+1}話　${esc(gTitle(GQ.s))}</p></div>
  <div class="gc-m">${MASCOT("jump")}</div>
  <div class="gc-r"><div class="gc-rh">学習の結果</div><div class="rg">
   ${cell("◎","正答率",`<span class="cnt" data-to="${Math.round(o.acc*100)}">0</span>%`)}${cell("✔","正解数",`<span class="cnt" data-to="${o.ok}">0</span> / ${o.tot}`)}
   ${cell("◷","学習時間",mm?`${mm}分${ss}秒`:`${ss}秒`)}${cell("言","練習した単語",`<span class="cnt" data-to="${o.nv}">0</span> 語`)}
   ${cell("文","練習した文法",`<span class="cnt" data-to="${o.ng}">0</span> 項`)}${cell("炎","連続学習日数",`<span class="cnt" data-to="${o.streak}">0</span> 日`)}</div>
   <div class="gc-msg">${MASCOT("happy",44)}<p>${o.acc>=.9?"すばらしい！この調子でもう1レッスンいこう！":o.acc>=.7?"よくがんばりました！間違えた問題は「復習」に入っているよ。":"おつかれさま！間違えた問題は「復習」で何度でも練習できるよ。"}</p></div></div>
  <div class="gc-b"><button class="bt big" data-a="gnextlv">${last?"もう一度はじめから":"次のレッスンへ"} ›</button><button class="bt sec" data-a="gmap">マップにもどる</button></div></div></div>`};
function gCount(){document.querySelectorAll(".cnt").forEach(e=>{const to=+e.dataset.to,t0=performance.now();const f=t=>{const p=Math.min(1,(t-t0)/900);e.textContent=Math.round(to*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(f)};requestAnimationFrame(f)})}

/* ---------- 導覽與整合 ---------- */
NAV.splice(0,NAV.length,["gmap","探索"],["learn","練習"],["rl","閱讀"],["rev","複習"],["me","我的"]);
Object.assign(GRP,{home:"gmap",gmap:"gmap",gl:"learn",vl:"learn",conv:"learn",cdet:"learn",explore:"learn",gdet:"learn",vdet:"learn",quiz:"learn",rl:"rl",rdet:"rl",rev:"rev",col:"me",diary:"me",set:"me",ptstart:"gmap"});
["play","clear"].forEach(x=>FOCUS.add(x));TITLES.explore="旅遊・商務會話";TITLES.diary="今日の手帳";TITLES.gmap="探索";
const _render=render;
render=function(a){if(V.v==='cover'||V.v==='home'){V={v:'gmap',p:{}};H=[]}_render(a);const v=V.v,gm=v==="gmap"||v==="play"||v==="clear",sh=$("shell");sh.classList.toggle("gmode",gm);
  if(v==="play"||v==="clear"){$("top").innerHTML="";$("bot").innerHTML=""}
  else if(v==="gmap")$("top").innerHTML="";
  const g=GRP[v]||v;if(!(v==="play"||v==="clear")&&NAV.some(n=>n[0]===g)&&!FOCUS.has(v))$("bot").innerHTML=`<nav class="gnav">${NAV.map(([k,t])=>`<button class="${g===k?"on":""}" data-a="tab" data-v="${k}" aria-label="${t}"><span class="gi">${NAVI[k]}</span><em>${t}</em></button>`).join("")}</nav>`;
  if(v==="gmap"){const pe=document.querySelector(".mpet");if(GW&&pe){const f=GW;GW=null;if(f.lv===gLv()&&f.ch===Math.floor(gCur(gLv())/CH)){const tl=pe.style.left,tt=pe.style.top;pe.style.transition="none";pe.style.left=f.l;pe.style.top=f.t;void pe.offsetWidth;pe.style.transition="";requestAnimationFrame(()=>{pe.style.left=tl;pe.style.top=tt})}}const m=$("ms");if(m){requestAnimationFrame(()=>{const cur=gCur(gLv()),cc=Math.floor(cur/CH),sc=st.ch??cc,y=(sc===cc?NPOS[cur%CH][1]:810)/900*m.scrollHeight;m.scrollTop=st.mst!=null?st.mst:Math.max(0,y-m.clientHeight*.5)})}}
  if(v==="clear")requestAnimationFrame(gCount)};
/* 我的：加入「今日の手帳」入口（保留舊版每日任務） */
const _meV=VIEWS.me;VIEWS.me=()=>`<div class="mylink"><button class="btn" data-a="go2" data-v="diary">今日の手帳（每日任務・學習計畫）</button></div>`+_meV();

const _lrn=VIEWS.learn;VIEWS.learn=()=>_lrn()+`<div class="mylink"><button class="btn" data-a="go2" data-v="explore">旅遊會話・商務日文</button></div>`;

/* 修正舊版文法頁「句子重組」：原 chunkA(ja) 少了切分長度，整句只會變成一個字塊 */
orderInit=function(g){const e=g.examples[(st.oi||0)%g.examples.length],ja=plain(e.ja),ch=gChunk(ja);st.or={ja,zh:e.zh,pool:shuf(ch.map((t,i)=>({t,i}))),ans:[],res:null}};
