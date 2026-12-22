#!/usr/bin/env python3
# 2.5.3 KB-1 — CARİ KÂHİNİ BAKIMI 41: karar girdisi + görev metni (ana oturum, 12.12.2026).
# Dayanak: 2.5.3 planı KB-1 (kullanıcı 12.12.2026 onayı) + BAŞ MİMAR KARARI (kullanıcıya turun son iletisinde gösterilir, değiştirebilir):
# KB-1 YALNIZ cari kâhini (test/bagimsiz/cari/**). Muhasebe kâhininin maddeleri (KS39-1'in muhasebe cümlesi, S7B1-B cümlesi, sürücü girdileri,
# çok yıllı arşiv) KB-2'ye — kâhin dizinleri ayrı (plan çakışma tablosu), iki bakım aynı anda koşabilir. KS38-1 / -2 / -3 bakım 39'da işlenmiş
# (cari KARARLAR §51, muhasebe İ19 — ana oturum belgeden okudu): yeni iş yok.
# Kodu GÖRMEYEN ajan (ders 5, 40). Karar metinleri 2.5.2 iş listesinden AYNEN çekilir; yalnız baş parantez (kayıt / kaynak), iç tur / araç adları
# ve süreç / bedel cümleleri atılır (her kesim tekil denetlenir); yerine konan kısa söz [köşeli parantez] içindedir.
# Çalıştır (depo kökünden): python3 -I docs/devir/2.5.3-DEVAM/kb1-uret.py  → kb1-kararlar.md + kb1-istem.txt
ANA = "/home/user/ofis---y-netimi"
exec(open(ANA + '/docs/devir/2.5.3-DEVAM/ortak.py', encoding='utf-8').read())
IS2 = open(ANA + '/docs/2.5.2-IS-LISTESI.md', encoding='utf-8').read().split('\n')
KC40 = open(ANA + '/docs/devir/2.5.2-DEVAM/kc40-kararlar.md', encoding='utf-8').read()
SON_CARI = '5f2a549f9'  # bakım 40'ın son commit'i (KARARLAR.md ve model.py; t253-taban'da doğrulandı)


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


# --- S-DKUD4586E-1 (soru metni; yanıt B: 2.5.2'de bilinen sınır, 2.5.3'te A'nın kuralı)
q377 = satir(377, '- S-DKUD4586E-1 — SORULACAK')
q377 = kes_arasi(q377, '- S-DKUD4586E-1 — SORULACAK', '5 dk yetkisi UYGULANMAZ: ', '')
q377 = kes(q377, ' ud4586e getirmedi (kilitli hâlin dağıtım kuralı).')
q377 = kes(q377, '; bedel ~4 saat (ajan + dar kontrol + yeniden koşu) + aday kapısı yeniden; para çekirdeğinde bugünkü beşinci tur — yeni gerileme riski')
q377 = kes(q377, ' (B-1)')
q377 = kes_arasi(q377, ' ÖNERİ B: yol seyrek', 'yeni bir kayıt düzeni ekler.', '')
q377 = kes(q377, ' Yanıta kadar kod değişmez, birleştirme / paket / aday kapısı yok (D BM-DKUD4586E-YU).')

b260 = satir(260, "- [2.5.3'E — S-DKUD4586E-1 = B")
b260 = kes_arasi(b260, "- [2.5.3'E — S-DKUD4586E-1 = B", 'teslim notunda] ', '')
b260 = kes(b260, ' (D BM-DKUD4586E-YU)')
b260 = kes(b260, '; B-1 aynı turda', '; [devirli dosyadaki K8 — aşağıda 1.3] aynı turda')

# --- S-FARK251-1 (soru metni; yanıt B) + iş listesi satırı
q379 = satir(379, '- S-FARK251-1 — SORULACAK')
q379 = kes_arasi(q379, '- S-FARK251-1 — SORULACAK', '5 dk yetkisi UYGULANMAZ): ', '')
q379 = kes(q379, "aday kapısının 2.5.1 fark testi (S-KAHIN-1 = A; D BM-FARK251-1; 200 tohum × iki saat dilimi, 178'i 2.5.1'e eşit)",
           "[2.5.1'in gerçek koduyla rastgele sıralı karşılaştırma]")
q379 = kes(q379, " Son düzeltmeler getirdi (2.5.1'de yok).")
q379 = kes(q379, '; bedeli ~6–8 saat ajan + dar kontrol + yeni aday kapısı ~8 saat, yayın ~1 gün kayar')
q379 = kes_arasi(q379, ' Gerekçe (B): tetikleyiciler seyrek', 'şimdi açılırsa yayın kayar.', '')
q379 = kes_arasi(q379, ' Aynı iletide BM-FARK251-E6', 'gösterilir.', '')
q379 = kes(q379, ' Yanıta kadar kod değişmez, birleştirme / paket yok.')

b267 = satir(267, "- [2.5.3'E — S-FARK251-1 = B")
b267 = kes_arasi(b267, "- [2.5.3'E — S-FARK251-1 = B", 'BM-FARK251-1] ', '')
b267 = kes(b267, '; kabul testi fark sınamasının farklı çıkan 22 tohumu iki saat diliminde (yalnız karar numarasıyla açıklanmış E1 / E2 / E6 farkı kalır)')

# --- BAŞ MİMAR DEĞERLENDİRMESİ (E6) — tanım kullanıcıya gösterilen yanıt kaydından, dayanak değerlendirmenin kendisinden
d850 = satir(850, '- BM-SORU-42 (11.12.2026 15:20 UTC')
e6tanim = arasi(d850, '(kilit ileri alınınca', '2.5.2 düzeltti)')
e6 = satir(848, '- BM-FARK251-E6 (BAŞ MİMAR DEĞERLENDİRMESİ')
e6 = arasi(e6, 'E6-C ve E6-D 2.5.1', 'kilitten bağımsız).')

# --- devirli = devirsiz (BAŞ MİMAR KARARI) + devirli K8 (BAŞ MİMAR KARARI)
dvr = satir(783, '- BM-UD4586-DVR-1 (BAŞ MİMAR KARARI = A')
dvr = arasi(dvr, 'devirli dosyada aynı uzantı', "'başka hatalarda çıkarsa onları da yapalım' dedi.")
dvr = kes(dvr, ' AYNI TURDA, temiz devam ajanıyla (ud4586c; ders 46): ', ' [kilitten sonra yazılan iadenin kendi kartı uzantısı]: ')
dvr = kes(dvr, "ownReturnLinks'in AYNI kuralıyla", '[kilitten sonra yazılan iadenin] AYNI kuralıyla')
b261 = satir(261, "- [2.5.3'E — BAŞ MİMAR KARARI")
b261 = kes_arasi(b261, "- [2.5.3'E — BAŞ MİMAR KARARI", 'DÜŞÜK] ', '')
b261 = kes(b261, '; D BM-DKUD4586E-YU')

# --- S-D82-1 (soru metni; yanıt A) + iş listesi satırının ilk cümlesi + bakım 40'ın kalan fark sınıfları (BAŞ MİMAR)
q360 = satir(360, '- S-D82-1 (SORULACAK')
q360 = kes_arasi(q360, '- S-D82-1 (SORULACAK', 'D BM-BIRLESIK-K-R): ', '')
q360 = kes(q360, ' (ders 43; 5 dk yetkisi UYGULANMAZ)')
q360 = kes(q360, " 'PARA ÇEKİRDEĞİ GERİLEMESİ' hükmü (BM-D82) ana oturumun v2.5.1 ölçümünden sonra düzeltilir.")
q360 = kes(q360, " (bitiş çizgisi (4) — 2.5.2'de yeni kâhin bakımı yok); d82'nin üç yapım kaydı son adayda bilinen kâhin farkı olarak ayrılır")
b213 = satir(213, "- 2.5.3'E (S-D82-1 = A")
b213 = arasi(b213, 'cari kâhininde fazla ödenmiş', 'göre düzeltilir')

k2 = satir(858, '- BM-KC40-K2 (11.12.2026 16:46 UTC')
k2_1 = arasi(k2, "(1) 'S-D82-1 (2.5.3 kâhin)'", '2.5.3 bakımında;')
k2_2 = arasi(k2, "(2) 'Kapsayan Mevcut Borç kartı (2.5.3 kâhin)'", '2.5.3 bakımında (kodu görmeyen ajan);')
k2_2 = kes(k2_2, " (BM-UD4586E-K8: kilitli hâlde kartın kendi hesabı / tahsilat sınırı 2.5.1'deki gibi)",
           " [kilitli hâlde kartın kendi hesabı / tahsilat sınırı 2.5.1'deki gibi — bakım 40 girdisinin 1.5'i]")
k2_2 = kes(k2_2, ' (kodu görmeyen ajan)')
k2_3 = arasi(k2, "(3) 'Kendi kart Toplam gösterimi (2.5.3 kâhin)'", 'toplu kâhin bakımında karar;')
k2_3 = kes(k2_3, ' (BM-KC40-K1 (1) ile aynı aile)', ' [yukarıdaki 1.6 (a) ile aynı aile]')
k1 = satir(856, '- BM-KC40-K1 (11.12.2026 16:07 UTC')
k1_1 = arasi(k1, '(1) Y23-6 (ii)', 'ders 40 gereği kâhin programa uydurulmaz;')
k1_2 = arasi(k1, "(2) '1.6 ADAYI'", 'programa göre AYARLANMAZ (ders 40).')

# --- KS39-1 (soru metni; yanıt A) + iş listesi satırındaki A cümlesi
q363 = satir(363, '- KS39-1 (YANITLANDI 11.12.2026 03:47 UTC = A')
q363 = kes_arasi(q363, '- KS39-1 (YANITLANDI', 'D BM-KC39-R (4)): ', '')
q363 = kes(q363, 'PROGRAMIN BUGÜNKÜ DAVRANIŞI (ÖLÇÜLDÜ 11.12.2026 00:13 UTC — D BM-B2-KAHIN (4); B2 = t252-b2, d94 iki TZ aynı): ',
           'PROGRAMIN BUGÜNKÜ DAVRANIŞI [ölçüm — kural kaynağı DEĞİL]: ')
q363 = kes_arasi(q363, ' HANGİ SEÇENEK KOD DEĞİŞİKLİĞİ İSTER:', 'S-BITIS-1 (4)).', '')
q363 = kes(q363, 'A (KC-39 önerisi)', "A ([kâhin bakımı 39'un] önerisi)")
b237 = satir(237, "- 2.5.3'E (KS39-1 = A")
b237a = arasi(b237, 'kilit tahsilattan önceye alınıp', "Açık Faturalar'da görünmez")

# --- bakım 40 girdisinin senaryo ailesi (ana oturumun kendi metni, AYNEN)
_i = KC40.index('SENARYO AİLESİ')
AILE = KC40[_i:KC40.index('\n\n', _i)]

KARARLAR = f"""# CARİ KÂHİNİ BAKIMI 41 — KARAR GİRDİSİ (2.5.3; kilitten sonra yazılan iadenin kestiği taksitler ailesi; ana oturum yazdı, 12.12.2026)

Bu dosya bu bakımın TEK yeni karar kaynağıdır (CLAUDE.md ders 5, 40, 43). Önceki kararlar YALNIZ kâhinin kendi belgelerinden okunur (`test/bagimsiz/cari/KARARLAR.md` — son bakım 40 = §52).
OKUMA KURALI (bağlayıcı): aşağıdaki soru metinleri iş listesinden AYNEN alınmıştır (yalnız baştaki kayıt / kaynak parantezi, programın iç tur / araç adları ve süre / bedel cümleleri atıldı; yerine
konan kısa söz [köşeli parantez] içindedir); içlerindeki "program …", "bugün …", "ÖLÇÜLDÜ …", "2.5.1'de …", "örnek …" cümleleri programın DAVRANIŞININ ÖLÇÜMÜDÜR — kural kaynağı DEĞİLDİR;
kural, seçilen şıkkın kendi cümlesi ve "KÂHİNE DÜŞEN" satırıdır. "BAŞ MİMAR KARARI" satırları kullanıcıya gösterilmiş, itiraz edilmemiş baş mimar kararlarıdır (ders 40 — kaynak olarak geçerli,
adıyla yazılır). Kararların kendi örnek sayılarını ELLE yeniden hesaplarsın; tutmazsa kuralın metnine göre hesapladığını yaz, farkı raporda göster. "SENARYO VERİSİ" satırları yalnız KURULUMDUR:
beklenen değerleri SEN kendi modelinle, kurallardan hesaplarsın. Bir kuralın iki okuması çıkarsa KODLAMA — raporda "KULLANICIYA SORULMALI" (o alanlarda SUS). Konusu modelde HİÇ olmayan madde
yalnız belgene yazılır (DENENMEYEN, nedeniyle).

## 0. Yanıtların dayanağı (kullanıcının kendi iletileri, AYNEN)
- 12.12.2026, AYNEN: "2.5.3 planını onaylıyorum, tek isteğim mümkünse tüm ajanlarla önce düzeltme işlerini başlatman, bir birini bekleyen iş yoksa. ajan kapsamlarını özeleştirine uygun başlat"
  — bu bakımın kendisi (planın cari kâhini toplu bakımı; 2.5.2'de bilinçli SUS / BİLİNEN SINIF bırakılan yolların kâhin tarafı).
- 11.12.2026 ~14:01 UTC, AYNEN: "önerini uygula ayrıca son adaya kahin testi yapılacakmı? son değişikliklerden sonra kahin bakımı yapılmalı?" — S-DKUD4586E-1 = B.
- 11.12.2026 ~14:12 UTC, AYNEN: "silinmesinde mahsur yoksa sil. soru için önerini uygula, sen testlere devam ederken bakımda yapılsın yapılacaksa bakım" — bu yolların tam kâhin bakımı 2.5.3'te
  (kilitten sonra yazılmış iadenin taksitli faturanın KENDİ kartına etkisi, Dönem Kilidi'nin kaldırılması / geri alınması / yeniden konması, iade iptali — 2.5.2'de bilinçli SUS sınıfındaydı).
- 11.12.2026 15:20 UTC, AYNEN: "B" — S-FARK251-1 = B.
- 11.12.2026 03:47 UTC, AYNEN: "önerilerini uygula" — KS39-1 = A.
- 11.12.2026 ~06:50 UTC, AYNEN: "önerin uygun ama cl koşularını biraz daha bekleyelim başka hatalarda çıkarsa onları da yapalım gibi düşünüyorum. madem yeni tur açılıp 10 saat kaybediyoruz. sence?"
  — S-UD4586-1 = A (senin belgende bakım 40'ın 1.2'si); aşağıdaki 1.3'ün baş mimar kararı bu iletiye dayanır.
- 10.12.2026 21:14 UTC, AYNEN: "önerini uygula" — S-D82-1 = A.
- 03.12.2026 14:12 UTC, AYNEN: "ÖNERİLERİNİ UYGULA" — S-KS35-2 = A (senin belgende bakım 40'ın 1.2'si; DEĞİŞMEZ).

## 1. CARİ KÂHİNİ — BAKIM 41

{AILE}

### 1.1 Aynı faturaya kilitten sonra iki iade, ilki iptal — S-DKUD4586E-1: 2.5.3'te A'NIN KURALI TEK BEKLENTİ
Soru metni (AYNEN): {q377}
YANIT: B — sorunun B şıkkının kendi cümlesi: "2.5.2'de BİLİNEN SINIR (teslim notunda), 2.5.3'te A'daki kuralla düzeltilir". Bu bakım 2.5.3'ündür: kural, A şıkkının kendi cümlesidir.
Sonraki sürüme kalan iş satırı (AYNEN): {b260}
KÂHİNE DÜŞEN: bakım 40'ın 1.6'sında kurduğun iki okuma düzeni ("yazıldığı anki taksit" ↔ "o anki en eski açık taksit") ve "S-DKUD4586E-1 = B — BİLİNEN SINIF" etiketi KALKAR; beklenti TEK:
kuralına giren iade, YAZILDIĞI anda kestiği taksitleri tutar (iade başına kestiği taksit kaydı); kilitli hâlin dağıtımı, kilit kalkınca küçülme ve kilit yeniden konunca geri büyüme bu kayda göre;
iptal edilen iadenin kestiği taksitler geri yazılır, KALAN iadenin kaydı değişmez. Bu sınıfın alanları DEĞERLE yazılır (SUS yok). Eski SUS / etiket anahtarlarının tam listesi G3'te.

### 1.2 Aynı kuralın öbür tetikleyicileri — S-FARK251-1 (tahsilat silme; kilit kaldır + yeniden koy; kilit kalkınca kart Toplam'ı)
Soru metni (AYNEN): {q379}
YANIT: B — sorunun B şıkkının kendi cümlesi: "2.5.2'de BİLİNEN SINIR (teslim notunda; S-DKUD4586E-1 = B ile aynı aile), 2.5.3'te o kuralla aynı turda". Kural, A şıkkındaki cümledir:
"iade yazıldığı anda kestiği taksitleri saklar; kilit değişimi, iade iptali, tahsilat silme bunları korur".
Sonraki sürüme kalan iş satırı (AYNEN): {b267}
BAŞ MİMAR DEĞERLENDİRMESİ (11.12.2026; kullanıcıya aynı iletide gösterildi, değiştirilmedi): E6-C ve E6-D iki fark türüdür — E6-C: kilit sonradan İLERİ alınınca; E6-D: kilit, faturanın KENDİ kartına daha önce yazılmış bir kart tahsilatını içine alınca (yanıt kaydındaki sözü AYNEN: {e6tanim}). Değerlendirme AYNEN: {e6}
BAŞ MİMAR KARARI (11.12.2026; kullanıcıya gösterildi, değiştirilmedi) — bakım 40'ın 'baş mimar kararı gerekli' maddesinin ikincisi, AYNEN: {k1_2}
KÂHİNE DÜŞEN: (a) 1.1'in kuralı bu tetikleyicilerde de: iadeden sonra ya da önce yazılmış bir kart tahsilatı silinince, Dönem Kilidi kaldırılıp yeniden konunca, kilit geri alınıp yeniden ileri
alınınca iadenin kestiği taksitler DEĞİŞMEZ; açık taksitin yeri, gecikmiş borç ve kartın Toplam'ı bu kayda göre (kilit kalkınca kart, iadenin kestiği taksitler kadar küçülür — bakım 40'ın
1.3'ü). (b) "1.6 ADAYI" etiketi KALKAR; alan "yazıldığı an" okumasıyla DEĞERLE yazılır. (c) DİL EKİ (aşağıda §3): kart tahsilatı faturanın KENDİ kartını hedefleyebilir; E6-D'nin fatura yolu
bununla kurulur — beklenti baş mimar değerlendirmesindeki gibi kilitten bağımsızdır (kilitsiz hâlle aynı). (d) Kilit sonradan İLERİ alınınca (E6-C) senin S-T4-1-K-İ = A kuralın AYNEN.

### 1.3 Devirli dosyada aynı kural ve K8 (BAŞ MİMAR KARARLARI)
BAŞ MİMAR KARARI (11.12.2026; kullanıcıya gösterildi, değiştirilmedi; dayanağı §0'daki ~06:50 UTC iletisi), AYNEN: {dvr}
BAŞ MİMAR KARARI (11.12.2026 ~13:58 UTC kullanıcıya gösterildi, değiştirilmedi) — programın ölçülen durumu, AYNEN: {b261} Kural: devirli dosyada K8 devirsizdeki gibi uygulanır (devirli = devirsiz).
KÂHİNE DÜŞEN: cari kâhininin dilinde devir adımı YOKSA bu madde yalnız belgene yazılır (kural yorumu + DENENMEYEN, nedeniyle); dile devir adımı EKLENMEZ (§3).

### 1.4 Faturanın açığını aşan iade, kilit yokken — S-D82-1 = A
Soru metni (AYNEN): {q360}
YANIT: A (§0). Sonraki sürüme kalan iş satırının kural cümlesi (AYNEN): {b213}.
BAŞ MİMAR KARARI (11.12.2026; kullanıcıya gösterildi, değiştirilmedi) — bakım 40'ın programla kalan farklarının sınıfı, AYNEN: {k2_1}
KÂHİNE DÜŞEN: S-D82-1 = A'nın kuralı — kilit yokken yazılan iadenin faturanın açığını aşan kısmı iade belgesinde AÇIK görünmez; o kısım cari bakiyede (bağsız) durur; fatura açığı 0. Bakım 37'nin
bu senaryodaki beklentisi (iade belgesi açık) bu yanıtla DEĞİŞİR. Baş mimar kararının genellemesi ("iadenin faturanın açığını aşan kısmı") S-D82-1 = A ve senin S-K4B3-2 = B kuralınla birlikte iki
okumaya izin veriyorsa KODLAMA — KULLANICIYA SORULMALI (fazla ödenmiş fatura örneği DEĞERLE yazılır, yalnız öbür yollar SUS).

### 1.5 Kapsayan Mevcut Borç kartı, kilitten sonraki iade (BAŞ MİMAR KARARI — bakım 40'ın kalan farkları)
AYNEN: {k2_2}
KÂHİNE DÜŞEN: kendi kuralların S-KLDK-2 = A ("kapsayan Mevcut Borç kartı" — bakım 35 / 40) ve kilitli hâlin K8'i ile yeniden oku: bakım 40'ın 1.2'sindeki "kart küçülmez" kuralı taksitli faturanın
KENDİ kartına aittir; faturanın kendi kartı YOKKEN kapsayan Mevcut Borç kartında kendi kuralının söylediği uygulanır. Kendi metnin iki okumaya izin veriyorsa KODLAMA — KULLANICIYA SORULMALI.

### 1.6 Kendi kart gösterimi — kullanıcı kararı YOK (değişmez)
(a) BAŞ MİMAR KARARI (11.12.2026; kullanıcıya gösterildi, değiştirilmedi), AYNEN: {k1_1}
(b) BAŞ MİMAR KARARI (aynı gün), AYNEN: {k2_3}
KÂHİNE DÜŞEN: bu sınıf (kilitsiz, kilit faturadan önce ya da kilit kalkmış hâlde kendi kartın 'Taksitte' / Toplam gösterimi) BELİRSİZ ve etiketli KALIR; ancak 1.2'nin kuralı bir alanın değerini
belirliyorsa (kilit kalkınca kartın iadenin kestiği taksitler kadar küçülmesi) o alan DEĞERLE yazılır. Raporda bu sınıf için KULLANICIYA SORULMALI taslağı: en küçük örnek, iki okuma, her okumada
kartın Toplam / Ödenen / Kalan / 'Taksitte' sütunları, cari bakiye ve gecikmiş (aynı olmalı); üçüncü seçenek "Uç durum böyle kalsın (BİLİNEN SINIR)".

### 1.7 POS iadesinin ayrı kalemi, kilit geri alınıp yeniden konunca — KS39-1 = A
Soru metni (AYNEN): {q363}
YANIT: A (§0). Sonraki sürüme kalan iş satırının kural cümlesi (AYNEN): "{b237a}".
KÂHİNE DÜŞEN: bakım 39'da bu sınıf için koyduğun SUS (senin senaryon d94) KALKAR; beklenti A — durum yalnız GÜNCEL kilide bakar (KS38-2 = B'nin simetriği): kilit yeniden tahsilatı kapsayan
güne gelince iadenin ayrı kalemi geri döner, fatura açık görünmez; bakiye, gecikmiş üç seçenekte aynı (soru metni).

### 1.8 Değişmeyenler (bu bakımda AYNEN)
KS38-1 = A / KS38-2 = B / KS38-3 = A (bakım 39 — §51; yeni iş yok, 1.7 bunların simetriği); S-KS35-2 = A, S-UD4586-1 / -3 / -4 = A, bakım 40'ın 1.1 (Ç7b açılışı) ve 1.5'i (kilitli hâlde
kartın kendi hesabı) AYNEN; S7B1-B = C (cari tarafta kapsam dışı — §51 Y39-8 AYNEN); S-K4B3-2 = B, S-K4B4-1 = A, S-KTA2-1 = B AYNEN.

## 2. BU BAKIMA GİRMEYENLER
- Muhasebe kâhini (`test/bagimsiz/muhasebe/**`) bu bakımda DEĞİŞMEZ (ayrı bakımda); onun belgelerinden yalnız OKUNUR.
- Devir adımı cari dilinde yoksa devirli maddeler (1.3) DENENMEYEN; dile devir / POS / Kural Farkı adımı EKLENMEZ.

## 3. DİL EKİ YETKİSİ (BAŞ MİMAR KARARI, 12.12.2026; kullanıcıya gösterilir)
Yeni dil adımı ya da var olan adıma yeni alan YALNIZ şunlar için: (a) kart tahsilatının hedefi taksitli faturanın KENDİ kartı (1.2 (c)); (b) bir kart tahsilatının silinmesi — dilde bu adım YOKSA
(1.2'nin tetikleyicisi; varsa yalnız kullanılır). Başka her eksik: SUS + DENENMEYEN + raporda "SÜRÜCÜ İÇİN" satırı. Eklenen her adım / alan için "SÜRÜCÜ İÇİN" satırı ZORUNLU (adım adı, alanlar,
anlamı, hangi kullanıcı işlemine denk geldiği — programın ekranındaki adıyla); koşucu eşlemesi senin işin DEĞİL, eşleme yapılana dek o senaryo karşılaştırmada çalışmaz.
RASTGELE ÜRETİCİ: bakım 40'ın rastgele bölümüne bu bakımın yolları eklenir — aynı faturaya kilitten sonra İKİ iade ve birinin iptali (1.1; artık bilerek KURULUR), iadeden önce / sonra yazılmış
kart tahsilatının silinmesi, kilit kaldır + yeniden koy, kilit geri al + yeniden ileri al (1.2), faturanın kendi kartına kart tahsilatı (§3 (a)). Bu bölüm ANA YANITTAN SONRA ve süre hedefiyle.
"""

YASAK_SOZ = ['server/', 'client/', '.mjs', 'ownReturn', 'ownTarget', 'ownCut', 'relockOwn', 'ud4586', 'hayalet', 'yedek-ana', '/root/', 'docs/kanit/',
             '-rapor.md', 'f7beac70c', 'd7bc06ce6', 'YAPIM', 'BILINEN.json', 'kos.mjs', 'D BM-', 'BM-SORU', 'BM-UD4586', 'BM-FARK251', 'BM-KC40', 'BM-DKUD',
             'BM-D82', 'BM-B2', 'UD #', '#4586', 'Uzun Doğrulama', 't252-', 't253-', 'KC-40', 'KC-39', 'dk-ud4586e', 'IS-LISTESI', 'PLAN-TASLAK', 'B-1',
             'BM-KC39', 'BITIS-SUZGEC', 'invoices', 'ledger']
for _s in YASAK_SOZ:
    assert _s not in KARARLAR, 'karar girdisinde yasak söz: ' + _s
# Süreç sözleri yalnız §0'daki kullanıcı alıntılarında (AYNEN) geçebilir; kural bölümlerinde YOK.
_kural = KARARLAR[KARARLAR.index('\n## 1. CARİ KÂHİNİ'):]
for _s in ('dar kontrol', 'ajan', 'aday kapısı', 'GitHub', 'CI ', 'tam test', 'tohum'):
    assert _s not in _kural, 'kural bölümlerinde süreç sözü: ' + _s

KB1 = f"""Sen DestekOfis projesinde KÂHİN BAKIMI ajanısın (2.5.3): CARİ KÂHİNİ BAKIMI 41 (`test/bagimsiz/cari/`) — PARA ÇEKİRDEĞİNİN kodu görmeyen temiz oda modeli. PROGRAMIN KODUNU GÖRMEZSİN (ders 5, 40). Eforun high. Yanıtın Türkçe. Temiz bağlamla YALNIZ bu bakımın girdisini işlersin (ders 46). Muhasebe kâhinine DOKUNMAZSIN (ayrı bakım).

{KURALLAR_KULLANICI}
KULLANICI KURALI — AJAN SÜRESİ (11.12.2026 ~07:48 UTC, AYNEN: "DÜN AKŞAM ÖZ ELEŞTİRİNDE BAHSETTİĞİN AJANLARI GEREKSİZ UZUN ÇALIŞTIRMAMA KURALINI UYGULA"): önce ANA YANIT — İş 0–4 + rapor taslağı (hedef: başlangıçtan ≤ 90 dk — plan; aşacaksan nedeniyle rapora yaz ve ANA YANITI yine o noktada commit + yedek dalına gönder; taslağın EN BAŞINA 'ANA YANIT HAZIR: <commit> (<saat UTC>)'); sonra İş 5–8 (hedef: ~3 saat daha). Ana oturum 'bitir ve raporla' derse yarım kalanı DENENMEYEN'e yazıp raporlarsın.
Aşağıdaki ortak kurallardaki 'ANA YANIT' ve 'AJAN KOŞAR' satırları senin için şöyle okunur: düzeltme = kural yorumu + model + elle senaryolar; eski kod kırmızısı = ESKİ KÂHİN kırmızısı (İş 4); mutant = kâhin mutantları (İş 3, 7). Kâhin ↔ program karşılaştırması (`npm run test:kahin-cari`) ANA OTURUMUNDUR.

## Girdi
Tek YENİ karar kaynağın: `{ANA}/{DEVAM}/kb1-kararlar.md` (TAMAMINI oku — ana ağaçtan oku, kopyalama; başındaki OKUMA KURALI bağlayıcı). Önceki kararlar YALNIZ kâhinin kendi belgelerinden.

## Hazırlık
1. Kendi ağacında (kendi commit'in YOKKEN) `git reset --hard {TABAN}`; `git log --oneline -1` ile doğrula. `git log --oneline -1 -- test/bagimsiz/cari/KARARLAR.md` ve `git log --oneline -1 -- test/bagimsiz/cari/model.py` {SON_CARI}'i göstermeli (kâhin bakımı 40'ın son hâli); değilse DUR ve bildir. G3 tabanı {TABAN}. `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK). Çalışma klasörün `{SP}/kb1` (yoksa aç; `TMPDIR={SP}/kb1/tmp`).
2. ÖNCE oku: `CLAUDE.md` (dersler 1–60; özellikle 5, 6, 7, 13, 16, 22, 31, 38, 40, 43, 44, 52, 54, 55, 56, 59), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md`, girdi dosyası; `test/bagimsiz/cari/KARARLAR.md` (başlıklar; §13 C13.4 (1)–(11) ve 'Tanımsız' listesi; §47–§52 TAMAMI; 'S-DKUD4586E', '1.6 ADAYI', 'kldk2', 'S-KLDK-2', 'K8', 'Ç7b', 'KS39', 'd94', 'd82', 'S-K4B3-2', 'S-T4-1-K', 'madde 24', 'madde 28', 'd66', 'Y23-3', 'Y23-4', 'Y23-6', 'SK-55' geçen yerler — başlık + arama; uzun satırlı belgede düzenli ifadeli grep takılabilir — python ile satır satır); kendi `model.py`, `oz-test.py`, `uretici.py`, `senaryolar/` (kendi kodun — gereken kadar); `docs/erp/MUHASEBELESTIRME-KURAL-KITABI-EK-2B.md` (yalnız madde 24, 28, 32, 35 ve §4'ün 2B-S3 maddesi); `test/bagimsiz/muhasebe/README.md` (yalnız İ19-1, İ19-2 ve KS39-1'i anan satırlar — OKUNUR, YAZILMAZ).

## Yasaklar (bağımsızlık — ders 5, 40)
- OKUNMAZ: `server/`, `client/`, `bulut/`, `packaging/`, `tools/` (yalnız `tools/kanit.mjs` ÇALIŞTIRILIR), programın `test/*.test.mjs` dosyaları, `test/e2e/`, `test/mutabakat/`, `test/guvenilirlik/`, `test/fixtures/`, `test/bagimsiz/muhasebe-surucu/`, `test/bagimsiz/whatsapp-248/` ve öbür kâhinler, `test/bagimsiz/cari/YAPIM-ASAMASI.json` ve `BILINEN.json`; `docs/*-IS-LISTESI*` (HER sürümü — eski commit'teki hâli dahil); `docs/devir/**` (bu görevin girdisi `kb1-kararlar.md`, kendi rapor dosyan ve kâhinin 'Kaynaklar'ındaki `docs/devir/DEVIR-PLANI.md` HARİÇ — öbür her dosya, 2.5.3 planı, iş listesi, öbür görev metinleri, `ortam/` KESİNLİKLE okunmaz); `docs/erp/*-TASARIM.md`, `docs/erp/BILANCO.md` ve yukarıda adı geçmeyen `docs/erp/` dosyaları; `docs/kanit/` altında başka işlerin dosyaları; `{SP}/` altında yalnız `yuk-kilit.sh` okunur (öbür her şey — ana oturumun betikleri ve ham çıktıları dahil — OKUNMAZ); git geçmişinin içeriği (yalnız kendi commit'lerin ve kâhin klasörünün `git log --oneline`'ı). CLAUDE.md'nin 'Açık iş' bölümünde programın durumu hakkında gördüğün hiçbir şey kural / beklenti kaynağı DEĞİLDİR.
- `kos.mjs` programı koşar: yalnız var olan adımların olay / alan EŞLEMESİNİ görmek için okunabilir, KOŞULMAZ, DEĞİŞTİRİLMEZ. Yapım aşaması listesine DOKUNMA (ana oturum birleşimde üretir).
- YAZABİLECEĞİN: yalnız `test/bagimsiz/cari/**` (YAPIM-ASAMASI.json / BILINEN.json / kos.mjs HARİÇ), `docs/kanit/<bugünün tarihi>/kb1-*` ve `{DEVAM}/kb1-rapor.md`. Başka her şey YASAK (muhasebe kâhini dahil).

## İş (sırayla)
0. KURAL BAŞINA YORUM (KODDAN ÖNCE, AYRI commit — ders 40): `KARARLAR.md`'ye yeni '## 53. 2.5.3 — Cari kâhini bakımı 41 …' bölümü. Girdinin her maddesi (1.1–1.8; §2 'girmeyen'; §3) için: modelde bugün ne var, ne değişir, hangi alan SUS'tan / etiketten çıkar ya da SUS'a döner, hangi eski beklenti değişir (eski → yeni, karar adıyla), kararın hangi sözüne dayanır; zaten işlenmişse 'zaten var — §X'; konusu modelde yoksa 'kapsam dışı — <neden>' (DENENMEYEN). 1.4 ve 1.5'te kendi kurallarınla okumanın tek mi iki mi olduğu gerekçesiyle bu commit'te.
1. MODEL: 1.1 (iade başına kestiği taksit kaydı; iptalde geri yazma; kalan iadenin kaydı değişmez), 1.2 (tahsilat silme, kilit kaldır + yeniden koy, kilit geri al + yeniden ileri al — kayıt korunur; 1.6 ADAYI etiketi kalkar), 1.4, 1.5 (yalnız okuma tekse), 1.7 (SUS kalkar). Var olan alanların anlamı değişiyorsa 'SÜRÜCÜ İÇİN'de alan alan yaz. §3 dışında yeni dil adımı / alanı YOK.
2. ELLE SENARYOLAR: her yeni / değişen kural için EN AZ bir senaryo; beklenenler ELLE (model koşulmadan; hesap yorumda) — kararların örnekleri AYNEN: 1.1'in 15.02 örneği (kurgusunu SENARYO AİLESİ'nden kendin bul, ELLE doğrula; uymazsa farkı yaz); 1.2'nin üç tetikleyicisi (ayrı ayrı; soru metnindeki ölçülmüş örnek sayılar yalnız ÖLÇÜMDÜR — beklentiyi kuraldan sen hesaplarsın); 1.2 (c)'nin E6-D fatura yolu (kilitli ve kilitsiz hâl aynı çıkmalı); 1.4'ün örneği (900 / 950 / iade 300); 1.7'nin örneği (F2 500 / 05.10 / 31.10 / 05.11 iade 100 / 03.10 / yeniden 31.10). Her kabul verisi AYIRT EDİCİ (ders 59): her senaryonun yorumunda 'hangi yanlış kod bu testi geçerdi?' sorusunun yazılı yanıtı (ör. 1.1'de iptal edilen ile kalan iadenin kestiği taksitler FARKLI olmalı; 1.2'de silinen tahsilatın kapattığı taksit ile iadenin kestiği taksit FARKLI olmalı). İki saat dilimine duyarlı tarih seç (gece yarısı İstanbul ↔ UTC; ders 13).
3. ÖZ TEST + MUTASYON: her yeni / değişen kuralın tersi en az bir mutant — en az: kalan iade iptalden sonra en eski açık taksiti kapatır (S-DKUD4586E-1 C'nin cümlesi); iptal edilen iadenin kestiği taksitler geri yazılmaz; tahsilat silinince iadenin kestiği taksit kayar; kilit kaldır + yeniden koyda iadenin kaydı yeniden hesaplanır; kart tahsilatı kendi kart hedefini yok sayar (bağsız dağıtır); 1.4'te iade belgesi açık görünür (bakım 37'nin beklentisi); 1.5'te kapsayan kart kilitten sonraki iadede küçülmez (okuma tekse); 1.7'de kalem bir kez kalkınca kalıcı kalkar (KS39-1 B). Her biri en az bir testte BEKLENEN NEDENLE kırmızı (iletisi okunur — ders 38). Önceki bakımların mutantları hâlâ yakalanıyor mu (yaşayan mutant adıyla; beklenen bedelse gerekçesiyle). Yeni mutantlar iki saat diliminde, ayrı ayrı.
4. ESKİ KÂHİN KIRMIZISI: değişiklikten ÖNCE `mkdir -p {SP}/kb1/eski && git archive HEAD test/bagimsiz/cari | tar -x -C {SP}/kb1/eski/` (yalnız kâhin dosyaları; benzersiz klasör — ders 23, 25; DİSKTE); yeni / değişen senaryolar eski modelde BEKLENEN NEDENLE kırmızı ya da (SUS'lu / etiketli sınıf olduğu için) 'eski modelde SUS — değer yok' — İKİ saat diliminde; her birinin nedeni yazılır. → ANA YANIT: buraya kadar commit + yedek dalı + rapor taslağı.
5. G3: bakım 40'a göre (taban {TABAN}) değişen / yeni / kalkan beklenenler senaryo senaryo; girdinin maddelerinin alanları DIŞINDA BEKLENMEYEN 0. SUS'tan / etiketten çıkan ve SUS'a dönen her anahtar adıyla ve maddesiyle (1.1'in eski iki okuma anahtarları, 1.6 ADAYI etiketleri, d82, d94 ayrı tablolar).
6. RASTGELE ÜRETİCİ (girdi §3; süre hedefiyle): bakım 40'ın rastgele bölümüne bu bakımın yolları. Öz test tohumlarıyla (iki TZ) koşulur; bölümün tohum başına işlem sayısı ve süresi rapora.
7. TOPLU SORULAR + TAM MUTASYON: kararların söylemediği HER alt durum raporun 'KULLANICIYA SORULMALI' bölümünde TEK listede (durum, en küçük örnek, iki okuma, her okumada bakiye / açık taksit / gecikmiş; çok uç durumsa üçüncü seçenek 'Uç durum böyle kalsın (BİLİNEN SINIR)'; 'Yaygın programlarda nasıl' — belgesi okunmadıysa 'okunmadı'); o alanlarda SUS. 1.6'nın soru taslağı bu listede. Önceki bakımlarda sorulanları YİNELEME. TAM mutasyon EN SONDA bir kez, YALNIZ TZ=UTC (İstanbul'u ana oturum koşar), parçalara bölünmüş (aşağıda).
8. İÇ BAKIM (programı etkilemez — yalnız süre hedefi içinde kalırsa; kalmazsa raporun SONRAKİ SÜRÜME başlığına): (a) KARARLAR §47'deki 'Birlikte okunan' satırı: koşucunun okunduğunu yazıyor, araç kaydında okuma yok — metni gerçeğe göre düzelt; (b) öz teste bölüm seçeneği (yalnız bir bölümü koşturan bayrak; varsayılan davranış AYNEN); (c) bakım 37'nin Y37-3 / -5 / -6 / -8 maddeleri (iade Düzenle ve devir / POS / Kural Farkı adımları) için yalnız DİL TASARIM NOTU — adım EKLENMEZ (§3).

## Yöntem
- Kâhinin testleri iki TZ (TZ=UTC ve TZ=Europe/Istanbul): `KANIT_DIR={SP}/kb1/kanit node tools/kanit.mjs kos kb1-<ad> -- python3 -I -B <dosya>` (öz test ve mutasyon komutları kendi KARARLAR / README'ndeki gibi). Ölçüm DIŞI HER koşu `bash {SP}/yuk-kilit.sh timeout -k 5 <sn> <komut>` altında (paylaşımlı kilit; süre sınırı sarıcının İÇİNDE; bekleyen bir ölçüm varsa sarıcı bekler).
- TEST BÖLME (kullanıcı 02.12.2026, AYNEN: "kapsayıcı kopmasına önlem olarak sen ve ajanlar 30 dakikayı geçecek testleri bölerek yapın"): tahmini süresi 30 dakikayı aşacak HER koşu (tam mutasyon, geniş tarama, tohum dizisi) ≤ ~30 dk'lık PARÇALARA bölünür; her parça kendi `kanit.mjs kos` kaydıyla (adın sonunda `-p<n>`) AYRI koşulur, biter bitmez kanıtı 'Kanıt:' commit'iyle yedek dalına; eksik ya da yarım parça varsa sonuç BELİRSİZ (ders 2).
- Yük: önce `cat /proc/loadavg`; 4'ün üstündeyse tek seferlik bekle, sonra yeniden oku. Kullanılabilir bellek 2 GB'ın altındaysa yük koşusu başlatma. Disk 5 GB'ın altına düşmez (`df -h /`).
- Kanıt (ham çıktılar) `docs/kanit/<bugünün tarihi>/kb1-*` altında, ayrı 'Kanıt:' commit'leriyle. Not defterin BENZERSİZ ve DİSKTE: `{SP}/kb1/`.

{kurallar('kb1', kod=False)}

## Rapor (son iletin; Türkçe; kısa cümle, madde, tablo)
EN BAŞTA 'ANA YANIT HAZIR' satırı ve beş-altı cümlelik sonuç. Sonra: madde madde yorum (1.1–1.8; 'zaten var' ve 'kapsam dışı' olanlar dahil; §2 satırları tek satırla); 1.4 / 1.5'te okumanın tek / iki olduğu ve gerekçesi; SÜRÜCÜ İÇİN (eklenen adım / alan ve anlamı değişen alanlar, alan alan; değişmediyse 'değişmedi'); SUS'tan / etiketten çıkan ve SUS'a dönen anahtarların TAM listesi (senaryo + anahtar + madde); yeni / değişen elle senaryolar ve DERS 59 TABLOSU; mutant tablosu (iki TZ; tam mutasyonun UTC parçaları); eski kâhin kırmızısı tablosu (iki TZ, nedenleriyle); G3 özeti (beklenmeyen 0 mı); rastgele bölümün sayıları; KULLANICIYA SORULMALI (numaralı, öneriyle); BAŞ MİMAR KARARI GEREKİYOR; SONRAKİ SÜRÜME; DOĞRULANMADI; DENENMEYEN; commit listesi; yedek dalının ucu; ana oturumun yeniden koşacağı komutlar (öz test iki TZ, mutasyon, rastgele bölüm).
"""

if __name__ == '__main__':
    for ad, metin in (('kb1-kararlar.md', KARARLAR), ('kb1-istem.txt', KB1)):
        yol = ANA + '/' + DEVAM + '/' + ad
        open(yol, 'w', encoding='utf-8').write(metin)
        print('yazıldı', yol, len(metin), 'karakter', metin.count('\n') + 1, 'satır')
