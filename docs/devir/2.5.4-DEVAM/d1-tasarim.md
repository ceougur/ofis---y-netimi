# D1 + D1b tasarım notu (2.5.4 hazırlık; YALNIZ OKUMA, 22.12.2026)
Kod: /root/destek-ortam/ana-yk/son3 (1b62dd023). Yollar `server/` altındadır. Hiçbir program / test koşulmadı; sayılar önceki oturumların çıktılarından
(repro1-ilk.out, dk-ks413-yk/cikti) ya da elle türetildi. "K" = kapanış günü (31.12). DOĞRULANMADI = okunmadı ya da koşulup görülmedi.

KISA SONUÇ: İki AYRI küçük düzeltme. Önce D1b (dar, hücreleri hazır), sonra D1 (geniş). İkisi de devrin YAZMA tarafında; göç yok. Devredilmiş dosyanın yolu Devri
Yenile (devir öncesi yedekten yeniden üretir; bağ adımına küçük bir ek düzeltme şart). BİLİNEN SINIR sınıfları (tahsilat türü): **girmez, yalnız fatura kimliği**.

## 1. KÖK NEDEN

### D1 — şüpheliye alınmış fatura
Yan yana iki yol (aynı carinin K'de açık faturası):
| | Şüpheliye alınmamış | Şüpheliye alınmış |
|---|---|---|
| Plan | `accountRows` açık kalem yazar: kimlik `devir-<yıl>-kalem-inv:<fatura>`, vade asıl vade, açıklama "Devir: <no> (<gün>)" (lib/devir/plan.mjs:343-398) | tutar = kalan − şüpheli; 0 ise `continue` (plan.mjs:349-350): kalem HİÇ yok. Kısmen şüpheliyse kalem yalnız şüpheli olmayan kısmı taşır |
| Şüpheli payı | — | `doubtfulShares` { gun, minor, kalem, card } üretir (plan.mjs:251-271); **`item.invoiceId` elde olduğu hâlde atılır — kimlik BURADA kaybolur** |
| Birleşme | — | `doubtfulPieces` aynı vade + tür + karttaki ardışık payları TEK parça yapar (plan.mjs:273-292): aynı vadeli iki fatura tek satır olur |
| Yazılan satır | account_entries, borç | account_entries, borç, kimlik `devir-<yıl>-supheli-<kayıt>:<n>k`, vade = kalemin asıl günü, açıklama "Devir: Şüpheli Alacak (Kayıt …)" (lib/devir/apply.mjs:751-771). Fatura no / kimliği hiçbir alanda yok |
| Kayıt | — | doubtful_receivables: yalnız devir_run / devir_open_minor / devir_provision_minor (apply.mjs:750); tabloda fatura sütunu yok (lib/migrations.mjs:2239) |

Satırı eleyen okuyucular:
- Açık Faturalar / Genel Bakış: `devirOpenInvoiceItems` yalnız `devir-____-kalem-inv:%` seçer (lib/devir/open-items.mjs:24, 59-64).
- 'Kapatılacak Fatura': `devirItemsOf` aynı LIKE (routes/invoices.mjs:4100-4106); istemci listeyi olduğu gibi çizer (client/assets/hof-invoices.js:4110).
- Bağ yazımı: `invoiceLink` yalnız `kalem-inv:` kabul eder (routes/accounts.mjs:1283).
- Kalan: `devirSide` haritası yalnız `devir-<yıl>-kalem-` satırlarını alır (lib/obligation-queue.mjs:211, 2094).
Yan etkiler (aynı kök; planda yazılı değil):
- Devirden ÖNCE Ocak'ta bu faturaya bağlanmış tahsilat / iade / mahsup / evrak: `openKeys` yalnız açık kalemlerden kurulur (plan.mjs:736-737) → bağ boşaltılır, arşiv başvurusu olur
  (plan.mjs:756-758) → para bağsız dağılır, en eski borca gider.
- Devirden SONRA bu faturaya iade: `originalColumnOf` kalem satırı bulamaz → '' (routes/invoices.mjs:730-735) → aynı sonuç.
Bakiye ve defter doğru (repro1): parça satırı bakiyededir, defterde nete girmez (lib/general-ledger.mjs:516-532).
Alacak Yaşlandırma da doğru: parçaları kendisi sayar (lib/receivable-aging.mjs:19-24, 107-131).

### D1b — devirden önce yazılmış Ocak iadesi (S4 / V1'in kesin adımı)
Veri: 01.12 taksitli satış 900 (3 × 300) · 10.12 bağsız 300 · 11.12 borç D 1.000 · 03.01 iade 600 · 05.01 devir. İade kilitsizken yazıldığı için kartı HEMEN küçültür:
kart 300 (yalnız 01.04 taksiti), faturanın kart dışı kısmı 600 (dok.out V1).
1. Okuyucu K kuyruğunu yalnız ≤K satırlarla kurar (`own = lines.filter(line => line.date <= K)`, lib/devir/plan-reader.mjs:764) ve faturaları da ≤K'ye süzer (:771). İade kuyrukta YOK, ama
   kart ≤K olduğu için KÜÇÜLMÜŞ hâliyle var.
2. Bağsız 300, vade sırasında önce faturanın kart dışı kalemini kapatır (aynı vade; kalem taksitten önce — `sub` 0). K'de açık: fatura 300 + taksit 300 + D 1.000.
3. Devir `kalem-inv` = 300 yazar (plan.mjs:343-398); taksit kart üzerinden taşınır.
4. Yeni yılda 600'lük iade (sıra 4) kalemin 300'ünü kapatır; kalemden başka hedef yoktur. Faturanın kendi kartına uzantı yalnız KİLİT VARKEN yazılmış iadede çalışır (obligation-queue.mjs:1105-1111,
   1136: `lock && … link.writeLock === undefined`). Bu iade kilitsiz yazıldı (işaret 0 → `lockable: false`, :158-164).
5. Artan 300 bağsız dağılır → en eski borç D → Gecikmiş 700, kart Kalan 300.
Devirsizde iade → fatura (sıra 4) bağsız paradan ÖNCE işlenir: iade 600'ü alır, 300 taksite düşer → Gecikmiş 1.000, Kalan 0.
V7 aynı: ödeme 600 kalemi K'de tümden kapatır → kalem yok, bağ '' + arşiv başvurusu → 300'lük iadenin TAMAMI D'ye gider.
Kaydın "fatura kalemi + net satır diye bölünüyor" cümlesi yanıltıcı: bölünme doğru; hata, K kuyruğunun iadeyi görmeden bağsız parayı faturaya vermesi. Öbür yedi hücre de bununla açıklanıyor
(taksitin vadesi / başka borç yokluğu / ödemenin karttan oluşu / iadenin tarihi).
Neden yalnız kilitsiz yazılmış İADE: K sonrası bağlı TAHSİLATTA güncel kilit geçerlidir (S-T4-1-K = A, obligation-queue.mjs:102-128) — K'deki kapanış yerinde kalır, bugünkü davranış karara UYGUN.

## 2. EN KÜÇÜK DÜZELTME

### D1b (önce) — K sonrası iadenin payı K kuyruğunda ayrılır
Hazır örnek var: K sonrası Mahsup Et için `offsetReservations` + `withReserved` (plan-reader.mjs:447-486, 488-520; S-T2-1 = B). Devirsiz kuyruğu kurar, mahsubun ≤K belgeden aldığı payı okur,
belgeyi o kadar küçültüp K kuyruğunu çözer, payı açık kaleme geri ekler.
- DEĞİŞİR: aynı işlev, K'den sonraki KİLİTSİZ yazılmış satıştan iadenin (işaret 0 ya da işaretsiz) sıra 4 payını da ayırır. Payı kuyruk verir: `offsetShares` gibi sayılmayan, tembel bir alan
  (obligation-queue.mjs:408-433) — elle formül yok. Tek `cut` / `reserved` haritası: aynı faturada mahsup + iade birlikte olabilir.
- Dikkat: `rows` mahsup listesidir, planda `mahsupAyirmalari` olur (plan.mjs:740-741, devir/report.mjs:224); iade oraya GİRMEZ.
- V1: iade 600 ayrılır → 300 taksite düşer → `kalem-inv` 600, kart 0, D 1.000 → iade kalemi tam kapatır. V7: kalem 300 yazılır, bağ ona yönelir.
- DEĞİŞMEZ: kapama sırası, kart küçültme, kilitli yazılmış iade (S-KLDK-2 = A), bağlı tahsilat (S-T4-1-K = A), iadesi olmayan cari (erken dönüş), devirsiz dosya.
- Alıştan iade: işaret yazılmıyor (obligation-queue.mjs:150-156); aynı kusurun alış yönü DOĞRULANMADI. Kart yönü yok; önce ölçülür, ayrışmıyorsa dışarıda.

Seçenek 2 — okuma tarafı (sıra 4 uzantısını kilitsiz iadeye de açmak, :1105-1111 / :1136): devredilmiş dosyayı kendiliğinden düzeltir; Kalan 0 / Gecikmiş 1.000 olur. Ama:
(a) devirli dosyada "K'de bağsız parayla kapanmış pay" bilinmiyor; artanın ne kadarının kart, ne kadarının avans olduğu ayrılamıyor — güvenli sınır bulunamadı (DOĞRULANMADI);
(b) kartta 'Tahsil Edilen 300' yerine 'İade ile Kapanan 300' görünür → devirli ≠ devirsiz; (c) P1 ailesinin gerilediği yere dokunur.
**ÖNERİ: seçenek 1** (yazma tarafı). Plan 'mümkünse okuma' diyordu; okuma tarafı tam eşitlik vermediği için sapma öneriliyor.

### D1 (sonra) — parçaya fatura kimliği
(b) YAZMA tarafı — öneri:
1. plan.mjs `doubtfulShares`: `fatura` da taşınır (kart payı `t.` ve Borç Yaz payı `f` / kalemi AYNEN). `doubtfulPieces`: farklı faturanın payları birleşmez.
   Kimlik `<kayıt>:<n>i.<fatura>`; açıklamaya fatura no + belge günü. Yeni sütun YOK, göç YOK (kart payının `t.<kalem>` eki emsal, :242-250).
2. Bağın hedefi TEK ve KALICI biçim olsun: `devir-<yıl>-kalem-inv:<fatura>` — kalem satırı olmasa bile (tümü şüpheli). Parça kimliği hedef OLMAMALI: içindeki sıra numarası (`:<n>`)
   Devri Yenile'de değişebilir ve bağ sessizce kopar (B1). Bu seçimle accounts.mjs:1283, integrity GLOB'ları, renew.mjs `KALEM` ve open-items `KALEM_ID` kalıpları değişmez; yalnız
   "satır var mı" sorusu "kalem VEYA o faturanın `i.` parçası var mı" olur.
3. Kuyruk: `withDevir` faturanın kalemini + parçalarını bir GRUP olarak verir; `invoiceLinks` (:1098) sıra 3 / 4 hedefi gruptan çözer, kalem bitince parçalara geçer. Emsal: kart parçaları
   (`card.devirParts` / `toParts`). Parçaların kuyruk anahtarı (`line:<kimlik>`) DEĞİŞMEZ — yaşlandırma, ikinci devir ve şüpheli tutma etkilenmez.
4. Okuyucular: Kalan = kalemin + parçaların 'side' açığı; fatura başına TEK satır (open-items, devirItemsOf, devirSide). Bağlı tahsilatın 128 payı grubun toplamından (lib/bank/doubtful.mjs:176 vd.).
- DEĞİŞMEZ: kapama sırası, bakiye, defter, 128 / 129, yaşlandırma toplamları, devirsiz dosya, faturasız (`f`) ve kart (`t.`) parçaları.
- TUZAK 1: Alacak Yaşlandırma parçaları zaten sayıyor (receivable-aging.mjs:107-131) ve `devirOpenInvoiceItems`'ı da çağırıyor (routes/report-center.mjs:2077). Parça koşulsuz eklenirse iki kez
  sayılır → seçenekli ekleme (`supheli: true`) yalnız Açık Faturalar ve Genel Bakış'ta. Nakit Akış'ta (overview.mjs:389) devirsiz karşılığı ölçülmeden açılmaz (DOĞRULANMADI).
- TUZAK 2: ek kalıbı beş yerde elle yazılı (3. bölüm); biri unutulursa defterde 120 / 128 kayar. Tek ortak kalıp önerilir.
- Reddedilen: parçayı kuyrukta kaleme katmak (en az satır) — `entries`'te satır başına Kalan'ı ve şüpheli tutma gününü değiştirir (P345b–f'nin gerilediği yer).

(a) Yalnız OKUMA tarafı: yeni yıl dosyasında parça → fatura bağı YOK; archive_refs parçaya satır yazmaz (apply.mjs:777-800), plan veri tabanında saklanmaz. Arşivden eşleme cari + vade +
tutarla TAHMİN olur: aynı vadeli iki faturada parça birleşiktir, ayrılamaz. Para bağı tahminle kurulmaz → tek başına yetmez.

### Zaten devredilmiş dosya
| Dosya | D1 | D1b |
|---|---|---|
| 2.5.3 ile devredilmiş | Parça `:<n>k`: vade + tutar var, fatura kimliği yok (yalnız vadesi tek olan faturada tahmin edilebilir) | kalem 300 yazılmış; kendiliğinden düzelmez |
| 2.5.2 ile devredilmiş | Eksiz TEK satır, yalnız en eski gün (v2.5.2 plan.mjs:520): eşleme olanaksız | aynı |
- Yol: **Devri Yenile**. Kaynağı devir ÖNCESİ yedektir (renew.mjs:3; routes/devir.mjs:1234-1246): ≤K faturalar ve Ocak iadesi içindedir. Önceki devrin satırlarını siler, yeni planla yeniden
  yazar (renew.mjs 4–6. adım). Tutarlar ve satırlar böyle düzelir (V1 dahil; koddan okundu, koşulmadı).
- **EK DÜZELTME ŞART (Yenile'nin 5. adımı, renew.mjs:331-348):** 'önceki devrin yazdığı bağ' eski dosyadan değil, önceki planın BUGÜNKÜ kodla yeniden hesabından okunur (devir-worker.mjs:283-295).
  Yeni kod "bu bağ kaleme gitti" der, dosyada ise '' durur → "kullanıcı değiştirdi" sanılır, bağ '' kalır (:343-345); başvurusu 4. adımda silinmiştir → **bağ sessizce kopar** (V7'nin iadesi;
  S8'in tahsilatı). Düzeltme: 4. adımdan ÖNCE eski çalışmanın archive_refs satırları okunur; değer '' ve başvuru varsa bağı devir yazmış sayılır. Aynı yer D2'nin (a) işine de komşu.
- Yenile'yi başlatma ve Bitir yolunda 'değişiklik yok' reddi görülmedi (routes/devir.mjs:1247-1375, devir-worker.mjs:267-330); koşulup görülmedi — DOĞRULANMADI.
- Göç gerekmez ve 2.5.4'e göç EKLENMEMELİ: oturum dosyasının şeması tabandan ayrılırsa Yenile 'sema-farki' ile durur (renew.mjs:71, 77; devir-worker.mjs:281). 2.5.2 → 2.5.3 arasında
  tablo / sütun ekleyen göç satırı farkı yok (migrations.mjs karşılaştırıldı).
- Sınırlar: yedek yoksa 'kaynak-yok'; devirden sonra değişen açık evrak / şüpheli / POS kümesi Yenile'yi durdurur (1. adım).
- Yenile yapılmazsa: bugünkü görünüm (bakiye doğru) + Açık Faturalar'da açık Türkçe cümle. Taslak: "2026'dan devreden 6.000,00 TL şüpheli alacağın faturaları bu listede yok; bu devir eski sürümle
  yapıldı. Görmek için: Yönetim → Devri Yenile." (yer adı ekrandan doğrulanır).

### DURAK — BİLİNEN SINIR sınıfları
**Girmez, yalnız fatura kimliği.** S-P345F-1 / -2, S-P345E-1, YÜKSEK-C, ORTA-D kartın devir açılışından doğar: kart başına tek `plan_entries` satırı 'Devir Açılışı', paranın türü yok
(apply.mjs:684-712; kuyrukta `withDevir` (2) / (2b), obligation-queue.mjs:224 vd.). Başka tablo, başka mekanizma; ortak kod yok. İki ardışık devirde özgün belge (P4b (a)) da ayrı; tek şart:
yeni ek ikinci devirde kök fatura kimliğini korusun (anahtarda ':' olabilir, ek `[^:]+` ister).

## 3. KOMŞULAR
Arama: `grep -rnE "supheli-|kalem-inv|DOUBTFUL_PIECE|KALEM_PIECE|devirOpenInvoiceItems|devirItemsOf|offsetReservations|withReserved|ownCardOf" server client/assets`.
- Ek kalıbı: plan.mjs:241 · general-ledger.mjs:528 · receivable-aging.mjs:19, 24 · obligation-queue.mjs:221-223 · obligation-input.mjs:210-228 (ilk ':' öncesini alır; ek değişse de çalışır).
- Fatura kalemi okuyan: open-items.mjs:24-175 · overview.mjs:211, 389 (etiket 386-392, 577-580) · report-center.mjs:2077, 2644 · invoices.mjs:733, 4090-4125 · accounts.mjs:1276-1290, 2544-2563 ·
  integrity.mjs:796-871 (bağ, mahsup, evrak denetimleri) · bank/doubtful.mjs:176-330.
- Devir / Yenile: plan.mjs:586, 736-758 · plan-reader.mjs:447-520, 755-775 · apply.mjs:749-800 · renew.mjs `bondsOfNewYear`, `planItemsOf`, `renewConflicts` (tümü şüpheli faturada kalem satırı yok:
  yalnız kaleme bakarlarsa 'kalem-yok' diye YANLIŞ durdurur) · devir/report.mjs:224, 310-312.
- Test (devir): `test/devir-*.test.mjs` tamamı; öne çıkan: devir-d3-plan, d3-supheli, d3-bag, d4a3-kuyruk, d4a4-bekleyen, d4a5-supheli, d4a7-*, d4a9-kg17, d4a14-iade-kart, d4c2-b1-bag, d4c2-yenile,
  kta-is9-mahsup, kta-yenile-geri-al, ktaiade-*, p345e-matris-253, p4a-yaslandirma-253; ayrıca birlesik-d-ktb-supheli-252, birlesik-d-eiv-pos-bag-252, ud4586c-devirli-iade-252, son-mm1-yenile-durma,
  msux-oturum-kilidi-253, devir-d3-mutasyon.mjs.
- Test (şüpheli / kapama): supheli-*, banka-230-supheli*, yaslandirma-carisiz-evrak-250.
- ZORUNLU (ders 60): mutabakat-213, mutabakat-cekirdek, mutabakat-yil-donumu, mutabakat-araci-uyari-250, banka-210-mutabakat-araci, guvenilirlik-221-* (5 dosya), `test/mutabakat`, `test/guvenilirlik`;
  kâhinler (`test:kahin-cari`, `test:kahin-defter`); e2e senaryo-d5t2-v251, senaryo-d5t2-yenile, senaryo-ktaiade-iade-devir-252. Şema kapısı: göç yok, yalnız doğrulama.
- Hız (ders 53): Açık Faturalar, cari kartı ve yazım kapısı (linkedShares) devirli 100 binde; devir planı (iade ayırımı yalnız böyle iadesi olan caride ikinci kuyruk kurar).

## 4. KABUL HÜCRELERİ
Beklenen = karar metni ya da "devirsiz dosyada aynı işlem". Elle türetilenler (*) önce devirsiz dosyada ölçülüp yazılır.
Ortak veri: X 3.600 (vade 01.07), Y 2.400 (vade 01.08), hepsi 2026.
| # | Kurulum | Beklenen | Hangi yanlış kod geçerdi / bu hücre neyi yakalar |
|---|---|---|---|
| S1 | X + Y tümü şüpheli; Beta 7.400 (karar örneği) | Açık Alacak 13.400; seçenek 3.600 ve 2.400, numaralı | Tek satır 6.000 yazan kod toplamı tutturur; iki seçenek + numara yakalar |
| S2 | X + Y, şüpheli 5.000 (Y'nin 1.400'ü) | 2 satır: 3.600 / 2.400 * | Kalem ve parçayı ayrı satır gösteren (1.000 + 1.400) |
| S3 | Aynı vadeli iki fatura 500 / 700, tümü şüpheli | 2 satır, kendi no'larıyla * | Birleşmeyi bırakan (1.200) |
| S4 | Tek fatura 1.800, iki şüpheli kayıt 1.000 + 800 | 1 satır 1.800 * | Kayıt başına satır |
| S5 | S1 + devirden sonra Y'ye BAĞLI 1.000 | X 3.600 / Y 1.400 * | Hedefi bulamayıp en eskiye veren (2.600 / 2.400) |
| S6 | S1 + bağsız 1.000 | X 2.600 / Y 2.400 * | Bağsızı son seçilene veren; S5'in ikizi |
| S7 | S2 + Y'ye bağlı 2.000 | X 3.600 / Y 400 *; 120 / 128 = devirsiz | Yalnız kalemi (1.000) hedefleyen: X 2.600 / Y 1.400 — toplam aynı, satır farklı |
| S8 | S1 + devirden ÖNCE 04.01'de Y'ye bağlı 1.000 | X 3.600 / Y 1.400 * | Bağı arşiv başvurusuna çeviren (bugünkü) |
| S9 | S1 + devirden sonra Y'ye 600 iade | X 3.600 / Y 1.800 * | `originalColumnOf` düzeltilmemiş kod (3.000 / 2.400) |
| S10 | Borç Yaz 900 (şüpheli) + fatura 400 (şüpheli) | Açık Faturalar yalnız 400 | Bütün parçaları fatura sayan |
| S11 | Taksit kartı 1.000 şüpheli | Açık Faturalar'da satır yok; kart bugünkü gibi | `t.` parçasını fatura sayan |
| S12 | S1'de Alacak Yaşlandırma | Toplam 6.000 (Delta), 'Faturasız' 0, Şüpheli 6.000 | İki kez sayan (12.000) |
| S13 | S5'ten sonra Devri Yenile | S5 ile aynı; bağ duruyor | Parça sırasına bağlanan |
| S14 | v2.5.2 ve v2.5.3'ün GERÇEK koduyla devredilmiş S1: Yenile öncesi / sonrası | öncesi 7.400 + cümle; sonrası 13.400 | Eski eki tanımayıp düşen ya da tahminle bağlayan |
| S15 | S1'in ikinci devri (2028) | devirsizle aynı tutarlar; bakiye aynı | Eki ikinci devirde bozan (belge no'su P4b sınırı olabilir) |
| B1 | V1 (hazır) | Gecikmiş 1.000; kart 300 / 300 / 0 / 0 | Seçenek 2: 300 / 0 / 300 / 0 — Kalan'a bakan test geçirir, dört sayı da okunur |
| B2 | V7 (hazır) | Gecikmiş 1.000; kart 600 / 600 / 0 / 0 | Yalnız kalemi olan faturayı ele alan |
| B3 | V2–V6, V8, V9 (hazır) | bugünkü sayılar AYNEN | Her iadeyi (kilitli / ≤K dahil) ayıran |
| B4 | V1, iade yerine 04.01 Kapatılacak Fatura tahsilatı | bugünkü = kilitli eşi | Ayırmayı her K sonrası bağa yayan (S-T4-1-K = A'yı bozar) |
| B5 | V1 + peşin 300'lü taksitli satış, faturayı aşan iade | devirsiz ölçülür | Avansı da ayıran |
| B6 | V1 + aynı faturada K sonrası Mahsup Et | devirsiz ölçülür | `cut`'ı iki kez düşen ya da ezen |
| B7 | V1 VE V7, v2.5.3'ün gerçek koduyla devredilmiş → Devri Yenile | öncesi 700; sonrası 1.000; iadenin asıl fatura bağı duruyor | Yalnız V1'e bakan test 5. adım kusurunu kaçırır (V1'de bağ zaten kaleme yazılı); V7 yakalar |
Her hücrede ek olarak: bakiye, Gecikmiş, 128 / 129, mizan devirli = devirsiz; Mutabakat Testi temiz. Toplam 22 hücre satırı (B3 yedi alt hücre).

## 5. RİSK
- D1b ORTA: hazır emsal, tek işlev; devir planının K kuyruğu değişir. En olası gerileme: aynı faturada mahsup + iade; kilit işaretinin yanlış okunması.
- D1 YÜKSEK: tek borç sırasının bağ hedefi (sıra 3 / 4) ve 120 / 128 bölünmesi. En olası gerilemeler: yaşlandırmada çift sayım, Yenile'nin yanlış durması, tek hedefli bağ (S7).
  Yenile'nin eski bağı koparması (2. bölüm). Azaltma: önce kırmızı hücreler; parça anahtarı değişmez; bir ek kalıbı; her pakette tam test (DÖNGÜ FRENİ).
- Yeni PARA KURALI gerekmiyor: her sayı "devirli = devirsiz" (S-KD3-3 = a, S-DKKS413-1 = A).
- KULLANICIYA SORULMALI (davranış): eski sürümle devredilmiş dosyada şüpheli faturalar nasıl görünsün? Örnek: Delta 6.000.
  A (öneri): liste bugünkü gibi 7.400 + cümle; Devri Yenile sonrası 13.400. B: 2.5.3 dosyasında vadesi tek olan fatura arşivden tahminle gösterilir (13.400), aynı vadelilerde ve 2.5.2 dosyasında yine
  A; +1 gün ve yanlış faturaya tahsilat bağlama olasılığı.

## 6. SÜRE VE OKUNMADI
- D1b 0,5–1 gün; D1 2–3 gün (dayanak: ~12 dosya, 22 hücre, iki tam test, bir dar kontrol). Plandaki 1–2 gün D1 için iyimser. Toplam 2,5–4 gün. Tahmin; ölçüm değil.
- Sıra: hücreler (kırmızı) → D1b → tam test → D1 → tam test → tek dar kontrol → kâhin karşılaştırması.
- OKUNMADI / DOĞRULANMADI: Yenile'nin değişikliksiz Bitir'i (koşulmadı); alıştan iadede D1b; Nakit Akış'ta şüpheli faturanın devirsiz karşılığı; ikinci devirde parça anahtarının tam
  biçimi; kısmi peşinli taksitli faturada kartın küçülme hesabı; Mahsup Et seçicisinin parçalı faturadaki davranışı; mobil özetin Açık Alacak okuması; kâhin tarafı (bakılmadı).

## ÖNERİ (kapsam dışı)
- Şüpheli parça açıklamasında fatura no'su cari ekstresinde de okunur olur; ayrı iş gerekmez.
- Devir önizlemesi, K sonrası iadeden etkilenen cariyi adıyla anabilir.
