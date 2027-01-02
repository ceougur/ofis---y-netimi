#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Rastgele UX18 senaryosu üretici (dil "destekofis-cari/1"; ders 17 rastgele sıra). Tohumlu, belirlenimli.

  python3 -I test/bagimsiz/cari/uretici.py --tohum 3 --islem 60 > senaryo.json
  python3 -I test/bagimsiz/cari/uretici.py --tur s1 --tohum 3 --islem 60 > senaryo.json   # /3 (2.4.5 madde 6, S1 + K6.1–K6.4)
  python3 -I test/bagimsiz/cari/uretici.py --tur m2 --tohum 3 --islem 120 > senaryo.json  # bakım 30 (§42): Değersiz sınırı sınıfı (girdi §3 madde 13)
  python3 -I test/bagimsiz/cari/uretici.py --tur c5c --tohum 3 --islem 120 > senaryo.json # bakım 31 (§43): Ödeme Hatırlatma alıcı işlevi
  python3 -I test/bagimsiz/cari/uretici.py --tur m28 --tohum 3 --islem 120 > senaryo.json # bakım 32 (§44): kilit sınırında bağ
  python3 -I test/bagimsiz/cari/uretici.py --tur k40 --tohum 3 --islem 60 > senaryo.json  # bakım 40 (§52): kilit ↔ taksitli faturanın kendi kartına iade
  python3 -I test/bagimsiz/cari/uretici.py --tur k54 --tohum 3 --islem 60 > senaryo.json  # bakım 54 (§66): iki / üç Mevcut Borç kartı, çoğu kısmen bölünmüş
  python3 -I test/bagimsiz/cari/uretici.py --tur k55 --tohum 3 --islem 60 > senaryo.json  # bakım 55 (§67): iki / üç iş, her işin kartı; iade, borç / kart silme ve geri alınmaları
  python3 -I test/bagimsiz/cari/uretici.py --tur k56 --tohum 3 --islem 60 > senaryo.json  # bakım 56 (§68): kartta indirim, Mahsup Et, iki / üç iade ve geri alınmaları

--tur s1 (24.10.2026, 2.4.5 kâhini): iki müşteri (D, E) + bir tedarikçi (S); Açılış Bakiyesi (vadeli/vadesiz, tedarikçide alacak yönlü), satış ve alış
faturaları, elle Borç / Alacak (Vade Tarihi, Beklenen Ödeme Tarihi; ara sıra kaydın tarihinden önce ya da biçimsiz → 400 beklenir), KS7 bağsız kapatıcılar (faturasız stok
Satış İadesi, Şüpheli Alacağa Al + Değersiz Alacak Yaz) ve KS7.1 tedarikçiye nedensiz stok çıkışı (yükümlülük), bağsız ve faturaya bağlı
tahsilat / ödeme, bağsız alınan çek + karşılıksız, hareket silme / Silinenler'den geri yükleme, Düzenle (tutar / vade / beklenen), Cari görüntüleme yetkisi
kaldırılmış kullanıcı (yarı tohumda). UX18 akışından AYRI (rastgele-ux18-<t> değişmez). Ufkun sınır günü (bugün + 7, KS5 dahil) de üretilir.
2.4.6 (25.10.2026, KS8–KS10): müşteriye cari Ödeme (iade geri ödemesi — geri ödenmemiş stok iadesi varken: tam / kısmi / fazla), tedarikçiye faturasız Alış İadesi
(preturn; madde 10) ve tedarikçiden geri Tahsilat (KS9 simetri); Projeksiyon denetimleri (KS10) her kontrolde kâhinden.

Üç müşteri + bir tedarikçi; satış faturaları (bazısı kendi çekiyle), bağsız/bağlı nakit tahsilat, faturaya bağlı/bağsız alınan
çek/senet, karşılıksız, tahsil, ciro, evrak sil / geri yükle, bağ değiştir, fatura iptali; her ~10 adımda kontrol.
Geçerlilik (senaryo kurmaz): fatura tarihleri artan (VUK sıra-tarih), bağlı nakit tahsilat faturanın o anki açığını aşmaz,
evrak işlemi yalnız portföydeki evrakta, iptal edilen faturada bağlı nakit ya da kendi evrakı yok, silinen evrakın geçmişi yok.
Açıklar kısıt için kâhin modeliyle (model.py) hesaplanır; programdan hiçbir şey okunmaz.
"""
import importlib.util
import json
import os
import random
import sys
from datetime import date, timedelta

BURASI = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("kahin_cari_model", os.path.join(BURASI, "model.py"))
M = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(M)
# 2.5.0 (06.11.2026, KARARLAR.md §13): üretimdeki kısıtlar (bağlı tahsilatın üst sınırı = faturanın o anki açığı vb.) 2.4.9 modeliyle hesaplanır — rastgele senaryolar bayt bayt
# aynı kalır; 2.5.0 kâhini onları kendi kuralıyla (tek yükümlülük kuyruğu) değerlendirir (açığı aşan bağlı tahsilatın fazlası bağsız alacaktır — C13.4 (3)).
URETIM_KURALI = "2.4.9"


def tl(k):
    return "%d,%02d" % (k // 100, k % 100)


def para(k):
    """kuruş → "1.234,56 ₺" (tablo hücresi)."""
    tam = "{:,}".format(k // 100).replace(",", ".")
    return "%s,%02d ₺" % (tam, k % 100)


def tckn(rt):
    """Geçerli TCKN (GİB/NVİ denetim haneleri): 10. hane = ((1+3+5+7+9) × 7 − (2+4+6+8)) mod 10, 11. hane = ilk 10 hanenin toplamı mod 10."""
    d = [rt.randint(1, 9)] + [rt.randint(0, 9) for _ in range(8)]
    d10 = ((d[0] + d[2] + d[4] + d[6] + d[8]) * 7 - (d[1] + d[3] + d[5] + d[7])) % 10
    return "".join(map(str, d + [d10, (sum(d) + d10) % 10]))


def vkn(rt, gecerli=True):
    """VKN (GİB sağlama hanesi); gecerli=False → sağlama hanesi bilerek bozuk."""
    ilk = "".join(str(rt.randint(0, 9)) for _ in range(9))
    for c in range(10):
        if M.vkn_gecerli(ilk + str(c)) == gecerli:
            return ilk + str(c)
    return ilk + "0"


def rastgele_tablo(rt, tohum):
    """/2 (23.10.2026, K1–K3 [KULLANICI]): carisiz tablo kayıtları — dönem sekmeleri ("2025 Aidat" / "2026 Aidat"; aynı sekmede tekrar eden ve iki sekmede ortak
    dosya no), Kalan'sız Tutar + Tahsil Edilen (ödenen > tutar dahil), Toplam Borç + Kalan Borç (Kalan boş / 0), tek tutar + "Kalan Gün", Ödeme Sözleri."""
    n = [0]

    def yeni():
        n[0] += 1
        return "T%d/%03d" % (tohum, n[0]), "Tablo Kişi %d-%d" % (tohum, n[0])

    def tutar():
        return rt.choice([rt.randint(1, 99) * 100, rt.randint(100, 900000)]) * 1
    sekmeler = []
    aidat25, aidat26 = [], []
    ortak = [yeni() for _ in range(rt.randint(0, 2))]
    for no, ad in [yeni() for _ in range(rt.randint(1, 3))] + ortak:
        for _ in range(rt.choice([1, 1, 2, 3])):  # K1: aynı sekmede tekrar
            aidat25.append({"no": no, "isim": ad, "hucreler": {"Telefon": "", "Tutar": para(tutar())}})
    for no, ad in [yeni() for _ in range(rt.randint(1, 3))] + ortak:  # K2: ortak dosya no iki dönem sekmesinde
        for _ in range(rt.choice([1, 1, 2])):
            aidat26.append({"no": no, "isim": ad, "hucreler": {"Telefon": "", "Tutar": para(tutar())}})
    sekmeler.append({"ad": "2025 Aidat", "tur": "serbest", "basliklar": ["Telefon", "Tutar"], "kayitlar": aidat25})
    sekmeler.append({"ad": "2026 Aidat", "tur": "serbest", "basliklar": ["Telefon", "Tutar"], "kayitlar": aidat26})
    servis = []
    for no, ad in [yeni() for _ in range(rt.randint(1, 3))]:
        t = tutar()
        o = rt.choice([0, t // 2, t, t + rt.randint(1, 50000)])  # ödenen > tutar → 0
        servis.append({"no": no, "isim": ad, "hucreler": {"Telefon": "", "Tutar": para(t), "Tahsil Edilen": para(o)}})
    sekmeler.append({"ad": "Okul Servisi", "tur": "serbest", "basliklar": ["Telefon", "Tutar", "Tahsil Edilen"], "kayitlar": servis})
    borclu = []
    for no, ad in [yeni() for _ in range(rt.randint(1, 3))]:
        t = tutar()
        kalan = rt.choice(["", para(0), para(rt.randint(0, t))])
        borclu.append({"no": no, "isim": ad, "hucreler": {"Telefon": "", "Toplam Borç": para(t), "Kalan Borç": kalan}})
    sekmeler.append({"ad": "Borçlular", "tur": "serbest", "basliklar": ["Telefon", "Toplam Borç", "Kalan Borç"], "kayitlar": borclu})
    kira = [{"no": no, "isim": ad, "hucreler": {"Telefon": "", "Aylık Ücret": para(tutar()), "Kalan Gün": str(rt.randint(1, 30))}}
            for no, ad in [yeni() for _ in range(rt.randint(1, 2))]]
    sekmeler.append({"ad": "Kira", "tur": "serbest", "basliklar": ["Telefon", "Aylık Ücret", "Kalan Gün"], "kayitlar": kira})
    hepsi = aidat25 + aidat26 + servis + borclu
    soz = [{"no": r["no"], "isim": r["isim"], "tarih": "2026-07-0%d" % rt.randint(1, 9), "tutar": "%d" % rt.randint(1, 5000)}
           for r in rt.sample(hepsi, min(len(hepsi), rt.randint(0, 2)))]
    soz += [{"no": no, "isim": ad, "tarih": "2026-07-05", "tutar": "%d" % rt.randint(1, 5000)} for no, ad in [yeni() for _ in range(rt.randint(0, 1))]]
    if soz:
        sekmeler.append({"ad": "Ödeme Sözleri", "tur": "soz", "kayitlar": soz})
    # C3 ([KULLANICI] 23.10.2026) kişi gruplaması: ortak/yer tutucu kimlik FARKLI adlarda, aynı ad iki kimlik (+ bazen aynı kimlikle ikinci dosya), kimliksiz +
    # kimlikli aynı ad, iki sekmede aynı kişi (kimlik sütunu olmayan "2026 Aidat"ta aynı adın kimliksiz yeni dosyası), farklı ad aynı gerçek TCKN. Başlık adı
    # kara kutu yoklamasındaki tanınan adlardan (ORTAM). Yer tutucular sağlama hanesi tutmaz → kimlik sayılmaz (ad kuralı; baş mimar kararı 23.10).
    baslik = rt.choice(["TC Kimlik No", "TCKN", "Kimlik No"])
    uye = []
    satir = lambda no, ad, kim: {"no": no, "isim": ad, "hucreler": {"Telefon": "", baslik: kim, "Tutar": para(tutar())}}  # noqa: E731
    yer = rt.choice(["11111111111", "0000000000", "2222222222"])
    for no, ad in [yeni() for _ in range(rt.randint(2, 3))]:
        uye.append(satir(no, ad, yer))
    (no1, ad1), (no2, _) = yeni(), yeni()
    k1, k2 = tckn(rt), tckn(rt)
    uye += [satir(no1, ad1, k1), satir(no2, ad1, k2)]
    if rt.random() < 0.5:
        uye.append(satir(yeni()[0], ad1, k1))
    (no3, ad3), (no4, _) = yeni(), yeni()
    k3 = tckn(rt)
    uye += [satir(no3, ad3, k3), satir(no4, ad3, "")]
    aidat26.append({"no": yeni()[0], "isim": ad3, "hucreler": {"Telefon": "", "Tutar": para(tutar())}})
    if rt.random() < 0.5:
        no5, ad5 = yeni()
        uye.append(satir(no5, ad5, k3))
    # Kimliksiz satır (baş mimar kararı 23.10): çok kimlikli adın (ad1) aynı dosya no'lu kimliksiz satırı kimlik sütunu olmayan sekmede → o kişiye katılır;
    # aynı dosya no'su olmayan kimliksiz kaydı → adın kimliksiz grubu (ayrı kişi); tek kimlikli adda yer tutucu değer → kimliksiz → tek kimliğe katılır.
    aidat26.append({"no": no1, "isim": ad1, "hucreler": {"Telefon": "", "Tutar": para(tutar())}})
    if rt.random() < 0.5:
        uye.append(satir(yeni()[0], ad1, ""))
    uye.append(satir(yeni()[0], ad3, yer))  # mutant 33 her tohumda: geçersiz değer kimlik sayılırsa ad3 iki kişiye bölünür
    rt.shuffle(uye)
    sekmeler.append({"ad": "Üyeler", "tur": "serbest", "basliklar": ["Telefon", baslik, "Tutar"], "kayitlar": uye})
    # KİMLİK SÜTUNU TUTAR DEĞİLDİR (baş mimar kararı 23.10): "Vergi No" başlıklı sekme, geçerli ve geçersiz VKN karışık; geçerli VKN aynı adı ayırır, geçersiz
    # değer kimlik sayılmaz (ad kuralı), aynı geçersiz değer farklı adlarda.
    vb = rt.choice(["Vergi No", "Vergi Numarası", "Vergi Kimlik"])
    firma = lambda no, ad, v: {"no": no, "isim": ad, "hucreler": {"Telefon": "", vb: v, "Tutar": para(tutar())}}  # noqa: E731
    fr = []
    (f1, fa1), (f2, _) = yeni(), yeni()
    v1, v2 = vkn(rt), vkn(rt)
    fr += [firma(f1, fa1, v1), firma(f2, fa1, v2)]
    if rt.random() < 0.5:
        fr.append(firma(yeni()[0], fa1, v1))
    if rt.random() < 0.5:
        fr.append(firma(yeni()[0], fa1, ""))
    (f3, fa3), (f4, _) = yeni(), yeni()
    fr += [firma(f3, fa3, vkn(rt, False)), firma(f4, fa3, "")]
    bozuk = vkn(rt, False)
    fr += [firma(no, ad, bozuk) for no, ad in [yeni() for _ in range(2)]]
    rt.shuffle(fr)
    sekmeler.append({"ad": "Firmalar", "tur": "serbest", "basliklar": ["Telefon", vb, "Tutar"], "kayitlar": fr})
    # VERGİ SÜTUNU BORÇ DEĞİLDİR ([KULLANICI] 23.10.2026 karar A): Fatura No + Müşteri + Tutar + vergi sütunu + Genel Toplam + Vade (yarı tohumlarda Tahsil Edilen);
    # adlar tekil (Fatura No'lu sekmede kayıt anahtarı rapordan adla çözülür).
    vs = rt.choice(["KDV", "Vergi", "Vergi Tutarı", "Stopaj", "Tevkifat", "ÖTV"])
    tahsil = rt.random() < 0.5
    fb = ["Telefon", "Tutar", vs, "Genel Toplam"] + (["Tahsil Edilen"] if tahsil else []) + ["Vade"]
    fat = []
    for i in range(rt.randint(2, 4)):
        _, ad = yeni()
        t = tutar()
        v = t * rt.choice([1, 8, 10, 18, 20]) // 100
        h = {"Telefon": "", "Tutar": para(t), vs: para(v), "Genel Toplam": para(t + v), "Vade": "%02d.07.2026" % rt.randint(1, 28)}
        if tahsil:
            h["Tahsil Edilen"] = para(rt.choice([0, (t + v) // 2, t + v, t + v + rt.randint(1, 5000)]))
        fat.append({"no": "F%d-%03d" % (tohum, n[0]), "isim": ad, "hucreler": h})
    sekmeler.append({"ad": "Faturalar", "tur": "serbest", "ilk": ["Fatura No", "Müşteri"], "basliklar": fb, "kayitlar": fat})
    rt.shuffle(sekmeler)  # sekme sırası (K2 04:09: farklı sekmedeki aynı dosya no ayrı borç — sonuç sıradan bağımsız)
    return {"id": "tablo", "islem": "tablo_yukle", "sekmeler": sekmeler}


def uret(tohum, islem):
    rnd = random.Random(tohum)
    bugun = date(2026, 6, 30)
    gun = date(2026, 3, 2)
    adimlar = [{"id": "c-a", "islem": "cari_ac", "ad": "A", "isim": "Rastgele Alfa %d" % tohum},
               {"id": "c-b", "islem": "cari_ac", "ad": "B", "isim": "Rastgele Beta %d" % tohum},
               {"id": "c-c", "islem": "cari_ac", "ad": "C", "isim": "Rastgele Gama %d" % tohum},
               {"id": "c-t", "islem": "cari_ac", "ad": "T", "isim": "Rastgele Tedarik %d" % tohum, "tur": "tedarikci"}]
    # /2 (23.10.2026): carisiz rastgele tablo (K1–K3) ve yarı tohumlarda Kasa yetkisi kaldırılmış kullanıcı (K5); ayrı akış — UX18 dizisi değişmez
    rt = random.Random(tohum * 7919 + 17)
    adimlar.insert(0, rastgele_tablo(rt, tohum))
    if rt.random() < 0.5:
        adimlar.insert(1, {"id": "u-y", "islem": "kullanici_ac", "ad": "Y%d" % tohum, "rol": "avukat", "kaldir": ["cash.view"]})
    sen = {"dil": "destekofis-cari/2", "ad": "rastgele-ux18-%d" % tohum, "aciklama": "uretici.py --tohum %d --islem %d" % (tohum, islem),
           "dayanak": "KARARLAR.md B2, B3 (K1–K3), B3c (C3), B3d (karar A), B5b (K5); ders 17", "bugun": bugun.isoformat(), "adimlar": adimlar}
    n_f = n_e = 0
    kontrol = 0

    def durum():
        m = M.Model(dict(sen, adimlar=list(adimlar)), kural=URETIM_KURALI)
        for a in adimlar:
            if a["islem"] != "kontrol":
                getattr(m, a["islem"])(a)
        return m

    for i in range(islem):
        gun = min(bugun, gun + timedelta(days=rnd.choice([0, 0, 1, 1, 2])))
        t = gun.isoformat()
        m = durum()
        cari = rnd.choice(["A", "B", "C"])
        acik = m.aciklar(cari)
        faturalar = [ad for ad, f in m.faturalar.items() if f["cari"] == cari and f["durum"] == "kesildi" and f["tur"] == "satis" and not f["taksitli"]]
        portfoy = [ad for ad, e in m.evraklar.items() if e["durum"] == "portfoy" and e["cari"] is not None]
        silinen = [ad for ad, e in m.evraklar.items() if e["durum"] == "silindi"
                   and (e["fatura"] is None or m.faturalar[e["fatura"]]["durum"] == "kesildi")]
        sid = "s%03d" % i
        bagimsiz = [e for e in portfoy if not m.evraklar[e]["kendi"]]
        acik_f = [f for f in faturalar if acik.get(f, 0) > 0]
        iptal_ed = [f for f in faturalar
                    if not any(tx["aktif"] and tx["fatura"] == f for tx in m.tahsilatlar.values())
                    and not any(e["kendi"] and e["fatura"] == f for e in m.evraklar.values())]
        gecmissiz = [e for e in bagimsiz if not any(x.get("evrak") == e for x in adimlar)]
        secenek = [("fatura", 26), ("tahsilat", 10), ("evrak", 16)]
        if acik_f:
            secenek.append(("bagli_tahsilat", 9))
        if portfoy:
            secenek += [("karsiliksiz", 8), ("tahsil", 5), ("ciro", 3)]
        if bagimsiz:
            secenek.append(("bag_degistir", 4))
        if gecmissiz:
            secenek.append(("evrak_sil", 4))
        if silinen:
            secenek.append(("evrak_geri_yukle", 3))
        if iptal_ed:
            secenek.append(("fatura_iptal", 3))
        if not faturalar:
            secenek = [("fatura", 1)]
        op = rnd.choices([o for o, _ in secenek], weights=[w for _, w in secenek])[0]
        if op == "fatura":
            n_f += 1
            tutar = rnd.choice([rnd.randint(1, 50) * 100, rnd.randint(100, 500000)])
            a = {"id": sid, "islem": "fatura", "ad": "F%d" % n_f, "cari": cari, "tutar": tl(tutar), "tarih": t}
            if rnd.random() < 0.12:
                n_e += 1
                a["evrak"] = {"ad": "E%d" % n_e, "tur": rnd.choice(["cek", "senet"]), "tutar": tl(rnd.randint(1, tutar))}
            adimlar.append(a)
        elif op == "tahsilat":
            adimlar.append({"id": sid, "islem": "tahsilat", "cari": cari, "tutar": tl(rnd.randint(1, 300000)), "tarih": t})
        elif op == "bagli_tahsilat":
            f = rnd.choice(acik_f)
            adimlar.append({"id": sid, "islem": "tahsilat", "cari": cari, "tutar": tl(rnd.randint(1, acik[f])), "tarih": t, "fatura": f})
        elif op == "stok_iade":
            adimlar.append({"id": sid, "islem": "stok_iade", "cari": musteri, "tutar": tl(rnd.randint(100, 200000)), "tarih": t})
        elif op == "stok_satis_hesap":  # KS7.1: tedarikçiye nedensiz stok çıkışı — yükümlülük (ödeme değil)
            adimlar.append({"id": sid, "islem": "stok_satis_hesap", "cari": "S", "tutar": tl(rnd.randint(100, 150000)), "tarih": t})
        elif op == "supheli_degersiz":
            # PLAN §3.11b (a) + K3/K7 (24.10.2026, Uzun Doğrulama #640): aynı gün (ya da sonra) tarihli alacak satırları kaydın kalanından düşer → değersiz tutarı kâhinin
            # hesapladığı KALANLA sınırlanır; arada bir bilerek aşan adım (ret doubtful-writeoff-exceeds) ve kalan 0'da adım (ret doubtful-closed) üretilir; kayıt her
            # durumda kapanır (kalan tamamı değersiz yazılır) — açık kayıt sınırı (doubtful-normal-exceeds) dışında kalınır.
            x = rnd.randint(1, max(1, m.bakiye(musteri) - sum(v for v in m.supheli_durum(musteri).values() if v > 0)))
            ad = "SP%s" % sid
            adimlar.append({"id": sid, "islem": "supheli_al", "ad": ad, "cari": musteri, "tutar": tl(x), "tarih": t})
            kalan = durum().supheli_kalan(ad)
            if kalan is None:
                pass  # kayıt açılamadı (ret) — değersiz adımı yok
            elif kalan <= 0:
                adimlar.append({"id": sid + "d", "islem": "degersiz", "supheli": ad, "tutar": tl(x), "tarih": t})  # ret: doubtful-closed
            else:
                if rnd.random() < 0.2:
                    adimlar.append({"id": sid + "a", "islem": "degersiz", "supheli": ad, "tutar": tl(kalan + rnd.randint(1, max(1, x))), "tarih": t})  # ret: aşan
                adimlar.append({"id": sid + "d", "islem": "degersiz", "supheli": ad, "tutar": tl(kalan), "tarih": t})
        elif op == "evrak":
            n_e += 1
            a = {"id": sid, "islem": "evrak", "ad": "E%d" % n_e, "cari": cari, "tur": rnd.choice(["cek", "senet"]),
                 "tutar": tl(rnd.randint(1, 400000)), "tarih": t}
            if rnd.random() < 0.7:
                a["fatura"] = rnd.choice(faturalar)
            adimlar.append(a)
        elif op in ("karsiliksiz", "tahsil"):
            adimlar.append({"id": sid, "islem": op, "evrak": rnd.choice(portfoy), "tarih": t})
        elif op == "ciro":
            adimlar.append({"id": sid, "islem": "ciro", "evrak": rnd.choice(portfoy), "cari": "T", "tarih": t})
        elif op == "evrak_sil":
            adimlar.append({"id": sid, "islem": "evrak_sil", "evrak": rnd.choice(gecmissiz)})
        elif op == "evrak_geri_yukle":
            adimlar.append({"id": sid, "islem": "evrak_geri_yukle", "evrak": rnd.choice(silinen)})
        elif op == "fatura_iptal":
            adimlar.append({"id": sid, "islem": "fatura_iptal", "fatura": rnd.choice(iptal_ed), "tarih": t})
        elif op == "bag_degistir":
            e = rnd.choice(bagimsiz)
            ec = m.evraklar[e]["cari"]
            hedef = [f for f, x in m.faturalar.items() if x["cari"] == ec and x["durum"] == "kesildi" and x["tur"] == "satis" and not x["taksitli"]]
            adimlar.append({"id": sid, "islem": "bag_degistir", "evrak": e, "fatura": rnd.choice(hedef + [""])})
        if (i + 1) % 10 == 0:
            kontrol += 1
            adimlar.append({"id": "k%d" % kontrol, "islem": "kontrol"})
    adimlar.append({"id": "kson", "islem": "kontrol"})
    return sen


def uret_s1(tohum, islem):
    """/3 rastgele S1 dizisi (2.4.5 madde 6). Geçerlilik: fatura tarihleri artan; bağlı tahsilat/ödeme faturanın o anki açığını aşmaz; karşılıksız yalnız
    portföydeki evrakta; silinen yalnız etkin hareket, geri yüklenen yalnız silinmiş; Açılış silinmez. Durum kâhin modeliyle (model.py) izlenir."""
    rnd = random.Random(tohum * 104729 + 5)
    bugun = date(2026, 6, 30)
    sinir = (bugun + timedelta(days=M.UFUK_GUN)).isoformat()
    gun = date(2026, 3, 2)

    def ileri(t, en_cok):
        # KS5 (24.10.2026): ufkun sınır günü (bugün + 7) DAHİL — o gün de üretilir (önceki sürüm kaçınıyordu); sınır günü olasılığı artırılır
        x = (date.fromisoformat(t) + timedelta(days=rnd.randint(0, en_cok))).isoformat()
        return sinir if rnd.random() < 0.05 and sinir >= t else x

    def vadeler(t, bozuk=0.0):
        out = {}
        if rnd.random() < 0.7:
            out["vade"] = ileri(t, 130)
        if rnd.random() < 0.35:
            out["beklenen"] = ileri(t, 130)
        if rnd.random() < bozuk:
            alan = rnd.choice(["vade", "beklenen"])
            tur = rnd.choice(["once", "once", "bicim"])
            out[alan] = (date.fromisoformat(t) - timedelta(days=rnd.randint(1, 20))).isoformat() if tur == "once" else "%s.%s.%s" % (t[8:], t[5:7], t[:4])
        return out

    def acilis(ad, isim, tur):
        a = {"id": "c-" + ad.lower(), "islem": "cari_ac", "ad": ad, "isim": isim, "tarih": "2026-03-01"}
        if tur == "tedarikci":
            a["tur"] = "tedarikci"
        if rnd.random() < 0.75:
            a["acilis"] = tl(rnd.randint(100, 400000))
            if tur == "tedarikci":
                a["acilisYon"] = "alacak"
            v = vadeler("2026-03-01")
            if "vade" in v:
                a["acilisVade"] = v["vade"]
            if "beklenen" in v:
                a["acilisBeklenen"] = v["beklenen"]
        return a
    adimlar = [acilis("D", "Rastgele Delta %d" % tohum, "musteri"), acilis("E", "Rastgele Epsilon %d" % tohum, "musteri"),
               acilis("S", "Rastgele Sigma Tedarik %d" % tohum, "tedarikci")]
    if rnd.random() < 0.5:
        adimlar.append({"id": "u-v", "islem": "kullanici_ac", "ad": "V%d" % tohum, "rol": "avukat", "kaldir": ["accounts.view"]})
    sen = {"dil": M.DIL, "ad": "rastgele-s1-%d" % tohum, "aciklama": "uretici.py --tur s1 --tohum %d --islem %d" % (tohum, islem),
           "dayanak": "KARARLAR.md C (2.4.5 madde 6: S1, K6.1–K6.4); ders 17", "bugun": bugun.isoformat(), "adimlar": adimlar}
    n_f = n_a = n_e = 0
    kontrol = 0

    def durum():
        m = M.Model(dict(sen, adimlar=list(adimlar)), kural=URETIM_KURALI)
        m.kos()
        return m

    for i in range(islem):
        gun = min(bugun, gun + timedelta(days=rnd.choice([0, 0, 1, 1, 2, 3])))
        t = gun.isoformat()
        m = durum()
        sid = "s%03d" % i
        musteri = rnd.choice(["D", "E"])
        acik_s = {f: v for f, v in m.aciklar(musteri).items() if m.faturalar[f]["tur"] == "satis" and v > 0}
        acik_a = {f: v for f, v in m.kuyruk_borc("S").items() if f in m.faturalar and v > 0}
        etkin = [h for h, x in m.hareketler.items() if x["aktif"] and x["tur"] in ("tahsilat", "borc", "alacak", "odeme")]
        silinen = [h for h, x in m.hareketler.items() if not x["aktif"] and x["tur"] in ("tahsilat", "borc", "alacak", "odeme")]
        elle = [h for h, x in m.hareketler.items() if x["aktif"] and x["tur"] in ("borc", "alacak")]
        portfoy = [e for e, x in m.evraklar.items() if x["durum"] == "portfoy"]
        secenek = [("fatura", 12), ("borc", 14), ("tahsilat", 14), ("alis", 6), ("alacak", 7), ("odeme", 7), ("evrak", 4), ("stok_iade", 4), ("stok_satis_hesap", 3),
                   ("alis_iade", 3)]
        # 2.4.6 KS8 / KS9: geri ödenmemiş iade kalemi (müşteride stok iadesi / tedarikçide alış iadesi) varsa geri ödeme adımı (kâhinin hesabıyla)
        G = m._geri_odemeler(musteri)[0]
        iade_kalan = sum(t - G.get(ad, 0) for _, ad, t in m._iade_kalemleri(musteri))
        Gp = m._geri_odemeler("S")[1]
        alis_kalan = sum(x["tutar"] - Gp.get(xn, 0) for xn, x in m.kapaticilar.items() if x["aktif"] and x["cari"] == "S" and x["tur"] == "alis_iade")
        if iade_kalan > 0:
            secenek.append(("musteri_odeme", 5))
        if alis_kalan > 0:
            secenek.append(("tedarikci_tahsilat", 3))
        if m.bakiye(musteri) - sum(v for v in m.supheli_durum(musteri).values() if v > 0) > 0:
            secenek.append(("supheli_degersiz", 3))  # KS7 (b): Şüpheli Alacağa Al + aynı gün tamamını Değersiz Alacak Yaz (kayıt kapanır — açık kayıt sınırına girmez)
        if acik_s:
            secenek.append(("bagli_tahsilat", 6))
        if acik_a:
            secenek.append(("bagli_odeme", 3))
        if portfoy:
            secenek.append(("karsiliksiz", 3))
        if etkin:
            secenek.append(("hareket_sil", 5))
        if silinen:
            secenek.append(("hareket_geri_yukle", 4))
        if elle:
            secenek.append(("hareket_duzenle", 5))
        op = rnd.choices([o for o, _ in secenek], weights=[w for _, w in secenek])[0]
        tutar = rnd.choice([rnd.randint(1, 50) * 10000, rnd.randint(100, 300000)])
        if op == "fatura":
            n_f += 1
            adimlar.append({"id": sid, "islem": "fatura", "ad": "G%d" % n_f, "cari": musteri, "tutar": tl(tutar), "tarih": t})
        elif op == "alis":
            n_a += 1
            adimlar.append({"id": sid, "islem": "fatura", "ad": "A%d" % n_a, "cari": "S", "tur": "alis", "tutar": tl(tutar), "tarih": t})
        elif op in ("borc", "alacak"):
            a = {"id": sid, "islem": op, "cari": musteri if op == "borc" else "S", "tutar": tl(tutar), "tarih": t}
            a.update(vadeler(t, bozuk=0.08))
            adimlar.append(a)
        elif op == "tahsilat":
            a = {"id": sid, "islem": "tahsilat", "cari": musteri, "tutar": tl(rnd.randint(100, 350000)), "tarih": t}
            if rnd.random() < 0.12:
                a["vade"] = ileri(t, 40)  # K6.1: tahsilat alan taşımaz — gönderilirse kaydedilmez
            adimlar.append(a)
        elif op == "bagli_tahsilat":
            f = rnd.choice(sorted(acik_s))
            adimlar.append({"id": sid, "islem": "tahsilat", "cari": musteri, "tutar": tl(rnd.randint(1, acik_s[f])), "tarih": t, "fatura": f})
        elif op == "odeme":
            adimlar.append({"id": sid, "islem": "odeme", "cari": "S", "tutar": tl(rnd.randint(100, 250000)), "tarih": t})
        elif op == "bagli_odeme":
            f = rnd.choice(sorted(acik_a))
            adimlar.append({"id": sid, "islem": "odeme", "cari": "S", "tutar": tl(rnd.randint(1, acik_a[f])), "tarih": t, "fatura": f})
        elif op == "alis_iade":  # KS9 (madde 10): tedarikçiye faturasız Alış İadesi (preturn) — borç tarafında bağsız ödeme
            adimlar.append({"id": sid, "islem": "alis_iade", "cari": "S", "tutar": tl(rnd.randint(100, 150000)), "tarih": t})
        elif op in ("musteri_odeme", "tedarikci_tahsilat"):
            # KS8 / KS9 simetri: iade bedelinin geri ödenmesi — tam, kısmi ya da fazla (fazlası avans)
            kalan = iade_kalan if op == "musteri_odeme" else alis_kalan
            x = rnd.choice([kalan, rnd.randint(1, kalan), kalan + rnd.randint(1, 50000)])
            adimlar.append({"id": sid, "islem": "odeme" if op == "musteri_odeme" else "tahsilat", "cari": musteri if op == "musteri_odeme" else "S", "tutar": tl(x), "tarih": t})
        elif op == "stok_iade":
            adimlar.append({"id": sid, "islem": "stok_iade", "cari": musteri, "tutar": tl(rnd.randint(100, 200000)), "tarih": t})
        elif op == "stok_satis_hesap":  # KS7.1: tedarikçiye nedensiz stok çıkışı — yükümlülük (ödeme değil)
            adimlar.append({"id": sid, "islem": "stok_satis_hesap", "cari": "S", "tutar": tl(rnd.randint(100, 150000)), "tarih": t})
        elif op == "supheli_degersiz":
            # PLAN §3.11b (a) + K3/K7 (24.10.2026, Uzun Doğrulama #640): aynı gün (ya da sonra) tarihli alacak satırları kaydın kalanından düşer → değersiz tutarı kâhinin
            # hesapladığı KALANLA sınırlanır; arada bir bilerek aşan adım (ret doubtful-writeoff-exceeds) ve kalan 0'da adım (ret doubtful-closed) üretilir; kayıt her
            # durumda kapanır (kalan tamamı değersiz yazılır) — açık kayıt sınırı (doubtful-normal-exceeds) dışında kalınır.
            x = rnd.randint(1, max(1, m.bakiye(musteri) - sum(v for v in m.supheli_durum(musteri).values() if v > 0)))
            ad = "SP%s" % sid
            adimlar.append({"id": sid, "islem": "supheli_al", "ad": ad, "cari": musteri, "tutar": tl(x), "tarih": t})
            kalan = durum().supheli_kalan(ad)
            if kalan is None:
                pass  # kayıt açılamadı (ret) — değersiz adımı yok
            elif kalan <= 0:
                adimlar.append({"id": sid + "d", "islem": "degersiz", "supheli": ad, "tutar": tl(x), "tarih": t})  # ret: doubtful-closed
            else:
                if rnd.random() < 0.2:
                    adimlar.append({"id": sid + "a", "islem": "degersiz", "supheli": ad, "tutar": tl(kalan + rnd.randint(1, max(1, x))), "tarih": t})  # ret: aşan
                adimlar.append({"id": sid + "d", "islem": "degersiz", "supheli": ad, "tutar": tl(kalan), "tarih": t})
        elif op == "evrak":
            n_e += 1
            adimlar.append({"id": sid, "islem": "evrak", "ad": "EV%d" % n_e, "cari": musteri, "tur": "cek", "tutar": tl(rnd.randint(100, 200000)), "tarih": t})
        elif op == "karsiliksiz":
            adimlar.append({"id": sid, "islem": "karsiliksiz", "evrak": rnd.choice(sorted(portfoy)), "tarih": t})
        elif op == "hareket_sil":
            adimlar.append({"id": sid, "islem": "hareket_sil", "hareket": rnd.choice(sorted(etkin))})
        elif op == "hareket_geri_yukle":
            adimlar.append({"id": sid, "islem": "hareket_geri_yukle", "hareket": rnd.choice(sorted(silinen))})
        elif op == "hareket_duzenle":
            h = rnd.choice(sorted(elle))
            x = m.hareketler[h]
            a = {"id": sid, "islem": "hareket_duzenle", "hareket": h}
            if rnd.random() < 0.4:
                a["tutar"] = tl(rnd.randint(100, 300000))
            v = vadeler(x["tarih"], bozuk=0.1)
            for alan in ("vade", "beklenen"):
                if rnd.random() < 0.5:
                    a[alan] = v.get(alan, "")
            if len(a) == 3:
                a["vade"] = ileri(x["tarih"], 60)
            adimlar.append(a)
        if (i + 1) % 10 == 0:
            kontrol += 1
            adimlar.append({"id": "k%d" % kontrol, "islem": "kontrol"})
    adimlar.append({"id": "kson", "islem": "kontrol"})
    return sen


def uret_m2(tohum, islem):
    """Bakım 30 (§42; girdi §3 madde 13) rastgele M2 dizisi. Her bölüm YENİ bir müşteri carisinde (önceki bölümlerin faturaya bağlı düşüşleri S138 = C görünüm susmasıyla birikmesin):
    fatura (+ Borç), aynı gün faturaya bağlı tahsilat + Şüpheliye Al (+ aynı gün / ertesi gün bağsız tahsilat, + aynı gün ikinci kayıt) — yazım sırası rastgele —, sonra 1–4 tur:
    Değersiz denemesi (kaydın günü / ertesi gün / daha sonra; tutar kâhinin sınırı, sınır + 0,01, yarısı ya da rastgele), sonradan bağsız tahsilat, bağlı tahsilatın silinmesi.
    Değişmez (oz-test.py §10): her adımda her şüpheli kaydın Σ Değersiz ≤ alınan − kayda düşen tahsilat; Değersiz yazımı bakiyeyi eksiye düşürmez. Sınırlar 2.5.0 kâhiniyle seçilir
    (uç tutarı bulmak için — beklenen DEĞİL); para satırı carinin var olan bir Değersiz'inden önceki güne yazılmaz (girdinin konusu dışı)."""
    rnd = random.Random(tohum * 7919 + 30)
    bugun = date(2026, 10, 15)
    gun = date(2026, 3, 2)
    adimlar = []
    sen = {"dil": M.DIL, "ad": "rastgele-m2-%d" % tohum, "aciklama": "uretici.py --tur m2 --tohum %d --islem %d" % (tohum, islem),
           "dayanak": "KARARLAR.md §42 (bakım 30; girdi §3 madde 13); ders 17", "bugun": bugun.isoformat(), "adimlar": adimlar}
    sayac = [0]
    kontrol = 0

    def durum():
        m = M.Model(dict(sen, adimlar=[x for x in adimlar if x["islem"] != "kontrol"]), kural="2.5.0")
        m.kos()
        return m

    def ekle(x):
        sayac[0] += 1
        x["id"] = "m%03d" % sayac[0]
        adimlar.append(x)

    n_c = n_f = n_s = 0
    while sayac[0] < islem and gun < bugun - timedelta(days=12):
        gun = gun + timedelta(days=rnd.choice([2, 3, 5, 8]))
        t = gun.isoformat()
        n_c += 1
        c = "C%d" % n_c
        adimlar.append({"id": "c-%d" % n_c, "islem": "cari_ac", "ad": c, "isim": "Rastgele M2 %d Cari %d" % (tohum, n_c), "tarih": "2026-03-01"})
        n_f += 1
        f = "MF%d" % n_f
        ft = rnd.randint(50000, 600000)
        ekle({"islem": "fatura", "ad": f, "cari": c, "tutar": tl(ft), "tarih": t})
        borc = rnd.choice([0, rnd.randint(10000, 400000)])
        if borc:
            ekle({"islem": "borc", "cari": c, "tutar": tl(borc), "tarih": t})
        g1 = (gun + timedelta(days=rnd.randint(1, 4))).isoformat()   # şüpheliye alma günü
        bt = rnd.choice([ft, rnd.randint(1, ft), rnd.randint(1, ft)])
        nt = rnd.choice([0, 0, rnd.randint(1, 100000)])
        nt_gun = rnd.choice([g1, (date.fromisoformat(g1) + timedelta(days=1)).isoformat()])
        bos = ft + borc - bt - nt
        if bos <= 0:
            continue
        n_s += 1
        s1 = "MS%d" % n_s
        parca = [{"islem": "tahsilat", "cari": c, "tutar": tl(bt), "tarih": g1, "fatura": f},
                 {"islem": "supheli_al", "ad": s1, "cari": c, "tutar": tl(rnd.choice([rnd.randint(1, bos), bos, min(bos, bt + rnd.randint(1, 50000))])), "tarih": g1}]
        if nt:
            parca.append({"islem": "tahsilat", "cari": c, "tutar": tl(nt), "tarih": nt_gun})
        if rnd.random() < 0.25:
            n_s += 1
            parca.append({"islem": "supheli_al", "ad": "MS%d" % n_s, "cari": c, "tutar": tl(rnd.randint(1, max(1, bos // 3))), "tarih": g1})
        rnd.shuffle(parca)
        for x in parca:
            ekle(x)
        son = max(g1, nt_gun if nt else g1)   # carinin en geç para / Değersiz günü
        for _tur in range(rnd.randint(1, 4)):
            m = durum()
            kayit = sorted(n for n, sp in m.supheliler.items() if sp["cari"] == c)
            op = rnd.choices(["degersiz", "tahsilat", "sil"], weights=[6, 2, 1])[0] if kayit else "tahsilat"
            ileri = (date.fromisoformat(son) + timedelta(days=rnd.randint(0, 3))).isoformat()
            if op == "tahsilat":
                ekle({"islem": "tahsilat", "cari": c, "tutar": tl(rnd.randint(1, 150000)), "tarih": ileri})
                son = ileri
            elif op == "sil":
                bagli = sorted(tn for tn, x in m.tahsilatlar.items() if x["aktif"] and x["cari"] == c and x["fatura"])
                if bagli:
                    ekle({"islem": "hareket_sil", "hareket": rnd.choice(bagli)})
            else:
                n = rnd.choice(kayit)
                d0 = m.supheliler[n]["tarih"]
                D = rnd.choice([d0, d0, (date.fromisoformat(d0) + timedelta(days=1)).isoformat(), ileri])
                sinir = m._m2_sinir(n, D)
                for tutar in rnd.sample([sinir, sinir + 1, max(1, sinir // 2), rnd.randint(1, max(1, m.supheliler[n]["tutar"]))], rnd.randint(1, 3)):
                    ekle({"islem": "degersiz", "supheli": n, "tutar": tl(max(1, tutar)), "tarih": D})
                son = max(son, D)
        if sayac[0] // 25 > kontrol:
            kontrol += 1
            adimlar.append({"id": "k%d" % kontrol, "islem": "kontrol"})
    adimlar.append({"id": "kson", "islem": "kontrol"})
    return sen


def uret_c5c(tohum, islem):
    """Bakım 31 (§43; girdi §3 "rastgele üreticiye uygun sınıflar"): her bölüm YENİ bir cari (müşteri / tedarikçi / Diğer); taksitsiz satış faturası, vadeli / vadesiz elle Borç (bugüne yakın
    Vade ve Ödeme Sözü günleri — sınır günleri), bağsız tahsilat, Şüpheliye Al (+ ara sıra kapatan tahsilat ya da Değersiz), Mevcut Borç kartı + Taksit Tahsilatı (+ ara sıra Borçta Kalsın),
    alış faturası, verilen avans, Pasife Al. Son kontrol bütün carilerle `hatirlatma` (elle ve WhatsApp tarafı nedenleri rastgele). Değişmezler oz-test.py §11'de. Adımların geçerliliği kâhinin
    kendi ret kurallarına bırakılır (reddedilen adım senaryoda kalır)."""
    rnd = random.Random(tohum * 7919 + 31)
    bugun = date(2026, 10, 8)
    adimlar, kartlar = [], []
    sen = {"dil": M.DIL, "ad": "rastgele-c5c-%d" % tohum, "aciklama": "uretici.py --tur c5c --tohum %d --islem %d" % (tohum, islem),
           "dayanak": "KARARLAR.md §43 (bakım 31); ders 17", "bugun": bugun.isoformat(), "adimlar": adimlar}
    sayac = [0]
    cariler = []

    def ekle(x):
        sayac[0] += 1
        x["id"] = "r%03d" % sayac[0]
        adimlar.append(x)
        return x

    def gun(a, b):
        return (bugun + timedelta(days=rnd.randint(a, b))).isoformat()

    n_c = n_f = 0
    olaylar = []
    # bakım 35 (§47; ders 17): düşük oranlı Gider Ödemesi / Karşılığını Yaz / POS iadesi adımları — AYRI tohumlu üreteçle (eski adımların dizisi değişmez; adım sayısına katılmaz)
    rnd2 = random.Random(tohum * 3535 + 35)
    ekler, kyaz, piade = [], [], []
    while sayac[0] + len(olaylar) < islem:
        n_c += 1
        c = "C%d" % n_c
        tur = rnd.choices(["musteri", "tedarikci", "diger"], weights=[7, 2, 1])[0]
        x = {"id": "c-%d" % n_c, "islem": "cari_ac", "ad": c, "isim": "Rastgele C5C %d Cari %d" % (tohum, n_c % 6 if rnd.random() < 0.15 else n_c), "tarih": "2026-05-01"}
        if tur != "musteri":
            x["tur"] = tur
        adimlar.append(x)
        cariler.append(c)
        for _ in range(rnd.randint(1, 4)):
            op = rnd.choices(["fatura", "borc", "tahsilat", "supheli", "kart", "alis", "odeme"], weights=[3, 5, 3, 1, 1, 1, 1])[0]
            t = gun(-60, 0)
            if op == "fatura":
                n_f += 1
                olaylar.append((t, {"islem": "fatura", "ad": "RF%d" % n_f, "cari": c, "tutar": tl(rnd.randint(1, 50) * 2000), "tarih": t}))
            elif op == "borc":
                b = {"islem": "borc", "cari": c, "tutar": tl(rnd.randint(1, 50) * 1000), "tarih": t}
                if rnd.random() < 0.7:
                    b["vade"] = max(t, gun(-20, 3))
                if rnd.random() < 0.4:
                    b["beklenen"] = max(t, gun(-3, 5))
                olaylar.append((t, b))
            elif op == "tahsilat":
                olaylar.append((t, {"islem": "tahsilat", "cari": c, "tutar": tl(rnd.randint(1, 40) * 1000), "tarih": t}))
            elif op == "alis":
                n_f += 1
                olaylar.append((t, {"islem": "fatura", "ad": "RA%d" % n_f, "cari": c, "tur": "alis", "tutar": tl(rnd.randint(1, 20) * 1000), "tarih": t}))
            elif op == "odeme":
                olaylar.append((t, {"islem": "odeme", "cari": c, "tutar": tl(rnd.randint(1, 20) * 1000), "tarih": t}))
            elif op == "supheli":
                t0 = gun(-90, -70)
                olaylar.append((t0, {"islem": "borc", "cari": c, "tutar": tl(60000), "tarih": t0, "vade": t0}))
                s = "RS%d" % sayac[0]
                t1, t2 = gun(-60, -40), gun(-30, -1)
                olaylar.append((t1, {"islem": "supheli_al", "ad": s, "cari": c, "tutar": tl(rnd.choice([10000, 30000, 60000])), "tarih": t1}))
                son = rnd.random()
                if son < 0.3:
                    olaylar.append((t2, {"islem": "tahsilat", "cari": c, "tutar": tl(rnd.choice([10000, 60000])), "tarih": t2}))
                elif son < 0.5:
                    olaylar.append((t2, {"islem": "degersiz", "supheli": s, "tutar": tl(10000), "tarih": t2}))
            elif op == "kart" and not any(k[1] == c for k in kartlar):
                t0 = gun(-150, -130)
                tut = rnd.randint(2, 8) * 30000
                olaylar.append((t0, {"islem": "borc", "cari": c, "tutar": tl(tut), "tarih": t0}))
                k = "RK%d" % n_c
                n = rnd.randint(2, 4)
                ilk = (bugun - timedelta(days=rnd.randint(30, 100))).replace(day=5).isoformat()
                t1, t2 = gun(-129, -128), gun(-60, -10)
                olaylar.append((t1, {"islem": "kart_ac", "ad": k, "cari": c, "tutar": tl(tut), "taksit": n, "ilkVade": ilk, "tarih": t1, "mevcut": True}))
                if rnd.random() < 0.5:
                    olaylar.append((t2, {"islem": "kart_tahsilat", "kayit": k, "tutar": tl(tut // n), "tarih": t2}))
                kartlar.append((k, c, rnd.random() < 0.3))
        if tur != "musteri" and rnd2.random() < 0.15:
            t = (bugun + timedelta(days=rnd2.randint(-60, 0))).isoformat()
            y = {"islem": "odeme", "cari": c, "tutar": tl(rnd2.randint(1, 20) * 1000), "tarih": t, "gider": True}
            if rnd2.random() < 0.85:
                y["giderTuru"] = rnd2.choice(M.Model.GIDER_TURLERI)
            ekler.append((t, y))
        if tur != "musteri" and rnd2.random() < 0.08:
            t = (bugun + timedelta(days=rnd2.randint(-60, 0))).isoformat()
            y = {"islem": "odeme", "cari": c, "tutar": tl(rnd2.randint(1, 20) * 1000), "tarih": t}
            ekler.append((t, y))
            kyaz.append(y)
        if tur == "musteri" and rnd2.random() < 0.10:
            t = (bugun + timedelta(days=rnd2.randint(-60, -5))).isoformat()
            tut = rnd2.randint(2, 20) * 1000
            y = {"islem": "tahsilat", "cari": c, "tutar": tl(tut), "tarih": t, "yol": "pos"}
            ekler.append((t, y))
            if rnd2.random() < 0.7:
                piade.append((y, tl(rnd2.randint(1, tut // 1000 + (1 if rnd2.random() < 0.15 else 0)) * 1000),
                              (date.fromisoformat(t) + timedelta(days=rnd2.randint(0, 5))).isoformat()))
    for _t, x in sorted(olaylar + ekler, key=lambda o: o[0]):
        ekle(x)
    for y in kyaz:
        ekle({"islem": "karsiligini_yaz", "odemeler": [y["id"]]})
    for y, tut, t in piade:
        ekle({"islem": "tahsilat_iade", "tahsilat": y["id"], "tutar": tut, "tarih": t})
    for k, _c, kapat in kartlar:
        if kapat:
            ekle({"islem": "kart_kapat", "kart": k})
    for c in cariler:
        if rnd.random() < 0.08:
            ekle({"islem": "pasife_al", "cari": c})
    elle = [c for c in cariler if rnd.random() < 0.3]
    dis = {}
    for c in cariler:
        if rnd.random() < 0.15:
            dis[c] = [rnd.choice(M.C5C_DIS)]
    adimlar.append({"id": "kson", "islem": "kontrol", "gecikmis": True, "hatirlatma": {"secim": cariler, "elle": elle, "dis": dis}})
    return sen


def uret_m28(tohum, islem):
    """Bakım 32 (§44 Y32-4; girdi §4 "kilit + kilitten sonraki bağ sınıfı"): her bölüm YENİ bir cari; KİLİTLİ DÖNEMDE (Kasım–Aralık 2026) taksitsiz satış faturası (ara sıra iade için
    2 adetli), vadeli / vadesiz elle Borç, bağsız ve faturaya bağlı tahsilat, faturaya bağlı çek; tedarikçide alış faturası, elle Alacak, bağsız / bağlı Ödeme; ara sıra Mevcut Borç kartı;
    sonra dönem kilidi L = 31.12.2026 (kontrol `kkilit`); KİLİTTEN SONRA (Ocak 2027) yeni kalemler, bağsız tahsilat ve L'den önceki / sonraki faturalara BAĞLI tahsilat / çek / Ödeme, iade,
    kart tahsilatı, ara sıra tarihi = L bağ (kilit adımından önce); kontroller k1 (kilitli, hatırlatmalı), kilit kalkınca k2, yeniden kilit k3. Değişmezler oz-test.py §12'de."""
    rnd = random.Random(tohum * 104729 + 7)
    L = "2026-12-31"
    bugun = date(2027, 1, 25)
    adimlar = []
    sen = {"dil": M.DIL, "ad": "rastgele-m28-%d" % tohum, "aciklama": "uretici.py --tur m28 --tohum %d --islem %d" % (tohum, islem),
           "dayanak": "KARARLAR.md §44 (bakım 32); ders 17", "bugun": bugun.isoformat(), "adimlar": adimlar}
    sayac = [0]

    def ekle(x):
        sayac[0] += 1
        x["id"] = "r%03d" % sayac[0]
        adimlar.append(x)
        return x

    def g(a, b):
        return (date(2026, 11, 1) + timedelta(days=rnd.randint(a, b))).isoformat()

    once, sonra, cariler = [], [], []
    n_c = n_f = 0
    # bakım 35 (§47; ders 17): düşük oranlı Gider Ödemesi (kilitli dönemde / kilitten sonra) + Düzenle, POS tahsilatı + iadesi — AYRI tohumlu üreteç (eski adımların dizisi değişmez)
    rnd2 = random.Random(tohum * 4747 + 47)
    once2, sonra2, duzen = [], [], []
    while sayac[0] + len(once) + len(sonra) + len(cariler) < islem:
        n_c += 1
        c = "M%d" % n_c
        ted = rnd.random() < 0.2
        x = {"id": "c-%d" % n_c, "islem": "cari_ac", "ad": c, "isim": "Rastgele M28 %d Cari %d" % (tohum, n_c), "tarih": "2026-10-01"}
        if ted:
            x["tur"] = "tedarikci"
        adimlar.append(x)
        cariler.append(c)
        fat, kart = [], None
        for _ in range(rnd.randint(2, 5)):
            t = g(0, 60)  # kilitli dönem (≤ 31.12)
            op = rnd.choices(["fatura", "borc", "tahsilat", "bagli", "evrak", "kart"], weights=[4, 3, 3, 2, 1, 0 if (ted or kart) else 1])[0]
            if ted:
                op = {"fatura": "alis", "borc": "alacak", "tahsilat": "odeme", "bagli": "odeme_bagli", "evrak": "odeme"}.get(op, "alis")
            n_f += 1
            if op in ("fatura", "alis"):
                f = {"islem": "fatura", "ad": "MF%d" % n_f, "cari": c, "tutar": tl(rnd.randint(1, 20) * 5000), "tarih": t}
                if op == "alis":
                    f["tur"] = "alis"
                elif rnd.random() < 0.3:
                    f["adet"] = 2
                once.append((t, f))
                fat.append((f["ad"], t, f.get("adet", 1), f["tutar"]))
            elif op in ("borc", "alacak"):
                b = {"islem": op, "cari": c, "tutar": tl(rnd.randint(1, 20) * 5000), "tarih": t}
                if rnd.random() < 0.7:
                    b["vade"] = (date.fromisoformat(t) + timedelta(days=rnd.randint(0, 80))).isoformat()
                once.append((t, b))
            elif op in ("tahsilat", "odeme"):
                once.append((t, {"islem": op, "cari": c, "tutar": tl(rnd.randint(1, 20) * 5000), "tarih": t}))
            elif op in ("bagli", "odeme_bagli", "evrak") and fat:
                hf = rnd.choice(fat)
                if hf[1] <= t:
                    isl = "odeme" if ted else ("evrak" if op == "evrak" else "tahsilat")
                    y = {"islem": isl, "cari": c, "tutar": tl(rnd.randint(1, 20) * 2500), "tarih": t, "fatura": hf[0]}
                    if isl == "evrak":
                        y["ad"] = "ME%d" % n_f
                    once.append((t, y))
            elif op == "kart" and fat:
                kart = "MK%d" % n_c
                once.append((t, {"islem": "kart_ac", "ad": kart, "cari": c, "tutar": tl(rnd.randint(1, 4) * 5000), "taksit": rnd.randint(2, 3),
                                 "ilkVade": (date.fromisoformat(t) + timedelta(days=rnd.randint(5, 30))).isoformat(), "tarih": t, "mevcut": True}))
        for _ in range(rnd.randint(1, 4)):
            t = (date(2027, 1, 1) + timedelta(days=rnd.randint(0, 20))).isoformat()  # kilitten sonra
            op = rnd.choices(["bagli", "bagsiz", "yeni", "iade", "kart_tahsilat", "ayni_gun"], weights=[5, 2, 2, 1, 1 if kart else 0, 1])[0]
            n_f += 1
            uygun = [x_ for x_ in fat if x_[1] <= (L if op == "ayni_gun" else t)]
            if op in ("bagli", "ayni_gun") and uygun:
                hf = rnd.choice(uygun)
                isl = "odeme" if ted else rnd.choice(["tahsilat", "tahsilat", "evrak"])
                y = {"islem": isl, "cari": c, "tutar": tl(rnd.randint(1, 20) * 2500), "tarih": L if op == "ayni_gun" else t, "fatura": hf[0]}
                if isl == "evrak":
                    y["ad"] = "ME%d" % n_f
                (once if op == "ayni_gun" else sonra).append((y["tarih"], y))
            elif op == "bagsiz":
                sonra.append((t, {"islem": "odeme" if ted else "tahsilat", "cari": c, "tutar": tl(rnd.randint(1, 20) * 5000), "tarih": t}))
            elif op == "yeni":
                f = {"islem": "fatura", "ad": "MF%d" % n_f, "cari": c, "tutar": tl(rnd.randint(1, 20) * 5000), "tarih": t}
                if ted:
                    f["tur"] = "alis"
                sonra.append((t, f))
                fat.append((f["ad"], t, 1, f["tutar"]))
            elif op == "iade" and not ted:
                ik = [x_ for x_ in fat if x_[2] == 2 and x_[1] <= L]
                if ik:
                    sonra.append((t, {"islem": "iade", "ad": "MI%d" % n_f, "fatura": ik[0][0], "adet": 1, "tarih": t}))
            elif op == "kart_tahsilat" and kart:
                sonra.append((t, {"islem": "kart_tahsilat", "kayit": kart, "tutar": tl(rnd.randint(1, 4) * 2500), "tarih": t, "fazlasiniAvansYaz": True}))
        if ted and rnd2.random() < 0.2:
            kilitli = rnd2.random() < 0.35
            t = g(0, 60) if kilitli else (date(2027, 1, 1) + timedelta(days=rnd2.randint(0, 20))).isoformat()
            y = {"islem": "odeme", "cari": c, "tutar": tl(rnd2.randint(1, 20) * 5000), "tarih": t, "gider": True, "giderTuru": rnd2.choice(M.Model.GIDER_TURLERI)}
            (once2 if kilitli else sonra2).append((t, y))
            if rnd2.random() < 0.5:
                duzen.append((y, {"islem": "odeme_duzenle", "tutar": tl(rnd2.randint(1, 20) * 5000)}))
        if not ted and rnd2.random() < 0.12:
            kilitli = rnd2.random() < 0.5
            t = g(0, 60) if kilitli else (date(2027, 1, 1) + timedelta(days=rnd2.randint(0, 10))).isoformat()
            tut = rnd2.randint(1, 10) * 5000
            y = {"islem": "tahsilat", "cari": c, "tutar": tl(tut), "tarih": t, "yol": "pos"}
            hf_ = [x_ for x_ in fat if x_[1] <= t]
            if hf_ and rnd2.random() < 0.5:
                y["fatura"] = rnd2.choice(hf_)[0]
            (once2 if kilitli else sonra2).append((t, y))
            if rnd2.random() < 0.7:
                duzen.append((y, {"islem": "tahsilat_iade", "tutar": tl(rnd2.randint(1, tut // 5000) * 5000),
                                  "tarih": (date(2027, 1, 1) + timedelta(days=rnd2.randint(11, 20))).isoformat()}))
    for _t, x in sorted(once + once2, key=lambda o: o[0]):
        ekle(x)
    ekle({"islem": "donem_kilitle", "tarih": L})
    adimlar.append({"id": "kkilit", "islem": "kontrol", "gecikmis": True})
    for _t, x in sorted(sonra + sonra2, key=lambda o: o[0]):
        ekle(x)
    for y, z in duzen:
        ekle(dict(z, **({"odeme": y["id"]} if z["islem"] == "odeme_duzenle" else {"tahsilat": y["id"]})))
    adimlar.append({"id": "k1", "islem": "kontrol", "gecikmis": True, "hatirlatma": {"secim": cariler, "elle": [], "dis": {}}})
    ekle({"islem": "donem_kilitle", "tarih": ""})
    adimlar.append({"id": "k2", "islem": "kontrol", "gecikmis": True})
    ekle({"islem": "donem_kilitle", "tarih": L})
    adimlar.append({"id": "k3", "islem": "kontrol", "gecikmis": True})
    return sen


def uret_k40(tohum, islem):
    """Bakım 40 (§52 Y40-9; girdi §3): her bölüm YENİ bir müşteri — Aralık 2026'da taksitli satış faturası (kendi kartı; adet = taksit sayısı) ya da ara sıra taksitsiz fatura + onu
    kapsayan Mevcut Borç kartı; ara sıra eski borç (taksitsiz fatura) ve L'den önce bağsız tahsilat; dönem kilidi L = 31.12.2026; faturaya bağlı iade (adet 1 … taksit sayısı — açığın
    içinde / aşan) çoğunlukla kilitten SONRA yazılır, ara sıra kilitten ÖNCE (tarihi Ocak — kilitsiz yazılan iade); ara sıra kilitten sonra bağsız tahsilat; kontrol k1 (kilitli); kilit
    kaldırılır / 30.11'e geri alınır / 15.12'ye (fatura ile iade arası) alınır, kontrol k2; ara sıra kilit kalkıkken iadenin iptali, kontrol k2b; kilit yeniden L, kontrol k3. Aynı faturaya
    EN ÇOK BİR iade (1.6'nın sınıfı — S-DKUD4586E-1 — bilerek kurulmaz). Değişmezler oz-test.py §15'te.\n    Bakım 41 (§53): AYRI rastgele dizi (rnd2) ile kilit VARKEN aynı faturaya ikinci iade (+ ara sıra ilk iadenin kilitliyken iptali) ve faturanın kendi kartına Taksit Tahsilatı (+ ara sıra\n    kilit kalktıktan sonra silinmesi) — eski adımlar ve sıraları AYNEN."""
    rnd = random.Random(tohum * 7919 + 40)
    L = "2026-12-31"
    bugun = rnd.choice(["2027-01-25", "2027-02-15", "2027-03-15", "2027-04-15"])
    adimlar = []
    sen = {"dil": M.DIL, "ad": "rastgele-k40-%d" % tohum, "aciklama": "uretici.py --tur k40 --tohum %d --islem %d" % (tohum, islem),
           "dayanak": "KARARLAR.md §52 (bakım 40); ders 17", "bugun": bugun, "adimlar": adimlar}
    sayac = [0]

    def ekle(x):
        sayac[0] += 1
        x["id"] = "r%03d" % sayac[0]
        adimlar.append(x)
        return x

    def g(a, b):
        return (date(2026, 11, 1) + timedelta(days=rnd.randint(a, b))).isoformat()

    def o(a, b):
        return (date(2027, 1, 1) + timedelta(days=rnd.randint(a, b))).isoformat()

    once, kilitsiz, sonra, iptal = [], [], [], []
    n_c = 0
    # bakım 41 (§53 Y41-10; girdi §3): ayrı rastgele dizi — eski adımlar, sıraları ve rnd dizisi AYNEN; yeni adımlar döngü sayacına girmez
    rnd2 = random.Random(tohum * 7919 + 41)
    sonra41, iptal41 = [], []
    while sayac[0] + len(once) + len(kilitsiz) + len(sonra) + len(iptal) + n_c < islem:
        n_c += 1
        c = "K%d" % n_c
        adimlar.append({"id": "c-%d" % n_c, "islem": "cari_ac", "ad": c, "isim": "Rastgele K40 %d Cari %d" % (tohum, n_c), "tarih": "2026-10-01"})
        n = rnd.randint(2, 4)
        birim = rnd.randint(1, 6) * 10000
        tf = g(30, 49)
        vade = "2027-%02d-01" % rnd.randint(1, 3)
        mevcut = rnd.random() < 0.15
        F = "KF%d" % n_c
        f = {"islem": "fatura", "ad": F, "cari": c, "tutar": tl(n * birim), "adet": n, "tarih": tf}
        if not mevcut:
            f["taksit"] = {"sayi": n, "ilkVade": vade}
        once.append((tf, f))
        if mevcut:
            once.append((tf, {"islem": "kart_ac", "ad": "KK%d" % n_c, "cari": c, "tutar": tl(n * birim), "taksit": n, "ilkVade": vade, "tarih": tf, "mevcut": True}))
        if rnd.random() < 0.5 and not mevcut:  # Mevcut Borç kartı eski borcu da içine alırsa S120 / S200 BİLİNEN SINIR'ı (bu bölümün konusu değil)
            td = g(0, 45)
            once.append((td, {"islem": "fatura", "ad": "KD%d" % n_c, "cari": c, "tutar": tl(rnd.randint(1, 10) * 10000), "tarih": td}))
        if rnd.random() < 0.5:
            tt = (date.fromisoformat(tf) + timedelta(days=rnd.randint(1, 10))).isoformat()
            once.append((tt, {"islem": "tahsilat", "cari": c, "tutar": tl(birim * rnd.randint(1, n)), "tarih": tt}))
        mod = rnd.choices(["kilitli", "kilitsiz", "yok"], weights=[7, 2, 1])[0]
        iade = None
        if mod != "yok":
            ti = o(1, 19)
            iade = {"islem": "iade", "ad": "KI%d" % n_c, "fatura": F, "adet": rnd.randint(1, n), "tarih": ti}
            (sonra if mod == "kilitli" else kilitsiz).append((ti, iade))
            if rnd.random() < 0.25:
                iptal.append((o(20, 23), {"islem": "fatura_iptal", "fatura": iade["ad"], "tarih": None}))
        if rnd.random() < 0.3:
            tb = o(1, 22)
            sonra.append((tb, {"islem": "tahsilat", "cari": c, "tutar": tl(birim * rnd.randint(1, 2)), "tarih": tb}))
        if not mevcut:
            # bakım 41: (a) kilit VARKEN aynı faturaya İKİNCİ iade (S-DKUD4586E-1 → A'nın sınıfı) ve ara sıra İLK iadenin kilitliyken iptali; (b) faturanın KENDİ kartına Taksit Tahsilatı
            # (`kart_tahsilat {fatura}`; toplam iade adedi ≤ n − 1 → K8 sınırının içinde, adım `ok` olmalı) ve ara sıra kilit kalktıktan sonra silinmesi (`kart_tahsilat_sil`)
            adet_ = iade["adet"] if iade else 0
            ikinci = mod == "kilitli" and adet_ <= n - 2 and rnd2.random() < 0.3
            if ikinci:
                ti2 = (date.fromisoformat(iade["tarih"]) + timedelta(days=rnd2.randint(1, 2))).isoformat()
                sonra41.append((ti2, {"islem": "iade", "ad": "KJ%d" % n_c, "fatura": F, "adet": 1, "tarih": ti2}))
                if not any(x.get("fatura") == iade["ad"] for _t, x in iptal) and rnd2.random() < 0.5:
                    tip = (date.fromisoformat(ti2) + timedelta(days=1)).isoformat()
                    sonra41.append((tip, {"islem": "fatura_iptal", "fatura": iade["ad"], "tarih": tip}))
            if adet_ + (1 if ikinci else 0) <= n - 1 and rnd2.random() < 0.35:
                tk = (date(2027, 1, 1) + timedelta(days=rnd2.randint(1, 22))).isoformat()
                kt = {"islem": "kart_tahsilat", "cari": c, "fatura": F, "tutar": tl(birim), "tarih": tk}
                sonra41.append((tk, kt))
                if rnd2.random() < 0.5:
                    iptal41.append(((date(2027, 1, 24) + timedelta(days=rnd2.randint(0, 3))).isoformat(), {"islem": "kart_tahsilat_sil", "_kt": kt}))
    for _t, x in sorted(once, key=lambda o_: o_[0]):
        ekle(x)
    for _t, x in sorted(kilitsiz, key=lambda o_: o_[0]):
        ekle(x)
    ekle({"islem": "donem_kilitle", "tarih": L})
    for _t, x in sorted(sonra + sonra41, key=lambda o_: o_[0]):
        ekle(x)
    adimlar.append({"id": "k1", "islem": "kontrol", "gecikmis": True})
    ekle({"islem": "donem_kilitle", "tarih": rnd.choice(["", "2026-11-30", "2026-12-15"])})
    adimlar.append({"id": "k2", "islem": "kontrol", "gecikmis": True})
    for t_, x in sorted(iptal + iptal41, key=lambda o_: o_[0]):
        if x["islem"] == "kart_tahsilat_sil":
            x["tahsilat"] = x.pop("_kt")["id"]
        else:
            x["tarih"] = t_
        ekle(x)
    adimlar.append({"id": "k2b", "islem": "kontrol", "gecikmis": True})
    ekle({"islem": "donem_kilitle", "tarih": L})
    adimlar.append({"id": "k3", "islem": "kontrol", "gecikmis": True})
    return sen


def uret_k54(tohum, islem):
    """Bakım 54 (§66 Y54-6 … Y54-9; girdi §3e): her bölüm YENİ bir müşteri (tohum başına en az 20): iki ya da üç iş (satış faturası ya da elle Borç), her işin KENDİ Mevcut Borç kartı; kartların
    çoğu kısmen bölünmüş (`taksitli`), bir kısmı tamamen, ara sıra hiç bölünmemiş. Kontrol k1; Ocak 2027'de karttan ve cariden tahsilat, faturadan iade (işin malının bir kısmı), ara sıra stoktan
    iade, ara sıra cariden alınan bir tahsilatın hemen silinmesi; kontrol k2 (Ocak'ın ortası), k3. ÜRETİLMEZ (girdi §3 KURAL YOK / SORULACAK): tek borcu iki karta bölen müşteri; kartla ilgisi olmayan borç, onun
    silinmesi / iadesi; kartların hepsi açılmadan alınan para; işin malının tamamının iadesi; iadenin işin açık kalanını aşması; iadeden önce alınmış tahsilatın iadeden sonra silinmesi."""
    rnd = random.Random(tohum * 5881 + 54)
    bugun = rnd.choice(["2027-01-20", "2027-02-20", "2027-03-20", "2027-05-20"])
    sen = {"dil": M.DIL, "ad": "rastgele-k54-%d" % tohum, "aciklama": "uretici.py --tur k54 --tohum %d --islem %d" % (tohum, islem),
           "dayanak": "KARARLAR.md §66 (bakım 54); ders 17", "bugun": bugun, "adimlar": []}
    adimlar, once, sonra = sen["adimlar"], [], []
    no = [0]

    def adim(liste, gun, x):
        no[0] += 1
        x = dict({"id": "r%03d" % no[0]}, **x)
        liste.append((gun, x))
        return x

    for n_c in range(1, max(20, islem // 3) + 1):
        c = "P%d" % n_c
        adimlar.append({"id": "c-%d" % n_c, "islem": "cari_ac", "ad": c, "isim": "Rastgele K54 %d Cari %d" % (tohum, n_c), "tarih": "2026-10-01"})
        gun = date(2026, 11, 1) + timedelta(days=rnd.randint(0, 5))
        isler = []
        for i in range(1, rnd.choice([2, 2, 3]) + 1):
            adet = rnd.randint(3, 8)
            T = adet * rnd.randint(1, 4) * 10000
            f = rnd.random() < 0.65
            if f:
                adim(once, gun.isoformat(), {"islem": "fatura", "ad": "PF%d_%d" % (n_c, i), "cari": c, "tutar": tl(T), "adet": adet, "tarih": gun.isoformat()})
            else:
                adim(once, gun.isoformat(), {"islem": "borc", "cari": c, "tutar": tl(T), "tarih": gun.isoformat()})
            gk = gun + timedelta(days=rnd.randint(0, 5))
            k = {"islem": "kart_ac", "ad": "PK%d_%d" % (n_c, i), "cari": c, "tutar": tl(T), "taksit": rnd.randint(1, 4), "ilkVade": "2027-%02d-%02d" % (rnd.randint(1, 4), rnd.randint(1, 28)),
                 "tarih": gk.isoformat(), "mevcut": True}
            z = rnd.random()
            if z < 0.75:
                k["taksitli"] = tl(rnd.randint(1, T // 5000 - 1) * 5000)
            elif z < 0.85:
                k["taksitli"] = "0"
            adim(once, gk.isoformat(), k)
            isler.append({"T": T, "birim": T // adet, "adet": adet, "f": "PF%d_%d" % (n_c, i) if f else None, "k": k["ad"], "kart": 0, "iade": 0})
            gun = gk + timedelta(days=rnd.randint(1, 6))
        alinan, stok = 0, 0
        g = date(2027, 1, 2)
        for _ in range(rnd.randint(1, 5)):
            g += timedelta(days=rnd.randint(0, 4))
            if g > date(2027, 1, 19):
                break
            kalan = sum(x["T"] - x["iade"] for x in isler) - alinan - stok
            z, x = rnd.random(), rnd.choice(isler)
            if 0.6 <= z < 0.92:
                x = rnd.choice([y for y in isler if y["f"]] or isler)
            if kalan <= 0:
                break
            if z < 0.35:
                enc = min(kalan, x["T"] - x["iade"] - x["kart"])
                if enc <= 0:
                    continue
                t = rnd.randint(1, max(1, enc // 2500)) * 2500
                adim(sonra, g.isoformat(), {"islem": "kart_tahsilat", "kayit": x["k"], "tutar": tl(t), "tarih": g.isoformat()})
                alinan += t
                x["kart"] += t
            elif z < 0.6:
                t = rnd.randint(1, max(1, kalan // 2500)) * 2500
                a = adim(sonra, g.isoformat(), {"islem": "tahsilat", "cari": c, "tutar": tl(t), "tarih": g.isoformat()})
                if rnd.random() < 0.2:
                    adim(sonra, g.isoformat(), {"islem": "hareket_sil", "hareket": a["id"]})
                else:
                    alinan += t
            elif z < 0.92:
                en = min(x["adet"] - 1 - x["iade"] // x["birim"], (x["T"] - x["iade"] - alinan) // x["birim"])
                if not x["f"] or stok or en < 1:
                    continue
                n = rnd.randint(1, en)
                adim(sonra, g.isoformat(), {"islem": "iade", "ad": "PI%d" % (no[0] + 1), "fatura": x["f"], "adet": n, "tarih": g.isoformat()})
                x["iade"] += n * x["birim"]
            else:
                t = rnd.randint(1, kalan // 5000) * 5000 if kalan >= 5000 else kalan
                adim(sonra, g.isoformat(), {"islem": "stok_iade", "cari": c, "tutar": tl(t), "tarih": g.isoformat()})
                stok += t
    adimlar += [x for _g, x in sorted(once, key=lambda y: y[0])] + [{"id": "k1", "islem": "kontrol", "gecikmis": True}]
    sonra.sort(key=lambda y: y[0])
    orta = [x for g_, x in sonra if g_ <= "2027-01-08"]
    adimlar += orta + [{"id": "k2", "islem": "kontrol", "gecikmis": True}] + [x for g_, x in sonra if g_ > "2027-01-08"] + [{"id": "k3", "islem": "kontrol", "gecikmis": True}]
    return sen


def uret_k55(tohum, islem):
    """Bakım 55 (§67; girdi §3, §4): her bölüm YENİ bir müşteri (tohum başına en az 20): ara sıra avans, ara sıra kartsız eski bir borç; iki ya da üç iş, her işin kartı borcunun hemen ardından açılır
    (tamamen ya da kısmen taksitli). İşlerden önce, arasında ve sonra cariden ödeme; karttan tahsilat; faturadan iade (tamamı da, işin açık borcunu aşan da); borç silme; iade iptali, borcun ve
    kartın silinip geri yüklenmesi. ÜRETİLMEZ: tek borcu iki karta bölen müşteri (KURAL YOK); bölünmemiş kısmı ilk taksitten ÖNCE vadeli kartta karttan tahsilat ve faturadan iade (S-258-64);
    kartlardan önce yazılmış eşit tutarlı borçlar (S-258-65); faturasız stok iadesi (S254 = C); kartsız açık borç dururken faturaya açılan kart (birden çok borcu içine alır); iadesi yazılmış işin kartından tahsilat; tahsilat almış kartın silinmesi."""
    rnd = random.Random(tohum * 7919 + 55)
    sen = {"dil": M.DIL, "ad": "rastgele-k55-%d" % tohum, "aciklama": "uretici.py --tur k55 --tohum %d --islem %d" % (tohum, islem),
           "dayanak": "KARARLAR.md §67 (bakım 55); ders 17, 64", "bugun": rnd.choice(["2026-07-15", "2026-10-26", "2027-01-20", "2027-03-20"]), "adimlar": []}
    adimlar, hepsi, no = sen["adimlar"], [], [0]

    def adim(gun, x):
        no[0] += 1
        x = dict({"id": "r%03d" % no[0]}, **x)
        hepsi.append((gun, x))
        return x["id"]

    for n_c in range(1, max(20, islem // 3) + 1):
        c = "R%d" % n_c
        adimlar.append({"id": "c-%d" % n_c, "islem": "cari_ac", "ad": c, "isim": "Rastgele K55 %d Cari %d" % (tohum, n_c), "tarih": "2026-01-02"})
        g = date(2026, 1, 10)
        ileri = lambda a, b: g + timedelta(days=rnd.randint(a, b))  # noqa: E731
        isler, bakiye, kartsiz = [], [0], [False]

        def ode(en_cok):
            x = rnd.randint(1, max(1, en_cok // 2500)) * 2500
            if 0 < x <= en_cok:
                adim(g.isoformat(), {"islem": "tahsilat", "cari": c, "tutar": tl(x), "tarih": g.isoformat()})
                bakiye[0] -= x

        def borc(T, adet, vade=None):
            f = rnd.random() < 0.6 and vade is None and not (isler and kartsiz[0])  # kartsız açık borç dururken faturaya açılan kart onu da içine alır (S120 / S200 / S243) — kurulmaz
            if f:
                adim(g.isoformat(), {"islem": "fatura", "ad": "RF%d_%d" % (n_c, len(isler)), "cari": c, "tutar": tl(T), "adet": adet, "tarih": g.isoformat()})
                kim = None
            else:
                kim = adim(g.isoformat(), dict({"islem": "borc", "cari": c, "tutar": tl(T), "tarih": g.isoformat()}, **({"vade": vade} if vade else {})))
            isler.append({"T": T, "adet": adet, "f": "RF%d_%d" % (n_c, len(isler)) if f else None, "b": kim, "k": None, "kart": 0, "iadeler": [], "var": True, "kartVar": True, "dar": False})
            bakiye[0] += T
            return isler[-1]
        avans = rnd.random()
        if avans < 0.15:
            ode(rnd.randint(1, 6) * 10000)
        elif avans < 0.6:
            adet = rnd.randint(2, 6)
            borc(adet * rnd.randint(1, 3) * 5000, adet)
            kartsiz[0] = True
            if rnd.random() < 0.7:
                g = ileri(1, 5)
                ode(bakiye[0])
        for _ in range(rnd.choice([2, 2, 3])):
            g = ileri(2, 6)
            adet = rnd.randint(3, 8)
            T = adet * rnd.randint(1, 4) * 10000 + rnd.randint(1, 3) * adet * 100
            sinif = rnd.random()  # < 0,6 tamamen taksitli · < 0,8 bölünmemiş kısım bütün taksitlerden sonra · öbürü bölünmemiş kısım önce (dar)
            ay, n = rnd.randint(4, 8), rnd.randint(1, 4)
            once = max(0, -bakiye[0])
            i = borc(T, adet, None if sinif < 0.6 else "2027-0%d-15" % rnd.randint(1, 6) if sinif < 0.8 else (None if rnd.random() < 0.5 else (g + timedelta(days=rnd.randint(0, 40))).isoformat()))
            kart = T - once
            if kart <= 0:
                kartsiz[0] = True
                continue
            g = ileri(0, 1)
            k = {"islem": "kart_ac", "ad": "RK%d_%d" % (n_c, len(isler)), "cari": c, "tutar": tl(kart), "taksit": n, "ilkVade": "2026-%02d-%02d" % (ay, rnd.randint(1, 28)), "mevcut": True, "tarih": g.isoformat()}
            if sinif >= 0.6 and kart > 10000:
                k["taksitli"] = tl(rnd.randint(1, kart // 5000 - 1) * 5000)
                i["dar"] = sinif >= 0.8
            adim(g.isoformat(), k)
            i["k"], i["kartT"] = k["ad"], kart
            if rnd.random() < 0.45 and bakiye[0] > 0:
                g = ileri(1, 3)
                ode(bakiye[0])
        silinen, orta = [], None
        for _ in range(rnd.randint(3, 8)):
            g = ileri(1, 4)
            if orta is None and g > date(2026, 3, 1):
                orta = True
            z, x = rnd.random(), rnd.choice(isler)
            gun = g.isoformat()
            if z < 0.2:
                if bakiye[0] > 0:
                    ode(bakiye[0])
            elif z < 0.36:
                if x["k"] and x["var"] and x["kartVar"] and not x["dar"] and not x["iadeler"]:
                    enc = min(bakiye[0], x["kartT"] - x["kart"])
                    if enc >= 2500:
                        t = rnd.randint(1, enc // 2500) * 2500
                        adim(gun, {"islem": "kart_tahsilat", "kayit": x["k"], "tutar": tl(t), "tarih": gun})
                        x["kart"] += t
                        bakiye[0] -= t
            elif z < 0.66:
                x = rnd.choice([y for y in isler if y["f"] and not y["dar"]] or [None])
                kalan = x["adet"] - sum(n_ for _a, n_ in x["iadeler"]) if x else 0
                if kalan > 0:
                    n = kalan if rnd.random() < 0.4 else rnd.randint(1, kalan)
                    ad = "RI%d" % (no[0] + 1)
                    adim(gun, {"islem": "iade", "ad": ad, "fatura": x["f"], "adet": n, "tarih": gun})
                    x["iadeler"].append((ad, n))
                    bakiye[0] -= n * x["T"] // x["adet"]
            elif z < 0.8:
                if x["b"] and x["var"]:
                    adim(gun, {"islem": "hareket_sil", "hareket": x["b"]})
                    x["var"] = False
                    bakiye[0] -= x["T"]
                    silinen.append(("b", x))
            elif z < 0.87:
                if x["k"] and x["var"] and x["kartVar"] and not x["kart"]:
                    adim(gun, {"islem": "kart_sil", "kart": x["k"], "tarih": gun})
                    x["kartVar"] = False
                    silinen.append(("k", x))
            elif x["iadeler"]:
                ad, n = x["iadeler"].pop(rnd.randrange(len(x["iadeler"])))
                adim(gun, {"islem": "fatura_iptal", "fatura": ad})
                bakiye[0] += n * x["T"] // x["adet"]
            if silinen and rnd.random() < 0.4:
                tur, x = silinen.pop(rnd.randrange(len(silinen)))
                if tur == "b":
                    adim(gun, {"islem": "hareket_geri_yukle", "hareket": x["b"]})
                    x["var"] = True
                    bakiye[0] += x["T"]
                elif x["var"]:
                    adim(gun, {"islem": "kart_geri_yukle", "kart": x["k"], "tarih": gun})
                    x["kartVar"] = True
        for tur, x in silinen:
            if tur == "k" and x["var"]:
                g = ileri(1, 2)
                adim(g.isoformat(), {"islem": "kart_geri_yukle", "kart": x["k"], "tarih": g.isoformat()})
    hepsi.sort(key=lambda y: y[0])
    k = 0
    for ay_ in ("2026-02-15", "2026-03-01", "2026-03-15", "9999"):
        k += 1
        adimlar += [x for g_, x in hepsi if g_ < ay_ and x not in adimlar] + [{"id": "k%d" % k, "islem": "kontrol", "gecikmis": True}]
    return sen


def _kurus56(x):
    return int(x.replace(".", "").replace(",", ""))


def _ay56(gun, n):
    y, m, d = (int(x) for x in gun.split("-"))
    m += n
    return date(y + (m - 1) // 12, (m - 1) % 12 + 1, d).isoformat()


def saf56(adimlar):
    """Bakım 56 (§68) SAF hesap: bir müşterinin adımlarından; model.py'nin hiçbir işlevi kullanılmaz. Silinen kayıt hiç yazılmamış, düzeltilen baştan son hâliyle yazılmış sayılır; kalanlar yazım
    sırasıyla yürütülür. Dönüş {bakiye, avans, taksit {kart: [[vade, kalan, indirim]]}, acik {fatura: kuruş}, gecerli: her indirim / mahsup / kart parası yerine sığdı mı}."""
    kayit, sira = {}, []
    for a in adimlar:
        i = a["islem"]
        if i in ("fatura_iptal", "hareket_sil", "stok_iade_sil", "mahsup_kaldir"):
            kayit[a.get("fatura") or a.get("hareket") or a.get("iade") or a["mahsup"]]["var"] = False
        elif i in ("hareket_geri_yukle", "stok_iade_geri_yukle"):
            kayit[a.get("hareket") or a["iade"]]["var"] = True
        elif i == "iade_duzenle":
            kayit[a["iade"]]["a"] = dict(kayit[a["iade"]]["a"], adet=a["adet"])
        elif i not in ("cari_ac", "kontrol"):
            ad = a["ad"] if i in ("fatura", "iade", "kart_ac") else a["id"]
            kayit[ad] = {"i": i, "a": a, "var": True}
            sira.append(ad)
    dilim, fazla, fatura, gecerli, bakiye = [], [0], {}, True, 0
    mahsuplu = {k["a"]["karsi"]: _kurus56(k["a"]["tutar"]) for k in kayit.values() if k["i"] == "mahsup" and k["var"]}

    def acik(f=None):
        return sorted((d for d in dilim if d["acik"] > 0 and f in (None, d["f"])), key=lambda d: (d["vade"], d["no"]))

    def yatir(x, tur, f=None):
        for d in acik(f):
            y = min(x, d["acik"])
            d["acik"] -= y
            d["para"].append([tur, y])
            x -= y
        return x

    for ad in sira:
        k = kayit[ad]
        i, a = k["i"], k["a"]
        if not k["var"]:
            continue
        t = _kurus56(a["tutar"]) if "tutar" in a else 0
        if i == "fatura" and a.get("tur") != "alis":
            fatura[ad] = (t, a["adet"])
            bakiye += t
        elif i == "fatura":
            bakiye -= t
            fazla[0] += yatir(t - mahsuplu.get(ad, 0), "alis")
        elif i == "kart_ac":
            n, f = a["taksit"], list(fatura)[-1]
            for j in range(n):
                dilim.append({"f": f, "kart": ad, "vade": _ay56(a["ilkVade"], j), "no": len(dilim), "acik": t // n if j < n - 1 else t - t // n * (n - 1), "para": [], "ind": 0})
        elif i in ("tahsilat", "stok_iade"):
            bakiye -= t
            fazla[0] += yatir(t, "stok" if i == "stok_iade" else "para")
        elif i == "kart_tahsilat":
            bakiye -= t
            gecerli = gecerli and not yatir(t, "para", next(d["f"] for d in dilim if d["kart"] == a["kayit"]))
        elif i == "mahsup":
            gecerli = gecerli and not yatir(t, "mahsup", a["fatura"])
        elif i == "iade":
            T, adet = fatura[a["fatura"]]
            x = T * a["adet"] // adet
            bakiye -= x
            for d in acik(a["fatura"]):
                y = min(x, d["acik"])
                d["acik"] -= y
                x -= y
            bosalan = []
            for d in sorted((d for d in dilim if d["f"] == a["fatura"]), key=lambda d: (d["vade"], d["no"])):
                for p in d["para"]:
                    y = min(x, p[1])
                    p[1] -= y
                    x -= y
                    bosalan.append((p[0], y))
            for tur, y in bosalan:
                fazla[0] += yatir(y, tur)
            gecerli = gecerli and not x
        elif i == "kart_indirim":
            bakiye -= t
            ds = acik(next(d["f"] for d in dilim if d["kart"] == a["kart"]))
            if t > sum(d["acik"] for d in ds):
                gecerli = False
                continue
            if a["bolme"] == "son":
                for d in reversed(ds):
                    y = min(t, d["acik"])
                    d["acik"], d["ind"], t = d["acik"] - y, d["ind"] + y, t - y
                continue
            # eşit: kalanı paya yetmeyenler kalanı kadar; öbürlerine eşit, kuruş artığı sonda
            while ds:
                n = len(ds)
                pay = {d["no"]: t // n for d in ds}
                pay[ds[-1]["no"]] = t - t // n * (n - 1)
                kucuk = [d for d in ds if d["acik"] < pay[d["no"]]]
                for d in kucuk or ds:
                    y = d["acik"] if kucuk else pay[d["no"]]
                    d["acik"], d["ind"], t = d["acik"] - y, d["ind"] + y, t - y
                ds = [d for d in ds if d not in kucuk] if kucuk else []
    kartlar = {}
    for d in dilim:
        kartlar.setdefault(d["kart"], []).append([d["vade"], d["acik"], d["ind"]])
    return {"bakiye": bakiye, "avans": fazla[0], "taksit": kartlar, "acik": {f: sum(d["acik"] for d in dilim if d["f"] == f) for f in fatura}, "gecerli": gecerli}


def ayir56(sen, son):
    """Senaryonun ilk `son` adımı, müşteri müşteri."""
    out, kim = {}, {}
    for a in sen["adimlar"][:son]:
        if a["islem"] == "kontrol":
            continue
        if a["islem"] == "cari_ac":
            out[a["ad"]] = []
            continue
        c = a.get("cari") or next(kim[a[x]] for x in ("fatura", "kart", "kayit", "hareket", "iade", "mahsup") if a.get(x) in kim)
        kim[a.get("ad") or a["id"]] = c
        out[c].append(a)
    return out


def uret_k56(tohum, islem):
    """Bakım 56 (§68; girdi §1, §2, §4): tohum başına en az 20 müşteri, her birinde bir ya da iki iş (taksitli kart, tamamı bölünmüş). Sonra karışık: kartta indirim (eşit / son) ve silinmesi /
    geri yüklenmesi; alış + Mahsup Et ve kaldırılması; iki / üç iade, birinin silinmesi, düzeltilmesi, (faturasızda) geri yüklenmesi; araya giren ödeme ve silinmesi; tek işte karttan tahsilat.
    ÜRETİLMEZ: iki kartta faturasız iade (S254 = C); indirimden önceki kayıt geri alınırken arada tahsilat (girdi §8g); düzeltmeden sonra yerine sığmayan indirim / mahsup / kart parası (kararı yok); iadeli müşteride alış iptali; faturalı ve
    faturasız iadenin aynı müşteride birlikteliği; borcu aşan ödeme. Adımın geçerliliği saf56 ile bakılır."""
    rnd = random.Random(tohum * 7919 + 56)
    sen = {"dil": M.DIL, "ad": "rastgele-k56-%d" % tohum, "aciklama": "uretici.py --tur k56 --tohum %d --islem %d" % (tohum, islem),
           "dayanak": "KARARLAR.md §68 (bakım 56); ders 17, 64", "bugun": rnd.choice(["2026-07-15", "2026-10-26", "2026-12-20"]), "adimlar": []}
    hepsi, no = [], [0]
    for n_c in range(1, max(24, islem // 3) + 1):
        c, yaz = "R%d" % n_c, []
        sen["adimlar"].append({"id": "c-%d" % n_c, "islem": "cari_ac", "ad": c, "isim": "Rastgele K56 %d Cari %d" % (tohum, n_c), "tarih": "2026-01-02"})
        g = date(2026, 1, 10)

        def dene(x):
            """Adım geçerliyse yazılır."""
            no[0] += 1
            x = dict({"id": "r%03d" % no[0]}, **dict(x, tarih=x.get("tarih", g.isoformat())))
            r = saf56(yaz + [x])
            if not r["gecerli"]:
                return None
            ref = next((x[y] for y in ("iade", "mahsup", "hareket", "fatura") if x["islem"] in ("iade_duzenle", "stok_iade_sil", "stok_iade_geri_yukle", "mahsup_kaldir", "hareket_sil", "fatura_iptal") and y in x), None)
            if ref:  # girdi §8g: indirimden önceki kayıt geri alınırken, indirimle geri alma arasına giren tahsilat KURULMAZ
                sil = {y["hareket"] for y in yaz if y["islem"] == "hareket_sil"} - {y["hareket"] for y in yaz if y["islem"] == "hareket_geri_yukle"}
                j = next(j for j, y in enumerate(yaz) if ref in (y["id"], y.get("ad")))
                k = next((k for k, y in enumerate(yaz) if k > j and y["islem"] == "kart_indirim" and y["id"] not in sil), len(yaz))
                if any(y["islem"] in ("tahsilat", "kart_tahsilat") and y["id"] not in sil for y in yaz[k:]):
                    return None
            if x["islem"] == "hareket_geri_yukle":  # S-258-101 = A: indirim kartın BUGÜNKÜ kalanına sığmalı
                y = next(y for y in yaz if y["id"] == x["hareket"])
                if _kurus56(y["tutar"]) > sum(k[1] for k in saf56(yaz)["taksit"][y["kart"]]):
                    return None
            yaz.append(x)
            hepsi.append((g.isoformat(), x))
            return x

        def ode(en_cok):
            x = rnd.randint(1, max(1, en_cok // 2500)) * 2500
            if 0 < x <= en_cok:
                x = dene({"islem": "tahsilat", "cari": c, "tutar": tl(x)})
                if x:
                    oda.append(x["id"])
        oda, isler, iade, ind, mah, stok, silik = [], [], {}, [], [], rnd.random() < 0.3, []
        for _ in range(1 if stok else rnd.choice([1, 2])):
            g += timedelta(days=rnd.randint(1, 5))
            adet = rnd.randint(4, 9)
            T = adet * rnd.randint(2, 6) * 10000 + rnd.randint(0, 3) * adet * 100
            f = "RF%d_%d" % (n_c, len(isler) + 1)
            dene({"islem": "fatura", "ad": f, "cari": c, "tutar": tl(T), "adet": adet})
            dene({"islem": "kart_ac", "ad": f.replace("F", "K"), "cari": c, "tutar": tl(T), "taksit": rnd.randint(2, 6), "ilkVade": "2026-%02d-%02d" % (rnd.randint(4, 9), rnd.randint(1, 28)), "mevcut": True})
            isler.append({"f": f, "k": f.replace("F", "K"), "adet": adet, "T": T})
            if rnd.random() < 0.5:
                g += timedelta(days=rnd.randint(1, 3))
                ode(saf56(yaz)["bakiye"] // 2)
        for _ in range(rnd.randint(6, 11)):
            g += timedelta(days=rnd.randint(1, 4))
            z, x, son = rnd.random(), rnd.choice(isler), saf56(yaz)
            kalan = son["acik"][x["f"]]
            if z < 0.17:
                if son["bakiye"] > 0:
                    ode(son["bakiye"])
            elif z < 0.36:
                if kalan > 5000:
                    y = dene({"islem": "kart_indirim", "kart": x["k"], "tutar": tl(rnd.randint(1, max(1, kalan // 3)) if rnd.random() < 0.5 else rnd.randint(1, max(1, kalan // 3000)) * 1000), "bolme": rnd.choice(["esit", "son"])})
                    if y:
                        ind.append(y["id"])
            elif z < 0.6:
                if stok:
                    if son["bakiye"] > 20000:
                        y = dene({"islem": "stok_iade", "cari": c, "tutar": tl(rnd.randint(1, son["bakiye"] // 10000) * 5000)})
                        if y:
                            iade[y["id"]] = (x, 0)
                else:
                    bos = x["adet"] - sum(n for y, n in iade.values() if y is x)
                    if bos > 0:
                        n = rnd.randint(1, max(1, bos // 2))
                        y = dene({"islem": "iade", "ad": "RI%d" % (no[0] + 1), "fatura": x["f"], "adet": n})
                        if y:
                            iade[y["ad"]] = (x, n)
            elif z < 0.72:
                if iade:
                    ad = rnd.choice(sorted(iade))
                    y, n = iade[ad]
                    if stok:
                        if dene({"islem": "stok_iade_sil", "iade": ad}):
                            del iade[ad]
                            silik.append(("stok_iade_geri_yukle", "iade", ad))
                    elif rnd.random() < 0.6:
                        if dene({"islem": "fatura_iptal", "fatura": ad}):
                            del iade[ad]
                    else:
                        yeni = rnd.randint(1, y["adet"] - sum(m for q, m in iade.values() if q is y) + n)
                        if yeni != n and dene({"islem": "iade_duzenle", "iade": ad, "adet": yeni}):
                            iade[ad] = (y, yeni)
            elif z < 0.82:
                if kalan > 10000 and not mah:
                    tut = rnd.randint(1, kalan // 5000) * 5000
                    al = dene({"islem": "fatura", "tur": "alis", "ad": "RA%d" % n_c, "cari": c, "tutar": tl(tut)})
                    g += timedelta(days=1)
                    y = dene({"islem": "mahsup", "fatura": x["f"], "karsi": al["ad"], "tutar": tl(tut)})
                    mah.append(y["id"] if y else None)
                elif mah and mah[-1] and dene({"islem": "mahsup_kaldir", "mahsup": mah[-1]}):
                    mah[-1] = None
            elif z < 0.92:
                liste = ind if rnd.random() < 0.7 else oda
                if liste:
                    ad = rnd.choice(liste)
                    if dene({"islem": "hareket_sil", "hareket": ad}):
                        liste.remove(ad)
                        if liste is ind:
                            silik.append(("hareket_geri_yukle", "hareket", ad))
            elif len(isler) == 1 and kalan >= 2500 and not iade:
                dene({"islem": "kart_tahsilat", "kayit": x["k"], "tutar": tl(rnd.randint(1, kalan // 2500) * 2500)})
            if silik and rnd.random() < 0.35:
                i, alan, ad = silik.pop(rnd.randrange(len(silik)))
                if dene({"islem": i, alan: ad}):
                    if alan == "iade":
                        iade[ad] = (x, 0)
                    else:
                        ind.append(ad)
    hepsi.sort(key=lambda y: y[0])
    for k, ay_ in enumerate(("2026-01-25", "2026-02-05", "2026-02-15", "9999")):
        alt = ("", "2026-01-25", "2026-02-05", "2026-02-15")[k]
        sen["adimlar"] += [x for g_, x in hepsi if alt <= g_ < ay_] + [{"id": "k%d" % (k + 1), "islem": "kontrol", "gecikmis": True}]
    return sen


def main(argv):
    tohum = int(argv[argv.index("--tohum") + 1]) if "--tohum" in argv else 1
    islem = int(argv[argv.index("--islem") + 1]) if "--islem" in argv else 60
    tur = argv[argv.index("--tur") + 1] if "--tur" in argv else "ux18"
    sen = uret_s1(tohum, islem) if tur == "s1" else uret_m2(tohum, islem) if tur == "m2" else uret_c5c(tohum, islem) if tur == "c5c" else uret_m28(tohum, islem) if tur == "m28" else uret_k54(tohum, islem) if tur == "k54" else uret_k55(tohum, islem) if tur == "k55" else uret_k56(tohum, islem) if tur == "k56" else uret_k40(tohum, islem) if tur == "k40" else uret(tohum, islem)
    sys.stdout.write(json.dumps(sen, ensure_ascii=False, indent=1) + "\n")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
