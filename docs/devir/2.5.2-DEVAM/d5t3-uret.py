#!/usr/bin/env python3
# 2.5.2 D5 TUR 3 görev metni — DEVİR YERİ (kullanıcı 04.12.2026: "en az 1 ajan"; D4c TUR 3 raporu gelince boşalan yere — iş listesi D BM-D4C3-1 (8)).
# YALNIZ İSTEMCİ + testler: ekranın D4c TUR 3'ün durum alanına geçmesi (D5 TUR 2'nin geçici okuması kalkar — BM-D5T2-1 (3)), 001 Devri Yenile'nin ekranı
# (yeniden başlatma bekliyor / açılışta uygulanamadı), 503 'Şirket Bakımda', D5 TUR 2 raporunun 'D4c TUR 3'E' maddelerinden sunucuda gelenler.
# KİLİT 4b-4 sunucuda çalışıyor → sunucuya yazmaz. Kılavuz son adayda (ortak kural) — yalnız tek parça metin önerisi.
# Kararlar iş listesinden AYNEN (d5t2-uret.py'nin çekim bölümü AYNEN — o da d4c2 / d4a13 / d4a12 … zincirini çeker; + bu turun D satırları).
# Ana oturum, 05.12.2026. Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/d5t3-uret.py   (ÖNCE: etiket t252-d5t3-taban = t252-snm6)
import subprocess
ANA = '/home/user/ofis---y-netimi'
_d5t2 = open(ANA + '/docs/devir/2.5.2-DEVAM/d5t2-uret.py', encoding='utf-8').read()
_son = 'D5T2 = f"""'
assert _d5t2.count(_son) == 1, 'd5t2 çekim bölümü bulunamadı'
exec(_d5t2[:_d5t2.index(_son)])  # tek, alt, P, P2, BM_D4C2_1, BM_DKA1213_1, BM_D5_0, BM_D5_1, NEDEN, WA_252, YER_252, BM_K4A_2, BM_SORU6, _rb, hazirlik, kurallar, rapor …

BM_D5T2_1 = tek('UTC — BM-D5T2-1 (')
BM_D4C3_1 = tek('UTC — BM-D4C3-1 (')
BM_SORU18 = tek('UTC — BM-SORU-18 (')
assert 'GEÇİCİ' in BM_D5T2_1 and 'D5 TUR 3' in BM_D4C3_1 and 'DALGA 2' in BM_SORU18, 'karar satırı beklenmedik'

TABAN = 't252-d5t3-taban'
_uc = subprocess.run(['git', '-C', ANA, 'rev-parse', '--short=9', TABAN], capture_output=True, text=True)
assert _uc.returncode == 0, 'etiket yok: ' + TABAN
UC = _uc.stdout.strip()

R_D4C3_0 = _rb('t252-d4c3-uc', 'd4c3-rapor.md', '0. Değişen gözlenebilir')
R_D4C3_9 = _rb('t252-d4c3-uc', 'd4c3-rapor.md', '9. DOĞRULANMADI')
R_D4C3_11 = _rb('t252-d4c3-uc', 'd4c3-rapor.md', '11. D5 TUR 2 / D5 TUR 3')
R_D4C3_13 = _rb('t252-d4c3-uc', 'd4c3-rapor.md', '13. Kılavuz metni')
R_D5T2_14 = _rb('t252-d5t2-uc', 'd5t2-rapor.md', '14. BAŞ MİMAR KARARI GEREKİYOR')
R_D5T2_15 = _rb('t252-d5t2-uc', 'd5t2-rapor.md', "15. 'D4c TUR 3'E'")
R_D5T2_18 = _rb('t252-d5t2-uc', 'd5t2-rapor.md', '18. KILAVUZ METNİ')
assert 'sonYenile' in R_D4C3_11 and 'yeniden-baslatma-bekliyor' in R_D4C3_11, 'd4c3-rapor §11 beklenmedik'

BASLATMA = {
    'taban_ne': "ana oturumun sınama birleşimi t252-d5t3-taban = t252-snm6: KİLİT 4b-3 + D4c TUR 2 + H1 + KC-36 sınama ağacı (t252-snm4b3 = fddd92c56) + D5 TUR 2 ucu af59f2d39 + D4c TUR 3 ucu b27d4a917 + D4c TUR 3'ün sınır dışı iki komşu test yaması (BM-D4C3-1 (1)). Ana oturum D5 TUR 2'yi bu ağacın bir altında (snm4b3 + d5t2) yeniden koştu: ajanla BİREBİR; D4c TUR 3'ün yeniden koşusu sürüyor. BİLİNEN TABAN KIRMIZISI (senin değil): `test/mutabakat-yil-donumu.test.mjs`'in iki tohumu (39 ve 29) — kaynağı KİLİT 4b-3, düzeltmesi çalışan KİLİT 4b-4'te (BM-MZ4B3-1). Düzeltmeye ÇALIŞMA; komşu tablolarında 'taban kırmızısı (KİLİT 4b-4)' diye yaz",
    'calisan': "ÇALIŞAN ÖBÜR AJAN (dokunma): KİLİT 4b-4 (sunucu; yedek dalı claude/ajan-252-kilit4b4; kopyaları /dev/shm/kilit4b4-*; YAZDIĞI: `server/routes/invoices.mjs` (iade ↔ kart), `server/lib/obligation-queue.mjs`, `server/lib/obligation-input.mjs`, `test/mutabakat/**`, kilit testleri — istemciye YAZMAZ). Ana oturumun kopyaları /dev/shm/ana-* (dokunma). Eski ajan ağacı `.claude/worktrees/agent-aa660861cba7cd284` ve `/dev/shm/rclone-vfscache` — DOKUNMA.",
    'ortam': "ORTAM (ana oturum, başlatma anı 05.12 ~09:5x UTC): yük ~3,8 / 4 çekirdek (bir ajan + ana oturumun yeniden koşuları), bellek ~7 GB kullanılabilir, disk boş ~11 GB. /dev/shm'de yalnız etiketten yeniden kurulabilen kopya; 100 bin veri gerekmedikçe üretme (ekran işi küçük veriyle; hız ölçümü yalnız istemcinin yeni çağırdığı uçlar için); her büyük kopyadan önce `df -h /` ve `free -g` — disk 5 GB'ın altına inecekse kopyayı AÇMA, raporda DENENMEYEN + komut; işin bitince kendi kopyalarını TAM yoluyla sil. Yük: her e2e parçasından önce `cat /proc/loadavg` — 1 dk yük 4'ün üstündeyse parçayı başlatma, bekle (arka plan bildirimiyle, döngüyle yoklamadan).",
    'kuru_hedefler': "`claude/epic-thompson-w0lc2l` (bitişte `git fetch origin claude/epic-thompson-w0lc2l`) ve `origin/claude/ajan-252-kilit4b4` (`git fetch origin claude/ajan-252-kilit4b4`) — yalnız çakışma bilgisi",
}

D5T3 = f"""Sen DestekOfis projesinde 2.5.2'nin D5 TUR 3 kod ajanısın (DEVİR YERİ — kullanıcı 02.12.2026: "devir işine hep bir ajan çalışacak şekilde yapalım"; 04.12.2026: "en az 1 ajan"; eforun high). Durum: devrin sunucu tarafı, D5 TUR 1'in sihirbazı / arşiv görünümü ve D5 TUR 2'nin Devri Yenile ekranı senin TABANINDA. D4c TUR 3 sunucuda (i) 001'de Devri Yenile'yi açtı (Bitir'de hazırlık, yeni dosya program yeniden başlatılınca devreye girer; o zamana kadar 001 bakımda; açılışta uygulanamazsa önceki çift kalır ve dört alanlı ileti), (ii) arşiv listesine her arşiv için yenile durumu ve köke son yenileme alanını ekledi, (iii) iki şirketin aynı anda Yenile / Bitir yarışında öbür şirkete 503 'Şirket Bakımda' döndürüyor — EKRANI YOK. Senin işin bu turun ekranları: (1) Devri Yenile düğmesi / durum kutusu D4c TUR 3'ün DURUM ALANIYLA (D5 TUR 2'nin yan etkisiz yenileme isteğiyle yaptığı GEÇİCİ okuma KALKAR — BM-D5T2-1 (3)); (2) 001'de Devri Yenile'nin bütün akışı: Bitir → 'program yeniden başlatılınca uygulanacak' → yeniden başlatma → sonuç; açılışta uygulanamadıysa son yenileme iletisi; (3) öbür şirketin isteğine gelen 503 'Şirket Bakımda'nın ekranda anlaşılır görünmesi; (4) D5 TUR 2 raporunun 'D4c TUR 3'E' maddelerinden sunucuda GELENLERİN ekrana bağlanması; (5) uçtan uca senaryo (insan hızı + klavye), 2.5.1 verisinde yürüyüş. YALNIZ İSTEMCİ + testler: sunucuya YAZMAZSIN (KİLİT 4b-4 sunucuda çalışıyor; kalan sunucu eksikleri D4a TUR 14'ün). KILAVUZ (BM-SORU-18 (2) — 'DALGA 2 = D4a TUR 14 + D5 TUR 3 (durum alanına geçiş + kılavuzun Yıl Sonu Devri bölümü ve PDF'i — ders 42)'): kullanım kılavuzunun Yıl Sonu Devri bölümünü SEN yazarsın ve PDF'ini AYNI turda üretirsin (ortak kurallardaki 'Kılavuza DOKUNMA' satırı bu turda YALNIZ bu bölüm ve PDF için kalkar; kılavuzun sürüm satırı ve öbür bölümleri DEĞİŞMEZ — sürüm son adayda). Temiz bağlamla yalnız aşağıdaki işler (ders 46).

{hazirlik(taban=TABAN, taban_ne=f"{UC} — {BASLATMA['taban_ne']}")}
3. Sonra oku (kendi ağacında): D4c TUR 3 raporu `{DEVAM}/d4c3-rapor.md` (§0, §9, §11, §13 aşağıda AYNEN; §3–§4 kabul verisi; §15 yeniden koşu komutları — 001 Yenile'yi test düzeneğinde nasıl kurduğu ve programı nasıl yeniden başlattığı buradan ve `test/devir-d4c3-*.test.mjs`'ten); D5 TUR 2 raporu `{DEVAM}/d5t2-rapor.md` (§1, §3–§7 TAMAMI — senin başlangıcın; §14, §15, §18 aşağıda AYNEN) ve tasarım notu `{DEVAM}/d5t2-tasarim.md`; D5 TUR 1'in `{DEVAM}/d5-tasarim.md` (ekran haritası). Kod (YALNIZ OKU): `server/routes/devir.mjs` (arşiv listesi + durum + Yenile uçları; `yenile` / `sonYenile` alanları; 001 Bitir'in `yeniden-baslatma-bekliyor` aşaması ve `sonuc.yenidenBaslatma`), `server/lib/devir/iletiler.mjs` ('yenile:*' iletileri, dört alan), `server/lib/devir/renew.mjs`, `server/app.mjs` (açılışta 001 hazırlığının uygulanması, bakım kapısı ve 503 iletisi, programın yeniden başlatılması — gerçek kurulumda ve test düzeneğinde nasıl), `server/lib/devir/open-items.mjs` ve değişen `server/routes/overview.mjs` / `report-center.mjs` (B5 / K1 — ekranda yalnız sayıların doğru göründüğü denetlenir). İstemci: D5 TUR 1 / TUR 2'nin dosyaları (`client/assets/hof-devir.js`, `hof-devir.css`, `hof-core.js` — oturum ve arşiv kipi, istek sarmalayıcısı; `hof-companies.js` / `hof-workspace.js` / `hof-boot.js`). Kâhin MODEL dosyaları ve `test/bagimsiz/**` OKUNMAZ / YAZILMAZ.

## DOSYA SINIRI
YAZAR (yalnız istemci + test + kendi belgen): `client/assets/hof-devir.js` ve `client/assets/hof-devir.css` (bu işin bütün stili burada; `client/assets/hof-ui.css`'e YAZMA), `client/assets/hof-core.js` (YALNIZ 503 'Şirket Bakımda' iletisinin gösterimi ve açılışta son yenileme bildiriminin çağrısı — mevcut davranış DEĞİŞMEDEN; devirsiz dosyada ve bakım dışı isteklerde DOM / istek sayısı birebir), `client/assets/hof-boot.js` / `hof-companies.js` / `hof-workspace.js` (YALNIZ açılış bildirimi, 001 bakımdayken şirket seçici / şerit cümlesi), `client/admin.html` / `client/index.html` (yalnız gerekirse bağlantı satırları), YENİ testler `test/devir-d5t3-*` ve `test/e2e/senaryo-d5t3-*.mjs` (D5 TUR 1 / TUR 2'nin `test/devir-d5-*`, `test/devir-d5t2-*`, `test/e2e/senaryo-d5-*.mjs`, `test/e2e/senaryo-d5t2-*.mjs` dosyalarında YALNIZ beklentisi bu turun ekranıyla değişen satırlar — ders 28: değiştirdiğin her e2e koşulup yeşili görülür, eski ↔ yeni beklenti farkı raporda), YENİ belgeler `{DEVAM}/d5t3-tasarim.md` ve `{DEVAM}/d5t3-rapor.md`; KILAVUZ: `docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.html` (YALNIZ yeni 'Yıl Sonu Devri' bölümü — 17. Yönetici İçin'in altında ya da ayrı numaralı bölüm, gerekçesi tasarım notunda — ve gerekiyorsa içindekiler satırı; sürüm satırı ve öbür bölümler DEĞİŞMEZ), ondan üretilen `docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.pdf` ve aynı dosyanın kopyası `client/kilavuz/DestekOfis-Kullanim-Kilavuzu.pdf` (ders 42: HTML değişince `node docs/kilavuz/pdf-uret.mjs docs/kilavuz DestekOfis-Kullanim-Kilavuzu` + `node docs/kilavuz/pdf-denetle.mjs` + `node docs/kilavuz/metin-denetle.mjs` — kullanımlarını dosyalarından oku), gerekiyorsa yeni ekran görüntüleri `docs/kilavuz/ekran/devir-*.png`.
YAZILMAZ: `server/**` (BÜTÜNÜYLE), `client/assets/hof-ui.css`, `client/assets/hof-kural-farki.js`, öbür ekran dosyaları (fatura, KDV, çek, admin.js — D5 TUR 2'nin yazdıkları DEĞİŞMEZ; bir ekran değişikliği gerekirse DUR, raporda 'BAŞ MİMAR KARARI GEREKİYOR'), göçler, `test/bagimsiz/**`, `.github/**`, `package.json`, `tools/**`, kılavuzun yukarıda sayılanlar DIŞINDAKİ dosyaları (öbür kılavuzlar, kılavuz araçları). Bir ekran sunucuda olmayan bir alan / uç gerektiriyorsa KODLAMA — raporun 'D4a TUR 14'E' başlığına: uç + alan + gerekçe + ekranın o alan gelince ne göstereceği; ekranda o parça ya hiç görünmez ya da sunucunun bugün verdiğiyle sınırlı kalır (UYDURMA veri yok).
{BASLATMA['calisan']}
{BASLATMA['ortam']}
Kendi kopyaların `/dev/shm/d5t3-*` ve not defterinde `{SP}/d5t3/`. Ölçüm kilidi ortak: `{SP}/olcum.lock` (sıra beklenir, kilit zorlanmaz).
BİRLEŞİM: senin dalın KİLİT 4b-4 + D4c TUR 3 + D5 TUR 2 ile birlikte (ya da onlardan sonra) çalışma dalına girer; DAR KONTROLÜ DALGA 2'de D4a TUR 14 ile birlikte (BM-SORU-18 aşağıda). Ekran nedenleri ve alanları GENEL biçimde gösterir (neden koduna ya da şirket koduna bağlanma; `neden.baslik` + dört alan + Nereye her neden için D5 TUR 1'in aynı bileşeniyle; `durum` değeri bilinmeyen bir değer gelirse ekran düşmez, nedeni gösterir). BİTİŞTE KURU BİRLEŞİM (ZORUNLU, rapora): `git merge-tree --write-tree HEAD <hedef>` — {BASLATMA['kuru_hedefler']}; çakışma varsa dosya adıyla.

## Kararlar (AYNEN)
D4c TUR 3 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2 iş listesi D, AYNEN — bu turun yeri ve girdileri (8) buradan): {BM_D4C3_1}
D5 TUR 2 RAPORUNUN BAŞ MİMAR KARARLARI (AYNEN — geçici okumanın kalkması (3) buradan): {BM_D5T2_1}
KALAN İŞİN YÜRÜTÜLMESİ — KULLANICI KARARI (AYNEN; dar kontrol dalgaları): {BM_SORU18}
D4c TUR 2 RAPORUNUN BAŞ MİMAR KARARLARI (AYNEN): {BM_D4C2_1}
D5 TUR 1'İN KARARLARI (AYNEN): {BM_D5_0}
{BM_D5_1}
D4c TUR 1 RAPORUNUN BAŞ MİMAR KARARLARI (AYNEN — Devri Yenile'nin onaylı tasarım kararları): {BM_D4C1_R}
S-YEN-1 (2.5.2 iş listesi C, AYNEN — KULLANICI KARARI): {S_YEN_1}
KAPSAM KARARLARI (AYNEN): {BM_SORU11}
{BM_SORU12}
{YER_252}
DEVİR NEDEN DURDU (kullanıcı kararı, AYNEN — ekranın EN ÖNEMLİ kuralı: nedenlerin hepsi birlikte, dört alanla, iç kod / İngilizce YOK): {NEDEN}
WHATSAPP DEVİRDE (2.5.2, AYNEN): {WA_252}
2.5.1'DEN GELEN VERİ (2.5.2 iş listesi D, AYNEN): {BM_K4A_2}
DERS 59 — KULLANICI KARARI (AYNEN; bu turun her kalıcı kabul testine uygulanır): {BM_SORU6}

D4c TUR 3 RAPORU — §11 (AYNEN — ekranın bağlanacağı alanlar; cümleler sunucudan geliyorsa sunucununki AYNEN):
{R_D4C3_11}

D4c TUR 3 RAPORU — §0 (AYNEN; değişen gözlenebilir davranışlar):
{R_D4C3_0}

D4c TUR 3 RAPORU — §9 (AYNEN; DOĞRULANMADI 'programın gerçek kurulumda kendiliğinden yeniden başlaması' senin ekran yürüyüşünde de denenir):
{R_D4C3_9}

D5 TUR 2 RAPORU — §14 (AYNEN; kararları yukarıda BM-D5T2-1):
{R_D5T2_14}

D5 TUR 2 RAPORU — §15 (AYNEN — 'D4c TUR 3'E' maddelerinden D4c TUR 3'ün §11'inde GELENLER bu turda ekrana; GELMEYENLER raporunun 'D4a TUR 14'E' başlığına; 'D4a TUR 14'E' maddeleri senin DEĞİL):
{R_D5T2_15}

KILAVUZ ÖNERİLERİ (AYNEN — D5 TUR 2 §18 ve D4c TUR 3 §13; İş 8'de TEK PARÇA bölüm olarak kılavuza yazılır):
{R_D5T2_18}

{R_D4C3_13}

KALICI ÜRÜN KARARLARI (anayasadan; ekranda AYNEN): pasif düğmenin nedeni görünür yazıdır; yazım düzeni (pencere / düğme / sekme / sütun / seçenek adlarında her sözcüğün ilk harfi büyük, bağlaçlar küçük, cümleler cümle düzeninde); en çok 2 şirket — arşiv şirket SAYILMAZ.

## İşler
0. TASARIM NOTU + NASIL BOZULUR (koddan ÖNCE, commit; `{DEVAM}/d5t3-tasarim.md`): (a) `yenile.durum` her değeri (hazir / suruyor / yeniden-baslatma-bekliyor / engel / bilinmeyen) → düğme hâli, görünen cümle (sunucunun `neden`i), 'oturuma dön' (`is`); `sonYenile` (null / ok / ok:false + ileti) → nerede, ne zaman, kaç kez gösterilir (her açılışta mı, bir kez mi — gerekçesiyle; kullanıcıyı her açılışta aynı uyarıyla yormadan kaçırmayacak biçim); 001 Bitir sonrası `asama` / `sonuc.yenidenBaslatma.istendi` → iki cümle; 503 'Şirket Bakımda' → hangi ekranda nasıl; (b) NASIL BOZULUR: yeniden başlatma beklerken sayfa yenilenir / ikinci sekme / başka kullanıcı 001'e girer; program kendiliğinden yeniden başlamaz (kullanıcı ne görür, ne yapar); açılışta hazırlık uygulanamaz (önceki çift kalır — ekran bunu söylüyor mu, verilerin değişmediğini söylüyor mu); 002 takası sürerken 001'de kayıt girmeye çalışmak (503); Yenile'den sonra Devri Geri Al; yönetici olmayan kullanıcı; dar ekran; klavye (Tab / Enter / Esc); geçici okumanın kalkmasıyla durum kutusunun eski veriyle kalması (yenilenmesi ne zaman?); (c) DERS 59: her kalıcı kabul testi için 'hangi yanlış kod bu testi geçerdi?' yazılı yanıt + ayırt edici veri (tabloda).
1. DURUM ALANINA GEÇİŞ (MUTLAKA; BM-D5T2-1 (3)): Devri Yenile düğmesi ve durum kutusu YALNIZ arşiv listesinin `yenile` alanından; D5 TUR 2'nin yan etkisiz yenileme isteğiyle pasif nedeni okuması KALKAR (istemcide o çağrı kalmaz — kaynak taramasıyla ve e2e'de istek günlüğüyle denetle: Yıl Sonu Devri açılırken Yenile ucuna istek GİTMEZ). `mumkun: false` → düğme pasif + `neden` görünür yazı (dört alan); `suruyor` → 'oturuma dön' bağlantısı (`is`). KABUL (e2e, iki TZ): 002'de hazır → düğme açık; oturum açıkken → pasif + neden + oturuma dönüş; 001'de hazırlık beklerken → pasif + 'Program Yeniden Başlatılınca Uygulanacak'; engel (öbür şirketin işi) → pasif + neden; devirsiz dosyada Yıl Sonu Devri ekranının DOM'u eski ↔ yeni BİREBİR (yalnız değişen parça dışı).
2. 001 DEVRİ YENİLE AKIŞI (MUTLAKA): 001'de Yenile → oturumda düzeltme → Bitir → ekran 'yeniden başlatma bekliyor' aşamasını ve `istendi`'ye göre doğru cümleyi gösterir; 001 bakımdayken ekran ne gösterir (503 ya da bakım cümlesi; kullanıcıya ne yapacağı); program yeniden başlatıldıktan sonra (test düzeneğinde D4c TUR 3'ün yöntemiyle) Yıl Sonu Devri › Sonuç yeni Devir Raporu'nu gösterir, yeni yılın açılışı EKRANDA düzeltilmiş tutarla (ders 59: düzeltme açılışı DEĞİŞTİRECEK veri; beklenen sayı veri tabanından / devirsiz yoldan — ders 3, 12); açılışta uygulanamadı → `sonYenile.ok: false` iletisi dört alanla, verilerin önceki hâlde kaldığını söyleyen cümle (sunucunun metni), sayılar önceki hâlle AYNI. Programın kendiliğinden yeniden başlamaması durumunda ekranın söylediği (D4c TUR 3 §13 önerisi) görünür.
3. 503 'ŞİRKET BAKIMDA' (MUTLAKA): iki şirketin yarışı (D4c TUR 3'ün zorlanmış yarış yöntemiyle): 002'nin takası sürerken 001'de bir ekranda kayıt girmeye / sayfa açmaya çalışan kullanıcı İngilizce / ham kod / boş ileti GÖRMEZ; bakım cümlesi + ne yapmalı (birazdan yeniden dene) görünür; takas bitince aynı işlem başarıyla yapılır (veri tabanından say). Bakım dışı isteklerde istek sarmalayıcısının davranışı BİREBİR (devirsiz dosyada DOM ve istek sayısı).
4. D5 TUR 2 §15'İN SUNUCUDA GELENLERİ (yukarıdaki §15 ↔ D4c TUR 3 §11 eşlemesi — tasarım notunda tablo): gelen her alanı ekrana bağla; gelmeyenleri raporun 'D4a TUR 14'E' başlığına (uç + alan + gerekçe + ekranın göstereceği) — KODLAMA.
5. B5 / K1 EKRAN DENETİMİ (kodlama YOK — gözlem): devirli dosyada Açık Faturalar, Genel Bakış (Açık Alacak / Açık Borç, 'Bugün'), Şirketler Özeti, Alacak Yaşlandırma devirsiz dosyadaki aynı veriyle AYNI sayıları gösteriyor mu (ekran görüntüsü + sayı tablosu); D4c TUR 3'ün BİLİNEN SINIRLAR'ındaki iki görünüm (Fatura Tutarı sütunu; alıştan iadenin devir kalemi) ekranda nasıl — D4a TUR 14'ün girdisi (BM-D4C3-1 (7)).
6. UÇTAN UCA (`test/e2e/senaryo-d5t3-*.mjs`): sıfırdan, ARAYÜZDEN, İNSAN HIZINDA ve KLAVYEYLE (Tab / Enter; ders 12): 001'de veri gir (cari, Aralık faturası, Ocak tahsilatı, kasa) → Yıl Sonu Devri → Devri Yenile (durum alanından) → Aralık faturasını düzelt → Bitir → yeniden başlatma bekliyor → yeniden başlat → Sonuç ve yeni yılın açılışı (ekran ↔ veri tabanı) → Devri Geri Al ekranının söylediği; 002'de takas sürerken 001'de 503 yolu; yetkisiz kullanıcı (düğme yok, arşiv şeridi var). DERS 57: yeni her düğme / kutu / şerit komşusuyla hesaplanmış stil denetimi e2e'de; her adımın ekran görüntüsü alınır ve BAKILIR. DEVİR NEDEN DURDU: ekranda görünen her neden / ret / uyarı cümlesi raporuna AYNEN; iç kod / İngilizce / 'undefined' / boş alan ekranda OLMAZ — e2e bunu da denetler. SÜRÜM NOTU kuralı (kullanıcı 03.12.2026 "BİZ ŞUAN 2.5.1 SÜRÜMÜNÜ KULLANIYORUZ"): en az bir yürüyüş 2.5.1'in GERÇEK koduyla üretilmiş veride (D5 TUR 2'nin `senaryo-d5t2-v251.mjs` yöntemi; eski kod `git archive v2.5.1 client server package.json | tar -x -C /dev/shm/d5t3-v251` + `node_modules` bağı). Koşu ≤ ~30 dk parçalar (TEST BÖLME), her parçanın ham çıktısı hemen commit + yedek dalı.
7. KOMŞULAR (ders 9, 10, 58): değiştirdiğin her istemci dosyasına dokunan e2e'ler (`git grep` ile bul; özellikle D5 TUR 1 / TUR 2'nin senaryoları, şirket seçici, Şirket Verisini Sıfırla, istek sarmalayıcısı üzerinden giden uzun yürüyüşler — D5 TUR 2 raporunun §19 listesi başlangıç) + kaynak tarayıcılar (lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni, ci-kapi-listesi, kanit-araci) + `test/e2e/senaryo-211.mjs` — iki TZ, son kodda; tablo dosya adlarıyla. Tam `npm test` YOK (yalnız istemci; ana oturum AKIŞ'ta koşar).
8. KILAVUZ — YIL SONU DEVRİ BÖLÜMÜ (MUTLAKA; BM-SORU-18 (2), BM-D5-0 (5)): yukarıdaki üç öneriyi (D5 TUR 2 §18, D4c TUR 3 §13) ve D5 TUR 1 raporunun §13'ünü (`{DEVAM}/d5-rapor.md`) TEK PARÇA bölümde birleştir (DİKKAT: D5 TUR 2 §18'in 'İlk şirketin (001) devri yenilenemez; …' cümlesi ESKİDİ — D4c TUR 3 001'de Devri Yenile'yi açtı; kılavuza GİRMEZ, yerine D4c TUR 3 §13'ün yeniden başlatma bilgisi); anayasanın KULLANIM KILAVUZU kuralı (yalnız kullanıcıyı ilgilendiren kısa 'nasıl yapılır' hap bilgiler; sürüm notu, iyileştirme anlatımı, altyapı / teknik bilgi — sunucu, dosya, takas, göç — GİRMEZ) ve yazım düzeni; ekranın GERÇEK adları (Yönetim › Yıl Sonu Devri, düğme adları) ekrandan doğrulanarak; konular: devirden önce (Dönem Kilidi, KDV mahsubu, ön denetim nedenleri ve ne yapmalı), devir, Devir Raporu, arşivi açmak, Devri Yenile (001'de yeniden başlatma), Devri Geri Al. PDF üretilir ve denetlenir (sayfa sayısı, bölümün PDF'te göründüğü — metin denetimiyle); kılavuzu okuyan testler (`test/kilavuz-*.test.mjs` ve `git grep -l Kullanim-Kilavuzu test/` ile bulduğun öbürleri) komşu listende, iki TZ yeşil. Bölüm metni raporda AYNEN.
9. HIZ (ders 53 (a)): istemcinin istek sayısı önce / sonra (geçici okumanın kalkmasıyla Yıl Sonu Devri açılışında bir istek AZALMALI; açılış bildirimi için yeni istek varsa sayısı ve süresi); büyük veri ölçümü gerekiyorsa betiği yaz, ana oturum kendi düzeneğinde ölçer ('DOĞRULANMADI' + betik yolu).

## Kabul
Her iş: eski kodda (taban; ayrı SEYREK kopya — `git worktree add --detach --no-checkout <yer> {TABAN}` → `git -C <yer> sparse-checkout set server client test tools docs .github .claude package.json package-lock.json` → `git -C <yer> checkout` → `ln -s {ANA}/node_modules <yer>/node_modules`; yer `/dev/shm/d5t3-<kısa>/…`; iş bitince `git worktree remove --force <yer>`) BEKLENEN NEDENLE kırmızı (iletisi okunur), sende yeşil, iki TZ. Devirsiz dosyada HİÇBİR ekran değişmez (DOM eski ↔ yeni birebir). MUTASYON (ayrı kopya, iki TZ): geçici okuma geri gelir (Yenile ucuna istek); `mumkun: false` iken düğme açık kalır; `neden` gösterilmez; 001'de 'yeniden başlatma bekliyor' cümlesi yerine başarı cümlesi; `sonYenile.ok: false` gösterilmez; 503 ham ileti / İngilizce gösterilir; bilinmeyen `durum` ekranı düşürür — yaşayan mutant = eksik test → test eklenir, yeniden koşulur (yaşamaya devam ederse nedeni rapora). DERS 59 TABLOSU raporda.
KESİNTİYE DAYANIKLILIK: her koşu parçası ≤ ~10–15 dk; her bitmiş parçanın ham çıktısı ve her kod adımı HEMEN commit edilip yedek dalına gönderilir; rapor taslağı adım adım; 'SÜREN KOŞU' satırı her uzun koşudan önce.
BEKLEME (ders 50): arka plan koşusunu `sleep` / `while` döngüsüyle YOKLAMA; koşuyu arka planda başlat, bitiş bildirimini bekle ya da ön planda süre sınırıyla koş. Kendi arka plan işin sürerken turunu BİTİRME — rapor vermeden bitirme.

{KURALLAR_KULLANICI}
{kurallar('d5t3', taban=TABAN)}
{rapor()}
Rapora AYRICA: EKRAN TABLOSU (ekran / adım · durum · ekran görüntüsü yolu · bakıldı mı · DERS 57 karşılaştırması · klavyeyle denendi mi); NEDEN TABLOSU (ekranda görülen her cümle AYNEN · hangi veriyle · Nereye nereye götürdü); DURUM TABLOSU (`yenile.durum` / `sonYenile` / 001 aşaması / 503 → ekrandaki karşılığı · test adı); §15 EŞLEME TABLOSU (madde · D4c TUR 3'te geldi mi · ekranda nerede · gelmediyse 'D4a TUR 14'E'); B5 / K1 SAYI TABLOSU (ekran · devirli · devirsiz · aynı mı); devirsiz DOM eşdeğerlik tablosu; İSTEK SAYISI önce / sonra; 'D4a TUR 14'E' (sunucu ihtiyaçları: uç + alan + gerekçe + örnek); KURU BİRLEŞİM sonucu; CI LİSTESİ (yeni e2e'ler — ana oturum `ci.yml` ve `ci-kapi-listesi`'ne ekler; CI dışı kalması gerekenler gerekçesiyle); KILAVUZ (eklenen bölümün metni AYNEN + PDF üretim / denetim çıktısı + kılavuz testlerinin sonucu); DERS 59 TABLOSU.
"""

if __name__ == '__main__':
    yol = ANA + '/' + DEVAM + '/d5t3-istem.txt'
    open(yol, 'w', encoding='utf-8').write(D5T3)
    print('yazıldı', yol, len(D5T3), 'taban', UC)
