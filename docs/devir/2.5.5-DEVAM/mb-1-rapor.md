# mb-1 — Muhasebe kâhini bakımı 23 / K-D 11 raporu
ANA YANIT HAZIR: 57d59a7b4 (02:29 UTC; ilk işaret 9aae24a59, 02:27 UTC). README bölünmesi ayrı commit: 00f80e535.

## Sonuç
Girdinin 1.1 – 1.11 maddeleri kâhine işlendi; boş gider türü eski kararla çeliştiği için atlandı ve soruldu. 26 yeni elle senaryo ilk koşuda değişmeden geçti (elle sayılar modelden önce commit'lendi: 8a7cd681b).
Öz test iki saat diliminde yeşil (462 / 462). 32 yeni mutantın hepsi iki saat diliminde öldü. Tabana göre 8 eski senaryonun beklenen sayıları değişti; hepsi açıklandı, BEKLENMEYEN 0.
Dört soru kullanıcıya gidiyor; kâhin o alanlarda susuyor (boş türde 770'te kalıyor).

## Kanıt (`docs/kanit/2026-12-24/mb-1-*`)
| Koşu | Çıkış | Sayı |
|---|---|---|
| Öz test, ilk tam koşu (0bfe7504d), UTC / Europe/Istanbul | 0 / 0 | 462 / 462, atlanan 0 |
| Öz test, son hâl (57d59a7b4), UTC / Europe/Istanbul | 0 / 0 | 462 / 462, atlanan 0 |
| Mutant dilimi 485: (B230 … B23H), UTC / Europe/Istanbul | 0 / 0 | 32 / 32 öldü |
| Eski kâhin (t255-taban modeli) × yeni testler | 1 (beklenen) | 48 test: 30 kırmızı, 18 yeşil |
| `uret_beklenen.py --denetle` | 0 | 304 senaryo güncel |

- Eski modelde `kdv_ozeti` raporunun adı yok; kırmızı bu yüzden olmasın diye eski kopyaya YALNIZ o okuma raporu eklendi (`mb-1-eski-kirmizi.sh`). Raporsuz ilk koşu 48'de 32 kırmızıydı; aradaki iki fark yalnız rapor adındandı (s230, s230d).
- UTC mutant koşusunun kaydında commit 00f80e535 yazar; koşu sıradayken test dosyası 57d59a7b4'e geçti ve o okundu (B23E'yi öldüren test orada). Istanbul koşusu temiz commit'te (137302723).
- B23E ilk hâliyle sağ kalıyordu (kutusuz parçanın birikime girmesi 1 kuruşluk fark); ayırt eden test eklendi, öldü.
- B41'in çapası yeni iptal koduna taşındı, anlamı aynı, ölü. Çapa denetimi: 517 mutantta 0 kopuk. TAM mutasyon ana oturumun.

## Eski kâhinde kırmızı / zaten doğruydu
- **Kırmızı (yeni 20 senaryo):** s215, s216, s217, s218, s218d, s219, s220, s221, s222, s223, s224a – s224d, s225, s226, s227, s227d, s228, s229. **Değişen:** s07 (toplam borç 960,00 ↔ 3.360,00), s121 (red yok ↔ KART_KAPALI). **Birim:** BakimB23'ün 9'undan 8'i.
- Nedenler kuralın kendisi: iptal izi yok (s216: 120|C1 borç 840,00 ↔ 2.040,00), Aralık'a ters KDV yok (s218: 0 ↔ −400,00), 611 yok (s222), 191 yok (s224), pay yok (s226: 0 ↔ 700,00), kural farkı nedeni yok (s229). s220 ve s223 eksik satır iletisiyle kırmızı.
  s228 eski dilde "dilde yok" iletisiyle kırmızı: eski kâhin orada susuyordu, yanlış sayı vermiyordu.
- **Zaten doğruydu (eski modelde yeşil):** s229b, s230, s230d (1.7), s231, s232, s232d (S-MSUX-1). Ayrıca formdaki peşin / ayrı tahsilat avansı (s44), kilitli ayda iptal reddi, finansman 780, K-1, Gider Ödemesi 1.8 (1) ve (2).
- s44, s58, s69, s119, s127, s129, s30, s90'ın ELLE satırları eski modelde de yeşil; değişen yalnız üretilmiş tam döküm (aşağıda).

## DEĞİŞEN ANAHTARLAR (tam liste `mb-1-fark.txt`)
Yeni 26, kalkan 0, ortak 278. Sayısı değişen 8 senaryo:
- **s07 (14), s44 (14), s58 (16), s69 (10), s119 (14):** `mz` raporunda 120, 600 (s07'de 391) ve toplam satırlarının `borc` / `alacak`'ı; hiçbir `bakiye` değişmedi. s44 ve s58'de 600 satırı 0 bakiyeyle yeni. Neden İ23-1.
- **s121 (18):** `redler` [] → KART_KAPALI (olay 13); `g1c/gecikmis` 400,00 → 600,00; `ak1c/0/kalan` ve `g1c/detay/0/kalan` 100,00 → 300,00; `mz` 100, 120, 120|C1, toplam. Neden İ23-16.
- **s30 (4):** A `bil0331` ve KG15=B `gt` `kesin_degil` + KURAL_DEGISIKLIGI_FARKI. **s90 (2):** A `gt25` aynı. Neden İ23-15.
- Girdisi değişip sayısı değişmeyen 21: s127, s129 (iptal günü) ve 19 bakım 20 – 22 senaryosu (`iptal {yedekten: true}`).

## KULLANICIYA SORULMALI
1. **Türü boş bırakılan gider hangi hesaba gider?** İki karar çelişiyor. EK-2 md. 38 / E17: "boş ya da varsayılan → 770; eşlemede olmayan değer → 770.90". S-MMI-4 = A şıkkı: "Tanınmayan / boş tür 770.90'a (önceki karar)".
   (A) 770 Genel Yönetim'de kalır — **öneri**, çünkü şıkkın "önceki karar" dediği metni EK-2 sonradan daraltmıştı; (B) 770.90'a gider. 1.000 TL'lik türsüz giderde A: 770 = 1.000; B: 770.90 = 1.000. Kâr aynı.
2. **Alış faturasını silme:** Kasım faturasının KDV'si Aralık'ta indirilecek; Kasım mahsup edildi, Aralık edilmedi. (A) KDV'nin indirileceği aya bakılır, silinir — **öneri** (Kasım beyanı bu faturayı içermiyor);
   (B) faturanın ayına bakılır, silinmez; (C) biri mahsupluysa silinmez. Tersinde (indirim ayı mahsuplu) A silmez, B siler ve mahsup edilmiş aya eksi 191 düşer.
3. **İptalin KDV'sinin düşeceği ay zaten mahsup edilmişse** (ör. Mart mahsubundan sonra 20 Mart tarihli iptal, 200 TL KDV): (A) iptal reddedilir, "önce mahsubu geri alın" — **öneri**, 31 Aralık kuralıyla aynı; (B) kabul edilir, 200 TL mahsup dışında kalır.
4. **Mevcut Borcu Taksitlendir kartındaki fatura Değersiz yazılırsa KDV payı:** (A) uç durum böyle kalsın, kutu bu kartta kapalı, pay 0 — **öneri**; (B) içindeki faturanın KDV'sinden. 1.200 TL (KDV 200) için A: 191 = 0; B: 191 = 200. (e-SMM'de kutu zaten kapalı yazılmış.)

## BAŞ MİMAR KARARI GEREKİYOR (kâhinin okuması yanında)
- Yıl sınırında alışın ters 191'i hangi ay: kâhin Aralık (ters maddenin ayı). Ocak okunursa s218'in Aralık KDV'si değişir.
- Devirden SONRA, Ocak 2027'de 2026 faturasının iptali: kâhin Devri Yenile'yi kabul eder, ters madde 31.12.2026. Kitap bunu "açık nokta" diyor.
- Kutusuz yazılmış Değersiz parça KDV payı birikimine girmez (1.000 TL faturada ikinci 333,33'ün payı 55,56; girseydi 55,55).
- Gider Ödemesi sonradan işaretlenince ölçü ödemenin ŞİMDİKİ kalanı (s228: 7.000; ödeme gününün görüntüsüyle 9.000 olurdu).
- Hiç KDV'si olmayan fatura mahsuplu ayda silinemez (kararın sözcük okuması).

## SÜRÜCÜ İÇİN
- Yeni / değişen: `iptal {tarih}` (faturada zorunlu), `iptal {yedekten: true}`, `alacak_yaz {neden: indirim | diger}`, `gider_turu: "diger"`, `degersiz_yaz {tutar, kdv_payi}`, `duzenle {gider_odemesi: true}`, rapor `kdv_ozeti {ay}`, madde türü `fatura_iptal`.
- Redler: IPTAL_KDV_MAHSUPLU, IPTAL_IADELI, IPTAL_DEGERSIZ, FATURA_SIL_IPTAL_EDILMIS, FATURA_SIL_KDV_MAHSUPLU, KART_KAPALI, DEGERSIZ_FAZLA.
- Devir eşleri: s218 ↔ s218d (K 31.12.2026, devir günü 10.01.2027), s227 ↔ s227d, s230 ↔ s230d, s232 ↔ s232d (üçünde devir günü 05.01.2027). Eşler yalnız `devir` adımının yokluğuyla ayrılır.
- **Dikkat:** `iptal {yedekten: true}` yeni programda API'den kurulamaz; eski sürümün gerçek koduyla üretilmiş dosya ister. 20 senaryo: s198a1 / a1d / a2 / a2d, s199b1 / b1d / b2 / b2d, s200 / s200d, s201a, s202e2 / e4, s205, s206, s208 / s208d, s212a / s212d, s219 (F5).
- Kapalı kart reddi devirden gelen kartta da geçerli. Kâhin bunu ilk yazımda kaçırdı; programda aynı yer aranmalı.

## DERS 59 ve mutantlar
Senaryo başına "hangi yanlış kod geçerdi" tablosu README bakım 23'te. Mutant başına kırmızının nedeni `mb-1-mutant-nedenleri.txt`. O dar dilimde B235c 0 kırmızı görünür: onu dilimde olmayan s129 öldürür.

## DOĞRULANMADI
- Hiçbir sayı programla karşılaştırılmadı (iş gereği).
- EK-3 §F'deki tür adları virgüllü yazılmış; kâhin virgülsüz kullanıyor (yalnız ad).

## DENENMEYEN
- TAM mutasyon, `test:kahin-defter`, `test:surucu-muhasebe`, tohum taraması (ana oturumun).
- Dilde yok: madde numarası (1.10; yalnız Büyük Defter toplamları), Düzenle görmüş kartın sınırı, düzeltmeyle kapalı karta bağlama, 191 dönem yazısı. Tablolar kural farkının tutarını değil nedenini verir.
- SONRAKİ SÜRÜME: rastgele üreticiye iptal günü ve KDV payı adımları eklenmedi; şüpheli kaydı açık caride iptal edilen iade faturasında kâhin susuyor.

## Okunan dosyalar beyanı
- Okunan: görev metni, `mb-1-girdi.md`, EK-3 (tamamı), EK-1 / EK-2'de gider türü satırları (arama), `test/bagimsiz/muhasebe/**`, `/root/destek-ortam/yuk-yer.sh`. CLAUDE.md oturum bağlamında geldi.
- **Kural kaymaları:** (1) bir komutum yasak listedeki `test/lisans-servisi-izolasyonu.test.mjs`'yi `cat … >/dev/null` ile açmaya çalıştı; dosya bu seyrek ağaçta yok, hiçbir şey okunmadı. (2) `git grep` ile öbür kâhinlerin `.py` dosyalarından, içinde "README.md" geçen on satır göründü; hiçbiri kural ya da sayı taşımıyor, kullanılmadı.
- `server/`, `client/`, `bulut/`, `packaging/`, sürücü, iş listeleri ve `docs/erp/BILANCO.md` açılmadı.
