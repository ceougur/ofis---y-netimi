# s10 incelemelerinin DÜŞÜK ve DOĞRULANMADI maddeleri (AYNEN; 23.12.2026)

## para1
- D1 · Mahsup edilmiş fatura mahsup tutarının altına düşürülünce ret doğru ama iletisi anlaşılmaz ('defterler arasında sapma … yöneticinize bildirin'); 'önce mahsubu kaldırın' demeli. 2.5.3'te aynı.
- D2 · Mahsupta alış faturasının kartında karşı belge yerine kendi numarası yazıyor ('Mahsup · Alış V-60', V-60'ın kartında). 2.5.3'te aynı.
- D3 · Çek kartında vade / banka düzeltilince cari ekstresi ve 'Bu Faturayı Kapatanlar' eski vade / bankayı yazmayı sürdürüyor. 2.5.3'te aynı.
- D4 · Fatura kartında kuruş altı birim fiyat iki haneyle görünüyor (0,2345 → ₺0,23); PDF ve tutar doğru. 2.5.3'e bakılmadı.
- D5 · Taslak kartında 'Peşin ödeme yok' yazıyor ve vade görünmüyor; taslak açılınca nakit ve vade yerinde. 2.5.3'e bakılmadı.
- D6 · Fatura yeniden kaydedilince aynı gün içindeki satır sırası değişiyor (yürüyen bakiye oynar, toplam aynı). 2.5.3'e bakılmadı.
- D7 · Taksit toplamı kart toplamından azken taksit tablosunun Ödenen toplamı (86,66) Tahsil Edilen'den (120) farklı; ekran farkı ayrıca söylüyor. 2.5.3'e bakılmadı.
- D8 · KDV dahil fatura parça parça iade edilince iade matrahı 574,95 (faturada 574,94), KDV 57,48 (57,49); genel toplam birebir, yalnız yuvarlama. 2.5.3'e bakılmadı.

## para2
- D1 Banka İşlem Kartı › Düzelt: hiçbir şey değiştirilmeden kaydedilince ters kayıt + yeni fiş yazılır; banka raporlarında dönem giriş / çıkışı şişer, bakiye aynı. 2.5.3'te denendi: aynı.
- D2 Bankaya geçmiş POS tahsilatı silinip geri yüklenince Banka Masraf Raporu'nda ilk komisyonun BSMV ayrımı kaybolur (5,72 + 0,28 → 6,00 + 0,00); toplam doğru. 2.5.3'te denendi: aynı.
- D3 İkinci yıl devrinden sonra fatura numarası yalnız Açık Faturalar'da değil (yazılı sınır), cari kartı ve ekstrede de kaybolur ('Devir: Borç Yaz (03.09.2026)'); tarih, vade ve tutar doğru. İlk kez Ocak 2028'de görülür.
- D4 Devirden sonra karşılıksız çıkan çekin tutarı Alacak Yaşlandırma'da faturanın yaşından değil çekin işlem gününden sayılır (90+ yerine 1–30); bakiye ve Gecikmiş doğru.
- D5 Devredilmiş caride kart 'Bu carinin faturası yok' yazar, oysa geçen yılın açık faturası devir satırında durur.
- D6 Birleşik Rapor'da 'Cari Alacak' portföydeki çekleri de içerir (16.565,33 ↔ Cari Listesi'ndeki borçlular 15.234,93), 'Cari Borç' verilen çeki; ekranda bunu söyleyen not yok.
- D7 Stok kartında 'Toplam Çıkış ₺' parasız sayım farkını satış fiyatıyla sayar (543,25 → 563,15), 'Toplam Giriş ₺' parasız açılışı saymaz.
- D8 Sonradan düzeltilen alış fiyatı, o fiyatla yapılmış satışın Kârlılık maliyetini düzeltmez (raporda yazılı davranış; yıl sonu 621'i etkilemez).
- D9 Vergi Ödemesi'nde 'Diğer Vergi' seçilince de KDV'nin 360 borcu gösterilir.
- D10 Devirden sonra şüphelili caride Borç ve Alacak Toplamı şüpheli tutar kadar büyük görünür; bakiye doğru.
- D11 Yönetim › Sistem'de 'kurumsal kartlar' yazıyor (görünen metinde 'Kurumsal' kullanılmayacaktı).
- D12 Kilitli dönemin faturasında Düzenle ve Sil pasif, İptal Et açık; basınca açık iletiyle reddedilir, veri değişmez.
- D3–D12 2.5.3'te DENENMEDİ.

## ekran1
- E1-6: Görevler penceresinde kayda bağlı görev, kaydın adı yerine iç kod yazıyor ("mülk satir:7ac4…") ve oradan kayda gidilmiyor; zildeki Kayda Git doğru kaydı açtı (2.5.3'te de var).
- Vazgeç dolu formu sormadan kapatıyor (Esc soruyor); Yeni Kayıt'ta son kutudan Tab + Enter Vazgeç'e basıyor.
- Tablodaki Kayıt önerisinde aynı adlı iki kayıt ayırt edilemiyor; faturada aynı adlı cari seçilince cari no yazmıyor.
- Cari kartındaki "· Kayda git" yazısı tıklanmıyor (yanındaki ad tıklanıyor) ve yazım düzenine uymuyor.
- Ödeme Sözü rozeti gecikmiş sözü (15.12) değil en geç sözü (22.12) gösteriyor.
- Kuruş altı birim fiyat fatura kartında ₺0,07 görünüyor (0,0745; PDF doğru).
- Düzenlemede tutar kutuları tek haneli gösteriyor ("61,2", "138,8").
- Taslak fatura kartında girilmiş senet / vade görünmüyor ("Peşin ödeme yok").
- Faturadaki iade kutusu iptal edilmiş iadeyi de sayıyor ("2 iade", nedenlerde 1).
- Çek düzenlenince ya da geri yüklenince makbuz numarası değişiyor (11 → 12 → 13).
- Birden çok bankada ilk hesap seçili geliyor (kartta "Kart Seçin").
- "Otomatik" seçeneğinin adı formdan forma değişiyor (En Eski Açık Fatura / Vadesi En Önce Gelen).
- 18 gün gecikmiş çek için de "7 gün içinde" yazıyor.
- Kasa eksi iletisinde "başka bir kasadan" geçiyor.
- Çek vadesi eksikken önce onay penceresi, sonra hata çıkıyor.

## ekran2
- Pasif hesap / kartla yazılmış banka fişinin İşlemi Düzelt penceresi başka hesabı seçili gösteriyor; kaydı sunucu nedeniyle reddediyor, veri değişmiyor.
- Yeni açılan Uzman ve Muhasebe kullanıcısında yetki kaldırılmadığı hâlde "−2" yazıyor (ekranda görünmeyen iki banka yetkisi düşüyor); bugün etkisi görülmedi.
- Devri Yenile'nin "Düzeltme Yeni Yıla Dokunuyor" nedeni yalnız "1 kayıt" diyor; hangi kayıt, tutar ve tarih yazmıyor.
- Mahsup edilecek Aralık KDV'si yokken de "Önce Aralık Mahsubunu Yapın" uyarısı çıkıyor; gidilen pencerede düğme pasif.
- Devirden sonra şüpheli alacağı olan carinin Borç / Alacak Toplamı şüpheli tutar kadar büyük (6.791 / 3.050 → 7.891 / 4.150); bakiye aynı.
- Stok Durumu › Kritik Seviyedekiler, kritik seviyesi 3 olan −2 stoklu ürünü göstermiyor; Kategoriye Göre raporu aynı ürünü kritik ve tükenen sayıyor.
- Stok listesi 0,0745 fiyatı ₺0,07, 3,125'i ₺3,13 gösteriyor; düzenleme penceresi doğru.
- Stok Hareketleri, Çek / Senet Hareketleri ve iki yönlü Çek / Senet Portföyü raporlarında TOPLAM satırı yok.
- Nakit Akış'ta kaynak sütunu "pos" (küçük harf) yazıyor; pasif kartın 272,20 borcu orada görünmüyor.
- Anlık Durum, 14 gün gecikmiş verilen çek için "₺1.720 çek 7 gün içinde" yazıyor.
- Kasa'daki "Tahsilat · Bu Ay" açılış bakiyesini de sayıyor.
- Kullanılan İzinler yarım gün (7,5) kabul etmiyor.
- Elle WhatsApp "Ödeme Hatırlatma" metni tedarikçiye "güncel alacağınız … Ödemeniz için teşekkür ederiz" yazıyor.
