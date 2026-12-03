# D4a TUR 5 — RAPOR (TASLAK; adım adım doluyor)

Taban `t252-d4a5-taban` (7da725066). Yedek dalı `claude/ajan-252-d4a5`. Tasarım ve yeniden üretim: `docs/devir/2.5.2-DEVAM/d4a5-tasarim.md`.

## §0 KESİNTİDEN SONRA (ilk ajan 03.12.2026 15:03:43 UTC'de kapsayıcı yenilenince kesildi; devam ajanı c7315aec9'dan sürdürdü)

Kesik nokta `t252-d4a5-kesik` = c7315aec9; rapor taslağının commit edilmemiş 41 satırı ana oturumun sakladığı fark dosyasından uygulandı (b8cdea81c). Taban kopyası
yeniden kuruldu: `/dev/shm/d4a5d-eski` (`git worktree add --detach` t252-d4a5-taban, seyrek). Durum koddan, commit listesinden ve not defterinden okundu (tahmin değil):

| Madde | Durum | Commit / kanıt | Not |
|---|---|---|---|
| İş 0 yeniden üretim + nasıl bozulur + tasarım | BİTTİ | 5b4386119, ee38b73e8 | — |
| İş 1 (2a; S-D4B2-1 = A) | BİTTİ | 55bdb02ba | — |
| İş 2 (2b şüpheli ≤K) | BİTTİ | 816dc4f77 (+ 32dac8fe4 519 alanı, b4e874495 iz istisnası) | — |
| İş 3 (invoice:cheque) | BİTTİ (kod + test); EKRAN GÖRÜNTÜSÜ YAPILMADI | f6ec2f15a | ilk ajanın betiği not defterinde (`d4a5/betik/ekran-evrak.mjs`), çıktı yok — bu devamda koşulur |
| İş 4 (cheque:collections bekleyen) | BİTTİ | f6ec2f15a, a64c802df (BİLEREK test ön koşulu) | — |
| İş 5 | YAPILMADI — ilk ajanın commit'lerinde YOK (`git diff --stat t252-d4a5-taban..c7315aec9` İş 5'in hiçbir yerine — devirliKur yardımcısı, 590 / 591 denetimi, Excel kartının cari girdisi, stok fiyatı — dokunmuyor; rapor taslağında da yok) | — | bu devamda S-DKDV-1 = B KODLANDI (48866acf6); kalanı 'D4a TUR 6'YA' (nedenleriyle, aşağıda) |
| İş 6 kâhin karşılaştırması | YARIM → YENİDEN | not defterindeki 'yeni' koşular 14:30'da, ürün kodunu değiştiren 32dac8fe4'ten (14:59) ÖNCE; taban koşusu yarıda (kopya silindi) | kanıt sayılmaz; taban + son kod yeniden |
| İş 7 hız | YARIM | c7315aec9: ölçümler 14:50'den önce (`neden-*` damgaları 14:50–14:55 UTC, betik onlardan önce) — 32dac8fe4'ten (14:59) ÖNCE; `dok-yeni` yok | 32dac8fe4'ün değiştirdiği Mutabakat ve 519 beklenen yolları + bu devamın değiştirdiği kuru koşu son kodla yeniden ölçülür; öbür yollar ölçülmüş |
| İş 8 mutasyon | YARIM (kanıt değil) | not defterinde commit edilmemiş sonuç (M04, M08 YAŞADI; kopya 32dac8fe4'ten önce kurulmuş, silindi) | son kodla yeniden; yaşayanlara test |
| İş 9 tam `npm test` | YARIM | parça 1 / 4 yarıda, sonuç yok | dört parça yeniden (son koddan sonra) |
| Kabul (1–4) 100 bin sınıf tablosu iki TZ | BİTTİ (f6ec2f15a koduyla) | 5622f3de1 | bu devamın kodu devir denetimine dokunduğu için iki TZ yeniden |
| Kabul — yeni testler taban kırmızı / yeni yeşil iki TZ | BİTTİ | cf7f439c6 | S-DKDV-1 testi bu devamda (`d4a5d-donem`) |
| Kabul — devirsiz eşdeğerlik (bayt bayt) | YARIM | c7315aec9: 16 yolun 14'ü aynı; Mutabakat / 519 farkı 32dac8fe4'le kapatıldı, `dok-yeni` kanıtı yok | yeniden |
| Komşu taraması (ders 10) | BİTTİ (5 parça) | cf7f439c6 | bu devamda devir komşuları (a00 + a01 + yeni test + Açılış Eşleştirme) yeniden: 236 / 236, 242 / 242 (UTC) |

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

6. **İş 5 — S-DKDV-1 = B (Açılış Eşleştirme ile 590'a yazılan tutar; bu devamda, 48866acf6 + c6bec50dc).** Önce: Açılış Eşleştirme'de 519'un bir kısmı 590 Dönem Net Kârı'na
   dağıtılmış şirkette (örnek: 519'daki 50.000,00 → 500'e 40.000,00 + 590'a 10.000,00; yıl içinde Borç Yaz 12.373,00) devir "Devir Denetimi Tutmadı — Hazırlanan kopyalarda
   devrin denetimi tutmadı: Arşiv 590 / 591 = Planın Dönem Sonucu." ile duruyordu (değişmez beklenen −12.373,00, bulunan −22.373,00; Mutabakat yeşilken — kullanıcı için çıkmaz).
   Sonra: denetim planın dönem sonucunu K ve öncesi tarihli Açılış Eşleştirme fişlerinin 590 / 591 tutarıyla (ters kaydı dahil) BİRLİKTE karşılaştırır; devir biter, arşivde
   590 = 22.373,00, yeni yılda 590 açılışı 22.373,00 alacak (S-1 = A — aynen; geçmiş yıl kârı olarak), 500 / Kasa / cari devirsizle aynı. Eşleştirme ters kaydedilip yalnız 500'e
   yeniden eşleştirildiyse yeni yılda 590 = 12.373,00 (yalnız dönem sonucu). Başka yoldan (Açılış Eşleştirme dışı fiş) 590 / 591'e yazılan tutar için denetim AYNEN durdurur.
   Devir Raporu'nda "Kapanış" bölümünde 590'ın kapanış öncesi (10.000,00) / sonrası (22.373,00) satırı zaten görünüyor (rapor kodu değişmedi). Devirsiz dosyada hiçbir yanıt değişmez
   (değişiklik yalnız devrin arşiv denetiminde).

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

Takas ZORLA (TANI; `hiz.sh hazirla`, bu turun kodu, UTC): takas `done`; gerçek yeni yıl dosyasının Mutabakat'ında yalnız `stock:opening` 903 ve `opening:519` −7,97
(`d4a5-hiz/hazirla-devirli-ozet.json`). 336.90 farkı Mutabakat'ta görünmez (alt defteri de yok) — yalnız kuru koşunun devirli = devirsiz değişmezinde.

## §3 Değişen dosyalar

| Dosya | İş | Ne |
|---|---|---|
| server/lib/devir/apply.mjs | 2a, 2b, 3, 4, ad | hesapsız 102.00 / 108.00 açılış fişi; cari şüpheli satırı (adım 7); evrak bağında arşiv başvurusu (9b); tahsildeki evrak K+1 + devir başlığı (6b); değişmez adı |
| server/routes/devir.mjs | 2a | takas başlatma reddi yalnız 102.00 / 108.00 dışındaki atanmamış alt hesapta |
| server/lib/doubtful-gl.mjs | 2b | devir kaydı K+1 açılışı (Al / karşılık), ≤K karşılık ve devir alacakları sayılmaz |
| server/lib/bank/doubtful.mjs | 2b | ikinci yükleyici devir alanları (yalnız devir kaydında), SQL alacaklarında devir- dışı, doubtful:records ≤K başlıkları arşive |
| server/lib/ledger-opening.mjs | 2b | 519 beklenenine şüpheli karşılık açılışı parçası (yalnız devirli dosyada alan) |
| server/lib/devir/plan-reader.mjs, plan.mjs | 3 | evrağın fatura bağı plana (kalan evrak + K sonrası evrak), künye |
| server/lib/integrity.mjs | 3 | invoice:cheque devirli dosyada aynı carinin devir kalemini tanır (devirsiz sorgu aynı) |
| server/routes/cheques.mjs, client/assets/hof-cheques.js | 3 | arşiv künyesi, kilit metni, 409 metni; Fatura satırı düz metin |
| test/devir-d4a5-atanmamis / -supheli / -evrak.test.mjs | yeni | 7 + 22 + 8 test |
| test/devir-d4b2-takas.test.mjs | BİLEREK | 102.00 reddi beklentisi kalktı; 'değişmez kırmızı → takas yok' dişi kopyada bozulan kasa açılışına taşındı (evrak artık durdurmuyor) |
| test/devir-d4a4-kapi.test.mjs | BİLEREK | ön koşul: tahsildeki evrağın kaydı yeni yılda K+1'de, devir başlığıyla |
| test/defter-kaynak-iz-250.test.mjs, test/devir-d4a4-kilit-istisna.test.mjs | BİLEREK | 2b'nin türettiği üç şüpheli devir sütunu gerekçeli istisnada (LOCK_SQL Dönem Kilidi — dosya sınırı dışı); tarama devir_provision_minor'ı da kapsar |

TARAMA (ders 10 — komşular `git grep` ile: doubtful-gl / bank/doubtful / ledger-opening / devir / cheques / integrity okuyucuları; liste `d4a5-komsu/parca-*.txt`, 175 dosya):

| Parça | Dosya | Sonuç (son kod) |
|---|---|---|
| a00 | 34 | 228 / 228 |
| a01 | 30 | 242 / 242 (ilk koşuda devir-d4a4-kapi ön koşulu kırmızı → a64c802df) |
| b00 | 39 | 384 / 384 |
| b01 | 36 | 411 / 412 — defter-kaynak-iz-250 (2b sütunları kilit izinde değildi) → b4e874495; o dosya + kilit-istisna 7 / 7; b01'in tamamı tam testte (§9) |
| b02 | 36 | 428 / 428 |

## §4 Yeni / değişen testler — kırmızı (taban, ayrı kopya /dev/shm/d4a5-eski) → yeşil (bu tur), iki TZ

| Test | Taban UTC / İstanbul | Kırmızı nedeni (iletisi okundu) | Bu tur UTC / İstanbul |
|---|---|---|---|
| devir-d4a5-atanmamis | 1 / 7, 1 / 7 | kuru koşu `102|102.00| beklenen −20000 bulunan 0`, `108|108.00| beklenen 30000 bulunan 0`; takas 409 "…hesabı atanmamış banka / POS bakiyesi var: 102.00 … alacak yönünde 200,00 TL ve 108.00 … borç yönünde 300,00 TL…"; devamı "devir yapıldı" | 7 / 7, 7 / 7 |
| devir-d4a5-supheli | 2 / 22, 2 / 22 | yeni-k-oncesi-madde (doubtful-take ≤K), 128 / 129 bekleyen farkı, takas 'stopped' | 22 / 22, 22 / 22 |
| devir-d4a5-evrak | 1 / 8, 1 / 8 | mutabakat-yeni-yil invoice:cheque + cheque:collections; takas 'stopped' | 8 / 8, 8 / 8 |
| devir-d4b2-takas (BİLEREK) | — | — | 6 / 6 |
| devir-d4a4-kapi (BİLEREK) | (tabanda eski ön koşul yeşil; yeni ön koşul tabanda kırmızı olur — given_date ≤ K) | — | 2 / 2, 2 / 2 |
Son kodla birlikte koşu: `d4a5-yeni-UTC` / `d4a5-yeni-Europe-Istanbul` 45 / 45 (beş dosya; cf7f439c6).
