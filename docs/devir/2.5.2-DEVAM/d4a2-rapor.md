# D4a TUR 2 — rapor (2.5.2, devir yeri; TEK BORÇ SIRASI ZİNCİRİ'nin ikinci halkası)

Görev metni `docs/devir/2.5.2-DEVAM/d4a2-istem.txt`. Taban `t252-d4a2-taban` (f8427f47). Tasarım notu `docs/devir/2.5.2-DEVAM/d4a2-tasarim.md` (§5 uygulananlar, §6 'bekleyen' kararı).
Yedek dalı `claude/ajan-252-d4a2` — uç = bu raporun commit'i (raporun son iletisinde ve `git ls-remote origin claude/ajan-252-d4a2` ile; §25'in son satırı).
KESİLEN TURUN DEVAMI (iki kez): ilk ajan 02:21–04:12 UTC (9 kod commit'i), birinci devam 04:18–04:36 UTC (kanıt + rapor taslağı, sayıların kanıt dosyalarıyla karşılaştırılması — §4 / §5 / §8 / §11 / §22'deki '[DEVAM AJANI DÜZELTTİ]' notları), ikinci devam 04:40 UTC'den (birinci devamın commit edilmemiş rapor düzenlemesi sahiplenildi ve commit edildi; HIZ §7 ölçüldü; §25 / §26 dolduruldu). Ürün kodu iki devamda DEĞİŞMEDİ.

ÖZET (bir paragraf): Bu turda DEFTER ROTASI (≤K evrak maddesi bastırma, devir evrak açılışı, açık kalem 519, devir kartı kart → net pay — genel defter + cari defteri), G-3 (göç 58
`vat_openings`, KDV Özeti / Ocak mahsubu devirli = devirsiz) ve G-4 (göç 59 `archive_refs`), EKSİK YOLLAR (Kilidi Aç tabanı, Açılış Eşleştirme ≤K, cari türü S-D4A1-1 = A, açılış vadesi,
Kasa Açılışı, devir kartı, Excel / Sheets çek ve taksit ≤K satırı, içe aktarma kaydının yerel günü) yapıldı; ortak senaryoda D4a tur 1'in iki 'bekleyen' değişmezi YEŞİL. YAPILMADI: TEK BORÇ
SIRASI ön geçişi (netleşme, kart → net pay'in kuyruk tarafı, BM-6, BM-T2-1 / BM-T2-2), Ödeme Sözü, POS 108.NN, BM-K2-1 adımı ve ön izleme bilgileri, Devri Yenile okuyucu arayüzü
('D4a TUR 3'E'). Takas şartının 'bekleyen' sınıfı KALIR: yeni yılın Mutabakat'ında kalan kırmızılar bu turun dosya sınırı dışındaki iki yükleyicide.

## 1. Gözlenebilir davranış değişiklikleri (önce → sonra)
Devirsiz dosyada HİÇBİRİ değişmez (dallar devir satırı / devir tabanı olmadan girilmez; kâhin cari 29.333 / defter 187 denetim AYNI — §10).
1. Ana Defter / Mizan / Yevmiye (yeni yıl dosyası, devirli): ortak senaryoda önce `yeni-k-oncesi-madde` 7 madde (açık evrakın ≤K maddeleri) ve hesap farkları 101.01 +5.000, 120 +800,
   519 +11.500, 600.90 −1.200, 602.90 −9.100, 649.90 −7.500, 770.90 +500 → sonra 0 madde, bütün hesaplar devirli = devirsiz (kuru koşu değişmezleri; test `devir-d4a2-defter`).
   Açık kalem 602.90 / 770.90 yerine 519 karşılıklı açılış; devir evrakı K+1 açılışı (portföy 101.01 / 121.01, tahsilde 101.02 / 121.02, verilen 103 / 321; karşı 519).
2. Cari kartı (devir kartı olan cari): devir kartı satırı tutarsız iz "Taksit Planı (devir)", devir açılışı tutarsız; bakiye çift sayılmaz (önce kartın K kalanı +800 fazlaydı).
3. KDV mahsup ön izlemesi (Ocak 2027) ve KDV Özeti: devirli dosyada önce devreden 190 / 360 yeni yıla hiç gelmiyordu (Önceki Dönemden Devreden KDV 0) → sonra devirsizle AYNI:
   giriş 400,00 TL devreden, ödenecek / devreden sonuç aynı (test: `seen.after` = `seen.before`, devreden 40.000 kuruş).
4. Ayarlar › Dönem Kilidi: devirli dosyada Kilidi Kaldır ya da K'nin altına alma → önce 200 (kilit kalkıyordu) → sonra 409, ekranda neden (§12 cümle 1); Kilit görünümü `unlock.allowed=false`.
5. Açılış Eşleştirme: K ve öncesi fiş tarihi → önce "Eşleştirilecek hedef hesap satırı girin" (400) / yazımda 409 → sonra ön izlemede 409 devir-closed (§12 cümle 2).
6. Cari Düzenle: devirli carinin türü → önce 200 (devirsizde 409 idi; ayrışma) → sonra 409 (§12 cümle 3). 'Açılış Bakiyesi Vade' devir satırında → önce 200 → sonra 409 (§12 cümle 4).
7. Kasa Açılışı formu: devrin kasa açılışı → önce 200 (tutar 500 → 600 yazılıyordu) → sonra 409 (§12 cümle 4 kalıbı, "Kasa açılış bakiyesi").
8. Excel / Sheets'ten Yükle (Çek/Senet): Alış / Veriliş Tarihi ≤K satır → önce yazılıyordu (2 evrak) → sonra o satır nedeniyle atlanır, kalan yazılır (1 evrak; §12 cümle 5).
9. Excel / Sheets'ten Yükle (Taksit; Tablodan Aktar aynı yükleme yolu): Kayıt Tarihi ≤K kart → önce açılıyordu → sonra atlanır (§12 cümle 6).
10. Taksit kartı (devirle gelen): sil / tutar / cari / Kayıt Tarihi → 409 (Kayıt Tarihi ≤K kartta zaten 409 devir-closed idi; ek koruma `devir-row`); K'de kapanmış kart yeniden açılmaz.
11. Çek/Senet kartı: devredilmiş yılda alınan evrakın ana alan notu "kilitli dönem" yerine devir cümlesi (§12 cümle 7).
12. Yıl Sonu Devri: 01.01 00:00–03:00 İstanbul'da yapılan içe aktarma önce arşiv yılına sayılıp yeni yıl dosyasından budanıyordu (Geri Al kaydı kayboluyordu) → sonra yeni yılda kalır.

## 2. Değişen dosyalar (taban → uç)
server/routes/ledger.mjs, server/lib/accounts.mjs, server/routes/tax.mjs, server/lib/migrations.mjs (58, 59), server/lib/devir/apply.mjs, plan-reader.mjs, devir-worker.mjs,
server/routes/accounts.mjs (yalnız cari türü ve açılış vadesi korumaları), server/routes/cash.mjs (Kasa Açılışı), server/routes/cheques.mjs (Excel çek, ana alan notu), server/routes/plans.mjs
(kart korumaları, Excel taksit); testler `test/devir-d4a2-goc|defter|eksik-yol|ice-aktarma.test.mjs`; bilerek değişen beklentiler (gerekçe satırıyla): `test/devir-d4a1-goc.test.mjs`
(son göç 57 → 59), `test/donmus-defter-250.test.mjs`, `test/donmus-defter-yasam-250.test.mjs`, `test/kural-farki-kapi-disi-250.test.mjs` (göç sayısı), `test/devir-d4b2-takas.test.mjs`
(durdurma nedeni artık yalnız Mutabakat Testi (Yeni Yıl)), `test/devir-d4a1-modul.test.mjs` ÖLÇÜM (3)(b) (devirli cari türü 200 → 409, S-D4A1-1 = A). İstemci dosyası DEĞİŞMEDİ.

## 3. TARAMA (eksik yollar; `grep` ile — devir tabanı / devir satırı koruması)
| Yol | Dosya | Bulgu | Yapılan |
|---|---|---|---|
| Kasa Açılışı | routes/cash.mjs POST /cash/opening | devir satırını değiştiriyordu | assertNotDevirRow |
| Açılış Bakiyesi Vade | routes/accounts.mjs setOpeningDue | devir satırının vadesi | assertNotDevirRow |
| Cari türü | routes/accounts.mjs PUT | devirli tür değişimi serbest | assertTypeFree (409 devir-account-type) |
| Excel / Sheets çek | routes/cheques.mjs import | ≤K satır yazılıyordu (kilit yoksa) | satır atlanır |
| Çek girişi tek tek / düzenle | routes/cheques.mjs (period.assertOpen) | zaten tabanı görüyor (d4a1) | ana alan notu |
| Excel / Sheets taksit, Tablodan Aktar | routes/plans.mjs import → lockedStartReason; routes/plan-transfer.mjs:501 `plansService.lockedStartReason(day)` (kod okundu) | taban yoktu | lockedStartReason tabanı görür — iki yol da; plan-transfer'in öbür kilit denetimleri (taşınan tahsilat 458, geri alma 639) kilide bakar, kilit artık K'nin altına inemediği için tabanı da kapsar; plan-transfer DEĞİŞMEDİ, Tablodan Aktar'ın kendi testi YOK (DENENMEYEN) |
| Kart kapama / yeniden açma / sil / tutar | routes/plans.mjs assertCloseOpen, delete, auto-distribute | devir kartı korumasız | devir-closed / devir-row |
| Kilidi Aç | routes/ledger.mjs period-lock | taban altına iniyordu | devir-base-lock |
| Açılış Eşleştirme / elle fiş ön denetimi | routes/ledger.mjs matchState | ön denetim tabanı görmüyordu | devir-closed |
| Alacak Yaşlandırma | lib/receivable-aging.mjs | d4a1 zaten devir satırını asıl vadesiyle yaşlandırıyor | değişmedi (komşu testi `yaslandirma-carisiz-evrak-250` yeşil) |
| plan_imports günü | lib/devir/plan-reader.mjs, apply.mjs | UTC günü | yerel gün (PLAN_IMPORT_DAY) |

## 4. Testler — eski kodda kırmızı (nedeni okundu), yenide yeşil (iki saat dilimi)
Eski kod: `git worktree add --detach --no-checkout /dev/shm/d4a2-eski/eski t252-d4a2-taban` + sparse (server client test tools package*.json); yeni testler kopyalandı (ders 51).
| Test | Eski kod (kırmızı, neden) | Yeni (UTC / İstanbul) |
|---|---|---|
| devir-d4a2-goc (5) | 4 kırmızı: "57 !== 59", tablolar yok, sınıflama `undefined` | 34/34 (komşularla) GEÇTİ |
| devir-d4a2-eksik-yol (8) | 7 kırmızı: kilit 200, eşleştirme 400 "hedef hesap satırı", tür 200, vade 200, kasa 200, çek "2 !== 1", taksit created 1 | 17/17 (+d4a1-modul) iki TZ GEÇTİ; son hâl 36/36 (eksik2-*) |
| devir-d4a2-defter (11) | [DEVAM AJANI DÜZELTTİ: kanıt `d4a2-eski-kirmizi2` o anki dosyanın 9 alt testini koşmuş — 11 değil] 9'un 7'si kırmızı: 7 madde, hesap farkları, Mutabakat kırmızı listesi farklı, kilit 200, KDV 190 −40.000 / 360 +10.000, `no such table: vat_openings`, KDV önce ≠ sonra (2 yeşil: ön koşul ve devir kartı silme — Kayıt Tarihi ≤K kartta eski kod da 409 devir-closed). Sonradan eklenen 2 alt test (M17 ve G-4) devam ajanınca eski kodda ayrıca koşuldu (`d4a2-eski-kirmizi4`, UTC, yalnız bu iki alt test): 2 / 2 kırmızı — G-4 "no such table: archive_refs" (beklenen neden); M17 "yeni yıl Mutabakat kırmızı listesi: gelen [] / beklenen [opening:519 0 −1.520]" (eski kodda KDV açılışı hiç yazılmadığı için Mutabakat'ta 190 / 360 / 519 kırmızısı yok — testin asıl dişi mutant M17; bkz. §11 düzeltmesi) | 11/11 iki TZ GEÇTİ |
| devir-d4a2-ice-aktarma (2) | 2 kırmızı (İstanbul): ifade `substr(created_at, 1, 10)`; "damga 2026-12-31T21:30Z · 2026-12-31 ≠ 2027-01-01" | 2/2 iki TZ GEÇTİ |
Komşular (ders 10; `grep` ile): d4a2-komsu1 / 2 / 3 (KDV, d4b1 / d4b2, d4a1, dönmüş defter, kural farkı, geri yükleme, plans, plan-transfer, tablodan-aktar-244, cheques-overview,
kasa açılışı, cari-vade-245, açılış eşleştirme, kilit, cari türü, yaşlandırma) — komsu3 259/260 (1 kırmızı = bilerek değişen d4a1-modul ÖLÇÜM (3)(b), düzeltildi), komsu2 134/134,
d4a2-ice-* 22/22 (d3-kart-tarihi, d4b1-sinif, d4b1-uygula) iki TZ. Şema kapısı / geri yükleme komşuları: komsu2 (banka-210-gg-geri-yukle, geri-yukleme-uyari-244) yeşil;
tam `npm test` KOŞULMADI (görev metni: tam npm test yok — ana oturumda).
[DEVAM AJANI DÜZELTTİ — kanıt dosyalarıyla karşılaştırma] (a) `sema-kapisi-bs7` KOŞULDU: `d4a2-goc` komutu `devir-d4a2-goc + devir-d4a1-goc + sema-kapisi-bs7 + donmus-defter-250`
= 34 / 34 GEÇTİ (commit e86a07a8 + 10 kirli dosya — göç 58 / 59 o an ağaçta, commit 8648a6b7'den önce; UTC tek TZ). (b) `d4a2-komsu1` (commit 65669987 + 3 kirli, d4a1-modul + d4b1-uygula +
d4b2-takas) 21 / 22 — tek kırmızı `devir-d4b2-takas.test.mjs:173` (beklenen durdurma metni "Devirli = Devirsiz (Cari, 519" gelmedi) = bilerek değişen beklenti (§2); değişmiş hâli komsu2'de
(e86a07a8) yeşil. (c) Kanıtların commit'i: komsu2 e86a07a8, komsu3 / eksik-* 8648a6b7, defter-* d1b78aba, ice-* 36b36b5a, eksik2-* / kâhin defter / sürücü p1–p4 b54b6a5c, sürücü p3b / p4b /
eski p2–p3 67e95f72 (uç). Son commit 67e95f72'nin (Kilidi Aç reddi devirIletisi) kendi testi eksik2-* (b54b6a5c + 2 kirli dosya — bu değişiklik o an ağaçtaydı) — uçta (67e95f72) devir-d4a2-* ve
d4a1-modul / d4b2-takas BİRLİKTE yeniden koşulmadı → ana oturumun yeniden koşusu (§26) bunu kapatır.

## 5. Kabul sayıları
- Ortak senaryo kuru koşu (veri tabanından, `job.sonuc.degismezler`): `yeni-k-oncesi-madde` 7 → 0; `devirli-devirsiz-bekleyen` 7 fark → 0; `mutabakat-yeni-yil` 3 kırmızı → 3 kırmızı
  (gl:101 / ledger:rule-diff 7 / cheque:collections → gl:120 defter 1.522 beklenen 2.322; party:accounts "1 Evrak Müşterisi: defter −3.478 / kart −2.678"; opening:519 defter −50.000 beklenen −38.500).
- KDV'li şirket: kuru koşu bekleyen değişmezi YEŞİL; yeni yıl Mutabakat'ında 190 / 360 YEŞİL, kalan tek kırmızı opening:519 (defter 0, beklenen −1.520). Takas sonrası (ölçüm şartı test
  kancasıyla atlanarak) `vat_openings` = [190, '', 40.000], [360, '', −12.000]; Ocak mahsup ön izlemesi ve KDV Özeti'nin devreden satırları devirsizle AYNI.
- G-4: Ocak iadesinin K'de kapalı asıl faturası → `archive_refs` 1 satır (invoices / original_id / 2026 / belge no / 09.11.2026 / eski hedef).
- S-UZ-1: bu turda uzman / taksit dalı değişmedi; d4b1-uygula (uzman açılışı) yeşil.

## 6. Mutasyon (iki TZ; `scratchpad/d4a2/mutant.py`, sonuç `docs/kanit/2026-12-03/d4a2-mutasyon*.json`)
| # | Mutant | Sonuç |
|---|---|---|
| M01 | G-3 yazılmıyor | YAKALANDI (3 kırmızı ×2 TZ) |
| M02 | G-3 dönem boyutu yazımda yok sayılıyor | YAŞADI — dönem yalnız Aralık mahsubu yapılmadan devredilen dosyada anlam taşır; o durumun davranışı KULLANICIYA SORULMALI (S-D4A2-1) |
| M03 | 190 devri önceki güne değil açılış gününe (KDV Özeti) | YAKALANDI |
| M04 | G-4 yazılmıyor | YAKALANDI |
| M05 | ≤K bastırma kaldırıldı | YAKALANDI |
| M06 | açık kalem 519 değil 600.90 / 602.90 | YAKALANDI |
| M07 | kart → net pay geri alındı | YAKALANDI |
| M08 | Kilidi Aç tabanın altına iniyor | YAKALANDI |
| M09 | Açılış Eşleştirme / elle fiş tabanı görmüyor | YAKALANDI |
| M10 | cari türü değişimine izin | YAKALANDI |
| M11 | Kasa Açılışı devir satırını değiştiriyor | YAKALANDI |
| M12 | Excel çek tabanı tanımıyor | YAKALANDI |
| M13 | Excel taksit tabanı tanımıyor | YAKALANDI |
| M14 | açılış vadesi devir satırını değiştiriyor | YAKALANDI |
| M15 | beklenen 190'a KDV açılışı eklenmiyor | BELİRSİZ — test asılı kaldı (KDV bölümünün kurulumu 100 sn'de bitmedi; takas işi beklemesi sınırsız — test/fixtures/devir-d4b2-ortak.mjs waitJob); kırmızı ama beklenen nedenle değil (ders 38) |
| M16 | devir kartı korumasının kimliği boş | YAŞADI — savunma katmanı: devir kartının Kayıt Tarihi her zaman ≤K, ilk engel devir-closed |
| M17 | beklenen tutarda KDV açılışı okunmuyor | önce YAŞADI → test güçlendirildi (yeni yıl Mutabakat kırmızı listesi) → YAKALANDI |
Görevin istediği ama bu turda KODLANMADIĞI için mutantı olmayanlar: netleşme, BM-T2-1 yönlendirme, BM-T2-2 yazım sırası, takas 'bekleyen' sessiz geçiş (swap.mjs değişmedi; mevcut
`devir-d4b2-takas` testi durdurmayı tutuyor). 17 mutantın 14'ü yakalandı.

## 7. Hız (ders 47 / 53) — KÖTÜLEŞEN YOL GÖRÜLMEDİ (iki TZ + İstanbul ek koşusu; sapmalar koşu düzeyinde, dokunulmayan yollarda da aynı yönde)
İKİNCİ DEVAM AJANI ölçtü (ilk iki ajanın ölçümleri kesildi; yarım çıktılar GEÇERSİZ, kullanılmadı). Düzen: ana oturumun temiz 100 bin verisinin (`scratchpad/ana-kabul/temiz-100k`; 1.484 cari,
102.295 cari satırı, 34.026 fatura, 13.992 kart, 11.660 çek) HER PARÇADA TAZE kopyası; ESKİ = taban `t252-d4a2-taban` (f8427f47, seyrek kopya `/dev/shm/d4a2d-eski`), YENİ = bu turun kodu
(67e95f72'nin ürün kodu; üstündeki commit'ler yalnız kanıt / rapor). Ölçüm `flock -x scratchpad/olcum.lock` altında, parça başında 1 dk yükü ≤ 2 (bütün parçalarda 1,07–1,80 — GEÇERLİ;
`/proc/loadavg` her çıktının başında / sonunda). TEST BÖLME (FARK 3): 8 parça (TZ × kod × okuma / devir) + 2 ek parça (GC gözlemli İstanbul okuma), her biri ~1,5–2 dk, biter bitmez commit + yedek dalı. Betikler not defterinde
`scratchpad/d4a2d/` (`hiz-zincir.sh`, `hiz-parca.sh`, `olc-hiz.mjs` — parola ortam değişkeninden; devir parçası `test/devir-d4b2-hiz-olcum.mjs … 2025-12-31 2026-10-10 001`).
Okuma yolları üç tur; ortalama ms (eski → yeni), ilk tur soğuk:

| Yol | İstanbul eski → yeni (fark) | UTC eski → yeni (fark) |
|---|---|---|
| Ana Defter (yıl) — `ledger` rows / expected | 3.298 → 3.190 (−%3,3) | 3.393 → 3.227 (−%4,9) |
| Mutabakat Testi (beklenen tutarlar, KDV açılışı okuması) | 7.363 → 7.501 (+%1,9) | 7.963 → 7.242 (−%9,1) |
| Cari kartı (en çok satırlı; accountLedger kart → net pay) | 170 → 175 (+%2,8) | 184 → 179 (−%2,4) |
| KDV mahsup ön izlemesi (2026-09) | 4.246 → 4.181 (−%1,5) | 4.740 → 4.208 (−%11,2) |
| KDV Özeti (yıl; `vat_openings`) | 2.234 → 2.156 (−%3,5) | 2.347 → 2.176 (−%7,3) |
| Alacak Yaşlandırma | 2.037 → 2.061 (+%1,2) | 2.036 → 2.038 (+%0,1) |
| Dönem Kilidi görünümü | 3 → 2 | 3 → 4 |
| Mizan (rapor, bu yıl) | 1.648 → 1.570 (−%4,7) | 1.620 → 1.676 (+%3,4) |
| Yevmiye (rapor, bu yıl) | 2.192 → 2.156 (−%1,7) | 2.189 → 2.273 (+%3,8) |
| Cari Ekstre (en çok satırlı, bu yıl) | 188 → 173 (−%7,8) | 169 → 163 (−%3,3) |
| Cari Listesi | 795 → 781 (−%1,9) | 745 → 786 (+%5,5) |
| Takvim (tek borç sırası) | 816 → 809 (−%0,8); sıcak 226 / 230 | 857 → 829 (−%3,3); sıcak 253 / 264 |
| Anlık Durum | 919 → 993 (+%8,0 — soğuk tur 2.488 → 2.695); sıcak 128 / 124 | 938 → 951 (+%1,3); sıcak 137 / 147 |
| Açık Faturalar | 757 → 748 (−%1,3) | 750 → 786 (+%4,7) |
| TOPLAM (14 yol, yuvarlanmış ortalamaların toplamı) | 26.666 → 26.496 (−%0,6) | 27.934 → 26.538 (−%5,0) |

Devir (001, K 31.12.2025, bugün 10.10.2026; ölçüm kancası takas şartını atlar — D4b TUR 2'nin ölçüm düzeni; hepsi `done`, durduran neden 0):

| TZ | Kod | Ön izleme ms (olay döngüsü en çok) | baslat olay döngüsü ms | İş parçacığı kopya / plan / arşiv / yeni yıl / değişmez ms | Toplam devir ms | Olay döngüsü en çok (kip → rapor) ms |
|---|---|---|---|---|---|---|
| İstanbul | eski | 15.650 (163) | 141 | 834 / 18.010 / 8.333 / 3.892 / 17.403 | 52.270 | 90 |
| İstanbul | yeni | 15.162 (104) | 111 | 855 / 17.490 / 7.239 / 3.221 / 17.328 | 49.752 | 147 |
| UTC | eski | 15.163 (109) | 108 | 927 / 16.686 / 7.685 / 3.362 / 16.766 | 48.771 | 127 |
| UTC | yeni | 15.893 (107) | 108 | 801 / 17.073 / 7.839 / 3.319 / 17.495 | 50.147 | 89 |

OKUMA: (1) Hiçbir okuma yolunda iki TZ'de birlikte kötüleşme yok; en büyük artışlar (Anlık Durum İstanbul +%8 — yalnız soğuk ilk tur; Cari Listesi UTC +%5,5) öbür TZ'de aynı yolda
düşüşle eşleşiyor → gürültü. Devir toplamı eski 48,8–52,3 sn ↔ yeni 49,8–50,1 sn (aynı bant); G-3 / G-4 yazımı (arşiv / yeni yıl adımı) ölçülebilir süre eklemedi. (2) OLAY DÖNGÜSÜ: bu
düzenekte istemci ve sunucu AYNI süreçte — eşzamanlı (senkron) çalışan bir istek kendi süresi kadar 'en çok' yazar ve değer turdan tura 0 ↔ tam süre arasında oynar (Ana Defter eski 3.395 / 0,
yeni 0 / 3.200 gibi); bu yüzden yol yol olay döngüsü KARŞILAŞTIRMASI ancak süreyle birlikte okunur. Bütçe (50 ms) aşımları eski kodda da aynı yollarda (Ana Defter, Mizan, KDV Özeti,
Yevmiye, Açık Faturalar, Anlık Durum ~120–150, devrin 'baslat'ı 108–141 ve iş parçacığı adımları 89–147) — BU TURUN GETİRDİĞİ DEĞİL (D4b DÜZELTMESİ / yapısal hız; d4b2 §7 ile aynı).
(3) TEK AYRIK GÖZLEM: Takvim'in 3. (sıcak) turunda yeni kodda olay döngüsü en çok 99,6 ms (İstanbul) / 109,3 ms (UTC), eski kodda 6,0 / 6,9 ms; istek süresi DEĞİŞMEDİ (230 ↔ 226,
264 ↔ 253 ms). Takvim'in yolu bu turda değişen dosyalara dokunmuyor (`routes/dues.mjs` → `insight/dues.mjs`; accountLedger / ledger.mjs / vat_openings / archive_refs kullanmıyor).
Ek parça (İstanbul, eski + yeni, aynı düzen + çöp toplayıcı gözlemi — `PerformanceObserver('gc')`, her istekten önce / sonra bir `setImmediate`; betik `scratchpad/d4a2d/olc-hiz-gc.mjs`,
05:57–06:01 UTC, yük başta 0,70 / 1,57): Takvim'in olay döngüsü en çok yeni kodda 9,3 / 8,8 / 9,1 ms, eski kodda 11,6 / 9,1 / 7,4 ms — ~100 ms YENİDEN ÜRETİLMEDİ (düzensiz; iki ilk
koşuda da yalnız 3. turda, istek süresini artırmadan çıkmıştı → kodla değil zamanlamayla ilgili; bu turun değişikliği Takvim yoluna girmiyor). O istekteki GC en uzun 2,6–3,2 ms (Scavenge).
Bu ek koşuda yeni kod BÜTÜN yollarda biraz yavaş çıktı (14 yol toplamı 26.253 → 27.242, +%3,8; dokunulmayan Takvim +%12,7, Dönem Kilidi +%16,7; değişen Cari kartı +%15,0 (168 → 193 ms),
Cari Ekstre +%13,8 (158 → 180), Ana Defter +%9,0 (3.161 → 3.447); Açık Faturalar −%8,7). Değişikliğe DOKUNMAYAN yolların da aynı oranda artması ve öbür iki koşunun (İstanbul −%0,6,
UTC −%5,0) aynı yollarda eşit / hızlı çıkması koşu düzeyinde bir ortam farkını gösteriyor (yeni parça eski parçanın hemen arkasından, 1,57 yükle başladı; üç zincirin üçünde de eski önce
koşuldu — sıra etkisi DIŞLANMADI). Cari kartı / Ekstre'nin değişen kodu (`accountLedger`: kart başına bir `find`, devir alanları) 129 satırlık caride mikro saniye düzeyinde iş ekler — 20 ms'lik
farkı açıklayamaz. Üç koşunun ortalaması: Cari kartı 174 → 182 (+%4,8), Cari Ekstre 172 → 172 (0), Ana Defter 3.284 → 3.288 (0), Mizan 1.629 → 1.663 (+%2,1). HÜKÜM: kötüleşen yol
GÖRÜLMEDİ (ders 53 (a)); sıra etkisini dışlamak için ana oturumun kabul ölçümünde yeni ↔ eski sırasının ters çevrilmesi önerilir (SONRAKİ SÜRÜME değil — birleşim kabulünün kendi işi).
Kapsam notu: okuma yolları DEVİRSİZ 100 bin dosyada ölçüldü (devir dalları girilmez — yeni sorgu / alan maliyeti ölçülür); DEVİRLİ yeni yıl dosyasında okuma hızı DENENMEYEN (§22).
Ham çıktılar: `docs/kanit/2026-12-03/d4a2-hiz-{istanbul,utc}-{eski,yeni}-{okuma,devir}.txt` (+ ek `d4a2-hiz-gc-istanbul-{eski,yeni}-okuma.txt`).

## 8. Kâhin karşılaştırması
| Koşu | Sonuç |
|---|---|
| `npm run test:kahin-cari` (commit 36b36b5) | GEÇTİ 29.333 / 29.333 (7 bilinen sınır; 385 yapım aşaması ayrı) |
| `npm run test:kahin-defter` (commit b54b6a5) | GEÇTİ 187 / 187, 0 fark, 33 mutasyonun hepsi yakalandı |
| muhasebe sürücüsü devir senaryoları (61 senaryo × 2 TZ) | dört parça, her biri ≤ ~10 dk (TEST BÖLME). p1 GEÇTİ 2.496 / 2.500 (4 ölçülemedi); p2 1.802 / 1.856 (50 başarısız: K 22, R 24, P 2, red farkı 2; 4 ölçülemedi); p3 2.056 / 2.140 (78 başarısız: K 68, red farkı 2, sınıfsız adım farkı 8; 6 ölçülemedi); p4 GEÇTİ 2.474 / 2.482 (8 ölçülemedi). [Devam ajanı kanıt json'larıyla karşılaştırdı: sayılar tutuyor; p1–p4 commit b54b6a5c, p3b / p4b ve eski p2 / p3 uçta 67e95f72 — p3b / p4b aynı sayılar.] ESKİ KOD (taban, aynı sürücü `--program`): p2 ve p3 BİREBİR aynı sayılar (1.802 / 1.856 · 2.056 / 2.140; aynı sınıf dağılımı) → bu turun GERİLEMESİ YOK, kırmızılar tabanda da var (siniflama.json'daki kanıtlı K / R / P kayıtları). Gerileme denetimi (`gerileme.py` eski ↔ yeni program çıktısı): farklar (1) budama listesine iki yeni tablo (79 → 81; dizin kayması), (2) rastgele kimlik sırası (s140 kapanış bakiyesi satır sırası), (3) s140 İstanbul'da içe aktarma uyarısının kalkması (§19 — bilinçli düzeltme). Sürücü programın ÖN İZLEMESİNİ karşılaştırır (devir uygulanmaz) — defter rotasının yeni yıl dosyasındaki etkisi sürücüde ÖLÇÜLMEZ (ortak senaryo + KDV testleri ölçer). |

## 9. Göç tablosu
| Göç | Ad | Tablo | Sınıf (plan / uygulayıcı) | Kanıt |
|---|---|---|---|---|
| 58 | G-3 KDV açılışının dönem boyutu | vat_openings(id PK, account, period '', minor, date, devir_run '', created_at) + idx(account, period) | B (date) / budanır-budanır | devir-d4a2-goc |
| 59 | G-4 arşiv başvurusu | archive_refs(id PK, devir_run, src_table, src_id, field, year, doc_no, doc_date, archive_id, created_at) + idx(src_table, src_id) | D / aynen-aynen | devir-d4a2-goc |
Zincir: v2.5.0'ın GERÇEK verisi (test/fixtures/d4a1-v250, D4a tur 1 fikstürü) 54 → 59: göç öncesi yedek `pre-migration-v59`, iki tablo boş, çek olayları aynen, Mutabakat YEŞİL.
v2.5.1 zinciri KOŞULMADI (etiket yerel depoda yok — yalnız uzakta; DENENMEYEN).

## 10. Değişmez tablosu (ortak senaryo kuru koşu; önce → sonra)
arsiv-k-sonrasi-satir / madde, yeni-k-oncesi-satir, arsiv-sonuc-sifir, arsiv-donem-sonucu, arsiv-kapanis-bakiyeleri, arsiv-kilit, yeni-kilit, tablo-kurali, tablo-sayilari, stok-urun,
devirli-devirsiz, mutabakat-arsiv: OK → OK. yeni-k-oncesi-madde: BOZ → OK. devirli-devirsiz-bekleyen: BOZ → OK. mutabakat-yeni-yil: BOZ → BOZ (yalnız sınır dışı yükleyiciler).

## 11. Takas şartı tablosu
| Şirket | Önce | Sonra |
|---|---|---|
| Ortak senaryo (açık kalem + evrak + kart + stok) | 3 bekleyen kırmızı → DURUR | 1 bekleyen kırmızı (mutabakat-yeni-yil) → DURUR |
| KDV'li şirket | [DEVAM AJANI DÜZELTTİ — kanıt `d4a2-eski-kirmizi2` / `-kirmizi4`, bugünkü test senaryosu eski kodda] devirli-devirsiz-bekleyen kırmızı (190 bulunan 0 / beklenen 40.000; 360 0 / −10.000; 519, 602.90 …) → DURUR; mutabakat-yeni-yil eski kodda YEŞİL (KDV açılışı hiç yazılmıyor, beklenende de yok) | devirli-devirsiz-bekleyen YEŞİL; mutabakat-yeni-yil opening:519 (defter 0, beklenen −1.520) → DURUR. DİKKAT: yeni yılın Mutabakat'ındaki bu kırmızı bu turun getirdiği YENİ kırmızıdır (KDV açılışı yazılıyor, 519 beklenen hesabı — `lib/ledger-opening.mjs`, sınır dışı — onu saymıyor); takas iki kodda da durduğu için kullanıcıya etkisi yok, kapanışı D4a TUR 3 (§15.3) |
Ölçüm şartı test kancasıyla atlanınca takas iki şirkette de tamamlanır (yeni yılda kart / kilit / KDV testleri bunun üstünde). 'bekleyen' sınıfı KALIR (tasarım §6).

## 12. DEVİR NEDEN DURDU cümleleri (koddan AYNEN; ileti alanları + birleşik metin)
1. Kilidi Aç / Kaldır (409 devir-base-lock): başlık "Kilit Devredilmiş Yılın Altına İnemez"; ne oldu "2026 yılı 31.12.2026 kesim günüyle devredildi; o yılın hareketleri arşiv dosyasında,
   bu dosyada 31.12.2026 ve öncesi kapalı"; neden "Kilit kaldırılırsa (ya da 30.06.2026 gününe alınırsa) devredilmiş yılın günleri bu dosyada açık görünür; oysa o günlere kayıt
   yazılamaz ve arşivle yeni yıl ayrı tutulmalıdır"; ne yapmalı "Dönem Kilidi'nde Son Kapalı Gün (Dahil) alanına 31.12.2026 ya da sonrasını yazın", "Devredilmiş yılda düzeltme gerekiyorsa
   Ayarlar › Yıl Sonu Devri'nden Devri Geri Al'ı kullanın"; güvence "Dönem Kilidi değişmedi".
2. Açılış Eşleştirme (409 devir-closed): "2026 yılı devredildi; 31.12.2026 ve öncesi bu dosyada kapalıdır (hareketleri arşivde). Fiş tarihi 01.01.2027 ya da sonrası olmalı."
3. Cari türü (409 devir-account-type): başlık "Devirli Carinin Türü Değiştirilemez"; ne oldu "<Ad> carisinin 2026 yılından devreden açılış bakiyesi var (yıl sonu devri); türü Müşteri
   olarak devredildi"; neden "Tür Tedarikçi olursa devreden bakiye ana defterde başka bir cari hesabına geçer ve arşivdeki 2026 kapanışıyla eşleşmez"; ne yapmalı "Bu carinin türünü
   değiştirmeyin; farklı türde çalışacaksanız yeni bir cari açın", "Türün 2026 yılında da farklı olması gerekiyorsa yönetici Yıl Sonu Devri'nden devri geri alıp türü düzelttikten sonra
   yeniden devretmeli"; nereye Cari; güvence "Verileriniz değişmedi".
4. Devir satırı (409 devir-row; mevcut `devirRowIletisi`, D4a tur 1): "<Açılış bakiyesinin vadesi | Kasa açılış bakiyesi | Bu taksit kartı …> <gün> tarihli devir açılış satırıdır (<tutar>);
   değiştirilemez / silinemez" + neden "Devir açılış satırları yıl sonu devrinin arşivdeki kayıtlardan hesapladığı bakiyelerdir; elle değiştirilirse yeni yılın açılışı arşivle tutmaz".
5. Excel çek satırı: "Alış Tarihi (15.12.2026) devredilmiş yılda; 2026 yılı 31.12.2026 tarihinde devredildi, o günler bu dosyada kapalıdır (hareketleri arşivde). Devirden önce alınan evrak
   devirle gelir; tarih 01.01.2027 ya da sonrası olmalı" (verilen evrakta "Veriliş Tarihi").
6. Excel taksit satırı: "Kartın Kayıt Tarihi (15.12.2026; ilk vade ya da kayıt günü) devredilmiş yılda (2026 yılı 31.12.2026 tarihinde devredildi; hareketleri arşivde); kart açılmadı.
   Kayıt Tarihi 01.01.2027 ya da sonrası olmalı."
7. Çek kartı notu: "Bu evrak devredilmiş yılda alındı (<gün>; 2026 yılı 31.12.2026 tarihinde devredildi); yalnız vade, no, banka ve açıklama değiştirilebilir. Tutar, cari ve tarih devrin
   açılışına girdi; düzeltme gerekiyorsa yönetici Yıl Sonu Devri'nden devri geri almalı."
Ekran görüntüsü ALINMADI (istemci değişmedi; ileti mevcut bildirim alanında) — DENENMEYEN; ana oturumun ekran yürüyüşünde okunmalı.

## 13. KULLANICIYA SORULMALI
- S-D4A2-1 (KDV, ders 43): Aralık KDV mahsubu YAPILMADAN devredilirse Aralık'ın 191 / 391 bakiyesi yeni yıla dönemli açılış olarak gelir; bugünkü KDV Özeti / Ocak mahsubu dönemi ≤K olan
  bu açılışları yeni yılın aylarına KATMAZ (devirsiz dosyada Aralık satırı Aralık'ta kalır; devirli dosyada Aralık arşivde). Seçenekler: (A) Devir ön denetimi "Aralık KDV mahsubunu yapın"
  diye DURDURUR (öneri — yaygın programlarda yıl sonu kapanışı KDV beyanı sonrası yapılır; Aralık beyanı Ocak'ta verildiği için bu bir DURDURMA değil UYARI olmalı mı da sorulur);
  (B) Aralık'ın 191 / 391 açılışı yeni yılda "Aralık 2026" dönemli ayrı satır olarak KDV Özeti'nde ve Ocak mahsup ön izlemesinde gösterilir; (C) Uç durum böyle kalsın (BİLİNEN SINIR).
  Sayı: ölçüm `olc-kdv` ARALIK=0 koşusu yapılmadı — DOĞRULANMADI; mutant M02 bu yüzden yaşıyor.

## 14. BAŞ MİMAR KARARI GEREKİYOR
- (1) Dosya sınırı: yeni yılın Mutabakat'ındaki kalan iki kırmızı `routes/accounts.mjs list` (Cari Listesi kart bakiyesi — devir kartı) ve `lib/ledger-opening.mjs openingCounterpart`
  (519 beklenen tutarı) bu turun YAZAR listesinde yok; Cari Listesi düzeltme girişimi bu turda reddedildi (sınır). Takas şartının 'bekleyen' sınıfı ancak bunlar düzelince boşalır.
  Öneri: D4a TUR 3'ün YAZAR listesine iki işlev (kural + test aşağıda 'D4a TUR 3'E').
- (2) BM-T2-1 bağ yönlendirmesi iki biçim (tasarım §1.1) — seçim (b) "TYK'ya devir kalemini bağ hedefi olarak tanıtma"; bu turda kodlanmadı, karar TUR 3'ten önce.

## 15. D4a TUR 3'E
1. TEK BORÇ SIRASI ön geçişi (`lib/obligation-queue.mjs`, `lib/obligation-input.mjs`): netleşme (devir Borç / Alacak Toplamı tek net satır), kart → net pay'in kuyruk tarafı (devir kartı
   ayrı kart, açılışı kart ödemesi; `accountLedger` alanları devirCard / devirTotal / devirPaid / devirOpening hazır), BM-6 (ödeme rolündeki açık kalem in / out, vadesi asıl tarih), BM-T2-1
   (`inv:<devir kimliği>`), BM-T2-2. Ölçüt: `devir-d4a1-modul` 'known' haritası (800) boşalır; devirsiz fark testi eski kodla. Sınayan test önerisi `test/devir-d4a3-kuyruk.test.mjs`.
2. Cari Listesi kart bakiyesi devir kartını tanısın (`routes/accounts.mjs list`: devir kartının planDebit 0, planCredit − açılış; K'den önce kapanmışta vazgeçme yok) → party:accounts / gl:120 yeşil.
   Taslak: `scratchpad/d4a2/ed-acclist.py` (uygulanmadı).
3. `lib/ledger-opening.mjs openingCounterpart` devir satırını saysın: devir_run'lı cari satırları (açık kalem dahil), canlı devir evrak olayları, `vat_openings`; devir kartı açılışı
   (`devir-<yıl>-kart-`) sayılmasın → opening:519 yeşil (ortak senaryo −11.500, KDV −1.520).
4. KDV Özeti detay satırı: Aralık'ta kesilip KDV dönemi Ocak olan alış faturası (300 / 60) devirli dosyada Özet'te görünmüyor (rapor `routes/report-center.mjs` — sınır dışı; ölçüm olc-kdv-2).
5. Ödeme Sözü, POS 108.NN (N-11), BM-K2-1 'önce Ters Kaydet' adımı + kalıcı test, `facts.tersKayitKSonrasi` ön izlemede, atanmamış banka / bekleyen POS "Devri Durduran Nedenler"de,
   Devri Yenile iki dosyalı okuyucu arayüzü — bu turda yapılmadı.
6. Şüpheli (128 / 129) ≤K bastırma — `lib/bank/doubtful.mjs` SQL ikizi (tasarım §3).

## 16. D4b DÜZELTMESİNE
- Takas şartının 'bekleyen' sınıfını kaldırma kararı, 15.2 / 15.3 yeşil olunca ölçümle (tasarım §6).
- `test/fixtures/devir-d4b2-ortak.mjs` takas işi beklemesi süresiz (M15 asılı kaldı) — fikstüre süre sınırı.

## 17. D4c TUR 2'YE
- Geri Al → yeniden devir bu turda koşulmadı; `vat_openings` / `archive_refs` geri alma ve Devri Yenile'de (iki dosya) aynen / budanır kuralı (uygulayıcı kuralı göçle yazıldı) sınanmalı.

## 18. D5'E
- BM-T2-1 (b) seçilirse yeni yılda Kapatılacak Fatura seçicisi eski faturayı listelemez (yeni bağ kurulamaz) — ekran işi.

## 19. KÂHİN BAKIMINA / SÜRÜCÜ EŞLEMESİNE
- Sürücü: `s140-kd2-excel-kayit-tarihi-devir` (yükleme 01.01.2027 00:30 +03:00) İstanbul'da ESKİ kod ön denetimde "İçe Aktarmaların Geri Alınması Kapanacak" uyarısı veriyordu (UTC koşusunda vermiyordu — iki saat dilimi tutarsızdı); yeni kodda iki saat diliminde de yok (yerel gün). Sürücü ön denetim UYARILARINI karşılaştırmıyor (iki kodda da AYNI sayıldı) — eşlemeye eklenmeli.
- Kâhin: G-3 dönem boyutu (S-D4A2-1 yanıtı), içe aktarma kaydının yerel günü (01.01 00:30 İstanbul).
- Sürücü: `s126-kd-excel-karti-devir` "SÜRÜCÜ EŞLEME SINIRI (ÖLÇÜLEMEDİ)" Excel taksit vadeleri (programın aylık eşit dağıtımı ↔ kâhinin vadeleri) — 4 ölçülemedi bu parçada.

## 20. SONRAKİ SÜRÜME
- Yok (programı etkilemeyen iç iş yok).

## 21. DOĞRULANMADI
- Tablodan Aktar'da ≤K Kayıt Tarihli satırın atlandığı — kod okundu (plan-transfer.mjs:501), test yok.
- S-D4A2-1'in sayıları (Aralık mahsubu yapılmadan devir).
- v2.5.1 gerçek kodundan zincirleme göç.

## 22. DENENMEYEN
- Tam `npm test` (`sema-kapisi-bs7` yalnız UTC'de, göç commit'inden önceki kirli ağaçta koşuldu — §4 düzeltmesi), e2e / ekran senaryosu, ekran görüntüsü (ders 57 — yeni denetim yok), Geri Al → yeniden devir, iki kişi aynı anda (kilit / tür), Şirket Verisini Sıfırla
  sonrası yeni tablolar, yedek geri yükleme sonrası `vat_openings` / `archive_refs` aynen, Windows (CI'de görülecek; dosya adları Windows'a uygun), 100 bin veride devirli dosya hızı.

## 23. CI listesine eklenecek
- `test/devir-d4a2-goc.test.mjs`, `test/devir-d4a2-defter.test.mjs`, `test/devir-d4a2-eksik-yol.test.mjs`, `test/devir-d4a2-ice-aktarma.test.mjs` (npm test deseniyle zaten koşuyorsa ek gerekmez —
  ana oturum doğrular).

## 24. Kılavuz metni önerisi (kılavuza dokunulmadı)
- Yıl Sonu Devri › "Devirden sonra": "Devredilen yılın günleri yeni yıl dosyasında kapalıdır: Dönem Kilidi o günlerin altına alınamaz, Excel'den yüklenen çek / taksit satırlarında tarihi
  devredilen yıla düşenler atlanır, devirle gelen açılış satırları (cari, kasa, taksit kartı) düzenlenemez, devirli carinin türü değiştirilemez. Düzeltme gerekiyorsa devri geri alın."

## 25. Commit listesi (taban → uç)
Taban `t252-d4a2-taban` (f8427f47) → uç. Ürün kodunun son commit'i 67e95f72 (9 kod commit'i); üstündekiler yalnız kanıt / rapor ('Kanıt:' önekli — ürün kodu DEĞİŞMEDİ:
`git diff --stat 67e95f72..<uç> -- server client test` boş).
- 65669987f 2.5.2 D4a tur 2: kısa tasarım ve Nasıl bozulur? (iş 0)
- e86a07a83 2.5.2 D4a tur 2: defter rotası — ≤K evrak maddesi bastırma, devir evrak açılışı, açık kalem 519, devir kartı (kart → net pay: genel defter + cari defteri)
- 8648a6b7d 2.5.2 D4a tur 2: göç 58 (G-3 KDV açılışının dönem boyutu) + 59 (G-4 arşiv başvurusu) ve devir sınıflaması aynı commit'te; carisiz devir kartı 127 açılışı
- 31f243b5b D4a tur 2: eksik yollar — Kilidi Aç devir tabanı, Açılış Eşleştirme ≤K, cari türü (S-D4A1-1 = A), açılış vadesi, Kasa Açılışı, devir kartı, Excel çek / taksit ≤K
- 3edd3345e D4a tur 2: defter rotası ve G-3 KDV açılışı kalıcı testi (ortak senaryo kuru koşu, gerçek devir takası, KDV'li şirket; iki saat dilimi)
- d1b78aba8 D4a tur 2: G-4 arşiv başvurusu kalıcı testi (Ocak iadesinin K'de kapalı asıl faturası archive_refs'te)
- 36b36b5a5 D4a tur 2: KDV açılışı satırları ve yeni yıl Mutabakat'ı kalıcı testte (mutant M17 açığı); tasarım notu — uygulananlar, 'bekleyen' kararı
- b54b6a5c7 D4a tur 2: içe aktarma kaydının devir günü yerel gün (01.01 00:30 İstanbul yüklemesi arşiv yılına sayılıyordu; görev 8 ölçümü)
- 67e95f72b D4a tur 2: Kilidi Aç reddi DEVİR NEDEN DURDU düzeninde (devirIletisi; kod, seviye, güvence)
- cd749b537 Kanıt: D4a tur 2 — kesilen turun commit edilmemiş kanıtları ve rapor taslağı (eski kod kırmızısı, iki TZ, komşular, mutasyon, kâhin, sürücü, ölçümler)
- b6c9b4907 Kanıt: D4a tur 2 — sonradan eklenen iki alt testin eski kod kırmızısı (M17 Mutabakat listesi; G-4 'no such table: archive_refs')
- 0050c3fe8 Kanıt: D4a tur 2 — rapor taslağının kesilen düzenlemesi (kanıt dosyalarıyla karşılaştırma düzeltmeleri)
- 83caa3bf7 Kanıt: D4a tur 2 — HIZ parçası istanbul · eski kod · okuma (temiz 100 bin, flock -x)
- ea514dfb6 Kanıt: D4a tur 2 — HIZ parçası istanbul · yeni kod · okuma (temiz 100 bin, flock -x)
- 9229e3711 Kanıt: D4a tur 2 — HIZ parçası istanbul · eski kod · devir (temiz 100 bin, flock -x)
- 2123aaffd Kanıt: D4a tur 2 — HIZ parçası istanbul · yeni kod · devir (temiz 100 bin, flock -x)
- 253cd3e1c Kanıt: D4a tur 2 — HIZ parçası utc · eski kod · okuma (temiz 100 bin, flock -x)
- 5f239d0c1 Kanıt: D4a tur 2 — HIZ parçası utc · yeni kod · okuma (temiz 100 bin, flock -x)
- eda45392f Kanıt: D4a tur 2 — HIZ parçası utc · eski kod · devir (temiz 100 bin, flock -x)
- 286500d6f Kanıt: D4a tur 2 — HIZ parçası utc · yeni kod · devir (temiz 100 bin, flock -x)
- b154f6fc4 Kanıt: D4a tur 2 — rapor §7 HIZ (8 parça, iki TZ; kötüleşen yol yok; GC ek parçası bekleniyor)
- 2aaa8245b Kanıt: D4a tur 2 — rapor §26 yeniden koşu komutları (yeni eski kod kopyası, hız betikleri)
- 31092df21 Kanıt: D4a tur 2 — HIZ ek parçası (GC gözlemli) istanbul · eski kod · okuma
- c595ecf05 Kanıt: D4a tur 2 — HIZ ek parçası (GC gözlemli) istanbul · yeni kod · okuma
- 90c9f595e Kanıt: D4a tur 2 — rapor §7 GC ek koşusu (Takvim ~100 ms yeniden üretilmedi; üç koşu özeti)
- (bu commit) Kanıt: D4a tur 2 — rapor §25 commit listesi, uç, KESİLEN TURUN DEVAMI satırı

## 26. Ana oturumun yeniden koşu komutları
```
cd <ağaç> && git checkout <uç>
for tz in UTC Europe/Istanbul; do HUKUK_LICENSE_URL=http://127.0.0.1:9 node tools/kanit.mjs kos d4a2-yeni-$tz -- env TZ=$tz node --test test/devir-d4a2-goc.test.mjs test/devir-d4a2-defter.test.mjs test/devir-d4a2-eksik-yol.test.mjs test/devir-d4a2-ice-aktarma.test.mjs test/devir-d4a1-modul.test.mjs test/devir-d4a1-goc.test.mjs test/devir-d4b2-takas.test.mjs; done
# eski kod kırmızısı (ikinci devamın kurduğu kopya; /dev/shm yenilenmede silinir — yoksa yeniden kur):
#   git worktree add --detach --no-checkout /dev/shm/d4a2d-eski t252-d4a2-taban && git -C /dev/shm/d4a2d-eski sparse-checkout set server client test tools package.json package-lock.json \
#     && git -C /dev/shm/d4a2d-eski checkout && ln -s /home/user/ofis---y-netimi/node_modules /dev/shm/d4a2d-eski/node_modules
#   yeni dört test dosyasını (test/devir-d4a2-*.test.mjs) kopyaya koy; aynı komut (KANIT adı d4a2-eski-*)
npm run test:kahin-cari; npm run test:kahin-defter
node test/bagimsiz/muhasebe-surucu/kos.mjs --senaryo <devir senaryoları — scratchpad/d4a2/surucu-liste.txt, dört parça> --tz UTC,Europe/Istanbul --paralel 2
# mutasyon: scratchpad/d4a2/mutant.py'deki ROOT (/dev/shm/d4a2-eski/mut) YOK — uçtan yeni bir seyrek kopya kurup ROOT'u ona çevir (ilk ajanın betiği; üzerine yazılmaz, kopyası kullanılır):
python3 -I <kopya>/mutant.py <çıktı.json>
# HIZ (ikinci devam): her parça ayrı, temiz 100 bin'in taze kopyası, özel kilit; parola ortam değişkeninden (betiğe / depoya yazılmaz)
OLCUM_PAROLA=<ölçüm verisinin parolası> flock -x <scratchpad>/olcum.lock bash <scratchpad>/d4a2d/hiz-zincir.sh <TZ> <istanbul|utc>   # 4 parça: eski / yeni × okuma / devir
#   DİKKAT: hiz-parca.sh'de YENI = bu ajanın ağacı, hiz-zincir.sh her parçadan sonra BU ağaca commit + yedek dalına gönderir — ana oturum kendi kopyasında YENI'yi ve commit satırını değiştirir
python3 -I <scratchpad>/d4a2d/hiz-tablo.py docs/kanit/2026-12-03 <istanbul|utc>; python3 -I <scratchpad>/d4a2d/devir-tablo.py docs/kanit/2026-12-03
```

## 27. Kanıt
`docs/kanit/2026-12-03/d4a2-*` (kanıt aracının json / log çiftleri; eski kod `d4a2-eski-kirmizi1..3`; mutasyon; sürücü özetleri; ölçüm çıktıları `d4a2-olc-*`; HIZ `d4a2-hiz-*` — 8 parça + 2 GC ek parçası, §7).
