# S-258-102 = A: kaporası silinen faturada taksitler

Seçilen A: "Son bir tur: kapora silinmişse program onu düşmesin, taksitlerin toplamı faturayı aşmasın." Bulgular: `kapora-form 2,3`. Kesin kapora kuralı: taksitlenecek = fatura toplamı − peşin / çek − DÜŞEN AVANS (fatura tarihine kadar, o gün dahil, alınmış paradan faturaya düşen; en çok toplam − peşin); ilk kayıt ve Düzenle
aynı işlevi çağırır; kart toplamı fatura toplamı kalır; düşen kısım aynı günkü ilk taksitten önce kapanır; faturadan SONRA ödenenler taksitlere sayılır.
Yerler: `server/lib/obligation-input.mjs` `COVER_CUTS` (`deducted`), `server/lib/obligation-queue.mjs` ~2684, ~2731 (kartın `deducted` alanı), `server/routes/plans.mjs` `distributionInput` / Otomatik Dağıt / `replaceItems`, `server/routes/invoices.mjs` ~3833, ~3852 (Düzenle'de taksitler), `server/lib/invoice-advance.mjs`, `server/lib/devir/history.mjs` `EXTRAS`, `deductedBy`.

İSTENEN: `deducted` değerini okuyan ve taksit üreten / değiştiren BÜTÜN yollar (ilk kayıt, Düzenle, Otomatik Dağıt, taksit ekle / sil / düzelt, tekrarlayan fatura, siparişten fatura, devir, Devri Yenile, ekrandaki yazılar "avansla ödendi", telefon özeti); kapora silinince, azaltılınca, başka cariye taşınınca, günü fatura gününden sonraya alınınca her biri ne
yapıyor; en küçük düzeltme; denenecek hücreler (kapora tam / kısmi / silinmiş / azaltılmış × sonradan ödeme var / yok × Otomatik Dağıt / elle / Düzenle) ve beklenen sayılar.
