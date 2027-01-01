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
- Kâhin (dokunulmadı): S-258-12, "borç azsa silinen kart geri yüklenmez" kuralını (§63 Y51-6, BM-255-KB-2) değiştirir; `BILINEN.json`'dan k51-05'in 16 satırı düşer; indirim ve Borç Tarihi için kural yok. Kâhin bakımı gerekir.

## 5. Kanıt
Eski kod = taban kopyası; yalnız yeni testler konarak koşuldu. Yeni kod UTC ve Europe/Istanbul (çıkış 0):
| Test | Eski kod | Yeni kod |
|---|---|---|
| kart-kapali-yeni-yil-258 | kırmızı | 17 / 17 |
| kart-geri-yukleme-258 | 6 geçti, 32 kaldı | 38 / 38 |
| borc-geri-yukle-iade-258 | 6 geçti, 20 kaldı (Gecikmiş 160 ≠ 100; 26 testlik hâli) | 28 / 28 |
| kart-borc-tarihi-258 | 1 geçti, 4 kaldı | 5 / 5 |
| taksit-indirim-258, taksit-indirim-devir-258 | uç yok, kırmızı koşulmadı | 146 / 146, 8 / 8 |
| eski-kart-listesi-258 (veri v2.5.6 ve v2.5.7'nin gerçek koduyla) | rapor yok, kırmızı koşulmadı | 4 / 4 |

- Elle mutasyon 25: 23 yakalandı (ikisi sonradan eklenen hücreyle). Yaşayan 2: "kalanı 0 olan kart da reddedilsin" (5) ve "geri büyüyen pay öbür silinmiş borca taşınmasın" (6). İkincisini kalıcı test görmüyor, rastgele dizi görüyor (borc, tohum 1, #35). SONRAKİ SÜRÜME: iki hücre.
- Rastgele ikiz (işlem geri alındı ↔ hiç yapılmadı; 5. adım sonu ↔ son hâl): borç silme 192 ikiz, Gecikmiş düzelen 15, kart düzelen 21, BOZULAN 0 · borç + stok iadesi 151 ikiz, Gecikmiş 3, kart 10, **BOZULAN 1** (tohum 4 #35; bölüm 7'deki eski hata: borç silme çifti olmadan eski kodda da aynı 280) · hepsi 115 ikiz, 5 ve 8, BOZULAN 0 · kalıcı testin üreticisi 10 tohum, 243 ikiz, BOZULAN 0 · ana oturumun fuzz-ikiz'i 504, 511, 513, 514, 515: BOZULAN 0.
- Bu koşu kendi gerilememi buldu ve düzelttim (a8e191648): borç geri yüklenince ilgisiz karttaki eski iade, arada para alınmışsa başka taksite kayıyordu.
- İndirimli rastgele ikiz (tohum 3 ve 4, 99 ikiz): Kalan borcu hiç aşmadı, borç hep aynı. 15 fark: 11'i aynı dizi Alacak Yaz ile de veriyor; 4'ü indirime özgü (bölüm 7 b).
- Komşular (UTC): 60'tan çok test dosyası, bütün mutabakat ve güvenilirlik testleri yeşil. `ikiz/kos.mjs` tohum 3, 5, 7 × 40 ve `kart-sil-geri` kapsamı: 40 geçti, 0 kaldı.
- Ekran: `senaryo-kart-258` 38 / 38 (kanit.mjs GEÇTİ), `senaryo-212` 24 / 24. Görüntüler 1366 ve 390'da bakıldı.
- Kâhin: `kahin-defter` 187 denetim, 0 fark. `kahin-cari` 78 fark: 17'si önceden kırmızı olan d62; 45'i k50-02 / 03 / 04 (silinen kart borç azalınca dönmez kuralı, §63 Y51-6; S-258-12 ile değişti); 16'sı k51-05'te KAPANAN bilinen sınır (program artık kâhinin beklediğini veriyor). Başka fark yok.
- Muhasebe sürücüsü: UTC, rastgele-2…4 dışında 332 senaryo: sınıfsız fark yalnız önceden kırmızı olan s27, s50, s52, s204a, s232'de ve rastgele-1'de (2 fark; taban kopyası da aynı 2 farkı veriyor). Europe/Istanbul'da yarıda kesildi, sayılmadı.

## 6. DENENEN / DENENMEYEN / BİLİNEN SINIRLAR
DENENEN: devirli = devirsiz, ikinci yıl devri, Devri Yenile, Devri Geri Al; kapalı kart, şüpheli, avans, iki kart; Alacak Yaz yetkisi olan / olmayan, banka yetkisi olmayan kullanıcı; aynı istek iki kez; 1366 ve 390 ekran.
DENENMEYEN: tam `npm test`, bütün e2e, 100 binlik ölçüm, 5.000'lik mutabakat (ana oturumun); 2.5.5 ile devredilmiş gerçek dosyada indirim; Windows.
BİLİNEN SINIRLAR:
- İndirimden sonra bir ödeme silinirse indirim ilk yazıldığı taksitlerde kalır; Otomatik Dağıt yeniden dağıtır.
- Kapatılmış kart durup yerine yeni kart açılmışsa silinen eski kart geri yüklenmez (borç bir kez taksitlenir); nedeni yazar.
- 10. listede "2.5.7'den önce" ayrımı ilk silme izinden okunur (dosyada geçiş anı yok): 2.5.7'ye geçip hiç silme yapmadan kesilen kart listeye fazladan girebilir. Rakam değişmez.
- "Yeni Borç" seçilince var olan borcun üstüne yazıldığı ayrıca uyarılmaz (bugünkü gibi).

## 7. YENİ BULGULAR (düzeltilmedi)
**(a) Yanlış yazılıp silinen iade, arada başka iade varsa taksitin gününü kaydırır (eski sürümde de var).** Müşterinin borcu 710; kart 03.11'de 230, 01.12'de 230, 07.01'de 250. 9 Eylül'de yanlışlıkla 160 iade yazılır, 11 Eylül'de gerçek 180 iade yazılır, sonra yanlış 160 silinir, 60 tahsilat girilir. 10 Aralık'ta **Gecikmiş 280**; 160 hiç yazılmasaydı **220**. Borç ikisinde de 470. Neden: silinen iadenin tutarı kendi kestiği taksite döner, sonraki iadenin kesim yeri yeniden hesaplanmaz.
Uç durum değil: A) Silinince sonraki iadeler yeniden kesilsin, 220 olsun (**öneri**; 6. adımdaki yöntem) · B) Böyle kalsın · C) Silerken program "sonraki iadeleri kontrol edin" diye uyarsın.
**(b) Taksitlere eşit bölünen indirim, yazıldığı günkü açık taksitlere göre bölünür.** İndirim yazılırken borcu yanlışlıkla silinmiş olan ve sonra geri yüklenen müşteride 09.25 taksiti 105 kalır; borç hiç silinmeseydi 106,67 (Gecikmiş 420 ↔ 423,34). Kartın Kalan'ı (440) ve borç aynı. Benzeri: 220'lik karta 30 indirim, ardından 100 iade yazılıp indirim silinince kalan 120'nin son 20'si 21.12 taksitinde durur; indirim hiç yazılmasaydı 02.01'de olurdu (iadenin kesim yeri, (a) ile aynı neden).
Uç durum: A) Uç durum, böyle kalsın; pencerede gördüğü bölüşüm durur (**öneri**) · B) Borç geri yüklenince indirim yeniden bölünsün · C) Otomatik Dağıt ile elle bölünsün, kılavuza yazılsın.
S-258-62 ailesi (iki kart; borç silme öbür kartı küçültür) duruyor, sayısı değişmedi (rastgele dizide 9 #5, 18 #9, 20 #4: eskisi gibi).

## 8. Kılavuz ve sürüm notu sözleri
- Taksit kartında pazarlık indirimi: kartı açın, İndirim'e basın, tutarı yazın, "Kalan Taksitlere Eşit Böl" ya da "Son Taksitten Düş" seçin. Toplam değişmez; Kalan ve müşterinin borcu düşer. Ayrıca Alacak Yaz girmeyin. Vazgeçerseniz cari kartındaki "Taksit indirimi" satırını silin. (Kılavuzdaki "faturasız indirimde Alacak Yaz" cümlesi, HTML:249, buna göre değişmeli.)
- Yeni Borç kartında Borç Tarihi borcun yazılacağı gündür; boş bırakılırsa bugün.
- Raporlar › Taksit › Kontrol Edilecek Taksit Kartları: eski sürümün küçülttüğü kartlar; taksit gününü siz düzeltirsiniz.
- Yıl sonunda kapattığınız kart yeni yılda Yeniden Aç ile açılır. Silinen taksit kartı, arada para alınmış olsa da geri yüklenir.
