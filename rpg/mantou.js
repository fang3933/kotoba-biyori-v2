/* 主角：狐狸狗「饅頭」— 分層 SVG 元件（可替換）。
   換成實際照片設計時，只需調整這個檔案的 FUR 色票與臉部／耳朵／尾巴路徑。
   圖層順序（後→前）：披風 → 背包 → 尾巴 → 腿＋鞋 → 身體＋衣服 → 項圈／飾品 → 手臂＋武器 → 頭（耳、臉、眼、嘴）→ 帽子 → 特效 */
const MANTOU_FUR={orange:{n:"橘毛",c:"#e9a84f",d:"#c9803a"},cream:{n:"奶油",c:"#f2d8a2",d:"#d2b072"},red:{n:"紅棕",c:"#c9763a",d:"#9a5226"},white:{n:"雪白",c:"#f6f2ea",d:"#cfc6b4"},black:{n:"黑毛",c:"#5a4a46",d:"#3a2e2a"}};
function MANTOU(look,eq,o){eq=eq||{};o=o||{};const L=look||{},st=o.state||"idle";
 const F=MANTOU_FUR[L.fur]||MANTOU_FUR.orange,fur=F.c,fd=F.d,cr="#fff3dc",ink="#2b1d1a",ol="#5a3a2299";
 const W=eq.weapon,H=eq.hat,B=eq.body,C=eq.cape,Sh=eq.shoes,A=eq.acc,K=eq.bag;
 const wk=W?W.kind:(L.weapon||"sword"),wc=W?W.col:"#cfd6e0";
 let s=`<svg class="mt ${st}" viewBox="0 0 120 150" xmlns="http://www.w3.org/2000/svg" overflow="visible"><ellipse cx="60" cy="144" rx="30" ry="5" fill="#0004"/><g class="m-all">`;
 if(C)s+=`<path class="m-cape" d="M44 84 Q22 120 28 140 L92 140 Q98 120 76 84Z" fill="${C.col}" stroke="${ol}" stroke-width="1.5"/>`;
 if(K)s+=`<rect x="36" y="86" width="48" height="36" rx="9" fill="${K.col}" stroke="#0006" stroke-width="1.5" transform="translate(0 -2)"/><rect x="44" y="98" width="32" height="14" rx="4" fill="#0002"/>`;
 s+=`<g class="m-tail"><path d="M78 112 Q114 108 108 66 Q104 46 90 54 Q101 66 96 86 Q92 100 76 102Z" fill="${fur}" stroke="${ol}" stroke-width="1.6"/><path d="M90 54 Q104 46 108 66 Q106 74 102 78 Q104 62 90 54Z" fill="${cr}"/><path d="M84 96 Q94 92 96 80" stroke="${fd}" stroke-width="2" fill="none" stroke-linecap="round"/></g>`;
 const bc=Sh?Sh.col:cr;
 s+=`<g class="m-legL"><rect x="43" y="116" width="13" height="18" rx="6" fill="${fur}" stroke="${ol}"/><ellipse cx="49" cy="135" rx="9" ry="6" fill="${bc}" stroke="${ol}" stroke-width="1.3"/></g><g class="m-legR"><rect x="64" y="116" width="13" height="18" rx="6" fill="${fur}" stroke="${ol}"/><ellipse cx="71" cy="135" rx="9" ry="6" fill="${bc}" stroke="${ol}" stroke-width="1.3"/></g>`;
 s+=`<ellipse cx="60" cy="102" rx="22" ry="24" fill="${fur}" stroke="${ol}" stroke-width="1.6"/><ellipse cx="60" cy="108" rx="13" ry="16" fill="${cr}"/>`;
 if(B){if(B.kind==="knight")s+=`<path d="M40 90 Q60 82 80 90 L82 112 Q60 122 38 112Z" fill="#c9d2de" stroke="#3a4658" stroke-width="1.6"/><path d="M60 86 V118 M44 100 H76" stroke="#8a97aa" stroke-width="1.5"/><circle cx="48" cy="94" r="2" fill="#fff"/><circle cx="72" cy="94" r="2" fill="#fff"/>`;
  else s+=`<path d="M41 92 Q60 86 79 92 L80 112 Q60 120 40 112Z" fill="${B.col}" stroke="#0005" stroke-width="1.3"/><rect x="40" y="104" width="40" height="5" fill="#0003"/><circle cx="60" cy="106" r="2.2" fill="#ffd878"/>`}
 if(K)s+=`<path d="M44 88 L50 114 M76 88 L70 114" stroke="${K.col}" stroke-width="3.2" stroke-linecap="round"/><path d="M44 88 L50 114 M76 88 L70 114" stroke="#fff3" stroke-width="1" stroke-linecap="round"/>`;
 s+=`<path d="M44 82 Q60 90 76 82" stroke="${A&&A.id==="a_collar"?"#8a5ad8":(A?"#c9a24b":fd)}" stroke-width="${A?4.5:0}" fill="none" stroke-linecap="round"/>`;
 if(A)s+=A.id==="a_collar"?`<path d="M60 88 l3 5 5 .8 -4 3.6 1 5 -5-2.6 -5 2.6 1-5 -4-3.6 5-.8Z" fill="#ffe27a" stroke="#6a4a8a" stroke-width="1"><animate attributeName="opacity" values="1;.6;1" dur="1.6s" repeatCount="indefinite"/></path>`:`<circle cx="60" cy="90" r="4.5" fill="${A.col}" stroke="#fff8" stroke-width="1.2"><animate attributeName="opacity" values="1;.55;1" dur="2s" repeatCount="indefinite"/></circle>`;
 // 左手臂
 s+=`<g class="m-armL"><ellipse cx="38" cy="100" rx="7" ry="12" fill="${fur}" stroke="${ol}" transform="rotate(14 38 100)"/><circle cx="34" cy="111" r="5.2" fill="${cr}" stroke="${ol}"/></g>`;
 // 右手臂＋武器
 const wp=wk==="sword"||wk==="silver"?`<g transform="translate(0 0)"><rect x="-2.2" y="-44" width="5" height="40" rx="1.6" fill="${wc}" stroke="#0007"/><path d="M-2.2 -44 L.3 -50 L2.8 -44Z" fill="${wc}" stroke="#0007"/><rect x="-7" y="-5" width="14" height="4" rx="1" fill="#c9a24b" stroke="#0006"/><rect x="-1.6" y="-2" width="4" height="10" fill="#6b4a2b"/></g>`
  :wk==="staff"?`<g><rect x="-1.6" y="-48" width="3.6" height="62" rx="1.6" fill="#7a5a34"/><circle class="m-gem" cx="0" cy="-53" r="7" fill="${wc}" stroke="#fff9" stroke-width="1.5"/></g>`
  :`<g><rect x="-11" y="-14" width="22" height="28" rx="2" fill="${wc}" stroke="#0007"/><rect x="-9" y="-12" width="18" height="24" fill="#f4ecd8"/><path d="M-6 -6h12M-6 -1h12M-6 4h8" stroke="#8a6a3a" stroke-width="1.2"/></g>`;
 s+=`<g class="m-armR"><ellipse cx="82" cy="100" rx="7" ry="12" fill="${fur}" stroke="${ol}" transform="rotate(-14 82 100)"/><g class="m-weapon" transform="translate(87 106) rotate(22)">${wp}</g><circle cx="86" cy="110" r="5.2" fill="${cr}" stroke="${ol}"/></g>`;
 // 頭
 s+=`<g class="m-head"><path d="M33 40 L27 7 L55 27Z" fill="${fur}" stroke="${ol}" stroke-width="1.6" stroke-linejoin="round"/><path d="M87 40 L93 7 L65 27Z" fill="${fur}" stroke="${ol}" stroke-width="1.6" stroke-linejoin="round"/><path d="M35 34 L31 15 L49 28Z" fill="#f7b9a0"/><path d="M85 34 L89 15 L71 28Z" fill="#f7b9a0"/>`;
 s+=`<path d="M60 22 Q92 22 94 54 Q96 76 60 80 Q24 76 26 54 Q28 22 60 22Z" fill="${fur}" stroke="${ol}" stroke-width="1.6"/><path d="M26 58 L19 62 L27 66 L21 72 L32 72Z M94 58 L101 62 L93 66 L99 72 L88 72Z" fill="${fur}" stroke="${ol}" stroke-width="1.2" stroke-linejoin="round"/>`;
 s+=`<path d="M60 48 Q80 50 84 62 Q82 76 60 78 Q38 76 36 62 Q40 50 60 48Z" fill="${cr}"/><ellipse cx="47" cy="42" rx="2.6" ry="1.8" fill="${cr}" stroke="${ol}" stroke-width=".6"/><ellipse cx="73" cy="42" rx="2.6" ry="1.8" fill="${cr}" stroke="${ol}" stroke-width=".6"/>`;
 let eyes,mouth;
 if(st==="hurt"){eyes=`<path d="M41 48 L51 53 L41 58 M79 48 L69 53 L79 58" stroke="${ink}" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;mouth=`<path d="M53 71 Q56 67 60 70 Q64 67 67 71" stroke="${ink}" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M84 40 q3 5 0 9" stroke="#6ab4f0" stroke-width="2.4" fill="none" stroke-linecap="round"/>`}
 else if(st==="sleep"){eyes=`<path d="M41 54 Q46 58 51 54 M69 54 Q74 58 79 54" stroke="${ink}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;mouth=`<path d="M56 70 Q60 72 64 70" stroke="${ink}" stroke-width="1.8" fill="none" stroke-linecap="round"/><ellipse cx="70" cy="72" rx="2" ry="3" fill="#bfe6fa" opacity=".8"/>`}
 else if(st==="win"){eyes=`<path d="M41 55 Q46 47 51 55 M69 55 Q74 47 79 55" stroke="${ink}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;mouth=`<path d="M52 66 Q60 78 68 66Z" fill="#c9503a" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"/><path d="M56 72 Q60 76 64 72" fill="#ff9a8a"/>`}
 else{const op=st==="atk"||st==="cast";eyes=`<g class="blink"><ellipse cx="46" cy="53" rx="4.2" ry="${op?5.4:5}" fill="${ink}"/><ellipse cx="74" cy="53" rx="4.2" ry="${op?5.4:5}" fill="${ink}"/><circle cx="47.6" cy="51" r="1.6" fill="#fff"/><circle cx="75.6" cy="51" r="1.6" fill="#fff"/><circle cx="44.8" cy="55.4" r=".8" fill="#fff"/><circle cx="72.8" cy="55.4" r=".8" fill="#fff"/></g>`;
  mouth=op?`<path d="M54 67 Q60 76 66 67Z" fill="#c9503a" stroke="${ink}" stroke-width="1.5" stroke-linejoin="round"/>`:`<path d="M60 63 V66 M52 66 Q56 70 60 66 Q64 70 68 66" stroke="${ink}" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`}
 s+=eyes+`<ellipse cx="38" cy="62" rx="5" ry="3" fill="#ff9a9a" opacity=".5"/><ellipse cx="82" cy="62" rx="5" ry="3" fill="#ff9a9a" opacity=".5"/><ellipse cx="60" cy="60" rx="4.6" ry="3.4" fill="${ink}"/><ellipse cx="58.6" cy="58.8" rx="1.3" ry=".8" fill="#fff" opacity=".8"/>`+mouth;
 if(H){const k=H.id;if(k==="h_magic")s+=`<path d="M38 30 Q60 36 82 30 L76 24 Q60 28 44 24Z" fill="${H.col||"#6a4aa8"}" stroke="#0006"/><path d="M44 26 Q50 6 64 -12 Q62 8 76 26Z" fill="#7a58c0" stroke="#0006" stroke-width="1.3"/><circle cx="60" cy="28" r="3" fill="#ffe27a"/>`;
  else if(k==="h_cap")s+=`<path d="M38 30 Q60 34 82 30 L80 20 Q60 12 40 20Z" fill="${H.col}" stroke="#0006" stroke-width="1.3"/><rect x="38" y="26" width="44" height="5" fill="#fff" opacity=".85"/><path d="M60 14 l2 4 4 .6 -3 3 .7 4 -3.7-2 -3.7 2 .7-4 -3-3 4-.6Z" fill="#ffd878"/>`;
  else s+=`<ellipse cx="60" cy="28" rx="26" ry="6" fill="${H.col}" stroke="#0006" stroke-width="1.3"/><path d="M44 27 Q46 8 60 8 Q74 8 76 27Z" fill="${H.col}" stroke="#0006" stroke-width="1.3"/><rect x="44" y="21" width="32" height="4" fill="#0003"/><path d="M72 14 Q86 2 90 -4 Q82 8 74 18Z" fill="#f4ecd8" stroke="#0005"/>`}
 s+=`</g>`;
 if(st==="sleep")s+=`<text class="zz" x="86" y="30" font-size="14" fill="#fff" stroke="#3a4a6a" stroke-width=".8" font-weight="800">Z</text><text class="zz z2" x="96" y="18" font-size="10" fill="#fff" stroke="#3a4a6a" stroke-width=".6" font-weight="800">z</text>`;
 if(st==="cast")s+=`<g class="m-spark"><circle cx="102" cy="40" r="3" fill="#ffe27a"/><circle cx="110" cy="58" r="2" fill="#fff"/><circle cx="96" cy="26" r="2" fill="#9ad4ff"/></g>`;
 return s+`</g></svg>`}
