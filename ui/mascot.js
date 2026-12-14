/* 饅頭（白色狐狸犬）— 新版吉祥物，分層 SVG。所有畫面共用同一個外型；
   之後若有真實照片／AI 生成的立繪，只要把 MASCOT() 換成 <img src="assets/mantou/<state>.png"> 即可（見 ART_ASSET_PLAN.md）。
   狀態：welcome 歡迎／blink 眨眼／wag 搖尾巴／wait 等待／think 思考／happy 開心／cheer 鼓勵／celebrate 答對慶祝／jump 通關跳躍／sleep 睡覺 */
function fluff(cx,cy,rx,ry,n,amp,rot){const P=[],C=[];rot=rot||0;
  for(let i=0;i<n;i++){const a=rot+i/n*Math.PI*2,b=rot+(i+.5)/n*Math.PI*2;
    P.push([cx+Math.cos(a)*rx,cy+Math.sin(a)*ry]);C.push([cx+Math.cos(b)*(rx+amp),cy+Math.sin(b)*(ry+amp)])}
  let d="M"+P[0].map(v=>v.toFixed(1)).join(" ");
  for(let i=0;i<n;i++){const q=P[(i+1)%n],c=C[i];d+=" Q"+c[0].toFixed(1)+" "+c[1].toFixed(1)+" "+q[0].toFixed(1)+" "+q[1].toFixed(1)}
  return d+"Z"}
const MC_PATHS={tail:fluff(160,128,24,28,9,7,.3),body:fluff(100,142,48,38,12,6),head:fluff(100,84,60,48,16,7,.2),ear:"M0 0"};
function MASCOT_OLD(state,size){state=state||"blink";const ink="#3a2a24",W="#fffdf8",S="#e9e1d2",G="#5fae6e",Gd="#3f8a52";
  const happy=["happy","cheer","celebrate","jump","welcome"].includes(state),sleep=state==="sleep",think=state==="think",wait=state==="wait";
  let eyes;
  if(sleep)eyes=`<path d="M70 88 Q78 95 86 88 M114 88 Q122 95 130 88" stroke="${ink}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`;
  else if(happy)eyes=`<path d="M70 91 Q78 79 86 91 M114 91 Q122 79 130 91" stroke="${ink}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  else{const dx=think?3:0,dy=think?-3:0,lid="";
    eyes=`<g class="mc-blink"><ellipse cx="78" cy="88" rx="7.5" ry="8.6" fill="${ink}"/><ellipse cx="122" cy="88" rx="7.5" ry="8.6" fill="${ink}"/><circle cx="${80+dx}" cy="${85+dy}" r="2.8" fill="#fff"/><circle cx="${124+dx}" cy="${85+dy}" r="2.8" fill="#fff"/><circle cx="${75}" cy="${92}" r="1.4" fill="#fff" opacity=".8"/><circle cx="${119}" cy="${92}" r="1.4" fill="#fff" opacity=".8"/></g>${lid}`}
  const brow=think?`<path d="M68 72 Q78 66 88 71" stroke="${ink}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`:"";
  const open=["cheer","celebrate","jump","welcome"].includes(state);
  const mouth=open?`<path d="M91 104 Q100 124 109 104Z" fill="#d9524a" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/><path d="M95 112 Q100 119 105 112 Q100 109 95 112Z" fill="#ff9aa0"/>`
    :sleep?`<path d="M94 106 Q100 109 106 106" stroke="${ink}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`
    :wait?`<path d="M94 107 H106" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"/>`
    :`<path d="M100 100 V104 M90 104 Q95 111 100 104 Q105 111 110 104" stroke="${ink}" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  const armUp=state==="cheer"||state==="celebrate"||state==="jump",wave=state==="welcome";
  const paws=armUp?`<g class="mc-armL"><ellipse cx="44" cy="104" rx="11" ry="17" fill="${W}" stroke="${S}" stroke-width="2" transform="rotate(-28 44 104)"/><ellipse cx="38" cy="90" rx="6" ry="4" fill="#fcd9d2" transform="rotate(-28 38 90)"/></g><g class="mc-armR"><ellipse cx="156" cy="104" rx="11" ry="17" fill="${W}" stroke="${S}" stroke-width="2" transform="rotate(28 156 104)"/><ellipse cx="162" cy="90" rx="6" ry="4" fill="#fcd9d2" transform="rotate(28 162 90)"/></g>`
    :`<ellipse cx="78" cy="172" rx="14" ry="9" fill="${W}" stroke="${S}" stroke-width="2"/><ellipse cx="122" cy="172" rx="14" ry="9" fill="${W}" stroke="${S}" stroke-width="2"/><path d="M73 172 v4 M79 172 v5 M85 172 v4 M115 172 v4 M121 172 v5 M127 172 v4" stroke="${S}" stroke-width="1.6" stroke-linecap="round"/>`
    +(wave?`<g class="mc-wave"><ellipse cx="158" cy="116" rx="10" ry="16" fill="${W}" stroke="${S}" stroke-width="2" transform="rotate(26 158 116)"/><ellipse cx="164" cy="103" rx="5.5" ry="3.6" fill="#fcd9d2" transform="rotate(26 164 103)"/></g>`:"");
  const deco=think?`<g class="mc-q"><circle cx="160" cy="34" r="17" fill="#fff" stroke="${S}" stroke-width="2"/><text x="160" y="42" text-anchor="middle" font-size="22" font-weight="800" fill="#e08a3c" font-family="sans-serif">?</text></g>`
    :sleep?`<text class="mc-z" x="150" y="40" font-size="22" font-weight="800" fill="#7a9ad0" font-family="sans-serif">Z</text><text class="mc-z z2" x="166" y="22" font-size="15" font-weight="800" fill="#9ab4e0" font-family="sans-serif">z</text>`
    :wait?`<text class="mc-z" x="150" y="52" font-size="22" fill="#8a96a8" font-family="sans-serif">…</text>`
    :(state==="celebrate"||state==="jump")?`<g class="mc-sp"><path d="M30 40 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3Z" fill="#ffd34d"/><path d="M168 30 l2.5 6.5 6.5 2.5 -6.5 2.5 -2.5 6.5 -2.5 -6.5 -6.5 -2.5 6.5 -2.5Z" fill="#ffd34d"/><circle cx="20" cy="86" r="3" fill="#ff9ab0"/><circle cx="182" cy="76" r="3.4" fill="#9ad4ff"/></g>`
    :happy?`<g class="mc-sp"><path d="M168 38 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2Z" fill="#ffd34d"/></g>`:"";
  return `<svg class="mc ${state}" viewBox="0 0 200 190" xmlns="http://www.w3.org/2000/svg" ${size?`width="${size}" height="${size*.95}"`:""} role="img" aria-label="饅頭（${state}）" overflow="visible">
<ellipse class="mc-sh" cx="100" cy="182" rx="54" ry="7" fill="#3a2a2418"/><g class="mc-all">
<g class="mc-tail"><path d="${MC_PATHS.tail}" fill="${W}" stroke="${S}" stroke-width="2"/><path d="M146 122 Q160 110 172 128" stroke="${S}" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>
<path d="${MC_PATHS.body}" fill="${W}" stroke="${S}" stroke-width="2"/><path d="M70 150 Q100 176 130 150 Q100 160 70 150Z" fill="${S}" opacity=".5"/><ellipse cx="100" cy="152" rx="22" ry="18" fill="#fff8ec"/>
${paws}
<g class="mc-head"><path d="M52 58 L44 10 L88 40Z" fill="${W}" stroke="${S}" stroke-width="2" stroke-linejoin="round"/><path d="M148 58 L156 10 L112 40Z" fill="${W}" stroke="${S}" stroke-width="2" stroke-linejoin="round"/><path d="M54 46 L50 22 L74 38Z" fill="#f9cfc8"/><path d="M146 46 L150 22 L126 38Z" fill="#f9cfc8"/>
<path d="${MC_PATHS.head}" fill="${W}" stroke="${S}" stroke-width="2"/><path d="M100 40 Q92 54 100 62 Q108 54 100 40Z" fill="#f5e6c8" opacity=".8"/>
<ellipse cx="100" cy="100" rx="25" ry="17" fill="#fff8ec"/>${brow}${eyes}
<ellipse cx="62" cy="102" rx="9" ry="5.4" fill="#ffb3b3" opacity=".6"/><ellipse cx="138" cy="102" rx="9" ry="5.4" fill="#ffb3b3" opacity=".6"/>
<path d="M94 94 Q100 90 106 94 Q104 100 100 100 Q96 100 94 94Z" fill="${ink}"/><ellipse cx="98" cy="93.4" rx="2" ry="1" fill="#fff" opacity=".8"/>${mouth}</g>
<path d="M58 128 Q100 152 142 128 L146 142 Q100 166 54 142Z" fill="${G}" stroke="${Gd}" stroke-width="2"/><path d="M62 134 Q100 156 138 134" stroke="#fff" stroke-opacity=".55" stroke-width="2" stroke-dasharray="3 5" fill="none"/>
<path d="M104 148 l-8 26 q9 5 16 -2 l1 -26Z" fill="${G}" stroke="${Gd}" stroke-width="2" stroke-linejoin="round"/><circle cx="108" cy="146" r="8" fill="${G}" stroke="${Gd}" stroke-width="2"/>
<g class="mc-bell"><circle cx="92" cy="156" r="6.6" fill="#ffd34d" stroke="#c99a1c" stroke-width="1.6"/><path d="M86 157 H98" stroke="#c99a1c" stroke-width="1.4"/><circle cx="90" cy="153.6" r="1.8" fill="#fff" opacity=".8"/></g>
</g>${deco}</svg>`}

/* 饅頭立繪（實際美術素材 assets/mantou/*.webp）。狀態名稱即檔名；舊名稱自動對應。
   情境：greeting 首頁／idle 等待／thinking 思考／study 學習／cheer 答對／encourage 答錯／point 提示／celebrate 完成／jump 通關／sleep 休息 */
const MC_MAP={welcome:"greeting",blink:"idle",wait:"idle",wag:"wave",think:"thinking",happy:"cheer",hello:"greeting",sad:"encourage"};
const MC_SIZE={greeting:[316,314],idle:[293,320],thinking:[310,324],study:[359,282],cheer:[320,318],encourage:[350,313],point:[331,309],celebrate:[355,334],jump:[314,327],sleep:[398,257],surprised:[281,334],wave:[324,331]};
function MASCOT(state,size,eager){const f=MC_MAP[state]||state||"idle",d=MC_SIZE[f]||[320,320];
  const w=size?Math.round(size*d[0]/Math.max(d[0],d[1])):"",h=size?Math.round(size*d[1]/Math.max(d[0],d[1])):"";
  return`<span class="mc mc-${f}"><img class="mc-img" src="assets/mantou/${f}.webp" width="${w||d[0]}" height="${h||d[1]}" alt="饅頭" ${eager?"":'loading="lazy" '}decoding="async" draggable="false"></span>`}
