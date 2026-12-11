#!/usr/bin/env python3
"""教材管理表 → 網站 JSON。用法：python tools/import_excel.py 教材管理表.xlsx [--dry]
做的事：①處理「原始教材匯入區」②替新增列編教材ID ③重建待補資料清單 ④轉成 data/*.json ⑤產生新增／修改／未完成報告。
若有改動 Excel（編號、匯入），會另存「<檔名>_已更新.xlsx」；請之後改用該檔。舊教材ID一律保留。"""
import sys,re,json,pathlib,collections
from openpyxl import load_workbook
from openpyxl.styles import Font,Alignment
from openpyxl.worksheet.datavalidation import DataValidation
src=pathlib.Path(sys.argv[1]);dry='--dry' in sys.argv
OUT=pathlib.Path(__file__).resolve().parent.parent/'data';OUT.mkdir(exist_ok=True)
wb=load_workbook(src);FIRST=6;LV=['N5','N4','N3','N2','N1','商務']
RB=re.compile(r'\[([^\]|]+)\|([^\]]+)\]');plain=lambda t:RB.sub(r'\1',t)
lines=lambda s:[l.strip() for l in str(s or '').replace('\\n','\n').split('\n') if l.strip()]
alts=lambda s:[a.strip() for a in re.split(r'／',str(s or '')) if a.strip()]
def read(name):
  ws=wb[name];H={str(c.value):i for i,c in enumerate(ws[4],1) if c.value};rows=[]
  for r in range(FIRST,ws.max_row+1):
    d={h:('' if ws.cell(r,i).value is None else str(ws.cell(r,i).value).strip()) for h,i in H.items()}
    if d.get(list(H)[1],'')=='' and not d.get(list(H)[0],''):continue
    if d.get(list(H)[0])=='範例':continue
    rows.append((r,d))
  return ws,H,rows
CH=[];NEW=collections.Counter()
# ---------- ① 原始教材匯入區 ----------
def next_row(ws,col=2):
  r=FIRST
  while ws.cell(r,col).value not in (None,''):r+=1
  return r
def exist_keys(sheet,keyf):
  return {keyf(d) for _,d in read(sheet)[2]}
def ingest():
  ws,H,rows=read('原始教材匯入區')
  for r,d in rows:
    if d.get('處理狀態','待處理') not in ('待處理',''):continue
    t,lv,raw=d.get('教材類型',''),d.get('程度',''),d.get('原始內容','');note='';st='已完成'
    if not t or not raw:continue
    items=[re.split(r'[｜|\t]',l) for l in lines(raw)]
    if t=='單字清單' and lv in LV:
      sh=f'{lv}單字';w2,_,_=read(sh);keys=exist_keys(sh,lambda x:x['日文單字']+'|'+x['平假名']);n=dup=0
      for it in items:
        it=[x.strip() for x in it]+['','','']
        if not it[0]:continue
        if it[0]+'|'+it[1] in keys or any(it[0]==x[1]['日文單字'] for x in read(sh)[2]):dup+=1;continue
        rr=next_row(w2);keys.add(it[0]+'|'+it[1])
        for h,v in {'日文單字':it[0],'平假名':it[1],'中文意思':it[2],'參考來源':d.get('參考來源',''),'完成狀態':'待AI補充','校對狀態':'未校對'}.items():w2.cell(rr,H2(w2)[h],v)
        n+=1
      note=f'新增 {n} 個、重複略過 {dup} 個 → {sh}'
    elif t=='文法清單' and lv in LV:
      sh=f'{lv}文法';w2,_,_=read(sh);keys=exist_keys(sh,lambda x:plain(x['文法名稱']));n=dup=0
      for it in items:
        it=[x.strip() for x in it]+['','']
        if not it[0]:continue
        if plain(it[0]) in keys:dup+=1;continue
        rr=next_row(w2);keys.add(plain(it[0]))
        for h,v in {'文法名稱':it[0],'中文意思':it[1],'參考來源':d.get('參考來源',''),'完成狀態':'待AI補充','校對狀態':'未校對'}.items():w2.cell(rr,H2(w2)[h],v)
        n+=1
      note=f'新增 {n} 個、重複略過 {dup} 個 → {sh}'
    elif t=='閱讀主題' and lv in LV[:5]:
      w2,_,_=read('閱讀文章');n=0
      for it in items:
        rr=next_row(w2);HH=H2(w2)
        for h,v in {'日文程度':lv,'文章主題':it[0].strip(),'內容性質':'原創','參考來源':d.get('參考來源',''),'完成狀態':'待AI補充','校對狀態':'未校對'}.items():w2.cell(rr,HH[h],v)
        n+=1
      note=f'新增 {n} 個主題 → 閱讀文章'
    elif t in ('旅遊情境','商務情境'):
      sh='旅遊會話' if t=='旅遊情境' else '商務會話';w2,_,_=read(sh);n=0
      for it in items:
        rr=next_row(w2);HH=H2(w2)
        for h,v in {'情境名稱':it[0].strip(),'適合程度':lv,'完成狀態':'待AI補充','校對狀態':'未校對'}.items():w2.cell(rr,HH[h],v)
        n+=1
      note=f'新增 {n} 個情境 → {sh}'
    elif t in ('日文筆記','參考網址'):st='處理中';note='需要 AI 閱讀後整理成正式教材（工具無法自動判讀）'
    else:st='有問題';note='教材類型或程度不正確，請檢查'
    ws.cell(r,H['處理狀態'],st);ws.cell(r,H['處理說明'],note);CH.append(f'原始匯入區第{r}列：{note}')
def H2(ws):return {str(c.value):i for i,c in enumerate(ws[4],1) if c.value}
# ---------- ② 編號 ----------
IDS={'文法':lambda lv:f'G-{lv}-U','單字':lambda lv:f'V-{lv}-U'}
def assign(sheet,prefix,width):
  ws,H,rows=read(sheet);idc=list(H)[0];mx=0;pat=re.compile(re.escape(prefix)+r'(\d+)$')
  for _,d in rows:
    m=pat.match(d[idc]);mx=max(mx,int(m.group(1))) if m else mx
  n=0
  for r,d in rows:
    if not d[idc] and d.get(list(H)[1]):
      mx+=1;ws.cell(r,H[idc],f'{prefix}{mx:0{width}d}');n+=1
  if n:NEW[sheet]+=n;CH.append(f'{sheet}：替 {n} 列新增教材編號（{prefix}…）')
# ---------- 讀取 ----------
def load_all():
  T={}
  for s in [f'{l}文法' for l in LV]+[f'{l}單字' for l in LV]+['閱讀文章','文法練習','單字練習','閱讀練習','程度診斷題庫','旅遊會話','商務會話']:T[s]=read(s)[2]
  return T
GN=['接續方式','文法詳解','日文例句','例句中文翻譯','常見錯誤','相似文法'];VN=['詞性','常用搭配詞','日文例句','例句中文翻譯'];RN=['日文標題','日文正文','中文翻譯','重點單字','重點文法','句型解析'];CN=['場景說明','學習目標','日文對話','中文翻譯','重點單字','重點句型','互動練習']
def to_json(T):
  J={'grammar':[],'vocabulary':[],'exercises':[],'reading':[],'travel':[],'business':[],'placement':[]}
  for lv in LV:
    for _,d in T[f'{lv}文法']:
      ex=lines(d['日文例句']);tr=lines(d['例句中文翻譯']);err=(f"✕ {d['常見錯誤']} → ○ {d['錯誤修正及原因']}" if d['常見錯誤'] and d['錯誤修正及原因'] else d['常見錯誤'])
      detail=d['文法詳解']+''.join(f"\n【{k}】{d[k]}" for k in ('使用情境','語感及正式程度') if d[k])
      full=all(d[h] for h in GN)
      J['grammar'].append(dict(id=d['教材ID'],level=lv,name=d['文法名稱'],meaning=d['中文意思'],connect=d['接續方式'],limit=d['後方限制'],detail=detail,
        examples=[dict(ja=plain(e),ruby=e if RB.search(e) else '',zh=tr[i] if i<len(tr) else '') for i,e in enumerate(ex)],errors=err,similar=d['相似文法']+(('\n差異：'+d['相似文法差異']) if d['相似文法差異'] else ''),
        source=d['參考來源'],status=d['完成狀態'],proof=d['校對狀態'],tier='full' if full else 'draft' if ex else 'index',sheet=f'{lv}文法'))
    for _,d in T[f'{lv}單字']:
      J['vocabulary'].append(dict(id=d['教材ID'],level=lv,word=d['日文單字'],kana=d['平假名'],meaning=d['中文意思'],pos=d['詞性'],verbClass=d['動詞分類'],transitivity=d['自動詞或他動詞'],collocation=d['常用搭配詞'],
        example=d['日文例句'],zh=d['例句中文翻譯'],similar=d['相似單字'],nuance=d['語感差異'],accent=d['重音'],source=d['參考來源'],status=d['完成狀態'],proof=d['校對狀態'],tier='ready' if all(d[h] for h in VN) else 'core'))
  gid={g['id'] for g in J['grammar']};vid={v['id'] for v in J['vocabulary']}
  for s,k,rc,idc in (('文法練習','g','對應文法ID',gid),('單字練習','v','對應單字ID',vid)):
    for _,d in T[s]:
      J['exercises'].append(dict(id=d['題目ID'],ref=d[rc],kind=k,level=d['程度'],type=d['題型'],q=d['題目'],a=d['答案'],alts=alts(d['答案'])[1:],a0=(alts(d['答案']) or [''])[0],
        mode={'固定答案':'fixed','自由作答':'free'}.get(d.get('批改方式','固定答案'),'self') if k=='g' else 'fixed',why=d['解析'],status=d['完成狀態'],orphan=d[rc] not in idc))
  qs=collections.defaultdict(list)
  for _,d in T['閱讀練習']:qs[d['對應文章ID']].append(dict(id=d['題目ID'],q=d['題目'],a=d['答案'],why=d['解析']))
  for _,d in T['閱讀文章']:
    J['reading'].append(dict(id=d['教材ID'],level=d['日文程度'],topic=d['文章主題'],title=d['日文標題'] or d['文章主題'],text=d['日文正文'],zh=d['中文翻譯'],vocab=d['重點單字'],grammar=d['重點文法'],parse=d['句型解析'],nature=d['內容性質'],source=d['參考來源'],status=d['完成狀態'],proof=d['校對狀態'],qs=qs[d['教材ID']]))
  for s,k in (('旅遊會話','travel'),('商務會話','business')):
    for _,d in T[s]:
      ja=lines(d['日文對話']);zh=lines(d['中文翻譯'])
      J[k].append(dict(id=d['教材ID'],scene=d['情境名稱'],level=d['適合程度'],intro=d['場景說明'],goal=d['學習目標'],roles=[d['角色A'],d['角色B']],lines=[dict(ja=plain(l),ruby=l if RB.search(l) else '',zh=zh[i] if i<len(zh) else '') for i,l in enumerate(ja)],
        words=d['重點單字'],notes='；'.join(x for x in (d['重點句型'],('自然：'+d['自然說法']) if d['自然說法'] else '',('正式：'+d['正式說法']) if d['正式說法'] else '',('常見錯誤：'+d['常見錯誤']) if d['常見錯誤'] else '') if x),practice=d['互動練習'],status=d['完成狀態'],proof=d['校對狀態']))
  for _,d in T['程度診斷題庫']:
    J['placement'].append(dict(id=d['題目ID'],level=d['程度'],skill=d['能力類型'],q=d['題目'],opts=[d[f'選項{c}'] for c in 'ABCD' if d[f'選項{c}']],answer=d['正確答案'],why=d['解析'],status=d['完成狀態']))
  return J
# ---------- ③ 待補清單 ----------
HINT={'index':'確認名稱與中文意思後，完成狀態選「待AI補充」交給 AI 補寫詳解、例句、相似文法與練習題。','draft':'已有例句，缺少其他內容；請確認例句後交給 AI 補充。','vocab':'單字、平假名、中文已有；其餘請交給 AI 補充。','read':'請補足缺少欄位，或只提供主題交給 AI 擴寫；理解題需 3～5 題。','conv':'請補足場景、目標、重點句型與互動練習，或只提供情境交給 AI。'}
def rebuild_todo(T,J):
  ws=wb['待補資料清單'];ws.auto_filter.ref=None
  for r in range(5,ws.max_row+1):
    for c in range(1,11):ws.cell(r,c).value=None
  qn={g['id']:len(g['qs']) for g in J['reading']};L=[]
  for lv in LV:
    for _,d in T[f'{lv}文法']:
      if d['文法名稱'] and not all(d[h] for h in GN):L.append((1 if d['日文例句'] else (2 if lv in('N3','N2','N1','商務') else 3),'文法',lv,f'{lv}文法',d['教材ID'],'draft' if d['日文例句'] else 'index','B','R'))
    for _,d in T[f'{lv}單字']:
      if d['日文單字'] and not all(d[h] for h in VN):L.append((2 if lv in('N3','N2','N1','商務') else 3,'單字',lv,f'{lv}單字',d['教材ID'],'vocab','B','Q'))
  for _,d in T['閱讀文章']:
    if d['文章主題'] and not (all(d[h] for h in RN) and qn.get(d['教材ID'],0)>=3):L.append((1,'閱讀文章',d['日文程度'],'閱讀文章',d['教材ID'],'read','C','O'))
  for s in ('旅遊會話','商務會話'):
    for _,d in T[s]:
      if d['情境名稱'] and not all(d[h] for h in CN):L.append((1,s,d['適合程度'] or '—',s,d['教材ID'],'conv','B','R'))
  L.sort(key=lambda t:(t[0],['閱讀文章','旅遊會話','商務會話','文法','單字'].index(t[1]),LV.index(t[2]) if t[2] in LV else 9,t[4]))
  r=5
  for typ,lv,tg in [('閱讀文章',l,10) for l in LV[:5]]+[('旅遊會話','—',12),('商務會話','—',15)]:
    c=f'COUNTIF(\'閱讀文章\'!$B$6:$B$2000,"{lv}")' if typ=='閱讀文章' else f"COUNTA('{typ}'!$B$6:$B$2000)"
    for i,v in enumerate([1,typ,lv,f'{typ}數量'+('' if lv=='—' else f'（{lv}）')],1):ws.cell(r,i,v)
    ws.cell(r,5,f'="目前 "&{c}&" 個，目標 {tg} 個"');ws.cell(r,6,'補充新的'+typ+'（只提供主題或情境即可）');ws.cell(r,7,typ);ws.cell(r,8,f'=HYPERLINK("#\'{typ}\'!A1","前往 {typ}")');ws.cell(r,9,f'=IF({c}>={tg},"已完成","待補")');ws.cell(r,10,'（數量缺口）');r+=1
  for pr,typ,lv,sh,iid,kind,c1,c2 in L:
    mt=f"MATCH($J{r},'{sh}'!$A:$A,0)"
    for i,v in enumerate([pr,typ,lv],1):ws.cell(r,i,v)
    ws.cell(r,4,f"=IFERROR(INDEX('{sh}'!${c1}:${c1},{mt}),\"（已移動或刪除）\")");ws.cell(r,5,f"=IFERROR(INDEX('{sh}'!${c2}:${c2},{mt}),\"\")");ws.cell(r,6,HINT[kind]);ws.cell(r,7,sh)
    ws.cell(r,8,f'=IFERROR(HYPERLINK("#\'{sh}\'!"&"{c1}"&{mt},"前往 {sh}"),"")');ws.cell(r,9,f'=IF(E{r}="✓ 齊全","已完成","待補")');ws.cell(r,10,iid)
    for c in range(1,11):ws.cell(r,c).font=Font(name='Microsoft JhengHei',color='0563C1' if c==8 else None,underline='single' if c==8 else None);ws.cell(r,c).alignment=Alignment(wrap_text=True,vertical='top')
    r+=1
  ws.auto_filter.ref=f'A4:J{r-1}';return len(L)
# ---------- 主流程 ----------
ingest()
for lv in LV:
  assign(f'{lv}文法',f'G-{lv}-U',3);assign(f'{lv}單字',f'V-{lv}-U',4)
assign('閱讀文章','R-U',3);assign('旅遊會話','TR-U',3);assign('商務會話','BZ-U',3);assign('文法練習','Q-U',4);assign('單字練習','Q-V-U',4);assign('閱讀練習','RQ-U',3);assign('程度診斷題庫','PQ-U',3)
T=load_all();J=to_json(T);nt=rebuild_todo(T,J)
# 設定
sw=wb['系統_學習設定'];SET={str(sw.cell(r,1).value):dict(default=str(sw.cell(r,2).value or ''),rule=str(sw.cell(r,3).value or '')) for r in range(2,sw.max_row+1) if sw.cell(r,1).value}
# ---------- 報告 ----------
old={}
for k in J:
  p=OUT/f'{k}.json';old[k]={x['id']:x for x in json.loads(p.read_text('utf8'))} if p.exists() else {}
rep=['# 教材匯入報告','',f'來源：{src.name}','']
rep.append('## 本次變動');rep+=[f'- {c}' for c in CH] or ['- （沒有需要編號或匯入的項目）']
rep+=['','## 與上一版網站資料比較','']
for k,v in J.items():
  new={x['id']:x for x in v};a=[i for i in new if i not in old[k]];rm=[i for i in old[k] if i not in new];ch=[i for i in new if i in old[k] and new[i]!=old[k][i]]
  rep.append(f'- {k}：共 {len(new)} 筆；新增 {len(a)}、修改 {len(ch)}、移除 {len(rm)}'+(f'（新增例：{a[:3]}）' if a else '')+(f'（移除：{rm[:5]}）' if rm else ''))
dupg=[k for k,c in collections.Counter((g['level'],re.sub(r'[〜～]','',plain(g['name']))) for g in J['grammar']).items() if c>1];dupv=[k for k,c in collections.Counter((v['word'],v['kana']) for v in J['vocabulary']).items() if c>1]
allid=[x['id'] for k in J for x in J[k]];dupid=[k for k,c in collections.Counter(allid).items() if c>1]
rep+=['','## 檢查','',f'- 重複的教材ID：{dupid or "無"}',f'- 同程度重複文法：{dupg or "無"}',f'- 重複單字（單字＋讀音）：{dupv or "無"}',f"- 找不到對應教材的練習題：{sum(e['orphan'] for e in J['exercises'])} 題",
 f"- 缺少必要欄位的練習題（題目／答案）：{sum(1 for e in J['exercises'] if not e['q'] or not e['a'])}"]
tc=collections.Counter(g['tier'] for g in J['grammar']);rep+=['','## 未完成項目','',f"- 文法：詳解完整 {tc['full']}、僅有例句 {tc['draft']}、只有名稱 {tc['index']}",f"- 單字：資料齊全 {sum(v['tier']=='ready' for v in J['vocabulary'])} / {len(J['vocabulary'])}",
 f"- 閱讀文章 {len(J['reading'])} 篇、旅遊會話 {len(J['travel'])}、商務會話 {len(J['business'])}",f"- 待補資料清單：{nt} 項",f"- 尚未校對：{sum(1 for k in ('grammar','vocabulary','reading','travel','business') for x in J[k] if x.get('proof')!='已校對')} 項"]
text='\n'.join(rep);print(text)
if not dry:
  for k,v in J.items():(OUT/f'{k}.json').write_text(json.dumps(v,ensure_ascii=False,indent=1),'utf8')
  (OUT/'settings_default.json').write_text(json.dumps(SET,ensure_ascii=False,indent=1),'utf8');(OUT/'import_report.md').write_text(text,'utf8')
  if CH:
    dst=src.with_name(src.stem.replace('_已更新','')+'_已更新.xlsx');wb.save(dst);print('\n已另存更新後的 Excel：',dst,'（之後請改用這個檔案）')
