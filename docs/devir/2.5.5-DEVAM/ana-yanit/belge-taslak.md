<!-- belge-taslak ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T14:13:09 UTC) -->

2.5.5'in sürüm belgesi, sürüm notu ve kılavuz taslakları ile doğrulama raporu hazır. Hepsi `claude/ajan-255-belge` dalında (uç 248e22553, uzak dalda görüldü). Görev dosyası ağacımda yoktu (v2.5.4 commit'indeydi); dalı 93108ad14'ten açtım. Program kodu değişmedi, test ve sunucu koşulmadı.

Dosyalar `/home/user/ofis---y-netimi/.claude/worktrees/agent-a638a4726f7a901c5/docs/devir/2.5.5-DEVAM/taslak/` altında:
- **`DEGISIKLIKLER-taslak.md`**: on konu, güncelleme notları, bilinen sınırlar ve mali müşavirle kontrol edilecekler.
- **`CHANGELOG-taslak.md`**: 1.216 karakter; 2.5.4 bloğu 1.250.
- **`KILAVUZ-taslak.md`**: 28 hazır HTML parçası, bugün yanlış kalmış 7 cümle ve yenilenecek görüntüler.
- **`belge-taslak-rapor.md`**: doğrulama tablosu, BULUNAMADI, ayrışmalar ve SON KODA BAĞLI listesi.

**Sayfa tahmini:** 34, en çok 35 (bugün 33). PDF üretilmedi, tahmindir.

**En önemli beş ayrışma ya da belirsizlik:**
1. **Alış Fiyatı:** 22b75f375 iptal edilen alışta fiyatı hâlâ geri alıyor (`server/routes/invoices.mjs:3992`). Yalnız bu konuda metne kodu değil "sürümden çıktı" kararını yazdım. Çıkarma birleşmezse belge, sürüm notunun "Önemli" satırı ve kılavuzun 11. ile 17. bölümleri yanlış kalır.
2. **Kartın Kalan'ı:** görev metninin kapsamında ama kodda yok (`para-3` birleşmedi). Taslaklara girmedi, SON KODA BAĞLI listesinde.
3. **Hesap süzgeci:** yalnız Büyük Defter ve Yevmiye Defteri'nde var. Gelir Tablosu ve Bilanço'da süzgeç yok; hesap satırlarında "Büyük Defter" düğmesi var.
4. **Değersiz Alacak'ta KDV payı:** `fatura-2` birleşmediği için kılavuzdaki "KDV payını mali müşaviriniz elle kaydeder" cümlesi şimdilik duruyor; birleşince kalkacak.
5. **Devri Yenile:** metin 2.5.3 ve 2.5.4 devirlerinin yenilendiğini söylüyor. Kod da böyle (`server/routes/devir.mjs:1295`), ama gerçek eski kodla yalnız 2.5.4 için test gördüm.

Kılavuzda önceden kalma bir yanlış da buldum. "Silinenler" maddesi faturanın eski yerine döndüğünü söylüyor; oysa silinen kaydedilmiş fatura etkisiz, "İptal Edildi" olarak dönüyor. Düzeltmesi taslakta.

**Denenmeyen:**
- Ekran açılmadı.
- Testlerin yalnız metnini ya da adlarını okudum, yeşil olduklarını görmedim. `test/e2e/senaryo-mali-tablo-255.mjs` ve `devir-d4b1-uygula` testi hiç okunmadı.
- Bilinen sınırların birkaçı koddan değil iş emirlerinden ve karar kayıtlarından geliyor; raporda ayrıca listeli.
