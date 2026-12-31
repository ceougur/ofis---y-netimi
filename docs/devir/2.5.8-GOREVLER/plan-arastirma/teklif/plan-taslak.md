# TEKLİF → SİPARİŞ — plan taslağı (31.12.2026 06.30 TSİ; araştırma raporu gelince düzeltilir)

Dayanak: kod haritaları (plan-arastirma/teklif/harita-*.md) · kararlar S-258-3, S-258-4, kullanıcı istekleri (iş listesi 19) · araştırma raporu (bekleniyor).
İLKELER (kullanıcının notundan): bilgi yeniden girilmez · kalan miktar doğru izlenir · teklif ve sipariş cariye borç yazmaz, para kaydı oluşturmaz.

## A. Akış (kullanıcının gördüğü)
1. **Teklif**: cariden seçilir ya da firma bilgisi elle yazılır (cari açılmaz) → ürün stoktan seçilir ya da elle yazılır → geçerlilik günü, ödeme ve teslim koşulu, not → Kaydet (numara alır) → PDF / Excel / Yazdır / WhatsApp / E-Posta.
2. **Kabul Edildi**: cari yoksa program önce var olanı sorar (vergi no, ad, telefon), yoksa yeni cari açar → sipariş oluşur; müşteri azını istediyse miktar o pencerede azaltılır. **Reddedildi**: yalnız durum. Süresi geçen teklif listede "Süresi Doldu" görünür, yine kabul edilebilir.
3. **Sipariş**: tekliften ya da doğrudan → "Faturaya Dönüştür" bugünkü fatura formunu KALANLA dolu açar, kullanıcı görür ve Kaydet der → borç, stok, taksit, KDV ilk kez o anda ve bugünkü fatura kurallarıyla yazılır.
4. **Kalan**: siparişte ürün ürün "istenen / faturalanan / kalan"; fatura iptal edilir ya da silinirse kalan kendiliğinden açılır. "Kalanı Kapat" ile bırakılır, geri açılabilir.
5. **Kapora**: siparişte "+ Tahsilat" bugünkü tahsilat penceresini açar (açıklaması dolu); fatura formunda "Carinin avansı: X TL" yazar (kapora ikinci kez peşin yazılmasın).

## B. Yapı (BAŞ MİMAR KARARLARI; kullanıcıya gösterilir)
- Göç 71: `trade_docs` (tur, yıl, sıra, numara, tarih, geçerlilik / teslim günü, durum, cari kimliği boş olabilir, firma kopyası, para birimi, KDV türü, genel iskonto, koşullar, not, toplamlar, kaynak teklif, silinme) + `trade_doc_lines` (kalem; stok kimliği boş olabilir; ad, birim, fiyat kopyası; kaynak kalem) + `invoice_lines.order_line_id`.
  Yalnız ekleyici; eski satır doldurulmaz. Değersiz'in göçüyle (8. iş) AYNI göç kaydında.
- Bağ SATIRA, yönü fatura kalemi → sipariş kalemi. Kalan SAKLANMAZ, sorguyla bulunur; denetim fatura yazımının işlemi İÇİNDE yeniden yapılır (iki kişi aynı anda → biri 409).
- Devir: iki tablo iki dosyada da tam durur (D sınıfı), numara korunur. Devirde silinen geçen yıl faturalarının miktarı kaleme "önceden faturalanan" diye taşınır; Devri Yenile yeniden kurar. Bu ikisi olmazsa sipariş ikinci kez faturalanabilir (haritada T1, T5).
- Hesap `computeInvoice` ile (fatura ile kuruş farkı çıkmaz). Numara `TKF2027000001` / `SIP2027000001`; silinen numara kullanılmış sayılır. Dönem Kilidi uygulanmaz. Defter / Mutabakat tablolarına girmez.
- Ekran: ayrı dosya `client/assets/hof-teklif.js`, sunucu `server/routes/offers.mjs`; çalışan fatura formu ortaklaştırılmaz (tek yeni giriş: siparişten dolu açılış). PDF: `invoicePdf`'e isteğe bağlı belge metinleri; fatura çıktısı bayt bayt aynı kalır (sınanır). Excel: `buildXlsx`.
- Yetki: iki yeni yetki (Teklifleri Görme, Teklif Yönetimi); fatura yetkisi olan yerleşik roller kendiliğinden alır, özel role göçle fatura yetkisine bakılarak verilir.

## C. Unutulursa bozulanlar (denetim listesi; her satıra test)
DEVIR_TABLE_CLASSES + APPLY_RULES · linksAfter · RENEW_WRITE_ALLOWED ve clashNames · UNDO_COUNT_TABLES · KIND_LABELS / restoreItem · AUDIT_LABELS, DELETION_TYPES, AUDIT_GROUPS, "Nerede?" araması · DATA_AUDIT_TYPES · MOVEMENT_TABLES (Şirket Verisini Sıfırla) · WRITE_PERMISSIONS (lisansı bitmiş ofis)
· LEDGER_PATHS, ARCHIVE_READ_PERMISSIONS, ARCHIVE_WRITE_FLAGS · LINE_SQL, linesInput, iki INSERT, lineFrom, lineBody (bağın taşındığı yerler) · Tekrarla / Kopyala bağı TAŞIMAZ · fatura carisi değişince bağlı faturada ret · açık siparişli cari ve ürünün silinmesi · 15/1'in yükü (fatura geri yüklenince sipariş yeniden kapanır)
· yazım testi server/lib'i taramaz · senaryo-211 CI'de koşmaz · yeni ekran senaryosu dört yere yazılır · kılavuzda 13. bölüm içine alt başlık (numaralar kaymaz).

## D. Ajanlar ve sıra (yanıtlar gelince; kendi dalında, Adım 1 sürerken başlar)
1. `teklif-sunucu`: göç 71, belge uçları, hesap, numara, kabul → cari + sipariş, liste, Silinenler, iz, yetki, sıfırlama, PDF / Excel üretimi.
2. `teklif-ekran` (1'in uç sözleşmesi yazılınca, aynı gün): pencere, liste, form, PDF / Excel / paylaşma düğmeleri, + Yeni menüsü, 1366 ve 390 görünümü, yazım düzeni, ekran senaryosu.
3. `teklif-fatura`: siparişten fatura (bağ, kalan, iki kişi aynı anda, düzenle / iptal / sil / geri yükle / iade), avans cümlesi. KART ve DEVİR birleştikten sonra (aynı dosya: invoices.mjs).
4. `teklif-devir`: yıl sonu, Devri Yenile, Devri Geri Al, ikinci devir, eski sürümden güncelleme.
5. Kodu görmeyen kâhin: 100 siparişlik rastgele dizi (parça fatura, iptal, sil, geri yükle, iade, devir) → her an faturalanan ≤ sipariş ve kalan doğru.
6. Dar kontrol + günlük iş gözü (mobilyacı örneği: ölçülü ürün, kapora, iki parça teslim, taksit).

## E. Sorulacaklar (rapordan sonra kesinleşir)
1 stok ayırma · 2 siparişten fazla teslim · 3 iade gelince kalan · 4 kaporalı taksitli satış (para kuralı) · 5 kapora hangi borcu kapatsın · 6 dövizli teklifte kur · 7 birden çok sipariş tek faturada · 8 yıl sonunda açık teklif / sipariş · 9 ekranın yeri (Fatura penceresinde sekme / sol menü)
· 10 "Yalnız Tabela Adı" seçiliyken teklifte telefon ve adres · 11 alış tarafı · 12 stokta kartı olmayan ürün faturaya dönerken · 13 imza yeri · 14 teklif değişince (üstüne mi, yeni sürüm mü) · 15 kim görür.
