YÜKSEK bulgu YOK · ORTA bulgu VAR (2). İkisi de (B) uyarı yazısında ve yalnız veri tabanına dışarıdan yazılmış bozuk Değersiz satırında. (A) KDV payı kutusunda YÜKSEK / ORTA YOK.

**ORTA-1: Bozukluk iki ya da daha çok müşterideyse yazılan yol çalışmıyor (K3'e ve "çalışan yolu yazar" kararına aykırı). 2 şart: bozuk satır + en az iki müşteri.**
- Yazı "önce bu satırı silin" diyor. Tek müşteride silme 200 ve uyarı kalkıyor; 2 müşteride iki silme de, 5 müşteride beşi de 409: "İşlem geri alındı … yöneticinize bildirin".
- Borç–şüpheli uyarısındaki "tarihini düzeltin" yolu da 2 müşteride 409.
- Neden: kapı sapmayı sayısıyla tanıyor (server/lib/integrity.mjs:1134, 1224), sayı azalınca da "yeni sapma" sayıyor. 409 v2.5.4'te de var, gerileme değil; yeni olan, çalışmayan yolun yazılması.
- En küçük düzeltme: birden çok müşteride yazı bunu söylesin.

**ORTA-2: Kalan sayısı yanlış (hücre 5). 3 şart: bozuk satır + en az iki müşteri + satır hem kalanı hem borcu aşıyor.**
- 5 müşteride "(ve 7 satır daha)" yazıyor, beklenen "ve 2 cari daha". 2 müşteride ikisi de yazılıyken "(ve 1 satır daha)" diyor.
- Neden: müşteri değil cümle sayılıyor (integrity.mjs:104–113). Düzeltme: müşteriye göre toplayıp "cari" yazmak.

**DÜŞÜK**
- D1 (gerileme): "Depo Yapı (S12)" adlı müşteri "Depo Yapı" yazılıyor (integrity.mjs:103).
- D2: Aynı adlı iki müşterinin aynı gün ve tutardaki satırı tek görünüyor; BİLİNEN SINIR önerisi.
- D3: Tarih yarımken başka pencereye geçilirse işaret kalkıyor (odak olayı benzetimle; eskide de kalkıyordu); BİLİNEN SINIR önerisi.
- D4: Tarih yazılırken istek ağda koparsa işaret kalkıyor; eskiyle aynı.

**Hücreler:** 1–4 beklenen gibi. 1'de beş hızda da pay 1.000 yazıldı; eski kodda 0,8 / 1 / 2 sn'de 0 (0,60 eskide koşulmadı). 5: tek müşteride uygun, beş müşteride ORTA-1 ve ORTA-2.

**İddialar**
- K1: TUTAR (D3, D4 dışında); yavaş yazımda en çok 8 istek, eskide 7.
- K2: TUTAR, yalnız kod okumasıyla: ortak tarih yardımcısı değişmedi.
- K3: Denetim sonuçları TUTAR (ipucu dışı 83 satır eski ↔ yeni aynı). "Yol uygulanınca uyarı kalkar" yalnız tek müşteride doğru.
- T1: Kalan sayısını bilerek bozan mutant yeni (B) testini 8/8 geçti; yolu uygulayan testler tek müşterili.

**Karar çelişkisi:** (A)'da aykırı karar bulunmadı (anahtar sözcükle arandı). ORTA-1, koddaki "sayı büyümedikçe yazımı engellemez" kuralına (server/lib/bank/doubtful.mjs:716) uymuyor.

**KULLANICIYA SORULMALI:** İki müşterinizin değersiz alacak satırı bozuk; program "satırı silin" diyor, silince "kaydedemem" diyor.
- A) Şimdi yalnız yazı düzelsin ("destek isteyin"), silmeye izin sonraki sürüme. ÖNERİM: kapı para çekirdeği, son adayda değişmesin.
- B) Program hatayı azaltan silmeyi şimdi kabul etsin (kapı değişir, yeniden tam test).
- C) Uç durum böyle kalsın (BİLİNEN SINIR).

**SONRAKİ SÜRÜME:** kapının azalan sapmayı reddetmesi; "kaydını açıp düzeltin" cümlesi (kartta düzeltme düğmesi yok); kilitli dönemdeki bozuk satırda uyarının kilidi söylememesi.

**DOĞRULANMADI:** bozuk satırın dışarıdan yazım olmadan oluşması (v2.5.0'da tek sıra denendi, 400 ile reddetti); D3'ün gerçek pencere değişiminde görülmesi.

**DENENMEYEN:** takvimden fareyle seçim, yapıştırma, telefon genişliği, öbür formların ekranı, uyarının ekrandaki görünümü, 2.5.4 ile devredilmiş dosyada (B), hız ölçümü.

Yedek dalı: claude/ajan-255-dk-son-6, ucu c535fdf4d. Rapor: docs/devir/2.5.5-DEVAM/dk-son-6-rapor.md. Betikler ve ham çıktılar: /root/destek-ortam/dk-son-6-ajan/. Süren koşu yok.
