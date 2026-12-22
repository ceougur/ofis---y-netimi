GERİLEME / KARARA AYKIRI bulgu VAR — yalnız 1 DÜŞÜK (gönderim defteri başka süreçte kilitliyken devir programı dondurur); YÜKSEK / ORTA YOK. "Kimse iki kez almaz, kimse çıkmazda kalmaz" iddiası çürütülemedi.

# dk-devirwa — dar kontrol raporu
Program 112c03d62 (t254-dalga1); fark t254-taban..26e613525; eski kod /root/destek-ortam/ana-yk/son3. Betikler ve ham sonuç satırları: dk-devirwa-betik/ (çalışan hâli /root/destek-ortam/dk-devirwa).

## Bulgu
### B1 — DÜŞÜK: defter kilitliyken 002'nin devri, süren her toplu iş için bütün programı 10 sn dondurur
- Dayanak: görevdeki iddia "devrin kendisi hiçbir koşulda bundan etkilenmez". İş emri §3/3 ("Hata fırlatırsa yakalanır, günlüğe yazılır, devir TAMAM kalır") sağlanıyor: sonuç doğru, süre değil.
- Yeniden üretim (`b.mjs kilit`): 002'de n süren iş → devir takas-canli adımındayken ayrı süreç whatsapp-gonderim.sqlite'ta BEGIN IMMEDIATE tutar → devir biter.

| süren iş | eski: devir / olay döngüsü en çok | yeni: devir / olay döngüsü en çok |
|---|---|---|
| 1 | 820 ms / 22 ms | 11.066 ms / 10.014 ms |
| 4 | 795 ms / 23 ms | 41.007 ms / 40.113 ms |

- Devir ikisinde de "done"; işler durmaz (iş emri §9'daki bilinen sınır: defter yazılamazsa iş sürer). Olay döngüsü tutulduğu için bu sürede program hiçbir isteğe yanıt veremez.
- Neden: server/lib/whatsapp/defter.mjs stopCompany (:546) her işi ayrı yazar, stopBatch hatayı yutup false döner, döngü sürer; her yazım busy_timeout'u (server/lib/db.mjs:5, 10.000 ms) eşzamanlı bekler. Çağıran: server/routes/devir.mjs:686.
- Olasılık düşük: kilidi dışarıdan bir süreç 10 sn'den uzun tutmalı.
- En küçük düzeltme: stopCompany'de ilk yazım düşünce döngüden çıkmak (en çok 10 sn) ya da önce kısa kilit sınaması. SONRAKİ SÜRÜME bırakılabilir.

## Denenen
(a) KİME KAÇ KEZ — kendi modelim; sahte Meta'nın gerçekten aldığı ileti kişi kişi sayıldı. 26 tohum, 331 dizi (002: 187; 001: 144, yeniden açılışlarla), 3.128 adım, 1.566 ileti; 220 uygulanan + 63 duran devir, 84 Yenile, 204 Geri Al, 63 geri yükleme, 316 Yine de Gönder, 74 Meta Bekletti bildirimi, devir başlarken Meta'da bekleyen 51 istek (kabul / ret / yanıtsız).
- İzinden fazla ileti alan 0; ulaşılamayan 0; yanlış elenen 0; devirden sonra eski işten giden ileti 0; durmuş işte Devam Et 125 denemede hep reddedildi.
- 5 kişide geç gelen ret "Sonucu Belirsiz" kaldı (iş emri §9'daki bilinen sınır); Yine de Gönder ile ulaşıldı.
- Düzeneğin dişi: aynı betik eski kodda (tohum 201, 10 dizi) 14 fark verdi; örnek "devirden sonra eski iş 3 ileti gönderdi".
- İlk sürüm modelim yanlış fark verdi (tohum 1'de 6): iş dosyadan gidip belirsiz deneme yalnız defterde kalınca kişi elenmiyor. Bu, kullanıcının 31.10.2026 kararı (queue.mjs ön izleme içindeki not); model düzeltildi, fark kapandı. Sayılar düzeltilmiş modelindir.
- Kalan 1 fark (tohum 204, dizi 3) iş adıyla ilgili: bkz. DOĞRULANMADI.

(b) YARIŞ
- Süreç ölümü (002), beş adım: kapat / arsiv → devir uygulanmadı, iş sürdü, 1'er ileti. canli / kayit → devir uygulandı, defter yazılmadan ölündü, iş sürdü, 1'er ileti (§9 sınırı). rapor → Durduruldu (Devir), yeni gönderimle 1'er ileti.
- 001: devir açılışta uygulandı ama defter yazılamadı → iş sürdü, 1'er ileti (aynı sınır; §9 süreç ölümünü yalnız 002+ için yazıyor, 001'in açılışı eklenmeli).
- İki şirket: 001 yeniden başlatma beklerken 002'nin ön izlemesi 503 ve açık nedenle reddedildi; yeniden açılıştan sonra 002 devredildi, üç iş de Durduruldu (Devir), 0 ileti.
- Kip sürerken açılan 002 + Meta'da bekleyen istek: geç kabul → Meta Kabul Etti, 1 ileti; geç ret → Sonucu Belirsiz, Yine de Gönder ile 1 ileti; sıradaki kişi yeni gönderimle 1 ileti.

(c) DEVİR ETKİLENMEZ
- 5.001 kişilik kuyruk (kişiler dosyaya SQL ile çoğaltıldı): devir yeni 1.133 ms, eski 1.100 ms; döngü en çok 33 / 13 ms; devirden sonraki ilk istek 348 / 315 ms; 5.001 kişi Durduruldu. Tek ölçüm, makinede başka yük varken.
- Devirli dosyada 84 satır sayısı / para toplamı takas anında eski ve yeni kodda aynı (fark 0); canlı dosya = doğrulanan kopya.
- Kilitli defter: B1. Bozuk defter: SONRAKİ SÜRÜME.

(d) DURAN DEVİR: rastgele sıradaki 63 duran devirden (hesap tutarsızlığı / takas kesintisi) sonra modelden sapma yok; kaçında süren iş olduğu ayrıca sayılmadı.

(e) CÜMLELER: ekran görüntüsüne bakıldı — ön denetim uyarısı, Gönderimler listesi, iş ayrıntısı (yalnız Kapat): açık Türkçe, doğru yer. Görüntüler paketin kendi ekran senaryosuyla alındı (16 geçti; kanıt sayılmadı).

(f) Bitmiş iş ve Sonucu Belirsiz kişi rastgele sırada korundu. Bir şirketin devrinde öbürünün süren işi koşulmadı (iş emri hücre 4 ve 19, ana oturumda).

## Baş mimar yorumları
- K2 (durma anı = uygulanma): UYGUN — uygulanan 220 devirde durdu, duranlarda sapma yok.
- K3 (önce Gönderiliyor sonuçlanır): UYGUN — Meta'da bekleyen 51 istekte çift ileti 0.
- K4 (defterin nedeni): UYGUN — Meta Bekletti kişisi devirden sonra elenmedi.
- K5 (Yenile durdurmaz, Geri Al 'Geri Yükleme'): UYGUN — 84 Yenile, 204 Geri Al; tek ad farkı DOĞRULANMADI'da.
- K6 (ön denetim cümlesi): UYGUN — ekranda okundu.

## KULLANICIYA SORULMALI
Yok.

## SONRAKİ SÜRÜME
- B1 (yukarıda).
- Defterin olay sayfası bozuksa program açılışta düşüyor ("database disk image is malformed", app.mjs openWhatsappCompanies → liveCompanies). Eski kodda da aynen; bu paketten değil.
- İş ayrıntısında "Durduruldu: Durduruldu (Devir): …" tekrarı; istemcinin önceden var olan kalıbı.

## DOĞRULANMADI
- Tohum 204, dizi 3: 131049 ile yeniden açılan iş, Geri Al'dan sonra "Tamamlandı" görünüyor; modelim "Durduruldu (Geri Yükleme)" bekliyordu. Açıklamam: dönen devir öncesi dosyada iş zaten bitmişti, toparlama yalnız süren / duraklatılmış işe bakar. Eleme ve ileti sayısında fark çıkmadı. Tek başına yeniden üretilmedi, eski kodda koşulmadı.

## DENENMEYEN
- 001'in açılışında kilitli defter (B1'in 001 karşılığı). Windows. Gerçek süreç öldürme (ölüm, programın test kancasıyla adımda durdurulup yeniden açılarak kuruldu).
- Bozuk hazırlık dosyasıyla 001 açılışı (iş emri hücre 18 benzerini ana oturum koşuyor).
- Devir Raporu dosyası açılıp okunmadı (kodda ön denetim uyarılarını basar: report.mjs:257). Devam Et reddinin cümlesi yalnız kodda okundu; yanıt kodu 409 koşuldu.
- Zamanlanmış gönderim: kuyrukta ayrı bir özellik olarak bulunamadı; sınırda bekleyen kişi yalnız ekran senaryosunda görüldü.
