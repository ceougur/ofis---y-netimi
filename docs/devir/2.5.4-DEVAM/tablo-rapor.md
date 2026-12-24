ANA YANIT HAZIR: 4571bc4c9 (13:58 UTC, 22.12.2026) — yedek dal `claude/ajan-254-tablo`, taban `t254-taban` (0643dcaa1)

# 2.5.4 `tablo` paketi — rapor (MI-1, MI-3, EH-1, EH-2)

SÜREN KOŞU: yok. Ortam: Yük 3.56 / 4 çekirdek, bellek boş 13 GB, disk boş 20 GB.

## 1. Kullanıcının göreceği (önce → sonra)
| Ekran | Önce | Sonra |
|---|---|---|
| Orta tablo, kart, Yeni Kayıt, Excel'e Aktar, 'Tablo Verisi' | yalnız ODA'sı dolu kayıt açılınca ODA başa geçiyordu | sıra Excel'deki gibi kalır: TARİH, TİP, METRE, ODA, KAT |
| Orta tablo başlığı (yönetici) | + Ekle · × Sil | + Ekle · ⇄ Sırala · × Sil; pencere 'Sütunları Sırala' (↑ ↓, Başa Al, Alt+↑/↓, Excel'deki / Sheets'teki Sıraya Dön, Geri Al). Ayarlar → Kolon Başlıkları'nda aynı pencere |
| Yeniden yükleme / Sheets eşitlemesi | başka sıralı dosya tablonun sırasını değiştiriyordu | ekranın sırası durur; yeni sütun dosyadaki sol komşusunun sağına girer |
| Yeni Kayıt | sekmenin 8 kolonu | en üstte 'Kayıt Adı' + 8 kolon |
| Kart başlığı | kişi / ilk 'ad' sütunu | yazılan ad, yoksa bugünkü başlık; yanında ✎ 'Kayıt Adını Değiştir' |
| 'Tablodaki Kişiler' | 4 satırlık ALICI / SATICI tablosuna yalnız SATICI'sı dolu kayıt açılınca satıcılar yazılıyordu | alıcılar yazar |
| WhatsApp | +49 1512 3456789 → 905123456789 (yanlış kişi) | 4915123456789 |
| Cari formu (Tahsilat Gir, Tablodaki Kayıt) | — | Cari Adı'na Kayıt Adı dolmaz (Fatma Şen; kişisi yoksa 'Çam Sok. 9') |

## 2. Maddeler
1–6 sıra: `dataset.mjs` `columnPlan` / `placeMissing` / `setColumnOrder` / `pinOrder` / `takeIncoming` · 7: `sources/columns`, `export.xlsx`, `tablo-verisi`, `tabColumnsOf`, kolon adları `shownColumns` · 8–10: `nameField`, `takeIncoming`, `moveNames` · 11: `__hofName` + `shownRow`, `layoutOf` · 12: `recordTitle`, `caseTitles`, Silinenler `recordNames` · 13: `analyzeColumns` `source` + `primaryColumns` · 14: `dT` 4. parametre · 15–23: `HOF.tabColumns` / `HOF.recordName`, `hof-colops`, `hof-columns`, `hof-grid` `layoutKey`, `hof-table` `newRecord`, `hof-insight`, `hof-plans`, `hof-workspace` `extractPhones`. Hepsi yapıldı.
Eklenen iç ayrıntılar: `view().columns[sekme].nameHidden` (ad sütunu × Sil ile kaldırılmışsa kutu ve ✎ çıkmaz); satırdaki `__hofBlank` (karttan BOŞALTILAN alan, hiç doldurulmamıştan ayrılır; Veri Sağlığı puanı bugünkü gibi kalır). İkisi de ekrana satır alanı olarak gitmez.

## 3. Kanıt
Ham çıktı `docs/kanit/2026-12-22/tablo-*`.
- Yeni test eski kodda (t254-taban, ayrı kopya; `tablo-eski-kirmizi`): 28 testin 23'ü KIRMIZI. Yeşil 5: H11, H12'nin 'kaynak satırı yok' yanı, H14, Veri Sağlığı koruması, H25 (bugünkü davranışı tutan testler). Nedenler: H1 ODA başta; H7 dosyanın sırası; H10 yalnız ODA kalıyor; H12 'SATICI' !== 'ALICI'; H15 boş ad ADI sütununu siliyor ('' !== 'Veli'); H16 200 !== 400; H24 +49 numarası 905…. Sıra ucunu kullanan H2, H3, H5, H6, H8, H9, H13'ün nedeni 'uç yok' (404): özellik yoktu, davranış farkını onlarda mutantlar gösterir. H20 ve H7-Sheets `columns` alanının yokluğuyla düşer.
- Yeni kodda 28/28, TZ=UTC ve TZ=Europe/Istanbul (`tablo-yeni-utc`, `tablo-yeni-ist`).
- Ekran senaryosu 51/51, iki TZ (`tablo-ekran`); önceki sürümün sütun genişliği ve sürükleme ön koşulu eklenince 54/54, TZ=UTC (`tablo-ekran-son-54.txt`). Aradaki iki koşu kırmızıydı: başlık bildirimin altında kaldığı için sürükleme olmuyordu, düzeltme yalnız senaryoda; eski kodda 3 geçti, 6 kaldı: KAT NO başa geçiyor, ⇄ Sırala yok, sonra düğme bulunamayıp duruyor.
- Değişen alan, iş emri bölüm 6 listesi: 619 testin 618'i yeşil; tek kırmızı yazim-duzeni ('Sütunların sırası' etiketi) düzeltildi. Sonraki tur (Europe/Istanbul; yazim-duzeni, yedekten geri yükleme testleri, rapor-tablodaki-kisiler-f1 dahil) 176/176. Kaynak tarayıcılar son kodda 78/78. 619'luk tur, son istemci düzeltmelerinden (kalem sınıfı, etiket, cari ön dolumu) ÖNCEKİ koddadır.
- e2e: run.mjs ilk koşuda KIRMIZI ('personel … kalem görmez': yeni ✎ başlık kalemi sayılıyordu) → kalem ayrı sınıfa alındı, ikinci koşu yeşil. senaryo-211 59/59, 213 64/64, 218 50/50, cari-243 70, form-izolasyon-243 188, hepsi yeşil; bu beşi de kalem düzeltmesinden ÖNCE başladı, son kodda yinelenmedi.
- Hız (100.000 satır + 503 kayıt, sırayla ikişer koşu; makine yüklüydü, yük 3,8–4,6: ölçüm GEÇERSİZ sayılır, yalnız saniye düzeyinde fark olmadığını gösterir): ekran yanıtı önce 235–383 ms, sonra 258–386 ms; yeniden yükleme önce 992 / 1116, sonra 1172 / 1050 ms.
- Ekran görüntülerine bakıldı: 01–07. Uzun adda görünmeyen kalem başlığın altına boş satır açıyordu, düzeltildi.

## 4. Mutantlar (ayrı kopya; 10 / 10 yakalandı)
| Mutant | Düşen |
|---|---|
| M1 kayıt yöneticinin sırasıyla verilir | H2, H13, H15 |
| M2 kişi puanı bütün satırlardan | H12, H13 |
| M3 yüklemede sıra saklanmaz | H7 |
| M4 `expected` denetlenmez | H3 |
| M5 ad düzeltmesi benzer adlı sütuna gider | H15 |
| M6 doldurulan boş hücre 'var' sayılır | Veri Sağlığı testi |
| M7 '+500 …' istisnası yok | H25 |
| M8 tabloda olmayan sütunun yeri unutulur | H6 |
| M9 `writeLayout` yalnız sıra / ad taşıyan sekmeyi siler | 10 test |
| M10 ad KAYIT ADI'na taşınmaz | H19 |

## 5. DERS 59 — hangi yanlış kod geçerdi?
| Yanlış yol | Ayıran veri |
|---|---|
| satırların anahtar sırasına dönen | yalnız ODA'sı dolu kayıt (ODA ortada) |
| yöneticinin sırasını çözümlemeye veren | SATICI başa alınır, sonra o sırayla dolu kayıt |
| yalnız sırayı düzelten, tekilliği bütün satırlardan alan | ALICI'yı tekrar eden ikinci dolu kayıt |
| yeni sütunu sona atan | CEPHE dosyada TARİH'in sağında, KAT başta |
| başlığı dizilmiş listeden seçen | 'KAT NO' başa alınır, başlık ADRES'te kalır |
| `00`'ı her noktadan sonra atlayan | 'Tel:0049 …' ile '1.250,00 0500 …' birlikte |

## 6. KOMŞU LİSTESİ (koşulmadı, ana oturum / CI)
- `test/` içinde görünüm, kayıt, düzeltme, yükleme, çözümleme, Silinenler, Excel ya da 'Tablo Verisi' ucunu kullananlar: `git grep -lE "sheets\.getRows|dataset/(stage|commit|sync)|workspace/records|workspace/overrides|/insight|admin/trash|export\.xlsx|tablo-verisi" -- test ':!test/bagimsiz' ':!test/e2e'`.
- e2e (`hof-toolbar-new`, kart, cari seçici, sütun çubuğu): run, senaryo-212, 213, 218, banka-210, banka-210b, cari-243, defter-243, form-izolasyon-243, iz5-230, tablodan-aktar, uiux-244-ux9-ux10, e2e-not-yaris.

## 7. SORULMALI / KARAR
- KULLANICIYA SORULMALI: yok. BAŞ MİMAR KARARI GEREKİYOR: yok. ALAN DIŞI: yok.
- İŞ EMRİ EKSİK (yorumla kapatıldı, değerlendirilsin): (a) numarada `+` / `00`'dan sonra en çok iki boşluk ya da '(' kabul edilir ('+ 49 …', '00 49 …'), yoksa yanlış kişiye 905… çıkıyordu; (b) tamamlanmış yurt dışı numaradan sonra boşluklu tire yeni numara sayılır; (c) '⚠ İşaretlenen hatalar'da çubuk bütünüyle çıkmaz.

## 8. BİLİNEN SINIRLAR
- Dosya no'su ve kişisi olmayan tabloda, dosyaya yeni SÜTUN eklenerek yapılan yüklemede karttan yazılmış bilgi (ad dahil) satırla eşleşmez; program yüklemeden önce 'düzeltmesi bu yüklemeyle eşleşmedi' diye sorar. Eski sürümde de aynı (iki kopyada ölçüldü).
- METRE → METREKARE eşlemesi en az üç ayrı değer ister (`schema-map.mjs`); iki satırlık tabloda yeni sütun sayılır.
- Excel'de birebir 'Kayıt Adı' başlığı nerede olursa olsun, dizilmemiş sekmede sonda görünür (iş emri madde 2).
- Aynı satırda yalnız boşlukla ayrılmış iki numara tek numara sanılabilir (iş emri bölüm 9).

## 9. SONRAKİ SÜRÜME
- `migrateSchema` elle eklenen kaydın saklı değerlerindeki sütun adını değiştirmiyor (eski davranış).
- Veri Sağlığı yurt dışı telefonu 'geçersiz telefon' sayıyor (ekran görüntüsünde Lale Sok. satırı; eski davranış).
- '+ Ekle' ile elle 'Kayıt Adı' adında sütun açılırsa ad oraya yazılır ama çözümleme o sütunu görür.

## 10. DENENMEYEN / DOĞRULANMADI
- Tam `npm test`, e2e yığını, komşu taraması, Windows, kilitli hız ölçümü, mutabakat (ana oturum / CI).
- H26'nın 'cari kartı düğmesi' ekrandan basılmadı: aynı `extractPhones`'u çağırdığı koddan okundu (hof-accounts.js 546).
- Ekranda: Sheets bağlıyken düğmenin 'Sheets'teki Sıraya Dön' adı, '⚠ İşaretlenen hatalar' sekmesi, serbest sayfa, dokunmatik görünüm.
- Eski sürümün gerçek veri klasörüyle açılış (göç yok; ayar alanları isteğe bağlı).

## 11. CI LİSTESİNE EKLENECEK
- `test/e2e/senaryo-sutun-sirasi-254.mjs` — 55 sn. (`test/sutun-sirasi-kayit-adi-254.test.mjs` `npm test` içinde, 14 sn.)
