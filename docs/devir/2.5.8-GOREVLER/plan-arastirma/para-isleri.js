export const meta = {
  name: '258-para-isleri-plani',
  description: '2.5.8 para işlerini yeniden üretir, nedenini bulur, plan bölümü yazar (kod değişmez)',
  phases: [{ title: 'Para işleri', detail: 'taksit kartı, devir, Değersiz, bilinen sınırlar, pazarlık indirimi' }],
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
          no: { type: 'string', description: '2.5.8 iş listesindeki numara; 13. işin maddeleri için "13/4-p1.5" gibi' },
          baslik: { type: 'string' },
          sonuc: { type: 'string', enum: ['YAPILIR', 'SORULUR', 'ÇIKSIN'] },
          uretim: { type: 'string', enum: ['koşuldu', 'okundu, koşulmadı', 'üretilemedi'] },
          bugun: { type: 'string', description: 'günlük işten örnek, sayılarla; en çok 400 karakter' },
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
    yeniBulgular: { type: 'array', items: { type: 'string' }, description: 'bu işlerin dışında görülen, düzeltilmeyen hatalar: örnek + sayı + betik' },
    yapilamayan: { type: 'array', items: { type: 'string' } },
  },
  required: ['ad', 'planYolu', 'isler', 'yeniBulgular', 'yapilamayan'],
}
const bas = ad => `DestekOfis 2.5.8 plan araştırması. Önce ortak yönergeyi baştan sona okuyun ve aynen uygulayın: ${S}/girdi/ORTAK-IS.md
Klasörünüz: ${S}/isler/${ad}/ (siz açarsınız). Çıktı: ${S}/isler/${ad}/plan.md. Depo (yalnız okunur): ${R}. İş listesi: ${R}/docs/devir/2.5.8-IS-LISTESI.md (yalnız kendi işlerinizin satırlarını ve KURALLAR'ı okuyun).

`
const ISLER = [
  ['kart-sayi', `İŞLER: 1 (iki kartı da kısmen bölünmüş müşteride kartların Kalan'ı; S-257-8 = A) ve 2 (stoktan iade silinince bölünmemiş kısımdan kesilen payın vadeli yazılması).
Okuyun: docs/devir/2.5.7-IS-LISTESI.md satır 128-151 (A41), 312-346 (ana tur 6-7, N-1, N-9…N-12, S-257-6a / 6b, S-257-8) · notlar/2-p3.md (Kartlar, Küçük seçimler, BİLİNEN SINIRLAR) · ornek/iki-kismen-kart.mjs, ornek/fuzz.mjs ve ornek/*.json (docs/devir/2.5.7-DENETIM altında) · test/kart-kismen-bolunmus-257*.
Bu ailede önceki sürümde art arda düzeltmeler başka sayıyı bozdu; bu yüzden ÖNCE KÂĞITTA: kartın Toplam / Tahsil Edilen / Kalan / Gecikmiş'i ile carinin bakiyesi arasındaki bağı kısa kurallarla yazın (kart tam, kısmen, hiç bölünmemiş; bir kart, iki kart; tahsilat, Alacak Yaz, iade, iptal, silme), her kuralı karar numarasına bağlayın; 12–20 satırlık bir tabloda ELLE hesaplanan beklenen sayı ile programın bugünkü sayısını yan yana koyun.
Sonra en az iki çözüm yolunu karşılaştırın (yalnız eksik yeri düzeltmek · Kalan'ı tek yerde kurmak) ve seçileni kendi kopyanızda deneyin: tablo, iki-kismen-kart, kart-kismen-bolunmus-257, kart ve iade ailesinin komşu testleri, fuzz.mjs ile birkaç tohum (düzeltmesiz ↔ düzeltilmiş). Düzelenin yanında BOZULAN sayısını yazın; bozulan 0 değilse o çözüm önerilmez, nedeni yazılır.
S-257-6a / 6b kullanıcı kararlı istisnadır: hedef değildir; kendiliğinden düzelirse yalnız yazılır. Kapama sırasını (hangi borç önce kapanır) değiştiren çözüm para kuralıdır → SORU olur.`],
  ['devir-belge', `İŞLER: 3 (31.12'de karşılıklı kapanmış belge Kapatılacak Fatura ve Mahsup Et'te seçilemiyor; A24'ün kalanı), 4 (S8: ikinci devirden sonra Açık Faturalar'da görünmeyen küçük belge), 5 (S10 ucu: atlanan KDV mahsubu sonradan yapılamıyor), 7 (yıl kilitliyken Ocak'ta elle değişen kart fiyatından sonra devredilen arşivin stok değeri).
Okuyun: docs/devir/2.5.6-IS-LISTESI.md satır 286-316 (2.2, 2.3) ve §4 TAM LİSTE'de A24 / A32 / A35 geçen satırlar · docs/devir/2.5.7-DENETIM/notlar/SORU.md (S6, S8, S10, S11) · notlar/4-p1.md, 3-p2.md, 6-p5.md'nin ilgili bölümleri · docs/devir/DEVIR-PLANI.md'nin yalnız ilgili başlıkları (arayarak).
Devir örnekleri için test/fixtures/devir-*.mjs ve test/devir-*.test.mjs yardımcıları kullanılır. Her iş devirsiz ikiz dosyayla yan yana yürütülür (aynı günlük iş, biri devredilmiş biri devredilmemiş): fark hangi ekranda, hangi sayıda? 5. iş için denenecek yol: kullanıcı atladığı mahsubu sonradan nereden, hangi tarihle yapabilir; bugün program ne diyor (iletinin tamamı)?`],
  ['degersiz', `İŞLER: 6 (S5: KDV'li, tamamı Değersiz yazılmış faturaya başka borç varken iade → YENİ KURAL, kullanıcıya sorulacak), 8 (Değersiz satırının hangi borçtan düştüğünün saklanması; 1.11'in tam çözümü) ve 13. işin 7-1.11.md bölümündeki BİLİNEN SINIRLAR maddelerinin HER BİRİ.
Okuyun: docs/devir/2.5.7-DENETIM/notlar/7-1.11.md (tamamı), notlar/SORU.md (S5) · docs/devir/2.5.6-IS-LISTESI.md satır 216-234 (1.9) ve 250-270 (1.11) · Değersiz Alacak kararları (docs/devir/2.5.5-IS-LISTESI.md D bölümünde "Değersiz" geçen kararlar; python ile arayın) · test/fixtures/degersiz-kdv-255-ortak.mjs.
6. iş için: iade edilen malın KDV'si ve Değersiz yazılırken indirilen KDV ayrı ayrı yürütülür; fatura tutarı, iade, Değersiz, başka borç için küçük bir tablo (tam iade, kısmî iade, iade borçtan küçük / büyük). Soru, tabloyla ve günlük işten örnekle yazılır; vergi kuralını kesin bilgi gibi yazmayın, "mali müşavire sorulmalı" diyeceğiniz yeri ayırın.
8. iş için: bugün satır hangi borçtan düştüğünü nerede bilmiyor, bu yüzden hangi günlük işte hangi sayı yanlış çıkıyor? Saklanacak bilgi, eski kayıtların durumu (göç: bilinmeyen ne yapılır), devir ve geri yükleme.`],
  ['sinirlar', `İŞ: 13 — 2.5.7 notlarında "BİLİNEN SINIRLAR" diye duran maddelerin tek tek elenmesi. Kaynaklar (docs/devir/2.5.7-DENETIM/notlar/): 4-p1.md satır 104-133 (maddeler 1, 3, 5–11 ve "Bağımsız gözün 5. bulgusu"; 2 ve 4 numaralıların nerede kapandığını da yazın), 3-p2.md satır 105-119, 2-p3.md satır 181-190, 6-p5.md satır 142-154, 5-p4.md satır 45-47, 1-k1.md satır 85-93. (7-1.11.md başka ajandadır.) Ayrıca docs/2.5.7-DEGISIKLIKLER.md §3 "Bilinen Sınırlar" ve docs/2.5.5-DEGISIKLIKLER.md "BİLİNEN SINIRLAR" satırlarından bu maddelere karşılık gelenler.
plan.md'de önce TABLO: madde (dosya:satır) · günlük işten bir cümle · bugün koşularak görülen sayı · sayı yanlışı mı · ne kadar sık · karar var mı (numara) · işaret (n. iş / YAPILIR / SORULUR / ÇIKSIN). Kural: sayı yanlışı olan ve düzeltmesi başka sayıyı bozmayan → YAPILIR; para / kapama / defter kuralı isteyen → SORULUR; yalnız görünüm ya da hiçbir ofisin yapmayacağı uç → ÇIKSIN önerisi, nedeniyle (karar yine kullanıcınındır).
Zaten 2.5.8'in 1–12. işlerinden birine giren madde yalnız "n. iş" diye işaretlenir, incelenmez. Tablodan sonra yalnız YAPILIR ve SORULUR maddeleri için ortak yönergedeki başlıklarla plan bölümü yazılır. Aynı nedenden gelen maddeler birlikte yazılır.`],
  ['indirim', `İŞ: 21 — taksitte pazarlık indirimi. KARAR S-258-5 = A, ama önce yeniden inceleme (kullanıcı, AYNEN: "a şıkkı olsun ama 2.5.8 de bu konu ve bulgu tekrar incelensin, çözüm yolu tekrar gözden geçirilsin sonra uygunlansın"). İş listesindeki SIRA'nın 1., 2. ve 3. adımı sizindir; uygulama yok.
(1) YENİDEN ÜRETİM: Mevcut Borç kartı, Yeni Borç kartı ve taksitli faturanın kartı; hiç ödenmemiş, biri ödenmiş, biri gecikmiş, elle vadeli taksit; indirimden önce ve sonra tahsilat; indirimin tutarı son taksitten büyük; indirim kalan borcun tamamı. Yollar: Düzenle → Toplam Tutar, taksiti tek tek düzeltme, Otomatik Dağıt, Alacak Yaz (İndirim / İskonto), Borç Yaz'ı düzeltme, fatura Düzenle. Her birinde: taksit tutarları, kartın Kalan'ı, cari bakiyesi, Gecikmiş, ekstre, hatırlatma tutarı.
   Önceki deneme betikleri okunabilir: /tmp/claude-0/s/464153500745/scratchpad/indirim.mjs, ind2.mjs, ekran.mjs.
(2) ÇÖZÜM YOLUNUN GÖZDEN GEÇİRİLMESİ: A şıkkının (Toplam Tutar düşürülünce program sorar: kalan taksitlere eşit böl / son taksitten düş; Mevcut Borç kartında indirim cari borcundan da düşer) her cümlesi için: indirim iki kez düşebilir mi · tutar indirim dışı bir nedenle (yazım yanlışı) de düşürülebilir, o zaman cari ne olmalı · Alacak Yaz ve Otomatik Dağıt ile çelişir mi · S-255-10 = B ve S97 = A duruyor mu · Kasa, KDV, Gelir Tablosu'nda indirimin karşılığı ne · yazılan indirim geri alınabilir mi · devir, Dönem Kilidi, yetki. Daha basit ya da daha doğru bir yol görürseniz karşılaştırmalı yazın.
(3) KULLANICIYA GÖSTERİLECEK ÖRNEK: 12.000 / 6 taksit / biri ödenmiş / 1.200 indirim ile ekranda sırayla ne görür (pencere metinleri dahil), önce ve sonra tablo hâlinde.
   Kararı değiştiren bir şey bulursanız SORU'ya yazın (eski karar + bulgu yan yana). Taksit penceresinin istemci kodu ve sunucu yolları dosya:satır ile yazılır.`],
]
phase('Para işleri')
log('Para işleri: 5 inceleme başlıyor')
const sonuc = await parallel(ISLER.map(([ad, metin]) => () =>
  agent(bas(ad) + metin, { label: ad, phase: 'Para işleri', schema: OZET, agentType: 'destek-ajan', effort: 'high' })))
return sonuc.map((r, i) => r || { ad: ISLER[i][0], hata: 'ajan sonuç vermedi' })
