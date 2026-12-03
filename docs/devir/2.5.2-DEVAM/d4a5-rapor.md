# D4a TUR 5 — RAPOR (SON; ilk ajan + kesintiden sonraki devam)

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

SON DURUM (devamın sonunda — yukarıdaki tablonun "YARIM / YAPILMADI" satırları):

| Madde | Son durum | Bölüm / commit |
|---|---|---|
| İş 3 ekran görüntüsü | YAPILDI (devirli 100 bin kopyası, son kod) | §10 · ad2353fcc |
| İş 5 | S-DKDV-1 = B KODLANDI + test; kalanı nedenleriyle D4a TUR 6'YA | §1 m.6, §5, §13 · 48866acf6, c6bec50dc |
| İş 6 kâhin | YAPILDI — taban = son kod (cari 29.333, defter 187, sürücü iki TZ satır satır) | §11 · 5f3307ec8, de7eafb35 |
| İş 7 hız + devirsiz eşdeğerlik | YAPILDI — 16 / 16 sha aynı, iki TZ; kötüleşme yok (2 ölçüm GEÇERSİZ, yerine dönüşümlü koşu) | §9 · eb972ee21 |
| İş 8 mutasyon | YAPILDI — iki TZ, 18 / 20 öldü, 2 eşdeğer | §8 · a69740a9e, 7eef2f0d7 |
| İş 9 tam `npm test` | YAPILDI — dört parça | §15 |
| 100 bin sınıf tablosu iki TZ | son kodla yinelendi — §2 "bu tur" sütunu AYNEN, `arsiv-donem-sonucu` yeşil | §14 · a69740a9e |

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

(§2 "bu tur" sütunu son kodla iki TZ AYNEN yinelendi — §14, `d4a5d-sinif`.)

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
| b01 | 36 | 411 / 412 — defter-kaynak-iz-250 (2b sütunları kilit izinde değildi) → b4e874495; o dosya + kilit-istisna 7 / 7; b01'in tamamı tam testte (§15) |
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

## §12 Değişen dosyalar — bu devamın eki (§3'e)

| Dosya | İş | Ne |
|---|---|---|
| server/lib/devir/apply.mjs | İş 5 (S-DKDV-1 = B) | arşiv denetimi `arsiv-donem-sonucu`: beklenen = −(planın dönem sonucu) + K ve öncesi Açılış Eşleştirme fişlerinin (ters kaydı dahil) 590 / 591 tutarı (`openingMatchResultOf`, tek SQL; yalnız kuru koşu / uygulamada) |
| test/devir-d4a5-donem-sonucu.test.mjs | İş 5 (yeni) | 5 test, iki senaryo: eşleştirmede 590'a 10.000 → yeni yıl 590 = −22.373,00; eşleştirme ters kaydedilip yalnız 500'e yeniden → 590 = −12.373,00 |

Ürün kodunun tabandan farkı (son kod): `client/assets/hof-cheques.js`, `server/lib/bank/doubtful.mjs`, `server/lib/devir/apply.mjs`, `server/lib/devir/plan-reader.mjs`, `server/lib/devir/plan.mjs`,
`server/lib/doubtful-gl.mjs`, `server/lib/integrity.mjs`, `server/lib/ledger-opening.mjs`, `server/routes/cheques.mjs`, `server/routes/devir.mjs` (10 dosya, `git diff --stat t252-d4a5-taban..HEAD -- server client`).
DOSYA SINIRI notu: `server/routes/devir.mjs`'teki 2 satır (takas başlatma reddinden 102.00 / 108.00'in çıkması — 2a) görev metninin YAZAR listesinde adıyla yok ("`lib/devir/*.mjs` … takas" kapsamının
rota ucu; ilk ajanın kararı) — ana oturum değerlendirsin. FARK 4'ün alanlarına (Dönem Kilidi kısmı, `unlockBlock`, kilit ret iletileri / kart yanıtı, Kural Farkı ön izleme ipucu,
`hof-kural-farki.js`, Dönem Kilidi kartı) DOKUNULMADI (`git diff t252-d4a5-taban..HEAD -- server/routes/ledger.mjs client/assets/hof-kural-farki.js` boş). Göç YOK. Kâhin, `.github/**`,
`package.json`, `tools/**`, `server/routes/accounts.mjs`, stok açılışı DEĞİŞMEDİ.

## §13 Yeni testin kırmızı / yeşili — bu devamın eki (§4'e; taban kopyası `/dev/shm/d4a5d-eski`, kanıt `docs/kanit/2026-12-03/d4a5d-donem/`)

| Test | Taban UTC / İstanbul | Kırmızı nedeni (iletisi okundu) | Son kod UTC / İstanbul |
|---|---|---|---|
| devir-d4a5-donem-sonucu (eşleştirme + ters kayıt) | 3 / 5, 3 / 5 | kuru koşu değişmezi `arsiv-donem-sonucu` beklenen −1237300, bulunan −2237300 (eşleştirmenin 590'ı sayılmıyor); takas 'stopped' "Devir Denetimi Tutmadı" | 5 / 5, 5 / 5 |

Komşu taraması (ders 10; devir komşuları + yeni test + Açılış Eşleştirme testi, son kod, UTC): a00 + yeni test + acilis-eslestirme-250 → 236 / 236; a01 → 242 / 242 (`d4a5d-komsu3-*`). Bütünü tam testte (§15).

## §14 Kabul koşullarının sayıları (son kod)

| Koşul | Sonuç |
|---|---|
| Her iş tabanda BEKLENEN NEDENLE kırmızı, son kodda yeşil, iki TZ | 2a 1 / 7 → 7 / 7; 2b 2 / 22 → 22 / 22; İş 3 + 4 1 / 8 → 8 / 8; İş 5 3 / 5 → 5 / 5 (iki TZ, nedenler §4 / §13) |
| Devirsiz dosyada gözlenebilir sayı değişmez (100 bin, 16 okuma yolu, yanıt sha'sı) | 16 / 16 eski = yeni, iki TZ (§9) |
| 100 bin sınıf tablosu (takaslı devir, iki TZ, son kod) | §2'deki "bu tur" sütunu son kodla AYNEN yinelendi (`d4a5d-sinif`, a69740a9e): kalan yalnız 336.90 / 519 ±38.675.590,36 (D4a TUR 6 göçü) ve stock:opening 903 / opening:519 −7,97 (S-D4A4-1 — D4a TUR 6); `arsiv-donem-sonucu` YEŞİL; ön denetimde DURDURUR yok |
| Kâhin karşılaştırması (cari, defter, sürücü iki TZ) | taban = son kod, satır satır (§11) |
| Mutasyon (iki TZ) | 18 / 20 öldü; 2 eşdeğer (gerekçeli) (§8) |
| Hız (değişen yollar, 100 bin, iki TZ) | kötüleşme yok; 2 ölçüm yük > 2 → GEÇERSİZ, yerine dönüşümlü koşu (§9) |
| Tam `npm test` dört parça (UTC, sıralı) | §15 |

## §15 TAM TEST parça tablosu (İş 9; son kod — ürün kodu HEAD ile aynı; TAM checkout `/dev/shm/d4a5d-tam` = ad2353fcc, `package.json` "test" ile AYNI dosya kümesi `test/**/*.test.mjs` = 769 dosya, sıralı liste dörde bölündü; `--test-concurrency=1`, TZ=UTC, `HUKUK_LICENSE_URL=http://127.0.0.1:9`, `flock -s` ölçüm kilidi; kanıt `docs/kanit/2026-12-03/d4a5d-tam/`)

| Parça | Dosya | Geçti / toplam | Başarısız / iptal / atlanan | Süre | Kırmızılar | Tabanda da mı |
|---|---|---|---|---|---|---|
| 1 | 193 | 1836 / 1836 | 0 / 0 / 0 | 17,5 dk | yok | — |
| 2 | 193 | 1569 / 1569 | 0 / 0 / 0 | 24,3 dk | yok | — |
| 3 | 193 | 1909 / 1909 | 0 / 0 / 0 | 25,9 dk | yok | — |
| 4 | 190 | 1613 / 1613 | 0 / 0 / 0 | 23,6 dk | yok | — |
| TOPLAM | 769 | **6927 / 6927** | 0 / 0 / 0 | 91,3 dk | yok | — |

Dört parçanın dosya listesi birleşince 769 tekil dosya (eksik / çift yok — `tam-parca-*.txt`). Hüküm `tools/kanit.mjs kos`'un özetinden (çıkış kodu + `# tests/pass/fail/cancelled/skipped`), boru arkası
`$?` değil. Yük: başka ajanlar çalışırken 2–6 (sonuç sayıları yükten bağımsız; hiçbir parça süre sınırına (75 dk) yaklaşmadı). Ders 30: lisans servisi kapalı adrese.

## §16 DEVİR NEDEN DURDU (bu turun eklediği / değiştirdiği / kaldırdığı nedenler — programın cümlesiyle AYNEN)

- KALDIRILAN (2a): K'de yalnız 102.00 / 108.00'de (hesabı atanmamış eski banka / POS hareketi) bakiye varken takas başlatma reddi "Hesabı Atanmamış Banka Bakiyesi Var" artık ÇIKMAZ (bakiye yeni yıla açılışla
  taşınır). Silinmiş kart / kredi hesabının 300 / 309 gibi başka alt hesaplarında ve POS tanımına bağlı bekleyen 108.NN'de ret AYNEN.
- DEĞİŞEN (ad): "Devir Denetimi Tutmadı" cümlesindeki değişmez adı → "Hazırlanan kopyalarda devrin denetimi tutmadı: Hesap Bazında Devirli = Devirsiz (Cari, 519, KDV, 6 / 7 Sınıfı) ve Mutabakat Testi
  (Yeni Yıl). Denetimi tutmayan devir arşivin ve yeni yılın bakiyelerini bozar; devir uygulanmadı. Yapılacaklar: (1) Mutabakat Testi'ni çalıştırın; kırmızı madde kalmasın. (2) Ön İzleme'yi yeniden
  başlatıp Devir Raporu'nu inceleyin. (3) Sorun sürerse Devir Raporu'nu destek ekibine iletin. Gidilecek yer: Yönetim › Sistem › Mutabakat Testi. Verileriniz değişmedi; hazırlanan kopyalar silindi."
  (önce: "… 6 / 7 Sınıfı — D4a TUR 2 ve G-3 Bekleniyor) …" — iç iş adı kullanıcıya gidiyordu). Bu cümle son kodla 100 bin takasında okundu (`d4a5d-sinif/sinif-yeni-takas-UTC.json` → takas.nedenler[0].metin).
- DAHA AZ ÇIKAN: "Devir Denetimi Tutmadı" artık şu durumlarda ÇIKMAZ — ≤K şüpheliye alınmış ve K'de açık kayıt (2b), kalan evrağın faturası arşivde (İş 3), K'de bankada tahsildeki evrak (İş 4),
  Açılış Eşleştirme ile 590 / 591'e dağıtılmış 519 (İş 5; arşiv denetiminin "Arşiv 590 / 591 = Planın Dönem Sonucu" maddesi). Açılış Eşleştirme DIŞINDA bir fişle 590 / 591'e yazılmış tutarda aynı
  madde AYNEN durdurur.
- EKLENEN: yok.
- EVRAK (devir durdurma değil, devirli dosyada evrak kilidi): Sil / tutar / cari / tarih değişikliği 409 — "Bu evrak Arşiv 2026 · Fatura No … ile kaydedildi; fatura devredilmiş yılda (arşivde) olduğu için
  evrak silinemez; tutarı, carisi ve tarihi değişmez. Vade, no, banka ve açıklama Düzenle ile düzeltilir. Düzeltme gerekiyorsa yönetici Yıl Sonu Devri'nden devri geri almalı." (ekranda okundu, §10).
- AÇIK KALAN (kural ihlali — D4a TUR 6'YA, §6'ya ek): (a) "Hesabı Atanmamış Banka Bakiyesi Var"ın `neden` cümlesi ("Hesabı atanmamış eski banka ve POS hareketlerinin bakiyesi programın bu
  sürümünde yeni yıla açılış olarak taşınamıyor …") ve `neYapmali`'nın ilk maddesi ("… her banka hareketini “Bu Hesaba Ata” ile …") 2a'dan sonra yalnız 300 / 309 gibi kalan alt hesaplarda çıkıyor —
  102.00 / 108.00 artık taşındığı için cümle o alt hesapların gerçeğini söylemeli (öneri: "Silinmiş kart / kredi hesabının bakiyesi (300 / 309 …) sahibi olmadığı için yeni yıla açılamıyor …; ne yapmalı:
  hesabı yeniden tanımlayıp bakiyeyi ona aktarın ya da kapatın"); metin `lib/devir/iletiler.mjs`'te — bu devamda DEĞİŞTİRİLMEDİ (tam test zaten koşuyordu; ileti testi `devir-d3-ileti-tum` ile birlikte
  yazılmalı). (b) "Devir Denetimi Tutmadı" cümlesi NE OLDU kısmında hesabı ve tutarı söylemiyor (100 bin veride: 336.90 38.675.590,36 TL; stok 903 ürün / 519 −7,97 TL) — kullanıcı "Mutabakat Testi'ni
  çalıştırın" adımında canlı dosyasında kırmızı GÖRMEZ (kırmızı yalnız hazırlanan kopyada) — çıkmaz. Öneri: değişmezin ilk 3 farkı (hesap, beklenen, bulunan) cümleye; "Mutabakat Testi" adımı yalnız
  canlıda da kırmızı varsa. D4a TUR 6'da (iki sınıf kapanınca bu cümle 100 bin veride çıkmayacak; kalan durumlar için yine gerekli).

## §17 KULLANICIYA SORULMALI

Yok (bu devam yeni para / defter kuralı ayrışması bulmadı; S-DKDV-1 = B kullanıcı yanıtıyla kodlandı).

## §18 BAŞ MİMAR KARARI GEREKİYOR

1. `server/routes/devir.mjs` (2a'nın takas başlatma reddi, 2 satır) dosya sınırında adıyla yok — kabul mü (§12 notu)?
2. §7: D4a TUR 6 / D4c TUR 2 sırası (öneri D4a TUR 6 önce).
3. §16 AÇIK KALAN (a) ve (b): ileti düzeltmeleri D4a TUR 6'ya mı, D5'e mi?
4. İleride elle Mahsup Fişi ekranı (`manual` türü) açılırsa 590 / 591'e elle yazılan tutar devirde nasıl sayılır (dönem kârına mı, geçmiş yıl sonucuna mı) — para kuralı; o turda kullanıcıya sorulmalı (ders 43). Bugün yazan uç yok.
5. Göç gerektiren iş bu devamda ÇIKMADI (İş 5'in kodlanan kısmı göçsüz; kalanlar §5 — 336.90 ve BM-6 / KDV Özeti göçleri zaten D4a TUR 6'da).

## §19 SONRAKİ SÜRÜME (20.11 kuralı — programı / kullanıcıyı etkilemeyen)

- Sürücü / devir kâhini bakımına bu turun beş sınıfı için senaryo (§11).
- `routes/devir.mjs` UNWRITTEN_MONEY'deki kullanılmayan "mahsup-ayirimi" adı (temizlik).
- Mutasyon betiğinin docstring'i eski not defteri yolunu (`d4a5/`) yazıyor (çıktı doğru yere: `d4a5d/`).

## §20 DOĞRULANMADI

- İstanbul'da iki hız ölçümü (devirli eski, kuru yeni) yük > 2 ile GEÇERSİZ; yeniden ölçülmedi — yerlerine UTC'deki dönüşümlü dört koşu. Kesin hüküm ana oturumun hız kabulünde.
- 590 / 591'e yazan başka yol — TARANDI (`grep -rn` ile "590" / "591" sabitleri, `server/`): yalnız devrin kapanış fişi (`lib/devir/plan.mjs` N-07) ve Açılış Eşleştirme (hedef hesap). "Mahsup Fişi" (`manual`) türü
  `lib/ledger-vouchers.mjs`'te tanımlı ama hiçbir uç yazmıyor (yorumu: "2.5.1 elle Mahsup Fişi ekranı"). O ekran gelirse elle 590 / 591 fişi devri "Arşiv 590 / 591 = Planın Dönem Sonucu" ile durdurur —
  karar o ekranın turunda (§18 madde 4). DOĞRULANMADI kalan: aynı dosyada İKİNCİ devirde (yeni yıl dosyası arşiv olurken) önceki yılın Açılış Eşleştirme fişlerinin budanmış olduğu — yeni test tek
  devir; sayılırlarsa sonuç güvenli yönde (devir durur, sessiz bozulma yok); sürücünün s142 ikinci devir senaryosu iki kodda AYNI.
- Sürücüde bu turun sınıflarını birebir üreten senaryo var mı (§11).
- Ekran görüntüsü yalnız İstanbul TZ'de ve en-US tarayıcı dilinde (tarih kutuları "mm/dd/yyyy" — ölçüm betiğinin dili).

## §21 DENENMEYEN

- Kesintiden önceki ilk ajanın ekran yürüyüşü yoktu; bu devamda yalnız evrak kartı (İş 3) ekranı görüldü — 2a (Banka Genel Bakış / Hesabı Atanmamış), 2b (Şüpheli Alacaklar Raporu, carinin kartı) ve İş 5
  (Devir Raporu "Kapanış" bölümü, yeni yılın 590'ı) ekrandan YÜRÜNMEDİ; sayıları API yanıtlarıyla (testler, 100 bin sınıf tablosu) denendi. Ana oturumun ekran yürüyüşüne.
- v2.5.1 gerçek koduyla üretilmiş veride (BM-K4A-2) bu turun dört sınıfı — D4a TUR 6'nın zincirleme göç işiyle (§6 madde 3).
- Windows (CI'de görülecek; bu turun testleri dosya silme / taşıma yapmıyor — ders 48 riski düşük).
- e2e: bu tur istemcide yalnız evrak kartının Fatura satırını değiştirdi (`hof-cheques.js` 1 satır; arşiv künyesi varken düz metin, yoksa eski bağlantı AYNEN); evrak ekranına dokunan e2e'ler
  (`git grep -l "hof-chq\|data-chq\|Çek / Senet" test/e2e` → banka-210-ekran-aciklama-yetki, senaryo-211 / 214 / 215 / 219 / 224 / 226, senaryo-banka-210 / -temel) KOŞULMADI — ana oturumun adayında / CI e2e'de.

## §22 'CI listesine eklenecek'

Yok — yeni testler `test/*.test.mjs` kalıbında (`npm test` zaten alıyor): `test/devir-d4a5-atanmamis.test.mjs`, `test/devir-d4a5-supheli.test.mjs`, `test/devir-d4a5-evrak.test.mjs`,
`test/devir-d4a5-donem-sonucu.test.mjs`. Yeni e2e yok.

## §23 Kılavuz metni önerisi (kılavuza dokunulmadı)

Yıl Sonu Devri bölümüne kısa ek: "Hesabı atanmamış eski banka / POS hareketlerinin bakiyesi yeni yıla aynı alt hesapla (Hesabı Atanmamış Eski Hareketler) taşınır; sonra Bu Hesaba Ata ile
atanabilir." · "Şüpheliye alınmış alacak yeni yıla açık tutarı ve ayrılmış karşılığıyla taşınır." · "Faturası devredilmiş yılda kalan çek / senet silinemez; tutarı, carisi ve tarihi değişmez —
kartta 'Arşiv <yıl> · Fatura No …' yazar." · "Açılış Eşleştirme'de 590'a dağıtılan tutar devirde dönem kârına eklenir."

## §24 Commit listesi, dal ucu

Taban `t252-d4a5-taban` = 7da725066 → kesik nokta `t252-d4a5-kesik` = c7315aec9 (ilk ajan, 13 commit: 5b4386119 ee38b73e8 55bdb02ba 816dc4f77 f6ec2f15a 4b5fad258 5622f3de1 a64c802df
376d34761 b4e874495 cf7f439c6 32dac8fe4 c7315aec9) → bu devam (zorlama yok, hepsi ileri):

- b8cdea81c rapor taslağı: kesintiden kurtarılan §3, TARAMA, §4
- 48866acf6 İş 5 (S-DKDV-1 = B) — ÜRÜN KODU (`server/lib/devir/apply.mjs`) + yeni test
- 6df1fa8b1 Kanıt: KESİNTİDEN SONRA tablosu; S-DKDV-1 testi taban kırmızı / yeni yeşil (iki TZ); devir komşuları
- c6bec50dc S-DKDV-1 testi: ters kaydedilmiş Açılış Eşleştirme senaryosu (yalnız test)
- 5f3307ec8 Kanıt: kâhin cari / defter taban = son kod; genişletilmiş test 3 / 5 → 5 / 5 (iki TZ)
- de7eafb35 Kanıt: muhasebe sürücüsü (iki TZ) taban = son kod
- a69740a9e Kanıt: 100 bin sınıf tablosu son kodla (iki TZ); mutasyon UTC
- 2fe59ddc3 rapor: İş 5 durumu, D4a TUR 6'YA, sıra önerisi, mutant tablosu
- eb972ee21 Kanıt: hız + devirsiz eşdeğerlik (iki TZ + dönüşümlü dört koşu)
- ad2353fcc Kanıt: evrak kartı ekran görüntüleri
- 7eef2f0d7 Kanıt: mutasyon İstanbul
- 98474a1ef rapor: kâhin karşılaştırması
- 177732cf5 / 56601cb62 / d9c5efadf / a8a2059af Kanıt: tam `npm test` parça 1 / 2 / 3 / 4
- 38b8c45e3 rapor: son durum, kabul sayıları, DEVİR NEDEN DURDU, soru / karar / sonraki / doğrulanmadı / denenmeyen / kılavuz
- (son) bu bölümü ekleyen rapor commit'i — DAL UCU: yedek dalı `claude/ajan-252-d4a5`'in ucu (`git ls-remote origin claude/ajan-252-d4a5`); son iletide SHA yazılı.

Ürün kodunu değiştiren commit'ler (tur boyunca): 55bdb02ba, 816dc4f77, f6ec2f15a, 4b5fad258, 32dac8fe4, 48866acf6 (b4e874495 ve a64c802df yalnız test). Bu devamda ürün kodu yalnız 48866acf6'da
değişti; ondan SONRA koşulanlar: kâhin (üç), 100 bin sınıf (iki TZ), mutasyon (iki TZ), hız, ekran, tam test (dört parça) — hepsi son ürün koduyla.

## §25 Ana oturumun yeniden koşacağı komutlar

Kök: ana oturumun sınama ağacı (dal ucu birleşmiş). Taban kopyası (eski kod kırmızısı): `git worktree add --detach --no-checkout <yer> t252-d4a5-taban` → seyrek checkout (server client test tools
package.json package-lock.json) → node_modules bağı; YENİ test dosyaları bu kopyaya kopyalanır (ders 51 — düzeltme testin kendisinde değil).

1. Bu turun testleri (iki TZ; tabanda kırmızı sayıları §4 / §13):
   `TZ=UTC HUKUK_LICENSE_URL=http://127.0.0.1:9 node tools/kanit.mjs kos d4a5-yeni-UTC -- node --disable-warning=ExperimentalWarning --test --test-concurrency=1 test/devir-d4a5-atanmamis.test.mjs test/devir-d4a5-supheli.test.mjs test/devir-d4a5-evrak.test.mjs test/devir-d4a5-donem-sonucu.test.mjs test/devir-d4b2-takas.test.mjs test/devir-d4a4-kapi.test.mjs test/defter-kaynak-iz-250.test.mjs test/devir-d4a4-kilit-istisna.test.mjs test/acilis-eslestirme-250.test.mjs`
   — aynısı `TZ=Europe/Istanbul` (ad `d4a5-yeni-IST`). Beklenen: hepsi yeşil (yeni dört dosya 7 + 22 + 8 + 5).
2. Kâhin (CI adımları): `npm run test:kahin-cari` (29.333 / 29.333), `npm run test:kahin-defter` (187, 0 fark), `node test/bagimsiz/muhasebe-surucu/kos.mjs --program <kök> --cikti <klasör>`
   (19.466 test, 18.878 geçti, 154 başarısız, 434 atlanan — tabanla AYNI; sınıflar §11).
3. 100 bin sınıf tablosu: `OLCUM_PAROLA=… TZV=UTC flock -s -w 3600 <scratchpad>/olcum.lock bash docs/kanit/2026-12-03/d4a5d-sinif/betik-sinif.sh.txt <kök> <etiket> takas` (ve `TZV=Europe/Istanbul`)
   — beklenen §2 "bu tur" sütunu; takas "Devir Denetimi Tutmadı" (336.90 + stok — D4a TUR 6).
4. Hız kabul (ders 53 (a)): `ana-kabul/betik/kabul.sh` (aynı kopya, önce / sonra) — değişen yollar §9 listesi (Mutabakat, Ana Defter, Evrak Listesi, Şüpheli Alacaklar, 519 beklenen, kuru koşu).
5. Tam `npm test` (ders 41; tur yapısal — yeni devir yolları): bu devamda dört parça 6927 / 6927 (§15); birleşimden sonra ana oturum bir kez.
6. Ekran yürüyüşü: evrak kartı (§10) + §21'de DENENMEYEN ekranlar (Banka Genel Bakış / Hesabı Atanmamış, Şüpheli Alacaklar, carinin kartı, Devir Raporu "Kapanış").
