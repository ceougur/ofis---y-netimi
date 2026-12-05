# 2.5.2 D5 TUR 2 — rapor (Devri Yenile ekranı + düzeltme oturumu + D5 TUR 1 kalanları)

Taban `t252-d5t2-taban` (85b8a017f). Dal: `claude/ajan-252-d5t2`. YALNIZ istemci + testler (sunucuya yazılmadı). Tasarım ve NASIL BOZULUR: `d5t2-tasarim.md` (koddan önce, 6d61594e5).
SÜREN KOŞU: yok (bitti; son durum en altta 'DURUM' satırında).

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
| 2.5.1 verisi | v2.5.1'in gerçek koduyla 002'ye girilen veri | göçü bozan kod: göçten sonra Ege ≠ 2.100; künyeyi yeni yılın fişinde arayan: künye boş |

## 10. KURU BİRLEŞİM (`git merge-tree --write-tree HEAD <hedef>`, dal ucu 3e4733021 iken)

| Hedef | Uç | Sonuç | Örtüşen dosya |
|---|---|---|---|
| `claude/epic-thompson-w0lc2l` (çalışma dalı) | e4e828325 | ÇAKIŞMASIZ (ağaç 803c31f5e) | taban sonrası çalışma dalında `client/`, `server/`, `test/e2e/` değişikliği YOK |
| `origin/claude/ajan-252-kilit4b3` | fa2172cd2 | ÇAKIŞMASIZ (ağaç e76a5e4ab) | istemci örtüşmesi yok; kilit4b3 sunucuda `routes/invoices.mjs`, `routes/ledger.mjs`, `lib/obligation-queue.mjs`, `lib/ledger-snapshots.mjs`, `lib/devir/plan-reader.mjs` değiştiriyor — bu turun e2e'leri (mahsup geri al / yeniden, devir kalemine tahsilat, Sıfırla kilidi) birleşik ağaçta yeniden koşulmalı (§13 komut) |
| `origin/claude/ajan-252-hiz20` | a00fc426a | ÇAKIŞMASIZ (ağaç c20a1c905) | istemci / e2e örtüşmesi yok |

## 14. BAŞ MİMAR KARARI GEREKİYOR

1. YAZAR sınırının DIŞINDA iki tek satır (ikisi de istemde istenen davranış için zorunlu; başka yol yok): `client/assets/hof-accounts.js` — Cari Tahsilat / Ödeme penceresinin Kapatılacak Fatura seçeneklerine
   `.concat(HOF.invoices.devirKalemSecenekleri?.(data) || [])` (satırları hof-invoices.js kurar; devirsiz dosyada boş dizi → DOM aynı, devirsiz e2e kanıtı); `client/assets/hof-report-center.js` — notun
   `!kdv &&` koşulu kaldırıldı (KDV Özeti de ortak notu alır). Onay ya da başka dosyaya taşıma kararı.
2. İkinci onay kutusunun cümlesi değişti: "Beyan dönemi geçmiş yılın düzeltilmesini onaylıyorum" → "Beyan dönemi geçti; düzeltmeyi yine de onaylıyorum" (yazim-duzeni taraması cümleyi ad sandı; onay kutusu
   metni anayasaya göre cümledir — tarayıcının SENTENCES listesi YAZAR sınırında değil). Metin onayı.
3. 001'de Devri Yenile'nin pasif nedeni, Durum açılışında yan etkisiz ön denetim isteğinden (`POST /api/admin/devir/yenile {uyari:false}`) okunur — 001 ve arşivi varken sayfa başına +1 istek. Sunucu durum
   yanıtında "yenilenebilir mi + neden" verirse (D4c TUR 3'E (1)) bu istek kalkar.

## 15. 'D4c TUR 3'E' ve 'D4a TUR 14'E' (sunucu ihtiyaçları)

D4c TUR 3'E:
1. `GET /api/admin/devir/archives` (ya da durum) satırında `yenilenebilir: bool` + `yenileRed: {baslik, neOldu, neden, neYapmali, nereye}` — gerekçe: 001'in pasif nedeni için ön denetim isteği atılmasın; örnek
   `{year:"2026", companyId:"sirket-001", yenilenebilir:false, yenileRed:{kod:"yenile:yenile-001", …}}`.
2. `cakisma[]` satırına `cariAd`, `belgeNo` (kalemin faturası) — gerekçe: tabloda bugün yalnız tarih / tür / tutar; kullanıcı hangi cari ve fatura olduğunu Nereye'den bulmak zorunda.
3. Önceki Devir Raporlarının içeriği (`GET /api/admin/devir/rapor?…&onceki=<ad>`) — bugün yalnız ad / sayı ("1 rapor arşivde saklı").
4. Mahsup Et'te devir kalemi (`GET /api/workspace/invoices/:id/offsets` listelemiyor, `POST …/offsets` karşı belge olarak kabul etmiyor) — seçicideki kalemle tutarlılık.
5. (GÖZLEM) 001 ret cümlesinin "Ne Oldu"su "devri yenilenmek istendi" — düğme pasifken (kullanıcı henüz istemedi) okunuşu tuhaf; durum alanı (1) gelince ekran yalnız `neden`i gösterebilir.

D4a TUR 14'E:
1. KDV Özeti'nde "önceki yıllarda mahsupsuz ay vardı" BİLİNEN FARK koşulu / metni rapor yanıtında yok → ekran cümleyi göstermedi (koşulsuz gösterilmez; M5 bu koşulsuzluğu yakalıyor).
2. `POST /api/companies/:id/reset` yanıtında `kilit: {onceki, sonraki, devirTabani}` — istemci bugün önce / sonra iki ayrı kilit okuması yapıyor (+2 istek); alanlar gelince saf işlev onları kullanır (saf testte hazır).
3. (GÖZLEM, doğrulanmadı) Arşivdeki dönemde KDV Özeti'nde "KDV Mahsup Fişi Oluştur" düğmesi açık görünüyor (11-kdv-not); sunucunun Aralık 2026 isteğine yanıtı bu turda DENENMEDİ.

## 16. GÖZLEM (İş 7 — ekran görüntülerine bakıldı)

1. 05 / 08: oturum ve arşiv kipinde Anlık Durum kartı "canlı · 10:00" yazıyor; arşivde "canlı" sözcüğü yanıltıcı olabilir (bu turun kapsamı değil — SONRAKİ SÜRÜME).
2. 14: 001'in pasif nedeni "İlk şirketin (001) devri yenilenmek istendi." ile başlıyor (sunucunun neOldu'su) — §15 D4c (5).
3. 11: arşivdeki dönemde "KDV Mahsup Fişi Oluştur" açık — §15 D4a (3).
4. 17 / v251-08: Dönülecek Yedek başlığındaki saat (05.12.2026 06:00) yedeğin duvar saatidir; testte sahte saat 05.01.2027 olduğundan ikisi farklı (gerçek kurulumda aynı gün) — test ortamı farkı, hata değil.
5. 13b: çakışma tablosunda sayılar sağa dayalı, "Neden" sütunu Türkçe; cari / belge adı yok (§15 D4c (2)).
6. 10: seçenek metni "Arşiv 2026 · FIS2026000000002 · 20.12.2026 · Kalan ₺600,00" — devirsiz seçeneklerle aynı açılır liste, yazı aynı.
7. 16: Sıfırla iletisi tek satırlık bildirimde; kilit cümlesi sonda, okunaklı.
8. NY'de oturumun son anı "04:00'e kadar" (yönelme eki saat okunuşuna göre doğru).

## 18. KILAVUZ METNİ ÖNERİSİ (tek parça; kılavuza dokunulmadı)

**Devri Yenile — geçen yılı devirden sonra düzeltmek**
Devirden sonra geçen yılda bir yanlış fark ettiyseniz (ör. Aralık faturasının tutarı) devri geri almadan düzeltebilirsiniz:
1. Yönetim › Yıl Sonu Devri'nde son devrin satırında **Devri Yenile**'ye basın.
2. Uyarıyı okuyun, düzeltmenin nedenini **Gerekçe**'ye yazın ve onay kutusunu işaretleyin; **Başlat**'a basın. Yıllık beyan dönemi geçtiyse ikinci onay da istenir — mali müşavirinize danışın.
3. **Düzeltme Ekranlarını Aç** ile geçen yılın kayıtları açılır (üstte "Devir Düzeltme Oturumu" şeridi). Fatura, cari, kasa, stok, çek / senet, taksit, banka ve KDV mahsup kayıtlarını düzeltin.
4. Bitirince şeritteki **Bitir**'e basın. Yeni yılın açılış bakiyeleri düzeltilmiş hâle göre yeniden kurulur; Devir Raporu yenilenir, önceki rapor saklanır.
5. Vazgeçerseniz **Vazgeç**'e basın; hiçbir şey değişmez. Oturum ekranda yazan saate kadar açık kalır, bitirilmezse kendiliğinden kapanır ve düzeltmeler uygulanmaz.
Yeni yılda bir tahsilat ya da ödeme geçen yılın faturasına bağlıysa ve düzeltme o faturayı bağlı tutarın altına indiriyorsa yenileme durur; ekranda hangi kaydın engel olduğu ve ne yapmanız gerektiği yazar.
İlk şirketin (001) devri yenilenemez; düzeltme için Devri Geri Al ya da yeni yılda düzeltme kaydı kullanılır.
Yeni yılda tahsilat / ödeme girerken **Kapatılacak Fatura**'da geçen yılın açık faturaları "Arşiv 2026 · …" diye listelenir; kapatmak istediğinizi seçin.

## 9. DEVİRSİZ DOM TABLOSU (`test/e2e/senaryo-d5t2-devirsiz.mjs`; AYNI veri, eski kod `t252-d5t2-taban` ↔ yeni kod; IST 23/23, NY 23/23)

| Ekran | DOM (eski ↔ yeni) | Devir istekleri: YENİ ⊆ ESKİ |
|---|---|---|
| Ana sayfa | aynı (3103 karakter) | [archives] ⊆ [archives] |
| Kasa | aynı (5166) | [] ⊆ [] |
| Banka › Hareketler | aynı (6372) | [] ⊆ [] |
| KDV Özeti | aynı (14841) | [] ⊆ [] |
| Cari Tahsilat › Kapatılacak Fatura seçicisi | aynı (267) | [] ⊆ [archives] — **−1 istek** (yeni kod seçici için archives okumuyor; kalemler fatura listesinin `devirKalemleri` alanından) |
| Çek kartı | aynı (3914) | [] ⊆ [] |
| Yıl Sonu Devri | aynı (996) | [archives] ⊆ [archives] |
| Şirket Verisini Sıfırla (onay penceresi) | aynı (2743) | [] ⊆ [] |
| Devir Yedekleri | aynı (166) | [backups] ⊆ [backups] |
| Yetkisiz kullanıcının ana sayfası | aynı (786) | [arsiv-bilgi] ⊆ [] + arsiv-bilgi — **+1 istek** (yönetici olmayanın arşiv satırları için; devirsizde boş yanıt, DOM değişmez) |
| Denetimin dişi | devirsizde '+ Sayfa' var, arşiv şeridi yok; her ekran okundu (boş karşılaştırma yok); sayfa hatası yok | — |

Kanıt: `docs/kanit/2026-12-05/d5t2/kayit/d5t2-e2e-devirsiz-{ist,ny}.{json,log}`.

## 11. MUTANT TABLOSU (`mutasyon.py` + `mutkur.sh` + `mutkos.sh`; her mutant ayrı kopyada /dev/shm/d5t2-m-<M>; iki TZ)

| Mutant | Bozulan | IST | NY | İlk kırmızı (iki TZ'de AYNI) |
|---|---|---|---|---|
| M1 | Oturum şeridi kurulmaz | ÖLDÜ | ÖLDÜ | şerit seçicisi 30 sn'de gelmedi (e2e yenile) |
| M2 | Bitir'den sonra sekme önceki raporu gösterir (önbellek) | ÖLDÜ | ÖLDÜ | "önceki rapor saklı (1)" |
| M3 | Çakışma listesi (S-YEN-1) ekrana yazılmaz | ÖLDÜ | ÖLDÜ | "çakışma listesi ekranda = iş ([]; bağlı 40000, yeni 20000)" |
| M4a | Seçici devir kalemlerini listelemez | ÖLDÜ | ÖLDÜ | kalem seçeneği 30 sn'de gelmedi |
| M4b | Seçici kalemin değil faturanın kimliğini gönderir | ÖLDÜ | ÖLDÜ | "seçicide iki devir kalemi: " (boş) |
| M5 | KDV Özeti arşiv notu dönem koşulsuz / biçim bozuk | ÖLDÜ | ÖLDÜ | "KDV Özeti Geçen Ay (Aralık 2026): 'bu dönem arşivde' notu, tamamı biçimi" |
| M6 | Sıfırlamada eski "kaldırıldı" cümlesi geri gelir | ÖLDÜ | ÖLDÜ | "F: ileti kilidin son hâli (… Dönem kilidi (04.01.2027) kaldırıldı.)" |
| M7 | C1: Denetle durunca İleri açık kalır | ÖLDÜ | ÖLDÜ | saf test 90/92: "dene stopped / failed: 4. ve 5. adımda kapalı, nedeni görünür" |
| M8 | '+ Sayfa' arşiv / oturum kipinde görünür | ÖLDÜ | ÖLDÜ | "oturumda sayfa şeridi var, '+ Sayfa' yok" |

Yaşayan mutant YOK (9/9). Kanıt: `mutasyon-ist.txt`, `mutasyon-ny.txt`, `kayit/d5t2-mut-*`.

## 12. HIZ TABLOSU (temiz-100k kopyası /dev/shm/d5t2-olc: 1.484 cari, 102.295 cari satırı, 34.026 fatura; `flock -x olcum.lock`; yük başta 1.08, sonda 1.27 / 4 çekirdek; 5 tur, ortanca)

Sunucu bu turda değişmedi → fark ekranın istek SAYISINDA. Ekran başına ek süre = ek istek × tek istek süresi.

| Uç | Değişen | Ortanca | En çok | Olay döngüsü en çok |
|---|---|---|---|---|
| `GET ledger/lock` | Sıfırla: +2 (önce + sonra) | 1,7 ms | 2,9 ms | 0 ms |
| `GET devir/arsiv-bilgi` | yönetici olmayan ana sayfa: +1 | 1,1 ms | 1,6 ms | 0 ms |
| `GET devir/archives` | Cari Tahsilat seçicisi: −1 | 1,0 ms | 2,5 ms | 0 ms |
| `GET devir/rapor` | sonuç / Devir Raporu: +1 (devirsizde 404) | 1,1 ms | 1,8 ms | 0 ms |
| `GET invoices … pay=open` (seçici) | sayı değişmedi; `devirKalemleri` zaten yanıtta | 22,7 ms | 23,9 ms | 0 ms |

Kötüleşen yol yok (en büyük ek: Sıfırla'da +2 × 1,7 ms). 001 ön denetiminin +1 `POST devir/yenile {uyari:false}` isteği büyük veride ÖLÇÜLMEDİ → §23 DOĞRULANMADI. Ham: `hiz-olcum.txt`.

## 13. ANA OTURUMUN YENİDEN KOŞACAĞI KOMUTLAR (dal ucunda; `LANG=tr_TR.UTF-8`, `HUKUK_LICENSE_URL=http://127.0.0.1:9`, `PLAYWRIGHT_BROWSERS_PATH=$S/pw-1194`; her biri `TZ=Europe/Istanbul` ve `TZ=America/New_York`)

1. Saf: `node --test test/devir-d5t2-saf.test.mjs` (beklenen 92/92).
2. Yenile e2e: `node test/e2e/senaryo-d5t2-yenile.mjs` (72/72).
3. 2.5.1 verisi: `git archive v2.5.1 client server package.json | tar -x -C <kopya>` + `node_modules` bağı; `D5_V251=<kopya> node test/e2e/senaryo-d5t2-v251.mjs` (24/24).
4. Devirsiz DOM: eski kod kopyası `git archive t252-d5t2-taban | tar -x -C <eski>` + `node_modules`; `ESKI=<eski> node test/e2e/senaryo-d5t2-devirsiz.mjs` (23/23).
5. Eski kod kırmızısı: `node --test <eski>/test/devir-d5t2-saf.test.mjs` (yeni saf dosya eski kopyaya kopyalanır; beklenen 26 geçti / 62 kırmızı — neden: yeni işlevler yok, ör. `yonelmeEki`, aşama adları); `DEPO=<eski> node test/e2e/senaryo-d5t2-yenile.mjs` ve `DEPO=<eski> D5_V251=<v251> node test/e2e/senaryo-d5t2-v251.mjs` (kırmızı: `#adm-devir [data-devir-yenile="2026"]` 30 sn'de gelmez — eski kodda Devri Yenile düğmesi yok).
6. Mutantlar: `bash docs/kanit/2026-12-05/d5t2/mutkur.sh` (kopyaları kurar), `bash docs/kanit/2026-12-05/d5t2/mutkos.sh <TZ> <kısa> M1 M2 M3 M4a M4b M5 M6 M7 M8` (betiklerdeki `$S` / ağaç yolu ana oturumun yoluna çevrilir).
7. Hız: `flock -x -n $S/olcum.lock node docs/kanit/2026-12-05/d5t2/olc-d5t2.mjs <kod kökü> <temiz-100k kopyası> 5`.
8. Komşular: §19'daki birim listesi (`node --test --test-concurrency=2 …`) + e2e listesi (`komsu-zincir.sh`).
9. Tarayıcılar (ders 58): `node --test test/yazim-duzeni.test.mjs test/lisans-servisi-izolasyonu.test.mjs test/platform-tasinabilirlik.test.mjs test/ci-kapi-listesi.test.mjs test/kanit-araci.test.mjs` (73/73).

## 17. KANIT YOLLARI

- `docs/kanit/2026-12-05/d5t2/kayit/` — her koşunun kanit kaydı (json + log): e2e yenile / v251 / devirsiz (iki TZ), eski kod kırmızıları (saf, yenile, v251; iki TZ), saf (iki TZ), komşu birim (iki TZ), mutantlar M1–M8 (iki TZ), tarayıcılar, komşu e2e (`d5t2-k-*`, §19).
- `docs/kanit/2026-12-05/d5t2/ekran-yenile-ist/`, `ekran-v251-ist/` — ekran görüntüleri (bakıldı); NY ve devirsiz görüntüleri yalnız `$S/d5t2/ekran-ny/`, `ekran-v251-ny/`, `ekran-devirsiz-ny/` (depoya alınmadı — boyut; §3'teki 'ekran/' yolu bu iki klasör demektir).
- `mutasyon-ist.txt`, `mutasyon-ny.txt`, `hiz-olcum.txt`; betikler `kos.sh`, `mutasyon.py`, `mutkur.sh`, `mutkos.sh`, `nyzincir.sh`, `komsu-e2e.sh`, `komsu-zincir.sh`, `olc-d5t2.mjs`.

## 19. TARAMA — KOMŞULAR (ders 10, 58; liste `test/` taramasından: bu turda değişen istemci dosyalarını — hof-devir, hof-sessions, hof-core / boot, hof-accounts, hof-invoices, hof-report-center, admin, çek kartı — ya da onların seçicilerini / iletilerini okuyan testler)

Birim (39 dosya, `--test-concurrency=2`; dal ucu a93112e): IST 610/610, NY 610/610 (ilk IST koşusu 3e4733021'de 608/610 — yazım düzeni + lisans tarayıcısı; f876749e0 ile düzeldi). Dosyalar: banka-210-arayuz-hareket, banka-210-arayuz, banka-220-kredi-karti-metin, banka-alt-hesap-aciklama, birlesik-tur3-yaris-250, defter-turu-c4, devir-d5-saf, devir-d5t2-saf, disa-aktarim-dugmeleri, ebelge-240-bitis-turu, ebelge-244-secilenleri-gonder, esmm-acik-244, form-izolasyon, gg243-cekirdek-kaynak, gg243-dar-kontrol-gonderim, gg243-dar2-gonderim, gg243-gonderim, hakem-k7-kmh, hiz-243-hesap-defter, inceleme-226, iz1-sayfa-pencere, kalan-metin-246, kapi-para-245, liste-kapisi-daha-fazla, netten-brute-244, personel-ozluk-244, rapor-230-iz5, raporlar-224, s231-cek-pencere-metni-250, static, tablo-hucre-bicim, tyk-api-250, tyk-birlesik8-ekranlar-250, uiux-244-ux9, + tarayıcılar yazim-duzeni, lisans-servisi-izolasyonu, platform-tasinabilirlik, ci-kapi-listesi, kanit-araci.

Uçtan uca (dal ucu 700f74f — istemci kodu f876749e0'dan beri değişmedi; `komsu-zincir.sh`, dört ≤ 30 dk parça):

| Senaryo | Neden komşu | IST | NY |
|---|---|---|---|
| `senaryo-d5t2-yenile` | bu tur (ikinci onay cümlesi değişti) | 72/72 (55 sn) | 72/72 (50 sn) |
| `senaryo-d5-devir-252` | D5 TUR 1 sihirbaz / arşiv kipi (hof-devir, hof-sessions) | 76/76 (41 sn) | 76/76 (40 sn) |
| `senaryo-d5-devirsiz-dom-252` | D5 TUR 1 devirsiz DOM (Rapor Merkezi notu) | ilk koşu BELİRSİZ → yeniden koşu 7/7 + eski ↔ yeni DOM aynı (§19a) | 7/7 (15 sn) |
| `senaryo-d5-v251-devir-252` | 2.5.1 verisinde arşiv (çek künyesi, seçici) | 17/17 (73 sn) | 17/17 (11 sn) |
| `senaryo-220-yedek` | Yedekler sekmesi (devir yedeği başlığı) | 38/38 (11 sn) | 38/38 (11 sn) |
| `senaryo-225` | Şirket Verisini Sıfırla (admin.js iletisi) | 57/57 (31 sn) | 57/57 (33 sn) |
| `senaryo-221` | şirket seçici / yönetim (hof-companies) | 28/28 (6 sn) | 28/28 (5 sn) |
| `sirket-canli-yetki-244` | yetkisiz kullanıcı şirket listesi (arsiv-bilgi) | 8/8 (123 sn) | 8/8 (3 sn) |
| `senaryo-217` | sayfa şeridi / '+ Sayfa' (hof-sessions) | 65/65 (82 sn) | 65/65 (77 sn) |
| `senaryo-tahsile-ver-220` | çek kartı künyesi | 140/140 (83 sn) | 140/140 (77 sn) |
| `senaryo-kdv-kayitsiz-atlama-252` | KDV Özeti (Rapor Merkezi notu) | 22/22 (16 sn) | 22/22 (15 sn) |
| `senaryo-banka-210` | banka hareketleri / çek tahsil fişi | 429/429 (297 sn) | 429/429 (310 sn) |
| `senaryo-ux18-244` | Kapatılacak Fatura seçicisi (çek / senet tahsilatı) | 27/27 (12 sn) | 27/27 (13 sn) |
| `senaryo-supheli-230` | tahsilat seçicisi + şüpheli alacak cümlesi | 67/67 (38 sn) | 67/67 (41 sn) |
| `senaryo-211` | yazım düzeni ekran gezintisi | 59/59 (89 sn) | 59/59 (99 sn) |
| `senaryo-whatsapp-gonder-248` | hof-core / hof-workspace istek sarmalayıcısı (oturum kipi eki) üzerinden giden uzun ekran yürüyüşü | 189/189 (76 sn) | 189/189 (89 sn) |
| `senaryo-kdv-mahsup-sonrasi-251` | KDV Özeti / mahsup düğmesi | 57/57 (28 sn) | 57/57 (31 sn) |

IST'deki BELİRSİZ: koşu yük kilidinde (başka bir işin ölçüm kilidi; `yuk-kilit.sh`) bekledi, süre sınırı (900 sn) kilit beklemesini de saydı — günlük boş, ekran görüntüsü yok, kanit kaydı yazılmadı; test HİÇ başlamadı (NY aynı kodda 15 sn'de 7/7). Ders 55 gereği yalnız o adım yeniden koşuldu (§19a).

### 19a. Yeniden koşu ve D5 TUR 1 DOM karşılaştırması (dal ucu 7a2dea1, IST, `dom/domkarsi.sh`)

- `senaryo-d5-devirsiz-dom-252` yeni kod: GEÇTİ 7/7 (`kayit/d5t2-k-senaryo-d5-devirsiz-dom-252-ist`).
- Aynı senaryo eski kodla (`DEPO=` taban kopyası): GEÇTİ 7/7 (`kayit/d5t2-k-d5-devirsiz-dom-eski-ist`).
- `cmp dom/eski.json dom/yeni.json` → AYNI (33.091 bayt): Rapor Merkezi (Cari Tahsilat: Geçen Ay / Bu Yıl / Tüm Zamanlar), cari kartı ve Cari Mizanı devirsiz dosyada bu turdan sonra da eskisiyle bayt bayt aynı.
- Kanıt dosyaları eklendikten sonra kaynak tarayıcıları yeniden: 73/73 (`kayit/d5t2-tarayici-son`).

## 20. CI LİSTESİNE EKLENECEK (ci.yml'ye dokunulmadı — YAZILMAZ listesinde; ci-kapi-listesi yeşil kaldı)

| Dosya | CI'ye uygun mu | Not |
|---|---|---|
| `test/e2e/senaryo-d5t2-yenile.mjs` | EVET | Yalnız yeni kod; `npm run` betiği + ci.yml adımı + kapı listesi `e2e-senaryo-d5t2-yenile-252` önerisi (package.json da YAZILMAZ listesinde — ana oturum ekler) |
| `test/e2e/senaryo-d5t2-v251.mjs` | KOŞULLU | `D5_V251=<v2.5.1 kopyası>` ister; CI'de `git archive v2.5.1` adımıyla kurulabilir (etiket sığ klonda yoksa `fetch --tags` gerekir) — yoksa CI dışı senaryolar listesine |
| `test/e2e/senaryo-d5t2-devirsiz.mjs` | HAYIR (CI dışı) | `ESKI=<eski kod kopyası>` ister; mevcut `senaryo-d5-devirsiz-dom-252` gibi CI dışı listeye |
| `test/devir-d5t2-saf.test.mjs` | zaten `npm test` içinde (test/*.test.mjs) | — |

## 21. KULLANICIYA SORULMALI

YOK. Bu turda para / defter kuralı değişmedi (istemci yalnız sunucunun kararlarını gösterir; S-YEN-1 çakışma kuralı sunucuda). Görünür metin değişiklikleri §14'te baş mimara.

## 22. SONRAKİ SÜRÜME

1. Arşiv / oturum kipinde Anlık Durum kartının "canlı · 10:00" etiketi (§16-1) — sayılar doğru, sözcük yanıltıcı olabilir.
2. Dar ekran (390 px) görünümü bu turun e2e'lerinde yok (1366 × 960) — şerit / pencere taşması denenmedi (§24).
3. Excel'e aktarılan kalıcı raporun satır satır ekranla eşitliği (§23-1) — sayılar ekranda ve API'de eşit, dosyada satır sayısı başlık / toplam satırlarıyla farklı.

## 23. DOĞRULANMADI

1. Kalıcı Devir Raporu Excel'i: 87 satır (dosya) ↔ 82 (ekran tablosu) — fark başlık / ara toplam satırları sanılıyor; satır satır karşılaştırılmadı.
2. 001 ön denetiminin +1 `POST devir/yenile {uyari:false}` isteğinin büyük veride süresi ölçülmedi (yan etkisiz olduğu e2e'de veri tabanı sayısıyla görüldü).
3. Arşivdeki dönemde KDV Özeti'nin "KDV Mahsup Fişi Oluştur" düğmesine sunucunun yanıtı denenmedi (§15 D4a-3).
4. Kuru birleşimden sonra (kilit4b3 sunucu dosyalarını değiştiriyor) bu turun e2e'leri BİRLEŞİK ağaçta koşulmadı — ana oturum birleşimde §13 komutlarını yeniden koşmalı.

## 24. DENENMEYEN

1. Düzeltme oturumu açıkken başka kullanıcının canlı veriye yazması (iki tarayıcı / iki kullanıcı aynı anda).
2. İki yöneticinin aynı anda Devri Yenile başlatması.
3. Dar ekran (390 px).
4. Windows (CI dışı senaryolar; dosya adları platform taşınabilirlik denetiminden geçti).
5. Oturum süresinin gerçekten dolması (sunucu süresi sahte saatle ilerletilmedi; saf testte yalnız yoklama aralığı ve "… 'ye kadar" metni var).

## 25. COMMIT LİSTESİ (taban t252-d5t2-taban = 85b8a017f; yedek dalı claude/ajan-252-d5t2)

| Commit | İleti |
|---|---|
| 6d61594e5 | tasarım notu ve NASIL BOZULUR (koddan önce) |
| 017d4b39d | oturum kipi (hof-core/boot), seçicide devir kalemleri, çek künyesi, devir yedeği başlığı |
| 75f332c64 | Devri Yenile ekranı ve düzeltme oturumu şeridi, kalıcı Devir Raporu, C1, F, Arşivi Aç şirketi, arşiv bilgisi, notlar, Nereye |
| e67b1401c | saf testler ve Vazgeç onayında 'Oturuma Dön' |
| 98321249c | uçtan uca Devri Yenile senaryosu; 001 neden cümlesinde çift noktalama |
| e90d0207d | devirsiz DOM ve istek karşılaştırması; '+ Sayfa' denetiminin dişi |
| d31bd496c | senaryo: çakışma ekranda, Geri Al, KDV notu iki dönemle, rapor yeniden açılışta, yetkisiz sekme |
| 3e4733021 | 2.5.1 verisinde Devri Yenile yürüyüşü (senaryo-d5t2-v251) |
| f876749e0 | komşu tarayıcılar — ikinci onay kutusu cümlesi, devirsiz e2e seçenek adı (SON KOD COMMIT'İ) |
| 94252851a, 67ffc40dd, a93112e16, f468a76be, 700f74f29, 7a2dea1b1 | rapor bölümleri |
| 9d7eb7dd8, 817630372 | kanıt (e2e, eski kod, saf, birim, mutant, hız, ekran; komşu e2e) |
| (son) | kanıt + rapor: devirsiz-dom yeniden koşusu, eski ↔ yeni DOM, tarayıcılar, commit listesi, DURUM |

Dal ucu: bu raporu taşıyan son commit (SHA teslim iletisinde). f876749e0'dan sonrası yalnız rapor ve kanıt (istemci / test kodu değişmedi).

DURUM: BİTTİ (05.12.2026). Yalnız istemci + testler; sunucuya yazılmadı. Arka plan koşusu yok. Birleşimde ana oturum §13 komutlarını BİRLEŞİK ağaçta (kilit4b3'ün sunucu değişiklikleriyle) yeniden koşar (§23-4).
