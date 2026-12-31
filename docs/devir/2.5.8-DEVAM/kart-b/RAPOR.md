# 2.5.8 / KART — PARÇA B raporu

Taban d9b022c66 · dal ajan-258-kart-b · yedek claude/ajan-258-kart-b

## 1. SONUÇ
Adım 4b, 5, 6, 7, 8, 9, 10 bitti. **8b (ET-59) BEKLİYOR** (STOK-BANKA tabanda yok): faturaya bağlı kartta indirim de faturanın açığından düşmez, cariden düşer. Parça C'ye dokunulmadı. Göç ve yeni yetki yok.

## 2. Kabul tablosu
| Adım · karar | Örnek (elle) | Sonuç |
|---|---|---|
| 4b ET-46 · S-258-49 | Aralık'ta borcu kalarak kapatılan 12.000'lik kart Ocak'ta açılır, 4 × 3.000'e bölünür, 1.000 alınır | Kalan ve borç 7.000; 12.05 Gecikmiş 4.000; devirsizle aynı |
| 5 iş 9 · S-258-12 | 600'lük kart silinir, 200 alınır, geri yüklenir | kart döner, Kalan 400; borcu gitmişse nedeniyle ret |
| 6 ET-14 · S-258-14, U5 / U6c · S-258-37 | borç silinir, iade yazılır, borç geri yüklenir | Gecikmiş 100 (eskiden 160); U6c 50; U5 taksitler 200 + 200 |
| 7 ET-28 · S-258-14 | çek ekranında ikinci kez sorulan soru | tek soru; Hayır denince çek serbest kalır |
| 8 ET-16 · S-258-8 | iki yıllık müşteriye Yeni Borç kartı | borç bugüne yazılır; ad "Borç Tarihi" |
| 9 iş 21 · S-258-7 | 12.000, 2.000 ödenmiş, 1.200 indirim | Toplam 12.000 · İndirim 1.200 · Kalan ve borç 8.800; 5 × 1.760 ya da son taksit 800; form 1.760 önerir, sınır 8.800; satır silinince eskisi |
| 10 ET-15 · S-258-30 | 2.5.6'nın 600'den 250 ve 150'ye kestiği kartlar | listede iki satır (Geciken 200 ve 100); hiçbir sayı değişmez |

## 3. Değişen dosyalar
Sunucu: `server/routes/plans.mjs`, `accounts.mjs`, `invoices.mjs`, `stock.mjs`, `trash.mjs`, `report-center.mjs`, `server/app.mjs`; `server/lib/obligation-queue.mjs`, `obligation-input.mjs`, `audit-catalog.mjs`, `plan-report.mjs`, `devir/history.mjs`, yeni `trimmed-cards.mjs`. Ekran: `hof-plans.js`, `hof-cheques.js`, `hof-workspace.js`, `admin.js`. İş akışı: yalnız `senaryo-kart-258` satırı (ci.yml, release.yml, package.json).

## 4. Beklentisi değişen testler
- S-258-12: `bulgu-223` (2. tur #4, 3. tur), `kart-kalan-sinir-255` L16, `fixtures/ikiz-257` (kart-sil-geri açığı kalktı).
- S-258-49: `kart-kalan-sinir-255`, `kart-borc-gorunum-257` D5 cümlesi. S-258-8: `duzeltmeler-212`, `devir-d4a9-ileti`, `senaryo-212`. S-258-30: `raporlar-224` rapor listesi.
- Kâhin (dokunulmadı): S-258-12, BM-255-KB-2 kuralını değiştirir; indirim ve Borç Tarihi için kural yok. Kâhin bakımı gerekir.

## 5. Kanıt
@@KANIT@@

## 6. DENENEN / DENENMEYEN / BİLİNEN SINIRLAR
DENENEN: devirli = devirsiz, ikinci yıl devri, Devri Yenile, Devri Geri Al; kapalı kart, şüpheli, avans, iki kart; Alacak Yaz yetkisi olan / olmayan, banka yetkisi olmayan kullanıcı; aynı istek iki kez; 1366 ve 390 ekran.
DENENMEYEN: tam `npm test`, bütün e2e, 100 binlik ölçüm, 5.000'lik mutabakat (ana oturumun); 2.5.5 ile devredilmiş gerçek dosyada indirim; Windows.
BİLİNEN SINIRLAR:
- İndirimden sonra bir ödeme silinirse indirim ilk yazıldığı taksitlerde kalır; Otomatik Dağıt yeniden dağıtır.
- Kapatılmış kart durup yerine yeni kart açılmışsa silinen eski kart geri yüklenmez (borç bir kez taksitlenir); nedeni yazar.
- 10. listede "2.5.7'den önce" ayrımı ilk silme izinden okunur (dosyada geçiş anı yok): 2.5.7'ye geçip hiç silme yapmadan kesilen kart listeye fazladan girebilir. Rakam değişmez.
- "Yeni Borç" seçilince var olan borcun üstüne yazıldığı ayrıca uyarılmaz (bugünkü gibi).

## 7. YENİ BULGU (düzeltilmedi; tabanda da var)
İki taksit kartı olan müşteride yanlış yazılıp silinen iade. 2 Eylül 300 (01.11 ve 01.12, 150'şer), 4 Eylül 300 (06.11 ve 16.12, 150'şer). 6 Eylül'de yanlışlıkla 50 iade yazılır, 7 Eylül'de gerçek 170 iade yazılır, 8 Eylül'de yanlış 50 silinir. 10 Kasım'da **Gecikmiş 220**; 50 hiç yazılmasaydı **170**. Borç ikisinde de 430. Tek kartta fark yok (130 = 130). Neden: iki iade kartı sırayla keser; silinen ilk iadenin 50'si ilk kestiği taksite döner, ikinci iadenin kesim yeri yeniden hesaplanmaz.
Soru (uç durum: iki kart + arada ikinci iade + ilk iadenin silinmesi): A) Silinince sonraki iadeler yeniden kesilsin, Gecikmiş 170 olsun (**öneri**; 6. adımdaki yöntem hazır) · B) Uç durum, böyle kalsın (taksit günü elle düzeltilir) · C) Sonradan başka iade varsa silme sorulsun.

## 8. Kılavuz ve sürüm notu sözleri
- Taksit kartında pazarlık indirimi: kartı açın, İndirim'e basın, tutarı yazın, "Kalan Taksitlere Eşit Böl" ya da "Son Taksitten Düş" seçin. Toplam değişmez; Kalan ve müşterinin borcu düşer. Ayrıca Alacak Yaz girmeyin. Vazgeçerseniz cari kartındaki "Taksit indirimi" satırını silin. (Kılavuzdaki "faturasız indirimde Alacak Yaz" cümlesi, HTML:249, buna göre değişmeli.)
- Yeni Borç kartında Borç Tarihi borcun yazılacağı gündür; boş bırakılırsa bugün.
- Raporlar › Taksit › Kontrol Edilecek Taksit Kartları: eski sürümün küçülttüğü kartlar; taksit gününü siz düzeltirsiniz.
- Yıl sonunda kapattığınız kart yeni yılda Yeniden Aç ile açılır. Silinen taksit kartı, arada para alınmış olsa da geri yüklenir.
