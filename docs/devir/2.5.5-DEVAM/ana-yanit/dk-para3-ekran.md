YÜKSEK bulgu YOK · ORTA bulgu VAR (1: makbuz ve kart PDF'i) · DÜŞÜK 3
Ağaç 84b0e6e35, karşılaştırma v2.5.4'ün gerçek kodu. Betikler, ham çıktı ve resimler /root/destek-ortam/dk-para3-ekran/ altında (e5, s2–s6). Son koşuların hepsi CIKIS 0.

**1. ORTA — Makbuz ve kart PDF'i Alacak Yaz / alış payını yazmıyor** (E2; S-254-KART-KALAN = B "kendi adıyla")
- 2 şart: taksit kartlı müşteri; Alacak Yaz ya da aynı kişiden alış.
- Adım: kart 900 → Alacak Yaz 50 → alış 110 → karttan 200 → Makbuz / PDF.
- 2.5.4: Toplam 900 · Tahsil 200 · Kalan 700. Yeni: 900 · 200 · 540; aradaki 160 kâğıtta hiçbir yerde yok. Kalan doğru, ama müşteriye verilen belgenin toplamı tutmuyor. İadede bu satır var.
- Yer: server/lib/plan-report.mjs:96-99 (PDF) ve :217-221 (makbuz). Düzeltme: aynı iki yere, yalnız varsa, nettedNote ve nettedBuy satırı.

**2. DÜŞÜK (belge, B1)** — docs/2.5.5-DEGISIKLIKLER.md:77-78 örneği ekrandan yapılamıyor (2 şart: kart faturanın tamamını kapsıyor; aynı kişiden alış). Kalan alış yazılınca zaten 590 olur; Mahsup Et "edilecek açık satış faturası … yok" der (2.5.4'te de). Düzeltme: "Mahsup Et ile düşülünce" yerine "alış yazılınca".

**3. DÜŞÜK** — Kalan 0 görünen kartta "+ Tahsilat" ipucu "kaydederken onay sorulur" diyor (3 şart: Alacak Yaz / alış; kart Kalan 0'a kadar tahsil edilmiş; ipucu okunuyor). Kart 900, Alacak Yaz 100, karttan 800: 100 daha sorusuz kaydolur (bakiye −100). Kayıt S118 = B'ye uygun, 2.5.4'te de aynı; yanlış olan yalnız yeni çıkan ipucu (client/assets/hof-plans.js:498-500).

**4. DÜŞÜK** — Yedi kutu, 1101–1130 px pencere ve altı / yedi haneli tutar bir araya gelince sayı kutuyu en çok 6 px aşıyor (3 şart).

**İddialar**
- E1 TUTTU: yazı, punto ve çerçeve tek; 1366 / 1920 ve %125 / %150 karşılığı genişliklerde taşma yok. 390'da yalnız yedi haneli Toplam Tutar sığmıyor (2.5.4'te de).
- E2 KISMEN: kart, taksit toplamı, liste, cari kartı, rapor, mobil, tablodaki kayıt ve devirli dosyada Kalan doğru; eksik olan bulgu 1.
- E3 TUTTU: öneri 300; 850 sorusuz kabul; 950'de soru 900 / 950 / 50'yi yazıyor.
- E4 TUTTU: bu yıl kapalı, taksitli faturalı ve iki kapalı kartın yolu yürüdü. Geçen yıl kapalı kart Devri Yenile ile ekrandan bitti: 0 · 160 · 180 · 180 · 180, Kalan 700, Gecikmiş 0. Toplu ekranda "mevcut borç" seçeneği yok, yalnız API'de.
- E5 TUTTU: 12 adım iki sürümde; yolsuz kalan meşru iş görülmedi.
- E6 TUTTU: Kart Düzenle, Taksit, Tahsilat ve Alacak Yaz düzeltmede altı tabloda fark yok.
- B1 KISMEN: bulgu 2 dışında bakılan satırlar, sınırlar ve kılavuz §10 uyumlu.
- T1: senaryo makbuz / PDF'i, Taksitler listesini ve tablodaki kaydı okumuyor. L7'deki `every(... 600)` satırın Toplam'ıyla da tutar; ikinci kartın Kalan'ını yanlış gösteren ekran geçerdi (kod okunarak; mutantla denenmedi).

**Karar çelişkisi:** yok (S118, S129, S151, S158 korunuyor). **KULLANICIYA SORULMALI:** yok. **DOĞRULANMADI:** yok.

**SONRAKİ SÜRÜME**
- + Taksit Planı formu bakiyenin tamamını önerir (1.400), sınır 600 ise ilk kayıt reddedilir. Cümle doğru tutarı söylüyor.
- Tek kartta alış / Alacak Yaz'dan sonraki faturasız iade kart tutarını iadeden fazla küçültüyor (900 → 640) ve yeni kutular kayboluyor. Kalan ve bakiye doğru, 2.5.4 ile aynı. Bilinen sınır cümlesi yalnız bağsız tahsilatı anıyor.

**DENENMEYEN:** liste PDF'i, rapor PDF / Excel'i, Meta bağlantılı hatırlatma önizlemesi (elle gönderim verisi okundu, 200 doğru), kayıttan açılan tahsilat penceresi, personel rolü, 1. şirkette Devri Yenile, Windows, hız. E5'te faturalar ve stok iadesi API'den yazıldı. Ekranda bakılan hücreler: L1, L2, L3, L7, L12, L19, L24, L26, L28, L30 (bir kısmı benzer tutarla).

Rapor: /home/user/ofis---y-netimi/.claude/worktrees/wf_40d029c7-8b1-3/docs/devir/2.5.5-DEVAM/dk-para3-ekran-rapor.md
Yedek dalı claude/ajan-255-dk-para3-ekran, ucu ce4aa8e50. Ürün ve test dosyası değişmedi; geçici veri silindi, süren koşu yok, disk boş 9,0 GB.
