# D5 TUR 1 — Yıl Sonu Devri ekranları: kısa tasarım ve "Nasıl bozulur?" (2.5.2, devir yerinin İKİNCİ ajanı)

Taban `t252-d5-taban` = 98108d85a (D4a TUR 6–11 birleşim ağacı + çalışma dalı). YALNIZ İSTEMCİ + testler; sunucu YAZILMAZ (D4a TUR 12 ve D4c TUR 2'nin). Sunucunun bugün
vermediği alan / uç KODLANMAZ — raporun 'D4c TUR 2'YE' başlığına; ekranda o parça ya görünmez ya da sunucunun verdiğiyle sınırlı kalır (uydurma veri yok). Kodu görmeyen kâhin
ajanlarına bu not VERİLMEZ (dosya / alan adı içerir).

## 0. Dosyalar
- YENİ `client/assets/hof-devir.js` — tek dosya, iki sayfada yüklenir:
  - Yönetim sayfasında (`admin.html`): "Yıl Sonu Devri" sekmesi (durum kutusu, beş adımlı sihirbaz, işlem, sonuç, Devri Geri Al penceresi, Devir Raporu ekranı).
  - Ana sayfada (`index.html`): arşiv kipi şeridi ve 403 / bakım iletileri, 'bu dönem arşivde' notunun ORTAK yardımcısı (`HOF.devirArsiv.not`), Nereye yönlendirmesinin ana sayfa tarafı
    (`?devirGit=<hedef>`), "Arşivi Aç"tan sonra raporun arşivde yeniden açılması.
  - Saf kısım (`/* D5-SAF-BASLA */ … /* D5-SAF-BITIS */`): ileti → HTML, Nereye hedef eşlemesi, aşama adları, adım kapıları, arşiv notunun kararı. Testler bu kısmı `node:vm` ile kaynaktan yükler.
- YENİ `client/assets/hof-devir.css` — bu işin bütün stili (ortak `hof-ui.css`'e YAZILMAZ; D4a TUR 12 birleşimi çakışmasın).
- `client/admin.html`: sekme düğmesi + boş panel + iki bağlantı satırı. `client/index.html`: iki bağlantı satırı. `client/assets/admin.js`: YALNIZ sekmenin girişi (sekme görünür olunca
  `HOF.devirEkrani.yukle()`).
- `client/assets/hof-core.js`: arşiv kipi — `HOF.archiveYear` (sayfa adresindeki `?arsiv=<yıl>`), `HOF.apiUrl` arşiv kipinde şirket isteklerine `hofArchive=<yıl>` ekler (hofCompany ile aynı
  yol kümesi; ortak katman yolları arşive gitmez — sunucu da `HUB_ONLY`'yi arşive yollamaz); 403 `archive-read-only` → olay `archive-read-only`; 503 `maintenance` (devir / Geri Al bakım kapısı)
  → olay `devir-maintenance`. Arşivsiz sayfada (adres parametresiz) HİÇBİR satırın davranışı değişmez: yeni dallar yalnız `HOF.archiveYear` doluyken ya da yeni kodlu yanıtlarda çalışır;
  mevcut olaylar (MAINTENANCE, LICENSE_READ_ONLY, SCHEMA_AHEAD) aynen.
- `client/assets/hof-boot.js`: arşiv kipinde (1) kullanıcının yetkileri YALNIZ OKUMA yetkilerine indirilir (ekran düğmelerinin hepsi `HOF.can` / `hof-can-*` ile çizildiği için yazma düğmeleri
  görünmez; tam liste `HOF.yetkilerTam`'da — şirket seçicinin arşiv satırları ve Nereye için), (2) arşiv açılamazsa (404 / 409 değişmiş / 503 bakım / şema) sunucunun cümlesiyle "Çalışma Yılına
  Dön" düğmeli ekran (çıkmaz yok), (3) arayüz paketinin kendi `fetch`'lerinde 403 `archive-read-only` ve 503 `maintenance` aynı olaylara bağlanır.
- `client/assets/hof-companies.js`: seçicide her şirketin altında arşiv satırları ("001 · Firma · 2026 (Arşiv)"), arşiv kipinde açık satır arşivdir; çalışma yılına dönüş.
- `client/assets/hof-devir-yedekleri.js`: Devir Yedekleri kartına "Yıl Sonu Devri'ne Git" bağlantısı.
- `client/assets/hof-cheques.js`: 'Bankada Tahsilde' etiketinde arşiv künyesi (alan yanıtta VARSA).
- Rapor ekranları (`hof-report-center.js`, `hof-accounts.js`, `hof-overview.js`): YALNIZ `HOF.devirArsiv?.not(...)` çağrısı (bir satır); başka davranış değişmez. `hof-reports.js`
  DEĞİŞMEZ: o dosya tablo (Excel / Sheets) kayıtlarının raporlarıdır — devir tablo kayıtlarını budamaz (G3 'Dokunulmaz'), dönem anlamı değişmez (tarama §6).

## 1. Ekran haritası — Yönetim › Yıl Sonu Devri (`admin.html#devir`, sekme `data-requires="system.manage"`)
Yer: Yönetim sayfasının yeni sekmesi. Sunucunun ileti kataloğu hedefin adını "Ayarlar › Yıl Sonu Devri" yazıyor; programda "Ayarlar" kenar çubuğunun Veri penceresidir (o dosya bu işin
DOSYA SINIRI dışında) ve devirle ilgili bütün yönetim ekranları (Devir Yedekleri, Dönem Kilidi, Mutabakat Testi) Yönetim'dedir → BAŞ MİMAR KARARI GEREKİYOR (öneri: ekran Yönetim'de kalır,
ileti kataloğunda ad "Yönetim › Yıl Sonu Devri" olur — D4c TUR 2'nin ileti dosyası).

| Bölüm / adım | Düğme / alan | Uç | Okunan alan |
|---|---|---|---|
| Durum kutusu | Şirket (sayfanın şirketi), arşivler tablosu (Yıl, Son İşlem Tarihi, Devir Anı, Yapan, Durum), Doğrula, Arşivi Aç, Devri Geri Al (yalnız arşivi olan şirkette), Devir Yedekleri'ne Git, Devri Başlat | `GET /api/admin/devir/archives`, `POST …/archives/verify`, `GET /api/admin/maintenance`, `GET /api/companies` | `archives[] { companyId, companyLabel, year, cutoff, createdAt, createdBy, status, statusLabel, runId }`, `orphans[]`; `active[] { companyId, reason, by, label, at }`, `lastAborted` |
| 1 Başlangıç | Oluşturulacak Çalışma Yılı (salt okunur, K + 1), Devir İçin Son İşlem Tarihi (yalnız geçmiş yıl sonları — açılır liste), bilgi cümlesi (plan §1: "Bu tarihe kadarki kayıtlar <Y> arşivine, sonrası <Y+1>'e geçer.") | — (bugün: `GET /api/workspace/ledger/lock` `today`; yoksa tarayıcı saati) | `today` |
| 2 Ön Denetim | Ön denetim sonucu (DURDURUR hepsi birlikte, her biri dört alan + Nereye; UYARIR ayrı başlıkta), Yeniden Denetle, İleri (DURDURUR varken PASİF + nedeni görünür yazı) | `POST /api/admin/devir/preview` { company, cutoff, option }, `GET …/preview/:id` (yoklama) | `state`, `asama`, `stale`, `error.ileti`, `result.onDenetim { durdurur[], uyarir[] }` |
| 3 Seçenekler | Cari Bakiye Tipi (◉ Borç ve Alacakları Aktar · ○ Sadece Bakiyeyi Aktar), Stok Değeri (bilgi: Ağırlıklı Ortalama Alış Fiyatı — tek seçenek) | — | sunucunun `DEVIR_OPTIONS`'ı iki seçenek (`borc-alacak`, `sadece-bakiye`) |
| 4 Ön İzleme | Aktarılacak sayılar (Devir Raporu'nun "Özet" satırları + kutuları), Devir Raporu tablosu (ekranda), PDF, Excel, Denetle (kuru koşu — isteğe bağlı) | seçenek değiştiyse yeni `preview`; `GET …/preview/:id/report.pdf|xlsx`; `POST /api/admin/devir/uygula-dene` + `GET …/uygula-dene/:id` | `result.rapor { title, subtitle, headers, rows, summary, sections }`, `result.zamanlama` |
| 5 Onay | Şirket, Kaynak Dönem (≤ 31.12.Y), Hedef Dönem (01.01.Y+1'den), zorunlu yedek bilgisi, 001'de "program yeniden başlar", onay kutusu ŞİRKET KODUYLA DOLU gelir (Şirket Verisini Sıfırla düzeni), Devri Başlat | `POST /api/admin/devir/uygula` { company, cutoff, option, previewId } | 409 → `ileti` / `nedenler[]` |
| İşlem | Aşama çubuğu + aşama adı; sekme görünürken 1 sn, görünmezken 5 sn yoklama; 001'de yeniden başlatma bekleyişi | `GET /api/admin/devir/uygula/:id`; 001: `GET /api/health` + yeniden durum | `state`, `asama`, `takas.yenidenBaslatma`, `uyarilar[]`, `nedenler[]`, `canli.ayni`, `yedek` |
| Sonuç | Başarı: yıl, kesim, devir yedeği, uyarılar; Devir Raporu ekranda (ön izlemenin raporu) + PDF + Excel; "<Y+1> Çalışma Yılına Geç", "<Y> Arşivini Aç". Durma: nedenler dört alanla + güvence (sunucudan geldiği gibi) | önceki uçlar | aynı |
| Devri Geri Al penceresi | Ön bilgi (yıl, kesim, devir anı, devir öncesi yedeğin adı / tarihi / boyu, "devirden sonra girilen kayıt" tablosu tür → Eklenen / Değişen / Silinen + toplam, 001'de "Program yeniden başlatılacak", durduran nedenler hepsi birlikte), Şirket Kodu (dolu gelir), "GERİ AL" yazımı, Parola, Gerekçe, kayıt varsa İKİNCİ onay ("N kaydın kaybolmasını kabul ediyorum"), Geri Al, Vazgeç; iş durumu (aşamalar), uyarılar | `GET /api/admin/devir/geri-al/on-bilgi?company=`, `POST /api/admin/devir/geri-al`, `GET …/geri-al/:id` | `yil, kesim, devirAni, yedek { ad, alindi, boy }, sonrakiKayit { toplam, tablolar[] }, ikinciOnayGerekli, yenidenBaslatma, onay { kod, sozcuk }, nedenler[]`; iş: `state, asama, uyarilar[], nedenler[]` |

Kuru koşu ↔ takaslı uç (d4b1 / d4b2): takaslı uç (`uygula`) kopyada üret → doğrula → takas eder; doğrulama tutmazsa canlıya dokunmadan durur. Kuru koşu aynı işi takassız yapar ama
bakım kipi açar (öbür kullanıcılar o sırada kayıt giremez) ve KALICI bir devir yedeği alır (budanmaz). Bu yüzden 'Denetle' Ön İzleme'de İSTEĞE BAĞLI bir düğmedir (açıklamasıyla); Onay'daki
'Devri Başlat' takaslı uçtur. Devri Başlat'ın kendisi de kopyada doğruladığından kuru koşu zorunlu yapılmadı (BAŞ MİMAR KARARI GEREKİYOR olarak raporda: zorunlu olsun mu).

## 2. Adım durumları
Her adım: yükleniyor (aria-busy + "Hesaplanıyor…"), boş (veri yoksa "aktarılacak kalem yok" — ön izleme sayıları 0), engel var (DURDURUR: İleri pasif + görünür neden yazısı), uyarı var
(ayrı başlık, İleri açık), hata (sunucunun dört alanlı iletisi; ileti yoksa sunucu cümlesi; iç kod / İngilizce gösterilmez), ağ koptu (durum 0: "Sunucuya ulaşılamadı…" + Yeniden Dene;
yoklama sürer, iş kimliği saklı).

## 3. Sayfa yenilemede işe yeniden bağlanma
- Süren işin kimliği `sessionStorage` `hof-devir-is` = { tur: "devir" | "dene" | "geri-al", id, company, yil, an } (ön izleme: `hof-devir-sihirbaz` = { adim, cutoff, option, previewId }).
  Sekme yeniden açılınca iş yoklanır; 404 (program yeniden başladı — 001) → durum arşiv listesinden okunur: o yılın arşivi kayıtlıysa "devir tamamlandı" (Geri Al'da: arşiv yoksa "geri alındı"),
  değilse sunucunun 404 iletisi (dört alan) gösterilir.
- İki yönetici aynı anda: ikinci yöneticinin ön izlemesi sürene katılır (`joined`), başlatması 409 `devir-suruyor` (dört alan) — ekranda olduğu gibi. Durum kutusu bakım listesinden "devir sürüyor"
  satırını gösterir (yapan, an).
- Yönetici olmayan: sekme görünmez (`data-requires`), uç 403 (sunucu) — ekran istek atmaz.
- 001: takas / Geri Al program yeniden başlatır; ekran "Program yeniden başlatılıyor" + `/api/health` yoklaması (yeni süreç = `startedAt` değişir ya da iş 404) → durum yeniden okunur.
  Ana sayfadaki kullanıcılar bu sırada mevcut "Sunucu yeniden başlatılıyor" penceresini görür (değişmedi).
- Devir sürerken öbür kullanıcı: yazma 503 `maintenance` + dört alanlı ileti → ana sayfada bir kez "Şirket Bakımda" kutusu (Ne Oldu / Neden / Ne Yapmalı; yönetici için Nereye). Mevcut
  hata bildirimi aynen.

## 4. Arşiv görünümü
- Giriş: şirket seçicinin arşiv satırı (yalnız yönetici — arşiv listesi bugün yalnız `system.manage` uçta; öbür kullanıcılar için alan 'D4c TUR 2'YE'), durum kutusunun "Arşivi Aç"ı, Sonuç'un
  "<Y> Arşivini Aç"ı, raporların 'bu dönem arşivde' notunun "Arşivi Aç"ı. Hepsi aynı adres: `/?arsiv=<yıl>` (+ şirket farklıysa önce `POST /api/companies/select`).
- Kip: `HOF.archiveYear`; her şirket isteği `hofArchive=<yıl>` taşır (arayüz paketi, indirme bağlantıları, `window.open`, canlı olay akışı dahil — hepsi `HOF.apiUrl`'den geçer). Üstte kapatılamaz
  şerit: "<yıl> Arşivi — Yalnız Görüntüleme" + "<kod · ad> · Son İşlem Tarihi <kesim>" + "Çalışma Yılına Dön". Yazma düğmeleri görünmez (yetki indirimi); yine de 403 dönerse sunucunun
  cümlesi pencerede (çıkmaz yok: "Çalışma Yılına Dön" düğmesiyle). Değişmiş arşiv (409 `archive-changed`), daha yeni sürümün arşivi (şema uyarısı) ve bakım (503) açılışta sunucunun cümlesiyle.
- Canlı olay akışı: arşiv örneğinin kendi akışı (yazma olmadığı için olay gelmez); sorun çıkarsa kapatılır — yürüyüşte bakılır (raporda).

## 5. 'Bu dönem arşivde' notu (TEK ortak yardımcı `HOF.devirArsiv.not(kap, { from, to, rapor })`)
- Kaynak: `GET /api/workspace/ledger/lock` → `devirBase` (kapanmış yılın kesim günü; devirsiz dosyada boş). Sayfa başına bir kez okunur (devir / Geri Al olayıyla yenilenir). Yetkisi olmayan
  (403) kullanıcıda not çıkmaz.
- Karar (saf): devirBase boşsa → HİÇBİR şey eklenmez (devirsiz dosyada DOM aynen). Dönemin başı boş (Tümü) ya da başı ≤ devirBase → not: "<Y> yılı <kesim> tarihinde devredildi; bu dönemin
  <kesim> ve öncesine düşen hareketleri <Y> arşivinde." + "Arşivi Aç". Dönemin tamamı ≤ devirBase ise cümle "bu dönemin hareketleri <Y> arşivinde" olur. Arşiv kipinde not çıkmaz.
- "Arşivi Aç": rapor ve süzgeç (`sessionStorage` `hof-devir-arsiv-ac` = { tur, id, from, to, hesap }) saklanır → `/?arsiv=<Y>`; arşiv kipinde açılışta aynı rapor aynı süzgeçle açılır
  (Rapor Merkezi: `HOF.reportCenter.open`; cari: `HOF.accounts.open(id)`); açılamazsa arşivin ana ekranı.
- Ekranlar (tarama §6): Rapor Merkezi'nin bütün raporları (KDV Özeti HARİÇ — D5 TUR 2), Cari kartının ekstresi, Genel Bakış (dönem göstergeleri). Arşiv yılı = dönemin başının yılı ile
  devirBase yılından küçüğü (önceki yılların arşivi yoksa sunucu 404 cümlesi + Çalışma Yılına Dön).

## 6. Tarama (hangi rapor ekranları — `git grep -n "from=\|data-param=\"from\"\|period" client/assets`)
Tablo raporda (§ rapor 'TARAMA'). Özet: Rapor Merkezi (hof-report-center.js — tarih aralıklı bütün para raporları), Cari ekstre (hof-accounts.js — kartın ekstre aralığı), Genel Bakış
(hof-overview.js — dönem göstergeleri), KDV Özeti (hof-tax.js — D5 TUR 2, bu turda YAZILMAZ), Banka raporları (hof-bank.js — DOSYA SINIRI dışında → 'D5 TUR 2'YE'), Kasa (hof-workspace.js —
yalnız arşiv kipi dosyası; kasa raporu notu 'D5 TUR 2'YE'), Tablo raporları (hof-reports.js — devirden etkilenmez, DEĞİŞMEZ).

## 7. Nereye (DEVIR_TARGETS `hedef` anahtarı → ekran)
Eşleme saf kısımda tek tabloda; bilinmeyen hedef → yalnız ekran adı yazı olarak (bağlantısız). Yönetim hedefleri aynı sayfada sekmeye geçer (`#system`, `#backups`, `#devir`); ana sayfa
hedefleri YENİ SEKMEDE `/?devirGit=<hedef>` (sihirbaz açık kalır; kullanıcı düzeltip döner, "Yeniden Denetle"). Ana sayfada `devirGit` okunur, mevcut istemci işlevi çağrılır (hedef dosyası
DEĞİŞMEZ): faturalar → `HOF.invoices.open({ tab })`, KDV Mahsup Fişi → `HOF.vatOffset({})`, banka → `HOF.bank.open({ tab | legacy })`, cari → `HOF.accounts.open(kimlik?)`, kasa →
`HOF.workspace.openCash()`, stok → `HOF.stock.open()`, taksitler → `HOF.plans.open?.()`, WhatsApp → `HOF.whatsapp.open?.()`, Ana Defter mutabakatı → Rapor Merkezi (`HOF.reportCenter.open`).
İşlev yoksa hedef adı bildirimle yazılır ve raporda 'D5 TUR 2'YE'.

## 8. Klavye ve dar ekran
Sihirbaz bir `<form>`: Enter = İleri (pasifse çalışmaz), Esc = Vazgeç (sihirbazdan durum kutusuna; onaylı), Tab sırası DOM sırası (adım başlığı → içerik → Nereye bağlantıları → Geri → İleri).
Geri Al penceresi programın pencere düzeniyle (Esc kapatır, Enter Geri Al — pasifken çalışmaz). 720 px altında adım şeridi alt alta; rapor tablosu kendi kutusunda yatay kayar, uzun hücreler
sarılır ('Ayrıntı:' hücresi en çok 12 satırlık kaydırmalı kutu; sayfa taşmaz).

## 9. NASIL BOZULUR? (testler buradan)
1. Sunucu yeni bir neden kodu ekler → ekran kod listesine bağlıysa göstermez. (Genel bileşen; kalıcı test: sunucunun ileti kataloğunun HER iletisi dört alanla, kodsuz çizilir.)
2. İleti alanlarından biri boş / yok (eski ileti, yalnız `metin`) → "undefined" ya da boş başlık. (Test: alan eksik iletiler.)
3. `tamListe` 4.775 karakter → sayfa yana taşar. (e2e: hesaplanmış genişlik ≤ kap.)
4. Birden çok neden → yalnız ilki görünür (409 gövdesinin `nedenler`'i yerine `ileti`). (Test: 409 + `nedenler[3]` → üç kart.)
5. DURDURUR varken klavyeyle Enter → İleri çalışır. (e2e: Enter basılır, adım değişmez.)
6. Ön izlemeden sonra veri değişir → takaslı uç 409 bayat → ekran eski ön izlemeyle "Devri Başlat"ı yeniden dener. (Ekran ön izlemeyi yeniden başlatır; e2e'de bayat ileti görülür.)
7. Sekme yenilenir (iş sürerken) → yeni iş başlatılır / ekran boş. (e2e: devir sürerken sayfa yenilenir → aynı iş yoklanır.)
8. 001 yeniden başlar → iş 404 → ekran "bulunamadı" der ama devir olmuştur. (Arşiv listesinden okunur.)
9. Arşiv kipinde bir yazma düğmesi görünür ve basılınca sessiz hata. (e2e: arşivde cari kartında yazma düğmesi sayısı 0; zorla POST → 403 cümlesi pencerede.)
10. Arşiv kipi ortak katman isteğine `hofArchive` ekler → giriş / şirket listesi bozulur. (Saf test: `apiUrl` ortak yollarda parametresiz.)
11. Arşivsiz sayfada `apiUrl` / yetkiler değişir → bütün program etkilenir. (Saf test: archiveYear boşken çıktı eski kodla aynı; e2e devirsiz DOM karşılaştırması.)
12. Devirsiz dosyada rapor ekranına not ya da boş kap eklenir → DOM farkı. (e2e: eski kod ↔ yeni kod DOM özeti aynı.)
13. Not yanlış yılın arşivini açar (kaynak ↔ hedef yıl karışıklığı). (Ders 59: K = 31.12.2026, işlem 05.01.2027 — not "2026 yılı 31.12.2026"; arşiv yılı 2026, çalışma yılı 2027.)
14. Kesim günü ↔ vade ↔ devir günü karışıklığı (ders 59): ön izleme "Açık Fatura" tutarı, faturanın vadesi (Ocak) ve devir günü (05.01) farklı günlerde; ekrandaki sayılar veri tabanından okunanla.
15. Onay kutusu boş gelir / yanlış şirket kodu → Devri Başlat pasif kalmalı. (e2e: kutu dolu gelir; silinince pasif + neden yazısı.)
16. Geri Al ikinci onaysız → 409 → ekran sayıyı göstermez. (e2e: kayıt girildikten sonra ikinci onay kutusu sayıyla.)
17. Yönetici olmayan sekmeyi görür / uç çağrılır. (e2e: personel hesabıyla sekme yok, uç 403.)
18. Yoklama sekme görünmezken saniyede bir sürer (gereksiz yük). (Saf test: aralık kuralı.)
19. Rapor ekranında not her canlı yenilemede çoğalır. (Yardımcı tek düğüm — varsa yerinde günceller.)
20. Arşivde `?arsiv=` kalıcı olur, kullanıcı çalışma yılına dönemez. (Şerit + seçici; e2e dönüş.)
21. Nereye yeni sekme açılmaz / yanlış ekran. (e2e: KDV Mahsup Fişi penceresi açılır.)
22. Yazım düzeni: yeni pencere / düğme / sütun adları (her sözcüğün ilk harfi büyük). (test/yazim-duzeni + senaryo-211 komşu.)
23. Ders 57: yeni düğmeler komşularından farklı punto / yükseklik. (e2e hesaplanmış stil.)
