# hız tablosu: hiz-s*.log'lardan her koşunun (sıra, kod, geçerlilik) medyanları ve döngü en çok; geçerli koşuların medyanlarının medyanı
import re, sys, statistics as st
rows = []
for p in sys.argv[1:]:
    cur = None
    for l in open(p, encoding="utf-8"):
        m = re.match(r"=== (eski|yeni) · \S+ · yük (\S+) .* · (GEÇERLİ|GEÇERSİZ)", l)
        if m:
            cur = {"dosya": p.split("/")[-1], "kod": m[1], "yuk": m[2], "gecerli": m[3] == "GEÇERLİ", "o": {}}
            rows.append(cur)
            continue
        m = re.match(r"(\w+): 200 · ms .* \(medyan (\d+)\) · döngü en çok (\d+)", l)
        if m and cur:
            cur["o"][m[1]] = (int(m[2]), int(m[3]))
yollar = list(rows[0]["o"])
print("koşu | " + " | ".join(yollar))
for r in rows:
    print(f"{r['dosya']} {r['kod']} yük {r['yuk']} {'G' if r['gecerli'] else 'GEÇERSİZ'} | " + " | ".join(f"{r['o'][y][0]} ({r['o'][y][1]})" for y in yollar))
for kod in ("eski", "yeni"):
    g = [r for r in rows if r["kod"] == kod and r["gecerli"]]
    print(f"{kod} geçerli {len(g)} koşu medyanı | " + " | ".join(f"{int(st.median(r['o'][y][0] for r in g))} (döngü en çok {max(r['o'][y][1] for r in g)})" for y in yollar))
