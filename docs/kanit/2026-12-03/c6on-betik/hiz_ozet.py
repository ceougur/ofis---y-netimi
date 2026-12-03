# Ç6-ÖN HIZ özeti: hiz-<kod>-<kip>.log dosyalarından tur × durum × okuma ortancaları (taban / yeni), oran, başta yük ve GEÇERLİ / GEÇERSİZ; özet (yanıt sha256) taban = yeni mi.
# Kullanım: python3 -I hiz_ozet.py <log klasörü>
import os, re, sys, statistics
D = sys.argv[1]
rows = {}
for kod in ("taban", "yeni"):
    for kip in ("kilitsiz", "fis", "bulgu1"):
        p = os.path.join(D, f"hiz-{kod}-{kip}.log")
        if not os.path.exists(p):
            continue
        tur = None; gecerli = None; yuk = None
        for line in open(p, encoding="utf-8"):
            m = re.match(r"=== tur (\d+) · \w+ · \w+ · başta yük ([\d.]+) [\d.]+ [\d.]+ · (\S+)", line)
            if m:
                tur, yuk, gecerli = int(m.group(1)), float(m.group(2)), m.group(3)
                continue
            m = re.match(r"  (\w+) (.+?): ilk [\d.]+ · en iyi ([\d.]+) · ortanca ([\d.]+) · en kötü ([\d.]+) ms · olay döngüsü en çok ([\d.]+) ms .* özet (\w+)", line)
            if m and tur is not None:
                rows[(tur, kip, m.group(2), kod)] = dict(ort=float(m.group(4)), iyi=float(m.group(3)), kotu=float(m.group(5)), dongu=float(m.group(6)), ozet=m.group(7), yuk=yuk, gecerli=gecerli)
turlar = sorted({k[0] for k in rows})
okumalar = sorted({(k[1], k[2]) for k in rows}, key=lambda x: (["kilitsiz", "fis", "bulgu1"].index(x[0]), x[1]))
print("| Durum | Okuma | " + " | ".join(f"tur {t} taban / yeni (ms; başta yük)" for t in turlar) + " | oran ortancası (yeni / taban) | yanıt özeti taban = yeni |")
print("|---|---|" + "---|" * len(turlar) + "---|---|")
for kip, ok in okumalar:
    cells = []; oranlar = []; ayni = set()
    for t in turlar:
        a = rows.get((t, kip, ok, "taban")); b = rows.get((t, kip, ok, "yeni"))
        if not a or not b:
            cells.append("—"); continue
        bad = "" if a["gecerli"] == b["gecerli"] == "GEÇERLİ" else " GEÇERSİZ"
        cells.append(f"{a['ort']:.0f} ({a['yuk']}) / {b['ort']:.0f} ({b['yuk']}){bad}")
        if not bad:
            oranlar.append(b["ort"] / a["ort"])
        ayni.add(a["ozet"] == b["ozet"])
    oran = f"{statistics.median(oranlar):.3f} (n={len(oranlar)}; en çok {max(oranlar):.3f})" if oranlar else "—"
    print(f"| {kip} | {ok} | " + " | ".join(cells) + f" | {oran} | {'EVET' if ayni == {True} else 'HAYIR' if ayni == {False} else 'KARIŞIK'} |")
