# 2.5.8 / DEVİR-BELGE — yıl sonu devrinden sonra belge ve bağ (ET-58, 4, 13/4-p1.7, 3, ET-47, ET-57, 13/4-p1.11)

Ad: `devir` · Dal: `ajan-258-devir` · Taban: ana oturumun verdiği commit (ürün kodu v2.5.7). Önce `docs/devir/2.5.8-GOREVLER/ORTAK-KOD.md` okunur.
NEDEN İLK DALGADA: ofisler ilk gerçek yıl sonu devrini Ocak 2027'de yapıyor. PARA ÇEKİRDEĞİ (okuma koşulu ve belge bağı). GÖÇ YOK (ET-56: veri düzeni değişirse o açılıştaki devir uygulanmıyor).
Aynı anda çalışan komşular: `server/routes/invoices.mjs`'de KART A ve STOK-BANKA (siz yalnız bağ ve devir okuması: invoiceLink, open-items çağrıları, Mahsup Et listesi) · `server/lib/obligation-queue.mjs` yalnız KART'ındır, DOKUNULMAZ · `D1-devir-sayi.md` (doubtful-gl, bank/doubtful, devir/plan.mjs, devir-worker, iletiler, update-orchestrator). O dosyalara DOKUNULMAZ. Ortak test dosyası yalnız test/devir-gecmis-255 (siz P23, o P26).

## Sıra (SABİT; her adım ayrı commit)
Planlar: `docs/devir/2.5.8-GOREVLER/plan-arastirma/isler/devir-belge/plan.md` (3 ve 4) · `…/isler/sinirlar/plan.md` (13/4-p1.7, 13/4-p1.11) · `…/isler/devir-toplam/plan.md` "ET-47". `deneme*.patch`'ler örnektir, olduğu gibi alınmaz.
0. **ET-58** (soru S-258-13, ilk satır; İLK ADIM, çünkü ilk Devri Yenile Ocak 2027'de yapılacak): Devri Yenile oturumunda geçen yılın faturası bir kez görünür, iade kendi faturasına bağlanır; iptal edilmiş faturaya iade 409. Yer: `server/routes/invoices.mjs` ~687 `archiveEntries` (yalnız daha sonraki arşivlerin yılları) ve `returnOriginalOf` (arşiv kimliği dosyada yaşayan faturaysa onun kendisi). Plan: `…/isler/son-devir/plan.md` V1; ana oturumun betikleri `…/ana/v1b.mjs`, `v1c.mjs`.
1. **4** (S8): `server/lib/devir/history.mjs` writeHistory'nin `documents` kümesine geçmişteki belgeler de girer.
2. **13/4-p1.7**: `historyNeeds`: yeni yılda herhangi bir satış / alış iadesi (belge ya da stoktan iade) olan cari geçmişten okunur.
3. **3** (A24'ün kalanı): 31.12'de karşılıklı kapanmış belge Kapatılacak Fatura'da, çekte ve Mahsup Et'te seçilebilir; seçilince devir kalemi 0,00 TL ile AYNI işlemde yazılır (invoiceLink yalnız doğrular). Mutabakat'ın "devirli dosya" tanıması devrin tabanından da okur
   (planın TUZAK'ı). Beklentisi değişen tek satır: test/devir-gecmis-255.test.mjs:142 (P23; 2.5.5'in teknik sınırıydı, karar değil).
4. **ET-47 (a, b)** (soru S-258-13): Mahsup Et listesinde geçen yılın belgesi numarasıyla; geçen yılın Alacak / Borç Yaz'ı mahsupları düşülmüş tam tutarıyla. (c) iki eski belgenin birbirine kapatılması YAPILMAZ.
5. **ET-57** (soru S-258-14): ay ya da yıl kilitliyken Mahsup Et'in kilide sığmayan kısmı Vade Takip'te de görünsün; yalnız devirde değil, HER kilitli ayda ve İKİ YÖNDE (alıcı ve satıcı). Yeniden üretim: `…/ana/uc/vade.mjs` (kilitsiz ikizde 1.200, kilitlide satır yok), `…/isler/son-uclar/u6n.mjs`; devirde `…/isler/devir-belge/is3l.mjs`, `…/ana/avans-uc-ekran.mjs` (cari kartı 400, Vade Takip ve Alacak Yaşlandırma 0).
   Neden: `server/routes/accounts.mjs` ~2670 RECEIVABLE_ITEM_ORIGINS "offset" kökenini tanımıyor VE kalemin lineId'si `offset-cut:…` olduğu için `openDueItems` cari satırını bulamayıp kalemi atlıyor; satır mahsup kaydından kurulmalı. Satıcı yönünde kalem "alınan avans" sayılıyor, ayrıca ele alınır. `obligation-queue.mjs`'ye DOKUNULMAZ (kalem orada doğuyor).
   Alacak Yaşlandırma'nın nedeni ve tam plan: `…/isler/son-devir/plan.md` V4 ve `…/isler/son-uclar/plan.md` U6a. Ölçü: Vade Takip toplamı = cari bakiyesinin açık kısmı, kilitli = kilitsiz. Gecikmiş Borç ve bakiye değişmez.
6. **13/4-p1.11**: ikinci devirden sonra Yaşlandırma'nın gün sayısı. İlk deneme tutmazsa ikinci tur AÇILMAZ, raporda yazılır (en erken Ocak 2028).
ET-58, ET-47 ve ET-57'ye "YANITLAR"da onay yazılmadıkça dokunulmaz.

## YANITLAR (ana oturum doldurur)
_(kullanıcı yanıtı bekleniyor)_

## Bitti ölçüsü
- Devirli = devirsiz: aynı günlük iş iki dosyada yürür, fark 0 (her faturanın kalanı, Gecikmiş, kart Kalan'ı, Açık Faturalar satırları, Yaşlandırma, Vade Takip, bakiye ayrı ayrı okunur). Rastgele ikiz: `is34-tara.mjs` düzeninden iki tohum kalıcı teste girer; geliştirirken en az dört tohum.
- Yeni testler: `test/devir-netlesmis-belge-258.test.mjs` (ET-47'nin AY, AY2, AY3, BY hücreleri ve ET-57 dahil), `test/devir-yeni-yil-iadesi-258.test.mjs`, `test/devir-ikinci-yil-257.test.mjs`'e T6 hücresi, `test/yaslandirma-ikinci-devir-258.test.mjs`.
- Üç dosya türü: yeni devir · v2.5.5, v2.5.6 ve v2.5.7 koduyla devredilmiş dosya (Devri Yenile gerekir mi, yazılır) · ikinci devir. "Sadece Bakiyeyi Aktar" hücresi yalnız v2.5.5–v2.5.7 koduyla devredilmiş dosyada yazılır; yeni devirde sonucu ET-07 (DEVİR-SAYI) değiştirir, teste bağlanmaz, ET-07 birleşince ana oturum yeniden koşar.
- Komşular planlardaki listeler + mutabakat ve güvenilirlik testleri (ders 60) + devir-yenile-surum-255, ikiz-geri-alma-257 + adı planlarda geçmeyenler: projeksiyon-vade-246, ux18-cek-fatura-244, devir-ktaiade-c-iade-kalemi, p4b-devirli-raporlar-253, gider-alinan-para-255; e2e senaryo-d5t2-yenile, senaryo-d5t2-v251.
- HIZ: geçmişten okunan cari sayısı artıyor; 100 binlik ölçümü ana oturum yapar, siz 2.000 carili dosyada Cari Listesi ve Açık Faturalar'ın önce / sonra süresini yazın.
- DEVİR NEDEN DURDU kuralı: devri durduran her yeni neden açık Türkçe cümleyle yazılır (ne oldu, neden, ne yapmalı, nereye gidilecek).
