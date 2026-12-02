# KDV-7 TUR 2 (2.5.2) — tasarım notu: S-KDV7-1 = B

Görev metni: `docs/devir/2.5.2-DEVAM/kdv7t2-istem.txt`. Taban: `t252-kdv7t2-taban` (ca796460 = KDV-7 ucu). Bu not koddan ÖNCE yazıldı (İş 0).

## 1. Karar ve kod karşılığı
KULLANICI KARARI 02.12.2026 14:00 UTC (S-KDV7-1 = B): atlanan (kayıtsız) ay, kendisinden SONRA etkin mahsup fişi olan bir aysa HİÇ adım almaz; azalış onu düşen (ya da
düşecek) fişin ayında görünür.
Kod (`server/routes/tax.mjs` → `vatView` → `runChain`): kayıtsız ayın atlanma koşulu `step.carried >= 0 || droppedAhead(month) >= -step.carried` →
`step.carried >= 0 || sonrasında etkin fiş var`. 'Sonrasında etkin fiş var' = mahsup ön izlemesinin 'Sonraki ay(lar) mahsup edilmiş' ENGELİ ile AYNI koşul
(`active.some(item => item.month > month)`) — kayıtsız ay mahsup edilemiyorsa adım da almaz. B, öneri A'yı KAPSAR (A'nın atladığı her ayda sonrasında fiş vardır), bu yüzden
`fisDropped` / `droppedAhead` ölçüsü (KDV-7 BM kararı (1)) atlama için gereksizleşir; sonucu (o vakada adım yok) AYNEN kalır. Ön izleme, fiş, defter, şema, istemci DEĞİŞMEZ.
Azalış nereye düşer (yeni kod gerekmez — zincirin S4 birikimi `owed` sırası): fiş azalışı düştüyse fişin ayında (A vakası AYNEN); düşmediyse son fişten sonraki ilk zincir
adımında (KDV'li mahsupsuz ay ya da sonrasında fiş olmayan kayıtsız ay — ön izlemenin düşeceği ay). Atlanan aydan sonra hiç fiş yoksa davranış AYNEN (küçük tur 8).

## 2. Nasıl bozulur? → vakalar (önce = taban KDV-7 ucu; sonra = B). KDV %20; Ocak–Haziran mahsuplu (1.000 / 500 / 200 / 500 / 300 / 100) ortak veri `standard`.
| # | Vaka | Önce (taban) | Sonra (B) |
|---|---|---|---|
| V1 | azalış fişten ÖNCE (öneri A vakası; bugün 03.09) | Temmuz 0/0/0; Ağustos 700 = fiş; Eylül 0; Bu Yıl 3.300; Tüm Zamanlar 3.300 | AYNEN |
| V3 | Ağustos fişi (200) kesildi, SONRA Şubat alışı İptal Et (−500) | Temmuz 0/**500**/0; Ağustos 200 + 'Zincirle Uyuşmayan' + 'Mahsup Edilmemiş Ay: Temmuz'; Eylül 0 (ön izleme 500); Temmuz–Ağustos 700; Bu Yıl 3.300; Tüm Zamanlar 3.300 | Temmuz **0/0/0**; Ağustos 200 = fiş, not yok; Eylül 0/**500**/0 = ön izleme + satır 'Önceki Dönem İndirilecek KDV Azalışı (Şubat 2026)' 500; Temmuz–Ağustos 200; Bu Yıl 3.300; Tüm Zamanlar 3.300 |
| V6 | Şubat'ta iki alış (500 + 200); −500 Ağustos fişinden ÖNCE (fiş 700), −200 SONRA | Temmuz **700**; Ağustos 200 + uyuşmazlık notu; Eylül 0 (ön izleme 200); Bu Yıl 3.300 | Temmuz 0; Ağustos **700** = fiş (satır 'Mahsup Fişi ile Bugünkü İndirilecek KDV Farkı (Şubat 2026)' 500 — DÜŞÜK (2) adı, BM (3) AYNEN); Eylül **200** = ön izleme; Bu Yıl 3.300 |
| A2 | iki ardışık kayıtsız ay (Mart, Nisan), Mayıs fişi (200), SONRA Şubat alışı İptal Et | Mart **500**, Nisan 0, Mayıs 200 + uyuşmazlık; Haziran 0 (ön izleme 500); Bu Yıl 2.200 | Mart 0, Nisan 0, Mayıs 200 = fiş; Haziran **500** = ön izleme; Bu Yıl 2.200 |
| K1 | V3 + Dönem Kilidi 31.07 (atlanan ayı kapsar) | V3 'önce' AYNEN | V3 'sonra' AYNEN (kilit KDV hesabına girmez) |
| K2 | V3 + Dönem Kilidi 31.08 (fiş ayını da kapsar) | aynı | aynı; Eylül 500 = ön izleme (Eylül kilit dışında, mahsup edilebilir) |
| T1 | V3'te Ağustos Ters Kaydet → Ağustos yeniden mahsup | geri alınınca Temmuz 500 (sonrasında fiş yok); yeniden fiş 700 → Temmuz 0, Ağustos 700, Eylül 0 | AYNEN (iki kodda aynı) |
| N1 | atlanan aydan sonra hiç fiş yok (Temmuz kayıtsız, Ağustos KDV'li mahsupsuz) | Temmuz 0/500/0 = ön izleme (engelsiz); Ağustos 200 | AYNEN |
| Y1 | yıl dönümü: Ekim / Kasım 2026 mahsup (500 / 400), Aralık kayıtsız, Ocak 2027 fişi 200, SONRA Ekim alışı İptal Et (−500); bugün 03.02.2027 | Aralık **500**; Ocak 200 + uyuşmazlık; Şubat 2027 0 (ön izleme 500); Bu Yıl (2027) **200**; 2026 yılı 1.400; Tüm Zamanlar 1.600 | Aralık 0; Ocak 200 = fiş; Şubat 2027 **500** = ön izleme; Bu Yıl (2027) **700**; 2026 yılı **900** (= 2026 fişleri = mizan 360); Tüm Zamanlar 1.600 (DEĞİŞMEZ) |
| S1 | ayın son günü (bugün 31.08): Temmuz kayıtsız, Ağustos 31.08'de mahsup (200), SONRA Şubat alışı İptal Et | Temmuz **500**; Ağustos 200 + uyuşmazlık; Bu Yıl 3.300; Tüm Zamanlar (31.08'e kadar) **3.300**, 'Düşülecek Ay' notu yok | Temmuz 0; Ağustos 200 = fiş; Bu Yıl 3.300 (Eylül satırları 500); Tüm Zamanlar **2.800** + not 'İndirilecek KDV Azalışı Düşülecek Ay: Eylül 2026: 500,00 TL (Şubat 2026) …' (DÜŞÜK (1) kuralı, BM (2) AYNEN); 01.09: Bu Yıl ve Tüm Zamanlar 3.300, not yok |
| D2 | DÜŞÜK (2) satır adı (Haziran fişinden sonra −500 ve Haziran +300) | Haziran 'Mahsup Fişi ile …' 300, Temmuz 200 | AYNEN (Temmuz KDV'li değil ama sonrasında fiş yok — kayıtsız ay kuralı AYNEN) |

Toplam değişmezi: aynı yılda Bu Yıl ve Tüm Zamanlar DEĞİŞMEZ (V3, V6, A2: 391 − 191). İki vakada aralık sınırı azalışın düştüğü ayı ayırır: Y1 (azalış 2026'dan 2027'ye
geçer — defter de Şubat 2027 mahsubunda düşer; 2026 yılı = 2026 fişleri = mizan 360) ve S1 (Tüm Zamanlar bugünde biter, azalış Eylül'de — KDV-7'nin DÜŞÜK (1) notu söyler).
Bunlar kararın ('azalış onu düşecek fişin ayında') ve KDV-7 BM (2)'nin doğrudan sonucu; yeni para kuralı değil — raporda 'değerlendir' diye yazılır.
Ek gözlem (B'nin metnine uyan, A'dan farklı): kayıtsız ay ile sonraki fiş arasında KDV'li mahsupsuz ay varsa azalış o mahsupsuz ayda düşer (ön izlemesiyle aynı); A'da fiş
azalışı düşmediyse kayıtsız ay adım alıyordu.

## 3. Testler (buradan)
- `test/kdv-ozeti-kayitsiz-atlama-252.test.mjs`: yeni describe'lar — V3 (+ K1, K2, T1; ekran = PDF = Excel), V6, A2 + N1 (iki şirket), Y1, S1. Taban kırmızısı beklenen: V3 Temmuz
  500 ≠ 0, Ağustos uyuşmazlık notu, Eylül 0 ≠ 500; V6 Temmuz 700, Ağustos 200 ≠ 700; A2 Mart 500; Y1 Aralık 500, Bu Yıl 2027 200 ≠ 700; S1 Temmuz 500, Tüm Zamanlar 3.300 ≠ 2.800.
  T1 ve N1 iki kodda yeşil (davranış AYNEN bekçisi).
- `test/kdv-ozeti-rastgele-251.test.mjs` 3. sınıf: üretecin mevcut sayıları değişmeden SONUNA dal — tohumların bir kısmında fişlerden SONRA kalan alışlardan İptal Et (V3; önce iptal
  de olduysa V6). Değişmezler: sonrasında etkin fiş olan kayıtsız ay ADIM ALMAZ (Ödenecek 0, Önceki = Sonraki, azalış satırı yok — devreden yoksa 0 / 0 / 0); her fişli ayda
  rapor = fiş ve 'Zincirle Uyuşmayan' yok; son fişten sonraki ay raporu = ön izlemesi; aralık 391 − 191; rapor Ocak–son fiş = fişler = mizan 360.
- `test/e2e/senaryo-kdv-kayitsiz-atlama-252.mjs`: kısa D adımı (V3, ekrandan Temmuz–Eylül satırları, not yok; ders 57 satır stili).
- Mutantlar: koşulun kaldırılması (A'ya dönüş; hiç atlama yok), 'sonraki fiş' → 'aynı ay', kilit kapsamı, yıl dönümü (yalnız aynı yılın fişi), 'sonraki fiş' → 'hemen sonraki ay',
  geri alınmış fişin sayılması.
