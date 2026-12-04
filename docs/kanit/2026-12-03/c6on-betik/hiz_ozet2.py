# Ç6-ÖN HIZ özeti (devam ajanı, 04.12): hiz_ozet.py'nin sıkı biçimi. Bir ölçüm kaydı ('=== tur …' başlığından sonraki satırlar) ancak
# (1) 'çıkış 0' satırıyla kapanmışsa TAMAM, (2) kabuğun başta okuduğu 1 dk yük ≤ 2 VE ölçüm betiğinin kendi başta okuduğu 1 dk yük ≤ 2 ise GEÇERLİ sayılır.
# Kesilmiş kayıt (çıkış satırı yok / '!!!' işaretli) YARIM — oran hesabına girmez. Aynı (tur, kod, durum) için son TAMAM kayıt kullanılır.
# Kullanım: python3 -I hiz_ozet2.py <log klasörü> [<log klasörü> …]   (dosya adları hiz-<kod>-<durum>.log ya da hiz-tur<n>-<kod>-<durum>.log)
import os, re, sys, statistics, glob

kayitlar = []  # dict(tur, kod, kip, yuk_kabuk, yuk_node, cikis, okumalar{ad: dict})
for D in sys.argv[1:]:
    for p in sorted(glob.glob(os.path.join(D, "hiz-*.log"))):
        cur = None
        for line in open(p, encoding="utf-8"):
            m = re.match(r"=== tur (\d+) · (\w+) · (\w+) · başta yük ([\d.]+) [\d.]+ [\d.]+ · (\S+) · (\S+)", line)
            if m:
                cur = dict(dosya=os.path.basename(p), tur=int(m.group(1)), kod=m.group(2), kip=m.group(3), yuk_kabuk=float(m.group(4)), saat=m.group(6), yuk_node=None, cikis=None, kesik=False, okumalar={})
                kayitlar.append(cur)
                continue
            if cur is None:
                continue
            if line.startswith("!!!"):
                cur["kesik"] = True
                continue
            m = re.match(r"kod .* · yük \(başta\) ([\d.]+) ", line)
            if m:
                cur["yuk_node"] = float(m.group(1))
                continue
            m = re.match(r"  (\w+) (.+?): ilk [\d.]+ · en iyi ([\d.]+) · ortanca ([\d.]+) · en kötü ([\d.]+) ms · olay döngüsü en çok ([\d.]+) ms \(n=(\d+)\) · özet (\w+)", line)
            if m:
                cur["okumalar"][m.group(2)] = dict(ort=float(m.group(4)), iyi=float(m.group(3)), kotu=float(m.group(5)), dongu=float(m.group(6)), n=int(m.group(7)), ozet=m.group(8))
                continue
            m = re.match(r"çıkış (\d+)", line)
            if m:
                cur["cikis"] = int(m.group(1))

def durum(k):
    if k["kesik"] or k["cikis"] is None:
        return "YARIM"
    if k["cikis"] != 0:
        return f"ÇIKIŞ {k['cikis']}"
    if k["yuk_kabuk"] > 2 or (k["yuk_node"] is not None and k["yuk_node"] > 2):
        return "GEÇERSİZ (yük > 2)"
    return "GEÇERLİ"

print("## Kayıtlar")
print("| dosya | tur | kod | durum | saat | yük kabuk / betik | n | hüküm |")
print("|---|---|---|---|---|---|---|---|")
for k in kayitlar:
    ns = sorted({o["n"] for o in k["okumalar"].values()})
    print(f"| {k['dosya']} | {k['tur']} | {k['kod']} | {k['kip']} | {k['saat']} | {k['yuk_kabuk']} / {k['yuk_node']} | {ns} | {durum(k)} |")

son = {}
for k in kayitlar:
    if durum(k) == "YARIM":
        continue
    son[(k["tur"], k["kod"], k["kip"])] = k
turlar = sorted({t for t, _, _ in son})
okumalar = []
for k in son.values():
    for ad in k["okumalar"]:
        if (k["kip"], ad) not in okumalar:
            okumalar.append((k["kip"], ad))
okumalar.sort(key=lambda x: (["kilitsiz", "fis", "bulgu1"].index(x[0]), x[1]))
print()
print("## Oranlar (ortanca ms; yeni / taban; yalnız iki yanı GEÇERLİ turlar)")
print("| Durum | Okuma | " + " | ".join(f"tur {t} taban / yeni" for t in turlar) + " | geçerli tur | oran ortancası | oran en az – en çok | özet taban = yeni |")
print("|---|---|" + "---|" * len(turlar) + "---|---|---|---|")
for kip, ad in okumalar:
    cells, oranlar, ayni = [], [], set()
    for t in turlar:
        a, b = son.get((t, "taban", kip)), son.get((t, "yeni", kip))
        oa, ob = (a or {}).get("okumalar", {}).get(ad), (b or {}).get("okumalar", {}).get(ad)
        if not oa or not ob:
            cells.append("—")
            continue
        ok = durum(a) == durum(b) == "GEÇERLİ"
        cells.append(f"{oa['ort']:.0f} / {ob['ort']:.0f}" + ("" if ok else " GEÇERSİZ"))
        ayni.add(oa["ozet"] == ob["ozet"])
        if ok:
            oranlar.append(ob["ort"] / oa["ort"])
    o = f"{statistics.median(oranlar):.3f}" if oranlar else "—"
    r = f"{min(oranlar):.3f} – {max(oranlar):.3f}" if oranlar else "—"
    print(f"| {kip} | {ad} | " + " | ".join(cells) + f" | {len(oranlar)} | {o} | {r} | {'EVET' if ayni == {True} else 'HAYIR' if ayni == {False} else 'KARIŞIK'} |")
