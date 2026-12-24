# 2.5.4 `oh` paketi — iş emri: Ödeme Hatırlatma (WhatsApp) vadesi geçmiş FATURAYI da sayar (kapsam TAM)

KAYNAK SIRASI (çelişirse üstteki geçer): 1) bu iş emri · 2) `docs/devir/C5C-ILKE-TASLAK.md` (T; kullanıcı ONAYLI, S-C5C-1…10 = A) · 3) `docs/devir/2.5.1-DEVAM/c5c2-kararlar.md` 1.1 (S-W21-1/2/3, SK-56 = A) ·
4) `docs/devir/2.5.4-DEVAM/oh-curutme.md` (Ç) · 5) `docs/devir/2.5.4-DEVAM/oh-tasarim.md` (N). Hepsi ana ağaçta: `/home/user/ofis---y-netimi/…` (yalnız OKU). Satır numaraları eski ağaçtan; işlev adıyla ara.
Kısaltma: Q = server/lib/whatsapp/queue.mjs, A = server/routes/accounts.mjs, W = server/routes/whatsapp.mjs.

## 1 KARARLAR (yeniden tartışılmaz)
- OH-1 = TAM: onaylı kuralın tamamı (kullanıcı 22.12.2026, AYNEN: "Hepsinde öneri"). OH-3 = A: kullanıcının kendi WhatsApp'ından (wa.me) giden metinde TEDARİKÇİYE "Vadesi geçen" satırı yazılmaz; icradaki / söz vermiş müşteriye yazılır.
- T'nin bütün maddeleri; S7, S7-a, S7-b, S16, S17, S22, S23, S29, S34, S52, S72, S73, S93, S220 (metinleri T'de AYNEN).
- BM-254-SEMA (BAŞ MİMAR KARARI): veri tabanı sürüm numarası (68) DEĞİŞMEZ; göç, yeni tablo, yeni sütun YOK. N 2.4'teki "tek göç" GEÇERSİZ.
- BAŞ MİMAR KARARLARI (Ç'nin maddelerine):
  Ç1 → 3.8 · Ç2 → 3.7 · Ç3 → 3.9 · Ç4 → 3.3 · Ç7 → 3.1 (kişi bazında ad) · Ç8 → 3.6 · Ç9 → 3.3. Ç6: 2.5.3'ün "eski anlam" düzeni bu paketle biter; A'daki "Ç5-C'ye kadar" yorumları güncellenir, raporda bir satır.
- KAPSAM DIŞI: S-C5C-4 / SK-57 / SK-58 yeni kart sınırı (`uncoveredDebt`, 2.5.5) · S-C5C-9 (devirde durdurma bu ağaçta YAPILDI, dokunma) · Ekstre'nin hiçbir davranışı · hazır metnin boş "{Vadesi Geçen}" cümlesi (SONRAKİ SÜRÜME).

## 2 BUGÜN NASIL
Q `overdueOf(account)` yalnız taksit kartını okur (`totals.overdue` + `plan.next`). Cari kartının Gecikmiş Borç'u aynı nesnede HAZIR: `totals.overdueDebt`, `overdueSince`, `overdueDebtCount`, `promiseActive`, `promiseUntil`
(A `tykTotals`; önizlemede `waFacts`, gönderim anında `detail`). Q `eligibility` türe, şüpheliye, söze bakmaz. "Yine de Ekle" yolu yok. "Yine de Gönder" donmuş içeriği devralır (`inheritContent`).
TUZAK: yalnız tutarı değiştirmek tedarikçiye, icradakine ve söz verene DAHA ÇOK ileti yollar → tutar ve elemeler AYNI commit'te.

## 3 YAPILACAK (adlar SABİT: kabul betiği aynı adları kullanır)
1. **Tutar ve vade:** hatırlatmada {{4}} = `totals.overdueDebt`, {{3}} = `totals.overdueSince`; ≤ 0,005 → "Gecikmiş Borç Yok". Alan hiç yoksa sessizce "borç yok" DENMEZ: o kişinin nedeni **"Gecikmiş Borç Okunamadı"** (önizlemede sayılır, gönderim anında "Atlandı"); öbür kişiler etkilenmez.
2. **Eleme sırası (T 2.5)**, yalnız hatırlatmada, numaradan sonra: `Tedarikçi` → `Şüpheli Alacağı Var` → `Ödeme Sözü Var` → `Gecikmiş Borç Yok`; ardından bugünkü üç neden aynen. Önizleme, başlatma ve GÖNDERİM ANI aynı işlev.
3. **Şüpheli kaydı:** "kaydı açık" = kalanı > 0. Önizleme / başlatmada TEK toplu okuma (`doubtfulOpenByAccount`, yalnız seçilen cariler, yalnız hatırlatmada — ders 47); gönderim anında o carinin kalanı (`openMinor`, `count` DEĞİL — kapanmış kayıtları da sayar). İki yol aynı sonucu verir.
4. **"Yine de Ekle"** (S-C5C-7 = A): önizleme yanıtında etiketli kişinin satırında `labels: ["Şüpheli Alacağı Var", …]` (o an geçerli bütün etiketler; `skip` tek neden, sıradaki ilk). Ekranda satırın Durum hücresinde **"Yine de Ekle"** kutusu. İstek gövdesi (önizleme ve başlatma):
   `manual: [{ id: "<cari>", labels: ["Ödeme Sözü Var"] }]`. Sunucu yalnız bu iki etiketi tanır; kişi, O ANKİ bütün etiketleri `labels`'ın içindeyse aşar; sonradan gelen etiket AŞILMAZ (S-W21-2). `Tedarikçi`, `Gecikmiş Borç Yok`, `Zaten Kuyrukta`, `Sonucu Belirsiz`, `Daha Önce Gönderildi` bu yolla aşılmaz.
   Eklenen kişi yanıtta `skip: ""`, `manual: true`. Kişi listesi kısaltılıyorsa etiketli kişiler HER ZAMAN listede (ilke 4: çıkmaz yok).
5. **Elle izi:** işin `params_json`'ı DİZİ kalır ("{" ile başlayan değer yalnız "içerik silindi" işaretidir); iz dizinin SONUNDA tek nesnedir: `{"elle":["Ödeme Sözü Var"]}`. Hazırlanmamış işte dizide yalnız o vardır; hazırlanınca değişkenlerin ardına geri yazılır. Okuma / yazma TEK yardımcı çiftinden; Meta'ya giden değişkenlere,
   `jobView.params`'a ve ekrana iz nesnesi SIZMAZ; iş görünümünde ayrı alan `manual: ["…"]`. KVKK silmesi, 1 yıl dolumu ve devir arşivinin temizliği `params_json`'ı zaten boşaltır → iz de gider (testle göster). Devredilen yeni yılda ve geri yüklenen yedekte iz işle birlikte kalır.
   Gönderim anında: o anki etiketler izin içindeyse gider, değilse "Atlandı — <etiket>".
6. **"Yine de Gönder" (Sonucu Belirsiz iş), yalnız hatırlatmada:** içerik DEVRALINMAZ, gönderim anında güncel tutarla hazırlanır (S-C5C-8 = A; Ekstre aynen). Basıldığı an geçerli iki etiket ELLE sayılır (S16, S-W21-1). Tedarikçiye hiçbir yoldan gitmez (S-C5C-3). Onaysız istek bugünkü gibi 409 `whatsapp-confirm-required`,
   gövdesinde ayrıca `labels: [...]` ve `overdue: { amount, dueDate }` (yoksa null); ekran önce bunu okur, onay penceresinde etiketin adını ve gidecek tutarı yazar. Şüphesiz gecikmiş yoksa ileti "Gecikmiş Borç Yok" ile elenir (S7-a), pencerede yazılır.
7. **S23:** Yine de Gönder'in açtığı iş beklerken şüpheli kaydı (ya da söz) çıktıysa ve kullanıcı YENİDEN basarsa: yeni iş açılmaz, "Zaten Kuyrukta" uygulanmaz; bekleyen işin izine o anki etiketler yazılır; yanıt `{ batch, reused: true }`. Basmazsa S22: gönderim anında "Atlandı — Şüpheli Alacağı Var".
8. **S-W21-3:** içeriği hazırlanmış (donmuş) hatırlatma SONRADAN elle sayılırsa hazır içeriği geçersizdir, gönderim anında yeniden hazırlanır (örnek: 650 / 400 değil 250 / 200). Öbür 2. denemeler T 5.2 ile donuk kalır.
9. **Başarısızları Yeniden Dene:** başarısız işin izi yeni işe AYNEN taşınır (yalnız o etiketler); arada yeni etiket geldiyse elenir.
10. **Bilgi satırları (önizleme, yalnız hatırlatma):** yanıtta `notes: { undated: N, added: N }`. (a) `undated` > 0 → "Vadesi yazılmamış kalem yüzünden listeye giren N kişi var." (b) "Bu sürümden itibaren hatırlatma, faturası ya da borç kaydı gecikmiş carilere de gider; bu seçimde N cari yeni."
    `added` = gönderilecekler içinde eski kuralla (`totals.overdue` ≤ 0,005) gitmeyecek olanlar; satır, bu sürümde ilk hatırlatma gönderimi başlatılana dek görünür (şirket ayarı `whatsapp.reminder.scopeSeen`, iş açılırken aynı işlemde yazılır), sonra `added` = 0 döner.
11. **Elle (wa.me) metin — W `targets`, client/assets/hof-whatsapp.js:** gecikmiş sayısı aynı kaynaktan (`overdueDebtCount`, `overdueDebt`); "Vadesi geçen: N kalem, X TL"; `{Vadesi Geçen}` = "N kalem (X TL)"; hazır metnin adı "Geciken Taksit" → **"Gecikmiş Borç"** (iç kimlik `overdue` kalır). Tedarikçide gecikmiş yok sayılır (OH-3). "Sıradaki taksit" satırı aynen kart dağılımından.
12. Önizlemede "Elenenler ve Nedenleri" yeni adlarla sayılır; hepsi elendiyse çıkan ileti etiketli kişiler için "Yine de Ekle" yolunu da söyler.

## 4 DOKUNULMAZ
Tek borç sırası, cari / kart / fatura / defter verisi (paket yalnız OKUR) · dönem anahtarı (gün), R3, Zaten Kuyrukta, Sonucu Belirsiz kuralları · {{5}} = carinin bütün bakiyesi (S-C5C-10) · Meta şablonunun metni · `totals.overdue` alanının anlamı ve değeri · Ekstre'nin "aynı ileti" kuralı ve PDF'i · devirde durdurma · hız: kişi başına ek ağır okuma yok.

## 5 KABUL HÜCRELERİ
N 4'ün H1–H20'si + Ç 3'ün E1–E14'ü. Netleştirme: H12'deki "başka 200"ün vadesi 20.09.2026 → 200 / 20.09. H13 ayrı hücrelerdir (ödeme · söz · tedarikçi · şüpheli). H17 = OH-3 A (satır yok). H18 kalem sayısını da karşılaştırır. H8 tedarikçi "Yine de Gönder" ile de gitmez.
"Nasıl bozulur" listesi T 0'daki N1–N30; testler o listeden çıkar. Kalıcı değişmez testi: her türden caride önizleme {{4}} / {{3}} = cari kartının Gecikmiş Borç'u / en eski gecikmiş vadesi.

## 6 TESTLER
- YENİ: `test/odeme-hatirlatma-254.test.mjs` (gerekirse `-gonderim`, `-elle` diye bölünür; her dosya ≤ 10 dk) ve ekran `test/e2e/senaryo-odeme-hatirlatma-254.mjs` (önizleme → Yine de Ekle → Gönder → Gönderimler → Yine de Gönder penceresi; masaüstü ve 390 px). Meta'ya istek YOK: var olan sahte servis (`test/whatsapp-248-ortak.mjs` startWa) — gerçeğin reddettiğini o da reddeder (ders 61).
- BEKLENTİSİ KARARDAN DEĞİŞECEK (her biri için hangi karar, eski → yeni; ders 28): `p1f-whatsapp-gecikmis-253` K2, K3 (gider; elle metinde satır da çıkar), W2 "2 taksit" → "2 kalem"; `whatsapp-w2-cekirdek-248` "Taksitsiz Borçlu" 500 gider; `whatsapp-onizleme-olcek-248` eleme alanları; `whatsapp-elle-alici-249` metin;
  `devir-p345e-matris-253` M74 / M75'in WhatsApp sayıları (yeni beklenti ELLE hesaplanır: tutar = Gecikmiş Borç 1.500; kalem sayısı ayrıca, devirli = devirsiz); e2e `senaryo-whatsapp-gonder-248`, `senaryo-is-akisi-248` S10.
- KOŞ (içerik devralma kalkınca): `whatsapp-dk8-g-ek-248`, `whatsapp-dk8-g-son-248`, `whatsapp-w3-saklama-250`, `whatsapp-tur3-250`, `whatsapp-dk5*`, `whatsapp-dk9*`, `whatsapp-t2-*`, `whatsapp-t6-*`, `whatsapp-w2-*`, `whatsapp-w3-*`, `whatsapp-213`, `devir-d4c1-whatsapp`, `devir-d3-wa`.

## 7 KOMŞULAR
Kendi aramanı yaz: `git grep -lE "totals\??\.overdue\b|overdueOf\(|waFacts|inheritContent|retryFailed|createBatch|params_json|prepared_at|Gecikmiş Borç Yok|Vadesi geçen|kind: ?\"reminder\"" -- server client test`. Mobil / bulut özeti bu alanları okuyorsa yaz.

## 8 KILAVUZA GİRECEK CÜMLELER (kılavuzu SEN YAZMA; raporda en çok 5 kısa cümle: kime gider, kim elenir, Yine de Ekle, tutar)

## 9 BİLİNEN SINIRLAR
Sözlü kalem KISMEN ödenirse söz sürer (bugünkü gibi) · aynı telefonlu iki cari ya da iki şirket ayrı ileti alır (T 9.1) · elle (wa.me) gönderim "Daha Önce Gönderildi"ye girmez (bugünkü gibi).

## 10 DOSYA ALANI
Q · A (yalnız `waFacts` / yorumlar; `detail` ile aynı kalır) · W (`targets`, önizleme / iş rotaları) · `server/lib/bank/doubtful.mjs` (yalnız okuma çağrısı; değişmesi beklenmez) · `client/assets/hof-whatsapp-api.js`, `hof-whatsapp.js`, `hof-ui.css` (yalnız yeni kutu / satır) · bölüm 6'daki testler.
Aynı anda `d4` paketi A'nın `collectLeft` satırını (kart özeti) ve `hof-accounts.js`'i değiştiriyor; o satırlara dokunma.
