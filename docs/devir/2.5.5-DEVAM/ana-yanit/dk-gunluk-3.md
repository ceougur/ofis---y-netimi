<!-- dk-gunluk-3 ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T12:13:28 UTC) -->

HÜKÜM: YÜKSEK / ORTA bulgu VAR (1 YÜKSEK, 2 ORTA, 2 DÜŞÜK; ayrıca fark öncesinden kalan 2 husus).

**B1 YÜKSEK (G3, bu turun getirdiği).** Oturumda geri alınmış elle fiyatlar 2. Devri Yenile'de yeni yılın fiyatını sessizce eziyor.
- Adımlar: Aralık'ta alış 100 ve yanlış 1.000 → devir → yeni yılda elle 170 → 1. oturumda elle 95, DURUR → yazılan yolla 1.000'e geri alınır, biter, kart 170 → 2. yenilemede yanlış alış iptal.
- Sonuç: kart **1.000** (beklenen 170), stok değeri **21.000** (beklenen 3.570). Ocak alışı 150 olan üründe 150 yerine 100. 2.5.4 ile devredilmiş dosyada sayılar aynı. f3391ed58 1. oturumda hep durduğu için bu duruma gelmiyordu.
- Yer: `server/lib/devir/renew.mjs:338-344`. `byHand`, tabanda da bulunan eski elle satırları ayıklamıyor.
- Öneri: tabanda olup yeni yılın kendi geçmişinde olmayan sahipsiz ('') satırlar birleşime girmesin.

**B2 ORTA (G3).** Oturumda alış iptal (kart 100) → elle 95 → yeniden 100: aynı ileti, yine durur. Yalnız iptal edilen yanlış fiyat (1.000) yazılınca biter; bunu hiçbir cümle söylemiyor. Yer: `renew.mjs:340`. Öneri: oturumun elle satırları çıkarılmış son fiyatı da "geri alınmış" sayılsın.

**B3 ORTA (G4).** İki sekme: 1. sekmede gidemeyen yazının aynısı 2. sekmede bağlıyken kaydedilince "Görüşme notu kaydedildi; tüm bilgisayarlarda görünür." çıkıyor, merkezde eski not duruyor. Resmine bakıldı. Yer: `client/assets/hof-boot.js:196`. f3391ed58 de yanlış "kaydedildi" diyordu; kural bu turda kondu, bu yolda tutmuyor. Öneri: bu dalda da merkeze gönderilsin.

**B4 DÜŞÜK (G4, gerileme).** İki istek yoldayken sonraki (Y) önce düşerse Y bir daha gönderilemiyor: "Not değişmedi". Eski kodda Y merkeze ulaşıyordu. Yer: `hof-boot.js:179-183`.

**B5 DÜŞÜK.** "Kaydı kapatıp yeniden açın" deniyor, kartta kapatma düğmesi yok. Bildirimin "Kopyala" düğmesi notu değil bildirimi kopyalar (kod okumasıyla).

**Fark öncesinde de aynı, ama 2.5.5'in kendi özelliğinde (bu sürümde ele alınmasını öneririm):**
- **E1:** 2.5.1'de yazılmış alışlarda iptal, fiyatı yalnız ilk üründe geri alıyor (1.000→100). 2. ve 3. üründe 1.000 kalıyor. Yer: `server/lib/stock-price.mjs:156`; `begin` bütün ürünlerin en eski satırı.
- **E2:** 2.5.4'te iptal edilmiş 1.000'lik faturanın fiyatı, sonra girilen 110'luk alış iptal edilince geri geliyor (110→1.000).

**İddialar**
- **G1 TUTTU, bir ayrımla:** ikiz üreteçte 72 dizi, 256 silme → 0 fark; v2.5.4 ile 422 karşılaştırma → 0 fark. Son kalem bedelsizken Düzenle artık 2.5.4'ten farklı.
- **G2 KISMEN:** 219 karşılaştırma, açılış hiçbir fiyatı değiştirmedi; 2 fark (biri E2 sınıfı, biri seyrek). Ayrıca E1.
- **G3 ÇÜRÜDÜ** (B1, B2).
- **G4 ÇÜRÜDÜ** (B3, B4); öbür sıralar tuttu.
- **G5 TUTTU:** 320 taslak, 267 karşılaştırma, 0 fark. Kartın Vade'si ekranda okunmadı, istemcinin kendi `draftPaid` kaynağıyla hesaplandı.
- **G6 TUTTU (denenen kısım):** mizan ve stok miktarı v2.5.4 ile aynı.
- **G7:** `alis-fiyati-255` B1, B2, E1 ve E2'yi, F5 ise B3 ve B4'ü geçiriyor.

**Karar çelişkisi:** eski kararlarla yok. İki yeni karar çelişiyor: "Kimse bir şey silmediyse hiçbir fiyat 2.5.4'ten farklı olmaz" ↔ "fiyatlı olan SON kalem yazar" (Düzenle'de).

**KULLANICIYA SORULMALI**
1. "10 halı 150 TL + 1 bedelsiz" faturası 160'a düzeltilince Alış Fiyatı: A) 160 olsun (önerim) · B) 2.5.4'teki gibi 150 kalsın.
2. Not kutusu açıkken başkası yeni not yazdı; sizin yazıp basmanız onu uyarısız siliyor (2.5.4'te kod aynı görünüyor, denenmedi; f3391ed58'de denendi, aynı). A) Program sorsun (önerim, sonraki sürüm) · B) Bilinen sınır.
3. E2: A) Fiyat iki faturadan öncesine, 100'e dönsün (önerim) · B) Bilinen sınır, 1.000 görünsün.

**SONRAKİ SÜRÜME:** soru 2; gidemeyen yazı 2. sekmede kayıtlı not gibi görünüyor; istek yoldayken ikinci basış "Not değişmedi" diyor.
**DOĞRULANMADI:** iki sekmede iki ayrı şirket açıkken notların karışması. Bilgi: gerçek kopmada ilk eşitleme ~2,1 sn sonra geldi, Bilinenler'de "yarım saniye" yazıyor.
**DENENMEYEN:** 001'de yenileme; mobil, tekrarlayan fatura ve Kopyala ekrandan; Windows; hız.

Rapor: /home/user/ofis---y-netimi/.claude/worktrees/agent-a766fc04056bd7ef8/docs/devir/2.5.5-DEVAM/dk-gunluk-3-rapor.md. Yedek dalı claude/ajan-255-dk-gunluk-3, uç 80ccb86ca. Betikler: /root/destek-ortam/dk-gunluk-3/b/ (B1: devir2.mjs, B2: devir.mjs, notlar: not.mjs, E1: begin.mjs, E2: iptal254.mjs); çıktılar bir üst klasörde *.log. not-yeni.log 295 sn sınırına takıldı (çıkış 124); kalan hücreler not-yeni2.log'da tamamlandı (çıkış 0). Süren koşum yok.
