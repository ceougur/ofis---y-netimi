GERİLEME / KARARA AYKIRI bulgu VAR: 1 ORTA (yalnız gösterilen Kalan), 3 DÜŞÜK. YÜKSEK yok.

# Dar kontrol — taksit kartı (D5, P1 EKİ, D4, T)
Yeni: t254-birlesik4 (7ad1981a7). Eski: c122ae255; telefon ve B1'in kökeni için ayrıca yayındaki 2.5.3 (son3).
Betikler: /root/destek-ortam/dk-kart/betik (rast, yon, z8, z9, z10, ekran, tel; çözüm: gerileme.py, cozum.py). Çıktılar: /root/destek-ortam/dk-kart/tmp, ekran görüntüleri /root/destek-ortam/dk-kart/ekran.

## Bulgular
### B1 — ORTA (gerileme; kökü fark öncesinde): kilitli iade + Alacak Yaz olan kartta görünen Kalan, borçtan ve taksitlerin toplamından büyük
Karar: KS41-2 = B, KS42-1 = A "kilitli iadede Mevcut Borç kartı küçülmez, görünen Kalan düşer".
Üretim (z8.mjs): satış 900 (01.12.2026), Mevcut Borç kartı 3 × 300 (15.01.2027'den), kilit 31.12, Ocak satışı 300, 25.01'de 300 iade, Alacak Yaz 100, karttan 100, Ocak satışının iptali.
| | borç | Toplam | görünen Kalan | taksitlerin kalanı | sınır |
|---|---|---|---|---|---|
| eski, kilitli | 400 | 500 | 400 | 400 | 400 |
| yeni, kilitli | 400 | 800 | **500** | 400 | 400 |
| yeni, kilitsiz eş | 400 | 500 | 400 | 400 | 400 |
Kart penceresi, cari kartı ve Taksitler listesi 500 gösterir. Sınır kadar (400) ödenince borç 0, kart hâlâ "Kalan 100". Kilit kalkınca düzelir.
İkinci yol yalnız D5'ten: tohum 12, cari 0, h4 (yeni Kalan 700, borç ve sınır 600; eskide 200 / 200).
Para, bakiye, sınır ve taksit satırları doğru.
Kök neden: server/routes/plans.mjs 343 ve 426 (shownTotals): Kalan = Toplam − tahsil − iade; Alacak Yaz'ın kapattığı pay ikisine de girmez. Aynı kusur 2.5.3'te kilitsiz de var (z9.mjs: yalnız Alacak Yaz 100 → Kalan 900, borç 800). Eski kod bu iki yolda kartı fazla kestiği ya da iadeyi son taksite yazdığı için görünmüyordu.
Öneri (denenmedi): Alacak Yaz payı Kalan'dan düşülsün ya da taksitlere tam bölünmüş kartta Kalan kuyruk kalanını (queueRemaining) aşmasın.

### B2 — DÜŞÜK: kilit kalktıktan sonra iade iptal edilince taksit tutarları kilitsiz eşten ve eski koddan ayrılıyor
Tohum 3, cari 9, h3 / h6: yeni 400,00 / 366,66 / 433,34; eski ve kilitsiz 333,33 / 433,33 / 433,34. Toplam, Kalan, Gecikmiş, sınır aynı.

### B3 — DÜŞÜK (iddia 5 tam doğru değil, sonuç daha iyi): '+' olmayan iki yazılış 2.5.3'ten farklı
"90 0532 111 22 33" ve "90 (0532) 111 22 33": 2.5.3 numara bulmaz, yeni 905321112233 bulur. hof-workspace.js turkishPhone. Karar metni "aynı okunur" diyor; geri alınmasını önermem.

### B4 — DÜŞÜK: "+49 (0)1512 3456789" → 49015123456789 (parantezdeki 0 atılmıyor, açılan numara geçersiz). 2.5.3 de yanlış açıyordu (905123456789). hof-workspace.js phoneAfterPlus.

## Baş mimar iddiaları
1. D5: DOĞRU. 100 tahsilat, 20.02: Kalan 500, gecikmiş 200 (eski 500); 1 TL'lik hâl yalnız Ocak satışı da olan caride koşuldu (Z7: iade son taksiti kapatmıyor); 599 / 299 ve 20.01 okuması ayrıca üretilmedi.
2. P1 EKİ: DOĞRU. Rastgele koşuda kilit kalkınca yeni kodun eşten ayrılıp eskinin tuttuğu tek cari B2.
3. Kilitsiz / iadesiz cari: DOĞRU; 10 tohumda kilitsiz dosyalarda eski ↔ yeni fark 0.
4. D4: DOĞRU (B1 dışında). 1.128 form okumasında sınırı aşan öneri, yanlış not / neden, kayıt ↔ pencere farkı, yanlış seçici 0.
5. T: B3 dışında DOĞRU (68 hücre).

## Koşulan
- 10 tohum (3–6 × 12, 11–16 × 14 cari = 132 cari), kilitli + kilitsiz, eski + yeni; Mutabakat Testi hepsinde temiz; eksi Kalan / sınır yok; sınır + 1 kuruş hiçbir kartta kabul edilmedi, sınır kadarı alındı (yeni kodda 376 kart yoklaması, hata 0).
- Kabul / ret farkı 2 caride (12-2, 15-9): yeni kod kilitliyken kartı açık tutuyor, çünkü iade en eski borca gitti (S-KLDK-2 = A'nın sonucu). Bulgu saymadım.
- 8 yönlü senaryo × kilit / kilitsiz / devir: devirli dosyada eski = yeni.
- Raporlar (Taksit Kartları, Geciken, Vadeler, Alacak Yaşlandırma, Cari Bazında Tahsilat) üç caride kartla aynı.
- Ekran: form kart penceresi, ₺ düğmesi ve cari kartından açıldı; 500,01 soruldu; düzeltme formu eski tutarla geldi; sınırı 0 olan kart önerilmedi. Bakılan görüntü: A1-kart, B2-form.

## KULLANICIYA SORULMALI
Yok (B1 gösterim; para kuralı değişmiyor).
## SONRAKİ SÜRÜME
B2, B3, B4; Alacak Yaz'ın kilitsiz kartta da görünen Kalan'ı düşürmemesi (B1'in kökü, 2.5.3'te var).
## DOĞRULANMADI
Kartı Kapat → kilit kalkar → Yeniden Aç sırasında bekleyen payın ortada kalması: kapatma isteğim 409 aldı, senaryo kurulamadı.
## DENENMEYEN
Muhasebe fişleriyle kilitleme (aynı işlevi çağırdığı yalnız kodda okundu: ledger.mjs relockCards); mobil özet; kayıt sayfası ekrandan (yalnız form kodu ve API ile); stok satışı / faturasız stok iadesi; değersiz yazma (istek 409 aldı); satış faturasının düzenlenmesi (yalnız iadenin düzenlenmesi koşuldu); Windows; İstanbul / UTC ayrı koşusu.
