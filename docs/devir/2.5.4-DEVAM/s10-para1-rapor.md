YÜKSEK / ORTA VAR (1) — ara rapor, inceleme sürüyor

# para1 — mali müşavir gözü (ace3aad17)

## BULGULAR

### B1 · ORTA · Alış faturası silinince / iptal edilince ürünün Alış Fiyatı silinen faturadaki yanlış fiyatta kalıyor
- Ekran: Fatura → Sil (İptal Et) · Stok kartı · Stok Durumu · Ürün Bazında Satış ve Kârlılık.
- Adımlar (21.11.2026): DET3 21 adet, Alış Fiyatı 99,10 (son geçerli alış). Vadi İçecek'e Stoğa Mal Alışı V-61: DET3 6 adet, birim fiyat yanlışlıkla 971 →
  Faturayı Kaydet → aynı kartta Sil. Sonra Işık Yurt'a DET3 2 adet satış.
- Beklenen: silme penceresi "Bütün etkileri birlikte geri alınır (stok, …)" diyor → Alış Fiyatı 99,10, stok değeri 21 × 99,10 = 2.081,10; satışın maliyeti 198,20.
- Görülen: adet 21'e döner ama Alış Fiyatı 971,00 kalır, stok değeri 20.391,00 (fark 18.309,90); hareketlerde 971'lik satır yoktur, nereden geldiği görülmez.
  Sonraki satışın maliyeti 2 × 971 = 1.942 yazılır; kârlılıkta DET3 kârı −1.233,12 ve satışa DONAR.
- Düzenle ile fiyat düzeltilince (971 → 99,10) Alış Fiyatı doğru düzelir; yalnız Sil ve İptal Et geri çevirmez.
- 2.5.3: AYNI (öğe: 21 × 99,10 = 2.081,10 → sil → 21 × 971 = 20.391; iptal de aynı). Yayında da var.
- Ne sıklıkta: yanlış fiyatlı alış silinince / iptal edilince — ayda bir düzeyinde (her silinen alışta, fiyat öncekinden farklıysa).
- Etkisi: stok değeri (Stok, Stok Durumu, Kategoriye Göre Stok Değeri), satış ekranındaki Maliyet, sonraki satışların kârı. Mizan, cari, KDV, stok ADEDİ doğru.
- En küçük öneri: silme / iptalde ürünün Alış Fiyatı hâlâ bu faturanın yazdığı değerse, kalan son geçerli alışın (yoksa faturadan önceki) fiyatına dönsün.
- Resim: s10-para1-kanit/b1-karlilik.jpg
