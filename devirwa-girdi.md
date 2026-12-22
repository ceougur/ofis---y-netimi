# devirwa — Devir uygulanınca WhatsApp toplu gönderimi durur (2.5.4, S-C5C-9)
Tek kaynak bu dosyadır. Satır numaraları /root/destek-ortam/ana-yk/son3 ağacındandır.

## 1 KARARLAR
- K1 (KULLANICI, 27.11.2026 12:01 UTC, AYNEN: "ÖNERİLERİNİ UYGULA"; S-C5C-9 = A). Uygulanan önerinin metni: "o şirketin süren ve duraklatılmış toplu işleri "Durduruldu (Devir)" olur, kendiliğinden sürmez; gönderilmemiş kişiler ALMAMIŞ sayılır (ilke 1), yol yeni gönderim; Meta'ya gitmiş iletiler bugünkü gibi sayılır".
- K2 (BAŞ MİMAR KARARI): durma anı devrin BAŞLAMASI değil UYGULANMASIDIR. Duran / uygulanmayan devirde iş aynen sürer. 002+: yeni yıl dosyası yerine geçtikten sonra. 001: yalnız açılışta, hazırlık gerçekten uygulandıysa, kuyruk toparlanmadan önce.
- K3 (BAŞ MİMAR KARARI): önce 'Gönderiliyor' işler sonuçlandırılır, sonra toplu iş durur.
- K4 (BAŞ MİMAR KARARI): makine gönderim defterinin "durmuş" neden listesine devir nedeni eklenir; ayrım devrin çalışma kimliğiyle (runId) yapılır.
- K5 (BAŞ MİMAR KARARI): Devri Yenile işi durdurmaz. Devri Geri Al'dan sonra iş bugünkü gibi 'Durduruldu (Geri Yükleme)'dir, kendiliğinden sürmez.
- K6 (BAŞ MİMAR KARARI): ön denetim cümlesinde 'Devir başlarken' → 'Devir uygulanınca'.
- Genel ilke (kullanıcı onaylı, "kime kaç kez"): (1) kesin almadıysa sayılmaz; (2) almış olabilirse elenir, yol işteki onaylı Yine de Gönder; (3) aldıysa aynı dönemde elenir; (4) çıkmaz yok; (5) taşınan / geri yüklenen veride aynı kurallar.

## 2 BUGÜN NASIL
- Devir işi durdurmaz: devirden sonra iş 'Sürüyor' / 'Duraklatıldı' kalır ve ileti gider. Ön denetim ise duracağını söyler (server/lib/devir/preflight.mjs:573).
- Kuyruk şirket dosyasında (wa_batches, wa_jobs). Makine defteri ana veri klasöründe, dosyanın DIŞINDA: server/lib/whatsapp/defter.mjs. stopBatch :499 (ilk neden kalır), batchState :531, stopCompany :542. "Durdu → almamış" listesi :200.
- Defterde durmuş, dosyada sürüyor görünen iş üç yerde adlandırılır (server/lib/whatsapp/queue.mjs): resume :878-882, runJob :1535-1540, recover :2020-2050 (settleSending → toplu iş döngüsü; metinler :2039-2040). Üçü de her nedeni 'restored' sayar.
- Geri yükleme / Geri Al: server/app.mjs:322 stopCompany(…, "restored"). 001 açılışı: app.mjs:347; `!stagedRestore.devir` koşuluyla devir dışarıda. Sıfırlama: app.mjs:1541 "reset".
- 002+ takası: server/routes/devir.mjs swapPhase ~:680-766; swapCompany çağrısı :734; hata yakalama :735-748 (yeni yıl canlıya geçtiyse devir TAMAM sayılır); ölçüm :754; şirketin meşgul işareti finally'de kalkar. Şirket örneği ilk istekte yeniden açılır; recover() YALNIZ bakım kipi kapalıysa çalışır (app.mjs:715). Meşgul işareti kalkıp kip henüz kapanmadan gelen okuma (açık bir ekran) örneği kip sürerken açar → recover atlanır ve sonra da koşmaz: süren işi işçi durdurur, DURAKLATILMIŞ iş 'Duraklatıldı' kalır.
- Devir uçları :164'te kurulur, app.mjs:591'den çağrılır; `whatsapp` verilmiyor.
- Devirli canlı dosya devir.years ayarında { year, cutoff, runId, at } taşır; okuyucu devirYearsOfSetting (server/lib/devir/archives.mjs:118), anahtar DEVIR_YEARS_KEY (:19).
- İstemci durmuş işte nedeni zaten yazar (client/assets/hof-whatsapp-api.js:225).

## 3 YAPILACAK
1. defter.mjs: neden biçimi `devir:<runId>`. :200'deki sorguda son olayı `stop:devir:` ile başlayan iş de durmuş sayılır (öbür beş neden aynen). Üstteki açıklama (:317-326) ve stopBatch açıklaması devri de söyler.
2. app.mjs:591: registerDevirRoutes'a `whatsapp` verilir; devir.mjs:164 imzasına `whatsapp = null` eklenir.
3. devir.mjs swapPhase: takas sonucu elde edilip canlı kopya ölçüldükten hemen sonra (:754 `entry.takas.canliKopyaIleAyni` satırının ardı, `reportPhase`'den ÖNCE; normal yol ve :735-748'de yeni yılın canlıya geçtiği yol burada birleşir), meşgul işareti kalkmadan `whatsapp?.ledger.stopCompany(company.id, "devir:" + entry.runId, clockNow().toISOString())`. Hata fırlatırsa yakalanır, günlüğe yazılır, devir TAMAM kalır. Denetle (uygula-dene), duran devir, takas öncesi hata ve Devri Yenile yolunda ÇAĞRILMAZ. Yalnız o şirket.
4. app.mjs:347 yanına: `!hub && stagedRestore?.ok && stagedRestore.devir && !stagedRestore.devir.yenile` ise stopCompany(companyId, "devir:" + stagedRestore.devir.runId, …). Kuyruğun recover'ından önce kalır. :346'daki yorum yeni kurala göre yazılır.
5. queue.mjs: tek yardımcı `ledgerStopText(state)` → { code, text }; resume, runJob ve recover "defterde açılmış ama durmuş" iş için bunu kullanır.
   - Neden `devir:<runId>` VE bu dosyanın devir.years'ı o runId'yi taşıyorsa: code `devir`, metin: "Durduruldu (Devir): yıl sonu devri uygulandı; gönderilmemiş kişilere gönderilmedi. Gerekirse yeni gönderim başlatın."
   - Değilse bugünkü `restored` ve bugünkü metinler AYNEN (Geri Al'da dönen dosyada runId yoktur, ad kendiliğinden doğru çıkar).
   - 'moved' dalları aynen. recover'da settleSending → stopBatch sırası aynen.
   - resume'un devir durumundaki 409 iletisi: "Bu toplu gönderim yıl sonu devrinde durduruldu; sürdürülemez. Gerekirse yeni gönderim başlatın." (kod aynı kalır).
6. preflight.mjs:573 `neden`: "Devir uygulanınca bu gönderimler Durduruldu (Devir) olur ve kendiliğinden sürmez; iletisi gitmemiş kişiler almamış sayılır". :567 ve server/lib/devir/plan-reader.mjs:648 yorumlarında da 'uygulanınca'.
7. app.mjs: bakım kipi sürerken açıldığı için recover'ı atlanan canlı şirket örneği bunu işaretler; kip kapanırken (`setMaintenanceGuard(false)`, yazma koruması kalktıktan sonra) recover BİR KEZ koşar, hata günlüğe yazılır, kipin kapanması düşmez. Recover'ı açılışta koşmuş örnekte yeniden koşmaz. (HAZIRLIKTA SEÇİLDİ; aynı yol Geri Al ve Yenile'nin kip çıkışında da çalışır.)
8. Durum etiketi 'Durduruldu' kalır; yeni durum, düğme, göç ya da ayar yok.

## 4 DOKUNULMAZ
- Para çekirdeği ve devir yazımı: apply.mjs, swap.mjs, maintenance.mjs, renew.mjs, undo.mjs, company-backups.mjs.
- 'Durduruldu (Geri Yükleme)' ve 'Taşınan Veri — Durduruldu' metinleri; app.mjs:322 ve :1541.
- Defter şeması; bitmiş iş, Sonucu Belirsiz kişi, 131049 ile yeniden açma (reopenBatch yalnız "done").
- entry.takas / Devir Raporu alanları; test/fixtures/devir-dz1-252-sakli-rapor.json. Şirket dosyasına takas sırasında yazılmaz (bayt karşılaştırması :754-755).

## 5 KABUL HÜCRELERİ
(D) = bugün de doğru, değişmemeli. "ad" = Gönderimler'de durum 'Durduruldu', neden 'Durduruldu (Devir)…'.
| No | Adım | Beklenen | Ayırdığı yanlış kod |
|---|---|---|---|
| 1 | 002, 40 kişilik iş, 15'i gitmiş, 25'i sınırda; devir | ad; 15 Meta Kabul Etti, 25 Durduruldu | hiç durdurmayan |
| 2 | 1'den sonra 24 saatlik pencere açılır | 25 kişiye ileti 0 | yalnız adı değiştiren |
| 3 | 1'den sonra yeni gönderim | ön izleme 15 Daha Önce Gönderildi, 25 gönderilecek; sonunda 40 kişide 1'er ileti | herkesi alan |
| 4 (D) | 1 sırasında 001'in süren işi | Tamamlandı, 1 ileti | bütün şirketleri durduran |
| 5 | Sırada, Duraklatıldı, Meta Bekletti'de iş; devir | ad; gönderilmeyen kişi Durduruldu; yeniden gönderilebilir | yalnız 'Sürüyor'u durduran; defter listesini (:200) unutan (Meta Bekletti kişisi) |
| 6 | 'Gönderiliyor' kişi, Meta kabul etmiş; devir | ad; o kişi Meta Kabul Etti, sıradaki Durduruldu | kişiyi almamış sayan (çift ileti) |
| 7 | 'Gönderiliyor' kişiyi Meta devir bakımındayken reddetmiş | ad; kişi yeniden gönderilebilir | belirsiz bırakan |
| 8 (D) | Bitmiş iş ve Sonucu Belirsiz kişi; devir | ikisi de aynen; belirsiz yeni gönderimde elenir | bütün işleri durduran |
| 9 | Durmuş iş | Devam Et yok / reddedilir, iş Durduruldu kalır | işi yalnız duraklatan |
| 10 (D) | Denetle; ön denetimde duran; hesap tutarsızlığıyla duran; takasta kesilen devir | her birinde süren iş biter (1 ileti), duraklatılmış iş Duraklatıldı | bakım kipine girişte durduran |
| 11 | Yeni yıl canlıya geçtikten sonra kesinti (devir tamam) | ad; ileti 0 | hata yolunu unutan |
| 11a | Takas bitti, bakım kipi kapanmadan 002 okunur (süren + duraklatılmış iş) | ikisi de ad; ileti 0 | recover'ı yalnız açılışta koşan |
| 12 | Ön denetim uyarısı | 'Devir uygulanınca', sayılar aynı | eski cümle |
| 13 (D) | Devirden sonra açılan iş sürerken Yenile (002 ve 001) | iş Sürüyor, biter, 1 ileti | Yenile'de durduran |
| 14 | Devrin durdurduğu iş, sonra Yenile | ad aynen, ileti 0 | yalnız son runId'ye bakan |
| 15 (D) | Devir → Geri Al (002) | 'Durduruldu (Geri Yükleme)', ileti 0; yeni gönderimle 1 ileti | runId'yi dosyada aramayan |
| 16 | İki yıl üst üste devir, sonra son devri Geri Al | ilk devrin işi (Devir), ikincininki (Geri Yükleme) | yalnız "devir" sözcüğüne bakan |
| 17 | 001: devir hazır, yeniden açılıştan önce | iş satırları değişmez (D); açılıştan sonra ad, ileti 0 | hazırlıkta durduran |
| 18 (D) | 001: hazırlık açılışta uygulanamadı | iş sürer, 1 ileti | `ok`a bakmayan |
| 19 (D) | 001 devredilir | 002'nin işi biter | bütün şirketleri durduran |
| 20 | 001: devir → Geri Al | iki iş de 'Durduruldu (Geri Yükleme)', ileti 0 | 15 ile aynı |
| 21 | Ekran: Gönderimler → iş ayrıntısı | Durduruldu; neden cümlesi; yalnız Kapat düğmesi; Yeni Gönderim → Gönder (2 Kişi) çalışır | ekran / uç ayrışması |

## 6 TESTLER
- YENİ: test/devir-whatsapp-durma-254.test.mjs (5. bölümün hücreleri 1-20; startWa, sahte servis ve sahte saatle; uydurma telefon).
- Beklentisi değişen: test/devir-d4c1-whatsapp.test.mjs
  - :136 ve :141 E'nin iletisi 1 → 0 (K1: devir E'nin açık işini durdurur, kişi almamış sayılır). :137-138 aynen (K5).
  - :147 karşılaştırmasında E'nin alanları (eOnce, ileti.E, eSonra.metin) ayrı beklentiye alınır: devirsiz geri yüklemede E'nin işi yürür, devirde durur. Öbür alanlar birebir eşit kalır.
  - :190 defter ["open:", "stop:devir:<runId>"] (K4: ilk neden kalır); :191 karşılaştırması defter alanı dışında aynen. :189 (ileti 0) aynen.
  - Dosya başı (iii) maddesi ve :124 başlığı kurala göre yazılır.
- test/devir-d3-wa.test.mjs: :76 geçmeye devam eder; yanına 'Devir uygulanınca' beklentisi (K6); :1 yorumu düzeltilir.
- Koşulacak: yeni test + bu iki test + 7. bölümdeki testler. Yeni dosya için lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni, ci-kapi-listesi, kanit-araci.
- Yeni test eski kodda KIRMIZI görülür ve nedeni okunur.

## 7 KOMŞULAR
- stopCompany / batchState kullananlar: app.mjs:322, :347, :1541; queue.mjs:878, :1434, :1535, :1983, :2029.
- Testler (test/): whatsapp-w2-veri-248, whatsapp-w2-kaldir-250, whatsapp-w2-cekirdek-248, whatsapp-w2-surec-olumu-248, whatsapp-dk8-bekletti-geri-yukleme-248, whatsapp-dk9-ilke-248, whatsapp-q3-tasinan-gonderiliyor-248, whatsapp-t-durum-karar-tablosu-248, whatsapp-t2dk-orta1-248, whatsapp-tur3-250, whatsapp-w3-saklama-250, devir-d2-bakim-250, devir-d3-ileti, devir-d3-ileti-tum, devir-d4b2-takas, devir-d4b2-kesinti, devir-d4c1-geri-al, devir-d4c1-geri-al-yollar, devir-d4c1-kesinti, devir-d4c2-yenile, devir-d4c2-yenile-kesinti, devir-d4c3-001-yenile, devir-d4c3-001-yenile-kesinti, devir-dz1-253, sema-kapisi-bs7.

## 8 KILAVUZ
docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.html:
- Yıl Sonu Devri, "Devirden önce" listesine (:479-484): "Bitmemiş toplu WhatsApp gönderimi devir uygulanınca durur (<i>Durduruldu (Devir)</i>) ve kendiliğinden sürmez. Bitmesini istiyorsanız devirden önce bekleyin; devirden sonra yeni gönderim başlatırsanız iletiyi almış kişiler elenir, almayanlara gider."
- Görüntüsü değişen ekranlar: Yıl Sonu Devri → Ön Denetim (uyarı cümlesi); WhatsApp → Gönderimler → iş ayrıntısı (yeni neden cümlesi). HTML değişince PDF aynı adayda yeniden üretilir.

## 9 BİLİNEN SINIRLAR
- Program tam yeni yıl dosyası yerine geçtikten sonra, defter yazılmadan ölürse (002+) ya da defter yazılamazsa iş bugünkü gibi sürer; kişi yine en çok bir ileti alır.
- Meta'nın reddi şirket kapandıktan sonra gelirse kişi 'Sonucu Belirsiz' olur (bugünkü davranış); yol Yine de Gönder.
- Devirden sonra şirket hiç açılmadan Yenile yapılırsa neden 'Durduruldu (Geri Yükleme)' yazabilir; ileti yine gitmez.
- 2.5.3 ile yapılmış devirlerin süren işleri geriye dönük durdurulmaz.

## 10 DOSYA ALANI
- server/lib/whatsapp/defter.mjs (SENT_BEFORE_SQL, açıklamalar) · server/lib/whatsapp/queue.mjs (ledgerStopText YENİ; resume, runJob, recover)
- server/app.mjs (:346-347, :395-399, :591, :715) · server/routes/devir.mjs (registerDevirRoutes imzası, swapPhase)
- server/lib/devir/preflight.mjs (:567, :573) · server/lib/devir/plan-reader.mjs (:648, yalnız yorum)
- test/devir-whatsapp-durma-254.test.mjs (YENİ) · test/devir-d4c1-whatsapp.test.mjs · test/devir-d3-wa.test.mjs
- docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.html ve üretilen PDF
