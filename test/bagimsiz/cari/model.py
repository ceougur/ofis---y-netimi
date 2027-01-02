#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Bağımsız CARİ / EVRAK kâhini (2.4.4 madde 31a, B1–B2) — temiz oda.

Programın kodunu GÖRMEDEN, yalnız KARARLAR.md'deki kurallarla (kaynakları: CLAUDE.md "Açık iş" kullanıcı kararları, docs/BANKA-MODULU-PLAN.md,
KURALLAR-244.md'deki ajan kural metinleri) bir senaryonun (dil "destekofis-cari/1") beklenen sonuçlarını hesaplar.

  python3 -I test/bagimsiz/cari/model.py <senaryo.json> [--mutasyon N] [--legacy | --kural 2.4.5|2.4.6|2.4.9|2.5.0] > beklenen.json
  (--legacy: 2.4.4 kural seti — anahtarlar açık sunucuda "2.4.5 kararıyla geçersiz" /1 /2 senaryoları; --kural: varsayılan 2.5.0 (2.4.9 + Ç5 — KARARLAR.md §13),
  2.4.9 (2.4.6 + C1 hareketli cari silinemez), 2.4.6 (KS8–KS10) ve 2.4.5 karşılaştırma;
  --gecersiz-mi: senaryo 2.4.5 kararıyla geçersiz sınıfta mı)

Çıktı: {"ad", "denetimler": {anahtar: {"b": beklenen, "e": etiket, "k": kural}}, "belirsiz": [..]}. Anahtarlar koşucunun (kos.mjs) programdan
okuduğu anahtarlarla aynıdır (KARARLAR.md §4). Yalnız tamsayı kuruş; ağ, saat ve programın hiçbir dosyası kullanılmaz; aynı girdiye bayt bayt
aynı çıktı.
"""
import json
import sys
from collections import defaultdict

DIL = "destekofis-cari/3"
# /2 (2.4.4 31a tur 2, 23.10.2026; kodu görmeyen el): B3 Tablodaki Kişiler BORÇ (U2/E2/E3 — sütun önceliği, söz borç dışı, gün/adet tutar değil, Kalan boş →
# Toplam Borç, aynı dosya no bir kez), B4 Nakit Akışı Kasa giriş/çıkış = Kasa raporu (MM6), B5 Nihai Tüketici carisi (U1). /1 senaryoları değişmeden koşar.
# /3 (2.4.5 madde 0b, 24.10.2026; kodu görmeyen el — KARARLAR.md §3 "C — 2.4.5"): kayıt tahsilatı kapısı (madde 1, K1), Tablodan Aktar kapısı (madde 2), tablo uyarı
# kapısı (madde 4), cari borç vadesi + Beklenen Ödeme Tarihi + S1 FIFO Kalan + takvim/zil kalemi (madde 6, K6.1–K6.4). Kural seti "2.4.5" (varsayılan) ya da
# "2.4.4" (--legacy: anahtarlar açık sunucuda eski kurallar; yalnız "2.4.5 kararıyla geçersiz" /1 /2 senaryoları bu kipte koşar).
# 2.4.6 (madde 0 "kâhin önce", 25.10.2026; kodu görmeyen el — KARARLAR.md §9 "2.4.6 kuralları"): kural seti "2.4.6" (YENİ VARSAYILAN; dil /3 aynı) = 2.4.5 +
# KS8 iade geri ödemesi (madde 9, DB1), KS9 faturasız Alış İadesi gerçek yol + simetrik geri tahsilat (madde 10), KS10 Nakit Akış Projeksiyonu'nda cari vadeli
# kalemler (madde 11). "--kural 2.4.5" 2.4.5 beklentilerini bayt bayt verir (karşılaştırma ve "2.4.6 kararıyla değişen beklenti" sınıfı için).
# 2.4.9 (03.11.2026; kodu görmeyen AYRI el — KARARLAR.md §12 "2.4.9 kuralları"): kural seti "2.4.9" (YENİ VARSAYILAN; dil /3 aynı + ekler) = 2.4.6 + C1 HAREKETLİ CARİ SİLİNEMEZ
# (KULLANICI KARAR A + İLKE 03.11, S1 A / S2 A / S3 A; BAŞ MİMAR tanımı H1–H14, Y2, değişmez "silinmiş caride para hareketi olmaz"). "--kural 2.4.6" 2.4.6 beklentilerini bayt bayt verir.
DILLER = ("destekofis-cari/1", "destekofis-cari/2", DIL)
# 2.5.0 (06.11.2026; kodu görmeyen AYRI el — KARARLAR.md §13 "2.5.0 Ç5 bakımı"): kural seti "2.5.0" (YENİ VARSAYILAN) = 2.4.9 + açılış karşı hesabı 519 (C13.1), KG-5 Tablodan Aktar
# kartı (C13.2), S49 carisiz evrak (C13.3), TEK YÜKÜMLÜLÜK KUYRUĞU (S50 + S2 vade sırası + (1) ANINDA + (2) bağlar önce + M1e — C13.4; `_taraf_250`), B1 gecikmiş tutarı (S52 — C13.5),
# S52 ↔ takvim ÇATAL (C13.6). "--kural 2.4.9" 2.4.9 beklentilerini bayt bayt verir.
# 2.5.0 Ç5 bakımı 2 (06.11.2026; kodu görmeyen AYRI el — KARARLAR.md §14): KULLANICI S68 = A borç tarafında da vade sırası (C14.1; SK-4 ÇATAL kalktı, ikinci dal hesaplanmaz),
# S67 = A ileri tarihli sözde takvim kalemi "Gecikmiş", gün sayısı vadeden (C14.2; SK-5 sınırı — söz günü / söz geçmiş — ÇATAL; bakım 3'te kalktı), S66 = A carisiz evrakın karşılıksızı (C14.3).
# 2.5.0 Ç5 bakımı 3 (06.11.2026; kodu görmeyen AYRI el — KARARLAR.md §15): KULLANICI S69 = A söz günü ve söz geçmiş de "Gecikmiş", gün sayısı vadeden (C15.1; SK-5 ÇATAL kalktı;
# söz vadeden önce / vade günü K6.3 kesin — C15.2).
# 2.5.0 Ç5 bakımı 4 (10.11.2026; kodu görmeyen AYRI el — KARARLAR.md §16): KULLANICI S91 = A vadesiz kayıt kayıt gününde vadeli kalem (C16.1), S92 = A net görünüm — karşı yönlü kalemler kendi
# belge tarihinde netleşir; Kalan / takvim / Vade Takip / projeksiyon net, faturanın belge durumu ayrı (C16.2; `net250` — iki yönlü tek kuyruk, yalın caride, okuma birliğiyle), S93 = A
# netleşmemiş borç yönlü ödeme satırı (verilen avans) açık kalem (C16.3), B1 gecikmiş = net kuyrukta vadesi geçen açık borç kalemleri (C16.4 — C13.5'in min(net borç, brüt) formülünün yerine).
# 2.5.0 Ç5 bakımı 5 (10.11.2026; kodu görmeyen AYRI el — KARARLAR.md §17): KULLANICI S95 / S96 / S97 / S98 = A — `net250` bakım 4'ün 18 okumasının YERİNE kararların birlikte okunuşu
# (Y5-1: gün içinde önce kalemler; bağsız ödeme önce kendi tarafını kapatır, önceki günlerin netleşmesi geri alınır, ödemenin günündeki kesin; verilen avans kalemdir — Y5-2) + kalan
# okumalar (SK-9 … SK-12: K1 / K2 biçimi, avans kapanışı, alınan avansın sırası, açık alış iadesi alacağı); S96 avans kalemi (`takvim | vadeTakip | projeksiyon:hareket:<ödeme>`).
# 2.5.0 Ç5 bakımı 7 (10.11.2026; kodu görmeyen AYRI el — KARARLAR.md §19): yeni adım `stok_satis_taksit` (satışla birlikte açılan kart — S101 / Y6-4 yalnız bu kartta; kart kendi satışını
# tüketir), elle Mevcut Borç kartı (`kart_ac {mevcut}`) taksitlendirilebilecek borçtan büyükse / borç yoksa RET (G2 (b); iki okuma ayrışırsa SUS — SK-18). Para / görünüm kuralları DEĞİŞMEDİ.
# 2.5.0 Ç5 bakımı 8 (11.11.2026; kodu görmeyen AYRI el — KARARLAR.md §20): S110 A — kart açılırken açık borç kart tutarından FAZLAYSA kart KENDİ borcunu taşır (satış kartında kendi satışı;
# elle kartta açık tutarı kart tutarına eşit tek elle kayıt, yoksa SUS — SK-19); satış kartının "öbür açık borç" susması (Y7-2 (5)) kalktı; S110 alanında görünüm kuyruk kalanıyla.
# 2.5.0 Ç5 bakımı 9 (11.11.2026; kodu görmeyen AYRI el — KARARLAR.md §21): S120 A — elle kart (O > T) tek bir elle borca denk gelmiyorsa yalnız ELLE borçları eskiden yeniye içine alır
# (faturalar ayrı); SK-19 susması kalktı; yeni susmalar SK-20 (elle toplamı < T), SK-21 (çok kalemli kartın ödemesi), SK-22 (birden çok eşit elle borç), SK-23 (vade ↔ belge sırası).
# 2.5.0 Ç5 bakımı 10 (11.11.2026; kodu görmeyen AYRI el — KARARLAR.md §22): S122 A — Taksitler kartının içine aldığı kalemler hepsi elle ve birden çoksa kartın ödenen kısmı elle borçlara
# içine alma sırasıyla, eskiden yeniye, birikimli düşer (SK-21 kalktı; O = T elle kartı da — Y10-3); vade ↔ belge sırası ödemeyi ayırıyorsa SUS (S125 = C); SK-20 / SK-22 / SK-23 BİLİNEN SINIR.
# 2.5.0 Ç5 bakımı 11 (11.11.2026; kodu görmeyen AYRI el — KARARLAR.md §23): S126 A — bakiye kadar açılan (O = T) Taksitler kartı içine fatura da aldıysa kartın ödenen kısmı fatura DAHİL
# kalemlere içine alma sırasıyla, eskiden yeniye düşer (SK-24 kalktı; yalnız faturalı kart da — Y11-7); vade ↔ belge ayrışması SUS (S125 = C); öbür kalem türleri SUS (SK-25).
# 2.5.0 Ç5 bakımı 12 (12.11.2026; kodu görmeyen AYRI el — KARARLAR.md §24): S128 A — O = T Taksitler kartının içinde stok veresiye satışı / karşılıksız kalemi de varsa kartın ödenen kısmı
# kalemlere TÜRÜNE BAKILMADAN içine alma sırasıyla, eskiden yeniye düşer (SK-25 kalktı; yalnız öbür türlü kart da — Y12-7); başka kartın / taksitli faturanın taksiti SUS (SK-18 + SK-26);
# vade ↔ belge ayrışması SUS (S125 = C).
# 2.5.0 Ç5 bakımı 14 (12.11.2026; kodu görmeyen AYRI el — KARARLAR.md §25; TOPLU bakım): S130 A — Şüpheli Alacağa alınmış, Değersiz yazılmamış, tahsil edilmemiş tutar (şüpheli kalan R)
# 'Tahsil Edilecek' kalemlerinden (takvim / Vade Takip / projeksiyon) tek yükümlülük kuyruğunun sırasıyla en eskiden düşer; bakiye / Kalan / fatura açığı değişmez; görünüm toplamı = bakiye − R
# (`s130`); iki zaman okuması ayrışırsa, taksit kartı / avans / bağlı ödemede SUS (SK-27 / SK-28). S129 A onay (değişiklik yok). S131 / S133 / S134 / S135 = C BİLİNEN SINIR: S133 (Y9-2 ile en son
# stok satışı karta eşit) ve S134 (kilitli günlerdeki netleşmenin geri alınması okumaya bağlı) SUS'a çevrildi; S131 / S135 yalnız neden metni.
# 2.5.0 Ç5 bakımı 15 (13.11.2026; kodu görmeyen AYRI el — KARARLAR.md §26; TOPLU bakım): S136 A — şüpheliye alınan tutar taksit kalemlerinden ve verilen avans kaleminden de kuyruk sırasıyla düşer;
# S139 A — şüpheli kayıtlı caride gecikmiş görünen kalemlerden (`_gecikmis_s139`); S140 A — satışla açılan kart iadeyle küçülünce kendi satışını taşır (iade önce kartın taksitlerine; tek okuma alanı
# dışında SK-31); S145 A — şüpheli tarihinden önceye tahsilat o tarihte borcu aşırıyorsa RET (`_s145_adim`; tahsilat dışı / sınır SK-33 / SK-34 iki dünya); S151 B — satış kartının 'Tahsil Edilen'i
# iadeyi saymaz (satış kartı olmayan kartta SK-32). S137 / S138 metin (BİLİNEN SINIR); S141 / S143 (a) / S144 (c) / S149 = C DEĞER'den SUS'a; S142 / S147 / S150 alan yok; S148 onay.
# 2.5.0 Ç5 bakımı 16 (13.11.2026; kodu görmeyen AYRI el — KARARLAR.md §27; küçük düzeltme bakımı): S155 A — Şüpheli Alacak kuralının ölçüsü TOPLAM borç: türü fark etmez, adımdan sonra açık
# şüpheli > 0 ve bakiye < açık şüpheli ise RET (`_s145_adim` — tarih ölçüsü, SK-33 / SK-34 kalktı; SK-35 ve Y16-4 iki dünya); S158 A — 'iade tahsilat değildir' her kartta (stok iadesi, iade
# faturası artanı, Değersiz 'Tahsil Edilen' / taksit 'Ödenen'e sayılmaz; SK-32 kalktı); S156 / S157 = C metin (BİLİNEN SINIR); S154 = B alan yok (S144 (c) SUS aynen, metin).
# 2.5.0 Ç5 bakımı 17 (13.11.2026; kodu görmeyen AYRI el — KARARLAR.md §28; küçük bakım): S159 A — adımdan sonra açık şüpheli kalmadıysa S155 bağlamaz (SK-35 kalktı); `kart_tahsilat`'a
# `fazlasiniAvansYaz` seçeneği — tutar kartın KENDİ kalanını (S118 B) aşarsa seçenekle kabul, seçeneksiz RET; sınır bölgesinde seçeneksiz SUS (SK-36); S154 B — 'Fazlasını Avans Yaz' ile kapanan
# kartın 'Tahsil Edilen'i karttan alınan paranın tamamı; S162 = B / S163 = C BİLİNEN SINIR susmaları (satış kartında SK-37); S150 alan yok (baş mimar yorumu).
# 2.5.0 Ç5 bakımı 18 (13.11.2026; kodu görmeyen AYRI el — KARARLAR.md §29; çok küçük bakım): S165 A + S118 B OKUMASI — kart tahsilatının sınırı TEK sayı K (kart tutarı − karta doğrudan bağlı
# tahsilatlar); avansla ödenmiş kısım ve para dışı pay (iade / Değersiz) K'yı küçültmez — K' okuması ve SK-36 susması kalktı (tutar ≤ K kabul, seçenek etkisiz); S154 B para dışı paylı kartta da
# (avansla ödenmiş kartta S144 = C SUS aynen); S166 = B — S162'nin satış kartı kolu BİLİNEN SINIR (SK-37 metni kalktı).
# 2.5.0 Ç5 bakımı 21 (19.11.2026; kodu görmeyen AYRI el — KARARLAR.md §32): C1 KG-3 = A — kayıt tahsilatının karşılığı 336.90 (mizan ana hesap düzeyi: B 100 / A 336; 2.4.9 ve öncesi A 602 aynen);
# C2 kural geçiş günü — dil kilitli eski sürüm + güncellemeyi kuramaz: her senaryo kilitsiz güncelleme (geçiş yok; sonradan konan kilit / yeniden açılış geçiş koymaz); C3 Kartı Kapat dilde yok;
# C4 S15 ve C5 S25 (a) / (b) bakım 20'nin kurallarıyla zaten modelleniyor (yeni kural yok — yalnız elle senaryo d49 ve mutantlar 320–322).
KURALLAR =("2.4.4", "2.4.5", "2.4.6", "2.4.9", "2.5.0")
VARSAYILAN_KURAL = "2.5.0"
BIRINCIL = {"KULLANICI", "PLAN", "GIB", "EDM", "BAŞ MİMAR"}
# 2.4.5 kararıyla geçersiz (/1 /2): tablo para yoluna bağlı işlem içeren senaryo (kayıt tahsilatı POST, Tablodan Aktar) varsayılan kipte koşulmaz (KARARLAR.md C0).
GECERSIZ_ISLEM = ("kayit_tahsilat", "aktar")
UFUK_GUN = 7  # K6.3: takvim/zil ufku faturayla aynı — geçmişin tamamı + bugünden 7 gün
TABLO_TARIH_HATIRLATMA = ("Duruşma Tarihi", "Sözleşme Bitiş", "İcra Son Tarihi")  # madde 4: tutarsız tablo tarihleri KALIR (kullanıcı: duruşma, sözleşme bitiş, icra son tarihi)
K1_ILETI = "Kayıt tahsilatı kapatıldı; tahsilat Cari'den girilir."


def gecersiz_245(senaryo):
    """/1 /2 senaryosu 2.4.5 kararıyla geçersiz mi (tablo para yolu: kayıt tahsilatı POST ya da Tablodan Aktar)."""
    return senaryo.get("dil") != DIL and any(a.get("islem") in GECERSIZ_ISLEM for a in senaryo.get("adimlar", []))

MUTASYONLAR = {
    1: "5a: sığmayan tahsilat bölünür (kartı doldurana kadar parçası taşınır)",
    2: "5a: sığmayan tahsilat atlanır, sonraki küçükler taşınmaya devam eder",
    3: "5b: carinin borcuna taşınan tahsilatlar geri eklenmez (D = bakiye)",
    4: "5b: borç kalandan azsa kişi aktarılmaz yerine yeni borç yazılır",
    5: "5c: aynı dosya no her sekmede ayrı sayılır (çift sayım)",
    6: "UX18: bağlı evrakın fazlası en eski açık faturaya gitmez (avans kalır)",
    7: "UX18: karşılıksız evrak faturayı yeniden açmaz",
    8: "UX18: fatura iptalinde evrakın bağı düşmez (evrak hiçbir faturayı kapatmaz)",
    9: "Otomatik kapama en YENİ faturadan başlar",
    10: "Geri al: taşınan tahsilatlar cariye dönmez",
    11: "5a: taşıma Kasa'yı azaltır",
    12: "Kart: tahsilat en yeni taksitten başlayarak sayılır",
    13: "Mizan: alınan senet 101'e yazılır (121 yerine)",
    # /2
    14: "K3: Kalan önceliği yok (toplam önce)",
    15: "K3: Ödeme Sözü tutarı borç sayılır",
    16: "K3: gün/adet sütunu tutar sayılır",
    17: "K3: Kalan hücresi boşsa borç 0 (toplama düşmez)",
    18: "K2 (04:09): farklı sekmede aynı dosya no tek kayıt — yalnız ilk borçlu sekme sayılır (03:12 kuralı)",
    19: "MM6: Nakit Akışı Kasa girişi yalnız cari tahsilatı sayar (evrak tahsili ve kayıt tahsilatı dışarıda)",
    20: "U1: Nihai Tüketici 11111111111'li en eski cariyi (adı belli olsa da) seçer",
    21: "U1: işaretli cari adı/kimliği değişse de kullanılır",
    22: "MM6: elle Kasa çıkışı Nakit Akışı'nda sayılmaz",
    23: "K1: aynı sekmede tekrar eden dosya no yalnız ilk satırla sayılır",
    24: "K3: Kalan'sız Tutar + Tahsil Edilen tablosunda ödenen düşülmez",
    25: "K3: toplam − ödenen negatifse 0'a çekilmez",
    26: "K2: 'birden çok sekmede; ayrı sayıldı' notu yok (rapor ve Tahsilat Takvimi)",
    27: "K5: Kasa'yı görme yetkisi olmayan kullanıcı Kasa giriş/çıkışını görür",
    # /2 C3 (23.10.2026 [KULLANICI] kişi gruplaması)
    28: "C3: aynı kimlik farklı adları birleştirir (kişi kimliğe göre)",
    29: "C3: aynı ad farklı kimlik tek kişi (yalnız ada göre)",
    30: "C3: kimliksiz satır aynı adın tek kimliğine katılmaz",
    31: "C3: aynı adı paylaşan kişilerin etiketinde kimlik yok",
    32: "C3 kimliksiz satır: çok kimlikli adın kimliksiz kaydı ilk kimliğe katılır (ayrı kalmaz)",
    33: "C3 kimlik sütunu: sağlama hanesi tutmayan değer de kimlik sayılır",
    34: "Kimlik sütunu: 'Vergi No' / 'Vergi Numarası' / 'Vergi Kimlik' tutar sayılır",
    # /2 VERGİ SÜTUNU BORÇ DEĞİLDİR ([KULLANICI] 23.10.2026 karar A, 5 dk yetkisiyle)
    35: "Vergi sütunu (KDV, Vergi, Vergi Tutarı, Stopaj, Tevkifat, ÖTV) tutar sayılır ve Genel Toplam ayrı sınıf değil (eski K3: borç belirlenemez)",
    36: "Tutar + Genel Toplam tablosunda borç Tutar (KDV hariç)",
    37: "Borç sütunu belirlenemeyen kişiler raporda notsuz kaybolur",
    # /2 KAYIT ANAHTARI SÜREKLİLİĞİ (baş mimar kararı 23.10.2026)
    38: "Yerine koy (aynı dosyayı yeniden yükle) kayda bağlı tahsilatı kayıttan koparır",
    39: "Sağlaması tutmayan Vergi No / TC değeri kayıt kimliğine girer (değer değişince tahsilat kopar)",
    # /2 TABLO BAĞ SÜREKLİLİĞİ (baş mimar kararı 23.10.2026)
    40: "Yerine koy güvenli eşleşmede de bağı koparır (satır içeriği anahtar)",
    41: "Güvenli eşleşme yokken uyarı ve onay yok (sessiz)",
    42: "N3 öncesi: aynı konum + aynı kişi eşleşmesi kişi değeri iki tabloda AYNI SAYIDA satırdayken de geçerli (bağ yanlış kişiye gidebilir)",
    43: "Devamı olarak ekle aynı kişi + aynı tutar satırını söylemez, onay istemez",
    # /2 NETLEŞTİRME (karar sahibi, 23.10.2026): içeriği tamamen aynı satır mevcut kaydın kendisidir
    44: "İçeriği aynı satır yer değişince (aynı adlı iki satırın yer değiştirmesi) eşleşmez — onay ister",
    45: "Devamı olarak ekle içeriği tamamen aynı satırı ikinci kez ekler ve onay ister",
    46: "Devamı olarak ekle güvenli eşleşen (aynı kişi, başka hücresi farklı) satırı güncellemez, ikinci kez ekler ve onay ister",
    47: "N4 öncesi: tablodaki TEK tutar kolonu vergi kolonuysa da borç sayılmaz",
    48: "N6 öncesi: tabloda artık olmayan kayda tahsilat yazımı kabul edilir",
    49: "N1 öncesi: Dosya No'lu tabloda dosya numarası değişen kaydın bağı kişi eşleşmesiyle yeni dosyaya taşınır",
    50: "N1: geri gelen dosya numarasının bağları yeniden görünmez",
    51: "Y1 öncesi: başlığında 'borç' geçen kişi özniteliği kolonu (Borçlu Telefon, Borçlu TC) tutar sayılır",
    52: "Y1: iki tutar kolonlu (Kalan/toplam yok) tabloda ilk tutar kolonu borç sayılır (not yerine)",
    53: "Y3 öncesi: Kalan hücresi boş, Toplam yok — tek tutar kolonu (Aidat) ana tutar sayılmaz (borç belirlenemez)",
    54: "Y3: Kalan hücresi boş, iki aday (Aidat + Gecikme Faizi) — ikisinin toplamı borç sayılır (not yerine)",
    55: "Y1: 'önce cari açın' Açılış Bakiyesi satırın ilk tutar hücresinden dolar (raporların borcundan değil)",
    56: "Y2 öncesi: aynı adlı iki satır telefonla ayırt edilse de güvenli eşleşme sayılmaz (kişi değeri yalnız ad + kimlik)",
    57: "TAKVİM KALEMİ öncesi: vade kaleminin tutarı satır borcudur (Kalan) — dönem / taksit tutarı kolonu yok sayılır",
    58: "TAKVİM KALEMİ: kalem tutarı dönem tutarıdır, Kalan Borç daha küçükse de (min alınmaz)",
    59: "TAKVİM KALEMİ: Tablodaki Kişiler de vade kaleminin tutarını (dönem tutarı) gösterir (satır borcu yerine)",
    60: "Z2 öncesi: Kalan Borç 0 ya da eksi satırın vade kalemi görünür (tutarı min(dönem tutarı, Kalan))",
    61: "Z3 öncesi: ödeme sözü kalemi söz tutarı değil, min(dönem tutarı, Kalan)",
    62: "SÖZ TUTARI öncesi: 'söz' ile başlayan her başlık söz sütunudur ('Sözleşme Tutarı', 'Sözleşme No' da söz)",
    63: "SÖZLEŞME TARİHİ öncesi: 'Sözleşme Tarihi' vade tarihi sayılır (vade kalemi açar)",
    64: "SÖZ TUTARI: yalnız 'Söz Tutarı' söz sütunu — 'Ödeme Sözü Tutarı', 'Taahhüt Tutarı' söz sayılmaz",
    65: "ÖDEME SÖZÜ başlıkları: taahhüt ailesi tam sözcük ('Taahhütname', 'Taahhütlü' söz değil)",
    66: "ÖDEME SÖZÜ başlıkları: söz tutarı sütunu yalnız 'tutar' sözcüğüyle ('Söz Miktarı', 'Taahhüt Miktarı' söz tutarı değil)",
    67: "5b + ÖDEME SÖZÜ: söz ailesi + dönem sözcüğü ('Taahhütlü Ücret') para kolonu sayılmaz (ücret borç / dönem tutarı olmaz)",
    68: "5b + ÖDEME SÖZÜ: 'Taahhütlü Ücret' söz tutarı sayılır (ücret borç değil, kalemi ödeme sözü)",
    69: "A1 + Z6: yalın sayı değerli 'Ödeme Sözü' / 'Söz' / 'Taahhüt' sütunu söz tutarıdır (söz kalemi bu sütundan tutar alır)",
    70: "A1 + Z6: yalın sayı değerli 'Ödeme Sözü' / 'Söz' / 'Taahhüt' sütunu tutar sayılır (borç olur)",
    71: "Y1/N4/K3 muafiyeti öncesi: borç/alacak/kalan/bakiye/toplam sözcüklü söz-ailesi başlığı ('Taahhüt Alacağı', 'Taahhüt Bakiyesi') yalın söz sayılır",
    72: "K3 gün/adet/ay: '(Ay)' söz-ailesi miktar sütunu ('Taahhüt Miktarı (Ay)') söz tutarı sayılır",
    # /3 (2.4.5; KARARLAR.md C)
    73: "S1: elle Borç/Alacak ve Açılış kuyruğa girmez (bağsız ödeme yalnız faturaları kapatır; elle kaydın Kalan'ı tutarı)",
    74: "S1: Açılış Bakiyesi kuyruğa girmez",
    75: "S1: kuyruk Vade Tarihi'ne göre dizilir (kayıt tarihi yerine)",
    76: "S1: aynı tarihte yazım sırası ters",
    77: "S1: bağlı ödeme (Kapatılacak Fatura) de en eskiden dağıtılır",
    78: "S1: silinen tahsilat Kalan'ı geri açmaz (kuyrukta kalır)",
    80: "K6.3: kalem tutarı kaydın tutarı (Kalan değil)",
    81: "K6.3: kalem tarihi Vade Tarihi (Beklenen Ödeme Tarihi'ne kaymaz)",
    82: "K6.3: Beklenen Ödeme Tarihi'nde etikete ' (Ödeme Sözü)' eklenmez",
    83: "K6.3: ufuk yok (bugünden 7 günden sonraki kalem de görünür)",
    84: "K6.3: Kalan'ı 0 olan kayıt da kalem",
    85: "K6.3: yalnız Vade Tarihi kalem açar (Beklenen Ödeme Tarihi tek başına açmaz)",
    86: "K6.3: cari görüntüleme yetkisi olmayan kullanıcı cari kalemlerini görür",
    87: "K6.3: 'Ödendi Say' (settle) cari kalemini kabul eder ve kapatır",
    88: "K6.1: Vade / Beklenen Ödeme Tarihi kaydın tarihinden önce olabilir (400 yok)",
    89: "K6.1: tahsilat (in) gönderilen Vade Tarihi'ni kaydeder",
    90: "K6.4: Düzenle (yalnız tutar/tarih) vade alanlarını siler",
    91: "K1: kayıt tahsilatı kapısı yok (POST 200, Kasa'ya girer)",
    92: "K1: eski kayıt tahsilatının silinmesi de kapalı (DELETE ret)",
    93: "K1: Silinenler'den geri yüklenen kayıt tahsilatı Kasa'ya dönmez",
    94: "Madde 2: Tablodan Aktar kapısı yok (POST 200, kart açılır)",
    95: "Madde 2: eski aktarımın Geri Al'ı da kapalı",
    96: "Madde 4: tablonun tutarlı kalemleri (ödeme günü, aidat, söz) Takvim'de kalır",
    97: "Madde 4: tablonun tutarsız tarih hatırlatmaları (duruşma, sözleşme bitiş, icra son tarihi) da kalkar",
    98: "Madde 4: Vade Takip'te tablo tutarlı kalemleri kalır",
    99: "K6.3 (yalnız 2.4.5 kural seti — 2.4.6 kararıyla geçersiz, KS10 doğrusu): Nakit Akış Projeksiyonu cari vadesini katar",
    100: "K6.3: yön ters (carinin borcu 'out')",
    101: "S1 borç tarafı: elle Alacak / alacak yönlü Açılış ödemelerle kapanmaz (yalnız alış faturaları)",
    102: "K6.1: biçimsiz tarih kabul edilir",
    103: "K6.4: yedekten geri yüklemede vade alanları boş gelir",
    104: "K6.4: Silinenler'den geri yüklenen elle kayıt vade alanlarını yitirir",
    105: "K1: kayıt tahsilatı düzeltmesi (PUT /payments/:id) açık",
    109: "K6.5: Beklenen Ödeme Tarihi Vade Tarihi'nden önce → 400",
    114: "KS7: faturasız stok Satış İadesi bağsız kapatıcı değil (D1 eski hata sınıfı)",
    115: "KS7: Değersiz Alacak Yaz bağsız kapatıcı değil (D1 eski hata sınıfı)",
    116: "KS7: Şüpheli Alacağa Al da kapatıcı (bakiye değişmediği hâlde borçları kapatır)",
    118: "KS7.1: tedarikçiye nedensiz stok çıkışı ('Stok satışı') alış iadesi gibi bağsız ödeme sayılır",
    119: "§3.11b (a): tahsilat şüpheli kaydın kalanını düşürmez (değersiz sınırı alınan − değersiz)",
    120: "§3.11b / K3: kayıt tarihinden ÖNCE tarihli alacak satırı da şüpheliden düşer",
    121: "§3.11b (b): faturaya bağlı tahsilat da şüpheliden düşer",
    110: "K6.5: açılış satırı yokken açılış vadesi kabul edilir (opening-missing yok)",
    111: "K6.5: kapanmış dönemdeki kaydın vade alanları değiştirilebilir",
    112: "K6.5: Mevcut Borç kartlı caride kalem tutarı kart kapsamı düşülmeden Kalan",
    113: "K6.5: Mevcut Borç kartlı caride Kalan kart kapsamını içermez (Kalan − kapsam)",
    106: "KS5: ufkun sınır günü (bugün + 7) takvimde yok (hariç)",
    107: "KS4: Kasa sütunları Tablodaki Nakit Akışı'nda kalır (Kasa raporuyla aynı)",
    108: "KS4: Kasa yetkisi olmayan kullanıcıya Tablodaki Nakit Akışı'nda Kasa notu kalır",
    # 2.4.6 (KARARLAR.md §9; 99 yalnız "2.4.5" kural setinde anlamlı — 2.4.6'da doğru davranıştır: 122 onun tersi)
    117: "KS9 (madde 10) / KS7 simetri: faturasız Alış İadesi (preturn) bağsız ödeme değil (alış faturasını / elle Alacak'ı kapatmaz)",
    122: "KS10: Nakit Akış Projeksiyonu cari vadesini katmaz (2.4.5 BİLİNEN SINIR davranışı)",
    123: "KS10: Projeksiyon kalemi FIFO Kalan yerine kaydın tutarı",
    124: "KS10: Projeksiyon kalem tarihi Vade Tarihi (Beklenen Ödeme Tarihi'ne kaymaz)",
    125: "KS10 + K6.5 (1): Mevcut Borç kartlı caride projeksiyon kalemi kart kapsamı düşülmeden Kalan (taksitlerle çift)",
    126: "KS10 'bir kez': carinin projeksiyon toplamı iki kat (Faturasız Cari Alacağı + vadeli kalem çift sayım)",
    127: "KS10: projeksiyon penceresinden (bugün + 30) sonraki kalem de görünür",
    128: "KS10: vadesi geçmiş cari kalemi projeksiyonda (gecikenler dahil) görünmez",
    129: "KS8 (DB1): iade geri ödemesi yok — müşteriye bağsız Ödeme borç tarafında ödeme sayılır, iade yine borçları kapatır (2.4.5 davranışı)",
    130: "KS8: Ödeme ile geri ödenen FATURA iadesi asıl faturanın açığından yine düşer (geri ödeme bağı yalnız stok iadesinde)",
    131: "KS8: kısmi geri ödemede iadenin TAMAMI geri ödenmiş sayılır",
    133: "KS8.3 okuması (25.10 ~15:30 GERİ ALINDI): bağsız para ÖNCE iadenin geri ödemesi (açık not + kapatıcı kısım), sonra karşı taraftaki yükümlülükler (elle Alacak)",
    142: "§9 ilk okuması: iadenin TAMAMI (açık not + kapatıcı kısım) kendi tarihinde K-b FIFO'sunda — KS8.1 'artan' koşulu yok (daha eski tarihli iade elle Alacak'tan önce geri ödenir)",
    143: "KS8.1: ikinci aşamada (artan para) EN YENİ kapatıcı iade önce geri ödenir (karar: en eski önce)",
    137: "KS8.1 (B2): bağsız geri ödeme yalnız iadenin AÇIK notunu geri öder (ikinci aşama yok) — iadenin kapattığı borcu yeniden açmaz, artan avans",
    138: "K-e: ciro / tedarikçiden alınan evrak iade geri ödemesi sayılmaz (yalnız nakit Ödeme / Tahsilat)",
    139: "K-P1: projeksiyon penceresinin son günü (bugün + 30) hariç",
    140: "K6.5 (1) (B1): Mevcut Borç kartlı caride fatura kalemi kart kapsamı düşülmeden açık (taksitlerle çift sayım)",
    141: "KS8.2 öncesi: iadeden ÖNCE tarihli bağsız Ödeme iade geri ödemesi sayılmaz (tarih koşulu var)",
    134: "R1 / K1 İADE KAPANIŞI: iadenin kendi geri ödemesi (geri nakit) iadeyi kapatmaz — iade yine asıl faturanın açığından düşer",
    135: "KS9 simetri: tedarikçiden iade bedelinin geri tahsilatı (Tahsilat) alış iadesine bağlanmaz — alış iadesi yine alış faturasını kapatır",
    136: "KS8: Kapatılacak Fatura = iade belgesi olan (bağlı) Ödeme iadeyi kapatmaz (havuza gider)",
    # 2.4.9 C1 (KARARLAR.md §12; yalnız "2.4.9" kural setinde anlamlı)
    150: "C1.1: hareketli cari silinebilir (hareket denetimi yok)",
    151: "C1.4 S1 B: Silinenler'deki kayıt (silinmiş tahsilat / Borç Yaz / evrak / taslak fatura / taksit kartı) hareket sayılır",
    152: "C1.5 S2 B: tutarı sıfır taksit kartı hareket sayılmaz",
    153: "C1.1 İLKE: taslak ve iptal fatura hareket sayılmaz (yalnız düzenlenmiş fatura)",
    154: "C1.1 İLKE: Borç / Alacak Yaz ve Açılış Bakiyesi hareket sayılmaz",
    155: "C1.6: silinmiş cariye tahsilat yazılır (yazım anında cari denetimi yok) — Kasa'ya girer",
    156: "C1.7: Silinenler'den geri yüklenen kayıt hareket sayılmaz (geri yüklenen hareketli cari yine silinir)",
    157: "C1.10 Y2: aktarımın açtığı cari hareketli olsa da Geri Al'da kalkar",
    158: "C1.10 Y2: Silinenler'deki kayıt aktarımın açtığı cariyi tutmaz (S1 A Y2'ye de uygulanır)",
    159: "C1.2: silinen hareketsiz cari Silinenler'e gitmez (geri yüklenemez)",
    160: "C1.9: Pasife Al carinin nakit tahsilat / ödemelerini Kasa'dan düşürür",
    161: "C1.9: pasif hareketli cari silinebilir",
    162: "C1.1 H11: ciro alan cari hareketsiz sayılır",
    163: "C1.1 H4: stok hareketinin cari satırı hareket sayılmaz",
    164: "C1.12: hareket ada göre aranır (aynı adlı başka carinin hareketi bu cariyi de kilitler)",
    165: "C1.3: değişiklik geçmişi (ad değişikliği) hareket sayılır",
    166: "C1.3: kayıt (tablo) tahsilatı kayda bağlı carinin hareketi sayılır",
    167: "C1.2: hareketsiz cari de silinemez",
    168: "C1.6: carisi silinmişken Silinenler'den hareket / evrak / fatura geri yüklenir",
    169: "C1.7: cari geri yüklenince ayrı silinmiş kayıtları da geri gelir",
    170: "C1.8: taksit kartı geri yüklemesi silinmiş carisini geri getirmez (kart geri yüklenemez — çıkmaz)",
    171: "C1.11: ürünü silinen stok satırı hareket sayılmaz",
    172: "C1.1 H11: alınan çek / senet hareket sayılmaz",
    173: "C1.1: ret Kasa'yı değiştirir — silinemeyen carinin nakit tahsilat / ödemeleri Kasa'dan düşer (müşteri bulgusunun belirtisi)",
    174: "C1.6: silinmiş cariye Borç / Alacak Yaz, ödeme, fatura, evrak, kart, stok satırı yazılır (yalnız tahsilat denetlenir)",
    # 2.5.0 Ç5 (KARARLAR.md §13; yalnız "2.5.0" kural setinde anlamlı — her kararın B seçeneği)
    200: "Ç5 C13.1 (30.10 B): açılış karşı hesabı 500",
    201: "Ç5 C13.1: alacaklı açılışın karşılığı ters yönde (B CH / A 519)",
    202: "Ç5 C13.2 (KG-5 B): Tablodan Aktar yeni borç kartı gelire (B 120 / A 600)",
    203: "Ç5 C13.2: Mevcut Borç kartı da madde yazar (B 120 / A 519)",
    204: "Ç5 C13.3 (S49 B): carisiz evrak 519'a",
    205: "Ç5 C13.4 (S50 B): kart seçilmeden alınan tahsilat taksit kapatmaz (taksitler yalnız kart tahsilatıyla)",
    206: "Ç5 C13.4 (S2 B): kapama belge tarihi sırasıyla (Vade sırayı değiştirmez — 2.4.9)",
    207: "Ç5 C13.4 ((1) B): HAVUZ — bağsız ödeme sonradan doğan erken vadeli borca kayar",
    208: "Ç5 C13.4 (M1e B): Mevcut Borç kartı alttaki borcu tüketmez (kart ile borç birlikte)",
    209: "Ç5 C13.5 (S52 B): ileri tarihli Ödeme Sözü varken borç gecikmiş sayılmaz",
    210: "Ç5 C13.5 (S1 B): vadesiz kalem gecikmiş sayılmaz",
    211: "Ç5 C13.5 (M1f B): vade günü gecikmiş sayılır",
    212: "Ç5 C13.5 ((5) B): gecikmiş tutar net borçla sınırlanmaz",
    213: "Ç5 C13.4 ((2) B): bağ, hedefi önceden bağsız kapanmışsa bağsız olur ('ilk gelen kazanır')",
    # 2.5.0 Ç5 bakımı 2 (KARARLAR.md §14; KULLANICI S66 / S67 / S68 = A — her kararın B seçeneği)
    214: "Ç5 C14.1 (S68 B): borç tarafında bağsız ödeme / ciro / iade bedeli kayıt tarihi + yazım sırasıyla kapatır (2.4.5 K-b)",
    215: "Ç5 C14.2 (S67 B): vadesi geçmiş borca ileri tarihli sözde takvim kaleminin durumu ve gün sayısı söz tarihine göre (K6.3)",
    216: "Ç5 C14.3 (S66 B): carisiz evrakın karşılıksızı, cari seçilmezse gidere (B 770 / A 101)",
    217: "Ç5 C14.3 (S66): cari seçilse de cari borçlanmaz (B 649 / A 101)",
    218: "Ç5 C14.3 (S66): seçilen carinin karşılıksız borcu tek yükümlülük kuyruğunda kalem değil (avans kapatmaz, gecikmiş sayılmaz)",
    # 2.5.0 Ç5 bakımı 3 (KARARLAR.md §15; KULLANICI S69 = A — B seçeneği + sınır kaymaları; değerle yakalanmalı — oz-test.py)
    219: "Ç5 C15.1 (S69 B): söz günü kalem 'Bugün, 0', söz geçince gün sayısı sözden (K6.3)",
    220: "Ç5 C15.1 sınırı: S69 yalnız söz GEÇMİŞSE — söz günü (Beklenen = bugün) K6.3 'today' 0",
    221: "Ç5 C15.2 (a) sınırı: söz vadeden ÖNCE iken de durum Gecikmiş, gün sayısı vadeden",
    222: "Ç5 C15.1 sınırı: gün sayısı vade ERTESİNDEN (bir gün eksik)",
    223: "Ç5 C15.2 (b) / C14.2 sınırı (M1f B): vade günü vadesi geçmiş sayılır (v ≤ bugün)",
    # 2.5.0 Ç5 bakımı 4 (KARARLAR.md §16; KULLANICI S91 / S92 / S93 = A — her kararın B seçeneği + sınır kaymaları; değerle yakalanmalı — oz-test.py)
    224: "Ç5 C16.1 (S91 B): vadesiz kayıt takvim / Vade Takip / projeksiyon kalemi değil (K6.3 aynen — yalnız Vade / Beklenen Ödeme Tarihi'li kayıt)",
    225: "Ç5 C16.1 sınırı: vadesiz kalemin günü kayıt gününün ERTESİ (kayıt günü ↔ ertesi gün)",
    226: "Ç5 C16.2 (S92 B): Kalan / takvim / Vade Takip'te iki taraf ayrı (KS2 aynen), yalnız gecikmiş netleşir",
    227: "Ç5 C16.4 (S9 eski okuma — C13.5): gecikmiş = min(net borç, kendi tarafının brüt gecikmişi) — karşı kalem vadesi en önce gelen borçtan düşülmez",
    228: "Ç5 C16.2 sınırı (netleşme tarihi): karşı yönlü kalemler BELGE tarihinde değil VADELERİNDE netleşir (vadesi gelmemiş karşı kalem düşülmez)",
    229: "Ç5 C16.2 sınırı (netleşme tarihi): karşı yönlü kalemler zamandan bağımsız, ödemelerden ÖNCE netleşir",
    230: "Ç5 C16.3 (S93 B): tedarikçi türündeki caride gecikmiş tutar yok (yalnız müşteri rolündeki carilerde)",
    231: "Ç5 C16.3 sınırı: verilen avans ödeme GÜNÜ gecikmiş sayılır (v ≤ bugün)",
    232: "Ç5 C16.1: stok veresiye / karşılıksız borç kalemi görünüm toplamına girmez (yalnız elle kayıt ve fatura)",
    233: "Ç5 C16.2 ((5) B): karşı yönlü kalemli caride faturanın belge durumu (açık) da netleşir (Mahsup Et'siz)",
    # 2.5.0 Ç5 bakımı 5 (KARARLAR.md §17; KULLANICI S95 / S96 / S97 / S98 = A — her kararın B seçeneği + sınır kaymaları; değerle yakalanmalı — oz-test.py)
    234: "Ç5 C17 (S95 B): netleşme geri alınmaz — sonradan gelen bağsız ödeme netleşmiş kalanı kapatır, artanı avans",
    235: "Ç5 C17 (S96 B): verilen avans takvim / Vade Takip / projeksiyon kalemi değil (yalnız gecikmiş toplamında)",
    236: "Ç5 C17 (S97 = A, bakım 56'ya kadarki kural; S-258-133 kaldırdı): aynı günün parası o günün netleşmesine girmez — yalnız önceki günlerin netleşmesini geri alır",
    237: "Ç5 C17 (S98 B): gelen alacak yönlü satır önce yükümlülük kalemlerini, sonra verilen avansı kapatır",
    238: "Ç5 C17 sınırı (S96): avans kaleminin günü ödeme gününün ERTESİ",
    239: "Ç5 C17 sınırı (S95): yalnız iki gün ve daha önceki netleşme geri alınır (ertesi günkü ödeme dünkü netleşmeyi bozmaz)",
    240: "Ç5 C17 sınırı (S98): avansın sıradaki vadesi ödeme gününün ertesi (vadesi o gün olan borçla eşitte belge günü önce)",
    # 2.5.0 Ç5 bakımı 6 (KARARLAR.md §18; KULLANICI S99 / S101 / S102–S105 = A, SK-13 ← S99 — her kararın B seçeneği + sınır kaymaları; değerle yakalanmalı — oz-test.py)
    241: "Ç5 C18 (S99 B): bağsız para taksitli faturanın taksitlerini kapatmaz (2.4.9 kuralı — fatura durumu ve kuyruk)",
    242: "Ç5 C18 sınırı (S99): taksitli faturanın taksitleri kuyruğa faturanın gününde vadeli girer (taksit tarihi değil)",
    243: "Ç5 C18 (S101 B): kart kendi borcunu taksitleriyle taşır — avansın kapattığı borç karta geçince avans serbest kalır, kartın taksitleri bağsız parayla kapanmaz",
    244: "Ç5 C18 sınırı (S101): avansla ödenmiş sayılan kısım kartın vadesi EN SON gelen taksitinden",
    245: "Ç5 C18 (S102 B / SK-9 B): netleşme kalanlar arasında tarih sırasıyla yeniden kurulur (biçim K1)",
    246: "Ç5 C18 (S103 B / SK-10 B): verilen avansın alışla kapanışı sonraki bağsız tahsilatla geri alınır",
    247: "Ç5 C18 (S104 B / SK-11 B): bağsız Ödeme önce alacak yönlü kalemleri, sonra alınan avansı kapatır",
    248: "Ç5 C18 (S105 B / SK-12 B): gelen alış faturası açık alış iadesi alacağı ile verilen avansı vade sırasıyla kapatır",
    249: "Ç5 C18 (SK-13 B): faturanın belge durumu tek taraflı kuyruktan (verilen avans kalem sayılmaz)",
    250: "Ç5 C18 sınırı (S104): alınan avansın sıradaki vadesi tahsilat gününün ertesi (vadesi o gün olan Alacak'la eşitte belge günü önce)",
    # bakım 7 (KARARLAR.md §19 — G2: satışla açılan kart, elle Mevcut Borç kartının kabulü)
    251: "Ç5 C19 (G2 (b) kalkar): elle Mevcut Borç kartı taksitlendirilebilecek borçtan büyükken / borç yokken de kabul edilir (bakım 6 davranışı — S101 / EK-2B 32)",
    252: "Ç5 C19 (S101 B, satışla açılan kart): kart kendi satışını taksitleriyle taşır — avansın kapattığı satış karta geçince avans serbest, kartın taksitleri bağsız parayla kapanmaz",
    253: "Ç5 C19 sınırı (G2 (b)): kart = taksitlendirilebilecek borç da reddedilir",
    254: "Ç5 C19 sınırı (G2 (b)): kart taksitlendirilebilecek borcu 1 kuruş aşınca kabul edilir",
    255: "Ç5 C19 (Y7-2 (1) B): satışla açılan kart kendi satışını değil kuyruktaki açık borcu vade sırasıyla tüketir",
    # bakım 8 (KARARLAR.md §20 — S110: kart açılırken açık borç kart tutarından fazla)
    256: "Ç5 C20 (S110 B): açık borç kart tutarından fazlayken kart (elle ve satışla açılan) vadesi en önce gelen borçları içine alır (S2)",
    257: "Ç5 C20 (S110 yalnız satış kolunda): elle Mevcut Borç kartı açık borç fazlayken vade sırasıyla tüketir (bakım 7 davranışı)",
    258: "Ç5 C20 sınırı (S110): açık borç kart tutarına EŞİTken de kural uygulanır (fazla ↔ eşit)",
    259: "Ç5 C20 sınırı (S110): açık borç kart tutarını yalnız 1 kuruştan fazla aşınca kural uygulanır",
    260: "Ç5 C20 (S110 yalnız elle kolda): satışla açılan kart açık borç fazlayken vade sırasıyla tüketir",
    # bakım 9 (KARARLAR.md §21 — S120: elle kart tek bir elle borca denk gelmiyorsa yalnız elle borçlar, eskiden yeniye)
    261: "Ç5 C21 (S120 B): tutarı karta eşit bir kalem (türü ne olursa) varsa onu, yoksa bütün borçları vade sırasıyla içine alır",
    262: "Ç5 C21 (faturayı da içine alan elle kol): tek eşit elle borç yoksa kart faturalar dahil bütün borçları eskiden yeniye içine alır",
    263: "Ç5 C21 (sıra ters): elle borçları yeniden eskiye içine alır",
    264: "Ç5 C21 ('eşit TEK elle borç' istisnası ezilir): karta eşit tek elle borç varken de elle borçları eskiden yeniye içine alır",
    # bakım 10 (KARARLAR.md §22 — S122: birden çok elle borcu içine alan karta gelen ödeme elle borçların Kalan'ını içine alma sırasıyla, eskiden yeniye düşürür)
    265: "Ç5 C22 (S122 B): kartın ödenen kısmı elle borçlara en yeniden (içine alma sırasının tersi) düşer",
    266: "Ç5 C22 (orantılı): kartın ödenen kısmı elle borçlara karttaki paylarıyla orantılı dağılır",
    267: "Ç5 C22 (her ödeme baştan): her taksitin ödenen kısmı ayrı ayrı ilk elle borçtan başlayarak dağılır (yalnız ilk ödemede doğru — önceki ödemeyi bilmez)",
    268: "Ç5 C22 (kuyruğu da düşürür): elle borca düşen pay kuyruk kalanından da düşer (gecikmiş / takvim değişir)",
    269: "Ç5 C22 (kart ödeneni görünmez): elle borçlara dağıtılan ödeme kartın ödenen kısmından düşer (kart kalanı = kart tutarı)",
    # bakım 11 (KARARLAR.md §23 — S126: bakiye kadar açılan, içine fatura da giren Taksitler kartına gelen ödeme kalemleri fatura dahil içine alma sırasıyla, eskiden yeniye düşürür)
    270: "Ç5 C23 (S126 B): faturalı bakiye kadar kartta ödeme önce elle borçlara (içine alma sırasıyla), sonra faturalara düşer",
    271: "Ç5 C23 (yalnız fatura): faturalı bakiye kadar kartta ödeme yalnız faturaların açığını düşürür (elle kayıtların Kalan'ı düşmez)",
    272: "Ç5 C23 (yalnız elle): faturalı bakiye kadar kartta ödeme yalnız elle kayıtların Kalan'ını düşürür (faturanın açığı düşmez)",
    273: "Ç5 C23 (bakiye çift sayım): faturalı bakiye kadar kartta faturaya düşen pay cari bakiyesini bir kez daha düşürür",
    274: "Ç5 C23 (gecikmiş): faturalı bakiye kadar kartın içindeki faturanın açığı kuyrukta kendi vadesiyle de sayılır (gecikmiş / takvim değişir)",
    # bakım 12 (KARARLAR.md §24 — S128: bakiye kadar açılan Taksitler kartının içinde fatura / elle dışında kalem de varsa ödeme kalemleri türüne bakılmadan içine alma sırasıyla, eskiden yeniye düşürür)
    275: "Ç5 C24 (S128 B): öbür kalem türlü bakiye kadar kartta ödeme önce fatura ve elle borçlara (içine alma sırasıyla), sonra öbür kalemlere düşer",
    276: "Ç5 C24 (yalnız fatura / elle): öbür kalem türlü bakiye kadar kartta ödeme yalnız fatura ve elle kalemleri düşürür (stok / karşılıksız kalemi atlanır)",
    277: "Ç5 C24 (yalnız öbür tür): öbür kalem türlü bakiye kadar kartta ödeme yalnız stok / karşılıksız kalemlerini düşürür (fatura açığı / elle Kalan düşmez)",
    278: "Ç5 C24 (bakiye çift sayım): öbür kalem türlü bakiye kadar kartta stok / karşılıksız kalemine düşen pay cari bakiyesini bir kez daha düşürür",
    279: "Ç5 C24 (gecikmiş): öbür kalem türlü bakiye kadar kartın içindeki stok / karşılıksız kaleminin defter kalanı kuyrukta kendi vadesiyle de sayılır (gecikmiş / takvim değişir)",
    # bakım 14 (KARARLAR.md §25 — S130: Şüpheli Alacağa alınmış, Değersiz yazılmamış, tahsil edilmemiş tutar 'Tahsil Edilecek' kalemlerinden tek yükümlülük kuyruğunun sırasıyla, en eskiden düşer)
    280: "Ç5 C25 (S130 B): Şüpheli Alacağa alınan tutar takvim / Vade Takip / projeksiyon kalemlerinden düşmez (kalemler = kuyruk kalanı)",
    281: "Ç5 C25 (en yeniden): Şüpheli Alacağa alınan tutar kalemlerden en yeniden (kuyruk sırasının tersi) düşer",
    282: "Ç5 C25 (orantılı): Şüpheli Alacağa alınan tutar kalemlere kuyruk kalanlarıyla orantılı dağılır",
    283: "Ç5 C25 (bakiye de düşer): Şüpheli Alacağa alınan tutar cari bakiyesini de düşürür",
    284: "Ç5 C25 (Değersiz sonrası değişir): Değersiz yazılan kısım şüpheli tutardan düşülmez — Değersiz yazılınca kalemler bir kez daha düşer",
    285: "Ç5 C25 ('en eski' belge tarihi): Şüpheli Alacağa alınan tutar kalemlerden belge (hareket) tarihi → yazım sırasıyla düşer (vade sırası değil)",
    # bakım 15 (§26 — TOPLU: S136 / S139 / S140 / S145 / S151)
    286: "Ç5 C26 (S136 B): Şüpheli Alacağa alınan tutar taksit kalemlerinden ve verilen avans kaleminden düşmez (taksitler / avans kendi tutarıyla)",
    287: "Ç5 C26 (S136 yarım): taksitlerden düşer ama verilen avans kaleminden düşmez",
    288: "Ç5 C26 (S139 B): şüpheli kayıtlı caride gecikmiş şüpheli tutar dahil (kuyruk kalanından)",
    289: "Ç5 C26 (S139 yarım): gecikmişte taksit kalemleri görünen değil kuyruk kalanıyla",
    290: "Ç5 C26 (S140 öncesi): satış kartından sonraki faturasız stok iadesi kuyruk sırasıyla (S2) dağılır — kart kendi satışını taşımaz",
    291: "Ç5 C26 (S140 B): kart elle borcu da içine alır — iade önce kart dışı kalemleri, sonra kartın SON taksitinden kapatır",
    292: "Ç5 C26 (S140 yarım): iade kartın taksitlerini SONDAN (en son taksitten) kapatır",
    # bakım 16 (§27): 293–296'nın anlamı S155 = A (toplam ölçü) ile — ad aynı, uygulama `_s145_adim`'de
    293: "Ç5 C26 / C27 (S145 B): tahsilat (bağsız / bağlı / Taksit Tahsilatı) hiç reddedilmez (borç açık şüphelinin altına düşse de; öbür türler denetlenir)",
    294: "Ç5 C26 / C27 (S155 sınır): adımdan sonra borç açık şüpheli tutara EŞİTKEN de ret",
    295: "Ç5 C26 / C27 (S155 sınır): şüpheliyle AYNI günün alacak satırı denetimde şüpheliden düşmemiş ('önceki') sayılır",
    296: "Ç5 C26 / C27 (S145 yarım): şüpheli tarihinden önceki her tahsilat ret (toplam borç yetse de)",
    297: "Ç5 C26 (S151 A): satış kartının 'Tahsil Edilen'i / taksit 'Ödenen'i faturasız stok iadesini sayar",
    298: "Ç5 C26 (S151 yarım): kartın 'Tahsil Edilen'i iadeyi saymaz ama taksit 'Ödenen'i sayar",
    # bakım 16 (§27 — S155 / S158)
    299: "Ç5 C27 (S155 B): TARİH ölçüsü — her adımda şüpheli kaydının GÜNÜNDEKİ borç (o günün borç yönlü satırları dahil) şüpheli tutara yetmiyorsa ret; toplam ölçü yok",
    300: "Ç5 C27 (S155 yarım): toplam ölçü yalnız tahsilatta (tahsilat / Taksit Tahsilatı); çek, Alacak Yaz, iade, borç silme, geri yükleme denetlenmez (kabul)",
    301: "Ç5 C27 (S158 B): satış kartı OLMAYAN kartta 'Tahsil Edilen' / taksit 'Ödenen' iadeyi ve Değersiz'i sayar (yalnız satış kartında sayılmaz)",
    302: "Ç5 C27 (S158 yarım): yalnız faturasız stok iadesi sayılmaz — Değersiz ve iade faturası artanı 'Tahsil Edilen' / 'Ödenen'e sayılır",
    # bakım 17 (§28 — S159 / kart tahsilatı seçeneği (S118 B) / S154)
    303: "Ç5 C28 (S159 B): adım açık şüpheliyi sıfırlayıp bakiyeyi eksiye indirirse RET (S155'in harfi — borç < açık şüpheli 0)",
    304: "Ç5 C28 (seçenek yok sayılır — her zaman kabul): kartın kendi kalanını aşan Taksit Tahsilatı seçeneksiz de kabul, fazlası bağsız (bakım 16 davranışı)",
    305: "Ç5 C28 (seçenek yok sayılır — her zaman ret): kartın kendi kalanını aşan Taksit Tahsilatı 'Fazlasını Avans Yaz' seçeneğiyle de RET",
    306: "Ç5 C28 (S154 A): 'Fazlasını Avans Yaz' ile kapanan kartın 'Tahsil Edilen'i kart tutarını aşmaz (tek kuyruk ödeneni)",
    307: "Ç5 C28 (S118 A): kart tahsilatının sınırı tek kuyruk Kalan'ı (kart seçilmeden alınan tahsilatın S50 payı da düşer) — kartın kendi kalanı değil",
    # bakım 18 (§29 — S165 / S118 OKUMASI)
    308: "Ç5 C29 (S165 B): kart tahsilatının sınırından kartın taksitlerini kapatan para dışı pay (faturasız iade, iade faturası artanı, Değersiz) da düşülür",
    309: "Ç5 C29 (S118 A dar — avans): kart tahsilatının sınırından kartın avansla ödenmiş sayılan kısmı (S101) da düşülür",
    # bakım 19 (§30 — S162 = B'nin ölçütü)
    310: "Ç5 C30 (iade her zaman sondan küçültür): S162 = B'nin sondan küçülmesi carinin başka borcu varken de — kart toplamı faturasız iade payı kadar küçülür",
    311: "Ç5 C30 (iade her zaman ilk taksitten): faturasız stok iadesi S2 sırası yerine her zaman önce carinin kartının açık taksitlerini kapatır",
    312: "Ç5 C30 (S162 ölçütü kontrol anı — bakım 17): alan, kontrol anında kart dışında açık borç yoksa (iadenin yazıldığı andaki durum değil)",
    # bakım 20 (KARARLAR.md §31 — S168 = B, S181 = B)
    313: "Ç5 C31 (S168 A / bakım 19): faturaya bağlı tahsilat şüpheliden hiç düşmez; bağlı evrak bağına bakılmadan düşer (pay yok sayılır)",
    314: "Ç5 C31 (pay yok sayılır — tamamı): faturaya bağlı tahsilat / evrak bağsız gibi açık şüphelinin tamamından düşer",
    315: "Ç5 C31 (bağlı evrak bakım 19): faturaya bağlı evrak payına bakılmadan tamamıyla şüpheliden düşer",
    316: "Ç5 C31 (SK-38 susması yok): payı tanımsız adım ve S181 ↔ S159 alanı değerle (pay 0 / S159 kabul)",
    # bakım 21 (KARARLAR.md §32 — C1 KG-3, C2 geçiş günü, C4 S15, C5 S25)
    317: "Ç5 C32 (KG-3 eski yön): kayıt tahsilatı 2.5.0'da da B 100 / A 602 (336 yok)",
    318: "Ç5 C32 (geçiş günü = o anki kilit): güncellemeden SONRA konan dönem kilidinin tarihine kadarki kayıt tahsilatları 602'de",
    319: "Ç5 C32 (geçiş günü yeniden açılışta): programın yeniden açıldığı andaki kilit geçiş günü sayılır — o tarihe kadarki kayıt tahsilatları 602'de",
    320: "Ç5 C32 (S25 (b) fazla şüpheliden): çekin / tahsilatın faturanın açık kısmını aşan fazlası bağsız gibi şüpheliden düşer (120'ye değil)",
    321: "Ç5 C32 (S25 (a) önce 120): kısmen şüpheli faturaya bağlı adım önce faturanın normal (görünen) kısmından, kalanı şüpheliden düşer",
    322: "Ç5 C32 (S15 iptalde kart tahsilatı kaybolur): faturayı içine alan kartın tahsilatları fatura iptalinde carinin alacağından düşer",
    # bakım 21b (KARARLAR.md §33 — C6 S206 = A, S25 (c))
    323: "Ç5 C33 (S206 B — bakım 21 davranışı): Mevcut Borç kartının içine aldığı faturanın iptalinde kart açık kalır (tahsilatı kartta; carinin kuyruğu C13.4 (11) tanımsız)",
    324: "Ç5 C33 / C34 (kapanmış kartın göstergesi SUS değil): S206 / S210 / S211 ile kapanan kartın göstergesi yazılır (var = false) — bakım 22'den beri yalnız bu",
    325: "Ç5 C33 (S25 (c) havale): şüpheliye aktarılmış faturaya bağlı HAVALE tahsilatı şüpheliden düşmez (yalnız nakit / çek payı kadar düşer)",
    # bakım 22 (KARARLAR.md §34 — S210 = A, S211 = A)
    326: "Ç5 C34 (S210 B / bakım 21b davranışı): çok kalemli kartın içine aldığı faturanın iptalinde kart açık kalır (SK-41 (a) susması; carinin kuyruğu tanımsız)",
    327: "Ç5 C34 (S211 B / bakım 21b davranışı): tahsilatsız kartın içine aldığı faturanın iptalinde kart borçsuz açık kalır (SK-41 (b) susması)",
    328: "Ç5 C34 (S210: kapanan kartın tahsilatı avans olmaz): çok kalemli / tahsilatsız kart kapanır ama kartın Taksit Tahsilatları carinin alacağından düşer",
    # bakım 23 (KARARLAR.md §35 — S229 = A, S230 = A, S200 = A)
    329: "Ç5 C35 (S229 / S230 B — kart payı düşülmez): Mevcut Borç kartının içine aldığı faturanın GÖSTERİLEN açığı kendi açığıdır (kartta 0, 'Taksitte' değil)",
    330: "Ç5 C35 (tam alınan açık sayılır): kart faturanın tamamını aldıysa da fatura kendi açığıyla açık görünür ('Taksitte' değil); kısmen alınanda kural aynen",
    331: "Ç5 C35 (S200 sıra — faturalardan en yeniden): SK-20 alanında kartın eksik kısmı taksitsiz satış faturalarından EN YENİDEN alınır",
    332: "Ç5 C35 (S200 sıra — önce faturalar): SK-20 alanında kart önce faturaları, sonra elle borçları içine alır",
    333: "Ç5 C35 (S200 yok — S123 = C bakım 22 davranışı): SK-20 alanı susar (cari C13.4 (11) tanımsız)",
    # bakım 24 (§36 — S234 = A / S237 = A, karar (4) 2B-S3 = A, KAPSAM (a)–(f))
    334: "Ç5 C36 (S234 B / C — kapanmış kart küçülmez): Borçta Kalsın ile kapanmış kartın (ya da kapanmış taksitli faturanın) içine aldığı faturaya iade / Düzenle kartı küçültmez",
    335: "Ç5 C36 (S237 B — küçülme SON taksitten): kart planın vadesi EN GEÇ gelen açık taksitinden küçülür",
    336: "Ç5 C36 (KAPSAM (c) yok — iade iptalinde kart büyümez): iade belgesi iptal edilince kart küçülmüş kalır",
    337: "Ç5 C36 (KAPSAM (c) tersi değil — iade iptalinde büyüme son taksite): geri gelen tutar küçülen taksitlere değil kartın son taksitine eklenir",
    338: "Ç5 C36 (KAPSAM (e) yok — Düzenle kartı küçültmez): faturanın Düzenle ile azaltılan tutarı kartı küçültmez",
    339: "Ç5 C36 (KAPSAM (f) — yanlış kart): iade, asıl faturayı içine alan kart yerine carinin en son açılan Mevcut Borç kartını küçültür",
    340: "Ç5 C36 ((4) 'fazlası avans' yok): küçülme taksitin AÇIK kısmıyla sınırlanmaz (ödenmiş kısmı da düşer) — kartın açık kalanını aşan iade avansa gitmez",
    # bakım 25 (§37 — S238–S242, §3)
    341: "Ç5 C37 (S241 yok — bakım 24 davranışı): Düzenle kartın açık kalanından fazla azaltınca fazlası avans olmaz, cari SUS (SK-42 (a))",
    342: "Ç5 C37 (S242 B — artış kartı büyütür): Düzenle ile artan tutar Mevcut Borç kartının son taksitine eklenir (bakım 26: taksitli faturanın kendi kartı S246 = B ile kuralın kendisi — mutant yalnız Mevcut Borç kartında)",
    343: "Ç5 C37 (§3 — seçilmeyen kalemin iptali kartı küçültür): kartın içine ALMADIĞI faturanın İptal Et'i carinin Taksitler kartını fatura tutarı kadar (son taksitten) küçültür",
    345: "Ç5 C37 (S239 B — önce kartın içindeki pay): kısmen kartta olan faturaya iade önce kartı küçültür, dış açık sonra",
    346: "Ç5 C37 (S240 B — iade gelen kalem ödemeden önce pay alır): çok kalemli kartta ödeme önce iade gelen faturaya dağılır",
    # 347 (§3 SUS yok — SK-45) bakım 26'da KALDIRILDI: S243 = A ile kuralın kendisi oldu (§38 Y26-6); yerine 352 (SK-45 SUS kalır)
    # bakım 26 (§38 — S246 / S235 / §2 / S243)
    348: "Ç5 C38 (S246 A — bakım 25 davranışı): taksitli faturanın Düzenle ile artırılmasında kendi kartı ESKİ tutarda kalır, artış faturanın günüyle ayrı açık",
    349: "Ç5 C38 (S243 B — en yeni fatura): yalnız faturaların açık olduğu (E = 0) S200 kartı faturalardan EN YENİDEN başlayarak içine alır",
    350: "Ç5 C38 (S235 A — kapanış korunur): Borçta Kalsın ile kapanmış tahsilatsız kendi kartında Düzenle ile artırma (bakım 27: ve S249 (b) azaltma) kartı KAPALI kurar",
    351: "Ç5 C39 (S249 B — iade gibi küçülür; bakım 26'da SK-48 SUS kuralının mutantıydı): kendi kartında Düzenle ile azaltma kartı vadesi en önce gelen açık taksitten küçültür, kartın açık kalanını aşan kısım ayrı avans (bakım 24 / 25 davranışı)",
    352: "Ç5 C38 (S243 yok — bakım 25 davranışı): S200 kartının aday faturasının iptali / iadesi / Düzenle'si SK-45 SUS kalır",
    353: "Ç5 C38 (S245 SUS yok — SK-47): art arda Düzenle (önceki Düzenle iz bırakmadıysa) ve Düzenle'den sonra iade kartın göstergelerini değerle yazar — SUS kuralı",
    354: "Ç5 C39 (S251 B — Düzenle kabul; bakım 26'da SK-50 SUS kuralının mutantıydı): iadesi olan faturanın Düzenle'si kabul edilir, kart / iade bakım 24 / 25 kurallarıyla yeniden hesaplanır",
    # bakım 27 (§39 — S249 / S251)
    355: "Ç5 C39 (S249 — fazla avans yok): ödemeli kendi kartında Düzenle ile azaltmada kart ödenen tutarın altına inmez (kart = en çok (yeni tutar, ödenen))",
    356: "Ç5 C39 (S251 yalnız taksitli): iadesi olan faturanın Düzenle'si yalnız taksitli faturada reddedilir; Mevcut Borç kartlı / kartsız faturada kabul",
    357: "Ç5 C39 (SK-51 SUS yok): Borçta Kalsın ile kapanmış ve ödemeli kendi kartında Düzenle ile azaltma S249 (a) gibi değerle yazılır (kart AÇIK kurulur) — SUS kuralı",
    # bakım 28 (§40 — S255 / S254)
    358: "Ç5 C40 (S255 B — önce kartın aldığı kısım): kartın içine aldığı faturaya kartın açılmasından sonra bağlı ödeme önce kartın taksitlerini (faturadan aldığı kısım kadar, taksit sırasıyla), sonra faturanın gösterilen açığını kapatır",
    359: "Ç5 C40 (S255 — fazlası en son taksite): bağlı ödemenin gösterilen açığı aşan kısmı kartın EN SON taksitinden başlayarak kapatır (tek kuyruk S2 yerine)",
    360: "Ç5 C40 (S255 yok — bakım 27 davranışı): kartın içine aldığı faturaya bağlı ödeme zaman çizelgesinden önce faturanın kendi kalemini kapatır (kart sonra kalanı tüketir; açık borçtan büyük kart SUS)",
    361: "Ç5 C40 (S254 SUS yok): iki Mevcut Borç kartı + faturasız stok iadesi S2 dağıtımıyla değerle yazılır (kartların toplamı, Tahsil Edilen / Kalan, gecikmiş) — SUS kuralı",
    # bakım 29 (§41 — S266 / S265)
    362: "Ç5 C41 (S266 yok — bakım 28 davranışı): yalın olmayan (KS8 / şüpheli) caride bağsız Ödeme açık alınan avansı kapatmaz — tek taraflı kuyruğun artanı verilen avans kalemi",
    363: "Ç5 C41 (S104 B yalın olmayan caride): bağsız Ödeme önce alacak yönlü yükümlülükleri (Alacak / alış) kapatır, açık alınan avansı yalnız artanıyla",
    364: "Ç5 C41 (SK-54 SUS yok): avans ↔ iade notu sırası iade geri ödemesini değiştirse de tek vade sırası (avans önce) değerle yazılır — SUS kuralı",
    365: "Ç5 C41 (S265 susması taşar): alış iadesi + bağsız tahsilatlı HER tedarikçide alış faturalarının açığı SUS (aynı gün stok satışı / açık alış iadesi koşulu yok)",
    366: "Ç5 C41 (S265 SUS yok): S265 bileşiminde alış faturalarının açığı / gösterilen açığı değerle yazılır — SUS kuralı",
    # bakım 30 (2.5.1 M2, §42): Değersiz Alacak sınırı (S264 / S269 / S270 / S-M2-1)
    367: "2.5.1 C42 (S-M2-1 yok — bakım 29 davranışı): aynı gün şüpheliye almadan ÖNCE yazılmış faturaya bağlı tahsilat şüpheliden düşmez (bağlı evrak bağına bakılmadan tamamı)",
    368: "2.5.1 C42 (S270 yarım): Değersiz tarihinden SONRA tarihli bağsız tahsilat / kapatıcı sınırı küçültmez",
    369: "2.5.1 C42 (S270 yarım): Değersiz tarihinden SONRA tarihli Değersiz satırları sınırdan düşülmez",
    370: "2.5.1 C42 (S-M2-1 A): Değersiz tarihinden ÖNCEKİ günlerin bağlı payı da düşülmez (sınır ve denetim)",
    371: "2.5.1 C42 (S264 yok): Değersiz gününün bağlı payı Değersiz'den ÖNCE düşülür (sınır = o günün bağlı payı düşülmüş kalan)",
    372: "2.5.1 C42 (değişmez denetimi yok): sınır yalnız formül (F) — yeniden değerlendirmede kalanın eksiye düşmesi / bakiyenin eksiye inmesi denetlenmez",
    373: "2.5.1 C42 (S270 bakiye kolu yok): Değersiz yazımı cariyi eksi bakiyeye düşürebilir",
    374: "2.5.1 C42 (S269 yok): 'kayıt kapalı' denetimi sınırdan ÖNCE — kaydın bugünkü kalanı 0 ise ret",
    375: "2.5.1 C42 (SK-55 SUS yok): aynı gün önce yazılmış bağlı satırın payı iki okumada farklıyken (ii) okuması değerle yazılır — SUS kuralı",
    # bakım 31 (2.5.1 Ç5-C, §43): Ödeme Hatırlatma alıcı işlevi + yeni kart sınırı
    376: "2.5.1 C43 (3.1 yok): hatırlatma tutarı ve alıcısı yalnız taksit kartlarının gecikmişinden (2.5.0 kuralı)",
    377: "2.5.1 C43 (S-C5C-1 B): vadesi yazılmamış kalem hatırlatmaya hiç girmez",
    378: "2.5.1 C43 (1.2 / M1f B): vade günü gecikmiş sayılır (hatırlatmada)",
    379: "2.5.1 C43 (S-C5C-2 B): Diğer türü elenir ('Müşteri Değil')",
    380: "2.5.1 C43 (S-C5C-3 B): tedarikçi elle eklenince gider",
    381: "2.5.1 C43 (S72 B): söz günü gider (söz yalnız ertesi günden önce sürer)",
    382: "2.5.1 C43 (2.2 okuması yok): şüpheli kaydı kapandıktan sonra da 'Şüpheli Alacağı Var'",
    383: "2.5.1 C43 (S17 / 3.4 B): elle seçilen şüpheli caride şüpheli tutar da iletiye girer",
    384: "2.5.1 C43 (3.2 öneri B): {{3}} şüpheliye alınmış kalemin vadesi de sayılır",
    385: "2.5.1 C43 (S220 / 3.3 B): kapatılmış kartın Borçta Kalsın kalanı iki kez sayılır",
    386: "2.5.1 C43 (2.5 B): neden sırası karışık (Ödeme Sözü Şüpheli'den, Gecikmiş Borç Yok Tedarikçi'den önce)",
    387: "2.5.1 C43 (S-C5C-4 B): yeni Mevcut Borç kartının sınırı öbür kartların KENDİ hesabından (tutar − kendi tahsilatları)",
    388: "2.5.1 C43 (3.2 öneri B): kısmen ödenmiş kalemin vadesi {{3}}'e girmez",
    389: "2.5.1 C43 ((5) / 2.4 B): hatırlatma tutarı net borçla sınırlanmaz (karşı yönlü kalem düşülmez)",
    390: "2.5.1 C43 (S73 B): söz yalnız kendi kalemini kapsar — öbür gecikmiş kalemle gider",
    391: "2.5.1 C43 (S7-a B): elle seçilen şüpheli caride şüphesiz gecikmiş 0 iken de gider",
    392: "2.5.1 C43 (S-C5C-10 B): {{5}} şüpheli hariç bakiye",
    393: "2.5.1 C43 (bilgi satırı (a) B): vadesiz kalemi olan HER giden sayılır",
    394: "2.5.1 C43 (7.2 B): 'yeni' 2.5.0 kuralına bakmadan bütün gidenler",
    395: "2.5.1 C44 (SK-56 B — bakım 31'de SUS kuralının mutantıydı): söz verilen kalem kapansa da söz, söz gününe kadar sürer ('Ödeme Sözü Var')",
    396: "2.5.1 C43 (Y31-8 B): alacak yönlü (Ödenecek) kayıttaki söz de 'Ödeme Sözü Var'",
    # bakım 32 (2.5.1 Ç5-C, §44): kilit sınırında bağ (madde 28 / S-T4-1 = A), SK-57 / SK-58 = A
    397: "2.5.1 C44 (madde 28 / S-T4-1 B — bakım 31 davranışı): kilitten sonraki bağ, kilitli dönemde bağsız kapanmış hedefini geri alır (madde 24 her durumda)",
    398: "2.5.1 C44 (Y32-4 (b) B): kilit kaldırılınca da kural sürer (son konan kilit)",
    399: "2.5.1 C44 (Y32-4 (a) — fazlası): > L bağın L itibarıyla açığı aşan kısmı bağsız değil, zamandan bağımsız hedeften sonraki açık kalemlere (S2) bağ gibi düşer",
    400: "2.5.1 C44 (Y32-4 (e) sınır): tarihi = L olan bağ da kilitten sonra sayılır (≥ L)",
    401: "2.5.1 C44 (Y32-4 (a) — borç tarafı): faturaya bağlı Ödeme'de kural yok",
    402: "2.5.1 C44 (SK-57 B): yeni Mevcut Borç kartının sınırı öbür kartın açık taksitlerini de sayar (taslak 3.6'da 900'e kadar)",
    403: "2.5.1 C44 (SK-58 B): öbür kartın açık taksiti varken yeni kart karta girmemiş açık borcu taşımaz (alttaki borç kuyrukta kalır)",
    404: "2.5.1 C44 (Y32-4 (a) — kart tahsilatı): kart tahsilatında kural yok (kilitli dönemde bağsız kapanmış taksiti geri alır)",
    405: "2.5.1 C44 (Y32-4 (a) — iade bağı): satış iadesinin asıl fatura bağında kural yok",
    406: "2.5.1 C44 (SK-60 SUS yok): kilitli dönemde netleşmiş hedefe > L bağ netleşmesiz (belge) okumayla değerle yazılır — SUS kuralı",
    407: "2.5.1 C45 (SK-59 B — S135 = C kalsın): Taksitler'den açılan elle kart taksitli faturanın kendi taksitlerini O'ya ve tüketime katar (bakım 32 davranışı)",
    408: "2.5.1 C45 (S-DKM2-2 — iade): Değersiz yüzünden cariyi eksiye düşüren iade KABUL edilir",
    409: "2.5.1 C45 (S-DKM2-2 — iptal): Değersiz yüzünden cariyi eksiye düşüren fatura iptali KABUL edilir",
    410: "2.5.1 C45 (S-DKM2-3 SUS yok): şüpheli kaydın silinmesi değerle (kabul) yazılır — SUS kuralı",
    411: "2.5.1 C45 (Mahsup Et — kilit): mahsup bağı kilit sınırını görmez (madde 24 — kilitli dönemin bağsız kapanışını geri alır)",
    412: "2.5.1 C45 (S-DKM2-2 — Değersiz silme): Değersiz satırının silinmesi satırı kaldırmaz (silindikten sonra da ret)",
    # bakım 34 (§46): 413 / 414 YENİDEN TANIMLANDI (bakım 33'te SK-62 / SK-61 SUS kuralının mutantıydı → S-M2T2-1 / S-M2T2-2 = A'nın tersi), DEĞERLE
    413: "2.5.1 C46 (S-M2T2-1 B — 'Değersiz yüzünden' koşulu geri gelir): B' + ΣD < 0 iken eksiye götüren iptal / iade KABUL edilir",
    414: "2.5.1 C46 (S-M2T2-2 B): Değersiz'li caride eksiye götüren Düzenle (tutar düşürme) KABUL edilir",
    415: "2.5.1 C45 (SK-63 SUS yok): Tablodan Aktar kartının öbür kartın / taksitli faturanın açık taksitini içine alması değerle (kuyruk sırasıyla) yazılır — SUS kuralı",
    416: "2.5.1 C45 (Y33-1 (b)): 'karta girmiş' kalem dışarıda kaldığı için işaretlenen (O = T) kart S110 elle kolu sayılır — çok kalemli kartın dağılımı tanımsız (bakım 32)",
    417: "2.5.1 C46 (S-DKM2T3-1 B — silme): Değersiz'li caride eksiye götüren elle Borç satırı silme KABUL edilir",
    418: "2.5.1 C46 (S-DKM2T3-1 B — azaltma): Değersiz'li caride eksiye götüren elle Borç tutarı düşürme KABUL edilir",
    419: "2.5.1 C46 (S-DKM2T3-1 B — kart): Değersiz'li caride eksiye götüren (kendi borcunu taşıyan) taksit kartı silme KABUL edilir",
    420: "2.5.1 C46 (SK-64 SUS yok): Değersiz'li caride eksiye götüren Ödeme silme / Alacak artırma değerle (kabul) yazılır — SUS kuralı",
    421: "2.5.1 C46 (S-KSEML-1 B — sınır yok): Mahsup Et açığı aşarken KABUL edilir (bağlar önce — bakım 33)",
    422: "2.5.1 C46 (S-KSEML-1 — yalnız satış): Mahsup Et sınırı yalnız satış faturasının açığından (alış faturasının açığı aşılabilir)",
    423: "2.5.1 C46 (§2 — ikinci şüpheli kayıt): carinin sonra yazılan şüpheli kaydı silinirken İLK kaydı silinir",
    424: "2.5.1 C46 (S-T4-1-K-İ B): kilit ileri alınınca yalnız güncel kilit (zincir yok — bağın tarihi ≤ yeni kilit ise madde 24)",
    425: "2.5.1 C46 (SK-65 SUS yok): kaldırma / geri almadan sonra ileri kurulan zincirde okuma (i) değerle yazılır — SUS kuralı",
    426: "2.5.2 C47 (S-PG-3 / Y35-2 — A yok): Gider Ödemesinin açık borca giden kısmı 0 sayılır (bütün tutar gidere yazılır)",
    427: "2.5.2 C47 (Y35-2 — net yok): işaretli ödeme bakiyede brüt tutarla (P) yazılır (gidere yazılan K düşülmez)",
    428: "2.5.2 C47 (S-PG-8 B): Düzenle'de açık borca giden kısım YENİDEN ölçülür (A sabit değil)",
    429: "2.5.2 C47 (Y35-10 (a)): POS tahsilatı Kasa'ya girer",
    430: "2.5.2 C47 (G9 yok): Müşteri türlü caride Gider Ödemesi kabul",
    431: "2.5.2 C47 (G9 — fatura bağı): faturaya bağlı ödemede Gider Ödemesi kabul",
    432: "2.5.2 C47 (S-PG-1 — gider türü): listede olmayan gider türü (Demirbaş) kabul",
    433: "2.5.2 C47 (G11 — yeni ödeme): kilitli tarihli Gider Ödemesi kabul",
    434: "2.5.2 C47 (G11 — Düzenle): kilitli dönemdeki işaretli ödemenin Düzenle'si kabul",
    435: "2.5.2 C47 (Y35-6 — kilit): Karşılığını Yaz kilitli dönemdeki ödemeyi de yazar",
    436: "2.5.2 C47 (Y35-6 — K): Karşılığını Yaz ödemenin tutarını yazar (avansın açık kalanı değil)",
    437: "2.5.2 C47 (S-SUR-1 = B yok): POS iadelerinin toplamı tahsilatı aşınca kabul",
    438: "2.5.2 C47 (Y35-10 (b)): POS iadesi ayrı borç kalemi olarak yazılır (kapattığı kalemi kendi vadesiyle açmaz)",
    439: "2.5.2 C47 (G5 yok): işaretli ödemenin gider (:k) satırı ayrı silinebilir / düzenlenebilir",
    440: "2.5.2 C47 (G11 — sil / geri yükle): kilitli dönemdeki işaretli ödeme silinir / geri yüklenir",
    441: "2.5.2 C47 (S-K3-2 B — bakım 34'ün okuması): kilit geri alınınca eski kilit günleri zincirden düşer",
    442: "2.5.2 C47 (Y35-7 G8 — etiket): Tedarikçi / Diğer carinin ödeme kalemi 'Tahsil Edilecek Borç' etiketiyle",
    443: "2.5.2 C47 (S-KLDK-2 B): kilitten sonra kilitli dönemdeki faturaya bağlı iade kartı yine küçültür (S234)",
    445: "2.5.2 C47 (Y35-11 SK-63 SUS yok): SK-63 sınıfındaki Tablodan Aktar kartının özeti değerle yazılır — SUS kuralı",
    446: "2.5.2 C47 (Y35-9 SUS yok): şüpheli / Müşteri / cari değişimi olan Gider Ödemesi adımları değerle yazılır — SUS kuralı",
    447: "2.5.2 C47 (Y35-10 (c) SUS yok): kilitli / iki okumalı POS iadesi değerle yazılır — SUS kuralı",
    # 448 / 449 / 450: bakım 36'da planlanıp KULLANILMADI (§48) — numaralar boş bırakıldı
    451: "2.5.2 C49 (Y37-2, S-K4B3-2 = B'nin tersi): kilit YOKKEN yazılan iadeye de kilit kuralı (kart küçülmez)",
    452: "2.5.2 C50 (Y38-1, S-KC37-1 = A okuması): kilitli dönemde faturaya bağlı POS tahsilatının kilitten sonraki iadesi faturayı yeniden açar (tahsilat azalır)",
    453: "2.5.2 C50 (Y38-1): ayrı borç kalemi asıl tahsilatın gününde (iade günü değil)",
    # 454: bakım 38'in Y38-1 (b) SUS'u bakım 39'da (§51 Y39-2, KS38-2 = B) KURAL oldu — mutant KALKTI (numara boş)
    455: "2.5.2 C51 (Y39-1, KS38-1 = B okuması): kilitli dönemdeki BAĞSIZ / taksit kartlı POS tahsilatının kilitten sonraki iadesi kapanışı geri açar (tahsilat azalır)",
    456: "2.5.2 C51 (Y39-2, KS38-2 = A okuması): kilit kaldırılınca / tahsilattan önceye alınınca ayrı borç kalemi KALIR",
    457: "2.5.2 C51 (Y39-3, KS38-3 = B — bakım 38'in Okuma 2'si): kilitsiz yazılan iadede kart dışı açık bağsız para dahil ölçülür (kart küçülür)",
    # 458: bakım 39'un Y39-2 (c) SUS'u bakım 41'de (§53 Y41-7, KS39-1 = A) KURAL oldu — mutant KALKTI (numara boş); yerine 477 (KS39-1 B)
    # bakım 40 (§52): 444 (Y35-13 (b) SUS yok) KALKTI — SUS kural oldu (KS35-1 = A + S-UD4586-3 = A)
    459: "2.5.2 C52 (Y40-2): kilitten sonra yazılmış iade taksitli faturanın kendi kartına bağlanmaz — tamamı bağsız dağılır",
    460: "2.5.2 C52 (Y40-2): kilitten sonra yazılmış iade taksitli faturanın kendi kartının taksitlerini en YENİDEN kapatır",
    461: "2.5.2 C52 (Y40-2, S-UD4586-1 = A'nın tersi): kilitten sonra yazılmış iadenin artanı avans olmaz (düşülür)",
    462: "2.5.2 C52 (Y40-3, S-UD4586-3 = B): kilit kalkınca kural kalıcı — kart kilitteki hâlinde, iade kartı kapatmayı sürdürür",
    463: "2.5.2 C52 (Y40-3, sorunun ölçümü — hayalet): kilit kalkınca kart kilitteki hâlinde, iade kartı kapatmaz (bağsız)",
    464: "2.5.2 C52 (Y40-4, S-UD4586-4 = B): kilit yeniden konunca kart geri büyümez",
    465: "2.5.2 C52 (Y40-4): kilit yeniden konunca kesilen tutar son taksite geri yazılır",
    466: "2.5.2 C52 (Y40-1, 2B-S3 'fazlası carinin avansı'nın tersi): taksitli faturanın iadesinde küçülmenin fazlası kartta borç kalır (avans olmaz)",
    467: "2.5.2 C52 (Y40-1 (a), 2B-S3 'parası geri verilen iadede kart değişmez'in tersi): geri ödenen iade de kartı küçültür",
    # 468: bakım 40'ın Y40-6 SUS'u bakım 41'de (§53 Y41-1, S-DKUD4586E-1 → A'nın kuralı TEK beklenti) KALKTI — mutant KALKTI (numara boş); yerine 470 / 471
    469: "2.5.2 C52 (Y40-3 'yazıldığı an'ın tersi): kilit kalkınca küçülme planı kilidin KALKTIĞI andaki kuyruktan kurulur (ara işlem — iadeden sonra yazılmış bağsız tahsilat — sayılır)",
    # bakım 41 (§53) — 2.5.3
    470: "2.5.3 C53 (Y41-1, S-DKUD4586E-1 C'nin cümlesi): kalan iade kaydını tutmaz — iptalden sonra kartın en eski açık taksitini kapatır",
    471: "2.5.3 C53 (Y41-1 (e)): iptal edilen (kilitten sonra yazılmış) iadenin kestiği taksitler geri yazılmaz (kapalı kalır)",
    472: "2.5.3 C53 (Y41-2 (a)): kendi kartına yazılmış kart tahsilatı silinince iadenin kaydı o anki en eski açığa kayar",
    473: "2.5.3 C53 (Y41-2 (a) / Y41-1 (d)): kilit kaldırılıp yeniden konunca iadenin kaydı yeniden hesaplanır (o anki en eski açık)",
    474: "2.5.3 C53 (Y41-2 (c)): faturanın kendi kartına kart tahsilatı kendi kart hedefini yok sayar — bağsız dağılır",
    475: "2.5.3 C53 (Y41-4, S-D82-1 = A'nın tersi — bakım 37 beklentisi): kilitsiz iadenin küçülme fazlası iade belgesinde AÇIK görünür",
    476: "2.5.3 C53 (Y41-1 (d)): kilit kalkınca küçülme kayıttan değil, yazıldığı anki kilitsiz plandan (§52 Y40-3) — kayıtla ayrıştığı yerde",
    477: "2.5.3 C53 (Y41-7, KS39-1 = B): kilit tahsilattan önceye alınınca kalkan ayrı kalem kalıcı olarak kalkar (yeniden kilitte dönmez)",
    478: "2.5.3 C53 (Y41-2 (c) K8): kendi kartına kalanı aşan kart tahsilatı kabul edilir (sınır yok)",
    # 479 / 480: bakım 41'in Y41-6 (1.6 kendi kart Toplam) ve Y41-4 (KS41-1) SUS'ları bakım 42'de (§54 Y42-3 / Y42-1; KS41-3 = A, KS41-1 = B) KURAL oldu — mutantlar KALKTI (numaralar boş); yerine 487 / 482
    481: "2.5.3 C53 (Y41-1 (c)): kendi kartına kart tahsilatı kayıtlı iadeden ÖNCE dağılır — iadenin kestiği taksiti alır",
    # bakım 42 (§54) — 2.5.3
    482: "2.5.3 C54 (Y42-1, KS41-1 A): kilit varken yazılmış taksitli iadenin artanı iade belgesinde AÇIK görünür (avans olmaz)",
    483: "2.5.3 C54 (Y42-1, 'kilit kalkınca da gösterim değişmez'in tersi): kilit kalkınca kilitli iadenin artanı iade belgesine döner",
    484: "2.5.3 C54 (Y42-2, KS41-2 A — bakım 41'in hâli): kapsayan Mevcut Borç kartında kilitli iadeli sınıfta sınır kart tutarı − karttan alınan (görünen Kalan değil)",
    486: "2.5.3 C54 (Y42-2 sınır kenarı): kapsayan kartın görünen Kalan'ına EŞİT Taksit Tahsilatı RET",
    # 487: bakım 42'de "KS41-3 B" (kart iade kadar kesilir) idi; bakım 47'de (§59) B kural oldu — formül kartın KENDİ tahsilatının koruduğu kısmı da çıkardığı için kuralın kendisi DEĞİL, numara KALIR
    487: "2.5.3 C59 (Y47-2 (1) tersi): kilitsiz iadenin küçülmesi açık kalanı aşınca KARTTAN alınmış para da karttan çıkar (Toplam = plan − küçülmenin fazlası)",
    488: "2.5.3 C54 (Y42-4, KS41-4 B): kendi kartına 'Fazlasını Avans Yaz'lı kalanı aşan tahsilatın tamamı karta (kart eksiye düşer, avans yok)",
    489: "2.5.3 C54 (Y42-5 (a)): Kartı Kapat ile kapalı kendi kartına Taksit Tahsilatı KABUL",
    490: "2.5.3 C54 (Y42-5 (b), KS41-5 B): Düzenle ile yeniden kurulmuş kendi kartında sınır ilk (Düzenle'den önceki) tutara göre",
    # bakım 43 (§55) — 2.5.3; 486 AYNI anlamıyla Y43-1'in kenarını da tutar ((b) alt hâlinde görünen Kalan'a eşit tutar)
    491: "2.5.3 C55 (Y43-1, KS42-1 B): kapsayan kartın kilitli iadeli sınıfında sınır '2.5.1'deki gibi' (kart dışı pay sınırı küçültmez) — görünen Kalan değil",
    492: "2.5.3 C55 (Y43-2, KS42-2 B): 'Fazlasını Avans Yaz'lı aşan tutar önce tamamen karta (bağ sırası), iadenin karta sığmayan artanı iade belgesinde açık",
    493: "2.5.3 C55 (Y43-3, KS42-3 B): Kartı Kapat görmüş, Yeniden Aç ile açılmış kendi kartına Taksit Tahsilatı RET",
    # bakım 44 (§56) — 2.5.3
    494: "2.5.3 C56 (Y44-1, KS43-1 B): sınıfta avanslı aşan tahsilatlı kartın 'Tahsil Edilen'i kartı kapatan kısım (karttan alınan − fazla), karttan alınan paranın tamamı değil",
    495: "2.5.3 C56 (Y44-2, KS43-2 B): sınıf bitince avanslı tahsilat yeniden bölünür (yazıldığı andaki görünen Kalan sınırı bırakılır — sınıfsız S118 B yolu)",
    # bakım 45 (§57) — 2.5.3; 494 yalnız sınıf içindeki / kapanmış kartta (AYNEN)
    496: "2.5.3 C57 (Y45-1, KS44-1 B): sınıfı bitmiş, yeniden açık kartın 'Tahsil Edilen'i karta bağlanan kısım (karttan alınan − yazıldığı anda ayrılan fazla), karttan alınan paranın tamamı değil",
    497: "2.5.3 C58 (Y46-1 tersi — 03.12 S-K3-2 okuması): geri almada kalan eski kilit günü, tarihi geri alınmış kilidin içindeki bağın da sınırı (eşik yok)",
    498: "2.5.3 C58 (Y46-1, eşik kalıcı değil): geri almada kalan eski günün eşiği kilit yeniden İLERİ alınınca silinir",
    # bakım 47 (§59) — 2.5.3: KS41-3 = A geri alındı
    499: "2.5.3 C59 (Y47-1 tersi — geri alınan KS41-3 = A): kilitsiz iadede kart seçilmeden ödenmiş taksit kartta kalır (yalnız kuyrukta açık kısım küçülür)",
    500: "2.5.3 C59 (Y47-3 tersi): kilidi sonradan kalkmış iadede kaydın dışındaki artan kartı küçültmez (kart seçilmeden ödenmiş taksit kartta kalır)",
    501: "2.5.3 C59 (Y47-3 / Y47-2 (1) tersi): kilit kalkınca kaydın dışındaki artan KARTTAN alınmış parayı da karttan çıkarır",
    # bakım 48 (§60) — 2.5.4
    502: "2.5.4 C60 (Y48-6, S-P1-IKIKEZ'in tersi): kilit kalkınca kapsayan Mevcut Borç kartı aynı iade için İKİNCİ kez küçülür",
    503: "2.5.4 C60 (Y48-5 tersi): kilitli iade kapsayan Mevcut Borç kartının taksitlerine kart tahsilatından ÖNCE yerleşir",
    504: "2.5.4 C60 (Y48-2, S-MSUX-1'in tersi): şüpheliye alınan tutar faturanın belge açığından da düşer",
    505: "2.5.4 C60 (Y48-1, S-DKKS413-1'in tersi): yeni yıl tarihli kilitsiz iade asıl taksitli faturasına bağlanmaz, kendi gününde bağsız dağılır",
    506: "2.5.4 C60 (Y48-6): kilit kalkınca uygulanacak küçülme planı, daha önce kilit varken yazılmış öbür iadeleri yok sayar",
    # bakım 49 (§61) — 2.5.5
    507: "2.5.5 C61 (Y49-1 tersi): karşı yönlü kalem (alış, Alacak Yaz) kart taksitlerini kapatmaz — kart Kalan'ı brüt, gecikmiş yazılmaz",
    508: "2.5.5 C61 (Y49-1): karşı yönlü kalem kartı vadesi en SON gelen taksitten kapatır",
    509: "2.5.5 C61 (Y49-2, S-255-19'un tersi): bağlı tahsilatın faturanın açığını aşan kısmı şüpheliden düşmez",
    510: "2.5.5 C61 (Y49-4 tersi): Diğer carinin karşılığı yazılmamış ödemesi hatırlatmaya girer",
    511: "2.5.5 C61 (Y49-4 taşar): Müşteri türündeki carinin karşılığı yazılmamış ödemesi de hatırlatmadan çıkar",
    512: "2.5.5 C61 (Y49-5 tersi): işaretli ödemenin carisi değişince açık borca giden kısım yeniden ölçülmez, eski tutar taşınır",
    513: "2.5.5 C61 (Y49-7 (3 b) tersi): işaretli ödemede yeniden doğan avans için Karşılığını Yaz karşılığı büyütmez",
    514: "2.5.5 C61 (Y49-9 tersi): Düzenle faturayı kayıt sırasının sonuna atar",
    515: "2.5.5 C62 (Y50-1 tersi, bakım 49): bağlı tahsilatın fazlası her durumda şüpheliden düşer — faturanın tutarını aşan kayıt da alınır",
    516: "2.5.5 C62 (Y50-6): yeni kartın sınırında Borçta Kalsın ile kapatılmış kartın Kalan'ı düşülmez",
    517: "2.5.5 C62 (Y50-6): yeni kartın sınırı kartların BRÜT Kalan'ından (Alacak Yaz / alış düşülmeden)",
    518: "2.5.5 C62 (Y50-6): yeni kartın sınırında 'yeni borç' kartının Kalan'ı düşülmez",
    519: "2.5.5 C63 (Y51-6 tersi): arada para alınmışken kart geri yüklemesinde sınır denetlenmez — kart geri gelir",
    520: "2.5.5 C62 (Y50-7 SUS kuralı): kart dışını faturaya bağlı para kapatmışken çok kalemli kartlı iadede susulmaz",
    521: "2.5.5 C62 (Y50-1 / Y50-2 SUS kuralı): açığı aşan bağlı tahsilatın SUS alanlarında susulmaz",
    # bakım 51 (§63; girdi kahin-2-ek.md)
    522: "2.5.5 C63 (Y51-1 tersi, bakım 50): tahsilat yazılırken yürürlükteki Dönem Kilidi'ne bakılmaz — fazla şüpheliden düşer",
    523: "2.5.5 C63 (Y51-3): geri yüklenen bağlı tahsilat kendi yazıldığı andaki değil, o anki kilitle okunur",
    524: "2.5.5 C63 (Y51-1): kilitliyken faturanın açığını aşan her bağlı tahsilat reddedilir (normal borç yetse de)",
    525: "2.5.5 C63 (Y51-2): kilidin günü faturadan önce olsa da kilit yürürlükte sayılır",
    526: "2.5.5 C63 (Y51-2): kilidin günü faturanın gününe eşitse yürürlükte sayılmaz",
    527: "2.5.5 C63 (Y51-4): kilitten önce yazılmış bağlı tahsilatın düzeltmesinde aşan kısım büyütülebilir",
    528: "2.5.5 C63 (Y51-6): kart geri yükleme sınırı kartın silindiği andaki Kalan'ıyla değil brüt tutarıyla",
    529: "2.5.5 C63 (Y51-5 SUS kuralı): kilitten önce yazılmış, açığı aşan bağlı tahsilatta (başka normal borç / iki kilit günü) susulmaz",
    530: "2.5.5 C64 (Y52-1 tersi): işaretli ödeme cariden alınan parayı açık borçlarla tek vade sırasında kapatır (en son değil)",
    531: "2.5.5 C64 (Y52-2 tersi): A, borç tarafının tek başına gün sonu toplamıdır (aynı gün netleşmesi, iade borcu görülmez)",
    532: "2.5.5 C64 (Y52-4 tersi): sonradan işaretlemede yalnız avans kalanı gider; alınan parayı kapatan kısım sayılmaz",
    533: "2.5.5 C64 (Y52-4 sınırı): sonradan işaretlemede ödemeden SONRA alınan parayla kapanan kısım da gider sayılır",
    534: "2.5.5 C64 (S-255-37 tersi): baştan işaretlenen ödemede cariden alınan para açık borç sayılır",
    535: "2.5.5 C65 (Y53-1 / Y53-3 tersi): Gider Ödemesi'nin ölçüsü önceki günlerde kapanmış karşı yönlü çifti yeniden açar",
    536: "2.5.5 C65 (Y53-2 tersi): iadenin tamamı (satışın tahsil edilmemiş kısmını kapatan dahil) açık borç sayılır",
    537: "2.5.5 C65 (Y53-3 tersi): yalnız sonradan işaretlemede kapanmış çift yeniden açılır (baştan işaretlenende açılmaz)",
    538: "2.5.5 C65 (S95 ölçüde yok): cariden gelen paranın geri aldığı netleşme ölçüde görülmez",
    539: "2.5.5 C65 (S-PG-6 tersi): sonradan işaretlemede ödemeden SONRAKİ borcun kapattığı avans da gider sayılır",
    540: "2.5.8 C66 (S-258-11 tersi): aynı gün, şüpheliye almadan ÖNCE yazılmış ödeme de o şüpheli kayıttan düşer",
    541: "2.5.8 C66 (S-258-11 taşar): aynı gün, şüpheliye aldıktan SONRA gelen ödeme de şüpheliden düşmez",
    542: "2.5.8 C66 (Y54-2 tersi): aynı gün önce taksit kartından / çekle alınan para da şüpheliden düşmez",
    543: "2.5.8 C66 (Y54-6 tersi): kartın taksitlere bölünmemiş kısmı en son vadeli sayılır",
    544: "2.5.8 C66 (Y54-6 / Y54-7 tersi): kartın taksitlere bölünmemiş kısmı kartın Kalan'ına girmez",
    545: "2.5.8 C66 (Y54-10 tersi): borcu silinen işin kartı kapanmaz, Kalan'ı durur",
    546: "2.5.8 C66 (Y54-8 tersi): kartın gününde karttan ÖNCE yazılmış indirimde kartın Kalan'ı yazılmaz",
    547: "2.5.8 C66 (Y54-5 tersi): Silinenler'den geri yüklenen şüpheli kayıt o günün sonuna yazılmış sayılır",
    # 2.5.8 bakım 55 (KARARLAR.md §67)
    548: "2.5.8 C67 (S-258-59 tersi): aynı gün, şüpheliye almadan ÖNCE yazılmış faturaya bağlı ödeme de o şüpheli kayıttan düşer",
    549: "2.5.8 C67 (Y55-2 tersi): bir kısmı daha eski kaydı kapatmış ödemenin artanı aynı günün yeni kaydından düşer",
    550: "2.5.8 C67 (S-258-62 üçüncü satırın tersi): iade edilen işin parası kendi kartında da Alınan görünür",
    551: "2.5.8 C67 (Y55-8 tersi): iade / silme ile serbest kalan para o anda değil, ödendiği gün serbest kalmış sayılır",
    552: "2.5.8 C67 (Y55-9 tersi): karta para gelmiş işin borcu silinince para öbür borçlara geçmez, kuyruk susar",
    553: "2.5.8 C67 (Y55-10 tersi): iadenin ölçüsü silme / geri yükleme sonrasında yenilenmez",
    554: "2.5.8 C67 (S-258-12 tersi): kart silinmişken para alınmışsa kart geri yüklenmez",
    # 2.5.8 bakım 56 (KARARLAR.md §68)
    555: "2.5.8 C68 (Y56-1 tersi): taksit indirimi 'eşit'te indirimi değil kalanı yeniden eşit böler",
    556: "2.5.8 C68 (Y56-1 tersi): indirim kartın taksitlerinden değil carinin vadesi önce gelen borcundan düşer",
    557: "2.5.8 C68 (Y56-8 tersi): silinen / iptal edilen iadeden sonraki iadeler yeniden paylaştırılmaz",
    558: "2.5.8 C68 (Y56-5 tersi): Mahsup Et kartın son taksitinden düşer",
    559: "2.5.8 C68 (Y56-12 tersi): dönem kilidi varken iade kendi işinin kartından değil en eski borçtan düşer",
    560: "2.5.8 C68 (Y56-13 tersi): kart, tutarı eşit tek borç varken de en eski borçtan alır",
    561: "2.5.8 C68 (Y56-23 tersi): Değersiz, tutarı eşit fatura varken de en eski borçtan düşer",
    562: "2.5.8 C68 (Y56-24 tersi): başka borç varken Değersiz yazılmış borca iade / iptal / silme kabul",
    563: "2.5.8 C68 (Y56-26 tersi): mizanda satış hep 120, alış hep 320",
    564: "2.5.8 C68 (Y56-29 tersi): kutu konan / silinen ödeme, daha yeni işaretli ödemelerin giderini değiştirmez",
    565: "2.5.8 C68 (Y56-16 tersi): kaporalı faturada sonra alınan para da kapora sayılır",
    567: "2.5.8 C68 (Y56-27 tersi): yeni satış gelince alınmış paradan önce alış netleşir",
    569: "2.5.8 C68 (S-258-78 tersi): faturanın kalanından büyük bağlı çek + aynı gün şüpheli kayıtta ertesi günkü Değersiz sınırında susulmaz",
    568: "2.5.8 C68 (S-258-123 = C tersi): önceki iadenin alacağı dururken gelen ikinci iadede susulmaz",
}
C5C_NEDENLER = ("Cari Silinmiş", "WhatsApp Mesajı İstemiyor", "Pasif Cari", "Numara", "Tedarikçi", "Şüpheli Alacağı Var", "Ödeme Sözü Var", "Gecikmiş Borç Yok",
                "Zaten Kuyrukta", "Sonucu Belirsiz", "Daha Önce Gönderildi")  # bakım 31 (§43 Y31-5) [KULLANICI 2.5 — öneri uygulandı]: tek neden, bu sırayla
C5C_DIS = ("WhatsApp Mesajı İstemiyor", "Numara", "Zaten Kuyrukta", "Sonucu Belirsiz", "Daha Önce Gönderildi")  # WhatsApp tarafı — kontrolün `dis` girdisi
# 2.4.9 C1.6: silinmiş cariye yazılamayan para adımları (hedef cari adımın `cari`'si) ve carisi silinmişken yapılamayan Silinenler geri yüklemeleri (hedef kaydın carisi)
# bakım 15 (§26 Y15-6) S145: denetlenmeyen adımlar (durumu kendi kuralıyla kuran / para satırı yazmayan) ve geri alma kopyasının dışında kalan alanlar (yedek_al ile aynı)
S145_DISI = ("cari_ac", "kullanici_ac", "supheli_al", "yedek_al", "yedek_geri_yukle", "donem_kilitle", "sunucu_yeniden", "tablo_yukle")
S145_SNAP_DISI = ("s", "d68", "_s68", "out", "belirsiz", "yedekler", "mut", "kural", "k246", "v3", "anahtar", "seq", "kullanicilar", "_onbellek", "_artik", "_iz", "k249", "c1_izlenen",
                  "fatura_sil_izlenen", "_ok_etiket", "k250", "sus_kart", "sus_s145", "sus_k51", "_iz15", "sus_kapali", "sus_duz", "sus_m2", "_m2_okuma", "_m2_alt", "sus_dkm", "sus_y39", "_y39_don", "sus_k42", "_y53_alt")
C1_YAZIM = ("tahsilat", "odeme", "borc", "alacak", "fatura", "evrak", "kart_ac", "stok_iade", "alis_iade", "stok_satis_hesap", "supheli_al", "ciro", "stok_satis_taksit")
C1_GERI = ("hareket_geri_yukle", "evrak_geri_yukle", "fatura_geri_yukle")


def kurus(metin):
    s = str(metin).strip()
    if "," in s:
        tam, ond = s.split(",", 1)
        ond = (ond + "00")[:2]
    else:
        tam, ond = s, "00"
    return int(tam) * 100 + int(ond)


# ───────────────────────── /2 B3: Tablodaki Kişiler borcu — [KULLANICI] 23.10.2026 03:12 UTC (5 dk yetkisiyle) K1–K5 metni; ürün kodu okunmadı
# C3 (23.10.2026): kişi kimliği sütunu (TCKN/VKN). Başlık adları ORTAM bilgisidir — kara kutu yoklaması (aday 15, 23.10.2026: "TC Kimlik No", "TCKN", "VKN",
# "TCKN/VKN", "Kimlik No", "TC Kimlik No / VKN" başlıklı sütunda aynı ad farklı kimlik ayrı satır oldu; "Vergi No" başlıklı tabloda hiç satır görünmedi — İNCELE).
# VERGİ SÜTUNU BORÇ DEĞİLDİR ([KULLANICI] 23.10.2026 karar A): "KDV", "Vergi", "Vergi Tutarı", "Stopaj", "Tevkifat", "ÖTV" başlıklı sütunlar tutardır ama borç sayılmaz;
# Kalan/ödenen yoksa ve "Tutar" (KDV hariç) ile "Genel Toplam" (KDV dahil) varsa borç Genel Toplam.
VERGI_KELIME = {"kdv", "stopaj", "tevkifat", "ötv"}
VERGI_TAM_BASLIK = {"vergi", "vergi tutarı"}
KISI_KIMLIK_BASLIK = {"tc kimlik no", "tckn", "vkn", "tckn/vkn", "kimlik no", "tc kimlik no / vkn",
                      # KİMLİK SÜTUNU TUTAR DEĞİLDİR (baş mimar kararı, 23.10.2026): kimlik/numara bildiren başlık — sağlama hanesi tutmasa da tutar sayılmaz, borca girmez.
                      # "Vergi", "Vergi Tutarı", "KDV" başlıklı sütunlar tutardır (bu kümede değil).
                      "vergi no", "vergi numarası", "vergi kimlik"}
VERGI_KIMLIK_BASLIK = {"vergi no", "vergi numarası", "vergi kimlik"}  # mutant 34
KIMLIK_BASLIK = {"dosya no", "borçlu", "telefon", "müşteri no", "müşteri", "ad soyad", "fatura no"} | KISI_KIMLIK_BASLIK
# Y1 (karar sahibi 23.10.2026): borç kolonu YALNIZ para (tutar) kolonudur — telefon, TCKN/VKN/kimlik, tarih, kişi kolonları ve "Borçlu Telefon", "Borçlu TC",
# "Borçlu Adres" gibi kişi özniteliği başlıkları ASLA borç değildir (başlıkta "borç" geçse de). Kelime kümesi kararın saydığı sınıflardan; "tel/gsm/cep", "ad/soyad/unvan"
# yazımları [YAYGIN].
KISI_OZNITELIK_KELIME = {"telefon", "tel", "gsm", "cep", "tc", "tckn", "vkn", "kimlik", "adres", "adresi", "ad", "adı", "soyad", "soyadı", "unvan", "unvanı",
                         "tarih", "tarihi", "posta", "eposta", "mail", "email"}
# TAKVİM KALEMİ (baş mimar kararı 23.10.2026): satırın kendi dönem / taksit tutarı kolonu — "Taksit Tutarı", "Aidat", "Kira", "Aylık Ücret"… (kelime başı; "dönem",
# "abonelik" [YAYGIN]). Para kolonu olmalı (kişi özniteliği / tarih kolonu değil: "Sonraki Taksit Tarihi" dönem kolonu değildir).
DONEM_KELIME = ("taksit", "aidat", "kira", "ücret", "aylık", "dönem", "abonelik")
TUTAR_DISI = {"gün", "adet"}  # K3: gün/adet sütunu ("Kalan Gün", "Adet") tutar değildir
TUTAR_DISI_EK = {"sayı", "sayısı", "ay", "yıl", "oran", "oranı", "yüzde"}  # tutar sayılmaz [YAYGIN]; senaryolarda kullanılmaz (DENENMEZ)


def tckn_gecerli(v):
    """TCKN sağlama haneleri (NVİ): 11 hane, ilk hane 0 değil; 10. = ((1+3+5+7+9) × 7 − (2+4+6+8)) mod 10; 11. = ilk 10 hanenin toplamı mod 10."""
    if len(v) != 11 or not v.isdigit() or v[0] == "0":
        return False
    d = [int(c) for c in v]
    return d[9] == ((d[0] + d[2] + d[4] + d[6] + d[8]) * 7 - (d[1] + d[3] + d[5] + d[7])) % 10 and d[10] == sum(d[:10]) % 10


def vkn_gecerli(v):
    """VKN sağlama hanesi (GİB): 10 hane; i = 0..8 için t = (d_i + 9 − i) mod 10, p = t × 2^(9−i) mod 9 (t ≠ 0 ve p = 0 ise 9); 10. hane = (10 − Σp mod 10) mod 10."""
    if len(v) != 10 or not v.isdigit():
        return False
    s = 0
    for i in range(9):
        t = (int(v[i]) + 9 - i) % 10
        p = (t * 2 ** (9 - i)) % 9
        if t != 0 and p == 0:
            p = 9
        s += p
    return int(v[9]) == (10 - s % 10) % 10


def kimlik_gecerli(v):
    return tckn_gecerli(v) or vkn_gecerli(v)


def tr_kucuk(metin):
    return str(metin).replace("I", "ı").replace("İ", "i").lower()


def kelimeler(baslik):
    out, w = [], ""
    for ch in tr_kucuk(baslik):
        if ch.isalpha():
            w += ch
        else:
            if w:
                out.append(w)
            w = ""
    if w:
        out.append(w)
    return out


def tarih_mi(metin):
    t = str(metin or "").strip()
    return len(t) == 10 and ((t[2] == "." and t[5] == "." and t.replace(".", "").isdigit()) or (t[4] == "-" and t[7] == "-" and t.replace("-", "").isdigit()))


def soz_ailesi(baslik):
    """ÖDEME SÖZÜ başlıkları (karar sahibi 23.10.2026): söz ailesi TAM sözcük ("Söz", "Sözü", "Ödeme Sözü"); TAAHHÜT ailesi ÖNEK ("Taahhüt", "Taahhüdü", "Taahhütname",
    "Taahhütlü"); "Sözleşme…" söz değil. Mutantlar 62 (söz öneki), 64 (yalnız "söz"), 65 (taahhüt tam sözcük)."""
    w = kelimeler(baslik)
    if SOZ_DAR[0]:
        return "söz" in w
    if SOZ_ONEK[0]:
        return any(x.startswith(("söz", "taahhüt")) for x in w)
    return any(x in ("söz", "sözü", "sözün") for x in w) or any(
        (x in ("taahhüt", "taahhüdü")) if SOZ_TAM_TAAHHUT[0] else x.startswith(("taahhüt", "taahhüd")) for x in w)


def sutun_sinifi(baslik, hucreler=()):
    """K3 sütun sınıfı: None tutar değil (tarih değerli sütun [YAYGIN]; gün/adet — K3); "soz" Ödeme Sözü tutarı (borç değil — K3); "kalan" Kalan/Kalan Borç/
    Bakiye; "odenen" Tahsil Edilen/Ödenen/Ödenen Tutar; "toplam" Toplam Borç/Tutar/Ödenecek Tutar/Toplam (borç/alacak başlıklı da); "tutar" öbür tutar (Aidat, Ücret …)."""
    dolu = [h for h in hucreler if str(h or "").strip()]
    if dolu and all(tarih_mi(h) for h in dolu):
        return None
    if dolu and not any(_sayi_mi(h) for h in dolu):
        return None  # [YAYGIN] değerleri sayı olmayan metin sütunu ("Açıklama": "Ekim") tutar değildir
    w = kelimeler(baslik)
    if ("%" in str(baslik) or any(x in TUTAR_DISI or x in TUTAR_DISI_EK for x in w)) and not (SOZ_UCRET[0] == 72 and soz_ailesi(baslik)):
        return None  # K3 gün/adet (ve [YAYGIN] ay/sayı/oran): "Taahhüt Miktarı (Ay)" de söz tutarı değil (ana oturum 23.10.2026)
    if any(x in VERGI_KELIME for x in w) or " ".join(w) in VERGI_TAM_BASLIK:
        return "vergi"  # karar A: tutardır ama borç sayılmaz
    if w[:2] == ["genel", "toplam"]:
        return "genel"  # karar A: KDV dahil toplam
    # SÖZ TUTARI (karar sahibi 23.10.2026): söz sütunu YALNIZ ödeme sözü / taahhüt tutarıdır ("Söz Tutarı", "Ödeme Sözü Tutarı", "Taahhüt Tutarı"); "Sözleşme Tutarı",
    # "Sözleşme Bedeli", "Sözleşme No", "Sözleşme Tarihi" söz DEĞİLDİR (sözleşme bedeli dönem / taksit tutarı da değildir; borç Kalan'dan gelir). Mutant 62: eski önek kuralı.
    # ÖDEME SÖZÜ başlıkları (karar sahibi 23.10.2026): söz ailesi TAM sözcük ("Söz", "Sözü", "Ödeme Sözü"); TAAHHÜT ailesi ÖNEK ("Taahhüt", "Taahhüdü", "Taahhütname",
    # "Taahhütlü"); yalnız "Sözleşme…" söz değildir. Söz TUTARI sütunu söz/taahhüt sözcüğü + "tutar" YA DA "miktar" sözcüğü taşır ("Söz Tutarı", "Söz Miktarı", "Taahhüt
    # Miktarı"); tutar/miktar sözcüğü olmayan söz-ailesi sütunu para kolonu değildir [YAYGIN] (tarih değerliyse zaten tarih).
    if soz_ailesi(baslik):
        donem_sozcugu = any(x.startswith(DONEM_KELIME) for x in w)
        if SOZ_DAR[0] or SOZ_ONEK[0] or any(x.startswith("tutar") or (x.startswith("miktar") and not SOZ_YALNIZ_TUTAR[0]) for x in w) or (donem_sozcugu and SOZ_UCRET[0] == 68):
            return "soz"
        if SOZ_UCRET[0] == 67 and donem_sozcugu:
            return None
        if not donem_sozcugu:
            # MUAFİYET (ana oturum 23.10.2026; Y1 "borç kolonu yalnız para kolonudur", N4 "'Bakiye' ve 'Kalan Tutar' Kalan sayılır", K3 Kalan önceliği): borç / alacak / kalan /
            # bakiye / toplam ailesinden sözcük taşıyan söz-ailesi başlığı ("Taahhüt Alacağı", "Taahhüt Bakiyesi"; ekli biçimler dahil — YALNIZ bu muafiyette) yalın söz DEĞİLDİR:
            # kalan / bakiye → Kalan; borç / alacak / toplam → borç (toplam). Genel borç kalıpları genişletilmez.
            borc_ailesi = [x for x in w if x.startswith(("borç", "alacak", "alacağ", "kalan", "bakiye", "toplam"))]
            if borc_ailesi and SOZ_UCRET[0] != 71:
                return "kalan" if any(x.startswith(("kalan", "bakiye")) for x in borc_ailesi) else "toplam"
            # A1 + Z6 (ana oturum 23.10.2026, (a)/(c)): yalın söz-ailesi sütunu ("Ödeme Sözü", "Söz", "Taahhüt" — tutar/miktar/dönem sözcüğü yok) söz tutarı DEĞİL (söz kalemi
            # bundan tutar almaz) ve borç DEĞİL (A1: söz borç değil); sekmede söz bulunduğunu söyler (yalnız bu sütun varsa borç 0, not yok — "yalnız söz" gibi)
            if SOZ_UCRET[0] == 69 and dolu and all(_sayi_mi(h) for h in dolu):
                return "soz"
            if SOZ_UCRET[0] == 70 and dolu and all(_sayi_mi(h) for h in dolu):
                return "tutar"
            return "soz_yalin" if dolu and all(_sayi_mi(h) for h in dolu) else None
        # 5b + ÖDEME SÖZÜ (karar sahibi 23.10.2026): söz/taahhüt ailesi + dönem sözcüğü, tutar/miktar sözcüğü YOK ("Taahhütlü Ücret") söz tutarı DEĞİLDİR — ücret borç /
        # dönem tutarı olarak kalır (Kalan doluysa borç Kalan, boşsa ücret; kalem min(ücret, Kalan)); sınıflandırma aşağıda sürer
    if "kalan" in w or "bakiye" in w:
        return "kalan"
    if ("tahsil" in w and any(x.startswith("edil") for x in w)) or any(x.startswith("ödenen") for x in w):
        return "odenen"
    if any(x.startswith(("toplam", "tutar", "ödenecek", "borç", "alacak")) for x in w):
        return "toplam"
    return "tutar"


SOZ_ONEK = [False]  # mutant 62 (Model kurucusu ayarlar)
SOZ_DAR = [False]  # mutant 64
SOZ_TAM_TAAHHUT = [False]  # mutant 65
SOZ_YALNIZ_TUTAR = [False]  # mutant 66
SOZ_UCRET = [0]  # mutant 67 / 68


def _sayi_mi(metin):
    try:
        return hucre_kurus(metin) is not None
    except (ValueError, TypeError):
        return False


def hucre_kurus(metin):
    """Tablo hücresi ("6.000,00 ₺", "8000", "") → kuruş; boş → None."""
    t = str(metin if metin is not None else "").replace("₺", "").replace("TL", "").replace(" ", "").strip()
    if not t:
        return None
    t = t.replace(".", "")
    return kurus(t)


YOK = "yok"  # satırda borç tutarı sütunu yok, yalnız Ödeme Sözü (söz tutarı borç değil — K3) — borç kaynağı sayılmaz
NOT = "not"  # Y1/Y3: borç kolonu yok ya da ana tutar belirlenemiyor — borç YOK (bütün raporlarda 0) ve satır görünür ya da raporda görünür not


def re_taksit_kalan(anahtar):
    """`…:taksit<n>:kalan` / `…:bolunmemis:kalan` (bakım 56'nın yeni anahtarı) mı."""
    p = anahtar.split(":")
    return p[-1] == "kalan" and (p[-2].startswith("taksit") or p[-2] == "bolunmemis")


class Defter68:
    """Bakım 56 (KARARLAR.md §68) — YENİDEN YÜRÜTME: carinin bugün geçerli kayıtları yazım sırasıyla baştan yürütülür (silinen / iptal edilen kayıt hiç yazılmamış, düzeltilen baştan son hâliyle).
    Para, geldiği anda açık dilimlere vadesi önce gelenden sayılır ve orada kalır, artanı avans; iade ve indirim yazıldığı andaki açığı keser. Yeniden ölçülmeyen iki şey: kartın hangi borcun kartı
    olduğu (`ic`, açıldığı anda) ve karttan / iadeden sonra büyümüş borcun artan kısmı (kendi vadesiyle ayrı dilim).
    Kayıt (olay): {s yazım sırası, t tür, c cari, ...}. Dilim: {is borç | None (çok borçlu kart), kart, v vade, o doğum sırası, tutar, acik, kap [[kaynak sırası, tür, tutar]], p bölünmemiş mi}."""
    PARA = ("para",)

    def __init__(self, m):
        self.m, self.mut, self.olay, self.alan_disi, self.iz = m, m.mut, [], {}, defaultdict(set)

    # ── kayıt
    def bul(self, **k):
        return next((o for o in self.olay if all(o.get(a) == v for a, v in k.items())), None)

    def borc(self, ad):
        return next((o for o in self.olay if o["t"] == "borc" and o["ad"] == ad), None)

    def ekle(self, t, c, tarih, **k):
        o = dict(k, t=t, c=c, tarih=tarih or self.m.bugun, s=self.m.yeni_sira68(), aktif=True)
        self.olay.append(o)
        return o

    def kaydet(self, a):
        """Kabul edilmiş adımın kaydı. Dilin bu hesapta karşılığı olmayan adımı cariyi alan dışı yapar (önceki bölümler AYNEN)."""
        i, K, m = a["islem"], kurus, self.m
        c = a.get("cari")
        d = a.get("tarih")
        if i == "cari_ac":
            if kurus(a.get("acilis") or "0"):
                self.alan_disi[a["ad"]] = "açılış bakiyesi"
        elif i == "fatura":
            if a.get("taslak") or a.get("evrak") or a.get("tur", "satis") not in ("satis", "alis"):
                self.alan_disi[c] = "taslak / kendi evraklı fatura"
            elif a.get("tur") == "alis":
                self.ekle("alis", c, d, ad=a["ad"], tutar=K(a["tutar"]))
            else:
                o = self.ekle("borc", c, d, ad=a["ad"], tur="fatura", hist=[], vade=a.get("sonOdeme") or d, plan=None)
                o["hist"].append((o["s"], K(a["tutar"])))
                if a.get("taksit"):
                    tk, kap = a["taksit"], K(a.get("kapora") or "0")
                    o["plan"] = {"sayi": int(tk.get("sayi", 1)), "ilk": tk.get("ilkVade") or d, "kapora": kap}
        elif i in ("borc", "stok_satis_hesap"):
            o = self.ekle("borc", c, d, ad=a["id"], tur="stok" if i[0] == "s" else "borc", hist=[], vade=a.get("vade") or d, plan=None)
            o["hist"].append((o["s"], K(a["tutar"])))
        elif i == "alacak":
            self.ekle("alacak", c, d, ad=a["id"], tutar=K(a["tutar"]))
        elif i == "kart_indirim":
            kim = a.get("kart") or "f:" + a["fatura"]
            self.ekle("indirim", self.hedef_cari(kim), d, ad=a["id"], tutar=K(a["tutar"]), kart=kim, bolme=a["bolme"])
        elif i == "tahsilat":
            self.ekle("para", c, d, ad=a["id"], tutar=K(a["tutar"]), bag=("fatura", a["fatura"]) if a.get("fatura") else None)
        elif i == "kart_tahsilat":
            kim = a.get("kayit") or "f:" + a["fatura"]
            self.ekle("para", self.hedef_cari(kim), d, ad=a["id"], tutar=K(a["tutar"]), bag=("kart", kim))
        elif i == "evrak":
            if c is not None:
                self.ekle("para", c, d, ad="evrak:" + a["ad"], tutar=K(a["tutar"]), bag=("fatura", a["fatura"]) if a.get("fatura") else None, evrak=True)
        elif i in ("evrak_sil", "evrak_geri_yukle"):
            o = self.bul(t="para", ad="evrak:" + a["evrak"])
            if o:
                o["aktif"] = i == "evrak_geri_yukle"
                self.iz[o["c"]].add("geri")
        elif i == "kart_ac":
            kt = m.kartlar.get(a["ad"])
            if kt is None or not kt.get("items") or kt.get("satis") is not None:
                self.alan_disi[c] = "tutarsız / satış kartı"
                return
            p = kt.get("p54")
            items = [(v, t) for j, (v, t) in enumerate(kt["items"]) if j != p]
            o = self.ekle("kart", c, d, ad=a["ad"], items=items, P=(kt["items"][p][1] if p is not None else 0), toplam=kt["toplam"], mevcut=kt["mevcut"], ic=None)
            if kt["mevcut"]:
                o["ic"] = self.kart_borcu(o, kt)
                if o["ic"] is None:
                    self.alan_disi[c] = "kartın neyi taşıdığı belirsiz"
                else:
                    kt["ic68"] = o["ic"]
        elif i in ("kart_sil", "kart_geri_yukle"):
            o = self.bul(t="kart", ad=a["kart"])
            if o:
                o["aktif"] = i == "kart_geri_yukle"
                self.iz[o["c"]].add("geri")
        elif i == "iade":
            f = self.borc(a["fatura"])
            if f is None or a.get("geri"):
                self.alan_disi[m.faturalar[a["ad"]]["cari"]] = "parası geri verilen iade"
                return
            self.ekle("iade", f["c"], d, ad=a["ad"], f=a["fatura"], tutar=m.faturalar[a["ad"]]["tutar"], kilit=bool(getattr(m, "kilit", "")))
        elif i == "stok_iade":
            self.ekle("stok", c, d, ad=a["id"], tutar=K(a["tutar"]))
        elif i == "iade_duzenle":
            o = next(o for o in self.olay if o["t"] in ("iade", "stok") and o["ad"] == a["iade"])
            o["tutar"] = m.faturalar[a["iade"]]["tutar"] if o["t"] == "iade" else m.kapaticilar[a["iade"]]["tutar"]
            self.iz[o["c"]].add("geri")
        elif i in ("stok_iade_sil", "stok_iade_geri_yukle"):
            o = self.bul(t="stok", ad=a["iade"])
            o["aktif"] = i.endswith("yukle")
            self.iz[o["c"]].add("geri")
        elif i == "fatura_iptal":
            o = next((o for o in self.olay if o["t"] in ("borc", "iade", "alis") and o["ad"] == a["fatura"]), None)
            if o:
                o["aktif"] = False
                self.iz[o["c"]].add("iptal" if o["t"] != "iade" else "geri")
        elif i in ("hareket_sil", "hareket_geri_yukle"):
            o = next((o for o in self.olay if o.get("ad") == a["hareket"] and o["t"] in ("borc", "alacak", "indirim", "para")), None)
            if o:
                o["aktif"] = i != "hareket_sil"
                self.iz[o["c"]].add("geri" if o["t"] != "borc" else "borcgeri")
        elif i in ("kart_tahsilat_sil", "kart_tahsilat_geri_yukle"):
            o = self.bul(t="para", ad=a["tahsilat"])
            o["aktif"] = i.endswith("yukle")
            self.iz[o["c"]].add("geri")
        elif i == "hareket_duzenle":
            o = next((o for o in self.olay if o.get("ad") == a["hareket"] and o["t"] in ("borc", "alacak", "para")), None)
            if o:
                self.iz[o["c"]].add("geri")
                if "tarih" in a:
                    o["tarih"] = a["tarih"]
                if o["t"] == "borc":
                    h = m.hareketler[a["hareket"]]
                    o["vade"] = h.get("vade") or h["tarih"]
                    if "tutar" in a:
                        o["hist"].append((m.yeni_sira68(), K(a["tutar"])))
                elif "tutar" in a:
                    o["tutar"] = K(a["tutar"])
        elif i == "fatura_duzenle":
            o = self.borc(a["fatura"])
            if o:
                o["hist"].append((m.yeni_sira68(), m.faturalar[a["fatura"]]["tutar"]))
                self.iz[o["c"]].add("duzenle")
        elif i == "mahsup":
            F, A_ = a["fatura"], a["karsi"]
            if m.faturalar[F]["tur"] == "alis":
                F, A_ = A_, F
            self.ekle("mahsup", m.faturalar[F]["cari"], d, ad=a["id"], f=F, a=A_, tutar=K(a["tutar"]))
        elif i == "mahsup_kaldir":
            o = self.bul(t="mahsup", ad=a["mahsup"])
            o["aktif"] = False
            self.iz[o["c"]].add("geri")
        elif i in ("taksit_azalt", "taksitlendir", "taksit_ekle", "taksit_sil"):
            kim = a.get("kart") or "f:" + a["fatura"]
            cc = self.hedef_cari(kim)
            o = dict(ne=i, kart=kim)
            if i == "taksit_azalt":
                o["taksitli"] = K(a["taksitli"])
            elif i == "taksit_ekle":
                o["v"], o["x"] = a["vade"], K(a["tutar"])
            elif i == "taksitlendir":
                f = self.borc(a["fatura"])
                D = sum(x["tutar"] for x in self.yurut(cc)["dilim"] if x["kart"] == kim)
                kap = min(f["plan"]["kapora"] if self.mut != 565 else 10 ** 12, sum(p["tutar"] for p in self.olay if p["t"] == "para" and p["c"] == cc and p["aktif"] and p["bag"] is None
                                                                                    and (p["tarih"] <= f["tarih"] or self.mut == 565)))
                o["items"] = m._esit_taksit(D - kap, int(a["sayi"]), a["ilkVade"])
            self.ekle("plan", cc, d, **o)
            self.iz[cc].add("plan")
        elif i == "fatura_acik":
            self.alan_disi[self.borc(a["fatura"])["c"]] = "taksitli fatura açık hesaba çevrildi"
        elif i in ("supheli_al", "odeme", "alis_iade", "kayit_tahsilat", "aktar", "stok_satis_taksit", "tahsilat_iade", "kart_kapat", "kart_yeniden_ac", "karsiliksiz", "ciro", "bag_degistir", "tahsil",
                   "cari_geri_yukle", "yedek_geri_yukle", "fatura_sil", "fatura_geri_yukle", "nihai_tuketici"):
            kimler = [c] if c in m.cariler else []
            for al, tablo in (("kart", m.kartlar), ("fatura", m.faturalar), ("evrak", m.evraklar), ("tahsilat", m.tahsilatlar)):
                if a.get(al) in tablo:
                    kimler.append(tablo[a[al]]["cari"])
            for x in kimler or list(m.cariler):
                if i != "tahsil" and x is not None:
                    self.alan_disi[x] = i

    def hedef_cari(self, kim):
        if kim.startswith("f:"):
            return self.borc(kim[2:])["c"] if self.borc(kim[2:]) else self.m.faturalar[kim[2:]]["cari"]
        return self.m.kartlar[kim]["cari"]

    def kart_borcu(self, o, kt):
        """Y56-13 / Y56-14: kartın borcu — açık tutarı kart tutarına eşit TEK borç; değilse önceki kuralın (S110 / S120 / S122) seçtiği kalemler. Mutant 560: önce en eski borç."""
        r = self.yurut(o["c"], o["s"])
        acik = defaultdict(int)
        for x in r["dilim"]:
            if x["kart"] is None and x["acik"] > 0:
                acik[x["is"]] += x["acik"]
        esit = [b for b, x in acik.items() if x == o["toplam"]]
        if len(esit) == 1 and self.mut != 560:
            return {esit[0]: o["toplam"]}
        if self.mut == 560:
            out, kalan = {}, o["toplam"]
            for x in sorted((x for x in r["dilim"] if x["kart"] is None and x["acik"] > 0), key=self.sira):
                y = min(kalan, x["acik"])
                if y:
                    out[x["is"]] = out.get(x["is"], 0) + y
                    kalan -= y
            return out
        if sum(acik.values()) == o["toplam"]:
            return dict(acik)
        ic = kt.get("ic54")
        if not ic or any(self.borc(b) is None for b in ic) or sum(ic.values()) != o["toplam"]:
            return None
        return dict(ic)

    # ── yürütme
    @staticmethod
    def sira(x):
        return (x["v"], x["o"])

    def yurut(self, cari, once=None):
        """Carinin geçerli kayıtları (s < once) yazım sırasıyla. Dönüş {dilim, avans [[sıra, tür, tutar]], indirim {kayıt: dağılan}, artan: iadeyle karşılıksız kalan}."""
        ol = [o for o in self.olay if o["c"] == cari and (o["aktif"] or (self.mut == 557 and o["t"] in ("iade", "stok"))) and (once is None or o["s"] < once)]
        borclar = {o["ad"]: o for o in ol if o["t"] == "borc"}
        mahsup = defaultdict(int)
        for o in ol:
            if o["t"] == "mahsup" and o["f"] in borclar and self.bul(t="alis", ad=o["a"])["aktif"]:
                mahsup[o["a"]] += o["tutar"]
        dilim, avans, ind, pay = [], [], {}, {}
        olaylar = []
        for o in ol:
            if o["t"] != "borc":
                olaylar.append((o["s"], o["t"], o))
                continue
            hist = [(s, x) for s, x in o["hist"] if once is None or s < once]
            son, taban = hist[-1][1], hist[-1][1]
            if len(hist) > 1:
                if o["plan"]:
                    capa = [q["s"] for q in ol if q["t"] == "plan" and q["kart"] == "f:" + o["ad"]]
                else:
                    capa = [q["s"] for q in ol if (q["t"] == "kart" and o["ad"] in (q["ic"] or {})) or (q["t"] == "iade" and q["f"] == o["ad"]) or q["t"] == "stok"]
                if capa:
                    anda = [x for s, x in hist if s < min(capa)]
                    taban = min(son, anda[-1] if anda else son)
            olaylar.append((o["s"], "borc", dict(o, tutar=taban)))
            if son > taban:
                olaylar.append((hist[-1][0], "buyume", dict(o, tutar=son - taban)))
        olaylar.sort(key=lambda x: x[0])
        kuculen, kayan = {}, []
        # C13.4 (3) "bağlar önce" (§40 Y28-1, §44 Y32-4 AYNEN): karta / faturaya bağlı para, hedefi doğduğu andan başlayarak yerini tutar; arada iade / indirim / mahsup / taksit değişikliği yazılmışsa
        # yazıldığı anda, o taksitlere düşmüş bağsız parayı yerinden ederek. Kilit gününden sonra kilitli karta alınan para yalnız açık kısmı kapatır (yerinden etmez).
        zincir = self.m._zincir250()
        onden, yerinden, gelen = defaultdict(list), set(), defaultdict(int)
        for o in ol:
            if o["t"] != "para" or not o["bag"]:
                continue
            ne, kim = o["bag"]
            hedef = next((q for q in ol if q["s"] < o["s"] and (q["t"] == "kart" and q["ad"] == kim or q["t"] == "borc" and kim == "f:" + q["ad"])), None) if ne == "kart" else borclar.get(kim)
            if hedef is None or any(o["tarih"] > L >= hedef["tarih"] for L in zincir):
                continue
            s0 = max([hedef["s"]] + [q["s"] for q in ol if ne == "fatura" and q["t"] == "kart" and q["s"] < o["s"] and kim in (q["ic"] or {})])
            if any(s0 < q["s"] < o["s"] and q["t"] in ("iade", "stok", "indirim", "mahsup", "plan") for q in ol):
                yerinden.add(o["s"])
            else:
                onden[s0].append(o)

        def kapat(hedef, kay, tur, x):
            for q in hedef:
                y = min(x, q["acik"])
                if y > 0:
                    q["acik"] -= y
                    q["kap"].append([kay, tur, y])
                    x -= y
            return x

        def acikta(f=lambda q: True):
            return sorted((q for q in dilim if q["acik"] > 0 and f(q)), key=self.sira)

        def serbest(kay, tur, x):
            x = kapat(acikta(), kay, tur, x)
            if x > 0:
                avans.append([kay, tur, x])

        def dogur(q):
            dilim.append(q)

        def bag_hedefi(o):
            ne, kim = o["bag"]
            return kart_dilim(kim) if ne == "kart" else sorted((q for q in dilim if q["is"] == kim and q["kart"] is None), key=self.sira)

        def onden_bagla(s):
            for o in onden.get(s, ()):
                gelen[o["s"]] = o["tutar"] - kapat([q for q in bag_hedefi(o) if q["acik"] > 0], o["s"], "para", o["tutar"])

        def avans_dagit():
            for av in list(avans):
                av[2] = kapat(acikta(), av[0], av[1], av[2])
                if not av[2]:
                    avans.remove(av)

        def kes(hedef, x):
            """Tutarı x kadar azalt: önce açık kısımdan (vade sırası), artanı döner."""
            for q in hedef:
                y = min(x, q["acik"])
                q["acik"] -= y
                q["tutar"] -= y
                x -= y
            return x

        def coz(hedef, x, sira_):
            """İadeyle karşılıksız kalan parayı (x) dilimlerden çıkarır; serbest kalan o anda öbür borçlara geçer. Karşılığı kalmayan artan döner."""
            giden = []
            for q in hedef:
                for kp in list(q["kap"]):
                    if x <= 0:
                        break
                    if kp[1] in ("stok",):
                        continue
                    y = min(x, kp[2])
                    kp[2] -= y
                    q["tutar"] -= y
                    x -= y
                    giden.append([kp[0], kp[1], y])
                    if not kp[2]:
                        q["kap"].remove(kp)
            for kay, tur, y in giden:
                serbest(sira_, tur, y)
            return x

        def yeni(is_, kart, v, o, x, p=False):
            return {"is": is_, "kart": kart, "v": v, "o": o, "tutar": x, "acik": x, "kap": [], "p": p, "ind": 0}

        def kart_dilim(kim):
            return sorted((q for q in dilim if q["kart"] == kim), key=self.sira)

        geri557 = []
        for s, t, o in olaylar:
            if t in ("iade", "stok") and not o["aktif"]:
                geri557.append((s, None))  # mutant 557: silinmiş iade yazıldığı yerde keser, sonunda kestiği yere geri yazılır
            if t == "borc":
                T = o["tutar"]
                if o["plan"]:
                    pl = o["plan"]
                    kap = min(pl["kapora"], T)
                    if kap:
                        dogur(yeni(o["ad"], "f:" + o["ad"], o["tarih"], (s, 0), kap, True))
                    for j, (v, x) in enumerate(self.m._esit_taksit(T - kap, pl["sayi"], pl["ilk"])):
                        dogur(yeni(o["ad"], "f:" + o["ad"], v, (s, j + 1), x))
                else:
                    dogur(yeni(o["ad"], None, o["vade"], (s, 0), T))
                onden_bagla(s)
                avans_dagit()
            elif t == "buyume":
                if o["plan"]:
                    q = max((q for q in dilim if q["kart"] == "f:" + o["ad"] and not q["p"]), key=self.sira)
                    q["tutar"] += o["tutar"]
                    q["acik"] += o["tutar"]
                else:
                    dogur(yeni(o["ad"], None, o["vade"], (s, 0), o["tutar"]))
                avans_dagit()
            elif t == "kart":
                items = [[v, x, False] for v, x in o["items"]] + ([[None, o["P"], True]] if o["P"] else [])
                if not o["mevcut"]:
                    ad = "kart:" + o["ad"]
                    for j, (v, x, p) in enumerate(items):
                        dogur(yeni(ad, o["ad"], v or o["tarih"], (s, j + 1), x, p))
                    onden_bagla(s)
                    avans_dagit()
                    continue
                varolan = {b: p for b, p in o["ic"].items() if b in borclar and borclar[b]["s"] < s}
                if not varolan or any(b not in borclar and (self.borc(b) or {}).get("tur") == "fatura" for b in o["ic"]):
                    continue  # kartın borcu silinmiş / iptal: kart kapanır; başka borçlarla taşıdığı faturanın iptalinde de (§34 Y22-1 S210 = A AYNEN)
                tek = next(iter(varolan)) if len(o["ic"]) == 1 else None
                eksik, tasinan, pay[o["ad"]] = 0, [], {}
                for b, x in o["ic"].items():
                    al = 0
                    if b in varolan:
                        for q in sorted((q for q in dilim if q["kart"] is None and q["is"] == b), key=self.sira):
                            y = min(x - al, q["acik"])
                            q["acik"] -= y
                            q["tutar"] -= y
                            al += y
                        for q in sorted((q for q in dilim if q["kart"] is None and q["is"] == b), key=self.sira):
                            for kp in list(q["kap"]):
                                y = min(x - al, kp[2])
                                if y <= 0:
                                    continue
                                kp[2] -= y
                                q["tutar"] -= y
                                al += y
                                tasinan.append([kp[0], kp[1], y])
                                if not kp[2]:
                                    q["kap"].remove(kp)
                    pay[o["ad"]][b] = al
                    eksik += x - al
                pv = borclar[next(iter(varolan))]["vade"]
                for j, (v, x, p) in enumerate(items):
                    dogur(yeni(tek, o["ad"], v or pv, (s, j + 1), x, p))
                kes(kart_dilim(o["ad"]), eksik)
                kuculen[o["ad"]] = eksik
                for kay, tur, x in sorted(tasinan):
                    kapat(kart_dilim(o["ad"]), kay, tur, x)
                dilim[:] = [q for q in dilim if q["kart"] is not None or q["tutar"] > 0]
                onden_bagla(s)
            elif t == "para":
                x = o["tutar"] - gelen[s]
                if o["bag"] and x > 0 and not any(o in l for l in onden.values()):
                    bagli = {q["s"] for q in ol if q["t"] == "para" and q["bag"]}
                    giden = []
                    for q in bag_hedefi(o):
                        x = kapat([q], s, "para", x)
                        for kp in list(q["kap"]) if s in yerinden else ():
                            y = min(x, kp[2]) if kp[0] not in bagli and kp[0] != s and kp[1] in ("para", "alacak") else 0
                            if y > 0:
                                kp[2] -= y
                                x -= y
                                q["kap"].append([s, "para", y])
                                giden.append([kp[0], kp[1], y])
                                if not kp[2]:
                                    q["kap"].remove(kp)
                    if giden and sum(1 for q in ol if q["t"] == "kart" or q.get("plan") and q["t"] == "borc") > 2 and any(q["t"] == "iade" and q["s"] < s for q in ol):
                        kayan.append(s)
                    for kay, tur, y in sorted(giden):
                        # yerinden olan para kendi geldiği günün borçlarına (o gün açık olanlara) yeniden sayılır, artanı sonrakilere
                        y = kapat(acikta(lambda q: q["o"][0] < kay), kay, tur, y)
                        if y > 0:
                            serbest(kay, tur, y)
                if x > 0:
                    serbest(s, "para", x)
            elif t == "alacak":
                serbest(s, "alacak", o["tutar"])
            elif t == "alis":
                x = o["tutar"] - mahsup.get(o["ad"], 0)
                if x > 0:
                    serbest(s, "alis", x)
            elif t == "mahsup":
                if o["f"] not in borclar or not self.bul(t="alis", ad=o["a"])["aktif"]:
                    continue
                ters = self.mut == 558
                x = kapat(acikta(lambda q: q["is"] == o["f"] and q["kart"] is None), s, "mahsup", o["tutar"])
                h = acikta(lambda q: q["is"] == o["f"] or (q["kart"] in pay and o["f"] in pay[q["kart"]]))
                x = kapat(h[::-1] if ters else h, s, "mahsup", x)
                if x > 0:
                    serbest(s, "mahsup", x)
            elif t == "stok":
                serbest(s, "stok", o["tutar"])
            elif t == "iade":
                if geri557 and geri557[-1][0] == s:
                    x = o["tutar"]
                    for q in acikta(lambda q: q["is"] == o["f"]):
                        y = min(x, q["acik"])
                        q["acik"] -= y
                        q["sil557"] = q.get("sil557", 0) + y
                        x -= y
                    continue
                if o["f"] not in borclar:
                    continue
                if self.mut == 559 and o["kilit"]:
                    serbest(s, "stok", o["tutar"])
                    continue
                x = kes(acikta(lambda q: q["is"] == o["f"] and q["kart"] is None), o["tutar"])
                x = kes(acikta(lambda q: q["is"] == o["f"]), x)
                cok = [k_ for k_ in pay if o["f"] in pay[k_] and len(pay[k_]) > 1]
                for k_ in cok:
                    y = min(x, pay[k_][o["f"]])
                    z = y - kes([q for q in kart_dilim(k_) if q["acik"] > 0], y)
                    pay[k_][o["f"]] -= z
                    x -= z
                if x > 0:
                    hedef = sorted((q for q in dilim if q["is"] == o["f"] or q["kart"] in cok), key=self.sira)
                    x = coz(hedef, x, s)
                    if x > 0:
                        serbest(s, "stok", x)
            elif t == "indirim":
                h = [q for q in kart_dilim(o["kart"]) if q["acik"] > 0]
                x = o["tutar"]
                if self.mut == 556:
                    serbest(s, "alacak", x)
                    ind[o["ad"]] = x
                    continue
                tk = [q for q in h if not q["p"]]
                if o["bolme"] == "son":
                    for q in tk[::-1]:
                        y = min(x, q["acik"])
                        q["acik"] -= y
                        q["tutar"] -= y
                        q["ind"] += y
                        x -= y
                else:
                    if self.mut == 555 and tk:
                        top = sum(q["acik"] for q in tk) - x
                        for j, q in enumerate(tk):
                            y = top // len(tk) if j < len(tk) - 1 else top - top // len(tk) * (len(tk) - 1)
                            q["ind"] += q["acik"] - y
                            q["tutar"] += y - q["acik"]
                            q["acik"] = y
                        x = 0
                    ac = list(tk)
                    while x > 0 and ac:
                        # payı kendi kalanından büyük çıkan taksit kalanı kadar küçülür; artan indirim öbür taksitlere eşit
                        pays = [x // len(ac)] * (len(ac) - 1) + [x - x // len(ac) * (len(ac) - 1)]
                        dolan = [q for q, y in zip(ac, pays) if y > q["acik"]]
                        for q, y in [(q, q["acik"]) for q in dolan] or list(zip(ac, pays)):
                            q["acik"] -= y
                            q["tutar"] -= y
                            q["ind"] += y
                            x -= y
                        ac = [q for q in ac if q["acik"] > 0]
                for q in h:
                    y = min(x, q["acik"])
                    q["acik"] -= y
                    q["tutar"] -= y
                    q["ind"] += y
                    x -= y
                ind[o["ad"]] = o["tutar"] - x
                if x > 0:
                    avans.append([s, "alacak", x])
            elif t == "plan":
                h = kart_dilim(o["kart"])
                if not h:
                    continue
                kaps = sorted(kp for q in h for kp in q["kap"])
                is_, f = h[0]["is"], borclar.get(h[0]["is"])
                v0 = f["tarih"] if f and f["plan"] else (next((q["v"] for q in h if q["p"]), None) or (f["vade"] if f else h[0]["v"]))
                P = sum(q["tutar"] for q in h if q["p"])
                tk = [[q["v"], q["tutar"], q["o"], q["ind"]] for q in h if not q["p"]]
                if o["ne"] == "taksit_azalt":
                    fazla = sum(x[1] for x in tk) - o["taksitli"]
                    P += fazla
                    for x in tk[::-1]:
                        y = min(x[1], fazla)
                        x[1] -= y
                        fazla -= y
                elif o["ne"] == "taksit_sil":
                    P += sum(x[1] for x in tk)
                    tk = []
                elif o["ne"] == "taksit_ekle":
                    tk.append([o["v"], o["x"], (s, 1), 0])
                    P -= o["x"]
                else:
                    D = P + sum(x[1] for x in tk)
                    tk = [[v, x, (s, j + 1), 0] for j, (v, x) in enumerate(o["items"])]
                    P = D - sum(x[1] for x in tk)
                if P < 0:
                    for x in tk:
                        y = min(-P, x[1])
                        x[1] -= y
                        P += y
                dilim[:] = [q for q in dilim if q["kart"] != o["kart"]]
                if P > 0:
                    dilim.append(yeni(is_, o["kart"], v0, (s, 0), P, True))
                for v, x, o_, i_ in tk:
                    dilim.append(dict(yeni(is_, o["kart"], v, o_, x), ind=i_))
                for kay, tur, x in kaps:
                    x = kapat([q for q in kart_dilim(o["kart"]) if q["acik"] > 0], kay, tur, x)
                    if x > 0:
                        avans.append([kay, tur, x])
        for q in dilim if self.mut == 557 else ():
            q["acik"] += q.pop("sil557", 0) + sum(kp[2] for kp in q["kap"] if kp[0] in {s_ for s_, _d in geri557})
            q["kap"] = [kp for kp in q["kap"] if kp[0] not in {s_ for s_, _d in geri557}]
        return {"dilim": dilim, "avans": avans, "ind": ind, "pay": pay, "borc": borclar, "olay": ol, "kuculen": kuculen, "kayan": kayan}


class Model:
    def __init__(self, senaryo, mut=0, kural=VARSAYILAN_KURAL):
        if senaryo.get("dil") not in DILLER:
            raise SystemExit("senaryo dili %s değil" % "/".join(DILLER))
        if kural not in KURALLAR:
            raise SystemExit("kural seti %s değil" % "/".join(KURALLAR))
        self.s = senaryo
        self.mut = mut
        # /3: kural seti — "2.4.6" (varsayılan; 2.4.5 + KS8–KS10), "2.4.5" (karşılaştırma) ya da "2.4.4" (--legacy: geçersiz /1 /2 senaryoları anahtarlar açık
        # sunucuda eski kurallarla). 2.4.5'in bütün kuralları 2.4.6'da sürer (kodda `self.kural != "2.4.4"`); 2.4.6 ekleri `self.k246` ile.
        self.kural = kural
        self.k246 = kural in ("2.4.6", "2.4.9", "2.5.0")  # 2.4.6 ekleri 2.4.9'da ve 2.5.0'da sürer
        self.k249 = kural in ("2.4.9", "2.5.0")           # C1 (KARARLAR.md §12) 2.5.0'da sürer
        self.k250 = kural == "2.5.0"                      # Ç5 (KARARLAR.md §13)
        self.c1_izlenen = set()    # 2.4.9: silme denenen / pasife alınan / geri yüklenen / Y2'de kalan cariler (kontrolde var, silinenlerde, silinebilir, pasif)
        self.fatura_sil_izlenen = set()  # 2.4.9: silinen / geri yüklenen taslak faturalar (kontrolde fatura:<ad>:var)
        self._ok_etiket = {}       # 2.4.9: kabul edilen adımın durum etiketi (adım id → (etiket, kural)); yoksa PLAN "adım kabul edilir"
        self.sus_kapali = []       # bakım 24 (§36 Y24-9 (v)): kapanmış karta Taksit Tahsilatı — kararda yok, iki dünya [(adım id, kart, cari)]
        self.sus_duz = []          # bakım 26 (§38 Y26-9) SK-50: iadesi olan faturanın Düzenle'si — kabulü kararda yok, iki dünya [(adım id, fatura, cari)]
        self._kc37 = {}            # bakım 38 (§50 Y38-1): kilitli dönemde bağlı POS tahsilatının ayrı kaleme dönmüş iadeleri {iade adım id: (cari, tahsilat tarihi)}
        self.sus78 = []            # bakım 56 (§68 Y56-22): S-258-78'in susan adımları
        self._s68 = 0              # bakım 56 (§68): yeniden yürütmenin yazım sırası
        self.d68 = Defter68(self)
        self._y53_alt = False      # bakım 53 (§65 Y53-7): yazılmış işaretli ödemenin ikinci okuması (yalnız karşılaştırma dünyası)
        self.supheliSilinen = {}   # bakım 54 (§66 Y54-5): Silinenler'deki şüpheli kayıtlar
        self.sus_dkm = []          # bakım 33 (§45 Y33-2 (ç) / Y33-3 / Y33-5): iki dünyalı SUS adımları [(adım id, cari, kod, neden metni)] — SK-61, SK-62, S-DKM2-3, şüpheli silme, şüpheli caride Mahsup Et
        self.sus_kart = []         # bakım 7 (§19 Y7-3) SK-18: kabulü iki okumada ayrışan elle Mevcut Borç kartı adımları [(adım id, kart, cari, kalem okuması, bakiye okuması)]
        self.sus_m2 = []           # bakım 30 (§42 Y30-1) SK-55: S-M2-1 payı iki okumada farklı [(şüpheliye alma adımı, cari, satır, (i), (ii))] — iki okuma dünyası (kos)
        self._m2_okuma = "ii"      # bakım 30: bu dünyanın S-M2-1 pay okuması ("ii" — aynı günün sırasındaki yeri; "i" — şüpheliye alma anı; yalnız SK-55 karşılaştırma dünyasında)
        self._m2_alt = False       # bakım 30: SK-55 karşılaştırma dünyası (yeniden dallanmaz)
        self.sus_k51 = []          # bakım 51 (§63 Y51-5): SUS'un sürdüğü kontroller [(kontrol id, tahsilat id, cari, kod, neden)]
        self._k51_susan = {}       # bakım 51: tahsilat id → (cari, kod, neden) — kilit konurken kurulur, kilit kalkınca boşalır
        self.sus_s145 = []         # bakım 16 (§27 Y16-4 / Y16-5): kabulü S155'in sınırında kalan adımlar [(adım id, cari, kod, neden)] (bakım 15'te SK-33 / SK-34)
        self._s168_sus = {}        # bakım 20 (§31 Y20-6): faturaya bağlı adımın şüpheli payı tanımsız → adım id → (cari, kod, neden) (_s145_adim iki dünyaya alır)
        self.sus_s118 = []         # bakım 17 (§28 Y17-2) SK-36: seçeneksiz, kartın kendi kalanının iki okumasının arasında kalan Taksit Tahsilatı [(adım id, kart, cari, K, K', tutar)] — bakım 18 (§29 Y18-1): artık DOLMAZ (SK-36 kalktı)
        self._sk63_kart = set()  # bakım 35 (§47 Y35-11): SK-63 sınıfında görülen kartlar
        self._aktar_ozet = []  # bakım 35: (aktar adımı, açtığı kartlar)
        self._durumsuz = []  # bakım 49 (§61 Y49-6): durumu girdide yazılı olmayan adımlar (Müşteri türünde Karşılığını Yaz)
        self._kc40_tetik = set()  # bakım 40 (§52 Y40-6): iki okuma dünyasını gerektiren olaylar (1.6 ADAYI etiketinin tetikleyicisi — bakım 41'de etiket KALKTI, iz kalır)
        self._kc41_sus = set()  # bakım 41 (§53 Y41-2 (c)): kendi kart tahsilatının bu bakımın alanı dışındaki kolları — (cari, neden) → carinin kuyruğu tanımsız
        self.sus_k42 = []  # bakım 42 (§54 Y42-2 (b)) KS42-1: kapsayan kartın kilitli iadeli sınıfında iki sınırın arasındaki Taksit Tahsilatı [(adım id, kart, cari, K1, K2, tutar)] — iki dünya
        self._iz15 = defaultdict(set)  # bakım 15 izi (sonucu değiştirmez; G3 sınıflaması): cari → {"s136", "s139", "s140", "s140sus", "s145ret", "s145sus", "s149", "s141", "s143", "s144", "s151", "sk32", "sk30", "s155ret", "s155sus", "s158"} (bakım 16) + {"s159", "s118ret", "s118sus", "s154", "s162", "sk37", "s163"} (bakım 17) + {"s165", "s118okuma", "s166"} (bakım 18; "sk37" → "s166")
        self._s149_k = {}          # bakım 19 (§30 Y19-5 (3)): kontrol → takvim kalemi S149 = C ile SUS olan cariler
        self._artik = {}           # öz denetim izi: tarafın dağıtılmamış havuzu (son hesap)
        self._iz = {}              # 2.4.6 etiket izi (ks8_sinif): bağsız kapatıcı kaynağı sayısı, iadenin kapattığı kalem sayısı (son saf geçiş)
        self._onbellek = {}        # kuyruk hesap önbelleği — her durum değiştiren adımdan önce boşalır (kos); kontrol adımı ve kos sonrası okumalar aynı durumu görür
        self.v3 = senaryo.get("dil") == DIL
        acik_hepsi = kural == "2.4.4"
        # K1 + K4.1 (BAŞ MİMAR 24.10.2026): config.legacyCasePayments / legacyTableTransfer / legacyTableDues — ürün varsayılanı KAPALI; --legacy'de üçü AÇIK
        self.anahtar = {"legacyCasePayments": acik_hepsi, "legacyTableTransfer": acik_hepsi, "legacyTableDues": acik_hepsi}
        if not acik_hepsi:
            self.anahtar.update({k: bool(v) for k, v in (senaryo.get("anahtar") or {}).items()})
        self.hareketler = {}       # /3: ad -> {cari, tur: acilis|borc|alacak|tahsilat|odeme, tutar, tarih, seq, vade, beklenen, aktif, gonderilen}
        self.odemeler = {}         # /3: adım id -> {cari, tutar, tarih, seq, fatura, aktif} (kind out)
        self.kayitOdeme = {}       # /3: kayıt tahsilatı adım id -> {kayit, tutar, tarih, aktif}
        self.yedekler = {}         # /3: yedek adı -> durum kopyası
        self.kapaticilar = {}      # /3 KS7: adım id -> {cari, tur: stok_iade|degersiz|alis_iade, tutar, tarih, seq, aktif} (bağsız kapatıcılar)
        self.supheliler = {}       # /3 KS7: şüpheli kaydı adı -> {cari, tutar, tarih, kalan}
        SOZ_ONEK[0] = mut == 62
        SOZ_DAR[0] = mut == 64
        SOZ_TAM_TAAHHUT[0] = mut == 65
        SOZ_YALNIZ_TUTAR[0] = mut == 66
        SOZ_UCRET[0] = mut if mut in (67, 68, 69, 70, 71, 72) else 0
        self.bugun = senaryo["bugun"]
        self.seq = 0
        self.cariler = {}          # takma ad -> {tur, isim, kayit, acilis}
        self.borclar = defaultdict(int)
        self.tahsilatlar = {}      # adım id -> {cari, tutar, tarih, seq, fatura, kart, aktif}
        self.faturalar = {}        # takma ad -> {cari, tutar, tarih, seq, tur, durum, taksitli, asil}
        self.evraklar = {}         # takma ad -> {cari, tur, tutar, tarih, seq, fatura, durum, ciroCari, kendi}
        self.kayitlar = {}         # kayıt no -> {sekmeler:[..], tur, isim, items:[(tarih, tutar)], kalan}
        self.kartlar = {}          # kayıt no -> {cari, toplam, mevcut, tasinan:[ids], aktar, aktif}
        self.aktarimlar = {}       # takma ad -> {kartlar:[no]}
        self.kayitTahsilat = defaultdict(int)
        self.kasa = 0
        self.kasa_hareket = []     # /2 B4: (tarih, giriş kuruş, çıkış kuruş) — yalnız NAKİT (MM6 "bütün kaynaklar")
        self.sekmeler = []         # /2 B3: yüklenen tablonun sekmeleri (sırasıyla) — satırlar (dosya no, hücreler) yazım sırasıyla (K1)
        self.kullanicilar = {}     # /2 B5b (K5): Kasa görme yetkisi kaldırılmış kullanıcılar
        self.nt_isaretli = None    # /2 B5: programın işaretli Nihai Tüketici carisi (takma ad)
        self.nt_sayac = 0
        self.mizanBilinir = True
        self.etiketCari = defaultdict(set)   # cari -> açık/kart denetiminin etiketini AJAN'a düşüren nedenler
        self.out = {}
        self.belirsiz = []
        self.belirsiz_adlar = set()
        self.bag_kopan_adlar = set()
        self.kayip_dosya = {}  # N1: tablodan kalkan Dosya No → kalan kayıt tahsilatı (dosya numarası geri gelirse bağ yeniden görünür)  # N3: bağı hiçbir yere taşınmayan kişiler — rapordaki tahsilatları (0 dahil) denetlenir  # bağ sürekliliği: eşleşmeyen bağlı verinin yeri kuralda yok → bu adlı kişilerin borç/alacak denetimi yapılmaz

    # ───────────────────────── yardımcılar
    def yeni_seq(self):
        self.seq += 1
        return self.seq

    def d(self, anahtar, deger, etiket, kural):
        self.out[anahtar] = {"b": deger, "e": etiket, "k": kural}

    def cari_bul_kayit(self, no):
        for ad, c in self.cariler.items():
            if c.get("kayit") == no and not c.get("silindi"):
                return ad
        return None

    def faturali(self, cari):
        return any(f["cari"] == cari and f["durum"] == "kesildi" for f in self.faturalar.values())

    def bakiye(self, cari):
        c = self.cariler[cari]
        b = c["acilis"] if c.get("acilisYon", "borc") == "borc" else -c["acilis"]
        for h in self.hareketler.values():  # /3: elle Borç (+) / Alacak (−); açılış yukarıda; tahsilat aşağıda (tahsilatlar)
            if h["cari"] == cari and h["aktif"]:
                b += h["tutar"] if h["tur"] == "borc" else -h["tutar"] if h["tur"] == "alacak" else 0
        for o in self.odemeler.values():  # /3: cariye ödeme (kind out) borç tarafını kapatır → bakiye artar
            if o["aktif"] and o["cari"] == cari:
                b += o["tutar"]
        for x in self.kapaticilar.values():  # /3 KS7: satış iadesi / değersiz alacak cari alacağı (−), alış iadesi cari borcu (+); şüpheliye alma bakiyeyi DEĞİŞTİRMEZ
            if x["aktif"] and x["cari"] == cari:
                b += x["tutar"] if x["tur"] in ("alis_iade", "stok_satis") else -x["tutar"]
        for f in self.faturalar.values():
            if f["cari"] != cari or f["durum"] != "kesildi":
                continue
            if f["tur"] == "satis":
                b += f["tutar"]
            elif f["tur"] in ("iade", "alis"):
                b -= f["tutar"]
                b += f.get("geri", 0)  # iadenin kendi geri ödemesi (geri nakit — R1 düzeni): müşteriye ödenen iade bedeli alacağı geri getirir
        for k in self.kartlar.values():
            if k["aktif"] and k["cari"] == cari and not k["mevcut"]:
                b += k["toplam"]
        for t in self.tahsilatlar.values():
            if t["aktif"] and t["cari"] == cari:
                b -= t["tutar"]
        for e in self.evraklar.values():
            if e["durum"] == "silindi":
                continue
            if e["cari"] == cari:
                b -= e["tutar"]
                if e["durum"] == "karsiliksiz":
                    b += e["tutar"]
            if e["durum"] == "ciro" and e["ciroCari"] == cari:
                b += e["tutar"]
            if e["durum"] == "karsiliksiz" and e.get("karsiliksizCari") == cari:
                b += e["tutar"]  # 2.5.0 C14.3 (S66 A): carisiz evrakın karşılıksızında seçilen cari borçlanır
        return b

    def taksit_disi(self, cari):
        return [t for t in sorted(self.tahsilatlar.values(), key=lambda x: (x["tarih"], x["seq"]))
                if t["aktif"] and t["cari"] == cari and t["kart"] is None and t["fatura"] is None]

    # ───────────────────────── fatura açıkları (§7 + UX18) ve /3 S1 tek yükümlülük kuyruğu
    def _sira_anahtari(self, tarih, seq, vade=None):
        """S1: kayıt tarihine, aynı tarihte yazım sırasına göre (Vade / Beklenen Ödeme Tarihi sırayı DEĞİŞTİRMEZ). Mutant 75: vadeye göre; 76: yazım sırası ters."""
        t = (vade or tarih) if self.mut == 75 else tarih
        return (t, -seq if self.mut == 76 else seq)

    def kuyruk(self, cari):
        """S1 ([KULLANICI 5 dk yetkisi] + BAŞ MİMAR KARARI 24.10.2026; PLAN §8.10 "Otomatik (En Eski)", §4.3/2 "en eski yükümlülük"): carinin ALACAK tarafı
        (carinin borçları) tek kuyrukta — taksitsiz satış faturası, elle Borç, borç yönlü Açılış Bakiyesi — kayıt tarihine, aynı tarihte yazım sırasına göre. Bağlı ödemeler
        (faturaya bağlı tahsilat / evrak, faturanın kendi evrakı) yalnız kendi kalemini kapatır ([AJAN] fazlası havuza); bağsız ödemeler (tahsilat, çek/senet, iade artanı)
        en eskiden dağıtılır. Karşılıksız evrak hiçbir şeyi kapatmaz (B2.2). Elle kayıt yoksa sonuç /1–/2 kâhininin fatura açığıyla AYNI (faturaların bugünkü kapaması
        DEĞİŞMEZ). 2.4.6 KS8: müşteriye iade kaleminin Ödeme ile GERİ ÖDENEN kısmı kapatıcı değildir (_geri_odemeler: K-b + KS8.1). Dönüş: anahtar (fatura adı / iade adı /
        hareket adı) → kalan (kuruş)."""
        self._s266_kur(cari)
        a = ("k", cari)
        if a not in self._onbellek:
            if self.k246:
                G, _, _, nB, _, _ = self._geri_odemeler(cari)
                self._onbellek[a] = self._alacak_tarafi(cari, G, nB)[0]
            else:
                self._onbellek[a] = self._alacak_tarafi(cari, {}, None)[0]
            if self.k250:
                self._onbellek[("t250", cari)] = self._son250  # C13.4: son (G, nB ile) hesabın kart ödenenleri, kuyruk kalanları, tanımsızlık nedenleri
        return dict(self._onbellek[a])

    def kuyruk_borc(self, cari):
        """S1 BORÇ tarafı (simetrik; carinin alacakları): alış faturası, elle Alacak, alacak yönlü Açılış Bakiyesi — aynı sıra. Bağlı ödeme (faturaya bağlı kind out)
        kendi faturasını, bağsız ödeme ve cariye ciro edilen evrak [YAYGIN] en eskiden kapatır. 2.4.6: müşteriye iade kalemlerinin geri ödemesi bu tarafta (KS8, K-b + KS8.1)
        ve alış iadesinin geri tahsil edilen kısmı ödeme değildir (KS9 simetri). Mutant 101: elle Alacak / açılış kuyruğa girmez."""
        self._s266_kur(cari)
        a = ("b", cari)
        if a not in self._onbellek:
            if self.k246:
                _, Gp, nA, _, _, _ = self._geri_odemeler(cari)
                self._onbellek[a] = self._borc_tarafi(cari, Gp, nA)[0]
            else:
                self._onbellek[a] = self._borc_tarafi(cari, {}, None)[0]
            if self.k250:
                self._onbellek[("b250", cari)] = self._son250b  # C16.3: son (Gp, nA ile) hesabın verilen avans satırları
                self._onbellek[("s266kap", cari)] = getattr(self, "_son266b", {})  # bakım 29 (§41): Ödeme başına alınan avanstan kapanan
        return dict(self._onbellek[a])

    # ───────────────────────── 2.5.0 bakım 29 (KARARLAR.md §41): S266 = A — S104 yalın olmayan (KS8 / şüpheli / değersiz) caride
    @staticmethod
    def _s266_para(j):
        """Y29-1: alacak tarafının PARA kaynağı (alınan avans olabilen) — tahsilat, alınan evrak, bağ fazlası; faturasız iade / Değersiz / iade faturası artanı / Düzenle fazlası / kart fazlası DEĞİL."""
        return not j.startswith(("kap:", "iade:", "avans234:", "duzfazla:", "kartfazla:")) and (j.startswith(("evrak:", "bagfazla:")) or ":" not in j)

    def _s266_alan(self, cari):
        """Y29-1: S266 alanı — yalın olmayan, nedeni şüpheli / değersiz ya da KS8; bağsız borç yönlü ödeme kaynağı (Ödeme / ciro) ve alacak tarafında para kaynağı var. Mutant 362: alan yok."""
        if not self.k250 or self.mut == 362 or self._net_uygun(cari)[0]:
            return False
        if self._net_uygun(cari)[1] not in ("şüpheli / değersiz alacak", "iade geri ödemesi etkileşimi (KS8)"):
            return False
        odeme = any(o["aktif"] and o["cari"] == cari for o in self.odemeler.values()) or any(e["durum"] == "ciro" and e["ciroCari"] == cari for e in self.evraklar.values())
        para = any(t["aktif"] and t["cari"] == cari for t in self.tahsilatlar.values()) or any(
            e["cari"] == cari and e["durum"] not in ("silindi", "karsiliksiz") for e in self.evraklar.values())
        return odeme and para

    def _s266_temiz(self, cari):
        for k_ in ("k", "b", "g", "t250", "b250", "s266kap"):
            self._onbellek.pop((k_, cari), None)

    def _s266_kos(self, cari, st):
        """Durum st ile carinin iki tarafını baştan hesaplar; dönüş (Ödeme anları ve tavanları, alınan avanstan kapananlar, özet)."""
        self._onbellek[("s266", cari)] = st
        self._s266_temiz(cari)
        self.kuyruk(cari)
        self.kuyruk_borc(cari)
        t = self._onbellek[("t250", cari)]
        G, Gp = self._geri_odemeler(cari)[:2]
        kap = self._onbellek.get(("s266kap", cari), {})
        ozet = (dict(G), dict(Gp), dict(self._onbellek[("k", cari)]), dict(self._onbellek[("b", cari)]), tuple(self._onbellek[("b250", cari)]),
                {q: dict(v) for q, v in kap.items()})
        return t.get("s266anlik", {}), {q: dict(v) for q, v in kap.items()}, ozet

    def _s266_kur(self, cari):
        """Bakım 29 (§41 Y29-2 / Y29-3) [S266 = A — KULLANICI KURALIYLA ÖNERİ UYGULANDI]: S266 alanındaki caride iki tarafın tutarlı zaman çizelgesi — alacak tarafının Ödeme anlarındaki açık para
        kaynakları (tavan) ile borç tarafının bu kaynaklardan kapattığı (alacak tarafında Ödeme anında düşülür) kararlı olana dek yeniden hesaplanır. Okuma (a) 'iade önce, fazlası avansa' ve (b) 'avans
        alacak yönlü kalemlerle tek vade sırasında'; alacak yönlü kalem yoksa (a); varsa ikisi aynıysa ya da iade geri ödemesi (G) aynıysa (b), değilse SUS (SK-54). Mutantlar 363 (hep (a) — önce
        yükümlülük), 364 (SK-54 SUS yok — (b))."""
        a = ("s266", cari)
        if a in self._onbellek:
            return
        if not self._s266_alan(cari):
            self._onbellek[a] = None
            return
        oden = [(o["tarih"], (o["seq"], 0), on) for on, o in self.odemeler.items() if o["aktif"] and o["cari"] == cari]
        oden += [(e.get("ciroTarih", e["tarih"]), (e.get("ciroSeq", e["seq"]), 0), "ciro:" + en) for en, e in self.evraklar.items() if e["durum"] == "ciro" and e["ciroCari"] == cari]
        # borç tarafında Ödeme'nin bağ / geri ödeme fazlası da 'o' kaynağıdır (aynı an — kaynağın adıyla)
        anlar = []
        for d_, s_, q in sorted(oden):
            anlar += [(d_, s_, q), (d_, s_, "bagfazla:" + q), (d_, s_, "gerifazla:" + q)]
        temel = {"kip": "temel", "anlar": anlar, "emis": {}, "cap": {}, "parca": {}}
        anlik, _k, ozet0 = self._s266_kos(cari, temel)
        sonuc = {}
        for kip in ("b", "a"):
            st = {"kip": kip, "anlar": anlar, "emis": {}, "cap": anlik, "parca": {}}
            kararli = False
            for _ in range(12):
                st["parca"] = self._s266_parcalar(cari, st["cap"])
                cap_, kap_, ozet_ = self._s266_kos(cari, st)
                # bu geçişin alacak tarafı st['emis'] ile koştu; borç tarafı st['cap'] ile — ikisi de değişmediyse kararlı
                if kap_ == st["emis"] and cap_ == st["cap"]:
                    kararli = True
                    break
                st = dict(st, emis=kap_, cap=cap_)
            sonuc[kip] = (st, ozet_, kararli)
        alacak_kalem = any(h["cari"] == cari and h["aktif"] and (h["tur"] == "alacak" or (h["tur"] == "acilis" and h["yon"] == "alacak")) for h in self.hareketler.values()) or any(
            f["cari"] == cari and f["durum"] == "kesildi" and f["tur"] == "alis" for f in self.faturalar.values())
        sb, sa = sonuc["b"], sonuc["a"]
        neden = None
        if not sb[2] or not sa[2]:
            sec, neden = sb, "S266: alınan avans ↔ Ödeme zaman çizelgesi kararlı değil (iki tarafın birbirini beslemesi — kâhinin sınırı, §41 Y29-2)"
        elif not sb[1][5] and not sa[1][5]:
            sec = None  # Ödeme hiçbir anda açık alınan avansla karşılaşmadı — S266 hiçbir şeyi değiştirmez (bugünkü kural)
        elif not alacak_kalem or self.mut == 363:
            sec = sb  # Y29-3 (a); mutant 363: hep önce yükümlülük
        elif sb[1] == sa[1] or sb[1][0] == sa[1][0] or self.mut == 364:
            sec = sa  # Y29-3 (b): iade geri ödemesi (G) iki okumada aynı; mutant 364: SK-54 SUS yok
        else:
            sec, neden = sb, ("S266: avans ↔ iade notu / KS8.1 ikinci aşama sırası iade geri ödemesini değiştiriyor (iade başına geri ödenen %s ↔ %s) — kararda yok — KULLANICIYA SORULMALI SK-54 (§41 Y29-3 (b))"
                              % (json.dumps(sb[1][0], sort_keys=True), json.dumps(sa[1][0], sort_keys=True)))
        if sec is None:
            self._onbellek[a] = None
            self._s266_temiz(cari)
            return
        self._s266_kos(cari, sec[0])
        self._iz15[cari].add("s266" if neden is None else "sk54")
        if neden:
            self._onbellek[("t250", cari)]["neden"].add(neden)

    def _s265(self, cari):
        """Bakım 29 (§41 Y29-6) [KULLANICI S265 = C — BİLİNEN SINIR]: tedarikçi carisi + etkin faturasız Alış İadesi + etkin bağsız tahsilat (KS9 geri tahsilatı) + açık alış iadesi (geri tahsil
        edilmemiş kısmı > 0) + aynı GÜN etkin stok satışı ile etkin Alış İadesi — dördü birlikte: alış faturalarının açığı / gösterilen açığı SUS. Dönüş neden ya da None. Mutantlar 365 (susma taşar —
        yalnız Alış İadesi + bağsız tahsilat yeter), 366 (SUS yok)."""
        if not self.k250 or self.mut == 366:
            return None
        ai = [(xn, x) for xn, x in self.kapaticilar.items() if x["aktif"] and x["cari"] == cari and x["tur"] == "alis_iade"]
        bagsiz_t = any(t["aktif"] and t["cari"] == cari and not t["fatura"] and t["kart"] is None for t in self.tahsilatlar.values())
        if not ai or not bagsiz_t:
            return None
        if self.mut != 365:
            if self.cariler[cari].get("tur") != "tedarikci":
                return None
            Gp = self._geri_odemeler(cari)[1]
            if not any(x["tutar"] - Gp.get(xn, 0) > 0 for xn, x in ai):
                return None
            stok_gun = {y["tarih"] for y in self.kapaticilar.values() if y["aktif"] and y["cari"] == cari and y["tur"] == "stok_satis"}
            if not any(x["tarih"] in stok_gun for _xn, x in ai):
                return None
        self._iz15[cari].add("s265")
        return ("alış faturalarının açığı tanımsız (2.5.0 §41 Y29-6): tedarikçiden bağsız geri tahsilat + açık alış iadesi + aynı gün stok satışı ile alış iadesi — BİLİNEN SINIR (kullanıcı kararı"
                " S265 = C) S265")

    def _s266_sira(self, cari, j):
        if j in self.tahsilatlar:
            return (self.tahsilatlar[j]["seq"], 0)
        if j.startswith("evrak:"):
            return (self.evraklar[j[6:]]["seq"], 0)
        if j.startswith("bagfazla:"):
            return self._s266_sira(cari, j[9:])
        return (0, 0)

    def _s266_parcalar(self, cari, cap):
        """Alınan avans parçaları: Ödeme anlarından en az birinde açık olan para kaynağı — (gün, yazım sırası, üst sınır = anlardaki en büyük açık tutar)."""
        out = {}
        for c_ in cap.values():
            for j, x in c_.items():
                g_ = self._s266_gun(j)
                out[j] = (g_, self._s266_sira(cari, j), max(x, out.get(j, (0, 0, 0))[2]))
        return out

    def _s266_gun(self, j):
        if j in self.tahsilatlar:
            return self.tahsilatlar[j]["tarih"]
        if j.startswith("evrak:"):
            return self.evraklar[j[6:]]["tarih"]
        if j.startswith("bagfazla:"):
            return self._s266_gun(j[9:])
        return self.bugun

    def _geri_odemeler(self, cari):
        """2.4.6 KS8 + KS9 simetri (25.10 ~15:30 BAŞ MİMAR düzeltmesi: KS8.3 GERİ ALINDI — kaynak yazılı kararlar K-b, KS8.1, KS8.2, K-a, K-c). Dönüş (G, Gp, nA, nB, izA, izB):
        G = müşteriye iade kaleminin (fatura iadesi — kendi geri ödemesi düşülmüş — ve faturasız stok Satış İadesi) cari "Ödeme" ile GERİ ÖDENEN kısmı (borç tarafında,
        _borc_tarafi); Gp = faturasız Alış İadesi (preturn) kaleminin tedarikçiden "Tahsilat" ile GERİ ALINAN kısmı (alacak tarafında, _alacak_tarafi); nA / nB = iadelerin
        geri ödemesiz hesapta (G = Gp = {}) kapatmadan artan AÇIK notları; izA / izB = etiket izleri (ks8_sinif). Kural (iki taraf simetrik): bağsız para önce K-b tek FIFO'su —
        karşı taraftaki yükümlülükler ve açık iade notları (iade kendi tarihinde), kayıt tarihi + yazım sırası; ARTANI (KS8.1) alacağı bir borcu kapatmış iadenin geri ödemesi,
        en eski iade önce, üst sınır iadenin geri ödeme dışında kapattığı tutar (kapattığı açık yeniden açılır); fazlası avans (K-a); tarih koşulu yok (KS8.2). İki taraf birbirini
        besler yalnız AYNI caride iki yönde iade varsa (K9.1 BİLİNEN SINIR — etiket YAYGIN): sabit sıra notlar → Gp(G'siz) → G → Gp."""
        self._s266_kur(cari)
        a = ("g", cari)
        if a not in self._onbellek:
            nA = self._alacak_tarafi(cari, {}, None)[2]
            izA = dict(self._iz.get(("a", cari), {}))
            nB = self._borc_tarafi(cari, {}, None)[2]
            izB = dict(self._iz.get(("b", cari), {}))
            Gp0 = self._alacak_tarafi(cari, {}, nB)[1]
            G = self._borc_tarafi(cari, Gp0, nA)[1]
            Gp = self._alacak_tarafi(cari, G, nB)[1]
            self._onbellek[a] = (G, Gp, nA, nB, izA, izB)
        return self._onbellek[a]

    def _iade_kalemleri(self, cari):
        """KS8: müşteriye iade kalemleri — geri ödenebilir tutarlarıyla: fatura iadesi (tutar − kendi geri ödemesi; R1 düzeni) ve faturasız stok Satış İadesi. [(sıra, ad, tutar)]."""
        out = []
        for ad, f in self.faturalar.items():
            if f["cari"] == cari and f["durum"] == "kesildi" and f["tur"] == "iade":
                kalan = f["tutar"] - (0 if self.mut == 134 else f.get("geri", 0))
                if kalan > 0:
                    out.append((self._sira_anahtari(f["tarih"], f["seq"]), ad, kalan))
        for xn, x in self.kapaticilar.items():
            if x["aktif"] and x["cari"] == cari and x["tur"] == "stok_iade":
                out.append((self._sira_anahtari(x["tarih"], x["seq"]), xn, x["tutar"]))
        return out

    def _kb_sirasi(self, oge, R):
        """2.4.6 K-b + KS8.1 adım sırası (iki taraf aynı): [(tür, ad)] — "n" karşı taraf yükümlülüğü (oge), "a" iadenin AÇIK notu, "k" iadenin kapatıcı kısmı (geri ödemesi).
        Birinci aşama (K-b [KULLANICI 5 dk yetkisi]): yükümlülükler ve açık notlar TEK FIFO'da — kayıt tarihi, aynı tarihte yazım sırası (ders 31; olay sınıfı sırası kararda
        yok); iade kendi tarihinde. İkinci aşama (KS8.1 [BAŞ MİMAR]): artan para kapatıcı kısımlara, en eski iade önce. Mutantlar: 133 eski KS8.3 okuması (önce iadeler: açık
        notlar, kapatıcı kısımlar, sonra yükümlülükler); 137 ikinci aşama yok (B2); 143 ikinci aşama en yeni iade önce; 9 ters (142 çağıranda: iadenin tamamı açık not)."""
        if self.mut == 133:
            return [("a", ad) for _, ad, _ in R] + [("k", ad) for _, ad, _ in R] + [("n", ad) for _, ad, _ in oge]
        bir = [(tur, ad) for _, tur, ad in sorted([(s_, "n", ad) for s_, ad, _ in oge] + [(s_, "a", ad) for s_, ad, _ in R])]
        iki = [] if self.mut == 137 else [("k", ad) for _, ad, _ in R]
        if self.mut == 143:
            iki.reverse()
        adim = bir + iki
        if self.mut == 9:
            adim.reverse()
        return adim

    def _iade_parcalari(self, R, notlar):
        """R kalemlerini açık not ve kapatıcı kısım olarak böler (KS8.1). Mutant 142: önceki §9 okuması — iadenin TAMAMI kendi tarihinde K-b FIFO'sunda (artan koşulu yok)."""
        if self.mut == 142:
            return {ad: t for _, ad, t in R}, {ad: 0 for _, ad, _ in R}
        acik = {ad: min(t, notlar.get(ad, 0)) for _, ad, t in R}
        return acik, {ad: t - acik[ad] for _, ad, t in R}

    def _alacak_tarafi(self, cari, G, nB):
        """Alacak tarafı kuyruğu. G: müşteriye iade kalemlerinin geri ödenen kısmı (KS8; 2.4.5'te {}). nB: alış iadesi kalemlerinin borç tarafındaki AÇIK notları; None →
        alış iadesinin geri tahsilatı hesaplanmaz (saf geçiş; 2.4.5'te hep). Dönüş (açıklar, Gp, nA) — Gp: alış iadesi kaleminin Tahsilat ile geri alınan kısmı (KS9 simetri,
        K-b + KS8.1; yalnız 2.4.6); nA: müşteriye iade kalemlerinin bu taraftaki AÇIK notu (kapatmadan artan; G = {} geçişinde kullanılır)."""
        if self.k250:
            return self._alacak_tarafi_250(cari, G, nB)
        oge = [(self._sira_anahtari(f["tarih"], f["seq"]), ad, f["tutar"]) for ad, f in self.faturalar.items()
               if f["cari"] == cari and f["durum"] == "kesildi" and f["tur"] == "satis" and not f["taksitli"]]
        fatura_anahtar = {ad for _, ad, _ in oge}
        if self.mut != 73:
            for hn, h in self.hareketler.items():
                if h["cari"] != cari or not h["aktif"]:
                    continue
                if h["tur"] == "borc" or (h["tur"] == "acilis" and h["yon"] == "borc" and self.mut != 74):
                    oge.append((self._sira_anahtari(h["tarih"], h["seq"], h.get("vade") or None), hn, h["tutar"]))
        # KS7.1 [BAŞ MİMAR; 2.0.17 kuralı "SATIŞ faturası, elle Borç, stoktan satış ödeme değildir"]: stok formundan açık hesap çıkışı (iade nedeni yok, "Stok satışı") —
        # tedarikçiye de olsa — carinin YÜKÜMLÜLÜĞÜDÜR (alacak tarafı kuyruğunda); mutant 118: alış iadesi gibi bağsız ödeme sayılır
        for xn, x in self.kapaticilar.items():
            if x["aktif"] and x["cari"] == cari and x["tur"] == "stok_satis" and self.mut != 118:
                oge.append((self._sira_anahtari(x["tarih"], x["seq"]), xn, x["tutar"]))
        oge.sort()
        # KS9 simetri (2.4.6; K-c [KULLANICI 5 dk] "tedarikçinin Tahsilat ile geri ödemesi alış iadesine bağlanır" + K-b + KS8.1 [BAŞ MİMAR], müşteri tarafının aynası):
        # faturasız Alış İadesi (preturn) tedarikçinin bize borcudur; tedarikçinin bağsız Tahsilat'ı önce K-b FIFO'sunda (alacak tarafı yükümlülükleri + alış iadesinin AÇIK
        # notu), artanı kapatıcı alış iadesinin geri tahsilatı (kapattığı alış faturası / Alacak yeniden açılır). Mutant 135: bağ yok (Tahsilat ödeme sayılmaz).
        R = sorted((self._sira_anahtari(x["tarih"], x["seq"]), xn, x["tutar"]) for xn, x in self.kapaticilar.items()
                   if nB is not None and self.k246 and self.mut != 135 and x["aktif"] and x["cari"] == cari and x["tur"] == "alis_iade")
        notR, netR = self._iade_parcalari(R, nB or {})
        odenen = defaultdict(int)
        sira = [ad for _, ad, _ in oge]
        acik = {ad: t for _, ad, t in oge}
        bagli = defaultdict(int)
        havuz_t = 0   # bağsız tahsilat (2.4.6: alış iadesinin geri tahsilatı olabilir)
        havuz_d = 0   # öbür bağsız kapatıcılar (stok iadesi, değersiz, bağlı fazlası; 2.4.5'te evrak da)
        kaynak = 0    # etiket izi: bağsız kapatıcı kaynağı sayısı
        for t in self.tahsilatlar.values():
            if t["cari"] != cari or t["kart"] is not None:
                continue
            if not t["aktif"] and not (self.mut == 78 and t.get("silindi")):
                continue
            if t["fatura"] and t["fatura"] in fatura_anahtar and self.mut != 77:
                bagli[t["fatura"]] += t["tutar"]
            else:
                havuz_t += t["tutar"]
                kaynak += 1
        for ad, e in self.evraklar.items():
            if e["cari"] != cari or e["durum"] in ("silindi",):
                continue
            if e["durum"] == "karsiliksiz" and self.mut != 7:
                continue
            f = e["fatura"]
            if f and f in fatura_anahtar:
                bagli[f] += e["tutar"]
            elif f and f in self.faturalar and self.faturalar[f]["durum"] == "iptal" and self.mut == 8:
                continue
            elif self.k246 and self.mut != 138:
                havuz_t += e["tutar"]  # K-e simetrisi [YAYGIN]: tedarikçiden alınan bağsız evrak da alış iadesinin geri ödemesi olabilir (bağsız tahsilat gibi)
                kaynak += 1
            else:
                havuz_d += e["tutar"]
                kaynak += 1
        # KS7 [BAŞ MİMAR] (a) faturasız stok Satış İadesi ve (b) Değersiz Alacak Yaz = BAĞSIZ kapatıcı (en eskiden; faturalar dahil tek kuyruk — (d));
        # Şüpheli Alacağa Al kapatıcı DEĞİL (bakiye değişmez). Mutant 114: satış iadesi kapatmaz; 115: değersiz kapatmaz; 116: şüpheliye alma da kapatır.
        # 2.4.6 KS8 [BAŞ MİMAR, madde 9 / DB1]: stok iadesinin Ödeme ile GERİ ÖDENEN kısmı kapatıcı DEĞİLDİR (yalnız geri ödenmeyen kısım kapatır).
        stok = []
        for xn, x in self.kapaticilar.items():
            if x["aktif"] and x["cari"] == cari and x["tur"] in ("stok_iade", "degersiz"):
                if (x["tur"] == "stok_iade" and self.mut == 114) or (x["tur"] == "degersiz" and self.mut == 115):
                    continue
                net = x["tutar"] - (G.get(xn, 0) if x["tur"] == "stok_iade" else 0)
                havuz_d += net
                kaynak += 1
                if x["tur"] == "stok_iade":
                    stok.append((self._sira_anahtari(x["tarih"], x["seq"]), xn, net))
        if self.mut == 116:
            havuz_d += sum(sp["tutar"] for sp in self.supheliler.values() if sp["cari"] == cari)
        for ad in sira:
            if ad not in fatura_anahtar:
                continue
            kapanan = min(acik[ad], bagli[ad])
            acik[ad] -= kapanan
            if self.mut != 6:
                havuz_d += bagli[ad] - kapanan
                kaynak += 1 if bagli[ad] > kapanan else 0
        # satıştan iade (§7 kural 5–6): asıl faturanın açığından düşer, artanı kuyruğun en eskisine. Geri ödenen kısım (kendi geri ödemesi — R1 / K1 İADE KAPANIŞI
        # "geri ödenen iade asıl faturaya düşmez"; 2.4.6 KS8: cari "Ödeme" ile geri ödenen) hiçbir şeye düşülmez.
        iadeler = sorted([(f["tarih"], f["seq"], ad) for ad, f in self.faturalar.items()
                          if f["cari"] == cari and f["durum"] == "kesildi" and f["tur"] == "iade"])
        if self.mut == 9:
            sira = list(reversed(sira))
        kapanan_say = {}
        for _, _, iad in iadeler:
            i = self.faturalar[iad]
            artan = max(0, i["tutar"] - (0 if self.mut == 134 else i.get("geri", 0)) - (0 if self.mut == 130 else G.get(iad, 0)))
            kaynak += 1
            say = 0
            if i["asil"] in acik:
                d = min(acik[i["asil"]], artan)
                acik[i["asil"]] -= d
                artan -= d
                say += d > 0
            for ad in sira:
                d = min(acik[ad], artan)
                acik[ad] -= d
                artan -= d
                say += d > 0
            acik[iad] = artan
            kapanan_say[iad] = say
        havuz_say = 0
        for tur, ad in self._kb_sirasi(oge, R):
            if tur == "n":
                d = min(acik[ad], havuz_d)
                acik[ad] -= d
                havuz_d -= d
                havuz_say += d > 0
                d = min(acik[ad], havuz_t)
                acik[ad] -= d
                havuz_t -= d
            else:
                parca = notR if tur == "a" else netR
                d = min(parca[ad], havuz_t)
                parca[ad] -= d
                havuz_t -= d
                odenen[ad] += d
        for ad, f in self.faturalar.items():
            if f["cari"] == cari and f["durum"] == "kesildi" and f["tur"] == "satis" and f["taksitli"]:
                acik[ad] = f["tutar"]
        Gp = {ad: odenen[ad] for _, ad, _ in R}
        # nA (müşteriye iade AÇIK notları): fatura iadesinin artanı; stok iadesinde d havuzunun artanı — en yeni stok iadesine önce (havuz en eskiden kapatır)
        nA = {iad: acik[iad] for _, _, iad in iadeler}
        kalan_d = havuz_d
        for _, xn, net in sorted(stok, reverse=True):
            nA[xn] = min(net, kalan_d)
            kalan_d -= nA[xn]
        self._artik[("a", cari)] = havuz_t + havuz_d  # öz denetim izi (dağıtılmamış giriş) — kâhinin çıktısına girmez
        self._iz[("a", cari)] = {"kaynak": kaynak, "kapanan": dict(kapanan_say, **{xn: havuz_say for _, xn, _ in stok})}
        return acik, Gp, nA

    def _borc_tarafi(self, cari, Gp, nA):
        """Borç tarafı kuyruğu. Gp: alış iadesinin geri tahsil edilen kısmı (KS9 simetri; 2.4.5'te {}). nA: müşteriye iade kalemlerinin alacak tarafındaki AÇIK notları;
        None → iade geri ödemesi hesaplanmaz (saf geçiş; 2.4.5'te hep). Dönüş (açıklar, G, nB) — G: müşteriye iade kaleminin Ödeme ile geri ödenen kısmı (KS8, K-b + KS8.1;
        yalnız 2.4.6); nB: alış iadesi kalemlerinin bu taraftaki AÇIK notu."""
        if self.k250:
            return self._borc_tarafi_250(cari, Gp, nA)
        oge = [(self._sira_anahtari(f["tarih"], f["seq"]), ad, f["tutar"]) for ad, f in self.faturalar.items()
               if f["cari"] == cari and f["durum"] == "kesildi" and f["tur"] == "alis"]
        fatura_anahtar = {ad for _, ad, _ in oge}
        if self.mut not in (73, 101):
            for hn, h in self.hareketler.items():
                if h["cari"] != cari or not h["aktif"]:
                    continue
                if h["tur"] == "alacak" or (h["tur"] == "acilis" and h["yon"] == "alacak" and self.mut != 74):
                    oge.append((self._sira_anahtari(h["tarih"], h["seq"], h.get("vade") or None), hn, h["tutar"]))
        oge.sort()
        # 2.4.6 KS8 [BAŞ MİMAR, madde 9 / DB1 "geri ödeme iadeye bağlanır (R1 düzeni), müşteri carisinde iadeyi karşılayan ödeme borç tarafında ödeme SAYILMAZ"]:
        # müşteriye iade kalemi (fatura iadesi / faturasız stok Satış İadesi) bu tarafta "iade geri ödemesi" yükümlülüğüdür; yalnız cari "Ödeme" (bağsız ya da Kapatılacak
        # Fatura = o iade belgesi — K-d; müşteriye ciro — K-e) kapatır. Sıra (25.10 ~15:30 düzeltmesi; KS8.3 GERİ ALINDI): K-b [KULLANICI 5 dk] tek FIFO — öbür
        # yükümlülükler (elle Alacak, alış faturası, alacak yönlü açılış) ve iadenin AÇIK notu (kendi tarihinde); ARTAN KS8.1 [BAŞ MİMAR] kapatıcı iadenin geri ödemesi (en eski
        # iade önce, kapattığı açık yeniden açılır); fazlası avans (K-a). Mutant 129: yok.
        R = sorted(self._iade_kalemleri(cari)) if (nA is not None and self.k246 and self.mut != 129) else []
        notR, netR = self._iade_parcalari(R, nA or {})
        odenen = defaultdict(int)
        ia = {ad for _, ad, _ in R}
        acik = {ad: t for _, ad, t in oge}
        bagli = defaultdict(int)
        havuz_o = 0   # cari "Ödeme" (iade geri ödemesi olabilir)
        havuz_d = 0   # öbürleri (alış iadesi; 2.4.5'te ciro)
        kaynak = 0    # etiket izi: bağsız ödeme kaynağı sayısı
        ilk_iade = min((self.faturalar[ad]["tarih"] if ad in self.faturalar else self.kapaticilar[ad]["tarih"] for _, ad, _ in R), default=None)
        for o in self.odemeler.values():
            if o["cari"] != cari or not o["aktif"]:
                continue
            if self.mut == 141 and ilk_iade and o["tarih"] < ilk_iade and not o["fatura"]:
                havuz_d += o["tutar"]  # mutant 141: iadeden önce tarihli Ödeme geri ödeme sayılmaz (KS8.2 öncesi)
                continue
            if o["fatura"] and o["fatura"] in fatura_anahtar and self.mut != 77:
                bagli[o["fatura"]] += o["tutar"]
            elif o["fatura"] and o["fatura"] in ia and self.mut not in (77, 136):
                bagli[o["fatura"]] += o["tutar"]  # KS8 / K-d: Kapatılacak Fatura = iade belgesi (PLAN SENARYO-DILI §4.16 "satıştan iade" borç belgesi)
            else:
                havuz_o += o["tutar"]
                kaynak += 1
        for e in self.evraklar.values():
            if e["durum"] == "ciro" and e["ciroCari"] == cari:
                kaynak += 1
                # 2.4.6 K-e [KULLANICI, 5 dk yetkisi 25.10]: "müşteriye her ödeme yolu (nakit, havale, çek ciro) geri ödeme sayılır" → ciro da iade geri ödemesi olabilir
                if self.k246 and self.mut != 138:
                    havuz_o += e["tutar"]
                else:
                    havuz_d += e["tutar"]
        alis = []
        for xn, x in self.kapaticilar.items():
            # KS7 simetriği + 2.4.6 KS9 (madde 10, stok formunda gerçek yol): AÇIK alış iadesi nedenli ('preturn') stok çıkışı = bağsız ödeme; geri tahsil edilen kısmı
            # (Gp, KS9 simetri) ödeme DEĞİL. Mutant 117: kapatmaz. KS7.1: nedensiz "Stok satışı" ödeme DEĞİL (yalnız mutant 118 dünyasında ödeme sayılır)
            if x["aktif"] and x["cari"] == cari and ((x["tur"] == "alis_iade" and self.mut != 117) or (x["tur"] == "stok_satis" and self.mut == 118)):
                net = x["tutar"] - (Gp.get(xn, 0) if x["tur"] == "alis_iade" else 0)
                havuz_d += net
                kaynak += 1
                if x["tur"] == "alis_iade":
                    alis.append((self._sira_anahtari(x["tarih"], x["seq"]), xn, net))
        for _, ad, _ in oge:
            if ad in bagli:
                kapanan = min(acik[ad], bagli[ad])
                acik[ad] -= kapanan
                havuz_o += bagli[ad] - kapanan
                kaynak += 1 if bagli[ad] > kapanan else 0
        for _, ad, _ in R:
            if ad in bagli:  # K-d bağlı geri ödeme önce (açık bağ önceliklidir): önce iadenin açık notu, sonra kapatıcı kısmı; fazlası havuza
                d = min(notR[ad], bagli[ad])
                e = min(netR[ad], bagli[ad] - d)
                notR[ad] -= d
                netR[ad] -= e
                odenen[ad] += d + e
                havuz_o += bagli[ad] - d - e
        havuz_say = 0
        for tur, ad in self._kb_sirasi(oge, R):
            if tur == "n":
                d = min(acik[ad], havuz_d)
                acik[ad] -= d
                havuz_d -= d
                havuz_say += d > 0
                d = min(acik[ad], havuz_o)
                acik[ad] -= d
                havuz_o -= d
            else:
                parca = notR if tur == "a" else netR
                d = min(parca[ad], havuz_o)
                parca[ad] -= d
                havuz_o -= d
                odenen[ad] += d
        G = {ad: odenen[ad] for _, ad, _ in R}
        self._artik[("b", cari)] = havuz_o + havuz_d  # öz denetim izi (dağıtılmamış çıkış)
        if self.mut == 131:
            G = {ad: (t if G[ad] > 0 else 0) for _, ad, t in R}
        # nB (alış iadesi AÇIK notları): d havuzunun artanı — en yeni alış iadesine önce (havuz en eskiden kapatır)
        nB = {}
        kalan_d = havuz_d
        for _, xn, net in sorted(alis, reverse=True):
            nB[xn] = min(net, kalan_d)
            kalan_d -= nB[xn]
        self._iz[("b", cari)] = {"kaynak": kaynak, "kapanan": {xn: havuz_say for _, xn, _ in alis}}
        return acik, G, nB

    # ───────────────────────── 2.5.0 C13.4: TEK YÜKÜMLÜLÜK KUYRUĞU (S50 A + S2 A + (1) A ANINDA + (2) A bağlar önce + M1a / M1e; KARARLAR.md §13)
    def _anahtar250(self, v, d, s):
        """C13.4 (2) [KULLANICI S2 A]: vade → belge tarihi → yazım sırası (vadesiz kalemde v = d — S1 A). Mutant 206 (S2 B): belge tarihi → yazım sırası."""
        return (d, d, s) if self.mut == 206 else ((v or d), d, s)

    def _kart_kalemleri(self, no, kt):
        return kt["items"] if "items" in kt else self.kayitlar[no]["items"]

    @staticmethod
    def _esit_taksit(tutar, n, ilk):
        """[YAYGIN — kart_ac ile aynı varsayım] eşit tutar, artık kuruş sonda, ilk vadeden ayda bir."""
        pay = [tutar // n] * n
        pay[-1] += tutar - sum(pay)
        return [(Model._ay_ekle(ilk, i), pay[i]) for i in range(n)]

    @staticmethod
    def _s120_doldur(kalemler, sirali, gerek):
        """Bakım 9 (§21 Y9-3 / Y9-4): kart tutarı `gerek` kadar açık kalemi verilen sırayla içine alır (yan etkisiz) — {kalem: tutar} (yalnız > 0 olanlar)."""
        out = {}
        for a in sirali:
            if gerek <= 0:
                break
            x = min(kalemler[a]["kalan"], gerek)
            if x > 0:
                out[a] = x
                gerek -= x
        return out

    def _s122_dagit(self, tk, sira, P, parcalar):
        """Bakım 10 (§22 Y10-1) [KULLANICI S122 A]: kartın ödenen kısmı P, içine alınan elle kalemlere `sira` ile (eskiden yeniye), birikimli — her kalem en çok karttaki kısmı (tk) kadar.
        Dönüş {kalem: pay}. Mutantlar: 265 (S122 B) en yeniden; 266 orantılı; 267 her taksit ödemesi baştan (önceki ödemeyi bilmez — `parcalar` taksit başına ödenen)."""
        if self.mut == 265:
            sira = list(reversed(sira))
        pay = {a: 0 for a in sira}
        if self.mut == 266:
            top = sum(tk[a] for a in sira)
            for a in sira:
                pay[a] = P * tk[a] // top
            pay[sira[-1]] += P - sum(pay.values())
            return pay
        for p in ([x for x in parcalar if x > 0] if self.mut == 267 else [P]):
            kalan_p = p
            for a in sira:
                x = min(kalan_p, tk[a] - (0 if self.mut == 267 else pay[a]))
                if x > 0:
                    pay[a] += x
                    kalan_p -= x
        return pay

    def _tyk(self, kalemler, tuketimler, kaynaklar, havuz_sirasi, tarih_sirasi=False, s101=None, para_disi=None, ek=None, kart_bag=None, s266=None, kesim=None):
        """C13.4 (4) [KULLANICI (1) A; EK-2B 23] ANINDA zaman çizelgesi. Olaylar tarih sırasıyla (aynı gün önce borç kalemleri ve kart tüketimi — sınıf 0 —, sonra bağsız
        alacak — sınıf 1; sınıf içinde yazım sırası). Her olaydan sonra açık kalemler S2 sırasıyla (vade → belge → yazım) bekleyen bağsız alacaktan kapanır; artan avanstır, sonra
        doğan kaleme doğduğu gün uygulanır; kapanmış kalem yeniden açılmaz. Havuz önceliği (kaynaklar arası öncelik kararda yok — 2.4.9 korundu): havuz_sirasi[kalem türü]; havuz
        içinde tarih → yazım sırası. M1e: Mevcut Borç kartı tüketimi kart gününde açık borç kalemlerinden S2 sırasıyla (kartın kendi taksitleri hariç).
        Bakım 6 (§18 Y6-4 / Y6-5) [KULLANICI S101 A]: s101 = "R1" | "R2" (None: kurulmaz — 2.5.0 öncesi / borç tarafı). Tüketim açık borçtan büyükse ve eksik kısım borç kalemlerinin AVANSLA
        (bağsız PARA — tahsilat, evrak, bağ / kart tahsilatı fazlası; stok / fatura iadesi ve Değersiz değil) kapanmış kısmından karşılanıyorsa kartın o kadarı ödenmiş sayılır ("Bitti"),
        vadesi en önce gelen taksitten (mutant 244: en son). R1 (S101'in harfi): ödenmiş kısım taksit tutarıyla sınırlı; kart tahsilatının bağı bu kısmı kapatamaz (çağıran `tahmin` ile
        yeniden hesaplar — `tasma`). R2 ((2) A): kart tahsilatı önce kapatır, ödenmiş kısım kalan taksitlere, artanı kartın gününde serbest avans. Mutant 243 (S101 B): kart avansın kapattığı
        kısmı da taşır (avans serbest), kartın taksitleri bağsız parayla kapanmaz. Mutant 241 (S99 B): taksitli faturanın taksitleri bağsız parayla kapanmaz.
        kalemler: {ad: {d, v, s, kalan, tur: n|a, kart}} (kalan yerinde güncellenir) · tuketimler: [{d, s, tutar, kart}] · kaynaklar: [{ad, d, s, tutar, havuz, hedef?}].
        Dönüş: (kaynak kalanları, ödenen {kalem}, tüketilen {kart: {kalem: tutar}}, iz {kaynak: {kapattığı kalemler}}, eksik {kart: tutar}, önceden {kart: avansla ödenmiş},
        önceden_kalem {taksit: avansla ödenmiş}, taşma (R1 tahmini bağla çakıştı)).
        Bakım 15 (§26): para_disi {kaynak: "stok" | "iade" | "deg"} verilirse her kalemin para DIŞI kapatıcıdan (faturasız stok iadesi, iade faturasının artanı, Değersiz) kapanan kısmı ek["pd"]
        {kalem: {sınıf: tutar}} (S151); kaynağın "hedef_kart"ı varsa (S140 A — Y15-5) kaynak kendi gününde ÖNCE o kartın açık taksitlerini taksit sırasıyla (vade → yazım) kapatır, artanı ek["s140"]
        {kaynak: tutar} (SK-31 (a)) ve kuyruğa bağsız alacak olarak gider. Mutantlar 291 (S140 B: önce kart dışı kalemler, sonra kartın SON taksitinden), 292 (kartın taksitlerine sondan)."""
        olaylar = [(k["d"], 0, k["s"], "k", ad) for ad, k in kalemler.items()]
        olaylar += [(t["d"], 0, t["s"], "t", i) for i, t in enumerate(tuketimler)]
        olaylar += [(q["d"], 1, q["s"], "q", q["ad"]) for q in kaynaklar]
        # bakım 29 (§41 Y29-2): alacak tarafında karşı tarafın bağsız Ödeme anları (gün, yazım sırası) — o andaki açık PARA kaynakları (alınan avans) okunur, Ödeme'nin kapattığı kısım düşülür
        s266_ani = list((s266 or {}).get("anlar", ()))
        olaylar += [(d_, 1, s_, "e", i_) for i_, (d_, s_, _q) in enumerate(s266_ani)]
        s266_gelen = set()
        s266_kul = defaultdict(int)
        if self.mut == 207:
            # (1) B HAVUZ: zaman yok — bütün kalemler ve tüketimler önce, bütün bağsız alacak en sonda (S2 sırasıyla tek dağıtım)
            olaylar = [(("~" if x[3] == "q" else "") + x[0], x[1], x[2], x[3], x[4]) for x in olaylar]
        olaylar.sort(key=lambda x: (x[0], x[1], x[2]))
        acik = []
        kaynak_of = {q["ad"]: q for q in kaynaklar}
        kalan_q = {q["ad"]: q["tutar"] for q in kaynaklar}
        havuz = defaultdict(list)
        odenen = defaultdict(int)
        tuketilen = defaultdict(lambda: defaultdict(int))
        iz = defaultdict(set)
        eksik = {}
        odenen_av = defaultdict(int)  # bakım 6 S101: kalemin bağsız PARAYLA (avans) kapanan kısmı
        onceden, onceden_kalem = {}, {}
        kart_bagsiz_yok = set()       # mutant 243 (S101 B)
        durum = {"talep": 0, "tasma": False}

        def sira(ad):
            k = kalemler[ad]
            if tarih_sirasi:
                return (k["d"], k["d"], k["s"])  # mutant 214 (S68 B): borç tarafında K-b kayıt tarihi + yazım sırası
            return self._anahtar250(k["v"], k["d"], k["s"])

        def para(q):
            return not q.startswith(("kap:", "iade:", "avans234:"))  # bakım 41 (§53 Y41-4): iadenin avansa dönen artanı da para dışı

        def dagit():
            for ad in sorted(acik, key=sira):
                k = kalemler[ad]
                if k["kalan"] <= 0:
                    continue
                kart_ = k.get("kart")
                izinli = [] if ((kart_ and self.mut == 205) or kart_ in kart_bagsiz_yok or (self.mut == 241 and str(kart_ or "").startswith("fatura:"))) \
                    else havuz_sirasi[k["tur"]]  # mutant 205 (S50 B): taksit yalnız kart tahsilatıyla; 241 (S99 B): taksitli faturanın taksiti bağsız parayla kapanmaz
                tavan = k.get("tavan")  # bakım 29 (§41 Y29-2 / Y29-3 (b)): alınan avans parçası — her Ödeme yalnız kendi ANINDAKİ açık tutarı kadar kapatır
                for h in izinli:
                    for q in havuz[h]:
                        if k["kalan"] <= 0:
                            break
                        x = min(kalan_q[q], k["kalan"])
                        if tavan is not None:
                            x = min(x, tavan.get(q, 0) - s266_kul[(ad, q)])
                            if x > 0:
                                s266_kul[(ad, q)] += x
                        if x > 0:
                            kalan_q[q] -= x
                            k["kalan"] -= x
                            odenen[ad] += x
                            iz[q].add(ad)
                            if para(q):
                                odenen_av[ad] += x
                            if ek is not None and "ks47" in ek:
                                ek["ks47"].setdefault(ad, defaultdict(int))[q] += x  # bakım 47 (§59 Y47-1): kalemi hangi kaynak ne kadar kapattı (serbest para ölçüsü)
                            if para_disi and q in para_disi and ek is not None:
                                ek["pd"].setdefault(ad, defaultdict(int))[para_disi[q]] += x
                    havuz[h] = [q for q in havuz[h] if kalan_q[q] > 0]

        def serbest_birak(ad_, gun, s_, tutar):
            q = {"ad": ad_, "d": gun, "s": s_, "tutar": tutar, "havuz": "t"}
            kaynaklar.append(q)
            kaynak_of[ad_] = q
            kalan_q[ad_] = tutar
            havuz["t"].append(ad_)

        kesim_an = None  # bakım 32 (§44 Y32-4): dönem kilidi L verilmişse L günü sonundaki (ilk > L olaydan önce) açık kalemlerin kuyruk kalanı
        for gun_, _, _, tur, ad in olaylar:
            if kesim and kesim_an is None and gun_ > kesim:
                kesim_an = {a_: kalemler[a_]["kalan"] for a_ in acik}
            if tur == "e":
                # bakım 29 (§41 Y29-2): karşı tarafın Ödeme anı — açık PARA kaynaklarının (tahsilat, alınan evrak, bağ fazlası) o anki kalanı okunur, Ödeme'nin bu kaynaklardan kapattığı düşülür
                q_ = s266_ani[ad][2]
                ek["s266anlik"][q_] = {j: kalan_q[j] for j in s266_gelen if kalan_q[j] > 0 and self._s266_para(j)}
                for j, x_ in sorted((s266.get("emis") or {}).get(q_, {}).items()):
                    y_ = min(kalan_q.get(j, 0), x_) if j in s266_gelen else 0
                    if y_ > 0:
                        kalan_q[j] -= y_
                        ek["s266emis"][(q_, j)] += y_
                dagit()
                continue
            if tur == "q":
                s266_gelen.add(ad)
            if tur == "k":
                acik.append(ad)
            elif tur == "t":
                t = tuketimler[ad]
                gerek = t["tutar"]
                # bakım 7 (§19 Y7-2 (1)): satışla açılan kart yalnız KENDİ satışını tüketir (C13.4 (6), EK-1 §1 adım 2; mutant 255: kuyruk sırasıyla açık borcu)
                hedef_ = t.get("satis") if self.mut != 255 else None
                h55_ = t.get("hedef55") if hedef_ is None else None  # bakım 55 (§67 Y55-7): iade / silme görmüş caride kart açılırken içine aldığı işi taşır (tutar eşliği yeniden aranmaz)
                liste_ = None  # bakım 9 (§21 Y9-3): elle kartın içine aldığı kalemlerin sırası (yalnız elle borçlar, eskiden yeniye)
                if self.k250:
                    # bakım 8 (§20 Y8-1 / Y8-3) [KULLANICI S110 A]: kart açıldığı anda M1e'nin tüketebileceği açık borç (O) kart tutarından FAZLAYSA kart KENDİ borcunu taşır —
                    # satış kartında kendi satışı (yukarıda); elle kartta açık tutarı kart tutarına eşit TEK elle kayıt (Borç / borçlu Açılış), yoksa SUS (SK-19). O = T: eski kural.
                    # bakım 32 (§44 Y32-2 / Y32-3) [KULLANICI SK-57 = A, SK-58 = A]: Taksitler'den açılan elle Mevcut Borç kartı öbür Taksitler / Tablodan Aktar kartlarının açık taksitlerini
                    # ne açık borca (O) ne tüketime katar — "ikinci kez taksitlendirilmez", "karta girmemiş açık borcu tek borç sırasıyla taşır" (taksitli faturanın kendi taksitleri SK-59 — aynen)
                    sk58_ = bool(t.get("api") and t.get("satis") is None and not getattr(self, "_m402", False))
                    # bakım 33 (§45 Y33-1) [KULLANICI SK-59 = A]: taksitli faturanın KENDİ taksitleri de 'karta girmiş' — `_karta_girmis` (mutant 407: yalnız kart taksitleri — bakım 32)
                    uygun_k = [a for a in acik if kalemler[a]["tur"] == "n" and kalemler[a].get("kart") != t["kart"] and kalemler[a]["kalan"] > 0
                               and not (sk58_ and self._karta_girmis(kalemler[a]))]
                    if self.mut == 403 and sk58_ and any(self._kart_taksiti(kalemler[a]) and kalemler[a]["kalan"] > 0 for a in acik if kalemler[a].get("kart") != t["kart"]):
                        gerek = 0  # mutant 403 (SK-58 B): öbür kartın açık taksiti varken yeni kart karta girmemiş açık borcu TAŞIMAZ (alttaki borç kuyrukta kalır)
                    O_ = sum(kalemler[a]["kalan"] for a in uygun_k)
                    tetik = (O_ >= gerek) if self.mut == 258 else (O_ > gerek + 1) if self.mut == 259 else (O_ > gerek)
                    # Tablodan Aktar'ın mevcut borç kartı (B1.4 — kartın kaydı belli) S110'un elle koluna GİRMEZ (§20 Y8-6)
                    if h55_ is not None:
                        hedef_ = h55_
                        if tetik:
                            t["s110"] = ("kendi", h55_, False)
                    elif tetik and t.get("satis") is None and t.get("api") and self.mut not in (256, 257):
                        # bakım 9 (§21 Y9-2 … Y9-6) [KULLANICI S120 A]: tutarı karta eşit TEK elle borç → Y8-3 aynen; yoksa yalnız ELLE borçlar (Borç Yaz / borçlu Açılış), eskiden yeniye
                        elle_ = [a for a in uygun_k if a in self.hareketler]
                        es = sorted(a for a in elle_ if kalemler[a]["kalan"] == gerek)
                        es_her = sorted(a for a in uygun_k if kalemler[a]["kalan"] == gerek)
                        if self.mut == 261:
                            # S120 B: eşit kalem (türü ne olursa) varsa o, yoksa bütün borçlar vade sırasıyla
                            liste_ = es_her if len(es_her) == 1 else sorted(uygun_k, key=sira)
                            t["s110"] = ("elle", liste_)
                        elif len(es) == 1 and self.mut != 264:
                            hedef_ = es[0]
                            t["s110"] = ("kendi", es[0], len(es_her) > 1)  # 3.: eşit fatura da var (bakım 8'de SK-19 (d) — Y9-2 ile S120 alanı)
                            # bakım 14 (§25 Y14-12) [KULLANICI S133 = C — BİLİNEN SINIR]: carinin kartın gününe kadarki EN SON stok veresiye satışı da kart tutarına eşit ve açıksa kartın neyi
                            # içine aldığı iki okumalı (S133 A: o satış ↔ B: TEK elle borç — Y9-2) → SUS (tüketim Y9-2 düzeniyle sürer; yazılanlar bakiye ve kart tutarı)
                            stok_ = sorted((a for a in acik if a in self.kapaticilar and self.kapaticilar[a]["tur"] == "stok_satis"), key=lambda a: (kalemler[a]["d"], kalemler[a]["s"]))
                            if stok_ and self.kapaticilar[stok_[-1]]["tutar"] == gerek and kalemler[stok_[-1]]["kalan"] > 0:
                                t["s110"] = ("sus", O_, gerek, es_her, "S133", stok_[-1])
                        elif self.mut == 262:
                            liste_ = sorted(uygun_k, key=sira)  # faturayı da içine alan elle kol
                            t["s110"] = ("elle", liste_)
                        else:
                            E_ = sum(kalemler[a]["kalan"] for a in elle_)
                            s2_ = sorted(elle_, key=sira)
                            if self.mut == 263:
                                s2_.reverse()
                            belge_ = sorted(elle_, key=lambda a: (kalemler[a]["d"], kalemler[a]["s"]))
                            r_s2, r_belge = self._s120_doldur(kalemler, s2_, gerek), self._s120_doldur(kalemler, belge_, gerek)
                            # bakım 23 (§35 Y23-5) [S200 = A]: E < T alanında kartın günündeki açık borç kalemleri YALNIZ elle borç + taksitsiz satış faturasıysa kart önce bütün elle borçları,
                            # eksik kısmı faturalardan eskiden yeniye (S2) içine alır; başka tür varsa SK-20 susması aynen (S123 = C). Mutantlar 331 (faturalardan en yeniden), 332 (önce
                            # faturalar), 333 (S200 yok — bakım 22 susması)
                            fat200 = [a for a in uygun_k if a in self.faturalar and self.faturalar[a]["tur"] == "satis" and not kalemler[a].get("kart")]
                            diger200 = [a for a in uygun_k if a not in elle_ and a not in fat200]
                            if E_ < gerek and not diger200 and self.mut != 333:
                                fs_ = sorted(fat200, key=sira)
                                # bakım 26 (§38 Y26-6) [S243 = A]: yalnız faturalar açıkken (E = 0) de faturalardan eskiden yeniye — mutant 349 (S243 B): E = 0'da en yeniden
                                if self.mut == 331 or (self.mut == 349 and E_ == 0):
                                    fs_.reverse()
                                liste_ = fs_ + sorted(elle_, key=sira) if self.mut == 332 else sorted(elle_, key=sira) + fs_
                                t["s110"] = ("s200", liste_, E_ == 0)
                            elif E_ < gerek:
                                # bakım 14 (§25 Y14-14) [KULLANICI S135 = C]: öbür kartların / taksitli faturaların açık taksitleri O'ya sayılmasa O = T olacaksa (S126 alanı) — yalnız neden metni
                                s135_ = O_ - sum(kalemler[a]["kalan"] for a in uygun_k if kalemler[a].get("kart")) == gerek
                                t["s110"] = ("sus", O_, gerek, es_her, "SK-20", E_, s135_)  # Y9-6 (NOT (2)): elle borç toplamı kart tutarından az
                            elif r_s2 != r_belge and self.mut != 263:
                                t["s110"] = ("sus", O_, gerek, es_her, "SK-23", (r_s2, r_belge))  # Y9-4: vade sırası ↔ belge tarihi tüketimi ayırıyor
                            elif len(es) >= 2 and not (len(r_s2) == 1 and next(iter(r_s2)) in es):
                                t["s110"] = ("sus", O_, gerek, es_her, "SK-22", (r_s2, es))  # Y9-5: birden çok eşit elle borç, eskiden yeniye başka kalemden başlıyor
                            else:
                                liste_ = s2_
                                t["s110"] = ("elle", [a for a in s2_ if a in r_s2])
                    elif tetik and t.get("satis") is not None and self.mut in (256, 260):
                        hedef_ = None  # mutant 256 / 260: satış kartı açık borç fazlayken vade sırasıyla
                if self.k250 and sk58_ and not t.get("s110") and any(self._karta_girmis(kalemler[a]) and kalemler[a]["kalan"] > 0 for a in acik if kalemler[a].get("kart") != t["kart"]):
                    # bakım 32 (§44 Y32-3): öbür kartın açık taksiti dışarıda kaldı — kartın kapsamı kalem kalem belli (S2 tüketimi); görünüm S110 alanının kurallarıyla (kuyruk kalanı — §20 Y8-4)
                    t["s110"] = ("sk58",)
                for a in (liste_ if liste_ is not None else sorted(acik, key=sira)):
                    k = kalemler[a]
                    if gerek <= 0:
                        break
                    if k["tur"] != "n" or k.get("kart") == t["kart"] or (hedef_ is not None and a != hedef_) or (self.k250 and sk58_ and self._karta_girmis(k)):
                        continue
                    x = min(k["kalan"], gerek)
                    if (x > 0 and self.k250 and not t.get("api") and t.get("satis") is None and self._karta_girmis(k) and self.mut != 415
                            and not (t.get("s110") and t["s110"][0] == "sus")):
                        # bakım 33 (§45 Y33-6 (d)) SK-63: Tablodan Aktar'ın mevcut borç kartı öbür kartın / taksitli faturanın açık taksitini içine alıyor — SK-57 / SK-58 / SK-59 Taksitler'den açılan kartın
                        # kararları; bu kartta iki okumalı → carinin kuyruğu SUS (tüketim bugünkü sırayla sürer; neden aşağıda). Mutant 415: SUS yok.
                        t["s110"] = ("sus", 0, t["tutar"], [], "SK-63", a)
                    if x > 0:
                        k["kalan"] -= x
                        gerek -= x
                        tuketilen[t["kart"]][a] += x
                if gerek > 0 and s101:
                    # bakım 6 (§18 Y6-4) [KULLANICI S101 A]: eksik kısım AVANSLA kapanmış borç kalemlerinden karşılanıyorsa kartın o kadarı ödenmiş ("Bitti")
                    if hedef_ is not None:
                        uygun = odenen_av[hedef_] if hedef_ in kalemler else 0  # bakım 7 Y7-2 (2): satış kartında kendi satışının AVANSLA kapanmış kısmı
                    else:
                        uygun = sum(odenen_av[a] for a in acik if kalemler[a]["tur"] == "n" and not kalemler[a].get("kart")) - durum["talep"]
                    if gerek <= uygun:
                        durum["talep"] += gerek
                        if self.mut == 243 or (self.mut == 252 and t.get("satis") is not None):
                            kart_bagsiz_yok.add(t["kart"])
                            serbest_birak("s101serbest:%s" % t["kart"], t["d"], t["s"], gerek)
                        else:
                            onceden[t["kart"]] = gerek
                            taksit = sorted((a for a, k in kalemler.items() if k.get("kart") == t["kart"]), key=lambda a: (kalemler[a]["v"], kalemler[a]["s"]))
                            if self.mut == 244:
                                taksit.reverse()
                            kalan_p = gerek
                            for a in taksit:
                                k = kalemler[a]
                                if kalan_p <= 0:
                                    break
                                if s101 == "R1":
                                    pay = min(kalan_p, k.get("tutar0", k["kalan"]))
                                    if pay > k["kalan"]:
                                        durum["tasma"] = True  # kart tahsilatının bağı (tahmin) bu kısmı kapatmış — çağıran yeniden hesaplar
                                    k["kalan"] -= min(pay, k["kalan"])
                                else:
                                    pay = min(kalan_p, k["kalan"])
                                    k["kalan"] -= pay
                                onceden_kalem[a] = pay
                                kalan_p -= pay
                            if kalan_p > 0:
                                serbest_birak("s101serbest:%s" % t["kart"], t["d"], t["s"], kalan_p)  # R2: kart tahsilatının kapattığı kısmın avansı serbest
                        gerek = 0
                if gerek > 0:
                    eksik[t["kart"]] = gerek
                for kb in (kart_bag or ()):
                    # bakım 28 (§40 Y28-1) [S255 = A]: kartın içine aldığı faturaya kartın açılmasından SONRA bağlı ödeme — ödemeden önceki SON kart tüketiminin hemen ardından faturanın
                    # GÖSTERİLEN açığını (kuyruk kalanı) zamandan bağımsız kapatır (C13.4 (3) "bağlar önce"); fazlası kendi gününde 'd' havuzunda (kaynak "bagfazla:<ad>" tam tutarla önceden kayıtlı).
                    # Mutantlar 358 (S255 B: önce kartın aldığı kısım — kartın taksitleri sırasıyla), 359 (fazlası kartın EN SON taksitinden).
                    if kb["olay"] != ad:
                        continue
                    qad = "bagfazla:" + kb["ad"]
                    hk = kalemler.get(kb["hedef"])

                    def kart_taksit_kapat(ters, sinir=None):
                        for no_, tk_ in list(tuketilen.items()):
                            if not tk_.get(kb["hedef"]):
                                continue
                            pay_ = tk_[kb["hedef"]] if sinir else None
                            for a_ in sorted((a_ for a_, k_ in kalemler.items() if k_.get("kart") == no_), key=lambda a_: (kalemler[a_]["v"], kalemler[a_]["s"]), reverse=ters):
                                x_ = min(kalan_q[qad], kalemler[a_]["kalan"], pay_ if pay_ is not None else kalan_q[qad])
                                if x_ > 0:
                                    kalemler[a_]["kalan"] -= x_
                                    kalan_q[qad] -= x_
                                    odenen[a_] += x_
                                    odenen_av[a_] += x_
                                    iz[qad].add(a_)
                                    if pay_ is not None:
                                        pay_ -= x_
                    if self.mut == 358:
                        kart_taksit_kapat(False, sinir=True)
                    x = min(kalan_q[qad], hk["kalan"], kb.get("m28", hk["kalan"])) if hk else 0  # bakım 32 (§44 Y32-4 (e)): > L bağı L itibarıyla açık kısımla sınırlı
                    if x > 0:
                        hk["kalan"] -= x
                        kalan_q[qad] -= x
                    if ek is not None and "s255" in ek:
                        ek["s255"][kb["ad"]] = x
                    if self.mut == 359:
                        kart_taksit_kapat(True)
            else:
                q = kaynak_of[ad]
                if q.get("hedef_kart") is not None:
                    # bakım 15 (§26 Y15-5) [KULLANICI S140 A]: satışla açılan kartın açıldığı andan sonraki faturasız stok iadesi önce o kartın açık taksitlerini kapatır ("kart KENDİ satışını taşır")
                    tk_ = [a_ for a_, k_ in kalemler.items() if k_.get("kart") == q["hedef_kart"] and a_ in acik]
                    tk_.sort(key=lambda a_: (kalemler[a_]["v"], kalemler[a_]["s"]), reverse=self.mut in (291, 292))
                    if self.mut == 291:
                        # mutant 291 (S140 B "kart elle borcu da içine alır"): iade önce kartın dışındaki açık kalemleri kuyruk sırasıyla, sonra kartın SON taksitinden
                        tk_ = [a_ for a_ in sorted(acik, key=sira) if not kalemler[a_].get("kart") and kalemler[a_]["tur"] == "n"] + tk_
                    for a_ in tk_:
                        x = min(kalan_q[ad], kalemler[a_]["kalan"])
                        if x > 0:
                            kalan_q[ad] -= x
                            kalemler[a_]["kalan"] -= x
                            odenen[a_] += x
                            iz[ad].add(a_)
                            if para_disi and ad in para_disi and ek is not None:
                                ek["pd"].setdefault(a_, defaultdict(int))[para_disi[ad]] += x
                    if kalan_q[ad] > 0 and ek is not None:
                        ek["s140"][ad] = kalan_q[ad]
                for b68, x68 in (q.get("hedef68") or {}).items():
                    for a_ in sorted((a_ for a_ in acik if self._kalem68(a_, kalemler[a_], b68)), key=sira):
                        x = min(kalan_q[ad], kalemler[a_]["kalan"], x68)
                        if x > 0:
                            kalan_q[ad] -= x
                            x68 -= x
                            kalemler[a_]["kalan"] -= x
                            odenen[a_] += x
                            iz[ad].add(a_)
                            if para_disi and ad in para_disi and ek is not None:
                                ek["pd"].setdefault(a_, defaultdict(int))[para_disi[ad]] += x
                if q.get("hedef") in kalemler:
                    # mutant 213 ((2) B "ilk gelen kazanır"): bağ geldiği anda hedefin kalanını kapatır, fazlası bağsız
                    k = kalemler[q["hedef"]]
                    x = min(kalan_q[ad], k["kalan"])
                    k["kalan"] -= x
                    kalan_q[ad] -= x
                    odenen[q["hedef"]] += x
                if kalan_q[ad] > 0:
                    havuz[q["havuz"]].append(ad)
            dagit()
        if ek is not None and "s266kap" in ek:
            ek["s266kap"].update(s266_kul)  # bakım 29 (§41): alınan avans parçalarının Ödeme başına kapanan kısmı
        if kesim and ek is not None:
            ek["kesim"] = kesim_an if kesim_an is not None else {a_: kalemler[a_]["kalan"] for a_ in acik}
        return kalan_q, odenen, tuketilen, iz, eksik, onceden, onceden_kalem, durum["tasma"]

    def _kart_taksiti(self, k):
        """Bakım 32 (§44 Y32-3): kalem bir Taksitler / Tablodan Aktar kartının taksiti mi (taksitli faturanın kendi kartının taksiti DEĞİL — SK-59)."""
        return bool(k.get("kart")) and not str(k["kart"]).startswith("fatura:")

    def _karta_girmis(self, k):
        """Bakım 33 (§45 Y33-1) [KULLANICI SK-59 = A]: Taksitler'den açılan elle kart için kalem 'karta girmiş' mi — Taksitler / Tablodan Aktar kartının taksiti YA DA taksitli faturanın kendi
        kartının taksiti (B'nin taksitleri de karta girmiş sayılır). Mutant 407 (SK-59 B — bakım 32): yalnız kart taksitleri."""
        return self._kart_taksiti(k) if self.mut == 407 else bool(k.get("kart"))

    def _m28_sinir(self, x, d, hedef, sinir):
        """Bakım 32 (§44 Y32-4 (a) / (b)) [KULLANICI 2B-S2 / 28 = A, S-T4-1 = A]: tarihi > L bağın hedefe düşebilecek kısmı — hedefin L itibarıyla açık kalan kısmından kalan (paylaşılır).
        sinir: {"L", "cap": {hedef kalem: kalan pay}} ya da None. Mutant 400: tarihi = L bağ da (≥ L)."""
        # bakım 34 (§46 Y34-6 (b)): sinir halka listesi [{"L", "Z", "cap"}] — bağın L_b'si hangi halkaysa onun açık kısmı (tek kilitte bakım 32 ile aynı: d > L; mutant 400 d ≥ L)
        if not sinir:
            return x
        for lv in sinir:
            if hedef in lv["cap"] and self._lb(lv["Z"], d) == lv["L"]:
                y = min(x, lv["cap"][hedef])
                lv["cap"][hedef] -= y
                return y
        return x

    def _m28_adaylar(self, cari, baglar, satis, L, taksitli=None):
        """Bakım 32 (§44 Y32-4 (a)) / bakım 34 (§46 Y34-6): tarihi > L bağların (hedefi ≤ L — faturaya bağlı tahsilat / evrak / Mahsup Et'in satış bağı, kart tahsilatı) ve satış iadelerinin
        (asıl fatura ≤ L; S234 küçülmesi olmayan) adları → tarihleri. Mutantlar 400 (≥ L), 404, 405, 411."""
        gec_ = (lambda d_: d_ >= L) if self.mut == 400 else (lambda d_: d_ > L)
        post = {}
        for h_, l_ in baglar.items():
            if isinstance(h_, tuple) and h_[0] == "fkart":
                # bakım 41 (§53 Y41-2 (c)): faturanın kendi kartına kart tahsilatı — hedef faturanın günü ≤ L ise > L tahsilat Y32-4 / Y34-6 bağı
                if self.mut != 404 and self.faturalar[h_[1]]["tarih"] <= L:
                    post.update({b_[3]: b_[0] for b_ in l_ if gec_(b_[0])})
            elif isinstance(h_, tuple):
                kt_ = self.kartlar.get(h_[1])
                if self.mut != 404 and kt_ and kt_.get("tarih", self.bugun) <= L:
                    post.update({b_[3]: b_[0] for b_ in l_ if gec_(b_[0])})
            elif h_ in satis and satis[h_]["d"] <= L:
                # bakım 33 (§45 Y33-5): Mahsup Et'in satış bağı da (para dışı faturaya bağlı alacak) — mutant 411: kilit sınırını görmez
                post.update({b_[3]: b_[0] for b_ in l_ if gec_(b_[0]) and not (self.mut == 411 and (self.tahsilatlar.get(b_[3]) or {}).get("mahsup"))})
        iade = {}
        if self.mut != 405:
            # bakım 40 (§52 Y40-2): kilitten sonra yazılmış (kldk2), taksitli faturanın KENDİ kartına giden iade de (asıl fatura ≤ L)
            iade = {ad_: f_["tarih"] for ad_, f_ in self.faturalar.items() if f_["cari"] == cari and f_["durum"] == "kesildi" and f_["tur"] == "iade"
                    and ((f_.get("asil") in satis and satis[f_["asil"]]["d"] <= L)
                         or (taksitli is not None and f_.get("asil") in taksitli and f_.get("kldk2") and self.faturalar[f_["asil"]]["tarih"] <= L))
                    and gec_(f_["tarih"]) and not f_.get("s234") and not f_.get("s234sus")}
        return post, iade

    def _sk65_bag(self, cari, baglar, satis, Z1, Z2):
        """Bakım 34 (§46 Y34-6 (d)) SK-65: carinin kilit kuralına girebilecek bağlarından (alacak tarafı: faturaya bağlı tahsilat / evrak / mahsup, kart tahsilatı, satış iadesi; borç tarafı: faturaya
        bağlı Ödeme / mahsup) sınırı iki okumada farklı olan ilki — (bağ, L_b (i), L_b (ii)) ya da None. Sınır yalnız hedef ≤ L_b iken anlamlı (değilse kural yok sayılır)."""
        def etkin(Z, d, hd):
            lb = self._lb(Z, d)
            return lb if (lb is not None and hd <= lb) else None
        adaylar = []
        for h_, l_ in baglar.items():
            if isinstance(h_, tuple) and h_[0] == "fkart":
                hd = self.faturalar[h_[1]]["tarih"]  # bakım 41 (§53 Y41-2 (c))
            elif isinstance(h_, tuple):
                kt_ = self.kartlar.get(h_[1])
                hd = (kt_ or {}).get("tarih", self.bugun)
            elif h_ in satis:
                hd = satis[h_]["d"]
            else:
                continue
            adaylar += [(b_[3], b_[0], hd) for b_ in l_]
        for ad_, f_ in self.faturalar.items():
            if f_["cari"] == cari and f_["durum"] == "kesildi" and f_["tur"] == "iade" and f_.get("asil") in satis:
                adaylar.append(("iade:" + ad_, f_["tarih"], satis[f_["asil"]]["d"]))
        for on_, o_ in self.odemeler.items():
            fa_ = self.faturalar.get(o_.get("fatura")) if o_.get("fatura") else None
            if o_["aktif"] and o_["cari"] == cari and fa_ and fa_["tur"] == "alis" and fa_["durum"] == "kesildi":
                adaylar.append((on_, o_["tarih"], fa_["tarih"]))
        for ad_, d_, hd_ in sorted(adaylar, key=lambda x_: (x_[1], str(x_[0]))):
            l1, l2 = etkin(Z1, d_, hd_), etkin(Z2, d_, hd_)
            if l1 != l2:
                return (ad_, l1, l2)
        return None

    def _m28_fazla_mut399(self, tum, hedef, fazla):
        """Mutant 399 (§44 Y32-4 'fazlası bağsız' yerine): > L bağın fazlası zamandan bağımsız, hedeften sonra gelen açık kalemlere (S2 sırasıyla) bağ gibi düşer. Dönüş: kalan fazla."""
        for a_ in sorted((a_ for a_, k_ in tum.items() if a_ != hedef and k_["tur"] == "n" and k_["kalan"] > 0), key=lambda a_: self._anahtar250(tum[a_]["v"], tum[a_]["d"], tum[a_]["s"])):
            y = min(fazla, tum[a_]["kalan"])
            tum[a_]["kalan"] -= y
            fazla -= y
        return fazla

    def _baglar250(self, hedefler, baglar, kaynaklar, havuz, sinir=None, tum=None):
        """C13.4 (3) [KULLANICI (2) A; EK-2B 24] bağlar önce: her hedefin bağlı ödemeleri (tarih → yazım sırası) hedefin kalanını zamandan bağımsız kapatır; aşan kısım kendi tarihinde
        bağsız alacaktır (havuz). Mutant 213: bağ zaman çizelgesinde (geldiği anda) — "ilk gelen kazanır". hedefler: {ad: kalem}; baglar: {hedef: [(d, s, tutar, ad)]}."""
        sayac = 0
        for hedef, liste in baglar.items():
            for d, s, tutar, ad in sorted(liste):
                if self.mut == 213 and hedef in hedefler:
                    kaynaklar.append({"ad": "bag:%s" % ad, "d": d, "s": s, "tutar": tutar, "havuz": havuz, "hedef": hedef})
                    continue
                x = min(hedefler[hedef]["kalan"], tutar) if hedef in hedefler else 0
                x2 = self._m28_sinir(x, d, hedef, sinir)
                if hedef in hedefler:
                    hedefler[hedef]["kalan"] -= x2
                if self.mut == 399 and x2 < x and tum is not None:
                    tutar = x2 + self._m28_fazla_mut399(tum, hedef, tutar - x2)
                x = x2
                if tutar - x > 0:
                    kaynaklar.append({"ad": "bagfazla:%s" % ad, "d": d, "s": s, "tutar": tutar - x, "havuz": havuz})
                    sayac += 1
        return sayac

    def _taksit_plani(self, ad, f):
        """C13.4 (1) + bakım 6 Y6-3 [KULLANICI S99 A]: taksitli satış faturasının kendi kartının taksitleri — [(taksit adı, vade, tutar, sıra)]; eşit tutar, artık kuruş sonda, ilk vadeden
        ayda bir [YAYGIN]. Mutant 242 (S99 sınırı): taksitler faturanın gününde vadeli."""
        tk = f.get("taksit") or {}
        n, ilk = int(tk.get("sayi", 1)), tk.get("ilkVade") or f["tarih"]
        # bakım 24 (§36 Y24-4 / Y24-6): planın tutarı ilk kesilen tutardır (`planTutar` — Düzenle'den önce); iade / Düzenle küçülmesi taksit başına `kucul`dan (sıra 0'dan)
        kc = f.get("kucul") or {}
        return [("%s#%d" % (ad, i + 1), f["tarih"] if self.mut == 242 else vade, tutar - kc.get(i, 0), i + 1)
                for i, (vade, tutar) in enumerate(self._p54_plan(f, self._esit_taksit(f.get("planTutar", f["tutar"]), n, ilk)))]

    def _p54_plan(self, f, plan):
        """Bakım 54 (§66 Y54-7): `taksit_azalt` görmüş planda kesinti SON taksitten geriye doğru; kesilen tutar faturanın gününde vadeli tek kalem olarak planın sonuna eklenir."""
        kes = f.get("p54kes")
        if not kes:
            return plan
        out, kalan = [], kes
        for vade, tutar in reversed(plan):
            x = min(tutar, kalan)
            kalan -= x
            out.append((vade, tutar - x))
        return out[::-1] + [("9999-12-31" if self.mut == 543 else f["tarih"], kes)]

    def _alacak_tarafi_250(self, cari, G, nB):
        """C13.4 alacak tarafı (carinin borçları) — tek yükümlülük kuyruğu. Dönüş 2.4.9 ile aynı biçim (açıklar, Gp, nA); kart ödenenleri, kuyruk kalanları ve tanımsızlık
        nedenleri self._son250'de (kuyruk() önbelleğe alır).
        Bakım 6 (§18 Y6-4 / Y6-5) [KULLANICI S101 A; (2) A]: Mevcut Borç kartlı caride S101 iki okumayla hesaplanır — R1 (S101'in harfi: kart tahsilatı avansla ödenmiş sayılan taksiti
        kapatamaz, kendi gününde avans olur; ödenmiş kısmın tahmini kararlı olana dek yeniden) ve R2 ((2) A: bağ hedefini her durumda kapatır, önceden kapatan avans kartın gününde serbest);
        sonuçlar ayrışırsa o cari C13.4 (11) düzeninde tanımsız (SK-14)."""
        r = self._alacak_hesap250(cari, G, nB)
        self._artik[("a", cari)] = r["artik"]
        self._iz[("a", cari)] = r["iz"]
        self._son250 = r["son"]
        return r["acik"], r["Gp"], r["nA"]

    def _alacak_hesap250(self, cari, G, nB, s130_mod=None):
        """_alacak_tarafi_250'nin S101 (R1 / R2) düzeniyle hesabı (yan etkisiz) — bakım 15'te ayrıldı: s130()'un O2 okuması da AYNI düzenle koşar (§26 Y15-2; bakım 14'te O2 S101'siz koşuyordu)."""
        if not (self.k250 and any(kt["aktif"] and kt["cari"] == cari and kt["mevcut"] for kt in self.kartlar.values())):
            r = self._alacak_govde250(cari, G, nB, s130_mod=s130_mod)
        else:
            tahmin = {}
            for _ in range(6):
                r = self._alacak_govde250(cari, G, nB, "R1", tahmin, s130_mod=s130_mod)
                if not r["tasma"]:
                    break
                tahmin = r["onceden_kalem"]
            else:
                r["neden"].add("S101: avansla ödenmiş sayılan kısım ile kart tahsilatının bağı kararlı değil (SK-14)")
            if any(r["onceden"].values()):
                r2 = self._alacak_govde250(cari, G, nB, "R2", {}, s130_mod=s130_mod)
                ozet = lambda x: (x["acik"], x["Gp"], x["nA"], x["son"]["kart"], {k_: v_ for k_, v_ in x["son"]["kuyruk"].items()}, x["artik"])  # noqa: E731
                if ozet(r) != ozet(r2):
                    r["neden"].add("S101 × (2) A: avansla 'Bitti' kartın tahsilatı — okumalar ayrışıyor (kart tahsilatı kendi gününde avans ↔ bağ taksiti kapatır, avans kartın gününde serbest)"
                                   " — KULLANICIYA SORULMALI SK-14 (§18)")
        return r

    def _alacak_govde250(self, cari, G, nB, s101=None, tahmin=None, s130_mod=None, s255_haric=None, m28=None):
        """_alacak_tarafi_250'nin hesabı (yan etkisiz). s101: None | "R1" | "R2" (_tyk); tahmin: R1'de kart taksiti başına avansla ödenmiş sayılan kısım (kart tahsilatının bağı bu kısmı
        kapatamaz). Dönüş {acik, Gp, nA, artik, iz, son, onceden, onceden_kalem, tasma, neden}."""
        tahmin = tahmin or {}
        kalemler, tuketimler, kaynaklar = {}, [], []
        neden = set()
        satis = {}
        taksitli = {}
        for ad, f in self.faturalar.items():
            if f["cari"] != cari or f["durum"] != "kesildi" or f["tur"] != "satis":
                continue
            if f.get("s234sus") and self.k250:
                neden.add(f["s234sus"])  # bakım 24 (§36 Y24-6 / Y24-9): Düzenle'nin küçülmesi kararın alanı dışında (SK-42 / SK-43 / SK-44)
            if f["taksitli"]:
                # C13.4 (1) + (6): "Bu Satışı Taksitlendir" — fatura kendi kartının taksitleriyle kuyrukta (fatura kalemi tüketilmiş); bakım 6: S99 A
                taksitli[ad] = []
                for kad, vade, tutar, i in self._taksit_plani(ad, f):
                    # bakım 24 (§36 Y24-2) [KULLANICI KG-23 = A; S205 = A, S220 = A]: Kartı Kapat 'Borçta Kalsın' — açık taksitin gecikme günü min(kendi vadesi, kapanış günü)
                    vade = min(vade, f["kapanis"]) if f.get("kapanis") else vade
                    kalemler[kad] = {"d": f["tarih"], "v": vade, "s": (f["seq"], i), "kalan": tutar, "tur": "n", "kart": "fatura:" + ad}
                    taksitli[ad].append(kad)
                if f.get("artis") and self.k250:
                    # bakım 25 (§37 Y25-6) [S242 = A]: Düzenle ile artan tutar kendi kartını büyütmez — faturanın günüyle (vade) ayrı açık; Düzenle'nin anında doğar
                    kalemler["artis:" + ad] = {"d": f["artisD"], "v": f.get("sonOdeme") or f["tarih"], "s": (f["artisS"], 0), "kalan": f["artis"], "tur": "n", "kart": None}
                    taksitli[ad].append("artis:" + ad)
                continue
            # bakım 25 (§37 Y25-5 / Y25-6): Düzenle'nin artışı ayrı kalem (kartın gününden sonra doğar — kartın içine girmez; kuyruktan sonra faturaya katılır); Düzenle'nin fazlası (S241) faturanın
            # kuyruk kalemini kartın tükettiği kadar tutar, fazla ayrıca para dışı bağsız kapatıcı (aşağıda)
            kalemler[ad] = {"d": f["tarih"], "v": f.get("sonOdeme") or f["tarih"], "s": (f["seq"], 0), "kalan": f["tutar"] - (f.get("artis", 0) - f.get("duzFazla", 0) if self.k250 else 0), "tur": "n", "kart": None}
            satis[ad] = kalemler[ad]
            if f.get("artis") and self.k250:
                kalemler["artis:" + ad] = {"d": f["artisD"], "v": f.get("sonOdeme") or f["tarih"], "s": (f["artisS"], 0), "kalan": f["artis"], "tur": "n", "kart": None}
        for hn, h in self.hareketler.items():
            if h["cari"] == cari and h["aktif"] and (h["tur"] == "borc" or (h["tur"] == "acilis" and h["yon"] == "borc")):
                kalemler[hn] = {"d": h["tarih"], "v": h.get("vade") or h["tarih"], "s": (h["seq"], 0), "kalan": h["tutar"], "tur": "n", "kart": None,
                                "beklenen": h.get("beklenen") or "", "vadeli": bool(h.get("vade"))}
        # bakım 55 (§67 Y55-8 / Y55-9): silinmiş işin borcu ve kartı, kendisine sayılmış para kadar (hayalet) silme anına dek yerinde durur; para o anda serbest kalır (aşağıda "sil55")
        hayalet = {}
        for hn, h in self.hareketler.items():
            if h["cari"] == cari and not h["aktif"] and h.get("hay55"):
                kalemler[hn] = {"d": h["tarih"], "v": h.get("vade") or h["tarih"], "s": (h["seq"], 0), "kalan": h["hay55"]["kalan"], "tur": "n", "kart": None, "beklenen": "", "vadeli": False}
                hayalet[hn] = h
        for xn, x in self.kapaticilar.items():
            if x["aktif"] and x["cari"] == cari and x["tur"] == "stok_satis":
                kalemler[xn] = {"d": x["tarih"], "v": x["tarih"], "s": (x["seq"], 0), "kalan": x["tutar"], "tur": "n", "kart": None}
        for en, e in self.evraklar.items():
            # C14.3 [KULLANICI S66 A + S1 A; EK-1 M1(c) A; S11 / S18]: carisiz evrakın karşılıksızında seçilen carinin AYRI borç kalemi — belge günü = vade = karşılıksız günü
            # (vadesiz → ertesi gün gecikmiş), ANINDA kurallarıyla. Mutant 218: kalem değil.
            if e["durum"] == "karsiliksiz" and e.get("karsiliksizCari") == cari and self.mut != 218:
                kalemler["kars:" + en] = {"d": e["karsiliksizTarih"], "v": e["karsiliksizTarih"], "s": (e["karsiliksizSeq"], 0), "kalan": e["tutar"], "tur": "n", "kart": None}
        kart_kalem = {}
        for no, kt in self.kartlar.items():
            if hayalet and kt["cari"] == cari and not kt["aktif"] and kt.get("is54") in hayalet and sum(kt.get("hay55") or [0]) > 0:
                tuketimler.append({"d": kt["tarih"], "s": (kt["seq"], 0), "tutar": sum(kt["hay55"]), "kart": no, "api": True, "satis": kt["is54"]})
                kart_kalem[no] = []
                for i, x_ in enumerate(kt["hay55"]):
                    kad = "kart:%s#%d" % (no, i + 1)
                    kalemler[kad] = {"d": kt["tarih"], "v": kt["items"][i][0], "s": (kt["seq"], i + 1), "kalan": x_, "tur": "n", "kart": no, "vadeli": True, "tutar0": x_}
                    kart_kalem[no].append(kad)
                continue
            if not kt["aktif"] or kt["cari"] != cari:
                continue
            kd, ks = kt.get("tarih", self.bugun), kt.get("seq", 0)
            kart_kalem[no] = []
            if kt["mevcut"] and self.mut != 208:
                tuketimler.append({"d": kd, "s": (ks, 0), "tutar": kt["toplam"], "kart": no, "api": bool(kt.get("api"))})  # api: Taksitler'den açılan kart (bakım 8 — S110 elle kolu)
                if kt.get("h55") in kalemler:
                    tuketimler[-1]["hedef55"] = kt["h55"]  # bakım 55 (§67 Y55-7)
                if kt.get("satis") is not None:
                    tuketimler[-1]["satis"] = kt["satis"]  # bakım 7 (§19 Y7-2): satışla açılan kart — kendi satışı (stok satışı kalemi, adım kimliği)
            if kt.get("_s226"):
                # bakım 24 (§36 Y24-8) [KAPSAM (d) — S226 = C]: kapanmış (Borçta Kalsın) kartın içine aldığı faturanın İptal Et'i — "bugünkü kural aynen" bu kâhine değer vermiyor → SUS
                neden.add("Mevcut Borç kartı %s Borçta Kalsın ile kapanmışken içine aldığı fatura iptal edildi — kapanmış kart küçülmez (bugünkü kural) — BİLİNEN SINIR (kullanıcı kararı S226 = C) S226 "
                          "(§36 Y24-8)" % no)
            for n54_ in ("_p54sus", "is54sus"):
                if kt.get(n54_):
                    neden.add(kt[n54_])  # bakım 54 (§66 Y54-6 / Y54-10)
            for i, (vade, tutar) in enumerate(self._kart_kalemleri(no, kt)):
                kad = "kart:%s#%d" % (no, i + 1)
                # bakım 24 (§36 Y24-2) [KULLANICI KG-23 = A; S205 = A, S220 = A]: Kartı Kapat 'Borçta Kalsın' — açık taksitin gecikme günü min(kendi vadesi, kapanış günü)
                vade = min(vade, kt["kapanis"]) if kt.get("kapanis") else vade
                kalemler[kad] = {"d": kd, "v": vade, "s": (ks, i + 1), "kalan": tutar, "tur": "n", "kart": no, "vadeli": True, "tutar0": tutar}
                kart_kalem[no].append(kad)
        # KS9 simetri (2.4.6 aynen): faturasız Alış İadesi'nin AÇIK notu ('a' kalemi, yalnız bağsız tahsilattan) + kapatıcı kısmı (ikinci aşama)
        R = sorted(((x["tarih"], x["seq"]), xn, x["tutar"]) for xn, x in self.kapaticilar.items()
                   if nB is not None and self.k246 and x["aktif"] and x["cari"] == cari and x["tur"] == "alis_iade")
        notR, netR = self._iade_parcalari(R, nB or {})
        for (d, s), xn, _ in R:
            if notR[xn] > 0:
                kalemler["not:" + xn] = {"d": d, "v": d, "s": (s, 0), "kalan": notR[xn], "tur": "a", "kart": None}
        # (3) bağlar önce: faturaya bağlı tahsilat / evrak (faturanın kendi evrakı dahil) ve kart tahsilatı
        baglar = defaultdict(list)
        for tn, t in self.tahsilatlar.items():
            if t["cari"] != cari or not t["aktif"]:
                continue
            if t["kart"] is not None:
                kt = self.kartlar.get(t["kart"])
                if kt and (kt["aktif"] or (t["kart"] in kart_kalem and kt.get("hay55"))) and kt["cari"] == cari:
                    baglar[("kart", t["kart"])].append((t["tarih"], (t["seq"], 0), t["tutar"], tn))
                else:
                    kaynaklar.append({"ad": tn, "d": t["tarih"], "s": (t["seq"], 0), "tutar": t["tutar"], "havuz": "t"})
            elif t.get("fkart") and t["fatura"] in taksitli and self.mut != 474:
                # bakım 41 (§53 Y41-2 (c)) [girdi §3 (a); C13.4 (3)]: faturanın KENDİ kartına kart tahsilatı — kartın vadesi ilk gelen açık taksitinden (zamandan bağımsız bağ); kayıtlı iadelerden
                # SONRA dağılır (Y41-1 (c)). Fatura iptal edilmişse (taksitli'de yok) bağ çözülür → bağsız (EK-2B 35.3; S15 = A). Mutant 474: hedef yok sayılır (bağsız).
                baglar[("fkart", t["fatura"])].append((t["tarih"], (t["seq"], 0), t["tutar"], tn))
            elif t["fatura"] and t["fatura"] in satis:
                baglar[t["fatura"]].append((t["tarih"], (t["seq"], 0), t["tutar"], tn))
            else:
                kaynaklar.append({"ad": tn, "d": t["tarih"], "s": (t["seq"], 0), "tutar": t["tutar"], "havuz": "t"})
        for c_, ne_ in sorted(self._kc41_sus):
            if c_ == cari:
                neden.add(ne_)
        for en, e in self.evraklar.items():
            if e["cari"] != cari or e["durum"] in ("silindi", "karsiliksiz"):
                continue  # (8) S8 / B2.2: karşılıksız evrak kapatıcı değil — kapattığı kalemler kendi vadeleriyle açılır
            if e["fatura"] and e["fatura"] in satis:
                baglar[e["fatura"]].append((e["tarih"], (e["seq"], 0), e["tutar"], "evrak:" + en))
            else:
                kaynaklar.append({"ad": "evrak:" + en, "d": e["tarih"], "s": (e["seq"], 0), "tutar": e["tutar"], "havuz": "t"})
        # bakım 28 (§40 Y28-1 … Y28-3, Y28-6) [S255 = A]: carinin bir Mevcut Borç kartından SONRA yazılmış bağ adayları. Ölçü (Y28-3): ödeme yokmuş gibi kurulan zaman çizelgesinde (aynı fonksiyon,
        # adaylar HARİÇ — s255_haric) bağın gününden önceki bir kart faturayı tüketmişse S255 alanı: bağ zaman çizelgesinden önce DEĞİL, ödemeden önceki son kart tüketiminin ardından faturanın kuyruk kalanını
        # (gösterilen açık) kapatır (_tyk kart_bag), fazlası kendi gününde 'd' havuzunda. Tüketmemişse bugünkü kural (C13.4 (3) aynen). Bağlı evrak (SK-52) ve Şüpheli Alacak paylı tahsilat (SK-53) SUS.
        # Mutant 360: S255 yok (bugünkü kural — bakım 27).
        # bakım 32 (§44 Y32-4) [KULLANICI 2B-S2 / 28 = A + S-T4-1 = A; EK-2B madde 28 kâhin biçimi]: dönem kilidi L varken tarihi > L olan bağ (faturaya bağlı tahsilat / evrak, kart tahsilatı,
        # satış iadesinin asıl fatura bağı) hedefi ≤ L ise hedefin L itibarıyla açık kalan kısmını kapatır — o kısım, > L bağlar YOKKEN kurulan aynı zaman çizelgesinin L günü sonundaki kuyruk kalanı
        # (m28 {"haric"} ile yeniden hesap); fazlası kendi gününde bağsız (bağ fazlası). Kilit yoksa (kaldırıldıysa) kural yok (madde 24). Mutantlar 397 (kural yok), 398 (kilit kaldırılınca da —
        # son konan kilit), 399 (fazlası hedeften sonraki kalemlere bağ gibi), 400 (tarihi = L bağ da), 404 (kart tahsilatında yok), 405 (iade bağında yok).
        # bakım 34 (§46 Y34-6) [KULLANICI S-T4-1-K-İ = A]: kilit ZİNCİRİ Z — her halka L_i için L_b = L_i olan bağların (tarih (L_i, L_{i+1}]) hedefi ≤ L_i ise L_i itibarıyla açık kısmı, > L_i bağlar YOKKEN
        # ve alt halkalar (Z[:i]) kendi L'leriyle kırpılmışken kurulan aynı zaman çizelgesinin L_i günü sonundaki kuyruk kalanı (m28 {"haric", "Z", "kesim"} ile özyinelemeli). Tek kilitte bakım 32'nin
        # yolu bayt bayt aynı. Mutant 424 (yalnız güncel kilit — S-T4-1-K-İ B).
        Z_ = m28["Z"] if m28 is not None else self._zincir250()
        L_ = m28["kesim"] if m28 is not None else (Z_[-1] if Z_ else "")
        sinir28 = None
        m28_iade = set()
        if m28 is not None:
            for h_ in list(baglar):
                baglar[h_] = [b_ for b_ in baglar[h_] if b_[3] not in m28["haric"]]
        seviye_ = []
        for i_, Li_ in enumerate(Z_):
            post_, iade_ = self._m28_adaylar(cari, baglar, satis, Li_, taksitli)
            if m28 is not None:
                iade_ = {x_: d_ for x_, d_ in iade_.items() if "iade:" + x_ not in m28["haric"]}
            if not any(self._lb(Z_, d_) == Li_ for d_ in list(post_.values()) + list(iade_.values())):
                continue
            haric_ = frozenset(set(post_) | {"iade:" + x_ for x_ in iade_} | (set(m28["haric"]) if m28 is not None else set()))
            r28_ = self._alacak_govde250(cari, G, nB, s101, tahmin, s130_mod, s255_haric, m28={"haric": haric_, "Z": Z_[:i_], "kesim": Li_})
            an_ = r28_["son"].get("kesim") or {}
            cap_ = {}
            for h_, l_ in baglar.items():
                if isinstance(h_, tuple):
                    for kad_ in (taksitli.get(h_[1], []) if h_[0] == "fkart" else kart_kalem.get(h_[1], [])):
                        if kad_ in an_:
                            cap_[kad_] = an_[kad_]
                elif h_ in an_:
                    cap_[h_] = an_[h_]
            for ad_ in iade_:
                if self.faturalar[ad_]["asil"] in an_:
                    cap_[self.faturalar[ad_]["asil"]] = an_[self.faturalar[ad_]["asil"]]
                for kad_ in taksitli.get(self.faturalar[ad_]["asil"], []):
                    # bakım 40 (§52 Y40-2): taksitli faturanın kendi kartının her taksitinin L_i itibarıyla açık kısmı
                    if kad_ in an_:
                        cap_[kad_] = an_[kad_]
            seviye_.append({"L": Li_, "Z": Z_, "cap": cap_})
            m28_iade |= {x_ for x_, d_ in iade_.items() if self._lb(Z_, d_) == Li_}
            self._iz15[cari].add("m28")  # iz — G3 sınıflaması (sonucu değiştirmez)
        sinir28 = seviye_ or None
        if m28 is None and self.k250 and self.mut not in (397, 398, 424, 425):
            # bakım 34 (§46 Y34-6 (d)) SK-65: kaldırma / geri almadan sonra ileri kurulan zincir — bir bağın L_b'si okuma (i) (zincir) ile okuma (ii) (bütün kilit günleri) arasında farklıysa cari tanımsız
            Z2_ = self._zincir250_ii()
            if Z2_ and Z2_ != Z_:
                sk65_ = self._sk65_bag(cari, baglar, satis, Z_, Z2_)
                if sk65_:
                    neden.add("cari %s: bağ %s — kilit kaldırıldıktan / geri alındıktan sonra yeniden İLERİ konmuş; bağın tarihinden önceki son kilit günü okuma (i) zincirde %s, okuma (ii) bütün kilit günlerinde %s"
                              " — KULLANICIYA SORULMALI SK-65 (§46 Y34-6 (d))" % (cari, sk65_[0], sk65_[1] or "yok", sk65_[2] or "yok"))
        s255_bag, s255_aday = [], []
        if self.k250 and self.mut != 360 and tuketimler:
            kart_olay = sorted((t_["d"], t_["s"], i_) for i_, t_ in enumerate(tuketimler))
            if s255_haric is not None:
                for h_ in [h_ for h_ in baglar if not isinstance(h_, tuple)]:
                    baglar[h_] = [b_ for b_ in baglar[h_] if b_[3] not in s255_haric]
            else:
                s255_aday = [(h_, b_) for h_, l_ in baglar.items() if not isinstance(h_, tuple) for b_ in sorted(l_) if (b_[0], b_[1]) > kart_olay[0][:2]]
                if s255_aday:
                    r0_ = self._alacak_govde250(cari, G, nB, s101, tahmin, s130_mod, s255_haric=frozenset(b_[3] for _h, b_ in s255_aday), m28=m28)
                    tk0_ = r0_["son"]["tuketilen"]
                    for h_, b_ in s255_aday:
                        once_ = [o_ for o_ in kart_olay if o_[:2] < (b_[0], b_[1])]
                        if not any(tk0_.get(tuketimler[o_[2]]["kart"], {}).get(h_, 0) > 0 for o_ in once_):
                            continue  # kart bu faturayı içine almamış — bugünkü kural (Y28-3)
                        if b_[3].startswith("evrak:"):
                            neden.add("faturaya bağlı çek / senet %s Mevcut Borç kartının içine aldığı faturaya (%s) kartın açılmasından sonra — S255 = A bağlı tahsilatı söylüyor, çek / senet AÇIKÇA geçmiyor — "
                                      "KULLANICIYA SORULMALI SK-52 (§40 Y28-6 (a))" % (b_[3][6:], h_))
                            continue
                        if "s168" in (self.tahsilatlar.get(b_[3]) or {}):
                            neden.add("faturaya bağlı tahsilat %s Mevcut Borç kartının içine aldığı faturaya (%s) ve Şüpheli Alacak payı (S168 / S181) — iki kuralın birlikte okunuşu kararda yok — "
                                      "KULLANICIYA SORULMALI SK-53 (§40 Y28-6 (c))" % (b_[3], h_))
                            continue
                        s255_bag.append({"ad": b_[3], "hedef": h_, "d": b_[0], "s": b_[1], "tutar": b_[2], "olay": once_[-1][2]})
                    if s255_bag:
                        sec_ = {x_["ad"] for x_ in s255_bag}
                        for h_ in [h_ for h_ in baglar if not isinstance(h_, tuple)]:
                            baglar[h_] = [b_ for b_ in baglar[h_] if b_[3] not in sec_]
                        for x_ in s255_bag:
                            kaynaklar.append({"ad": "bagfazla:" + x_["ad"], "d": x_["d"], "s": x_["s"], "tutar": x_["tutar"], "havuz": "d"})
        kartfazla_no = set()
        fazla = self._baglar250({k: v for k, v in kalemler.items() if k in satis}, {k: v for k, v in baglar.items() if not isinstance(k, tuple)}, kaynaklar, "d", sinir=sinir28, tum=kalemler)
        if sinir28:
            for x_ in s255_bag:
                # bakım 32 (§44 Y32-4 (e)): S255 bağı (kartın içine aldığı faturaya) > L iken gösterilen açığı en çok L itibarıyla açık kısmı kadar kapatır
                for lv_ in sinir28:
                    if x_["hedef"] in lv_["cap"] and self._lb(lv_["Z"], x_["d"]) == lv_["L"]:
                        x_["m28"] = lv_["cap"][x_["hedef"]]
                        break
        for anahtar, liste in baglar.items():
            if not isinstance(anahtar, tuple) or anahtar[0] == "fkart":
                continue  # bakım 41: faturanın kendi kartının tahsilatları kayıtlı iadelerden sonra (aşağıda)
            no = anahtar[1]
            # kart tahsilatı kartın vadesi ilk gelen açık taksitinden (kılavuz "en eski açık taksite sayılır, fazlası sonrakine"); fazlası bağsız
            hedefler = sorted(kart_kalem.get(no, []), key=lambda a: (kalemler[a]["v"], kalemler[a]["s"]))
            for d, s, tutar, ad in sorted(liste):
                cap43_ = (self.tahsilatlar.get(ad) or {}).get("k42cap")
                fz43_ = 0
                if cap43_ is not None:
                    # bakım 43 (§55 Y43-2) [KULLANICI KS42-2 = A]: karta yalnız yazıldığı andaki görünen Kalan bağlanır, fazla (tutar − görünen Kalan) kendi gününde bağsız — carinin avansı (S118 B
                    # sırası). Sınıf sonradan bittiyse (kilit kalktı / iade iptal) fazlanın ölçüsü kararda yok → cari tanımsız (KS43-2).
                    # bakım 44 (§56 Y44-2) [KULLANICI KS43-2 = A]: kayıt YAZILDIĞI ANDA bir kez bölünür — sınıf sonradan biterse (kilit kalktı / iade iptal) bölünme DEĞİŞMEZ; bakım 43'ün KS43-2
                    # tanımsızlığı KALKTI. Mutant 495 (B): sınıf bittiyse yeniden bölünür (sınıfsız S118 B yolu — tamamı karta, kartın kalanını aşan kısım bağsız).
                    if not (self.mut == 495 and not self._k42_sinif(no, self.kartlar[no])):
                        fz43_, tutar = max(0, tutar - cap43_), min(tutar, cap43_)
                if self.mut == 503 and self.kartlar.get(no):
                    # mutant 503 (Y48-5 tersi): iadenin yerleşeceği (vadesi ilk gelen) kısım ayrılır, kart tahsilatı ondan sonrasını kapatır; sığmayan kısım aşağıda ayrılan yere
                    ayri_ = sum(i_["kc40plan"]["kucul"] for i_ in self._k42_sinif(no, self.kartlar[no]))
                    for kad in hedefler:
                        y_ = min(ayri_, kalemler[kad]["kalan"])
                        ayri_ -= y_
                        x = self._m28_sinir(min(max(0, kalemler[kad]["kalan"] - y_ - tahmin.get(kad, 0)), tutar), d, kad, sinir28)
                        kalemler[kad]["kalan"] -= x
                        tutar -= x
                        kalemler[kad]["bag"] = kalemler[kad].get("bag", 0) + x
                for kad in hedefler:
                    # bakım 6 R1 (S101'in harfi): avansla ödenmiş sayılan kısım (tahmin) kart tahsilatının bağına kapalı
                    x = self._m28_sinir(min(max(0, kalemler[kad]["kalan"] - tahmin.get(kad, 0)), tutar), d, kad, sinir28)
                    kalemler[kad]["kalan"] -= x
                    tutar -= x
                    kalemler[kad]["bag"] = kalemler[kad].get("bag", 0) + x
                tutar += fz43_
                if tutar > 0:
                    kaynaklar.append({"ad": "kartfazla:" + ad, "d": d, "s": s, "tutar": tutar, "havuz": "d"})
                    fazla += 1
                    kartfazla_no.add(no)  # bakım 15 (§26 Y15-12 / Y15-14): kartın kendi tahsilatının fazlası (S141 / S144 (c))
        # satış iadesi: asıl faturanın açığından (bağ), artanı kendi tarihinde bağsız ('i' havuzu — 2.4.9'daki iade önceliği)
        iadeler = sorted([(f["tarih"], f["seq"], ad) for ad, f in self.faturalar.items() if f["cari"] == cari and f["durum"] == "kesildi" and f["tur"] == "iade"])
        iade_kapanan = {}
        kc40_dag = {}
        ertelenen41 = []  # bakım 41 (§53 Y41-1 (c)): kaydı henüz kurulmamış (o an yazılan) kilitten sonraki taksitli iade — kendi kart tahsilatlarından SONRA

        def fkart_dagit():
            # bakım 41 (§53 Y41-2 (c)) [C13.4 (3); EK-2B 24 / 28]: faturanın KENDİ kartına kart tahsilatları — vadesi ilk gelen açık taksitten (vade → sıra), fazlası sonrakine; > L tahsilatta taksitin
            # L_b itibarıyla açık kısmı (Y32-4 / Y34-6); kalanı aşan kısım kendi gününde bağsız ('d' havuzu)
            for anahtar_, liste_ in baglar.items():
                if not (isinstance(anahtar_, tuple) and anahtar_[0] == "fkart"):
                    continue
                hed_ = sorted((k_ for k_ in taksitli.get(anahtar_[1], []) if not k_.startswith("artis:")), key=lambda k_: (kalemler[k_]["v"], kalemler[k_]["s"]))
                for d_, s_, tutar_, ad_ in sorted(liste_):
                    for kad_ in hed_:
                        x_ = self._m28_sinir(min(kalemler[kad_]["kalan"], tutar_), d_, kad_, sinir28)
                        kalemler[kad_]["kalan"] -= x_
                        tutar_ -= x_
                    if tutar_ > 0 and self.mut == 488 and hed_:
                        kalemler[hed_[-1]]["kalan"] -= tutar_  # mutant 488 (KS41-4 B): tamamı karta (son taksit eksiye düşer)
                        tutar_ = 0
                    if tutar_ > 0:
                        kaynaklar.append({"ad": "kartfazla:" + ad_, "d": d_, "s": s_, "tutar": tutar_, "havuz": "d"})

        if self.mut == 481:
            fkart_dagit()  # mutant 481: kendi kart tahsilatı kayıtlı iadeden ÖNCE dağılır
        for d, s, iad in iadeler:
            i = self.faturalar[iad]
            artan = max(0, i["tutar"] - i.get("geri", 0) - G.get(iad, 0))
            say = 0
            avans41 = False  # bakım 41 (§53 Y41-4): artan iade belgesinin açığı değil, carinin avansı
            p234 = i.get("s234")
            # bakım 35 (§47 Y35-13 (b)) SUS'u (kilit kalkınca küçülmenin akıbeti) bakım 40'ta KALKTI (§52 Y40-3 — KS35-1 = A + S-UD4586-3 = A): kilit adımı (donem_kilitle) faturayı artık kapsamayan
            # kldk2 iadesine yazıldığı anki kilitsiz planı uygular (i["s234"]) — aşağıda S234 yolu; yeniden kapsayınca geri alır (Y40-4)
            if self.mut == 463 and i.get("kc40hayalet"):
                pass  # mutant 463 (sorunun ölçümü — hayalet): kilit kalkınca kart kilitteki hâlinde, iade kartı kapatmaz (tamamı bağsız)
            elif i.get("s234sus") and self.k250:
                neden.add(i["s234sus"])
            elif p234 and self.k250:
                # bakım 24 (§36 Y24-3 / Y24-4) [KULLANICI (4) 2B-S3 = A; S234 = A / S237 = A; KAPSAM (b)]: iade yazıldığı anda kartı (ya da taksitli faturanın kendi kartını) küçülttü — küçülen
                # tutar asıl faturanın açığından düşer (bağ — Mevcut Borç kartı küçülmüş tutarla tüketir; taksitli faturada taksitler zaten küçük), artanı (fazlası) carinin avansı
                x = p234["kucul"] + p234.get("dis", 0)  # bakım 25 (§37 Y25-3) [S239 = A]: önce kartın dışındaki açık (bağ), sonra kartın küçülmesi
                kt_ = self.kartlar.get(p234["no"]) if p234["tur"] == "kart" else None
                if p234["tur"] == "dis55":
                    # bakım 55 (§67 Y55-8): kartı olmayan işin iadesi yalnız açık kısmı kapatır; işe sayılmış para yerinde durur, artan iade ANINDA serbest kalır
                    x = min(x, kalemler[i["asil"]]["kalan"]) if i["asil"] in kalemler else 0
                if (p234["tur"] == "kart" and (not kt_ or not kt_["aktif"] or i["asil"] not in satis)) or (p234["tur"] == "fatura" and i["asil"] not in taksitli) or x > artan:
                    neden.add("iade %s kartı küçülttükten sonra asıl fatura / kart değişti (iptal, silme, geri ödeme) — küçülmenin akıbeti kararda yok (§36 Y24-9 (vi))" % iad)
                else:
                    if p234["tur"] in ("kart", "dis55"):
                        kalemler[i["asil"]]["kalan"] -= x
                    artan -= x
                    avans41 = p234["tur"] == "dis55"
                    if p234.get("akt55"):
                        # bakım 55 (§67 Y55-7) [KULLANICI S-258-62 = A]: iade edilen işte karşılığı kalmayan ödenmiş para, iade anında öbür açık borçlara PARA olarak geçer
                        m55_ = min(p234["akt55"], artan)
                        artan -= m55_
                        kaynaklar.append({"ad": "akt55:" + iad, "d": d, "s": (s, 0), "tutar": m55_, "havuz": "t"})
                    if self.mut == 466 and p234["tur"] == "fatura":
                        artan = 0  # mutant 466 (bakım 40 §52 Y40-1 — "fazlasını kartta borç bırakan"): küçülmenin fazlası carinin avansı olmaz
                    if p234["tur"] == "fatura" and self.mut != 475 and not (self.mut == 483 and i.get("kldk2")):
                        # bakım 42 (§54 Y42-1) [KS41-1 = B "kilit kalkınca da gösterim değişmez"]: kilit kalkmış kilitli iadenin artanı da avans. Mutant 483: belgeye döner.
                        # bakım 41 (§53 Y41-4) [KULLANICI S-D82-1 = A; 2B-S3 parantezi "fazlası carinin avansı"]: kilitsiz (ya da kilit kalkmış — Y40-3) iadenin taksitli faturanın kendi kartını
                        # küçültmesinden artan kısım carinin AVANSIDIR — aynı gün, aynı sırayla açık borçlara dağılır; harcanmayan kısmı iade belgesinde AÇIK görünmez (bakiyede). Mutant 475: görünür.
                        avans41 = True
                    say += x > 0
            elif i["asil"] in taksitli and i.get("kldk2") and self.k250 and "kc40acik" not in i:
                # bakım 40 (§52 Y40-2) [KULLANICI S-KS35-2 = A + S-UD4586-1 = A + BAŞ MİMAR 09:24]: kilitten sonra yazılmış iade taksitli faturanın KENDİ kartını küçültmez; faturanın kendi kartının
                # taksitlerini vadesi en önce gelen açıktan kapatır (bağ — zamandan bağımsız), her taksitte üst sınır L_b itibarıyla açık kısmı (Y32-4 / Y34-6); artanı kendi gününde bağsız ('i').
                # bakım 41 (§53 Y41-1) [S-DKUD4586E-1 → A'nın kuralı TEK beklenti; S-FARK251-1 aynı kural]: iadenin YAZILDIĞI anda kestiği taksitler (kayıt `kc40kad`) TEK kaynak — kayıtlı iade
                # YALNIZ kaydındaki taksitleri kaydındaki tutara kadar kapatır (en eski açığa geri düşme yok; kayda girmeyen artan bağsız); kayıtlı iadeler kendi kart tahsilatlarından ÖNCE, kaydı
                # henüz kurulmamış (o an yazılan) iade SONRA (Y41-1 (c)). İki okuma dünyası (§52 Y40-6) KALKTI.
                # Mutantlar 459 (bağsız dağıtır), 460 (en yeniden), 461 (artanı düşülür — avans olmaz), 470 (kayıt yok sayılır — en eski açık).
                kads_ = [k_ for k_ in taksitli[i["asil"]] if not k_.startswith("artis:")]
                sira_ = [] if self.mut == 459 else sorted(kads_, key=lambda k_: (kalemler[k_]["v"], kalemler[k_]["s"]), reverse=(self.mut == 460))
                kayit_ = None if self.mut == 470 else i.get("kc40kad")
                if kayit_ is None:
                    ertelenen41.append((d, s, iad, artan, say, sira_))
                    continue
                dag_ = defaultdict(int)
                for k_, tav_ in [(k_, kayit_[k_]) for k_ in sira_ if kayit_.get(k_)]:
                    x = min(kalemler[k_]["kalan"], artan) if tav_ is None else min(kalemler[k_]["kalan"], artan, max(0, tav_ - dag_[k_]))
                    if m28 is not None and "iade:" + iad in m28["haric"]:
                        x = 0  # bakım 32 (§44 Y32-4): L itibarıyla açık kısmın hesabında > L iade bağı yok
                    elif iad in m28_iade:
                        x = self._m28_sinir(x, d, k_, sinir28)
                    kalemler[k_]["kalan"] -= x
                    artan -= x
                    dag_[k_] += x
                    say += x > 0
                kc40_dag[iad] = {k_: v_ for k_, v_ in dag_.items() if v_}
                if self.mut == 461:
                    artan = 0
                # bakım 42 (§54 Y42-1) [KULLANICI KS41-1 = B]: kilit VARKEN yazılmış taksitli iadenin artanı carinin AVANSIDIR (iade belgesi açık 0) — §53 Y41-4'ün iki OKUMA dünyası KALKTI.
                # Mutant 482 (A): artan iade belgesinde açık.
                avans41 = self.mut != 482
            elif i["asil"] in taksitli:
                if not (self.k250 and artan == 0):
                    neden.add("taksitli faturanın iadesi ((4) / 2B-S3 Ç7b)")
                # bakım 40 (§52 Y40-1 (a)) [karar (4) 2B-S3 = A]: parası geri verilen iade (kapatıcı tutar 0) — kart değişmez, iade hiçbir taksiti kapatmaz; Ç7b susması KALKTI
            elif i["asil"] in satis:
                x = min(kalemler[i["asil"]]["kalan"], artan)
                if m28 is not None and "iade:" + iad in m28["haric"]:
                    x = 0  # bakım 32 (§44 Y32-4): L itibarıyla açık kısmın hesabında > L iade bağı yok
                elif iad in m28_iade:
                    x = self._m28_sinir(x, d, i["asil"], sinir28)
                kalemler[i["asil"]]["kalan"] -= x
                artan -= x
                say += x > 0
            kaynaklar.append({"ad": ("avans234:" if avans41 else "iade:") + iad, "d": d, "s": (s, 0), "tutar": artan, "havuz": "i"})
            if avans41:
                kaynaklar.append({"ad": "iade:" + iad, "d": d, "s": (s, 0), "tutar": 0, "havuz": "i"})
            iade_kapanan[iad] = say
        if self.mut != 481:
            fkart_dagit()
        for d, s, iad, artan, say, sira_ in ertelenen41:
            # bakım 41 (§53 Y41-1 (c)): o an yazılan (kaydı henüz kurulmamış) iade — vadesi en önce gelen AÇIK taksitten (kendi kart tahsilatlarından sonra), L_b üst sınırıyla; dağılımı kayıt olur
            dag_ = defaultdict(int)
            for k_ in sira_:
                x = min(kalemler[k_]["kalan"], artan)
                if m28 is not None and "iade:" + iad in m28["haric"]:
                    x = 0
                elif iad in m28_iade:
                    x = self._m28_sinir(x, d, k_, sinir28)
                kalemler[k_]["kalan"] -= x
                artan -= x
                dag_[k_] += x
                say += x > 0
            kc40_dag[iad] = {k_: v_ for k_, v_ in dag_.items() if v_}
            if self.mut == 461:
                artan = 0
            if self.mut != 482:  # bakım 42 (§54 Y42-1) [KS41-1 = B]: o an yazılan kilitli iadenin artanı da avans
                kaynaklar.append({"ad": "avans234:" + iad, "d": d, "s": (s, 0), "tutar": artan, "havuz": "i"})
                artan = 0
            kaynaklar.append({"ad": "iade:" + iad, "d": d, "s": (s, 0), "tutar": artan, "havuz": "i"})
            iade_kapanan[iad] = say
        for hn, h in hayalet.items():
            for ad_, x_ in (("sil55:" + hn, h["hay55"]["para"]), ("avans234:sil55:" + hn, h["hay55"]["disi"])):
                if x_ > 0:
                    an_ = (h["tarih"], (h["seq"], 0)) if self.mut == 551 else (h["sil55"]["d"], (h["sil55"]["s"], 0))
                    kaynaklar.append({"ad": ad_, "d": an_[0], "s": an_[1], "tutar": x_, "havuz": "t" if ad_[0] == "s" else "i"})
        stok = []
        para_disi = {"iade:" + iad: "iade" for _d, _s, iad in iadeler}  # bakım 15 (§26 Y15-7): para DIŞI kapatıcılar (S151 / SK-32)
        para_disi.update({q_["ad"]: "iade" for q_ in kaynaklar if q_["ad"].startswith("avans234:")})  # bakım 41 (§53 Y41-4): iadenin avansa dönen artanı da para dışı
        if self.k250:
            for ad, f in self.faturalar.items():
                if f["cari"] == cari and f["durum"] == "kesildi" and f["tur"] == "satis" and f.get("duzFazla"):
                    # bakım 25 (§37 Y25-5) [S241 = A]: Düzenle kesintisinin kartın açık kalanını aşan kısmı carinin avansı — iade kesintisi gibi (Düzenle'nin gününde, para DIŞI bağsız kapatıcı)
                    kaynaklar.append({"ad": "duzfazla:" + ad, "d": f["duzD"], "s": (f["duzS"], 0), "tutar": f["duzFazla"], "havuz": "i"})
                    para_disi["duzfazla:" + ad] = "iade"
        for no_, kt_ in self.kartlar.items():
            if kt_["aktif"] and kt_["cari"] == cari and kt_.get("_s234susKart") and self.k250:
                neden.add(kt_["_s234susKart"])  # bakım 25 (§37 Y25-4 / Y25-7): SK-45 / SK-46 — kartın kendisi de tanımsız
        satis_kart = [(no, kt) for no, kt in self.kartlar.items() if kt["aktif"] and kt["cari"] == cari and kt.get("satis") is not None] if self.k250 else []
        for xn, x in self.kapaticilar.items():
            if x["aktif"] and x["cari"] == cari and x["tur"] in ("stok_iade", "degersiz"):
                net = x["tutar"] - (G.get(xn, 0) if x["tur"] == "stok_iade" else 0)
                kaynaklar.append({"ad": "kap:" + xn, "d": x["tarih"], "s": (x["seq"], 0), "tutar": net, "havuz": "d"})
                if x.get("hedef68"):
                    kaynaklar[-1]["hedef68"] = x["hedef68"]  # bakım 56 (§68 Y56-23): Değersiz, yazılırken belli olan borçtan düşer
                para_disi["kap:" + xn] = "stok" if x["tur"] == "stok_iade" else "deg"
                if x["tur"] == "stok_iade":
                    stok.append(xn)
                    # bakım 15 (§26 Y15-5) [KULLANICI S140 A]: satışla açılan kartın açıldığı andan SONRA gelen faturasız stok iadesi önce o kartın taksitlerini kapatır (tek okuma alanında)
                    sonra_ = [(no, kt) for no, kt in satis_kart if (kt.get("tarih", self.bugun), kt.get("seq", 0)) < (x["tarih"], x["seq"])]
                    if sonra_ and self.mut != 290:
                        baska = (len(satis_kart) > 1
                                 or any(f["cari"] == cari and f["durum"] == "kesildi" and f["tur"] == "satis" for f in self.faturalar.values())
                                 or any(y["aktif"] and y["cari"] == cari and y["tur"] == "stok_satis" and yn != sonra_[0][1]["satis"] for yn, y in self.kapaticilar.items()))
                        if baska:
                            neden.add("S140: satışla açılan kart %s + sonra faturasız stok iadesi %s — carinin başka satışı / satış kartı da var: iade hangi satışın — kararda yok — BİLİNEN SINIR (kullanıcı kararı S157 = C) S157"
                                      " (§27 Y16-10; SK-31 (b)) (§26 Y15-5)" % (sonra_[0][0], xn))
                            self._iz15[cari].add("s140sus")
                        elif G.get(xn, 0):
                            neden.add("S140: satışla açılan kart %s + faturasız stok iadesi %s ve iadenin geri ödemesi — kartın küçülüp küçülmediği kararda yok — BİLİNEN SINIR (kullanıcı kararı S157 = C) S157"
                                      " (§27 Y16-10; SK-31 (c)) (§26 Y15-5)" % (sonra_[0][0], xn))
                            self._iz15[cari].add("s140sus")
                        else:
                            kaynaklar[-1]["hedef_kart"] = sonra_[0][0]
                            self._iz15[cari].add("s140")
                    if self.mut == 311 and self.k250 and "hedef_kart" not in kaynaklar[-1]:
                        # mutant 311 (bakım 19 — "iade her zaman ilk taksitten"): faturasız stok iadesi S2 sırası yerine her zaman önce carinin (iadeden önce açılmış) kartının açık taksitlerini kapatır
                        once_ = sorted((kt.get("tarih", self.bugun), kt.get("seq", 0), no) for no, kt in self.kartlar.items()
                                       if kt["aktif"] and kt["cari"] == cari and (kt.get("tarih", self.bugun), kt.get("seq", 0)) < (x["tarih"], x["seq"]))
                        if once_:
                            kaynaklar[-1]["hedef_kart"] = once_[0][2]
        if s130_mod:
            # bakım 14 (§25 Y14-5) O2 okuması ("şüphelinin gününde"): Şüpheli Alacağa Al kendi gününde bağsız kapatıcı gibi ('d' havuzu); o kaydın Değersiz'i ve şüpheliden düşen alacak
            # satırlarının düşen kısmı kalemleri ayrıca kapatmaz (artanı kendi gününde bağsız alacak). Yalnız s130() çağırır — sonuç yalnız iki okumanın karşılaştırmasında kullanılır.
            yeni_k = []
            for q in kaynaklar:
                if q["ad"] in s130_mod["cikar"]:
                    continue
                az = s130_mod["azalt"].get(q["ad"], 0)
                yeni_k.append(dict(q, tutar=max(0, q["tutar"] - az)) if az else q)
            kaynaklar[:] = yeni_k + [dict(x) for x in s130_mod["ekle"]]
        ek15 = {"pd": {}, "ks47": {}, "s140": {}, "s255": {}, "s266anlik": {}, "s266emis": defaultdict(int)}
        st266 = self._onbellek.get(("s266", cari)) if self.k250 else None  # bakım 29 (§41): S266 alanındaki carinin durumu (_s266_kur)
        kalan_q, odenen, tuketilen, iz, eksik, onceden, onceden_kalem, tasma = self._tyk(kalemler, tuketimler, kaynaklar, {"n": ["i", "d", "t"], "a": ["t"]}, s101=s101,
                                                                                         para_disi=para_disi if self.k250 else None, ek=ek15, kart_bag=s255_bag,
                                                                                         s266=st266 if (st266 and st266.get("kip")) else None, kesim=L_ or None)
        if hayalet:
            hk_ = {no for no in kart_kalem if not self.kartlar[no]["aktif"]}
            for ad_ in list(hayalet) + [a_ for no in hk_ for a_ in kart_kalem[no]]:
                if kalemler.pop(ad_)["kalan"] != 0:
                    neden.add("silinen işe sayılmış para zaman çizelgesinde yeniden kurulamadı — kâhinin sınırı (§67 Y55-9)")
            for no in hk_:
                kart_kalem.pop(no)
                tuketilen.pop(no, None)
                eksik.pop(no, None)
            tuketimler = [t for t in tuketimler if t["kart"] not in hk_]
        if s255_aday:
            # bakım 28 (§40 Y28-3): tutarlılık — S255 alanındaki bağın gününden önceki kart(lar) faturayı son hesapta da tüketmiş olmalı; bugünkü kurala kalan adayın faturasını tüketmemiş olmalı
            sec_ = {x_["ad"] for x_ in s255_bag}
            for h_, b_ in s255_aday:
                once_ = [o_ for o_ in kart_olay if o_[:2] < (b_[0], b_[1])]
                aldi_ = any(tuketilen.get(tuketimler[o_[2]]["kart"], {}).get(h_, 0) > 0 for o_ in once_)
                if (b_[3] in sec_) != aldi_ and not any(("SK-52" in n_ or "SK-53" in n_) for n_ in neden):
                    neden.add("S255: faturaya bağlı ödeme %s — kartın faturayı (%s) içine alıp almadığı ödemeli / ödemesiz hesapta ayrışıyor (bağ kartın tüketimini değiştiriyor) — kararlı değil (§40 Y28-3)" % (b_[3], h_))
            if s255_bag:
                self._iz15[cari].add("s255")  # iz — G3 sınıflaması (sonucu değiştirmez)
        s254_kart = set()
        if self.k250 and self.mut != 361:
            # bakım 28 (§40 Y28-7) [S254 = C — BİLİNEN SINIR]: iadeden önce açılmış en az İKİ etkin Mevcut Borç kartı (satış kartı değil) ve faturasız stok iadesi bir kartın taksitini kapattı — hangi kartın
            # küçüleceği denetlenmez: carinin kuyruğu SUS (C13.4 (11)) + kartların toplamı SUS (_sus17); bakiye yazılır. Mutant 361: SUS yok (S2 dağıtımı değerle — bakım 27).
            for xn_ in stok:
                x_ = self.kapaticilar[xn_]
                kartlar_ = sorted(no_ for no_, kt_ in self.kartlar.items() if kt_["aktif"] and kt_["cari"] == cari and kt_["mevcut"] and kt_.get("satis") is None and kt_["toplam"] > 0
                                  and (kt_.get("tarih", self.bugun), kt_.get("seq", 0)) < (x_["tarih"], x_["seq"]))
                if len(kartlar_) >= 2 and any(str((kalemler.get(a_) or {}).get("kart") or "") in kartlar_ for a_ in iz.get("kap:" + xn_, ())):
                    neden.add("aynı caride iki ya da daha çok Mevcut Borç kartı (%s) ve faturasız stok iadesi %s bir kartın taksitini kapattı — hangi kartın küçüleceği kararda yok — BİLİNEN SINIR (kullanıcı kararı"
                              " S254 = C) S254 (§40 Y28-7)" % (",".join(kartlar_), xn_))
                    s254_kart.update(kartlar_)
                    self._iz15[cari].add("s254")
        for q_, artan_ in sorted(ek15["s140"].items()):
            neden.add("S140: faturasız stok iadesi %s satışla açılan kartın açık taksitlerinden %d fazla — artanın yeri kararda yok — BİLİNEN SINIR (kullanıcı kararı S157 = C) S157 (§27 Y16-10; SK-31 (a)) (§26 Y15-5)" % (q_[4:], artan_))
            self._iz15[cari].add("s140sus")
        s110 = False  # bakım 8 (§20 Y8-2 / Y8-4): carinin kartlarının kapsamı S110 ile kalem kalem belli (görünüm kuyruk kalanıyla)
        s120_kart = set()  # bakım 9 (§21 Y9-2 / Y9-3): S120 alanındaki kartlar (elle borçları eskiden yeniye içine alan ya da eşit faturaya karşın TEK eşit elle borcu taşıyan)
        for t in tuketimler:
            m_ = t.get("s110")
            if m_ and m_[0] == "sus":
                # bakım 9 (§21): SK-19 kalktı (S120 A); kalan susmalar SK-20 / SK-22 / SK-23 — KULLANICIYA SORULMALI
                ne_ = {"SK-20": "açık elle borçların toplamı (%s) kart tutarından az — kartın kalan kısmının neyi taşıdığı kararda yok (NOT (2))" % (str(m_[5]) if len(m_) > 5 else "?",),
                       "SK-22": "karta eşit birden çok elle borç ve eskiden yeniye önce başka elle borç geliyor — 'TEK elle borç' istisnası mı, ana kural mı",
                       "SK-23": "'eskiden yeniye' vade sırası ile belge tarihi sırası farklı kalemleri içine alıyor"}.get(m_[4] if len(m_) > 4 else "", "")
                # bakım 10 (§22 Y10-6) [KULLANICI S123 / S124 / S125 = C]: susma AYNEN — neden "BİLİNEN SINIR" (KULLANICIYA SORULMALI değil)
                kod_ = m_[4] if len(m_) > 4 else "SK-19"
                if kod_ == "SK-63":
                    # bakım 33 (§45 Y33-6 (d))
                    neden.add("Tablodan Aktar'ın mevcut borç kartı %s öbür kartın / taksitli faturanın açık taksitini (%s) içine alıyor — SK-57 / SK-58 / SK-59 Taksitler'den açılan kartın kararları; bu kartta "
                              "iki okumalı — BİLİNEN SINIR (kullanıcı kararı SK-63 = C) SK-63 (§45 Y33-6 (d), §46 Y34-5)" % (t["kart"], m_[5]))
                    self._iz15[cari].add("sk63")
                    self._sk63_kart.add(t["kart"])  # bakım 35 (§47 Y35-11): aktar özetinin susması için
                    continue
                if kod_ == "S133":
                    # bakım 14 (§25 Y14-12) [KULLANICI S133 = C]
                    neden.add("S120: Mevcut Borç kartı %s açılırken açık borç (%d) kart tutarından (%d) fazla — kart tutarı TEK eşit elle borca (Y9-2: %s) ve carinin en son stok veresiye satışına (%s)"
                              " eşit — kart hangisini içine alır (S133 A satış ↔ B elle borç) — BİLİNEN SINIR (kullanıcı kararı S133 = C) S133 (§25 Y14-12)"
                              % (t["kart"], m_[1], m_[2], ",".join(a for a in m_[3] if a in self.hareketler) or "?", m_[5]))
                    continue
                neden.add("S120: Mevcut Borç kartı %s açılırken açık borç (%d) kart tutarından (%d) fazla — %s (açık tutarı kart tutarına eşit kalem: %s) — BİLİNEN SINIR (kullanıcı kararı %s) %s (§21, §22)"
                          % (t["kart"], m_[1], m_[2], ne_, ",".join(m_[3]) or "yok", {"SK-20": "S123 = C", "SK-22": "S124 = C", "SK-23": "S125 = C"}.get(kod_, "?"), kod_)
                          + (" · öbür kartların / taksitli faturaların açık taksitleri sayılmasa açık borç kart tutarına eşit (S126 alanı) — BİLİNEN SINIR (kullanıcı kararı S135 = C) S135 (§25 Y14-14)"
                             if kod_ == "SK-20" and len(m_) > 6 and m_[6] else ""))
            elif m_:
                s110 = True
                if m_[0] in ("elle", "s200") or (m_[0] == "kendi" and len(m_) > 2 and m_[2]):
                    s120_kart.add(t["kart"])
                if m_[0] == "s200":
                    self._iz15[cari].add("s200e0" if m_[2] else "s200")  # bakım 23 (§35 Y23-5): iz — G3 sınıflaması (sonucu değiştirmez)
        # KS8.1 simetri ikinci aşama: zaman çizelgesinin sonunda kalan bağsız tahsilat → kapatıcı alış iadesinin geri tahsilatı (en eski önce)
        gp = defaultdict(int)
        for xn in netR:
            gp[xn] += odenen.get("not:" + xn, 0)
        kalan_t = sorted((q["d"], q["s"], q["ad"]) for q in kaynaklar if q["havuz"] == "t" and kalan_q[q["ad"]] > 0)
        for _, xn, _ in R:
            for _d, _s, qa in kalan_t:
                x = min(kalan_q[qa], netR[xn])
                kalan_q[qa] -= x
                netR[xn] -= x
                gp[xn] += x
        Gp = {xn: gp[xn] for _, xn, _ in R}
        for ad in list(satis):
            # bakım 25 (§37 Y25-6): Düzenle artışı faturanın kendi kalemidir (vadesi aynı — faturanın günü) — kuyruk kalanı faturaya katılır
            if "artis:" + ad in kalemler:
                if any("artis:" + ad in tk_ for tk_ in tuketilen.values()):
                    neden.add("fatura %s Düzenle ile artırıldıktan sonra açılan kart artışı da içine aldı — iki kuralın birlikte okunuşu kararda yok — BİLİNEN SINIR (kullanıcı kararı S245 = C) SK-47 (§37 Y25-8, §38 Y26-7)" % ad)
                kalemler[ad]["kalan"] += kalemler.pop("artis:" + ad)["kalan"]
        acik = {ad: kalemler[ad]["kalan"] for ad in satis}
        for hn in [k for k in kalemler if k in self.hareketler]:
            acik[hn] = kalemler[hn]["kalan"]
        for xn, x in self.kapaticilar.items():
            if xn in kalemler:
                acik[xn] = kalemler[xn]["kalan"]
        for ad, kads in taksitli.items():
            acik[ad] = sum(kalemler[k]["kalan"] for k in kads)  # C13.4 (7): taksitli faturanın açığı = kendi kartının ödenmemiş taksitleri
        nA = {}
        for _, _, iad in iadeler:
            acik[iad] = kalan_q.get("iade:" + iad, 0)
            nA[iad] = kalan_q.get("iade:" + iad, 0)
        for xn in stok:
            nA[xn] = kalan_q["kap:" + xn]
        kart_pay = {}
        for no, kads in kart_kalem.items():
            kart_pay[no] = [self._kart_kalemleri(no, self.kartlar[no])[i][1] - kalemler[k]["kalan"] for i, k in enumerate(kads)]
        # C13.4 (7) defter kalanı (K6.5 (a) aynen): Mevcut Borç kartının tükettiği TEK kalemde kalan = kuyruk kalanı + (tüketilen − kartın ödenen kısmı)
        kuyruk_kalan = {ad: k["kalan"] for ad, k in kalemler.items()}
        # Taksitler'den açılan kartlar (S110 / S120 alanında mı). Bakım 33 (§45 Y33-1 (b)) [KULLANICI SK-59 = A, SK-58 = A]: yalnız 'karta girmiş' kalemler dışarıda kaldığı için işaretlenen kart
        # (`s110` = ("sk58",) — O = T, karta girmemiş açık borç kadar) S110 elle kolu DEĞİLDİR → S122 / S126 alanı (O = T kartı; ödeme içine alma sırasıyla). Mutant 416: bakım 32 (sk58 kartı S110 sayılır).
        api_kart = {t["kart"]: bool(t.get("s110")) and (self.mut == 416 or t["s110"][0] != "sk58") for t in tuketimler if t.get("api") and t.get("satis") is None}
        s122_iz = {}  # bakım 10 (§22): kart → "alan" | "ot" | "s126" | "s126f" (+ "-odemeli") | "sus" | "sk25" (iz — sonucu değiştirmez)
        s126_fpay = {}  # bakım 11 (§23): S126 kartında faturalara düşen pay (yalnız mutant 273 — bakiye okuması)
        s128_opay = {}  # bakım 12 (§24): S128 kartında öbür türlere (stok / karşılıksız) düşen pay (yalnız mutant 278 — bakiye okuması)
        for no, tk in tuketilen.items():
            # bakım 10 (§22 Y10-3): O = T Taksitler kartı (S110 / S120 alanı dışında) tükettiği kalemlerin HEPSİ elle ve birden çoksa S122 onu da kapsar ("birden çok elle borcu içine aldıysa")
            ot_ = (self.k250 and len(tk) >= 2 and no in api_kart and not api_kart[no] and no not in s120_kart)
            tur_ = {a: ("e" if a in self.hareketler else "f" if a in satis else "o") for a in tk}  # e: elle Borç / borçlu Açılış · f: taksitsiz satış faturası · o: öbür
            ot_elle = ot_ and all(v == "e" for v in tur_.values())
            # bakım 11 (§23 Y11-1 / Y11-7) [KULLANICI S126 A]: O = T Taksitler kartı fatura + elle kayıt (en az bir fatura; yalnız faturalar da — Y11-7; bakım 12 Y12-11: not kalktı)
            ot_fat = ot_ and all(v in ("e", "f") for v in tur_.values()) and any(v == "f" for v in tur_.values())
            # bakım 12 (§24 Y12-1 / Y12-3) [KULLANICI S128 A]: öbür türler — stok veresiye satışı (KS7.1), karşılıksız kalemi (C14.3): DEĞER (kalemin kendi açığı kâhinde yazılmaz);
            # başka taksit kartının taksiti / taksitli faturanın (S99) taksiti: SUS (kalemin kendi kartının ödeneni / faturanın açığı iki okumalı — SK-26; kartın kabulü ayrıca SK-18)
            o_tur = {a: ("stok" if a in self.kapaticilar else "kars" if a.startswith("kars:") else "taksitli" if str(kalemler[a].get("kart") or "").startswith("fatura:") else "kart")
                     for a, v in tur_.items() if v == "o"}
            ot_128 = ot_ and bool(o_tur) and all(v in ("stok", "kars") for v in o_tur.values())
            if ot_ and o_tur and not ot_128:
                # bakım 11 (§23 Y11-9) SK-25 kalktı (S128 A); kalan susma Y12-3 (iii) / (iv)
                neden.add("Mevcut Borç kartı %s carinin bütün açık borcunu içine aldı ve içinde başka taksit kartının / taksitli faturanın taksiti var (%s) — o kalemin kendi kartının ödeneni / "
                          "faturanın açığı kararda yok (S128 'türüne bakılmadan' — §24 Y12-3) — BİLİNEN SINIR (kullanıcı kararı S131 = C) SK-26 (§24, §25 Y14-11; kartın kabulü ayrıca SK-18)"
                          % (no, ",".join(sorted(a for a, v in o_tur.items() if v in ("kart", "taksitli")))))
                s122_iz[no] = "sk26"
                continue
            if len(tk) != 1 and (no in s120_kart or ot_elle or ot_fat or ot_128):
                # bakım 9 (§21 Y9-7) [KULLANICI S120 A]: kartın ödenen kısmı 0 iken her tüketilen kalemin Kalan'ı = kuyruk kalanı + tüketilen (dağılım sorusu doğmuyor).
                # bakım 10 (§22 Y10-1 / Y10-2 / Y10-5) [KULLANICI S122 A]: ödenen kısım P > 0 iken P elle kalemlere kartın İÇİNE ALMA sırasıyla (tk'nin sırası — S2), eskiden yeniye, birikimli
                # düşer: Kalan = kuyruk kalanı + tüketilen − pay. P kaynağına bakmaz (kart tahsilatı, S50 payı); silinen ödeme P'ye girmez (durum baştan kurulur).
                # Y10-4 [KULLANICI S125 = C]: belge tarihi sırası başka pay veriyorsa SUS (BİLİNEN SINIR).
                kp_ = sum(kart_pay.get(no, [])) - onceden.get(no, 0)
                if ot_elle or ot_fat or ot_128:
                    s110 = True  # Y10-3 / Y11-10 / Y12-9: görünüm S110 alanının kurallarıyla (Y8-4 — kuyruk kalanı; sayaç / görünüm toplamı yazılmaz)
                pay_ = {a: 0 for a in tk}
                s122_iz[no] = ("ot" if ot_elle else ("s126" if any(v == "e" for v in tur_.values()) else "s126f") if ot_fat else "s128" if ot_128 else "alan") + ("-odemeli" if kp_ > 0 else "")
                if kp_ > 0:
                    # bakım 11 (§23 Y11-2) [KULLANICI S126 A]: fatura DAHİL, türüne bakmadan kartın içine alma sırasıyla (tk'nin sırası — S2), eskiden yeniye, birikimli (Y10-1 ile aynı)
                    # bakım 12 (§24 Y12-2) [KULLANICI S128 A]: stok veresiye satışı / karşılıksız kalemi de TÜRÜNE BAKILMADAN aynı sırada (aynı yol)
                    def mut_sira(x):
                        if ot_128:
                            if self.mut == 275:
                                return [a for a in x if tur_[a] != "o"] + [a for a in x if tur_[a] == "o"]  # mutant 275 (S128 B): önce fatura ve elle, sonra öbür kalemler
                            if self.mut == 276:
                                return [a for a in x if tur_[a] != "o"]  # mutant 276: ödeme yalnız fatura / elle kalemleri düşürür
                            if self.mut == 277:
                                return [a for a in x if tur_[a] == "o"]  # mutant 277: ödeme yalnız öbür türleri düşürür
                            return x
                        if not ot_fat:
                            return x
                        if self.mut == 346:
                            # mutant 346 (S240 B): iade gelen (kartı küçültmüş) fatura ödemeden önce pay alır
                            s234f_ = {i_["asil"] for i_ in self.faturalar.values() if i_["tur"] == "iade" and i_["durum"] == "kesildi" and i_.get("s234")}
                            return [a for a in x if a in s234f_] + [a for a in x if a not in s234f_]
                        if self.mut == 270:
                            return [a for a in x if tur_[a] == "e"] + [a for a in x if tur_[a] == "f"]  # mutant 270 (S126 B): önce elle borçlar, sonra faturalar
                        if self.mut == 271:
                            return [a for a in x if tur_[a] == "f"]  # mutant 271: ödeme yalnız faturaların açığını düşürür
                        if self.mut == 272:
                            return [a for a in x if tur_[a] == "e"]  # mutant 272: ödeme yalnız elle kayıtların Kalan'ını düşürür
                        return x
                    sira_ = mut_sira(list(tk))
                    belge_ = mut_sira(sorted(tk, key=lambda a: (kalemler[a]["d"], kalemler[a]["s"])))
                    pay_ = self._s122_dagit(tk, sira_, kp_, kart_pay.get(no, [])) if sira_ else {}
                    if pay_ != (self._s122_dagit(tk, belge_, kp_, kart_pay.get(no, [])) if belge_ else {}):
                        if ot_128:
                            neden.add("Mevcut Borç kartı %s carinin bütün açık borcunu (fatura / elle kayıt dışında kalem dahil — S128) içine aldı ve kartın %d'si ödendi — 'eskiden yeniye' vade sırası"
                                      " ile belge tarihi sırası ödemeyi farklı kalemlere düşürüyor — BİLİNEN SINIR (kullanıcı kararı S125 = C) SK-23 (§22 Y10-4, §24 Y12-8)" % (no, kp_))
                        elif ot_fat:
                            neden.add("Mevcut Borç kartı %s carinin bütün açık borcunu (fatura dahil — S126) içine aldı ve kartın %d'si ödendi — 'eskiden yeniye' vade sırası ile belge tarihi"
                                      " sırası ödemeyi farklı kalemlere düşürüyor — BİLİNEN SINIR (kullanıcı kararı S125 = C) SK-23 (§22 Y10-4, §23 Y11-8)" % (no, kp_))
                        elif any(x_ in self.faturalar for x_ in tk):
                            # bakım 23 (§35 Y23-5): S200 kartı (önce elle borçlar, eksik kısım faturalardan) — içine alma sırası ↔ belge tarihi sırası ödemeyi farklı kalemlere düşürüyor
                            neden.add("Mevcut Borç kartı %s elle borçları ve eksik kısmı faturalardan içine aldı (S200) ve kartın %d'si ödendi — içine alma sırası ile belge tarihi sırası ödemeyi farklı"
                                      " kalemlere düşürüyor — BİLİNEN SINIR (kullanıcı kararı S125 = C) SK-23 (§22 Y10-4, §35 Y23-5)" % (no, kp_))
                        else:
                            neden.add("Mevcut Borç kartı %s birden çok elle borcu içine aldı ve kartın %d'si ödendi — 'eskiden yeniye' vade sırası ile belge tarihi sırası ödemeyi farklı elle"
                                      " borçlara düşürüyor — BİLİNEN SINIR (kullanıcı kararı S125 = C) SK-23 (§22 Y10-4)" % (no, kp_))
                        s122_iz[no] = "sus"
                        continue
                for x_ad, x_t in tk.items():
                    if x_ad in acik:
                        acik[x_ad] += x_t - pay_.get(x_ad, 0)
                    if ot_fat and tur_[x_ad] == "f":
                        s126_fpay[x_ad] = pay_.get(x_ad, 0)
                        if self.mut == 274 and x_ad in acik:
                            kuyruk_kalan[x_ad] = acik[x_ad]  # mutant 274: kartın içindeki faturanın açığı kuyrukta (kendi vadesiyle) de sayılır — gecikmiş / takvim değişir
                    if ot_128 and tur_[x_ad] == "o":
                        s128_opay[x_ad] = pay_.get(x_ad, 0)
                        if self.mut == 279:
                            kuyruk_kalan[x_ad] = kuyruk_kalan[x_ad] + x_t - pay_.get(x_ad, 0)  # mutant 279: öbür türün defter kalanı kuyrukta da sayılır — gecikmiş / takvim değişir
                    if self.mut == 268:
                        kuyruk_kalan[x_ad] = max(0, kuyruk_kalan[x_ad] - pay_.get(x_ad, 0))  # mutant 268: pay kuyruktan da düşer
                if self.mut == 269 and kp_ > 0:
                    kart_pay[no] = [0] * len(kart_pay[no])  # mutant 269: dağıtılan ödeme kartın ödeneninden düşer
                continue
            if len(tk) != 1:
                neden.add("Mevcut Borç kartı %s birden çok kalemi tüketti (dağılım kararda yok)" % no)
                continue
            (x_ad, x_t), = tk.items()
            if x_ad in acik:
                # bakım 6 (S101): kartın avansla ödenmiş sayılan kısmı tüketilen kalemin ödemesi değildir
                acik[x_ad] += max(0, x_t - (sum(kart_pay.get(no, [])) - onceden.get(no, 0)))
        for no in eksik:
            sk41_ = (self.kartlar.get(no) or {}).get("_sk41")
            if sk41_:
                # bakım 21b (§33 Y21b-8): kartın içine aldığı fatura iptal edildi, ama kart çok kalemli (a) / tahsilatsız (b) — S206 = A bu alanı söylemiyor; bugünkü susma, nedeni SK-41
                neden.add("Mevcut Borç kartı %s içine aldığı fatura iptal edildi ve kart %s — S206 = A ('kart kapanır, tahsilatı avans') bu karta da mı, kararda yok — KULLANICIYA SORULMALI %s (§33 Y21b-8; "
                          "kart açık borçtan büyük — EK-2B 32)" % (no, "başka kalem de içine almış" if sk41_ == "SK-41 (a)" else "tahsilatsız", sk41_))
                continue
            neden.add("Mevcut Borç kartı %s açık borçtan büyük (EK-2B 32)" % no + (" — eksik kısım avansla kapanmış borçtan karşılanmıyor (S101 kurulmaz)" if s101 else ""))
        for no, kt in self.kartlar.items():
            # bakım 7 (§19 Y7-2 (5)): satışla açılan kartlı caride başka Mevcut Borç kartı ya da kuyrukta açık elle kayıt / taksitsiz satış faturası / karşılıksız kalemi varsa
            # kâhinin K6.5 görünüm hesabı (kart carinin elle kaydını / faturasını kapsar) kurulamıyor — o cari C13.4 (11) düzeninde tanımsız (kural sorusu değil; kâhinin sınırı)
            if not (kt["aktif"] and kt["cari"] == cari and kt.get("satis") is not None):
                continue
            diger_kart = [n_ for n_, x in self.kartlar.items() if x["aktif"] and x["cari"] == cari and x["mevcut"] and x.get("satis") is None and x["toplam"] > 0]
            diger_acik = [ad for ad, k in kalemler.items() if k["kalan"] > 0 and k["tur"] == "n" and not k.get("kart") and ad != kt["satis"]
                          and (ad in satis or ad in self.hareketler or ad.startswith("kars:"))]
            if diger_acik and not diger_kart and self.k250:
                # bakım 8 (§20 Y8-2) [KULLANICI S110 A "stoktan satışta o satışı"]: kartın kapsamı yalnız kendi satışı — öbür açık borç kuyruk kalanıyla (Y7-2 (5)'in bu kolu KALKTI)
                s110 = True
                continue
            if diger_kart or diger_acik:
                neden.add("satışla açılan kart %s + carinin %s — kartın kapsamı / görünümü (K6.5) bu kâhinde kurulmadı (bakım 7 Y7-2 (5))"
                          % (no, "başka Mevcut Borç kartı (%s)" % ",".join(diger_kart) if diger_kart else "öbür açık borcu (%s)" % ",".join(sorted(diger_acik))))
        kaynak_say = sum(1 for q in kaynaklar if q["havuz"] in ("t", "d") and not q["ad"].startswith("s101serbest:")) + len(iadeler)
        # bakım 28 (§40 Y28-1): S255 bağının fazlası yoksa (hepsi gösterilen açığa) bağsız kaynak doğmadı — bugünkü bağ gibi sayılmaz
        kaynak_say -= sum(1 for x_ in s255_bag if ek15["s255"].get(x_["ad"], 0) >= x_["tutar"])
        iz_ = {"kaynak": kaynak_say, "kapanan": dict({iad: iade_kapanan[iad] + len(iz.get("iade:" + iad, ())) for _, _, iad in iadeler},
                                                     **{xn: len(iz.get("kap:" + xn, ())) for xn in stok})}
        son = {"kart": kart_pay, "neden": neden, "kalemler": kalemler, "kuyruk": kuyruk_kalan,
               "s110": s110 and not neden, "tuketilen": {no: dict(tk) for no, tk in tuketilen.items()},
               "s120": sorted(s120_kart),  # bakım 9 (§21): yalnız elle borçları eskiden yeniye içine alan kartlar (iz — sonucu değiştirmez)
               # bakım 25 (§37 Y25-7): S200 kartının gününde aday olan (iki ya da daha çok) taksitsiz satış faturası — kartın hangisini aldığı kararlarda açıkça yok (SK-45)
               "s200sec": {t_["kart"]: [a_ for a_ in t_["s110"][1] if a_ in self.faturalar] for t_ in tuketimler
                           if t_.get("s110") and t_["s110"][0] == "s200" and sum(1 for a_ in t_["s110"][1] if a_ in self.faturalar) >= 2},
               "s122": dict(s122_iz),  # bakım 10 (§22): S122 alanındaki kartlar (iz — sonucu değiştirmez); bakım 11 (§23): "s126" / "s126f" / "sk25"
               "s126_fpay": dict(s126_fpay),  # bakım 11 (§23): S126 kartında faturalara düşen pay (yalnız mutant 273)
               "s128_opay": dict(s128_opay),  # bakım 12 (§24): S128 kartında öbür türlere düşen pay (yalnız mutant 278)
               # bakım 5 (_s98_dis): bağsız kaynakların günü, kapattığı kalemler ve artanı (yalnız iz — sonucu değiştirmez); bakım 6: S101 avansla ödenmiş sayılan kısım
               "kaynak": [(q["ad"], q["d"]) for q in kaynaklar], "iz": {q: set(v) for q, v in iz.items()}, "kaynak_kalan": dict(kalan_q), "onceden": dict(onceden),
               # bakım 15 (§26): kalem başına para DIŞI kapatıcı payı (S151 / SK-32), kendi tahsilatının fazlası olan kartlar (S141 / S144 (c))
               "pd": {a_: dict(v_) for a_, v_ in ek15["pd"].items()}, "kartfazla": sorted(kartfazla_no),
               # bakım 28 (§40): S255 alanında kart sonrası uygulanan bağlar (ad → gösterilen açığa düşen), S254 susmasındaki kartlar (toplamları _sus17 susturur)
               "s255": {x_["ad"]: ek15["s255"].get(x_["ad"], 0) for x_ in s255_bag}, "s254": sorted(s254_kart),
               # bakım 29 (§41 Y29-2): karşı tarafın her bağsız Ödeme anında açık PARA kaynakları (alınan avans) ve Ödeme'lerin bu kaynaklardan kapattığı
               "s266anlik": ek15["s266anlik"], "s266emis": dict(ek15["s266emis"]),
               # bakım 32 (§44 Y32-4 (c)): dönem kilidi L varken L günü sonundaki açık kalemlerin kuyruk kalanı (öz test değişmezi — > L bağlar kilitli dönemi kaydırmaz)
               "kesim": ek15.get("kesim"), "kilit": L_,
               # bakım 40 (§52 Y40-6): kilitten sonra yazılmış iadenin taksitli faturanın kendi kartında kapattığı taksitler (iade → {taksit: tutar})
               "ks47": ek15["ks47"],  # bakım 47 (§59 Y47-1)
               "kc40dag": kc40_dag}
        return {"acik": acik, "Gp": Gp, "nA": nA, "artik": sum(kalan_q.values()), "iz": iz_, "son": son, "onceden": onceden, "onceden_kalem": onceden_kalem,
                "tasma": tasma, "neden": neden, "eksik": dict(eksik)}

    def _borc_tarafi_250(self, cari, Gp, nA, m28=None):
        """C13.4 (9) borç tarafı (carinin alacakları) — aynı kurallar; KS8 (müşteriye iade geri ödemesi) 2.4.6 aynen, kuyruğun içinde."""
        kalemler, kaynaklar = {}, []
        alis = set()
        for ad, f in self.faturalar.items():
            if f["cari"] == cari and f["durum"] == "kesildi" and f["tur"] == "alis":
                kalemler[ad] = {"d": f["tarih"], "v": f.get("sonOdeme") or f["tarih"], "s": (f["seq"], 0), "kalan": f["tutar"], "tur": "n", "kart": None}
                alis.add(ad)
        for hn, h in self.hareketler.items():
            if h["cari"] == cari and h["aktif"] and (h["tur"] == "alacak" or (h["tur"] == "acilis" and h["yon"] == "alacak")):
                kalemler[hn] = {"d": h["tarih"], "v": h.get("vade") or h["tarih"], "s": (h["seq"], 0), "kalan": h["tutar"], "tur": "n", "kart": None}
        R = sorted(self._iade_kalemleri(cari)) if (nA is not None and self.k246) else []
        notR, netR = self._iade_parcalari(R, nA or {})
        ia = {ad for _, ad, _ in R}
        tarih_of = {ad: (self.faturalar[ad]["tarih"], self.faturalar[ad]["seq"]) if ad in self.faturalar else (self.kapaticilar[ad]["tarih"], self.kapaticilar[ad]["seq"])
                    for _, ad, _ in R}
        for _, ad, _ in R:
            if notR[ad] > 0:
                d, s = tarih_of[ad]
                kalemler["not:" + ad] = {"d": d, "v": d, "s": (s, 0), "kalan": notR[ad], "tur": "a", "kart": None}
        baglar = defaultdict(list)
        geri_bag = defaultdict(list)
        for on, o in self.odemeler.items():
            if o["cari"] != cari or not o["aktif"]:
                continue
            if o["fatura"] and o["fatura"] in alis:
                baglar[o["fatura"]].append((o["tarih"], (o["seq"], 0), o["tutar"], on))
            elif o["fatura"] and o["fatura"] in ia:
                geri_bag[o["fatura"]].append((o["tarih"], (o["seq"], 0), o["tutar"], on))  # K-d: Kapatılacak Fatura = iade belgesi
            else:
                kaynaklar.append({"ad": on, "d": o["tarih"], "s": (o["seq"], 0), "tutar": o["tutar"], "havuz": "o"})
        for en, e in self.evraklar.items():
            if e["durum"] == "ciro" and e["ciroCari"] == cari:
                # K-e (2.4.6): ciro da iade geri ödemesi olabilir ('o'); C13.4 (4): ciro kendi tarihinde
                kaynaklar.append({"ad": "ciro:" + en, "d": e.get("ciroTarih", e["tarih"]), "s": (e.get("ciroSeq", e["seq"]), 0), "tutar": e["tutar"], "havuz": "o"})
        # bakım 32 (§44 Y32-4 (a)) [KULLANICI 2B-S2 / 28 = A + S-T4-1 = A; S68 = A — iki taraf aynı kural]: > L faturaya bağlı Ödeme hedefin (≤ L alış faturası) L itibarıyla açık kısmını kapatır.
        # m28 {"haric"}: L itibarıyla açık kısmın hesabı (> L bağlar yok) — yalnız L günü sonundaki kuyruk kalanını döndürür. Mutant 401: borç tarafında kural yok.
        # bakım 34 (§46 Y34-6): kilit zinciri — alacak tarafıyla aynı halka düzeni (m28 {"haric", "Z", "kesim"} özyinelemeli; tek kilitte bakım 32 aynen)
        Z_ = m28["Z"] if m28 is not None else ([] if self.mut == 401 else self._zincir250())
        L_ = m28["kesim"] if m28 is not None else (Z_[-1] if Z_ else "")
        if m28 is not None:
            for h_ in list(baglar):
                baglar[h_] = [b_ for b_ in baglar[h_] if b_[3] not in m28["haric"]]
        seviye_ = []
        for i_, Li_ in enumerate(Z_):
            gec_ = (lambda d_, L=Li_: d_ >= L) if self.mut == 400 else (lambda d_, L=Li_: d_ > L)
            post_ = {b_[3]: b_[0] for h_, l_ in baglar.items() if h_ in alis and kalemler[h_]["d"] <= Li_ for b_ in l_ if gec_(b_[0])
                     and not (self.mut == 411 and (self.odemeler.get(b_[3]) or {}).get("mahsup"))}  # bakım 33 (§45 Y33-5): Mahsup Et'in alış bağı — mutant 411
            if not any(self._lb(Z_, d_) == Li_ for d_ in post_.values()):
                continue
            an_ = self._borc_tarafi_250(cari, Gp, nA, m28={"haric": frozenset(set(post_) | (set(m28["haric"]) if m28 is not None else set())), "Z": Z_[:i_], "kesim": Li_})
            seviye_.append({"L": Li_, "Z": Z_, "cap": {h_: an_[h_] for h_ in baglar if h_ in an_}})
            self._iz15[cari].add("m28")
        sinir28 = seviye_ or None
        self._baglar250({k: v for k, v in kalemler.items() if k in alis}, baglar, kaynaklar, "o", sinir=sinir28, tum=kalemler)
        g = defaultdict(int)
        for ad, liste in geri_bag.items():
            for d, s, tutar, on in sorted(liste):
                x = min(notR[ad], tutar)
                notR[ad] -= x
                if "not:" + ad in kalemler:
                    kalemler["not:" + ad]["kalan"] -= x
                y = min(netR[ad], tutar - x)
                netR[ad] -= y
                g[ad] += x + y
                if tutar - x - y > 0:
                    kaynaklar.append({"ad": "gerifazla:" + on, "d": d, "s": s, "tutar": tutar - x - y, "havuz": "o"})
        alis_iade = []
        for xn, x in self.kapaticilar.items():
            if x["aktif"] and x["cari"] == cari and x["tur"] == "alis_iade":
                kaynaklar.append({"ad": "kap:" + xn, "d": x["tarih"], "s": (x["seq"], 0), "tutar": x["tutar"] - Gp.get(xn, 0), "havuz": "d"})
                alis_iade.append(xn)
        # C14.1 [KULLANICI S68 A, 06.11 12:16 — SK-4 kapandı]: "bizim bağlamadan yaptığımız ödeme (tedarikçiye, iade bedeli, ciro) vadesi en önce gelen kalemi kapatır (S2'nin
        # simetriği; tek yükümlülük kuyruğu iki yönde)" — borç tarafı kuyruğu da vade → belge → yazım sırasıyla (kuyruk sırası kalemin özelliği; kaynağa göre ayrı sıra yok).
        # Mutant 214 (S68 B): 2.4.5 K-b kayıt tarihi + yazım sırası (bakım 1'in "B dalı").
        st266 = self._onbellek.get(("s266", cari)) if self.k250 else None
        kip266 = (st266 or {}).get("kip")
        parca266 = (st266 or {}).get("parca") or {}
        if kip266 == "a":
            # bakım 29 (§41 Y29-3 (b)) [S266 = A — S104 A]: alınan avans parçası borç tarafının kuyruğunda alacak yönlü kalemlerle TEK vade sırasında (vade = belge = tahsilat günü);
            # her Ödeme yalnız kendi ANINDAKİ açık tutarı kadar (tavan — alacak tarafının zaman çizelgesinden; Y29-2), yalnız kendisinden SONRA gelen Ödeme kapatır (S98 yönü değil — Y29-5)
            for j, (d_j, s_j, t_j) in parca266.items():
                # bakım 52 (§64 Y52-1): işaretli ödeme alınan parayı tek vade sırasında değil EN SON kapatır (aşağıda)
                tv = {q: c_[j] for q, c_ in (st266.get("cap") or {}).items() if j in c_ and not self._gider_mi(q)}
                kalemler["s266:" + j] = {"d": d_j, "v": d_j, "s": s_j, "kalan": t_j, "tur": "v", "kart": None, "tavan": tv}
        ek266 = {"s266kap": {}}
        kalan_q, odenen, _t, iz, _e, *_ = self._tyk(kalemler, [], kaynaklar, {"n": ["d", "o"], "a": ["o"], "v": ["o"]}, tarih_sirasi=self.mut == 214, ek=ek266, kesim=L_ or None)
        if m28 is not None:
            return ek266.get("kesim") or {}  # bakım 32 (§44 Y32-4): yalnız L itibarıyla açık kısım (yan etkisiz — durum yazılmadan döner)
        self._kesim250b = ek266.get("kesim")
        alinan266 = defaultdict(dict)
        for (pa, q), x in ek266["s266kap"].items():
            if x > 0:
                alinan266[q][pa[len("s266:"):]] = x
        for _, ad, _ in R:
            g[ad] += odenen.get("not:" + ad, 0)
        kalan_o = sorted((q["d"], q["s"], q["ad"]) for q in kaynaklar if q["havuz"] == "o" and kalan_q[q["ad"]] > 0)
        for _, ad, _ in R:
            for _d, _s, qa in kalan_o:
                x = min(kalan_q[qa], netR[ad])
                kalan_q[qa] -= x
                netR[ad] -= x
                g[ad] += x
        if kip266 == "b":
            # bakım 29 (§41 Y29-3 (a)) [S266 = A]: iade geri ödemesinin kuralları DEĞİŞMEDEN (K-b, KS8.1 ikinci aşama, KS8.2), K-a'nın 'fazlası' (bugün verilen avans) Ödeme'nin ANINDA açık
            # alınan avansı vade sırasıyla (eski parça önce) kapatır — tavan alacak tarafının zaman çizelgesinden (Y29-2)
            kalan_j = {j: t_j for j, (_d, _s, t_j) in parca266.items()}
            for _d, _s, qa in sorted((q["d"], q["s"], q["ad"]) for q in kaynaklar if q["havuz"] == "o" and kalan_q[q["ad"]] > 0):
                cap_q = (st266.get("cap") or {}).get(qa, {})
                for j in sorted(parca266, key=lambda j_: (parca266[j_][0], parca266[j_][1])):
                    x = min(kalan_q[qa], cap_q.get(j, 0), kalan_j[j])
                    if x > 0:
                        kalan_q[qa] -= x
                        kalan_j[j] -= x
                        alinan266[qa][j] = alinan266[qa].get(j, 0) + x
        elif kip266 == "a":
            # bakım 52 (§64 Y52-1): işaretli ödemenin yükümlülüklerden ve iade borcundan (KS8.1 dahil) artanı alınan paraya
            for _d, _s, qa in sorted((q["d"], q["s"], q["ad"]) for q in kaynaklar if q["havuz"] == "o" and kalan_q[q["ad"]] > 0 and self._gider_mi(q["ad"])):
                for j in sorted(parca266, key=lambda j_: (parca266[j_][0], parca266[j_][1])):
                    x = min(kalan_q[qa], (st266.get("cap") or {}).get(qa, {}).get(j, 0), kalemler["s266:" + j]["kalan"])
                    if x > 0:
                        kalan_q[qa] -= x
                        kalemler["s266:" + j]["kalan"] -= x
                        alinan266[qa][j] = alinan266[qa].get(j, 0) + x
        self._son266b = {q: dict(v) for q, v in alinan266.items()}
        G = {ad: g[ad] for _, ad, _ in R}
        acik = {ad: kalemler[ad]["kalan"] for ad in kalemler if not ad.startswith(("not:", "s266:"))}
        nB = {xn: kalan_q["kap:" + xn] for xn in alis_iade}
        self._artik[("b", cari)] = sum(kalan_q.values())
        self._iz[("b", cari)] = {"kaynak": sum(1 for q in kaynaklar if q["havuz"] in ("o", "d")), "kapanan": {xn: len(iz.get("kap:" + xn, ())) for xn in alis_iade}}
        # bakım 4 C16.3 (S93 A): bu tarafta kalem kapatmadan artan borç yönlü ödeme satırları (verilen avans) — [(gün, kalan, havuz, ad)]; kuyruk_borc() önbelleğe alır
        self._son250b = sorted((q["d"], kalan_q[q["ad"]], q["havuz"], q["ad"]) for q in kaynaklar if kalan_q[q["ad"]] > 0)
        return acik, G, nB

    def tyk250(self, cari):
        """2.5.0: kuyruk hesabının yan çıktıları (kart ödenenleri, kuyruk kalanları, tanımsızlık nedenleri) — kuyruk() önbelleğinden."""
        self.kuyruk(cari)
        return self._onbellek[("t250", cari)]

    def kart_odenen(self, no, kt):
        """Kartın taksit başına ödeneni. 2.5.0 (C13.4 (3)(5)): kart tahsilatı + kart seçilmeden alınan tahsilatın kuyruk payı (S50). ≤ 2.4.9: kart tahsilatları (B1.2) en eski
        taksitten (mutant 12: en yeniden)."""
        items = self._kart_kalemleri(no, kt)
        if self.k250:
            pay = self.tyk250(kt["cari"])["kart"].get(no)
            if pay is not None:
                return pay
        odenen = sum(t["tutar"] for t in kt["tasinan"]) + kt.get("parca", 0)
        kalan = odenen
        sirali = list(range(len(items)))
        if self.mut == 12:
            sirali = list(reversed(sirali))
        pay = [0] * len(items)
        for i in sirali:
            d = min(items[i][1], kalan)
            pay[i] = d
            kalan -= d
        return pay

    def _gecikmis_brut(self, cari):
        """C13.5'in toplamı: carinin KENDİ tarafının kuyruğunda (karşı yönlü kalemlerle netleşmeden) vadesi geçen borç kalemlerinin kalanı. Ödeme Sözü DEĞİŞTİRMEZ; kartın tükettiği
        kalem kuyruk kalanıyla (taksitleri ayrı) sayılır. Mutantlar 209 (söz varken sayılmaz), 210 (vadesiz sayılmaz), 211 (vade günü sayılır)."""
        t = self.tyk250(cari)
        top = 0
        for ad, k in t["kalemler"].items():
            if k["tur"] != "n" or t["kuyruk"].get(ad, 0) <= 0:
                continue
            v = k["v"]
            if self.mut == 210 and not (k.get("vadeli") or k.get("kart")):
                continue
            if self.mut == 209 and k.get("beklenen") and k["beklenen"] >= self.bugun:
                continue
            if v < self.bugun or (self.mut == 211 and v == self.bugun):
                top += t["kuyruk"][ad]
        return top

    def _s149_kalemler(self, cari, gecikmis=False):
        """Bakım 15 (§26 Y15-16) [KULLANICI S149 = C]: vadesi BUGÜN ya da ileride, Ödeme Sözü (Beklenen) günü bugünden ÖNCE olan açık elle kayıtlar (gecikmis=True: yalnız borç yönlü)."""
        out = []
        kal = None
        for hn, h in sorted(self.hareketler.items()):
            if h["cari"] != cari or not h["aktif"] or h["tur"] not in ("borc", "alacak", "acilis"):
                continue
            if not (h.get("vade") and h["vade"] >= self.bugun and h.get("beklenen") and h["beklenen"] < self.bugun):
                continue
            if gecikmis and h.get("yon") != "borc":
                continue
            if kal is None:
                kal = self.kalanlar(cari)
            if kal.get(hn, h["tutar"]) > 0:
                out.append(hn)
        return out

    def _gecikmis_s139(self, cari):
        """Bakım 15 (§26 Y15-4) [KULLANICI S139 A]: şüpheli kayıtlı caride gecikmiş = Σ GÖRÜNEN kalem {vade < bugün} + Σ görünen verilen avans {ödeme günü < bugün} — C16.4'ün yalın olmayan kolu
        (tanım koşulları aynen), kuyruk kalanı yerine Şüpheli Alacağa alınan tutar düşülmüş görünen tutarla (S130 / S136). None: tanımsız. Mutantlar 288 (S139 B: şüpheli dahil — kuyruk),
        289 (yarım: taksit kalemleri kuyruk kalanıyla)."""
        s_ = self.s130(cari)
        if s_["gorunen"] is None:
            return None
        if self.mut == 288:
            return self.gecikmis250(cari)
        if self._capraz250(cari) or self._s98_dis(cari):
            return None
        t = self.tyk250(cari)
        self.kuyruk_borc(cari)
        avans = self._avans_kalemleri250(cari)
        notlar = sum(t["kuyruk"].get(ad, 0) for ad, k in t["kalemler"].items() if k["tur"] == "a")
        acik_borc = sum(t["kuyruk"].get(ad, 0) for ad, k in t["kalemler"].items() if k["tur"] == "n") + notlar + sum(x for _a, _d, _s, x in avans)
        if acik_borc == 0:
            return 0
        if notlar > 0 or acik_borc != self.bakiye(cari):
            return None
        g = s_["gorunen"]
        top = 0
        for ad, k in t["kalemler"].items():
            if k["tur"] != "n":
                continue
            x = t["kuyruk"].get(ad, 0) if (self.mut == 289 and k.get("kart")) else g.get(ad, t["kuyruk"].get(ad, 0))
            if x <= 0:
                continue
            if self.mut == 210 and not (k.get("vadeli") or k.get("kart")):
                continue
            if self.mut == 209 and k.get("beklenen") and k["beklenen"] >= self.bugun:
                continue
            if k["v"] < self.bugun or (self.mut == 211 and k["v"] == self.bugun):
                top += x
        for ad, d, _s, x in avans:
            if d < self.bugun or (self.mut in (211, 231) and d == self.bugun):
                top += g.get(ad, x)
        return top

    def gecikmis250(self, cari):
        """C16.4 [KULLANICI S92 A + (5) A + S93 A + S52 A + S1 A; BAŞ MİMAR M1e, M1f; EK-1 §1 adım 5] (C13.5'in formülünün YERİNE): B1 gecikmiş = Σ { NET kuyrukta açık borç yönlü
        kalemin kalanı : vade < bugün } — borç yönlü yükümlülük kalemlerinin net kalanı (karşı yönlü kalemler kendi belge tarihinde netleşmiş — C16.2) + netleşmemiş borç yönlü ödeme
        satırları (verilen avans; günü = vadesi = ödeme günü — C16.3). Dönüş kuruş ya da None (tanımsız — yazılmaz). Yalın caride iki yönlü tek kuyruktan (`net250`, okuma birliği);
        yalın olmayan caride (taksit kartı, iade …) kendi tarafının kuyruğu + verilen avans, ancak (ii) Σ açık borç − Σ açık alacak = bakiye değişmezi karşı yönde açık satır
        kalmadan tutuyorsa. Mutantlar: 227 eski C13.5 (min(net borç, brüt)); 212 ((5) B) brüt; 230 (S93 B) tedarikçide yok; 231 avans ödeme günü gecikmiş; 209–211 aynen."""
        if self.mut == 230 and self.cariler[cari]["tur"] != "musteri":
            return 0
        brut = self._gecikmis_brut(cari)
        if self.mut == 227:
            return min(max(0, self.bakiye(cari)), brut)
        if self.mut == 212:
            return brut

        def avans_gecikmis(d):
            return d < self.bugun or (self.mut in (211, 231) and d == self.bugun)

        if self._net_uygun(cari)[0]:
            N = self.net250(cari)
            if not N["birlik"] or N.get("s134") or N.get("m28sus"):
                return None  # bakım 14 (§25 Y14-13): S134 = C — kilitli netleşmenin geri alınması okumaya bağlı (BİLİNEN SINIR)
            top = 0
            for r in N["satirlar"]:
                if r["yon"] != "B" or r["kalan"] <= 0:
                    continue
                if r["sinif"] == "d":
                    return None  # açık alış iadesi notu (tedarikçinin iade bedeli borcu) gecikmişe girer mi — kararda yok (S93 "verilen avans"ı soruyor); kâhin yazmaz
                if r["sinif"] != "y":
                    top += r["kalan"] if avans_gecikmis(r["d"]) else 0
                    continue
                if self.mut == 210 and not r.get("vadeli"):
                    continue
                if self.mut == 209 and r.get("beklenen") and r["beklenen"] >= self.bugun:
                    continue
                if r["v"] < self.bugun or (self.mut == 211 and r["v"] == self.bugun):
                    top += r["kalan"]
            return top
        if self._capraz250(cari):
            nk = self._net_kart(cari)  # bakım 49 (§61 Y49-1): kart taksitleri iki yönlü tek kuyrukta
            if nk is not None:
                return sum(x[2] for x in self._net_kart_gecikmis(nk))
            return None  # C16.2 tanım alanı dışı: karşı yönlü kalem var, cari yalın değil
        if self._s98_dis(cari):
            return None  # bakım 5 Y5-7: verilen avans + sonraki bağsız alacak yönlü satır — S98 tek taraflı kuyrukta kurulmuyor
        t = self.tyk250(cari)
        self.kuyruk_borc(cari)
        avans = [(d, x) for d, x, havuz, _ad in self._onbellek[("b250", cari)] if havuz == "o"]
        notlar = sum(t["kuyruk"].get(ad, 0) for ad, k in t["kalemler"].items() if k["tur"] == "a")
        acik_borc = sum(t["kuyruk"].get(ad, 0) for ad, k in t["kalemler"].items() if k["tur"] == "n") + notlar + sum(x for _d, x in avans)
        if acik_borc == 0:
            return 0
        if notlar > 0 or acik_borc != self.bakiye(cari):
            return None  # açık alış iadesi notu (kararda yok) ya da karşı yönde açık satır kalıyor ((ii) kendi tarafının kuyruğuyla tutmuyor)
        return brut + sum(x for d, x in avans if avans_gecikmis(d))

    # ───────────────────────── 2.5.5 bakım 49 (KARARLAR.md §61 Y49-1): kart taksitleri iki yönlü tek kuyrukta
    def _net_kart_gecikmis(self, nk):
        """Gecikmiş kalemler [(ad, vade, kalan, vadeli)] — borç yönlü kalem ve verilen avans, vade < bugün (C16.4'ün ölçüsü)."""
        return [(r["ad"] if r["sinif"] == "y" else "avans:" + r["ad"], r["v"], r["kalan"], bool(r.get("vadeli")))
                for r in nk["satirlar"] if r["yon"] == "B" and r["kalan"] > 0 and r["v"] < self.bugun]

    def _net_kart(self, cari):
        """§61 Y49-1 [KULLANICI 1.1 A + 22.12 yanıtı + S92 A]: karşı yönlü kalemi (alış, Alacak Yaz, alacaklı Açılış) olan KARTLI caride bütün satırlar iki yönlü tek kuyrukta (§16–§18): kart
        taksitleri borç yönlü kalem, karttan tahsilat kartının bağı (C13.4 (3)), Mevcut Borç kartının içine aldığı kısım alttaki kalemden düşülmüş (M1e). Dönüş {satirlar, kalan: {taksit: kuruş}}
        ya da None (kâhin kurmaz): kuyruk tanımsız, tabloya bağlı cari, fatura iadesi, şüpheli dışı kapatıcı + Ödeme, dönem kilidi, karta girmiş / taksitli faturaya bağlı ödeme, Düzenle'nin
        tanımsız kolları, avansla kapanmış borca kart (S101), kartın içine aldığı kısım kart açılırken NET açıktan büyük (SK-18). Mutantlar 507, 508."""
        a = ("netkart", cari)
        if a not in self._onbellek:
            self._onbellek[a] = None if self.mut == 507 else self._net_kart_kur(cari)
        return self._onbellek[a]

    def _net_kart_kur(self, cari):
        t = self.tyk250(cari)
        kartlar = {no: kt for no, kt in self.kartlar.items() if kt["aktif"] and kt["cari"] == cari}
        fat = {ad: f for ad, f in self.faturalar.items() if f["cari"] == cari and f["durum"] == "kesildi"}
        taksitli = {ad for ad, f in fat.items() if f["tur"] == "satis" and f["taksitli"]}
        if any(h.get("hay55") and not h["aktif"] for h in self.hareketler.values() if h["cari"] == cari):
            return None  # bakım 55 (§67 Y55-9): silinmiş işin parası iki yönlü kuyrukta kurulmadı — kâhinin sınırı
        if not self._capraz250(cari) or not (kartlar or taksitli) or t["neden"] or self.cariler[cari].get("kayit") is not None or self._zincir250():
            return None
        if any(f["tur"] == "iade" or f.get("_kendiSus") or f.get("s234sus") for f in fat.values()) or any((t.get("onceden") or {}).values()):
            return None
        if any(kt.get("aktarim") or kt.get("aktar") or kt.get("parca") or kt.get("_s234susKart") for kt in kartlar.values()):
            return None
        odeme = any(o["aktif"] and o["cari"] == cari for o in self.odemeler.values()) or any(e["durum"] == "ciro" and e["ciroCari"] == cari for e in self.evraklar.values())
        kap = [(xn, x) for xn, x in self.kapaticilar.items() if x["aktif"] and x["cari"] == cari and x["tur"] in ("stok_iade", "alis_iade", "degersiz")]
        if kap and (odeme or any(x["tur"] == "alis_iade" for _n, x in kap)):
            return None
        tuk = {no: tk for no, tk in (t.get("tuketilen") or {}).items() if no in kartlar}
        kartta = {ad for tk in tuk.values() for ad, x in tk.items() if x}
        for q in [x for x in self.tahsilatlar.values() if x["aktif"] and x["cari"] == cari and not x.get("fkart")] + [e for e in self.evraklar.values() if e["cari"] == cari
                                                                                                             and e["durum"] not in ("silindi", "karsiliksiz")]:
            if q.get("fatura") in kartta | taksitli:
                return None
        temel = self._net_satirlar(cari)
        ada = {r["ad"]: r for r in temel}
        for ad in {q for q, x in self.tahsilatlar.items() if x["aktif"] and x["cari"] == cari and x.get("fkart")}:
            ada[ad]["fkart"] = self.tahsilatlar[ad]["fatura"]
        for xn, x in kap:
            if x["tur"] == "degersiz":
                temel.append(dict(ad="kap:" + xn, yon="A", sinif="d", d=x["tarih"], v=x["tarih"], s=(x["seq"], 0), kalan=x["tutar"]))
        for ad, k_ in t["kalemler"].items():
            if k_.get("kart") in kartlar:
                temel.append(dict(ad=ad, yon="B", sinif="y", d=k_["d"], v=k_["v"], s=k_["s"], kalan=k_["tutar0"], vadeli=True, kartno=k_["kart"]))
            elif ad in ada:
                ada[ad]["v"] = k_["v"]  # Kartı Kapat 'Borçta Kalsın': kendi kartının gecikme günü (§36 Y24-2)
        bicim, _o, d3 = self._okumalar5(temel)[0]
        f_ = self._k1_5 if bicim == "K1" else self._k2_5
        for no in sorted(tuk, key=lambda n: (kartlar[n]["tarih"], kartlar[n]["seq"])):
            an = (kartlar[no]["tarih"], (kartlar[no]["seq"], 0))
            # bakım 54 (§66 Y54-8) [KULLANICI S-258-42 = A]: kartın gününde yazılmış alacak satırı yazım sırasından bağımsız kart açıldıktan SONRA uygulanır (C13.4 (4) sınıf sırası). Mutant 546
            once = [dict(r) for r in temel if (r["d"], r["s"]) < an and not (r["yon"] == "A" and r["d"] == an[0] and self.mut != 546)]
            for oku in [x[1] for x in self._okumalar5(once)]:
                acik = {r["ad"]: r["kalan"] for r in f_([dict(r) for r in once], oku, d3) if r["yon"] == "B" and r["sinif"] == "y"}
                if any(x > acik.get(ad, 0) for ad, x in tuk[no].items()):
                    return None  # karşı kalem kart açılmadan borcu kartın aldığı kısmın altına indirmiş — kartın kabulü iki okumalı (SK-18)
            for ad, x in tuk[no].items():
                next(r for r in temel if r["ad"] == ad)["kalan"] -= x
        for r in sorted((r for r in temel if r["yon"] == "A" and r["kalan"] > 0), key=lambda r: (r["d"], r["s"])):
            t_ = self.tahsilatlar.get(r["ad"]) or {}
            alan, hedef = ("taksit_of", r["fkart"]) if r.get("fkart") else ("kartno", t_.get("kart"))
            if not hedef:
                continue
            for h in sorted((h for h in temel if h.get(alan) == hedef), key=lambda h: (h["v"], h["d"], h["s"])):
                x = min(h["kalan"], r["kalan"])
                h["kalan"] -= x
                r["kalan"] -= x
            r["sinif"] = "d" if r["kalan"] else r["sinif"]
        sonuc = []
        for bicim, oku, d3 in self._okumalar5(temel):
            rows = [dict(r) for r in temel]
            if self.mut == 508:
                for r in rows:
                    if r.get("kartno") or r.get("taksit_of"):
                        r["v0"], r["v"] = r["v"], "%08d" % (99999999 - int(r["v"].replace("-", "")))
            rows = f_(rows, oku, d3)
            for r in rows:
                r["v"] = r.pop("v0", r["v"])
            sonuc.append(rows)
        ozet = [[(r["ad"], r["kalan"]) for r in rows] for rows in sonuc]
        if any(o != ozet[0] for o in ozet[1:]):
            return None
        rows = sonuc[0]
        if sum(r["kalan"] if r["yon"] == "B" else -r["kalan"] for r in rows) != self.bakiye(cari):
            return None
        # bakım 56 (§68 Y56-7 / Y56-27): belge görünümü — alış ile satış netleşmeden (alışın kapattığı pay faturadan düşmez)
        bicim, oku, d3 = self._okumalar5(temel)[0]
        belge68 = defaultdict(int)
        for r in f_([dict(r) for r in temel], oku, d3, yy=False):
            ad = r.get("taksit_of") or r["ad"]
            if r["sinif"] == "y" and ad in fat:
                belge68[ad] += r["kalan"]
        return {"satirlar": rows, "belge68": dict(belge68), "kartta": kartta | taksitli, "kalan": {r["ad"]: r["kalan"] for r in rows if r.get("kartno") or r.get("taksit_of")}}

    # ───────────────────────── 2.5.0 bakım 4 (KARARLAR.md §16): S92 net görünüm (C16.2) ve S93 verilen avans (C16.3) — iki yönlü tek kuyruk, yalın caride, okuma birliğiyle
    def _capraz250(self, cari):
        """C16.2 (1): caride iki yönde de YÜKÜMLÜLÜK kalemi var mı (etkin kayıtlar; kapanıp kapanmadıkları zaman çizelgesine bağlı olduğundan varlığa bakılır)."""
        borc = (any(f["cari"] == cari and f["durum"] == "kesildi" and f["tur"] == "satis" for f in self.faturalar.values())
                or any(h["cari"] == cari and h["aktif"] and (h["tur"] == "borc" or (h["tur"] == "acilis" and h["yon"] == "borc")) for h in self.hareketler.values())
                or any(x["aktif"] and x["cari"] == cari and x["tur"] == "stok_satis" for x in self.kapaticilar.values())
                or any(e["durum"] == "karsiliksiz" and e.get("karsiliksizCari") == cari for e in self.evraklar.values())
                or any(kt["aktif"] and kt["cari"] == cari for kt in self.kartlar.values()))
        alacak = (any(f["cari"] == cari and f["durum"] == "kesildi" and f["tur"] == "alis" for f in self.faturalar.values())
                  or any(h["cari"] == cari and h["aktif"] and (h["tur"] == "alacak" or (h["tur"] == "acilis" and h["yon"] == "alacak")) for h in self.hareketler.values()))
        return borc and alacak

    def _iade_satir68(self, cari):
        """§68 Y56-27: iade faturaları iki yönlü kuyrukta — önce KENDİ satışının açık kısmını (önceki netleşmesi dahil) düşürür, artanı carinin alacağıdır."""
        return [dict(ad="iade:" + ad, yon="A", sinif="d", d=f["tarih"], v=f["tarih"], s=(f["seq"], 0), kalan=f["tutar"], ilk=f["asil"])
                for ad, f in self.faturalar.items() if f["cari"] == cari and f["durum"] == "kesildi" and f["tur"] == "iade"]

    def _iade_net68(self, cari):
        """§68 Y56-27 [KULLANICI S-258-122 = A, ikinci örnek]: faturadan iadeli iki yönlü caride net görünüm kurulur (None); S-258-123 = C: önceki iadenin alacağı dururken gelen ikinci iade — SUS."""
        iade = [f for f in self.faturalar.values() if f["cari"] == cari and f["durum"] == "kesildi" and f["tur"] == "iade"]
        if not self._capraz250(cari) or self._zincir250() or any(f.get("geri") for f in iade) or any(f["cari"] == cari and f["taksitli"] for f in self.faturalar.values()):
            return "fatura iadesi"
        satirlar = self._iade_satir68(cari)
        for r in satirlar:
            once = [dict(x) for x in self._net_satirlar(cari) + satirlar if (x["d"], x["sinif"] != "y", x["s"]) < (r["d"], True, r["s"])]
            _b, oku, d3 = self._okumalar5(once)[0]
            if any(x["ad"].startswith("iade:") and x["kalan"] > 0 for x in self._k2_5(once, oku, d3)) and self.mut != 568:
                return "fatura iadesi: önceki iadenin alacağı dururken gelen ikinci iade — BİLİNEN SINIR (kullanıcı kararı S-258-123 = C)"
        return None

    def _net_uygun(self, cari):
        """C16.2 tanım alanı: cari "yalın" mı — (True, None) ya da (False, neden). Yalın: taksitsiz satış / alış faturası, elle Borç / Alacak, Açılış, stok veresiye, karşılıksız borç
        kalemi, tahsilat / alınan evrak, Ödeme / ciro ve geri ödeme / geri tahsilat etkileşimi OLMAYAN faturasız stok Satış İadesi / Alış İadesi. Öbür durumlarda (taksit kartı, taksitli
        fatura, fatura iadesi, şüpheli / değersiz, KS8 / KS9 etkileşimi) iki yönlü tek kuyruk kararlardan TEK okumayla kurulamıyor — kâhin kurmaz."""
        a = ("nu", cari)
        if a in self._onbellek:
            return self._onbellek[a]
        neden = None
        kap = [x["tur"] for x in self.kapaticilar.values() if x["aktif"] and x["cari"] == cari]
        odeme_var = any(o["aktif"] and o["cari"] == cari for o in self.odemeler.values()) or any(e["durum"] == "ciro" and e["ciroCari"] == cari for e in self.evraklar.values())
        tahsilat_var = any(t["aktif"] and t["cari"] == cari for t in self.tahsilatlar.values()) \
            or any(e["cari"] == cari and e["durum"] not in ("silindi", "karsiliksiz") for e in self.evraklar.values())
        if self.cariler[cari].get("kayit") is not None:
            neden = "tabloya bağlı cari"
        elif any(kt["aktif"] and kt["cari"] == cari for kt in self.kartlar.values()):
            neden = "taksit kartı"
        elif any(f["cari"] == cari and f["durum"] == "kesildi" and f["tur"] == "iade" for f in self.faturalar.values()):
            neden = self._iade_net68(cari)
        elif any(f["cari"] == cari and f["durum"] == "kesildi" and f["tur"] == "satis" and f["taksitli"] for f in self.faturalar.values()) and self._capraz250(cari):
            # bakım 6 Y6-3 [KULLANICI S99 A]: karşı yönlü kalemi OLMAYAN caride taksitli fatura yalındır (taksitler tek kuyrukta); karşı yönlü kalemle — SK-15
            neden = "taksitli fatura + karşı yönlü kalem (S99 × (5) / S92 — KULLANICIYA SORULMALI SK-15, §18)"
        elif any(sp["cari"] == cari for sp in self.supheliler.values()) or "degersiz" in kap:
            neden = "şüpheli / değersiz alacak"
        elif "stok_iade" in kap and "alis_iade" in kap:
            neden = "iki yönde faturasız iade (K9.1)"
        elif "stok_iade" in kap and odeme_var:
            neden = "iade geri ödemesi etkileşimi (KS8)"
        elif "alis_iade" in kap and tahsilat_var:
            neden = "alış iadesi geri tahsilatı etkileşimi (KS9)"
        elif any(t["aktif"] and t["cari"] == cari and t["kart"] is not None for t in self.tahsilatlar.values()):
            neden = "kart tahsilatı"
        elif self.k250 and any(f["cari"] == cari and f.get("_kendiSus") for f in self.faturalar.values()):
            neden = "taksitli faturanın kendi kartında Düzenle — kararda yok (§38 SK-47 / SK-49, §39 SK-51)"  # bakım 26: kendi kartının planı tanımsız — iki yönlü kuyruk da kurulmaz
        self._onbellek[a] = (neden is None, neden)
        return self._onbellek[a]

    def _net_satirlar(self, cari, kesim=None, Z=None):
        """C16.2 / C16.3: yalın carinin bütün cari satırları — iki yönlü tek kuyruk. Satır: ad · yon "B" (cari borçlanır) | "A" (cari alacaklanır) · sinif "y" (yükümlülük kalemi) |
        "t" | "o" | "d" (ödeme satırı; §13'ün havuz adları) · d (belge günü) · v (vade; vadesizde d — S1 A) · s (yazım sırası) · kalan. Bağlar önce (C13.4 (3), (2) A): faturaya bağlı
        tahsilat / evrak / ödeme hedefini zamandan bağımsız kapatır; hedefi aşan kısım kendi gününde bağsız satırdır. Karşılıksız evrak kapatıcı değildir (S8 / B2.2)."""
        R = []

        def ekle(ad, yon, sinif, d, v, seq, tutar, alt=0, **ek):
            R.append(dict(ad=ad, yon=yon, sinif=sinif, d=d, v=v or d, s=(seq, alt), kalan=tutar, **ek))
            return R[-1]

        satis, alis = {}, {}
        for ad, f in self.faturalar.items():
            if f["cari"] != cari or f["durum"] != "kesildi":
                continue
            if f["tur"] == "satis" and f["taksitli"]:
                # bakım 6 Y6-3 [KULLANICI S99 A]: taksitli faturanın taksitleri borç yönlü yükümlülük kalemleri (vade = taksit tarihi); faturaya bağ yok
                for kad, vade, tutar, i in self._taksit_plani(ad, f):
                    ekle(kad, "B", "y", f["tarih"], vade, f["seq"], tutar, alt=i, vadeli=True, taksit_of=ad)
                if f.get("artis") and self.k250:
                    # bakım 25 (§37 Y25-6) [S242 = A]: Düzenle artışı kendi kartının dışında, faturanın günüyle (vade) — Düzenle anında doğan borç kalemi
                    ekle("artis:" + ad, "B", "y", f["artisD"], f["tarih"], f["artisS"], f["artis"], taksit_of=ad)
            elif f["tur"] == "satis":
                satis[ad] = ekle(ad, "B", "y", f["tarih"], f.get("sonOdeme") or f["tarih"], f["seq"], f["tutar"] + (f.get("duzFazla", 0) if self.k250 else 0))
            if f["tur"] == "satis" and f.get("duzFazla") and self.k250:
                # bakım 25 (§37 Y25-5) [S241 = A]: Düzenle kesintisinin karta sığmayan kısmı carinin avansı — iade kesintisi gibi (Düzenle'nin gününde bağsız para dışı satır)
                ekle("duzfazla:" + ad, "A", "d", f["duzD"], f["duzD"], f["duzS"], f["duzFazla"])
            elif f["tur"] == "alis":
                alis[ad] = ekle(ad, "A", "y", f["tarih"], f.get("sonOdeme") or f["tarih"], f["seq"], f["tutar"])
        for hn, h in self.hareketler.items():
            if h["cari"] == cari and h["aktif"] and h["tur"] in ("borc", "alacak", "acilis"):
                ekle(hn, "B" if h["yon"] == "borc" else "A", "y", h["tarih"], h.get("vade") or h["tarih"], h["seq"], h["tutar"],
                     vadeli=bool(h.get("vade")), beklenen=h.get("beklenen") or "")
        for xn, x in self.kapaticilar.items():
            if not x["aktif"] or x["cari"] != cari:
                continue
            if x["tur"] == "stok_satis":
                ekle(xn, "B", "y", x["tarih"], x["tarih"], x["seq"], x["tutar"])
            elif x["tur"] == "stok_iade":
                ekle("kap:" + xn, "A", "d", x["tarih"], x["tarih"], x["seq"], x["tutar"])
            elif x["tur"] == "alis_iade":
                ekle("kap:" + xn, "B", "d", x["tarih"], x["tarih"], x["seq"], x["tutar"])
        for en, e in self.evraklar.items():
            if e["durum"] == "karsiliksiz" and e.get("karsiliksizCari") == cari and self.mut != 218:
                ekle("kars:" + en, "B", "y", e["karsiliksizTarih"], e["karsiliksizTarih"], e["karsiliksizSeq"], e["tutar"])
            if e["cari"] == cari and e["durum"] not in ("silindi", "karsiliksiz"):
                ekle("evrak:" + en, "A", "t", e["tarih"], e["tarih"], e["seq"], e["tutar"], hedef=e["fatura"] if e["fatura"] in satis else None)
            if e["durum"] == "ciro" and e["ciroCari"] == cari:
                ekle("ciro:" + en, "B", "o", e.get("ciroTarih", e["tarih"]), None, e.get("ciroSeq", e["seq"]), e["tutar"])
        for tn, t in self.tahsilatlar.items():
            if t["cari"] == cari and t["aktif"]:
                ekle(tn, "A", "t", t["tarih"], t["tarih"], t["seq"], t["tutar"], hedef=t["fatura"] if t["fatura"] in satis else None)
        for on, o in self.odemeler.items():
            if o["cari"] == cari and o["aktif"]:
                ekle(on, "B", "o", o["tarih"], o["tarih"], o["seq"], o["tutar"], hedef=o["fatura"] if o["fatura"] in alis else None, gider=bool(o.get("gider")), olcu=o.get("olcu"))
        if kesim:
            # bakım 32 (§44 Y32-4): L itibarıyla açık kısmın hesabı — yalnız ≤ L satırlar (> L bağ YOK)
            R = [r for r in R if r["d"] <= kesim]
            satis = {k_: v_ for k_, v_ in satis.items() if v_["d"] <= kesim}
            alis = {k_: v_ for k_, v_ in alis.items() if v_["d"] <= kesim}
        # bakım 32 (§44 Y32-4) [KULLANICI 2B-S2 / 28 = A + S-T4-1 = A]: L varken tarihi > L bağ ≤ L hedefin L itibarıyla açık kısmını kapatır (açık kısım = yalnız ≤ L satırlarla, kalemler
        # netleşmeden — belge görünümü, yy False — kurulan kuyruğun hedef kalanı); fazlası kendi gününde bağsız. Hedef L'de karşı yönlü kalemle netleşmişse (net ↔ belge ayrışır) kâhin SUSAR (SK-60).
        # bakım 34 (§46 Y34-6): kilit zinciri — halka başına L_i itibarıyla açık kısım (kesim çağrısında alt halkalar Z kendi L'leriyle kırpılır); tek kilitte bakım 32 aynen
        Z_ = list(Z or []) if kesim else self._zincir250()
        sev28 = []
        for i_, Li_ in enumerate(Z_):
            if any(r.get("hedef") and self._lb(Z_, r["d"]) == Li_ and (satis.get(r["hedef"]) or alis.get(r["hedef"]) or {"d": "9999"})["d"] <= Li_ for r in R):
                RL = self._net_satirlar(cari, kesim=Li_, Z=Z_[:i_])
                bicim_, oku_, d3_ = self._okumalar5(RL)[0]
                f_ = self._k1_5 if bicim_ == "K1" else self._k2_5
                capB = {r["ad"]: r["kalan"] for r in f_([dict(r) for r in RL], oku_, d3_, yy=False) if r["sinif"] == "y"}
                capN = {r["ad"]: r["kalan"] for r in f_([dict(r) for r in RL], oku_, d3_) if r["sinif"] == "y"}
                for had in [h_ for h_ in list(satis) + list(alis) if h_ in capB]:
                    if capB[had] != capN.get(had) and any(r.get("hedef") == had and self._lb(Z_, r["d"]) == Li_ for r in R) and self.mut != 406:
                        self._onbellek[("m28sus", cari)] = "fatura %s dönem kilidinde (%s) karşı yönlü kalemle netleşmiş; kilitten sonra ona bağlı ödeme var — L itibarıyla açık kısım netleşmeli mi netleşmesiz mi " \
                            "kararda yok — BİLİNEN SINIR (kullanıcı kararı SK-60 = C) SK-60 (§44, §45 Y33-4)" % (had, Li_)
                sev28.append({"L": Li_, "cap": dict(capB)})
                self._iz15[cari].add("m28")
        if self.k250:
            # bakım 56 (§68): taksitli faturanın KENDİ kartına alınan para önce o kartın taksitlerini vade sırasıyla kapatır (C13.4 (3) "bağlar önce") — net görünümde de
            for q in sorted((r for r in R if (self.tahsilatlar.get(r["ad"]) or {}).get("fkart") and r["sinif"] == "t"), key=lambda r: (r["d"], r["s"])):
                for hk in sorted((r for r in R if r.get("taksit_of") == self.tahsilatlar[q["ad"]]["fatura"] and not r["ad"].startswith("artis:")), key=lambda r: (r["v"], r["s"])):
                    x = min(hk["kalan"], q["kalan"])
                    hk["kalan"] -= x
                    q["kalan"] -= x
        for hedefler in (satis, alis):
            for had, hk in hedefler.items():
                for q in sorted((r for r in R if r.get("hedef") == had), key=lambda r: (r["d"], r["s"])):
                    x = min(hk["kalan"], q["kalan"])
                    lv28 = next((v_ for v_ in sev28 if had in v_["cap"] and self._lb(Z_, q["d"]) == v_["L"]), None)
                    if (lv28 is not None and not (self.mut == 401 and hedefler is alis)
                            and not (self.mut == 411 and (self.tahsilatlar.get(q["ad"]) or self.odemeler.get(q["ad"]) or {}).get("mahsup"))):  # bakım 33 (§45 Y33-5): mutant 411 — net görünümde de
                        x0_ = x
                        x = min(x, lv28["cap"][had])
                        lv28["cap"][had] -= x
                        if self.mut == 399 and x < x0_:
                            # mutant 399: fazlası bağsız değil — zamandan bağımsız, hedeften sonraki aynı yönlü açık kalemlere (S2) bağ gibi
                            fz_ = q["kalan"] - x
                            for r_ in sorted((r_ for r_ in R if r_["sinif"] == "y" and r_["yon"] == hk["yon"] and r_["ad"] != had and r_["kalan"] > 0),
                                             key=lambda r_: self._anahtar250(r_["v"], r_["d"], r_["s"])):
                                y_ = min(fz_, r_["kalan"])
                                r_["kalan"] -= y_
                                q["kalan"] -= y_
                                fz_ -= y_
                    hk["kalan"] -= x
                    q["kalan"] -= x
                    if q["kalan"] > 0 and q["yon"] == "A":
                        q["sinif"] = "d"  # §13: tahsilatın bağ fazlası 'd' havuzunda (öncelik 2.4.9'daki gibi); borç tarafında bağ fazlası 'o'
        return R

    # ───────────────────────── 2.5.0 bakım 5 (KARARLAR.md §17): S95 / S96 / S97 / S98 — iki yönlü tek kuyruğun kararlarla birlikte okunuşu (Y5-1) ve kalan okumalar (SK-9 … SK-12)
    @staticmethod
    def _ertesi5(iso, n=1):
        import datetime
        return (datetime.date.fromisoformat(iso) + datetime.timedelta(days=n)).isoformat()

    def _olay5(self, r):
        """Olay sırası (S97 A — Y5-1 (a)): gün → önce o günün yükümlülük kalemleri (iki yönde), sonra ödeme satırları → yazım sırası (ders 31). Mutant 207 (HAVUZ): ödeme satırları en sonda."""
        return (("~" if (self.mut == 207 and r["sinif"] != "y") else "") + r["d"], 0 if r["sinif"] == "y" else 1, r["s"])

    def _oncelik5(self, gelen_yon, oku):
        """Gelen satırın karşısındaki açık satırların sırası (anahtar işlevi). Gelen alacak yönlü (A): borç yönlü kalemler VE verilen avans TEK vade sırası (S98 A — Y5-2; avansın vadesi =
        belge günü = ödeme günü); faturasız Alış İadesi alacağımız (borç yönlü 'd' satırı) SK-12 okumasıyla: 'vade' aynı sıra | 'iade-once' önce (C13.4 (10)). Gelen borç yönlü (B): alacak
        yönlü kalemler ve alınan avans (SK-11 — S98'in kapsamı dışında): 's2' hepsi vade sırası | 'yukumluluk' önce kalemler | 'odeme' önce avans satırları; ödeme satırları arasında §13
        C13.4 (10) havuz önceliği ('d' önce), sonra gün. Mutantlar: 237 (S98 B), 240 (S98 sınırı: avansın vadesi ertesi gün), 206 / 214 (sıra)."""
        havuz = {"d": 0, "t": 1, "o": 1}

        def k_of(o):
            if o["sinif"] != "y":
                if self.mut == 240 and o["yon"] == "B" and o["sinif"] == "o":
                    return (self._ertesi5(o["d"]), o["d"], o["s"])
                if self.mut == 250 and o["yon"] == "A":
                    return (self._ertesi5(o["d"]), o["d"], o["s"])  # bakım 6 S104 sınırı: alınan avansın sıradaki vadesi ertesi gün
                return (o["d"], o["d"], o["s"])
            if self.mut == 214 and o["yon"] == "A":
                return (o["d"], o["d"], o["s"])
            return self._anahtar250(o["v"], o["d"], o["s"])

        if gelen_yon == "A":
            def anahtar(o):
                odeme = o["sinif"] != "y"
                if self.mut == 237:
                    return ((1, havuz[o["sinif"]]) if odeme else (0, 0)) + k_of(o)
                if oku["a"] == "iade-once" and o["sinif"] == "d":
                    return (0, 0) + k_of(o)
                return (1, 0) + k_of(o)
            return anahtar
        b = oku["b"]

        def anahtar_b(o):
            odeme = o["sinif"] != "y"
            if b == "s2":
                return (0, 0) + k_of(o)
            if b == "yukumluluk":
                return ((1, havuz[o["sinif"]]) if odeme else (0, 0)) + k_of(o)
            return ((0, havuz[o["sinif"]]) if odeme else (1, 0)) + k_of(o)
        return anahtar_b

    def _anah5(self, oku):
        """Bakım 6 (§18 Y6-1 / Y6-8): gelen satırın TÜRÜNE göre karşı satırların sırası. Gelen borç yönlü ÖDEME (Ödeme / ciro) [KULLANICI S104 A]: alacak yönlü kalemler ve alınan avans tek
        vade sırası ('s2'; mutant 247 (S104 B): 'yukumluluk'). Gelen borç yönlü KALEM: SK-17 okumasıyla (oku["b"] — kararda yok). Gelen alacak yönlü satır: S98 A + S105 A (oku["a"])."""
        a = self._oncelik5("A", oku)
        bk = self._oncelik5("B", oku)
        bo = self._oncelik5("B", dict(oku, b="yukumluluk" if self.mut == 247 else "s2"))
        # bakım 52 (§64 Y52-1) [KULLANICI S-PG-3 = A + S-255-37 = A]: İŞARETLİ ödeme (Gider Ödemesi) önce açık borçları (aynı sırayla), cariden alınan parayı EN SON kapatır; işaretsizde S104 A AYNEN. Mutant 530
        bg = lambda o: (1 if self._alinan_para(o["ad"]) else 0,) + bo(o)  # noqa: E731
        return lambda r: a if r["yon"] == "A" else (bk if r["sinif"] == "y" else (bg if r.get("gider") and (self.mut != 530 or r.get("olcu")) else bo))

    @staticmethod
    def _s99b(r, o):
        """Mutant 241 (S99 B): taksitli faturanın taksiti ile ödeme satırı (bağsız para) eşleşmez."""
        return bool((r.get("taksit_of") and o["sinif"] != "y") or (o.get("taksit_of") and r["sinif"] != "y"))

    @staticmethod
    def _tur5(r, o):
        """Uygulamanın türü: 'net' iki yükümlülük kalemi (S92 netleşmesi) · 'avans' alacak yönlü kalem ↔ verilen avans (SK-10) · 'kap' ödemenin kapaması (kesin — (1) A)."""
        if r["sinif"] == "y" and o["sinif"] == "y":
            return "net"
        if (r["sinif"] == "y" and r["yon"] == "A" and o["sinif"] == "o") or (o["sinif"] == "y" and o["yon"] == "A" and r["sinif"] == "o"):
            return "avans"
        return "kap"

    def _geri5(self, tur, gun, D, d3):
        """Bir uygulama D günündeki bağsız ödemeyle geri alınır mı (S95 A — Y5-1 (b)): yalnız iki kalemin netleşmesi (d3: verilen avansın kalemle kapanması da — SK-10), ÖNCEKİ bir günde
        yapılmışsa (ödemenin günündeki netleşme de — bakım 56, S-258-133 A; önceden S97 A: kesindi). Mutantlar: 234 (S95 B — hiç), 236 (S97 A — aynı gün geri alınmaz), 239 (sınır — yalnız iki gün ve öncesi)."""
        if self.mut == 234 or getattr(self, "_y53_s95yok", False) or not (tur == "net" or (d3 and tur == "avans")):
            return False
        kilit_ = getattr(self, "kilit", "")
        if getattr(self, "_s134b", False) and kilit_ and gun <= kilit_ < D:
            return False  # bakım 14 (§25 Y14-13) S134 B okuması (yalnız karşılaştırma için): kilitli günlerde yapılmış netleşme kilitten sonraki ödemeyle geri alınmaz
        # eski kural (S97 = A / S102 = A, §17 Y5-1 (b)): return gun < D — bakım 56 (§68 Y56-27) [KULLANICI S-258-133 = A]: para aynı gün gelse de önce kendi yönünün borcunu kapatır, o gün
        # yapılmış netleşme de geri alınır. Mutant 236 artık eski kuraldır.
        if self.mut == 239:
            return gun < self._ertesi5(D, -1)
        return gun < D if self.mut == 236 else gun <= D

    def _akis5(self, rows, oku, defter=None, yy=True):
        """Zaman çizelgesi (tek geçiş, rows yerinde): olaylar _olay5 sırasıyla; gelen satır o anda açık karşı yönlü satırlara _oncelik5 sırasıyla uygulanır, artanı açık kalır (ANINDA —
        (1) A; K-2 "kendi belge tarihinde"). yy False: iki yükümlülük kalemi netleşmez (belge görünümü — Y5-2 / SK-13). defter: [(i, j, tutar, gün, tür)]. Mutant 228: karşı kalemler
        ancak ikisinin de vadesi gelince netleşir (vade gününde yeniden denenir)."""
        anah = self._anah5(oku)
        olaylar = [(self._olay5(r), 0, i) for i, r in enumerate(rows) if r["kalan"] > 0]
        if self.mut == 228:
            olaylar += [((r["v"], 0, r["s"]), 1, i) for i, r in enumerate(rows) if r["kalan"] > 0 and r["sinif"] == "y" and r["d"] < r["v"] <= self.bugun]
        acik = {"B": [], "A": []}
        for (gun, _g, _s), yeniden, i in sorted(olaylar):
            r = rows[i]
            if r["kalan"] <= 0:
                continue
            simdi = gun.lstrip("~")
            for j in sorted((j for j in acik["A" if r["yon"] == "B" else "B"] if rows[j]["kalan"] > 0), key=lambda j: anah(r)(rows[j])):
                if r["kalan"] <= 0:
                    break
                o = rows[j]
                iki_kalem = r["sinif"] == "y" and o["sinif"] == "y"
                if iki_kalem and (not yy or (self.mut == 228 and not (r["v"] <= simdi and o["v"] <= simdi))):
                    continue
                if self.mut == 241 and self._s99b(r, o):
                    continue
                x = min(r["kalan"], o["kalan"])
                r["kalan"] -= x
                o["kalan"] -= x
                if defter is not None:
                    defter.append((i, j, x, simdi, self._tur5(r, o)))
            if not yeniden and r["kalan"] > 0:
                acik[r["yon"]].append(i)
        return rows

    def _k2_5(self, rows, oku, d3, yy=True, defter=None):
        """Y5-1 biçim K2 ("netleşme kayıtlıdır"; SK-9 A): kalemler gelince açık karşı satırlara uygulanır (defter); bağsız ödeme kendi tarafının satırlarını _oncelik5 sırasıyla kapatır —
        satırın açık kısmı + ÖNCEKİ günlerde netleşmiş kısmı (en yeni netleşmeden başlayarak geri alınır, karşı kalem açılır); ödeme bitince açılan kalemler kalanlarla netleşir (aynı gün)."""
        anah = self._anah5(oku)
        gelmis = {"B": [], "A": []}
        defter = [] if defter is None else defter  # bakım 52 (§64): çağıran, ödemenin neyi kapattığını okur

        def uygula(i, simdi):
            r = rows[i]
            for j in sorted((j for j in gelmis["A" if r["yon"] == "B" else "B"] if rows[j]["kalan"] > 0), key=lambda j: anah(r)(rows[j])):
                if r["kalan"] <= 0:
                    break
                o = rows[j]
                if r["sinif"] == "y" and o["sinif"] == "y" and (not yy or (self.mut == 228 and not (r["v"] <= simdi and o["v"] <= simdi))):
                    continue
                if self.mut == 241 and self._s99b(r, o):
                    continue
                x = min(r["kalan"], o["kalan"])
                r["kalan"] -= x
                o["kalan"] -= x
                defter.append([i, j, x, simdi, self._tur5(r, o)])

        olaylar = [(self._olay5(r), 0, i) for i, r in enumerate(rows) if r["kalan"] > 0]
        if self.mut == 228:
            olaylar += [((r["v"], 0, r["s"]), 1, i) for i, r in enumerate(rows) if r["kalan"] > 0 and r["sinif"] == "y" and r["d"] < r["v"] <= self.bugun]
        for (gun, _g, _s), yeniden, i in sorted(olaylar):
            r = rows[i]
            simdi = gun.lstrip("~")
            if yeniden:
                if r["kalan"] > 0:
                    uygula(i, simdi)
                continue
            if r["sinif"] == "y":
                uygula(i, simdi)
                gelmis[r["yon"]].append(i)
                continue
            acilan = []
            if r.get("ilk") is not None:
                # bakım 53 (§65 Y53-2; yalnız ölçü): iade önce KENDİ satışının açık kısmını, iadeye bağlı ödeme önce o iadenin borcunu kapatır
                for j in [j for j in gelmis["A" if r["yon"] == "B" else "B"] if rows[j]["ad"] == r["ilk"]]:
                    x = min(r["kalan"], rows[j]["kalan"])
                    r["kalan"] -= x
                    rows[j]["kalan"] -= x
                    r["ilkpay"] = x
                    defter.append([i, j, x, simdi, "kap"])
            for j in sorted(gelmis["A" if r["yon"] == "B" else "B"], key=lambda j: anah(r)(rows[j])):
                if r["kalan"] <= 0:
                    break
                o = rows[j]
                if self.mut == 241 and self._s99b(r, o):
                    continue
                if r.get("gider") and not r.get("olcu") and (self._y53_alt or self._iki_isaretli68(r["ad"])) and self._alinan_para(o["ad"]):
                    continue  # bakım 53 (§65 Y53-7 (ii)): yazılmış işaretli ödeme alınan parayı sonraki borçlardan da SONRA kapatır (aşağıda)
                geri = [] if r.get("olcu") and self.mut not in (535, 537 if r["olcu"] == "bugun" else 535) else [e for e in defter if (e[0] == j or e[1] == j) and e[2] > 0 and self._geri5(e[4], e[3], simdi, d3)]
                acik = o["kalan"] + sum(e[2] for e in geri)
                if acik <= 0:
                    continue
                al = min(r["kalan"], acik)
                t1 = min(al, o["kalan"])
                o["kalan"] -= t1
                t2 = al - t1
                for e in reversed(geri):
                    if t2 <= 0:
                        break
                    u = min(t2, e[2])
                    e[2] -= u
                    t2 -= u
                    k = e[1] if e[0] == j else e[0]
                    rows[k]["kalan"] += u
                    acilan.append(k)
                r["kalan"] -= al
                defter.append([i, j, al, simdi, "kap"])
            gelmis[r["yon"]].append(i)
            for k in sorted(set(acilan), key=lambda k: (rows[k]["d"], rows[k]["s"])):
                if rows[k]["kalan"] > 0:
                    uygula(k, simdi)
        bekleyen = [i for i, r in enumerate(rows) if r.get("gider") and not r.get("olcu") and r["kalan"] > 0]
        if bekleyen and (self._y53_alt or self._iki_isaretli68(rows[bekleyen[0]]["ad"])):
            for i in bekleyen:
                uygula(i, self.bugun)
        return rows

    def _k1_5(self, rows, oku, d3, yy=True):
        """Y5-1 biçim K1 ("netleşme bir görünümdür"; SK-9 B): her bağsız ödemede, ondan önceki olaylarla kurulan görünüme bakılır; kendi tarafındaki satırın açık kısmı + ÖNCEKİ günlerde
        netleşmiş kısmı ödemeye açıktır (_oncelik5 sırasıyla kapatır); netleşme en sonda kalanlar arasında zaman sırasıyla YENİDEN kurulur (S95 "netleşme kalanlar arasında")."""
        anah = self._anah5(oku)
        sira = sorted((i for i, r in enumerate(rows) if r["kalan"] > 0), key=lambda i: (self._olay5(rows[i]), i))
        for poz, i in enumerate(sira):
            p = rows[i]
            if p["sinif"] == "y" or p["kalan"] <= 0:
                continue
            D = p["d"]
            onceki = sira[:poz]
            alt = [dict(rows[j]) for j in onceki]
            defter = []
            self._akis5(alt, oku, defter, yy)
            geri = defaultdict(int)
            for a_, b_, x, gun, tur in defter:
                if self._geri5(tur, gun, D, d3):
                    geri[onceki[a_]] += x
                    geri[onceki[b_]] += x
            gorunum = {onceki[n]: alt[n]["kalan"] for n in range(len(alt))}
            for j in sorted((j for j in onceki if rows[j]["yon"] != p["yon"]), key=lambda j: anah(p)(rows[j])):
                if p["kalan"] <= 0:
                    break
                acik = min(rows[j]["kalan"], gorunum[j] + geri[j])
                if acik <= 0:
                    continue
                al = min(p["kalan"], acik)
                rows[j]["kalan"] -= al
                p["kalan"] -= al
        return self._akis5([dict(r) for r in rows], oku, yy=yy)

    def _okumalar5(self, temel):
        """Kararların bıraktığı okumalar. Bakım 5 (§17): biçim {K2, K1} (SK-9) × verilen avansın kapanışı {kesin, geri alınır} (SK-10) × açık alış iadesi alacağı {vade, iade-once} (SK-12) ×
        alınan avans {s2, yukumluluk, odeme} (SK-11). Bakım 6 (§18): S102–S105 = A ile ilk dördü TEK okuma; kalan boyut gelen borç yönlü kalem × alınan avans (SK-17) — yalnız o caride
        sonucu değiştirebiliyorsa açılır (alacak yönlü kalem + alacak yönlü ödeme satırı + borç yönlü kalem); ilk okuma 's2'."""
        var = lambda yon, siniflar: any(r["yon"] == yon and r["sinif"] in siniflar for r in temel)  # noqa: E731
        B_y = var("B", "y")
        A_y, A_od = var("A", "y"), var("A", "td")
        # bakım 6 (§18 Y6-1) [KULLANICI S102 / S103 / S104 / S105 = A]: SK-9 → K2 (mutant 245: K1) · SK-10 → verilen avansın kapanışı kesin (246: geri alınır) · SK-12 → iade-önce (248:
        # vade) · SK-11 → gelen Ödeme tek vade sırası (_anah5; 247). Kalan tek boyut (Y6-8 — SK-17, kararda yok): gelen borç yönlü KALEMİN karşısında alınan avans + alacak yönlü kalem.
        bicim = "K1" if self.mut == 245 else "K2"
        d3 = self.mut == 246
        a = "vade" if self.mut == 248 else "iade-once"
        # önceden (SK-17 / S109 = C): üç okuma — ["s2", "yukumluluk", "odeme"]; ayrışırsa SUS. Bakım 56 (§68 Y56-27) [KULLANICI S-258-122 = A, kaporalı taksit]: yeni satış gelince önce
        # müşteriden alınmış para (kapora / avans) kapatır, sonra alış netleşir — tek okuma. Mutant 567: önce alış / Alacak
        b_ler = ["yukumluluk" if self.mut == 567 else "odeme"] if (A_y and A_od and B_y) else ["s2"]
        return [(bicim, {"a": a, "b": b}, d3) for b in b_ler]

    def net250(self, cari):
        """C16.2 / C16.3 / C16.4 + bakım 5 (§17): yalın carinin iki yönlü tek kuyruğu — kararların birlikte okunuşuyla (Y5-1) ve kalan okumaların birliğiyle (_okumalar5). Dönüş {kalan:
        {yükümlülük kalemi: net kalan}, avans: [(gün, kalan)] ve avans_ad: {satır: kalan} netleşmemiş borç yönlü ödeme satırları, satirlar, birlik, ayrisan, belge: [okuma başına
        {fatura: netleşmesiz kuyruk kalanı}] (Y5-2 / SK-13 belge görünümü)}. birlik False ise sonuç okumaya bağlıdır — çağıran denetim YAZMAZ. Mutant 229: karşı yönlü kalemler zamandan
        bağımsız, ödemelerden önce netleşir (kesin)."""
        a = ("net", cari)
        if a in self._onbellek:
            return self._onbellek[a]
        temel = self._net_satirlar(cari) + self._iade_satir68(cari)
        sonuclar = []
        for bicim, oku, d3 in self._okumalar5(temel):
            rows = [dict(r) for r in temel]
            if self.mut == 229:
                self._akis5([r for r in rows if r["sinif"] == "y"], oku)
            son = (self._k1_5 if bicim == "K1" else self._k2_5)(rows, oku, d3)
            kalan = {r["ad"]: r["kalan"] for r in son if r["sinif"] == "y"}
            acik_b = [r for r in son if r["sinif"] != "y" and r["yon"] == "B" and r["kalan"] > 0]
            sonuclar.append(("%s/%s/%s/%s" % (bicim, "avans-geri" if d3 else "avans-kesin", oku["a"], oku["b"]), kalan, {r["ad"]: r["kalan"] for r in acik_b},
                             sorted((r["d"], r["kalan"]) for r in acik_b), son))
        ilk = sonuclar[0]
        ayrisan = [s[0] for s in sonuclar if s[1] != ilk[1] or s[2] != ilk[2]]
        s134 = False
        if self.k250 and getattr(self, "kilit", ""):
            # bakım 14 (§25 Y14-13) [KULLANICI S134 = C — BİLİNEN SINIR]: S134 B (kilitli günlerdeki netleşme kesin) ilk okumayla aynı sonucu vermiyorsa net görünüm SUS
            bicim, oku, d3 = self._okumalar5(temel)[0]
            self._s134b = True
            try:
                rows = [dict(r) for r in temel]
                if self.mut == 229:
                    self._akis5([r for r in rows if r["sinif"] == "y"], oku)
                son_b = (self._k1_5 if bicim == "K1" else self._k2_5)(rows, oku, d3)
            finally:
                self._s134b = False
            s134 = ({r["ad"]: r["kalan"] for r in son_b if r["sinif"] == "y"} != ilk[1]
                    or {r["ad"]: r["kalan"] for r in son_b if r["sinif"] != "y" and r["yon"] == "B" and r["kalan"] > 0} != ilk[2])
        belge = []
        for bicim, oku, d3 in self._okumalar5(temel):
            # belge görünümü (Y5-2 / SK-13 — bakım 6 Y6-2: S99 A ile faturanın belge durumu BU kuyruktan): aynı okumalar, iki kalem netleşmeden ((5) aynen); taksitli faturanın
            # belge açığı = taksitlerinin kuyruk kalanı (S99 A — Y6-3)
            rows = (self._k1_5 if bicim == "K1" else self._k2_5)([dict(r) for r in temel], oku, d3, yy=False)
            P = {r["ad"]: r["kalan"] for r in rows if r["sinif"] == "y" and r["ad"] in self.faturalar}
            for r in rows:
                if r.get("taksit_of"):
                    P[r["taksit_of"]] = P.get(r["taksit_of"], 0) + r["kalan"]
            belge.append(P)
        self._onbellek[a] = {"kalan": ilk[1], "avans": ilk[3], "avans_ad": ilk[2], "satirlar": ilk[4], "birlik": not ayrisan, "ayrisan": ayrisan, "okuma": ilk[0], "belge": belge, "s134": s134,
                             "m28sus": self._onbellek.get(("m28sus", cari))}  # bakım 32 (§44 SK-60)
        return self._onbellek[a]

    def _tek_esit5(self, cari, N):
        """Karşı yönlü kalemi olmayan yalın caride iki yönlü kuyruk §13–§15'in kendi tarafının kuyruğuyla aynı mı (aynıysa etiket / kural metni değişmez; değilse fark S98'den — Y5-2)."""
        taraf = dict(self.kuyruk(cari))
        taraf.update(self.kuyruk_borc(cari))
        taksit_ad = {r["ad"] for r in N["satirlar"] if r.get("taksit_of")}  # bakım 6 Y6-3: taksitli faturanın taksitleri (kendi tarafında da "F#i")
        taraf.update({k_: v_ for k_, v_ in self.tyk250(cari)["kuyruk"].items() if k_.startswith("kars:") or k_ in self.kapaticilar or k_ in taksit_ad})
        if any(taraf.get(ad) != v for ad, v in N["kalan"].items()):
            return False
        avans = defaultdict(int)
        for _d, x, _h, ad in self._onbellek[("b250", cari)]:
            avans[ad.split(":", 1)[1] if ad.startswith(("bagfazla:", "gerifazla:")) else ad] += x
        return dict(avans) == N["avans_ad"]

    def _s98_dis(self, cari):
        """Y5-7: yalın OLMAYAN caride S98 (verilen avans kalemdir) tek taraflı kuyrukta kurulmuyor — verilen avans (Ödeme / ciro / bağ fazlası) yazıldıktan sonra (aynı gün dahil) bağsız
        alacak yönlü satır (tahsilat, alınan evrak, faturasız iade, değersiz, iade faturası) gelmişse ve o satırın gününde avans açık olabiliyorsa (müşteri türünde: son durumda açık
        avans — KS8.2 iade geri ödemesi tarihsiz; tedarikçi türünde: o güne kadarki bağsız borç tarafı kaynakları alacak yönlü kalemleri aşıyor) o carinin Kalan / belge durumu /
        gecikmiş / avans kalemi YAZILMAZ (kâhin S98'i tek taraflı kuyrukta kurmaz — uydurmaz). Dönüş neden ya da None."""
        return self._s98_iki(cari)[0]

    def _s98_iki(self, cari):
        """_s98_dis'in iki sonucu: (net görünüm / gecikmiş / avans kalemi nedeni, faturanın belge durumu nedeni) — None yazılabilir."""
        if not self.k250 or self._net_uygun(cari)[0]:
            return (None, None)
        a = ("s98", cari)
        if a in self._onbellek:
            return self._onbellek[a]
        o_gun = [o["tarih"] for o in self.odemeler.values() if o["aktif"] and o["cari"] == cari]
        neden = (None, None)
        o_gun += [e.get("ciroTarih", e["tarih"]) for e in self.evraklar.values() if e["durum"] == "ciro" and e["ciroCari"] == cari]
        if o_gun:
            a_gun = [t["tarih"] for t in self.tahsilatlar.values() if t["aktif"] and t["cari"] == cari]
            a_gun += [e["tarih"] for e in self.evraklar.values() if e["cari"] == cari and e["durum"] not in ("silindi", "karsiliksiz")]
            a_gun += [x["tarih"] for x in self.kapaticilar.values() if x["aktif"] and x["cari"] == cari and x["tur"] in ("stok_iade", "degersiz")]
            a_gun += [f["tarih"] for f in self.faturalar.values() if f["cari"] == cari and f["durum"] == "kesildi" and f["tur"] == "iade"]
            ilk = min(o_gun)
            sonra = [t for t in a_gun if t >= ilk]
            alacak_kalem = any(f["cari"] == cari and f["durum"] == "kesildi" and f["tur"] == "alis" for f in self.faturalar.values()) or any(
                h["cari"] == cari and h["aktif"] and (h["tur"] == "alacak" or (h["tur"] == "acilis" and h["yon"] == "alacak")) for h in self.hareketler.values())
            acik = belge = False
            if sonra and not alacak_kalem:
                # müşteri türü: verilen para yalnız iade geri ödemesine gidebilir (KS8.2 tarih koşulu yok) → avans = son durumdaki artan (günü ödeme günü). Avanstan sonra gelen bağsız
                # alacak satırı tek taraflı kuyrukta vadesi avansın gününe eşit / sonra bir kalemi kapattıysa S98 sırası değişir (Kalan + belge durumu); artanı kaldıysa S98'de avansa
                # giderdi (avans / gecikmiş / Kalan) — iki durumda da tek taraflı kuyruk kullanılamaz
                self.kuyruk_borc(cari)
                avans_gun = [d for d, x, havuz, _ad in self._onbellek[("b250", cari)] if havuz == "o" and x > 0]
                if avans_gun:
                    da = min(avans_gun)
                    t250 = self.tyk250(cari)
                    for ad_q, d_q in t250["kaynak"]:
                        if d_q < da:
                            continue
                        if any(t250["kalemler"][kk]["v"] >= da for kk in t250["iz"].get(ad_q, ()) if kk in t250["kalemler"]):
                            belge = acik = True
                        if t250["kaynak_kalan"].get(ad_q, 0) > 0:
                            acik = True
            elif sonra:
                # tedarikçi türü: bağsız alacak satırının günü itibarıyla borç tarafının bağsız kaynakları (Ödeme / ciro / bağ fazlası / alış iadesi) alacak yönlü kalemleri (bağdan kalan) aşmış mı
                kaynak, kalem = [], []
                alis_kalan = {ad: f["tutar"] for ad, f in self.faturalar.items() if f["cari"] == cari and f["durum"] == "kesildi" and f["tur"] == "alis"}
                for o in sorted((o for o in self.odemeler.values() if o["aktif"] and o["cari"] == cari), key=lambda o: (o["tarih"], o["seq"])):
                    x = min(alis_kalan.get(o["fatura"], 0), o["tutar"]) if o["fatura"] in alis_kalan else 0
                    if x:
                        alis_kalan[o["fatura"]] -= x
                    if o["tutar"] - x > 0:
                        kaynak.append((o["tarih"], o["tutar"] - x, "o"))
                kaynak += [(e.get("ciroTarih", e["tarih"]), e["tutar"], "o") for e in self.evraklar.values() if e["durum"] == "ciro" and e["ciroCari"] == cari]
                kaynak += [(x["tarih"], x["tutar"], "d") for x in self.kapaticilar.values() if x["aktif"] and x["cari"] == cari and x["tur"] == "alis_iade"]
                kalem += [(self.faturalar[ad]["tarih"], v) for ad, v in alis_kalan.items()]
                kalem += [(h["tarih"], h["tutar"]) for h in self.hareketler.values() if h["cari"] == cari and h["aktif"] and (h["tur"] == "alacak" or (h["tur"] == "acilis" and h["yon"] == "alacak"))]
                self.kuyruk_borc(cari)
                if self._onbellek.get(("s266", cari)):
                    # bakım 29 (§41 Y29-4): S266 alanında Ödeme'nin iade geri ödemesine (K-b / KS8.1 — iadenin günü) ve açık alınan avansa (Ödeme'nin günü) giden kısmı verilen avans DEĞİLDİR
                    G_ = self._geri_odemeler(cari)[0]
                    kalem += [(self.kapaticilar[ad]["tarih"] if ad in self.kapaticilar else self.faturalar[ad]["tarih"], x) for ad, x in G_.items() if x > 0]
                    tarih_q = {q: d_ for d_, _s, q in self._onbellek[("s266", cari)]["anlar"]}
                    kalem += [(tarih_q.get(q, self.bugun), sum(v.values())) for q, v in self._onbellek.get(("s266kap", cari), {}).items()]
                for t in sonra:
                    if any(g <= t and tur == "o" for g, _x, tur in kaynak) and sum(x for g, x, _tur in kaynak if g <= t) > sum(x for g, x in kalem if g <= t):
                        acik = belge = True
                        break
            if acik:
                neden = ("verilen avans + sonra bağsız alacak yönlü satır — S98 tek taraflı kuyrukta kurulmuyor (yalın değil: %s; Y5-7)" % self._net_uygun(cari)[1],
                         "verilen avans + sonra bağsız alacak yönlü satır — S98 tek taraflı kuyrukta kurulmuyor (yalın değil: %s; Y5-7)" % self._net_uygun(cari)[1] if belge else None)
        self._onbellek[a] = neden
        return neden

    def belge_tanimsiz(self, cari):
        """Y5-2 / SK-13: faturanın belge durumu (`fatura:acik`) yazılabilir mi — None (yazılır; §13 tek taraflı kuyruk) ya da neden. Yalın caride netleşmesiz iki yönlü kuyruğun (verilen
        avans kalem — S98) okumalarının HEPSİ tek taraflı kuyrukla aynıysa yazılır (SK-13'ün iki seçeneği aynı sonucu verir); değilse yazılmaz. Yalın olmayan caride _s98_dis."""
        if not self.k250:
            return None
        if not self._net_uygun(cari)[0]:
            return self._s98_iki(cari)[1]
        # bakım 6 Y6-2 [KULLANICI S99 A — SK-13 yanıtlı]: belge durumu verilen avansı kalem sayan tek kuyruktan (belge250); yalnız kalan okuma (SK-17) belgeyi değiştiriyorsa yazılmaz
        N = self.net250(cari)
        if any(P != N["belge"][0] for P in N["belge"][1:]):
            return "faturanın belge durumu okumaya bağlı (gelen borç yönlü kalem × alınan avans — KULLANICIYA SORULMALI SK-17, §18)"
        return None

    def belge250(self, cari):
        """Bakım 6 Y6-2 / Y6-3 [KULLANICI S99 A]: faturanın belge açığı (`fatura:acik`; satış — taksitli dahil — ve alış) — yalın caride verilen avansı kalem sayan tek kuyruk, iki yükümlülük
        kalemi netleşmeden ((5) aynen; net250 "belge", ilk okuma — belge_tanimsiz okumaların birliğini denetler); yalın olmayan caride §13 tek taraflı kuyruk. Mutant 249 (SK-13 B): her zaman
        tek taraflı kuyruk."""
        taraf = dict(self.aciklar(cari))
        taraf.update({k_: v_ for k_, v_ in self.kuyruk_borc(cari).items() if k_ in self.faturalar})
        if not self.k250 or self.mut == 249 or not self._net_uygun(cari)[0]:
            return taraf
        P = self.net250(cari)["belge"][0]
        return {f: P.get(f, v) for f, v in taraf.items()}

    def avans_kalemi(self, hn):
        """S96 A (Y5-6): Ödeme hareketinin netleşmemiş verilen avans kalanı — 0 (kalem yok), tutar ya da None (tanımsız — denetim yazılmaz)."""
        h = self.hareketler[hn]
        cari = h["cari"]
        if not h["aktif"]:
            return 0
        if self.tyk250(cari)["neden"]:
            return None
        if self.net_durum(cari)[0] == "tanimsiz":
            return None
        if self._net_uygun(cari)[0]:
            return self.net250(cari)["avans_ad"].get(hn, 0)
        self.kuyruk_borc(cari)
        return sum(x for _d, x, havuz, ad in self._onbellek[("b250", cari)] if havuz == "o" and ad in (hn, "bagfazla:" + hn, "gerifazla:" + hn))

    def net_durum(self, cari):
        """C16.2: carinin Kalan / takvim / Vade Takip / projeksiyon görünümü hangi kuraldan — ("tek", None): karşı yönlü kalem yok, §13–§15 aynen (kendi tarafının kuyruğu) ·
        ("net", N): karşı yönlü kalemler netleşir, N = net250 · ("tanimsiz", neden): karşı yönlü kalem var ama cari yalın değil ya da okumalar ayrışıyor — denetim yazılmaz.
        Mutant 226 (S92 B): hep "tek" (iki taraf ayrı — KS2).
        Bakım 5 (§17): yalın caride iki yönlü kuyruk kararların birlikte okunuşuyla (Y5-1); karşı yönlü kalemi olmayan yalın caride sonuç kendi tarafının kuyruğundan farklıysa (S98 —
        verilen avans kalemdir, Y5-2) ("net", N) — N["kaynak"] = "S98"; kalan okumalar (SK-9 … SK-12) ayrışırsa "tanimsiz". Yalın olmayan caride S98 kurulamıyorsa "tanimsiz" (Y5-7)."""
        a = ("nd", cari)
        if a not in self._onbellek:
            if not self.k250 or self.mut == 226:
                v = ("tek", None)
            else:
                yalin, neden = self._net_uygun(cari)
                capraz = self._capraz250(cari)
                if not yalin:
                    if capraz:
                        v = ("tanimsiz", "karşı yönlü kalemler + %s — net görünüm kâhinin tanım alanı dışında" % neden)
                    elif self._s98_dis(cari):
                        v = ("tanimsiz", self._s98_dis(cari))
                    else:
                        v = ("tek", None)  # tek yönde yükümlülük: kendi tarafının kuyruğu (§13–§15)
                else:
                    N = self.net250(cari)
                    if N.get("m28sus"):
                        v = ("tanimsiz", N["m28sus"])  # bakım 32 (§44 SK-60)
                    elif N.get("s134"):
                        # bakım 14 (§25 Y14-13) [KULLANICI S134 = C]: kilitli dönemde netleşmiş kalemler kilitten sonraki ödemeyle yeniden açılır mı — iki okuma ayrışıyor
                        v = ("tanimsiz", "dönem kilidinden (%s) önce netleşmiş karşı yönlü kalemlerin kilitten sonraki bağsız ödemeyle yeniden açılması (S95) okumaya bağlı — BİLİNEN SINIR (kullanıcı kararı"
                                         " S134 = C) S134 (§25 Y14-13)" % self.kilit)
                    elif not N["birlik"]:
                        # bakım 6: S102–S105 ile tek okuma; ayrışma yalnız gelen borç yönlü kalem × alınan avans (Y6-8)
                        v = ("tanimsiz", "okumalar ayrışıyor (%s ↔ %s) — gelen borç yönlü kalem × alınan avans: KULLANICIYA SORULMALI SK-17 (§18)" % (N["okuma"], ", ".join(N["ayrisan"])))
                    elif capraz:
                        v = ("net", N)
                    elif self._tek_esit5(cari, N):
                        v = ("tek", None)
                    else:
                        N["kaynak"] = "S98"
                        v = ("net", N)
            self._onbellek[a] = v
        return self._onbellek[a]

    def _s91_gun(self, tarih):
        """C16.1 [KULLANICI S91 A]: vadesiz kaydın kalem günü = kaydın günü. Mutant 225 (sınır): ertesi gün."""
        if self.mut == 225 and self.tarih_gecerli(tarih):
            import datetime
            return (self._gun(tarih) + datetime.timedelta(days=1)).isoformat()
        return tarih

    def aciklar(self, cari):
        """Satış faturası (ve iade) açıkları — /1–/2 kâhininin B2.1 sonucu; kuyruğun fatura anahtarları."""
        return {k: v for k, v in self.kuyruk(cari).items() if k in self.faturalar}

    def kalanlar(self, cari):
        """/3 K6.2: carinin elle Borç/Alacak ve Açılış kayıtlarının Kalan'ı (iki taraf). Mutant 73: dağıtım yok (Kalan = tutar).
        2.5.0 bakım 4 C16.2 [KULLANICI S92 A]: karşı yönlü kalemli (yalın, okumaları birleşen) caride NET Kalan — karşı yönlü kalemler kendi belge tarihinde netleşmiş (net250).
        Net görünümü tanımsız caride çağıran bu değeri KULLANMAZ (net_durum)."""
        out = {}
        if self.k250 and self.net_durum(cari)[0] == "net":
            return {k: v for k, v in self.net_durum(cari)[1]["kalan"].items() if k in self.hareketler}
        for taraf in (self.kuyruk(cari), self.kuyruk_borc(cari)):
            out.update({k: v for k, v in taraf.items() if k in self.hareketler})
        for hn, h in self.hareketler.items():
            if h["cari"] == cari and h["aktif"] and h["tur"] in ("acilis", "borc", "alacak") and hn not in out:
                out[hn] = h["tutar"]  # mutant 73/74/101: kuyruğa girmeyen kayıt kapanmaz
        return out

    def satir_borcu(self, sk, hucre):
        """K3 satırın borcu (kuruş), YOK (borç tutarı sütunu yok) ya da None (kural tanımsız — denetlenmez)."""
        sinif = []
        for h in sk["basliklar"]:
            if tr_kucuk(h) in KIMLIK_BASLIK and not (self.mut == 34 and tr_kucuk(h) in VERGI_KIMLIK_BASLIK):
                continue
            if self.mut != 51 and any(x in KISI_OZNITELIK_KELIME for x in kelimeler(h)):
                continue  # Y1: kişi özniteliği kolonu borç değil
            sutun = [c.get(h) for _, c in sk["satirlar"]]
            sinif.append((h, sutun_sinifi(h, sutun) if self.mut != 16 or kelimeler(h)[-1:] not in (["gün"], ["adet"]) else "tutar"))
        if self.mut == 35:  # eski K3: vergi sütunu tutar, Genel Toplam toplam sınıfı
            sinif = [(h, "tutar" if x == "vergi" else "toplam" if x == "genel" else x) for h, x in sinif]
        # N4 (karar sahibi 23.10.2026): vergi kolonu YALNIZ tabloda başka bir tutar kolonu varken borç dışıdır; tek tutar kolonu vergi kolonuysa ("Vergiler": Vergi Tutarı) o borçtur
        vergi_kol = [h for h, x in sinif if x == "vergi"]
        if len(vergi_kol) == 1 and not any(x in ("kalan", "toplam", "odenen", "tutar", "genel") for _, x in sinif) and self.mut != 47:
            sinif = [(h, "tutar" if x == "vergi" else x) for h, x in sinif]
        al = lambda c: [h for h, x in sinif if x == c]  # noqa: E731
        kalan, toplam, odenen, tutar, soz, genel = al("kalan"), al("toplam"), al("odenen"), al("tutar"), al("soz"), al("genel")
        soz_var = soz + al("soz_yalin")  # A1: yalın söz sütunu da sekmede söz olduğunu söyler (yalnız söz → borç değil, not yok)
        if len(genel) > 1:
            return None
        if self.mut == 15:
            tutar = tutar + soz
        if len(kalan) > 1 or len(toplam) > 1 or len(odenen) > 1:
            return None
        if kalan and self.mut != 14:
            v = hucre_kurus(hucre.get(kalan[0]))
            if v is not None:
                return v
            if self.mut == 17:
                return 0
            # Y3 (karar sahibi 23.10.2026, seyrek Kalan Borç): Kalan hücresi BOŞ satırda borç satırın ANA tutarıdır — Toplam / Genel Toplam (Genel Toplam önce: karar A
            # KDV dahil [YAYGIN — ikisi birden senaryoda yok]); yoksa tek tutar kolonu ("Aidat"); belirlenemiyorsa (iki aday) görünür not, borç yok.
            if genel and len(genel) == 1 and self.mut != 53:
                return hucre_kurus(hucre.get(genel[0]))
            if toplam:
                return hucre_kurus(hucre.get(toplam[0]))  # K3: Kalan hücresi boş → toplam
            if self.mut == 53:
                return None
            if len(tutar) == 1:
                return hucre_kurus(hucre.get(tutar[0]))
            if self.mut == 54 and tutar:
                return sum(hucre_kurus(hucre.get(h)) or 0 for h in tutar)
            return NOT
        if kalan and self.mut == 14 and toplam:
            return hucre_kurus(hucre.get(toplam[0]))
        if odenen and genel:
            toplam = genel  # karar A + K3 "Kalan yoksa toplam − ödenen": toplam KDV dahil Genel Toplam [YAYGIN — hangi toplam metinde yok]
        if odenen and toplam:
            t = hucre_kurus(hucre.get(toplam[0]))
            o = hucre_kurus(hucre.get(odenen[0]))
            if t is None or o is None:
                return None
            if self.mut == 24:
                return t
            return t - o if self.mut == 25 else max(0, t - o)  # K3: Kalan yoksa toplam − ödenen; negatifse 0
        if odenen:
            return None
        if genel:
            if self.mut == 36 and len(toplam) == 1:
                return hucre_kurus(hucre.get(toplam[0]))
            return hucre_kurus(hucre.get(genel[0]))  # karar A: Tutar (KDV hariç) + Genel Toplam (KDV dahil) → borç Genel Toplam
        para = toplam + tutar
        if len(para) == 1:
            return hucre_kurus(hucre.get(para[0]))  # K3: tek tutar sütunu (taksit, kira, aidat, ücret, "Ödenecek" dahil)
        if not para:
            # yalnız söz → borç değil (K3); Y1: söz de yoksa (telefon / tarih / kişi kolonları) borç kolonu yok → görünür not
            return YOK if soz_var else NOT
        if self.mut == 52:
            return hucre_kurus(hucre.get(para[0]))
        return NOT  # Y1: iki tutar kolonu, Kalan / toplam yok → borç yok + görünür not

    def kisiler(self):
        """C3 ([KULLANICI] 23.10.2026, 31e kontrol turu 3 bulgusu C3 + bağımsız dar kontrol D1): Tablodaki Kişiler'de carisi olmayan tablo kayıtlarının kişi
        gruplaması. Aynı ad + farklı TCKN/VKN = farklı kişi (ayrı satır, etikette kimlik); aynı ad + aynı kimlik = aynı kişi; FARKLI ad + AYNI kimlik = FARKLI kişiler
        (kimlik yalnız aynı adı ayırır, farklı adları birleştirmez). KİMLİKSİZ SATIR (baş mimar kararı, C3 tamamlayıcısı, 23.10.2026): adın tek kimliği varsa ona
        katılır; adın birden çok kimliği varsa AYNI Dosya No'yu taşıyan kimlikli satırın kişisine katılır; o da yoksa adın kimliksiz grubu olarak ayrı kişi kalır.
        KİMLİK SÜTUNU (aynı karar): sağlama hanesi tutmayan değer kimlik sayılmaz (ad kuralı geçer) — tablo_yukle yalnız geçerli TCKN/VKN'yi kimlik yazar.
        [YAYGIN] kimliği hiç olmayan aynı ad tek kişidir. TANIMSIZ (denetlenmez): bir kayıtta (dosya no) birden çok ad ya da birden çok kimlik.
        Dönüş: kayıt no → kişi anahtarı ya da None."""
        adaylar = [no for no, kay in self.kayitlar.items() if self.cari_bul_kayit(no) is None and kay["tur"] != "taksit"]
        ad_kimlik = defaultdict(set)
        bozuk = set()
        for no in adaylar:
            kay = self.kayitlar[no]
            if len(kay["adlar"]) > 1 or len(kay["kimlikler"]) > 1:
                bozuk.add(kay["isim"])
            ad_kimlik[kay["isim"]] |= kay["kimlikler"]
        out = {}
        for no in adaylar:
            kay = self.kayitlar[no]
            ad = kay["isim"]
            kim = next(iter(kay["kimlikler"])) if kay["kimlikler"] else None  # aynı dosya no'nun kimlikli satırı (kimliksiz satırları da bu kişiye)
            tek = next(iter(ad_kimlik[ad])) if len(ad_kimlik[ad]) == 1 else None
            if ad in bozuk:
                out[no] = None
                continue
            if self.mut == 28:
                kk = kim or tek
                out[no] = ("kimlik", kk) if kk else ("ad", ad)  # D1 davranışı: kimlik farklı adları birleştirir
            elif self.mut == 29:
                out[no] = ("ad", ad)
            elif kim:
                out[no] = ("ad", ad, kim)
            elif tek and self.mut != 30:
                out[no] = ("ad", ad, tek)  # adın tek kimliği
            elif len(ad_kimlik[ad]) > 1 and self.mut == 32:
                out[no] = ("ad", ad, sorted(ad_kimlik[ad])[0])
            else:
                tel = self.telefonla_ayrilan(no)
                # Y2 yorumu [YAYGIN]: kimliksiz aynı adlı satırlar dolu ve FARKLI telefonla ayırt ediliyorsa ayrı kişidir (Y2 telefonu geçerli TCKN/VKN gibi ayırt edici sayar;
                # C3 yalnız kimliği söyler) — bu kişilerin borç / grup / tahsilat denetimleri YAYGIN etiketlidir
                out[no] = ("ad", ad, None, tel) if tel and self.mut != 56 else ("ad", ad, None)  # adın kimliksiz grubu
        return out

    def telefonla_ayrilan(self, no):
        """Y2 yorumu: kaydın tek telefonu — yalnız adı paylaşan kimliksiz kayıtların HEPSİ dolu ve birbirinden farklı tek telefon taşıyorsa (yoksa None)."""
        kay = self.kayitlar[no]
        esler = [n for n, x in self.kayitlar.items() if x["isim"] == kay["isim"] and not x["kimlikler"] and self.cari_bul_kayit(n) is None and x["tur"] != "taksit"]
        if len(esler) < 2:
            return None
        tels = [self.kayitlar[n].get("telefonlar") or set() for n in esler]
        if any(len(t) != 1 for t in tels):
            return None
        duz = [next(iter(t)) for t in tels]
        return next(iter(kay["telefonlar"])) if len(set(duz)) == len(duz) else None

    def ad_cok_kimlikli(self, ad):
        """C3: adı paylaşan birden çok kimlikli kişi var mı (etikette kimlik beklenir)."""
        return len({k for no, kay in self.kayitlar.items() if kay["isim"] == ad and self.cari_bul_kayit(no) is None for k in kay["kimlikler"]}) > 1

    def donem_kolonlari(self, sk):
        """TAKVİM KALEMİ: sekmenin dönem / taksit tutarı kolonları (para kolonu + başlığında dönem kelimesi)."""
        out = []
        for h in sk["basliklar"] or []:
            if tr_kucuk(h) in KIMLIK_BASLIK or any(x in KISI_OZNITELIK_KELIME for x in kelimeler(h)):
                continue
            if sutun_sinifi(h, [c.get(h) for _, c in sk["satirlar"]]) not in ("tutar", "toplam"):
                continue
            if any(x.startswith(DONEM_KELIME) for x in kelimeler(h)):
                out.append(h)
        return out

    def kalem_tutari(self, sk, hucre):
        """TAKVİM KALEMİ (baş mimar kararı 23.10.2026): Tahsilat Takvimi / zil / Vade Takip / Nakit Akışı'ndaki vade kaleminin tutarı o vadede ödenmesi gereken tutardır:
        dönem / taksit tutarı kolonu varsa min(dönem tutarı, satırın Kalan Borç'u); Kalan boşsa (ya da Kalan kolonu yoksa) dönem tutarı; dönem kolonu yoksa satır borcu.
        Dönüş: kuruş, {"catal": [...]} ya da None (tanımsız: birden çok dönem kolonu)."""
        b = self.satir_borcu(sk, hucre)
        if b is None:
            return None
        if self.kalem_yok(sk, hucre) and self.mut != 60:
            return 0  # Z2: Kalan Borç 0 ya da eksi → vade kalemi YOK (Takvim / Vade Takip / Nakit Akışı'nda görünmez, gecikmiş sayılmaz)
        # Z3 (karar sahibi 23.10.2026): ödeme sözü kalemi SÖZ TUTARIdır (satırda Taksit Tutarı da olsa); söz tutarı hücresi boşsa önceki kural
        soz_kol = [h for h in sk["basliklar"] if tr_kucuk(h) not in KIMLIK_BASLIK and sutun_sinifi(h, [c.get(h) for _, c in sk["satirlar"]]) == "soz"]
        if len(soz_kol) == 1 and self.mut != 61:
            sv = hucre_kurus(hucre.get(soz_kol[0]))
            if sv is not None:
                return sv
        satir = 0 if b in (YOK, NOT) else b
        donem = self.donem_kolonlari(sk) if self.mut != 57 else []
        if not donem:
            return satir
        if len(donem) > 1:
            return None
        d = hucre_kurus(hucre.get(donem[0]))
        if d is None:
            return satir
        kalan_kol = [h for h in sk["basliklar"] if tr_kucuk(h) not in KIMLIK_BASLIK and sutun_sinifi(h, [c.get(h) for _, c in sk["satirlar"]]) == "kalan"]
        k = hucre_kurus(hucre.get(kalan_kol[0])) if len(kalan_kol) == 1 else None
        v = d if k is None or self.mut == 58 else min(d, k)
        # Karar sahibi (23.10.2026, çatal kararı): Y3'ün iki adaylı satırında (Aidat + Gecikme Faizi, Kalan boş) TAKVİM KALEMİ geçerli — kalem dönem tutarı (Aidat);
        # Y3'ün "ana tutar belirlenemez → not, borç yok" kuralı yalnız SATIR BORCU içindir (Tablodaki Kişiler, Açılış Bakiyesi)
        return v

    def vade_tarihli(self, sk, hucre):
        """SÖZLEŞME TARİHİ (karar sahibi 23.10.2026): satırın vade kalemi açan tarih hücresi dolu mu. Tarih kolonu = dolu değerlerinin hepsi tarih; "Sözleşme Tarihi" vade / son
        ödeme / söz tarihi DEĞİLDİR (sözleşmenin başlangıç tarihi) — vade kalemi açmaz (mutant 63: açar)."""
        for h in sk["basliklar"] or []:
            if "sözleşme" in kelimeler(h) and self.mut != 63:
                continue
            dolu = [str(c.get(h) or "").strip() for _, c in sk["satirlar"] if str(c.get(h) or "").strip()]
            if dolu and all(tarih_mi(x) for x in dolu) and str(hucre.get(h) or "").strip():
                return True
        return False

    def kalem_yok(self, sk, hucre):
        """Z2 (karar sahibi 23.10.2026): Kalan Borç hücresi SAYI ve 0 ya da eksi (fazla ödeme) olan satırda vade kalemi yoktur (min(dönem tutarı, Kalan) ≤ 0)."""
        kalan_kol = [h for h in sk["basliklar"] or [] if tr_kucuk(h) not in KIMLIK_BASLIK and sutun_sinifi(h, [c.get(h) for _, c in sk["satirlar"]]) == "kalan"]
        if len(kalan_kol) != 1:
            return False
        try:
            k = hucre_kurus(hucre.get(kalan_kol[0]))
        except (ValueError, TypeError):
            return False
        return k is not None and k <= 0

    def kalem_toplami(self):
        """K4 Takvim / Vade Takip / Nakit Akışı toplamı: tablodaki bütün satırların vade kalemi tutarları; ÇATAL'lı satırda olası toplamlar; tanımsız satır → None."""
        toplamlar = {0}
        for sk in self.sekmeler:
            if sk["basliklar"] is None:
                return None
            for no, c in sk["satirlar"]:
                if not self.vade_tarihli(sk, c):
                    continue  # vade tarihi olmayan satırın kalemi yok (Sözleşme Tarihi vade değil)
                v = self.kalem_tutari(sk, c)
                if v is None:
                    return None
                secenek = v["catal"] if isinstance(v, dict) else [v]
                toplamlar = {t + x for t in toplamlar for x in secenek}
        return sorted(toplamlar)

    def tablo_borcu(self, no):
        """/2 B3 (K1–K3): dosya no'nun Tablodaki Kişiler borcu (kuruş) ya da None (tanımsız → denetlenmez).
        K1 aynı sekmede aynı dosya no'lu satırlar ayrı borçtur (toplanır). K2 ([KULLANICI] 23.10.2026 04:09 UTC, 5 dk yetkisiyle; 03:12'deki "farklı sekmede tek
        kayıt, bir kez" kuralının YERİNE — dönem sekmelerinin vade kalemleri Takvim'de düşüyordu): FARKLI SEKMEDE aynı dosya no da AYRI borç ve ayrı vade kalemidir
        (2.4.3 gibi) → bütün sekmelerin satır borçları toplanır (yalnız sözü olan sekme borç katmaz). Tahsilat bir kez (5c) değişmez."""
        adaylar, notlu = [], False
        for sk in self.sekmeler:
            satirlar = [c for n, c in sk["satirlar"] if n == no]
            if not satirlar:
                continue
            if sk["basliklar"] is None:
                return None  # taksit sekmesi: kart/taksit sütunlarının borç kuralı bu kâhinde yok
            if self.mut == 23:
                satirlar = satirlar[:1]
            vs = [self.satir_borcu(sk, c) for c in satirlar]
            if any(v is None for v in vs):
                return None
            if all(v == YOK for v in vs):
                continue
            if all(v in (YOK, NOT) for v in vs):
                notlu = True
                continue
            if any(v == NOT for v in vs):
                return None  # aynı sekmede aynı dosya no'nun hem borçlu hem notlu satırı — kural tanımsız
            adaylar.append(sum(v for v in vs if v != YOK))
        if notlu:
            return NOT if not adaylar else None  # Y1/Y3: borçsuz + not; başka sekmede borcu da olan dosya no — kural tanımsız
        if not adaylar:
            return 0
        if self.mut == 18:
            return adaylar[0]
        return sum(adaylar)

    def cok_sekme_sayisi(self):
        """K2 notu ("N dosya no birden çok sekmede; ayrı sayıldı"): birden çok sekmede geçen dosya no sayısı — ÇATAL (bütün sekmeler / yalnız borç kaynağı
        sekmeler; yalnız sözü olan sekmenin sayılıp sayılmadığı metinde yok)."""
        hepsi, borclu = 0, 0
        for no in self.kayitlar:
            sek = [sk for sk in self.sekmeler if any(n == no for n, _ in sk["satirlar"])]
            if len(sek) > 1:
                hepsi += 1
            kaynak = [sk for sk in sek if sk["basliklar"] is None or any(self.satir_borcu(sk, c) not in (YOK, NOT) for n, c in sk["satirlar"] if n == no)]
            if len(kaynak) > 1:
                borclu += 1
        return sorted({hepsi, borclu})

    # ───────────────────────── işlemler
    def tablo_yukle(self, a):
        # KAYIT ANAHTARI SÜREKLİLİĞİ (baş mimar kararı 23.10.2026): "Yerine koy" ile yeniden yüklenen tabloda kayda bağlı tahsilat kayıttan kopmaz (kayitTahsilat
        # kayıt no'suyla kalır); sağlaması tutmayan Vergi No / TC değeri kayıt kimliği sayılmaz — değeri değişse ya da silinse de kayıt aynı kayıttır.
        if self.mut == 38:
            self.kayitTahsilat.clear()
        onceki_imza = {no: kay.get("ham_kimlik") for no, kay in getattr(self, "kayitlar", {}).items()}
        eski_satir = self.satir_listesi() if self.sekmeler else None
        eski_sekme, eski_kayit = list(self.sekmeler), dict(self.kayitlar)
        self.kayitlar = {}
        self.sekmeler = []
        for sk in a["sekmeler"]:
            # /2 B3: sekmenin başlıkları ve hücreleri (koşucunun tabloMatrisi ile aynı düzen; kâhin hücre metninden okur)
            if sk["tur"] == "icra":
                bas = ["Dosya No", "Borçlu", "Telefon", "Alacak Tutarı", "Kalan"]
                satirlar = [(r["no"], {"Alacak Tutarı": r["alacak"], "Kalan": r["kalan"]}) for r in sk["kayitlar"]]
            elif sk["tur"] == "soz":
                bas = ["Dosya No", "Borçlu", "Söz Tarihi", "Söz Tutarı"]
                satirlar = [(r["no"], {"Söz Tarihi": r["tarih"], "Söz Tutarı": r["tutar"]}) for r in sk["kayitlar"]]
            elif sk["tur"] == "serbest":
                bas = list(sk.get("ilk") or ["Dosya No", "Borçlu"]) + list(sk["basliklar"])  # `ilk`: Fatura No + Müşteri ya da Dosya No'suz (yalnız Müşteri)
                satirlar = [(r["no"], dict(r.get("hucreler", {}))) for r in sk["kayitlar"]]
            else:
                bas, satirlar = None, [(r["no"], None) for r in sk["kayitlar"]]
            self.sekmeler.append({"ad": sk["ad"], "tur": sk["tur"], "basliklar": bas, "satirlar": satirlar, "adlar": [r["isim"] for r in sk["kayitlar"]],
                                  "dosyalar": [None if (sk.get("ilk") and len(sk["ilk"]) == 1) else r.get("dosya", r["no"]) for r in sk["kayitlar"]],
                                  "telefon": [str((r.get("hucreler") or {}).get("Telefon") or r.get("tel") or "").strip() for r in sk["kayitlar"]]})
            kimlik_sutun = [h for h in (sk.get("basliklar") or []) if tr_kucuk(h) in KISI_KIMLIK_BASLIK] if sk["tur"] == "serbest" else []
            for r in sk["kayitlar"]:
                no = r["no"]
                k = self.kayitlar.setdefault(no, {"sekmeler": [], "tur": sk["tur"], "isim": r["isim"], "items": [], "kalan": 0, "kimlikler": set(), "adlar": set(),
                                                  "kimliksiz_satir": False})
                if sk["ad"] not in k["sekmeler"]:
                    k["sekmeler"].append(sk["ad"])
                k["adlar"].add(r["isim"])
                tel_r = str((r.get("hucreler") or {}).get("Telefon") or r.get("tel") or "").strip()
                if tel_r:
                    k.setdefault("telefonlar", set()).add(tel_r)
                satir_kimlik = False
                k.setdefault("ham_kimlik", set()).update(str((r.get("hucreler") or {}).get(h) or "").strip() for h in kimlik_sutun)
                for h in kimlik_sutun:  # C3: satırın kimliği (boş hücre kimliksiz)
                    v = str((r.get("hucreler") or {}).get(h) or "").strip()
                    if v and (kimlik_gecerli(v) or self.mut == 33):  # C3 kararı: sağlama hanesi tutmayan değer kimlik sayılmaz
                        k["kimlikler"].add(v)
                        satir_kimlik = True
                if not satir_kimlik:
                    k["kimliksiz_satir"] = True
                if sk["tur"] == "taksit":
                    k["items"] = [(t, kurus(v)) for t, v in r["taksitler"]]
                    k["kalan"] = sum(v for _, v in k["items"])
        if self.mut == 39:  # geçersiz değer anahtara girseydi: ham kimlik değerleri değişen kaydın tahsilatı kopardı
            for no, kay in self.kayitlar.items():
                if onceki_imza.get(no) is not None and onceki_imza[no] != kay.get("ham_kimlik"):
                    self.kayitTahsilat[no] = 0
        if eski_satir is not None:
            self.bag_surekliligi(a, eski_satir, eski_sekme, eski_kayit)

    def satir_listesi(self):
        """BAĞ SÜREKLİLİĞİ: yüklü tablonun satırları — sekme, sıra (konum), ref (kâhinin kayıt no'su), ad, kişi değeri (ad; varsa telefon ya da geçerli TCKN/VKN), borç."""
        out = []
        for sk in self.sekmeler:
            kim_sutun = [h for h in (sk.get("basliklar") or []) if tr_kucuk(h) in KISI_KIMLIK_BASLIK]
            for i, (no, c) in enumerate(sk["satirlar"]):
                ad = sk.get("adlar", [None] * (i + 1))[i]
                tel = (sk.get("telefon") or [""] * (i + 1))[i]
                kim = next((str((c or {}).get(h) or "").strip() for h in kim_sutun if kimlik_gecerli(str((c or {}).get(h) or "").strip())), "")
                b = self.satir_borcu(sk, c) if sk["tur"] == "serbest" and sk["basliklar"] is not None else None
                # NETLEŞTİRME (1): içerik = tabloya yazılan bütün hücreler (Dosya No, ad, öbür hücreler; boş hücre yok sayılır)
                dosya = (sk.get("dosyalar") or [None] * (i + 1))[i]
                icerik = (dosya, ad, tuple(sorted((k, str(v).strip()) for k, v in (c or {}).items() if str(v).strip())))
                out.append({"sekme": sk["ad"], "sira": i, "ref": no, "ad": ad, "kd": (ad, (kim if self.mut == 56 else tel or kim) or None), "borc": b, "icerik": icerik, "dosya": dosya, "kimlik": kim or None})
        return out

    def bag_surekliligi(self, a, eski, eski_sekme, eski_kayit):
        """TABLO BAĞ SÜREKLİLİĞİ (baş mimar kararı 23.10.2026): (1) Yerine koy / Devamı olarak ekle / Sheets eşitlemesi kayda bağlı veriyi (kayıt tahsilatı, not, düzeltme,
        "Ödendi say", cari bağı) SESSİZCE koparmaz. (2) Güvenli eşleşme varsa bağ yeni satıra taşınır: eski ve yeni satır aynı kişi değerini taşır ve o kişi değeri eski ve
        yeni tabloda TEK satırdadır — ya da AYNI KONUMDAKİ satır aynı kişi değerini taşır; tutar/vade değişse, kolon eklense, sıra değişse de bağ aynı kişide kalır. (3) Güvenli
        eşleşme yoksa önizlemede eşleşmeyen kayıtları ADIYLA söyleyen uyarı ve ONAY; eşleşmeyen bağlı veri silinmez (yeri kuralda yok → o adın denetimi yapılmaz). (4) Devamı
        olarak ekle mevcut kayıtlarla aynı kişi + aynı tutar görünen satırları önizlemede söyler ve onay ister. Denetimler `adim:<id>:onay`, `adim:<id>:uyariAdlari`."""
        if a.get("mod") == "devam":
            # NETLEŞTİRME 2 (karar sahibi 23.10.2026): Devamı olarak ekle'de (a) içeriği tamamen aynı satır mevcut kaydın KENDİSİdir; (b) GÜVENLİ EŞLEŞEN satır (aynı kişi
            # değeri + iki tabloda tek satır, ya da aynı konum + aynı kişi) mevcut kaydın GÜNCELLEMESİdir — ikinci kez eklenmez, bağları kendisinde, uyarı/onay yok; (c) "aynı
            # görünen satır" uyarısı + onay yalnız güvenli eşleşmeyen VE ikinci kez eklenecek (yeni kayıt açılacak) aynı kişi + aynı tutar satırı için; yeni kayıt açılır.
            yeni = self.satir_listesi()
            esles = {}  # yeni satırın ref'i → mevcut kaydın ref'i (aynı içerik ya da güncelleme)
            for y in yeni:
                if self.mut != 45 and any(e["icerik"] == y["icerik"] for e in eski):
                    esles[y["ref"]] = next(e for e in eski if e["icerik"] == y["icerik"])["ref"]
                    continue
                if self.mut == 46:
                    continue
                ae = [e for e in eski if e["kd"] == y["kd"]]
                ay = [z for z in yeni if z["kd"] == y["kd"]]
                if len(ae) == 1 and len(ay) == 1:
                    esles[y["ref"]] = ae[0]["ref"]
                    continue
                # Karar (Mete Er, 23.10.2026): "aynı konum + aynı kişi" YALNIZ o kişi değeri sekmede iki tabloda da AYNI SAYIDA satırdayken geçerli; eklenen dosyada (ya da
                # mevcut tabloda) sayı farklıysa eşleşme belirsiz → güvenli değil → yeni kayıt (+ aynı görünen uyarısı)
                konum = next((e for e in eski if e["sekme"] == y["sekme"] and e["sira"] == y["sira"]), None)
                if (self.mut == 42 and konum and konum["kd"] == y["kd"] and konum["ref"] not in esles.values()
                        and sum(1 for e in eski if e["sekme"] == y["sekme"] and e["kd"] == y["kd"]) == sum(1 for z in yeni if z["sekme"] == y["sekme"] and z["kd"] == y["kd"])):
                    esles[y["ref"]] = konum["ref"]  # N3: konum eşleşmesi tekil kişi değerinin içinde — ayrı kural yalnız mutant 42
            # güncelleme: mevcut kaydın satırı yeni satırın hücrelerini alır (borç yeni satırdan); yeni satır sekmeden çıkar, yeni kayıt açılmaz
            yeni_hucre = {}
            for sk in self.sekmeler:
                for no, c in sk["satirlar"]:
                    if no in esles:
                        yeni_hucre[esles[no]] = c
            for sk in eski_sekme:
                sk["satirlar"] = [(no, yeni_hucre.get(no, c)) for no, c in sk["satirlar"]]
            for sk in self.sekmeler:
                tut = [i for i, (no, _) in enumerate(sk["satirlar"]) if no not in esles]
                for alan in ("satirlar", "adlar", "telefon", "dosyalar"):
                    if alan in sk:
                        sk[alan] = [sk[alan][i] for i in tut]
            for no in esles:
                self.kayitlar.pop(no, None)
            eklenen = [y for y in yeni if y["ref"] not in esles]
            self.sekmeler = eski_sekme + self.sekmeler
            birlesik = dict(eski_kayit)
            for no, kay in self.kayitlar.items():
                if no in birlesik:
                    birlesik[no]["sekmeler"] = list(dict.fromkeys(birlesik[no]["sekmeler"] + kay["sekmeler"]))
                else:
                    birlesik[no] = kay
            self.kayitlar = birlesik
            cift = sorted({y["ad"] for y in eklenen if y["borc"] is not None and any(e["kd"] == y["kd"] and e["borc"] == y["borc"] for e in eski)})
            if self.mut == 43:
                cift = []
            self.d("adim:%s:onay" % a["id"], bool(cift), "KULLANICI", "bağ sürekliliği (4) + NETLEŞTİRME 2: yalnız ikinci kez eklenecek aynı kişi + aynı tutar satırında onay")
            self.d("adim:%s:uyariAdlari" % a["id"], cift, "KULLANICI", "bağ sürekliliği (4) + NETLEŞTİRME 2: önizleme ikinci kez eklenecek aynı görünen satırları adıyla söyler")
            return
        yeni = self.satir_listesi()
        dosyali_sekme = {y["sekme"] for y in yeni if y["dosya"] is not None}
        tutanlar = sorted({no for no, v in self.kayitTahsilat.items() if v} | {c["kayit"] for c in self.cariler.values() if c.get("kayit")})
        eslesmeyen = []
        for h in tutanlar:
            er = next((e for e in eski if e["ref"] == h), None)
            if er is None:
                continue  # tablo dışı kayıt (ör. taksit kartı anahtarı) — bu kuralın konusu değil
            hedef = None
            if er["dosya"] is not None and er["sekme"] in dosyali_sekme and self.mut != 49:
                # N1 (kullanıcı kararı A, 23.10.2026): Dosya No'lu tabloda her kayıt KENDİ dosya numarasıyla tanınır — bağ yalnız aynı dosya numarasında kalır; numarası
                # değişen kaydın bağı yeni dosyaya TAŞINMAZ, eski dosyada kalır (Yerine Koy onayı adıyla söyler). Kişi eşleşmesi yalnız Dosya No'suz tabloda. [YAYGIN yorum]
                # Dosya No kolonu yeni tabloda HİÇ yoksa eski kural (kişi eşleşmesi) — karar bu durumu söylemiyor.
                ayni_dosya = {y["ref"] for y in yeni if y["dosya"] == er["dosya"]}
                if len(ayni_dosya) == 1:
                    hedef = next(iter(ayni_dosya))
                if hedef is None:
                    eslesmeyen.append(er["ad"])
                    self.kayip_dosya[("dosya", er["dosya"])] = self.kayip_dosya.get(("dosya", er["dosya"]), 0) + self.kayitTahsilat.pop(h, 0)
                    for c in self.cariler.values():
                        if c.get("kayit") == h:
                            c["kayit"] = None
                    continue
                if hedef != h:
                    self.kayitTahsilat[hedef] += self.kayitTahsilat.pop(h, 0)
                for c in self.cariler.values():
                    if c.get("kayit") == h:
                        c["kayit"] = hedef
                continue
            ayni_icerik = [y for y in yeni if y["icerik"] == er["icerik"]] if self.mut not in (40, 44) else []
            if ayni_icerik:
                # NETLEŞTİRME (1): içeriği tamamen aynı satır mevcut kaydın kendisidir (yalnız yeri değişse de) — bağ yerinde, onay yok
                hedef = next((y for y in ayni_icerik if y["sekme"] == er["sekme"] and y["sira"] == er["sira"]), ayni_icerik[0])["ref"]
            elif self.mut != 40:
                ayni_eski = [e for e in eski if e["kd"] == er["kd"]]
                ayni_yeni = [y for y in yeni if y["kd"] == er["kd"]]
                if len(ayni_eski) == 1 and len(ayni_yeni) == 1:
                    hedef = ayni_yeni[0]["ref"]
                elif self.mut == 42:
                    # N3 (karar sahibi 23.10.2026): "aynı konum + aynı kişi" YALNIZ kişi değeri sekmede eski ve yeni tabloda TEK satırken geçerli — bu da tekil kişi değeri
                    # kuralının içindedir; aynı adlı iki kişi yer değiştirip ikisinin tutarı da değişirse bağ HİÇBİR YERE taşınmaz (uyarı + onay). Mutant 42: eski "aynı sayıda" kuralı.
                    konum = next((y for y in yeni if y["sekme"] == er["sekme"] and y["sira"] == er["sira"]), None)
                    ayni_sayi = (sum(1 for e in eski if e["sekme"] == er["sekme"] and e["kd"] == er["kd"])
                                 == sum(1 for y in yeni if y["sekme"] == er["sekme"] and y["kd"] == er["kd"]))
                    if konum and konum["kd"] == er["kd"] and ayni_sayi:
                        hedef = konum["ref"]
            if hedef is not None:
                if hedef != h:
                    self.kayitTahsilat[hedef] += self.kayitTahsilat.pop(h, 0)
                for c in self.cariler.values():
                    if c.get("kayit") == h:
                        c["kayit"] = hedef
                continue
            eslesmeyen.append(er["ad"])
            kalan = self.kayitTahsilat.pop(h, 0)  # N3: eşleşmeyen bağ HİÇBİR satıra taşınmaz (silinmez ama tabloda kimsenin değildir) — kişinin raporunda görünmez
            if er["kimlik"] and kalan:
                # N1 (kimlik kolonlu tablo): kayıt kendi geçerli kimliğiyle tanınır — kimliği değişen kaydın bağı eskide kalır, aynı kimlik geri gelirse yeniden görünür
                self.kayip_dosya[("kimlik", er["kimlik"])] = self.kayip_dosya.get(("kimlik", er["kimlik"]), 0) + kalan
            for c in self.cariler.values():
                if c.get("kayit") == h:
                    c["kayit"] = None
        # N1: tablodan kalkmış Dosya No (kimlik kolonlu tabloda geçerli kimlik) geri geldiyse bağı yeniden görünür (mutant 50: görünmez). Eski satırların bağları
        # yukarıda yerleştikten SONRA eklenir: geri dönen bağ yeni satırındır, eski tablonun o satırı gibi yeniden eşlenmez.
        for (tur, deger), tutar in list(self.kayip_dosya.items()):
            y = next((y for y in yeni if y[tur] == deger), None)
            if y is not None and self.mut != 50:
                self.kayitTahsilat[y["ref"]] += tutar
                del self.kayip_dosya[(tur, deger)]
        if self.mut == 40:
            eslesmeyen = []  # aday 16 davranışı: bağ sessizce kopar
        adlar = sorted(set(eslesmeyen))
        self.bag_kopan_adlar |= set(adlar)
        if self.mut == 41:
            adlar = []
        self.d("adim:%s:onay" % a["id"], bool(adlar), "KULLANICI", "bağ sürekliliği (3) güvenli eşleşme yoksa onay; hepsi güvenliyse onaysız")
        self.d("adim:%s:uyariAdlari" % a["id"], adlar, "KULLANICI", "bağ sürekliliği (3) önizleme eşleşmeyen kayıtları adıyla söyler")

    # ───────────────────────── /3 K6.1: Vade Tarihi / Beklenen Ödeme Tarihi doğrulaması
    @staticmethod
    def tarih_gecerli(v):
        """K6.1 biçim: YYYY-AA-GG ve gerçek bir gün."""
        import datetime
        import re
        if not isinstance(v, str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", v):
            return False
        try:
            datetime.date.fromisoformat(v)
        except ValueError:
            return False
        return True

    def vade_hatasi(self, tarih, alanlar):
        """K6.1 [BAŞ MİMAR]: Vade Tarihi ya da Beklenen Ödeme Tarihi kaydın tarihinden ÖNCE olamaz → 400 (`field`); biçimsiz tarih → 400. Boş = yok.
        alanlar: [(değer, alan adı)]. Dönüş: hatalı alanın adı ya da None. Mutant 88: önce olabilir; 102: biçim denetlenmez."""
        for deger, alan in alanlar:
            if deger in (None, ""):
                continue
            if not self.tarih_gecerli(deger):
                if self.mut == 102:
                    continue
                return alan
            if deger < tarih and self.mut != 88:
                return alan
        # K6.5 [BAŞ MİMAR]: Beklenen Ödeme Tarihi Vade Tarihi'nden ÖNCE olabilir (erken ödeme sözü; Xero/Sage expected date serbest) — mutant 109: 400
        if self.mut == 109 and len(alanlar) == 2 and alanlar[0][0] and alanlar[1][0] and alanlar[1][0] < alanlar[0][0]:
            return alanlar[1][1]
        return None

    def _ret_400(self, a, alan, kod=None):
        self.d("adim:%s:http" % a["id"], 400, "BAŞ MİMAR", "K6.1 Vade / Beklenen Ödeme Tarihi kaydın tarihinden önce ya da biçimsiz → 400")
        if alan:
            self.d("adim:%s:alan" % a["id"], alan, "YAYGIN", "K6.1 400 yanıtının `field`'ı hatalı alanın adı (alanın değeri kararda yazılı değil — İNCELE)")
        if kod:
            self.d("adim:%s:kod" % a["id"], kod, "BAŞ MİMAR", "K6.5 açılış satırı yokken açılış vadesi → 400 opening-missing")
        return ("ret", "BAŞ MİMAR")

    def cari_ac(self, a):
        tarih = a.get("tarih", self.bugun)
        if self.v3 and a.get("acilis"):
            alan = self.vade_hatasi(tarih, [(a.get("acilisVade"), "openingDueDate"), (a.get("acilisBeklenen"), "openingExpectedDate")])
            if alan:
                return self._ret_400(a, alan)
        elif self.v3 and (a.get("acilisVade") or a.get("acilisBeklenen")) and self.mut != 110:
            return self._ret_400(a, None, kod="opening-missing")  # K6.5 [BAŞ MİMAR]: açılış satırı yoksa açılış vadesi → 400 opening-missing; cari açılmaz
        yon = a.get("acilisYon", "borc")
        self.cariler[a["ad"]] = {"tur": a.get("tur", "musteri"), "isim": a["isim"], "kayit": a.get("kayit"),
                                 "acilis": kurus(a["acilis"]) if a.get("acilis") else 0, "tckn": a.get("tckn"), "acilisYon": yon}
        if a.get("tur") == "diger" and (not self.k250 or self.mut == 563):  # bakım 56 (§68 Y56-26): G-2 — Diğer 336
            self.mizanBilinir = False  # bakım 31 (§43 Y31-6) dil eki: Diğer türünün TDHP karşılığı bu kâhinde yok
        if a.get("acilis"):
            self.hareketler["acilis:" + a["ad"]] = {"cari": a["ad"], "tur": "acilis", "yon": yon, "tutar": kurus(a["acilis"]), "tarih": tarih, "seq": self.yeni_seq(),
                                                     "vade": a.get("acilisVade") or "", "beklenen": a.get("acilisBeklenen") or "", "aktif": True}
            if yon == "alacak" and not self.k250:
                self.mizanBilinir = False  # alacak yönlü açılışın TDHP karşılığı bu kâhinde yok (2.5.0: M-03 B 519 / A CH — C13.1)
        return "ok"

    # ───────────────────────── /2 B5: Nihai Tüketici carisi (U1)
    NT_AD = "Nihai Tüketici"
    NT_KIMLIK = "11111111111"

    def nt_uygun(self, ad):
        c = self.cariler.get(ad)
        return bool(c) and not c.get("silindi") and c.get("tckn") == self.NT_KIMLIK and c["isim"] == self.NT_AD

    def nihai_tuketici(self, a):
        """U1 ([KULLANICI] 22.10 21:41 UTC (b): "kendi işaretli carisi, adı belli caride 11111111111 uyarısı"; [AJAN] U1 metni): yalnız programın işaretli
        carisi kullanılır — silinmemiş, TCKN 11111111111, adı "Nihai Tüketici". İşaretli yoksa (ya da koşulu yitirdiyse) bu koşulları taşıyan EN ESKİ cari
        benimsenir, o da yoksa yeni açılır. Adı belli 11111111111'li cari ASLA seçilmez."""
        et = "KULLANICI"
        if self.nt_isaretli and (self.nt_uygun(self.nt_isaretli) or self.mut == 21):
            secilen, yeni = self.nt_isaretli, False
        else:
            if self.nt_isaretli:
                et = "AJAN"  # işaretlinin koşulu yitirmesi (ad/kimlik değişti, silindi) — ayrıntı [AJAN]
            if self.mut == 20:
                aday = [ad for ad, c in self.cariler.items() if not c.get("silindi") and c.get("tckn") == self.NT_KIMLIK]
            else:
                aday = [ad for ad in self.cariler if self.nt_uygun(ad)]
            if aday:
                secilen, yeni = aday[0], False
                et = "AJAN"  # en eskiyi benimseme [AJAN]
            else:
                self.nt_sayac += 1
                secilen, yeni = "@nt%d" % self.nt_sayac, True
                self.cariler[secilen] = {"tur": "musteri", "isim": self.NT_AD, "kayit": None, "acilis": 0, "tckn": self.NT_KIMLIK, "nt": True}
        self.nt_isaretli = secilen
        self.d("adim:%s:secilen" % a["id"], secilen, et, "B5 U1 Nihai Tüketici yalnız işaretli/uygun cari")
        self.d("adim:%s:olusturuldu" % a["id"], yeni, et, "B5 U1 uygun cari yoksa yeni açılır")
        return "ok"

    def kullanici_ac(self, a):
        """/2 B5b: Kasa'yı görme yetkisi kaldırılmış kullanıcı (rol + kaldırılan yetkiler)."""
        self.kullanicilar[a["ad"]] = {"rol": a.get("rol", "avukat"), "kaldir": a.get("kaldir", ["cash.view"])}
        return "ok"

    def cari_sil(self, a):
        if a["cari"] not in self.cariler:
            return ("ret", "YAYGIN")  # (yalnız mutasyonlu dünyada: cari hiç açılmadı)
        if not self.k249:
            self.cariler[a["cari"]]["silindi"] = True
            return "ok"
        return self.c1_sil(a)

    # ───────────────────────── 2.4.9 C1 — HAREKETLİ CARİ SİLİNEMEZ (KARARLAR.md §12; kaynak: KULLANICI KARAR A + İLKE 03.11, S1 A / S2 A; BAŞ MİMAR H1–H14, Y2, R2, G1, §13)
    def _c1_tek(self, cari, silinenler):
        """C1.1 hareket tanımı (H1–H14'ün kâhinde kurulabilenleri): carinin TUTAR TAŞIYAN kayıtları → [(kod, İLKEYLE mi)]. silinenler=False (C1.4 S1 A): yalnız canlı kayıtlar;
        True (C1.10 Y2 kalıcı silme): Silinenler'dekiler de. Tutar taşımayanlar (C1.3: ad değişikliği, not, kayıt (tablo) tahsilatı) sayılmaz."""
        m = self.mut
        sil = silinenler or m == 151
        out = []
        tur_kod = {"tahsilat": "H1", "odeme": "H1", "borc": "H2", "alacak": "H2", "acilis": "H3"}
        for h in self.hareketler.values():  # H1 tahsilat / ödeme (nakit, havale), H2 Borç / Alacak Yaz, H3 Açılış Bakiyesi
            if h["cari"] != cari or not (h["aktif"] or (sil and h["tur"] != "acilis")):
                continue
            if m == 154 and h["tur"] in ("borc", "alacak", "acilis"):
                continue
            if m == 156 and h.get("geriYuklendi"):
                continue
            out.append((tur_kod[h["tur"]], False))
        for x in self.kapaticilar.values():  # H4 stok satırı (satış iadesi, stok satışı, alış iadesi); H7 değersiz alacak satırı
            if x["cari"] != cari or not x["aktif"]:
                continue
            if x["tur"] == "degersiz":
                out.append(("H7", False))
                continue
            if m == 163 or (m == 171 and x.get("urunSilindi")):
                continue
            out.append(("H4", bool(x.get("urunSilindi"))))  # C1.11: ürünü silinmiş stok satırı — İLKEYLE (BAŞ MİMAR §2 H4)
        for f in self.faturalar.values():  # H9 fatura — kesilmiş, taslak, iptal, iade faturası
            if f["cari"] != cari or (f["durum"] == "silindi" and not sil):
                continue
            if m == 153 and f["durum"] in ("taslak", "iptal"):
                continue
            if m == 156 and f.get("geriYuklendi"):
                continue
            out.append(("H9", False))
        for e in self.evraklar.values():  # H11 çek / senet: alınan evrakın carisi; ciro alan cari
            if e["cari"] == cari and (e["durum"] != "silindi" or sil) and m != 172 and not (m == 156 and e.get("geriYuklendi")):
                out.append(("H11", False))
            if e.get("ciroCari") == cari and e["durum"] == "ciro" and m != 162:
                out.append(("H11", False))
            if e.get("karsiliksizCari") == cari and e["durum"] == "karsiliksiz" and m != 172:
                out.append(("H11", False))  # 2.5.0 C14.3: karşılıksızda seçilen cariye bağlanan evrak o carinin hareketi (C1.1 H11)
        for kt in self.kartlar.values():  # H12 taksit kartı (C1.5 S2 A: tutarı sıfır kart dahil)
            if kt["cari"] != cari or not (kt["aktif"] or (sil and kt.get("silindi"))):
                continue
            if m == 152 and kt["toplam"] == 0:
                continue
            if m == 156 and kt.get("geriYuklendi"):
                continue
            out.append(("H12", False))
        for sp in self.supheliler.values():  # H13 şüpheli alacak kaydı
            if sp["cari"] == cari:
                out.append(("H13", False))
        c = self.cariler.get(cari, {})
        if m == 165 and c.get("adlandirildi"):
            out.append(("degisiklik", False))
        if m == 166 and c.get("kayit") is not None and any(o["aktif"] and o["kayit"] == c["kayit"] for o in self.kayitOdeme.values()):
            out.append(("kayit-tahsilati", False))
        return out

    def c1_hareketler(self, cari, silinenler=False):
        """C1.1 + C1.12: hareket CARİYE bağlıdır (kimlik). Mutant 164: ada göre (aynı adlı canlı carilerin hareketleri birlikte)."""
        if self.mut == 164:
            isim = self.cariler[cari]["isim"]
            out = []
            for ad, c in self.cariler.items():
                if c["isim"] == isim and (ad == cari or not c.get("silindi")):
                    out += self._c1_tek(ad, silinenler)
            return out
        return self._c1_tek(cari, silinenler)

    def _c1_hedef(self, a):
        """C1.6: adımın yazdığı ya da geri yüklediği kaydın carisi (yoksa None)."""
        i = a["islem"]
        if i in C1_YAZIM:
            return a.get("cari")
        kaynak = {"hareket_geri_yukle": (self.hareketler, "hareket"), "evrak_geri_yukle": (self.evraklar, "evrak"), "fatura_geri_yukle": (self.faturalar, "fatura")}.get(i)
        if kaynak:
            x = kaynak[0].get(a.get(kaynak[1]))
            return x["cari"] if x else None
        return None

    def _c1_kasadan_dus(self, cari):
        """Mutant 160 / 173: carinin canlı nakit tahsilat / ödemeleri Kasa'dan düşer (yanlış dünya)."""
        for hn, h in self.hareketler.items():
            if h["cari"] == cari and h["aktif"] and h["tur"] in ("tahsilat", "odeme") and h["ref"].get("nakit", True):
                self.kasa += -h["ref"]["tutar"] if h["tur"] == "tahsilat" else h["ref"].get("brut", h["ref"]["tutar"])
                self.kasa_hareket = [x for x in self.kasa_hareket if x[3] != hn]

    def c1_sil(self, a):
        """C1.1 / C1.2 / C1.9: Sil (DELETE /accounts/:id). Hareketli → ret 409 account-has-movements (+ Pasife Al önerisi), hiçbir şey değişmez; hareketsiz → silinir, Silinenler'de."""
        ad = a["cari"]
        c = self.cariler[ad]
        self.c1_izlenen.add(ad)
        if c.get("silindi"):
            return ("ret", "YAYGIN", "C1: silinmiş cari yeniden silinemez (cari listede yok)")
        neden = self.c1_hareketler(ad)
        engel = bool(neden) and self.mut != 150 and not (self.mut == 161 and c.get("pasif"))
        if self.mut == 167:
            engel = True
        if engel:
            self.d("adim:%s:http" % a["id"], 409, "BAŞ MİMAR", "C1 (iş listesi): hareketli cari silme isteği 409")
            self.d("adim:%s:kod" % a["id"], "account-has-movements", "BAŞ MİMAR", "C1 tasarım §5 Y1 (onay §13): ret kodu account-has-movements")
            if not c.get("pasif"):
                self.d("adim:%s:pasifeAl" % a["id"], True, "YAYGIN", "C1.1 KARAR A 'program Pasife Al önerir' — öneri ret iletisinde (deleteBlock ile aynı yer; okuma, İNCELE)")
            if self.mut == 173:
                self._c1_kasadan_dus(ad)
            ilkeyle = bool(neden) and all(x[1] for x in neden)
            return ("ret", "BAŞ MİMAR" if ilkeyle else "KULLANICI",
                    "C1.1 KARAR A + İLKE: hareketi olan cari silinemez → Pasife Al (hareket: %s)" % ",".join(sorted(set(x[0] for x in neden)) or ["—"]))
        c["silindi"] = True
        c["silinenlerde"] = self.mut != 159
        kayitli = c.get("kayit") is not None and any(o["aktif"] and o["kayit"] == c["kayit"] for o in self.kayitOdeme.values())
        self._ok_etiket[a["id"]] = ("BAŞ MİMAR" if kayitli else "KULLANICI",
                                   "C1.2 KARAR A: hiç hareketi olmayan cari silinir (Silinenler'e gider)"
                                   + (" · C1.3 §2.1 İLKEYLE: kayıt (tablo) tahsilatı cariye bağlı değil" if kayitli else ""))
        return "ok"

    def cari_geri_yukle(self, a):
        """C1.7 [KULLANICI KARAR A]: Silinenler → Cari Geri Yükle. Cariden AYRI silinmiş kayıtlar Silinenler'de kalır [BAŞ MİMAR §4 S1 A gerekçesi]; mutant 169: onlar da gelir."""
        c = self.cariler.get(a["cari"])
        if not c or not c.get("silindi") or (self.k249 and not c.get("silinenlerde")):
            return ("ret", "YAYGIN", "C1.7: Silinenler'de bu cari yok")
        c["silindi"] = False
        c["silinenlerde"] = False
        self.c1_izlenen.add(a["cari"])
        if self.mut == 169:
            for hn, h in self.hareketler.items():
                if h["cari"] == a["cari"] and not h["aktif"] and h["tur"] != "acilis":
                    self.hareket_geri_yukle({"hareket": hn})
            for e in self.evraklar.values():
                if e["cari"] == a["cari"] and e["durum"] == "silindi" and "silinmedenOnce" in e:
                    e["durum"] = e.pop("silinmedenOnce")
            for f in self.faturalar.values():
                if f["cari"] == a["cari"] and f["durum"] == "silindi":
                    f["durum"] = f.pop("silinmedenOnce")
        self._ok_etiket[a["id"]] = ("KULLANICI", "C1.7 KARAR A: daha önce silinmiş cariler Silinenler'den geri yüklenebilir kalır")
        return "ok"

    def pasife_al(self, a):
        """C1.9 [BAŞ MİMAR §5 G1; KARAR A öneri yolu]: Pasife Al — cari pasif; bakiye, Kasa, mizan AYNI (hareket korunur). Mutant 160: nakit hareketler Kasa'dan düşer."""
        c = self.cariler.get(a["cari"])
        if not c or c.get("silindi"):
            return ("ret", "YAYGIN", "C1.9: cari yok")
        c["pasif"] = True
        self.c1_izlenen.add(a["cari"])
        if self.mut == 160:
            self._c1_kasadan_dus(a["cari"])
        self._ok_etiket[a["id"]] = ("BAŞ MİMAR", "C1.9 §5 G1: Pasife Al gizler (Pasif), hareket korunur")
        return "ok"

    def kart_sil(self, a):
        """C1.4 dil eki: taksit kartını sil (Silinenler'e). Kâhin yalnız tahsilatsız kartı kurar (tahsilatlı kartın Kasa etkisi bu kâhinde yok)."""
        kt = self.kartlar.get(a["kart"])
        if not kt or not kt["aktif"]:
            return ("ret", "YAYGIN", "kart yok")
        if kt["tasinan"] or kt.get("parca"):
            raise SystemExit("kart_sil yalnız tahsilatsız kart (senaryo kurmaz): %s" % a["kart"])
        if self.k250 and kt["mevcut"] and kt["items"]:
            kt["_kalan_silinirken"] = self._kart_kalan(a["kart"])  # bakım 51 (§63 Y51-6): geri yükleme sınırının ölçüsü
        kt["aktif"] = False
        kt["silindi"] = True
        self._k55_yenile(kt["cari"])
        return "ok"

    def _kart_kalan(self, no):
        """Bakım 51 (§63 Y51-6): kartın o andaki GÖSTERİLEN Kalan'ı (karşı yönlü kalemli caride §61 Y49-1'den); None = okunamıyor. Durumu değiştirmez."""
        cari = self.kartlar[no]["cari"]
        self._onbellek = {}
        t = self.tyk250(cari)
        if t["neden"]:
            k_ = None
        elif self._capraz250(cari):
            nk = self._net_kart(cari)
            k_ = nk["kalan"] if nk is not None else None
        else:
            k_ = t["kuyruk"]
        self._onbellek = {}
        return None if k_ is None else sum(v for ad, v in k_.items() if ad.startswith("kart:") and ad[5:].rsplit("#", 1)[0] == no)

    def kart_geri_yukle(self, a):
        """C1.8 [BAŞ MİMAR §5 R2 + §4 S1 A gerekçesi]: Silinenler → taksit kartı Geri Yükle; kartın silinmiş carisi de geri gelir. Mutant 170: gelmez, kart geri yüklenemez."""
        kt = self.kartlar.get(a["kart"])
        if not kt or not kt.get("silindi"):
            return ("ret", "YAYGIN", "Silinenler'de bu kart yok")
        c = self.cariler.get(kt["cari"])
        cari_geldi = bool(c and c.get("silindi"))
        if cari_geldi:
            if self.mut == 170:
                return ("ret", "BAŞ MİMAR", "mutant 170")
            c["silindi"] = False
            c["silinenlerde"] = False
            self.c1_izlenen.add(kt["cari"])
        kt["aktif"] = True
        kt.pop("silindi", None)
        if self.k249:
            kt["geriYuklendi"] = True
        if self.k250 and kt.get("api") and kt["mevcut"] and kt.get("satis") is None and kt["items"] and self.mut != 519:
            # bakım 51 (§63 Y51-6) [girdi §2 (1) — eski kural 2.0.13; bakım 50'nin SUS'u kalktı]: sınır (bakiye − öbür kartların gösterilen Kalan'ı) kartın SİLİNDİĞİ andaki Kalan'ından azsa
            # kart geri YÜKLENMEZ. Mutantlar: 519 denetlenmez, 528 brüt tutar.
            kalan_ = kt.get("_kalan_silinirken")
            if self.mut == 528:
                kalan_ = kt["toplam"]
            self._onbellek = {}
            self._k55_yenile(kt["cari"])
            # bakım 55 (§67 Y55-11) [KULLANICI S-258-12 = A]: arada alınan para kartın taksitlerinden düşer, kart geri gelir; ret yalnız kartın borcu arada başka karta alınmışsa. Mutant 554: eski sınır
            if kalan_ and self._g2b_okumalar(a["kart"], kalan_)[1] is False and (self.mut in (528, 554) or not self._k55_sigar(kt["cari"])):
                kt = self.kartlar[a["kart"]]
                kt["aktif"], kt["silindi"] = False, True
                kt.pop("geriYuklendi", None)
                self._k55_yenile(kt["cari"])
                if cari_geldi:
                    c["silindi"] = c["silinenlerde"] = True
                self._onbellek = {}
                return ("ret", "BAŞ MİMAR", "§63 Y51-6: taksitlendirilebilecek borç kartın kalanından (%d) az — Silinenler'deki kart geri yüklenmez" % kalan_)
        if cari_geldi:
            self._ok_etiket[a["id"]] = ("BAŞ MİMAR", "C1.8 §5 R2: taksit kartı geri yüklenince silinmiş carisi de geri gelir")
        return "ok"

    def fatura_sil(self, a):
        """C1.4 dil eki: TASLAK faturayı sil (Silinenler "Fatura"). Kâhin başka durumdaki faturayı silmez."""
        f = self.faturalar.get(a["fatura"])
        if not f or f["durum"] != "taslak":
            raise SystemExit("fatura_sil yalnız taslak fatura (senaryo kurmaz): %s" % a["fatura"])
        f["silinmedenOnce"] = f["durum"]
        f["durum"] = "silindi"
        self.fatura_sil_izlenen.add(a["fatura"])
        return "ok"

    def fatura_geri_yukle(self, a):
        f = self.faturalar.get(a["fatura"])
        if not f or f["durum"] != "silindi":
            return ("ret", "YAYGIN", "Silinenler'de bu fatura yok")
        f["durum"] = f.pop("silinmedenOnce")
        if self.k249:
            f["geriYuklendi"] = True
        return "ok"

    def urun_sil(self, a):
        """C1.11 dil eki: stok adımlarının mal kartını sil. Carideki stok satırı bakiyede durur ve hareket kalır (BAŞ MİMAR §2 H4 İLKEYLE)."""
        for x in self.kapaticilar.values():
            if x["tur"] in ("stok_iade", "alis_iade", "stok_satis"):
                x["urunSilindi"] = True
        return "ok"

    def cari_adlandir(self, a):
        if a["cari"] not in self.cariler:
            return ("ret", "YAYGIN")
        if self.k249:
            self.cariler[a["cari"]]["adlandirildi"] = True
        self.cariler[a["cari"]]["isim"] = a["isim"]
        if "tckn" in a:
            self.cariler[a["cari"]]["tckn"] = a["tckn"]
        return "ok"

    def _s168_pay(self, aid, cari, fatura, tarih):
        """Bakım 20 (§31 Y20-1 … Y20-6) [KULLANICI S168 = B, S181 = B]: şüpheli kaydı açık caride faturaya bağlı tahsilat / evrakın şüpheliden düşebileceği tutar = faturanın
        kuyrukta şüpheli sayılan payı — adımın YAZILDIĞI anda (adım hariç) Pay(X) = X'in kuyruk kalanı − S130 görünen tutarı. None: kural bağlamaz (2.4.9 ve öncesi, bağsız, açık
        şüpheli yok ya da açık kayıtların HEPSİ adımdan sonra tarihli — Y16-2). SUS (adım `_s168_sus`'a, pay 0): görünüm tanımsız (SK-38 (a) — S137 / S138 / S156 = C), fatura kuyrukta
        düz kalem değil (SK-38 (b)), açık kayıtların bir kısmı adımdan sonra tarihli (SK-38 (c)). Mutantlar 313 (pay yok sayılır — bakım 19), 314 (tamamı düşer)."""
        self._m32x = None  # bakım 49 (§61 Y49-2): önceki adımın ölçüsü kalmasın
        if not self.k250 or not fatura or cari not in self.cariler or self.mut == 313:
            return None
        kalan = self.supheli_durum(cari)
        acik = [n for n, v in kalan.items() if v > 0]
        if not acik:
            return None
        sonra = [n for n in acik if self.supheliler[n]["tarih"] > tarih]
        if len(sonra) == len(acik):
            return None
        self._iz15[cari].add("s168")
        if sonra:
            self._s168_sus[aid] = (cari, "SK-38 (c)", "açık şüpheli kayıtlarından %s adımdan (%s) sonra tarihli — payın hangi kayda düşeceği karar metninde yok" % (",".join(sorted(sonra)), tarih))
            return 0
        if self.mut == 314:
            return sum(kalan[n] for n in acik)  # mutant 314: pay yok sayılır — faturaya bağlı adım bağsız gibi bütün açık şüpheliden düşer
        self._onbellek = {}
        g = self.s130(cari)
        t = self.tyk250(cari)
        self._onbellek = {}
        if g["iz"] != "alan" or g["gorunen"] is None:
            self._s168_sus[aid] = (cari, "SK-38 (a)", "adımın anında Şüpheli Alacak görünümü tanımsız (%s) — pay yok (S138 / S137 / S156 = C — BİLİNEN SINIR)" % (g["neden"] or g["iz"]))
            return 0
        x = t["kalemler"].get(fatura)
        if x is None or x.get("tur") != "n" or x.get("kart"):
            self._s168_sus[aid] = (cari, "SK-38 (b)", "fatura %s kuyrukta düz kalem değil (taksitli / karta alınmış / kapanmış) — pay tanımsız" % fatura)
            return 0
        kalan_, gorunen_ = t["kuyruk"].get(fatura, 0), g["gorunen"].get(fatura, t["kuyruk"].get(fatura, 0))
        # (kuyruk kalanı, görünen, faturanın tutarı, carinin BAŞKA normal borcu N = bakiye − açık şüpheli − faturanın normal kısmı) — bakım 21 mutantları 320 / 321 ve bakım 50 (§62 Y50-1)
        self._m32x = (kalan_, gorunen_, self.faturalar[fatura]["tutar"], self.bakiye(cari) - sum(kalan[n] for n in acik) - gorunen_)
        return max(0, kalan_ - gorunen_)

    def _k51_kilitli(self, fatura):
        """Bakım 51 (§63 Y51-1 / Y51-2) [KULLANICI S-255-33 = A]: ŞU ANDA yürürlükteki Dönem Kilidi faturayı kapsıyor mu — kilidin günü ≥ faturanın günü (tahsilatın günü ölçü değil).
        Mutantlar 522 (hiç bakılmaz), 525 (kilidin günü önemsiz), 526 (eşitlik sayılmaz)."""
        L = getattr(self, "kilit", "") or ""
        if not L or not fatura or fatura not in self.faturalar or self.mut == 522:
            return False
        ft = self.faturalar[fatura]["tarih"]
        return True if self.mut == 525 else (L > ft if self.mut == 526 else L >= ft)

    def _k51_sus(self):
        """Bakım 51 (§63 Y51-5): kilit konurken — kilitten ÖNCE yazılmış, faturanın açığını aşan bağlı tahsilat ve (carinin başka normal borcu var ya da tahsilattan sonra iki ayrı kilit günü
        kondu) → SUS; kilit kalkınca kalkar (kilitsiz hâlin sayıları). Mutant 529: susmaz."""
        self._k51_susan = {}
        L = getattr(self, "kilit", "") or ""
        if not L or not self.k250:
            return
        for tid, t in self.tahsilatlar.items():
            k_ = t.get("k51")
            if not k_ or k_["fazla"] <= 0:
                continue
            k_["gunler"].add(L)
            if k_["kilitli"] or not self._k51_kilitli(t["fatura"]) or self.mut == 529:
                continue
            N = self.bakiye(t["cari"]) - self._s155_acik(t["cari"])
            if k_["N"] > 0 or N > 0:
                self._k51_susan[tid] = (t["cari"], "Y51-5", "kilitten ÖNCE yazılmış, faturanın açığını aşan bağlı tahsilat; dönem sonradan kilitlendi (%s) ve carinin başka normal borcu var" % L)
            elif len(k_["gunler"]) > 1:
                self._k51_susan[tid] = (t["cari"], "Y51-5", "kilitten ÖNCE yazılmış, faturanın açığını aşan bağlı tahsilattan sonra iki ayrı kilit günü kondu (%s)" % ", ".join(sorted(k_["gunler"])))

    def _k51_duzenle(self, a, h):
        """Bakım 51 (§63 Y51-4) dil eki: `hareket_duzenle {hareket: <tahsilat>, tutar?, tarih?}` — YALNIZ kilitten önce yazılmış, kilidin kapsadığı faturaya bağlı, şüpheli kaydı açık carideki tahsilat.
        Aşan kısım (tutar − faturanın açığı, tahsilat hariç) büyürse RET; öbür değişiklikler alınır ve kayıt kilitten önce yazılmış sayılmayı sürdürür. Mutant 527: büyütme de alınır."""
        r = self._hareket_ref(h)
        if "k51" not in r and not getattr(self, "kilit", "") and not r.get("fatura") and not self.supheliler and not set(a) - {"id", "islem", "hareket", "tutar", "tarih", "aciklama"}:
            # bakım 56 (§68 Y56-8) dil eki: cariden alınmış bağsız tahsilat düzeltilir — baştan bu hâliyle yazılmış gibi
            T, yt = kurus(a["tutar"]) if "tutar" in a else r["tutar"], a.get("tarih", r["tarih"])
            if r.get("nakit", True):
                self.kasa += T - r["tutar"]
                self.kasa_hareket = [x for x in self.kasa_hareket if x[3] != a["hareket"]] + [(yt, T, 0, a["hareket"])]
            r["tutar"], r["tarih"] = T, yt
            return "ok"
        if "k51" not in r or r["k51"]["kilitli"] or not self._k51_kilitli(r["fatura"]) or set(a) - {"id", "islem", "hareket", "tutar", "tarih", "aciklama"}:
            if self.mut:
                return ("ret", "MUTANT", "mutantın sonucu: senaryo hatası durumu (bakım 51 — mutant çökmez, ret sayılır)")
            raise SystemExit("hareket_duzenle %s: tahsilat yalnız kilitten önce yazılmış, kilitli faturaya bağlıyken düzeltilir (§63 Y51-4 — senaryo hatası)" % a["id"])
        T, yt = kurus(a["tutar"]) if "tutar" in a else r["tutar"], a.get("tarih", r["tarih"])
        r["aktif"] = False
        pay = self._s168_pay(a["id"], r["cari"], r["fatura"], yt)
        r["aktif"] = True
        self._onbellek = {}
        kalan_ = self._m32x[0] if self._m32x else 0
        if max(0, T - kalan_) > max(0, r["tutar"] - kalan_) and self.mut != 527:
            return ("ret", "KULLANICI", "§63 Y51-4 S-255-33 = A: kilitten önce yazılmış bağlı tahsilatta faturanın açığını aşan kısım büyütülemez (%d → %d; açık %d) — ret, sayılar aynı" % (r["tutar"], T, kalan_))
        r["s168"] = 0 if pay is None else self._s25_dusen(pay, T, tahsil=True)
        r["k51"]["fazla"] = max(0, T - kalan_)
        if r.get("nakit", True):
            self.kasa += T - r["tutar"]
            self.kasa_hareket = [x for x in self.kasa_hareket if x[3] != a["hareket"]] + [(yt, T, 0, a["hareket"])]
        r["tutar"], r["tarih"] = T, yt
        return "ok"

    def _k50_sus(self, aid, cari, fatura, tarih, tutar):
        """Bakım 50 (§62 Y50-1 / Y50-2): faturanın açığını aşan bağlı TAHSİLATta girdinin SUS dediği alanlar (adım `_s168_sus`'a). Mutant 521: susmaz."""
        if not self._m32x or self.mut == 521:
            return
        kalan_, _g, ftutar, N = self._m32x
        fazla = tutar - kalan_
        if fazla <= 0:
            return
        if any(x["aktif"] and x["cari"] == cari and x["tur"] == "degersiz" and x["tarih"] > tarih for x in self.kapaticilar.values()):
            self._s168_sus[aid] = (cari, "S-255-32", "Değersiz Alacak'tan sonra girilip ondan önceki günün (%s) tarihini taşıyan, faturanın açığını aşan bağlı tahsilat — kullanıcıya soruluyor" % tarih)
        elif 0 < N < fazla and tutar <= ftutar and not self._k51_kilitli(fatura):  # bakım 51 (§63 Y51-1): kilitliyken Y50-2'nin SUS'u ve bu SUS KALKTI — S181 = B / S155 = A
            self._s168_sus[aid] = (cari, "Y50-1", "fazla (%d) carinin başka normal borcunu (%d) aşıyor, tutar faturanın tutarını aşmıyor — hangi kısmın önce düştüğü kararda yok" % (fazla, N))

    def _s25_dusen(self, pay168, tutar, tahsil=False, kilitli=False):
        """Bakım 21 (§32 Y21-5) [KULLANICI S25 = A (a) / (b)] — bakım 20'nin kuralı AYNEN: şüpheliden düşen = min(tutar, Pay); kalanı (faturanın açık kısmını aşan fazlası dahil) 120.
        Mutantlar 320 (fazla da şüpheliden), 321 (önce faturanın görünen / normal kısmı, kalanı şüpheliden)."""
        olcu_ = getattr(self, "_m32x", None)
        kalan_, gorunen_, ftutar_, N_ = olcu_ or (0, 0, 0, 0)
        if tahsil and olcu_ and (self.mut == 515 or (self.mut not in (321, 509) and tutar <= ftutar_ and N_ <= 0 and not kilitli)):
            # bakım 51 (§63 Y51-1) [KULLANICI S-255-33 = A]: kayıt yazılırken Dönem Kilidi faturayı kapsıyorsa (`kilitli`) bu kol KAPALI — fazla 120'ye, yetmezse S155 = A reddeder
            # bakım 49 (§61 Y49-2) [KULLANICI 1.2 A, S-255-7 = A] + bakım 50 (§62 Y50-1) [KULLANICI S-255-31 = A — S-255-19 / S-255-29 GERİ ALINDI]: faturanın açığını aşan kısım YALNIZ tutar
            # faturanın TUTARINI aşmıyorsa (iadeyle küçülmüş açık) ve carinin başka normal borcu yoksa şüpheliden düşer. Öbür hâllerde S181 = B: fazla 120'ye; 120 yetmezse S155 = A reddeder.
            # Çek / senet AYNEN (S25 (b)). Mutantlar: 509 aşan kısım hiçbir zaman şüpheliden düşmez; 515 her zaman düşer (bakım 49).
            return min(tutar, pay168 + max(0, tutar - kalan_))
        if self.mut == 320:
            return min(tutar, pay168 + max(0, tutar - kalan_))
        if self.mut == 321:
            return min(pay168, max(0, tutar - gorunen_))
        return min(pay168, tutar)

    def tahsilat(self, a):
        f = a.get("fatura")
        # bakım 35 (§47 Y35-10 (a)) dil eki `yol: "pos"`: POS ile tahsilat — Kasa'ya girmez (havale gibi). Mutant 429: POS Kasa'ya girer.
        nakit = a.get("yol", "nakit") not in (("havale",) if self.mut == 429 else ("havale", "pos"))
        pay168 = self._s168_pay(a["id"], a["cari"], f, a.get("tarih", self.bugun))
        if pay168 is not None:
            self._k50_sus(a["id"], a["cari"], f, a.get("tarih", self.bugun), kurus(a["tutar"]))
            if self.mut == 524 and self._m32x and self._k51_kilitli(f) and kurus(a["tutar"]) > self._m32x[0]:
                return ("ret", "MUTANT", "mutant 524")
        self.tahsilatlar[a["id"]] = {"cari": a["cari"], "tutar": kurus(a["tutar"]), "tarih": a.get("tarih", self.bugun),
                                     "seq": self.yeni_seq(), "fatura": f, "kart": None, "aktif": True, "nakit": nakit, "yol": a.get("yol", "nakit")}
        if pay168 is not None and not (self.mut == 325 and not nakit):
            # bakım 20 (§31 Y20-2): şüpheliden düşen kısım (bakım 21: S25 (a) / (b) — aynı); bakım 21b (§33 Y21b-5) S25 (c): yolundan bağımsız (nakit / havale) — mutant 325: havale düşmez
            kilitli_ = self._k51_kilitli(f)
            self.tahsilatlar[a["id"]]["s168"] = self._s25_dusen(pay168, kurus(a["tutar"]), tahsil=True, kilitli=kilitli_)
            if self._m32x:
                # bakım 51 (§63 Y51-3): kayıt "yazıldığında kilit yürürlükte miydi" bilgisini TAŞIR (sonradan konan kilit, silip geri yükleme, düzeltme değiştirmez)
                self.tahsilatlar[a["id"]]["k51"] = {"kilitli": kilitli_, "fazla": max(0, kurus(a["tutar"]) - self._m32x[0]), "N": self._m32x[3], "gunler": set()}
        # /3: hareket kaydı (silme / geri yükleme; K6.1 tahsilat Vade alanı taşımaz — gönderilirse kaydedilmez)
        self.hareketler[a["id"]] = {"cari": a["cari"], "tur": "tahsilat", "ref": self.tahsilatlar[a["id"]], "aktif": True,
                                    "gonderilen": bool(a.get("vade") or a.get("beklenen"))}
        if not nakit:
            self.mizanBilinir = False  # havalenin karşı hesabı (banka alt hesabı) bu kâhinde yok
            return "ok"
        self.kasa += kurus(a["tutar"])
        self.kasa_hareket.append((a.get("tarih", self.bugun), kurus(a["tutar"]), 0, a["id"]))
        return "ok"

    def kasa_cikis(self, a):
        """/2 B4: carisiz elle Kasa çıkışı (Kasa gideri). [YAYGIN TDHP; defter kâhini ile aynı] B 770 / A 100."""
        x = kurus(a["tutar"])
        self.kasa -= x
        if self.mut != 22:
            self.kasa_hareket.append((a.get("tarih", self.bugun), 0, x, None))
        self.kasa_gider = getattr(self, "kasa_gider", 0) + x
        return "ok"

    def borc(self, a, tur="borc"):
        """Elle Borç (kind debt) / /3 elle Alacak (kind credit) — K6.1 Vade Tarihi (`vade`) ve Beklenen Ödeme Tarihi (`beklenen`), isteğe bağlı."""
        t = a.get("tarih", self.bugun)
        if self.v3:
            alan = self.vade_hatasi(t, [(a.get("vade"), "dueDate"), (a.get("beklenen"), "expectedDate")])
            if alan:
                return self._ret_400(a, alan)
        if tur == "borc":
            self.borclar[a["cari"]] += kurus(a["tutar"])
        self.hareketler[a["id"]] = {"cari": a["cari"], "tur": tur, "yon": tur, "tutar": kurus(a["tutar"]), "tarih": t, "seq": self.yeni_seq(),
                                    "vade": a.get("vade") or "", "beklenen": a.get("beklenen") or "", "aktif": True}
        self.mizanBilinir = False  # elle borç dekontunun karşı hesabı planda yok
        return "ok"

    def alacak(self, a):
        return self.borc(a, tur="alacak")

    def odeme(self, a):
        """/3: cariye ödeme (kind out, nakit) — borç tarafında bağlı (fatura) ya da bağsız (S1). Bakım 35 (§47 Y35-1 … Y35-3): `gider: true` (+ `giderTuru`) Gider Ödemesi."""
        x = kurus(a["tutar"])
        t = a.get("tarih", self.bugun)
        gk = None
        if a.get("gider"):
            r_ = self._gider_denetle(a, a["cari"], t, a.get("fatura"), a.get("giderTuru"))
            if r_ is not None:
                return r_
            A_ = self._gider_acik(a["cari"], t, x, a["id"], a["id"])
            gk = max(0, x - A_)
        self.odemeler[a["id"]] = {"cari": a["cari"], "tutar": x, "tarih": t, "seq": self.yeni_seq(), "fatura": a.get("fatura"), "aktif": True}
        self.hareketler[a["id"]] = {"cari": a["cari"], "tur": "odeme", "ref": self.odemeler[a["id"]], "aktif": True, "gonderilen": bool(a.get("vade") or a.get("beklenen"))}
        if gk is not None:
            self._gider_kur(self.odemeler[a["id"]], x, gk, a.get("giderTuru"))
            self._gider_sira68(a["cari"], a["id"])
            # bakım 49 (§61 Y49-6) [girdi 1.5 (2)]: şüpheliye alınmış pay "açık borç" sayılmaz — A yalnız ödenecek kalemler; §47 Y35-9 (c)'nin işaretli ödeme SUS'u kalktı
        self.kasa -= x
        self.kasa_hareket.append((t, 0, x, a["id"]))
        self.mizanBilinir = False  # ödemenin TDHP karşılığı (B 320 / A 100) bu kâhinde denetlenmez
        return "ok"

    # ───────────────────────── bakım 35 (§47 Y35-1 … Y35-9): Gider Ödemesi ("Karşılığını da Yaz") — YAPIM AŞAMASI (programda bugün yok)
    GIDER_TURLERI = ("Kira", "Elektrik Su ve Doğalgaz", "İnternet ve Telefon", "Kırtasiye ve Ofis Malzemesi", "Yakıt ve Ulaşım", "Bakım ve Onarım",
                     "Danışmanlık Muhasebe ve Hukuk", "Yemek ve İkram", "Sigorta", "Yazılım ve Abonelik", "Temizlik ve Güvenlik", "Maaş ve Personel",
                     "Reklam ve Pazarlama", "Nakliye ve Kargo", "Diğer Giderler")

    def _ret_neden(self, a, kod, metin):
        self.d("adim:%s:neden" % a["id"], kod, "KULLANICI", metin)
        return ("ret", "KULLANICI", metin)

    def _gider_denetle(self, a, cari, t, fatura, tur):
        """§47 Y35-1 RET'leri (hiçbir satır yazılmaz): Müşteri → G9; faturaya / iadeye bağlı → G9; listede olmayan Gider Türü → S-PG-1; tarih ≤ güncel kilit → G11. Mutantlar 430 / 431 / 432 / 433."""
        if self.cariler[cari].get("tur", "musteri") not in ("tedarikci", "diger") and self.mut != 430:
            return self._ret_neden(a, "G9", "§47 Y35-1 G9: Gider Ödemesi işareti yalnız Tedarikçi / Diğer türlü caride — Müşteri'de ret")
        if fatura and self.mut != 431:
            return self._ret_neden(a, "G9", "§47 Y35-1 G9: faturaya / iadeye bağlı ödemede Gider Ödemesi işareti yok — ret")
        if tur is not None and tur not in self.GIDER_TURLERI and self.mut != 432:
            return self._ret_neden(a, "S-PG-1", "§47 Y35-1 S-PG-1 = A: Gider Türü listede yok (%s) — ret" % tur)
        L = getattr(self, "kilit", "") or ""
        if L and t <= L and self.mut != 433:
            return self._ret_neden(a, "G11", "§47 Y35-1 G11: kilitli döneme (%s ≤ %s) Gider Ödemesi yazılmaz — ret" % (t, L))
        return None

    def _alinan_para(self, ad):
        """Bakım 52 (§64): satır cariden alınmış para mı (tahsilat, alınan çek / senet; bağının fazlası dahil)."""
        ad = ad.split(":", 1)[1] if ad.startswith("bagfazla:") else ad
        return ad in self.tahsilatlar or ad.startswith("evrak:")

    def _gider_yer(self, cari, hn, P, t, seq, gun_sonu):
        """Bakım 52 (§64 Y52-1 … Y52-4) [KULLANICI S-255-37 = A + S-PG-3 = A]: ödeme (P, brüt) işaretli hâliyle carinin sırasına konur — gun_sonu: yalnız t gününe kadarki kayıtlarla (baştan işaretleme);
        değilse bugünkü kayıtlarla (sonradan işaretleme). Dönüş {acik: açık borçlara giden, once: t gününde / önce alınmış paraya giden, sonra: sonra alınmış paraya giden, bos: hiçbir şeyi kapatmayan} ya da
        None (kalan okumalar ayrışıyor). Durum değişmez (kayıtlar kopyayla süzülür, geri konur)."""
        # bakım 53 (§65 Y53-1 … Y53-3): ödeme kendi gününde yalnız AÇIK kalemleri kapatır (kapanmış çifti yeniden açmaz), sonra alınmış parayı. Fatura iadeli cari de iki yönlü tek kuyrukla ölçülür
        # (iade borcu = satışın o iadeyle kapanan açık kısmından artan); öbür yalın olmayan caride alacaklı bakiyeden (_gider_bakiyeden)
        import copy
        sakla = {k_: getattr(self, k_) for k_ in ("faturalar", "hareketler", "odemeler", "tahsilatlar", "evraklar", "kapaticilar", "kartlar", "_onbellek")}
        izler = {k_: copy.deepcopy(getattr(self, k_)) for k_ in ("_iz15", "_iz", "_artik")}
        try:
            if gun_sonu:
                self._gider_kes(cari, t)
            self.odemeler = {n_: r_ for n_, r_ in self.odemeler.items() if n_ != hn}
            odemesiz = dict(self.odemeler)
            self.odemeler[hn] = {"cari": cari, "tutar": P, "tarih": t, "seq": seq, "fatura": None, "aktif": True, "gider": True, "olcu": "gun" if gun_sonu else "bugun"}
            self._onbellek = {}
            pay = []
            iadeler = self._gider_iadeli(cari)
            if iadeler is not None:
                self._onbellek = {}
                self._y53_s95yok = self.mut == 538
                temel = self._net_satirlar(cari)
                for ad, f in iadeler.items():
                    temel.append(dict(ad="iade:" + ad, yon="A", sinif="d", d=f["tarih"], v=f["tarih"], s=(f["seq"], 0), kalan=f["tutar"] - f.get("geri", 0), ilk=f["asil"]))
                for r in temel:
                    if r["sinif"] == "o" and (self.odemeler.get(r["ad"]) or {}).get("fatura") in iadeler:
                        r["ilk"] = "iade:" + self.odemeler[r["ad"]]["fatura"]
                okumalar = [(x, False) for x in self._okumalar5(temel)]
                if getattr(self, "kilit", ""):
                    okumalar.append((okumalar[0][0], True))  # §25 Y14-13 S134 = C (BİLİNEN SINIR): cariden gelen paranın kilitli günlerdeki netleşmeyi geri alması gideri değiştiriyorsa susulur
                for (bicim, oku, d3), s134b in okumalar:
                    rows, defter = [dict(r) for r in temel], []
                    self._s134b = s134b
                    if bicim == "K1":  # mutant 245: K1 defter tutmaz — görünümden
                        rows = self._k1_5(rows, oku, d3)
                    else:
                        self._k2_5(rows, oku, d3, defter=defter)
                    i = next(n_ for n_, r in enumerate(rows) if r["ad"] == hn)
                    y = {"once": 0, "sonra": 0, "bos": rows[i]["kalan"]}
                    for a_, b_, x, *_ in defter:
                        if i in (a_, b_):
                            o = rows[b_ if a_ == i else a_]
                            if self._alinan_para(o["ad"]):
                                y["once" if o["d"] <= t else "sonra"] += x
                            elif self.mut == 539 and o["d"] > t:
                                y["bos"] += x
                    if self.mut == 536:
                        fazla = sum(r.get("ilkpay", 0) for r in rows if r["ad"].startswith("iade:"))  # mutant: satışın tahsil edilmemiş kısmını kapatan iade de borç
                        for ne in ("bos", "once"):
                            x = min(y[ne], fazla)
                            y[ne] -= x
                            fazla -= x
                    pay.append(y)
            else:
                y = self._gider_bakiyeden(cari, hn, P, t, gun_sonu, odemesiz)
                if y is None:
                    return None
                pay.append(y)
        finally:
            self._y53_s95yok = self._s134b = False
            for k_, v_ in list(sakla.items()) + list(izler.items()):
                setattr(self, k_, v_)
        # kalan okumalar (SK-17) ödemenin gider olan kısmını (boşta kalan + önce alınmış para) değiştiriyorsa ayrışır; ikisinin kendi aralarındaki bölünmesi gideri değiştirmez
        if any((y["bos"] + y["once"], y["sonra"]) != (pay[0]["bos"] + pay[0]["once"], pay[0]["sonra"]) for y in pay[1:]):
            return None
        return dict(pay[0], acik=P - sum(pay[0].values()))

    def _iki_isaretli68(self, on):
        """§68 Y56-31: aynı carinin birden çok işaretli ödemesi varken KS53-1'in ikinci okuması geçerlidir (alınan parayı sonraki borçtan da SONRA kapatır) — S-258-136'nın verilen sayıları (mal iki
        ödemenin arasında: 20.000 + 20.000) yalnız bu okumayla çıkar. Tek işaretli ödemede KS53-1 sürer."""
        c = (self.odemeler.get(on) or {}).get("cari")
        return self.mut != 564 and sum(1 for o in self.odemeler.values() if o["cari"] == c and o.get("gider")) > 1

    def _gider_sira68(self, cari, hn, ekleme=True):
        """§68 Y56-29 [KULLANICI S-258-35 = A, S-258-136 = A, S-258-139 = A]: ödemenin (`hn`) kutusu konunca / kaldırılınca ya da geriye tarihli işaretli ödeme eklenince, aynı carinin daha yeni (gün →
        yazım sırası) işaretli ödemelerinin gideri de sırayla, her biri kendi yazıldığı biçimde (baştan: gününün sonuyla; sonradan: bugünkü kayıtlarla) yeniden ölçülür. `hn` silinince yalnız onun
        değiştirdiği ödemeler yeniden ölçülür. Kilitli gün, "Karşılığını Yaz" ödemesi ve iadeli cari dışarıda. Mutant 564: yalnız kendi ödemesi (önceki kural)."""
        L = getattr(self, "kilit", "") or ""
        if (not self.k250 or self.mut == 564 or any(x["aktif"] and x["cari"] == cari and x["tur"] in ("stok_iade", "alis_iade") for x in self.kapaticilar.values())
                or any(f["cari"] == cari and f["tur"] == "iade" and f["durum"] == "kesildi" for f in self.faturalar.values())):
            return
        o0 = self.odemeler[hn]
        yeni = sorted((n for n, o in self.odemeler.items() if n != hn and o["cari"] == cari and o.get("gider") and not o.get("silindi") and not o.get("ky68") and not (L and o["tarih"] <= L)
                       and (o["tarih"], o["seq"]) > (o0["tarih"], o0["seq"]) and (ekleme or hn in o.get("kaynak68", ()))), key=lambda n: (self.odemeler[n]["tarih"], self.odemeler[n]["seq"]))
        for i, n in enumerate(yeni):
            o = self.odemeler[n]
            tum = self.odemeler
            self.odemeler = {k_: v for k_, v in tum.items() if k_ not in yeni[i + 1:]}
            self._onbellek = {}
            try:
                y = self._gider_yer(cari, n, o["brut"], o["tarih"], o["seq"] if o.get("sonra68") else 10 ** 12, not o.get("sonra68"))
            finally:
                self.odemeler = tum
                self._onbellek = {}
            if y is None:
                self.sus_dkm.append((n, cari, "Y56-29", "daha yeni işaretli ödemenin (%s) gideri okumaya bağlı — kâhinin sınırı (§68)" % n))
                continue
            K = y["bos"] + y["once"]
            if K != o["gk"]:
                o.setdefault("kaynak68", set()).add(hn)
                self._gider_kur(o, o["brut"], K, o.get("giderTuru"))

    def _gider_kes(self, cari, t):
        """§64 / §65: carinin kayıtları t gününün sonuna kesilir (çağıran geri koyar)."""
        for k_ in ("faturalar", "hareketler", "odemeler", "tahsilatlar", "evraklar", "kapaticilar", "kartlar"):
            setattr(self, k_, {n_: r_ for n_, r_ in getattr(self, k_).items() if r_["cari"] != cari or not r_.get("tarih") or r_["tarih"] <= t})

    def _gider_iadeli(self, cari):
        """§65 Y53-2: cari iki yönlü tek kuyrukla ölçülebiliyorsa etkin fatura iadeleri {ad: iade} (yalın caride boş sözlük); değilse None. Taksitli satışın iadesi, kart, şüpheli, evrak dışı durumlar None."""
        iadeler = {ad: f for ad, f in self.faturalar.items() if f["cari"] == cari and f["durum"] == "kesildi" and f["tur"] == "iade"}
        if any((self.faturalar.get(f["asil"]) or {}).get("taksitli") or (self.faturalar.get(f["asil"]) or {}).get("tur") != "satis" for f in iadeler.values()):
            return None
        tum = self.faturalar
        self.faturalar = {ad: f for ad, f in tum.items() if ad not in iadeler}
        self._onbellek = {}
        try:
            uygun, neden = self._net_uygun(cari)
        finally:
            self.faturalar = tum
            self._onbellek = {}
        return iadeler if uygun or neden == "iade geri ödemesi etkileşimi (KS8)" else None

    def _gider_bakiyeden(self, cari, hn, P, t, gun_sonu, odemesiz):
        """§65 Y53-1'in denetimi, iki yönlü kuyruğun kurulmadığı caride (taksit kartı, şüpheli …) ölçünün kendisi: açık borç = o günkü alacaklı bakiye − açık alınan para. Sonradan işaretlemede ödemeden
        SONRA cariyi alacaklandıran kayıt varsa bugünkü kuyruk yalnız ölçüyle aynı sonucu verdiği yerde kullanılır; yoksa None (SUS — kâhinin sınırı)."""
        self.kuyruk(cari)
        self.kuyruk_borc(cari)
        eski = {"once": 0, "sonra": 0, "bos": sum(x for _d, x, _h, ad in self._onbellek[("b250", cari)] if ad == hn)}
        for j, x in (self._onbellek.get(("s266kap", cari)) or {}).get(hn, {}).items():
            eski["once" if self._s266_gun(j) <= t else "sonra"] += x
        sonraki = any(r_["cari"] == cari and (r_.get("tarih") or "") > t and r_.get("tur") not in ("satis", "borc", "odeme", "stok_satis", "alis_iade")
                      for k_ in ("faturalar", "hareketler", "tahsilatlar", "evraklar", "kapaticilar") for r_ in getattr(self, k_).values())
        self.odemeler = odemesiz
        self._gider_kes(cari, t)
        self._onbellek = {}
        # §61 Y49-6 AYNEN: Şüpheli Alacaklar'a alınmış pay açık kalem değildir, ödenecekleri kapatmaz
        supheli = sum(self.supheli_kalan(n_) for n_, sp in self.supheliler.items() if sp["cari"] == cari and sp["tarih"] <= t)
        alacakli = max(0, supheli - self.bakiye(cari))
        kk = self.tyk250(cari).get("kaynak_kalan") or {}
        para = sum(x for j, x in kk.items() if self._s266_para(j) and x > 0) if alacakli else 0
        if self._onbellek.get(("s266", cari)):
            para -= sum(x for v in (self._onbellek.get(("s266kap", cari)) or {}).values() for x in v.values())
        elif para and any(o["aktif"] and o["cari"] == cari for o in odemesiz.values()):
            return None  # alınan paranın ne kadarının geri verildiği bu kuyrukta izlenmiyor
        para = max(0, min(alacakli, para))
        acik = min(P, alacakli - para)
        once = min(P - acik, para)
        if gun_sonu or not sonraki:
            return {"once": once, "sonra": 0, "bos": P - acik - once}
        return eski if P - sum(eski.values()) == acik else None

    def _gider_acik(self, cari, t, P, hn, adim):
        """Bakım 52 (§64 Y52-2 / Y52-3 / Y52-6): A = bu ödeme, gününün SONUNDA (yalnız o güne kadarki kayıtlarla) sıraya işaretli konsaydı açık borçlardan (alış, Alacak Yaz, alacaklı Açılış, iade borcu)
        kapatacağı tutar; alınan paraya giden kısım A değildir. Bakım 53 (§65 Y53-1): kapanmış çift yeniden açılmaz (_gider_yer). §47 Y35-2'nin "borç tarafının tek başına toplamı" ölçüsünün YERİNE. Mutant 531: eski ölçü; 534: alınan para açık borç sayılır."""
        if not self.k250 or self.mut in (426, 531):
            return self._gider_tek_taraf(cari, t)
        y = self._gider_yer(cari, hn, P, t, 10 ** 12, True)
        if y is None:
            self.sus_dkm.append((adim, cari, "Y52-2", "işaretli ödemenin (%s) açık borca giden kısmı okumaya bağlı (SK-17) — kâhinin sınırı (§64)" % t))
            return self._gider_tek_taraf(cari, t)
        return y["acik"] + (y["once"] if self.mut == 534 else 0)

    def _gider_mi(self, on):
        """Bakım 52 (§64): kuyruk kaynağı işaretli ödeme mi (mutant 530: sıra ayrılmaz)."""
        return bool((self.odemeler.get(on) or {}).get("gider")) and self.mut != 530

    def _gider_tek_taraf(self, cari, t):
        """§47 Y35-2 (bakım 52'den ÖNCEKİ ölçü; artık yalnız eski kurallarda ve mutant 426 / 428 / 531'de): A = adımın ANINDA borç tarafı kuyruğunun ödeme günü (t) sonundaki açık ödenecekleri (bu ödeme hariç — henüz yazılmadı). Eski kurallarda A = 0 (Y35-15).
        Mutant 426 (S-PG-3 B'nin kâhin karşılığı): A = 0 (açık borç kapanmaz, hepsi karşılık)."""
        if not self.k250 or self.mut == 426:
            return 0
        self._onbellek = {}
        self.kuyruk_borc(cari)
        _, Gp, nA, _, _, _ = self._geri_odemeler(cari)
        kesim = self._borc_tarafi_250(cari, Gp, nA, m28={"haric": frozenset(), "Z": [], "kesim": t})
        self._onbellek = {}
        return sum(max(0, v) for v in kesim.values())

    def _gider_kur(self, o, P, K, tur):
        """§47 Y35-3: ödeme kuyruğa ve bakiyeye NET (P − K) girer; karşılık girmez; Kasa brüt P (kayıtta `brut`). Net 0 ise ödeme cariye hiç girmez (G4 — kalem yok). Mutant 427: ödeme brüt girer
        (karşılık yok sayılır — G3'ün tersi)."""
        o.update(gider=True, giderTuru=tur, brut=P, gk=K, acik=P - K)
        if self.mut == 427:
            o["tutar"] = P
            return
        o["tutar"] = P - K
        o["aktif"] = o["tutar"] > 0

    def _gider_kaldir(self, o):
        """§47 Y35-5 `gider: false`: karşılık silinir, ödeme bağsız ödeme olur (tutar P aynen)."""
        o["tutar"] = o["brut"]
        for k_ in ("gider", "giderTuru", "brut", "gk", "acik"):
            o.pop(k_, None)
        o["aktif"] = not o.get("silindi")

    def odeme_duzenle(self, a):
        """§47 Y35-5 dil eki `odeme_duzenle {odeme, tutar?, tarih?, cari?, gider?}` — YALNIZ işaretli ödemede. Tarih ve cari çifte taşınır; tutar değişince A SABİT, K' = max(0, P' − A); `gider: false` karşılığı
        siler. Eski ya da yeni tarih ≤ kilit → G11; yeni cari Müşteri → G9; cari değişirken A > 0 → SUS (Y35-9 (b)). Kasa: tutar farkı kadar. Mutantlar 428 (A yeniden ölçülür — S-PG-8 B), 434 (G11 yok)."""
        hn = a["odeme"]
        h = self.hareketler.get(hn)
        o = self.odemeler.get(hn)
        if h is not None and o is not None and h["aktif"] and not o.get("gider") and a.get("gider") is True and not (set(a) & {"tutar", "tarih", "cari"}):
            # bakım 49 (§61 Y49-7 (3 a)): işaretsiz ödemede kutuyu sonradan işaretlemek = o ödemenin KALANI kadar Karşılığını Yaz; bakım 52 (§64 Y52-4): + ödeme gününe kadar alınmış parayı kapatan kısım
            self.karsiligini_yaz(dict(a, odemeler=[hn]), kutu=True)
            if o.get("gider"):
                o["sonra68"] = True
                self._gider_sira68(o["cari"], hn)
            return "ok"
        if h is None or o is None or not h["aktif"] or not o.get("gider"):
            if self.mut:
                return ("ret", "MUTANT", "mutantın sonucu: senaryo hatası durumu (bakım 35 — mutant çökmez, ret sayılır)")
            raise SystemExit("odeme_duzenle %s: yalnız etkin, işaretli (Gider Ödemesi) ödemede (§47 Y35-5 — senaryo hatası)" % a["id"])
        L = getattr(self, "kilit", "") or ""
        yt = a.get("tarih", o["tarih"])
        if L and (o["tarih"] <= L or yt <= L) and self.mut != 434:
            return self._ret_neden(a, "G11", "§47 Y35-5 G11: kilitli dönemdeki (ya da kilitli döneme taşınan) Gider Ödemesi düzeltilemez — ret")
        yc = a.get("cari", o["cari"])
        if yc != o["cari"] and self.cariler[yc].get("tur", "musteri") not in ("tedarikci", "diger"):
            return self._ret_neden(a, "G9", "§47 Y35-5 / G9: Gider Ödemesi Müşteri türlü cariye taşınamaz — ret")
        # bakım 49 (§61 Y49-5) [girdi 1.5 (1)]: cari değişince açık borca giden kısım yeni caride, ödeme gününün sonundaki görüntüyle yeniden ölçülür (§47 Y35-9 (b) SUS'u kalktı). Mutant 512: taşınır.
        yeniden_ = yc != o["cari"] and self.mut != 512
        P = o["brut"]
        P2 = kurus(a["tutar"]) if "tutar" in a else P
        if a.get("gider") is False:
            self._gider_kaldir(o)
            o["tutar"] = P2
            self._gider_sira68(o["cari"], hn)
        else:
            # bakım 52 (§64 Y52-6): cari değişince A yeni caride Y52-2'nin ölçüsüyle
            A_ = o["acik"] if (self.mut != 428 and not yeniden_) else (self._gider_acik(yc, yt, P2, hn, a["id"]) if yeniden_ else self._gider_tek_taraf(yc, yt))
            K2 = max(0, P2 - A_)
            o.update(acik=A_)
            self._gider_kur(o, P2, K2, o.get("giderTuru"))
            o["acik"] = A_ if self.mut != 428 else P2 - K2
        o["tarih"], o["cari"], h["cari"] = yt, yc, yc
        self.kasa -= P2 - P
        self.kasa_hareket = [x for x in self.kasa_hareket if x[3] != hn] + [(yt, 0, P2, hn)]
        self.mizanBilinir = False
        return "ok"

    def karsiligini_yaz(self, a, kutu=False):
        """§47 Y35-6 dil eki `karsiligini_yaz {odemeler: [...], giderTuru?}` (tek / toplu). Her ödeme: tarihi ≤ güncel kilit → YAZILAMAYAN "kilit"; değilse K = ödemenin Verilen Avans kaleminin KALANI
        (adımın anında; hepsi adımdan ÖNCEKİ durumdan), kayıt işaretli ödeme olur (A = P − K). Çıktı `adim:<id>:yazilan` (sıralı liste), `adim:<id>:yazilamayan:<ödeme>`. Müşteri caride / şüpheli caride /
        avansı tanımsız ya da 0 → SUS (Y35-9 (a) / (c); kâhinin sınırı). Mutantlar 435 (kilit denetimi yok), 436 (K = ödemenin tutarı — kısmen kapanmış avans kalanı değil)."""
        L = getattr(self, "kilit", "") or ""
        yazilan, yazilamayan, plan = [], {}, []
        for hn in a["odemeler"]:
            h, o = self.hareketler.get(hn), self.odemeler.get(hn)
            if h is None or o is None or not h["aktif"] or o.get("fatura"):
                if self.mut:
                    return ("ret", "MUTANT", "mutantın sonucu: senaryo hatası durumu (bakım 35 — mutant çökmez, ret sayılır)")
                raise SystemExit("karsiligini_yaz %s: %s etkin, işaretsiz, bağsız Ödeme değil (§47 Y35-6 — senaryo hatası)" % (a["id"], hn))
            cari = o["cari"]
            if self.cariler[cari].get("tur", "musteri") not in ("tedarikci", "diger"):
                # bakım 49 (§61 Y49-6) [girdi 1.5 (2)]: Müşteri türündeki caride karşılık yazılamaz — hiçbir sayı değişmez; adımın durumu / neden kodu girdide yok → o iki anahtar yazılmaz
                if self.k250:
                    self._durumsuz.append((a["id"], cari, hn))
                    continue
                self.sus_dkm.append((a["id"], cari, "Y35-9 (a)", "Müşteri türlü caride Karşılığını Yaz (%s) — kararda yok — KULLANICIYA SORULMALI (§47 Y35-9 (a))" % hn))
            elif any(sp["cari"] == cari for sp in self.supheliler.values()):
                self.sus_dkm.append((a["id"], cari, "Y35-9 (c)", "şüpheli kayıtlı caride Karşılığını Yaz (%s) — kâhinin sınırı (§47 Y35-9 (c))" % hn))
            if L and o["tarih"] <= L and self.mut != 435:
                yazilamayan[hn] = "kilit"
                continue
            self._onbellek = {}
            K = o["tutar"] if (self.mut == 436 or not self.k250) else self.avans_kalemi(hn)
            self._onbellek = {}
            # bakım 53 (§65 Y53-3 / Y53-6): işaretsiz ödemenin GÖRÜNÜMÜ tanımsız olsa da (S134 — kilitli yılın netleşmesini açması) işaretli hâlinin ölçüsü tanımlıdır; ölçü okumaya bağlıysa _gider_yer None verir
            if kutu and self.k250 and self.mut not in (436, 532):
                # bakım 52 (§64 Y52-4) [KULLANICI S-255-37 = A]: ödeme bugünkü kayıtlarla işaretli hâliyle sıraya konur; K = boşta kalan + ödeme gününde / önce alınmış parayı kapatan kısım. Tanımsız avans SUS
                # AYNEN. Mutantlar 532 (yalnız avans kalanı), 533 (sonra alınmış para da gider)
                y = self._gider_yer(cari, hn, o["tutar"], o["tarih"], o["seq"], False)
                K = None if y is None else y["bos"] + y["once"] + (y["sonra"] if self.mut == 533 else 0)
                if K == 0:
                    plan.append((hn, o, 0))  # ödemenin tamamı açık borca / sonra alınmış paraya gitti: gider 0, işaret kalır (baştan işaretlenende de böyle)
                    continue
            if not K:
                self.sus_dkm.append((a["id"], cari, "Y35-6", "Karşılığını Yaz'da ödemenin (%s) Verilen Avans kalemi %s — kararda yok — kâhinin sınırı (§47 Y35-6)"
                                     % (hn, "tanımsız" if K is None else "yok (0)")))
                continue
            plan.append((hn, o, K))
        for hn, o, K in plan:
            # bakım 49 (§61 Y49-7 (3 b)): işaretli ödemede yeniden doğan avans var olan karşılığı büyütür (P brüt aynı, K = eski K + kalan). Mutant 513: büyümez.
            P = o.get("brut", o["tutar"])
            K = min(P, K + o.get("gk", 0)) if self.mut != 513 or not o.get("gider") else o["gk"]
            self._gider_kur(o, P, K, a.get("giderTuru") or o.get("giderTuru"))
            if not kutu:
                o["ky68"] = True  # bakım 56 (§68 Y56-29): "Karşılığını Yaz" ile yazılan gider sonradan yeniden ölçülmez
            yazilan.append(hn)
        self.d("adim:%s:yazilan" % a["id"], sorted(yazilan), "KULLANICI", "§47 Y35-6 S-PG-5 / S-PG-6 = A: Karşılığını Yaz — yazılabilenler tek adımda (ödemenin tarihiyle, Verilen Avans kaleminin kalanı)")
        for hn, ne in sorted(yazilamayan.items()):
            self.d("adim:%s:yazilamayan:%s" % (a["id"], hn), ne, "KULLANICI", "§47 Y35-6 (a) S-PG-5 = A: kilitli dönemdeki ödeme — yazılamayanlar listesinde")
        return "ok"

    def tahsilat_iade(self, a):
        """§47 Y35-10 dil eki `tahsilat_iade {id, tahsilat, tutar, tarih}` — POS tahsilatının (kısmi) iadesi: tahsilatın tutarı iade kadar azalır (bağı aynen); kapattığı kalem o kadar KENDİ vadesiyle yeniden
        açılır; bakiye iade kadar artar; Kasa değişmez. RET: iade toplamı tahsilatın tutarını aşarsa → "S-SUR-1". SUS (Y35-10 (c)): tahsilat ≤ güncel kilit < iade; bağsız tahsilattan sonra iadeye kadar
        başka bağsız tahsilat; şüpheliden düşmüş tahsilat. Mutantlar 437 (aşan iade kabul), 438 (iade ayrı borç kalemi — tahsilat azalmaz, iade tarihinde elle borç)."""
        t_ = self.tahsilatlar.get(a["tahsilat"])
        if t_ is None or not t_["aktif"] or t_.get("yol") != "pos":
            if self.mut:
                return ("ret", "MUTANT", "mutantın sonucu: senaryo hatası durumu (bakım 35 — mutant çökmez, ret sayılır)")
            raise SystemExit("tahsilat_iade %s: tahsilat %s etkin bir POS tahsilatı değil (§47 Y35-10 (b) — senaryo hatası)" % (a["id"], a["tahsilat"]))
        x = kurus(a["tutar"])
        t = a.get("tarih", self.bugun)
        ilk = t_.get("posIlk", t_["tutar"])
        if t_.get("posIade", 0) + x > ilk and self.mut != 437:
            return self._ret_neden(a, "S-SUR-1", "§47 Y35-10 (b) S-SUR-1 = B: POS iadelerinin toplamı (%d) tahsilatın tutarını (%d) aşıyor — ret" % (t_.get("posIade", 0) + x, ilk))
        cari = t_["cari"]
        L = getattr(self, "kilit", "") or ""
        bagli = bool(t_["fatura"]) and not t_.get("kart") and not t_.get("s168")
        # bakım 39 (§51 Y39-1) [KULLANICI KS38-1 = A]: ayrı borç kalemi BAĞSIZ ve taksit kartına bağlı POS tahsilatında da (şüpheliden düşmüş — S168 — AYNEN SUS). Mutant 455 (KS38-1 B):
        # bağsız / kartlı kol kilitsiz yoldan (tahsilat azalır — kapanış geri açılır).
        ayri = not t_.get("s168") and (bagli or self.mut != 455)
        if L and t_["tarih"] <= L < t and ayri and not (bagli and self.mut == 452):
            # bakım 38 (§50 Y38-1) [KULLANICI S-KC37-1 = B]: faturaya BAĞLI tahsilat kilitli dönemde (≤ L), iadesi kilitten SONRA → fatura KAPALI kalır, tahsilatın tutarı AZALMAZ;
            # iade tutarında AYRI borç kalemi ('POS İadesi <iade günü>'), tarihi ve vadesi iade günü. Aşım sayacı (S-SUR-1) aynen. Mutant 453: kalem asıl tahsilatın gününde.
            t_.setdefault("posIlk", t_["tutar"])
            t_["posIade"] = t_.get("posIade", 0) + x
            self._kc37[a["id"]] = (cari, t_["tarih"], a["tahsilat"])
            return self.borc({"id": a["id"], "cari": cari, "tutar": a["tutar"], "tarih": (t_["tarih"] if self.mut == 453 else t)})
        if L and t_["tarih"] <= L < t and t_.get("s168"):
            # bakım 38 / 39 (§51 Y39-1): SUS'ta KALAN alan — yalnız şüpheliden düşmüş tahsilat (bağsız / kartlı kol bakım 39'da ayrı kaleme döndü) — bağsız, taksit kartlı ya da şüpheliden düşmüş tahsilatın kilitten sonraki iadesi (kararın alanı "o tahsilatla kapanmış satış faturası"; KS38-1)
            self.sus_dkm.append((a["id"], cari, "Y35-10 (c)", "POS iadesi kilitli dönemdeki tahsilatın (%s ≤ %s) — kapanışın açılması iki okumalı (muhasebe K-D 3 KULLANICIYA SORULMALI 1'in cari karşılığı) (§47 Y35-10 (c))"
                                 % (t_["tarih"], L)))
        elif not t_["fatura"] and any(y is not t_ and y["aktif"] and y["cari"] == cari and not y["fatura"] and not y.get("kart") and t_["tarih"] <= y["tarih"] <= t
                                      for y in self.tahsilatlar.values()):
            self.sus_dkm.append((a["id"], cari, "Y35-10 (c)", "bağsız POS tahsilatından sonra iadeye kadar başka bağsız tahsilat — 'kapattığı kalem' iki okumalı (§47 Y35-10 (c))"))
        elif t_.get("s168"):
            self.sus_dkm.append((a["id"], cari, "Y35-10 (c)", "şüpheliden düşmüş POS tahsilatının iadesi — S168 payı kararda yok (§47 Y35-10 (c))"))
        t_.setdefault("posIlk", t_["tutar"])
        t_["posIade"] = t_.get("posIade", 0) + x
        if self.mut == 438:
            return self.borc({"id": a["id"], "cari": cari, "tutar": a["tutar"], "tarih": t})
        t_["tutar"] -= x
        return "ok"

    def _hareket_ref(self, h):
        return h.get("ref")

    def hareket_sil(self, a):
        """/3: carideki hareketi sil (Silinenler'e gider). Tahsilat/ödeme Kasa'dan düşer; elle kayıt kuyruktan çıkar."""
        g5 = self._gider_g5(a)
        if g5 is not None:
            return g5
        h = self.hareketler.get(a["hareket"])
        if h is None or not h["aktif"] or h["tur"] == "acilis":
            return ("ret", "YAYGIN")
        r = self._hareket_ref(h)
        g11 = self._gider_g11(a, r)
        if g11 is not None:
            return g11
        k55_ = h["tur"] == "borc" and self._k55_alan(h["cari"]) and self.mut != 552
        if k55_:
            h["sil55"] = {"s": self.yeni_seq(), "d": self._k55_gun(h["cari"])}
        else:
            self._is54(a["hareket"], True)
        h["aktif"] = False
        if r is not None:
            r["aktif"] = False
            r["silindi"] = True
            if h["tur"] == "tahsilat" and r.get("nakit", True):
                self.kasa -= r["tutar"]
            elif h["tur"] == "odeme":
                self.kasa += r.get("brut", r["tutar"])  # bakım 35 (§47 Y35-4): işaretli ödemede çift birlikte — Kasa brüt P geri
                self._gider_sira68(h["cari"], a["hareket"], ekleme=False)
            self.kasa_hareket = [x for x in self.kasa_hareket if x[3] != a["hareket"]]
        self._k55_yenile(h["cari"])
        return "ok"

    def hareket_geri_yukle(self, a):
        """/3: Silinenler'den geri yükle — aynı tutar, tarih ve (K6.4) aynı Vade / Beklenen Ödeme Tarihi; kimlik aynı kalır (ORTAM yoklama)."""
        h = self.hareketler.get(a["hareket"])
        if h is None or h["aktif"]:
            return ("ret", "YAYGIN")
        g11 = self._gider_g11(a, self._hareket_ref(h))
        if g11 is not None:
            return g11
        h["aktif"] = True
        if not h.pop("sil55", None):
            self._is54(a["hareket"], False)
        if self.k249:
            h["geriYuklendi"] = True
        if self.mut == 104 and h["tur"] in ("borc", "alacak"):
            h["vade"], h["beklenen"] = "", ""
        r = self._hareket_ref(h)
        if r is not None and h["tur"] == "tahsilat" and "s168" in r:
            # bakım 20 (§31 Y20-7): geri yüklenen faturaya bağlı tahsilat "kendi tarihinde yeniden girmiş sayılır" (Y16-2 (e)) — pay geri yükleme ANINDA yeniden ölçülür
            # bakım 55 (§67 Y55-5) [İKİZ]: aynı gün kendisinden SONRA yazılmış şüpheli kayıt ölçüye girmez (yazım sırasıyla, hiç silinmemiş gibi)
            hepsi55 = self.supheliler
            self.supheliler = {n_: s_ for n_, s_ in hepsi55.items() if not (s_["cari"] == r["cari"] and self._s259_bagli(a["hareket"]) and self._s258_atla(("t", a["hareket"], r["fatura"]), n_))}
            try:
                pay168 = self._s168_pay(a["id"], r["cari"], r["fatura"], r["tarih"])
            finally:
                self.supheliler = hepsi55
            # bakım 51 (§63 Y51-3): kilit bilgisi kaydın KENDİSİNDEN (yazıldığı an). Mutant 523: o anki kilitten
            kilitli_ = self._k51_kilitli(r["fatura"]) if self.mut == 523 else (r.get("k51") or {}).get("kilitli", False)
            r["s168"] = 0 if pay168 is None else self._s25_dusen(pay168, r["tutar"], tahsil=True, kilitli=kilitli_)
        if r is not None:
            r["aktif"] = True if not r.get("gider") else r["tutar"] > 0  # bakım 35 (§47 Y35-4): çift birlikte döner (net 0 ödeme cariye girmez)
            r.pop("silindi", None)
            if h["tur"] == "tahsilat" and r.get("nakit", True):
                self.kasa += r["tutar"]
                self.kasa_hareket.append((r["tarih"], r["tutar"], 0, a["hareket"]))
            elif h["tur"] == "odeme":
                self.kasa -= r.get("brut", r["tutar"])
                self.kasa_hareket.append((r["tarih"], 0, r.get("brut", r["tutar"]), a["hareket"]))
                if r.get("gider"):
                    self._gider_sira68(h["cari"], a["hareket"])
        self._k55_yenile(h["cari"])
        return "ok"

    def _g8_etiket(self, cari):
        """§47 Y35-7 (G8; S-PG-6 = A) + NETLEŞME: Tedarikçi / Diğer carinin Ödeme avansı "Verilen Avans (Karşılığı Girilmedi)"; Müşteri'de "Tahsil Edilecek Borç" aynen. Mutant 442: etiket değişmez."""
        if self.mut != 442 and self.cariler[cari].get("tur", "musteri") in ("tedarikci", "diger"):
            return "Verilen Avans (Karşılığı Girilmedi)"
        return "Tahsil Edilecek Borç"

    def _gider_g5(self, a):
        """§47 Y35-4 (G5): karşılığın kimliği `<ödeme>:k` — tek başına silinemez / düzeltilemez → RET "G5". Mutant 439: karşılık kimliği tanınmaz (YAYGIN ret, neden yok)."""
        hk = a.get("hareket") or ""
        if hk.endswith(":k") and (self.odemeler.get(hk[:-2]) or {}).get("gider") and self.mut != 439:
            return self._ret_neden(a, "G5", "§47 Y35-4 G5: Gider Ödemesi karşılığı tek başına silinemez / düzeltilemez — ret")
        return None

    def _gider_g11(self, a, r):
        """§47 Y35-4 (G11): kilitli dönemdeki işaretli ödeme çifti silinemez / geri yüklenemez → RET "G11". Mutant 440: denetim yok."""
        L = getattr(self, "kilit", "") or ""
        if r is not None and r.get("gider") and L and r["tarih"] <= L and self.mut != 440:
            return self._ret_neden(a, "G11", "§47 Y35-4 G11: kilitli dönemdeki Gider Ödemesi çifti silinemez / geri yüklenemez — ret")
        return None

    def hareket_duzenle(self, a):
        """/3 Düzenle (K6.4 taşır): adımda verilen alanlar değişir (tutar, tarih, vade, beklenen); verilmeyenler AYNEN kalır. Doğrulama K6.1 (yeni durum üzerinden)."""
        g5 = self._gider_g5(a)
        if g5 is not None:
            return g5
        h = self.hareketler.get(a["hareket"])
        if h is not None and h["aktif"] and h["tur"] == "tahsilat" and self.k250:
            return self._k51_duzenle(a, h)
        if h is None or not h["aktif"] or h["tur"] not in ("borc", "alacak"):
            return ("ret", "YAYGIN")
        kilit = getattr(self, "kilit", "")
        if kilit and (h["tarih"] <= kilit or a.get("tarih", "9999") <= kilit) and self.mut != 111:
            return ("ret", "BAŞ MİMAR")  # K6.5 [BAŞ MİMAR]: kapanmış dönemdeki kaydın vade alanları kilitli (hareket düzeltmesi kuralı) — ret, alanlar aynı
        yeni = dict(h)
        if "tutar" in a:
            yeni["tutar"] = kurus(a["tutar"])
        if "tarih" in a:
            yeni["tarih"] = a["tarih"]
        for alan in ("vade", "beklenen"):
            if alan in a:
                yeni[alan] = a[alan] or ""
            elif self.mut == 90:
                yeni[alan] = ""
        hata = self.vade_hatasi(yeni["tarih"], [(yeni["vade"], "dueDate"), (yeni["beklenen"], "expectedDate")]) if any(k in a for k in ("tarih", "vade", "beklenen")) else None
        if hata:
            return self._ret_400(a, hata)
        h.update(yeni)
        if h["tur"] == "borc":
            self.borclar[h["cari"]] += 0
        return "ok"

    def donem_kilitle(self, a):
        """/3 K6.5: dönem kilidi (PUT /api/admin/period-lock {lockedUntil}); boş tarih kilidi açar. Bakım 32 (§44 Y32-4): kontrol anındaki kilit madde 28'in L'si (mutant 398 için son konan kilit)."""
        self.kilit = a.get("tarih") or ""
        if self.kilit:
            self._kilit_son = self.kilit
        # bakım 34 (§46 Y34-6 (a)) [KULLANICI S-T4-1-K-İ = A; S-T4-1-K = A]: kilit zinciri — kaldırma boşaltır, geri alma (ya da ilk kilit) yeniden başlatır, İLERİ alma ekler, aynı tarih değiştirmez;
        # `_kilit_tum` (SK-65 okuma (ii)): bugüne dek konmuş bütün kilit günleri
        z_ = list(getattr(self, "_kilit_zincir", []) or [])
        # bakım 46 (§58 Y46-1) [KULLANICI 18.12 çelişki = A — S-K32-TEYIT = A (12.12) S-K3-2 = A'nın (03.12) d78 k2 alt hâlinde önce gelir]: GERİ almada zincirde KALAN her eski gün z için
        # eşik e(z) = max(e(z), yeni kilit); z, tarihi ≤ e(z) olan bağın sınırı OLMAZ (`_lb`). Eşik KALICI (sonraki ileri almada da — §46 Y34-6 (ç)); kaldırma ve ilk kilit eşikleri siler; yeni konan
        # günün eşiği yoktur. Mutantlar: 497 (03.12 okuması — eşik yok), 498 (eşik yalnız güncel kilit geri almayla konmuşken — ileri almada silinir).
        es_ = dict(getattr(self, "_kilit_esik", {}) or {})
        if not self.kilit:
            z_ = []
            es_ = {}
        elif not z_ or (self.kilit < z_[-1] and self.mut == 441):
            z_ = [self.kilit]  # mutant 441 (S-K3-2 B — bakım 34'ün okuması): geri almada eski kilit günleri düşer
            es_ = {}
        elif self.kilit < z_[-1]:
            # bakım 35 (§47 Y35-12) [KULLANICI S-K3-2 = A]: GERİ almada hiç geri alınmamış eski kilit günleri (< yeni tarih) zincirde KALIR
            z_ = [x for x in z_ if x < self.kilit] + [self.kilit]
            es_ = {x: v for x, v in es_.items() if x in z_}
            if self.mut != 497:
                for x in z_[:-1]:
                    es_[x] = max(es_.get(x, ""), self.kilit)
            es_.pop(self.kilit, None)
        elif self.kilit > z_[-1]:
            z_ = z_ + [self.kilit]
            es_.pop(self.kilit, None)
            if self.mut == 498:
                es_ = {}
        self._kilit_zincir = z_
        self._kilit_esik = es_
        self._k51_sus()
        if self.kilit:
            self._kilit_tum = sorted(set(getattr(self, "_kilit_tum", []) or []) | {self.kilit})
        if self.k250 and self.mut != 462:
            self._kc40_kilit(a)
        # bakım 38 (§50 Y38-1 (b)): ayrı kaleme dönmüş iadenin tahsilatı artık kilitli dönemde değil (kilit kaldırıldı ya da tahsilattan önceye alındı) → kalemin akıbeti kararda yok
        # (S-KC37-1 yalnız kilitli / devredilmiş dönemi sorar) — iki dünyalı SUS, KULLANICIYA SORULMALI KS38-2. Mutant 454: SUS yok.
        # bakım 39 (§51 Y39-2) [KULLANICI KS38-2 = B]: SUS KALKTI — kilit kalkınca ya da tahsilattan ÖNCEKİ bir güne alınınca (kontrol anındaki kilit — S-T4-1-K = A) ayrı kalem KALKAR, tahsilatın
        # tutarı iade kadar azalır, kapattığı kalem KENDİ vadesiyle açılır (S-SUR-1 = B). Bağsız tahsilattan iadeye kadar başka bağsız tahsilat varsa kilitsiz yolun Y35-10 (c) SUS'u aynen. Kilit
        # tahsilatla iade arasına alınırsa (tahsilat hâlâ kilitli) kalem KALIR. Çevrilmiş kalemin tahsilatı SONRA yeniden kilit içine girerse (kilit önce geriye, sonra ileri) iki okuma (çevirme kalıcı /
        # kalem döner — muhasebe kâhininin S19 A + EK-2B 28 `min`'i) → iki dünyalı SUS Y39-2 (c), KULLANICIYA SORULMALI KS39-1. Mutantlar: 456 (KS38-2 A — kalem kalır), 458 (Y39-2 (c) SUS yok).
        cev_ = getattr(self, "_kc39", None)
        if cev_ is None:
            cev_ = self._kc39 = {}
        for aid, (c_, tt, tid) in sorted(getattr(self, "_kc37", {}).items()):
            if (not self.kilit or self.kilit < tt) and self.mut != 456 and aid not in cev_:
                h_ = self.hareketler.get(aid)
                t0_ = self.tahsilatlar[tid]
                if h_ is not None and h_["aktif"]:
                    h_["aktif"] = False
                    self.borclar[c_] -= h_["tutar"]
                    t0_["tutar"] -= h_["tutar"]
                ti_ = (h_ or {}).get("tarih") or self.bugun
                cev_[aid] = ti_
                if not t0_["fatura"] and any(y is not t0_ and y["aktif"] and y["cari"] == c_ and not y["fatura"] and not y.get("kart") and t0_["tarih"] <= y["tarih"] <= ti_
                                             for y in self.tahsilatlar.values()):
                    self.sus_dkm.append((aid, c_, "Y35-10 (c)", "bağsız POS tahsilatından sonra iadeye kadar başka bağsız tahsilat — kilit kalkınca 'kapattığı kalem' iki okumalı (§47 Y35-10 (c); §51 Y39-2)"))
            elif aid in cev_ and self.kilit and self.kilit >= tt and self.mut != 477:
                # bakım 41 (§53 Y41-7) [KULLANICI KS39-1 = A — "durum yalnız GÜNCEL kilide bakar"; KS38-2 = B'nin simetriği]: kilit yeniden tahsilatı kapsayan güne gelince çevirme geri alınır —
                # ayrı kalem geri döner, tahsilatın tutarı yeniden ilk tutarı (fatura açık görünmez). Bakım 39'un iki OKUMA dünyası (Y39-2 (c) SUS) KALKTI. Mutant 477 (KS39-1 B): kalem dönmez.
                h_ = self.hareketler.get(aid)
                if h_ is not None and not h_["aktif"]:
                    h_["aktif"] = True
                    self.borclar[c_] += h_["tutar"]
                    self.tahsilatlar[tid]["tutar"] += h_["tutar"]
                del cev_[aid]
        self._onbellek = {}  # bakım 32 (§44 Y32-4): kilit kuyruğu değiştirir — önbellek boşalır
        return "ok"

    def _kc40_kilit(self, a):
        """Bakım 40 (§52 Y40-3 / Y40-4) [KS35-1 = A + S-UD4586-3 = A; S-UD4586-4 = A + BAŞ MİMAR ~11:29 'kart ve kural her an GÜNCEL kilide göre' (S-T4-1-K = A)]: kilit adımından sonra
        güncel kilit zinciri kilitten sonra yazılmış (kldk2) iadenin asıl faturasını artık kapsamıyorsa (L_b yok ya da fatura > L_b) iadenin kuralı düşer — yazıldığı anki kilitsiz plan HEMEN uygulanır
        (kart küçülür; §36 S234 yolu); yeniden kapsayınca küçülme tersiyle AYNI taksitlere geri alınır (kilit hiç kalkmamış gibi). Bakım 41 (§53 Y41-1 (d)): taksitli faturanın kendi kartında küçülme
        iadenin KAYDINDAN (yazıldığı anda kestiği taksitler); karşılaştırma dünyası (§52 _kc40_b) KALKTI.
        Mutantlar 462 (S-UD4586-3 B: kural kalıcı, kart kilitteki hâlinde — bu işlev koşmaz), 463 (hayalet), 464 (S-UD4586-4 B: yeniden konmada geri büyümez), 465 (geri büyüme son taksite)."""
        Z_ = self._zincir250()
        adaylar_ = sorted(((x_, f_) for x_, f_ in self.faturalar.items() if f_["tur"] == "iade" and f_["durum"] == "kesildi" and f_.get("kldk2")),
                          key=lambda y_: (y_[1]["tarih"], y_[1]["seq"]))
        for iad_, i_ in adaylar_:
            lb_ = self._lb(Z_, i_["tarih"])
            kapsar_ = lb_ is not None and self.faturalar[i_["asil"]]["tarih"] <= lb_
            if not kapsar_ and "kc40acik" not in i_:
                if self.mut == 463:
                    i_["kc40acik"], i_["kc40hayalet"] = None, True
                    continue
                p_ = self._kc40_plan_simdi(iad_) if self.mut == 469 else i_.get("kc40plan")
                asil_ = self.faturalar[i_["asil"]]
                if asil_["taksitli"] and i_.get("kc40kad") is not None and isinstance(p_, dict) and self.mut not in (469, 476):
                    # bakım 41 (§53 Y41-1 (d)) [S-DKUD4586E-1 → A: "kilitli hâlin dağıtımı, kilit kalkınca küçülme ve kilit yeniden konunca geri büyüme bu kayda göre"; S-FARK251-1 (a)]: taksitli
                    # faturanın kendi kartı iadenin KAYDINDAKİ taksitlerden kayıttaki tutarlar kadar küçülür; artanı (kayıt dışı) S234 'fazla'sı (carinin avansı — Y41-4). Mutant 476: §52 Y40-3 planı.
                    no_ = {p0_[0]: j_ for j_, p0_ in enumerate(self._taksit_plani(i_["asil"], asil_))}
                    parca_ = sorted((no_[k_], v_) for k_, v_ in i_["kc40kad"].items() if v_ and k_ in no_)
                    kucul_ = sum(v_ for _j, v_ in parca_)
                    artan_ = max(0, i_["tutar"] - i_.get("geri", 0) - kucul_)
                    ek47_ = self._ks47_kayit_disi(iad_, i_, p_, dict(parca_), artan_) if self.mut != 500 else []
                    ks47_ = sum(x_ for _j, x_ in ek47_)
                    p_ = dict(p_, parca=self._parca_topla(parca_ + ek47_), kucul=kucul_ + ks47_, fazla=artan_ - ks47_, dis=0, ks47=ks47_)
                i_["kc40acik"] = p_
                if isinstance(p_, dict):
                    self._s234_uygula(p_, -1)
                    i_["s234"] = p_
                    if self.mut == 502 and p_["tur"] == "kart":
                        kalan_, parca_ = p_["kucul"], []  # mutant 502 (S-P1-IKIKEZ): aynı iade kartı bir kez daha küçültür
                        for j_, it_ in enumerate(self.kartlar[p_["no"]]["items"]):
                            x_ = min(it_[1], kalan_)
                            if x_ > 0:
                                parca_.append((j_, x_))
                                kalan_ -= x_
                        i_["mut502"] = dict(p_, parca=parca_, kucul=p_["kucul"] - kalan_)
                        self._s234_uygula(i_["mut502"], -1)
                elif isinstance(p_, tuple):
                    i_["s234sus"] = p_[1]
                self._kc40_tetik.add("kilit adımı %s: küçülme planı yazıldığı an ↔ kilidin kalktığı an" % a["id"])
                self._iz15[i_["cari"]].add("kc40")  # iz — G3 sınıflaması (sonucu değiştirmez)
            elif kapsar_ and "kc40acik" in i_ and self.mut != 464:
                p_ = i_.pop("kc40acik")
                i_.pop("kc40hayalet", None)
                if isinstance(p_, dict):
                    q_ = p_
                    if self.mut == 465 and p_["kucul"]:
                        son_ = (len(self._kart_kalemleri(p_["no"], self.kartlar[p_["no"]])) - 1 if p_["tur"] == "kart"
                                else int((self.faturalar[p_["no"]].get("taksit") or {}).get("sayi", 1)) - 1)
                        q_ = dict(p_, parca=[(son_, p_["kucul"])])
                    self._s234_uygula(q_, +1)
                    if "mut502" in i_:
                        self._s234_uygula(i_.pop("mut502"), +1)
                    i_.pop("s234", None)
                elif isinstance(p_, tuple):
                    i_.pop("s234sus", None)
                self._iz15[i_["cari"]].add("kc40")
                if self.mut == 473:
                    self._kc41_kayit_yenile(i_["cari"])  # mutant 473: yeniden konunca kayıt o anki en eski açıktan yeniden kurulur
        self._onbellek = {}

    def _ks47_kayit_disi(self, iad, i_, plan, kayit, artan):
        """Bakım 47 (§59 Y47-3): kilit VARKEN yazılmış taksitli iadenin kilidi kalkınca, kaydının DIŞINDA kalan artanı serbest paranın kapattığı taksit kısımlarını da karttan çıkarır — vadesi en önce
        gelenden. Sınır iadenin YAZILDIĞI anın (§52 Y40-3) ve kilidin kalktığı anın (araya giren kart tahsilatı kartta kalsın — Y47-2 (1)) küçüğü; ikisinden de kaydın kestiği düşülür. Dönüş
        [(taksit sırası, tutar)]. Mutant 501: sınır yalnız kartın kalan tutarı (karttan alınmış para da çıkar)."""
        if artan <= 0:
            return []
        tp_ = self._taksit_plani(i_["asil"], self.faturalar[i_["asil"]])
        simdi_ = self._kc40_plan_simdi(iad)
        sinir_ = [min(a_, b_) for a_, b_ in zip(plan["ks47sinir"], simdi_["ks47sinir"] if isinstance(simdi_, dict) else plan["ks47sinir"])]
        if self.mut == 501:
            sinir_ = [p_[2] for p_ in tp_]
        out = []
        for j_ in sorted(range(len(tp_)), key=lambda j_: (tp_[j_][1], j_)):
            x_ = min(max(0, sinir_[j_] - kayit.get(j_, 0)), artan)
            if x_ > 0:
                out.append((j_, x_))
                artan -= x_
        return out

    def _zincir250(self):
        """Bakım 34 (§46 Y34-6): kuralların kullandığı kilit zinciri Z (artan; sonu güncel kilit). Bakım 32'nin mutantları: 397 kural yok, 398 kilit kaldırılınca son konan kilit. Mutant 424 (S-T4-1-K-İ B):
        yalnız güncel kilit."""
        if not self.k250 or self.mut == 397:
            return []
        L = getattr(self, "kilit", "") or ""
        if not L:
            s_ = (getattr(self, "_kilit_son", "") or "") if self.mut == 398 else ""
            return [s_] if s_ else []
        z_ = [x for x in (getattr(self, "_kilit_zincir", []) or []) if x <= L]
        if self.mut == 424 or not z_ or z_[-1] != L:
            return [L]
        return z_

    def _zincir250_ii(self):
        """Bakım 34 (§46 Y34-6 (d)) SK-65 okuma (ii): güncel kilide kadar konmuş BÜTÜN kilit günleri."""
        L = getattr(self, "kilit", "") or ""
        return sorted(x for x in (getattr(self, "_kilit_tum", []) or []) if x <= L) if L else []

    def _lb(self, Z, d):
        """Bakım 34 (§46 Y34-6 (b)): bağın sınırı L_b = max {z ∈ Z : z < d} (bağın tarihinden önceki son kilit günü); yoksa None. Mutant 400 (bakım 32): tarihi = L bağ da (z ≤ d)."""
        es_ = getattr(self, "_kilit_esik", {}) or {}
        # bakım 46 (§58 Y46-1): geri almada kalan eski gün z, tarihi ≤ e(z) olan bağın sınırı değil (kilitli dönemin kendi kaydı — madde 24)
        c_ = [z for z in Z if (z <= d if self.mut == 400 else z < d) and not (z in es_ and d <= es_[z])]
        return c_[-1] if c_ else None

    # ───────────────────────── /3 KS7: bağsız kapatıcılar (faturasız stok iadesi, değersiz alacak) ve şüpheli alacak
    def _kapatici(self, a, tur):
        s162 = None
        if self.k250 and tur == "stok_iade" and a["cari"] in self.cariler and self.mut != 312:
            # bakım 19 (§30 Y19-1) [BAŞ MİMAR KARARI 13.11 21:21 — S162 = B'nin ölçütü]: iadenin YAZILDIĞI anda (o ana kadar yazılmış bütün kayıtlarla, iade hariç) carinin etkin taksit kartı var ve
            # kart taksitleri DIŞINDA açık borç yönlü kalem yok → "kart borcun tamamını taşırken yazılmış iade"; o anda etkin kartlar not edilir. Yalnız iz; kuyruğun hesabını değiştirmez.
            # Mutant 312 (bakım 17'nin ölçüsü — kontrol anı): iz kurulmaz, `_sus17` kontrol anındaki durumla ölçer.
            kartlar_ = sorted(no for no, kt in self.kartlar.items() if kt["aktif"] and kt["cari"] == a["cari"])
            if kartlar_:
                self._onbellek = {}
                t_ = self.tyk250(a["cari"])
                baska_ = [ad for ad, x in t_["kalemler"].items() if x.get("tur") == "n" and t_["kuyruk"].get(ad, 0) > 0
                          and (not x.get("kart") or str(x["kart"]).startswith("fatura:"))]
                self._onbellek = {}
                s162 = {"tum": not baska_, "kartlar": kartlar_}
            else:
                s162 = {"tum": False, "kartlar": []}
        self.kapaticilar[a["id"]] = {"cari": a["cari"], "tur": tur, "tutar": kurus(a["tutar"]), "tarih": a.get("tarih", self.bugun), "seq": self.yeni_seq(), "aktif": True}
        if s162 is not None:
            self.kapaticilar[a["id"]]["_s162"] = s162
        self.etiketCari[a["cari"]].add("ks7")
        self.mizanBilinir = False  # stok iadesi / değersiz alacak yevmiyesi (610 / 153 / 659 / 128) bu kâhinde denetlenmez
        return "ok"

    def stok_iade(self, a):
        """KS7 (a): faturasız stok Satış İadesi (müşteri carisinde alacak satırı; ödeme şekli Cari Hesap) — bağsız kapatıcı."""
        return self._kapatici(a, "stok_iade")

    def stok_iade_sil(self, a):
        """§67 dil eki (S-258-37 = A, üçüncü satır): faturasız Satış İadesi kaydını sil (Silinenler'e)."""
        x = self.kapaticilar.get(a["iade"])
        if not x or not x["aktif"] or x["tur"] != "stok_iade":
            return ("ret", "YAYGIN", "silinecek stok iadesi yok")
        x["aktif"], x["silindi"] = False, True
        self._k55_yenile(x["cari"])
        return "ok"

    def stok_iade_geri_yukle(self, a):
        """§67 dil eki [İKİZ]: aynı gün, aynı yazım sırası."""
        x = self.kapaticilar.get(a["iade"])
        if not x or not x.get("silindi"):
            return ("ret", "YAYGIN", "Silinenler'de bu stok iadesi yok")
        x["aktif"] = True
        x.pop("silindi")
        self._k55_yenile(x["cari"])
        return "ok"

    def alis_iade(self, a):
        """KS7 (a) simetriği: AÇIK alış iadesi nedenli ('preturn') faturasız stok çıkışı (tedarikçide borç satırı) — borç tarafında bağsız ödeme. KS7.1: formda yolu yok
        (BİLİNEN SINIR) — kural modelde, senaryoda kullanılmaz."""
        return self._kapatici(a, "alis_iade")

    def stok_satis_hesap(self, a):
        """KS7.1 [BAŞ MİMAR]: stok formundan açık hesap çıkışı, iade nedeni YOK ("Stok satışı") — tedarikçiye de olsa carinin yükümlülüğü (borçlanır), ödeme değildir."""
        return self._kapatici(a, "stok_satis")

    def supheli_durum(self, cari):
        """PLAN §3.11b/2 (a)–(c) + 2.3.0-SUPHELI-KABUL K3/K7 (kâhin belgesi, kod yazılmadan; ders 40): carinin şüpheli kayıtlarının KALANI. Kayıt tarihinden SONRA (aynı gün
        dahil) gelen alacak satırı — serbest tahsilat, alınan evrak, elle Alacak (Alacak Yaz), iade faturası, satış iadesi, taksit tahsilatı — ÖNCE şüpheli tutardan düşer (en eski
        kayıttan); faturaya bağlı tahsilat (Kapatılacak Fatura, (b)) KENDİLİĞİNDEN normal cari hesaba işlenir (düşmez); kayıt tarihinden ÖNCE tarihli satır düşmez. Aynı gün sırası:
        al → değersiz (kendi kaydından) → alacak satırı. Değersiz Alacak Yaz kendi kaydından düşer. Kalan = alınan − düşen tahsilatlar − değersiz. Mutant 119: tahsilat düşmez;
        120: kayıttan önce tarihli satır da düşer; 121: faturaya bağlı tahsilat da düşer. Dönüş: kayıt adı → kalan (kuruş)."""
        return self._supheli_hesap(cari)[0]

    def _supheli_hesap(self, cari):
        """supheli_durum'un hesabı (yan etkisiz) + bakım 14 (§25) izi: (kalan {kayıt: kuruş}, düşen {alacak satırının kimliği: şüpheliden düşen kuruş}, değersiz {kayıt: kuruş}).
        Satır kimliği: ("t", tahsilat id, bağlı fatura | kart | None), ("e", evrak, bağlı fatura | None), ("h", hareket), ("i", iade faturası), ("x", stok iadesi). Kalan aynen (bakım 12'yle aynı)."""
        kalan, sira, dusen, deg = {}, [], {}, defaultdict(int)
        for _tarih, _sinif, _seq, tur, ad, tutar in self._supheli_olaylar(cari):
            if tur == "al":
                kalan.setdefault(ad, tutar)
                sira.append(ad)
            elif tur == "deg":
                kalan[ad] -= tutar
                deg[ad] += tutar
            else:
                kim, ilk = ad, tutar
                hedefler = list(sira) if self.mut != 120 else [n for n in self.supheliler if self.supheliler[n]["cari"] == cari]
                eski54 = False
                for n in hedefler:
                    kalan.setdefault(n, self.supheliler[n]["tutar"])
                    if self._s258_atla(kim, n) and not (eski54 and self.mut == 549):
                        continue
                    d = min(kalan[n], tutar)
                    kalan[n] -= d
                    tutar -= d
                    eski54 = eski54 or d > 0
                    if not tutar:
                        break
                if ilk - tutar > 0:
                    dusen[kim] = dusen.get(kim, 0) + ilk - tutar
        for n, sp in self.supheliler.items():
            if sp["cari"] == cari:
                kalan.setdefault(n, sp["tutar"])
        return kalan, dusen, dict(deg)

    def _s258_atla(self, kim, n):
        """Bakım 54 (§66 Y54-1) [KULLANICI S-258-11 = A]: `kim` alacak satırı, şüpheli kaydı n ile AYNI gün ve ondan ÖNCE yazılmış, faturaya / karta bağlı olmayan tahsilatsa (nakit, havale, POS)
        o kayıttan düşmez. Mutantlar 540 (kural yok), 541 (sonra yazılan da), 542 (kart / çek de).
        Bakım 55 (§67 Y55-1 / Y55-2) [KULLANICI S-258-59 = A]: faturaya bağlı tahsilat (taksit kartından alınan ve Mahsup Et hariç) ve bir kısmı daha eski kaydı kapatmış ödemenin artanı da
        düşmez. Mutantlar 548 (bağlı eski kuralda), 549 (artan eski kuralda — çağıran `eski54`)."""
        if not self.k250 or self.mut == 540:
            return False
        sp = self.supheliler[n]
        if kim[0] == "t" and (kim[2] is None or (self.mut == 542 and kim[2] in self.kartlar) or self._s259_bagli(kim[1])):
            x = self.tahsilatlar[kim[1]]
        elif self.mut == 542 and kim[0] == "e":
            x = self.evraklar[kim[1]]
        else:
            return False
        return x["tarih"] == sp["tarih"] and (x["seq"] < sp["seq"] or self.mut == 541)

    def _s259_bagli(self, tn):
        """§67 Y55-1: Kapatılacak Fatura seçilerek alınan PARA mı (faturanın kendi kartına alınan ve Mahsup Et değil)."""
        x = self.tahsilatlar[tn]
        return bool(x["fatura"]) and x["kart"] is None and not x.get("fkart") and not x.get("mahsup") and self.mut != 548

    def _supheli_olaylar(self, cari):
        """_supheli_hesap'in zaman çizelgesi (bakım 15'te ayrıldı — sonuç aynen): sıralı [(tarih, sınıf, yazım, tür, ad / satır kimliği, tutar)]; sınıf: 0 al · 2 değersiz · 3 alacak satırı."""
        olay = []
        for ad, sp in self.supheliler.items():
            if sp["cari"] == cari:
                olay.append((sp["tarih"], 0, sp["seq"], "al", ad, sp["tutar"]))
        for x in self.kapaticilar.values():
            if x["aktif"] and x["cari"] == cari and x["tur"] == "degersiz":
                olay.append((x["tarih"], 2, x["seq"], "deg", x["supheli"], x["tutar"]))
        alacak = []
        for tn, t in self.tahsilatlar.items():
            if t["aktif"] and t["cari"] == cari and not (t["fatura"] and self.mut != 121):
                alacak.append((t["tarih"], t["seq"], t["tutar"], ("t", tn, t["fatura"] or t["kart"])))
            elif t["aktif"] and t["cari"] == cari and t.get("s168"):
                # bakım 20 (§31 Y20-2 (a)) [KULLANICI S168 = B]: faturaya bağlı tahsilat faturanın şüpheli payı kadar düşer (bakım 16–19: hiç düşmez)
                alacak.append((t["tarih"], t["seq"], t["s168"], ("t", tn, t["fatura"])))
        for en, e in self.evraklar.items():
            if e["cari"] == cari and e["durum"] not in ("silindi", "karsiliksiz"):
                if "s168" in e and not e["s168"]:
                    continue  # bakım 20 (§31 Y20-2 (b)): faturaya bağlı evrak — pay 0, düşmez
                alacak.append((e["tarih"], e["seq"], e["s168"] if "s168" in e else e["tutar"], ("e", en, e["fatura"])))
        for hn, h in self.hareketler.items():
            if h["cari"] == cari and h["aktif"] and h["tur"] == "alacak":
                alacak.append((h["tarih"], h["seq"], h["tutar"], ("h", hn, None)))
        for fn, f in self.faturalar.items():
            if f["cari"] == cari and f["durum"] == "kesildi" and f["tur"] == "iade":
                alacak.append((f["tarih"], f["seq"], f["tutar"], ("i", fn, None)))
        for xn, x in self.kapaticilar.items():
            if x["aktif"] and x["cari"] == cari and x["tur"] == "stok_iade":
                alacak.append((x["tarih"], x["seq"], x["tutar"], ("x", xn, None)))
        if self.mut != 119:
            for tarih, seq, tutar, kim in alacak:
                olay.append(("0000-00-00" if self.mut == 120 else tarih, 3, seq, "alacak", kim, tutar))
        return sorted(olay, key=lambda o: (o[0], o[1], o[2]))

    def _tarihli_kalemler(self, cari):
        """Bakım 15 (§26 Y15-6) S145'in "o tarihteki borç"u için carinin bakiyeye giren bütün satırları [(tarih, işaret +1 borç / −1 alacak, tutar, tür)] — Σ = bakiye(cari) olmalı (değilse None:
        kâhin o carinin tarihli borcunu kuramıyor). İade faturasının geri ödemesi (`geri` — günü kâhinde yok) varsa None."""
        sat = []
        c = self.cariler[cari]
        ac = self.hareketler.get("acilis:" + cari)
        if c["acilis"]:
            if ac is None:
                return None
            sat.append((ac["tarih"], 1 if c.get("acilisYon", "borc") == "borc" else -1, c["acilis"], "acilis"))
        for h in self.hareketler.values():
            if h["cari"] == cari and h["aktif"] and h["tur"] in ("borc", "alacak"):
                sat.append((h["tarih"], 1 if h["tur"] == "borc" else -1, h["tutar"], h["tur"]))
        for o in self.odemeler.values():
            if o["aktif"] and o["cari"] == cari:
                sat.append((o["tarih"], 1, o["tutar"], "odeme"))
        for x in self.kapaticilar.values():
            if x["aktif"] and x["cari"] == cari:
                sat.append((x["tarih"], 1 if x["tur"] in ("alis_iade", "stok_satis") else -1, x["tutar"], x["tur"]))
        for f in self.faturalar.values():
            if f["cari"] != cari or f["durum"] != "kesildi":
                continue
            if f.get("geri"):
                return None
            sat.append((f["tarih"], 1 if f["tur"] == "satis" else -1, f["tutar"], "fatura_" + f["tur"]))
        for k in self.kartlar.values():
            if k["aktif"] and k["cari"] == cari and not k["mevcut"]:
                if not k.get("tarih"):
                    return None
                sat.append((k["tarih"], 1, k["toplam"], "kart"))
        for t in self.tahsilatlar.values():
            if t["aktif"] and t["cari"] == cari:
                sat.append((t["tarih"], -1, t["tutar"], "tahsilat"))
        for e in self.evraklar.values():
            if e["durum"] == "silindi":
                continue
            if e["cari"] == cari and e["durum"] != "karsiliksiz":
                # karşılıksız dönen carili evrak bu kâhinde geriye dönük ödeme değildir (B2.2 / C13.4 (8); ŞÜPHELİ KALAN da onu saymaz) — bakiyeye katkısı her tarihte 0
                sat.append((e["tarih"], -1, e["tutar"], "evrak"))
            if e["durum"] == "ciro" and e["ciroCari"] == cari:
                sat.append((e.get("ciroTarih", e["tarih"]), 1, e["tutar"], "ciro"))
            if e["durum"] == "karsiliksiz" and e.get("karsiliksizCari") == cari:
                if not e.get("karsiliksizTarih"):
                    return None
                sat.append((e["karsiliksizTarih"], 1, e["tutar"], "karsiliksiz_cari"))
        if sum(i * x for _t, i, x, _r in sat) != self.bakiye(cari):
            return None
        return sat

    def _s145_asim(self, cari, ayni_gun=False):
        """Bakım 15 (§26 Y15-6) [KULLANICI S145 A]: carinin her Şüpheli Alacak kaydında, kaydın GÜNÜNDE K1 (ŞÜPHELİ KALAN "tutar ≤ cari borç bakiyesi − o anda açık öbür kayıtların kalanı") bozuk mu.
        O günün borcu = önceki günlerin bütün satırları + o günün borç yönlü satırları (iki biçim: dahil / hariç — SK-34 (b)); o günün alacak satırları ve Değersiz kayıttan sonra (ŞÜPHELİ KALAN aynı
        gün sırası). Dönüş {kayıt: (aşım — o günün borcu dahil, aşım — hariç)} ya da None (tarihli borç kurulamıyor). Mutantlar: 294 eşitlik de aşım; 295 (ayni_gun) o günün tahsilatı da kayıttan önce."""
        sat = self._tarihli_kalemler(cari)
        if sat is None:
            return None
        kalan, sira, out = {}, [], {}
        for tarih, _sinif, _seq, tur, ad, tutar in self._supheli_olaylar(cari):
            if tur == "al":
                acik = sum(max(0, kalan[m]) for m in sira)
                once = sum(i * x for t, i, x, _r in sat if t < tarih) + (sum(i * x for t, i, x, r in sat if t == tarih and r == "tahsilat") if ayni_gun else 0)
                gun_borc = sum(x for t, i, x, _r in sat if t == tarih and i > 0)
                bd, bh = once + gun_borc - acik, once - acik
                out[ad] = ((tutar >= bd) if self.mut == 294 else (tutar > bd), (tutar >= bh) if self.mut == 294 else (tutar > bh))
                kalan[ad] = tutar
                sira.append(ad)
            elif tur == "deg":
                kalan[ad] -= tutar
            else:
                for n in sira:
                    d = min(max(0, kalan[n]), tutar)
                    kalan[n] -= d
                    tutar -= d
                    if not tutar:
                        break
        return out

    def _s155_acik(self, cari, alacak_once=False):
        """Bakım 16 (§27 Y16-2): carinin açık şüpheli tutarı A = Σ kayıt kalanı (ŞÜPHELİ KALAN — `supheli_durum` aynen). alacak_once (yalnız mutant 295): kaydın günündeki alacak satırları kayıttan
        ÖNCE sayılır (şüpheliden düşmez)."""
        if not alacak_once:
            return sum(max(0, v) for v in self.supheli_durum(cari).values())
        kalan, sira = {}, []
        for _t, _sinif, _seq, tur, ad, tutar in sorted(self._supheli_olaylar(cari), key=lambda o: (o[0], -1 if o[3] == "alacak" else o[1], o[2])):
            if tur == "al":
                kalan[ad] = tutar
                sira.append(ad)
            elif tur == "deg":
                kalan[ad] -= tutar
            else:
                for n in sira:
                    d = min(max(0, kalan[n]), tutar)
                    kalan[n] -= d
                    tutar -= d
                    if not tutar:
                        break
        return sum(max(0, v) for v in kalan.values())

    def _s145_adim(self, a, fn):
        """Bakım 16 (§27 Y16-1 … Y16-6) [KULLANICI S155 A — S145 A bu ölçüyle]: şüpheli kayıtlı carilerde durum değiştiren HER adımın denetimi (türü fark etmez). Adımdan sonra her şüpheli
        kayıtlı caride A' = açık şüpheli (ŞÜPHELİ KALAN), B' = bakiye; A' > 0, B' < A' ve adım normal bakiyeyi düşürdüyse (B' − A' < B − A) adım REDDEDİLİR (durum geri alınır — hiçbir satır
        yazılmaz; Kasa, bakiye, şüpheli kalan aynı). Tarih ölçüsü YOK (bakım 15'in SK-33 / SK-34'ü kalktı). SUS (iki dünya — kos): adımdan önce kural zaten bozuksa (Y16-4 — kâhinin sınırı).
        Bakım 17 (§28 Y17-1) [KULLANICI S159 A]: adım açık şüpheliyi sıfırlayıp bakiyeyi eksiye indiriyorsa KABUL (bakım 16'da SK-35 SUS; mutant 303: RET). Mutantlar: 293 tahsilat denetlenmez; 294 eşitlikte de ret; 295 aynı günün alacak satırı
        düşmemiş sayılır; 296 şüpheli tarihinden önceki her tahsilat ret; 299 tarih ölçüsü (bakım 15'in `_s145_asim`'i — her adım türünde, toplam ölçü yok); 300 yalnız tahsilatta denetim."""
        import copy
        tahsil = a["islem"] in ("tahsilat", "kart_tahsilat")
        cariler = sorted({sp["cari"] for sp in self.supheliler.values() if sp["cari"] in self.cariler})
        if self.mut == 296 and tahsil:
            kt = self.kartlar.get(a.get("kayit")) if a["islem"] == "kart_tahsilat" else None
            cari = (kt or {}).get("cari") if a["islem"] == "kart_tahsilat" else a.get("cari")
            t_ = a.get("tarih", self.bugun)
            if any(sp["cari"] == cari and sp["tarih"] > t_ for sp in self.supheliler.values()):
                self._iz15[cari].add("s155ret")
                return ("ret", "KULLANICI", "mutant 296")
        if (self.mut == 293 and tahsil) or (self.mut == 300 and not tahsil):
            return fn(a)
        if self.mut == 299:
            once_t = {c: self._s145_asim(c) for c in cariler}
        once = {c: (self._s155_acik(c, self.mut == 295), self.bakiye(c)) for c in cariler}
        snap = copy.deepcopy({k: v for k, v in self.__dict__.items() if k not in S145_SNAP_DISI})
        sonuc = fn(a)
        if isinstance(sonuc, tuple):
            return sonuc
        self._onbellek = {}
        if a["id"] in self._s168_sus and self.mut != 316:
            # bakım 20 (§31 Y20-6 (a) / (b) / (c)): faturaya bağlı adımın şüpheli payı tanımsız → kabul / ret de tanımsız — iki dünya SUS (adım kabul ↔ adım yok)
            c_, kod_, ne_ = self._s168_sus[a["id"]]
            self.sus_s145.append((a["id"], c_, kod_, ne_))
            self._iz15[c_].add("s168sus")
            return sonuc
        dkm = self._dkm2_2(a, once) if self.k250 else None
        if dkm is not None and dkm[0] == "ret":
            seq = self.seq
            self.__dict__.update(snap)
            self.seq = seq
            self._onbellek = {}
            self._iz15[dkm[1]].add("dkm2")
            self.d("adim:%s:neden" % a["id"], "S-DKM2-2", "KULLANICI", "§45 Y33-2 (a) S-DKM2-2 = A + §46 Y34-1 / Y34-2 / Y34-3 (S-M2T2-1 / S-M2T2-2 / S-DKM2T3-1 = A): Değersiz Alacak satırı olan caride bakiyeyi"
                   " düşürüp eksiye götüren iptal / iade / Düzenle / elle Borç silme ya da azaltma / kart silme reddedilir (ret kümesi: tür + neden kodu)")
            return ("ret", "KULLANICI", "§45 Y33-2 (a) + §46 Y34-1 … Y34-3 [KULLANICI S-DKM2-2 / S-M2T2-1 / S-M2T2-2 / S-DKM2T3-1 = A]: %s Değersiz Alacak satırı olan cariyi eksiye götürürdü (bakiye %d, Değersiz"
                    " toplamı %d) — ret, hiçbir satır yazılmaz; Değersiz satırı silinince geçer" % (a["islem"], dkm[2], dkm[3]))
        b168 = (a["islem"] == "tahsilat" and (self.tahsilatlar.get(a["id"]) or {}).get("s168")) or (a["islem"] == "evrak" and (self.evraklar.get(a.get("ad")) or {}).get("s168"))
        ret_c, sus = None, []
        for c in cariler:
            if c not in self.cariler:
                continue
            if self.mut == 299:
                o_, s_ = once_t[c], self._s145_asim(c)
                if o_ is not None and s_ is not None and any(d_ and not o_.get(n, (False, False))[0] for n, (d_, _h) in s_.items()):
                    ret_c = ret_c or c
                continue
            A, B = once[c]
            A2, B2 = self._s155_acik(c, self.mut == 295), self.bakiye(c)
            D, D2 = B - A, B2 - A2
            if D2 >= D:
                continue  # adım normal bakiyeyi düşürmedi — kural bu adımla bozulamaz
            if A2 > 0 and (D2 <= 0 if self.mut == 294 else D2 < 0):
                if A > 0 and D < 0:
                    sus.append((c, "Y16-4", "adımdan önce de carinin borcu (%d) açık şüpheli tutarın (%d) altında — kâhinin sınırı (karar 'altına düşüyorsa' diyor)" % (B, A)))
                else:
                    ret_c = ret_c or c
            elif A2 == 0 and B2 < 0 and A > 0 and b168 and self.mut != 316:
                # bakım 20 (§31 Y20-6 (d)) SK-38 (d): faturaya bağlı adımın payı açık şüphelinin TAMAMINI kapattı ve bakiye eksiye indi — S181 = B'nin harfi RET, S159 = A KABUL → SUS
                sus.append((c, "SK-38 (d)", "faturaya bağlı adım açık şüpheliyi sıfırlayıp bakiyeyi eksiye indiriyor (%d) — S181 = B 'reddedilir' ↔ S159 = A 'kural bağlamaz'" % B2))
                self._iz15[c].add("s168sus")
            elif A2 == 0 and B2 < 0 and A > 0:
                # bakım 17 (§28 Y17-1) [KULLANICI S159 A]: adım açık şüpheliyi sıfırlıyor ve bakiyeyi eksiye indiriyor — açık şüpheli kalmadıysa S155 kuralı bağlamaz, fazlası avans (KABUL;
                # türü fark etmez). Bakım 16'da SK-35 SUS idi. Kayıtları ÖNCEDEN kapanmış caride (A = A' = 0) zaten kabul (§27 Y16-5 düzeltmesi). Mutant 303 (S159 B): RET.
                if self.mut == 303:
                    ret_c = ret_c or c
                else:
                    self._iz15[c].add("s159")
                    self._ok_etiket[a["id"]] = ("KULLANICI", "§28 Y17-1 S159 A: adımdan sonra açık şüpheli kalmadı — S155 kuralı bağlamaz, fazlası avans (kabul)")
        if ret_c is not None:
            seq = self.seq
            self.__dict__.update(snap)
            self.seq = seq
            self._onbellek = {}
            self._iz15[ret_c].add("s155ret")
            return ("ret", "KULLANICI", "§27 Y16-1 S155 A (S145 A bu ölçüyle): kayıttan sonra carinin (toplam) borcu açık şüpheli tutarın altına düşerdi → ret, hiçbir satır yazılmaz (Kasa, bakiye,"
                    " şüpheli kalan aynı); şüpheliye alma günündeki borca bakılmaz")
        for c, kod, ne in sus:
            self.sus_s145.append((a["id"], c, kod, ne))
            self._iz15[c].add("s155sus")
        if dkm is not None and dkm[0] == "sus":
            self.sus_dkm.append((a["id"], dkm[1], dkm[2], dkm[3]))
            self._iz15[dkm[1]].add("dkm2sus")
        return sonuc

    def _dkm_degersiz(self, cari):
        """Bakım 33 (§45 Y33-2): carinin etkin Değersiz Alacak satırlarının toplamı."""
        return sum(x["tutar"] for x in self.kapaticilar.values() if x["cari"] == cari and x["tur"] == "degersiz" and x["aktif"])

    def _dkm2_2(self, a, once):
        """Bakım 33 (§45 Y33-2) [KULLANICI S-DKM2-2 = A — 20:26 yetkisiyle öneri]: kabul edilmiş (sonucu kurulmuş) iptal / iade / Düzenle adımının S-DKM2-2 sınıfı. Dönüş None (kural bağlamaz),
        ("ret", cari, B', ΣD) — Değersiz satırı olan caride B' < 0, B' < B ve B' + ΣD ≥ 0 (iptal / iade; mutant 408 iade, 409 iptal: kabul), ya da ("sus", cari, kod, neden) — SK-61 (Düzenle ile azaltma;
        mutant 414: kabul) / SK-62 (B' + ΣD < 0; mutant 413: kabul)."""
        # bakım 34 (§46 Y34-1 / Y34-2 / Y34-3) [KULLANICI S-M2T2-1 = A, S-M2T2-2 = A, S-DKM2T3-1 = A — 20:26 yetkisiyle öneri]: 'Değersiz yüzünden' (B' + ΣD ≥ 0) koşulu KALKTI (SK-62 SUS'u
        # kalktı); Düzenle ile tutar düşürme (SK-61 SUS'u kalktı), elle Borç silme / tutar düşürme ve kendi borcunu taşıyan kartın silinmesi de aynı kural; Ödeme silme / Alacak artırma iki okumalı (SK-64 SUS).
        # Mutantlar 408 / 409 (bakım 33), 413 (S-M2T2-1 B), 414 (S-M2T2-2 B), 417 / 418 / 419 (S-DKM2T3-1 B), 420 (SK-64 SUS yok).
        i = a["islem"]
        c, tur = None, None
        if i in ("fatura_iptal", "iade", "fatura_duzenle"):
            f = self.faturalar.get(a.get("fatura"))
            if f:
                c, tur = f["cari"], i
        elif i in ("hareket_sil", "hareket_duzenle"):
            h = self.hareketler.get(a.get("hareket"))
            if h and h["tur"] == "borc":
                c, tur = h["cari"], ("borc_sil" if i == "hareket_sil" else "borc_duz")
            elif h and ((i == "hareket_sil" and h["tur"] == "odeme") or (i == "hareket_duzenle" and h["tur"] == "alacak")):
                c, tur = h["cari"], "sk64"
        elif i == "kart_sil":
            kt = self.kartlar.get(a.get("kart"))
            if kt:
                c, tur = kt["cari"], "kart_sil"
        if c is None or c not in once:
            return None
        SD = self._dkm_degersiz(c)
        B, B2 = once[c][1], self.bakiye(c)
        if SD <= 0 or B2 >= 0 or B2 >= B:
            return None
        if tur == "sk64":
            if self.mut == 420:
                return None
            return ("sus", c, "SK-64", "Değersiz Alacak yazılmış caride %s cariyi eksiye götürüyor (bakiye %d, Değersiz toplamı %d) — kararlar fatura / Borç Yaz / taksit kartı diyor; bu değişikliğin kabulü iki"
                    " okumalı — KULLANICIYA SORULMALI SK-64 (§46 Y34-3)" % ("Ödeme satırının (%s) silinmesi" % a["hareket"] if i == "hareket_sil" else "Alacak satırının (%s) tutarının artırılması" % a["hareket"], B2, SD))
        if self.mut == 413 and tur in ("fatura_iptal", "iade") and B2 + SD < 0:
            return None
        if ((tur == "iade" and self.mut == 408) or (tur == "fatura_iptal" and self.mut == 409) or (tur == "fatura_duzenle" and self.mut == 414)
                or (tur == "borc_sil" and self.mut == 417) or (tur == "borc_duz" and self.mut == 418) or (tur == "kart_sil" and self.mut == 419)):
            return None
        return ("ret", c, B2, SD)

    def degersiz_sil(self, a):
        """Bakım 33 (§45 Y33-2 (b)) dil eki: Değersiz Alacak satırının silinmesi (Silinenler'e) — bakiye ve kaydın kalanı geri gelir; S155 sarmalayıcısı aynen. `degersiz`: Değersiz adımının id'si."""
        x = self.kapaticilar.get(a.get("degersiz"))
        if not x or not x["aktif"] or x["tur"] != "degersiz":
            return ("ret", "YAYGIN", "silinecek etkin Değersiz Alacak satırı yok")
        if self.mut == 412:
            return "ok"  # mutant 412: silme Değersiz satırını kaldırmaz (silindikten sonra da ret)
        x["aktif"] = False
        x["silindi"] = True
        self._onbellek = {}
        return "ok"

    def supheli_sil(self, a):
        """Bakım 54 (§66 Y54-5) [İKİZ, KULLANICI 25.12.2026]: kendi Değersiz'i OLMAYAN kaydın silinmesi değerle — hiç alınmamış gibi (S-DKM2-3 alanı SUS AYNEN). Geri kalanı:
        Bakım 33 (§45 Y33-3) [KULLANICI S-DKM2-3 = C — BİLİNEN SINIR] dil eki: Şüpheli Alacak kaydının silinmesi. Kuralı kararlarda yok → adım HER durumda iki dünya SUS (bu dünya: kayıt ve kendi
        Değersiz satırları yok; karşılaştırma dünyası: adım yok). Susma kodu: carinin başka kaydında Değersiz varken silme o kaydın kalanını eksiye düşürecekse S-DKM2-3, yoksa kâhinin sınırı.
        Mutant 410: SUS yok (adım değerle kabul)."""
        ad = a.get("supheli")
        sp = self.supheliler.get(ad)
        if sp is None:
            return ("ret", "YAYGIN", "silinecek şüpheli kayıt yok")
        c = sp["cari"]
        if self.mut == 423:
            # mutant 423 (bakım 34 §46 Y34-8 (a)): carinin sonra yazılan kaydı silinirken İLK yazılan kaydı silinir
            ad = min((n_ for n_, s_ in self.supheliler.items() if s_["cari"] == c), key=lambda n_: self.supheliler[n_]["seq"])
            sp = self.supheliler[ad]
        baska = any(x["aktif"] and x["cari"] == c and x["tur"] == "degersiz" and x.get("supheli") != ad for x in self.kapaticilar.values())
        kendi54 = any(x["aktif"] and x["tur"] == "degersiz" and x.get("supheli") == ad for x in self.kapaticilar.values())
        del self.supheliler[ad]
        if self.k250 and not kendi54:
            self.supheliSilinen[ad] = sp
        for x in self.kapaticilar.values():
            if x["aktif"] and x["tur"] == "degersiz" and x.get("supheli") == ad:
                x["aktif"] = False
                x["silindi"] = True
        self._onbellek = {}
        bozulur = baska and any(v < 0 for v in self.supheli_durum(c).values())
        if self.mut != 410:
            if bozulur:
                ne = ("şüpheli kayıt %s silindi; carinin başka kaydında Değersiz Alacak var ve silinen kayıttan düşen alacak satırları o kayda düşüp kalanını eksiye indiriyor — BİLİNEN SINIR (kullanıcı kararı"
                      " S-DKM2-3 = C) S-DKM2-3 (§45 Y33-3)" % ad)
                self.sus_dkm.append((a["id"], c, "S-DKM2-3", ne))
            elif self.k250 and not kendi54:
                self._ok_etiket[a["id"]] = ("KULLANICI", "§66 Y54-5: silinen şüpheli kaydı hiç alınmamış gibi olur")
                return "ok"
            else:
                self.sus_dkm.append((a["id"], c, "Y33-3", "şüpheli kayıt %s silindi — kâhinin sınırı: şüpheli kaydın silinmesinin kuralı kararlarda yok (§45 Y33-3)" % ad))
            self._iz15[c].add("dkm3sus")
        return "ok"

    def supheli_geri_yukle(self, a):
        """§66 Y54-5 [İKİZ] dil eki: Silinenler'den geri yüklenen şüpheli kaydı aynı gün ve aynı yazım sırasıyla döner (silinmemiş gibi). Mutant 547: yazım sırası yenilenir."""
        sp = self.supheliSilinen.pop(a["supheli"], None)
        if sp is None:
            return ("ret", "YAYGIN", "Silinenler'de bu şüpheli kayıt yok")
        if self.mut == 547:
            sp["seq"] = self.yeni_seq()
        self.supheliler[a["supheli"]] = sp
        self._onbellek = {}
        return "ok"

    def mahsup(self, a):
        """Bakım 33 (§45 Y33-5) dil eki: Mahsup Et — satış faturası `fatura` ile aynı carinin alış faturası `karsi` karşılıklı kapanır: satışa bağlı PARA DIŞI alacak (faturaya bağlı tahsilat gibi — bağlar önce,
        fazlası bağsız, Y32-4) + alışa bağlı PARA DIŞI ödeme (faturaya bağlı Ödeme gibi — S68 = A, Y32-4 borç tarafı). Bakiye ve Kasa DEĞİŞMEZ. Şüpheli kayıtlı caride iki dünya SUS (kâhinin sınırı)."""
        # bakım 34 (§46 Y34-8 (b)): `fatura` = formun açıldığı fatura — satış YA DA alış; `karsi` = karşı belge (aynı carinin öbür yönlü faturası). Hesap simetrik.
        sad, aad = a.get("fatura"), a.get("karsi")
        if (self.faturalar.get(sad) or {}).get("tur") == "alis":
            sad, aad = aad, sad
        F, K = self.faturalar.get(sad), self.faturalar.get(aad)
        if (not F or not K or F["tur"] != "satis" or K["tur"] != "alis" or F["durum"] != "kesildi" or K["durum"] != "kesildi" or F["cari"] != K["cari"] or F["taksitli"]
                or kurus(a["tutar"]) <= 0):
            return ("ret", "YAYGIN", "Mahsup Et: kesilmiş taksitsiz satış faturası ile aynı carinin kesilmiş alış faturası gerekir")
        c, x, t = F["cari"], kurus(a["tutar"]), a.get("tarih", self.bugun)
        if self.k250:
            # bakım 34 (§46 Y34-4) [KULLANICI S-KSEML-1 = A — 20:26 yetkisiyle öneri]: Mahsup Et yalnız iki faturanın ADIM ANINDAKİ açığına (bağlar + bağsızlar düşülmüş belge durumu —
            # satışta C13.4 tek kuyruk, alışta S68 = A borç tarafı; netleşmesiz). Aşarsa RET, neden "S-KSEML-1". Açık tanımsızsa iki dünya SUS (kâhinin sınırı). Mutantlar 421 (sınır yok), 422 (yalnız satış).
            self._onbellek = {}
            tanimsiz_ = bool(self.tyk250(c)["neden"]) or bool(self.belge_tanimsiz(c))
            b_ = self.belge250(c)  # kontroldeki `fatura:<ad>:acik` ile aynı hesap (belge durumu)
            aS, aA = b_.get(sad, 0), b_.get(aad, 0)
            self._onbellek = {}
            if tanimsiz_:
                self.sus_dkm.append((a["id"], c, "Y34-4", "Mahsup Et (%s ↔ %s) — faturaların açığı tanımsız (C13.4 (11)); sınırın uygulanışı bilinmiyor — kâhinin sınırı (§46 Y34-4)" % (sad, aad)))
            elif self.mut != 421 and (x > aS or (x > aA and self.mut != 422)):
                self._iz15[c].add("kseml")
                self.d("adim:%s:neden" % a["id"], "S-KSEML-1", "KULLANICI", "§46 Y34-4 S-KSEML-1 = A: Mahsup Et faturanın bağsız tahsilattan / ödemeden SONRA kalan açığını aşamaz (ret kümesi: tür + neden kodu)")
                return ("ret", "KULLANICI", "§46 Y34-4 [KULLANICI S-KSEML-1 = A]: Mahsup tutarı %d faturaların açığını aşıyor (satış %s açık %d · alış %s açık %d) — ret, hiçbir satır yazılmaz" % (x, sad, aS, aad, aA))
        self.tahsilatlar[a["id"] + ":a"] = {"cari": c, "tutar": x, "tarih": t, "seq": self.yeni_seq(), "fatura": sad, "kart": None, "aktif": True, "nakit": False, "mahsup": a["id"]}
        self.odemeler[a["id"] + ":b"] = {"cari": c, "tutar": x, "tarih": t, "seq": self.yeni_seq(), "fatura": aad, "aktif": True, "mahsup": a["id"]}
        self.mizanBilinir = False  # mahsup fişi (B 320 / A 120) bu kâhinde denetlenmez
        self._onbellek = {}
        if any(sp["cari"] == c for sp in self.supheliler.values()):
            self.sus_dkm.append((a["id"], c, "Y33-5", "şüpheli kayıtlı caride Mahsup Et — şüpheli payı (S168) kararlarda yok — kâhinin sınırı (§45 Y33-5)"))
        return "ok"

    def supheli_al(self, a):
        """KS7 (b) + PLAN §3.11b/2 + K1: Şüpheli Alacağa Al (B 128 / A 120) — cari bakiyesi DEĞİŞMEZ, kapatıcı DEĞİL. Tutar en çok carinin borç bakiyesi − zaten şüphelide olan."""
        if a["cari"] not in self.cariler:
            return ("ret", "PLAN")  # cari açılmadıysa (ör. açılışı reddedildi) kayıt yok — program 404; mutant koşularında da çökmeden ret
        acik = sum(v for v in self.supheli_durum(a["cari"]).values() if v > 0)
        if kurus(a["tutar"]) > self.bakiye(a["cari"]) - acik:
            return ("ret", "PLAN")
        self.supheliler[a["ad"]] = {"cari": a["cari"], "tutar": kurus(a["tutar"]), "tarih": a.get("tarih", self.bugun), "seq": self.yeni_seq()}
        self.mizanBilinir = False
        if self.k250:
            self.supheliler[a["ad"]]["borc68"] = self._sup_borc68(a["ad"])
        if self.k250 and self.mut != 367:
            self._m2_geriye(a)
        return "ok"

    # ───────────────────────── bakım 30 (2.5.1 M2, §42): Değersiz Alacak sınırı
    def _m2_gizle(self, satirlar):
        """Ölçüm için satırları geçici olarak yok sayar; eski durumları döner (_m2_goster geri koyar). satır: (tür, ad, kayıt) — t tahsilat, e evrak, h elle Alacak, x stok iadesi, d Değersiz."""
        eski = []
        for tur, ad, ref in satirlar:
            if tur == "e":
                eski.append((tur, ad, ref, ref["durum"], None))
                ref["durum"] = "silindi"
            else:
                h = self.hareketler.get(ad) if tur == "t" else None
                eski.append((tur, ad, ref, ref["aktif"], None if h is None else h["aktif"]))
                ref["aktif"] = False
                if h is not None:
                    h["aktif"] = False
        return eski

    def _m2_goster(self, eski):
        for tur, ad, ref, v, hv in reversed(eski):
            if tur == "e":
                ref["durum"] = v
            else:
                ref["aktif"] = v
                if hv is not None:
                    self.hareketler[ad]["aktif"] = hv

    def _m2_sonrakiler(self, cari, gun, seq, haric):
        """Y30-1 okuma (ii): satırın aynı günün sırasındaki yerinden SONRA gelen alacak satırları ve Değersiz'ler (gün sonra; aynı gün ve sonra yazılmış)."""
        def sonra(t, q):
            return t > gun or (t == gun and q > seq)
        out = []
        for tn, t in self.tahsilatlar.items():
            if t["aktif"] and t["cari"] == cari and tn not in haric and sonra(t["tarih"], t["seq"]):
                out.append(("t", tn, t))
        for en, e in self.evraklar.items():
            if e["cari"] == cari and en not in haric and e["durum"] not in ("silindi", "karsiliksiz") and sonra(e["tarih"], e["seq"]):
                out.append(("e", en, e))
        for hn, h in self.hareketler.items():
            if h["cari"] == cari and h["aktif"] and h["tur"] == "alacak" and sonra(h["tarih"], h["seq"]):
                out.append(("h", hn, h))
        for xn, x in self.kapaticilar.items():
            if x["aktif"] and x["cari"] == cari and x["tur"] in ("stok_iade", "degersiz") and sonra(x["tarih"], x["seq"]):
                out.append(("x", xn, x))
        return out

    def _m2_geriye(self, a):
        """Bakım 30 (§42 Y30-1) [KULLANICI S-M2-1 = B]: şüpheliye alma GÜNÜNDE, şüpheliye almadan ÖNCE yazılmış faturaya bağlı tahsilat / evrak (faturanın kendi evrakı hariç) aynı günün
        sırası gereği kayıttan sonra gelmiş sayılır ve S168 payı kadar düşer. Pay bu adımın anında ölçülür, satırın kendisi ve aynı gruptan ondan SONRA yazılmışlar yok sayılarak; iki okuma:
        (i) şüpheliye alma anında o ana kadar yazılmış her şeyle, (ii) aynı günün sırasındaki yerinde (kendisinden sonra gelen satırlar yok sayılarak). İkisi farklıysa SK-55 (iki okuma dünyası;
        bu dünya `_m2_okuma`). Payı tanımsızsa (SK-38 (a) / (b) / (c)) şüpheliye alma adımı iki dünya SUS (kabul / yok). Mutant 367: bu ölçüm yok; 375: SK-55 SUS yok."""
        cari = a["cari"]
        sp = self.supheliler[a["ad"]]
        gun, sq = sp["tarih"], sp["seq"]
        grup = []
        for tn, t in self.tahsilatlar.items():
            if t["aktif"] and t["cari"] == cari and t["fatura"] and t["tarih"] == gun and t["seq"] < sq:
                grup.append((t["seq"], "t", tn, t))
        for en, e in self.evraklar.items():
            if (e["cari"] == cari and e["fatura"] and not e.get("kendi") and e["durum"] not in ("silindi", "karsiliksiz") and e["tarih"] == gun
                    and e["seq"] < sq):
                grup.append((e["seq"], "e", en, e))
        grup.sort(key=lambda g: g[0])
        for i, (s_, tur, ad, ref) in enumerate(grup):
            if tur == "t" and self._s259_bagli(ad) and self.mut not in (540, 541):
                continue  # bakım 55 (§67 Y55-1) [S-258-59 = A]: önce yazılmış bağlı tahsilat bu kayda düşmez; önceki kayda düşen payı yazıldığı andaki gibi kalır (SK-55'in tahsilat kolu kalktı)
            eski_etkin = (0 if not ref.get("s168") else ref["s168"]) if (tur == "t" or "s168" in ref) else ref["tutar"]
            p = {}
            sus = None
            for okuma in ("i", "ii"):
                gizli = [(tur, ad, ref)] + [(g[1], g[2], g[3]) for g in grup[i + 1:]]
                if okuma == "ii":
                    adlar = {g[2] for g in grup[i:]}
                    gizli += self._m2_sonrakiler(cari, gun, s_, adlar)
                eski = self._m2_gizle(gizli)
                aid = "%s#%s#%s" % (a["id"], ad, okuma)
                self._onbellek = {}
                try:
                    pay = self._s168_pay(aid, cari, ref["fatura"], gun)
                finally:
                    self._m2_goster(eski)
                    self._onbellek = {}
                s168s = self._s168_sus.pop(aid, None)
                if s168s:
                    sus = sus or s168s
                p[okuma] = 0 if pay is None else self._s25_dusen(pay, ref["tutar"])
            if sus:
                self.sus_s145.append((a["id"], cari, sus[1], "S-M2-1 (§42 Y30-1): " + sus[2]))
                self._iz15[cari].add("m2sus")
                ref["s168"] = 0
                continue
            if p["i"] != p["ii"] and self.mut != 375:
                self.sus_m2.append((a["id"], cari, ad, p["i"], p["ii"]))
                self._iz15[cari].add("sk55")
            ref["s168"] = p[self._m2_okuma] if p["i"] != p["ii"] else p["ii"]
            if ref["s168"] != eski_etkin:
                self._iz15[cari].add("m2geri")

    def _m2_zaman(self, cari, ek=None, bagli_gizle=None, bagsiz_gizle=None, deg_gizle=None):
        """Bakım 30 (§42 Y30-2 / Y30-3): ŞÜPHELİ KALAN zaman çizelgesi (§8 sırası — `_supheli_olaylar`) kayıt başına SONDAKİ kalan; düşüş en eski kayıttan, kaydın o anki kalanıyla
        sınırlı (eksiye inmiş kayda düşmez), Değersiz sınırsız (kalan eksiye inebilir — değişmezin bozulduğu yer). ek = (kayıt, tarih, tutar): eklenecek Değersiz (o günün Değersiz'lerinin
        sonunda). *_gizle(tarih) → True: o satır yok sayılır (bağlı = faturaya bağlı tahsilat / evrak)."""
        olay = list(self._supheli_olaylar(cari))
        if ek is not None:
            olay.append((ek[1], 2, self.seq + 1, "deg", ek[0], ek[2]))
            olay.sort(key=lambda o: (o[0], o[1], o[2]))
        kalan, sira = {}, []
        for tarih, _sinif, _seq, tur, ad, tutar in olay:
            if tur == "al":
                kalan.setdefault(ad, tutar)
                sira.append(ad)
                continue
            if tur == "deg":
                if deg_gizle is not None and deg_gizle(tarih):
                    continue
                kalan[ad] = kalan.get(ad, self.supheliler[ad]["tutar"]) - tutar
                continue
            bagli = ad[0] in ("t", "e") and bool(ad[2]) and (ad[0] == "e" or ad[2] in self.faturalar)
            if bagli and bagli_gizle is not None and bagli_gizle(tarih):
                continue
            if not bagli and bagsiz_gizle is not None and bagsiz_gizle(tarih):
                continue
            eski54 = False
            for n in sira:
                if self._s258_atla(ad, n) and not (eski54 and self.mut == 549):
                    continue
                d = min(max(0, kalan[n]), tutar)
                kalan[n] -= d
                tutar -= d
                eski54 = eski54 or d > 0
                if not tutar:
                    break
        for n, sp in self.supheliler.items():
            if sp["cari"] == cari:
                kalan.setdefault(n, sp["tutar"])
        return kalan

    def _m2_sinir(self, supheli, D):
        """Bakım 30 (§42 Y30-2 / Y30-3) [KULLANICI S264 = A, S269 = A, S270 = A, S-M2-1 = B]: S kaydına D tarihiyle yazılabilecek en büyük Değersiz.
        F = zaman çizelgesinde D gününe ve SONRASINA ait faturaya bağlı satırlar çıkarılmış hâlde S'nin sondaki kalanı (D'den önceki günlerin bağlı payı, bütün bağsız satırlar ve bütün
        Değersiz satırları düşülmüş). Denetim (S270 değişmezi): X eklenince carinin her kaydının sondaki kalanı (bağlı satırlar dahil, bütün tarihler) eksiye inmez (önceden eksiyse daha
        da inmez) ve bakiye − X ≥ 0. Sınır = denetimi sağlayan en büyük X ≤ F (X büyüdükçe denetim yalnız bozulur — ikili arama, kuruş). Mutantlar 368–373."""
        sp = self.supheliler[supheli]
        cari = sp["cari"]
        if self.mut == 370:
            bg = lambda t: True  # noqa: E731 — mutant 370: önceki günlerin bağlı payı da düşülmez
        elif self.mut == 371:
            bg = lambda t: t > D  # noqa: E731 — mutant 371: D gününün bağlı payı düşülür
        else:
            bg = lambda t: t >= D  # noqa: E731
        F = max(0, self._m2_zaman(cari, bagli_gizle=bg, bagsiz_gizle=(lambda t: t > D) if self.mut == 368 else None,
                                  deg_gizle=(lambda t: t > D) if self.mut == 369 else None).get(supheli, 0))
        if self.mut == 372:
            return F
        B = self.bakiye(cari)
        z0 = self._m2_zaman(cari)

        def uygun(X):
            z = self._m2_zaman(cari, ek=(supheli, D, X), bagli_gizle=(lambda t: True) if self.mut == 370 else None)
            if any(v < min(0, z0.get(n, 0)) for n, v in z.items()):
                return False
            return self.mut == 373 or B - X >= 0
        if uygun(F):
            return F
        if not uygun(0):
            return 0
        lo, hi = 0, F
        while hi - lo > 1:
            mid = (lo + hi) // 2
            if uygun(mid):
                lo = mid
            else:
                hi = mid
        return lo

    def _avans_kalemleri250(self, cari):
        """Bakım 15 (§26 Y15-2) [KULLANICI S136 A + S96 A]: carinin netleşmemiş verilen avans kalemleri (tek taraflı kuyruğun borç tarafı artanı) — [(ad, gün, yazım, tutar)]; ad "avans:<ödeme>"
        (Ödeme — `takvim | vadeTakip | projeksiyon:hareket:<ödeme>` kalemi) ya da "avans:ciro:<evrak>" (ciro — kalem kimliği yok, SK-7). Vade = belge günü = ödeme günü (S96)."""
        self.kuyruk_borc(cari)
        top = {}
        for d, x, havuz, ad in self._onbellek[("b250", cari)]:
            if havuz != "o" or x <= 0:
                continue
            if ad.startswith("ciro:"):
                e = self.evraklar[ad[5:]]
                anah, s_ = "avans:" + ad, e.get("ciroSeq", e["seq"])
            else:
                on = ad.split(":", 1)[1] if ad.startswith(("bagfazla:", "gerifazla:")) else ad
                anah, s_ = "avans:" + on, self.odemeler[on]["seq"]
            g = top.setdefault(anah, [d, s_, 0])
            g[2] += x
        return [(ad, d, s_, x) for ad, (d, s_, x) in sorted(top.items())]

    def s130(self, cari):
        """Bakım 14 (§25 Y14-1 … Y14-8) [KULLANICI S130 A] + bakım 15 (§26 Y15-1 … Y15-3) [KULLANICI S136 A]: Şüpheli Alacağa alınmış, henüz Değersiz yazılmamış ve tahsil edilmemiş tutar R
        (şüpheli kayıtlarının KALANLARI — ŞÜPHELİ KALAN) carinin BÜTÜN 'Tahsil Edilecek' kalemlerinden — türüne bakmadan: taksitsiz fatura, elle Borç, Açılış, stok, karşılıksız, kart taksitleri,
        taksitli faturanın taksitleri, verilen avans (S136) — tek yükümlülük kuyruğunun sırasıyla (vade → belge → yazım — Y14-2), en eskiden, birikimli düşer. Bakiye, Kalan, fatura açığı, kart
        göstergeleri DEĞİŞMEZ. Dönüş {R, gorunen {kalem: görünen tutar} | None (SUS), neden, iz ("yok" | "sifir" | "alan" | "sus")}; verilen avans kalemi "avans:<ödeme>" / "avans:ciro:<evrak>".
        SUS: şüpheliden düşen FATURAYA bağlı çek / iade faturası / elle Alacak (S138 = C — BİLİNEN SINIR), şüpheliden düşen Taksit Tahsilatı (SK-30), iki zaman okuması (O1 kontrol anı ↔ O2
        şüphelinin günü — Y14-5) ayrışıyor (S137 = C — BİLİNEN SINIR; avanslı caride "bütün kalemler ve avans şüpheliden önce doğdu" ilkesiyle), avanslı caride iade kalemi (kâhinin sınırı).
        Mutantlar: 280 (S130 B — düşmez), 281 (en yeniden), 282 (orantılı), 283 (bakiye de düşer — kontrol), 284 (Değersiz düşülmez), 285 (belge tarihi sırası), 286 (S136 B: taksitler ve avans
        düşmez), 287 (S136 yarım: avans düşmez)."""
        a = ("s130", cari)
        if a in self._onbellek:
            return self._onbellek[a]
        v = {"R": 0, "gorunen": None, "neden": None, "iz": "yok"}
        self._onbellek[a] = v
        if not self.k250 or not any(sp["cari"] == cari for sp in self.supheliler.values()):
            return v
        t = self.tyk250(cari)
        if t["neden"]:
            return v
        kalan, dusen, deg = self._supheli_hesap(cari)
        R = sum(max(0, x) for x in kalan.values())
        if self.mut == 284:
            R += sum(deg.values())  # mutant 284: Değersiz yazılan kısım R'den düşülmez (Değersiz sonrası kalemler bir kez daha düşer)
        kuy = dict(t["kuyruk"])
        nler = [ad for ad, k in t["kalemler"].items() if k["tur"] == "n"]
        anah = {ad: self._anahtar250(t["kalemler"][ad]["v"], t["kalemler"][ad]["d"], t["kalemler"][ad]["s"]) for ad in nler}
        belge = {ad: (t["kalemler"][ad]["d"], t["kalemler"][ad]["s"]) for ad in nler}
        avans = self._avans_kalemleri250(cari)
        for ad, d, s_, x in avans:
            kuy[ad] = x
            anah[ad] = self._anahtar250(d, d, (s_, 0))
            belge[ad] = (d, (s_, 0))
        tum = nler + [x[0] for x in avans]
        v["R"] = R
        if R <= 0:
            v["gorunen"], v["iz"] = {ad: kuy.get(ad, 0) for ad in tum}, "sifir"
            return v
        bagli_f = sorted("%s:%s" % (k_[0], k_[1]) for k_ in dusen if k_[0] in ("h", "i") or (k_[0] in ("t", "e") and k_[2] and k_[2] in self.faturalar))
        if bagli_f:
            v["neden"], v["iz"] = ("şüpheliden düşen faturaya bağlı ödeme / iade faturası / elle Alacak (%s) — düşüşün kalemlere etkisi iki okumalı — BİLİNEN SINIR (kullanıcı kararı S138 = C) S138"
                                   " (§26 Y15-11; SK-28 (b))" % ",".join(bagli_f)), "sus"
            self._iz15[cari].add("s138")
            return v
        bagli_k = sorted("t:%s" % k_[1] for k_ in dusen if k_[0] == "t" and k_[2] and k_[2] not in self.faturalar)
        if bagli_k:
            v["neden"], v["iz"] = ("şüpheliden düşen Taksit Tahsilatı (%s) taksitini bağla da kapatıyor — şüpheli tutarın düşüşü değişir mi (S138 ailesi; karar 'faturaya bağlı' diyor) — "
                                   "BİLİNEN SINIR (kullanıcı kararı S156 = C) S156 (§27 Y16-10; SK-30) (§26 Y15-3)" % ",".join(bagli_k)), "sus"
            self._iz15[cari].add("sk30")
            return v
        sira = sorted(tum, key=lambda ad: anah[ad])
        if avans:
            if self._iade_kalemleri(cari):
                v["neden"], v["iz"] = ("verilen avans + iade kalemi — avansın tutarı zaman içinde değişir, şüpheliye alınan %d'in kalemlere düşüşü bu kâhinde kurulmadı (kâhinin sınırı — §26 Y15-2)" % R), "sus"
                return v
            ilk = min((sp["tarih"], (sp["seq"], 0)) for sp in self.supheliler.values() if sp["cari"] == cari)
            sonra = sorted(ad for ad in tum if belge[ad] >= ilk)
            if sonra:
                v["neden"], v["iz"] = ("verilen avanslı caride şüpheli kaydından sonra doğan kalem / avans (%s) — 'kontrol anı' ile 'şüphelinin günü' okuması ayrışabilir — BİLİNEN SINIR (kullanıcı kararı"
                                       " S137 = C) S137 (§26 Y15-2 / Y15-10)" % ",".join(sonra)), "sus"
                self._iz15[cari].add("s137")
                return v

        def dagit(sira_, R_):
            g, kalan_r = {ad: kuy.get(ad, 0) for ad in tum}, R_
            for ad in sira_:
                x = min(kuy.get(ad, 0), kalan_r)
                g[ad] = kuy.get(ad, 0) - x
                kalan_r -= x
            return g

        o1 = dagit(sira, R)
        if not avans:
            # O2 (Y14-5): Şüpheli Alacağa Al kendi gününde (bağsız kapatıcı gibi); şüpheliden düşen alacak satırları ve Değersiz kalemleri ayrıca kapatmaz — kart tüketimi / S101 ana hesapla aynı (Y15-2)
            ekle = [{"ad": "sup:" + n, "d": sp["tarih"], "s": (sp["seq"], 0), "tutar": sp["tutar"], "havuz": "d"} for n, sp in self.supheliler.items() if sp["cari"] == cari]
            cikar = {"kap:" + xn for xn, x in self.kapaticilar.items() if x["aktif"] and x["cari"] == cari and x["tur"] == "degersiz"}
            azalt = {}
            for k_, x in dusen.items():
                ad_ = {"t": k_[1], "e": "evrak:" + k_[1], "x": "kap:" + k_[1]}[k_[0]]
                azalt[ad_] = azalt.get(ad_, 0) + x
            G, _, _, nB, _, _ = self._geri_odemeler(cari)
            r2 = self._alacak_hesap250(cari, G, nB, s130_mod={"ekle": ekle, "cikar": cikar, "azalt": azalt})
            o2 = {ad: r2["son"]["kuyruk"].get(ad, 0) for ad in nler}
            o1_ = {ad: o1[ad] for ad in nler}
            if o1_ != o2 or r2["neden"]:
                fark = sorted(k_ for k_ in o1_ if o1_[k_] != o2[k_])
                v["neden"], v["iz"] = ("Şüpheli Alacağa alınan tutarın düştüğü kalemler 'kontrol anı' ile 'şüphelinin günü' okumasında ayrışıyor (%s ↔ %s) — şüpheliden sonra doğan kalem / ödeme"
                                       " — BİLİNEN SINIR (kullanıcı kararı S137 = C) S137 (§26 Y15-10; SK-28 (a))" % (", ".join("%s %d" % (k_, o1_[k_]) for k_ in fark) or "tanımsız",
                                                                                                          ", ".join("%s %d" % (k_, o2[k_]) for k_ in fark) or "; ".join(sorted(r2["neden"])))), "sus"
                self._iz15[cari].add("s137")
                return v
        kartli = {ad for ad in nler if t["kalemler"][ad].get("kart")}
        if kartli or avans:
            self._iz15[cari].add("s136")
        if self.mut == 280:
            g = {ad: kuy.get(ad, 0) for ad in tum}  # mutant 280 (S130 B): kalemler düşmez
        elif self.mut == 281:
            g = dagit(list(reversed(sira)), R)  # mutant 281: en yeniden
        elif self.mut == 285:
            g = dagit(sorted(tum, key=lambda ad: (belge[ad][0], belge[ad][1])), R)  # mutant 285: belge (hareket) tarihi sırası
        elif self.mut == 282:
            top = sum(kuy.get(ad, 0) for ad in tum)  # mutant 282: orantılı
            g = {ad: kuy.get(ad, 0) - (min(R, top) * kuy.get(ad, 0) // top if top else 0) for ad in tum}
        elif self.mut == 286:
            g = dagit([ad for ad in sira if ad not in kartli and not ad.startswith("avans:")], R)  # mutant 286 (S136 B): taksitler ve avans kendi tutarıyla kalır
        elif self.mut == 287:
            g = dagit([ad for ad in sira if not ad.startswith("avans:")], R)  # mutant 287 (S136 yarım): avans kalemi düşmez
        else:
            g = o1
        v["gorunen"], v["iz"] = g, "alan"
        return v

    def supheli_kalan(self, ad):
        sp = self.supheliler.get(ad)
        return None if sp is None else self.supheli_durum(sp["cari"]).get(ad, 0)

    def _acik78(self, en):
        """Evrakın bağlı olduğu faturanın, evrak hariç açığı."""
        e = self.evraklar[en]
        ad = e["fatura"]
        baska = sum(t["tutar"] for t in self.tahsilatlar.values() if t["aktif"] and t.get("fatura") == ad and t["tarih"] <= e["tarih"])
        baska += sum(x["tutar"] for n, x in self.evraklar.items() if n != en and x.get("fatura") == ad and x["durum"] not in ("silindi", "karsiliksiz") and x["tarih"] <= e["tarih"])
        baska += sum(f["tutar"] for f in self.faturalar.values() if f["tur"] == "iade" and f["durum"] == "kesildi" and f["asil"] == ad and f["tarih"] <= e["tarih"])
        return max(0, self.faturalar[ad]["tutar"] - baska)

    def degersiz(self, a):
        """KS7 (b) + PLAN §3.11b/3 + K7: Değersiz Alacak Yaz — "cari bakiyesi o tutar kadar kapanır"; bağsız kapatıcı (en eskiden). Tutar ≤ kaydın KALAN şüpheli tutarı (girildiği
        andaki kalan: düşen tahsilatlardan sonra) — aşarsa ret `doubtful-writeoff-exceeds`; kalan 0 (tamamı tahsil / değersiz) → ret `doubtful-closed`; tarih kayıttan önce olamaz."""
        sp = self.supheliler.get(a["supheli"])
        if sp is None or a.get("tarih", self.bugun) < sp["tarih"]:
            return ("ret", "PLAN")
        kalan = self.supheli_kalan(a["supheli"])
        if self.k250:
            # bakım 30 (§42 Y30-2 … Y30-4) [KULLANICI S264 = A, S269 = A, S270 = A, S-M2-1 = B]: sınır tarihe bağlı ('tarih → sınır'); 'kayıt kapalı' denetimi sınırdan SONRA (S269 — mutant 374: önce)
            X, D = kurus(a["tutar"]), a.get("tarih", self.bugun)
            sinir = 0 if (self.mut == 374 and kalan <= 0) else self._m2_sinir(a["supheli"], D)
            eski_kod = None if not (kalan <= 0 or X > kalan) else ("doubtful-closed" if kalan <= 0 else "doubtful-writeoff-exceeds")
            yeni_kod = None if not (sinir <= 0 or X > sinir) else ("doubtful-closed" if sinir <= 0 else "doubtful-writeoff-exceeds")
            et = "PLAN" if eski_kod == yeni_kod else "KULLANICI"
            if et == "KULLANICI":
                self._iz15[sp["cari"]].add("m2deg")
            # bakım 56 (§68 Y56-22) [KULLANICI S-258-78 = A, "böyle kalır"]: şüpheliye alındığı gün, faturasının kalanından büyük bağlı çek / senet varsa ertesi günden yazılabilecek tutar iki okumalı
            fazla78 = sum(max(0, e["tutar"] - self._acik78(en)) for en, e in self.evraklar.items() if e["cari"] == sp["cari"] and e.get("fatura") and e["durum"] not in ("silindi", "karsiliksiz")
                          and e["tarih"] == sp["tarih"])
            if fazla78 and D > sp["tarih"] and sinir - fazla78 < X <= sp["tutar"] and self.mut != 569:
                self.sus78.append((a["id"], sp["cari"]))
            if yeni_kod:
                self.d("adim:%s:kod" % a["id"], yeni_kod, et, "§42 Y30-2 / Y30-3 / Y30-4 (S264 / S269 / S270 / S-M2-1): Değersiz ≤ sınır(kayıt, tarih) = %d; sınır 0 → kayıt kapalı" % sinir)
                return ("ret", et)
            r = self._kapatici(dict(a, cari=sp["cari"]), "degersiz")
            self.kapaticilar[a["id"]]["supheli"] = a["supheli"]
            self._degersiz68(a["id"], a["supheli"])
            if et == "KULLANICI":
                self._ok_etiket[a["id"]] = ("KULLANICI", "§42 Y30-2 / Y30-3 (S264 / S269 / S270 / S-M2-1): Değersiz ≤ sınır(kayıt, tarih) = %d — kabul" % sinir)
            return r
        if kalan <= 0 or kurus(a["tutar"]) > kalan:
            kod = "doubtful-closed" if kalan <= 0 else "doubtful-writeoff-exceeds"
            self.d("adim:%s:kod" % a["id"], kod, "PLAN", "§3.11b/3 + K7: değersiz tutarı ≤ kalan şüpheli (kalan = alınan − şüpheliden düşen tahsilatlar − değersiz); kalan 0 → kayıt kapalı")
            return ("ret", "PLAN")
        r = self._kapatici(dict(a, cari=sp["cari"]), "degersiz")
        self.kapaticilar[a["id"]]["supheli"] = a["supheli"]
        return r

    def cari_kalem_odendi(self, a):
        """K6.3 [BAŞ MİMAR]: cari kaleminde "Ödendi Say" YOK — settle yalnız `due|` kalemini tanır; cari kalemi para kaydıyla kapanır → ret, kalem durur. Mutant 87."""
        if self.mut == 87:
            h = self.hareketler.get(a["hareket"])
            if h:
                h["odendiSay"] = True
            return "ok"
        return ("ret", "BAŞ MİMAR")

    def sunucu_yeniden(self, a):
        """/3: program kapanıp aynı veriyle yeniden açılır; anahtarlar (config.legacyCasePayments / legacyTableTransfer) adımdakiler (verilmeyen KAPALI)."""
        if self.kural != "2.4.4":
            self.anahtar = {"legacyCasePayments": False, "legacyTableTransfer": False, "legacyTableDues": False}
            self.anahtar.update({k: bool(v) for k, v in (a.get("anahtar") or {}).items()})
        if self.mut == 319 and getattr(self, "kilit", "") and not getattr(self, "_m319_gecis", ""):
            self._m319_gecis = self.kilit  # mutant 319 (bakım 21): yeniden açılıştaki kilit geçiş günü sayılır (doğrusu: geçiş yalnız güncellemede — §32 Y21-2 (ii))
        return "ok"

    def yedek_al(self, a):
        """/3 K6.4: yerel yedek — o anki bütün durum."""
        import copy
        self.yedekler[a["ad"]] = copy.deepcopy({k: v for k, v in self.__dict__.items() if k not in ("s", "d68", "_s68", "out", "belirsiz", "yedekler", "mut", "kural", "k246", "v3", "anahtar", "seq", "kullanicilar", "_onbellek", "_artik", "_iz", "k249", "c1_izlenen", "fatura_sil_izlenen", "_ok_etiket", "k250", "sus_kart", "sus_s145", "sus_k51", "_iz15", "sus_kapali", "sus_duz", "sus_m2", "_m2_okuma", "_m2_alt", "sus_dkm", "sus_y39", "_y39_don", "sus_k42", "_y53_alt")})
        return "ok"

    def yedek_geri_yukle(self, a):
        """/3 K6.4: yedekten geri yükleme — durum yedekteki gibi; Vade / Beklenen Ödeme Tarihi taşınır (mutant 103: boş gelir)."""
        import copy
        y = copy.deepcopy(self.yedekler[a["yedek"]])
        self.__dict__.update(y)
        self._onbellek = {}
        if self.mut == 103:
            for h in self.hareketler.values():
                if h["tur"] in ("acilis", "borc", "alacak"):
                    h["vade"], h["beklenen"] = "", ""
        return "ok"

    @staticmethod
    def _ay_ekle(iso, n):
        import calendar
        import datetime
        d = datetime.date.fromisoformat(iso)
        y, m = divmod(d.month - 1 + n, 12)
        y, m = d.year + y, m + 1
        return datetime.date(y, m, min(d.day, calendar.monthrange(y, m)[1])).isoformat()

    def kart_ac(self, a):
        """2.4.6 dil eki: Taksitler'den "Carinin Mevcut Borcunu Taksitlendir" kartı (POST /plans {…, coversBalance: true}; test çağrı satırları). Kart yeni borç YAZMAZ (K6.5 /
        v2.0.23: kapsanan borç kartın taksitleriyle bir kez). Taksitler [YAYGIN — "otomatik" bölüm]: eşit tutar (artık kuruş sonda), ilk vadeden ayda bir."""
        n, T = int(a.get("taksit", 1)), kurus(a["tutar"])
        if T == 0:
            # 2.4.9 dil eki (C1.5 S2 A): tutarı sıfır kart — "Taksit kurulmadı" (kalemsiz, toplam 0; gövde yalnız toplam, mevcut borç kartı değil)
            self.kartlar[a["ad"]] = {"cari": a["cari"], "toplam": 0, "mevcut": False, "tasinan": [], "aktar": None, "aktif": True, "items": [], "api": True}
            if self.k250:
                self.kartlar[a["ad"]].update(tarih=a.get("tarih", self.bugun), seq=self.yeni_seq())
            return "ok"
        pay = [T // n] * n
        pay[-1] += T - sum(pay)
        bos68 = a.get("taksitler") == []  # bakım 56 (§68) dil eki: kart açılırken taksiti yazılmadı — tutarın tamamı bölünmemiş
        items = [] if a.get("taksitler") or bos68 else [(self._ay_ekle(a["ilkVade"], i), pay[i]) for i in range(n)]
        if a.get("taksitler"):
            items = [(v_, kurus(x_)) for v_, x_ in a["taksitler"]]  # bakım 55 (§67) dil eki: elle verilen taksitler (vade, tutar)
            if sum(x_ for _v, x_ in items) != kurus(a.get("taksitli") or a["tutar"]):
                raise SystemExit("kart_ac %s: taksitler toplamı taksitli tutara eşit değil (senaryo hatası)" % a["id"])
        kucuk54 = kurus(a["taksitli"]) if (self.k250 and a.get("taksitli") is not None) else T
        if kucuk54 < T:
            items = (items if a.get("taksitler") or bos68 else self._esit_taksit(kucuk54, n, a["ilkVade"])) if kucuk54 > 0 else []  # bakım 54 (§66 Y54-6): yalnız `taksitli` kadarı taksitlere bölünür; kalanı aşağıda _p54_yerlestir
        kapali163 = []
        if self.k250 and a.get("mevcut", True) and not a.get("_satis_kart") and a["cari"] in self.cariler:
            # bakım 17 (§28 Y17-6) [KULLANICI S163 = C — BİLİNEN SINIR]: kart adımı anında carinin TAMAMEN kapanmış (tek kuyruk kalanı 0, bir kartın içine alınmamış) elle borçları (elle Borç /
            # borçlu Açılış) — S120 kartında açık kalem dağılımı susar (kontrol). Yalnız iz; kartın kendi hesabını değiştirmez.
            self._onbellek = {}
            t_ = self.tyk250(a["cari"])
            tuk_ = defaultdict(int)
            for tk_ in (t_.get("tuketilen") or {}).values():
                for k_, v_ in tk_.items():
                    tuk_[k_] += v_
            kapali163 = sorted(hn for hn, h in self.hareketler.items()
                               if h["cari"] == a["cari"] and h["aktif"] and (h["tur"] == "borc" or (h["tur"] == "acilis" and h.get("yon") == "borc")) and h["tutar"] > 0
                               and hn in t_["kalemler"] and t_["kuyruk"].get(hn, 0) == 0 and not tuk_.get(hn))
            self._onbellek = {}
        self.kartlar[a["ad"]] = {"cari": a["cari"], "toplam": T, "mevcut": a.get("mevcut", True), "tasinan": [], "aktar": None, "aktif": True,
                                 "items": items, "api": True}
        if kapali163:
            self.kartlar[a["ad"]]["_s163"] = kapali163
        if self.k250:
            self.kartlar[a["ad"]].update(tarih=a.get("tarih", self.bugun), seq=self.yeni_seq())  # C13.4 (6): kartın kuyruk tarihi
        if kucuk54 < T:
            self._p54_yerlestir(a["ad"], T - kucuk54)
        elif self.k250 and self.kartlar[a["ad"]]["mevcut"] and not a.get("_satis_kart"):
            self.kartlar[a["ad"]]["ic54"] = self._ic54(a["ad"])  # bakım 54 (§66 Y54-10): kartın açılırken içine aldığı kalemler
        if self.k250 and self.kartlar[a["ad"]]["mevcut"] and not a.get("_satis_kart") and self.mut != 251:
            # bakım 7 (§19 Y7-3) [BAŞ MİMAR KARARI 10.11 — G2 (b); mevcut kural]: elle "Carinin Mevcut Borcunu Taksitlendir" kartı taksitlendirilebilecek borçtan büyükse ya da borç
            # yoksa REDDEDİLİR (kart oluşmaz). İki okuma (kalem / bakiye); kararları ayrışırsa SUS (SK-18 — kos() iki dünyayı karşılaştırır). Mutantlar 251 (ret yok), 253 / 254 (sınır).
            T_ = T + 1 if self.mut == 253 else (T - 1 if self.mut == 254 else T)
            ok_k, ok_b = self._g2b_okumalar(a["ad"], T_)
            if self.mut in (516, 518) and ok_b:
                ok_k = True  # mutantın sınırı kabul ediyorsa kart açılır (SUS değil)
            if ok_b is False:
                ok_k = False  # bakım 50 (§62 Y50-6): sınır = bakiye − bütün kartların gösterilen Kalan'ı; aşan kart ALINMAZ (SK-18'in bu yarısı kalktı)
            if self.mut == 402:
                # mutant 402 (SK-57 B — 900'e kadar): kalem okuması öbür kartın açık taksitlerini de sayar ve karar odur (iki okuma karşılaştırılmaz)
                self._m402 = True
                ok_k, _ob = self._g2b_okumalar(a["ad"], T_)
                self._m402 = False
                ok_b = ok_k
            if self.mut == 387:
                # mutant 387 (bakım 31, S-C5C-4 B): sınır öbür kartların KENDİ hesabından — bakiye − Σ (kart tutarı − kartın kendi tahsilatları)
                kendi = sum(max(0, x["toplam"] - sum(t["tutar"] for t in x["tasinan"]) - x.get("parca", 0))
                            for n_, x in self.kartlar.items() if n_ != a["ad"] and x["aktif"] and x["cari"] == a["cari"])
                ok_k = ok_b = T_ <= self.bakiye(a["cari"]) - kendi
            if ok_b is None or ok_k != ok_b:
                self.sus_kart.append((a["id"], a["ad"], a["cari"], ok_k, ok_b))
            elif not ok_k:
                del self.kartlar[a["ad"]]
                self._onbellek = {}
                return ("ret", "BAŞ MİMAR", "C19 Y7-3 (G2 (b), BAŞ MİMAR KARARI 10.11): elle Mevcut Borç kartı taksitlendirilebilecek borçtan büyük ya da taksitlendirilecek borç yok — ret, kart oluşmaz")
        return "ok"

    # ───────────────────────── bakım 54 (2.5.8, KARARLAR.md §66): kısmen bölünmüş kart, silinen işin kartı
    def _ic54(self, no):
        """Kartın açıldığı anda içine aldığı kalemler {kalem: tutar} (kuyruk tanımsızsa None). Durumu değiştirmez."""
        self._onbellek = {}
        t = self.tyk250(self.kartlar[no]["cari"])
        self._onbellek = {}
        return None if t["neden"] else dict((t.get("tuketilen") or {}).get(no) or {})

    def _p54_yerlestir(self, no, P):
        """§66 Y54-6 [KULLANICI S-258-10 = A, S-258-14 = A; ortak ölçü]: kartın taksitlere bölünmemiş kısmı P, taşıdığı borcun KENDİ vadesinde tek bir taksitmiş gibi kartın kalemidir ("yeni borç"
        kartında kartın günü). Kart birden çok borcu taşıyorsa P'nin hangi borçta durduğu yazılı değil → SUS (kâhinin sınırı). Mutant 543: en son vadeli."""
        kt = self.kartlar[no]
        taksitler = list(kt["items"])
        kt["items"] = [(kt["tarih"], P)] + taksitler
        vade = kt["tarih"]
        if kt["mevcut"]:
            kt["ic54"] = ic = self._ic54(no)
            if ic and len(ic) == 1:
                self._onbellek = {}
                vade = self.tyk250(kt["cari"])["kalemler"][next(iter(ic))]["v"]
                self._onbellek = {}
            else:
                kt["_p54sus"] = "kısmen bölünmüş kart %s birden çok borcu (ya da kâhinin kuramadığı bir borcu) taşıyor — bölünmemiş kısmın vadesi yazılı değil — kâhinin sınırı (§66 Y54-6)" % no
        if self.mut == 543:
            vade = "9999-12-31"
        yer = sum(1 for v_, _t in taksitler if v_ < vade)
        kt["items"] = taksitler[:yer] + [(vade, P)] + taksitler[yer:]
        kt["p54"] = yer

    @staticmethod
    def _tk_ad(kt, i):
        """Kart kaleminin anahtar adı: "taksit<n>" ya da (bakım 54) bölünmemiş kısım için "bolunmemis"."""
        p = kt.get("p54")
        return "taksit%d" % (i + 1) if p is None or i < p else "bolunmemis" if i == p else "taksit%d" % i

    def taksit_azalt(self, a):
        """§66 Y54-7 [KULLANICI S-258-14 = A, ikinci satır] dil eki: taksitli faturanın kendi kartında SON taksitler silinir / küçültülür; taksitlerin toplamı `taksitli` olur, eksik kısım
        faturanın gününde vadeli tek kalem olarak kartta kalır (`_taksit_plani`)."""
        f = self.faturalar.get(a["fatura"])
        if not f or f["durum"] != "kesildi" or not f["taksitli"] or f.get("p54kes") or f.get("kucul"):
            raise SystemExit("taksit_azalt yalnız dokunulmamış taksitli fatura (senaryo kurmaz): %s" % a["fatura"])
        f["p54kes"] = f["tutar"] - kurus(a["taksitli"])
        return "ok"

    def _is54(self, hn, sil):
        """§66 Y54-10 [BAŞ MİMAR YORUMU, girdi §3 "silinen iş"]: elle borç silinince, açılırken YALNIZ o borcu içine almış Mevcut Borç kartı kapanır (Kalan 0; öbür kartlar aynı); borç geri yüklenince
        kart silinmemiş gibi döner. Kartın kalemlerine para / iade gelmişse kural yazılı değil → carinin kuyruğu SUS. Mutant 545: kart kapanmaz."""
        h = self.hareketler[hn]
        if not self.k250 or h["tur"] != "borc":
            return
        for no, kt in self.kartlar.items():
            if kt["cari"] != h["cari"] or set(kt.get("ic54") or ()) != {hn}:
                continue
            if not sil:
                if kt.pop("is54", None):
                    kt["aktif"] = True
                kt.pop("is54sus", None)
            elif kt["aktif"]:
                self._onbellek = {}
                t = self.tyk250(kt["cari"])
                dolu = bool(t["neden"]) or sum(t["kart"].get(no) or [0]) > 0
                self._onbellek = {}
                if dolu:
                    kt["is54sus"] = "kart %s'in taşıdığı borç (%s) silindi ama karta para / iade gelmişti — paranın yeri yazılı değil — kâhinin sınırı (§66 Y54-10)" % (no, hn)
                else:
                    kt["aktif"], kt["is54"] = False, hn

    def _kart_toplam54(self, cari):
        """§66 Y54-9 (3e): carinin açık kartlarının Kalan toplamı (kuruş) ya da None. Kartlardan hangisinin küçüldüğü SUS iken (S254 = C), carinin bütün borcu kartlardaysa toplam = bakiye."""
        t = self.tyk250(cari)
        if t["neden"]:
            tum = {}
            for tk in t["tuketilen"].values():
                for ad, x in tk.items():
                    tum[ad] = tum.get(ad, 0) + x
            ham = {ad: (self.hareketler.get(ad) or self.faturalar.get(ad) or self.kapaticilar.get(ad) or {}).get("tutar") for ad, k in t["kalemler"].items() if k["tur"] == "n" and not k.get("kart")}
            for i_ in self.faturalar.values():
                if i_["tur"] == "iade" and i_["durum"] == "kesildi" and isinstance(i_.get("s234"), dict) and i_.get("asil") in ham:
                    ham[i_["asil"]] -= i_["s234"]["kucul"] + i_["s234"].get("dis", 0)  # iadeyle küçülen iş
            return max(0, self.bakiye(cari)) if all("S254" in x for x in t["neden"]) and all(tum.get(ad, 0) == x for ad, x in ham.items()) else None
        if self._capraz250(cari):
            nk = self._net_kart(cari)
            return None if nk is None else sum(nk["kalan"].values())
        return sum(t["kuyruk"].get(ad, 0) for ad, k in t["kalemler"].items() if k.get("kart"))

    def _kontrol54(self, k):
        """§66 Y54-6 / Y54-9: P'li kartı olan carinin Kalan toplamı; P'nin hangi satırda göründüğü girdide yok → kartın içine aldığı borcun görünüm satırları ve sayaçlar yazılmaz."""
        gorunum = False
        for cari, c in self.cariler.items():
            kartlar = [kt for kt in self.kartlar.values() if kt["cari"] == cari and kt["aktif"] and "p54" in kt]
            faturalar = [f for f in self.faturalar.values() if f["cari"] == cari and f["durum"] == "kesildi" and f.get("p54kes")]
            if c.get("silindi") or not (kartlar or faturalar):
                continue
            gorunum = True
            top = self._kart_toplam54(cari)
            if top is not None:
                if self.mut == 544:
                    t = self.tyk250(cari)
                    top -= sum(t["kuyruk"].get("kart:%s#%d" % (no, kt["p54"] + 1), 0) for no, kt in self.kartlar.items() if kt in kartlar)
                self.d("%s:cari:%s:kartKalanToplam" % (k, cari), top, "KULLANICI", "§66 Y54-9: açık kartların Kalan toplamı; bütün borç kartlardaysa borcuna eşit")
            for ad in {x for kt in kartlar for x in (kt.get("ic54") or ())}:
                for g in ("takvim", "vadeTakip", "projeksiyon"):
                    for tur in ("hareket", "fatura"):
                        self.out.pop("%s:%s:%s:%s" % (k, g, tur, ad), None)
                for x in ("gosterilen", "kartta", "taksitte", "liste:gosterilen", "liste:taksitte"):
                    self.out.pop("%s:fatura:%s:%s" % (k, ad, x), None)
        if gorunum:
            self.out.pop("%s:takvim:cariKalemSayisi" % k, None)
            self.out.pop("%s:projeksiyon:cari" % k, None)

    # ───────────────────────── bakım 55 (2.5.8, KARARLAR.md §67): iki işli müşteride iade / silme / geri yükleme
    def _k55_alan(self, cari):
        """§67 Y55-8 … Y55-10'un alanı: carinin Taksitler'den açılmış Mevcut Borç kartı var; Dönem Kilidi, taksitli fatura, şüpheli kayıt, Düzenle ile değişmiş fatura, kapatılmış / satış / aktarım
        kartı ve kartının neyi taşıdığı belirsiz (birden çok iş ya da tanımsız) hâller dışarıda — onlarda önceki bölümler AYNEN."""
        kartlar = [kt for kt in self.kartlar.values() if kt["cari"] == cari and (kt["aktif"] or kt.get("silindi") or kt.get("is54"))]
        if not self.k250 or not kartlar or getattr(self, "kilit", "") or self._zincir250():
            return False
        if any(not kt.get("api") or not kt["mevcut"] or kt.get("satis") is not None or kt.get("kapanis") or kt.get("_s234susKart") or len(kt.get("ic54") or ()) != 1 or kt.get("is54sus")
               for kt in kartlar if kt["toplam"] > 0):
            return False
        if any(sp["cari"] == cari for sp in self.supheliler.values()):
            return False
        for f in self.faturalar.values():
            if f["cari"] == cari and f["durum"] == "kesildi" and (f["taksitli"] or f.get("artis") or f.get("duzFazla") or f.get("duz246") or f.get("kldk2") or f.get("s234sus") or f.get("geri")):
                return False
        return True

    def _k55_gun(self, cari):
        """Silme adımının günü dilde yok: carinin o ana kadarki kayıtlarının en geç günü (para o andan sonra serbesttir)."""
        g = [x["tarih"] for d_ in (self.hareketler, self.tahsilatlar, self.faturalar, self.evraklar, self.kapaticilar, self.odemeler, self.kartlar) for x in d_.values() if x["cari"] == cari and x.get("tarih")]
        return max(g + ["0000-00-00"])

    def _k55_golge(self, cari, seq=None):
        """Yalnız bu carinin kayıtlarının (seq verilirse o andan ÖNCE yazılmışların) kopyası üstünde çalışan model."""
        import copy
        g = copy.copy(self)
        for ad in ("hareketler", "tahsilatlar", "faturalar", "evraklar", "kapaticilar", "odemeler", "kartlar"):
            setattr(g, ad, {n: dict(x) for n, x in getattr(self, ad).items() if x["cari"] == cari and (seq is None or x.get("seq", 0) < seq)})
        g._onbellek, g._iz15, g.out, g.belirsiz, g._artik, g._iz = {}, defaultdict(set), {}, [], {}, {}
        return g

    def _k55_yenile(self, cari, iade=None):
        """§67 Y55-7 … Y55-10: carinin iadeleri ve borç silmeleri yazım sırasıyla, her biri kendisinden önce yazılmış (ve şimdi geçerli) kayıtlarla yeniden ölçülür → silinip geri yüklenen kayıt hiç
        silinmemiş gibi. `iade`: yeni yazılan iade (carinin başka olayı yoksa yalnız onun ölçüsü). Mutant 553: yenilenmez."""
        self._onbellek = {}
        if self.mut == 552 or not self._k55_alan(cari):
            return
        olay = sorted([(f["seq"], "i", ad) for ad, f in self.faturalar.items() if f["cari"] == cari and f["tur"] == "iade" and f["durum"] == "kesildi"]
                      + [(h["sil55"]["s"], "s", hn) for hn, h in self.hareketler.items() if h["cari"] == cari and not h["aktif"] and h.get("sil55")])
        if self.mut == 553:
            olay = [o for o in olay if o[2] == iade or (o[1] == "s" and not self.hareketler[o[2]].get("olc55"))] if iade or any(o[1] == "s" for o in olay) else []
        ham = self._k55_golge(cari)
        tam = self.mut != 553
        for ad, f in ham.faturalar.items():
            p = f.get("s234")
            if f["tur"] == "iade" and p and (tam or ad == iade):
                if p["tur"] == "kart" and f["durum"] == "kesildi":
                    ham._s234_uygula(p, +1)
                f.pop("s234")
        for hn, h in ham.hareketler.items():
            if tam or not h.get("sil55") or not h.get("olc55"):
                h.pop("hay55", None)
                if h.get("sil55"):
                    h["aktif"] = True
        for no, kt in ham.kartlar.items():
            if kt.get("is54") and (tam or not ham.hareketler[kt["is54"]].get("olc55") or not ham.hareketler[kt["is54"]].get("sil55")):
                kt["aktif"] = True
                kt.pop("is54")
                kt.pop("hay55", None)
            if (olay or any(x.get("silindi") for x in ham.kartlar.values())) and not kt.get("silindi"):
                kt["h55"] = next(iter(kt["ic54"] or [None]))
            else:
                kt.pop("h55", None)
        for seq, tur, ad in olay:
            an = ham._k55_golge(cari, seq)
            if tur == "i":
                f = ham.faturalar[ad]
                p = an._s234_plan(f["asil"], f["tutar"], iade_t=f["tarih"], iade47=True)
                p = an._k55_plan(f["asil"], f["tutar"], p)
                if isinstance(p, tuple):
                    return  # ölçü bu alanda kurulamıyor — önceki bölümlerin susması
                if p and p["tur"] == "kart":
                    ham._s234_kaydet(f, p)
                elif p:
                    f["s234"] = p
            else:
                ham._k55_sil(ad, an)
        for no, kt in ham.kartlar.items():
            hedef = self.kartlar[no]
            if (hedef["items"], hedef["toplam"]) == (kt["items"], kt["toplam"]) and "s234et" in hedef:
                kt["s234et"] = hedef["s234et"]  # ölçü değişmedi — etiket de
            for x in ("items", "toplam", "aktif"):
                hedef[x] = kt[x]
            for x in ("is54", "hay55", "h55", "s234et"):
                hedef.pop(x, None)
                if x in kt:
                    hedef[x] = kt[x]
        for hn, h in ham.hareketler.items():
            for x in ("hay55", "olc55"):
                self.hareketler[hn].pop(x, None)
                if x in h:
                    self.hareketler[hn][x] = h[x]
        for ad, f in ham.faturalar.items():
            self.faturalar[ad].pop("s234", None)
            if "s234" in f:
                self.faturalar[ad]["s234"] = f["s234"]
        self._onbellek = {}

    def _k55_plan(self, asil, A, p):
        """§67 Y55-7 / Y55-8 [KULLANICI S-258-62 = A] (iadeden önceki anın gölgesinde): işin AÇIK borcunu aşan iadenin serbest bıraktığı para `akt55`; kartın hangi taksitlerinden çıktığı `cik55`
        (vadesi önce gelenden). Müşterinin başka açık borcu yoksa para geçmez (eski kural AYNEN)."""
        if isinstance(p, tuple) or A <= 0:
            return p
        t = self.tyk250(self.faturalar[asil]["cari"])
        if t["neden"]:
            return p
        no = p["no"] if p else None
        baska = sum(x for ad, x in t["kuyruk"].items() if x > 0 and ad != asil and t["kalemler"][ad]["tur"] == "n" and t["kalemler"][ad].get("kart") != no) if no else \
            sum(x for ad, x in t["kuyruk"].items() if x > 0 and ad != asil and t["kalemler"][ad]["tur"] == "n")
        if baska <= 0:
            if p and p["fazla"] > 0 and any(kt["aktif"] and n != no and kt["toplam"] > 0 for n, kt in self.kartlar.items()):
                p = dict(p, sus55=True)  # öbür işlerin hepsi kapanmış: para avanstır; kartın Tutar / Alınan'ından çıkar mı kararda yok → o ikisi yazılmaz
            return p
        if p is None:
            acik, D = t["kuyruk"].get(asil, 0), self.faturalar[asil]["tutar"]
            onceki = sum(i["tutar"] for i in self.faturalar.values() if i["tur"] == "iade" and i["durum"] == "kesildi" and i["asil"] == asil)
            if A <= acik or any(asil in tk for tk in t["tuketilen"].values()):
                return p
            odenen = max(0, D - onceki - acik) - sum((t["pd"].get(asil) or {}).values())
            m = min(A - acik, max(0, odenen))
            return {"tur": "dis55", "no": asil, "parca": [], "kucul": 0, "dis": acik, "fazla": A - acik, "kapali": False, "iki": False, "akt55": m} if self.mut != 551 else p
        items, pay = self._kart_kalemleri(no, self.kartlar[no]), t["kart"].get(no) or []
        onceki = self._k55_cikan(no)
        kalan, cik = p["fazla"], {}
        for i in sorted(range(len(items)), key=lambda i: (items[i][0], i)):
            para = pay[i] - onceki.get(i, 0) - sum((t["pd"].get("kart:%s#%d" % (no, i + 1)) or {}).values())
            x = min(kalan, max(0, para))
            if x > 0:
                cik[i] = x
                kalan -= x
        if cik:
            p = dict(p, akt55=sum(cik.values()), cik55=cik)
        return p

    def _k55_cikan(self, no):
        """Kartın taksit başına, iadeyle karşılıksız kalıp öbür borçlara geçmiş parası."""
        out = defaultdict(int)
        for i in self.faturalar.values():
            p = i.get("s234")
            if i["tur"] == "iade" and i["durum"] == "kesildi" and isinstance(p, dict) and p["tur"] == "kart" and p["no"] == no:
                for j, x in (p.get("cik55") or {}).items():
                    out[j] += x
        return dict(out)

    def _k55_sil(self, hn, an):
        """§67 Y55-8 / Y55-9: borcu silinen iş — kartı kapanır; işe sayılmış para `hay55` (silme anına dek yerinde, sonra serbest). `an`: silmeden önceki anın gölgesi."""
        h = self.hareketler[hn]
        t = an.tyk250(h["cari"])
        kartlar = [no for no, kt in self.kartlar.items() if set(kt.get("ic54") or ()) == {hn} and no in an.kartlar and kt["aktif"]]
        h["aktif"], h["olc55"] = False, True
        for no in kartlar:
            self.kartlar[no]["aktif"], self.kartlar[no]["is54"] = False, hn
        if t["neden"] or any((t.get("onceden") or {}).values()):
            return
        pd = lambda ad: sum((t["pd"].get(ad) or {}).values())  # noqa: E731
        dis = h["tutar"] - t["kuyruk"].get(hn, 0) - sum((t["tuketilen"].get(no) or {}).get(hn, 0) for no in kartlar)
        toplam, disi = dis, pd(hn)
        for no in kartlar:
            cikan = {}
            self.kartlar[no]["hay55"] = [x - cikan.get(i, 0) for i, x in enumerate(t["kart"].get(no) or [])]
            toplam += sum(self.kartlar[no]["hay55"])
            disi += sum(pd("kart:%s#%d" % (no, i + 1)) for i in range(len(self.kartlar[no]["hay55"])))
        if toplam > 0:
            h["hay55"] = {"kalan": toplam, "para": toplam - disi, "disi": disi}

    def _k55_sigar(self, cari):
        """§67 Y55-11: geri gelen kartla birlikte açık kartların Kalan toplamı borcu aşmıyor mu (aşıyorsa kartın borcu arada başka karta alınmıştır)."""
        self._onbellek = {}
        t = self.tyk250(cari)
        top = None if t["neden"] else sum(self._net_kart(cari)["kalan"].values()) if self._capraz250(cari) and self._net_kart(cari) else sum(t["kuyruk"].get(ad, 0) for ad, k_ in t["kalemler"].items() if k_.get("kart"))
        self._onbellek = {}
        return top is not None and top <= max(0, self.bakiye(cari))

    def _k55_tutar_sus(self, kt):
        """§67 Y55-12: kartın gününde karttan ÖNCE yazılmış indirim (Alacak Yaz) varken carinin elle borcu silinmişse kartın Tutar'ı kararda yazmıyor."""
        if not self.k250 or not kt.get("api") or not kt["mevcut"]:
            return None
        if any(i["tur"] == "iade" and i["durum"] == "kesildi" and isinstance(i.get("s234"), dict) and i["s234"].get("sus55") and self.kartlar.get(i["s234"]["no"]) is kt for i in self.faturalar.values()):
            return "iade işin açık borcunu aştı ve müşterinin öbür işleri kapalı — karta sayılmış para kartta mı kalır, avansa mı geçer kararda yok (§67 Y55-7)"
        hs = [h for h in self.hareketler.values() if h["cari"] == kt["cari"]]
        if any(h["tur"] == "borc" and not h["aktif"] for h in hs) and any(h["tur"] == "alacak" and h["aktif"] and h["tarih"] == kt.get("tarih") and h["seq"] < kt.get("seq", 0) for h in hs):
            return "indirim karttan önce yazılmış ve borç silinmiş; karar yalnız Kalan'ı söylüyor (§67 Y55-12)"
        return None

    # ───────────────────────── bakım 56 (2.5.8, KARARLAR.md §68)
    def yeni_sira68(self):
        self._s68 += 1
        return self._s68

    def _ret68(self, metin):
        return ("ret", "KULLANICI", "§68 " + metin)

    def _kart68(self, kim):
        """`kim`: kart adı ya da "f:<taksitli fatura>". Dönüş (kartın dilimleri, kartın kendisine yazılmış etkin indirimler)."""
        c = self.d68.hedef_cari(kim)
        return [q for q in self.d68.yurut(c)["dilim"] if q["kart"] == kim], [o for o in self.d68.olay if o["t"] == "indirim" and o["aktif"] and o["kart"] == kim]

    def _once68(self, a):
        """Adımdan ÖNCEKİ retler: indirimi duran kart / fatura (Y56-3, Y56-19), Değersiz yazılmış borç (Y56-24; mutant 562). None: önceki kurallar."""
        i, d = a["islem"], self.d68
        kim, yeni = None, None
        if i == "kart_sil":
            kim = [a["kart"]]
        elif i in ("fatura_iptal", "fatura_duzenle"):
            f = self.faturalar.get(a["fatura"])
            if not f or f["tur"] != "satis" or f["durum"] != "kesildi":
                return None
            kim = ["f:" + a["fatura"]] + [o["ad"] for o in d.olay if o["t"] == "kart" and o["aktif"] and set(o["ic"] or ()) == {a["fatura"]}]
            yeni = 0 if i == "fatura_iptal" else f["tutar"] * int(a["adet"]) // int(f.get("adet", 1))
            dg = self._deg68(a["fatura"])
            if dg > yeni and self.mut != 562:
                return self._ret_neden(a, "S-DKM2-2", "§68 Y56-24 S-258-27 = A: faturanın %d'i Değersiz yazılmış — iptal edilmez, altına düşürülmez ('önce Değersiz satırını silin')" % dg)
        elif i == "hareket_sil":
            kim = [o["ad"] for o in d.olay if o["t"] == "kart" and o["aktif"] and set(o["ic"] or ()) == {a["hareket"]}]
            yeni = 0
        if kim:
            ind = sum(o["tutar"] for o in d.olay if o["t"] == "indirim" and o["aktif"] and o["kart"] in kim)
            if ind > (yeni or 0):
                return self._ret68("Y56-3: kartta %d indirim var — 'önce indirimi silin'" % ind)
        if self.mut != 562:
            if i in ("hareket_sil", "hareket_duzenle") and (self.hareketler.get(a["hareket"]) or {}).get("tur") == "borc":
                yeni = 0 if i == "hareket_sil" else kurus(a["tutar"]) if "tutar" in a else None
                dg = self._deg68(a["hareket"])
                if yeni is not None and dg > yeni:
                    return self._ret_neden(a, "S-DKM2-2", "§68 Y56-24 S-258-99 = A: borcun %d'i Değersiz yazılmış — silinmez, altına düşürülmez" % dg)
            elif i == "iade" and a["fatura"] in self.faturalar:
                f = self.faturalar[a["fatura"]]
                dg = self._deg68(a["fatura"])
                x = f["tutar"] * int(a.get("adet", f.get("adet", 1))) // f.get("adet", 1)
                once = sum(r["tutar"] for r in self.faturalar.values() if r["tur"] == "iade" and r["durum"] == "kesildi" and r["asil"] == a["fatura"])
                if dg and x > f["tutar"] - once - dg:
                    return self._ret_neden(a, "S-DKM2-2", "§68 Y56-24 S-258-27 = A: iade faturanın Değersiz yazılmamış kısmını aşıyor")
            elif i == "stok_iade":
                satis = {n: x["tutar"] for n, x in self.kapaticilar.items() if x["aktif"] and x["cari"] == a["cari"] and x["tur"] == "stok_satis"}
                if any(self._deg68(n) for n in satis):
                    bos = sum(x if not self._deg68(n) else min(y["bos68"].get(n, 0) for y in self.kapaticilar.values() if y["aktif"] and n in (y.get("hedef68") or {})) for n, x in satis.items())
                    bos -= sum(x["tutar"] for x in self.kapaticilar.values() if x["aktif"] and x["cari"] == a["cari"] and x["tur"] == "stok_iade")
                    if kurus(a["tutar"]) > bos:
                        return self._ret_neden(a, "S-DKM2-2", "§68 Y56-24 S-258-116 / S-258-128 = A: iade stok satışının Değersiz yazılmamış, ödenmemiş kısmını (%d) aşıyor" % bos)
        if i == "hareket_geri_yukle":
            o = d.bul(t="indirim", ad=a["hareket"])
            if o and not o["aktif"] and o["tutar"] > sum(q["acik"] for q in self._kart68(o["kart"])[0]):
                return self._ret68("Y56-3 S-258-101 = A: indirim kartın bugünkü kalanına sığmıyor — geri yüklenmez")
        if i == "kart_tahsilat":
            kim = a.get("kayit") or "f:" + a.get("fatura", "")
            ind = sum(o["tutar"] for o in d.olay if o["t"] == "indirim" and o["aktif"] and o["kart"] == kim)
            if ind and not a.get("fazlasiniAvansYaz"):
                q, _i = self._kart68(kim)
                if kurus(a["tutar"]) > sum(x["tutar"] for x in q) - sum(o["tutar"] for o in d.olay if o["t"] == "para" and o["aktif"] and o["bag"] == ("kart", kim)):
                    return self._ret68("Y56-3: karttan alınabilecek en çok tutar indirimli kalandır")
        return None

    def kart_indirim(self, a):
        """§68 Y56-1 [KULLANICI S-258-7 = A] dil eki `kart_indirim {kart | fatura, tutar, bolme: esit | son, tarih}`: carinin borcunu o gün düşüren tek satır (bakiye: Alacak Yaz gibi), kartın
        taksitlerine bağlı; Alınan'a girmez."""
        kim, x, t = a.get("kart") or "f:" + a["fatura"], kurus(a["tutar"]), a.get("tarih", self.bugun)
        f = self.faturalar.get(a["fatura"]) if a.get("fatura") else None
        kt = self.kartlar.get(a["kart"]) if a.get("kart") else None
        if not (f and f["taksitli"] and f["durum"] == "kesildi") and not (kt and kt["aktif"]):
            return ("ret", "YAYGIN", "indirim yapılacak açık kart yok")
        q, _i = self._kart68(kim)
        if not any(not y["p"] for y in q):
            return self._ret68("Y56-3 S-258-91 = A: kartın taksiti yazılmamış — 'Önce kartı taksitlendirin'")
        if t < (f or kt)["tarih"]:
            return self._ret68("Y56-3: indirimin günü kartın açılışından önce olamaz")
        if x <= 0 or x > sum(y["acik"] for y in q):
            return self._ret68("Y56-3: indirim kartın kalanını aşamaz")
        r = self.borc(dict(id=a["id"], cari=(f or kt)["cari"], tutar=a["tutar"], tarih=t), tur="alacak")
        self.hareketler[a["id"]]["indirim"] = kim
        return r

    def mahsup_kaldir(self, a):
        """§68 Y56-5 dil eki: Mahsup Et kaldırılır — hiç yapılmamış gibi."""
        x = self.tahsilatlar.get(a["mahsup"] + ":a")
        if not x or not x["aktif"]:
            return ("ret", "YAYGIN", "kaldırılacak mahsup yok")
        x["aktif"] = self.odemeler[a["mahsup"] + ":b"]["aktif"] = False
        return "ok"

    def iade_duzenle(self, a):
        """§68 Y56-8 dil eki: iadenin miktarı / tutarı düzeltilir — baştan bu hâliyle yazılmış gibi (yazım sırası aynı)."""
        f = self.faturalar.get(a["iade"])
        if f:
            asil = self.faturalar[f["asil"]]
            yeni = asil["tutar"] * int(a["adet"]) // asil.get("adet", 1) if "adet" in a else kurus(a["tutar"])
            if f.get("s234") and f["s234"]["tur"] != "dis55":
                self._s234_uygula(f["s234"], +1)
            f.pop("s234", None)
            f["tutar"] = yeni
            return "ok"
        x = self.kapaticilar.get(a["iade"])
        if not x or not x["aktif"]:
            return ("ret", "YAYGIN", "düzeltilecek iade yok")
        x["tutar"] = kurus(a["tutar"])
        return "ok"

    def taksitlendir(self, a):
        """§68 Y56-16 dil eki: taksitli faturanın kendi kartı elle yeniden taksitlendirilir (yalnız yeniden yürütme hesabında)."""
        f = self.faturalar.get(a["fatura"])
        return "ok" if f and f["taksitli"] and f["durum"] == "kesildi" else ("ret", "YAYGIN", "taksitlendirilecek kart yok")

    taksit_ekle = taksitlendir

    def taksit_sil(self, a):
        """§68 Y56-3 dil eki: kartın bütün taksitleri silinir, kart durur (tutar bölünmemiş kalır)."""
        return "ok" if (self.kartlar.get(a["kart"]) or {}).get("aktif") else ("ret", "YAYGIN", "kart yok")

    def fatura_acik(self, a):
        """§68 Y56-19 dil eki: taksitli fatura açık hesaba çevrilir."""
        return "ok"

    def kart_tahsilat_geri_yukle(self, a):
        """§68 Y56-15 dil eki: silinmiş Taksit Tahsilatı aynı gün, aynı yazım sırasıyla döner."""
        t = self.tahsilatlar.get(a["tahsilat"])
        if not t or t["aktif"] or not t.get("silindi"):
            return ("ret", "YAYGIN", "Silinenler'de bu tahsilat yok")
        t["aktif"] = True
        t.pop("silindi")
        if t.get("kart"):
            self.kartlar[t["kart"]]["tasinan"].append(t)
        if t.get("nakit", True):
            self.kasa += t["tutar"]
            self.kasa_hareket.append((t["tarih"], t["tutar"], 0, a["tahsilat"] if t.get("fkart") else None))
        return "ok"

    def supheli_cikar(self, a):
        """§68 Y56-23 dil eki: şüpheli kaydın KALANI normale döner; yazılmış Değersiz durur. Kalanı bitmiş / çıkarılmış kayıt borç tutmaz."""
        ad = a["supheli"]
        if ad not in self.supheliler:
            return ("ret", "YAYGIN", "çıkarılacak şüpheli kayıt yok")
        sp = self.supheliler[ad]
        k_ = self.supheli_kalan(ad)
        if k_ <= 0:
            return ("ret", "YAYGIN", "kaydın kalanı yok")
        if not any(x["aktif"] and x["tur"] == "degersiz" and x.get("supheli") == ad for x in self.kapaticilar.values()):
            self.supheliSilinen[ad] = self.supheliler.pop(ad)
            return "ok"
        sp["tutar"] -= k_
        return "ok"

    def _deg68(self, b):
        """Borca (`b`: fatura, Borç Yaz, stok satışı) yazılmış etkin Değersiz."""
        return sum((x.get("hedef68") or {}).get(b, 0) for x in self.kapaticilar.values() if x["aktif"] and x["tur"] == "degersiz")

    def _kalem68(self, ad, k_, b):
        """Kuyruk kalemi `b` borcunun mu (fatura, artışı, kendi taksitleri, içine alındığı tek borçlu kart)."""
        kart = k_.get("kart")
        if ad == b or ad == "artis:" + b or kart == "fatura:" + b or (kart and "kart:" + str(kart) == b):
            return True
        kt = self.kartlar.get(kart) if kart else None
        return bool(kt) and set(kt.get("ic68") or kt.get("ic54") or ()) == {b}

    def _borc68(self, cari, gun):
        """Carinin `gun` tarihine kadarki açık borçları [(vade, sıra, borç, açık)] — taksitli fatura ve tek borçlu kart, borcun kendisidir. Kuyruk tanımsızsa None."""
        self._onbellek = {}
        t = self.tyk250(cari)
        self._onbellek = {}
        if t["neden"]:
            return None
        top = {}
        for ad, k_ in t["kalemler"].items():
            x = t["kuyruk"].get(ad, 0)
            if k_["tur"] != "n" or x <= 0 or k_["d"] > gun:
                continue
            b, kart = ad, k_.get("kart")
            if kart and str(kart).startswith("fatura:"):
                b = kart[7:]
            elif kart:
                ic = self.kartlar[kart].get("ic68") or self.kartlar[kart].get("ic54") or {}
                b = next(iter(ic)) if len(ic) == 1 else "kart:" + kart
            elif ad.startswith("artis:"):
                b = ad[6:]
            g = top.setdefault(b, [k_["v"], k_["s"], b, 0])
            g[0], g[1] = min((g[0], g[1]), (k_["v"], k_["s"]))
            g[3] += x
        return sorted(tuple(g) for g in top.values())

    def _sup_borc68(self, ad):
        """Y56-23 [KULLANICI S-258-120 = A]: kaydın borçları {borç: tutar} — tutarı kaydınkine eşit TEK borç; yoksa tam toplamı eşit borçlar; yoksa en eskiden (başka açık kaydın borcu hariç)."""
        sp = self.supheliler[ad]
        liste = self._borc68(sp["cari"], sp["tarih"])
        if liste is None:
            return None
        tutulan = defaultdict(int)
        for n, o in self.supheliler.items():
            if n != ad and o["cari"] == sp["cari"] and o.get("borc68") and self.supheli_kalan(n) > 0:
                for b, x in o["borc68"].items():
                    yazilan = sum((y.get("hedef68") or {}).get(b, 0) for y in self.kapaticilar.values() if y["aktif"] and y.get("supheli") == n)
                    tutulan[b] += max(0, x - yazilan)
        liste = [(v, s, b, x - tutulan[b]) for v, s, b, x in liste if x - tutulan[b] > 0]
        T = sp["tutar"]
        if self.mut != 561:
            for _v, _s, b, x in liste:
                if x == T:
                    return {b: T}
            import itertools
            for n in range(2, min(len(liste), 10) + 1):
                for alt in itertools.combinations(liste[:10], n):
                    if sum(y[3] for y in alt) == T:
                        return {y[2]: y[3] for y in alt}
        out = {}
        for _v, _s, b, x in liste:
            y = min(x, T)
            if y > 0:
                out[b] = y
                T -= y
        return out

    def _degersiz68(self, aid, ad):
        """Değersiz satırının düştüğü borçlar: kaydın borçlarından, vadesi önce gelenden, borcun o andaki açığı kadar; sığmayan kısım en eski açıktan. Satırla birlikte saklanır (Y56-25)."""
        x = self.kapaticilar[aid]
        sp = self.supheliler[ad]
        x["aktif"] = False
        liste = self._borc68(sp["cari"], x["tarih"])
        x["aktif"] = True
        self._onbellek = {}
        if liste is None or sp.get("borc68") is None:
            return
        kalan, out = x["tutar"], {}
        pay = {b: t - sum((y.get("hedef68") or {}).get(b, 0) for y in self.kapaticilar.values() if y["aktif"] and y.get("supheli") == ad) for b, t in sp["borc68"].items()}
        for tur in (0, 1):
            for _v, _s, b, acik in liste:
                y = min(kalan, acik - out.get(b, 0), max(0, pay.get(b, 0) - out.get(b, 0)) if tur == 0 else acik)
                if y > 0:
                    out[b] = out.get(b, 0) + y
                    kalan -= y
        x["hedef68"] = out
        x["bos68"] = {b: acik - out.get(b, 0) for _v, _s, b, acik in liste}

    def _kontrol68(self, k, a):
        """§68: yeniden yürütmenin alanındaki carilerde kart / gecikmiş / fatura açığı denetimleri; §7'nin susmaları bütün carilerde."""
        for cari in self.cariler:
            if self.cariler[cari].get("silindi"):
                continue
            r = self._alan68(cari, hep=True)
            if r is not None and r["tetik"] and r["kayan"]:
                # üç ve daha çok kartlı müşteride iadeden sonra karttan alınan para, iadeyle serbest kalmış parayı yerinden ediyor: zincirin sırası kararlarda yok — kâhinin sınırı
                adlar = self._nesneler68(cari)
                for x in [x for x in self.out if x.startswith(k + ":") and not x.endswith((":bakiye", ":var", ":kapali", ":mevcutBorc", ":durum")) and any(p_ in adlar for p_ in x.split(":")[2:4])]:
                    del self.out[x]
                for x in ("takvim:cariKalemSayisi", "projeksiyon:cari"):
                    self.out.pop("%s:%s" % (k, x), None)
                self.belirsiz.append("%s: cari %s — üç karttan birine iadeden sonra alınan para iadeyle serbest kalan parayı yerinden ediyor — kâhinin sınırı (§68)" % (k, cari))
            elif r is not None and r["tetik"]:
                self._yaz68(k, a, cari, r)
            elif r is not None and self._capraz250(cari):
                # Y56-7 [KULLANICI S-258-14 = A]: karşı yönlü kalemli caride kartlı faturanın açığı = kartının Kalan'ı + alışın kapattığı pay (§61'in susması kalkar)
                for x, v in self._degerler68(k, cari, r).items():
                    if ":fatura:" in x and x.endswith(":acik") and x not in self.out:
                        self.d(x, v, "KULLANICI", "§68 Y56-7 S-258-14 = A: kartlı faturanın açığı")
            elif r is None and self._capraz250(cari):
                nk = self._net_kart(cari)
                taksitli = [f for f, x in self.faturalar.items() if x["cari"] == cari and x["taksitli"] and x["durum"] == "kesildi"]
                if nk and taksitli and not any(kt["aktif"] and kt["cari"] == cari for kt in self.kartlar.values()):
                    # Y56-27 [KULLANICI S-258-122 = A, kaporalı taksit]: karşı yönlü kalemli ve ödemeli caride taksitler ve belge açıkları
                    for f in taksitli:
                        for i, p_ in enumerate(self._taksit_plani(f, self.faturalar[f])):
                            self.d("%s:kart:fatura:%s:taksit%d:kalan" % (k, f, i + 1), nk["kalan"].get(p_[0], 0), "KULLANICI", "§68 Y56-27 S-258-122 = A: taksitin iki yönlü kuyruk kalanı")
                    for f, v in nk["belge68"].items():
                        if "%s:fatura:%s:acik" % (k, f) not in self.out:
                            self.d("%s:fatura:%s:acik" % (k, f), v, "KULLANICI", "§68 Y56-27 S-258-122 = A: belge açığı")
            isaretli = [n for n, o in self.odemeler.items() if o["cari"] == cari and o.get("gider")]
            if len(isaretli) > 1 and any(t["cari"] == cari and t["aktif"] for t in self.tahsilatlar.values()) and not any(x[1] == cari for x in self.sus_dkm):
                for n in isaretli:
                    if not self.odemeler[n].get("silindi"):
                        self.d("%s:gider:%s" % (k, n), self.odemeler[n]["gk"], "KULLANICI", "§68 Y56-29 S-258-136 = A: Gider Ödemesi'nin gider tutarı")
        self._sus68(k)

    def _alan68(self, cari, hep=False):
        """Alan: kartı olan, dilin bu hesapta karşılığı olan kayıtlarla yazılmış, yazım sırası tarih sırası olan cari; ve kararların değiştirdiği bir hâl (tetik)."""
        d = self.d68
        if cari in d.alan_disi or any(sp["cari"] == cari for sp in self.supheliler.values()) or any(x["cari"] == cari and x["tur"] == "degersiz" for x in self.kapaticilar.values()):
            return None
        ol = [o for o in d.olay if o["c"] == cari]
        if not any(o["t"] == "kart" or (o["t"] == "borc" and o["plan"]) for o in ol):
            return None
        kartlar = [o for o in ol if o["t"] == "kart" and o["aktif"]]
        taksitli = [o for o in ol if o["t"] == "borc" and o["plan"] and o["aktif"]]
        stok = any(o["t"] == "stok" and o["aktif"] for o in ol)
        if stok and (len(kartlar) + len(taksitli) != 1):
            return None  # S254 = C: faturasız iade iki kartta — önceki bölümler
        kilitli = [o for o in ol if o["t"] == "iade" and o["kilit"]]
        if kilitli and d.iz[cari] and any((d.borc(o["f"]) or {}).get("plan") for o in kilitli):
            return None  # Y56-12 sınırı: taksitli faturanın kendi kartında kilitli iadenin kestiği taksit kaydı DEĞİŞMEZ (§53 Y41-1 / Y41-2; girdi §4 KURMAYIN) — önceki bölümler
        if any(t.get("k42cap") is not None for t in self.tahsilatlar.values() if t["cari"] == cari):
            return None  # §56 Y44-2 KS43-2 = A: kilitli iadeli kartta 'Fazlasını Avans Yaz' bir kez bölünür — önceki bölümler
        for L in self._zincir250():
            for o in ol:
                ft = o["f"] if o["t"] == "mahsup" else o["bag"][1] if o["t"] == "para" and o["bag"] and o["bag"][0] == "fatura" else None
                if o["aktif"] and ft and o["tarih"] > L >= (d.borc(ft) or {"tarih": "9999"})["tarih"]:
                    return None  # §44 Y32-4: kilitten sonra kilitli faturaya bağlı para yalnız kilit gününde açık kısmı kapatır — önceki bölümler
        for o in ol:
            if o["t"] == "borc" and len(o["hist"]) > 2:
                kart_s = [q["s"] for q in kartlar if o["ad"] in (q["ic"] or ())] or ([o["s"]] if o["plan"] else [])
                sonra = [x for s_, x in o["hist"] if kart_s and s_ > min(kart_s)]
                if len(sonra) > 1 and min(sonra) < [x for s_, x in o["hist"] if s_ <= min(kart_s)][-1]:
                    return None  # S245 = C: karttaki faturada art arda Düzenle — BİLİNEN SINIR; yalnız hep kartın tutarında ya da üstünde kalan (S-258-113 (2), §9o) kurulur
        gun = ""
        for o in ol:
            if o["aktif"] and o["t"] in ("borc", "para", "alacak", "alis", "kart", "iade", "stok"):
                if o["tarih"] < gun and not d.iz[cari]:
                    return None
                gun = max(gun, o["tarih"])
        r = d.yurut(cari)
        if sum(q["acik"] for q in r["dilim"]) - sum(x for _s, _t, x in r["avans"]) != self.bakiye(cari):
            self.belirsiz.append("cari %s: yeniden yürütmenin bakiyesi tutmuyor — kâhinin sınırı (§68)" % cari)
            return None
        iadeli = any(o["t"] in ("iade", "stok") for o in ol)
        iz = d.iz[cari]
        tetik = []
        if any(o["t"] == "indirim" for o in ol):
            tetik.append("indirim")
        if any(o["t"] == "mahsup" for o in ol) and kartlar:
            tetik.append("mahsup")
        if "plan" in iz or any(o["t"] == "borc" and o["plan"] and o["plan"]["kapora"] for o in ol):
            tetik.append("kapora")
        if iadeli and ("geri" in iz or "iptal" in iz):
            tetik.append("geri")
        if "borcgeri" in iz and (kartlar or any(o["t"] == "kart" for o in ol)):
            tetik.append("borc-silme")
        if any(o["t"] == "iade" and o["kilit"] for o in ol) and kartlar:
            tetik.append("kilit")
        isler = defaultdict(int)
        for o in kartlar:
            for b in o["ic"] or ():
                isler[b] += 1
        if any(n > 1 for n in isler.values()):
            tetik.append("iki-kart")
        if "iptal" in iz and len([o for o in ol if o["t"] == "kart"]) > 1:
            tetik.append("iptal")
        if kartlar and any(o["t"] == "borc" and any(y > x for (_s, x), (_t, y) in zip(o["hist"], o["hist"][1:])) for o in ol):
            tetik.append("artis")
        for o in kartlar:
            if o["ic"] and set(o["ic"]) != set(self.kartlar[o["ad"]].get("ic54") or ()):
                tetik.append("kartin-borcu")
        if stok and kartlar:
            tetik.append("stok")
        if any(o["P"] and not o["items"] for o in kartlar):
            tetik.append("taksitsiz-kart")
        r["tetik"] = tetik
        return r if tetik or hep else None

    def _degerler68(self, k, cari, r):
        """Yeniden yürütmenin yazdığı denetimler {anahtar: (değer, kural)}."""
        out, d = {}, self.d68
        dl, ol = r["dilim"], [o for o in d.olay if o["c"] == cari]
        b = self.bakiye(cari)
        out["%s:cari:%s:gecikmis" % (k, cari)] = min(max(0, b), sum(q["acik"] for q in dl if q["v"] < self.bugun))
        stok = any(o["t"] == "stok" and o["aktif"] for o in ol)
        capraz = any(o["t"] in ("alis", "alacak") and o["aktif"] for o in ol)
        kartli = defaultdict(list)
        for q in dl:
            if q["kart"]:
                kartli[q["kart"]].append(q)
        for o in ol:
            if o["t"] == "kart" and o["aktif"]:
                no, on, mevcut = o["ad"], "%s:kart:%s" % (k, o["ad"]), o["mevcut"]
                isler = set(o["ic"] or ())
                T = o["toplam"] - r["kuculen"].get(o["ad"], 0)  # Düzenle ile küçülen işin kartı (§36 S234 AYNEN)
                tutarsiz = any(x not in r["borc"] for x in isler)  # taşıdığı borçlardan biri silinmiş kartın Tutar'ı kararda yok (§66 Y54-10 AYNEN)
            elif o["t"] == "borc" and o["plan"] and o["aktif"]:
                no, on, mevcut = "f:" + o["ad"], "%s:kart:fatura:%s" % (k, o["ad"]), False
                isler = {o["ad"]}
                T, tutarsiz = None, False
            else:
                continue
            ks = sorted(kartli.get(no, []), key=d.sira)
            out[on + ":kalan"] = sum(q["acik"] for q in ks)
            if not ks:
                continue
            ind = sum(r["ind"].get(x["ad"], 0) for x in ol if x["t"] == "indirim" and x["aktif"] and x["kart"] == no)
            if ind:
                out[on + ":indirim"] = ind
            iadeli = (stok and mevcut) or any(x["t"] == "iade" and x["aktif"] and x["f"] in isler for x in ol)
            para = [sum(x for _s, t, x in q["kap"] if t == "para") for q in ks]
            disi = [q["ind"] > 0 or any(t != "para" for _s, t, _x in q["kap"]) for q in ks]
            # Alınan: kartın taksitlerine sayılmış para; Toplam ilk hâli (S-258-71: iadeli kartta ikisi de yazılmaz; S-258-70: alacaklı caride Toplam yazılmaz)
            if T is not None and not iadeli:
                if b >= 0 and not tutarsiz:
                    out[on + ":toplam"] = T
                # karttan alınan para kartı aşıp avansa düştüyse Tahsil Edilen alınanın tamamıdır (§28 Y17-3 S154 = B AYNEN)
                out[on + ":odenen"] = max(sum(para), sum(x["tutar"] for x in ol if x["t"] == "para" and x["aktif"] and x["bag"] == ("kart", no)))
            n = 0
            for q, p, x in zip(ks, para, disi):
                if q["p"]:
                    ad = "bolunmemis"
                else:
                    n += 1
                    ad = "taksit%d" % n
                out["%s:%s:kalan" % (on, ad)] = q["acik"]
                if T is not None and not iadeli and not x:
                    out["%s:%s:odenen" % (on, ad)] = p
        cok = {b_ for k_, p_ in r["pay"].items() if len(p_) > 1 for b_ in p_}
        if not capraz:
            for ad, o in r["borc"].items():
                if o["tur"] == "borc" and ad not in cok:
                    out["%s:hareket:%s:kalan" % (k, ad)] = sum(q["acik"] for q in dl if q["is"] == ad)
        for ad, o in r["borc"].items():
            if o["tur"] != "fatura" or ad in cok:
                continue
            bz = [q for q in dl if q["is"] == ad]
            if capraz and any(not q["kart"] for q in bz):
                continue  # taksitsiz faturanın (ya da kart dışında kalan kısmın) açığı karşı yönlü kalemle — önceki bölümler
            out["%s:fatura:%s:acik" % (k, ad)] = sum(q["acik"] + sum(x for _s, t, x in q["kap"] if t == "alis") for q in bz)
        return out

    def _nesneler68(self, cari):
        ad = [cari]
        for tablo in (self.faturalar, self.hareketler, self.kartlar, self.kapaticilar, self.evraklar, self.odemeler, self.tahsilatlar):
            ad += [n for n, x in tablo.items() if x.get("cari") == cari]
        return set(ad)

    def _yaz68(self, k, a, cari, r):
        degerler = self._degerler68(k, cari, r)
        if not a.get("gecikmis"):
            degerler.pop("%s:cari:%s:gecikmis" % (k, cari))
        adlar = self._nesneler68(cari)
        fark = []
        for anahtar in [x for x in self.out if x.startswith(k + ":")]:
            p = anahtar.split(":")
            if anahtar in degerler or not any(x in adlar for x in p[2:4]) or p[1] == "adim":
                continue
            if anahtar.endswith((":bakiye", ":var", ":kapali", ":mevcutBorc", ":silinenlerde", ":silinebilir", ":pasif", ":durum", ":vade", ":beklenen")):
                continue
            if (self.faturalar.get(p[2]) or {}).get("tur") == "iade" and self.out[anahtar]["b"] in (0, False):
                continue  # iade belgesi: açık değildir
            fark.append(anahtar)
        eski = {x: self.out[x]["b"] for x in self.out if x in degerler}
        temel = [x for x in degerler if not x.endswith((":indirim",)) and not re_taksit_kalan(x)]
        if all(eski.get(x, degerler[x]) == degerler[x] for x in temel):
            fark = []  # önceki kurallarla aynı sayılar: takvim, Vade Takip ve öbür görünümler AYNEN
        elif not self._capraz250(cari):
            # tek yönlü cari: kart dışındaki açık kısım takvimde / Vade Takip'te / projeksiyonda kendi vadesiyle durur (§20 Y8-4, §35 Y23-4 düzeni), kartın kısmı kartın taksitleriyle
            acik = {x: (sum(q["acik"] for q in r["dilim"] if q["is"] == x and not q["kart"]), sum(q["acik"] for q in r["dilim"] if q["is"] == x and q["kart"])) for x in r["borc"]}
            cok = {x for p_ in r["pay"].values() if len(p_) > 1 for x in p_}
            for anahtar in list(fark):
                p, e, v = anahtar.split(":"), self.out[anahtar]["b"], None
                ad = p[3] if p[1] in ("takvim", "vadeTakip", "projeksiyon") and len(p) == 4 else p[2]
                if anahtar.endswith("cari:%s:acikToplam" % cari) and not r["avans"]:
                    v = sum(q["acik"] for q in r["dilim"])
                elif anahtar.endswith("cari:%s:acikEsitBakiye" % cari) and not r["avans"]:
                    v = True
                elif e == "yok" and ad in self.hareketler and not self.hareketler[ad]["aktif"]:
                    v = e
                elif ad in acik and p[1] != ad and p[2] in ("hareket", "fatura") and len(p) == 4:
                    if not acik[ad][0]:
                        v = "yok"
                    elif isinstance(e, dict) and "amount" in e:
                        v = dict(e, amount=acik[ad][0])
                    elif p[2] == "fatura":
                        v = {"amount": acik[ad][0], "direction": "in"}
                elif p[1] == "fatura" and ad in acik and ad not in cok:
                    v = {"gosterilen": acik[ad][0], "kartta": acik[ad][1], "taksitte": acik[ad][1] > 0 if acik[ad][1] or not any(q["is"] == ad and q["kart"] for q in r["dilim"]) else None}.get(p[-1])
                if v is not None:
                    degerler[anahtar] = v
                    fark.remove(anahtar)
        for anahtar in fark:
            del self.out[anahtar]
        gorunum = lambda x: x.split(":")[1] in ("takvim", "projeksiyon", "vadeTakip")  # noqa: E731
        if any(gorunum(x) for x in fark) or any(x.split(":")[1] in ("takvim", "projeksiyon") and self.out[x]["b"] != v for x, v in degerler.items() if x in self.out):
            self.out.pop("%s:takvim:cariKalemSayisi" % k, None)
            self.out.pop("%s:projeksiyon:cari" % k, None)
        if fark:
            self.belirsiz.append("%s: cari %s yeniden yürütme alanında (%s) — önceki kurallardan gelen %d satır yazılmadı (§68)" % (k, cari, ", ".join(r["tetik"]), len(fark)))
        for anahtar, v in degerler.items():
            self.d(anahtar, v, "KULLANICI", "§68 yeniden yürütme (%s)" % ", ".join(r["tetik"]))

    def _sus68(self, k):
        """Y56-20 … Y56-22: iadesi olan Mevcut Borç kartında Toplam / Tahsil Edilen / taksit Ödenen; alacaklı carinin kartında Toplam; para dışı kapanışlı taksidin Ödenen'i yazılmaz. Yerine taksit Kalan'ı."""
        for no, kt in self.kartlar.items():
            on = "%s:kart:%s:" % (k, no)
            if not kt["aktif"] or on + "kalan" not in self.out:
                continue
            cari = kt["cari"]
            t = self.tyk250(cari)
            ic = set(kt.get("ic68") or kt.get("ic54") or (t.get("tuketilen") or {}).get(no) or ())
            iadeli = kt["mevcut"] and any((f["tur"] == "iade" and f["durum"] == "kesildi" and f["cari"] == cari and f["asil"] in ic) for f in self.faturalar.values())
            iadeli = iadeli or kt["mevcut"] and kt.get("satis") is None and any(x["aktif"] and x["cari"] == cari and x["tur"] == "stok_iade" for x in self.kapaticilar.values())
            silinen = []
            if self.bakiye(cari) < 0:
                silinen.append("toplam")
            if iadeli:
                silinen += ["toplam", "odenen"]
            kalemler = self._kart_kalemleri(no, kt)
            capraz = self._capraz250(cari)
            nk = self._net_kart(cari) if capraz else None
            pd = t.get("pd") or {}
            kalan_yaz = iadeli or capraz or bool(pd) or any(f["cari"] == cari and f["tur"] == "iade" and f["durum"] == "kesildi" for f in self.faturalar.values())
            for i in range(len(kalemler)):
                ad, kad = self._tk_ad(kt, i), "kart:%s#%d" % (no, i + 1)
                if on + ad + ":kalan" not in self.out and not t["neden"] and not (capraz and nk is None):
                    v = nk["kalan"].get(kad) if nk else t["kuyruk"].get(kad)
                    if v is not None and kalan_yaz:
                        self.d(on + ad + ":kalan", v, "KULLANICI", "§68 Y56-21 S-258-71 = A: taksitin kalanı")
                brut = t["kuyruk"].get(kad) if not t["neden"] else None
                if iadeli or sum((pd.get(kad) or {}).values()) > 0 or (nk and brut is not None and nk["kalan"].get(kad) != brut):
                    silinen.append(ad + ":odenen")
            for x in silinen:
                self.out.pop(on + x, None)

    def _g2b_okumalar(self, no, T):
        """Bakım 7 (§19 Y7-3): elle Mevcut Borç kartının (tutar T) kabulü iki okumayla — (kalem okuması, bakiye okuması); None = okunamıyor. Kart adımı sırasında (yalnız o ana kadar
        girilmiş kayıtlarla) çağrılır; durumu değiştirmez (kart geri konur, önbellek boşalır).
        OK (kalem): kartın gününde M1e'nin tüketebileceği açık borç yönlü kalemler T'yi karşılıyor mu (S101'siz kuyrukta kartın eksiği yok).
        OB (bakiye): kart girildiği andaki cari bakiyesi − öbür etkin kartların ve taksitli faturaların açık taksitleri ≥ T. Kartsız kuyruk tanımsızsa (C13.4 (11)) ya da cari şüpheli
        kayıtlıysa (128 ayrımı bu kâhinde yok) okunamıyor."""
        kt = self.kartlar.pop(no)
        cari = kt["cari"]
        self._onbellek = {}
        t = self.tyk250(cari)
        if t["neden"] or any(sp["cari"] == cari for sp in self.supheliler.values()):
            ok_b = None
        else:
            taksit_ = {ad: t["kuyruk"].get(ad, 0) for ad, k in t["kalemler"].items() if k.get("kart")}
            if self._capraz250(cari) and taksit_ and self.mut != 517:
                # bakım 50 (§62 Y50-6): karşı yönlü kalemli caride gösterilen Kalan §61 Y49-1'den (Alacak Yaz / alış düşülmüş); orada SUS ise sınır da okunamaz. Mutant 517: brüt Kalan
                nk = self._net_kart(cari)
                taksit_ = nk["kalan"] if nk is not None else None
            if taksit_ is not None and self.mut in (516, 518):
                # mutant 516: kapatılmış kartın Kalan'ı düşülmez · 518: "yeni borç" kartının Kalan'ı düşülmez
                atla = {no_ for no_, x in self.kartlar.items() if (x.get("kapanis") if self.mut == 516 else not x["mevcut"])}
                taksit_ = {ad: v for ad, v in taksit_.items() if not (ad.startswith("kart:") and ad[5:].rsplit("#", 1)[0] in atla)}
            ok_b = None if taksit_ is None else T <= max(0, self.bakiye(cari) - sum(taksit_.values()))
        self.kartlar[no] = dict(kt, toplam=T, items=self._esit_taksit(T, max(1, len(kt["items"])), kt["items"][0][0]))
        self._onbellek = {}
        G, _, _, nB, _, _ = self._geri_odemeler(cari)
        ok_k = no not in self._alacak_govde250(cari, G, nB)["eksik"]
        self.kartlar[no] = kt
        self._onbellek = {}
        return ok_k, ok_b

    def stok_satis_taksit(self, a):
        """Bakım 7 (§19 Y7-2) [BAŞ MİMAR KARARI 10.11 — G2 (a); KULLANICI S101 A]: "satışla birlikte açılan kart" — stoktan veresiye (açık hesap) satış + AYNI işlemde o satışın taksit
        kartı. Satış KS7.1 stok veresiye satışı (borç kalemi; belge günü = vade = tarih); kart hemen ardından (aynı gün, yazım sırasıyla) açılır ve KENDİ satışını tüketir (C13.4 (6),
        EK-1 §1 adım 2) — satışın avansla kapanmış kısmı kartın ödenmiş kısmı (S101 A / Y6-4 / Y6-5 aynen). Kart tutarı = satış tutarı; taksitler kart_ac'taki gibi [YAYGIN]. Adım her
        durumda kabul (G2 (b) bu yola uygulanmaz); kartın mevcut borç işareti yazılmaz (programın gösterimi bilinmiyor)."""
        self._kapatici(a, "stok_satis")
        self.kart_ac({"ad": a["ad"], "cari": a["cari"], "tutar": a["tutar"], "taksit": a.get("taksit", 1), "ilkVade": a["ilkVade"], "tarih": a.get("tarih", self.bugun),
                      "mevcut": True, "_satis_kart": True})
        self.kartlar[a["ad"]]["satis"] = a["id"]
        return "ok"

    def _k42_sinif(self, no, kt):
        """Bakım 42 (§54 Y42-2) [KS41-2 = B]: kapsayan Mevcut Borç kartının sınıf iadeleri — kartın içine aldığı faturaya kilit VARKEN yazılmış (kldk2), kilit o faturayı HÂLÂ kapsayan (kilit
        kalkınca kart §52 Y40-3 ile küçülür — sınıf biter), kilitsiz planı bu kartı küçülten iadeler."""
        if not self.k250:
            return []
        return [i_ for i_ in self.faturalar.values() if i_["tur"] == "iade" and i_["durum"] == "kesildi" and i_.get("kldk2") and "kc40acik" not in i_
                and i_["cari"] == kt["cari"] and isinstance(i_.get("kc40plan"), dict) and i_["kc40plan"].get("tur") == "kart" and i_["kc40plan"].get("no") == no]

    def _kc41_kendi_K(self, fad, f):
        """Bakım 41 (§53 Y41-2 (c)) [S118 B + S165 A + K8 (bakım 40 girdisi 1.5 — 'kilitli hâlde kartın kendi hesabı / tahsilat sınırı 2.5.1'deki gibi')]: faturanın KENDİ kartının kendi kalanı —
        kart tutarı (S234 ile küçülmüş) − bu karta doğrudan kart tahsilatları − kilitli hâlde kayıtlı (kilitten sonra yazılmış) iadelerin kestiği. Bağsız paranın payı (S50) K'yı küçültmez (S165 A)."""
        K = sum(p_[2] for p_ in self._taksit_plani(fad, f))
        if self.mut == 490 and "_ilkPlan" in f:
            K = f["_ilkPlan"]  # mutant 490 (KS41-5 B): sınır ilk (Düzenle'den önceki) tutara göre
        K -= sum(t["tutar"] for t in self.tahsilatlar.values() if t["aktif"] and t.get("fkart") and t["fatura"] == fad)
        for i_ in self.faturalar.values():
            if i_["tur"] == "iade" and i_["durum"] == "kesildi" and i_.get("asil") == fad and i_.get("kldk2") and "kc40acik" not in i_:
                K -= sum((i_.get("kc40kad") or {}).values())
        return K

    def _kc41_kendi_kart_tahsilat(self, a):
        """Bakım 41 (§53 Y41-2 (c)) DİL EKİ (girdi §3 (a)) `kart_tahsilat {fatura: <taksitli satış faturası>}`: Taksit Tahsilatı faturanın KENDİ kartına — C13.4 (3) kart tahsilatı (kartın vadesi ilk
        gelen açık taksitinden, zamandan bağımsız bağ; dönem kilidi varken > L tahsilat Y32-4 / Y34-6 bağı). Faturaya bağlı tahsilat olarak kaydedilir (`fatura` dolu, `fkart` işareti — kuyrukta kendi
        kartının bağı). Sınır K (K8): tutar > K → 'Kalanı Aşan Tutar' — seçeneksiz RET; 'Fazlasını Avans Yaz' bu bakımın alanı değil (cari SUS). Mutant 478: sınır yok."""
        fad = a["fatura"]
        f = self.faturalar.get(fad)
        if not self.k250 or not f or f["tur"] != "satis" or f["durum"] != "kesildi" or not f["taksitli"] or f["cari"] != a.get("cari", f["cari"]):
            return ("ret", "YAYGIN")  # taksitli (kendi kartı olan) faturası olmayan kayda kart tahsilatı girilemez
        tid, tutar = a["id"], kurus(a["tutar"])
        if (f.get("kapanis") or (self.mut == 493 and f.get("kapanisIz"))) and self.mut != 489:
            # bakım 43 (§55 Y43-3) [KULLANICI KS42-3 = A]: Yeniden Aç ile (ya da Düzenle S235 = B / S249 (b) ile AÇIK kurularak) açılmış kart açıktır — normal sınır. Mutant 493 (B): Kartı Kapat görmüş karta RET.
            # bakım 42 (§54 Y42-5 (a)) [KULLANICI KS41-5 = A]: Kartı Kapat ('Borçta Kalsın') ile KAPALI kendi kartına Taksit Tahsilatı girilemez — ret, hiçbir satır yazılmaz. Mutant 489: kabul.
            return ("ret", "KULLANICI", "§54 Y42-5 (a) KS41-5 = A: faturanın kendi kartı kapalı (Kartı Kapat 'Borçta Kalsın') — Taksit Tahsilatı girilemez, hiçbir satır yazılmaz")
        K = self._kc41_kendi_K(fad, f)
        if tutar > K and self.mut != 478:
            if a.get("fazlasiniAvansYaz") is True:
                # bakım 42 (§54 Y42-4) [KULLANICI KS41-4 = A — S118 B AYNEN]: 'Fazlasını Avans Yaz' → kabul; kuyrukta kartın açık taksitlerine sığmayan kısım carinin avansı (fkart_dagit). Mutant 488: tamamı karta.
                self._ok_etiket[tid] = ("KULLANICI", "§54 Y42-4 KS41-4 = A (S118 B): tutar kendi kartın kalanını aşıyor — 'Fazlasını Avans Yaz' → kayıt yazılır, aşan kısım avans")
                self._iz15[f["cari"]].add("k42avans")
            else:
                return ("ret", "KULLANICI", "§53 Y41-2 (c) S118 B + S165 A + K8: tutar (%d) faturanın kendi kartının KENDİ kalanını (%d — karttan alınan para ve kilitli hâlde kayıtlı iadenin kestiği"
                                            " düşülür) aşıyor — 'Kalanı Aşan Tutar' sorusu yanıtsız → ret, hiçbir satır yazılmaz" % (tutar, K))
        nakit = a.get("yol", "nakit") != "pos"
        self.tahsilatlar[tid] = {"cari": f["cari"], "tutar": tutar, "tarih": a.get("tarih", self.bugun), "seq": self.yeni_seq(), "fatura": fad, "kart": None, "aktif": True,
                                 "fkart": True, "nakit": nakit, "yol": a.get("yol", "nakit")}
        self._iz15[f["cari"]].add("kc41fkart")  # iz — G3 sınıflaması (sonucu değiştirmez)
        if f.get("artis") or f.get("duzFazla") or f.get("_kendiSus"):
            # bakım 42 (§54 Y42-5 (ç)): Düzenle'nin kendi kartı tanımsız kolları — SUS AYNEN. Düzenle ile yeniden kurulmuş (S246 / S249 — `duz246`) kartta sınır düzenlenmiş plan tutarı
            # (§54 Y42-5 (b)) — değerle. bakım 43 (§55 Y43-3) [KULLANICI KS42-3 = A]: Kartı Kapat görmüş, sonra açılmış kart (Y42-5 (c)) artık SUS DEĞİL — açık kart, normal sınır.
            self._kc41_sus.add((f["cari"], "Düzenle'nin tanımsız kolundaki faturanın kendi kartına (%s) Taksit Tahsilatı — SUS (§54 Y42-5 (ç))" % fad))
        if not nakit:
            self.mizanBilinir = False  # POS'un karşı hesabı bu kâhinde yok
            return "ok"
        self.kasa += tutar
        kh_ = (a.get("tarih", self.bugun), tutar, 0, tid)
        self.kasa_hareket.append(kh_)
        return "ok"

    def kart_tahsilat_sil(self, a):
        """Bakım 41 (§53 Y41-2 (ç)) DİL EKİ (girdi §3 (b)) `kart_tahsilat_sil {tahsilat: <id>}`: faturanın kendi kartına yazılmış kart tahsilatının silinmesi — kayıt aktif değil, nakitse Kasa'dan düşer.
        Kilitli dönemdeki (tarih ≤ güncel kilit) tahsilatın ve kart_ac kartının tahsilatının silinmesi bu kâhinin alanı DEĞİL (senaryo kurulmaz). Mutant 472: iadelerin kaydı yeniden hesaplanır."""
        if not self.k250:
            return ("ret", "YAYGIN")  # dil eki yalnız 2.5.0 kural setinde (kart_tahsilat {fatura} ≤ 2.4.9'da ret — silinecek tahsilat yok)
        t = self.tahsilatlar.get(a["tahsilat"])
        if t and t.get("kart") and not (getattr(self, "kilit", "") and t["tarih"] <= self.kilit):
            # bakım 56 (§68 Y56-15) dil eki: kart_ac kartının tahsilatı da silinir — hiç alınmamış gibi
            if not t["aktif"]:
                return ("ret", "YAYGIN", "tahsilat zaten silinmiş")
            t["aktif"], t["silindi"] = False, True
            self.kartlar[t["kart"]]["tasinan"] = [x for x in self.kartlar[t["kart"]]["tasinan"] if x is not t]
            if t.get("nakit", True):
                self.kasa -= t["tutar"]
                self.kasa_hareket = [x for x in self.kasa_hareket if x[3] != a["tahsilat"]]
            return "ok"
        if not t or not t.get("fkart"):
            raise SystemExit("kart_tahsilat_sil yalnız faturanın kendi kartına yazılmış kart tahsilatı (senaryo kurmaz): %s" % a["tahsilat"])
        if (getattr(self, "kilit", "") or "") and t["tarih"] <= self.kilit:
            raise SystemExit("kart_tahsilat_sil kilitli dönemdeki tahsilatı silmez (senaryo kurmaz): %s" % a["tahsilat"])
        if not t["aktif"]:
            return ("ret", "YAYGIN")
        t["aktif"] = False
        t["silindi"] = True
        if t.get("nakit", True):
            self.kasa -= t["tutar"]
            self.kasa_hareket = [x for x in self.kasa_hareket if x[3] != a["tahsilat"]]
        self._onbellek = {}
        if self.mut == 472:
            self._kc41_kayit_yenile(t["cari"])
        return "ok"

    def _kc41_kayit_yenile(self, cari):
        """Mutantlar 472 / 473: kilitten sonra yazılmış taksitli iadelerin kaydı (kc40kad) o anki en eski açıktan yeniden kurulur (Y41-1'in tersi)."""
        ia_ = sorted((f_["seq"], x_) for x_, f_ in self.faturalar.items() if f_["cari"] == cari and f_["tur"] == "iade" and f_["durum"] == "kesildi" and f_.get("kc40kad") is not None)
        for _s, x_ in ia_:
            self.faturalar[x_].pop("kc40kad", None)
        for _s, x_ in ia_:
            self._onbellek = {}
            self.faturalar[x_]["kc40kad"] = dict(((self.tyk250(cari).get("kc40dag") or {}).get(x_) or {}))
        self._onbellek = {}

    def kart_tahsilat(self, a):
        if a.get("fatura") and not a.get("kayit"):
            return self._kc41_kendi_kart_tahsilat(a)
        kt = self.kartlar.get(a["kayit"])
        if not kt or not kt["aktif"]:
            return ("ret", "YAYGIN")  # kartı olmayan kayda kart tahsilatı girilemez
        tid = a["id"]
        if kt.get("kapanis") and self.k250:
            # bakım 24 (§36 Y24-9 (v)): kapanmış (Borçta Kalsın) karta Taksit Tahsilatı kararda yok — kâhin SUSAR (adım kabul / adım yok iki dünyası; kos)
            self.sus_kapali.append((tid, a["kayit"], kt["cari"]))
        k42cap_ = None  # bakım 43 (§55 Y43-2): kapsayan kartın kilitli iadeli sınıfında avanslı aşan tahsilatın karta bağlanan kısmı (yazıldığı andaki görünen Kalan)
        if self.k250 and self.mut != 304:
            # bakım 17 (§28 Y17-2) [KULLANICI S118 B — sınır, soru ve önerilen tutar kartın KENDİ kalanından; S129 A — göstergelerden ayrı hesap]: K = kart tutarı − karta doğrudan bağlı
            # tahsilatlar (kartın Taksit Tahsilatları + Tablodan Aktar'ın taşıdığı / önceden ödenen parça); kart seçilmeden alınan tahsilatın S50 payı K'yı düşürmez. Tutar > K: 'Kalanı Aşan
            # Tutar' sorusu — `fazlasiniAvansYaz: true` ('Fazlasını Avans Yaz') kabul (fazlası bağsız alacak — C13.4 (3) / (4)), yoksa RET (hiçbir satır yazılmaz). K' = K − kartın avansla
            # ödenmiş sayılan kısmı (S101) − taksitlerini kapatan para dışı pay (S151 / S158): K' < tutar ≤ K iki okumalı — seçenekli kabul, seçeneksiz SUS (SK-36; kos iki dünya).
            # Mutantlar 304 (seçenek yok — her zaman kabul), 305 (her zaman ret), 307 (S118 A: sınır tek kuyruk Kalan'ı).
            # bakım 18 (§29 Y18-1) [KULLANICI S165 A + S118 B OKUMASI]: sınır TEK sayı K — kartın avansla ödenmiş sayılan kısmı (S101) ve para dışı pay (faturasız stok iadesi, iade faturasının
            # artanı, Değersiz) K'yı KÜÇÜLTMEZ; bakım 17'nin K' okuması ve SK-36 iki dünyası kalktı (tutar ≤ K → soru yok, kabul; seçenek etkisiz). Mutantlar 308 (S165 B: para dışı pay K'yı
            # küçültür), 309 (S118 A dar: avansla ödenmiş kısım K'yı küçültür).
            tutar, no = kurus(a["tutar"]), a["kayit"]
            K = kt["toplam"] - sum(self._k55_cikan(a["kayit"]).values()) - sum(t["tutar"] for t in kt["tasinan"]) - kt.get("parca", 0)
            self._onbellek = {}
            t_ = self.tyk250(kt["cari"])
            pd_ = sum(sum(v.values()) for k_, v in (t_.get("pd") or {}).items() if k_.startswith("kart:%s#" % no))
            onc_ = (t_.get("onceden") or {}).get(no, 0)
            if self.mut == 307:
                K = kt["toplam"] - sum(t_["kart"].get(no) or [0])
            elif self.mut == 308:
                K -= pd_
            elif self.mut == 309:
                K -= onc_
            self._onbellek = {}
            avans = a.get("fazlasiniAvansYaz") is True and self.mut != 305
            sinif42 = self._k42_sinif(no, kt) if self.mut != 484 else []
            if sinif42:
                # bakım 42 (§54 Y42-2) [KULLANICI KS41-2 = B]: Mevcut Borç kartı + içine aldığı faturaya kilit VARKEN yazılmış iade (kilit hâlâ kapsıyor) — kart küçülmez (S-KLDK-2 = A AYNEN), Taksit
                # Tahsilatının sınırı kartın GÖRÜNEN Kalan'ı (K1 = Toplam − tek kuyrukta kapanan bütün kısım, iade dahil). (b) K1 ile '2.5.1'deki gibi' sınır (K2 = K − iadelerin kilitsiz küçülmesi)
                # ayrışır ve tutar ARALARINDAYSA iki okuma → SUS (KS42-1, iki dünya); (c) 'Fazlasını Avans Yaz' ile görünen Kalan'ı aşan tutar → kabul, fazlanın ölçüsü iki okumalı → carinin kuyruğu SUS
                # (KS42-2). Mutantlar 484 (sınıf yok — bakım 41: sınır K), 486 (eşit tutar RET), 443 (şık C — kart küçülür; sınıf oluşmaz).
                self._onbellek = {}
                K1 = kt["toplam"] - sum(self.kart_odenen(no, kt))
                self._onbellek = {}
                K2 = K - sum(i_["kc40plan"]["kucul"] for i_ in sinif42)
                # bakım 43 (§55 Y43-1) [KULLANICI KS42-1 = A]: sınır TEK sayı — görünen Kalan K1 (kart seçilmeden alınan paranın payı dahil düşülmüş); bakım 42'nin K1 ↔ K2 iki dünyası (KS42-1) KALKTI.
                # Mutantlar 491 (B: sınır K2 — kart dışı pay sınırı küçültmez), 486 (görünen Kalan'a EŞİT tutar RET).
                sinir_ = K2 if self.mut == 491 else K1
                asar_ = (tutar >= sinir_) if self.mut == 486 else (tutar > sinir_)
                self._iz15[kt["cari"]].add("k42kart")  # iz — G3 sınıflaması (sonucu değiştirmez)
                if asar_ and avans:
                    # bakım 43 (§55 Y43-2) [KULLANICI KS42-2 = A]: KABUL; tahsilatın karta bağlanan kısmı yazıldığı andaki görünen Kalan, fazla = tutar − görünen Kalan carinin avansı (S118 B tek
                    # kuyruk sırası); kart küçülmez, iade kartta kalır, iade belgesi açık 0. Mutant 492 (B): sınır yok — tamamı önce karta (bağ sırası).
                    if self.mut != 492:
                        k42cap_ = max(0, sinir_)
                    # bakım 44 (§56 Y44-1) [KULLANICI KS43-1 = A]: kart, S154 B'nin kartı gibi — 'Tahsil Edilen' karttan alınan paranın TAMAMI (S144 = C SUS'u bu sınıfta kalkar); sınıfsız kolun S101
                    # istisnası AYNEN (kart avansla ödenmiş sayılan kısım taşıyorsa §29 Y18-3 (2) — S144 = C SUS sürer). Mutant 494 (B): kartı kapatan kısım.
                    if onc_ == 0:
                        kt["_s154"] = True
                    else:
                        kt["_s154x"] = True
                    self._ok_etiket[tid] = ("KULLANICI", "§55 Y43-2 KS42-2 = A: tutar kartın görünen Kalan'ını aşıyor — 'Fazlasını Avans Yaz' → kart görünen Kalan kadar kapanır, fazla carinin avansı")
                    self._iz15[kt["cari"]].add("k43avans")  # iz — G3 sınıflaması (sonucu değiştirmez)
                elif asar_:
                    self._iz15[kt["cari"]].add("s118ret")
                    return ("ret", "KULLANICI", "§55 Y43-1 KS42-1 = A (§54 Y42-2 KS41-2 = B): tutar (%d) kartın GÖRÜNEN Kalan'ını (%d — kilit varken yazılan iade ve kart seçilmeden alınan paranın payı "
                                                "Kalan'ı düşürür) aşıyor — 'Kalanı Aşan Tutar' sorusu yanıtsız → ret, hiçbir satır yazılmaz" % (tutar, K1))
                else:
                    self._ok_etiket[tid] = ("KULLANICI", "§54 Y42-2 KS41-2 = B / §55 Y43-1 KS42-1 = A: tutar ≤ kartın görünen Kalan'ı — soru yok, kabul")
            elif tutar > K:
                if not avans:
                    self._iz15[kt["cari"]].add("s118ret")
                    return ("ret", "KULLANICI", "§28 Y17-2 / §29 Y18-1 S118 B + S165 A: tutar (%d) kartın KENDİ kalanını (%d — yalnız karttan alınan para düşülür) aşıyor — 'Kalanı Aşan Tutar'"
                                                " sorusu yanıtsız ('Fazlasını Avans Yaz' yok) → ret, hiçbir satır yazılmaz" % (tutar, K))
                if onc_ == 0:
                    # S154 B alanı (§28 Y17-3; §29 Y18-3 (1) / (4)): kart kendi kalanını aşan 'Fazlasını Avans Yaz' adımıyla kapandı — para dışı pay olsa da (S165: sınır tek okumalı)
                    kt["_s154"] = True
                    if pd_:
                        self._iz15[kt["cari"]].add("s165")
                else:
                    kt["_s154x"] = True  # §29 Y18-3 (2): kart avansla ödenmiş (S101) — 'Tahsil Edilen' S144 = C SUS aynen
                self._ok_etiket[tid] = ("KULLANICI", "§28 Y17-2 S118 B: tutar kartın kendi kalanını aşıyor — 'Fazlasını Avans Yaz' → kayıt yazılır, aşan kısım avans (C13.4 (3) bağ fazlası)")
            elif onc_ + pd_ and tutar > K - onc_ - pd_:
                # bakım 18 (§29 Y18-1 (a)): bakım 17'nin sınır bölgesi (K' < tutar ≤ K) — soru yok, KABUL (seçenek etkisiz); yalnız G3 izi
                self._iz15[kt["cari"]].add("s165" if pd_ else "s118okuma")
                self._ok_etiket[tid] = ("KULLANICI", "§29 Y18-1 S165 A / S118 B OKUMASI: avansla ödenmiş kısım ve para dışı pay kartın kendi kalanını küçültmez — tutar ≤ kalan, soru yok, kabul")
        self.tahsilatlar[tid] = {"cari": kt["cari"], "tutar": kurus(a["tutar"]), "tarih": a.get("tarih", self.bugun), "seq": self.yeni_seq(),
                                 "fatura": None, "kart": a["kayit"], "aktif": True, "dogrudanKart": True}
        if k42cap_ is not None:
            self.tahsilatlar[tid]["k42cap"] = k42cap_
        kt["tasinan"].append(self.tahsilatlar[tid])
        if a.get("yol") == "pos":
            # bakım 39 (§51 Y39-1 (b)) DİL EKİ (girdi §4'ün tek istisnası) `kart_tahsilat {yol: "pos"}`: POS'la Taksit Tahsilatı — Kasa'ya girmez (Y35-10 (a) ile aynı), kartın taksitlerini
            # kart tahsilatı gibi kapatır (C13.4 (3)); `tahsilat_iade` iade edebilir.
            self.tahsilatlar[tid]["yol"] = "pos"
            self.mizanBilinir = False  # POS'un karşı hesabı (108 / banka) bu kâhinde yok
            return "ok"
        self.kasa += kurus(a["tutar"])
        self.kasa_hareket.append((a.get("tarih", self.bugun), kurus(a["tutar"]), 0, None))
        return "ok"

    def _k1_kapali(self, a, kod="case-payments-closed", ileti=True):
        """K1 [BAŞ MİMAR] (madde 1; kullanıcı KARAR ~21:35 UTC (1) "kayıt tahsilatı yeni giriş/düzeltme kapalı"): 410 + kod (+ ileti). Veri değişmez."""
        self.d("adim:%s:http" % a["id"], 410, "BAŞ MİMAR", "K1 kapı yanıtı 410")
        self.d("adim:%s:kod" % a["id"], kod, "BAŞ MİMAR", "K1 gövde `code`")
        if ileti:
            self.d("adim:%s:ileti" % a["id"], K1_ILETI, "BAŞ MİMAR", "K1 gövde `error` (Türkçe ileti)")
        return ("ret", "BAŞ MİMAR")

    def kayit_tahsilat(self, a):
        if not self.anahtar["legacyCasePayments"] and self.mut != 91:
            return self._k1_kapali(a)
        if self.sekmeler and a["kayit"] not in self.kayitlar and self.mut != 48:
            # N6 (karar sahibi 23.10.2026): tabloda artık olmayan (eski karttaki) kayda yazım reddedilir (409), sessizce kaybolmaz
            return ("ret", "KULLANICI")
        n = len(self.kayitlar.get(a["kayit"], {}).get("sekmeler", [])) if self.mut == 5 else 1
        self.kayitTahsilat[a["kayit"]] += kurus(a["tutar"]) * max(1, n)
        self.kasa += kurus(a["tutar"])
        if self.mut != 19:
            self.kasa_hareket.append((a.get("tarih", self.bugun), kurus(a["tutar"]), 0, a["id"]))
        self.kayitOdeme[a["id"]] = {"kayit": a["kayit"], "tutar": kurus(a["tutar"]), "tarih": a.get("tarih", self.bugun), "aktif": True}
        if not self.v3:
            self.mizanBilinir = False  # /1–/2: karşı hesap o kâhinde yoktu; /3: B 100 / A 602 (madde 1 "defterde (A 602)")
        return "ok"

    def _kg3_hesap(self, o):
        """Bakım 21 (§32 Y21-1 / Y21-2) [KULLANICI KG-3 = A; BAŞ MİMAR KARARI 19.11 kural geçiş günü]: kayıt tahsilatının mizan karşı hesabı. 2.4.9 ve öncesi 602 (C1.4 aynen). 2.5.0'da 336
        (336.90 — ana hesap düzeyi). Geçiş günü = güncellemedeki kilit tarihi; bu kâhinin her senaryosu kilitsiz güncellemedir (dil eski sürümü kuramaz) → geçiş YOK, hepsi 336; sonradan
        konan kilit ve yeniden açılış geçiş koymaz. Mutantlar 317 (hep 602), 318 (o anki kilit geçiş sayılır), 319 (yeniden açılıştaki kilit geçiş sayılır)."""
        if not self.k250 or self.mut == 317:
            return "602"
        if self.mut == 318 and getattr(self, "kilit", "") and o["tarih"] <= self.kilit:
            return "602"
        if self.mut == 319 and getattr(self, "_m319_gecis", "") and o["tarih"] <= self._m319_gecis:
            return "602"
        return "336"

    def kayit_tahsilat_duzenle(self, a):
        """K1: eski kayıt tahsilatının düzeltmesi (PUT /api/workspace/payments/:id) KAPALI — kullanıcı "düzeltme kapalı" + K1 kodu. Mutant 105: açık."""
        o = self.kayitOdeme.get(a["odeme"])
        if not self.anahtar["legacyCasePayments"] and self.mut != 105:
            return self._k1_kapali(a)
        if o is None or not o["aktif"]:
            return ("ret", "YAYGIN")
        fark = kurus(a["tutar"]) - o["tutar"]
        o["tutar"] += fark
        self.kayitTahsilat[o["kayit"]] += fark
        self.kasa += fark
        self.kasa_hareket = [(t, (o["tutar"] if r == a["odeme"] else g), c, r) for t, g, c, r in self.kasa_hareket]
        return "ok"

    def kayit_tahsilat_put(self, a):
        """K1 metni "POST ve PUT /api/workspace/cases/:key/payments kapalı": bu yolda düzeltme yazılmaz. [YAYGIN] yol programda hiç yoksa 405 (yoklama 2.4.4: 405) — ikisi de ret."""
        self.d("adim:%s:http" % a["id"], {"catal": [404, 405, 410]}, "BAŞ MİMAR", "KS1: PUT /cases/:key/payments 2.4.4'te yok — 405/404 kalabilir (410 da kapalı) — veri değişmez")
        return ("ret", "BAŞ MİMAR")

    def kayit_tahsilat_sil(self, a):
        """K1: DELETE AÇIK (eski veri düzeltilebilsin) — Kasa'dan ve defterden düşer, kaydın tahsilatı azalır. Mutant 92: kapalı."""
        o = self.kayitOdeme.get(a["odeme"])
        if o is None or not o["aktif"]:
            return ("ret", "YAYGIN")
        if self.mut == 92:
            return ("ret", "BAŞ MİMAR")
        o["aktif"] = False
        self.kayitTahsilat[o["kayit"]] -= o["tutar"]
        self.kasa -= o["tutar"]
        self.kasa_hareket = [x for x in self.kasa_hareket if x[3] != a["odeme"]]
        return "ok"

    def kayit_tahsilat_geri_yukle(self, a):
        """K1: Silinenler'den geri yükleme AÇIK — Kasa'ya ve defterine (A 602) aynen döner. Mutant 93: Kasa'ya dönmez."""
        o = self.kayitOdeme.get(a["odeme"])
        if o is None or o["aktif"]:
            return ("ret", "YAYGIN")
        o["aktif"] = True
        self.kayitTahsilat[o["kayit"]] += o["tutar"]
        if self.mut != 93:
            self.kasa += o["tutar"]
            self.kasa_hareket.append((o["tarih"], o["tutar"], 0, a["odeme"]))
        return "ok"

    def aktar(self, a):
        if not self.anahtar["legacyTableTransfer"] and self.mut != 94:
            # Madde 2 [BAŞ MİMAR K1 "aynı düzen"]: Tablodan Aktar yazım ucu 410 + code "table-transfer-closed"; kart açılmaz, tahsilat taşınmaz
            if a.get("araya"):
                self.tahsilat(dict(a["araya"], id=a["id"] + "-araya"))
            self._k1_kapali(a, kod="table-transfer-closed", ileti=False)
            self.d("adim:%s:durum" % a["id"], "ret", "BAŞ MİMAR", "madde 2 Tablodan Aktar kapalı")
            return None
        hesap_ici = a.get("hesapIci", True)
        mevcut_borc = a.get("mevcutBorc", True)
        if a.get("araya"):
            # ön izlemeden sonra cariye tahsilat girildi: aktarım reddedilir, hiçbir kart açılmaz [AJAN A9]
            ara = dict(a["araya"], id=a["id"] + "-araya")
            self.tahsilat(ara)
            self.d("adim:%s:durum" % a["id"], "ret", "AJAN", "B1.9")
            return None
        sonuc = {"olusan": 0, "tasinanAdet": 0, "tasinanTutar": 0, "kapsanan": 0, "atlanan": 0}
        ak = {"kartlar": []}
        for no in a["kayitlar"]:
            k = self.kayitlar[no]
            if no in self.kartlar and self.kartlar[no]["aktif"]:
                continue  # zaten kartı var ("exists")
            cari = self.cari_bul_kayit(no)
            if cari is None:  # bağlı cari yoksa aktarım cariyi açar (2.4.3 yolu)
                cari = "@" + no
                self.cariler[cari] = {"tur": "musteri", "isim": k["isim"], "kayit": no, "acilis": 0, "ortuk": a["ad"]}
            K = k["kalan"]
            faturali = self.faturali(cari)
            # 5a: taksit dışı tahsilatlar, tarih sırasıyla, bütün olarak, kartın kalanı kadar; sığmayanda durulur
            tasinan, parca = [], 0
            if hesap_ici and not faturali:
                toplam = 0
                for t in self.taksit_disi(cari):
                    if toplam + t["tutar"] <= K:
                        tasinan.append(t)
                        toplam += t["tutar"]
                        continue
                    if self.mut == 1 and toplam < K:
                        parca = K - toplam
                        toplam = K
                    if self.mut == 2:
                        continue
                    if any(x["tutar"] + toplam <= K for x in self.taksit_disi(cari) if x not in tasinan and x is not t):
                        self.etiketCari[cari].add("5a-sonraki-kucuk")
                    break
            tas_tutar = sum(t["tutar"] for t in tasinan) + parca
            # 5b: carinin borcu (taşınan tahsilatlar geri eklenerek) kalanı karşılıyorsa mevcut borç; azsa aktarılmaz
            mevcut = False
            if mevcut_borc and not faturali:
                D = self.bakiye(cari) + (0 if self.mut == 3 else tas_tutar)
                if (self.bakiye(cari) >= K) != (D >= K) or (0 < self.bakiye(cari) < K) != (0 < D < K):
                    self.etiketCari[cari].add("5b-D-tanimi")
                if D >= K:
                    mevcut = True
                elif D > 0 and self.mut != 4:
                    sonuc["atlanan"] += 1
                    continue
                elif D <= 0:
                    self.etiketCari[cari].add("5b-borc-yok")
            for t in tasinan:
                t["kart"] = no
            if parca:
                self.tahsilatlar["@parca-" + no] = {"cari": cari, "tutar": parca, "tarih": self.bugun, "seq": self.yeni_seq(),
                                                    "fatura": None, "kart": no, "aktif": True, "parcaKaynak": True}
                # parçalanan tahsilatın kendisi parçası kadar küçülür
                for t in self.taksit_disi(cari):
                    t["tutar"] -= parca
                    self.tahsilatlar["@parca-" + no]["tutar"] = parca
                    break
            if self.mut == 11:
                self.kasa -= tas_tutar
            self.kartlar[no] = {"cari": cari, "toplam": K, "mevcut": mevcut, "tasinan": [t for t in tasinan], "aktif": True,
                                "parca": parca}
            if self.k250:
                self.kartlar[no].update(tarih=a.get("tarih", self.bugun), seq=self.yeni_seq(), aktarim=True)  # C13.2 KG-5 / C13.4: aktarım günü
            ak["kartlar"].append(no)
            sonuc["olusan"] += 1
            sonuc["tasinanAdet"] += len(tasinan) + (1 if parca else 0)
            sonuc["tasinanTutar"] += tas_tutar
            sonuc["kapsanan"] += 1 if mevcut else 0
            if not self.k250:
                self.mizanBilinir = False  # 2.5.0: KG-5 A — yeni borç kartı B 120 K / A 519, Mevcut Borç kartı maddesiz (C13.2)
        self.aktarimlar[a["ad"]] = ak
        return sonuc

    def geri_al(self, a):
        if self.mut == 95:
            return ("ret", "KULLANICI")
        if a["aktar"] not in self.aktarimlar:
            return ("ret", "YAYGIN")  # aktarım hiç olmadı (kapı kapalıydı)
        ortuk = [c for c, v in self.cariler.items() if v.get("ortuk") == a["aktar"]]
        if not self.k249:
            for ad in ortuk:
                self.cariler[ad]["silindi"] = True  # aktarımın açtığı cari geri almayla kalkar [YAYGIN]
        for no in self.aktarimlar[a["aktar"]]["kartlar"]:
            k = self.kartlar[no]
            k["aktif"] = False
            for t in k["tasinan"]:
                t["kart"] = None
                if self.mut == 10:
                    t["aktif"] = False
            if k.get("parca"):
                self.tahsilatlar["@parca-" + no]["kart"] = None
        if self.k249:
            # C1.10 [BAŞ MİMAR §5 Y2 + §13]: aktarımın kendi kartı kalktıktan SONRA, açtığı carinin hareketi (Silinenler'deki dahil) varsa cari KALIR; yoksa kalkar (B1.6)
            for ad in ortuk:
                neden = self.c1_hareketler(ad, silinenler=self.mut != 158)
                if neden and self.mut != 157:
                    self.cariler[ad]["y2Kaldi"] = sorted(set(x[0] for x in neden))
                    self.c1_izlenen.add(ad)
                else:
                    self.cariler[ad]["silindi"] = True
                    self.cariler[ad]["y2Kalkti"] = True  # B1.6 kalıcı kalkış (Silinenler'e gitmez — kâhin denetlemez)
        return "ok"

    def fatura(self, a):
        tur = a.get("tur", "satis")
        taslak = a.get("taslak", False)
        self.faturalar[a["ad"]] = {"cari": a["cari"], "tutar": kurus(a["tutar"]), "tarih": a.get("tarih", self.bugun),
                                   "seq": self.yeni_seq(), "tur": tur, "durum": "taslak" if taslak else "kesildi",
                                   "taksitli": bool(a.get("taksit")), "asil": a.get("asil"), "adet": int(a.get("adet", 1))}
        if a.get("sonOdeme"):
            self.faturalar[a["ad"]]["sonOdeme"] = a["sonOdeme"]  # bakım 56 (§68) dil eki: faturanın son ödeme günü (yoksa faturanın günü)
        if self.k250 and a.get("taksit"):
            self.faturalar[a["ad"]]["taksit"] = a["taksit"]  # C13.4 (1): faturanın kendi kartının taksitleri kuyrukta (sayi, ilkVade)
        if a.get("evrak"):
            e = a["evrak"]
            self.evraklar[e["ad"]] = {"cari": a["cari"], "tur": e.get("tur", "cek"), "tutar": kurus(e["tutar"]),
                                      "tarih": a.get("tarih", self.bugun), "seq": self.yeni_seq(), "fatura": a["ad"],
                                      "durum": "portfoy", "ciroCari": None, "kendi": True}
        return "ok"

    def iade(self, a):
        """Satıştan iade (asıl faturanın tamamı). 2.4.6 dil eki `geri: "nakit"` — iade bedeli iade belgesinin KENDİ ödeme bölümünden geri ödenir (R1 düzeni,
        GECMIS-KARARLAR 10.10.2026 R1 + K1 İADE KAPANIŞI "geri ödenen iade asıl faturanın açığından düşmez"; SENARYO-DILI §7 kural 2 ve 5): iade belgesini kapatır, Kasa'dan çıkar."""
        asil = self.faturalar[a["fatura"]]
        t = a.get("tarih", self.bugun)
        # 2.4.6 dil eki `adet`: asıl faturanın (tek kalem, `adet` miktarlı) bu kadarı iade edilir — tutar = asıl tutar × adet / asıl adet (KDV 0; yoksa tamamı)
        tutar = asil["tutar"] * int(a.get("adet", asil.get("adet", 1))) // asil.get("adet", 1)
        # bakım 24 (§36 Y24-3 / Y24-4): iadenin YAZILDIĞI anda (iade hariç) asıl faturayı içine alan kart — küçülme planı (kapatıcı tutar: geri ödenmeyen kısım)
        L_ = getattr(self, "kilit", "") or ""
        if self.mut == 451 and not L_:            # bakım 37 (§49 Y37-2) mutant: kilitsiz yazılan iade de "kilitli dönemdeki faturaya bağlı" sayılır
            L_ = asil["tarih"]
        if self.mut == 505 and asil["taksitli"] and not L_ and t[:4] > asil["tarih"][:4]:
            # mutant 505 (S-DKKS413-1): yeni yıl tarihli iade faturasına bağlanmaz — kendi gününde bağsız alacak; iade belgesi açık 0
            self.stok_iade({"id": "@mut505-" + a["ad"], "cari": asil["cari"], "tutar": "%d,%02d" % divmod(tutar, 100), "tarih": t})
            tutar = 0
        # bakım 39 (§51 Y39-3): "bağlar önce" ölçüsü yalnız kilit kuralına (S-KLDK-2 / Y35-13 (a)) GİRMEYEN — kilitsizken yazılan — iadede (kilit varken yazılan iade DEĞİŞMEZ)
        y39_ = None if (L_ and asil["tarih"] <= L_ < t) else t
        # bakım 40 (§52 Y40-1 (a)) [karar (4) 2B-S3 = A: "parası geri verilen iadede kart değişmez"]: kapatıcı tutar geri ödenmeyen kısım. Mutant 467: geri ödenen iade de kartı küçültür.
        A_ = tutar - (tutar if (a.get("geri") == "nakit" and self.mut != 467) else 0)
        p234 = self._s234_plan(a["fatura"], A_, iade_t=y39_, iade47=True) if self.k250 else None
        kldk2 = None
        kc40plan = None
        if self.k250 and L_ and asil["tarih"] <= L_ < t and isinstance(p234, dict) and self.mut != 443:
            # bakım 35 (§47 Y35-13 (a)) [KULLANICI S-KLDK-2 = A]: iade YAZILDIĞI anda kilit L var, asıl fatura ≤ L, iade > L → kilitten sonra bağlanan tahsilat gibi: S234 küçülmesi YOK; iade
            # Y32-4 / Y34-6'nın satış iadesi bağı (L_b itibarıyla açık kısım, fazlası bağsız). Mutant 443: kilitten bağımsız S234 (B).
            # bakım 40 (§52 Y40-2) [KULLANICI S-KS35-2 = A + S-UD4586-1 = A + BAŞ MİMAR 09:24]: taksitli faturanın KENDİ kartında ("fatura" planı) da aynı — Y35-13 (c) SUS'u KALKTI: kart küçülmez,
            # iade kendi kartının taksitlerini vadesi en önce gelen açıktan L_b itibarıyla açık kısmı kadar kapatır, artanı bağsız (_alacak_govde250).
            # bakım 40 (§52 Y40-3) [KS35-1 = A + S-UD4586-3 = A]: kilit sonradan faturayı kapsamaz olursa uygulanacak küçülme — iadenin YAZILDIĞI anda, kilit yokmuş gibi kurulan plan (saklanır)
            kc40plan = self._kc40_kilitsiz_plan(a["fatura"], A_, t)
            p234, kldk2 = None, L_
        if self.k250 and (asil.get("artis") or asil.get("duzFazla") or asil.get("duz246")):
            # bakım 26 (§38 Y26-7): S246 = B ile kendi kartı yeniden kurulmuş faturanın iadesi de aynı aile (S245 = C)
            p234 = ("sus", "fatura %s Düzenle ile değiştirildikten sonra iade edildi (artış / fazla avans / kendi kartı yeniden kuruldu) — iki kuralın birlikte okunuşu kararda yok — BİLİNEN SINIR (kullanıcı kararı S245 = C) SK-47 (§37 Y25-8 (iv), §38 Y26-7)" % a["fatura"])
        self.faturalar[a["ad"]] = {"cari": asil["cari"], "tutar": tutar, "tarih": t,
                                   "seq": self.yeni_seq(), "tur": "iade", "durum": "kesildi", "taksitli": False, "asil": a["fatura"]}
        if self.k250 and isinstance(p234, tuple) and "SK-47" in p234[1]:
            self._sk47_kartlar(a["fatura"], asil, p234[1])  # bakım 26 (§38 Y26-7) [S245 = C]: kartın / kendi kartının göstergeleri de SUS
        self._s234_kaydet(self.faturalar[a["ad"]], p234)
        if not kldk2 and not isinstance(p234, tuple):
            self._k55_yenile(asil["cari"], iade=a["ad"])
        if kldk2:
            self.faturalar[a["ad"]]["kldk2"] = kldk2
            self.faturalar[a["ad"]]["kc40plan"] = kc40plan
            self._iz15[asil["cari"]].add("kldk2")  # iz — G3 sınıflaması (sonucu değiştirmez)
            if asil["taksitli"]:
                # bakım 40 (§52 Y40-6) / bakım 41 (§53 Y41-1) [S-DKUD4586E-1 → A'nın kuralı TEK beklenti]: iadenin YAZILDIĞI anda kestiği taksitler (kayıt) — kilitli hâlde dağılım, kilit kalkınca
                # küçülme ve yeniden konunca geri büyüme bu kayda göre; kayıt sonradan DEĞİŞMEZ (iade iptali, tahsilat silme, kilit değişimi)
                self._onbellek = {}
                self.faturalar[a["ad"]]["kc40kad"] = dict(((self.tyk250(asil["cari"]).get("kc40dag") or {}).get(a["ad"]) or {}))
                self._onbellek = {}
                self._kc41_iki = True  # iz (bakım 41 §53 Y41-4'ün KS41-1 karşılaştırma dünyası bakım 42'de — §54 Y42-1 — KALKTI; sonucu değiştirmez)
                self._kc40_tetik.add("kilitli hâlde dağılım: yazıldığı anki taksit ↔ o anki en eski açık taksit")
        self.etiketCari[asil["cari"]].add("iade")
        if asil.get("taksitli") and self.k250:
            asil["iadeIz"] = True  # bakım 40 (§52): kendi kartının göstergeleri kontrolde yazılır
        if a.get("geri") == "nakit":
            self.faturalar[a["ad"]]["geri"] = tutar
            self.kasa -= tutar
            self.kasa_hareket.append((t, 0, tutar, a["id"]))
            self.mizanBilinir = False  # iade geri ödemesinin yevmiyesi (B 120 / A 100) bu kâhinde denetlenmez
        return "ok"

    def _kc40_kilitsiz_plan(self, asil_ad, A, t):
        """Bakım 40 (§52 Y40-3) [KS35-1 = A + S-UD4586-3 = A: 'iade hiç kilitli olmamış gibi']: iadenin YAZILDIĞI anda, dönem kilidi yokmuş gibi kurulan S234 planı (taksitli: §36 Y24-4; Mevcut Borç kartı:
        §51 Y39-3 ölçüsü — kilitsiz yazılan iadenin bugünkü kuralı). Durumu değiştirmez."""
        # bakım 48 (§60 Y48-6) [KULLANICI S-P1-IKIKEZ = A: "kilit kaldırılınca kart, kilit hiç konmamış dosyada aynı işlemlerin verdiği kartla aynıdır"]: 'kilit yokmuş' dünyasında carinin daha önce
        # kilit VARKEN yazılmış iadeleri de Mevcut Borç kartlarını kendi planlarıyla küçültmüş olur (yoksa kart, içine aldığı faturanın açığından büyük görünür ve sonraki iadenin planı kurulamaz).
        # Mutant 506: önceki kilitli iadeler hesaba katılmaz (bakım 47'nin hâli).
        onceki_ = [i_ for i_ in sorted(self.faturalar.values(), key=lambda x_: x_["seq"]) if i_["tur"] == "iade" and i_["durum"] == "kesildi" and i_["cari"] == self.faturalar[asil_ad]["cari"]
                   and i_.get("kldk2") and "kc40acik" not in i_ and isinstance(i_.get("kc40plan"), dict) and i_["kc40plan"].get("tur") == "kart"] if self.mut != 506 else []
        sak_ = (getattr(self, "kilit", "") or "", list(getattr(self, "_kilit_zincir", []) or []))
        kart_sak_ = {i_["kc40plan"]["no"]: {x_: self.kartlar[i_["kc40plan"]["no"]].get(x_) for x_ in ("items", "toplam", "s234et")} for i_ in onceki_}
        self.kilit, self._kilit_zincir = "", []
        for i_ in onceki_:
            self._s234_uygula(i_["kc40plan"], -1)
            i_["s234"] = i_["kc40plan"]
        self._onbellek = {}
        try:
            return self._s234_plan(asil_ad, A, iade_t=t, iade47=True)
        finally:
            self.kilit, self._kilit_zincir = sak_
            for i_ in onceki_:
                i_.pop("s234", None)
            for no_, x_ in kart_sak_.items():
                self.kartlar[no_].update({k_: v_ for k_, v_ in x_.items() if v_ is not None})
                if x_["s234et"] is None:
                    self.kartlar[no_].pop("s234et", None)
            self._onbellek = {}

    def _kc40_plan_simdi(self, iad):
        """Bakım 40 (§52 Y40-6) karşılaştırma dünyası ('kilidin kalktığı an'): kilit adımının anında, iade kuyruğun dışındayken kurulan S234 planı. Durumu değiştirmez."""
        i_ = self.faturalar[iad]
        i_["durum"] = "kc40"
        self._onbellek = {}
        try:
            return self._s234_plan(i_["asil"], i_["tutar"] - i_.get("geri", 0), iade_t=i_["tarih"], iade47=True)
        finally:
            i_["durum"] = "kesildi"
            self._onbellek = {}

    def _kc40_sinif16(self):
        """Bakım 40 (§52 Y40-6): S-DKUD4586E-1 sınıfı — aynı faturaya kilitten sonra (kldk2) iki ya da daha çok iade, en az biri iptal, en az biri kesilmiş. Dönüş: asıl fatura adları."""
        say_ = defaultdict(lambda: [0, 0])
        for f_ in self.faturalar.values():
            if f_["tur"] == "iade" and f_.get("kldk2"):
                say_[f_["asil"]][0 if f_["durum"] == "kesildi" else 1] += 1
        return sorted(a_ for a_, (k_, i_) in say_.items() if k_ >= 1 and i_ >= 1)

    # ───────────────────────── bakım 24 (§36): Kartı Kapat 'Borçta Kalsın', kart küçülmesi (karar (4) / S234 / S237), iade iptali, Düzenle
    def _y39_bag_once_dis(self, asil_ad, A, iade_t, no, tk_set, P_):
        """Bakım 39 (§51 Y39-3): iadenin (tutar A, gün iade_t) bağı kuyruğa küçülmesiz konmuş hâlde faturanın kart dışında iadeye açık kısmı (bağlar önce). Dönüş: D (0 … A) ya da None (kart
        bu ölçüde başka kalem de tüketiyor — SUS). Durumu değiştirmez (geçici kayıt, önbellek boşaltılır)."""
        f = self.faturalar[asil_ad]
        gecici = "@y39:" + asil_ad
        self.faturalar[gecici] = {"cari": f["cari"], "tutar": A, "tarih": iade_t, "seq": self.seq + 1, "tur": "iade", "durum": "kesildi", "taksitli": False, "asil": asil_ad}
        self._onbellek = {}
        try:
            ts = self.tyk250(f["cari"])
        finally:
            del self.faturalar[gecici]
            self._onbellek = {}
        tks = (ts.get("tuketilen") or {}).get(no) or {}
        if set(k for k, v in tks.items() if v) - tk_set:
            return None
        return max(0, A - max(0, P_ - tks.get(asil_ad, 0)))

    def _ks47_serbest(self, q):
        """Bakım 47 (§59 Y47-1): serbest para — kart SEÇİLMEDEN ve faturaya BAĞLANMADAN alınmış tahsilat / çek / senet. Faturaya bağlı para, para dışı kapatıcılar, başka kartın / bağın fazlası DEĞİL
        (Y47-4: kararın söylemediği alt hâller bugünkü değerinde — taksiti kapatmış sayılır)."""
        if q.startswith("evrak:"):
            e = self.evraklar.get(q[6:])
            return bool(e) and not e["fatura"]
        t = self.tahsilatlar.get(q)
        return bool(t) and t["kart"] is None and not t["fatura"]

    def _s234_plan(self, asil_ad, A, iade_t=None, iade47=False):
        """§36 Y24-3 / Y24-4 / Y24-6 / Y24-9: kapatıcı tutarı A olan iade (ya da Düzenle'nin azalttığı tutar) YAZILDIĞI anda (o ana kadarki kayıtlarla) asıl faturayı içine alan kartın küçülme planı.
        Dönüş: None (kart yok — bugünkü kural), ("sus", neden) ya da {"tur": "kart" | "fatura", "no", "parca": [(taksit sırası 0'dan, tutar)], "kucul", "fazla", "kapali", "iki"}. Durumu değiştirmez."""
        f = self.faturalar.get(asil_ad)
        if not f or f["tur"] != "satis" or f["durum"] != "kesildi" or A <= 0:
            return None
        cari = f["cari"]
        self._onbellek = {}
        t = self.tyk250(cari)
        self._onbellek = {}
        iki = sum(1 for x in self.kartlar.values() if x["aktif"] and x["cari"] == cari and x["mevcut"] and x.get("api") and x.get("satis") is None) > 1
        dis_, y39_ = 0, False
        if f["taksitli"]:
            if t["neden"]:
                return ("sus", "taksitli faturanın iadesi — carinin kuyruğu iadeden önce tanımsız (%s) (§36 Y24-4)" % "; ".join(sorted(t["neden"])))
            plan = self._taksit_plani(asil_ad, f)
            tutarlar = [p[2] for p in plan]
            sira = sorted(range(len(plan)), key=lambda i: (plan[i][1], i))
            acik = [t["kuyruk"].get(plan[i][0], 0) for i in range(len(plan))]
            # bakım 47 (§59 Y47-1) [KULLANICI 22.12.2026 "kuralı geri al" — KS41-3]: taksitin serbest parayla kapanmış kısmı iadenin küçültme hesabında kapanmış sayılmaz (yalnız iade — Y47-4 (iv))
            serbest47 = [sum(x for q, x in (t.get("ks47") or {}).get(p[0], {}).items() if self._ks47_serbest(q)) if iade47 else 0 for p in plan]
            tur, no, kapali = "fatura", asil_ad, bool(f.get("kapanis"))
        else:
            for no_, adaylar_ in sorted((t.get("s200sec") or {}).items()):
                kt0_ = self.kartlar.get(no_)
                if asil_ad in adaylar_ and kt0_ and kt0_["aktif"] and self.mut == 352:
                    # bakım 25 (§37 Y25-7): §3'ün kendi örneği — yalnız faturaların (ya da faturaların da) açık olduğu S200 kartında aday faturaya iade / Düzenle — SUS
                    # bakım 26 (§38 Y26-6) [S243 = A]: SUS KALKTI — kart en eski faturayı taşır (Y23-5 sırası); yalnız mutant 352 (S243 yok) SUSAR
                    return ("sus", "Mevcut Borç kartı %s açılırken (S200) birden çok fatura adaydı (%s) — kartın hangi faturayı içine aldığı kararlarda açıkça yok; aday faturanın (%s) iadesi / Düzenle'si — "
                                   "KULLANICIYA SORULMALI SK-45 (§37 Y25-7)" % (no_, ",".join(adaylar_), asil_ad), no_)
            kartlar = sorted(no_ for no_, tk in (t.get("tuketilen") or {}).items() if tk.get(asil_ad))
            if not kartlar:
                return None
            if t["neden"]:
                return ("sus", "kartın içine aldığı faturanın iadesi — carinin kuyruğu iadeden önce tanımsız (%s) (§36 Y24-9)" % "; ".join(sorted(t["neden"])))
            if len(kartlar) > 1:
                return ("sus", "fatura %s birden çok kartın içinde (%s) — iadenin hangi kartı küçülteceği kararda yok — KULLANICIYA SORULMALI SK-43 (§36 Y24-9 (i))" % (asil_ad, ",".join(kartlar)))
            no = kartlar[0]
            kt = self.kartlar.get(no)
            tk = t["tuketilen"][no]
            if not kt or not kt["aktif"] or not kt.get("api") or not kt["mevcut"] or kt.get("satis") is not None:
                return ("sus", "fatura %s Taksitler'den açılmış Mevcut Borç kartı olmayan kartın (%s) içinde — bu bakımın alanı değil (§36 Y24-9 (vii))" % (asil_ad, no))
            # bakım 25 (§37 Y25-3) [S239 = A]: iade önce faturanın kart DIŞINDAKİ açık kısmını kapatır (kart değişmez); artanı kartın içindeki payı düşer (karar (4)) — en çok o pay (S240 'yalnız
            # kendi kalemini'); payı aşan kısım iadenin artanı (2.4.6). Mutant 345 (S239 B): önce kartın içindeki pay.
            D_, P_ = t["kuyruk"].get(asil_ad, 0), tk[asil_ad]
            if iade_t is not None and self.mut not in (345, 457) and D_ < min(A, max(0, f["tutar"] - P_)):
                # ölçü yalnız faturanın kart dışındaki kısmı (tutar − kartın payı) iadeden az açıkken değişebilir; kart faturanın tamamını almışsa (ör. d56 N2) bakım 25'in yolu aynen
                # bakım 39 (§51 Y39-3) [KULLANICI KS38-3 = A]: kilitsizken yazılan iadede "önce kart dışındaki açık" (Y25-3) C13.4 (3) "bağlar önce" ile ölçülür — iade asıl faturasına BAĞDIR,
                # hedefini zamandan bağımsız, bağsız paradan ÖNCE kapatır; o kısmı daha önce kapatmış bağsız para C13.4 (4) / (5) ile sıradaki açık borca kayar. Ölçü: iadenin bağı kuyruğa
                # konmuş hâlde (küçülmesiz) kart faturadan ne kadar tüketebiliyor — tüketemediği kadar kart küçülür. Mutant 457: bakım 38'in Okuma 2'si (iade hariç kuyruk, bağsız para dahil).
                Db_ = self._y39_bag_once_dis(asil_ad, A, iade_t, no, set(tk), P_)
                if Db_ is None:
                    return ("sus", "fatura %s'in kilitsiz iadesi — 'bağlar önce' ölçüsünde Mevcut Borç kartı %s başka kalem de tüketiyor; küçülmenin dağılımı kararda yok — kâhinin sınırı (§51 Y39-3)"
                            % (asil_ad, no), no)
                if Db_ > D_ and set(tk) != {asil_ad} and any(x["aktif"] and x["fatura"] == asil_ad for x in self.tahsilatlar.values()) and self.mut != 520:
                    # bakım 50 (§62 Y50-7): kart dışını BAĞLI para kapatmış — "bağlar önce" (KS38-3 = A) yalnız BAĞSIZ para için söylendi; öbür okuma çok kalemli kartı küçültür (S244 = C). Mutant 520: susmaz
                    return ("sus", "fatura %s'in iadesi — kart dışı kısmını faturaya bağlı para kapatmış, çok kalemli Mevcut Borç kartı %s küçülür mü iki okumalı — BİLİNEN SINIR (kullanıcı kararı"
                            " S244 = C) SK-46 (§37 Y25-4, §62 Y50-7)" % (asil_ad, no), no)
                if Db_ > D_:
                    # yalnız bağsız para kart dışını kapatmışken ölçü değişir (öbür durumda bakım 25'in yolu bayt bayt aynı); dış kısım küçülme planının `dis`'i olur (bağ — kuyrukta kart
                    # tüketiminden önce faturadan düşer; kilit sınırı bağı (madde 28) bu iadeye uygulanmaz — S-K4B3-2 = B: ölçü iadenin YAZILDIĞI an)
                    D_, y39_ = Db_, True
            if self.mut == 345:
                ic_ = min(A, P_)
                dis_ = min(A - ic_, D_)
            else:
                dis_ = min(A, D_)
                ic_ = min(A - dis_, P_)
            if ic_ <= 0:
                if D_ > 0:
                    self._iz15[cari].add("s239")  # iz — G3 sınıflaması (sonucu değiştirmez): S239 'önce dış açık' (bakım 24'te SK-43 susması)
                if y39_:
                    # bakım 39 (§51 Y39-3): iadenin tamamı kart dışına (bağlar önce) — kart küçülmez; bağ küçülme planının `dis`'iyle kurulur
                    return {"tur": "kart", "no": no, "parca": [], "kucul": 0, "fazla": 0, "kapali": bool(kt.get("kapanis")), "iki": iki, "dis": dis_, "y39": True}
                return None  # yalnız dış açık — bugünkü iade bağı (kart değişmez)
            if set(tk) != {asil_ad}:
                if no in (t.get("s120") or []) or D_ > 0:
                    # bakım 25 (§37 Y25-4): S240'ın alanı S126 kartı (bakiye kadar açılan); S120 / S200 alanında açılmış çok kalemli kartta küçülme içine alma sınıfını değiştirebilir — dağılım kararda yok
                    return ("sus", "Mevcut Borç kartı %s S120 / S200 alanında birden çok kalemi içine aldı (%s) ve iade / Düzenle kartı küçültüyor — küçülmeden sonra ödemenin dağılım sırası kararda yok — "
                                   "BİLİNEN SINIR (kullanıcı kararı S244 = C) SK-46 (§37 Y25-4, §38 Y26-7)" % (no, ",".join(sorted(tk))), no)
                # bakım 25 (§37 Y25-4) [S240 = A]: S126 kartı — kart küçülür, ödeme S126 sırasıyla (aşağıda _alacak_govde250 dağılımı AYNEN, küçülmüş kalemlerle)
            A = ic_
            if self.mut == 339:
                # mutant 339 (KAPSAM (f) — yanlış kart): carinin EN SON açılan Mevcut Borç kartı küçülür
                no = max((x.get("seq", 0), n_) for n_, x in self.kartlar.items() if x["aktif"] and x["cari"] == cari and x["mevcut"] and x.get("api") and x.get("satis") is None)[1]
                kt = self.kartlar[no]
            items = self._kart_kalemleri(no, kt)
            pay = t["kart"].get(no) or [0] * len(items)
            tutarlar = [it[1] for it in items]
            sira = sorted(range(len(items)), key=lambda i: (items[i][0], i))
            acik = [max(0, items[i][1] - (pay[i] if i < len(pay) else 0)) for i in range(len(items))]
            tur, kapali = "kart", bool(kt.get("kapanis"))
        if kapali and self.mut == 334:
            return None  # mutant 334 (S234 B / C): kapanmış kart küçülmez
        if self.mut == 335:
            sira = list(reversed(sira))  # mutant 335 (S237 B): küçülme son taksitten
        kalan, parca = A, []
        for i in sira:
            x = min(tutarlar[i] if self.mut == 340 else acik[i], kalan)
            if x > 0:
                parca.append((i, x))
                kalan -= x
        ks47_ = 0
        if tur == "fatura" and self.mut != 499:
            # bakım 47 (§59 Y47-1): açığı aşan iade, serbest paranın kapattığı kısımları da — vadesi en önce gelenden — karttan çıkarır; o para kendi günüyle serbest kalır (kuyruk yeniden dağıtır).
            # Karttan alınmış para kartta kalır (Y47-2 (1)). Mutant 499: geri alınan kural (KS41-3 = A).
            for i in sira:
                x = min(serbest47[i], kalan)
                if x > 0:
                    parca.append((i, x))
                    kalan -= x
                    ks47_ += x
        kucul = A - kalan
        p_ = {"tur": tur, "no": no, "parca": self._parca_topla(parca), "kucul": kucul, "fazla": kalan, "kapali": kapali, "iki": iki, "dis": dis_ if tur == "kart" else 0}
        if tur == "fatura":
            p_["ks47"] = ks47_
            p_["ks47sinir"] = [a_ + b_ for a_, b_ in zip(acik, serbest47)]  # bakım 47 (§59 Y47-3): iadenin yazıldığı anda taksit başına en çok küçülme
        return p_

    @staticmethod
    def _parca_topla(parca):
        """Aynı taksitin parçalarını tek satırda toplar (taksit sırası ilk görüldüğü sırayla)."""
        d = {}
        for i, x in parca:
            d[i] = d.get(i, 0) + x
        return list(d.items())

    def _s234_uygula(self, p, yon):
        """§36: küçülmeyi uygular (yon −1) ya da geri alır (yon +1 — KAPSAM (c) 'küçülmenin tersi': AYNI taksitlere; mutant 337: hepsi son taksite)."""
        parca = p["parca"]
        if yon > 0 and self.mut == 337:
            son = len(self._kart_kalemleri(p["no"], self.kartlar[p["no"]])) - 1 if p["tur"] == "kart" else int((self.faturalar[p["no"]].get("taksit") or {}).get("sayi", 1)) - 1
            parca = [(son, p["kucul"])]
        if p["tur"] == "kart":
            kt = self.kartlar[p["no"]]
            items = list(kt["items"])
            for i, x in parca:
                items[i] = (items[i][0], items[i][1] + yon * x)
            kt["items"] = items
            kt["toplam"] += yon * p["kucul"]
            kt["s234et"] = "KULLANICI" if (yon < 0 and not p["kapali"] and not p["iki"] and kt.get("s234et") in (None, "KULLANICI")) else "BAŞ MİMAR"
        else:
            f = self.faturalar[p["no"]]
            kc = dict(f.get("kucul") or {})
            for i, x in parca:
                kc[i] = kc.get(i, 0) - yon * x
            f["kucul"] = {i: v for i, v in kc.items() if v}
            f["s234et"] = "BAŞ MİMAR"
        self._onbellek = {}

    def _s234_kaydet(self, kayit, p):
        """§36: iade / Düzenle kaydına küçülme planını yazar ve uygular (SUS nedeni ayrıca)."""
        if isinstance(p, tuple):
            kayit["s234sus"] = p[1]
            if len(p) > 2 and p[2] in self.kartlar:
                self.kartlar[p[2]]["_s234susKart"] = p[1]  # bakım 25 (§37 Y25-4 / Y25-7): kartın tutarı / göstergeleri de seçime bağlı — SUS
                self._iz15[self.kartlar[p[2]]["cari"]].add("sus25")  # iz — G3 sınıflaması (sonucu değiştirmez)
        elif p:
            self._s234_uygula(p, -1)
            kayit["s234"] = p
            self._iz15[self.faturalar[p["no"]]["cari"] if p["tur"] == "fatura" else self.kartlar[p["no"]]["cari"]].add("s234")

    def _kapat_hedef(self, a):
        if a.get("kart"):
            kt = self.kartlar.get(a["kart"])
            return kt if kt and kt["aktif"] else None
        f = self.faturalar.get(a.get("fatura"))
        return f if f and f["tur"] == "satis" and f["durum"] == "kesildi" and f["taksitli"] else None

    def kart_kapat(self, a):
        """§36 Y24-1 / Y24-2 [KULLANICI KG-23 = A; S205 = A, S220 = A]: Kartı Kapat 'Borçta Kalsın' — kapanış günü = senaryonun bugünü (programın uç tablosu kapanış gününü dışarıdan almıyor);
        bakiye / Kasa / mizan değişmez; açık taksitlerin gecikme günü min(kendi vadesi, kapanış günü)."""
        h = self._kapat_hedef(a)
        if h is None:
            return ("ret", "YAYGIN", "kapatılacak kart yok")
        h["kapanisIz"] = True
        h["kapanis"] = self.bugun
        self._iz15[h["cari"]].add("kapat")
        self._ok_etiket[a["id"]] = ("KULLANICI", "§36 Y24-2 KG-23 = A: Kartı Kapat 'Borçta Kalsın' yalnız ödeme planını bitirir")
        return "ok"

    def kart_yeniden_ac(self, a):
        """§36 Y24-1 / Y24-2: Yeniden Aç — kart açık kart (planın vadeleri); küçülme kalır (KAPSAM (a))."""
        h = self._kapat_hedef(a)
        if h is None:
            return ("ret", "YAYGIN", "açılacak kart yok")
        h["kapanisIz"] = True
        h["kapanis"] = None
        self._iz15[h["cari"]].add("kapat")
        self._ok_etiket[a["id"]] = ("KULLANICI", "§36 Y24-2: Yeniden Aç")
        return "ok"

    def _sk47_kartlar(self, ad, f, neden):
        """Bakım 26 (§38 Y26-7) [S245 = C — KAPSAM §4]: art arda Düzenle / Düzenle'den sonra iade — faturayı içine alan Mevcut Borç kartlarının ve taksitli faturanın kendi kartının göstergeleri SUS."""
        if self.mut == 353:
            return
        self._onbellek = {}
        t = self.tyk250(f["cari"])
        self._onbellek = {}
        for no_, tk_ in sorted((t.get("tuketilen") or {}).items()):
            if (tk_.get(ad) or tk_.get("artis:" + ad)) and no_ in self.kartlar and self.kartlar[no_]["aktif"]:
                self.kartlar[no_]["_s234susKart"] = neden
        if f["taksitli"]:
            f["_kendiSus"] = neden
        self._iz15[f["cari"]].add("sk47")

    def _kendi_kart_odenen(self, ad, f):
        """Bakım 26 (§38 Y26-5): taksitli faturanın kendi kartının o ana kadar kapanmış kısmı (plan tutarı − taksitlerin tek kuyruk kalanı); carinin kuyruğu tanımsızsa None. Durumu değiştirmez."""
        self._onbellek = {}
        t = self.tyk250(f["cari"])
        self._onbellek = {}
        if t["neden"]:
            return None
        plan = self._taksit_plani(ad, f)
        return sum(p_[2] for p_ in plan) - sum(t["kuyruk"].get(p_[0], 0) for p_ in plan)

    def fatura_duzenle(self, a):
        """§36 Y24-6 [BAŞ MİMAR KAPSAM (e)]: kesilmiş satış faturasının (tek kalem) miktarı Düzenle ile `adet`e — yeni tutar = birim × adet; azalan tutar Δ iade gibi kartı küçültür; Δ kartın açık
        kalanını aşarsa SUS (SK-42 (a)); artırma SUS (SK-42 (b))."""
        f = self.faturalar.get(a["fatura"])
        if not f or f["tur"] != "satis" or f["durum"] != "kesildi":
            return ("ret", "YAYGIN", "düzenlenecek kesilmiş satış faturası yok")
        if (self.k250 and self.mut != 354 and not (self.mut == 356 and not f["taksitli"])
                and any(x["tur"] == "iade" and x.get("asil") == a["fatura"] and x["durum"] == "kesildi" for x in self.faturalar.values())):
            # bakım 27 (§39 Y27-3) [S251 = A — KULLANICI KURALIYLA ÖNERİ UYGULANDI]: kesilmiş iadesi olan faturanın Düzenle'si REDDEDİLİR ('önce iadeleri iptal edin'); hiçbir durum değişmez
            # (bakım 26'nın Y26-9 iki dünyalı SUS'u — SK-50 — KALKTI; `sus_duz` artık DOLMAZ). Kendi kartı ret'ten sonra da yazılır ('kart DEĞİŞMEZ'in denetimi; `duzIz` yalnız çıktı izidir).
            # Mutant 354: kabul (S251 B); mutant 356: ret yalnız taksitli faturada
            if f["taksitli"]:
                f["duzIz"] = True
            self._iz15[f["cari"]].add("s251")
            return ("ret", "BAŞ MİMAR", "§39 Y27-3 S251 = A: iadesi olan faturanın Düzenle'si reddedilir — 'önce iadeleri iptal edin' (fatura, kart, iade ve bakiye değişmez)")
        adet0, adet = int(f.get("adet", 1)), int(a["adet"])
        yeni = f["tutar"] * adet // adet0
        delta = f["tutar"] - yeni
        t_ = a.get("tarih", self.bugun)
        kendi_ = None  # bakım 26 (§38): taksitli faturanın KENDİ kartı — "s246" (yeniden kuruldu), "sus" (SK-48 / SK-49) ya da None (bakım 24 / 25 kuralı)
        once_ = bool(f.get("artis") or f.get("duzFazla") or f.get("duz246") or f.get("duzSay"))  # bakım 26 (§38 Y26-7) [S245 = C]: aynı faturada önceki Düzenle (art arda)
        if self.k250 and f["taksitli"] and delta and not once_:
            odenen_ = self._kendi_kart_odenen(a["fatura"], f)
            iadeli_ = bool(f.get("kucul")) or any(x["tur"] == "iade" and x.get("asil") == a["fatura"] and x["durum"] == "kesildi" for x in self.faturalar.values())
            if delta < 0 and self.mut != 348:
                if iadeli_ or (f.get("kapanis") and odenen_):
                    # bakım 26 (§38 Y26-4) SK-49 (UÇ): kapanmış + ödemeli kendi kartı / iadeli fatura — kararda yok
                    kendi_ = ("sus", "taksitli fatura %s Düzenle ile artırıldı — %s; kararda yok — BİLİNEN SINIR (kullanıcı kararı S250 = C) SK-49 (§38 Y26-4, §39 Y27-4)"
                              % (a["fatura"], "faturaya daha önce iade gelmiş (b)" if iadeli_ else "kendi kartı Borçta Kalsın ile kapanmış ve karta ödeme yapılmış (a)"))
                else:
                    # bakım 26 (§38 Y26-1 / Y26-2 / Y26-3) [S246 = B; S235 = B]: kendi kartı Düzenle'nin ödeme planıyla (aynı taksit sayısı / ilk vade) yeni tutarla yeniden kurulur; kapanmış (tahsilatsız)
                    # kart AÇIK kurulur (mutant 350 — S235 A: kapalı kalır); ödeme tek kuyrukta aynen (Y26-3 okuması)
                    kendi_ = "s246"
            elif delta > 0 and self.mut != 351:
                # bakım 27 (§39 Y27-1) [S249 = A — KULLANICI KURALIYLA ÖNERİ UYGULANDI]: kendi kartında Düzenle ile AZALTMA — kart Düzenle'nin ödeme planıyla yeni tutarla yeniden kurulur (bakım 26'nın SK-48 SUS'u
                # KALKTI; §36 KAPSAM (e) 'iade gibi' kendi kart için GEÇERSİZ); kollar (a) ödemeli, (b) Borçta Kalsın ile kapanmış tahsilatsız (S235 = B: AÇIK kurulur), (c) açık tahsilatsız; ödeme tek kuyrukta aynen,
                # yeni kart tutarını aşan kısım kuyruğun artığı = carinin avansı. Mutant 351: S249 B (iade gibi küçülme — bakım 24 / 25 kolu)
                if f.get("kapanis") and (odenen_ is None or odenen_ > 0) and self.mut != 357:
                    # bakım 27 (§39 Y27-2) SK-51 (UÇ): kapanmış VE ödemeli kendi kartı — KAPSAM'ın kollarında yok (açık mı kapalı mı kurulur); S250 = C'nin azaltma karşılığı — SUS
                    kendi_ = ("sus", "taksitli fatura %s Düzenle ile azaltıldı — kendi kartı Borçta Kalsın ile kapanmış ve %s; yeniden kurulan kartın açık mı kapalı mı kurulacağı kararda yok — "
                                     "KULLANICIYA SORULMALI SK-51 (§39 Y27-2)" % (a["fatura"], "carinin kuyruğu tanımsız (ödenen bilinmiyor)" if odenen_ is None else "karta ödeme yapılmış"))
                    self._iz15[f["cari"]].add("sk51")
                else:
                    kendi_ = "s249"
        if f["taksitli"] and self.k250:
            f["duzIz"] = True  # bakım 26: Düzenle görmüş taksitli faturanın kendi kartı kontrolde yazılır
        if isinstance(kendi_, tuple):
            f["s234sus"] = kendi_[1]
            f["_kendiSus"] = kendi_[1]
            self._iz15[f["cari"]].add("sk48")
        elif kendi_ in ("s246", "s249"):
            # bakım 27 (§39 Y27-1): S249 = A azaltmada da aynı yeniden kurma (S246 = B / S235 = B ailesi)
            f.setdefault("_ilkPlan", sum(p_[2] for p_ in self._taksit_plani(a["fatura"], f)))  # bakım 42: yalnız mutant 490'ın okuduğu iz (sonucu değiştirmez)
            f["planTutar"], f["kucul"], f["duz246"], f["s234et"] = yeni, {}, True, "BAŞ MİMAR"
            if kendi_ == "s249" and self.mut == 355 and odenen_:
                f["planTutar"] = max(yeni, odenen_)  # mutant 355: kart ödenen tutarın altına inmez (fazla avans olmaz)
            if f.get("kapanis") and self.mut != 350:
                f["kapanis"] = None  # S235 = B: kart açılır
            self._iz15[f["cari"]].add(kendi_)
        elif self.k250 and once_:
            # bakım 25 (§37 Y25-5 / Y25-8 (iii)): aynı faturada ikinci Düzenle (artış / fazla avanstan sonra) — kararda yok; bakım 26 (§38 Y26-7) [S245 = C]: HER art arda Düzenle (ör. 900 → 300 → 600)
            # ve kendi kartı yeniden kurulduktan sonraki Düzenle — kâhin susar; kartın / kendi kartının göstergeleri de (KAPSAM §4)
            f["s234sus"] = "fatura %s Düzenle ile ikinci kez değiştirildi (art arda Düzenle) — kararda yok — BİLİNEN SINIR (kullanıcı kararı S245 = C) SK-47 (§37 Y25-8 (iii), §38 Y26-7)" % a["fatura"]
            self._sk47_kartlar(a["fatura"], f, f["s234sus"])
        elif delta < 0 and self.k250:
            # bakım 25 (§37 Y25-6) [S242 = A]: artış kartı DEĞİŞTİRMEZ — faturanın kendi vadesiyle ayrı açık (Düzenle anında doğan kalem; kartın / taksitli faturanın kendi kartının içine girmez)
            self._onbellek = {}
            t250_ = self.tyk250(f["cari"])
            self._onbellek = {}
            kartli_ = [no_ for no_, tk_ in (t250_.get("tuketilen") or {}).items() if tk_.get(a["fatura"]) and self.kartlar.get(no_, {}).get("aktif")]
            if self.mut == 342 and not f["taksitli"]:
                # mutant 342 (S242 B): artış Mevcut Borç kartının son taksitine (bakım 26: taksitli faturada S246 = B kuralın kendisi — yalnız mutant 348'de buraya gelir)
                for no_ in kartli_[:1]:
                    kt_ = self.kartlar[no_]
                    items_ = list(kt_["items"])
                    items_[-1] = (items_[-1][0], items_[-1][1] - delta)
                    kt_["items"], kt_["toplam"] = items_, kt_["toplam"] - delta
            elif f["taksitli"] or kartli_:
                f["artis"], f["artisD"], f["artisS"] = -delta, t_, self.yeni_seq()
                self._iz15[f["cari"]].add("s242")
        elif delta > 0 and self.mut != 338 and self.k250:
            p = self._s234_plan(a["fatura"], delta)
            if isinstance(p, dict) and p["fazla"] > 0 and self.mut == 341:
                f["s234sus"] = "fatura %s Düzenle ile kartın açık kalanından fazla azaltıldı — fazlanın taşıyıcısı kararda yok — KULLANICIYA SORULMALI SK-42 (a) (§36 Y24-6)" % a["fatura"]
            else:
                self._s234_kaydet(f, p)
                if isinstance(p, dict):
                    # bakım 25 (§37 Y25-5) [S241 = A]: Düzenle kesintisinin karta (dış açığa ve kartın açık kalanına) sığmayan kısmı carinin avansı — iade kesintisi gibi
                    fz_ = delta - p["kucul"] - p.get("dis", 0)
                    if fz_ > 0:
                        f["duzFazla"], f["duzD"], f["duzS"] = fz_, t_, self.yeni_seq()
                        self._iz15[f["cari"]].add("s241")
        if f["taksitli"]:
            f.setdefault("planTutar", f["tutar"])
        if self.k250 and self.mut != 353:
            f["duzSay"] = f.get("duzSay", 0) + 1  # bakım 26 (§38 Y26-7): art arda Düzenle'nin izi (mutant 353 — S245 SUS yok: iz tutulmaz)
        f["tutar"], f["adet"] = yeni, adet
        if self.mut == 514:
            f["seq"] = self.yeni_seq()  # mutant 514 (§61 Y49-9 tersi): düzenlenen fatura sıranın sonuna gider
        self._ok_etiket[a["id"]] = (("BAŞ MİMAR", "§38 Y26-1 / Y26-2 S246 = B / S235 = B: kendi kartı Düzenle'nin ödeme planıyla yeniden kuruldu") if kendi_ == "s246" else
                                    ("BAŞ MİMAR", "§39 Y27-1 S249 = A: kendi kartı Düzenle'nin ödeme planıyla yeni tutarla yeniden kuruldu (azaltma; fazla ödeme avans)") if kendi_ == "s249" else
                                    ("BAŞ MİMAR", "§36 Y24-6 KAPSAM (e): kesilmiş faturanın Düzenle ile azaltılması (azaltılan tutar iade gibi)"))
        return "ok"

    def ks8_sinif(self, cari):
        """2.4.6 KS8 / KS9 etiket sınıfı (25.10 ~15:30 BAŞ MİMAR düzeltmesi: KS8.3 GERİ ALINDI; K-b tek FIFO [KULLANICI 5 dk] + KS8.1 / KS8.2 [BAŞ MİMAR]; K-a, K-c, K-d,
        K-e [KULLANICI 5 dk]). None: KS8 / KS9 sonucu etkilemiyor. "tam": sonuç yalnız önceden yazılmış kararlara bağlı → BAŞ MİMAR. "yaygin": kâhinin kararın susduğu noktada
        önerilen okumayı uyguladığı durumlar — aynı caride iki yönde iade (K9.1 BİLİNEN SINIR), tedarikçiden alınan evrakla geri tahsilat (K-e simetrisi), iadenin açık notu
        öbür bağsız kapatıcıların artanından ayrılamıyor (hangisinin açık kaldığı kararda yok; kâhin önce iade kapatır — §7 kural 5–6 / KS7 (a)), açık not ile karşı taraf
        yükümlülüğü AYNI tarihte (olay sınıfı sırası kararda yok — kâhin yazım sırası), kısmen geri ödenen (KS8.1 ikinci aşama) iade birden çok borcu kapatmıştı (hangisinin
        yeniden açılacağı kararda yok — kâhin en son kapatılanı açar)."""
        if not self.k246:
            return None
        G, Gp, nA, nB, izA, izB = self._geri_odemeler(cari)
        iadeler = [(ad, f["tutar"], f.get("geri", 0) + G.get(ad, 0)) for ad, f in self.faturalar.items()
                   if f["cari"] == cari and f["durum"] == "kesildi" and f["tur"] == "iade"]
        iadeler += [(xn, x["tutar"], G.get(xn, 0)) for xn, x in self.kapaticilar.items() if x["aktif"] and x["cari"] == cari and x["tur"] == "stok_iade"]
        alis = [xn for xn, x in self.kapaticilar.items() if x["aktif"] and x["cari"] == cari and x["tur"] == "alis_iade"]
        odeme_var = any(o["aktif"] and o["cari"] == cari for o in self.odemeler.values()) or any(e["durum"] == "ciro" and e["ciroCari"] == cari for e in self.evraklar.values())
        tahsilat_var = any(t["aktif"] and t["cari"] == cari for t in self.tahsilatlar.values())
        evrak_var = any(e["cari"] == cari and e["durum"] not in ("silindi", "karsiliksiz") for e in self.evraklar.values())
        kendi_geri = any(f["cari"] == cari and f["durum"] == "kesildi" and f.get("geri") for f in self.faturalar.values())
        if not ((iadeler and (odeme_var or kendi_geri)) or (alis and (tahsilat_var or evrak_var))):
            return None
        if (iadeler and alis) or (alis and evrak_var):
            return "yaygin"

        def tarihler(taraf):
            out = set()
            for f in self.faturalar.values():
                if f["cari"] == cari and f["durum"] == "kesildi" and ((taraf == "b" and f["tur"] == "alis") or (taraf == "a" and f["tur"] == "satis" and not f["taksitli"])):
                    out.add(f["tarih"])
            for h in self.hareketler.values():
                if h["cari"] == cari and h["aktif"] and (h["tur"] == ("alacak" if taraf == "b" else "borc") or (h["tur"] == "acilis" and h["yon"] == ("alacak" if taraf == "b" else "borc"))):
                    out.add(h["tarih"])
            if taraf == "a":
                out |= {x["tarih"] for x in self.kapaticilar.values() if x["aktif"] and x["cari"] == cari and x["tur"] == "stok_satis"}
            return out

        def tarih(ad):
            return self.faturalar[ad]["tarih"] if ad in self.faturalar else self.kapaticilar[ad]["tarih"]

        # (müşteri iadesi: notlar alacak tarafında, geri ödeme borç tarafında) · (alış iadesi: notlar borç tarafında, geri tahsilat alacak tarafında)
        for kalemler, notlar, geri, iz, rakip in ((self._iade_kalemleri(cari), nA, G, izA, "b"),
                                                  ([(None, xn, self.kapaticilar[xn]["tutar"]) for xn in alis], nB, Gp, izB, "a")):
            rakip_t = tarihler(rakip)
            for _, ad, t in kalemler:
                a = min(t, notlar.get(ad, 0))
                # 2.5.0 C14.1 (bakım 2): "açık not ile karşı taraf yükümlülüğü AYNI tarihte" nedeni düşer — iki yönde sıra vade → belge → yazım (S2 A + S68 A; EK-1 §1 adım 4 M1a)
                if a > 0 and (iz.get("kaynak", 0) > 1 or (tarih(ad) in rakip_t and not self.k250)):
                    return "yaygin"
                ikinci = geri.get(ad, 0) - a
                if 0 < ikinci < t - a and iz.get("kapanan", {}).get(ad, 0) > 1:
                    return "yaygin"
        return "tam"

    def evrak_ret(self, a):
        """UX18: bağ kurulamayan durumlar (ret ve kod) ya da None."""
        f = a.get("fatura")
        if not f:
            return None
        if not a.get("cari"):
            return ("ret", 400, "AJAN")           # carisiz evrak faturaya bağlanmaz
        F = self.faturalar[f]
        if F["cari"] != a["cari"]:
            return ("ret", 404, "KULLANICI")      # başka cari
        if F["durum"] == "taslak" or F["durum"] == "iptal":
            return ("ret", 409, "AJAN")
        if F["tur"] != "satis":
            return ("ret", 409, "KULLANICI")      # ters yön / iade belgesi
        if F["taksitli"]:
            return ("ret", 409, "KULLANICI")      # taksitli faturaya bağ yok
        return None

    def evrak(self, a):
        ret = self.evrak_ret(a)
        if ret:
            self.d("adim:%s:http" % a["id"], ret[1], "AJAN", "B2.4")
            return ("ret", ret[2])
        f = a.get("fatura")
        if f and self.faturalar[f]["tutar"] < kurus(a["tutar"]):
            self.etiketCari[a["cari"]].add("ux18-fazla")
        pay168 = self._s168_pay(a["id"], a["cari"], f, a.get("tarih", self.bugun)) if self.mut != 315 else None
        self.evraklar[a["ad"]] = {"cari": a["cari"], "tur": a.get("tur", "cek"), "tutar": kurus(a["tutar"]),
                                  "tarih": a.get("tarih", self.bugun), "seq": self.yeni_seq(), "fatura": f,
                                  "durum": "portfoy", "ciroCari": None, "kendi": False}
        if pay168 is not None:
            # bakım 20 (§31 Y20-2 (b)): faturaya bağlı evrak payı kadar şüpheliden (mutant 315: bağına bakılmadan tamamı — bakım 19)
            self.evraklar[a["ad"]]["s168"] = self._s25_dusen(pay168, kurus(a["tutar"]))
        return "ok"

    def karsiliksiz(self, a):
        e = self.evraklar[a["evrak"]]
        if e["durum"] != "portfoy":
            return ("ret", "PLAN")
        if self.k250 and a.get("cari") and e["cari"] is not None:
            raise SystemExit("C14.3: carili evrakın karşılıksızında cari seçilmez (program sormaz) — senaryo hatası (%s)" % a["id"])
        e["durum"] = "karsiliksiz"
        if self.k250 and e["cari"] is None:
            # C14.3 [KULLANICI S66 A, 06.11 12:16 — SK-2 kapandı]: program cariyi sorar; seçilirse cari borçlanır (bakiye + tutar; mizan B CH / A 101|121; kuyrukta AYRI borç
            # kalemi, belge günü = vade = karşılıksız günü — S1 A, EK-1 M1(c) A, S11 / S18), seçilmezse B 649 / A 101|121 (S49 geliri geri alınır). Mutant 217: seçilse de borçlanmaz.
            secilen = a.get("cari") if self.mut != 217 else None
            if secilen:
                e["karsiliksizCari"] = secilen
                e["karsiliksizTarih"] = a.get("tarih", self.bugun)
                e["karsiliksizSeq"] = self.yeni_seq()
        if not e["fatura"] or self.faturalar[e["fatura"]]["durum"] != "kesildi":
            # bağsız evrakın en eski kapamayla kapattığı faturaların yeniden açılması kullanıcı kararında açıkça yok (karar: bağlı,
            # kendi evrakı, faturayla ciro); kâhin değişmez Σ açık = cari bakiye [AJAN] ile açar → İNCELE
            self.etiketCari[e["cari"]].add("bagsiz-karsiliksiz")
        return "ok"

    def tahsil(self, a):
        e = self.evraklar[a["evrak"]]
        if e["durum"] != "portfoy":
            return ("ret", "PLAN")
        e["durum"] = "tahsil"
        self.kasa += e["tutar"]
        if self.mut != 19:
            self.kasa_hareket.append((a.get("tarih", self.bugun), e["tutar"], 0, None))
        return "ok"

    def ciro(self, a):
        e = self.evraklar[a["evrak"]]
        if e["durum"] != "portfoy":
            return ("ret", "PLAN")
        e["durum"] = "ciro"
        e["ciroCari"] = a["cari"]
        if self.k250:
            e["ciroTarih"], e["ciroSeq"] = a.get("tarih", self.bugun), self.yeni_seq()  # C13.4 (4): ciro kendi tarihinde bağsız ödeme
        return "ok"

    def evrak_sil(self, a):
        e = self.evraklar[a["evrak"]]
        e["silinmedenOnce"] = e["durum"]
        e["durum"] = "silindi"
        return "ok"

    def evrak_geri_yukle(self, a):
        e = self.evraklar[a["evrak"]]
        if "silinmedenOnce" not in e:
            return ("ret", "YAYGIN", "Silinenler'de bu evrak yok")  # 2.4.9 senaryolarının 2.4.6 kipi: C1.6 korumasız dünyada evrak zaten geri yüklendi
        e["durum"] = e.pop("silinmedenOnce")
        self.etiketCari[e["cari"]].add("geri-yukle")
        if self.k249:
            e["geriYuklendi"] = True
        return "ok"

    def bag_degistir(self, a):
        e = self.evraklar[a["evrak"]]
        yeni = a.get("fatura") or None
        if e["kendi"]:
            return ("ret", "YAYGIN")  # faturanın kendi (peşin) evrakı faturanın parçasıdır; bağı değiştirilemez
        if yeni:
            ret = self.evrak_ret({"fatura": yeni, "cari": e["cari"]})
            if ret:
                self.d("adim:%s:http" % a["id"], ret[1], "AJAN", "B2.4")
                return ("ret", ret[2])
        e["fatura"] = yeni
        self.etiketCari[e["cari"]].add("bag-degisti")
        return "ok"

    def _s206_kartlar(self, fad, f):
        """Bakım 21b (§33 Y21b-7 / Y21b-8): iptal edilecek satış faturasını İÇİNE ALMIŞ Taksitler'den açılmış Mevcut Borç kartları (stok satışıyla açılan kart değil) — [(kart, kod)]: "s206" (yalnız bu
        faturayı içine almış + Taksit Tahsilatı var — S206 = A), "SK-41 (a)" (başka kalem de içine almış), "SK-41 (b)" (tahsilatsız). Carinin kuyruğu iptalden önce tanımsızsa (C13.4 (11)) boş — bugünkü susma
        aynen. Durumu değiştirmez (önbellek boşalır)."""
        if f.get("tur", "satis") != "satis" or f["durum"] != "kesildi":
            return []
        cari = f["cari"]
        self._onbellek = {}
        t = self.tyk250(cari)
        self._onbellek = {}
        if t["neden"]:
            return []
        out = []
        for no, tk in sorted((t.get("tuketilen") or {}).items()):
            kt = self.kartlar.get(no)
            if fad not in tk or not kt or not kt["aktif"] or kt["cari"] != cari or not kt.get("api") or not kt["mevcut"] or kt.get("satis") is not None:
                continue
            if set(tk) != {fad}:
                out.append((no, "SK-41 (a)"))
            elif not any(x["aktif"] for x in kt["tasinan"]):
                out.append((no, "SK-41 (b)"))
            else:
                out.append((no, "s206"))
        return out

    def fatura_iptal(self, a):
        f = self.faturalar[a["fatura"]]
        kendi = [e for e in self.evraklar.values() if e["kendi"] and e["fatura"] == a["fatura"] and e["durum"] != "silindi"]
        if any(e["durum"] != "portfoy" for e in kendi):
            return ("ret", "YAYGIN")  # faturayla alınan evrak işlem görmüşse önce o geri alınır
        s206 = self._s206_kartlar(a["fatura"], f) if self.k250 else []  # bakım 21b (§33 Y21b-7 / Y21b-8): iptalden ÖNCE — faturayı içine alan Taksitler kartları
        if self.k250 and f.get("tur", "satis") == "satis" and f["durum"] == "kesildi":
            self._onbellek = {}
            t45_ = self.tyk250(f["cari"])
            self._onbellek = {}
            for no_, adaylar_ in sorted((t45_.get("s200sec") or {}).items()):
                kt0_ = self.kartlar.get(no_)
                if a["fatura"] in adaylar_ and kt0_ and kt0_["aktif"] and self.mut == 352:
                    # bakım 25 (§37 Y25-7): §3'ün kendi örneği — kartın hangi faturayı aldığı açıkça yok: aday faturanın iptali kartı kapatır mı (S206) değiştirmez mi — SUS (SK-45)
                    # bakım 26 (§38 Y26-6) [S243 = A]: SUS KALKTI — seçilen (en eski) faturanın iptali S206 / S210 / S211, seçilmeyeninki kartı değiştirmez; yalnız mutant 352 SUSAR
                    kt0_["_s234susKart"] = ("Mevcut Borç kartı %s açılırken (S200) birden çok fatura adaydı (%s) — kartın hangi faturayı içine aldığı kararlarda açıkça yok; aday faturanın (%s) iptali — "
                                            "KULLANICIYA SORULMALI SK-45 (§37 Y25-7)" % (no_, ",".join(adaylar_), a["fatura"]))
                    self._iz15[f["cari"]].add("sus25")
                    s206 = [x for x in s206 if x[0] != no_]
            if self.mut == 343 and not s206 and not any(a["fatura"] in tk_ for tk_ in (t45_.get("tuketilen") or {}).values()):
                # mutant 343 (§3): kartın içine ALMADIĞI faturanın iptali carinin Taksitler kartını fatura tutarı kadar (son taksitten) küçültür
                for no_, kt_ in sorted(self.kartlar.items()):
                    if kt_["aktif"] and kt_["cari"] == f["cari"] and kt_.get("api") and kt_["mevcut"] and kt_.get("satis") is None:
                        x_, items_ = f["tutar"], list(kt_["items"])
                        for i_ in reversed(range(len(items_))):
                            y_ = min(items_[i_][1], x_)
                            items_[i_] = (items_[i_][0], items_[i_][1] - y_)
                            x_ -= y_
                        kt_["toplam"] -= f["tutar"] - x_
                        kt_["items"] = items_
                        break
        for e in kendi:
            e["durum"] = "silindi"  # faturanın kendi evrakı faturayla birlikte kalkar [YAYGIN]
            self.etiketCari[f["cari"]].add("kendi-evrak-iptal")
        if f.get("tur") == "iade" and f.get("s234") and f["durum"] == "kesildi" and self.k250:
            # bakım 24 (§36 Y24-5) [BAŞ MİMAR KAPSAM (c)]: iade iptal edilince kart aynı tutarda geri büyür — küçülmenin tersi (aynı taksitler); mutant 336: büyümez, 337: son taksite
            p = f["s234"]
            hedef_var = (p["tur"] == "kart" and self.kartlar.get(p["no"], {}).get("aktif")) or (p["tur"] == "fatura" and self.faturalar[p["no"]]["durum"] == "kesildi")
            if hedef_var and self.mut != 336 and p["tur"] != "dis55":
                self._s234_uygula(p, +1)
        if self.mut == 471 and f.get("tur") == "iade" and f.get("kldk2") and f.get("kc40kad") and "kc40acik" not in f and f["durum"] == "kesildi":
            # mutant 471 (§53 Y41-1 (e) tersi): iptal edilen kilitten sonraki iadenin kestiği taksitler geri yazılmaz — kart o taksitlerden küçülmüş kalır
            asil_ = self.faturalar[f["asil"]]
            no_ = {p0_[0]: j_ for j_, p0_ in enumerate(self._taksit_plani(f["asil"], asil_))}
            parca_ = sorted((no_[k_], v_) for k_, v_ in f["kc40kad"].items() if v_ and k_ in no_)
            self._s234_uygula({"tur": "fatura", "no": f["asil"], "parca": parca_, "kucul": sum(v_ for _j, v_ in parca_)}, -1)
        f["durum"] = "iptal"
        if f.get("tur") == "iade":
            self._k55_yenile(f["cari"])
        if self.mut == 322:
            # mutant 322 (bakım 21 — §32 Y21-4): iptal edilen faturanın carisinin kart tahsilatları kaybolur (doğrusu: S15 = A — kartın tahsilatları carinin bağsız alacağı olur)
            for t in self.tahsilatlar.values():
                if t["cari"] == f["cari"] and t.get("kart") and t["aktif"]:
                    t["aktif"] = False
        for no, kod in s206:
            # bakım 21b (§33 Y21b-7) [KULLANICI KURALIYLA ÖNERİ UYGULANDI S206 = A; S15 = A]: kart KAPANIR, kartın Taksit Tahsilatları carinin bağsız alacağı (kendi tarihinde — C13.4 (3) / (4)).
            # Y21b-8: çok kalemli (SK-41 (a)) / tahsilatsız (SK-41 (b)) kart kararda yok — kart açık kalır, carinin kuyruğu bugünkü C13.4 (11) susmasıyla (nedeni SK-41). Mutantlar 323 (S206 B: kart açık
            # kalır), 324 (sınır yok: SK-41 kartı da kapanır).
            # bakım 22 (§34 Y22-1 / Y22-2) [KULLANICI KURALIYLA ÖNERİ UYGULANDI S210 = A, S211 = A]: çok kalemli (SK-41 (a)) ve tahsilatsız (SK-41 (b)) kart da KAPANIR — kartın tükettiği
            # öbür kalemler (elle Borç) kendi vadesiyle carinin kuyruğunda, tahsilatları avans (bakım 21b'nin SK-41 susması kalktı). Mutantlar 326 / 327 (bakım 21b davranışı: açık kalır),
            # 328 (kapanan kartın tahsilatı düşer).
            kt = self.kartlar[no]
            if kt.get("kapanis"):
                kt["_s226"] = True  # bakım 24 (§36 Y24-8) [KAPSAM (d) — S226 = C]: kapanmış kart küçülmez / kapanmaz — carinin kuyruğu SUS (BİLİNEN SINIR)
                continue
            if kod == "s206" and self.mut == 323:
                continue
            if (kod == "SK-41 (a)" and self.mut == 326) or (kod == "SK-41 (b)" and self.mut == 327):
                kt["_sk41"] = kod
                self._iz15[f["cari"]].add("sk41")
                continue
            kt["aktif"] = False
            kt["s206"] = True
            kt["s206kod"] = {"s206": "S206 = A", "SK-41 (a)": "S210 = A", "SK-41 (b)": "S211 = A"}[kod]
            for t in kt["tasinan"]:
                if t["aktif"] and t.get("kart") == no:
                    if kod != "s206" and self.mut == 328:
                        t["aktif"] = False  # mutant 328: kapanan kartın tahsilatı carinin alacağından düşer
                        continue
                    t["kart"] = None
                    t["s206kart"] = no
            self._iz15[f["cari"]].add("s206" if kod == "s206" else "s210")
        if s206:
            self._onbellek = {}
        if any(e["fatura"] == a["fatura"] and e["durum"] != "silindi" for e in self.evraklar.values()):
            self.etiketCari[f["cari"]].add("iptal-bag-duser")
        return "ok"

    # ───────────────────────── /3 kontrol yardımcıları
    def elle_kuyrukta(self, cari, taraf):
        """S1: carinin o tarafının kuyruğunda elle kayıt (Borç/Alacak) ya da Açılış var mı."""
        for h in self.hareketler.values():
            if h["cari"] != cari or not h["aktif"]:
                continue
            if taraf == "borc" and (h["tur"] == "borc" or (h["tur"] == "acilis" and h["yon"] == "borc")):
                return True
            if taraf == "alacak" and (h["tur"] == "alacak" or (h["tur"] == "acilis" and h["yon"] == "alacak")):
                return True
        return False

    @staticmethod
    def _gun(iso):
        import datetime
        return datetime.date.fromisoformat(iso)

    def _iso_hucre(self, metin):
        t = str(metin or "").strip()
        if len(t) == 10 and t[2] == "." and t[5] == ".":
            return "%s-%s-%s" % (t[6:], t[3:5], t[:2])
        return t if tarih_mi(t) else None

    def kontrol_c1(self, k):
        """2.4.9 C1 denetimleri (KARARLAR.md §12): silme denenen / pasife alınan / geri yüklenen carinin listede olup olmadığı, Silinenler'de olup olmadığı, Sil düğmesinin açık olup olmadığı
        (hareketsiz mi) ve pasifliği; silinen / geri yüklenen taslak faturanın listede olup olmadığı."""
        for ad in sorted(self.c1_izlenen):
            c = self.cariler[ad]
            if c.get("y2Kalkti"):
                continue  # B1.6 kalıcı kalkış — Silinenler'i kâhin denetlemez (kararda yok); var aşağıda
            if c.get("silindi"):
                self.d("%s:cari:%s:var" % (k, ad), False, "KULLANICI", "C1.2 hareketsiz cari silindi — listede yok")
                self.d("%s:cari:%s:silinenlerde" % (k, ad), bool(c.get("silinenlerde")), "BAŞ MİMAR", "C1.2 §5 Y1: silinen cari Silinenler'de (geri yüklenebilir)")
                continue
            neden = self.c1_hareketler(ad)
            self.d("%s:cari:%s:var" % (k, ad), True, "KULLANICI", "C1.1 / C1.7: cari listede (hareketli cari silinmez; geri yüklenen cari listede)")
            self.d("%s:cari:%s:silinenlerde" % (k, ad), False, "BAŞ MİMAR", "C1.7: listedeki cari Silinenler'de değil")
            ilkeyle = bool(neden) and all(x[1] for x in neden)
            self.d("%s:cari:%s:silinebilir" % (k, ad), not neden, "BAŞ MİMAR" if ilkeyle else "KULLANICI",
                   "C1.1 / C1.2 KARAR A: Sil düğmesi yalnız hiç hareketi olmayan caride açık (nedeni görünür yazı)" + (" — hareket: %s" % ",".join(sorted(set(x[0] for x in neden))) if neden else ""))
            self.d("%s:cari:%s:pasif" % (k, ad), bool(c.get("pasif")), "BAŞ MİMAR", "C1.9 §5 G1: Pasife Al")
        for fad in sorted(self.fatura_sil_izlenen):
            self.d("%s:fatura:%s:var" % (k, fad), self.faturalar[fad]["durum"] != "silindi", "YAYGIN", "C1.4 dil eki: silinen taslak fatura listede yok, geri yüklenen listede")

    def kontrol_v3(self, a, k):
        """/3 madde 6 (K6.1–K6.4 + S1) denetimleri ve fatura/evrak takvim kalemleri."""
        import datetime
        bugun = self._gun(self.bugun)
        ufuk = (bugun + datetime.timedelta(days=UFUK_GUN)).isoformat()
        vt_ufuk = (bugun + datetime.timedelta(days=UFUK_GUN - 1)).isoformat()  # Vade Takip "open": ufkun kesin içi (sınır günü denetlenmez)
        proj_son = (bugun + datetime.timedelta(days=30)).isoformat()
        ajan_neden = {"ux18-fazla", "iptal-bag-duser", "geri-yukle", "bag-degisti", "iade", "kendi-evrak-iptal", "bagsiz-karsiliksiz"}
        kalan_cache = {}
        kalem_say, sayim_kesin, proj_mut = 0, True, 0
        p_min, p_max, p_gecikmis = 0, 0, False  # 2.4.6 KS10: projeksiyondaki cari kalemleri (sınır günü ÇATAL) ve gecikmiş kalem var mı
        for hn, h in self.hareketler.items():
            c = self.cariler.get(h["cari"])
            if not c or c.get("silindi"):
                continue
            if h["tur"] in ("tahsilat", "odeme"):
                if h["aktif"] and h.get("gonderilen"):
                    # K6.1: tahsilat/ödeme alan taşımaz — gönderilirse kaydedilmez (alan boş ya da yanıtta hiç yok)
                    for alan in ("vade", "beklenen"):
                        self.d("%s:hareket:%s:%s" % (k, hn, alan), "gönderildi" if self.mut == 89 else {"catal": ["", "alan yok"]}, "BAŞ MİMAR",
                               "K6.1 tahsilat/ödeme Vade / Beklenen Ödeme Tarihi taşımaz (gönderilirse kaydedilmez)")
                if self.k250 and h["tur"] == "odeme":
                    # bakım 5 C17 [KULLANICI S96 A]: verilen, karşılığı gelmemiş avans takvim / zil / Vade Takip / nakit akışında AYRI KALEM ("Tahsil Edilecek Borç", ödeme gününde vadeli)
                    if self.s130(h["cari"])["iz"] == "sus":
                        sayim_kesin = False  # bakım 14 (§25 Y14-6 (a)) SK-27: şüpheli kayıtlı caride verilen avans kalemi — S130 görünümü yazılmaz
                        continue
                    av = self.avans_kalemi(hn)
                    if av is None:
                        sayim_kesin = False  # avansı tanımsız cari (net görünüm / S98 kurulamıyor) — kalem ve sayaç yazılmaz
                        continue
                    if self.mut == 235:
                        av = 0  # S96 B: avans kalem değil
                    s130_o = self.s130(h["cari"])
                    av_s136 = False
                    if s130_o["iz"] == "alan" and ("avans:" + hn) in s130_o["gorunen"]:
                        # bakım 15 (§26 Y15-2) [KULLANICI S136 A]: verilen avans kaleminden de Şüpheli Alacağa alınan tutar kuyruk sırasıyla düşer (görünen tutar)
                        av_s136 = s130_o["gorunen"]["avans:" + hn] != av
                        av = s130_o["gorunen"]["avans:" + hn]
                    o_ = h["ref"]
                    tarih = self._ertesi5(o_["tarih"]) if self.mut == 238 else o_["tarih"]
                    gun = (self._gun(tarih) - bugun).days
                    nedenler_o = self.etiketCari[h["cari"]] & ajan_neden
                    et_o = "AJAN" if nedenler_o else ("YAYGIN" if self.ks8_sinif(h["cari"]) == "yaygin" else "KULLANICI")
                    if av_s136 and et_o != "AJAN":
                        et_o = "KULLANICI"
                    kural_o = "C17 S96 A: verilen, karşılığı gelmemiş avans ayrı kalem — 'Tahsil Edilecek Borç', ödeme gününde vadeli, tutar netleşmemiş kalan (Y5-6); kalemi kapatmış Ödeme kalem değil"
                    if av > 0 and tarih <= ufuk:
                        kalem = {"amount": av, "dueDate": tarih, "direction": "in", "label": self._g8_etiket(h["cari"]),
                                 "state": "overdue" if gun < 0 else "today" if gun == 0 else "upcoming", "days": gun, "cari": h["cari"], "person": c["isim"]}
                        kalem_say += 1
                    else:
                        kalem = "yok"
                    self.d("%s:takvim:hareket:%s" % (k, hn), kalem, et_o, kural_o)
                    if kalem != "yok" and tarih <= vt_ufuk:
                        self.d("%s:vadeTakip:hareket:%s" % (k, hn), {"amount": av, "date": tarih, "direction": "in"}, et_o, kural_o + " · Vade Takip aynı kalem")
                    elif av <= 0:
                        self.d("%s:vadeTakip:hareket:%s" % (k, hn), "yok", et_o, kural_o + " · Vade Takip aynı kalem")
                    if self.k246:
                        pvar = av > 0 and tarih <= proj_son
                        self.d("%s:projeksiyon:hareket:%s" % (k, hn), {"amount": av, "date": tarih, "direction": "in"} if pvar else "yok",
                               "YAYGIN" if (pvar and tarih < self.bugun and et_o == "KULLANICI") else et_o, kural_o + " · Nakit Akış Projeksiyonu (KS10 penceresi, gecikenler dahil — K-P1)")
                        if pvar:
                            p_max += 1
                            p_min += 1
                            p_gecikmis = p_gecikmis or tarih < self.bugun
                continue
            self.d("%s:hareket:%s:var" % (k, hn), bool(h["aktif"]), "BAŞ MİMAR", "K6.4 Silinenler / geri yükleme (kayıt kimliği aynı)")
            if not h["aktif"]:
                self.d("%s:takvim:hareket:%s" % (k, hn), "yok", "BAŞ MİMAR", "K6.3 silinen kayıt kalem değildir")
                if self.k246:
                    self.d("%s:projeksiyon:hareket:%s" % (k, hn), "yok", "BAŞ MİMAR", "KS10 (madde 11): silinen kayıt projeksiyon kalemi değildir")
                continue
            kartlar_c = [kt for kt in self.kartlar.values() if kt["aktif"] and kt["cari"] == h["cari"]]
            kapsam, kart_odemeli = 0, False
            if self.k250 and self.tyk250(h["cari"])["neden"]:
                sayim_kesin = False
                continue  # C13.4 (11) tanımsız cari
            nd = self.net_durum(h["cari"]) if self.k250 else ("tek", None)
            if nd[0] == "tanimsiz":
                # C16.2: karşı yönlü kalemli caride net görünüm kurulamıyor (yalın değil / okumalar ayrışıyor) — Kalan, takvim, Vade Takip, projeksiyon YAZILMAZ; saklanan alanlar yazılır
                sayim_kesin = False
                self.d("%s:hareket:%s:vade" % (k, hn), h["vade"], "BAŞ MİMAR", "K6.2 hareketlerde Vade Tarihi (boş = yok)")
                self.d("%s:hareket:%s:beklenen" % (k, hn), h["beklenen"], "BAŞ MİMAR", "K6.2 hareketlerde Beklenen Ödeme Tarihi (boş = yok)")
                continue
            t_s110 = self.tyk250(h["cari"]) if (self.k250 and kartlar_c) else None
            if t_s110 is not None and t_s110.get("s110"):
                # bakım 8 (§20 Y8-2 / Y8-4) [KULLANICI S110 A]: kartların kapsamı kalem kalem belli — Kalan defter kalanı (C13.4 (7)), takvim / Vade Takip / projeksiyon tutarı = kuyruk kalanı
                # (kartın tükettiği kalem 0, öbürleri kendi kalanıyla); K6.5'in "tek elle kayıt, faturasız" tanım alanı gerekmez. Sayaç yazılmaz (taksit kalemlerinin sayaçtaki kimliği bilinmiyor).
                sayim_kesin = False
                kalan = self.kalanlar(h["cari"]).get(hn, h["tutar"])
                kapsam = max(0, kalan - t_s110["kuyruk"].get(hn, kalan))
                kart_odemeli = False
            elif kartlar_c:
                # K6.5 [BAŞ MİMAR] "Carinin Mevcut Borcu" kartı: Kalan kapsanan kısmı İÇERİR (defter kalanı — kartın ödemeleri de kapamada [YAYGIN PLAN §4.3/2 1b]);
                # takvim / Vade Takip tutarı = Kalan − kartın açık kapsamı (kapsanan borç kartın taksitleriyle bir kez). Tanımlı yalnız: kartların hepsi mevcut borç kartı,
                # carinin tek etkin elle kaydı / açılışı (borç yönlü), faturasız — öbür durumlar tanımsız (denetlenmez).
                tek = [x for x, y in self.hareketler.items() if y["cari"] == h["cari"] and y["aktif"] and y["tur"] in ("acilis", "borc", "alacak")]
                faturali = any(f["cari"] == h["cari"] and f["durum"] == "kesildi" for f in self.faturalar.values())
                if not (all(kt["mevcut"] for kt in kartlar_c) and len(tek) == 1 and not faturali and h["yon"] == "borc"):
                    sayim_kesin = False
                    continue
                if self.k250:
                    # C13.4 (7): kart ödeneni kuyruktan (S50 payı dahil), Kalan defter kalanı (kuyruk kalanı + tüketilen − kartın ödenen kısmı — K6.5 (a) aynen)
                    kart_no = {id(x): n_ for n_, x in self.kartlar.items()}
                    odenen = [sum(self.kart_odenen(kart_no[id(kt)], kt)) for kt in kartlar_c]
                    kalan = self.kalanlar(h["cari"]).get(hn, h["tutar"])
                else:
                    odenen = [sum(t["tutar"] for t in kt["tasinan"]) + kt.get("parca", 0) for kt in kartlar_c]
                    kalan = max(0, h["tutar"] - sum(t["tutar"] for t in self.tahsilatlar.values() if t["aktif"] and t["cari"] == h["cari"]))
                kapsam = sum(max(0, kt["toplam"] - o) for kt, o in zip(kartlar_c, odenen))
                kart_odemeli = any(odenen)
                if self.mut == 113:
                    kalan = max(0, kalan - kapsam)
            else:
                if h["cari"] not in kalan_cache:
                    kalan_cache[h["cari"]] = self.kalanlar(h["cari"])
                kalan = kalan_cache[h["cari"]].get(hn, h["tutar"])
            etkin = kalan if (self.mut == 112 or not kartlar_c) else max(0, kalan - kapsam)  # takvim / Vade Takip tutarı
            capraz = self.elle_kuyrukta(h["cari"], "borc") and self.elle_kuyrukta(h["cari"], "alacak")
            sinif = self.ks8_sinif(h["cari"])  # 2.4.6 KS8 / KS9 (None 2.4.5'te)
            nedenler = self.etiketCari[h["cari"]] & ajan_neden - ({"iade"} if sinif == "tam" else set())
            et = "AJAN" if nedenler else ("YAYGIN" if (kart_odemeli or sinif == "yaygin") else "BAŞ MİMAR")
            if nd[0] == "net" and et == "BAŞ MİMAR":
                et = "KULLANICI"  # C16.2 [KULLANICI S92 A]: karşı yönlü kalemler kendi tarihinde netleşir — Kalan / takvim / Vade Takip net
            self.d("%s:hareket:%s:kalan" % (k, hn), kalan, et, ("C13.4 TYK: Kalan = tutar − kuyruk dağıtımı (S2 vade sırası, (1) ödeme gününde açık borca, S50 taksitler aynı kuyrukta)" if self.k250 else
                   "S1 FIFO: Kalan = tutar − en eskiden dağıtılan bağsız ödemeler (tek kuyruk, kayıt tarihi + yazım sırası)")
                   + ((" · C17 S98 A: verilen avans kalemdir — gelen bağsız alacak avansı ve kalemleri tek vade sırasıyla kapatır (Y5-2)" if nd[1].get("kaynak") == "S98" else
                       " · C16.2 S92 A net görünüm: karşı yönlü kalemler kendi belge tarihinde netleşir (S2 sırası; faturanın belge durumu ayrı — (5)); C17 S95 / S97 / S98 A (Y5-1)") if nd[0] == "net" else
                      " · KS2: aynı caride iki taraf — elle Alacak karşı taraf yükümlülüğü, mahsup yok" if capraz else ""))
            self.d("%s:hareket:%s:vade" % (k, hn), h["vade"], "BAŞ MİMAR", "K6.2 hareketlerde Vade Tarihi (boş = yok)")
            self.d("%s:hareket:%s:beklenen" % (k, hn), h["beklenen"], "BAŞ MİMAR", "K6.2 hareketlerde Beklenen Ödeme Tarihi (boş = yok)")
            # bakım 14 (§25 Y14-1 / Y14-4) [KULLANICI S130 A]: Şüpheli Alacağa alınmış (Değersiz yazılmamış, tahsil edilmemiş) tutar 'Tahsil Edilecek' kalemlerinden en eskiden düşer — Kalan
            # (defter) DEĞİŞMEZ; takvim / Vade Takip / projeksiyon tutarı görünen tutar. SUS (SK-27 / SK-28): kalem yazılmaz, sayaç bilinmiyor.
            s130_ = self.s130(h["cari"]) if self.k250 else None
            if s130_ and s130_["iz"] == "sus":
                sayim_kesin = False
                continue
            if s130_ and s130_["iz"] == "alan" and h["yon"] == "borc":
                etkin = s130_["gorunen"].get(hn, etkin)
                et = "KULLANICI"
            # K6.3 takvim / zil kalemi
            if self.mut == 81:
                tarih = h["vade"] or h["beklenen"]
            elif self.mut == 85:
                tarih = h["vade"]
            else:
                tarih = h["beklenen"] or h["vade"]
            # C16.1 [KULLANICI S91 A, 06.11 19:33]: vadesiz kayıt (Vade de Beklenen de yok) kayıt gününde vadeli kalemdir — takvim / zil / Vade Takip / projeksiyon kalemi olur
            # (K6.3'ün "Vade ya da Beklenen Ödeme Tarihi'li" koşulunun yerine; kayıt günü "today" 0, ertesi gün "overdue" −1). Mutant 224 (S91 B): K6.3 aynen; 225: günü ertesi gün.
            s91 = self.k250 and not tarih and self.mut != 224
            if s91:
                tarih = self._s91_gun(h["tarih"])
            acik_mi = etkin > 0 or self.mut == 84
            if tarih and etkin > 0 and tarih <= proj_son:
                proj_mut += 1
            # KS5 [BAŞ MİMAR]: ufuk geçmişin tamamı + bugün + 7 gün DAHİL (days <= 7); mutant 106: bugün+7 hariç
            if acik_mi and tarih and (tarih <= ufuk or self.mut == 83) and not (self.mut == 106 and tarih == ufuk) and not h.get("odendiSay"):
                yon = "in" if h["yon"] == "borc" else "out"
                etiket = ("Tahsil Edilecek Borç" if yon == "in" else "Ödenecek Borç") + (" (Ödeme Sözü)" if h["beklenen"] and self.mut != 82 else "")
                if self.mut == 100:
                    yon = "out" if yon == "in" else "in"
                gun = (self._gun(tarih) - bugun).days if self.tarih_gecerli(tarih) else 0  # biçimsiz tarih yalnız mutant 102 dünyasında
                kalem = {"amount": h["tutar"] if self.mut == 80 else etkin, "dueDate": tarih, "direction": yon, "label": etiket,
                         "state": "overdue" if gun < 0 else "today" if gun == 0 else "upcoming", "days": gun, "cari": h["cari"], "person": c["isim"]}
                kalem_say += 1
            else:
                kalem = "yok"
            et_k = "BAŞ MİMAR" if kartlar_c and et == "YAYGIN" else et  # K6.5: kart kapsamı düşülmüş tutar kartın ödemelerinden bağımsız (Σ = bakiye)
            if s91 and kalem != "yok" and et_k == "BAŞ MİMAR":
                et_k = "KULLANICI"  # C16.1 [KULLANICI S91 A]
            kalem_d, et_t = kalem, et_k
            vade_etkin = h["vade"] or h["tarih"]
            ek_k = " · C16.1 S91 A: vadesiz kayıt kayıt gününde vadeli kalem (gün = kayıt günü)" if s91 else ""
            if nd[0] == "net":
                ek_k += " · C16.2 S92 A: tutar NET Kalan (karşı yönlü kalemler kendi belge tarihinde netleşir; C17 S95–S98 A)" if nd[1].get("kaynak") != "S98" else " · C17 S98 A: tutar iki yönlü kuyruğun kalanı (verilen avans kalemdir)"
            # bakım 3 sınır mutantları: 223 (M1f B) vade günü vadesi geçmiş sayılır (v ≤ bugün); 221 söz vadeden önce de (Beklenen ≤ v dahil) gün sayısı vadeden
            v_gecmis = vade_etkin <= self.bugun if self.mut == 223 else vade_etkin < self.bugun
            soz_vadeden_sonra = True if self.mut == 221 else (h["beklenen"] or "") > vade_etkin
            if self.k250 and kalem != "yok" and h["beklenen"] and tarih == h["beklenen"] and v_gecmis and soz_vadeden_sonra:
                # mutant 222: gün sayısı vade ERTESİNDEN (bir gün eksik)
                gec = dict(kalem, state="overdue", days=(self._gun(vade_etkin) - bugun).days + (1 if self.mut == 222 else 0))
                if h["beklenen"] > self.bugun:
                    # C14.2 [KULLANICI S67 A, 06.11 12:16 — SK-3 kapandı]: vadesi geçmiş (vade < bugün; vadesiz → belge günü, S1 A; vade günü gecikmiş değil, M1f) borca ileri tarihli
                    # Ödeme Sözü varken kalem söz gününde durur (dueDate = Beklenen, K6.3), durumu "Gecikmiş", gün sayısı vadeden (v − bugün). İki yön (metin yön ayırmıyor).
                    # Mutant 215 (S67 B): durum ve gün sayısı söz tarihine göre (K6.3).
                    if self.mut != 215:
                        kalem_d, et_t = gec, (et_k if et_k in ("AJAN", "YAYGIN") else "KULLANICI")
                        ek_k = " · C14.2 S67 A: vadesi geçmiş borca ileri tarihli sözde durum Gecikmiş, gün sayısı vadeden"
                else:
                    # C15.1 [KULLANICI S69 A, 06.11 13:09 — SK-5 kapandı]: söz günü (Beklenen = bugün) ve söz geçmiş (vade < Beklenen < bugün) — kalem söz gününde, her zaman "Gecikmiş",
                    # gün sayısı VADEDEN (vade 05.06, söz 15.06 → 15.06'da −10, 16.06'da −11). Kapsam söz > vade (Y3-1: S69 "S67'nin sınırı"; SK-5 A "söz vadeden sonraysa");
                    # Beklenen ≤ vade ve vade ≥ bugün K6.3 aynen (C15.2). Mutant 219 (S69 B): söz günü "today" 0, söz geçince sözden (K6.3); mutant 220 (söz günü sınırı kayar):
                    # yalnız söz GEÇMİŞSE S69, söz günü K6.3 "today" 0.
                    if self.mut != 219 and not (self.mut == 220 and h["beklenen"] == self.bugun):
                        kalem_d, et_t = gec, (et_k if et_k in ("AJAN", "YAYGIN") else "KULLANICI")
                        ek_k = " · C15.1 S69 A: vadesi geçmiş borçta söz günü / söz geçmiş — durum Gecikmiş, gün sayısı vadeden"
            if self.k250 and kalem != "yok" and h.get("vade") and h["vade"] >= self.bugun and h.get("beklenen") and h["beklenen"] < self.bugun:
                # bakım 15 (§26 Y15-16) [KULLANICI S149 = C — BİLİNEN SINIR]: vadesi gelmemiş, sözü geçmiş kalemin durumu / gün sayısı (takvim 'Gecikmiş, sözden' ↔ vade gelene kadar değil) yazılmaz
                self.belirsiz.append("%s: takvim kalemi %s (cari %s) tanımsız (2.5.0 §26 Y15-16): vadesi gelmemiş, Ödeme Sözü günü geçmiş — BİLİNEN SINIR (kullanıcı kararı S149 = C) S149" % (k, hn, h["cari"]))
                self._iz15[h["cari"]].add("s149")
                self._s149_k.setdefault(k, set()).add(h["cari"])  # bakım 19 (§30 Y19-5 (3)): bu kontrolde takvim kalemi SUS olan cari — `_sus17` takvim pencere toplamını da susturur
            else:
                self.d("%s:takvim:hareket:%s" % (k, hn), kalem_d, et_t, "K6.3 Kalan > 0 ve Vade / Beklenen Ödeme Tarihi'li elle kayıt kalemdir; tarih = Beklenen varsa o; tutar = Kalan"
                       + (" − Mevcut Borç kartının açık kapsamı (K6.5)" if kartlar_c else "") + "; ufuk geçmiş + 7 gün" + ek_k)
            if kalem != "yok" and tarih <= vt_ufuk:
                self.d("%s:vadeTakip:hareket:%s" % (k, hn), {"amount": kalem["amount"], "date": tarih, "direction": kalem["direction"]}, et_k,
                       "K6.3 Vade Takip (Anlık Durum) aynı kalemleri gösterir")
            elif kalem == "yok" and not (acik_mi and tarih):
                self.d("%s:vadeTakip:hareket:%s" % (k, hn), "yok", et_k, "K6.3 kalem olmayan kayıt Vade Takip'te yok")
            if self.k246:
                # KS10 [BAŞ MİMAR, 2.4.6 madde 11 "Nakit Akış Projeksiyonu'na cari vadeli borç kalemleri (madde 6'nın Vade / Beklenen Ödeme Tarihi; FIFO kalanı; aynı borç
                # kartın taksitleriyle bir kez — K6.5 (1))"]: K6.3 kalemi projeksiyonda — tarih = Beklenen Ödeme Tarihi varsa o, yoksa Vade Tarihi (K6.3 dueDate); tutar =
                # FIFO Kalan − Mevcut Borç kartının açık kapsamı (takvimdeki tutar); yön in / out. Pencere: koşucunun isteği (bugün → bugün + 30, gecikenler dahil); sınır günü
                # (bugün + 30) ÇATAL [YAYGIN]; vadesi geçmiş kalem gecikenlerde [YAYGIN — KARAR GEREKİR K-P1]. Mutantlar 122–125, 127, 128.
                ptarih = (h["vade"] or h["beklenen"]) if self.mut == 124 else (h["beklenen"] or h["vade"])
                if self.k250 and not ptarih and self.mut != 224:
                    ptarih = self._s91_gun(h["tarih"])  # C16.1 [KULLANICI S91 A]: vadesiz kayıt nakit akışında kayıt gününde kalem
                ptutar = h["tutar"] if self.mut == 123 else (kalan if (self.mut == 125 and kartlar_c) else etkin)
                pvar = (self.mut != 122 and ptutar > 0 and bool(ptarih) and self.tarih_gecerli(ptarih) and (ptarih <= proj_son or self.mut == 127)
                        and not (self.mut == 128 and ptarih < self.bugun))
                pk = {"amount": ptutar, "date": ptarih, "direction": "in" if h["yon"] == "borc" else "out"}
                # K-P1 [KULLANICI, 5 dk yetkisi 25.10]: pencerenin son günü (bugün + 30) DAHİL; mutant 139: hariç
                if pvar and ptarih == proj_son and self.mut == 139:
                    pvar = False
                sinir = False
                v = pk if pvar else "yok"
                et_p = "YAYGIN" if (pvar and ptarih < self.bugun and et_k in ("BAŞ MİMAR", "KULLANICI")) else et_k
                self.d("%s:projeksiyon:hareket:%s" % (k, hn), v, et_p,
                       "KS10 madde 11: cari vadeli kalem projeksiyonda (tarih = Beklenen varsa o, yoksa Vade; tutar = FIFO Kalan"
                       + (" − Mevcut Borç kartının açık kapsamı, K6.5 (1) bir kez" if kartlar_c else "") + "; pencere bugün → +30, gecikenler dahil)")
                if pvar:
                    p_max += 1
                    p_min += 0 if sinir else 1
                    p_gecikmis = p_gecikmis or ptarih < self.bugun
        # C16.1 / C16.3 (SK-7): sayaçların belirsiz üyeleri — açık stok veresiye / karşılıksız borç kalemi (kalem kimliği bilinmiyor) ve verilen avans satırı (kalem mi — kararda yok)
        uyeler = self._belirsiz_uyeler(ufuk, proj_son) if (self.k250 and sayim_kesin) else (0, 0)
        if uyeler is None:
            sayim_kesin = False  # bakım 5: net görünümü tanımsız bir caride kalem olabilecek satır (avans, stok veresiye, karşılıksız) var — sayaç bilinmiyor
            uyeler = (0, 0)
        uye_t, uye_p = uyeler
        if sayim_kesin:
            self.d("%s:takvim:cariKalemSayisi" % k, {"catal": list(range(kalem_say, kalem_say + uye_t + 1))} if uye_t else kalem_say, "YAYGIN" if uye_t else "BAŞ MİMAR",
                   "K6.3 takvimdeki cari kalemlerinin sayısı" + (" · C16.1 / C16.3: stok veresiye / karşılıksız kalemi ve verilen avans satırı sayaçta belirsiz üye (ÇATAL; SK-7)" if uye_t else ""))
        if not self.k246:
            self.d("%s:projeksiyon:cari" % k, proj_mut if self.mut == 99 else 0, "BAŞ MİMAR", "K6.3 Nakit Akış Projeksiyonu cari vadesini KATMAZ (BİLİNEN SINIR 2.5.x)")
        elif sayim_kesin:
            # 2.4.6 kararıyla GEÇERSİZ: K6.3'ün "Projeksiyon cari vadesini KATMAZ" denetimi (= 0) → KS10 (madde 11): kalem sayısı
            p_max += uye_p
            self.d("%s:projeksiyon:cari" % k, p_min if p_min == p_max else {"catal": list(range(p_min, p_max + 1))}, "YAYGIN" if (p_gecikmis or uye_p) else "BAŞ MİMAR",
                   "KS10 madde 11: Nakit Akış Projeksiyonu cari vadeli kalemleri KATAR (2.4.5 BİLİNEN SINIR kapandı) — kalem sayısı"
                   + (" · C16.1 / C16.3: belirsiz üyeler (ÇATAL; SK-7)" if uye_p else ""))
        if self.k246:
            self.kontrol_proj_toplam(k, proj_son)
        for ad, u in self.kullanicilar.items():
            if "accounts.view" in u["kaldir"]:
                self.d("%s:yetkisizTakvim:%s:cariKalem" % (k, ad), kalem_say if self.mut == 86 else 0, "BAŞ MİMAR", "K6.3 cari kalemleri yalnız accounts.view yetkisi olana")
        # fatura kalemleri (aynen; [YAYGIN] vadesi gelen açık fatura kalemi açık tutarıdır, vade = belge tarihi (vade günü 0), ufuk aynı)
        for fad, f in self.faturalar.items():
            c = self.cariler.get(f["cari"])
            if not c or c.get("silindi") or f["tur"] not in ("satis", "alis") or f["taksitli"]:
                continue
            s130_ = self.s130(f["cari"]) if self.k250 else None
            if s130_ and s130_["iz"] == "sus":
                continue  # bakım 14 (§25 Y14-5 / Y14-6): S130 görünümü SUS (SK-27 / SK-28) — fatura kalemi yazılmaz (belge durumu kontrol()'de yazılır)
            if any(kt["aktif"] and kt["cari"] == f["cari"] for kt in self.kartlar.values()):
                t_ = self.tyk250(f["cari"]) if self.k250 else None
                # bakım 8 (§20 Y8-4) [KULLANICI S110 A "fatura 600 ayrı açık"]: S110 alanındaki caride kartın tüketmediği satış faturası kendi açığıyla takvim kalemidir
                if t_ and t_.get("s110") and not t_["neden"] and f["tur"] == "satis" and f["durum"] == "kesildi" and any(fad in tk for tk in t_["tuketilen"].values()):
                    # bakım 11 (§23 Y11-10) [KULLANICI S126 A "takvim değişmez"]: kartın içine aldığı satış faturası (S126 kartı) takvimde kuyruk kalanıyla (Y8-4) — tamamen kartta ise kalem
                    # DEĞİL (K6.5 (1) net = açık − kartın açık kapsamı ile aynı sonuç); Vade Takip / projeksiyon / sayaç S110 alanında yazılmaz (Y8-4)
                    kq_ = t_["kuyruk"].get(fad, 0)
                    if s130_ and s130_["iz"] == "alan":
                        kq_ = s130_["gorunen"].get(fad, kq_)  # bakım 15 (§26 Y15-1) S136 A: görünen tutar
                    self.d("%s:takvim:fatura:%s" % (k, fad), {"amount": kq_, "direction": "in"} if (kq_ > 0 and f["tarih"] <= ufuk) else "yok", "BAŞ MİMAR",
                           "§23 Y11-10 / §20 Y8-4: kartın içine aldığı satış faturası takvimde kuyruk kalanıyla (tamamen kartta → kalem değil; K6.5 (1) net)")
                    continue
                if not (t_ and t_.get("s110") and not t_["neden"] and f["tur"] == "satis" and not any(fad in tk for tk in t_["tuketilen"].values())):
                    continue
            if self.k250 and self.tyk250(f["cari"])["neden"]:
                continue  # C13.4 (11) tanımsız cari
            nd = self.net_durum(f["cari"]) if self.k250 else ("tek", None)
            if f["tur"] == "alis" and f["durum"] == "kesildi":
                # bakım 6 Y6-2 [S99 A]: belge durumu verilen avansı kalem sayan tek kuyruktan (yalın caride; değilse §13 kendi tarafı)
                acik = (self.belge250(f["cari"]) if self.k250 else self.kuyruk_borc(f["cari"])).get(fad, 0)
                s1 = self.elle_kuyrukta(f["cari"], "alacak")
                sinif = self.ks8_sinif(f["cari"])
                # C16.2 (3) [(5) A]: belge durumu (açık) netleşmez — kendi tarafının kuralıyla; mutant 233: karşı yönlü kalemli caride o da netleşir.
                # Bakım 5 Y5-2 / SK-13 (Y5-7): verilen avans kalem (S98) ve belge durumu tek taraflı kuyruktan farklı çıkabiliyorsa yazılmaz (belirsiz kaydı kontrol()'de).
                s265_ = self._s265(f["cari"]) if self.k250 else None
                if s265_:
                    self.belirsiz.append("%s: cari %s %s" % (k, f["cari"], s265_))  # bakım 29 (§41 Y29-6) S265 = C — bakiye ve öbür alanlar yazılır
                elif not (self.k250 and (self.belge_tanimsiz(f["cari"]) or "SK-15" in (self._net_uygun(f["cari"])[1] or ""))):
                    self.d("%s:fatura:%s:acik" % (k, fad), nd[1]["kalan"].get(fad, 0) if (self.mut == 233 and nd[0] == "net") else acik,
                           "YAYGIN" if sinif == "yaygin" else ("BAŞ MİMAR" if s1 or sinif or "ks7" in self.etiketCari[f["cari"]] else "PLAN"),
                           "S1 borç tarafı: alış faturası açığı = tutar − bağlı ödeme − en eskiden dağıtılan bağsız ödeme"
                           + (" (KS9: Alış İadesi bağsız ödeme; tedarikçinin bağsız Tahsilat'ı önce K-b FIFO'sunda (alacak tarafı + açık alış iadesi notu), artanı kapatıcı alış iadesinin"
                              " geri tahsilatı — KS8.1 simetri, kapattığı açık yeniden açılır" + (" — yaklaşık okuma (ks8_sinif)" if sinif == "yaygin" else "") + ")" if self.k246 else ""))
                    if self.k250:
                        self.kontrol_gosterilen(k, f["cari"], {fad: self.out["%s:fatura:%s:acik" % (k, fad)]["b"]})  # bakım 23 (§35 Y23-4): alış faturası — kartın almadığı fatura
            elif f["durum"] == "kesildi":
                acik = self.aciklar(f["cari"]).get(fad, 0)
            else:
                acik = 0
            if nd[0] == "tanimsiz":
                continue  # C16.2: karşı yönlü kalemli caride net görünüm kurulamıyor — fatura kalemi yazılmaz (belge durumu yukarıda / kontrol'de yazılır)
            netlesti = False
            s130_et = False
            if s130_ and s130_["iz"] == "alan" and f["tur"] == "satis" and f["durum"] == "kesildi":
                # bakım 14 (§25 Y14-4) [KULLANICI S130 A]: fatura kalemi görünen tutarla (açık − R'nin payı); belge durumu (`fatura:acik`) DEĞİŞMEZ
                acik = s130_["gorunen"].get(fad, acik)
                s130_et = True
            if nd[0] == "net" and f["durum"] == "kesildi":
                # C16.2 (2) [KULLANICI S92 A; Y4-3]: takvim kaleminin tutarı NET kalan (belge durumu `fatura:acik` ayrı). Etiket: tutarı S92 belirliyorsa (net ≠ belge açığı)
                # KULLANICI; net = belge açığı ise fatura kaleminin kendisi eskisi gibi [YAYGIN]
                netlesti = nd[1]["kalan"].get(fad, 0) != acik
                acik = nd[1]["kalan"].get(fad, 0)
            if acik > 0 and f["tarih"] <= ufuk:
                v = {"amount": acik, "direction": "in" if f["tur"] == "satis" else "out"}
            else:
                v = "yok"
            self.d("%s:takvim:fatura:%s" % (k, fad), v, "KULLANICI" if (netlesti or s130_et) else "YAYGIN",
                   "madde 4 'fatura kalemleri aynen': açık > 0 fatura kalemi (tutar = açık)"
                   + (" · C16.2 S92 A: karşı yönlü kalemli caride tutar NET kalan (kendi belge tarihinde netleşme)" if nd[0] == "net" else "")
                   + (" · §25 S130 A: Şüpheli Alacağa alınan tutar kalemlerden en eskiden düşer (görünen tutar)" if s130_et else ""))
        if a.get("uyari"):
            for ead, e in self.evraklar.items():
                if e["cari"] is None:
                    continue
                v = {"amount": e["tutar"], "direction": "in"} if e["durum"] == "portfoy" and e["tarih"] <= ufuk else "yok"
                self.d("%s:takvim:cek:%s" % (k, ead), v, "YAYGIN", "madde 4 'çek kalemleri aynen': portföydeki alınan evrak vadesinde kalem")
        if a.get("mizanKarsilastir"):
            self.d("%s:mizanEsit" % k, True, "BAŞ MİMAR", "S1/K6: Yevmiye DEĞİŞMEZ (vade bilgi alanı) — mizan %s ile aynı" % a["mizanKarsilastir"])
        if self.k246 and a.get("gorunumToplam"):
            self.kontrol_gorunum(k, ufuk, vt_ufuk, proj_son)
        if self.k246 and a.get("acikToplam"):
            self.kontrol_acik_toplam(k)

    def _belirsiz_uyeler(self, ufuk, proj_son):
        """C16.1 / C16.3 (SK-7): takvim ve projeksiyon sayaçlarının "cari kaynaklı kalem" sayılıp sayılmayacağı BİLİNMEYEN üyeleri — açık stok veresiye / karşılıksız borç kalemi (kalem
        vardır, programdaki kimliği / kaynağı bilinmiyor — Y4-2) ve netleşmemiş borç yönlü ödeme satırı (verilen avans; ayrı kalem olup olmadığı kararda yok). Dönüş (takvim, projeksiyon)
        üye sayıları; sayaç ÇATAL {n … n + üye}. Net görünümü tanımsız cari burada sayılmaz (o durumda sayaç zaten yazılmaz)."""
        nt = np_ = 0
        for cad, c in self.cariler.items():
            if c.get("silindi"):
                continue
            nd = self.net_durum(cad)
            if self.tyk250(cad)["neden"] or nd[0] == "tanimsiz":
                # bakım 5: net görünümü tanımsız caride kalem olabilecek satır (Ödeme / ciro avansı — S96 —, stok veresiye, karşılıksız borç kalemi) varsa sayaç bilinmiyor
                if (any(o["aktif"] and o["cari"] == cad for o in self.odemeler.values()) or any(e["durum"] == "ciro" and e["ciroCari"] == cad for e in self.evraklar.values())
                        or any(x["aktif"] and x["cari"] == cad and x["tur"] == "stok_satis" for x in self.kapaticilar.values())
                        or any(e["durum"] == "karsiliksiz" and e.get("karsiliksizCari") == cad for e in self.evraklar.values())):
                    return None
                continue
            gunler = []
            N = nd[1] if nd[0] == "net" else (self.net250(cad) if self._net_uygun(cad)[0] else None)
            if N is not None and N["birlik"]:
                # yalın cari: iki yönlü tek kuyruktan (verilen avans, alınan avansla / sonradan doğan karşı kalemle netleşmişse üye değildir)
                for r in N["satirlar"]:
                    if r["yon"] != "B" or r["kalan"] <= 0:
                        continue
                    if r["sinif"] == "o" and r["ad"] in self.hareketler:
                        continue  # bakım 5 C17 S96 A: Ödeme avansı kesin kalem (hareket döngüsünde sayıldı); mutant 235 (S96 B): kalem değil
                    if r["sinif"] != "y":
                        if not (self.mut == 235 and r["sinif"] == "o"):
                            gunler.append(r["d"])  # ciro avansı (kalem başına kimlik yok) / açık alış iadesi alacağı (kalem mi — kararda yok): belirsiz üye
                    elif self.mut != 224 and (r["ad"] in self.kapaticilar or r["ad"].startswith("kars:")):
                        gunler.append(self._s91_gun(r["d"]))
            else:
                kuy = self.tyk250(cad)["kuyruk"]
                s_ = self.s130(cad) if self.k250 else None
                if s_ and s_["gorunen"] is not None:
                    kuy = dict(kuy, **s_["gorunen"])  # bakım 14 (§25): şüpheli kayıtlı caride kalem görünen tutarla
                if self.mut != 224:
                    gunler += [self._s91_gun(x["tarih"]) for xn, x in self.kapaticilar.items()
                               if x["aktif"] and x["cari"] == cad and x["tur"] == "stok_satis" and kuy.get(xn, 0) > 0]
                    gunler += [self._s91_gun(e["karsiliksizTarih"]) for en, e in self.evraklar.items()
                               if e["durum"] == "karsiliksiz" and e.get("karsiliksizCari") == cad and kuy.get("kars:" + en, 0) > 0]
                self.kuyruk_borc(cad)
                for d, _x, havuz, ad_ in self._onbellek[("b250", cad)]:
                    if havuz != "o" or self.mut == 235:
                        continue
                    if (ad_.split(":", 1)[1] if ad_.startswith(("bagfazla:", "gerifazla:")) else ad_) in self.hareketler:
                        continue  # bakım 5 C17 S96 A: Ödeme avansı kesin kalem (hareket döngüsünde sayıldı)
                    gunler.append(d)  # ciro avansı: belirsiz üye
                gunler += [kk["d"] for ad_, kk in self.tyk250(cad)["kalemler"].items() if kk["tur"] == "a" and kuy.get(ad_, 0) > 0]  # açık alış iadesi notu (borç yönlü açık satır)
            nt += sum(1 for g in gunler if g <= ufuk)
            np_ += sum(1 for g in gunler if g <= proj_son)
        return nt, np_

    def _cari_kalemleri(self, cad):
        """2.4.6 görünüm toplamı için carinin bütün kalemleri: [(tarih, işaretli tutar, tarih_kesin, tür, ad)] ya da None (kararda yeri olmayan bir durum varsa — tanımsız).
        Kalemler: elle kayıt (K6.3: Kalan, tarih Beklenen yoksa Vade), satış / alış faturası (açık, tarih belge tarihi [YAYGIN, carinin vade günü 0]), Mevcut Borç kartının ödenmemiş
        taksitleri; kartlı caride fatura kalemi K6.5 (1) gereği NET (açık − kartın açık kapsamı — "kapsanan borç kartın taksitleriyle BİR kez"). Toplam = bakiye olmalı (değilse
        dağıtılmamış para var → tanımsız)."""
        c = self.cariler[cad]
        if c.get("silindi") or c.get("kayit") is not None:
            return None
        s91 = self.k250 and self.mut != 224  # C16.1 [KULLANICI S91 A]: vadesiz kayıt, stok veresiye ve karşılıksız borç kalemi kayıt gününde vadeli kalem
        if any((e["cari"] == cad or e.get("ciroCari") == cad or (e.get("karsiliksizCari") == cad and not s91)) and e["durum"] != "silindi" for e in self.evraklar.values()):
            return None  # portföy / ciro evrakı olan cari (çek kalemi) tanımsız; ≤ bakım 3: C14.3 karşılıksız borcun görünümdeki yeri kararda yoktu — bakım 4'te C16.1 (karşılıksız günü)
        if any(f["cari"] == cad and f["durum"] == "kesildi" and f["taksitli"] for f in self.faturalar.values()):
            return None
        s130_ = None
        if any(sp["cari"] == cad for sp in self.supheliler.values()):
            # bakım 14 (§25 Y14-8) [KULLANICI S130 A; NOT (4)]: şüpheli kayıtlı caride kalemler görünen tutarla, toplam = bakiye − R (R kalemleri aşarsa 0); kartlı / SUS cari tanımsız (aynen)
            s130_ = self.s130(cad) if self.k250 else None
            if s130_ is None or s130_["gorunen"] is None or any(kt["aktif"] and kt["cari"] == cad for kt in self.kartlar.values()):
                return None
        kartlar = [(no, kt) for no, kt in self.kartlar.items() if kt["aktif"] and kt["cari"] == cad]
        if any(not kt["mevcut"] for _, kt in kartlar):
            return None
        if self.k250 and kartlar and self.tyk250(cad).get("s110"):
            return None  # bakım 8 (§20 Y8-4): S110 alanındaki caride görünüm toplamı kurulmadı (kartın kapsamı kalem kalem; kâhinin sınırı)
        nd = self.net_durum(cad) if self.k250 else ("tek", None)
        if nd[0] == "tanimsiz":
            return None  # C16.2: karşı yönlü kalemli caride net görünüm kurulamıyor
        acik_a, acik_b, kal = self.aciklar(cad), self.kuyruk_borc(cad), self.kalanlar(cad)
        if any(v > 0 and self.faturalar[f]["tur"] == "iade" for f, v in acik_a.items()):
            return None  # açık iade belgesinin görünümdeki yeri kararda yok
        if nd[0] == "net":
            # C16.2 (2) [KULLANICI S92 A; Y4-3]: fatura kalemleri de NET kalanla (belge durumu `fatura:acik` ayrı)
            acik_a = {f: nd[1]["kalan"].get(f, 0) for f in acik_a}
            acik_b = {f: nd[1]["kalan"].get(f, 0) for f in acik_b if f in self.faturalar}
        elle = [(hn, h) for hn, h in self.hareketler.items() if h["cari"] == cad and h["aktif"] and h["tur"] in ("acilis", "borc", "alacak")]
        dusen_s130 = 0
        if s130_ is not None:
            g_ = s130_["gorunen"]
            kuy_ = dict(self.tyk250(cad)["kuyruk"], **{ad_: x_ for ad_, _d, _s, x_ in self._avans_kalemleri250(cad)})  # bakım 15 (§26 Y15-2): verilen avans kalemi de
            dusen_s130 = sum(kuy_.get(x, 0) - g_[x] for x in g_)
            acik_a = {f: (g_.get(f, v) if self.faturalar[f]["tur"] == "satis" else v) for f, v in acik_a.items()}
            kal = {hn: (g_.get(hn, v) if self.hareketler[hn]["yon"] == "borc" else v) for hn, v in kal.items()}
        satis = [(f, v) for f, v in acik_a.items() if self.faturalar[f]["tur"] == "satis" and v > 0]
        out, kapsam = [], 0
        for no, kt in kartlar:
            items = kt["items"] if "items" in kt else self.kayitlar[no]["items"]
            if self.k250:
                # C13.4 (5)(7): taksit başına ödenen kuyruktan (S50 payı dahil)
                if self.tyk250(cad)["neden"]:
                    return None
                pay = self.kart_odenen(no, kt)
                odenen = sum(pay)
                for i, (tarih, tutar) in enumerate(items):
                    if tutar - pay[i] > 0:
                        out.append((tarih, tutar - pay[i], not kt.get("api"), "taksit", "%s#%d" % (no, i + 1)))
                kapsam += max(0, kt["toplam"] - odenen)
                continue
            odenen = sum(t["tutar"] for t in kt["tasinan"]) + kt.get("parca", 0)
            kalan = odenen
            for i, (tarih, tutar) in enumerate(items):
                d = min(tutar, kalan)
                kalan -= d
                if tutar - d > 0:
                    out.append((tarih, tutar - d, not kt.get("api"), "taksit", "%s#%d" % (no, i + 1)))
            kapsam += max(0, kt["toplam"] - odenen)
        if kartlar:
            if elle or len(satis) > 1:
                return None  # kart kapsamının birden çok kaleme dağılımı kararda yok
            for f, v in satis:
                net = v if self.mut == 140 else max(0, v - kapsam)
                if net:
                    out.append((self.faturalar[f]["tarih"], net, True, "fatura", f))
        else:
            for f, v in satis:
                out.append((self.faturalar[f]["tarih"], v, True, "fatura", f))
            for hn, h in elle:
                v = kal.get(hn, h["tutar"])
                if v <= 0:
                    continue
                t = h["beklenen"] or h["vade"]
                if not t and s91:
                    t = self._s91_gun(h["tarih"])  # C16.1: vadesiz kayıt kayıt gününde kalem
                if not t or not self.tarih_gecerli(t):
                    return None  # ≤ bakım 3 / mutant 224: vadesiz açık kayıt ("Faturasız Cari Alacağı") — görünümdeki yeri kararda yok
                out.append((t, v if h["yon"] == "borc" else -v, True, "hareket", hn))
        for f, v in acik_b.items():
            if f in self.faturalar and v > 0:
                out.append((self.faturalar[f]["tarih"], -v, True, "fatura", f))
        atlanan = 0
        if s91:
            # C16.1 (Y4-2): stok veresiye (KS7.1) ve karşılıksız borç kalemi (C14.3) kayıt gününde kalem; tutar kuyruk kalanı (karşı yönlü kalemli caride net). Mutant 232: toplamda yok.
            kuy = nd[1]["kalan"] if nd[0] == "net" else (dict(self.tyk250(cad)["kuyruk"], **s130_["gorunen"]) if s130_ is not None else self.tyk250(cad)["kuyruk"])
            ek = [(self._s91_gun(x["tarih"]), kuy.get(xn, 0), "stok", xn) for xn, x in self.kapaticilar.items() if x["aktif"] and x["cari"] == cad and x["tur"] == "stok_satis"]
            ek += [(self._s91_gun(e["karsiliksizTarih"]), kuy.get("kars:" + en, 0), "karsiliksiz", en) for en, e in self.evraklar.items()
                   if e["durum"] == "karsiliksiz" and e.get("karsiliksizCari") == cad]
            for t, v, tur, ad in ek:
                if v <= 0:
                    continue
                if self.mut == 232:
                    atlanan += v
                else:
                    out.append((t, v, True, tur, ad))
        if self.k250:
            # bakım 5 C17 [KULLANICI S96 A] (Y5-6): verilen, karşılığı gelmemiş avans ayrı kalem — ödeme gününde, tutar netleşmemiş kalan; görünüm toplamına girer. Açık alış iadesi
            # alacağımız (borç yönlü 'd' satırı / iade notu) kalem mi — kararda yok → tanımsız. Mutant 235 (S96 B): avans kalem değil; 238: günü ertesi gün.
            if self._net_uygun(cad)[0]:
                avanslar = [(r["d"], r["kalan"], r["sinif"]) for r in self.net250(cad)["satirlar"] if r["yon"] == "B" and r["sinif"] != "y" and r["kalan"] > 0]
            elif s130_ is not None:
                # bakım 15 (§26 Y15-2) [KULLANICI S136 A]: şüpheli kayıtlı caride verilen avans kalemi görünen tutarla
                avanslar = [(d, s130_["gorunen"].get(ad_, x), "o") for ad_, d, _s, x in self._avans_kalemleri250(cad) if s130_["gorunen"].get(ad_, x) > 0]
                kuy = self.tyk250(cad)["kuyruk"]
                if any(kk["tur"] == "a" and kuy.get(ad_, 0) > 0 for ad_, kk in self.tyk250(cad)["kalemler"].items()):
                    return None
            else:
                self.kuyruk_borc(cad)
                avanslar = [(d, x, havuz) for d, x, havuz, _ad in self._onbellek[("b250", cad)] if havuz == "o" and x > 0]
                kuy = self.tyk250(cad)["kuyruk"]
                if any(kk["tur"] == "a" and kuy.get(ad_, 0) > 0 for ad_, kk in self.tyk250(cad)["kalemler"].items()):
                    return None
            for d, x, sinif in avanslar:
                if sinif != "o":
                    return None
                if self.mut != 235:
                    out.append((self._ertesi5(d) if self.mut == 238 else d, x, True, "avans", d))
        if sum(x[1] for x in out) + atlanan != self.bakiye(cad) - dusen_s130:
            return None  # bakım 14 (§25 Y14-8): Σ kalem = bakiye − şüpheliden düşen (R; R = 0'da eski K6.5 (1) + KS8.1 değişmezi aynen)
        return out

    def kontrol_gorunum(self, k, ufuk, vt_ufuk, proj_son):
        """2.4.6 (S-a / S-b, ana oturum isteği 25.10.2026; K6.5 (1) + KS8.1 "Σ açık = bakiye" + KS10): takvim / zil, Vade Takip ve Nakit Akış Projeksiyonu'nda carinin
        kalemlerinin işaretli toplamı (`<k>:takvim|vadeTakip|projeksiyon:cariToplam:<cari>`) — aynı borç kartla BİR kez. Pencereler: takvim geçmiş + bugün + 7 (K6.3 / KS5; fatura ve
        taksit kalemi aynı ufukta [YAYGIN]); Vade Takip bugün + 6'ya kadar kesin, sonrası bilinmiyor (ÇATAL); projeksiyon geçmiş (gecikenler dahil) + bugün + 30, son gün dahil
        (K-P1). Mevcut Borç kartının taksit tarihleri aylık varsayımıyla [YAYGIN] (± 4 gün kesin değil). Kartlı caride fatura kalemleri de yazılır (net; K6.5 (1))."""
        import datetime
        def sinir_disi(t, kesin, son):
            if kesin:
                return (t > son, False)
            ts = (self._gun(son) - self._gun(t)).days
            return (ts < -4, -4 <= ts <= 4)
        for cad in sorted(self.cariler):
            out = self._cari_kalemleri(cad)
            if out is None:
                continue
            api_kart = {x[4].split("#")[0] for x in out if x[3] == "taksit" and not x[2]}
            for gorunum, son, belirsiz_sonra in (("takvim", ufuk, False), ("vadeTakip", vt_ufuk, True), ("projeksiyon", proj_son, False)):
                taban, belirsiz, eksik_kart = 0, [], False
                dahil_taksit = defaultdict(int)
                for t, v, kesin, tur, ad in sorted(out):
                    disari, kuskulu = sinir_disi(t, kesin, son)
                    if kuskulu or (belirsiz_sonra and disari):
                        belirsiz.append(v)
                        continue
                    if not disari:
                        taban += v
                        if tur == "taksit":
                            dahil_taksit[ad.split("#")[0]] += 1
                # API kartının taksitleri kısmen dahilse toplam "eşit taksit" varsayımına bağlıdır → YAYGIN
                for kno in api_kart:
                    n = sum(1 for x in out if x[3] == "taksit" and x[4].startswith(kno + "#"))
                    if 0 < dahil_taksit.get(kno, 0) < n:
                        eksik_kart = True
                if belirsiz:
                    deger = {"catal": sorted({taban + sum(belirsiz[:i]) for i in range(len(belirsiz) + 1)})}
                else:
                    deger = taban
                self.d("%s:%s:cariToplam:%s" % (k, gorunum, cad), deger, "YAYGIN" if (belirsiz or eksik_kart) else "BAŞ MİMAR",
                       "K6.5 (1) + KS8.1 + KS10: carinin %s kalemlerinin işaretli toplamı — aynı borç kartla bir kez (pencere içi; Σ bütün kalemler = bakiye)" % gorunum)
            kartli = any(x[3] == "taksit" for x in out)
            for f, fa in self.faturalar.items():
                if fa["cari"] != cad or fa["durum"] != "kesildi" or fa["tur"] not in ("satis", "alis"):
                    continue
                kal_ = next((x for x in out if x[3] == "fatura" and x[4] == f), None)
                v = {"amount": abs(kal_[1]), "direction": "in" if kal_[1] > 0 else "out"} if kal_ else "yok"
                net = self.k250 and self.net_durum(cad)[0] == "net"
                # C16.2: tutarı S92 belirliyorsa (net kalan ≠ belge açığı) KULLANICI; değilse fatura kalemi eskisi gibi [YAYGIN]
                belge = (self.aciklar(cad) if fa["tur"] == "satis" else self.kuyruk_borc(cad)).get(f, 0)
                netlesti = net and self.net_durum(cad)[1]["kalan"].get(f, 0) != belge
                et = "BAŞ MİMAR" if kartli else ("KULLANICI" if netlesti else "YAYGIN")
                for gorunum in (("takvim", "vadeTakip", "projeksiyon") if kartli else ("vadeTakip", "projeksiyon")):
                    self.d("%s:%s:fatura:%s" % (k, gorunum, f), v, et, "K6.5 (1): kartlı caride fatura kalemi NET (açık − kartın açık kapsamı), kapsanan borç kartın taksitleriyle bir kez"
                           if kartli else "fatura kalemi açık tutarıyla (belge tarihinde, geçmiş — her görünümde)"
                           + (" · C16.2 S92 A: karşı yönlü kalemli caride tutar NET kalan" if net else ""))

    def kontrol_acik_toplam(self, k):
        """KS8.1 değişmezi [BAŞ MİMAR]: Σ açık = bakiye — carinin açık kalemlerinin işaretli toplamı (satış faturası + elle Borç / borç yönlü Açılış Kalan − alış faturası − elle
        Alacak / alacak yönlü Açılış Kalan − açık iade belgesi). Dağıtılmamış para (avans) varsa eşitlik tutmaz: `acikEsitBakiye` kâhinin kendi hesabıdır."""
        for cad, c in sorted(self.cariler.items()):
            if c.get("silindi") or any(sp["cari"] == cad for sp in self.supheliler.values()):
                continue
            if self.k250 and self.tyk250(cad)["neden"]:
                continue  # C13.4 (11) tanımsız cari
            if any(f["cari"] == cad and f["durum"] == "kesildi" and f["taksitli"] for f in self.faturalar.values()) and not self.k250:
                continue  # ≤ 2.4.9: taksitli faturanın açığı tutarı (kartın ödenenleri düşülmez); bakım 6 (S99 A "Σ fatura açığı = cari bakiyesi"): 2.5.0'da yazılır
            if any(e.get("karsiliksizCari") == cad for e in self.evraklar.values()):
                continue  # 2.5.0 C14.3: seçilen carinin karşılıksız borcu açık kalem listesinde nerede — kararda yok (tanımsız)
            if self.k250 and self.net_durum(cad)[0] == "tanimsiz":
                continue  # C16.2: karşı yönlü kalemli caride net Kalan kurulamıyor
            if self.k250 and self.belge_tanimsiz(cad):
                continue  # bakım 5 Y5-7 / bakım 6 SK-17: faturanın belge durumu tanımsız
            if self.k250 and self.tyk250(cad).get("kartfazla") and any(f["cari"] == cad and f["durum"] == "kesildi" and f["tur"] == "satis" for f in self.faturalar.values()):
                continue  # bakım 15 (§26 Y15-12) S141 = C: kart fazlası olan caride satış faturalarının belge açığı tanımsız
            # C16.2: karşı yönlü kalemli caride elle kaydın Kalan'ı NET, faturanın açığı BELGE durumu ((5)) — toplam koşucunun okuduğu aynı karışımdır (bakiyeye eşit olmayabilir)
            acik_a, acik_b, kal = self.aciklar(cad), self.kuyruk_borc(cad), self.kalanlar(cad)
            if self.k250:
                b250 = self.belge250(cad)  # bakım 6 Y6-2 [S99 A]: belge durumu tek kuyruktan
                acik_a = {f: b250.get(f, v) for f, v in acik_a.items()}
                acik_b = {f: (b250.get(f, v) if f in self.faturalar else v) for f, v in acik_b.items()}
            top = sum(v if self.faturalar[f]["tur"] == "satis" else -v for f, v in acik_a.items())
            top -= sum(v for f, v in acik_b.items() if f in self.faturalar)
            for hn, v in kal.items():
                top += v if self.hareketler[hn]["yon"] == "borc" else -v
            self.d("%s:cari:%s:acikToplam" % (k, cad), top, "BAŞ MİMAR", "KS8.1: carinin açık kalemlerinin işaretli toplamı")
            self.d("%s:cari:%s:acikEsitBakiye" % (k, cad), top == self.bakiye(cad), "BAŞ MİMAR", "KS8.1 değişmezi Σ açık = bakiye (dağıtılmamış para yoksa)")

    def kontrol_proj_toplam(self, k, proj_son):
        """KS10 "bir kez" [YAYGIN — KARAR GEREKİR K-P2; dayanak: madde 11 "aynı borç kartın taksitleriyle bir kez" + K6.5 (1) v2.0.23 "kapsanan açık birleşik listelerde bir
        kez"]: carinin projeksiyondaki satırlarının (hangi kaynaktan olursa olsun — ORTAM: 2.4.5'te "Faturasız Cari Alacağı" satırı da var) işaretli toplamı = carinin
        vadeli kalemlerinin toplamı; aynı borç iki satırda sayılmaz. Yalnız TEMİZ caride: fatura / evrak / kart / kapatıcı / şüpheli / tablo kaydı yok, tek taraf, her açık
        elle kaydın tarihi pencerenin içinde (sınır günü hariç), dağıtılmamış ödeme yok (Σ Kalan = bakiye). Mutant 126: çift sayım."""
        for cad, c in self.cariler.items():
            if c.get("silindi") or c.get("kayit") is not None:
                continue
            if any(f["cari"] == cad for f in self.faturalar.values()) or any(e["cari"] == cad or e.get("ciroCari") == cad or e.get("karsiliksizCari") == cad
                                                                             for e in self.evraklar.values()):
                continue
            if any(kt["cari"] == cad for kt in self.kartlar.values()) or any(x["cari"] == cad for x in self.kapaticilar.values()) \
                    or any(sp["cari"] == cad for sp in self.supheliler.values()):
                continue
            if self.elle_kuyrukta(cad, "borc") and self.elle_kuyrukta(cad, "alacak"):
                continue
            kal = self.kalanlar(cad)
            toplam, temiz = 0, True
            for hn, h in self.hareketler.items():
                if h["cari"] != cad or not h["aktif"] or h["tur"] not in ("acilis", "borc", "alacak"):
                    continue
                v = kal.get(hn, h["tutar"])
                if v <= 0:
                    continue
                t = h["beklenen"] or h["vade"]
                if not t and self.k250 and self.mut != 224:
                    t = self._s91_gun(h["tarih"])  # C16.1 [KULLANICI S91 A]: vadesiz kayıt kayıt gününde kalem — "Faturasız Cari Alacağı" ile çift sayım bekçisi vadesiz kayda da
                if not t or not self.tarih_gecerli(t) or t >= proj_son:
                    temiz = False
                    break
                toplam += v if h["yon"] == "borc" else -v
            if not temiz or toplam != self.bakiye(cad):
                continue
            self.d("%s:projeksiyon:cariToplam:%s" % (k, cad), toplam * 2 if self.mut == 126 else toplam, "YAYGIN",
                   "KS10 'bir kez': carinin projeksiyon satırlarının işaretli toplamı = vadeli kalemlerinin toplamı (Faturasız Cari Alacağı ile çift sayım yok) — KARAR GEREKİR K-P2")

    def kontrol_tablo_245(self, a, k):
        """2.4.5 madde 4 [KULLANICI KARAR ~21:35 UTC (4)]: zil / Tahsilat Takvimi / Vade Takip / Projeksiyon'da tablodan TUTARLI kalem (ödeme günü, aidat, ödeme sözü) YOK;
        tablonun TUTARSIZ tarih hatırlatmaları (duruşma, sözleşme bitiş, icra son tarihi) KALIR."""
        import datetime
        tarihli = [no for no in self.kayitlar if any(n == no and (sk["basliklar"] is None or self.vade_tarihli(sk, c)) for sk in self.sekmeler for n, c in sk["satirlar"])]
        self.d("%s:takvim:tabloTutarli" % k, len(tarihli) if self.mut == 96 else 0, "KULLANICI", "madde 4: Takvim'de tablodan tutarlı kalem yok")
        for no in self.kayitlar:
            self.d("%s:takvim:kalemTutar:%s" % (k, no), (1 if no in tarihli else 0) if self.mut == 96 else 0, "KULLANICI", "madde 4: kaydın Takvim'deki tablo tutarı 0")
        self.d("%s:vadeTakip:tablo" % k, len(tarihli) if self.mut == 98 else 0, "KULLANICI", "madde 4: Vade Takip'te tablodan tutarlı kalem yok")
        self.d("%s:projeksiyon:tablo" % k, 0, "KULLANICI", "madde 4: Nakit Akış Projeksiyonu tablo kalemi katmaz")
        self.d("%s:projeksiyon:tabloSecenek" % k, len(tarihli) if self.mut == 96 else 0, "KULLANICI", "madde 4: 'Tablo' seçeneği kalkar (table=1 de tablo kalemi yok)")
        if a.get("uyari"):
            bugun = self._gun(self.bugun)
            son = (bugun + datetime.timedelta(days=UFUK_GUN - 1)).isoformat()
            for no in self.kayitlar:
                lst = set()
                for sk in self.sekmeler:
                    if sk["tur"] != "serbest" or not sk["basliklar"]:
                        continue
                    for n, c in sk["satirlar"]:
                        if n != no:
                            continue
                        for h in TABLO_TARIH_HATIRLATMA:
                            t = self._iso_hucre((c or {}).get(h))
                            if h in sk["basliklar"] and t and self.bugun <= t <= son:
                                lst.add(h)
                v = [] if self.mut == 97 else sorted(lst)
                self.d("%s:takvim:deadline:%s" % (k, no), v, "KULLANICI", "madde 4 + KS6: tutarsız tarih hatırlatmaları KALIR (duruşma / sözleşme bitiş / icra son tarihi); ödeme tarihi sütunları (Son Ödeme, söz tarihi) deadlines'a DÜŞMEZ")
                self.d("%s:vadeTakip:deadline:%s" % (k, no), v, "KULLANICI", "madde 4: Vade Takip'te tutarsız tablo tarihleri KALIR")

    # ───────────────────────── kontrol
    def _sus17(self, k):
        """Bakım 17 (§28 Y17-5 / Y17-6) BİLİNEN SINIR susmaları — kontrolün sonunda, yazılmış denetimlerden ayrışan alanlar çıkarılır (bakiye, Kasa, toplamlar yazılı kalır).
        S162 = B: etkin taksit kartının taksitini FATURASIZ stok iadesi kapattı ve carinin tek kuyruğunda kart taksitleri DIŞINDA açık borç yönlü kalem yok → `kart:<no>:toplam`,
        `kart:<no>:taksit<i>:odenen`, `cari:<ad>:gecikmis` yazılmaz (Kalan / Tahsil Edilen yazılır — iki okumada aynı, S158 A'nın örneği). Satış kartında aynı yapı SK-37 (S140 A ↔ S162 B).
        S163 = C: S120 alanındaki kart (Y9-3) açılırken carinin kapanmış elle borcu vardı → carinin açık kalem dağılımı (fatura açığı, elle Kalan, takvim / Vade Takip / projeksiyon kalemleri, kartın
        Tahsil Edilen / Kalan / taksit Ödenen) ve — açık kalemlerden birinin vadesi bugün / ileride ise — gecikmiş yazılmaz."""
        sil = {}
        for no, kt in self.kartlar.items():
            c = kt["cari"]
            if not kt["aktif"] or c not in self.cariler or self.cariler[c].get("silindi"):
                continue
            t = self.tyk250(c)
            taksit_ = ["kart:%s#%d" % (no, i + 1) for i in range(len(self._kart_kalemleri(no, kt)))]
            stok_ = sum((t.get("pd") or {}).get(x, {}).get("stok", 0) for x in taksit_)
            baska_ = [ad for ad, x in t["kalemler"].items() if x.get("tur") == "n" and t["kuyruk"].get(ad, 0) > 0
                      and (not x.get("kart") or str(x["kart"]).startswith("fatura:"))]
            # bakım 19 (§30 Y19-1) [BAŞ MİMAR KARARI — S162 = B'nin ölçütü]: alan, kartın taksitini faturasız stok iadesi kapattıysa VE carinin bu kart etkinken "borcun tamamını taşırken" YAZILMIŞ
            # (`_kapatici` izi) en az bir faturasız stok iadesi varsa — kontrol anındaki durum ölçü DEĞİL. Mutant 312: bakım 17'nin ölçüsü (kontrol anında başka açık borç yok).
            if self.mut == 312:
                tum_ = not baska_
            else:
                tum_ = any(x["aktif"] and x["cari"] == c and x["tur"] == "stok_iade" and (x.get("_s162") or {}).get("tum") and no in x["_s162"]["kartlar"]
                           for x in self.kapaticilar.values())
            if stok_ > 0 and tum_:
                satis_ = kt.get("satis") is not None
                anah = ["%s:kart:%s:toplam" % (k, no)] + ["%s:kart:%s:%s:odenen" % (k, no, self._tk_ad(kt, i)) for i in range(len(taksit_))] + ["%s:cari:%s:gecikmis" % (k, c)]
                # bakım 19 (§30 Y19-5 (1)) madde 4: pencere içi toplamlar taksit kalemlerinin hangisinin açık kaldığından türüyor → SUS
                anah += ["%s:%s:cariToplam:%s" % (k, g, c) for g in ("takvim", "vadeTakip", "projeksiyon")]
                # bakım 18 (§29 Y18-4) S166 = B: satış kartı kolu da BİLİNEN SINIR (susma alanı aynen; yalnız neden metni — bakım 17'nin SK-37 sorusu kapandı)
                ne = ("BİLİNEN SINIR (kullanıcı kararı S166 = B) S166 (§29 Y18-4 — S162 = B satış kartında da)" if satis_ else
                      "BİLİNEN SINIR (kullanıcı kararı S162 = B) S162 (§28 Y17-5)")
                for x in anah:
                    sil.setdefault(x, []).append("kart %s göstergeleri kısmen tanımsız (2.5.0 §28): kart carinin bütün açık borcunu taşıyor ve faturasız stok iadesi (%d) taksitini kapattı — kart"
                                                 " toplamı, taksit Ödenen'leri ve cari %s gecikmiş tutarı tanımsız (Kalan / Tahsil Edilen / bakiye yazılır): %s" % (no, stok_, c, ne))
                self._iz15[c].add("s166" if satis_ else "s162")
            if kt.get("_s163") and no in (t.get("s120") or []):
                fat_ = [ad for ad, f in self.faturalar.items() if f["cari"] == c and f["tur"] == "satis"]
                har_ = [hn for hn, h in self.hareketler.items() if h["cari"] == c and (h["tur"] == "borc" or (h["tur"] == "acilis" and h.get("yon") == "borc"))]
                kartlar_ = [n_ for n_, x in self.kartlar.items() if x["cari"] == c]
                anah = (["%s:fatura:%s:%s" % (k, ad, x) for ad in fat_ for x in ("acik", "gosterilen", "liste:gosterilen", "kartta", "taksitte", "liste:taksitte")]  # bakım 23: gösterim de
                        + ["%s:hareket:%s:kalan" % (k, hn) for hn in har_]
                        + ["%s:%s:%s:%s" % (k, g, tur, ad) for g in ("takvim", "vadeTakip", "projeksiyon") for tur, adlar in (("hareket", har_), ("fatura", fat_)) for ad in adlar]
                        + ["%s:kart:%s:%s" % (k, n_, x) for n_ in kartlar_ for x in ("odenen", "kalan")]
                        + ["%s:kart:%s:%s:odenen" % (k, n_, self._tk_ad(self.kartlar[n_], i)) for n_ in kartlar_ for i in range(len(self._kart_kalemleri(n_, self.kartlar[n_])))])
                if any(t["kuyruk"].get(ad, 0) > 0 and x.get("tur") == "n" and x["v"] >= self.bugun for ad, x in t["kalemler"].items()):
                    anah.append("%s:cari:%s:gecikmis" % (k, c))
                # bakım 19 (§30 Y19-5 (2) / (4)) madde 4: pencere içi toplamlar ve sayaçlar açık kalem dağılımından türüyor → SUS (Σ açık / bakiye DEĞER — Y19-6 (a))
                anah += ["%s:%s:cariToplam:%s" % (k, g, c) for g in ("takvim", "vadeTakip", "projeksiyon")]
                anah += ["%s:takvim:cariKalemSayisi" % k, "%s:projeksiyon:cari" % k]
                for x in anah:
                    sil.setdefault(x, []).append("cari %s açık kalem dağılımı tanımsız (2.5.0 §28 Y17-6): S120 kartı %s açılırken carinin kapanmış elle borcu (%s) vardı — BİLİNEN SINIR (kullanıcı"
                                                 " kararı S163 = C) S163" % (c, no, ",".join(kt["_s163"])))
                self._iz15[c].add("s163")
        # bakım 19 (§30 Y19-2 / Y19-3) [S170 = B — yetkiyle uygulanan karar; S157 = C]: satışla açılan kartı olan caride faturasız stok iadesi → kartın toplamı ve iadenin kapattığı taksitlerin
        # 'Ödenen'i SUS; C13.4 (11) tanımsızlığı S157 (SK-31) olan carinin kartlarının toplamı SUS. Mutant yok (susma — `elleYok` denetler).
        for no, kt in self.kartlar.items():
            c = kt["cari"]
            if not kt["aktif"] or c not in self.cariler or self.cariler[c].get("silindi"):
                continue
            t = self.tyk250(c)
            iade_ = any(x["aktif"] and x["cari"] == c and x["tur"] == "stok_iade" for x in self.kapaticilar.values())
            if kt.get("satis") is not None and iade_:
                anah = ["%s:kart:%s:toplam" % (k, no)]
                anah += ["%s:kart:%s:%s:odenen" % (k, no, self._tk_ad(kt, i)) for i in range(len(self._kart_kalemleri(no, kt)))
                         if ((t.get("pd") or {}).get("kart:%s#%d" % (no, i + 1)) or {}).get("stok", 0) > 0]
                for x in anah:
                    sil.setdefault(x, []).append("kart %s toplamı ve iadenin kapattığı taksitlerin 'Ödenen'i tanımsız (2.5.0 §30 Y19-2): satışla açılan kart + faturasız stok iadesi — BİLİNEN SINIR"
                                                 " (kullanıcı kararı S170 = B; yetkiyle uygulanan karar) S170" % no)
                self._iz15[c].add("s170")
            if any("S157" in str(n_) for n_ in (t.get("neden") or ())):
                sil.setdefault("%s:kart:%s:toplam" % (k, no), []).append("kart %s toplamı tanımsız (2.5.0 §30 Y19-3): cari %s C13.4 (11) tanımsız (SK-31) — BİLİNEN SINIR (kullanıcı kararı S157 = C)"
                                                                         " S157 (§30 Y19-3 — kart toplamı)" % (no, c))
                self._iz15[c].add("s157t")
        # bakım 19 (§30 Y19-5 (3)) madde 4: S149 alanında takvim kalemi SUS → takvim pencere toplamı da (Vade Takip / projeksiyon kalemleri yazılıyor — toplamları DEĞER)
        for c in sorted(self._s149_k.get(k, ())):
            sil.setdefault("%s:takvim:cariToplam:%s" % (k, c), []).append("cari %s takvim pencere toplamı tanımsız (2.5.0 §30 Y19-5 (3)): takvim kalemi S149 = C ile tanımsız — BİLİNEN SINIR"
                                                                         " (kullanıcı kararı S149 = C) S149" % c)
            self._iz15[c].add("s149t")
        # bakım 28 (§40 Y28-7) [S254 = C — BİLİNEN SINIR]: iki kart + faturasız stok iadesi — "hangi kartı küçültsün": kartların toplamı da SUS (kuyruk denetimleri C13.4 (11) nedeniyle zaten yazılmadı)
        for no, kt in self.kartlar.items():
            c = kt["cari"]
            if kt["aktif"] and c in self.cariler and not self.cariler[c].get("silindi") and no in (self.tyk250(c).get("s254") or ()):
                sil.setdefault("%s:kart:%s:toplam" % (k, no), []).append("kart %s toplamı tanımsız (2.5.0 §40 Y28-7): cari %s iki ya da daha çok Mevcut Borç kartı + faturasız stok iadesi — hangi kartın küçüleceği "
                                                                     "BİLİNEN SINIR (kullanıcı kararı S254 = C) S254" % (no, c))
        notlar = []
        for x, ne in sorted(sil.items()):
            if x in self.out:
                del self.out[x]
                for n_ in ne:
                    if n_ not in notlar:
                        notlar.append(n_)
        for n_ in notlar:
            self.belirsiz.append("%s: %s" % (k, n_))

    def kontrol_gosterilen(self, k, cari, yazilan):
        """Bakım 23 (§35 Y23-2 … Y23-6) [S229 = A, S230 = A; KAPSAM (b)]: faturanın GÖSTERİLEN açığı (fatura kartı ve Faturalar listesi) = kendi açığı (`fatura:acik` — bu kontrolde YAZILAN değer)
        − etkin Mevcut Borç kart(lar)ının o faturadan aldığı kısım. Kartın aldığı kısım = tükettiği − kartın o faturaya düşen ödenen payı → gösterilen = kuyruk kalanı (Y23-2: "cari kartının gecikmişi ve Vade Takip
        ile aynı"); `kartta` = kendi − gösterilen; kart tamamını aldıysa (kuyruk kalanı 0, kendi > 0) 'Taksitte' (Y23-3). Kartın almadığı faturada gösterilen = kendi, kartta 0, 'Taksitte' değil (Y23-4). SUS (Y23-6):
        kendi açığı 0 olan kartlı faturanın durumu (i), taksitli fatura (ii), net görünümlü / şüpheli kayıtlı caride kartlı fatura (iii). Mutantlar 329 (kart payı düşülmez), 330 (tam alınan açık sayılır)."""
        t = self.tyk250(cari)
        kart_aldi = defaultdict(int)
        for no, tk in (t.get("tuketilen") or {}).items():
            kt = self.kartlar.get(no)
            if not kt or not kt["aktif"] or kt["cari"] != cari or not kt["mevcut"]:
                continue
            for a_, x_ in tk.items():
                if a_ in self.faturalar:
                    kart_aldi[a_] += x_
        nd = self.net_durum(cari)[0]
        supheli = any(sp["cari"] == cari for sp in self.supheliler.values())
        for fad, v in sorted(yazilan.items()):
            f = self.faturalar.get(fad)
            if f is None or not isinstance(v, int):
                continue
            et = self.out.get("%s:fatura:%s:acik" % (k, fad), {}).get("e", "BAŞ MİMAR")
            if f.get("taksitli"):
                if self.k250 and v == 0 and any(x_["tur"] == "iade" and x_.get("asil") == fad and x_["durum"] == "kesildi" for x_ in self.faturalar.values()):
                    # bakım 40 (§52 Y40-1 (b)) [BAŞ MİMAR — Ç7b açılır]: iadesi olan taksitli faturada iki okumanın (Y23-4 gibi / Y23-3 gibi) AYNI çıktığı yer — kendi açık 0 → gösterilen 0, kartta 0
                    for yer in ("gosterilen", "liste:gosterilen"):
                        self.d("%s:fatura:%s:%s" % (k, fad, yer), 0, "BAŞ MİMAR", "§52 Y40-1 (b): iadesi olan taksitli faturanın kendi açığı 0 — gösterilen 0 (Y23-3 / Y23-4 okumaları aynı)")
                    self.d("%s:fatura:%s:kartta" % (k, fad), 0, "BAŞ MİMAR", "§52 Y40-1 (b): kendi açık 0 — kartta 0 (iki okuma aynı)")
                    self.belirsiz.append("%s: fatura %s 'Taksitte' durumu tanımsız (2.5.0 §35 Y23-6 (ii) / §52 Y40-1 (b)): taksitli faturanın kendi kartı — Y23-3 mü Y23-4 mü okunur, kararda yok "
                                         "(BAŞ MİMAR KARARI GEREKİYOR)" % (k, fad))
                    continue
                self.belirsiz.append("%s: fatura %s gösterilen açığı / 'Taksitte' durumu tanımsız (2.5.0 §35 Y23-6 (ii)): taksitli fatura (Bu Satışı Taksitlendir — S99) — kararın konusu Mevcut Borç kartı" % (k, fad))
                continue
            if kart_aldi.get(fad, 0) > 0:
                if nd != "tek" or supheli:
                    self.belirsiz.append("%s: fatura %s gösterilen açığı tanımsız (2.5.0 §35 Y23-6 (iii)): Mevcut Borç kartının içine aldığı fatura %s caride — kendi açık ile kartın payının birlikte okunuşu"
                                         " kararda yok" % (k, fad, "şüpheli kayıtlı" if supheli else "net görünümlü (karşı yönlü kalemli)"))
                    continue
                g = t["kuyruk"].get(fad, 0)
                if not (0 <= g <= v):
                    self.belirsiz.append("%s: fatura %s gösterilen açığı tanımsız (2.5.0 §35): kuyruk kalanı (%d) kendi açığın (%d) dışında" % (k, fad, g, v))
                    continue
                if self.mut == 329 or (self.mut == 330 and g == 0):
                    g = v
                kural = ("§35 Y23-2 S229 / S230 A: gösterilen açık = kendi açık − Mevcut Borç kartının aldığı kısım (= kuyruk kalanı; kartın taksitlerine gelen ödeme gösterilen kısmı değiştirmez)"
                         + (" · Y23-5 S200 A: kart önce elle borçları, eksik kısmı faturalardan eskiden yeniye" if self._iz15.get(cari, set()) & {"s200", "s200e0"} else ""))
                for yer in ("gosterilen", "liste:gosterilen"):
                    self.d("%s:fatura:%s:%s" % (k, fad, yer), g, "BAŞ MİMAR", kural)
                self.d("%s:fatura:%s:kartta" % (k, fad), v - g, "BAŞ MİMAR", "§35 Y23-2 KAPSAM (b): gösterilen + kartların aldığı = kendi açık")
                if v == 0:
                    self.belirsiz.append("%s: fatura %s 'Taksitte' durumu tanımsız (2.5.0 §35 Y23-6 (i)): kartın aldığı kısım kartın taksitleriyle ödenmiş (kendi açık 0) — 'Ödendi' mi 'Taksitte' mi kararda yok"
                                         % (k, fad))
                    continue
                for yer in ("taksitte", "liste:taksitte"):
                    self.d("%s:fatura:%s:%s" % (k, fad, yer), g == 0, "BAŞ MİMAR", "§35 Y23-3 S229 / S230 A: kart faturanın tamamını aldıysa 'Taksitte' (gösterilen 0)")
                continue
            for yer in ("gosterilen", "liste:gosterilen"):
                self.d("%s:fatura:%s:%s" % (k, fad, yer), v, et, "§35 Y23-4: kartın almadığı faturanın gösterilen açığı = kendi açığı")
            self.d("%s:fatura:%s:kartta" % (k, fad), 0, et, "§35 Y23-4: kartın almadığı fatura — kartta 0")
            for yer in ("taksitte", "liste:taksitte"):
                self.d("%s:fatura:%s:%s" % (k, fad, yer), False, et, "§35 Y23-4: kartın almadığı fatura 'Taksitte' değil")

    def kontrol(self, a):
        k = a["id"]
        if self.k249:
            self.kontrol_c1(k)
        for ad, c in self.cariler.items():
            if c.get("ortuk"):
                if c.get("y2Kaldi") and not c.get("silindi"):
                    self.d("%s:cari:%s:var" % (k, ad), True, "BAŞ MİMAR", "C1.10 §5 Y2: aktarımın açtığı cari hareketliyse (Silinenler dahil: %s) Geri Al'da kalır" % ",".join(c["y2Kaldi"]))
                elif c.get("y2Kaldi"):
                    self.d("%s:cari:%s:var" % (k, ad), False, "KULLANICI", "C1.2: Geri Al'da kalan cari sonra Sil ile silindi (hareketsiz)")
                else:
                    self.d("%s:cari:%s:var" % (k, ad), not c.get("silindi"), "YAYGIN", "B1.6 aktarımın açtığı cari geri almayla kalkar")
                if c.get("silindi"):
                    continue
            elif c.get("silindi"):
                self.d("%s:cari:%s:var" % (k, ad), False, "PLAN", "silinen cari listede yok")
                continue
            # mutant 273 (bakım 11, §23): S126 kartında faturaya düşen pay bakiyeyi bir kez daha düşürür (çift sayım — "bakiye değişmez"in tersi)
            bk_ = self.bakiye(ad) - (sum(self.tyk250(ad).get("s126_fpay", {}).values()) if (self.mut == 273 and self.k250) else 0)
            # mutant 278 (bakım 12, §24): S128 kartında öbür türe (stok / karşılıksız) düşen pay bakiyeyi bir kez daha düşürür
            bk_ -= sum(self.tyk250(ad).get("s128_opay", {}).values()) if (self.mut == 278 and self.k250) else 0
            # mutant 283 (bakım 14, §25): Şüpheli Alacağa alınan tutar bakiyeyi de düşürür ("bakiye değişmez"in tersi)
            bk_ -= self.s130(ad)["R"] if (self.mut == 283 and self.k250) else 0
            self.d("%s:cari:%s:bakiye" % (k, ad), bk_, "YAYGIN" if "5b-borc-yok" in self.etiketCari[ad] else "PLAN",
                   "B1.1/B2.7 bakiye = borçlar − alacaklar")
            if self.k250 and self.s130(ad)["iz"] == "sus":
                # bakım 14 (§25 Y14-5 / Y14-6): S130 görünümü (takvim / Vade Takip / projeksiyon kalemleri, sayaçlar, görünüm toplamı) yazılmadı — sessizce atlanmaz
                self.belirsiz.append("%s: cari %s S130 görünümü tanımsız (2.5.0 §25): %s" % (k, ad, self.s130(ad)["neden"]))
            if c.get("kayit") is not None:
                self.d("%s:cari:%s:taksitDisi" % (k, ad), sum(t["tutar"] for t in self.taksit_disi(ad)),
                       "AJAN" if self.etiketCari[ad] & {"5a-sonraki-kucuk"} else "KULLANICI", "B1.2 taksit dışı kalan tahsilatlar")
            acik = self.aciklar(ad)
            ajan = self.etiketCari[ad] & {"ux18-fazla", "iptal-bag-duser", "geri-yukle", "bag-degisti", "iade", "kendi-evrak-iptal", "bagsiz-karsiliksiz"}
            s1 = self.v3 and (self.elle_kuyrukta(ad, "borc") or "ks7" in self.etiketCari[ad])  # KS7 (d): kapatıcılar faturaları da kapatır (tek kuyruk)
            # 2.4.6 KS8: iadesi TAMAMEN geri ödenmiş caride iade §7 kural 5–6'ya hiç girmez (geri ödenen iade asıl faturaya düşmez) → "iade" nedeni AJAN'a düşürmez
            sinif = self.ks8_sinif(ad) if self.v3 else None
            if sinif == "tam":
                ajan = ajan - {"iade"}
            et_f = "AJAN" if ajan else ("YAYGIN" if sinif == "yaygin" else ("BAŞ MİMAR" if (s1 or sinif) else "KULLANICI"))
            t250 = self.tyk250(ad) if self.k250 else None
            if t250 and t250.get("s255") and et_f == "KULLANICI":
                et_f = "BAŞ MİMAR"  # bakım 28 (§40 Y28-1): S255 = A ('KULLANICI KURALIYLA ÖNERİ UYGULANDI') ile kurulan fatura açıkları
            if t250 and t250["neden"]:
                # C13.4 (11): kararın tanımlamadığı durum — o carinin açık / kalan / kart / gecikmiş denetimleri yapılmaz
                self.belirsiz.append("%s: cari %s tanımsız (2.5.0 C13.4 (11)): %s" % (k, ad, "; ".join(sorted(t250["neden"]))))
                acik = {}
            bt = self.belge_tanimsiz(ad) if (self.k250 and not (t250 and t250["neden"])) else None
            if bt:
                # bakım 5 Y5-7 (yalın olmayan caride S98 kurulmuyor) / bakım 6 SK-17 — belge durumu yazılmaz
                self.belirsiz.append("%s: cari %s fatura belge durumu tanımsız (2.5.0 C17): %s" % (k, ad, bt))
                acik = {}
            elif self.k250 and acik:
                # bakım 6 Y6-2 / Y6-3 [KULLANICI S99 A — SK-13]: belge durumu verilen avansı kalem sayan tek kuyruktan (taksitli faturada taksitlerinin kuyruk kalanı)
                b250 = self.belge250(ad)
                acik = {f: b250.get(f, v) for f, v in acik.items()}
                nu = self._net_uygun(ad)[1] or ""
                if "SK-15" in nu:
                    # bakım 6 SK-15 (S99 × (5) / S92): karşı yönlü kalemli caride taksitli faturanın listesi / kartı brüt mü net mi — kararda yok; o carinin faturalarının belge durumu
                    # yazılmaz (B okumasında alış da net görünürdü — Σ fatura açığı = bakiye); alış faturası kontrol_v3'te aynı nedenle
                    self.belirsiz.append("%s: cari %s faturaların belge durumu tanımsız (2.5.0 C18): taksitli fatura + karşı yönlü kalem — KULLANICIYA SORULMALI SK-15 (§18)" % (k, ad))
                    acik = {}
            if self.k250 and acik and not (t250 and t250["neden"]) and t250.get("kartfazla"):
                # bakım 15 (§26 Y15-12) [KULLANICI S141 = C — BİLİNEN SINIR]: kart tahsilatının fazlası ('Taksit kartından artan ödeme') olan caride satış faturalarının belge açığı iki okumalı
                # (fatura listesi ↔ kuyruk) — yazılmaz; takvim / Vade Takip / projeksiyon (kuyruk) yazılır
                sat_ = sorted(f for f in acik if self.faturalar[f]["tur"] == "satis")
                if sat_:
                    self.belirsiz.append("%s: cari %s satış faturalarının belge açığı tanımsız (2.5.0 §26 Y15-12): kart %s tahsilatının fazlası — fatura listesi ↔ kuyruk — BİLİNEN SINIR (kullanıcı kararı"
                                         " S141 = C) S141" % (k, ad, ",".join(t250["kartfazla"])))
                    self._iz15[ad].add("s141")
                    acik = {f: v for f, v in acik.items() if f not in sat_}
            nk_ = self._net_kart(ad) if (self.k250 and acik and self._capraz250(ad)) else None
            if nk_ and nk_["kartta"] & set(acik):
                # bakım 49 (§61 Y49-1; girdi: "Faturanın KENDİ açığı bu kararda yok: o anahtarda SUS")
                self.belirsiz.append("%s: cari %s kartın içine aldığı faturanın / taksitli faturanın (%s) kendi açığı yazılmadı — karşı yönlü kalem kart taksitini kapattı, faturanın açığı brüt mü net mi kararda yok (§61 Y49-1)"
                                     % (k, ad, ",".join(sorted(nk_["kartta"] & set(acik)))))
                acik = {f_: v for f_, v in acik.items() if f_ not in nk_["kartta"]}
            nd = self.net_durum(ad) if self.k250 else ("tek", None)
            if nd[0] == "tanimsiz":
                # C16.2: karşı yönlü kalemli caride net görünüm (Kalan / takvim / Vade Takip / projeksiyon) kurulamıyor — o denetimler yazılmaz; belge durumu, bakiye, mizan yazılır
                self.belirsiz.append("%s: cari %s net görünüm tanımsız (2.5.0 C16.2): %s" % (k, ad, nd[1]))
            s149_ = self._s149_kalemler(ad, gecikmis=True) if (self.k250 and a.get("gecikmis") and not (t250 and t250["neden"])) else []
            if s149_:
                # bakım 15 (§26 Y15-16) [KULLANICI S149 = C — BİLİNEN SINIR]: vadesi gelmemiş, Ödeme Sözü günü geçmiş açık borç — cari tarafı (C13.5) ↔ takvim tarafı (söz) ayrışıyor: gecikmiş yazılmaz
                self.belirsiz.append("%s: cari %s gecikmiş tutarı tanımsız (2.5.0 §26 Y15-16): vadesi gelmemiş, Ödeme Sözü günü geçmiş açık borç (%s) — 'gecikmiş' cari tarafında vadeden, takvim tarafında"
                                     " sözden — BİLİNEN SINIR (kullanıcı kararı S149 = C) S149" % (k, ad, ",".join(s149_)))
                self._iz15[ad].add("s149")
            elif self.k250 and a.get("gecikmis") and not (t250 and t250["neden"]) and any(sp["cari"] == ad for sp in self.supheliler.values()):
                # bakım 15 (§26 Y15-4) [KULLANICI S139 A]: şüpheli kayıtlı caride gecikmiş görünen kalemlerden; S130 görünümü SUS ise yazılmaz (belirsiz kaydı yukarıda)
                if self.s130(ad)["iz"] != "sus":
                    g = self._gecikmis_s139(ad)
                    if g is None:
                        self.belirsiz.append("%s: cari %s gecikmiş tutarı tanımsız (2.5.0 §26 Y15-4 / C16.4): net kuyruk kurulamıyor (karşı yönlü kalem / açık satır)" % (k, ad))
                    else:
                        self._iz15[ad].add("s139")
                        self.d("%s:cari:%s:gecikmis" % (k, ad), g, "KULLANICI",
                               "§26 Y15-4 S139 A: şüpheli kayıtlı caride gecikmiş = Σ GÖRÜNEN kalem (vade < bugün) — Şüpheli Alacağa alınan tutar kalemlerden tek kuyruk sırasıyla düşmüş (S130 / S136 A);"
                               " C16.4'ün tanım koşulları aynen")
            elif self.k250 and a.get("gecikmis") and not (t250 and t250["neden"]):
                g = self.gecikmis250(ad)
                if g is None:
                    self.belirsiz.append("%s: cari %s gecikmiş tutarı tanımsız (2.5.0 C16.4): net kuyruk kurulamıyor (karşı yönlü kalem / açık satır; yalın değil ya da okumalar ayrışıyor)" % (k, ad))
                else:
                    self.d("%s:cari:%s:gecikmis" % (k, ad), g, "KULLANICI",
                           "C16.4 B1 gecikmiş = Σ net kuyrukta vadesi < bugün olan açık borç yönlü kalemler — karşı yönlü kalemler kendi belge tarihinde netleşir (S92 A + (5) A), verilen avans"
                           " ödeme gününün ertesinden (S93 A), Ödeme Sözü değiştirmez (S52 A), vadesiz kalem belge günü (S1 A)")
            yazilan23 = {}
            for fad, v in acik.items():
                if self.mut == 233 and nd[0] == "net" and fad in nd[1]["kalan"]:
                    v = nd[1]["kalan"][fad]  # mutant 233 ((5) B): belge durumu da netleşir
                if self.mut == 504 and self.k250 and self.s130(ad)["iz"] == "alan":
                    v = min(v, self.s130(ad)["gorunen"].get(fad, v))  # mutant 504 (S-MSUX-1): şüpheliye alınan tutar belge açığından da düşer
                yazilan23[fad] = v
                self.d("%s:fatura:%s:acik" % (k, fad), v, et_f,
                       ("C13.4 TYK açık = tutar − bağlı − kuyruk dağıtımı (S2 vade sırası, (1) ödeme gününde, S50 taksitler aynı kuyrukta)" if self.k250 else
                        "B2.1 açık = tutar − bağlı − en eski kapama") + (" · S1 elle kayıtla tek kuyruk" if s1 else "")
                       + (" · KS8 iade geri ödemesi (madde 9; K-b FIFO + KS8.1 artan): geri ödenen iade kapatıcı değil" + (" — yaklaşık okuma (ks8_sinif)" if sinif == "yaygin" else "") if sinif else "")
                       + (" (ajan ayrıntısı: %s)" % ",".join(sorted(ajan)) if ajan else ""))
            if self.k250 and yazilan23:
                self.kontrol_gosterilen(k, ad, yazilan23)
            for fad, f in self.faturalar.items():
                if f["cari"] == ad and f["durum"] == "iptal":
                    self.d("%s:fatura:%s:durum" % (k, fad), "iptal", "PLAN", "B2.5 iptal")
        for no, kt in self.kartlar.items():
            if not kt["aktif"]:
                if kt.get("is54"):
                    # bakım 54 (§66 Y54-10): borcu silinen işin kartı kapandı — yalnız Kalan yazılı (0); öbür göstergeleri girdide yok
                    self.d("%s:kart:%s:kalan" % (k, no), kt["toplam"] if self.mut == 545 else 0, "BAŞ MİMAR", "§66 Y54-10: borcu silinen işin kartı kapanır (Kalan 0)")
                    self.belirsiz.append("%s: kart %s borcu (%s) silinince kapandı — Kalan dışındaki göstergeleri yazılı değil (§66 Y54-10)" % (k, no, kt["is54"]))
                    continue
                if kt.get("s206") and self.mut != 324:
                    # bakım 21b (§33 Y21b-7): S206 = A ile kapanan kartın göstergeleri (listede mi, Tahsil Edilen / Kalan / taksitler) kararda yok — SUS (mutant 324: B1.6 gibi var = false)
                    self.belirsiz.append("%s: kart %s %s ile kapandı (içine aldığı fatura iptal edildi; tahsilatı carinin avansı) — kapanmış kartın göstergeleri kararda yok (§33 Y21b-7, §34 Y22-1 / Y22-2; "
                                         "SÜRÜCÜ İÇİN)" % (k, no, kt.get("s206kod", "S206 = A")))
                    continue
                if kt.get("silindi"):
                    self.d("%s:kart:%s:var" % (k, no), False, "YAYGIN", "C1.4 dil eki: silinen taksit kartı listede yok (Silinenler'de)")
                else:
                    self.d("%s:kart:%s:var" % (k, no), False, "KULLANICI", "B1.6 geri al kartı kaldırır")
                continue
            bay = self.etiketCari[kt["cari"]]
            et = "AJAN" if "5a-sonraki-kucuk" in bay else "KULLANICI"          # 5a (taşıma) denetimleri
            et_b = "YAYGIN" if "5b-borc-yok" in bay else ("AJAN" if "5b-D-tanimi" in bay else "KULLANICI")  # 5b (kart/borç)
            if kt.get("api"):
                et, et_b = "YAYGIN", "PLAN"  # 2.4.6 kart_ac: kart girdisi (toplam, mevcut borç); taksit bölümü "otomatik" eşit [YAYGIN]
            s234k = (" · §36 Y24-3 … Y24-7: kart iade / Düzenle ile küçüldü ((4) 2B-S3 = A — vadesi en önce gelen açık taksitten; S234 / S237 = A; iade iptalinde aynı taksitlere geri — KAPSAM (c))"
                     if kt.get("s234et") and self.k250 else "")
            if s234k:
                et = et_b = kt["s234et"]
            if kt.get("_s234susKart") and self.k250:
                # bakım 25 (§37 Y25-4 / Y25-7): kartın hangi kalemi taşıdığı / küçülmeden sonraki dağılım kararda yok — kartın göstergeleri SUS (SK-45 / SK-46)
                self.belirsiz.append("%s: kart %s — %s" % (k, no, kt["_s234susKart"]))
                continue
            self.d("%s:kart:%s:var" % (k, no), True, et_b, "B1.3 kart açıldı")
            if kt.get("kapanisIz") and self.k250:
                self.d("%s:kart:%s:kapali" % (k, no), bool(kt.get("kapanis")), "KULLANICI", "§36 Y24-1 / Y24-2 KG-23 = A: Kartı Kapat 'Borçta Kalsın' — kart kapalı; Yeniden Aç ile açık")
            toplam_d = kt["toplam"]
            if self.mut == 310 and self.k250:
                # mutant 310 (bakım 19 — "iade her zaman sondan küçültür"): S162 = B'nin sondan küçülmesi carinin başka borcu varken de (kart toplamı faturasız iade payı kadar küçülür)
                pd310 = self.tyk250(kt["cari"]).get("pd") or {}
                toplam_d -= sum((pd310.get("kart:%s#%d" % (no, i + 1)) or {}).get("stok", 0) for i in range(len(self._kart_kalemleri(no, kt))))
            cik55 = self._k55_cikan(no) if self.mut != 550 else {}  # bakım 55 (§67 Y55-7): iade edilen işte karşılığı kalmayıp öbür borca geçen para — kartın Tutar ve Alınan'ından çıkar
            toplam_d -= sum(cik55.values())
            sus55 = self._k55_tutar_sus(kt)
            if sus55:
                self.belirsiz.append("%s: kart %s Tutar ve Tahsil Edilen yazılmadı — %s" % (k, no, sus55))
            else:
                self.d("%s:kart:%s:toplam" % (k, no), toplam_d, et_b, "B1.3 kart tutarı = tablodaki kalan" + s234k)
            if kt.get("satis") is None:  # bakım 7 (§19 Y7-2 (4)): satışla açılan kartın türü programın gösterimi — yazılmaz
                self.d("%s:kart:%s:mevcutBorc" % (k, no), kt["mevcut"], et_b, "B1.4 mevcut borcu taksitlendir")
            if self.k250 and self.tyk250(kt["cari"])["neden"]:
                continue  # C13.4 (11) tanımsız cari: kart ödenenleri denetlenmez
            pay = self.kart_odenen(no, kt)
            odenen = sum(pay) if self.k250 else sum(t["tutar"] for t in kt["tasinan"]) + kt.get("parca", 0)
            kalan_k = kt["toplam"] - odenen  # 'Kalan' = tutar − taksitlerin kuyrukta kapanan bütün kısmı (S151: iade dahil — DEĞİŞMEZ)
            pay_g, sus_odenen, sus_taksit, sus_kalan, ek_k = list(pay), [], [], [], ""
            kt_s154 = None
            if self.k250:
                bag = sum(t["tutar"] for t in kt["tasinan"]) + kt.get("parca", 0)
                if odenen != min(bag, kt["toplam"]):
                    et = "KULLANICI"  # S50 A: kart seçilmeden alınan tahsilat taksiti kapattı (tek yükümlülük kuyruğu)
                t_k = self.tyk250(kt["cari"])
                pd_ = [t_k.get("pd", {}).get("kart:%s#%d" % (no, i + 1), {}) for i in range(len(pay))]
                # bakım 15 (§26 Y15-7) [KULLANICI S151 B] + bakım 16 (§27 Y16-8) [KULLANICI S158 A]: HER kartta 'Tahsil Edilen' / taksit 'Ödenen' para DIŞI kapatıcıların (faturasız stok iadesi,
                # iade faturasının artanı, Değersiz) kapattığı kısmı SAYMAZ ("iade tahsilat değildir"); Kalan aynen. Mutantlar 297 (S151 A — satış kartında sayar), 301 (S158 B — satış kartı OLMAYAN
                # kartta sayar), 302 (S158 yarım — yalnız stok iadesi sayılmaz)
                satis_k = kt.get("satis") is not None
                turler = ("stok",) if self.mut == 302 else ("stok", "iade", "deg")
                if any(x.get(t_) for x in pd_ for t_ in turler) and not (satis_k and self.mut == 297) and not (not satis_k and self.mut == 301):
                    pay_g = [p_ - sum(x.get(t_, 0) for t_ in turler) for p_, x in zip(pay, pd_)]
                    et = "KULLANICI"
                    ek_k = (" · §26 Y15-7 S151 B: faturasız stok iadesinin kapattığı kısım 'Tahsil Edilen' / 'Ödenen' sayılmaz (Kalan aynen)"
                            if satis_k and not any(x.get("iade") or x.get("deg") for x in pd_) else
                            " · §27 Y16-8 S158 A: iade / Değersiz tahsilat değildir (her kartta) — kapattıkları kısım 'Tahsil Edilen' / 'Ödenen' sayılmaz (Kalan aynen)")
                    self._iz15[kt["cari"]].add("s151" if satis_k else "s158")
                    if any(x.get("iade") or x.get("deg") for x in pd_):
                        self._iz15[kt["cari"]].add("s158")
                k44_ = [t_ for t_ in kt["tasinan"] if t_.get("k42cap") is not None]
                k45_ = bool(k44_ and kalan_k > 0 and not self._k42_sinif(no, kt))
                if k45_:
                    # bakım 44 (§56 Y44-2 — kalan alt hâl): avanslı aşan tahsilatın sınıfı bitti ve kart yeniden AÇIK — 'Tahsil Edilen' kararda yoktu (KS44-1 SUS).
                    # bakım 45 (§57 Y45-1) [KULLANICI KS44-1 = A]: SUS KALKTI — 'Tahsil Edilen' karttan alınan paranın TAMAMI (Y44-1 / S154 B ile aynı gösterge; sınıfın bitmesi göstergeyi
                    # küçültmez); kart, kartın kendi tahsilatının fazlası ('kartfazla') olarak aşağıdaki S154 B dalından geçer (S101 istisnası AYNEN). Mutant 496 (B): karta bağlanan kısım.
                    self._iz15[kt["cari"]].add("ks44")  # iz — G3 sınıflaması (sonucu değiştirmez)
                if no in (t_k.get("kartfazla") or []):
                    if kt.get("_s154") and not kt.get("_s154x") and not (t_k.get("onceden") or {}).get(no, 0):
                        # bakım 17 (§28 Y17-3) [KULLANICI S154 B]: kart, kendi kalanını aşan 'Fazlasını Avans Yaz' adımıyla kapandı — 'Tahsil Edilen' karttan alınan paranın TAMAMI (kartın
                        # Taksit Tahsilatları + Tablodan Aktar'ın taşıdığı / parça); Kalan ve taksit 'Ödenen' tek kuyruktan (aynen). Mutant 306 (S154 A): kart tutarını aşmaz.
                        pay_g = list(pay_g)
                        s154_ = min(bag, kt["toplam"]) if self.mut == 306 else bag
                        if (self.mut == 494 and k44_ and not k45_) or (self.mut == 496 and k45_):
                            s154_ = bag - sum(max(0, t_["tutar"] - t_["k42cap"]) for t_ in k44_)  # mutant 494 (KS43-1 B): kartı kapatan kısım · 496 (KS44-1 B): karta bağlanan kısım
                        et = "KULLANICI"
                        ek_k += " · §28 Y17-3 S154 B: 'Fazlasını Avans Yaz' ile kapanan kartta 'Tahsil Edilen' karttan alınan paranın tamamı"
                        self._iz15[kt["cari"]].add("s154")
                        kt_s154 = s154_
                    else:
                        sus_odenen.append("S144 = C")  # bakım 15 (§26 Y15-14): kartın kendi tahsilatının fazlası — 'Tahsil Edilen' (kart tahsilatları) ↔ tek kuyruk; bakım 17: S154 alanı dışı
                        self._iz15[kt["cari"]].add("s144")
                nk_ = self._net_kart(kt["cari"]) if self._capraz250(kt["cari"]) else None
                if nk_ is not None:
                    # bakım 49 (§61 Y49-1) [KULLANICI 1.1 A; 22.12]: alış ve Alacak Yaz da taksiti kapatır — S143 = C (a) kalktı; Ödenen AYNEN (tahsilat değildir)
                    kalan_k = sum(v_ for ad_, v_ in nk_["kalan"].items() if ad_.startswith("kart:%s#" % no))
                    et = "KULLANICI"
                    ek_k += " · §61 Y49-1: karşı yönlü kalem (alış, Alacak Yaz) taksitleri kendi tarihinde borç sırasıyla kapatır — Kalan = taksit kalanlarının toplamı"
                    self._iz15[kt["cari"]].add("k49")
                elif self._capraz250(kt["cari"]) and self.mut == 507:
                    pass  # mutant 507: Kalan brüt yazılır
                elif self._capraz250(kt["cari"]):
                    sus_kalan.append("S143 = C")  # bakım 15 (§26 Y15-13): karşı yönlü kalemli kartlı caride kartın Kalan'ı (netleşme / 'Mahsup Edilen') iki okumalı
                    self._iz15[kt["cari"]].add("s143")
            kural_k = "C13.4 TYK: kart tahsilatı + kart seçilmeden alınan tahsilatın kuyruk payı (S50)" if self.k250 else "B1.2 taşınan tahsilatlar karta"
            if sus_odenen or sus_taksit or sus_kalan:
                self.belirsiz.append("%s: kart %s göstergeleri kısmen tanımsız (2.5.0 §26): %s — %s" % (
                    k, no, ", ".join("%s yazılmadı (%s)" % (a_, ", ".join(b_)) for a_, b_ in (("Tahsil Edilen", sus_odenen), ("taksit Ödenen", sus_taksit), ("Kalan", sus_kalan)) if b_),
                    " · ".join(sorted({"BİLİNEN SINIR (kullanıcı kararı S144 = C) S144 (§28 Y17-3 — S154 = B yalnız kartın kendi kalanını aşan 'Fazlasını Avans Yaz' adımıyla kapanan kartta)"
                                       if "S144 = C" in sus_odenen else "",
                                       "kâhinin sınırı S143 (§61 Y49-1: iki yönlü kuyruk bu caride kurulamıyor)" if sus_kalan else ""} - {""}))))
            pay_g = [p_ - cik55.get(i, 0) for i, p_ in enumerate(pay_g)]
            if not sus_odenen and not sus55:
                self.d("%s:kart:%s:odenen" % (k, no), (kt_s154 if kt_s154 is not None else sum(pay_g)) if self.k250 else odenen, et, kural_k + ek_k + s234k)  # ≤ 2.4.9: taşınan tahsilatların toplamı (aynen)
            if not sus_kalan:
                if self.mut == 544 and "p54" in kt:
                    kalan_k -= self.tyk250(kt["cari"])["kuyruk"].get("kart:%s#%d" % (no, kt["p54"] + 1), 0)
                self.d("%s:kart:%s:kalan" % (k, no), kalan_k, et, ("C13.4" if self.k250 else "B1.2") + ek_k + s234k)
            sifir234 = bool(s234k) and any(x_[1] - cik55.get(i, 0) == 0 for i, x_ in enumerate(self._kart_kalemleri(no, kt)))
            if sifir234:
                # bakım 24 (§36 Y24-9 (iv)): küçülmeyle tutarı 0'a inen taksit satırının listede durup durmadığı (görünüm) kararda yok — taksit satırları yazılmaz (tutar / Ödenen / Kalan değerle; 2.5.1'E)
                self.belirsiz.append("%s: kart %s taksit satırları yazılmadı — küçülmeyle tutarı 0'a inen taksitin satırı kararda yok (görünüm; §36 Y24-9 (iv) — 2.5.1'E)" % (k, no))
            if not sus_taksit and not sifir234 and not sus55:
                for i, v in enumerate(pay if self.mut == 298 else pay_g):
                    self.d("%s:kart:%s:%s:odenen" % (k, no, self._tk_ad(kt, i)), v, et,
                           ("C13.4 TYK: vadesi ilk gelen açık taksitten (kart tahsilatı) + S2 sırasıyla bağsız tahsilat" if self.k250 else "B1.2 en eski açık taksitten başlayarak") + ek_k + s234k)
        for fad, f in self.faturalar.items():
            # bakım 24 (§36 Y24-1 / Y24-4): Kartı Kapat / Yeniden Aç görmüş taksitli faturanın KENDİ kartı — kapalı mı, tutarı (küçülmüş), Kalan (taksitlerin tek kuyruk kalanı)
            # bakım 40 (§52 Y40-1 … Y40-4): iadesi yazılmış taksitli faturanın kendi kartı da (`iadeIz` — Ç7b açıldı; kartın Toplam'ı okumaları ayırır)
            nk_ = self._net_kart(f["cari"]) if (self.k250 and f["taksitli"] and f["durum"] == "kesildi" and self._capraz250(f["cari"])) else None  # bakım 49 (§61 Y49-1)
            if not ((f.get("kapanisIz") or f.get("artis") or f.get("duzFazla") or f.get("duzIz") or f.get("iadeIz") or f.get("p54kes") or nk_) and self.k250) or f["durum"] != "kesildi" or not f["taksitli"]:
                continue  # bakım 25 (§37 Y25-5 / Y25-6): Düzenle görmüş taksitli faturanın kendi kartı da (S241 fazla, S242 artış — kart değişmez); bakım 26: her Düzenle (`duzIz`)
            if f.get("_kendiSus"):
                # bakım 26 (§38 Y26-4 / Y26-5 / Y26-7): SK-48 / SK-49 / SK-47 — kendi kartının durumu, tutarı ve Kalan'ı kararda yok — SUS
                self.belirsiz.append("%s: taksitli fatura %s kendi kartı — %s" % (k, fad, f["_kendiSus"]))
                continue
            et_f = f.get("s234et") or "PLAN"
            self.d("%s:kart:fatura:%s:kapali" % (k, fad), bool(f.get("kapanis")), "KULLANICI", "§36 Y24-1 / Y24-2 KG-23 = A: taksitli faturanın kendi kartı Kartı Kapat ile kapalı")
            plan_ = self._taksit_plani(fad, f)
            s234_ = [i_ for i_ in self.faturalar.values() if i_["tur"] == "iade" and i_["durum"] == "kesildi" and i_.get("asil") == fad and isinstance(i_.get("s234"), dict)
                     and i_["s234"].get("tur") == "fatura"]
            # bakım 47 (§59 Y47-1 / Y47-2) [KULLANICI 22.12.2026 — KS41-3 = A geri alındı]: kendi kartın Toplam'ı iadenin küçülttüğü plan — serbest parayla kapanmış taksit kartta KALMAZ, yalnız karttan
            # alınmış para (ve Y47-4'ün alt hâlleri) kalır. Mutant 487: karttan alınmış para da çıkar (Toplam = plan − küçülmenin fazlası).
            top_ = sum(p_[2] for p_ in plan_)
            fz47_ = sum(i_["s234"].get("fazla", 0) for i_ in s234_ if "kc40acik" not in i_)
            if self.mut == 487:
                top_ = max(0, top_ - fz47_)
            cik47_ = any(i_["s234"].get("ks47", 0) > 0 for i_ in s234_)
            if not f.get("p54kes"):  # bakım 54 (§66 Y54-7): taksiti silinmiş kartın Tutarı girdide yok
                self.d("%s:kart:fatura:%s:toplam" % (k, fad), top_, "KULLANICI" if cik47_ or (fz47_ > 0 and top_ > 0) else et_f, "S99 faturanın kendi kartı = fatura tutarı"
                   + (" · §36 Y24-4 KAPSAM (b): iade / Düzenle ile küçüldü" if f.get("kucul") else "")
                   + (" · §59 Y47-1: kart seçilmeden alınmış parayla kapanmış taksit kartta kalmaz" if cik47_ else "")
                   + (" · §59 Y47-2 (1): karttan alınmış para kartta kalır" if fz47_ > 0 and top_ > 0 else ""))
            t_f = self.tyk250(f["cari"])
            if nk_:
                self.d("%s:kart:fatura:%s:kalan" % (k, fad), sum(nk_["kalan"].get(p_[0], 0) for p_ in plan_), "KULLANICI",
                       "§61 Y49-1: kartın Kalan'ı = taksitlerin iki yönlü tek kuyruktaki kalanı (alış ve Alacak Yaz da kapatır)")
            elif self.k250 and self._capraz250(f["cari"]) and self.mut != 507:
                self.belirsiz.append("%s: taksitli fatura %s kendi kartının Kalan'ı yazılmadı — karşı yönlü kalemli caride iki yönlü kuyruk kurulamıyor (kâhinin sınırı §61 Y49-1)" % (k, fad))
            elif not t_f["neden"]:
                self.d("%s:kart:fatura:%s:kalan" % (k, fad), sum(t_f["kuyruk"].get(p_[0], 0) for p_ in (plan_[:-1] if (self.mut == 544 and f.get("p54kes")) else plan_)), et_f if (f.get("kucul") or f.get("duz246")) else "KULLANICI",
                       "C13.4 / S99: kartın Kalan'ı = taksitlerin tek kuyruk kalanı" + (" · §36 Y24-4" if f.get("kucul") else ""))
        self.d("%s:kasa" % k, self.kasa, "KULLANICI", "B1.2 Kasa değişmez / tahsilatlar Kasa'da")
        if self.mizanBilinir:
            m = defaultdict(int)
            # bakım 56 (§68 Y56-26) [kural kitabı G-2]: carinin bütün satırları türünün TEK hesabında — Müşteri 120, Tedarikçi 320, Diğer 336 (önceden satış hep 120, alış hep 320).
            # Mutant 563: eski hâl
            hes = lambda c_, eski: {"musteri": "120", "tedarikci": "320", "diger": "336"}.get((self.cariler.get(c_) or {}).get("tur"), eski) if (self.k250 and self.mut != 563) else eski  # noqa: E731
            for ca, c in self.cariler.items():
                if c["acilis"] and self.k250:
                    # C13.1 [KULLANICI 30.10; kitap M-02 / M-03; KG-1 A]: karşı hesap 519 (mutant 200: 500); alacaklı açılış B 519 / A CH (mutant 201: ters yön)
                    ch, G = hes(ca, "120" if c["tur"] == "musteri" else "320"), ("500" if self.mut == 200 else "519")
                    isaret = 1 if (c.get("acilisYon", "borc") == "borc" or self.mut == 201) else -1
                    m[ch] += isaret * c["acilis"]
                    m[G] -= isaret * c["acilis"]
                elif c["acilis"]:
                    m["120" if c["tur"] == "musteri" else "320"] += c["acilis"]
                    m["500"] -= c["acilis"]  # açılış fişi karşı hesabı 500 Sermaye [YAYGIN TDHP; defter kâhini ile aynı]
            if self.k250:
                for no, kt in self.kartlar.items():
                    # C13.2 [KULLANICI KG-5 A; B5]: Tablodan Aktar'ın yeni borç kartı tek madde B 120 K / A 519 (mutant 202: A 600); Mevcut Borç kartı maddesiz (mutant 203: o da yazar)
                    if kt["aktif"] and kt.get("aktarim") and (not kt["mevcut"] or self.mut == 203):
                        m[hes(kt["cari"], "120")] += kt["toplam"]
                        m["600" if self.mut == 202 else "519"] -= kt["toplam"]
            for f in self.faturalar.values():
                if f["durum"] != "kesildi":
                    continue
                if f["tur"] == "satis":
                    m[hes(f["cari"], "120")] += f["tutar"]
                    m["600"] -= f["tutar"]
                elif f["tur"] == "iade":
                    m["610"] += f["tutar"]
                    m[hes(f["cari"], "120")] -= f["tutar"]
                elif f["tur"] == "alis":
                    m["770"] += f["tutar"]
                    m[hes(f["cari"], "320")] -= f["tutar"]
            for t in self.tahsilatlar.values():
                if t["aktif"]:
                    m["100"] += t["tutar"]
                    m[hes(t["cari"], "120")] -= t["tutar"]
            if getattr(self, "kasa_gider", 0):
                m["770"] += self.kasa_gider
                m["100"] -= self.kasa_gider
            for o in self.kayitOdeme.values():  # /3 madde 1: eski kayıt tahsilatı Kasa'da ve defterde (A 602) aynen [BAŞ MİMAR]; 2.5.0 bakım 21 (§32 Y21-1): A 336 [KULLANICI KG-3]
                if o["aktif"]:
                    m["100"] += o["tutar"]
                    m[self._kg3_hesap(o)] -= o["tutar"]
            for e in self.evraklar.values():
                if e["durum"] == "silindi":
                    continue
                h = "121" if e["tur"] == "senet" and self.mut != 13 else "101"
                m[h] += e["tutar"]
                if self.k250 and e["cari"] is None:
                    m["519" if self.mut == 204 else "649"] -= e["tutar"]  # C13.3 [KULLANICI S49 A]: formdan carisiz evrak B 101|121 / A 649.90 (mutant 204: 519)
                else:
                    m[hes(e["cari"], "120")] -= e["tutar"]
                if e["durum"] == "karsiliksiz":
                    if self.k250 and e["cari"] is None:
                        # C14.3 [KULLANICI S66 A]: seçilen cari borçlanır B 120 | 320 (kitap G-2) / A 101|121 — S49'un 649'u yerinde; seçilmezse B 649 / A 101|121 (mutant 216: B 770)
                        kc = e.get("karsiliksizCari")
                        if kc:
                            m[hes(kc, "120" if self.cariler[kc]["tur"] == "musteri" else "320")] += e["tutar"]
                        else:
                            m["770" if self.mut == 216 else "649"] += e["tutar"]
                    else:
                        m[hes(e["cari"], "120")] += e["tutar"]
                    m[h] -= e["tutar"]
                elif e["durum"] == "tahsil":
                    m["100"] += e["tutar"]
                    m[h] -= e["tutar"]
                elif e["durum"] == "ciro":
                    m[hes(e["ciroCari"], "320")] += e["tutar"]
                    m[h] -= e["tutar"]
            for kod in sorted(set(m) | {"100", "101", "120", "121", "320", "600"} | ({"500", "519"} if self.k250 else set())):
                if self.k250 and kod in ("500", "519", "649"):
                    self.d("%s:mizan:%s" % (k, kod), m.get(kod, 0), "KULLANICI",
                           "C13.1 / C13.2 açılış karşılığı 519 (30.10 açılış düzeni; KG-5 A); 500 yalnız eşleştirme fişiyle; C13.3 carisiz evrak 649 (S49 A)")
                    continue
                if kod == "602":
                    self.d("%s:mizan:%s" % (k, kod), m.get(kod, 0), "BAŞ MİMAR", "madde 1: kayıt tahsilatı B 100 / A 602 (eski satırlar defterde aynen)")
                    continue
                if self.k250 and kod == "336":
                    self.d("%s:mizan:%s" % (k, kod), m.get(kod, 0), "KULLANICI",
                           "§32 Y21-1 KG-3 = A (05.11 'hepsi A'): kayıt tahsilatı B 100 / A 336 (336.90 Sınıflandırılmamış Tahsilatlar — gelir değil); C2 geçiş günü yok (kilitsiz güncelleme — Y21-2)")
                    continue
                self.d("%s:mizan:%s" % (k, kod), m.get(kod, 0), "PLAN", "B2.6 §3.11a yevmiye")
        # 5c: Tablodaki Kişiler — bir dosya no'nun tahsilatı bir kez (kayıt tahsilatı + bağlı carinin bütün tahsilatları, kartta olanlar dahil)
        kisiler_a = self.kisiler()
        for no, kay in self.kayitlar.items():
            if kay["isim"] in self.belirsiz_adlar:
                continue  # bağ sürekliliği (3)/(4): eşleşmeyen bağlı verinin yeri kuralda yok
            cari = self.cari_bul_kayit(no)
            alacak = self.kayitTahsilat.get(no, 0)
            if cari is None and no in kisiler_a:
                if kisiler_a[no] is None:
                    continue  # C3 tanımsız kişi — denetlenmez
                alacak = sum(self.kayitTahsilat.get(n, 0) for n, x in kisiler_a.items() if x == kisiler_a[no])  # C3: rapor satırı kişidir
            dogrudan = False
            if cari:
                alacak += sum(t["tutar"] for t in self.tahsilatlar.values() if t["aktif"] and t["cari"] == cari)
                dogrudan = any(t.get("dogrudanKart") for t in self.tahsilatlar.values() if t["aktif"] and t["cari"] == cari)
            if alacak or len(kay["sekmeler"]) > 1 or kay["isim"] in self.bag_kopan_adlar or (self.v3 and any(x["kayit"] == no for x in self.kayitOdeme.values())):
                ayni_ad = sum(1 for x in self.kayitlar.values() if x["isim"] == kay["isim"]) > 1
                if ayni_ad and kay["kimlikler"] and self.ad_cok_kimlikli(kay["isim"]):
                    ayni_ad = False  # C3 [KULLANICI]: aynı ad farklı geçerli kimlik ayrı kişidir — kişinin tahsilatı ayrı satırda (Y2 senaryosu)
                if kay["isim"] in self.bag_kopan_adlar:
                    self.d("%s:rapor:%s:alacak" % (k, no), alacak, "KULLANICI", "B1.8 5c · N3 eşleşmeyen bağ hiçbir satıra taşınmaz (yanlış kişiye gitmez)")
                else:
                    self.d("%s:rapor:%s:alacak" % (k, no), alacak, "YAYGIN" if ayni_ad or dogrudan else "KULLANICI",
                           "B1.8 5c tahsilat bir kez" + (" (aynı adlı iki kişi ayrı satırda: YAYGIN)" if ayni_ad else ""))
        # /2 B3 (K1–K3 [KULLANICI] 23.10 03:12 UTC): Tablodaki Kişiler borcu — yalnız carisi ve kartı olmayan kayıt (bağlı carinin borç satırları bu kâhinde yok)
        k4_toplam, k4_tanimli, k4_negatif = 0, True, 0
        kisiler = self.kisiler()
        for no in self.kayitlar:
            if self.cari_bul_kayit(no) is not None or (no in self.kartlar and self.kartlar[no]["aktif"]):
                k4_tanimli = False
                continue
            if self.kayitlar[no]["isim"] in self.belirsiz_adlar:
                k4_tanimli = False
                continue
            b = self.tablo_borcu(no)
            if isinstance(b, int) and b < 0:
                # Z2: Kalan eksi (fazla ödeme) — Tablodaki Kişiler'deki borcu kararda yok (eksi ya da 0) → kişi denetlenmez, K4 Kişiler toplamı ÇATAL [YAYGIN]
                k4_negatif += b
                k4_toplam += b
                continue
            if b == NOT:
                # Y1/Y3 (karar sahibi 23.10.2026): borç kolonu yok ya da ana tutar belirlenemiyor → borç yok (bütün raporlarda 0) + satır görünür ya da görünür not
                self.d("%s:rapor:%s:gorunurVeyaNot" % (k, no), self.mut != 37, "KULLANICI", "Y1/Y3: borç kolonu yok / ana tutar belirlenemiyor — satır notsuz kaybolmaz")
                continue
            if b is None:
                k4_tanimli = False
                if self.kayitlar[no]["tur"] == "serbest":
                    # karar A: borç sütunu belirlenemiyorsa kişiler raporda notsuz kaybolmaz — satır görünür ya da raporda görünür not (sekme adı / "borç sütunu")
                    self.d("%s:rapor:%s:gorunurVeyaNot" % (k, no), self.mut != 37, "KULLANICI", "karar A: borç sütunu belirlenemeyen kişi notsuz kaybolmaz")
                continue
            # C3: rapor satırı KİŞİdir — dosya no'nun okunan borcu kişisinin (aynı kişiye düşen bütün dosya no'ların) toplamıdır
            kisi = kisiler.get(no)
            if kisi is None:
                k4_toplam += b
                continue
            uyeler = [n for n, x in kisiler.items() if x == kisi]
            bs = [self.tablo_borcu(n) for n in uyeler]
            if all(isinstance(v, int) for v in bs):
                yaygin = any(sk["basliklar"] and any(sutun_sinifi(h) == "genel" for h in sk["basliklar"]) and any(sutun_sinifi(h) == "odenen" for h in sk["basliklar"])
                             and any(n2 in uyeler for n2, _ in sk["satirlar"]) for sk in self.sekmeler)
                yaygin = yaygin or len(kisi) == 4  # Y2 yorumu: telefonla ayrılan kişi
                self.d("%s:rapor:%s:borc" % (k, no), sum(bs), "YAYGIN" if yaygin else "KULLANICI",
                       "B3 K1 satır başına (aynı sekme ayrı borç) · K2 (04:09) farklı sekme de ayrı borç · K3 satır borcu · C3 kişi toplamı"
                       + (" · karar A Genel Toplam − ödenen (hangi toplam: YAYGIN)" if yaygin else ""))
                if b > 0:
                    self.d("%s:rapor:%s:grup" % (k, no), sorted(n for n, v in zip(uyeler, bs) if v > 0), "YAYGIN" if len(kisi) == 4 else "KULLANICI",
                           "C3 kişi gruplaması: farklı ad aynı kimlik ayrı kişi; aynı ad farklı kimlik ayrı; kimliksiz aynı adın tek kimliğine katılır")
                    if self.ad_cok_kimlikli(self.kayitlar[no]["isim"]):
                        kay = self.kayitlar[no]
                        kim = next(iter(kay["kimlikler"])) if kay["kimlikler"] else ""  # kimliksiz grup: etikette kimlik yok
                        self.d("%s:rapor:%s:etiketKimlik" % (k, no), "" if self.mut == 31 else kim, "KULLANICI", "C3 aynı adı paylaşan kişinin etiketinde kimlik")
            k4_toplam += b
            if b > 0:
                sks = [sk for sk in self.sekmeler if any(n == no for n, _ in sk["satirlar"])]
                if len(sks) == 1 and sks[0]["basliklar"] and any(
                        sutun_sinifi(h, [c.get(h) for _, c in sks[0]["satirlar"]]) in ("soz", "soz_yalin") for h in sks[0]["basliklar"]):
                    # (b)/(c): söz sütunu borç sütununu belirsiz yapmaz — borcu belli satırda "borç sütunu belirlenemedi" notu YOK
                    self.d("%s:rapor:%s:notYok" % (k, no), True, "KULLANICI", "A1 + tek tutar sütunu borç: söz sütunlu sekmede borç belli — not yok")
        not_n = None
        if self.kayitlar:
            n = self.cok_sekme_sayisi()
            if self.mut == 26:
                n = [0]
            not_n = n[0] if len(n) == 1 else {"catal": n}
            self.d("%s:rapor:cokSekmeNotu" % k, not_n, "KULLANICI", "B3 K2 (04:09) Tablodaki Kişiler 'N dosya no birden çok sekmede; ayrı sayıldı' notu (0 = not yok)")
        # /2 B4b (K4 [KULLANICI]): Tablodaki Kişiler, Tahsilat Takvimi, Vade Takip, Nakit Akışı Beklenen aynı satır borcu, aynı toplam (kontrol adımında "raporlar")
        if a.get("raporlar"):
            # Y1 (karar sahibi 23.10.2026): "önce cari açın" formunun Açılış Bakiyesi raporlarla AYNI borcu kullanır. Kara kutu: form takvim kaleminin Kalan Borç'undan
            # dolar (ORTAM: kalem `debt`). Yalnız tek satırlı, carisiz, kartsız, vadesi (tarih hücresi) dolu serbest kayıt; borçsuz (not) kayıtta 0.
            for no, kay in self.kayitlar.items():
                if kay["tur"] != "serbest" or self.cari_bul_kayit(no) is not None or (no in self.kartlar and self.kartlar[no]["aktif"]) or kay["isim"] in self.belirsiz_adlar:
                    continue
                yer = [(sk, c) for sk in self.sekmeler for n, c in sk["satirlar"] if n == no]
                if len(yer) != 1:
                    continue
                sk, c = yer[0]
                tarihli = self.vade_tarihli(sk, c)
                b = self.tablo_borcu(no)
                if not tarihli and isinstance(b, int) and any("sözleşme" in kelimeler(h) for h in sk["basliklar"]):
                    # SÖZLEŞME TARİHİ: yalnız Sözleşme Tarihi dolu satırda vade kalemi YOK (Takvim'de görünmez); Açılış Bakiyesi kalemden dolduğundan denetlenmez
                    if self.kural == "2.4.4":
                        self.d("%s:kalemVar:%s" % (k, no), False, "KULLANICI", "SÖZLEŞME TARİHİ vade tarihi değildir — vade kalemi açmaz")
                    continue
                if self.kural != "2.4.4":
                    # 2.4.5 madde 3/4 + K4.1 (BAŞ MİMAR): /2'nin takvimden okuyan denetimleri (kalem / kalemVar / kalemSoz / acilis — "önce cari açın" Açılış Bakiyesi = takvim
                    # kaleminin Kalan Borç'u) 2.4.5 kararıyla GEÇERSİZ (C0); madde 4'ü kontrol_tablo_245 denetler. --legacy'de (legacyTableDues açık) eski kuralla koşar.
                    continue
                if not tarihli or not (isinstance(b, int) or b == NOT):
                    continue
                if self.kalem_yok(sk, c):
                    # Z2: Kalan 0 / eksi → vade kalemi yok (Takvim'de görünmez); Açılış Bakiyesi kararda yok (denetlenmez)
                    self.d("%s:kalemVar:%s" % (k, no), self.mut == 60, "KULLANICI", "Z2: Kalan Borç 0 ya da eksi satırda vade kalemi yoktur")
                    continue
                v = 0 if b == NOT else b
                if self.mut == 55:
                    ilk = next((hucre_kurus(c.get(h)) for h in sk["basliklar"] if h in c and _sayi_mi(c.get(h)) and hucre_kurus(c.get(h)) is not None), 0)
                    v = ilk
                # borç 0 / borçsuz satır: Açılış Bakiyesi 0 ya da boş (kalemde Kalan Borç yok) — ikisi de "borç yok"
                self.d("%s:acilis:%s" % (k, no), {"catal": [0, "boş"]} if v == 0 else v, "KULLANICI",
                       "Y1: 'önce cari açın' Açılış Bakiyesi = raporların satır borcu (borçsuz satırda 0 ya da boş)")
                kt = self.kalem_tutari(sk, c)
                if kt is not None:
                    self.d("%s:kalem:%s" % (k, no), kt, "KULLANICI", "TAKVİM KALEMİ: Tahsilat Takvimi kaleminin tutarı (min(dönem tutarı, Kalan); Kalan boşsa dönem tutarı)")
                soz_kol = [h for h in sk["basliklar"] if tr_kucuk(h) not in KIMLIK_BASLIK and sutun_sinifi(h, [x.get(h) for _, x in sk["satirlar"]]) == "soz"]
                if len(soz_kol) == 1 and hucre_kurus(c.get(soz_kol[0])) is not None and self.mut != 61:
                    self.d("%s:kalemSoz:%s" % (k, no), True, "KULLANICI", "Z3 + ÖDEME SÖZÜ başlıkları: söz tutarından gelen kalem ödeme sözü kalemidir")
                elif not soz_kol and any(soz_ailesi(h) for h in sk["basliklar"]) and not any(
                        soz_ailesi(h) and tarih_mi(c.get(h)) for h in sk["basliklar"]):
                    # 5b + ÖDEME SÖZÜ: söz ailesi başlığı söz tutarı değilse ("Taahhütlü Ücret") ve vade tarihi söz tarihi değilse kalem ödeme sözü DEĞİLDİR
                    ucret = any(soz_ailesi(h) and any(x.startswith(DONEM_KELIME) for x in kelimeler(h)) for h in sk["basliklar"])
                    self.d("%s:kalemSoz:%s" % (k, no), False, "KULLANICI" if ucret else "YAYGIN",
                           "5b + ÖDEME SÖZÜ: söz tutarı olmayan söz-ailesi başlığı ('Taahhütlü Ücret'; yalın 'Ödeme Sözü' [YAYGIN]) — söz tarihi yoksa kalem düz vade kalemi")
        if a.get("raporlar") and k4_tanimli:
            # TAKVİM KALEMİ (baş mimar kararı 23.10.2026): "dört rapor aynı borç" (K4) SATIR BORCU içindir — Tablodaki Kişiler satır borcunu (Kalan) gösterir; Takvim / Vade Takip /
            # Nakit Akışı vadesi gelen tutarı (kalem tutarı) toplar.
            kalem = self.kalem_toplami()
            if self.mut == 59 and kalem is not None:
                k4_toplam = kalem[0]
            self.d("%s:k4:kisiler" % k, {"catal": [k4_toplam, k4_toplam - k4_negatif]} if k4_negatif else k4_toplam, "KULLANICI",
                   "B4b K4 + TAKVİM KALEMİ: Tablodaki Kişiler satır borcunu gösterir" + (" (Z2 eksi Kalan: eksi ya da 0 — ÇATAL)" if k4_negatif else ""))
            # 2.4.5 (K4.1): k4:takvim (/2 B4b, takvim) GEÇERSİZ — Takvim'de tablo tutarı yok (madde 4: takvim:tabloTutarli / kalemTutar). Tablodaki Vadeler / Nakit Akışı
            # (tablo raporları — madde 5 yalnız etiket) TAKVİM KALEMİ toplamını gösterir.
            if kalem is not None:
                for anahtar in (("k4:takvim", "k4:vade", "k4:akis") if self.kural == "2.4.4" else ("k4:vade", "k4:akis")):
                    self.d("%s:%s" % (k, anahtar), kalem[0] if len(kalem) == 1 else {"catal": kalem}, "KULLANICI",
                           "TAKVİM KALEMİ: kalem tutarı = min(dönem tutarı, Kalan Borç); Kalan boşsa dönem tutarı; dönem kolonu yoksa satır borcu")
            if not_n is not None and self.kural == "2.4.4":
                # K2 (04:09): not Tahsilat Takvimi'nde de çıkar — yalnız bütün satırların vadesi takvim penceresindeyken (K4 koşulu) denetlenir. 2.4.5: Takvim'de tablo tutarı yok → GEÇERSİZ (C0)
                self.d("%s:takvim:cokSekmeNotu" % k, not_n, "KULLANICI", "B3 K2 (04:09) Tahsilat Takvimi 'N dosya no birden çok sekmede; ayrı sayıldı' notu (0 = not yok)")
        # /2 B5b (K5 [KULLANICI] Y1): Kasa'yı görme yetkisi olmayan kullanıcı Nakit Akışı'nda Kasa giriş/çıkışını görmez (boş/gizli + not)
        for ad in [u for u, v in self.kullanicilar.items() if "cash.view" in v["kaldir"]]:
            if self.kural == "2.4.4":
                self.d("%s:yetkisiz:%s:kasa" % (k, ad), "gorunur" if self.mut == 27 else "gizli", "KULLANICI", "B5b K5 Kasa giriş/çıkışı gizli")
                self.d("%s:yetkisiz:%s:not" % (k, ad), self.mut != 27, "KULLANICI", "B5b K5 gizlilik notu")
            else:
                # B5b (K5) 2.4.5 kararıyla GEÇERSİZ (K4.1; --legacy'de koşar). KS4 [BAŞ MİMAR]: gösterilecek Kasa sütunu yok → "Kasa yetkisi" notu da kalkar; mutant 108: not kalır
                self.d("%s:yetkisiz:%s:kasaNotu" % (k, ad), self.mut == 108, "BAŞ MİMAR", "KS4 madde 5: yetkisiz kullanıcıya Tablodaki Nakit Akışı'nda Kasa notu yok")
        # /2 B4 (MM6 [KULLANICI] 22.10 21:27 UTC "Nakit Akışı Kasa giriş bütün nakit hareketleri"): yıl başından bugüne Kasa giriş/çıkış
        bas = self.bugun[:4] + "-01-01"
        giris = sum(g for t, g, _, _r in self.kasa_hareket if bas <= t <= self.bugun)
        cikis = sum(c for t, _, c, _r in self.kasa_hareket if bas <= t <= self.bugun)
        for anahtar, v in (("nakit:kasaGiris", giris), ("nakit:kasaCikis", cikis), ("kasaRapor:giris", giris), ("kasaRapor:cikis", cikis)):
            if anahtar.startswith("nakit:") and self.kural != "2.4.4":
                continue  # B4 (MM6) Tablodaki Nakit Akışı Kasa sütunu 2.4.5 kararıyla GEÇERSİZ (K4.1; --legacy'de koşar) — KS4 aşağıda
            self.d("%s:%s" % (k, anahtar), v, "KULLANICI", "B4 MM6 Nakit Akışı Kasa = Kasa raporu (yalnız nakit, bütün kaynaklar)")
        if self.kural != "2.4.4":
            # KS4 [BAŞ MİMAR] (madde 5 öneri uygulanır): Kasa sütunları Tablodaki Nakit Akışı'ndan KALKAR (cashIn/cashOut yok); mutant 107: kalır
            self.d("%s:nakit:kasaSutunu" % k, "var" if self.mut == 107 else "yok", "BAŞ MİMAR", "KS4 madde 5: Tablodaki Nakit Akışı'nda Kasa sütunu yok")
        if self.v3:
            self.kontrol_v3(a, k)
        if self.kural != "2.4.4" and self.sekmeler and (self.v3 or a.get("raporlar")) and not self.anahtar.get("legacyTableDues"):
            self.kontrol_tablo_245(a, k)
        if self.k250:
            self._sus17(k)
            self._kontrol54(k)
            self._kontrol68(k, a)
        if self.k250 and a.get("hatirlatma") is not None:
            self.kontrol_hatirlatma(a, k)
        if self.kayitlar:
            self.d("%s:rapor:tutarli" % k, True, "KULLANICI", "B1.8 ders 11 toplam = satırlar")
            for no, kay in self.kayitlar.items():
                if ("%s:rapor:%s:alacak" % (k, no)) in self.out and self.out["%s:rapor:%s:alacak" % (k, no)]["b"] and not self.ad_cok_kimlikli(kay["isim"]):
                    self.d("%s:rapor:%s:ad" % (k, no), kay["isim"], "YAYGIN", "B1.8b Tablodaki Kişiler kişiyi adıyla gösterir")

    # ───────────────────────── bakım 31 (2.5.1 Ç5-C, KARARLAR.md §43): Ödeme Hatırlatma alıcı işlevi
    def _c5c_tam(self, ad_k):
        """Mutant 388 için kalemin ilk tutarı (kısmen ödenmiş mi): elle kayıt / fatura / kart taksiti; bilinmiyorsa None."""
        if ad_k in self.hareketler:
            return self.hareketler[ad_k].get("tutar")  # verilen avans (Ödeme satırı) hareketinde tutar tutulmaz → bilinmiyor
        if ad_k in self.faturalar:
            return self.faturalar[ad_k]["tutar"]
        return None

    def _c5c_kalemler(self, cari):
        """§43 Y31-3: Gecikmiş Borç'a giren açık kalemler [(ad, vade, kalan, vadeli)] — C16.4 / S139 ile aynı kollardan (şüpheli kayıtlı → S130 GÖRÜNEN kalan; yalın → net kuyruk; öbür →
        kendi tarafının kuyruğu + verilen avans). Tanımsızsa None. Mutantlar 378 (vade günü), 383 / 384 (şüpheli caride kuyruk kalanı)."""
        bugun = self.bugun

        def gecmis(v):
            return v < bugun or (self.mut == 378 and v == bugun)

        out = []
        supheli = any(sp["cari"] == cari for sp in self.supheliler.values())
        if supheli and self.mut not in (383, 384):
            s_ = self.s130(cari)
            if s_["gorunen"] is None:
                return None
            g = s_["gorunen"]
            t = self.tyk250(cari)
            for ad_k, k_ in t["kalemler"].items():
                if k_["tur"] != "n":
                    continue
                x = g.get(ad_k, t["kuyruk"].get(ad_k, 0))
                if x > 0 and gecmis(k_["v"]):
                    out.append((ad_k, k_["v"], x, bool(k_.get("vadeli") or k_.get("kart"))))
            for ad_k, d, _s, x in self._avans_kalemleri250(cari):
                x = g.get(ad_k, x)
                if x > 0 and gecmis(d):
                    out.append((ad_k, d, x, False))
            return out
        if self._net_uygun(cari)[0]:
            N = self.net250(cari)
            if not N["birlik"] or N.get("s134") or N.get("m28sus"):
                return None
            for r in N["satirlar"]:
                if r["yon"] != "B" or r["kalan"] <= 0:
                    continue
                if r["sinif"] == "d":
                    return None
                if r["sinif"] != "y":
                    if gecmis(r["d"]):
                        out.append((r["ad"], r["d"], r["kalan"], False))
                    continue
                if gecmis(r["v"]):
                    out.append((r["ad"], r["v"], r["kalan"], bool(r.get("vadeli") or r.get("kart"))))
            return out
        nk = self._net_kart(cari) if self._capraz250(cari) else None
        if nk is not None:
            return self._net_kart_gecikmis(nk)  # bakım 49 (§61 Y49-1)
        t = self.tyk250(cari)
        self.kuyruk_borc(cari)
        for ad_k, k_ in t["kalemler"].items():
            if k_["tur"] == "n" and t["kuyruk"].get(ad_k, 0) > 0 and gecmis(k_["v"]):
                out.append((ad_k, k_["v"], t["kuyruk"][ad_k], bool(k_.get("vadeli") or k_.get("kart"))))
        for d, x, havuz, ad_k in self._onbellek[("b250", cari)]:
            if havuz == "o" and x > 0 and gecmis(d):
                out.append(("avans:" + ad_k, d, x, False))
        return out

    def _avans_mi(self, ad_k):
        """§61 Y49-4: gecikmiş kalemi netleşmemiş verilen avans (karşılığı yazılmamış Ödeme / ciro) mı — `_c5c_kalemler`in üç kolundaki adlar."""
        return ad_k.startswith(("avans:", "ciro:")) or ad_k in self.odemeler

    def _c5c_eski250(self, cari):
        """§43 Y31-10 (b): 2.5.0 kuralı (yalnız taksit kartlarının gecikmişi) — AYRI basit işlev: carinin AÇIK (kapatılmamış) kartlarının taksitleri, kartın KENDİ tahsilatları en eski
        taksitten düşülmüş, vadesi bugünden önce olanların kalanı (kuruş)."""
        top = 0
        for no, kt in self.kartlar.items():
            if not kt["aktif"] or kt["cari"] != cari or kt.get("kapanis"):
                continue
            odenen = sum(t["tutar"] for t in kt["tasinan"]) + kt.get("parca", 0)
            for vade, tutar in self._kart_kalemleri(no, kt):
                d = min(tutar, odenen)
                odenen -= d
                if vade < self.bugun:
                    top += tutar - d
        return top

    def _c5c_soz(self, cari, okuma):
        """§43 Y31-8 [KULLANICI S52, S72, S73; K9-1]: Ödeme Sözü süren mi — açık (Kalan > 0) borç yönlü elle kayıt / borçlu Açılış'ta Beklenen ≥ bugün. Söz verilen kalem KAPANMIŞSA iki okuma
        (SK-56): okuma "A" söz biter, "B" söz gününe kadar sürer. None: tanımsız (net görünümü kurulamıyor). Mutantlar 381 (söz günü sürmez), 396 (alacak yönlü kayıt da)."""
        surer = [(hn, h) for hn, h in sorted(self.hareketler.items()) if h["cari"] == cari and h["aktif"] and h["tur"] in ("borc", "alacak", "acilis") and h.get("beklenen")
                 and (h["beklenen"] > self.bugun if self.mut == 381 else h["beklenen"] >= self.bugun)
                 and (h.get("yon", h["tur"]) == "borc" or self.mut == 396)]
        if not surer:
            return False
        if self.net_durum(cari)[0] == "tanimsiz":
            return None
        kal = self.kalanlar(cari)
        if any(kal.get(hn, h["tutar"]) > 0 for hn, h in surer):
            return True
        return okuma == "B"  # bakım 32 (§44 Y32-1) [KULLANICI SK-56 = A]: söz verilen kalem kapandıysa söz biter (okuma "A"); "B" yalnız mutant 395

    def _c5c_kisi(self, k, ad, elle, dis, okuma):
        """§43 Y31-1 … Y31-12: bir kişinin hatırlatma sonucu (sözlük) ya da None (tanımsız). İç alanlar `_` önekli (yazılmaz)."""
        c = self.cariler.get(ad)
        if c is None:
            raise SystemExit("hatirlatma: cari yok: %s" % ad)
        dis_ = set(dis.get(ad) or ())
        for x in dis_:
            if x not in C5C_DIS:
                raise SystemExit("hatirlatma: bilinmeyen dış neden %r (%s)" % (x, ad))
        elle_mi = ad in elle
        cache = {}
        # bakım 49 (§61 Y49-4) [KULLANICI 1.4 A; S-KS35-3 A]: istisna Tedarikçi ve Diğer türünde; Müşteri'de karşılığı yazılmamış ödeme görünür. Mutantlar 510 (istisna yok), 511 (Müşteri'de de)
        avans_haric = self.k250 and self.mut != 510 and (c.get("tur") in ("tedarikci", "diger") or self.mut == 511)

        def supheli_acik():
            if "s" not in cache:
                cache["s"] = (any(sp["cari"] == ad for sp in self.supheliler.values()) if self.mut == 382 else
                              any(v > 0 for v in self.supheli_durum(ad).values()))
            return cache["s"]

        def soz():
            if "z" not in cache:
                cache["z"] = self._c5c_soz(ad, okuma)
            return cache["z"]

        def gecikmis():
            if "g" not in cache:
                o = self.out.get("%s:cari:%s:gecikmis" % (k, ad))
                cache["g"] = None if o is None else o["b"]
                if self.mut == 376:
                    cache["g"] = self._c5c_eski250(ad)
                elif self.mut in (383, 384) and any(sp["cari"] == ad for sp in self.supheliler.values()):
                    cache["g"] = self.gecikmis250(ad) if self.mut == 383 else cache["g"]
                elif self.mut == 389 and cache["g"] is not None and self._net_uygun(ad)[0]:
                    cache["g"] = sum(r["kalan"] for r in self._net_satirlar(ad) if r["yon"] == "B" and r["sinif"] == "y" and r["v"] < self.bugun)
                if avans_haric and cache["g"]:
                    # bakım 49 (§61 Y49-4): karşılığı yazılmamış ödeme hatırlatmaya sayılmaz — cari gecikmişi ve bakiye AYNEN
                    kal_ = self._c5c_kalemler(ad)
                    cache["g"] = None if kal_ is None else cache["g"] - sum(x[2] for x in kal_ if self._avans_mi(x[0]))
            return cache["g"]

        tedarikci = c.get("tur") == "tedarikci" and not (self.mut == 380 and elle_mi)
        kontroller = [
            ("Cari Silinmiş", lambda: bool(c.get("silindi"))),
            ("WhatsApp Mesajı İstemiyor", lambda: "WhatsApp Mesajı İstemiyor" in dis_),
            ("Pasif Cari", lambda: bool(c.get("pasif"))),
            ("Numara", lambda: "Numara" in dis_),
            ("Müşteri Değil" if (self.mut == 379 and c.get("tur") == "diger") else "Tedarikçi", lambda: tedarikci or (self.mut == 379 and c.get("tur") == "diger")),
            ("Şüpheli Alacağı Var", lambda: supheli_acik() and not elle_mi),
            ("Ödeme Sözü Var", lambda: (None if soz() is None else (soz() and not elle_mi and self.mut != 390))),
            ("Gecikmiş Borç Yok", lambda: (None if gecikmis() is None else (gecikmis() <= 0 and not (self.mut == 391 and elle_mi and supheli_acik())))),
            ("Zaten Kuyrukta", lambda: "Zaten Kuyrukta" in dis_),
            ("Sonucu Belirsiz", lambda: "Sonucu Belirsiz" in dis_),
            ("Daha Önce Gönderildi", lambda: "Daha Önce Gönderildi" in dis_),
        ]
        if self.mut == 386:
            # mutant 386: sıra karışık — Ödeme Sözü Şüpheli'den, Gecikmiş Borç Yok Tedarikçi'den önce
            kontroller = kontroller[:4] + [kontroller[7], kontroller[4], kontroller[6], kontroller[5]] + kontroller[8:]
        for ne, f in kontroller:
            v = f()
            if v is None:
                return None
            if v:
                return {"gider": False, "neden": ne, "etiket": ne}
        g = gecikmis()
        kal = self._c5c_kalemler(ad)
        if kal is None or g is None:
            return None
        if avans_haric:
            kal = [x for x in kal if not self._avans_mi(x[0])]
        if self.mut == 377:
            kal = [x for x in kal if x[3]]
            g = sum(x[2] for x in kal)
        if self.mut == 390 and soz() and not elle_mi:
            sozlu = {hn for hn, h in self.hareketler.items() if h["cari"] == ad and h.get("beklenen") and h["beklenen"] >= self.bugun}
            kal = [x for x in kal if x[0] not in sozlu]
            g = sum(x[2] for x in kal)
        if self.mut == 385:
            g += sum(x[2] for x in kal if x[0].startswith("kart:") and self.kartlar.get(x[0][5:].split("#")[0], {}).get("kapanis"))
        if self.mut not in (376, 383, 384, 385, 389) and sum(x[2] for x in kal) != g:
            self.belirsiz.append("%s: cari %s hatırlatma tanımsız (§43 Y31-3): gecikmiş kalemlerinin toplamı %d ≠ Gecikmiş Borç %d (kâhinin iç tutarsızlığı)" % (k, ad, sum(x[2] for x in kal), g))
            return None
        if g <= 0 and not (self.mut == 391 and elle_mi and supheli_acik()):
            return {"gider": False, "neden": "Gecikmiş Borç Yok", "etiket": "Gecikmiş Borç Yok"}
        vk = [x for x in kal if self.mut != 388 or self._c5c_tam(x[0]) is None or x[2] >= self._c5c_tam(x[0])]
        bakiye = self.bakiye(ad) - (sum(v for v in self.supheli_durum(ad).values() if v > 0) if self.mut == 392 else 0)
        etiket = ""
        if elle_mi and supheli_acik():
            etiket = "Şüpheli Alacağı Var"
        elif elle_mi and soz():
            etiket = "Ödeme Sözü Var"
        vadesiz = (any(not x[3] for x in kal) if self.mut == 393 else all(not x[3] for x in kal)) if kal else False
        return {"gider": True, "neden": "", "etiket": etiket, "vade": min(x[1] for x in vk) if vk else None, "tutar": g, "bakiye": bakiye, "kalemSayisi": len(kal),
                "_vadesiz": vadesiz, "_yeni": self.mut == 394 or self._c5c_eski250(ad) == 0}

    def kontrol_hatirlatma(self, a, k):
        """§43: `kontrol {hatirlatma: {secim, elle, dis}}` — kişi başına `<k>:hatirlatma:<ad>:gider | neden | etiket` (+ giden kişide `vade` {{3}}, `tutar` {{4}}, `bakiye` {{5}}, `kalemSayisi`), önizleme
        sayıları `<k>:hatirlatma:giden`, `<k>:hatirlatma:elenen:<ad>`, bilgi satırları `<k>:hatirlatma:bilgi:vadesiz | yeni`. Bakım 32 (§44 Y32-1): SK-56 = A — tek okuma."""
        if not a.get("gecikmis"):
            raise SystemExit("kontrol %s: hatirlatma için gecikmis: true gerekir (tutar = Gecikmiş Borç — §43 Y31-2)" % k)
        h = a["hatirlatma"]
        kisiler = list(dict.fromkeys(list(h.get("secim") or []) + list(h.get("elle") or [])))
        elle, dis = set(h.get("elle") or ()), h.get("dis") or {}
        # bakım 32 (§44 Y32-1) [KULLANICI SK-56 = A]: tek okuma — söz verilen kalem kapanınca söz biter (bakım 31'in iki dünyası ve SK-56 susması kalktı). Mutant 395 (SK-56 B): söz gününe kadar sürer.
        ok_ = "B" if self.mut == 395 else "A"
        sonuc = {ad: self._c5c_kisi(k, ad, elle, dis, ok_) for ad in kisiler}
        ya = {}
        for ad, r in sonuc.items():
            if r is None:
                continue
            for alan, v in r.items():
                if not alan.startswith("_"):
                    ya["%s:hatirlatma:%s:%s" % (k, ad, alan)] = v
        if all(r is not None for r in sonuc.values()):
            ya["%s:hatirlatma:giden" % k] = sum(1 for r in sonuc.values() if r["gider"])
            adlar = list(C5C_NEDENLER) + sorted({r["neden"] for r in sonuc.values() if not r["gider"]} - set(C5C_NEDENLER))
            for ne in adlar:
                ya["%s:hatirlatma:elenen:%s" % (k, ne)] = sum(1 for r in sonuc.values() if not r["gider"] and r["neden"] == ne)
            ya["%s:hatirlatma:bilgi:vadesiz" % k] = sum(1 for r in sonuc.values() if r["gider"] and r["_vadesiz"])
            ya["%s:hatirlatma:bilgi:yeni" % k] = sum(1 for r in sonuc.values() if r["gider"] and r["_yeni"])
        for ad in kisiler:
            if sonuc[ad] is None:
                self.belirsiz.append("%s: cari %s hatırlatma tanımsız (§43 Y31-2): Gecikmiş Borç ya da Ödeme Sözü durumu bu kâhinde kurulamıyor — kişinin hatırlatma denetimleri ve kontrolün sayıları"
                                     " yazılmadı" % (k, ad))
        for anahtar in sorted(ya):
            v = ya[anahtar]
            if anahtar.endswith(":bilgi:yeni"):
                self.d(anahtar, v, "YAYGIN", "§43 Y31-10 (b) ÖNERİ 7.2: giden kişilerden 2.5.0 kuralıyla (yalnız açık taksit kartının kendi tahsilatlı gecikmişi) gitmeyecek olanlar")
            elif anahtar.endswith(":bilgi:vadesiz"):
                self.d(anahtar, v, "BAŞ MİMAR", "§43 Y31-10 (a) BAŞ MİMAR EKİ (S-C5C-1): giden kişilerden gecikmiş kalemlerinin HEPSİ vadesi yazılmamış olanlar")
            else:
                self.d(anahtar, v, "KULLANICI", "§43 Y31-1 … Y31-12 [taslak 1.1–1.3, 2.1–2.5, 3.1–3.5, 6.1–6.2; S-C5C-1 / 2 / 3 / 10 = A]: Ödeme Hatırlatma alıcı işlevi — tek neden 2.5 sırasıyla;"
                       " {{4}} = Gecikmiş Borç, {{3}} en eski gecikmiş açık kalemin vadesi, {{5}} bakiye")

    # ───────────────────────── sürücü
    def kos(self):
        for a in self.s["adimlar"]:
            islem = a["islem"]
            if islem == "kontrol":
                self.kontrol(a)
                self.sus_k51 += [(a["id"], tid_) + v_ for tid_, v_ in sorted(self._k51_susan.items())]
                continue
            self._onbellek = {}  # durum değişecek — kuyruk önbelleği boşalır
            fn = getattr(self, islem)
            hedef = self._c1_hedef(a) if self.k249 else None
            on68 = self._once68(a) if self.k250 else None
            if on68 is not None:
                sonuc = on68
            elif hedef and self.cariler.get(hedef, {}).get("silindi") and not (
                    (self.mut == 155 and islem == "tahsilat") or (self.mut == 168 and islem in C1_GERI) or (self.mut == 174 and islem in C1_YAZIM and islem != "tahsilat")):
                # C1.6 [BAŞ MİMAR §13 değişmez; §4 S1 A gerekçesi]: silinmiş cariye para hareketi yazılamaz / Silinenler'den geri yüklenemez — hiçbir satır yazılmaz, Kasa aynı
                sonuc = ("ret", "BAŞ MİMAR", "C1.6 §13: silinmiş caride para hareketi olmaz (yazım ve Silinenler'den geri yükleme reddedilir; 'Önce cariyi geri yükleyin')")
            elif self.k250 and self.supheliler and islem not in S145_DISI:
                sonuc = self._s145_adim(a, fn)
            else:
                sonuc = fn(a)
            if self.k250 and not isinstance(sonuc, tuple):
                self._onbellek = {}
                self.d68.kaydet(a)
                self._onbellek = {}
            if (islem == "tablo_yukle" or islem == "cari_ac") and not isinstance(sonuc, tuple):
                self.d("adim:%s:durum" % a["id"], "ok", "PLAN", "adım kabul edilir")
                continue
            if islem == "aktar":
                if sonuc is None:
                    continue
                self.d("adim:%s:durum" % a["id"], "ok", "KULLANICI", "B1 aktarım")
                cari_et = "AJAN" if any(self.etiketCari[c] & {"5a-sonraki-kucuk", "5b-D-tanimi"} for c in self.cariler) else "KULLANICI"
                for alan in ("olusan", "tasinanAdet", "tasinanTutar", "kapsanan", "atlanan"):
                    self.d("adim:%s:%s" % (a["id"], alan), sonuc[alan], cari_et, "B1 aktarım özeti")
                kartlar_ = list(self.aktarimlar.get(a.get("ad"), {}).get("kartlar", []))
                if self.k250 and kartlar_:
                    # bakım 35 (§47 Y35-11) [KULLANICI SK-63 = C]: aktarım anında kartın SK-63 sınıfı ölçülür (kontrol anındaki ölçüm kos sonunda ayrıca)
                    self._onbellek = {}
                    for c_ in sorted({self.kartlar[no]["cari"] for no in kartlar_ if no in self.kartlar}):
                        if c_ in self.cariler:
                            self.tyk250(c_)
                    self._onbellek = {}
                    self._aktar_ozet.append((a["id"], kartlar_))
                continue
            if isinstance(sonuc, tuple):
                self.d("adim:%s:durum" % a["id"], "ret", sonuc[1], sonuc[2] if len(sonuc) > 2 else "B2.4 bağ kurulamaz → ret, hiçbir satır yazılmaz")
            else:
                et, kural_metni = self._ok_etiket.pop(a["id"], ("PLAN", "adım kabul edilir"))
                self.d("adim:%s:durum" % a["id"], "ok", et, kural_metni)
        for aid_, cari_, hn_ in self._durumsuz:
            self.out.pop("adim:%s:durum" % aid_, None)
            self.belirsiz.append("adım %s: cari %s Müşteri türünde — ödemenin (%s) karşılığı yazılmaz, sayılar değişmez; adımın durumu ve neden kodu girdide yok, yazılmadı (§61 Y49-6)" % (aid_, cari_, hn_))
        for aid_, kartlar_ in self._aktar_ozet:
            # bakım 35 (§47 Y35-11) [KULLANICI SK-63 = C]: Tablodan Aktar'ın açtığı kartlardan biri SK-63 sınıfında (aktarım ya da kontrol anında) → özetin beş anahtarı SUS (adımın durumu ok kalır).
            # Mutant 445: susmaz.
            sk_ = sorted(no for no in kartlar_ if no in self._sk63_kart)
            if sk_ and self.mut != 445:
                for alan in ("olusan", "tasinanAdet", "tasinanTutar", "kapsanan", "atlanan"):
                    self.out.pop("adim:%s:%s" % (aid_, alan), None)
                self.belirsiz.append("adım %s: Tablodan Aktar'ın kartı %s SK-63 sınıfında — aktar özeti (oluşan, taşınan adet / tutar, kapsanan, atlanan) yazılmadı: BİLİNEN SINIR (kullanıcı kararı SK-63 = C) "
                                     "(§47 Y35-11)" % (aid_, ",".join(sk_)))
        out = dict(self.out)
        # bakım 2 (C14.1, KULLANICI S68 = A): bakım 1'in SK-4 ÇATAL'ı (borç tarafı A vade / B kayıt tarihi iki dalı) KALKTI — tek dal, vade sırası (_borc_tarafi_250)
        catal = [a for a in self.s["adimlar"] if a.get("catal")]
        if catal:
            # 2.4.6 dil eki `catal: true` (KARAR GEREKİR — karar metni adımın kabul edilip edilmeyeceğini söylemiyor; ör. K-d iade belgesine bağlı Ödeme): kâhin İKİ dünyayı
            # hesaplar — adım kabul (bu koşu) ve adım yok/ret (adımsız senaryo); farklı çıkan her denetim ÇATAL {kabul, ret}, etiket YAYGIN; adımın durumu ÇATAL ok / ret.
            alt = Model(dict(self.s, adimlar=[x for x in self.s["adimlar"] if not x.get("catal")]), self.mut, self.kural).kos()["denetimler"]
            ids = [x["id"] for x in catal]
            for anahtar in sorted(set(out) | set(alt)):
                if anahtar in out and anahtar in alt and out[anahtar]["b"] != alt[anahtar]["b"]:
                    out[anahtar] = {"b": {"catal": [out[anahtar]["b"], alt[anahtar]["b"]]}, "e": "YAYGIN",
                                    "k": out[anahtar]["k"] + " · ÇATAL: adım %s kabul / ret (KARAR GEREKİR)" % ",".join(ids)}
                elif anahtar not in out:
                    out[anahtar] = alt[anahtar]
            for x in ids:
                out["adim:%s:durum" % x] = {"b": {"catal": ["ok", "ret"]}, "e": "YAYGIN", "k": "ÇATAL: karar metni bu adımın kabul edilip edilmeyeceğini söylemiyor (KARAR GEREKİR)"}
        if self.sus_s145:
            # bakım 16 (§27 Y16-4 / Y16-5) SK-35 / kâhinin sınırı (bakım 15'in SK-33 / SK-34'ü kalktı): adımın kabulü S155'in sınırında — kâhin SUSAR: adım kabul (bu koşu) ve adım yok (adımsız senaryo) dünyalarında farklı çıkan
            # (ya da yalnız birinde olan) her denetim yazılmaz; adımın durumu da yazılmaz (bakım 7 SK-18 düzeni)
            sus_id = {x[0] for x in self.sus_s145}
            # bakım 16: adımsız dünyada SUS adımının kurduğu kayda (evrak / hareket / kart / şüpheli / fatura adı) başvuran sonraki adımlar da çıkar (yoksa o dünya kurulamaz — ör. karşılıksız
            # dönen çekin kendisi SUS adımıysa); çıkan bağımlı adımların denetimleri iki dünyada zaten farklıdır → yazılmaz
            adlar = {x.get("ad") for x in self.s["adimlar"] if x["id"] in sus_id} | set(sus_id)
            adlar.discard(None)
            kalan_ = []
            for x in self.s["adimlar"]:
                if x["id"] in sus_id or any(x.get(f_) in adlar for f_ in ("evrak", "hareket", "kayit", "supheli", "fatura")):
                    adlar |= {x["id"]} | ({x["ad"]} if x.get("ad") else set())
                    continue
                kalan_.append(x)
            alt = Model(dict(self.s, adimlar=kalan_), self.mut, self.kural).kos()["denetimler"]
            for anahtar in list(out):
                if anahtar not in alt or alt[anahtar]["b"] != out[anahtar]["b"]:
                    del out[anahtar]
            for aid, cari, kod, ne in self.sus_s145:
                self.belirsiz.append("adım %s: cari %s S155 — %s: iki dünyada (adım kabul / adım yok) farklı çıkan denetimler yazılmadı: %s" % (
                    aid, cari, ne, ("KULLANICIYA SORULMALI %s (§31 Y20-6)" % kod) if kod.startswith("SK-38") else
                    ("KULLANICIYA SORULMALI %s (§27 Y16-5)" % kod) if kod.startswith("SK-35") else
                    "KULLANICIYA SORULMALI S-255-32 (§62 Y50-2)" if kod == "S-255-32" else ("BİLİNEN SINIR (§62 %s)" % kod) if kod.startswith("Y50-") else "kâhinin sınırı (§27 Y16-4)"))
        if self.sus_k51:
            # bakım 51 (§63 Y51-5): kilit yürürlükteyken yapılan kontrollerde tahsilat var / yok dünyalarında ayrışan denetim yazılmaz; tahsilatın kendi kabulü (kilitten önce) bellidir, durur
            sus_id = {x[1] for x in self.sus_k51}
            kalan_ = [x for x in self.s["adimlar"] if x["id"] not in sus_id and x.get("hareket") not in sus_id]
            alt = Model(dict(self.s, adimlar=kalan_), self.mut, self.kural).kos()["denetimler"]
            on_ek = tuple(sorted({x[0] + ":" for x in self.sus_k51}))
            for anahtar in list(out):
                if anahtar.endswith((":bakiye", ":kasa")) or ":kasaRapor:" in anahtar:
                    continue  # tahsilatın kabulü belli olduğundan satır toplamları (cari bakiyesi, Kasa) tek okumalıdır — yalnız dağılım (şüpheli, açık, gecikmiş) susar
                if anahtar.startswith(on_ek) and (anahtar not in alt or alt[anahtar]["b"] != out[anahtar]["b"]):
                    del out[anahtar]
                elif anahtar.startswith("adim:") and anahtar in alt and alt[anahtar]["b"] != out[anahtar]["b"]:
                    del out[anahtar]
            for kid, tid, cari, kod, ne in self.sus_k51:
                self.belirsiz.append("%s: cari %s tahsilat %s — %s: iki dünyada (tahsilat var / yok) farklı çıkan denetimler yazılmadı: BİLİNEN SINIR (§63 %s)" % (kid, cari, tid, ne, kod))
        if self.sus_s118:
            # bakım 17 (§28 Y17-2) SK-36: seçeneksiz Taksit Tahsilatı kartın kendi kalanının iki okumasının arasında (K' < tutar ≤ K) — okuma (i) kabul ↔ okuma (ii) ret. Kâhin SUSAR: adım kabul
            # (bu koşu) ve adım yok (adımsız senaryo) dünyalarında farklı çıkan (ya da yalnız birinde olan) her denetim yazılmaz (bakım 16 düzeni — adıma başvuran sonraki adımlar da çıkar)
            sus_id = {x[0] for x in self.sus_s118}
            adlar = set(sus_id)
            kalan_ = []
            for x in self.s["adimlar"]:
                if x["id"] in sus_id or any(x.get(f_) in adlar for f_ in ("evrak", "hareket", "kayit", "supheli", "fatura", "odeme")):
                    adlar |= {x["id"]} | ({x["ad"]} if x.get("ad") else set())
                    continue
                kalan_.append(x)
            alt = Model(dict(self.s, adimlar=kalan_), self.mut, self.kural).kos()["denetimler"]
            for anahtar in list(out):
                if anahtar not in alt or alt[anahtar]["b"] != out[anahtar]["b"]:
                    del out[anahtar]
            for aid, no, cari, K, K2, tutar in self.sus_s118:
                self.belirsiz.append("adım %s: cari %s kart %s Taksit Tahsilatı %d kartın kendi kalanının iki okumasının arasında (kart tutarı − kendi tahsilatları %d · avansla ödenmiş / para dışı"
                                     " pay düşülmüş %d) ve 'Kalanı Aşan Tutar' yanıtı yok — iki dünyada (adım kabul / adım yok) farklı çıkan denetimler yazılmadı: KULLANICIYA SORULMALI SK-36 (§28 Y17-2)"
                                     % (aid, cari, no, tutar, K, K2))
        if self.mut in (446, 447):
            # bakım 35 mutantları: 446 Y35-9 SUS yok (Gider Ödemesi şüpheli / Müşteri / cari değişimi değerle), 447 Y35-10 (c) SUS yok (POS iadesi değerle)
            self.sus_dkm = [x for x in self.sus_dkm if not x[2].startswith("Y35-9" if self.mut == 446 else "Y35-10")]
        for aid, cari in self.sus78:
            adlar = self._nesneler68(cari)
            for anahtar in [x for x in out if x.startswith("adim:%s:" % aid) or (not x.startswith("adim:") and any(p_ in adlar for p_ in x.split(":")))]:
                del out[anahtar]
            self.belirsiz.append("adım %s: cari %s — faturaya bağlı çek faturanın kalanından büyük ve aynı gün şüpheliye alınmış: ertesi günden yazılabilecek Değersiz tutarı — BİLİNEN SINIR "
                                 "(kullanıcı kararı S-258-78 = A) (§68 Y56-22)" % (aid, cari))
        if self.sus_dkm:
            # bakım 33 (§45 Y33-2 (ç) / Y33-3 / Y33-5): SK-61 / SK-62 / S-DKM2-3 / şüpheli silme / şüpheli caride Mahsup Et — adım kabul (bu koşu) ve adım yok dünyalarında farklı çıkan (ya da yalnız birinde olan)
            # denetimler yazılmaz; adımın durumu da yazılmaz (bakım 16 düzeni — adıma başvuran sonraki adımlar da çıkar)
            sus_id = {x[0] for x in self.sus_dkm}
            adlar = {x.get("ad") for x in self.s["adimlar"] if x["id"] in sus_id} | set(sus_id)
            adlar.discard(None)
            kalan_ = []
            for x in self.s["adimlar"]:
                # bakım 35: Gider Ödemesi / POS iadesi adımlarının başvuru alanları (odeme, tahsilat, odemeler listesi) da bağımlılık sayılır
                if x["id"] in sus_id or any(x.get(f_) in adlar for f_ in ("evrak", "hareket", "kayit", "supheli", "fatura", "degersiz", "odeme", "tahsilat")) or \
                        any(o_ in adlar for o_ in (x.get("odemeler") or [])):
                    adlar |= {x["id"]} | ({x["ad"]} if x.get("ad") else set())
                    continue
                kalan_.append(x)
            alt = Model(dict(self.s, adimlar=kalan_), self.mut, self.kural).kos()["denetimler"]
            for anahtar in list(out):
                if anahtar not in alt or alt[anahtar]["b"] != out[anahtar]["b"]:
                    del out[anahtar]
            for aid, cari, kod, ne in self.sus_dkm:
                self.belirsiz.append("adım %s: cari %s %s — iki dünyada (adım kabul / adım yok) farklı çıkan denetimler yazılmadı: %s" % (aid, cari, kod, ne))
        if self.sus_duz:
            # bakım 26 (§38 Y26-9) SK-50: iadesi olan faturanın Düzenle'si — adım kabul (bu koşu) ve adım yok dünyalarında farklı çıkan (ya da yalnız birinde olan) denetimler yazılmaz; adımın durumu da
            sus_id = {x[0] for x in self.sus_duz}
            alt = Model(dict(self.s, adimlar=[x for x in self.s["adimlar"] if x["id"] not in sus_id]), self.mut, self.kural).kos()["denetimler"]
            for anahtar in list(out):
                if anahtar not in alt or alt[anahtar]["b"] != out[anahtar]["b"]:
                    del out[anahtar]
            for aid, fat, cari in self.sus_duz:
                self.belirsiz.append("adım %s: cari %s fatura %s Düzenle — faturanın kesilmiş iadesi var; Düzenle'nin kabulü kararda yok — iki dünyada (adım kabul / adım yok) farklı çıkan denetimler "
                                     "yazılmadı: KULLANICIYA SORULMALI SK-50 (§38 Y26-9)" % (aid, cari, fat))
        if self.sus_kapali:
            # bakım 24 (§36 Y24-9 (v)): kapanmış karta Taksit Tahsilatı kararda yok — adım kabul (bu koşu) ve adım yok dünyalarında farklı çıkan (ya da yalnız birinde olan) denetimler yazılmaz
            sus_id = {x[0] for x in self.sus_kapali}
            alt = Model(dict(self.s, adimlar=[x for x in self.s["adimlar"] if x["id"] not in sus_id]), self.mut, self.kural).kos()["denetimler"]
            for anahtar in list(out):
                if anahtar not in alt or alt[anahtar]["b"] != out[anahtar]["b"]:
                    del out[anahtar]
            for aid, no, cari in self.sus_kapali:
                self.belirsiz.append("adım %s: cari %s kapanmış (Borçta Kalsın) kart %s'e Taksit Tahsilatı — kararda yok; iki dünyada (adım kabul / adım yok) farklı çıkan denetimler yazılmadı "
                                     "(§36 Y24-9 (v))" % (aid, cari, no))
        if self.sus_kart:
            # bakım 7 (§19 Y7-3) SK-18: elle Mevcut Borç kartının kabulü iki okumada ayrışıyor — kâhin SUSAR: kart kabul (bu koşu) ve kart yok (adımsız senaryo) dünyalarında farklı çıkan
            # (ya da yalnız birinde olan) her denetim yazılmaz; adımın durumu da yazılmaz
            sus_id = {x[0] for x in self.sus_kart}
            alt = Model(dict(self.s, adimlar=[x for x in self.s["adimlar"] if x["id"] not in sus_id]), self.mut, self.kural).kos()["denetimler"]
            for anahtar in list(out):
                if anahtar not in alt or alt[anahtar]["b"] != out[anahtar]["b"]:
                    del out[anahtar]
            for aid, no, cari, ok_k, ok_b in self.sus_kart:
                self.belirsiz.append("adım %s: cari %s Carinin Mevcut Borcu kartı %s kabulü 'taksitlendirilebilecek borç' okumasına bağlı (kalem okuması %s · bakiye okuması %s) — iki dünyada farklı "
                                     "çıkan denetimler yazılmadı: KULLANICIYA SORULMALI SK-18 (§19)" % (aid, cari, no, "kabul" if ok_k else "ret",
                                                                                                    "okunamıyor" if ok_b is None else ("kabul" if ok_b else "ret")))
        if self.sus_m2 and not self._m2_alt:
            # bakım 30 (§42 Y30-1) SK-55: aynı gün şüpheliye almadan önce yazılmış bağlı satırın payı iki okumada farklı — kâhin SUSAR: (ii) okuması (bu koşu) ile (i) okuması dünyalarında
            # farklı çıkan (ya da yalnız birinde olan) her denetim yazılmaz
            alt_m = Model(self.s, self.mut, self.kural)
            alt_m._m2_okuma, alt_m._m2_alt = "i", True
            alt = alt_m.kos()["denetimler"]
            for anahtar in list(out):
                if anahtar not in alt or alt[anahtar]["b"] != out[anahtar]["b"]:
                    del out[anahtar]
            for aid, cari, ad, vi, vii in self.sus_m2:
                self.belirsiz.append("adım %s: cari %s S-M2-1 — aynı gün, şüpheliye almadan önce yazılmış faturaya bağlı satır %s'in şüpheliden düşen payı iki okumada farklı ((i) şüpheliye alma"
                                     " anında %d · (ii) aynı günün sırasındaki yerinde %d) — iki okumada farklı çıkan denetimler yazılmadı: KULLANICIYA SORULMALI SK-55 (§42 Y30-1)" % (aid, cari, ad, vi, vii))
        if getattr(self, "sus_y39", None) and not getattr(self, "_y39_don", False):
            # bakım 39 (§51 Y39-2 (c)) KS39-1: 'çevirme kalıcı' (bu koşu) ve 'kalem döner' okuması dünyalarında farklı çıkan (ya da yalnız birinde olan) denetimler yazılmaz
            alt_m = Model(self.s, self.mut, self.kural)
            alt_m._y39_don = True
            alt = alt_m.kos()["denetimler"]
            for anahtar in list(out):
                if anahtar not in alt or alt[anahtar]["b"] != out[anahtar]["b"]:
                    del out[anahtar]
            for aid, cari, tt, L in self.sus_y39:
                self.belirsiz.append("adım %s: cari %s Y39-2 (c) — ayrı kaleme dönmüş POS iadesinin tahsilatı (%s) kilit geri alınınca kilit dışına çıktı (kalem kalktı), kilit SONRA yeniden tahsilatı "
                                     "kapsayan güne (%s) getirildi — kalemin geri dönüp dönmeyeceği iki okumalı; iki okumada farklı çıkan denetimler yazılmadı: KULLANICIYA SORULMALI KS39-1 "
                                     "(§51 Y39-2)" % (aid, cari, tt, L))
        if self.mut != 530 and not self._y53_alt and any(o.get("gider") and o["aktif"] and any(t["cari"] == o["cari"] and t["aktif"] for t in list(self.tahsilatlar.values()) + [
                dict(e, aktif=e["durum"] not in ("silindi", "karsiliksiz")) for e in self.evraklar.values()]) for o in self.odemeler.values()):
            # bakım 53 (§65 Y53-7) KS53-1: yazılmış işaretli ödemenin borca giden kısmı kendi gününde yalnız alınan parayı buluyorsa (i) onu kapatır (bu koşu) ya da (ii) sonraki borcu bekler — iki okumada
            # farklı çıkan (ya da yalnız birinde olan) denetimler yazılmaz
            alt_m = Model(self.s, self.mut, self.kural)
            alt_m._y53_alt = True
            alt = alt_m.kos()["denetimler"]
            fark = [k_ for k_ in out if k_ not in alt or alt[k_]["b"] != out[k_]["b"]]
            for anahtar in fark:
                del out[anahtar]
            if fark:
                self.belirsiz.append("Y53-7 — işaretli ödemenin borca giden kısmı önce alınmış parayı mı, ödemeden sonraki borcu mu kapatır iki okumalı; ayrışan denetimler yazılmadı (%s): KULLANICIYA "
                                     "SORULMALI KS53-1 (§65 Y53-7)" % ", ".join(sorted(fark)[:6]))
        # bakım 40 (§52 Y40-6)'nın iki OKUMA dünyası (S-DKUD4586E-1 = B SUS'u, "1.6 ADAYI" etiketi) bakım 41'de (§53 Y41-1 / Y41-2 (b)) KALKTI — tek beklenti A (kayıt).
        # bakım 42 (§54 Y42-1) [KULLANICI KS41-1 = B]: bakım 41'in KS41-1 iki OKUMA dünyası (§53 Y41-4) KALKTI — tek beklenti B (artan carinin avansı).
        if self.sus_k42:
            # bakım 42 (§54 Y42-2 (b)) KS42-1: kapsayan Mevcut Borç kartında kilitli iadeli sınıfta Taksit Tahsilatı 'görünen Kalan' ile '2.5.1'deki gibi' (küçülmüş tutar − karttan alınan) sınırlarının
            # ARASINDA — adım kabul (bu koşu) ve adım yok dünyalarında farklı çıkan (ya da yalnız birinde olan) denetimler yazılmaz; adımın durumu da (bakım 24 sus_kapali düzeni)
            sus_id = {x[0] for x in self.sus_k42}
            alt = Model(dict(self.s, adimlar=[x for x in self.s["adimlar"] if x["id"] not in sus_id]), self.mut, self.kural).kos()["denetimler"]
            for anahtar in list(out):
                if anahtar not in alt or alt[anahtar]["b"] != out[anahtar]["b"]:
                    del out[anahtar]
            for aid, no, cari, K1, K2, tutar in self.sus_k42:
                self.belirsiz.append("adım %s: cari %s kapsayan Mevcut Borç kartı %s'e Taksit Tahsilatı %d — kilit varken yazılmış iadeli sınıfta görünen Kalan %d ile '2.5.1'deki gibi' sınır %d "
                                     "(küçülmüş tutar − karttan alınan) ayrışıyor, tutar ikisinin arasında — iki dünyada (adım kabul / adım yok) farklı çıkan denetimler yazılmadı: KULLANICIYA SORULMALI "
                                     "KS42-1 (§54 Y42-2 (b))" % (aid, cari, no, tutar, K1, K2))
        return {"ad": self.s["ad"], "dil": DIL, "kural": self.kural, "denetimler": dict(sorted(out.items())), "belirsiz": self.belirsiz}


def _mutant_farkli(senaryo, n, kip, taban):
    """Mutant koşusu tabandan farklı mı. Mutant modeli çökertirse (ör. cari açılmadı, sonraki adım onu arıyor) davranış zaten değişmiştir — yakalandı sayılır;
    taban (mutasyonsuz) koşusu bu sarmalın DIŞINDA hesaplanır, onun çökmesi koşuyu durdurur."""
    try:
        return Model(senaryo, n, kip).kos()["denetimler"] != taban
    except Exception:
        return True


def main(argv):
    if len(argv) < 2:
        sys.stderr.write(__doc__)
        return 2
    mut = 0
    if "--mutasyon" in argv:
        mut = int(argv[argv.index("--mutasyon") + 1])
    if "--mutasyonlar" in argv:
        sys.stdout.write(json.dumps(MUTASYONLAR, ensure_ascii=False, indent=2) + "\n")
        return 0
    if "--mutasyon-tara" in argv:
        # Koşucunun mutasyon denetimi tek süreçte (kos.mjs): girdi [{"dosya", "kipler": ["2.4.5"|"2.4.4", …]}]; her mutant için ilk 3 yakalayan dosya (ve kip)
        with open(argv[argv.index("--mutasyon-tara") + 1], encoding="utf-8") as f:
            liste = json.load(f)
        senaryolar = {}
        for x in liste:
            with open(x["dosya"], encoding="utf-8") as g:
                senaryolar[x["dosya"]] = json.load(g)
        taban = {(x["dosya"], k): Model(senaryolar[x["dosya"]], 0, k).kos()["denetimler"] for x in liste for k in x["kipler"]}
        out = {}
        for n, ad in MUTASYONLAR.items():
            yak = []
            for x in liste:
                kip = next((k for k in x["kipler"] if _mutant_farkli(senaryolar[x["dosya"]], n, k, taban[(x["dosya"], k)])), None)
                if kip:
                    yak.append({"dosya": x["dosya"], "kip": kip})
                if len(yak) >= 3:
                    break
            out[str(n)] = {"ad": ad, "yakalayan": yak}
        sys.stdout.write(json.dumps(out, ensure_ascii=False) + "\n")
        return 0
    with open(argv[1], encoding="utf-8") as f:
        senaryo = json.load(f)
    if "--gecersiz-mi" in argv:
        sys.stdout.write(json.dumps(gecersiz_245(senaryo)) + "\n")
        return 0
    kural = "2.4.4" if "--legacy" in argv else (argv[argv.index("--kural") + 1] if "--kural" in argv else VARSAYILAN_KURAL)
    sys.stdout.write(json.dumps(Model(senaryo, mut, kural).kos(), ensure_ascii=False, indent=2, sort_keys=True) + "\n")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
