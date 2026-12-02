# BKT-1 (2.5.2 birleşik küçük tur 1) — ajan raporu

Görev metni: docs/devir/2.5.2-DEVAM/bkt1-istem.txt · taban t252-bkt1-taban (9f560d9f) · tasarım notu (koddan önce) docs/devir/2.5.2-DEVAM/bkt1-tasarim.md.
Yalnız istemci (client/assets) değişti; sunucu, para, defter, borç sırası DEĞİŞMEDİ (`git diff t252-bkt1-taban -- server` boş). Yedek dalı: claude/ajan-252-bkt1.
Kanıt (ham çıktılar): docs/kanit/2026-12-02/bkt1-* · ekran görüntüleri docs/kanit/2026-12-02/bkt1-ekran/{once,sonra}/{cari,bildirim}/ (önce = taban, sonra = bu dal).

## 1. DEĞİŞEN GÖZLENEBİLİR DAVRANIŞLAR (önce → sonra)

1. **Cari → Tahsilat Dönemi → Tarih Aralığı, elle yazım** (kullanıcı 30.11 07:29): "15.06.2026" klavyeyle (tuş başı 120 ms) yazılınca
   önce: kutu yıl yazılırken her hanede yeniden kuruluyordu → son değer boş / "0002-06-01", sunucuya 3 ara yıllı istek (`from=0002-06-01&to=0002-06-15` …), liste
   o aralıkla yüklenmiyordu (Ahmet'in Tahsilat'ı ₺0,00; doğrusu 250) → sonra: son değer 2026-06-15, odak kutuda, ara yıllı istek 0, iki tarih için tek liste isteği,
   Tahsilat sütunu = veri tabanı (15.06.2026: 250; 01.01.2025–31.12.2025: Ahmet 400 / Ayla 600 / Deniz 0, Tahsilat kartı 1.000,00). Yazımda yükleme son tuştan
   700 ms sonra; Enter, Tab ya da kutudan çıkınca hemen; takvimden seçim bekletilmez (300 ms içinde yüklendi — önceki gibi). Yavaş yazımda (900 ms / tuş) da ara yıl
   uygulanmaz.
2. **Aynı yardımcıyla düzeltilen komşular** (gerçek klavye taraması, 30 kutu; tablo §3): Kasa → Tarih Aralığı Başlangıç (önce 3 ara yıllı Kasa isteği → 0);
   Çek / Senet Vade Başı / Vade Sonu (3 + 3 → 0); Fatura listesi Başlangıç / Bitiş (3 + 3 → 0); Fatura formu Tarih (3 ara yıllı `bank/balances?date=0002-…` + hesap → 0);
   Banka → POS → Satışlar Başlangıç / Bitiş (3 + 3 → 0); Yönetim → Sistem → Açılış Eşleştirme → Fiş Tarihi (önce son değer 2026-06-06 — yazılan tarih bozuluyordu
   → 2026-06-15). Bozulmayan 18 kutuya dokunulmadı.
3. **Tahsilat Dönemi satırının görünümü** (kullanıcı 30.11 07:35, DERS 57): dönem seçicisi ve iki tarih kutusu önce 16 px yazı, 23 / 24 px yükseklik, çerçevesiz
   (tarayıcı varsayılanı) → sonra üstteki süzgeçlerle aynı: 13 px, 36 px, 1 px çerçeve, 9 px köşe, odak çizgisi (Liste ve Grup Özeti; 1440 ve 390 px; tablo §4).
4. **Uzun bildirim, aynı ret ikinci kez (S-DKA-2 / ORTA-2)**: cari kartında Ödeme × → Sil → Değersiz Alacak reddi; kart kapatılıp açılır, aynı silme yeniden:
   önce görünen uzun bildirim 0 (×2 sayacı gizli bildirimde) → sonra 1 (×2), 1440 ve 390 px. Ret yerinde: ödeme satırı duruyor, bakiye değişmedi (kart yanıtından).
5. **Telefonda uzun bildirim (DÜŞÜK 3)**: 390 × 844 ve 360 × 640'ta bildirim görünürken pencerenin içeriği bildirimin yüksekliği kadar ek kaydırılabilir; iletinin
   söylediği düğmeler (Değersiz satırının ×'ı, kaydın ×'ı) ve reddedilen ödemenin ×'ı ekranın altına kaydırıldığında bildirimin ÜSTÜNDE (önce 390'da düğme alt 825 px,
   bildirim üst 456 px — altında; sonra düğme alt 538, bildirim üst 549); dar ekranda bildirim metni ekranın %26'sını geçmez (kendi içinde kayar).
6. **Kart açıkken bildirime Tab (DÜŞÜK 4)**: pencerenin son öğesinden Tab → bildirimin Kopyala → × → pencerenin ilk öğesi (Shift+Tab tersi); × Enter ile kapanır, odak
   pencereye döner (önce Tab pencerenin içinde dönüyordu: "pencere → pencere → pencere").
7. **KDV Özeti telefonda (DÜŞÜK 5)**: "Önceki Dönem İndirilecek KDV Azalışı (Ocak 2026)" kartı ve not kartları 320 / 360 / 390 px'te kesilmiyor, pencere yana kaymıyor
   (önce bütün rapor alanı pencereden taşıyordu: 390 px'te 316 px'lik alan, içerik 373 px — kök: Raporlar sekmeleri 510 px ve PDF / Yazdır / Excel grubu 329 px tek satır).
   Dar ekranda (≤ 720 px) ikisi satıra kırılır, uzun kart adı satıra kırılır. Masaüstü değişmedi.
8. **Mahsup Edilen Aylar telefonda (DÜŞÜK 6)**: ≤ 600 px'te her ay bir kart ("Hesaplanan (391) … ₺400,00" satırları, Durum rozeti, Geri Al kartın altında); tablo yana
   kaymıyor (önce 635 / 314 px → sonra 314 / 314; 360'ta 284 / 284; "Mahsuptan Sonra Değişti" rozetli ay dahil). Masaüstünde tablo aynı.
9. **WhatsApp DÜŞÜK-1**: Grup Özeti'nde "Bu Dönemde Ödeme Yapanlar" kaldırılıp Liste'ye geçilince, liste yanıtı gelene kadar (yapay 3 sn gecikme) önce 'Tümüne WhatsApp
   Ekstre / Mesaj' görünüyor, tıklanınca `whatsapp/targets` isteği all:true gidiyordu (ekranda 1 cari; istek süzgeçteki herkese) → sonra o arada düğmeler yok, "süzgeçteki
   hepsini seç" kutusu pasif, istek GİTMİYOR; yanıt gelince (4 cari) iki düğme geri, kutu etkin. Kural her bayat liste anında geçerli (durum sekmesi / süzgeç değişip yanıt
   beklenirken); o arada bir yoldan gönderim denenirse "Liste yeni süzgeçle yükleniyor; bitince yeniden deneyin." bildirimi.
10. **Grup Özeti ▸ klavye (UI/UX DÜŞÜK)**: ▸ üzerinde Enter önce Liste'ye geçiyordu → sonra alt grupları açar / kapatır; Space'ten sonra odak önce BODY'ye düşüyordu →
    sonra düğmede kalır. Alt grup satırında Enter bugünkü gibi Liste'ye geçer (1. Sınıf → 1 cari).

## 2. DEĞİŞEN DOSYALAR

- client/assets/hof-core.js — `HOF.fullDate`, `HOF.dateEntry` (yeni ortak yardımcı); odak anahtarlarına `data-group-toggle`; uzun bildirim: ikizde derinlik yenileme,
  `longToastSpace` (--hof-toast-space + odaktaki düğmeyi bildirimin üstüne kaydırma), `longToastStops` + pencere Tab döngüsü, ×'ta odağı geri verme.
- client/assets/hof-accounts.js — Tarih Aralığı yardımcıyla (`applyPeriodDate`), `swapPeriod` (yazım sürerken dönem satırı korunur, ipucu / min / max yerinde),
  `view.listQuery` + `listFresh` (WhatsApp DÜŞÜK-1), ▸ Enter.
- client/assets/hof-workspace.js (Kasa aralığı), hof-cheques.js (Vade Başı / Sonu), hof-invoices.js (liste tarihleri; fatura Tarih'inin yan işleri), hof-bank-pos.js
  (POS Satışları), hof-acilis-eslestirme.js (Fiş Tarihi; satır korunur) — aynı yardımcı.
- client/assets/hof-tax.js — Mahsup Edilen Aylar tablosuna `hof-tax-offsets` sınıfı ve hücre `data-label`'ları (yalnız görünüm; hesap / metin aynı).
- client/assets/hof-ui.css — dönem satırı ortak süzgeç kuralında; telefonda uzun bildirim payı; KDV Özeti dar ekran (sekmeler, dışa aktarım, kart adı); Mahsup Edilen
  Aylar telefonda kart.
- Yeni testler: test/e2e/senaryo-bkt1-cari-252.mjs, test/e2e/senaryo-bkt1-bildirim-252.mjs, test/e2e/tarih-elle-tarama-252.mjs, ortak yardımcı test/e2e/stil-uyum.mjs.

## 3. TARAMA TABLOSU (madde 2; `git grep -n 'type="date"' client/assets` — 12 dosya; her kutu gerçek klavyeyle, tarih-elle-tarama-252)

| Dosya:satır (taban) | Kutu | change / input'ta | Elle yazım (taban) | Sonra |
|---|---|---|---|---|
| hof-accounts.js:409 | Cari → Tahsilat Dönemi Başlangıç / Bitiş | render() pencereyi yeniden çizer + reload | BOZUK: değer boş, 0002 istek 3 | düzeltildi (yardımcı + satır korunur) |
| hof-workspace.js:652 | Kasa → Tarih Aralığı Başlangıç / Bitiş | load() her change'te (kutu kurulmaz) | değer doğru; başlangıçta ara yıllı Kasa isteği 3 | düzeltildi |
| hof-cheques.js:170–171 | Çek / Senet Vade Başı / Vade Sonu | loadList her change'te (çubuk korunuyordu) | değer doğru; ara yıllı istek 3 + 3 | düzeltildi |
| hof-invoices.js:379–380 | Fatura listesi Başlangıç / Bitiş | loadList her change'te | değer doğru; ara yıllı istek 3 + 3 | düzeltildi |
| hof-invoices.js:817 | Fatura formu Tarih | KDV dönemi, ödeme bölümü, tarihteki bakiyeler, hesap | değer doğru; `bank/balances?date=0002…` 3 | düzeltildi (yan işler `HOF.fullDate` ile) |
| hof-invoices.js:830, 836 | Sipariş / İrsaliye Tarihi | form değeri + hesap | doğru, istek 0 | dokunulmadı |
| hof-invoices.js:1381 | Ödeme → Çek / Senet satırı Vade | satır yeniden çizilmez (v2.0.23) | doğru | dokunulmadı |
| hof-invoices.js:1722, 1723 | Taksit İlk Vade, Vade Tarihi | satır yeniden çizilmez | doğru | dokunulmadı |
| hof-invoices.js:3970–3971 | Gelen e-Faturalar Başlangıç / Bitiş | yalnız görünüm durumu (Getir'le) | doğru | dokunulmadı |
| hof-bank.js:1670–1671 | Banka → Hareketler Başlangıç / Bitiş | kendi makul tarih kuralı + 700 ms (2.4.3 C7) | doğru | dokunulmadı |
| hof-bank-pos.js:533–534 | POS → Satışlar Başlangıç / Bitiş | rerender (çubuk korunuyordu) + reloadTab | değer doğru; ara yıllı istek 3 + 3 | düzeltildi |
| hof-bank-pos.js:196 | POS Ekle → Oranların Geçerlilik Başlangıcı | kayıtta okunur | doğru | dokunulmadı |
| hof-overview.js:364–365 | Raporlar özet Başlangıç / Bitiş | "Raporu Getir" ile | doğru | dokunulmadı |
| hof-overview.js:686 | Raporlar → Çek / Senet Vade Başı / Sonu | "Raporu Getir" ile | doğru | dokunulmadı |
| hof-report-center.js:247–248 | Rapor Merkezi Başlangıç / Bitiş | "Ön İzle" ile | doğru | dokunulmadı |
| hof-reports.js:191–192 | Tablo raporları Başlangıç / Bitiş | form gönderimi | doğru | dokunulmadı |
| hof-acilis-eslestirme.js:50 | Açılış Eşleştirme Fiş Tarihi | load(değer) + innerHTML + focus | BOZUK: son değer 2026-06-06 | düzeltildi (yardımcı + satır korunur) |
| hof-whatsapp-api.js:279–280 | WhatsApp Gönderimler Başlangıç / Bitiş | kendi tam tarih kuralı (2.4.8) | taramada DENENMEDİ (WhatsApp API bağlantısı gerekir); senaryo-whatsapp-gonder-248'in klavye adımı var | dokunulmadı |
| hof-plan-transfer.js:129 | Tablodan Aktar İlk Vade | load() → render() innerHTML (koddan: bozuk desen) | DENENMEDİ — özellik 2.4.5'ten beri üründe KAPALI (uçlar 410) | dokunulmadı (§8) |
| hof-ui.css:7479 | (CSS kuralı, kutu değil) | — | — | dönem satırı stili (§4) |

Sonra: 30 kutu bozuk 0, açılamayan 0, sayfa hatası 0 (iki TZ). Taban: 11 kutu kırmızı (yukarıdaki 'BOZUK' ve ara yıllı istek satırları), nedenleri ham çıktıda.

## 4. STİL TABLOSU (madde 3; DERS 57 — `controlStyles`: yazı ailesi, punto, yükseklik, çerçeve; kalınlık yalnız dökümde)

| Satır | Denetim | Önce (taban) | Sonra |
|---|---|---|---|
| Cari Liste / Grup Özeti — süzgeç satırı + Tahsilat Dönemi | select[data-period] | 16 px, 23 px, çerçeve 0 | 13 px, 36 px, 1 px (süzgeçlerle aynı) |
| 〃 | input[data-period-from] / [data-period-to] | 16 px, 24 px, çerçeve 0 | 13 px, 36 px, 1 px |
| 〃 | arama + 5 seçici (karşılaştırma tabanı) | 13 px, 36 px, 1 px | aynı |
| KDV Özeti parametre satırı (2.5.1) | 2 denetim | — | farklı 0 |
| KDV Mahsup Fişi ay seçicisi (2.5.1) | 1 denetim (satırda tek) | — | 12,5 px / 32 px (tek başına; karşılaştırılacak komşu yok) |
| Değersiz Alacak Yaz penceresi (2.5.1) | 3 denetim | — | farklı 0 |
| 12 ekranın tarih kutusu satırları (ekrandaki aynı satır) | 30 kutu | — | 28 satır farksız; 2 satırda 1 px yükseklik farkı (§8 SONRAKİ SÜRÜME): Fatura formu Saat 45 px / Tarih 44 px; Tablo raporları Durum / Sekme seçicileri 33 px / tarih 34 px (tabanda da aynı) |

Bilerek farklı: arama kutusunun yazı kalınlığı 600 (programın her yerindeki simgeli ortak arama kutusu — hof-ui.css `input[type=search]`); yardımcı kalınlığı yalnız döker.

## 5. YENİ ORTAK YARDIMCILAR

- `HOF.fullDate(değer)` (hof-core.js): YYYY-AA-GG ve yıl 1900–2999. Kullanım: hof-invoices.js (fatura Tarih yan işleri, iki yer), HOF.dateEntry içinde.
- `HOF.dateEntry(kök, seçici, uygula, { wait = 700 })` (hof-core.js): yalnız makul tam tarih ya da gerçekten boşaltılmış kutu uygulanır; klavyede son tuştan 700 ms sonra,
  takvimden seçimde hemen, Enter / kutudan çıkınca hemen; dönen `owns(öğe)`. Kullanım: hof-accounts.js (Tarih Aralığı), hof-workspace.js (Kasa), hof-cheques.js,
  hof-invoices.js (liste), hof-bank-pos.js (POS Satışları), hof-acilis-eslestirme.js (Fiş Tarihi). Banka Hareketleri ve WhatsApp Gönderimler'in kendi eşdeğer kuralları
  çalışıyor → dokunulmadı (ileride bu yardımcıya taşınabilir — SONRAKİ SÜRÜME).
- test/e2e/stil-uyum.mjs `controlStyles(page, kutular, { sameRowAs })`: DERS 57 hesaplanmış stil denetimi. Kullanım: senaryo-bkt1-cari-252 (Liste + Grup Özeti, 1440 / 390),
  senaryo-bkt1-bildirim-252 (KDV Özeti parametreleri, Mahsup ay seçicisi, Değersiz Alacak Yaz), tarih-elle-tarama-252 (30 kutunun ekrandaki satırı).

## 6. TESTLER — KIRMIZI / YEŞİL (iki TZ), KABUL SAYILARI

| Kayıt (docs/kanit/2026-12-02) | Kod | TZ | Sonuç |
|---|---|---|---|
| bkt1-cari-son-utc / -ist | bu dal (e4bdaba) | UTC / İstanbul | GEÇTİ 36/36 · 36/36 |
| bkt1-bildirim-son-utc / -ist | bu dal (e4bdaba) | UTC / İstanbul | GEÇTİ 23/23 · 23/23 |
| bkt1-tarama-yeni-utc / -ist | 477daaf (tarama dosyası ve dokunduğu kod o zamandan aynı) | UTC / İstanbul | GEÇTİ 30/30 · 30/30 |
| bkt1-cari-yeni-*, bkt1-bildirim-yeni-* | 477daaf (önceki test sürümü) | iki TZ | GEÇTİ 35/35, 22/22 |
| bkt1-cari-son-eski-utc | taban (ayrı kopya; yalnız yeni test dosyaları) | UTC | BAŞARISIZ 7/36 (beklenen) |
| bkt1-bildirim-son-eski-utc | taban | UTC | BAŞARISIZ 8/23 (beklenen) |
| bkt1-cari-eski-utc / -ist, bkt1-bildirim-eski-*, bkt1-tarama-eski-* | taban | iki TZ | BAŞARISIZ 7/35, 8/22, 19/30 (beklenen) |

Kırmızı NEDENLERİ (okundu — ders 38): stil satırında 16 px / 23–24 px / çerçeve 0; "15.06.2026" sonrası değer boş, "0002-06-01"; ara yıllı istek 3 (from=0002-06-01 …);
Tahsilat ₺0,00 ≠ 250; Tab ile bitişte odak BUTTON / BODY; WhatsApp 'Tümüne' düğmesi 2, hepsini seç etkin, targets all:true 1; ▸ Enter → Liste; aynı ret ikinci kez görünen 0;
telefonda düğme alt 825 > bildirim üst 456; Tab "pencere → pencere → pencere"; KDV Özeti not kartları ekran dışında, pencere yana kayıyor; Mahsup tablosu 635 / 314 px;
tarama: Kasa / Çek / Fatura / POS ara yıllı istek 3, Açılış Eşleştirme son değer 2026-06-06. Tabanda geçen adımlar: kurulum, "bitiş boşken neden", Bugün seçilince kutular
kalkar, yanıt gelince düğmeler (o anki), ilk ret görünür, 2.5.1 yeni denetimlerinin stili.

Sayılar önce / sonra (Cari Tahsilat Dönemi; veri tabanından): 15.06.2026 Ahmet 250 = 250; 2025 Ahmet 400 / Ayla 600 / Deniz 0, kart 1.000,00; canlı kayıt Bora 75 = 75;
01.03–31.12.2025 Ahmet 400 = 400. Taban aynı veride bu ekranlara ulaşamadı (yazım bozuk) — sayılar sunucudan geldiği ve sunucu değişmediği için aynıdır; komşu
senaryo-mi2-251 (2.5.1'in Tahsilat Dönemi sayıları) bu dalda §7'de.

## 7. KOMŞULAR (ders 10; `git grep` taraması)

Komşu listesi taramayla: istemci kaynağını okuyan birim testleri (`grep -l "hof-core|hof-accounts|hof-ui.css|hof-tax|hof-cheques|hof-invoices|hof-bank-pos|
hof-acilis-eslestirme|hof-workspace|client/assets" test/*.test.mjs` → 45 dosya) ve değişen seçicilere / yollara dokunan e2e'ler (`grep -l` data-period-from,
data-filter="from|to", data-from, data-pos-filter / pos/sales, data-match-date, issueDate, hof-toast-long, data-group-toggle, data-vat-root, hof-rc-summary,
data-select-all, waStatement, data-period="range" → 30 senaryo + run.mjs). Hepsi bu dalda (a35949e), kanit.mjs kayıtları docs/kanit/2026-12-02/bkt1-komsu-*:

| Kayıt | Sonuç |
|---|---|
| birim 45 dosya UTC / İstanbul | GEÇTİ 450/450 · 450/450 |
| senaryo-mi2-251 (2.5.1 Tahsilat Dönemi / Grup Özeti sayıları) | GEÇTİ 42/42; TABANDA da 42/42 — 42 denetim satırının metni (sayılar dahil) iki kodda BİREBİR aynı |
| suzgec-cubugu-yaris 10/10 · senaryo-ui251-gorunum 72/72 · senaryo-kdv-mahsup-sonrasi-251 57/57 · senaryo-kdv-devreden-251 14/14 · senaryo-kdv-zincir-251 12/12 · senaryo-kdv-donemi-250 23/23 | GEÇTİ |
| senaryo-acilis-eslestirme-250 29/29 · senaryo-iz1-kasa-acilis 21/21 · senaryo-duzeltme-kilidi-250 79/79 · senaryo-kasa-acilis-uyari-250 20/20 | GEÇTİ |
| senaryo-213 64/64 · 216 54/54 · 220 25/25 · 222 60/60 · 223 29/29 · 224 69/69 | GEÇTİ |
| senaryo-banka-210 429/429 · senaryo-banka-rapor-243 38/38 · senaryo-c7b-kabul-250 39/39 · senaryo-defter-243 33/33 · senaryo-iz32-230 41/41 · senaryo-pos-220 113/113 | GEÇTİ |
| gg244-numara-tarih-onay 40/40 · senaryo-is-akisi-248 184/184 · senaryo-raporlar 87/87 · senaryo-tarih-248 43/43 · uiux-b-243 58/58 | GEÇTİ |
| senaryo-whatsapp-gonder-248 189/189 (Gönderimler'in klavye adımı dahil) · senaryo-whatsapp 45/45 | GEÇTİ |
| run.mjs (ana e2e) | GEÇTİ 50/50 |

Parçalar (30 dk kuralı): birim (2 koşu, ~2 dk), e2e-1 (10 senaryo, 15:06–15:16), e2e-2 (10, 15:16–15:31), e2e-3 (10, 15:31–15:44), e2e-4 (run.mjs, 15:44–~15:58).
Eksik / yarım parça yok. Tek TZ (UTC) — e2e komşular; yeni testler iki TZ.

## 8. MUTANT TABLOSU (docs/kanit/2026-12-02/bkt1-mutasyon-*.txt; her mutant ayrı kopyada tek değişiklik, UTC)

| Mutant | Test | Sonuç |
|---|---|---|
| M1 HOF.fullDate her yılı kabul eder | cari | YAKALANDI (yavaş yazım: ara yıllı istek 3) — ilk sürümde YAŞADI, test eklendi |
| M2 dateEntry beklemez | cari | YAKALANDI (01.01.2025 → 2026-06-01; ilk denemede mutant sözdizimini bozmuştu, düzeltilip yeniden) |
| M3 dönem satırı korunmaz | cari | YAKALANDI (canlı yenileme: 0002-05-02) |
| M4 listFresh hep doğru | cari | YAKALANDI ('Tümüne' 2, hepsini seç etkin) |
| M5 ▸ Enter satıra uygulanır | cari | YAKALANDI (Liste'ye geçti) |
| M6 odak anahtarında data-group-toggle yok | cari | YAKALANDI (Space sonrası BODY) |
| M7 dönem satırı ortak stil dışında | cari | YAKALANDI (16 px) |
| M8 ikiz derinlik yenilenmez | bildirim | YAKALANDI (görünen 0) |
| M9 bildirim Tab döngüsünde değil | bildirim | YAKALANDI |
| M10 telefonda kaydırma payı yok | bildirim | YAKALANDI (düğme alt 825 > 549) |
| M11 KDV kartı satırdan geniş olabilir | bildirim | YAKALANDI (320 px) — ilk sürümde YAŞADI, 320 px adımı eklendi |
| M12 Mahsup tablosu telefonda kart değil | bildirim | YAKALANDI (512 / 314 px) |
| M13 Çek / Senet vade yardımcısız | tarama | YAKALANDI (ara yıllı istek) |
| M14 rapor alanı grid kuralı yok | bildirim | YAŞADI → kural gereksizdi, KODDAN ÇIKARILDI |
| M15 rapor sekmeleri kırılmaz | bildirim | YAKALANDI |
| M16 PDF / Yazdır / Excel grubu kırılmaz | bildirim | YAKALANDI |

## 9. HIZ

Sunucu değişmedi; istemci değişikliği ekrandan ölçüldü (docs/kanit/2026-12-02/bkt1-hiz.txt; betik scratchpad/bkt1/olc-cari-donem.mjs). Temiz 100 bin veri (1.484 cari,
102.295 cari satırı), her kod taze kopyada, özel kilit (`flock -x`), yük başta 1,34 / 1,61 (≤ 2 — GEÇERLİ). Süre: seçim → liste ekranda çizildi, 3 tekrar:

| Yol | Taban (ms) | Bu dal (ms) |
|---|---|---|
| Bu Ay seçimi | 1240, 1007, 953 · ortanca 1007 | 1039, 1006, 1019 · ortanca 1019 |
| Dönem Yok | 1182, 858, 958 · ortanca 958 | 1014, 1064, 881 · ortanca 1014 |
| Tarih Aralığı (takvim eşdeğeri, bitiş seçimi) | 1143, 1269, 1180 · ortanca 1180 | 1177, 884, 934 · ortanca 934 |

Fark ölçüm gürültüsü içinde (± %10–20); kötüleşme yok. Klavyeyle yazımda tasarım gereği son tuştan 700 ms bekleme vardır (tabanda bu yol hiç çalışmıyordu); istek sayısı
yazılan tarih başına 3 (ara yıllı) → ≤ 1.

## KULLANICIYA SORULMALI
Yok (para / kapama / "kime kaç kez" kuralına dokunulmadı; WhatsApp DÜŞÜK-1 baş mimar kararının (5) ilkesinin uygulanması — yeni kural değil).

## BAŞ MİMAR KARARI GEREKİYOR
1. Yazım beklemesi 700 ms (Banka Hareketleri 2.4.3 C7 ile aynı): elle yazılan tarihte liste son tuştan 0,7 sn sonra gelir (Enter / Tab hemen). Öneri: böyle kalsın.
2. Tablodan Aktar'ın İlk Vade kutusu (hof-plan-transfer.js:129) koddan bozuk desen ama özellik 2.4.5'ten beri üründe kapalı → dokunulmadı. Öneri: kod silinirken (2.6.0 planı) gider.

## SONRAKİ SÜRÜME (20.11 kuralı — programın sayısını / davranışını değiştirmeyen görünüm ayrıntıları)
- 1 px yükseklik farkı: Fatura formu Saat (45) / Tarih (44); Tablo raporları Durum / Sekme seçicileri (33) / tarih (34) — tabanda da aynı.
- Açılış Eşleştirme "Hedef Hesaplar" satırı ve POS Ekle "Komisyon Oranları" tablosundaki kutular tarayıcı varsayılanında (satır içinde kendi aralarında aynı; programın
  geri kalanından farklı görünüm) — tabanda da aynı.
- Banka Hareketleri ve WhatsApp Gönderimler'in kendi tarih kuralları ortak yardımcıya taşınabilir (davranış aynı).
- Raporlar penceresi (Rapor Merkezi) telefon düzeni: bu turda yalnız KDV Özeti'nin taşmasının kökü (sekmeler + dışa aktarım) düzeltildi; öbür raporlar telefonda ayrıca
  yürünmedi.

## DOĞRULANMADI
- Gelen e-Faturalar sekmesi e-Belge kapalıyken API'den (`HOF.invoices.open({ tab: "inbox" })`) açılınca bir kez "Maximum call stack size exceeded" sayfa hatası görüldü
  (taramanın ilk sürümü, edocEnabled verilmeden). Kullanıcı yolu yok (sekme e-Belge kapalıyken görünmez); yeniden üretilmedi.

## DENENMEYEN
- Gerçek takvim penceresinden tıklama (başsız tarayıcıda yerel takvim açılmaz) — eşdeğeri `fill` (tek change, tam değer, tuş yok) ile denendi.
- Yapıştırma (Ctrl+V) — Chromium tarih kutusu metin yapıştırmayı almıyor; denenmedi.
- Windows / Edge'de elle yazım (CI'nin e2e'si Linux Chromium) — ana oturum CI ile görür; tarih kutusunun bölüm sırası tarayıcı dilinden gelir (testlerde tarayıcı süreci
  LANG=tr_TR — başsız Chromium'da bağlamın locale'i yetmiyordu, "15062026" 2026-12-06 oluyordu).
- WhatsApp Gönderimler ve Tablodan Aktar kutuları taramada (yukarıda).
- Tam `npm test` (ana oturumda).

## CI LİSTESİNE EKLENECEK
test/e2e/senaryo-bkt1-cari-252.mjs, test/e2e/senaryo-bkt1-bildirim-252.mjs, test/e2e/tarih-elle-tarama-252.mjs (üçü de tarayıcıyı `LANG=tr_TR.UTF-8` ile açar).

## KILAVUZ METNİ ÖNERİSİ (kısa, "nasıl yapılır")
"Tarih kutusuna tarihi klavyeyle gün, ay, yıl sırasıyla yazabilirsiniz (ör. 15062026). Liste, yazmayı bitirdiğinizde ya da Enter'a / Tab'a bastığınızda güncellenir;
takvim simgesinden de seçebilirsiniz."

## ORTAM VE SÜREÇ NOTU (dürüstlük)
- Başlangıçta disk 1,5 GB'tı (5 GB sınırının altında): bütün test verisi ve tarayıcı geçici dosyaları /dev/shm'ye (TMPDIR=/dev/shm/bkt1-tmp) alındı; diske yalnız kanıt
  yazıldı. Sonda disk 11 GB boş.
- Ortak makinede yük çoğu zaman 4–7 arasıydı (öbür ajanlar). Görev metnindeki "4'ün üstündeyse tek seferlik bekle" uygulandı; birkaç koşu (mutasyon 1, M1–M14 ikinci tur,
  kanıt 'son' koşuları) yük 4,7–7,4 iken başladı — sonuçlar geçerli (zamana bağlı eşik yok; hız ölçümü ayrı ve yük ≤ 2 iken). Ana oturumun ORTAM DENETİMİ kuralına göre
  bu bir sapmadır; yazıyorum.
- Kanıt kayıtlarındaki "+N izlenmeyen" node_modules bağı ve rapor taslağıdır. Bildirim senaryosunun yalnız bir ileti metni (yana kayıyor / kaymıyor sözcüğü) kanıt
  koşusundan sonra düzeltildi; denetim mantığı aynı.
- Geçici kopyalar (/dev/shm/bkt1-eski, /dev/shm/bkt1-mut, /dev/shm/bkt1-tmp) silindi (tam yolla).

## COMMIT'LER
67c5635c tasarım notu · aece7a3b tarih yardımcısı + komşular + stil + WhatsApp + ▸ · 0a7a763c Cari senaryosu + stil-uyum · 6338f4e9 uzun bildirim + KDV telefon ·
a16d3ede tarama satır stili · 477daaf2 takvim bekletilmez · 38bb2398 testin dişi (yavaş yazım, 320 px), gereksiz grid kuralı çıktı · e4bdaba6 / a35949e0 / 6c86c59b /
13730e48 kanıt + rapor · (bu raporun son commit'i).

## ANA OTURUMUN YENİDEN KOŞACAĞI KOMUTLAR
Tarayıcı sürecine tr dili gerekir (testler kendisi `LANG=tr_TR.UTF-8` verir). Kök: dal ucu; eski kod: `git worktree add --detach <yer> t252-bkt1-taban` + yalnız şu dört
dosya kopyalanır: test/e2e/{senaryo-bkt1-cari-252,senaryo-bkt1-bildirim-252,tarih-elle-tarama-252,stil-uyum}.mjs.
```
for TZ in UTC Europe/Istanbul; do
  TZ=$TZ HUKUK_LICENSE_URL=http://127.0.0.1:9 node tools/kanit.mjs kos bkt1-cari-$TZ -- node --disable-warning=ExperimentalWarning test/e2e/senaryo-bkt1-cari-252.mjs
  TZ=$TZ HUKUK_LICENSE_URL=http://127.0.0.1:9 node tools/kanit.mjs kos bkt1-bildirim-$TZ -- node --disable-warning=ExperimentalWarning test/e2e/senaryo-bkt1-bildirim-252.mjs
  TZ=$TZ HUKUK_LICENSE_URL=http://127.0.0.1:9 node tools/kanit.mjs kos bkt1-tarama-$TZ -- node --disable-warning=ExperimentalWarning test/e2e/tarih-elle-tarama-252.mjs
done
# beklenen: yeni 36/36, 23/23, 30/30; taban 7/36, 8/23, 19/30 (nedenler §6)
# komşu: §7'deki 45 birim dosyası (node --test) + 30 senaryo + test/e2e/run.mjs
# hız: flock -x <olcum.lock> node <scratchpad>/bkt1/olc-cari-donem.mjs <kök> <temiz-100k kopyası> 3   (betik kanıtta: bkt1-olc-cari-donem.mjs.txt)
```
