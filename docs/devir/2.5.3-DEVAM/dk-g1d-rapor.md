# DAR KONTROL dk-g1d — 2.5.3 G1d (tyk-tur2b1 liste satırı eşdeğerliği `collectLeft`'i karşılaştırmıyor)

SÜREN KOŞU: yok (bütün koşular bitti; mutant kopyası kaldırıldı).

## SONUÇ
HÜKÜM: KARARA AYKIRI ya da GERİLEME bulgusu YOK (YÜKSEK / ORTA YOK). Farkın iddiası doğru: t253-g1c-aday → t253-g1d-aday yalnız `test/tyk-tur2b1-250.test.mjs`'i değiştiriyor, program aynı. A seçeneğinin dayanağı ("her tahsilat formu kartın tam okumasını çeker; liste satırı formu beslemez") gerçek programda, sınırın kartın kendi kalanından ayrıldığı veride, dört ekran yolunun dördünde de DOĞRU. Daraltılmış test kuyruktan gelen başka bir alanda ayrışmayı hâlâ yakalıyor (iki mutant da kırmızı, nedeni mutant alanı). Tek yeni olgu, testin verisinde bulunmayan bir sınıfla ilgili: kilit varken iadesi yazılmış kendi taksitli fatura kartında okuma ile liste satırı `ownRemaining`'de de ayrışıyor. Bu 2.5.2'den beri böyle, G1d'nin konusu değil ve ekranda görünmüyor. Bu yüzden SONRAKİ SÜRÜME'ye yazıldı (Z2 taşımasının girdisi).

## BULGULAR
YÜKSEK / ORTA: YOK. KULLANICIYA SORULMALI: YOK.

Gerçekten hata mı (DÖNGÜ FRENİ (2)): hayır. Programın sayısı ya da davranışı girdi A / B / C'deki hiçbir kararın metnine aykırı değil. Test daraltması C'deki S-G1-TAM-FREN = A metniyle ("testin karşılaştırmasından yalnız bu form alanı çıkarılır (tek satır; program DEĞİŞMEZ …)") birebir uyuyor. KARARLA AÇIKLANAN (iii): `head` artık `totals.collectLeft`'i yok sayıyor. `view` (yanıt = okuma) alanı içermeye devam ediyor. Yan etkisi aşağıda (2)'de.

## NE ARA
- (a) DENENDİ: `git diff --stat t253-g1c-aday t253-g1d-aday` → 1 dosya (test/tyk-tur2b1-250.test.mjs, 4+ / 1−). `-- server client bulut .github package.json tools` farkı BOŞ. Ağaç 23516bbaf.
- (b) DENENDİ: `git grep -n collectLeft -- server client bulut tools`. Üreten iki yer var: routes/plans.mjs:589–592 withRoom (detailView 582, forCase 2116) ve routes/accounts.mjs:321 (cari özeti). Okuyan iki yer var: hof-plans.js:800 (editEntry) ve hof-accounts.js:1637 (seçici). bulut'ta hiç geçmiyor. Liste ucunu (`GET /api/workspace/plans`) okuyan istemci yalnız iki yer: hof-plans.js:85 (liste çizimi; ownRemaining / collectLeft okumuyor) ve hof-workspace.js:1055 (rozet sayısı). Form açan bütün yollar ya kartın tam okumasından (`view.plan`, `pay()` → GET plans/:id, seçici → GET plans/:id) ya da kaydın `forCase`'inden (withRoom'lu) gidiyor. Ekranda denendi (TZ=UTC; betik `docs/kanit/2026-12-21/dk-g1d/yollar-ekran.mjs`, çıktı `yollar-ekran-UTC.txt`, görüntüler /root/destek-ortam/dk-g1d/ekran-utc/; 04 ve 11'e bakıldı):

  | kart | okuma collectLeft / own | liste satırı | kart penceresi | satır ₺ | cari seçicisi | zil |
  |---|---|---|---|---|---|---|
  | Kapsayan tek taksit, kilitli iade 300 | 600 / 900 | alan yok / own 900 | öneri 600,00 · 'Kalan ₺600,00' | 600,00 | 'Kalan ₺600,00' → 600,00 | kalem 600 → 600,00 |
  | Kapsayan üç taksit, kilitli iade 300 | 600 / 900 | alan yok | 300,00 · 'Kalan ₺600,00' | 300,00 | 300,00 | kalem 300 → 300,00 |
  | Kapsayan + bağsız 100 (KS42-1) | 500 / 900 | alan yok | 500,00 · 'Kalan ₺500,00' | 500,00 | 500,00 | kalem 500 → 500,00 |
  | Kendi kartı, kart tahsilatı 300 + iade 300 | 300 / 300 | alan yok / own 600 | 300,00 | 300,00 | 300,00 | kalem yok |
  | Kendi kartı, iade 600 | 0 / 0 | alan yok / own 600 | 'Bu kart ödendi', öneri boş | düğme yok | kart önerilmedi (doğrudan taksit dışı form) | kalem yok |

  Hiçbir yol 900'ü kullanmadı. pageerror 0. Zil yolunda öneri formun sınırıyla kırpılmıyor, zilin kalem tutarından geliyor (hof-plans.js:808 `amount ? amountText(amount)`). Bu veride kalem ≤ sınır olduğu için sorun çıkmadı (aşağıda DOĞRULANMADI).
- (c) DENENDİ: ayrı kopyada (/root/destek-ortam/dk-g1d/m, t253-g1d-aday, commit'siz; fark `mutant-liste-satiri.diff`) liste satırının `totals.queueRemaining`'ine +0,01 ya da `totals.overdue`'ya +0,01 eklendi. Her iki mutantta 15 yazım yolu ve cariler arası testi KIRMIZI (`# tests 2 / fail 2 / cancelled 0`). İlk iletide okuma ile liste yalnız mutant alanında ayrışıyor (850 / 850,01; 212,5 / 212,51) ve `collectLeft` iki yanda da yok (`mutant-liste-satiri.txt`; ders 38). Ders 59 — şimdi hangi yanlış kod bu testi geçerdi: (i) liste satırına `collectLeft` koyan kod (değeri ne olursa olsun); (ii) okumada ve yanıtta AYNI yanlış `collectLeft`'i üreten kod. Bu G1d'den önce de geçerdi: `view` iki yanı aynı kaynaktan okur. Doğruluğu test/g1-tahsilat-siniri-253 tutuyor. (iii) Testin verisinde olmayan sınıflarda okuma ile listenin ayrışması (kilitli iadeli kart, kapsayan kart + kilit). Bu da G1d'den bağımsız ve önceden var. Kuyruktan gelen alanlarda daralma YOK.
- (d) DENENDİ: kilitli iadeli kapsayan kartta ve kendi kartında dokuz yazım yolu çalıştırıldı (kart düzenle, kart tahsilatı, tahsilat düzelt, personel tahsilatı, taksit ekle / sil, hareket sil, Kartı Kapat, Yeniden Aç). Yanıtın bütün `totals`'ı her adımda okumayla AYNI (FARK SAYISI 0). Kapalı kartta `collectLeft` iki yanda da yok, yeniden açınca iki yanda da 450. Personel de 19 alanın tamamını görüyor (`collectLeft` dahil). Veri tabanında kart başına 1 tahsilat, 150 TL (`yanit-okuma-sinir.mjs`, `yanit-okuma-sinir-UTC.txt`).
- (e) DENENDİ (yalnız rapor): `git grep -lE "api/workspace/plans\?|cases/[^\"]*/plans|\.plans\.find\(" -- test` ile bulunan ve bütün `totals`'ı karşılaştıran dosyalar süzüldü. Tümüyle `totals` karşılaştıran tek test tyk-tur2b1 (`head` / `view`). tyk-kapanis-250, tyk-birlesik8-iade-250, tyk-birlesik8-ekranlar-250 (`pick` / `head` seçili alanlar), tyk-tur2b2-250, izt2-izleyen-tur-250, bulgu-223 ve mi2-tek-numara-251 yalnız seçili alanları (paid / remaining / returned / own* / state / next) karşılaştırıyor. Hiçbiri `collectLeft` taşımıyor. g1-tahsilat-siniri-253 alanı kendisi sınıyor (okuma ↔ cari özeti ↔ 409 sınırı). Tesadüfen geçen: tyk-birlesik8-ekranlar:151 kayıttaki kartın `ownRemaining`'ini ('form sınırı') kilitsiz veride sınıyor. forCase `withHeld` uygulamadığından kilitli iadeli kendi kartında kayıt ile kart penceresi `ownRemaining`'de ayrışır. Ancak formu `collectLeft` sürdüğü için ekrana etkisi yok (DENENMEYEN: kayıtlı kart).

## BAŞ MİMAR YORUMLARI
- (1) UYUYOR. Liste satırından form açan ya da sınır / öneri / açık kart hesaplayan yol yok. Taksitler ₺ düğmesi kart penceresinin içinde (`view.plan` = tam okuma). Zil / Vade Takip `HOF.plans.pay` ile tam okumayı çekiyor. Cari seçicisi kendi özetinin `collectLeft`'ini kullanıyor, sonra tam okumayı çekiyor. Toplu işlem (`pickAccounts`) tahsilat yapmıyor. Mobil / WhatsApp / PDF / Excel alanı okumuyor. Ekranda sınırın ayrıldığı veride dört yol da 600 / 500 kullandı.
- (2) UYUYOR. `collectLeft` kuyruk hesabının ürünü değil (withRoom → roomOf). Kuyruk alanlarındaki ayrışma hâlâ kırmızı (iki mutant). Ek olgu: "fark yalnız `collectLeft`" testin VERİSİ için doğru. Kilitli iadeli kendi kartında `ownRemaining` de ayrışıyor (okuma 300 / liste 600; iki TZ; `okuma-liste-fark.txt`), dolayısıyla daraltılmış `head` bu sınıfta yine FARKLI çıkar. Kapsayan kartta yalnız `collectLeft` ayrışıyor (G1c head FARKLI → G1d head EŞİT). Bu G1d'nin sonucu değil, karar metniyle çelişmiyor.
- (3) Sınıf sınandı (d): yanıt ile okuma arasında `collectLeft` ayrışması yok, personelde de yok.
- (4) Yukarıda (e).

## DOĞRULANMADI
- Zil / Vade Takip yolunda öneri kalem tutarından geliyor ve formun sınırıyla kırpılmıyor (hof-plans.js:808). Kalem tutarının `collectLeft`'i aştığı bir veri kurulamadı. Kapsayan sınıfta kalem görünen kuyruk kalanından geliyor, sınır da görünen Kalan olduğu için aşamıyor. Kendi kartında bu veride zil kalemi yoktu. Kuşku yalnız kuramsal ve G1d'den önce de var; bulgu sayılmadı.

## DENENMEYEN
- Kaydın Taksit Planı yolu (forCase → `openPlanCollect` / `casePlanHtml`) ekrandan denenmedi: kartı kayda bağlamak tablo kaydı gerektiriyor, süre yetmedi. Kod okumasına göre `withRoom` orada da uygulanıyor (plans.mjs:2116), yani form `collectLeft`'i okuyor.
- Ekran betiği yalnız TZ=UTC'de koşuldu (bulgu iddia edilmediği için). Okuma ↔ liste farkı iki TZ'de koşuldu.
- Farktaki testin kendisi (iki TZ, eski kod, tam npm test) koşulmadı: ana oturumda (Z1).

## SONRAKİ SÜRÜME
20.11 kuralı, AYNEN: "yapılan işlerde döngüye girmeyelim detaylara boğulup, programı yada kullanıcıyı etkileyemem hususları 2.5.1 sürümüne bırakalım". 2.5.3'te de aynen uygulanır.
- Z2 (2.5.4 taşıma) için olgu: kilitli iadeli kendi taksitli fatura kartında okuma `ownRemaining` (withHeld, 2.5.2 ud4586e'den beri) ile liste satırı / cari özeti `ownRemaining` ayrışıyor (300 / 600). `collectLeft` toplamlardan taşınınca `head` istisnası kalksa bile tyk-tur2b1'e bu sınıfın verisi eklenirse test `ownRemaining`'de kırmızı olur. Taşıma işi `ownRemaining` / `ownNext` (withHeld) için de aynı kararı vermeli; ayrıca teste kilitli iadeli kart verisi eklenmeli. Taşımanın gerekçesini güçlendiriyor. Ekranda görünen sayı değişmiyor.
- forCase `withHeld` uygulamıyor (kayıttaki kartın `ownRemaining` / `ownNext`'i kart penceresinden farklı olabilir). Formu `collectLeft` sürdüğü için kullanıcı etkisi görülmedi; 2.5.4 taşımasıyla birlikte değerlendirilmeli.

## OKUNAN DOSYALAR
CLAUDE.md, docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md, docs/devir/2.5.3-DEVAM/dk-g1d-istem.txt, docs/devir/2.5.3-DEVAM/dk-g1d-girdi.md, test/tyk-tur2b1-250.test.mjs (1–66, 355–430 ve fark), test/g1-tahsilat-siniri-253.test.mjs (1–140), test/e2e/senaryo-g1-kart-253.mjs (1–120, 228–375), test/helpers.mjs (1–120, 210–260), test/banka-210-ortak.mjs, test/banka-210-hesap-ortak.mjs, test/banka-220-pos-ortak.mjs (baş kısımları), server/routes/plans.mjs (554–610, 647–712, 731–740, 2060–2116), server/routes/accounts.mjs (300–330), server/routes/dues.mjs (130–175), client/assets/hof-plans.js (52, 85–130, 412–421, 473–486, 760–830, 1385–1500, 1540–1560), client/assets/hof-accounts.js (1625–1665), client/assets/hof-workspace.js (60–120, 170–190, 254–285, 1050–1065), client/assets/hof-promises.js (150–175). Ayrıca `git grep` ile tarananlar.

Kanıtlar `docs/kanit/2026-12-21/dk-g1d/`: yollar-ekran.mjs + yollar-ekran-UTC.txt, okuma-liste-fark.mjs + .txt, mutant-liste-satiri.diff + .txt, yanit-okuma-sinir.mjs + yanit-okuma-sinir-UTC.txt.
