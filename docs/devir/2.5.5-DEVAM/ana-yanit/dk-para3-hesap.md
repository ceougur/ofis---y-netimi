YÜKSEK bulgu YOK, ORTA bulgu VAR (2)

Tam rapor: /home/user/ofis---y-netimi/.claude/worktrees/wf_40d029c7-8b1-2/docs/devir/2.5.5-DEVAM/dk-para3-hesap-rapor.md. Yedek dal claude/ajan-255-dk-para3-hesap, uç ca0533307. Betikler ve ham çıktı /root/destek-ortam/dk-para3-hesap/{betik,cikti} altında, yalnız diskte.

**O-1 (ORTA, K1) Müşteriye verilen Taksit Ekstresi ve makbuzda Alacak Yaz / alışla kapanan tutar yazmıyor.** Şart 1: kartta böyle bir tutar olması.
- Örnek: "Yeni Borç" kartı 900, Alacak Yaz 100, alış 50, karttan 200. İki belgede de toplam 900, tahsil edilen 200, kalan 550; 150 TL açıklamasız. Eski: kalan 700.
- Yer: server/lib/plan-report.mjs:97 ve :221 yalnız iadeyi yazar. Düzeltme: iki yere `nettedNote` ve `nettedBuy` satırı.

**O-2 (ORTA; uç durum süzgecine göre BİLİNEN SINIR önerilebilir) Bir Alacak Yaz iki kartta birden sayılıyor.** Şart 4: taksitli fatura; başka faturaya Mevcut Borç kartı; kartın günü ya da öncesi tarihli, karttan sonra yazılmış Alacak Yaz / alış; taksitli faturadan iade.
- Örnek: 02.09 taksitli fatura 600, 06.09 fatura 500, 13.09 Mevcut Borç kartı 500, aynı gün Alacak Yaz 100, 15.09 taksitli faturadan iade 100.
- Yeni: iki kartta da "Alacak Yaz ile Kapanan 100", Kalan 400 + 400, bakiye 900 (doğrusu 400 + 500). Borcun tamamı kartlardayken 100'lük yeni kart da açılıyor. Eski: 500 + 500, yeni kart RET. Bakiye, Gecikmiş ve taksit satırları eskiyle aynı.
- Yer: server/lib/obligation-queue.mjs:2040-2048 (`trimLeft`). Başlangıçtan kalemin kart taksitlerini kapatmış payını düşmek örneği düzeltti, L28 / L29 / L31'i bozmadı. Yan etkisi: 180 rastgele caride 1'inde Kalan 0 yerine 100 oldu.

**DÜŞÜK**
- D-1 (K3, 4 şart): "Yeni Borç" + Mevcut Borç kartı olan caride, bağsız tahsilattan sonra silinen Mevcut Borç kartı geri yüklenmiyor (409, eskiden 200). Tek kartta ve iki Mevcut Borç kartında 2.5.4 de reddediyor. Çıkış: kalan borca yeni kart. BİLİNEN SINIR önerisi.
- D-2 (K5): devirli dosyada Ocak iadesi + dönen çek + kalan tahsilattan sonra kart "fazla 100,00" yazıyor; bakiye, Kalan ve sınır doğru (plans.mjs:598). Eski kodda denenmedi. BİLİNEN SINIR önerisi.
- D-3: mobil Tahsilat, Alacak Yaz / alışla tamamen kapanan kartı artık listelemez (client/mobil/yazma.js:64; koddan okundu, ekran açılmadı).

**Hükümler**
- K1 çürütüldü, dar: O-1, O-2 ve farktan önce de olan S-1, S-2, S-3.
- K2 ayakta: eski ↔ c4a177cd7 351, eski ↔ birleşik ağaç 140 rastgele cari; tek ayrılan D-1. İki Mevcut Borç kartı + iadeli carilerde yalnız bakiye karşılaştırıldı.
- K3: istisnalar O-2 (fazla açar) ve D-1 (geri yüklemeyi reddeder).
- K4 ayakta.
- K5: 300 ikiz cari + 2.5.4 ile devredilmiş 90 cari. Tahsilatın faturaya bağlanamadığı cariler dışında bakiye, Kalan ve taksitler ikizle aynı (2.5.4 dosyasında Devri Yenile'den sonra). Ayrılan: D-2 ailesi ve birkaç caride kapanışın adı.
- K6 ayakta: iki devir seçeneğinde de özet satırı aday değil, istekle 409; açık kalem kabul.
- T1: L20, O-2 ile yeşil kalır; ekstre ve makbuz hiçbir yeni testte yok. Mutabakat motoru yeni kart sınırını programın kendi Kalan'ından okuyor (motor.mjs:211, 781).
- Hız: 100 kartlı caride bulgu yok (en çok yaklaşık 0,38 sn).

**Karar çelişkisi:** eski kararlarla yok; O-2 "bir kalem kartlara toplam tutarından fazla sayılmaz" kararına aykırı. **KULLANICIYA SORULMALI:** yok.

**SONRAKİ SÜRÜME**
- S-1 (öncelikli, 2.5.4'te de var): fatura 500 iki Mevcut Borç kartına (250 + 250) bölünüp 300 iade edilince Gecikmiş, vadesi gelmeden 200 oluyor; ikinci kart Kalan 200, taksitleri 0.
- S-2 (2.5.4'te de var): taksitli faturanın iadesi başka faturanın kartından taksit kesiyor (Kalan 500, taksitler 400).
- S-3 (2.5.4'te de var): stoktan iade görmüş faturanın kartında, faturaya bağlı tahsilat Kalan'ı düşürmüyor (bakiye 200, Kalan 300).
- S-4 (2.5.4'te de var): 2.5.4 ile devredilmiş dosyada Devri Yenile'den önce yazılan Ocak iadesi "Tahsil Edilen" görünüyor; Devri Yenile düzeltmiyor.
- S-5: "Sadece Bakiyeyi Aktar" ile devirde geçen yılın Alacak Yaz / alış payı 2.5.5'te de "Tahsil Edilen"de kalıyor; bilinen sınır cümlesine eklenmeli.
- S-6: "Kapatılacak Fatura" listesi devirli dosyada bazı geçen yıl faturalarını göstermiyor, ikiz gösteriyor.

**DOĞRULANMADI:** i103 H31'de ve Devri Yenile'den sonra üç caride (e201 H3, H34; e202 H21) kapanış adının ikizden ayrılma nedeni; Kalan ve bakiye aynı.

**DENENMEYEN:** ekran, mobil özet, Excel, Taksit Vadeleri ve Geciken Taksitler raporları, L16'nın para alınan yarısı, L18, L24, L25, L30, eski mahsup kayıtlarının Devri Yenile'si, kısmi şüphelili ikiz, ikinci yıl devri, saat dilimi ayrımı.
