# D4b TUR 2 — rapor (2.5.2, devir yeri; TAKAS)

Görev metni `docs/devir/2.5.2-DEVAM/d4b2-istem.txt`; tasarım notu `d4b2-tasarim.md` (Nasıl bozulur? §6, kesme noktası tablosu §5). Taban `t252-d4b2-taban` (0dbe74ab — D4b tur 1 ucu;
`git log --oneline -1` ile doğrulandı). Kanıtlar `docs/kanit/2026-12-02/d4b2-*`. Devri Geri Al / Devri Yenile bu turda YOK (D4c).

## 0. Değişen gözlenebilir davranışlar (önce → sonra)
1. YENİ yönetici ucu `POST /api/admin/devir/uygula` + `GET /api/admin/devir/uygula/:id` (system.manage; ekran YOK — D5). Önce: yalnız kuru koşu vardı (`uygula-dene`, canlı değişmez; AYNEN kaldı).
   Sonra: kuru koşunun bütün adımları + TAKAS ŞARTI (bütün değişmezler — "bekleyen" sınıfı DAHİL — yeşil; açılışı yazılamayan para kalemi yok) + TAKAS:
   - 002+: canlı takas (yeniden başlatma yok). Şirket örneği ve arşiv örnekleri kapanır; takas bitene kadar şirket YENİDEN AÇILMAZ (okuma da 503, dört alanlı ileti); arşiv
     `arsiv/<yıl>/destekofis.sqlite`'a → yeni yıl canlının yerine → arşiv kaydı + `arsiv-kaydi.json` → Devir Raporu `arsiv/<yıl>/devir-raporu.json` → çalışma klasörü silinir → kip kapanır →
     denetim izi `devir.completed` (yeni yıl dosyasında). Takas edilen canlı dosya doğrulanan kopyanın BAYTI BAYTINA aynısı (`takas.canliKopyaIleAyni`).
   - 001: hazırlık (`geri-yukleme.json` + `geri-yukleme/destekofis-001-<zaman>-devir-<yıl>.sqlite` — kopya değil TAŞIMA) → arşiv → kayıt → rapor, hepsi yeniden başlatmadan ÖNCE; bakım kipi
     yeniden başlatmaya kadar AÇIK (şirket verisine yazma 503: "“001 · …” şirketinde yıl sonu devri hazırlandı, program yeniden başlatılmayı bekliyor; bu sırada kayıt girilemez. …"; ortak
     katman — kullanıcı / rol / mobil — açık); servis yöneticisi varsa kendiliğinden yeniden başlatılır (`requestRestart("devir")`), yoksa iş sonucunda "Programı kapatıp yeniden açın".
     Açılışta yeni yıl uygulanır: ortak katman canlıdan (bekleyişte eklenen kullanıcı korunur), "yedek geri yüklendi" (fatura numarası) bildirimi YAZILMAZ, WhatsApp gönderimleri "geri
     yükleme" diye DURDURULMAZ, iz `devir.completed` + ayar `devir.lastSwap`, önceki çalışmanın bakım izi "yarıda kaldı" sayılmaz. Uygulanamazsa (ölüm, güncellemenin deneme açılışı, bozuk
     hazırlık) bu çalışmanın arşiv kaydı GERİ ALINIR, arşiv klasörü `arsiv/silinen/<zaman>/<yıl>/`'a taşınır (silinmez), iz `devir.swap_failed`, `devir.lastSwap` dört alanlı iletiyle.
   Örnek (testin senaryosu, K = 31.12.2026, işlem günü 05.01.2027): Kasa bakiyesi devirden önce ve sonra 50.944,00 TL (50.000 açılış − 25 K günü − 75 Ocak + 1.000 Aralık + 44 Ocak); cari bakiyesi
   289,00 TL (333 − 44) önce ve sonra aynı; arşivde K'den sonra kasa satırı 0, yeni yılda K ve öncesi cari satırı 0; Devir Raporu'nun Hesaplar bölümünde "Plan ↔ Ölçüm Farkı" her satırda
   0,00 TL; Mutabakat Testi yeni yılda ve arşivde yeşil; K sonrası yazım 200, K günü yazım reddedilir (devir tabanı).
2. Devir BAŞLAMAZ (409, DEVİR NEDEN DURDU; yedek alınmaz, bakım açılmaz) — YENİ nedenler. Yalnız takaslı devirde (kuru koşu ölçüm için sürer): hesabı atanmamış 102.00 / 108.00
   bakiyesi ("… hesabı atanmamış banka / POS bakiyesi var: 102.00 Hesabı Atanmamış Eski Hareketler borç yönünde 700,00 TL …"), bankaya geçmemiş POS tahsilatı (108.NN — N-11 açılışı
   D4a TUR 2), 001'de bekleyen yedekten geri yükleme. İKİ KİPTE DE: K'den sonra ters kaydedilmiş ≤K fiş (BM-D4B1 (1); önce: kuru koşu "Devir Tamamlanamadı" — yabancı anahtar hatası —
   ile düşüyordu; şimdi "31.12.2026 ve öncesi tarihli 1 fiş 31.12.2026 tarihinden sonra ters kaydedilmiş: Fiş 2026-000003 (15.12.2026) 03.01.2027 tarihinde Fiş 2027-000001 ile …").
3. Bakım kapısının (D2'nin 503'ü) iletisi dört alanlı (görev 4 (g)): önce "“001 · Görev” şirketinde yıl sonu devri yapılıyor; bu sırada kayıt girilemez. Birkaç dakika sonra yeniden
   deneyin." → sonra "“001 · Görev” şirketinde yıl sonu devri yapılıyor; bu sırada kayıt girilemez. Devir şirketin verisini arşiv ve yeni yıl olarak ayırırken araya giren kayıt iki
   dosyadan birinde kaybolurdu. Yapılacaklar: (1) Birkaç dakika sonra yeniden deneyin. (2) Devrin durumunu Yıl Sonu Devri'nde izleyebilirsiniz. Gidilecek yer: Ayarlar › Yıl Sonu Devri. Bu
   istekle hiçbir kayıt yazılmadı." (+ yanıtta `ileti` nesnesi; makine alanı `code: "maintenance"` aynen). Takas sırasındaki "meşgul" 503'ü de aynı metin.
4. Yedekten Geri Yükle (002+) ve 001 hazırlığının açılışta uygulanması: canlının yerine geçme Windows'ta yeniden denemeli (önce tek deneme — D4 ön koşullarının İKİNCİ taşıma yeri).
5. Devir Raporu (ölçümlü — devir uygulanırken; görev 4 (h)): iki ek kolon "Yeni Yıl Planı" ve "Plan ↔ Ölçüm Farkı"; "Yeni Yıl" kolonu "Yeni Yıl Ölçümü (Açılış Günü)". Ön izlemenin raporu AYNEN
   (6 kolon). Ekran = PDF = Excel aynı satırlar (her satır 8 hücre — test).

## 1. Değişen dosyalar
| Dosya | Ne |
|---|---|
| `server/lib/devir/swap.mjs` (YENİ) | `moveWithRetry` / `removeWithRetry` (moveIntoPlace deseni), `parkOrphanArchive` (arsiv/silinen), `swapCompany` (002+), `stageRootSwap` (001), `rollbackRootDevirSync` (açılışta geri alma), `assertWorkFilesReady` |
| `server/routes/devir.mjs` | takaslı devir uçları, `startApply` (iki kip), `swapPhase` / `reportPhase`, takas şartı (`unwrittenMoney`), başlatma redleri, BM-D4B1 (1) olgusu, YALNIZ TEST kancaları (`takasKes`, `takasOl`, `kilitli`, `izle`, `olcumSartAtla`), `restartPending` dönüşü |
| `server/lib/company-backups.mjs` | yalnız: `swapInRestoredFile` yeniden denemeli (eşzamanlı — açılış) + `swapInRestoredFileAsync` (çalışan sunucu; geri yükleme 002+ da kullanır), `stageRootDevir` (001 hazırlığı), `applyStagedRestore`'un devir işi (bildirim yok, dönüşte `devir`), `prepareRestoreFile({ notice })` |
| `server/app.mjs` | yalnız: açılışta devir hazırlığının sonucu (iz, `devir.lastSwap`, bakım izinin temizlenmesi, uygulanamayanın geri alınması), bakım kapısının dört alanlı iletisi (üç yer) |
| `server/lib/devir/iletiler.mjs` | takas kataloğu `DEVIR_TAKAS_NEDENLERI` (10 neden; ayrı katalog — tur 1'in tablosu ve testi aynen), `bakimKapisiIletisi`, üç yeni hedef |
| `server/lib/devir/devir-worker.mjs` | Devir Raporu iş parçacığında METNE (ölçümlü — plan ↔ ölçüm), yeni yıl dosyasında `wal_checkpoint(TRUNCATE)` |
| `server/lib/devir/report.mjs` | yalnız "Plan ↔ Ölçüm" kolonları (ölçümlü raporda) |
| `server/lib/devir/preflight.mjs` | yalnız BM-D4B1 (1)'in YENİ maddesi (dosyanın SONUNA eklendi; mevcut maddelere dokunulmadı — kilit paketi tur 3 ile çakışma yok) |
| `server/lib/devir/apply.mjs` | yalnız `yazilmadi` satırına tutar (takas şartı iletisi için) ve `ROOT_SWAP_SPACE_FACTOR` (001'in takası 5 × boş alan) |
| `test/devir-d4b2-takas.test.mjs`, `-kesinti`, `-dosya`, `-ileti` (YENİ) + `test/fixtures/devir-d4b2-ortak.mjs` | 6 + 26 + 10 + 2 = 44 test |
| `test/devir-d4b2-hiz-olcum.mjs` (YENİ, CI dışı) | tam akış + olay döngüsü aşama aşama |
| `test/devir-d3-ileti-tum.test.mjs` | BM-D4B1 (5): iki uygulayıcı kataloğu + bakım kapısı + yeni ön denetim maddesi üretilir; KAYNAK TARAMASI tablo anahtarlarını da okur |
| `test/devir-d2-bakim-250.test.mjs`, `test/devir-d3-damga-kaynak.test.mjs`, `test/maliyet-bagsizlik.test.mjs` | BİLEREK DEĞİŞTİ (§3) |

## 2. TARAMA (komşular — ders 10) ve komşu koşusu
Liste (`d4b2-komsu-liste.txt`, 179 dosya) = `git grep -l -E "routes/devir|devir/iletiler|company-backups|swapInRestoredFile|applyStagedRestore|restoreCompany|stageRootRestore|geri-yukleme|maintenance|bakım kipi|devir/swap|admin/devir|devir-worker|devir/apply|devir/report|devir/preflight|backups/restore|devirReport|onRestartRequest|stagedRestore"`
∪ `git grep -l -E "restore|Geri Yükle|devirTables|DEVIR_TABLE|__devirUygulamaTest|iletiDenetimi"` (`test/*.test.mjs`; yeni testler ve aşağıdaki dokunulanlar hariç — onlar §3'te ayrıca). Üç parça, UTC:
| Parça | Dosya | Sonuç | Süre | Not |
|---|---|---|---|---|
| p1 | 62 | 764 / 765 | 6,7 dk | `devir-d3-damga-kaynak`: yeni iz türleri `devir.completed` / `devir.swap_failed` sınıflandırılmamış → BİLEREK DEĞİŞTİ (VERİ DIŞI listesine gerekçesiyle) |
| p2 | 60 | 711 / 711 | — | (bu parça ölçüm kancalarının — davranışsız — eklendiği kirli ağaçta koştu) |
| p3 | 57 | 672 / 673 | — | `maliyet-bagsizlik` T3: tur 1'in `apply.mjs` APPLY_RULES'u maliyet tablolarını anıyor — TABANDA DA KIRMIZI (aynı neden, eski kopyada koşuldu) → BİLEREK DEĞİŞTİ (plan-reader istisnasının eşi: yalnız { arsiv: "aynen", yeniYil: "aynen" }) |
| Toplam | 179 | 2147 / 2149 → ikisi düzeltildi | | düzeltilen iki dosya iki TZ 9 / 9 (`d4b2-komsu-duzeltme-*`); tam komşu yeniden koşusu YOK (ana oturum tam `npm test`'te) |

## 3. BİLEREK DEĞİŞEN komşu testler (ana oturum onaylasın)
- `test/devir-d2-bakim-250.test.mjs` T10: bakım kapısının beklenen metni dört alanlı metne (görev 4 (g)); `ileti.kod === "bakim-kapisi"` eklendi. Eski cümlenin başı aynen.
- `test/devir-d3-damga-kaynak.test.mjs`: VERİ DIŞI listesine `devir.completed`, `devir.swap_failed` (gerekçe: devrin kendi izi, takastan sonra / açılışta; para / kayıt yazmaz).
- `test/maliyet-bagsizlik.test.mjs` T3: `apply.mjs` APPLY_RULES istisnası (tur 1'den kalan kırmızı).
- `test/devir-d3-ileti-tum.test.mjs`: BM-D4B1 (5) (dosya sınırında izinli).

## 4. Yeni testler — eski kod kırmızısı ve yeşil (iki TZ)
| Test dosyası | Eski kodda (taban, ayrı seyrek kopya `/dev/shm/d4b2-eski/eski`) | Kırmızının nedeni (okundu) | Yeni kodda UTC / İstanbul |
|---|---|---|---|
| `devir-d4b2-takas` (6) | 0 / 6 | "takas yok (eski kod)" (5); BM-D4B1 (1) testi: "uygula-dene: 200 … (devir başladı — yeni madde yok)" — eski kod aynı veride kuru koşuyu "Devir Tamamlanamadı / FOREIGN KEY constraint failed" ile düşürüyor (ölçüm §8) | 6/6 · 6/6 |
| `devir-d4b2-kesinti` (26) | 0 / 26 | "takas yok (eski kod)" | 26/26 · 26/26 |
| `devir-d4b2-dosya` (8 → 10) | 0 / 8 ve son hâli 0 / 10 (`d4b2-eski-dosya2-*`) | "yeniden denemeli taşıma / silme / takas yok (eski kod)", "takas: 404", "001'in takas çarpanı yok (eski kod)" | 10/10 · 10/10 |
| `devir-d4b2-ileti` (2) | 0 / 2 | "takasın iletileri yok (eski kod)", "bakım kapısının dört alanlı iletisi yok (eski kod)" | 2/2 · 2/2 |
Kanıt: `d4b2-eski-UTC` / `-Europe-Istanbul` 0 / 42; `d4b2-yeni-*` 90 / 90 (9725c63); SON KOD (b31ccd58) `d4b2-son2-UTC` / `-Europe-Istanbul` 101 / 101 (yeni 44 + dokunulan komşular d3-ileti-tum,
d2-bakim, d4b1-uygula / durma / sinif, maliyet-bagsizlik, d3-damga-kaynak); ara koşu `d4b2-son-*` 101 / 101 (99002783). Zamanuyumsuz silme değişikliğinden sonra geri yükleme komşuları yeniden:
`d4b2-komsu-geri-yukleme-UTC` 67 / 67 (yedek-220, yedek-220-inceleme, banka-210-gg-geri-yukle, geri-yukleme-uyari-244, devir-d2-yedek, devir-d2-arsiv, guvenilirlik-221-tatbikat,
whatsapp-dk8-bekletti-geri-yukleme). NOT (dürüstlük): `d4b2-son-*` ve `d4b2-eski-dosya2-*` koşuları ölçüm kilidi (`flock -s`) OLMADAN koştu (o sırada ölçüm kilit bekliyordu, ölçümle çakışmadı).
"Uç yok" kırmızısı tek başına diş değildir (ders 7) — diş mutasyonla (§6).

## 5. Kabul koşullarının sayıları
### 5.1 Değişmez tablosu (takastan SONRA; senaryo: kasa + stok + K'de kapalı cari, iki şirket)
| Değişmez | Arşivde | Yeni yılda (canlı) | Tek borç sırasına bağlı mı |
|---|---|---|---|
| Değişmezlerin HEPSİ (kabul + bekleyen; kopyada ölçülen, takas edilen dosya kopyayla bayt bayt aynı) | TAMAM | TAMAM | bekleyen sınıfı EVET — bu senaryoda yeşil (takas şartı) |
| Mutabakat Testi (takastan sonra, uçtan) | TAMAM | TAMAM | hayır |
| Kasa bakiyesi devirli = devirsiz (50.944,00 TL) | — | TAMAM | hayır |
| Cari bakiyesi devirli = devirsiz (289,00 TL) | — | TAMAM | EVET (K'de 0 bakiyeli cari — açık kalem yok) |
| Arşivde K sonrası kasa satırı 0; yeni yılda K ve öncesi cari satırı 0 | TAMAM | TAMAM | hayır |
| Devir Raporu plan ↔ ölçüm (Hesaplar her satır 0,00 TL) | — | TAMAM | bekleyen hesaplar dahil |
| Devir tabanı (K günü yazım reddi), kip kapalı (K sonrası 200) | — | TAMAM | hayır |
| Açık kalemli cari (uzman: 10.000 borç, 4.000 tahsil) | — | TAKAS YOK: "Devirli = Devirsiz (Cari, 519, …)" bekleyen kırmızı → durdu, canlı aynen (D4a TUR 2'yi bekler) | EVET |

### 5.2 Kesme noktası tablosu (`devir-d4b2-kesinti` — her satır ayrı test; ölüm = iş durur, uygulama kapatılıp aynı klasörlerle açılır)
| Nokta | 002 ölüm | 002 hata (aynı süreç) | 001 ölüm (yeniden açılışta) | 001 hata (aynı süreç → yeniden açılış) |
|---|---|---|---|---|
| kapat | eski hâl | eski hâl, "Devir Yerine Konurken Kesildi" | eski hâl (hazırlık yok) | eski hâl |
| hazirlik | — | — | eski hâl: hazırlık devir denetimiyle REDDEDİLDİ (kayıtta K yok), iz `devir.swap_failed` | eski hâl: hazırlık geri alındı |
| sahipsiz | eski hâl | eski hâl | eski hâl (reddedildi) | eski hâl |
| arsiv (8a) | eski hâl + SAHİPSİZ arşiv (listede) | eski hâl; kendi arşivi `arsiv/silinen/`'e taşındı | eski hâl; arşiv `arsiv/silinen/`'e taşındı (açılışta geri alma) | eski hâl; arşiv `arsiv/silinen/`'e |
| canli (8b) | YENİ YIL; kayıt açılışta diskten tanındı (`recovered`) | YENİ YIL; kayıt hemen diskten tanındı, uyarı "Arşiv Kaydı Diskten Tanındı" | — | — |
| kayit (8c) | yeni yıl | yeni yıl | yeni yıl (hazırlık uygulandı) | yeni yıl (kip yeniden başlatmaya kadar açık, sonra uygulandı) |
| rapor | yeni yıl | yeni yıl | yeni yıl | yeni yıl |
Yeniden deneme (8a–8b ölümünden sonra): sahipsiz arşiv `arsiv/silinen/<zaman>/2026/`'ya TAŞINDI (dosya duruyor, işareti eski runId), devir baştan yapıldı, sahipsiz listesi boş. Her satırda: şirket verisinin
özeti (eski hâl) ya da canlı = doğrulanan kopya (bayt bayt, uygulama kapalıyken okundu); `devir.years`; kayıt; sahipsiz listesi; `arsiv/silinen` sayısı; açılışta / sonra Mutabakat yeşil;
yarım çalışma klasörü açılışta silindi; kip kapalı (001'in yeni yıl satırlarında yeniden başlatmadan sonra).

### 5.3 Windows dosya işlemleri tablosu
| İşlem | Yeniden denemeli mi | Test |
|---|---|---|
| Arşivin `arsiv/<yıl>/`'a taşınması | evet (6, artan, koruyucu) | dosya: "geçici kilit … arşiv adımı 4. denemede"; kalıcı → kesinti tablosu |
| Yeni yılın canlının yerine geçmesi (002) | evet (yan dosya silme + ad değişimi ayrı ayrı) | dosya: "swapInRestoredFileAsync …" (ad değişimi 3. denemede), "geçici kilit (canlı 2 kez EPERM) … 3. denemede", "kalıcı kilit (6) → Devir Dosyası Kullanımda, eski hâl" |
| 001 hazırlığına taşıma | evet | dosya: "001 hazırlığının taşınması kalıcı kilitli → hazırlık yazılmaz, arşiv yerleşmez" |
| `arsiv/silinen/`'e taşıma | evet | kesinti: yeniden deneme testi; mutant M3 |
| Çalışma klasörünün silinmesi | evet (`removeWithRetry`, ENOTEMPTY dahil) | dosya: "silme: EBUSY / ENOTEMPTY …" |
| -wal / -shm | evet; iş parçacığı yeni yılda `wal_checkpoint(TRUNCATE)`; takastan önce boş olmayan günlük varsa takas yok | dosya: swapInRestoredFileAsync |
| Açılışta `swapInRestoredFile` (001) | evet (eşzamanlı, `renameWithRetry` — sunucu henüz dinlemiyor) | dosya: aynı testin son adımı |
| Gerçek tutamak (dosya açıkken taşıma) | — | dosya: "GERÇEK tutamak …" (Linux'ta 1. deneme; Windows'ta CI) |
| "Açmayı denedi → sonra dosya değişti" | — | takas: takas sırasında gelen okuma şirketi YENİDEN AÇMAZ (503), takastan sonra okuma yeni yılı görür; mutant M7 / M8 |
Windows koşusu: ana oturumda CI (yedek dalında CI koşmaz).

## 6. Mutasyon — 17 / 17 YAKALANDI, iki TZ (`d4b2-mutant-UTC/`, `d4b2-mutant-Europe-Istanbul/`; betik `d4b2-mutant.py.txt`)
| Mutant | İlk kırmızı |
|---|---|
| M1 takas sırası (8b canlı, 8a arşivden ÖNCE) | kesinti: 002 ölüm arsiv — "canlı ESKİ hâlinde" |
| M2 `addArchive` atlanır | takas: 002 — arşiv kaydı |
| M3 sahipsiz arşiv SİLİNİR | kesinti: 002 hata arsiv — "kaldırılmış arşivler" |
| M4 yeniden deneme kaldırılır | dosya: geçici EPERM |
| M5 001 hazırlığı atlanır | takas: 001 |
| M6 kip kapanmaz (002) | takas: 002 (K sonrası yazım) |
| M7 tutamak kapanmaz (şirket örneği kapatılmaz) | takas: 002 (devir tabanı — eski örnek K günü yazımı kabul etti) |
| M8 meşgul işareti yok | takas: eşzamanlı — "takas sırasında okuma şirketi açmadı" |
| M9 Devir Raporu yazılmaz | kesinti: rapor dosyası yok |
| M10 001 hazırlığında devir denetimi kapalı | kesinti: 001 ölüm hazirlik — "canlı ESKİ hâlinde" |
| M11 takas şartı (bekleyen) kaldırılır | takas: bekleyen kırmızıyken takas — ilk koşuda mutant metni bulunamadı (GEÇERSİZ; ölçüm kancası satırı değiştirmişti) → metin düzeltildi → YAKALANDI |
| M12 açılışta uygulanamayan hazırlığın kaydı geri alınmaz | kesinti: 001 ölüm arsiv — sahipsiz kaldı |
| M13 ters kayıt (BM-D4B1 (1)) denetimi yok | takas: BM-D4B1 testi — 200 |
| M14 canlının yerine geçme yeniden denemesiz | ilk koşuda YAŞADI (sahte hatalar yan dosya silmede tükeniyordu — eksik test) → ad değişiminin denemesi ayrıca sınandı + e2e "geçici kilit (canlı 2 kez)" → YAKALANDI |
| M15 bakım kapısı eski tek cümle | takas: 001 bekleyişte ileti |
| M16 001 yeniden başlatmaya kadar kip açık tutulmaz | takas: 001 bekleyişte yazma 503 |
| M17 001'in takasında boş alan çarpanı 3 | dosya: "boş alan: 001'in takası 5 × …" (4 × yerde 001 devredildi) |
Mutasyon 99002783'ün kopyasında koştu; sonra gelen b31ccd58 (zamanuyumsuz silme, 002'nin izi kısa bağlantıyla) mutantların satırlarına dokunmadı (M9'un `writeDevirReport` satırı aynı).

## 7. Hız ve olay döngüsü (görev 5–6; ders 47, 52, 53)
Ana oturumun temiz 100 bin verisinin KOPYASI (her koşu taze kopya; 001: 404.871 satır, 82.429 para satırı, dosya 273 MB; 002: 48.110 satır, 32 MB; K = 31.12.2025, bugün 10.10.2026).
`test/devir-d4b2-hiz-olcum.mjs` — TAM AKIŞ uçlardan (ön izleme → takaslı devir → takas → 002'de ilk istekle yeniden açılış), `flock -x scratchpad/olcum.lock`. Olay döngüsü AŞAMA AŞAMA
(`__devirUygulamaTest.izle` — her aşama geçişinde histogram okunup sıfırlanır; aşama adı aralığın BAŞINDAKİ işarettir: "kopya" etiketli aralık iş parçacığının PLAN adımıdır, "yeni-yil" etiketli
aralık DEĞİŞMEZLER'dir — iş parçacığı ilerlemeyi adım bitince bildirir). DEĞİŞMEZLER BU VERİDE TUTMUYOR (ön denetim: eğitim verisi; kabul: hesabı atanmamış 102.00 / 108.00; bekleyen: açık
kalemler — D4a TUR 2) → ölçümde `olcumSartAtla` (YALNIZ ÖLÇÜM; takasın süresi dosya boyuna bağlıdır) ile takasa varıldı; kopyaya bozuk defter takas edildi (yalnız ölçüm kopyası).
YÜK: 1. ölçüm 002 başta 1,99 (GEÇERLİ), 001 başta 4,75 (GEÇERSİZ); 2. ölçüm 002 2,89, 001 2,31 — ders 52'ye göre (> 2) GEÇERSİZ (başka ajanların yükü; özel kilit alındı ama makine yükü düşmedi).
Sayılar YÖN GÖSTERİCİDİR; ana oturum yük ≤ 2 iken yeniden ölçmeli.

| Koşu | Toplam devir (başlat → iş bitti) | İş parçacığı: kopya / plan / arşiv / yeni yıl / değişmez | Takas adımları (kapat → rapor) | Olay döngüsü en çok (aşama) |
|---|---|---|---|---|
| 002 · 1 (yük 1,99 ✓) | 6,1 sn | 0,1 / 1,7 / 0,7 / 0,3 / 1,6 sn | 19 + 5 + 48 ms; rapor + iz 1.122 ms | 1.118 ms — "takas-rapor": denetim izi şirket örneğinden yazılıyordu → şirket devrin içinde YENİDEN AÇILIYORDU (ana iş parçacığı) → DÜZELTİLDİ (b31ccd58: iz kısa süreli bağlantıyla) |
| 002 · 2 (yük 2,89 ✗) | 6,8 sn | 0,1 / 2,0 / 0,7 / 0,3 / 1,8 sn | 23 + 6 + 47 + 86 ms | ≤ 16 ms her aşamada (bütçe 50 ms ✓); ilk istekle yeniden açılış 1.106 ms (bu aralıkta en çok 10 ms) |
| 001 · 1 (yük 4,75 ✗) | 49,6 sn | 0,8 / 17,9 / 7,1 / 3,7 / 16,7 sn | 9 + 5 ms; rapor 456 ms (en çok 14) | 162 ms (iş parçacığının plan adımı sürerken), 98 ms "baslat" |
| 001 · 2 (yük 2,31 ✗) | 55,1 sn | 0,8 / 18,8 / 9,4 / 4,0 / 18,6 sn | 4 + 5 ms; rapor 460 ms (en çok 16) | 145 ms (plan adımı sürerken), 114 ms "baslat", 111 ms ön izleme (D3) |
Ek (1. ölçümün kuru dalı, düzeltmeden önce — 001 değişmezde durunca): durma yolunda en çok 283 ms (iki çalışma dosyasının — 2 × ~260 MB — EŞZAMANLI silinmesi) → DÜZELTİLDİ (b31ccd58:
silme zamanuyumsuz; takasın yolunda da aynı yardımcı).
OKUMA: (1) devrin KENDİ adımları (kip, yedek, alan, iş parçacığı, takas, rapor) 002'de ≤ 16 ms; takasın dosya işlemleri 100 bin'de onlarca milisaniye (yeniden adlandırma). (2) 001'de BÜTÇE AŞILDI:
"baslat" 98–114 ms — olası neden (ÖLÇÜLMEDİ — ayrı ölçüm yok): başlatma ucunun ön izleme sonucunu (100 bin'de MB'larca JSON) ana iş parçacığında ayrıştırması + veri damgası; iş parçacığı
sürerken 145–162 ms tek sıçrama — olası neden (ÖLÇÜLMEDİ): o ayrıştırılan nesnenin çöp toplaması. Öneri (D4b DÜZELTMESİNE): ön izleme iş parçacığı küçük bir özet (durduranlar, banka atanmamış,
damga) ayrı metin olarak döndürsün (plan-worker.mjs — bu turda yasak dosya). (3) 001'in yeniden başlatmadaki uygulaması (güvenlik yedeği + hazırlık + aktarım) bu ölçümde YOK (ölçülmedi).
(4) 1 M ≤ 5 dk: ÖLÇÜLMEDİ (1 M veri kopyası bu kapsayıcıda yok). 100 bin'de 001 ~50–55 sn; doğrusal büyürse 1 M ~8–9 dk → BÜTÇE RİSKİ (plan ve değişmez adımları %70).
Kanıt: `d4b2-hiz-olcum-{002,001}-1.json` (1. ölçüm), `d4b2-hiz-olcum-{002,001}.json` (2. ölçüm).

## 8. BM-D4B1 (1) — ÖNCE ÖLÇÜLDÜ
Senaryo: 15.12.2026 tarihli saklanan fiş (770 / 500, 100,00 TL) 03.01.2027 tarihinde Ters Kaydet ile geri alındı (+ Aralık içinde ters kaydedilen ikinci fiş). Ölçüm (eski kod = taban): kuru koşu
"Devir Tamamlanamadı" (beklenmeyen) ile DURDU; sunucu günlüğü `FOREIGN KEY constraint failed` — `pruneVouchersThrough` (yeni yıl, ≤K budama) asıl fişi silemiyor, ters kayıt ona bağlı
(`reversal_of`). Mutabakat'ın "ters kaydın asıl fişi yok"u hiç oluşmuyor (budama önce düşüyor). Karar gereği ön denetime DURDURUR maddesi: `preflight.mjs` `tersKayitKSonrasiOlgusu` /
`tersKayitKSonrasiIletisi`; okuyucu (`plan-reader.mjs preflightFacts`) yasak dosya olduğundan olgu devri UYGULAYAN uçta okunur (iki kipte; 409, yedek alınmaz). Aralık içinde ters kaydedilen
fiş durdurmaz (testte). Ön izlemede görünmesi D4a TUR 2'YE.

## 9. DEVİR NEDEN DURDU — bu turda eklenen cümleler (hepsi `iletiDenetimi` temiz, tablo adı yok, iç kod / İngilizce / ISO tarih yok; testler: d4b2-ileti, d3-ileti-tum)
- Hesabı Atanmamış Banka Bakiyesi Var: "Devir için son işlem tarihinde (31.12.2026) hesabı atanmamış banka / POS bakiyesi var: 102.00 Hesabı Atanmamış Eski Hareketler borç yönünde 700,00 TL.
  Hesabı atanmamış eski banka ve POS hareketlerinin bakiyesi programın bu sürümünde yeni yıla açılış olarak taşınamıyor; devredilirse yeni yılda kaybolur, bu yüzden devir başlatılmadı.
  Yapılacaklar: (1) Hesabı Atanmamış Eski Hareketler'de her banka hareketini “Bu Hesaba Ata” ile bir banka hesabına atayın; POS / kart hareketleri için “Bankaya Geçmiş Say” ya da “Kart
  Borcuna Aktar”ı kullanın. (2) Hareketler kilitli dönemdeyse önce Dönem Kilidi'ni bu hareketlerin tarihinden önceye çekin. (3) Ön İzleme'yi yeniden başlatın ve devri yeniden onaylayın.
  Gidilecek yer: Banka › Hesabı Atanmamış Eski Hareketler. Verileriniz değişmedi."
- Bankaya Geçmemiş POS Tahsilatı Var: "… bankaya geçmemiş POS tahsilatı var: Ziraat POS 250,00 TL. Bekleyen POS tahsilatının yeni yıla açılışı programın bu sürümünde henüz yazılamıyor;
  devredilirse bankaya geçiş yeni yılda yanlış bakiye üretir, bu yüzden devir başlatılmadı. Yapılacaklar: (1) Banka › POS'ta son işlem tarihine kadarki bütün POS tahsilatlarının bankaya
  geçişini işleyin. (2) Bekleyen tahsilat kalmayınca Ön İzleme'yi yeniden başlatın ve devri yeniden onaylayın. Gidilecek yer: Banka › POS. Verileriniz değişmedi."
- Bekleyen Geri Yükleme Var: "İlk şirkette (001) program yeniden başlayınca uygulanacak bir yedekten geri yükleme bekliyor (hazırlayan …, 05.01.2027 saat 13:15). Devir de ilk şirketin
  dosyasını program yeniden başlarken değiştirir; ikisi birlikte hazırlanırsa biri öbürünü ezer, bu yüzden devir başlatılmadı. Yapılacaklar: (1) Geri yüklemeyi istiyorsanız programı yeniden
  başlatın; istemiyorsanız Yönetim › Yedekler'de bekleyen geri yüklemeyi iptal edin. (2) … Gidilecek yer: Yönetim › Yedekler. Verileriniz değişmedi."
- Açılışı Henüz Yazılamayan Kalem Var: "Şu kalemlerin yeni yıla açılışı programın bu sürümünde henüz yazılamıyor: KDV ve Vergi Açılışı (3 kalem, 1.234,00 TL). Bu kalemler yeni yıla
  taşınmadan devir uygulanırsa yeni yılın bakiyeleri eksik kalır; devir uygulanmadı. … Gidilecek yer: Devir Raporu. Verileriniz değişmedi; hazırlanan kopyalar silindi."
- Devir Dosyası Kullanımda (kilitli dosya): "Devir dosyaları yerine konurken bir dosya başka bir program (ör. virüs tarayıcısı, yedekleme ya da eşitleme programı) tarafından kullanılıyordu;
  program birkaç kez bekleyip yeniden denedi. Dosya serbest kalmadan takas güvenle tamamlanamaz; devir uygulanmadı. Yapılacaklar: (1) Veri klasörünü tarayan ya da eşitleyen programları
  kapatın ya da bu klasörü onların dışında bırakın. (2) Devri yeniden başlatın. Gidilecek yer: Ayarlar › Yıl Sonu Devri. Şirketin verisi devirden önceki hâlinde; yarım kalan arşiv dosyası
  silinmedi, bir sonraki devirde kaldırılmış arşivlere taşınır."
- Devir Yerine Konurken Kesildi (takas sırasında kesinti): "… takas tamamlanamadı. Yarım kalan takas uygulanmaz; şirket devirden önceki hâlinde bırakıldı. … Şirketin verisi devirden önceki
  hâlinde; devirden önce alınan yedek Yönetim › Yedekler › Devir Yedekleri'nde."
- Program Yeniden Başlatılacak (uyarı; devir uygulandı): "“001 · Merkez” şirketinin 2026 yılı devri hazırlandı ve arşivi yerine kondu; yeni yıl dosyası program yeniden başlarken devreye
  girer. İlk şirketin (001) dosyası kullanıcı ve oturum bilgileriyle birlikte tutulduğu için çalışırken değiştirilemez; yeniden başlatmaya kadar bu şirkette kayıt girilemez. Yapılacaklar:
  (1) Program birkaç saniye içinde kendiliğinden yeniden başlayacak; sonra yeniden giriş yapın (servis yöneticisi yoksa: Programı kapatıp yeniden açın …). (2) Açılışta Devir Raporu'nu
  inceleyin ve Mutabakat Testi'ni çalıştırın."
- Arşiv Kaydı Diskten Tanındı (uyarı); Devir Raporu Kaydedilemedi (uyarı); Devir Program Açılırken Uygulanamadı ("İlk şirketin (001) 2026 yılı devri program açılırken uygulanamadı (devir
  yarıda kesilmiş, program o sırada güncelleniyor ya da hazırlanan dosya okunamıyor olabilir). Yarım devir uygulanmaz; arşiv kaydı geri alındı, şirket devirden önceki hâliyle açıldı. …").
- Eski Yılın Fişi Yeni Yılda Ters Kaydedilmiş (ön denetim — BM-D4B1 (1)): §8'deki cümle + "Devir eski yılın fişlerini arşive ayırır; yeni yılda kalan ters kayıt asıl fişsiz kalır ve iki
  yılın defteri tutmaz, bu yüzden devir duruyor. Yapılacaklar: (1) Bu fişlerin listesini Fiş Defteri'nde inceleyin. (2) Ters kaydın eski yılın içinde yazılması gerekir; ters kayıt fişi
  silinemediği için destek ekibine başvurun. (3) Düzeltmeden sonra Ön İzleme'yi yeniden başlatın."
- Bakım kapısı (dört alan, §0 madde 3) ve 001'in bekleyişi ("… yıl sonu devri hazırlandı, program yeniden başlatılmayı bekliyor; bu sırada kayıt girilemez. Yeni yıl dosyası program yeniden
  başlarken devreye girer; şimdi girilen kayıt o dosyada olmazdı. Yapılacaklar: (1) Programın yeniden başlamasını bekleyin; kendiliğinden başlamazsa programı kapatıp yeniden açın. (2) Sonra
  kaydı yeniden girin. …").
- "İkinci devir isteği" ve "bakımdaki şirket" tur 1'in iletileri (Başka Bir Devir Sürüyor / Şirket Bakımda) + bakım kapısı; "yer yok" tur 1'in "Diskte Yer Yok" iletisi (takas aşaması aynı
  birimde taşımadır — yer istemez).

## 10. D4a TUR 2'YE
1. BM-D4B1 (1)'in olgusu ön izlemeye (okuyucu `plan-reader.mjs preflightFacts` → `facts.tersKayitKSonrasi`; madde `preflight.mjs devirPreflight` içinde `tersKayitKSonrasiIletisi`'yle) — şu an
   yalnız devri başlatırken 409. Aynı yer: hesabı atanmamış banka / bekleyen POS redleri de ön izlemenin "Devri Durduran Nedenler"inde görünmeli (şu an başlatmada).
2. TAKAS ŞARTI'nın "bekleyen" sınıfı: tur 1'in "D4a TUR 2'YE" listesi AYNEN (≤K açık evrakın ≤K maddesi + devir olayı → 101.01 çift; kart → net pay; 519 rotası; 600.90 / 602.90 / 649.90 /
   770.90; Ödeme Sözü). Bu turda ÖLÇÜLEN ek: açık kalemli EN BASİT cari (Aralık 10.000 borç, 4.000 tahsil) bile "bekleyen"i kırmızı yapıyor — 519 −50.000,00 beklenen / −43.889,00 bulunan,
   602.90 −333,00 beklenen / −6.444,00 bulunan (fark 6.111,00 TL = açık kalem 6.000 + K günü borcu 111; açık kalem yeni yılda 602.90'a, 519'a değil). Bu kapanana kadar açık kalemli hiçbir
   şirkette takas YAPILMAZ (tasarım gereği; §BAŞ MİMAR KARARI GEREKİYOR BM-D4B2-1).
3. POS bekleyen açılışı (N-11 108.NN) — plan alanı `posTerminali` hazır; açılış satırı D4a'da.
4. Mahsup ayırımları (tek borç sırası) — takas şartı şu an "yazılamayan kalem" diye durdurur.

## 11. D4c'YE
1. WhatsApp: S-C5C-9 = A ("devir başlarken süren / duraklatılmış toplu gönderim 'Durduruldu (Devir)'") bu turda UYGULANMADI — 002 takası ve 001 açılışı gönderimleri durdurmaz (iş satırları yeni
   yıl dosyasında aynen; makine defteri değişmez). Ç5-C'nin devir kısmı / D4c kabulü (WHATSAPP DEVİRDE kararı) — yer: `swapPhase` sonu (002) ve `app.mjs` açılış (001, `stagedRestore.devir`).
2. Devri Geri Al: `restoreCompany({ devirCheck: false, allowPaused: true })` + `removeArchive` + `parkOrphanArchive` deseni (arsiv/silinen) hazır; açılıştaki geri alma `rollbackRootDevirSync`
   ile aynı sıra. 001 hazırlığı devir denetimi AÇIK (§BM-D4B2-2) — Geri Al'ın kendi hazırlığı `devirCheck: false` kalır.
3. Arşiv açılışının bakım iletisi (`archiveMaintenanceMessage`) hâlâ tek cümle (okuma reddi; görev 4 (g) yalnız yazma kapısını istedi).
4. 001'in açılışında yer: hazırlığın uygulanması güvenlik yedeği (VACUUM INTO) + hazırlık kopyası ister (≈ 2 × dosya) — 001'in takası artık 5 × denetliyor (§BM-D4B2-6); açılışta yer yine
   yetmezse hazırlık uygulanmaz, kayıt geri alınır (veri güvende) — Geri Al / Yenile'de aynı hesap.

## 12. D4b DÜZELTMESİNE
1. Tur 1'den kalan komşu kırmızısı (`maliyet-bagsizlik` T3 — APPLY_RULES) bu turda kapatıldı (§3).
2. Devir yedeği (`createDevirBackupFor`): ölçümde ana iş parçacığını TUTMADI ("kip" aralığı 001'de 1.039 ms, en çok 12 ms) — kaygı kapandı.
3. Olay döngüsü 001'de bütçeyi aşıyor ("baslat" 98–114 ms; §7): ön izleme sonucunun başlatmada ana iş parçacığında ayrıştırılması (olası neden — ÖLÇÜLMEDİ). Öneri: ön izleme iş parçacığı
   (`plan-worker.mjs` — bu turda yasak) küçük bir özet metni de döndürsün; başlatma yalnız onu ayrıştırsın.
4. Şirketin yeniden açılışı (002'de ilk istek ~1,1 sn) — devrin değil genel açılışın maliyeti (geri yüklemeden sonraki açılışla aynı); 1 M'de ölçülmeli.

## 13. KULLANICIYA SORULMALI
- S-D4B2-1 (PARA / DEFTER kuralı — ders 43; KODLANMADI, bugünkü davranış: takaslı devir BAŞLAMAZ): Hesabı atanmamış eski banka / POS bakiyesi (102.00 / 108.00 — eski sürümden kalan, banka
  hesabına bağlanmamış havale / kart hareketleri) devirde ne olsun? Örnek: 31.12.2026'da 102.00 borç 700,00 TL. A) Yeni yılda aynı "Hesabı Atanmamış Eski Hareketler" alt hesabına K+1 açılışı
  yazılır (karşı hesap 519 Eşleştirilecek Açılış Bakiyeleri — modül açılışlarıyla aynı); devir durmaz, kullanıcı atamayı sonra yapabilir — yeni yıl 102.00 = 700,00 TL, devirli = devirsiz.
  B) (bugünkü) Devir durur; kullanıcı önce "Bu Hesaba Ata" / "Bankaya Geçmiş Say" ile atar — yeni yıl 102.00 = 0, tutar seçilen hesabın açılışında. C) Uç durum böyle kalsın (BİLİNEN SINIR).
  ÖNERİ: A (100 bin eğitim verisinde 102.00 1.086.409,65 TL, 108.00 53.479.096,07 TL — eski sürümden gelen müşteride yaygın; B kilitli dönemde atamayı da engelliyor). Yaygın programlarda nasıl:
  belgesi okunmadı (dayanak yazılmaz).

## 14. BAŞ MİMAR KARARI GEREKİYOR
- BM-D4B2-1 (uygulandı, değiştirilebilir): TAKAS ŞARTI "bekleyen" sınıfı da DURDURUR (kuru koşuda durdurmaz). Gerekçe: bilinen bir fark (≤K evrakın çift sayımı, açık kalemin 602.90'a düşmesi, KDV
  açılışı) canlıya taşınırsa yeni yılın defteri bozulur. Bedeli: D4a TUR 2 ve G-3 / G-4 gelene kadar açık kalemli / evraklı / KDV'li şirkette takas YAPILMAZ (testler takası K'de kapalı cari +
  kasa + stokla sınar). Seçenek: yalnız kabul sınıfı durdursun, bekleyen rapor edilsin.
- BM-D4B2-2 (uygulandı): 001 hazırlığı DEVİR DENETİMİ AÇIK (görev metni "devirCheck: false deseni" diyordu). Gerekçe: kapalıyken hazırlık yazılıp arşiv / kayıt yerleşmeden süreç ölürse
  açılışta yeni yıl canlıya geçer, K yılı hiçbir dosyada görünmez; açıkken hazırlık reddedilir, kayıt geri alınır → her kesme noktası "eski hâl ya da yeni yıl" (testte; mutant M10).
- BM-D4B2-3 (uygulandı): 001'de bakım kipi yeniden başlatmaya kadar AÇIK; devir uygulanınca önceki çalışmanın bakım izi (bakim-kipi.json — yalnız bu çalışmanınsa) silinir.
- BM-D4B2-4 (uygulandı): Hesabı atanmamış / POS bekleyen / bekleyen geri yükleme redleri yalnız TAKASLI devirde (kuru koşu ölçüm için sürer — 100 bin ölçümleri bunu kullanır).
- BM-D4B2-5: BM-D4B1 (1)'in kararı (a) kullanıcıya ÇIKIŞ bırakmıyor: ters kayıt fişi silinemez, ters kaydın ters kaydı yok → "destek ekibine başvurun". Öneri: D4c'de (b) — yeni yılda ters
  kayıt kalır, asıl fişe bağı arşiv başvurusuna (G-4, göç 59) çevrilir; ya da çift (asıl + ters kayıt) arşivde birlikte kalır ve yeni yılın açılışı ters kaydın etkisini taşır.
- BM-D4B2-6 (UYGULANDI, değiştirilebilir): 001 takasının boş alan çarpanı 5 (açılışta güvenlik yedeği + hazırlık kopyası ≈ 2 × dosya); 002 ve kuru koşu 3 (tur 1). Test + mutant M17.
- BM-D4B2-8 (uygulandı): 002'nin denetim izi `devir.completed` şirket örneğinden değil kısa süreli bağlantıyla yazılır (örnekten yazmak şirketi devrin içinde yeniden açıyordu — 1,1 sn olay
  döngüsü; §7). İz kip kapanmadan, meşgul işareti kalkmadan yazılır (bakımda iz yazılmaz kuralı uygulamanın kapısıdır; doğrudan bağlantı yalnız bu tek satırı yazar).
- BM-D4B2-7 (görev 4 (b), (f)): KDV açılışı (G-3, göç 58) ve arşiv başvurusu (G-4, göç 59) GÖÇ İSTER — bu turda YOK (göç yasağı). KDV'li şirkette takas "Açılışı Henüz Yazılamayan Kalem Var"
  ile durur; arşiv başvurusu (para değil) bugün '' yazılır, Devir Raporu'nda listelenir. Numaraları ana oturum verir.
- (c) öbür alt defter ve (e) mahsup ayırımları: takas şartında "yazılamayan kalem"; (d) şablon taslakları: para değil — durdurmaz, raporda listelenir (TASLAK kopya yazımı D4c / D5'e).

## 15. SONRAKİ SÜRÜME / DÖNGÜYE GİRME
- Kesme noktalarının "ölüm"ü aynı süreçte benzetim (iş durur, uygulama kapatılır) — gerçek süreç öldürme (ayrı süreç + SIGKILL) yok.
- p2 komşu parçası ölçüm kancalarının eklendiği (davranışsız) kirli ağaçta koştu.

## 16. DOĞRULANMADI
- Windows'ta gerçek tutamakla takas (EPERM yeniden denemesi) — ana oturum CI ile (ders 18: iki koşu).
- Servis yöneticisi altında 001'in kendiliğinden yeniden başlaması (testte işleyici kaydı yalnız çağrıldığını gösterir) ve güncelleme tutmasının yeniden başlatmayı engellememesi (D2 §5.3).
- e-Belge: takas sırasında EDM'ye istek 0 — takas yolunda ağ çağrısı yok (kod okundu); sahte EDM sayımıyla ÖLÇÜLMEDİ.
- 002'nin takasında açık WhatsApp işçisi / POS kuyruğu şirketi yeniden açmaya çalışırsa: `busy` 503 alır (kod okundu; ayrıca testi yok).

## 17. DENENMEYEN
- Açık kalemli / evraklı / KDV'li gerçek veride TAKAS (takas şartı durdurur — D4a TUR 2 / G-3 bekleniyor); kâhin ↔ iki dosya karşılaştırması.
- 1 M satır devir ≤ 5 dk (ÖLÇÜLMEDİ — 1 M veri kopyası bu kapsayıcıda yok; §7).
- Takas sırasında disk dolu (rapor yazımı ENOSPC) — yol var (uyarı "Devir Raporu Kaydedilemedi"), zorla üretilmedi.
- Ekran yok (D5) — ekran görüntüsü alınmadı (ders 57 uygulanmaz).

## 18. CI listesine eklenecek
`test/devir-d4b2-*.test.mjs` `npm test` deseniyle kendiliğinden girer. `test/devir-d4b2-hiz-olcum.mjs` CI dışı. Dosya testleri Windows'ta iki koşu (ders 18, 48).

## 19. Kılavuz metni önerisi (son adayda)
"Devri onayladığınızda program önce şirketin yedeğini alır, devri bir kopyada hazırlayıp denetler; denetim tutarsa eski yıl arşive, yeni yıl şirketin yerine geçer. İlk şirkette (001) yeni
yıl program yeniden başlarken devreye girer; o ana kadar kayıt girilemez. Devir herhangi bir nedenle durursa nedeni ve yapılacaklar ekranda yazar; verileriniz devirden önceki hâlinde kalır."

## 20. Commit listesi ve dal ucu
0f1a3b53 tasarım notu · 13f6f9f0 takas kodu (swap.mjs, uçlar, takas şartı, başlatma redleri, bakım kapısı iletisi, plan ↔ ölçüm) · 3b00b9a2 takas testi · 623cb184 kesme noktaları testi ·
56ce74f1 Windows dosya testi · be2d30a0 ileti testi + D3 taraması + D2 BİLEREK DEĞİŞTİ · 9725c63a BM-D4B1 (1) · de62b415 Kanıt eski / yeni · 80b52500 komşu p1 düzeltmesi + ölçüm kancaları +
mutasyon betiği · 0ece697e komşu p3 düzeltmesi (tur 1'den) · 8e0aa9ab mutasyon 16 / 16 · fee6f461 rapor taslağı · 99002783 001 boş alan 5 × + M17 · 71df2c72 Kanıt son koşu / mutant M17 ·
b31ccd58 olay döngüsü (zamanuyumsuz silme, 002 izi kısa bağlantıyla) · ba21dc78 Kanıt hız 2 / son2 / geri yükleme komşuları · (+ bu rapor commit'i). Kod ucu b31ccd58 (son koşu `d4b2-son2-*`
bu commit'te). Yedek dalı `claude/ajan-252-d4b2` (son commit ana oturumca `git ls-remote origin claude/ajan-252-d4b2` ile okunur; raporun gönderildiği an iletide yazılı).
Temizlik: eski kod kopyası (`/dev/shm/d4b2-eski`) ve mutasyon kopyası `git worktree remove` ile (zorlamasız) kaldırıldı; 100 bin veri kopyaları (`scratchpad/d4b2/olcum-100k*`) silindi.

## 21. Ana oturumun yeniden koşacağı komutlar
```
cd <ağaç> && HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=docs/kanit TZ=UTC node tools/kanit.mjs kos d4b2-yeni-UTC -- node --disable-warning=ExperimentalWarning --test --test-concurrency=1 --test-timeout=240000 test/devir-d4b2-takas.test.mjs test/devir-d4b2-kesinti.test.mjs test/devir-d4b2-dosya.test.mjs test/devir-d4b2-ileti.test.mjs test/devir-d3-ileti-tum.test.mjs test/devir-d2-bakim-250.test.mjs test/devir-d4b1-uygula.test.mjs test/devir-d4b1-durma.test.mjs test/devir-d4b1-sinif.test.mjs
(aynısı TZ=Europe/Istanbul; ~2 dk)
Eski kod: git worktree add --detach --no-checkout <kopya> t252-d4b2-taban → sparse-checkout set server client test tools package.json package-lock.json → checkout; yalnız test/devir-d4b2-{takas,kesinti,dosya,ileti}.test.mjs + test/fixtures/devir-d4b2-ortak.mjs kopyalanır.
Komşu: docs/kanit/2026-12-02/d4b2-komsu-liste.txt (179 dosya; üç parça ≤ ~10 dk) + düzeltilen ikisi (maliyet-bagsizlik, devir-d3-damga-kaynak).
Mutasyon: python3 -I docs/kanit/2026-12-02/d4b2-mutant.py.txt <bu commit'in kopyası> <TZ> <1|2|3> <çıktı klasörü>
Hız: flock -x <not defteri>/olcum.lock node test/devir-d4b2-hiz-olcum.mjs <temiz-100k data KOPYASI> 2025-12-31 2026-10-10 <001|002>
```
