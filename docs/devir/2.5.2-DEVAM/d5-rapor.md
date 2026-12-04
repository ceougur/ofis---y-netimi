# D5 TUR 1 — rapor (Yıl Sonu Devri ekranı, arşiv görünümü, 'bu dönem arşivde' notu, Devri Geri Al)

Taban `t252-d5-taban` = 98108d85a. Yedek dalı `claude/ajan-252-d5`. Yazılan yerler yalnız istemci + test + bu klasördeki iki belge + `docs/kanit/2026-12-04/d5-*`.
Sunucu, göç, kâhin, CI ayarı, paket dosyası, kılavuz, `hof-tax.js`, `hof-ui.css` DEĞİŞMEDİ. Kâhin model dosyaları okunmadı.
Son ürün kodu commit'i 779d746a7; sonraki commit'ler yalnız e2e senaryosu + kanıt + bu rapor.
SÜREN KOŞU: yok (bütün koşular bitti; arka plan işi yok).

## 0. EN BAŞTA — değişen gözlenebilir davranış (önce → sonra)

| # | Önce (t252-d5-taban) | Sonra (bu tur) |
|---|---|---|
| 1 | Devir yalnız uçlarla vardı; ekran yoktu. | Yönetim'de yeni sekme **Yıl Sonu Devri** (yalnız `system.manage`). Sihirbaz şu adımlardan geçer: Başlangıç (kesim günü, cari bakiye tipi) → Ön Denetim → Ön İzleme (Devir Raporu) → Onay → İşlem → Sonuç. |
| 2 | — | Ön Denetim, durduran her nedeni ayrı kart olarak gösterir. Kartın dört alanı var: Ne Oldu, Neden Duruyor, Ne Yapmalı, Nereye. Uyarılar ayrı başlık altındadır. DURDURUR varken İleri pasiftir ve nedeni cümleyle yazılır; Enter ile form gönderilse de adım geçilmez. Nereye bağlantısı ilgili ekranı yeni sekmede açar (ör. KDV Mahsup Fişi, Aralık 2026). |
| 3 | — | Ön İzleme'de Devir Raporu tablosu var; PDF ve Excel indirilebilir. Ekran = PDF = Excel (Kod + Ad, 76 satır). |
| 4 | — | Onay: şirket kodu kutusu kodla dolu gelir. Kod silinirse **Devri Başlat** pasifleşir ve nedeni yazılır. 001'de "Program Yeniden Başlatılacak" uyarısı çıkar ve program yeniden başlarken ekran bekler. |
| 5 | — | **Arşiv görünümü**: `/?arsiv=2026` adresinde üstte sabit "2026 Arşivi" şeridi ve çalışma yılına dönüş görünür. Bütün şirket istekleri `hofArchive` ile gider; yetkiler okuma listesine iner ve sunucunun can*/editable bayrakları düşer, böylece yazma düğmeleri görünmez. Zorla yazma denenirse "Arşiv Yalnız Görüntülenir" penceresi sunucunun cümlesini gösterir. Şirket seçicide arşiv satırları var. |
| 6 | Devirli dosyada Rapor Merkezi / Genel Bakış Mizan / Cari kartı devredilmiş yılın dönemini sessizce açılıştan gösteriyordu. | Dönem devredilmiş yıla düşüyorsa üstte tek bir not çıkar: "Bu dönemin … 2026 arşivinde …". Notta **Arşivi Aç** vardır; aynı raporu aynı dönemle arşivde açar. Devirsiz dosyada DOM birebir aynıdır (eski = yeni JSON). KDV Özeti'ne not konmadı (D5 TUR 2). |
| 7 | — | **Devri Geri Al**: ön bilgi (yıl, yedek, devirden sonra girilen kayıt sayısı) gösterilir. Onaylar: şirket kodu (dolu gelir), "GERİ AL", parola, gerekçe. Devirden sonra kayıt varsa ikinci onay kutusu sayıyla çıkar. 001'de yeniden başlama beklenir. |
| 8 | Devir Yedekleri bölümünde Geri Al'a yol yoktu. | Bölümde "Yıl Sonu Devri sekmesine gidin" bağlantısı var. |
| 9 | — | Çek kartında künye için yer hazır: sunucu `collection.archive.label` gönderirse "Bankada Tahsilde … · Arşiv 2026 · <fiş no>" yazar. Sunucu bugün göndermiyor, bu yüzden görünür değişiklik yok (D4c TUR 2'YE). |

## 1. Değişen dosyalar + TARAMA

Ürün dosyaları (`git diff --stat t252-d5-taban HEAD`, kanıt hariç):
- `client/assets/hof-devir.js` (yeni, 1183): ekran, arşiv notu (`HOF.devirArsiv.not`), Geri Al, yeniden başlama bekleyişi.
- `client/assets/hof-devir.css` (yeni, 93): ekranın stili, arşiv şeridi, `th.num` sağa yaslı.
- `client/admin.html` (+8): sekme, bölüm, bağlantılar. `client/index.html` (+2): css/js bağlantısı.
- `client/assets/admin.js`: yalnız loader girişi.
- `client/assets/hof-core.js` (+44): yalnız arşiv kipi — `apiUrl` hofArchive, `archiveReadOnly`, `archivePermissions`.
- `client/assets/hof-boot.js` (+24), `hof-companies.js` (+64), `hof-workspace.js` (+3): arşiv şeridi / seçici satırları / yetki yenilemesi.
- `client/assets/hof-devir-yedekleri.js` (+12): yalnız bağlantı. `hof-cheques.js` (+4): yalnız künye.
- `hof-overview.js`, `hof-report-center.js`, `hof-accounts.js` (+2 her biri): yalnız not çağrısı.

Testler:
- `test/devir-d5-saf.test.mjs` (79 test)
- `test/e2e/senaryo-d5-devir-252.mjs` (76 denetim)
- `test/e2e/senaryo-d5-v251-devir-252.mjs` (17)
- `test/e2e/senaryo-d5-devirsiz-dom-252.mjs` (7)

Belgeler: `d5-tasarim.md` (koddan önce; §9 NASIL BOZULUR 23 madde), bu rapor.

TARAMA:
- Değişen 20 yolun hepsi DOSYA SINIRI içinde.
- `server/**`, göç, `hof-tax.js`, `hof-ui.css`, `test/bagimsiz/**`, `.github/**`, `package.json`, `tools/**` ve kılavuz klasörleri: fark yok.
- Kaynak tarayıcılar dar testte YEŞİL (§2): yazım düzeni, platform taşınabilirlik, lisans izolasyonu, ci-kapı listesi, kanıt aracı.

## 2. Kırmızı nedenleri + yeşil (iki TZ); kabul sayıları

Bütün koşular `yuk-kilit.sh` + `tools/kanit.mjs kos` ile yapıldı; ham çıktılar `docs/kanit/2026-12-04/`.

| Koşu | Commit | UTC | Europe/Istanbul |
|---|---|---|---|
| Dar (saf + 5 kaynak tarayıcı) `d5-dar-son-*` | 2179c3d | 153/153 | 153/153 |
| Devir e2e `d5-e2e-devir-*` | 2179c3d | 76/76 | 76/76 |
| 2.5.1 verisi e2e `d5-e2e-v251-*` | 526e3c2 (+kanıt 660b096; istemci = 779d746) | 17/17 | 17/17 |
| Devirsiz DOM e2e `d5-e2e-dom-*` | 779d746 | 7/7 | 7/7 |
| Devirsiz DOM ESKİ kod `d5-eski-e2e-dom-*` | taban | 7/7 | 7/7 |
| — `d5-dom-yeni-utc.json` = `d5-dom-eski-utc.json` | | birebir aynı | |

Eski kod kırmızıları (ayrı kopya `git archive t252-d5-taban`, ders 23 / 51):

| Koşu | Sonuç | Nedeni (iletide okundu) |
|---|---|---|
| saf `d5-eski-saf-*` | 79 testte 78 başarısız, iki TZ | `hof-devir.js` yok; arşiv kipi yok |
| devir e2e `d5-eski-e2e-devir-*` | 1 başarısız, iki TZ | `waiting for locator('#adm-devir [data-devir-durum]')`: sekme / ekran yok |
| v251 e2e `d5-eski-e2e-v251-*` | 1 başarısız, iki TZ | aynı neden |

Kabul sayıları (veri tabanından / API'den okundu, ders 3):

- **Devir e2e**
  - Arşivde cari 700, yeni yılda 1000; kasa 50.475 / 50.475.
  - Geri Al'dan sonra özet devirden önceki özete eşit; cari 1000, kasa 50.475.
  - Yeniden başlatma sayısı: devirde 1, Geri Al'da 2.
  - Devir Raporu 76 satır; ekran = API = PDF = Excel.
  - Arşivdeki raporda Aralık tahsilatı 500,00; çalışma yılında Geçen Ay boş.
- **2.5.1 verisi** (v2.5.1'in gerçek koduyla API'den üretildi)

  | Kalem | Arşiv | Yeni yıl |
  |---|---|---|
  | Müşteri | 1.600 | 1.850 |
  | Tedarikçi | −600 | −600 |
  | Kasa | 21.400 | 21.350 |
  | Stok | 6 | 8 |
  | Çek EGE-1 | portföyde | portföyde |

  Arşivdeki cari kartı 1.600,00 gösterir.

Komşu e2e (UTC fee8664/779d746, İstanbul 660b096; hepsi YEŞİL):

| Senaryo | Her TZ'de |
|---|---|
| e2e | 50 |
| senaryo-211 | 59 |
| 221 | 28 |
| 220-yedek | 38 |
| tahsile-ver-220 | 140 |
| bkt2-rapor-merkezi | 48 |
| d4a11-rapor-merkezi | 22 |
| mi2-251 | 42 |
| ekstre-ayrinti-247 | 34 |
| sirket-canli-yetki-244 | 8 |

Tam `npm test` koşulmadı (görev gereği).

## 3. Mutant tablosu (`d5-mutant-1.tsv`, `d5-mutant-2.tsv`)

| Mutant | Değişiklik | Saf | e2e | Sonuç |
|---|---|---|---|---|
| M1 | İleri durduran nedene bakmaz | YAKALANDI | devir YAKALANDI | ✓ |
| M2 | Not sınırı `>=` (K hariç) | YAKALANDI | — | ✓ |
| M3 | Not hep 'tamamı' cümlesi | YAKALANDI | devir YAKALANDI | ✓ |
| M4 | Devirsiz dosyada da not | YAKALANDI | DOM YAKALANDI | ✓ |
| M5 | Geri Al ikinci onayı istemez | YAKALANDI | devir YAKALANDI | ✓ |
| M6 | Arşivde hofArchive yok | YAKALANDI | devir YAKALANDI (409 devir-closed) | ✓ |
| M7 | Arşivde yazma bayrakları düşmez | YAKALANDI | v251 YAKALANDI | ✓ |
| M8 | Yeniden başlatma beklenmez | — | devir YAŞADI | eksik test → SONRAKİ SÜRÜME |
| M9 | Şerit kenar çubuğunu örter | — | devir YAKALANDI | ✓ |

M8 neden yaşadı: sunucu 400 ms sonra yeniden başlıyor ve e2e yeniden başlatıcısı aynı süreçte kapatıp açıyor. Bekleyiş olmadan da sonraki istek çoğu zaman yeni sunucuya düşüyor. 3 sn'lik boşlukla da öldürülemedi.

## 4. Hız tablosu
ÖLÇÜLMEDİ (DOĞRULANMADI'ya bakın). Devirsiz dosyada eklenen istekler:
- `GET /api/workspace/ledger/lock`: sayfa başına bir kez (önbellekli).
- Yönetici ise seçici ve not için `GET /api/admin/devir/archives`: bir kez (önbellekli).

Rapor yolu ve sunucu hesabı değişmedi.

## 5. Ekran görüntüsü yolları (hepsine bakıldı)
- `docs/kanit/2026-12-04/d5-ekran/devir/`: 01–15, 11b, 12b (17 png)
- `docs/kanit/2026-12-04/d5-ekran/v251/`: 01–04
- `docs/kanit/2026-12-04/d5-ekran/devirsiz-yeni/` ve `devirsiz-eski/`: 01–05 (önce / sonra aynı)

## 6. EKRAN TABLOSU

| Ekran / adım | Durum | Ekran görüntüsü | Bakıldı | DERS 57 | Klavye |
|---|---|---|---|---|---|
| Durum (sekme açılışı) | GEÇTİ | devir/01-durum.png | evet | — | — |
| Başlangıç | GEÇTİ | devir/02-baslangic.png | evet | tarih seçici ↔ yıl kutusu aynı (e2e hesaplanmış stil); İleri ↔ Vazgeç aynı | değerler insan hızında yazıldı |
| Ön Denetim — durdurur | GEÇTİ | devir/03-on-denetim-durdurur.png | evet | Uyarılar başlığı nedenden ayrık (düzeltildi) | Enter adımı geçirmez |
| Nereye → KDV Mahsup | GEÇTİ | devir/04-nereye-kdv-mahsup.png | evet | — | tıklama |
| Ön Denetim — temiz | GEÇTİ | devir/05-on-denetim-temiz.png | evet | — | — |
| Ön İzleme / Devir Raporu | GEÇTİ | devir/06-on-izleme.png | evet | sayı sütun başlıkları sağda (düzeltildi) | — |
| Onay | GEÇTİ | devir/07-onay.png | evet | Devri Başlat ↔ Vazgeç | kod silinip yeniden yazıldı |
| İşlem (001 yeniden başlama) | GEÇTİ | devir/08-islem.png | evet | — | — |
| Sonuç | GEÇTİ (raporsuz, §11 D5 TUR 2'YE) | devir/09-sonuc.png | evet | — | — |
| Arşivde yazma reddi | GEÇTİ | devir/10-arsiv-yazma-reddi.png | evet | — | Escape kapatır |
| Arşiv görünümü | GEÇTİ | devir/11-arsiv.png | evet | şerit kenar çubuğunu örtmez (düzeltildi; M9) | — |
| Çalışma yılına dönüş | GEÇTİ | devir/11b-calisma-yili.png | evet | — | — |
| Bu dönem arşivde notu | GEÇTİ | devir/12-arsiv-notu.png | evet | Arşivi Aç komşu düğmelerle aynı | — |
| Notun Arşivi Aç'ı → arşivde rapor | GEÇTİ | devir/12b-arsivde-rapor.png | evet | — | — |
| Devri Geri Al formu | GEÇTİ | devir/13-geri-al-form.png | evet | sayı başlıkları sağda | GERİ AL / parola / gerekçe Tab ile |
| Geri Al sonucu | GEÇTİ | devir/14-geri-al-sonuc.png | evet | — | — |
| Yetkisiz (personel) | GEÇTİ: sekme yok, uç 403 | devir/15-yetkisiz.png | evet | — | — |
| 2.5.1 verisi ön denetim / ön izleme / sonuç / arşiv cari | GEÇTİ | v251/01–04 | evet | — | — |
| Devirsiz rapor / mizan / cari kartı | GEÇTİ (eski = yeni) | devirsiz-yeni ↔ devirsiz-eski 01–05 | evet | fark yok | — |

## 7. NEDEN TABLOSU (ekrandaki cümleler AYNEN; e2e `[ekrandaki neden]` günlüğünden)

| Cümle (AYNEN) | Hangi veriyle | Nereye → nereye götürdü |
|---|---|---|
| DURDURUR "KDV Mahsubu Yapılmamış Ay Var". Ne Oldu: "Aralık 2026 KDV mahsubu yapılmamış (Hesaplanan KDV 200,00 TL, İndirilecek KDV 0,00 TL)." Neden Duruyor: "Devredilen yılın günleri yeni yıl dosyasında kapalıdır; mahsup fişi devirden sonra yazılamaz ve devreden KDV yeni yıla geçmez, bu yüzden devir duruyor. Verileriniz değişmedi." Ne Yapmalı: "Devirden önce Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur ile Aralık 2026'yı mahsup edin, sonra devri yeniden başlatın." | Aralık 2026'da KDV'li satış, mahsupsuz | "Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur" → yeni sekmede KDV Mahsup penceresi, 2026-12 |
| Uyarı "Program Yeniden Başlatılacak": "İlk şirketin (001) devri programın yeniden başlatılmasını gerektirir." / "Devir sırasında öbür kullanıcıların bağlantısı kesilir." / "Devirden önce öbür kullanıcılara haber verin." | 001 | "Ayarlar › Yıl Sonu Devri" (ekran Yönetim'de; §9 BAŞ MİMAR) |
| Uyarı "Aralık Belgeleri Tamamlandı mı?": "Son işlem tarihinin üzerinden 5 gün geçti." / "Geç gelen Aralık belgesi devirden sonra yalnız Devri Yenile ile girilebilir." / "Aralık faturalarının geldiğini ve Aralık beyannamesinin verildiğini denetleyin." | sahte saat 05.01.2027 | "Faturalar" |
| "Devri durduran ${n} neden var. Hepsini giderip Yeniden Denetle'ye basın; ondan sonra devam edebilirsiniz." | DURDURUR varken (n=1) | — |
| "Ön denetim sürüyor; bitince devam edebilirsiniz." / "Denetim sürüyor; bitince devam edebilirsiniz." | iş sürerken | — |
| "Ön denetim tamamlanamadı; nedeni yukarıda. Düzeltip Yeniden Denetle'ye basın." | saf test (hata yanıtı) | — |
| "Cari bakiye tipini seçin." | saf test | — |
| "Onaylamak için kutuda şirket kodu (001) yazılı olmalı." | kod silindi | — |
| "Geri alma şu an yapılamaz; nedenleri yukarıda." | saf test (ön bilgi reddi) | — |
| "Şirket kodu (…) yazılı olmalı." / "Onay için GERİ AL yazın." / "Parolanızı yazın." / "Gerekçe en az 3 harf olmalı." | Geri Al formu adım adım | — |
| "Devirden sonra girilen 1 kaydın kaybolmasını kabul ettiğinizi işaretleyin." | devirden sonra 1 kayıt | — |
| "Devredilecek yıl yok: geçen yılın devri yapıldı. Yeni yılın devri, yıl bittikten sonra yapılır." | devirden sonra sekme | — |
| "Arşiv Yalnız Görüntülenir": sunucu "2026 arşivi yalnız görüntülenir; kayıt eklenemez, değiştirilemez, silinemez." + istemci "Kayıt girmek için çalışma yılına dönün." | arşivde zorla POST (403) | — |
| "Devir İşi Bulunamadı" (istemci yedeği; dört alan) | saf test (iş 404) | "Yedekler › Devir Yedekleri" |
| Not: "Bu dönemin hareketleri 2026 arşivinde: 2026 yılı 31.12.2026 tarihinde devredildi." / "Bu dönemin 31.12.2026 ve öncesine düşen hareketleri 2026 arşivinde: … burada o günlerden yalnız devir açılışı görünür." | Geçen Ay (tamamı) / Tüm Zamanlar (kısmi) | Arşivi Aç → `/?arsiv=2026`, aynı rapor aynı dönem |

Bütün cümleler kodsuz ve Türkçe. Sunucunun ileti kataloğundaki her ileti dört alanla çizilir (saf test, NASIL BOZULUR 1–2). Birden çok neden birlikte listelenir: 409 + `nedenler[3]` → üç kart (saf test, NASIL BOZULUR 4).

## 8. UÇ TABLOSU

| Uç | Adım | Kullanılan yanıt alanları | Eksik alan |
|---|---|---|---|
| GET /api/admin/devir/archives | durum, sonuç, Geri Al, seçici, not | archives[] (yıl, kesim, şirket, doğrulama) | arşiv bilgisi yönetici olmayana yok (D4c TUR 2) |
| POST /api/admin/devir/archives/verify | arşiv satırı Doğrula | — (sonra liste yeniden) | — |
| GET /api/admin/maintenance | durum, işlem (bakım kipi) | active[] | — |
| GET /api/companies, POST /api/companies/select | durum / arşiv açma | companies[] | — |
| GET /api/workspace/ledger/lock | not tabanı, durum | devirBase | — |
| POST /api/admin/devir/preview, GET preview/:id | Ön Denetim / Ön İzleme | durum, nedenler[] (dört alan + Nereye), uyarilar[], result.rapor | — |
| GET preview/:id/report.pdf, .xlsx | Ön İzleme indir | dosya | ölçülmüş (uygulanan) devir raporu ucu YOK, sonuçta rapor yok (D4c TUR 2) |
| POST uygula-dene, GET uygula-dene/:id | Onay öncesi deneme | durum, nedenler[] | — |
| POST uygula, GET uygula/:id | İşlem | durum, yedek, yenidenBaslatma | 001'den sonra iş 404 → arşiv listesinden okunur (NASIL BOZULUR 8) |
| GET geri-al/on-bilgi?company= | Geri Al formu | yil, yedek, sonrakiKayit, nedenler[] | "son Geri Al" bilgisi yok (D4c TUR 2) |
| POST geri-al, GET geri-al/:id | Geri Al | durum, nedenler[] (ikinci onay 409) | — |
| GET /api/health | yeniden başlama bekleyişi | sağlık yanıtı | — |

## 9. KULLANICIYA SORULMALI / BAŞ MİMAR KARARI GEREKİYOR

KULLANICIYA SORULMALI: yok. Bu turda para / defter kuralı değişmedi.

BAŞ MİMAR KARARI GEREKİYOR:
1. **Ekranın yeri.** Ekran Yönetim › Yıl Sonu Devri'de. Sunucunun ileti kataloğu ve d4c1 kılavuz cümlesi "Ayarlar › Yıl Sonu Devri" diyor.
   - Öneri: ekran Yönetim'de kalsın; katalog ve kılavuz cümlesi D4c TUR 2'de "Yönetim › Yıl Sonu Devri" olsun.
   - Ya da yer Ayarlar'a taşınsın.
2. **Denetle zorunlu mu?** Ön Denetim, İleri'den önce zorunlu.
   - Öneri: kalsın.
3. **Geri Al'da şirket kodu dolu gelsin mi?** Şu an dolu geliyor (Devir Onay ve Şirket Verisini Sıfırla ile aynı düzen).
   - Öneri: kalsın.
4. **Arşivde yazma bayrakları nerede düşsün?** Bugün okuma yetki listesi ve bayrak düşürme istemcide.
   - Öneri: sunucu arşiv örneği can*/editable = false göndersin (D4c TUR 2); istemcideki süzgeç ikinci kat olarak kalsın.

## 10. SONRAKİ SÜRÜME / DOĞRULANMADI / DENENMEYEN

SONRAKİ SÜRÜME: M8'i öldürecek test. Sunucu yeniden başlarken istek yarışını zorla üreten düzenek gerekiyor (ders 20).

DOĞRULANMADI:
- Devir-öncesi yedeğin adı gerçek saatle oluşuyor; testteki sahte saatle farkı yalnız adda (ders 14).
- Hız ölçülmedi (§4).

DENENMEYEN:
- 002'nin takaslı devri: ekranda yalnız 001 yürüdü.
- Evrak künyesi yalnız 2.5.1 verisinde (çek portföyde); ana e2e'de yok. Künyenin kendisi sunucu alanını bekliyor.
- Stok değeri: ekranda yalnız adet okundu.
- Windows (CI'de görülecek).
- Bayat ön izleme (NASIL BOZULUR 6).
- Tam `npm test`.

Uygulanan dersler: 2, 3, 12, 13 (sahte saat), 20 (M8 dürüst yazıldı), 23, 24, 33, 36, 39 (katı ikinci onay), 51, 54, 57, 58, 59.

## 11. 'D4c TUR 2'YE' (sunucu ihtiyaçları) ve 'D5 TUR 2'YE'

D4c TUR 2'YE:
1. Yönetici olmayan kullanıcıya arşiv bilgisi (seçici satırları ve not için okuma ucu).
2. Çekte `collection.archive` alanı (`label` + fiş no).
3. Uygulanmış devirin ölçülmüş Devir Raporu ucu (PDF/Excel dahil) ve "son Geri Al" bilgisi.
4. İleti kataloğu "Ayarlar › Yıl Sonu Devri" → ekranın yeri (§9-1).
5. Arşiv örneği can*/editable = false.

D5 TUR 2'YE:
1. KDV Özeti notu.
2. Kapatılacak Fatura / Mahsup Et seçicisi.
3. Devri Yenile ekranı.
4. whatsapp:batches "Nereye"si yalnız bildirim gösteriyor.
5. Arşivde "+ Sayfa" menüsü görünüyor. `hof-sessions.js` sınır dışında kaldı; sunucu 403 ile reddediyor.
6. Banka ve kasa raporlarında not.
7. Sonuç ekranında, sayfa yenilendikten sonra Devir Raporu yok (ön izleme belleği gidiyor; D4c ucuyla birlikte).

## 12. CI listesine eklenecek
- `test/devir-d5-saf.test.mjs`: npm test kümesine.
- e2e:
  - `test/e2e/senaryo-d5-devir-252.mjs`
  - `test/e2e/senaryo-d5-devirsiz-dom-252.mjs`
  - `test/e2e/senaryo-d5-v251-devir-252.mjs`: `D5_V251` ister (`git archive v2.5.1` kopyası; CI'de etiket çekilmeli).

## 13. KILAVUZ METNİ (tek parça; kılavuz dosyasına dokunulmadı)

> **Yıl Sonu Devri.** Yönetim › Yıl Sonu Devri'yi açın. Kesim gününü ve cari bakiye tipini seçip İleri'ye basın. Program önce ön denetim yapar: devri durduran bir neden varsa ne olduğunu, neden durduğunu, ne yapmanız gerektiğini ve nereye gideceğinizi yazar. Bağlantıya basıp sorunu giderin, sonra Yeniden Denetle'ye basın. Ön İzleme'de Devir Raporu'nu ekranda görün; isterseniz PDF ya da Excel olarak indirin. Onay kutusunda şirket kodu yazılıyken Devri Başlat'a basın. İlk şirkette (001) program devir sırasında yeniden başlar; öbür kullanıcılara önceden haber verin.
>
> Devirden önce:
> - Devirden önce Banka › POS'ta valörü yıl sonuna kadar olan POS tahsilatlarının bankaya geçişini işleyin. [TUR 12 birleşince yazılır]
> - Mahsubu yapılmamış KDV ayları: Raporlar › KDV Özeti › Sırayla Mahsup Et. [TUR 12 birleşince yazılır]
> - Ocak'ta fiyat değiştirmeden önce geçen yıla Dönem Kilidi koyun.
>
> **Arşiv.** Devredilen yılın kayıtları o yılın arşivindedir ve yalnız görüntülenir. Şirket seçicideki arşiv satırından ya da bir raporun üstündeki "bu dönem arşivde" notunun Arşivi Aç'ından açılır. Çalışma yılına üstteki şeritten dönülür.
>
> Devirden sonra Alacak Yaşlandırma açık faturaları asıl vadeleriyle gösterir; geçen yılın kapanmış hareketlerinin özeti en son dikkate alınır.
>
> Devri geri almak için: Ayarlar › Yıl Sonu Devri › Devri Geri Al. Yalnız son yapılan devir geri alınır. Program önce şirketin şu anki hâlinin yedeğini alır, sonra şirketi devirden önceki yedeğe döndürür. Devirden sonra girdiğiniz kayıtlar varsa sayısı gösterilir; bu kayıtlar 'Devri Geri Al Öncesi' yedeğinde kalır. İlk şirkette (001) program yeniden başlar.

Kılavuz notları:
- Geri Al cümlesi AYNEN alındı. Ekranın bugünkü yeri "Yönetim › Yıl Sonu Devri"; §9-1 kararıyla yol tek yerden düzeltilir.
- WhatsApp: devir için yeni kural yok (BAŞ MİMAR KARARI 02.12); kılavuza girmez.

## 14. DERS 59 TABLOSU

| Test | Beklenen sayı | Ayırt ettiği yanlış yollar | Ayırt edemediği |
|---|---|---|---|
| devir e2e, arşiv / yeni yıl cari | 700 / 1000 | açılışı yanlış yıla yazmak; ocak hareketini arşive koymak | — |
| devir e2e, Geri Al sonrası özet | devirden önceki özetle eşit; cari 1000 | yedeği yanlış andan dönmek; devir sonrası kaydı kaybetmeden sayarak bırakmak | — |
| not sınırı (saf) | K dahil; from > K → yok; to ≤ K → 'tamamı' | `>=` (M2); to'ya bakmamak (M3); kaynak ↔ hedef yıl | — |
| arşivdeki rapor | Aralık tahsilatı 500,00; çalışma yılında Geçen Ay boş | notun arşivi değil çalışma yılını açması | — |
| 2.5.1 verisi müşteri | 1.600 / 1.850 | çekin (keşide ≤ K, vade > K) açılışa yazılmaması ya da arşivde kalması (EGE-1 1.850'yi ayırır) | — |
| 2.5.1 verisi kasa | 21.400 / 21.350 | devir günü ↔ kesim günü karışıklığı (Ocak hareketi farkı) | — |
| 2.5.1 verisi stok | 6 / 8 | yalnız adet | değer okunmadı (DENENMEYEN) |
| Devir Raporu | 76 satır, ekran = PDF = Excel (Kod + Ad) | dışa aktarımda satır kaybı | tutarlar karşılaştırılmadı, yalnız Kod + Ad |
| M8 (yeniden başlatma) | — | — | 400 ms yarışı bu düzenekte zorlanamadı (SONRAKİ SÜRÜME) |

## 15. KURU BİRLEŞİM

| Komut | Çıkış kodu | Sonuç |
|---|---|---|
| `git merge-tree --write-tree claude/epic-thompson-w0lc2l HEAD` (epic = 64673e8ae) | 0 | tek ağaç 63c1fe61b, ÇAKIŞMASIZ |
| `git merge-tree --write-tree t252-d4a12-taban HEAD` (4c27bbf25) | 0 | tek ağaç 9184127b6, ÇAKIŞMASIZ |

## 16. Commit listesi, dal ucu, yeniden koşu komutları

Commit'ler (eskiden yeniye):
- 774d1628f — tasarım
- 2a223c5e2 — ekran, arşiv, not, Geri Al
- 5726d0a13
- 578255d63
- 29fd6b355 (K)
- b6d3a8cfc (K)
- dc99821cb
- 50e462fe9
- 9b52f62e4
- 5b166a65a
- 9d7d6a613
- 8e7bc406f
- 34f5ab8e8 (K)
- fee8664a0
- 019b2c922 (K)
- 779d746a7 — son ürün kodu
- 526e3c220
- 660b0960a (K)
- 52c75dffc (K)
- 2179c3d22
- a434b8557 (K)
- bu rapor commit'i

(K) = Kanıt commit'i.

Dal ucu: bu raporu taşıyan commit. `git ls-remote origin claude/ajan-252-d5` son iletide yazılı. Zorla gönderme hiç yapılmadı.

Ana oturumun yeniden koşacağı komutlar (iki TZ: `TZ=UTC` ve `TZ=Europe/Istanbul`; `HUKUK_LICENSE_URL=http://127.0.0.1:9`; `PLAYWRIGHT_BROWSERS_PATH=…/pw-1194`):
- `node --test test/devir-d5-saf.test.mjs test/yazim-duzeni.test.mjs test/platform-tasinabilirlik.test.mjs test/lisans-servisi-izolasyonu.test.mjs test/ci-kapi-listesi.test.mjs test/kanit-araci.test.mjs` → 153/153
- `node test/e2e/senaryo-d5-devir-252.mjs` → 76 (`EKRAN_DIR=<klasör>` ekran görüntüleri)
- `D5_DOM_OUT=<json> node test/e2e/senaryo-d5-devirsiz-dom-252.mjs` → 7; aynısı eski kopyada (`DEPO=<t252-d5-taban kopyası>`), iki JSON birebir aynı olmalı
- `D5_V251=<git archive v2.5.1 kopyası> node test/e2e/senaryo-d5-v251-devir-252.mjs` → 17
- Eski kod kırmızısı: `git archive t252-d5-taban | tar -x` kopyasına yeni testler kopyalanır → saf 78 başarısız; devir / v251 e2e `[data-devir-durum]` bekleyişinde düşer.
- Komşular: `npm run test:e2e`, `test:senaryo-211`, `test:senaryo-221`, `test:senaryo-220-yedek`, `test:senaryo-tahsile-ver-220`, `test:senaryo-bkt2-rapor-merkezi-252`, `node test/e2e/senaryo-d4a11-rapor-merkezi-252.mjs`, `test:senaryo-mi2-251`, `test:senaryo-ekstre-ayrinti-247`, `test:sirket-canli-yetki-244`.
- Mutant: `python3 scratchpad/d5/mutant.py` (worktree'yi /dev/shm kopyasına alır).
