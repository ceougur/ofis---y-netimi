<!-- dk-gider-2 ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T23:07:26 UTC) -->

**YÜKSEK / ORTA bulgu VAR: 1 YÜKSEK (gerileme), 1 ORTA.** İncelenen a3a095fce, önceki 84b0e6e35. Rapor: `docs/devir/2.5.5-DEVAM/dk-gider-2-rapor.md`, yedek dalı `claude/ajan-255-dk-gider-2`, ucu c49589dec. Betikler ve ham çıktı: `/root/destek-ortam/dk-gider-2`.

**B-1 · YÜKSEK · gerileme · S-PG-3 ve yorum (d).** Bakiyesi 0 ya da bize borçlu caride, kapanmış borç "açık borç" sayılıyor. Kutu görünmüyor, gider yazılmıyor, kapanmış belge yeniden açılıyor.
- ŞART (2): caride birbirini kapatmış karşı kayıtlar (Borç Yaz ↔ Alacak Yaz, Mahsup Et'siz satış ↔ alış, satış ↔ kendi iadesi) + o cariye gider ödemesi.
- Borç Yaz 5.000, Alacak Yaz 5.000, kira 3.000: önceki kod kutu var, gider 3.000, bakiye 0. Yeni kod kutu YOK, gider 0, bakiye +3.000, Vade Takip'te "Tahsil Edilecek Borç 3.000". Ekrandan da görüldü.
- Satış 5.000, tamamı iade, kira 3.000: gider 3.000 → 0; iade edilmiş fatura 3.000 açık.
- Tedarikçi satış 10.000 ↔ alış 10.000, beş ay 3.000 kira: gider 15.000 → 5.000, bakiye 0 → +10.000.
- Yer: `server/lib/expense-payment.mjs` `payableAt`. Ölçüm satırı `server/lib/obligation-queue.mjs`'te `unnet` ve `implicitRefunds` ile eski kapanışları geri açıyor.
- En küçük düzeltme (ayrı kopyada sınandı): açık borç, carinin o günkü net borcunu aşmasın (`payableAt` + `markableOf`). B-1 durumları düzeldi; hücre 1, 4, 5, 6 değişmedi. YALNIZ hücre 2 ve 3 değişir: gider 2.000 yerine 7.000, bakiye 0. Yalnız `unnet`'i kapatmak yetmiyor.

**B-2 · ORTA · Düzelt cümlesi kayıtla tutmuyor.** ŞART (4): alınan para, onu aşan kutusuz ödeme, ödemeden sonraki tarihte borç, sonradan işaretleme.
- Tahsilat 10.000, Ödeme 12.000, sonra Alacak Yaz 3.000: cümle "aldığınız 10.000 borcunuz olarak kalır" diyor, kayıttan sonra alınan 8.000. Bakiye doğru (−11.000), sonraki kutulu ödemenin gideri 2.000 eksik.
- Sayılar önceki kodda da aynı; yanlış cümle yeni.

**İddialar**
- G1 doğrulandı: 90 cari, 462 istek, 0 fark (Nakit Akışı hariç).
- G2: iki yol eşit (70 cari × 2, 1.276 istek, 0 fark), ama ortak sayı B-1'de yanlış.
- G3 doğrulandı: tutar, tarih, sil / geri yükle, borç silme. G4 doğrulandı: 11 hücre ve değişikliksiz Devri Yenile. Bir hücrede yalnız Vade Takip dökümü ayrıştı, betiğimden olabilir: DOĞRULANMADI.
- G5: form = kayıt; cümle için B-2. G6: Mutabakat yeşil; gider hesap kodu ve Mizan ayrıca okunmadı.
- H: yaklaşık 1.400 hareketle (2.000'e süre yetmedi), makine yüklüyken, saniye düzeyinde fark yok.
- T1 EKSİK: testlerde bakiyesi 0 ya da bize borçlu, geçmişi netleşmiş cari yok; B-1 bu yüzden yeşil geçti.

**Karar çelişkisi VAR (B-1):** 2.5.2 iş listesi satır 172: kutu "yalnız carinin bizim borcumuz olan açık kalemi yoksa ya da tutar onu aşıyorsa (aşan kısım için) görünür". Kılavuz da öyle diyor.

**KULLANICIYA SORULMALI (ders 43):** Tedarikçiye 5.000'lik mal sattınız, 8.000'lik aldınız; 10.000 ödeyip Gider Ödemesi'ni işaretlediniz.
- **A (önerim):** aradaki 3.000 borç kapanır, 7.000 gider, hesap sıfır. Hesap zaten sıfırsa ödemenin tamamı gider.
- **B (bugünkü aday):** 2.000 gider, tedarikçi size 5.000 borçlu görünür; hesap sıfırken kirada kutu çıkmayabilir.

**SONRAKİ SÜRÜME (kapsam kararı sizde):** kutulu ödemenin kapattığı borcun tarihi ödemeden sonraya alınınca sonraki ayın gideri 8.000 eksik. 4 şart; önceki kodda her ay, yenide bir kez.

**DENENMEYEN:** 2.5.4 ile devredilmiş dosya, Devri Geri Al, yenileme oturumunda değişiklik, hücre 7'nin birebir hâli, taksit kartı fazlası ve Mevcut Borç kartının ayrı hücresi, cari değiştirme, Karşılığını Yaz, borç iptali, tarayıcıda hızlı yazım / geç ya da kopan yanıt, mobil, kart / havale.
