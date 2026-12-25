<!-- dk-devir-2 ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T23:05:59 UTC) -->

HÜKÜM: YÜKSEK YOK; ORTA bulgu VAR (3). Aday a3a095fce, önceki kod 84b0e6e35. Bulguların betikleri ve ham çıktıları raporun yanında.

**C-1 ORTA, GERİLEME (iddia C; S-DKDV-1 = B'ye aykırı).** 3 şart: (1) dosya bir kez devredilmiş, geçen yıl kârlı; (2) 2027'de 519 BORÇ bakiyeli (ör. sonradan girilen eski tedarikçi borcu); (3) Açılış Eşleştirme'de 590 Borç'a yazılmış (519 borçluyken ekran Borç tarafını önerir).
2026 kârı 100.000; 2027'de 590 B 5.000 / 519 A 5.000; 2027 kârı 80.000; ikinci devir. Önceki kod: 570.2026 100.000, 590 75.000. Yeni kod: 570.2026 95.000, 590 80.000. Özkaynak toplamı ikisinde de doğru. Alacak yazılan 5.000 ise yılın kârına giriyor (85.000).
**C-2 ORTA, eksik düzeltme (iddia C).** 4 şart: (1) devirli dosya; (2) aynı yıl 590'a alacak eşleştirme; (3) ayrı fişte 590 → 570 virmanı; (4) ikinci devir. 590 A 2.000 + 590 B 100.000 / 570 A 103.000: beklenen 590 82.000; yeni 570.2026 2.000 + 590 80.000; önceki 570.2026 100.000 + 590 −18.000.
İkisinin yeri: `financial-statements.mjs` `priorResultsOf`, `manual` sorgusu (yılın fişlerini netliyor). Öneri: fişler tek tek okunsun; yalnız 519 dışında karşı hesabı olan tutar geçmiş yıldan düşsün.
**D-1 ORTA (yalnız ipucu cümlesi, para etkisi yok; iddia D).** 2 şart: (1) kart 900; (2) 900 cari kartından, kart seçilmeden tahsil edilmiş. İpucu "Kartın kalanı tahsilat dışında kapandı" diyor, oysa Tahsil Edilen 900. Önceki cümle de yanlıştı ("onay sorulur"; sormadan 200). `hof-plans.js:500`. Öneri: "bu karta yazılmayan tahsilat ya da alacakla kapandı". API sayısı + kaynak satırından; tarayıcıda açılmadı.
**D-2 DÜŞÜK:** makbuzda "Alacak Yaz ile kapanan" etiketi tutara bitişik; "İade / değersiz ile kapanan" tutarın üstüne biniyor (etiket ve kolon bu farktan önce de böyleydi).

**SONRAKİ SÜRÜME (gerileme değil; S-1 için karar verin):**
- **S-1 (B2; 2.5.4 ile devredilmiş dosya = Ocak 2027'nin gerçek sınıfı).** 3 şart: (1) ilk devir 2.5.4'le; (2) çek taksite sayılmış; (3) 2027'de karşılıksız. Müşteri 3.000 borçlu, kart Kalan 2.000, taksit "ödendi", karttan 2.500 → 409; ikizde Kalan 3.000 ve 200. Portföydeki çekte yayındaki 2.5.4'te de aynı; ciro edilmiş çek eskiden 409 alıyordu, artık bu duruma varıyor. Devri Yenile düzeltiyor. "Sadece Bakiye" devrinde de var, orada Devri Yenile düzeltmiyor.
- **S-2.** 4 şart: (1) taksite sayılmış çek; (2) 2027'de karşılıksız; (3) ikinci devir; (4) tek seferde kendi kalanından çok tahsilat. Kalan 3.000 görünür, 2.500 → 409 "kalan 2.000". Çıkış: Fazlasını Avans Yaz ya da bölmek. Portföydeki çekte önceki kodda da aynı.
- **S-3 (iddia E).** 2 şart: (1) eski sürümden bozuk veri; (2) aynı caride iki bozuk Değersiz satırı. "Önce bu satırı silin" yolu çıkmaz: her silme öbürünü önce sildirmek istiyor (ikisi 409). Yazı ve ret önceki kodda aynı. Öneri: burada da destek yolu yazılsın.

**İddialar**
- A TUTTU: 16 işlenmemiş + 2 işlenmiş Excel evrakı; iki devir seçeneği, geri al + yeniden devir, Devri Yenile, ikinci devir ikizle aynı.
- B: bakiye ve hesaplar TUTTU; taksit 2.5.5 devrinde TUTTU, 2.5.4 devrinde ve "Sadece Bakiye"de TUTMADI (S-1); ikinci devirde kart sınırı TUTMADI (S-2).
- C: C1, C2, C3 hücreleri ve Aktif = Pasif TUTTU; "her satır doğru" ÇÜRÜDÜ.
- D: Toplam = parçalar beş makbuzda TUTTU; ipucu ÇÜRÜDÜ.
- E: tek satırlık yazı doğru; tek caride iki satır ÇÜRÜDÜ; çok cariyi ben koşamadım.
- T1: H23b testi C-1 ve C-2'yi geçiriyor. `devir-evrak-255`'te taksite sayılmış çek, ikinci devir ve 2.5.4 dosyası hücresi yok. İpucunun testini görmedim.

**Karar çelişkisi:** yalnız C-1 ↔ S-DKDV-1 = B, AYNEN: "Açılış Eşleştirme ile yıl içinde 590'a yazılan tutar YILIN kârının parçası".
**KULLANICIYA SORULMALI:** 2027'de unutulan 5.000 TL eski borç girildi, müşavir karşılığını 590'dan düştü. A) 2027 kârından düşsün (75.000; mevcut karar, ÖNERİ) · B) 2026 kârından düşsün (95.000).
**DOĞRULANMADI:** yok.
**DENENMEYEN:** üçüncü devir; "iki cari" hücresi (betiğim saat hatasıyla durdu); silinen / geri yüklenen evrak; Devri Yenile'de evrak düzeltmesi; Excel kartı ve devirli kartın kâğıdı; tarayıcı; TZ=UTC; hız.
**Rapor:** `/home/user/ofis---y-netimi/.claude/worktrees/agent-a9e74a73248594479/docs/devir/2.5.5-DEVAM/dk-devir-2-rapor.md` (yanında `dk-devir-2-betik/`). Yedek dalı `claude/ajan-255-dk-devir-2`, uç ae07ea850. Süren koşum yok.
