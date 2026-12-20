/* 事件紀錄：本機環形緩衝＋（有設定 GA4 且使用者同意時）送到 GA4。
   不蒐集姓名、電子郵件等個資；GA4 只使用其匿名 client id。 */
const KB_GA_ID="";   // ← 填入 GA4 衡量 ID（G-XXXXXXXXXX）。留空＝完全不送出資料、也不顯示同意提示
const KB_EV_KEY="kb-ev",KB_CS_KEY="kb-consent";
const kbConsent=()=>{try{return localStorage.getItem(KB_CS_KEY)}catch(e){return null}};
let kbGaReady=false;
function kbLoadGA(){if(kbGaReady||!KB_GA_ID||kbConsent()!=="yes")return;kbGaReady=true;
  window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};
  gtag("js",new Date());gtag("config",KB_GA_ID,{anonymize_ip:true,allow_google_signals:false,allow_ad_personalization_signals:false});
  const s=document.createElement("script");s.async=true;s.src="https://www.googletagmanager.com/gtag/js?id="+encodeURIComponent(KB_GA_ID);document.head.appendChild(s)}
function track(name,params={}){
  try{const a=JSON.parse(localStorage.getItem(KB_EV_KEY)||"[]");a.push({t:Date.now(),e:name,p:params});localStorage.setItem(KB_EV_KEY,JSON.stringify(a.slice(-300)))}catch(e){}
  try{if(kbGaReady&&window.gtag)gtag("event",name,params)}catch(e){}}
function kbSetConsent(v){try{localStorage.setItem(KB_CS_KEY,v)}catch(e){}if(v==="yes")kbLoadGA();else if(KB_GA_ID){window["ga-disable-"+KB_GA_ID]=true}
  document.getElementById("kbc")?.remove()}
function kbConsentBanner(){if(!KB_GA_ID||kbConsent()||document.getElementById("kbc"))return;
  const d=document.createElement("div");d.id="kbc";d.className="kbc";d.setAttribute("role","dialog");
  d.innerHTML='<p>為了改善學習體驗，我們想用 Google Analytics 統計匿名的使用情形（例如按鈕點擊、完成課程），<b>不會蒐集姓名或聯絡資料</b>。你可以隨時在「今日」頁底部更改。</p><div><button data-kc="yes">同意</button><button data-kc="no">不同意</button></div>';
  d.addEventListener("click",e=>{const v=e.target.dataset?.kc;if(v)kbSetConsent(v)});document.body.appendChild(d)}
kbLoadGA();addEventListener("DOMContentLoaded",kbConsentBanner);
