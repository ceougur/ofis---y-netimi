"""KB-1 — G3 sınıflaması: g3.json'daki her farkı girdi maddesine (kb1-kararlar 1.1 … 1.7, §3) bağlar; bağlanamayan fark BEKLENMEYEN (ders 6). Kullanım: python3 -I -B g3-sinif.py g3.json"""
import json, re, sys
AILE = [  # (senaryo deseni, madde, izinli kipler, izinli anahtar deseni)
    (r"^k41-0[2356]", "§3 dil eki (kart_tahsilat {fatura} / kart_tahsilat_sil) — eski kâhinde adım yok", None, None),
    (r"^(d94|k41-07)", "1.7 KS39-1 = A (bakım 39'un Y39-2 dalı kipten bağımsızdı — eski kiplerde de)", {"2.5.0", "2.4.9", "2.4.6", "2.4.5", "2.4.4"}, r":(fatura:F2:|hareket:i2:|projeksiyon:|takvim:|vadeTakip:)"),
    (r"^d82", "1.4 S-D82-1 = A (avans) + KS41-1 + 1.6", {"2.5.0"}, r":(fatura:SI[PR]:(acik|gosterilen|liste:gosterilen)|kart:fatura:TFP:toplam)$"),
    (r"^k40-0[234]", "1.4 (avans) + 1.6", {"2.5.0"}, r":(fatura:IAB3:(acik|gosterilen|liste:gosterilen)|kart:fatura:FAB[23]:toplam)$"),
    (r"^k40-0[5-8]", "1.4 KS41-1", {"2.5.0"}, r":fatura:ILB3:(acik|gosterilen|liste:gosterilen)$"),
    (r"^(k40-2[23]|k41-01)", "1.1 S-DKUD4586E-1 → A", {"2.5.0"}, r":cari:\w+:gecikmis$"),
    (r"^k40-24", "1.2 (b) '1.6 ADAYI' etiketi", {"2.5.0"}, r"^$"),
    (r"^k41-08", "1.1 (d) kilit kalkınca küçülme kayıttan + 1.4", {"2.5.0"}, r":(fatura:IKP:(acik|gosterilen|liste:gosterilen)|kart:fatura:FKP:toplam)$"),
    (r"^rastgele-k40", "1.1 (d) / 1.2 (b) / 1.4 (KS41-1, avans) / 1.6", {"2.5.0"}, r":(fatura:KI\d+:(acik|gosterilen|liste:gosterilen)|kart:fatura:KF\d+:toplam)$"),
]
BEL_KALKAN = ("S-DKUD4586E-1", "1.6 ADAYI", "Y39-2", "KS39-1")
BEL_YENI = ("KS41-1", "1.6 — kendi kart Toplam")
d = json.load(open(sys.argv[1], encoding="utf-8"))
gecen = kalan = 0
satir = []
for f in d["fark"]:
    a = next((x for x in AILE if re.search(x[0], f["senaryo"])), None)
    neden = []
    if not a:
        neden.append("girdi maddesine bağlanamadı")
    elif "anahtar" not in f:
        if not (a[2] is None and "kayit" in (f.get("eski_hata") or "") and not f.get("yeni_hata")):
            neden.append("hata: eski %r yeni %r" % (f.get("eski_hata"), f.get("yeni_hata")))
    else:
        if f["kip"] not in a[2]:
            neden.append("kip %s'te fark (yalnız %s beklenir)" % (f["kip"], sorted(a[2])))
        neden += ["anahtar %s %r → %r" % (k, e, y) for k, e, y in f["anahtar"] if not re.search(a[3], k)]
        neden += ["belirsiz kalkan: " + b[:80] for b in f["belirsiz_kalkan"] if not any(x in b for x in BEL_KALKAN)]
        neden += ["belirsiz yeni: " + b[:80] for b in f["belirsiz_yeni"] if not any(x in b for x in BEL_YENI)]
    if neden:
        kalan += 1
        satir.append("✖ BEKLENMEYEN %s [%s]: %s" % (f["senaryo"], f["kip"], "; ".join(neden)[:400]))
    else:
        gecen += 1
        satir.append("  %s [%s] → %s (%d anahtar)" % (f["senaryo"], f["kip"], a[1], len(f.get("anahtar", []))))
print("\n".join(satir))
print("G3 özet: %s · farklı %d, sınıflanan %d, BEKLENMEYEN %d" % (json.dumps(d["ozet"]), len(d["fark"]), gecen, kalan))
aynı = d["ozet"]["ayni"]
print("# tests %d" % (aynı + gecen + kalan))
print("# pass %d" % (aynı + gecen))
print("# fail %d" % kalan)
sys.exit(0 if kalan == 0 else 1)
