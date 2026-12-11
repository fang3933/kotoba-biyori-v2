#!/usr/bin/env python3
"""ことば日和 KOTOBA BIYORI — 教材資料庫工具

用法（在 repo 根目錄執行）:
  python tools/kb.py check            # 全面檢查正式資料庫，輸出 reports/content-report.md
  python tools/kb.py furigana         # 為待驗證區缺振假名的漢字自動補上（標記為需校對）
  python tools/kb.py exercises        # 為缺練習題的單字自動產生讀音題、答案與解析
  python tools/kb.py promote          # 待驗證區 → 檢查 → 通過者併入正式資料庫
  python tools/kb.py build            # 把正式資料庫寫回 index.html（網站）
  python tools/kb.py check-sources    # 檢查資料來源網址是否仍有效（需網路）
  python tools/kb.py update           # = furigana + exercises + promote + check + build（排程使用）

資料檔：data/lessons.json（90 天文法課）、data/vocab.json（單字）、data/business.json（商務句）
待驗證區：data/staging/*.json；合併後移至 data/staging/merged/，被退回的項目寫入 data/staging/rejected/
"""
from __future__ import annotations

import argparse
import datetime
import hashlib
import json
import pathlib
import re
import sys
import unicodedata
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
STAGING = DATA / "staging"
MERGED = STAGING / "merged"
REJECTED = STAGING / "rejected"
REPORTS = ROOT / "reports"
INDEX = ROOT / "index.html"

KINDS = {"lesson": "lessons.json", "vocab": "vocab.json", "business": "business.json", "reading": "reading.json"}
PREFIX = {"lesson": "L", "vocab": "V", "business": "B", "reading": "R"}
LEVELS = ["N5", "N4", "N3", "N2", "N1", "商業"]
REVIEW_STATES = ["legacy", "draft", "auto_checked", "needs_review", "human_reviewed"]
TODAY = datetime.date.today().isoformat()

KANJI = re.compile(r"[㐀-䶿一-鿿豈-﫿々〆ヶ]")
RUBY = re.compile(r"\[([^\]|]+)\|([^\]]+)\]")
KANA_ONLY = re.compile(r"^[぀-ゟ゠-ヿー・ 　]+$")

# 需要振假名的欄位（以 [漢字|かな] 標記）
RUBY_FIELDS = {
    "lesson": ["title", "example", "wrong", "correct", "question", "options"],
    "vocab": ["example"],
    "business": ["answer"],
    "reading": ["title", "passage"],
}
REQUIRED = {
    "lesson": ["id", "day", "level", "title", "meaning", "before", "after", "usage", "example",
               "translation", "wrong", "correct", "reason", "question", "options", "answer"],
    "vocab": ["id", "word", "reading", "meaning", "pos", "level"],
    "business": ["id", "prompt", "answer", "level"],
    "reading": ["id", "level", "title", "passage", "translation", "questions"],
}
META_REQUIRED = ["version", "created", "updated", "review_status", "level_basis", "sources", "license"]


# ---------------------------------------------------------------- helpers
def jload(p: pathlib.Path):
    return json.loads(p.read_text("utf-8"))


def jdump(p: pathlib.Path, obj):
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(obj, ensure_ascii=False, indent=1) + "\n", "utf-8")


def load(kind):
    return jload(DATA / KINDS[kind])


def save(kind, db):
    db["meta"]["updated"] = TODAY
    db["meta"]["count"] = len(db["items"])
    jdump(DATA / KINDS[kind], db)


def config():
    return jload(DATA / "config.json")


def plain(t: str) -> str:
    return RUBY.sub(r"\1", t or "")


def norm(t: str) -> str:
    t = unicodedata.normalize("NFKC", plain(str(t or "")))
    return re.sub(r"[\s。、！？,.!?「」『』（）()…・〜~]", "", t)


def kata2hira(s: str) -> str:
    return "".join(chr(ord(c) - 0x60) if "ァ" <= c <= "ヶ" else c for c in s)


def item_hash(it) -> str:
    core = {k: v for k, v in it.items() if k not in ("version", "updated", "review_status")}
    return hashlib.sha1(json.dumps(core, ensure_ascii=False, sort_keys=True).encode()).hexdigest()[:10]


def ruby_texts(kind, it):
    for f in RUBY_FIELDS[kind]:
        v = it.get(f)
        if isinstance(v, list):
            for i, x in enumerate(v):
                yield f"{f}[{i}]", x
        elif v:
            yield f, v


def dedupe_key(kind, it):
    if kind == "vocab":
        return ("vocab", norm(it.get("word")), kata2hira(norm(it.get("reading"))))
    if kind == "lesson":
        return ("lesson", norm(it.get("title")), norm(it.get("example")))
    if kind == "reading":
        return ("reading", norm(it.get("passage"))[:80])
    return ("business", norm(it.get("answer")))


# ---------------------------------------------------------------- tagger / dictionary (optional deps)
_tagger = None
_jam = None


def tagger():
    global _tagger
    if _tagger is None:
        import fugashi  # pip install fugashi unidic-lite
        _tagger = fugashi.Tagger()
    return _tagger


def jamdict():
    global _jam
    if _jam is None:
        try:
            from jamdict import Jamdict  # pip install jamdict jamdict-data
            _jam = Jamdict()
            _jam.lookup("日本")
        except Exception as e:  # noqa
            print(f"[warn] JMdict 無法使用，略過讀音校驗：{e}", file=sys.stderr)
            _jam = False
    return _jam


def jmdict_readings(word: str):
    jam = jamdict()
    if not jam:
        return None
    res = jam.lookup(word, strict_lookup=True)
    out = set()
    for e in res.entries:
        if any(k.text == word for k in e.kanji_forms) or any(k.text == word for k in e.kana_forms):
            out.update(kata2hira(k.text) for k in e.kana_forms)
    return out


# ---------------------------------------------------------------- furigana
def _ruby_token(surf: str, kana: str) -> str:
    rd = kata2hira(kana)
    head = tail = ""
    s = surf
    while s and rd and s[-1] == rd[-1] and not KANJI.match(s[-1]):
        tail = s[-1] + tail
        s, rd = s[:-1], rd[:-1]
    while s and rd and s[0] == rd[0] and not KANJI.match(s[0]):
        head += s[0]
        s, rd = s[1:], rd[1:]
    if not s or not rd:
        return surf
    return f"{head}[{s}|{rd}]{tail}"


def add_furigana(text: str):
    """為 ruby 標記外的漢字補上振假名。回傳 (新字串, 是否有修改, 無法處理的字)。逐行處理以保留換行。"""
    if "\n" in text:
        parts = [_add_furigana_line(t) for t in text.split("\n")]
        return "\n".join(p[0] for p in parts), any(p[1] for p in parts), [f for p in parts for f in p[2]]
    return _add_furigana_line(text)


def _add_furigana_line(text: str):
    out, pos, changed, failed = [], 0, False, []
    for m in list(RUBY.finditer(text)) + [None]:
        seg = text[pos:m.start()] if m else text[pos:]
        if KANJI.search(seg):
            for w in tagger()(seg):
                kana = getattr(w.feature, "kana", None)
                if KANJI.search(w.surface) and kana and kana != "*":
                    out.append(_ruby_token(w.surface, kana))
                    changed = True
                else:
                    if KANJI.search(w.surface):
                        failed.append(w.surface)
                    out.append(w.surface)
        else:
            out.append(seg)
        if m:
            out.append(m.group(0))
            pos = m.end()
    return "".join(out), changed, failed


# ---------------------------------------------------------------- exercises
DAKU = dict(zip("かきくけこさしすせそたちつてとはひふへほ", "がぎぐげござじずぜぞだぢづでどばびぶべぼ"))
DAKU.update({v: k for k, v in list(DAKU.items())})
O_ROW = set("おこそとのほもよろごぞどぼぽょ")


def reading_distractors(rd: str, pool: list[str], seed: str, n=3):
    cands = []
    for i, c in enumerate(rd):
        if c in DAKU:
            cands.append(rd[:i] + DAKU[c] + rd[i + 1:])
        if c in O_ROW and (i + 1 >= len(rd) or rd[i + 1] != "う"):
            cands.append(rd[:i + 1] + "う" + rd[i + 1:])
        if c == "う" and i > 0 and rd[i - 1] in O_ROW:
            cands.append(rd[:i] + rd[i + 1:])
        if c == "っ":
            cands.append(rd[:i] + rd[i + 1:])
        if 0 < i < len(rd) - 1 and c in "かきくけこさしすせそたちつてとぱぴぷぺぽ" and rd[i - 1] != "っ":
            cands.append(rd[:i] + "っ" + rd[i:])
    h = int(hashlib.md5(seed.encode()).hexdigest(), 16)
    uniq = []
    for c in cands:
        if c != rd and c not in uniq:
            uniq.append(c)
    uniq.sort(key=lambda x: hashlib.md5((seed + x).encode()).hexdigest())
    out = uniq[:n]
    others = sorted({p for p in pool if p != rd and p not in out}, key=lambda x: hashlib.md5((seed + x).encode()).hexdigest())
    out += others[: n - len(out)]
    return out, h


def make_vocab_exercise(it, pool, meanings=()):
    if not KANJI.search(it["word"]):
        others = sorted({m for m in meanings if m and m != it["meaning"]},
                        key=lambda x: hashlib.md5((it["id"] + x).encode()).hexdigest())[:3]
        if len(others) < 3:
            return None
        ans = int(hashlib.md5(it["id"].encode()).hexdigest(), 16) % 4
        others.insert(ans, it["meaning"])
        return {"type": "meaning", "question": f"「{it['word']}」的意思是？", "options": others, "answer": ans,
                "explanation": f"{it['word']}（{it['pos']}）：{it['meaning']}。", "auto": True}
    rd = kata2hira(it["reading"])
    ds, h = reading_distractors(rd, pool, it["id"])
    if len(ds) < 3:
        return None
    opts = ds[:3]
    ans = h % 4
    opts.insert(ans, rd)
    return {
        "type": "reading",
        "question": f"「{it['word']}」的讀音是？",
        "options": opts,
        "answer": ans,
        "explanation": f"{it['word']}（{rd}）：{it['meaning']}。其他選項多為長音、促音或濁音的常見混淆。",
        "auto": True,
    }


# ---------------------------------------------------------------- classification
KEIGO = re.compile(r"いたし|ござい|いただ|申し|伺|存じ|拝|おります|くださ|恐れ入")
WRITTEN = re.compile(r"である|における|に際し|べく|をもって|に伴い|ものとする|につき")
SPOKEN = re.compile(r"ちゃ|じゃん|って[。、]?$|んだ|なきゃ|けど[。]?$")


def classify(kind, it):
    tags = it.setdefault("tags", {})
    text = plain(" ".join(str(v) for _, v in ruby_texts(kind, it)) or it.get("word", ""))
    if not tags.get("domain"):
        tags["domain"] = ["business"] if it.get("level") == "商業" or kind == "business" else ["daily"]
    if not tags.get("register"):
        tags["register"] = "keigo" if KEIGO.search(text) else ("polite" if re.search(r"ます|です", text) else "plain")
    if not tags.get("style"):
        tags["style"] = "written" if WRITTEN.search(text) else ("spoken" if SPOKEN.search(text) else "neutral")
    tags.setdefault("frequency", "unrated")
    tags.setdefault("similar", [])
    return it


# ---------------------------------------------------------------- validation
def validate_item(kind, it, cfg, strict=True):
    """回傳 (errors, warnings)。strict=True 用於待驗證區新教材。"""
    E, W = [], []
    for f in REQUIRED[kind] + META_REQUIRED:
        v = it.get(f)
        if v in (None, "", []) and not (f == "answer" and v == 0) and not (f == "day" and v):
            E.append(f"缺少欄位 {f}")
    if it.get("level") and it["level"] not in LEVELS:
        E.append(f"level 不合法：{it['level']}")
    if it.get("review_status") and it["review_status"] not in REVIEW_STATES:
        E.append(f"review_status 不合法：{it['review_status']}")
    if it.get("id") and not re.fullmatch(PREFIX[kind] + r"-\d{3,5}", it["id"]):
        E.append(f"ID 格式錯誤：{it['id']}")
    for s in it.get("sources") or []:
        if not s.get("source_id") or s["source_id"] not in cfg["_source_ids"]:
            E.append(f"來源未登記於 sources.json：{s.get('source_id')}")
    # 振假名
    for f, t in ruby_texts(kind, it):
        if t.count("[") != t.count("]") or t.count("|") != len(RUBY.findall(t)):
            E.append(f"{f} 振假名標記格式錯誤")
        rest = RUBY.sub("", t)
        miss = KANJI.findall(rest)
        if miss:
            E.append(f"{f} 有漢字缺振假名：{''.join(dict.fromkeys(miss))}")
        for base, rd in RUBY.findall(t):
            if not KANA_ONLY.match(rd):
                E.append(f"{f} 振假名不是假名：[{base}|{rd}]")
    if kind == "lesson":
        if not str(it.get("before", "")).strip() or not str(it.get("after", "")).strip():
            E.append("文法缺少接續說明")
        if not it.get("translation"):
            E.append("例句缺少中文翻譯")
        opts = it.get("options") or []
        if len(opts) < 2 or not isinstance(it.get("answer"), int) or not (0 <= it["answer"] < len(opts)):
            E.append("測驗選項或答案索引錯誤")
        if len({norm(o) for o in opts}) != len(opts):
            E.append("測驗選項重複")
        if not it.get("reason"):
            E.append("測驗缺少解析（reason）")
        if it.get("day") is not None and (not isinstance(it["day"], int) or not 1 <= it["day"] <= 90):
            E.append("day 必須是 1–90（未排課的文法庫項目請設為 null）")
    if kind == "vocab":
        if not KANA_ONLY.match(it.get("reading", "") or "x"):
            E.append("reading 必須全為假名")
        if it.get("example") and not it.get("example_zh"):
            E.append("例句缺少中文翻譯")
        ex = it.get("exercise")
        if not ex:
            (E if strict else W).append("缺少練習題")
        elif ex.get("options") and not (0 <= ex.get("answer", -1) < len(ex["options"]) and ex.get("explanation")):
            E.append("練習題缺少答案或解析")
        if KANJI.search(it.get("word", "")) and cfg.get("_jmdict", True):
            rds = jmdict_readings(it["word"])
            if rds is not None:
                if not rds:
                    W.append(f"JMdict 查無「{it['word']}」（可能是複合詞或專業用語，請人工確認）")
                elif kata2hira(it["reading"]) not in rds:
                    (E if strict else W).append(f"讀音與 JMdict 不符：{it['word']}={it['reading']}，JMdict：{'/'.join(sorted(rds))}")
    if kind == "vocab" and it.get("pos") in ("核心單字", "", None):
        (E if strict else W).append("詞性未標示（核心單字）")
    if kind == "reading":
        for i, q in enumerate(it.get("questions") or []):
            o = q.get("options") or []
            if len(o) < 2 or not isinstance(q.get("answer"), int) or not 0 <= q["answer"] < len(o):
                E.append(f"閱讀第 {i + 1} 題選項或答案錯誤")
            if not q.get("explanation"):
                E.append(f"閱讀第 {i + 1} 題缺少解析")
            for t in [q.get("question", "")] + o:
                if KANJI.search(RUBY.sub("", t)):
                    E.append(f"閱讀第 {i + 1} 題有漢字缺振假名")
                    break
    if kind == "business" and not it.get("prompt"):
        E.append("缺少中文情境說明")
    if it.get("review_status") in ("legacy", "needs_review"):
        W.append("尚未人工校對")
    return E, W


def cfg_with_sources():
    cfg = config()
    cfg["_source_ids"] = {s["id"] for s in jload(DATA / "sources.json")["sources"]}
    return cfg


# ---------------------------------------------------------------- commands
def cmd_check(args):
    cfg = cfg_with_sources()
    dbs = {k: load(k) for k in KINDS}
    rep, n_err, n_warn = [], 0, 0
    rep.append(f"# 教材資料庫檢查報告\n\n產生日期：{TODAY}\n")

    # 數量是否充足
    rep.append("## 1. 各級別數量\n\n| 級別 | 文法（90 天課＋文法庫） | 單字（目標） | 閱讀（目標） | 商務句（目標） |\n|---|---|---|---|---|")
    for lv in LEVELS:
        nl = sum(1 for x in dbs["lesson"]["items"] if x["level"] == lv)
        nv = sum(1 for x in dbs["vocab"]["items"] if x["level"] == lv)
        tv = cfg["targets"]["vocab"].get(lv, 0)
        nb = sum(1 for x in dbs["business"]["items"] if x["level"] == lv)
        tb = cfg["targets"]["business"].get(lv, 0)
        nr = sum(1 for x in dbs["reading"]["items"] if x["level"] == lv)
        tr = cfg["targets"].get("reading", {}).get(lv, 0)
        flag = "" if nv >= tv else " ⚠"
        rep.append(f"| {lv} | {nl} | {nv} / {tv}{flag} | {nr} / {tr}{'' if nr >= tr else ' ⚠'} | {nb}{' / ' + str(tb) if tb else ''} |")

    # 90 天缺漏
    days = {}
    for x in dbs["lesson"]["items"]:
        if x.get("day"):
            days.setdefault(x["day"], []).append(x["id"])
    missing = [d for d in range(1, 91) if d not in days]
    dup_days = {d: ids for d, ids in days.items() if len(ids) > 1}
    minw = cfg["targets"]["words_per_lesson"]
    wc = {}
    for v in dbs["vocab"]["items"]:
        for d in v.get("lesson_days") or []:
            wc[d] = wc.get(d, 0) + 1
    thin = [d for d in range(1, 91) if wc.get(d, 0) < minw]
    rep.append("\n## 2. 90 天課程完整度\n")
    rep.append(f"- 缺課天數：{missing or '無'}")
    rep.append(f"- 同一天重複排課：{dup_days or '無'}")
    rep.append(f"- 單字少於 {minw} 個的課：{len(thin)} 課" + (f"（Day {', '.join(map(str, thin[:30]))}{'…' if len(thin) > 30 else ''}）" if thin else ""))
    n_err += len(missing) + len(dup_days)

    # 重複
    rep.append("\n## 3. 重複教材\n")
    seen, dups = {}, []
    ids = {}
    for k, db in dbs.items():
        for it in db["items"]:
            if it["id"] in ids:
                dups.append(f"ID 重複：{it['id']}")
            ids[it["id"]] = 1
            key = dedupe_key(k, it)
            if key in seen:
                dups.append(f"{seen[key]} ↔ {it['id']}（{plain(it.get('word') or it.get('title') or it.get('answer'))}）")
            else:
                seen[key] = it["id"]
    rep.append("\n".join(f"- {d}" for d in dups) or "- 無")
    n_err += len(dups)

    # 逐筆檢查
    rep.append("\n## 4. 逐筆檢查（振假名／接續／翻譯／答案解析／讀音）\n")
    bucket = {}
    for k, db in dbs.items():
        for it in db["items"]:
            E, W = validate_item(k, it, cfg, strict=False)
            n_err += len(E)
            n_warn += len(W)
            for e in E:
                bucket.setdefault("錯誤：" + re.sub(r"：.*", "", e), []).append(f"{it['id']} {e}")
            for w in W:
                bucket.setdefault("提醒：" + re.sub(r"：.*", "", w), []).append(f"{it['id']} {w}")
    if not bucket:
        rep.append("全部通過。")
    for cat, rows in sorted(bucket.items()):
        rep.append(f"\n### {cat}（{len(rows)}）\n")
        rep.extend(f"- {r}" for r in rows[:40])
        if len(rows) > 40:
            rep.append(f"- …其餘 {len(rows) - 40} 筆")

    # 校對狀態
    rep.append("\n## 5. 校對狀態\n")
    for k, db in dbs.items():
        c = {}
        for it in db["items"]:
            c[it.get("review_status")] = c.get(it.get("review_status"), 0) + 1
        rep.append(f"- {k}：" + "、".join(f"{s} {n}" for s, n in c.items()))
    pend = sorted(p.name for p in STAGING.glob("*.json"))
    rep.append(f"\n## 6. 待驗證區\n\n- 待處理批次：{pend or '無'}")
    rep.append(f"\n---\n錯誤 {n_err} 項、提醒 {n_warn} 項。")
    REPORTS.mkdir(exist_ok=True)
    (REPORTS / "content-report.md").write_text("\n".join(rep) + "\n", "utf-8")
    print(f"檢查完成：錯誤 {n_err}、提醒 {n_warn} → reports/content-report.md")
    return n_err


def staging_batches():
    return sorted(STAGING.glob("*.json"))


def cmd_furigana(args):
    targets = staging_batches()
    total = 0
    for p in targets:
        b = jload(p)
        for it in b["items"]:
            k = it["kind"]
            if k == "reading":
                for q in it.get("questions") or []:
                    for key in ("question",):
                        y, ch, _ = add_furigana(q.get(key, ""))
                        if ch:
                            q[key] = y
                            total += 1
                    q["options"] = [add_furigana(o)[0] for o in q.get("options") or []]
            for f in RUBY_FIELDS[k]:
                v = it.get(f)
                if isinstance(v, list):
                    new = []
                    for x in v:
                        y, ch, _ = add_furigana(x)
                        new.append(y)
                        total += ch
                        if ch:
                            it["review_status"] = "needs_review"
                    it[f] = new
                elif v:
                    y, ch, _ = add_furigana(v)
                    if ch:
                        it[f] = y
                        it["review_status"] = "needs_review"
                        total += 1
        jdump(p, b)
    if args and getattr(args, "main", False):
        # 正式資料庫的修正也先放進待驗證區，經 promote 檢查後才生效
        upd = []
        for k in KINDS:
            for it in load(k)["items"]:
                changed = False
                new_it = json.loads(json.dumps(it))
                for f in RUBY_FIELDS[k]:
                    v = new_it.get(f)
                    vals = v if isinstance(v, list) else [v]
                    if any(x and KANJI.search(RUBY.sub("", x)) for x in vals):
                        res = [add_furigana(x)[0] if x else x for x in vals]
                        new_it[f] = res if isinstance(v, list) else res[0]
                        changed = True
                if changed:
                    new_it.update(kind=k, review_status="needs_review")
                    upd.append(new_it)
                    total += 1
        if upd:
            jdump(STAGING / f"{TODAY}-furigana-fix.json", {"batch": "furigana-fix", "created": TODAY, "generator": "unidic",
                                                           "request": "更新正式教材缺漏的振假名", "items": upd})
    print(f"振假名：自動補上 {total} 處（標記為 needs_review，請抽查）")


def cmd_exercises(args):
    allv = load("vocab")["items"]
    pool = [kata2hira(v["reading"]) for v in allv]
    meanings = [v["meaning"] for v in allv]
    n = 0
    for p in staging_batches():
        b = jload(p)
        pool_b = pool + [kata2hira(i.get("reading", "")) for i in b["items"] if i["kind"] == "vocab"]
        for it in b["items"]:
            if it["kind"] == "vocab" and not it.get("exercise") and it.get("id"):
                ex = make_vocab_exercise(it, pool_b, meanings + [i.get("meaning") for i in b["items"]])
                if ex:
                    it["exercise"] = ex
                    n += 1
        jdump(p, b)
    if args and getattr(args, "main", False):
        db = load("vocab")
        for it in db["items"]:
            if not it.get("exercise"):
                ex = make_vocab_exercise(it, pool, meanings)
                if ex:
                    it["exercise"] = ex
                    it["updated"] = TODAY
                    n += 1
        save("vocab", db)
    print(f"練習題：新增 {n} 題")


def next_id(kind, db, reserved):
    nums = [int(x["id"].split("-")[1]) for x in db["items"]] + [int(r.split("-")[1]) for r in reserved if r.startswith(PREFIX[kind])]
    width = 5 if kind == "vocab" else 3
    return f"{PREFIX[kind]}-{(max(nums) if nums else 0) + 1:0{width}d}"


def assign_ids():
    """待驗證區新項目先取得正式 ID（練習題種子需要）。"""
    dbs = {k: load(k) for k in KINDS}
    reserved = []
    for p in staging_batches():
        b = jload(p)
        for it in b["items"]:
            if not it.get("id"):
                it["id"] = next_id(it["kind"], dbs[it["kind"]], reserved)
                it["_new"] = True
            reserved.append(it["id"])
        jdump(p, b)


def cmd_promote(args):
    cfg = cfg_with_sources()
    dbs = {k: load(k) for k in KINDS}
    index = {k: {it["id"]: i for i, it in enumerate(db["items"])} for k, db in dbs.items()}
    keys = {}
    for k, db in dbs.items():
        for it in db["items"]:
            keys[dedupe_key(k, it)] = it["id"]
    hist = (DATA / "history.jsonl").open("a", encoding="utf-8")
    log = (DATA / "changelog.jsonl").open("a", encoding="utf-8")
    summary = {"added": 0, "updated": 0, "duplicate": 0, "rejected": 0}
    for p in staging_batches():
        b = jload(p)
        rejected = []
        for it in b["items"]:
            kind = it.pop("kind")
            is_new = it.pop("_new", False) or it["id"] not in index[kind]
            now = TODAY
            it.setdefault("created", now)
            it["updated"] = now
            it.setdefault("version", 1)
            it.setdefault("license", cfg["default_license"])
            classify(kind, it)
            key = dedupe_key(kind, it)
            if is_new and key in keys:
                summary["duplicate"] += 1
                rejected.append({**it, "kind": kind, "_reason": [f"與現有教材重複：{keys[key]}"]})
                continue
            E, W = validate_item(kind, it, cfg, strict=True)
            if E:
                summary["rejected"] += 1
                rejected.append({**it, "kind": kind, "_reason": E})
                continue
            if it.get("review_status") in (None, "draft"):
                it["review_status"] = "auto_checked"
            if is_new:
                dbs[kind]["items"].append(it)
                index[kind][it["id"]] = len(dbs[kind]["items"]) - 1
                keys[key] = it["id"]
                summary["added"] += 1
                log.write(json.dumps({"date": now, "batch": b.get("batch"), "action": "add", "id": it["id"]}, ensure_ascii=False) + "\n")
            else:
                old = dbs[kind]["items"][index[kind][it["id"]]]
                if item_hash(old) == item_hash(it):
                    continue
                hist.write(json.dumps(old, ensure_ascii=False) + "\n")
                it["created"] = old["created"]
                it["version"] = old["version"] + 1
                if kind == "lesson":
                    it["day"] = old["day"]  # 保留排課位置 → 使用者進度不受影響
                dbs[kind]["items"][index[kind][it["id"]]] = it
                summary["updated"] += 1
                log.write(json.dumps({"date": now, "batch": b.get("batch"), "action": "update", "id": it["id"], "version": it["version"]}, ensure_ascii=False) + "\n")
        if rejected:
            jdump(REJECTED / p.name, {**{k: v for k, v in b.items() if k != "items"}, "items": rejected})
        MERGED.mkdir(parents=True, exist_ok=True)
        p.rename(MERGED / p.name)
    for k in KINDS:
        dbs[k]["items"].sort(key=lambda x: (x.get("day") or 999, x["id"]))
        save(k, dbs[k])
    print(f"整合完成：新增 {summary['added']}、更新 {summary['updated']}、重複略過 {summary['duplicate']}、退回 {summary['rejected']}")
    if summary["rejected"] or summary["duplicate"]:
        print("被退回的項目與原因：data/staging/rejected/")


def cmd_build(args):
    lessons = sorted((x for x in load("lesson")["items"] if x.get("day")), key=lambda x: x["day"])
    vocab = load("vocab")["items"]
    business = load("business")["items"]
    out = []
    for L in lessons:
        words = [[v["word"], kata2hira(v["reading"]), v["meaning"], v["pos"]]
                 for v in sorted(vocab, key=lambda v: v["id"]) if L["day"] in (v.get("lesson_days") or [])]
        out.append({k: L[k] for k in ["level", "title", "meaning", "before", "after", "usage", "example", "translation",
                                      "wrong", "correct", "reason", "question", "options", "answer"]} | {"id": L["id"], "words": words or [["—", "", "本課尚無單字", ""]]})
    if [x["day"] for x in lessons] != list(range(1, 91)):
        sys.exit("建置中止：90 天課程不完整，請先執行 check")
    html = INDEX.read_text("utf-8")
    js_lessons = "const lessons=" + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n"
    bank = [[v["word"], kata2hira(v["reading"]), v["meaning"], v["pos"], v["level"], v.get("example", ""), v.get("example_zh", "")]
            for v in sorted(vocab, key=lambda v: (LEVELS.index(v["level"]), v["id"]))]
    readings = [{k: r[k] for k in ["id", "level", "title", "passage", "translation", "questions"]}
                for r in sorted(load("reading")["items"], key=lambda r: (LEVELS.index(r["level"]), r["id"]))]
    js_bank = "const wordbank=" + json.dumps(bank, ensure_ascii=False, separators=(",", ":")) + ";\n"
    js_read = "const readings=" + json.dumps(readings, ensure_ascii=False, separators=(",", ":")) + ";\n"
    js_business = "const business=[\n" + ",\n".join(json.dumps([b["prompt"], b["answer"]], ensure_ascii=False, separators=(",", ":")) for b in business) + "\n];\n"
    new, n1 = re.subn(r"const lessons=\[.*?\];\n", lambda m: js_lessons, html, count=1, flags=re.S)
    new, n2 = re.subn(r"const business=\[\n.*?\n\];\n", lambda m: js_business, new, count=1, flags=re.S)
    new, n3 = re.subn(r"const wordbank=\[.*?\];\n", lambda m: js_bank, new, count=1, flags=re.S)
    new, n4 = re.subn(r"const readings=\[.*?\];\n", lambda m: js_read, new, count=1, flags=re.S)
    if n1 != 1 or n2 != 1 or n3 != 1 or n4 != 1:
        sys.exit("建置中止：index.html 找不到 lessons／business 資料區塊")
    if new != html:
        INDEX.write_text(new, "utf-8")
        print(f"網站已更新：{len(out)} 課、{sum(len(x['words']) for x in out)} 個課內單字、單字庫 {len(bank)} 個、閱讀 {len(readings)} 篇、{len(business)} 句商務會話")
    else:
        print("網站內容無變更")


def cmd_check_sources(args):
    srcs = jload(DATA / "sources.json")
    bad = 0
    for s in srcs["sources"]:
        url = s.get("url")
        if not url:
            continue
        try:
            req = urllib.request.Request(url, method="GET", headers={"User-Agent": "kotoba-biyori-link-check/1.0"})
            with urllib.request.urlopen(req, timeout=15) as r:
                code = r.status
        except Exception as e:  # noqa
            code = getattr(e, "code", None) or type(e).__name__
        ok = isinstance(code, int) and code < 400
        s["last_checked"] = TODAY
        s["last_status"] = code
        bad += not ok
        print(f"{'OK ' if ok else 'NG '} {code}  {s['id']}  {url}")
    jdump(DATA / "sources.json", srcs)
    print(f"來源檢查：{bad} 個無法連線")
    return 0


def cmd_update(args):
    assign_ids()
    cmd_furigana(args)
    cmd_exercises(args)
    cmd_promote(args)
    n = cmd_check(args)
    cmd_build(args)
    return n


def main():
    ap = argparse.ArgumentParser(description="ことば日和 教材資料庫工具")
    sub = ap.add_subparsers(dest="cmd", required=True)
    for name in ["check", "promote", "build", "check-sources", "update"]:
        sub.add_parser(name)
    for name in ["furigana", "exercises"]:
        sp = sub.add_parser(name)
        sp.add_argument("--main", action="store_true", help="也處理正式資料庫")
    a = ap.parse_args()
    if a.cmd in ("furigana", "exercises", "promote"):
        assign_ids()
    fn = {"check": cmd_check, "furigana": cmd_furigana, "exercises": cmd_exercises, "promote": cmd_promote,
          "build": cmd_build, "check-sources": cmd_check_sources, "update": cmd_update}[a.cmd]
    rc = fn(a)
    if a.cmd == "check" and rc and "--strict" in sys.argv:
        sys.exit(1)


if __name__ == "__main__":
    main()
