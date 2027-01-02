# B1 — Yıl AÇIKKEN iki faturası tek kartta olan müşteride iade öbür işin taksidinden düşüyor (kart kısmen ödenmişse)
1 Eyl A 3.000 (v 1 Ekim), 2 Eyl B 3.000 (v 1 Kas), 3 Eyl kart K1 6.000 (1 Ekim 3.000, 1 Kas 3.000); 5 Eyl O 6.000, kart K2 (15 Eyl 3.000, 20 Ekim 3.000); 1 Ekim tahsilat 6.000; 10 Ekim B'den 1.000 iade.
25 Ekim Gecikmiş: YENİ 2.000, ÖNCEKİ 2.000, ESKİ 2.000; DOĞRU 3.000 (K1 1 Kas 2.000, K2 20 Ekim 3.000). Tek faturalı kartta YENİ 3.000 (doğru), ESKİ 2.000.
Yıl sonu hâli (a2.json): açık 2.000 · kilitli 3.000 · devirli 3.000 · kilit kalkınca 2.000 (YENİ ve ÖNCEKİ); ESKİ hep 2.000.
Koşu: OKU=2026-10-25,2026-11-20 bash bak.sh $PWD/a1.json "rapor4 dar7-agac teklif-sunucu/eski" acik ; OKU=2027-01-25 bash bak.sh $PWD/a2.json rapor4 "acik kilit devir kalk"
Yer: server/routes/plans.mjs:1484 cutOwnCover (kart iki borç taşıyınca null).

# B2 — Yıl kilitliyken / devredilmişken malın TAMAMI iade edilen işin kartında borç kalıyor (hem alıp hem satılan müşteri); ödememizden sonra GERİLEME
3 Eyl F1 5.500, kart K2 (5 Ara 3.000, 2 Oca 2.500) · 8 Eyl F3 4.000, kart K6 (25 Oca 4.000) · 15 Eyl alış A2 6.000 · 18 Eyl alış A1 1.500 (v 7 Ara) · 30 Eyl A2'yi ödedik 6.000 · yıl kilitli/devredilmiş · 14 Oca F3'ün tamamı (4.000) iade · aynı gün A1 için 1.000 ödedik.
20 Oca Gecikmiş: YENİ 4.500 (K6'da 500 kalır), ÖNCEKİ 5.000 (K6 0), ESKİ 1.000 (K6 4.000); DOĞRU 5.000 / K6 0. Yıl açıkken üçünde de 5.000.
1.000'lik ödeme yokken: YENİ 3.500, ÖNCEKİ 3.500, ESKİ 0; DOĞRU 4.000 (açık yıl).
Koşu: python3 -I uclu.py $PWD/b1.json 2027-01-20 acik,kilit,devir   ("V1", "V1 odeme once", "V1 odeme sonra", "V1 odemesiz")
Bulunuş: tur.sh 134p 7 → kars134.py 134p 7 → "GERİLEME kilit 7.23 T"
Yer: server/lib/obligation-queue.mjs:866 undoneBy + 863 freeClosedBy → ownReturnCap (fark: row.by.kind === "note" koşulu kalktı).
