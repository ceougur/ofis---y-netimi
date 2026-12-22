# D3 — Devir ekranı ve Devir Raporu metinleri: TASARIM NOTU (yalnız okuma)

Kod: 2.5.3 son adayı 1b62dd023 (yollar bu ağaca göre). Program, test, ölçüm KOŞULMADI. Koddan okunmayan her şey DOĞRULANMADI yazılı.
Özet: para çekirdeğine, şemaya, saklı veriye dokunulmaz. Beş iş var: KDV adımı, PDF kutusu, Geri Al sonucu, kapanış satırının adı, 'Nereye' bağı.
En önemli ek bulgu: Devri Geri Al penceresi, program yeniden başlamadan (ya da sonucu denetlemeden) "Devir geri alındı" diyebiliyor (1.3).

## 1. KÖK NEDEN

### 1.1 KDV iletisi yanlış düğmeyi söylüyor (MSUX 5) — kullanıcıyı ETKİLER
- Ortak sabit: server/lib/devir/preflight.mjs:20 → "Yıl Sonu Devri'ne dönüp Ön İzleme'yi yeniden başlatın". KDV iletisinin son adımı :776 bu sabiti ekler.
- Bu iletiler 2. adımda (Ön Denetim) görünür; oradaki düğmenin adı 'Yeniden Denetle' (client/assets/hof-devir.js:1032). Aynı ekranın kendi cümleleri doğru adı kullanıyor (:231, :233); kılavuz da (docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.html:487).
- Yalnız KDV iletisi değil: aynı sabit preflight.mjs:70, 91, 98, 285, 307, 317, 327, 337, 358, 370, 421, 501, 531'de de var. Aynı sözü elle yazanlar: :404, :439, :452 ("Dondurma bitince Ön İzleme'yi yeniden başlatın"), :627 ("Düzeltmeden sonra Ön İzleme'yi yeniden başlatın").
- 2.5.2'de de aynı (v2.5.2 preflight.mjs:19).

### 1.2 PDF'te kesilen metin (MSUX 7) — ETKİLER
- Kesilen yer tablo SÜTUNU değil, sayfa başındaki BİLGİ KUTUSU. Tablo hücreleri 40 satıra kadar sarılıyor (server/lib/devir/report.mjs:381 pdfCellLines: 40).
- Genişlik server/lib/report-pdf.mjs:196–197'de: 12 kutu → satırda 6 kutu; genişlik = (sayfa − boşluklar) / 6. Değerin yeri = kutu − 16 (:237).
- Değer önce 10'dan 7 puntoya küçülür, yine sığmazsa `doc.fit` "…" ile keser (:239–240). Kutunun BAŞLIĞI iki satıra inebiliyor (:224), DEĞERİ inemiyor.
- Hesap: ön izleme (6 sütun, dikey) kutu ≈ 82, değer ≈ 66 punto; uygulanmış rapor (8 sütun, yatay) kutu ≈ 123, değer ≈ 107 punto. Yazı genişliği ölçülmedi: uygulanmış raporda hangi kutunun kesildiği DOĞRULANMADI.
- Kutular report.mjs:363–376; kesilen ikisi 'Cari Bakiye Tipi' ("Borç ve Alacakları Aktar") ve 'Not' ("590 / 591 vergi öncesi dönem sonucudur."). Not bilgisinin uzunu raporun 'Listeler › Bilgi' satırında tam yazılı.

### 1.3 Devri Geri Al'ın sonucu görünmüyor (MSUX 8) — ETKİLER (paketin en ağır maddesi)
İlk şirkette (001) geri alma program yeniden açılırken uygulanır. Sonuç kaydediliyor: `devir.lastUndo` { ok, id, yil, an, neden } (server/lib/devir/undo.mjs:452 başarısız, :458 başarılı; :403 yazım). Gösteren yer yok:
- (a) GET arşiv listesi yalnız yenilemenin sonucunu verir (server/routes/devir.mjs:184 `sonYenile: lastRootRenew()`); geri almanınki yok. `lastUndoOf` (:278) yalnız /rapor (:262) ve geri alma ön bilgisinde (:973).
- (b) Tek görünen yer kalıcı raporun 'Son Devri Geri Al' satırı (hof-devir.js:1369). Son devir geri alınınca arşiv, dolayısıyla rapor kalmaz → satır hiç çizilmez.
- (c) Hazır ileti var ama HİÇBİR YER kullanmıyor: iletiler.mjs:715 "acilista-uygulanamadi" (grep: yalnız undo.mjs:452 kodu yazar + test). 'DEVİR NEDEN DURDU' kuralına aykırı.
- (d) Bekleme iletisi (iletiler.mjs:803–812) devir / yenile / geri al için ORTAK; "Açılışta Yıl Sonu Devri'nde sonucu ve Devir Raporu'nu kontrol edin" der. Geri almadan sonra o yılın Devir Raporu yoktur.
- (e) YENİ BULGU: pencere erken "Devir geri alındı." yazıyor (hof-devir.js:1784–1785):
  - Program kendiliğinden yeniden başlayamıyorsa (`yenidenBaslatma.istendi` false) :1814 koşulu tutmaz, doğrudan başarı cümlesi çizilir. Oysa geri alma yalnız HAZIRLANDI; şirket hâlâ devirli.
  - Yeniden başladıysa :1816–1821 sonucu okumadan "arsivden" = başarı yazar; açılışta uygulanamamış ya da 2 dakikalık bekleme sınırı (:1332) dolmuş olsa da. Yalnız 404 dalı (:1800–1803) arşiv listesine bakar.
  - Yenile bu iki durumu doğru ayırıyor (:337–343, :1461, :1480, :1521–1524); Geri Al o düzeni almamış. 2.5.2'de de aynı cümle var (v2.5.2 :1648).

### 1.4 'Fark' sütunu (MSUX 9) — ETKİLER
- report.mjs:284: Kapanış satırında 'Fark' = önce − sonra, yani KAPANIŞ FİŞİNİN TUTARI. Kullanıcı sıfır bekler, tutar görür.
- Öteki bölümlerde 'Fark' gerçek farktır (sıfır olmalı); aynı bölümün 'Dönem Net Kârı' TOPLAM satırında da gerçek fark (beklenen − yazılan). Rapor tek tablo → başlık yalnız bu bölüm için değiştirilemez.
- Aynı satırlarda 'Arşiv (Kesim Günü)' = kapanış öncesi, 'Yeni Yıl …' = kapanış sonrası; yani üç başlık da bu bölümde anlamca uymuyor.

### 1.5 'Nereye' çalışmıyor (dk-msux 5) — ETKİLER
Düğmeyi `iletiHtml` çizer (hof-devir.js:151–163); tıklamayı çizen yerin kendisi bağlar. Bağlı: Yönetim (:1885), Yenile penceresi (:1670), Geri Al penceresi (:1842), oturum kilidi penceresi (:634, yalnız devir:wizard).
BAĞLI OLMAYAN beş ana ekran penceresi (düğme görünür, tıklanınca bir şey olmaz):
1. Oturum kapandı (:602) 2. 'Oturum Bitirilemedi' (:684) 3. 'Vazgeçilemedi' (:697) 4. 'Şirket Bakımda' (:739) 5. Açılış bildirimi 'Devri Yenileme Uygulanamadı' (:806)
Ayrıca Yönetim'deki `git()` (:1697–1717) `yer: "oturum"` hedefini işlemez ("oturum:donem-kilidi", :130). Bu hedefi yalnız server/lib/period.mjs:61 üretir ve oturumda döner; Yönetim'de görünüp görünmediği DOĞRULANMADI.

### 1.6 Küçükler (dk-msux 1, 3) — ETKİLER ama düşük
- (1) Yönetim'deki Bitir onayı (`yenileBitir`) kilit hatırlatması yazmıyor; şeritteki `oturumBitir` yazıyor (kilitNotu, :655–671). D2 'Bitir kilidi kendisi alsın' işini yaparsa bu madde DÜŞER.
- (3) server/routes/invoices.mjs:1225 "… Düzenlemek için dönem kilidi açılmalı." ve :4529 "… Silmek için dönem kilidi açılmalı."; oturumda kilidin yeri (şerit) söylenmiyor.

## 2. EN KÜÇÜK DÜZELTME

| # | Yer | Bugün (AYNEN) | Öneri |
|---|---|---|---|
| M1 | preflight.mjs:20 | Yıl Sonu Devri'ne dönüp Ön İzleme'yi yeniden başlatın | Yıl Sonu Devri'ne dönüp Ön Denetim adımında Yeniden Denetle'ye basın |
| M2 | :404, :439, :452 | Dondurma bitince Ön İzleme'yi yeniden başlatın | Dondurma bitince Ön Denetim adımında Yeniden Denetle'ye basın |
| M3 | :627 | Düzeltmeden sonra Ön İzleme'yi yeniden başlatın | Düzeltmeden sonra Ön Denetim adımında Yeniden Denetle'ye basın |
| M4 | report.mjs:284 | … — Kapanış Öncesi / Sonrası | … — Kapanış Öncesi / Kapanış Sonrası / Kapanış Tutarı |
| M5 | iletiler.mjs:808 (yalnız geri alma beklerken) | Açılışta Yıl Sonu Devri'nde sonucu ve Devir Raporu'nu kontrol edin | Açılışta Yıl Sonu Devri'nde geri almanın sonucunu kontrol edin |
| M6 | hof-devir.js:1785 (yeniden başlatma isteniyor, kendiliğinden olmuyor) | Devir geri alındı. 2026 yılının devri kaldırıldı; şirket devirden önceki hâline döndü. | Devri geri alma hazırlandı. Programı yeniden başlatın; 2026 yılının devri açılışta geri alınacak. O zamana kadar şirket devirli hâlindedir. |
| M7 | Durum kartı (yeni) | — | başarılı: "2026 devri geri alındı (gün saat); şirket devirden önceki hâlinde." · başarısız: hazır "acilista-uygulanamadi" iletisi |
| M8 | invoices.mjs:1225 / :4529 (yalnız oturumda) | Düzenlemek / Silmek için dönem kilidi açılmalı. | Düzenlemek / Silmek için üstteki şeritte Dönem Kilidi'ni geriye alın. |

**M1–M3 — ZORUNLU EŞ DEĞİŞİKLİK:** `yenileAdimi` (preflight.mjs:37–50) Devri Yenile'de bu sözü "… düzeltme oturumunda Bitir'e yeniden basın"a çevirir: :40 sabite tam eşitlik (kendiliğinden uyar), :47 `… Ön İzleme'yi yeniden başlatın` kalıbı UYMAZ. :47'ye yeni kalıp EKLENİR, eskisi durur. Eklenmezse Yenile kartında olmayan 'Yeniden Denetle' düğmesi söylenir.
Kapsam seçeneği: A) yalnız ön denetimin iletileri; B) iletiler.mjs'teki aynı sözler de (:200, 215, 234, 254, 262, 316, 319, 352, 391, 430, 444, 509; routes/devir.mjs:425, 436). **ÖNERİ A**: B'dekilerin çoğu sonuç ekranındadır, orada düğme 'Yeniden Başla'dır; 'Yeniden Denetle' yanlış olurdu. İstisna: ön denetimde de gösterilen iki takas iletisi ("atanmamis-banka", "pos-bekleyen-kismi", `onIzleme: true` dalı) A'ya girer.
DEĞİŞMEZ: preflight.mjs:139, 140, 143 (S-D4A2-1 = A karar metni); "Ön İzleme'yi yeniden başlatın ve devri yeniden onaylayın" biçimi; ileti kodu, seviye, hedef, öteki üç alan.

**PDF kutusu:** A) report-pdf.mjs:228–240'ta 7 puntoda da sığmayan değer sözcük sınırından ikinci satıra iner; yalnız o zaman kart ~9 punto yükselir. Bugün kesilmeyen raporun yerleşimi AYNEN. B) yalnız Devir Raporu'na özel seçenek (pdfCellLines deseni, report-files.mjs:39). **ÖNERİ A** (kesinti hatası bütün raporlarda var), ama 'kesilen yoksa bayt bayt aynı yerleşim' kabul hücresiyle; tutmazsa B. İki satıra da sığmayan değer yine "…" ile biter.

**'Fark':** A) satır adı (M4); sayı, sütun başlığı, sıra AYNEN. B) sütun başlığını değiştirmek: bütün bölümleri etkiler, öteki bölümlerde YANLIŞ olur. **ÖNERİ A.** Plan sözü 'doğru adla' satır adıyla karşılanır; kullanıcıya bu söylenmeli.

**Geri Al sonucu** (Yenile'nin var olan düzeni örnek):
1. routes/devir.mjs:184 yanıtına `sonGeriAl: lastRootUndo()` — kök dosyanın ayarından okur (`lastRootRenew` deseni; başka şirket örneği AÇILMAZ). ok:false ise `ileti: devirGeriAlIletisi("acilista-uygulanamadi", { yil })`. `neden: "kesinti"` için de aynı ileti yeter (metni yarıda kesilmeyi sayıyor).
2. hof-devir.js Durum kartı: ok:false → `sonYenileHtml` (:981–984) eşi kart; ok:true → tek satır. Gizleme: aynı yıl için `an`dan SONRA alınmış bir devir varsa gösterilmez (yoksa yıllarca eski satır durur).
3. `yokla` / `cizIs`: gerekli + istendi false → M6. istendi true → açılıştan sonra arşiv listesi okunur; `sonGeriAl.id === job.id` ise ok'a göre başarı / hazır ileti; okunamazsa "sonuç okunamadı, Yıl Sonu Devri'nde bakın" — başarı YAZILMAZ (ders 4).
4. M5: iletiye `islem` parametresi; `renewStatusOf` `bekleyen` alanını zaten biliyor (:189+).
002 ve sonrası yeniden başlatmasız uygulanır, sonucu pencerede doğrudur → DEĞİŞMEZ.

**'Nereye':** ana sayfa bölümünde `[data-devir-git]` için TEK devredilmiş tıklama işleyicisi: ana → `anaHedefAc` (:743); yonetim → hedefAdresi; sihirbaz → /admin.html#devir; oturum → `oturumKilidiPenceresi` (yalnız `HOF.renewSession` varken). :634'teki özel satır kaldırılır (iki kez çalışmasın). Yalnız ana sayfada kurulur; Yönetim'in üç bağlayıcısı AYNEN. Bakım sırasında ana hedef yine bakım penceresine düşebilir: DOĞRULANMADI, kabulde bakılır.

**Eski dosya / göç:** göç GEREKMEZ (şema, ayar, sayı değişmez). 2.5.2 / 2.5.3 ile devredilmiş dosyanın SAKLI raporu eski satır adını gösterir (saklı rapor JSON'dur; `readableStoredReport` okuma anında çevirir — istenirse M4 oraya bir satırla eklenir, dosya yine değişmez; öneri: ekle). PDF kutusu çizimde düzeldiği için eski raporun PDF'i de düzelir. `devir.lastUndo` 2.5.2'den beri yazıldığından eski geri almanın sonucu da görünür.

## 3. KOMŞULAR
Aramalar: `Ön İzleme'yi`, `RESTART`, `data-devir-git`, `iletiHtml(`, `lastUndo`, `acilista-uygulanamadi`, `Kapanış Öncesi / Sonrası`, `cellLines`, `kilidi açılmalı` (server, client, test, docs).
- Eski sözü AYNEN tutan, beklentisi değişecek testler: devir-p2-kdv-yil-siniri-253 (:32, :410–418), devir-p2b-kdv-k2-253 (:32), devir-p2c-kdv-acilis-253, devir-son-o1-kdv-azalis-252 (:38), kta2-kdv-mahsup-sonrasi-252 (:61), kilit-bm-t5-3-251 (:76), kilit2-ileti-adimlari-251 (:38, :46), devir-d3-kural (:184), devir-d3-ileti-tum (:123–132), son-mm1-ileti (:18, :57–63), msux-oturum-kilidi-253 (:245), devir-d3-mutasyon.mjs (:113).
  12 dosya: 'yarım günlük metin işi'nin asıl hacmi budur. Aynı sözü taşıyan ama seçenek A'da DEĞİŞMEYECEK olan: devir-d3-uzman (:146), devir-ktapos (:383), son-mm1-ileti (:113). İki takas iletisinin (atanmamış banka, POS) metnini tutan test ayrıca aranmalı.
- Geri Al / 'Nereye': devir-d4c1-ileti, devir-d4c1-geri-al, devir-d4c1-geri-al-yollar, devir-d4c2-d5-girdileri (:98, :106), devir-d5-saf, devir-d5t2-saf, devir-d5t3-saf, devir-p3a-rapor-253, devir-d4c3-001-yenile, devir-d4c3-v251.
- Rapor: devir-d3-uc (:99, :157, :170–172), devir-d4b2-takas (:74), devir-d4b2-kesinti (:216), devir-dz1-253 (saklı 2.5.2 raporu). 'Kapanış Öncesi / Sonrası'nı tutan test BULUNMADI (yalnız report.mjs). 'Fark' sütun adı DEĞİŞMEDİĞİ için başlık testleri etkilenmez.
- report-pdf.mjs ORTAK (seçenek A): banka-210-altin, bkt2-…-252, bkt3-…-252, bulgu-223, cheques-overview, edm-gercek-duzenek, mi2-grup-ozeti-251, tablo-raporlari-u3-244.
- Ekran: senaryo-d5-devir-252 (:424), senaryo-d5t2-yenile (:509), senaryo-d5t3-001, -bekleme, -b5, senaryo-p3a-devir-253, senaryo-msux-253 (:210). Kaynak tarayıcılar: yazim-duzeni, lisans-servisi-izolasyonu, platform-tasinabilirlik, ci-kapi-listesi, kanit-araci.
- Para çekirdeğine DOKUNULMAZ → ders 60'ın mutabakat zorunluluğu doğmaz; tam `npm test` yine bir kez.
- Kılavuz :487 ve :501 doğru; değişiklik gerekmez.

## 4. KABUL HÜCRELERİ (11)
| # | Kurulum | Beklenen (kaynak) | Hangi yanlış kod geçerdi? |
|---|---|---|---|
| K1 | Mahsuptan sonra değişen KDV ayı, olağan devir | son adım M1; ekranda o adı taşıyan düğme VAR | yalnız metni değiştiren kod geçer → düğme adı DOM'dan okunur |
| K2 | Aynı durum Devri Yenile oturumunda | "Düzeltme oturumunda Bitir'e yeniden basın" (B 244) | RESTART'ı elle iki yerde yazan kod kalır |
| K3 | e-Belge dondurması (M2), Yenile'de | "Dondurma bitince düzeltme oturumunda Bitir'e yeniden basın" | :47 kalıbını güncellemeyen kod YALNIZ burada kırılır |
| K4 | Ön izleme PDF'i (dikey) ve uygulanmış PDF (yatay) | kutularda "Borç ve Alacakları Aktar" ve "590 / 591 vergi öncesi dönem sonucudur." tam; "…" yok | yalnız yatayı deneyen test; ikisi de okunur |
| K5 | Değeri sığan bir rapor (ör. Cari Mizanı PDF'i) | önce / sonra yerleşim aynı | kartı herkese yükselten kod |
| K6 | Satış 10.000, gider 4.000 (KDV hariç), kapanış | 600 satırının adı "… Kapanış Tutarı"; tutarların büyüklüğü 600 → 10.000, 590 → 6.000 (elle); Fark sütununun sayısı eskiyle aynı; TOPLAM Fark 0 | işareti / sırayı ya da başlığı değiştiren kod |
| K7 | 001, yeniden başlatma kendiliğinden OLMUYOR | M6; "geri alındı" sözü YOK; arşiv hâlâ kayıtlı | bugünkü kod (kırmızı) |
| K8 | 001, açılışta uygulanamama ZORLA (ders 20) | pencere ve Durum kartı hazır iletinin dört alanıyla; arşiv duruyor | istendi true'da sonucu okumayan bugünkü kod |
| K9 | 001, başarı; TEK arşiv vardı | yeniden girişte "2026 devri geri alındı …" satırı; rapor yok | sonucu yalnız raporda gösteren bugünkü kod; iki arşivle denenirse yanlış geçer |
| K10 | K9'dan sonra 2026 yeniden devredilir | satır KALKAR | gizleme koşulunu unutan kod |
| K11 | 1.5'teki beş pencerenin her biri | tıklama hedefi açar, bir kez | yalnız bakım penceresini bağlayan kod; iki işleyicinin birden çalışması |

## 5. RİSK
- DÜŞÜK (metin) / ORTA-DÜŞÜK (Geri Al penceresinin durum akışı; ortak PDF çizimi). Para kuralı sorusu YOK.
- Asıl tehlike: `yenileAdimi` kalıbının birlikte değişmemesi (K3) ve ortak PDF yerleşiminin kayması (K5).
- 'Geri Al' maddesi plandaki 'metin' işinden büyüktür (sunucu yanıtına bir alan + pencere akışı) ama yanlış başarı cümlesi yüzünden paketin en değerli parçasıdır.

**KULLANICIYA SORULMALI (davranış; koda girmeden):** 'Onaylamak İçin Şirket Kodu' kutusu (hof-devir.js:1073).
- Bugün 'Yıl Sonu Devrini Başlat' ile gelince kod DOLU gelir (:1892); sayfa yenilenip sihirbaza dönülünce BOŞ (:860). İki davranış birden var.
- A) Boş gelsin, kullanıcı yazsın (ör. 001). B) Her yoldan dolu gelsin.
- 'Şirket Verisini Sıfırla' için karar B yönündeydi (CLAUDE.md: "onay kutusu şirket koduyla dolu gelir"); o karar devri kapsamıyor. Öneri: B (aynı alışkanlık; devirden önce zorunlu yedek var ve devir Geri Al'la dönüyor).

## 6. SÜRE VE OKUNMAYANLAR
- Plan: yarım gün. Tahmin: 0,25–0,5 gün. Kod yazımı kısadır; süreyi 12 testin beklentisi, bir tam `npm test` (~1,5 saat; CLAUDE.md DÖNGÜ FRENİ), ekran senaryoları ve dar kontrol belirler.
- Dar kalması istenirse önce kesilecek: M8, sonra 1.6 (1) (D2'ye bağlı).
- OKUNMADI / DOĞRULANMADI: PDF yazı genişliği ölçümü; `oturum` hedefinin Yönetim'de görünüp görünmediği; fatura yolunun oturumda olduğunu nereden bileceği (M8; period.mjs:61 biliyor, invoices.mjs'e açılıp açılmadığı); `devir.lastUndo`nun Şirket Verisini Sıfırla'da kalıp kalmadığı; Cari Mizanı geçen yıl süzgecinin sıfır satırı (MSUX 10, overview.mjs:87–97 kısmen okundu, kök neden yazılmadı); test dosyalarının listelenen satırları dışında kalanı.

## 7. BU PAKETTE YAPILMAYACAKLAR
- Programı / kullanıcıyı ETKİLEMEYEN (20.11 kuralı) — 6: DKC (a), (c), (d); DZ1 (c), (d); P3a (c). MSUX (12) oturumda pratikte erişilmiyor (kayda göre).
- BİLİNEN SINIR adayı (görünüm, sayı doğru) — 8: DKC (b) iç kimlik; DZ1 (a) stok sırası; DZ1 (b) saklı raporda sıra; P3a (a), (b), (d); MSUX (10), (11).
- Başka paket: dk-msux (2), (4) → D2; (6) ayrı karar.

## ÖNERİ (kapsam dışı)
- 'Not' kutusu kaldırılabilir: aynı bilgi raporun 'Bilgi' satırında tam yazılı.
- 'Listeler' bağ satırlarında iç kimlik yerine belge no + tarih + cari adı (DKC (b)).
- iletiler.mjs'in sonuç ekranı cümleleri ayrı bir turda 'Yeniden Başla' düğmesinin adıyla eşlenebilir (seçenek B).
