# Büyük yük testi — rapor (30 kullanıcı, 1.000.000 para satırı; GitHub'da)

Dal `claude/ajan-255-olcek`, taban dd33ef06f. Ürün kodu değişmedi; ci.yml, uzun-dogrulama.yml, windows.yml, release.yml değişmedi. Tasarım ve kabul ölçütleri: `olcek-tasarim.md`. Kanıt: `docs/kanit/2026-12-25/olcek-255/`.

## Sonuç
- Araç ve iş akışı hazır; 10.000 satırlık prova iki parçada üretimle baştan sona yeşil. GitHub'da henüz KOŞMADI (dala gönderme ana oturumda).
- 1.000.000 satır için hesap: en az 3 parça, bütün zincir ~14 saat (18 saatin altında; hesap, ölçüm değil — aşağıda).
- Asıl koşuda yük aşamasının çok yavaş geçmesi beklenir: 100.000 satırda 30 kullanıcıda bir işlemin ortancası 5–6 sn çıktı (Bulgular 1).

## GitHub'da koşturma
`claude/ajan-255-olcek-kos` dalına bu dalın son commit'i üstüne iki boş commit (`git commit --allow-empty`), ayrı ayrı gönderilir; ikincisi birincinin sonucu okunduktan SONRA. Commit sonuna her zamanki iki satır eklenir.
1. Prova: `2.5.5 ölçek: prova [olcek satir=10000 kullanici=30 sure=60]`
2. Asıl: `2.5.5 ölçek: asıl koşu [olcek satir=1000000 kullanici=30 sure=1200]`

Etiketsiz gönderim koşuyu başlatmaz. Provada bakılacak sayı: "Veri üretimi" günlüğünde 001 için "yazım başına … ms işlemci". Burada 13,7–15,7 ms. 25 ms'yi aşarsa beş parça yetmeyebilir ve zincir 18 saati geçer; asıl koşu başlatılmadan kullanıcıya söylenmeli.
Düşen parça GitHub'da "Re-run failed jobs" ile bir önceki parçanın verisinden sürer (veri artifact'ı 5 gün durur).

## DENENEN
Bütün koşular bu makinede, Node 22.23.5; komutlar kanıt kayıtlarının `komut` alanında.
| Koşu | Commit | Sonuç |
|---|---|---|
| 10.000 satır, 1. parça (süre dolunca durdu, 2.259 satır), sıkıştır → aç → 2. parça (10.442 satır) | e00255c | 9/9 ve 12/12 |
| Tek kullanıcılı ölçümler + iki şirkette yıl sonu devri | e00255c | 19/19, ölçülemeyen satır 0 |
| 30 kullanıcı, 60 sn, 3 Chromium penceresi, otomatik + elle yedek yük altında | e00255c | 56/56; 5xx 0, kopan 0 |
| Özet tablo + kapı (`kanit.mjs kapi`) | e00255c | GEÇTİ |
| 100.000 satır üretimi, tek parça | e00255c | 11/11; 100.602 + 13.654 satır, üretim 1.796 sn |
| 100.000 satır, iki parçada (önceki karışım) | 044da41 | 9/9 ve 10/10 |
| 100.000 satırda tek kullanıcılı ölçüm + devir (önceki karışım) | f323136 | 19/19, ölçülemeyen 0 |
| 100.000 satırda 20 ve 30 kullanıcı, 180 sn (önceki karışım) | c9ec911 + 3 değişmiş dosya | 112/112 |
| Aracın dişi: temiz kopya | f323136 | 8/8 yeşil |
| (a) deftere +1 kuruş | f323136 | KIRMIZI: 001 Kasa farkı −0,01 |
| (b) bir yazımı veri tabanından silme | f323136 | KIRMIZI: eksik 1, Kasa farkı −564,49 |
| (c) sunucu bir isteğe 500 | f323136 | KIRMIZI: "beklenmeyen yanıt 500" |
| Kaynak tarayan beş test | son dosyalar | 94/94, çıkış 0 |
| olcek.yml YAML ayrıştırması; boyut etiketi okuma (geçerli, etiketsiz, komut gömülü, eksik) | e00255c | geçerli olan okundu, üçü çıkış 1 |

Provanın iki gerçek kırmızısı araçtandı, düzeltildi: (1) tarayıcı gerçek tarihle, sunucu sahte iş günüyle çalışınca form "ileri tarih" reddi verdi → tarayıcının takvimi eşitlendi; (2) başkasının kaydı, liste yenilenene kadar en yeni 50 satırın gerisine düştüğü hâlde "görünmedi" sayılıyordu → İşlem No'yla dört hâl okunur (tasarım D8 notu). İkinci düzeltmenin kırmızısı `100bin-ve-bozma/100bin-yuk.log` kaydında, nedeni `100bin-yuk-profil.json`'da (sunucu listesinde 133. sıra).

## Süre hesabı
Ölçülen: yazım başına sunucu işlemcisi 100.000 satıra giderken 13,7 ms'den 41,4 ms'ye çıkıyor (`100bin-ve-bozma/100bin-veri.log`). Sunucu tek iş parçacığında; eşzamanlı istek artırmak hızlandırmıyor.
| | Değer | Nasıl |
|---|---|---|
| Gereken yazım | 001 ~599.000, 002 ~72.000 | istek başına 1,67 para satırı (ölçüldü) |
| 1.000.000'a giderken ortalama | ~56 ms / yazım | hesap: sabit ~12,5 + hesap toplama ~13 + cari açılış sorgusu ~14 + öbür büyüyenler ~11, %10 pay; bileşenler 60.000 satırda sorgu sorgu ölçüldü |
| Üretim | ~10 saat | 671.000 yazım |
| Parça | 3 (iş akışında en çok 5) | parça başına 270 dk üretim bütçesi, ~10 dk'sı açılış ve sınama |
| Zincir | ~14 saat | + parça başına ~45 dk (kurulum, son denetim, sıkıştırma, aktarma) + ölçüm ve yük (paralel) ~1,5 saat |
| Veri | ~3 GB, sıkışmış ~0,6 GB | 100.000 satırda 318 MB; zstd -6 ile 5,3 kat (ölçüldü) |

Hata payı büyük (±%50 sayılmalı): büyümenin 100.000 ile 1.000.000 satır arasında doğrusal gittiği varsayıldı. Beş parça ~21 saat üretime yeter; üç parçada bitmezse zincir 18 saati geçer.
İlk karışım (iki banka hesabı, ağırlıklı cari tahsilat) 28 saat ve üstü çıkıyordu; satır sayısı küçültülmeden hesap sayısı ve işlem payları değiştirildi (tasarım §2).

## Bulgular (ürün; düzeltilmedi, ana oturum bakar)
1. **30 kullanıcıda 100.000 satır yavaş.** 20 kullanıcıda ortanca 4,9 sn / p95 11,9 sn, 30 kullanıcıda 5,9 / 15,2 sn; olay döngüsü en çok 13 sn durdu; ekranda kaydedilen masraf 14–28 sn'de, başkasının kaydı bir kez 62 sn'de listede göründü. 2.3.0'ın aynı büyüklükteki notu: 20 kullanıcıda yazım p95 ~1,5–1,8 sn. Veri karışımı farklı (Kasa satırı ve cari sayısı), aynı veride eski kodla KARŞILAŞTIRILMADI; gerileme olup olmadığı bilinmiyor. Sunucu profili: zamanın büyük bölümü rapor açma ve değişiklikten sonra yenilenen Cari Listesi'nde (`100bin-yuk-profil.json`). Yeniden üretim: `node tools/olcek-veri.mjs --klasor <k> --satir 100000 --sure-dk 90`, sonra `node tools/olcek-210.mjs --klasor <k> --kullanici 20,30 --sure 180 --profil --json <dosya>`.
2. **1.000.000 satırda donmalar (kopyayla çoğaltılmış veri, yalnız ön bilgi; `1milyon-kopya-olcum.log`).** Açılış 365–381 sn, Mutabakat Testi 143 sn, Cari Listesi ilk açılış 37 sn, mizan 57 sn, Gelir Tablosu 47 sn, süreç belleği 7,6 GB (Gelir Tablosu'nda 9,8 GB). Koşucuda 16 GB var; yükte Chromium'la birlikte bellek yetmeyebilir.
3. **Cari kartının açılış sorgusu yanlış dizini seçiyor.** `server/routes/accounts.mjs` openingEntryOf: `account_id = ? AND … source = ''` sorgusu cari dizini yerine `idx_account_entries_source` ile bütün elle girilmiş hareketleri geziyor (EXPLAIN çıktısı görüldü; 66.000 satırda 13 ms, 1.000.000'da ~60–150 ms). Her cari kaydında ve faturada çalışır. `stock_moves(account_id)` dizini de yok.
4. 100.000 satırda "Sırayla Mahsup Et" 19 sn sürdü, olay döngüsünü en çok 3,1 sn tuttu; Mutabakat Testi 5,2 sn boyunca tuttu.

100.000 satırda devir (001): ön denetim 7,1 sn + devir 40 sn; bütçe 10 dk.

## DENENMEYEN
- GitHub koşusu; 1.000.000 satır API üretimi, o veride devir ve 30 kullanıcı; koşucuda disk ve bellek yeterliliği; artifact taşıma ve zstd adımı (bu makinede zstd yok, aynı düzen gzip ile denendi).
- Node 24 (iş akışı 24 kullanır). Tam `npm test` koşulmadı.
- Lisanslı kurulum, servis yöneticisi, gerçek yedek zamanlayıcısı (tasarım §4).

## SONRAKİ SÜRÜME
- Bulgu 3 (dizin) ve hesap toplamının saklanması: milisaniye düzeyinde, yalnız çok büyük veride duyulur.

## 27.12.2026 — v2.5.6 koduyla prova ve asıl koşunun başlatılması
- Yerel (10.000 satır): üretim 11 / 11, tek kullanıcı + devir 19 / 19, yük 59 / 59. Ara kırmızılar ve nedenleri: 002'nin faturaları 10 aya yayılıyordu (üretim dilimi büyüktü); Anlık Durum Muhasebe rolüne 403 (gerçek ekran da istemiyor; on kişiden biri yönetici yapıldı). İkisi de araçta düzeldi, ürün kusuru yok.
- GitHub prova 1 (52096154089): üretim 11 / 11; ölçüm ve yük işleri başlamadan düştü — ubuntu-latest Ubuntu 26.04'e geçti, Playwright 1.56 desteklemiyor. olcek.yml ubuntu-24.04'e sabitlendi (ci.yml ve release.yml zaten sabitti).
- GitHub prova 2 (52097084832, `veri=52096154089` ile hazır veri): ölçüm + devir 19 / 19, yük 59 / 59, özet ve hüküm yeşil.
- Hız: GitHub'da yazım başına 6–8 ms işlemci (bu makinede 13,7–15,7). Bütçe eşiği 25 ms'nin çok altında → asıl koşu başlatıldı. Süre hesabı (ölçüm değil, ±%50): üretim ~5–6 saat, 2 parça; ölçüm ve yükle ~8–10 saat.

## 27.12.2026 — asıl koşu 52097907989 (a2e879c18): üretim ve tek kullanıcı YEŞİL, yük başlamadan durdu
- Üretim iki parçada bitti: 001 1.000.172, 002 120.263 para satırı; 16.068 + 12.677 sn. Parça 1 11 / 11, parça 2 12 / 12: kasa, banka ve 118 banka hesabı defterle kuruşu kuruşuna aynı; 670.006 izli yazımın her biri veri tabanında bir kez (eksik, çift, fazla 0).
- Tek kullanıcı + yıl sonu devri 19 / 19, 5xx yanıt 0. Yazımlardan ve devirden sonra program = defter, Mutabakat Testi iki şirkette de TAMAM, yedekler sağlam.
- Süreler (1.000.172 satır, tek kullanıcı): açılış 77 sn · Cari Listesi 3,6 sn (ikinci 1,0) · cari arama 0,12 sn · Banka Hareketleri 0,1–0,5 sn · kayıt 0,05–1,4 sn · elle yedek 16,5 sn · Kasa (bu yıl) 15,8 sn, yanıt 206 MB
  · Gelir Tablosu 11,4 · Bilanço 19,2 · Cari Mizanı 10 · Mizan 17 · Yevmiye 12–18 · Kasa Hareketleri 12–18,5 · Banka Hareketleri raporu 4–15 · Defter Mutabakatı 59 · Mutabakat Testi 46 sn. Raporların çoğu sürerken sunucu başka isteğe yanıt vermiyor (donma = raporun süresi).
- Devir: 001 KDV mahsubu 154 sn, ön denetim 51 sn, devir 456 sn (bütçe 600); en yüksek bellek 6,8 GB. Devirden sonra açılış 30 sn, Mutabakat Testi 0,7 sn.
- Yük işi 5. dakikada durdu (iş 161279885638): "001: yük için veri eksik (… ürün 0)". NEDEN ARAÇTA, üründe değil: hazırlık ilk 200 stok kalemini istiyordu; liste ada göre sıralı, bu büyüklükte ilk 1.000 kalemin hepsi hizmet. Gerçek programda yeniden üretildi (300 hizmet + 5 ürün: 200 kalemde ürün 0, 5.000 kalemde 5). Provada 100 kalem olduğu için görülmedi.
  Düzeltme: 5.000 kalem istenir. Hazır veriyle yeniden koşulur (`veri=52097907989`); tek kullanıcı ölçümü de ikinci kez alınır.

## 27.12.2026 — 30 kullanıcı sonucu (koşu 52162455939, 6d3227d71): DOĞRULUK TAM, HIZ BU ÖLÇÜDE YETERSİZ
Kanıt: `docs/kanit/2026-12-27/olcek-256/`. 151 / 151 denetim; sunucu hatası 0, kopan istek 0, çift / eksik kayıt 0; Kasa, banka, bağımsız defter ve Mutabakat Testi tutuyor; yük sırasında alınan yedekler sağlam. Bellek en çok 5,8 GB.

| Aşama | Sonuç |
|---|---|
| İnsan hızı (ASIL SONUÇ; 30 kişi, 1.249 sn) | 63 iş bitti; bir işte beklenen toplam ortanca 461 sn, p95 831, en çok 959 · 2.246 isteğin 791'i 30 sn'yi aştı · en çok donma 61,8 sn |
| 30 kişi aynı anda tahsilat (5 tur) | 150 / 150; ortanca 1,4 sn, sonuncusu 2,6 sn |
| 30 kişi aynı anda rapor | Kasa Hareketleri ortanca 156 / sonuncusu 314 sn · Mizan 130 / 260 · Banka Bakiye 14 / 38 |
| Sınır ölçümü (ofisin hızı değildir) | 21 iş, ortanca 75 sn |

Yazmak hızlı, okumak yavaş. İki neden sayılardan görünüyor:
1. Kasa Hareketleri, Mizan, Cari Mizanı, Yevmiye, Defter Mutabakatı, Mutabakat Testi, Kasa penceresi ve yedek ana iş parçacığında: hazırlanırken herkes bekliyor (tek kullanıcı tablosunda "en çok donma" = raporun süresi, 10–70 sn). Banka raporları, Bilanço ve Gelir Tablosu ayrı iş parçacığında: donma 10–280 ms.
2. Her kayıttan sonra 30 kişinin açık penceresi yenileniyor: insan aşamasındaki 2.246 isteğin 1.458'i arka plan isteği.

HÜKÜM (baş mimar): 1.000.000 satır × 30 kişi BİLİNEN SINIR. Çelişki denetimi: 11.10.2026 kullanıcı kararı "benim müşteri portföyüme göre sonraki ölçümler yeterli" (100.000 satır, 10–20 kişi) GEÇERLİ; bu ölçü onun on katı.
Karşılaştırma için aynı araç, aynı insan hızı 100.000 satırda 30 kişiyle koşulur (bu commit).

## 28.12.2026 — karşılaştırma: 100.000 satır × 30 kişi (koşu 52169122053, 425193090): 59 / 59
| | 100.000 satır | 1.000.000 satır |
|---|---|---|
| Tek kullanıcı: cari arama / Cari Listesi / kayıt | 0,03 / 0,1–0,35 / 0,03–0,1 sn | 0,13 / 1–4 / 0,05–1,8 sn |
| Tek kullanıcı: raporlar (bu ay), Defter Mutabakatı | 0,4–1,3 sn, 4,1 sn | 5–19 sn, 58–71 sn |
| Programın açılışı | 6,5 sn | 77–94 sn |
| 30 kişi, insan hızı: bir işte beklenen toplam (ortanca / p95) | 19,5 / 32,5 sn (661 iş) | 461 / 831 sn (63 iş) |
| 30 kişi, insan hızı: 30 sn'yi aşan istek | 25 / 23.698 | 791 / 2.246 |
| 30 kişi aynı anda tahsilat: ortanca / sonuncusu | 0,38 / 0,75 sn | 1,4 / 2,7 sn |
| Yıl sonu devri (001) | 26 sn | 456–583 sn |

100.000 satırda tek kişi için her şey hızlı; 30 kişi durmadan çalışınca her tıklama 3–4 sn bekliyor. İsteklerin %71'i (16.936 / 23.698) arka plan yenilemesi: her kayıttan sonra herkesin açık penceresi aynı listeyi yeniden istiyor, sunucu aynı yanıtı her kişi için baştan hesaplıyor.
Aynı veriyle 10 kişi de ölçülür (bu commit): küçük ofisin gerçek hızı o sayıdan okunur.

## 28.12.2026 — 100.000 satır × 10 kişi (koşu 52175763488, 7df443da6): 59 / 59 · ÜÇ ÖLÇÜM YAN YANA
| İnsan hızı (kişi başına ~30 sn'de bir iş, durmadan) | 10 kişi, 100.000 | 30 kişi, 100.000 | 30 kişi, 1.000.000 |
|---|---|---|---|
| Bir işte beklenen toplam: ortanca / p95 | 2,3 / 9,2 sn | 19,5 / 32,5 sn | 461 / 831 sn |
| Biten iş (20 dk) | 308 | 661 | 63 |
| 30 sn'yi aşan istek | 0 / 7.055 | 25 / 23.698 | 791 / 2.246 |
| Arka plan yenilemesinin payı | %57 | %71 | %65 |
| Aynı anda tahsilat, sonuncusu | 0,4 sn | 0,75 sn | 2,7 sn |
| Denetim | 59 / 59 | 59 / 59 | 151 / 151 |

- 10 kişide tıklamaların ortancası 0,02–0,5 sn; biri kayıt yapınca on açık pencere birden yenilendiği için ara sıra 2–3 sn'lik bekleme görülüyor (arka plan yenilemesinin ortancası 1,6 sn).
- ADAY İŞ: (a) ORTAK YANIT: aynı veri sürümünde aynı isteğin yanıtı aynı yetkideki herkes için bir kez hesaplanır; kabul: önbellekli ve önbelleksiz yanıt bayt bayt aynı, her yazmadan sonra taze, rol ve şirket karışmaz. (b) kalan ağır raporlar (Kasa Hareketleri, Mizan, Cari Mizanı, Yevmiye, Defter Mutabakatı), Mutabakat Testi ve yedek ayrı iş parçacığında; altyapı var (`server/lib/report-runner.mjs`). İkisi de para hesabını değiştirmez; önce / sonra bu araçla ölçülür.
- DENENMEYEN: Windows'ta gerçek ofis bilgisayarı ve ağı; 11–29 kişi; 100.000 ile 1.000.000 arası. Koşucu 4 çekirdekli Linux sunucusudur.
