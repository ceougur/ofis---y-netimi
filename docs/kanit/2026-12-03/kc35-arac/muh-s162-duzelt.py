"""kc35: s162 ELLE HESAP DÜZELTMESİ (ilk koşudan sonra): ilk elle hesapta kâhinin MEVCUT Y11 / EK-2B 28 kuralı ("kilit kaldırılırsa kural o dönem için kalkar" — etkin L = min(yazılış kilidi,
güncel kilit)) unutulmuştu. Tablo iki ana bölünür: (1) kilit iadeden sonra İLERİ alınır (S19 A — 'sonradan ilerleyen kilit kararı değiştirmez') → s158 sayıları; (2) kilit kaldırılır → kural kalkar,
karar (4) küçülmesi kurulur → SKF2 300 açık, gecikmiş 300 (kararın B ailesi). Kural değişmedi; yalnız elle tablo."""
import sys

p = sys.argv[1]
s = open(p, encoding="utf-8").read()
eski_bas = s.index('S("s162-b15-kldk2-kilit-sonra-kalkar"')
eski_son = s.index('\n', s.index('aciklama="Bakım 15 (kc35 öz test): S-KLDK-2 = A + S19 A', eski_bas)) + 1
YENI = '''S("s162-b15-kldk2-kilit-sonra-kalkar", ["S-KLDK-2", "S19", "EK-2B 28", "karar (4)"], [
    o("satis_faturasi", "2026-12-01", id="SKF", cari="C1", M=90000, K=0),
    o("taksit_karti", "2026-12-02", id="KS", cari="C1", kaynak="mevcut_borc", toplam=60000,
      taksitler=[{"vade": "2027-02-01", "tutar": 20000}, {"vade": "2027-03-01", "tutar": 20000}, {"vade": "2027-04-01", "tutar": 20000}]),
    o("tahsilat", "2026-12-10", cari="C1", yol="havale", banka="B1", tutar=30000),
    o("donem_kilitle", tarih="2026-12-31"),
    o("satis_faturasi", "2027-01-05", id="SKF2", cari="C1", M=30000, K=0),
    o("satis_iade_faturasi", "2027-01-10", id="SI", cari="C1", M=30000, K=0, asil_fatura="SKF"),
    o("donem_kilitle", tarih="2027-01-31"),                  # kilit iadeden SONRA ileri alınır
    R("g1", "gecikmis", cari="C1", tarih="2027-01-15"), R("kt1", "kartlar", cari="C1", tarih="2027-01-15"),
    o("donem_kilidi_ac"),                                    # kilit kaldırılır
    R("g2", "gecikmis", cari="C1", tarih="2027-01-15"),
    MZ("mz", "2026-01-01", "2027-12-31"),
], {"A": {
    # (1) S19 A (KULLANICI — muhasebe kuyruğunun kilit ölçüsü bağın YAZILDIĞI an; sonradan ilerleyen kilit değiştirmez): etkin L = min(31.12, 31.01) = 31.12 → s158 ile AYNI: gecikmiş 0, kart küçülmez
    "g1/gecikmis": 0,
    "kt1": {"KS": {"kapali": False, "taksitler": [{"vade": "2027-02-01", "tutar": 20000, "kalan": 20000}, {"vade": "2027-03-01", "tutar": 20000, "kalan": 20000},
                                                  {"vade": "2027-04-01", "tutar": 20000, "kalan": 20000}]}},
    # (2) Y11 / EK-2B 28 (kâhinin MEVCUT kuralı): kilit kaldırılınca kural o dönem için kalkar → iade kilitsiz yazılmış gibi: karar (4) küçülmesi (S-KLDK-2'nin B ailesi) → SKF2 300 açık, vadesi 05.01 → gecikmiş 300
    # (ELLE HESAP DÜZELTMESİ, ilk koşudan sonra: ilk elle hesap EK-2B 28'i unutup kaldırmadan sonra da s158 sayılarını yazmıştı — kural değişmedi; cari kâhini bu durumda SUSAR — §47 Y35-13 (b))
    "g2/gecikmis": 30000,
    # bakiye iki durumda da 900 + 300 − 300 − 300 = 600
    "mz/satirlar/120|C1/bakiye": 60000, "redler": [],
}}, aciklama="Bakım 15 (kc35 öz test): S-KLDK-2 = A + S19 A — iadeden sonra kilit ileri alınınca küçülme yine yok; kilit kaldırılınca EK-2B 28 ile kural kalkar (küçülme). Cari kâhini kaldırmada SUS.")
'''
s = s[:eski_bas] + YENI + s[eski_son:]
open(p, "w", encoding="utf-8").write(s)
