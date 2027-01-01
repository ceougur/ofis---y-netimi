# teklif-devir — RAPOR (taslak)

Taban 23d041078. Dal `ajan-258-teklif-devir`.

## "Nasıl bozulur?" (testler bundan çıkar)
1. 31.12 günlü fatura arşivde, 01.01 günlü fatura yeni dosyada: sınır bir gün kayarsa kalan iki kez ya da hiç düşmez.
2. İkinci devirde yalnız son arşiv okunur; ilk yılın faturası siparişe geri döner.
3. Aralık'ta tamamı faturalanan sipariş yeni yılda yeniden "Açık" görünür; kapatılmış sipariş açılır.
4. Sipariş bağlı faturanın tekrarlayan şablonu yeni yıla bağıyla kopyalanır (çift sayım).
5. Devri Yenile oturumunda Aralık faturası iptal edilir ya da azaltılır, yeni yılda kalan eski sayıda kalır; oturumda siparişten fatura / taslak yazılır, taslak çevrilir.
6. Devri Geri Al'dan sonra siparişin faturası bağsız döner; devirden sonra açılan sipariş uyarısız gider.
7. Arşiv yok / bozuk / sıfır bayt: "hepsi kaldı" denir; dosya yerine konunca düzelmez (önbellek).
8. Bağ sütunu olmayan eski arşiv (2.5.5–2.5.7 ile devredilmiş) "okunamadı" sayılır ve siparişten fatura durur.
9. Yeni yılda numara eski yılın devamından ya da silinenin numarasından gider.
10. Kapora Aralık'ta, fatura Ocak'ta; fatura Aralık'ta, iadesi / iptali Ocak'ta: borç, taksit, Gecikmiş devirsizden ayrılır.
11. Devir Raporu teklif ve siparişi hiç yazmaz; ofis siparişlerinin geçtiğini bilemez.
