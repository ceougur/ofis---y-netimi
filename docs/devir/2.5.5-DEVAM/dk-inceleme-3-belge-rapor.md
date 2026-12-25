YÜKSEK bulgu YOK · ORTA bulgu VAR (2, ikisi de yalnız belge cümlesi) · DÜŞÜK 2. Kapsam: 1, 2, 4, 5, 6, 8 numaralı cümleler; kod 869a7c801.

**O-1 (ORTA) — 1 numara: Ocak'ta kart fiyatını yalnız kullanıcı değil, alış faturası da değiştirir; cümle bunu söylemiyor.**
Şart (2): stoğu faturasız girişle oluşmuş ürün · o ürünün Ocak tarihli, farklı fiyatlı alış faturası 31.12 kilidinden (ya da yeniden konmasından) önce girilmiş. İptal edilmiş alış GEREKMEZ.
Adım: W 10 adet, 50 (faturasız) → 04.01 alış 5 adet, 80 → kılavuzun 1. adımı: 31.12 kilidi → devir. Görülen: açılış stoku 800. Beklenen: 500 (kilit alıştan önce konunca, hiç konmayınca ya da fiyat elle 50'ye döndürülünce 500).
Yer: docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.html:486, docs/2.5.5-DEGISIKLIKLER.md:171-173 (fiyatı yazan kod server/routes/stock.mjs:817; değişmez). Betik b1b.mjs, a.mjs B1.
Kılavuzda yeni hâli: "yeni yılın fiyatlarını ve alış faturalarını ondan sonra girin; önceden girdiyseniz (alış faturası da Alış Fiyatı'nı değiştirir) kilitten önce eski fiyatına döndürün."
Belgede yeni hâli: "Ocak'ta başka ürünün Alış Fiyatı değiştiyse (elle ya da Ocak tarihli alış faturasıyla) kilidi koymadan önce eski fiyatına döndürün, kilitten sonra yeni fiyatı yeniden yazın."

**O-2 (ORTA) — 2 numara: "Dosya 2.5.4 ile devredildiyse … Devri Yenile'yi çalıştırın" yolu, 2.5.4'te "Sadece Bakiyeyi Aktar" seçilmişse işe yaramaz.**
Şart (4): 2.5.4 devri · Sadece Bakiyeyi Aktar · hem para alınan hem borçlanılan kişi · kutusuz ödemeden sonra Gider Ödemesi. Sayının kendisi zaten BİLİNEN SINIR; hata yalnız çıkış yolunda.
Adım: alınan 2.000, borç 3.000, Ocak'ta kutusuz 2.000, Devri Yenile, Gider Ödemesi 3.000. Görülen: gider 2.000, bakiye −2.000. Beklenen (devredilmemiş): gider 0, bakiye 0. "Borç ve Alacakları Aktar" ile Yenile düzeltir (0 / 0).
Yer: docs/2.5.5-DEGISIKLIKLER.md:178-179. Betik a.mjs B2.
Yeni hâli: "Dosya 2.5.4 ile ve Borç ve Alacakları Aktar seçilerek devredildiyse Gider Ödemesi'nden önce Devri Yenile'yi çalıştırın."

**D-1 (DÜŞÜK) — 4 numara: cümle fazla geniş.** İadesiz iki faturalı davalık müşteride (1.000 + 500, tamamı davalık) bağlı çek 400 → 1.200 yapılınca program 409 ile DURUR ve yazılabilecek tutarı söyler; hiçbir şey değişmez.
Fazlanın uyarısız davalıktan düşmesi 32 hücrenin yalnız 2'sinde görüldü: iadeli fatura + başka açık borç + çek davalıktan SONRA yazılmış (çek 400 → 1.000: davalık 900 → 300, beklenen 500; bakiye 300 doğru). Kilitsizken 2.5.4'te de öyle; dönem kilitliyken 2.5.4 409 ile durduruyor, yani "2.5.4'teki gibi" orada yanlış.
Yer: docs/2.5.5-DEGISIKLIKLER.md:220. Betik b4c.mjs (iki sürüm). Yeni hâli: "Davalık müşteride, davalığa aldıktan sonra yazılmış ve iadeli faturaya bağlı çekin tutarı faturanın kalanının üstüne çıkarılırsa fazlası davalık tutardan düşebilir, program uyarmaz (toplam borç doğrudur)."

**D-2 (DÜŞÜK) — 5 numara: yol doğru, onay penceresi yanıltıyor.** Bakiye 0 iken pencere "Kalan ₺500,00 … yarından itibaren gecikmiş sayılır. Vazgeçmek için cari kartında Alacak Yaz kullanın" der; ona uyan, olmayan borcu bir daha düşer.
Yer: docs/2.5.5-DEGISIKLIKLER.md:234 (pencere client/assets/hof-plans.js:993; fark dışı). Cümlenin sonuna: "Pencerede yazan Kalan borç değildir, Alacak Yaz girmeyin."

**Cümleler**
1. EKSİK (O-1). Yazılı yol işliyor: U 400 (doğru fiyat 40), V 500; V döndürülmezse 800; kilit yenilenmezse U 4.000.
2. Olgu DOĞRU (gider 0 ↔ 2.000, bakiye 0 ↔ −2.000; tutar önceden okunuyor), çıkış yolu EKSİK (O-2).
4. YANILTICI (D-1).
5. DOĞRU: Kartı Kapat → bakiye 0, Kasa değişmez, gecikmiş 0; borç 400 iken Otomatik Dağıt 400 → Kalan 300 = bakiye; kart silinince Kasa 100 → 0, bakiye 100. Ekranda görüldü (D-2 notuyla).
6. DOĞRU: Avukat "Bu carinin faturası yok." görür; seçicide "002 · Deneme Ofis · 2026 (Arşiv)" satırı açılır, 750 TL'lik fatura orada. Muhasebe rolü doğru cümleyi görür. Ekranda görüldü.
8. DOĞRU: Kasa çıkışı 101, banka masrafı 12, Diğer Gider 33, Alacak Yaz 44 ve 55 → Gider Raporu 1.500'de kaldı, Gelir Tablosu'na hepsi girdi.

**DENENMEYEN:** 3, 7 ve G (payım değil) · 2'de Gider Ödemesi penceresinin ekrandaki yazısı (tutar yalnız API'den okundu) · 5'te pencereye uyup Alacak Yaz girmek · 6'da "Bu carinin faturası yok."un 2.5.4 ekranındaki hâli · 1'de kilidin ekrandan kaldırılıp konması · Personel rolü (cari kartı 15 sn'de açılmadı, nedeni araştırılmadı) · kılavuz PDF'i.
Betikler ve çıktılar: /root/destek-ortam/dk-inceleme-3/belge/ (a, b, b1b, b4c, b5, ui). İlk B4 / B5 / a.mjs koşuları süre sınırına takıldı ya da betik hatalıydı; hükümler düzeltilmiş koşulardan (çıkış 0). B8, süre sınırına takılan (124) b.mjs koşusunun tamamlanmış satırlarından okundu.
Yedek dalı: claude/ajan-255-dk-inceleme-3-belge.
