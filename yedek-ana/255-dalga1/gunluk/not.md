# `gunluk` iş emri notu (ana oturuma)

## ÇELİŞKİ
- Eski kararlarla çelişen madde bulunmadı (bakılanlar iş emri §4'te). G5 ve G6 için doğrudan karar bulunamadı.

## EKSİK
- G9: tek hesapta formun üst açıklaması `hof-accounts.js:93–106`'da kurulur, dosya `go-ekran`'ın → iş emri §13'te tek satırlık ana oturum yaması. Yamasız G9 yarım görünür (kutunun altı doğru, üst cümle yanlış).
- G4: göç 61'in uygulandığı an hiçbir yerde saklanmıyor (yalnız `PRAGMA user_version`). Ayrım, fiyat geçmişindeki en eski satırın gününden yapılıyor (madde 7 d).
- G2: `detail()` yanıtında `updatedAt` yoktu; eklenmesi iş emrinde.
- G6: `test/bank-post-izinli.json`'a tek satır gerekiyor; görev metnindeki dosya alanında yoktu, iş emri §10'a yazıldı.
- G6: `senaryo-dokunmadan-fatura.mjs` ~:475'in beklentisi değişir (yalnız G7'nin satırı değil).

## BAŞ MİMAR KARARI GEREKİYOR (iş emrinde öneriyle yazıldı)
1. G2: e-Belge durumu değişmiş faturada da ret (tek ölçü `updatedAt`). Bedeli: başarısız gönderimden sonra açık kalan form bir kez uyarı alır.
2. G4: aynı fiyatla sonradan yazılmış alış duruyorsa karta dokunulmaz; Stok › Giriş silmede fiyat yalnız `stock.manage` yetkilisinde döner.
3. G5: programın doldurduğu 'İlk Vade' de tarihi izler; kayıtlı taslağın vadesi izlemez.
4. G6: kilitli dönemdeki satırın yalnız yazısı değişir (emsal: fatura numarası verilince açıklamanın yenilenmesi).
5. G3 (a): elle değiştirilmiş kart adı da taşınır (bulguda yoktu, aynı kök).

## KULLANICIYA SORULMALI
- Yeni soru yok. S-255-16 (taksitli faturanın tutarı değişince elle verilen vade ve açıklama) yanıt bekliyor; iş emrinde A, B, C hâlleri ayrı yazıldı, G3 (a) beklemez.

## SONRAKİ SÜRÜME
- G4: iki yanlış alış tek tek, eskisinden başlanarak silinirse kart eskisinin fiyatında kalır (BİLİNEN SINIR yazıldı).

## DENENMEDİ / OKUNMADI
- Hiçbir test, sunucu, tarayıcı koşulmadı (görev kuralı). 'Bugün' sayıları bulgu ve çürütme raporlarından; ikinci veriler elle hesaplandı, programda ölçülmedi.
- G8-4: POS geçişinin ters kaydının ekrandaki yolu tam okunmadı; sorgunun ters kaydı aynı koşulla kapsadığı koddan okundu.
- G7-3'ün bugünkü sonucu elle hesap. G6-3'te karşılıksız kapanış satırının metni ayrıca okunmadı.
- Dar listedeki testler adlarına ve taramaya göre seçildi, içleri baştan sona okunmadı; dosyaların varlığı denetlendi.
