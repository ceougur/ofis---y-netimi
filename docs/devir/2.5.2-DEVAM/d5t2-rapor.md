# 2.5.2 D5 TUR 2 — rapor (Devri Yenile ekranı + düzeltme oturumu + D5 TUR 1 kalanları)

Taban `t252-d5t2-taban` (85b8a017f). Dal: `claude/ajan-252-d5t2`. YALNIZ istemci + testler (sunucuya yazılmadı). Tasarım ve NASIL BOZULUR: `d5t2-tasarim.md` (koddan önce, 6d61594e5).
SÜREN KOŞU: (bölüm bölüm dolduruldu; son durum en altta 'DURUM' satırında).

## 1. Değişen gözlenebilir davranışlar (önce → sonra)

| # | Ekran | Önce (taban) | Sonra |
|---|---|---|---|
| 1 | Yönetim › Yıl Sonu Devri › Durum | Son arşiv satırında yalnız Doğrula / Arşivi Aç | + **Devri Yenile** (Doğrula ile aynı görünüm — ders 57) ve **Devir Raporu** düğmeleri. 001'de Devri Yenile PASİF + altında sunucunun cümlesi: "Devri Yenile: İlk şirketin (001) devri yenilenmek istendi. İlk şirketin dosyası programın ortak dosyasıdır; …" |
| 2 | Devri Yenile penceresi | yok | Sunucunun uyarısı AYNEN ("Bu yılın beyannamesi verildiyse … Mali müşavirinizle görüşün."), Gerekçe (≥ 3 harf), "Uyarıyı okudum; devri yenilemek istiyorum" kutusu; pasif Başlat'ın nedeni görünür yazı ("Gerekçe en az 3 harf olmalı." → "Uyarıyı okuyup onay kutusunu işaretleyin."). 30.04.(K+1)'den sonra sunucunun ikinci onay cümlesi ("2026 yılının yıllık beyan dönemi geçti (30.04.2027 sonrası). …") + "Beyan dönemi geçti; düzeltmeyi yine de onaylıyorum" kutusu |
| 3 | Yıl Sonu Devri › Düzeltme Oturumu paneli | yok | "Oturum 05.01.2027 12:00'ye kadar açık kalır; …" + Düzeltme Ekranlarını Aç / Bitir / Vazgeç; Bitir sürerken aşama adıyla; bitince "Devir Yenilendi" + kalıcı Devir Raporu + "Önceki Raporlar: 1 rapor"; Vazgeç → "Düzeltmeden Vazgeçildi … Şirketin verisi değişmedi." |
| 4 | Ana sayfa — düzeltme oturumu kipi (`?hofCompany&hofArchive&yenile`) | yok | Üstte şerit "Devir Düzeltme Oturumu · 2026 Arşivi · 002 · Yenile Şirketi · 05.01.2027 12:00'ye kadar · Bitir · Vazgeç"; istekler oturuma gider (canlı borç 700 kalır, oturumda 900); izinsiz yazma → "Bu İşlem Oturumda Yapılamaz" penceresi, sunucunun cümlesi AYNEN; '+ Sayfa' yok |
| 5 | Devir Raporu (sonuç ve Durum'dan) | Ön izlemeye bağlı; sayfa yenilenince kayboluyordu (D5 TUR 1 bulgusu) | Kalıcı uçtan (`/api/admin/devir/rapor`); sayfa yenilense de yerinde; PDF / Excel; Yenile'den sonra yenilemenin raporu (yedek adı farklı), önceki rapor sayısı |
| 6 | Çalışma yılı › Kapatılacak Fatura seçicisi (tahsilat / ödeme) | Devredilmiş yılın açık faturası yok | "Arşiv 2026 · FIS2026000000002 · 20.12.2026 · Kalan ₺600,00" satırları (sunucunun `devirKalemleri`); seçilen kaleme bağlanır (otomatik dağıtıma bırakılmaz) |
| 7 | Çek / senet kartı — Bankada Tahsilde | Yeni yılın devir fiş no'su | "Ziraat Bankası · Tahsil Hesabı · 10.12.2026 · Arşiv 2026 · BNK-2026-000005" (eski yılın fişi) |
| 8 | KDV Özeti (Rapor Merkezi) | Arşiv notu yok | Dönem arşivdeyse D5 TUR 1'in ortak notu ("Bu dönemin hareketleri 2026 arşivinde: 2026 yılı 31.12.2026 tarihinde devredildi" + Arşivi Aç); Bu Ay (Ocak 2027) not yok |
| 9 | Banka › Hareketler, Kasa | Not yok | Dönem arşive düşerse aynı ortak not |
| 10 | Arşiv şeridi | "Son İşlem Tarihi …" | + "Devir Yenilendi 05.01.2027 10:00"; yönetici olmayan da görür (arsiv-bilgi) |
| 11 | Şirket seçici (yönetici olmayan) | Arşiv satırı yok | "001 · Firma · 2026 (Arşiv)" satırları (arsiv-bilgi) |
| 12 | Arşivi Aç | Pencerenin o anki seçimine bağlı (başka pencere 001'e geçince 001'in arşivi açılıyordu) | Adres şirketi taşır (`/?arsiv=2026&sirket=<id>`); seçim değişmez |
| 13 | Yedekler › Devir Yedekleri | Ham klasör adı | "Devir Öncesi Yedek · 2026 · 05.12.2026 06:00 · Ofis yöneticisi" (sunucunun `title`) |
| 14 | Devri Geri Al penceresi | Dönülecek yedeğin ham adı | Başlığıyla; yenilenmiş devirde "Bu devir 05.01.2027 10:00 tarihinde yenilendi. Geri alınca şirket ilk devirden önceki yedeğe döner; yenilemede yapılan düzeltmeler de geri alınır." |
| 15 | Devir sihirbazı Ön Denetim / Onay (C1) | Denetle durduğunda İleri açık kalabiliyordu | İleri ve Devri Başlat PASİF + "Denetle durdu; nedeni yukarıda. Düzeltip Denetle'ye yeniden basın." |
| 16 | Şirket Verisini Sıfırla (F) | Devirli dosyada da "Dönem kilidi (04.01.2027) kaldırıldı." (yanlış — kilit devir tabanına iniyordu) | Giriş: "Dönem kilidi devir tabanına (31.12.2026) iner; ondan sonraki kilit kaldırılır"; ileti: "Dönem kilidi 31.12.2026'ya (devir tabanı) indirildi."; kilit değişmediyse kilit cümlesi yok; devirsizde eski cümle AYNEN |
| 17 | Nereye `whatsapp:batches` | Yalnız bildirim | WhatsApp penceresi açılır, Gönderimler'e basılır |
| 18 | Nereye 'Şüpheli Alacaklar' (accounts:doubtful) | Cari listesi | Cari kartının şüpheli bölümüne iner |
| 19 | Arşiv kipinde '+ Sayfa' | Görünüyordu | Arşivde ve oturumda gizli; çalışma yılında aynen |

Devirsiz dosyada: hiçbir ekranın DOM'u değişmez (§9 tablosu), istekler eskisinin alt kümesi (yalnız yönetici olmayan +1 arsiv-bilgi).

## 2. Değişen dosyalar

İstemci: `client/assets/hof-devir.js` (+558: Yenile penceresi, oturum paneli, şerit, kalıcı rapor, çakışma tablosu, C1, F cümlesi, yönelme eki, Nereye), `hof-devir.css`, `hof-core.js` (oturum kipi), `hof-boot.js`,
`hof-companies.js` (arsiv-bilgi), `hof-workspace.js` (Kasa notu + adres şirketi), `hof-bank.js` (not), `hof-invoices.js` (devir kalemi satırları), `hof-accounts.js` (seçiciye ekleme — BAŞ MİMAR KARARI §14),
`hof-report-center.js` (KDV Özeti notu — BAŞ MİMAR KARARI §14), `hof-cheques.js`, `hof-devir-yedekleri.js`, `hof-sessions.js`, `admin.js` (F).
Test: `test/devir-d5t2-saf.test.mjs` (92), `test/e2e/senaryo-d5t2-yenile.mjs` (72), `test/e2e/senaryo-d5t2-devirsiz.mjs` (23), `test/e2e/senaryo-d5t2-v251.mjs` (24). Belge: `d5t2-tasarim.md`, bu rapor.

## 3. EKRAN TABLOSU

Ekran görüntüleri (bakıldı = açılıp okundu): `$S/d5t2/ekran-ist/` (yenile, IST), `ekran-ny/` (NY), `ekran-v251-ist/`, `ekran-v251-ny/`, `ekran-devirsiz-ny/`; kopyası `docs/kanit/2026-12-05/d5t2/ekran/` (§17). `$S` = `/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad`.

| Ekran / adım | Durum | Görüntü | Bakıldı | DERS 57 (hesaplanmış stil, e2e) | Klavye |
|---|---|---|---|---|---|
| Durum (002): Devri Yenile + Devir Raporu | GEÇTİ | 01-durum-002 | evet | Devri Yenile ↔ Doğrula, Devir Raporu ↔ Doğrula: yazı ailesi / punto / yükseklik / köşe aynı | — |
| Kalıcı Devir Raporu (ekran = API 82 satır; PDF 200) | GEÇTİ | 02-kalici-rapor | evet | — | — |
| Devri Yenile penceresi (uyarı, gerekçe, kutu) | GEÇTİ | 03-yenile-pencere | evet | (pencere düğmeleri ortak bileşen) | gerekçe insan hızında; Shift+Tab → kutu, Boşluk ile işaret |
| Oturum paneli (son an cümlesi) | GEÇTİ | 04-oturum-acik | evet | — | — |
| Oturum şeridi + ana sayfa ('+ Sayfa' yok) | GEÇTİ | 05-oturum-serit | evet | Bitir ↔ Vazgeç aynı | — |
| Oturumda cari kartı borç düzeltme 700 → 900 | GEÇTİ (veri tabanında oturum 900, canlı 700) | 05 | evet | — | tutar üçlü tıklama + yazma, Enter ile kayıt |
| Oturumda izinsiz yazma penceresi | GEÇTİ | 06-oturum-izinsiz | evet | — | Esc kapatır |
| Bitir (şeritten) → Devir Yenilendi + rapor | GEÇTİ | 07-yenilendi | evet | — | — |
| Arşivi Aç (öbür pencerede seçim 001) | GEÇTİ | 08-arsiv-serit | evet | — | — |
| Çek kartı künyesi | GEÇTİ | 09-cek-kunye | evet | — | Esc |
| Cari Tahsilat seçicisi (iki devir kalemi) | GEÇTİ | 10-secici | evet | (açılır liste aynı bileşen; yalnız seçenek metni) | tutar klavyeyle |
| KDV Özeti Geçen Ay / Bu Ay | GEÇTİ | 11-kdv-not, 11b-kdv-bu-ay | evet | not kutusu D5 TUR 1'in ortak bileşeni | — |
| İkinci Yenile + Vazgeç | GEÇTİ | 12-vazgec | evet | — | — |
| İkinci onay (saat 05.05.2027) | GEÇTİ | 13-ikinci-onay | evet | — | — |
| Çakışma (S-YEN-1) durdu | GEÇTİ | 13b-cakisma | evet | — | — |
| 001: Devri Yenile pasif + neden | GEÇTİ | 14-001 | evet | — | — |
| Yetkisiz: arşiv şeridi | GEÇTİ | 15-yetkisiz-arsiv | evet | — | — |
| Şirket Verisini Sıfırla (F) | GEÇTİ | 16-sifirla | evet | — | — |
| Devri Geri Al (yenilenmiş) | GEÇTİ | 17-geri-al-yenilenmis, 18-geri-al-sonuc | evet | — | kod → Tab → "geri al" → Tab → parola → Tab → gerekçe (insan hızı) |
| 2.5.1 verisi: rapor, oturum, yenilendi, arşiv, künye, seçici, KDV, Geri Al, Sıfırla | GEÇTİ | ekran-v251-ist/01…09 | adlarıyla; 06 ve 07 açıldı | — | gerekçe + kutu klavyeyle, tutar Enter |

## 4. NEDEN TABLOSU (ekranda görülen her cümle AYNEN)

| Cümle (ekrandan) | Hangi veriyle | Nereye |
|---|---|---|
| Uyarı: "Bu yılın beyannamesi verildiyse ya da e-Defter beratı yüklendiyse burada yapacağınız düzeltme yasal defterinizi ve beyannamenizi değiştirmez; düzeltme beyannamesi gerekebilir. Mali müşavirinizle görüşün." | her Yenile açılışı (sunucunun ön denetimi) | — |
| Pasif neden: "Gerekçe en az 3 harf olmalı." / "Uyarıyı okuyup onay kutusunu işaretleyin." / "Beyan dönemi geçti; devam etmek için ikinci onay kutusunu da işaretleyin." | boş gerekçe / kutusuz / saat 05.05.2027 | — |
| İkinci onay: "2026 yılının yıllık beyan dönemi geçti (30.04.2027 sonrası). Beyan dönemi geçmiş bir yılın düzeltmesi verilmiş beyannameyi ve e-Defteri değiştirmez; ikinci kez onaylanmadan başlamaz." | saat 05.05.2027 | — |
| Oturum son anı: "Oturum 05.01.2027 12:00'ye kadar açık kalır; o ana kadar bitirilmezse kendiliğinden kapanır ve düzeltmeler uygulanmaz." (NY: "… 04:00'e kadar …") | açılan oturum | — |
| İzinsiz yazma: "2026 devir düzeltme oturumunda yalnız fatura, cari, kasa, stok, çek / senet, taksit, banka ve KDV mahsup kayıtları düzeltilir; bu işlem oturumda yapılamaz." | oturumda not yazma | — (pencere) |
| Vazgeç: "Düzeltmeden Vazgeçildi — Düzeltme oturumu kapatıldı; oturumda yapılanlar uygulanmadı. Şirketin verisi değişmedi. …" | Vazgeç | Duruma Dön |
| Çakışma (dört alan): Ne Oldu "Düzeltme, yeni yılda ona bağlı kayıt bulunan 1 devir kalemini bağlı tutarın altına indiriyor ya da kaldırıyor: 03.01.2027 tarihli tahsilat 400,00 TL, düzeltilen kalem 200,00 TL (önceki 1.100,00 TL)." · Neden Duruyor "Yeni yıldaki tahsilat / ödeme / mahsup bu kalemi kapatıyor; kalem küçülürse bu kayıtlar açıkta kalır ya da fazla kapatır. Şirketin verisi ve arşivi değişmedi; düzeltme oturumunda yaptıklarınız uygulanmadı." · Ne Yapmalı 1–3 · Nereye "Cari"; tablo: "03.01.2027 · Tahsilat · 400,00 · 1.100,00 · 200,00 · Kalemin tutarı bağlı tutarın altına indi" | oturumda faturaya 900 Aralık tahsilatı | Cari (bağlantı) |
| 001: "Devri Yenile: İlk şirketin (001) devri yenilenmek istendi. İlk şirketin dosyası programın ortak dosyasıdır; devri yenilemek iki dosyanın programı yeniden başlatırken birlikte değişmesini ister, bu sürümde yalnız ikinci şirket ve sonrası yenilenir." | 001 | — (GÖZLEM §16-2) |
| Geri Al (yenilenmiş): "Bu devir 05.01.2027 10:00 tarihinde yenilendi. Geri alınca şirket ilk devirden önceki yedeğe döner; yenilemede yapılan düzeltmeler de geri alınır." | Yenile'den sonra Geri Al | — |
| F giriş: "… Dönem kilidi devir tabanına (31.12.2026) iner; ondan sonraki kilit kaldırılır …"; ileti: "“002 · Yenile Şirketi” verisi sıfırlandı. Yedek: …. Dönem kilidi 31.12.2026'ya (devir tabanı) indirildi." | kilit 04.01.2027, devirli | — |
| C1: "Denetle durdu; nedeni yukarıda. Düzeltip Denetle'ye yeniden basın." | Denetle `stopped` (saf + M7) | — |

İç kod (`yenile:…`, `devir-renew-…`, `cakisma`) ekranda yok (e2e ve saf denetler).

## 5. UÇ TABLOSU

| Uç | Adım | Kullanılan alanlar | Eksik alan |
|---|---|---|---|
| `POST /api/admin/devir/yenile` (uyari:false → ön denetim; uyari:true → başlat) | pencere açılışı / Başlat | `ileti.{baslik,neOldu,neden,neYapmali,nereye}`, `code`, 200 → `id,state,sonGun,oturum.adres` | "yenilenebilir mi" durum yanıtında yok (D4c TUR 3'E (1)) |
| `GET /api/admin/devir/yenile/:id` | panel / şerit yoklaması | `state, asama, sonGun, cakisma[], nedenler[], uyarilar[], rapor` | çakışmada cari adı / belge no (D4c TUR 3'E (2)) |
| `POST …/yenile/:id/bitir`, `…/vazgec` | Bitir / Vazgeç | `state` | — |
| `GET /api/admin/maintenance` | yeniden bağlanma | `reason:"devri-yenile", runId` | — |
| `GET /api/admin/devir/rapor`, `rapor.pdf`, `rapor.xlsx` | sonuç / Devir Raporu | `rapor.rows, yedek, an, yapan, oncekiRaporlar[]` | önceki raporların içeriği (D4c TUR 3'E (3)) |
| `GET /api/admin/devir/arsiv-bilgi` | yönetici olmayan şerit / seçici | `companyId, companyLabel, year, cutoff, renewedAt` | — |
| `GET /api/workspace/invoices?…pay=open` | seçici | `devirKalemleri[].{id,number,issueDate,remaining,year}` | — |
| `GET /api/workspace/invoices/:id/offsets` | Mahsup Et | devir kalemi yok | D4c TUR 3'E (4) |
| `GET /api/workspace/cheques/:id` | çek kartı | `collection.archive.{label,fisNo}` | — |
| `GET /api/admin/devir/backups` | Devir Yedekleri | `title` | — |
| `GET /api/admin/devir/geri-al/on-bilgi` | Geri Al | `yedek.{ad,baslik}, sonGeriAl` | — |
| `GET /api/workspace/ledger/lock` (önce + sonra), `POST /api/companies/:id/reset` | F | `lockedUntil, devirBase`; yanıtta `onceki/sonraki` YOK | D4a TUR 14'E (6) |
| KDV Özeti rapor ucu | not | dönem | "önceki yıllarda mahsupsuz ay" koşulu yok → BİLİNEN FARK cümlesi gösterilmedi (D4a TUR 14'E (5)) |

## 6. OTURUM TABLOSU (Yenile oturumunda denenen)

| Ekran / istek | İzinli mi | Sonuç | Ekrandaki cümle |
|---|---|---|---|
| Cari kartı › satır düzelt (Borç Yaz 700 → 900) — ekrandan, klavye | evet | 200; oturumda 900, canlı 700 | — |
| KDV mahsubu geri al / yeniden (oturumun isteği) | evet | 200 / 200 | — |
| Yeni Aralık faturası (oturumun isteği) | evet | 200 | — |
| Aralık stok çıkışı | evet | 200 | — |
| Aralık tahsilatı faturaya (çakışma turu) | evet | 200 → Bitir'de çakışma | §4 çakışma |
| Not yazma (`/api/workspace/notes`) | hayır | 403 | §4 izinsiz yazma (pencere) |
| Sayfa şeridi | okuma | görünür, '+ Sayfa' yok | — |
| Yönetici olmayan (devir uçları) | hayır | 403 / 403 | sekme yok |
| 2.5.1 verisi: cari kartı Borç Yaz 300 → 500 (ekrandan) | evet | Bitir sonrası Ege açılışı 2.300 | — |
| Öbür kullanıcının canlıya yazması oturum açıkken | — | DENENMEDİ bu turda (D5 TUR 1'in bakım penceresi değişmedi) | — |

## 7. F TABLOSU (Şirket Verisini Sıfırla)

| Durum | Kilit önce → sonra | Sunucu yanıtı | Ekrandaki ileti | Kanıt |
|---|---|---|---|---|
| Devirli, kilit 04.01.2027 | 04.01.2027 → 31.12.2026 | `unlocked: true` (onceki/sonraki yok) | "Dönem kilidi 31.12.2026'ya (devir tabanı) indirildi." — "kaldırıldı" yok | e2e yenile (IST/NY), e2e v251 (2.5.1 verisi) |
| Devirli, kilit = 31.12.2026 | değişmez | — | kilit cümlesi yok | saf (sifirlaKilitCumlesi tablosu) |
| Devirsiz, kilit 30.06.2026 | 30.06.2026 → yok | `unlocked: true` | "Dönem kilidi (30.06.2026) kaldırıldı." (eski cümle AYNEN) | saf; devirsiz e2e'de onay penceresi DOM'u eski ↔ yeni aynı |
| İkinci okuma düşer | ? | — | kilit cümlesi yazılmaz (yanlış "kaldırıldı" yok) | saf |
| Yanıtta onceki/sonraki (D4a TUR 14'ten sonra) | — | taklit | alanlar kullanılır | saf |
| Yıl eki | 2026 → 'ya, 2027 → 'ye … | — | — | saf (yonelmeEki tablosu) |

## 8. DERS 59 TABLOSU — hangi yanlış kod bu testi geçerdi?

| Kabul | Ayırt edici veri | Yanlış yol → farklı sayı |
|---|---|---|
| Oturum istekleri oturuma | borç 700 → 900 oturumda | canlıya giden kod: canlı açılış 900 (≠ 700) oturum sürerken; canlı / arşiv özeti değişirdi |
| Bitir sonrası açılış | yenile: 900; v251: Ege 2.100 → 2.300 | düzeltmeyi uygulamayan Bitir: 700 / 2.100 |
| Seçici | yenile: kalemler 700 / 600, 300 ikinciye; v251: S-11 1.200 / S-12 600, 300 S-12'ye | otomatik (vadesi önce) kapatan kod: 400 / 600 ve 900 / 600; cari bakiyesi iki yolda aynı (1.000 / 2.000) — ayırt eden kalan + veri tabanı bağı |
| Arşivi Aç | seçim öbür pencerede 001 | seçime güvenen kod: 001'in arşivi (Düzeltilecek Cari yok) |
| Vazgeç | oturumda 900 | Vazgeç'i uygulayan kod: canlı / arşiv özeti farklı |
| Çakışma | Ocak 400 bağlı, kalem 1.100 → 200 | çakışmayı göstermeyen kod: tablo boş (M3 ÖLDÜ); sayıları değiştiren: özet farklı |
| Kalıcı rapor | sayfa yenileme + Yenile sonrası yedek adı | ön izlemeye bağlı / önbellekli kod: rapor yok ya da ilk devrin yedeği (M2 ÖLDÜ) |
| KDV notu | Geçen Ay (Aralık, tamamı arşivde) ve Bu Ay (Ocak) | koşulsuz / dönemsiz not: Bu Ay'da not ya da "… ve öncesine düşen …" kısmi biçim (M5 ÖLDÜ) |
| F | kilit 04.01.2027 devirli | eski kod: "kaldırıldı" (M6 ÖLDÜ) |
| 001 | 001 devirli | açık bırakan kod: düğme açık |
| C1 | Denetle stopped | İleri açık (M7 ÖLDÜ) |
| '+ Sayfa' | veri sayfalı 002 (pozitif denetim: çalışma yılında VAR) | arşivde / oturumda gösteren kod (M8 ÖLDÜ) |
