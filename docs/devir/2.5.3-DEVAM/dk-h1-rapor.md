# DAR KONTROL H1 — rapor (2.5.3; fark t253-d3c..t253-h1, d715b3cf2)

## Sonuç (üç cümle)
H1 farkı kararlara uyuyor: grubun her türü arasında her yönde (Diğer İşlem ve Planlı İşlem formu, 24 geçiş) hesap kutusu yeni türün varsayılanına dönüyor, Düzelt 8 farklı hesapta kaydın kendi hesabıyla açılıp dokunmadan kaydedilince aynı hesabı yazıyor, kira 9.000 ekrandan B 659'a gidiyor (eski kodda 653), kutu ve ipucu Gelişmiş Seçenekler'in dışında ve sunucu / eski kayıt değişmiyor. YÜKSEK bulgu YOK; ORTA iki bulgu var ve ikisi de GERİLEME DEĞİL, önceden var: (1) Banka Ayarları'nda varsayılan aynı sekmede değiştirilince form eski varsayılanı kurar ve kayıt oraya gider (istemci önbelleği), (2) v2.5.2'nin hatalı ekranıyla kaydedilmiş AYLIK planlı Diğer Gider, düzeltmeden sonra her Gerçekleştir'de 653'e yazmaya devam ediyor ve Gerçekleştir formu hesabı göstermiyor (S-MMI-H1'in plan tarafı — KULLANICIYA SORULMALI). DÜŞÜK: 210-temel gevşetmesi İşlem Türü seçeneklerini de denetim dışı bırakıyor; yeni senaryo CI'de yok.

Ortam: Yük 1,1–4,7 / 4 çekirdek, bellek boş ~14 GB, disk boş 19–27 GB (koşular `yuk-kilit.sh` ile; Killed / 75 yok).

## Bulgular

### H1-DK-1 — ORTA — Banka Ayarları → Hesap Eşlemeleri'nde Diğer Gider / Diğer Gelir varsayılanı AYNI SEKMEDE değiştirilince + Diğer İşlem eski varsayılanı kurar; kayıt deftere o hesapla gider
- Madde: KAPSAM (1) — D BM-253-H1-0 (c) "Banka Ayarları'nda değiştirilmişse ayardaki"; NE ARA (a), (g).
- Dosya:satır: `client/assets/hof-bank.js` 1492–1498 (`voucherMeta` modül önbelleği `metaCache`), 747–758 (`saveSettings` önbelleği boşaltmaz), ~778 (`resetSettings` aynı), 2164 (H1: tür değişiminde değer `meta.defaults`'tan), 2368 / 3382 (önbellek yalnız banka yazımında ve BAŞKA kullanıcının canlı değişikliğinde boşalır — sunucu yayını `except: user.id`).
- Betik: `docs/kanit/2026-12-12/dk-h1/dar-h1.mjs` BOLUM=A (ekrandan: form bir kez açılır → Ayarlar → Gelişmiş Ayarları Göster → Diğer Gider 770, Diğer Gelir 642 → Ayarları Kaydet → + Diğer İşlem).
- Çıktı (yeni kod, `yeni-A-X.txt`): sunucuda ayar 770 / 642; formda Gelir kutusu **649** (beklenen 642), Gider kutusu **659** (beklenen 770); defter **BNK-2026-000006 B 659 4.321,00** (gövde gl=659). Bir banka yazımından sonra açılan formda 770. Aynı kullanıcının ikinci sekmesinden ayar değişince de aynı (`yeni-diger2.txt` [W]/[M]: ayar 653 iken kutu 659).
- Ekran: `docs/kanit/2026-12-12/dk-h1/ekran-yeni/ayardan-sonra-diger-gider.png`, `ayar-kaydedildi.png`.
- Eski kodda (t253-d3c, `eski-hepsi.txt` [A]): Gelir 649, Gider **653**, defter 653 — önbellek sorunu ÖNCEDEN VAR (hof-bank.js t253-taban..t253-d3c arasında değişmedi → v2.5.2'de de var); H1 yeni bir yol açmadı ama "ayardaki" kuralı bu yolda karşılanmıyor. Etki: kutu artık görünür (kullanıcı 659'u görür, değiştirebilir); kayıt kendiliğinden düzelmez. Dar: ayar değişikliği ile o sekmedeki ilk banka yazımı / sayfa yenilemesi arası.
- En küçük düzeltme: `saveSettings` ve `resetSettings` başarıyla dönünce `metaCache = null` (gerekirse `choicesCache = null`); aynı kullanıcının öbür sekmeleri için canlı yayında `settings: true` iken kendi kullanıcıya da önbellek boşaltma (ya da formu açarken `voucherMeta(true)`). Kalıcı test: ayarı EKRANDAN değiştir → yenilemeden + Diğer İşlem → Gelir 642 / Gider 770, defter 770 (yeni senaryonun E adımı `page.reload` yaptığı için bu yolu görmüyor). Komşu (görünüm, DÜŞÜK): Masraf / Faiz formunun Gelişmiş notu da aynı önbellekten ("Hesap: 770 …") — sunucu ayardaki hesabı yazar, not eski kalır.

### H1-DK-2 — ORTA — KULLANICIYA SORULMALI — Eski hatalı ekranla kaydedilmiş AYLIK planlı Diğer Gider, düzeltmeden sonra her Gerçekleştir'de 653'e yazar; Gerçekleştir formu hesabı göstermez
- Madde: KAPSAM (5) / (1) komşusu (Planlı İşlem → Gerçekleştir); S-MMI-H1'in kapsamadığı yol (S-MMI-H1 "ESKİ kayıtlar"ı soruyor; bu ise düzeltmeden SONRA tarihli YENİ defter kaydı üretiyor).
- Betik: `docs/kanit/2026-12-12/dk-h1/eski-veri.mjs` — FAZ=1 v2.5.2'nin GERÇEK koduyla (t253-taban, `git worktree`) ekrandan Planlı İşlem: Diğer Gelir → Diğer Gider, Tekrar Aylık, 2.500 → plan yükü **gl=653** (`eski-veri-faz1.txt`); FAZ=2 aynı veri klasörünün KOPYASI yeni kodla: Hareketler → Planlı İşlemler → Gerçekleştir.
- Çıktı (`eski-veri-faz2.txt`): Gerçekleştir formu metni "Ziraat Bankası · Ana TL Hesabı · ₺2.500,00 · planlı tarih 19.03.2026 … İşlem Tarihi * Tutar * Açıklama" — hesap YOK; defter **BNK-2026-000006 2026-03-19 B 653 2.500,00**; plan sonraki **2026-04-19, yük gl=653** (her ay yeniden 653). Ekran: `ekran-yeni/eski-plan-gerceklestir.png`.
- Kök neden: plan yükü kayıt anındaki hesabı saklar (sunucu, doğru); plan düzenleme yolu yok; Gerçekleştir formu (`hof-bank.js` `planRunForm` ~2413) hesabı göstermez — MM-İ Konu 6 (d)(2) "kullanıcı hangi hesaba yazıldığını görmüyor" gerekçesi bu yolda sürüyor. Hatalı plan ancak klavyeyle (Masraf'tan ok tuşlarıyla Diğer Gelir'den geçerek) ya da önce Diğer Gelir seçilerek oluşur (eski kodda fare ile Masraf → Diğer Gider doğrudan 659 — `eski-hepsi.txt` [T]).
- Eski kodda: aynı (653). GERİLEME DEĞİL.
- KULLANICIYA SORULMALI (ders 43 — geçmiş veriden doğan yeni defter kaydı; ÖZ ELEŞTİRİ (4) — yeni görünüm):
  - A (öneri): plan yükleri değişmez; Gerçekleştir formunun girişine planın hesabı yazılır ("Hesap: 653 · Komisyon Giderleri") + S-MMI-H1'in sürüm notu cümlesine "planlı işlemler" eklenir (kullanıcı yanlışsa planı Sil + yeniden planlar). Bedel: tek istemci satırı + bir test adımı.
  - B: Diğer Gider planlarının 653 yükü 659'a taşınır (göç; bilinçli 653 planları da taşınır).
  - C: Uç durum böyle kalsın (BİLİNEN SINIR) — yalnız sürüm notu cümlesi.

### H1-DK-3 — DÜŞÜK — `senaryo-banka-210-temel` adım 4 gevşetmesi İşlem Türü seçeneklerini de denetim dışı bırakıyor (H1-b)
- Dosya:satır: `test/e2e/senaryo-banka-210-temel.mjs` 501–513: seçilmemiş seçenekler YALNIZ hesap kutusundan değil BÜTÜN `select`'lerden siliniyor.
- Betik: `dar-h1.mjs` BOLUM=F. Çıktı (`yeni-diger2.txt` [F]): eski süzgeç (innerText) metninde "Diğer Gider, Kart Borcu Ödemesi, Kredi Kullanımı, Kredi Geri Ödemesi" (İşlem Türü seçenekleri) ve ikinci banka hesabı vardı; yeni süzgeçte YOK. Yani ileride Standart'ta Diğer İşlem türlerine ertelenen bir ad (Avans, Kambiyo, Elle Banka Fişi, Ekstre) girerse bu adım görmez (Planlı İşlem adımı yalnız /Döviz|Değerleme|POS|Tahsile/ arar). Seçili değer hâlâ sayılıyor; Standart'ta 646 / 656 kendiliğinden seçili gelmiyor (varsayılan 649 / 659; 646 yalnız kullanıcı ayarda seçerse).
- En küçük düzeltme: seçenek silmeyi `select[name="gl"]` ile sınırla. Programı etkilemez → prensip §4: aynı turda düzeltilebilir ya da SONRAKİ SÜRÜME.

### H1-DK-4 — DÜŞÜK (süreç) — yeni `test/e2e/senaryo-banka-h1-253.mjs` CI'de ve package.json'da yok
- `grep h1-253 .github/workflows/*.yml package.json` boş → kalıcı koruma yalnız elle koşuda (ders 8); ci-kapi-listesi testi geçiyor. Ana oturumun kararı (ci.yml + kapı listesine ekleme ya da CI dışı listesine yazma).

## NE ARA maddeleri
- (a) TÜR DEĞİŞİMİ — denendi: `dar-h1.mjs` T (Diğer İşlem 8 + Planlı İşlem 16 geçiş, elle 646 / 770 seçiliyken de; gidiş-dönüş elle 780 → 659 defter; Planlı Gelir → Masraf → Gider plan yükü 659) yeni 27/27; eski 7 aykırı (653 / 642). Ayar değişimi: H1-DK-1. Ayarda pasif / liste dışı hesap: sunucu 400 (`bank-gl-forbidden`, [M]) → oluşmaz.
- (b) İŞLEMİ DÜZELT — denendi: D (653, 656, 659, 770, 780, 642, 646, 649; dokunmadan Düzelt ve Kaydet) yeni 8/8 aynı hesap (veri tabanı); eski 6 aykırı (varsayılana döner — H1 bunu düzeltti). Düzelt'te tür seçicisi devre dışı (kod 2006) → tür değiştirme yolu yok. Kaydın hesabı listede yok: beyaz liste 2.1.0'dan beri aynı, sunucu liste dışını reddeder, Elle Banka Fişi kapalı (409 `bank-manual-off`, ertelenen özellik) → ulaşılamaz (DOĞRULANMADI başlığına).
- (c) GÖRÜNÜM — denendi: V (1360 açık / koyu, 390 açık / koyu): kutu `details` dışında; ipucu AYNEN "Kira, elektrik gibi genel giderlerde 770 seçin", yalnız Diğer Gider'de (Gelir ve Düzelt-Gelir'de gizli); kutu ↔ Tutar / Açıklama: DM Sans 14px, 44 px, 1px çerçeve, 10px köşe — aynı; 390'da yatay kaydırma yok (docW 390); ekran okuyucu: combobox "Gider Hesabı Kira, elektrik gibi …" (ipucu adın içinde — uygulamanın yardım metinli bütün alanlarındaki ortak düzen). Uygulamada koyu tema yok (renkler aynı). Ekran görüntüleri `ekran-yeni/masaustu-acik.png`, `telefon-390.png` bakıldı. Yazım düzeni + kaynak tarayıcılar: `node --test test/yazim-duzeni… lisans-servisi-izolasyonu… platform-tasinabilirlik… ci-kapi-listesi` 26/26.
- (d) KASA — denendi (kod okuma `hof-workspace.js` 495–540 + yeni senaryonun K adımının eski koddaki çıktısı): Kasa formunda tür ve hesap seçicisi yok → hata yolu yok; 'yok' doğru (H1-e).
- (e) SUNUCU VE ESKİ KAYIT — denendi: `git diff t253-d3c..t253-h1 -- server tools package.json` boş; `eski-veri.mjs`: v2.5.2 koduyla üretilen 4 kayıt (653 / 770 / 646 API + 653 ekran kirası) yeni kodla 5 İşlem Kartı açılınca satırlar ve mizan AYNI; Düzelt 653 açılır. Plan yolu: H1-DK-2.
- (f) DEFTER — denendi: K: yeni kodda kira 9.000 (19.03) → B 659 9.000; Gelir Tablosu G grubu 659 900000; eski kodda B 653 9.000, Gelir Tablosu G'de 653 "Komisyon Giderleri" satırı. Diğer Gelir varsayılan B 102 / A 649 (B).
- (g) KLAVYE VE YARIŞ — denendi: Tab sırası … Tutar → Gider Hesabı → Açıklama; Tutar'dan Tab + ArrowDown → 770; hızlı art arda klavye (12 ok tuşu, beklemesiz) → Diğer Gider 659 (eski kodda 770!); iki sekme aynı anda (780 / 649 doğru); form açıkken ayar değişimi → H1-DK-1.
- (h) TESTLER — denendi: `senaryo-banka-h1-253` eski kopyada 27 geçti / 20 kaldı, kırmızılar beklenen nedenle (kutu görünmez, 653 / 642, Düzelt varsayılana döner; `eski-senaryo-h1-253.txt`); ders 59 — A/B/E/G beklenenleri yanlış yollarda farklı (C'nin ayırt edemediği senaryonun kendi yorumunda yazılı); E adımı `page.reload` yaptığı için H1-DK-1 yolunu görmüyor; 210-temel → H1-DK-3. Yeni kodda senaryonun tamamı koşulmadı (ana oturumda).
- (i) KOMŞULAR — denendi: `grep voucherForm(` → fee, interest, other, transfer, card_payment / interest_out / loan_draw (hesap detayından), plan, correct, komut paleti; N: Masraf, Faiz Geliri / Gideri, Transfer formunda kutu görünmez, Gelişmiş notu dolu; gövde yalnız Diğer Gelir / Gider'de `gl` taşır (onSubmit değişmedi).
- (j) YETKİ VE ROL — denendi: R: Muhasebe rolü Diğer Gider 659; Düzelt 780 açılır, dokunmadan 780 yazar (eski kodda 653 / 659). Yetkisiz (personel) eski ile aynı; voucherForm yetki kapısı farkta değişmedi.
- Genel: iki kişi aynı anda (W); eski sürüm verisi (e); gün / ay / yıl dönümü ve saat dilimi DENENMEDİ (hesap kuralı tarih okumuyor — kod 2157–2168).

## BAŞ MİMAR YORUMLARI
- (H1-a) UYUYOR: tür değişiminde ayardaki varsayılan; ilk kurulumda kaydın hesabı (listede varsa); aynı türde elle seçim korunur; ipucu yalnız Diğer Gider. "Listede yok" durumu bugünkü verilerle oluşmuyor (sunucu liste dışını reddeder, beyaz liste değişmedi, Elle Banka Fişi kapalı); oluşsaydı Düzelt sessizce varsayılana döner (kod 2165) — DOĞRULANMADI. Ancak "ayardaki" kuralının önbellek yüzünden kaçtığı yol var: H1-DK-1.
- (H1-b) KISMEN: seçili değer hâlâ denetleniyor, 646 / 656 Standart'ta kendiliğinden seçili gelmiyor; ama gevşetme gereğinden geniş (İşlem Türü seçenekleri de çıktı) — H1-DK-3.
- (H1-c) UYUYOR: gövde anahtarları eski ve yeni kodda aynı (accountId, amount, date, description, gl, reference, type); aynı açık 770 seçimiyle defter satırları aynı (B 770 / A 102, tutar, tarih); fark yalnız `gl` değerinde (doğru yönde).
- (H1-d) UYUYOR: tür değişiminde 0 API isteği (yeni ve eski); form açılışında `GET /choices` (eski kodda da var).
- (H1-e) UYUYOR: Kasa'da hata yolu yok.

## DOĞRULANMADI
- Kaydın hesabı açılır listede olmayan Düzelt (H1-a): bugünkü kodla üretilemedi (yukarıda neden).

## DENENMEYEN
- Saat dilimi (TZ=UTC / Europe/Istanbul) ve ay / yıl dönümü: hesap kuralı tarihe bağlı değil.
- Yeni senaryonun ve değişen 210 / 210-temel'in yeni kodda tam koşusu, tam `npm test`, mutabakat / güvenilirlik (ana oturum / CI).
- Hesap detayından açılan Kart Borcu / Kredi formları ayrıca açılmadı (aynı form; türler T'de sınandı).
- Yarıda kesilme: istemci-yalnız fark, sunucu yazımı değişmedi.

## SONRAKİ SÜRÜME
- Yardım metinli açılır listelerde ekran okuyucu adı ipucunu da içeriyor (ortak `HOF.fieldHtml` düzeni; `aria-describedby` yalnız onay kutusunda) — uygulama geneli, H1'e özgü değil.
- H1-DK-3 ve H1-DK-4 aynı turda düzeltilmezse buraya.

## Okunan dosyalar (bağımsızlık denetimi)
CLAUDE.md (sistem iletisiyle), docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md, bu görev metni (dk-h1-istem.txt); fark: client/assets/hof-bank.js (1890–2260, 1492–1498, 745–780, 2360–2432, 2525–2605, 3374–3386), test/e2e/senaryo-banka-h1-253.mjs (tamamı), test/e2e/senaryo-banka-210-temel.mjs (94–107, 470–560), test/e2e/senaryo-banka-210.mjs (farkı); komşular: client/assets/hof-core.js (1600–1700), client/assets/hof-workspace.js (495–540), server/lib/bank/vouchers.mjs (170–240, 612–660, 1005–1030), server/lib/bank/voucher.mjs (17–45), server/lib/bank/movements.mjs (240–280, 410–430), server/lib/bank/settings.mjs (140–190), server/routes/bank.mjs (56, 115–130), server/lib/permissions.mjs (bank satırları), test/helpers.mjs (178–260), .github/workflows/ci.yml (grep). docs/BANKA-MODULU-PLAN.md yalnız tarama ile (satır 352 "Diğer Gelir / Diğer Gider … 102 ↔ 649; 659 ↔ 102", satır 1395 Hesap Eşlemeleri / §3.11 beyaz listesi); kural kitabı ayrıca açılmadı (K-12 / KG-22 / F-7 metni görev metninde AYNEN). docs/devir/2.5.3-DEVAM'daki öbür dosyalar, iş listeleri, KAYIT, öbür kanıt klasörleri ve yedek dalları AÇILMADI.
