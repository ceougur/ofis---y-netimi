<!-- dk-iade-1 ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-25T00:39:44 UTC) -->

YÜKSEK / ORTA bulgu VAR (YÜKSEK 2: Y-1 gerileme, Y-2 dar şartlı)

**Y-1 — YÜKSEK, GERİLEME (H2; S-PG-3 ve S-255-39'a aykırı).** İadeden sonra yapılan ödeme ölçüde düşülmüyor; geri verilmiş para sonraki kutulu ödemede yeniden borç sayılıyor.
Şart (3): (1) iade, alınan paradan büyük (kısmi tahsilat ya da birden çok satış / iade); (2) iadeden sonra kutulu ya da kutusuz bir ödeme; (3) ardından bir kutulu ödeme. Aylık kira ya da maaş yeter.
- **Tablonun 3. hücresi, ikinci ay eklenince:** satış 10.000, Tahsilat 6.000, tam iade, iki kez kutulu Ödeme 12.000. İkinci gider önceki kodda 12.000 / bakiye 0; yenide 8.000 / +4.000.
- **4. hücre, iki kez 20.000:** ikinci gider önceki 20.000 / 0; yeni 13.000 / +7.000.
- **Arada kutusuz Ödeme 4.000** (gerçek borç 2.000), sonra kutulu 12.000: önceki açık borç 2.000, gider 10.000, bakiye 0; yeni 6.000, 6.000, +4.000.
- Devirli, devirsiz, 2028 ve Devri Yenile'de aynı. Mutabakat Testi yeşil kalıyor, hatayı yakalamıyor.
- **Yer:** `server/lib/obligation-queue.mjs:620`. `own` yalnız ölçüm satırında dolu; öbür ödemelerin payı `idle`'dan artık düşülmüyor.
- **Öneri:** iade borcu döngüden önce bir kez hesaplansın, her ödemenin payı ondan düşülsün. Yalnız `own`'ı her ödemede doldurmak yetmiyor (iki iadeli hücrede ikinci ödeme yine yanlış).

**Y-2 — YÜKSEK (gider tutarı, dar şart; H3).** Devredilmiş dosyada baştan ve sonradan işaretlemek farklı gider yazıyor.
Şart (4): (1) devir; (2) geçen yıldan hem alınan para hem açık alış; (3) Ocak'ta kutusuz ödeme (ya da satış / iade); (4) kutunun sonradan işaretlenmesi. Rastgele 220 devirli caride 6.
- **Örnek:** Tahsilat 9.000, alış 2.000, devir, Ocak'ta kutusuz Ödeme 1.000, sonra Ödeme 7.000. Baştan 5.000 / -8.000 (doğru), sonradan 6.000 / -9.000. Önceki kodda ikisi de 6.000: sonradan yolunun sayısı eski, ayrışma yeni.
- **Yer:** `server/lib/expense-payment.mjs:79` geçmişi hep açıyor, `:92` (`markableOf`) yalnız gerekince. **Öneri:** o da `history: "all"` okusun.

İki önerinin yaması: `/root/destek-ortam/dk-iade-1/oneri.patch`. Kopyada 25 sabit hücre + 240 rastgele cari: açık + alınan ≠ bakiye 0, baştan ≠ sonradan 0. İki caride (R4-45, R5-60) ilk ödemeden sonra 1.000 açık borç kalıyor; doğru mu, incelenmedi.

**D-1 — DÜŞÜK (H7).** Uzun ad '…' konmadan kesiliyor (büyük harfli unvan 78., küçük harfli 109. harfte). Şart (2): kapanan tutar + üç satıra sığmayan ad. Önceki kodda daha erken kesiliyordu. `server/lib/plan-report.mjs:202-203`.

**İddialar**
- **H1 TUTUYOR:** 85 cari × 2 dosya aynı; Vade Takip ekranı ayrıca okunmadı.
- **H2 TUTMUYOR** (Y-1); ilk ödemede doğru.
- **H3:** baştan yolu, taksitli kart, Devri Yenile ve 2028 aynı; sonradan yolu TUTMUYOR (Y-2). 'Sadece Bakiyeyi Aktar'da geçmiş yok: alacaklı bakiyenin tamamı alınan para sayılıyor, hücre 5'te gider 12.000, bakiye -10.000.
- **H4 TUTUYOR:** cümle = kayıt (sayı API'den). Y-1'deki yanlış ölçüyü de aynen söyler.
- **H5 TUTUYOR:** 2.400 hareketli caride ilk okuma 262 ms, önceki kodda 108 ms. Yük ~4 iken ölçüldü, kesin değil.
- **H6 TUTUYOR:** Mutabakat yeşil, Mizan farkı 0.
- **H7 KISMEN:** 90 makbuzda üst üste binme 0, imza sayfada, kapananı olmayan 30 makbuz aynı; '…' eksik.
- **T1 DİŞ EKSİK:** 15, 17 ve 18 "önceki ödemeyi unutan" kodu geçiriyor; 18 Y-2'yi, uzun ad testi işaretsiz kesmeyi geçiriyor. Eklenecek hücreler raporda.

**Karar çelişkisi:** bulunmadı. **KULLANICIYA SORULMALI:** yok. **SONRAKİ SÜRÜME:** kapananı olmayan makbuzda da ad işaretsiz kesiliyor.
**DENENMEYEN:** ekran, v2.5.4'ün gerçek koduyla devredilmiş dosya, çekli hücre, yamayla komşu testler ve tam `npm test`.

Rapor: `/home/user/ofis---y-netimi/.claude/worktrees/agent-a68f1ff3458c262f3/docs/devir/2.5.5-DEVAM/dk-iade-1-rapor.md`. Yedek dal ucu ed2d76d23 (`claude/ajan-255-dk-iade-1`). Betikler: `/root/destek-ortam/dk-iade-1/betik/`. Süren koşum yok.
