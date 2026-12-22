GERİLEME / KARARA AYKIRI bulgu VAR (YÜKSEK 1, ORTA 1)

Dar kontrol — 2.5.4 D1 (`t254-d1b4..t254-d1m4`, 2843d793f; D1 öncesi 735a6be26). Betikler ve ham çıktı: `/root/destek-ortam/dk-d1/betik`, `/root/destek-ortam/dk-d1/cikti`.

## YÜKSEK-1 — GERİLEME: yıl sonu devri (ve Devri Yenile) bütün şirket için duruyor; D1 öncesi ve yayındaki 2.5.3 aynı veriyi devrediyor
Aykırı olduğu karar: "S-KD3-3 = a: devirli = devirsiz."; ayrıca "S-254-D1 = A: … Devri Yenile'den sonra tam."
Üretim (tek cari, N1): X 900 (11.08.2026, vade 28.12) + Y 600 (26.08, vade 01.03.2027) → 02.12 bağsız tahsilat 500 → 20.12 Şüpheliye Al 1.000 (bakiyenin tamamı) → 03.01.2027 X'e BAĞLI tahsilat 500 (X'in K'deki açığı 400) → 05.01 devir.

| Kod | Sonuç |
|---|---|
| yayındaki 2.5.3 ve D1 öncesi | devir biter; bakiye 500, 128 = 500, 120 = 0 |
| D1 | DURUR: "120 … beklenen 0,00 TL, bulunan alacak yönünde 100,00 TL; 128 … beklenen 500,00 TL, bulunan 600,00 TL; Mutabakat Testi'nin 'Şüpheli Alacak…' maddesi tutmadı"; ileti "bu bir program hatasıdır" der, kullanıcının çıkışı yok |

- Kısmi şüphelide de (N2: 1.000 bakiyenin 500'ü şüpheli): eski biter, yeni durur (128 beklenen 0, bulunan 100). Bağsız para yerine 300'lük alış faturasıyla da (N4). 30 rastgele tohumun ikisinde kendiliğinden çıktı (15 ve 44).
- Durmayan sınır: bağlı tahsilat X'in K'deki açığını (400) aşmazsa devir biter (Q1).
- DEVRİ YENİLE: 2.5.3 ile devredilmiş aynı dosyada D1 öncesi kod yenilemeyi bitirir; D1'de Bitir aynı farkla reddedilir, iş "oturum"da kalır. Raporun yeni cümlesi kullanıcıyı tam bu yola gönderiyor.
Neden: eskiden tümü şüpheli faturanın kalemi yoktu, Ocak'taki bağ arşiv başvurusuna dönüyor, para bağsız gibi bütün şüpheliden düşüyordu. Artık bağ kaleme yöneliyor (`server/lib/devir/plan.mjs:351`) ve `joinInvoiceShares` (`server/lib/obligation-queue.mjs`) payı faturaya kattığından yalnız X'in 400'ü şüpheliden düşüyor, artan 100 düşmüyor.
En küçük düzeltme önerisi: devirden önce yazılmış bağlı tahsilatın, faturanın K açığını (kalem + pay) aşan kısmı yeni yılda bağsız sayılsın (canlı dosyanın devir anındaki sonucu: 128 = 500). N1, N2, N4 ve Yenile'li hâli teste girsin.

## ORTA-1 — Vadeli Borç Yaz ile faturası birlikte şüpheli olan caride fatura, kapandığı hâlde açık görünüyor
Aykırı olduğu karar: "S-KD3-3 = a: devirli = devirsiz."
Üretim (P3): fatura 500 (18.08.2026, 300'ü peşin, vade 01.10) + Borç Yaz 900 (08.06.2026, Vade Tarihi 01.02.2027) → hepsi şüpheli (1.100) → devir → 12.01.2027 bağsız tahsilat 700.

| | Açık Faturalar / Kapatılacak Fatura | Yaşlandırma 'Faturasız' |
|---|---|---|
| devirsiz | boş | 400 |
| D1 | faturada 200 kalan | 200 |
| D1 öncesi | boş | 200 |

Peşinsiz ve 100 iadeli değişkede (P2) sapma 400. Bakiye, 120 ve 128 aynı. Şüpheliden Çıkar'dan sonra Vade Takip borcu 01.10.2026 yerine 27.03.2026'dan gösteriyor (tohum 18).
Neden: `server/lib/devir/plan.mjs:260` faturasız paya kalemin vadesini değil hareket gününü yazar; o pay yeni yılda faturanın önüne geçer. Satır D1'den eskidir; D1 faturayı listeye aldığı için yanlış artık görünür. Öneri: borç sırası faturasız payın asıl vadesini de okusun (yaşlandırmanın hareket günü kuralı aynen).

## BAŞ MİMAR YORUMLARI
1. Doğru: tümü şüphelide kalem 0,00, pay satırı fatura kimliğini taşıyor (tohum 18'in veri tabanı satırları).
2. EKSİK: YÜKSEK-1 ve ORTA-1'de devirsizden ayrılıyor; alış faturası ya da bu iki durum olmayan carilerde fark çıkmadı.
3. Doğru: 0,00'lık satır cari kartı, ekstre (PDF / Excel), Tüm Cari Hareketleri, Cari Listesi, dışa aktarma ve Devir Raporu sayılarında yok; yalnız şüphelisi olan caride toplam borç 6.000 (şişmiyor).
4. Doğru: kapanmış kaleme Mahsup Et 409.
5. Ekran yanıtındaki cümle doğru (2.5.3 → Devri Yenile, 2.5.2 → Arşivi Aç). PDF / Excel'deki hâline ve şüphelisiz dosyanın yanıtının bayt eşitliğine bakılmadı.
6. Payın yer değiştirmesi ayrıca denenmedi. 2.5.3 dosyasında yenileme 3 tohumda bitti, N1'de duruyor (YÜKSEK-1).
7. Doğru: 6 tohumda ikinci devir bitti, Mutabakat yeşil; kalan farklar yalnız alış faturası olan carilerde.

2.5.2 / 2.5.3'ün devrettiği dosya açılır açılmaz (3'er tohum, 6'şar cari): D1 öncesi kodla aynı sayılar, tek fark cümle.
Düzelen: 30 tohumun 8'inde D1 öncesi kodun durdurduğu devir artık bitiyor.

## KULLANICIYA SORULMALI
Yok. YÜKSEK-1'de beklenen sayı canlı dosyanın devir anındaki sonucudur (128 = 500); düzeltme bundan ayrılacaksa ders 43 gereği sorulmalı.

## SONRAKİ SÜRÜME
- Devirsiz dosyada N1'in verisi 31.12 kilitlenince Mutabakat Testi kırmızı (120 = −100, 128 = 600); D1 öncesi kodda da aynı.
- Açık alış faturası olan caride devir satış faturasını alışla netleşmiş yazıyor (M5: devirsiz 400, devirli 100; şüphelisiz, iki kodda da aynı).
- 2.5.2 dosyasındaki cümle faturasız payı da "faturaları" diye sayıyor (tohum 5, C5: 400 TL Borç Yaz payı).
- K'de iki kodda da duran devirler (tohum 1 ve 20).

## DOĞRULANMADI
Yok.

## DENENMEYEN
5.000 carili hız (e); ekran görüntüsü ve tarayıcıda gezinti; mobil özet, WhatsApp ekstresi, arama; faturanın iptali; "Sadece Bakiye" seçeneği; TZ=UTC / Istanbul ayrımı; Şüpheli Alacaklar'a çek / senet; tam `npm test` ve farktaki testler (ana oturumda).
