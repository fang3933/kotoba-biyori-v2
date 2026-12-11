#!/usr/bin/env python3
"""一次性：把 index.html 內嵌的 lessons／business 轉成 data/*.json（保留 Day 順序＝保留使用者進度）。"""
import json, re, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import kb

html = kb.INDEX.read_text("utf-8")
lessons = json.loads(re.search(r"const lessons=(\[.*?\]);\n", html, re.S).group(1))
business = json.loads(re.search(r"const business=(\[\n.*?\n\]);\n", html, re.S).group(1))
D = "2026-12-06"
meta = lambda: {"version": 1, "created": D, "updated": D, "review_status": "legacy",
                "level_basis": "沿用原 90 天課程規劃之分級（參考分級，非 JLPT 官方清單）",
                "sources": [{"source_id": "kb-legacy", "url": "", "note": "index.html VOL.05"}],
                "license": "站方自有"}
L, V, B = [], [], []
for d, x in enumerate(lessons, 1):
    words = x.pop("words")
    L.append({"id": f"L-{d:03d}", "day": d, **x, **meta()})
    for w in words:
        same = next((v for v in V if v["word"] == w[0] and v["reading"] == w[1]), None)
        if same:
            same["lesson_days"].append(d)
            continue
        V.append({"id": f"V-{len(V)+1:05d}", "word": w[0], "reading": w[1], "meaning": w[2], "pos": w[3],
                  "level": x["level"], "lesson_days": [d], **meta()})
for i, (zh, ja) in enumerate(business, 1):
    B.append({"id": f"B-{i:03d}", "prompt": zh, "answer": ja, "level": "商業", **meta()})
for kind, items in (("lesson", L), ("vocab", V), ("business", B)):
    for it in items:
        kb.classify(kind, it)
    kb.jdump(kb.DATA / kb.KINDS[kind], {"meta": {"schema": 1, "kind": kind, "updated": D, "count": len(items)}, "items": items})
print(len(L), len(V), len(B))
