# 2.5.2 SON ADAY — TEK DAR KONTROL (dk-son) — TASLAK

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
