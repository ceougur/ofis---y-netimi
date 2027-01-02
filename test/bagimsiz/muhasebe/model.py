#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Muhasebe çekirdeği + yıl sonu devri — KÂHİN (temiz oda) modeli, DestekOfis 2.5.0.

Programın kodu GÖRÜLMEDEN, yalnız şu yazılı kurallardan kuruldu (CLAUDE.md KANIT KURALI 2, ders 5, 40, 43):
  docs/erp/MUHASEBELESTIRME-KURAL-KITABI.md (ANA KAYNAK; satır kimlikleri F-01, T-03, N-13 … aşağıda anılır),
  docs/erp/MUHASEBE-CEKIRDEGI-PLANI.md (§6, §7, §13), docs/devir/DEVIR-PLANI.md (§0, §4, §11, G2, G3, G7, G13, G14),
  docs/2.5.0-IS-LISTESI.md (A, C, D) ve ana oturumun 05.11.2026 17:16 UTC iletisi (ürün sahibi açık maddelerin hepsine "A").
BAKIM (05.11.2026, ikinci tur): docs/erp/MUHASEBELESTIRME-KURAL-KITABI-EK-1.md (M1–M14 öneri A, §1 Tek Yükümlülük Kuyruğu, §3 E1–E10,
§4 13 değişmez) + ürün sahibinin S1–S5 kararları (hepsi A; iş listesi D) + KG-3'ün ONAYLANAN metni ("kayıt (dosya) tahsilatı gelir
değil → Sınıflandırılmamış Tahsilatlar; carisiz Kasa girişi 649'da kalır").
BAKIM 2 (05.11.2026, üçüncü tur): docs/erp/MUHASEBELESTIRME-KURAL-KITABI-EK-2B.md (23, 24, 28, 32, 33, 35, K-2, K-3) + EK-2'nin geçerli maddeleri
(25–27, 29–31, 34, 36–40, K-1, E11–E25, §4) + ürün sahibinin 05.11 21:08 (S7, S8) ve 21:30 (1)–(7) kararları (hepsi A). Yorumlar README R1–R21.
BAKIM 3 (06.11.2026, dördüncü tur): ürün sahibinin 06.11 03:35 S11 (kilitli dönemde evrakla kapanan fatura kilitten sonraki karşılıksızla
yeniden açılmaz; karşılıksız tutar ayrı borç) ve S12 (Kasa açılışından önce tarihli Kasa hareketi reddedilir) kararları (A). Yorumlar README T1–T13.
BAKIM 4 (06.11.2026, beşinci tur): ürün sahibinin 06.11 04:50 S14 (şüpheli caride faturaya bağlı çek / senet faturanın durduğu hesaptan), S15 (kartlı
faturanın İptal Et'i kabul, kart kapanır, tahsilatlar avans), S18 (kilitli dönemin avans çeki karşılıksızsa tamamı ayrı borç), S19 (S11 / R3 kararı yazılış
anındaki kilide göre bir kez), S20 (geri yükleme veriyi aynen getirir; S12 yalnız yeni kayıtta; Mutabakat uyarısı) ve S21 (POS valörü resmî tatilde sonraki
iş günü) kararları (A). Yorumlar README Y1–Y23.
BAKIM 5 (06.11.2026, altıncı tur): ürün sahibinin 06.11 06:26 S24 (devirden önce K'den geride yazılmış karşılıksız / bağ devirde K kilidiyle; Devir
Raporu listeler), S25 (kısmen aktarılmış faturaya küçük çek önce 128; çekin fazlası bağsız alacak 120; nakit / havale / POS S14 ile aynı), S26 (geri
yüklenmiş açılış öncesi Kasa kaydının yalnız tutar düzeltmesi kabul) ve S27 (yarım gün iş günü; dinî bayram günleri tam gün tatil — tarihler resmî
kaynaktan) kararları (A). Yorumlar README Z1–Z12.
BAKIM 6 (06.11.2026, yedinci tur): ürün sahibinin 06.11 08:06 S39 (şüpheli caride faturaya bağlı Kredi Kartına İade S25 / S14 ile aynı) ve S40 (geri
yüklenmiş, açılış öncesi Kasa kaydının açıklama / cari düzeltmesi tarih değişmeden kabul; uyarı sürer) kararları (A) + BAŞ MİMAR KARARI 06.11 07:59 Z9
(S26 Silinenler'den geri alınan kayda da). Yorumlar README X1–X13.
BAKIM 7 (06.11.2026, sekizinci tur): ürün sahibinin 06.11 09:09 S44 (geri yüklenmiş, açılış öncesi Kasa kaydının fatura bağı / taksit kartı bağı / Normal
Cari Hesaba İşle düzeltmesi kabul; kayıt kendi gününde yeniden türetilir) ve S45 (böyle bir kayıt bağlıysa carisi "önce bağı kaldırın" ile red) kararları (A).
Yorumlar README V1–V10.
BAKIM 8 (06.11.2026, dokuzuncu tur): ürün sahibinin 06.11 10:57 S47 (göçteki "Açılış Olabilir" adayı onaya kadar 519, Bilanço "Kesin Değil — Onay Bekliyor"),
S48 (karşılıksız carisiz açılış evrakı: cari seçilirse borçlanır, seçilmezse B 519 / A 101), S49 (formdan carisiz evrak 649.90 / 770.90), S50 (tek kuyruk:
kart seçilmeden tahsilat taksiti de kapatır), S51 (Silinenler'den geri alınan ikinci açılış aday), S52 (Ödeme Sözü: gecikmiş sayılır, söz tarihine kadar otomatik
hatırlatma yok), S53 (kilitsiz geçmiş yıl yeni kuralla; Defter Mutabakatı bilgisi) kararları (A) + BAŞ MİMAR KARARLARI 06.11 10:53 B5 (KG-5 madde tarihi içe
aktarmanın yerel günü), B6 (KG-16 Türkçe küçük harf + ç/ı/ş katlama), B11 (T12), B14 (alt defter kural farkı fişle düzeltilmez). Yorumlar README W1–W19.
Ek kapsam (kullanıcı 06.11 12:06): S54 (aynı düzeltmede bağ + cari kabul), S55 (sonradan doğan hedefe bağ hedefin gününde), S56 (S44 düzeltmesinde
SUPHELI_NORMAL_ASIM), S57 (olağan bağlı kaydın carisi BAG_KALDIRILMALI). Yorumlar README U1–U8.
İkinci ek kapsam (kullanıcı 06.11 12:16): S65 (yalnız "Açılış…" ile başlayan aday — W5 aynen), S66 (formdan carisiz alınan evrakın karşılıksızı: seçilmezse
B 649.90 / A 101), S67 (takvim — kâhin dilinde yok), S68 (bizim bağsız ödememiz vadesi önce gelen alacak kalemini kapatır — kuyruk iki yönde). README Q1–Q5.
BAKIM 9 (06.11.2026, onuncu tur): ürün sahibinin 06.11 13:41 S72 (Ödeme Sözü'nün günü de otomatik hatırlatmaya girmez), S73 (söz carinin bütün borcunu
kapsar), S79 (olağan bağlı kayıtta aynı düzeltmede bağ + cari S54 gibi kabul) kararları (A); S74–S78 = C (BİLİNEN SINIR, kâhin susar). README P1–P9.
BAKIM 10 (06.11.2026, on birinci tur): ürün sahibinin 06.11 15:01 S80 (fatura formunda alınan peşin tahsilatın carisi düzeltilemez — FATURA_DUZENLENMELI) ve S81
(olağan tahsilat düzeltmesi şüpheli kaydı açık carinin 120 bakiyesini aşarsa S56 gibi SUPHELI_NORMAL_ASIM) kararları (A). README L1–L10.
BAKIM 11 (06.11.2026, on ikinci tur): ürün sahibinin 06.11 16:18 S83 (alış faturası formundaki peşin ödemenin carisi düzeltilemez — FATURA_DUZENLENMELI), S84
(formdaki peşinin carisi aynı kalıp bağı değiştirilemez — FATURA_DUZENLENMELI) ve S85 (Normal Cari kaydın yalnız tutar / tarih düzeltmesi ya da geri yüklenmiş
kayıtta yalnız cari düzeltmesi 120 bakiyesini aşarsa SUPHELI_NORMAL_ASIM, S56 ölçüsü) kararları (A). README Ö1–Ö10.
BAKIM K-D (27.11.2026, 2.5.1 devir bakımı): kullanıcı kararı 27.11 S-1 (önceki yılın 590 / 591'i yeni yıl Bilanço'sunda Geçmiş Yıllar'da; sonraki devirde önce
570.<yıl> / 580.<yıl>'a), S-2 (bekleyen "Açılış Olabilir" adayı devri durdurur), S-3 (düzeltilmemiş Kural Değişikliği Farkı devri durdurur) — A; BAŞ MİMAR
KARARLARI 27.11 §2 (1)–(7) (devirli = devirsiz). Yorumlar README KD1–KD26.
BAKIM 23 / K-D 11 (24.12.2026, 2.5.5): S-MMI-1 (fatura iptalinde ters madde), S-255-1 (yıl sınırı 31.12 + Aralık mahsubu reddi), S-255-2 (iz yalnız defterde), S-255-3 (Sil
reddi), S-MMI-2 (Alacak Yaz'ın nedeni → 611), S-MMI-4 (Diğer Giderler 770), S-MMI-5 (Değersiz Alacak'ta KDV payı, kısmi yazım, 644), S-C6ON-1 + K-1 … K-3 (kural farkı iki tabloda),
KS41-5 (kapalı karta tahsilat reddi) — A. Yorumlar README İ23-1 … İ23-16.
Saf Python, yalnız standart kütüphane. Para kuruş tamsayı; miktar Fraction.

Yapı:
  Dosya   — bir şirket veri dosyası (canlı, arşiv ya da devirden sonraki yeni yıl): kaynak kayıtlar (G-7: açık dönemde maddeler
            her okumada kaynaktan TÜRETİLİR) + saklanan fişler (Ç2: KDV mahsubu, açılış eşleştirme, kapanış, devir açılış, ters fiş).
  Gecis   — kaynak kayıtları tarih sırasıyla işleyip yevmiye maddelerini ve modül (kasa, banka, cari …) hareketlerini üretir.
  Model   — senaryoyu koşar: olaylar, dönem kilidi, devir (N-01…N-13), Devri Yenile (N-14), Devri Geri Al (N-15), raporlar.
Raporlar: mizan, büyük defter, gelir tablosu (MSUGT, 7/A yansıtma), bilanço (ters bakiye brütleştirme, hesaplanmış satırlar,
"Kesin Değil" nedenleri), gecikmiş borç (B1). Değişmezler: degismezler() ve devir_degismezleri().

İki dallı maddeler (kural kitabı §9 + iş listesi C): Kurallar(...) bayrakları; varsayılan A (ürün sahibi 05.11 17:16 "hepsi A").
B dalları GEÇERSİZ (kullanıcı A seçti); ucuz oldukları için duruyor, kanıt sayılmaz. KG-3: A = kullanıcıya gösterilip onaylanan metin
(kayıt tahsilatı 336.90, Kasa girişi 649.90); KITAP = kitabın §9 A'sı (ikisi 649.90, geçersiz); B = ikisi 336.90 (geçersiz).
"""

import copy
import datetime
import json
import math
from collections import defaultdict
from fractions import Fraction

DIL = "muhasebe-kahin/1"

# ------------------------------------------------------------------------------------------------ kural dalları (§9)
IKI_DALLI = ("B1", "KG2", "KG3", "KG5", "KG6", "KG7", "KG9", "KG11", "KG12", "KG15", "KG16")
DAL_DEGERLERI = {"KG3": ("A", "KITAP", "B")}


class Kurallar:
    """Açık kural maddelerinin dalları. Varsayılan A (ürün sahibi 05.11.2026 17:16 UTC)."""

    def __init__(self, **kw):
        for a in IKI_DALLI:
            setattr(self, a, "A")
        for a, d in kw.items():
            if a not in IKI_DALLI or d not in DAL_DEGERLERI.get(a, ("A", "B")):
                raise ValueError(f"bilinmeyen kural dalı {a}={d}")
            setattr(self, a, d)

    def etiket(self):
        fark = [f"{a}={getattr(self, a)}" for a in IKI_DALLI if getattr(self, a) != "A"]
        return ",".join(fark) or "A"

    @classmethod
    def etiketten(cls, s):
        if s in ("", "A"):
            return cls()
        return cls(**dict(p.split("=") for p in s.split(",")))


# ------------------------------------------------------------------------------------------------ sabit eşlemeler
G = "519"                    # geçici açılış hesabı "Eşleştirilecek Açılış Bakiyeleri" (KG-1 A; çekirdek §13 KABUL)
POS_KOMISYON = "653"         # §2 (653 → 760 geçişi 2.5.1, çekirdek §13); KG-6 yalnız TARİH
BANKA_MASRAF = "770"         # K-06, K-08, K-09 (KG-22 A)
BANKA_DIGER_GELIR = "649"    # K-12 (KG-22 A)
BANKA_DIGER_GIDER = "659"
DEGERSIZ_KALAN = "659"       # J-05 (KG-21 A)
KARSILIK_COZULME = "644"     # J-04 / J-06 öneri
YOLDAKI = "108.90"           # K-07 (KG-19 A)
POS_ATANMAMIS = "108.00"     # K-D 2 (README KD2-6): S184 = A "Hesabı Atanmamış" POS kovası (girdi §2 S184 metni; kitapta hesap yok)
BELGESIZ_GELIR = "600.90"    # KG-2 A (S-03, H-03, KG-5 B)
BELGESIZ_IADE = "610.90"     # KG-2 A (S-04)
BORC_YAZ = "602.90"          # C-01 (KG-4 A; çekirdek §13 "bugünkü 602 / 770 + .90")
ALACAK_YAZ = "770.90"        # C-02
ALACAK_YAZ_INDIRIM = "611"   # bakım 23 — S-MMI-2 = A (README İ23-10): müşteride Neden "İndirim / İskonto"; KDV satırı yok
KASA_GIDER = "770.90"        # K-02
CARISIZ_GELIR = "649.90"     # KG-3 A: carisiz Kasa girişi (K-01) "649'da kalır" (kitap K-01 öneri alt hesabı .90)
CARISIZ_PASIF = "336.90"     # KG-3 A: kayıt (dosya) tahsilatı (T-14) "Sınıflandırılmamış Tahsilatlar" (gelir değil)
IHRACAT_GELIR = "601"        # F-02 (KG-24 A)
CH_HESAP = {"musteri": "120", "tedarikci": "320", "diger": "336"}   # G-2 (KG-25 A)
GIDER_HESAP = {"genel": "770", "satis": "760", "finansman": "780", "demirbas": "255", "ceza": "689",
               "diger": "770"}   # bakım 23 — S-MMI-4 = A (README İ23-11): "Diğer Giderler" türü faturada 770  # F-06 + EK-1 M14
SINIFLANDIRILMAMIS_GIDER = "770.90"   # EK-1 M14: gider türü seçilmemiş / tanınmayan (kitap G-8)
# bakım 15 (README İ15-1; S-PG-1 = A — girdinin Gider Türü listesi AYNEN): Gider Ödemesi karşılığının gider hesabı; Diğer Giderler ve türsüz → 770.90; listede olmayan ad → RET
GIDER_ODEMESI_HESAP = dict([(a, "770") for a in ("Kira", "Elektrik Su ve Doğalgaz", "İnternet ve Telefon", "Kırtasiye ve Ofis Malzemesi", "Yakıt ve Ulaşım", "Bakım ve Onarım",
                                                  "Danışmanlık Muhasebe ve Hukuk", "Yemek ve İkram", "Sigorta", "Yazılım ve Abonelik", "Temizlik ve Güvenlik", "Maaş ve Personel")]
                           + [(a, "760") for a in ("Reklam ve Pazarlama", "Nakliye ve Kargo")] + [("Diğer Giderler", SINIFLANDIRILMAMIS_GIDER)])
YANSITMA = {"760": ("631", "761"), "770": ("632", "771"), "780": ("660", "781")}   # §2, N-02, N-03
# 2.4.9 kuralı (KG-15; çekirdek §1 ve §6 P2 bulguları): açılış karşı hesabı 500, açılış evrakı 602 / 770, cari açılışı AÇIKLAMADAN.
ESKI_ACILIS_KARSI = "500"
ESKI_EVRAK_ALINAN = "602"
ESKI_EVRAK_VERILEN = "770"
ESKI_KARSILIKSIZ_ACILIS = "770"   # 2.4.9: carisiz açılış evrakının karşılıksızı gidere (iş listesi A Ç5 EK "bugün 770, müşteriye borç yok"; README W7)
# bakım 13 (A2 BİLİNEN SINIR "geçişten önceki kilitli kayıt tahsilatları 602'de"; alt hesap kitap G-8 / §2 — README Ü4): kayıt tahsilatının ESKİ yönü
ESKI_KAYIT_TAHSILATI = "602.90"
# S49 A (README W8): formdan carisiz (açılış dışı) evrak — alınan 649.90 (KG-3 A ailesi), verilen 770.90 (K-02 ailesi)
CARISIZ_EVRAK_ALINAN = "649.90"
CARISIZ_EVRAK_VERILEN = "770.90"
# B14 (BAŞ MİMAR KARARI 06.11 10:53; README W18): Kural Farkı Düzeltme Fişi ALT DEFTER hesaplarına yazmaz — bakiyesi modülle eşleşen hesaplar + karşılık
ALT_DEFTER = ("100", "101", "102", "103", "108", "120", "121", "128", "129", "300", "309", "320", "321", "336")
# YALNIZ mutasyon B89 içindir (S53 B: göçte son tamamlanmış yılın 31 Aralık'ına kendiliğinden kilit + eski kuralla dondurma). Kâhinin kuralı bu DEĞİL (S53 A).
S53_OTO_KILIT = False

# Hesap planı (kural kitabı §2): kod → (ad, tür, kalem). Tür: A aktif, A- düzenleyici aktif, P pasif, Ö özkaynak, Ö- eksi özkaynak,
# GE gelir, GI gider/indirim, MAL 7/A, KP kapanış. Kalem: bilanço (I.A …) ya da gelir tablosu (A … K).
HESAPLAR = {
    "100": ("Kasa", "A", "I.A"), "101": ("Alınan Çekler", "A", "I.A"), "102": ("Bankalar", "A", "I.A"),
    "103": ("Verilen Çekler ve Ödeme Emirleri (−)", "A-", "I.A"), "108": ("Diğer Hazır Değerler", "A", "I.A"),
    "120": ("Alıcılar", "A", "I.C"), "121": ("Alacak Senetleri", "A", "I.C"), "127": ("Diğer Ticari Alacaklar", "A", "I.C"),   # 127: EK-2 36 / E14
    "128": ("Şüpheli Ticari Alacaklar", "A", "I.C"),
    "129": ("Şüpheli Ticari Alacaklar Karşılığı (−)", "A-", "I.C"), "136": ("Diğer Çeşitli Alacaklar", "A", "I.D"),
    "153": ("Ticari Mallar", "A", "I.E"), "159": ("Verilen Sipariş Avansları", "A", "I.E"), "190": ("Devreden KDV", "A", "I.H"),
    "191": ("İndirilecek KDV", "A", "I.H"), "193": ("Peşin Ödenen Vergiler ve Fonlar", "A", "I.H"),
    "198": ("Diğer Çeşitli Dönen Varlıklar", "A", "I.H"), "255": ("Demirbaşlar", "A", "II.D"),
    "300": ("Banka Kredileri", "P", "III.A"), "309": ("Diğer Mali Borçlar", "P", "III.A"), "320": ("Satıcılar", "P", "III.B"),
    "321": ("Borç Senetleri", "P", "III.B"), "336": ("Diğer Çeşitli Borçlar", "P", "III.C"),
    "340": ("Alınan Sipariş Avansları", "P", "III.D"), "360": ("Ödenecek Vergi ve Fonlar", "P", "III.F"),
    "370": ("Dönem Kârı Vergi ve Diğer Yasal Yükümlülük Karşılıkları", "P", "III.G"), "391": ("Hesaplanan KDV", "P", "III.I"),
    "500": ("Sermaye", "Ö", "V.A"), "519": ("Eşleştirilecek Açılış Bakiyeleri", "Ö", "V.G"),   # EK-2 39 / E15: "(Geçici)" yalnız Bilanço satırında
    "570": ("Geçmiş Yıllar Kârları", "Ö", "V.D"), "580": ("Geçmiş Yıllar Zararları (−)", "Ö-", "V.E"),
    "590": ("Dönem Net Kârı", "Ö", "V.F"), "591": ("Dönem Net Zararı (−)", "Ö-", "V.F"),
    "600": ("Yurt İçi Satışlar", "GE", "A"), "601": ("Yurt Dışı Satışlar", "GE", "A"), "602": ("Diğer Gelirler (Taksitli Satış, Kayıt Tahsilatları)", "GE", "A"),
    "610": ("Satıştan İadeler (−)", "GI", "B"), "611": ("Satış İskontoları (−)", "GI", "B"), "612": ("Diğer İndirimler (−)", "GI", "B"),
    "621": ("Satılan Ticari Mallar Maliyeti (−)", "GI", "D"),
    "631": ("Pazarlama Satış ve Dağıtım Giderleri (−)", "GI", "E"), "632": ("Genel Yönetim Giderleri (−)", "GI", "E"),
    "642": ("Faiz Gelirleri", "GE", "F"), "644": ("Konusu Kalmayan Karşılıklar", "GE", "F"),
    "649": ("Diğer Olağan Gelir ve Kârlar", "GE", "F"), "653": ("Komisyon Giderleri (−)", "GI", "G"),
    "654": ("Karşılık Giderleri (−)", "GI", "G"), "659": ("Diğer Olağan Gider ve Zararlar (−)", "GI", "G"),
    "660": ("Kısa Vadeli Borçlanma Giderleri (−)", "GI", "H"), "671": ("Önceki Dönem Gelir ve Kârları", "GE", "I"),
    "681": ("Önceki Dönem Gider ve Zararları (−)", "GI", "J"), "689": ("Diğer Olağandışı Gider ve Zararlar (−)", "GI", "J"),
    "690": ("Dönem Kârı veya Zararı", "KP", None), "691": ("Dönem Kârı Vergi ve Diğer Yasal Yükümlülük Karşılıkları (−)", "KP", "K"),
    "692": ("Dönem Net Kârı veya Zararı", "KP", None),
    "760": ("Pazarlama Satış ve Dağıtım Giderleri", "MAL", "E"), "761": ("Pazarlama Satış ve Dağıtım Giderleri Yansıtma", "MAL", None),
    "770": ("Genel Yönetim Giderleri", "MAL", "E"), "771": ("Genel Yönetim Giderleri Yansıtma", "MAL", None),
    "780": ("Finansman Giderleri", "MAL", "H"), "781": ("Finansman Giderleri Yansıtma", "MAL", None),
}
# Ters bakiye (§7.3; çekirdek §13): "KD" = aynı kalemde eksi + Kesin Değil; kalem kodu = brütleştirme hedefi; "KG14" = 198 + Kesin Değil.
TERS = {"100": "KD", "101": "KD", "102": "III.A", "103": "KD", "108": "KD", "120": "III.D", "121": "KD", "127": "III.D", "128": "KD", "129": "KD",
        "153": "KD", "300": "KD", "309": "I.D", "320": "I.E", "321": "KD", "336": "I.D", "360": "KG14"}
BILANCO_KALEMLERI = {
    "I.A": "Hazır Değerler", "I.C": "Ticari Alacaklar", "I.D": "Diğer Alacaklar", "I.E": "Stoklar", "I.H": "Diğer Dönen Varlıklar",
    "II.D": "Maddi Duran Varlıklar", "III.A": "Mali Borçlar", "III.B": "Ticari Borçlar", "III.C": "Diğer Borçlar",
    "III.D": "Alınan Avanslar", "III.F": "Ödenecek Vergi ve Diğer Yükümlülükler", "III.G": "Borç ve Gider Karşılıkları",
    "III.I": "Diğer Kısa Vadeli Yabancı Kaynaklar", "V.A": "Ödenmiş Sermaye", "V.D": "Geçmiş Yıllar Kârları",
    "V.E": "Geçmiş Yıllar Zararları (−)", "V.F": "Dönem Net Kârı (Zararı)",
    "V.K": "Geçmiş Yıllar Kârları (Zararları) — Kapanmamış", "V.G": "Eşleştirilecek Açılış Bakiyeleri (Geçici)",
}
GT_SIRA = ("A", "B", "C", "D", "BSK", "E", "FK", "F", "G", "H", "OK", "I", "J", "DK", "K", "DNK")

# S14 A (çek / senet) + S25 (c) A (nakit / havale / POS; README Z7) + S39 A (Kredi Kartına İade, T-11; README X1–X4; bakım 5'in Z8 susması kalktı):
# şüpheli caride faturaya bağlı tahsilat faturanın durduğu hesaptan düşer (önce şüpheli kısım, kalanı 120).
S14_YOLLARI = ("cek", "senet", "nakit", "havale", "pos", "kart")
# S26 A (tutar; README Z9) + S40 A (karar metninin saydığı tutar dışı alanlar: açıklama, cari; README X7–X10): geri yüklenmiş, açılıştan önce tarihli Kasa
# kaydının tarih değişmeden düzeltilebilen alanları. S44 A (README V1–V3): fatura bağı, taksit kartı bağı, "Normal Cari Hesaba İşle" de (bakım 6 X11 (a) susması
# kalktı). Öbürleri (banka, evrak, yol, kart, formdaki peşin …) → kâhin susar (README X11 (a)'nın kalanı, V10).
S26_S40_ALANLARI = ("tarih", "tutar", "aciklama", "cari")
S44_ALANLARI = ("fatura", "taksit_karti", "normal_cari")

ACILIS_TURLERI = {"kasa_acilis", "cari_acilis", "banka_acilis", "kart_acilis", "kredi_acilis", "stok_acilis", "evrak_acilis",
                  "taksit_excel", "devir_kasa", "devir_cari", "devir_banka", "devir_kart", "devir_kredi",
                  "devir_stok", "devir_evrak", "devir_pos", "devir_yoldaki", "devir_supheli", "devir_taksit", "devir_pos_atanmamis"}


# ------------------------------------------------------------------------------------------------ yardımcılar
def gun(s):
    return datetime.date.fromisoformat(s)


def ertesi(s):
    return (gun(s) + datetime.timedelta(days=1)).isoformat()


def onceki(s):
    return (gun(s) - datetime.timedelta(days=1)).isoformat()


def ay_sonu(ay):
    y, m = int(ay[:4]), int(ay[5:7])
    sonraki = datetime.date(y + (m == 12), m % 12 + 1, 1)
    return (sonraki - datetime.timedelta(days=1)).isoformat()


def yil(s):
    return int(s[:4])


# S21 A (kullanıcı 06.11 04:50; README Y19–Y23): POS valörü resmî tatile düşerse bir sonraki iş gününe kayar; hafta sonu da (ana oturum K3).
# S27 A (kullanıcı 06.11 06:26; README Z11, Z12): YARIM GÜN (28 Ekim 13:00'ten, bayram arifesi 13:00'ten) İŞ GÜNÜ — valör kaymaz; dinî bayram günleri tam gün
# tatil, atlanır — tarihleri YALNIZ resmî kaynaktan okunmuşsa (Diyanet / Resmî Gazete). 2429 sayılı Kanun md. 1–2 (kâhinin bilgisi; birincil metin bu bakımda
# da açılamadı — mevzuat.gov.tr zaman aşımı). Bu bakımda resmî kaynak bayram tarihi VERMEDİ → dinî bayram pencereleri (arife dahil; arifeden bir gün önce –
# bayramdan bir gün sonra) "belirsiz" kalır, kâhin orada kural kurmaz. Bayram takvimi yalnız 2026–2027; öbür yıllarda sabit tam gün tatil dışındaki her gün
# belirsiz (bayram bilinmez — 28 Ekim dahil).
RESMI_TATIL_TAM = ("01-01", "04-23", "05-01", "05-19", "07-15", "08-30", "10-29")
RESMI_TATIL_YARIM = ("10-28",)                  # S27 A: iş günü (13:00'e kadar açık)
DINI_BAYRAM_YILLARI = ("2026", "2027")
DINI_BAYRAM_DOGRULANMADI = (("2026-03-18", "2026-03-23"), ("2026-05-25", "2026-05-31"), ("2027-03-07", "2027-03-12"), ("2027-05-14", "2027-05-20"))


def tatil_turu(s):
    """"tam" (2429 tam gün resmî tatil) · "yarim" (S27 A: yarım gün — İŞ GÜNÜ) · "belirsiz" (doğrulanmamış dinî bayram penceresi, arife dahil / bayram
    takvimi bilinmeyen yıl) · None (tatil değil)."""
    if s[5:] in RESMI_TATIL_TAM:
        return "tam"
    if s[:4] not in DINI_BAYRAM_YILLARI or any(a <= s <= b for a, b in DINI_BAYRAM_DOGRULANMADI):
        return "belirsiz"
    if s[5:] in RESMI_TATIL_YARIM:
        return "yarim"
    return None


def pos_etkin_valor(valor, tatil=True):
    """D-01 + S21 + S27: nominal valörden başlayarak ilk iş günü (hafta sonu da tam gün resmî tatil de değil; yarım gün İŞ GÜNÜ). tatil=False: yalnız hafta
    sonu (donmuş 2.4.9 türetmesi, README Y22). Yol belirsiz güne değerse senaryo hatası (kâhin susar)."""
    g = gun(valor)
    while True:
        s = g.isoformat()
        tt = tatil_turu(s) if tatil else None
        if tt == "belirsiz":
            raise AssertionError(f"senaryo hatası: POS valörü {valor} belirsiz güne ({s}: doğrulanmamış dinî bayram / bayram takvimi bilinmeyen yıl) "
                                 "değiyor — kâhin susar (README bakım 4 Y21, bakım 5 Z12)")
        if g.weekday() < 5 and tt in (None, "yarim"):
            return s
        g += datetime.timedelta(days=1)


def yuvarla(x):
    """G-1: kuruşa, yarım yukarı; eksi tutarda mutlak değere uygulanır."""
    x = Fraction(x)
    if x >= 0:
        return int(math.floor(x + Fraction(1, 2)))
    return -int(math.floor(-x + Fraction(1, 2)))


# bakım 21 — kb2-4 = A (KULLANICI; README İ21-4): kalemsiz iadenin KDV dahil tutarı önce MATRAHA bölünür, matrah G-1 ile (yarım yukarı) kuruşa yuvarlanır, KDV = toplam − matrah.
# Dilde bölme yolu yok (§5 — yeni alan eklenmez); kural bu yardımcıda ve öz testte DEĞİŞMEZ olarak (her elle kalemsiz iadenin (M, K)'si bir yasal orana uyar).
KDV_ORANLARI = (0, 1, 8, 10, 18, 20)


def kalemsiz_iade_bol(toplam, oran):
    """kb2-4 = A: (matrah, KDV) — matrah = yuvarla(toplam ÷ (1 + oran/100)), KDV = toplam − matrah (kuruş)."""
    m = yuvarla(Fraction(toplam) / (1 + Fraction(oran, 100)))
    return m, toplam - m


def ana(h):
    return h.split(".")[0]


def gider_hesabi(v):
    """F-06 gider türü → hesap (EK-1 M14 + EK-2 38 / E17): boş ya da varsayılan → 770; eşlemede olmayan değer → 770.90 (G-8)."""
    g = v.get("gider_turu")
    if not g:
        return "770"
    return GIDER_HESAP.get(g, SINIFLANDIRILMAMIS_GIDER)


KDV_HESAPLARI = ("191", "391")


def kdv_etiketle(satirlar, tarih, kg7="A", zorla=None):
    """EK-1 M8: 191 / 391 satırına KDV dönemi etiketi (191: KDV İndirim Dönemi alanı, KG-7; boşsa belge ayı; 391: belge ayı).
    zorla verilirse (S4 A: mahsuptan sonra girilen ters kayıt) etiket o ay olur."""
    for s in satirlar:
        if s["h"] in KDV_HESAPLARI:
            e = dict(s["e"] or {})
            if zorla:
                e["donem"] = zorla
            elif "donem" not in e:
                ia = e.get("indirim_ayi") if (s["h"] == "191" and kg7 == "A") else None
                e["donem"] = ia or tarih[:7]
            s["e"] = e
    return satirlar


# 2.3.0 şüpheli kabul §1 K3: aynı gün sırası al → karşılık → değersiz → alacak satırı → çıkar (girilme sırasından bağımsız)
GUN_SINIFI = {"supheliye_al": 0, "karsilik_ayir": 1, "degersiz_yaz": 2, "supheliden_cikar": 4}
IPTAL_STOK_TERSI = {"satis": "satis_iade", "alis": "alis_iade", "satis_iade": "satis", "alis_iade": "alis"}   # bakım 23 (README İ23-8)
FATURA_TURLERI = {"satis_faturasi", "alis_faturasi", "satis_iade_faturasi", "alis_iade_faturasi", "esmm", "gelen_smm"}


def s2_anahtari(o):
    """S2 A (TBK 102): vadesi ilk gelen → eşitse belge tarihi → eşitse giriş sırası (ders 31)."""
    return (o["vade"], o["tarih"], o["sira"])


def bilanco_hesabi(h):
    return h[0] in "12345"


def sonuc_hesabi(h):
    return h[0] in "67"


def acilis_aciklamasi(s):
    """Donmuş 2.4.9 türetmesinin "açılış AÇIKLAMADAN" tanıması (çekirdek §1; bakım 1'den beri; 2.4.9'un gerçek eşleşmesi DOĞRULANMADI)."""
    s = (s or "").strip().replace("İ", "i").replace("I", "ı").lower()
    return s.startswith("açılış")


KG16_KATLAMA = str.maketrans("çış", "cis")


def kg16_aciklamasi(s):
    """B6 (BAŞ MİMAR KARARI 06.11 10:53; README W5): KG-16 "Açılış Olabilir" eşleşmesi — baştaki boşluk atılır, Türkçe küçük harf (İ → i, I → ı),
    ç / ı / ş katlanır; "acilis" ile başlıyorsa aday. "Devir" / "Devreden" girmez."""
    s = (s or "").lstrip().replace("İ", "i").replace("I", "ı").lower().translate(KG16_KATLAMA)
    return s.startswith("acilis")


try:
    from zoneinfo import ZoneInfo
    ISTANBUL = ZoneInfo("Europe/Istanbul")
except Exception:                                  # pragma: no cover — tz veritabanı yoksa Türkiye 2016'dan beri sabit UTC+3
    ISTANBUL = datetime.timezone(datetime.timedelta(hours=3))


def yerel_gun(ani):
    """B5 (BAŞ MİMAR KARARI; README W16): içe aktarma anının Europe/Istanbul YEREL günü — süreç saat diliminden bağımsız. Saat dilimsiz an senaryo hatası."""
    x = datetime.datetime.fromisoformat(ani.replace("Z", "+00:00"))
    if x.tzinfo is None:
        raise AssertionError(f"senaryo hatası: yukleme_ani saat dilimi taşımalı ({ani})")
    return x.astimezone(ISTANBUL).date().isoformat()


def alt_defter_mi(h):
    return ana(h) in ALT_DEFTER


def L(h, tutar, c=None, **e):
    """Yevmiye satırı; tutar işaretli (+ borç, − alacak)."""
    return {"h": h, "c": c, "b": tutar if tutar > 0 else 0, "a": -tutar if tutar < 0 else 0, "e": e or None}


def Bo(h, t, c=None, **e):
    return L(h, t, c, **e)


def Al(h, t, c=None, **e):
    return L(h, -t, c, **e)


def anahtar(h, c):
    return f"{h}|{c}" if c else h


def ayir(k):
    h, _, c = k.partition("|")
    return h, (c or None)


class PosIadeSus(AssertionError):
    """Bakım 17 (README İ17-13; dil eki §4 (d)): KD3-1 (a) — kilitli / devredilmiş dönemdeki POS tahsilatının iadesi; cari kapanışı iki okumalı (K-D 3 KULLANICIYA SORULMALI 1,
    YANITSIZ). Yalnız o carinin kuyruğu kurulamaz: kalem raporları ve TYK değişmezleri susar, defter karşılaştırılır."""


class Red(Exception):
    """Program bu isteği reddetmeli (4xx); kod ve neden."""

    def __init__(self, kod, neden="", nedenler=None, ek=None):
        super().__init__(f"{kod}: {neden}")
        self.kod, self.neden = kod, neden
        self.nedenler = nedenler                    # K-D 2 (README KD2-5): devir reddinde o anda gerçekleşen BÜTÜN durdurma nedenlerinin kodları (sıralı)
        self.ek = ek                                # bakım 16 (README İ16-1, İ16-11): reddin yapılandırılmış ayrıntısı (ay listesi / çakışmalar) — kayda AYNEN girer


class Kaynak:
    # kilit: kaydın YAZILDIĞI andaki dosya kilidi (S19 A, README Y11); geri: Silinenler'den / yedekten geri yüklenmiş kayıt (S20 A, README Y15)
    # eski: göç verisi (yedekten gelen eski sürüm kaydı; KG-16 "göçte" — README W1); s51: Silinenler'den carinin başka açılışı varken geri alınan açılış (W10)
    # s210: bakım 14 (S210 / S211 = A; README İ2 / İ3) — içine aldığı fatura İPTAL edildiği için KAPANAN Mevcut Borç kartı (iptal anında bir kez)
    # ilk_kilit / cekildi: bakım 17 (README İ17-2; S-K4B3-2 = B): devrin K kilidine çektiği (kilide_cek) kaydın ASIL yazılış kilidi — iade küçültmesinin ölçüsü
    __slots__ = ("id", "tur", "tarih", "seq", "v", "durum", "devir", "kilit", "geri", "eski", "s51", "s210", "ilk_kilit", "cekildi", "iptal",
                 "onceki_surum", "kural_kalkti", "deg_borc")

    def __init__(self, id, tur, tarih, seq, v, devir=None):
        self.id, self.tur, self.tarih, self.seq, self.v, self.devir = id, tur, tarih, seq, v, devir
        self.durum = "aktif"
        self.kilit, self.geri = None, False
        self.eski, self.s51 = False, False
        self.s210 = False
        self.ilk_kilit, self.cekildi = None, False
        self.iptal = None                    # bakım 23 — S-MMI-1 = A (README İ23-1): deftere yazılan iptal {"gun", "ters", "seq"}; None = iptal yok ya da eski sürümün izsiz iptali
        self.onceki_surum = False            # bakım 28 — S-258-63 = A (README İ28-6): önceki sürümde yazılmış kayıt (yedekten / göçten önce) — aynı gün kuralı işlemez
        self.kural_kalkti = False            # bakım 28 (README İ28-7): tutarı düzeltilince şüpheliye alınmayan borca sığmayan ödeme — aynı gün kuralı o ödemede kalktı
        self.deg_borc = None                 # bakım 29 — S-258-104 = A (README İ29-7): Değersiz Alacak yazılırken borçlara dağılımı [(borç, tutar)]; None = önceki sürümün satırı


class Madde:
    __slots__ = ("id", "tarih", "sinif", "seq", "kaynak", "tur", "satirlar", "ek")

    def __init__(self, id, tarih, sinif, seq, kaynak, tur, satirlar, ek=None):
        self.id, self.tarih, self.sinif, self.seq, self.kaynak, self.tur, self.satirlar = id, tarih, sinif, seq, kaynak, tur, satirlar
        self.ek = ek or {}

    def sozluk(self):
        d = {"id": self.id, "tarih": self.tarih, "sinif": self.sinif, "kaynak": self.kaynak, "tur": self.tur,
             "satirlar": [{k: v for k, v in s.items() if v not in (None, 0)} for s in self.satirlar]}
        if self.ek.get("fis_grubu"):
            d["fis_grubu"] = self.ek["fis_grubu"]
        return d


def madde_kur(id, tarih, sinif, seq, kaynak, tur, satirlar, ek=None):
    s = [x for x in satirlar if x["b"] or x["a"]]
    if not s:
        return None
    tb, ta = sum(x["b"] for x in s), sum(x["a"] for x in s)
    if tb != ta or tb <= 0:
        raise AssertionError(f"dengesiz madde {id}: borç {tb} alacak {ta}")
    return Madde(id, tarih, sinif, seq, kaynak, tur, s, ek)


# G-4 (ders 31) + EK-2 25 / E13: sınıf kodu → aynı gün sırası. Kodlar: 0 açılış, 1 olağan, 4 önceki yıl sonucu (Gelir Tablosu DIŞI;
# yalnız devir kapanışında K günü), 2 dönem sonu, 3 kapanış.
SINIF_SIRASI = {0: 0, 1: 1, 4: 2, 2: 3, 3: 4}
GT_DISI = (3, 4)                      # Gelir Tablosu'na girmeyen sınıflar (kitap §4 + E13)


def sira_anahtari(m):
    return (m.tarih, SINIF_SIRASI[m.sinif], m.seq, m.id)


# ------------------------------------------------------------------------------------------------ türetme geçişi
class Gecis:
    """Kaynak kayıtları (tarih, sınıf, yazım sırası) ile işler; maddeleri ve modül hareketlerini üretir."""

    def __init__(self, dosya, kural="2.5.0", s14=None, donma=None):
        self.d, self.kural, self.k = dosya, kural, dosya.k
        self.donma = donma                   # bakım 13 (Ü17): göçteki 2.4.9 kilidinin donmuş türetmesi (kilit tarihi) — S14 adayı varsa kâhin susar
        self.maddeler, self.mod, self.stok, self.mahsup = [], [], [], []
        self.evrak, self.pos, self.supheli, self.kart, self.yoldaki = {}, {}, {}, {}, {}
        self.uyarilar, self.acilis_olabilir = [], []
        self.kg16 = {}                       # S47 / S51 (README W2, W3, W10): aday kimliği → {cari, yon, tutar, tarih, seq, onay}
        self.gun_ici = {}                    # bakım 27 — S-258-11 = A (README İ27-1): (cari, gün) → o gün Al'dan önce yazılmış ödemelerden ilkinin yazım sırası
        self.gun_ici_odeme = set()           # bakım 27: Al'dan önce yazıldığı için kuyrukta Al'dan önce sayılan ödemeler (kaynak kimliği)
        self.supheli_olay = []               # (tarih, seq, cari, "tahsil" | "degersiz", tutar, kayıt, hedef) — şüpheli kuyruğu (M13, K3; S14 hedef)
        # S14 A (README Y1–Y5): şüpheli caride faturaya bağlı çek / senet → plan {tahsilat: [(kayıt, tutar)]} (Dosya.gecis yakınsatır), adaylar ölçülür
        self.s14 = dict(s14 or {})
        self.s14_aday = []                   # (tarih, seq, cari, tahsilat, "fatura:<id>", tutar)
        self.kart_iptal = {}                 # S15 A (README Y9): iptal edilen faturanın tahsilatlı kartı — kapalı, taksitsiz
        self.devir_kalemleri = {}            # cari → devreden açık kalemler (M2; defterde tek satır, M3)
        self.devir_supheli = {}              # cari → devreden şüpheli kuyruğu kalemleri (M13)
        self.deg_pay = dosya.deg_pay         # bakım 23 — S-MMI-5 = A (README İ23-12): Değersiz Alacak olayı → KDV payı (Dosya._degersiz_paylari)
        self._izde = None                    # bakım 23 (README İ23-1): iptal edilen faturanın yalnız defter / stok izi yazılırken o kaynak
        self._emit = defaultdict(list)       # kaynak id → maddeleri (R-01 için)
        self._modk = defaultdict(list)       # kaynak id → modül hareketleri (R-01 için)

    # -- pencere: arşiv ≤ K (devirde valörü K'den sonraya kalan parçalar yeni yıla açılışla geçer)
    def _icinde(self, tarih):
        return self.d.ust is None or tarih <= self.d.ust

    def madde(self, k, tarih, sinif, satirlar, tur=None, alt=0, ek=None):
        if not self._icinde(tarih):
            return
        if self._izde is k:                          # bakım 23 (README İ23-1, İ23-4): iz yalnız defterde — cari satırı kuyruk / bağ kimliği taşımaz; formdaki para (alt ≠ 0) yazılmaz
            if alt:
                return
            satirlar = [dict(s, e={x: y for x, y in (s["e"] or {}).items() if x == "indirim_ayi"} or None) for s in satirlar]
            ek = dict(ek or {}, iptal_izi="asil")
        if k.devir and sinif == 0:                   # karar (7): devrin bütün açılış maddeleri TEK açılış fişi
            ek = dict(ek or {}, fis_grubu=f"devir_acilis:{k.devir}")
        m = madde_kur(f"{k.id}#{alt}", tarih, sinif, k.seq, k.id, tur or k.tur, satirlar, ek)
        if m:
            kdv_etiketle(m.satirlar, tarih, self.k.KG7)
            self.maddeler.append(m)
            self._emit[k.id].append(m)

    def m(self, k, tarih, anah, delta, sinif=1):
        if delta and self._icinde(tarih) and self._izde is not k:
            self.mod.append((tarih, sinif, k.seq, anah, delta, k.id))
            self._modk[k.id].append((tarih, anah, delta))

    def stok_har(self, k, tarih, urun, miktar, deger, tur):
        if self._icinde(tarih):
            self.stok.append((tarih, 0 if tur == "acilis" else 1, k.seq, urun, Fraction(miktar), deger, tur))
            if self._izde is k:                      # bakım 23 (README İ23-8): mal ters maddenin gününde geri girer / çıkar; alışta M de düşer
                self.stok.append((k.iptal["ters"], 1, k.iptal["seq"], urun, -Fraction(miktar), None if deger is None else -deger, IPTAL_STOK_TERSI[tur]))

    # -- şüpheli kayıtları (2.3.0 kabul §1 K1–K7, plan §3.11b): cari → kayıtlar (eskiden yeniye) {id, tarih, kalan, karsilik}
    def sup_toplam(self, c):
        rs = self.supheli.get(c, [])
        return sum(r["kalan"] for r in rs), sum(r["karsilik"] for r in rs)

    def _sonraki_al(self, k, r):
        """Bakım 27 (README İ27-1): r, k ile aynı gün ve k'den SONRA yazılmış şüpheli kaydı mı."""
        rk = self.d.kaynaklar.get(r["id"])
        return r["tarih"] == k.tarih and rk is not None and rk.seq > k.seq

    def _gun_ici_mi(self, k, yol):
        """Bakım 27 — S-258-11 = A (README İ27-1, İ27-3) + bakım 28 — S-258-59 = A (README İ28-1): carinin kartından nakit / havale / POS, faturaya bağlı ya da değil. Taksit
        kartı, çek / senet, Kredi Kartına İade eski gün sırasında; donmuş 2.4.9 türetmesi, önceki sürümün kaydı (İ28-6) ve kuralı kalkmış ödeme (İ28-7) de."""
        return (yol in ("nakit", "havale", "pos") and not k.v.get("taksit_karti") and self.donma is None and not k.onceki_surum
                and not k.kural_kalkti)

    def _supheliden_dus(self, k, c, t, kart_tarihi=None, gun_ici=False):
        """K3: carinin alacak satırı kayıt tarihinden sonra geldiyse ÖNCE şüpheli tutardan düşer (A 128; en eski kayıt önce; aşan A 120).
        Taksit tahsilatı yalnız kartın açılış tarihi ≤ kayıt tarihi olan kayıtlardan düşer (kart_tarihi). K6: karşılık > kalan → 644."""
        sat, cozulme, kalan = [], [], t
        for r in self.supheli.get(c, []):
            if kalan <= 0:
                break
            if r["kalan"] <= 0 or r["tarih"] > k.tarih or (kart_tarihi is not None and kart_tarihi > r["tarih"]):
                continue
            if gun_ici and self._sonraki_al(k, r):     # bakım 27 (README İ27-1); bakım 28 (İ28-2): daha eski kaydı kısmen kapatmış ödemenin artanı da
                continue
            kalan -= self._kayittan_dus(k, c, r, min(kalan, r["kalan"]), sat, cozulme)
        return sat, cozulme, kalan

    def _kayittan_dus(self, k, c, r, n, sat, cozulme, hedef=None):
        """Bir şüpheli kaydından n düşer (A 128); hedef verilirse (S14) şüpheli kuyruğunda o kalem önce kapanır. K6: karşılık > kalan → 644."""
        r["kalan"] -= n
        sat.append(Al("128", n, c))
        self.supheli_olay.append((k.tarih, k.seq, c, "tahsil", n, r["id"], hedef))
        if r["karsilik"] > r["kalan"]:           # J-04 / K6
            fazla = r["karsilik"] - r["kalan"]
            r["karsilik"] -= fazla
            cozulme.append(fazla)
        return n

    def _s14_aday_mi(self, k, c, yol, gun_ici=False):
        """S14 A (README Y1) + S25 (c) A (README Z7) + S39 A (README X1): faturaya bağlı çek / senet / nakit / havale / POS / Kredi Kartına İade, carinin
        tahsilat günü açık şüpheli kaydı var (bakım 28, README İ28-1: aynı gün sonra yazılmış kayıt sayılmaz)."""
        return bool(k.v.get("fatura")) and yol in S14_YOLLARI and any(
            r["kalan"] > 0 and r["tarih"] <= k.tarih and not (gun_ici and self._sonraki_al(k, r)) for r in self.supheli.get(c, []))

    def _s14_dus(self, k, c, t, gun_ici=False):
        """S14 A (README Y2–Y4) + S25 (a), (b) A (README Z5, Z6): bağlı faturanın şüpheli kuyruğundaki kısmı kadar ÖNCE A 128 — o kalemi TAŞIYAN kayıttan
        (plan: Dosya.gecis'in yakınsattığı tahsilat anı ölçümü); kalan A 120: bağ faturanın 120'deki kısmını kapatır, faturanın açık kısmını aşan fazlası
        carinin BAĞSIZ alacağıdır (TYK'da kendi gününde açık borçlara, yoksa avans; SUPHELI_NORMAL_ASIM'e girmez — Model._s14_normal)."""
        hedef = "fatura:" + k.v["fatura"]
        self.s14_aday.append((k.tarih, k.seq, c, k.id, hedef, t))
        sat, cozulme, kalan = [], [], t
        for kayit, n in self.s14.get(k.id, []):
            if kayit is None:                        # bakım 13 — S192 = A (README Ü12): tek kuyruk payının M13 kayıt payını aşan kısmı açık kayıtlardan, en eskisi önce
                for r in self.supheli.get(c, []):
                    if n <= 0 or kalan <= 0:
                        break
                    if r["kalan"] > 0 and r["tarih"] <= k.tarih and not (gun_ici and self._sonraki_al(k, r)):
                        x = self._kayittan_dus(k, c, r, min(n, kalan, r["kalan"]), sat, cozulme, hedef)
                        n -= x
                        kalan -= x
                continue
            r = next((r for r in self.supheli.get(c, []) if r["id"] == kayit and r["kalan"] > 0), None)
            if r is None or kalan <= 0:
                continue
            kalan -= self._kayittan_dus(k, c, r, min(n, kalan, r["kalan"]), sat, cozulme, hedef)
        return sat, cozulme, kalan

    def _cozulmeler(self, k, c, cozulme):
        for i, fazla in enumerate(cozulme):
            self.madde(k, k.tarih, 1, [Bo("129", fazla, c), Al(KARSILIK_COZULME, fazla)], tur="karsilik_cozulme", alt=10 + i)

    # -- tanımlar
    def ch(self, c):
        return CH_HESAP[self.d.tanim["cariler"][c]["tur"]]

    def oy(self, k, yol, tutar, giris, tarih=None):
        """G-3 ödeme yolu satırı (nakit / havale); giris True tahsilat (borç), False ödeme (alacak)."""
        t = tarih or k.tarih
        s = tutar if giris else -tutar
        if yol == "nakit":
            self.m(k, t, ("kasa",), s)
            return L("100", s)
        if yol == "havale":
            b = k.v["banka"]
            self.m(k, t, ("banka", b), s)
            return L("102." + b, s)
        raise AssertionError(f"senaryo hatası: bilinmeyen ödeme yolu {yol}")

    def karsi(self, k, tutar, giris, link=None):
        """Stok modülü 'Kasa'ya yansıt' / cari karşılığı: karsi = nakit | havale | cari."""
        v = k.v
        if v.get("karsi", "nakit") == "cari":
            c = v["cari"]
            self.m(k, k.tarih, ("cari", c), tutar if giris else -tutar)
            return L(self.ch(c), tutar if giris else -tutar, c, k=f"stok:{k.id}", tur="stok", link=link)
        return self.oy(k, v.get("karsi", "nakit"), tutar, giris)

    def kos(self):
        ks = [k for k in self.d.kaynaklar.values() if k.durum == "aktif" or (k.durum == "iptal" and k.iptal)]
        ks.sort(key=lambda k: (k.tarih, 0 if self.kaynak_acilis_mi(k) else 1, GUN_SINIFI.get(k.tur, 3), k.seq))
        for k in ks:
            if k.durum == "iptal":
                self._iptal_izi(k)
                continue
            getattr(self, "_" + k.tur)(k)
        self._pos_valorleri()
        self.maddeler.sort(key=sira_anahtari)
        self.stok.sort(key=lambda e: e[:3])
        return self

    def _iptal_izi(self, k):
        """Bakım 23 — S-MMI-1 = A (README İ23-1 … İ23-3, İ23-8): iptal edilen faturanın asıl maddesi kendi gününde, aynı hesaplarla ters maddesi ters gününde (iptal günü; yıl
        sınırında fatura yılının 31.12'si). 191 / 391 ters satırının KDV dönemi = max(ters gününün ayı, asıl satırın dönemi)."""
        if k.tur == "satis_iade_faturasi" and any(r["kalan"] > 0 for r in self.supheli.get(k.v["cari"], [])):
            raise AssertionError(f"senaryo hatası: İ23-1 — şüpheli kaydı açık caride ({k.v['cari']}) iptal edilen iade faturası ({k.id}); 120 / 128 ayrımı kararda yok — kâhin susar")
        self._izde = k
        try:
            getattr(self, "_" + k.tur)(k)
        finally:
            self._izde = None
        asil = self._emit[k.id][0]
        t = k.iptal["ters"]
        if not self._icinde(t):
            raise AssertionError(f"kâhin hatası: İ23-2 — {k.id} ters maddesi ({t}) dosyanın yılının dışında")
        ters = []
        for s in asil.satirlar:
            e = {"donem": max(t[:7], s["e"]["donem"])} if s["h"] in KDV_HESAPLARI else {}
            ters.append(L(s["h"], s["a"] - s["b"], s["c"], **e))
        m = madde_kur(f"{k.id}#iptal", t, 1, k.iptal["seq"], k.id, "fatura_iptal", ters, {"iptal_izi": "ters"})
        self.maddeler.append(m)

    @staticmethod
    def kaynak_acilis_mi(k):
        return k.tur in ACILIS_TURLERI or (k.tur in ("borc_yaz", "alacak_yaz") and k.v.get("acilis"))

    # ============================================================== 3-M açılışlar
    def _acilis_karsi(self):
        return ESKI_ACILIS_KARSI if self.kural == "2.4.9" else G

    def _kasa_acilis(self, k):                       # M-01
        t = k.v["tutar"]
        self.madde(k, k.tarih, 0, [Bo("100", t), Al(self._acilis_karsi(), t)])
        self.m(k, k.tarih, ("kasa",), t, 0)

    def _banka_acilis(self, k):                      # M-04 (eksi = KMH, yön ters)
        b, t = k.v["banka"], k.v["tutar"]
        self.madde(k, k.tarih, 0, [L("102." + b, t), L(self._acilis_karsi(), -t)])
        self.m(k, k.tarih, ("banka", b), t, 0)

    def _kart_acilis(self, k):                       # M-05
        kk, t = k.v["kart"], k.v["tutar"]
        self.madde(k, k.tarih, 0, [Bo(self._acilis_karsi(), t), Al("309." + kk, t)])
        self.m(k, k.tarih, ("kart", kk), t, 0)

    def _kredi_acilis(self, k):                      # M-06
        kr, t = k.v["kredi"], k.v["tutar"]
        self.madde(k, k.tarih, 0, [Bo(self._acilis_karsi(), t), Al("300." + kr, t)])
        self.m(k, k.tarih, ("kredi", kr), t, 0)

    def _stok_acilis(self, k):                       # M-07: Σ ürün (miktar × açılış birim maliyeti), ürün başına G-1
        top = 0
        for x in k.v["kalemler"]:
            deger = yuvarla(Fraction(x["miktar"]) * Fraction(x["birim_maliyet"]))
            top += deger
            self.stok_har(k, k.tarih, x["urun"], x["miktar"], deger, "acilis")
        self.madde(k, k.tarih, 0, [Bo("153", top), Al(self._acilis_karsi(), top)])

    def _evrak_hesap(self, e):
        tur, yon, durum = e["tur"], e["yon"], e["durum"]
        if yon == "alinan":
            kok = "101" if tur == "cek" else "121"
            return {"portfoy": kok + ".01", "tahsilde": kok + ".02"}.get(durum)
        if durum == "verildi":
            return "103" if tur == "cek" else "321"
        return None

    def _evrak_acilis(self, k):                      # M-08 / M-09 (602 / 770'e YAZILMAZ)
        v = k.v
        e = {"tur": v["evrak_turu"], "yon": v["yon"], "durum": v.get("durum", "portfoy" if v["yon"] == "alinan" else "verildi"),
             "tutar": v["tutar"], "cari": v.get("cari"), "banka": v.get("banka"), "ciro_cari": None, "gecmis": []}
        e["acilis"] = True                           # S48 (README W6): açılış evrakı (devirle de taşınır)
        self.evrak[v["evrak"]] = e
        h, t = self._evrak_hesap(e), v["tutar"]
        if v["yon"] == "alinan":
            karsi = ESKI_EVRAK_ALINAN if self.kural == "2.4.9" else G
            self.madde(k, k.tarih, 0, [Bo(h, t, evrak=v["evrak"]), Al(karsi, t)])
        else:
            karsi = ESKI_EVRAK_VERILEN if self.kural == "2.4.9" else G
            self.madde(k, k.tarih, 0, [Bo(karsi, t), Al(h, t, evrak=v["evrak"])])

    def _carisiz_evrak(self, k):                     # S49 A (README W8): formdan carisiz evrak (açılış DEĞİL) — alınan 649.90, verilen 770.90
        v = k.v
        yon = v["yon"]
        e = {"tur": v["evrak_turu"], "yon": yon, "durum": "portfoy" if yon == "alinan" else "verildi", "tutar": v["tutar"], "cari": None,
             "banka": v.get("banka"), "ciro_cari": None, "gecmis": []}
        self.evrak[v["evrak"]] = e
        h, t = self._evrak_hesap(e), v["tutar"]
        if yon == "alinan":                          # 2.4.9: 101 / 602 (C seçeneği "bugünkü gibi 602 / 770")
            self.madde(k, k.tarih, 1, [Bo(h, t, evrak=v["evrak"]), Al(ESKI_EVRAK_ALINAN if self.kural == "2.4.9" else CARISIZ_EVRAK_ALINAN, t)])
        else:                                        # 2.4.9: 770 / 103
            self.madde(k, k.tarih, 1, [Bo(ESKI_EVRAK_VERILEN if self.kural == "2.4.9" else CARISIZ_EVRAK_VERILEN, t), Al(h, t, evrak=v["evrak"])])

    def _cari_acilis(self, k):                       # M-02 / M-03 (is_opening)
        v = dict(k.v, acilis=True)
        if v.get("yon", "borc") == "borc":
            return self._borc_alacak(k, v, borc=True)
        return self._borc_alacak(k, v, borc=False)

    # ============================================================== 3-C cari düzeltme (+ KG-16)
    def _borc_yaz(self, k):
        return self._borc_alacak(k, k.v, borc=True)

    def _alacak_yaz(self, k):
        return self._borc_alacak(k, k.v, borc=False)

    @staticmethod
    def kg16_adayi(k):
        """KG-16 "Açılış Olabilir" adayı (README W1, W10): (a) göç verisindeki (eski kayıt — yedekten) açılış işaretsiz Borç / Alacak Yaz, açıklaması B6 ile
        "Açılış…" (KG-16 A "göçte", S47 "listedeki eski kayıt"); (b) S51: Silinenler'den, carinin başka açılışı varken geri alınan cari açılışı."""
        if k.tur == "cari_acilis":
            return k.s51
        return k.tur in ("borc_yaz", "alacak_yaz") and not k.v.get("acilis") and k.eski and kg16_aciklamasi(k.v.get("aciklama"))

    def _borc_alacak(self, k, v, borc):
        c, t = v["cari"], v["tutar"]
        aciklama = v.get("aciklama", "Açılış bakiyesi" if v.get("acilis") else "")
        if self.kural == "2.4.9":
            acilis = acilis_aciklamasi(aciklama)      # 2.4.9: açılış AÇIKLAMADAN tanınır (çekirdek §1)
            karsi = ESKI_ACILIS_KARSI if acilis else (BORC_YAZ if borc else ALACAK_YAZ)
        else:
            acilis = bool(v.get("acilis"))
            if self.k.KG16 == "A" and self.kg16_adayi(k):
                # KG-16 A + S47 A (README W2): aday onay / red gelene kadar 519'da (bekliyor); onay → 519; red → C-01 / C-02
                self.acilis_olabilir.append(k.id)
                self.kg16[k.id] = {"cari": c, "yon": "borc" if borc else "alacak", "tutar": t, "tarih": k.tarih, "seq": k.seq, "onay": v.get("onay")}
                acilis = v.get("onay") is not False
            karsi = G if acilis else (BORC_YAZ if borc else (ALACAK_YAZ_INDIRIM if v.get("neden") == "indirim" else ALACAK_YAZ))   # bakım 23 — S-MMI-2 = A
        tur = "acilis" if acilis else ("borc_yaz" if borc else "alacak_yaz")
        kk = f"{'acilis' if acilis else ('borc' if borc else 'alacak')}:{k.id}"
        s = t if borc else -t
        sup, cozulme, kalan = ([], [], t) if (borc or acilis) else self._supheliden_dus(k, c, t)   # K3: Alacak Yaz önce şüpheliden
        ch_tutar = s if (borc or acilis) else -kalan
        link = None
        if v.get("taksit_karti"):                    # bakım 29 — S-258-7 = A (README İ29-1): taksit indirimi — fiş aynı, yalnız kartın taksitlerine bağlı
            if sup:
                raise AssertionError("senaryo hatası: İ29-1 — şüpheli kaydı açık caride taksit indirimi; kararda yok, kâhin susar")
            link = f"kart_indirim:{v['taksit_karti']}:{v['indirim_bicimi']}"
        self.madde(k, k.tarih, 0 if acilis else 1, ([L(self.ch(c), ch_tutar, c, k=kk, tur=tur, vade=v.get("vade"), link=link)] if ch_tutar else [])
                   + sup + [L(karsi, -s)], tur="cari_acilis" if acilis else k.tur)
        self.m(k, k.tarih, ("cari", c), s, 0 if acilis else 1)
        self._cozulmeler(k, c, cozulme)

    # ============================================================== 3-F fatura
    def _iade_kalemleri(self, k):
        """K-D 3 (README KD3-10; karşılaştırma §3 madde 5): kalemsiz iade faturasına isteğe bağlı `miktar` (+ `urun`): verilirse iade o miktarı asıl faturanın ürününden stoğa
        döndürür (asıl fatura tek kalemliyse ürünü oradan; değilse ya da asıl fatura bu dosyada yoksa `urun` gerekir — yoksa senaryo hatası); verilmezse bugünkü gibi stok yok."""
        v = k.v
        if v.get("kalemler") or not v.get("miktar"):
            return v.get("kalemler", [])
        u = v.get("urun")
        if u is None:
            a = self.d.kaynaklar.get(v.get("asil_fatura") or "")
            ak = [x for x in (a.v.get("kalemler", []) if a is not None else []) if x.get("urun")]
            if len(ak) != 1:
                raise AssertionError(f"senaryo hatası: kalemsiz iade ({k.id}) miktarı verildi ama ürün belirsiz (asıl faturanın tek kalemli ürünü yok) — `urun` verin (README KD3-10)")
            u = ak[0]["urun"]
        return [{"urun": u, "miktar": v["miktar"]}]

    def _fatura_stok(self, k, isaret, tur, kalemler=None):
        kalemler = k.v.get("kalemler", []) if kalemler is None else kalemler
        for x in kalemler:
            if x.get("urun"):
                deger = None
                if tur in ("alis", "alis_iade"):
                    deger = x.get("M", k.v["M"] if len(kalemler) == 1 else None)
                    if deger is None:
                        raise AssertionError("senaryo hatası: çok kalemli stok alışında kalem M'si gerekir")
                    deger = deger if tur == "alis" else -deger
                self.stok_har(k, k.tarih, x["urun"], isaret * Fraction(x["miktar"]), deger, tur)

    def _satis_faturasi(self, k):                    # F-01, F-02, F-03, F-04 (stoklu satışta maliyet maddesi YOK)
        v = k.v
        c, M, K, T = v["cari"], v["M"], v.get("K", 0), v.get("T", 0)
        gelir = IHRACAT_GELIR if v.get("ihracat") else "600"
        ch = M + K - T
        self.madde(k, k.tarih, 1, [Bo(self.ch(c), ch, c, k="fatura:" + k.id, tur="fatura", vade=v.get("vade") or k.tarih),
                                   Al(gelir, M), Al("391", K - T)])
        self.m(k, k.tarih, ("cari", c), ch)
        self._fatura_stok(k, -1, "satis")

    def _alis_faturasi(self, k):                     # F-05, F-06 (S-01)
        v = k.v
        c, M, K, T, S = v["cari"], v["M"], v.get("K", 0), v.get("T", 0), v.get("S", 0)
        if v.get("fatura_turu", "stok") == "stok":
            h = "153"
            self._fatura_stok(k, +1, "alis")
        else:
            h = gider_hesabi(v)
        ch = M + K - T - S
        self.madde(k, k.tarih, 1, [Bo(h, M), Bo("191", K, indirim_ayi=v.get("indirim_ayi")),
                                   Al(self.ch(c), ch, c, k="fatura:" + k.id, tur="fatura", vade=v.get("vade") or k.tarih),
                                   Al("360", T + S)])
        self.m(k, k.tarih, ("cari", c), -ch)

    def _satis_iade_faturasi(self, k):               # F-07 / F-09 (KG-8 A: 191)
        v = k.v
        c, M, K = v["cari"], v["M"], v.get("K", 0)
        para = v.get("para_iadesi")                  # karar (4): parası geri verilen iade (iade + T-09) kartı DEĞİŞTİRMEZ
        if para:
            link = "iade_para:" + k.id               # iade kendi para iadesi satırına bağlı (cari içinde birbirini kapatır)
        else:
            link = "fatura:" + v["asil_fatura"] if v.get("asil_fatura") else None
        sup, cozulme, kalan = self._supheliden_dus(k, c, M + K)   # K3: satıştan iade önce şüpheliden
        self.madde(k, k.tarih, 1, [Bo("610", M), Bo("391" if self._eski_yon(k.tarih, k.tarih[:7]) else "191", K)] + sup
                   + ([Al(self.ch(c), kalan, c, k="iade:" + k.id, tur="iade", link=link)] if kalan else []))
        self.m(k, k.tarih, ("cari", c), -(M + K))
        self._cozulmeler(k, c, cozulme)
        self._fatura_stok(k, +1, "satis_iade", self._iade_kalemleri(k))   # K-D 3: kalemsiz iadenin miktarı (KD3-10)
        if para:                                     # T-09 müşteriye para iadesi
            self.madde(k, k.tarih, 1, [Bo(self.ch(c), M + K, c, k="iade_para:" + k.id, tur="odeme"),
                                       self.oy(k, para, M + K, False)], tur="iade_para", alt=1)
            self.m(k, k.tarih, ("cari", c), M + K)

    def _alis_iade_faturasi(self, k):                # F-08
        v = k.v
        c, M, K = v["cari"], v["M"], v.get("K", 0)
        link = "fatura:" + v["asil_fatura"] if v.get("asil_fatura") else None
        h = "153" if v.get("fatura_turu", "stok") == "stok" else gider_hesabi(v)
        self.madde(k, k.tarih, 1, [Bo(self.ch(c), M + K, c, k="iade:" + k.id, tur="iade", link=link), Al(h, M),
                                   Al("191" if self._eski_yon(k.tarih, k.tarih[:7]) else "391", K)])
        self.m(k, k.tarih, ("cari", c), M + K)
        if h == "153":
            self._fatura_stok(k, -1, "alis_iade", self._iade_kalemleri(k))   # K-D 3: kalemsiz iadenin miktarı (KD3-10)

    def _esmm(self, k):                              # F-10
        v = k.v
        c, br, K, T, S = v["cari"], v["brut"], v.get("K", 0), v.get("T", 0), v.get("S", 0)
        ch = br - S + K - T
        self.madde(k, k.tarih, 1, [Bo(self.ch(c), ch, c, k="fatura:" + k.id, tur="fatura", vade=v.get("vade") or k.tarih),
                                   Bo("193", S), Al("600", br), Al("391", K - T)])
        self.m(k, k.tarih, ("cari", c), ch)

    def _gelen_smm(self, k):                         # F-11
        v = k.v
        c, br, K, T, S = v["cari"], v["brut"], v.get("K", 0), v.get("T", 0), v.get("S", 0)
        ch = br + K - S - T
        self.madde(k, k.tarih, 1, [Bo("770", br), Bo("191", K, indirim_ayi=v.get("indirim_ayi")),
                                   Al(self.ch(c), ch, c, k="fatura:" + k.id, tur="fatura", vade=v.get("vade") or k.tarih),
                                   Al("360", S + T)])
        self.m(k, k.tarih, ("cari", c), -ch)

    def _mahsup(self, k):                            # F-16: madde yok; açık kalem eşleşmesi
        v = k.v
        self.mahsup.append((k.tarih, k.seq, "fatura:" + v["fatura1"], "fatura:" + v["fatura2"], v["tutar"], k.id))   # kimlik: S19 yazılış kilidi

    def _taslak(self, k):                            # F-13
        pass

    # ============================================================== 3-T tahsilat / ödeme
    def _fatura_odemesi_gecersiz(self, v):
        if v.get("fatura") and v.get("fatura_odemesi"):
            f = self.d.kaynaklar.get(v["fatura"])
            return f is None or f.durum != "aktif"       # F-15: iptal edilen faturanın ödemeleri yok sayılır
        return False

    def _link(self, v):
        if v.get("fatura"):
            return "fatura:" + v["fatura"]
        if v.get("taksit_karti"):                   # M1e: kart tahsilatı kartın (vadesi ilk gelen) taksitini kapatır
            return "kart:" + v["taksit_karti"]
        return None

    def _tahsilat(self, k):                          # T-01…T-04, T-10, T-11, T-12, T-13, H-04
        v = k.v
        if self._fatura_odemesi_gecersiz(v):
            return
        if v.get("kaynak"):
            return self._pos_kaynakli(k)
        c, yol, t = v["cari"], v["yol"], v["tutar"]
        link = self._link(v)
        if yol in ("nakit", "havale"):
            oy = self.oy(k, yol, t, True)
        elif yol == "pos":                           # T-03 brüt; komisyon ve valör §3-D (KG-6)
            p, kom = v["pos"], v.get("komisyon", 0)
            # S21 A (README Y20): nominal valör hafta sonu / tam gün resmî tatilse sonraki iş günü; donmuş 2.4.9 türetmesinde yalnız hafta sonu (Y22)
            valor = self._pos_valor(k)
            self.pos[k.id] = {"pos": p, "brut": t, "kom": kom, "valor": valor, "iade": 0, "kom_iade": 0, "cari": c, "satis": k.tarih}
            oy = Bo("108." + p, t)
            self.m(k, k.tarih, ("pos", p), t)
        elif yol in ("cek", "senet"):                # T-04 / Ç-01
            e = v["evrak"]
            self.evrak[e] = {"tur": yol, "yon": "alinan", "durum": "portfoy", "tutar": t, "cari": c, "banka": None,
                             "ciro_cari": None, "gecmis": [], "kaynak": k.id, "kart_tahsilati": bool(v.get("taksit_karti"))}
            oy = Bo(("101" if yol == "cek" else "121") + ".01", t, evrak=e)
        elif yol == "kart":                          # T-11 Kredi Kartına İade
            kk = v["kart"]
            oy = Bo("309." + kk, t)
            self.m(k, k.tarih, ("kart", kk), -t)
        else:
            raise AssertionError(f"senaryo hatası: yol {yol}")
        # T-13 / J-03 / K3: şüpheli kaydı açık müşteride serbest tahsilat önce şüpheliden; "Normal Cari Hesaba İşle", satış faturasının
        # peşini ve Kapatılacak Fatura bağlı tahsilat 120'de kalır; taksit tahsilatı kart tarihi kapısıyla (Mevcut Borç kartı kapısız)
        uygun = not v.get("normal_cari") and not v.get("fatura")
        kart_t = None
        if v.get("taksit_karti"):
            kt = self.kart.get(v["taksit_karti"])
            if kt is not None and kt.get("ilk_kaynak", kt["kaynak"]) != "mevcut_borc":
                kart_t = kt["tarih"]
        gun_ici = self._gun_ici_mi(k, yol)
        sup, cozulme, kalan = self._supheliden_dus(k, c, t, kart_t, gun_ici) if uygun else ([], [], t)
        if gun_ici and any(self._sonraki_al(k, r) for r in self.supheli.get(c, [])):
            self.gun_ici_odeme.add(k.id)
            self.gun_ici[(c, k.tarih)] = min(k.seq, self.gun_ici.get((c, k.tarih), k.seq))
        if not uygun and self.donma is not None and k.tarih <= self.donma and self._s14_aday_mi(k, c, yol, gun_ici):
            raise AssertionError(f"senaryo hatası: A7 s93 — 2.4.9 kuralıyla donan dönemde şüpheli caride faturaya bağlı tahsilat ({k.id}); kâhinin 2.4.9 S14 türetmesi "
                                 "eski sürümün gerçek koduyla doğrulanmadı — kâhin susar (README bakım 13 Ü17)")
        if not uygun and self._s14_aday_mi(k, c, yol, gun_ici):    # S14 A: bağlı çek / senet bağlı faturanın durduğu hesaptan (README Y1–Y4)
            sup, cozulme, kalan = self._s14_dus(k, c, t, gun_ici)
        self.madde(k, k.tarih, 1, [oy] + sup + ([Al(self.ch(c), kalan, c, k="tahsilat:" + k.id, tur="tahsilat", link=link)] if kalan else []))
        self.m(k, k.tarih, ("cari", c), -t)
        self._cozulmeler(k, c, cozulme)
        if yol == "pos" and self.k.KG6 == "A" and v.get("komisyon"):   # KG-6 A: komisyon satış (çekim) günü gider
            self.madde(k, k.tarih, 1, [Bo(POS_KOMISYON, v["komisyon"]), Al("108." + v["pos"], v["komisyon"])], tur="pos_komisyon", alt=2)
            self.m(k, k.tarih, ("pos", v["pos"]), -v["komisyon"])
        if v.get("taksit_karti"):
            self.m(k, k.tarih, ("taksit_odenen", v["taksit_karti"]), t)

    def _pos_valor(self, k):
        """S21 A (README Y20) — POS valörü; bakım 18: tahsilat ve kaynaklı POS (İ18-5) AYNI işlevle (mutant B44 ikisini birlikte bozar)."""
        return pos_etkin_valor(k.v.get("valor") or k.tarih, tatil=self.kural != "2.4.9")

    def _pos_kaynakli(self, k):
        """Bakım 18 (README İ18-5; dil eki §4 (e) — girdi 1.7 / 2.3 S-KTAX-1 = A): carisiz POS tahsilatı `tahsilat {yol: "pos", pos, tutar, komisyon?, valor?, kaynak}` —
        kaynak "kayit" (kayıt tahsilatı: alacak tarafı `_kayit_tahsilati` ile aynı hesap) ya da "stok" (stok satışı: belgesiz gelir + iç yüzde 391 + stok çıkışı, `urun` / `miktar`).
        108 / valör / komisyon (KG-6) satış faturasının POS tahsilatıyla AYNI; devirde bekleyen kısım `devir_pos` (İ16-7) — tür fark etmez."""
        v = k.v
        if v.get("yol") != "pos" or v.get("cari") or v["kaynak"] not in ("kayit", "stok"):
            raise AssertionError(f"senaryo hatası: İ18-5 — kaynaklı tahsilat ({k.id}) yalnız carisiz POS ('kayit' / 'stok')")
        p, t, kom = v["pos"], v["tutar"], v.get("komisyon", 0)
        valor = self._pos_valor(k)
        self.pos[k.id] = {"pos": p, "brut": t, "kom": kom, "valor": valor, "iade": 0, "kom_iade": 0, "cari": None, "satis": k.tarih}
        if v["kaynak"] == "kayit":
            al = [self._kayit_alacagi(k, t)]
        else:
            kdv = self._kdv_ic(k)
            al = [Al(BELGESIZ_GELIR, t - kdv), Al("391", kdv)]
            self.stok_har(k, k.tarih, v["urun"], -Fraction(v["miktar"]), None, "satis")
        self.madde(k, k.tarih, 1, [Bo("108." + p, t)] + al)
        self.m(k, k.tarih, ("pos", p), t)
        if self.k.KG6 == "A" and kom:
            self.madde(k, k.tarih, 1, [Bo(POS_KOMISYON, kom), Al("108." + p, kom)], tur="pos_komisyon", alt=2)
            self.m(k, k.tarih, ("pos", p), -kom)

    def _odeme(self, k):                             # T-05…T-09, H-05
        v = k.v
        if self._fatura_odemesi_gecersiz(v):
            return
        c, yol, t = v["cari"], v["yol"], v.get("tutar")
        link = self._link(v)
        if yol in ("nakit", "havale"):
            oy = self.oy(k, yol, t, False)
        elif yol == "kart":                          # T-06
            kk = v["kart"]
            oy = Al("309." + kk, t)
            self.m(k, k.tarih, ("kart", kk), t)
        elif yol in ("cek", "senet"):                # T-07 / Ç-09
            e = v["evrak"]
            self.evrak[e] = {"tur": yol, "yon": "verilen", "durum": "verildi", "tutar": t, "cari": c, "banka": v.get("banka"),
                             "ciro_cari": None, "gecmis": []}
            oy = Al("103" if yol == "cek" else "321", t, evrak=e)
        elif yol == "ciro":                          # T-08 / Ç-06
            e = self.evrak[v["evrak"]]
            h = self._evrak_hesap(e)
            if e["durum"] != "portfoy":
                raise AssertionError("ciro yalnız portföydeki evrak")
            t = e["tutar"]
            oy = Al(h, t, evrak=v["evrak"])
            e["gecmis"].append((k.id, e["durum"]))
            e["durum"], e["ciro_cari"], e["ciro_kaynak"] = "ciro", c, k.id
        else:
            raise AssertionError(f"senaryo hatası: yol {yol}")
        self.madde(k, k.tarih, 1, [Bo(self.ch(c), t, c, k="odeme:" + k.id, tur="odeme", link=link), oy])
        self.m(k, k.tarih, ("cari", c), t)
        if v.get("taksit_karti"):
            self.m(k, k.tarih, ("taksit_odenen", v["taksit_karti"]), -t)
        if v.get("gider_odemesi"):
            # bakım 15 (README İ15-1 (a)–(b); M1, G2–G4, G6): karşılık maddesi B gider hesabı / A carinin kontrol hesabı, K = max(0, P − A) (A yazılışta SABİT), ödemenin tarihiyle, KDV yok;
            # kuyrukta karşılık satırı ve ödemenin K kadarı birlikte çıkar (Dosya._kuyruk_olaylari)
            K = max(0, t - v.get("gider_A", 0))
            if K > 0:
                gh = GIDER_ODEMESI_HESAP.get(v.get("gider_adi"), SINIFLANDIRILMAMIS_GIDER)
                self.madde(k, k.tarih, 1, [Bo(gh, K), Al(self.ch(c), K, c, k="gk:" + k.id, tur="gider_karsiligi", gk_of=k.id)], tur="gider_karsiligi", alt=5)
                self.m(k, k.tarih, ("cari", c), -K)

    def _carisiz_gelir_hesabi(self, kayit):
        d = self.k.KG3
        if d == "KITAP":                             # geçersiz: kitabın §9 A'sı
            return CARISIZ_GELIR
        if d == "B":                                 # geçersiz: kitabın B'si
            return CARISIZ_PASIF
        return CARISIZ_PASIF if kayit else CARISIZ_GELIR   # A (onaylanan): kayıt tahsilatı 336.90, Kasa girişi 649.90

    def _eski_yon(self, tarih, kdv_ayi=None):
        """Bakım 13 — A2 (KULLANICI KURALIYLA ÖNERİ UYGULANDI, BAŞ MİMAR KARARI 19.11; README Ü4–Ü6): KG-3 (kayıt tahsilatı), KG-8 (satıştan iade KDV'si), F-08 (alıştan
        iade KDV'si) ESKİ yönde mi? 2.4.9 türetmesi ve güncellemeden önceki dönem (göçteki 2.4.9 kilidinden önce) hep eski; güncellemeden sonra kaydın tarihi ≤ kural geçiş
        günü (göçteki kilit) ya da (iade KDV'sinde) ayının güncellemeden önce yazılmış, ters kaydedilmemiş KDV mahsubu varsa eski; öbür her durumda yeni."""
        if self.kural == "2.4.9":
            return True
        d = self.d
        if d.guncelleme_bekliyor:
            return True
        if d.gecis_gunu is not None and tarih <= d.gecis_gunu:
            return True
        return kdv_ayi is not None and kdv_ayi in d.eski_mahsup_aylari()

    def _kayit_alacagi(self, k, t):
        """T-14 (KG-3) alacak satırı; bakım 18: kayıt tahsilatı ve kaynaklı POS (İ18-5) AYNI işlevle (mutant B118b ikisini birlikte bozar)."""
        return Al(ESKI_KAYIT_TAHSILATI if self._eski_yon(k.tarih) else self._carisiz_gelir_hesabi(True), t)

    def _kayit_tahsilati(self, k):                   # T-14 (KG-3)
        t = k.v["tutar"]
        self.madde(k, k.tarih, 1, [Bo("100", t), self._kayit_alacagi(k, t)])
        self.m(k, k.tarih, ("kasa",), t)

    # ============================================================== 3-K kasa ve banka
    def _kasa_giris(self, k):                        # K-01 (KG-3)
        t = k.v["tutar"]
        self.madde(k, k.tarih, 1, [Bo("100", t), Al(self._carisiz_gelir_hesabi(False), t)])
        self.m(k, k.tarih, ("kasa",), t)

    def _kasa_cikis(self, k):                        # K-02
        t = k.v["tutar"]
        self.madde(k, k.tarih, 1, [Bo(KASA_GIDER, t), Al("100", t)])
        self.m(k, k.tarih, ("kasa",), -t)

    def _bankadan_kasaya(self, k):                   # K-03
        b, t = k.v["banka"], k.v["tutar"]
        self.madde(k, k.tarih, 1, [Bo("100", t), Al("102." + b, t)])
        self.m(k, k.tarih, ("kasa",), t)
        self.m(k, k.tarih, ("banka", b), -t)

    def _kasadan_bankaya(self, k):                   # K-04
        b, t = k.v["banka"], k.v["tutar"]
        self.madde(k, k.tarih, 1, [Bo("102." + b, t), Al("100", t)])
        self.m(k, k.tarih, ("kasa",), -t)
        self.m(k, k.tarih, ("banka", b), t)

    def _banka_transfer(self, k):                    # K-05, K-06, K-07
        v = k.v
        g, a, t = v["gonderen"], v["alici"], v["tutar"]
        # S175 = C (KULLANICI KARARI 14.11; README bakım 12 Ş1): valörlü kendi-hesap transferi de İŞLEM gününde doğrudan alıcı hesaba — 108.90 yok (KG-19 C;
        # kitabın K-07 / KG-19 A'sından sapma BİLİNEN SINIR); `valor` bilgi, defter ve banka modülü tarihini değiştirmez
        self.madde(k, k.tarih, 1, [Bo("102." + a, t), Al("102." + g, t)])
        self.m(k, k.tarih, ("banka", g), -t)
        self.m(k, k.tarih, ("banka", a), t)
        ucret = v.get("ucret", 0) + v.get("bsmv", 0)
        if ucret:
            self.madde(k, k.tarih, 1, [Bo(BANKA_MASRAF, ucret), Al("102." + g, ucret)], tur="transfer_ucreti", alt=2)
            self.m(k, k.tarih, ("banka", g), -ucret)

    def _banka_masraf(self, k):                      # K-08
        b, t = k.v["banka"], k.v["tutar"] + k.v.get("bsmv", 0)
        self.madde(k, k.tarih, 1, [Bo(BANKA_MASRAF, t), Al("102." + b, t)])
        self.m(k, k.tarih, ("banka", b), -t)

    def _banka_masraf_faturali(self, k):             # K-09
        b, M, K = k.v["banka"], k.v["M"], k.v.get("K", 0)
        self.madde(k, k.tarih, 1, [Bo(BANKA_MASRAF, M), Bo("191", K, indirim_ayi=k.v.get("indirim_ayi")), Al("102." + b, M + K)])
        self.m(k, k.tarih, ("banka", b), -(M + K))

    def _faiz_geliri(self, k):                       # K-10
        b, br, st = k.v["banka"], k.v["brut"], k.v.get("stopaj", 0)
        self.madde(k, k.tarih, 1, [Bo("102." + b, br - st), Bo("193", st), Al("642", br)])
        self.m(k, k.tarih, ("banka", b), br - st)

    def _faiz_gideri(self, k):                       # K-11
        b, t = k.v["banka"], k.v["tutar"] + k.v.get("bsmv", 0)
        self.madde(k, k.tarih, 1, [Bo("780", t), Al("102." + b, t)])
        self.m(k, k.tarih, ("banka", b), -t)

    def _banka_diger_gelir(self, k):                 # K-12
        b, t = k.v["banka"], k.v["tutar"]
        self.madde(k, k.tarih, 1, [Bo("102." + b, t), Al(BANKA_DIGER_GELIR, t)])
        self.m(k, k.tarih, ("banka", b), t)

    def _banka_diger_gider(self, k):                 # K-12
        b, t = k.v["banka"], k.v["tutar"]
        self.madde(k, k.tarih, 1, [Bo(BANKA_DIGER_GIDER, t), Al("102." + b, t)])
        self.m(k, k.tarih, ("banka", b), -t)

    def _planli_islem(self, k):                      # K-13
        pass

    def _s179_sinif(self, k, tur, kart=None):
        """S179 A (KULLANICI KARARI 14.11; README bakım 12 Ş3–Ş6, Ş9): hesabı atanmamış hareketin sınırı = o yolun (banka hesapları / kart hesapları) etkin açılışlarının
        EN GEÇ tarihi; hareket sınırdan önceyse "once". Kâhin SUSAR (senaryo hatası): sınırla aynı gün (Ş5), silinmiş / iptal açılış hareketten sonra tarihli (Ş6), kilit
        sırasında yazılmış hareketin sınıfını kilitten SONRA yazılan açılış değiştiriyor (S183 — Ş9; 2.5.0 kilidinde donmuş kopya yok, 2.4.9 kilidinde fark alt defter + 519
        karışık). kart verilirse (K-15) S179'un sınırı ile kitap K-15'in "olayın kendi kartının açılışı" okuması ayrışınca da SUSAR (Ş4). Dönüş True ("once") / False."""
        hepsi = [x for x in self.d.kaynaklar.values() if x.tur == tur]
        ac = [x for x in hepsi if x.durum == "aktif"]   # bakım 13 — S190 = A (README Ü11): silinmiş / iptal açılış sayılmaz (bakım 12 Ş6 susması kalktı)

        def sinif(liste):
            sinir = max((x.tarih for x in liste), default=None)
            return sinir is not None and k.tarih < sinir    # bakım 13 — S189 = A (README Ü10): açılışla aynı gün sınırın İÇİ (bakım 12 Ş5 susması kalktı)

        once = sinif(ac)
        kilitsiz = [x for x in ac if not (x.kilit is not None and k.tarih <= x.kilit)]
        if len(kilitsiz) != len(ac) and sinif(kilitsiz) != once:
            raise AssertionError(f"senaryo hatası: S183 — kilitli dönemdeki hareketin ({k.tarih}) sınıfını kilitten sonra yazılan {tur} değiştiriyor; kâhinde 2.5.0 kilidinin donmuş "
                                 "kopyası yok / 2.4.9 kilidinde fark alt defter + 519 karışık — kâhin susar (README bakım 12 Ş9)")
        if kart is not None:
            kendi = [x for x in ac if x.v.get("kart") == kart]
            if sinif(kendi) != once:
                raise AssertionError(f"senaryo hatası: S179 — K-15 hareketi ({k.tarih}, {kart}) bütün kartların en geç açılışına göre {'önce' if once else 'sonra'}, kendi kartının "
                                     "açılışına göre değil; kâhin susar (README bakım 12 Ş4, KULLANICIYA SORULMALI 1)")
        return once

    def _hesapsiz_hareket(self, k):                  # K-14: banka tarafı yerine G
        c, t = k.v["cari"], k.v["tutar"]
        if not self._s179_sinif(k, "banka_acilis"):    # S179 A (README bakım 12 Ş3): en geç banka açılışından önce değil → Hesabı Atanmamış (kitapta hesap yok)
            raise AssertionError(f"senaryo hatası: S179 — hesapsız hareket ({k.tarih}) banka hesaplarının en geç açılışından önce değil → 'Hesabı Atanmamış' kovası; kitapta "
                                 "hesabı yok — kâhin susar (README bakım 12 Ş3)")
        s = -t if k.v.get("yon", "tahsilat") == "tahsilat" else t
        sup, cozulme, kalan = self._supheliden_dus(k, c, t) if s < 0 else ([], [], t)
        ch_tutar = -kalan if s < 0 else s
        self.madde(k, k.tarih, 1, ([L(self.ch(c), ch_tutar, c, k="hesapsiz:" + k.id, tur="tahsilat" if s < 0 else "odeme")] if ch_tutar else [])
                   + sup + [L(G, -s)])
        self.m(k, k.tarih, ("cari", c), s)
        self._cozulmeler(k, c, cozulme)

    def _hesapsiz_pos(self, k):                      # K-D 2 — S184 = A, S215 (README KD2-6): hesabı atanmamış POS tahsilatı
        """POS yolunun etkin Devir Kapanışı günlerinin EN GEÇİNDEN önceyse (S179 "Devir Kapanışı gününden önceyse 519") banka tarafı yerine G (K-14); değilse ya da
        Devir Kapanışı yoksa 108.00 Hesabı Atanmamış (S184 "yapılmazsa 108.00'da kalır"). Sınır / kilit susmaları `_s179_sinif` ile aynı (S189, S183)."""
        c, t = k.v["cari"], k.v["tutar"]
        once = self._s179_sinif(k, "devir_kapanisi")
        sup, cozulme, kalan = self._supheliden_dus(k, c, t)
        self.madde(k, k.tarih, 1, [Bo(G if once else POS_ATANMAMIS, t)] + sup
                   + ([Al(self.ch(c), kalan, c, k="hesapsiz:" + k.id, tur="tahsilat")] if kalan else []))
        if not once:
            self.m(k, k.tarih, ("pos_atanmamis",), t)
        self.m(k, k.tarih, ("cari", c), -t)
        self._cozulmeler(k, c, cozulme)

    def _devir_kapanisi(self, k):                    # K-D 2 (README KD2-6): banka modülünün "Devir Kapanışı" — madde yok; S179 / S184 sınırı
        if k.v.get("yol") != "pos":
            raise AssertionError(f"senaryo hatası: Devir Kapanışı yalnız POS yolu için kuruldu ({k.v.get('yol')}); banka / kart yolu DENENMEYEN (README KD2-6)")
        # K-D 3 (README KD3-17 (iii)): isteğe bağlı POS HESABI düzeyi — hesapsız POS satırının hesabı yok; sınır S179 düzeniyle POS yolunun BÜTÜN hesaplarının Devir Kapanışı
        # günlerinin EN GEÇİ (`_s179_sinif`, hesap ayırt edilmez)
        if k.v.get("pos") is not None and k.v["pos"] not in self.d.tanim["poslar"]:
            raise AssertionError(f"senaryo hatası: Devir Kapanışı POS hesabı {k.v['pos']} tanımda yok (README KD3-17)")

    def _kart_borcuna_aktar(self, k):                # K-15
        c, kk, t = k.v["cari"], k.v["kart"], k.v["tutar"]
        once = self._s179_sinif(k, "kart_acilis", kart=kk)    # S179 A (README bakım 12 Ş4): kart hesaplarının en geç açılışından önce → G (kitap K-15)
        if "acilistan_once" in k.v and bool(k.v["acilistan_once"]) != once:
            raise AssertionError(f"senaryo hatası: kart_borcuna_aktar.acilistan_once ({k.v['acilistan_once']}) açılışlardan türetilenle ({once}) çelişiyor — alan artık "
                                 "kart açılışlarından türetilir (README bakım 12 Ş4)")
        if once:
            self.madde(k, k.tarih, 1, [Bo(self.ch(c), t, c, k="odeme:" + k.id, tur="odeme"), Al(G, t)])
        else:
            self.madde(k, k.tarih, 1, [Bo(self.ch(c), t, c, k="odeme:" + k.id, tur="odeme"), Al("309." + kk, t)])
            self.m(k, k.tarih, ("kart", kk), t)
        self.m(k, k.tarih, ("cari", c), t)

    # ============================================================== 3-D POS, kart, kredi
    def _pos_aktar(self, k):                         # D-01 "Şimdi Aktar"
        it = self.pos.get(k.v["tahsilat"])
        if it and k.tarih < it["valor"]:
            it["valor"] = k.tarih

    def _pos_valorleri(self):                        # D-01 (KG-6)
        for kid, it in self.pos.items():
            if it.get("gecersiz"):
                continue
            p = it["pos"]
            b = self.d.tanim["poslar"][p]["banka"]
            kom_kalan = it["kom"] - it["kom_iade"]
            seq = self.d.kaynaklar[kid].seq if kid in self.d.kaynaklar else it.get("seq", 0)
            kk = Kaynak(kid, "pos_valor", it["valor"], seq, {})
            if self.k.KG6 == "A":
                net = it["brut"] - it["iade"] - kom_kalan
                self.madde(kk, it["valor"], 1, [Bo("102." + b, net), Al("108." + p, net)], tur="pos_valor", alt=5)
                self.m(kk, it["valor"], ("pos", p), -net)
                self.m(kk, it["valor"], ("banka", b), net)
            else:
                net = it["brut"] - it["iade"] - kom_kalan
                self.madde(kk, it["valor"], 1, [Bo("102." + b, net), Bo(POS_KOMISYON, kom_kalan), Al("108." + p, it["brut"] - it["iade"])],
                           tur="pos_valor", alt=5)
                self.m(kk, it["valor"], ("pos", p), -(it["brut"] - it["iade"]))
                self.m(kk, it["valor"], ("banka", b), net)

    def _pos_komisyon_faturasi(self, k):             # D-02
        v = k.v
        if v.get("karsi", "komisyon") == "cari":
            c = v["cari"]
            self.madde(k, k.tarih, 1, [Bo("191", v["K"], indirim_ayi=v.get("indirim_ayi")),
                                       Al(self.ch(c), v["K"], c, k="fatura:" + k.id, tur="fatura")])
            self.m(k, k.tarih, ("cari", c), -v["K"])
        else:
            self.madde(k, k.tarih, 1, [Bo("191", v["K"], indirim_ayi=v.get("indirim_ayi")), Al(POS_KOMISYON, v["K"])])

    def _pos_iade(self, k):                          # D-04 (+ KG-20 A komisyon iadesi yalnız banka iade ederse)
        v = k.v
        it = self.pos.get(v["tahsilat"])
        if it is None:
            # bakım 18 (README İ18-1 (b)): devirli dosyada valörü K'de ya da öncesinde geçmiş tahsilat devirle taşınmaz (`devir_pos` yok) — iadenin banka satırı arşivdeki
            # tahsilattan (POS → banka) kurulur; valör ≤ K < iade → "geçmiş" dalı (devirsizdeki gibi)
            a = next((x.kaynaklar[v["tahsilat"]] for x, _ in self.d.st21.values() if v["tahsilat"] in x.kaynaklar), None)
            if a is None or a.v.get("yol") != "pos":
                raise AssertionError(f"senaryo hatası: POS iadesi {k.id}: tahsilat {v['tahsilat']} ne bu dosyada ne arşivde")
            it = {"pos": a.v["pos"], "valor": a.tarih, "iade": 0, "kom_iade": 0}
        c, t, p = v["cari"], v["tutar"], it["pos"]
        # K-D 3 — S-SUR-1 = B (README KD3-1): defter aynı; kuyrukta iade ayrı kalem DEĞİL — iade edilen tahsilatın CH kalemini azaltır (Dosya._kuyruk_olaylari)
        pk = v["tahsilat"]
        if k.tarih < it["valor"]:                    # geçmemiş
            self.madde(k, k.tarih, 1, [Bo(self.ch(c), t, c, k="odeme:" + k.id, tur="odeme", pos_iade_of=pk), Al("108." + p, t)])
            self.m(k, k.tarih, ("pos", p), -t)
            it["iade"] += t
            ki = v.get("komisyon_iadesi", 0)
            if ki:
                it["kom_iade"] += ki
                if self.k.KG6 == "A":
                    self.madde(k, k.tarih, 1, [Bo("108." + p, ki), Al(POS_KOMISYON, ki)], tur="pos_komisyon_iadesi", alt=1)
                    self.m(k, k.tarih, ("pos", p), ki)
        else:                                        # geçmiş
            b = self.d.tanim["poslar"][p]["banka"]
            self.madde(k, k.tarih, 1, [Bo(self.ch(c), t, c, k="odeme:" + k.id, tur="odeme", pos_iade_of=pk), Al("102." + b, t)])
            self.m(k, k.tarih, ("banka", b), -t)
        self.m(k, k.tarih, ("cari", c), t)

    def _kart_harcama(self, k):                      # D-05
        v = k.v
        kk, t = v["kart"], v["tutar"]
        if v.get("cari"):
            c = v["cari"]
            self.madde(k, k.tarih, 1, [Bo(self.ch(c), t, c, k="odeme:" + k.id, tur="odeme"), Al("309." + kk, t)])
            self.m(k, k.tarih, ("cari", c), t)
        else:
            self.madde(k, k.tarih, 1, [Bo("153", t), Al("309." + kk, t)])
            self.stok_har(k, k.tarih, v["urun"], v["miktar"], t, "alis")
        self.m(k, k.tarih, ("kart", kk), t)

    def _kart_borc_odeme(self, k):                   # D-06
        kk, b, t = k.v["kart"], k.v["banka"], k.v["tutar"]
        self.madde(k, k.tarih, 1, [Bo("309." + kk, t), Al("102." + b, t)])
        self.m(k, k.tarih, ("kart", kk), -t)
        self.m(k, k.tarih, ("banka", b), -t)

    def _kart_faiz(self, k):                         # D-07
        kk, t = k.v["kart"], k.v["tutar"] + k.v.get("bsmv", 0)
        self.madde(k, k.tarih, 1, [Bo("780", t), Al("309." + kk, t)])
        self.m(k, k.tarih, ("kart", kk), t)

    def _kredi_kullan(self, k):                      # D-08
        kr, b, t = k.v["kredi"], k.v["banka"], k.v["tutar"]
        self.madde(k, k.tarih, 1, [Bo("102." + b, t), Al("300." + kr, t)])
        self.m(k, k.tarih, ("kredi", kr), t)
        self.m(k, k.tarih, ("banka", b), t)

    def _kredi_odeme(self, k):                       # D-09 + D-10
        kr, b = k.v["kredi"], k.v["banka"]
        ap, fz = k.v.get("anapara", 0), k.v.get("faiz", 0)
        self.madde(k, k.tarih, 1, [Bo("300." + kr, ap), Bo("780", fz), Al("102." + b, ap + fz)])
        self.m(k, k.tarih, ("kredi", kr), -ap)
        self.m(k, k.tarih, ("banka", b), -(ap + fz))

    # ============================================================== 3-Ç çek ve senet
    def _ev(self, k):
        e = self.evrak.get(k.v["evrak"])
        if e is None:
            raise AssertionError(f"evrak yok {k.v['evrak']}")
        e["gecmis"].append((k.id, e["durum"]))
        return e

    def _evrak_tahsile_ver(self, k):                 # Ç-02
        e = self._ev(k)
        h1 = self._evrak_hesap(e)
        e["durum"], e["banka"] = "tahsilde", k.v["banka"]
        self.madde(k, k.tarih, 1, [Bo(self._evrak_hesap(e), e["tutar"], evrak=k.v["evrak"]), Al(h1, e["tutar"], evrak=k.v["evrak"])])

    def _evrak_bankadan_geri_al(self, k):            # Ç-03
        e = self._ev(k)
        h1 = self._evrak_hesap(e)
        e["durum"] = "portfoy"
        self.madde(k, k.tarih, 1, [Bo(self._evrak_hesap(e), e["tutar"], evrak=k.v["evrak"]), Al(h1, e["tutar"], evrak=k.v["evrak"])])

    def _evrak_tahsil(self, k):                      # Ç-04 / Ç-05
        e = self._ev(k)
        h1 = self._evrak_hesap(e)
        t = e["tutar"]
        if e["durum"] == "tahsilde":
            b = e["banka"]
            oy = Bo("102." + b, t)
            self.m(k, k.tarih, ("banka", b), t)
        elif k.v.get("yol", "kasa") == "kasa":
            oy = Bo("100", t)
            self.m(k, k.tarih, ("kasa",), t)
        else:
            b = k.v["banka"]
            oy = Bo("102." + b, t)
            self.m(k, k.tarih, ("banka", b), t)
        e["durum"] = "tahsil"
        self.madde(k, k.tarih, 1, [oy, Al(h1, t, evrak=k.v["evrak"])])

    def _evrak_karsiliksiz(self, k):                 # Ç-07 / Ç-08
        e = self._ev(k)
        sec = k.v.get("cari")                        # S48 A (README W6, W7) / S66 A (Q2): program cariyi sorar — seçilen cari (yoksa seçilmedi)
        if e["cari"] is None:
            if e["durum"] == "ciro":
                raise AssertionError("senaryo hatası: ciro edilmiş carisiz evrakın geri gelmesi (Ç-08) — kâhin susar (README bakım 8 W7, Q2, "
                                     "KULLANICIYA SORULMALI 3)")
            if sec is None:
                # seçilmedi — S48 A: açılış geri alınmış (B 519 / A 101); S66 A: formdan carisiz evrakta S49 geliri geri alınır (B 649.90 / A 101).
                # 2.4.9: ikisi de B 770 / A 101 (açılış için iş listesi A Ç5 EK; form evrakı için DOĞRULANMADI — README Q2)
                if self.kural == "2.4.9":
                    karsi = ESKI_KARSILIKSIZ_ACILIS
                else:
                    karsi = G if e.get("acilis") else CARISIZ_EVRAK_ALINAN
                self.madde(k, k.tarih, 1, [Bo(karsi, e["tutar"]), Al(self._evrak_hesap(e), e["tutar"], evrak=k.v["evrak"])],
                           tur="karsiliksiz_acilis" if e.get("acilis") else "karsiliksiz_carisiz")
                e["durum"] = "karsiliksiz"
                return
            e["cari"] = sec                          # seçildi: Ç-07 aynen, seçilen cari borçlanır (ayrı borç kalemi, M1c)
        elif sec is not None and sec != e["cari"]:
            raise AssertionError(f"senaryo hatası: carili evrakta ({e['cari']}) başka cari seçildi ({sec}) — model dilinde yok (README bakım 8 W7)")
        c, t = e["cari"], e["tutar"]
        # S8 A / EK-2 K-1: satırlar evrakın tahsilat (ve ciro ödemesi) kaynağını taşır; kuyruk o kalemleri geri alır
        ek = {"evrak_kaynak": e.get("kaynak"), "kart_tahsilati": e.get("kart_tahsilati")}
        if e["durum"] == "ciro":
            tc = e["ciro_cari"]
            self.madde(k, k.tarih, 1, [Bo(self.ch(c), t, c, k="karsiliksiz:" + k.id, tur="karsiliksiz", **ek),
                                       Al(self.ch(tc), t, tc, k="ciro_donus:" + k.id, tur="ciro_donus", ciro_kaynak=e.get("ciro_kaynak"))])
            self.m(k, k.tarih, ("cari", c), t)
            self.m(k, k.tarih, ("cari", tc), -t)
        else:
            self.madde(k, k.tarih, 1, [Bo(self.ch(c), t, c, k="karsiliksiz:" + k.id, tur="karsiliksiz", **ek),
                                       Al(self._evrak_hesap(e), t, evrak=k.v["evrak"])])
            self.m(k, k.tarih, ("cari", c), t)
        e["durum"] = "karsiliksiz"

    def _verilen_evrak_ode(self, k):                 # Ç-10
        e = self._ev(k)
        t = e["tutar"]
        if k.v.get("yol", "havale") == "nakit":
            oy = Al("100", t)
            self.m(k, k.tarih, ("kasa",), -t)
        else:
            b = k.v.get("banka") or e["banka"]
            oy = Al("102." + b, t)
            self.m(k, k.tarih, ("banka", b), -t)
        self.madde(k, k.tarih, 1, [Bo(self._evrak_hesap(e), t, evrak=k.v["evrak"]), oy])
        e["durum"] = "odendi"

    def _verilen_evrak_geri_al(self, k):             # Ç-11
        e = self._ev(k)
        c, t = e["cari"], e["tutar"]
        if c is None:
            raise AssertionError("senaryo hatası: carisiz verilen evrakın ödenmeden geri alınması — karar metninde yok; kâhin susar (README bakım 8 W9, "
                                 "KULLANICIYA SORULMALI 4)")
        self.madde(k, k.tarih, 1, [Bo(self._evrak_hesap(e), t, evrak=k.v["evrak"]),
                                   Al(self.ch(c), t, c, k="evrak_iade:" + k.id, tur="evrak_iade")])
        self.m(k, k.tarih, ("cari", c), -t)
        e["durum"] = "iade"

    # ============================================================== 3-H taksit
    def _kart_kaydi(self, k, v, kaynak, sinif, odenen=0):
        return {"cari": v["cari"], "toplam": v["toplam"], "taksitler": v.get("taksitler", []), "kaynak": kaynak,
                "fatura": v.get("fatura"), "kapali": False, "kapama": None, "tarih": k.tarih, "seq": k.seq, "sinif": sinif,
                "odenen": odenen}

    def _taksit_karti(self, k):                      # H-01, H-02, H-03 (TYK: kart alttaki borcu tüketir — EK-1 M1e)
        v = k.v
        if v["kaynak"] == "fatura":                  # EK-2B 35: faturanın KENDİ kartı fatura silinince / iptal edilince faturayla kalkar
            f = self.d.kaynaklar.get(v.get("fatura"))
            if f is None or f.durum != "aktif":
                self._kart_iptal(k, v, f)
                return
        if v["kaynak"] == "mevcut_borc" and k.s210:
            # bakım 14 — S210 / S211 = A (README İ2 / İ3): içine aldığı fatura iptal edilen Mevcut Borç kartı KAPANIR — hiçbir kalemi tüketmez (elle borç kendi vadesiyle
            # kuyrukta), taksitsiz; tahsilatları hedefsiz → bağsız alacak, kendi tarihinde (S15 düzeni: kapalı, taksitsiz kart)
            self.kart_iptal[k.id] = {"cari": v["cari"], "tarih": k.tarih, "seq": k.seq}
            return
        self.kart[k.id] = self._kart_kaydi(k, v, v["kaynak"], 1)
        if v["kaynak"] == "yeni_borc":               # H-03 → KG-2 (stok kartı yok → iki dalda da 600.90); kuyruğa yalnız taksitler
            c, t = v["cari"], v["toplam"]
            ilk = (v.get("taksitler") or [{"vade": k.tarih}])[0]["vade"]
            self.madde(k, k.tarih, 1, [Bo(self.ch(c), t, c, k="taksit:" + k.id, tur="taksit", vade=ilk, kart=k.id), Al(BELGESIZ_GELIR, t)])
            self.m(k, k.tarih, ("cari", c), t)

    def _kart_iptal(self, k, v, f):
        """S15 A (README Y8, Y9): faturası İPTAL edilen kartta tahsilat varsa kart KAPANIR (taksitsiz, görünür); tahsilatların bağı çözülür (hedefi yok →
        bağsız alacak, TYK'da kendi tarihinde). Tahsilatsız kart ya da silinen fatura: kart kalkar (EK-2B 35 (1))."""
        if f is not None and f.durum == "iptal" and any(x.tur == "tahsilat" and x.durum == "aktif" and x.v.get("taksit_karti") == k.id
                                                       for x in self.d.kaynaklar.values()):
            self.kart_iptal[k.id] = {"cari": v["cari"], "tarih": k.tarih, "seq": k.seq}

    def _taksit_excel(self, k):                      # H-06 / M-10 (KG-5)
        v = k.v
        c, T, P = v["cari"], v["toplam"], v.get("odenen", 0)
        self.kart[k.id] = self._kart_kaydi(k, v, "excel", 0, P)
        ilk = (v.get("taksitler") or [{"vade": k.tarih}])[0]["vade"]
        # K-D 2 — S-KD-3 = B (KULLANICI KARARI 27.11; README KD2-4): kart VE KG-5 maddesi Kayıt Tarihi'nde ("programdaki öbür kayıtlar gibi tarih esas alınır, yükleme anı
        # değil"); B5'in yükleme günü maddesi ve ekstre ↔ defter penceresi KALKTI. Yükleme anı yalnız senaryo hijyeninde (G-4: yükleme günü Kayıt Tarihi'nden önce olamaz)
        if v.get("yukleme_ani") and yerel_gun(v["yukleme_ani"]) < k.tarih:
            raise AssertionError(f"senaryo hatası: yükleme günü {yerel_gun(v['yukleme_ani'])} < Kayıt Tarihi {k.tarih} (G-4: ileri tarih yok; README bakım 8 W16)")
        yg = k.tarih
        # bakım 16 — S-DKA611-1 = A (KULLANICI; README İ16-10): 2.5.0'dan önceki (2.4.9) kuralla türetmede ve güncel türetmede 2.4.9 kilidinin (donmuş sınırın) içinde Kayıt Tarihi olan
        # kartta ödenen P hem defterde hem cari tarafta YÜKLEME GÜNÜNDE (T Kayıt Tarihi'nde); öbür kartlar S-KD-3 = B (Kayıt Tarihi) aynen
        yp = excel_eski_yukleme_gunu(self, k)
        if yp is not None and P:
            if self.k.KG5 == "A":
                self.madde(k, k.tarih, 0, [Bo(self.ch(c), T - P, c, k="taksit:" + k.id, tur="taksit", vade=ilk, kart=k.id),
                                           Bo(self.ch(c), P, c, k="excel_onceden:" + k.id, tur="excel_onceden", vade=k.tarih), Al(G, T)])
                self.madde(k, yp, 0, [Bo(G, P), Al(self.ch(c), P, c, k="excel_odenen:" + k.id, tur="tahsilat", link="excel_onceden:" + k.id)],
                           tur="taksit_excel_odenen", alt=1)
            else:
                self.madde(k, k.tarih, 1, [Bo(self.ch(c), T, c, k="taksit:" + k.id, tur="taksit", vade=ilk, kart=k.id), Al(BELGESIZ_GELIR, T)])
                self.madde(k, yp, 0, [Bo(G, P), Al(self.ch(c), P, c, k="excel_odenen:" + k.id, tur="tahsilat", link="kart:" + k.id)],
                           tur="taksit_excel_odenen", alt=1)
            self.m(k, k.tarih, ("cari", c), T, 0)
            self.m(k, yp, ("cari", c), -P, 0)
            self.m(k, k.tarih, ("taksit_odenen", k.id), P, 0)
            return
        if self.k.KG5 == "A":
            self.madde(k, yg, 0, [Bo(self.ch(c), T - P, c, k="taksit:" + k.id, tur="taksit", vade=ilk, kart=k.id), Al(G, T - P)])
        else:
            self.madde(k, yg, 1, [Bo(self.ch(c), T, c, k="taksit:" + k.id, tur="taksit", vade=ilk, kart=k.id), Al(BELGESIZ_GELIR, T)])
            self.madde(k, yg, 0, [Bo(G, P), Al(self.ch(c), P, c, k="excel_odenen:" + k.id, tur="tahsilat", link="kart:" + k.id)],
                       tur="taksit_excel_odenen", alt=1)
        self.m(k, k.tarih, ("cari", c), T - P, 0)
        self.m(k, k.tarih, ("taksit_odenen", k.id), P, 0)

    def _taksit_kapat(self, k):                      # H-07 (KG-23 A + karar (6): kalan borçta kalır; EK-1 M1d: kapatma tarihli tek kalem)
        kt = self.kart.get(k.v["kart"])
        if kt is not None and not kt["kapali"]:
            kt["kapali"] = True
            kt["kapama"] = (k.tarih, k.seq)
            # karar (6) "önceden kapatılmış kartlar olduğu gibi kalır": 2.5.0'dan önce kapatılmış kart (eski) ve donmuş 2.4.9 türetmesi —
            # kalan 689'a gider, cariden düşer (EK-2B K-3 B tarifi; şüpheli caride K3 ile önce 128)
            if k.v.get("eski") or self.kural == "2.4.9":
                kid, c = k.v["kart"], kt["cari"]
                odenen = sum(d for (_, _, _, anah, d, _) in self.mod if anah == ("taksit_odenen", kid))
                kalan = kt["toplam"] - odenen
                if kalan > 0:
                    kart_t = None if kt.get("ilk_kaynak", kt["kaynak"]) == "mevcut_borc" else kt["tarih"]
                    sup, cozulme, kal = self._supheliden_dus(k, c, kalan, kart_t)
                    self.madde(k, k.tarih, 1, [Bo("689", kalan)] + sup
                               + ([Al(self.ch(c), kal, c, k="vazgec:" + k.id, tur="kart_vazgec", link="kart:" + kid)] if kal else []),
                               tur="kart_vazgec")
                    self.m(k, k.tarih, ("cari", c), -kalan)
                    self._cozulmeler(k, c, cozulme)

    # ============================================================== 3-V vergi
    def _vergi_odeme(self, k):                       # V-02, V-04 (KG-13 A: 360)
        t = k.v["tutar"]
        self.madde(k, k.tarih, 1, [Bo("360", t), self.oy(k, k.v.get("yol", "havale"), t, False)])

    def _gecikme_zammi(self, k):                     # V-03
        t = k.v["tutar"]
        self.madde(k, k.tarih, 1, [Bo("689", t), self.oy(k, k.v.get("yol", "havale"), t, False)])

    # ============================================================== 3-Ş şüpheli alacak
    def _supheliye_al(self, k):                      # J-01 (kabul K1): her işlem ayrı şüpheli KAYDI
        c, t = k.v["cari"], k.v["tutar"]
        self.madde(k, k.tarih, 1, [Bo("128", t, c), Al(self.ch(c), t, c, k="supheli:" + k.id, tur="supheli_transfer", kayit=k.id)])
        self.supheli.setdefault(c, []).append({"id": k.id, "tarih": k.tarih, "kalan": t, "karsilik": 0})

    @staticmethod
    def _kayit_gerek(v):
        if not v.get("kayit"):                       # EK-2 31: işlemler kayıt başınadır; olay dili kaydı AÇIKÇA taşır (varsayılan yok)
            raise AssertionError("senaryo hatası: karşılık / değersiz / çıkar olayı 'kayit' (şüpheli kaydı kimliği) taşımalı")
        return v["kayit"]

    def karsilik_hedefi(self, c, kayit):
        return next((r for r in self.supheli.get(c, []) if r["kalan"] > 0 and r["id"] == kayit), None)

    def _karsilik_ayir(self, k):                     # J-02 (kabul K5: kayıt başına karşılık ≤ kalan)
        c, t = k.v["cari"], k.v["tutar"]
        self.madde(k, k.tarih, 1, [Bo("654", t), Al("129", t, c)])
        self.karsilik_hedefi(c, self._kayit_gerek(k.v))["karsilik"] += t

    def _acik_kayitlar(self, k):
        kayit = self._kayit_gerek(k.v)
        return [r for r in self.supheli.get(k.v["cari"], []) if r["kalan"] > 0 and r["id"] == kayit]

    def _degersiz_yaz(self, k):                      # J-05 (KG-21 A: 659; kabul K7: karşılık önce)
        c = k.v["cari"]
        for i, r in enumerate(self._acik_kayitlar(k)):
            # bakım 23 — S-MMI-5 = A (README İ23-12): W yazılan (kısmi olabilir), R = min(W, karşılık), P = KDV payı (kutu işaretliyse); Z = W − R − P: artı 659, eksi 644
            W = min(k.v.get("tutar") or r["kalan"], r["kalan"])
            R = min(W, r["karsilik"])
            P = self.deg_pay.get(k.id, 0) if k.v.get("kdv_payi") else 0
            Z = W - R - P
            self.supheli_olay.append((k.tarih, k.seq, c, "degersiz" if W == r["kalan"] else "degersiz_kismi", W, r["id"], None))
            self.madde(k, k.tarih, 1, [Bo("129", R, c), Bo("191", P), L(DEGERSIZ_KALAN if Z > 0 else KARSILIK_COZULME, Z), Al("128", W, c)], alt=i)
            self.m(k, k.tarih, ("cari", c), -W)
            r["kalan"] -= W
            r["karsilik"] -= R

    def _supheliden_cikar(self, k):                  # J-06 (kabul K4)
        c = k.v["cari"]
        for i, r in enumerate(self._acik_kayitlar(k)):
            K, P = r["kalan"], r["karsilik"]
            self.madde(k, k.tarih, 1, [Bo(self.ch(c), K, c, k="supheliden_cikar:" + k.id, tur="supheliden_cikar", kayit=r["id"]),
                                       Al("128", K, c)], alt=2 * i)
            if P:
                self.madde(k, k.tarih, 1, [Bo("129", P, c), Al(KARSILIK_COZULME, P)], tur="karsilik_cozulme", alt=2 * i + 1)
            r["kalan"] = r["karsilik"] = 0

    # ============================================================== 3-S stok
    def _kdv_ic(self, k):
        """KG-2 B: stok kartında KDV oranı varsa iç yüzde KDV."""
        oran = self.d.tanim["urunler"].get(k.v["urun"], {}).get("kdv_orani")
        if self.k.KG2 == "B" and oran:
            return yuvarla(Fraction(k.v["tutar"]) * oran / (100 + oran))
        return 0

    def _stok_giris(self, k):                        # S-02 (KDV ayrılmaz)
        v = k.v
        self.madde(k, k.tarih, 1, [Bo("153", v["tutar"]), self.karsi(k, v["tutar"], False)])
        self.stok_har(k, k.tarih, v["urun"], v["miktar"], v["tutar"], "alis")

    def _stok_cikis_satis(self, k):                  # S-03 (KG-2)
        v = k.v
        kdv = self._kdv_ic(k)
        self.madde(k, k.tarih, 1, [self.karsi(k, v["tutar"], True), Al(BELGESIZ_GELIR, v["tutar"] - kdv), Al("391", kdv)])
        self.stok_har(k, k.tarih, v["urun"], -Fraction(v["miktar"]), None, "satis")

    def _stok_musteri_iadesi(self, k):               # S-04 (KG-2 ile aynı KDV kuralı; KG-8 A 191)
        v = k.v
        kdv = self._kdv_ic(k)
        link = "kart_kucult:" + v["taksit_karti"] if v.get("taksit_karti") else None   # EK-2B 32 (a): borçtan düşülen iade kartı küçültür
        self.madde(k, k.tarih, 1, [Bo(BELGESIZ_IADE, v["tutar"] - kdv), Bo("191", kdv), self.karsi(k, v["tutar"], False, link)])
        self.stok_har(k, k.tarih, v["urun"], Fraction(v["miktar"]), None, "satis_iade")

    def _stok_tedarikci_iadesi(self, k):             # S-05
        v = k.v
        self.madde(k, k.tarih, 1, [self.karsi(k, v["tutar"], True), Al("153", v["tutar"])])
        self.stok_har(k, k.tarih, v["urun"], -Fraction(v["miktar"]), -v["tutar"], "alis_iade")

    def _stok_duzeltme(self, k):                     # S-06: madde YOK; fark dönem sonu değerlemesine
        self.stok_har(k, k.tarih, k.v["urun"], Fraction(k.v["miktar"]), None, "duzeltme")

    # ============================================================== 3-R ters kayıt
    def _ters(self, k):                              # R-01 (KG-18 A: ters kaydın girildiği gün)
        hedef = k.v["hedef"]
        for i, m0 in enumerate(list(self._emit.get(hedef, []))):
            # S4 A: 191 / 391'i etkileyen ters kayıt KENDİ tarihinin ayına etiketlenir
            sat = kdv_etiketle([L(s["h"], s["a"] - s["b"], s["c"], **(s["e"] or {})) for s in m0.satirlar], k.tarih, zorla=k.tarih[:7])
            self.madde(k, k.tarih, 1, sat, tur="ters", alt=i)
        for (t0, anah, d) in list(self._modk.get(hedef, [])):
            self.m(k, k.tarih, anah, -d)

    # ============================================================== devir açılış kaynakları (N-09…N-12; açılış sınıfı)
    def _devir_kasa(self, k):
        t = k.v["tutar"]
        self.madde(k, k.tarih, 0, [L("100", t), L(G, -t)])
        self.m(k, k.tarih, ("kasa",), t, 0)

    def _devir_cari(self, k):                        # EK-1 M3 (KG-17 A): defterde cari başına TEK satır = K bakiyesi (açık kalemler dahil);
        c, t = k.v["cari"], k.v["tutar"]             # açık kalemler (M2, N-10: gelir / gider DEĞİL) yalnız cari modülünde (kuyrukta)
        self.madde(k, k.tarih, 0, [L(self.ch(c), t, c, k="devir:" + c, tur="devir_cari"), L(G, -t)])
        self.m(k, k.tarih, ("cari", c), t, 0)
        self.devir_kalemleri[c] = k.v.get("kalemler", [])

    def _devir_banka(self, k):
        b, t = k.v["banka"], k.v["tutar"]
        self.madde(k, k.tarih, 0, [L("102." + b, t), L(G, -t)])
        self.m(k, k.tarih, ("banka", b), t, 0)

    def _devir_kart(self, k):
        kk, t = k.v["kart"], k.v["tutar"]
        self.madde(k, k.tarih, 0, [L(G, t), L("309." + kk, -t)])
        self.m(k, k.tarih, ("kart", kk), t, 0)

    def _devir_kredi(self, k):
        kr, t = k.v["kredi"], k.v["tutar"]
        self.madde(k, k.tarih, 0, [L(G, t), L("300." + kr, -t)])
        self.m(k, k.tarih, ("kredi", kr), t, 0)

    def _devir_stok(self, k):
        top = 0
        for x in k.v["kalemler"]:
            top += x["deger"]
            self.stok_har(k, k.tarih, x["urun"], Fraction(x["miktar"]), x["deger"], "acilis")
        self.madde(k, k.tarih, 0, [L("153", top), L(G, -top)])

    def _devir_evrak(self, k):
        v = k.v
        e = dict(v["durum_kaydi"], gecmis=[])
        self.evrak[v["evrak"]] = e
        h, t = self._evrak_hesap(e), e["tutar"]
        if h is None:
            return                                   # ciro / karşılıksız: defter bakiyesi yok, yalnız durum
        if e["yon"] == "alinan":
            self.madde(k, k.tarih, 0, [Bo(h, t, evrak=v["evrak"]), Al(G, t)])
        else:
            self.madde(k, k.tarih, 0, [Bo(G, t), Al(h, t, evrak=v["evrak"])])

    def _devir_pos(self, k):                         # N-11 (KG-6 A: net)
        v = k.v
        self.pos[v["tahsilat"]] = dict(v["kalem"], seq=k.seq)
        p, t = v["kalem"]["pos"], v["tutar"]
        it = v["kalem"]
        kom = it["kom"] - it["kom_iade"]
        if self.k.KG6 == "A" and kom:
            # bakım 16 — S-D4A11-2 = A (KULLANICI; README İ16-7): komisyonu SATIŞTA yazılan bekleyen tutar İKİ satır — brüt (− iade) borç + daha önce yazılmış komisyonun ters satırı;
            # net açılış = eski yılın defteri (KG-6 B — komisyon aktarımda — tek satır brüt AYNEN)
            self.madde(k, k.tarih, 0, [Bo("108." + p, it["brut"] - it["iade"]), Al("108." + p, kom), Al(G, t)])
        else:
            self.madde(k, k.tarih, 0, [Bo("108." + p, t), Al(G, t)])
        self.m(k, k.tarih, ("pos", p), t, 0)

    def _devir_yoldaki(self, k):                     # valörü K'den sonraya kalan transfer (KG-19 A)
        v = k.v
        a, t, valor = v["alici"], v["tutar"], v["valor"]
        self.madde(k, k.tarih, 0, [Bo(YOLDAKI, t), Al(G, t)])
        self.madde(k, valor, 1, [Bo("102." + a, t), Al(YOLDAKI, t)], tur="transfer_valor", alt=1)
        self.m(k, k.tarih, ("yoldaki",), t, 0)
        self.m(k, valor, ("yoldaki",), -t)
        self.m(k, valor, ("banka", a), t)

    def _devir_pos_atanmamis(self, k):               # K-D 2 (README KD2-6): Hesabı Atanmamış POS kovası yeni yıla AYNEN (kapanış = açılış; S215)
        t = k.v["tutar"]
        self.madde(k, k.tarih, 0, [L(POS_ATANMAMIS, t), L(G, -t)])
        self.m(k, k.tarih, ("pos_atanmamis",), t, 0)

    def _devir_supheli(self, k):                     # N-12
        c, K, P = k.v["cari"], k.v["kalan"], k.v["karsilik"]
        self.madde(k, k.tarih, 0, [Bo("128", K, c), Al(G, K)])
        if P:
            self.madde(k, k.tarih, 0, [Bo(G, P), Al("129", P, c)], alt=1)
        self.supheli[c] = [dict(r) for r in k.v.get("kayitlar", [])]   # kayıt tarihleri korunur (K3 tarih kapısı)
        self.devir_supheli[c] = k.v.get("kalemler", [])   # M13: şüpheli kuyruğu ayrı taşınır (CH açık kalemi DEĞİL)
        self.m(k, k.tarih, ("cari", c), K, 0)

    def _devir_taksit(self, k):                      # modül açılışı; defter karşılığı cari açılışının içinde
        v = k.v
        self.kart[v["kart"]] = dict(v["kart_kaydi"])
        self.m(k, k.tarih, ("taksit_odenen", v["kart"]), v["odenen"], 0)


# ------------------------------------------------------------------------------------------------ Tek Yükümlülük Kuyruğu (EK-1 §1)
# karar (5) = A + S-KTAH-1 = A: fatura görünümünde birbirini bağsız kapatmayan (alacak yönlü, borç yönlü) belgeler; bakım 25 (README İ25-2): Borç Yaz ve Alacak Yaz da
FG_KAPANMAZ = {("fatura", "fatura"), ("fatura", "borc_yaz"), ("alacak_yaz", "fatura")}


PARA_TURLERI = ("odeme", "tahsilat")


class Kuyruk:
    """Bir carinin Tek Yükümlülük Kuyruğu (EK-1 §1; S1–S3, M1a–M1f, M9, M13) — kâhin bakımı 2 ile (README R1–R5, R9, R20):

    Olaylar tarih → sınıf → K3 gün sınıfı → taraf sınıfı (aynı gün önce borç, karar (1)) → giriş sırasıyla işlenir:
      - bağsız alacak / borç KENDİ GÜNÜNDE açık (ayrılmamış) karşı kalemlere vadesi ilk gelenden (S2 A) uygulanır; sonra doğan kaleme
        ancak doğduğu gün geçer (karar (1));
      - bağ (Kapatılacak Fatura, iade → asıl fatura, Mahsup Et, kart tahsilatı, fatura kartı açılışı) hedefini her durumda kapatır (karar (2)):
        hedefte bağsız kapanmış kısım bulursa o kısım bağa AYRILIR (rezerv) ve kuyruk baştan oynatılır — serbest kalan ödeme kendi gününde
        başka borca gider. Kilitli (L) dönemde olmuş bağsız kapanışı L'den sonraki bağ geri almaz (karar (3)); not düşülür;
      - taksit kartı alttaki kalemi TÜKETİR (M1e); kart alttaki borçtan büyük kalmaz, en erken taksitten küçülür; borçtan düşülen iade kartı
        en erken açık taksitten küçültür (karar (4)); Kartı Kapat kalanı kapatma tarihli tek kalem (M1d, karar (6));
      - Şüpheliye Al (J-01) açık borçlardan vade sırasıyla şüpheli kuyruğuna taşır, Şüpheliden Çıkar (J-06) kendi vadeleriyle döndürür (M13).
    fatura_gorunumu: fatura durumu (karar (5)) — karşı yönlü iki fatura birbirini bağsız kapatmaz (yalnız Mahsup Et)."""

    def __init__(self, kilit=None, rezerv=None, fatura_gorunumu=False, kilit_of=None):
        self.ogeler = []
        self.kmap = defaultdict(list)
        self.supheli = []
        self.kartlar = {}
        self.kilit = kilit
        self.kilit_of = kilit_of                     # S19 A (README Y11, Y12): kaynak kimliği → yazılış anındaki (etkin) kilit
        self.bag_kilidi = None                       # bakım 25 (README İ25-1): bağın günü → sınır kilit günü
        self.kucultme_of = None                      # bakım 17 (README İ17-2): kaynak kimliği → iade küçültmesinin kilidi (asıl yazılış kilidi)
        self.arsiv_tuketen = {}                      # bakım 17 (README İ17-2): devirli dosyada arşivdeki faturayı içine almış devir kartları (Dosya._i17_2_harita)
        self.arsiv_kesilen = {}                      # bakım 16 (README İ16-13): devirli dosyada arşivde K'de kapanmış belgenin kesilen ölçüsü (Dosya._i16_13_harita)
        self.s14_olcum = {}                          # S14 / S25 (README Y2, Z5): tahsilat → {olc [(kayıt, şüpheli kuyruğundaki kalan)], ch, tutar} tahsilat anında
        self.susulan_ek = []
        self.fg = fatura_gorunumu
        self.rez_idx = defaultdict(dict)             # öğe id → {bağ olayı: ayrılan}
        for (b, i), n in (rezerv or {}).items():
            if n > 0:
                self.rez_idx[i][b] = n
        self.ev, self.simdi, self._j = -1, None, 0
        self.cakisma = defaultdict(int)              # (bağ olayı, öğe id) → bu turda bulunan yeni rezerv ihtiyacı
        self.iade_payi = {}                          # bakım 25 (README İ25-6): tahsilat → iadenin serbest bıraktığı (iade borcu) kısmı
        self.yeni_iade = defaultdict(int)
        self.olcu = False                            # bakım 26 (README İ26-5): Gider Ödemesi'nin ölçü görünümü — S95 = A bütün paraya uygulanır
        self.notlar = []                             # karar (3): kilit nedeniyle geri alınmayan bağ
        self.susulan = []                            # KÂHİN SUSUYOR durumları (README "Kâhin bakımı 3" KULLANICIYA SORULMALI 1)
        self.bekleyen = defaultdict(list)            # S55 A (README U3, U4): hedefi henüz doğmamış bağ → taşıyıcı kalemler (hedefin doğduğu gün bağlanır)
        self.fifo = False                            # S168 (README bakım 12 Ş14): tek kuyruk görünümü (J-01 kalemleri taşımaz; şüpheliden düşen de bağsız alacak)
        self.R = 0                                   # tek kuyruk görünümünde açık şüpheli tutar
        self.s14_fifo = {}                           # tahsilat → tek kuyruk görünümünde bağlı faturanın şüpheli payı (None: kurulamadı)
        self.sahip = {}                              # bakım 29 (README İ29-2): şüpheli kaydı → kendi borcu [[borç, tutar]] (yalnız tutarı borçların açığına tam eşit kayıt)
        self.sahip_hazir = None                      # bakım 29: fatura görünümünde TYK'nin Al anındaki eşleşmeleri; None = burada bulunur
        self.sahip_log = {}
        self.kart_borcu = {}                         # bakım 29: taksit kartı → tek borcu (kendi kartında fatura; tek borçtan açılmış Mevcut Borç kartında o borç)
        self.s14_fifo_belge = {}                     # bakım 13 (Ü13 (i)): aynı pay, şüpheli tutar BELGE sırasıyla dağıtılınca

    def olay(self, ev, tarih):
        self.ev, self.simdi, self._j = ev, tarih, 0

    def ekle(self, k, tur, taraf, tutar, tarih, vade, sira, kart=None, link=None, kaynak=None):
        oid = f"{self.ev}:{self._j}"
        self._j += 1
        rez_by = dict(self.rez_idx.get(oid, {}))
        o = {"id": oid, "k": k, "tur": tur, "taraf": taraf, "tutar": tutar, "kalan": tutar, "tarih": tarih,
             "vade": vade or tarih, "sira": tuple(sira), "kart": kart, "link": link, "kaynak": kaynak, "tahsis": [], "bagla": 0,
             "rez": sum(rez_by.values()), "rez_by": rez_by, "tuketen": [], "kucultme": 0}
        self._kirp(o)
        self.ogeler.append(o)
        if k:
            self.kmap[k].append(o)
        return o

    @staticmethod
    def avail(o):
        return o["kalan"] - o["rez"]

    @staticmethod
    def _kirp(o):
        """Ayrılan (rezerv) hiçbir zaman açık kalanı aşmaz; aşarsa en geç bağın ayrılanı kırpılır."""
        if o["rez"] > o["kalan"]:
            fazla = o["rez"] - o["kalan"]
            for b in sorted(o["rez_by"], reverse=True):
                x = min(fazla, o["rez_by"][b])
                o["rez_by"][b] -= x
                fazla -= x
                if not fazla:
                    break
            o["rez"] = o["kalan"]

    def acik(self, taraf):
        return sorted((o for o in self.ogeler if o["taraf"] == taraf and o["kalan"] > 0), key=s2_anahtari)

    def _tahsis(self, x, y, n, geri_alinabilir):
        b, a = (x, y) if x["taraf"] == "b" else (y, x)
        b["kalan"] -= n
        a["kalan"] -= n
        r = {"b": b, "a": a, "n": n, "rev": geri_alinabilir, "t": self.simdi}
        b["tahsis"].append(r)
        a["tahsis"].append(r)
        self._kirp(b)
        self._kirp(a)
        return r

    def _tuket(self, o, n, kart=None):
        o["kalan"] -= n
        if kart:
            o["tuketen"].append([kart, n])
        self._kirp(o)

    def net(self):
        """Bağsız kalemler: açık (ayrılmamış) borçlar ve alacaklar S2 sırasıyla karşılaşır. S50 A (README W11): taksit kartlarının taksitleri de bu kalemlerdendir
        (tek kuyruk; kart seçilmeden tahsilat vadesi önce gelen taksiti de kapatır). S55 A: hedefini bekleyen bağın taşıyıcısı dağılmaz."""
        B = sorted((o for o in self.ogeler if o["taraf"] == "b" and self.avail(o) > 0 and not o.get("bekle")), key=s2_anahtari)
        A = sorted((o for o in self.ogeler if o["taraf"] == "a" and self.avail(o) > 0 and not o.get("bekle")), key=s2_anahtari)
        if any(b.get("gider") for b in B):            # bakım 25 (README İ25-6 (a)): işaretli ödeme sırası gelince önce açık borcu, alınan parayı en son kapatır
            for b in B:
                if b.get("gider"):
                    self._gider_dagit(b)
                    continue
                for a in A:
                    n = 0 if self.fg and (a["tur"], b["tur"]) in FG_KAPANMAZ else min(self.avail(a), self.avail(b))
                    if n > 0:
                        self._tahsis(a, b, n, True)
            return
        for a in A:
            for b in B:
                if self.avail(a) <= 0:
                    break
                if self.fg and (a["tur"], b["tur"]) in FG_KAPANMAZ:
                    continue                          # karar (5): fatura durumu karşı yönlü belgeyle değişmez (yalnız Mahsup Et)
                n = min(self.avail(a), self.avail(b))
                if n > 0:
                    self._tahsis(a, b, n, True)

    # ---- bakım 25 (README İ25-6): Gider Ödemesi işaretli ödemenin borç sırası
    def borc_acik(self, o):
        """Alacak yönlü kalemin AÇIK BORÇ kısmı: cariden alınmış para (tahsilat) borç sayılmaz (S-255-37 = A); iadenin serbest bıraktığı tahsilat o kadar iade borcudur."""
        if o["tur"] == "tahsilat":
            return min(o["kalan"], self._iade_kalan(o))
        return max(0, o["kalan"] - o.get("alinan", 0))    # devir_net: `alinan` = satırın alınan para kısmı

    def _iade_kalan(self, o):
        """Tahsilatın iade borcu kısmından işaretli ödemelerin kapatmadığı (işaretsiz ödeme önce alınan para kısmını kapatır)."""
        return max(0, self.iade_payi.get(o["id"], 0) - sum(r["n"] for r in o["tahsis"] if r["b"].get("gider") and not r.get("alinan")))

    def _gider_dagit(self, x, gun_sonu=False):
        A = sorted((o for o in self.ogeler if o["taraf"] == "a" and self.avail(o) > 0 and not o.get("bekle")), key=s2_anahtari)
        for a in A:
            n = min(self.avail(x), self.avail(a), self.borc_acik(a))
            if n > 0:
                self._tahsis(x, a, n, True)
        if gun_sonu or self.simdi > x["tarih"]:      # kendi gününde alınan para ancak gün sonunda
            for a in A:
                n = min(self.avail(x), self.avail(a))
                if n > 0:
                    self._tahsis(x, a, n, True)["alinan"] = True

    def gun_sonu(self):
        """Bakım 26 (README İ26-3 … İ26-5): günün sonunda sırayla — ölçü görünümünde S95 = A; yazılmış işaretli ödemenin borç bulamayan kısmı (S95, sonra alınan para EN SON); denenen ödeme (önce açık
        borç, sonra alınmış para; kapanmış çifti AÇMAZ)."""
        if self.olcu:
            for x in sorted((o for o in self.ogeler if o["tarih"] == self.simdi and o["tur"] in PARA_TURLERI and not o.get("gider") and not o.get("bekle") and self.avail(o) > 0),
                            key=lambda o: o["sira"]):
                self._s95(x)
        for x in sorted((o for o in self.ogeler if o.get("gider") and not o.get("dene") and self.avail(o) > 0), key=s2_anahtari):
            self._gider_dagit(x)
            if x["tarih"] == self.simdi:
                self._s95(x)
            self._gider_dagit(x, True)
        for x in [o for o in self.ogeler if o.get("dene") and o.get("bekle")]:
            x["bekle"] = False
            self._gider_dagit(x, True)

    def _s95(self, x):
        """S95 = A (README İ25-6, İ26-4, İ26-5): açık karşı kalem bulamayan para ÖNCEKİ günlerin netleşmesini kendi GÜNÜNDE geri alır — karşı kalem (borç ya da alacak) parayla kapanır, onunla
        netleşmiş kalem yeniden açılır. Aynı günün netleşmesi kesin (S97 = A); paranın yazılış kilidindeki netleşme korunur; başka paranın kapattığı kalem açılmaz. Yeniden oynatma YOK
        (README bakım 25 "Kod sırasında netleşen")."""
        L = self.kilit_of(x["kaynak"]) if self.kilit_of is not None else self.kilit
        ters = "a" if x["taraf"] == "b" else "b"
        geri = False
        for y in sorted((o for o in self.ogeler if o["taraf"] == ters and not o.get("bekle")), key=s2_anahtari):
            if y["tur"] == "tahsilat" and x.get("gider"):
                sinir = self._iade_kalan(y) - self.borc_acik(y)      # işaretli ödeme: tahsilatın yalnız iade borcu kısmı
            else:
                sinir = 0 if y["tur"] in PARA_TURLERI + ("devir_net",) else y["tutar"]
            for r in list(y["tahsis"]):
                n = min(self.avail(x), r["n"], sinir)
                if (n > 0 and r["rev"] and r[x["taraf"]]["tur"] not in PARA_TURLERI + ("devir_net",) and r["t"] < self.simdi
                        and not (L is not None and r["t"] <= L < self.simdi)):
                    r["n"] -= n
                    r[x["taraf"]]["kalan"] += n
                    y["kalan"] += n
                    self._tahsis(x, y, n, True)
                    sinir -= n
                    geri = True
        if geri:
            self.net()                               # yeniden açılan kalem açık karşı kalem bulursa (ör. alınan para) onunla kapanır

    def _rez_al(self, y, n):
        """Bu olayın bağına ayrılmış kısmı hedefte serbest bırakır (bağ hemen kapatacak)."""
        r = min(n, y["rez_by"].get(self.ev, 0))
        if r > 0:
            y["rez_by"][self.ev] -= r
            y["rez"] -= r
        return r

    def _birak(self, y):
        x = y["rez_by"].pop(self.ev, 0)
        if x > 0:
            y["rez"] -= x

    def _eski_serbest(self, x, y, n):
        """YALNIZ mutasyon B02 içindir (eski okuma: hedefin bağsız kapanmış kısmı bağ GÜNÜNDE serbest bırakılır, serbest kalan karşı kalem
        o günün açık kalemlerine dağılır). Kâhinin kuralı bu DEĞİL — karar (2): serbest kalan KENDİ TARİHİNDE dağılır (yeniden oynatma)."""
        for r in reversed(y["tahsis"]):
            if n <= 0:
                break
            if not r["rev"] or not r["n"]:
                continue
            m = min(n, r["n"])
            r["n"] -= m
            r["b"]["kalan"] += m
            r["a"]["kalan"] += m
            n -= m
            self._tahsis(x, y, m, False)

    def _ayir_iste(self, hed, gerek, kaynak=None, x=None):
        """Karar (2) + (3): hedefin bağsız kapanmış kısmı bu bağa ayrılsın (sonraki turda); kilitli dönemdeki kapanış geri alınmaz.
        S19 A (README Y12): kilit = bağın YAZILDIĞI andaki kilit (sonradan ilerleyen kilit kararı değiştirmez)."""
        L = self.kilit_of(kaynak) if (self.kilit_of is not None and kaynak) else self.kilit
        if x is not None and x.get("tur") in ("tahsilat", "odeme") and (x.get("link") or "").startswith(("fatura:", "kart:")) and not x["k"].startswith("excel_odenen:"):
            # bakım 21 — kb2-6 = B + BAŞ MİMAR KARARI 12.12 (README İ21-6): Kapatılacak Fatura bağı ve kart tahsilatı (taksit kartı) bağında kilit = GÜNCEL kilit (bakış anı);
            # iade bağı (ayırma / küçültme), Mahsup Et, fatura kartı açılışı, S19 yazılış kilidinde AYNEN
            # bakım 25 — S-T4-1-K-İ = A (README İ25-1): güncel kilidin yerine bağın gününden önceki son (geri alınmamış) kilit günü
            L = self.bag_kilidi(self.simdi) if self.bag_kilidi is not None else self.kilit
        kilitli_bag = L is not None and self.simdi > L
        self.son_kilitli = 0                         # bakım 15 (S-K3-1): bu çağrıda kilit nedeniyle geri alınmayan tutar
        for y in hed:
            if gerek <= 0:
                break
            ayrilan = sum(self.rez_idx.get(y["id"], {}).values()) + sum(v for (b, i), v in self.cakisma.items() if i == y["id"])
            bos = max(0, y["tutar"] - ayrilan)
            acik_f = kil_f = 0
            for r in y["tahsis"]:
                if r["rev"] and r["n"] > 0:
                    if kilitli_bag and r["t"] <= L:
                        kil_f += r["n"]
                    else:
                        acik_f += r["n"]
            n = min(gerek, acik_f, bos)
            if n > 0:
                self.cakisma[(self.ev, y["id"])] += n
                gerek -= n
                if x is not None and x["tur"] == "iade":     # bakım 25 (README İ25-6): iadenin geri aldığı bağsız kapanışın tahsilatı iade borcu olur (son kapatandan)
                    m = n
                    for r in reversed(y["tahsis"]):
                        if m > 0 and r["rev"] and r["n"] > 0 and r["a"]["tur"] == "tahsilat" and not (kilitli_bag and r["t"] <= L):
                            self.yeni_iade[r["a"]["id"]] += min(m, r["n"])
                            m -= min(m, r["n"])
            if kil_f and gerek > 0:
                self.notlar.append({"kaynak": kaynak, "hedef": y["k"], "tutar": min(gerek, kil_f), "tarih": self.simdi})
                self.son_kilitli += min(gerek, kil_f)
                gerek -= min(gerek, kil_f)

    def hedefler(self, link):
        if link.startswith("kart:"):
            kk = self.kartlar.get(link[5:])
            if kk is None:
                return []
            return kk["kalani"] if kk["kapali"] else kk["taksitler"]
        return self.kmap.get(link, [])

    def bagla(self, x, hedefler):
        hed = [y for y in hedefler if y["taraf"] != x["taraf"]]
        for y in hed:                                # 1. bu bağa ayrılmış kısım
            r = self._rez_al(y, x["kalan"])
            if r:
                self._tahsis(x, y, r, False)
                x["bagla"] += r
        for y in hed:                                # 2. hedefin açık (ayrılmamış) kısmı
            n = min(x["kalan"], self.avail(y))
            if n > 0:
                self._tahsis(x, y, n, False)
                x["bagla"] += n
        # bakım 19 (README İ19-6; KULLANICI KS38-3 = A — C13.4 (3) 'bağlar önce'): iadenin bağı hedefin bağsız kapanmış kısmını kart küçülmesinden ÖNCE geri alır (bağsız para
        # sıradaki açık borca — kartın taksitlerine — kayar); kart yalnız artanla küçülür. Bakım 18'e kadar sıra tersti (önce küçülme)
        ayir_once = x["tur"] == "iade"
        if ayir_once:
            self._ayir_iste(hed, x["kalan"], x["kaynak"], x)
        if x["tur"] == "iade":                       # karar (4) / EK-2B 32 (a): faturayı taksitlendiren kart küçülür
            # bakım 15 — S-KLDK-2 = A (README İ15-6): iadenin YAZILDIĞI andaki kilit L (S19 A) varsa, asıl fatura ≤ L ve iade > L → küçülme YOK (kilitten sonra bağlanan tahsilat gibi)
            # bakım 17 — S-K4B3-2 = B (README İ17-2): L iadenin ASIL yazılış kilidi (devrin K kilidine çekmesi değiştirmez) — kilitsiz yazılan iade devirli dosyada da küçültür
            if self.kucultme_of is not None and x.get("kaynak"):
                L_ = self.kucultme_of(x["kaynak"])
            else:
                L_ = self.kilit_of(x["kaynak"]) if (self.kilit_of is not None and x.get("kaynak")) else self.kilit
            for y in hed:
                if L_ is not None and y["tarih"] <= L_ < self.simdi:
                    continue
                for t_ in y["tuketen"]:
                    if x["kalan"] <= 0:
                        break
                    n = self.kart_kucult(t_[0], min(x["kalan"], t_[1]), x)
                    t_[1] -= n
            a = self.arsiv_tuketen.get(x.get("link"))
            if a is not None and not any(y["tuketen"] for y in hed) and not (L_ is not None and a["tarih"] <= L_ < self.simdi):
                # bakım 17 (README İ17-2): devirli dosyada asıl fatura arşivde — arşivin K kuyruğunda onu içine almış devir kartı küçülür (devirsizdeki gibi)
                for t_ in a["tuketen"]:
                    if x["kalan"] <= 0:
                        break
                    n = self.kart_kucult(t_[0], min(x["kalan"], t_[1]), x)
                    t_[1] -= n
        if x["tur"] != "kart_vazgec" and not ayir_once:   # 3. hedefin bağsız kapanmış kısmı (karar (2); kilitte karar (3))
            self._ayir_iste(hed, x["kalan"], x["kaynak"], x)
        for y in hed:
            self._birak(y)

    def bekleyen_bagla(self, link):
        """S55 A (kullanıcı 06.11 12:06; README U3): bağın hedefi doğduğu an (aynı günün bağsız dağılımından ÖNCE) bekleyen taşıyıcılar hedefe bağlanır. Taşıyıcının
        tutarı hedefin açık kısmını aşarsa fazlanın dağılım günü iki okumalı → kâhin susar (U4 b, "S55_FAZLA"); fazla bu günden bağsız dağılır."""
        for x in self.bekleyen.pop(link, []):
            x["bekle"] = False
            self.bagla(x, self.hedefler(link))
            if x["kalan"] > 0:
                self.susulan_ek.append({"kaynak": x["kaynak"], "neden": "S55_FAZLA", "tutar": x["kalan"]})

    def kart_kucult(self, kid, n, x):
        """Karar (4) / 2B-S3 A: kart vadesi en önce gelen AÇIK taksitten küçülür (x: küçülten alacak kalemi)."""
        kk = self.kartlar.get(kid)
        if kk is None:
            return 0
        top = 0
        for o in sorted((o for o in (kk["kalani"] if kk["kapali"] else kk["taksitler"]) if o["kalan"] > 0), key=s2_anahtari):
            if n <= 0:
                break
            m = min(n, o["kalan"])
            self._tahsis(x, o, m, False)
            o["kucultme"] += m
            n -= m
            top += m
        return top

    def kart_indirim(self, kid, bicim, x):
        """Bakım 29 — S-258-7 = A (README İ29-1): taksit indirimi kalanı olan taksitlere eşit ("esit") ya da son taksitten başa doğru ("son"). Kartın kalanını aşan, kuruşu eşit bölünmeyen
        ya da bir taksitin kalanını aşan eşit pay → kâhin susar (kural cari kâhininin)."""
        kk = self.kartlar.get(kid)
        acik = sorted((o for o in kk["taksitler"] if o["kalan"] > 0), key=s2_anahtari) if kk and not kk["kapali"] else []
        n = x["kalan"]
        if n > sum(o["kalan"] for o in acik) or (bicim == "esit" and (n % len(acik) or any(o["kalan"] < n // len(acik) for o in acik))):
            raise AssertionError(f"senaryo hatası: İ29-1 — {kid} kartında {n} indirim ({bicim}) bu kâhinde bölünemiyor; kâhin susar")
        for o in (acik if bicim == "esit" else reversed(acik)):
            m = n // len(acik) if bicim == "esit" else min(x["kalan"], o["kalan"])
            if m:
                self._tahsis(x, o, m, False)
                o["indirim"] = o.get("indirim", 0) + m

    # -- bakım 29 (README İ29-2 … İ29-7): şüpheli kaydının kendi borcu
    def borcu(self, k):
        """Kalemin borcu: taksit kartının kalemi kartın tek borcu (varsa), öbür kalem kendisi."""
        tur, _, kid = (k or "").partition(":")
        return self.kart_borcu.get(kid, "kart:" + kid) if tur in ("kart", "kart_kalani") else k

    def _acik_borc_kalemleri(self, kayit=None):
        """Açık borç kalemleri (kaynak, kalem): kaydın tuttukları, CH'dekiler, başka kayıtların tuttukları — S2 sırasıyla."""
        xs = [(0 if x.get("kayit") == kayit else 2, x) for x in self.supheli if x["kalan"] > 0]
        xs += [(1, y) for y in self.ogeler if y["taraf"] == "b" and y["kalan"] > 0 and not y.get("bekle")]
        return sorted(xs, key=lambda z: s2_anahtari(z[1]) + (z[0],))

    def _sahip_bul(self, tutar, kayit):
        """S-258-120 = A (README İ29-2): tutar Al anında (1) tek borcun açığına, (2) en eski borçların tam toplamına, (3) birkaç borcun tam toplamına eşitse kaydın borcu odur; (4) değilse yok.
        Açık = CH'deki + başka kaydın tuttuğu − başka açık kaydın KENDİ borcu."""
        if self.sahip_hazir is not None:
            return self.sahip_hazir.get(kayit)
        acik = {}
        for _, x in self._acik_borc_kalemleri():
            if x.get("kayit") is None or x["kayit"] in self.sahip:       # eşleşmesi olmayan kayıt tuttuğu borcu sahiplenir
                acik[self.borcu(x["k"])] = acik.get(self.borcu(x["k"]), 0) + x["kalan"]
        for xs in self.sahip.values():
            for b, n in xs:
                acik[b] = acik.get(b, 0) - n
        xs = [(b, n) for b, n in acik.items() if n > 0]                  # S2 sırasıyla (ilk kalemi)
        tek = next(((b, n) for b, n in xs if n == tutar), None)
        if tek:
            return [list(tek)]
        top = 0
        for i, (_, n) in enumerate(xs):
            top += n
            if top == tutar:
                return [list(z) for z in xs[:i + 1]]
        if len(xs) > 20:
            return None
        son = [0] * (len(xs) + 1)
        for i in range(len(xs) - 1, -1, -1):
            son[i] = son[i + 1] + xs[i][1]

        def ara(i, kalan):
            if not kalan:
                return []
            if i == len(xs) or son[i] < kalan:
                return None
            if xs[i][1] <= kalan:
                z = ara(i + 1, kalan - xs[i][1])
                if z is not None:
                    return [list(xs[i])] + z
            return ara(i + 1, kalan)
        return ara(0, tutar)

    def _sahip_dus(self, kayit, n, borc=None):
        """Kaydın kendi borcundan n düşer (borc verilirse önce ondan); biten kaydın borcu boşa çıkar."""
        xs = self.sahip.get(kayit)
        if xs is None:
            return
        for x in sorted(xs, key=lambda z: z[0] != borc):
            m = min(n, x[1])
            x[1] -= m
            n -= m
        self.sahip[kayit] = [x for x in xs if x[1] > 0]
        if not self.sahip[kayit]:
            del self.sahip[kayit]

    def _yer_degis(self, kayit, kaynak, y, n, tutulan):
        """Kayıt, tutmadığı y kaleminin n'sini alır; yerine tuttuğu (ayrılmamış) kalemlerden en sonuncusunu bırakır: y CH'deyse CH'ye, başka kayıttaysa o kayda."""
        if kaynak == 1:
            self._tuket(y, n)
        else:
            y["kalan"] -= n
        for x in reversed(tutulan):
            if n <= 0:
                break
            m = min(n, x["kalan"] - x.get("ayrilan", 0))
            if m <= 0:
                continue
            x["kalan"] -= m
            n -= m
            if kaynak != 1:
                self.supheli.append({a: x[a] for a in ("k", "tur", "tarih", "vade", "sira")} | {"kalan": m, "kayit": y["kayit"]})
                continue
            eski = next((o for o in self.kmap.get(x["k"], []) if o["taraf"] == "b" and o["vade"] == x["vade"] and o["sira"] == tuple(x["sira"])), None)
            if eski is not None:
                eski["kalan"] += m
                eski["tutar"] = max(eski["tutar"], eski["kalan"])      # devirden gelen kalem K'deki kalanıyla doğar
            else:
                self.ekle(x["k"], x["tur"], "b", m, x["tarih"], x["vade"], x["sira"])
        if n:
            raise AssertionError("kâhin hatası: İ29-2 — kaydın bırakacağı kalem yetmedi")

    def degersiz_kapat(self, tutar, kayit, olay_seq, deg_borc):
        """S-258-120, -112, -104 = A (README İ29-2, İ29-7): Değersiz, saklanan dağılımdan (deg_borc); yazılış anında kaydın KENDİ borcundan; kendi borcu yoksa tuttuğu en eski borçlardan
        (başka kaydın kendi borcu hariç). Kalem sırası S2. Dağılım tutmuyorsa kalanı kaydın tuttuklarından."""
        tutulan = sorted((x for x in self.supheli if x.get("kayit") == kayit and x["kalan"] > 0), key=s2_anahtari)
        adaylar = self._acik_borc_kalemleri(kayit)
        if deg_borc is not None:
            sinir = {b: n for b, n in deg_borc}
        elif kayit in self.sahip:
            sinir = {b: n for b, n in self.sahip[kayit]}
        else:
            acik = defaultdict(int)
            for _, x in adaylar:
                acik[self.borcu(x["k"])] += x["kalan"]
            for kk, xs in self.sahip.items():
                for b, n in xs:
                    acik[b] -= n
            sinir = defaultdict(int)
            for x in tutulan:
                sinir[self.borcu(x["k"])] += x["kalan"]
            sinir = {b: min(n, max(acik[b], 0)) for b, n in sinir.items()}
            for b, n in acik.items():
                if sum(sinir.values()) < tutar and n > sinir.get(b, 0):
                    sinir[b] = sinir.get(b, 0) + min(n - sinir.get(b, 0), tutar - sum(sinir.values()))
        secilen, kalan = [], tutar
        for tam in (False, True):                     # True: dağılım tutmadıysa kaydın tuttuğu en eskilerden
            for src, x in adaylar:
                b = self.borcu(x["k"])
                n = min(kalan, x["kalan"] - x.get("ayrilan", 0), sinir.get(b, 0) if not tam else (kalan if src == 0 else 0))
                if n > 0:
                    x["ayrilan"] = x.get("ayrilan", 0) + n
                    kalan -= n
                    secilen.append((src, x, n))
                    if not tam:
                        sinir[b] -= n
        for src, x, n in secilen:
            if src:
                self._yer_degis(kayit, src, x, n, tutulan)
        for src, x, n in secilen:
            x.pop("ayrilan", None)
            if src:
                x = {a: x[a] for a in ("k", "tur", "tarih", "vade", "sira")} | {"kalan": n, "kayit": kayit}
                self.supheli.append(x)
            x["kalan"] -= n
            x["degersiz"] = x.get("degersiz", 0) + n
            self.deg_dagilim.setdefault(olay_seq, []).append((x["k"], n))
            self._sahip_dus(kayit, n, self.borcu(x["k"]))
        self.net()

    def cikan_borcu_al(self, kayit):
        """S-258-112 = A yorumu (README İ29-5): çıkarılan kaydın kendi borcunu başka açık kayıt tutuyorsa yer değişir."""
        for b, n in [tuple(x) for x in self.sahip.get(kayit, [])]:
            eksik = n - sum(x["kalan"] for src, x in self._acik_borc_kalemleri(kayit) if src < 2 and self.borcu(x["k"]) == b)
            for src, x in self._acik_borc_kalemleri(kayit):
                m = min(eksik, x["kalan"])
                if src == 2 and m > 0 and self.borcu(x["k"]) == b:
                    self._yer_degis(kayit, 2, x, m, [y for y in sorted(self.supheli, key=s2_anahtari) if y.get("kayit") == kayit and y["kalan"] > 0 and self.borcu(y["k"]) != b])
                    self.supheli.append({a: x[a] for a in ("k", "tur", "tarih", "vade", "sira")} | {"kalan": m, "kayit": kayit})
                    eksik -= m
        self.sahip.pop(kayit, None)

    def mahsup(self, k1, k2, tut, kaynak=None, sira=(1, 0, 0)):   # F-16: iki faturanın karşılıklı kapanması (bağ; karar (2))
        # bakım 16 — S-KS35-6 = A + M2 (README İ16-13): devirli dosyada belgesi arşivde K'de bağsız (kilitli) kapanmış Mahsup Et — devirsizdeki kesilen aynen (öğesi
        # olmayan belgenin tarafı ve K'deki kilitli bağsız tahsisi Dosya._i16_13_harita'dan)
        for km, kp in ((k1, k2), (k2, k1)):
            ak = self.arsiv_kesilen.get((kaynak, km))
            if ak is None or self.kmap.get(km) or tut <= 0:
                continue
            taraf, kil = ak
            ilk = min(tut, kil)
            for o_ in self.kmap.get(kp, []):
                if o_["taraf"] == taraf or tut <= 0 or kil <= 0:
                    continue
                n = min(tut, kil, o_["rez_by"].get(self.ev, 0) + self.avail(o_))
                if n > 0:
                    self._rez_al(o_, n)
                    z = self.ekle("mahsup:" + str(kaynak), "mahsup_kesilen", taraf, n, self.simdi, None, sira, kaynak=kaynak)
                    self._tahsis(z, o_, n, False)
                    self.ekle("mahsup:" + str(kaynak), "mahsup_kesilen", o_["taraf"], n, self.simdi, None, sira, kaynak=kaynak)
                    tut -= n
                    kil -= n
                self._birak(o_)
            if ilk:
                self.notlar.append({"kaynak": kaynak, "hedef": km, "tutar": ilk, "tarih": self.simdi})
        for x in self.kmap.get(k1, []):
            for y in self.kmap.get(k2, []):
                if x["taraf"] == y["taraf"] or tut <= 0:
                    continue
                cx, cy = x["rez_by"].get(self.ev, 0) + self.avail(x), y["rez_by"].get(self.ev, 0) + self.avail(y)
                n = min(tut, cx, cy)
                if n > 0:
                    self._rez_al(x, n)
                    self._rez_al(y, n)
                    self._tahsis(x, y, n, False)
                    tut -= n
                if tut > 0:
                    self._ayir_iste([x], tut, kaynak)
                    kx = self.son_kilitli
                    self._ayir_iste([y], tut, kaynak)
                    ky = self.son_kilitli
                    # bakım 15 — S-K3-1 = A (KULLANICI; README İ15-7): kilitten SONRA yazılmış Mahsup Et'in bir belgesi kilit anında bağsız kapanmışsa (karar (3) — geri alınmaz) Mahsup Et
                    # ÖBÜR belgeyi yine kapatır; kapanmış belgenin kesilen kısmı bağsız tahsilat / ödeme gibi kendi gününde en eski açık karşı kaleme gider (S2)
                    # bakım 16 — S-KS35-6 = A (KULLANICI; README İ16-13): İKİ YÖN (satış yönüyle simetrik) — kilitte bağsız kapanmış ALIŞ faturasının kesilen kısmı da bağsız ödeme
                    # gibi kendi gününde en eski açık ödenecek kaleme gider; açık ödenecek yoksa borç yönlü kalem (Verilen Avans) olarak açık kalır, tarihi Mahsup Et günü (gecikmişte
                    # sayılıp sayılmadığı İKİ OKUMA — rapor susar, Model.rapor)
                    for s_, o_, ks in ((x, y, kx), (y, x, ky)):
                        n = min(tut, ks, o_["rez_by"].get(self.ev, 0) + self.avail(o_))
                        if n > 0:
                            self._rez_al(o_, n)
                            z = self.ekle("mahsup:" + str(kaynak), "mahsup_kesilen", s_["taraf"], n, self.simdi, None, sira, kaynak=kaynak)
                            self._tahsis(z, o_, n, False)
                            self.ekle("mahsup:" + str(kaynak), "mahsup_kesilen", o_["taraf"], n, self.simdi, None, sira, kaynak=kaynak)
                            tut -= n
                self._birak(x)
                self._birak(y)

    def kart_ac(self, kid, kt, tarih, sira, onceden=0):
        """M1e: kart tutarı kadar alttaki kalemi TÜKETİR (fatura kartı → o fatura, bağ gibi; Carinin Mevcut Borcu → açık borçlar S2
        sırasıyla); her taksit kendi vadesiyle borç kalemi. Karar (4): kart alttaki borçtan büyük kalmaz — fark en erken taksitlerden düşer."""
        T, kalan = kt["toplam"], kt["toplam"]
        tuketen = kt["kaynak"] in ("fatura", "mevcut_borc")
        if kt["kaynak"] == "fatura":
            hedef = [y for y in self.kmap.get("fatura:" + kt["fatura"], []) if y["taraf"] == "b"]
            for y in hedef:
                r = self._rez_al(y, kalan)
                if r:
                    self._tuket(y, r, kid)
                    kalan -= r
            for y in hedef:
                n = min(kalan, self.avail(y))
                if n > 0:
                    self._tuket(y, n, kid)
                    kalan -= n
            if kalan:
                self._ayir_iste(hedef, kalan, kid)
            for y in hedef:
                self._birak(y)
        elif kt["kaynak"] == "mevcut_borc":
            secim = None
            acik_b = [y for y in self.acik("b") if not y["kart"] and not y.get("bekle")]
            if not self.fifo and sum(y["kalan"] for y in acik_b) > T:
                # bakım 13 — S110 / S120 = A (README Ü21): açık borç kart tutarından fazla → karta eşit TEK elle borç; yoksa yalnız ELLE borçlar (Borç Yaz) eskiden yeniye,
                # faturalar kendi vadesiyle ayrı. Kâhin SUSAR: karta eşit birden çok elle kalem, fatura / Borç Yaz dışı borç kalemi, elle borçlar kart tutarından az
                elle = [y for y in acik_b if y["tur"] == "borc_yaz"]
                esit = [y for y in elle if y["kalan"] == T]
                if len(esit) > 1:
                    raise AssertionError("senaryo hatası: S120 (d) — karta eşit birden çok elle borç; kâhin susar (README bakım 13 Ü21, KULLANICIYA SORULMALI 2)")
                if esit:
                    secim = esit
                else:
                    if any(y["tur"] not in ("fatura", "borc_yaz") for y in acik_b):
                        raise AssertionError("senaryo hatası: S120 — açık borçta fatura ve Borç Yaz dışında kalem var ('elle borç' mu); kâhin susar (README bakım 13 Ü21, "
                                             "KULLANICIYA SORULMALI 2)")
                    secim = sorted(elle, key=lambda y: (y["tarih"], y["sira"]))
                    if sum(y["kalan"] for y in elle) < T:
                        # bakım 14 — S200 = A (README İ1): elle borçlar kart tutarından az → ÖNCE bütün elle borçlar, EKSİK kısım faturalardan — faturaların sırası
                        # kitabın M1e'si (açık borçlar S2 sırasıyla); kart tutarı değişmez (bakım 13'ün "KULLANICIYA SORULMALI 1" susması kalktı)
                        secim = secim + [y for y in acik_b if y["tur"] == "fatura"]
            for ayrilmis in (False, True):           # önce ayrılmamış kısım (README soru 5)
                for y in (secim if secim is not None else self.acik("b")):
                    if y["kart"] or kalan <= 0 or y.get("bekle"):
                        continue
                    n = min(kalan, y["kalan"] if ayrilmis else self.avail(y))
                    if n > 0:
                        self._tuket(y, n, kid)
                        kalan -= n
        taksitler, kalan_p = [], onceden
        for j, x in sorted(enumerate(kt["taksitler"]), key=lambda jx: (jx[1]["vade"], jx[0])):
            tut = x["tutar"]
            d = min(kalan_p, tut)                     # KG-5 A: Excel kartında önceden ödenen (maddesiz) ilk taksitlerden düşer
            kalan_p -= d
            if tut - d:
                taksitler.append(self.ekle("kart:" + kid, "taksit", "b", tut - d, tarih, x["vade"], (sira[0], sira[1], j), kart=kid))
        eksik = kalan if tuketen else 0
        for o in taksitler:                           # karar (4): kart küçülür (kart_fark kalemi YOK)
            if eksik <= 0:
                break
            m = min(eksik, o["kalan"])
            o["kalan"] -= m
            o["kucultme"] += m
            eksik -= m
        self.kartlar[kid] = {"taksitler": taksitler, "kapali": False, "kalani": [], "kaynak": kt["kaynak"], "tuketilen": T - kalan if tuketen else None}
        borclar = {"fatura:" + kt["fatura"]} if kt["kaynak"] == "fatura" else {self.borcu(y["k"]) for y in self.ogeler if any(k_ == kid and n_ for k_, n_ in y["tuketen"])}
        if len(borclar) == 1:
            self.kart_borcu[kid] = borclar.pop()     # bakım 29 — S-258-112 = A yorumu (README İ29-2): taksite bölünen borç aynı borçtur
        self.bekleyen_bagla("kart:" + kid)            # S55 A: kartı bekleyen kart tahsilatları kartın doğduğu gün
        self.net()

    def devir_karti(self, kid, kt):
        """Devirle gelen kart: K'deki açık taksitleri (kendi vade ve sırasıyla)."""
        tak = [self.ekle("kart:" + kid, "taksit", "b", x["kalan"], x["tarih"], x["vade"], x["sira"], kart=kid)
               for x in kt.get("acik_taksitler", [])]
        # K-D 3 (README KD3-9, BM-5): kapalılık ARŞİVDEN (K'de kapalı kart); yeni yılda yapılan Kartı Kapat (gecişte `kapama` olayı) kendi gününde kapatır — önceden
        # yeni yıl kapanışı yükleme anında "kapalı" sayılıyor, kapanış olayı hiçbir şey yapmıyordu (devirli ≠ devirsiz)
        self.kartlar[kid] = {"taksitler": tak, "kapali": bool(kt.get("kapali")) and not kt.get("kapama"), "kalani": [], "kaynak": "devir", "tuketilen": None}
        return sum(x["kalan"] for x in kt.get("acik_taksitler", []))

    def kart_kapat(self, kid, tarih, sira):           # M1d / karar (6)
        kk = self.kartlar.get(kid)
        if kk is None or kk["kapali"]:
            return
        top, once, ilk = 0, [], None
        for o in sorted(kk["taksitler"], key=s2_anahtari):
            if o["kalan"] > 0:
                if o["vade"] < tarih:
                    # bakım 14 — S220 = A (README İ8): kapanıştan ÖNCE vadesi geçmiş kalan KENDİ vadesinde (ve belge / giriş sırasıyla) kart kalanı kalemi
                    once.append((o["kalan"], o["tarih"], o["vade"], o["sira"]))
                else:
                    top += o["kalan"]                 # S205 = A / M1d: vadesi gelmemiş kalan TEK kalem, vadesi kapanış günü (ertesi günden gecikmiş)
                    ilk = ilk or (o["tarih"], o["sira"])
                self._tuket(o, o["kalan"])
        kk["kapali"] = True
        for n, t_, v_, s_ in once:
            kk["kalani"].append(self.ekle("kart_kalani:" + kid, "kart_kalani", "b", n, t_, v_, s_))
        if top:
            # K-D 3 — S-SUR-2 = A (KULLANICI KARARI 27.11 16:16; README KD3-2): tek kalemin BELGE tarihi kartın KENDİ günü (taksitlerin belge tarihi) ve sırası kalanı oluşturan
            # ilk taksitinki — kaynak belgeye bağlı; vade kapanış günü (S220 = A / S205) AYNEN
            kk["kalani"].append(self.ekle("kart_kalani:" + kid, "kart_kalani", "b", top, ilk[0], tarih, ilk[1]))
        self.net()

    def supheliye(self, tutar, tarih, sira, kayit=None):   # J-01 (M13): kapama gibi; vadesi ilk gelenden şüpheli kuyruğuna
        kalan = tutar
        if kayit is not None:
            xs = self._sahip_bul(tutar, kayit)       # bakım 29 (README İ29-2); beklerken kayıt yine en eskiyi tutar (İ29-3)
            self.sahip_log[kayit] = copy.deepcopy(xs)
            if xs is not None:
                self.sahip[kayit] = copy.deepcopy(xs)
        for ayrilmis in (False, True):               # önce ayrılmamış kısım (README soru 5)
            for y in self.acik("b"):
                if kalan <= 0:
                    break
                if y.get("bekle"):                    # S55: hedefini bekleyen borç yönlü taşıyıcı (ödeme) şüpheliye taşınmaz
                    continue
                n = min(kalan, y["kalan"] if ayrilmis else self.avail(y))
                if n <= 0:
                    continue
                self._tuket(y, n)
                self.supheli.append({"k": y["k"], "tur": y["tur"], "tarih": y["tarih"], "vade": y["vade"], "sira": y["sira"], "kalan": n,
                                     "kayit": kayit})
                kalan -= n
        if kalan:
            self.ekle("supheli_fazla", "supheli_fazla", "a", kalan, tarih, tarih, sira)
            self.net()

    def s14_olc(self, tid, hedef, tut):
        """S14 (README Y2) + S25 (a) A (README Z5): tahsilat anında bağlı faturanın şüpheli kuyruğundaki kalemleri (kayıt başına, en eski kayıt önce) ve CH'deki
        kısmı (bağın kapatabildiği: açık + bağsız kapanmış, karar (2)). Fatura iki hesapta duruyor ve tahsilat ikisinin toplamından küçükse ÖNCE şüpheli kısım
        (Dosya._s14_plani) — bakım 4'ün "S14_KISMI" susması kalktı."""
        olc = [(x.get("kayit"), x["kalan"]) for x in sorted(self.supheli, key=s2_anahtari) if x["k"] == hedef and x["kalan"] > 0]
        pch = sum(o["kalan"] + sum(r["n"] for r in o["tahsis"] if r["rev"]) for o in self.kmap.get(hedef, []) if o["taraf"] == "b")
        self.s14_olcum[tid] = {"olc": olc, "ch": pch, "tutar": tut}

    def s14_fifo_olc(self, tid, hedef):
        """S168 (README bakım 12 Ş14): kararın örneğindeki tek kuyruk görünümü — açık şüpheli tutar R açık borç kalemlerine S2 sırasıyla en eskiden dağılır; bağlı faturanın payı."""
        if self.R < 0:
            self.s14_fifo[tid] = self.s14_fifo_belge[tid] = None
            return
        for anahtar_, hedef_dict in ((s2_anahtari, self.s14_fifo), (lambda y: (y["tarih"], y["sira"]), self.s14_fifo_belge)):
            kalan, pay = self.R, 0
            for y in sorted((y for y in self.ogeler if y["taraf"] == "b" and y["kalan"] > 0), key=anahtar_):
                n = min(kalan, y["kalan"])
                kalan -= n
                if y["k"] == hedef:
                    pay += n
                if kalan <= 0:
                    break
            hedef_dict[tid] = pay if kalan == 0 else None

    def supheli_kapat(self, tutar=None, kayit=None, hedef=None, degersiz=False, olay_seq=None):  # J-03 / K3 / J-05 (değersiz): o kaydın kalemlerini kapatır (S14: hedef önce)
        for x in sorted((x for x in self.supheli if kayit is None or x.get("kayit") == kayit), key=lambda x: (x["k"] != hedef,) + s2_anahtari(x)):
            if tutar is not None and tutar <= 0:
                break
            n = x["kalan"] if tutar is None else min(tutar, x["kalan"])
            x["kalan"] -= n
            if degersiz and n:
                self.deg_dagilim.setdefault(olay_seq, []).append((x["k"], n))   # bakım 23 (README İ23-12): Değersiz Alacak'ın kalemlere dağılımı
                x["degersiz"] = x.get("degersiz", 0) + n   # bakım 14 (README İ4): Değersiz yazılan şüpheli kısım — Açık Faturalar'da S213 susması
            if kayit is not None:
                self._sahip_dus(kayit, n, self.borcu(x["k"]) if x["k"] == hedef else None)      # bakım 29 (README İ29-2)
            if tutar is not None:
                tutar -= n

    def supheliden_don(self, tutar, tarih, sira, kayit=None):   # J-06 (M13): kalemler KENDİ vadeleriyle CH kuyruğuna döner
        top = 0
        for x in sorted((x for x in self.supheli if kayit is None or x.get("kayit") == kayit), key=s2_anahtari):
            if x["kalan"] > 0:
                self.ekle(x["k"], x["tur"], "b", x["kalan"], x["tarih"], x["vade"], x["sira"])
                top += x["kalan"]
                x["kalan"] = 0
        if tutar != top:
            self.ekle("supheli_fark", "supheli_fark", "b" if tutar > top else "a", abs(tutar - top), tarih, tarih, sira)
        self.net()

    def acik_ogeler(self):
        return sorted((o for o in self.ogeler if o["kalan"] > 0), key=lambda o: (o["taraf"],) + s2_anahtari(o))


# ------------------------------------------------------------------------------------------------ veri dosyası
class Fis:
    """Saklanan fiş (Ç2): değiştirilemez; düzeltmesi ters fişle (R-03)."""

    def __init__(self, id, tarih, sinif, seq, tur, satirlar, ek=None, kaynak=None):
        self.id, self.tarih, self.sinif, self.seq, self.tur, self.satirlar = id, tarih, sinif, seq, tur, satirlar
        self.ek, self.kaynak, self.ters = ek or {}, kaynak, None
        madde_kur(id, tarih, sinif, seq, id, tur, satirlar)   # denge denetimi (G-6)

    def madde(self):
        m = madde_kur(self.id, self.tarih, self.sinif, self.seq, self.kaynak or self.id, self.tur, self.satirlar, dict(self.ek, fis=True))
        kdv_etiketle(m.satirlar, self.tarih)
        return m


class Sayac:
    def __init__(self):
        self.n = 0

    def __call__(self):
        self.n += 1
        return self.n


class Dosya:
    def __init__(self, tanim, kurallar, sayac, ad="canli", defter_turu="bilanco"):
        self.tanim, self.k, self.sayac, self.ad, self.defter_turu = tanim, kurallar, sayac, ad, defter_turu
        self.kaynaklar, self.fisler = {}, []
        self.kilit = None
        self.kilit_gunleri = []               # bakım 25 (README İ25-1): geri alınmamış kilit günleri, artan
        self.donmus, self.donmus_sinir, self.donmus_kural = None, None, None
        self.kural_farki_fisi = None
        self.gecis_gunu = None                # bakım 13 (A2, Ü5): kural geçiş günü = göçteki (ilk) 2.4.9 kilidinin tarihi; yoksa geçiş yok
        self.guncelleme_bekliyor = False      # bakım 13 (Ü6): senaryoda göç var ve henüz gelmedi → 2.4.9 programı (üç kural eski yön)
        self.s168_sus = {}                    # S168 (README bakım 12 Ş14): tahsilat → {cari, tarih, pay_m13, pay_tek_kuyruk} — iki görünüm ayrışıyor, kâhin SUSAR (kabul / ret aynı)
        self.degerlenen = {}                  # yıl → (N-01 tarihi, devir kimliği): dönem sonu değerlemesi yapılmış yıllar
        self.ust = None
        self.arsiv = False
        self.kdv_ihlal = []                   # EK-1 §4 (10): mahsuptan hemen sonra dönemi o ay olan 191 / 391 ≠ 0
        self.sozler = []                      # S52 A (README W12): Ödeme Sözü kayıtları {cari, tarih, soz_tarihi} — defter olayı DEĞİL (G-5)
        self.devir_birim, self._bilinen_birim = {}, {}      # bakım 25 (README İ25-7): devirle gelen / son değerlemede bilinen birim fiyatlar
        self.taban = None                     # K-D BM§2 (5)–(6) (README KD9, KD10): devirle doğan yeni yıl dosyasının devir tabanı K (≤ K madde / yazım yok)
        self.st21 = {}                        # K-D 2 S-T2-1 = B (README KD2-1): devir kimliği → (arşiv dosyası, K) — devir satırları ayrılmış K durumuyla (paylaşılan başvuru)
        self.deg_pay, self.deg_birikim = {}, {}   # bakım 23 — S-MMI-5 = A (README İ23-12): Değersiz olayı → KDV payı; fatura → [işaretli birikimli W, birikimli P]
        self._g = None
        self._m = None
        self._kq = {}

    def kopya(self):
        onbellek = (self._g, self._m, self._kq, self.st21)
        self._g = self._m = None
        self._kq = {}
        self.st21 = {}
        try:
            d = copy.deepcopy(self)
        finally:
            self._g, self._m, self._kq, self.st21 = onbellek
        d.sayac = self.sayac
        d.tanim = self.tanim
        d.st21 = dict(self.st21)                     # arşiv dosyaları kopyalanmaz, paylaşılır
        return d

    def degisti(self):
        self._g = None
        self._m = None
        self._kq = {}

    # -- türetme
    def gecis(self):
        """Türetme. S14 A (README Y2): bağlı çekin 128 / 120 ayrımı tahsilat anındaki şüpheli kuyruğuna bağlıdır; kuyruk türetmeden kurulur → plan
        yakınsayana kadar yeniden türetilir (önceki olaylar sonrakini etkiler, tersi değil)."""
        if self._g is None:
            plan = {}
            for _ in range(40):
                self._g, self._m, self._kq = Gecis(self, s14=plan).kos(), None, {}
                yeni = self._s14_plani()
                if yeni == plan:
                    break
                plan = yeni
            else:
                raise AssertionError("S14 planı yakınsamadı")
            pay = self._degersiz_paylari()
            if pay != self.deg_pay:                   # pay yalnız 191 / 659 / 644 satırını değiştirir; 120 / 128 ve kuyruk aynı → tek yeniden türetme yeter
                self.deg_pay = pay
                self._g, self._m, self._kq = Gecis(self, s14=plan).kos(), None, {}
        return self._g

    def havuz(self):
        """Bakım 23: bu dosyanın ve bağlı arşivlerin kayıtları (kimliğe göre; dosyanınki öncelikli) — devirli = devirsiz ölçüleri için."""
        out = {}
        for a, _ in self.st21.values():
            out.update(a.havuz())
        out.update(self.kaynaklar)
        return out

    def _degersiz_paylari(self):
        """Bakım 23 — S-MMI-5 = A (README İ23-12; EK-3 §B3): kutusu işaretli her Değersiz Alacak'ın KDV payı. W kalemlere şüpheli kuyruğunun sırasıyla dağılır (M13); pay yalnız fatura
        kalemlerinden: P_n = yuvarla(birikimli W × beyan edilen KDV ÷ cariye yazılan tutar) − önceki paylar (tevkifat ve bağlı satıştan iade düşülmüş). Faturasız kalem 0. Devirden gelen
        kalemin faturası ve önceki payları arşivden."""
        birikim = {}
        for a, _ in self.st21.values():
            a.gecis()
            birikim.update({f: list(x) for f, x in a.deg_birikim.items()})
        olaylar = sorted((k for k in self.kaynaklar.values() if k.tur == "degersiz_yaz" and k.durum == "aktif" and k.v.get("kdv_payi")), key=lambda k: (k.tarih, k.seq))
        paylar = {}
        hav = self.havuz() if olaylar else {}
        for k in olaylar:
            paylar[k.id] = 0
            for kalem, n in self.kuyruk(k.v["cari"], "9999-12-31").deg_dagilim.get(k.seq, []):
                f = self._kalem_faturasi(kalem, hav)
                if f is None:
                    continue
                if f.tur != "satis_faturasi":
                    raise AssertionError(f"senaryo hatası: İ23-12 — KDV payı {f.tur} ({f.id}) kaleminde; serbest meslekte kutu kapalı (EK-3 B2) — kâhin susar")
                iade = [x for x in hav.values() if x.tur == "satis_iade_faturasi" and x.durum == "aktif" and x.v.get("asil_fatura") == f.id and x.tarih <= k.tarih]
                kdv = f.v.get("K", 0) - f.v.get("T", 0) - sum(x.v.get("K", 0) for x in iade)
                tutar = f.v["M"] + f.v.get("K", 0) - f.v.get("T", 0) - sum(x.v["M"] + x.v.get("K", 0) for x in iade)
                b = birikim.setdefault(f.id, [0, 0])
                b[0] += n
                if tutar <= 0 or b[0] > tutar:
                    raise AssertionError(f"senaryo hatası: İ23-12 — {f.id}: değersiz yazılan {b[0]} faturanın iade düşülmüş tutarını ({tutar}) aşıyor; kâhin susar")
                P = yuvarla(Fraction(b[0] * kdv, tutar)) - b[1]
                b[1] += P
                paylar[k.id] += P
        self.deg_birikim = birikim
        return paylar

    def _kalem_faturasi(self, kalem, hav):
        """Şüpheli kaleminin faturası: "fatura:F" ya da faturanın KENDİ taksit kartı; Borç Yaz, açılış, faturasız kart … → None (pay 0). Mevcut Borç kartının
        içindeki fatura da pay 0 (bakım 24, README İ24-4; bakım 23'te kâhin susuyordu)."""
        tur, _, kid = (kalem or "").partition(":")
        if tur == "fatura":
            return hav.get(kid)
        if tur in ("kart", "kart_kalani"):
            kt = hav.get(kid)
            if kt is not None and kt.v.get("kaynak") == "mevcut_borc":
                return None
            if kt is not None and kt.v.get("kaynak") == "fatura":
                return hav.get(kt.v.get("fatura"))
        return None

    def iptal_askida(self, t):
        """Bakım 23 — S-255-2 = A (README İ23-4): iptali deftere yazılmış faturaların t günü defterde duran cari tutarı {(CH, cari): borç − alacak} — cari görünümünde yok."""
        out = defaultdict(int)
        if t is None or not any(k.iptal for k in self.kaynaklar.values()):
            return out
        for m in self.maddeler():
            if m.tarih > t:
                break
            if m.ek.get("iptal_izi"):
                for s in m.satirlar:
                    if s["c"]:
                        out[(s["h"], s["c"])] += s["b"] - s["a"]
        return out

    def cari_bakiyeler(self, t=None):
        """Bakım 23 (README İ23-4): cari görünümünün bakiyeleri = defter − askıdaki iptaller."""
        bal = dict(self.bakiyeler(t))
        for x, v in self.iptal_askida(t).items():
            bal[x] = bal.get(x, 0) - v
        return bal

    def _s14_plani(self):
        """S14 + S25 (a) A (README Z5): bağlı tahsilat ÖNCE faturanın şüpheli kısmını (128, kayıt başına) düşer; kalan 120 (Gecis._s14_dus)."""
        plan = {}
        self.s168_sus = {}
        for (tarih, _, c, tid, _h, tut) in self._g.s14_aday:
            olcum = self.kuyruk(c, tarih).s14_olcum.get(tid, {})
            # S168 = B (README bakım 12 Ş14): pay kâhinin TYK'sinden (M13 — girdinin KAPSAM'ı); kararın örneğindeki tek kuyruk görünümü başka pay veriyorsa kâhin SUSAR —
            # kabul / ret iki görünümde aynıysa (Model._s181_sinir) yalnız carinin 120 / 128 ayrımı: `susmalar` (sürücü o carinin ayrımını karşılaştırmaz)
            pk = min(tut, sum(n for _, n in olcum.get("olc", [])))
            qf = self.kuyruk(c, tarih, fifo=True)
            pf, pfb = qf.s14_fifo.get(tid), qf.s14_fifo_belge.get(tid)
            # bakım 13 — S192 = A (README Ü12, Ü13): kararın örneği sınıfında pay TEK KUYRUK görünümünden; (i) vade ↔ belge sırası farklı pay, (ii) Şüpheliden Çıkar,
            # (iii) şüpheli açıkken alttaki kalemi tüketen taksit kartı → bakım 12'nin susması sürer (M13 değeri + susmalar / kabul-ret ayrışırsa senaryo hatası)
            ozel = pf is None or pfb != pf or self.s192_ozel(c, tarih)
            if ozel and (pf is None or min(tut, pf) != pk):
                self.s168_sus[tid] = {"cari": c, "tarih": tarih, "pay_m13": pk, "pay_tek_kuyruk": None if pf is None else min(tut, pf)}
            pay = pk if ozel else min(tut, pf)
            kalan, p = pay, []                        # S25 (a) A: önce şüpheli kısım
            for kayit, n in olcum.get("olc", []):
                m = min(n, kalan)
                if m > 0:
                    p.append((kayit, m))
                    kalan -= m
            ek = pay - min(pay, sum(n for _, n in olcum.get("olc", [])))
            if ek > 0:
                p.append((None, ek))                  # S192: M13 kayıt payını aşan tek kuyruk payı — açık kayıtlardan en eskisi önce (Gecis._s14_dus)
            if p:
                plan[tid] = p
        return plan

    def eski_mahsup_aylari(self):
        """Bakım 13 — B-6 (README Ü6): güncellemeden ÖNCE yazılmış, ters kaydedilmemiş KDV mahsuplarının ayları."""
        return {f.ek["ay"] for f in self.fisler if f.tur == "kdv_mahsup" and f.ek.get("guncelleme_oncesi") and f.ters is None}

    def aktif_kf(self):
        """Bakım 13 — S197 = B (README Ü15): ters kaydedilen Kural Farkı Düzeltme Fişi farkı düzeltmiş SAYILMAZ (fark yeniden açılır)."""
        if self.kural_farki_fisi is None:
            return None
        f = next((x for x in self.fisler if x.id == self.kural_farki_fisi), None)
        return None if (f is not None and f.ters is not None) else self.kural_farki_fisi

    def s192_ozel(self, c, tarih):
        """Bakım 13 — S192 (README Ü13 (ii), (iii)): tek kuyruğun ne dediği kâhinin kitabından kurulamayan sınıflar — tahsilattan önce Şüpheliden Çıkar ya da şüpheli
        kaydından sonra açılmış, alttaki kalemi tüketen taksit kartı."""
        g = self._g
        if any(k.tur == "supheliden_cikar" and k.durum == "aktif" and k.v.get("cari") == c and k.tarih <= tarih for k in self.kaynaklar.values()):
            return True
        ilk = min((r["tarih"] for r in g.supheli.get(c, [])), default=None)
        return ilk is not None and any(kt["cari"] == c and kt.get("ilk_kaynak", kt["kaynak"]) in ("fatura", "mevcut_borc") and ilk <= kt["tarih"] <= tarih
                                       for kt in g.kart.values())

    def s192_ayrisma(self, c, t):
        """Bakım 13 — S192 / A7 s42 (README Ü14): kalem başına (CH kalanı, şüpheli kalanı) tek kuyruk görünümü ile M13 ayrışıyor mu."""
        if not self.gecis().supheli.get(c):
            return False
        q, qf = self.kuyruk(c, t), self.kuyruk(c, t, fifo=True)
        m13, tek = defaultdict(lambda: [0, 0]), defaultdict(lambda: [0, 0])
        for y in q.ogeler:
            if y["kalan"] > 0:
                m13[(y["k"], y["taraf"])][0] += y["kalan"]
        for x in q.supheli:
            if x["kalan"] > 0:
                m13[(x["k"], "b")][1] += x["kalan"]
        if qf.R < 0:
            return True
        R = qf.R
        for y in sorted((y for y in qf.ogeler if y["taraf"] == "b" and y["kalan"] > 0), key=s2_anahtari):
            n = min(R, y["kalan"])
            R -= n
            tek[(y["k"], "b")][1] += n
            tek[(y["k"], "b")][0] += y["kalan"] - n
        for y in qf.ogeler:
            if y["taraf"] == "a" and y["kalan"] > 0:
                tek[(y["k"], "a")][0] += y["kalan"]
        if R > 0:
            return True
        return {k: v for k, v in m13.items() if any(v)} != {k: v for k, v in tek.items() if any(v)}

    def etkin_kilit(self, kid):
        """S19 A (README Y11): S11 / R3 kararının kilidi = kaydın YAZILDIĞI andaki kilit (bir kez; sonradan ilerleyen kilit değiştirmez). Kilit
        kaldırılırsa kural o dönem için kalkar (EK-2B 28) → güncel kilitle en küçüğü."""
        k = self.kaynaklar.get(kid)
        L = k.kilit if k is not None else self.kilit
        if L is None or self.kilit is None:
            return None
        return min(L, self.kilit)

    def kilit_gunu_ekle(self, gun_):
        self.kilit_gunleri = sorted(set(self.kilit_gunleri) | {gun_})

    def bag_kilidi(self, gun_):
        """Bakım 25 — S-T4-1-K-İ = A (KULLANICI; README İ25-1): Kapatılacak Fatura / kart tahsilatı bağının sınırı = bağın gününden önceki SON kilit günü. İleri alma eski günü
        kaldırmaz; geri alma yalnız yeni günü bırakır (S-K32-TEYIT = A, S-P1B2-2 = A); kaldırılan kilitte sınır yok (EK-2B 28)."""
        if self.kilit is None:
            return None
        return max((g for g in self.kilit_gunleri if g < gun_), default=None)

    def kf_adimlari(self, hedef):
        """Bakım 17 — S-DKK4A-1 = A (KULLANICI; README İ17-10; dil eki §4 (c)): Kural Farkı Düzeltme'nin önerdiği ADIM DİZİSİ — TEK kural, kilidin ŞİMDİKİ yerinden; ileri adım
        yok. Devir ön denetimi ve Dönem Kilidi (Kilidi Aç reddi) AYNI işlevi kullanır. hedef: ("tarih", gün) / ("kaldir", None) — Kilidi Aç'ın istenen yeri; ("devir", K) — fiş
        K'nin yılına düşsün diye kilit K'den ÖNCEYE, sonra fiş yeniden yazılır."""
        out = []
        kf = self.aktif_kf()
        if kf is not None:
            f = next(x for x in self.fisler if x.id == kf)
            dg = f.ek.get("duzelttigi")
            if self.kilit is not None and dg is not None and self.kilit > dg:
                out.append({"adim": "kilidi_geri_al", "tarih": dg})          # fiş günü kilitli kalmasın (Ters Kaydet kilitli güne yazılamaz)
            out.append({"adim": "ters_kaydet", "fis": kf, "tarih": f.tarih})
        tur, gun = hedef
        if tur == "kaldir":
            out.append({"adim": "kilidi_kaldir"})
        elif tur == "tarih":
            out.append({"adim": "kilidi_geri_al", "tarih": gun})
        else:
            out.append({"adim": "kilidi_geri_al", "once": gun})
            out.append({"adim": "kural_farki_duzelt"})
        return out

    def kucultme_kilidi(self, kid):
        """Bakım 17 — S-K4B3-2 = B + devirli = devirsiz (README İ17-2): iade küçültmesinin (karar (4)) kilit ölçüsü iadenin ASIL yazılış kilidi — devrin K kilidine
        çekmesi (S24 A, kilide_cek) bu ölçüyü değiştirmez; kilit kaldırılırsa EK-2B 28 ile güncel kilitle en küçüğü (etkin_kilit gibi)."""
        k = self.kaynaklar.get(kid)
        L = (k.ilk_kilit if k.cekildi else k.kilit) if k is not None else self.kilit
        if L is None or self.kilit is None:
            return None
        return min(L, self.kilit)

    def mutabakat_uyarilari(self, t):
        """S20 A (README Y17): Kasa açılışından önce tarihli Kasa hareketi (yalnız geri yüklemeyle gelebilir — yeni kayıtta S12 reddeder) → Mutabakat
        Testi uyarısı; veri aynen."""
        ac = [k for k in self.kaynaklar.values() if k.tur in ("kasa_acilis", "devir_kasa") and k.durum == "aktif" and k.tarih <= t]
        a0 = min((k.tarih for k in ac), default=None)
        out = {}
        if a0 is not None:
            ids = {k.id for k in ac}
            for x in self.gecis().mod:
                if x[3] == ("kasa",) and x[5] not in ids and x[0] < a0:
                    out[x[5]] = min(out.get(x[5], x[0]), x[0])
        return [{"kod": "KASA_ACILIS_ONCESI_HAREKET", "kaynak": kid, "tarih": tt, "acilis": a0}
                for kid, tt in sorted(out.items(), key=lambda z: (z[1], z[0]))]

    def maddeler(self):
        if self._m is None:
            ms = list(self.gecis().maddeler)
            if self.donmus is not None:
                ms = [m for m in ms if m.tarih > self.donmus_sinir] + list(self.donmus)
            ms += [f.madde() for f in self.fisler]
            ms.sort(key=sira_anahtari)
            self._m = ms
        return self._m

    def bakiyeler(self, t=None, kosul=None):
        b = defaultdict(int)
        for m in self.maddeler():
            if t is not None and m.tarih > t:
                break
            if kosul and not kosul(m):
                continue
            for s in m.satirlar:
                b[(s["h"], s["c"])] += s["b"] - s["a"]
        return {k: v for k, v in b.items() if v}

    def ana_bakiye(self, h, t=None):
        return sum(v for (hh, c), v in self.bakiyeler(t).items() if hh == h or hh.startswith(h + "."))

    def cari_hesap(self, c):
        return CH_HESAP[self.tanim["cariler"][c]["tur"]]

    def kaynak_ekle(self, tur, tarih, v, id=None, devir=None, geri=False):
        id = id or f"k{self.sayac.n + 1}"
        if id in self.kaynaklar:
            raise Red("KIMLIK", f"aynı kimlik {id}")
        k = Kaynak(id, tur, tarih, self.sayac(), v, devir)
        k.kilit, k.geri = self.kilit, geri            # S19: yazılış anındaki kilit; S20: yedekten gelen kayıt
        self.kaynaklar[id] = k
        self.degisti()
        return k

    def fis_ekle(self, tarih, sinif, tur, satirlar, ek=None, kaynak=None, id=None):
        f = Fis(id or f"fis{self.sayac.n + 1}", tarih, sinif, self.sayac(), tur, satirlar, ek, kaynak)
        self.fisler.append(f)
        self.degisti()
        return f

    def kilit_denetimi(self, tarih):
        if self.kilit is not None and tarih <= self.kilit:
            raise Red("KILITLI_DONEM", f"{tarih} ≤ kilit {self.kilit} (409)")

    # -- modüller (kaynaktan; defterden bağımsız toplama)
    def moduller(self, t=None, devir=None):
        """Modül bakiyeleri; devir verilirse yalnız o devrin açılış kaynaklarının etkisi."""
        g = self.gecis()
        mod = defaultdict(int)
        for (tarih, sinif, seq, anah, d, kid) in g.mod:
            if t is not None and tarih > t:
                continue
            if devir is not None and (sinif != 0 or getattr(self.kaynaklar.get(kid), "devir", None) != devir):
                continue
            mod[anah] += d
        return {k: v for k, v in mod.items() if v}

    def evrak_hesaplari(self):
        g = self.gecis()
        out = defaultdict(int)
        for e in g.evrak.values():
            h = g._evrak_hesap(e)
            if h:
                out[h] += e["tutar"] if e["yon"] == "alinan" else -e["tutar"]
        return dict(out)

    # -- stok değerlemesi (§5; DEVIR-PLANI §11.4)
    def degerleme(self, t):
        st = [e for e in self.gecis().stok if e[0] <= t]
        sonuc = {"toplam": 0, "urunler": {}, "uyarilar": [], "eksi": []}
        if not st:
            return sonuc
        urunler = sorted({e[3] for e in st})
        dbs = {u: (Fraction(0), 0) for u in urunler}
        bilinen = dict(self.devir_birim)              # bakım 25 (README İ25-7): ürünün son bilinen birim fiyatı (devirle gelen dahil)
        for y in range(yil(st[0][0]), yil(t) + 1):
            son = t if y == yil(t) else f"{y}-12-31"
            bas = f"{y}-01-01"
            dq = {u: dbs[u][0] for u in urunler}
            dv = {u: dbs[u][1] for u in urunler}
            aq, av, q = defaultdict(Fraction), defaultdict(int), defaultdict(Fraction)
            for (tarih, _, _, u, miktar, deger, tur) in st:
                if tarih > son:
                    break
                q[u] += miktar
                if tarih >= bas:
                    if tur == "acilis":                # devirle gelen eksi miktar: KG-9 A'da dönem başı miktarı 0
                        dq[u] += max(Fraction(0), miktar) if self.k.KG9 == "A" else miktar
                        dv[u] += deger
                    elif tur in ("alis", "alis_iade"):
                        aq[u] += miktar
                        av[u] += deger
                    if tur in ("acilis", "alis") and miktar > 0 and deger > 0:
                        bilinen[u] = Fraction(deger) / miktar
            yeni = {}
            urun_sonuc = {}
            for u in urunler:
                pay, payda = dv[u] + av[u], dq[u] + aq[u]
                if payda > 0:
                    birim = Fraction(pay) / payda
                    if birim > 0:
                        bilinen[u] = birim
                else:                                # KG-10 A: kartın alış fiyatı; yoksa son bilinen birim (bakım 25, README İ25-7); o da yoksa 0 + uyarı
                    af = self.tanim["urunler"].get(u, {}).get("alis_fiyati") or bilinen.get(u)
                    birim = Fraction(af or 0)
                    if not af and q[u] != 0 and y == yil(t):
                        sonuc["uyarilar"].append(f"KG10_ALIS_FIYATI_YOK:{u}")
                miktar = q[u]
                if miktar > 0:
                    deger = yuvarla(miktar * birim)
                elif miktar < 0:
                    deger = 0 if self.k.KG9 == "A" else yuvarla(miktar * birim)   # KG-9
                else:
                    deger = 0
                yeni[u] = (max(Fraction(0), miktar) if self.k.KG9 == "A" else miktar, deger)
                urun_sonuc[u] = {"miktar": str(miktar), "birim": str(birim), "deger": deger}
            dbs = yeni
        self._bilinen_birim = bilinen
        sonuc["urunler"] = urun_sonuc
        sonuc["toplam"] = sum(x["deger"] for x in urun_sonuc.values())
        sonuc["eksi"] = [u for u, x in urun_sonuc.items() if Fraction(x["miktar"]) < 0]
        return sonuc

    def deger(self, t):
        return self.degerleme(t)["toplam"]

    # -- kapanış bilgisi
    def kapanis_tarihi(self, t):
        ds = [f.tarih for f in self.fisler if f.tur == "kapanis" and f.ters is None and f.tarih <= t]
        return max(ds) if ds else None

    def n01_var(self, y, t):
        x = self.degerlenen.get(y)
        return x is not None and x[0] <= t

    def _tahmini_smm(self, a, b):
        """KG-11 A: dönem [a, b]'nin tahmini satışların maliyeti (yıl yıl); (tutar, stok_var)."""
        top, var = 0, False
        for y in range(yil(a), yil(b) + 1):
            ya, yb = max(a, f"{y}-01-01"), min(b, f"{y}-12-31")
            if self.n01_var(y, b):
                continue
            hareket = sum(v for (h, c), v in self.bakiyeler(yb, lambda m: m.tarih >= ya).items() if ana(h) == "153")
            v0 = self.deger(onceki(ya))
            v1 = self.deger(yb)
            if hareket or v0 or v1:
                var = True
            top += hareket + v0 - v1
        return top, var

    # -- mali tablolar
    def gelir_tablosu(self, a, b):
        kal = defaultdict(int)
        hes = defaultdict(int)
        for m in self.maddeler():
            if m.tarih > b:
                break
            if m.tarih < a or m.sinif in GT_DISI:
                continue
            for s in m.satirlar:
                h = s["h"]
                if not sonuc_hesabi(h):
                    continue
                meta = HESAPLAR[ana(h)]
                kalem = meta[2]
                if kalem is None:
                    raise AssertionError(f"gelir tablosunda kapanış/yansıtma hesabı kapanış sınıfı dışında: {h}")
                katki = (s["a"] - s["b"]) if meta[1] == "GE" else (s["b"] - s["a"])
                kal[kalem] += katki
                hes[h] += katki
        kesin_degil = []
        tahmini = False
        hesaplanmadi = False
        smm, var = self._tahmini_smm(a, b)
        if var:
            if self.k.KG11 == "A":
                kal["D"] += smm
                hes["621 (Tahmini)"] += smm
                tahmini = True
                kesin_degil.append("SATISLARIN_MALIYETI_TAHMINI")
            else:
                hesaplanmadi = True
                kesin_degil.append("SATISLARIN_MALIYETI_HESAPLANMADI")
        r = {x: kal.get(x, 0) for x in ("A", "B", "D", "E", "F", "G", "H", "I", "J", "K")}
        r["C"] = r["A"] - r["B"]
        r["BSK"] = r["C"] - r["D"]
        r["FK"] = r["BSK"] - r["E"]
        r["OK"] = r["FK"] + r["F"] - r["G"] - r["H"]
        r["DK"] = r["OK"] + r["I"] - r["J"]
        r["DNK"] = r["DK"] - r["K"]
        if self.kural_farki_gt(a, b):                 # bakım 23 — K-3 (README İ23-15)
            kesin_degil.append("KURAL_DEGISIKLIGI_FARKI")
        if self.defter_turu != "bilanco":
            kesin_degil.append("BILGI_AMACLI")
        return {"bas": a, "son": b, "kalemler": {x: r[x] for x in GT_SIRA}, "hesaplar": {k: v for k, v in sorted(hes.items()) if v},
                "tahmini": tahmini, "hesaplanmadi": hesaplanmadi, "kesin_degil": kesin_degil,
                "bilgi_amacli": self.defter_turu != "bilanco"}

    def _kapanmamis_sonuc(self, t):
        """Kapanış görmemiş 6 / 7 sonucunun yıllara dağılımı (§4; KG-11, KG-12)."""
        c = self.kapanis_tarihi(t)
        R = defaultdict(int)
        satir_var = defaultdict(bool)
        for m in self.maddeler():
            if m.tarih > t:
                break
            if (c is not None and m.tarih <= c) or m.sinif in GT_DISI:
                continue
            for s in m.satirlar:
                if sonuc_hesabi(s["h"]):
                    R[yil(m.tarih)] += s["a"] - s["b"]
                    satir_var[yil(m.tarih)] = True
        smm_toplam, tahmini, hesaplanmadi = 0, False, False
        bas_yil = yil(ertesi(c)) if c else None
        st = self.gecis().stok
        yillar = set(R)
        if st:
            ilk = yil(st[0][0])
            yillar |= set(range(max(ilk, bas_yil or ilk), yil(t) + 1))
        for y in sorted(yillar):
            if c is not None and f"{y}-12-31" <= c:
                continue
            a = max(f"{y}-01-01", ertesi(c)) if c else f"{y}-01-01"
            b = min(t, f"{y}-12-31")
            if a > b:
                continue
            smm, var = self._tahmini_smm(a, b)
            if var:
                if self.k.KG11 == "A":
                    R[y] -= smm
                    smm_toplam += smm
                    tahmini = True
                else:
                    hesaplanmadi = True
        return R, smm_toplam, tahmini, hesaplanmadi, c

    def onceki_yil_sonuc(self, t):
        """K-D S-1 = A (README KD1, KD2): t'nin yılından ÖNCEKİ bir yılın devirle gelen (aynen açılan) 590 / 591 bakiyesi — {(590 | 591, Y): borç − alacak}.
        Kaynak: devir açılış fişinin (N-13, K+1 tarihli; Y = yil(K)) 590 / 591 satırları ve sonraki devrin kapanışındaki aktarım fişleri (Önceki Yıl Sonucu
        Fişi (Y), ek "aktarim"). M-11 açılış eşleştirmesinin 590 / 591 satırı yılsızdır (bu tanıma girmez)."""
        out = defaultdict(int)
        for m in self.maddeler():
            if m.tarih > t:
                break
            Y = yil(m.tarih) - 1 if m.ek.get("adim") == "N-13" else (m.ek.get("yil") if m.ek.get("aktarim") else None)
            if Y is None or Y >= yil(t):
                continue
            for s in m.satirlar:
                if ana(s["h"]) in ("590", "591"):
                    out[(ana(s["h"]), Y)] += s["b"] - s["a"]
        return {k: v for k, v in out.items() if v}

    def bilanco(self, t):
        bal = self.bakiyeler(t)
        aktif, pasif = defaultdict(int), defaultdict(int)
        kd, bilgi = [], []
        detay = defaultdict(dict)
        R, smm, tahmini, hesaplanmadi, c = self._kapanmamis_sonuc(t)
        oy = self.onceki_yil_sonuc(t)                 # K-D S-1 = A (README KD1): önceki yılın 590 / 591'i Dönem Net Kârı'nda GÖSTERİLMEZ
        bal = dict(bal)
        for (h, Y), v in oy.items():
            bal[(h, None)] = bal.get((h, None), 0) - v

        def ekle(taraf, kalem, key, v):
            (aktif if taraf == "aktif" else pasif)[kalem] += v
            detay[kalem][key] = detay[kalem].get(key, 0) + v

        for (h, cc), v in sorted(bal.items(), key=lambda x: (x[0][0], x[0][1] or "")):
            if not bilanco_hesabi(h) or v == 0:
                continue
            m = ana(h)
            ad, tur, kalem = HESAPLAR[m]
            key = anahtar(h, cc)
            if m == "153" and tahmini:
                continue                             # KG-11 A: 153 tahmini değerlemeyle aşağıda
            tr = TERS.get(m)
            if tur in ("A", "A-"):
                ters = v < 0 if tur == "A" else v > 0
                if ters and tur == "A" and tr not in (None, "KD"):
                    ekle("pasif", tr, key, -v)
                else:
                    ekle("aktif", kalem, key, v)
                    if ters and tr == "KD":
                        kd.append("EKSI_KASA" if m == "100" else f"TERS_BAKIYE:{m}")
            else:
                p = -v
                ters = tur == "P" and p < 0
                if ters and tr == "KG14":
                    ekle("aktif", "I.H", key, v)
                    kd.append("BORCLU_360")
                elif ters and tr not in (None, "KD"):
                    ekle("aktif", tr, key, v)
                else:
                    ekle("pasif", kalem, key, p)
                    if ters and tr == "KD":
                        kd.append(f"TERS_BAKIYE:{m}")
        for (h, Y), v in sorted(oy.items(), key=lambda x: (x[0][1], x[0][0])):   # K-D S-1 = A: Geçmiş Yıllar Kârları (Zararları) kaleminde ayrı satır
            if h == "590":
                ekle("pasif", "V.D", f"Önceki Yıl Kârı — Dağıtılmamış ({Y})", -v)
            else:
                ekle("pasif", "V.E", f"Önceki Yıl Zararı ({Y})", -v)
        dagitilmamis = defaultdict(int)
        for (h, Y), v in oy.items():
            dagitilmamis[str(Y)] -= v
        if tahmini:
            ekle("aktif", "I.E", "153 (Tahmini Değerleme)", self.deger(t))
        y = yil(t)
        onceki_yillar = {yy: r for yy, r in R.items() if yy < y}
        if self.k.KG12 == "A":
            dnk = R.get(y, 0)
            gecmis = sum(onceki_yillar.values())
            gecmis_kar = sum(r for r in onceki_yillar.values() if r > 0)
            gecmis_zarar = -sum(r for r in onceki_yillar.values() if r < 0)
        else:
            dnk = sum(R.values())
            gecmis = gecmis_kar = gecmis_zarar = 0
        if dnk:
            ekle("pasif", "V.F", "Dönem Net Kârı (Hesaplanmış)", dnk)
        if gecmis:
            ekle("pasif", "V.K", "Geçmiş Yıllar — Kapanmamış (Hesaplanmış)", gecmis)
        if any(v for v in onceki_yillar.values()):
            kd.append("KAPANMAMIS_ONCEKI_YIL")
        if bal.get((G, None), 0):
            kd.append("TAMAMLANMAMIS_ACILIS")
        if tahmini:
            kd.append("SATISLARIN_MALIYETI_TAHMINI")
        if hesaplanmadi:
            kd.append("SATISLARIN_MALIYETI_HESAPLANMADI")
        if self.degerleme(t)["eksi"]:
            kd.append("EKSI_STOK")
        if self.kural_farki_bilanco(t):               # bakım 23 — K-1, K-2, S-C6ON-1 = A (README İ23-15)
            kd.append("KURAL_DEGISIKLIGI_FARKI")
        elif self._etkin_kf(t) is not None:           # bakım 25 — BAŞ MİMAR KARARI 21.11 (README İ25-3): neden düştü → bilgi satırı
            bilgi.append("KURAL_FARKI_DUZELTILDI")
        if self.kg16_bekleyen(t):                     # S47 A (README W3): "Kesin Değil — Onay Bekliyor"
            kd.append("ACILIS_OLABILIR_ONAY_BEKLIYOR")
        if bal.get((CARISIZ_PASIF, None), 0):
            kd.append("SINIFLANDIRILMAMIS_TAHSILAT")
        et = kdv_etiketleri(self, t)
        for f in self.fisler:                         # S4 A / M8-6: mahsubu yapılmış ayın kaydı sonradan değiştiyse
            if f.tur == "kdv_mahsup" and f.ters is None and f.tarih <= t:
                ay = f.ek["ay"]
                if et.get(("191", ay), 0) or et.get(("391", ay), 0):
                    kd.append(f"KDV_MAHSUBU_GUNCEL_DEGIL:{ay}")
        mahsuplu = {f.ek["ay"] for f in self.fisler if f.tur == "kdv_mahsup" and f.ters is None and f.tarih <= t}
        for (h, dn), v in et.items():
            if v and dn and int(dn[:4]) < yil(t):       # M8-4 + EK-2 34 / E19: önceki yılın mahsupsuz ayları, ay ay
                kd.append(f"ONCEKI_YIL_KDV_MAHSUBU_YAPILMAMIS:{dn}")
            elif v and dn and int(dn[:4]) == yil(t) and ay_sonu(dn) <= t and dn not in mahsuplu:      # bakım 25 (README İ25-4): ayın son günü dahil
                bilgi.append(f"KDV_MAHSUBU_YAPILMAMIS:{dn}")   # kitap §7.3: t'nin yılında biten mahsupsuz ay yalnız bilgi uyarısı
        if self.defter_turu != "bilanco":
            kd.append("BILGI_AMACLI")
        at, pt = sum(aktif.values()), sum(pasif.values())
        if at != pt:
            kd.append("AKTIF_PASIF_FARKI")
        return {"tarih": t, "aktif": dict(sorted((k, v) for k, v in aktif.items() if v)),
                "pasif": dict(sorted((k, v) for k, v in pasif.items() if v)),
                "aktif_toplam": at, "pasif_toplam": pt, "fark": at - pt, "donem_net_kari": dnk, "gecmis_yillar_kapanmamis": gecmis,
                "gecmis_yillar_kar": gecmis_kar, "gecmis_yillar_zarar": gecmis_zarar,
                "kesin_degil": sorted(set(kd)), "bilgi": sorted(set(bilgi)), "bilgi_amacli": self.defter_turu != "bilanco",
                "detay": {k: dict(sorted(v.items())) for k, v in sorted(detay.items())},
                **({"onceki_yil_dagitilmamis": {y: v for y, v in sorted(dagitilmamis.items()) if v}} if any(dagitilmamis.values()) else {})}

    def mizan(self, a, b):
        satir = defaultdict(lambda: {"devir": 0, "borc": 0, "alacak": 0})
        for m in self.maddeler():
            if m.tarih > b:
                break
            for s in m.satirlar:
                x = satir[anahtar(s["h"], s["c"])]
                if m.tarih < a:
                    x["devir"] += s["b"] - s["a"]
                else:
                    x["borc"] += s["b"]
                    x["alacak"] += s["a"]
        out, an = {}, defaultdict(lambda: {"devir": 0, "borc": 0, "alacak": 0, "bakiye": 0})
        for k in sorted(satir):
            x = satir[k]
            x["bakiye"] = x["devir"] + x["borc"] - x["alacak"]
            if any(x.values()):
                out[k] = dict(x)
                y = an[ana(ayir(k)[0])]
                for f in ("devir", "borc", "alacak", "bakiye"):
                    y[f] += x[f]
        top = {f: sum(x[f] for x in out.values()) for f in ("devir", "borc", "alacak", "bakiye")}
        return {"bas": a, "son": b, "satirlar": out, "ana": {k: dict(v) for k, v in sorted(an.items())}, "toplam": top}

    def buyuk_defter(self, hesap, a, b, cari=None):
        def uygun(s):
            return (s["h"] == hesap or s["h"].startswith(hesap + ".")) and (cari is None or s["c"] == cari)
        devir, har, bak = 0, [], 0
        for m in self.maddeler():
            if m.tarih > b:
                break
            for s in m.satirlar:
                if not uygun(s):
                    continue
                if m.tarih < a:
                    devir += s["b"] - s["a"]
                    continue
                if not har:
                    bak = devir
                bak += s["b"] - s["a"]
                har.append({"tarih": m.tarih, "madde": m.id, "tur": m.tur, "hesap": s["h"], "cari": s["c"], "borc": s["b"],
                            "alacak": s["a"], "bakiye": bak})
        tb, ta = sum(x["borc"] for x in har), sum(x["alacak"] for x in har)
        return {"hesap": hesap, "cari": cari, "bas": a, "son": b, "devir": devir, "hareketler": har, "satir_sayisi": len(har), "toplam_borc": tb,
                "toplam_alacak": ta, "son_bakiye": devir + tb - ta}

    # -- Tek Yükümlülük Kuyruğu (EK-1 §1): açık kalemler, gecikmiş (B1 + S1–S3), hatırlatma
    def _kuyruk_olaylari(self, c, t):
        """Kuyruk olayları ≤ t, sıralı: (anahtar, tür, yük). Anahtar = (tarih, sınıf, K3 gün sınıfı, taraf sınıfı, giriş sırası, madde, satır);
        taraf sınıfı (karar (1), README R1): 0 borç satırı, 1 kart açılışı, 2 alacak satırı / bağ / Mahsup Et / şüpheli olayı, 3 Kartı Kapat."""
        g = self.gecis()
        ch = ana(self.cari_hesap(c))
        satirlar = []
        for m in self.maddeler():
            if m.tarih > t:
                break
            if m.ek.get("iptal_izi"):                 # bakım 23 — S-255-2 = A (README İ23-4): iptalin izi yalnız defterde; kuyruk, ekstre, açık fatura görmez
                continue
            for i, s in enumerate(m.satirlar):
                if ana(s["h"]) == ch and s["c"] == c:
                    satirlar.append((m, i, s))
        # S8 A + EK-2 K-1 (README R20): karşılıksız / iade evrak, tahsilat kalemini (cirodaysa tedarikçideki ciro ödemesini) geri alır
        cikar, azalt, susulan = set(), {}, []
        for m, i, s in satirlar:
            e = s["e"] or {}
            if e.get("tur") == "karsiliksiz" and e.get("evrak_kaynak") and not e.get("kart_tahsilati"):
                kk, hedef = e["evrak_kaynak"], "tahsilat:" + e["evrak_kaynak"]
            elif e.get("tur") == "ciro_donus" and e.get("ciro_kaynak"):
                kk, hedef = e["ciro_kaynak"], "odeme:" + e["ciro_kaynak"]
            else:
                continue
            es = [(mm, ii, ss) for mm, ii, ss in satirlar if mm.kaynak == kk and (ss["e"] or {}).get("k") == hedef]
            if not es:
                continue                              # evrakın tahsilatı bu dosyada yok (devirle gelen evrak) → M1c ayrı kalem
            L = self.etkin_kilit(m.kaynak)
            if L is not None and es[0][0].tarih <= L < m.tarih:
                # S11 A (kullanıcı 06.11 03:35; README bakım 3 T1–T8) + S18 A (06.11 04:50; README Y10): evrak kilitli (devredilmiş) dönemde alındıysa
                # kapanış değişmez — L'de tamamen dağılmış olsun olmasın (avans) — tahsilat (ciro ödemesi) kalemi kalır, karşılıksız / ciro dönüşü satırı
                # TAM tutar ayrı kalem (vade karşılıksız günü, M1c). S19 A (README Y11): L = karşılıksızın YAZILDIĞI andaki kilit (bir kez)
                continue
            for mm, ii, ss in es:
                cikar.add((mm.id, ii))
            azalt[(m.id, i)] = sum(ss["b"] or ss["a"] for _, _, ss in es)
        # K-D 3 — S-SUR-1 = B (KULLANICI KARARI 27.11 16:16; README KD3-1): POS tahsilatının (kısmi) iadesi iade edilen tahsilatın CH kalemini AZALTIR (iade gününden
        # itibaren — t itibarıyla; yeniden oynatma, karar (2) / EK-2 K-1 düzeni); iade satırı kuyruğa girmez; tahsilatın kapattığı fatura o kadar, KENDİ vadesiyle açılır.
        # Kâhin SUSAR: (a) tahsilat iadenin yazıldığı andaki kilitte (≤ L) ya da bu dosyada değil (devirde arşivde) — S11 / karar (3) ile kararın genel sözü iki okuma
        # (KULLANICIYA SORULMALI 1); (b) iade toplamı tahsilatın CH kalemini aşıyor (kalemi şüpheliden düşmüş / eksik — K3)
        for m, i, s in satirlar:
            pk = (s["e"] or {}).get("pos_iade_of")
            if not pk:
                continue
            es = [(mm, ii, ss) for mm, ii, ss in satirlar if mm.kaynak == pk and (ss["e"] or {}).get("k") == "tahsilat:" + pk]
            L = self.etkin_kilit(m.kaynak)
            tk = self.kaynaklar.get(pk)
            if tk is None or (L is not None and tk.tarih <= L < m.tarih):
                ta = tk if tk is not None else next((a.kaynaklar[pk] for a, _ in self.st21.values() if pk in a.kaynaklar), None)
                # bakım 20 — KS39-1 = A (KULLANICI 11.12; README İ20-7): iade yazıldıktan sonra kilit tahsilatın dışına çıkıp yeniden tahsilatı kapsayan güne gelince ayrı kalem
                # GERİ DÖNER — durum yalnız güncel kilide bakar (`etkin_kilit` = min; KS38-2 = B'nin simetriği). Bakım 19'un KS39-1 SUS'u kalktı (`kilit_izi` yalnız kayıt)
                if ta is not None and ta.v.get("fatura"):
                    # bakım 18 — S-KC37-1 = B (KULLANICI 10.12; README İ18-1 (a)): faturaya bağlı tahsilatın kilitli / devredilmiş dönemdeki kapanışı DEĞİŞMEZ — tahsilatın CH
                    # kalemi azalmaz; iade satırı kuyruğa AYRI borç kalemi ('POS İadesi <iade günü>', `odeme:<iade>`) olarak girer, vadesi iade günü (satırın kendi günü)
                    continue
                if ta is not None and not ta.v.get("fatura"):
                    # bakım 19 (README İ19-1; KULLANICI KS38-1 = A): BAĞSIZ ya da taksit kartına bağlı POS tahsilatında da kapanış değişmez — iade AYRI borç kalemi, vadesi iade
                    # günü (bakım 17 / 18'in PosIadeSus'u kalktı)
                    continue
                # tahsilat hiçbir dosyada yok (arşivde de) — kâhin susar
                raise PosIadeSus(f"senaryo hatası: S-SUR-1 — POS iadesi ({m.kaynak}, {m.tarih}) kilitli / devredilmiş dönemdeki tahsilatın ({pk}); kapanışın değişip "
                                     "değişmeyeceği iki okumalı — kâhin susar (README KD3-1 (a), KULLANICIYA SORULMALI 1)")
            if not es:
                raise AssertionError(f"senaryo hatası: S-SUR-1 — POS iadesinin ({m.kaynak}) tahsilatı {pk} CH kalemi taşımıyor (şüpheliden düşmüş — K3); kâhin susar "
                                     "(README KD3-1 (b))")
            mm, ii, ss = es[0]
            if not (ss["e"] or {}).get("link") and any(
                    x is not m and x is not mm and y["a"] and not (y["e"] or {}).get("link") and mm.tarih <= x.tarih <= m.tarih and x.kaynak not in (pk, m.kaynak)
                    for x, _, y in satirlar):
                # KD3-1 (KULLANICIYA SORULMALI 2, UÇ): bağsız tahsilattan sonra iadeye kadar başka bağsız alacak var — yeniden oynatma (kâhinin kodu) ile "tahsilatın
                # kapattığı fatura açılır" sözü farklı faturayı açabilir → kâhin bu carinin kalem dağılımında SUSAR (yumuşak: gecikmiş raporunda `kahin_susuyor`)
                susulan.append({"kaynak": m.kaynak, "neden": "SSUR1_SONRAKI_BAGSIZ", "tutar": s["b"]})
            azalt[(mm.id, ii)] = azalt.get((mm.id, ii), 0) + s["b"]
            if azalt[(mm.id, ii)] > ss["a"]:
                raise AssertionError(f"senaryo hatası: S-SUR-1 — POS iadeleri ({azalt[(mm.id, ii)]}) tahsilatın {pk} CH kalemini ({ss['a']}) aşıyor; kâhin susar "
                                     "(README KD3-1 (b))")
            cikar.add((m.id, i))
        # bakım 15 (README İ15-1 (b); G3): Gider Ödemesi karşılığı kuyruğa girmez; ödemenin CH kalemi K kadar azalır (kalanı A bugünkü bağsız ödeme kuralıyla)
        for m, i, s in satirlar:
            gk = (s["e"] or {}).get("gk_of")
            if not gk:
                continue
            cikar.add((m.id, i))
            for mm, ii, ss in satirlar:
                if mm.kaynak == gk and (ss["e"] or {}).get("k") == "odeme:" + gk:
                    azalt[(mm.id, ii)] = azalt.get((mm.id, ii), 0) + s["a"]
                    break
        # bakım 27 — S-258-11 = A (README İ27-1), bakım 28 — S-258-59 = A (İ28-1, İ28-2): Al'dan önce yazılmış ödemesi olan günde o ödemeler (şüpheli payı ve S14 ölçümüyle), onlardan sonra yazılan Al'lar ve ilk Al'dan sonra yazılan borçlar
        # YAZIM sırasıyla (1.5; önceki borçlardan sonra); o Al'ların Değersiz'i 1.7; öbür alacak satırları eski yerinde (2)
        al_sirasi = {m.kaynak: m.seq for m, _, s in satirlar if (s["e"] or {}).get("tur") == "supheli_transfer"}
        ilk_al = {}
        for m, _, s in satirlar:
            if m.kaynak in al_sirasi and m.seq > g.gun_ici.get((c, m.tarih), m.seq):
                ilk_al[m.tarih] = min(m.seq, ilk_al.get(m.tarih, m.seq))

        def gun_yeri(m, s):
            if m.tarih in ilk_al and m.sinif == 1:
                if m.kaynak in g.gun_ici_odeme or (m.kaynak in al_sirasi and m.seq >= ilk_al[m.tarih]) or (s["b"] and m.tur not in GUN_SINIFI and m.seq > ilk_al[m.tarih]):
                    return 3, 1.5
            return GUN_SINIFI.get(m.tur, 3), 0 if s["b"] else 2
        gi_seq = {self.kaynaklar[x].seq for x in g.gun_ici_odeme}     # bakım 28 (README İ28-1, İ28-2): ödemenin şüpheli olayı ve S14 ölçümü de ödemenin yerinde

        def odeme_yeri(tarih, seq):
            return (3, 1.5) if tarih in ilk_al and seq in gi_seq else (3, 2)
        olaylar = []
        for m, i, s in satirlar:
            if (m.id, i) in cikar:
                continue
            tutar = (s["b"] or s["a"]) - azalt.get((m.id, i), 0)
            if tutar <= 0:
                continue
            olaylar.append(((m.tarih, m.sinif, *gun_yeri(m, s), m.seq, m.id, i), "satir", (m, i, s, tutar)))
        for kid, kt in g.kart.items():
            if kt["cari"] != c:
                continue
            if kt["kaynak"] in ("fatura", "mevcut_borc") and kt["tarih"] <= t:
                olaylar.append(((kt["tarih"], kt["sinif"], 3, 1, kt["seq"], "", -1), "kart", kid))
            if kt.get("kapama") and kt["kapama"][0] <= t:
                olaylar.append(((kt["kapama"][0], 1, 3, 3, kt["kapama"][1], "", -1), "kapama", kid))
        for kid, ki in g.kart_iptal.items():          # S15 A (README Y9): iptal edilen faturanın tahsilatlı kartı kapalı, taksitsiz
            if ki["cari"] == c and ki["tarih"] <= t:
                olaylar.append(((ki["tarih"], 1, 3, 1, ki["seq"], "", -1), "kart_iptal", kid))
        for did, (_, K_) in sorted(self.st21.items()):
            # K-D 3 — S-T5-1 = A (README KD3-5): bakiyesi 0 carinin devir satırı yok (M3: net 0) ama ayırıcı mahsuptan sonra ayrılmış kalemleri var → devir gününde yüklenir
            if (ertesi(K_) <= t and self._st21_mahsup_var(K_, t)
                    and not any(x.tur == "devir_cari" and x.devir == did and x.v.get("cari") == c for x in self.kaynaklar.values())
                    and self._devir_kalemleri_did(did, [], c, t)):
                olaylar.append(((ertesi(K_), 0, 3, 0, 0, "", -1), "devir_sifir", did))
        for (tarih, seq, k1, k2, tut, kid) in g.mahsup:
            if tarih <= t:
                olaylar.append(((tarih, 1, 3, 2, seq, "", -1), "mahsup", (k1, k2, tut, kid)))
        for (tarih, seq, cc, tur, tut, kayit, hedef) in g.supheli_olay:
            if cc == c and tarih <= t:
                yer = (GUN_SINIFI["degersiz_yaz"], 2) if tur.startswith("degersiz") else odeme_yeri(tarih, seq)
                if tur.startswith("degersiz") and tarih in ilk_al and al_sirasi.get(kayit, -1) >= ilk_al[tarih]:
                    yer = (3, 1.7)                    # bakım 27 (README İ27-1)
                olaylar.append(((tarih, 1, *yer, seq, "", -1), "supheli", (tur, tut, kayit, hedef)))
        for (tarih, seq, cc, tid, hedef, tut) in g.s14_aday:   # S14 (README Y2): tahsilat anı ölçümü, o tahsilatın şüpheli kapamasından ÖNCE
            if cc == c and tarih <= t:
                olaylar.append(((tarih, 1, *odeme_yeri(tarih, seq), seq, "", -2), "s14", (tid, hedef, tut)))
        olaylar.sort(key=lambda x: (x[0][0], SINIF_SIRASI[x[0][1]]) + x[0][2:])
        return olaylar, susulan

    def l_sonu_acik(self, c, hedef, L):
        """YALNIZ mutasyon B34 içindir (bakım 3'ün eski T1 okuması: evrak L'de tamamen dağılmadıysa S11 değil S8). Kâhinin kuralı bu DEĞİL — S18 A:
        L'de dağılmamış (avans) evrak da S11 (README Y10). Evrakın tahsilat kaleminin L günü sonundaki dağılmamış kalanı."""
        return sum(o["kalan"] for o in self.kuyruk(c, L).ogeler if o["k"] == hedef)

    def _dogum(self, c):
        """S55 A (README U3): bağ hedeflerinin kuyruğa girdiği (doğduğu) olayın sıra numarası — fatura satırı ya da kartın açılışı. BÜTÜN olaylar üzerinden (t'den
        bağımsız): olay listesi tarihle başlayan anahtarla sıralı olduğundan kuyruk(c, t)'nin olayları bu listenin ön parçasıdır."""
        anah = ("dogum", c)                           # önbellek kuyruk önbelleğiyle birlikte silinir (degisti, gecis)
        if anah not in self._kq:
            dogum = {}
            for ev, (anahtar_, tur, x) in enumerate(self._kuyruk_olaylari(c, "9999-12-31")[0]):
                if tur == "kart":
                    dogum.setdefault("kart:" + x, ev)
                elif tur == "satir":
                    e = x[2]["e"] or {}
                    if e.get("kart"):
                        dogum.setdefault("kart:" + e["kart"], ev)
                    if (e.get("k") or "").startswith("fatura:"):
                        dogum.setdefault(e["k"], ev)
            self._kq[anah] = dogum
        return self._kq[anah]

    def _devir_kalemleri(self, m, c, t):
        """Devir satırının (devir_cari) yüklediği açık kalemler. K-D 2 — S-T2-1 = B (README KD2-1 (iii)): t'ye kadar tarihli, aktif, devrin K'sinden sonraki bir
        Mahsup Et varsa ve tam geçmişin (arşiv + bu dosyanın kendi kayıtları) kuyruğu o mahsup için K ve öncesi bir öğeyi AYIRIYORSA, kalemler ayrılmış K durumundan;
        yoksa devirde yazılan (ayrılmamış) kalemler. Böylece her t için devirli = devirsiz."""
        k = self.kaynaklar.get(m.kaynak)
        temel = k.v.get("kalemler", []) if k is not None else []
        return self._devir_kalemleri_did(getattr(k, "devir", None), temel, c, t)

    def _st21_mahsup_var(self, K, t):
        return any(x.tur == "mahsup" and x.durum == "aktif" and x.devir is None and K < x.tarih <= t for x in self.kaynaklar.values())

    def _devir_kalemleri_did(self, did, temel, c, t):
        """K-D 3 (README KD3-5): `_devir_kalemleri`in devir kimliğiyle çağrılan gövdesi — bakiyesi 0 carinin (devir satırı yok, S-T5-1 = A) ayrılmış kalemleri de buradan."""
        st = self.st21.get(did)
        if st is None or t is None:
            return temel
        arsiv, K = st
        if not self._st21_mahsup_var(K, t):
            return temel
        anah = ("st21", c, t, did)
        if anah not in self._kq:
            qr = st21_kuyruk(arsiv, devirsiz_dosya(arsiv, self, did), c, K, t)
            if qr is None:
                self._kq[anah] = temel
            else:
                ch_bal = arsiv.bakiyeler(K).get((arsiv.cari_hesap(c), c), 0)
                h, hr = cari_devir_kalemleri(arsiv.kuyruk(c, K), ch_bal, ertesi(K), c), cari_devir_kalemleri(qr, ch_bal, ertesi(K), c)
                st21_susma(c, ch_bal, h, hr)
                self._kq[anah] = hr["kalemler"]
        return self._kq[anah]

    def _devir_fg_kalemleri_did(self, did, arsiv, K, c, t):
        """Bakım 22 — S-KD3AF-1 = A (README İ22-5): devrin fatura görünümü kalemleri; `_devir_kalemleri_did` gibi, t'ye kadar etkin K sonrası Mahsup Et tam geçmişin FATURA
        GÖRÜNÜMÜ kuyruğunda K ve öncesi bir öğeyi ayırıyorsa (S-T2-1 = B) kalemler ayrılmış K durumundan — devirli = devirsiz her t için."""
        if t is None or not self._st21_mahsup_var(K, t):
            return devir_fg_kalemleri(arsiv, K, c)
        anah = ("st21fg", c, t, did)
        if anah not in self._kq:
            qr = st21_kuyruk(arsiv, devirsiz_dosya(arsiv, self, did), c, K, t, fg=True)
            if qr is None:
                self._kq[anah] = devir_fg_kalemleri(arsiv, K, c)
            else:
                ch_bal = arsiv.bakiyeler(K).get((arsiv.cari_hesap(c), c), 0)
                self._kq[anah] = cari_devir_kalemleri(qr, ch_bal, ertesi(K), c)["kalemler"]
        return self._kq[anah]

    def olcu_alinan(self, c, t):
        """Bakım 26 (README İ26-5): t sonunda carinin alınan parası (ölçü görünümünde) — devir satırıyla taşınır, devirli = devirsiz."""
        q = self.kuyruk(c, t, olcu=True)
        return sum(o["kalan"] - q.borc_acik(o) for o in q.ogeler if o["taraf"] == "a" and o["kalan"] > 0)

    def kuyruk_ek(self, c, t, ek, beklenen, fg=False):
        """K-D 2 S-T2-1 (README KD2-1 (i)): t (= K) itibarıyla kuyruk, tam geçmişin K sonrası Mahsup Et ayırmalarıyla (ek rezerv) yeniden oynatılır. beklenen: tam geçmişin
        K ve öncesi olay listesi — bu dosyanınkiyle aynı olmalı (öğe kimlikleri olay sırasından)."""
        olaylar, susulan = self._kuyruk_olaylari(c, t)
        if [(x[0], x[1]) for x in olaylar] != beklenen:
            raise AssertionError(f"kâhin hatası: S-T2-1 — {c} arşiv kuyruk olayları tam geçmişin K öncesi parçasıyla aynı değil")
        rezerv, iade_payi = dict(ek), {}
        for _ in range(60):
            q = self._oynat(c, olaylar, rezerv, fg, t=t, iade_payi=iade_payi)
            if not q.cakisma:
                break
            for k_, v in q.yeni_iade.items():
                iade_payi[k_] = iade_payi.get(k_, 0) + v
            for k_, v in q.cakisma.items():
                rezerv[k_] = rezerv.get(k_, 0) + v
        else:
            raise AssertionError(f"kuyruk yakınsamadı: {c} {t} (S-T2-1)")
        q.alinan_of = None if fg else (lambda: self.olcu_alinan(c, t))     # bakım 26 (README İ26-5)
        q.susulan = susulan + q.susulan_ek
        return q

    def _oynat(self, c, olaylar, rezerv, fg, fifo=False, t=None, iade_payi=None, olcu=False):
        g = self.gecis()
        q = Kuyruk(self.kilit, rezerv, fg, self.etkin_kilit)
        q.olcu = olcu                                 # bakım 26 (README İ26-5)
        q.deg_dagilim = {}                            # bakım 23 (README İ23-12): Değersiz Alacak olayının sırası → [(kalem, tutar)]
        q.fifo = fifo
        deg = {k.seq: k for k in self.kaynaklar.values() if k.tur == "degersiz_yaz"}      # bakım 29 (README İ29-7)
        for did, (arsiv, K_) in sorted(self.st21.items()):       # bakım 29 (README İ29-2): açık kaydın kendi borcu ve kartın borcu devirle taşınır
            if t is None or ertesi(K_) <= t:
                qa = arsiv.kuyruk(c, K_)
                q.sahip.update(copy.deepcopy(qa.sahip))
                q.kart_borcu.update(qa.kart_borcu)
        if fg and t is not None:
            q.sahip_hazir = self.kuyruk(c, t).sahip_log
        q.arsiv_kesilen = self._i16_13_harita(c) if self.st21 else {}     # bakım 16 (README İ16-13)
        q.bag_kilidi = self.bag_kilidi                                     # bakım 25 (README İ25-1)
        q.iade_payi = iade_payi or {}
        q.kucultme_of = self.kucultme_kilidi                               # bakım 17 (README İ17-2)
        q.arsiv_tuketen = copy.deepcopy(self._i17_2_harita(c)) if self.st21 else {}
        if fifo:                                       # S168 (README bakım 12 Ş14): devirle gelen şüpheli kalemler tek kuyrukta kendi vade / belge / sırasıyla borç kalemi
            q.olay(-1, None)
            for x in g.devir_supheli.get(c, []):
                q.ekle(x["k"], x["tur"], "b", x["kalan"], x["tarih"], x["vade"], tuple(x["sira"]))
                q.R += x["kalan"]
        else:
            q.supheli = [dict(x, sira=tuple(x["sira"])) for x in g.devir_supheli.get(c, [])]
        if fg and self.st21:
            # bakım 22 — S-KD3AF-1 = A (KULLANICI 12.12; README İ22-5): devirli dosyanın FATURA GÖRÜNÜMÜ (karar (5)) devir gününde arşivin K itibarıyla fatura görünümü açık kalemlerini
            # yükler (açık fatura kendi fatura görünümü kalanıyla, iki yön ayrı; fatura dışı artık net satırla); TYK'nin devir kalemleri (devir satırı / devir_sifir) bu görünümde YÜKLENMEZ.
            # Dosyanın bütün kayıtları K'den sonradır → yükleme olaylardan önce
            q.olay(-2, None)
            for did, (arsiv, K_) in sorted(self.st21.items()):
                if t is None or ertesi(K_) <= t:
                    for kl in self._devir_fg_kalemleri_did(did, arsiv, K_, c, t):
                        q.ekle(kl["k"], kl["tur"], kl["taraf"], kl["kalan"], kl["tarih"], kl["vade"], tuple(kl["sira"]))["alinan"] = kl.get("alinan", 0)
            q.net()
        dogum = self._dogum(c)
        for ev, (anahtar_, tur, x) in enumerate(olaylar):
            if q.simdi is not None and anahtar_[0] != q.simdi:
                q.gun_sonu()                          # bakım 25 (README İ25-6 (a)); bakım 26 (README İ26-3 … İ26-5)
            q.olay(ev, anahtar_[0])
            sira = (anahtar_[1], anahtar_[4], max(anahtar_[6], 0))
            if tur == "kart":
                q.kart_ac(x, g.kart[x], g.kart[x]["tarih"], sira)
            elif tur == "kapama":
                q.kart_kapat(x, anahtar_[0], sira)
            elif tur == "mahsup":
                q.mahsup(*x, sira=sira)
                q.net()
            elif tur == "supheli" and fifo:
                if q.R >= 0:
                    # şüpheliden düşen tahsilat / Değersiz: tek kuyrukta alacak (S14: hedefine bağlı; değersiz ve serbest tahsilat en eskiden)
                    k_ = deg.get(anahtar_[4]) if x[0].startswith("degersiz") else None
                    for b, n in (k_.deg_borc if k_ is not None and k_.deg_borc else [(x[3], x[1])]):
                        o = q.ekle(None, "supheli_" + x[0], "a", n, anahtar_[0], None, sira, link=b)
                        if b:                         # bakım 29 (README İ29-7): Değersiz'in saklanan borcuna bağlı
                            q.bagla(o, q.hedefler(b) if k_ is None else [y for y in q.ogeler if y["taraf"] == "b" and q.borcu(y["k"]) == b])
                    q.net()
                    q.R -= x[1]
            elif tur == "supheli" and x[0].startswith("degersiz") and not deg[anahtar_[4]].onceki_surum:
                q.degersiz_kapat(x[1], x[2], anahtar_[4], deg[anahtar_[4]].deg_borc)
            elif tur == "supheli":
                q.supheli_kapat(None if x[0] == "degersiz" else x[1], x[2], x[3], degersiz=x[0].startswith("degersiz"), olay_seq=anahtar_[4])
            elif tur == "s14" and fifo:
                q.s14_fifo_olc(x[0], x[1])
            elif tur == "s14":
                q.s14_olc(*x)
            elif tur == "kart_iptal":
                q.kartlar[x] = {"taksitler": [], "kapali": True, "kalani": [], "kaynak": "fatura", "tuketilen": None, "iptal": True}
            elif tur == "devir_sifir":                # K-D 3 S-T5-1 = A (README KD3-5): bakiyesi 0 carinin ayrılmış devir kalemleri (açık kalem + net devir satırı)
                for kl in ([] if fg else self._devir_kalemleri_did(x, [], c, t)):     # bakım 22 (README İ22-5): fatura görünümü kendi devir kalemleriyle
                    q.ekle(kl["k"], kl["tur"], kl["taraf"], kl["kalan"], kl["tarih"], kl["vade"], kl["sira"])["alinan"] = kl.get("alinan", 0)
                q.net()
            else:
                m, i, s, tutar = x
                e = s["e"] or {}
                taraf, st = ("b" if s["b"] else "a"), e.get("tur")
                if st == "devir_cari":                # M2: devreden açık kalemler kendi belge tarihi / vadesi / sırasıyla
                    for kl in ([] if fg else self._devir_kalemleri(m, c, t)):     # bakım 22 (README İ22-5): fatura görünümü kendi devir kalemleriyle
                        q.ekle(kl["k"], kl["tur"], kl["taraf"], kl["kalan"], kl["tarih"], kl["vade"], kl["sira"])["alinan"] = kl.get("alinan", 0)
                    for kid, kt in sorted(g.kart.items()):
                        if kt["cari"] == c and kt["kaynak"] == "devir":
                            q.devir_karti(kid, kt)
                    q.net()
                elif e.get("kart"):                   # H-03 / Excel kartı: borcun kaynağı kart; kuyruğa yalnız taksitler
                    kt = g.kart[e["kart"]]
                    P = kt.get("odenen", 0) if (kt["kaynak"] == "excel" and self.k.KG5 == "A") else 0
                    q.kart_ac(e["kart"], kt, m.tarih, sira, P)
                elif st == "supheli_transfer" and fifo:
                    if q.R >= 0:
                        q.R += tutar                    # tek kuyruk: kalemler kuyrukta kalır, şüpheli tutar artar
                elif st == "supheli_transfer":
                    q.supheliye(tutar, m.tarih, sira, e.get("kayit"))
                elif st == "supheliden_cikar" and fifo:
                    q.R -= tutar                        # tek kuyruk: kalemler zaten kuyrukta; yalnız şüpheli tutar azalır
                elif st == "supheliden_cikar":
                    if not (m.kaynak in self.kaynaklar and self.kaynaklar[m.kaynak].onceki_surum):
                        q.cikan_borcu_al(e.get("kayit"))      # bakım 29 (README İ29-5)
                    q.supheliden_don(tutar, m.tarih, sira, e.get("kayit"))
                else:
                    o = q.ekle(e.get("k"), st, taraf, tutar, m.tarih, e.get("vade"), sira, link=e.get("link"), kaynak=m.kaynak)
                    if st == "odeme" and taraf == "b" and m.kaynak in self.kaynaklar and self.kaynaklar[m.kaynak].v.get("gider_odemesi"):
                        o["gider"] = True             # bakım 25 (README İ25-6); bakım 26: netleşmeyi girişte geri almaz (İ26-4, gun_sonu)
                        if self.kaynaklar[m.kaynak].v.get("gider_dene"):
                            o["dene"] = o["bekle"] = True      # bakım 26 (README İ26-3): sonradan işaretlemenin denemesi gün sonunda konur
                    if o["link"] and o["link"].startswith("kart_kucult:"):
                        q.kart_kucult(o["link"][12:], o["kalan"], o)   # borçtan düşülen stok iadesi kartı küçültür (karar (4))
                    elif o["link"] and o["link"].startswith("kart_indirim:"):
                        q.kart_indirim(*o["link"][13:].rsplit(":", 1), o)       # bakım 29 (README İ29-1)
                    elif o["link"]:
                        hed = q.hedefler(o["link"])
                        if not hed and dogum.get(o["link"], -1) > ev:   # S55 A: hedef kayıttan SONRA doğuyor → doğduğu gün bağlanır
                            o["bekle"] = True
                            q.bekleyen[o["link"]].append(o)
                        else:
                            q.bagla(o, hed)
                    if o["k"] in q.bekleyen:           # S55 A: bu kalem bekleyen bağların hedefi — bağsız dağılımdan ÖNCE
                        q.bekleyen_bagla(o["k"])
                    q.net()
        q.gun_sonu()
        for kid, kt in sorted(g.kart.items()):        # K-D BM§2 (4) (README KD8 (i)): carinin devir satırı yoksa (M12, bakiye 0) devir kartı yine yeni yılda kayıtlı
            if kt["cari"] == c and kt["kaynak"] == "devir" and kid not in q.kartlar:
                if kt.get("acik_taksitler"):
                    raise AssertionError(f"kâhin hatası: devir kartı {kid} açık taksitli ama carinin devir satırı yok")
                q.devir_karti(kid, kt)
        for link, xs in sorted(q.bekleyen.items()):  # S55 kâhin susar (README U4 a): hedef t'de henüz doğmadı — aradaki dönem
            for o in xs:
                q.susulan_ek.append({"kaynak": o["kaynak"], "neden": "S55_BEKLEYEN_BAG", "tutar": o["kalan"]})
        return q

    def kuyruk(self, c, t, fg=False, fifo=False, olcu=False):
        """Karar (2): bağ hedefinde bağsız kapanmış kısım bulunursa o kısım bağa ayrılır ve kuyruk baştan oynatılır (yakınsayana kadar). fifo: S168 tek kuyruk görünümü
        (yalnız Dosya._s14_plani'nin susma denetimi — README bakım 12 Ş14). olcu: Gider Ödemesi'nin ölçü görünümü (README İ26-5)."""
        anah = (c, t, fg, fifo, olcu)
        if anah in self._kq:
            return self._kq[anah]
        if self.st21:
            self._i16_13_sus(c, t)
        olaylar, susulan = self._kuyruk_olaylari(c, t)
        rezerv, iade_payi = {}, {}
        for _ in range(60):
            q = self._oynat(c, olaylar, rezerv, fg, fifo, t=t, iade_payi=iade_payi, olcu=olcu)
            if not q.cakisma:
                break
            for k_, v in q.yeni_iade.items():
                iade_payi[k_] = iade_payi.get(k_, 0) + v
            for k_, v in q.cakisma.items():
                rezerv[k_] = rezerv.get(k_, 0) + v
        else:
            raise AssertionError(f"kuyruk yakınsamadı: {c} {t}")
        q.alinan_of = None if fg or fifo or olcu else (lambda: self.olcu_alinan(c, t))     # bakım 26 (README İ26-5)
        q.rezerv = dict(rezerv)                       # K-D 2 S-T2-1: yakınsayan ayırmalar (bağ olayı, öğe) → tutar
        q.susulan = susulan + q.susulan_ek
        self._kq[anah] = q
        return q

    def acik_kalemler(self, c, t):
        return self.kuyruk(c, t).acik_ogeler()

    def _i16_13_harita(self, c):
        """Bakım 16 — S-KS35-6 = A + EK-1 M2 (devirli = devirsiz; README İ16-13): devirli dosyada belgesi arşivde (≤ K) olan Mahsup Et'te belgenin K'de bağsız kapanmış kısmı
        kilitte kapanmış sayılır (devirsizdeki ölçü: arşiv kuyruğunda K itibarıyla bağsız tahsis) → aynı kesilen. Kâhinin kurduğu sınıf: Mahsup Et K kilidi altında
        yazılmış (yazılış kilidi ≥ K — K ve öncesi bütün kapanışlar kilitli) ve arşivdeki belge K'de TAMAMEN kapanmış (devirli kuyrukta öğesi yok). (Mahsup Et kimliği, kalem) →
        (belgenin tarafı, K'de kilitli bağsız tahsis toplamı)."""
        anah = ("i1613", c)
        if anah in self._kq:
            return self._kq[anah]
        out = {}
        for did, (arsiv, K) in sorted(self.st21.items()):
            for k in self.kaynaklar.values():
                if k.tur != "mahsup" or k.durum != "aktif" or k.devir is not None or k.tarih <= K or k.kilit is None or k.kilit < K:
                    continue
                for f in (k.v["fatura1"], k.v["fatura2"]):
                    a = arsiv.kaynaklar.get(f)
                    if a is None or a.tarih > K or a.v.get("cari") != c:
                        continue
                    xs = [o for o in arsiv.kuyruk(c, K).ogeler if o["k"] == "fatura:" + f]
                    if xs and not sum(o["kalan"] for o in xs):
                        out[(k.id, "fatura:" + f)] = (xs[0]["taraf"], sum(r["n"] for o in xs for r in o["tahsis"] if r["rev"] and r["n"] > 0))
        self._kq[anah] = out
        return out

    def _i17_2_harita(self, c):
        """Bakım 17 — S-K4B3-2 = B + EK-1 M2 (devirli = devirsiz; README İ17-2): devirli dosyada asıl faturası arşivde (≤ K) olan iadenin küçülteceği kart. Arşivin K kuyruğunda
        faturayı içine almış (tüketen) ve K'de AÇIK (devir kartı olarak yeni yıla geçmiş) kartlar, K'de kalan tüketilen tutarlarıyla. Bağ kimliği → {fatura günü, [[kart, n], …]}."""
        anah = ("i172", c)
        if anah in self._kq:
            return self._kq[anah]
        out = {}
        for did, (arsiv, K) in sorted(self.st21.items()):
            q = arsiv.kuyruk(c, K)
            for o in q.ogeler:
                if o["tur"] != "fatura" or not o["k"] or not o["tuketen"]:
                    continue
                tk = [[kid, n] for kid, n in o["tuketen"] if n > 0 and not q.kartlar.get(kid, {}).get("kapali", True)]
                if tk:
                    out[o["k"]] = {"tarih": o["tarih"], "tuketen": tk}
        self._kq[anah] = out
        return out

    def _i16_13_sus(self, c, t):
        """Bakım 16 — S-KS35-6 = A + M2 (README İ16-13): kâhinin KURMADIĞI devirli birleşimler — Mahsup Et kilit altında yazılmış, belgesi arşivde ve belgenin K kalanı Mahsup Et
        tutarından küçük, AMA belge K'de kısmen açık ya da yazılış kilidi K'den önce (kapanışın bir kısmı S-T2-1 ayırmasına açık): kâhin SUSAR (DENENMEYEN)."""
        for did, (arsiv, K) in sorted(self.st21.items()):
            for k in self.kaynaklar.values():
                if k.tur != "mahsup" or k.durum != "aktif" or k.devir is not None or not (K < k.tarih <= t):
                    continue
                for f in (k.v["fatura1"], k.v["fatura2"]):
                    a = arsiv.kaynaklar.get(f)
                    if a is None or a.tarih > K or a.v.get("cari") != c or k.kilit is None or k.kilit < a.tarih:
                        continue
                    kalan = sum(o["kalan"] for o in arsiv.kuyruk(c, K).ogeler if o["k"] == "fatura:" + f)
                    if kalan < k.v["tutar"] and (kalan or k.kilit < K):
                        raise AssertionError(f"senaryo hatası: İ16-13 — devirli dosyada Mahsup Et {k.id}: arşivdeki {f} belgesinin K kalanı ({kalan}) Mahsup Et tutarından "
                                             f"({k.v['tutar']}) küçük; kesilen devirli kuyrukta kurulmadı — kâhin susar (README İ16-13, DENENMEYEN)")

    def acik_faturalar(self, c, t):
        """Fatura durumu (karar (5)): karşı yönlü faturalar birbirini bağsız kapatmaz — ayrı görünüm."""
        out, sira = {}, []
        q = self.kuyruk(c, t, fg=True)
        # bakım 14 — S213 = B (README İ4): şüpheliye alınmış fatura listede KALANIYLA — CH kuyruğundaki açık kalan + şüpheli kuyruğundaki (M13) açık kalan
        sup = [dict(x, taraf="b") for x in q.supheli if x["kalan"] > 0 and x["tur"] == "fatura"]
        for o in sorted([o for o in q.ogeler if o["kalan"] > 0 and o["tur"] == "fatura"] + sup, key=s2_anahtari):
            if o["k"] not in out:
                out[o["k"]] = {"fatura": o["k"].split(":", 1)[1], "kalan": 0, "vade": o["vade"], "tarih": o["tarih"]}
                sira.append(o["k"])
            out[o["k"]]["kalan"] += o["kalan"] if o["taraf"] == "b" else -o["kalan"]
        return [out[k] for k in sira]

    def _s20b_eksi(self, c, t, af):
        """YALNIZ mutasyon B1A6 içindir (S-KSEML-S20b şık B — kullanıcı A seçti): yedekten gelen Mahsup Et'in açığı aşan kısmı aşılan fatura satırında EKSİ görünür. Kâhinin kuralı bu DEĞİL
        (README İ22-4: satış faturası 0, fazla carinin avansı)."""
        out = [dict(x) for x in af]
        for fid, cc, n, tarih in getattr(self, "yedek_fazla", []):
            if cc == c and tarih <= t:
                out.append({"fatura": fid, "kalan": -n, "vade": tarih, "tarih": tarih})
        return out

    def af_devir_ayrisma(self, c, t, af):
        """K-D 3 (README KD3-17 (iv)): devirli dosyada (st21 kaydı olan yeni yıl) Açık Faturalar görünümü devirsiz eşinkinden (arşiv + bu dosyanın kendi kayıtları, aynı kilit)
        ayrışıyor mu. Bakım 22 (README İ22-5): ayrışma artık kâhin hatasıdır (Model.rapor)."""
        for did, (arsiv, K) in sorted(self.st21.items()):
            if t > K and devirsiz_dosya(arsiv, self, did).acik_faturalar(c, t) != af:
                return True
        return False

    def s213_ayrisma(self, c, t):
        """Bakım 14 (README İ4, KULLANICIYA SORULMALI 3): şüpheli faturanın bir kısmı Değersiz yazılmışsa Açık Faturalar'da yeri kararda yok → o carinin raporu susar."""
        return any(x.get("degersiz") and x["tur"] == "fatura" for x in self.kuyruk(c, t, fg=True).supheli)

    def gecikmis(self, c, t):
        """B1 A + S1 A + M1f: vadesi geçmiş (vade < t) açık borç kalemleri; şüpheli kuyruğu ayrı (S3 A)."""
        q = self.kuyruk(c, t)
        top, detay = 0, []
        for o in q.acik("b"):
            if self.k.B1 != "A" and o["tur"] == "fatura":
                continue
            if o["vade"] < t:
                top += o["kalan"]
                detay.append({"kalem": o["k"], "vade": o["vade"], "kalan": o["kalan"]})
        sup = sum(x["kalan"] for x in q.supheli)
        out = {"cari": c, "tarih": t, "gecikmis": top, "supheli": sup, "detay": detay}
        if q.susulan:
            out["kahin_susuyor"] = q.susulan
        return out

    def etkin_soz(self, c, t):
        """S52 A (README W12): carinin t'deki geçerli Ödeme Sözü = tarihi ≤ t olan EN SON girilmiş söz (yeni söz öncekinin yerine)."""
        ss = [s for s in self.sozler if s["cari"] == c and s["tarih"] <= t]
        return ss[-1] if ss else None

    def soz_durumu(self, c, t, g):
        """S52 A (README W13) + S72 A + S73 A (kullanıcı 06.11 13:41; README bakım 9 P1–P3): None (söz yok / geçti / gecikmiş yok) ya da "soz" (etkin:
        sözün girildiği gün ≤ t ≤ söz tarihi — söz günü DAHİL, S72; söz carinin BÜTÜN borcunu kapsar, söz süresinde geciken kalem dahil, S73). Bakım 8'in
        W14 susmaları (S52_SOZ_GUNU, S52_YENI_GECIKME) kalktı."""
        s = self.etkin_soz(c, t)
        if s is None or g["gecikmis"] <= 0 or t > s["soz_tarihi"]:
            return None
        return "soz"

    def hatirlatma(self, t):
        """Ödeme Hatırlatma seçimi (S3 A + S7 A, kullanıcı 21:08): şüpheli kaydı AÇIK (128 > 0) cari otomatik listeye girmez; "Şüpheli
        Alacağı Var" etiketiyle görünür, elle seçilirse iletide şüphelisiz gecikmiş tutar (elle).
        S52 A (README W13) + S72 / S73 A (bakım 9 P1, P2): etkin Ödeme Sözü olan cari (söz günü dahil) otomatik listeye girmez, "Ödeme Sözü Var"
        (odeme_sozu_var {cari: bütün gecikmiş}); borç gecikmiş sayılır. S55 susması (U4) sözden önce."""
        oto, sup, elle, soz, sus = {}, [], {}, {}, []
        for c in sorted(self.tanim["cariler"]):
            g = self.gecikmis(c, t)
            if g["supheli"] > 0:
                sup.append(c)
                if g["gecikmis"] > 0:
                    elle[c] = g["gecikmis"]
                continue
            s55 = [x["neden"] for x in g.get("kahin_susuyor", []) if x["neden"].startswith("S55")]
            if s55:                                   # S55 (README U4): bekleyen bağ / fazla — gecikmiş iki okumalı, kâhin susar
                sus.append({"cari": c, "neden": s55[0]})
                continue
            durum = self.soz_durumu(c, t, g)
            if durum == "soz":
                soz[c] = g["gecikmis"]
            elif g["gecikmis"] > 0:
                oto[c] = g["gecikmis"]
        out = {"tarih": t, "otomatik": oto, "supheli_etiketli": sup, "elle": elle}
        if soz:
            out["odeme_sozu_var"] = soz
        if sus:
            out["kahin_susuyor"] = sus
        return out

    def kg16_bekleyen(self, t):
        """S47 A (README W3): t'de etkin, tarihi ≤ t, onay / red bekleyen KG-16 adayı var mı."""
        return any(a["onay"] is None and a["tarih"] <= t for a in self.gecis().kg16.values())

    def acilis_olabilir_raporu(self, t):
        """S47 / S51 (README W3): "Açılış Olabilir Kayıtlar" — tarih, giriş sırası."""
        durum = {None: "bekliyor", True: "onaylandi", False: "reddedildi"}
        return [{"kaynak": i, "cari": a["cari"], "yon": a["yon"], "tutar": a["tutar"], "tarih": a["tarih"], "durum": durum[a["onay"]]}
                for i, a in sorted(self.gecis().kg16.items(), key=lambda x: (x[1]["tarih"], x[1]["seq"])) if a["tarih"] <= t]

    def defter_mutabakati_bilgi(self, t):
        """S53 A (README W15): kilitsiz geçmiş yıl (yıl < yil(t), tarih > kilit) güncel kuralla 2.4.9 kuralından ayrışıyorsa Defter Mutabakatı bilgisi
        "Kilitlenmemiş geçmiş yıl yeni kuralla hesaplandı" + "yılı kilitleyin"; kayıt var ama fark yoksa ölçülmez (iki okuma — sunum)."""
        y0, L = yil(t), self.kilit

        def yillik(ms):
            out = defaultdict(lambda: defaultdict(int))
            for m in ms:
                if yil(m.tarih) < y0 and (L is None or m.tarih > L) and m.tarih <= t:
                    for s in m.satirlar:
                        out[yil(m.tarih)][(s["h"], s["c"])] += s["b"] - s["a"]
            return out
        yeni = yillik(self.gecis().maddeler)
        eski = yillik(Gecis(self, kural="2.4.9").kos().maddeler)
        bilgi, olculmeyen = [], []
        for y in sorted(set(yeni) | set(eski)):
            a, b = yeni.get(y, {}), eski.get(y, {})
            if any(a.get(k, 0) != b.get(k, 0) for k in set(a) | set(b)):
                bilgi.append({"kod": "KILITSIZ_GECMIS_YIL_YENI_KURAL", "yil": y, "oneri": "YILI_KILITLEYIN"})
            else:
                olculmeyen.append(y)
        return {"bilgi": bilgi, "olculmeyen": olculmeyen}

    def donem_toplamlari(self, a, b):
        """K-D 3 — S-UZ-1 = A (KULLANICI KARARI 27.11 15:23; README KD3-3): dönemin satış / tahsilat / ödeme toplamları (kâhinin satış / tahsilat / ödeme raporu dili; en küçük ek).
        Devirle gelen kaynaklar (cari açılışı, açık kalem, taksit kartının K'ye kadar ödeneni, evrak, banka …) toplamlara GİRMEZ — devir cari açılışı AYRI satırda (`devir_acilis`).
        03.10.2026 kuralı yalnız Excel'den elle girilen açılışa: Kayıt Tarihi dönemdeki Excel kartının önceden ödeneni tahsilata DAHİL (`excel_onceden_odenen`)."""
        top = {"satis": 0, "tahsilat": 0, "excel_onceden_odenen": 0, "odeme": 0}
        cariler, acilis = defaultdict(lambda: dict(top, devir_acilis=0)), {}
        for k in sorted(self.kaynaklar.values(), key=lambda x: x.seq):
            # bakım 16 — S-SUR7-2 = A (KULLANICI; README İ16-16): Excel kartının önceden ödeneni Tahsilat toplamlarında YÜKLEME GÜNÜNDE (yükleme anının İstanbul yerel günü; yoksa
            # Kayıt Tarihi); defter / modül Kayıt Tarihi'nde aynen (S-SUR7-1)
            tt = yerel_gun(k.v["yukleme_ani"]) if (k.tur == "taksit_excel" and k.v.get("yukleme_ani")) else k.tarih
            if k.durum != "aktif" or not (a <= tt <= b):
                continue
            v = k.v
            c = v.get("cari") or (v.get("kart_kaydi") or {}).get("cari")
            if k.devir is not None:                  # S-UZ-1 = A: devir açılışları yalnız bakiyede
                if k.tur == "devir_cari":
                    acilis[c] = acilis.get(c, 0) + v["tutar"]
                    cariler[c]["devir_acilis"] += v["tutar"]
                continue
            if k.tur == "satis_faturasi":
                x = {"satis": v["M"] + v.get("K", 0) - v.get("T", 0)}
            elif k.tur == "tahsilat":
                x = {"tahsilat": v["tutar"]}
            elif k.tur == "taksit_excel":            # 03.10.2026: Excel'den gelen önceden ödenen tahsilat toplamına DAHİL
                x = {"tahsilat": v.get("odenen", 0), "excel_onceden_odenen": v.get("odenen", 0)}
            elif k.tur == "odeme":                   # ciro ödemesinin tutarı evraktan (T-08)
                x = {"odeme": v["tutar"] if v.get("tutar") is not None else self.gecis().evrak[v["evrak"]]["tutar"]}
            else:
                continue
            for a_, n in x.items():
                top[a_] += n
                cariler[c][a_] += n
        out = dict(top, devir_acilis=acilis, devir_acilis_toplam=sum(acilis.values()))
        out["cariler"] = {c: dict(x) for c, x in sorted(cariler.items()) if any(x.values())}
        return out

    def kartlar_raporu(self, c, t):
        q = self.kuyruk(c, t)
        out = {}
        for kid, kk in sorted(q.kartlar.items()):
            kalani = kk["kalani"]
            if kk["kapali"] and kk["kaynak"] == "devir" and not kalani:
                # bakım 25 — S-KD3-3 = a (README İ25-5): K'de kapalı kartın kalanı devirle ayrı açık kalem geldi; yalnız raporda kartının altında
                kalani = [o for o in q.ogeler if o["k"] == "kart_kalani:" + kid]
            tak = [o for o in kk["taksitler"] + kalani if o["tutar"] - o["kucultme"] > 0]
            out[kid] = {"kapali": kk["kapali"], "taksitler": [{"vade": o["vade"], "tutar": o["tutar"] - o["kucultme"], "kalan": o["kalan"], **({"indirim": o["indirim"]} if o.get("indirim") else {})}
                                                             for o in sorted(tak, key=s2_anahtari)]}
        return out

    # -- dondurma (Ç3) ve kural farkı (KG-15)
    def kural_farki_yillik(self):
        """Donmuş (eski kural) ile güncel türetme farkı; (hesap, cari, mali yıl) boyutunda (EK-1 M7). B14 (README W18): Kural Farkı Düzeltme Fişi alt defter
        hesaplarını düzeltmez — fişten sonra yalnız alt defter farkı kalır (BİLİNEN SINIR; Kilidi Aç → Yeniden Kilitle)."""
        if self.donmus is None:
            return {}
        if self.aktif_kf() is not None:            # bakım 13 — S197 = B: ters kaydedilen fiş farkı düzeltmiş sayılmaz (README Ü15)
            return {k: v for k, v in self._kural_farki_ham().items() if alt_defter_mi(k[0])}
        return self._kural_farki_ham()

    def _kural_farki_ham(self):
        guncel = defaultdict(int)
        for m in self.gecis().maddeler:
            if m.tarih <= self.donmus_sinir:
                for s in m.satirlar:
                    guncel[(s["h"], s["c"], yil(m.tarih))] += s["b"] - s["a"]
        for m in self.donmus:
            for s in m.satirlar:
                guncel[(s["h"], s["c"], yil(m.tarih))] -= s["b"] - s["a"]
        return {k: v for k, v in guncel.items() if v}

    def _etkin_kf(self, t):
        kf = self.aktif_kf()
        f = next((x for x in self.fisler if x.id == kf), None) if kf is not None else None
        return f if f is not None and f.tarih <= t else None

    def kural_farki_bilanco(self, t):
        """Bakım 23 (README İ23-15): "Kural Değişikliği Farkı" nedeni t tarihli Bilanço'da — t'ye kadar geçerli düzeltme fişi yoksa HAM fark (K-2); varsa yalnız fişin düzeltmediği alt
        defter farkı (B14; K-1: kalan 0 → neden yok); kilit YOKKEN geçerli fişin tamamı fazladır (S-C6ON-1 = A)."""
        f = self._etkin_kf(t)
        if f is not None:
            return self.kilit is None or bool(self.kural_farki(t))
        return self.donmus is not None and bool(self._kural_farki_ham())

    def kural_farki_gt(self, a, b):
        """Bakım 23 — K-3 (README İ23-15): farkın [a, b] aralığında gelir / gider hesaplarına düşen kısmı varsa Gelir Tablosu'nda da neden."""
        f = self._etkin_kf(b)
        if f is not None:
            return self.kilit is None and f.tarih >= a and any(sonuc_hesabi(s["h"]) for s in f.satirlar)
        if self.donmus is None:
            return False
        fark = defaultdict(int)
        for isaret, ms in ((1, self.gecis().maddeler), (-1, self.donmus)):
            for m in ms:
                if a <= m.tarih <= min(b, self.donmus_sinir) and m.sinif not in GT_DISI:
                    for s in m.satirlar:
                        if sonuc_hesabi(s["h"]):
                            fark[s["h"]] += isaret * (s["b"] - s["a"])
        return any(fark.values())

    def kdv_ozeti(self, ay):
        """Bakım 23: KDV Özeti'nin iki toplamı — dönemi `ay` olan 391 / 191 neti, KDV mahsup fişleri ve onların ters kayıtları hariç (V-01'in H ve İ'si)."""
        haric = {f.id for f in self.fisler if f.tur == "kdv_mahsup" or (f.tur == "ters" and f.ek.get("kdv"))}
        et = kdv_etiketleri(self, "9999-12-31", haric)
        return {"ay": ay, "hesaplanan": -et.get(("391", ay), 0), "indirilecek": et.get(("191", ay), 0)}

    def mahsuplu_ay(self, ay):
        return any(f.tur == "kdv_mahsup" and f.ek.get("ay") == ay and f.ters is None for f in self.fisler)

    def excel_eski_pencere(self, c, t):
        """Bakım 16 (README İ16-10): t, c'nin eski kurallı (2.4.9 kilidi içinde Kayıt Tarihi'li) bir Excel kartının Kayıt Tarihi ile ödenenin yükleme günü arasında mı."""
        g = self.gecis()
        for k in self.kaynaklar.values():
            if k.tur == "taksit_excel" and k.durum == "aktif" and k.v.get("cari") == c and k.v.get("odenen"):
                yp = excel_eski_yukleme_gunu(g, k)
                if yp is not None and k.tarih <= t < yp:
                    return True
        return False

    def kural_farki_onerisi(self):
        """Bakım 16 — S-SONDA-K1 = A (KULLANICI; README İ16-9): Kural Farkı Düzeltme ekranının önerisi. Etkin fiş varken düzeltilecek (alt defter dışı) fark KALMADIYSA fişin TAMAMI
        fazla → yeni fiş değil "fazla fiş — Ters Kaydet" (kilit hangi günde olursa olsun; kilitsizken de). Etkin fiş yokken fark varsa bugünkü yeni fiş önerisi; fiş varken fark fişle
        tutmuyorsa (kısmen fazla / eksik) bugünkü fark fişi önerisi — tutarı programın (kâhin yalnız türünü söyler)."""
        ham = {k: v for k, v in (self._kural_farki_ham() if self.donmus is not None else {}).items() if not alt_defter_mi(k[0])}
        kf = self.aktif_kf()
        if kf is not None:
            if not ham:
                return {"oneri": "fazla_fis", "fis": kf}
            f = next(x for x in self.fisler if x.id == kf)
            fy = yil(f.tarih)
            beklenen = defaultdict(int)
            for (h, c, y), v in ham.items():
                beklenen[("681" if v > 0 else "671") if (sonuc_hesabi(h) and y < fy) else h, c] += v
            for s in f.satirlar:
                beklenen[(s["h"], s["c"])] -= s["b"] - s["a"]
            return {"oneri": "fark_fisi"} if any(beklenen.values()) else {"oneri": "yok"}
        if ham:
            top = defaultdict(int)
            for (h, c, y), v in ham.items():
                top[(h, c)] += v
            return {"oneri": "yeni_fis", "fark": {anahtar(*k): v for k, v in sorted(top.items(), key=lambda x: (x[0][0], x[0][1] or "")) if v}}
        return {"oneri": "yok"}

    def kural_farki(self, t=None):
        top = defaultdict(int)
        for (h, c, y), v in self.kural_farki_yillik().items():
            top[(h, c)] += v
        return {anahtar(*k): v for k, v in sorted(top.items(), key=lambda x: (x[0][0], x[0][1] or "")) if v}


# ------------------------------------------------------------------------------------------------ model (senaryo koşucusu)
KAYNAK_TURLERI = {
    "kasa_acilis", "cari_acilis", "banka_acilis", "kart_acilis", "kredi_acilis", "stok_acilis", "evrak_acilis", "taksit_excel",
    "satis_faturasi", "alis_faturasi", "satis_iade_faturasi", "alis_iade_faturasi", "esmm", "gelen_smm", "mahsup", "taslak",
    "tahsilat", "odeme", "kayit_tahsilati", "kasa_giris", "kasa_cikis", "bankadan_kasaya", "kasadan_bankaya", "banka_transfer",
    "banka_masraf", "banka_masraf_faturali", "faiz_geliri", "faiz_gideri", "banka_diger_gelir", "banka_diger_gider", "planli_islem",
    "hesapsiz_hareket", "kart_borcuna_aktar", "pos_aktar", "pos_komisyon_faturasi", "pos_iade", "kart_harcama", "kart_borc_odeme",
    "kart_faiz", "kredi_kullan", "kredi_odeme", "evrak_tahsile_ver", "evrak_bankadan_geri_al", "evrak_tahsil", "evrak_karsiliksiz",
    "verilen_evrak_ode", "verilen_evrak_geri_al", "taksit_karti", "taksit_kapat", "vergi_odeme", "gecikme_zammi", "supheliye_al",
    "karsilik_ayir", "degersiz_yaz", "supheliden_cikar", "stok_giris", "stok_cikis_satis", "stok_musteri_iadesi",
    "stok_tedarikci_iadesi", "stok_duzeltme", "borc_yaz", "alacak_yaz", "ters", "carisiz_evrak",
    "hesapsiz_pos", "devir_kapanisi",                 # K-D 2 (README KD2-6)
}
EVRAK_ISLEMLERI = {"evrak_tahsile_ver", "evrak_bankadan_geri_al", "evrak_tahsil", "evrak_karsiliksiz", "verilen_evrak_ode",
                   "verilen_evrak_geri_al", "odeme"}


class Model:
    def __init__(self, senaryo, kurallar=None):
        self.s = senaryo
        self.k = kurallar or Kurallar()
        self.sayac = Sayac()
        self.tanim = {x: dict(senaryo.get(x, {})) for x in ("cariler", "bankalar", "poslar", "kartlar", "krediler", "urunler")}
        self.canli = Dosya(self.tanim, self.k, self.sayac, "canli", senaryo.get("defter_turu", "bilanco"))
        self.arsivler, self.devirler = [], []
        self.raporlar, self.redler, self.uyarilar = {}, [], []
        self.no = 0
        self.s192_sus = []                            # bakım 13 (Ü14): kalem raporu susmaları
        # bakım 13 (A2, Ü6): senaryoda göç (2.4.9 kilidi) varsa ondan önceki dönem 2.4.9 programıdır
        self.canli.guncelleme_bekliyor = any(o.get("tur") == "donem_kilitle" and o.get("kural") == "2.4.9" for o in senaryo.get("olaylar", []))

    # -- olay
    def kos(self):
        for i, o in enumerate(self.s["olaylar"]):
            self.no = i + 1
            try:
                self.uygula(o, self.canli)
            except Red as r:
                self.redler.append(dict({"olay": i + 1, "tur": o["tur"], "kod": r.kod, "neden": r.neden},
                                        **({"nedenler": r.nedenler} if r.nedenler is not None else {}), **(r.ek or {})))
        return self.sonuc()

    def dosya(self, ad):
        if ad in (None, "canli"):
            return self.canli
        if ad == "arsiv":
            return self.arsivler[-1]
        if ad.startswith("arsiv:"):
            return self.arsivler[int(ad.split(":")[1])]
        raise KeyError(ad)

    def uygula(self, o, d):
        tur = o["tur"]
        if tur == "rapor":
            return self.rapor(o)
        if tur == "devir":
            return self.devir(o)
        if tur == "devri_yenile":
            return self.devri_yenile(o)
        if tur == "devri_geri_al":
            return self.devri_geri_al(o)
        if tur in KAYNAK_TURLERI:
            return self.kaynak(o, d)
        return getattr(self, "_o_" + tur)(o, d)

    def kaynak(self, o, d):
        tur, tarih = o["tur"], o["tarih"]
        kk_ = d.kaynaklar.get(o.get("taksit_karti") or (o.get("kart") if tur == "taksit_kapat" else None) or "")
        if kk_ is not None and kk_.s210:
            raise AssertionError(f"senaryo hatası: S210 — iptalle kapanmış karta ({kk_.id}) sonradan {tur}; kabul / ret kararda yok — kâhin susar (README bakım 14 İ2, "
                                 "KULLANICIYA SORULMALI 2)")
        d.kilit_denetimi(tarih)
        if tur == "tahsilat" and o.get("taksit_karti") and not o.get("yedekten"):
            kt = d.gecis().kart.get(o["taksit_karti"], {})      # devirden gelen kart da (yeni yıl dosyasında kaydı devir satırıyla)
            if kt.get("kapali") and kt.get("ilk_kaynak") != "iptal":
                # bakım 23 — KS41-5 = A (KULLANICI 12.12; README İ23-16): Kartı Kapat görmüş, yeniden açılmamış karta Taksit Tahsilatı girilemez
                raise Red("KART_KAPALI", o["taksit_karti"])
        # S20 A (README Y15): yedekten gelen eski sürüm verisi ("yedekten": geri yüklenen yedekte / göç verisinde vardı) aynen — S12 ve açılışın R8'i
        # yalnız YENİ kayıtta
        yedek = bool(o.get("yedekten"))
        v = {k: x for k, x in o.items() if k not in ("tur", "tarih", "id", "yedekten")}
        self._denetle(tur, tarih, v, d, yedek)
        if tur not in ("kasa_acilis", "devir_kasa") and not yedek:
            self._kasa_acilis_oncesi(d, tarih, lambda dd: dd.kaynak_ekle(tur, tarih, copy.deepcopy(v), o.get("id")).id)
        k = d.kaynak_ekle(tur, tarih, v, o.get("id"), geri=yedek)
        k.onceki_surum = yedek or d.guncelleme_bekliyor     # bakım 28 — S-258-63 = A (README İ28-6)
        d.degisti()
        if tur == "degersiz_yaz" and not k.onceki_surum:
            # bakım 29 — S-258-104, -50 = A (README İ29-7): dağılım yazılırken bellidir, satırla saklanır
            q, xs = d.kuyruk(v["cari"], "9999-12-31"), {}
            for kalem, n in q.deg_dagilim.get(k.seq, []):
                xs[q.borcu(kalem)] = xs.get(q.borcu(kalem), 0) + n
            k.deg_borc = sorted(xs.items())
            d.degisti()
        k.eski = yedek                                # KG-16 "göçte" / S47 "eski kayıt" (README W1)
        c = v.get("cari")
        if (c in self.tanim["cariler"] and any(x.tur == "supheliye_al" and x.durum == "aktif" and x.v.get("cari") == c for x in d.kaynaklar.values())
                and any(r["kalan"] > 0 for r in d.gecis().supheli.get(c, [])) and d.bakiyeler().get((d.cari_hesap(c), c), 0) < 0):
            # bakım 13 — S155 = A (README Ü20): kayıttan sonra carinin toplam borcu açık şüpheliden az; bu kayıt türünde kural kâhinde kurulmadı → susar
            raise AssertionError(f"senaryo hatası: S155 — {tur} ({k.id}) sonrası şüpheli açık carinin ({c}) toplam 120'si eksi; kâhin bu kayıt türünde S155'i kurmadı, "
                                 "susar (README bakım 13 Ü20)")
        return k

    @staticmethod
    def _kasa_acilis_oncesi(d, tarih, dene):
        """S12 A (kullanıcı 06.11 03:35; README bakım 3 T9–T13): Kasa açılışından ÖNCE tarihli Kasa hareketi reddedilir (409; bankadaki
        bank-before-opening'in karşılığı) — yeni kayıt da düzeltme de, kaydın TAMAMI. Kasa hareketi = 100'e yazan her kaynak (("kasa",) modül
        hareketi; R8 ve kasa_acilis_ilk ile aynı tanım). Aynı gün olur (açılış günün başı); açılışsız Kasa'da kural yok. dene(dd): kaydı
        kopyaya uygular, kimliğini döndürür (kopyanın sayacı ayrı — asıl dosyanın sıra numaraları değişmez)."""
        a0 = min((k.tarih for k in d.kaynaklar.values() if k.tur in ("kasa_acilis", "devir_kasa") and k.durum == "aktif"), default=None)
        if a0 is None or tarih >= a0:
            return
        dd = d.kopya()
        dd.sayac = Sayac()
        dd.sayac.n = d.sayac.n
        kid = dene(dd)
        once = [t for (t, anah, _) in dd.gecis()._modk.get(kid, []) if anah == ("kasa",) and t < a0]
        if once:
            raise Red("KASA_ACILIS_ONCE", f"Kasa hareketi {min(once)} < Kasa açılışı {a0}")

    def _denetle(self, tur, tarih, v, d, yedek=False):
        """Olay anında reddedilmesi gereken istekler (program 4xx)."""
        if tur == "mahsup":
            self._mahsup_acik_siniri(tarih, v, d, yedek)
        ia = v.get("indirim_ayi")
        if ia and (ia < tarih[:7] or ia > f"{int(tarih[:4]) + 1}-12"):
            # bakım 13 — A3 KG-7 (KAPSAM + EK-1 M8 1.1; README Ü8): KDV İndirim Dönemi belge ayından önce ya da izleyen yılın Aralık'ından sonra olamaz
            raise Red("KDV_INDIRIM_DONEMI", f"{ia}: belge ayı {tarih[:7]} … {int(tarih[:4]) + 1}-12 dışında")
        if tur == "tahsilat" and v.get("yol") == "kart" and self.tanim["cariler"][v["cari"]]["tur"] == "musteri" and not any(
                k.tur == "odeme" and k.durum == "aktif" and k.v.get("cari") == v["cari"] and k.v.get("yol") == "kart" for k in d.kaynaklar.values()):
            raise AssertionError("senaryo hatası: P1-b — müşteride 'Kredi Kartına İade' yalnız caride kartla Ödeme varsa; kurulamaz giriş, kâhin susar (README bakım 13 Ü18)")
        if tur == "satis_iade_faturasi" and v.get("asil_fatura") and not yedek:
            hav = d.havuz()                          # bakım 29 — S-258-27 = A, S-258-99 = A (README İ29-8): iade faturanın değersiz yazılmamış kısmına sığmalı
            f, D = hav.get(v["asil_fatura"]), self._degersiz_yazilan(d, v["cari"], "fatura:" + v["asil_fatura"])
            if f is not None and D and self._belge_tutari(v) > self._belge_tutari(f.v) - D - sum(
                    self._belge_tutari(x.v) for x in hav.values() if x.tur == tur and x.durum == "aktif" and x.v.get("asil_fatura") == f.id):
                raise Red("BORC_DEGERSIZ", f"{f.id}: {D} değersiz yazılmış — önce Değersiz satırını silin, sonra iadeyi girin, kalanı yeniden yazın")
        if tur == "stok_musteri_iadesi" and v.get("karsi") == "cari" and not yedek:
            self._stok_iade_siniri(d, v)
        if tur == "alacak_yaz" and v.get("taksit_karti") and (v.get("neden") != "indirim" or v.get("indirim_bicimi") not in ("esit", "son")
                                                              or d.gecis().kart.get(v["taksit_karti"], {}).get("cari") != v["cari"]):
            raise AssertionError("senaryo hatası: İ29-1 — taksit indirimi: neden `indirim`, `indirim_bicimi` esit / son, carinin etkin kartı")
        if tur == "kasa_acilis":                     # M-01: bir kez, ilk hareketten önce
            if any(k.tur == "kasa_acilis" and k.durum == "aktif" for k in d.kaynaklar.values()):
                raise Red("KASA_ACILIS_TEKRAR")
            if not yedek and any(x[3] == ("kasa",) and x[0] < tarih for x in d.gecis().mod):
                raise Red("KASA_ACILIS_SONRA", "kasada açılıştan önce hareket var")
        if tur == "supheliye_al":                    # J-01: ≤ carinin borç bakiyesi
            c = v["cari"]
            bak = d.cari_bakiyeler(tarih).get((d.cari_hesap(c), c), 0)      # bakım 23 (README İ23-4): cari görünümü
            if v["tutar"] > bak:
                raise Red("SUPHELI_FAZLA", f"{v['tutar']} > carinin borç bakiyesi {bak}")
        if tur == "karsilik_ayir":                   # J-02 / kabul K5: kayıt başına ≤ kalan şüpheli − mevcut karşılık (EK-2 31: kayıt zorunlu)
            r = d.gecis().karsilik_hedefi(v["cari"], Gecis._kayit_gerek(v))
            if r is None or v["tutar"] > r["kalan"] - r["karsilik"]:
                raise Red("KARSILIK_FAZLA")
        if tur in ("degersiz_yaz", "supheliden_cikar"):
            r = d.gecis().karsilik_hedefi(v["cari"], Gecis._kayit_gerek(v))
            if r is None:
                raise Red("SUPHELI_YOK")
            if tur == "degersiz_yaz" and v.get("tutar") is not None and not 0 < v["tutar"] <= r["kalan"]:
                raise Red("DEGERSIZ_FAZLA", f"{v['tutar']} > şüpheli kalan {r['kalan']}")   # bakım 23 (README İ23-12)
        if v.get("neden") is not None and (tur != "alacak_yaz" or v["neden"] not in ("indirim", "diger") or self.tanim["cariler"][v["cari"]]["tur"] != "musteri"):
            raise AssertionError("senaryo hatası: S-MMI-2 — Neden seçimi yalnız müşteride Alacak Yaz'da (indirim / diger); kurulamaz giriş (README İ23-10)")
        if tur == "tahsilat" and (v.get("normal_cari") or v.get("fatura")):   # plan §3.11b/2 (a)–(b) SINIR
            acik = [r for r in d.gecis().supheli.get(v["cari"], []) if r["kalan"] > 0 and r["tarih"] <= tarih]
            # S39 A (README X1–X6): faturaya bağlı Kredi Kartına İade de S14 / S25 kuralıyla (bakım 5'in Z8 susması kalktı)
            bak = d.cari_bakiyeler(tarih).get((d.cari_hesap(v["cari"]), v["cari"]), 0)      # bakım 23 (README İ23-4)
            if acik and v.get("fatura") and v.get("yol") in S14_YOLLARI:
                self._s181_sinir(d, tarih, v, bak)       # S181 = B (README bakım 12 Ş13, Ş15): 128 payı dışındaki kısım (fazla dahil) sınırda
            elif acik and v["tutar"] > bak:
                raise Red("SUPHELI_NORMAL_ASIM", f"{v['tutar']} > 120 bakiyesi {bak}")
        elif tur == "tahsilat" and v.get("taksit_karti"):
            # bakım 13 — A7 s108, S155 = A "bütün kayıt türlerinde" (README Ü20): taksit kartı tahsilatının 120'ye düşen kısmı (K3 kart kapısıyla şüpheliden düşmeyen) sınırda;
            # ölçü bakım 12 Ş13 (kaydın günündeki 120, kayıt hariç); toplam ölçüyle ayrışırsa kâhin susar
            if any(r["kalan"] > 0 and r["tarih"] <= tarih for r in d.gecis().supheli.get(v["cari"], [])):
                ch = (d.cari_hesap(v["cari"]), v["cari"])
                bak, top = d.cari_bakiyeler(tarih).get(ch, 0), d.bakiyeler().get(ch, 0)
                dd = d.kopya()
                dd.sayac = Sayac()
                dd.sayac.n = d.sayac.n
                kid = dd.kaynak_ekle("tahsilat", tarih, copy.deepcopy(v)).id
                normal = v["tutar"] - sum(x["a"] for m in dd.gecis()._emit.get(kid, []) for x in m.satirlar if x["h"] == "128")
                if (normal > bak) != (normal > top):
                    raise AssertionError(f"senaryo hatası: S155 — taksit tahsilatının 120'ye düşen {normal}: kaydın günündeki 120 ({bak}) ile toplam 120 ({top}) ayrı sonuç "
                                         "veriyor; kâhin susar (README bakım 13 Ü20, bakım 12 KULLANICIYA SORULMALI 4)")
                if normal > bak:
                    raise Red("SUPHELI_NORMAL_ASIM", f"taksit tahsilatının 120'ye düşen {normal} > kaydın günündeki 120 bakiyesi {bak} (S155)")
        if tur in EVRAK_ISLEMLERI and tur != "odeme":
            e = d.gecis().evrak.get(v["evrak"])
            gerek = {"evrak_tahsile_ver": ("portfoy",), "evrak_bankadan_geri_al": ("tahsilde",), "evrak_tahsil": ("portfoy", "tahsilde"),
                     "evrak_karsiliksiz": ("portfoy", "tahsilde", "ciro"), "verilen_evrak_ode": ("verildi",),
                     "verilen_evrak_geri_al": ("verildi",)}[tur]
            if e is None or e["durum"] not in gerek:
                raise Red("EVRAK_DURUMU", f"{v['evrak']} {e and e['durum']}")
        if tur == "odeme" and v.get("yol") == "ciro":
            e = d.gecis().evrak.get(v["evrak"])
            if e is None or e["durum"] != "portfoy":
                raise Red("EVRAK_DURUMU")
        if tur == "odeme" and v.get("gider_odemesi"):
            self._gider_denetle(d, tarih, v)
            v["gider_A"] = self._gider_A(d, v["cari"], tarih, v["tutar"])
        if tur == "pos_iade":
            # bakım 15 — S-SUR-1 = B (README İ15-9; girdi §1.2 "aşan iade RET"): POS iadelerinin toplamı iade edilen tahsilatın tutarını aşamaz
            # bakım 18 (README İ18-1 (c)): devirli dosyada arşivdeki tahsilat ve iadeleri de sayılır (devirli = devirsiz); kimliğe göre tekil (dosyanınki öncelikli)
            hav = {}
            for x in [a for a, _ in d.st21.values()] + [d]:
                hav.update(x.kaynaklar)
            tk = hav.get(v["tahsilat"])
            if tk is not None and tk.v.get("kaynak"):
                raise AssertionError(f"senaryo hatası: İ18-5 — kayıt / stok kaynaklı POS tahsilatının ({v['tahsilat']}) iadesi dilde yok — kâhin susar (README İ18-5)")
            onceki = sum(x.v["tutar"] for x in hav.values() if x.tur == "pos_iade" and x.durum == "aktif" and x.v.get("tahsilat") == v["tahsilat"])
            if tk is not None and onceki + v["tutar"] > tk.v["tutar"]:
                raise Red("POS_IADE_ASIMI", f"POS iadeleri {onceki + v['tutar']} > tahsilat {tk.v['tutar']}")

    # -- bakım 29 — S-258-99, S-258-116, S-258-128 (3) = A (README İ29-8, İ29-9): değersiz yazılmış borç
    @staticmethod
    def _belge_tutari(v):
        return v["M"] + v.get("K", 0) - v.get("T", 0)

    @staticmethod
    def _degersiz_yazilan(d, c, borc):
        return sum(n for x in d.havuz().values() if x.tur == "degersiz_yaz" and x.durum == "aktif" and x.v["cari"] == c and x.deg_borc for b, n in x.deg_borc if b == borc)

    def _degersiz_borc_reddi(self, d, k, dg=None):
        """k'nin silinmesi (dg None) ya da dg ile azaltılması, o borca değersiz yazılanın altına inerse red. Taksit kartında yalnız silme."""
        on = {"satis_faturasi": "fatura", "borc_yaz": "borc", "stok_cikis_satis": "stok", "taksit_karti": "kart", "taksit_excel": "kart"}.get(k.tur)
        c = k.v.get("cari")
        if on is None or c is None or k.durum != "aktif":
            return
        borc = f"{on}:{k.id}"
        D = self._degersiz_yazilan(d, c, borc) or (self._degersiz_yazilan(d, c, d.kuyruk(c, "9999-12-31").borcu(borc)) if on == "kart" else 0)
        if dg is None:
            yeni = 0
        elif on == "kart" or not set(dg) & {"M", "K", "T", "tutar"}:
            return
        else:
            v = dict(k.v, **dg)
            yeni = v["tutar"] if on != "fatura" else self._belge_tutari(v) - sum(
                self._belge_tutari(x.v) for x in d.havuz().values() if x.tur == "satis_iade_faturasi" and x.durum == "aktif" and x.v.get("asil_fatura") == k.id)
        if yeni < D:
            raise Red("BORC_DEGERSIZ", f"{k.id}: {D} değersiz yazılmış — önce Değersiz satırını silin, sonra bu borcu silin ya da düşürün")

    def _stok_iade_siniri(self, d, v):
        """Müşterinin bu üründeki satışlarından değersiz yazılmış olan varsa iade: değersiz yazılmamış satışların iade edilmemiş tutarı + değersiz yazılmış satışların açık kısmı."""
        c, hav = v["cari"], d.havuz()
        ayni = [x for x in hav.values() if x.durum == "aktif" and x.v.get("cari") == c and x.v.get("karsi") == "cari" and x.v.get("urun") == v["urun"]]
        satis = {x.id: self._degersiz_yazilan(d, c, "stok:" + x.id) for x in ayni if x.tur == "stok_cikis_satis"}
        if not any(satis.values()):
            return
        serbest = sum(hav[i].v["tutar"] for i, D in satis.items() if not D) - sum(x.v["tutar"] for x in ayni if x.tur == "stok_musteri_iadesi")
        q = d.kuyruk(c, "9999-12-31")
        acik = sum(x["kalan"] for _, x in q._acik_borc_kalemleri() if satis.get((q.borcu(x["k"]) or "").partition("stok:")[2]))
        if v["tutar"] > max(serbest, 0) + acik:
            raise Red("BORC_DEGERSIZ", f"{v['urun']}: iade {v['tutar']} > değersiz yazılmamış {max(serbest, 0) + acik} — önce Değersiz satırını silin, iadeyi girin, kalanı yeniden yazın")

    def _mahsup_acik_siniri(self, tarih, v, d, yedek=False):
        """Bakım 21 — S-KSEML-1 = A (KULLANICI) + BAŞ MİMAR KARARI 04.12 (README İ21-7): Mahsup Et GİRİLDİĞİ ANDA (o ana kadar yazılmış bütün kayıtlarla; Mahsup Et'in kendisi
        yokken) tutar, Açık Faturalar görünümündeki (fatura görünümü, karar (5)) iki belgenin her birinin açığını aşamaz → RET MAHSUP_ACIK_ASIMI. Kabul edilen Mahsup Et'in
        kuyruk kuralı (karar (2) / (3), S-K3-1, S-T2-1 = B) DEĞİŞMEZ."""
        def cari_of(fid):
            for dd in [d] + list(self.arsivler):
                k = dd.kaynaklar.get(fid)
                if k is not None and k.v.get("cari"):
                    return k.v["cari"]
            return None
        t = max([tarih] + [k.tarih for k in d.kaynaklar.values() if k.durum == "aktif"])

        def acik_of(af, fid):
            return next((abs(r["kalan"]) for r in af if r["fatura"] == fid), 0)
        for fid in (v["fatura1"], v["fatura2"]):
            c = cari_of(fid)
            if c is None:
                continue
            acik = acik_of(d.acik_faturalar(c, t), fid)
            ret = v["tutar"] > acik
            # bakım 22 — S-KD3AF-1 = A (KULLANICI 12.12; README İ22-5): devir açık faturayı fatura görünümü kalanıyla taşır → devirli Açık Faturalar = devirsiz eşinki; bakım 21'in
            # "İ21-7 × KD3-AF" SUS'u KALKTI. Ayrışırsa kâhinin kendi hatasıdır (SUS değil)
            alt = [acik_of(devirsiz_dosya(arsiv, d, did).acik_faturalar(c, t), fid) for did, (arsiv, K) in sorted(d.st21.items()) if t > K]
            if any(a != acik for a in alt):
                raise AssertionError(f"kâhin hatası: İ22-5 — Mahsup Et {fid} açığı devirli ({acik}) ≠ devirsiz ({alt}) Açık Faturalar (README İ22-5)")
            if d.s213_ayrisma(c, t):
                raise AssertionError(f"senaryo hatası: İ21-7 × S213 — Değersiz yazılmış şüpheli faturalı caride ({c}) Açık Faturalar'daki açık kararda yok — kâhin susar (README İ21-7)")
            if ret and yedek:
                # bakım 22 — S-KSEML-S20 = B (KULLANICI 12.12; README İ22-3): yedekten gelen (geri yüklenen / eski sürüm) Mahsup Et AYNEN kabul (S20 A, Y15); sınır yalnız yeni girilen
                # Mahsup Et'te. Kuyruk kuralı aynen (karar (2)) — S-KSEML-S20b = A: satış faturası 0, fazla carinin avansı (İ22-4). Aşan kısım yalnız kayıt (mutant B1A6'nın şık B'si okur)
                d.yedek_fazla = getattr(d, "yedek_fazla", []) + [(fid, c, v["tutar"] - acik, tarih)]
                continue
            if ret:
                raise Red("MAHSUP_ACIK_ASIMI", f"{v['tutar']} > {fid} açığı {acik} (Mahsup Et girildiği an)")

    def _gider_denetle(self, d, tarih, v):
        """Bakım 15 (README İ15-1 (c); G9, S-PG-1 = A, S-PG-4 = A): Gider Ödemesi işaretinin RET'leri; şüpheli kayıtlı caride kâhin SUSAR (İ15-1 (d))."""
        c = v["cari"]
        if self.tanim["cariler"][c]["tur"] == "musteri":
            raise Red("GIDER_ODEMESI_MUSTERI", "Müşteri türlü caride Gider Ödemesi işareti yok (G9)")
        if v.get("yol") in ("cek", "senet", "ciro"):
            raise Red("GIDER_ODEMESI_EVRAK", "çek / senetle ödemede işaret yok (S-PG-4 = A)")
        if v.get("fatura") or v.get("taksit_karti") or v.get("fatura_odemesi"):
            raise Red("GIDER_ODEMESI_BAGLI", "faturaya / taksit kartına bağlı ödemede işaret yok (G9)")
        if v.get("gider_adi") is not None and v["gider_adi"] not in GIDER_ODEMESI_HESAP:
            raise Red("GIDER_TURU_YOK", f"{v['gider_adi']}: Gider Türü listesinde yok (S-PG-1 = A)")
        if any(x.tur == "supheliye_al" and x.durum == "aktif" and x.v.get("cari") == c for x in d.kaynaklar.values()):
            raise AssertionError(f"senaryo hatası: şüpheli kayıtlı caride ({c}) Gider Ödemesi — S168 / M13 payı kararda yok; kâhin susar (README İ15-1 (d))")

    @staticmethod
    def _gider_sus(q, c, kid=None):
        for a in q.ogeler:
            if a["tur"] == "devir_net" and 0 < a.get("alinan", 0) < a["tutar"] and any(r["b"]["k"] != f"odeme:{kid}" and not r["b"].get("gider") for r in a["tahsis"]):
                raise AssertionError(f"senaryo hatası: İ25-6 — {c}: devirden gelen net satırda hem alınan para hem borç var ve başka kayıt kısmen kapattı; kâhin susar (README İ25-6)")

    @staticmethod
    def _gider_olcu(d, c, tarih, kid=None):
        """Bakım 26 (README İ26-1; S-PG-3 = A, S-255-37 = A): ödeme gününün SONUNDA, bu ödeme YOKKEN net görünümde (açık borç, alınan para). Toplamları carinin alacaklı bakiyesidir."""
        if kid is not None:
            d = d.kopya()
            d.kaynaklar.pop(kid)
            d.degisti()
        q = d.kuyruk(c, tarih, olcu=True)
        Model._gider_sus(q, c)
        A = [o for o in q.ogeler if o["taraf"] == "a" and o["kalan"] > 0]
        borc = sum(q.borc_acik(o) for o in A)
        return borc, sum(o["kalan"] for o in A) - borc

    @staticmethod
    def _gider_A(d, c, tarih, P, kid=None):
        """Bakım 15 (README İ15-1 (b); G2, S-PG-3 = A) + bakım 26 (README İ26-1): A = min(P, açık borç); kayıtta SABİT."""
        return min(P, Model._gider_olcu(d, c, tarih, kid)[0])

    @staticmethod
    def _gider_sonradan(d, k):
        """Bakım 26 (README İ26-3): ödeme bugünkü kayıtlarla, baştan işaretlenmiş gibi kendi gününün SONUNA konur (kopyada). K = avansın bugünkü kalanı + ödeme gününde ya da önce alınmış
        parayı kapatan kısım."""
        dd = d.kopya()
        dd.kaynaklar[k.id].v = dict(k.v, gider_odemesi=True, gider_A=k.v["tutar"], gider_dene=True)
        dd.degisti()
        q = dd.kuyruk(k.v["cari"], "9999-12-31", olcu=True)
        Model._gider_sus(q, k.v["cari"], k.id)
        x = next(o for o in q.ogeler if o["k"] == "odeme:" + k.id and o["taraf"] == "b")
        return x["kalan"] + sum(r["n"] for r in x["tahsis"] if r.get("alinan") and r["a"]["tarih"] <= k.tarih)

    def _s181_sinir(self, d, gun, v, bak):
        """S181 = B (KULLANICI KURALIYLA ÖNERİ UYGULANDI 14.11 09:00; S155 = A; README bakım 12 Ş13, Ş15): şüpheli caride faturaya BAĞLI tahsilat / evrakın 120'ye düşen
        kısmı (tutar − 128 payı; faturanın açığını aşan fazla DAHİL — S25 (b)'nin 'sınırsız'ı kalktı) kaydın günündeki 120 bakiyesini (kayıt hariç) aşarsa SUPHELI_NORMAL_ASIM;
        eşitlik kabul. Kâhin SUSAR: gün ölçüsü ile S155'in TOPLAM ölçüsü ayrışıyor (KULLANICIYA SORULMALI 4); red durumunda payı açık şüphelinin TAMAMINI kapatıyor
        (S181 ↔ S159 — KULLANICIYA SORULMALI 6)."""
        normal, acik_sonra, normal_tek = self._s14_normal(d, gun, v, olcum=True)
        if normal_tek is None or (normal_tek > bak) != (normal > bak):
            raise AssertionError(f"senaryo hatası: S168 — 120'ye düşen kâhinin kuyruğunda (M13) {normal}, kararın örneğindeki tek kuyrukta {normal_tek}: kabul / ret ayrışıyor; kâhin "
                                 "susar (README bakım 12 Ş14, KULLANICIYA SORULMALI 5)")
        top = d.bakiyeler().get((d.cari_hesap(v["cari"]), v["cari"]), 0)
        if (normal > bak) != (normal > top):
            raise AssertionError(f"senaryo hatası: S155 — 120'ye düşen {normal}: kaydın günündeki 120 ({bak}) ile toplam 120 ({top}) ayrı sonuç veriyor; kâhin susar "
                                 "(README bakım 12 Ş13, KULLANICIYA SORULMALI 4)")
        if normal > bak:
            if acik_sonra == 0:
                raise AssertionError("senaryo hatası: S159 — bağlı tahsilatın payı açık şüphelinin tamamını kapatıyor ve 120 eksiye iniyor (S181 red ↔ S159 kabul); kâhin susar "
                                     "(README bakım 12 Ş15, KULLANICIYA SORULMALI 6)")
            raise Red("SUPHELI_NORMAL_ASIM", f"120'ye düşen {normal} > kaydın günündeki 120 bakiyesi {bak} (S181 = B)")

    @staticmethod
    def _s14_normal(d, tarih, v, olcum=False):
        """S14 + S25 A (README Y4, Z6): şüpheli caride faturaya bağlı tahsilatın SUPHELI_NORMAL_ASIM sınırına giren kısmı = bağla faturanın 120'deki kısmını
        kapattığı tutar. 128'den düşen kısım (S14 / S25 (a), (c), S39) ve faturanın açık kısmını aşan FAZLA (S25 (b): carinin bağsız alacağı, avans) sınıra girmez.
        Bağsız ("Normal Cari Hesaba İşle") ya da S14 yolu olmayan tahsilatta tutarın tamamı. Kaydı kopyaya uygulayıp türetilmiş kuyruktan okur (asıl dosya
        değişmez)."""
        if not (v.get("fatura") and v.get("yol") in S14_YOLLARI):
            return (v["tutar"], None, v["tutar"]) if olcum else v["tutar"]
        dd = d.kopya()
        dd.sayac = Sayac()
        dd.sayac.n = d.sayac.n
        kid = dd.kaynak_ekle("tahsilat", tarih, copy.deepcopy(v)).id
        g = dd.gecis()
        # S181 = B (README bakım 12 Ş13): sınıra giren kısım = tutar − 128 payı (bakım 4–11: yalnız bağın 120'de kapattığı; fazla sınırsızdı)
        normal = v["tutar"] - sum(n for _, n in g.s14.get(kid, []))
        if not olcum:
            return normal
        tek = dd.s168_sus.get(kid)                     # S168 (README bakım 12 Ş14): tek kuyruk görünümünde 120'ye düşen (yoksa aynı)
        normal_tek = normal if tek is None else (None if tek["pay_tek_kuyruk"] is None else v["tutar"] - tek["pay_tek_kuyruk"])
        return normal, sum(r["kalan"] for r in g.supheli.get(v["cari"], []) if r["kalan"] > 0), normal_tek

    # -- düzenle / iptal / sil (G-7)
    def _hedef(self, o, d):
        k = d.kaynaklar.get(o["kaynak"])
        if k is None:
            a = next((x.kaynaklar[o["kaynak"]] for x in self.arsivler if o["kaynak"] in x.kaynaklar), None) if d is self.canli else None
            if a is not None:                       # K-D BM§2 (6) (README KD10): K ve öncesi kayıt arşivde — yeni yıldan düzenle / iptal / sil / geri yükle yok
                raise Red("DEVIR_TABANI", f"{a.id} ({a.tarih}) devir tabanından önce (arşivde)")
            raise Red("YOK", o["kaynak"])
        d.kilit_denetimi(k.tarih)
        return k

    def _o_duzenle(self, o, d):                      # F-14, C-03
        k = self._hedef(o, d)
        dg = o.get("degisiklik", {})
        if "tarih" in dg:
            d.kilit_denetimi(dg["tarih"])
            if k.tur == "kasa_acilis":               # EK-2B 33: ilk Kasa hareketinden SONRAYA alınamaz (aynı gün olur)
                ilk = [x[0] for x in d.gecis().mod if x[3] == ("kasa",) and x[5] != k.id]
                if ilk and dg["tarih"] > min(ilk):
                    raise Red("KASA_ACILIS_SONRA", f"ilk Kasa hareketi {min(ilk)}")
        self._s83_susma(d, k, dg)                    # S83 A dışı (README bakım 11 Ö3, KULLANICIYA SORULMALI 1): kâhin susar
        s44_yolu = False
        if k.tur not in ("kasa_acilis", "devir_kasa"):   # S12 A + EK-2 §4 (8) (README bakım 3 T12): düzeltme de açılıştan önceye Kasa hareketi yazamaz
            yeni_t = dg.get("tarih", k.tarih)
            try:
                self._kasa_acilis_oncesi(d, dg.get("tarih", k.tarih), lambda dd: self._duzelt(dd.kaynaklar[k.id], dg))
            except Red:
                # S26 A (kullanıcı 06.11 06:26; README Z9) + S40 A (kullanıcı 06.11 08:06; README X7–X10): geri yüklenmiş (yedekten / Silinenler'den — Z9 BAŞ
                # MİMAR KARARI 06.11 07:59), açılıştan önce tarihli Kasa kaydının tarihi değişmeden tutarı, açıklaması ya da carisi (tek tek ya da birlikte)
                # düzeltilirse kabul — Mutabakat Testi uyarısı sürer (kayıt geri yüklenmiş kalır). Cari değişince kaydın CH satırı yeni cariye geçer (G-7; X9).
                # Tarih değişiyorsa ya da kayıt geri yüklenmemişse ya da düzeltme öncesi açılıştan önce Kasa hareketi değilse T12 aynen (düzeltmenin tamamı)
                # S44 A (kullanıcı 06.11 09:09; README V1–V4): fatura bağı / taksit kartı bağı / Normal Cari Hesaba İşle de kabul — kayıt KENDİ gününde yeni
                # alanlarıyla yeniden türetilir (G-7; karar (1), (2), M1e, K3); S45 A (README V5–V8): bağlı kaydın carisi BAG_KALDIRILMALI ile red (tamamı)
                if not (k.geri and self._kasa_once_mi(d, k) and yeni_t == k.tarih):
                    raise
                self._s40_kapsam(k, dg)
                dg = self._s44_kapsam(d, k, dg)
                s44_yolu = True
        if not s44_yolu:
            self._s57_kapsam(d, k, dg)
            self._s81_sinir(d, k, dg)                # S81 A (README bakım 10 L5–L7): olağan düzeltmede plan §3.11b/2 sınırı
        if k.tur == "odeme" and (k.v.get("gider_odemesi") or dg.get("gider_odemesi")):
            self._gider_duzelt_denetle(d, k, dg)
        self._degersiz_borc_reddi(d, k, dg)           # bakım 29 (README İ29-8)
        self._supheli_alti_reddi(d, k, dg)           # bakım 29 (README İ29-11)
        self._duzelt(k, dg)
        d.degisti()
        if k.tur == "tahsilat":
            self._gun_ici_sigar(d, k)

    def _supheli_alti_reddi(self, d, k, dg):
        """Bakım 29 — S155 = A (README İ29-11): şüpheli kaydı açık carinin borcunu azaltan düzeltme toplam 120'yi eksiye indiriyorsa (borç açık şüphelinin altına) red."""
        c = k.v.get("cari")
        if k.tur not in ("satis_faturasi", "borc_yaz", "stok_cikis_satis") or not set(dg) & {"M", "K", "T", "tutar"} or not any(r["kalan"] > 0 for r in d.gecis().supheli.get(c, [])):
            return
        dd, ch = d.kopya(), (d.cari_hesap(c), c)
        self._duzelt(dd.kaynaklar[k.id], dg)
        dd.degisti()
        once, sonra = d.bakiyeler().get(ch, 0), dd.bakiyeler().get(ch, 0)
        if sonra < 0 and sonra < once:
            raise Red("SUPHELI_NORMAL_ASIM", f"{k.id}: düzeltmeden sonra carinin borcu açık şüpheliden {-sonra} az (S155)")

    def _gun_ici_yeniden(self, d, k):
        """Bakım 29 (README İ29-10): ödeme ya da şüpheli kaydı silinince / geri yüklenince aynı günün kuralı kalkmış ödemeleri yeniden ölçülür (İKİZ: silinen hiç yazılmamış gibi)."""
        if k.tur not in ("tahsilat", "supheliye_al"):
            return
        for x in sorted(d.kaynaklar.values(), key=lambda x: x.seq):
            if x.tur == "tahsilat" and x.durum == "aktif" and x.v.get("cari") == k.v.get("cari") and x.tarih == k.tarih and (x.kural_kalkti or x is k):
                self._gun_ici_sigar(d, x)

    @staticmethod
    def _gun_ici_sigar(d, k):
        """Bakım 28 (README İ28-7): düzeltilen ödeme, aynı gün kendinden sonra yazılmış her Şüpheli Alacağa Al'ın ardından (yazım sırasıyla) carinin 120'sini eksiye düşürüyorsa
        aynı gün kuralı O ödemede kalkar; eşitlik sığar. Normal Cari Hesaba İşle seçili ödeme hep 120'dedir (S85 sınırı)."""
        k.kural_kalkti = False
        d.degisti()
        c, g = k.v.get("cari"), d.gecis()
        al = {x.id for x in d.kaynaklar.values() if x.tur == "supheliye_al" and x.durum == "aktif" and x.v["cari"] == c and x.tarih == k.tarih and x.seq > k.seq}
        if not al or k.v.get("normal_cari") or not g._gun_ici_mi(k, k.v["yol"]):
            return
        ch, bak = d.cari_hesap(c), 0
        for m in sorted((m for m in d.maddeler() if m.tarih <= k.tarih and not m.ek.get("iptal_izi")), key=lambda m: (m.tarih, SINIF_SIRASI[m.sinif], m.seq, m.id)):
            bak += sum(s["b"] - s["a"] for s in m.satirlar if s["h"] == ch and s["c"] == c)
            if m.kaynak in al and bak < 0:
                k.kural_kalkti = True
                d.degisti()
                return

    def _gider_duzelt_denetle(self, d, k, dg):
        """Bakım 15 (README İ15-1 (c); G6, S-PG-8 = A): işaretli ödemenin düzeltmesi — tutar değişince A SABİT (K' = max(0, P' − A)); `gider_odemesi: false` karşılığı kaldırır.
        Yeni cari Müşteri / yol çek-senet / bağ → bugünkü işaret RET'leri; cari değişirken A > 0 → kâhin SUSAR (İ15-1 (d)). İşaretsiz ödemeye düzeltmeyle işaret dilde yok (Karşılığını Yaz)."""
        if not k.v.get("gider_odemesi"):
            # bakım 23 (README İ23-14): işaretsiz ödemede kutuyu sonradan işaretlemek = Karşılığını Yaz'ın ölçüsü (ödemenin şimdiki kalanı; o kısım dışındaki A sabit)
            if set(dg) - {"gider_odemesi", "gider_adi"}:
                raise AssertionError("senaryo hatası: İ23-14 — işaretle birlikte başka alan düzeltmesi kararda yok; kâhin susar (README İ23-14)")
            yeni = dict(k.v, **dg)
            self._gider_denetle(d, k.tarih, yeni)
            K = self._gider_sonradan(d, k)            # bakım 25 (README İ25-6 (c)); K = 0 da olur
            k.v["gider_A"] = k.v["tutar"] - K
            return
        if dg.get("gider_odemesi") is False:
            return
        yeni = dict(k.v, **dg)
        self._gider_denetle(d, dg.get("tarih", k.tarih), yeni)
        if "cari" in dg and dg["cari"] != k.v["cari"]:
            # bakım 25 (README İ25-6 (d)): cari değişince A yeni caride baştan ölçülür (KS35-4'ün susması kalktı)
            k.v["gider_A"] = self._gider_A(d, yeni["cari"], dg.get("tarih", k.tarih), yeni["tutar"], k.id)

    def _o_karsiligini_yaz(self, o, d):              # bakım 15 (README İ15-1 (c), M6 / G7)
        """Sonradan Karşılığını Yaz: her ödeme için K = ödemenin CH kaleminin şimdiki kalanı (Verilen Avans), madde ÖDEMENİN tarihiyle (A = P − K sabitlenir). Yazılamayanlar (olay
        reddedilmez): ödeme tarihi ≤ kilit → DONEM_KILITLI; ödeme devirle arşivde → DEVIR_ONCESI; çek / senet / ciro → CEK_SENET. Müşteri / şüpheli caride, kalanı olmayan ödemede kâhin SUSAR."""
        ga = o.get("gider_adi")
        if ga is not None and ga not in GIDER_ODEMESI_HESAP:
            raise Red("GIDER_TURU_YOK", f"{ga}: Gider Türü listesinde yok (S-PG-1 = A)")
        yazilan, yazilamayan, plan = [], [], []
        for oid in o["odemeler"]:
            k = d.kaynaklar.get(oid)
            if k is None:
                if d is self.canli and any(oid in a.kaynaklar for a in self.arsivler):
                    yazilamayan.append({"odeme": oid, "kod": "DEVIR_ONCESI"})
                    continue
                raise Red("YOK", oid)
            if k.tur != "odeme" or k.durum != "aktif" or k.v.get("gider_odemesi") or k.v.get("fatura") or k.v.get("taksit_karti") or k.v.get("fatura_odemesi"):
                raise AssertionError(f"senaryo hatası: karsiligini_yaz {oid} — yalnız etkin, işaretsiz, bağsız Ödeme (README İ15-1 (c))")
            if d.kilit is not None and k.tarih <= d.kilit:
                yazilamayan.append({"odeme": oid, "kod": "DONEM_KILITLI"})
                continue
            if k.v.get("yol") in ("cek", "senet", "ciro"):
                yazilamayan.append({"odeme": oid, "kod": "CEK_SENET"})
                continue
            c = k.v["cari"]
            if self.tanim["cariler"][c]["tur"] == "musteri" or any(x.tur == "supheliye_al" and x.durum == "aktif" and x.v.get("cari") == c for x in d.kaynaklar.values()):
                raise AssertionError(f"senaryo hatası: Müşteri / şüpheli kayıtlı caride ({c}) Karşılığını Yaz — kararda yok; kâhin susar (README İ15-1 (d))")
            K = sum(a["kalan"] for a in d.acik_kalemler(c, "9999-12-31") if a["k"] == "odeme:" + oid and a["taraf"] == "b")
            if K <= 0:
                raise AssertionError(f"senaryo hatası: karsiligini_yaz {oid} — ödemenin açık avansı yok; kararda yok, kâhin susar (README İ15-1 (d))")
            plan.append((k, K))
            yazilan.append(oid)
        for k, K in plan:
            k.v.update(gider_odemesi=True, gider_A=k.v["tutar"] - K)
            if ga is not None:
                k.v["gider_adi"] = ga
        d.degisti()
        self.raporlar[o["ad"]] = {"yazilan": yazilan, "yazilamayan": yazilamayan}

    @staticmethod
    def _s80_pesin(k, dg):
        """S80 A (kullanıcı 06.11 15:01; README bakım 10 L1–L3): fatura FORMUNDA alınan peşin tahsilatın (`fatura_odemesi`) carisi düzeltmeyle değiştirilemez;
        S83 A (kullanıcı 06.11 16:18; README bakım 11 Ö1, Ö2): alış faturası formunda yapılan peşin ÖDEMENİN carisi de (bakım 10 L4 susması kalktı); S84 A (Ö4, Ö5):
        formdaki peşinin carisi aynı kalıp BAĞI (`fatura` / `taksit_karti`; başka fatura, kaldırma, karta çevirme) değiştirilemez — iki yönde ve iki yolda (bakım 7
        V3 (e)'nin bağ kısmı kalktı). Hepsinde düzeltmenin TAMAMI FATURA_DUZENLENMELI ("faturayı düzenleyin") ile red; olağan kayıtta da geri yüklenmiş, açılış öncesi
        Kasa kaydında da. S79 formdaki peşine uygulanmaz (L2). Aynı değerin yeniden yazılması (cari ya da bağ) düzeltme değil; cari ve bağ aynıyken tutar / açıklama /
        tarih bugünkü kuralla (L3). Ödemede taksit kartı / Normal Cari model dilinde yok (V3 (f)). Satış iade formundaki ödemenin carisi _s83_susma'da (Ö3).
        Çağrı sırası (L2 / K10-1): kilit ve T12 / B11 önce (_o_duzenle), S45 / S57 BAG_KALDIRILMALI ve S81 / S85 sınırı sonra."""
        if not k.v.get("fatura_odemesi"):
            return
        cari = "cari" in dg and dg["cari"] != k.v.get("cari")
        bag = any(a in dg and dg[a] != k.v.get(a) for a in ("fatura", "taksit_karti"))
        if not (cari or bag):
            return
        if k.tur == "odeme" and any(dg.get(a) for a in ("taksit_karti", "normal_cari")):
            raise AssertionError("senaryo hatası: ödeme kaydında taksit kartı / Normal Cari (yalnız tahsilatta) — model dilinde yok (README bakım 7 V3 (f))")
        if cari and k.tur == "tahsilat":
            raise Red("FATURA_DUZENLENMELI", "formdaki peşin tahsilatın carisi değiştirilemez — faturayı düzenleyin (S80 A)")
        if cari:
            raise Red("FATURA_DUZENLENMELI", "formdaki peşin ödemenin carisi değiştirilemez — faturayı düzenleyin (S83 A)")
        raise Red("FATURA_DUZENLENMELI", "formdaki peşinin bağı değiştirilemez — faturayı düzenleyin (S84 A)")

    @staticmethod
    def _s83_susma(d, k, dg):
        """S83 A (README bakım 11 Ö1, Ö3): karar ALIŞ faturası formundaki peşin ödemeyi söyler; S80 fatura formunda alınan peşin TAHSİLATI (her form). Başka bir fatura
        formundaki peşin ÖDEMENİN (satış iade faturası — müşteriye iade bedeli; kitap F-12 T-01…T-08 sayar) carisi düzeltilince kâhin SUSAR (senaryo hatası;
        KULLANICIYA SORULMALI 1). Bağ düzeltmesi S84'ün "formdaki peşin"idir (Ö4), susmaz."""
        if not (k.tur == "odeme" and k.v.get("fatura_odemesi") and "cari" in dg and dg["cari"] != k.v.get("cari")):
            return
        f = d.kaynaklar.get(k.v.get("fatura"))
        if f is None or f.tur != "alis_faturasi":
            raise AssertionError(f"senaryo hatası: {f and f.tur} formundaki peşin ödemenin (fatura_odemesi) carisi düzeltildi — S83 'alış faturası formunda' der, "
                                 "S80 'tahsilat'; kâhin susar (README bakım 11 Ö3, KULLANICIYA SORULMALI 1)")

    def _s81_sinir(self, d, k, dg):
        """S81 A (kullanıcı 06.11 15:01; README bakım 10 L5–L9): olağan tahsilatın düzeltmesi kaydı şüpheli kaydı açık bir carinin 120'sine ("Normal Cari Hesaba
        İşle" ya da o carinin faturası) alıyorsa plan §3.11b/2 sınırı S56 ile AYNI ölçüyle (_s44_sinir): 120'ye yazılacak kısım (Normal Cari: tutar; fatura bağı:
        S14 / S25 ile 120'de kapanan) > kaydın düzeltme sonrası günündeki 120 bakiyesi (kayıt hariç) → düzeltmenin TAMAMI SUPHELI_NORMAL_ASIM; eşitlik kabul.
        Tetik (L5): düzeltme cariyi ya da bağ / Normal Cari alanlarından birini (S44 alanları) değiştiriyor — (i) S79 düzeltmesi (bakım 9 P7 (d) susması kalktı),
        (ii) bağsız kaydın carisi, (iii) aynı carinin kendi tahsilatı (bakım 8 U5 boşluğu). Tarih de değişiyorsa sınır YENİ günde (L7). S85 A (kullanıcı 06.11 16:18;
        README bakım 11 Ö7, Ö9): Normal Cari Hesaba İşle'li kaydın yalnız tutar / tarih düzeltmesi de aynı ölçüyle (bakım 10 L8 (a)'nın Normal Cari kısmı kalktı);
        faturaya bağlı, Normal Cari seçilmemiş kaydın yalnız tutar / tarihi denetlenmez (Ö7: L9 gereği iki okuma aynı sonuç)."""
        if k.tur != "tahsilat":
            return
        v = dict(k.v, **{a: b for a, b in dg.items() if a != "tarih"})
        s85 = self._s85_tetik(k, dg, v)              # S85 A (README bakım 11 Ö7): Normal Cari kaydın yalnız tutarı / tarihi
        if not s85 and not any(a in dg and dg[a] != k.v.get(a) for a in ("cari",) + S44_ALANLARI):
            return
        if v.get("normal_cari") or v.get("fatura"):
            self._s44_sinir(d, k, v, dg.get("tarih", k.tarih))

    @staticmethod
    def _s85_tetik(k, dg, v):
        """S85 A (README bakım 11 Ö7): düzeltme SONRASI hâlde "Normal Cari Hesaba İşle"li (v) tahsilatın tutarı ya da tarihi değişiyor (aynı düzeltmede açıklama da
        olabilir; cari / bağ / Normal Cari değişiyorsa zaten S81). Sınır _s44_sinir'de S56 ölçüsüyle; tarih değişirse yeni günde (K10-3)."""
        return bool(v.get("normal_cari")) and any(a in dg and dg[a] != (k.tarih if a == "tarih" else k.v.get(a)) for a in ("tutar", "tarih"))

    def _s57_kapsam(self, d, k, dg):
        """S57 A (kullanıcı 06.11 12:06; README U6, U7): OLAĞAN kayıt (S44 / S45 kapsamı dışı) Kapatılacak Fatura ya da taksit kartıyla bağlıyken carisi BAŞKA cariye
        düzeltilirse düzeltmenin TAMAMI BAG_KALDIRILMALI ile red (S45 ile aynı). S79 A (kullanıcı 06.11 13:41; README bakım 9 P5–P7): AYNI düzeltmede bağ da
        değişiyorsa (kaldırma ya da yeni carinin belgesi / kartı) S54 gibi KABUL — bakım 8 U7 (a) susması kalktı; kayıt kendi gününde yeni alanlarıyla yeniden
        türetilir (G-7; U2). Formdaki peşinin carisi ya da bağı ÖNCE: S80 / S83 / S84 A (bakım 10 L1, L2; bakım 11 Ö1–Ö5 — iki yönde FATURA_DUZENLENMELI)."""
        self._s80_pesin(k, dg)
        if not ("cari" in dg and dg["cari"] != k.v.get("cari") and self._bagli(k)):
            return
        if any(a in dg and dg[a] != k.v.get(a) for a in ("fatura", "taksit_karti")):
            self._s79_hedef(d, k, dg)
            return
        raise Red("BAG_KALDIRILMALI", "önce fatura / taksit kartı bağını kaldırın (S57 A; olağan kayıt, S45 ile aynı)")

    def _s79_hedef(self, d, k, dg):
        """S79 A (README bakım 9 P5–P7): "S54 gibi" — yeni bağın hedefi düzeltmeden SONRAKİ carinin ETKİN belgesi / kartı olmalı (U2 / V3 (c) aynen; değilse
        kâhin susar, P7 (a)); ödemede taksit kartı ya da tahsilat / ödeme dışı kayıt model dilinde yok (V3 (f), P7 (b)). Bakım 10: P7 (d) susması kalktı — yeni
        carinin açık şüpheli kaydıyla plan §3.11b/2 sınırı S81 A ile _s81_sinir'de (_o_duzenle, bu denetimden SONRA; tarih de değişirse yeni günde — L7)."""
        if k.tur not in ("tahsilat", "odeme") or (k.tur == "odeme" and any(dg.get(a) for a in ("taksit_karti", "normal_cari"))):
            raise AssertionError(f"senaryo hatası: {k.tur} kaydında S79 bağı (taksit kartı / Normal Cari yalnız tahsilatta) — model dilinde yok "
                                 "(README bakım 7 V3 (f), bakım 9 P7 (b))")
        v = dict(k.v, **{a: b for a, b in dg.items() if a != "tarih"})
        c = v["cari"]
        if v.get("fatura"):
            f = d.kaynaklar.get(v["fatura"])
            tur = "satis_faturasi" if k.tur == "tahsilat" else "alis_faturasi"
            if f is None or f.durum != "aktif" or f.tur != tur or f.v.get("cari") != c:
                raise AssertionError(f"senaryo hatası: S79 bağ hedefi {v['fatura']} yeni carinin ({c}) etkin {tur} kaydı değil — model dilinde yok "
                                     "(README bakım 7 V3 (c), bakım 9 P7 (a))")
        if v.get("taksit_karti"):
            t = d.kaynaklar.get(v["taksit_karti"])
            if t is None or t.durum != "aktif" or t.tur not in ("taksit_karti", "taksit_excel") or t.v.get("cari") != c:
                raise AssertionError(f"senaryo hatası: S79 taksit kartı {v['taksit_karti']} yeni carinin ({c}) etkin kartı değil — model dilinde yok "
                                     "(README bakım 7 V3 (c), bakım 9 P7 (a))")

    @staticmethod
    def _s40_kapsam(k, dg):
        """S40 A + S44 A kapsamı (README X7, V1, V10): karar metinleri tutar dışı alan olarak açıklama, cari (S40) ve fatura bağı, taksit kartı bağı, Normal Cari
        Hesaba İşle (S44) sayar. Kâhinin sustuğu (senaryo hatası): (a) bu alanların dışındaki alan (banka, evrak, yol, kart … — bakım 6 X11 (a)'nın kalanı),
        (c) carisiz Kasa kaydına cari ya da S44 alanı (kaydın türü değişir; model dilinde yok — X11 (c), V10), formdaki peşinde yalnız Normal Cari seçimi (V3 (e)'nin
        kalanı — bakım 11 Ö6, KULLANICIYA SORULMALI 2; peşinin carisi S80 / S83, bağı S84 ile red — _s80_pesin). Bakım 6'nın X11 (b) susması kalktı: S45
        (Model._s44_kapsam)."""
        disi = sorted(set(dg) - set(S26_S40_ALANLARI) - set(S44_ALANLARI))
        if disi:
            raise AssertionError(f"senaryo hatası: geri yüklenmiş, açılıştan önce tarihli Kasa kaydının karar metinlerinde sayılmayan alanı düzeltildi ({disi}) — "
                                 "S40 açıklama / cari, S44 fatura / taksit kartı bağı / Normal Cari; kâhin susar (README bakım 6 X11 (a), bakım 7 V10)")
        degisen = {a for a in dg if a != "tarih" and dg[a] != k.v.get(a)}
        if "cari" not in k.v and degisen & ({"cari"} | set(S44_ALANLARI)):
            raise AssertionError("senaryo hatası: carisiz Kasa kaydına cari / bağ / Normal Cari eklendi — kaydın türü değişir; model dilinde yok "
                                 "(README bakım 6 X11 (c), bakım 7 V10)")
        Model._s80_pesin(k, dg)                      # S80 A / S83 A / S84 A (README bakım 10 L1, L2; bakım 11 Ö1–Ö5): formdaki peşinin carisi ya da bağı → FATURA_DUZENLENMELI
        if k.v.get("fatura_odemesi") and "normal_cari" in degisen:
            raise AssertionError("senaryo hatası: formdaki peşinde yalnız Normal Cari Hesaba İşle seçimi düzeltildi — S84 'BAĞI (Kapatılacak Fatura)' der; kâhin "
                                 "susar (README bakım 7 V3 (e); bakım 11 Ö6, KULLANICIYA SORULMALI 2)")

    @staticmethod
    def _bagli(k):
        """S45 A (README V5): kayıt (düzeltmeden ÖNCE) Kapatılacak Fatura ya da taksit kartıyla bağlı mı."""
        return bool(k.v.get("fatura")) or bool(k.v.get("taksit_karti"))

    def _s44_kapsam(self, d, k, dg):
        """S45 A (kullanıcı 06.11 09:09; README V5–V8) ve S44 A (README V1–V3). Yalnız geri yüklenmiş, düzeltmeden önce açılış öncesi Kasa hareketi yazan ve tarihi
        değişmeyen kaydın düzeltmesinde çağrılır (_o_duzenle). Düzeltmenin kullanılacak hâlini döndürür.
        S45: bağlı kaydın carisi BAŞKA cariye değişiyorsa düzeltmenin TAMAMI BAG_KALDIRILMALI ile red (aynı cari düzeltme değildir); S54 A (bakım 8 U1, U2): aynı
        düzeltme bağı da değiştiriyorsa (kaldırma ya da yeni carinin belgesi / kartı) KABUL.
        S44: bağ / Normal Cari kabul; kayıt kendi gününde yeniden türetilir (V2). Susar (senaryo hatası): hedef bu carinin etkin belgesi / kartı değil ya da ödemede
        taksit kartı / Normal Cari (V3 (c), (f)). S55 A (U3): hedef kayıttan SONRA tarihliyse bağ hedefin doğduğu gün (Kuyruk). S56 A (U5): şüpheli-normal aşım
        sınırı SUPHELI_NORMAL_ASIM ile red (_s44_sinir)."""
        if "cari" in dg and dg["cari"] != k.v.get("cari") and self._bagli(k):
            # S54 A (kullanıcı 06.11 12:06; README U1, U2): AYNI düzeltmede bağ da değişiyorsa (kaldırma ya da yeni carinin belgesi / kartı) KABUL — bakım 7 V7
            # susması kalktı; yeni bağın hedefi aşağıda yeni carinin etkin belgesi / kartı olarak denetlenir (V3 (c))
            if not any(a in dg and dg[a] != k.v.get(a) for a in ("fatura", "taksit_karti")):
                raise Red("BAG_KALDIRILMALI", "önce fatura / taksit kartı bağını kaldırın (S45 A; bağ sessizce kopmaz)")
        if not any(a in dg and dg[a] != k.v.get(a) for a in S44_ALANLARI):
            if k.tur == "tahsilat" and k.v.get("normal_cari") and any(a in dg and dg[a] != k.v.get(a) for a in ("cari", "tutar")):
                # S85 A (kullanıcı 06.11 16:18; README bakım 11 Ö7–Ö9): Normal Cari Hesaba İşle'li geri yüklenmiş kaydın yalnız carisi (S40) ya da tutarı (S26) şüpheli
                # kaydı açık carinin 120 bakiyesini aşarsa SUPHELI_NORMAL_ASIM (S56 ölçüsü; bakım 10 L8 (b) kalktı)
                self._s44_sinir(d, k, dict(k.v, **{a: b for a, b in dg.items() if a != "tarih"}))   # S85 (b)
            return dg
        if k.tur not in ("tahsilat", "odeme") or (k.tur == "odeme" and any(dg.get(a) for a in ("taksit_karti", "normal_cari"))):
            raise AssertionError(f"senaryo hatası: {k.tur} kaydında S44 alanı (taksit kartı / Normal Cari yalnız tahsilatta) — model dilinde yok (README bakım 7 V3 (f))")
        v = dict(k.v, **{a: b for a, b in dg.items() if a != "tarih"})
        c = v["cari"]
        if v.get("fatura"):
            f = d.kaynaklar.get(v["fatura"])
            tur = "satis_faturasi" if k.tur == "tahsilat" else "alis_faturasi"
            if f is None or f.durum != "aktif" or f.tur != tur or f.v.get("cari") != c:
                raise AssertionError(f"senaryo hatası: bağ hedefi {v['fatura']} bu carinin ({c}) etkin {tur} kaydı değil — model dilinde yok (README bakım 7 V3 (c))")
            # S55 A (README U3): hedef kayıttan SONRA tarihliyse bağ hedefin doğduğu gün uygulanır (Kuyruk bekleyen bağı) — bakım 7 V3 (c) susması kalktı
        if v.get("taksit_karti"):
            t = d.kaynaklar.get(v["taksit_karti"])
            if t is None or t.durum != "aktif" or t.tur not in ("taksit_karti", "taksit_excel") or t.v.get("cari") != c:
                raise AssertionError(f"senaryo hatası: taksit kartı {v['taksit_karti']} bu carinin ({c}) etkin kartı değil — model dilinde yok (README bakım 7 V3 (c))")
        if k.tur == "tahsilat" and (v.get("normal_cari") or v.get("fatura")):
            self._s44_sinir(d, k, v)
        return dg

    def _s44_sinir(self, d, k, v, gun=None):
        """README V3 (d) + S56 A (kullanıcı 06.11 12:06; bakım 8 U5): plan §3.11b/2 SINIR (açık şüpheli kaydı varken 120'ye yazılan kısım 120 bakiyesini aşamaz)
        S44 düzeltmesine de uygulanır. Kaydın günündeki 120 bakiyesi (kayıt hariç) düzeltmeyle 120'ye yazılacak kısımdan (Normal Cari: tutar; fatura bağı: S14 / S25
        ile 120'de kapanan) küçükse SUPHELI_NORMAL_ASIM ile RED (düzeltmenin tamamı); eşitse ya da büyükse kabul. Açık kayıt = kaydın gününde 128 > 0 (kayıt hariç).
        S81 A (bakım 10 L6, L7): olağan düzeltmede de aynı ölçü; gun = kaydın düzeltme SONRASI günü (tarih de değişirse yeni gün; S44 yolunda tarih değişmez)."""
        gun = gun or k.tarih
        dd = d.kopya()
        dd.sayac = Sayac()
        dd.sayac.n = d.sayac.n
        dd.kaynaklar[k.id].durum = "silindi"
        dd.degisti()
        c = v["cari"]
        bak = dd.cari_bakiyeler(gun)                 # bakım 23 (README İ23-4)
        if bak.get(("128", c), 0) <= 0:
            return
        if v.get("fatura") and v.get("yol") in S14_YOLLARI:
            self._s181_sinir(dd, gun, v, bak.get((dd.cari_hesap(c), c), 0))   # S181 = B (README bakım 12 Ş13): düzeltmede de aynı ölçü
            return
        normal = v["tutar"]
        if normal > bak.get((dd.cari_hesap(c), c), 0):
            # S56 A (kullanıcı 06.11 12:06; README U5): düzeltmenin TAMAMI red (bakım 7 V3 (d) susması kalktı); eşitlik kabul
            raise Red("SUPHELI_NORMAL_ASIM", f"düzeltmeyle 120'ye yazılacak {normal} > kaydın günündeki 120 bakiyesi (S56 A)")

    @staticmethod
    def _kasa_once_mi(d, k):
        """Kayıt (düzeltmeden önce) Kasa açılışından önce tarihli Kasa hareketi yazıyor mu (S12 / S20 / S26; Mutabakat uyarısının konusu)."""
        a0 = min((x.tarih for x in d.kaynaklar.values() if x.tur in ("kasa_acilis", "devir_kasa") and x.durum == "aktif"), default=None)
        return a0 is not None and any(anah == ("kasa",) and t < a0 for (t, anah, _) in d.gecis()._modk.get(k.id, []))

    @staticmethod
    def _duzelt(k, dg):
        if "tarih" in dg:
            k.tarih = dg["tarih"]
        k.v.update({a: copy.deepcopy(b) for a, b in dg.items() if a != "tarih"})
        return k.id

    def _o_iptal(self, o, d):                        # F-15, D-03 (POS İptal Et)
        k = self._hedef(o, d)
        # bakım 23 — "önce iptal edilmiş fatura DEĞİŞMEZ" (README İ23-1): `yedekten` (güncellemeden önce iptal edilmiş) ve göçten önceki iptal izsiz (F-15)
        yaz = k.tur in FATURA_TURLERI and k.durum == "aktif" and not o.get("yedekten") and not d.guncelleme_bekliyor
        ters = self._iptal_gunu(o, d, k) if yaz else None
        kartlar = self._s210_kartlar(d, k) if k.tur in FATURA_TURLERI else []
        k.durum = "iptal"
        if yaz:
            k.iptal = {"gun": o["tarih"], "ters": ters, "seq": d.sayac.n}
        for x in kartlar:
            x.s210 = True                             # bakım 14 — S210 / S211 = A (README İ2 / İ3): kart kapanır (Dosya._taksit_karti)
        d.degisti()

    def _iptal_gunu(self, o, d, k):
        """Bakım 23 — S-MMI-1 = A, S-255-1 = A, EK-3 §A3.6 (README İ23-2, İ23-3, İ23-9): iptalin redleri; ters maddenin günü."""
        gun = o.get("tarih")
        if gun is None or gun < k.tarih:
            raise AssertionError(f"senaryo hatası: İ23-1 — fatura iptali iptal gününü taşımalı ({k.id}: {gun} < {k.tarih}); eski sürümün iptali `yedekten`")
        hav = d.havuz()
        if any(x.tur in ("satis_iade_faturasi", "alis_iade_faturasi") and x.durum == "aktif" and x.v.get("asil_fatura") == k.id for x in hav.values()):
            raise Red("IPTAL_IADELI", f"{k.id}: önce iadesini iptal edin")
        if any(x.tur == "degersiz_yaz" and x.durum == "aktif" and x.v.get("cari") == k.v.get("cari") for x in hav.values()):
            raise Red("IPTAL_DEGERSIZ", f"{k.v.get('cari')}: Değersiz Alacak yazılmış cari")
        y = k.tarih[:4]
        ters = gun if gun[:4] == y else f"{y}-12-31"
        if ters == f"{y}-12-31" and d.mahsuplu_ay(f"{y}-12"):
            raise Red("IPTAL_KDV_MAHSUPLU", f"{y}-12: Aralık'ın KDV mahsubu yapılmış — mahsubu geri alın ya da iade faturası kesin")
        aylar = {ters[:7]} | ({max(ters[:7], k.v["indirim_ayi"])} if k.v.get("indirim_ayi") else set())
        dolu = sorted(a for a in aylar if d.mahsuplu_ay(a))
        if dolu:
            raise AssertionError(f"senaryo hatası: İ23-3 — iptalin KDV dönemi ({', '.join(dolu)}) zaten mahsup edilmiş; kararda yok — kâhin susar (README İ23-3)")
        return ters

    @staticmethod
    def _s210_kartlar(d, f):
        """Bakım 14 — S210 / S211 = A (README İ2 / İ3): iptalden ÖNCEKİ dosyada faturanın (herhangi bir kısmını) tüketmiş etkin Mevcut Borç kartları. Kâhin SUSAR (senaryo
        hatası; KULLANICIYA SORULMALI 2): kart iptalden önce Kartı Kapat ile kapatılmış ya da carinin Şüpheliye Al kaydı var."""
        c = f.v.get("cari")
        if c is None:
            return []
        q = d.kuyruk(c, "9999-12-31")
        kids = set()
        for y in q.kmap.get("fatura:" + f.id, []):
            for kid, n in y["tuketen"]:
                if n:
                    kids.add(kid)
        out = []
        for kid in sorted(kids):
            x = d.kaynaklar.get(kid)
            if x is None or x.tur != "taksit_karti" or x.durum != "aktif" or x.v.get("kaynak") != "mevcut_borc" or x.s210:
                continue
            if any(y.tur == "taksit_kapat" and y.durum == "aktif" and y.v.get("kart") == kid for y in d.kaynaklar.values()):
                raise AssertionError(f"senaryo hatası: S210 — iptal edilen faturayı içine almış kart {kid} Kartı Kapat ile kapatılmış; kalanının ne olacağı kararda yok — kâhin susar "
                                     "(README bakım 14 İ2, KULLANICIYA SORULMALI 2)")
            if any(y.tur == "supheliye_al" and y.durum == "aktif" and y.v.get("cari") == c for y in d.kaynaklar.values()):
                raise AssertionError(f"senaryo hatası: S210 — şüpheli kaydı olan carinin ({c}) kartı {kid} kapanıyor; M13 dağılımının yeniden kurulması kararda yok — kâhin susar "
                                     "(README bakım 14 İ2, KULLANICIYA SORULMALI 2)")
            out.append(x)
        return out

    def _o_sil(self, o, d):                          # R-04
        k = self._hedef(o, d)
        if k.tur in FATURA_TURLERI and k.durum == "iptal" and k.iptal:
            raise Red("FATURA_SIL_IPTAL_EDILMIS", k.id)       # bakım 23 — S-255-3 = A (README İ23-7)
        if k.tur in FATURA_TURLERI and k.durum == "aktif" and not d.guncelleme_bekliyor:
            # bakım 24 — S-255-3 = A (README İ24-2): ay = KDV İndirim Dönemi doluysa o, boşsa belgenin ayı (bakım 23'ün ayrışma susması kalktı)
            if d.mahsuplu_ay(k.v.get("indirim_ayi") or k.tarih[:7]):
                raise Red("FATURA_SIL_KDV_MAHSUPLU", k.id)
        if k.tur in FATURA_TURLERI:                  # EK-2B 35 (2.0.17 m1): kendi kartında tahsilat alınmış fatura silinemez
            kartlar = {x.id for x in d.kaynaklar.values() if x.tur == "taksit_karti" and x.durum == "aktif"
                       and x.v.get("kaynak") == "fatura" and x.v.get("fatura") == k.id}
            if any(y.tur == "tahsilat" and y.durum == "aktif" and y.v.get("taksit_karti") in kartlar for y in d.kaynaklar.values()):
                raise Red("FATURA_SIL_TAHSILATLI_KART", k.id)
        self._degersiz_borc_reddi(d, k)              # bakım 29 (README İ29-8)
        k.durum = "silindi"
        d.degisti()
        self._gun_ici_yeniden(d, k)

    def _o_geri_yukle(self, o, d):                   # R-04 + "Fatura listesinde SİLME" kararı (GECMIS-KARARLAR 2.0.17)
        k = self._hedef(o, d)
        if k.tur == "kasa_acilis" and k.durum == "silindi" and any(x[3] == ("kasa",) and x[0] < k.tarih for x in d.gecis().mod):
            # S87 A (KULLANICI KARARI 06.11 17:00; README bakım 12 Ş16): R8 geri almada da — Silinenler'den geri alınan Kasa açılışı ilk Kasa hareketinden sonraya düşüyorsa red
            raise Red("KASA_ACILIS_SONRA", "geri alınan Kasa açılışından önce Kasa hareketi var (S87 A)")
        if k.tur in FATURA_TURLERI and k.durum == "silindi":
            k.durum = "iptal"                         # kaydedilmiş belge geri yüklenince ETKİSİZ, "İptal Edildi" olarak döner
        else:
            k.durum = "aktif"                         # öbür kayıtlar (ve taslak) olduğu gibi döner
        k.geri = True                                 # S20 A (README Y15–Y17): aynen geri gelir (S12 yalnız yeni kayıtta); Mutabakat uyarısı
        if k.tur == "cari_acilis" and any(x.id != k.id and x.tur == "cari_acilis" and x.durum == "aktif" and x.v.get("cari") == k.v.get("cari")
                                          for x in d.kaynaklar.values()):
            k.s51 = True                              # S51 A (README W10): cari başka açılışla → "Açılış Olabilir" (geri alma anında bir kez)
        d.degisti()
        self._gun_ici_yeniden(d, k)

    def _o_acilis_onayla(self, o, d):                # S47 A (README W2, W4): "Açılış Olabilir Kayıtlar" — onay / red
        k = d.kaynaklar.get(o["kaynak"])
        if k is None:
            raise Red("YOK", o["kaynak"])
        if k.id not in d.gecis().kg16:
            raise AssertionError(f"senaryo hatası: {k.id} 'Açılış Olabilir' listesinde değil (README bakım 8 W1)")
        if o.get("karar") not in ("onay", "red"):
            raise AssertionError(f"senaryo hatası: bilinmeyen karar {o.get('karar')}")
        if d.kilit is not None and k.tarih <= d.kilit and not (d.donmus is not None and k.tarih <= d.donmus_sinir):
            raise AssertionError("senaryo hatası: 2.5.0'da konmuş kilidin içindeki adayın onayı / reddi — kâhinde donmuş kopya yok; kâhin susar "
                                 "(README bakım 8 W4)")
        k.v["onay"] = o["karar"] == "onay"           # göçte donan dönemde: donmuş satır değişmez, güncel türetme değişir (W4)
        d.degisti()

    def _o_odeme_sozu(self, o, d):                   # S52 A (README W12): defter olayı DEĞİL (G-5)
        if o["cari"] not in self.tanim["cariler"] or not o.get("soz_tarihi") or o["soz_tarihi"] <= o["tarih"]:
            raise AssertionError(f"senaryo hatası: Ödeme Sözü ileri tarihli olmalı ({o.get('tarih')} → {o.get('soz_tarihi')}; README bakım 8 W12)")
        d.sozler.append({"cari": o["cari"], "tarih": o["tarih"], "soz_tarihi": o["soz_tarihi"]})

    def _o_evrak_islem_geri_al(self, o, d):          # Ç-12
        g = d.gecis()
        e = g.evrak.get(o["evrak"])
        if not e or not e["gecmis"]:
            raise Red("GERI_ALINACAK_ISLEM_YOK")
        kid = e["gecmis"][-1][0]
        k = d.kaynaklar[kid]
        d.kilit_denetimi(k.tarih)
        k.durum = "geri_alindi"
        d.degisti()

    def _o_cari_tur_degistir(self, o, d):            # G-2
        c = o["cari"]
        arsiv = [k for x in (self.arsivler if d is self.canli else []) for k in x.kaynaklar.values()]   # K-D (README KD21): arşivdeki hareket de kilitli dönemde
        if d.kilit and any(k.v.get("cari") == c and k.tarih <= d.kilit for k in list(d.kaynaklar.values()) + arsiv):
            raise Red("KILITLI_DONEM", "kilitli dönemde hareketi olan carinin türü değişmez")
        self.tanim["cariler"][c] = dict(self.tanim["cariler"][c], tur=o["yeni_tur"])
        for x in [self.canli] + self.arsivler:
            x.degisti()

    def _o_defter_turu_degistir(self, o, d):         # K-D §3 (9) (README KD20): Defter Türü yalnız bu dosyada değişir; arşiv kendi türünü korur
        if o.get("defter_turu") not in ("bilanco", "serbest_meslek", "isletme"):
            raise AssertionError(f"senaryo hatası: Defter Türü {o.get('defter_turu')}")
        d.defter_turu = o["defter_turu"]
        d.degisti()

    # -- saklanan fişler
    def _o_kdv_mahsup(self, o, d):                   # V-01
        ay = o["ay"]
        t = ay_sonu(ay)
        d.kilit_denetimi(t)
        if any(f.tur == "kdv_mahsup" and f.ek.get("ay") == ay and f.ters is None for f in d.fisler):
            raise Red("KDV_MAHSUP_TEKRAR", ay)
        haric = {f.id for f in d.fisler if f.tur == "kdv_mahsup" or (f.tur == "ters" and f.ek.get("kdv"))}
        # EK-1 M8: satırlar DÖNEM ETİKETİNE göre (açılış sınıfı dahil); S4 A: dönemi M olan 191 / 391 NET hareketi
        et = kdv_etiketleri(d, t, haric)
        H = -et.get(("391", ay), 0)
        I = et.get(("191", ay), 0)
        D = d.bakiyeler(t).get(("190", None), 0)
        # bakım 20 — S-O1K-1 = A (KULLANICI 11.12; README İ20-3 (ii)): "azalış devredilen yılın SON mahsubunda düşülür" — Y yılının ARALIK mahsubu, Y−1 yılının kendi etkin
        # mahsubu olan aylarının eksi 191 artığını (mahsuptan sonra İndirilecek KDV azalışı) kendi dönem etiketiyle içerir (İ azalır, ödenecek artar). Öbür aylar V-01 / M8-2
        # (yalnız kendi etiketi; §4 (10) — Ocak mahsubu dönemi ≤ Aralık satırı içermez) AYNEN
        # bakım 22 — S-K2DUS-1 = A (KULLANICI 12.12; README İ22-1): K−2 ve öncesinin azalışını DEVREDİLEN YILIN Aralık mahsubu düşer → birleşik kural: Y yılının ARALIK mahsubu, yazıldığı
        # anda düşülmemiş BÜTÜN önceki yılların (Y−1, Y−2, …) mahsuplu azalışını aynı düzenle düşer ("azalış ondan SONRA yazılan ilk Aralık mahsubunda düşülür"); bakım 21'in (s1) SUS'u KALKTI
        onceki = mahsuplu_azalislar(d, t, lambda dn: dn[:4] < str(yil(t))) if ay[5:] == "12" else {}
        It = I + sum(onceki.values())
        net = It + D - H
        satirlar = [Bo("391", H, donem=ay), Al("191", I, donem=ay)] + [Al("191", r, donem=m) for m, r in sorted(onceki.items())]
        if net >= 0:
            satirlar.append(L("190", It - H))
        else:
            satirlar += [Al("190", D), Al("360", H - It - D)]
        if not any(s["b"] or s["a"] for s in satirlar):
            raise Red("KDV_MAHSUP_BOS", ay)
        ek = {"ay": ay, "H": H, "I": I, "D": D, "guncelleme_oncesi": d.guncelleme_bekliyor}
        if onceki:
            ek["onceki_yil_azalis"] = dict(sorted(onceki.items()))   # bakım 20 (README İ20-3 (ii))
        d.fis_ekle(t, 2, "kdv_mahsup", satirlar, ek, id=o.get("id"))   # bakım 13: B-6
        sonra = kdv_etiketleri(d, t)                 # EK-1 §4 (10): mahsuptan hemen sonra dönemi M olan 191 ve 391 = 0
        if sonra.get(("191", ay), 0) or sonra.get(("391", ay), 0):
            d.kdv_ihlal.append({"ay": ay, "tarih": t, "191": sonra.get(("191", ay), 0), "391": sonra.get(("391", ay), 0)})

    def _o_fis_ters(self, o, d):                     # R-03
        f = next((x for x in d.fisler if x.id == o["fis"]), None)
        if f is None:
            raise Red("YOK", o["fis"])
        self._ters_fis(f, o.get("tarih") or f.tarih, d)

    def _o_kdv_sirayla_mahsup(self, o, d):           # bakım 16 — S-D4A11-1 = A (KULLANICI; README İ16-3; dil eki §4 (a)) "Sırayla Mahsup Et"
        """Geçen yılın (bugünün yılı − 1) mahsupsuz aylarını en eskiden tek tek, her ayı kendi ay sonu tarihli KDV Mahsup Fişi kuralıyla (V-01) mahsup eder; o yıl devredildiyse RET.
        Kararın söylemediği durumlar (mahsupsuz ay yok; ay kilitli; ayın etkin fişi varken yeniden bakiye) → kâhin susar."""
        Y = yil(o["bugun"]) - 1
        if any(yil(x["K"]) == Y for x in self.devirler):
            raise Red("KDV_SIRAYLA_YIL_DEVREDILDI", f"{Y} zaten devredildi")
        aylar = mahsupsuz_kdv_aylari(d, f"{Y}-12-31", lambda dn: dn[:4] == str(Y))
        if not aylar:
            raise AssertionError(f"senaryo hatası: Sırayla Mahsup Et — {Y} yılında mahsupsuz ay yok; düğmenin bu durumu kararda yok — kâhin susar (README İ16-3)")
        for ay in aylar:
            try:
                self._o_kdv_mahsup({"ay": ay}, d)
            except Red as r:
                raise AssertionError(f"senaryo hatası: Sırayla Mahsup Et — {ay} ayı {r.kod}; sıranın bu durumu kararda yok — kâhin susar (README İ16-3)")

    def _o_kdv_mahsup_geri_al(self, o, d):           # R-03 (KDV mahsubu Geri Al)
        f = next((x for x in d.fisler if x.tur == "kdv_mahsup" and x.ek.get("ay") == o["ay"] and x.ters is None), None)
        if f is None:
            raise Red("YOK", o["ay"])
        self._ters_fis(f, o.get("tarih") or f.tarih, d)

    def _ters_fis(self, f, tarih, d):
        if f.ters is not None:
            raise Red("ZATEN_TERS", f.id)
        d.kilit_denetimi(tarih)
        y = d.fis_ekle(tarih, f.sinif, "ters", [L(s["h"], s["a"] - s["b"], s["c"], **(s["e"] or {})) for s in f.satirlar],
                       {"ters_of": f.id, "kdv": f.tur == "kdv_mahsup"})
        f.ters = y.id
        d.degisti()

    def _o_acilis_eslestir(self, o, d):              # M-11
        t = o["tarih"]
        d.kilit_denetimi(t)
        satirlar = []
        for x in o["satirlar"]:
            h = x["hesap"]
            if not bilanco_hesabi(h) or ana(h) in (G, "127"):    # bakım 13 — S198 = A (README Ü16): 127 eşleştirmede hedef olamaz
                raise Red("ESLESTIRME_HESAP", h)
            if h in ("570", "580"):                  # EK-2 26: yıl girilmezse 570.0000 / 580.0000 "Yılı Belirtilmemiş"
                h += ".0000"
            satirlar.append(L(h, x.get("borc", 0) - x.get("alacak", 0), x.get("cari")))
        top = sum(s["b"] - s["a"] for s in satirlar)
        g0 = d.bakiyeler(t).get((G, None), 0)
        g1 = g0 - top
        if g0 == 0 or (g0 > 0 and not 0 <= g1 < g0) or (g0 < 0 and not g0 < g1 <= 0):
            raise Red("ESLESTIRME_TERS", f"G {g0} → {g1}")
        satirlar.append(L(G, -top))
        d.fis_ekle(t, 0, "acilis_eslestirme", satirlar)

    # -- dönem kilidi (Ç3) ve KG-15
    def _o_donem_kilitle(self, o, d):
        t = o["tarih"]
        kural = o.get("kural")
        if kural == "2.4.9":
            eski = Gecis(d, kural="2.4.9", donma=t).kos()
            d.donmus = [m for m in eski.maddeler if m.tarih <= t]
            d.donmus_sinir = t
            d.donmus_kural = "2.4.9"
            if d.gecis_gunu is None:                  # bakım 13 — A2 (README Ü5): kural geçiş günü = güncellemedeki (göçteki) kilit tarihi; sonradan değişmez
                d.gecis_gunu = t
            d.guncelleme_bekliyor = False
        d.kilit = max(t, d.kilit) if d.kilit else t
        d.kilit_gunu_ekle(d.kilit)
        d.kilit_izi = getattr(d, "kilit_izi", []) + [(d.sayac.n, d.kilit)]   # bakım 19 (README İ19-2): kilidin geçmişi — (o ana kadarki kayıt sayacı, kilit)
        d.degisti()

    def _o_donem_kilidi_ac(self, o, d):
        """K-D 2 (README KD2-8): "Kilidi Aç" — kilit `tarih`e geri alınır (verilmezse kalkar). S-KD-1 / S-KD-2 kararlarının sözü ("Kilidi Aç → Yeniden Kilitle ile fark
        temizlenince", "kilit geri alınır, fiş eski yılın içinde yazılır") + EK-2B 28 ("kilit kaldırılınca kural o dönem için kalkar"): açılan dönemin 2.4.9 donmuş satırları
        KALKAR, o dönem güncel kuralla türetilir. Yeni yıl dosyasında devir tabanının altına inilmez (BM§2 (6) "kilit kaldırılsa da")."""
        yeni = o.get("tarih")
        if d.kilit is None or (yeni is not None and yeni >= d.kilit):
            raise AssertionError(f"senaryo hatası: Kilidi Aç — kilit yok ya da yeni kilit ({yeni}) eskisinden ({d.kilit}) geride değil (README KD2-8)")
        kf = d.aktif_kf()
        # bakım 16 (README İ16-9): `yedekten` — 2.5.1'de (eski sürümde) yapılmış kilit açma; S-KD2-3 reddi o sürümde yoktu (yalnız senaryo kurulumu)
        if kf is not None and not o.get("yedekten"):
            # K-D 3 — S-KD2-3 = A (KULLANICI KARARI 27.11 18:16; README KD3-4): Kural Farkı Düzeltme Fişi ETKİNKEN (S197 = B: ters kaydedilmemiş) Kilidi Aç REDDEDİLİR — kararın
            # sözü koşulsuz (donmuş satır düşürmeyen kısmi açma da); hiçbir şey değişmez. Cümle programın işi (DEVİR NEDEN DURDU düzeni: ne oldu / neden / ne yapmalı / nereye)
            f = next(x for x in d.fisler if x.id == kf)
            dg_ = f.ek.get("duzelttigi")
            # bakım 15 — S-KLDK-1 = A (KULLANICI; README İ15-4): ret YALNIZ hedef fişin düzelttiği günün ÖNCESİNDEYSE (ya da tarihsiz); o gün dahil KABUL, fiş yerinde, ikinci fiş yok
            if dg_ is None or yeni is None or yeni < dg_:
                raise Red("KILIDI_AC_DUZELTME_FISI", f"ne oldu: {f.tarih} tarihli Kural Farkı Düzeltme Fişi ({kf}) etkin, düzelttiği gün {dg_} · neden: kilit o günün öncesine "
                                                     "alınınca fark ikinci kez düzeltilebilir · ne yapmalı: kilidi önce o güne alın, fişi Ters Kaydedin, sonra kilidi istediğiniz güne alın · "
                                                     "nereye: Dönem Kilidi → Kural Farkı Düzeltme Fişi",
                          ek={"adimlar": d.kf_adimlari(("kaldir", None) if yeni is None else ("tarih", yeni))})   # bakım 17 (README İ17-10)
        if d.taban is not None and (yeni is None or yeni < d.taban):
            yeni = d.taban
        if d.donmus is not None and (yeni is None or yeni < d.donmus_sinir):
            if yeni is None:
                d.donmus = d.donmus_sinir = d.donmus_kural = None
            else:
                d.donmus = [m for m in d.donmus if m.tarih <= yeni]
                d.donmus_sinir = yeni
        d.kilit = yeni
        d.kilit_gunleri = [yeni] if yeni is not None else []      # bakım 25 (README İ25-1 (ii), (iii))
        d.kilit_izi = getattr(d, "kilit_izi", []) + [(d.sayac.n, d.kilit)]   # bakım 19 (README İ19-2)
        d.degisti()

    def _o_kural_farki_duzelt(self, o, d):           # N-16 (KG-15 A: ilk açık güne düzeltme fişi; B: düzeltilmez)
        if self.k.KG15 != "A":
            raise Red("KG15_B_DUZELTILMEZ")
        fark = d.kural_farki_yillik()
        if not fark:
            raise Red("KURAL_FARKI_YOK")
        # B14 (BAŞ MİMAR KARARI 06.11 10:53; README W18, W19): alt defter hesaplarındaki fark fişle düzeltilmez (Kilidi Aç → Yeniden Kilitle; BİLİNEN SINIR)
        fark = {k: v for k, v in fark.items() if not alt_defter_mi(k[0])}
        if not fark:
            raise Red("KURAL_FARKI_ALT_DEFTER", "yalnız alt defter hesabında fark — fişle düzeltilmez; Kilidi Aç → Yeniden Kilitle (B14)")
        if sum(fark.values()):
            raise AssertionError("senaryo hatası: kural farkı alt defter ile alt defter dışı hesap arasında (ör. S14 + karşılık 129 / 644) — fiş dengelenemez; "
                                 "kâhin susar (README bakım 8 W19, KULLANICIYA SORULMALI 5)")
        fis_yili = yil(ertesi(d.kilit))
        top = defaultdict(int)
        for (h, c, y), v in fark.items():
            if sonuc_hesabi(h) and y < fis_yili:     # EK-1 M7: önceki mali yılın sonuç farkı → 671 (gelir yönlü) / 681 (gider yönlü)
                h = "681" if v > 0 else "671"
            top[(h, c)] += v                         # aynı mali yıl: eski kuralın hesabının tersi (KG-15 A örneği)
        satirlar = [L(h, v, c) for (h, c), v in sorted(top.items(), key=lambda x: (x[0][0], x[0][1] or "")) if v]
        f = d.fis_ekle(ertesi(d.kilit), 1, "kural_farki", satirlar, id=o.get("id"))   # K-D 2: isteğe bağlı kimlik (ters kayıt için)
        f.ek["duzelttigi"] = d.kilit                   # bakım 15 — S-KLDK-1 (README İ15-4): fişin düzelttiği gün = yazılırken kilit
        d.kural_farki_fisi = f.id

    # -- raporlar
    def _s53_oto_kilit(self, t):
        """YALNIZ mutasyon B89 içindir (S53 B: göçte kilit yoksa son tamamlanmış yılın 31 Aralık'ına kendiliğinden kilit + eski kuralla dondurma). Kâhinin
        kuralı bu DEĞİL — S53 A (README W15): kilitsiz geçmiş yıl yeni kuralla."""
        d = self.canli
        yillar = [yil(k.tarih) for k in d.kaynaklar.values() if k.eski and yil(k.tarih) < yil(t)]
        if d.kilit is None and yillar:
            self._o_donem_kilitle({"tarih": f"{max(yillar)}-12-31", "kural": "2.4.9"}, d)

    def rapor(self, o):
        try:
            self._rapor(o)
        except PosIadeSus:
            # bakım 17 (README İ17-13): KD3-1 (a) — bu raporun carisinin kuyruğu iki okumalı; rapor karşılaştırılmaz (yalnız kalem raporları kuyruk kurar)
            d = self.dosya(o.get("dosya"))
            self.s192_sus.append({"kural": "KD3-1a", "rapor": o["ad"], "cari": o.get("cari") or "", "tarih": o.get("tarih") or o.get("son") or "", "dosya": d.ad})
            self.raporlar[o["ad"]] = None

    def _rapor(self, o):
        if S53_OTO_KILIT:
            self._s53_oto_kilit(o.get("tarih") or o.get("son") or "9999-12-31")
        d = self.dosya(o.get("dosya"))
        r = o["rapor"]
        if r == "mizan":
            x = d.mizan(o["bas"], o["son"])
        elif r == "gelir_tablosu":
            x = d.gelir_tablosu(o["bas"], o["son"])
        elif r == "bilanco":
            x = d.bilanco(o["tarih"])
        elif r == "buyuk_defter":
            x = d.buyuk_defter(o["hesap"], o["bas"], o["son"], o.get("cari"))
        elif r == "gecikmis":
            x = d.gecikmis(o["cari"], o["tarih"])
        elif r == "gecikmis_tumu":
            x = {c: d.gecikmis(c, o["tarih"])["gecikmis"] for c in sorted(self.tanim["cariler"])}
        elif r == "hatirlatma":
            x = d.hatirlatma(o["tarih"])
        elif r == "acik_kalemler":
            x = [{"k": a["k"], "tur": a["tur"], "kalan": a["kalan"] if a["taraf"] == "b" else -a["kalan"], "vade": a["vade"],
                  "tarih": a["tarih"]} for a in d.acik_kalemler(o["cari"], o["tarih"])]
        elif r == "acik_faturalar":
            x = d.acik_faturalar(o["cari"], o["tarih"])
        elif r == "degerleme":
            x = d.degerleme(o["tarih"])
        elif r == "yevmiye":
            x = [m.sozluk() for m in d.maddeler() if o.get("bas", "0000") <= m.tarih <= o.get("son", "9999")]
        elif r == "moduller":
            x = {anahtar(*k) if len(k) == 2 else k[0]: v for k, v in d.moduller(o.get("tarih")).items()}
        elif r == "kural_farki":
            x = d.kural_farki()
        elif r == "kural_farki_onerisi":             # bakım 16 — S-SONDA-K1 = A (README İ16-9; dil eki §4 (c))
            x = d.kural_farki_onerisi()
        elif r == "kaynak_durumu":
            x = d.kaynaklar[o["kaynak"]].durum
        elif r == "supheli_kayitlari":
            x = [dict(r_) for r_ in d.gecis().supheli.get(o["cari"], [])]
        elif r == "kartlar":
            x = d.kartlar_raporu(o["cari"], o["tarih"])
        elif r == "kilit_bag_notu":
            x = [dict(n) for n in d.kuyruk(o["cari"], o["tarih"]).notlar]
        elif r == "mutabakat_uyarilari":
            x = d.mutabakat_uyarilari(o["tarih"])
        elif r == "acilis_fisleri":
            x = sorted({m.ek.get("fis_grubu") for m in d.maddeler() if m.tarih == o["tarih"] and m.sinif == 0 and m.ek.get("fis_grubu")})
        elif r == "acilis_olabilir":                 # S47 / S51 (README W3)
            x = d.acilis_olabilir_raporu(o["tarih"])
        elif r == "defter_mutabakati_bilgi":         # S53 (README W15)
            x = d.defter_mutabakati_bilgi(o["tarih"])
        elif r == "kdv_ozeti":                       # bakım 23
            x = d.kdv_ozeti(o["ay"])
        elif r == "donem_toplamlari":                # K-D 3 S-UZ-1 = A (README KD3-3)
            x = d.donem_toplamlari(o["bas"], o["son"])
        else:
            raise KeyError(r)
        if r == "acik_faturalar" and d.af_devir_ayrisma(o["cari"], o["tarih"], x):
            # bakım 22 — S-KD3AF-1 = A (KULLANICI 12.12; README İ22-5): devir açık faturayı FATURA GÖRÜNÜMÜ kalanıyla taşır → devirli Açık Faturalar = devirsiz eşinki; bakım K-D 3'ün
            # KD3-AF susması KALKTI — ayrışma kâhinin kendi hatasıdır
            raise AssertionError(f"kâhin hatası: İ22-5 — {o['cari']} {o['tarih']} devirli Açık Faturalar devirsiz eşinkinden ayrışıyor (README İ22-5)")
        if r == "acik_faturalar" and d.s213_ayrisma(o["cari"], o["tarih"]):
            # bakım 14 — S213 (README İ4): Değersiz yazılmış şüpheli faturalı carinin Açık Faturalar raporu karşılaştırılmaz
            self.s192_sus.append({"kural": "S213", "rapor": o["ad"], "cari": o["cari"], "tarih": o["tarih"], "dosya": d.ad})
        if r in ("gecikmis", "gecikmis_tumu", "hatirlatma", "acik_kalemler", "acik_faturalar", "kartlar"):
            # bakım 16 — S-DKA611-1 = A (README İ16-10): eski kurallı kilitteki Excel kartının Kayıt Tarihi ile yükleme günü arasında ödenen kısım cari tarafta henüz açık —
            # bu penceredeki kalem / gecikmiş / kart görünümü kararda yok → o carinin kalem raporu karşılaştırılmaz
            for c in ([o["cari"]] if o.get("cari") else sorted(self.tanim["cariler"])):
                if d.excel_eski_pencere(c, o["tarih"]):
                    self.s192_sus.append({"kural": "İ16-10", "rapor": o["ad"], "cari": c, "tarih": o["tarih"], "dosya": d.ad})
        # bakım 17 — S-DKD1-1 = A (KULLANICI; README İ17-1): Mahsup Et'ten doğan Verilen Avans (alış yönündeki kesilen kısım, borç yönlü kalem) bütün açık borç kalemleri gibi
        # gecikmişe GİRER (kalemler toplamı = bakiye — S96 = A); bakım 16'nın `İ16-13-gecikmis` susması (KS36-1 iki okuması) KALKTI
        if r in ("gecikmis", "gecikmis_tumu", "hatirlatma", "acik_kalemler", "acik_faturalar"):
            # bakım 13 — S192 / A7 s42 (README Ü14): tek kuyruk ↔ M13 kalem dağılımı ayrışan carinin kalem raporu karşılaştırılmaz
            t = o["tarih"]
            for c in ([o["cari"]] if o.get("cari") else sorted(self.tanim["cariler"])):
                if d.s192_ayrisma(c, t):
                    self.s192_sus.append({"kural": "S192", "rapor": o["ad"], "cari": c, "tarih": t, "dosya": d.ad})
        self.raporlar[o["ad"]] = x

    # -- devir (N-01…N-13), Devri Yenile (N-14), Devri Geri Al (N-15)
    def devir(self, o):
        K = o["K"]
        canli = self.canli
        nedenler = self._devir_on_denetim(canli, K, o.get("bugun"))
        if nedenler:                                 # K-D 2 "DEVİR NEDEN DURDU" (README KD2-5): o anda geçerli BÜTÜN nedenler birlikte
            nd = dict(nedenler)
            ek = {"aylar": nd["DEVIR_KDV_MAHSUBU"].split(",")} if "DEVIR_KDV_MAHSUBU" in nd else {}
            if "DEVIR_KDV_MAHSUBU_ESKI" in nd:        # bakım 29 (README İ29-12): eskiyen ilk ay
                ek.setdefault("aylar", [nd["DEVIR_KDV_MAHSUBU_ESKI"]])
                ek["eskiyen_ay"] = nd["DEVIR_KDV_MAHSUBU_ESKI"]
            if "DEVIR_KURAL_FARKI_YENI_YIL" in nd:     # bakım 17 — S-DKK4A-1 = A (README İ17-10): Dönem Kilidi ile AYNI adım dizisi
                ek["adimlar"] = canli.kf_adimlari(("devir", K))
            raise Red(nedenler[0][0], " · ".join(f"{a}: {b}" for a, b in nedenler), nedenler=[a for a, _ in nedenler], ek=ek or None)
        if eslestirme_590(canli, lambda y: y < yil(K)):
            raise AssertionError(f"senaryo hatası: S-DKDV-1 — {yil(K)}'dan önceki bir yılda Açılış Eşleştirme ile 590 / 591; kararın sınıfı yalnız devredilen yılın fişi — kâhin susar "
                                 "(README İ16-8)")
        secenek = o.get("secenek", "borc_alacak")
        did = f"devir-{yil(K)}-{len(self.devirler) + 1}"
        yedek = canli.kopya()
        tam = kilitli_kopya(canli, K)                # K-D 2 S-T2-1: K sonrası Mahsup Et ayırmalarının kaynağı = devirsiz eş (aynı kilit, mahsup yazılış kilidiyle)
        arsiv = Dosya(self.tanim, self.k, self.sayac, f"arsiv-{yil(K)}", canli.defter_turu)
        arsiv.arsiv = True
        arsiv.ust = K
        arsiv.st21 = dict(canli.st21)
        arsiv.devir_birim = dict(canli.devir_birim)      # bakım 25 (README İ25-7)
        arsiv.kaynaklar = {i: copy.deepcopy(k) for i, k in canli.kaynaklar.items() if k.tarih <= K}
        arsiv.fisler = [copy.deepcopy(f) for f in canli.fisler if f.tarih <= K]
        if canli.donmus is not None:
            arsiv.donmus, arsiv.donmus_sinir, arsiv.donmus_kural = canli.donmus, canli.donmus_sinir, canli.donmus_kural
            arsiv.kural_farki_fisi = canli.kural_farki_fisi
        arsiv.kdv_ihlal = [x for x in canli.kdv_ihlal if x["tarih"] <= K]
        arsiv.gecis_gunu, arsiv.guncelleme_bekliyor = canli.gecis_gunu, canli.guncelleme_bekliyor   # bakım 13 (A2)
        arsiv.sozler = [dict(x) for x in canli.sozler if x["tarih"] <= K]   # K-D BM§2 (3) (README KD7)
        arsiv.degisti()
        kapanis = self._kapanis(arsiv, K, did)
        arsiv.kilit = K
        arsiv.kilit_gunleri = [g for g in canli.kilit_gunleri if g < K] + [K]      # bakım 25 (README İ25-1)
        yeni = Dosya(self.tanim, self.k, self.sayac, "canli", canli.defter_turu)
        yeni.kaynaklar = {i: copy.deepcopy(k) for i, k in canli.kaynaklar.items() if k.tarih > K}
        yeni.fisler = [copy.deepcopy(f) for f in canli.fisler if f.tarih > K]
        yeni.kdv_ihlal = [x for x in canli.kdv_ihlal if x["tarih"] > K]
        yeni.gecis_gunu, yeni.guncelleme_bekliyor = canli.gecis_gunu, canli.guncelleme_bekliyor     # bakım 13 (A2)
        yeni.kilit = K
        yeni.kilit_gunleri = [K]
        yeni.taban = K                              # K-D BM§2 (5)–(6) (README KD9, KD10)
        yeni.st21 = {did: (arsiv, K)}               # K-D 2 S-T2-1 (README KD2-1 (iii))
        yeni.sozler = [dict(x) for x in canli.sozler]   # K-D BM§2 (3) (README KD7): söz yeni yıla taşınır — K öncesi verilen söz de (etkinliği t'ye göre)
        s19 = s19_devir_kayitlari(yeni, K)
        kilide_cek(yeni, K)
        acilis = self._acilislar(arsiv, yeni, K, secenek, did, tam)
        kayit = {"id": did, "K": K, "secenek": secenek, "yedek": yedek, "kapanis": kapanis, "acilis": acilis, "s19_devir": s19}
        self.arsivler.append(arsiv)
        self.devirler.append(kayit)
        self.canli = yeni
        kayit["degismezler"] = devir_degismezleri(arsiv, yeni, K, yedek, did, devirsiz=kilitli_kopya(yedek, yeni.kilit), kapanis=kapanis,
                                                  acilis=acilis)
        self.raporlar[o.get("ad", did)] = self._devir_raporu(kayit, arsiv, yeni)

    def _devir_on_denetim(self, canli, K, bugun=None):
        """Devir ön denetimi — K-D 2 "DEVİR NEDEN DURDU" (README KD2-5): o anda gerçekleşen BÜTÜN durdurma nedenleri [(kod, neden)] (kod sırasıyla); ilk nedende
        durulmaz. Durdurmayan durumlar (Kesin Değil, s19_devir listesi, Mutabakat uyarıları) kümeye girmez."""
        out = {}
        if K[5:] != "12-31":                         # EK-1 M11: K yalnız geçmiş bir yılın 31 Aralık'ı
            out["DEVIR_K_31_ARALIK"] = K
        if bugun and K >= bugun:
            out["DEVIR_K_GELECEK"] = f"{K} ≥ bugün {bugun}"
        yk = yil(K)                                  # K-D 2 — §3 madde 6 (BAŞ MİMAR KARARI 27.11 15:00; README KD2-7)
        if any(yil(x["K"]) == yk for x in self.devirler):
            out["DEVIR_YIL_DEVREDILDI"] = f"{yk} zaten devredildi (değişiklik: Devri Yenile ya da Devri Geri Al)"
        if any(yil(x["K"]) > yk for x in self.devirler):
            out["DEVIR_SONRAKI_YIL_DEVREDILDI"] = f"{yk}'dan sonraki bir yıl devredilmiş"
        bekleyen = sorted(i for i, a in canli.gecis().kg16.items() if a["onay"] is None)
        if bekleyen:                                 # S-2 = A: listede onay bekleyen aday (tarihi ne olursa olsun) → devir durur
            out["DEVIR_ACILIS_OLABILIR"] = "Açılış Olabilir Kayıtları Onaylayın: " + ",".join(bekleyen)
        # bakım 16 — S-D4A2-1 = A + S-D4A8-2 = B (KULLANICI; README İ16-1): DEVREDİLEN YILIN (K'nin yılı) K ve öncesi dönem etiketli, 191 ya da 391 net bakiyesi sıfır olmayan
        # (mahsup edilmemiş) her ay devri DURDURUR; önceki yılların ayları durdurmaz (İ16-2 — Devir Raporu bilgi satırı)
        aylar = mahsupsuz_kdv_aylari(canli, K, lambda dn: dn[:4] == K[:4] and dn <= K[:7])
        # bakım 20 — S-DKSON-1 = A (KULLANICI 11.12; README İ20-1): bakım 18'in İ18-6 SUS'u (mahsuptan SONRA yazılmış alış iadesi — indirilecek KDV'yi AZALTAN eş) KALKTI;
        # azaltan eş de yukarıdaki İ16-1 ölçüsüyle durdurur (artan eşle aynı neden). S-KDVB-1 = A (README İ20-2): K+1 mahsubu K'nin artığını hiç düşmez (M8-4) — "karşılama" yok.
        # bakım 20 — S-O1K-1 = A (KULLANICI 11.12; README İ20-3 (i)): K−1 yılının kendi etkin mahsubu olan ayında düşülmemiş İndirilecek KDV azalışı (191 etiketi eksi) devri
        # DURDURUR; `aylar` azalışın ayını taşır (karar kaydı "ileti azalışın ayını ve tutarını söyler"). Mahsupsuz önceki yıl ayı İ16-2 (bilgi) AYNEN
        # bakım 21 — kb2-2 = A (KULLANICI; README İ21-2 (i)): K−2 ve ÖNCESİNİN mahsuplu ayındaki düşülmemiş azalış da AYNI nedenle durdurur (İ20-3 SUS'u kalktı); `aylar` tek listede
        aylar = sorted(set(aylar) | set(mahsuplu_azalislar(canli, K, lambda dn: dn[:4] < K[:4])))
        # bakım 22 — S-K2DUS-1 = A (README İ22-1): bakım 21'in (s2) SUS'u KALKTI — K'den önceki yılın Aralık mahsubu kendinden önceki yılların azalışını düşmüşse (azalıştan SONRA yazılan ilk
        # Aralık mahsubu — İ20-3 (ii)) artık 0'dır, devir o neden için durmaz
        if aylar:
            out["DEVIR_KDV_MAHSUBU"] = ",".join(aylar)
        eski = eskiyen_mahsup(canli, K)
        if eski:                                     # bakım 29 — S-258-67 = A (README İ29-12)
            out["DEVIR_KDV_MAHSUBU_ESKI"] = eski
        fark = canli.kural_farki_yillik()
        duz = {k: v for k, v in fark.items() if not alt_defter_mi(k[0])}
        alt = {k: v for k, v in fark.items() if alt_defter_mi(k[0])}
        if duz:                                      # S-3 = A: düzeltilmemiş (fişle düzeltilebilen) Kural Değişikliği Farkı → devir durur
            out["DEVIR_KURAL_FARKI"] = "Önce Kural Farkı Düzeltme Fişi'ni yazın"
            if canli.kilit is not None and ertesi(canli.kilit) > K:    # S-KD-2 = A: kilit K'de (ya da sonrası) → fiş K+1'e düşecek
                out["DEVIR_KURAL_FARKI_YENI_YIL"] = f"kilit {canli.kilit}: düzeltme fişi yeni yıla düşer — kilidi {yk} içine geri alın, fişi {yk}'da yazın"
        if alt:                                      # S-KD-1 = A: alt defter farkı (toplam 0 olsa da; hesap / cari boyutunda) → Kilidi Aç → Yeniden Kilitle
            out["DEVIR_KURAL_FARKI_ALT_DEFTER"] = "alt defter hesaplarında Kural Değişikliği Farkı: Kilidi Aç → Yeniden Kilitle"
        kf = canli.aktif_kf()
        if kf is not None and next(f for f in canli.fisler if f.id == kf).tarih > K:   # S-KD-2 = A: fiş K'den sonra yazılmış
            out["DEVIR_KURAL_FARKI_YENI_YIL"] = f"Kural Farkı Düzeltme Fişi {K}'den sonra — fişi ters kaydedin, kilidi {yk} içine geri alın, fişi yeniden yazın"
        return sorted(out.items())

    @staticmethod
    def _s24_harfiyen(arsiv, yeni, s19):
        """YALNIZ mutasyon B55 içindir (S24 B: "S19 harfiyen — yazıldığı andaki sonuç (fatura yeniden açık) kalır, devir açık faturayı taşır"; karşılıksız
        tarafı: yazılış kilidinde S8 olan karşılıksızın yeni yıldaki kalemi faturanın KENDİ vadesini alır). Kâhinin kuralı bu DEĞİL — S24 A (README Z2)."""
        for kid in s19:
            k = yeni.kaynaklar[kid]
            if k.tur != "evrak_karsiliksiz":
                continue
            p = arsiv.kaynaklar.get((arsiv.gecis().evrak.get(k.v["evrak"]) or {}).get("kaynak") or "")
            f = arsiv.kaynaklar.get(p.v.get("fatura") or "") if p is not None else None
            if f is not None and (k.kilit is None or p.tarih > k.kilit):
                k.v["_s24_vade"] = f.v.get("vade") or f.tarih

    def _devir_raporu(self, kayit, arsiv, yeni, onceki=None):
        K = kayit["K"]
        kap = {anahtar(*k): v for k, v in sorted(arsiv.bakiyeler(K).items(), key=lambda x: (x[0][0], x[0][1] or "")) if bilanco_hesabi(k[0])}
        acl = {anahtar(*k): v for k, v in sorted(acilis_bakiyeleri(yeni, K, kayit["id"]).items(), key=lambda x: (x[0][0], x[0][1] or ""))}
        r = {"K": K, "secenek": kayit["secenek"], "arsiv_kapanis": kap, "yeni_acilis": acl, "kapanis": kayit["kapanis"],
             "acilis": {a: b for a, b in kayit["acilis"].items() if a != "kaynaklar"}, "degismezler": kayit["degismezler"],
             "s19_devir": kayit.get("s19_devir", [])}
        if onceki is not None:
            r["fark"] = {k: acl.get(k, 0) - onceki.get(k, 0) for k in sorted(set(acl) | set(onceki)) if acl.get(k, 0) != onceki.get(k, 0)}
        bilgi = self._devir_bilgi(arsiv, K)
        if bilgi:
            r["bilgi"] = bilgi
        return r

    def _devir_bilgi(self, arsiv, K):
        """Bakım 15 (README İ15-2; M5, S-PG-9 = B): ≤ K'de karşılığı girilmemiş avans — Tedarikçi / Diğer carinin işaretsiz, bağsız ödemesinin K'de açık CH kalemi → BİLGİ satırı (devir durmaz)."""
        out = []
        # bakım 16 — S-D4A8-2 = B (KULLANICI; README İ16-2): devredilen yıldan ÖNCEKİ yılların mahsupsuz ayları devri durdurmaz — bilgi satırı
        onceki = mahsupsuz_kdv_aylari(arsiv, K, lambda dn: dn[:4] < K[:4])
        if onceki:
            out.append({"kod": "ONCEKI_YIL_KDV_MAHSUBU_YAPILMAMIS", "aylar": onceki})
        for k in sorted(arsiv.kaynaklar.values(), key=lambda x: x.seq):
            if (k.tur != "odeme" or k.durum != "aktif" or k.tarih > K or k.v.get("gider_odemesi") or k.v.get("fatura") or k.v.get("taksit_karti")
                    or k.v.get("fatura_odemesi") or self.tanim["cariler"][k.v["cari"]]["tur"] not in ("tedarikci", "diger")):
                continue
            kal = sum(a["kalan"] for a in arsiv.acik_kalemler(k.v["cari"], K) if a["k"] == "odeme:" + k.id and a["taraf"] == "b")
            if kal > 0:
                out.append({"kod": "KARSILIGI_GIRILMEMIS_AVANS", "cari": k.v["cari"], "odeme": k.id, "kalan": kal})
        return out

    def _kapanis(self, arsiv, K, did):
        """EK-1 M4 Önceki Yıl Sonucu Fişleri (K tarihli, kapanış sınıfı, eskiden yeniye) → N-01 (K yılının SMM'si) → N-02/N-03 → N-04
        → (N-05 yok, KG-13 A) → N-06 → N-07 (yalnız K yılı)."""
        out = {"N01": {}, "onceki_yil": {}, "R": {}}
        yk = yil(K)
        # K-D S-1 = A (README KD2): ÖNCE devirle gelen önceki yıl 590 / 591'i yıl yıl (eskiden yeniye) 570.Y / 580.Y'ye — "Önceki Yıl Sonucu Fişi (Y)", K tarihli, sınıf 4
        aktarim = defaultdict(int)
        for (h, Y), v in sorted(arsiv.onceki_yil_sonuc(K).items(), key=lambda x: (x[0][1], x[0][0])):
            arsiv.fis_ekle(tarih=K, sinif=4, tur="onceki_yil_sonucu", satirlar=[L(h, -v), L(f"570.{Y}" if h == "590" else f"580.{Y}", v)],
                           ek={"adim": "N-08", "yil": Y, "aktarim": h}, kaynak=did)
            aktarim[str(Y)] -= v
        if aktarim:
            out["aktarim"] = dict(aktarim)
        ilk = min([m.tarih for m in arsiv.maddeler()] + [K])
        if self.k.KG12 == "A":                       # KG-12 A + M4: önceki yıllara HİÇBİR fiş o yılların tarihine yazılmaz
            for y in range(yil(ilk), yk):
                ya, yb = f"{y}-01-01", f"{y}-12-31"
                net = defaultdict(int)
                for m in arsiv.maddeler():
                    if m.tarih > yb:
                        break
                    if m.tarih < ya or m.sinif in GT_DISI:
                        continue
                    for s in m.satirlar:
                        if sonuc_hesabi(s["h"]):
                            net[(s["h"], s["c"])] += s["b"] - s["a"]
                smm = arsiv._tahmini_smm(ya, yb)[0]   # SMM_Y = DBS_Y + alış_Y − alış iadesi_Y − DSS_Y (§5)
                R = -sum(net.values()) - smm
                sat = [L(h, -v, c) for (h, c), v in sorted(net.items(), key=lambda x: (x[0][0], x[0][1] or "")) if v]
                sat.append(L("153", -smm))
                if R:                                # 570 / 580 yıl yıl BRÜT (mahsup yok); EK-2 26: alt hesap 570.YYYY / 580.YYYY
                    sat.append(L(f"570.{y}" if R > 0 else f"580.{y}", -R))
                if any(x["b"] or x["a"] for x in sat):   # EK-2 25 / E13: sınıf 4 "önceki yıl sonucu" (N-01'den önce, Gelir Tablosu dışı)
                    arsiv.fis_ekle(K, 4, "onceki_yil_sonucu", sat, {"adim": "N-08", "yil": y}, kaynak=did)
                out["onceki_yil"][str(y)] = {"SMM": smm, "R": R}
                out["R"][str(y)] = R
        fark = arsiv.ana_bakiye("153", K) - arsiv.deger(K)   # N-01: önceki yıl fişlerinden sonra = SMM_K (§5.2)
        if fark:
            arsiv.fis_ekle(K, 2, "stok_degerleme", [L("621", fark), L("153", -fark)], {"yil": yk}, kaynak=did)
        arsiv.degerlenen[yk] = (K, did)
        out["N01"][str(yk)] = fark
        out["DSS"] = arsiv.deger(K)
        bal = arsiv.bakiyeler(K)
        # N-02 / N-03 7/A yansıtma
        n2, n3 = [], []
        for kok, (yans, yhes) in YANSITMA.items():
            alt = {h: v for (h, c), v in bal.items() if ana(h) == kok}
            top = sum(alt.values())
            if top:
                n2 += [L(yans, top), L(yhes, -top)]
                n3 += [L(yhes, top)] + [L(h, -v) for h, v in sorted(alt.items())]
        if n2:
            arsiv.fis_ekle(K, 3, "kapanis", n2, {"adim": "N-02"}, kaynak=did)
            arsiv.fis_ekle(K, 3, "kapanis", n3, {"adim": "N-03"}, kaynak=did)
        # N-04 6xx → 690
        bal = arsiv.bakiyeler(K)
        n4, top = [], 0
        for (h, c), v in sorted(bal.items(), key=lambda x: (x[0][0], x[0][1] or "")):
            if h[0] == "6" and ana(h) not in ("690", "691", "692") and v:
                n4.append(L(h, -v, c))
                top += v
        if n4:
            n4.append(L("690", top))
            arsiv.fis_ekle(K, 3, "kapanis", n4, {"adim": "N-04"}, kaynak=did)
        sonuc = -top                                  # kâr > 0 (KG-12 A: yalnız K yılı; B: bütün yıllar)
        v691 = bal.get(("691", None), 0)              # EK-2 40 / kitap N-06: 691 varsa B 692 / A 691 (692 = 690 − 691)
        n6 = ([L("690", sonuc), L("692", -sonuc)] if sonuc else []) + ([L("692", v691), L("691", -v691)] if v691 else [])
        if n6:
            arsiv.fis_ekle(K, 3, "kapanis", n6, {"adim": "N-06"}, kaynak=did)
        sonuc -= v691
        if sonuc:
            arsiv.fis_ekle(K, 3, "kapanis", [L("692", sonuc), L("590" if sonuc > 0 else "591", -sonuc)], {"adim": "N-07"}, kaynak=did)
        out["sonuc"] = sonuc
        out["R"][str(yk)] = sonuc
        return out

    def _acilislar(self, arsiv, yeni, K, secenek, did, tam=None):
        """N-09…N-13 + EK-1 M2 (her açık kalem kendi vadesiyle), M3 (defterde cari başına tek satır), M5, M12 (ekstre), M13 (128 ayrı)."""
        t = ertesi(K)
        ga = arsiv.gecis()
        mod = arsiv.moduller(K)
        bal = arsiv.bakiyeler(K)
        out = {"acik_kalemler": [], "cariler": {}, "ekstre": {}, "ekstre_cariler": [], "kartlar": {}, "supheli": {}, "stok": {},
               "eksi_stok": [], "kaynaklar": []}

        def ekle(tur, v):
            k = yeni.kaynak_ekle(tur, t, v, id=f"{did}:{tur}:{len(out['kaynaklar']) + 1}", devir=did)
            out["kaynaklar"].append(k.id)
            return k

        def isaret(x):
            return x["kalan"] if x["taraf"] == "b" else -x["kalan"]
        if mod.get(("kasa",)):
            ekle("devir_kasa", {"tutar": mod[("kasa",)]})
        kart_acik, supheli_kalem = defaultdict(list), {}
        for c in sorted(self.tanim["cariler"]):
            ch = arsiv.cari_hesap(c)
            ch_bal = bal.get((ch, c), 0)
            h = cari_devir_kalemleri(arsiv.kuyruk(c, K), ch_bal, t, c)
            # K-D 2 — S-T2-1 = B (README KD2-1 (i)): K sonrası Mahsup Et'in K öncesi karşı belgesi o mahsuba ayrılır → Devir Raporu / ekstre ayrılmış durumdan;
            # devir satırının kalemleri ayrılmamış durumdan (yeni yıl kuyruğu mahsubun gününden itibaren ayrılmışı yükler — Dosya._devir_kalemleri)
            qr = st21_kuyruk(arsiv, tam, c, K, "9999-12-31") if tam is not None else None
            hr = h if qr is None else cari_devir_kalemleri(qr, ch_bal, t, c)
            st21_susma(c, ch_bal, h, hr)
            for kid, xs in h["kart_acik"].items():
                kart_acik[kid] += xs
            ayri, kalemler, artik, sup = hr["ayri"], h["kalemler"], hr["artik"], h["sup"]
            if sup:
                supheli_kalem[c] = sup
                out["supheli"][c] = {"tutar": sum(x["kalan"] for x in sup), "kalemler": [{"k": x["k"], "kalan": x["kalan"],
                                                                                           "vade": x["vade"], "tarih": x["tarih"]} for x in sup]}
            for x in ayri:
                out["acik_kalemler"].append({"cari": c, "k": x["k"], "tur": x["tur"], "kalan": isaret(x), "vade": x["vade"],
                                             "belge_tarihi": x["tarih"]})
            tamami = not ch_bal and not hr["kalemler"]
            if tamami and not (secenek == "borc_alacak" and bal.get(("128", c), 0)):     # M12: bakiyesi 0 ve açık kalemsiz → satır yok
                continue                              # bakım 28 — S-258-60 = A (README İ28-9): borcunun tamamı şüphelide olan caride iki toplam satırı aşağıda
            if ch_bal:                                # K-D 3 S-T5-1 = A: bakiyesi 0 caride defterde madde yok (M3: net 0); ekstre / Devir Raporu satırları aşağıda
                ekle("devir_cari", {"cari": c, "tutar": ch_bal, "kalemler": kalemler})   # M3: defterde tek satır
            if not tamami:
                out["cariler"][c] = {"bakiye": ch_bal, "acilis": artik}
            # bakım 23 — S-255-2 = A (README İ23-4): devir ekstresi de cari görünümüdür — iptal edilen faturanın iki maddesi toplamlara girmez
            # bakım 27 — S-258-13 = A, üçüncü satır (README İ27-6): toplamlar 120 + 128; Şüpheli Alacağa Al ve Şüpheliden Çıkar tutarın yalnız yerini değiştirir, SAYILMAZ
            hs = [s for m in arsiv.maddeler() if m.tarih <= K and not m.ek.get("iptal_izi") and m.tur not in ("supheliye_al", "supheliden_cikar")
                  for s in m.satirlar if s["h"] in (ch, "128") and s["c"] == c]
            hb, ha = sum(s["b"] for s in hs) - bal.get(("128", c), 0), sum(s["a"] for s in hs)
            satir, bak = [], 0

            def yaz(aciklama, borc, alacak, vade=None):
                nonlocal bak
                bak += borc - alacak
                satir.append({"tarih": t, "aciklama": aciklama, "borc": borc, "alacak": alacak, "vade": vade, "bakiye": bak})
            if secenek == "borc_alacak":              # M12: Borç / Alacak Toplamı açık kalemler düşülmüş
                bt = hb - sum(x["kalan"] for x in ayri if x["taraf"] == "b")
                at = ha - sum(x["kalan"] for x in ayri if x["taraf"] == "a")
                ozet = {"Borç Toplamı": bt, "Alacak Toplamı": at}
                if bt:
                    yaz("Devir — Borç Toplamı", bt, 0)
                if at:
                    yaz("Devir — Alacak Toplamı", 0, at)
            else:
                db = ch_bal - sum(isaret(x) for x in ayri)
                ozet = {"Devir Bakiyesi": db}
                if db:
                    yaz("Devir Bakiyesi", max(db, 0), max(-db, 0))
            for x in ayri:                            # açık kalemler vade sırasıyla (eşitse belge tarihi); asıl belge açıklamada
                no = x["k"].split(":", 1)[1] if x["k"] and ":" in x["k"] else x["k"]
                yaz(f"Devir: {no} ({x['tarih']})", x["kalan"] if x["taraf"] == "b" else 0, x["kalan"] if x["taraf"] == "a" else 0, x["vade"])
            if tamami and not satir:                  # bakım 28 (README İ28-9): kapanmış kalem de yok → cari ekstrede yok
                continue
            out["ekstre_cariler"].append(c)
            out["ekstre"][c] = dict(ozet, acik_kalemler=len(ayri), satirlar=satir)
        for anah, v in sorted(mod.items(), key=lambda x: str(x[0])):
            if anah[0] == "banka":
                ekle("devir_banka", {"banka": anah[1], "tutar": v})
            elif anah[0] == "kart":
                ekle("devir_kart", {"kart": anah[1], "tutar": v})
            elif anah[0] == "kredi":
                ekle("devir_kredi", {"kredi": anah[1], "tutar": v})
            elif anah[0] == "pos_atanmamis":             # K-D 2 S184 / S215 (README KD2-6): 108.00 yeni yıla AYNEN
                ekle("devir_pos_atanmamis", {"tutar": v})
        dg = arsiv.degerleme(K)                       # M5: miktar = K miktarı (eksi dahil), eksi üründe değer 0
        self._fiyatsiz_urun_susma(arsiv, dg)
        yeni.devir_birim = dict(arsiv._bilinen_birim) if dg["urunler"] else dict(arsiv.devir_birim)      # bakım 25 (README İ25-7): miktar sıfır / eksi olsa da
        kal = [{"urun": u, "miktar": x["miktar"], "deger": x["deger"]} for u, x in sorted(dg["urunler"].items()) if Fraction(x["miktar"]) or x["deger"]]
        if kal:
            ekle("devir_stok", {"kalemler": kal})
        out["stok"] = {x["urun"]: {"miktar": x["miktar"], "deger": x["deger"]} for x in kal}
        out["eksi_stok"] = sorted(dg["eksi"])
        for eid, e in sorted(ga.evrak.items()):
            if e["durum"] in ("portfoy", "tahsilde", "verildi", "ciro", "karsiliksiz"):
                ekle("devir_evrak", {"evrak": eid, "durum_kaydi": {a: b for a, b in e.items() if a != "gecmis"}})
        for kid, it in sorted(ga.pos.items()):
            if it.get("gecersiz") or it["valor"] <= K:
                continue
            tutar = it["brut"] - it["iade"] - ((it["kom"] - it["kom_iade"]) if self.k.KG6 == "A" else 0)
            ekle("devir_pos", {"tahsilat": kid, "tutar": tutar, "kalem": {a: b for a, b in it.items() if a != "seq"}})
        for kid, y in sorted(ga.yoldaki.items()):
            if y["valor"] > K:
                ekle("devir_yoldaki", {"kaynak": kid, "alici": y["alici"], "tutar": y["tutar"], "valor": y["valor"]})
        for c, rs in sorted(ga.supheli.items()):
            sk, sp = ga.sup_toplam(c)
            if sk or sp:
                ekle("devir_supheli", {"cari": c, "kalan": sk, "karsilik": sp, "kalemler": supheli_kalem.get(c, []),
                                       "kayitlar": [dict(r) for r in rs if r["kalan"] or r["karsilik"]]})
        for kid, kt in sorted(ga.kart.items()):
            kayit = {a: b for a, b in kt.items() if a != "kapama"}
            # K-D (README KD2 ek): zincirleme devirde kartın İLK kaynağı korunur (M1e / K3 kart kapısı)
            kayit.update(kaynak="devir", ilk_kaynak=kt.get("ilk_kaynak", kt["kaynak"]), acik_taksitler=kart_acik.get(kid, []))
            ekle("devir_taksit", {"kart": kid, "kart_kaydi": kayit, "odenen": mod.get(("taksit_odenen", kid), 0)})
            out["kartlar"][kid] = {"cari": kt["cari"], "acik_taksitler": [{"vade": x["vade"], "kalan": x["kalan"]} for x in kart_acik.get(kid, [])]}
        for kid, ki in sorted(ga.kart_iptal.items()):    # K-D BM§2 (4) (README KD8 (ii)): faturası iptal edilip KAPANAN kart (S15 / S210) yeni yılda kapalı, taksitsiz
            kayit = {"cari": ki["cari"], "toplam": 0, "taksitler": [], "kaynak": "devir", "ilk_kaynak": "iptal", "fatura": None, "kapali": True,
                     "tarih": ki["tarih"], "seq": ki["seq"], "sinif": 1, "odenen": 0, "acik_taksitler": []}
            ekle("devir_taksit", {"kart": kid, "kart_kaydi": kayit, "odenen": mod.get(("taksit_odenen", kid), 0)})
            out["kartlar"][kid] = {"cari": ki["cari"], "acik_taksitler": []}
        # N-13 tamamlayıcı: her bilanço hesabı (G hariç) için arşiv K bakiyesi − N-09…N-12'nin karşıladığı; 191 / 391 DÖNEM etiketiyle (M8-3)
        kars = defaultdict(int)
        for m in yeni.gecis().maddeler:
            if m.tarih == t and m.sinif == 0 and getattr(yeni.kaynaklar.get(m.kaynak), "devir", None) == did:
                for s in m.satirlar:
                    kars[(s["h"], s["c"])] += s["b"] - s["a"]
        tamam = []
        et = kdv_etiketleri(arsiv, K)
        for (h, c), v in sorted(bal.items(), key=lambda x: (x[0][0], x[0][1] or "")):
            if not bilanco_hesabi(h) or ana(h) == G:
                continue
            fark = v - kars.get((h, c), 0)
            if not fark:
                continue
            if h in KDV_HESAPLARI:
                for (hh, dn), x in sorted(et.items(), key=lambda z: (z[0][0], z[0][1] or "")):
                    if hh == h and x:
                        tamam.append(L(h, x, None, donem=dn))
                        fark -= x
            if fark:
                tamam.append(L(h, fark, c))
        for (h, c), v in kars.items():
            if bilanco_hesabi(h) and ana(h) != G and (h, c) not in bal and v:
                tamam.append(L(h, -v, c))
        if tamam:
            top = sum(s["b"] - s["a"] for s in tamam)
            tamam.append(L(G, -top))
            yeni.fis_ekle(t, 0, "devir_acilis", tamam, {"adim": "N-13", "fis_grubu": f"devir_acilis:{did}"}, kaynak=did)
        out["N13"] = {anahtar(s["h"], s["c"]) + (f"@{s['e']['donem']}" if s["e"] and s["e"].get("donem") else ""): s["b"] - s["a"]
                      for s in tamam}
        return out

    def _fiyatsiz_urun_susma(self, arsiv, dg):
        """Bakım 24 — S-255-28 = A (README İ24-5 (b)): kart fiyatı olmayan üründe fiyatsız AÇILIŞ stoğu varsa ya da değeri verecek fiyatlı giriş yoksa devirde kâhin susar."""
        fiyatsiz = {u for u in dg["urunler"] if not self.tanim["urunler"].get(u, {}).get("alis_fiyati")}
        acilis = {x["urun"] for k in arsiv.kaynaklar.values() if k.tur == "stok_acilis" and k.durum == "aktif" for x in k.v["kalemler"] if not Fraction(x["birim_maliyet"])}
        for u in sorted(fiyatsiz):
            x = dg["urunler"][u]
            if Fraction(x["miktar"]) > 0 and (u in acilis or not x["deger"]):
                raise AssertionError(f"senaryo hatası: S-255-28 — {u}: kart fiyatı yok, {'açılış stoğu fiyatsız' if u in acilis else 'fiyatlı girişi yok'}; kâhin susar (README İ24-5)")

    def devri_yenile(self, o):                       # N-14 (G7; EK-1 M9)
        if not self.devirler:
            raise Red("DEVIR_YOK")
        kayit = self.devirler[-1]
        did, K = kayit["id"], kayit["K"]
        arsiv, yeni = self.arsivler[-1], self.canli
        yedek_a, yedek_y = arsiv.kopya(), yeni.kopya()
        bugun = o.get("bugun") or ertesi(son_tarih(yeni))
        onceki_acl = {anahtar(*k): v for k, v in acilis_bakiyeleri(yeni, K, did).items()}
        onceki_acik = {x["k"]: x["kalan"] for x in kayit["acilis"]["acik_kalemler"]}
        gec_once = {c: yeni.gecikmis(c, bugun)["gecikmis"] for c in sorted(self.tanim["cariler"])}
        bag_once = bag_tutarlari(yeni, bugun)
        try:
            arsiv.fisler = [f for f in arsiv.fisler if f.kaynak != did]
            arsiv.degerlenen = {y: x for y, x in arsiv.degerlenen.items() if x[1] != did}
            arsiv.kilit = None                           # bakım kipi (yetkili + gerekçe)
            arsiv.ust = K
            arsiv.degisti()
            for x in o.get("duzeltmeler", []):
                if x.get("tarih", K) > K and x["tur"] != "iptal":      # bakım 23 (README İ23-2): iptal günü yeni yılda olabilir; ters madde K'de
                    raise Red("ARSIV_TARIH", "düzeltme K'den sonra")
                self.uygula(x, arsiv)
            kapanis = self._kapanis(arsiv, K, did)
            arsiv.kilit = K
            # M9 A: ÇAKIŞMA yalnız düzeltmeyle TAMAMEN kapanan / yok olan açık kaleme K sonrası BAĞ varsa (kısmi düşüşte bağ korunur)
            bagli, bag_kayit = defaultdict(int), defaultdict(list)
            for k in sorted(yeni.kaynaklar.values(), key=lambda x: x.seq):
                # bakım 16 (README İ16-11, kod sırasında): silinmiş (aktif olmayan) tahsilat bağ saymaz — kararın "bağ düzeltildikten sonra Yenile kabul"ü
                if k.devir is None and k.durum == "aktif" and k.v.get("fatura") and "fatura:" + k.v["fatura"] in onceki_acik:
                    bagli["fatura:" + k.v["fatura"]] += k.v.get("tutar", 0)
                    bag_kayit["fatura:" + k.v["fatura"]].append({"tahsilat": k.id, "tarih": k.tarih, "tutar": k.v.get("tutar", 0)})
            yeni_acik = defaultdict(int)
            for c in self.tanim["cariler"]:
                for x in arsiv.acik_kalemler(c, K):
                    yeni_acik[x["k"]] += x["kalan"]
            # bakım 16 — S-YEN-1 = A (KULLANICI; README İ16-11): düzeltilen (kalanı düşen) kalemin yeni kalanı K sonrası bağlı tahsilatların toplamının ALTINA düşerse Yenile DURUR (M9 A'nın
            # "tamamen kapanan" sınıfı bunun içinde); bağlı toplam zaten eski kalanı aşıyorduysa (bağ fazlası bağsızdı) kararda yok → kâhin susar
            cakisma = []
            for f, b in bagli.items():
                yk, ok = yeni_acik.get(f, 0), onceki_acik.get(f, 0)
                if b and b > yk and (yk < ok or not yk):
                    if b > ok and yk:
                        raise AssertionError(f"senaryo hatası: S-YEN-1 — {f}: bağlı tahsilatlar ({b}) eski kalanı ({ok}) zaten aşıyordu; düzeltilen kalanın ({yk}) altına düşmenin "
                                             "bu hâli kararda yok — kâhin susar (README İ16-11)")
                    cakisma.append(f)
            if cakisma:
                raise Red("DEVIR_YENILE_CAKISMA", ",".join(sorted(cakisma)),
                          ek={"cakismalar": [dict(x, kalem=f, yeni_tutar=yeni_acik.get(f, 0)) for f in sorted(cakisma) for x in bag_kayit[f]]})
            for kid in [i for i, k in yeni.kaynaklar.items() if k.devir == did]:
                del yeni.kaynaklar[kid]
            yeni.fisler = [f for f in yeni.fisler if f.kaynak != did]
            yeni.degisti()
            acilis = self._acilislar(arsiv, yeni, K, kayit["secenek"], did, devirsiz_dosya(arsiv, yeni, did))
        except Exception:
            self.arsivler[-1], self.canli = yedek_a, yedek_y
            # bakım 22 (kod sırasında; README İ22-5): canlının st21 kaydı paylaşılan arşiv nesnesine bakar — reddedilen Yenile'nin düzelttiği nesneye değil geri konan yedeğe
            yedek_y.st21 = {x: ((yedek_a, y[1]) if x == did else y) for x, y in yedek_y.st21.items()}
            yedek_y.degisti()
            raise
        kayit["kapanis"], kayit["acilis"] = kapanis, acilis
        kayit["degismezler"] = devir_degismezleri(arsiv, yeni, K, None, did, devirsiz=devirsiz_dosya(arsiv, yeni, did), kapanis=kapanis,
                                                  acilis=acilis)
        r = self._devir_raporu(kayit, arsiv, yeni, onceki_acl)
        r["uyarilar"] = eksi_uyarilari(yeni)
        gec_sonra = {c: yeni.gecikmis(c, bugun)["gecikmis"] for c in sorted(self.tanim["cariler"])}
        r["gecikmis_degisen"] = {c: {"once": gec_once[c], "sonra": gec_sonra[c]} for c in gec_once if gec_once[c] != gec_sonra[c]}
        bag_sonra = bag_tutarlari(yeni, bugun)
        r["bag_degisen"] = {k: {"once": bag_once.get(k, 0), "sonra": bag_sonra.get(k, 0)}
                            for k in sorted(set(bag_once) | set(bag_sonra)) if bag_once.get(k, 0) != bag_sonra.get(k, 0)}
        self.raporlar[o.get("ad", did + "-yenile")] = r

    def devri_geri_al(self, o):                      # N-15 (devir öncesi kalıcı yedek)
        if not self.devirler:
            raise Red("DEVIR_YOK")
        kayit = self.devirler.pop()
        self.arsivler.pop()
        sonra = [k.id for k in self.canli.kaynaklar.values() if k.devir is None and k.id not in kayit["yedek"].kaynaklar]
        self.canli = kayit["yedek"]
        self.canli.degisti()
        self.raporlar[o.get("ad", kayit["id"] + "-geri-al")] = {"geri_alindi": kayit["id"], "kaybolan_hareketler": sonra}

    # -- sonuç
    def son_tarih(self, d):
        return son_tarih(d)

    def sonuc(self):
        deg = {"canli": degismezler(self.canli, self.son_tarih(self.canli))}
        for i, a in enumerate(self.arsivler):
            deg[f"arsiv:{i}"] = degismezler(a, a.ust)
        out = {"dil": DIL, "kurallar": self.k.etiket(), "raporlar": self.raporlar, "redler": self.redler, "degismezler": deg,
               "devirler": [{"id": d["id"], "K": d["K"], "degismezler": d["degismezler"]} for d in self.devirler],
               "acilis_olabilir": sorted(self.canli.gecis().acilis_olabilir)}
        sus = [dict(v, kural="S168", kaynak=tid, dosya=d.ad) for d in [self.canli] + self.arsivler for tid, v in d.gecis() and d.s168_sus.items()]
        sus += self.s192_sus                          # bakım 13 (Ü14): S192 kalem raporu susmaları
        if sus:                                       # S168 (README bakım 12 Ş14): kâhin bu carilerin 120 / 128 ayrımında susar (yalnız doluysa yazılır; arşiv dosyaları dahil)
            out["susmalar"] = sorted(sus, key=lambda x: (x["tarih"], x.get("kaynak", ""), x.get("rapor", ""), x.get("cari", ""), x["dosya"]))
        return out


# bakım 16 (README İ16-3; dil eki §4 (a)): "Sırayla Mahsup Et" tarihsiz (bugün alanı yazıldığı anı söyler) — bulunduğu yerde kalır
TARIH_SIRASI_SINIRI = ("rapor", "devir", "devri_yenile", "devri_geri_al", "kdv_sirayla_mahsup")


def tarih_sirasi(olaylar):
    """K-D 3 (README KD3-11; karşılaştırma §3 madde 6 — programı süren araç saati geri alamaz): giriş olayları TARİH SIRASIYLA; aynı tarihte yazılış sırası korunur (kararlı
    sıralama). Rapor / devir / Devri Yenile / Geri Al olayları ve açıkça `geriye_tarihli` işaretli giriş (GERİYE TARİHLİ GİRİŞ sınıfı) bulundukları yerde kalır; aralarındaki
    bölümler ayrı sıralanır. Tarihsiz KDV mahsubu (ve Geri Al'ı) ay sonu tarihli sayılır."""
    out, parca = [], []

    def bosalt():
        out.extend(o for _, o in sorted(parca, key=lambda x: x[0]))
        parca.clear()
    for o in olaylar:
        if o["tur"] in TARIH_SIRASI_SINIRI or o.get("geriye_tarihli"):
            bosalt()
            out.append(o)
            continue
        parca.append((o.get("tarih") or ay_sonu(o["ay"]), o))
    bosalt()
    return out


def son_tarih(d):
    ms = d.maddeler()
    return ms[-1].tarih if ms else "2000-01-01"


def excel_eski_yukleme_gunu(g, k):
    """Bakım 16 — S-DKA611-1 = A (README İ16-10): kart eski (2.4.9) kuralın alanındaysa ödenenin günü (yükleme günü), değilse None. Alan: 2.4.9 kuralıyla türetme (kilit anındaki donmuş
    defter) ya da güncel türetmede Kayıt Tarihi 2.4.9 donmuş sınırının içinde; yükleme anı yoksa Kayıt Tarihi."""
    d = g.d
    if not (g.kural == "2.4.9" or (d.donmus is not None and d.donmus_kural == "2.4.9" and k.tarih <= d.donmus_sinir)):
        return None
    ani = k.v.get("yukleme_ani")
    yp = yerel_gun(ani) if ani else k.tarih
    return yp if yp > k.tarih else None


def eslestirme_590(d, yil_suzgec):
    """Bakım 16 (README İ16-8): Açılış Eşleştirme fişlerinin (ve onların ters kayıtlarının) 590 / 591 satırlarının alacak − borç toplamı; fişin yılı süzgeçten geçenler."""
    es = {f.id for f in d.fisler if f.tur == "acilis_eslestirme"}
    return sum(s["a"] - s["b"] for f in d.fisler if (f.tur == "acilis_eslestirme" or (f.tur == "ters" and f.ek.get("ters_of") in es)) and yil_suzgec(yil(f.tarih))
               for s in f.satirlar if ana(s["h"]) in ("590", "591"))


def mahsupsuz_kdv_aylari(d, t, suzgec):
    """Bakım 16 (README İ16-1 … İ16-3): t itibarıyla dönem etiketli 191 ya da 391 net bakiyesi sıfır olmayan (mahsup edilmemiş) aylar — artan "YYYY-MM" (KDV Mahsup Fişi'nin H / İ ölçüsü)."""
    return sorted({dn for (h, dn), x in kdv_etiketleri(d, t).items() if x and dn and suzgec(dn)})


def eskiyen_mahsup(d, K):
    """Bakım 29 — S-258-67 = A, altıncı satırın yorumu (README İ29-12): etkin mahsupların devreden KDV'si (D) bugünkü 190 ile ay ay karşılaştırılır; ilk ayrılan ay ESKİMİŞTİR. Bütün aylar
    sırayla yeniden mahsup edilseydi K'deki 190 ve ödenecek toplam değişmiyorsa (fark sonraki aylarda TÜMÜYLE kullanılmış) None; değişiyorsa eskiyen ilk ay."""
    def etki(H, It, D):                               # (190'a, 360'a alacak)
        return (It - H, 0) if It + D - H >= 0 else (-D, H - It - D)
    ilk, gercek, yeni = None, [0, 0], [0, 0]
    for f in sorted((f for f in d.fisler if f.tur == "kdv_mahsup" and f.ters is None and f.tarih <= K), key=lambda f: f.ek["ay"]):
        H, It, D = f.ek["H"], f.ek["I"] + sum(f.ek.get("onceki_yil_azalis", {}).values()), f.ek["D"]
        x = etki(H, It, D)
        gercek[0] += x[0]
        gercek[1] += x[1]
        simdi = d.bakiyeler(f.tarih).get(("190", None), 0) - x[0]
        if ilk is None and simdi != D:
            ilk = f.ek["ay"]
        x = etki(H, It, simdi - (gercek[0] - x[0]) + yeni[0])
        yeni[0] += x[0]
        yeni[1] += x[1]
    return ilk if ilk and gercek != yeni else None


def kdv_etiketleri(d, t, haric=frozenset()):
    """191 / 391 bakiyeleri KDV dönemi etiketine göre (EK-1 M8): {(hesap, dönem): borç − alacak}."""
    out = defaultdict(int)
    for m in d.maddeler():
        if m.tarih > t:
            break
        if m.id in haric:
            continue
        for s in m.satirlar:
            if s["h"] in KDV_HESAPLARI:
                out[(s["h"], (s["e"] or {}).get("donem"))] += s["b"] - s["a"]
    return out


def bag_tutarlari(d, t):
    """Devri Yenile raporu "Bağı Değişen Ödemeler" (EK-1 M9): kaynak kaydı → bağla kapattığı tutar."""
    out = defaultdict(int)
    for c in d.tanim["cariler"]:
        for o in d.kuyruk(c, t).ogeler:
            if o["link"] and o["kaynak"] and o["bagla"]:
                out[o["kaynak"]] += o["bagla"]
    return dict(out)


def devirsiz_dosya(arsiv, yeni, did):
    """Arşiv (≤ K) + yeni yılın kendi kayıtları (> K), devir satırları olmadan — "devir şirketin durumunu değiştirmez" denetimi."""
    d = Dosya(arsiv.tanim, arsiv.k, arsiv.sayac, "devirsiz", arsiv.defter_turu)
    d.kaynaklar = {i: copy.deepcopy(k) for i, k in arsiv.kaynaklar.items()}
    d.kaynaklar.update({i: copy.deepcopy(k) for i, k in yeni.kaynaklar.items() if k.devir != did})
    d.fisler = [copy.deepcopy(f) for f in arsiv.fisler if f.kaynak != did] + [copy.deepcopy(f) for f in yeni.fisler if f.kaynak != did]
    d.donmus, d.donmus_sinir, d.donmus_kural = arsiv.donmus, arsiv.donmus_sinir, arsiv.donmus_kural
    d.kural_farki_fisi = arsiv.kural_farki_fisi
    d.gecis_gunu, d.guncelleme_bekliyor = arsiv.gecis_gunu, arsiv.guncelleme_bekliyor           # bakım 13 (A2)
    d.kilit_gunleri = sorted(set(arsiv.kilit_gunleri) | set(yeni.kilit_gunleri))      # bakım 25 (README İ25-1)
    d.kilit = yeni.kilit                              # EK-2B §5.3 / karar (3): devirsiz eş AYNI kilitle (L = K)
    d.devir_birim = dict(arsiv.devir_birim)           # bakım 25 (README İ25-7)
    d.sozler = [dict(x) for x in yeni.sozler]         # K-D BM§2 (3): sözler iki dosyada aynı
    d.st21 = dict(arsiv.st21)                         # K-D 2: daha önceki devirlerin satırları (zincirleme) kendi arşivleriyle
    d.st21.update({x: y for x, y in yeni.st21.items() if x != did})
    d.degisti()
    return d


def kilitli_kopya(d, kilit):
    """M2 karşılaştırması için devirsiz dosyanın aynı kilitli kopyası (karar (3)); K sonrası kayıtlar K kilidi altında yazılmış sayılır (README Y14)."""
    x = d.kopya()
    x.kilit = max(kilit, x.kilit) if x.kilit else kilit
    x.kilit_gunu_ekle(kilit)
    kilide_cek(x, kilit)
    x.degisti()
    return x


S19_BAG_TURLERI = ("tahsilat", "odeme", "satis_iade_faturasi", "alis_iade_faturasi")


def s19_devir_kayitlari(d, K):
    """S24 A (kullanıcı 06.11 06:26; README Z1, Z3; bakım 4 Y14): devirden ÖNCE (kilit < K iken ya da kilit yokken) yazılmış K sonrası karşılıksız / bağ
    kayıtları — Devir Raporu bunları listeler (devir hepsini K kilidiyle değerlendirir: kilide_cek). Kilit = K iken yazılmış kayıt listede yok."""
    out = []
    for k in d.kaynaklar.values():
        if k.tarih <= K or (k.kilit is not None and k.kilit >= K) or k.durum != "aktif":
            continue
        v = k.v
        if (k.tur == "evrak_karsiliksiz" or k.tur == "mahsup" or (k.tur == "taksit_karti" and v.get("kaynak") == "fatura")
                or (k.tur in S19_BAG_TURLERI and (v.get("fatura") or v.get("taksit_karti") or v.get("asil_fatura")))):
            out.append(k.id)
    return sorted(out)


def kilide_cek(d, K):
    """S24 A (kullanıcı 06.11 06:26; README Z2; bakım 4'te Y14 olarak susarak sürdürülen davranış artık KURAL): devir, K sonrası kayıtları K kilidiyle
    değerlendirir — S11 / R3 kararı yeni yılda K kilidiyle (fatura kapalı, karşılıksız ayrı borç; ≤ K bağsız kapanış geri alınmaz)."""
    for k in d.kaynaklar.values():
        if k.tarih > K and (k.kilit is None or k.kilit < K) and k.tur != "mahsup":   # K-D 2 S-T2-1 = B (README KD2-1 (ii)): Mahsup Et yazılış kilidiyle kalır
            if not k.cekildi:                        # bakım 17 (README İ17-2): asıl yazılış kilidi iade küçültmesi için saklanır (bir kez)
                k.ilk_kilit, k.cekildi = k.kilit, True
            k.kilit = K


def devir_fg_kalemleri(arsiv, K, c):
    """Bakım 22 — S-KD3AF-1 = A (README İ22-5): devrin FATURA GÖRÜNÜMÜ (karar (5)) açık kalemleri — arşivin K itibarıyla fatura görünümü kuyruğundan, `cari_devir_kalemleri` düzeniyle
    (açık fatura / iade / borç kalemleri ayrı, kendi kalanıyla; kalan fatura dışı artık net satır; kart taksitleri kartla). Toplam = carinin K bakiyesi (devir bakiyesi DEĞİŞMEZ)."""
    ch_bal = arsiv.bakiyeler(K).get((arsiv.cari_hesap(c), c), 0)
    return cari_devir_kalemleri(arsiv.kuyruk(c, K, fg=True), ch_bal, ertesi(K), c)["kalemler"]


def cari_devir_kalemleri(q, ch_bal, t, c):
    """Devrin bir cari için açık kalemleri (EK-1 M2, M3, M12, M13; README K-D KD5–KD8): q = K itibarıyla kuyruk, ch_bal = CH K bakiyesi, t = K+1."""
    ayri, kart_acik, kart_top, artik_ilk, alinan = [], defaultdict(list), 0, None, 0
    for o in sorted((o for o in q.ogeler if o["kalan"] > 0), key=s2_anahtari):
        if o["kart"] and not q.kartlar.get(o["kart"], {}).get("kapali"):
            kart_acik[o["kart"]].append({"vade": o["vade"], "kalan": o["kalan"], "tarih": o["tarih"], "sira": list(o["sira"])})
            kart_top += o["kalan"]
        elif o["taraf"] == "b" or o["tur"] in ("fatura", "iade") or (q.fg and o["tur"] == "alacak_yaz"):    # bakım 25 (README İ25-2): fatura görünümünde Alacak Yaz avansla birleşmez · M2: her açık borç kalemi + açık fatura (G2) ayrı; bakım 17 (README İ17-7): K'de açık İADE BELGESİ de ayrı
            ayri.append({"k": o["k"], "tur": o["tur"], "taraf": o["taraf"], "kalan": o["kalan"], "tarih": o["tarih"],
                         "vade": o["vade"], "sira": list(o["sira"])})
        else:
            artik_ilk = artik_ilk or o
            alinan += o["kalan"] - q.borc_acik(o)     # bakım 25 (README İ25-6): net satırın alınan para kısmı
    if alinan and getattr(q, "alinan_of", None):
        alinan = q.alinan_of()                        # bakım 26 (README İ26-5): ölçü görünümündeki alınan para
    artik = ch_bal - sum(x["kalan"] if x["taraf"] == "b" else -x["kalan"] for x in ayri) - kart_top   # yalnız açık alacak (avans) ya da kartların karşıladığı kısım
    kalemler = list(ayri)
    if artik:
        bas = artik_ilk or {"vade": t, "tarih": t, "sira": (0, 0, 0)}
        kalemler.append({"k": f"devir_net:{c}", "tur": "devir_net", "taraf": "b" if artik > 0 else "a", "kalan": abs(artik),
                         "tarih": bas["tarih"], "vade": bas["vade"], "sira": list(bas["sira"]), **({"alinan": min(alinan, -artik)} if artik < 0 and alinan else {})})
    sup = [{"k": x["k"], "tur": x["tur"], "tarih": x["tarih"], "vade": x["vade"], "sira": list(x["sira"]), "kalan": x["kalan"],
            "kayit": x.get("kayit")}
           for x in sorted(q.supheli, key=s2_anahtari) if x["kalan"] > 0]
    return {"ayri": ayri, "kart_acik": dict(kart_acik), "kalemler": kalemler, "artik": artik, "sup": sup}


def st21_kuyruk(arsiv, tam, c, K, t, fg=False):
    """K-D 2 — S-T2-1 = B (README KD2-1): tam geçmişin (devirsiz eş) t itibarıyla kuyruğunda K sonrası Mahsup Et olaylarının K ve öncesi öğelere ayırdığı tutarlarla
    arşivin K kuyruğu; ayırma yoksa None."""
    if tam is None:
        return None
    q = tam.kuyruk(c, t, fg=fg)                     # bakım 22 (README İ22-5): fg → fatura görünümü ayırmaları
    olaylar, _ = tam._kuyruk_olaylari(c, t)
    n = sum(1 for x in olaylar if x[0][0] <= K)
    rez = {(b, i): v for (b, i), v in q.rezerv.items() if v > 0 and b >= n and olaylar[b][1] == "mahsup" and int(i.split(":")[0]) < n}
    if not rez:
        return None
    return arsiv.kuyruk_ek(c, K, rez, [(x[0], x[1]) for x in olaylar[:n]], fg=fg)


def st21_susma(c, ch_bal, h, hr):
    """K-D 2 S-T2-1 (README KD2-1 (v)): ayırma kart taksitinin / şüpheli kuyruğunun K kalanını değiştiriyorsa ya da bakiyesi 0 caride açık kalem bırakıyorsa kâhin susar."""
    if hr is h:
        return
    if hr["kart_acik"] != h["kart_acik"] or hr["sup"] != h["sup"]:
        raise AssertionError(f"senaryo hatası: S-T2-1 — {c}: Mahsup Et ayırması kart taksitinin / şüpheli kuyruğunun K kalanını değiştiriyor; kâhin bu birleşimi kurmadı, "
                             "susar (README KD2-1 (v))")
    # K-D 3 — S-T5-1 = A (KULLANICI KARARI 27.11 20:12; README KD3-5): bakiyesi 0 caride ayrılmış açık kalemler kalırsa kâhin artık SUSMAZ — açık satış kalemi taşınır, avans
    # NET DEVİR SATIRINDA (EK-1 M2 A; M12 "bakiyesi 0 VE açık kalemsiz cariye satır yok"); Devir Raporu satırları ve yeni yıl kuyruğu ayrılmış durumdan


def acik_borclar(d, c, t):
    return sorted((o["vade"], o["kalan"]) for o in d.kuyruk(c, t).acik("b"))


def acilis_bakiyeleri(yeni, K, did):
    """Yeni yılın K+1 devir açılışlarından (N-09…N-13) sonraki bilanço bakiyeleri."""
    t = ertesi(K)

    def devirden(m):
        k = yeni.kaynaklar.get(m.kaynak)
        return m.tarih == t and m.sinif == 0 and ((k is not None and k.devir == did) or m.kaynak == did)
    return yeni.bakiyeler(t, devirden)


def eksi_uyarilari(d):
    """G7: Devri Yenile sonrası Kasa / banka eksiye düşerse uyarı."""
    out, bak = [], defaultdict(int)
    for m in d.maddeler():
        for s in m.satirlar:
            if s["h"] == "100" or ana(s["h"]) == "102":
                bak[s["h"]] += s["b"] - s["a"]
                if bak[s["h"]] < 0:
                    out.append({"hesap": s["h"], "tarih": m.tarih, "bakiye": bak[s["h"]]})
    return out


# ------------------------------------------------------------------------------------------------ değişmezler
def degismezler(d, t):
    """Genel değişmezler (§8). Sözlük: ad → [] (boş = tuttu) ya da hata listesi."""
    out = {}
    hata = []
    for m in d.maddeler():
        if m.satirlar:
            tb, ta = sum(s["b"] for s in m.satirlar), sum(s["a"] for s in m.satirlar)
            if tb != ta or tb <= 0:
                hata.append(m.id)
    out["madde_dengesi"] = hata
    mz = d.mizan("0000-01-01", t)
    out["mizan_dengesi"] = [] if mz["toplam"]["borc"] == mz["toplam"]["alacak"] and mz["toplam"]["bakiye"] == 0 else [mz["toplam"]]
    b = d.bilanco(t)
    out["aktif_pasif"] = [] if b["fark"] == 0 else [b["fark"]]
    if d.kapanis_tarihi(t) is None:
        gt = d.gelir_tablosu(f"{yil(t)}-01-01", t)
        onceki_var = b["gecmis_yillar_kapanmamis"] != 0 or "KAPANMAMIS_ONCEKI_YIL" in b["kesin_degil"]
        if d.k.KG12 == "A" or not onceki_var:
            out["gt_bilanco_kar"] = [] if gt["kalemler"]["DNK"] == b["donem_net_kari"] else [gt["kalemler"]["DNK"], b["donem_net_kari"]]
    elif d.k.KG12 == "A":
        c = d.kapanis_tarihi(t)
        gt = d.gelir_tablosu(f"{yil(c)}-01-01", c)
        n7 = sum(s["a"] - s["b"] for f in d.fisler if f.tur == "kapanis" and f.ek.get("adim") == "N-07" and f.tarih == c
                 for s in f.satirlar if ana(s["h"]) in ("590", "591"))
        out["gt_bilanco_kar"] = [] if gt["kalemler"]["DNK"] == n7 else [gt["kalemler"]["DNK"], n7]
    out["modul_defter"] = modul_defter_farki(d, t)
    if d.taban is not None:                                   # K-D BM§2 (5) (README KD9): yeni yıl dosyasında K ve öncesi tarihli madde YOK
        out["devir_tabani"] = [m.id for m in d.maddeler() if m.tarih <= d.taban]
    # S127 = A (KULLANICI KARARI 11.11 13:29; README bakım 12 Ş12): bir olay tek kez yazılır — Excel kartının maddeleri ya hep donmuş defterden ya hep güncel türetmeden
    s127 = []
    if d.donmus is not None:
        # bakım 16 (README İ16-10): madde kimliği düzeyinde — S-DKA611-1 = A ile kartın ödenen maddesi açık dönemde (yükleme günü), kart maddesi donmuş defterde olabilir
        donmus = {m.id for m in d.donmus}
        for kid in sorted(k.id for k in d.kaynaklar.values() if k.tur == "taksit_excel"):
            if any(m.kaynak == kid and m.tarih > d.donmus_sinir and m.id in donmus for m in d.gecis().maddeler):
                s127.append(f"{kid}: donmuş defterde ve açık dönemde")
    out["s127_tek_yazim"] = s127
    bdm = []
    for a, x in mz["ana"].items():
        bd = d.buyuk_defter(a, "0000-01-01", t)
        if bd["son_bakiye"] != x["bakiye"] or bd["toplam_borc"] != x["borc"] or bd["toplam_alacak"] != x["alacak"]:
            bdm.append(a)
    out["buyuk_defter_mizan"] = bdm
    out["tyk"] = tyk_degismezleri(d, t)
    # EK-2 §4 (8) / EK-2B 33: Kasa açılış tarihi ≤ ilk (açılış dışı) nakit hareketi
    # S20 A (README Y17): geri yüklenen (Silinenler'den / yedekten) kayıt — ya da en erken açılışın kendisi geri yüklendiyse — açılıştan önce kalabilir
    # (Mutabakat uyarısı, hata değil); geri yüklenmemiş kayıtta değişmez aynen
    ac = [k for k in d.kaynaklar.values() if k.tur in ("kasa_acilis", "devir_kasa") and k.durum == "aktif" and k.tarih <= t]
    a0 = min((k.tarih for k in ac), default=None)
    acilis_geri = any(k.geri for k in ac if k.tarih == a0)
    ilk = [x[0] for x in d.gecis().mod if x[3] == ("kasa",) and x[5] not in {k.id for k in ac} and x[0] <= t
           and not (acilis_geri or getattr(d.kaynaklar.get(x[5]), "geri", False))]
    out["kasa_acilis_ilk"] = [] if a0 is None or not ilk or min(ilk) >= a0 else [{"acilis": a0, "ilk_hareket": min(ilk)}]
    out["kdv_mahsup"] = [dict(x) for x in d.kdv_ihlal if x["tarih"] <= t]
    if d.k.KG11 == "A" and d.kapanis_tarihi(t) is None:      # EK-1 §4 (8): aylık tahmini SMM toplamı = yıllık
        y = yil(t)
        yillik = d.gelir_tablosu(f"{y}-01-01", t)["kalemler"]["D"]
        aylik, ay = 0, 1
        while ay <= 12 and f"{y}-{ay:02d}-01" <= t:
            aylik += d.gelir_tablosu(f"{y}-{ay:02d}-01", min(t, ay_sonu(f"{y}-{ay:02d}")))["kalemler"]["D"]
            ay += 1
        out["tahmini_aylik_toplam"] = [] if aylik == yillik else [aylik, yillik]
    if d.aktif_kf() is not None:                             # EK-1 §4 (9): 1–5 sınıfı (59x hariç) = yeni kuralla baştan türetilmiş defter (bakım 13: etkin fiş — S197)
        taze = defaultdict(int)
        for m in Gecis(d, s14=d.gecis().s14).kos().maddeler + [f.madde() for f in d.fisler if f.id != d.aktif_kf()]:
            if m.tarih <= t:
                for s in m.satirlar:
                    taze[(s["h"], s["c"])] += s["b"] - s["a"]
        bal = d.bakiyeler(t)
        # B14 (README W18): alt defter hesapları fişle düzeltilmez (BİLİNEN SINIR) — dışarıda; yerine her carinin CH + 128 toplamı yeni kuralla aynı
        out["kural_farki_yeni_kural"] = sorted(anahtar(*k) for k in set(taze) | set(bal)
                                               if k[0][0] in "12345" and not k[0].startswith("59") and not alt_defter_mi(k[0])
                                               and taze.get(k, 0) != bal.get(k, 0))
        for c in sorted(d.tanim["cariler"]):
            ch = d.cari_hesap(c)
            if taze.get((ch, c), 0) + taze.get(("128", c), 0) != bal.get((ch, c), 0) + bal.get(("128", c), 0):
                out["kural_farki_yeni_kural"].append(f"cari:{c}")
    return out


def tyk_degismezleri(d, t):
    """EK-1 §4 (1)–(3): her cari, her denetim günü: 0 ≤ gecikmiş ≤ max(0, CH); Σ açık borç − Σ açık alacak = CH; şüpheli kuyruğu = 128;
    hatırlatma seçimi = gecikmiş (S3 A: şüpheli ayrı)."""
    hata = []
    y = yil(t)
    tarihler = sorted({t} | {f"{y}-{a:02d}-15" for a in range(1, 13) if f"{y}-{a:02d}-15" <= t})
    def fark128(c, tt):
        """B14 BİLİNEN SINIR (README W18): şüpheli kuyruğu güncel kuralla kurulur, defterin 128'i donmuş dönemde eski kuralla — fark = güncel − donmuş (≤ tt)."""
        if d.donmus is None:
            return 0
        s = min(tt, d.donmus_sinir)
        g = sum(x["b"] - x["a"] for m in d.gecis().maddeler if m.tarih <= s for x in m.satirlar if x["h"] == "128" and x["c"] == c)
        e = sum(x["b"] - x["a"] for m in d.donmus if m.tarih <= tt for x in m.satirlar if x["h"] == "128" and x["c"] == c)
        return g - e
    for tt in tarihler:
        bal = d.cari_bakiyeler(tt)                        # bakım 23 (README İ23-4)
        try:
            hat = d.hatirlatma(tt)
        except PosIadeSus:
            continue                                  # bakım 17 (README İ17-13): KD3-1 (a) — o günün TYK denetimi susar (cari kuyruğu iki okumalı)
        sozlu = set(hat.get("odeme_sozu_var", {})) | {x["cari"] for x in hat.get("kahin_susuyor", [])}   # S52 / S72 / S73 (W13, P1, P2); susma yalnız S55
        for c in sorted(d.tanim["cariler"]):
            b = bal.get((d.cari_hesap(c), c), 0)
            q = d.kuyruk(c, tt)
            g = d.gecikmis(c, tt)
            ab = sum(o["kalan"] for o in q.ogeler if o["taraf"] == "b" and o["kalan"] > 0)
            aa = sum(o["kalan"] for o in q.ogeler if o["taraf"] == "a" and o["kalan"] > 0)
            # S55 (README U4 a): hedefi henüz doğmamış bağın taşıyıcısı bekliyor — aradaki dönemde kâhin susar; (i) ve "iki taraf" denetlenmez
            bekleyen = any(x["neden"] == "S55_BEKLEYEN_BAG" for x in g.get("kahin_susuyor", []))
            if not bekleyen and not 0 <= g["gecikmis"] <= max(0, b):
                hata.append(f"{c}@{tt}: gecikmiş {g['gecikmis']} bakiye {b}")
            if ab - aa != b:
                hata.append(f"{c}@{tt}: açık borç {ab} − açık alacak {aa} ≠ CH {b}")
            if ab and aa and not bekleyen:
                hata.append(f"{c}@{tt}: iki taraf birden açık")
            if any(o["kalan"] < 0 for o in q.ogeler) or any(x["kalan"] < 0 for x in q.supheli):
                hata.append(f"{c}@{tt}: eksi kalan")
            b128 = bal.get(("128", c), 0) + fark128(c, tt)
            if g["supheli"] != b128:
                hata.append(f"{c}@{tt}: şüpheli kuyruğu {g['supheli']} ≠ 128 {b128}")
            # S7 A: şüpheli kaydı açık cari otomatik listeye girmez; S52 A: etkin Ödeme Sözü olan (ya da kâhinin sustuğu) cari de
            beklenen = 0 if (g["supheli"] or c in sozlu) else g["gecikmis"]
            if hat["otomatik"].get(c, 0) != beklenen:
                hata.append(f"{c}@{tt}: hatırlatma {hat['otomatik'].get(c, 0)} ≠ {beklenen}")
            if g["supheli"] and (c not in hat["supheli_etiketli"] or hat["elle"].get(c, 0) != g["gecikmis"]):
                hata.append(f"{c}@{tt}: şüpheli etiketi / elle tutarı yanlış")
            for kid, kk in q.kartlar.items():                         # EK-2 §4 (7) / EK-2B §5.4: kart alttaki borcun üstünde kalmaz
                if kk.get("tuketilen") is not None and sum(o["tutar"] - o["kucultme"] for o in kk["taksitler"]) > kk["tuketilen"]:
                    hata.append(f"{c}@{tt}: kart {kid} alttaki borçtan büyük")
            gk = d.gecis().kart
            if any(o["kart"] and o["kart"] not in gk for o in q.ogeler):   # EK-2 §4 (9): kaldırılan kartın taksiti kuyrukta yok
                hata.append(f"{c}@{tt}: kaldırılan kartın taksiti")
    return hata


def modul_defter_farki(d, t):
    """Modül bakiyeleri (kaynaktan) = defter hesapları (§6.4, §8 cari muavin = CH + 128)."""
    mod = d.moduller(t)
    bal = d.bakiyeler(t)
    aski = d.iptal_askida(t)
    fark = []

    def es(ad, a, b):
        if a != b:
            fark.append({"modul": ad, "modul_bakiye": a, "defter": b})
    es("kasa", mod.get(("kasa",), 0), bal.get(("100", None), 0))
    for b in d.tanim["bankalar"]:
        es(f"banka:{b}", mod.get(("banka", b), 0), bal.get(("102." + b, None), 0))
    for k in d.tanim["kartlar"]:
        es(f"kart:{k}", mod.get(("kart", k), 0), -bal.get(("309." + k, None), 0))
    for k in d.tanim["krediler"]:
        es(f"kredi:{k}", mod.get(("kredi", k), 0), -bal.get(("300." + k, None), 0))
    for p in d.tanim["poslar"]:
        es(f"pos:{p}", mod.get(("pos", p), 0), bal.get(("108." + p, None), 0))
    es("yoldaki", mod.get(("yoldaki",), 0), bal.get((YOLDAKI, None), 0))
    es("pos_atanmamis", mod.get(("pos_atanmamis",), 0), bal.get((POS_ATANMAMIS, None), 0))   # K-D 2 (README KD2-6): Anlık Durum "Hesabı Atanmamış" kovası
    for c in d.tanim["cariler"]:                      # K-D 2 (S-KD-3 = B): B5 penceresi kalktı
        ch = d.cari_hesap(c)
        es(f"cari:{c}", mod.get(("cari", c), 0), bal.get((ch, c), 0) + bal.get(("128", c), 0) - aski.get((ch, c), 0))   # bakım 23 (README İ23-4): iptalin izi yalnız defterde
    ev = d.evrak_hesaplari()
    for h in ("101.01", "101.02", "121.01", "121.02", "103", "321"):
        es(f"evrak:{h}", ev.get(h, 0), bal.get((h, None), 0))
    return fark


def devir_degismezleri(arsiv, yeni, K, yedek, did, devirsiz=None, kapanis=None, acilis=None):
    """§6 devir değişmezleri (kâhinin ana denetimi) + EK-1 §4 (4)–(7), (11)–(13) + kâhin bakımı 2 (tek açılış fişi, m27, M4 sırası)."""
    out = {}
    # karar (7): yalnız devrin ürettiği fişler yeniden yazılır; yevmiyede TEK açılış fişi
    tek = []
    if acilis is not None and {i for i, k in yeni.kaynaklar.items() if k.devir == did} != set(acilis["kaynaklar"]):
        tek.append("önceki devir üretiminden kalan kaynak var")
    n13 = [f for f in yeni.fisler if f.kaynak == did and f.tur == "devir_acilis"]
    if len(n13) > 1:
        tek.append(f"N-13 fişi {len(n13)} kez")
    gruplar = {m.ek.get("fis_grubu") for m in yeni.maddeler() if m.tarih == ertesi(K) and m.sinif == 0
               and (getattr(yeni.kaynaklar.get(m.kaynak), "devir", None) == did or m.kaynak == did)}
    if gruplar != {f"devir_acilis:{did}"} and gruplar:
        tek.append(f"açılış fiş grupları {sorted(map(str, gruplar))}")
    out["tek_acilis_fisi"] = tek
    bal_a = arsiv.bakiyeler(K)
    out["arsiv_6_7_sifir"] = sorted(anahtar(*k) for k, v in bal_a.items() if sonuc_hesabi(k[0]) and v)
    out["arsiv_153_dss"] = [] if arsiv.ana_bakiye("153", K) == arsiv.deger(K) else [arsiv.ana_bakiye("153", K), arsiv.deger(K)]
    acl = acilis_bakiyeleri(yeni, K, did)
    anahtarlar = {k for k in bal_a if bilanco_hesabi(k[0])} | set(acl)
    out["kapanis_acilis"] = sorted(f"{anahtar(*k)}: {bal_a.get(k, 0)} ≠ {acl.get(k, 0)}" for k in anahtarlar if bal_a.get(k, 0) != acl.get(k, 0))
    out["g_eslesme"] = [] if acl.get((G, None), 0) == bal_a.get((G, None), 0) else [bal_a.get((G, None), 0), acl.get((G, None), 0)]
    sonuc_satiri = []
    for m in yeni.maddeler():
        k = yeni.kaynaklar.get(m.kaynak)
        devir_maddesi = (k is not None and k.devir == did) or m.kaynak == did
        if devir_maddesi and any(sonuc_hesabi(s["h"]) for s in m.satirlar):
            sonuc_satiri.append(m.id)
    out["yeni_gt_sifir"] = sonuc_satiri
    ma, my = arsiv.moduller(K), yeni.moduller(ertesi(K), devir=did)
    fark = []
    for a in sorted(set(ma) | set(my), key=str):
        if a[0] == "taksit_odenen":
            continue
        if ma.get(a, 0) != my.get(a, 0):
            fark.append(f"{a}: {ma.get(a, 0)} ≠ {my.get(a, 0)}")
    for kid in list(arsiv.gecis().kart) + list(arsiv.gecis().kart_iptal):   # K-D (README KD8): iptalle kapanan kartın tek açılışı da
        if ma.get(("taksit_odenen", kid), 0) != my.get(("taksit_odenen", kid), 0):
            fark.append(f"taksit {kid}")
    if arsiv.deger(K) != acl.get(("153", None), 0):
        fark.append(f"stok değeri {arsiv.deger(K)} ≠ {acl.get(('153', None), 0)}")
    yg = yeni.gecis()
    for eid, e in arsiv.gecis().evrak.items():
        if e["durum"] in ("portfoy", "tahsilde", "verildi", "ciro", "karsiliksiz"):
            if eid not in yg.evrak:
                fark.append(f"evrak {eid} yok")
    out["modul_esitligi"] = fark
    out["modul_defter_arsiv"] = modul_defter_farki(arsiv, K)
    if yedek is not None:
        once = sum(1 for k in yedek.kaynaklar.values() if k.devir is None)
        a = sum(1 for k in arsiv.kaynaklar.values() if k.devir is None and k.tarih <= K)
        y = sum(1 for k in yeni.kaynaklar.values() if k.devir is None and k.tarih > K)
        out["hareket_sayisi"] = [] if a + y == once else [a, y, once]
    t = ertesi(K)
    cariler = sorted(arsiv.tanim["cariler"])
    # (5) M3: yeni yıl açılışında cari başına EN ÇOK BİR CH satırı = arşiv K CH muavin bakiyesi
    satir = defaultdict(list)
    for m in yeni.maddeler():
        k = yeni.kaynaklar.get(m.kaynak)
        if (k is not None and k.devir == did) or m.kaynak == did:
            for s in m.satirlar:
                if s["c"] and s["h"] == yeni.cari_hesap(s["c"]):
                    satir[s["c"]].append(s["b"] - s["a"])
    out["m3_tek_satir"] = sorted(c for c in cariler if len(satir.get(c, [])) > 1
                                 or sum(satir.get(c, [])) != bal_a.get((arsiv.cari_hesap(c), c), 0))
    # (12) M12: ≤ K tarihli satır yok; bakiyesi 0 cariye devir satırı yok
    out["m12_k_oncesi_satir"] = [m.id for m in yeni.maddeler() if m.tarih <= K]
    # (13) M13: CH kalemleri (+ kart taksitleri) = CH K bakiyesi; şüpheli kuyruğu = 128 K bakiyesi (aynı tutar iki kez taşınmaz)
    yg, m13 = yeni.gecis(), []
    for c in cariler:
        ch = sum(x["kalan"] if x["taraf"] == "b" else -x["kalan"] for x in yg.devir_kalemleri.get(c, []))
        ch += sum(x["kalan"] for kid, kt in yg.kart.items() if kt["cari"] == c and kt.get("kaynak") == "devir" for x in kt.get("acik_taksitler", []))
        if ch != bal_a.get((arsiv.cari_hesap(c), c), 0):
            m13.append(f"{c}: CH kalemleri {ch} ≠ {bal_a.get((arsiv.cari_hesap(c), c), 0)}")
        sp = sum(x["kalan"] for x in yg.devir_supheli.get(c, []))
        if sp != bal_a.get(("128", c), 0):
            m13.append(f"{c}: şüpheli kalemleri {sp} ≠ 128 {bal_a.get(('128', c), 0)}")
    out["m13_ayri"] = m13
    # (7) M5: açılış miktarı = K miktarı (eksi dahil); eksi üründe değer 0
    dk, m5 = arsiv.degerleme(K), []
    seqs = {k.seq for k in yeni.kaynaklar.values() if k.tur == "devir_stok" and k.devir == did}
    acl = defaultdict(lambda: [Fraction(0), 0])
    for (tarih, _, seq, u, miktar, deger, tur) in yeni.gecis().stok:
        if seq in seqs:
            acl[u][0] += miktar
            acl[u][1] += deger
    for u, x in dk["urunler"].items():
        ym, yd = acl.get(u, (Fraction(0), 0))
        eksi_degerli = Fraction(x["miktar"]) < 0 and arsiv.k.KG9 == "A" and (x["deger"] or yd)
        if Fraction(x["miktar"]) != ym or x["deger"] != yd or eksi_degerli:
            m5.append(f"{u}: {x['miktar']}/{x['deger']} ≠ {ym}/{yd}")
    out["m5_miktar"] = m5
    if devirsiz is not None:
        # (4) M2: her t ≥ K+1 için gecikmiş ve açık borç (vade, kalan) listesi devirli = devirsiz
        son = ertesi(max(son_tarih(yeni), son_tarih(devirsiz)))
        m2 = []
        for c in cariler:
            tarihler = {t, son}
            for (v, _) in acik_borclar(yeni, c, t):
                if v > K:
                    tarihler |= {v, ertesi(v)}
            # K-D 2 S-T2-1 (README KD2-1): K sonrası Mahsup Et'in günü ve ertesi de (mahsup madde üretmez — son tarih onu görmez)
            mg = {g for x in devirsiz.kaynaklar.values() if x.tur == "mahsup" and x.durum == "aktif" and x.tarih > K for g in (x.tarih, ertesi(x.tarih))}
            for tt in sorted(set(sorted(tarihler)[:10]) | mg):
                if yeni.gecikmis(c, tt)["gecikmis"] != devirsiz.gecikmis(c, tt)["gecikmis"] or acik_borclar(yeni, c, tt) != acik_borclar(devirsiz, c, tt):
                    m2.append(f"{c}@{tt}: devirli {acik_borclar(yeni, c, tt)} ≠ devirsiz {acik_borclar(devirsiz, c, tt)}")
        out["m2_gecikmis_ayni"] = m2
        # (6) M4 / (8) M6: kapanış öncesi hesaplanmış satırlar = kapanış fişleri (bağımsız iki yol)
        if kapanis is not None:
            b = devirsiz.bilanco(K)
            m4 = []
            n7 = sum(s["a"] - s["b"] for f in arsiv.fisler if f.kaynak == did and f.ek.get("adim") == "N-07" for s in f.satirlar
                     if ana(s["h"]) in ("590", "591"))
            if n7 != b["donem_net_kari"]:
                m4.append(f"590/591 {n7} ≠ hesaplanmış Dönem Net Kârı {b['donem_net_kari']}")
            if arsiv.k.KG12 == "A":
                oy = [f for f in arsiv.fisler if f.kaynak == did and f.tur == "onceki_yil_sonucu" and not f.ek.get("aktarim")]
                kar = sum(s["a"] - s["b"] for f in oy for s in f.satirlar if ana(s["h"]) == "570")
                zarar = sum(s["b"] - s["a"] for f in oy for s in f.satirlar if ana(s["h"]) == "580")
                if (kar, zarar) != (b["gecmis_yillar_kar"], b["gecmis_yillar_zarar"]):
                    m4.append(f"570/580 ({kar}, {zarar}) ≠ hesaplanmış ({b['gecmis_yillar_kar']}, {b['gecmis_yillar_zarar']})")
                for ys, x in kapanis["onceki_yil"].items():          # EK-2 §4 (13): her 570.Y = R_Y, 580.Y = −R_Y
                    v570 = sum(s["a"] - s["b"] for f in oy for s in f.satirlar if s["h"] == f"570.{ys}")
                    v580 = sum(s["b"] - s["a"] for f in oy for s in f.satirlar if s["h"] == f"580.{ys}")
                    if (v570, v580) != ((x["R"], 0) if x["R"] > 0 else (0, -x["R"])):
                        m4.append(f"{ys}: 570.Y {v570} / 580.Y {v580} ≠ R {x['R']}")
                # EK-2 §4 (5) / E13: K günü sıra Önceki Yıl Sonucu → N-01 → kapanış; önceki yıl fişlerinden sonra 153 = DSS_(K−1) + K yılı hareketleri
                sira = {"onceki_yil_sonucu": 0, "stok_degerleme": 1, "kapanis": 2}
                kgun = [sira[m.tur] for m in arsiv.maddeler() if m.tarih == K and m.kaynak == did]
                if kgun != sorted(kgun):
                    m4.append(f"K günü sıra {kgun}")
                if arsiv.donmus is None:
                    yk = yil(K)
                    ara = sum(s["b"] - s["a"] for m in arsiv.maddeler() if m.tarih <= K and not (m.kaynak == did and m.tur in ("stok_degerleme", "kapanis"))
                              for s in m.satirlar if ana(s["h"]) == "153")
                    bek = arsiv.deger(f"{yk - 1}-12-31") + sum(s["b"] - s["a"] for m in arsiv.maddeler() if yil(m.tarih) == yk and m.tarih <= K
                                                               and m.kaynak != did for s in m.satirlar if ana(s["h"]) == "153")
                    if ara != bek:
                        m4.append(f"önceki yıl fişlerinden sonra 153 {ara} ≠ DSS_(K−1) + K yılı {bek}")
                if arsiv.k.KG11 == "A":
                    tah = devirsiz.gelir_tablosu(f"{yil(K)}-01-01", K)["kalemler"]["D"]
                    if tah != kapanis["N01"].get(str(yil(K)), 0):
                        m4.append(f"tahmini SMM {tah} ≠ N-01 {kapanis['N01'].get(str(yil(K)), 0)}")
            # K-D S-1 = A (README KD2) + EK-1 §4 (6) "590 / 591 = yalnız K yılı": aktarım = devir öncesi önceki yıl 590 / 591'i; kapanıştan sonra 590 − 591 = N-07
            ak = defaultdict(int)
            for f in arsiv.fisler:
                if f.kaynak == did and f.ek.get("aktarim"):
                    ak[str(f.ek["yil"])] += sum(s["a"] - s["b"] for s in f.satirlar if ana(s["h"]) == "570") - sum(s["b"] - s["a"] for s in f.satirlar if ana(s["h"]) == "580")
            if {y: v for y, v in ak.items() if v} != b.get("onceki_yil_dagitilmamis", {}):
                m4.append(f"aktarım {dict(ak)} ≠ devir öncesi önceki yıl 590 / 591 {b.get('onceki_yil_dagitilmamis', {})}")
            bk = arsiv.bakiyeler(K)
            # bakım 16 — S-DKDV-1 = B (KULLANICI; README İ16-8): K yılında Açılış Eşleştirme ile 590 / 591'e yazılan tutar YILIN kârının parçası — kapanıştan sonra
            # 590 / 591 = N-07 + o eşleştirme satırları (ters kayıtları düşülerek)
            esl = eslestirme_590(arsiv, lambda y: y == yil(K))
            if -(bk.get(("590", None), 0) + bk.get(("591", None), 0)) != n7 + esl:
                m4.append(f"kapanıştan sonra 590 / 591 {-(bk.get(('590', None), 0) + bk.get(('591', None), 0))} ≠ yalnız K yılı (N-07) {n7} + K yılı eşleştirmesi {esl}")
            out["m4_m6_kapanis"] = m4
        # K-D BM§2 (3) (README KD7): otomatik hatırlatma ve "Ödeme Sözü Var" listesi devirli = devirsiz (K+1, her sözün söz günü ve ertesi, son gün)
        if yeni.sozler or devirsiz.sozler:
            sz = []
            for tt in sorted({t, son} | {g for x in devirsiz.sozler if x["soz_tarihi"] > K for g in (x["soz_tarihi"], ertesi(x["soz_tarihi"]))})[:12]:
                h1, h2 = yeni.hatirlatma(tt), devirsiz.hatirlatma(tt)
                for a in ("otomatik", "odeme_sozu_var"):
                    if h1.get(a, {}) != h2.get(a, {}):
                        sz.append(f"{tt} {a}: devirli {h1.get(a, {})} ≠ devirsiz {h2.get(a, {})}")
            out["soz_hatirlatma_ayni"] = sz
    # EK-2 27 / §4 (4): devir net satırının tarih / vade / sıra seçimi açık borç kalemlerini ve gecikmişi değiştirmez
    m27 = []
    netli = sorted(k.v["cari"] for k in yeni.kaynaklar.values() if k.tur == "devir_cari" and k.devir == did
                   and any(x["tur"] == "devir_net" for x in k.v.get("kalemler", [])))
    if netli:
        y2 = yeni.kopya()
        for k in y2.kaynaklar.values():
            if k.tur == "devir_cari" and k.devir == did:
                for x in k.v.get("kalemler", []):
                    if x["tur"] == "devir_net":
                        x.update(tarih=t, vade=t, sira=[0, 0, 0])
        y2.degisti()
        son = ertesi(son_tarih(yeni))
        for c in netli:
            for tt in sorted({t, ertesi(t), son} | {v for (v, _) in acik_borclar(yeni, c, son) if v > K})[:12]:
                if yeni.gecikmis(c, tt)["gecikmis"] != y2.gecikmis(c, tt)["gecikmis"] or acik_borclar(yeni, c, tt) != acik_borclar(y2, c, tt):
                    m27.append(f"{c}@{tt}: net satır seçimi sonucu değiştiriyor")
    out["m27_net_satir"] = m27
    return out


def tumu_tuttu(deg):
    """Değişmez sözlüğünde (iç içe) bir hata var mı."""
    if isinstance(deg, dict):
        return all(tumu_tuttu(v) for v in deg.values())
    if isinstance(deg, list):
        return len(deg) == 0
    return True


# ------------------------------------------------------------------------------------------------ dışa açık
def kos(senaryo, kurallar=None):
    return Model(senaryo, kurallar).kos()


def dal_etiketleri(senaryo):
    return ["A"] + [x for x in senaryo.get("dallar", []) if x != "A"]


def json_yaz(nesne, yol):
    with open(yol, "w", encoding="utf-8") as f:
        json.dump(nesne, f, ensure_ascii=False, indent=1, sort_keys=True)
        f.write("\n")


def mahsuplu_azalislar(d, t, suzgec):
    """Bakım 20 (README İ20-3): t itibarıyla KENDİ ETKİN KDV mahsup fişi olan ve dönem etiketli 191 net bakiyesi EKSİ olan aylar (mahsuptan sonra İndirilecek KDV azalışı,
    henüz düşülmemiş) → {"YYYY-MM": artık (eksi kuruş)}."""
    mah = {f.ek.get("ay") for f in d.fisler if f.tur == "kdv_mahsup" and f.ters is None}
    return {dn: x for (h, dn), x in kdv_etiketleri(d, t).items() if h == "191" and dn and x < 0 and dn in mah and suzgec(dn)}
