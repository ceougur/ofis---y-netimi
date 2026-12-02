# D4b TUR 2 — rapor (2.5.2, devir yeri; TAKAS) — TASLAK (sonuçlar geldikçe tamamlanır)

Görev metni `docs/devir/2.5.2-DEVAM/d4b2-istem.txt`; tasarım notu `d4b2-tasarim.md` (Nasıl bozulur? §6). Taban `t252-d4b2-taban` (0dbe74ab — D4b tur 1 ucu; doğrulandı).
Kanıtlar `docs/kanit/2026-12-02/d4b2-*`.

## 0. Değişen gözlenebilir davranışlar (önce → sonra)
1. YENİ yönetici ucu `POST /api/admin/devir/uygula` + `GET /api/admin/devir/uygula/:id` (system.manage; ekran YOK — D5). Önce: yalnız kuru koşu vardı (`uygula-dene`, canlı değişmez).
   Sonra: kuru koşunun bütün adımları + TAKAS ŞARTI (bütün değişmezler — "bekleyen" sınıfı DAHİL — yeşil; açılışı yazılamayan para kalemi yok) + TAKAS:
   - 002+: canlı takas (yeniden başlatma yok) — şirket örneği ve arşiv örnekleri kapanır, takas bitene kadar şirket YENİDEN AÇILMAZ (okuma da 503, dört alanlı ileti), arşiv
     `arsiv/<yıl>/destekofis.sqlite`'a, yeni yıl canlının yerine, arşiv kaydı + `arsiv-kaydi.json`, Devir Raporu `arsiv/<yıl>/devir-raporu.json`, denetim izi `devir.completed` (yeni yıl dosyasında).
   - 001: hazırlık (`geri-yukleme.json` + `geri-yukleme/destekofis-001-<zaman>-devir-<yıl>.sqlite`) + arşiv + kayıt + rapor yeniden başlatmadan ÖNCE; bakım kipi yeniden başlatmaya kadar AÇIK
     (şirket verisine yazma 503: "… yıl sonu devri hazırlandı, program yeniden başlatılmayı bekliyor; bu sırada kayıt girilemez …"); servis yöneticisi varsa kendiliğinden yeniden başlatılır.
     Açılışta yeni yıl uygulanır (ortak katman canlıdan; "yedek geri yüklendi" bildirimi YAZILMAZ; WhatsApp gönderimleri "geri yükleme" diye durdurulmaz); iz `devir.completed` +
     `devir.lastSwap`. Uygulanamazsa (ölüm / güncellemenin deneme açılışı / bozuk hazırlık) arşiv kaydı GERİ ALINIR, arşiv `arsiv/silinen/`'e taşınır, iz `devir.swap_failed`.
   Örnek (testin senaryosu, K = 31.12.2026, işlem günü 05.01.2027): Kasa bakiyesi devirden önce ve sonra 50.944,00 TL (50.000 açılış − 25 K günü − 75 Ocak + 1.000 Aralık + 44 Ocak); cari bakiyesi
   289,00 TL (333 − 44); arşivde K'den sonra kasa satırı 0, yeni yılda K ve öncesi cari satırı 0; Devir Raporu'nun Hesaplar bölümünde "Plan ↔ Ölçüm Farkı" her satırda 0,00 TL.
2. Devir BAŞLAMAZ (409, DEVİR NEDEN DURDU; yedek alınmaz, bakım açılmaz) — YENİ nedenler (yalnız takaslı devirde; kuru koşu ölçüm için sürer): hesabı atanmamış 102.00 / 108.00 bakiyesi
   ("… hesabı atanmamış banka / POS bakiyesi var: 102.00 Hesabı Atanmamış Eski Hareketler borç yönünde 700,00 TL …"), bankaya geçmemiş POS tahsilatı, 001'de bekleyen geri yükleme;
   İKİ KİPTE DE: K'den sonra ters kaydedilmiş ≤K fiş (BM-D4B1 (1) — ön denetimin yeni maddesi; önce: kuru koşu "Devir Tamamlanamadı" (beklenmeyen — yabancı anahtar) ile düşüyordu).
3. Bakım kapısının (D2'nin 503'ü) iletisi dört alanlı: önce "“001 · Görev” şirketinde yıl sonu devri yapılıyor; bu sırada kayıt girilemez. Birkaç dakika sonra yeniden deneyin." →
   sonra "“001 · Görev” şirketinde yıl sonu devri yapılıyor; bu sırada kayıt girilemez. Devir şirketin verisini arşiv ve yeni yıl olarak ayırırken araya giren kayıt iki dosyadan birinde
   kaybolurdu. Yapılacaklar: (1) Birkaç dakika sonra yeniden deneyin. (2) Devrin durumunu Yıl Sonu Devri'nde izleyebilirsiniz. Gidilecek yer: Ayarlar › Yıl Sonu Devri. Bu istekle hiçbir
   kayıt yazılmadı." (+ `ileti` alanı; makine alanı `code: "maintenance"` aynen).
4. Yedekten Geri Yükle (002+) ve 001 hazırlığının açılışta uygulanması: canlının yerine geçme Windows'ta yeniden denemeli (önce tek deneme — D4 ön koşullarının ikinci taşıma yeri).
5. Devir Raporu (ölçümlü — devir uygulanırken): iki ek kolon "Yeni Yıl Planı" ve "Plan ↔ Ölçüm Farkı"; "Yeni Yıl" kolonu "Yeni Yıl Ölçümü (Açılış Günü)". Ön izlemenin raporu AYNEN (6 kolon).
