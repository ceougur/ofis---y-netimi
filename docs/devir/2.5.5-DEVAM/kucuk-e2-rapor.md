# 2.5.5 `kucuk-e2` — rapor

ANA YANIT HAZIR: 0856c9717 — F1, F4, F2, F3, F6, F7, F5 (yalnız test) bitti. Kanıt koşuları 181d9c594 üzerinde (kod aynı; yalnız rapor eklendi). Kanıt commit'i a6ab9a868.

## Değişen gözlenebilir davranış (önce → sonra)
- F1 Yönetim › Kullanıcılar › Yetkiler: eski ekranın `remove` = [bank.statement, bank.reconcile] yazdığı Muhasebe kullanıcısı, panel dokunulmadan kaydedilince 39 → 41 yetki oluyordu; artık 39 → 39, POS onay ucu 403 kalır. Listedeki hap '−2' → '−1'; panel özeti 'Rolün varsayılan yetkileri' → 'Rolden farklı: 1 kaldırıldı'. Banka ve POS grubunda yeni kutu: 'POS Geçişini Onaylama' (kişi ve rol pencerelerinde). Göçle üç yetki eklenmiş kişide hap '+3' → '+2'.
- F1 kaydetme bildirimi de ('… (0 eklendi, 1 kaldırıldı)') yalnız kutusu olanları sayar. İş emri yalnız hapı yazıyordu; panel '1' derken bildirim '2' demesin diye aynı sayaç kullanıldı.
- F1 Banka › POS › Onay Bekleyen: 'Onay için Mutabakat Yapma yetkisi gerekir.' → 'Onay için POS Geçişini Onaylama yetkisi gerekir.'
- F2 'Şirket Bakımda' › Nereye: 001'in sayfasında 002 bakımdaysa `?sirket=sirket-001#devir` → `?sirket=<002>#devir` (Yönetim ve ana sayfa).
- F3 Dönem Kilidi penceresi: 'Bitir, kilidi yeniden 15.12.2026 gününe alır.' → 'Bitir, kilidi kendisi geri alır.'; Bitir onayında da aynı.
- F4 Görevler: iki çalışma sayfası varken Dosya No'lu görevde 'Kayda Git' yok, yalnız '2026/12' yazar. Tek sayfada ve Dosya No'suz kayıtta düğme var.
- F6 '+39 (0)6 1234 5678': 39612345678 → 390612345678 (kart, pencere, 'Kime?' kutusu, sunucu).
- F7 'Gecikmiş Borç', gecikme yok: 'Sayın X, Güncel borcunuz' → 'Sayın X, güncel borcunuz'. Gecikme varken aynen 'Güncel'.

## Madde tablosu
| Madde | Kod | Test | Durum |
|---|---|---|---|
| F1 | admin.js grantsFrom, shownDiff; permissions.mjs; hof-bank-pos.js | kucuk-255 'F1'; senaryo-kucuk-255 F1; dokunmadan-genel yeni satır | bitti |
| F2 | hof-devir.js nereyeGit, data-devir-sirket | senaryo F2 (001 ve 002 Yönetim'i, 001 ana sayfası) | bitti; hof-boot.js'e dokunulmadı |
| F3 | hof-devir.js iki cümle | senaryo F3; msux-253 üç beklenti | bitti |
| F4 | hof-workspace.js taskRecord, hasSinglePage | senaryo F4 | bitti |
| F5 | yok (paket yaması hazırdı) | senaryo F5 | bitti |
| F6 | üç okuyucu | kucuk-255 E5 tablosu; numara-kurali-254 | bitti |
| F7 | hof-whatsapp.js render | kucuk-255 W1; senaryo W1 | bitti |

## Koşular (ham çıktı docs/kanit/2026-12-24/kucuk-e2-*)
| Koşu | Sonuç |
|---|---|
| §7 birim listesi (14 dosya), TZ=UTC ve TZ=Europe/Istanbul | 141/141 ve 141/141, çıkış 0 |
| senaryo-kucuk-255, TZ=Istanbul ve UTC | 102/102 ve 102/102, çıkış 0 |
| senaryo-msux-253 · senaryo-dokunmadan-genel · senaryo-devir-254 | 24/24 · 366/366 · 25/25, çıkış 0 |
| Eski kod (a92a40d50): senaryo F1–F5, W1 | 20 başarısız, beklenen nedenlerle |
| Eski kod: kucuk-255 + numara-kurali-254 | 4 başarısız: F1 katalog, F6 iki test (39612345678), F7 |
| Eski kod: dokunmadan-genel, yetki adımı | 1 başarısız: grants_json.remove iki yetki → null |

Eski kodda nedenler: F1-1 'etkin 39 → 41, onay ucu 404 (403 değil)'; F1-2 '−2', kutu yok; F1-3 remove []; F2-1 '?sirket=sirket-001'; F3 'yeniden 15.12.2026 gününe'; F4-2, F4-3 ve F4-4 düğme çiziliyor; F5-1 kayıtlı not 'kapatıldı'. İş emrinin yeşil beklediği F1-6 ve F4-4 eski kodda da kırmızı: F1-6'da kutu yok (rolün yetkileri aynı kalıyor), F4-4'te düğme listeye bakılmadan çiziliyor. F2 adımı eski kodda ilk hücrede durdu; F2-2 eski kodda görülmedi.

## DERS 59
| Test | Beklenen | Ayırt ettiği yanlış yol |
|---|---|---|
| F1-1 | remove iki yetki, 39 yetki | yalnız add'i taşıyan (41) |
| F1-2 | hap −1 | bütün listeyi sayan (−2) |
| F1-3 | remove [bank.statement] | gizli olanı da silen ([]) |
| F1-4 | fark yok | gizliyi rolden türeten ([bank.statement]) |
| F2-1 | ?sirket=<002> | sayfanın şirketi; 002'nin kendi Yönetim'i ayırt etmez |
| F3-1 | kilit 15.12.2026 | günü yazan; kilit 31.12 olsaydı cümle doğru görünürdü |
| F4-2 / F4-3 / F4-4 | yok / var / yok | hep çizen / bütün düğmeleri kaldıran / okunamayan listeyi 'tek' sayan |
| F5-1 | 'Not A' | yalnız kaydı olmayan notu koruyan ('kapatıldı') |
| F6 | 390612345678 ve 4915123456789 | 39'da da atlayan ve hiç atlamayan |
| F7 | 'güncel' ve 'Güncel' | hep küçülten |

## Mutantlar (iki kopyada, yedisi de yakalandı)
| Mutant | Yakalayan |
|---|---|
| Gizli yetkinin çıkarılmışı kayıttan değil rolden | E19, F1-4 |
| Okunamayan sayfa listesi 'tek' sayılır | F4-4 |
| İtalya kuralı kart okuyucusunda yok | kucuk-255, numara-kurali-254 |
| Hap bütün listeden sayar | F1-2, F1-3 |
| İki sayfada bütün düğmeler kalkar | F4-3 |
| Yönetim'de hep sayfanın şirketi | F2-1 |
| Gecikme varken de küçük harf | W1 |

## KOMŞU LİSTESİ (§7 dışında; git grep, koşulmadı)
- Yetki kataloğu: banka-210-goc, banka-210-raporlar, banka-rapor-243, defter-243-vergi, mobil-ozet-247, mutabakat-213, raporlar-224, vade-takip-kaynak-yetki-210, permissions; ekran: banka-210-ekran-aciklama-yetki, senaryo-210, senaryo-dokunmadan-fatura, uiux-244-ux9-ux10, senaryo-pos-220.
- Görevler: workspace, sessions, names, kayit-bag-31e; ekran: senaryo-225, senaryo-ekran-254, senaryo-iz5-230, senaryo-raporlar, ui-ux-217, form-izolasyon-b4-yaris.
- Nereye ve oturum kilidi: devir-d5-saf, devir-d5t2-saf, devir-d2-bakim-250; ekran: senaryo-d5-devir-252, senaryo-d5t2-yenile, senaryo-d5t2-v251, senaryo-d5t3-001, senaryo-d5t3-v251, senaryo-d5t3-bekleme, senaryo-kilit-bekleme-254, senaryo-son-mm1.
- Numara ve WhatsApp: whatsapp-213, sutun-sirasi-kayit-adi-254, whatsapp-elle-alici-249, odeme-hatirlatma-254*; ekran: senaryo-is-akisi-248, senaryo-odeme-hatirlatma-254, senaryo-whatsapp-gonder-248.

## Ekran görüntüleri (bakıldı; masaüstü 1366 ve telefon 390)
docs/kanit/2026-12-24/kucuk-e2-*.png. Telefonda yetki paneli yatay kesiliyor, 'kaldırıldı' etiketi ekran dışında kalıyor; tablo bugün de böyle, bu pakette dokunulmadı.

## KULLANICIYA SORULMALI
Yok.

## BAŞ MİMAR KARARI GEREKİYOR
Yok.

## İŞ EMRİ EKSİK
- F2-1'in yolu ekranda birebir yok: iki şirket varken 'Yedek Al' önce 'Hangi Şirketler' penceresini açar, ret o pencerede yazı olarak çıkar; açık pencere varken 'Şirket Bakımda' hiç açılmaz (eskiden de böyle). Test gerçek düğme olarak Yedekler › Devir Yedekleri › Doğrula'yı, ayrıca aynı yedek isteğini doğrudan kullanır. Ret yazısındaki 'Gidilecek yer' tıklanmaz.
- F4: 'okunamazsa düğme çizilmez' ile '(i) programın kendi kodu' çakışıyor. (i) öne alındı: liste okunamazken Dosya No'suz kaydın düğmesi durur, Dosya No'lununki çizilmez.

## ALAN DIŞI
Yok. (test/kullanici-yetki-210.test.mjs'te yalnız yorum değişti.)

## SONRAKİ SÜRÜME
- 'Yetkiler 41 / 57' ve 'rolün verdiği 41 yetki' sayıları kutusu olmayan bank.statement'ı da sayıyor.
- Kişiye eklenmiş ya da çıkarılmış KUTULU yetki, rolü değişince rolle aynıysa ilk kaydetmede farktan düşer; etkin yetki değişmez.
- Öbür bilgisayarda yazılan not, kart yeniden açılana kadar kutuda görünmüyor (artık ezilmiyor).

## DENENMEYEN / DOĞRULANMADI
Tam npm test, tam e2e yığını, komşu listesi, kâhin, gerçek veri, hız, Windows, CI. F2'de Devri Geri Al ve devir takası sırasındaki bakım ayrıca denenmedi (yalnız Devri Yenile oturumu). F3'te Bitir'den sonraki 31.12.2026 kilidi bu senaryoda okunmadı (msux-oturum-kilidi-253 geçti). CI listesine eklenecek yeni dosya yok.

## Commit'ler
a42a9243d F1 · 43412c85f F4 · a19ffe007 F2 · 5e1502e1f F3 · b74d09257 F6 · 937f50656 F7 · 0856c9717 F5 (test) · 181d9c594 taslak · a6ab9a868 kanıt. Yedek dalı: claude/ajan-255-kucuk-e2.
