# 2.5.8 / TEKLİF — planı bağımsız okuma (kod yazılmaz)

Ad: `teklif-okuma` · Dal: `ajan-258-teklif-okuma` · Taban: ana oturumun verdiği commit (ürün kodu v2.5.7). `ORTAK-KOD.md`'nin "Çalışma yeri", yük ve dil kuralları geçerli; ürün koduna DOKUNULMAZ.
Okunacaklar: `docs/devir/2.5.8-TEKLIF-PLANI.md` (tamamı) · `T1-teklif-sunucu.md` · `T1-teklif-ekran.md` · `plan-arastirma/teklif/harita-*.md` · 2.5.8-SORULAR.md'de S-258-44 … 47 · planın 8b bölümü (S-258-51 "Önce Avansı Düş" kutusu, S-258-52 "+ Yeni Sipariş").
Planı yazan bunları kendi okudu; siz onu ÇÜRÜTMEYE çalışırsınız. Amacınız övmek ya da genişletmek değil, kod yazılmadan önce yanlışı bulmak. Yeni özellik önermeyin.

## Sorular
1. HANGİ GÜNLÜK İŞTE YANLIŞ SAYI ÇIKAR? Kâğıtta sayıyla yürütün: 30.000'lik mutfak, 5.000 kapora, iki parça teslim, 5 taksit · eski borcu olan müşteri · "Önce Avansı Düş" işaretli ve işaretsiz (500 TL avanslı müşteride 12 taksit; taslak, Düzenle, iptal edip yeniden kesme) · faturayı Düzenle (miktar, cari, satır sil / ekle) · iptal, yeniden kes, Silinenler'den geri yükle · iade ve iade iptali · dövizli, iskontolu, KDV dahil siparişin üç parçada faturalanması (kuruş toplamı siparişe eşit mi) ·
   60'ı Aralık'ta 40'ı Ocak'ta faturalanan sipariş, arada devir, sonra Devri Yenile · iki kişi aynı anda.
2. HANGİ MEVCUT YOL PLANA GİRMEMİŞ? Toplu Faturala, gelen e-Fatura, fatura Kopyala / Tekrarla, Excel yükleme, Mahsup Et, İşlem Geçmişi ve Değişiklik Geçmişi, Silinenler ve kalıcı silme, Şirket Verisini Sıfırla, yedekten geri yükleme (eski sürümün yedeği), iki şirket, arşiv yılı, yalnız görüntülenen (daha yeni) dosya, Hızlı Arama, zil, mobil, Destek Dosyası, lisansı bitmiş ofis.
3. PLANIN PROGRAM HAKKINDAKİ İDDİALARI DOĞRU MU? En riskli beşini gerçek programda API'den koşun (betik ve çıktı kendi klasörünüzde): faturanın hesabı parça parça bölününce kuruş · avansın yeni faturaya kendiliğinden düşmesi (eski borçlu ve borçsuz) · fatura düzenlenince kalemlerin kimliği · silinen numaranın durumu · geçen yılın faturasının arşivden okunması.
4. İKİ TÜRLÜ OKUNACAK CÜMLE ya da plan ↔ T1 çelişkisi var mı?

## Çıktı
`docs/devir/2.5.8-DEVAM/teklif-okuma/RAPOR.md` (kendi dalınızda, commit + `claude/ajan-258-teklif-okuma`; en çok ~8.000 karakter). Her bulgu bir satır: iddia · kanıt (dosya:satır ya da koşu çıktısı) · hangi günlük işte ne olur (sayıyla) · plana yazılacak cümle · ağırlık (para / veri / görünüm). Kural isteyenler ayrı: günlük örnek + üç şık + öneri. Bulgu yoksa "bulunamadı" yazılır, uydurulmaz.
Koşulmayan iddia "koşulmadı" diye yazılır. Süre hedefi 40 dakika. Son iletiniz en çok 15 satır.
