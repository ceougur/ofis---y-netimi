# RAPOR — D3 degersiz (2.5.8): iş 8, ET-65, iş 6, 7-1.11/4–6, ET-20 — TASLAK

SÜREN KOŞU: komşu testler (297 dosya), kâhin adımları, e2e.

## 1. SONUÇ
Beş adım da kodlandı, her biri kendi testiyle. Taban 23d041078.
| Adım | Commit | Test |
|---|---|---|
| 1 iş 8 (göç 72) | 67edb5189 (+ a73469f7a) | degersiz-borc-dokumu-258, goc72-258 |
| 2 ET-65 (S-258-50 = A) | fa6fb9198 | degersiz-kendi-faturasi-258 |
| 3 iş 6 (S-258-27 = A) | 136305f46 + e751e7539 | degersiz-iade-258 |
| 4 7-1.11/4 | 58b2a8445 | degersiz-kdv-gecmis-257 (yeni hücre) |
| 5 7-1.11/6, ET-20 (S-258-28 = A) | e3ad6198e | degersiz-pay-nedeni-258 |

## 2. Kabul tablosu
| Örnek | Önce | Şimdi |
|---|---|---|
| A 1.200 + B 1.100, B'nin şüphelisi değersiz, A'nınki çıkarıldı | A 100, B 1.100, Gecikmiş 100 | A 1.200, B 0, Gecikmiş / hatırlatma / WhatsApp / Yaşlandırma 1.200 |
| 1.200 değersiz fatura + 5.000 başka borç, 600 iade | kabul, bakiye 4.400 | 409 + üç adım; yol yürüyünce bakiye 5.000, pay 100 |
| Aynı fatura: iptal / silme / Düzenle 1.200→600 / taksitli iade / cari değiştirme | kabul | 409 |
| 600'ü değersiz, iade 300 / 600 | 5.300 / 5.000 | aynı (serbest) |
| Kutulu 6.000 + kutusuz 3.000, ilk satır silindi, 8.500 | pay 1.000 | 1.227,27 |
| Arşiv okunamazken KDV paylı satırı geri yükle | geri geliyordu | 409, nedeni; paysız satır ve ilgisiz cari gelir |
| Şüpheliden sonra girilen vadesi erken 5.000, 11.500 değersiz | pay 1.045,45 | pay yok, kendi cümlesi; borç silinince 1.500 |
| Kayıt silinip yeniden alınmış, 6.000 | pay 583,33 | "83,33 TL'si … , 500,00 TL'si … numaralı faturadan" |
| 2.5.7'nin dosyası (canlı, devredilmiş, yedekten dönen) | – | hiçbir satır dolmaz, hiçbir sayı oynamaz |

## 3. Değişen dosyalar
server/lib: migrations, obligation-queue (closeWriteOff, debtHomeOf), obligation-input (writeOffs), devir/history (isteğe bağlı `w`), bank/doubtful (contextOf, writeOffInvoiceGuard), bank/doubtful-vat (döküm, writtenOn, lateDebtIn, missing). server/routes: accounts, doubtful. `server/routes/invoices.mjs`: yalnız writeOffGuardOf + dört çağrı satırı + doubtfulHoldingsOf'un `pins`'i (ana oturumla ortak dosya). invoice-advance, plans, istemci dosyaları DEĞİŞMEDİ.

## 4. Beklentisi değişen testler
- S-258-27: supheli-degersiz-iptal-iade-m2t2 (2 hücre), -m2t3 (2), -m2t4 (1), -m2t5 (2): "başka borç varsa kabul" yerine 409; eski ölçüm, faturası kapanmış ikinci kurulumla korunur.
- İş 8: degersiz-kdv-gecmis-257 (yalnız bu kodun satırları), degersiz-kdv-payi-devir-255 ("Kayıtları Kapanmış" 0 → 1.000).
- Göç numarası 71 → 72: on göç / zincir testi.

## 5. Eski kodda kırmızı / mutasyon / rastgele
Taban kopyası, beklenen nedenle kırmızı: borc-dokumu 2 ve goc72 1 (sütun yok) · kendi-faturasi 2 / 2 (A 100, B 1.100) · iade 4 / 4 (200, bakiye 4.400) · pay-nedeni 2 / 3 (1.045,45; not boş; üçüncü hücre iki kodda da doğru) · gecmis-257 4 (yeni arşiv hücresi dahil).
Mutasyon: 16'da 15 yakalandı. Yaşayan (geç borcun sıradaki yeri) ölü koddu, koddan çıkarıldı.
Rastgele (`test/fixtures/degersiz-rastgele-258.mjs`; silme, geri yükleme, iade, iptal, stoktan iade, çek, karttan, bağlı tahsilat):
| Tohum (her biri ≥ 975 işlem) | Ölçü | Taban | Yeni |
|---|---|---|---|
| 101, 202, 303 (3.054 işlem) | modelden ayrılan müşteri | 51 / 234 | 0 / 234 |
| 101, 202, 303 | yanlış kabul edilen iade / iptal | 24 / 133 | 0 / 140 (30'u durdu) |
| 404, 505, 606 (3.032 işlem) | modelden ayrılan | 73 / 226 | 0 / 229 |
| 404, 505, 606 | yanlış kabul | 17 / 114 | 0 / 119 (21'i durdu) |
DÜZELEN 124 müşteri + 41 işlem, BOZULAN 0; ikiz farkı (sil = hiç yazılmamış) iki kodda da 0 (52–57 çift). Geri alınan işlem dururken Değersiz yazılan dizilerde (38) fark yalnız tabanda da olanlar.
Modelin dökümü programın sakladığıdır (dökümün doğruluğu ayrı ölçüldü: is8-rast ve borc-dokumu).

## 6. DENENEN / DENENMEYEN / BİLİNEN SINIRLAR
BİLİNEN SINIRLAR:
- 2.5.8'den önce kutusuz yazılmış satırın faturası bilinmez: iade eskisi gibi alınır, kalanlar eskisi gibi.
- Payın hangi faturadan geldiği ayrılamadığı için sustuğu satırda döküm de boş kalır: borç eski sırayla kapanır.
- Son devirden ESKİ yılın Değersiz satırında iade eskisi gibi alınır (satır artık silinemez; en erken 2028).
- Döküm yazıldığı ANIN borcudur: satırdan önce girilmiş bir tahsilat ya da iade sonradan silinirse satır o günkü faturasında durur.
- 4-p1.1 (S-258-29 = A) ve davalık sınıf S-255-36'ya dokunulmadı.
DENENEN: iki kişi aynı anda (iade, değersiz) · devir ve ikinci devir · yıl kilidi · sil / geri yükle · tahsilat başka faturaya bağlı · taksitli, Mevcut Borç kartı, Borç Yaz, alışla netleşme · ekran 1366×768 ve 390×844 (görüntülere bakıldı: cari, fatura, iki form, iptal reddi).
DENENMEYEN: tam npm test, bütün e2e yığını, 100 binlik ölçüm (ana oturum / CI).

## 7. Yeni bulgular (düzeltilmedi)
**Uç durum değil · Değersiz yazılmış Borç Yaz satırı, müşterinin başka borcu varken silinebiliyor ya da düşürülebiliyor.** 1.200 TL'yi faturasız Borç Yaz ile girdiniz, ödemedi, değersiz yazdınız; müşterinin ayrıca 5.000 borcu var. Sonra 1.200'lük Borç Yaz satırını siliyorsunuz. Bugün program siliyor, müşterinin borcu 5.000 yerine 3.800 görünüyor (600'e düşürürseniz 4.400). Eskiden de böyleydi; 2.5.8 yalnız faturayı kapatıyor.
- A (ÖNERİ): Faturadaki gibi dursun, üç adımı yazsın.
- B: Uyarsın, "Yine de Sil" denirse silsin.
- C: Uç durum, böyle kalsın.

## 8. Kılavuz ve sürüm notu sözleri
- Sürüm notu: "Değersiz yazılan tutar kendi faturasından düşer. Değersiz yazılmış faturaya iade ya da iptal girerken program durur ve ne yapacağınızı yazar."
- Kılavuz: "Değersiz yazdığınız faturaya mal geri gelirse: önce Değersiz Alacak satırını silin, iadeyi girin, kalan tutar için Değersiz Alacak'ı yeniden yazın."
