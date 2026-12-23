GERİLEME / KARARA AYKIRI bulgu VAR (1 bulgu, ORTA). YÜKSEK YOK: yanlış kişiye, yanlış tutarla ya da yetkisiz ikinci ileti üretilemedi.

Ağaç t254-birlesik5 (4c11bbc1f); eski kod t254-birlesik4. Betikler ve günlükler: /root/destek-ortam/dk-oh/betik; ekran görüntüleri: /root/destek-ortam/dk-oh/ekran.

## B1 — ORTA — "N kişiye bu dönem daha önce gönderildi" sayısına Tedarikçi / Şüpheli / Söz nedeniyle elenen kişiler de giriyor
- Aykırı olduğu cümle (C5C-ILKE-TASLAK 2.5, AYNEN): "\"Daha Önce Gönderildi\" uyarısının sayısına bu nedenlerle elenen kişi girmez (Y20-17 düzeni)."
- Yer: server/lib/whatsapp/queue.mjs:698 (`sentBefore` yalnız "Zaten Kuyrukta" ve "Sonucu Belirsiz"de yazılmıyor), sayım :789, ekran client/assets/hof-whatsapp-api.js againBox.
- Yeniden üretim (d.mjs, bölüm 1): taksiti gecikmiş 5 kişiye sabah hatırlatma gider; öğlen birine söz, birine şüpheli kaydı girilir, biri Tedarikçi yapılır, biri borcunu öder; aynı 5 kişi yeniden seçilir.
  | | "daha önce gönderildi" sayısı | "Yine de Gönder" seçilince gidecek |
  |---|---|---|
  | eski | 5 (4 gerçek + 1 borçsuz) | 4 |
  | yeni | 5 | 1 |
- Ekranda: tek "daha önce gönderilen" kişi sözlüyken de soru çıkıyor. Gönderilecek kişi kalmayan seçimde "5 kişiye … gönderildi, yeniden gitsin mi?" yazıyor, "Daha Önce Gönderildi" ile elenen ise 1 (ui.mjs, 5. adım).
- Etki: yanlış ileti gitmez; kullanıcı yanlış sayı görür ve seçimi o kişilerde sonuç vermez. Borçsuz kişinin sayılması eskiden de vardı.
- En küçük düzeltme: 698'deki listeye Tedarikçi, iki etiket ve "Gecikmiş Borç Yok" eklenir. "Yine de Ekle" ile etiketi aşılan kişi "Daha Önce Gönderildi" nedenine düştüğü için sayılmaya devam eder. Yan etki: elenen satırdaki "Daha önce: …" bilgisi de kalkar.

## Sınanan ve bulgu çıkmayan
- (a) KİME ve tutar: rastgele 400 cari × 2 tohum (11, 12). Neden, elle ekleme sonrası neden, elle ileti tutarı ve giden iletinin vade / tutar / bakiyesi cari kartıyla karşılaştırıldı: fark 0; giden 109 ve 117, beklenen aynı; Meta isteğinde iz sızması 0.
- (b) KAÇ KEZ: rastgele sıra, tohum 2–9 × 260 adım (+ tohum 1 × 120): yetkisiz aynı gün ikinci ileti 0, izsiz etiketliye ileti 0, çıkmaz 0. İçinde ödeme, söz, şüpheli, tür değişikliği, kapanıp açılma, gün dönmesi, Meta Bekletti, yanıtsız istek, Yine de Gönder ve Yeniden Dene var.
- Meta Bekletti ve günlük sınır beklerken gelen yeni etiket gönderim anında atlıyor. Yedekten geri yükleme sonrası ileti sayısı 4'te kaldı, aynı gün "Daha Önce Gönderildi", ertesi gün serbest.
- (c) YARIŞ: aynı anda iki gönderimde kişi başına iki iş yok; Yine de Gönder'e iki kez → bir 200, bir 400; bekleyen işe yeni etiketle basınca iş yeniden kullanıldı. Önizlemeden sonra gelen şüpheli kaydı → 4 yerine 3 gitti, kişi "Atlandı".
- (d) İz: Meta değişkenlerinde ve iş görünümünün `params` alanında yok; kişisel veri silmede gidiyor.
- (e) 2.5.3'ün gerçek koduyla açılan 12 iş güncellendi: sözlü / şüpheli / tedarikçi atlandı, faturalı 1.500 ile gitti, belirsizler güncel tutarla gitti, başarısız sözlü açıklamalı 400 aldı.
- (f) Bozuk istek: 12 bozuk `manual` biçimi, bilinmeyen / başka şirketin carisi, yanlış tür, 5.001 cari → 500 yok. Yetkisiz üç rol → 403, tutar sızmadı.
- (g) Ekran 1440 ve 390 px: kutu fare, Boşluk ve dokunuşla çalışıyor; hızlı art arda işaretleme doğru (4 gönderilecek); yüklenirken Gönder kapalı; yatay taşma 0. Hepsi elenince "Yine de Ekle" yolu yazıyor.
- (h) Ekstre: 9 ileti ve 8 PDF özeti eski kodla aynı. Tek fark iş görünümünde boş `manual: []` alanı.
- (i) 5.000 cari önizleme: yeni 1.360 / 1.036 / 1.013 ms, eski 1.450 / 1.121 / 1.103 ms (yük 3,4–4,2; ölçüm kilidi alınmadı, yalnız kaba karşılaştırma).

## Baş mimar yorumları
1. Devirlide farklı "N kalem": denenmedi, hüküm yok.
2. Onaysız yanıttaki ek neden alanı: uygun; pencere cümlesi ondan doğru kuruluyor.
3. Vadesi belge günüyle aynı kalem "vadesi yazılmamış" sayılır: kodda öyle (server/routes/accounts.mjs waFacts); yalnız bilgi satırını etkiler, kabul.
4. Tedarikçide düğme basılabilir, sunucu reddeder: sunucu 400 "Tedarikçi: 1" verdi, ileti gitmedi; kabul (pencere cümlesi ekranda görülmedi, koddan okundu).
5. "N cari yeni" elle eklenenleri de sayar: doğrulandı (tohum 11: 54 → 66); "gönderilecekler içinde" tanımına uyuyor, kabul.

## KULLANICIYA SORULMALI
Yok.

## SONRAKİ SÜRÜME
Yok.

## DOĞRULANMADI
- Tohum 12'de bir caride kendi basit kapama hesabım (en eski vade önce) kartla uyuşmadı: 900 (04.09) + 600 (11.10), ödeme 950 → ben 0, kart 550 gecikmiş. İleti kartla aynı; kapama sırası bu farkın dışında olduğundan nedeni araştırılmadı.
- "Gecikmiş Borç Okunamadı" nedeni gerçek programda ortaya çıkarılamadı.

## DENENMEYEN
- Devirli dosyada rastgele cariler ve devir arşivi; bir yıl dolumu; gönderim kaydının PDF / Excel ya da dışa aktarımı.
- Rastgele sıranın içinde yedekten geri yükleme (yalnız yönlü senaryoda). Geç teslim bildirimi denemelerimin hepsinde iş "Sonucu Belirsiz" kaldı; nedeni araştırılmadı, bu dal sınanmış sayılmaz.
- Yetkili ama yönetici olmayan rolle gönderim (denenen roller 403 aldı).
- Gerçek Meta, Windows, elle (wa.me) metnin ekranı.
