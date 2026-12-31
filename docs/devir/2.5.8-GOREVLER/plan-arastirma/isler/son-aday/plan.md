# 2.5.8 planı — test düzeni, zorunlu testler, son aday, paket, takvim (31.12.2026)

Ürün kodu v2.5.7 ile aynı (client, server, test, tools, package.json, .github farkı boş). Hiçbir bölüm programın davranışını değiştirmez, para çekirdeğine dokunmaz. Betik ve çıktılar bu klasörde.
Kısaltma: UD = Uzun Doğrulama (GitHub'daki uzun koşu); CI = her göndermede koşan testler.

### 17) G16 — GitHub eylem sürümleri
- BUGÜN: bütün koşular yeşil. GitHub her işe şu uyarıyı yazıyor (UD kapısı ve Windows işinin notu okundu): "Node.js 20 is deprecated … being forced to run on Node.js 24: checkout@v4, download-artifact@v4, setup-node@v4". Eylemler bugün de Node 24 ile çalışıyor; acil değil, müşteri etkisi yok.
- NEDEN VE YERİ (toplam 59 satır):
  | Eylem | Bugün | Olacak | ci.yml | uzun-dogrulama.yml | windows.yml | release.yml |
  |---|---|---|---|---|---|---|
  | checkout (19) | v4 | v5 | 36, 68, 333, 381, 410, 434 | 46, 76, 111, 138, 163, 185, 207, 228 | 15, 46 | 23, 48, 254 |
  | setup-node (19) | v4 | v5 | 41, 73, 338, 382, 411, 435 | 50, 80, 115, 139, 164, 186, 208, 229 | 16, 47 | 28, 53, 255 |
  | setup-go (3) | v5 | v6 | — | — | 20 | 32, 57 |
  | upload-artifact (14) | v4 | v6 | 53, 312, 318, 365, 392, 439 | 57, 87, 122, 148, 171, 193, 215 | 30 | — |
  | download-artifact (4) | v4 | v7 | 414 | 232 | 50 | 258 |
- ÇÖZÜM: "başla"dan sonraki ilk iki gönderme, sırayla:
  1. Test düzeni (UD bölümleri ve devirsiz senaryonun düzeltmesi, aşağıda) → CI. 2027'nin ilk tam koşusu olur; tarihe bağlı kırmızı varsa eylem değişikliğiyle karışmadan görülür.
  2. Yalnız eylem sürümleri, dört dosya birlikte (yükleme ve indirme eylemi ayrı ayrı değiştirilmez) → CI + UD + windows.yml, aynı commit'te. Kırmızıysa yalnız bu commit geri alınır.
- AYNI KODU KULLANAN YOLLAR: windows.yml'yi release.yml de çağırır (247). Başka dallardaki olcek.yml ve deneme-resim.yml'ye dokunulmaz.
- NASIL BOZULUR?: kayıt dosyaları kapıya eksik iner · iki eylem farklı ana sürümde kalır · npm / Go önbelleği tutmaz, iş uzar · bir satır atlanır · release.yml'deki hata ancak yayın günü görülür.
- TESTLER: `python3 -I -c "import yaml,sys; yaml.safe_load(open(sys.argv[1]))" <dosya>` dördünde · `grep -nE 'actions/(checkout|setup-node|setup-go|upload-artifact|download-artifact)@'` → her eylem tek sürüm, 59 satır · node --test ci-kapi-listesi, kanit-araci, platform-tasinabilirlik · CI kapı günlüğünde kayıt sayısı öncekiyle aynı ve Node 20 notu yok.
  Sınanamayan: release.yml yalnız etiketle koşar; aynı eylemler CI ve windows.yml'de görülmüş olur. Yayın günü düşerse yayın durmaz: 5 dosyayı kullanıcı elle yükler, bu iş yalnız eksikleri tamamlar.
- ÇELİŞKİ DENETİMİ: 2.5.7 iş listesi 282 (sürümün son günlerinde değiştirilmez; sürüm numaraları oradan) ve 2.5.8 listesi 47 (en erken adımda) → uyumlu.
- DOSYALAR: .github/workflows/ci.yml, uzun-dogrulama.yml, windows.yml, release.yml.
- BOYUT VE RİSK: küçük; para çekirdeği değil. Ana oturum yapar, ajan açılmaz.
- SONUÇ: YAPILIR.

### TD-1) Uzun Doğrulama bölümleri ve iş süreleri
- BUGÜN (GitHub'dan okundu, `sure-*.txt`):
  | Koşu | En uzun işler (dk) |
  |---|---|
  | UD 52468304214 (toplam 5 sa 49 dk) | 8601-10000: **296** · 5001-7000: 165 · 7001-8600: 134 · Mutabakat Windows 119 · 1-5000: 51 · öbürleri ≤ 102 |
  | CI 52466789937 (toplam 2 sa 57 dk) | Uçtan uca 174 · Windows testleri 126 / 126 / 114 / 102 · Mutasyon 103 · Linux ≤ 68 · Kâhinler 34 |
  Kural 240 dk, GitHub sınırı 360, bizim iş sınırımız 345. CI'de 240'ı aşan iş YOK. DİKKAT: ekran testi işi büyüyor: 139 (21.12) → 157 → 169 → 188 (28.12) → 187 dk (29.12, ana dal).
- NEDEN VE YERİ: uzun-dogrulama.yml:74 (bölümler), :242 (kapının beklenen adları). Her bölüm diziyi baştan yürütür, yalnız kendi aralığını doğrular (test/mutabakat/motor.mjs:2743–2775).
- ÇÖZÜM: 8601-10000 → **8601-9100, 9101-9550, 9551-10000**. Matris 6 bölüm olur (sınır 6); max-parallel 4 kalır. Doğrulanan işlem yine 1–10.000; istek yağmuru yalnız son bölümde kalır (motor.mjs:2786).
  Tahmin (`sure-tahmin.py`; bilinmeyen, ilk 8.600 işlemin doğrulamasız süresi; 15 / 45 / 90 dk varsayıldı):
  | Seçenek | 15 dk | 45 dk | 90 dk |
  |---|---|---|---|
  | İki bölüm (8601-9300, 9301-10000) | 150 · 162 | 166 · 179 | 189 · 204 |
  | Üç bölüm (ÖNERİ) | 110 · 106 · 111 | 130 · 128 · 135 | 160 · 161 · 169 |
  Üç bölüm seçildi: aynı koşunun makineleri birbirinden çok farklı hızda, iki bölüm yavaş makinede yine 240'a dayanır. Önek burada ölçülmek istendi: 8.600 işlem, başka ajanların da çalıştığı makinede 600 sn'de bitmedi → kesin değer bilinmiyor (ikinci ölçüm süre sınırında kesildi).
- EKRAN TESTİ İŞİ: yeni ekran testleri (Teklif, Silineni Kurtarma) eklenince süre okunur. 210 dk'yı geçerse iş ikiye bölünür: ci.yml `e2e` → iki iş, ikisi de kapının needs'inde, kayıtları kanit-e2e-1 / -2. release.yml'nin "Testler (Ekran)" işi de 174 dk, birlikte bölünür (ci-kapi-listesi:75–95 değişir). Şimdi bölünmez.
- AYNI KODU KULLANAN YOLLAR: `--bolum` yalnız UD'de; npm test'teki kısa mutabakatlar etkilenmez.
- NASIL BOZULUR?: aralıkta boşluk / çakışma · ad kapı listesinde yok · son bölüm 10.000'de bitmez, yağmur hiç koşmaz.
- TESTLER: test/ci-kapi-listesi.test.mjs:172–174 boşluksuzluğu, :158–161 adları tutar. KOPYADA DENENDİ (`ud-bolum.patch`, iki satır): bugünkü dosya 10 / 10, üç bölümle 10 / 10; 9102 yazılınca "bölümler 1 … 10.000'i kapsamıyor", kapıdan ad silinince "koşuyor ama kapı beklemiyor" diye kırmızı. "Hangi yanlış kod geçerdi?": bölüm doğru adla koşup hiç doğrulamasa → günlükte "doğrulama" sayısı okunur: 500 / 450 / 450 (kayda +1–2 eklenir; bugün 1.400'lük bölüm 1402 yazıyor).
- ÇELİŞKİ DENETİMİ: İŞ SÜRESİ SINIRI (22.12.2026) ve "her matriste en çok 6 iş" (CLAUDE.md) → uyumlu, hüküm değişmez. Test yorumundaki "dört bölümde" sözü (ci-kapi-listesi:171) "altı" olur.
- DOSYALAR: .github/workflows/uzun-dogrulama.yml, test/ci-kapi-listesi.test.mjs (yalnız yorum).
- BOYUT VE RİSK: küçük; 17'nin 1. göndermesinde, ana oturumda.
- SONUÇ: YAPILIR (2.5.8'in ilk UD'sinden önce).

### TD-2) Eski test düzeni işlerinin durumu (2.5.6 listesi E; 2.5.7 listesi 77–96) — koddan bakıldı
| İş | Durum | Yer |
|---|---|---|
| E1 modelin iptalde iki eksiği | YAPILMIŞ görünüyor: benimsenen ve ölçülemeyen ayrı sayılıyor (modelin kendisi okunmadı) | test/mutabakat/kos.mjs:43–45 |
| E2 ikiz karşılaştırması | YAPILMIŞ, bir yol AÇIK: kısa hâli npm test'te, 1.000 dizi UD'de. `kart-sil-geri` yolu 409 yüzünden dışarıda → 9. iş bitince "acik" işareti kalkar, yol iki koşuya da girer | test/ikiz-geri-alma-257.test.mjs; test/fixtures/ikiz-257.mjs:45, 51 |
| WhatsApp testlerinde 800 ms | YAPILMIŞ (60 sn) | test/whatsapp-248-ortak.mjs:31 |
| Süreç saati + sayfa saati | YAPILMIŞ (eksi saat artık hata); gece koşusu bu incelemede denenmedi | test/helpers.mjs:242–250 |
| 28.12'den sonra düşen rapor testi | YAPILMIŞ | 0d76eb959 |
- SONUÇ: yeni iş YOK; yalnız `kart-sil-geri` 9. işin bitti ölçüsüne yazılır.

### Z-1) Ayrı gözle son kontrol (dar kontrol + iki göz)
- Neden yapılmamıştı: kullanıcı kararı yalnız 2.5.7 içindi (2.5.7 listesi 390). O gün başlamış dar kontrol görevlerinin metni duruyor.
- KAYNAK METİNLER (yolları ve commit'leri yenilenir, göndermeden önce okunur — ders 56):
  | Ajan | Kaynak | Kapsam |
  |---|---|---|
  | Dar kontrol, paket başına | prensip belgesi §9 + docs/devir/2.5.7-DENETIM/dar-kontrol/ortak.md | yalnız o paketin farkı |
  | Dar kontrol, 2.5.7 borcu (2 ajan) | aynı klasörde alan-a.md (taksit) ve alan-c.md (devir, KDV) | v2.5.6..v2.5.7 farkı; özellikle dar kontrolden SONRA yazılan ana tur 5, 6 ve 7. Banka ve fiyat alanlarının sonucu 28.12'de geldi (2.5.7 listesi 291); taksitte beş bulgu yazıldı (397), ikinci göz yarım kaldı |
  | Birinci göz: günlük iş (4 ajan) | docs/devir/2.5.5-DEVAM/s10-{para1,para2,ekran1,ekran2}-255-istem.txt | prensip §10'un on satırı, hepsi |
  | İkinci göz: eski ↔ yeni yan yana | docs/devir/ana-ekran-tasarim/rapor/GOZ2.md (yöntem) | aynı iş 2.5.7 ve adayda; eksik düğme, farklı sayı |
- VERİ VE KOPYA: aday etiketi; yan yana için v2.5.7'nin TAM kopyası (`git archive v2.5.7 client server test tools package.json`, 95 MB, node_modules bağlanır). docs/kanit alınmaz: tam arşiv burada dakikalar sürdü ve 1,4 GB'ı geçti.
- ÖN KOŞUL: temizlikte /root/destek-ortam/s10/arac ve ms-ux-son/arac silindi. Yedekten kopyalanır: /root/destek-ortam/ana-yedek/yedek-ana/255-ara1/s10-arac/ (s10.sh, yard.js, kit.mjs, repl.mjs, wa-sunucu.mjs, baslat.mjs). s10.sh:13 baslat.mjs'yi ms-ux-son/arac'ta arar.
- YER: yerel. Süre: metinlerdeki sınır ana yanıt ≤ 75 dk. Ajanlar destek-ajan türü, efor high.
- SONUÇ: YAPILIR.

### Z-2) Mali müşavir gözüyle son inceleme
- KAYNAK: docs/devir/2.5.5-DEVAM/ms-255-istem.txt; tür .claude/agents/mali-musavir.md; görev tanımı docs/erp/MALI-MUSAVIR-AJANI.md §2–§5 (S). Kodu görmez.
- 2.5.8 KAPSAMI: prensip §10'un tamamı + taksitte pazarlık indirimi, kurtarılan faturanın KDV'si ve defteri, teklifin deftere hiçbir şey yazmaması, Değersiz + iade KDV'si, 2.5.7'nin Alış Fiyatı ve devri. `docs/2.5.8-DEGISIKLIKLER.md` ajan başlamadan yazılmış olmalı, ajan davranışları oradan öğrenir.
- YER: yerel, yeni ajan, UI/UX ile aynı anda; tam kapıdan ve UD'den ÖNCE. Ekran metni: docs/devir/2.5.5-DEVAM/ux-255-istem.txt.
- SONUÇ: YAPILIR.

### Z-3) İki devirsiz ekran karşılaştırması
- Ne sınar: yıl sonu devri yapmamış ofiste ekranların, eski sürümle aynı veride aynı kalması.
- NEDEN KOŞULMAMIŞTI: ikisi de GitHub listesinde değil. İkincisi 2.5.2'nin ekranıyla birebir aynılık istiyordu, 2.5.6'da ekran bilerek değişti (2.5.6 listesi 549). Ayrıca yerel listede (254-kapi/dis-e2e.tsv:19) birincisinin eski ↔ yeni karşılaştırması hiç yok: yalnız bir taraf yazılıyor.
- BURADA DENENDİ, İKİSİ DE AÇILIYOR:
  | Koşu | Sonuç |
  |---|---|
  | devirsiz-dom: 2.5.7 · 2.5.6 · 2.5.2 kodu | 7 / 7 · 7 / 7 · 7 / 7 (19–37 sn); beş ekranın yazısı üç sürümde bayt bayt AYNI |
  | d5t2-devirsiz, bugünkü hâli, eski = 2.5.6 | 26 geçti, 1 kırmızı (288 sn): program değil TEST. 2.5.5'te eklenen üç raporu koşulsuz geri çıkarıyor; 2.5.6'da da o raporlar var |
  | d5t2-devirsiz, `deneme.patch` ile, eski = 2.5.6 | **23 / 23** (298 sn): on ekran aynı |
  Yani 2.5.7'nin payı burada yeşil görüldü; ana oturum bir kez de kendisi koşar.
- DÜZELTME (`deneme.patch`, dört satır): (1) rapor listesi farkı yalnız eski sürümde o raporlar yoksa uygulanır; (2) deneme verisini ESKİ sürüm üretir. Bugün yeni sürüm üretiyor; eski program daha yeni veriyi "yalnız görüntülenir" açıyor (şema 70 > 69), müşterinin durumu değil.
- KOMUT (kopyada; ortam: HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 LANG=tr_TR.UTF-8 TZ=UTC TMPDIR=…):
  `DEPO=<v2.5.7 kopyası> D5_DOM_OUT=eski.json node test/e2e/senaryo-d5-devirsiz-dom-252.mjs` · `D5_DOM_OUT=yeni.json node test/e2e/senaryo-d5-devirsiz-dom-252.mjs` · `cmp eski.json yeni.json`
  `ESKI=<v2.5.7 kopyası> CIKTI=fark.json node test/e2e/senaryo-d5t2-devirsiz.mjs` (süre sınırı en az 15 dk: her ekranda canlı bağlantı yüzünden 20 sn bekliyor)
- Son adayda taban v2.5.7 olur. Çıkan her fark 2.5.8'in bir işine bağlanır; bağlanamayan fark hatadır.
- YER: yerel, ana oturum, toplam ~10 dk. GitHub listesine girmez (eski sürüm kopyası ister). SONUÇ: YAPILIR; düzeltme TD-1 ile aynı göndermede.

### Z-4) Firefox ve Safari motoruyla gezinti
- BUGÜN: bu ortamda yalnız Chromium var (/root/destek-ortam/pw-1194). Firefox ve WebKit kurulu değil; indirme dış istek olduğu için DENENMEDİ. Playwright 1.56: Firefox 142.0.1 (1495), WebKit 26.0 (2215). WebKit, Safari'nin motorudur, iPhone'un kendisi değildir; gerçek iPhone Z-5'te.
- ÇÖZÜM: test/e2e/tarayici.mjs (yeni, birkaç satır): `E2E_MOTOR` = chromium (varsayılan) / firefox / webkit. İki senaryo tarayıcıyı buradan alır:
  senaryo-211 (18, 34; bütün modüller, formlar, rapor sekmeleri, Yönetim) iki motorda · senaryo-mobil-247 (17, 122; telefon görünümü) yalnız webkit'te.
- YER: GitHub, ubuntu-24.04 (26.04'te Playwright kurulamıyor, ci.yml notu). İki adım:
  1. DENEME, ilk dalga sürerken: `claude/ajan-258-motor` dalında geçici tarayici-motorlari.yml (CI bu adları koşmaz). `npx playwright install --with-deps <motor>`, sonra senaryo; ekran görüntüleri yüklenir ve BAKILIR.
  2. KALICI: UD'ye `motor` işi, matris [firefox, webkit]; kayıtlar motor-firefox / motor-webkit, kapının needs ve --beklenen listesinde. ci-kapi-listesi:135 (matris anahtarı), :158 ve :169 (iş listeleri) genişler.
- NASIL BOZULUR?: motorun davranış farkı (tarih kutusu, indirme, yapıştırma) testi düşürür, program sağlamdır → önce elle ayırt edilir; gerçek fark kullanıcıya üç şıkla sorulur · seçim yok sayılır, Chromium koşar → test `browser.browserType().name()` yazar ve denetler.
- KOMŞULAR: test/ci-kapi-listesi, lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni, kanit-araci.
- SÜRE: bilinmiyor, denemede ölçülür. BOYUT: küçük / orta, para çekirdeği değil; bir ajan, ilk dalgada. Motor kurulamazsa teslim notuna açıkça yazılır. SONUÇ: YAPILIR.

### Z-5) Kullanıcının kısa elle deneme listesi (son adayda; en çok 10 satır)
| No | Nerede | Adım | Beklenen |
|---|---|---|---|
| 1 | Kendi telefonunuz | Cari Hesaplar'ı sona kadar kaydırın; Stok'ta da | 50'den sonrası gelir, sayı masaüstüyle aynı |
| 2 | Telefon | Bir cari açın | Bakiye ve Gecikmiş Borç masaüstüyle kuruşu kuruşuna aynı |
| 3 | Telefon, ofis bilgisayarı kapalı | Son Özeti Göster | Son bilgiler ve ne zamana ait olduğu |
| 4 | Yönetim → WhatsApp | Bağlantıyı Sına, sonra Kendime Deneme | "Bağlantı çalışıyor"; ileti telefonunuza gelir |
| 5 | Kendi numaranız yazılı bir cari | Ekstreyi WhatsApp ile gönderin | Gönderimler'de Teslim Edildi, okuyunca Okundu; PDF açılır |
| 6 | Yönetim → WhatsApp | Bağlantının bitiş gününe bakın | Yenilemeden sonra ileri gitmiş (16. işin ekranına göre kesinleşir) |
| 7 | Fatura | GERÇEK bir satışınızı canlıda gönderin; deneme için canlı belge KESMEYİN | Durum "gönderildi", portalda aynı numara ve tutar |
| 8 | Yazıcı | Ekstre ve bir teklifi yazdırın | Sayfa kesilmez, toplam ekrandakiyle aynı |
| 9 | Taksit kartı | Toplam Tutar'ı düşürün | Program nasıl bölüneceğini sorar; kartın Kalan'ı ile cari borcu eşit kalır |
| 10 | Fatura, sonra Silinenler | Bir deneme faturasını silip geri yükleyin (karar S-257-3'e göre) | Bakiye, stok ve KDV silmeden önceki gibi |
- Bir işin kapsamı değişirse satırı da değişir. ÇELİŞKİ DENETİMİ: 11.10.2026 "elle kabul listesini istemiyorum" yalnız 2.1.0 içindi (GECMIS-KARARLAR 1313–1314); 2.5.8 listesi 107 listeyi zorunlu kılıyor → verilir. SONUÇ: YAPILIR.

### SA) Son aday kontrol listesi
Süreler ölçülmüş koşulardan; ajan ve düzeltme süresi önceden bilinmez.
| Sıra | Adım | Neyi bekler | Süre |
|---|---|---|---|
| 0 | TD-1, Z-3 düzeltmesi, G16, Z-4 denemesi | "başla" | CI ~3 sa; UD bugün ~6 sa |
| 1 | Kod donar; açık soru ve bulgu yok; her pakette dar kontrol temiz | bütün dalgalar | — |
| 2 | Yerel tam npm test (UTC, sonra İstanbul); kâhinler (kahin-cari, kahin-defter) | 1 | ~1 sa + ~1 sa; kâhinler ~35 dk |
| 3 | Hız, 100 bin satır, 2.5.7 ile aynı kopya; mobil özet ölçümü yinelenir | boş makine | ölçülmedi |
| 4 | Sürüm numarası, sürüm notu, değişiklikler belgesi, kılavuz + PDF | 1 | — |
| 5 | Z-1 gözler, Z-2 mali müşavir, UI/UX, aynı anda | 4 | ana yanıt ≤ 75 dk |
| 6 | Bulgular TEK iletide sorulur → düzeltme → yalnız o farka dar kontrol (aile başına en çok iki tur) | 5 | — |
| 7 | Yerel ekran kapısı: ci.yml listesi + 24 dış senaryo; DOKUNMADAN KAYDET; Z-3; eski kod kırmızıları; gerçek eski veriyle güncelleme; yedek tatbikatı | 6 | — |
| 8 | Ana oturumun ekran yürüyüşü (resimlere bakılır) | 6 | — |
| 9 | CI + UD (ikiz ve motor dahil) + windows.yml ×2, aynı commit'te; süreler okunur | 7, 8 | CI ~3 sa; UD bölünce ~4 sa (tahmin); Windows 50 dk |
| 10 | Birleştirme isteği, CI yeşil → KULLANICI "birleştir" → ana dalın CI'si | 9 | ~3 sa + ~3 sa |
| 11 | İmzalı paket (anahtarı kullanıcı yükler), kurulum dosyası, arşiv; Z-5 listesi | 10 | — |
| 12 | KULLANICI yayımlar → yayin-denetle.sh → site isteği (ceougur/destekofis, web/indir/ kılavuz PDF'i) | 11 | release.yml ~3 sa, beklenmez |
| 13 | Kapanış: Açık İş temizliği, çalışma kopyaları aynı gün kaldırılır | 12 | — |
WhatsApp yenilemesinin canlı servise yüklenmesi ayrı kullanıcı onayıdır; 11'den önce biter, çünkü yayındaki program o ucu çağırır.

SÜRÜM VE BELGELER (örnek commit 833c0415c): package.json:3 ve package-lock.json → 2.5.8 · `node tools/asset-version.mjs` (client/index.html, admin.html) · CHANGELOG.md başına 2–3 satır · docs/2.5.8-DEGISIKLIKLER.md (Ne Yeni, Düzeltilenler, Bilinen Sınırlar) · docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.html (Teklif, Silineni Kurtarma, pazarlık indirimi, telefon listesi, WhatsApp yenileme; yalnız "nasıl yapılır") → `npm run test:kilavuz-metin` → pdf-uret.mjs + pdf-denetle.mjs → client/kilavuz/ kopyası.

PAKET BETİKLERİ: /root/destek-ortam/ana-yedek/yedek-ana/257-paket/ → 258-paket/ kopyalanır (dal claude/ajan-258-ana'da da var). Değişecek yerler:
| Dosya:satır | Bugün | 2.5.8 |
|---|---|---|
| arsivle.sh:5 | V=2.5.7; ONCE=v2.5.6 | 2.5.8; v2.5.7 |
| arsivle.sh:6, 7 | 257-paket; arsiv-257 | 258-paket; arsiv-258 |
| arsivle.sh:19, 50 | 2.5.8-IS-LISTESI | sıradaki sürümün listesi |
| arsivle.sh:32 | guncel-v2.5.6 … | başa guncel-v2.5.7=2.5.7 |
| arsivle.sh:57 | "2.5.6'dan sonrasını" | 2.5.7 (iki yerde) |
| paketle.sh:3 | imzali-257; 257-paket | 258 |
| paketle.sh:14 | 2.5.6 … 2.5.2 | başa 2.5.7 |
| kurulum-uret.sh:2, 4, 19 | 2.5.7; paket-257; 257-paket | 258 |
| yayin-oncesi-prova.mjs:5, 12 | v2.5.6 ve "2.5.6" SABİT (2.5.7'de de güncellenmemiş) | sürüm komut satırından alınır |
| TESLIM-NOTU-257.md, yerel/ | 2.5.7 | yeniden yazılır |
Değişmeyen: birlestir-dene.sh, canli.mjs, icerik-denetle.mjs, parcala.py, tasima.mjs, yayin-denetle.sh; sahte-yayin.mjs (yalnız 1. satırın yorumu eski).
KAPI BETİKLERİ (254-kapi/): ci-e2e.tsv adimlar.py ile yeniden üretilir (kayıtlı liste 172, bugün 177 adım) · dis-e2e.tsv:23 `@V252@` → `@V257@`, :19'a eski taraf ve cmp eklenir · e2e-kapi.sh:10, 24'e V257.

### TK) Takvim önerisi
| Gün | Ne olur |
|---|---|
| "Başla" + ilk gün | 0. adım. WhatsApp yenilemesi (16) İLK dalgada ve kendi dalında yazılır; başka paketin koduna bağlanmaz |
| 15.01.2027 KARAR GÜNÜ | Teklif, Silineni Kurtarma ya da sayı işlerinden biri dar kontrole gelmediyse kullanıcıya yazılır: ya o iş sonraki sürüme, ya WhatsApp tek başına küçük sürüm |
| 22.01.2027 | Kod donar (1. adım). Sonrasına 9 gün: iki tam kapı turu ve bir düzeltme turu sığar |
| 31.01.2027 | 2.5.8 yayında (2.5.7 listesi 270: "en geç 31.01.2027") |
| 16.02.2027 | İlk WhatsApp bağlantısının dolabileceği en erken gün; arada 16 gün pay (ofisler güncellemeyi kendiliğinden alır) |
- Dayanak: 2.5.7'nin son kapsam kararı 28.12 akşamı, yayını 29.12 19:59 UTC; ama önce iki UD koşusu süre sınırında kesildi ve ajan incelemesi yoktu. 2.5.8'de bu pay ayrılır.
- KÜÇÜK SÜRÜM YOLU: 16'nın dalı v2.5.7 üstüne alınır, sürüm numarası 2.5.8, kalan işler 2.5.9. Aynı kapı (SA 1–12) koşulur, kısaltılmaz.
- Kaçarsa: son 7 gün program her gün uyarır, süre dolunca yeni gönderim başlamaz, ofis bir kez Yeniden Bağla'ya basar; kayıt ve para etkilenmez.
- ÇELİŞKİ DENETİMİ: 2.5.8 listesi 5 ("yetişmezse yenileme TEK BAŞINA küçük sürüm"), 2.5.7 listesi 268–270 → uyumlu; yeni soru yok.

## Denenmeyen
- Eylemlerin yeni sürümleriyle koşu (gönderme ister) ve sürüm notlarının okunması · Firefox / WebKit · tam npm test, ekran yığını, UD (yönerge gereği) · paket betikleri (yalnız okundu) · 8.600 işlemlik önekin kesin süresi · d5t2-devirsiz'in 2.5.2 tabanıyla koşusu.
