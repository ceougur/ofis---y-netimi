# 2.5.2 Son Aday — Belge ve Sürüm Ajanı Raporu (taslak; adım adım doldurulur)

Görev metni: `docs/devir/2.5.2-DEVAM/aday-belge-istem.txt`. Taban: `t252-aday-belge-taban` = e95bcc03a. Program davranışı DEĞİŞMEZ (sunucu / istemci koduna dokunulmaz).

SÜREN KOŞU: yok (bütün koşular bitti; 03:44 UTC).

## 0. NASIL BOZULUR (işten ÖNCE yazıldı)
1. Sürüm package.json'da 2.5.2, package-lock.json'ın kökünde ya da `packages[""]`'da 2.5.1 kalır → güncelleme paketi karışık sürüm taşır.
2. Kılavuz kapağı güncellenir, dip notu unutulur (ya da tersi) → `test/kilavuz-surum.test.mjs` kırmızı.
3. Kılavuz HTML güncellenir, PDF yeniden üretilmez ya da `client/kilavuz/`'a kopyalanmaz (ders 42) → programdaki PDF eski sürüm / eski metin.
4. CHANGELOG başlığı `## 2.5.2 — …` biçiminde değilse güncelleme paketinin sürüm notu boş çıkar.
5. Kılavuza yazılan kalın / eğik ad programda yoksa (yanlış düğme adı, eski ad) `npm run test:kilavuz-metin` kırmızı.
6. Kılavuza sürüm notu / teknik bilgi ("2.5.2'de…", dosya adı, iç kod) girer → kılavuz kuralına aykırı.
7. Yazım düzeni: kılavuzdaki ekran adlarında küçük harfli sözcük; cümlelerde gereksiz büyük harf.
8. CHANGELOG ya da DEĞİŞİKLİKLER'de 2.5.2'de OLMAYAN özellik anlatılır (Ödeme Hatırlatma, Gider Ödemesi, Gelir Tablosu / Bilanço, 'Kilit Günündeki Cari Bakiyeleri' denetimi) → kullanıcı yanıltılır.
9. Açık soru S-DKSON-1'in konusu (mahsuptan sonra AZALAN Aralık KDV'si) belgeye sızar ("mahsuptan sonra değişen her ay devri durdurur" gibi genel cümle) → kullanıcı kararından önce davranış iddiası.
10. Eski kılavuz cümlesi yenisiyle çelişir: "Banka → POS'ta … bankaya geçişini işleyin" (bekleyen POS artık devri durdurmaz, yeni yıla taşınır); "en eski aydan başlayarak sırayla mahsup edin" (artık Sırayla Mahsup Et düğmesi var).
11. BİLİNEN SINIRLAR'da iş listesi B'nin bu sürüme özgü bir sınırı eksik kalır (ör. MM-2 Dönem Kilidi yönlendirmeleri, UX-1 dar ekran, Fatura Tutarı sütunu, S7B1-B Excel kartı, S-D4A6-2 Ocak fiyatı).
12. PDF üretimi yarıda kalır / resimsiz çıkar (ders 20) → pdf-denetle resim sayısı denetimi.
13. Devri Yenile 'durursa' maddesi (ana oturumun) yanlışlıkla değişir.

## 1. SONUÇ
Sürüm her yerde 2.5.2; CHANGELOG'a kısa 2.5.2 girdisi, `docs/2.5.2-DEGISIKLIKLER.md` (6 bölüm + BİLİNEN SINIRLAR) yazıldı. Kılavuza D'deki önerilerin
eksikleri kısa "nasıl yapılır" cümleleriyle eklendi (Sırayla Mahsup Et, bekleyen POS, geçen yılın faturasına iade, cari silme / türü, geçen yılı düzeltmek, devir
durursa, Dönem Kilidi / Kural Farkı, gruba göre rapor, tarih kutuları, KDV atlanan ay, rapor tarih aralığı, devirle gelen açılış satırları). PDF yeniden üretildi
(51 sayfa) ve denetlendi (39/39); belge / sürüm testleri 146/146, kılavuz ekran metni 1037/1037 (EKRANDA BULUNMAYAN 0). Program koduna dokunulmadı; açık soru
S-DKSON-1'in konusu hiçbir belgeye yazılmadı.

## 2. DEĞİŞEN DOSYALAR
package.json, package-lock.json (kök `version` + `packages[""].version`), CHANGELOG.md, docs/2.5.2-DEGISIKLIKLER.md (yeni),
docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.html, client/kilavuz/DestekOfis-Kullanim-Kilavuzu.pdf, docs/devir/2.5.2-DEVAM/aday-belge-rapor.md,
docs/kanit/2026-12-11/aday-belge-{dar-test,kilavuz-metin,pdf-denetle,pdf-uret}.{json,log}. (docs/kilavuz/*.pdf izlenmiyor — üretim çıktısı.)

## 3. SÜRÜM DENETİMİ (A)
| Dosya | Eski | Yeni |
|---|---|---|
| package.json `version` | 2.5.1 | 2.5.2 |
| package-lock.json kök `version` | 2.5.1 | 2.5.2 |
| package-lock.json `packages[""].version` | 2.5.1 | 2.5.2 |
| Kılavuz kapak (`<p class="sub">Sürüm …`) | 2.5.1 | 2.5.2 |
| Kılavuz dip not (`<p class="foot">DestekOfis …`) | 2.5.1 | 2.5.2 |
| client/kilavuz PDF kapak + dip not | 2.5.1 | 2.5.2 (pdf-denetle: "bulunan: 2.5.2") |
| Sürüm sabitleyen testler | — | DEĞİŞİKLİK GEREKMEDİ: test/ ve tools/ taramasında güncel sürümü sabit yazan test yok; kilavuz-surum, kilavuz-pdf-surum, updater sürümü package.json'dan okur; "2.5.1" geçen satırlar eski sürüm göçü / fikstür / v2.5.1 senaryoları (dokunulmadı). |

## 4. CHANGELOG (B — AYNEN)
```
## 2.5.2 — Yıl Sonu Devri ve Dönem Kilidi

- Yeni: Yıl Sonu Devri — Ön İzleme, devri durduran her nedenin açık Türkçe cümlesi ve yapılacak işi, devir, Devir Raporu (PDF), geçen yılın arşivi, Devri Geri Al ve Devri Yenile; bankaya geçmemiş POS tahsilatları, açık faturalar, taksit ve Excel kartları yeni yıla taşınır, geçen yılın faturasına iade yapılabilir; KDV Mahsup Fişi'nde Sırayla Mahsup Et; Rapor Merkezi'nde Grup Bazında Tahsilat ve Gecikme.
- İyileştirmeler: Dönem Kilidi devirle uyumlu (kilitli dönemde kapanmış tutarlar yerinde kalır, kilitten sonraki iade ve mahsup açık borca ya da avansa gider, iletiler kilidin yerini söyler); devredilen yılın KDV mahsubu yapılmamış ayları devirden önce gösterilir; tahsilat raporlarının toplamı Excel açılışını içerir; tarih kutularına klavyeyle yazım, Rapor Merkezi'nde girilen tarih korunur. Ayrıntı: docs/2.5.2-DEGISIKLIKLER.md.
```

## 5. DEĞİŞİKLİKLER (C) — bölümler ve kaynak
Bölümler: Özet · 1 Yıl Sonu Devri · 2 Devirden sonra yeni yıl · 3 KDV mahsubu ve devir · 4 Dönem Kilidi · 5 Cari ve Raporlar · 6 KDV Özeti · Teslim notu → BİLİNEN SINIRLAR
(DENENEN / DENENMEYEN başlığı KONMADI — ana oturum teslimde ekler).

| İddia | Kaynak (iş listesi `docs/2.5.2-IS-LISTESI.md` satır / kılavuz) |
|---|---|
| Sihirbaz adımları, Devir Raporu, arşiv | Kılavuz 17 "Yıl Sonu Devri" (D5T3 §16); A takvimi |
| Durduran nedenlerin dört alanlı Türkçe cümlesi | CLAUDE.md DEVİR NEDEN DURDU; kılavuz "Ön Denetim" |
| KDV ayı durdurur / önceki yıllar uyarır | C 263 (S-D4A2-1 = A), C 278 (S-D4A8-2 = B + C) |
| Mahsuptan sonra yeni satış girilmiş ay durdurur | C 307 (S-DKD2-2 = A; yalnız örneğindeki yeni satış yazıldı) |
| Devir Denetimi Tutmadı | kta2 rapor §28, d4a6 §22; iletiler.mjs Devir Denetimi iletisi okundu |
| Devri Geri Al | d4c1 §22 = kılavuz |
| Devri Yenile, Bitir durursa oturum açık | d5t2 §18, d4c3, C 331 (S-MS-1 = A) |
| Bağlı tahsilatın altına inen düzeltme durur | C 257 (S-YEN-1 = A); iletiler.mjs "cakisma" iletisi okundu |
| Açık Faturalar devirli = devirsiz, Mahsup Et | C 310 (S-KTAH-1 = A); D 530 (KTA-IADE raporu (a)) |
| Stok kuruşu kuruşuna; faturasızda son gün kart fiyatı | C 265 (S-D4A4-1 = A), C 249 (S-D4B1-1 = A) |
| Hesabı atanmamış banka / POS | C 252 (S-D4B2-1 = A) |
| Bekleyen POS yeni yıla; brüt + ters komisyon | C 287 (S-D4A11-2 = A), C 313 (S-KTAX-1 = A), C 318 (S-KTAPOS-2 = A); ktapos2 §16; apply.mjs yorumları okundu |
| Taşınan POS kaydına iade sınırı | C 317 (S-KTAPOS-1 = B) |
| Geçen yılın faturasına iade | C 308 (S-DKD2-3 = A), ktaiade §21; hof-invoices.js "(Devredilmiş Yıl)" doğrulandı |
| Kilitli / devredilmiş dönemde kartla tahsil edilmiş faturanın POS iadesi ayrı kalem | C 314 (S-KC37-1 = B), C 319 (KS38-1 = A) |
| Geçen yılda hareketi olan cari silinmez, türü değişmez | C 248 (S-D4A1-1 = A), C 302 (KS36-2 = A), C 311 (S-KTAH-2 = A); accounts.mjs doğrulandı |
| Excel kartı Kayıt Tarihi / tahsilat raporu yükleme günü / eski kilitli dönem | C 254 (S-SUR7-1 = A), C 274 (S-SUR7-2 = A), C 289 (S-DKA611-1 = A) |
| Alacak Yaşlandırma devirsiz gibi | C 288 (S-D4A11-3 = A); kılavuz (d4a11 §19) |
| Sırayla Mahsup Et | C 286 (S-D4A11-1 = A), ktb rapor; hof-tax.js doğrulandı |
| Dönem Kilidi: kilitten sonraki bağ / iade / mahsup | C 259 (S-KLDK-2 = A), C 292–295 (S-K4B2-1..4 = A), C 299 (S-K4B3-2 = B), C 304 (S-K4B4-1 = A), C 316 (S-KTA2-1 = B); kilit4b2/4b3/4b4 §16–17 |
| Kural Farkı fişi ve kilidi geri alma | C 258 (S-KLDK-1 = A); kilit4a / 4b1 / 4b2 §16; CLAUDE.md S-DKK4A-1 = A (iletiler kilidin şimdiki yerine göre) |
| Grup Bazında Tahsilat ve Gecikme, Grup / Alt Grup süzgeci | mi2d §15; report-center.mjs, hof-report-center.js doğrulandı |
| Tahsilat toplamı Excel açılışını içerir | C 261 (S-GRT-1 = A), C 264 (S-BKT2-1 = A); bkt3 §1c |
| Tarih kutuları, Rapor Merkezi tarihi korunur | bkt1 rapor (öneri metni), bkt2 §17; CLAUDE.md S-DKBKT3-1 = B |
| KDV Özeti atlanan ay / azalışın yeri | C 247 (S-KDV7-1 = B), kdv7t2 §15 |
| "YOKTUR" cümlesi (Ödeme Hatırlatma, Gider Ödemesi, Gelir Tablosu / Bilanço) | B 138, B 166 |

## 6. BİLİNEN SINIRLAR (kaynak B satırı)
| Belgedeki madde | B satırı / kaynak |
|---|---|
| Sonraki sürümde yok olanlar | 138, 139, 166 |
| 2.5.1'den sürenler + düzelenler | 2.5.1 teslim notu; 170 (S-DKA-1 / -2 → KDV-7 / BKT-1), 148–150, 160, 161, 164 2.5.1 belgesinde |
| Ocak'ta değişen kart fiyatı (ilk devir) | C 275 (S-D4A6-2 = A, uç durum) |
| Önceki yılların mahsupsuz ayları | C 278 (S-D4A8-2 = B) |
| Açık çek / senet, şüpheli, bekleyen POS'un Aralık düzeltmesi Devri Yenile ile yapılamaz | iletiler.mjs "tasinan-kalem" iletisi (koddan okundu) |
| Stok Özeti sütunu; Fatura Tutarı; iki iade belgesi; yalnız iptal faturalı cari | 208, 214, 215 (D-1), 209 |
| Excel kartı ters sıra | 210 (S7B1-B = C; 'Mutabakat kırmızı' kısmı GEÇERSİZ, yazılmadı) |
| Kilit yokken iade kart gösterimi; POS iadesi Kalan notu; fazla ödenmiş fatura iadesi | 203 (S-K4B3-1 = C), 212 (3), C 325 (S-D82-1 = A) |
| Devir Raporu özet kutusu, Kod sütunu, ham yedek adı, Geri Al bandı | 211, 223 (UX-2), 224 (UX-3) |
| Dönem Kilidi yönlendirmeleri | 219 (MM-2), 230 (UX-9) |
| Muhasebe rolü, arşiv defter türü | 221 (MM-4), 220 (MM-3) |
| Görünüm (390 px, Sadece Bakiye metni, Cari Listesi sütunları, şüpheli sütunu, Nereye yolu, evrak, boyutlar, arşiv bandı, 'En çok null Adet') | 222, 226, 227, 228, 229, 231, 232, 233 (UX-1, 5–12), 212 (3) |
| Devir KDV iletisinin adımları | 215 (D-2) |
| KDV PDF '…', Düşülecek Ay notu | 175, 177 |
| Dönem Kilidi kartı, Mutabakat Bilgi, tarih biçimi, Kural Farkı bildirim örtmesi, G3 not | 186, 179 |
| 1899 / 3000 tarih, uygulanmamış aralık PDF, 'Kasa açılışı' | 185, 193, 202 |
| Cari Listesi yavaşlığı (doğrulanmadı) | 216 (S-HIZ-BRL-1 = A) — sayı yazılmadı (hız ayrıntısı yasak) |
| YAZILMAYANLAR | 171–173 (Gider Ödemesi — sonraki sürüm), 181, 182, 184, 197, 204–207 (test / kâhin / araç iç işi ya da arayüzün üretemediği durum), 212 (1)(4) (iç iş) |

## 7. KILAVUZ ÖNERİ TABLOSU (D)
| Öneri (rapor §) | Kılavuz | Not |
|---|---|---|
| birlesik-d §25 (Mahsuptan Sonra Değişen KDV Ayı Var) | EKLENDİ — "Devir durursa:" maddesi | Geri Al'ın en yeniden başlaması ve Yeniden Denetle eklendi (ileti adı koşullu; azalış anılmaz) |
| birlesik-k | GEREKSİZ | ajan da önermiyor |
| bkt1 (tarih kutuları) | EKLENDİ — 3. Ana Ekran "Tarih kutuları:" | |
| bkt2 §17-1 (rapor tarih aralığı) | EKLENDİ — 15. Raporlar TOPLAM paragrafının sonu | |
| bkt2 §17-2 / bkt3 §1c (Grup Özeti Excel açılışı) | VARDI (bkt3 uyguladı) | |
| cik, d4a3, d4a4, d4a13, d4a14, g1, hiz20, se2 | GEREKSİZ | ajanlar önermiyor |
| d4a1 §16 (devredilen yıla kayıt girilemez) | EKLENDİ — "Geçen yılı düzeltmek:" | |
| d4a2 §24 (kilit, Excel satırları atlanır, açılış satırları, cari türü) | KISMEN EKLENDİ — açılış satırları + cari türü | kilit ve Excel atlama koddan doğrulanamadı → eklenmedi (DOĞRULANMADI) |
| d4a5 §23 (atanmamış banka, şüpheli, çek / senet, 590) | GEREKSİZ | davranış bilgisi, kullanıcıdan iş istemiyor; ön denetim ekranda yazar; çek / senet cümlesi doğrulanmadı |
| d4a6 §22 (Devir Denetimi Tutmadı) | EKLENDİ — "Devir durursa:" | |
| d4a6 §22 (Hesabı Atanmamış Banka Bakiyesi Var; banka açılışı elle girilemez) | KISMEN — açılış satırları cümlesi | ileti ekranda ne yapılacağını yazar |
| d4a7 §25, d4a8 §22, d4a9 §17, d4a10 §19 (KDV ayları) | EKLENDİ — "Devirden önce" KDV maddesi (ktb sürümüyle; önceki yıllar uyarır) | eski "en eski aydan" cümlesinin yerine |
| d4a11 §19 (yaşlandırma, POS) | VARDI / EKLENDİ (POS ktapos2 ile) | |
| d4b1 §18, d4b2 §19 (yedek, kopya, 001) | VARDI — "Onay" maddesi (yedek alır, 001 yeniden başlar) | "Devir Yedekleri" yolu eklenmedi (yer var, kısa tutuldu) |
| d4c1 §22 (Geri Al) | VARDI | |
| d4c2 §23, d5t2 §18 (Devri Yenile) | VARDI | d5t2 "001 devri yenilenemez" cümlesi d4c3 ile eskidi |
| d4c3 §13 (001 yeniden başlar) | VARDI | |
| d4c4 §35 (Kesildi iletisi; KDV mahsubu; Sıfırla kilit) | KISMEN — KDV mahsubu "Geçen yılı düzeltmek"te | Kesildi iletisi ekranda yazar; Sıfırla cümlesi doğrulanmadı |
| d5 §13, d5t3 §16 | VARDI | |
| kdv7 §15 / kdv7t2 §15 | EKLENDİ (kdv7t2) — 13. Fatura → KDV Özeti | |
| kilit3 §15 (kilit erken alınınca; plan dışı kısım) | EKLENMEDİ | koddan doğrulanmadı; ikinci cümlenin özü Dönem kilidi maddesindeki "artan kısım … en önce gelen açık borca" ile karşılandı |
| kilit4a §16, kilit4b1 §16, kilit4b2 §16 (Kural Farkı) | EKLENDİ — Kural Farkı Düzeltme maddesi | |
| kilit4b2 §16-2, kilit4b3 §16, kilit4b4 §17 | EKLENDİ — Dönem kilidi maddesi | |
| kta-hazir §16, kta2 §28 (cari) | EKLENDİ — "Geçen yılda hareketi olan cari:" | |
| kta2 §28 (Devir Denetimi Tutmadı → destek) | EKLENDİ — "Devir durursa:" | |
| kta-x §26 / ktapos §24 / ktapos2 §16 (POS) | EKLENDİ — "Devirden önce" POS maddesi (ktapos2 sürümü) | |
| ktaiade §21 | EKLENDİ — "Geçen yılın faturasına iade:" | |
| ktb | EKLENDİ — "Devirden önce" KDV maddesi | |
| mi2d §15 | EKLENDİ — 15. Raporlar | |
| son-mm1 (Bitir durursa) | DOKUNULMADI (görev metni gereği) | |
Madde başları (Tarih kutuları, Gruba göre…, Geçen yılın faturasına iade, Geçen yılda hareketi olan cari, Geçen yılı düzeltmek, Devir durursa) DÜZ YAZI —
kalın yazılınca metin denetimi bunları ekran adı sanıyor; denetimin istisna listesi izinli yolum değil (BAŞ MİMAR KARARI GEREKİYOR 2).

## 8. PDF VE TESTLER (E)
PDF: 51 sayfa (önceki 50), sha256 1ec4a78532c3c33e91da9e8e1bbbebe0bb40048c0383874e278f809ef285955e (docs/kilavuz ile client/kilavuz aynı).
| Koşu (commit c353abc) | Sonuç |
|---|---|
| aday-belge-pdf-uret | çıkış 0; "BELİRSİZ (özet satırı tanınmadı)" — üretici test değil, özet satırı basmaz |
| aday-belge-pdf-denetle | GEÇTİ 39/39 |
| aday-belge-dar-test (15 dosya: banka-220-kredi-karti-metin, banka-bakiye-ileri-tarihli, bkt3-cari-listesi-tahsilat-acilis-252, disa-aktarim-dugmeleri, gorunen-adres-247, kanit-araci, kilavuz-metin-denetle, kilavuz-pdf-surum, kilavuz-surum, mobil-karekod-248, updater, yazim-duzeni, static, ci-kapi-listesi, platform-tasinabilirlik) | GEÇTİ 146/146, 0 iptal, 0 atlanan |
| aday-belge-kilavuz-metin (`npm run test:kilavuz-metin`) | GEÇTİ 1037/1037; EKRANDA BULUNMAYAN 0 |
Son commit (2a6955236) yalnız docs/2.5.2-DEGISIKLIKLER.md — bu dosyayı okuyan test yok (tarandı).

## 9. KULLANICIYA SORULMALI
Yok.

## 10. BAŞ MİMAR KARARI GEREKİYOR
1. S-DKSON-1 yanıtlanınca: A seçilirse DEĞİŞİKLİKLER §1 "Ön denetimin durdurduğu başlıca durumlar" satırına mahsuptan sonra azalan ay da eklenmeli; B / C ise
   BİLİNEN SINIRLAR'a. Şu an belgede yalnız "Aralık tarihli yeni satış" örneği var.
2. Kılavuzdaki yeni madde başları düz yazı; kalın istenirse `docs/kilavuz/metin-denetle.mjs` NOT_LABEL listesine altı ad eklenmeli (izinli yolum değil).
3. Çalışma ağacında `node_modules` ana deponun node_modules'üne bağ (izlenmeyen; commit'e girmedi) — bu ağaçta `npm ci` koşulmamalı (ders 29).

## 11. DOĞRULANMADI
- Kılavuza EKLENMEYEN üç öneri koddan doğrulanamadı: devir gününden geriye Dönem Kilidi reddi ve Şirket Verisini Sıfırla'nın kilidi devir gününe indirmesi (d4a2 / d4c4),
  Excel'den yüklemede devredilen yıla düşen çek / taksit satırlarının atlanması (d4a2), faturası geçen yılda kalan çek / senedin silinememesi (d4a5), kilit3'ün iki cümlesi.
- S-D4A2345-1 = A (devirden sonra Cari Mizanı'nın Devir sütunu) kodlandı mı okunmadı → DEĞİŞİKLİKLER'e YAZILMADI.
- DEĞİŞİKLİKLER'deki karar dayanaklı satırların çoğu iş listesi kararlarına ve ajan raporlarına dayanır; koddan ayrıca doğrulananlar §5'te "doğrulandı" diye işaretli.
- Kılavuz ekranları yeni sürümle görsel olarak açılıp bakılmadı (yalnız metin / ekran adı denetimi).

## 12. SONRAKİ SÜRÜME
- Kılavuz madde başlarının kalın yazılabilmesi için metin denetimine "madde başı" istisnası (BAŞ MİMAR 2).

## 13. COMMIT'LER (taban e95bcc03a)
09bc0037f sürüm 2.5.2 + rapor taslağı · ae0f45af1 kılavuz D önerileri · 63b8a7913 madde başları düz yazı · afe3c36bf CHANGELOG · 6df852825 CHANGELOG KDV cümlesi ·
65b4f2024 DEĞİŞİKLİKLER · 38191de4c PDF · 25c952a7b Kanıt · 1f23a4c75 kılavuz açılış satırı cümlesi · c353abcf8 PDF yeniden · 3090991ce Kanıt (son) · 2a6955236 DEĞİŞİKLİKLER KDV cümlesi · (bu rapor commit'i)
