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

## §5 İş 5 — durum (bu devam)

| Madde | Durum | Neden |
|---|---|---|
| S-DKDV-1 = B | KODLANDI (48866acf6, test c6bec50dc) | dosya sınırında (`lib/devir/apply.mjs` arşiv denetimi); göç yok; taban 3 / 5 (beklenen nedenle) → 5 / 5, iki TZ |
| S-SUR7-1 = A (Excel kartının ödenmiş kısmı cari defterde Kayıt Tarihi'nde) | D4a TUR 6'YA | kodu tek borç sırasının kart girdisinde ve cari defterde (`lib/obligation-input.mjs` / `lib/obligation-queue.mjs`, `lib/accounts.mjs`) — bu turun dosya sınırı DIŞI (obligation-queue "yalnız oku"; accounts YAZAR listesinde yok); ayrıca devirsiz dosyada sayı değiştiren tek kural (D4a TUR 3 görev metni: Tahsilat raporları toplamı değişiyorsa O RAPOR İÇİN sorulur) — etki listesi (`git grep`) önce çıkarılmalı |
| S-D4B1-1 = A (faturasız girişli ürünün K değeri K'deki kart fiyatıyla) | D4a TUR 6'YA | stok açılış satırının fiyatı — bu turda "stok açılışı ve stok denetimi DEĞİŞTİRİLMEZ" (S-D4A4-1 yanıtı D4a TUR 6'da); aynı satırlar S-D4A4-1 = A (değer kuruşu kuruşuna) ile birlikte yazılmalı, ayrı turda iki kez yazmak çakışır |
| D4a TUR 3 İş 6 (plan okuyucu / ön izleme / ön denetim: Ödeme Sözü plan satırı, POS bekleyen 108.NN, BM-K2-1 'önce Ters Kaydet' adımı + kalıcı test, tersKayitKSonrasi ön izlemede, bankaya geçmemiş POS, Devri Yenile'nin iki dosyalı okuyucu arayüzü) | D4a TUR 6'YA | görev metninin sırası: "1 ve 2 ve kanıtı MUTLAKA biter; 5'in kalanı D4a TUR 6'ya" — bu devamın zamanı kesintiden sonra yarım kalan zorunlu kanıta (kâhin, hız, mutasyon, tam test dört parça, sınıf tablosu yinelemesi) gitti; altı alt madde ayrı kırmızı test ister |
| BM-D4A3-1 (4) devir test yardımcısı (devirliKur programın kimlik kalıbı / programın devri; ölçüm şartı atlama kancası kalkar) | D4a TUR 6'YA | aynı neden (zaman); yardımcıyı 3 dosya (iki test + bir ölçüm betiği), kancayı 6 test / ölçüm dosyası kullanıyor — kanca ancak kalan sınıflar (336.90 göçü, stok S-D4A4-1) kapanınca kalkar: D4a TUR 6'nın göçünden SONRA yapmak doğal sıra (kancasız takas o zaman 100 bin veride de geçer) |

## §6 'D4a TUR 6'YA' listesi

1. 336.90 kayıt tahsilatı açılışı (GÖÇ — BM-D4A4-1 (3)); 100 bin veride devirli-devirsiz-bekleyen 336.90 +38.675.590,36 / 519 −38.675.590,36 kalan tek para farkı.
2. S-D4A4-1 = A (stok değeri kuruşu kuruşuna; tek açılış satırı; denetim değer üzerinden) + S-D4B1-1 = A (faturasız girişli ürünün K değeri) — aynı stok açılış satırı; 100 bin veride stock:opening 903 / opening:519 −7,97.
3. BM-6 ayrı işaret sütunu (GÖÇ — BM-D4A3-1 (2)), KDV Özeti detayı (GÖÇ — BM-D4A3-1 (3)), v2.5.1 gerçek kodundan zincirleme göç + Tablodan Aktar ≤K kalıcı testi (D4a TUR 3 İş 9).
4. S-SUR7-1 = A (dosya sınırı — yukarıda).
5. D4a TUR 3 İş 6'nın altı alt maddesi (yukarıda).
6. BM-D4A3-1 (4) devir test yardımcısı ve ölçüm şartı kancasının kaldırılması (göçten sonra).
7. Bu turun BİLİNEN'i: K'de bankada tahsildeki evrağın kartında durum etiketi "Bankada Tahsilde · <banka> · 01.01.2027" (devirsizde asıl verilme günü) — görünüm (sayılar aynı); karar gerekirse D5 ekranıyla.
8. `routes/devir.mjs` UNWRITTEN_MONEY'deki kullanılmayan "mahsup-ayirimi" adı (D4a TUR 4 §11 notu; temizlik — SONRAKİ SÜRÜME de olabilir).

## §7 D4c TUR 2 ile D4a TUR 6'nın sırası — ÖNERİ (karar baş mimarda)

ÖNERİ: **D4a TUR 6 ÖNCE, D4c TUR 2 SONRA.** Gerekçe: (1) D4a TUR 6 göç turu — yeni tablo / sütunlar (336.90 alt defteri, BM-6 işareti, KDV Özeti detayı) devir planının tablo sınıflamasına,
budamaya ve Devri Geri Al / Devri Yenile'nin geri yazdığı tablolara girer; D4c TUR 2 (Devri Yenile + Geri Al → yeniden devir + B1 düzeltme yolu) önce gelirse bu yeni tabloları
bilmeden yazılır ve D4a TUR 6'dan sonra yeniden açılır (BM-D4C1 (7): vat_openings / archive_refs geri almada ve Yenile'de — aynı aile). (2) 100 bin veride takaslı devrin önünde
kalan engeller (336.90, stok) D4a TUR 6'da; 1 Şubat'ın kritik yolu bu. (3) D4c TUR 2'nin B1 düzeltmesi `routes/accounts.mjs`'te ve BKT-2 birleşimini bekliyor — o bekleme D4a TUR 6'yla
paralel geçer. BEDELİ: S-YEN-1 ve S-D4A2-1 (D4c TUR 2) bir tur daha bekler; ikisi de takaslı devir kullanıcıya açılmadan (D5) önce kapanmalı — takvime sığıyor (yayın ~20 Ocak hedefi).
Seçenek B (D4c TUR 2 önce): göç numaraları D4a TUR 6'da dağıtılacağı için D4c TUR 2 göçsüz kalır, ama yeni tabloları Geri Al / Yenile'ye D4a TUR 6 eklemek zorunda kalır (dosya sınırı
iki tura bölünür).

## §8 Mutant tablosu (bu devam; ayrı kopya `/dev/shm/d4a5d-mut/kopya` — son kodun kopyası; betik `docs/kanit/2026-12-03/d4a5d-mutasyon/betik-mutasyon.py.txt`)

| Mutant | Kural | Testler | UTC | İstanbul (sonuç satır satır UTC ile AYNI — `diff` boş) |
|---|---|---|---|---|
| M01 | 2a açılış yazılmaz | atanmamis | ÖLDÜ (6 / 7 kırmızı) | ÖLDÜ (6 / 7 kırmızı) |
| M02 | 2a takas reddi geri | atanmamis + d4b2-takas | ÖLDÜ | ÖLDÜ |
| M03 | 2b açık tutar devirden okunmaz | supheli | ÖLDÜ | ÖLDÜ |
| M04 | 2b "Al" ≤K tarihinde (ayırıcının olay tarihi) | supheli | YAŞADI — EŞDEĞER | YAŞADI — EŞDEĞER |
| M05 | 2b devir alacağı tahsilat sayılır (JS) | supheli | ÖLDÜ | ÖLDÜ |
| M06a / M06b | 2b ≤K karşılık ayırıcıda / yevmiyede | supheli | ÖLDÜ / ÖLDÜ | ÖLDÜ / ÖLDÜ |
| M07 | 2b karşılık açılışı yazılmaz | supheli | ÖLDÜ | ÖLDÜ |
| M08 | 2b devir alacağı tahsilat sayılır (SQL ikizi) | supheli | YAŞADI — EŞDEĞER | YAŞADI — EŞDEĞER |
| M09 | 2b ≤K başlık denetimi arşive bırakılmaz | supheli | ÖLDÜ | ÖLDÜ |
| M10 | 2b cari şüpheli satırı yazılmaz | supheli | ÖLDÜ | ÖLDÜ |
| M11 | 2b 519 beklenene karşılık parçası girmez | supheli | ÖLDÜ | ÖLDÜ |
| M12 | 3 kalan evrağın fatura bağı plana girmez | evrak | ÖLDÜ | ÖLDÜ |
| M13 | 3 Mutabakat devir kalemini tanımaz | evrak | ÖLDÜ | ÖLDÜ |
| M14 | 3 kart arşiv künyesini okumaz | evrak | ÖLDÜ | ÖLDÜ |
| M15 | 3 devir kalemine yönelen evrak bağına başvuru yazılmaz | evrak | ÖLDÜ | ÖLDÜ |
| M16 | 4 tahsildeki evrak taşınmaz | evrak | ÖLDÜ | ÖLDÜ |
| M17 | S-DKDV-1 denetim eşleştirmeyi saymaz | donem-sonucu | ÖLDÜ (2 / 5) | ÖLDÜ (2 / 5) |
| M18 | S-DKDV-1 ters kaydı saymaz | donem-sonucu | ÖLDÜ (1 / 5) | ÖLDÜ (1 / 5) |
| M19 | S-DKDV-1 her 590 / 591 satırını sayar (kapanış fişi dahil) | donem-sonucu | ÖLDÜ (3 / 5) | ÖLDÜ (3 / 5) |

EŞDEĞER mutantlar (gözlenebilir davranışı değiştiremez — test yazılamaz; kod okumasıyla gerekçe):
- M04: ayırıcıda (`lib/doubtful-gl.mjs` allocateDoubtful) "Al" olayının tarihi yalnız sıralamada kullanılır; devir kaydının yeni yıldaki öbür bütün olayları ≥ K+1 (≤K karşılıklar atlanır,
  ≤K tahsilatlar budanmış) ve aynı gün sırası ORDER.take = 0 (ilk). "Al" ≤K'de de K+1'de de bütün olaylardan önce gelir → sıra değişmez. Yevmiyedeki "Al" maddesinin tarihi ayrı yoldan
  (devir açılışı K+1 — M03 / M06b / M07 bunu öldürür).
- M08: SQL ikizi (`lib/bank/doubtful.mjs` doubtfulCredits) devir satırlarını okumasa da okusa da ayırıcı aynı satırı `isDevirCredit` ile (anahtar `account:devir-<yıl>-…`) zaten eler
  (M05 bunu öldürür); SQL süzgeci yalnız okunan satır sayısını azaltır (ders 47). Değersiz Yaz bağlamı (writeOffContextOf) da aynı ayırıcıdan geçer (testin 'degersiz' adımı).

## §9 Hız tablosu ve devirsiz eşdeğerlik tablosu (bu devam; son kod 6df1fa8b1 anlığı = HEAD ürün kodu, taban 7da725066; 100 bin veri `ana-kabul` temiz-100k kopyası; kanıt `docs/kanit/2026-12-03/d4a5d-hiz/`)

Yöntem: `flock -x scratchpad/olcum.lock`; her ölçüm taze veri kopyasında; ölçüm başında ve sonunda /proc/loadavg yazılır (`calisma-<TZ>.txt`); 1 dk yük > 2 olan ölçüm GEÇERSİZ.
"Devirli" veri: devirsiz 100 bin verinin son kodla ZORLA takaslanmış kopyası (ölçüm şartı kancası; "Devir Denetimi Tutmadı" beklenen — kalan iki sınıf §6 1 / 2) — yalnız TANI; devirli
yanıtların sha'sı eski ↔ yeni farklı olabilir (eski kod yeni yılın devir satırlarını tanımıyor — beklenen). Karşılaştırma TURUN tamamını kapsar (taban 7da725066 ↔ son kod: 2a / 2b / 3 / 4 + S-DKDV-1).

**Devirsiz eşdeğerlik (16 yol × iki TZ): 16 / 16 yanıtın sha'sı eski = yeni, iki TZ'de de** (Mutabakat ve 519 beklenen dahil) → bu turun değişiklikleri devirsiz dosyada hiçbir yanıtı değiştirmiyor.

| Yol (devirsiz, sıcak medyan ms) | UTC eski → yeni | İstanbul eski → yeni | sha eşit |
|---|---|---|---|
| Ana Defter (tam) | 3758 → 3769 | 3510 → 3212 | EVET |
| Ana Defter (2026) | 3632 → 3866 | 3334 → 3434 | EVET |
| Mutabakat | 8132 → 8289 | 8173 → 7651 | EVET |
| Hesabı Atanmamış Eski Hareketler | 1153 → 1053 | 1030 → 997 | EVET |
| Evrak Listesi | 313 → 262 | 266 → 267 | EVET |
| türetme (süzgeçsiz) | 3639 → 3811 | 3456 → 3221 | EVET |
| şüpheli carilerin kartı | 135 → 160 | 126 → 147 | EVET |
| 519 beklenen | 222 → 226 | 215 → 219 | EVET |
| öbür 8 yol (Şüpheli raporu ×2, şüpheli listesi, 40 evrak kartı, Banka Genel Bakış, türetme süzgeçli ×3) | ≤ 96 ms, fark ≤ 28 ms | ≤ 117 ms | EVET |

| Yol (devirli, sıcak medyan ms) | UTC eski → yeni | İstanbul eski → yeni | Dönüşümlü 4 koşu (UTC; yeni / eski / yeni / eski) |
|---|---|---|---|
| Ana Defter (tam) | 1552 → 1441 | 1431 → 1361 (eski GEÇERSİZ) | 1392 / 1219 / 1186 / 1276 |
| Ana Defter (2026) | 1385 → 1479 | 1244 → 1420 (eski GEÇERSİZ) | 1325 / 1391 / 1346 / 1200 |
| Mutabakat | 2473 → 2759 | 2459 → 2406 (eski GEÇERSİZ) | 2342 / 2309 / 2270 / 2412 |
| Evrak Listesi | 113 → 128 | 128 → 144 | 100 / 119 / 105 / 147 |
| türetme (süzgeçsiz) | 1102 → 922 | 921 → 823 | 837 / 918 / 818 / 783 |

| Devir uçları | UTC eski → yeni | İstanbul eski → yeni |
|---|---|---|
| Ön izleme (424 taslak) | 19,9 → 20,3 sn | 18,3 → 17,4 sn |
| Kuru koşu (uygula-dene) | 57,9 → 56,5 sn | 52,1 → 55,1 sn (yeni GEÇERSİZ) |
| Kuru koşu kırmızı değişmezleri | eski 4 (yeni-k-oncesi-madde, devirli-devirsiz, devirli-devirsiz-bekleyen, mutabakat-yeni-yil) → yeni 2 (devirli-devirsiz-bekleyen, mutabakat-yeni-yil — §6 1 / 2) | aynı |

GEÇERSİZ ölçümler (yük kuralı): İstanbul "devirli eski" (başta 1,95 → sonda 2,03; JSON'daki ölçüm anı 2,04) ve İstanbul "kuru yeni" (başta 2,03). Yerlerine UTC'deki geçerli ölçüm ve
dönüşümlü dört koşu konuldu; İstanbul'da yeniden ölçülmedi (DOĞRULANMADI — aşağıda).
DEĞERLENDİRME: İlk sıralı koşuda devirli Ana Defter (2026) UTC +7 %, devirli Mutabakat UTC +12 %, devirsiz Ana Defter (2026) UTC +6 % görüldü. Sıra etkisini ayırmak için devirli veride
yeni / eski DÖNÜŞÜMLÜ dört koşu yapıldı (UTC, yük 0,67–1,60): Ana Defter (2026) yeni 1325 / 1346 ↔ eski 1391 / 1200, Mutabakat yeni 2342 / 2270 ↔ eski 2309 / 2412 — tutarlı bir yön YOK,
farklar koşudan koşuya oynamanın (±10 %) içinde. Devirsiz dosyada İstanbul'da aynı yollar yeni kodda daha hızlı (Mutabakat 8173 → 7651). Bu DEVAMIN ürün kodu farkı yalnız devrin arşiv
denetimine bir SQL sorgusu ekliyor (`openingMatchResultOf`; yalnız kuru koşu / uygulamada, devir başına bir kez); kuru koşu süresi değişmedi (UTC 57,9 → 56,5 sn). Sonuç: KÖTÜLEŞME YOK (gürültü);
kesin hüküm ana oturumun hız kabul ölçümünde (`ana-kabul/betik/kabul.sh`, aynı kopya, önce / sonra).

## §10 Ekran görüntüleri (bu devam; son kod, devirli 100 bin verinin KOPYASI, sahte saat 10.01.2027, TZ İstanbul; kanıt `docs/kanit/2026-12-03/d4a5d-ekran/`)

| Görüntü | Ne görünüyor (bakıldı) |
|---|---|
| `yeni-00-evrak-listesi.png` | Çek / Senet listesi: Portföyde 422 evrak ₺1.285.832,33 · Bankada Tahsilde 2 evrak ₺6.424,27 (İş 4: tahsildeki evrak yeni yıla taşındı) · Ödenecek 2014 evrak · Vadesi Geçmiş 2438 evrak ₺15.182.329,12; alt toplam satırı "2.438 evrak · ₺15.182.329,12" kartla aynı. |
| `yeni-kapanmis-fatura-evrak-karti.png` | Verilen çek S11-26-3 (faturası arşivde KAPANMIŞ; `invoice_id` boş, künye archive_refs'ten): Fatura satırı "Arşiv 2026 · Fatura No A11-10-3"; Sil düğmesi YOK (yalnız Ödeme Yap / Düzenle); açıklama cümlesi "Bu evrak Arşiv 2026 · Fatura No A11-10-3 ile kaydedildi; fatura devredilmiş yılda (arşivde) olduğu için evrak silinemez; tutarı, carisi ve tarihi değişmez. Vade, no, banka ve açıklama Düzenle ile düzeltilir. Düzeltme gerekiyorsa yönetici Yıl Sonu Devri'nden devri geri almalı."; İşlem Geçmişi "01.01.2027 Devir · Devir · S11-26-3". |
| `yeni-acik-kalem-evrak-karti.png` | Verilen senet S11-51-3 (faturası yeni yıla AÇIK KALEM olarak geçmiş; `invoice_id` = devir kalemi): Fatura satırı "Arşiv 2026 · Fatura No A11-36-3"; Sil YOK; aynı açıklama cümlesi. |

Ders 57 (hesaplanmış stil, `yeni-sonuc.json`): Fatura değeri ile komşu değer hücresi (Cari / Lehtar "Tedarikçi 10 T11") AYNI — DM Sans, 13.5px, 650, satır 18.225px, renk rgb(20, 43, 37); iki kartta da. Sayfa hatası (pageerror) 0.
Not: tarih kutularındaki "mm/dd/yyyy" ölçüm betiğinin tarayıcı dilinden (en-US) — ürünün görünümü değil.

## §11 İş 6 — KÂHİN KARŞILAŞTIRMASI (bu devam; kâhin DEĞİŞMEDİ; taban `/dev/shm/d4a5d-eski` = 7da725066, son kod `/dev/shm/d4a5d-yeni` = 6df1fa8b1 anlığı — ürün kodu HEAD ile aynı; kanıt `docs/kanit/2026-12-03/d4a5d-kahin/`, betik `betik-kahin.sh.txt`)

| Koşu (CI adımıyla aynı komut) | Taban | Son kod | Süre | Not |
|---|---|---|---|---|
| `npm run test:kahin-cari` (UTC) | GEÇTİ — 29.333 / 29.333 denetim, 0 fark, 7 bilinen sınır, 385 yapım aşaması (ayrı sayılır) | GEÇTİ — 29.333 / 29.333, aynı sayılar | ~14,5 dk (her biri) | — |
| `npm run test:kahin-defter` (UTC) | GEÇTİ — 187 denetim, 0 fark, 0 yakalanmayan mutasyon | GEÇTİ — aynı | 9 sn | — |
| Muhasebe / devir sürücüsü `test/bagimsiz/muhasebe-surucu/kos.mjs` (171 senaryo, iki TZ kendi içinde) | çıkış 1 — tests 19.466, pass 18.878, fail 154, skipped 434; sınıflar AYNI 18.424 · U 454 · P 24 · K 90 · R 24 · SINIFLANMADI 4 · ÖLÇÜLEMEDİ 412 · SUSMA 22 | çıkış 1 — BİREBİR aynı sayılar ve sınıflar | ~19 dk (her biri) | taban ↔ son kod çıktısı satır satır aynı; `surucu-fark-eski-yeni.txt` yalnız 936. satır: "Ölçüm (olay döngüsü en çok, ms)" — zamanlama ölçümü, içerik değil |

Değerlendirme: bu turun hiçbir değişikliği kâhinlerin gördüğü bir yanıtı değiştirmedi. Sürücünün 154 başarısızı tabanda da aynı (bu turdan önceki bilinen kâhin ↔ program farkları; sınıfları
yukarıda — yeni fark YOK, kapanan fark YOK). Sürücünün devirle ilgili senaryoları (ör. s123 hesapsız açılış öncesi devir, s128 değersiz alacak devir, s151 evrak yön / durum devir)
iki kodda da "öz denetim TAMAM", hepsi AYNI. Bu turun düzelttiği durumları BİREBİR üreten (K'de bakiyesi kalan 102.00 / 108.00 ile takas, ≤K şüpheliye alınmış ve K'de açık kayıt, kapanmış
faturalı kalan evrak, K'de bankada tahsildeki evrak, Açılış Eşleştirme ile 590) sürücü senaryosu olup olmadığı DOĞRULANMADI — bu sınıfların kanıtı §2 (100 bin sınıf tablosu), §4 (taban kırmızı
→ yeşil) ve §8 (mutasyon). Önerilen: devir kâhini / sürücü bakımına bu beş sınıf için senaryo (kâhin bu turun dosya sınırı dışında — SONRAKİ bakımda).
Yük: koşular 15:27–16:01 UTC, yük 3,7–4,8 (dört ajan + ana oturum) — hız ölçümü değil, sonuç sayıları yükten bağımsız.
Geçersiz sayılan eski koşular: kesintiden önceki 'yeni' kâhin koşuları (14:30, 32dac8fe4'ten ÖNCE) kanıt SAYILMADI; hepsi yukarıda son kodla yinelendi.
