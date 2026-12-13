/* ことば日和 — 言葉の旅人：核心（存檔、題庫、畫面） */
const KEY="kotoba-rpg1",VER=1;
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const rb=s=>esc(s).replace(/\[([^\]|]+)\|([^\]]+)\]/g,"<ruby>$1<rt>$2</rt></ruby>");
const plain=s=>String(s??"").replace(/\[([^\]|]+)\|([^\]]+)\]/g,"$1");
const rnd=a=>a[Math.floor(Math.random()*a.length)],shuf=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const $=s=>document.querySelector(s);
const G={view:"town",p:{},timers:[],data:null,B:null};
/* ---------- 存檔 ---------- */
const DEF=()=>({v:VER,created:false,name:"饅頭",look:{fur:"orange",weapon:"sword"},lv:1,xp:0,mats:{crystal:0,leaf:0,stone:0,shard:0,book:0,cloth:0,ore:0,gold:100},items:{potion:2},
 gear:{owned:{},eq:{}},skillLv:{sword:1,guess:1,heal:1,shield:1,time:1,grammar:1},pets:{owned:{},active:null},stars:{},cleared:{},chests:{},npc:{},quest:{},titles:["新米旅人"],title:"新米旅人",wrong:[],claims:{},
 st:{answered:0,correct:0,maxCombo:0,battles:0,wins:0,wrongCleared:0,crafted:0},set:{mute:false,reduce:false,timer:false,bgm:true},saved:0});
let S=DEF();
function load(){try{const j=JSON.parse(localStorage.getItem(KEY));if(j&&j.v)S=migrate(j)}catch(e){}}
function migrate(j){const d=DEF();const m={...d,...j,mats:{...d.mats,...j.mats},st:{...d.st,...j.st},set:{...d.set,...j.set},skillLv:{...d.skillLv,...j.skillLv},items:{...d.items,...j.items},gear:{owned:{...(j.gear?.owned)},eq:{...(j.gear?.eq)}}};m.pets={owned:{...((j.pets&&j.pets.owned)||{})},active:(j.pets&&j.pets.active)||null};m.v=VER;m.look={...(j.look||{}),fur:(j.look&&j.look.fur)||"orange",weapon:(j.look&&j.look.weapon)||"sword"};if(!m.name)m.name="饅頭";return m}
function save(){try{S.saved=Date.now();localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
function exportSave(){return JSON.stringify({app:"kotoba-rpg",version:VER,exported:new Date().toISOString(),save:S})}
function importSave(t){try{const j=JSON.parse(t);if(j.app!=="kotoba-rpg"||!j.save||!j.save.v)return"這不是有效的存檔檔案。";if(j.save.v>VER)return"存檔版本較新，請先更新遊戲。";S=migrate(j.save);save();return""}catch(e){return"無法讀取存檔：格式錯誤。"}}
/* ---------- 音效 ---------- */
let AC=null,bgmT=null,bgmI=0;
function actx(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}}return AC}
function tone(f,d=.12,ty="sine",v=.12,t0=0){if(S.set.mute)return;const a=actx();if(!a)return;const o=a.createOscillator(),g=a.createGain();o.type=ty;o.frequency.value=f;g.gain.setValueAtTime(v,a.currentTime+t0);g.gain.exponentialRampToValueAtTime(.0001,a.currentTime+t0+d);o.connect(g);g.connect(a.destination);o.start(a.currentTime+t0);o.stop(a.currentTime+t0+d+.02)}
const SFX={good:()=>{tone(660,.1,"triangle");tone(880,.14,"triangle",.12,.09)},bad:()=>{tone(200,.25,"sawtooth",.08)},hit:()=>{tone(120,.15,"square",.1)},skill:()=>{[523,659,784,1047].forEach((f,i)=>tone(f,.18,"triangle",.1,i*.07))},win:()=>{[523,659,784,1047,1319].forEach((f,i)=>tone(f,.25,"triangle",.1,i*.12))},lv:()=>{[392,523,659,784,1047].forEach((f,i)=>tone(f,.22,"square",.07,i*.09))},click:()=>tone(440,.05,"triangle",.07),open:()=>{[330,440,554,660].forEach((f,i)=>tone(f,.2,"triangle",.09,i*.08))}};
const sfx=n=>{try{SFX[n]&&SFX[n]()}catch(e){}};
function bgm(on){clearInterval(bgmT);bgmT=null;if(!on||S.set.mute||!S.set.bgm)return;const sc=[392,440,523,587,659,784];bgmT=setInterval(()=>{if(S.set.mute)return;tone(sc[bgmI%sc.length],.5,"sine",.025);if(bgmI%4===0)tone(sc[(bgmI*2)%sc.length]/2,.9,"triangle",.03);bgmI+=1+(Math.random()<.3?1:0)},520)}
/* ---------- 角色數值 ---------- */
const need=lv=>50+25*(lv-1);
const upg=id=>S.gear.owned[id]||0;
const eqObj=()=>{const o={};for(const k in S.gear.eq){const g=GEAR[S.gear.eq[k]];if(g)o[k]={...g,id:S.gear.eq[k]}}return o};
function stats(){const e=eqObj();let hp=0,atk=0,def=0;for(const k in e){const g=e[k],m=1+.25*upg(S.gear.eq[k]);hp+=Math.round((g.hp||0)*m);atk+=Math.round((g.atk||0)*m);def+=Math.round((g.def||0)*m)}
 return{hp:50+12*S.lv+hp,atk:8+2*S.lv+atk+(S.pets.active==="dragon"?3:0),def:1+Math.floor(S.lv/2)+def}}
function addMat(id,n){if(id==="potion"){S.items.potion=(S.items.potion||0)+n}else S.mats[id]=(S.mats[id]||0)+n}
function gainXP(n){const ups=[];S.xp+=n;while(S.xp>=need(S.lv)){S.xp-=need(S.lv);S.lv++;ups.push(S.lv)}return ups}
function toast(t){const d=document.createElement("div");d.className="toast";d.textContent=t;$("#game").appendChild(d);setTimeout(()=>d.remove(),1900)}
function checkPets(){const n=[];for(const k in PETS)if(!S.pets.owned[k]&&PETS[k].chk(S)){S.pets.owned[k]=1;if(!S.pets.active)S.pets.active=k;n.push(k)}if(n.length){G.petPop=(G.petPop||[]).concat(n);save()}return n}
const petHTML=(cls)=>S.pets.active?`<div class="pet ${cls||""}">${ART.pet(PETS[S.pets.active].art,PETS[S.pets.active].col)}</div>`:"";
function fxOverlay(icon,text,ms=1100){const d=document.createElement("div");d.className="fxo";d.innerHTML=`<div class="fxi">${icon}</div><div class="fxt">${esc(text)}</div>`+Array.from({length:12},(_,i)=>`<i style="--a:${i*30}deg"></i>`).join("");$("#game").appendChild(d);setTimeout(()=>d.remove(),ms)}
function showPetPop(){const k=G.petPop&&G.petPop.shift();if(!k)return;const P=PETS[k];sfx("lv");const h=`<div class="modal" data-a="petok"><div class="sheet c"><h3 style="color:#ffd878">新しい仲間！</h3><div class="pop" style="width:120px;margin:0 auto">${ART.pet(P.art,P.col)}</div><b>${P.n}</b><p class="small mute">${P.eff}</p><button class="btn sm" data-a="petok">一緒に行こう</button></div></div>`;$("#game").insertAdjacentHTML("beforeend",h)}
function lookObj(){return S.look}
const heroSVG=(o)=>ART.char(S.look,eqObj(),o);
/* ---------- 教材資料與題庫 ---------- */
async function loadData(){if(G.data)return G.data;const f=n=>fetch("data/app/"+n+".json").then(r=>r.json());const [v,g,e,r]=await Promise.all([f("vocabulary"),f("grammar"),f("exercises"),f("reading")]);
 const D={v,g,e,r};D.LV={};for(const lv of["N4","N3","N2"]){const V=v.filter(x=>x.level===lv).sort((a,b)=>a.id<b.id?-1:1);D.LV[lv]={VK:V.filter(x=>/[一-鿿]/.test(x.word)&&x.kana),VM:V.filter(x=>x.meaning&&x.meaning!==x.word&&!/[A-Za-z]/.test(x.meaning)),G:g.filter(x=>x.level===lv&&x.tier!=="index"&&x.connect&&x.meaning).sort((a,b)=>a.id<b.id?-1:1),E:e.filter(x=>x.level===lv&&x.kind==="g"&&x.mode==="fixed"&&x.a0&&!x.orphan&&x.a0.length<=8)}}
 D.V4=v.filter(x=>x.level==="N4").sort((a,b)=>a.id<b.id?-1:1);D.VK=D.V4.filter(x=>/[一-鿿]/.test(x.word)&&x.kana);D.VM=D.V4.filter(x=>x.meaning&&x.meaning!==x.word&&!/[A-Za-z]/.test(x.meaning));
 D.G4=g.filter(x=>x.level==="N4"&&x.tier!=="index").sort((a,b)=>a.id<b.id?-1:1);D.E4=e.filter(x=>x.level==="N4"&&x.kind==="g"&&x.mode==="fixed"&&x.a0&&!x.orphan&&x.a0.length<=8);
 D.ALLV=v.filter(x=>x.kana);G.data=D;return D}
const slice=(a,s,n)=>{const l=a.slice((s-1)*n,s*n);return l.length>=Math.min(4,n)?l:a.slice(-n)};
const LD=lv=>G.data.LV[lv];
function stageSlices(id){const L=LD(lvOf(id)),s=loc(id);return{vk:slice(L.VK,s,14),vm:slice(L.VM,s,10),g:slice(L.G,s,lvOf(id)==="N2"?4:5)}}
function mkQ(type,id){const L=LD(lvOf(id)),lo=loc(id),s=lo,sl=stageSlices(id),rev=Math.random()<.3&&lo>1;
 const P=(a,b)=>rev?rnd(b):rnd(a);
 if(type==="mean"&&L.VM.length>=4){const x=P(sl.vm,L.VM.slice(0,lo*10)),pool=L.VM.filter(y=>y.meaning!==x.meaning);const o=shuf([x.meaning,...shuf(pool).slice(0,3).map(y=>y.meaning)]);return{t:"單字意思",ref:x.id,q:`「${x.word}」（${x.kana}）の意味は？`,opts:o,a:o.indexOf(x.meaning),why:`${x.word}（${x.kana}）：${x.meaning}。${x.pos?"詞性："+x.pos:""}`}}
 if(type==="read"||type==="mean"){const x=P(sl.vk,L.VK.slice(0,lo*14)),pool=L.VK.filter(y=>y.kana!==x.kana);const near=shuf([...new Set(pool.filter(y=>Math.abs(y.kana.length-x.kana.length)<=1).map(y=>y.kana))]).slice(0,3);const o=shuf([x.kana,...near]);return{t:"漢字讀音",ref:x.id,q:`「${x.word}」の読み方は？`,opts:o,a:o.indexOf(x.kana),why:`${x.word} 讀作「${x.kana}」，意思是「${x.meaning}」。`}}
 if(type==="fill"&&L.E.length>=4){const ids=new Set(sl.g.map(g=>g.id)),sub=L.E.filter(e=>ids.has(e.ref)),x=rnd(rev||!sub.length?L.E:sub),pool=[...new Set(L.E.map(e=>e.a0))].filter(a=>a!==x.a0&&!(x.alts||[]).includes(a));const o=shuf([x.a0,...shuf(pool).slice(0,3)]);return{t:"文法填空",ref:x.ref,q:x.q.includes("（")?x.q:x.q+"（　）",opts:o,a:o.indexOf(x.a0),why:x.why||`答案是「${x.a0}」。`,ruby:true}}
 if(type==="conn"){const x=P(sl.g,L.G.slice(0,lo*(lvOf(id)==="N2"?4:5))),pool=[...new Set(L.G.map(g=>g.connect))].filter(c=>c&&c!==x.connect);const o=shuf([x.connect,...shuf(pool).slice(0,3)]);return{t:"文法接續",ref:x.id,q:`「${x.name}」の前にくる形は？`,opts:o,a:o.indexOf(x.connect),why:`${x.name}：${x.connect}。${x.limit||""}`}}
 if(type==="gmean"){const x=P(sl.g,L.G.slice(0,lo*(lvOf(id)==="N2"?4:5))),pool=[...new Set(L.G.map(g=>g.meaning))].filter(c=>c&&c!==x.meaning);const o=shuf([x.meaning,...shuf(pool).slice(0,3)]);return{t:"文法意思",ref:x.id,q:`「${x.name}」の意味は？`,opts:o,a:o.indexOf(x.meaning),why:`${x.name}：${x.meaning}（${x.connect}）`}}
 return mkQ("read",id)}
function stageQ(st,used){for(let i=0;i<30;i++){const q=mkQ(rnd(st.q),st.id);const k=q.t+q.ref+q.q;if(!used.has(k)){used.add(k);return q}}return mkQ("read",st.id)}
/* ---------- 導覽與畫面 ---------- */
const NAV=[["town","🏘","主城"],["adv","🗺","冒險"],["char","🧙","角色"],["bag","🎒","背包"],["quest","📜","任務"]];
function clearTimers(){G.timers.forEach(clearTimeout);G.timers=[]}
const later=(f,ms)=>{const t=setTimeout(f,ms);G.timers.push(t);return t};
function go(v,p={}){clearTimers();G.view=v;G.p=p;render()}
function shell(inner,{nav=true,top=true}={}){const st=stats();
 return(top?`<div class="top"><b>Lv.${S.lv}</b><div style="flex:1"><div class="bar xp"><i style="width:${100*S.xp/need(S.lv)}%"></i></div></div><span class="pill">●${S.mats.gold}</span><button class="pill" data-a="mute" style="border:0;color:inherit">${S.set.mute?"🔇":"🔊"}</button></div>`:"")+`<div class="view" id="vw">${inner}</div>`+(nav?`<div class="nav">${NAV.map(n=>`<button class="${(G.view===n[0]||(n[0]==="town"&&["forge","shop","train","review"].includes(G.view)))?"on":""}" data-a="nav" data-v="${n[0]}"><b>${n[1]}</b>${n[2]}</button>`).join("")}</div>`:"")}
function render(){const g=$("#game");g.className=S.set.reduce?"reduce":"";if(!S.created&&G.view!=="create")G.view="create";
 const V=VIEWS[G.view];if(!V){go("town");return}const out=V();g.innerHTML=out.html;out.after&&out.after();bgm(!["battle"].includes(G.view)&&true);if(G.petPop&&G.petPop.length&&G.view!=="battle"&&G.view!=="create"&&!document.querySelector(".modal"))showPetPop()}
const VIEWS={};
/* --- 建立角色 --- */
const HC=["#5a3a22","#2a2430","#c9803a","#e8d27a","#8a5ad8","#d85a8a"],OC=["#4f7cc2","#4f9a58","#c05a5a","#8a5ad8","#d49a2c","#3a3f55"];
VIEWS.create=()=>{const t=G.p.tmp||(G.p.tmp={name:S.name||"饅頭",fur:S.look.fur||"orange",weapon:S.look.weapon||"sword"});
 return{html:shell(`<div class="c" style="padding:14px"><h2>ことば日和<br><small style="font-size:14px;color:#ffd878">まんとうの大冒険</small></h2><p class="mute">狐狸狗「饅頭」と一緒に、ことばの世界へ出かけよう。</p>
 <div style="width:170px;margin:0 auto">${ART.char({fur:t.fur,weapon:t.weapon},{},{state:"win"})}</div>
 <div class="card" style="text-align:left"><label class="small mute">名字</label><input type="text" id="nm" maxlength="8" value="${esc(t.name)}" placeholder="饅頭" data-a="nm">
 <p class="small mute" style="margin:10px 0 2px">毛色（之後可依照真實照片調整）</p><div class="row">${Object.entries(MANTOU_FUR).map(([k,f])=>`<button class="chip ${t.fur===k?"on":""}" style="background:${f.c}" title="${f.n}" data-a="look" data-k="fur" data-v="${k}"></button>`).join("")}</div>
 <p class="small mute" style="margin:10px 0 2px">初始武器</p><div class="row">${[["sword","初心者之劍"],["staff","初心者之杖"],["book","記憶魔法書"]].map(w=>`<button class="btn sm ${t.weapon===w[0]?"":"sec"}" data-a="look" data-k="weapon" data-v="${w[0]}">${w[1]}</button>`).join("")}</div></div>
 <button class="btn" data-a="start">冒険を始める</button></div>`,{nav:false,top:false})}};
/* --- 主城 --- */
VIEWS.town=()=>{const st=nextStage();return{html:shell(`<div style="position:absolute;inset:0;background:#ffcf8a">${ART.town()}<div style="position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);width:24%;text-align:center" class="floaty">${petHTML()}${heroSVG()}<div class="pill" style="display:inline-block;margin-top:2px">${esc(S.name)}｜${esc(S.title)}</div></div>
 <div style="position:absolute;left:0;right:0;top:8px;text-align:center"><button class="btn" data-a="cont">⚔ 繼續冒險（${st?"第 "+loc(st.id)+" 關 "+st.n:"四季の森 全制覇"}）</button></div></div>`),after:()=>{document.querySelectorAll("[data-go]").forEach(n=>n.addEventListener("click",()=>{sfx("click");const t=n.dataset.go;if(t==="guild")go("quest");else if(t==="lib")location.href="index.html";else if(t==="train")go("train");else if(t==="forge")go("forge");else if(t==="shop")go("shop");else go("char")}))}}};
function nextStage(){return STAGES.find(s=>!S.cleared[s.id])||null}
const prevId=id=>id===101?10:id===201?110:id-1;
const unlocked=id=>id===1||(S.cleared[prevId(id)]||0)>0;
const loc=id=>id>200?id-200:id>100?id-100:id,lvOf=id=>id>200?"N2":id>100?"N3":"N4";
const regionOpen=lv=>lv==="N4"||(lv==="N3"&&(S.cleared[10]||0)>0)||(lv==="N2"&&(S.cleared[110]||0)>0);
const REGS=["N4","N3","N2"];
const RGN=()=>G.region||"N4";
function N3DECOR(){let s="";
 s+=`<defs><linearGradient id="g3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe3f7"/><stop offset=".16" stop-color="#7ec4e8"/><stop offset=".25" stop-color="#4fa6d8"/><stop offset=".3" stop-color="#f0dcae"/><stop offset=".55" stop-color="#bfe0a0"/><stop offset=".85" stop-color="#a8d490"/><stop offset="1" stop-color="#e8d2a0"/></linearGradient></defs><rect width="${MW}" height="${MH}" fill="url(#g3)"/>`;
 s+=`<path d="M0 420 Q120 380 200 430 Q160 520 0 540Z" fill="#4fa6d8"/><path d="M800 880 Q690 840 640 920 Q650 1040 800 1060Z" fill="#4fa6d8"/><path d="M0 1160 Q90 1120 150 1190 Q110 1300 0 1310Z" fill="#7ec4e8"/>`;
 for(let i=0;i<10;i++)s+=`<path d="M${40+i*76} ${150+(i%3)*50} q18-10 36 0 q18 10 36 0" stroke="#fff9" stroke-width="3" fill="none"/>`;
 s+=`<g transform="translate(150 190)"><path d="M-40 10 L40 10 L30 36 L-30 36Z" fill="#8a5a2b" stroke="#3a220d" stroke-width="3"/><path d="M0 -50 V10 M0 -46 L34 -6 H0Z" stroke="#3a220d" stroke-width="3" fill="#fff"/></g><g transform="translate(580 140) scale(.8)"><path d="M-40 10 L40 10 L30 36 L-30 36Z" fill="#8a5a2b" stroke="#3a220d" stroke-width="3"/><path d="M0 -50 V10 M0 -46 L34 -6 H0Z" stroke="#3a220d" stroke-width="3" fill="#ffd8d8"/></g>`;
 s+=`<g transform="translate(690 1110)"><path d="M-22 70 L-14 -60 H14 L22 70Z" fill="#f4f0e8" stroke="#3a3a3a" stroke-width="3"/><path d="M-14 -20 H14 M-18 20 H18" stroke="#d85a4a" stroke-width="10"/><rect x="-16" y="-84" width="32" height="24" fill="#ffd878" stroke="#3a3a3a" stroke-width="3"/><path d="M-20 -84 L0 -108 L20 -84Z" fill="#d85a4a" stroke="#3a3a3a" stroke-width="3"/><path d="M-120 -72 L-16 -72 M120 -72 L16 -72" stroke="#ffd87866" stroke-width="12"/><text y="96" text-anchor="middle" font-size="15" fill="#2a3a4a">白い灯台</text></g>`;
 s+=`<g transform="translate(110 1250)">${[[-50,0,"#d85a4a"],[10,10,"#4a8ac2"],[60,-6,"#e8b84a"]].map(h=>`<rect x="${h[0]-22}" y="${h[1]-20}" width="44" height="34" fill="#f4ecd8" stroke="#3a2a1a" stroke-width="3"/><path d="M${h[0]-28} ${h[1]-20} L${h[0]} ${h[1]-46} L${h[0]+28} ${h[1]-20}Z" fill="${h[2]}" stroke="#3a2a1a" stroke-width="3"/>`).join("")}<text y="46" text-anchor="middle" font-size="15" fill="#3a2a1a">港の市場</text></g>`;
 s+=`<g transform="translate(690 700)"><path d="M-18 60 L-10 -20 H10 L18 60Z" fill="#e8d8b8" stroke="#3a2a1a" stroke-width="3"/>${[0,90,180,270].map(a=>`<path d="M0 -24 L-8 -80 L8 -80Z" fill="#fff" stroke="#3a2a1a" stroke-width="2" transform="rotate(${a+20} 0 -24)"/>`).join("")}<text y="82" text-anchor="middle" font-size="15" fill="#3a2a1a">風車</text></g>`;
 s+=`<g transform="translate(110 650) rotate(-12)"><path d="M-70 10 L70 10 L50 50 L-50 50Z" fill="#6a4a2b" stroke="#2a180a" stroke-width="3"/><path d="M-6 -60 V10 M-6 -56 L30 -10 H-6Z" fill="#cfc4a8" stroke="#2a180a" stroke-width="3"/><text y="76" text-anchor="middle" font-size="15" fill="#2a180a" transform="rotate(12)">難破船</text></g>`;
 s+=`<g transform="translate(560 1055)"><rect x="-70" y="0" width="140" height="12" fill="#a8783a" stroke="#4a2a0a" stroke-width="3"/>${[-56,-20,20,56].map(x=>`<rect x="${x-3}" y="12" width="6" height="30" fill="#6a4a1a"/>`).join("")}</g>`;
 s+=`<g opacity=".9">${[[300,300,80],[430,260,100],[560,310,80],[480,330,70]].map(c=>`<ellipse cx="${c[0]}" cy="${c[1]}" rx="${c[2]}" ry="34" fill="#4a5568"/>`).join("")}<path d="M410 330 l-18 38 h16 l-12 34 l34-48 h-18 l14-24Z" fill="#ffe27a" stroke="#6a5a1a" stroke-width="2"/></g>`;
 return s}
/* --- 冒險地圖 --- */
const MW=800,MH=1500;
function N2DECOR(){let s=`<defs><linearGradient id="g2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a1440"/><stop offset=".25" stop-color="#3a2f78"/><stop offset=".5" stop-color="#4a4a8a"/><stop offset=".8" stop-color="#6a6aa8"/><stop offset="1" stop-color="#8a80b8"/></linearGradient></defs><rect width="${MW}" height="${MH}" fill="url(#g2)"/>`;
 const r=ART.R(5);for(let i=0;i<90;i++)s+=`<circle cx="${r()*MW}" cy="${r()*700}" r="${.8+r()*1.8}" fill="#fff" opacity="${.4+r()*.6}"/>`;
 s+=`<circle cx="630" cy="130" r="64" fill="#fff6d0"/><circle cx="650" cy="116" r="58" fill="#1f1850" opacity=".18"/><circle cx="630" cy="130" r="90" fill="#fff6d0" opacity=".12"/>`;
 s+=`<g transform="translate(400 290)"><rect x="-110" y="-70" width="220" height="100" fill="#5a4a9a" stroke="#1a1440" stroke-width="3"/>${[-90,-35,35,90].map(x=>`<rect x="${x-20}" y="-150" width="40" height="150" fill="#6a58b0" stroke="#1a1440" stroke-width="3"/><path d="M${x-26} -150 L${x} -200 L${x+26} -150Z" fill="#2a2060" stroke="#1a1440" stroke-width="3"/><rect x="${x-5}" y="-110" width="10" height="16" rx="5" fill="#ffe27a"/>`).join("")}<rect x="-22" y="-26" width="44" height="56" rx="22" fill="#14103a"/><text y="64" text-anchor="middle" font-size="16" fill="#e8e0ff">月影城</text></g>`;
 s+=`<g transform="translate(120 1020)"><rect x="-60" y="-30" width="120" height="80" fill="#6a4a3a" stroke="#2a1a10" stroke-width="3"/><path d="M-70 -30 L0 -80 L70 -30Z" fill="#3a2a5a" stroke="#2a1a10" stroke-width="3"/>${[-36,0,36].map(x=>`<rect x="${x-9}" y="-12" width="18" height="30" fill="#ffe27a" stroke="#2a1a10" stroke-width="2"/>`).join("")}<text y="76" text-anchor="middle" font-size="15" fill="#e8e0ff">魔導図書館</text></g>`;
 s+=`<g transform="translate(690 790)"><rect x="-26" y="-110" width="52" height="150" fill="#8a7aa8" stroke="#1a1440" stroke-width="3"/><circle cx="0" cy="-74" r="20" fill="#fff6d0" stroke="#1a1440" stroke-width="3"/><path d="M0 -74 V-86 M0 -74 L9 -70" stroke="#1a1440" stroke-width="3"/><path d="M-32 -110 L0 -150 L32 -110Z" fill="#3a2a5a" stroke="#1a1440" stroke-width="3"/><text y="64" text-anchor="middle" font-size="15" fill="#e8e0ff">時計塔</text></g>`;
 s+=`<g transform="translate(110 1250)"><rect x="-14" y="-120" width="28" height="150" fill="#8a7aa8" stroke="#1a1440" stroke-width="3"/><circle cx="0" cy="-132" r="22" fill="#4a3a8a" stroke="#1a1440" stroke-width="3"/><circle cx="0" cy="-132" r="8" fill="#ffe27a"/><text y="54" text-anchor="middle" font-size="15" fill="#e8e0ff">星見の塔</text></g>`;
 s+=`<g transform="translate(130 680)">${[[-30,0],[24,16],[-2,34]].map(h=>`<circle cx="${h[0]}" cy="${h[1]}" r="22" fill="#cfe8dc" stroke="#2a4a3a" stroke-width="2.5"/><circle cx="${h[0]}" cy="${h[1]}" r="8" fill="#fff6d0"/>`).join("")}<text y="78" text-anchor="middle" font-size="15" fill="#e8e0ff">月光の庭園</text></g>`;
 s+=`<g transform="translate(680 1150)">${[0,1,2,3].map(i=>`<rect x="${-60+i*34}" y="${-20-(i%2)*14}" width="30" height="${70+(i%2)*14}" fill="#6a5aa0" stroke="#1a1440" stroke-width="2.5"/><rect x="${-52+i*34}" y="${-8-(i%2)*14}" width="8" height="12" fill="#ffe27a"/>`).join("")}<text y="86" text-anchor="middle" font-size="15" fill="#e8e0ff">魔法市場</text></g>`;
 return s}
function mapSVG(lv){const N3=lv==="N3",N2=lv==="N2",N4=lv==="N4",ST=STAGES.filter(t=>t.lv===lv);const r=ART.R(11);let s=`<svg id="mapsvg" width="${MW}" height="${MH}" viewBox="0 0 ${MW} ${MH}" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="mg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe0f2"/><stop offset=".22" stop-color="#e8eef6"/><stop offset=".3" stop-color="#e4b878"/><stop offset=".55" stop-color="#9bcf86"/><stop offset=".8" stop-color="#84c47e"/><stop offset="1" stop-color="#f4c2d4"/></linearGradient></defs><rect width="${MW}" height="${MH}" fill="url(#mg)"/>`;
 if(N3)s+=N3DECOR();if(N2)s+=N2DECOR();
 if(N4)s+=`<path d="M0 260 L110 120 L200 220 L330 60 L450 210 L560 90 L690 230 L800 140 V330 H0Z" fill="#9db2cf"/><path d="M330 60 L300 110 L330 100 L350 120Z M560 90 L535 140 L560 130Z" fill="#fff"/>`;
 if(N4)s+=`<ellipse cx="130" cy="960" rx="120" ry="150" fill="#6fb4e0" stroke="#4a8ab8" stroke-width="4"/><path d="M60 930 q40-12 80 0 M70 990 q50-10 90 4" stroke="#fff8" stroke-width="3" fill="none"/>`;
 if(N4)s+=`<path d="M780 640 Q640 760 520 840 Q430 900 470 1010 Q510 1100 700 1130 L800 1150" stroke="#6fb4e0" stroke-width="46" fill="none" stroke-linecap="round"/><path d="M780 640 Q640 760 520 840 Q430 900 470 1010 Q510 1100 700 1130" stroke="#bfe6fa" stroke-width="12" fill="none" opacity=".7"/>`;
 const pts=ST.map(t=>[t.x,t.y]);let d=`M${pts[0][0]} ${pts[0][1]+60} L${pts[0][0]} ${pts[0][1]}`;for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],my=(a[1]+b[1])/2;d+=` C${a[0]} ${my}, ${b[0]} ${my}, ${b[0]} ${b[1]}`}
 s+=`<path d="${d}" stroke="#7a5a33" stroke-width="30" fill="none" stroke-linecap="round" opacity=".5"/><path d="${d}" id="trail" stroke="#ecd6a0" stroke-width="22" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#fff7" stroke-width="3" fill="none" stroke-dasharray="3 14" stroke-linecap="round"/>`;
 if(N4)s+=`<g transform="translate(446 840) rotate(-20)"><rect x="-40" y="-14" width="80" height="28" fill="#8a5a2b" stroke="#3a220d" stroke-width="3"/><path d="M-40 -8h80M-40 6h80" stroke="#c9a24b" stroke-width="2"/></g>`;
 if(N4)s+=`<g transform="translate(660 690)"><path d="M-50 40 Q-46 -30 0 -34 Q46 -30 50 40Z" fill="#6b6460" stroke="#2a2420" stroke-width="3"/><ellipse cx="0" cy="26" rx="22" ry="26" fill="#1a1512"/><text y="62" text-anchor="middle" font-size="15" fill="#3a2f2a">風の洞窟</text></g>`;
 if(N4)s+=`<g transform="translate(120 600)"><rect x="-50" y="0" width="100" height="14" fill="#a8a8a0" stroke="#4a4a44" stroke-width="2"/>${[-40,-14,14,40].map(x=>`<rect x="${x-6}" y="-52" width="12" height="52" fill="#b8b8ae" stroke="#4a4a44" stroke-width="2"/>`).join("")}<path d="M-56 -52 H56" stroke="#4a4a44" stroke-width="5"/><text y="40" text-anchor="middle" font-size="15" fill="#3a3a30">古代遺跡</text></g>`;
 if(N4)s+=`<g transform="translate(400 300)"><rect x="-90" y="-60" width="180" height="90" fill="#6a5a8a" stroke="#241c3a" stroke-width="3"/>${[-70,-30,30,70].map(x=>`<rect x="${x-18}" y="-120" width="36" height="120" fill="#7a68a0" stroke="#241c3a" stroke-width="3"/><path d="M${x-22} -120 L${x} -160 L${x+22} -120Z" fill="#3a2f5a" stroke="#241c3a" stroke-width="3"/>`).join("")}<rect x="-20" y="-20" width="40" height="50" rx="20" fill="#1a1230"/></g>`;
 if(N4)s+=`<g transform="translate(690 580)">${[[-40,0,"#a8503a"],[10,14,"#8a6a3a"],[52,-4,"#a8503a"]].map(h=>`<path d="M${h[0]-24} ${h[1]+22} L${h[0]} ${h[1]-26} L${h[0]+24} ${h[1]+22}Z" fill="${h[2]}" stroke="#2a180a" stroke-width="3"/><path d="M${h[0]} ${h[1]-26} V${h[1]+22}" stroke="#2a180a" stroke-width="2"/>`).join("")}<path d="M-8 48 l8-22 8 22Z" fill="#ff9a2a" stroke="#6a2a0a" stroke-width="2"><animate attributeName="opacity" values="1;.7;1" dur=".6s" repeatCount="indefinite"/></path><path d="M-40 -34 V-60 M-40 -60 l24 6 -24 8Z" stroke="#2a180a" stroke-width="3" fill="#6aa84a"/><text y="80" text-anchor="middle" font-size="15" fill="#3a2a10">ゴブリン野営地</text></g>`;
 if(N4)s+=`<g transform="translate(90 1215)">${[[-34,0],[24,12]].map(h=>`<rect x="${h[0]-6}" y="${h[1]}" width="12" height="22" fill="#f4ecd8" stroke="#2a180a" stroke-width="2.4"/><path d="M${h[0]-30} ${h[1]+2} Q${h[0]} ${h[1]-44} ${h[0]+30} ${h[1]+2}Z" fill="#d85a4a" stroke="#2a180a" stroke-width="2.4"/><circle cx="${h[0]-10}" cy="${h[1]-8}" r="4" fill="#fff"/><circle cx="${h[0]+10}" cy="${h[1]-14}" r="3" fill="#fff"/>`).join("")}</g>`;
 if(N4)for(let i=0;i<70;i++){const x=r()*MW,y=380+r()*1080;if(pts.some(p=>Math.hypot(p[0]-x,p[1]-y)<75)||Math.hypot(x-130,y-960)<150||(x>640&&y>620&&y<760)||(x<200&&y>540&&y<650))continue;const th=y>1200?["#e98fb0","#f4b6cc"]:y>1000?["#4f9a58","#3f8048"]:y>850?["#3f9a52","#5fb56a"]:y>520?["#d9822b","#b85c1c"]:["#dfe9f5","#b6c8e0"];s+=ART.tree(x,y,.7+r()*.7,th[0],th[1])}
 if(N3)s+=`<text x="400" y="1470" text-anchor="middle" font-size="30" fill="#1f5a7a" font-weight="700" opacity=".8">風の港町 ― 潮風</text>`;else if(N4)s+=`<text x="400" y="1470" text-anchor="middle" font-size="30" fill="#7a3a52" font-weight="700" opacity=".8">四季の森 ― 春</text><text x="400" y="1010" text-anchor="middle" font-size="26" fill="#1f5a2a" opacity=".5">夏</text><text x="620" y="520" text-anchor="middle" font-size="26" fill="#8a3a0a" opacity=".6">秋</text><text x="620" y="360" text-anchor="middle" font-size="26" fill="#3a4a6a" opacity=".7">冬</text>`;
 if(N4)s+=`<g transform="translate(400 150)"><path d="M-110 20 Q0 -20 110 20 V60 H-110Z" fill="#14202f" opacity=".85"/><text y="38" text-anchor="middle" font-size="20" fill="#ffd878" font-weight="700">次の地域：風の港町（N3）</text><text y="58" text-anchor="middle" font-size="13" fill="#cfd8e3">準備中（Boss 撃破で道が開きます）</text></g>`;
 if(N2)s+=`<text x="400" y="1470" text-anchor="middle" font-size="30" fill="#d8ccff" font-weight="700" opacity=".85">月影の都 ― 月夜</text><g transform="translate(400 20)"><path d="M-120 20 Q0 -20 120 20 V60 H-120Z" fill="#14202f" opacity=".85"/><text y="38" text-anchor="middle" font-size="20" fill="#ffd878" font-weight="700">次の地域：星の果て（N1）</text><text y="58" text-anchor="middle" font-size="13" fill="#cfd8e3">準備中（建置中）</text></g>`;
 if(N3)s+=`<g transform="translate(400 150)"><path d="M-120 20 Q0 -20 120 20 V60 H-120Z" fill="#14202f" opacity=".85"/><text y="38" text-anchor="middle" font-size="20" fill="#ffd878" font-weight="700">次の地域：月影の都（N2）</text><text y="58" text-anchor="middle" font-size="13" fill="#cfd8e3">準備中（建置中）</text></g>`;
 ST.forEach(t=>{const un=unlocked(t.id),cl=(S.cleared[t.id]||0)>0,star=S.stars[t.id]||0,cur=nextStage()?.id===t.id;
  s+=`<g class="node" data-stage="${t.id}" transform="translate(${t.x} ${t.y})">${cur?`<circle r="44" fill="#ffd87855"><animate attributeName="r" values="38;50;38" dur="2s" repeatCount="indefinite"/></circle>`:""}<circle r="${t.boss?36:28}" fill="${!un?"#5a6272":cl?"#4a9a5a":t.boss?"#8a3a7a":"#d49a2c"}" stroke="#2b1c05" stroke-width="4"/><text y="${t.boss?10:8}" text-anchor="middle" font-size="${t.boss?28:22}" fill="#fff" font-weight="800">${un?(t.boss?(t.lv==="N3"?"船":"魔"):loc(t.id)):"🔒"}</text><text y="${t.boss?58:48}" text-anchor="middle" font-size="15" fill="#1c1c1c" stroke="#fff" stroke-width="3" paint-order="stroke" font-weight="700">${t.n}</text><text y="${t.boss?-42:-34}" text-anchor="middle" font-size="16" fill="#ffc83a" stroke="#4a3200" stroke-width="3" paint-order="stroke">${"★".repeat(star)}${"☆".repeat(3-star)}</text>${t.npc&&un?`<text x="34" y="-18" font-size="22">❗</text>`:""}${t.chest&&cl&&!S.chests[t.id]?`<text x="-46" y="-12" font-size="26" data-chest="${t.id}">🎁</text>`:""}</g>`});
 const ns_=nextStage(),c=ns_&&ns_.lv===lv?ns_:ST[ST.length-1];G.mk=c;s+=`<g id="mk" transform="translate(${c.x} ${c.y-22})" style="pointer-events:none">${ART.char(S.look,eqObj(),{state:"idle"}).replace("<svg ","<svg x=\"-24\" y=\"-58\" width=\"48\" height=\"60\" ")}</g>`;
 return s+`</svg>`}
VIEWS.adv=()=>{const m={tx:0,ty:0,z:1};G.map=m;return{html:shell(`<div class="map-wrap" id="mw"><div class="pills" style="position:absolute;z-index:6;top:6px;left:8px;display:flex;gap:6px">${REGS.map(l=>`<button class="pill" data-a="region" data-v="${l}" style="border:2px solid ${RGN()===l?"#ffd878":"transparent"};color:inherit;${!regionOpen(l)?"opacity:.55":""}">${REG[l].n}${!regionOpen(l)?" 🔒":""}</button>`).join("")}</div>${mapSVG(RGN())}<div class="mapbtns"><button data-a="zin">＋</button><button data-a="zout">－</button><button data-a="zhome">◎</button></div></div>`),after:initMap}};
function applyMap(){const m=G.map,w=$("#mw"),sv=$("#mapsvg");if(!w||!sv)return;const W=w.clientWidth,H=w.clientHeight;m.z=Math.max(Math.max(W/MW,.4),Math.min(2.2,m.z));m.tx=Math.min(0,Math.max(W-MW*m.z,m.tx));m.ty=Math.min(0,Math.max(H-MH*m.z,m.ty));sv.style.transform=`translate(${m.tx}px,${m.ty}px) scale(${m.z})`}
function centerMap(){const w=$("#mw");if(!w)return;const m=G.map,c0=nextStage(),ST=STAGES.filter(t=>t.lv===RGN()),c=c0&&c0.lv===RGN()?c0:ST[ST.length-1];m.z=Math.max(1.1,w.clientWidth/MW*1.6);m.tx=w.clientWidth/2-c.x*m.z;m.ty=w.clientHeight/2-c.y*m.z;applyMap()}
function animWalk(from,to){const mk=$("#mk"),tr=$("#trail");if(!mk||!tr)return;const sv=mk.querySelector("svg"),Ln=tr.getTotalLength(),N=500,pts=[];for(let i=0;i<=N;i++){const p=tr.getPointAtLength(Ln*i/N);pts.push([p.x,p.y])}
 const at=id=>{const t=STAGES.find(s=>s.id===id);let b=0,bd=1e9;pts.forEach((p,i)=>{const d=Math.hypot(p[0]-t.x,p[1]-t.y);if(d<bd){bd=d;b=i}});return Ln*b/N};
 const a=at(from),z=at(to),set=l=>{const p=tr.getPointAtLength(l);mk.setAttribute("transform",`translate(${p.x} ${p.y-22})`)};set(a);if(S.set.reduce||a===z){set(z);return}
 sv.setAttribute("class","mt walk");const t0=performance.now(),D=1700;const f=n=>{const k=Math.min(1,(n-t0)/D),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;set(a+(z-a)*e);if(k<1&&G.view==="adv")requestAnimationFrame(f);else sv.setAttribute("class","mt idle")};requestAnimationFrame(f)}
function initMap(){const w=$("#mw"),m=G.map;centerMap();if(G.walk){const wk=G.walk,nx=nextStage();G.walk=null;if(nx&&nx.lv===lvOf(wk.from)&&nx.id!==wk.from)later(()=>animWalk(wk.from,nx.id),350)}const P=new Map();let moved=0,last=null,pd=0;
 w.addEventListener("pointerdown",e=>{P.set(e.pointerId,[e.clientX,e.clientY]);moved=0;last=[e.clientX,e.clientY];if(P.size===2){const a=[...P.values()];pd=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1])}});
 w.addEventListener("pointermove",e=>{if(!P.has(e.pointerId))return;const o=P.get(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size===2){const a=[...P.values()],d=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);if(pd){const f=d/pd,r=w.getBoundingClientRect(),cx=(a[0][0]+a[1][0])/2-r.left,cy=(a[0][1]+a[1][1])/2-r.top,nz=Math.max(.4,Math.min(2.2,m.z*f));m.tx=cx-(cx-m.tx)*nz/m.z;m.ty=cy-(cy-m.ty)*nz/m.z;m.z=nz;applyMap()}pd=d;moved+=10;return}
  const dx=e.clientX-o[0],dy=e.clientY-o[1];moved+=Math.abs(dx)+Math.abs(dy);if(moved>8){m.tx+=dx;m.ty+=dy;applyMap()}});
 const up=e=>{P.delete(e.pointerId);if(P.size<2)pd=0};w.addEventListener("pointerup",up);w.addEventListener("pointercancel",up);
 w.addEventListener("wheel",e=>{e.preventDefault();const r=w.getBoundingClientRect(),cx=e.clientX-r.left,cy=e.clientY-r.top,nz=Math.max(.4,Math.min(2.2,m.z*(e.deltaY<0?1.12:.89)));m.tx=cx-(cx-m.tx)*nz/m.z;m.ty=cy-(cy-m.ty)*nz/m.z;m.z=nz;applyMap()},{passive:false});
 w.addEventListener("click",e=>{if(moved>8)return;const ch=e.target.closest("[data-chest]");if(ch){openChest(+ch.dataset.chest);return}const n=e.target.closest("[data-stage]");if(n){sfx("click");stageSheet(+n.dataset.stage)}})}
/* --- 關卡面板 --- */
function stageSheet(id){const t=STAGES.find(s=>s.id===id),un=unlocked(id),sl=stageSlices(id);
 const html=`<div class="modal" data-a="closesheet"><div class="sheet"><h3>第 ${loc(t.id)} 關　${t.n}${t.boss?" ⚔BOSS":""}</h3><p class="mute">${t.lore}</p>
 ${un?`<div class="small">敵人：${[...new Set(t.w)].map(k=>ENEMIES[k].n).join("、")}（${t.w.length} 波）　題型：${[...new Set(t.q)].map(q=>({mean:"單字意思",read:"漢字讀音",fill:"文法填空",conn:"文法接續",gmean:"文法意思"}[q])).join("、")}</div><div class="small" style="margin:4px 0">星星：${"★".repeat(S.stars[id]||0)}${"☆".repeat(3-(S.stars[id]||0))}　通關：${S.cleared[id]||0} 次</div>
 <div class="row" style="margin-top:10px"><button class="btn sec sm" data-a="learn" data-v="${id}">📖 先學教材</button>${t.npc?`<button class="btn sec sm" data-a="npc" data-v="${id}">❗${t.npc}</button>`:""}<button class="btn" data-a="fight" data-v="${id}">⚔ 挑戰</button></div>`:`<p>🔒 先通過第 ${loc(prevId(id))} 關才能進入。</p>`}
 <div class="c" style="margin-top:10px"><button class="btn sec sm" data-a="closesheet">關閉</button></div></div></div>`;$("#game").insertAdjacentHTML("beforeend",html)}
function learnSheet(id){const sl=stageSlices(id);document.querySelector(".modal")?.remove();
 const html=`<div class="modal" data-a="closesheet"><div class="sheet"><h3>📖 第 ${loc(id)} 關・教材</h3><p class="mute small">挑戰前先看一遍，戰鬥中的題目會從這裡出。</p><h3>單字</h3>${sl.vk.concat(sl.vm.filter(x=>!sl.vk.includes(x))).slice(0,16).map(x=>`<div class="small" style="padding:3px 0;border-bottom:1px solid #3a4a63"><b>${esc(x.word)}</b>（${esc(x.kana)}）${esc(x.meaning!==x.word?x.meaning:"")}</div>`).join("")}<h3>文法</h3>${sl.g.map(g=>`<div class="fb"><b>${esc(g.name)}</b>　${esc(g.meaning)}<br><span class="mute">接續：${esc(g.connect)}</span>${g.examples?.[0]?`<br>${rb(g.examples[0].ruby||g.examples[0].ja)}<br><span class="mute">${esc(g.examples[0].zh)}</span>`:""}</div>`).join("")}<div class="c"><button class="btn sec sm" data-a="closesheet">關閉</button></div></div></div>`;$("#game").insertAdjacentHTML("beforeend",html)}
function npcSheet(id){const t=STAGES.find(s=>s.id===id);document.querySelector(".modal")?.remove();if(S.npc[id]){toast("已完成這位的依頼");return}
 const D=G.data,ex=LD(lvOf(id)).G.flatMap(g=>(g.examples||[]).map(e=>({...e,g})));const x=rnd(ex.filter(e=>e.zh&&e.ruby)),o=shuf([x.zh,...shuf(ex.filter(e=>e.zh!==x.zh)).slice(0,3).map(e=>e.zh)]);G.npcq={id,x,o,a:o.indexOf(x.zh)};
 const html=`<div class="modal"><div class="sheet"><h3>❗${t.npc}の依頼</h3><p class="mute small">${t.npc==="村人のミホ"?"「この手紙を訳してくれませんか？」":"「この看板、何と書いてありますか？」"}</p><div class="qtext">${rb(x.ruby)}</div>${o.map((s,i)=>`<button class="opt" data-a="npcans" data-v="${i}">${esc(s)}</button>`).join("")}<div class="c"><button class="btn sec sm" data-a="closesheet">あとで</button></div></div></div>`;$("#game").insertAdjacentHTML("beforeend",html)}
function openChest(id){if(S.chests[id])return;const bonus={203:{shard:3,gold:300},206:{shard:3,stone:2,book:1,gold:350},208:{shard:4,book:1,stone:2,gold:450},2:{shard:1,gold:60},5:{shard:2,gold:80,stone:1},8:{shard:2,book:1,gold:120},103:{shard:2,gold:150},106:{shard:2,stone:2,gold:200},108:{shard:3,book:1,gold:250}}[id]||{gold:50};S.chests[id]=true;for(const k in bonus)addMat(k,bonus[k]);save();sfx("open");
 const html=`<div class="modal" data-a="closesheet"><div class="sheet c"><h3>隱藏寶箱！</h3><div id="chx">${ART.chest(false)}</div><div id="chl" style="min-height:40px"></div><button class="btn sec sm" data-a="closesheet">閉じる</button></div></div>`;$("#game").insertAdjacentHTML("beforeend",html);
 later(()=>{const c=$("#chx");if(c)c.innerHTML=ART.chest(true);const l=$("#chl");if(l)l.innerHTML=Object.entries(bonus).map(([k,n])=>`<span class="mat pop">${ART.mat(k)} ${MATS[k].n} ×${n}</span>`).join("");sfx("good");if(G.view==="adv")render0()},500)}
const render0=()=>{};
/* --- 角色 --- */
VIEWS.char=()=>{const st=stats(),e=eqObj(),A=S.st.answered?Math.round(100*S.st.correct/S.st.answered):0;
 const slots=Object.entries(SLOTS).map(([k,n])=>`<button class="slot ${G.p.slot===k?"on":""}" data-a="slot" data-v="${k}" style="text-align:left;color:inherit;font-family:inherit"><span class="mute small">${n}</span><br><b>${e[k]?esc(e[k].n):"（未裝備）"}</b>${e[k]&&upg(S.gear.eq[k])?` <span class="tag">+${upg(S.gear.eq[k])}</span>`:""}</button>`).join("");
 const pick=G.p.slot?`<div class="card"><b>${SLOTS[G.p.slot]}</b>${Object.entries(S.gear.owned).filter(([id])=>GEAR[id].slot===G.p.slot).map(([id])=>`<div class="row" style="margin:6px 0"><span style="flex:1">${esc(GEAR[id].n)} ${upg(id)?`<span class="tag">+${upg(id)}</span>`:""}<span class="mute small"> ${gearDesc(id)}</span></span><button class="btn sm ${S.gear.eq[G.p.slot]===id?"sec":""}" data-a="equip" data-v="${id}">${S.gear.eq[G.p.slot]===id?"卸下":"裝備"}</button></div>`).join("")||'<p class="mute small">尚未擁有。到鍛造工坊製作。</p>'}</div>`:"";
 return{html:shell(`<div style="background:linear-gradient(#34496a,#1d2a3a);padding:10px 0"><div style="width:40%;margin:0 auto">${heroSVG({state:G.p.pose||"idle"})}</div><div class="c"><b style="font-size:18px">${esc(S.name)}</b> <span class="tag">${esc(S.title)}</span><div class="row" style="justify-content:center;margin-top:6px">${[["idle","待機"],["walk","奔跑"],["atk","攻擊"],["cast","魔法"],["hurt","受傷"],["win","勝利"],["sleep","睡覺"]].map(a=>`<button class="pill" data-a="pose" data-v="${a[0]}" style="border:${(G.p.pose||"idle")===a[0]?"2px solid #ffd878":"2px solid transparent"};color:inherit">${a[1]}</button>`).join("")}</div></div></div>
 <div class="card"><div class="small">Lv.${S.lv}　經驗 ${S.xp}/${need(S.lv)}</div><div class="bar xp"><i style="width:${100*S.xp/need(S.lv)}%"></i></div><div class="grid" style="margin-top:8px"><div class="slot">HP　<b>${st.hp}</b></div><div class="slot">攻擊力　<b>${st.atk}</b></div><div class="slot">防禦力　<b>${st.def}</b></div><div class="slot">稱號<br><select data-a="title" style="background:#0f1722;color:#f4ecd8;border:1px solid #4a6288;border-radius:6px;font-size:13px">${S.titles.map(t=>`<option ${t===S.title?"selected":""}>${esc(t)}</option>`).join("")}</select></div></div></div>
 <div class="card"><b>裝備</b><div class="grid" style="margin-top:6px">${slots}</div></div>${pick}
 <div class="card"><b>技能</b>${Object.entries(SKILLS).map(([k,s])=>`<div class="row" style="margin:6px 0"><span style="flex:1"><b>${s.n}</b> Lv.${S.skillLv[k]}${S.lv<s.lv?` <span class="tag">Lv.${s.lv} 解鎖</span>`:""}<br><span class="mute small">能量 ${s.cost}｜${s.d}</span></span><button class="btn sm sec" data-a="skup" data-v="${k}">強化 ◇${S.skillLv[k]}</button></div>`).join("")}<p class="mute small">強化消耗「文法の石」（等級數量）。</p></div>
 <div class="card"><b>寵物夥伴</b><p class="mute small">選一隻跟著饅頭（再點一次取消）。</p>${Object.entries(PETS).map(([k,P])=>`<div class="row" style="margin:6px 0"><div style="width:44px">${S.pets.owned[k]?ART.pet(P.art,P.col):'<div style="font-size:30px;text-align:center;opacity:.5">？</div>'}</div><span style="flex:1"><b>${S.pets.owned[k]?P.n:"？？？"}</b><br><span class="mute small">${S.pets.owned[k]?P.eff:"解鎖：" +P.unlock}</span></span>${S.pets.owned[k]?`<button class="btn sm ${S.pets.active===k?"":"sec"}" data-a="pet" data-v="${k}">${S.pets.active===k?"同行中":"同行"}</button>`:""}</div>`).join("")}</div>
 <div class="card"><b>學習紀錄</b><p class="small">累計答題 ${S.st.answered}｜答對 ${S.st.correct}（${A}%）｜最大連擊 ${S.st.maxCombo}｜戰鬥 ${S.st.battles}（勝 ${S.st.wins}）｜錯題本 ${S.wrong.length} 題</p></div>
 <div class="card"><b>設定與存檔</b><div class="row" style="margin:8px 0"><button class="btn sm sec" data-a="set" data-v="mute">${S.set.mute?"🔇 靜音中":"🔊 音效開"}</button><button class="btn sm sec" data-a="set" data-v="bgm">BGM ${S.set.bgm?"開":"關"}</button><button class="btn sm sec" data-a="set" data-v="reduce">減少動畫 ${S.set.reduce?"開":"關"}</button><button class="btn sm sec" data-a="set" data-v="timer">答題計時 ${S.set.timer?"開":"關"}</button></div>
 <div class="row"><button class="btn sm" data-a="exp">匯出存檔</button><button class="btn sm sec" data-a="imp">匯入存檔</button><button class="btn sm sec" data-a="reset">重新開始</button></div><textarea id="sv" rows="3" placeholder="匯出的存檔文字會顯示在這裡；匯入時請貼上存檔文字" style="margin-top:8px;font-size:12px">${esc(G.p.sv||"")}</textarea><p class="mute small">${G.p.msg||"存檔版本 v"+VER+"（自動儲存在這個瀏覽器；換裝置請匯出再匯入）"}</p></div>`)}};
function gearDesc(id){const g=GEAR[id],m=1+.25*upg(id);return[g.atk?"攻+"+Math.round(g.atk*m):"",g.def?"防+"+Math.round(g.def*m):"",g.hp?"HP+"+Math.round(g.hp*m):""].filter(Boolean).join(" ")}
/* --- 背包 --- */
VIEWS.bag=()=>({html:shell(`<div class="card"><b>素材</b>${Object.keys(MATS).map(k=>`<div class="row" style="padding:7px 0;border-bottom:1px solid #3a4a63"><span class="mat" style="min-width:92px">${ART.mat(k)} <span class="rar-${MATS[k].rar}">${MATS[k].n}</span></span><b>×${S.mats[k]||0}</b><span class="mute small" style="flex:1;min-width:150px">${MATS[k].rar}｜用途：${MATS[k].use}<br>取得：${MATS[k].src}</span></div>`).join("")}</div>
 <div class="card"><b>道具</b><p>🧪 回復藥 ×${S.items.potion||0}<span class="mute small">　戰鬥中使用，恢復 40% HP</span></p></div>
 <div class="card"><b>持有裝備</b>${Object.keys(S.gear.owned).map(id=>`<div class="small" style="padding:4px 0">${esc(GEAR[id].n)} ${upg(id)?`<span class="tag">+${upg(id)}</span>`:""}<span class="mute">（${SLOTS[GEAR[id].slot]}）${gearDesc(id)}${Object.values(S.gear.eq).includes(id)?"　✔裝備中":""}</span></div>`).join("")}<button class="btn sm" data-a="nav" data-v="forge" style="margin-top:6px">前往鍛造工坊</button></div>`)});
/* --- 任務 --- */
VIEWS.quest=()=>({html:shell(`<h3 style="padding:0 12px">冒險者公會</h3><p class="mute small" style="padding:0 12px">完成條件後可以領取獎勵（每個任務只能領一次）。</p>${QUESTS.map(q=>{const ok=q.chk(S),cl=S.quest[q.id];return`<div class="card"><div class="row"><b style="flex:1">${q.n}</b>${cl?'<span class="tag">已領取</span>':ok?'<button class="btn sm" data-a="qclaim" data-v="'+q.id+'">領取</button>':'<span class="tag">進行中</span>'}</div><p class="small mute" style="margin:4px 0">${q.d}</p><div class="small">獎勵：${Object.entries(q.r).map(([k,n])=>(k==="potion"?"回復藥":MATS[k].n)+"×"+n).join("、")}${q.title?"、稱號「"+q.title+"」":""}</div></div>`}).join("")}`)});
/* --- 鍛造 --- */
VIEWS.forge=()=>{const has=(r)=>Object.entries(r).every(([k,n])=>(S.mats[k]||0)>=n),need_=r=>Object.entries(r).map(([k,n])=>`${MATS[k].n}${(S.mats[k]||0)>=n?"":"✕"}×${n}`).join(" ");
 return{html:shell(`<h3 style="padding:0 12px">⚒ 鍛造工坊</h3><div class="card"><b>製作裝備</b>${Object.entries(GEAR).filter(([id,g])=>g.rec).map(([id,g])=>`<div class="row" style="padding:7px 0;border-bottom:1px solid #3a4a63"><span style="flex:1"><b>${esc(g.n)}</b> <span class="mute small">（${SLOTS[g.slot]}）${gearDesc(id)}</span><br><span class="small mute">${need_(g.rec)}</span></span>${S.gear.owned[id]!==undefined?'<span class="tag">已製作</span>':`<button class="btn sm" ${has(g.rec)?"":"disabled"} data-a="craft" data-v="${id}">製作</button>`}</div>`).join("")}</div>
 <div class="card"><b>製作道具</b><div class="row" style="margin-top:6px"><span style="flex:1">🧪 回復藥<br><span class="small mute">記憶の葉×3</span></span><button class="btn sm" ${(S.mats.leaf||0)>=3?"":"disabled"} data-a="craftp">製作</button></div></div>
 <div class="card"><b>強化裝備（最高 +5）</b>${Object.keys(S.gear.owned).map(id=>{const u=upg(id),sh=u+1,gd=40*(u+1);return`<div class="row" style="padding:7px 0;border-bottom:1px solid #3a4a63"><span style="flex:1"><b>${esc(GEAR[id].n)}</b> +${u} <span class="mute small">${gearDesc(id)}</span><br><span class="small mute">${u>=5?"已達上限":`星の欠片×${sh}、金幣×${gd}（每級 +25% 能力）`}</span></span><button class="btn sm" ${u>=5||(S.mats.shard||0)<sh||S.mats.gold<gd?"disabled":""} data-a="upgrade" data-v="${id}">強化</button></div>`}).join("")}</div>`)}};
/* --- 商店 --- */
VIEWS.shop=()=>({html:shell(`<h3 style="padding:0 12px">🛒 道具商店</h3><div class="card">${[["potion","🧪 回復藥",50],["cloth","魔法の布",60],["leaf","記憶の葉",40],["ore","銀の鉱石",90]].map(([k,n,p])=>`<div class="row" style="padding:7px 0;border-bottom:1px solid #3a4a63"><span style="flex:1">${n}　<span class="mute small">持有 ${k==="potion"?S.items.potion||0:S.mats[k]||0}</span></span><button class="btn sm" ${S.mats.gold<p?"disabled":""} data-a="buy" data-v="${k}|${p}">●${p}</button></div>`).join("")}<div class="row" style="padding:7px 0"><span style="flex:1">${ART.mat("crystal")} 言葉の結晶×5 → 文法の石×1</span><button class="btn sm" ${(S.mats.crystal||0)<5?"disabled":""} data-a="xchg">交換</button></div></div><div class="card"><b>冒險者小屋</b><p class="small mute">言葉の結晶 ×${S.mats.crystal||0}：1 個換 25 經驗值</p><button class="btn sm" ${(S.mats.crystal||0)<1?"disabled":""} data-a="crys">全部換成經驗值</button></div>`)});
/* --- 訓練場 --- */
VIEWS.train=()=>({html:shell(`<h3 style="padding:0 12px">🥋 訓練場</h3><div class="row" style="padding:0 12px">${REGS.map(l=>`<button class="btn sm ${(G.trainLv||"N4")===l?"":"sec"}" data-a="tlv" data-v="${l}" ${!regionOpen(l)?"disabled":""}>${l} 題庫</button>`).join("")}</div><p class="mute small" style="padding:0 12px">不會損失 HP、也不會掉落素材（練習用，答對給少量經驗值）。</p><div class="card"><div class="grid">${[["mean","單字意思"],["read","漢字讀音"],["fill","文法填空"],["conn","文法接續"],["gmean","文法意思"]].map(([k,n])=>`<button class="btn sec" data-a="trainq" data-v="${k}">${n}</button>`).join("")}<button class="btn" data-a="trainq" data-v="all">綜合練習</button></div></div><div class="card"><b>錯題複習</b><p class="small">錯題本：${S.wrong.length} 題（答對後移出）</p><button class="btn" ${S.wrong.length?"":"disabled"} data-a="review">開始複習</button></div>`)});
/* ---------- 戰鬥 ---------- */
let B=null;
function startBattle(mode,id,type){const st=STAGES.find(s=>s.id===id)||STAGES[0];
 const waves=mode==="stage"?st.w.map(k=>k):(mode==="review"?["slime"]:["slime","slime"]);
 const sc=mode==="stage"?REG[st.lv].base+.12*(loc(st.id)-1):.7,P=stats();
 B={mode,st,type,lv:G.trainLv||"N4",bid:"b"+Date.now()+Math.random().toString(36).slice(2,6),waves,wi:0,sc,hpMax:P.hp,hp:P.hp,en:0,used:new Set(),stat:{ok:0,n:0,combo:0,max:0,kills:[],dmg:0},q:null,locked:false,fx:{},done:false,ans:null,tm:null,rev:[]};
 S.mats.__nothing=undefined;delete S.mats.__nothing;
 if(mode==="review")B.rev=S.wrong.slice(0,10);
 nextWave();}
function nextWave(){const st0=B.st;const k=B.waves[B.wi],e=ENEMIES[k],boss=B.st.boss&&B.mode==="stage";
 B.e={k,n:e.n,max:Math.round(e.hp*B.sc*(boss?.75:1)),atk:Math.round(e.atk*B.sc),cd:3};B.e.hp=B.e.max;B.fx={};
 if(boss&&B.wi>0)B.e.n=[""," （第二形態）"," （最終形態）"].map((x,i)=>i?REG[st0.lv].short+x.trim():"")[B.wi];
 G.view="battle";G.p={};nextQ()}
function nextQ(){let q;
 if(B.mode==="review"){const src=B.rev;q=src[B.stat.n%src.length];if(!q){endBattle(true);return}q={...q,opts:shuf(q.opts.map((o,i)=>[o,i===q.a])).map(x=>x[0])};q.a=q.opts.indexOf(B.rev[B.stat.n%B.rev.length].opts[B.rev[B.stat.n%B.rev.length].a])}
 else if(B.mode==="train"){const s=({N4:0,N3:100,N2:200}[B.lv]||0)+1+Math.floor(Math.random()*10);q=mkQ(B.type==="all"?rnd(["mean","read","fill","conn","gmean"]):B.type,s)}
 else if(S.wrong.length&&Math.random()<.25&&loc(B.st.id)>1){const w=rnd(S.wrong);q={...w,rev:true,opts:[...w.opts]};const ans=w.opts[w.a];q.opts=shuf(q.opts);q.a=q.opts.indexOf(ans)}
 else q=stageQ(B.st,B.used);
 B.q=q;B.hint=null;B.locked=false;B.ans=null;B.gone=new Set();B.t0=Date.now();renderBattle();startTimer()}
function startTimer(){clearInterval(B.tm);if(!S.set.timer||B.mode==="review"&&false)return;const T=15000;B.tm=setInterval(()=>{if(!B||B.locked||G.view!=="battle")return;const r=Math.min(1,1-(Date.now()-B.t0)/T),b=$("#tmb");if(b)b.style.width=Math.max(0,r*100)+"%";if(r<=0){clearInterval(B.tm);answer(-1)}},100)}
function dmgNum(sel,txt,cls=""){const a=$(sel);if(!a)return;const d=document.createElement("div");d.className="dmg "+cls;d.textContent=txt;d.style.left=(30+Math.random()*40)+"%";d.style.top="20%";a.appendChild(d);setTimeout(()=>d.remove(),900)}
function renderBattle(){const g=$("#game");g.className=S.set.reduce?"reduce":"";const q=B.q,e=B.e,P=stats(),boss=B.st.boss&&B.mode==="stage";
 const sk=Object.entries(SKILLS).map(([k,s])=>{const lock=S.lv<s.lv;return`<button data-a="skill" data-v="${k}" ${lock||B.energy<0||B.en<s.cost||B.locked?"disabled":""} class="${!lock&&B.en>=s.cost&&!B.locked?"ready":""}">${s.n}<br><span class="small">${lock?"Lv."+s.lv+"解鎖":"⚡"+s.cost}</span></button>`}).join("")+`<button data-a="potion" ${(S.items.potion||0)<1||B.locked?"disabled":""}>🧪回復藥<br><span class="small">×${S.items.potion||0}</span></button>`;
 const opts=q.opts.map((o,i)=>{let c="opt";if(B.ans!==null){if(i===q.a)c+=" good";else if(i===B.ans)c+=" bad"}else if(B.gone.has(i))c+=" gone";return`<button class="${c}" data-a="ans" data-v="${i}" ${B.locked||B.gone.has(i)?"disabled":""}>${esc(o)}</button>`}).join("");
 const lbl=B.mode==="stage"?`第 ${loc(B.st.id)} 關 ${B.st.n}`:B.mode==="review"?"錯題複習":"訓練場";
 g.innerHTML=`<div class="battle"><div class="bbg">${ART.battleBG(B.st.th)}</div>
 <div class="btop"><div class="row" style="justify-content:space-between"><b>${lbl}${boss?" ⚔BOSS":""}</b><span>第 ${B.wi+1}/${B.waves.length} 波｜答題 ${B.stat.n}｜連擊 <b style="color:#ffd878">${B.stat.combo}</b>${B.stat.combo>=3?" 🔥×1.5":""}</span><button class="pill" data-a="flee" style="border:0;color:inherit">退出</button></div>
 <div class="row small" style="margin-top:4px"><span style="min-width:110px">${e.n}</span><div class="bar ehp" style="flex:1"><i style="width:${100*e.hp/e.max}%"></i></div><span>${Math.max(0,e.hp)}/${e.max}</span><span class="pill" title="攻擊倒數">💥${e.cd}</span></div></div>
 <div class="arena" id="arena"><div class="enemy ek-${ENEMIES[e.k].art||e.k} ${B.fx.eh?"shake":""} ${B.fx.elunge?"elunge":""}">${ART.enemy(ENEMIES[e.k].art||e.k,ENEMIES[e.k].col)}</div><div class="hero ${B.fx.lunge?"lunge":""} ${B.fx.hh?"shake":""}">${petHTML()}${heroSVG({state:B.fx.cast?"cast":B.fx.lunge?"atk":B.fx.hh?"hurt":(B.hp<B.hpMax*.25?"hurt":"idle")})}</div></div>
 <div class="qbox"><div class="row small" style="justify-content:space-between"><span class="qtype tag">${q.t}${q.rev?"（錯題再現）":""}</span>${S.set.timer?'<div class="bar" style="flex:1;height:7px;margin-left:8px"><i id="tmb" style="width:100%;background:#ffd878"></i></div>':""}</div><div class="qtext">${q.ruby?rb(q.q):esc(q.q)}</div>${B.hint&&B.ans===null?`<div class="fb">💡 ${esc(B.hint)}</div>`:""}${opts}${B.ans!==null?`<div class="fb">${B.ans===q.a?"✔ 正解！":"✘ 答案是「"+esc(q.opts[q.a])+"」"}<br>${esc(q.why)}</div><button class="btn sm" data-a="next" style="margin-top:6px">次へ ▶</button>`:""}</div>
 <div class="top" style="position:relative;z-index:2;background:#0f1722f0"><span class="small">${B.shield?"🛡":""}HP</span><div style="flex:1"><div class="bar hp"><i style="width:${100*B.hp/B.hpMax}%"></i></div></div><span class="small">${Math.max(0,B.hp)}/${B.hpMax}</span><span class="small">⚡</span><div style="width:70px"><div class="bar en"><i style="width:${10*B.en}%"></i></div></div><span class="small">${B.en}</span></div>
 <div class="skills sk${Object.keys(SKILLS).length}">${sk}</div></div>`;
 B.fx={}}
function hitEnemy(d,crit){B.e.hp-=d;B.stat.dmg+=d;B.fx={lunge:1,eh:1};sfx("hit");setTimeout(()=>{if(G.view==="battle")dmgNum("#arena",(crit?"🔥":"")+d)},30)}
function answer(i){if(!B||B.locked)return;clearInterval(B.tm);B.locked=true;const q=B.q,ok=i===q.a,P=stats();B.ans=i;B.stat.n++;S.st.answered++;
 const key=q.t+q.ref+q.q;let note="";
 if(ok){B.stat.ok++;S.st.correct++;B.stat.combo++;B.stat.max=Math.max(B.stat.max,B.stat.combo);S.st.maxCombo=Math.max(S.st.maxCombo,B.stat.combo);B.en=Math.min(10,B.en+(B.stat.combo>=3?2:1));
  const cb=B.stat.combo>=3,d=Math.max(1,Math.round(P.atk*(cb?1.5:1)*(.9+Math.random()*.2)));
  const wi=S.wrong.findIndex(w=>w.t+w.ref+w.q===key);if(wi>=0){S.wrong.splice(wi,1);if(B.mode==="review")S.st.wrongCleared++}
  sfx("good");hitEnemy(d,cb);B.okc=(B.okc||0)+1;if(S.pets.active==="slime"&&B.hp>0){B.hp=Math.min(B.hpMax,B.hp+2)}if(S.pets.active==="cat"&&B.okc%4===0){B.en=Math.min(10,B.en+1);toast("🐈 小黑貓：能量 +1")}if(B.mode!=="train")B.e.cd=Math.max(1,B.e.cd-1)}
 else{B.stat.combo=0;sfx("bad");if(!S.wrong.some(w=>w.t+w.ref+w.q===key)&&B.mode!=="train"){S.wrong.push({t:q.t,ref:q.ref,q:q.q,opts:q.opts,a:q.a,why:q.why,ruby:q.ruby});if(S.wrong.length>80)S.wrong.shift()}
  if(B.mode!=="train")B.e.cd=Math.max(0,B.e.cd-2)}
 save();renderBattle();
 if(B.e.hp<=0){B.locked=true;B.pending="kill";return}
 if(B.e.cd<=0&&B.mode!=="train"){setTimeout(enemyAttack,350)}}
function enemyAttack(){if(!B||G.view!=="battle")return;const P=stats();let d=Math.max(1,B.e.atk-P.def+Math.floor(Math.random()*3));if(B.shield){const L=S.skillLv.shield||1;d=Math.max(1,Math.round(d*(1-Math.min(.8,.6+.05*(L-1)))));B.shield=false;setTimeout(()=>toast("🛡 知識の盾で軽減！"),50)}B.hp-=d;B.e.cd=3;B.fx={elunge:1,hh:1};sfx("hit");renderBattle();B.fx={};dmgNum("#arena","-"+d,"me");
 if(B.hp<=0){B.hp=0;B.pending="dead";renderBattle()}}
function nextStep(){if(B.pending==="dead"){endBattle(false);return}if(B.pending==="kill"||B.e.hp<=0){B.pending=null;B.stat.kills.push(B.e.k);B.wi++;if(B.wi>=B.waves.length){endBattle(true)}else nextWave();return}
 if(B.mode==="review"&&B.stat.n>=B.rev.length){endBattle(true);return}if(B.mode==="train"&&B.stat.n>=10){endBattle(true);return}nextQ()}
function useSkill(k){if(B.locked)return;const s=SKILLS[k],L=S.skillLv[k]||1;if(S.lv<s.lv||B.en<s.cost)return;if(k==="time"&&!S.set.timer){toast("需要先在角色頁開啟「答題計時」");return}if(k==="shield"&&B.shield){toast("盾已經展開了");return}B.en-=s.cost;sfx("skill");const P=stats();
 if(k==="sword"){const d=Math.round(P.atk*3*(1+.25*(L-1)));B.e.hp-=d;B.stat.dmg+=d;B.fx={lunge:1,eh:1};renderBattle();dmgNum("#arena","⚔"+d);if(B.e.hp<=0){B.locked=true;B.pending="kill";setTimeout(nextStep,700)}}
 else if(k==="shield"){B.fx={cast:1};B.shield=true;renderBattle();toast("🛡 下一次受到的傷害減少")}
 else if(k==="time"){B.fx={cast:1};B.t0+=8000+2000*(L-1);renderBattle();toast("⏳ 時間延長！")}
 else if(k==="grammar"){B.fx={cast:1};const q=B.q,g=G.data.g.find(x=>x.id===q.ref);B.hint=g&&q.t.startsWith("文法")?`${g.name}：接續「${g.connect}」`:`答案的第一個字是「${String(q.opts[q.a])[0]}」`;const wr=q.opts.map((_,i)=>i).filter(i=>i!==q.a&&!B.gone.has(i));if(wr.length>1)B.gone.add(rnd(wr));renderBattle()}
 else if(k==="guess"){B.fx={cast:1};const wrong=B.q.opts.map((_,i)=>i).filter(i=>i!==B.q.a&&!B.gone.has(i));const n=Math.min(wrong.length-1,1+(L>=3?1:0));shuf(wrong).slice(0,Math.max(0,n)).forEach(i=>B.gone.add(i));renderBattle();toast("✨ 排除錯誤選項")}
 else{B.fx={cast:1};const h=Math.round(B.hpMax*(.35+.08*(L-1)));B.hp=Math.min(B.hpMax,B.hp+h);renderBattle();dmgNum("#arena","+"+h,"heal")}}
function usePotion(){if(B.locked||(S.items.potion||0)<1)return;S.items.potion--;const h=Math.round(B.hpMax*.4);B.hp=Math.min(B.hpMax,B.hp+h);save();renderBattle();dmgNum("#arena","+"+h,"heal");sfx("good")}
/* ---------- 結算 ---------- */
function roll(k,rate){return Math.random()<rate}
function endBattle(win){if(B.done)return;B.done=true;clearInterval(B.tm);const st=B.st,s=B.stat,acc=s.n?Math.round(100*s.ok/s.n):0;S.st.battles++;
 const R={win,acc,max:s.max,n:s.n,ok:s.ok,drops:{},xp:0,gold:0,stars:0,ups:[],first:false,notes:[]};
 if(B.mode==="stage"&&win){S.st.wins++;const first=!S.cleared[st.id];R.first=first;R.stars=acc>=90?3:acc>=70?2:1;
  const add=(k,n)=>{if(n>0){R.drops[k]=(R.drops[k]||0)+n}};
  s.kills.forEach(k=>{const dr=ENEMIES[k].drops;for(const m in dr)if(roll(m,dr[m]))add(m,1)});
  add("crystal",1);const lc=loc(st.id),mul=REG[st.lv].mul;R.gold=Math.round((15+8*lc+(first?40:0))*mul);R.xp=Math.round((20+8*lc+s.ok*2)*mul);
  if(first&&!S.claims["clr"+st.id]){S.claims["clr"+st.id]=1;add("crystal",1)}
  const old=S.stars[st.id]||0;if(R.stars>old){S.stars[st.id]=R.stars;if(R.stars===3&&!S.claims["s3-"+st.id]){S.claims["s3-"+st.id]=1;add("shard",1);add("stone",1);R.notes.push("★3 初回獎勵")}}
  if(st.boss){const bk=st.id===10?"boss":"boss"+st.id;if(!S.claims[bk]){S.claims[bk]=1;add("book",1);add("shard",2);R.gold+=REG[st.lv].bossGold;R.notes.push("Boss 初回獎勵：古代の書");const tt=REG[st.lv].title;if(!S.titles.includes(tt)){S.titles.push(tt);R.notes.push("獲得稱號「"+tt+"」")}}}
  if(S.pets.active==="fox")R.xp=Math.round(R.xp*1.08);if(S.pets.active==="goblin")R.gold=Math.round(R.gold*1.1);S.cleared[st.id]=(S.cleared[st.id]||0)+1;
  if(!S.claims["bid:"+B.bid]){S.claims["bid:"+B.bid]=1;for(const k in R.drops)addMat(k,R.drops[k]);addMat("gold",R.gold);R.ups=gainXP(R.xp)}}
 else if(B.mode!=="stage"&&win){R.xp=s.ok*2;if(!S.claims["bid:"+B.bid]){S.claims["bid:"+B.bid]=1;R.ups=gainXP(R.xp)}}
 else if(!win){R.xp=Math.round(s.ok);R.gold=0;if(!S.claims["bid:"+B.bid]){S.claims["bid:"+B.bid]=1;R.ups=gainXP(R.xp)}}
 const ks=Object.keys(S.claims).filter(k=>k.startsWith("bid:"));if(ks.length>60)ks.slice(0,ks.length-60).forEach(k=>delete S.claims[k]);
 save();if(R.win&&R.first&&B.mode==="stage")G.walk={from:st.id};checkPets();G.res=R;go("result")}
VIEWS.result=()=>{const R=G.res,st=B.st,boss=st.boss&&B.mode==="stage";if(R.ups.length)later(()=>sfx("lv"),900);else if(R.win)sfx("win");
 const ns=nextStage(),t=R.win?(boss?REG[st.lv].win:"VICTORY"):"DEFEAT";
 return{html:shell(`<div class="c" style="padding:14px"><div style="width:120px;margin:0 auto">${heroSVG({state:R.win?"win":"sleep"})}</div><h2 style="color:${R.win?"#ffd878":"#ff9a8a"}">${t}</h2>${R.win&&B.mode==="stage"?`<div style="font-size:42px;color:#ffc83a" class="pop">${"★".repeat(R.stars)}<span style="color:#555">${"★".repeat(3-R.stars)}</span></div>`:""}
 <div class="card" style="text-align:left"><div class="grid"><div class="slot">正答率<br><b>${R.acc}%</b>（${R.ok}/${R.n}）</div><div class="slot">最大連擊<br><b>${R.max}</b></div><div class="slot">經驗值<br><b>+${R.xp}</b></div><div class="slot">金幣<br><b>+${R.gold||0}</b></div></div></div>
 ${R.win&&B.mode==="stage"?`<div id="chx" style="width:90px;margin:0 auto">${ART.chest(false)}</div><div id="drp" style="min-height:48px;margin:6px 0"></div>`:""}
 ${R.ups.length?`<div class="card pop" style="border-color:#ffd878"><b style="color:#ffd878">LEVEL UP！ Lv.${R.ups[R.ups.length-1]}</b><br><span class="small">HP・攻擊・防禦 提升</span></div>`:""}
 ${R.notes.map(n=>`<div class="tag" style="margin:2px">${n}</div>`).join("")}
 ${!R.win?`<p class="mute small">錯題已加入錯題本，複習後再挑戰會更穩。</p>`:""}
 <div class="row" style="justify-content:center;margin-top:10px">${B.mode==="stage"?`<button class="btn sm sec" data-a="fight" data-v="${st.id}">${R.win?"再挑戰":"重新挑戰"}</button>`:""}${!R.win||S.wrong.length?`<button class="btn sm sec" data-a="nav" data-v="train">錯題複習</button>`:""}<button class="btn sm" data-a="${R.win&&ns&&B.mode==="stage"?"fight":"nav"}" data-v="${R.win&&ns&&B.mode==="stage"?ns.id:"adv"}">${R.win&&ns&&B.mode==="stage"?"下一關 ▶":"回到地圖"}</button></div></div>`),
 after:()=>{if(!(R.win&&B.mode==="stage"))return;later(()=>{const c=$("#chx");if(c)c.innerHTML=ART.chest(true);sfx("open");const d=$("#drp");if(d)d.innerHTML=Object.entries(R.drops).map(([k,n])=>`<span class="mat pop ${MATS[k].rar!=="N"?"rare-"+MATS[k].rar:""}">${ART.mat(k)} ${MATS[k].n} ×${n}</span>`).join("")||'<span class="mute small">這次沒有素材掉落</span>';if(boss)later(()=>unlockN3(st.lv),1800)},700)}}};
function unlockN3(lv){const m={N4:["風の港町（N3）が解放された！","在「冒險」地圖上方切換區域即可前往。"],N3:["月影の都（N2）が解放された！","在「冒險」地圖上方切換區域即可前往。"],N2:["星の果て（N1）へ続く道が見える。","※ N1 區域還在建置中。"]}[lv];const h=`<div class="unlock" id="un"><h2 style="color:#ffd878">新しい道が開いた…</h2><p>${m[0]}</p><p class="mute small">${m[1]}</p><button class="btn sm" data-a="closeun">OK</button></div>`;$("#game").insertAdjacentHTML("beforeend",h);sfx("win")}
/* ---------- 動作 ---------- */
document.addEventListener("click",e=>{const el=e.target.closest("[data-a]");if(!el)return;const a=el.dataset.a,v=el.dataset.v;
 if(a!=="ans"&&a!=="skill")sfx("click");
 switch(a){
 case"nav":if(B&&B.tm)clearInterval(B.tm);go(v);break;
 case"mute":S.set.mute=!S.set.mute;save();if(S.set.mute)bgm(false);else bgm(true);render();break;
 case"look":{const t=G.p.tmp;t[el.dataset.k]=v;const nm=$("#nm");if(nm)t.name=nm.value;render();break}
 case"start":{const t=G.p.tmp,nm=$("#nm").value.trim()||"饅頭";S.name=nm.slice(0,8);S.look={fur:t.fur,weapon:t.weapon};const w={sword:"w_sword",staff:"w_staff",book:"w_book"}[t.weapon];S.gear.owned[w]=0;S.gear.eq.weapon=w;S.created=true;save();actx();go("town");break}
 case"region":{if(!regionOpen(v)){toast("先打倒前一個區域的 Boss");break}G.region=v;go("adv");break}
 case"cont":{const st=nextStage()||STAGES[0];G.region=st.lv;go("adv");later(()=>stageSheet(st.id),50);break}
 case"closesheet":if(e.target===el||el.classList.contains("btn")||el.tagName==="BUTTON")document.querySelectorAll(".modal").forEach(m=>m.remove());break;
 case"petok":document.querySelectorAll(".modal").forEach(m=>m.remove());if(G.petPop&&G.petPop.length)showPetPop();break;
 case"pet":{S.pets.active=S.pets.active===v?null:v;save();render();break}
 case"closeun":$("#un")?.remove();break;
 case"zin":case"zout":case"zhome":{const m=G.map,w=$("#mw");if(a==="zhome"){centerMap();break}const nz=m.z*(a==="zin"?1.25:.8),cx=w.clientWidth/2,cy=w.clientHeight/2;m.tx=cx-(cx-m.tx)*nz/m.z;m.ty=cy-(cy-m.ty)*nz/m.z;m.z=nz;applyMap();break}
 case"learn":learnSheet(+v);break;
 case"npc":npcSheet(+v);break;
 case"npcans":{const q=G.npcq,ok=+v===q.a;document.querySelectorAll('[data-a="npcans"]').forEach((b,i)=>{b.disabled=true;if(i===q.a)b.classList.add("good");else if(i===+v)b.classList.add("bad")});if(ok&&!S.npc[q.id]&&!S.claims["npc"+q.id]){S.claims["npc"+q.id]=1;S.npc[q.id]=1;addMat("gold",60);addMat(loc(q.id)===4?"leaf":"cloth",2);addMat("crystal",1);save();sfx("good");toast("依頼完了！ 金幣+60");setTimeout(()=>document.querySelectorAll(".modal").forEach(m=>m.remove()),1100)}else if(!ok){sfx("bad");toast("もう一度、考えてみよう（正解："+q.o[q.a].slice(0,14)+"）");setTimeout(()=>document.querySelectorAll(".modal").forEach(m=>m.remove()),1400)}break}
 case"fight":document.querySelectorAll(".modal").forEach(m=>m.remove());if(unlocked(+v))startBattle("stage",+v);break;
 case"ans":answer(+v);break;
 case"next":nextStep();break;
 case"skill":useSkill(v);break;
 case"potion":usePotion();break;
 case"flee":if(confirm("退出戰鬥？（這場不計入通關）")){clearInterval(B.tm);B.done=true;go(B.mode==="stage"?"adv":"train")}break;
 case"pose":G.p.pose=v;render();break;
 case"slot":G.p.slot=G.p.slot===v?null:v;render();break;
 case"equip":{const g=GEAR[v];if(S.gear.eq[g.slot]===v)delete S.gear.eq[g.slot];else S.gear.eq[g.slot]=v;save();sfx("click");render();break}
 case"skup":{const L=S.skillLv[v];if(L>=5){toast("已達上限");break}if((S.mats.stone||0)<L){toast("文法の石不足（需要 "+L+"）");break}S.mats.stone-=L;S.skillLv[v]++;save();sfx("skill");toast(SKILLS[v].n+" → Lv."+S.skillLv[v]);render();break}
 case"title":break;
 case"qclaim":{const q=QUESTS.find(x=>x.id===v);if(!q||S.quest[v]||!q.chk(S)||S.claims["q"+v])break;S.claims["q"+v]=1;S.quest[v]=1;for(const k in q.r)addMat(k,q.r[k]);if(q.title&&!S.titles.includes(q.title))S.titles.push(q.title);save();sfx("open");toast("獎勵已領取");render();break}
 case"craft":{const g=GEAR[v];if(S.gear.owned[v]!==undefined||!Object.entries(g.rec).every(([k,n])=>(S.mats[k]||0)>=n))break;for(const k in g.rec)S.mats[k]-=g.rec[k];S.gear.owned[v]=0;S.st.crafted++;save();sfx("skill");fxOverlay("⚒","製作完成：「"+g.n+"」");render();break}
 case"craftp":if((S.mats.leaf||0)>=3){S.mats.leaf-=3;S.items.potion=(S.items.potion||0)+1;save();sfx("good");toast("製作了回復藥");render()}break;
 case"upgrade":{const u=upg(v),sh=u+1,gd=40*(u+1);if(u>=5||(S.mats.shard||0)<sh||S.mats.gold<gd)break;S.mats.shard-=sh;S.mats.gold-=gd;S.gear.owned[v]=u+1;save();sfx("skill");fxOverlay("✨","強化成功 +"+(u+1));render();break}
 case"buy":{const[k,p]=v.split("|");if(S.mats.gold<+p)break;S.mats.gold-=+p;addMat(k,1);save();sfx("good");render();break}
 case"xchg":if((S.mats.crystal||0)>=5){S.mats.crystal-=5;S.mats.stone++;save();sfx("good");render()}break;
 case"crys":{const n=S.mats.crystal||0;if(n<1)break;S.mats.crystal=0;const ups=gainXP(25*n);save();sfx(ups.length?"lv":"good");toast("經驗值 +"+25*n+(ups.length?"　Lv."+S.lv+"！":""));render();break}
 case"tlv":G.trainLv=v;render();break;
 case"trainq":startBattle("train",1,v);break;
 case"review":if(S.wrong.length)startBattle("review",1);break;
 case"set":{S.set[v]=!S.set[v];save();if(v==="bgm"||v==="mute")bgm(S.set.bgm&&!S.set.mute);render();break}
 case"exp":{G.p.sv=exportSave();G.p.msg="已產生存檔文字，請複製保存（或使用下方下載）。";render();try{const b=new Blob([G.p.sv],{type:"application/json"}),u=URL.createObjectURL(b),l=document.createElement("a");l.href=u;l.download="kotoba-rpg-save.json";l.click();setTimeout(()=>URL.revokeObjectURL(u),2000)}catch(_){}break}
 case"imp":{const m=importSave($("#sv").value.trim());if(m){G.p.msg=m;G.p.sv=$("#sv").value;render()}else{toast("匯入成功");go("town")}break}
 case"reset":if(confirm("確定要刪除所有進度重新開始？（無法復原，建議先匯出）")){localStorage.removeItem(KEY);S=DEF();go("create")}break;
 }});
document.addEventListener("change",e=>{if(e.target.dataset.a==="title"){S.title=e.target.value;save();toast("稱號：「"+S.title+"」")}});
/* ---------- 啟動 ---------- */
(async()=>{load();try{await loadData()}catch(e){$("#game").innerHTML='<div class="card">無法載入教材資料（'+esc(e.message)+'）。請用 http 伺服器或 GitHub Pages 開啟。</div>';return}
 document.addEventListener("pointerdown",()=>{if(!S.set.mute&&S.set.bgm&&!bgmT)bgm(true)},{once:true});
 checkPets();window.__rpg={renderBattle:()=>renderBattle(),get S(){return S},get B(){return B},go,startBattle,answer,nextStep,STAGES};
 render()})();
