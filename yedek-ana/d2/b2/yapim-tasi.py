# 2.5.2 ana oturum — SON ADAY: YAPIM AŞAMASI listesi → BİLİNEN listesi (S-BITIS-1 = A (4), kullanıcı 10.12.2026 ~18:12 UTC:
# "YAPIM kapısı mekanik (kullanıcının ertelediği Ç5-C / Gider Ödemesi / K1–K5 paketleri BILINEN'e — release.mjs liste BOŞ ister)";
# "yalnız kâhinin eksiğiyse gerekçesiyle BILINEN'e (bakım 2.5.3)"; BM-BITIS-SUZGEC (i): KALEM-KALAN "son adayda gerekçesiyle bilinen farklara taşınır").
# Kullanım: python3 -I yapim-tasi.py <ağaç> <beklenen yapım listesi (yapim-sonra.json)>
# Ne yapar: (1) ağaçtaki YAPIM-ASAMASI.json beklenen listeyle BAYT BAYT aynı olmalı (değilse durur); (2) yeni 6 kaydı ve 2 etiketi elle ayrıştırır;
# (3) her kaydı kodsuz gerekçeyle BILINEN.json'a ekler — `kural: "2.5.0"` (YAPIM yalnız 2.5.0 kipinde uygulanıyordu: kos.mjs YAPIM_UYGULANIR;
# BILINEN'in `kural` alanı KİP süzgecidir, kâhinin kural metni `kahinKurali` alanına gider); (4) YAPIM kayıtlarını boşaltır (öbür alanlar aynen);
# (5) iki dosyayı aynı biçimle yazar (girinti 1, sonda satır sonu — önce özgün dosyanın yeniden yazımı bayt bayt denetlenir).
# DERS 5: BILINEN.json kâhin klasöründe — gerekçelerde programın dosya / işlev adı YOK (YAPIM notlarındaki kod ayrıntısı taşınmaz; git geçmişinde kalır).
import json, sys, collections

AGAC, BEKLENEN = sys.argv[1], sys.argv[2]
YAPIM = AGAC + "/test/bagimsiz/cari/YAPIM-ASAMASI.json"
BILINEN = AGAC + "/test/bagimsiz/cari/BILINEN.json"

def dok(x):
    return json.dumps(x, ensure_ascii=False, indent=1) + "\n"

ham_y = open(YAPIM, encoding="utf-8").read()
ham_b = open(BILINEN, encoding="utf-8").read()
assert ham_y == open(BEKLENEN, encoding="utf-8").read(), "ağaçtaki YAPIM listesi beklenen üretimle aynı değil — dur"
Y, B = json.loads(ham_y), json.loads(ham_b)
assert dok(Y) == ham_y, "YAPIM biçimi yeniden yazımda değişiyor — dur"
assert dok(B) == ham_b, "BILINEN biçimi yeniden yazımda değişiyor — dur"
K = Y["kayitlar"]
assert len(K) == 622, len(K)
assert len(B["kayitlar"]) == 11, len(B["kayitlar"])
assert all("kural" not in e or e["kural"] in ("2.4.4", "2.4.5", "2.4.6", "2.4.9", "2.5.0") for e in B["kayitlar"])

# ── (2) elle ayrıştırma
KALEM = "Birleşik düzeltme turu — ayrı POS iadesi kaleminin Kalan'ı (BM-KALEM-KALAN)"
D82 = "Birleşik düzeltme turu — d82 kilitsiz iade belgesi (KTA-2 gerilemesi)"
KS382 = "KS38-2 = B gösterimi — iade hareketi carinin hareketlerinde kalır (kâhin temsili)"
elle = {
    ("d85-c5c-s-kc37-1-sus-kalanlar", "k1:hareket:i1:var"): KS382,
    ("d85-c5c-s-kc37-1-sus-kalanlar", "k1:hareket:i2:var"): KS382,
    ("d92-c5c-ks38-2-kilit-kaldirilir", "k1:hareket:i2:var"): KS382,
    ("d88-c5c-ks38-1-bagsiz-pos-iade-08-01", "k1:hareket:i1:kalan"): KALEM,
    ("d89-c5c-ks38-1-bagsiz-pos-iade-20-01", "k1:hareket:i1:kalan"): KALEM,
    ("d93-c5c-ks38-2-kilit-araya-alinir", "k1:hareket:i2:kalan"): KALEM,
    # PAKET ETİKETİ DEĞİŞEN 2: üretici S92 / S93 yüzünden 'Ç5-B tur 2' verdi; taban listesindeki ana oturum etiketi Ç5-C (SE2 notu; değer değişmedi)
    ("d64-c5c-s260-yeni-kart-siniri", "k1:cari:SA:gecikmis"): "Ç5-C",
    ("d64-c5c-s260-yeni-kart-siniri", "k1:cari:SD:gecikmis"): "Ç5-C",
}
gorulen = set()
for k in K:
    a = (k["senaryo"], k["anahtar"])
    if a in elle:
        beklenen_eski = "Ç5-B tur 2" if elle[a] == "Ç5-C" else "AYRIŞTIRILMADI"
        assert k["paket"] == beklenen_eski, (a, k["paket"])
        k["paket"] = elle[a]
        gorulen.add(a)
assert gorulen == set(elle), set(elle) - gorulen
assert not any(k["paket"] == "AYRIŞTIRILMADI" for k in K)

# ── (3) gerekçeler (kodsuz)
ORTAK = ("2.5.2 SON ADAY — YAPIM listesinden taşındı (S-BITIS-1 = A (4), KULLANICI 10.12.2026 ~18:12 UTC, AYNEN: \"önerini uygula, öz eleştirelerini "
         "bundan sonraki adımlarda göz önünde tut\" — kural: 'YAPIM kapısı mekanik: kullanıcının ertelediği Ç5-C / Gider Ödemesi / K1–K5 paketleri BILINEN'e; "
         "yalnız kâhinin eksiğiyse gerekçesiyle BILINEN'e, bakım 2.5.3'). ")
KAYNAK = {
    "Ç5-C": ORTAK + "Ödeme Hatırlatma (Ç5-C) kodu SONRAKİ SÜRÜME — KULLANICI 04.12.2026 17:24 UTC (BM-SORU-11), AYNEN: \"ödeme hatırlatma adımları ile "
            "gider ödemesi kodu kalsın diğer sürüme diye düşünüyorum. devir zincirini tamamlayıp yapalım uygunsa?\". Kâhin beklentisi DOĞRU kalır.",
    "Gider Ödemesi (GÖ)": ORTAK + "Gider Ödemesi kodu SONRAKİ SÜRÜME — KULLANICI 04.12.2026 17:24 UTC (BM-SORU-11), AYNEN: \"ödeme hatırlatma adımları ile "
            "gider ödemesi kodu kalsın diğer sürüme diye düşünüyorum. devir zincirini tamamlayıp yapalım uygunsa?\". Kâhin beklentisi DOĞRU kalır.",
    "K1–K5 birleşik tur": ORTAK + "K1–K5 küçük düzeltmeleri SONRAKİ SÜRÜME — KULLANICI 04.12.2026 17:42 UTC S-KAPSAM-1 = A (BM-SORU-12), AYNEN: \"önerini uygula,\". "
            "Kâhin beklentisi DOĞRU kalır.",
    KALEM: ORTAK + "BAŞ MİMAR KARARI BM-BITIS-SUZGEC (i) (10.12.2026 18:24 UTC; bitiş çizgisinin (2) süzgeci): görünüm, para değil → 2.5.3. Kâhin beklentisi DOĞRU kalır.",
    D82: ORTAK + "KULLANICI 10.12.2026 21:14 UTC S-D82-1 = A (BM-SORU-29), AYNEN: \"önerini uygula\" — program 2.5.1 gibi kalır, kâhinin beklentisi 2.5.3 bakımında "
            "düzeltilir. BU KAYITTA KÂHİN BEKLENTİSİ YANLIŞ (liste başlığındaki 'kâhin doğru kalır' varsayımının istisnası).",
    KS382: ORTAK + "BAŞ MİMAR (kâhinin temsil eksiği; S-BITIS-1 (4)): KS38-2 = B (KULLANICI 10.12.2026 16:03 UTC, BM-SORU-25, AYNEN: \"Önerilerini uygula\" — programın "
            "bugünkü davranışı, program değişmez). Kâhin temsili 2.5.3 bakımında düzeltilir. BU KAYITTA KÂHİN BEKLENTİSİ YANLIŞ (temsil).",
}
NEDEN = {
    "Ç5-C": "Ödeme Hatırlatma'nın yeni kuralları (kime / kart sınırı / gecikmiş anlamı) programda yok; program 2.5.1 gibi.",
    "Gider Ödemesi (GÖ)": "Senaryonun Gider Ödemesi adımları programa gönderilmedi (özellik yok); bu kayıttaki fark o adımlardan sonra.",
    "K1–K5 birleşik tur": "Taksit kartının gösterdiği Toplam / Ödenen (ve kart küçülünce okunamayan taksit satırı) — kartın Kalan'ı ve cari bakiyesi iki tarafta aynı; "
                          "kilitten sonraki iadenin borç sırası kısmı 2.5.2'de yazıldı.",
    KALEM: "Ayrı POS iadesi kaleminin cari hareketinde Kalan alanı yok; kalemin kalanı Takvim / Vade Takip / Nakit Akış projeksiyonunda kâhinle aynı; "
           "bakiye ve gecikmiş aynı.",
    D82: "Fazla ödenmiş taksitli faturaya kilit yokken yazılan iadenin belgesi açık kalemlerde görünmez (program ve 2.5.1); kâhin 300 açık bekliyor; bakiye iki tarafta doğru.",
    KS382: "Kilit tahsilattan önceye alınınca / kaldırılınca ayrı borç kalemi kalkar: program iadenin 'POS İadesi' cari hareketini hareketlerde tutar, kalem Takvim'de "
           "ve Nakit Akış projeksiyonunda YOK (kâhinle aynı); bakiye, gecikmiş ve açık fatura kâhinle aynı — kâhin kalkmayı hareketin silinmesi diye temsil ediyor.",
}
DOGRULAMA = ("ana oturum 10.12.2026: B2 sınama ağacı (birleşik ağaç 7244baf60 + KC-39 a06d68e4d birleşimi + koşucu eşlemesi) varsayılan koşu "
             "(kos.mjs --yapim-asamasi-yaz, TZ=UTC, 22:35–22:48 UTC) değerleri AYNEN; paket farkı yapim-fark.py ile okundu (kapanan 6, yeni 6, değeri değişen 0); "
             "iki TZ kâhin koşusu t252-b2'de")
EK_DOGRULAMA = {
    KS382: "; d85 / d92'de kâhinin takvim / projeksiyon 'yok' beklentisi ve bakiye / gecikmiş / açık fatura programla TUTTU (fark yalnız hareketin varlığı)",
}
yeni = []
for k in K:
    p = k["paket"]
    assert p in KAYNAK, p
    yeni.append({
        "senaryo": k["senaryo"], "anahtar": k["anahtar"], "kaynak": KAYNAK[p], "beklenen": k["beklenen"], "program": k["program"],
        "neden": NEDEN[p], "dogrulama": DOGRULAMA + EK_DOGRULAMA.get(p, ""), "kural": "2.5.0", "paket": p, "sinif": k["sinif"], "kahinKurali": k["kural"],
    })
ad = lambda e: (e["senaryo"], e["anahtar"])
eski_adlar = {ad(e) for e in B["kayitlar"]}
assert not any(ad(e) in eski_adlar for e in yeni), "çift kayıt"
assert len({ad(e) for e in yeni}) == len(yeni)
assert not any(ch in e["senaryo"] + e["anahtar"] for e in yeni for ch in "*?[]")

B["aciklama"] += (" · 2.5.2 SON ADAY (10.12.2026; S-BITIS-1 = A (4), kullanıcı kararı): YAPIM listesinin 622 kaydı buraya taşındı (`kural: \"2.5.0\"` — YAPIM listesi "
                  "yalnız 2.5.0 kipinde uygulanıyordu; kâhinin kural metni `kahinKurali` alanında; `paket` = YAPIM paketi). Kullanıcının ERTELEDİĞİ paketler (Ödeme "
                  "Hatırlatma Ç5-C, Gider Ödemesi, K1–K5) ve 2.5.3'e bırakılan görünüm farkı (ayrı POS iadesi kaleminin Kalan'ı) kâhin beklentisi DOĞRU kalan farklardır; "
                  "d82 ve 'KS38-2 = B gösterimi' kayıtlarında kâhin beklentisi YANLIŞTIR (kaynak alanında yazar; kâhin 2.5.3 bakımında düzeltilir). release.mjs boş YAPIM "
                  "listesi ister.")
B["kayitlar"].extend(yeni)
Y["kayitlar"] = []
open(BILINEN, "w", encoding="utf-8").write(dok(B))
open(YAPIM, "w", encoding="utf-8").write(dok(Y))
print("taşınan:", len(yeni), "· BILINEN:", len(B["kayitlar"]), "· YAPIM:", len(Y["kayitlar"]))
print("paketler:", collections.Counter(e["paket"] for e in yeni).most_common())
