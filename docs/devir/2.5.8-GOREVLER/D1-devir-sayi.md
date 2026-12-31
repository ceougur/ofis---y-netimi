# 2.5.8 / DEVİR-SAYI — devirden sonra ekrandaki toplamlar ve devrin kendisi (ET-03, ET-01, ET-19, ET-07, ET-56, ET-55)

Ad: `devir-sayi` · Dal: `ajan-258-devir-sayi` · Taban: ana oturumun verdiği commit (ürün kodu v2.5.7). Önce `docs/devir/2.5.8-GOREVLER/ORTAK-KOD.md` okunur. GÖÇ YOK.
ET-19 S-258-11'in, öbürleri S-258-13'ün yanıtını bekler: "YANITLAR"da onay yazılı değilse o iş BAŞLAMAZ.
Aynı anda çalışan komşu: `D1-devir.md` (history.mjs, open-items.mjs, integrity.mjs, invoices.mjs, accounts.mjs). O dosyalara DOKUNULMAZ. Ortak test dosyası yalnız test/devir-gecmis-255 (siz P26, o P23).

## Sıra (SABİT; her adım ayrı commit)
Planlar: `docs/devir/2.5.8-GOREVLER/plan-arastirma/isler/devir-toplam/plan.md` (ET-01, ET-03) · `…/isler/devir-kart/plan.md` (ET-07, ET-55, ET-56). `deneme*.patch`'ler örnektir.
1. **ET-03**: devrin özet satırlarına giden toplamdan şüpheliye alma çıkarılır (`server/lib/devir/plan.mjs`): 6.100 / 3.750 → 3.600 / 1.250; bakiye ve net aynı. İki testin beklentisi değişir (devir-d3-supheli:97, devir-d3-plan:307). KÂHİN: muhasebe modeli eski satırları bekliyor → değişmesi gereken beklenti
   listesi raporda; bakımı ana oturum tek seferde yaptırır (kâhin koda uydurulmaz: dayanak S-258-13 yanıtı).
2. **ET-01**: geçen yılın Değersiz'i Tahsil Edilen'e sayılmasın (`server/lib/doubtful-gl.mjs`, `server/lib/bank/doubtful.mjs`). "Sadece Bakiyeyi Aktar" ile 2.5.5–2.5.7'de devredilmiş dosyada geçmiş yok: bugünkü gibi kalır.
   **ET-19** (S-258-11, aynı dosya, ayrı commit): şüpheliye alınırken aynı gün DAHA ÖNCE yazılmış elle tahsilat şüpheliden düşmez ("Normal Cari Hesaba İşle" işareti konur; plan `…/isler/rapor-ek/plan.md`). Sıra kuralı, defter ve kâhin dili değişmez; işaret Değişiklik Geçmişi'ne yazılır. Aynı gün KARTTAN alınan taksit ve alınan çek kapsam dışı (bugünkü gibi). Bakılan komşu kararlar: S263 = C, S264 = A, S270 = A (docs/2.5.0-IS-LISTESI.md:620–627); üçü de durur.
3. **ET-07**: devir geçmişi "Sadece Bakiyeyi Aktar"da da yazılır (`server/lib/devir/devir-worker.mjs:158`). test/devir-gecmis-255 P26'nın "hiç yazılmaz" beklentisi değişir; test/devir-gecmis-rastgele-255 iki seçenekle TAM koşulur (incelemede sınıra takılıp BELİRSİZ kaldı).
4. **ET-56**: bekleyen hazırlık işareti varken güncelleme kurulmaz (`server/lib/update-orchestrator.mjs`, `server/supervisor.mjs`). Gerçek süreçle bir senaryo; işaret takılı kalırsa güncelleme sonsuza dek beklememeli (planın "nasıl bozulur?"u). Windows CI'de iki yeşil (ders 18, 48).
5. **ET-55** (S-258-41; yanıt B ise): YALNIZ ileti. Devir "Devir Denetimi Tutmadı" ile durduğunda ve carinin şüpheli kaydı ile faturaya bağlı yeni yıl tahsilatı / çeki varsa çare yazılır: o tahsilatın ya da çekin Düzenle'sinde Kapatılacak Fatura "Otomatik" yapılıp devir yeniden denenir (`server/lib/devir/iletiler.mjs`; hangi cari, hangi kayıt,
   tutar ve tarihiyle). Hesap yolu (keptOffDoubtful yaması) ALINMAZ: çok seyrek, beş çekirdek dosyaya dokunuyor.

## YANITLAR (ana oturum doldurdu)
- S-258-13 = A (öneri) · Yıl sonu devrinden sonra yanlış görünenler: Hepsi düzelsin. İZİNLİ: ET-58, ET-02, ET-03, ET-01, ET-05, ET-06, ET-56, ET-47 (a, b), ET-07, ET-27.
- S-258-11 = A (öneri) · Aynı gün hem ödeme hem şüpheli alacak: Şüpheli 400, gecikmiş 0 olsun. Şüpheliye aldıktan sonra gelen ödeme bugünkü gibi şüpheliden düşsün. Aynı gün taksit kartından ya da çekle alınan parada bugünkü sonuç sürer.
- S-258-41 = B (öneri) · Davalık müşterinin çeki yüzünden duran devir: Devir dursun ama nedenini ve çeki nasıl düzelteceğinizi yazsın; sayılar yukarıdaki gibi değişir.

## Bitti ölçüsü
- Yeni testler: `test/devir-toplamlar-258.test.mjs` (kart, Cari Listesi, ekstre, Şüpheli Alacaklar raporu = devredilmemiş ikiz; ikinci devir), devir-gecmis-255'e iki seçeneğin eşitliği, guncelleme-217 ve guncelleme-hazir'e bekleyen devir, ET-55 için iletinin testi.
- v2.5.7 koduyla devredilmiş dosya yeni kodla açılır: ET-01 kendiliğinden, ET-03 ve ET-07 Devri Yenile ile düzelir; ikisi de koşulup yazılır.
- Komşular planlardaki listeler + mutabakat ve güvenilirlik testleri (ders 60) + adı planlarda geçmeyenler: supheli-230-ayni-gun-degersiz, supheli-240-k4-iptal, donmus-defter-250, defter-kaynak-iz-250, devir-d3-stok, devir-d3-hacim, kta2-devir-denetimi-ileti-252, devir-d4a6-iletiler, devir-d3-ileti-tum, devir-d4c4-b1. Rastgele dizi: bozulan 0 (ders 64).
