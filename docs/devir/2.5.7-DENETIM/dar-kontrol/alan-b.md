# ALAN B — Ürün fiyatı, fatura, gider ödemesi, iptal (1.1, 2.3, G13, 1.5, A11, A12, D6, C2, G24, S-257-1)
DOSYALAR: server/lib/stock-price.mjs, expense-payment.mjs, invoice-math.mjs, cash ile ilgili fark · server/routes/stock.mjs, invoices.mjs, cash.mjs · client/assets/hof-invoices.js, hof-stock.js, hof-tax.js.
AYRICA BAK: alış fiyatının kartta ve 31 Aralık'ta (kilit gününde) donması; silinen / geri yüklenen / geriye tarihli alış; elle ya da Excel'den yazılan fiyatın geçerliliği; alış ve satış fiyatının ayrılığı; stok değeri ve maliyet raporu; KDV mahsubundan sonra geçen yılın faturasının iptali (S3, S10) ve iletinin söylediği yolun sonuna kadar yürümesi;
toplu silmede adet yazma (S-257-1 = A); gider ödemesi karşılığı ile iade; faturadan açılan kart ve peşin satır.
İLGİLİ YENİ TESTLER: test/alis-fiyati*-257, gider-iade-257, iptal-kapali*-257, toplu-silme-penceresi-257, kucuk-257.
