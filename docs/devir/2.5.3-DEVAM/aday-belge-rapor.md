ANA YANIT HAZIR: 1a72ea97b (18:46 UTC) — sürüm 2.5.3 (3519d5814), kılavuz (50b0547d9), CHANGELOG + DEĞİŞİKLİKLER + kılavuz S-P4B-1 (1a72ea97b). PDF ve testler sonraki commit'lerde.

# 2.5.3 Son Aday — Belge ve Sürüm Ajanı Raporu (taslak; adım adım doldurulur)

Görev metni: `docs/devir/2.5.3-DEVAM/aday-belge-istem.txt`, girdi `aday-belge-girdi.md`. Taban: `t253-aday-belge-taban` = a42e246cb. Program davranışı DEĞİŞMEZ
(sunucu / istemci koduna dokunulmaz).

SÜREN KOŞU: yok (19:00 UTC; bütün koşular bitti).

## 0. NASIL BOZULUR (işten ÖNCE yazıldı)
1. Sürüm package.json'da 2.5.3, package-lock.json'ın kökünde ya da `packages[""]`'da 2.5.2 kalır → güncelleme paketi karışık sürüm taşır.
2. Kılavuz kapağı güncellenir, dip notu unutulur (ya da tersi) → `test/kilavuz-surum.test.mjs` kırmızı.
3. "2.5.2" geçen her satır körlemesine değiştirilir (kilit izi tanımının sürümü `LOCK_SQL_VERSION`, göç testleri, v2.5.2 etiketli veri üreten testler) → göç / kilit izi testleri kırmızı, eski sürüm verisi bozulur.
4. Kılavuz HTML güncellenir, PDF yeniden üretilmez ya da `client/kilavuz/`'a kopyalanmaz (ders 42) → programdaki PDF eski sürüm / eski metin.
5. CHANGELOG başlığı `## 2.5.3 — …` biçiminde değilse güncelleme paketinin sürüm notu boş çıkar.
6. Kılavuza yazılan kalın / eğik ad programda yoksa (yanlış düğme adı, eski ad) `npm run test:kilavuz-metin` kırmızı.
7. Kılavuza sürüm notu / teknik bilgi ("2.5.3'te…", dosya adı, iç kod, hesap kodu ayrıntısı programda yoksa) girer → kılavuz kuralına aykırı.
8. Yazım düzeni: kılavuzdaki ekran adlarında küçük harfli sözcük; cümlelerde gereksiz büyük harf.
9. CHANGELOG ya da DEĞİŞİKLİKLER'de 2.5.3'te OLMAYAN özellik anlatılır (Ödeme Hatırlatma, Gider Ödemesi, Gelir Tablosu / Bilanço, 590 → 570 virmanı, mali müşavir
   kurallarının (İptal ters kaydı, Alacak Yaz 'Neden' vb.) kodu — 2.5.4) → kullanıcı yanıltılır.
10. Ajan raporlarındaki kılavuz önerisi, sonraki turlarda değişmiş davranışı anlatır (ör. P1'in 'iadeyi iptal edip yeniden yazın' önerisi S-P1F-KARTSIZ'da zararlı
    bulundu; P2'nin 'yeni yılın mahsubuna geçmez' cümlesi P2b / P2e'den sonra; G1'in 'İade ile Kapandı' metni G1b'den sonra) → kılavuz yanlış yönlendirir.
    Önlem: her cümle bugünkü koddan doğrulanır.
11. Eski kılavuz cümlesi yenisiyle çelişir (ör. 'Devir durursa' maddesindeki KDV adımları; "Banka → Diğer Gider" hesap kutusunun yeri).
12. BİLİNEN SINIRLAR'da iş listesi B'nin / C'nin bu sürüme özgü bir sınırı eksik kalır (P1F-KAPSAYAN-KARTSIZ, P1F-KARTSIZ-ARSIV, S-P1-GOC-1, S-P345E-1, S-P345F-1/2,
    dk-p345f DÜŞÜK-1, Dönem Kilidi hızı, G1c notu, H1b gizli sekme, S-P2D-2 = C) ya da karşılıksız ödemenin zilde gecikmiş görünmesi (girdi §4 'Bedeli').
13. Devirle ilgili cümle DEVİR NEDEN DURDU kuralına aykırı yazılır (iç kod, İngilizce ileti adı) ya da 'Devir durursa' maddesinin bugünkü doğru adımları bozulur.
14. PDF üretimi yarıda kalır / resimsiz çıkar (ders 20) → pdf-denetle resim sayısı denetimi.
15. S-MMI-H1 = A / S-H1DK2-1 = A'nın yayın notu cümlesi (eski 653 kayıtları ve planlı işlemler) unutulur.

## 1. SONUÇ
Sürüm 2.5.3'e alındı (package.json, package-lock.json kök + packages[""], kılavuz kapağı ve dip notu); güncel uygulama sürümünü sabitleyen test yok, sürüm satırı
değişen test olmadı. CHANGELOG'a kısa 2.5.3 girdisi (yalnız "İyileştirmeler" + S-MMI-H1 = A / S-H1DK2-1 = A "Önemli" cümlesi), docs/2.5.3-DEGISIKLIKLER.md (7 bölüm +
BİLİNEN SINIRLAR) yazıldı. Kılavuza 16 cümle / madde girdi (B 239'un üç doğrulanmış önerisi + kilit3'ün 2. cümlesi, B 247, B 171 (c), paket önerileri, S-P4B-1); her
kalın / eğik ad metin denetiminden geçti (978/978). PDF yeniden üretildi (52 sayfa), pdf-denetle 39/39; kılavuz / sürüm / CHANGELOG okuyan testler + kaynak tarayıcılar 129/129.
Program kodu (server/**, client/assets/**) DEĞİŞMEDİ.

## 2. DEĞİŞEN DOSYALAR
package.json, package-lock.json (yalnız kök sürüm alanları), CHANGELOG.md, docs/2.5.3-DEGISIKLIKLER.md (yeni), docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.html,
client/kilavuz/DestekOfis-Kullanim-Kilavuzu.pdf, docs/devir/2.5.3-DEVAM/aday-belge-rapor.md, docs/kanit/2026-12-21/aday-belge-* (8 dosya). Test dosyası değişmedi.

## 3. SÜRÜM TABLOSU
| Yer | Önce | Sonra |
|---|---|---|
| package.json "version" | 2.5.2 | 2.5.3 |
| package-lock.json kök "version" | 2.5.2 | 2.5.3 |
| package-lock.json packages[""].version | 2.5.2 | 2.5.3 |
| Kılavuz kapağı ("Sürüm …") | 2.5.2 | 2.5.3 |
| Kılavuz dip notu ("DestekOfis …") | 2.5.2 | 2.5.3 |
| Sürüm denetleyen testler | — | değişmedi: kilavuz-surum / kilavuz-pdf-surum sürümü package.json'dan okur |
| DOKUNULMADI (uygulama sürümü değil) | LOCK_SQL_VERSION "2.5.2" (c7b-goc52-kilit-izi-250, c7b-kilit-izi-250: kilit izi tanımının sürümü), user_version 68 göç testleri, kâhin BILINEN.json "2.5.2" satırları | aynen |

## 4. CHANGELOG (AYNEN)
```
## 2.5.3 — Dönem Kilidi, İade ve Devir Düzeltmeleri

- İyileştirmeler: Dönem Kilidi varken yazılan iadenin kestiği taksit iptalde, tahsilat silmede, kilit değişiminde ve devirde korunur; taksit kartında İade ile Kapanan ayrı görünür, tahsilatın sınırı kartta görünen Kalan'dır; Dönem Kilidi daha hızlı, iletileri ne yapacağınızı ve nereye gideceğinizi söyler; mahsuptan sonra azalan İndirilecek KDV devri durdurur, ileti ayı, tutarı ve geri alınacak mahsupları yazar; Devir Raporu ve devir ekranları sadeleşti, devirli dosyada Alacak Yaşlandırma, Açık Faturalar ve Stok Hareket Özeti devirsiz dosyanın sayılarını gösterir, ikinci yılın devri önceki yılın kârıyla durmaz; Banka → Diğer İşlem'de hesap kutusu görünür (Diğer Gider varsayılanı 659).
- Önemli: Banka → Diğer Gider ile girilmiş eski giderler ve planlı işlemler Komisyon Giderleri (653) hesabında görünebilir; İşlemi Düzelt ile düzeltilmiş eski kayıtların hesabını da kontrol edin; planlı işlemin hesabı Gerçekleştir penceresinde yazar — mali müşavirinizle kontrol edin. Ayrıntı: docs/2.5.3-DEGISIKLIKLER.md.
```
Güncelleme paketinin sürüm notu çıkarımı (tools/lib/update-package.mjs releaseNotes) bu girdiyi 4 satır / 1.065 karakter olarak okur. "Yeni:" yazılmadı: 2.5.3'ün
bütün değişiklikleri var olan özelliklerin düzeltmesi / iyileştirmesi (Fazlasını Avans Yaz 2.5.0'dan beri var; değişen, sınırın görünen Kalan olması).

## 5. DEĞİŞİKLİKLER — bölümler ve kaynaklar
| Bölüm | Kaynak (iş listesi / karar) |
|---|---|
| Özet + Önemli (Banka → Diğer Gider) | A satır 54; C S-MMI-H1 = A, S-H1DK2-1 = A |
| 1. Dönem Kilidi | P0 (B 98 / S-P1F-HIZ-1 = A — 2.5.2'ye göre hızlı); P3b / P345b (D P3B-R; period ileti dört alanı); G1b B1 (kart dışı kısım notu) |
| 2. İade ve taksit kartı | P1 ailesi KS41-1…5, KS42-1…4 = A, KS43-1 / 2 = A, KS44-1 = A, F-5 = A, S-P1-FREN = A (B1, B2, B4); G1 / G1b / G1c / G1d (D G1-0, G1B-0, G1C-0) |
| 3. KDV mahsubu ve devir ön denetimi | P2, P2b, P2c, P2d, P2e; KB2-1 = A, KB2-2 = A, S-K2DUS-1 = A, S-P2-ESKI-B = A, S-P2D-1 = A; B 241, B 244 |
| 4. Yıl Sonu Devri ekranları ve Devir Raporu | P3a (D D0-R; F-8 a / b), DZ1, S-P3A-1 = A; P5 (D P5-R; DEVIR-PLANI §11.1) |
| 5. Devirli raporlar ve kartlar | P4a (S-BRLD-1 / 2 = A, F-4 = A, B 215 D-1), P345b–f (S-DKP345B-1 = A, S-DKP345C-1 = A), P4b (D P4B-R: B 214, B 208 sütun parçası, B 209) |
| 6. Banka → Diğer İşlem / Planlı İşlem | H1 (F-7 = A; hof-bank.js 2172 yorumu: Diğer Gelir 649 / Diğer Gider 659, önceden 653'e düşüyordu), H1b (S-H1DK2-1 = A) |
| 7. 2.5.2'den güncellerken | S-P1-GOC-1 = B (B 75) |

## 6. BİLİNEN SINIRLAR (belgedeki maddeler ve kaynakları)
| Madde (başı) | Kaynak |
|---|---|
| 2.5.3'te YOK, sonraki sürümde | A / plan (Ödeme Hatırlatma, Gider Ödemesi, Gelir Tablosu / Bilanço — 2.5.4) |
| Karşılığında borç girilmeden yapılmış ödeme … zilde "Tahsilat alınmadı" | girdi §4 "Bedeli" + kılavuz Cari → "Faturasız gider ödemesi" (B 171 (c)) |
| Dönem Kilidi hızı ~35 / ~23 / ~25 sn | B 74 + B 98 (S-P1F-HIZ-1 = A; ms ayrıntısı B 90 HIZ İLKESİ gereği yazılmadı) |
| 2.5.2'den güncellenen dosyada … Açılış Onarımı / "asıl fatura bu dosyada yok" / kapsayan kartsız iade | B 75 (S-P1-GOC-1 = B), B 95 (P1F-KARTSIZ-ARSIV), B 96 (S-DKP1G-1 = C) |
| Dönem Kilidi geriye alınıp yeniden ileri alınınca … 50 TL | S-P1-FREN alt sorusu S-P1E-KAHIN-2 = B (k46-01) |
| 2.5.2 ile devredilmiş … Ocak "Değişti", 10–20 TL; şüpheli bölünmez | C S-P2D-2 = C (BM-253-SORU-11); D P4A-R (2.5.2 devirli dosyada Devri Yenile ile) |
| KDV: ayrı satır 191'in tek satırında; önceki yıl mahsupsuz eksi düşülmez | D P2-R (1); C S-P2D-1 = A (P2C-R (2)) |
| Devirli dosyada taksit kartı ayrıntıları (4 alt madde) | B 80 (S-P345E-1), B 82 (1)(2)(3), B 83 (S-P345F-1 / 2), B 84 (dk-p345f DÜŞÜK-1), B 60 (a)(b) |
| + Tahsilat formundaki alt not "Carinin avansı …" | B 108 (S-G1C-NOT-1 = B) |
| Sadece Bakiyeyi Aktar → Cari Listesi Borç / Alacak | C S-P4B-1 = A |
| Devir Raporu ve arşiv görünümü | B 63 (a)(b)(d), B 66 (a)(b), B 68 (b) |
| 2.5.2'den süren / bu sürümde düzelenler | docs/2.5.2-DEGISIKLIKLER.md teslim notu ↔ P3a / P3b / P4a / P4b / G1 / P2 D satırları |
YAZILMAYANLAR (gerekçe): B 76 H1b gizli sekme (~100 ms pencere — kullanıcının fark edemeyeceği süre, HIZ İLKESİ; ana oturum isterse tek cümle eklenir); B 94 sentetik
onarım (programın kendi yollarıyla varılamaz); B 90 (ms); B 60 (c), B 63 (c), B 66 (c)(d), B 68 (a)(c)(d) (test düzeni / DENENMEYEN — ana oturumun DENENMEYEN bölümüne).

## 7. KILAVUZ TABLOSU (madde → kılavuzdaki cümle → koddaki ileti / ad)
| Kaynak | Kılavuzdaki yeri / cümle | Koddaki karşılığı | Karar |
|---|---|---|---|
| B 238 | — | — | 238: düz kalır (yeni madde başları düz yazı) |
| B 239 (1) devir günü kilidi | Yönetici → Geçen yılı düzeltmek: "Dönem Kilidi devir gününden geriye alınamaz ve kaldırılamaz; Verisini Sıfırla da … devir gününe indirir." | ledger.mjs devirLockBlock "Kilit Devredilmiş Yılın Altına İnemez"; app.mjs 1472–1520, admin.js 1777 | EKLENDİ |
| B 239 (2) Excel / Sheets atlama | aynı madde: "… çek / senet ve taksit kartı satırları atlanır, nedeni yazar." | cheques.mjs 956, plans.mjs 2359 lockedStartReason | EKLENDİ |
| B 239 (3) arşiv faturalı çek / senet | yeni madde "Faturası geçen yılda kalan çek / senet: … silinemez … Düzenle ile düzeltilir." | cheques.mjs 133 / 200 archiveLockText | EKLENDİ |
| B 239 (4) kilit3 2. cümle | Dönem kilidi: "Taksitli faturanın yalnız taksit kartı dışındaki kısmı kilitli dönemde kapanmışsa …" | hof-invoices.js 2707, hof-accounts.js 575 | EKLENDİ ("taksitlere değil" kısmı yazılmadı — DOĞRULANMADI) |
| B 239 (4) kilit3 1. cümle | — | — | GEREKSİZ: "arada açılmış dönem için eski kilit günü geçerli sayılmaz" S-P1E-KAHIN-2 = B BİLİNEN SINIR'ını olağan davranış gibi anlatırdı |
| B 247 Devir durursa (KDV) | "ileti değişen ayı, tutarı ve geri alınacak mahsupları yazar; … Mahsuptan Sonra Değişti … Geri Al … Yeniden Denetle" | preflight kdvMahsupSonrasiIletisi; hof-tax.js rozet | EKLENDİ (B 247'nin "listede görünmez" notu ESKİ — B 241 P2'de düzeldi) |
| B 171 (c) | Cari → "Faturasız gider ödemesi (kira vb.)" | hof-bank.js GL_HINT (770); Alacak Yaz, − Ödeme, Hizmet ve Gider Alışı | EKLENDİ |
| H1 | Banka → + Diğer İşlem: hesap kutusu görünür, varsayılan, 770 | hof-bank.js GL_HINT "Kira, elektrik gibi genel giderlerde 770 seçin", "Gider Hesabı" / "Gelir Hesabı" | EKLENDİ |
| H1b | Banka → + Planlı İşlem: “Hesap: 659 · …”, Sil | hof-bank.js 2431–2434; general-ledger.mjs 219 | EKLENDİ |
| P1c / KS41-2 = B | Taksitler → "Kalandan fazla tahsilat" (Kalanı Aşan Tutar, Fazlasını Avans Yaz) | hof-plans.js 804–870 | EKLENDİ |
| G1 (2) / G1b | Taksitler → "İade ile kapanan taksit" (İade ile Kapandı, İade ile Kapanan) | hof-plans.js 45, 476, 511 | EKLENDİ |
| G1 (1) POS iadesi Kalan / Kapandı | — | — | GEREKSİZ (ekran kendini açıklıyor) |
| G1 (3) "en çok" tutar | — | — | GEREKSİZ / yeri DOĞRULANMADI |
| P2 + P2b | Fatura → KDV Özeti'nde notlar (azalma yeni yıla geçmez, Mahsuptan Sonra Değişti, Aralık ayrı satır) | preflight AZALIS_NEDEN / IKI_YIL_NEDEN; hof-tax.js | EKLENDİ |
| P3b / P345b | Dönem kilidi: nedeni ve yolu; kilidi kaydın gününden önceki güne al, düzelt, geri al | period.mjs periodLockedIletisi | EKLENDİ |
| P1 Açılış Onarımı (S-P1-GOC-1 = B) | Güncelleme: Raporlar → Tüm Raporlar → Ana Defter → Mutabakat Günlüğü → Açılış Onarımı | report-center.mjs 106 / 876 | EKLENDİ ("iadeyi iptal edip yeniden yazın" alınmadı — S-P1F-KARTSIZ'da zararlı bulundu) |
| P3a (2 öneri) | Devir Raporu: Devri Durduran Nedenler; Muhasebe okur, devri yönetici yapar | devir.mjs 249 requireReportReader | EKLENDİ |
| P3a arşiv şeridi | Arşiv: Devir Raporu - PDF | hof-devir.js ~529 | EKLENDİ |
| DZ1 (1) | Devri Geri Al: Dönülecek Yedek (gün / saat / kişi) | hof-devir.js 1668 | EKLENDİ |
| DZ1 (2) | — | — | GEREKSİZ |
| P4a | Raporlar → Alacak Yaşlandırma: alıştan iade belge tarihi, şüpheli kalemler, "Kalemler:" | report.mjs "Kalemler: " | EKLENDİ |
| P5 | Yıl Sonu Devri girişi: her yıl, 590 / 591, 570 / 580 mali müşavir | DEVIR-PLANI §11.1 | EKLENDİ |
| S-P4B-1 = A | Yıl Sonu Devri → Seçenekler: Sadece Bakiyeyi Aktar'da Cari Listesi Borç / Alacak açılış tutarı | hof-devir.js 962–963 | EKLENDİ |
| P0, P1d, P345e, P4b (3) | — | — | GEREKSİZ (teknik / kullanıcıdan iş istemiyor; P345e "devir yapılmamış gibi" BİLİNEN SINIRLAR'la çelişir; P1d BİLİNEN SINIR'la kesişir, DOĞRULANMADI) |
| P00, P1e, P2c, P2d, P345c / d / f | — | — | önerisi yok |

## 8. PDF VE TESTLER (sayılarla; komutlar tools/kanit.mjs kos ile, ham çıktılar docs/kanit/2026-12-21/aday-belge-*)
| Koşu | Sonuç |
|---|---|
| pdf-uret.mjs (kanıt aracı dışında; çıktı "pdf: DestekOfis-Kullanim-Kilavuzu") | 52 sayfa (önce 51), 5.205.955 bayt, sha256 9f70cb113412afb5c5a9ff65ddacdce8063dd468bee6c7363d94076751353272; client/kilavuz kopyası aynı |
| aday-belge-pdf-denetle (pdf-denetle.mjs) | 39/39, çıkış 0 (kapak + dip not 2.5.3, client kopyası aynı sha256, sunucu 200 application/pdf) |
| aday-belge-kilavuz-metin (npm run test:kilavuz-metin) | 1052/1052, çıkış 0; ekran-banka 74 denetim, metin-denetle 978/978 ad (ekranda 661, kaynakta 317), EKRANDA BULUNMAYAN 0 |
| aday-belge-testler (banka-220, bkt3-252, gorunen-adres-247, kanit-araci, kilavuz-pdf-surum, kilavuz-surum, mobil-karekod-248, updater, yazim-duzeni, static, ci-kapi-listesi, platform-tasinabilirlik) | 129/129, 0 iptal / atlanan, çıkış 0 |
| aday-belge-platform-son (kanıt dosyaları eklendikten sonra platform-tasinabilirlik + kanit-araci) | 60/60, çıkış 0 |
Tam npm test KOŞULMADI (görev gereği). test/update-helpers.mjs yardımcıdır (test değil).

## 9. KULLANICIYA SORULMALI
Yok.

## 10. BAŞ MİMAR KARARI GEREKİYOR
Yok (izinli yolların dışına çıkılmadı). Değerlendirme: B 76 H1b gizli sekme sınırı BİLİNEN SINIRLAR'a yazılmadı (gerekçe §6) — ana oturum isterse tek cümle eklenir.
Hazırlık 3'ün D okuma sınırı hafif aşıldı: DEĞİŞİKLİKLER bütün sürümü anlattığı için paket -R satırları (D0-R, P4B-R, P4A-R, P3B-R, P5-R, P2-R … G1C-0) okundu.

## 11. SONRAKİ SÜRÜME
Kılavuz: G1 (3) "en çok" tutarın yeri (doğrulanmadı); kilit3 1. cümlesi S-P1E-KAHIN-2 2.5.4'te düzelince yeniden değerlendirilir.

## 12. DOĞRULANMADI
- kilit3 önerisindeki "taksitlere değil" ve "anlık güncellenir" kısımları (yazılmadı).
- DEĞİŞİKLİKLER'deki ekran davranışları paket raporlarından / D satırlarından ve kodun ilgili satırlarından okundu; ekranda yürünerek DOĞRULANMADI (ana oturumun
  ekran yürüyüşüne).
- "Kilit yokken yazılmış iadenin kartta ayrı gösterilmesi" 2.5.2 sınırının G1b "İade ile Kapanan" kutusuyla kapandığı (karar 203) D G1B-0'dan okundu, ekranda denenmedi.
