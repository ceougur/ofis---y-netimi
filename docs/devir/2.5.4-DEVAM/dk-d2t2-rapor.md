GERİLEME / KARARA AYKIRI bulgu: YÜKSEK YOK; 1 ORTA VAR (yenileme bittikten sonra silinmiş evrak geri yüklenirse yanlış neden yazılır).

Fark `t254-d1t2..t254-yen3`. Betik: `dk-d2t2-sinif.mjs.txt` (199 hücre: 95 ölü, 104 süren kayıtlı; iki şirket — devirli ve devredilmemiş ikiz). Günlükler `/root/destek-ortam/dk-d2t2/*.log`.

## ORTA-1 — Geri yüklenen çek / senet 'fatura silindiği için' diyor; fatura silinmemiş
- Aykırı: "nedenini kullanıcıya açıkça türkçe yazsın program" (ruhu; ileti devir durağı değil, Silinenler'in yanıtı) ve S-KD3-3 "devirli = devirsiz".
- Üretim: Aralık faturası 1.000, açık → devir → 08.01.2027'de devir kalemine bağlı 400'lük çek → çek silinir → Devri Yenile'de fatura iptal (ya da tam iade / tam tahsil / carisi değişir) → Bitir geçer →
  Yönetim › Silinenler'den çek geri yüklenir.
- Yeni kod: "… geri geldi. Kapatacağı fatura silindiği için faturaya bağlanmadı; otomatik kapamaya girer." 40 evrak hücresinin 32'sinde. Fatura silinmedi; tam tahsil / tam iade hücrelerinde iptal bile değil.
  İkiz: 25 hücrede yalnız "… geri geldi."; 7'sinde "Kapatacağı FIS… faturası artık bu evrakla kapatılamadığı için …". Eski kod: bu yenileme durduğundan durum oluşmuyordu.
- Yan etki (3 hücre: alış × tam iade × çek / senet / iki ölü kayıt): geri yüklemeden sonra ikizde 'Açık Alacak' ve gecikmiş 400,00, devirlide 0,00. Cari bakiyesi (400,00), 320, 103 ve Mutabakat iki dosyada aynı.
  İkizde evrak kapalı alış faturasına bağlı kaldığı için iade açıkta kalıyor.
- Neden: `server/lib/devir/renew.mjs` 5. adım kalemi kalmayan bağı '' + arşiv başvurusuna çevirir, ama `bonds` döngüsünden; ölü bağ artık o kümede yok. Silinmiş evrakın `cheque_events.invoice_id`'si olmayan
  kaleme bakar (ölçüldü: 22 evrak, 16 iptal iade); `server/routes/cheques.mjs:1104-1121` faturayı bulamayınca 'silindiği için' der. Program faturayı iptal ederken bu bağı boşaltır (`server/routes/invoices.mjs:3911-3913`).
- En küçük düzeltme (DENENMEDİ): `bondsOfNewYear` ölü satırı `olu: true` ile döndürsün; `renewConflicts`'e yalnız süren satırlar, 5. adımın döngüsüne hepsi verilsin.
- Etki sınırlı: para, defter ve yenilemenin kabul / ret sonucu doğru; bu sürümde mi sonraki sürümde mi, ana oturumun kararı.

## İddialar
1. Yenileme bittiği anda DOĞRU: 44 hücre eskide durup yenide geçti, hepsi ikizle aynı. Evrak sonradan geri yüklenirse ORTA-1.
2. DOĞRU: süren kaydı olan hiçbir hücre açılmadı (eskide 102 çakışma, yenide 56). Aradaki 46'nın 44'ü ölü; 2'si 'çek silinmiş + süren iade' ve yenide yalnız iade iletisiyle duruyor.
3. DOĞRU: 56 çakışma tek tek okundu; '0,00 TL', iç kod, İngilizce yok; tutarı olan varsa o, yoksa 'çek / senet' / 'iade faturası' yazıyor.

## Sınıf tablosu (eski → yeni; is = iptal · tam iade · tam tahsil · küçültme (200) · cari değişti)
| Yeni yıl kaydı | Sonuç |
|---|---|
| İptal iade: açık, alış | 4 işte durdu → geçti; küçültme ikisinde de geçti |
| İptal iade: kısmi tahsilli | 4 işte durdu → geçti; cari değişimini program reddediyor (ikizde de) |
| İptal iade: taksitli, Mevcut Borç kartlı, kapalı | geçti → geçti |
| Silinmiş çek (açık, alış, kısmi), senet (açık, alış), cirosu geri alınıp silinmiş çek, iptal iade + silinmiş çek | durdu → geçti (küçültme: kısmide durdu → geçti, öbürlerinde geçti → geçti) |
| Silinmiş iade, silinmiş tahsilat / ödeme | geçti → geçti |
| Süren iade (5 fatura türü), iptal edilip yeniden girilen iade | durdu → durdu (iade iletisi) |
| Süren çek / senet (alınan, verilen, ciro, tahsil edilmiş, silinip yeniden girilmiş) | durdu → durdu; küçültmede geçti → geçti (bilinen) |
| Nakit, havale, POS, ödeme, mahsup iki yön, silinip yeniden girilen tahsilat | durdu → durdu (küçültme dahil) |
| İki kayıt (biri geçersiz): iki iade, iade + çek, çek + tahsilat, çek + iade, iade + mahsup | durdu → durdu; ileti SÜREN kaydı yazıyor (küçültmede tutarsız çek geçer — bilinen) |

Yenileme sonrası 199 hücrede bakiye, gecikmiş, kart, Açık Faturalar, Kapatılacak Fatura: 11 fark, hepsi yenilemeden ÖNCE de var (kart 1000/300/700 ↔ 700 gösterimi; kalanı 0 fatura ikizin listesinde).
100 / 101 / 102 / 103 / 120 / 121 / 128 / 320 / 321 ve stok adedi aynı, Mutabakat yeşil. 153 iki dosyada farklı, yenilemeden önce de farklıydı (418.700 ↔ 57.700).
(c): iptal iadenin sayfası ikizle aynı; ikinci Devri Yenile, Devri Geri Al geçti; kök şirkette (001) yeniden başlatmayla aynı sayılar.

## KULLANICIYA SORULMALI
Yok.

## SONRAKİ SÜRÜME (farkın dışında; ana oturum önemini değerlendirsin)
- İKİNCİ YIL DEVRİ DURUYOR: bankaya geçişi hiç işlenmemiş (08.01.2027) POS tahsilatı 2026 devir kalemine bağlıyken 31.12.2027 devri "“Fatura kapama bağı ve mahsup fişleri” maddesi … kayıtta tutmadı — bu bir
  program hatasıdır" ile durur. Devri Yenile HİÇ koşulmadan da üretildi (`z-yeni-nakit-havale-POS.log`, 1 kayıt); fark yalnız yenilemede çalışır, nedeni o değil. Veri değişmiyor. POS'a bağlanması çıkarımdır: 3 POS
  hücresinde 3 kayıt, 1 POS hücresinde 1 kayıt; nakit ve havale ayrı koşulmadı. Yalnız ölü, iade, çek / senet, mahsup kayıtlarında ikinci yıl devri geçti.

## DOĞRULANMADI
- İkinci yıl durağının t254-d1t2'de ve 2.5.3'te de olduğu: eski kod koşusu sırada yer bulamadı (çıkış 75), 2.5.3'te yardımcı dosyalar yok.

## DENENMEYEN
- Önerilen düzeltme; peşin ödemeli fatura (yerine sonradan tam ve kısmi tahsil edilmiş fatura); Alacak Yaz / Borç Yaz; şüpheli payı olan fatura (128 iki dosyada 0); devirden önce yazılmış Ocak kaydının sonradan iptali / silinmesi;
  taslak iade; ekran (yalnız API); 2.5.3 koşusu.
