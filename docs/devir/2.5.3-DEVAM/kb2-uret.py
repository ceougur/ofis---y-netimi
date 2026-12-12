#!/usr/bin/env python3
# 2.5.3 KB-2 — MUHASEBE / DEVİR KÂHİNİ BAKIMI 20 / K-D 8: karar girdisi + görev metni (ana oturum, 12.12.2026).
# Dayanak: 2.5.3 planı KB-2 (kullanıcı 12.12.2026 onayı) + BAŞ MİMAR KARARI BM-253-KB (KB-1 yalnız cari kâhini; muhasebe kâhininin maddeleri —
# KS39-1'in muhasebe cümlesi, S7B1-B cümlesi, sürücü girdileri, çok yıllı arşiv — KB-2'ye). Kâhin dizinleri ayrı: KB-1 ile aynı anda koşabilir.
# Kodu GÖRMEYEN ajan (ders 5, 40). Karar metinleri 2.5.2 iş listesinden AYNEN çekilir; yalnız baş parantez (kayıt / kaynak), iç tur / araç adları
# ve süreç / bedel cümleleri atılır (her kesim tekil denetlenir); yerine konan kısa söz [köşeli parantez] içindedir.
# Çalıştır (depo kökünden): python3 -I docs/devir/2.5.3-DEVAM/kb2-uret.py  → kb2-kararlar.md + kb2-istem.txt
ANA = "/home/user/ofis---y-netimi"
exec(open(ANA + '/docs/devir/2.5.3-DEVAM/ortak.py', encoding='utf-8').read())
IS2 = open(ANA + '/docs/2.5.2-IS-LISTESI.md', encoding='utf-8').read().split('\n')
SON_MUH = 'a06d68e4d'  # bakım 19 / K-D 7'nin son commit'i (test/bagimsiz/muhasebe/ klasörü; t253-taban'da doğrulandı)


def satir(n, bas):
    s = IS2[n - 1]
    assert s.startswith(bas), (n, s[:90])
    return s


def kes(metin, parca, yerine=''):
    assert metin.count(parca) == 1, ('kes', parca[:70], metin.count(parca))
    return metin.replace(parca, yerine)


def kes_arasi(metin, bas, son, yerine=''):
    assert metin.count(bas) == 1, ('kes_arasi', bas[:60], metin.count(bas))
    i = metin.index(bas)
    j = metin.index(son, i) + len(son)
    return metin[:i] + yerine + metin[j:]


def arasi(metin, bas, son):
    assert metin.count(bas) == 1, ('arasi', bas[:60], metin.count(bas))
    i = metin.index(bas)
    j = metin.index(son, i) + len(son)
    return metin[i:j]


# --- 1.1 S-DKSON-1 = A (soru metni)
q365 = satir(365, '- S-DKSON-1 (YANITLANDI')
q365 = kes_arasi(q365, '- S-DKSON-1 (YANITLANDI', 'D BM-DKSON-R (1)): ', '')
q365 = kes(q365, "; küçük kod (devir ön denetiminin 'değişti' koşulu), son adayın tek düzeltme turunda")
q365 = kes(q365, ' — devrin KDV açılışında değişiklik ister, son turda daha büyük ve riskli')

# --- 1.2 S-KDVB-1 (soru metni; yanıt: 2.5.3'te A) + S-DKDUZ-1 (soru metni; yanıt C — 2.5.3 kısmının yerine S-KDVB-1 = A geçer) + iş satırı
q370 = satir(370, '- S-KDVB-1 (SORULACAK')
q370 = kes_arasi(q370, '- S-KDVB-1 (SORULACAK', 'D BM-KDVB-YU): ', '')
q370 = kes(q370, " — O-1'in 'karşılanmış azalış' kuralı", " — [programın 2.5.2'deki 'karşılanmış azalış' istisnası]")
q370 = kes(q370, "Eski taban t252-b2'de de aynı (gerileme değil). ")
q370 = kes(q370, 'ORTA-1 ile aynı kök', "[S-DKDUZ-1'in yolu] ile aynı kök")
q370 = kes(q370, 'tek terimlik değişiklik, göç yok; ')
q370 = kes(q370, 'ORTA-1 ve iletideki eksik tutar (DÜŞÜK-1) da kapanır', "[S-DKDUZ-1'in yolu] ve iletideki eksik azalış tutarı da kapanır")
q370 = kes_arasi(q370, '; bedel: bir düzeltme ajanı + yeniden koşu', 'paket ~2–3 saat gecikir', '')
q370 = kes_arasi(q370, '; ama yeni yılın KDV çekirdeğine dokunur', "2.5.3'e daha uygun", '')

q369 = satir(369, '- S-DKDUZ-1 (YANITLANDI')
q369 = kes_arasi(q369, '- S-DKDUZ-1 (YANITLANDI', 'D BM-DKDUZ-R): ', '')
q369 = kes(q369, ' (DÜŞÜK-1, aynı kök)')
q369 = kes(q369, "Eski taban t252-b2'de de aynı — gerileme değil; ")
q369 = kes(q369, 'küçük ikinci düzeltme turu — yalnız ')
q369 = kes(q369, '; göç yok')
q369 = kes_arasi(q369, '; bedel: bir düzeltme ajanı', 'BİLİNEN SINIR + 2.5.3', '')
q369 = kes(q369, 'yine kod turu (aynı bedel) ve ')
q369 = kes(q369, ' (son kapı hemen)')

b251 = satir(251, "- 2.5.3'E (S-KDVB-1")
b251 = kes_arasi(b251, "- 2.5.3'E (S-KDVB-1", 'BM-KDVB-YU): ', '')
b251 = kes(b251, " (K'den sonraki ayların mahsuptan sonraki artışını karşılama sayan terim)")
b251 = kes_arasi(b251, ' AYNI TURDA KAPANAN:', '(dk-duz K4).', '')
b251 = kes(b251, "O-1'in 'Ocak mahsubu", "[2.5.2'nin] 'Ocak mahsubu")
b251 = kes(b251, ' (kta2 / son-o1 testleri)')
b251 = kes_arasi(b251, ' KABUL: ana yedek dalındaki', 'yazılı.', '')

# --- 1.3 S-O1K-1 = A (soru metni + karar kaydı)
q368 = satir(368, '- S-O1K-1 (YANITLANDI')
q368 = kes_arasi(q368, '- S-O1K-1 (YANITLANDI', 'D BM-SON-O1-R): ', '')
q368 = kes_arasi(q368, 'PROGRAM BUGÜN (O-1): DURDURUR', 'ana oturum yeniden koştu).',
                 'PROGRAM BUGÜN [ölçüm — kural kaynağı DEĞİL]: devri durduruyor; adımlar izlenince devirli = devirsiz.')
q368 = kes(q368, "; 2.5.2'de YAPILAMAZ (mahsup fişi taşınan tutarı saklamıyor, veri tabanına yeni sütun gerekir) → seçilirse 2.5.2'de A kalır, B 2.5.3'te kodlanır")
d656 = satir(656, '- KULLANICI KARARI 11.12.2026 05:11 UTC — BM-SORU-33')
d656 = kes_arasi(d656, '- KULLANICI KARARI 11.12.2026 05:11 UTC', 'ders 43): ', '')
d656 = kes(d656, ' (O-1 kalıcı testi (f2) iddia ediyor; ana oturum yeniden koştu — D BM-SON-O1-R)')
d656 = kes_arasi(d656, ' Kâhin cümlesi 2.5.3', 'birleştirme / yayın yok.)', '')

# --- 2. S-BRLD-1 / S-BRLD-2 (soru metinleri; yanıt F-4 = A)
q361 = satir(361, '- S-BRLD-1 (YANITLANDI')
q361 = kes_arasi(q361, '- S-BRLD-1 (YANITLANDI', 'D BM-BIRLESIK-D-R): ', '')
q361 = kes(q361, ' Bu turun değiştirdiği yol değil (devirli dilim tur öncesinde de 1–30).')
q361 = kes(q361, ' (kartla tutarlı; kod 2.5.3)', ' (kartla tutarlı)')
q361 = kes(q361, ' Yanıt birleşik ağacı BEKLETMEZ.')
q362 = satir(362, '- S-BRLD-2 (YANITLANDI')
q362 = kes_arasi(q362, '- S-BRLD-2 (YANITLANDI', 'D BM-BIRLESIK-D-R): ', '')
q362 = kes(q362, " — bu turun 'asıl gün' düzeltmesi; tur öncesinde şüpheli 1.500 1–30'a düşüyordu")
q362 = kes(q362, '; 2.5.3)', ')')
q362 = kes(q362, ' Yanıt birleşik ağacı BEKLETMEZ.')
d869 = satir(869, '- BM-SORU-46 (KULLANICI KARARI 11.12.2026 19:56 UTC')
f4 = arasi(d869, 'F-4 = A (S-BRLD-1 = A', 'kullanıcının kendi iletisi)')

# --- 3. KS39-1 = A (soru metni — kb1-uret.py ile AYNI kesimler) + iş satırının iki cümlesi
q363 = satir(363, '- KS39-1 (YANITLANDI 11.12.2026 03:47 UTC = A')
q363 = kes_arasi(q363, '- KS39-1 (YANITLANDI', 'D BM-KC39-R (4)): ', '')
q363 = kes(q363, 'PROGRAMIN BUGÜNKÜ DAVRANIŞI (ÖLÇÜLDÜ 11.12.2026 00:13 UTC — D BM-B2-KAHIN (4); B2 = t252-b2, d94 iki TZ aynı): ',
           'PROGRAMIN BUGÜNKÜ DAVRANIŞI [ölçüm — kural kaynağı DEĞİL]: ')
q363 = kes_arasi(q363, ' HANGİ SEÇENEK KOD DEĞİŞİKLİĞİ İSTER:', 'S-BITIS-1 (4)).', '')
q363 = kes(q363, 'A (KC-39 önerisi)', "A ([kâhin bakımı 39'un] önerisi)")
b237 = satir(237, "- 2.5.3'E (KS39-1 = A")
b237a = arasi(b237, 'kilit tahsilattan önceye alınıp', "Açık Faturalar'da görünmez")
b237b = arasi(b237, 'cari ve muhasebe kâhinlerinin', 'kâhin bakımında kesinleşir')

# --- 5.1 (c) BAŞ MİMAR KARARI BM-KC35-1 (2) — S-T4-1-K = A ile Y11 / Y12
k35 = satir(445, '- BAŞ MİMAR KARARI 03.12.2026 14:10 UTC — BM-KC35-1')
k35_2 = arasi(k35, '(2) BM35-1 (kilit sınırının ölçüm anı)', '(ders 40).')
k35_2 = kes_arasi(k35_2, ' (devir bakımıyla birlikte;', 'notunu da kapsar)', '')

KARARLAR = f"""# MUHASEBE / DEVİR KÂHİNİ BAKIMI 20 / K-D 8 — KARAR GİRDİSİ (2.5.3; mahsuptan sonra azalan İndirilecek KDV, devir açık kalemleri, kilitli POS iadesi; ana oturum yazdı, 12.12.2026)

Bu dosya bu bakımın TEK yeni karar kaynağıdır (CLAUDE.md ders 5, 40, 43). Önceki kararlar YALNIZ kâhinin kendi belgelerinden okunur (`test/bagimsiz/muhasebe/README.md` — son bakım 19 / K-D 7, İ19-…).
OKUMA KURALI (bağlayıcı): aşağıdaki soru metinleri iş listesinden AYNEN alınmıştır (yalnız baştaki kayıt / kaynak parantezi, programın iç tur / araç adları ve süre / bedel cümleleri atıldı; yerine
konan kısa söz [köşeli parantez] içindedir); içlerindeki "program …", "bugün …", "PROGRAM BUGÜN …", "ÖLÇÜLDÜ …", "devirli dosya: …", "örnek …" cümleleri programın DAVRANIŞININ ÖLÇÜMÜDÜR — kural
kaynağı DEĞİLDİR; kural, seçilen şıkkın kendi cümlesi ve "KÂHİNE DÜŞEN" satırıdır. "BAŞ MİMAR KARARI" satırları kullanıcıya gösterilmiş, itiraz edilmemiş baş mimar kararlarıdır (ders 40 — kaynak
olarak geçerli, adıyla yazılır). "ANA OTURUM ÖZETİ" satırları kaynağı programın karşılaştırma raporu olan girdilerin ana oturumca yazılmış KISA özetidir — kural DEĞİL, yalnız "neye bak" söyler;
kuralı kendi belgelerinden okursun. Kararların kendi örnek sayılarını ELLE yeniden hesaplarsın; tutmazsa kuralın metnine göre hesapladığını yaz, farkı raporda göster. "SENARYO VERİSİ" satırları
yalnız KURULUMDUR: beklenen değerleri SEN kendi modelinle, kurallardan hesaplarsın. Bir kuralın iki okuması çıkarsa KODLAMA — raporda "KULLANICIYA SORULMALI" (o alanlarda SUS). Konusu modelde HİÇ
olmayan madde yalnız belgene yazılır (DENENMEYEN, nedeniyle).

## 0. Yanıtların dayanağı (kullanıcının kendi iletileri, AYNEN)
- 12.12.2026, AYNEN: "2.5.3 planını onaylıyorum, tek isteğim mümkünse tüm ajanlarla önce düzeltme işlerini başlatman, bir birini bekleyen iş yoksa. ajan kapsamlarını özeleştirine uygun başlat"
  — bu bakımın kendisi (planın devir kâhini KDV bakımı; 2.5.2'de bilinçli SUS / BİLİNEN SINIF bırakılan yolların kâhin tarafı).
- 11.12.2026 19:56 UTC, AYNEN: "önerilerinin hepsini uygun" — 2.5.3 planının sekiz sorusu öneriyle; bu bakımı ilgilendiren: {f4}.
- 11.12.2026 05:26 UTC, AYNEN: "Soru S-KDVB-1  sonraki sürümde önerin ile düzeltilsin" — S-KDVB-1: 2.5.2'de böyle kalır, 2.5.3'te öneri A.
- 11.12.2026 05:16 UTC, AYNEN: "Soru S-DKDUZ-1 için c şıkkı nı uygula" — S-DKDUZ-1 = C (2.5.2'de bilinen sınır; 2.5.3 kısmının yerine S-KDVB-1 = A geçer — 1.2).
- 11.12.2026 05:11 UTC, AYNEN: "Bekleyen karar — S-O1K-1 için önerini uygula" — S-O1K-1 = A.
- 11.12.2026 03:47 UTC, AYNEN: "önerilerini uygula" — S-DKSON-1 = A ve KS39-1 = A (aynı iletide S-BRLD-1 / -2 = C idi; 19:56'daki F-4 = A ile A'ya döndü).
- 10.12.2026 ~18:12 UTC, AYNEN: "önerini uygula, öz eleştirelerini bundan sonraki adımlarda göz önünde tut" — S-BITIS-1 = A (2.5.2'nin sonunda yeni kâhin bakımı yok; kâhin maddeleri 2.5.3'e).
- 10.12.2026 16:23 UTC, AYNEN: "C şıkkı" — S7B1-B = C (senin belgende İ19-5; DEĞİŞMEZ — §4 yalnız bir cümleyi düzeltir).

## 1. KDV — MAHSUPTAN SONRA AZALAN İNDİRİLECEK KDV DEVRİ DURDURUR

### 1.1 Devredilen yılın ayı — S-DKSON-1 = A
Soru metni (AYNEN): {q365}
YANIT: A (§0).
KÂHİNE DÜŞEN: senin İ18-6'n (S-DKD2-2 = A'nın "azaltan eş" kolunda kâhin SUSAR; azaltan eşi kuran senaryo "senaryo hatası") KALKAR: K yılının bir ayında KDV mahsubundan SONRA o ayın İndirilecek
KDV'si AZALIRSA (örnek: mahsup edilmiş ayın alış faturası iptal) devir DURUR — artan eşle (S-DKD2-2 = A) aynı neden ve aynı dört alanlı ileti düzeni (ne oldu: ay ve fark; ne yapmalı: o ayın
mahsubunu Geri Al → yeniden mahsup et → Ön İzleme'yi yeniden başlat). Adımlar izlenince devirli = devirsiz. İ16-1'in bakiye temelli ölçüsüyle ilişkisini (azalış ayı kendi ölçünde zaten mi
duruyordu, yoksa yalnız İ18-6'nın SUS'u mu bunu örtüyordu) kural yorumunda yaz.

### 1.2 Yeni yılın ilk ayı devirden ÖNCE mahsup edilmişse — S-KDVB-1 = A (2.5.3); S-DKDUZ-1'in 2.5.3 kısmının YERİNE geçer
Soru metni — S-KDVB-1 (AYNEN): {q370}
Soru metni — S-DKDUZ-1 (AYNEN; yanıtı C — 2.5.2'de bilinen sınır): {q369}
YANIT: S-KDVB-1 — "sonraki sürümde önerin ile": 2.5.3'te A. Sonraki sürüme kalan iş satırı (AYNEN): {b251}
KÂHİNE DÜŞEN: K yılının bir ayında mahsuptan SONRA İndirilecek KDV azalırsa devir HER DURUMDA durur — K+1'in (yeni yılın) bir ayı devirden önce mahsup edilmiş olsa ve o mahsup azalışı düşmüş olsa da
(azalıştan sonra yapılmış K+1 mahsubu "karşılama" SAYILMAZ), K+1'e o ayın mahsubundan sonra alış girse de. Adımlar: K+1 ayını Geri Al → K'nin azalan ayını Geri Al → K'nin ayını yeniden mahsup et
→ K+1 ayını yeniden mahsup et → Ön İzleme; izlenince devirli = devirsiz (yeni yılda dönem etiketli 191 / 391 artığı yok; K+1 ayının ödenecek / devreden KDV'si ve 360 toplamı devirsizdeki gibi).
Bugüne dek "K+1 mahsubu azalışı düştüyse devir geçer" diye yazdığın bir beklenti varsa "devir durur, adımları ister" olur (G3'te adıyla).

### 1.3 Önceki yılın ayı, devredilen yılın mahsuplarından SONRA azalırsa — S-O1K-1 = A
Soru metni (AYNEN): {q368}
YANIT ve karar kaydı (AYNEN): {d656}
KÂHİNE DÜŞEN: senin İ16-2'n ("K'nin yılından ÖNCEKİ yılların ayları devri DURDURMAZ; yalnız Devir Raporu bilgisi") bu alt durumda S-DKSON-1 = A'ya BIRAKILIR: K−1 yılının bir ayında, K yılının
mahsupları yapıldıktan SONRA İndirilecek KDV azalırsa devir DURUR; adımlar K'nin SON mahsubunu Geri Al → yeniden mahsup (azalış K'nin son mahsubunda düşülür) → Ön İzleme; izlenince devirli =
devirsiz. Mahsupsuz önceki yıl ayı (İ16-2'nin asıl konusu) DEĞİŞMEZ — yalnız bilgi. İletinin hangi AYI söylediği (azalışın ayı mı, yeniden yapılacak K mahsubunun ayı mı) kararın sözünden tek
okunmuyorsa KODLAMA — KULLANICIYA SORULMALI (o alan SUS; durma kararı ve tutar DEĞERLE).

### 1.4 SENARYO VERİSİ (yalnız kurulum; beklenenleri SEN hesaplarsın; K = 2026, devir günü 05.02.2027)
(a) [S-DKDUZ-1'in yolu] Kasım satış 1.000 + KDV 200 (mahsup); Aralık satış 500 + KDV 100, alış 300 + KDV 60 (mahsup); Ocak (K+1) satış 200 + KDV 40, Ocak mahsubu devirden önce; SONRA Aralık
    alışı iptal; SONRA Ocak'a 20.01 tarihli alış — (a1) 400 + KDV 80, (a2) 100 + KDV 20 (iki veri: azalıştan büyük / küçük artış — ders 59).
(b) [S-KDVB-1'in yolu] Kasım ve Aralık (a) gibi; Aralık alışı iptal Ocak mahsubundan ÖNCE; Ocak satış 200 + KDV 40, Ocak mahsubu devirden önce (azalışı düşer); Ocak mahsubundan sonra Ocak'a geç
    alış — (b1) yok, (b2) 100 + KDV 20.
(c) [S-O1K-1] 2025 Aralık satış 100 + KDV 20, alış 50 + KDV 10, mahsup; 2026 Kasım ve Aralık'ta en az birer KDV'li satış / alış, ikisi de mahsup; SONRA 2025 Aralık alışı iptal; devir 2026.
(d) [S-DKSON-1'in temel yolu] (a)'nın Kasım / Aralık'ı; Ocak'ta mahsup YOK; Aralık mahsubundan sonra Aralık alışı iptal; devir.
(e) Karşı örnekler: azalış yerine ARTIŞ (S-DKD2-2 = A — bugünkü gibi durur); azalış mahsuptan ÖNCE (devir durmaz); mahsupsuz önceki yıl ayı (İ16-2 — yalnız bilgi).
Her biri için: durma nedeni + ay + fark; adımlar izlenince devirli ↔ devirsiz karşılaştırması (yeni yıl 191 / 391, K+1 ödenecek / devreden, 360 toplamı). Tarihleri iki saat dilimine duyarlı seç
(gece yarısı İstanbul ↔ UTC; ders 13).

## 2. DEVİR AÇIK KALEMLERİ — S-BRLD-1 = A, S-BRLD-2 = A (F-4 = A)
Soru metni — S-BRLD-1 (AYNEN): {q361}
Soru metni — S-BRLD-2 (AYNEN): {q362}
YANIT: ikisi de A (§0 — 19:56 UTC iletisi; 03:47'deki C'nin yerine).
KÂHİNE DÜŞEN: senin modelinde Alacak Yaşlandırma raporu YOK (İ16-15 / İ17-6) → dilim beklentisi DENENMEYEN (kapsam dışı; nedeniyle). Modelde olan kısmı: (a) S-BRLD-1 = A — K'de açık kalan
alıştan iade belgesinin devir açık kaleminin günü BELGE GÜNÜDÜR (senin açık kalemindeki `belge_tarihi` zaten asıl gün mü — İ16-15; zaten varsa "zaten var"); (b) S-BRLD-2 = A — devir çıktısındaki
şüpheli kısım TEK satır değil, KALEM KALEM yazılır (her kalem kendi belge günü ve tutarıyla; toplam = şüpheli tutarı). Şüpheli payının kalemlere DAĞILIMI (hangi kaleme ne kadar — en eski kalemden
mi, orantılı mı, başka) kendi kurallarında (kitap, 2.3.0 şüpheli kabul K1–K7) yazılı değilse KODLAMA — KULLANICIYA SORULMALI (ders 43; her okumada örnek 1.000 (20.08) + 1.000 (20.11), şüpheli 1.500'ün
kalem tutarları); o alanlarda SUS, toplam DEĞERLE.

## 3. KS39-1 = A — POS İADESİNİN AYRI KALEMİ, KİLİT GERİ ALINIP YENİDEN KONUNCA (muhasebe tarafı)
Soru metni (AYNEN): {q363}
YANIT: A (§0). Sonraki sürüme kalan iş satırının cümleleri (AYNEN): "{b237a}"; "{b237b}".
KÂHİNE DÜŞEN: senin İ19-2'ndeki bu sınıfın SUS'u (kilit izi — iade yazıldıktan sonra kilidin bir an kaldırılmış ya da tahsilattan önceye alınmış görülmesi; senin senaryon s193d) KALKAR; beklenti
A — durum yalnız GÜNCEL kilide bakar (KS38-2 = B'nin simetriği): kilit yeniden tahsilatı kapsayan güne gelince iadenin ayrı kalemi geri döner, fatura açık görünmez; bakiye, gecikmiş, defter üç
seçenekte aynı (soru metni). Bu sınıfın alanları DEĞERLE (s193d dahil). Kilit izinin başka bir sınıfı SUS'luyorsa (senaryo hatası düzeni) o DEĞİŞMEZ.

## 4. S7B1-B = C — BELGE CÜMLESİ (beklenti DEĞİŞMEZ)
ANA OTURUM ÖZETİ (kaynak: S-BITIS-1 = A'nın 2.5.3'e bıraktığı iş satırı): programın Mutabakat Testi'ndeki "Kilit Günündeki Cari Bakiyeleri (Ana Defter = Cari Ekstresi)" denetimi 2.5.2'den
ÇIKARILDI (2.5.3'te yeniden tasarlanacak). Kâhin Mutabakat Testi'ni modellemiyor.
KÂHİNE DÜŞEN: README'deki S7B1-B BİLİNEN SINIF satırında ve İ19-5'te Mutabakat denetimini anan söz ("kilitteki Mutabakat denetimi" ya da aynı anlamdaki söz) "kâhin Mutabakat Testi'ni modellemez —
kapsam dışı" diye düzeltilir. Beklenen değer, SUS, senaryo DEĞİŞMEZ (G3'te bu madde için 0 satır).

## 5. ANA YANITTAN SONRA (süre hedefi içinde; kalmazsa raporun SONRAKİ SÜRÜME başlığına)
### 5.1 Karşılaştırmadan kâhine düşen girdiler (iş satırının dördüncü kalemi)
(a) ANA OTURUM ÖZETİ — s176a / s176b senaryo hijyeni: senaryoda alıştan iade belgesi satış belgeleriyle AYNI numara serisinden ve o serideki önceki belgeden ESKİ tarihle numaralanıyor. Kendi
    Kaynaklar'ındaki "NUMARA" sıra-tarih kuralınla oku: senaryonun konusu numara değilse senaryo bu kurala takılmayacak biçimde düzeltilir (tarih sırası); konusu buysa beklenti kendi kuralının dediği.
(b) ANA OTURUM ÖZETİ — s169: dilindeki `donem_kilidi_ac` olayının `yedekten: true` alanının anlamı belgende tanımlı değil (eski sürümde yapılmış kilit açma mı?). Kendi README'ndeki tanımla
    yeniden oku; kendi S-KLDK-1 = A kuralın (Kural Farkı düzeltme fişi varken kilidin geri alınması) bu olayda kabul mü red mi diyor — kuralınla yaz; tanımsız kalırsa DENENMEYEN + "SÜRÜCÜ İÇİN".
(c) BAŞ MİMAR KARARI (03.12.2026; kullanıcıya gösterildi, değiştirilmedi), AYNEN: {k35_2}
    KÂHİNE DÜŞEN: senin bakım 3'teki Y11 / Y12 "yazıldığı anın kilidi" okuman bağ / iade / Mahsup Et için GÜNCEL kilide çevrilir; S19 (karşılıksız çek) yazım anında kalır. Değişen beklentiler
    (senin s67 g2b / g2c ve s73 g2b'nin gecikmiş alanları dahil) G3'te adıyla.
(d) ANA OTURUM ÖZETİ — s186a / s186b: kalemsiz (yalnız tutarlı) iadede matrah ile KDV'nin ayrılmasında kuruş yuvarlaması (üçüncü ondalık) adım / mizan / devir sayısında kuruş farkı doğuruyor.
    Kendi kural kitabında yuvarlama kuralı (hangisi önce yuvarlanır — matrah mı KDV mi; satır mı belge mi) yazılıysa ona göre; yazılı değilse KODLAMA — KULLANICIYA SORULMALI (ders 43; iki okumanın
    kuruşları); o alanlarda SUS.
(e) ANA OTURUM ÖZETİ — s138b / s149c: bu iki senaryonun mahsup adımı, senin s138a / s149a / s149b / s159'da red verdiğin aileyle (S-KSEML-1 = A — eski kayıtla mahsup) aynı aileden mi — kendi
    kuralınla oku; aynıysa red, değilse gerekçesiyle kabul.
### 5.2 Çok yıllı arşivin bilanço değişmezi (DEVIR-PLANI KG-12 = A)
Kaynak: `docs/devir/DEVIR-PLANI.md`'de YALNIZ KG-12'nin cümlesi (ve kendi Kaynaklar'ındaki bölümler). Modelinde çok yıllı devir zinciri varsa her arşiv yılı için değişmez olarak öz teste: arşiv yılının
bilançosu kendi içinde denk; arşivin kapanışı sonraki yılın açılışına eşit; devir yapılmamış önceki yılların sonucu KG-12'nin dediği hesaplarda. Zincir yoksa DENENMEYEN.

## 6. BU BAKIMA GİRMEYENLER
- Cari kâhini (`test/bagimsiz/cari/**`) — ayrı bakımda (aynı anda sürüyor); yalnız KS39 / d94 geçen satırları OKUNUR, YAZILMAZ.
- Alacak Yaşlandırma raporu ve Mutabakat Testi modelde yok — dile EKLENMEZ.
- BAŞ MİMAR KARARI (12.12.2026; kullanıcıya gösterilir): 2.5.2'nin iki iç bakım kalemi — devir ön denetimi beşinci turunun beş sınıfı için senaryo ve iki kâhinin ortak "bilinen fark" kayıt
  biçimi — bu bakıma GİRMEZ (programı etkilemez; kaynak metinleri ayrı bir özet ister) → sonraki sürüm.

## 7. DİL
Yeni dil adımı ya da var olan adıma yeni alan EKLENMEZ. Eksik varsa: SUS + DENENMEYEN + raporda "SÜRÜCÜ İÇİN" satırı (adım adı, alanlar, anlamı, hangi kullanıcı işlemine denk geldiği —
programın ekranındaki adıyla). Var olan alanın anlamı değişiyorsa (ör. devir çıktısındaki şüpheli satırının kalem kalem olması) "SÜRÜCÜ İÇİN"de alan alan yazılır.
RASTGELE ÜRETİCİ: rastgele bölümüne bu bakımın yolları eklenir — mahsup edilmiş ayın alışının iptali (K ayı; K+1 mahsubu devirden önce / sonra; K−1 ayı K mahsuplarından sonra) ve Geri Al →
yeniden mahsup adımları; çok kalemli şüpheli carinin devri; kilit geri alınıp yeniden konunca kilitli POS iadesi. Bu bölüm ANA YANITTAN SONRA ve süre hedefiyle.
"""

YASAK_SOZ = ['server/', 'client/', '.mjs', 'yedek-ana', '/root/', 'docs/kanit/', '-rapor.md', 'IS-LISTESI', 'PLAN-TASLAK', 'D BM-', 'BM-SORU', 'BM-DKSON',
             'BM-KDVB', 'BM-DKDUZ', 'BM-SON-O1', 'BM-SUR8', 'BM-KC35', 'BM-KC39', 'BM-BIRLESIK', 'BM-B2', 'BM-SUR7', 'BM-KLDK', 'BM-BITIS', 't252-', 't253-',
             'O-1', 'p-kusku', 'kta2', 'son-o1', 'dk-duz', 'ORTA-1', 'DÜŞÜK-1', 'KTB', 'party:', 'accounts-at-lock', 'rule-diff', 'kdvMahsup', 'facts.',
             'sur8', 'Uzun Doğrulama', 'UD #', 'invoices', 'ledger', 'program.mjs', 'karsilastir', 'KC-39', 'KC-35', 'yedek dal']
for _s in YASAK_SOZ:
    assert _s not in KARARLAR, 'karar girdisinde yasak söz: ' + _s
# Süreç sözleri yalnız §0'daki kullanıcı alıntılarında (AYNEN) geçebilir; kural bölümlerinde YOK.
_kural = KARARLAR[KARARLAR.index('\n## 1. KDV'):]
for _s in ('dar kontrol', 'ajan', 'aday kapısı', 'GitHub', 'CI ', 'tam test', 'tohum'):
    assert _s not in _kural, 'kural bölümlerinde süreç sözü: ' + _s

KB2 = f"""Sen DestekOfis projesinde KÂHİN BAKIMI ajanısın (2.5.3): MUHASEBE / DEVİR KÂHİNİ BAKIMI 20 / K-D 8 (`test/bagimsiz/muhasebe/`) — defter ve yıl sonu devrinin kodu görmeyen temiz oda modeli. PROGRAMIN KODUNU GÖRMEZSİN (ders 5, 40). Eforun high. Yanıtın Türkçe. Temiz bağlamla YALNIZ bu bakımın girdisini işlersin (ders 46). Cari kâhinine DOKUNMAZSIN (ayrı bakım, aynı anda sürüyor).

{KURALLAR_KULLANICI}
{DEVIR_NEDEN}
KULLANICI KURALI — AJAN SÜRESİ (11.12.2026 ~07:48 UTC, AYNEN: "DÜN AKŞAM ÖZ ELEŞTİRİNDE BAHSETTİĞİN AJANLARI GEREKSİZ UZUN ÇALIŞTIRMAMA KURALINI UYGULA"): önce ANA YANIT — girdinin §1–§4'ü için İş 0–4 + rapor taslağı (hedef: başlangıçtan ≤ 90 dk — plan; aşacaksan nedeniyle rapora yaz ve ANA YANITI yine o noktada commit + yedek dalına gönder; taslağın EN BAŞINA 'ANA YANIT HAZIR: <commit> (<saat UTC>)'); sonra §5, §7 ve İş 5–8 (hedef: ~2 saat daha). Ana oturum 'bitir ve raporla' derse yarım kalanı DENENMEYEN'e yazıp raporlarsın.
Aşağıdaki ortak kurallardaki 'ANA YANIT' ve 'AJAN KOŞAR' satırları senin için şöyle okunur: düzeltme = kural yorumu + model + elle senaryolar; eski kod kırmızısı = ESKİ KÂHİN kırmızısı (İş 4); mutant = kâhin mutantları (İş 3, 7). Kâhin ↔ program karşılaştırması (`npm run test:kahin-defter`, `npm run test:surucu-muhasebe`) ANA OTURUMUNDUR.

## Girdi
Tek YENİ karar kaynağın: `{ANA}/{DEVAM}/kb2-kararlar.md` (TAMAMINI oku — ana ağaçtan oku, kopyalama; başındaki OKUMA KURALI bağlayıcı). Önceki kararlar YALNIZ kâhinin kendi belgelerinden.

## Hazırlık
1. Kendi ağacında (kendi commit'in YOKKEN) `git reset --hard {TABAN}`; `git log --oneline -1` ile doğrula. `git log --oneline -1 -- test/bagimsiz/muhasebe/` {SON_MUH}'i göstermeli (kâhin bakımı 19 / K-D 7'nin son hâli); değilse DUR ve bildir. G3 tabanı {TABAN}. `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK). Çalışma klasörün `{SP}/kb2` (yoksa aç; `TMPDIR={SP}/kb2/tmp`).
2. ÖNCE oku: `CLAUDE.md` (dersler 1–60; özellikle 5, 6, 7, 13, 16, 22, 31, 38, 40, 43, 44, 52, 54, 55, 56, 59), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md`, girdi dosyası; `test/bagimsiz/muhasebe/README.md` (başlıklar; 'Kaynaklar', 'Senaryo dili', 'Model kapsamı', 'Değişmezler', 'Elle beklenenlerin yazılış sırası'; bakım K-D … 19 / K-D 7 bölümlerinin kural tabloları; 'İ16-1', 'İ16-2', 'İ16-15', 'İ17-6', 'İ17-13', 'İ18-1', 'İ18-6', 'İ19-1', 'İ19-2', 'İ19-5', 'S7B1-B', 'KS39', 's193d', 'S-KLDK-1', 'S-KSEML-1', 'Y11', 'Y12', 'S-T4-1-K', 'S19', 'NUMARA', 'şüpheli', 'belge_tarihi' geçen yerler — başlık + arama; uzun satırlı belgede düzenli ifadeli grep takılabilir — python ile satır satır); kendi `model.py`, `test_model.py`, `senaryolar_elle.py`, `uretici.py`, `uret_beklenen.py`, `mutasyon.py`, `senaryolar/` (kendi kodun — gereken kadar); kendi 'Kaynaklar'ındaki belgeler (gereken kadar; KDV mahsup ve şüpheli maddeleri); `docs/devir/DEVIR-PLANI.md` (yalnız kendi Kaynaklar'ındaki bölümler + KG-12'nin cümlesi); `test/bagimsiz/cari/KARARLAR.md` (yalnız 'KS39' ve 'd94' geçen satırlar — OKUNUR, YAZILMAZ).

## Yasaklar (bağımsızlık — ders 5, 40)
- OKUNMAZ: `server/`, `client/`, `bulut/`, `packaging/`, `tools/` (yalnız `tools/kanit.mjs` ÇALIŞTIRILIR), programın `test/*.test.mjs` dosyaları, `test/e2e/`, `test/mutabakat/`, `test/guvenilirlik/`, `test/fixtures/`, `test/bagimsiz/muhasebe-surucu/` (sürücü ve onun sınıflama / yapım dosyaları), `test/bagimsiz/whatsapp-248/` ve öbür kâhinler (cari kâhininde yalnız yukarıdaki satırlar); `docs/*-IS-LISTESI*` (HER sürümü — eski commit'teki hâli dahil); `docs/devir/**` (bu görevin girdisi `kb2-kararlar.md`, kendi rapor dosyan ve `docs/devir/DEVIR-PLANI.md`'nin yukarıdaki bölümleri HARİÇ — öbür her dosya, 2.5.3 planı, iş listesi, öbür görev metinleri, sürücü raporları, `ortam/` KESİNLİKLE okunmaz); `docs/erp/` altında kendi 'Kaynaklar'ında adı geçmeyen dosyalar; `docs/kanit/` altında başka işlerin dosyaları; `{SP}/` altında yalnız `yuk-kilit.sh` okunur (öbür her şey — ana oturumun betikleri ve ham çıktıları dahil — OKUNMAZ); git geçmişinin içeriği (yalnız kendi commit'lerin ve kâhin klasörünün `git log --oneline`'ı). CLAUDE.md'nin 'Açık iş' bölümünde programın durumu hakkında gördüğün hiçbir şey kural / beklenti kaynağı DEĞİLDİR.
- YAZABİLECEĞİN: yalnız `test/bagimsiz/muhasebe/**`, `docs/kanit/<bugünün tarihi>/kb2-*` ve `{DEVAM}/kb2-rapor.md`. Başka her şey YASAK (cari kâhini dahil).

## İş (sırayla)
0. KURAL BAŞINA YORUM (KODDAN ÖNCE, AYRI commit — ders 40): README'ye yeni '## Kâhin bakımı 20 / K-D 8 (2.5.3; …)' bölümü ve '### Kural başına yorum (İ20-1 …)' tablosu. Girdinin her maddesi (1.1–1.4, 2, 3, 4; §5 ve §7 ayrı satırlar; §6 tek satır) için: modelde bugün ne var, ne değişir, hangi alan SUS'tan çıkar ya da SUS'a döner, hangi eski beklenti değişir (eski → yeni, karar adıyla), kararın hangi sözüne dayanır; zaten işlenmişse 'zaten var — İ…'; konusu modelde yoksa 'kapsam dışı — <neden>' (DENENMEYEN). 1.3'ün ileti ayı, 2'nin şüpheli dağılımı ve 5.1 (d)'nin yuvarlaması için okumanın tek mi iki mi olduğu gerekçesiyle BU commit'te.
1. MODEL: 1.1 (İ18-6'nın azaltan eş SUS'u kalkar — durdurur), 1.2 (K+1 mahsubunun "karşılaması" devri geçirmez), 1.3 (K mahsuplarından sonra azalan K−1 ayı durdurur; adımlar K'nin son mahsubu), 2 (açık kalem günü; şüpheli kalem kalem — dağılım okuması tekse), 3 (s193d sınıfının SUS'u kalkar), 4 (yalnız belge). Var olan alanların anlamı değişiyorsa 'SÜRÜCÜ İÇİN'de alan alan yaz. §7 dışında yeni dil adımı / alanı YOK.
2. ELLE SENARYOLAR: girdinin 1.4 (a1, a2, b1, b2, c, d, e) verileri, 2'nin iki örneği (16.12.2026 açık alıştan iade 120 / 05.01.2027; 1.000 (20.08) + 1.000 (20.11), şüpheli 1.500), 3'ün örneği (F2 500 / 05.10 POS tahsilatı / kilit 31.10 / 05.11 iade 100 / kilit 03.10 / yeniden 31.10). Beklenenler ELLE (model koşulmadan; hesap yorumda). Her kabul verisi AYIRT EDİCİ (ders 59): her senaryonun yorumunda 'hangi yanlış kod bu testi geçerdi?' sorusunun yazılı yanıtı (ör. 1.2'de K+1 mahsubunun azalışı karşıladığını sayan kod b1'i geçirir mi; a1 ↔ a2 hangi yanlış ölçüyü ayırır; 1.3'te önceki yıl ayını yalnız bilgi sayan kod c'yi geçirir; adımlardan sonra hâlâ durduran kod "devirli = devirsiz" adımında kırmızı mı). İki saat dilimine duyarlı tarih (ders 13).
3. ÖZ TEST + MUTASYON: her yeni / değişen kuralın tersi en az bir mutant — en az: azaltan eşte SUS (eski İ18-6); K+1 mahsubu azalışı düştüyse devir geçer (karşılama istisnası); K+1'e mahsuptan sonra gelen artış azalışı karşılar; K−1 ayının azalışını yalnız bilgi sayar; adımlar izlendikten sonra da durdurur; şüpheli tek satır, en eski kalemin günüyle; açık iade kaleminin günü belge günü değil (rapor ya da devir günü); KS39-1'de kalem bir kez kalkınca kalıcı (B); 5.1 (c) uygulandıysa: bağ için yazıldığı anın kilidi. Her biri en az bir testte BEKLENEN NEDENLE kırmızı (iletisi okunur — ders 38). Önceki bakımların mutantları hâlâ yakalanıyor mu (yaşayan mutant adıyla; beklenen bedelse gerekçesiyle). Yeni mutantlar iki saat diliminde, ayrı ayrı.
4. ESKİ KÂHİN KIRMIZISI: değişiklikten ÖNCE `mkdir -p {SP}/kb2/eski && git archive HEAD test/bagimsiz/muhasebe | tar -x -C {SP}/kb2/eski/` (yalnız kâhin dosyaları; benzersiz klasör — ders 23, 25; DİSKTE); yeni / değişen senaryolar eski modelde BEKLENEN NEDENLE kırmızı ya da (SUS'lu sınıf olduğu için) 'eski modelde SUS — değer yok' — İKİ saat diliminde; her birinin nedeni yazılır. → ANA YANIT: buraya kadar commit + yedek dalı + rapor taslağı.
5. G3 (beklenen fark dökümü): bakım 19'a göre (taban {TABAN}) değişen / yeni / kalkan beklenenler senaryo senaryo; girdinin maddelerinin alanları DIŞINDA BEKLENMEYEN 0. SUS'tan çıkan ve SUS'a dönen her anahtar adıyla ve maddesiyle (İ18-6'nın azaltan eşi, s193d, 5.1 (c)'nin s67 / s73 alanları ayrı tablolar).
6. GİRDİNİN §5'i ve §7'nin RASTGELE bölümü (süre hedefiyle): 5.1 (a)–(e), 5.2; rastgele bölüm öz test tohumlarıyla (iki TZ) koşulur; bölümün tohum başına işlem sayısı ve süresi rapora.
7. TOPLU SORULAR + TAM MUTASYON: kararların söylemediği HER alt durum raporun 'KULLANICIYA SORULMALI' bölümünde TEK listede (durum, en küçük örnek, iki okuma, her okumada etkilenen sayılar — 191 / 391, ödenecek / devreden, 360, açık kalem, şüpheli kalem; çok uç durumsa üçüncü seçenek 'Uç durum böyle kalsın (BİLİNEN SINIR)'; 'Yaygın programlarda nasıl' — belgesi okunmadıysa 'okunmadı'); o alanlarda SUS. Önceki bakımlarda sorulanları YİNELEME. TAM mutasyon EN SONDA bir kez, YALNIZ TZ=UTC (İstanbul'u ana oturum koşar), parçalara bölünmüş (aşağıda).
8. Yalnız süre kalırsa: README'nin 'DENENMEYEN / BİLİNEN SINIRLAR' bölümünü bu bakıma göre güncelle (kapsam dışı kalanlar dahil).

## Yöntem
- Kâhinin testleri iki TZ (TZ=UTC ve TZ=Europe/Istanbul): `KANIT_DIR={SP}/kb2/kanit node tools/kanit.mjs kos kb2-<ad> -- python3 -I -B <dosya>` (öz test ve mutasyon komutları kendi README'ndeki 'Çalıştırma' bölümündeki gibi). Ölçüm DIŞI HER koşu `bash {SP}/yuk-kilit.sh timeout -k 5 <sn> <komut>` altında (paylaşımlı kilit; süre sınırı sarıcının İÇİNDE; bekleyen bir ölçüm varsa sarıcı bekler).
- TEST BÖLME (kullanıcı 02.12.2026, AYNEN: "kapsayıcı kopmasına önlem olarak sen ve ajanlar 30 dakikayı geçecek testleri bölerek yapın"): tahmini süresi 30 dakikayı aşacak HER koşu (tam mutasyon, geniş tarama, tohum dizisi) ≤ ~30 dk'lık PARÇALARA bölünür; her parça kendi `kanit.mjs kos` kaydıyla (adın sonunda `-p<n>`) AYRI koşulur, biter bitmez kanıtı 'Kanıt:' commit'iyle yedek dalına; eksik ya da yarım parça varsa sonuç BELİRSİZ (ders 2).
- Yük: önce `cat /proc/loadavg`; 4'ün üstündeyse tek seferlik bekle, sonra yeniden oku. Kullanılabilir bellek 2 GB'ın altındaysa yük koşusu başlatma. Disk 5 GB'ın altına düşmez (`df -h /`).
- Kanıt (ham çıktılar) `docs/kanit/<bugünün tarihi>/kb2-*` altında, ayrı 'Kanıt:' commit'leriyle. Not defterin BENZERSİZ ve DİSKTE: `{SP}/kb2/`.

{kurallar('kb2', kod=False)}

## Rapor (son iletin; Türkçe; kısa cümle, madde, tablo)
EN BAŞTA 'ANA YANIT HAZIR' satırı ve beş-altı cümlelik sonuç. Sonra: madde madde yorum (1.1–1.4, 2, 3, 4, §5, §7; 'zaten var' ve 'kapsam dışı' olanlar dahil; §6 tek satır); 1.3 / 2 / 5.1 (d)'de okumanın tek / iki olduğu ve gerekçesi; SÜRÜCÜ İÇİN (anlamı değişen alanlar, alan alan; değişmediyse 'değişmedi'); SUS'tan çıkan ve SUS'a dönen anahtarların TAM listesi (senaryo + anahtar + madde); yeni / değişen elle senaryolar ve DERS 59 TABLOSU; mutant tablosu (iki TZ; tam mutasyonun UTC parçaları); eski kâhin kırmızısı tablosu (iki TZ, nedenleriyle); G3 özeti (beklenmeyen 0 mı); rastgele bölümün sayıları; KULLANICIYA SORULMALI (numaralı, öneriyle); BAŞ MİMAR KARARI GEREKİYOR; SONRAKİ SÜRÜME; DOĞRULANMADI; DENENMEYEN; commit listesi; yedek dalının ucu; ana oturumun yeniden koşacağı komutlar (öz test iki TZ, mutasyon, rastgele bölüm).
"""

if __name__ == '__main__':
    for ad, metin in (('kb2-kararlar.md', KARARLAR), ('kb2-istem.txt', KB2)):
        yol = ANA + '/' + DEVAM + '/' + ad
        open(yol, 'w', encoding='utf-8').write(metin)
        print('yazıldı', yol, len(metin), 'karakter', metin.count('\n') + 1, 'satır')
