# MI-1 (sütun sırası) + MI-3 (kaydın adı) — TASARIM NOTU (2.5.4 hazırlığı, 22.12.2026)

Kod: `/root/destek-ortam/ana-yk/son3` (HEAD 1b62dd023). Bu notun dayandığı altı ana dosya v2.5.2 ile bayt bayt aynı (dataset.mjs, app paketi, insight/columns.mjs,
workspace.mjs, hof-insight.js, hof-table.js; `cmp`). Betikler ve çıktılar bu klasörde: `<ad>.mjs` → `<ad>.out`; koşucu `kos.sh`. Kısaltma: S/ = server/, C/ = client/assets/.

## 1. BUGÜN NASIL ÇALIŞIYOR

### 1.0 ÖNCE BU: müşterinin tablosu hangi tür? (girdiyle çelişki)
- Girdi "serbest sayfa" diyor; MI-3 görüntüsü buna UYMUYOR. 'Portföy · Kayıt 1' üst satırını program yalnız VERİ SEKMESİNDE (Excel / Sheets / Yeni Kayıt) yazar (C/hof-insight.js:269); serbest
  sayfada üst satır 'SERBEST · 1. SATIR', başlık satırın ilk metin değeridir (C/hof-insight.js:255–259; koştum: ekran-bugun.mjs → "ÜST: SERBEST · 1. SATIR | BAŞLIK: DAİRE").
- Serbest sayfada 'Yeni Kayıt' düğmesi HİÇ görünmez (koştum: ekran-bugun → düğme 8 sn'de bulunamadı; resim/serbest-sayfa.png). Müşteri "portföye kayıt yaparken" diyor → veri sekmesi.
- Görüntüden ayırt etme: serbest sayfada başlıkların üstünde A, B, C harfleri, solda satır numarası ve 'SERBEST SAYFA' etiketi vardır; veri sekmesinde yoktur (resim/ iki görüntü).
  MI-1 görüntüsünü ben görmedim (DOĞRULANMADI); ana oturum bu ölçüyle bakmalı. Aşağıdaki tasarım iki türü de kapsar.

### 1.1 Dört tablo türü (koştum: turler.mjs, çıkış 0; asıl sıra TARİH | TİP | METRE | ODA | KAT)
| Tür | Sırayı kim belirliyor | Boş alanlı yeni kayıt (yalnız ODA) | Sonradan TARİH yazma | Başka sıralı kaynak | Bütün satırlar silinince |
|---|---|---|---|---|---|
| Excel | satırların anahtar sırası, elle eklenen kayıt EN ÖNDE | BOZULUR: ODA başa | düzelmez | 'Yerine Koy' ve 'Devamı Olarak Ekle' BOZAR (ana oturumun sutun-diger.out d, e) | sütun KAYBOLUR: yalnız ODA, TARİH kalır (form da) |
| Google Sheets | aynı | BOZULUR (yalnız KAT → KAT başa) | aynı kod yolu; ayrıca koşulmadı | Sheets'te sütun taşınınca eşitleme sırayı değiştirir | koşulmadı (aynı kod) |
| Serbest (elle açılmış) | sayfanın kendi başlık listesi (`columns_json`) | BOZULMAZ | BOZULMAZ | kaynağı yok | başlıklar kalır (S/lib/free-sheets.mjs:62; koşulmadı) |
| Serbest (Excel'den) | aynı | BOZULMAZ | koşulmadı (aynı kod) | yeniden alınca YENİ sayfa açılır ('SATILIK (2)'), eskisi değişmez | aynı |
| Yalnız elle girilmiş ('Veriyi Kaldır' sonrası) | kayıtlar, EN YENİ önce | BOZULUR | — | — | — (sekme adı da kaybolur, satır sekmesiz) |

- Kök: `view()` elle eklenenleri `created_at DESC` ile içe alınanların önüne koyar (S/lib/dataset.mjs:498–506, 532), kayıt yalnız dolu alanı saklar (S/routes/workspace.mjs:136–141), ekran sütunu
  anahtarların ilk görülüş sırasından kurar (app paketi `dT`, C/app-b419c601a3.js:222).
- SERBEST SAYFADA PROGRAM SIRAYI BOZMAZ, KİŞİ BOZABİLİR: PERSONEL rolü başa kolon ekledi (200), başlığın adını değiştirdi (200), iki kolonun içeriğini yer değiştirdi (200), 'Geri Al' yaptı
  (200); yalnız DOLU kolon silmek 403 (turler.out 3a; yetkiler S/routes/free.mjs:65, 72, 77, 83, 110). Müşterinin "biri oynuyormuş" sözü bu türde kelimesi kelimesine doğru olabilir.
- Veri sekmesinde personel '+ Ekle / × Sil' çubuğunu ve ad kalemini görmez, sunucu da 403 verir (ekran-bugun.out son satır; sira-cozumleme.out C).

### 1.2 Sırayı okuyanlar — bugün TEK YER DEĞİL
| Okuyan | Nereden | Bozuk sırayı görür mü |
|---|---|---|
| Ekrandaki tablo, CSV, tarayıcıdan yazdırma | app paketi `dT` (CSV aynı `w.columns`; yazdırmanın ayrı kodu yok, C/hof-ui.css:5807 yalnız kaydırma çubuğunu gizler) | evet |
| Detay kartı, 'Düzenle' penceresi | aynı `w.columns`; pencere karttaki kutulardan (C/hof-table.js:250–266) | evet |
| Yeni Kayıt formu | S/routes/workspace.mjs:774–785 (elle eklenenleri sona alır) | yalnız kaynak değişince ya da satırlar silinince |
| Excel'e Aktar | S/routes/workspace.mjs:814 `columnOrder(sheet.rows)` | evet (koddan; koşusu 2.5'te) |
| Raporlar → 'Tablo Verisi' (ekran / PDF / Excel) | S/routes/report-center.mjs:3152–3156 kendi döngüsü | evet (koddan) — GİRDİDE YOKTU |
| Kolon Adlarını Değiştir penceresi | C/hof-columns.js:72–88 kendi döngüsü | evet |
| + Ekle / × Sil / geri getir | `tabColumnsOf` S/routes/workspace.mjs:212; yer `added[].after` ile (S/lib/dataset.mjs:230–265). Silinen sütun geri gelince ESKİ yerine döner (koştum: sira-cozumleme D) | — |
| Elle genişlik | `hof.colw`, anahtarı BAŞLIKLARIN SIRALI LİSTESİ (C/hof-grid.js:36) | SIRA DEĞİŞİNCE ELLE GENİŞLİK KAYBOLUR (koştum: EMLAK TİPİ 294 px → 94 px) |
| Arama | satırın bütün değerleri (app `hofTextOf`; C/hof-search.js) | sıradan bağımsız |
| Mobil | tablo kayıtları mobilde YOK (client/mobil ve S/lib/mobile*.mjs'te dataset / records okuması bulunamadı) | — |
| Karttaki WhatsApp | karttaki İLK cep numarası (C/hof-workspace.js:333–339) | sıra değişirse başka numara seçilebilir → MI-2'ye not |

### 1.3 EN BÜYÜK TUZAK: çözümleme de satırın anahtar sırasını okuyor
- Kişi sütununda eşitlik olursa SOLDAKİ kazanır (S/lib/insight/columns.mjs `best`: `value > top`). Koştum (sira-cozumleme A): ALICI + SATICI sütunlu tabloda kişi sütunu ALICI; yalnız SATICI + TUTAR
  yazılmış BİR kayıt eklenince kişi sütunu SATICI oldu. Yani bugün boş alanlı bir kayıt, raporun ve kart başlığının kişisini değiştirebiliyor (önceden var olan hata; bkz. 5, S5).
- Sıraya bakan öbür kararlar: Vade Takip'te 'plaka mı kişi mi önde' (S/lib/insight/dues.mjs:666), Veri Sağlığı'nda kaymış satır (komşu sütunlar; quality.mjs `brokenRowReason`), istemcide cari ön
  dolumundaki ad ve telefon (C/hof-plans.js:157–200). SONUÇ: yöneticinin dizdiği sıra çözümlemeye verilirse kişi sütunu değişebilir; verilmemeli.

### 1.4 Kaydın adı bugün
- Başlık: kişi sütunu doluysa o (C/hof-insight.js:243–270; `insight.primary.person` BÜTÜN sekmelerden tek sütun); boşsa paketin kuralı: adında 'id / no / ad / kod / isim …' geçen İLK sütun ('ADRES' içindeki
  'ad'), o da boşsa 'Kayıt N' (app `dT` → `identityColumn`). Koştum: 'Örnek Sahip Bir' / 'Gül Sokak 3' / 'Kayıt 1'.
- KARTTAKİ KALEM bugün kaydın adını DEĞİL, sütunun görünen adını değiştirir ('Kolon Adlarını Değiştir'; yalnız yönetici, C/hof-columns.js:45). Değer ✎ / 'Düzenle' ile yazılır (records.edit). Başlığın yanında kalem yok.
- Sıradan bir 'Kayıt Adı' sütunu eklenirse (koştum: ad-sutunu.mjs; 20 kayıt, 3'üne ad): **KARARA AYKIRI değişiyor** —
  | Tablo | Kişi sütunu | Veri Sağlığı | Vade Takip |
  |---|---|---|---|
  | Mülk Sahibi / Ad Soyad dolu | aynı | puan aynı 100, denetlenen 80 → 76 | aynı |
  | kişi sütunu olmayan emlak | yok → 'Kayıt Adı' | 100 → 82, '17 kayıt boş' bulgusu | 20 → 19 kalem |
  | araç (Plaka, Şoför) | ŞOFÖR → 'Kayıt Adı' | 100 → 55 | 20 → 19; şoför adı kaybolur |
  20 → 19'un nedeni: 'Toplam Yapı Dükkanı' adı satırı TOPLAM SATIRI saydırıyor (S/lib/insight/cells.mjs:121 `isTotalRow`). Ad serbest metin olduğundan bu gerçek bir tuzak.
- Kaydın sekmesi (`placeRecord`) yalnız içe alınan satırların sütunlarına bakar (S/lib/dataset.mjs:159–199) → değişmez (koddan). Kayıt kimliği içe alınan satırdan ve ESAS / DOSYA NO'dan
  (workspace.mjs:146–149) → değişmez (koddan).
- YETKİ: personel düzeltme yoluyla olmayan bir alana yazabiliyor (200) ve Yeni Kayıt'ta olmayan bir sütun gönderebiliyor (200); '+ Ekle' ona 403 (sira-cozumleme C). İlk adı yazmasına sunucuda engel yok.
- Excel'de KAYIT ADI varsa: '+ Ekle Kayıt Adı' 409; 'Kayıt Adı' alanına yazılan düzeltme KENDİLİĞİNDEN 'KAYIT ADI' sütununa düşer (`applyPatch`, S/lib/sources.mjs:46; koştum B).
- Excel yeniden yüklenince karttan yazılan ad: düzeltme olduğu için bağ kuralına girer. Dosya No'suz ve kişisi olmayan satırda bir hücre değişmişse eşleşmez; program ADIYLA söyler ve onay ister
  (409 'bonds-unmatched'), onaylanırsa o ad görünmez, öbürleri durur (koştum C: 'AD 0' gitti, 'AD 1', 'AD 2' kaldı).
- ADIN SAKLANDIĞI / HESAPLANDIĞI YERLER: bkz. 3.2.
