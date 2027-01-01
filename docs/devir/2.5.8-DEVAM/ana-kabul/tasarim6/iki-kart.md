# S-258-100 = A: bir işin iki taksit kartı tek kart gibi; kilit kalkınca iade baştan paylaştırılır

Kullanıcının seçtiği A: "Son bir tur. Bir işin iki kartı tek kart gibi çalışsın (önce vadesi gelen taksitten düşsün); kilit kalkınca iade kartlara baştan paylaştırılsın. Bundan sonra çıkan yeni uç durum düzeltilmez, yazılır."
Tablodaki ALTI satırın altısı da doğru sayıya gelmeli. Bulgular: `iade-sirasi 1,2,3,7,8`, `kart-uclari 2,6`; üç sınama da kırmızı: `test/kta2-d81-iade-bag-252.test.mjs` (2), `test/kilit4b2-iade-mahsup-252.test.mjs` (1): kilit kalkınca kart 300 / Ödenen 0, beklenen 600 / 300.

Yerler: `server/routes/plans.mjs` `coverBefore`, `cutOwnCover` (tek kartta ve başka borç yokken null dönen satır), `shrinkPlan`, `trimCovers`, `shrinkTail`, `cutTargets`, `assertRestoredFits`, `assertRoom`; `server/routes/invoices.mjs` `retarget` (keptCovers, keptCoverItems, ownNote payı),
`relockCovers`, `pendingCoverCuts`, `cutCoverOf`, `freedCuts`, `shrinkCoversByEdit`, `shrinkForDebt`, `applyOffset`, `lateOffset`, `coversAtCancel`, `undoReturnCuts`; `server/lib/return-recut.mjs`; `server/lib/as-of.mjs`; `server/lib/obligation-queue.mjs` `ownCoversOf`, `ownReturnLinks`, `ownReturnCap`, `ownNote`;
`server/lib/accounts.mjs` / `plans.mjs` `shownTotalsOf` (kartta gösterilen Toplam / Ödenen / Kalan).
Ana oturumun denediği, doğru görünen parçalar (körü körüne alınmaz): (i) bir kartın payı, iadenin borçtan düştüğü tutar eksi öbür kartlara yazılmış payı aşmaz; (ii) fazla ödeme ölçümü iki kartta da yinelenir (`obligation-queue.mjs` ~1359); (iii) `holders.length > 1` iken `cutOwnCover` erken null dönmez.

KARARLAR (değişmez): KS41-2 = B (kilit DURURKEN iade kartın Toplam'ını küçültmez), KS42-4 = A (kilit kalkınca kart küçülür; artık kaydı değil o günkü gerçek kayıtları okuyabilir: S-258-100), S-P1C-1 = B (kilit aynı güne yeniden konursa kart ilk kilitteki hâline döner; sonuç kilidin geçmişine bağlı olmaz), S-FARK251-1 = B,
S-T4-1 = A (kilit anındaki kapanış yerinde kalır), S-UD4586-1 = A, S-KLDK-2 = A, S-258-62, 64, 68, 76, 77, 87 = A (`docs/devir/2.5.8-SORULAR-3.md` … `-7.md`).

İSTENEN: her satırın kök nedeni (kod yeriyle); "iade ya da Mahsup Et bir işin kartlarını kesiyor / kapatıyor" diyen BÜTÜN yolların listesi (kilitsiz, kilitli, kilit sonradan kalkan, kilit yeniden konan, devirli dosya, iade iptali, iade düzenleme, silme, geri yükleme, stoktan iade, tedarikçi yönü, Mahsup Et'in geri alınması)
ve her birinin bugünkü kuralı; TEK kural olarak yazılabilecek en küçük değişiklik; "kilit kalkınca baştan paylaştır"ın nasıl yapılacağı (`return-recut` yolu kullanılabilir mi, kilit yeniden konunca S-P1C-1 = B nasıl korunur); denenecek hücreler (iki kart × kilit hâlleri × borç sayısı × ödeme sırası) ve beklenen sayılar.
