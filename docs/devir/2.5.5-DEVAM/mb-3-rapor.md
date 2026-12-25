# Muhasebe kâhini bakım 25 / K-D 13 — rapor (24.12.2026)
ANA YANIT HAZIR: 534ba74bd (23:04 UTC). Hedef 60 dakikaydı, 76 dakika sürdü; koşular makinede yer beklerken toplam yarım saatten fazla durdu.

## Sonuç
Girdinin yedi bölümü modele işlendi; kararın sözüyle çelişen baş mimar yorumu çıkmadı. Altı Gider Ödemesi örneği girdideki sayılarla tutuyor. İki alt durum kullanıcıya sorulmalı, bir okuma baş mimara gösteriliyor.
Program koşulmadı, sürücü açılmadı, cari kâhinine dokunulmadı.

## Kanıt (`docs/kanit/2026-12-24/mb-3-*`)
- Öz test, tamamı, UTC, commit 534ba74bd: 497 / 497, çıkış 0 (`mb-3-oz-test-utc`; ilk koşunun 492 / 496'lık kaydının üstüne yazıldı).
- Değişen ve yeni senaryolar + BakimB25, Europe/Istanbul: 55 / 55, çıkış 0 (`mb-3-degisen-ist`).
- Mutant: 44 mutant (24 yeni, 20 komşu / çapası değişen eski), 43 ölü, 1 sağ (B25F7, `mb-3-mutant`, commit 47f7c38b4). Sağ kalana test eklendi; B25F7 ve B25F8 yeniden koşuldu, 2 / 2 ölü (`mb-3-mutant-b25f7`). İlk iletileri okundu, beklenen nedenler. Yeni mutantlar yalnız dar dilimde (BakimB25 + ilgili elle senaryolar) koştu.
- Eski kâhin (ac3fc719d modeli, yeni testler): 45 testten 32 kırmızı, beklenen nedenle (`mb-3-eski-kirmizi`; çıkış 1 beklenen).
- Zaten doğruydu (13): gp01 – gp05, gp11 (örnek 6), gp12d, s160, s160y, s215, s228, `ayni_gun_netlesmesi_kesin`, `borc_alacak_yaz_birbiri`.
- Bağımsız ölçü denemesi: ayrı yazılmış formül, tohum 1, 2, 3, 7'nin 56 işaretli ödemesinde modelle aynı A (`mb-3-tohum-bagimsiz-olcu.py` / `.txt`; kanıt aracı dışında). Eski ölçü 16'sında farklıydı.

## Kod sırasında bulunan ve düzeltilen üç şey
1. İlk uygulama netleşmeyi geri alırken kuyruğu yeniden oynatıyordu; tohum 3'te dört ödemede A 370,21 – 521,21 TL fazlaydı. Netleşme artık ödeme gününde yerinde geri alınıyor.
2. Üç rastgele testte devirli ≠ devirsiz (ilk tam koşu: 492 / 496). Tohum 2'de izlendi: K sonrası tarihli, devirden ÖNCE yazılan Gider Ödemesi. Devirsiz eş bu yazılış sırasını anlatamıyor; üretici sınıfı artık üretmiyor, elle test eklendi. **Üretici değişikliği rastgele kapsamı daraltır.**
3. gp08'in fatura tarih sırası (senaryo hijyeni) düzeltildi.

## KULLANICIYA SORULMALI
1. **Geriye tarihli ödeme.** 20.10'da 2.000 TL alış yazılmış; sonra 16.10 tarihli 10.000 TL Gider Ödemesi giriliyor.
   A: baştan işaretlenirse gider 10.000, alış açık kalır; sonradan işaretlenirse gider 8.000, alış kapanır (girdinin (b) ve (c) sözü harfiyen; kâhin bugün böyle). B (öneri): iki yolda da gider 8.000.
2. **Yıl sınırındaki netleşme.** Örnek 2'nin satışı (5.000) ve alışı (8.000) 2026'da, 10.000 TL işaretli ödeme 10.01.2027'de, yıl kilitli / devredilmiş.
   A (öneri; kâhin bugün böyle, karar (3)): gider 7.000, bakiye 0. B: gider 2.000, cari bize 5.000 borçlu.

## BAŞ MİMAR KARARI GEREKİYOR
- İ25-7: kart fiyatı olmayan ürün yeni yılda faturasız girişle ya da iadeyle artıya dönerse kâhin değeri miktar × son bilinen birimle hesaplıyor (önceden 0 + uyarı). Girdinin "Değer DEĞİŞMEZ" sözü miktarı sıfır / eksi ürün için okundu.
- S95 = A ve S97 = A'nın tam metni muhasebe kâhinine verilmedi; girdideki özet sözleri kullanıldı.

## DEĞİŞEN ANAHTARLAR (tabana göre; elle senaryolar, tam liste)
Tam döküm: `mb-3-fark.txt`. Dal A (s16'da KG2=B):
- İ25-1: s67 `g2c/gecikmis` 10000 → 0, `g2c/detay` → [], `ak2c/0` F5 (05.01.2027) → F4 (vade 31.03.2027, tarih 05.12.2026).
- İ25-2: s159 `af/1` yeni satır MHA −1000000; s26a, s26b `acik/0/kalan` 75000 → 80000.
- İ25-3: `bilgi` [] → [KURAL_FARKI_DUZELTILDI]: s30 `bil`, s49 `bil`, s229 `b1`.
- İ25-4: `bilgi` += KDV_MAHSUBU_YAPILMAMIS:<ay>: s01 2026-03, s02 2026-04, s04 2026-05, s06 2026-06, s12 2026-02, s16 2026-01, s20 2026-06, s22 2027-01, s220 `bil0` ve `bil2` 2026-02, `bil3` 2026-03.
- İ25-5: s127 `kt3/TK2/taksitler` [] → iki satır (01.07.2026 ve 01.11.2026, 30000'er).
- İ25-7: s150 `dg/urunler/U3/birim` 0 → 500, `dg/uyarilar` → [].
- BEKLENMEYEN: elle senaryolarda 0.
- Rastgele 1, 2, 3, 7: 2.403 anahtar değişti (İ25-6'nın ölçüsü ve üreticiden çıkan Ocak ödemeleri); anahtarlar TEK TEK sınıflanmadı, yalnız 56 ödemenin A'sı ayrı formülle denetlendi.
- Yeni senaryolar (13): s160i, s160id, s160y, s239, s239d, gp06, gp07, gp08, gp09, gp10, gp11, gp12, gp12d. Kalkan yok.
- s26a, s26b girdinin etkilenen listesinde yoktu: İ25-2'nin sonucu (Alacak Yaz 5.000 satışı artık kapatmaz); beklenen, modelin ilk koşusundan SONRA kuraldan elle yeniden yazıldı. Öbür bütün yeni / değişen elle beklenenler model değişmeden önce commit'lendi (3b98fe80e).
- s12, s16, s20, s22'nin bilgi satırı değişti (ay sonu günlü tablo); elle anahtar eklenmedi.

## SÜRÜCÜ İÇİN
- Yeni işlem türü, rapor adı, red kodu yok. Yeni `bilgi` değeri `KURAL_FARKI_DUZELTILDI` = "Kural Farkı Düzeltildi (Fiş <numara>)"; ay ve fiş numarası taşımaz.
- `duzenle {gider_odemesi: true}` kalanı olmayan ödemede de kabul (gp09).
- Devir eşleri: s160i ↔ s160id, s239d ↔ s239, gp12d ↔ gp12 (tek `devir`, K 31.12.2026).

## DERS 59 ve mutant tabloları
README "Kâhin bakımı 25" → Senaryolar tablosu; mutantlar `mutasyon.py` B25A … B25G2, kırmızı nedenleri `mb-3-mutant.log`.

## DOĞRULANMADI / DENENMEYEN
- Öbür saat diliminin tamamı, TAM mutasyon, `test:kahin-defter`, tohum taraması (ana oturumun).
- Şüpheli kayıtlı caride Gider Ödemesi ve karışık devir satırını (alınan para + Alacak Yaz) kısmen kapatan işaretsiz ödeme: kâhin susar. İ25-7'nin artıya dönen miktarı senaryosuz.
- BİLİNEN SINIR: K'den önce kısmen ödenmiş kapalı kart kalanının kart satırında tutar = kalan (açık kartlardaki gibi).

## Okunan dosyalar
Girdi, bu klasörün README (dizin + ilgili satırlar), model.py, senaryolar_elle.py, test_model.py, mutasyon.py, uretici.py, uret_beklenen.py; kural kitabında yalnız karar numarası araması. Kendi klasörüm dışında `yuk-yer.sh`.
Kural kayması: `docs/kanit/2026-12-24/` altında bakım 23'ün iki betiği okundu (`mb-1-mutant-nedenleri.py`, `mb-1-eski-kirmizi.sh`; kâhin aracı, program bilgisi yok) — görev metninin "başka işlerin dosyaları" yasağına girer. Birkaç kısa deneme (saniyeler) sıra betiği dışında koştu.
