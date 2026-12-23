BİLGİ KAYBI / SAYI DEĞİŞİMİ VAR

DOKUNMADAN KAYDET — 'para' payı (Cari, Taksitler, Çek / Senet, Banka, POS, Stok, Maliyet, Kasa, İşlem Geçmişi). Taban 73e39e5de. Hiçbir bulgu yeni değil: hepsi yayımlanmış 2.5.3'te de yeniden üretildi
(aynı senaryo, 2.5.3'ün kendi kodu). Program değiştirilmedi. Bugün 08.10.2026 (sahte saat). Mutabakat Testi bütün koşularda temiz: bulguların hiçbirini o denetim göstermez.

## Bulgular

### B1 — YÜKSEK · Stok: birim fiyat iki haneye yuvarlanıp geri yazılıyor (2.5.3'te de var)
- Pencereler: Çıkışı / Girişi Düzelt, Ürünü Düzenle. Program birim fiyatı 4 haneyle saklar (`server/routes/stock.mjs:60-64`), pencere 2 haneyle açar (`client/assets/hof-stock.js:379`; ürün kartında 236 ve 238).
- Veresiye satış 13.08.2026, 2.000 Adet × 0,0745: Kaydet → `stock_moves.unit_price` 0,0745 → 0,07, `stock_moves.amount` ve `account_entries.amount` 149,00 → 140,00; müşterinin bakiyesi ve gecikmişi 149,00 → 140,00.
- Açık hesap alım 11.08.2026, 4.000 × 0,0375: tedarikçiye borç 150,00 → 160,00.
- Peşin satış 12.08.2026, 1.000 × 0,0725: Kasa 72,50 → 70,00 (`fin_events.amount_minor` 7250 → 7000).
- Ürünü Düzenle: Alış 0,0375 → 0,04, Satış 0,0745 → 0,07; 1.000 Adet'in stok değeri 37,50 → 40,00.
- En sık yol: KDV Dahil alış faturası (14.08.2026, 30 × 100,00, KDV %20) ürünün Alış Fiyatı'nı 83,3333 yazar (`stock.mjs:811`); yalnız ürünün adını düzeltmek bile 83,33 yapar, stok değeri 2.500,00 → 2.499,90.
- En küçük düzeltme: üç kutu Fatura formundaki gibi 4 haneli yazılsın (`hof-invoices.js:134` priceText). Dayanak: fatura tarafında dört ondalık zaten kabul ediliyor (GECMIS-KARARLAR.md:1290 "en çok dört/üç ondalık").
- Not (düzenleme değil): + Çıkış formu da Satış Fiyatı'nı aynı kutuyla 2 haneli önerir; aynı düzeltme onu da kapatır (denenmedi, kod okuması).

### B2 — ORTA · Tahsilat düzelt: satışın POS'u pasifse satış başka POS'a taşınıyor (2.5.3'te de var)
- Tahsilat 480,20 TL, 02.10.2026, Eski POS (oran %3, 3 taksit, valör 40 gün); Eski POS pasife alınır, geriye tek etkin POS kalır. Dokunmadan Kaydet → satış etkin POS'a, tek çekime geçer.
- `account_entries.fin_ref`, `fin_events.bank_ref / pos_id` değişir; eski `pos_sales` ve üç `pos_items` iptal, yenisi yazılır. Eski POS'un bekleyeni 875,80 → 395,60, öbür POS'unki 610,00 → 1.090,20; bekleyen net toplam
  1.433,81 → 1.441,74; takvimdeki geçiş günü 02.11.2026 → 15.10.2026.
- İki ya da daha çok etkin POS varsa kutu "POS Seçin" boş açılır, kayıt "POS alanı boş bırakılamaz" diye durur: açıklama bile düzeltilemez.
- Neden: `client/assets/hof-bank-pos.js:815-823` pasif POS için `legacyPos` bekliyor, çağıran (912) göndermiyor; tek POS varsa 818 onu seçiyor; taksit de o POS'un ilk oranına düşüyor.
- Düzeltme: düzeltmede satışın kendi POS'u ve taksiti seçenek olarak kalsın, kayıttaki posId gönderilsin. Sunucu bunu zaten kabul ediyor: tutar / tarih değişmediyse satır kendi POS'unda kalır (`server/lib/bank/pos.mjs:438`; kod okuması).
- Aynı seçici karttan tahsilat, stok ve fatura formlarında da kullanılıyor; pasif POS oralarda ayrıca denenmedi.

### B3 — ORTA · Cariyi Düzenle: Taksit görme yetkisi olmayan kullanıcı carinin grubunu siliyor (2.5.3'te de var)
- Muhasebe rolünden Taksit yetkileri kaldırılmış kullanıcı; cari, Cari listesi açılmadan doğrudan açılır. Kaydet → `accounts.group_id` ve `subgroup_id` dolu → boş; grubun cari sayısı 1 → 0.
- Doğrudan açma programın kendi işleviyle denendi (`HOF.accounts.open`); stok kartı, Kasa, Anlık Durum ve İşlem Geçmişi de onu çağırır (kod okuması). Cari listesinden açılınca grup korunur (denendi).
- Neden: `client/assets/hof-accounts.js:783-790` gruplar okunamayınca (403 ya da ağ hatası) boş liste döner; form boş grupla açılıp boş gönderir. Koda göre bağlantı hatasında yönetici de aynı sonucu alır (denenmedi).
- Düzeltme: liste okunamazsa carinin kendi grubu seçenek olarak konur ya da grup alanları hiç gönderilmez.

### B4 — ORTA · Verilen senet: Ödeme Hesabı (Öneri) kendiliğinden doluyor / değişiyor (2.5.3'te de var)
- "Önerilmez" kayıtlı senet (118,15; vade 11.12.2026): `cheques.bank_account_id` boş → Ziraat. Önerilen hesabı pasif senet (360,40; vade 09.12.2026): Akbank KMH → Ziraat.
- Bakiye değişmez; ödeme formunda gelecek hesap ve hesabın açık evrak sayısı değişir.
- Neden: `client/assets/hof-bank.js:3235` senette ön seçimi kapatmıyor, 2954 varsayılan hesabı koyuyor; pasif hesap seçeneklerde yok (`server/lib/bank/accounts.mjs` choices yalnız etkin hesapları döner).
- Karar: 2.2.0-IS-LISTESI.md:33 "Senet Kullan işaretli hesaplar verilen senedin ödeme hesabı önerisi"; öneri zorunlu değil. Düzeltme bununla çelişmez: yeni senette öneri kalır, düzenlemede kayıttaki değer (boş dahil) gösterilir.

### B5 — ORTA · İşlemi Düzelt: ayarlardan kaldırılmış masraf türü EFT'ye dönüyor, defter hesabı değişiyor (2.5.3'te de var)
- Masraf 63,15 TL, 29.08.2026, tür "Kiralık Kasa" (653); tür Banka Ayarları'ndan kaldırılır. Düzelt ve Kaydet → yeni işlem EFT, gider 60,14 + BSMV 3,01 satırları 653 yerine 770'te.
- Neden: `server/lib/bank/movements.mjs:235, 242, 302` türü adından bulur, bulamazsa boş döner; `client/assets/hof-bank.js:1983` boşta EFT'yi seçer. Tür yeniden adlandırılınca da aynı eşleşme kopar (kod okuması, denenmedi).
- Düzeltme: tanınmayan tür kendi adı ve hesabıyla seçenek olarak kalsın; sunucu değişmeyen türü eski hesabıyla kabul etsin. Karar (BANKA-MODULU-PLAN.md:1941 "Hesabı masraf türü belirler") ile uyumlu.

### B6 — ORTA · İadeyi Düzelt (stok, açık hesap): taksit planı yeniden bölünüyor (2.5.3'te de var) — KULLANICIYA SORULMALI
- Veresiye 900 (15.08), Mevcut Borç kartı 3 × 300 (16.09 / 16.10 / 16.11), iade 300 (29.08) 16.10 taksitini kaldırır; 18.09'da 150 tahsilat. İade penceresi dokunmadan kaydedilir.
- Taksitler 16.09 300 · 16.11 300 → 16.09 300 · 16.10 150 · 16.11 150. Bakiye ve kart toplamı aynı; bu ay vadesi gelen 0 → 150. İadeden sonra tahsilat yoksa fark yok (denendi).
- Neden: `server/routes/stock.mjs:588-589` her düzeltmede eski kesimi geri alıp o günkü duruma göre yeniden kesiyor.
- Eski karar: C7B-FATURA-TASARIM.md:868-873 (§20.4) "iadenin eski etkileri geri alındıktan SONRA … kayıtlı taksitlere geri büyür; yeni iade yazılınca karar (4) ile yeniden kesilir"; §20.5 stok iadesi için aynı düzen.
  KARARLA ÇELİŞİYOR — KULLANICIYA SORULMALI:
  - A (öneri): miktar, fiyat, tarih ve cari değişmediyse taksitlere dokunulmaz (örnekte 16.09 300 · 16.11 300 kalır); değiştiyse bugünkü kural aynen.
  - B: bugünkü gibi kalsın, BİLİNEN SINIR yazılsın (örnekte 16.10 150 · 16.11 150).

### DÜŞÜK (hepsi 2.5.3'te de var)
- D1 Açılış stoku Girişi Düzelt: `stock_moves.amount` 0 → 480 (6 × 80), ürün kartında "Toplam Giriş" 1.619,68 → 2.099,68. Miktar, stok değeri ve defter aynı. Açılış 0 yazılıyor (`stock.mjs:260`), düzeltme miktar × fiyat (384).
- D2 Banka Ayarları: Varsayılan Tahsilat Hesabı / Varsayılan POS pasifse listede yok; başka ayar kaydedilince ikisi de boşalır, hesap yeniden etkinleşse de geri gelmez (`hof-bank.js:663-670`).
- D3 POS İadesi satırı Cari › Düzenle'de "Kredi Kartı ile ödeme" gibi açılıyor (`hof-accounts.js:1300, 1305`): iki kredi kartı varken kart zorunlu, seçilince sunucu 400 veriyor. Kayıt bozulmaz ama açıklaması düzeltilemez.
- D4 Pasif hesaba yazılmış havale ve pasif Çek Hesabı'ndan verilmiş çek: kutu başka hesapla ya da boş açılır, kayıt durur. `hof-bank.js:2952`'deki yorum tersini söylüyor: "Satırın hesabı artık seçilemiyorsa (pasif) seçenek
  olarak kalır: değiştirilmeden kaydedilebilsin" — seçici pasif hesabı hiç almadığı için çalışmıyor. B4 ile aynı kök.
- D5 Kapalı taksit kartına sayılmış senette "Taksite Say" boş görünür; kayıttaki bağ korunur, yalnız görünüm.
- D6 Ülke'si boş cari kaydedilince "Türkiye" yazılır (`hof-accounts.js:842`). Fatura boşu zaten Türkiye sayıyor (`invoices.mjs:1886`), sayı değişmez.

## Pencereler
Her pencere iki kez kaydedildi (yetki adımları ve Komisyon Oranları bir kez).

| Pencere | Denenen durumlar | Kutu ↔ kayıt | Fark | Sonuç |
|---|---|---|---|---|
| Cariyi Düzenle | bütün alanlar dolu şirket (iki telefon, vergi no, IBAN, Vade Günü, grup, kayıt bağı); pasif tedarikçi (T.C. no); Ülke boş | D6 | D6 | D6 |
| Borç / Alacak / Açılış | vade ve beklenen ödeme tarihi dolu | aynı | yok | temiz |
| Tahsilat | nakit + kapanmış faturaya bağlı; havale; hesapsız eski; pasif hesap; POS 3 ve 6 taksit; oranı değişmiş POS; pasif POS; şüpheli carisi | B2, D4 | B2 | B2, D4 |
| Ödeme | kredi kartı, havale, Kredi Kartına İade, İade Geri Ödemesi, POS İadesi | D3 | yok | D3 |
| Kartı Düzenle | kısmen ödenmiş (bilgileri carininkinden farklı), kapalı kart, fatura kartı | aynı | yok | temiz |
| Taksiti düzelt; karttan tahsilat / ödeme; grup adları | seçili taksit, havale, POS 3 taksit, nakit iade, POS iadesi | aynı | yok | temiz |
| Alınan çek / senet | faturaya bağlı, taksite sayılmış, carisiz, ciro, tahsilde, tahsil edilmiş, karşılıksız, kartı kapalı | D5 | yok | D5 |
| Verilen çek / senet | ikinci hesaptan, faturaya bağlı, ödenmiş, önerisiz senet, pasif hesap | B4, D4 | B4 | B4, D4 |
| Hesap / Kredi Kartı Düzenle | ticari, KMH, vadeli, kredi, iki kart | aynı | yok | temiz |
| Açılışı Düzelt | artı, KMH'de eksi, kart borcu | aynı | tutar, gün, bakiye aynı | temiz |
| İşlemi Düzelt | BSMV'li / KDV'li / vergisiz masraf, faiz geliri ve gideri, diğer gelir / gider, kart borcu, kredi geri ödemesi, ücretli transfer, kaldırılmış masraf türü | B5 | B5 | B5 |
| Açıklamayı Düzelt, POS'u Düzenle, Komisyon Oranları | standarttan farklı iki POS | aynı | yok | temiz |
| Banka Ayarları | 23 ayar standarttan farklı; varsayılan hesap ve POS pasif | D2 | D2 | D2 |
| Ürünü / Hizmeti Düzenle | bütün alanlar; 4 haneli fiyat | B1 | B1 | B1 |
| Girişi / Çıkışı / İadeyi Düzelt | havale, kredi kartı, açık hesap, POS, müşteri ve tedarikçi iadesi, fiyatsız, açılış, 4 haneli fiyat, kart kesen iade | B1 | B1, B6, D1 | B1, B6, D1 |
| Kasa | ödeme, tahsilat, transfer, açılış | aynı | yok | temiz |
| Not, Telefon, Haciz; Maliyet Hesap Kartı | dolu kayıt | aynı (maliyette kutu ↔ kayıt denetlenmedi) | yok | temiz |
| Yetkisi az kullanıcı | Fatura, Banka, Cari, Taksit, stok satışı yetkisi kaldırılmış muhasebe; avukat; personelin kendi havale ve POS tahsilatı | B3 | B3 | B3 |

## İzinler
- `dokunmadan-ortak` izin listesi hiç kullanılmadı.
- Tek süzgeç: `settings` içindeki `stock.alertNotified.<kullanıcı>` satırı (kritik stok uyarısının "bugün gösterildi" izi) karşılaştırma dışı; arka planda yazılıyor, pencereyle ilgisi yok. settings'in öbür satırları denetlenir.
- İşlemi Düzelt ve Açılışı Düzelt bilerek ters kayıt + yeni kayıt yazar: satır farkı yerine yeni işlemin formu, fiş satırları, faturası, günü ve bakiyeler karşılaştırılır.
- Komisyon Oranları aynı güne ikinci kez kaydedilemez (`pos-rate-exists`, "oran kaydı yerinde değiştirilmez"): tek tur.

## Bakılan kararlar
GECMIS-KARARLAR, docs ve docs/devir altındaki iş listeleri, docs/erp, BANKA-MODULU-PLAN ve kod yorumları sözcükle arandı (baştan sona okunmadı). Bulunanlar ilgili bulguda. B2, B3, D2 ve D6 için bu davranışı isteyen karar
bulunmadı. Aynı yönde: test/birlesik-tur4-degisiklik-yok-250.test.mjs (2.5.0) taksit, taksit kartı ve stok kartında "değişiklik yoksa hiçbir şey yazılmaz" kuralını sunucuda tutuyor.

## DENENMEYEN
- Pasif POS'un karttan tahsilat, stok ve fatura formundaki hâli; tek kredi kartı varken POS İadesi satırını düzeltmek.
- Kredi kullanımı işleminin Düzelt'i (yalnız Açıklamayı Düzelt'i denendi); planlı işlem Gerçekleştir; Otomatik Dağıt.
- Şüpheli carisinin Cariyi Düzenle penceresi; risk sınırı (formda böyle bir alan görülmedi).
- Dönem Kilidi'ndeki kayıtlar, devirli dosya, döviz hesabı, iki şirket, Windows.
- Düzeltme önerilerinin hiçbiri kodlanıp denenmedi.

## SONRAKİ SÜRÜME
- D5 ve D6 (sayıya etkisi yok). Çekte "Taksite Say" kutusunu "Hayır" yapmak kaydı değiştirmiyor (`hof-cheques.js`, boş planId gönderilmiyor): dokunmadan kaydet konusu değil, kod okuması, denenmedi.
- Senaryo ci.yml ve package.json'a eklenmedi (görev gereği). Bulgular düzelene kadar kırmızıdır; kapıya düzeltmelerle birlikte girmeli.

## Senaryonun son koşusu
- Komut: `node test/e2e/senaryo-dokunmadan-para.mjs` (Linux, Node, Chromium; tam koşu, iki tur). Sonuç: 1090 geçti, 72 kaldı, 735 sn, çıkış 1. Mutabakat Testi temiz, sayfa hatası yok, beklenmeyen hata 0.
- 72 kırmızının dağılımı: B1 20 · B2 8 · B3 3 · B4 8 · B5 3 · B6 2 · D1 2 · D2 3 · D3 10 · D4 8 · D5 2 · D6 3. Bunların dışında kırmızı yok.
- Önceki tam koşu 1083 / 79 idi: fazladan 7 kırmızı kritik stok uyarısının iziydi (yukarıdaki süzgeç).
- 2.5.3 karşılaştırması adım adım koşuldu (DEPO=/root/destek-ortam/ana-yk/son3); yalnız bulgu veren adımlar.
- Süre 900 sn sınırına yakın; yüklü makinede takılabilir. Kapıya eklenirken sınır en az 1.200 sn olmalı ya da adımlar YALNIZ ile ikiye bölünmeli.
- Liste testi (`node --test test/duzenleme-pencereleri.test.mjs`): 7 testten 6'sı geçti. Kalan test öbür iki payın listeleri boş olduğu için kırmızı; bu payın sekiz dosyasındaki 26 çağrının hepsi listede.
- Ham çıktı: /root/destek-ortam/dokunmadan-para/tam3.txt, görüntüler ekran-tam3/ (kapsayıcıda; depoya konmadı).
