# kc40 elle senaryo üreticisi — beklenen sayılar ELLE (KARARLAR §52 "Elle sayılar"); kâhin KOŞULMADAN yazılır.
import json, os, sys
OUT = sys.argv[1]
TL = lambda x: int(round(x * 100))
DIL = "destekofis-cari/3"

def kurgu(c, tur, tahsil, D, iade_adet):
    """tur: kurgu adı; tahsil: 10.12 bağsız 300 (kart tahsilatının dildeki karşılığı — §52 Y40-10); D: eski borç tutarı (tahsilli kurguda 11.12, tahsilsizde 01.11)."""
    a = [{"id": "c-" + c, "islem": "cari_ac", "ad": c, "isim": "Kc40 " + c, "tarih": "2026-09-01"},
         {"id": "f-" + c, "islem": "fatura", "ad": "F" + c, "cari": c, "tutar": "900", "adet": 3, "tarih": "2026-12-01", "taksit": {"sayi": 3, "ilkVade": "2027-02-01"}}]
    if tahsil:
        a.append({"id": "t-" + c, "islem": "tahsilat", "cari": c, "tutar": "300", "tarih": "2026-12-10"})
    if D:
        a.append({"id": "d-" + c, "islem": "fatura", "ad": "D" + c, "cari": c, "tutar": str(D), "tarih": "2026-12-11" if tahsil else "2026-11-01"})
    return a

def iade(c, adet, tarih="2027-01-10", ad=None):
    return {"id": "i-" + (ad or c), "islem": "iade", "ad": "I" + (ad or c), "fatura": "F" + c, "adet": adet, "tarih": tarih}

KURGU = {  # (tahsil, D, iade adet)
    "K1": (True, 0, 1), "K2": (True, 1000, 1), "K3": (False, 1000, 1), "K4": (False, 0, 1), "B2": (True, 1000, 3), "B3": (True, 200, 3)}

def bek(c, bakiye, gec, kt, kk, facik, dacik=None, iacik=None, iad=None):
    e = {"k1:cari:%s:bakiye" % c: TL(bakiye), "k1:cari:%s:gecikmis" % c: TL(gec), "k1:kart:fatura:F%s:toplam" % c: TL(kt), "k1:kart:fatura:F%s:kalan" % c: TL(kk),
         "k1:fatura:F%s:acik" % c: TL(facik)}
    if dacik is not None:
        e["k1:fatura:D%s:acik" % c] = TL(dacik)
    if iacik is not None:
        e["k1:fatura:I%s:acik" % (iad or c)] = TL(iacik)
    return e

def yaz(no, ad, bugun, aciklama, dayanak, adimlar, beklenen, yok=None, belirsiz=None):
    s = {"dil": DIL, "ad": "k40-%02d-c5c-%s" % (no, ad), "bugun": bugun, "aciklama": aciklama, "dayanak": dayanak, "adimlar": adimlar, "elleBeklenen": beklenen}
    if yok:
        s["elleYok"] = yok
    if belirsiz:
        s["elleBelirsiz"] = belirsiz
    with open(os.path.join(OUT, s["ad"] + ".json"), "w", encoding="utf-8") as f:
        f.write(json.dumps(s, ensure_ascii=False, indent=1) + "\n")

GEC = ["2027-01-15", "2027-02-15", "2027-03-15", "2027-04-15"]
BAK = {"2027-01-15": "15-01", "2027-02-15": "15-02", "2027-03-15": "15-03", "2027-04-15": "15-04"}
ORT = (" Kurgu (KARARLAR §52 Y40-10): F 01.12.2026 900 (3 × 300; vade 01.02 / 01.03 / 01.04.2027); 'kart tahsilatı 300' dilde YOK → 10.12 bağsız 300 + eski borç D 11.12 (tahsilsiz kurguda D 01.11); "
       "iade 10.01.2027 F'ye bağlı. Beklenenler ELLE (§52 'Elle sayılar'), kâhin koşulmadan.")
no = 1
# 1. 1.1 kararın örneği + geri ödenen iade (15.03)
a = [{"id": "c-E", "islem": "cari_ac", "ad": "E", "isim": "Kc40 E", "tarih": "2026-09-01"},
     {"id": "f-E", "islem": "fatura", "ad": "FE", "cari": "E", "tutar": "9000", "adet": 3, "tarih": "2026-12-01", "taksit": {"sayi": 3, "ilkVade": "2027-02-01"}},
     {"id": "i-E", "islem": "iade", "ad": "IE", "fatura": "FE", "adet": 1, "tarih": "2027-03-15"}]
a += kurgu("G", "G", False, 0, 1) + [{"id": "i-G", "islem": "iade", "ad": "IG", "fatura": "FG", "adet": 1, "tarih": "2027-01-10", "geri": "nakit"}]
a.append({"id": "k1", "islem": "kontrol", "gecikmis": True})
b = bek("E", 6000, 3000, 6000, 6000, 6000)
b.update(bek("G", 900, 600, 900, 900, 900))
b.update({"adim:i-E:durum": "ok", "adim:i-G:durum": "ok", "k1:fatura:IG:acik": 0})
yaz(no, "2b-s3-ornek-ve-geri-odenen-iade", "2027-03-15", "2.5.2 bakım 40 (KARARLAR §52 Y40-1): E — karar (4) 2B-S3'ün kendi örneği (3 × 3.000, ödemesiz, 15.03 iadesi 3.000 → vadesi en önce gelen açık taksit t1 küçülür; 15.03 gecikmiş 3.000; "
    "ders 59: son taksitten küçülen (B, mutant 335) 6.000). G — parası geri verilen iade (`geri: nakit`): kart değişmez (900), t1 + t2 gecikmiş 600 (ders 59: geri ödenen iadeyi kartı küçülten okuma — mutant 467 — "
    "kartı 600 yapar / susar). Elle, kâhin koşulmadan.", "KARARLAR §52 Y40-1; karar (4) 2B-S3 = A", a, b)
no += 1
# 2-4. 1.1 kilitsiz K2 / K3 / B2 / B3 + iade iptali (20.01) K2 / K3 — 15.01 / 15.02 / 15.03
KU = {"2027-01-15": {"AK2": 1000, "AK3": 1000, "AB2": 700, "AB3": 0},
      "2027-02-15": {"AK2": 1000, "AK3": 1000, "AB2": 700, "AB3": 0, "AI2": 1000, "AI3": 1300},
      "2027-03-15": {"AK2": 1000, "AK3": 1300, "AB2": 700, "AB3": 0, "AI2": 1300, "AI3": 1600}}
for g, gec in KU.items():
    a = []
    for c, k in (("AK2", "K2"), ("AK3", "K3"), ("AB2", "B2"), ("AB3", "B3")):
        t, D, n = KURGU[k]
        a += kurgu(c, k, t, D, n) + [iade(c, n)]
    if "AI2" in gec:
        for c, k in (("AI2", "K2"), ("AI3", "K3")):
            t, D, n = KURGU[k]
            a += kurgu(c, k, t, D, n) + [iade(c, n), {"id": "x-" + c, "islem": "fatura_iptal", "fatura": "I" + c, "tarih": "2027-01-20"}]
    a.append({"id": "k1", "islem": "kontrol", "gecikmis": True})
    b = {}
    b.update(bek("AK2", 1300, gec["AK2"], 600, 300, 300, 1000))
    b.update(bek("AK3", 1600, gec["AK3"], 600, 600, 600, 1000))
    b.update(bek("AB2", 700, 700, 300, 0, 0, 700))
    b.update(bek("AB3", -100, 0, 300, 0, 0, 0, 100))
    if "AI2" in gec:
        b.update(bek("AI2", 1600, gec["AI2"], 900, 600, 600, 1000))
        b.update(bek("AI3", 1900, gec["AI3"], 900, 900, 900, 1000))
    for c in gec:
        b["adim:i-%s:durum" % c] = "ok"
    yaz(no, "c7b-kilitsiz-iade-%s" % BAK[g], g, "2.5.2 bakım 40 (KARARLAR §52 Y40-1; Ç7b açılır — 2B-S3 = A, S238 = A): Dönem Kilidi HİÇ yok. AK2 / AK3 / AB2 / AB3 = kurgu K2 / K3 / B2 / B3; iade yazıldığı anda "
        "taksitli faturanın KENDİ kartı vadesi en önce gelen AÇIK taksitten küçülür, fazlası avans (bağsız → en eski açık borç D). AI2 / AI3 = K2 / K3 + 20.01 iade iptali (S238: aynı taksitlere geri büyür). "
        "Ders 59: son taksitten küçülen (335) AK3 15.02 1.300; iptalde son taksite (337) AI3 15.02 1.000 / AI2 15.03 1.000; fazlasını kartta borç bırakan (466) AB2 1.000." + ORT,
        "KARARLAR §52 Y40-1; §36 Y24-4 / Y24-5", a, b)
    no += 1
# 5-8. 1.2 kilitli K1..K4, B2, B3 + kilit dururken iade iptali (LI3) — 15.01 / 15.02 / 15.03 / 15.04
LG = {"LK1": [0, 0, 0, 300], "LK2": [1000, 1000, 1000, 1300], "LK3": [1000, 1000, 1300, 1600], "LK4": [0, 0, 300, 600], "LB2": [700] * 4, "LB3": [0] * 4, "LI3": [1000, 1300, 1600, 1900]}
for gi, g in enumerate(GEC):
    a = []
    for c, k in (("LK1", "K1"), ("LK2", "K2"), ("LK3", "K3"), ("LK4", "K4"), ("LB2", "B2"), ("LB3", "B3"), ("LI3", "K3")):
        t, D, n = KURGU[k]
        a += kurgu(c, k, t, D, n)
    a.append({"id": "kilit", "islem": "donem_kilitle", "tarih": "2026-12-31"})
    for c, k in (("LK1", "K1"), ("LK2", "K2"), ("LK3", "K3"), ("LK4", "K4"), ("LB2", "B2"), ("LB3", "B3"), ("LI3", "K3")):
        a.append(iade(c, KURGU[k][2]))
    a.append({"id": "x-LI3", "islem": "fatura_iptal", "fatura": "ILI3", "tarih": "2027-01-12"})
    a.append({"id": "k1", "islem": "kontrol", "gecikmis": True})
    b = {}
    b.update(bek("LK1", 300, LG["LK1"][gi], 900, 300, 300))
    b.update(bek("LK2", 1300, LG["LK2"][gi], 900, 300, 300, 1000))
    b.update(bek("LK3", 1600, LG["LK3"][gi], 900, 600, 600, 1000))
    b.update(bek("LK4", 600, LG["LK4"][gi], 900, 600, 600))
    b.update(bek("LB2", 700, LG["LB2"][gi], 900, 0, 0, 700))
    b.update(bek("LB3", -100, LG["LB3"][gi], 900, 0, 0, 0, 100))
    b.update(bek("LI3", 1900, LG["LI3"][gi], 900, 900, 900, 1000))
    for c in LG:
        b["adim:i-%s:durum" % c] = "ok"
    b["adim:x-LI3:durum"] = "ok"
    yaz(no, "kilitten-sonra-iade-%s" % BAK[g], g, "2.5.2 bakım 40 (KARARLAR §52 Y40-2; S-KS35-2 = A + S-UD4586-1 = A + BAŞ MİMAR): kilit 31.12.2026, iade 10.01.2027 (kilitten sonra) — taksitli faturanın KENDİ kartı "
        "KÜÇÜLMEZ (900); iade kendi kartının taksitlerini vadesi en önce gelen açıktan L itibarıyla açık kısmı kadar kapatır, artanı bağsız (D). LK1 = S-KS35-2'nin örneği (t3 300 açık, bakiye 300); LB2 = "
        "S-UD4586-1'in B2'si (gecikmiş 700, fatura açığı 0). LI3 = K3, kilit dururken iade 12.01 iptal (iade hiç olmamış gibi — Y40-4). Ders 59: kartı küçülten (443) LK2 kart 600; bağsız dağıtan (459) LK3 "
        "15.01 700; en yeniden kapatan (460) LK3 15.02 1.300; artanı düşen (461) LB2 1.000." + ORT, "KARARLAR §52 Y40-2 / Y40-4; §44 Y32-4", a, b)
    no += 1
# 9-17. 1.3 kilit kalkınca: (a) kaldırılır, (b) 30.11, (c) 15.12 — 15.01 / 15.03 / 15.04
UG = {"UB2": [700, 700, 700], "UK2": [1000, 1000, 1300], "UK3": [1000, 1300, 1600], "UK4": [0, 300, 600]}
MG = [0, 300, 600]  # M (Mevcut Borç kartı) kilit kalkınca: kart 600 (t2 / t3), gecikmiş
for kip, ktarih, kad in (("a", "", "kaldirilir"), ("b", "2026-11-30", "faturadan-once"), ("c", "2026-12-15", "fatura-ile-iade-arasi")):
    for gi, g in enumerate(["2027-01-15", "2027-03-15", "2027-04-15"]):
        a = []
        for c, k in (("UB2", "B2"), ("UK2", "K2"), ("UK3", "K3"), ("UK4", "K4")):
            t, D, n = KURGU[k]
            a += kurgu(c, k, t, D, n)
        a += [{"id": "c-M", "islem": "cari_ac", "ad": "M", "isim": "Kc40 M", "tarih": "2026-09-01"},
              {"id": "f-M", "islem": "fatura", "ad": "FM", "cari": "M", "tutar": "900", "adet": 3, "tarih": "2026-12-01"},
              {"id": "kt-M", "islem": "kart_ac", "ad": "KM", "cari": "M", "tutar": "900", "taksit": 3, "ilkVade": "2027-02-01", "tarih": "2026-12-02", "mevcut": True}]
        a.append({"id": "kilit", "islem": "donem_kilitle", "tarih": "2026-12-31"})
        for c, k in (("UB2", "B2"), ("UK2", "K2"), ("UK3", "K3"), ("UK4", "K4")):
            a.append(iade(c, KURGU[k][2]))
        a.append({"id": "i-M", "islem": "iade", "ad": "IM", "fatura": "FM", "adet": 1, "tarih": "2027-01-10"})
        a.append({"id": "kilit2", "islem": "donem_kilitle", "tarih": ktarih})
        if g >= "2027-01-20":
            a.append({"id": "kt-M2", "islem": "kart_tahsilat", "kayit": "KM", "tutar": "700", "tarih": "2027-01-20"})
        a.append({"id": "k1", "islem": "kontrol", "gecikmis": True})
        b = {}
        if kip in "ab":
            b.update(bek("UB2", 700, UG["UB2"][gi], 300, 0, 0, 700))
            b.update(bek("UK2", 1300, UG["UK2"][gi], 600, 300, 300, 1000))
            b.update(bek("UK3", 1600, UG["UK3"][gi], 600, 600, 600, 1000))
            b.update(bek("UK4", 600, UG["UK4"][gi], 600, 600, 600))
            b.update({"k1:cari:M:bakiye": TL(600), "k1:cari:M:gecikmis": TL(MG[gi]), "k1:kart:KM:toplam": TL(600), "k1:kart:KM:kalan": TL(600)})
            if g >= "2027-01-20":
                b["adim:kt-M2:durum"] = "ret"
        else:
            b.update(bek("UB2", 700, 700, 900, 0, 0, 700))
            b.update(bek("UK2", 1300, [1000, 1000, 1300][gi], 900, 300, 300, 1000))
            b.update(bek("UK3", 1600, [1000, 1300, 1600][gi], 900, 600, 600, 1000))
            b.update(bek("UK4", 600, [0, 300, 600][gi], 900, 600, 600))
            if g >= "2027-01-20":
                b["adim:kt-M2:durum"] = "ok"
                b["k1:cari:M:bakiye"] = TL(-100)
            else:
                b["k1:cari:M:bakiye"] = TL(600)
        for c in ("UB2", "UK2", "UK3", "UK4", "M"):
            b["adim:i-%s:durum" % c] = "ok"
        yaz(no, "kilit-%s-%s-%s" % (kip, kad, BAK[g]), g, "2.5.2 bakım 40 (KARARLAR §52 Y40-3; KS35-1 = A + S-UD4586-3 = A + BAŞ MİMAR 11:51): kilit 31.12.2026, iade 10.01.2027 (kilitten sonra), sonra kilit "
            + {"a": "KALDIRILIR → kural düşer, kart iadenin YAZILDIĞI anki kilitsiz planla HEMEN küçülür (UB2 300 / 0, gecikmiş 700; UK2 600 / 300, gecikmiş 1.000 — S-UD4586-3 A'nın sayıları; UK4 15.03 gecikmiş 300, bakiye 600 — KS35-1)",
               "b": "30.11.2026'ya (faturanın gününden önce) GERİ ALINIR → (a) ile aynı sayılar",
               "c": "15.12.2026'ya (fatura ile iade arasına) alınır → fatura hâlâ kilitli, kural sürer (kart 900)"}[kip]
            + ". M: Mevcut Borç kartı KM (900, faturanın tamamı) — kilit kalkınca kart 600'e küçülür, 20.01 kalanı aşan 700 Taksit Tahsilatı RET (BAŞ MİMAR 11:51 / S118 B + S165 A); kilit sürerken KABUL. "
            "Ders 59: kilit kalkınca kartı kilitteki hâlinde bırakan iki okuma — 462 (iade kapatmayı sürdürür: UB2 kart 900, M tahsilat kabul) ve 463 (hayalet: UB2 gecikmiş 100)." + ORT,
            "KARARLAR §52 Y40-3; §47 KS35-1", a, b)
        no += 1
# 18-19. 1.4 kilit kaldır → yeniden koy (B2 / K2 / K3) — 15.02 / 15.03
for gi, g in enumerate(["2027-02-15", "2027-03-15"]):
    a = []
    for c, k in (("RB2", "B2"), ("RK2", "K2"), ("RK3", "K3")):
        t, D, n = KURGU[k]
        a += kurgu(c, k, t, D, n)
    a.append({"id": "kilit", "islem": "donem_kilitle", "tarih": "2026-12-31"})
    for c, k in (("RB2", "B2"), ("RK2", "K2"), ("RK3", "K3")):
        a.append(iade(c, KURGU[k][2]))
    a += [{"id": "kilit0", "islem": "donem_kilitle", "tarih": ""}, {"id": "kilit2", "islem": "donem_kilitle", "tarih": "2026-12-31"}, {"id": "k1", "islem": "kontrol", "gecikmis": True}]
    b = {}
    b.update(bek("RB2", 700, 700, 900, 0, 0, 700))
    b.update(bek("RK2", 1300, 1000, 900, 300, 300, 1000))
    b.update(bek("RK3", 1600, [1000, 1300][gi], 900, 600, 600, 1000))
    for c in ("RB2", "RK2", "RK3"):
        b["adim:i-%s:durum" % c] = "ok"
    yaz(no, "kilit-kaldir-yeniden-koy-%s" % BAK[g], g, "2.5.2 bakım 40 (KARARLAR §52 Y40-4; S-UD4586-4 = A + BAŞ MİMAR ~11:29): kilit 31.12 → iade 10.01 → kilit kaldırılır (kart küçülür) → kilit yeniden 31.12 "
        "(kart AYNI taksitlerle geri büyür — kilitteki sayılar). RK3 15.03 gecikmiş 1.300 = S-UD4586-4'ün 'doğrusu'. Ders 59: geri büyümeyen (464) RK3 kart 600; geri gelen tutarı son taksite yazan (465) RK3 "
        "15.03 1.000 (RK2'de iki okuma aynı)." + ORT, "KARARLAR §52 Y40-4", a, b)
    no += 1
# 20-21. 1.4 kilit kaldır → iade iptal → yeniden koy (K2 / K3) — 15.02 / 15.03
for gi, g in enumerate(["2027-02-15", "2027-03-15"]):
    a = []
    for c, k in (("QK2", "K2"), ("QK3", "K3")):
        t, D, n = KURGU[k]
        a += kurgu(c, k, t, D, n)
    a.append({"id": "kilit", "islem": "donem_kilitle", "tarih": "2026-12-31"})
    for c, k in (("QK2", "K2"), ("QK3", "K3")):
        a.append(iade(c, KURGU[k][2]))
    a.append({"id": "kilit0", "islem": "donem_kilitle", "tarih": ""})
    for c in ("QK2", "QK3"):
        a.append({"id": "x-" + c, "islem": "fatura_iptal", "fatura": "I" + c, "tarih": "2027-01-16"})
    a += [{"id": "kilit2", "islem": "donem_kilitle", "tarih": "2026-12-31"}, {"id": "k1", "islem": "kontrol", "gecikmis": True}]
    b = {}
    b.update(bek("QK2", 1600, [1000, 1300][gi], 900, 600, 600, 1000))
    b.update(bek("QK3", 1900, [1300, 1600][gi], 900, 900, 900, 1000))
    for c in ("QK2", "QK3"):
        b["adim:i-%s:durum" % c] = "ok"
        b["adim:x-%s:durum" % c] = "ok"
    yaz(no, "kilit-kaldir-iade-iptal-yeniden-koy-%s" % BAK[g], g, "2.5.2 bakım 40 (KARARLAR §52 Y40-4; S238 = A): kilit 31.12 → iade 10.01 → kilit kaldırılır (kart küçülür) → 16.01 iade iptali (kart AYNI taksitlere "
        "geri büyür) → 17.01 kilit yeniden (iadesiz cari). Ders 59: iptalde son taksite (337) QK3 15.02 1.000, QK2 15.03 1.000." + ORT, "KARARLAR §52 Y40-4; §37 S238", a, b)
    no += 1
# 22-23. 1.6 S-DKUD4586E-1 — K3 / K2 iki iade, ilki iptal — 15.02 / 15.03
for gi, g in enumerate(["2027-02-15", "2027-03-15"]):
    a = []
    for c, k in (("PK3", "K3"), ("PK2", "K2")):
        t, D, n = KURGU[k]
        a += kurgu(c, k, t, D, n)
    a.append({"id": "kilit", "islem": "donem_kilitle", "tarih": "2026-12-31"})
    for c in ("PK3", "PK2"):
        a += [iade(c, 1, "2027-01-10", c + "a"), iade(c, 1, "2027-01-12", c + "b"), {"id": "x-" + c, "islem": "fatura_iptal", "fatura": "I" + c + "a", "tarih": "2027-01-14"}]
    a.append({"id": "k1", "islem": "kontrol", "gecikmis": True})
    b = {"k1:cari:PK3:bakiye": TL(1600), "k1:cari:PK2:bakiye": TL(1300), "k1:kart:fatura:FPK3:toplam": TL(900), "k1:kart:fatura:FPK2:toplam": TL(900),
         "k1:kart:fatura:FPK3:kalan": TL(600), "k1:kart:fatura:FPK2:kalan": TL(300), "k1:fatura:FPK3:acik": TL(600), "k1:fatura:FPK2:acik": TL(300)}
    for c in ("PK3", "PK2"):
        b.update({"adim:i-%sa:durum" % c: "ok", "adim:i-%sb:durum" % c: "ok", "adim:x-%s:durum" % c: "ok"})
    if gi == 0:
        b["k1:cari:PK2:gecikmis"] = TL(1000)
        yok = ["k1:cari:PK3:gecikmis"]
    else:
        b["k1:cari:PK3:gecikmis"] = TL(1300)
        yok = ["k1:cari:PK2:gecikmis"]
    yaz(no, "s-dkud4586e-1-iki-iade-ilki-iptal-%s" % BAK[g], g, "2.5.2 bakım 40 (KARARLAR §52 Y40-6; S-DKUD4586E-1 = B — BİLİNEN SINIF, beklenen A): kilit 31.12; aynı taksitli faturaya kilitten sonra iki iade (10.01, 12.01; "
        "1'er adet), 14.01 ilki iptal. A (yazıldığı anki taksit) ↔ B (o anki en eski açık): PK3 15.02 1.300 ↔ 1.000 (SUS), 15.03 1.300 = 1.300 (değer); PK2 15.02 1.000 = 1.000 (değer), 15.03 1.300 ↔ 1.000 (SUS). "
        "Bakiye / kart / fatura açığı iki okumada aynı (değer). Ders 59: SUS'u kaldıran (468) → `elleYok` kırmızı." + ORT, "KARARLAR §52 Y40-6", a, b, yok, [["S-DKUD4586E-1 = B"]])
    no += 1
print(no - 1)
