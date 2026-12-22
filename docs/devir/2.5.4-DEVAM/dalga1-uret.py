# 2.5.4 ilk kod dalgasının HAZIRLIK görev metinleri (22.12.2026; kullanıcı AYNEN: "ilk kod dalgasını ajanlarla hemen başlatacak şekilde hazır olalım uygunsa").
# Çıktı: docs/devir/2.5.4-DEVAM/hd-<ad>-istem.txt. Kod YAZILMAZ; iş emri + kabul betiği hazırlanır. Kullanım: python3 -I dalga1-uret.py
import os
B = os.path.dirname(os.path.abspath(__file__))
K = "/root/destek-ortam/254-hazirlik/dalga1"
AY = "/root/destek-ortam/ana-yedek/yedek-ana"
N = "/home/user/ofis---y-netimi/docs/devir/2.5.4-DEVAM"

GIRIS = """Sen DestekOfis 2.5.4'ün ilk KOD dalgasını HAZIRLIYORSUN; program kodu YAZMAZSIN. 2.5.3 yayımlanınca kodu BAŞKA bir ajan yazacak ve yalnız senin iş emrini okuyacak. Kabul betiğini ana oturum onun koduna karşı koşacak; kodu yazan ajan betiği görmez (beklenen sayı ayrı elden çıksın diye).
"""

ORTAK = """
## TESLİM (hepsi kendi klasöründe: `{K}/{ad}/`)
1. `{ad}-girdi.md` — kodu yazacak ajanın TEK kaynağı olan, çelişkisiz iş emri (en çok ~140 satır; sade Türkçe). "Tasarım notuna bak" YAZILMAZ: gereken her karar, dosya:satır ve örnek burada durur. Kabul betiğinden söz etme. Bölümler:
   1 KARARLAR (kullanıcının sözü AYNEN tırnakta; baş mimar kararları öyle işaretli) · 2 BUGÜN NASIL (yalnız kod yazmak için gereken; her dosya:satırı son3'te KENDİN açıp doğrula) · 3 YAPILACAK (numaralı ve kesin; görünen adlar, API uçları, ayar anahtarları, yeni dosya adları burada SABİTLENİR — kabul betiği aynı adları kullanır; görünen adlar CLAUDE.md yazım düzenine uyar) ·
   4 DOKUNULMAZ (dosya ve davranış) · 5 KABUL HÜCRELERİ (no · adım · beklenen · hangi yanlış kodu ayırır; beklenen KARARDAN gelir, ders 59) · 6 TESTLER (yeni kalıcı test dosyasının adı; beklentisi karardan değişecek var olan testler ve hangi cümleden; koşulacak değişen alan testleri) · 7 KOMŞULAR (kendi aramanla; aramanı yaz) ·
   8 KILAVUZA GİRECEK CÜMLELER ve görüntüsü değişen kılavuz ekranları (kılavuzu ajan YAZMAZ) · 9 BİLİNEN SINIRLAR · 10 DOSYA ALANI (değişecek dosyaların tam listesi ve her birinde hangi işlev; öbür paketlerle çakışma buradan okunur).
2. Kabul betikleri: `kabul-api.mjs` ve (ekran varsa) `kabul-ekran.mjs`; gerekirse bölünür, HER dosya ≤ 100 saniyede biter.
   - Program kökü `process.env.KOK`; sunucu o kökün `test/helpers.mjs`'indeki startTestServer ile açılır. Kod başka ağaçta da koşacak: son3'ün yolunu betiğe gömme.
   - Her hücre bir satır: `<no> | <kısa ad> | beklenen … | görülen … | TUTTU` ya da `TUTMADI`. Hata fırlatan hücre öbürlerini durdurmaz (`HATA: …`). Son satır: `hücre N · tuttu A · tutmadı B · hata C`. Hepsi tuttuysa çıkış 0, yoksa 1.
   - `--bugun`: betikteki `BUGUN_TUTMAZ` listesiyle sonucu karşılaştırır; birebir aynıysa 0, değilse farkı yazıp 1.
   - Ekranda kullanıcı gibi davran: öğeyi görünen adıyla bul, gerçekten tıkla / yaz, sonucu ekrandan VE veri tabanı ya da API'den oku; sabit süre beklemesi yok. Tarih göreli ya da sahte saatle (ders 13).
   - 'DEĞİŞMEZ' hücreleri de olsun (bugün yeşil, sonra da yeşil kalmalı): kodun bozabileceği komşu davranış.
3. Bugünkü programda KOŞ (`--bugun` çıkış 0): yeni davranışın hücreleri KIRMIZI ve nedeni doğru (özellik yok / hata üretildi — ders 38); 'değişmez' hücreleri YEŞİL. Dişini göster: son3'ün KENDİ klasöründeki kopyasında (`git -C /home/user/ofis---y-netimi archive 1b62dd023 | tar -x -C {K}/{ad}/kopya`) 2–3 küçük bozma yap, ilgili 'değişmez' hücresinin kırmızı olduğunu gör. Bozmaları ve sonucu `{ad}-not.md`'ye yaz.
4. `{ad}-not.md` (≤ 40 satır): kaynaklar arasında çelişen yerler ve neyi seçtiğin; KULLANICIYA SORULMALI; BAŞ MİMAR KARARI GEREKİYOR; DENENMEYEN.

## NASIL
- Kararları ve planı şu araçla oku (satırlar çok uzun, düzenli ifadeli grep takılabilir): `python3 -I {K}/oku.py karar <kimlik> …`, `python3 -I {K}/oku.py plan "<başlık başlangıcı>"`, `python3 -I {K}/oku.py kayit "<metin>"`.
- Betik koş: `bash {K}/kos.sh {ad} <betik.mjs> [--bugun]` (ortamı ve yük kilidini kurar; çıktı `<betik>.out`; başka program kökü için başına `KOK=<yol>`). Aynı anda en çok 3 koşu sürer, sıra beklenebilir: Bash aracına `timeout: 600000` ver. Program kopyası `node_modules` ister: `ln -s /home/user/ofis---y-netimi/node_modules <kopya>/node_modules`. Giriş ve veri yükleme örnekleri: `/root/destek-ortam/254-hazirlik/cz-mi13/ortak.mjs` (startTestServer, loginAdmin, yukle, giris).
- Program (SALT OKUNUR): `/root/destek-ortam/ana-yk/son3` = yayımlanacak 2.5.3 ile aynı program. Eski sürüm: `git -C /home/user/ofis---y-netimi show v2.5.2:<dosya>`.
- Aynı makinede altı hazırlık ajanı daha çalışıyor: yalnız kendi klasöründe yaz, ağır koşu yapma; kendi arka plan işin sürerken rapor verme.
- KAYDET: her teslim parçasından sonra `bash {K}/yedekle.sh {ad}` (kendi yedek dalın). Başka commit / push / dal / etiket YOK; depoya ve son3'e yazma.

## SINIR
- Verilmiş karar yeniden tartışılmaz, yeni özellik eklenmez. Para / kapama kuralı eksikse uydurma: 'KULLANICIYA SORULMALI' (seçenekler + öneri + "Uç durum böyle kalsın").
- SONRAKİ SÜRÜME BIRAK (kullanıcı, AYNEN: "yapılan işlerde döngüye girmeyelim detaylara boğulup, programı yada kullanıcıyı etkileyemem hususları 2.5.1 sürümüne bırakalım"): programı ya da kullanıcının gördüğünü değiştirmeyen husus kovalanmaz, notta tek satır 'SONRAKİ SÜRÜME'.
- Yalnız uydurma veri (telefon 0500 ile başlar). Müşteri verisi, yüklenen ekran görüntüleri, anahtar dosyaları ve canlı servisler (WhatsApp, Meta, EDM, Supabase, site) YOK. npm test, e2e yığını, `npm ci`, `playwright install` YOK. Başkasının sürecini durdurma; joker desenle silme yok.
- HEDEF SÜRE 40 dk. 60. dakikada bitmemişse elindekini teslim et, kalanı notta DENENMEYEN'e yaz.
- Son iletin istenen alanlardır; ayrıntı dosyalarda kalır.
"""

P = {}
P["tablo"] = """
PAKET `tablo`: MI-1 (sütun sırası bozulmaz, yönetici 'Sütunları Sırala' ile dizer) + MI-3 (kaydın adı: 'Kayıt Adı') + EH-1 (yurt dışı numarada yanlış WhatsApp kişisi) + EH-2 (alanı boş kayıt kişi sütununu değiştiriyor).
KAYNAKLAR (çelişirse SIRA bu):
1. `oku.py karar BM-254-MUSTERI-1 BM-254-MUSTERI-1-KOK S-254-MUSTERI-1 BM-254-SORU-M12 BM-254-MUSTERI-3 BM-254-MUSTERI-3-KOK S-254-MUSTERI-3 BM-254-SORU-M3 BM-254-MI-TASARIM BM-254-MI-KARARLAR BM-254-EH`
2. `oku.py plan "### B.6"` (MI-1, MI-3, EH-1 maddeleri) ve `oku.py kayit "MI kararlarının gerekçesi"`
3. `{N}/mi13-curutme.md` · 4. `{N}/mi13-tasarim.md`
HAZIR BETİKLER (kopyalayıp düzelt; çalıştıkları görüldü): `/root/destek-ortam/254-hazirlik/mi13/` ve `cz-mi13/` (cz-mi13/kopya = tasarımın düzeltilmiş YAMASI uygulanmış program: API hücrelerinin YEŞİL yanını orada da göster), `{AY}/254-musteri/tasarim-dogrula/dogrula.mjs`, `{AY}/254-musteri/sutun-sirasi.mjs` (ekrandan).
DİKKAT: kapsam yalnız VERİ SEKMELERİ; serbest sayfa (S1, hücre 13) YOK. Yöneticinin dizdiği sıra çözümlemeye GİTMEZ (kişi sütunu, Vade Takip, Veri Sağlığı, 'Tablodaki Kişiler' birebir aynı). 'Kayıt Adı' ADI hücresini ezmez. App paketi (client/assets/app-b419c601a3.js) elle yamalanıyor: yama yerini (`dT`, 4. parametre) ve `tools/patch-bundle.mjs` ilişkisini yaz.
"""
P["waresim"] = """
PAKET `waresim`: MI-2 — kartın belgelerinden seçilen resimler (ve işaretlenen kart bilgileri) TEK görselde WhatsApp'a: 'WhatsApp İçin Kopyala' ve 'WhatsApp'ta Aç'.
KAYNAKLAR (çelişirse SIRA bu):
1. `oku.py karar BM-254-MUSTERI-2 S-254-MUSTERI-2 BM-254-MUSTERI-2-YER BM-254-MUSTERI-2-SART BM-254-MUSTERI-2-EDGE BM-254-MUSTERI-2-ONAY BM-254-MUSTERI-2-BILGI BM-254-MUSTERI-2-YERLESIM BM-254-MUSTERI-2C-YANIT BM-254-MUSTERI-2-KOPYALA BM-254-MUSTERI-2-DENEME-4 BM-254-MUSTERI-2-DENEME-5 BM-254-MUSTERI-2D-YANIT BM-254-MI-KARARLAR`
2. `oku.py plan "### B.6"` (MI-2 maddesi ve alt maddeleri) · 3. `{N}/mi2-curutme.md` · 4. `{N}/mi2-tasarim.md`
HAZIR: ONAYLI DİZGİ `{AY}/254-musteri/resim-yolu/yerlesim.mjs` (`yerlestir` + `kaynak`; `pay` verilmez, `bilgiYeri` alınmaz; bilgi bölümü EN ALTTA, çizimi aynı klasörde deneme2-uret.mjs `gorsel` / `bilgi`); uçtan uca örnek dene2-sayfa.mjs, dizgi karşılaştırması onayli-karsilastir.mjs; ofis ağı aktarıcısı ve sahte sohbet `/root/destek-ortam/254-hazirlik/mi2/ortak.mjs`, akis.mjs, kart.mjs; `cz-mi2/`.
DİKKAT: bilgiler HER İKİ düğmede resmin içinde ve en altta; 'yazı' yolu, iz ucu ve sekme yeniden kullanımı YOK. Kabulde pano gerçekten okunur (yapışan görselin rengi / ölçüsü); her denemeden önce panoya BAŞKA görsel konur. 127.0.0.1 ve http ofis ağı adresi AYRI denenir. Dizginin onaylı sürümle birebir aynılığı ayrı hücre (ürün bloğu işaretli iki satır arasında durur; adları iş emrinde sabitle).
"""
P["ekran"] = """
PAKET `ekran`: EK-5 (ana ekrandan 'Toplam' ve 'Veri Sağlığı' kartları kalkar, sayfa yukarı kayar) + EK-6 ('Görev Ata' menüden kalkar, 'Görevler'in içine girer) + S-EK-SEKME = A (tek sekmede 'Sheet Sekmeleri / Kategoriler' kutusu) + S-OM-BILGI = A (deneme başlarken firma bilgisi ilk açılışta da sorulur).
KAYNAKLAR (çelişirse SIRA bu):
1. `oku.py karar BM-254-EK-5 BM-254-EK-5B BM-254-EK-6 BM-254-SORU-F3` ve `oku.py plan "## F."` içindeki S-EK-SEKME ile S-OM-BILGI satırları (seçilen şık A)
2. `oku.py plan "### B.5"` — 'KESİN KURALLAR' satırları öbür tariflerin ÖNÜNDE; `oku.py plan "### B.4"` yalnız S-OM-BILGI maddesi · 3. `{N}/ek-curutme.md`
HAZIR: prototip ve ölçü `{AY}/d3/254-kart/kart-prototip.mjs` (+ görüntüler).
DİKKAT: hiçbir bilgi / işlem kaybolmaz (Veri Sağlığı penceresi, Özet Kartları Raporu, Hızlı Arama'daki 'Görev Ata', sekme menüsü). Ölçülen kayma piksel olarak hücre olsun; yeni düğme komşusuyla aynı boy ve yazı (ders 57). `test/e2e/run.mjs`, senaryo-210, senaryo-211 içinde beklentisi değişen adımları satırıyla yaz.
"""
P["operator"] = """
PAKET `operator`: OM-1, OM-2, OM-3 — Operatör Merkezi (AYRI depo: `/home/user/destekofis`, dal ana dalla aynı a5ca5b4; SALT OKUNUR). Kod `web/assets/admin.js` + kural işlevlerinin duracağı yeni dosya + `web/admin.html` / `admin.css`; veritabanı işlevi DEĞİŞMEZ.
KAYNAKLAR (çelişirse SIRA bu):
1. `oku.py karar BM-254-OM-1 BM-254-OM-2 BM-254-OM-3` · 2. `oku.py plan "### B.4"` — 'KESİN KURALLAR' satırları öbür tariflerin ÖNÜNDE; S-OM-BILGI maddesi bu paketin işi DEĞİL (ekran paketinde) · 3. `{N}/om-curutme.md`
KABUL BETİĞİ: site deposunda sunucu ve test yok → `KOK` = site deposunun kökü (varsayılan `/home/user/destekofis`); `web/` klasörünü kendi küçük statik sunucunla aç, uçları TAKLİT ET (yanıt biçimini koddan oku; gerçek uca, canlı adrese istek YOK), ekranı Chromium ile oku. Gerçek ofis adı / telefonu kullanma. `git archive`'ı bu depodan al.
DİKKAT: kural işlevlerinin dosya adı, işlev adları ve girdisi / çıktısı iş emrinde SABİTLENİR; birim hücreleri onları o adla çağırır. Saat dilimi (İstanbul ↔ tarayıcı UTC) ve ayın 31'i ayrı hücre. Canlıya çıkış ve veritabanından silme bu işin parçası değil.
"""
P["devir"] = """
PAKET `devir`: D3'ün metin ve 'Devri Geri Al sonucu' kısmı + D6 (Dönem Kilidi kaldırma / yeniden koymada bekleme penceresi). Devirde WhatsApp'ın durdurulması bu paketin işi DEĞİL (`devirwa`).
KAYNAKLAR (çelişirse SIRA bu):
1. CLAUDE.md 'DEVİR NEDEN DURDU' kuralı (bağlamında; AYNEN uygulanır) ve `oku.py plan "## F."` son satırları (S-254-D3 = B)
2. `oku.py plan "#### İKİNCİ"` — 'D3 — DEVRİ GERİ AL'IN SONUCU', 'D3 — METİN' ve 'D6' maddeleri; `oku.py plan "### B.0"` D3 / D6 satırları · 3. `{N}/d3-curutme.md`, `{N}/d6-curutme.md` · 4. `{N}/d3-tasarim.md`, `{N}/d6-tasarim.md`
DİKKAT: değişen HER cümle iş emrinde önce → sonra tablosunda, son hâliyle yazılır (ne oldu, neden duruyor, ne yapmalı, nereye gidilecek). İki şirketli kurulumda (001 ve 002) 'Geri Al' sonucu ayrı hücre. Uzun süren kilit işlemini gerçek hacimle değil, sunucu yanıtını geciktirerek dene (gecikmeyi betikteki araya giren vekil / route yapsın); 30 saniyelik sınırı aşan durum sahte saatle ya da kısaltılmış sınırla değil, gerçek bekleyişle BİR hücrede görülür.
"""
P["devirwa"] = """
PAKET `devirwa`: S-C5C-9 = A — devir uygulanınca süren / bekleyen toplu WhatsApp gönderimi 'Durduruldu (Devir)' olur; gönderilmeyenler almamış sayılır.
KAYNAKLAR (çelişirse SIRA bu):
1. `/home/user/ofis---y-netimi/docs/devir/C5C-ILKE-TASLAK.md` bölüm 8.1 ve ONAY notu (S-C5C-9 = A); CLAUDE.md 'WHATSAPP' maddesi ('KİME KAÇ KEZ' ilkesi (1)–(5)); `docs/GECMIS-KARARLAR.md`'de 'Arşiv 12.12.2026 (2)', '06.11.2026 (2)', '02.11.2026 (3)' içindeki WhatsApp paragrafları (python ile satır satır ara, yalnız ilgili paragrafı oku)
2. `oku.py plan "#### İKİNCİ"` — 'D3 — DEVİRDE WHATSAPP DURDURMASI' maddesi ((1)–(6), hücreler W1–W10); `oku.py plan "### B.0"` ÖDEME HATIRLATMA satırındaki BAŞ MİMAR KARARI ve kabul cümlesi · 3. `{N}/d3-curutme.md` · 4. `{N}/d3-tasarim.md`
VAR OLAN KALICI TESTLER: test/devir-d4c1-whatsapp.test.mjs, test/devir-d3-wa.test.mjs — beklentisi karardan yeniden yazılacak satırları tek tek yaz (ders 28).
DİKKAT: Meta'ya istek YOK (test/helpers ve var olan testlerin sahte servisi). Her durum ayrı hücre: Gönderiliyor / Sırada / Sınır Nedeniyle Bekleyen / Duraklatılmış; 001 (program yeniden açılırken uygulanır) ve 002; devir DURURSA (ön denetim, hesap tutarsızlığı) iş sürer; Devri Yenile işi durdurmaz; Geri Al'dan sonra 'Durduruldu (Geri Yükleme)' aynen; devirden sonra yeniden gönderimde alan elenir, almayan gider.
"""
P["para"] = """
PAKET `para`: ana oturumun kendisinin yazacağı para düzeltmeleri — D1 (S-MSUX-1 = A: Şüpheli Alacaklar'a alınmış fatura devirli dosyada da Açık Faturalar'da ve 'Kapatılacak Fatura'da), D4 (taksit kartı tahsilat formu), D5 (kapsayan kartta iadenin son taksite kayması), P1 EKİ (S-P1-IKIKEZ = A: kilit kalkıkken iadeli kart). D1b'nin betiği HAZIR (`{AY}/254-d1b/`), yeniden yazılmaz.
KAYNAKLAR (çelişirse SIRA bu):
1. `oku.py karar BM-253-SORU-MSUX1 S-DKKS413-1 S-P1-IKIKEZ BM-253-DK-MOTOR BM-254-SORU-F3` · 2. `oku.py plan "### B.0"`, `"### B.1"`, `"### B.3"`, `"## F."` (S-D5-1, S-254-D1) · 3. `{N}/d1-curutme.md`, `{N}/d4-curutme.md` · 4. `{N}/d1-tasarim.md`, `{N}/d4-tasarim.md`
HAZIR BETİKLER: `{AY}/254-d1b/hucre.mjs` (devirsiz / kilitli / devirli üç hâli aynı anda koşma örneği), `{AY}/d3/dk-motor-yk/` (P1 EKİ'nin matrisi: tek kart, iki kart, kilit ileri / geri / yok), `{AY}/d3/dk-ks413-yk/`.
KURAL: beklenen sayı programın devirli / kilitli çıktısından ALINMAZ; 'devirli = devirsiz' kuralından gelir → aynı adımlar DEVİRSİZ (P1'de: hiç kilitlenmemiş) koşulur, ölçülen eş odur; ayrıca en az üç hücrenin beklenenini kart ve fatura tutarlarından ELLE hesaplayıp yaz. Para kuralı YORUMLANMAZ.
BETİKLER: `kabul-d1.mjs`, `kabul-d4.mjs` (D5 içinde), `kabul-p1.mjs` (kabul-api yerine bunlar). İş emri kodu yazacak ana oturuma: her düzeltmenin yeri, en dar yolu, yazılmayacak yol ve nedeni; hücreler; yanlış yapılırsa hangi komşu bozulur.
"""

GOZ = """Sen BAĞIMSIZ GÖZSÜN. Aşağıdaki paketlerin iş emirlerini ve kabul betiklerini, kodu yazacak ajanlara gitmeden ÖNCE çürütmeye çalış; onay vermek işin değil. Yanlış bir cümle yanlış kod demektir. Program kodu YAZMAZSIN.

PAKETLER: {paketler} — her biri `{K}/<ad>/` içinde: `<ad>-girdi.md`, `kabul-*.mjs` + `.out`, `<ad>-not.md`. Her paketin karar kaynakları kendi hazırlık metninde yazılı: `{N}/hd-<ad>-istem.txt` (KAYNAKLAR bölümü).

HER PAKET İÇİN SIRAYLA
1. İş emrini AÇMADAN önce yalnız karar kaynaklarını (1. ve 2. sıra) oku ve KENDİ beklenen listeni çıkar.
2. İş emrini oku: kararla çelişen, eksik kalan, iki türlü okunan, dosya:satırı yanlış ya da kodu yazanı başka yere sürükleyen cümle var mı? En önemli beş dosya:satırı kendin aç.
3. Kabul betiğini kendin koş (`bash {K}/kos.sh <ad> <betik> --bugun`, `CIKTI=goz-<betik>.out` ile kendi çıktına yaz): sonuç yazılanla aynı mı, kırmızıların nedeni doğru mu? Her hücre için sor: hangi YANLIŞ kod bunu geçerdi (ders 59)? Beklenen karardan mı, programın bugünkü çıktısından mı gelmiş?
4. Paketler arası çakışma: iş emirlerinin 10. bölümlerini karşılaştır — aynı dosya, aynı işlev, aynı ekran satırı; hangisi önce birleşmeli?

DÜZELTME: kesin yanlışı iş emrinde ve betikte DOĞRUDAN düzelt (betiği düzelttiysen yeniden koş, `--bugun` çıkış 0 görülür). Yoruma açık olanı değiştirme; 'BAŞ MİMAR KARARI GEREKİYOR' ya da 'KULLANICIYA SORULMALI' yaz (seçenekler + öneri). Yeni özellik, üslup düzeltmesi ve programı değiştirmeyen ayrıntı YOK ('SONRAKİ SÜRÜME' tek satır).

NOTUN `{K}/{ad}/{ad}.md` (≤ 80 satır): paket paket — bulgu · dayanak (karar cümlesi / dosya:satır / koşu) · yaptığın düzeltme (önce → sonra) ya da neden bıraktığın; sonda çakışma ve birleşme sırası tablosu; OKUNMADI / DENENMEDİ.
KAYDET: her paketten sonra `bash {K}/yedekle.sh {ad}` ve düzelttiğin paket için `bash {K}/yedekle.sh <paket>`.
SINIR: depoya, son3'e ve site deposuna yazma; commit / push / dal yok (yedekle.sh dışında). npm test, e2e yığını, kurulum, canlı servis, müşteri verisi YOK. Tarayıcıdan önce /proc/loadavg (4'ün üstündeyse bir kez bekle). Başkasının sürecini durdurma, joker desenle silme yok. HEDEF SÜRE 35 dk; 50. dakikada elindekini teslim et.
Son iletin istenen alanlardır; ayrıntı notunda kalır.
"""
for ad, m in P.items():
    s = GIRIS + m.replace("{N}", N).replace("{AY}", AY).replace("{K}", K) + ORTAK.replace("{K}", K).replace("{ad}", ad)
    open(f"{B}/hd-{ad}-istem.txt", "w", encoding="utf-8").write(s)
for ad, p in (("goz-a", "`tablo`, `waresim`, `ekran`"), ("goz-b", "`operator`, `devir`, `devirwa`")):
    open(f"{B}/hd-{ad}-istem.txt", "w", encoding="utf-8").write(GOZ.replace("{paketler}", p).replace("{K}", K).replace("{N}", N).replace("{ad}", ad))
print("yazıldı:", ", ".join(sorted(x for x in os.listdir(B) if x.startswith("hd-"))))
