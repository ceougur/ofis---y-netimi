# 2.5.8 / KART — PARÇA C raporu (ET-17, S-258-9 = A)

Taban b8af4acbc · dal ajan-258-kart-c · yedek claude/ajan-258-kart-c

## 1. SONUÇ
Mahsup Et artık Mevcut Borç kartının ilk açık taksitinden düşer: tahsilat, Alacak Yaz ve düğmesiz alışla aynı sayılar. Borç ve tam bölünmüş kartın Kalan'ı değişmez; Gecikmiş Borç, Vade Takip, Zil, Geciken Taksitler ve Yaşlandırma birlikte değişir. Göç, ekran kodu ve yeni SQL yok. Taksitli faturanın kendi kartında Mahsup Et kapalı kaldı.

## 2. Kabul tablosu (900 satış; taksitler 200 / 300 / 400: 1 Aralık, 1 Ocak, 1 Şubat; 250'lik alış)
| Örnek | Eski Gecikmiş (5 Aralık / 5 Ocak / 5 Şubat) | Yeni = beklenen |
|---|---|---|
| Mahsup Et 250 | 200 / 500 / 650, taksitler 200 / 300 / 150 | 0 / 250 / 650, taksitler 0 / 250 / 400 |
| Düğmesiz alış · 250 tahsilat · 250 Alacak Yaz | 0 / 250 / 650 | değişmedi |
| Devredilmiş dosya (Mahsup Et Kasım'da ya da 3 Ocak'ta) | 500 (5 Ocak) | 250, devredilmemişle aynı |
| Yıl kilitliyken 8 Ocak'ta Mahsup Et | 20 Ocak'ta 500 | 250 (devredilmiş dosyada aday çıkmaz; düğmesiz alış da 250) |
| v2.5.7'nin gerçek koduyla yazılmış, orada devredilmiş ya da devredilmemiş dosya | 5 Ocak'ta 500 | 250; borç 650, Kalan 650 aynı |
| Önce karttan 200, sonra Mahsup Et 250 | 0 / 300 / 450 | 0 / 50 / 450; Aralık taksitinde Alınan 200 yerinde kalır |
| 500'ü bölünmüş kart (1 Aralık 200, 1 Şubat 300; bölünmemiş 400'ün vadesi 15 Ocak) | 200 / 200 / 650 | 0 / 0 / 650 (20 Ocak'ta 350) |

## 3. Değişen dosyalar
- `server/lib/obligation-queue.mjs`: kartın kırpılan payının Mahsup Et'ten gelen kısmı ayrı ölçülür (coverEvent `short` / `missing`; olaylardan sonraki "ET-17" bölümü) ve `prepay` onu vade sırasıyla ilk açık yerden keser. Önce yazılmış para ve seçilen taksite alınan para yerinde kalır. Bölünmemiş kısım, borcun kendi vadesiyle sıradadır. Mahsup dışındaki kesinti eskisi gibi sondandır.
- Yeni `test/mahsup-ilk-taksit-258.test.mjs`. Komşu ajanların dosyasına dokunulmadı.

## 4. Beklentisi değişen test
`kart-kalan-sinir-255` L28 (**S-258-9 = A**): yarım mahsup 100 / 300 / 200 → 0 / 300 / 300; tam mahsup 300 / 300 / 0 → 0 / 300 / 300. Toplamlar aynı.
KÂHİN: `kahin-cari` taban ile satır satır aynı (499 ✗, hepsi tabanda da var): modelde kart açıldıktan sonra yapılan Mahsup Et hiç yok. Yeni hücre gerekir; §2'nin ilk, üçüncü, altıncı ve yedinci satırı örnektir. `kahin-defter` 187 denetim, 0 fark.

## 5. Kanıt
- Yeni test: 71 / 71 (UTC). Tabanda (ilk 63 hücrelik hâli) 39 kırmızı: "200, 500 ↔ 0, 250".
- Elle mutasyon 12: 9 yakalandı. Yaşayan 3: aynı mahsubu iki kart sayar, kilitli geçişte pay silinmez, eski fazlalık düşülmez. Üçünün de sonucu değiştiren örneği bulunamadı.
- Elle model (her faturanın kendi kartı, mahsup + karttan tahsilat): 6 tohum, 750 Gecikmiş denetimi, fark 0 (taban, tohum 1–3: 375'te 49). Tohum 1 kalıcı testte.
- Mahsup ↔ aynı tutarda Alacak Yaz (12 işlem, iade, silme; 8 tohum, 478 müşteri): Gecikmiş düzelen 82, BOZULAN 0; taksit kalanı düzelen 118, bozulan 1 (tohum 10 / 31: müşteri alacaklı, kart 0; listede kalanı 0 bir taksit fazladan durur).
- Rastgele ikiz (`fuzz-ikiz.mjs` + mahsup, mahsup kaldırma; 19 tohum, 700 müşteri): Kalan düzelen 25, Gecikmiş 4, kart 25; BOZULAN 0 / 1 / 0. Bozulan görünen 803 / 8'de programın sayısı 110'dan 0 / 20 / 20 / 110'a yaklaştı, karşılaştırılan tam bölünmüş ikizi 0 / 0 / 0 / 110'a düzeldi.
- `ikiz/kos.mjs` tohum 3 × 40 ve `kart-sil-geri`: 40 + 40, farklı 0.
- Komşular (UTC): 130 dosya, 2.233 test; 5 kırmızı: biri §4, dördü tabanda da kırmızı (§7 e). 130 dosya ve `kahin-cari` / `kahin-defter` / `ikiz`, son küçük değişiklikten (21d8c8426: mahsup ve paranın yazılış sırası) öncedir; ondan sonra para komşularından 35 dosya, 1.070 test UTC ve Europe/Istanbul'da koştu: kırmızı yalnız tabandaki iki hücre.

- Yineleme (bu klasörde): `node model.mjs <ağaç> <tohum> 25` · `node tek.mjs <ağaç> <tohum 3–10> 60` · `[ONCE=1|KARTSIZ=1] node fuzz-ikiz.mjs <ağaç> <tohum> 40 <işlemler>`.

## 6. DENENEN / DENENMEYEN / BİLİNEN SINIRLAR
DENENEN: avans, şüpheli, Borçta Kalsın, iki kart, borcu belli olmayan kartlar, iki mahsup ve biri kaldırılır, mahsuptan önce / sonra iade, çek ve karşılıksızı, taksit iadesi, dağıt, vade değiştir, kart silinip geri yüklenir, ikinci satış; hepsi devirli ve devirsiz. Vade Takip, Zil, Yaşlandırma, Taksit Kartları, Taksit Vadeleri ve Geciken Taksitler raporları dört yolda aynı.
DENENMEYEN: tam `npm test`, e2e ve ekran görüntüsü (ekran kodu değişmedi), 100 binlik hız ölçümü (ölçülen: mahsuplu kartta kuyruk en çok bir geçiş fazla döner), muhasebe sürücüsü, WhatsApp hatırlatmasının mahsuplu kartta gönderimi, 2.5.5 ile devredilmiş dosya, Devri Yenile, Windows.
BİLİNEN SINIR: bir faturanın iki kartı varsa mahsup ikinci kartın ilk taksitinden düşer (§7 d).

## 7. YENİ BULGULAR (düzeltilmedi; a, b ve c 2.5.7'nin gerçek kodunda da var)
**(a) Kısmen bölünmüş kartta Mahsup Et'in bölünmemiş kısma düşen payı kartın Kalan'ından düşmüyor.** 900 satış, kartın 500'ü taksitte, 250 mahsup: borç 650, kart "Kalan 900" (bu işten sonra 700). Bu kart silinirse "kartların kalanı 900, borcu 650" diye geri de yüklenmiyor. Uç durum değil.
A) Kalan 650 yazsın, pay "Alış" adıyla görünsün (**öneri**; hazır yama `kalan-kismi-mahsup.patch`, yalnız gösterim: tohum 3 ve 7'de yanlış Kalan 15 → 0 ve 14 → 1) · B) Böyle kalsın · C) Kısmen bölünmüş kartta mahsuptan önce uyarsın.
**(b) Mahsuplu karta faturadan iade de yazılınca mahsup "Tahsil Edilen" görünüyor.** 900 satış, 250 mahsup, 300 iade: kartta Toplam 600, Tahsil Edilen 250, Kalan 350; para alınmadı. Kalan, borç ve Gecikmiş doğru. Uç durum değil.
A) 250 "Alış" sütununda yazsın (**öneri**) · B) Böyle kalsın · C) Sütunun altında açıklama yazsın.
**(c) Faturanın yalnız bir kısmı karttaysa mahsup önce kart dışında kalan kısımdan düşüyor.** 900'lük fatura (vade 15 Ocak), kart 500 (1 Aralık 200, 1 Şubat 300), 250 mahsup: 5 Ocak'ta Gecikmiş 200; Alacak Yaz ile 0. Uç durum.
A) Uç durum, böyle kalsın; faturaya bağlı tahsilat da önce kart dışını kapatıyor (**öneri**) · B) Önce vadesi gelen kısımdan, kart taksiti dahil · C) Mahsup penceresinde sorsun.
**(d) Bir faturanın iki kartı:** 900 fatura; 400'lük kart (20 Aralık, 20 Ocak 200'er), 500'lük kart (5 Aralık 200, 1 Şubat 300), 250 mahsup: 5 Ocak'ta Gecikmiş 200 (eskiden 400); Alacak Yaz ile 150. Uç durum.
A) Uç durum, böyle kalsın (**öneri**) · B) İki kartın taksitleri tek sıraya konsun · C) Hangi karttan düşeceği sorulsun.
**(e) Tabanda kırmızı, listede yazmayan dört test** (benden önce de aynı iletiyle): `kart-iki-kismen-258` "ikinci kartından 800 (Fazlasını Avans Yaz)" iki dosyada (20.01 Gecikmiş 300, beklenen 100) · `tyk-kapanis-250` bölünmemiş kısım hücresi (2. taksit ödenen 200, kalan 100; beklenen 300 / 0; S-258-64 bölünmemiş kısmı öne aldığı için, beklenti eski olabilir) · `obligation-input-250` hakem farkı "OZ 001 Stok Taksit". S-258-62 / 64'ün ağacındadır; birleşimden önce bakılmalı.

## 8. Kılavuz ve sürüm notu
Ekranda değişen söz yok. Not: "Taksitlendirdiğiniz borca Mahsup Et yapınca tutar artık ilk açık taksitten düşer; eski mahsuplarda da Gecikmiş Borç buna göre görünür, borç değişmez."
