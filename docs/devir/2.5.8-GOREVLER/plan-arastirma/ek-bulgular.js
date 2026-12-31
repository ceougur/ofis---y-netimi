export const meta = {
  name: '258-ek-bulgular-plani',
  description: '2.5.8 taramasından çıkan ve planı olmayan konuların nedenini, en basit çözümünü ve sorusunu yazar (kod değişmez)',
  phases: [{ title: 'Ek bulgular', detail: 'devirde görünen toplamlar, devirde kart ve çek, taksit kartı, rapor ve yetki, yanıltan küçükler' }],
}
const S = '/tmp/claude-0/s/464153500745/scratchpad/plan258'
const R = '/home/user/ofis---y-netimi'
const OZET = {
  type: 'object',
  properties: {
    ad: { type: 'string' },
    planYolu: { type: 'string' },
    isler: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          no: { type: 'string', description: 'ET-01 gibi' },
          baslik: { type: 'string' },
          sonuc: { type: 'string', enum: ['SORULUR', 'ÇIKSIN', 'ÜRETİLEMEDİ'] },
          neden: { type: 'string', description: 'kök neden ve dosya:satır; en çok 300 karakter' },
          cozum: { type: 'string', description: 'en basit çözüm ve kopyada denenmiş sonucu; en çok 400 karakter' },
          denendi: { type: 'boolean' },
          devredilmisDosya: { type: 'string', description: 'devir konusuysa: daha önce devredilmiş dosyada kendiliğinden / Devri Yenile ile / düzelmez; değilse boş' },
          dosyalar: { type: 'array', items: { type: 'string' } },
          boyut: { type: 'string', enum: ['küçük', 'orta', 'büyük'] },
          paraCekirdegi: { type: 'boolean' },
          gocGerekir: { type: 'boolean' },
          ornek: { type: 'string', description: 'kullanıcıya sorulacak günlük örnek, sayılarla; en çok 350 karakter; terimsiz' },
          A: { type: 'string', description: 'öneri' },
          B: { type: 'string' },
          C: { type: 'string', description: 'uçtaysa "Uç nokta, böyle kalsın"' },
          oneriNedeni: { type: 'string' },
        },
        required: ['no', 'baslik', 'sonuc', 'neden', 'cozum', 'denendi', 'devredilmisDosya', 'dosyalar', 'boyut', 'paraCekirdegi', 'gocGerekir', 'ornek', 'A', 'B', 'C', 'oneriNedeni'],
      },
    },
    yeniBulgular: { type: 'array', items: { type: 'string' } },
    yapilamayan: { type: 'array', items: { type: 'string' } },
  },
  required: ['ad', 'planYolu', 'isler', 'yeniBulgular', 'yapilamayan'],
}
const bas = ad => `DestekOfis 2.5.8 plan araştırması, ikinci tur. Önce iki yönergeyi baştan sona okuyun ve aynen uygulayın: ${S}/girdi/ORTAK-IS.md, sonra ${S}/girdi/EK-TUR.md
Klasörünüz: ${S}/isler/${ad}/ (siz açarsınız). Çıktı: ${S}/isler/${ad}/plan.md. Depo (yalnız okunur): ${R}. Konuların tarama satırları: ${R}/docs/devir/2.5.8-EKSIK-TARAMASI.md bölüm 1 (yalnız kendi ET numaralarınız); ayrıntı ${R}/docs/devir/2.5.8-GOREVLER/plan-arastirma/tarama/T1-denetim.md … T4-denetim.md içinde aranır.

`
const ISLER = [
  ['devir-toplam', `KONULAR (yıl sonu devrinden sonra ekranda görünen toplamlar; ilk gerçek devirler Ocak 2027'de yapılacak):
- ET-01: Aralık'ta 500 TL'si Değersiz yazılan alacak devirden sonra Şüpheli Alacaklar ekranında ve raporunda "Tahsil Edilen 500, Değersiz 0" görünüyor (Kalan doğru). Kod: server/lib/bank/doubtful.mjs:1079-1089.
- ET-02: Devirden sonra ana sayfadaki / carideki Fatura kutusunun ve Faturalar'ın Açık Bakiye'sinin geçen yıldan devreden açık faturaları saymaması (satış 1.400 → 0, alış 650 → 0). Doğru anlam nedir: devredilmemiş ikiz ne gösteriyor? Tıklanınca açılan liste ne gösterir, kutu ile liste tutar mı?
- ET-03: Şüpheli alacağı ya da faturadan şüpheliye alınmış payı olan caride devirden sonra cari kartının Borç / Alacak toplamı büyüyor (3.600 / 1.250 → 6.100 / 3.750), bakiye aynı. Ekstre, Mizan, Cari Listesi toplamlarında da var mı?
- ET-47 ve devirdeki Mahsup Et: (a) devreden fatura Mahsup Et listesinde numarasıyla değil "Borç Yaz" adıyla görünüyor; (b) geçen yılın Alacak Yaz'ı eksik görünüyor (satış 400 + Alacak Yaz 600: devirsiz 600, devirli 200 seçilebilir; ${S}/ana/r-is3c.txt); (c) geçen yılın iki belgesi (satış 400 + alış 400) devirden sonra birbirine mahsup edilemiyor, Açık Faturalar'da iki satır açık kalıyor (bugünkü yol: Devri Yenile). (b) ve (c) 3. işin çözümüyle (isler/devir-belge/plan.md, "openReopened") aynı yerdedir: onunla birlikte küçük bir ekle kapanır mı, yoksa ayrı iş mi?`],
  ['devir-kart', `KONULAR (devirde taksit kartı, çek ve devrin durması; ilk gerçek devirler Ocak 2027'de yapılacak):
- ET-55 (EN ÖNEMLİ; ilk sırada): Şüpheli alacağı olan müşteride 900 borç, 300'ü şüpheliye alınmış, Mevcut Borç kartına bölünmüş, Ocak'ta faturaya bağlı 200 tahsilat ya da çek girilmiş → Yıl Sonu Devri "Devir Denetimi Tutmadı" (120: 400 / 600) ile DURUYOR; şüphelisiz geçiyor (${S}/ana/r-e8.txt, tarama/t1d/e8*). Ekran bu bağı gerçekten sunuyor mu (+ Tahsilat'ta Kapatılacak Fatura; Çek / Senet)? Ofis bugün ne yapıp devri tamamlayabilir, program bunu Türkçe söylüyor mu? Düzeltme: devir doğru hesaplasın.
- ET-05: Devirden önce yazılmış Ocak iadesi devirden sonra iptal edilince kart 600'de kalıyor (doğrusu 900), Gecikmiş 300 eksik (${S}/ana/r-ocak.txt).
- ET-04: Ciro edilen müşteri çeki devirden sonra karşılıksız çıkınca Alacak Yaşlandırma'da 90+ yerine 1–30 gün, Açık Faturalar'da o fatura hiç yok (devirsiz ikizinde 1.500 açık).
- ET-07: "Sadece Bakiyeyi Aktar" ile devredilen dosyada taksit çeki dönünce kart Kalan'ı 400, cari bakiyesi 600; iade ve Alacak Yaz payı "Tahsil Edilen"de (${S}/ana/s07.txt). Bu seçeneği kim, neden seçer (ekrandaki açıklaması ne diyor)?
- ET-56: İlk şirketin (001) devri program yeniden açılırken uygulanır; tam o açılışta veri düzenini değiştiren güncelleme de kurulursa devir uygulanmıyor (${S}/ana/s56.mjs; koşmak için kopyaya göç eklenir). Önlem tasarlayın: devir başlatılırken hazırda bekleyen güncelleme varsa program ne yapsın (önce yeniden başlatıp güncelleyin mi desin, güncellemeyi bir sonraki açılışa mı bıraksın)? Kod: server/lib/update-orchestrator.mjs installPreparedAtStartup, server/lib/company-backups.mjs (hazırlık uygulaması).`],
  ['kart-ek', `KONULAR (taksit kartı; 1 ve 2. işin planı isler/kart-sayi klasöründe, henüz bitmediyse deneme.patch ve tablo dosyalarına bakın):
- ET-16 (EN ÖNEMLİ): 10.01.2026'da açılmış müşteriye 05.11.2026'da "+ Taksit Planı" → Kayıt Tarihi kutusu 10.01.2026 geliyor; "Yeni Borç" 6.000 kaydedilince borç ve satış 10 Ocak'a yazılıyor (Ocak Gelir Tablosu 6.000). Ocak 2027'de geçen yıla yazar. Kod: client/assets/hof-plans.js:643, 683; client/assets/hof-accounts.js:2476; server/routes/plans.mjs:840-841.
  ESKİ KARARLAR 2.0.6 ve 2.0.12 ("Kişi bir kez kaydolur", müşteri şikâyeti): metinlerini docs/GECMIS-KARARLAR.md ve CHANGELOG'da bulup AYNEN yazın; o şikâyet neydi, yeni çözüm onu geri getirir mi? "Mevcut Borç", "Yeni Borç", toplu taksitlendirme, Excel'den yükleme ve cariden taksit yollarının hepsinde tarih nereden geliyor?
- ET-06: Dönem kilitliyken (yıl içi) taksitli satışa iade alınmış kartta Kalan 600 iken 900 tahsilat sorusuz geçiyor, bakiye −300; kilitsiz ikizinde 409 "kalan 600" (${S}/tarama/t3-a33.mjs, ${S}/ana/r-a33.txt; server/routes/plans.mjs:629-637, 1610).
- ET-14: Borç silinip araya stoktan iade girdikten sonra geri yüklenince Gecikmiş 100 (doğrusu 160), bakiye aynı (${S}/ana/ana3.mjs).
- ET-28: Karta sayılmış çeki düzenlerken Taksite Say "Hayır" yapılıp kaydedilince bağ kalkmıyor (client/assets/hof-cheques.js:363 boş planId'yi siliyor; sunucu planId yokken ne yapıyor?).
- ET-17: Mahsup Et düğmesiyle kapatılan borç taksitin SONUNDAN, düğmesiz (kendiliğinden) olan BAŞINDAN düşüyor: 900 / 3 taksit + 300 alış → Gecikmiş 600 ya da 300. Kapama kuralıdır: iki davranışın dayandığı kararları bulun, günlük işten örnekle yan yana yazın; çözüm denemeyin, yalnız soruyu ve her şıkkın neyi değiştireceğini yazın.`],
  ['rapor-ek', `KONULAR (rapor, yetki, dayanıklılık):
- ET-10: Gider Raporu, Alacak Yaz ile (ör. "Alacaktan Vazgeçme", iskonto dışı neden) ve Banka › Diğer Gider ile yazılan gideri göstermiyor, Gelir Tablosu'nda var (server/routes/report-center.mjs:2623-2660). Raporun ekrandaki açıklaması ve kılavuz ne diyor; "Gider Raporu ile Gelir Tablosu'nun gider toplamı neden farklı" sorusunu bir muhasebeci nasıl sorar?
- ET-11: Gider Ödemesi (elektrik, kira) yazılmış giderin faturası da sonradan girilince uyarı yok, gider iki kez yazılıyor. Uyarı nerede, hangi ölçüyle çıkmalı (aynı cari, aynı tutar ya da KDV'li hâli, kaç gün)? Boş yere çıkma riski? 1.4 Gider Ödemesi konusu KAPALI (davranışı değişmez), yalnız uyarı.
- ET-44: Taksit Kartları raporunda iade / Alacak Yaz / alışla kapananın sütunu yok; Ödenen + Kalan, Toplam'ı tutmuyor (report-center.mjs:2774-2796). Kart ekranındaki adlar ("Alacak Yaz ile Kapanan", "İade ile Kapanan") ile aynı dil.
- ET-30: Aynı Dosya No iki sayfada / iki satırda varsa kart geçmişinde görüşme notu, telefon, haciz ve tahsilat yalnız numarayla okunuyor (server/routes/workspace.mjs:410-421); S-256-8 = A "ayrı iş" demişti (docs/devir/2.5.6-IS-LISTESI.md:212, :352). Başka kişinin notunu göstermek "yanlış kişiye işleme"dir. Eski kayıtların hangisinin kime ait olduğu biliniyor mu; bilinmeyen ne yapılır?
- ET-19: Müşteri 100 ödedi, aynı gün kalan 400 şüpheliye alındı; o günkü 100, şüpheli tutardan düşüyor (Şüpheli 300, Gecikmiş 100). Kural sorusu: iki yolun günlük anlamı.
- ET-39: "+49 1512 3456789 (2)" ya da "-12" yazılı yurt dışı numarada ek rakamlar numaraya katılıyor, WhatsApp yanlış numarayı geçerli sayıyor; Veri Sağlığı ise doğru yurt dışı numarayı "geçersiz" sayıyor.
- ET-51: WhatsApp kayıt dosyası bozulursa program hiç açılmıyor (server/app.mjs:346). En basit dayanıklı davranış: program açılsın, WhatsApp kapalı görünsün, nedeni ve ne yapılacağı yazsın; "kime kaç kez" ilkesi bozulmasın (kayıt kaybolursa aynı kişiye ikinci ileti gitmemeli).
- ET-52: Yetki küçükleri (T1-19 Birleşik Rapor düğmesi, T2-32 bütün şirket kutuları boşken 001'i görme, T3-10 avukatta "Bu dönem arşivde" notu, T4-12 banka adı): 2.5.8'in 11. işiyle (isler/kart-ekran/plan.md) aynı pakette nasıl yapılır.`],
  ['ekran-ek', `KONU: ${R}/docs/devir/2.5.8-EKSIK-TARAMASI.md bölüm 2'nin 29 satırı (birbirinin aynı olanları birleştirin) + ET-29, ET-32, ET-33, ET-43. Bunlar kullanıcıyı yanıltan küçük yazı ve davranışlardır.
Her biri için plan.md'de TEK TABLO satırı: ne yanlış (günlük işten bir cümle) · bugün hâlâ var mı (dosya:satır; ekran gerekiyorsa tek ekran görüntüsü) · en küçük düzeltme (yeni cümle AYNEN yazılır; ad ise her sözcüğün ilk harfi büyük) · dokunduğu dosyalar · boyut · yanlış anlaşılırsa ne olur · öneri (YAPILSIN / BÖYLE KALSIN ve neden).
Özet şemasında her satırı ayrı iş yazmayın: üç toplu iş yazın — "ET-K1-a" (yalnız yazı değişir, risk yok), "ET-K1-b" (küçük davranış değişir: örnekleriyle), "ET-K1-c" (böyle kalsın önerilenler). Soruları toplu yazın: A = önerilenlerin hepsi yapılsın (kaç tane, en önemli üç örnek), B = yalnız yazılar, C = hiçbiri.
Bir de tek tek sorulması gereken (para ya da kayıt sonucu olan) madde görürseniz onu ayrı iş olarak yazın (ör. aynı numaralı çekin ikinci kez yazılabilmesi, KDV mahsubu yapılmış ayın alış faturası düzeltilirken uyarı olmaması, kart borcunu aşan ödeme).`],
]
phase('Ek bulgular')
log('Taramadan çıkan konular için 5 inceleme başlıyor')
const sonuc = await parallel(ISLER.map(([ad, metin]) => () =>
  agent(bas(ad) + metin, { label: ad, phase: 'Ek bulgular', schema: OZET, agentType: 'destek-ajan', effort: 'high' })))
return sonuc.map((r, i) => r || { ad: ISLER[i][0], hata: 'ajan sonuç vermedi' })