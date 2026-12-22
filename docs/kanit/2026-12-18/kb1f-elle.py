#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Cari kâhini bakım 46 (2.5.3 kb1f) — ELLE senaryo yazıcısı (kâhin KOŞULMADAN; beklenenler aşağıda elle yazılmış sabitler, hesabı KARARLAR §58 'Elle sayılar').

  python3 -I -B kb1f-elle.py <test/bagimsiz/cari/senaryolar klasörü>

d78'in k2 beklenenini Y46-1'e göre değiştirir (k0 / k1 AYNEN) ve yeni k46-01'i yazar."""
import json
import os
import sys


def yaz(yol, bas, adimlar, elle):
    satirlar = [json.dumps(a, ensure_ascii=False) for a in adimlar]
    govde = json.dumps(bas, ensure_ascii=False)[:-1] + ', "adimlar": [\n' + ",\n".join(satirlar) + "],\n"
    govde += '"elleBeklenen": ' + json.dumps(elle, ensure_ascii=False) + "}\n"
    json.loads(govde)
    open(yol, "w", encoding="utf-8").write(govde)


def d78(k):
    yol = os.path.join(k, "d78-c5c-s-k3-2-geri-alinmamis-kilit-gunu.json")
    s = json.load(open(yol, encoding="utf-8"))
    s["aciklama"] = (
        "2.5.2 bakım 35 (KARARLAR §47 Y35-12; S-K3-2 = A) + 2.5.3 bakım 46 (§58 Y46-1; KULLANICI 18.12 iki kararın çelişkisi = A — S-K32-TEYIT = A önce gelir): kilit 31.03 → 31.12 → 30.06'ya GERİ; "
        "15.05 tarihli bağ (tahsilatın TF'ye bağlanması) güncel (geri alınmış) kilidin İÇİNDE → hiç geri alınmamış 31.03 bu bağın sınırı DEĞİL (eşik e(31.03) = 30.06) → bağ olağan (madde 24): "
        "k2 TF 0 / TF2 408,00 / Borç Kalan 1.117,40 / gecikmiş 408,00; bakiye 1.525,40 DEĞİŞMEZ. k0 (kilit 31.03) ve k1 (31.12 ileri — Z = [31.03, 31.12], L_b(15.05) = 31.03) geri alma YOK → "
        "280,00 / 1.245,40 / gecikmiş 280,00 AYNEN. ELLE (k2): tt 128 → TF (iadeden sonra 175,20 → 47,20); th 15.03'te açık TF 47,20 + tb (TF2 22.03'te doğar) → TF 0, tb 1.245,40 − 128 = 1.117,40; "
        "TF2 408 açık (v 22.03 < bugün 15.01.2027), tb vadesi 19.02.2027 gelmedi → gecikmiş 408. DERS 59 — hangi yanlış kod bu testi geçerdi? 03.12 okuması (eski gün sınır — mutant 497) k2'de "
        "280,00 / 1.245,40 / 280,00 → kırmızı; bakım 34 okuması (mutant 441) SK-65 SUS → kırmızı; kilit geçmişini tutmayan (yalnız güncel kilit — mutant 424) k2'de 408 verir (AYIRAMAZ — onu k46-01 k3 ayırır) "
        "ama k1'de 408 verir → k1 kırmızı. TZ: tarih yalnız gün; gecikmişte 'bugün'ü 14.01 okuyan yol aynı sayıyı verir (TF2 v 22.03) — ders 13 ayırıcısı k46-01'de. Elle tablo docs/kanit/2026-12-18/kb1f-elle.py — kâhin koşulmadan.")
    s["dayanak"] = "KARARLAR.md §46 Y34-6, §47 Y35-12, §58 Y46-1; kc35-kararlar.md §1.4; kb1f-kararlar.md §1.1"
    e = s["elleBeklenen"]
    assert (e["k2:fatura:TF2:acik"], e["k2:hareket:tb:kalan"], e["k2:cari:T:gecikmis"]) in ((28000, 124540, 28000), (40800, 111740, 40800))
    e["k2:fatura:TF2:acik"] = 40800
    e["k2:hareket:tb:kalan"] = 111740
    e["k2:cari:T:gecikmis"] = 40800
    adimlar = s.pop("adimlar")
    elle = s.pop("elleBeklenen")
    yaz(yol, s, adimlar, elle)


def k4601(k):
    yol = os.path.join(k, "k46-01-c5c-y46-1-geri-alma-sonra-ileri-alma-ic-ve-dis-bag.json")
    bas = {
        "dil": "destekofis-cari/3",
        "ad": "k46-01-c5c-y46-1-geri-alma-sonra-ileri-alma-ic-ve-dis-bag",
        "bugun": "2027-01-15",
        "aciklama": (
            "2.5.3 bakım 46 (KARARLAR §58 Y46-1 — İKİNCİ ayırt edici örnek): kilit 31.03 → 31.12 → 30.06 (GERİ) → 31.08 (yeniden İLERİ). İçteki bağ utt 15.05 (UF'ye; 31.03 < 15.05 ≤ 30.06) ve dıştaki bağ "
            "utt2 15.07 (UF2'ye; 30.06 < 15.07 ≤ 31.08). Kurgu: UF 01.03.2026 400 · UB Borç 05.03 600 vade 19.02.2027 · uth 15.03 400 bağsız · UF2 22.03 500 · utt 15.05 300 → UF · uth2 10.06 200 bağsız · "
            "UD Borç 01.07 150 vade 14.01.2027 · utt2 15.07 400 → UF2; bugün 15.01.2027; bakiye her kontrolde 350. ELLE (kâhin koşulmadan): "
            "k1 (Z = [31.03, 31.12]; geri alma yok): utt L_b 31.03 → UF'nin 31.03 açığı 0 → bağsız 15.05; utt2 L_b 31.03, UF2 31.03'te 500 açık ≥ 400 → olağan → UF2 100; uth → UF 0; utt → UF2 0, UB 400; "
            "uth2 → UB 200; UD 150 → UF 0, UF2 0, UD 150, UB 200, gecikmiş 150. "
            "k2 (Z = [31.03 (e 30.06), 30.06]): utt olağan (eşik); utt2 L_b 30.06 → UF2'nin 30.06 açığı (utt olağan: UF 100; uth → UF 0, UB 300; uth2 → UF2 300) = 300 → utt2 300 UF2'ye, 100 15.07'de bağsız; "
            "ana: UF 0; UF2 500 − 300 − 200 = 0; UD 150 − 100 = 50 (v 14.01.2027 UB'den önce); UB 300; gecikmiş UD 50. "
            "k3 (31.08 ileri; eşik KALICI — §46 Y34-6 (ç)): k2 ile AYNI. "
            "DERS 59 — hangi yanlış kod bu testi geçerdi? 03.12 okuması (eşik yok — mutant 497): utt bağsız, UF2'nin 30.06 açığı 0 → utt2 tamamı bağsız → k2 / k3 UD 0, UB 350, gecikmiş 0 → kırmızı; "
            "eşiği ileri almada silen (mutant 498): k3 = 497 → kırmızı (k2 yeşil); kilit geçmişini tutmayan (yalnız güncel kilit — mutant 424): k3'te iki bağ olağan → UD 150, UB 200, gecikmiş 150 → kırmızı "
            "(k2'de doğru); bakım 34 okuması (441): SK-65 SUS → kırmızı; bağsız ödemeyi vade yerine belge tarihine dağıtan yol: uth2 UB'ye (05.03 < 22.03) → k2 UF2 100, UB 100, UD 150, gecikmiş 250 → kırmızı; "
            "dıştaki bağı kırpmayan (Y32-4 yok) yol: k2 = k3 = UD 150, UB 200, gecikmiş 150 → kırmızı; 'bugün'ü bir gün geri (14.01) okuyan yol (ders 13): UD vadesi gelmemiş → gecikmiş k1 0, k2 / k3 0 → kırmızı. AYIRAMADIĞI: yok bilinen. "
            "Elle tablo docs/kanit/2026-12-18/kb1f-elle.py — kâhin koşulmadan."),
        "dayanak": "KARARLAR.md §44 Y32-4, §46 Y34-6 (a) / (b) / (ç), §47 Y35-12, §58 Y46-1; kb1f-kararlar.md §1.1",
    }
    adimlar = [
        {"id": "c-u", "islem": "cari_ac", "ad": "U", "isim": "Umut Eşikli Zincir", "tarih": "2026-02-01"},
        {"id": "uf", "islem": "fatura", "ad": "UF", "cari": "U", "tutar": "400", "tarih": "2026-03-01"},
        {"id": "ub", "islem": "borc", "cari": "U", "tutar": "600", "tarih": "2026-03-05", "vade": "2027-02-19"},
        {"id": "uth", "islem": "tahsilat", "cari": "U", "tutar": "400", "tarih": "2026-03-15", "yol": "havale"},
        {"id": "uf2", "islem": "fatura", "ad": "UF2", "cari": "U", "tutar": "500", "tarih": "2026-03-22"},
        {"id": "utt", "islem": "tahsilat", "cari": "U", "tutar": "300", "tarih": "2026-05-15", "fatura": "UF", "yol": "havale"},
        {"id": "uth2", "islem": "tahsilat", "cari": "U", "tutar": "200", "tarih": "2026-06-10", "yol": "havale"},
        {"id": "ud", "islem": "borc", "cari": "U", "tutar": "150", "tarih": "2026-07-01", "vade": "2027-01-14"},
        {"id": "utt2", "islem": "tahsilat", "cari": "U", "tutar": "400", "tarih": "2026-07-15", "fatura": "UF2", "yol": "havale"},
        {"id": "kl1", "islem": "donem_kilitle", "tarih": "2026-03-31"},
        {"id": "kl2", "islem": "donem_kilitle", "tarih": "2026-12-31"},
        {"id": "k1", "islem": "kontrol", "gecikmis": True},
        {"id": "kl3", "islem": "donem_kilitle", "tarih": "2026-06-30"},
        {"id": "k2", "islem": "kontrol", "gecikmis": True},
        {"id": "kl4", "islem": "donem_kilitle", "tarih": "2026-08-31"},
        {"id": "k3", "islem": "kontrol", "gecikmis": True},
    ]
    elle = {}
    # k: (UF, UF2, UB Kalan, UD Kalan, bakiye, gecikmiş) — kuruş; ELLE (KARARLAR §58 'Elle sayılar', dünya C)
    for kk, (uf, uf2, ub, ud, bak, gec) in (("k1", (0, 0, 20000, 15000, 35000, 15000)),
                                             ("k2", (0, 0, 30000, 5000, 35000, 5000)),
                                             ("k3", (0, 0, 30000, 5000, 35000, 5000))):
        elle["%s:fatura:UF:acik" % kk] = uf
        elle["%s:fatura:UF2:acik" % kk] = uf2
        elle["%s:hareket:ub:kalan" % kk] = ub
        elle["%s:hareket:ud:kalan" % kk] = ud
        elle["%s:cari:U:bakiye" % kk] = bak
        elle["%s:cari:U:gecikmis" % kk] = gec
    yaz(yol, bas, adimlar, elle)


if __name__ == "__main__":
    k = sys.argv[1]
    d78(k)
    k4601(k)
    print("yazıldı: d78 (k2 değişti), k46-01 (yeni)")
