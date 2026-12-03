# D4a TUR 5 — RAPOR (TASLAK; adım adım doluyor)

Taban `t252-d4a5-taban` (7da725066). Yedek dalı `claude/ajan-252-d4a5`. Tasarım ve yeniden üretim: `docs/devir/2.5.2-DEVAM/d4a5-tasarim.md`.

## §1 Değişen gözlenebilir davranışlar (önce → sonra)

1. **2a — Hesabı atanmamış 102.00 / 108.00 (S-D4B2-1 = A).** Önce: takaslı devir başlatılınca 409 "Hesabı Atanmamış Banka Bakiyesi Var" (100 bin veride
   102.00 borç 3.989.613,41 TL, 108.00 borç 55.832.433,27 TL); kuru koşuda devirli ≠ devirsiz (yeni yılda 102.00 / 108.00 = 0). Sonra: yeni yıl dosyasına
   devrin gününde (01.01.2027) tek Banka Fişi "Açılış Bakiyesi · Hesabı Atanmamış Eski Hareketler" (açılış türü, hesapsız; satırlar 102.00 / 108.00 ↔ 519,
   yön bakiyenin işaretinden; devir izli) yazılır; takas başlar. Küçük senaryo (102.00 = −200, 108.00 = 300): yeni yılda Alt Hesap Mizanı, mizan,
   Hesabı Atanmamış toplamları, Banka Genel Bakış devirsizle aynı; Ocak'ta hesapsız havale 40 → 102.00 = −160 (iki dosyada); Ocak'ta yeni hesap (açılış
   05.01.2027) + Kurulum Sihirbazı → kapanış tutarı {banka −160, kart 300} iki dosyada aynı. POS tanımına bağlı bekleyen 108.NN ve sahipsiz 300 / 309 için ret AYNEN.
2. **2b — Şüpheli alacak ≤K.** Önce: yeni yılda kaydın ≤K "Şüpheliye Al" / karşılık maddeleri ≤K tarihli üretiliyordu (yeni-k-oncesi-madde), devir açılış alanları
   hiçbir okuyucuda yoktu, carinin kartı 128 payını kaybediyordu (küçük senaryo: kart 400 ↔ devirsiz 900). Sonra: kayıt yeni yılda 01.01.2027'de K'deki açık tutarıyla
   ("Şüpheli Alacak Devir Açılışı" B 128 / A kontrol) ve karşılığıyla ("Karşılık Devir Açılışı" B 519 / A 129) açılır; carinin kartına aynı gün "Devir: Şüpheli Alacak
   (Kayıt gg.aa.yyyy)" borç satırı (B kontrol / A 519) — kart = kontrol + 128 devirsizle aynı; devrin açılış alacakları şüpheliden düşen tahsilat sayılmaz;
   Mutabakat'ın şüpheli denetimleri devir kaydının ≤K başlıklarını arşive bırakır; 519 beklenenine karşılık açılışı parçası girer.
3. **İş 3 — Evrağın fatura bağı (invoice:cheque).** Önce: yeni yılda kalan evrağın `invoice_id`'si arşivdeki faturayı gösteriyordu → Mutabakat "invoice:cheque"
   kırmızı (100 bin: 5). Sonra: fatura açık kalem olarak devredildiyse bağ devir kalemine (`devir-<yıl>-kalem-inv:<fatura>`), ≤K kapanmışsa '' + arşiv başvurusu
   (künye her iki durumda). Evrak kartında Fatura satırı "Arşiv 2026 · Fatura No …" (düz metin); "faturaya bağlı" kilidi AYNEN (Sil yok, tutar / cari / tarih kapalı);
   kilidin nedeni: "Bu evrak Arşiv 2026 · Fatura No … ile kaydedildi; fatura devredilmiş yılda (arşivde) olduğu için evrak silinemez; tutarı, carisi ve tarihi
   değişmez. Vade, no, banka ve açıklama Düzenle ile düzeltilir. Düzeltme gerekiyorsa yönetici Yıl Sonu Devri'nden devri geri almalı." Sil / ana alan değişikliği 409 aynı cümleyle.
4. **İş 4 — K'de bankada tahsildeki evrak (cheque:collections pending).** Önce: yeni yılda verilme kaydı ≤K tarihli, başlığı budanmış → Mutabakat
   "cheque:collections" 8 (100 bin) ve takas "Devir Denetimi Tutmadı". Sonra: verilme kaydı 01.01.2027'ye taşınır, başlığı devrin yazdığı "Bankaya Tahsile Ver"
   (para satırı yok, devir izli, İşlem No'lu); arşivde AYNEN; tutar aynı. BİLİNEN: evrak kartının durum etiketi "Bankada Tahsilde · <banka> · 01.01.2027" (devirsizde asıl verilme günü).
5. **Devir Denetimi Tutmadı cümlesi:** değişmez adı "Hesap Bazında Devirli = Devirsiz (Cari, 519, KDV, 6 / 7 Sınıfı — D4a TUR 2 ve G-3 Bekleniyor)" → "… (Cari, 519, KDV, 6 / 7 Sınıfı)"
   (iç iş adı kullanıcıya gidiyordu — 100 bin takasında görüldü).

## §2 100 BİN SINIF TABLOSU (temiz-100k; taban = `d4a5-taban/sinif-taban-*` UTC; bu tur = `d4a5-sinif/sinif-yeni-takas-*` UTC ve İstanbul, kod f6ec2f15a)

| Değişmez / sınıf | Taban | Bu tur (UTC) | Bu tur (İstanbul) | Kök neden / not |
|---|---|---|---|---|
| Takas başlatma | 409 atanmamış banka | başladı | başladı | 2a |
| devirli-devirsiz 102.00 / 108.00 | −3.989.613,41 / −55.832.433,27 | 0 | 0 | 2a |
| devirli-devirsiz-bekleyen 120 (Şüpheli B T11) | −1.690,70 | 0 | 0 | 2b |
| devirli-devirsiz-bekleyen 336.90 | +38.675.590,36 | +38.675.590,36 | +38.675.590,36 | D4a TUR 6 (göç) |
| devirli-devirsiz-bekleyen 519 | +21.148.147,02 | −38.675.590,36 | −38.675.590,36 | yalnız 336.90'ın karşılığı kaldı (2a / 2b'nin 519 payı kapandı) |
| yeni-k-oncesi-madde | 2 (doubtful-take) | 0 | 0 | 2b |
| Mutabakat doubtful:balance / records | 1 / 2 | 0 / 0 | 0 / 0 | 2b |
| Mutabakat ledger:rule-diff | 2 (1.690,70) | 0 | 0 | 2b |
| Mutabakat invoice:cheque | 5 | 0 | 0 | İş 3 |
| Mutabakat cheque:collections | 8 (pending) | 0 | 0 | İş 4 |
| Mutabakat stock:opening / opening:519 | 903 / −7,97 | 903 / −7,97 | 903 / −7,97 | S-D4A4-1 (kullanıcıda) |
| Takas sonucu | (başlamadı) | Devir Denetimi Tutmadı | Devir Denetimi Tutmadı | 336.90 + stok / 519 −7,97 — beklenen |

Programın durma cümlesi (AYNEN, kod f6ec2f15a — §1 madde 5'teki ad düzeltmesinden ÖNCE): "Hazırlanan kopyalarda devrin denetimi tutmadı: Hesap Bazında Devirli = Devirsiz
(Cari, 519, KDV, 6 / 7 Sınıfı — D4a TUR 2 ve G-3 Bekleniyor) ve Mutabakat Testi (Yeni Yıl). Denetimi tutmayan devir arşivin ve yeni yılın bakiyelerini bozar; devir
uygulanmadı. Yapılacaklar: (1) Mutabakat Testi'ni çalıştırın; kırmızı madde kalmasın. (2) Ön İzleme'yi yeniden başlatıp Devir Raporu'nu inceleyin. (3) Sorun sürerse
Devir Raporu'nu destek ekibine iletin. Gidilecek yer: Yönetim › Sistem › Mutabakat Testi. Verileriniz değişmedi; hazırlanan kopyalar silindi."
Ön denetim: DURDURUR yok; UYARIR aralik-mahsubu, yeniden-baslatma, erken-devir (taban = bu tur).

(Sonraki bölümler koşular bittikçe dolar.)
