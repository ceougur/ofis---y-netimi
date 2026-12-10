# s181a / s181b: taban ↔ sen fark.json'larının özyinelemeli farkı (yalnız değişen yaprak alanlar)
import json, sys, os
B = sys.argv[1]

def walk(a, b, yol, out):
    if isinstance(a, dict) and isinstance(b, dict):
        for k in sorted(set(a) | set(b)):
            walk(a.get(k, "<yok>"), b.get(k, "<yok>"), f"{yol}.{k}", out)
    elif isinstance(a, list) and isinstance(b, list) and len(a) == len(b):
        for i, (x, y) in enumerate(zip(a, b)):
            walk(x, y, f"{yol}[{i}]", out)
    elif a != b:
        out.append((yol, a, b))

for tz in ("UTC", "Europe-Istanbul"):
    for s in ("s181a-b17-excel-kartlari-tek-dosya-devirli", "s181b-b17-excel-kartlari-tek-dosya-devirsiz"):
        a = json.load(open(os.path.join(B, "taban", tz, f"{s}.fark.json")))
        b = json.load(open(os.path.join(B, "sen", tz, f"{s}.fark.json")))
        out = []
        walk(a, b, "", out)
        print(f"== {tz} {s}: {len(out)} fark")
        for yol, x, y in out:
            print(f"   {yol}\n      taban: {json.dumps(x, ensure_ascii=False)[:400]}\n      sen:   {json.dumps(y, ensure_ascii=False)[:400]}")
