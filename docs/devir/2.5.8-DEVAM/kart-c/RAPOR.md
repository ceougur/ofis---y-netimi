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
- Mahsup ↔ aynı tutarda Alacak Yaz (12 işlem, iade, silme; 8 tohum, 479 müşteri): Gecikmiş düzelen 82, BOZULAN 0; taksit kalanı düzelen 118, bozulan 1 (tohum 10 / 31: müşteri alacaklı, kart 0; listede kalanı 0 bir taksit fazladan durur).
