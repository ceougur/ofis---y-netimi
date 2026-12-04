# dk-a611 sonda 2 karşılaştırıcı: eski ↔ yeni JSONL (anahtar başına yanıt). Kullanım: python3 -I p2-karsilastir.py <eski.jsonl> <yeni.jsonl>
import json, sys

def load(p):
    out = {}
    with open(p, encoding="utf-8") as f:
        for line in f:
            row = json.loads(line)
            out[row["key"]] = row
    return out

def walk(a, b, path, diffs):
    if len(diffs) > 12:
        return
    if type(a) != type(b):
        diffs.append((path, a, b)); return
    if isinstance(a, dict):
        for k in sorted(set(a) | set(b)):
            if k not in a or k not in b:
                diffs.append((f"{path}.{k}", a.get(k, "<yok>"), b.get(k, "<yok>")))
            else:
                walk(a[k], b[k], f"{path}.{k}", diffs)
    elif isinstance(a, list):
        if len(a) != len(b):
            diffs.append((f"{path}[len]", len(a), len(b)))
        for i, (x, y) in enumerate(zip(a, b)):
            walk(x, y, f"{path}[{i}]", diffs)
    elif a != b:
        diffs.append((path, a, b))

old, new = load(sys.argv[1]), load(sys.argv[2])
same = 0
print(f"anahtar: eski {len(old)} yeni {len(new)}")
for k in sorted(set(old) | set(new)):
    if k not in old or k not in new:
        print("EKSIK", k); continue
    a, b = old[k], new[k]
    if a == b:
        same += 1; continue
    diffs = []
    walk(a, b, "", diffs)
    print(f"FARK {k}: {len(diffs)}+ fark")
    for p, x, y in diffs[:6]:
        print("   ", p, "|", json.dumps(x, ensure_ascii=False)[:160], "→", json.dumps(y, ensure_ascii=False)[:160])
print(f"AYNI {same}")
