# Teklif → Sipariş: SUNUCU HARİTASI (kod okundu, hiçbir şey koşulmadı; ağaç d4ac996a8)
Kısaltma: `R/` = server/routes/, `L/` = server/lib/, `T/` = test/. Programda bugün teklif / sipariş tablosu, ucu, yetkisi YOK. Var olan: taslak faturanın "PROFORMA" baskısı ve faturada "Sipariş No / Tarihi" metin alanı.

## 1) HAZIR PARÇA
| Parça, yer | Teklifte kullanımı | Uymayan yanı |
|---|---|---|
| Hesap: `computeInvoice` L/invoice-math.mjs:251 (kalem, KDV, iskonto, genel iskonto; en çok 500 kalem) | Aynen; teklif toplamı = fatura toplamı | Hata metni "Faturaya en az bir kalem" (:252) |
| Taslak fatura ("proforma") L/invoice-pdf.mjs:35, :242 | PDF çizimi örnek | Cari zorunlu (`accountOf` R/invoices.mjs:1895), numarası yok, yıl sonu devrini durdurur (L/devir/preflight.mjs:329). Teklif bunun ÜSTÜNE kurulamaz |
| `documentInput` R/invoices.mjs:2034 | Yalnız siparişten faturaya geçişte | Fatura türü ve cari ister; teklif kendi denetimini yazar |
| Faturanın sipariş alanı: L/migrations.mjs:968, R/invoices.mjs:2120, baskı L/invoice-pdf.mjs:152, e-Belge L/einvoice/ubl-tr.mjs:237 | Siparişten açılan faturaya no ve tarih yazılır; PDF ve e-Belge'de kendiliğinden çıkar | Serbest metin, kimlik bağı değil |
| Alıcı bilgisinin kopyası `partySnapshot` R/invoices.mjs:1979 | Aynı alanlar teklifte de saklanır (cari sonra değişse teklif değişmez) | Cari nesnesi ister, dışa açık değil; carisiz firmanın alanları elle |
| Başlık `createReportHeader().pdf()` / `.preamble()` L/report-header.mjs:61 | S-258-4 (kendi Tabela Adı) hazır: PDF ve Excel aynı ayardan | Fatura bunu BİLEREK kullanmaz (:10); teklif PDF'i fatura kalıbından kopyalanırsa Tabela Adı düşer |
| Excel `buildXlsx` L/xlsx-write.mjs:116 · liste PDF'i `tablePdf` L/report-pdf.mjs:89 | Teklif Excel'i ve liste dökümü | Teklif belgesinin iki taraflı üst bölümü yok, eklenir |
| İstek kimliği `createIdempotency` L/idempotency.mjs:133; örnek R/invoices.mjs:280, 4657, 4688 | Kaydet, Kabul Et, Faturaya Dönüştür: kapsam adı + `remember` yazımla AYNI işlemde | Kapsam elle yazılır; unutulursa çift tıklama iki sipariş açar |
| Sürüm denetimi `assertRowVersion` L/row-version.mjs:36 | İki kişi aynı teklifi düzeltirse 409 | Tablo listesi sabit (:14); `rowVersion` için yeni tablo eklenir |
| Dönem L/period.mjs: `isIsoDate` :16, `dueDate` :129 (tarihten önce olamaz) | Teklif ve geçerlilik tarihi | `movementDate` :109 UYMAZ: ileri tarihi reddeder ve kilide bakar |
| Yumuşak silme + Silinenler: `deletedList` / `restoreDeleted` (R/accounts.mjs:2786, 2799; çağıran R/trash.mjs:195-197, 338-348) | Teklif ve sipariş için en kısa yol (`deleted_at`) | Aşağıda T8 |
| Son fiyat, ürün arama uçları R/invoices.mjs:4541, 4562 | Teklif satırında ürün seçme | `invoices.view` ister; faturayı görmeyen satışçıda 403 |
| Kart tablosu örneği R/staff.mjs:203-264 (para yazmayan CRUD + iz + olay) | İskelet | Silmesi kalıcı (:259), örnek alınmaz |

### Numara
- Fatura: seri + yıl + 9 hane; sıradaki = en büyük + 1, ayrılmış taban ve ayar (`nextNumber` R/invoices.mjs:2398). Silinen kâğıt / fiş numarası `invoice.numberFloor` ayarında tutulur (`reserveNumber` :2374, `mergeFloor` L/number-floor.mjs:29).
- Teklif için EN BASİTİ: kendi tablosunda `year, seq` + tekil dizin; silme yumuşak olduğundan MAX(seq) silineni de sayar → numara kendiliğinden kullanılmış kalır, ayrı taban gerekmez. "Numara–tarih sırası" kuralı (:2417) yasal belge içindir, teklife konmaz.
- Eski yedeğe dönülünce verilmiş numara yeniden verilebilir. Bankada sayaç korunur (L/company-backups.mjs:48-50, 193-197), faturada yalnız uyarı çıkar (:52-58).

### Cari açma (teklif kabulü)
- "+ Yeni Cari" = `POST /api/workspace/accounts` (R/accounts.mjs:1019), yetki `accounts.manage`. DİKKAT: bu uç aynı ad / telefon / vergi no'yu DENETLEMEZ, yalnız Cari No ve tablo kaydı bağını denetler (:1024, :879). "Aynı adlı cari var" sorusu YALNIZ ekranda (client/assets/hof-accounts.js:827, 1183).
- Sunucuda hazır eşleştirme: vergi no `findByTaxNo` :2517 · ad + telefon `matchExisting` :2101 (dışa açık değil) · Türkçe harf duyarlı ad `personIndex` :2126, `matchName` :2150 (açık, :2938).
- `taxIdentity.createForParty` :2528 vergi no'lu firmayı bulur ya da açar; varsayılan türü TEDARİKÇİ ("customer" verilmeli) ve vergi no boşsa ada bakmadan YENİ cari açar.
- 11111111111 (Nihai Tüketici) vergi no eşleşmesine sokulmaz; yoksa adı belli müşteri ortak cariye bağlanır (:2536-2546).
- Kabulde: adaylar 409 ile döner (var olanı seç / yeni aç), seçimden sonra cari + sipariş + durum TEK işlemde.

## 2) TUZAKLAR
| # | Yer | Unutulursa |
|---|---|---|
| T1 | Göç: yeni kayıt `version: 71` (son 70: L/migrations.mjs:2023); düzen `store.raw` + `CREATE TABLE IF NOT EXISTS`, yalnız ekleyici | "70" yazan testler bilerek değişir: devir-d4a1-goc:31, devir-d4a2-goc:33, donmus-defter-250:94, donmus-defter-yasam-250:323, devir-d4a6-v251-zincir:83, gecmis-yasam-257:37 |
| T2 | PLAN KURALI: Ocak sürümünde göç yok (docs/devir/2.5.8-EKSIK-TARAMASI.md:79, 2.5.8-PLAN.md:67): 001'in devri uygulanacağı açılışta göçlü güncelleme gelirse devir düşüyor | Teklif, planın ikinci adımında |
| T3 | Devir sınıfı İKİ yerde: `DEVIR_TABLE_CLASSES` L/devir/plan-reader.mjs:52 ve `APPLY_RULES` L/devir/apply.mjs:40 | Müşteride devir "Program Güncellemesi Gerekiyor" diye DURUR (preflight.mjs:98). Test tutar: devir-d4b1-sinif |
| T4 | B sınıfı seçilirse K ve öncesi teklif yeni yıldan silinir (apply.mjs:514); A sınıfı ayrı kural ve Yenile denetimi ister (renew.mjs:620) | Açık sipariş kaybolur. D / "aynen" güvenli: iki dosyada da tam durur |
| T5 | Sipariş → fatura bağı: K ve öncesi fatura yeni yıldan silinir (apply.mjs:529); bağ çevirici `linksAfter` yalnız bildiği tabloları gezer (plan-reader.mjs:399) | "Faturalandı" bilgisi faturadan TÜRETİLİRSE sipariş Ocak'ta yeniden açık görünür, ikinci kez faturalanır. Durum + fatura no + tarih siparişin KENDİSİNDE yazılı kalmalı |
| T6 | Devri Yenile: izinli yazma yolları `RENEW_WRITE_ALLOWED` renew.mjs:38 (teklif yok → 403; doğru davranış). Ama oturumda FATURA silinince sipariş satırı da değişirse ve yeni yılda da değişmişse yenileme "iki yerde değişti" diye durur (renew.mjs:718); `clashNames` (:358) sipariş adını bilmez | Ya oturumda sipariş durumuna yazılmaz ya da adı eklenir |
| T7 | Devri Geri Al sayımı `UNDO_COUNT_TABLES` L/devir/undo.mjs:115 | Ocak'ta yazılan teklifler SAYILMADAN gider; uyarı onları söylemez. Bunu tutan genel test yok |
| T8 | Silinenler: `KIND_LABELS` ve `restoreItem` R/trash.mjs:254; ekranın tür süzgeci client/assets/admin.js:748. 15. iş aynı dosyayı yeniden yazar (15/4 arama, 15/3 yeni türler) | Teklif 15/4'ten SONRA, 15/3 kalıbıyla (kurtarma/plan.md:114) girer |
| T9 | 15/1 (silinen fatura etkileriyle döner; kurtarma/plan.md:64) silmenin değiştirdiği satırları yükte saklar | Fatura silinince sipariş yeniden açılıyorsa sipariş satırı da o yüke girmeli; yoksa fatura döner, sipariş açık kalır → çift fatura |
| T10 | Yetki: L/permissions.mjs:14 (matris) + :126 (ekrandaki grup). Yerleşik rol yeni yetkiyi güncellemede KENDİLİĞİNDEN alır; yöneticinin tanımladığı rol ALMAZ (:315; göçle verme örneği L/bank/grants.mjs) | Özel roldeki satışçı modülü hiç göremez |
| T11 | Yazma yetkisi `WRITE_PERMISSIONS` L/license.mjs:49 | Lisansı bitmiş ofiste düğmeler görünür, basınca ret (tax.manage'de yaşandı, :56) |
| T12 | İz: `AUDIT_LABELS` L/audit-catalog.mjs:7, `DELETION_TYPES` :409, `AUDIT_GROUPS` :442, konu satırı L/audit-log.mjs:239, "Nerede?" araması :457 | Adsız tür testi kırar (gecmis-turleri-257); süzgeç ve arama eksikliğini tutan test görülmedi |
| T13 | Devir veri damgası: her iz türü sınıflanır (plan-reader.mjs `DATA_AUDIT_TYPES`; devir-d3-damga-kaynak:101) | Test kırılır. Teklif izi "veri dışı"; kabulde açılan cari zaten `account.%` |
| T14 | Şirket Verisini Sıfırla `MOVEMENT_TABLES` / `CARD_TABLES` server/app.mjs:1495, 1511 | Test yalnız B sınıfını tutar (devir-d4a13-sifirla-kapsam:31): D sınıfı teklif unutulursa müşteri bilgisi sıfırlamadan sonra KALIR, hiçbir test söylemez. Ayar anahtarı "teklif." ile başlarsa "Tümünü Sıfırla" siler (`KEEP_SETTINGS` :1521) |
| T15 | Olay: `workspace.changed` + yeni `kind`; Anlık Durum yalnız `OVERVIEW_KINDS`'ı dinler (R/overview.mjs:34) | `kind: "invoices"` kullanılırsa her teklif kaydında Anlık Durum boşuna yenilenir. Yetkisi olmayana olay gitmemeli (örnek R/staff.mjs:178) |
| T16 | Cari silme: hareket = parasal işlem (L/account-movements.mjs:1-7) → teklif / sipariş saymaz | Açık siparişi olan cari silinir; sipariş carisiz kalır, faturaya dönüşmez. Fatura / geri yükleme önce cariyi ister |
| T17 | Ürün silme yalnız fatura kalemine bakar (R/stock.mjs:357) | Teklifteki ürün silinebilir; dönüşümde ölü ürün kimliği. Kalem adı, birimi, fiyatı teklifte kopya durmalı, dönüşümde yeniden denetlenmeli |
| T18 | Mutabakat kapısı: `FINANCIAL` L/db.mjs:100 | Teklif tabloları EKLENMEZ (para yazmaz; `bank.post` gerekmez). Kabulde açılan cari kapıdan zaten geçer |
| T19 | Destek Dosyası müşteri adı taşımaz (L/support-file.mjs:1); sayaç listesi :138 | Teklif sayısı eklenebilir; firma adı izde yazılsa da dosyaya geçmemeli |
| T20 | Yedek: şirket dosyasının tamamı → teklif kendiliğinden girer; eski yedek açılınca göç koşar (L/company-backups.mjs:185). Daha yeni şemalı dosya salt okunur; bütün GET uçları taranır (T/sema-kapisi-bs7:96) | GET ucu veri tabanına yazarsa (ör. "süresi doldu" diye durum güncellerse) kırılır → süresi dolma OKURKEN hesaplanır |
| T21 | Mobil: okuma beyaz listesi L/mobile.mjs:72, yazma L/mobile-write.mjs:47, kapalı ofis özeti L/mobile-sync.mjs:20 (500 cari / 6 MB) | Eklenmezse telefonda teklif yok; bozulan bir şey de yok. Özete eklenirse ölçüm yinelenir |
| T22 | İki şirket: `hofCompany` ve ayrı dosya kendiliğinden; rota server/app.mjs:638 yanında kaydedilir | — |

Dönem kilidi: teklif ve siparişe UYGULANMAZ (defteri değiştirmez). Kilitli gün tarihli siparişten açılan faturanın tarihi faturanın kendi denetiminden geçer.
Kilit / devir tarihi yüzünden teklif reddedilirse kullanıcı yanlış yere (Dönem Kilidi) yönlenir.

## 3) EN BASİT YOL (ÖNERİ)
1. Göç 71: iki tablo — belge (`tur` teklif / siparis, yıl, sıra, durum, tarih, geçerlilik, cari kimliği boş olabilir, firma kopyası, toplamlar, kaynak teklif, fatura no / tarih / kimlik, `deleted_at`) ve kalemleri.
2. Ayrı dosya `R/offers.mjs`, yol `/api/workspace/offers`; hesap `computeInvoice`; para kapısı ve `bank.post` yok.
3. Kabul Et = tek işlem: cari bul / sor / aç → sipariş. Aday denetimi sunucuda.
4. Faturaya Dönüştür: program fatura formunu DOLDURUR, kullanıcı kaydeder. `invoices.mjs`'e tek kanca: kayıt işleminde sipariş kimliği (R/invoices.mjs:4686), silme / iptalde bağın açılması.
5. Devirde D / "aynen": hem arşivde hem yeni yılda, kendi numarasıyla; plan, açılış ve Yenile koduna dokunulmaz.
Bedel: kapanmış eski teklifler her yıl yeni dosyada da durur (süzgeçle gizlenir). Sıra: 15. iş (KURTARMA) `invoices.mjs` ve `trash.mjs`'i bitirdikten sonra.
Seçilmeyen: `invoices` tablosuna yeni tür eklemek — tür denetimi (migrations.mjs:928) tablonun yeniden kurulmasını ister, bütün fatura / KDV / devir okuyucuları süzgeç ister, cari zorunludur.

## 4) KULLANICIYA SORULACAKLAR
**S1 Yıl sonu.** 20 Aralık'ta Ali'ye 12.000'lik teklif verdiniz, 5 Ocak'ta kabul etti; arada yıl devredildi. Bugün devir teklifi bilmiyor. A) Bütün teklif ve siparişler yeni yılda da kendi numarasıyla durur (ÖNERİ) · B) yalnız açık olanlar geçer, kapananlar arşivde kalır · C) geçmez, yeniden yazılır.
**S2 Aynı siparişin parçalı faturası.** 10 masa sipariş edildi, 6'sı bugün teslim. A) İlk sürümde sipariş tek faturayla kapanır; kullanıcı formda miktarı azaltırsa kalan 4 için sipariş açık kalır (ÖNERİ) · B) yalnız tamamı faturalanır · C) uç durum: teslim teslim izleme (irsaliye gibi), 2.6.0.
**S3 Stok.** 10 masa var, 6'sı siparişte. Bugün eksiye düşen satışta program sorar. A) Ayırma yok; ürün seçerken "Siparişte 6" yazısı görünür (ÖNERİ) · B) hiçbir şey yazmaz · C) 6 masa kilitlenir, başkasına satılırken sorulur (satış, Excel ve fatura yollarının hepsine dokunur).
**S4 Alış tarafı.** Tedarikçiye "50 sandalye gönder" siparişi. A) Bu sürümde yalnız satış (ÖNERİ) · B) alış siparişi de, aynı ekranda · C) yalnız yazdırılan sipariş formu, faturaya dönüşmez.
**S5 Kim görür?** Satış elemanı faturaları görmüyor ama teklif hazırlayacak. A) Ayrı iki yetki (Teklifleri Görme, Teklif Yönetimi): faturayı yöneten roller kendiliğinden, öbürlerine yönetici verir; Cari Yönetimi olmayan "Kabul"de yeni cari açamaz, var olanı seçer (ÖNERİ) · B) fatura yetkisi olan görür, yeni yetki yok · C) herkes.
**S6 Faturası silinen sipariş.** Siparişten fatura kesildi, yanlış diye silindi. A) Sipariş yeniden açılır, fatura Silinenler'den dönerse yeniden kapanır (ÖNERİ) · B) kapalı kalır, elle açılır · C) uç durum böyle kalsın.
**S7 Açık siparişi olan cari silinsin mi?** Bugün hareketi olmayan cari silinir. A) Açık teklif / sipariş varken silinmez, önce kapatılır (ÖNERİ) · B) silinir, firma bilgisi belgede durur · C) sorar, "yine de sil" denince siler.
Baş mimar kararı olabilir (sorulmasa da gösterilir): numara yıllık seri (`TKF2027000001`, `SIP2027000001`), silinen numara kullanılmış sayılır; süresi dolan teklif okurken "Süresi Doldu" görünür, yine kabul edilebilir.

## 5) BAKILAMAYANLAR
- Hiçbir test, sunucu ya da göç koşulmadı; "kırılır" sözleri test metninden okundu, koşuyla görülmedi.
- Ekran kodu (client) yalnız adı geçen satırlarda okundu; canlı olayın istemcide yeni `kind`'ı nasıl karşıladığı okunmadı.
- L/devir/history.mjs, archives.mjs, report.mjs ile WhatsApp'tan belge gönderme okunmadı. Rapor Merkezi'ne teklif raporu eklenmesi incelenmedi.
- Araştırma raporu (öbür oturum) görülmedi; "yaygın programlarda nasıl" satırı bu yüzden yazılmadı.
- "Genel test yok" dediklerim (T7, T12, T14) `test/` adları ve ilgili dosyalar aranarak yazıldı; bütün testler okunmadı.
