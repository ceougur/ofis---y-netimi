GERİLEME / KARARA AYKIRI bulgu VAR (1 YÜKSEK, 1 ORTA, 1 DÜŞÜK)

Ölçüm: 4cf9b9fa1 (yeni) ↔ db97a174d (eski) ↔ 2.5.3 ↔ devredilmemiş ikiz. Betikler `/root/destek-ortam/dk-uc/is`, çıktılar `/root/destek-ortam/dk-uc/cikti`. Bütün serilerde Mutabakat yeşil.

## YÜKSEK-1 — payı olmayan ilk kart, şüpheli paylı faturanın önüne geçiyor
Yer: `server/lib/obligation-queue.mjs:417` `cardOrder` (atama :420, çağrı :976).
Aykırı olduğu karar: S-BRLD-2 = A / F-4 = A ("eşit vadede devrin şüpheliye alınmış payı, payı olmayan devreden kalemden önce gelir") ve S-KD3-3 = a ("devirli = devirsiz").

En küçük örnek (P4): 01.12 açık fatura 200 (vade 10.02) · 02.12 kart 1 300 (10.02) · 03.12 kart 2 100 (15.01) · 10.12 şüpheli 300 · devir · 11.01 kart 2'nin taksiti 10.02'ye alınır · 12.01 faturaya bağlı 200 tahsilat. 12.02.2027'de:

| | Gecikmiş | Şüpheli (128) | Bakiye |
|---|---|---|---|
| ikiz | 300 (2 kalem) | 100 | 400 |
| eski | 300 (1) | 100 | 400 |
| **yeni** | **100 (1)** | **300** | 400 |
| 2.5.3 | bağlı tahsilatı 404 ile almaz (faturanın kalemi yok) | – | – |

Bağsız parayla (U3): son adım yerine 12.01 kart 2'den 100, 13.01 bağsız 100. İkiz ve eski: kart 1 kalanı 300, fatura kalanı 100, gecikmiş 1 kalem. Yeni: kart 1 kalanı 200, fatura kalanı 200, 2 kalem. 2.5.3: kart 1 kalanı 200, 2 kalem (o da yanlış).
Neden: kart 2'nin payı, eski vadesi (15.01) yüzünden devirde faturanın payından önce yazılmış. Kart 1 bu yeri taşıyınca faturayı geçiyor; kart 2 tamamen ödenmişken de. Doğru sıra fatura, kart 1, kart 2.
Bilinenlerle ilişkisi: "kart ile devreden fatura aynı güne gelince sıra" ailesinden. Yine de bulgu saydım: eski kod bu örneklerde ikizle aynıydı ve tutar değişiyor (gecikmiş, 120 / 128).
Sıklık: elle kurulan 39 örneğin 24'ünde; hedefli seride 130 müşteride 6 aday (tek tek kök nedeni ayrılmadı; tutar bozulan 1: 70-8, gecikmiş 260 → 210, şüpheli 650 → 700); genel seride 520 müşteride bu sınıftan 0.
Öneri (denenmedi): pay yalnız taksitin vadesi devirdekiyle aynıyken taşınsın; vadesi değişmişse faturanın asıl günü (kalemin notunda ve Açık Faturalar'da var) kartların günüyle karşılaştırılsın.

## ORTA-1 — ikinci yılda cümle yanlış
Yer: `server/lib/devir/open-items.mjs:30-34`. Aykırı olduğu karar: düzeltme (3) ("neden bağlanmadığını yanlış yazıyordu").
Adım: 2026 faturası 1.000 açık · iki yıl devredilir · ikinci devirden önce 03.01.2028'de faturaya bağlı 400 yazılıp silinir · devirden sonra geri yüklenir.
Yeni: "… 31.12.2026 itibarıyla artık açık olmadığı için …". Eski: "silindiği için". İkisi de yanlış: fatura 31.12.2026'da da 31.12.2027'de de 1.000 açık (kalem `devir-2027-kalem-inv:devir-2026-kalem-inv:…` adıyla duruyor). 4 kaydın 4'ünde (satış / alış × hareket / evrak); bağ ve bakiye eskisiyle aynı.
Öneri (denenmedi): sonraki yılın kalemi varsa "artık bu … kapatılamadığı için".

## DÜŞÜK-1 — Devri Yenile'de taksitlenen faturada cümle yanıltıcı
Oturumda taksitliye çevrilen ya da Mevcut Borcu Taksitlendir kartına giren faturada (4 kayıt) aynı cümle çıkıyor; borcun tamamı (1.000) kartta açık. Bu yılın faturasında cümle doğru: "taksitli olduğu (kendi taksit kartıyla kapandığı) için".

## İddialar
1. ÇÜRÜDÜ: kartlar arası sıra ve üçlü çelişmezlik doğru, ama kart 1 ile şüpheli paylı fatura / Borç Yaz arasındaki sıra değişti.
2. ÇÜRÜTÜLEMEDİ: rastlantı eşitliğiyle bozulan sayı bulunmadı (elle 7 örnek, seriler).
3. KISMEN: bağ ve bakiye eskisiyle aynı, bu yılın 8 kaydında cümle aynı; ORTA-1 ve DÜŞÜK-1 hariç.
4. Devredilmemiş dosyada DOĞRU (65 müşteri, bütün alanlar eski = yeni). Tek kartlı ve paysız müşteri ayrıca denenmedi.
5. ÇÜRÜDÜ: YÜKSEK-1.

## Sınıf tablosu (ikizden farklı müşteri sayısı; ikizin kendisi 0)
| Sınıf | Genel 520: 2.5.3 / eski / yeni | Hedefli 130: 2.5.3 / eski / yeni |
|---|---|---|
| Gecikmiş tutar | 174 / 66 / 48 | 23 / 3 / 4 |
| Gecikmiş adet | 198 / 73 / 50 | 29 / 9 / 8 |
| Kart ve taksit kalanı | 253 / 132 / 85 | 53 / 28 / 20 |
| Şüpheli (128) | 29 / 13 / 13 | 25 / 2 / 3 |
| Açık Faturalar | 218 / 30 / 28 | 94 / 15 / 17 |
| Alacak Yaşlandırma | 231 / 106 / 72 | 51 / 7 / 6 |
| Herhangi biri | 385 / 156 / 111 | 112 / 32 / 27 |

Fark genelde iyileştiriyor: ikizle aynı olmaya başlayan sayısı olan müşteri genelde 54, hedeflide 15. Yenide kalan farkların bilinenlere girip girmediği tek tek ayrılmadı.
Genel seride tek aday 52-51: ikiz gecikmiş 10, eski 30, yeni 0; eskide yalnız adet rastlantıyla tutuyordu, gerileme saymadım.

## Testin dişi
K18–K20c'nin hiçbirinde kart 2'nin payı eski vadesi yüzünden faturanınkinden önce yazılmıyor; YÜKSEK-1'deki kod bu yüzden bütün hücrelerden geçiyor (P4 ve U3 eklenmeli). Cümle hücresi yalnız bir yıllık devri sınıyor; ORTA-1 oradan geçiyor.

KULLANICIYA SORULMALI: yok (kararlar yeterli).
SONRAKİ SÜRÜME: devirden önce yazılıp silinmiş Ocak tarihli tahsilat, devirden sonra geri yüklenince hâlâ "silindiği için" yazıyor ve bağlanmıyor (fatura 1.000 açık; eskisiyle aynı; çek bağlanıyor).
KAPSAM DIŞI, ANA OTURUMA (R1): kart 300 (15.01) + kart 200 (10.02), 04.12 tahsilat 100, 05.12 cariye Ödeme 100, şüpheli 150; devirden sonra iki kart dağıtılır. Kart 1 kalanı ikizde ve 2.5.3'te 300, eski ve yenide 250. Bu fark değil, 2.5.4'ün önceki düzeltmeleri getirmiş.
DOĞRULANMADI: yok.
DENENMEYEN: tohum 4 ve 53g (makinede yer beklerken durduruldu); ikinci devir ve Devri Yenile'den sonra kart sayıları; iadeli / küçültülmüş kartla yerleştirme için ayrı örnek; Devri Geri Al'dan sonra geri yükleme (kayıt Silinenler'de kalmıyor, cümle oluşmuyor); saat dilimi; ekran. 2.5.3 ile devredilmiş dosya: 65 müşteride bozulan 0, düzelen 3. 100 müşterilik tohumlarda (3, 50, 51, 52) 200 satırı aşan taksit raporları karşılaştırma dışı.
