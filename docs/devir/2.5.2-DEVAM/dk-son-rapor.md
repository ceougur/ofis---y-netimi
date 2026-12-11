# 2.5.2 SON ADAY — TEK DAR KONTROL (dk-son)

SONUÇ: YÜKSEK yok; bir ORTA bulgu var — O-1: Aralık mahsubundan sonra Aralık'ın İndirilecek KDV'si AZALINCA devir durmuyor ve yeni yılda 60,00 TL eksik KDV ödenecek görünüyor, 191 alacak bakiyesi kapanmadan kalıyor (gerileme değil; S-DKD2-2 = A'nın eksik kolu, son adayın tek düzeltme turuna ya da kullanıcı sorusuna).
Devirsiz dosyanın sayıları denenen üç düzende t252-s7-oncesi ile birebir; K iade bağı, arşiv iadesi, POS iz bağı (Yenile × 2, Geri Al), şüpheli vade ve YAPIM → BİLİNEN taşıması bulgusuz.
Üç DÜŞÜK bulgu (D-1 aynı anahtarlı iadeler, D-2 KDV iletisinde eksik adım, B-1 sürücü sıra gevşemesi) BİLİNEN SINIR + 2.5.3.

Kapsam: `git diff t252-s7-d..t252-b2 -- . ':!docs'` (t252-b2 = 04fa11d18). Ağaç: ajanın kendi worktree'si (reset --hard t252-b2).
Başlangıç: 10.12.2026 ~23:55 UTC. Ortam: Yük 1,4 / 4 çekirdek, bellek kullanılabilir 14 GB, disk boş 16 GB.

SÜREN KOŞU: (yok)

## Bölümler

### (b) + (c) — arşivdeki faturaya iade (K × D) ve taslak → Kes iadesinin işareti — DENENDİ, BULGU YOK
Betik `docs/kanit/2026-12-10/dk-son/c-arsiv-iade.mjs`; çıktı `c-arsiv-iade-b2-UTC.json`, `c-arsiv-iade-b2-Europe-Istanbul.json` (iki TZ aynı).
Veri (ayırt edici): F1 01.11 1.200 açık vade 30.11; F2 10.12 1.200 açık vade 31.03.2027; Kasım + Aralık KDV mahsubu; 05.01.2027'de F2'ye 600 iade.
Dört yol: devirsiz + Dönem Kilidi 31.12 (doğrudan Kes), devirsiz + kilit (Taslak → Kes), devirli (devrin kilidi), devirli (kullanıcı kilidi 31.12 devirden önce + devir).
Dördünde AYNI: Açık Faturalar F1 1.200 (31–60 Gün) / F2 Kalan 600 (Vadesi Gelmemiş); Açık Alacak 1.800; kart bakiye 1.800 / gecikmiş 1.200; Genel Bakış 1.800 / 1.200;
Alacak Yaşlandırma 600 + 1.200 = 1.800; Mutabakat kırmızısı yok. İşaret: devirsiz iki yolda lockAwareReturn = true (Taslak → Kes de işaretli); devirli arşiv iadesinde null (işaretsiz — K'nin yeni satırıyla kural dışı;
devirli dosyada K'deki kalan zaten devir kalemine gömülü olduğundan sayı aynı çıktı).

### (j) — birleşik turun 5 yeni + 3 değişen testi ESKİ kodda (t252-s7-d) — DENENDİ
Betik `docs/kanit/2026-12-10/dk-son/j-eski.sh` (eski kopya /root/destek-ortam/dk-son/eski = worktree t252-s7-d; testler t252-b2'den kopyalandı; TZ İstanbul). Sonuç (# tests / fail; `j-eski-sayilar.txt`):
eiv-pos-bag 13 / 9 (neden 'Devir Denetimi Tutmadı … Fatura kapama bağı' — beklenen); kdv-olgu 4 / 3 ('durdurur []' — beklenen; 'temiz' kolu yeşil); ktaiade 5 / 3; ktb-supheli 6 / 4; devir-ktaiade-c-iade-kalemi 3 / 2;
devir-ktb-tur11-kabul 8 / 2; kta2-d81-iade-bag 18 / 3 (S-KTA2-1 = B kolları); pos-iptal 5 / 0 — testin başlığı 'kod değişmedi → tabanda da yeşil (gerileme bekçisi)' diyor, beklenen.
Silinen devir-ktb-kilit-cari + fixtures/ktb-kilit-cari-olcum: yalnız kaldırılan 'party:accounts-at-lock' denetimini ve onun donmuş SQL toplamının eşdeğerliğini sınıyordu; 'partyAtLock' / 'accounts-at-lock' kaynakta başka yerde anılmıyor (tarama boş). Ham: /root/destek-ortam/dk-son/j/*.tap.

### (g) — şüpheli devir satırının vadesi borç sırasının okuyucularında — DENENDİ, PARA FARKI YOK
Betik `docs/kanit/2026-12-10/dk-son/g-supheli-vade.mjs`; çıktı `g-supheli-vade-b2-UTC.json`, `g-supheli-vade-b2-Europe-Istanbul.json`. Dört cari (faturasız 600 / faturalı 600 / iki kalem 1.500 / ayırt edici: Borç Yaz 20.12 vadesi 15.02.2027, şüpheli 400),
iki okuma günü (05.01 ve 20.02.2027), devirsiz + kilit 31.12 ↔ devirli (borc-alacak). Kart bakiye / gecikmiş, Vade Takip, Nakit Akış Projeksiyonu (gecikmiş dahil), Alacak Yaşlandırma Toplam / Toplam Gecikmiş / Şüpheli: devirli = devirsiz (iki gün, iki TZ;
ör. 20.02'de S4 gecikmiş 600 iki yanda). Tek fark Takvim'de S2'nin kalan 400'ü: devirsizde 'fatura' kalemi, devirlide 'cari' kalemi — gün (20.11) ve tutar aynı (bilinen B5 / D5 sınırı: faturanın şüpheli payı devirde faturasız satırda).
Ödeme Hatırlatma alıcılarının alanlarını betik yanlış adla okudu (NaN) → o okuyucu DOĞRULANMADI (kart gecikmişi eşit).

### (h) — muhasebe sürücüsü bakımı 8 — DENENDİ, BİR DÜŞÜK BULGU (B-1)
B-1 (DÜŞÜK — yalnız test aracı; program sayısını değiştirmez): `test/bagimsiz/muhasebe-surucu/gerileme.py` farklar() (satır ~50: `if not SIRALI and a != b and len(a) == len(b) and sorted(...) == sorted(...)`) aynı öğelerin
BAŞKA SIRAYLA geldiği HER diziyi 'yalnız sıra' sayıp BİREBİR'e katıyor — konumlu (sütunlu) satır dizileri dahil. Betik: iki sentetik program.json (eski: Yaşlandırma satırı ["Cari A","600,00","1.200,00"], kart gecikmiş [300, 0];
yeni: sütunlar yer değiştirmiş ["Cari A","1.200,00","600,00"], [0, 300]) → `gerileme.py` çıktısı 'program çıktısı BİREBİR 1, FARKLI 0 … yalnız sıra (2 dizi; FARK sayılmadı)', # fail 0, çıkış 0
(`docs/kanit/2026-12-10/dk-son/h-gerileme-sira.txt`). Programın rapor okumaları (program.mjs satır ~1511 `rows: r.data?.rows`) konumlu satır dizileridir → iki dilimin tutarını yer değiştiren bir program gerilemesi bu denetimde görünmezdi
(yalnız 'yalnız sıra' özet satırında). Eski kod: t252-s7-d'deki gerileme.py katı karşılaştırmaydı (gevşeme bu bakımda geldi). Kök neden: çoklu küme karşılaştırması skaler öğeli dizilere de uygulanıyor.
En küçük düzeltme: gevşemeyi yalnız öğeleri sözlük / dizi olan dizilere (satır listelerine) uygulamak, skaler öğeli dizide (bir satırın sütunları) katı kalmak. İş: BİLİNEN SINIR + 2.5.3 (sürücü bakımı); bu adayın gerileme çıktısında 'yalnız sıra' satırları
varsa ana oturum o dizileri elle okumalı (DOĞRULANMADI: bu adayın gerileme çıktısını okuma yetkim yok).
Sınıflama: siniflama.json'a 72 ÖLÇÜLEMEDİ (OLC-S12-V249-EXCEL 33, OLC-KALEMSIZ-IADE-3-ONDALIK 32, OLC-POS-IADE-ADIM 4, OLC-V249-AYNI-AD 2, OLC-S169 1), 17 P (P-S188 1 — birleşik tur D'nin KDV olgusuyla kapandı; P-S174A 16), 35 K, 2 R eklendi.
P-S174A (K'den sonra kilitsiz iade devir planının K resmine giriyor; toplam aynı, açılış dağılımı ve 01.03 taksitinin vadesi farklı) sınıflamada P olarak AÇIK duruyor — gizlenmemiş; iş listesi satır 552'de D 'açılış dağılımı → 2.5.3' dedi. Son durumdaki gecikmiş borcu
(01.03–01.04 arası) bu kontrolde ÖLÇMEDİM → DENENMEYEN. Izli'nin `kdv_sirayla_mahsup` için kâhinin tam koşusundaki redden karar alması yalnız o olay türüne sınırlı (gevşeme değil). Sürücünün devirden sonraki olayları uygulamaması bilinen (BM-SUR8-R (a)).

### (i) — koşucu eşlemesi ve YAPIM → BİLİNEN taşıması — DENENDİ, BULGU YOK
kos.mjs: `kart_tahsilat` adımında `yol` yoksa istek gövdesi anahtar sırasıyla AYNI (`method: "cash"`, posId / installments yok → aynı JSON); `yol: "pos"` method card + posId + installments 1, taksit hareketi `ids.kartHareket`'e (ids.hareket'e yazılmıyor).
`tahsilat_iade` önce cari hareketini, yoksa `plan_entries:<id>`'yi arar. Küçük not (DÜŞÜK, test aracı): Tablodan Aktar kartında `ids.kart[a.kayit]` yok → `kartHareket.cari` undefined → kartlı POS iadesinin ayrı kalemi aranmaz ('okunamadı' olur, sessiz geçmez).
BİLİNEN: 633 kayıt (622 `kural: "2.5.0"`, 4 `"2.4.4"`, 7 kuralsız); süzgeç `!e.kural || e.kural === KURAL` (kos.mjs 1536) → 2.5.0 kayıtları yalnız varsayılan kipte. t252-s7-d'nin YAPIM listesi (622) ile karşılaştırma: 616 kayıt BİLİNEN'de AYNI değerle,
değeri değişen 0; 6 YAPIM kaydı (d81 / d86 / d87 'k1:kart:KS:odenen / toplam' — KC-38 d81 kart gösterimi) KAPANDI (BİLİNEN'de yok — doğru); 6 YENİ BİLİNEN kaydı t252-s7-d'nin YAPIM'ında yoktu (d85 'k1:hareket:i1/i2:var' kâhin false / program true;
d88 / d89 'i1:kalan' kâhin 200,00 / program 'alan yok'; d92 'i2:var'; d93 'i2:kalan') — kaynak metinleri 'YAPIM listesinden taşındı' diyor (KC-39'un yeni senaryolarının farkları; kaynak metni yanıltıcı — DÜŞÜK, belge). Programın davranışı KS38-1 = A / KS38-2 = B / S-KC37-1 = B ile
(ayrı kalem var, Kalan alanı yok) uyumlu → kâhin tarafı. YAPIM-ASAMASI.json şimdi BOŞ (0 kayıt) → yayın kapısı (kanit.mjs yapimAsamasiGate) geçer. Okuma hatası kaydı BİLİNEN'de 0.

### (d) — KDV olgusu (S-DKD2-2 = A, YAYIN KAPISI) — DENENDİ, BİR ORTA BULGU (O-1)
O-1 (ORTA — KDV sayısı yanlışı; devirli ≠ devirsiz): Aralık mahsubundan SONRA Aralık'ın İndirilecek KDV'si AZALIRSA (Aralık alış faturası silinir / iptal edilir) devir DURMUYOR, azalan fark yeni yılda HİÇBİR mahsupla kapanmıyor.
Betik `docs/kanit/2026-12-10/dk-son/d-kdv-azalan.mjs`; çıktı `d-kdv-azalan-b2-Europe-Istanbul.json`, `d-kdv-azalan-b2-UTC.json` (iki TZ aynı), eski kod `d-kdv-azalan-s7d-Europe-Istanbul.json`.
Veri: Kasım satış 1.000 + 200 KDV ve mahsup; Aralık satış 500 + 100, alış 300 + 60 ve Aralık mahsubu (Hesaplanan 100 / İndirilecek 60 / ödenecek 40); 05.01.2027'de Aralık alışı silinir (durum 'cancelled' — İndirilecek 60 → 0);
yeni yılda 03.01 satış 200 + 40; 05.02.2027'de Ocak mahsubu.
- Ön izleme: durdurur [] (yalnız uyarır 'yeniden-baslatma', 'erken-devir') → devir TAMAM; vat_openings: 191 dönem 2026-12 −60,00; 360 −240,00.
- DEVİRSİZ eş (aynı veri + Dönem Kilidi 31.12): Ocak mahsubu Hesaplanan 40 / İndirilecek −60 (carriedIn −60, uyarı 'Önceki ayların mahsubundan sonra girilen, indirilecek KDV'yi azaltan kayıtlar …') → ÖDENECEK 100,00; Şubat sonu mizan 191 = 0, 360 = −340.
- DEVİRLİ: Ocak mahsubu Hesaplanan 40 / İndirilecek 0 → ÖDENECEK 40,00 (60,00 TL eksik); mizan 191 = −60,00 ALACAK bakiyesi yeni yılda kalıyor (kapanamaz), 360 = −280.
Kök neden: `server/lib/devir/preflight.mjs` kdvMahsupSonrasiAylar (satır 639–641) S4 kuralını ('İndirilecek'i AZALTAN fark bayat sayılmaz, sonraki mahsuba düşer') devirde de uyguluyor: `if (now.out === outMinor && !(input > inMinor)) continue;` — AZALAN İndirilecek durdurmuyor;
ama devredilen yılın son mahsubundan sonraki azalış yeni yılda düşeceği bir mahsup bulamıyor (yeni yıl dosyasının ay tablosu devir KDV açılışını dönemi yeni yılın ayından küçükse atlıyor — plan-reader.mjs 675 / routes/tax.mjs aynı kural).
Plan metni (S-DKD2-2 = A, 'mahsuptan SONRA değişmiş ayı da devri DURDURUR … fark yeni yıla geçerse hiçbir mahsupla kapanamaz') bu durumu kapsıyor; program yalnız ARTAN tarafı yakalıyor.
Eski kod: t252-s7-d'de AYNI sayılar (olgu hiç üretilmiyordu; artan durum da durmuyordu) → bu turun GERİLEMESİ DEĞİL, S-DKD2-2 = A'nın EKSİK kolu. v2.5.1 / t252-s7-oncesi: ölçülmedi (devir bu kolda aynı yoldan geçiyor; ölçülmedi diye yazıldı).
'kurus' kolu: mahsuptan sonra 0,01 TL KDV'li satış → DURDURUR, ileti 'Hesaplanan KDV 100,00 TL iken 100,01 TL oldu (0,01 TL arttı)' (eşik doğru; eski kodda durmuyordu).
En küçük düzeltme (öneri): kdvMahsupSonrasiAylar'da devredilen yılın (K yılının) aylarında İndirilecek'in AZALMASINI da 'değişti' saymak (`input !== inMinor`; ileti zaten 'azaldı' yazıyor — changeText) — ya da daha dar:
devredilen yılın SON etkin mahsubundan sonra taşınacak azalış (S4 taşıması) ≠ 0 ise durdurmak. İş: son adayın TEK düzeltme turu (YAYIN KAPISI maddesinin kolu). KULLANICIYA SORULMALI mı: S-DKD2-2 = A'nın metni 'değişmiş ay' diyor (yön ayırmıyor) → ana oturum
'karar metni kapsıyor' derse soru gerekmez; ayrı kural sayarsa (ders 43): A — azalan İndirilecek de devri durdurur (öneri; Geri Al + yeniden mahsup ile kapanır), B — devir azalışı yeni yılın ilk mahsubuna taşır (devirsiz gibi; yeni kod: devir KDV açılışının dönemi yeni yıl tablosunda okunur),
C — uç durum böyle kalsın (BİLİNEN SINIR; 191 alacak bakiyesi elle düzeltilir).

### (e) / (n) — (e)-iv POS iz bağı: Devri Yenile İKİ KEZ, Devri Geri Al → yeniden devir — DENENDİ, BULGU YOK
Betik `docs/kanit/2026-12-10/dk-son/e-pos-iz-yenile.mjs`; çıktı `e-pos-iz-yenile-b2-Europe-Istanbul.json`, `e-pos-iz-yenile-b2-UTC.json`. Veri: birlesik-d-eiv-pos-bag'in 'banka POS'u · kısmi (500)' düzeni.
A) devir → Yenile → Yenile: her adımda iz satırı bağı '', arşiv başvurusu TEK (kimliği yeni çalışma önekiyle, src satırı var — yetim 0), dosyada tek devir çalışması, Mutabakat yeşil; 08.01 POS iadesi 200 → 20.01: Açık Faturalar F2 300 / F1 100,
bakiye 600,00, gecikmiş 500,00, Mutabakat [] = testin elle yazılmış devirsiz beklentisi (BEKLENEN[500]).
B) devir → Geri Al (archive_refs 0, POS tahsilatı yeniden F1'e bağlı, Mutabakat yeşil) → YENİDEN devir (done; başvuru TEK, yeni çalışma) → aynı iade ve okuma = BEKLENEN[500]. İki TZ aynı.
DENENMEYEN (e): eski yedekten geri yükleme, iki şirket, düzeltmeli Yenile (arşivde değişiklikle), Devir Raporu POS bölümü, POS Mutabakatı ekranı.

### (f) — KTA-IADE: ayırt edilemeyen iade — DENENDİ, BİR DÜŞÜK BULGU (D-1)
Betik `docs/kanit/2026-12-10/dk-son/f-iade-ayirt.mjs`; çıktı `f-iade-ayirt-b2-Europe-Istanbul.json`. M1: aynı gün (06.12) iki peşin satış 240 → aynı gün (16.12) iki açık satıştan iade 120 + 120; M2: tek iade 120 (denetim); M3: iade 120, K'de açık satış 50 → 70 açık.
Devirsiz + kilit: Açık Faturalar dört 'Borç (Satıştan İade)' satırı (M1 120 + 120, M2 120, M3 Kalan 70), Açık Borç 430,00. Devirli (iki seçenek): M2 ve M3 ayrı kalem ('Devir: IAD… Satıştan İade (16.12.2026)', vade 16.12; M3 tutarı 70),
M1'in iki iadesi NET satırda → Açık Faturalar'da yok, Açık Borç 190,00. Kart bakiye / gecikmiş (M1 −240 / 0, M2 −120 / 0, M3 −70 / 0), Genel Bakış, Mutabakat: devirli = devirsiz.
D-1 (DÜŞÜK — rapor satırı / özet; bakiye, gecikmiş, defter aynı; uç durum: aynı cari, gün ve tutarda iki açık iade): `server/lib/devir/plan.mjs` returnDocOf (259–264) anahtar (cari, gün, tür, tutar) birden çok belgeye düşünce null → eskisi gibi net satır
(kodun yorumu bunu söylüyor). Eski kod t252-s7-d: devirlide açık satıştan iade HİÇ görünmüyordu (Açık Borç 0) → gerileme değil, kısmi iyileşme. M3'te 'Fatura Tutarı' devirli 70 / devirsiz 120 (devredilen tutar — bilinen §22 sınırı; Kalan aynı).
Öneri: BİLİNEN SINIR + 2.5.3 (aynı anahtarlı iadeleri sırayla eşlemek). Devirsiz dosyada rapor değişmedi (devirOpenInvoiceItems devir kalemi yokken [] döner; c ve f betiklerinde devirsiz satırlar beklenen).

### (a) — DEVİRSİZ dosya 2.5.1 / t252-s7-oncesi ile birebir mi — DENENDİ (üç düzende), BULGU YOK
Betik `docs/kanit/2026-12-10/dk-son/a-devirsiz-fark.sh` (c / f / g betiklerini eski kod kopyasında koşar; ROOT_KOD = `git worktree add --detach /root/destek-ortam/dk-son/oncesi t252-s7-oncesi` = 476cae1d2, TZ İstanbul);
çıktılar `c-arsiv-iade-oncesi-Europe-Istanbul.json`, `f-iade-ayirt-oncesi-Europe-Istanbul.json`, `g-supheli-vade-oncesi-Europe-Istanbul.json`, özet `a-oncesi-ozet.txt` (üçü çıkış 0).
Anahtar anahtar karşılaştırma (yalnız belge kimliği hariç):
- c devirsiz (Kes) ve devirsizTaslak (Taslak → Kes): Açık Faturalar satırları, Açık Alacak 1.800, Yaşlandırma satırı, kart 1.800 / 1.200, Genel Bakış, Mutabakat, iade işareti — oncesi = b2 AYNI.
- f devirsiz + kilit: dört iade satırı, Açık Borç 430,00, kart / Genel Bakış / Mutabakat — AYNI.
- g devirsiz 05.01 ve 20.02: dört kart, Takvim, Vade Takip, Nakit Akışı, Ödeme Hatırlatma, Yaşlandırma toplamı — AYNI. (g'nin DEVİRLİ kolu da sayıca AYNI; yalnız şüpheli devir satırının vadesi oncesi'de boş, b2'de asıl gün — beklenen değişiklik.)
- Devirli kollardaki farklar beklenen değişikliktir: f'de M2 / M3 iadesi artık ayrı kalem (oncesi Açık Borç 0, b2 190); c'nin devirli (arşiv faturasına iade) kolu oncesi'de betik hatasıyla durdu (arşiv faturasına iade yolu o kodda yok — K × D yeni).
v2.5.1 ile ayrıca KOŞULMADI (iki eski kopya sınırı: t252-s7-d + t252-s7-oncesi açık tutuldu); 2.5.1 gerçek koduyla kurulan veri için ana oturumun kta2-d81 koşusuna dayanılır → DENENMEYEN (l).
Kaynak okuması: K'nin returnBondGate satırı yalnız işaretli iadede (devirsiz 2.5.1 verisinde işaret yok → eski yol), D'nin değişiklikleri devirsiz dosyada çalışmaz (apply / plan / plan-reader / renew yalnız devir yolunda; preflight olgusu yalnız ön izlemede; report-center `returns: true` devirOpenInvoiceItems'a gider, devir kalemi yokken []). integrity.mjs'den silinen 'party:accounts-at-lock' denetimi devirsiz Mutabakat'tan da kalkar — ana oturum kararı (birleşik tur), denetim kaldırıldığı için hız iyileşir, sayı değişmez (Mutabakat bir denetim eksik çalışır — bilinçli).

### (k) — komşular — DENENDİ (kaynak taraması), BULGU YOK
`git grep` ile: returnBondGate tek çağıran (obligation-queue.mjs bondLockOf); devirOpenInvoiceItems çağıranları overview.mjs 210 / 388 ve report-center.mjs 2076 `returns`'süz — devirsiz eşleri de iadeyi göstermiyor (tutarlı), yalnız Açık Faturalar raporu `returns: true` alıyor;
posTraceBondsOf / posTraceBondsCut yalnız apply.mjs; renew.mjs iz bağı başvurusunu yeni çalışmaya taşıyor (e'de Yenile × 2 ile denendi); 'partyAtLock' / 'accounts-at-lock' kaynakta başka yerde yok (silinen test yalnız onu ve SQL eşdeğerliğini sınıyordu).
Komşu test koşusu (mutabakat / güvenilirlik — ders 60) ana oturum ve CI'de; burada yinelenmedi.

### (m) — DEVİR NEDEN DURDU dört alan (KDV olgusunun iletisi) — DENENDİ, BİR DÜŞÜK BULGU (D-2)
Betik `docs/kanit/2026-12-10/dk-son/m-kdv-ileti.mjs`; çıktı `m-kdv-ileti-b2-Europe-Istanbul.json`. Veri: Kasım ve Aralık mahsuplu, Dönem Kilidi 31.12; kilitli Kasım'a geç alış (İndirilecek 0 → 20).
İleti 'kdv-mahsup-sonrasi-degisti' dört alanlı ve Türkçe: neOldu 'Kasım 2026 KDV mahsubundan sonra … İndirilecek KDV 0,00 TL iken 20,00 TL oldu (20,00 TL arttı).'; neden açık; neYapmali beş adım (kilidi 31.10'a al, önce Aralık mahsubunu Geri Al, Kasım Geri Al, Kasım'ı yeniden mahsup et, Ön İzleme'yi yeniden başlat); nereye 'Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur'. İç kod / İngilizce yok.
Adımlar yazıldığı gibi uygulandı (beşi 200) → ön izleme İKİNCİ bir durdurma veriyor: 'kdv-mahsup-yapilmamis' (Aralık 2026 mahsubu yapılmamış — Hesaplanan 100,00, İndirilecek 0,00; açık iletiyle, iki yol önerir). Aralık da yeniden mahsup edilince durdurma yok (`sonra: []`).
D-2 (DÜŞÜK — ileti; sayı / defter etkisi yok, ikinci ileti kullanıcıyı doğru yere yönlendiriyor): ilk iletinin adım listesi Geri Al'dığı sonraki ayın (Aralık) yeniden mahsubunu söylemiyor. Öneri: neYapmali'ye 'sonra Aralık 2026'yı yeniden mahsup edin' adımı; BİLİNEN SINIR + 2.5.3.
Eski kod t252-s7-d'de bu ileti hiç üretilmiyordu (olgu yeni — (d)).

### AÇIK SORULAR (bulgu değil; programın bugünkü davranışı)
- S-BRLD-1 (açık alıştan iadenin Yaşlandırma dilimi): bu turda AYRICA ölçülmedi; ana oturumun sayıları (devirsiz 'Vadesi Gelmemiş 120', devirli '1–30 Gün 120', kart / bakiye / Açık Faturalar / defter aynı) koddan çelişki görülmedi — DENENMEYEN (kendi ölçümüm yok).
- S-BRLD-2 (şüpheli payı iki kaleme düşen cari): g betiğinin 'Şüpheli İki Kalem' carisi (1.000 20.08 + 1.000 20.11, şüpheli 1.500) — 05.01.2027'de Yaşlandırma toplamı 2.000 / gecikmiş 2.000 / Şüpheli 1.500 devirli = devirsiz (UTC + İstanbul); şüpheli devir satırının vadesi 2026-08-20 (en eski kalem — sorunun B seçeneği = programın bugünkü davranışı). Dilim dağılımı bu turda okunmadı.
- KS39-1 (kilit ileri-geri-ileri alındığında POS iadesi kalemi): bu turda ÖLÇÜLMEDİ — DENENMEYEN (ana oturumun B2 deneme 2 / d94 ölçümü kaynak).
- S-HIZ-BRL-1: (o) gereği hız koşulmadı.

## SONUÇ ÖZETİ (a)–(o)
(a) DENENDİ — c / f / g devirsiz kolları t252-s7-oncesi = t252-b2 (betik a-devirsiz-fark.sh); v2.5.1 ayrıca koşulmadı.
(b) DENENDİ — K iade bağı kilit kapısı: dört düzende Açık Faturalar / kart / Yaşlandırma / Mutabakat aynı; işaret devirsizde true, arşiv iadesinde null (c-arsiv-iade.mjs, iki TZ). Bulgu yok.
(c) DENENDİ — arşivdeki faturaya iade (K × D): devirli ve devirli + kullanıcı kilidi = devirsiz sayılar (c-arsiv-iade.mjs). Bulgu yok.
(d) DENENDİ — O-1 ORTA (azalan İndirilecek KDV devri durdurmuyor; yeni yılda 60,00 TL eksik ödenecek, 191 alacak bakiyesi kalıyor) (d-kdv-azalan.mjs, iki TZ; t252-s7-d'de aynı).
(e) DENENDİ — POS iz bağı Yenile × 2, Geri Al → yeniden devir: başvuru tek, yetim 0, sayılar beklenen (e-pos-iz-yenile.mjs, iki TZ). Bulgu yok.
(f) DENENDİ — D-1 DÜŞÜK (aynı anahtarlı iki iade net satırda; Açık Borç 190 / 430) (f-iade-ayirt.mjs).
(g) DENENDİ — şüpheli devir satırı vadesi: kart / Vade Takip / Nakit Akış / Yaşlandırma toplamı / Ödeme Hatırlatma devirli = devirsiz, iki gün, iki TZ (g-supheli-vade.mjs). Bulgu yok.
(h) DENENDİ — B-1 DÜŞÜK (gerileme.py sırası değişen skaler satırlı dizileri 'yalnız sıra' sayıp BİREBİR'e katıyor; test aracı) (h-gerileme-sira.txt).
(i) DENENDİ — koşucu eşlemesi yolsuz gövdede aynı; YAPIM 622 → BİLİNEN 616 aynı / 6 kapanan / 6 yeni (belge notu DÜŞÜK); YAPIM boş. Bulgu yok (yayın kapısı geçer).
(j) DENENDİ — yeni / değişen testler t252-s7-d'de kırmızı ve beklenen nedenle (j-eski-ozet.txt, j-eski-sayilar.txt); pos-iptal testi tabanda yeşil (başlığında 'gerileme bekçisi' diye yazılı).
(k) DENENDİ (kaynak taraması) — bulgu yok; komşu koşuları ana oturum / CI.
(l) DENENMEYEN (kendi koşum) — 2.5.1 gerçek veri yolu ana oturumun kta2-d81 koşusunda.
(m) DENENDİ — dört alan tam, Türkçe; D-2 DÜŞÜK (sonraki ayın yeniden mahsubu adımı eksik) (m-kdv-ileti.mjs).
(n) DENENDİ kısmen — (e) Yenile ve Geri Al; kalanı DENENMEYEN'de.
(o) KOŞULMADI — kuşku yok (değişiklikler küçük, bir denetim kaldırıldı).

## YÜKSEK YOK. ORTA: 1 (O-1).

## DOĞRULANMADI
- g: Ödeme Hatırlatma alanlarının gecikmiş tutarı betikte NaN okundu (alan adı yanlış) — Ödeme Hatırlatma'nın gecikmiş anlamı devirli = devirsiz DOĞRULANMADI (kart gecikmişi aynı).
- (h) P-S174A kalıbının son durum gecikmişi ölçülmedi.
- (i) 6 yeni BİLİNEN kaydının kaynağındaki 'YAPIM listesinden taşındı' notu s7-d YAPIM'ında karşılığı yok — belge doğruluğu doğrulanmadı.

## DENENMEYEN
v2.5.1 gerçek koduyla ayrı koşu ((a), (l)); eski yedekten geri yükleme, iki şirket, düzeltmeli Devri Yenile, Devir Raporu POS bölümü, POS Mutabakatı ekranı ((e), (n)); yetkisiz rol; iki kişi aynı anda / yarıda kesilme (prensip §3); S-BRLD-1 ve KS39-1'in kendi ölçümü; ekran (e2e / ekran yürüyüşü) — ana oturumda; hız ((o)).

## SONRAKİ SÜRÜME (2.5.3)
D-1 (aynı anahtarlı iadeleri sırayla eşlemek), D-2 (iletiye sonraki ayın yeniden mahsubu adımı), B-1 (gerileme.py sıra gevşemesini yalnız sözlük / dizi öğeli dizilere daraltmak), (i) belge notu, Tablodan Aktar kartında kartHareket.cari boş (test aracı).

## OKUNAN DOSYALAR (bağımsızlık denetimi)
docs/devir/2.5.2-DEVAM/dk-son-istem.txt; docs/2.5.2-IS-LISTESI.md (B / C / D satırları — karar için); docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md; CLAUDE.md;
`git diff t252-s7-d..t252-b2 -- . ':!docs'` (server/lib/devir/{apply,plan,plan-reader,preflight,renew,integrity}.mjs, server/lib/obligation-queue.mjs, server/lib/report-center.mjs, server/routes/invoices.mjs, bank-post-izinli.json, test/** yeni / değişen dosyalar, test/bagimsiz/cari/kos.mjs, BILINEN.json, YAPIM-ASAMASI.json, test/bagimsiz/muhasebe-surucu/{gerileme.py,karsilastir.py,siniflama.json});
okuma için server/routes/{overview,tax}.mjs ilgili satırları, test/fixtures/{devir-d4b2-ortak,d4c2-yenile-ortak,d4c3-ortak,devir-d4c1-ortak,devir-d4a-yeni-yil,devir-d4b1-ortak}.mjs, test/banka-210-ortak.mjs, test/banka-220-pos-ortak.mjs;
kendi klasörlerim docs/kanit/2026-12-10/dk-son/ ve /root/destek-ortam/dk-son/; /root/destek-ortam/yuk-kilit.sh, pw-1194 (yalnız kullanım). Yasaklı dosyalar okunmadı.

TEMİZLİK: /root/destek-ortam/dk-son/oncesi kaldırıldı (git worktree remove). /root/destek-ortam/dk-son/eski (t252-s7-d) KALDI — içine (j) için kopyalanan 8 test dosyası var, force yasak; ana oturum `git worktree remove --force` ya da elle silebilir (tam yol yalnız bu).
