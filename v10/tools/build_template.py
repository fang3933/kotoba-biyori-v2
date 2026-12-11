#!/usr/bin/env python3
"""把舊版 Excel（V3/V4）轉成新版「教材管理表」。用法：python build_template.py 舊檔.xlsx 新檔.xlsx
教材ID完全沿用；只重新整理欄位、加入公式、下拉選單與顏色。"""
import re,sys,pandas as pd
from openpyxl import Workbook
from openpyxl.styles import PatternFill,Font,Alignment,Border,Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule
from openpyxl.utils import get_column_letter as CL
SRC,OUT=sys.argv[1],sys.argv[2]
X={k:v.fillna('').apply(lambda c:c.str.strip()) for k,v in pd.read_excel(SRC,sheet_name=None,dtype=str).items()}
YEL,BLU,PUR,GRN,RED,GRY='FFF6BF','DCEBFA','E6DDF5','D5ECD4','F8D4D0','E3E3E3'
F=lambda c:PatternFill('solid',fgColor=c);FONT='Microsoft JhengHei';FIRST,BUF=6,200
KC={'sys':GRY,'req':YEL,'opt':BLU,'ai':PUR,'dd':BLU}
thin=Side(style='thin',color='CCCCCC');BD=Border(bottom=thin,right=thin)
RB=re.compile(r'\[([^\]|]+)\|([^\]]+)\]')
LV=['N5','N4','N3','N2','N1']
DD={'完成狀態':['待AI補充','待確認','已完成','資料有誤'],'校對狀態':['未校對','已校對'],'詞性':['名詞','動詞','い形容詞','な形容詞','副詞','連體詞','接續詞','助詞','感動詞','其他'],
 '動詞分類':['一類動詞（五段）','二類動詞（一段）','三類動詞（サ變／カ變）','非動詞'],'自他':['自動詞','他動詞','自他兩用','非動詞'],'程度':LV+['商務'],
 '題型':['填空','接續','中文理解','單字讀音','造句','選擇','句子重組','找出錯誤','翻譯'],'批改方式':['固定答案','人工對照','自由作答'],'內容性質':['原創','授權','參考來源'],
 '原始類型':['單字清單','文法清單','日文筆記','參考網址','閱讀主題','旅遊情境','商務情境'],'處理狀態':['待處理','處理中','已完成','有問題'],'授權狀態':['原創','已授權','僅供參考（不轉載）','待確認'],'能力類型':['單字','文法','閱讀','情境']}
DDCOL={k:CL(i+1) for i,k in enumerate(DD)}
wb=Workbook();wb.remove(wb.active)
def put(ws,r,c,v,fill=None,bold=False,color=None,wrap=True,size=11,italic=False,h=None):
  x=ws.cell(r,c,v);x.font=Font(name=FONT,bold=bold,color=color,size=size,italic=italic);x.alignment=Alignment(wrap_text=wrap,vertical='top' if not h else 'center',horizontal=h)
  if fill:x.fill=F(fill)
  return x
def lines(s):return [l.strip() for l in str(s).replace('\\n','\n').split('\n') if l.strip()]
def sheet(name,title,intro,cols,rows,example,need=(),dv=None,color='1F5F5B',extra_cf=None):
  """cols: (標題,類型,寬度,提示)；need=完成度需要的欄位標題"""
  ws=wb.create_sheet(name);n=len(cols);end=FIRST+len(rows)+BUF-1;L={c[0]:CL(i+1) for i,c in enumerate(cols)};ws.sheet_properties.tabColor=color
  ws.merge_cells(start_row=1,start_column=1,end_row=1,end_column=n);put(ws,1,1,title,bold=True,size=15,color='FFFFFF',fill=color,h='left');ws.row_dimensions[1].height=28
  ws.merge_cells(start_row=2,start_column=1,end_row=2,end_column=n);put(ws,2,1,intro,fill='F7F4EA');ws.row_dimensions[2].height=48
  for i,(h,k,w,tip) in enumerate(cols,1):
    put(ws,3,i,tip,fill=KC[k],size=9,color='555555');put(ws,4,i,h,fill=KC[k],bold=True,h='center');ws.column_dimensions[CL(i)].width=w
    put(ws,5,i,example.get(h,''),italic=True,color='777777',fill='FAFAFA')
  ws.row_dimensions[3].height=62;ws.row_dimensions[4].height=26;ws.row_dimensions[5].height=90
  for r,row in enumerate(rows,FIRST):
    for i,(h,k,w,tip) in enumerate(cols,1):
      v=row.get(h,'');
      if v!='' or k!='sys':put(ws,r,i,v)
  nm=cols[1][0];ids=L[cols[0][0]]
  # 公式：缺少內容、完成度（含預留空白列）
  if need:
    cm,cp=L['缺少內容'],L['完成度']
    for r in range(FIRST,end+1):
      allf=','.join(f'{L[h]}{r}<>""' for h in need)
      parts='&'.join(f'IF({L[h]}{r}="","{h} ","")' for h in need)
      ws[f'{cm}{r}']=f'=IF($B{r}="","",IF(AND({allf}),"✓ 齊全",{parts}))'
      ws[f'{cp}{r}']=f'=IF($B{r}="","",ROUND(({"+".join(f"({L[h]}{r}<>"+chr(34)*2+")" for h in need)})/{len(need)},2))'
      ws[f'{cp}{r}'].number_format='0%'
      for c in (cm,cp):ws[f'{c}{r}'].font=Font(name=FONT);ws[f'{c}{r}'].alignment=Alignment(wrap_text=True,vertical='top')
  for i,(h,k,w,tip) in enumerate(cols,1):
    c=CL(i);rg=f'{c}{FIRST}:{c}{end}'
    for r in range(FIRST,end+1):
      cell=ws.cell(r,i);cell.border=BD
      if k=='sys':cell.fill=F(GRY)
      cell.alignment=Alignment(wrap_text=True,vertical='top')
    g=f'$B{FIRST}<>""'
    if k=='ai':
      ws.conditional_formatting.add(rg,FormulaRule(formula=[f'AND({g},LEN(TRIM({c}{FIRST}))=0)'],fill=F(PUR)));ws.conditional_formatting.add(rg,FormulaRule(formula=[f'AND({g},LEN(TRIM({c}{FIRST}))>0)'],fill=F(GRN)))
    elif k=='req':ws.conditional_formatting.add(rg,FormulaRule(formula=[f'AND({g},LEN(TRIM({c}{FIRST}))=0)'],fill=F(YEL)))
    elif k=='opt':ws.conditional_formatting.add(rg,FormulaRule(formula=[f'AND({g},LEN(TRIM({c}{FIRST}))=0)'],fill=F(BLU)))
  for h,dk in (dv or {}).items():
    d=DataValidation(type='list',formula1=f"='系統_下拉選項'!${DDCOL[dk]}$2:${DDCOL[dk]}${len(DD[dk])+1}",allow_blank=True);d.error='請從下拉選單選擇';ws.add_data_validation(d);d.add(f'{L[h]}{FIRST}:{L[h]}{end}')
  if '完成狀態' in L:
    c=L['完成狀態'];rg=f'{c}{FIRST}:{c}{end}'
    for v,col in (('已完成',GRN),('資料有誤',RED),('待AI補充',PUR),('待確認',YEL)):ws.conditional_formatting.add(rg,FormulaRule(formula=[f'{c}{FIRST}="{v}"'],fill=F(col)))
    ws.conditional_formatting.add(f'A{FIRST}:{CL(n)}{end}',FormulaRule(formula=[f'${c}{FIRST}="資料有誤"'],fill=F(RED)))
  ws.freeze_panes=f'C{FIRST-1}';ws.auto_filter.ref=f'A4:{CL(n)}{end}'
  ws._meta=dict(L=L,end=end,first=FIRST,n=len(rows));return ws
def status_of(has_all,old=''):return '待確認' if has_all else '待AI補充'
S4=lambda t:t  # placeholder
def GC(extra=()):
  return [('教材ID','sys',16,'系統自動產生，請勿修改'),('文法名稱','req',16,'必填。例：〜ものの'),('中文意思','req',22,'必填。繁體中文'),('接續方式','ai',28,'前面接什麼詞性／變化形。可留空→AI補充'),('後方限制','opt',22,'後面不能接什麼（選填）'),
   ('文法詳解','ai',44,'為什麼用、怎麼用。可留空→AI補充'),('使用情境','ai',24,'日常／職場／書面…'),('語感及正式程度','ai',24,'口語或書面、禮貌程度'),('日文例句','ai',44,'每句一行（Alt+Enter 換行）。漢字可寫成 [漢字|かな]'),
   ('例句中文翻譯','ai',36,'與例句同行數、同順序'),('常見錯誤','ai',26,'學習者常寫錯的句子'),('錯誤修正及原因','ai',34,'正確寫法＋為什麼錯'),('相似文法','ai',24,'易混淆文法，用「、」分隔'),('相似文法差異','ai',34,'彼此差在哪'),
   ('參考來源','opt',18,'網站或書名；原創寫「原創」'),('完成狀態','dd',12,'下拉選擇'),('校對狀態','dd',10,'下拉選擇'),('缺少內容','sys',24,'自動：還缺什麼'),('完成度','sys',9,'自動')]
GNEED=['接續方式','文法詳解','日文例句','例句中文翻譯','常見錯誤','相似文法']
VC=[('教材ID','sys',16,'系統自動產生'),('日文單字','req',14,'必填'),('平假名','req',14,'必填'),('中文意思','req',20,'必填'),('詞性','ai',11,'下拉選擇，可留空→AI補充'),('動詞分類','ai',14,'僅動詞需要'),('自動詞或他動詞','ai',12,'僅動詞需要'),
 ('常用搭配詞','ai',26,'例：ミスを見落とす'),('日文例句','ai',34,'一句即可，可用 [漢字|かな]'),('例句中文翻譯','ai',26,'繁體中文'),('相似單字','ai',20,'易混淆單字'),('語感差異','ai',28,'和相似單字差在哪'),('重音','ai',10,'無法確認請寫「待查證」'),
 ('參考來源','opt',16,'選填'),('完成狀態','dd',12,'下拉選擇'),('校對狀態','dd',10,'下拉選擇'),('缺少內容','sys',20,'自動'),('完成度','sys',9,'自動')]
VNEED=['詞性','常用搭配詞','日文例句','例句中文翻譯']
CVC=[('教材ID','sys',14,'系統自動產生'),('情境名稱','req',20,'必填。例：餐廳點餐'),('適合程度','req',10,'下拉選擇'),('場景說明','ai',28,'在哪裡、對象是誰'),('學習目標','ai',26,'學完能做到什麼'),('角色A','opt',10,'例：店員'),('角色B','opt',10,'例：客人'),
 ('日文對話','ai',46,'每句一行，格式「角色：台詞」。漢字可寫 [漢字|かな]'),('中文翻譯','ai',38,'與對話同行數'),('重點單字','ai',24,'本場景關鍵單字'),('重點句型','ai',28,'含敬語或文法說明'),('自然說法','ai',26,'口語、自然的說法'),('正式說法','ai',26,'較正式的說法'),
 ('常見錯誤','ai',26,'容易說錯的地方'),('互動練習','ai',30,'選擇／填空／角色扮演設計'),('完成狀態','dd',12,'下拉選擇'),('校對狀態','dd',10,'下拉選擇'),('缺少內容','sys',20,'自動'),('完成度','sys',9,'自動')]
CNEED=['場景說明','學習目標','日文對話','中文翻譯','重點單字','重點句型','互動練習']
def ex_row(r):return r
# ---------- 隱藏：下拉選項 ----------
dd=wb.create_sheet('系統_下拉選項')
for k,(name,vals) in enumerate(DD.items(),1):
  put(dd,1,k,name,bold=True)
  for j,v in enumerate(vals,2):put(dd,j,k,v)
dd.sheet_state='hidden'
# ---------- 資料搬移 ----------
LIST=[]  # 待補清單用：(優先,類型,程度,sheet,id,建議)
def pri_g(lv,tier):return 1 if tier=='draft' else (2 if lv in('N3','N2','N1','商務') else 3)
def conv_clean(s):return s
def gram_rows(old,lv):
  out=[]
  for r in old.to_dict('records'):
    ex=lines(r['振假名']) or lines(r['例句']);tr=lines(r['翻譯']);m=re.match(r'^\s*[✕×]\s*(.+?)\s*→\s*[○◯]\s*(.+)$',r['錯例與修正'].replace('\n',' '))
    row={'教材ID':r['文法ID'],'文法名稱':r['文法'],'中文意思':r['意思'],'接續方式':r['前方接續'],'後方限制':r['後方限制'],'文法詳解':r['詳細解說'],'日文例句':'\n'.join(ex),'例句中文翻譯':'\n'.join(tr),
         '常見錯誤':m.group(1) if m else r['錯例與修正'],'錯誤修正及原因':m.group(2) if m else '','相似文法':r['相似文法'],'參考來源':r['來源'],'校對狀態':'未校對'}
    done=all(row[h] for h in GNEED);row['完成狀態']=status_of(done)
    out.append(row)
    if not done:LIST.append((pri_g(lv,'draft' if row['日文例句'] else 'index'),'文法',lv,f'{lv}文法',row['教材ID'],'draft' if row['日文例句'] else 'index'))
  return out
def vocab_rows(old,lv):
  out=[]
  for r in old.to_dict('records'):
    row={'教材ID':r['單字ID'],'日文單字':r['單字'],'平假名':r['假名'],'中文意思':r['意思'],'詞性':r['詞性'],'常用搭配詞':r['搭配'],'日文例句':r['例句'],'例句中文翻譯':r['翻譯'],'參考來源':r['來源'],'校對狀態':'未校對'}
    done=all(row[h] for h in VNEED);row['完成狀態']=status_of(done);out.append(row)
    if not done:LIST.append((2 if lv in('N3','N2','N1','商務') else 3,'單字',lv,f'{lv}單字',row['教材ID'],'vocab'))
  return out
GEX={'文法名稱':'〜ものの','中文意思':'雖然…但是…（結果與預期不同）','接續方式':'動詞／い形容詞 普通形、な形容詞＋な、名詞＋である ＋ ものの','後方限制':'後句不接說話者的意志或命令','文法詳解':'承認前句的事實，同時說出與預期相反的結果。語氣偏書面、略正式，常用於報告與評論。',
 '使用情境':'工作報告、評論、書面說明','語感及正式程度':'書面語；口語多用「けど」','日文例句':'[準備|じゅんび]はしたものの、[自信|じしん]がない。\n[資格|しかく]を[取|と]ったものの、まだ[仕事|しごと]は[見|み]つかっていない。\n[買|か]ったものの、[一度|いちど]も[使|つか]っていない。','例句中文翻譯':'雖然準備了，但沒有自信。\n雖然拿到了資格，但還沒找到工作。\n雖然買了，但一次也沒用過。',
 '常見錯誤':'勉強するものの、合格したい。','錯誤修正及原因':'勉強したものの、成績は上がらなかった。（「ものの」後面接與預期不同的事實，不接說話者的意志）','相似文法':'けれども、にもかかわらず','相似文法差異':'けれども＝口語中性；にもかかわらず＝更正式；ものの＝承認事實後轉折，偏書面','參考來源':'原創','完成狀態':'待確認','校對狀態':'未校對','教材ID':'範例'}
VEX={'教材ID':'範例','日文單字':'見落とす','平假名':'みおとす','中文意思':'漏看、看漏','詞性':'動詞','動詞分類':'一類動詞（五段）','自動詞或他動詞':'他動詞','常用搭配詞':'ミスを見落とす／重要な点を見落とす','日文例句':'[大事|だいじ]な[点|てん]を[見落|みお]としてしまった。','例句中文翻譯':'不小心漏看了重要的地方。','相似單字':'見逃す','語感差異':'見落とす＝沒注意到而漏掉；見逃す＝錯過機會或睜一隻眼閉一隻眼','重音':'待查證','參考來源':'原創','完成狀態':'待確認','校對狀態':'未校對'}
GL=dict(dv={'完成狀態':'完成狀態','校對狀態':'校對狀態'})
GINTRO='【怎麼填】黃色＝你要填；藍色＝選填；紫色＝等 AI 補充（留空即可，填好後自動變綠）；灰色＝自動。\n只要提供「文法名稱＋中文意思＋參考來源」，其餘留空，完成狀態選「待AI補充」，再交給 AI。第 5 列是完整範例（不會被匯入）。'
for lv in LV+['商務']:
  old=X.get(f'{lv}文法',X.get('商業文法' if lv=='商務' else '',pd.DataFrame(columns=['文法ID','文法','意思','前方接續','後方限制','詳細解說','例句','翻譯','振假名','錯例與修正','相似文法','來源'])))
  sheet(f'{lv}文法',f'{lv} 文法教材'+('（原「商業文法」）' if lv=='商務' else ''),GINTRO,GC(),gram_rows(old,lv),GEX,GNEED,dict(GL['dv'])).__dict__
VINTRO='【怎麼填】你主要填「日文單字、平假名、中文意思」。詞性、搭配、例句、重音等紫色欄位可留空，交給 AI 補充；無法確認的重音會標「待查證」。第 5 列是完整範例（不會被匯入）。'
for lv in LV+['商務']:
  old=X.get(f'{lv}單字',X.get('商業單字' if lv=='商務' else '',pd.DataFrame(columns=['單字ID','單字','假名','意思','詞性','搭配','例句','翻譯','來源'])))
  sheet(f'{lv}單字',f'{lv} 單字教材'+('（原「商業單字」）' if lv=='商務' else ''),VINTRO,VC,vocab_rows(old,lv),VEX,VNEED,{'詞性':'詞性','動詞分類':'動詞分類','自動詞或他動詞':'自他','完成狀態':'完成狀態','校對狀態':'校對狀態'},color='8A6D3B')
# ---------- 閱讀 ----------
RC=[('教材ID','sys',12,'系統自動產生'),('日文程度','req',10,'下拉選擇'),('文章主題','req',20,'必填。例：日本的咖啡廳'),('日文標題','ai',20,'可留空→AI補充'),('日文正文','ai',50,'可自己寫，也可只給主題。漢字用 [漢字|かな]'),('中文翻譯','ai',40,'繁體中文'),('重點單字','ai',28,'本篇值得學的單字'),('重點文法','ai',28,'本篇值得學的文法'),
 ('句型解析','ai',30,'長句拆解'),('閱讀理解題數','sys',10,'自動：到「閱讀練習」計算'),('內容性質','req',10,'原創／授權／參考來源'),('參考來源','opt',18,'若為授權或參考，請寫來源'),('完成狀態','dd',12,'下拉選擇'),('校對狀態','dd',10,'下拉選擇'),('缺少內容','sys',22,'自動'),('完成度','sys',9,'自動')]
RNEED=['日文標題','日文正文','中文翻譯','重點單字','重點文法','句型解析']
qcount={}
for q in X['閱讀練習'].to_dict('records'):qcount[q['文章ID']]=qcount.get(q['文章ID'],0)+1
rrows=[]
for r in X['閱讀文章'].to_dict('records'):
  row={'教材ID':r['文章ID'],'日文程度':r['程度'],'文章主題':r['標題'],'日文標題':r['標題'],'日文正文':r['正文含振假名'],'中文翻譯':r['中文翻譯'],'重點單字':r['單字解析'],'重點文法':r['文法解析'],'內容性質':'原創' if '原創' in r['來源'] else '參考來源','參考來源':r['來源'],'校對狀態':'未校對'}
  row['完成狀態']=status_of(all(row[h] for h in RNEED));rrows.append(row);LIST.append((1,'閱讀文章',r['程度'],'閱讀文章',r['文章ID'],'read'))
REX={'教材ID':'範例','日文程度':'N5','文章主題':'日本的早餐','日文標題':'[朝|あさ]ごはん','日文正文':'[私|わたし]は[毎朝|まいあさ]、パンを[食|た]べます。[日曜日|にちようび]は[家族|かぞく]とごはんを[作|つく]ります。','中文翻譯':'我每天早上吃麵包。星期天和家人一起做飯。','重點單字':'毎朝（まいあさ）名詞・副詞／作る 動詞','重點文法':'〜ます、〜と（一起）','句型解析':'「家族と〜作ります」＝和家人一起做','內容性質':'原創','完成狀態':'待確認','校對狀態':'未校對'}
ws=sheet('閱讀文章','閱讀文章','【怎麼填】你可以只填「日文程度＋文章主題＋內容性質」，或貼上自己寫的日文正文；其餘交給 AI。每篇文章的理解題請寫在「閱讀練習」表，這裡會自動統計題數（需 3～5 題才算完成）。內容性質請區分：原創／授權／參考來源。',RC,rrows,REX,RNEED,{'日文程度':'程度','內容性質':'內容性質','完成狀態':'完成狀態','校對狀態':'校對狀態'},color='3F6C8C')
# 閱讀理解題數公式與完成度（需 ≥3 題）
L_=ws._meta['L']
for r in range(FIRST,ws._meta['end']+1):
  ws[f'{L_["閱讀理解題數"]}{r}']=f'=IF($B{r}="","",COUNTIF(\'閱讀練習\'!$B$6:$B$2000,$A{r}))'
  base=ws[f'{L_["缺少內容"]}{r}'].value
  ws[f'{L_["缺少內容"]}{r}']=f'=IF($B{r}="","",IF(AND({",".join(L_[h]+str(r)+"<>"+chr(34)*2 for h in RNEED)},{L_["閱讀理解題數"]}{r}>=3),"✓ 齊全",{"&".join("IF("+L_[h]+str(r)+"="+chr(34)*2+","+chr(34)+h+" "+chr(34)+","+chr(34)*2+")" for h in RNEED)}&IF({L_["閱讀理解題數"]}{r}<3,"理解題不足3題","")))'
  ws[f'{L_["完成度"]}{r}']=f'=IF($B{r}="","",ROUND(({"+".join("("+L_[h]+str(r)+"<>"+chr(34)*2+")" for h in RNEED)}+({L_["閱讀理解題數"]}{r}>=3))/7,2))'
# ---------- 會話 ----------
import json,pathlib
_p=pathlib.Path(__file__).resolve().parent.parent/'data'/'ruby_overrides.json';OV=json.loads(_p.read_text('utf8')) if _p.exists() else {}
def conv_rows(name,lv_label):
  out=[]
  for r in X[name].to_dict('records'):
    ja=lines(r['振假名']) or OV.get(r['會話ID']) or lines(r['日文對話']);sp=[]
    for l in lines(r['日文對話']):
      m=re.match(r'^([^：:]+)[：:]',l)
      if m and m.group(1) not in sp:sp.append(m.group(1))
    row={'教材ID':r['會話ID'],'情境名稱':r['情境'],'角色A':sp[0] if sp else '','角色B':sp[1] if len(sp)>1 else '','日文對話':'\n'.join(ja),'中文翻譯':'\n'.join(lines(r['中文翻譯'])),'重點句型':r['語法與敬語'],'互動練習':r['練習'],'校對狀態':'未校對'}
    row['完成狀態']='待AI補充';out.append(row);LIST.append((1,lv_label,'—',lv_label,r['會話ID'],'conv'))
  return out
CEX={'教材ID':'範例','情境名稱':'咖啡廳點餐','適合程度':'N4','場景說明':'在街角咖啡廳向店員點飲料','學習目標':'能自然點餐、詢問內用或外帶','角色A':'店員','角色B':'客人','日文對話':'店員：[店内|てんない]でお[召|め]し[上|あ]がりですか。\n客人：はい、[店内|てんない]でお[願|ねが]いします。','中文翻譯':'店員：請問在店內用餐嗎？\n客人：是的，麻煩內用。','重點單字':'店内、召し上がる','重點句型':'お〜になる／召し上がる（尊敬語）','自然說法':'店内で。','正式說法':'店内でお願いいたします。','常見錯誤':'「食べますか」對客人不夠禮貌','互動練習':'選擇題：客人想外帶，應該怎麼回答？','完成狀態':'待確認','校對狀態':'未校對'}
CI='【怎麼填】你可以只填「情境名稱」（例如：飯店入住、催促客戶回覆），其餘交給 AI 生成完整對話與互動分支。日文對話每句一行，格式「角色：台詞」。第 5 列是範例（不會被匯入）。'
sheet('旅遊會話','旅遊會話',CI,CVC,conv_rows('旅遊會話','旅遊會話'),CEX,CNEED,{'適合程度':'程度','完成狀態':'完成狀態','校對狀態':'校對狀態'},color='5C8A5C')
sheet('商務會話','商務會話',CI,CVC,conv_rows('商務會話','商務會話'),CEX,CNEED,{'適合程度':'程度','完成狀態':'完成狀態','校對狀態':'校對狀態'},color='5C6B8A')
# ---------- 練習 ----------
def look(sheets,col):
  s='""'
  for sh in reversed(sheets):s=f"IFERROR(VLOOKUP($B{{r}},'{sh}'!$A:${col},{ord(col)-64},0),{s})"
  return s
def ex_sheet(name,title,cols,rows,example,refsheets,namecol,dv):
  need=[c[0] for c in cols if c[0] in ('題目','答案','解析')]
  ws=sheet(name,title,'【怎麼填】每題一列。「答案」若有多個可接受答案，用「／」分隔（例：なので／ので）。「解析」可留空交給 AI。批改方式：固定答案＝系統自動批改；人工對照＝看參考答案自評；自由作答＝無法自動批改。',cols,rows,example,need,dv,color='7A5C8A')
  L=ws._meta['L'];nc=L[namecol[0]]
  for r in range(FIRST,ws._meta['end']+1):
    f=look(refsheets,'B').replace('{r}',str(r));ws[f'{nc}{r}']=f'=IF($B{r}="","",{f})'
  return ws
GX=[('題目ID','sys',16,'系統自動產生'),('對應文法ID','req',16,'必填。貼上文法表的教材ID'),('對應文法名稱','sys',18,'自動'),('程度','req',9,'下拉選擇'),('題型','req',10,'下拉選擇'),('題目','req',40,'填空處用（　）'),('答案','req',20,'多個答案用「／」分隔'),('批改方式','dd',11,'下拉選擇'),('解析','ai',34,'為什麼這樣答；可留空→AI補充'),('完成狀態','dd',12,'下拉選擇'),('校對狀態','dd',10,'下拉選擇'),('缺少內容','sys',14,'自動'),('完成度','sys',9,'自動')]
grows=[{'教材ID':'','題目ID':r['題目ID'],'對應文法ID':r['文法ID'],'程度':r['程度'],'題型':r['題型'],'題目':r['題目'],'答案':r['答案'],'批改方式':r['批改模式'],'解析':r['解析'],'完成狀態':'待確認' if r['解析'] else '待AI補充','校對狀態':'未校對'} for r in X['文法練習'].to_dict('records')]
GXEX={'題目ID':'範例','對應文法ID':'G-N3-SRC-018','程度':'N3','題型':'填空','題目':'知っている（　）、教えてくれない。','答案':'くせに','批改方式':'固定答案','解析':'帶責備語氣的「明明…卻…」','完成狀態':'待確認','校對狀態':'未校對'}
def fixid(cols):  # 練習表第一欄名稱為「題目ID」
  return cols
ex_sheet('文法練習','文法練習題',GX,grows,GXEX,[f'{l}文法' for l in LV+['商務']],['對應文法名稱'],{'程度':'程度','題型':'題型','批改方式':'批改方式','完成狀態':'完成狀態','校對狀態':'校對狀態'})
VX=[('題目ID','sys',20,'系統自動產生'),('對應單字ID','req',18,'必填。貼上單字表的教材ID'),('對應單字名稱','sys',16,'自動'),('程度','req',9,'下拉選擇'),('題型','req',10,'下拉選擇'),('題目','req',36,'題目文字'),('答案','req',16,'多個答案用「／」分隔'),('解析','ai',30,'可留空→AI補充'),('完成狀態','dd',12,'下拉選擇'),('校對狀態','dd',10,'下拉選擇'),('缺少內容','sys',14,'自動'),('完成度','sys',9,'自動')]
vrows=[{'題目ID':r['題目ID'],'對應單字ID':r['單字ID'],'程度':r['程度'],'題型':r['題型'],'題目':r['題目'],'答案':r['答案'],'解析':r['解析'],'完成狀態':'待確認' if r['解析'] else '待AI補充','校對狀態':'未校對'} for r in X['單字練習'].to_dict('records')]
ex_sheet('單字練習','單字練習題',VX,vrows,{'題目ID':'範例','對應單字ID':'V-N5-03-001','程度':'N5','題型':'單字讀音','題目':'「足」的平假名為何？','答案':'あし','解析':'「足」意為「腳」','完成狀態':'待確認','校對狀態':'未校對'},[f'{l}單字' for l in LV+['商務']],['對應單字名稱'],{'程度':'程度','題型':'題型','完成狀態':'完成狀態','校對狀態':'校對狀態'})
RX=[('題目ID','sys',14,'系統自動產生'),('對應文章ID','req',14,'必填。貼上閱讀文章的教材ID'),('對應文章標題','sys',20,'自動'),('題目','req',40,'閱讀理解題'),('答案','req',24,'正確答案'),('解析','ai',34,'可留空→AI補充'),('完成狀態','dd',12,'下拉選擇'),('校對狀態','dd',10,'下拉選擇'),('缺少內容','sys',14,'自動'),('完成度','sys',9,'自動')]
rrows2=[{'題目ID':r['題目ID'],'對應文章ID':r['文章ID'],'題目':r['題目'],'答案':r['答案'],'解析':r['解析'],'完成狀態':'待確認' if r['解析'] else '待AI補充','校對狀態':'未校對'} for r in X['閱讀練習'].to_dict('records')]
ex_sheet('閱讀練習','閱讀理解練習題',RX,rrows2,{'題目ID':'範例','對應文章ID':'R-001','題目':'日曜日は誰と行きますか。','答案':'友達','解析':'星期日與朋友同行。','完成狀態':'待確認','校對狀態':'未校對'},['閱讀文章'],['對應文章標題'],{'完成狀態':'完成狀態','校對狀態':'校對狀態'})
# 閱讀練習：標題欄用 閱讀文章!C（日文標題欄是 D）→ 改查「日文標題」
wr=wb['閱讀練習'];Lr=wr._meta['L']
for r in range(FIRST,wr._meta['end']+1):wr[f'{Lr["對應文章標題"]}{r}']=f'=IF($B{r}="","",IFERROR(VLOOKUP($B{r},\'閱讀文章\'!$A:$D,4,0),""))'
PX=[('題目ID','sys',14,'系統自動產生'),('程度','req',9,'下拉選擇'),('能力類型','req',10,'單字／文法／閱讀／情境'),('題目','req',40,'一題一列'),('選項A','req',16,'必填'),('選項B','req',16,'必填'),('選項C','opt',16,'選填'),('選項D','opt',16,'選填'),('正確答案','req',9,'填 A／B／C／D'),('解析','ai',30,'可留空→AI補充'),('完成狀態','dd',12,'下拉選擇'),('校對狀態','dd',10,'下拉選擇'),('缺少內容','sys',14,'自動'),('完成度','sys',9,'自動')]
sheet('程度診斷題庫','程度診斷題庫（人工校對的選擇題）','【怎麼填】這裡放你親自校對過、答案唯一的診斷題。網站目前會從練習題自動出題；之後可改為優先使用這張表。每題只能有一個正確答案。',PX,[],{'題目ID':'範例','程度':'N3','能力類型':'文法','題目':'知っている（　）、教えてくれない。','選項A':'くせに','選項B':'ために','選項C':'ように','選項D':'ばかり','正確答案':'A','解析':'帶責備語氣的「明明…卻…」','完成狀態':'待確認','校對狀態':'未校對'},['題目','選項A','選項B','正確答案','解析'],{'程度':'程度','能力類型':'能力類型','完成狀態':'完成狀態','校對狀態':'校對狀態'},color='7A5C8A')
# ---------- 原始教材匯入區 ----------
RW=[('編號','sys',8,'自動'),('教材類型','req',14,'下拉選擇'),('程度','req',9,'下拉選擇'),('原始內容','req',60,'直接貼上。單字：每行「日文單字｜平假名｜中文意思」；文法：每行「文法名稱｜中文意思」；其餘貼文字或網址'),('參考來源','opt',24,'網址或書名'),('補充需求','opt',26,'例：請補例句與相似文法'),('處理狀態','dd',10,'預設「待處理」'),('處理說明','sys',30,'AI／工具處理後自動寫入')]
ws=sheet('原始教材匯入區','原始教材匯入區（大量貼上）','【怎麼用】把你收集的原始資料整批貼在這裡，一列＝一批。處理狀態維持「待處理」。交給 AI 後，系統會去重、分類並寫入對應的正式工作表，這裡會顯示處理結果。\n單字／文法清單可一列貼很多行；日文筆記、網址、閱讀／會話情境則由 AI 讀取後再建立。',RW,[],{'教材類型':'單字清單','程度':'N3','原始內容':'見落とす｜みおとす｜漏看\n引き受ける｜ひきうける｜承擔、接下','參考來源':'自己整理','補充需求':'請補詞性、例句、搭配','處理狀態':'待處理','編號':'範例'},(),{'教材類型':'原始類型','程度':'程度','處理狀態':'處理狀態'},color='B5651D')
for r in range(FIRST,ws._meta['end']+1):ws[f'A{r}']=None
ws.auto_filter.ref=f'A4:H{ws._meta["end"]}'
# ---------- 來源管理 ----------
srows=[{'來源ID':r['來源ID'],'程度':r['程度'],'類型':r['類型'],'網址':r['網址'],'範圍':r['範圍'],'授權狀態':'僅供參考（不轉載）'} for r in X['來源管理'].to_dict('records')]
SC=[('來源ID','sys',14,'自動'),('程度','req',9,'下拉選擇'),('類型','req',10,'文法／單字…'),('網址','req',50,'來源網址'),('範圍','opt',30,'已讀範圍'),('授權狀態','dd',16,'下拉選擇：原創／已授權／僅供參考／待確認')]
wsrc=sheet('教材來源管理','教材來源管理','【怎麼填】每個參考來源一列，請標明授權狀態。標為「僅供參考（不轉載）」的來源，只用來核對事實，不會把原文搬進教材。',SC,srows,{'來源ID':'範例','程度':'N3','類型':'文法','網址':'https://example.com','範圍':'N3 分類頁','授權狀態':'待確認'},(),{'程度':'程度','授權狀態':'授權狀態'},color='555555')
for r in range(FIRST,wsrc._meta['end']+1):wsrc[f'B{r}'].value=wsrc[f'B{r}'].value  # keep
# ---------- 待補資料清單 ----------
SHEETINFO={'文法':lambda lv:(f'{lv}文法','B','R'),'單字':lambda lv:(f'{lv}單字','B','Q')}
hint={'index':'只要補「接續方式以外」的內容前，先確認文法名稱與中文意思；完成狀態選「待AI補充」後交給 AI 補寫詳解、例句、相似文法與練習題。','draft':'已有例句，缺少其他內容；請確認例句後交給 AI 補充詳解、常見錯誤與相似文法。','vocab':'單字、平假名、中文已有；詞性、搭配、例句等請交給 AI 補充（完成狀態選「待AI補充」）。','read':'請補足缺少的欄位，或只提供主題交給 AI 擴寫；理解題需 3～5 題。','conv':'請補足場景、學習目標、重點句型與互動練習，或只提供情境交給 AI 生成。'}
pl=wb.create_sheet('待補資料清單',2);pl.sheet_properties.tabColor='C0392B'
PH=['優先順序','教材類型','日文程度','教材名稱','目前缺少的內容','建議補充方式','對應工作表','跳轉連結','處理狀態','教材ID']
pl.merge_cells('A1:J1');put(pl,1,1,'待補資料清單',bold=True,size=15,color='FFFFFF',fill='C0392B',h='left');pl.row_dimensions[1].height=28
pl.merge_cells('A2:J2');put(pl,2,1,'【怎麼用】這張表會列出所有還缺內容的教材。到「教材名稱」對應的工作表補資料，補完後「目前缺少的內容」會自動變成「✓ 齊全」、處理狀態變「已完成」。新增資料後，請讓 AI 重新整理清單（會新增新的待補項目）。可用篩選依優先順序、類型、程度查看。優先順序：1＝最優先，3＝可稍後。',fill='F7F4EA');pl.row_dimensions[2].height=60
for i,h in enumerate(PH,1):put(pl,4,i,h,bold=True,fill=GRY,h='center')
for i,w in enumerate([8,10,9,26,30,44,14,22,10,18],1):pl.column_dimensions[CL(i)].width=w
col={'文法':('B','R'),'單字':('B','Q'),'閱讀文章':('C','O'),'旅遊會話':('B','R'),'商務會話':('B','R')}
LIST.sort(key=lambda t:(t[0],{'閱讀文章':0,'旅遊會話':1,'商務會話':2,'文法':3,'單字':4}[t[1]],LV.index(t[2]) if t[2] in LV else 9,t[4]))
r=5
GAPS=[('閱讀文章',lv,10) for lv in LV]+[('旅遊會話','—',12),('商務會話','—',15)]
for typ,lv,tg in GAPS:
  sh=typ;lvc=f'COUNTIF(\'閱讀文章\'!$B$6:$B$2000,"{lv}")' if typ=='閱讀文章' else f"COUNTA('{sh}'!$B$6:$B$2000)"
  put(pl,r,1,1);put(pl,r,2,typ);put(pl,r,3,lv);put(pl,r,4,f'{typ}數量'+('' if lv=='—' else f'（{lv}）'))
  pl[f'E{r}']=f'="目前 "&{lvc}&" 個，目標 {tg} 個"';put(pl,r,6,'補充新的'+typ+'（只提供主題或情境即可，交給 AI 生成完整內容）')
  put(pl,r,7,sh);pl[f'H{r}']=f'=HYPERLINK("#\'{sh}\'!A1","前往 {sh}")';pl[f'I{r}']=f'=IF({lvc}>={tg},"已完成","待補")';put(pl,r,10,'（數量缺口）');r+=1
for pr,typ,lv,sh,iid,kind in LIST:
  c1,c2=col[typ];shn=sh
  mt=f"MATCH($J{r},'{shn}'!$A:$A,0)"
  put(pl,r,1,pr);put(pl,r,2,typ);put(pl,r,3,lv)
  pl[f'D{r}']=f"=IFERROR(INDEX('{shn}'!${c1}:${c1},{mt}),\"（已移動或刪除）\")";pl[f'E{r}']=f"=IFERROR(INDEX('{shn}'!${c2}:${c2},{mt}),\"\")"
  put(pl,r,6,hint[kind]);put(pl,r,7,shn);pl[f'H{r}']=f'=IFERROR(HYPERLINK("#\'{shn}\'!"&"{c1}"&{mt},"前往 {shn}"),"")';pl[f'I{r}']=f'=IF(E{r}="✓ 齊全","已完成","待補")';put(pl,r,10,iid,fill=GRY);r+=1
LASTPL=r-1
for rr in range(5,LASTPL+1):
  for c in range(1,11):
    x=pl.cell(rr,c);x.font=Font(name=FONT,color='0563C1' if c==8 else None,underline='single' if c==8 else None);x.alignment=Alignment(wrap_text=True,vertical='top');x.border=BD
pl.conditional_formatting.add(f'A5:J5000',FormulaRule(formula=['$I5="已完成"'],fill=F(GRN)))
pl.auto_filter.ref=f'A4:J{LASTPL}';pl.freeze_panes='E5'
# ---------- 首頁 ----------
hp=wb.create_sheet('教材管理首頁',0);hp.sheet_properties.tabColor='1F5F5B'
hp.merge_cells('A1:K1');put(hp,1,1,'ことば日和｜教材管理首頁',bold=True,size=18,color='FFFFFF',fill='1F5F5B',h='left');hp.row_dimensions[1].height=34
hp.merge_cells('A2:K2');put(hp,2,2-1,'這裡的數字會自動更新。補完資料後回到這裡看進度；點下方藍色連結可直接前往各工作表。',fill='F7F4EA');hp.row_dimensions[2].height=30
H1=['程度','文法數','詳解完成','缺少詳解','文法完成率','單字數','缺少例句','單字完成率','閱讀文章','文法練習','單字練習']
for i,h in enumerate(H1,1):put(hp,4,i,h,bold=True,fill=GRY,h='center');hp.column_dimensions[CL(i)].width=13
rg=lambda sh,c:f"'{sh}'!{c}6:{c}2000"
for k,lv in enumerate(LV+['商務']):
  r=5+k;g=f'{lv}文法';v=f'{lv}單字'
  put(hp,r,1,lv,bold=True)
  hp[f'B{r}']=f'=COUNTA({rg(g,"B")})';hp[f'C{r}']=f'=COUNTIF({rg(g,"S")},1)';hp[f'D{r}']=f'=B{r}-C{r}';hp[f'E{r}']=f'=IF(B{r}=0,"—",C{r}/B{r})'
  hp[f'F{r}']=f'=COUNTA({rg(v,"B")})';hp[f'G{r}']=f'=COUNTIFS({rg(v,"B")},"<>",{rg(v,"I")},"")';hp[f'H{r}']=f'=IF(F{r}=0,"—",COUNTIF({rg(v,"R")},1)/F{r})'
  hp[f'I{r}']='=COUNTIF('+rg('閱讀文章','B')+f',"{lv}")' if lv!='商務' else 0
  hp[f'J{r}']=f'=COUNTIF({rg("文法練習","D")},"{lv}")';hp[f'K{r}']=f'=COUNTIF({rg("單字練習","D")},"{lv}")'
  for c in 'EH':hp[f'{c}{r}'].number_format='0%'
t=11;put(hp,t,1,'合計',bold=True,fill=GRN)
for c in 'BCDFGIJK':hp[f'{c}{t}']=f'=SUM({c}5:{c}10)'
hp[f'E{t}']=f'=IF(B{t}=0,"—",C{t}/B{t})';hp[f'H{t}']=f'=IF(F{t}=0,"—",SUMPRODUCT(F5:F10,IF(ISNUMBER(H5:H10),H5:H10,0))/F{t})'
hp[f'H{t}']='=IF(F11=0,"—",('+'+'.join(f"COUNTIF({rg(l+'單字','R')},1)" for l in LV+['商務'])+')/F11)'
for c in 'EH':hp[f'{c}{t}'].number_format='0%'
H2=['其他教材','數量','已完成（完成度100%）','完成率']
for i,h in enumerate(H2,1):put(hp,13,i,h,bold=True,fill=GRY,h='center')
oth=[('閱讀文章','閱讀文章','P'),('旅遊會話','旅遊會話','S'),('商務會話','商務會話','S'),('閱讀練習題','閱讀練習','J')]
for k,(lab,sh,pc) in enumerate(oth):
  r=14+k;put(hp,r,1,lab,bold=True);hp[f'B{r}']=f'=COUNTA({rg(sh,"B")})';hp[f'C{r}']=f'=COUNTIF({rg(sh,pc)},1)' ;hp[f'D{r}']=f'=IF(B{r}=0,"—",C{r}/B{r})';hp[f'D{r}'].number_format='0%'
hp['A18']='練習題總數';hp['B18']='=J11+K11+B17';hp['A18'].font=Font(name=FONT,bold=True)
hp['A19']='待校對教材總數';hp['B19']='='+'+'.join(f'COUNTIF({rg(sh,c)},"未校對")' for sh,c in [(f'{l}文法','Q') for l in LV+['商務']]+[(f'{l}單字','P') for l in LV+['商務']]+[('閱讀文章','N'),('旅遊會話','Q'),('商務會話','Q')])
hp['A20']='待補資料項目數';hp['B20']=f"=COUNTIF('待補資料清單'!I5:I5000,\"待補\")";hp['A21']='待補清單已完成';hp['B21']=f"=COUNTIF('待補資料清單'!I5:I5000,\"已完成\")"
for r in range(18,22):hp[f'A{r}'].font=Font(name=FONT,bold=True)
put(hp,23,1,'快速前往',bold=True,fill=GRY)
links=['使用說明','待補資料清單']+[f'{l}文法' for l in LV+['商務']]+[f'{l}單字' for l in LV+['商務']]+['閱讀文章','文法練習','單字練習','閱讀練習','程度診斷題庫','旅遊會話','商務會話','原始教材匯入區','教材來源管理']
for k,s in enumerate(links):
  r=24+k//4;c=1+k%4*2+ (0)
  x=hp.cell(r,1+k%4*2+0 if False else 1+(k%4)*2);hp.cell(r,1+(k%4)*2).value=f'=HYPERLINK("#\'{s}\'!A1","→ {s}")';hp.cell(r,1+(k%4)*2).font=Font(name=FONT,color='0563C1',underline='single')
for r in list(range(5,12))+list(range(14,22)):
  for c in range(1,12):
    x=hp.cell(r,c);x.border=BD
    if x.font.name!=FONT or not x.font.bold:x.font=Font(name=FONT,bold=x.font.bold)
hp.column_dimensions['A'].width=18;hp.column_dimensions['C'].width=20
hp.conditional_formatting.add('E5:E11',FormulaRule(formula=['AND(ISNUMBER(E5),E5>=1)'],fill=F(GRN)));hp.conditional_formatting.add('H5:H11',FormulaRule(formula=['AND(ISNUMBER(H5),H5>=1)'],fill=F(GRN)))
hp.conditional_formatting.add('D5:D11',FormulaRule(formula=['D5>0'],fill=F(PUR)));hp.conditional_formatting.add('G5:G11',FormulaRule(formula=['G5>0'],fill=F(PUR)))
# ---------- 使用說明 ----------
ug=wb.create_sheet('使用說明',1);ug.sheet_properties.tabColor='1F5F5B';ug.column_dimensions['A'].width=22;ug.column_dimensions['B'].width=100
ug.merge_cells('A1:B1');put(ug,1,1,'使用說明（請先看這裡）',bold=True,size=15,color='FFFFFF',fill='1F5F5B',h='left')
G=[('顏色代表什麼',''),('　淺黃','需要你填寫的必填欄位'),('　淺藍','選填欄位（有就填，沒有可空白）'),('　淺紫','等待 AI 補充；留空即可，填入後自動變綠'),('　淺綠','已完成'),('　淺紅','資料有誤或需要確認（完成狀態選「資料有誤」，整列變紅）'),('　灰色','系統欄位，自動產生，請勿修改'),
('每個工作表的結構','第 1 列標題、第 2 列說明、第 3 列欄位提示、第 4 列欄位名稱、第 5 列「完整範例」（不會被匯入）、第 6 列起才是真正的教材。往下直接新增一列即可，不用複製公式。'),
('你最常做的 3 件事',''),('　① 只提供名稱','在對應程度的文法／單字表新增一列：只填「文法名稱＋中文意思」或「單字＋平假名＋中文」，完成狀態選「待AI補充」。'),
('　② 大量貼上','把收集到的單字清單、文法清單、筆記、網址貼到「原始教材匯入區」，處理狀態維持「待處理」。'),('　③ 看進度','到「教材管理首頁」看數字；到「待補資料清單」看還缺什麼，點「跳轉連結」直接前往。'),
('完成狀態的意思','待AI補充＝缺內容，等 AI 補；待確認＝內容齊全，等你確認；已完成＝你確認過；資料有誤＝需要修正。'),
('校對狀態','未校對／已校對。只有你確認過內容正確，才改成「已校對」。'),
('教材ID','「教材ID」欄由系統管理：舊教材的 ID 完全沿用（學習紀錄不會遺失）；你新增的列留空，AI／工具匯入時會自動編號。請不要手動改 ID，也不要把同一列移到別的程度表而不告訴 AI。'),
('日文例句與振假名','日文漢字可直接寫成 [漢字|かな]，例如 [日本語|にほんご]。沒寫也可以，AI 會補。多個例句請在同一格內 Alt+Enter 換行，翻譯要同行數、同順序。'),
('閱讀理解題','寫在「閱讀練習」表（一題一列，用「對應文章ID」連到文章）。文章表會自動統計題數，需 3～5 題才算完成。'),
('怎麼交給 AI 更新網站','1. 儲存 Excel。　2. 把檔案傳給 AI，說「請更新教材」。　3. AI 會：讀取新增／修改、檢查重複與缺漏、補內容、編號、產生網站資料，並給你一份「新增／修改／未完成」報告。　4. 把 AI 回傳的「_已更新.xlsx」當作新的主檔繼續使用，並把更新後的網站檔案放到 GitHub。你的學習紀錄不受影響。'),
('不要做的事','不要改欄位名稱、不要刪除第 4 列、不要合併儲存格、不要在資料區插入空白列。'),
('對照資料','「系統_欄位對照」說明舊欄位搬到哪裡；「系統_ID對照」說明教材ID規則。')]
for i,(a,b) in enumerate(G,3):
  put(ug,i,1,a,bold=not a.startswith('　'),fill={'　淺黃':YEL,'　淺藍':BLU,'　淺紫':PUR,'　淺綠':GRN,'　淺紅':RED,'　灰色':GRY}.get(a));put(ug,i,2,b)
# ---------- 系統頁 ----------
def dump(name,df,note=None,tab='999999'):
  w=wb.create_sheet(name);w.sheet_properties.tabColor=tab;r0=1
  if note:put(w,1,1,note,bold=True);r0=3
  for j,c in enumerate(df.columns,1):put(w,r0,j,c,bold=True,fill=GRY);w.column_dimensions[CL(j)].width=22
  for i,row in enumerate(df.itertuples(index=False),r0+1):
    for j,v in enumerate(row,1):put(w,i,j,v,wrap=False)
  w.freeze_panes=f'A{r0+1}';return w
MAP=pd.DataFrame([
 ('N?文法','文法ID','教材ID','原樣沿用'),('N?文法','文法','文法名稱',''),('N?文法','意思','中文意思',''),('N?文法','前方接續','接續方式',''),('N?文法','後方限制','後方限制','保留（新增選填欄位）'),('N?文法','詳細解說','文法詳解',''),
 ('N?文法','例句＋振假名','日文例句','有振假名時存放含 [漢字|かな] 的版本；沒有則存原句'),('N?文法','翻譯','例句中文翻譯',''),('N?文法','錯例與修正','常見錯誤＋錯誤修正及原因','「✕ 錯 → ○ 對（原因）」自動拆成兩欄'),('N?文法','相似文法','相似文法',''),('N?文法','（無）','使用情境／語感及正式程度／相似文法差異','新增欄位，待 AI 補充'),('N?文法','來源／狀態','參考來源／完成狀態＋校對狀態','狀態拆成兩欄'),
 ('N?單字','單字ID／單字／假名／意思','教材ID／日文單字／平假名／中文意思',''),('N?單字','搭配／例句／翻譯','常用搭配詞／日文例句／例句中文翻譯',''),('N?單字','（無）','動詞分類／自動詞或他動詞／相似單字／語感差異／重音','新增欄位，待 AI 補充；重音未確認請寫「待查證」'),
 ('閱讀文章','標題','日文標題＋文章主題','主題先沿用標題'),('閱讀文章','正文含振假名','日文正文',''),('閱讀文章','單字解析／文法解析','重點單字／重點文法',''),('閱讀練習','整張表','閱讀練習','不變（題數會自動統計到閱讀文章）'),
 ('旅遊會話／商務會話','情境／日文對話／振假名','情境名稱／日文對話','含振假名的版本優先存入日文對話'),('旅遊會話／商務會話','語法與敬語／練習','重點句型／互動練習',''),('文法練習／單字練習','批改模式','批改方式','值不變'),
 ('商業文法／商業單字','整張表','商務文法／商務單字','改名；內容不變'),('來源管理','整張表','教材來源管理','新增「授權狀態」'),('學習設定','整張表','系統_學習設定','原樣保留'),('舊版日常草稿／舊版商務草稿','整張表','系統_舊版日常草稿／系統_舊版商務草稿','原樣保留'),('文法來源索引／單字來源核對／單字分類覆蓋','整張表','系統_文法來源索引等','原樣保留（供核對來源用）')],columns=['舊工作表','舊欄位','新工作表／新欄位','說明'])
dump('系統_欄位對照',MAP,'新舊欄位對照（舊版 V3／V4 → 新版）')
IDR=pd.DataFrame([('文法','G001～G090、G-N?-SRC-###','原樣沿用','新增：G-程度-U###（例：G-N3-U001）'),('單字','V001…、V-N5-03-001 等','原樣沿用','新增：V-程度-U####'),('練習題','Q001-1、Q-V-N5-03-001、RQ-001','原樣沿用','新增：Q-U####'),('閱讀文章','R-001','原樣沿用','新增：R-U###'),('旅遊會話','TR-001','原樣沿用','新增：TR-U###'),('商務會話','BZ-001','原樣沿用','新增：BZ-U###'),
 ('學習紀錄','網站 localStorage（kotoba7）以教材ID記錄','因 ID 不變，所有學習進度、收藏、錯題完全相容','刪除教材時請改完成狀態而非刪列，以免紀錄找不到教材')],columns=['教材類型','既有ID格式','新版處理','新增教材的ID規則'])
dump('系統_ID對照',IDR,'教材ID規則與相容性')
dump('系統_學習設定',X['學習設定'],'網站預設學習設定（原學習設定）');dump('系統_學習紀錄範本',X['學習紀錄'],'學習紀錄欄位（原學習紀錄，網站實際紀錄存在使用者瀏覽器）')
dump('系統_文法來源索引',X['文法來源索引']);dump('系統_單字來源核對',X['單字來源核對']);dump('系統_單字分類覆蓋',X['單字分類覆蓋']);dump('系統_舊版日常草稿',X['舊版日常草稿']);dump('系統_舊版商務草稿',X['舊版商務草稿']);dump('系統_舊版匯入報告',X['V3匯入報告']);dump('系統_舊版使用說明',X['使用說明'],'舊版使用說明（保留參考）')
order=['教材管理首頁','使用說明','待補資料清單']+[f'{l}文法' for l in LV+['商務']]+[f'{l}單字' for l in LV+['商務']]+['閱讀文章','文法練習','單字練習','閱讀練習','程度診斷題庫','旅遊會話','商務會話','原始教材匯入區','教材來源管理']
rest=[s for s in wb.sheetnames if s not in order]
wb._sheets=[wb[s] for s in order+rest]
wb.active=0;wb.save(OUT);print('saved',OUT,len(wb.sheetnames),'sheets;待補',len(LIST)+len(GAPS))
