"""kc35: muhasebe elle senaryolarına bakım 15'in yaşayan mutantlarını (B132c, B132g, B136b, B138b, B139b) öldürecek iki ELLE tablo — beklenenler kâhin koşulmadan, elle."""
import sys

p = sys.argv[1]
s = open(p, encoding="utf-8").read()

GP04_SON = '''}}, aciklama="Bakım 15 İ15-2 (Gider Ödemesi — YAPIM AŞAMASI): S-PG-9 = B — devir bilgi satırı (durmaz); devirden sonra arşiv yılı kalemine Karşılığını Yaz yok.")
'''
GP05 = '''
# ------------------------------------------------------------------------------------------------ GP05 — Gider Ödemesi komşuları (kc35 öz test: yaşayan mutantlar B132c / B132g / B136b / B139b)
S("gp05-b15-gider-odemesi-komsular", ["G2", "G3", "S-PG-9", "S-SUR-1", "M5"], [
    o("odeme", "2026-11-01", id="O0", cari="T1", yol="havale", banka="B1", tutar=100000),                     # işaretsiz, bağsız → Verilen Avans 1.000
    o("odeme", "2026-11-05", id="O1", cari="T1", yol="havale", banka="B1", tutar=500000, gider_odemesi=True, gider_adi="Kira"),
    o("tahsilat", "2026-11-01", cari="D1", yol="havale", banka="B1", tutar=200000),                             # Diğer cariden alınan avans 2.000
    o("odeme", "2026-11-05", id="O2", cari="D1", yol="havale", banka="B1", tutar=500000, gider_odemesi=True, gider_adi="Kira"),
    o("satis_faturasi", "2026-10-01", id="F2", cari="C2", M=50000, K=0),
    o("tahsilat", "2026-11-05", id="P2", cari="C2", yol="pos", pos="POS1", tutar=50000, valor="2026-11-16", fatura="F2"),
    o("pos_iade", "2026-11-12", id="PI1", tahsilat="P2", cari="C2", tutar=30000),
    o("sil", kaynak="PI1"),
    o("pos_iade", "2026-11-13", id="PI2", tahsilat="P2", cari="C2", tutar=30000),   # silinen iade sayılmaz: 300 ≤ 500 → KABUL
    o("odeme", "2026-12-10", id="OC", cari="C3", yol="havale", banka="B1", tutar=100000),                     # Müşteri'ye bağsız ödeme (iade bedeli)
    R("ak1", "acik_kalemler", cari="T1", tarih="2026-12-02"),
    MZ("mz", "2026-01-01", "2026-12-31"),
    o("devir", K="2026-12-31", ad="devir"),
], {"A": {
    # G3: O1'in karşılığı (A 0 → K 5.000) kuyruğa girmez, O1'in CH kalemi 5.000 azalır → O0'ın avansı 1.000 AÇIK kalır (karşılık O0'ı kapatmaz); 320|T1 1.000 + 5.000 − 5.000 = 1.000
    "ak1": [{"k": "odeme:O0", "tur": "odeme", "kalan": 100000, "vade": "2026-11-01", "tarih": "2026-11-01"}],
    "mz/satirlar/320|T1/bakiye": 100000,
    # G2: A'ya alınan avans (tahsilat) girmez → A 0, K 5.000; 336|D1 −2.000 + 5.000 − 5.000 = −2.000; 770 Kira 5.000 + 5.000
    "mz/satirlar/336|D1/bakiye": -200000, "mz/satirlar/770/bakiye": 1000000,
    # S-SUR-1: silinen iade toplama girmez → PI2 kabul; F2 500 − 500 + 300 = 300 açık; 120|C2 300
    "mz/satirlar/120|C2/bakiye": 30000, "redler": [],
    # M5: bilgi satırı yalnız Tedarikçi / Diğer carinin karşılığı girilmemiş avansı — T1 O0 1.000 (D1'in açığı tahsilat; C3 Müşteri → yazılmaz)
    "devir/bilgi": [{"kod": "KARSILIGI_GIRILMEMIS_AVANS", "cari": "T1", "odeme": "O0", "kalan": 100000}],
}}, aciklama="Bakım 15 (kc35 öz test): Gider Ödemesi karşılığı başka avansı kapatmaz (G3), A'ya alınan avans girmez (G2), silinen POS iadesi sınıra girmez (S-SUR-1), devir bilgisi Müşteri'yi yazmaz (M5).")
'''

S158_SON = '''}}, aciklama="Bakım 15 İ15-6: S-KLDK-2 = A — iade yazıldığı anda kilit varsa ve asıl fatura kilitli dönemde ise karar (4) küçülmesi yok; S-T4-1 çizgisi.")
'''
S162 = '''
# ------------------------------------------------------------------------------------------------ S162 — S-KLDK-2 = A + S19 A: iadeden SONRA kilit kaldırılsa da küçülme yok (kilit = iadenin YAZILDIĞI an)
S("s162-b15-kldk2-kilit-sonra-kalkar", ["S-KLDK-2", "S19", "karar (4)"], [
    o("satis_faturasi", "2026-12-01", id="SKF", cari="C1", M=90000, K=0),
    o("taksit_karti", "2026-12-02", id="KS", cari="C1", kaynak="mevcut_borc", toplam=60000,
      taksitler=[{"vade": "2027-02-01", "tutar": 20000}, {"vade": "2027-03-01", "tutar": 20000}, {"vade": "2027-04-01", "tutar": 20000}]),
    o("tahsilat", "2026-12-10", cari="C1", yol="havale", banka="B1", tutar=30000),
    o("donem_kilitle", tarih="2026-12-31"),
    o("satis_faturasi", "2027-01-05", id="SKF2", cari="C1", M=30000, K=0),
    o("satis_iade_faturasi", "2027-01-10", id="SI", cari="C1", M=30000, K=0, asil_fatura="SKF"),
    o("donem_kilidi_ac"),
    R("g", "gecikmis", cari="C1", tarih="2027-01-15"), R("kt", "kartlar", cari="C1", tarih="2027-01-15"),
    MZ("mz", "2026-01-01", "2027-12-31"),
], {"A": {
    # S19 A (muhasebe kuyruğunun kilit ölçüsü bağın YAZILDIĞI an — KULLANICI): iade 31.12 kilidi varken yazıldı → s158 ile AYNI sayılar (cari kâhini burada SUSAR — §47 Y35-13 (b))
    "g/gecikmis": 0,
    "kt": {"KS": {"kapali": False, "taksitler": [{"vade": "2027-02-01", "tutar": 20000, "kalan": 20000}, {"vade": "2027-03-01", "tutar": 20000, "kalan": 20000},
                                                 {"vade": "2027-04-01", "tutar": 20000, "kalan": 20000}]}},
    "mz/satirlar/120|C1/bakiye": 60000, "redler": [],
}}, aciklama="Bakım 15 (kc35 öz test): S-KLDK-2 = A + S19 A — iadeden sonra kilit kaldırılır; muhasebe kuyruğu yazılış kilidini kullanır (s158 ile aynı); cari kâhini SUS (BAŞ MİMAR ayrışması).")
'''
for capa, ek in ((GP04_SON, GP05), (S158_SON, S162)):
    assert s.count(capa) == 1, capa[:60]
    s = s.replace(capa, capa + ek)
open(p, "w", encoding="utf-8").write(s)
