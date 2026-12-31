# 2.5.8 / DEVİR-FATURA — devirden sonra fatura ekranı ve iade (ET-05, ET-06, ET-02)

Ad: `devir-fatura` · Dal: `ajan-258-devir-fatura` · Taban: DEVİR-BELGE ve KART A birleştikten sonraki commit (ana oturum verir; aynı dosya: `server/routes/invoices.mjs`, `server/lib/devir/history.mjs`). Önce `ORTAK-KOD.md` okunur. PARA ÇEKİRDEĞİ (kart tutarı, tahsilat sınırı). GÖÇ YOK.
Planlar: `plan-arastirma/isler/devir-kart/plan.md` "ET-05" (`deneme-ET05.patch`) · `…/kart-ek/plan.md` "ET-06" (`et06.mjs`) · `…/devir-toplam/plan.md` "ET-02" (`deneme-et02-et47a.patch`; ET-47a bölümü DEVİR-BELGE'de yapıldı, alınmaz). Yamalar v2.5.7 içindir, olduğu gibi alınmaz; işlevler taban commit'te yeniden okunur.

## Sıra (SABİT; her adım ayrı commit)
1. **ET-05** (S-258-13, beşinci satır): Ocak'ın ilk günlerinde, devirden önce yazılmış iade devirden sonra iptal edilir ya da tutarı düzeltilirse kesilen taksit eski yerine döner. `undoReturnCuts`: asıl fatura canlıda yoksa iadenin kendi kaydındaki taksitler büyütülür.
   Kabul: 900'lük 3 taksit, 04.01'de 300 iade, devir, 12.01'de iptal → kart 900, 20.01 Gecikmiş 300, 20.02 Gecikmiş 600 (bugün 600 / 0 / 300) · iade 300 → 100 düzeltilince 20.02 Gecikmiş 500 · düzelt + iptal, iki iade ters sırada iptal → kilitli ikizle aynı · Devri Yenile iki kez: kart 900.
   Yazılmamış hücreler burada koşulur: ikinci devir; kart arada yeniden dağıtılmış ya da kapatılmış.
2. **ET-06** (S-258-13, altıncı satır): kilitli ayın taksitli satışından sonra alınan iade, yıl devrinden sonra da kart sınırından düşer. `archivedCardHeld` ve Mevcut Borç kartının `coverKeptClass`'ı arşive giden iadeyi `lib/devir/history.mjs`'nin sakladığı geçmişten de okur.
   Kabul: 900'lük kart, 300 iade, devir → form 600 önerir, 900 tahsilat 409 "kalan 600", 600 → bakiye 0 · tam iade → 0 önerir · parası geri verilen iade, iki iadenin biri arşivde · WhatsApp tutarı, mobil tahsilat ve Cari Listesi'nin tahsilat sınırı aynı sayıyı verir. Cariden ayrıca para alınmış müşteri satırı şart (yalnız "sınırı Kalan'dan al" diyen yanlış kod orada düşer).
   Mevcut Borç kartında "Fazlasını Avans Yaz" kolu DENENMEDİ; denenir, tutmazsa raporda yazılır.
3. **ET-02** (S-258-13, ikinci satır): ana sayfadaki Fatura kutusu ve Faturalar'ın Açık Bakiye / Vadesi Geçmiş'i geçen yıldan devreden açık faturaları da sayar; pencerede tek cümle + Açık Faturalar raporuna bağlantı; PDF / Excel özetine "Geçen Yıldan Devreden Açık" satırı. Liste satırları, Toplam (KDV Dahil) ve KDV değişmez.
   Kabul: kutu = pencere = Açık Faturalar raporu TOPLAM'ı, her süzgeçte (sekme, tarih, cari, ödeme durumu, arama) devredilmemiş ikizle aynı. Daha Fazla Göster'de sayı kaybolmaz. Teklifin durumu ve taslak bu sayıya girmez.
   HIZ: yanıtı değişen bir istek (ders 53): 2.000 carili dosyada önce / sonra süre yazılır; 100 binlik ölçüm ana oturumundur.

## YANITLAR (ana oturum doldurdu)
- S-258-13 = A (öneri) · Yıl sonu devrinden sonra yanlış görünenler: Hepsi düzelsin. İZİNLİ: ET-58, ET-02, ET-03, ET-01, ET-05, ET-06, ET-56, ET-47 (a, b), ET-07, ET-27.

## Bitti ölçüsü
- Yeni testler: `test/kilitli-iade-devir-siniri-258.test.mjs`; `test/d1b-ocak-iadesi-devir-254.test.mjs`'e ET-05 hücreleri; `test/devir-toplamlar-258.test.mjs`'e (DEVİR-SAYI açtı) K1, K2, AL, TK, NET, YENI, IAD hücreleri; ekranda kutu = pencere = rapor.
- Üç dosya türü: yeni devir · v2.5.5, v2.5.6, v2.5.7 koduyla devredilmiş · ikinci devir. Devri Yenile gerekiyorsa hangi satırda, yazılır.
- Rastgele ikiz (devirli ↔ devredilmemiş, kilitli): en az dört tohum; düzelen ve BOZULAN sayısı, bozulan 0.
- Komşular: planların listeleri + mutabakat ve güvenilirlik testleri (ders 60) + devir-gecmis-255, p1-motor-k8-253, p1f-tutulan-kart-hiz-253, devir-p5-ikinci-devir-253, fatura-liste-243-fark, yazim-duzeni; e2e senaryo-kutular-256, senaryo-d5t3-b5, senaryo-devir-254.
