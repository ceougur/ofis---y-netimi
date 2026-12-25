// DOKUNMADAN KAYDET — 'para' payının düzenleme pencereleri (kullanıcı kararı 23.12.2026; tamlığı test/duzenleme-pencereleri.test.mjs tutar, adımlar test/e2e/senaryo-dokunmadan-para.mjs).
// cagri: istemcideki PUT / PATCH çağrısı sayısı (yazılmazsa 1); 0 = POST ile kaydeden düzenleme penceresi. adim: ekran senaryosundaki adım; neden: neden düzenleme penceresi olmadığı.
export const PENCERELER = [
  // ---------- Cari ----------
  { dosya: "hof-accounts.js", pencere: "Cariyi Düzenle", adim: "cari-karti" },
  { dosya: "hof-accounts.js", pencere: "Cariyi Düzenle (pasif tedarikçi, gerçek kişi)", adim: "cari-karti-pasif", cagri: 0 },
  { dosya: "hof-accounts.js", pencere: "Cariyi Düzenle (Ülke boş)", adim: "cari-karti-ulke", cagri: 0 },
  { dosya: "hof-accounts.js", pencere: "Cari hareketi: Borç Yaz / Alacak Yaz / Açılış", adim: "hareket-borc-alacak" },
  { dosya: "hof-accounts.js", pencere: "Cari hareketi: Tahsilat (nakit, havale, hesapsız, pasif hesap)", adim: "hareket-tahsilat", cagri: 0 },
  { dosya: "hof-accounts.js", pencere: "Cari hareketi: Tahsilat (POS)", adim: "hareket-tahsilat-pos", cagri: 0 },
  { dosya: "hof-accounts.js", pencere: "Cari hareketi: Tahsilat (POS'u pasif, tek etkin POS)", adim: "hareket-pasif-pos-tek", cagri: 0 },
  { dosya: "hof-accounts.js", pencere: "Cari hareketi: Ödeme, Kredi Kartına İade, İade Geri Ödemesi", adim: "hareket-odeme", cagri: 0 },
  { dosya: "hof-accounts.js", pencere: "Cari hareketi: Ödeme (POS İadesi)", adim: "hareket-pos-iadesi", cagri: 0 },
  { dosya: "hof-accounts.js", pencere: "Cari hareketi: şüpheli carisinde tahsilat", adim: "hareket-supheli", cagri: 0 },
  { dosya: "hof-accounts.js", pencere: "Ödemeyi Düzelt › Gider Ödemesi (Karşılığını da Yaz)", adim: "gider-odemesi", cagri: 0 },
  { dosya: "hof-accounts.js", pencere: "Alacak Kaydını Düzelt › Neden", adim: "alacak-nedeni", cagri: 0 },
  { dosya: "hof-accounts.js", pencere: "Pasife Al / Etkinleştir", neden: "Tek alan (durum) değiştiren düğme; penceresi ve kutusu yok, gövdesi yalnız { status }." },
  // ---------- Taksitler ----------
  { dosya: "hof-plans.js", pencere: "Kartı Düzenle", adim: "taksit-karti" },
  { dosya: "hof-plans.js", pencere: "Taksiti düzelt", adim: "taksit-satiri" },
  { dosya: "hof-plans.js", pencere: "Tahsilatı / Ödemeyi Düzelt (karttan)", adim: "taksit-tahsilat" },
  { dosya: "hof-plans.js", pencere: "Kartı Kapat", neden: "Onay kutusu (kalan borçta kalır); kart bilgisini düzenlemez, gövdesi { status, closeRemaining }." },
  { dosya: "hof-plans.js", pencere: "Yeniden Aç / Kapat", neden: "Tek alan (durum) değiştiren düğme; penceresi yok, gövdesi yalnız { status }." },
  { dosya: "hof-plans.js", pencere: "Grubun Adı / Alt Grubun Adı", adim: "kart-grubu" },
  // ---------- Çek / Senet ----------
  { dosya: "hof-cheques.js", pencere: "Çek / Senet Düzenle (alınan)", adim: "cek-alinan" },
  { dosya: "hof-cheques.js", pencere: "Çek / Senet Düzenle (verilen; aynı form, aynı numara onayından sonraki ikinci gönderim)", adim: "cek-verilen" },
  // ---------- Banka ----------
  { dosya: "hof-bank.js", pencere: "Banka Ayarları", adim: "banka-ayarlari" },
  { dosya: "hof-bank.js", pencere: "Hesabı Düzenle", adim: "banka-hesabi" },
  { dosya: "hof-bank.js", pencere: "Kredi Kartını Düzenle", adim: "banka-hesabi" },
  { dosya: "hof-bank.js", pencere: "Kartı Bankasına Bağla", neden: "Onay kutusu; yalnız { parentId } gönderir, kartın öbür bilgisi formda yok." },
  { dosya: "hof-bank.js", pencere: "Açıklamayı Düzelt (işlem)", adim: "banka-duzelt" },
  { dosya: "hof-bank.js", pencere: "… Tanımla (hesapta 'Kullan' işareti)", neden: "Hesap seçtiren pencere; yalnız seçilen işareti { useCard / useCheque / useNote / usePos: true } gönderir." },
  { dosya: "hof-bank.js", pencere: "İşlemi Düzelt (ters kayıt + yeni işlem, POST)", adim: "banka-duzelt", cagri: 0 },
  { dosya: "hof-bank.js", pencere: "Açılışı Düzelt (ters kayıt + yeni açılış, POST)", adim: "banka-acilis", cagri: 0 },
  { dosya: "hof-bank-pos.js", pencere: "POS'u Düzenle", adim: "pos-karti" },
  { dosya: "hof-bank-pos.js", pencere: "Komisyon Oranları (POST)", adim: "pos-karti", cagri: 0 },
  // ---------- Stok ve Maliyet ----------
  { dosya: "hof-stock.js", pencere: "Ürünü / Hizmeti Düzenle", adim: "stok-karti" },
  { dosya: "hof-stock.js", pencere: "Ürünü Düzenle ve hareketler (birim fiyat 4 hane)", adim: "stok-kurus-alti", cagri: 0 },
  { dosya: "hof-stock.js", pencere: "Girişi / Çıkışı / İadeyi Düzelt", adim: "stok-hareketi" },
  { dosya: "hof-stock.js", pencere: "İadeyi Düzelt (iadenin taksit kartını küçülttüğü durum)", adim: "stok-iade-kart", cagri: 0 },
  { dosya: "hof-maliyet.js", pencere: "Maliyet Hesap Kartı", adim: "maliyet-karti" },
  // ---------- Kasa, İşlem Geçmişi ----------
  { dosya: "hof-workspace.js", pencere: "Kayıt Tahsilatını Düzelt", neden: "Kayıttan tahsilat üretimde kapalı (config.legacyCasePayments yalnız testlerde); eski satıra Düzelt düğmesi sunulmaz." },
  { dosya: "hof-workspace.js", pencere: "Kasa: Ödemeyi / Tahsilatı Düzelt", adim: "kasa-hareketi" },
  { dosya: "hof-workspace.js", pencere: "Kasa: Transferi Düzelt", adim: "kasa-hareketi" },
  { dosya: "hof-workspace.js", pencere: "Kasa Açılış Bakiyesini Düzelt (POST)", adim: "kasa-hareketi", cagri: 0 },
  { dosya: "hof-workspace.js", pencere: "Etiketler (ekran adları)", neden: "Kayıt düzenlemez; yalnız kullanıcının değiştirdiği adları gönderir, değişiklik yoksa istek gitmez." },
  { dosya: "hof-workspace.js", pencere: "İşlem Geçmişi: Not / Telefon / Haciz Düzelt", adim: "islem-gecmisi" },
  // ---------- Yetkisi az kullanıcı ----------
  { dosya: "hof-accounts.js", pencere: "Cari, tahsilat, çek, taksit, stok pencereleri: fatura / banka / cari / taksit / satış yetkisi olmayan kullanıcı, personel, avukat", adim: "yetki", cagri: 0 },
];
