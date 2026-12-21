/* 學習紀錄備份／搬移：紀錄存在「這個瀏覽器＋這個網址」，換網址、換瀏覽器、換裝置就看不到。這裡提供備份檔下載與匯入。 */
(()=>{
const now=()=>{const d=new Date();return d.getFullYear()+String(d.getMonth()+1).padStart(2,"0")+String(d.getDate()).padStart(2,"0")};
const sum=o=>{try{const days=Object.keys(o.days||{}).length,ls=Object.values(o.days||{}).reduce((a,x)=>a+(x.n||0),0),sty=Object.values(o.sty||{}).filter(x=>x&&x.done).length;return`${days} 個學習日、${ls} 課、${sty} 話故事、${o.xp||0} XP、${o.tk||0} 代幣`}catch(e){return"（無法摘要）"}};
const ok=o=>o&&typeof o==="object"&&o.it&&o.set;
const card=()=>`<div class="card bkc"><h3>學習紀錄備份／搬到別的裝置</h3>
<p class="small">你的紀錄只存在「這個瀏覽器、這個網址」。換網址、換瀏覽器或換手機，都會看到空白。要搬紀錄：在舊的地方按「下載備份檔」，到新的地方按「匯入備份檔」。目前：${sum(S)}。</p>
<div class="bar"><button class="btn pri" data-a="bkdl">下載備份檔</button><button class="btn" data-a="bkfile">匯入備份檔</button><button class="btn" data-a="bkcopy">複製備份碼</button></div>
<p class="mute small">登入同步功能還沒開放；開放前請定期下載備份。</p></div>`;
const _s=VIEWS.set;VIEWS.set=function(){const h=_s.apply(this,arguments);const i=h.indexOf('<div class="card">');return i<0?h+card():h.slice(0,i)+card()+h.slice(i)};
const imp=txt=>{let o;try{o=JSON.parse(txt)}catch(e){}
  if(!ok(o)){alert("匯入失敗：這不是 ことば日和 的備份檔。");return}
  if(!confirm(`要用備份取代這個裝置目前的紀錄嗎？\n\n備份內容：${sum(o)}\n目前裝置：${sum(S)}\n\n取代後無法復原，建議先下載目前的備份。`))return;
  S=o;save();alert("匯入完成。");try{track("backup_import")}catch(e){}render()};
Object.assign(A,{
 bkdl:()=>{try{const b=new Blob([JSON.stringify(S)],{type:"application/json"}),a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=`kotoba-biyori-backup-${now()}.json`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}catch(e){alert("下載失敗，請改用「複製備份碼」。")}},
 bkfile:()=>{const i=document.createElement("input");i.type="file";i.accept=".json,application/json";i.onchange=()=>{const f=i.files&&i.files[0];if(!f)return;const r=new FileReader();r.onload=()=>imp(String(r.result));r.readAsText(f)};i.click()},
 bkcopy:()=>{const t=JSON.stringify(S);(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>alert("已複製備份碼。到新的地方，貼進「備份」欄位後按匯入。"),()=>{const x=document.querySelector("#bk");if(x){x.value=t;x.select();alert("請手動複製欄位內容。")}else alert("無法複製，請改用「下載備份檔」。")})}
});

/* 要求瀏覽器「持久保存」資料，降低被自動清除的機會（Safari／Chrome 部分支援） */
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
/* 預覽頁（非正式網址）可能不保留紀錄：顯示提醒 */
const host=location.hostname,official=/\.github\.io$/.test(host)||/^(localhost|127\.0\.0\.1)$/.test(host);
const warn=()=>official?"":`<div class="card bkw"><p class="small"><b>你現在開的是預覽頁。</b>預覽頁可能不會保留學習紀錄（每次打開可能從第一關開始）。要長期學習，請改用正式網址（GitHub Pages）；紀錄可在設定頁「下載備份檔」再匯入。</p></div>`;
const _g=VIEWS.gmap;VIEWS.gmap=function(){return warn()+_g.apply(this,arguments)};
})();
