# dk-ud4586: UD #4586 düzeltme turunun tek dar kontrolü (RAPOR)

İncelenen: e8f58a955 (taban t252-ud4586-taban = 93335e958; ara commit b506d2bd0). Fark: `git diff t252-ud4586-taban..e8f58a955 -- . ':!docs'`.
Betikler ve ham çıktılar: `docs/kanit/2026-12-11/dk-ud4586/`. Eski kodlar ayrı kopyada çalıştırıldı (`git worktree add --detach`): taban `/root/destek-ortam/dk-ud4586/eski`, ara commit `/root/destek-ortam/dk-ud4586/b506`.

SÜREN KOŞU: yok (11.12.2026 11:25 UTC; bütün sondalar bitti).

## SONUÇ (üç cümle)
1. Kilitten ya da devirden sonra yazılan kuralına giren iadelerin hepsinde yeni kod beklenen sayıları verdi. Bu sayılar devirsiz yolda yaklaşık 40 kurguda, devirli yolda 18 kurguda (her biri yeni / b506 / taban yan yana) ve iki saat diliminde ölçüldü. Kart Toplam / Ödenen / Kalan, faturanın açığı, carinin öbür borçları, Gecikmiş Borç, Alacak Yaşlandırma ve bakiye tuttu; devirli sayılar devirsizle aynı çıktı. Ana Defter, Hesap Mizanı, Cari Mizanı, KDV Özeti ve Yevmiye tabanla birebir aynı.
2. Farkın getirdiği YENİ bir YÜKSEK / ORTA bulgu (gerileme) YOK.
3. Tek kayda değer nokta, önceden var olan bir sınıftır (taban K2'de birebir aynı). Kilit KALDIRILINCA kartın Toplam'ı yeniden eşitlenmiyor, kilitsiz ara hâlde Gecikmiş Borç eksik görünüyor. Kilit yeniden konunca sayılar düzeliyor. Yeni kod B2 türünde bu ara hâldeki farkı büyütüyor (gecikmiş: taban 400, yeni 100, kilitsiz kurala göre 700). Bitiş çizgisi ölçüsüyle para sayısı sınıfında olduğu için aşağıda KULLANICIYA SORULMALI diye yazıldı; önerim "uç durum, BİLİNEN SINIR + 2.5.3".

**YÜKSEK / ORTA YOK** (farkın getirdiği gerileme olarak).

## BULGULAR

### B1: Kilit kaldırılınca (ya da iadenin gerisine çekilince) faturanın kartı yeniden eşitlenmiyor; kilitsiz ara hâlde Gecikmiş Borç eksik
- SINIF: ORTA (para sayısı: Gecikmiş Borç, faturanın açığı), ÖNCEDEN VAR. Yeni kod bu sınıfı B2 türünde "açığı aşan kısma" genişletiyor. Uç durum: kilit, iade yazıldıktan sonra kaldırılıyor ya da iadenin tarihinin gerisine alınıyor ve öyle bırakılıyor.
- YER: `server/routes/invoices.mjs:2416` (`lockKept`, kartın tuttuğu pay) ve :2582 (açılış onarımı `decide(..., keptHere ? lockKept(state) : null)`). Kartın Toplam'ı iade yazılırken o anki kilide göre yazılıyor (anlık görüntü). Tek borç sırası (`server/lib/obligation-queue.mjs:1021`) ise iadeyi her hesapta o anki kilide göre "kuralına giren / girmeyen" sayıyor. Kilit kalkınca ikisi ayrışıyor.
- BETİK: `docs/kanit/2026-12-11/dk-ud4586/prob-devirsiz.mjs` (kurgular KS39, GERI, K2_KALKIK, KS39_DUZENLE); çıktılar `devirsiz*-{yeni,b506,eski}-UTC.txt`, özet `ozet-devirsiz2-UTC.txt` / `ozet-devirsiz3-UTC.txt`. Kurgu: eski borç D 1.000 (01.11.2026), taksitli fatura F 3 × 300 (01.12.2026), 10.12'de kart tahsilatı 300, kilit 31.12.2026, 10.01.2027'de F'ye iade. Tutarlar TL; çıktıda kuruş.
  - B2 (3 adet iade, 900), kilit KALKMIŞ hâli (KS39 "kalkik" ve GERI):
    - yeni / b506: kart 900 / 300 / 600, F açığı 600, D 100, bakiye 700, gecikmiş 100.
    - taban: kart 600 / 300 / 300, F 300, D 400, gecikmiş 400.
    - Kilitsiz iade kuralına göre olması gereken: F 0, D 700, gecikmiş 700.
    - Kilit yeniden konunca (KS39 "son") yeni kod B2 sayılarına döner: 900 / 900 / 0, F 0, D 700, gecikmiş 700.
  - K2 (1 adet iade, 300), kilit kalkmış hâli (K2_KALKIK): yeni, b506 ve taban AYNI. Kart 900 / 300 / 600, F 600, D 700, gecikmiş 700. Kilitsiz kurala göre F 300, D 1.000, gecikmiş 1.000 olmalı. Taban da aynı sınıftan.
  - Kilit kalkıkken iade Düzenle ile kaydedilirse (KS39_DUZENLE) kart 300'e iner ve kilit yeniden konunca da 300 kalır. Para sayıları doğru (F 0, D 700, gecikmiş 700, bakiye 700). Taban da aynı.
  - Bütün hâllerde bakiye, Ana Defter ve Mutabakat Testi doğru; Ödenen + Kalan = Toplam.
- KÖK NEDEN: kartın hedefi (Toplam) iadenin yazıldığı / düzenlendiği andaki kilitle belirleniyor ve kilit değişince yeniden hesaplanmıyor. Açılış onarımı da tutulan payı (`held = closed + excess`) koruyor. Sıra ise kilidin şimdiki yerine bakıyor.
- ESKİ KODDA: önceden var. Tabanda K2 birebir aynı, B2'de farkın büyüklüğü farklı (400 / 100). v2.5.1 ile ÖLÇÜLMEDİ (DOĞRULANMADI). 2.5.1'de kuralın kendisi (kilitli dönemde kart küçülmez) yoktu, büyük olasılıkla bu ara hâl de yoktu.
- EN KÜÇÜK DÜZELTME: Dönem Kilidi değişince (PUT period-lock) bağlı iadesi olan faturaların kart hedefini şimdiki kilide göre yeniden kurmak. Açılış onarımının `decide`'ı `lockKept` şimdiki kilitle çağrılarak kullanılır. Bu kartı küçültüp büyütür; para kuralıdır (ders 43), bu turda yapılmaz.
- KULLANICIYA SORULMALI (ders 43; kilit kaldırma emsali KS39-1 = A):
  - A) Uç durum böyle kalsın (BİLİNEN SINIR); kilit değişince kartları eşitleme 2.5.3'te. **Öneri: A.** Gerekçe: KS39-1 = A ile kilidi kaldırıp yeniden koymanın "programın bugünkü davranışı" kabul edildi; kilit yeniden konunca sayılar doğruya dönüyor; bakiye ve defter her hâlde doğru; K2 türü tabanda da var.
  - B) Kilit değiştiğinde kartlar şimdiki kilide göre yeniden eşitlensin (2.5.2'de; yeni düzeltme turu + dar kontrol, ~3 saat).
  - Sayılar yukarıda (B2 kilitsiz ara hâl gecikmiş: taban 400, yeni 100, kurala göre 700; K2: üçü de 700, kurala göre 1.000).

### B2: DÜŞÜK, iadenin kendi "Kapatanlar" verisinde adsız taksit satırları (görünüm, kullanıcıya görünmüyor)
- `GET /api/workspace/invoices/<iade>` yanıtında iadenin kapatanlarına taksit kapanışları kimliği / etiketi boş satırlar olarak giriyor (`prob-okuyan.mjs`, `okuyan-yeni-UTC.txt`). İstemci iade belgelerinin Kapatanlar listesini çizmiyor (`client/assets/hof-invoices.js` closersHtml, iade için ""), bu yüzden ekranda görünmüyor. Tutarlar doğru. SONRAKİ SÜRÜME.

### B3: DÜŞÜK, carinin kart listesinde `planOwnRemaining` ile `planRemaining` ayrışıyor (B2: 600 / 0)
- `server/routes/accounts.mjs:445` civarı. İstemci bu alanı kullanmıyor; kartın taksit satırlarında ₺ (tahsilat) düğmesi `ownRemaining`'e göre çıkıyor (önceden var, avans sınıfı). Para sayısı değil. SONRAKİ SÜRÜME.

## NE ARA (her maddeye bir satır)
- (a) TEK ÖLÇÜ: DENENDİ. Yöntem: kod okuma, kurguların sonuçları ve iki saat dilimi.
  - Kod okuma: rotada `underLock(bondLockNow(), original.issueDate, doc.date)` ve arşiv iadesinde aynı ölçü; sırada `originDay <= bondLock(link.from.date)` + `writeLock === undefined`.
  - Kurgular (`prob-devirsiz.mjs`, `prob-devirli.mjs`): tek kilit, kilit zinciri (ZINCIR), kilidin ileri alınması (ILERI), kaldırılıp yeniden konması (KS39), iadenin gerisine çekilmesi (GERI), kilitten önce yazılıp kilitten sonra düzenlenen iade (KS39_DUZENLE, KS39_ACILIS), iadenin tarihinin Düzenle ile değişmesi (DUZENLE_TARIH: 200, sayılar aynı), bağlı faturanın Düzenle ile değişmesi (DUZENLE_FATURA: üç kodda da 400 "İadenin asıl faturası düzenlemede değişmez", sayılar aynı), iptal / silme (SIL), işaretsiz (2.5.1 biçimi) iade (testlerde var, sonda yok), alış iadesi (ALIS_*: alış faturası taksitlendirilemiyor, uzantı kapsam dışı).
  - İki saat dilimi: UTC ve Europe/Istanbul aynı (`devirsiz-yeni-IST.txt`, `devirli-yeni-IST.txt`).
  - Sonuç: kilit dururken iki ölçü her durumda aynı iadeyi sayıyor. Ayrışma yalnız kilit kalkınca (B1).
- (b) UZANTININ SINIRI VE SIRASI: DENENDİ (`prob-devirsiz.mjs`).
  - Kartın kilit anında bağsız ödenen taksiti yerinde kalıyor: KISMI, KISMI_B, PESIN_K.
  - Kart tahsilatı önce / sonra: K2_SONRA_TAHSIL 900 / 700 / 200, B2_SONRA_TAHSIL, SONRA_KART_ONCE(_B).
  - Kilitli dönemde kısmen ödenmiş taksit: KISMI 900 / 750 / 150.
  - İadenin kendi geri ödemesi: K2_GERIODE 900 / 500 / 400, F 400, D 1.000.
  - Aynı faturaya iki iade, iki sırada: IKI_IADE_12 / _21 = B2. Karma (kilitsiz + kilitli): kart 600 / 600 / 0, D 700.
  - Peşin + kart: PESIN, PESIN_K. Taksit sayısı 1 / 12: T1, T12, T12_K.
  - Kapsayan Mevcut Borç kartı: MB_KART / MB_KART_K, uzantı MB kartına uzanmıyor, MB'nin ödeneni 0. MB kartının kendi kırpılması tabanla aynı sınıf; kod farkta yok.
  - Taksit vadesi sonradan değişmiş: VADE, en eski vadeden kapatıyor.
  - Faturaya bağlı nakit tahsilatla "fazla ödenmiş" taksitli fatura (FAZLA_*): program taksitli faturaya bağlı tahsilatı reddediyor (409), kurgu kurulamıyor.
  - POS, Mahsup Et ve çek / senet: DENENMEDİ.
- (c) OKUYAN HER YOL: DENENDİ (`prob-okuyan.mjs`, `okuyan-{yeni,eski}-UTC.txt`; B2 / K2, devirsiz ve devirli). Kurala uygun ve devirli = devirsiz çıkanlar: Cari Listesi, Açık Faturalar, Taksit Kartları, Taksit Vadeleri, Geciken Taksitler, Grup Tahsilat / Gecikme, Cari Ekstre, fatura kartı Kapatanlar (iade kapanışı "Bağlı" satır; tutar doğru), takvim / zil (`/dues`), carinin toplamları, cari listesi. Arşiv okuması `obligation-input.mjs:190` (tek girdi kurucusu), bütün sıra çağrıları buradan geçiyor. Mahsup Et kalem listesi, devir ön izlemesi ve devir planı ekranı ayrıca DENENMEDİ. Ödeme Hatırlatma ve Alacak Yaşlandırma aynı sıradan; Alacak Yaşlandırma satırı devirli sondada okundu (`ozet-devirli-UTC.txt`, "yas=").
- (d) YENİDEN BAŞLATMA VE ESKİ VERİ: yeniden başlatma DENENDİ (*_ACILIS, ACILIS_B2 / K2): sayılar aynı. 2.5.1'in gerçek koduyla yazılmış veri DENENMEDİ (testler g5 / k ve ana oturum kapsıyor). Yedek → geri yükleme DENENMEDİ.
- (e) DEVİR: DENENDİ (`prob-devirli.mjs`, `ozet-devirli-UTC.txt`). 18 kurguda devirli = devirsiz (kart, taksitler, bakiye, gecikmiş, Alacak Yaşlandırma).
  - Açığı aşan (B2) ve açığın içindeki (K2) iade; bağsız (E_BAGSIZ); kısmi; 12 taksit; peşin; iki iade; sonra tahsil; geri ödeme; carinin ikinci kartı (IKINCI_KART, uzanmıyor); yeniden başlatma.
  - Devri Geri Al (GERIAL_B2): iade kalkıyor, bakiye 1.600, kart 900 / 300 / 600; b506 ile aynı.
  - b506 ve tabanda devirli B2: kart 900 / 300 / 600, gecikmiş 100, işaret yok (beklenen kırmızı).
  - DENENMEDİ: Devri Yenile ve arşiv iadesinin Düzenle / Sil'i (testler kapsıyor), kartı taşınmamış fatura, iki arşiv faturası.
- (f) TESTLER:
  - Kod okuması: `test/ud4586b-iade-kart-252.test.mjs` ve `test/ud4586c-devirli-iade-252.test.mjs` B2 / K2 / B3 / devirli sayılarını ayırt edici veriyle istiyor. Taksitleri en yeniden kapatan kod K2'de 01.02'yi açık bırakır (beklenen 01.04 açık); uzantısız kod B2'de 900 / 300 / 600 verir; uzantıyı MB kartına uygulayan kod d79'da kartı ödenmiş gösterir; arşiv başvurusunu yok sayan kod devirli B2'de gecikmişi 100 verir. Hepsini yakalıyor.
  - Sondalarım bu yanlış yolların ikisini gerçek programda gösterdi: tabanda en yeniden / uzantısız, b506'da arşivi yok sayan.
  - Uçtan uca `senaryo-d5t3-b5.mjs`: beklenti gevşemedi, yalnız Aralık mahsubu Geri Al → yeniden mahsup adımları eklendi.
  - Dosya adları ders 33'e uygun.
  - Testlerin tabanda kırmızı koşusu DENENMEDİ (ana oturumun işi).
- (g) PARA / DEFTER: DENENDİ (`prob-defter.mjs`, `defter-{yeni,eski}-UTC.txt`). B2 ve K2'de, devirsiz ve devirli, Cari Mizanı, Hesap Mizanı, KDV Özeti, Yevmiye ve bakiye yeni = taban. Örnek Cari Mizanı satırı: B2 bakiye 700 Borçlu, K2 1.300 Borçlu. KDV oranı sondada 0, yalnız yapısal eşitlik ölçüldü.
- (h) KOMŞULAR / MUTABAKAT: yeniden KOŞULMADI (görev gereği). Her sondada `/ledger/integrity` ok.
- (i) UZANTI SINIRI: DENENDİ.
  - Kilitten sonra kart tahsilatı + iade: K2_SONRA_TAHSIL, B2_SONRA_TAHSIL, SONRA_KART_ONCE(_B). Kilitten önce kart tahsilatı + iade: B2, K2, VADE. Kilit anında bağsız kapanan taksit: KISMI*, PESIN_K. Devirli: SONRA_KART_ONCE_B / K, SONRA_TAHSIL.
  - Hiçbir taksit kilit anındaki açığından fazla kapanmıyor; Ödenen + Kalan = Toplam.
  - b506'ya göre devirsiz iki sayı değişti:
    - SONRA_KART_ONCE: b506 01.03 taksitini açık bırakıyordu, yeni kod en eskiden kapatıp 01.04'ü açık bırakıyor.
    - SONRA_KART_ONCE_B: b506 D'yi 400 gösteriyordu, yeni kod B2 sayılarını veriyor (D 700, gecikmiş 700).
  - İkisi de S-KS35-2 = A "en eski taksitten" ve S-UD4586-1 = A'dan türüyor. KULLANICIYA SORULACAK yeni kural yok.
- Genel (prensip §3): sıra değişimi (iade / tahsilat, kilit / iade, devir / iade) DENENDİ; iki saat dilimi DENENDİ; yıl dönümü (31.12 kilit, 10.01 iade) DENENDİ; iki kişi aynı anda, yarıda kesilme, sil + aynı adla yeniden aç DENENMEDİ.

## DEĞERLENDİRMELER
- BAŞ MİMAR NETLEŞTİRMESİ: UYUYOR. Ölçülen sayılar S-UD4586-1 = A (B2 900 / 900 / 0, F 0, D 700, gecikmiş 700) ve S-KS35-2 = A ile aynı. K2 sayıları (F 300, D 1.000, gecikmiş 1.000) netleştirmede 2.5.1 açık kalemleri olarak verildi; v2.5.1 ile kendim ölçmedim.
- BM-UD4586-AJ-1 = A: UYUYOR. "Önce faturanın kalemi, sonra kendi kartı (en eski), artan en eski borca" kuralı B2 / K2 / B3 / iki iade / geri ödeme kurgularında tutarlı. Yeni para kuralı yok: yön kullanıcı kararlarından türüyor. Kapsayan Mevcut Borç kartı değişmiyor (S-KLDK-2 = A).
- BM-UD4586-DVR-1 = A: UYUYOR. 18 kurguda devirli = devirsiz. Devri Geri Al, b506 ile aynı. Uzantı carinin öbür kartına ve MB kartına uzanmıyor.
- BM-UD4586-SINIR-1 = A: UYUYOR. Girdi kurucusuna eklenen arşiv okuması devirsiz dosyada boş sorgu, sayıları değiştirmiyor. Üst sınır değişikliğinin devirsiz etkisi (iki kurgu) kullanıcı kararlarından türüyor (yukarıda (i)). Hız ölçülmedi (ana oturumun işi).
- UYGULANACAK TASARIM (devirsiz): UYUYOR. Kilit dururken her ölçümde uyuyor; kilit kalkınca kart anlık görüntüde kalıyor (B1, önceden var sınıf).
- UYGULANACAK TASARIM (devirli): UYUYOR. Arşiv iadesine işaret aynı ölçüyle yazılıyor (yeni 1, eski kodlarda yok).
- BEKLENEN SAYILAR (devirsiz): UYUYOR. B2, K2 ve B3 türü aynen. d79 / MB kartı: iade en eski borca gidiyor, MB kartı ödenmiş görünmüyor.
- BEKLENEN SAYILAR (devirli): UYUYOR. Devirli = devirsiz.

## DOĞRULANMADI
- B1'in v2.5.1'deki hâli (yalnız tabanla karşılaştırıldı).
- K2 beklenen sayılarının v2.5.1 gerçek koduyla kendi ölçümüm.

## DENENMEYEN
- POS ile tahsil edilmiş fatura ve POS iadesi (S-KTAPOS-1).
- Mahsup Et ile kapanmış fatura ve Mahsup Et kalem listesi.
- Çek / senetle tahsil.
- Devir ön izlemesi ve Devri Yenile (testler kapsıyor).
- Arşiv iadesinin Düzenle / Sil'i.
- İki arşiv faturası; kartı yeni yıla taşınmamış arşiv faturası.
- 2.5.1 gerçek koduyla yazılmış veri; yedek → geri yükleme.
- İki kişi aynı anda; yarıda kesilme.
- Testlerin tabanda kırmızı koşusu, mutasyon, tam test, komşu taraması, mutabakat / kâhin / UD tohumları, e2e, hız, ekran yürüyüşü (görev gereği ana oturum / CI).

## SONRAKİ SÜRÜME (20.11 kuralı: programın sayılarını ya da kullanıcının gördüğünü değiştirmeyenler)
- B2: iadenin API Kapatanlar verisinde adsız taksit satırları (ekranda çizilmiyor).
- B3: `planOwnRemaining` ile `planRemaining` ayrışması (istemci kullanmıyor); kart satırındaki ₺ düğmesi (önceden var).
- Açılış onarımında, iadesi tutulan faturalar için satır başına `lockKeptReturns` sorgusu (`invoices.mjs:2400`, :2582). Hız ölçülmedi; çok iadeli büyük dosyada açılışa yük olabilir.

## OKUDUĞUM DOSYALAR (bağımsızlık denetimi)
- CLAUDE.md
- docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md
- docs/devir/2.5.2-DEVAM/dk-ud4586-istem.txt (kendi görev metnim)
- Fark: server/lib/obligation-queue.mjs, server/lib/obligation-input.mjs, server/lib/devir/archive-invoices.mjs, server/routes/invoices.mjs
- test/ud4586b-iade-kart-252.test.mjs, test/ud4586c-devirli-iade-252.test.mjs, test/e2e/senaryo-d5t3-b5.mjs
- Yardımcılar: test/banka-210-ortak.mjs, test/fixtures/devir-d4a-yeni-yil.mjs, devir-d4b1-ortak.mjs, devir-d4b2-ortak.mjs, devir-d4c1-ortak.mjs, test/helpers.mjs
- server/routes/accounts.mjs (planOwnRemaining çevresi), client/assets/hof-invoices.js (closersHtml)
- Okuma yasağındaki hiçbir dosya açılmadı.

## YEDEK DALI
claude/ajan-252-dk-ud4586. Son commit bu raporun commit'i (aşağıda `git ls-remote` ile okunur).
