#!/usr/bin/env python3
# 2.5.2 BİRLEŞİK KÜÇÜK TUR 2 (BKT-2 + Mİ-2 küçük turu) görev metni — iş listesi A madde 26.
# Kaynak: kullanıcının 03.12 tarih süzgeci denetim isteği (BM-TARIH-1: F1 / F2 / F3), Mİ-2 + BKT-1 TEK dar kontrolünün test açıkları (BM-DKMB-1 (2)),
# S-GRT-1 = A (BM-SORU-2), BM-F-1 (4) katalog dersi. Kararlar 2.5.2 iş listesinden AYNEN çekilir. Ana oturum, 03.12.2026.
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/bkt2-uret.py   (TABAN etiketi: t252-bkt2-taban = çalışma dalı, (f) birleşimi + yalnız belge commit'leri)
ANA = '/home/user/ofis---y-netimi'
exec(open(ANA + '/docs/devir/2.5.2-DEVAM/ortak.py', encoding='utf-8').read())
IS2 = open(ANA + '/docs/2.5.2-IS-LISTESI.md', encoding='utf-8').read()

def satir(anahtar, metin=IS2):
    i = metin.find(anahtar); assert i >= 0, anahtar
    assert metin.find(anahtar, i + 1) < 0, 'tekil değil: ' + anahtar
    b = metin.rfind('\n', 0, i) + 1; e = metin.find('\n', i)
    return metin[b:e].strip()

def parca(anahtar, bas, son, metin=IS2):
    s = satir(anahtar, metin); a = s.find(bas); assert a >= 0, bas
    if son is None:
        return s[a:].strip()
    e = s.find(son, a + len(bas)); assert e >= 0, son
    return s[a:e].strip()

TARIH1 = satir('BM-TARIH-1 (kullanıcı isteği 03.12 ~03:47 UTC')
DKMB_2 = parca('BM-DKMB-1 (Mİ-2 (d) + BKT-1 TEK DAR KONTROLÜ', '(2) D-1 test açıkları', ' (4) KAPSAM DIŞI GÖZLEM')
Q_GRT1 = satir('- S-GRT-1 (SORULACAK 03.12.2026 05:35 UTC')
SORU2 = parca('BM-SORU-2 (kullanıcı AYNEN: "önerilerinide uygula sıkıştırma öncesi"', 'S-GRT-1 = A', ' S-DISK-1 = A')
BMF1_4 = parca('BM-F-1 ((f) birleşiminin tam testi', '(4) DERS:', None)
A26 = satir('26. Tarih kutuları ikinci küçük tur (BKT-2;')

TABAN = 't252-bkt2-taban'
AD = 'bkt2'
BKT2 = f"""Sen DestekOfis projesinde 2.5.2'nin BİRLEŞİK KÜÇÜK TUR 2 (BKT-2 + Mİ-2 küçük turu) kod ajanısın (ekran / rapor; para, defter, kasa, tek borç sırası, devir ve kilit DEĞİŞMEZ; eforun high). Konu: (a) kullanıcının 03.12 tarih süzgeci denetiminden çıkan üç iş (F1 Rapor Merkezi'nde yazılan tarihin kaybolması, F2 sessiz ofiste canlı bağlantının ekranları gereksiz yenilemesi, F3 form içi tarih alanlarının taraması); (b) kullanıcının S-GRT-1 = A kararı (grup raporu ve Grup Özeti'nin Tahsilat'ı Excel açılışını İÇERİR); (c) Mİ-2 + BKT-1 dar kontrolünün yaşayan mutantlarının gösterdiği test açıkları. Temiz bağlamla YALNIZ bu işler (ders 46). Kâhinin MODEL dosyalarını OKUMAZSIN, `test/bagimsiz/**` YAZMAZSIN.

KULLANIM (kullanıcının haftalık kullanım hakkı — S-252-HIZ-1 = A): gereksiz okuma / koşu yok; belgeleri yalnız işine gereken bölümüyle oku; her bitmiş adımı hemen commit edip yedek dalına gönder.

{hazirlik(taban=TABAN, taban_ne="çalışma dalı = (f) birleşimi 2bf6bdbd6 (kilit paketi + D4b tur 2 + D4c tur 1 + Mİ-2 (d) + BKT-1 + BM-F-1) + yalnız belge commit'leri")}
3. Sonra oku (yalnız gereken bölümler): `docs/devir/2.5.2-DEVAM/bkt1-rapor.md` (ortak tarih yardımcısı, tarama tablosu, stil denetimi), `docs/devir/2.5.2-DEVAM/mi2d-rapor.md` (grup raporu, Grup Özeti, grup / alt grup süzgeci); kod: Rapor Merkezi'nin istemcisi (süzgeç değişince raporu yeniden çalıştıran yol), canlı bağlantının istemcisi ve sunucu ucu (`git grep -n "EventSource\\|text/event-stream"` ile bul; yalnız yeniden bağlanma ve 'kaçırılan olay' yenilemesi), grup raporunun ve Grup Özeti'nin Tahsilat / Önceden Ödenen (Açılış) hesabı. Ana oturumun denetim betikleri ve ham çıktıları (OKUNUR, YAZILMAZ; kalıcı teste taşıyacağın düzenin örneği): `{SP}/k252-f/tarih-canli-tarama-f.mjs`, `{SP}/k252-f/tarih-yazim-f.mjs`, `{SP}/k252-f/tarih-secici-f.mjs`, `{SP}/k252-f/ekran/` (tarih-rm-UTC/02 F1'in görüntüsü), `{SP}/k252-f/soru-grup/probe.mjs` + `{SP}/k252-f/soru-grup/*.json` (S-GRT-1'in örnek verisi ve sayıları). Dar kontrolün mutasyon betiği ve sonuçları (mutantların tam tanımı): `{SP}/dk-mb/d3/mutasyon.py`, `{SP}/dk-mb/d3/mut-p1.txt` … `mut-p4.txt`, `{SP}/dk-mb/d3/grup-sil-api-M26.json` (M26'nın ulaşılabilir ürün etkisi).

## DOSYA SINIRI
YAZABİLİRSİN: Rapor Merkezi istemcisinin süzgeç / tarih akışı; ortak tarih yardımcısı ve form içi tarih alanlarının ona bağlanması; canlı bağlantının YALNIZ yeniden bağlanma / yenileme sinyali (istemci + sunucu ucu); grup raporunun Tahsilat / TOPLAM hesabı ve Grup Özeti'nin Tahsilat sütunu (S-GRT-1 = A); testler, e2e senaryoları, kanıt, rapor. YAZAMAZSIN: para çekirdeği (cari / defter / kasa / banka yazımı), tek borç sırası, devir (saf hesap, plan okuyucu, uygulayıcı, ön denetim), Dönem Kilidi, Kasa raporları (03.10 kararı: değişmez), Taksit Tahsilatları ve Cari Bazında Tahsilat raporlarının tanımı (onlar zaten 03.10 kararıyla açılış dahil), göçler, `test/bagimsiz/**`, kılavuz. Gerekirse DUR → 'BAŞ MİMAR KARARI GEREKİYOR'.
ÇALIŞAN ÖBÜR AJAN (ÇAKIŞMA OLURSA DUR, raporda yaz): devir yeri — D4a TUR 3. Onun YAZAR listesinde senin dosyalarınla kesişenler: Cari Listesi / Grup Özeti'nin DEVİR KARTI satırı (`server/routes/accounts.mjs` list / groupSummary) ve Rapor Merkezi'nin KDV satırı (`server/routes/report-center.mjs`). Sen bu iki dosyada YALNIZ Grup Özeti'nin Tahsilat / açılış toplamına ve grup raporunun Tahsilat / TOPLAM'ına dokunursun; devir kartı ve KDV satırı onun — değişikliğin dar ve ayrık kalsın (ana oturum birleştirir).

## Kullanıcı istekleri ve kararlar (AYNEN)
TARİH SÜZGEÇLERİ DENETİMİ (BM-TARIH-1, AYNEN — kullanıcının isteği başında): {TARIH1}
İŞ LİSTESİ MADDESİ (AYNEN): {A26}
S-GRT-1 (soru, AYNEN): {Q_GRT1}
KULLANICI KARARI (BM-SORU-2, AYNEN): {SORU2}
DAR KONTROLÜN TEST AÇIKLARI (BM-DKMB-1 (2)–(3), AYNEN): {DKMB_2}
DERS (BM-F-1 (4), AYNEN): {BMF1_4}

## İşler
0. NASIL BOZULUR listesi + kısa tasarım notu (koddan ÖNCE, commit; `{DEVAM}/bkt2-tasarim.md`): F1 için süzgeç × tarih durumu (geçerli aralık / yarım tarih / bitiş < başlangıç / boş) × dönem seçici (Bu Yıl, Bu Ay, Tarih Aralığı …); F2 için canlı bağlantının yeniden bağlanma nedenleri (sunucunun dönemsel yenilemesi, ağ kopması, sunucu yeniden başlaması, BAŞKA bilgisayarın değişikliği kopukken) × 'yenileme gerekir mi'; S-GRT-1 için açılış × dönem (açılış dönem içinde / dışında — Önceden Ödenen'in dönemi koddan ve 03.10 kararından GÖSTER) × grup / alt grup / Grupsuz.
1. F1 (ORTA, 2.5.1'de de var): Rapor Merkezi'nde tarih yazılıp Ön İzle'ye basılmadan başka süzgeç değişince kutudaki GEÇERLİ tarih aralığı Ön İzle'deki gibi alınır; kutular eski döneme DÖNMEZ; geçersizse eski dönem kalır ve neden kutunun yanında görünür. Tarih aralıklı BÜTÜN raporlar (ana oturumun taraması 51 rapor saydı — `git grep` ile kendin say) gerçek klavyeyle (insan hızı ~120 ms) denenir; kabul: süzgeç değişiminden sonra istek dönemi = yazılan aralık, kutu değeri korunur, TOPLAM = satırlar. Eski kodda KIRMIZI (istek 01.01–31.12; ekran görüntüsü), neden okunur.
2. F2 (kök; DÜŞÜK ama her ekranı etkiler): sessiz ofiste canlı bağlantının dönemsel yenilenmesi açık ekranları YENİLEMEZ; yalnız gerçekten kaçırılmış olay olabilecekse (kopukken başka bilgisayarın değişikliği / sunucu yeniden başlaması — olay sırasından ya da sunucunun son olay damgasından anlaşılır; mekanizmayı koddan seç, tasarım notunda gerekçele) yenilenir. Kabul (zorla üretim, ders 20): (a) 15 dk sessiz ofiste (sahte saat) gereksiz istek 0 ve Rapor Merkezi önizlemesi yeniden koşmaz; (b) bağlantı kopukken başka istemcinin yazdığı kayıt, yeniden bağlanınca ekrana GELİR (kaçırılan olay kaybolmaz — bu kabulün eski ve yeni kodda yeşil olması şart); (c) sunucu yeniden başlayınca ekran yenilenir. Eski kodda (a) KIRMIZI. Canlı bağlantıyı kullanan bütün ekranlar komşudur (ders 10; `git grep` ile liste) — mevcut canlı yenileme / çok bilgisayar senaryoları koşulur.
3. F3 (test açığı): BKT-1'in taraması form kurucusuyla açılan tarih alanlarını saymadı. Günlük işte kullanılan form içi tarih alanları (Taksit, Personel, Stok, Vergi Ödemesi, Cari hareket, Çek, Banka formları — `git grep` ile tam liste) gerçek klavyeyle + yazımın ortasında ZORLA canlı yenileme kipiyle (ana oturumun betiğindeki düzen) KALICI teste girer; bozulan çıkarsa aynı ortak yardımcıyla düzeltilir. İki bilinen DÜŞÜK (Şüpheli Alacak 'Değersiz Yaz' tarih ipucu ve çek tahsil bakiye satırının yarım yılda ek isteği): ortak yardımcıyla küçük düzeltmeyse yap, değilse raporda 'SONRAKİ SÜRÜME'. Tablodan Aktar'ın ilk vade kutusu (giriş 2.4.5'ten beri kapalı, sunucu 410) DOKUNULMAZ.
4. BKT-1 testleri (dar kontrolün yaşayan mutantları M21, M36, M38): hızlı Tab'la kutudan çıkınca (focusout) tarih UYGULANIR (istek 1, doğru aralık); Enter'da HEMEN uygulanır (700 ms beklemeden); dönem ipucu tarihle güncellenir. Her biri mutantı YAKALAR (mutantı dar kontrolün betiğindeki tanımla uygula, iki TZ).
5. S-GRT-1 = A (rapor toplamı kuralı — kullanıcı kararı): 'Grup Bazında Tahsilat ve Gecikme' raporunun Tahsilat'ı ve TOPLAM'ı Excel açılışını (Önceden Ödenen) İÇERİR; 'Önceden Ödenen (Açılış)' Nakit / POS / Havale / Çek / Senet gibi KIRILIM sütunu kalır ve kırılımların toplamı = Tahsilat; Cari ekranındaki Grup Özeti'nin Tahsilat'ı AYNI kural; ekran = PDF = Excel. Kabul: ana oturumun örneğinde (soru-grup) grup raporu Tahsilat 600 = Cari Bazında Tahsilat 600 = Grup Özeti 600; Taksit Tahsilatları 500 (DEĞİŞMEZ); boş dönem, yalnız açılış, Grupsuz, alt grup, dönem dışı açılış (koddaki dönem kuralıyla) satırları; iki TZ. Eski kodda 300 (beklenen neden). Açılışın hangi dönemde sayıldığı 03.10 kararından ve bugünkü Cari Bazında Tahsilat davranışından AYNEN alınır; ayrışma çıkarsa KODLAMA → 'KULLANICIYA SORULMALI' (ders 43).
6. Mİ-2 testleri (yaşayan mutantlar M26, M09, M10, M32, M33): arayüzden grubu silinen carinin geciken taksitleri grup raporunda Grupsuz'da sayılır (M26 — ulaşılabilir durum; dar kontrolün `grup-sil-api-M26.json` sayıları); Rapor Merkezi'nde grup değişince alt grup sıfırlanır (M09); 'Bu Hafta' istemci aralığı doğru (M10; hafta başı / ay sonu / yıl sonu — ders 13); silinmiş ve hatırlanan grup sıfırlanır (M32); grup seçilmeden alt grup kutusu pasif ve nedeni görünür (M33). Her biri mutantı YAKALAR, iki TZ.
7. KATALOG KORUMALARI (DERS BM-F-1 (4)): süzgeç / sütun değiştiren iş — bütün rapor testlerinin katalog korumalarını `git grep` ile bul ve koş (ör. bankalı rapor testi her süzgeç × her seçenek); yeni seçenek / sütun hepsinde tanımlı.
8. HIZ (ders 47, 53 (a)): Grup Özeti, Grup Bazında Tahsilat ve Gecikme, Cari Bazında Tahsilat (değişen hesaplar) temiz-100k'da (`{SP}/ana-kabul/temiz-100k` — OKUNUR, YAZILMAZ; kendi benzersiz kopyan) `flock -x {SP}/olcum.lock` ile, yük ≤ 2'de önce / sonra (ortanca, en az 3 tekrar); canlı bağlantının sessiz 15 dk istek sayısı önce / sonra. Ölçemiyorsan 'ÖLÇÜLMEDİ' + nedeni (ana oturum ölçer).

## Kabul
A her yeni test tabanda ({TABAN}) BEKLENEN NEDENLE kırmızı (NEDEN okunur — ders 38), yenide yeşil, iki TZ; 2 (b) gibi 'eski kodda da yeşil olmalı' kabulleri ayrıca yazılır; B mutasyon: M21, M36, M38, M26, M09, M10, M32, M33 YAKALANIR + yeni kodun kendi mutantları (F1'de süzgeç değişiminde eski dönemi alma, F2'de dönemsel yenilemeyi 'kaçırılan olay' sayma ya da gerçek kaçırılan olayı yok sayma, S-GRT-1'de açılışı Tahsilat'a katmama / iki kez katma) — hepsi yakalanır, iki TZ; C Mİ-2 ve BKT-1'in testleri ve dört ekran senaryosu (senaryo-grup-raporu-252, senaryo-bkt1-cari-252, senaryo-bkt1-bildirim-252, tarih-elle-tarama-252) yeşil — beklentisi BİLEREK değişen test varsa adıyla ve nedeniyle (ders 28); D komşular yeşil (TEST BÖLME ile parçalı — her parça ≤ ~30 dk); E ekran görüntüleri (önce / sonra; masaüstü + 390 px) bakılarak raporda tarif edilir, yeni / değişen denetim komşusuyla aynı görünür (ders 57; stil denetim yardımcısıyla); F 'açıklanmamış fark' YOK.

{KURALLAR_KULLANICI}

{kurallar(AD, taban=TABAN)}

{rapor()}
Rapora AYRICA: F1'in rapor tablosu (rapor, süzgeç, önce / sonra istek dönemi), F2'nin yeniden bağlanma tablosu (neden × yenilendi mi × istek sayısı, önce / sonra), F3'ün form alanı tablosu, S-GRT-1'in sayı tablosu (rapor × örnek × önce / sonra), 'CI listesine eklenecek' senaryolar, kâhin için 'grup raporu / Grup Özeti tahsilatı açılış dahil' beklenti cümlesi (yalnız karar metninden — ana oturum kâhin girdisine koyar).
"""

if __name__ == '__main__':
    yol = ANA + '/' + DEVAM + '/bkt2-istem.txt'
    open(yol, 'w', encoding='utf-8').write(BKT2)
    print('yazıldı', yol, len(BKT2))
