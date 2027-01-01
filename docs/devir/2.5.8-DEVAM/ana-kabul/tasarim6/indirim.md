# S-258-101 = A: taksit indiriminden sonra müşteri alacaklı çıkmasın

Seçilen A: "Son bir tur; üçünde de program dursun ve nedenini yazsın." Üç hâl tabloda. Bulgular: `kart-uclari 3,4,5`.
Yerler: `server/routes/plans.mjs` `discountGuard`, `assertDiscountDay`, `assertDiscountEdit`, `assertDiscountHome`, `lastDiscountedCard`, `respreadAfter`, taksit silme / düzeltme (`/items`), kart tahsilatı (`/entries`), `assertRoom`; `server/routes/invoices.mjs` fatura iptali, silme, Düzenle, "Açık" ödeme türüne çevirme;
`server/routes/trash.mjs` geri yükleme; `server/routes/accounts.mjs` satır silme / düzeltme.

İSTENEN: indirimin (`credit`, kartı işaretli satır) ömrü boyunca müşterinin borcunu, kartın kalanını ya da kartın kendisini azaltabilen BÜTÜN yollar (fatura iptali, silme, tutarı düşürme, cari değiştirme, ödeme türü değiştirme, kartı silme, taksit silme / düzeltme, tahsilat, fazla ödeme, iade, Mahsup Et, çek, geri yüklemeler, dönem kilidi, devir)
ve her birinde bugün: duruyor mu, doğru mu, alacaklı mı bırakıyor. Kasıtlı fazla ödeme (kullanıcı "fazlasını avans yaz" der) engellenmez; yanlış olan, indirimin dayandığı borç ortadan kalkınca indirimin müşteriye alacak olarak kalmasıdır. Her durma için kısa, Türkçe, ne yapılacağını söyleyen cümle; var olan cümlelerin biçimi
korunur. Zararsız (ör. faturayı indirimin üstünde bir tutara düzeltmek) işler durdurulmamalı: yanlış alarm listesi de yazın.
