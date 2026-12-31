export const meta = {
  name: '258-urun-isleri-plani',
  description: '2.5.8 ürün işlerinin (kart ekranı, Silineni Kurtarma, WhatsApp, mobil, son aday) plan bölümlerini yazar (kod değişmez)',
  phases: [{ title: 'Ürün işleri', detail: 'kart ekranı ve yetki, Silineni Kurtarma, WhatsApp, mobil, test düzeni ve son aday' }],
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
          no: { type: 'string', description: '2.5.8 iş listesindeki numara; alt işler için "15/2" gibi' },
          baslik: { type: 'string' },
          sonuc: { type: 'string', enum: ['YAPILIR', 'SORULUR', 'ÇIKSIN'] },
          uretim: { type: 'string', enum: ['koşuldu', 'okundu, koşulmadı', 'üretilemedi'] },
          bugun: { type: 'string', description: 'günlük işten örnek; en çok 400 karakter' },
          cozum: { type: 'string', description: 'en çok 400 karakter' },
          dosyalar: { type: 'array', items: { type: 'string' } },
          boyut: { type: 'string', enum: ['küçük', 'orta', 'büyük'] },
          paraCekirdegi: { type: 'boolean' },
          bagimli: { type: 'string', description: 'hangi işle birlikte / hangisinden sonra; yoksa boş' },
          soru: { type: 'string', description: 'kullanıcıya sorulacaksa günlük örnek, A/B/C şıkları, öneri ve nedeni; yoksa boş' },
        },
        required: ['no', 'baslik', 'sonuc', 'uretim', 'bugun', 'cozum', 'dosyalar', 'boyut', 'paraCekirdegi', 'bagimli', 'soru'],
      },
    },
    yeniBulgular: { type: 'array', items: { type: 'string' }, description: 'bu işlerin dışında görülen, düzeltilmeyen hatalar: örnek + betik' },
    yapilamayan: { type: 'array', items: { type: 'string' } },
  },
  required: ['ad', 'planYolu', 'isler', 'yeniBulgular', 'yapilamayan'],
}
const bas = ad => `DestekOfis 2.5.8 plan araştırması. Önce ortak yönergeyi baştan sona okuyun ve aynen uygulayın: ${S}/girdi/ORTAK-IS.md
Klasörünüz: ${S}/isler/${ad}/ (siz açarsınız). Çıktı: ${S}/isler/${ad}/plan.md. Depo (yalnız okunur): ${R}. İş listesi: ${R}/docs/devir/2.5.8-IS-LISTESI.md (yalnız kendi işlerinizin satırlarını ve KURALLAR'ı okuyun).

`
const ISLER = [
  ['kart-ekran', `İŞLER: 9 (kart silinip geri yüklenince ret; A35 / G9), 10 (açık kartta plan değişince elle verilen vade ve notun sessizce bölünmesi; G24), 11 (Taksit Kartlarını Görme yetkisi olmayan kullanıcının kart adını ve tutarını cari listesinde, aramada ve cari kartında görmesi), 12 (silinen Borç Yaz geri yüklenince yeniden açılan kartın açık ekranda kendiliğinden yenilenmemesi).
Okuyun: docs/devir/2.5.6-IS-LISTESI.md §4 TAM LİSTE'de A35, satır 317-323 (2.4) · docs/devir/2.5.7-IS-LISTESI.md'de "G9", "G24", "yetkisi olmayan", "kendiliğinden yenilen" geçen satırlar (python ile arayın) · notlar/2-p3.md, 6-p5.md, 1-k1.md'nin ilgili satırları.
11. iş için: yetkisiz kullanıcının kart bilgisini gördüğü BÜTÜN yerler taranır (API yanıtları dahil: cari listesi, cari kartı, arama, Görevler, ana ekran kutuları, raporlar, ekstre PDF / Excel, Değişiklik Geçmişi, mobil), her biri için ne kalacak ne gizlenecek; bakiye ve Gecikmiş Borç sayısı görünmeye devam edecek mi (kullanıcının günlük işini bozar mı) → gerekiyorsa SORU.
12. iş için: açık ekranı yenileyen düzenek (olay / sürüm numarası / yoklama) bulunur, aynı eksiğin başka geri yükleme türlerinde olup olmadığı bakılır.`],
  ['kurtarma', `İŞ: 15 — SİLİNENİ KURTARMA (K2). Tanım: docs/devir/2.5.7-IS-LISTESI.md satır 53-76 (tamamı). Karar S-257-5 = A (2.5.8'de yapılır). S-257-3 (silinen kaydedilmiş fatura nasıl dönsün) kullanıcıya daha SORULMADI.
"BUGÜN" bölümü 2.5.5 kodundan okunmuştu; v2.5.7 koduyla yeniden doğrulayın (Silme ve Hata Kaydı 2.5.7'de geldi: "birlikte silindi" bilgisi ve Değişiklik Geçmişi). Her kayıt türü için tablo: sil → Geri Yükle → sayılar (bakiye, kart, Kasa, stok, Ana Defter) silmeden öncekiyle aynı mı; koşarak. Aynısı dönem kilitliyken, yıl devredildikten sonra, carisi de silinmişken, numara başkasındayken: program ne diyor (iletinin tamamı).
Plan: 1–4. adımların her biri için sunucu yolu, ekran (Yönetim › Silinenler), test ve ikiz karşılaştırması; hangi sırayla, hangi parçalara bölünerek (her parça tek başına yayımlanabilir). 5. adım (yedekten seçilen kaydı alma) yalnız "gerekli mi, gerekmiyor mu" sorusu düzeyinde kalır; tasarlanmaz.
SORULAR: S-257-3 (üç şık iş listesinde; örneği koşularak doğrulanmış sayılarla yazın), personel kartının geri gelmesi (KVKK süre / yetki), birlikte silinenlerde biri dönemezse. Teklif ve sipariş 2.5.8'e yeni belge olarak girecek: Silinenler'in yeni belge türünü nasıl alacağını bir paragrafta yazın.`],
  ['whatsapp', `İŞLER: 16 (F1: "WhatsApp'ı Bağla" ile kurulan bağlantının süresi dolmadan kendiliğinden yenilenmesi; G3) ve 20 (Meta'ya günde ~2.000 çağrı).
Okuyun: docs/devir/2.5.6-IS-LISTESI.md satır 7-25 (yenileme denemesi) ve F bölümünde "F1" / "G3" geçen satırlar (python ile arayın) · docs/devir/2.5.7-IS-LISTESI.md'de "F1", "G3", "yenileme" geçen satırlar · docs/GECMIS-KARARLAR.md'de WhatsApp bölümleri: 'Arşiv 12.12.2026 (2)', '06.11.2026 (2)', '02.11.2026 (3)' (WhatsApp'a dokunan her işte okunur). /root/destek-ortam/guvenlik klasörü okunmaz.
16: bugünkü akış (bağlantı nerede saklanıyor, süresi nasıl izleniyor, son 7 gün uyarısı, süre dolunca ne oluyor), yenilemenin hangi tarafta yapılacağı (ofisteki program / canlı kapı servisi), canlı serviste gereken değişiklik listesi (her biri ayrıca kullanıcı onayı ister), yenileme başarısız olursa kullanıcının gördüğü, "Elle Bağla" kullananın etkilenmemesi, eski sürümde kalan ofis. Son tarih 16.02.2027 (iç hedef 31.01.2027): tek başına küçük sürüm olarak çıkabilmesi için hangi dosyalar öbür işlerden ayrı kalmalı? İlk gerçek sınama nasıl ve ne zaman yapılabilir (ders 68)?
20: testteki sahte Meta sunucusuyla (test/whatsapp-248-ortak.mjs) bağlı ama az gönderim yapan bir ofis 24 saat (sahte saatle) yürütülür; hangi adrese kaç çağrı yapıldığı, hangi zamanlayıcıdan geldiği (dosya:satır) sayılır: hiç ileti yokken, bekleyen ileti varken, ileti teslim beklerken, program yeniden açılınca, iki şirkette. Bildirimdeki sayı (iki izinde ayrı ayrı 12 günde ~22,9 / 22,7 bin) bu ölçümle açıklanıyor mu? Gereksiz yoklama çıkarsa SORU olarak üç şık.`],
  ['mobil', `İŞ: 18 — telefonda bütün cariler ve bütün stok (S-258-2 = A, kullanıcı AYNEN: "Stok da düzeltilsin"). client/mobil/app.js:52-53 yalnız ilk 50 kaydı istiyor.
İki durumu ayrı ele alın: (a) telefon ofisteki programa doğrudan bağlıyken, (b) ofis bilgisayarı kapalıyken buluttaki özet (docs/mobil/M3-TASARIM.md; en çok 500 cari, ilk 50 carinin ayrıntısı). Her ikisinde bugün ne geliyor, sınır nerede (dosya:satır), 60 / 500 / 2.000 / 10.000 carili ofiste ne olur; arama bütün carilerde mi arıyor.
Çözüm: listede kaydırdıkça devamının gelmesi ya da "Daha Fazla" (en basit ve telefonda doğal olanı seçin, nedenini yazın); sıralama ve arama ile birlikte; hızlı kaydırmada aynı sayfanın iki kez gelmemesi, araya yeni cari eklenince satırın atlanmaması; sunucunun sayfalama yolu var mı (offset / imleç). Stok listesi aynı parçayla. Öbür mobil listelerde (kasa, taksit, fatura, görev…) aynı sınır var mı: tabloyla yazın; düzeltmesi yalnız cari ve stok için onaylıdır, öbürleri SORU ya da bilgi olur.
Bulut özeti için: boyut ve hız ölçüm betiği nerede (mobil özet ölçümü), 500 sınırının kaldırılmasının bedeli (özet boyutu, yüklenme sıklığı, canlı serviste değişiklik gerekir mi); canlı servis değişikliği gerekiyorsa SORU. Mobil ekranın iki görüntüsünü alın (bugünkü hâl, 60 carili örnek).`],
  ['son-aday', `İŞLER: 17 (G16: GitHub eylem sürümleri), "TEST DÜZENİ" (Uzun Doğrulama bölümleri), "2.5.7'DE YAPILMAYAN TESTLER" (5 madde, ZORUNLU) ve 2.5.8'in son aday / paket / yayın adımlarının planı.
Okuyun: docs/devir/2.5.8-IS-LISTESI.md (TEST DÜZENİ ve sonrası) · docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md (§2, §9, §10) · docs/SURUM-YAYIMLAMA.md · docs/erp/MALI-MUSAVIR-AJANI.md'nin kullanım bölümü · .github/workflows/*.yml · docs/devir/2.5.6-IS-LISTESI.md satır 467-472 (E. TEST ARAÇLARI; hangileri hâlâ açık) · docs/devir/2.5.7-IS-LISTESI.md satır 77-84 (yapıldı mı, koddan bakın) · paket betikleri /root/destek-ortam/ana-yedek/yedek-ana/257-paket/ (yalnız okunur).
Yazılacak: (a) iş akışlarında bugün kullanılan eylemler ve sürümleri (dosya:satır), hangisi değişecek, hangi sırayla ve nasıl sınanır (sürüm bilgisi 2.5.7 listesinde: setup-node v5, setup-go v6, upload-artifact v6, download-artifact v7; checkout'un sürümünü siz doğrulamayın, "ana oturum bakacak" yazın). (b) Uzun Doğrulama'da 8601-10000 bölümünün yeni aralıkları, tahmini süreler (son koşunun iş süreleri: gh api "repos/ceougur/ofis---y-netimi/actions/runs/52468304214/jobs?per_page=100", yalnız okuma), matriste en çok 6 iş kuralı, ci-kapi-listesi testinin tuttuğu yer. Son CI koşusunun (52466789937) iş süreleri de okunur; 240 dakikaya yaklaşan iş var mı.
(c) Beş zorunlu testin her biri için kesin komut, gereken veri ve kopya, süre, nerede koşacağı (yerel / GitHub), kime verileceği: iki devirsiz ekran karşılaştırması (senaryo-d5-devirsiz-dom-252, senaryo-d5t2-devirsiz: neden koşulmamıştı, ne istiyor; tek başına deneyip açıldığını görün), Firefox / Safari motoruyla gezinti (bu ortamda tarayıcı var mı; yoksa GitHub'da ayrı iş olarak nasıl), dar kontrol + iki göz ve mali müşavir ajanlarının görev metinlerinin kaynağı, kullanıcının kısa elle deneme listesi.
(d) Son aday kontrol listesi: sıra, bağımlılık, kaba süre; paket betiklerinde 2.5.8 için değişecek yerler (dosya adı ve satırı); sürüm numarası, CHANGELOG, docs/2.5.8-DEGISIKLIKLER.md, kılavuz + PDF, site kılavuzu. (e) Takvim önerisi: WhatsApp 16.02.2027'den önce yayında (iç hedef 31.01.2027).`],
]
phase('Ürün işleri')
log('Ürün işleri: 5 inceleme başlıyor')
const sonuc = await parallel(ISLER.map(([ad, metin]) => () =>
  agent(bas(ad) + metin, { label: ad, phase: 'Ürün işleri', schema: OZET, agentType: 'destek-ajan', effort: 'high' })))
return sonuc.map((r, i) => r || { ad: ISLER[i][0], hata: 'ajan sonuç vermedi' })
