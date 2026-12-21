#!/usr/bin/env python3
"""資料庫 → 網站資料。由 `kb.py build` 呼叫，也可單獨執行。
正式資料庫（data/lessons.json、vocab.json、reading.json、business.json）是唯一主檔；
data/extra/ 是併入前的舊版教材（Excel 時期），只在主檔沒有同名項目時補進網站，並用來補充主檔缺少的欄位。
輸出到 data/app/*.json（網站 app.js 讀取）。"""
import json, re, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA, EXTRA, OUT = ROOT / "data", ROOT / "data" / "extra", ROOT / "data" / "app"
RB = re.compile(r"\[([^\]|]+)\|([^\]]+)\]")
plain = lambda t: RB.sub(r"\1", str(t or ""))
k2h = lambda s: "".join(chr(ord(c) - 0x60) if "ァ" <= c <= "ヶ" else c for c in str(s or ""))
LVMAP = {"商業": "商務"}
lv = lambda x: LVMAP.get(x, x)
LVO = ["N5", "N4", "N3", "N2", "N1", "商務"]
STAT = lambda s: "待確認" if s in ("legacy", "draft", "needs_review", "") else ("已完成" if s == "verified" else "待確認")
jl = lambda p: json.loads(p.read_text("utf-8"))
nname = lambda t: {"代わりに": "かわりに"}.get(re.sub(r"^[〜～]+", "", plain(t).replace("～", "〜")).strip(), re.sub(r"^[〜～]+", "", plain(t).replace("～", "〜")).strip())


def build():
    OUT.mkdir(parents=True, exist_ok=True)
    L = jl(DATA / "lessons.json")["items"]; V = jl(DATA / "vocab.json")["items"]
    R = jl(DATA / "reading.json")["items"]; B = jl(DATA / "business.json")["items"]
    xg, xv, xe, xr = (jl(EXTRA / f"{n}.json") for n in ("grammar", "vocabulary", "exercises", "reading"))
    byname = {}
    for g in xg: byname.setdefault(nname(g["name"]), g)
    idmap = {}  # 舊版 id → 網站 id（練習題用）
    # ---------- 文法 ----------
    G, EX = [], []
    used = set()
    for l in sorted(L, key=lambda x: (x.get("day") or 999, x["id"])):
        gid = "G%03d" % l["day"] if l.get("day") else "G-" + l["id"]
        sim = ""
        ex = [{"ja": plain(l["example"]), "ruby": l["example"], "zh": l["translation"]}]
        g = {"id": gid, "level": lv(l["level"]), "name": plain(l["title"]), "meaning": l["meaning"], "connect": l["before"], "limit": l["after"],
             "detail": l["usage"], "examples": ex, "errors": f"{plain(l['wrong'])} → {plain(l['correct'])}（{l['reason']}）",
             "similar": sim, "source": "；".join(s.get("source_id", "") for s in l.get("sources", [])), "status": STAT(l.get("review_status")),
             "proof": "已校對" if l.get("review_status") == "verified" else "未校對", "tier": "full", "day": l.get("day"), "db": l["id"]}
        for e2 in l.get("examples") or []:  # 選填：多例句 [{ruby, zh}]
            if e2.get("ruby") and e2.get("zh"):
                g["examples"].append({"ja": plain(e2["ruby"]), "ruby": e2["ruby"], "zh": e2["zh"]})
        if l.get("similar_note"): g["similar"] = l["similar_note"]
        if l.get("scene"): g["scene"] = l["scene"]
        if l.get("tone"): g["tone"] = l["tone"]
        m = byname.get(nname(l["title"]))
        if m:
            idmap[m["id"]] = gid; used.add(m["id"])
            have = {e["ja"] for e in g["examples"]}
            g["examples"] += [e for e in m["examples"] if e["ja"] not in have]
            if len(m.get("detail", "")) > len(g["detail"]): g["detail"] = m["detail"]
            if m.get("errors") and m["errors"] not in g["errors"]: g["errors"] += "；" + m["errors"]
            g["similar"] = g["similar"] or m.get("similar", "")
            g["connect"] = g["connect"] or m.get("connect", ""); g["limit"] = g["limit"] or m.get("limit", "")
        G.append(g)
        if l.get("question") and l.get("options"):
            a = plain(l["options"][l["answer"]])
            EX.append({"id": "Q-" + l["id"], "ref": gid, "kind": "g", "level": g["level"], "type": "填空", "q": l["question"], "a": a, "alts": [], "a0": a,
                       "mode": "fixed", "why": l["reason"], "status": g["status"], "orphan": False})
    names = {g["name"] for g in G}
    rank = {"full": 0, "draft": 1, "index": 2}
    extra = []
    for m in xg:
        if m["id"] in used or nname(m["name"]) in {nname(n) for n in names}: continue
        n = dict(m)
        if re.fullmatch(r"G\d{3}", n["id"]): n["id"] = "G-X-" + n["id"][1:]
        idmap[m["id"]] = n["id"]; extra.append(n)
    extra.sort(key=lambda g: (rank.get(g.get("tier"), 3), LVO.index(g["level"]) if g["level"] in LVO else 9, g["id"]))
    G += extra
    # ---------- 單字 ----------
    xvm = {}
    for x in xv: xvm.setdefault((x["word"], k2h(x["kana"])), x)
    Vo, seen = [], set()
    for v in sorted(V, key=lambda x: (LVO.index(lv(x["level"])), x["id"])):
        kana = k2h(v["reading"]); gid = "V" + re.sub(r"\D", "", v["id"]); m = xvm.get((v["word"], kana))
        o = {"id": gid, "level": lv(v["level"]), "word": v["word"], "kana": kana, "meaning": v["meaning"], "pos": v.get("pos", ""), "verbClass": "", "transitivity": "",
             "collocation": "", "example": v.get("example", ""), "zh": v.get("example_zh", ""), "similar": "", "nuance": "", "accent": "",
             "source": "；".join(s.get("source_id", "") for s in v.get("sources", [])), "status": STAT(v.get("review_status")), "proof": "已校對" if v.get("review_status") == "verified" else "未校對"}
        if m:
            idmap[m["id"]] = gid
            for k in ("verbClass", "transitivity", "collocation", "similar", "nuance", "accent"): o[k] = m.get(k, "")
            if not o["example"]: o["example"], o["zh"] = m.get("example", ""), m.get("zh", "")
            if not o["pos"]: o["pos"] = m.get("pos", "")
        if v.get("collocations"):
            o["col"] = v["collocations"]
            o["collocation"] = "；".join(plain(c["ruby"].replace("{", "").replace("}", "")) + "（" + c["zh"] + "）" for c in v["collocations"])
        if v.get("similar_pair"):
            sp = v["similar_pair"]; o["sim"] = sp
            o["similar"] = f"{sp['a']} ⇔ {sp['b']}：{sp['note']}"
        if v.get("confusable"): o["confusable"] = v["confusable"]
        o["tier"] = "ready" if o["example"] else "core"
        Vo.append(o); seen.add((v["word"], kana))
    for x in xv:
        if (x["word"], x["kana"]) in seen or (x["word"], k2h(x["kana"])) in seen: continue
        seen.add((x["word"], x["kana"])); idmap[x["id"]] = x["id"]; Vo.append(dict(x))
    # ---------- 閱讀 ----------
    Ro = []
    for r in sorted(R, key=lambda x: (LVO.index(lv(x["level"])), x["id"])):
        qs = [{"id": f"{r['id']}-Q{i+1}", "q": q["question"], "a": plain(q["options"][q["answer"]]), "why": q.get("explanation", "")} for i, q in enumerate(r["questions"])]
        Ro.append({"id": r["id"], "level": lv(r["level"]), "topic": plain(r["title"]), "title": plain(r["title"]), "text": r["passage"], "zh": r["translation"], "vocab": "", "grammar": "",
                   "parse": "", "nature": "原創", "source": "ことば日和 原創教材", "status": STAT(r.get("review_status")), "proof": "未校對", "qs": qs})
    rt = {plain(r["title"]) for r in Ro}
    for x in xr:
        if x["title"] in rt: continue
        n = dict(x)
        if re.fullmatch(r"R-\d+", n["id"]) and n["id"] != "R-004": continue  # 舊版 5 篇兩句短文，已由正式資料庫的長文取代
        if n["id"] == "R-004": n["id"] = "R-X-004"
        Ro.append(n)
    # ---------- 練習題 ----------
    gids = {g["id"] for g in G}; vids = {v["id"] for v in Vo}
    for e in xe:
        ref = idmap.get(e["ref"])
        if not ref: continue          # 找不到對應教材（舊版孤兒題）不帶入，避免連到不同內容
        n = dict(e); n["ref"] = ref; n["orphan"] = False
        if n["kind"] == "g" and ref not in gids: continue
        if n["kind"] == "v" and ref not in vids: continue
        EX.append(n)
    # 商務句 → 練習題與瀏覽清單
    phr = [{"id": b["id"], "prompt": b["prompt"], "answer": b["answer"]} for b in B]
    out = {"grammar": G, "vocabulary": Vo, "exercises": EX, "reading": Ro, "phrases": phr,
           "travel": jl(EXTRA / "travel.json") + [{k: v for k, v in c.items() if k in ("id","scene","level","intro","goal","roles","lines","words","notes","practice","status","proof")} for c in jl(DATA / "convo.json")["items"]], "business": jl(EXTRA / "business.json"), "conj": jl(EXTRA / "conj.json")}
    # 助詞練習（自有資料檔，直接帶入網站）
    for fn in ("particles.json", "stories.json"):
        pj = DATA / fn
        if pj.exists():
            (OUT / fn).write_text(pj.read_text("utf-8"), "utf-8")
    for k, v in out.items():
        (OUT / f"{k}.json").write_text(json.dumps(v, ensure_ascii=False, separators=(",", ":")), "utf-8")
    return {k: len(v) for k, v in out.items()}


if __name__ == "__main__":
    print(build())
