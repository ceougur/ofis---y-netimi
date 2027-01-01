# S-258-103 = A: yurt dışı telefonda sondaki not numaraya karışmasın

Seçilen A: "Son bir tur; beşi de düzelsin, program emin olamadığı yurt dışı numarada WhatsApp düğmesini göstermesin." Bulgular: `liste-ekran 2,3,4,5,6`.
Yerler: `server/lib/whatsapp/alici.mjs`, `server/routes/workspace.mjs` ~448 ve ~609 (karta telefon ekleme, WhatsApp bağlantısı), `client/js/hof-workspace.js` `extractPhones` (~52–63), `client/js/hof-doc-share.js`, `server/lib/offer-input.mjs` ~33 ve teklif kabulündeki "telefonu aynı" araması, telefon (mobil) ve sohbet tarafı.

İSTENEN: bir metinden telefon okuyan, telefonu saklayan, karşılaştıran ya da WhatsApp bağlantısı kuran BÜTÜN yerler (sunucu + masaüstü + telefon) ve her birinin kuralı, yan yana bir tabloda. Kararlar: S-258-22 = A, S-258-84 = A, ET-12 (yurt dışı numara), S-258-24 … 26 benzeri telefon kararları aranır. Türk numaralarının bugünkü doğru okuması DEĞİŞMEZ.
Tek kural öneriniz: "yurt dışı numarada hangi yazı kesin okunur, hangisinde emin olunmaz" (emin olunmazsa düğme yok, metin olduğu gibi kalır, veri değişmez). `/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar5/liste-ekran/numara.mjs` ve `sunucu.mjs`, `teklif-tel.mjs` örneklerinin hepsi için beklenen sonucu yazın. Kuralın tek dosyada tutulup
istemci ile sunucunun aynı kaynağı kullanması bu depoda nasıl yapılıyor (var olan paylaşım örneği), bu iş için değer mi, kısa yanıtlayın.
