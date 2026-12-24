**YÜKSEK bulgu YOK; ORTA bulgu VAR (3).** Biri bu paketin gerilemesi, ikisi önceden de var ama Y4 ve Y5'e aykırı. Ayrıca kapsam dışında, v2.5.4'te de olan ağır bir hata çıktı (E1).
İnceleme ucu 84b0e6e35. Tam rapor: `docs/devir/2.5.5-DEVAM/dk-para2-rapor.md`, yedek dal `claude/ajan-255-dk-para2` ucu dac52c7bd. Betikler ve günlükler: `/root/destek-ortam/dk-para2`.

**B-1 (ORTA, GERİLEME; Y3, B1): müşavirin 590 → 570 aktarımı ikinci devirde bir kez daha yapılıyor.**
- 3 şart: ilk devirden gelen 590; 2027'de Açılış Eşleştirme ile 590 borç / 570 alacak (519'da bakiye varken); ikinci devir.
- 2026 kârı 100.000, fiş 590 B 100.000 / 570 A 105.000, 2027 kârı 80.000. 2028 açılışı eski kodda 570 A 105.000, 590 A 80.000; yeni kodda 570 toplam 205.000, 590 B 20.000. Mutabakat yeşil, program uyarmıyor.
- Neden: `financial-statements.mjs` `priorResultsOf` yalnız 'manual' fişi düşüyor; programda 'manual' fiş yazan yol yok, kullanıcının yolu 'opening-match'. `IN ('manual','opening-match')` kendi kopyamda doğru sonucu verdi (H23 bu yamayla koşulmadı).
- Karar çatışması: S-DKDV-1 = B harfiyle bugünkü sonucu, baş mimar sınırı tersini söylüyor.

**B-2 (ORTA, önceden de var; Y4): 2027'nin Devri Yenile oturumunda 2026 faturasına fazla iade geçiyor.**
- 4 şart: 2026 faturası; 2028'de iadesi; 2027 Yenile'si; oturumda kalandan çok iade.
- 3 Adet faturada toplam iade 4, cari -300 TL. `renew.mjs:434` `brokenReturns` yalnız yenilenen yılın faturalarına bakıyor; ilk yılın eşi doğru duruyor.

**B-3 (ORTA, önceden de var, `history.mjs:587`'de bilinçli seçim; Y5, S-KD3-3 = a): ilk devri 2.5.4 ile yapılmış dosyada ikinci devir taksitin yerini değiştiriyor.**
- 4 şart: 2.5.4 devri; 2026'dan açık borç; en eski olmayan taksite tahsilat; ikinci devir.
- Taksitler 100·100·0 iken 0·100·100 oluyor; 20.02.2028 Gecikmiş 100 yerine 0, bakiye aynı. Şubat 2027'de 2026'nın Devri Yenile'si yapılınca düzeldi.

**B-4 (DÜŞÜK; Y1):** 2025 tarihli Açılış Eşleştirme'yle 590'a yazılmış tutar artık İLK devirde de 570.2025'e gidiyor. Yıl doğru, toplam aynı; iddia ve belge bu ayrığı yazmalı.

**E1 (kapsam dışı; v2.5.4'ün GERÇEK kodunda tek devirle üretildi, Ocak 2027'yi etkiler):** tedarikçiye ciro edilmiş müşteri çeki devirden sonra karşılıksız çıkınca kayıt 409 ile reddediliyor ("101 Alınan Çekler: -810,00 TL fark"). Devredilmemiş dosyada kabul. Müşteri 900 yerine 90 TL borçlu kalıyor.
- Olası neden (yalnız koddan okundu): `cheques.mjs:766` ciro etkisini 'endorse' olayından arıyor, devir o olayı siliyor.

**İddialar**
- Y1: yalnız B-4 sınıfında tutmuyor. 10 şirket, 53.069 değer / satır; başka gerçek fark 0.
- Y2: ilk devri de bu kodla yapılmış dosyada tutuyor (16 tohum + 13 elle vaka), istisna E1.
- Y3: B-1 dışında tutuyor. Y4: B-2 dışında tutuyor. Y5: tutmuyor (B-3).
- Y6: tutuyor. 4 yerde zorlanan hata, 10 anda süreç öldürme; takas anının tam ortası yakalanmadı.
- B1: "İkinci yıl devri" satırı B-3 ve E1'de, "Geçen yılın kârı" satırı B-1'de doğru değil.
- T1: H23'ün Mahsup Fişi testi programın üretmediği 'manual' fişle çalıştığı için B-1'i geçiriyor; B-2 ve B-3'ün hücresi yok. Mutasyon koşulmadı.
- Açık Faturalar, Bilanço, Devir Raporu: sayılar elle hesapla aynı. Bilanço'nun ekranı metin olarak okundu, PDF'ine bakıldı.

**KULLANICIYA SORULMALI**
1. (B-1) Müşaviriniz 2026 kârını 2027'de Geçmiş Yıllar'a aldıysa: A) program yeniden aktarmasın (ÖNERİ); B) bugünkü gibi 205.000 / -20.000.
2. (B-3) A) bilinen sınır + kılavuza "2026 için bir kez Devri Yenile" (ÖNERİ); B) program geçmişi 2026 arşivinden kursun.

**SONRAKİ SÜRÜME:** Yenile oturumunda aynı fatura iade aramasında iki kez listeleniyor (eski kodda da).
**DOĞRULANMADI:** bu ikinci satır seçilerek miktarın aşılıp aşılmadığı; tohum 31'deki 443 ↔ 546 gün farkının küçük örneği.
**DENENMEYEN:** H hücrelerinin tek tek koşusu, H10 / H27 / H28, Windows, TZ=UTC, büyük veri hızı, paketin kendi testleri ve tam `npm test`.
