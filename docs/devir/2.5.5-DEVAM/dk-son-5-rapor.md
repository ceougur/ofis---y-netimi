YÜKSEK YOK · ORTA bulgu VAR (3): KDV payı doğru hesaplanabilen müşteride susuyor (GERİLEME) · bozuk Değersiz satırında uyarı müşteriyi yazmıyor · tarih yavaş yazılınca kutunun işareti sessizce kalkıyor.

# Dar kontrol son-5 (kod 6adb18b26; A 151fa3e44..46e427aef · B f1c49b805..05b38aaab)
Betikler: docs/devir/2.5.5-DEVAM/dk-son-5/ (kos.sh ile; ham çıktı /root/destek-ortam/dk-son-5/*.txt).

## ORTA-1 — "Hesaplanmaz" kuralı payı bilinen müşteride de susuyor (K1; GERİLEME)
En küçük örnek (C3): 10.11.2026 A 5.000 + 1.000 ve B 5.000 + 500; 01.12'de ayrı ayrı şüpheliye (6.000 ve 5.500); 10.12'de A'nın kaydı kutuyla tamamen Değersiz; devir; 20.02.2027'de B'nin 5.500'ü. Elle 500,00 · önceki kod 500,00 · yeni kod 0 ve "Yıl sonu devrinden önce de Değersiz Alacak yazıldığı için kalanın hangi faturadan geldiği ayrılamıyor; KDV payı yok."
Hepsinde önceki kod doğru, yeni kod 0 (TL):
| Hücre | Dosya | Elle = önceki | Yeni | Şart |
|---|---|---|---|---|
| C3 | iki ayrı kayıt, farklı oran, ilki tamamen yazılmış | 500 | 0 | 4 |
| C1 | iki %20 fatura iki kayıtta; yıl içinde ÖDENMİŞ bir %10 fatura | 1.000 | 0 | 4 |
| C5 | aynı; %10 yerine ödenmiş 500'lük Borç Yaz | 1.000 | 0 | 4 |
| C17 | aynı; %10 yerine 150,02 + 30,00'lık küçük %20 fatura (oran 1666 ↔ 1667) | 1.000 | 0 | 4 |
| C2 | TEK alacak; bir kez Şüpheliden Çıkarılıp yeniden alınmış | 500 | 0 | 4 |
| Z1 | iki %20 fatura iki kayıtta; ilk yazım 2027'de, kalan 2028'de | 1.000 | 0 | 4 |
| Z3 | 2026'nın iki kaydı kapanmış; 2027'nin yeni faturası 2028'de | 1.000 | 0 | 5 |
Ortak şartlar: müşteride iki şüpheli kayıt + biri devirden önce yazılmış + kalanı devirden sonra kutuyla yazılıyor; dördüncü şart tablodaki. İlk beşi Devri Yenile'den sonra, yedisi de 2.5.4'ün gerçek koduyla devredilmiş dosyada aynı.
Borç ve Kasa doğru; ama payı aldıracak yol programda görünmüyor (kutu kapalı, işaretli istek 400) → UÇ DURUM SÜZGECİ'nin "çıkış yolu varsa" koşulu sağlanmıyor. C17 ve Z1 karar (1)'in kendi "aynı KDV oranında fatura" hâline, C2 "tek şüpheli kaydı var" hâline aykırı.
Kök neden, server/lib/bank/doubtful-vat.mjs carriedUnclear: oranlar yılın BÜTÜN faturalarından (ödenmişler dahil) ve kuruşa yuvarlanmış KDV'den; "faturasız borç" araması ödenmiş Borç Yaz'ı ve önceki devrin kalemlerini de sayıyor; kayıt sayısı çıkarılmış / kapanmış kayıtları sayıyor; bütün arşiv yıllarına bakılıyor, kaydın o yılda var olup olmadığına bakılmıyor.
En küçük düzeltme: yalnız bu kaydın bulunduğu arşiv yılı; yalnız o yıl şüpheli kayıtların tuttuğu borçların oranı; oran 1 kuruşluk payla karşılaştırılır; devir kalemi faturasına bağlanabiliyorsa faturasız sayılmaz; çıkarılmış kayıt sayılmaz. C3 ayrıca ilk kaydın saklı dökümünü okumayı ister.

## ORTA-2 — Hücre 7 tutmuyor: uyarı müşterinin adını yazmıyor, "(S270)" yazıyor (K5)
Kayıt 500; Değersiz satırı dışarıdan 600 yapılır (tahsilat yok), program yeniden açılır. 1 şart: bozuk satır.
- Önceki: ipucu yok. Yeni, AYNEN: "Değersiz Alacak satırı: kaydın kalanını 100,00 TL aşıyor (…); tahsilatı değersiz satırından sonraki tarihe yazın ya da önce değersiz satırını silin; Değersiz Alacak satırı 25.10.2026 600,00 TL: yazıldığı andaki sınırı (500,00 TL) aşıyor — … (S270). Ne yapmalı: cari kartındaki Şüpheli Alacak kaydını açıp düzeltin."
- Ad yok; tahsilat olmadığı hâlde tahsilattan söz ediyor; "(S270)" iç kod. Satır tahsilattan sonraki günlüyse de aynı. Satırı silmek 200 döner ve denetim yeşile döner, yani doğru yol öbür cümledeki.
- Neden: server/lib/integrity.mjs doubtfulRecordsHint, sorunların HEPSİNDE figure arıyor; doubtful.mjs'in ":outside" sorununda figure yok. Farkın testi satırı tahsilattan ÖNCEKİ güne koyduğu için bu yola girmiyor.
- Düzeltme: ":outside" sorununa figure (müşteri, gün, tutar); öbür örneklerin başına müşterinin adı, "(S…)" silinir.
- Ağırlığı azaltan: v2.5.0, v2.4.9, v2.3.0'ın gerçek koduyla beş sırada böyle satır OLUŞMADI; yalnız dışarıdan yazımla üretildi.

## ORTA-3 — Tarih yavaş yazılınca işaret sessizce kalkıyor (K4)
Kutu işaretlenir, Tarih 20.10.2026 tuş arası 900 ms ile yazılır (şüpheli kayıt 10.10) → program 05.01, 05.10, 02.10, 20.10 günlerini sordu → işaret kalktı → Kaydet: 8.000 yazıldı, KDV payı 0 (elle 1.000,00). Onay metninde KDV cümlesi yok. 3 şart: kutu önce, tarih elle, tuş arası 0,7 sn'den uzun. Çıkış yolu var: satır silinip yeniden yazılır.
Önceki kod: aynı kayıp 180 ms'de ve ok tuşlarında da vardı (vat_minor 0); yeni kod ikisini kapatıyor, yavaş yazım kalıyor. Gerileme DEĞİL, iddia tam karşılanmıyor.
Neden: HOF.dateEntry 700 ms bekliyor (client/assets/hof-core.js:334); client/assets/hof-accounts.js:1882 refresh()'i "yazılıyor" bilgisi olmadan çağırıyor. Düzeltme: odak hâlâ tarih kutusundaysa refresh(true) — tutarda zaten böyle; Kaydet payı yeniden okuduğu için yanlış pay yazılmaz.

## DÜŞÜK
- D1 (K3; 4 şart, BİLİNEN SINIR önerisi): karışık oranlı fatura (%20 + %1), 5.000 kutulu yazılıp silinir, %20'lik kalem iade edilir, geri yükle → 409 doğru, ama "silindikten sonra yazılan Değersiz Alacak satırında alındı" yanlış (öyle satır yok). Yeniden yazmak çalışıyor (49,50).
- D2 (K2; 6 şart, BİLİNEN SINIR önerisi): hücre 1'in dosyasında ilk kayıt 2027'de Şüpheliden Çıkarılıp yeniden alınırsa 583,33 (elle 1.000); yeni kaydın devir izi yok. Önceki kodda da böyle.
- D3 (K5): satırı kaybolmuş başlıkta "(doubtful_writeoff)" görünüyor, müşteri adı yok. Dört carinin 120'si eksiyse üçü yazılıyor, dördüncüsünden söz edilmiyor.

## İddialar
- K1 ÇÜRÜTÜLDÜ (ORTA-1). Devirsiz dosyada kural devreye girmiyor.
- K2 DAYANDI, D2 dışında: tek kayıt, taksitli + açık fatura, sonradan doğan erken vadeli fatura, araya tahsilat, iade, devirden önce Ocak'ta yazım, üç yıla yayılan tek kayıt doğru.
- K3 DAYANDI, D1'in cümlesi dışında: hücre 4 ve 5 tutuyor (409'un yolu 916,67 + 537,88; 500 + 500); kutusuz, kuruşlu, aynı oranlı satırlar ve cari hareketi denendi.
- K4 ÇÜRÜTÜLDÜ (ORTA-3). 180 ms + doğrudan Enter, 1,5 sn yavaş ağ, tutar → tarih → kutu, tarihten hemen tutara, ok tuşları doğru; onaydaki pay = yazılan pay.
- K5 ÇÜRÜTÜLDÜ (ORTA-2). Denetim sonucu değişmiyor: uyari.mjs'in bütün durumlarında kod, sayı, düzey ve Sonuç satırları iki kodda aynı. Kilit yolu üç dosyada zorlamasız uygulandı, fark kapandı.
- K6 DENENMEDİ (süre ölçülmedi). Yeni okumaların sorgu planı dizinli.
- T1 EKSİK: ORTA-1'in yedi hücresi, ORTA-2'nin günü ve 0,7 sn'den yavaş yazım testlerde yok; farktaki testler okundu, hiçbiri bu üç davranışı sınamıyor.

## Karar çelişkisi
S-MMI-5 = A "işaretlenince pay faturadan orantılı … yalnız faturalı alacakta" diyor; faturalı alacakta payın yazılmaması bu metinde yok, baş mimar kararı (1) ile geldi → aşağıdaki soru. Kilit yolu eski kararla uyumlu (docs/2.5.1-IS-LISTESI.md:273: alt defter farkı "Kilidi Aç → Yeniden Kilitle ile temizlenince geçer").

## KULLANICIYA SORULMALI
Bir müşterinin iki faturası ayrı ayrı davalık; birini 2026'da değersiz yazdınız, öbürünü 2027'de yazıyorsunuz. A (öneri): program faturası belli olanlarda KDV payını hesaplasın, yalnız gerçekten ayıramadığında sussun. B: uç durum böyle kalsın (BİLİNEN SINIR); o satırda KDV payı alınamaz.

## SONRAKİ SÜRÜME (önceki kodda da var)
İki müşteride birden bozuk Değersiz satırı ya da eksi 120 varsa kapı birinin düzeltilmesini bile 409 ile reddediyor (satır silme, tarih düzeltme, tahsilat silme; 120'de Şüpheliden Çıkar da). Yeni cümlenin yolu o dosyada uygulanamıyor; tek müşteride çalışıyor. Yalnız dışarıdan yazımla üretildi.

## DENENMEYEN
K6'nın büyük dosyada süresi · Yönetim › Sistem satırının ekranı (admin.js okundu, metin API'den) · serbest meslek makbuzu karışımı · eksik donmuş satır, Kasa açılışı uyarısı ve Kural Farkı fişi olan dosyada yazı (donmuş satırı tetikleyici sildirmedi) · gerçek takvim penceresi (değer doğrudan verildi) · Windows · TZ=Europe/Istanbul ayrı koşusu.
