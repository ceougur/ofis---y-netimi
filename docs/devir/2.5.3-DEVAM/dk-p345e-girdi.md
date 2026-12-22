# DAR KONTROL P345e — KARAR METİNLERİ VE BULGU KAYDI (AYNEN; üretici docs/devir/2.5.3-DEVAM/dkp345e-uret.py)

Karar metinleri kullanıcıya gösterildi; dayanağın bunlar ve programın kendisi. Kaynaklar: docs/2.5.2-IS-LISTESI.md (L satır no), docs/devir/2.5.3-PLAN-TASLAK.md (plan satır no).

## A. Bu turun konusu — önceki dar kontrolün (dk-p345d) üç bulgusu (AYNEN; ana oturum yeniden üretti)

## Kabul (dört bulgu) — önceki dar kontrolün verisi
- senaryo-1 (R1–RA) ve senaryo-5 (X1–X3), yeni kod, iki TZ: kartlar (Ödenen / Kalan / taksit satırları), Alacak Yaşlandırma dilimleri, Gecikmiş, bakiye, Mizan 120 / 128 / 100, Geciken Taksitler devirli = devirsiz. Kalan farklar yalnız kalemin ADI / KAYNAĞI (fatura kalemi 'account' — önceden var, yorum 5). Çıktı: s1-ozet.txt, s5-ozet.txt, kart-karsi.txt.

## BULGU YÜKSEK-1 (GERİLEME) — konu 2, madde (a): "Hangi Taksite" bağlı tahsilattan sonra Taksit İadesi — Alacak Yaşlandırma'da hayalet 'Faturasız Alacak', Toplam Gecikmiş fazla, Nakit Akış'ta fazladan satır, kartta Ödenen / Kalan tutarsız

- Dosya:satır: server/lib/obligation-queue.mjs:1131 (bağlı tahsilatın parçaya giden payı `p.viaParts = toParts(...)` — iade düşülmeden) + :1144-1156 (P345d'nin yeni havuz netlemesi `pool` YALNIZ bağsız payı sınırlıyor; bağlı yolun viaParts'ı iade / ters kayıtla geri alınmıyor) + :1159-1176 (havuz eksiye düşünce yalnız `targeted` geri alınıyor, `viaParts` değil). Görünüm: :1723-1748 (assemble parça ekleme) ve server/lib/receivable-aging.mjs:113-124 (parça kuyruk kalanı).
- Veri Y1: kart 2.000 (Kayıt 01.10.2026; 20.11.2026 ve 20.01.2027, 1.000'er); şüpheli 1.000 (10.12.2026 — 1. taksitin payı, parça `:1t.<taksit>`). K'den sonra 1. taksite BAĞLI 400 (03.01.2027), sonra kartta Taksit İadesi 400 (04.01.2027). Rapor günü 05.01.2027. Bütün adımlar 200.
  - Devirsiz (yeni = eski): Alacak Yaşlandırma VG 1.000 · 31–60 1.000 · Faturasız 0 · Şüpheli 600 · Toplam 2.000; Gecikmiş 400; Nakit Akış "1. taksit (kalan) 400" + "2. taksit 1.000"; kart Ödenen 0 / Kalan 2.000.
  - Devirli ESKİ (t253-p345c): dilimler, Gecikmiş, Nakit Akış devirsizle AYNI (kart 600 / 1.400 — önceki bulgu sınıfı).
  - Devirli YENİ (t253-p345d): VG 600 · 1–30 400 · 31–60 1.000 · Faturasız Alacak 400 · Şüpheli 600; Gecikmiş 400; Nakit Akış "Faturasız Cari Alacağı 400 (20.11.2026)" + "1. taksit (kalan) 400" + "2. taksit (kalan) 600"; kart Ödenen 400 / Kalan 1.600, 1. taksit satırı "Tutar 1.000 · Ödenen 400 · Kalan 1.000" (toplamı tutmuyor).
- Veri Y9: kart 3.000 (01.09; 20.09 / 20.10 / 20.02.2027); şüpheli 2.000 (parçalar 1. ve 2. taksit). 2. taksite BAĞLI 500 (03.01.2027), sonra Taksit İadesi 500 (04.01.2027).
  - Devirsiz: VG 1.000 · 61–90 1.000 · 90+ 1.000 · Faturasız 0; Nakit Akış "2. taksit (kalan) 500" + "3. taksit 1.000"; kart 0 / 3.000.
  - Devirli ESKİ: VG 1.000 · 61–90 1.500 · 90+ 500 (dilim farkı — önceki bulgunun YÜKSEK-2 (b) sınıfı), Faturasız 0; Nakit Akış devirsizle AYNI.
  - Devirli YENİ: VG 500 · 1–30 500 · 61–90 1.000 · 90+ 1.000 · Faturasız 500; Nakit Akış "Faturasız Cari Alacağı 500" + "2. taksit (kalan) 500" + "3. taksit (kalan) 500"; kart 500 / 2.500, 2. taksit "Ödenen 500 · Kalan 1.000".
- Rapor geneli (9 cari): Toplam Gecikmiş devirsiz 7.700 · devirli ESKİ 7.700 · devirli YENİ 8.600; Faturasız Alacak devirsiz 200 · eski 0 · yeni 1.100. Bakiye, Mizan (120 9.400 / 128 6.100 / 100 55.000), cari kartı Gecikmiş ve Toplam üç durumda aynı.
- Karşılıksız çekle aynı (senaryo-10.mjs, cari K1; s10-*.json, s10-ozet.txt): 1. taksite BAĞLI çek 400 (03.01.2027), çek karşılıksız (04.01.2027) — yeni devirli VG 600 · 1–30 400 · 31–60 1.000 · Faturasız 400, Nakit Akış 'Faturasız Cari Alacağı 400' + '2. taksit (kalan) 600', kart 400 / 1.600; devirsiz ve devirli ESKİ VG 1.000 · 31–60 1.000 · Faturasız 0, Nakit Akış '1. taksit (kalan) 400' + '2. taksit 1.000'. Aynı çek BAĞSIZ (K2) yeni kodda devirli = devirsiz (bağsız yol düzeldi). Rapor geneli Toplam Gecikmiş devirsiz 2.000 · yeni devirli 2.400.
- Kök neden (koddan çıkarım; mutantla ayrıştırılmadı): bağlı tahsilat önce taksitin parçasını kapatıyor (viaParts) — iade (ya da karşılıksız çekin ters kaydı) gelince havuz eksiye düşüyor; geri alma yalnız `targeted` payından yapılıyor, parçaya giden pay kapalı kalıyor. Bu fark açılışın payını (openingShare) bağlı tahsilattan düştüğü için iade artık kartın açılışından düşüyor: 1. taksitin açılışla kapanmış payı yeniden açılıyor, parça da 600 açık; kart görünümü aynı taksite iki kez yazıyor, Alacak Yaşlandırma kalemler toplamını bakiyeden küçük bulup farkı 'Faturasız Alacak' diye en eski hareket gününe yazıyor. P345d bağsız yolu (R1 / R2) havuz netlemesiyle düzeltti; bağlı yol aynı netlemeyi almadı. ESKİDE bu veride dilim ve Nakit Akış devirsizle aynıydı (eskide de viaParts netlenmiyordu, kart 600 / 1.400 yanlıştı; ama yaşlandırma parçayı veri tabanı tutarıyla alıp fazlayı en eski kalemden düştüğü için dilim tutuyordu) → GERİLEME bu farkla (openingShare + yaşlandırmanın kuyruk kalanı okuması + assemble'ın parçayı taksite eklemesi) geldi.
- Kullanıcıya etkisi: Alacak Yaşlandırma'da olmayan 'Faturasız Alacak' ve 1–30 Gün; Toplam Gecikmiş fazla; Nakit Akış'ta fazladan "Faturasız Cari Alacağı" satırı ve eksik taksit kalanı; Taksit Kartları'nda iade sonrası Ödenen 400 (devirsizde 0) ve taksit satırı tutarsız. Bakiye / defter / Gecikmiş doğru.
- En küçük düzeltme önerisi: kartın havuzu eksiye düşünce (ya da parçaya giden bütçe hesaplanırken) BAĞLI yolun parçaya giden payı da netlensin — bağlı tahsilatın viaParts'ı iade / ters kayıtla, `targeted` gibi en yeniden geriye azaltılsın (lib/plans.mjs allocate kural 3 ile aynı ilke; devirsiz dosyada iade bağlı payı geri açar). Para çekirdeği → komşulara mutabakat ve güvenilirlik (ders 60). Kural sorusu DEĞİL: karar "devirli = devirsiz".

## BULGU YÜKSEK-2 (GERİLEME) — konu 2, madde (a) / BAŞ MİMAR YORUMU (1): şüpheliye alınmış taksit yeni yılda bölünürse (tutarı küçültülüp yeni taksit eklenirse) parçanın bir kısmı yaşlandırmadan düşüyor, yerine hayalet 'Faturasız Alacak'

- Dosya:satır: server/lib/obligation-queue.mjs:265-278 (withDevir (2b): parça yalnız taksitin GÜNCEL tutarı kadar karta eşleniyor — `take = min(part.left, free)`; artan kısım hiçbir yere eşlenmiyor) + :1723-1748 (assemble: görünüm kalemine `devirCard` parçanın TAMAMI için yazılıyor, karta eklenen ise yalnız eşlenen pay) + server/lib/receivable-aging.mjs:118-121 (`view.devirCard` olan parça kalemi BÜTÜNÜYLE atlanıyor). Aynı atlama server/routes/accounts.mjs:2388 (dueItemOf) — takvim / Vade Takip'te de parça bütünüyle düşer (bu veride şüphesiz kalan olmadığı için görünmedi — DOĞRULANMADI).
- Veri Y3: kart 2.000 (Kayıt 01.10.2026; 20.11.2026 ve 20.01.2027, 1.000'er); şüpheli 1.000 (10.12 — parça `:1t.<1. taksit>` 1.000). Devirden sonra (iki dosyada aynı işlem, hepsi 200): 1. taksit tutarı 1.000 → 600 (vade aynı), yeni taksit 400 (vade 05.12.2026) eklendi; 03.01.2027 karta 300 tahsilat.
  - Devirsiz (yeni = eski): VG 1.000 · 31–60 700 · Faturasız 0 · Şüpheli 700 · Toplam 1.700; Gecikmiş 0; kart 300 / 1.700 (1. taksit 600 · ödenen 300 · kalan 300; 05.12 taksiti 400 açık).
  - Devirli ESKİ (t253-p345c): dilim devirsizle AYNI (VG 1.000 · 31–60 700); kart 1.000 / 1.000 (önceki bulgu sınıfı).
  - Devirli YENİ: VG 1.000 · 1–30 100 · 31–60 600 · Faturasız Alacak 100 · Şüpheli 700; Gecikmiş 0; kart 400 / 1.600 (1. taksit 600 · ödenen 0 · kalan 600; 05.12 taksiti 400 ödenmiş). Parçanın açık kalanı 700, kartın taksitine eklenen 600 — 100 hiçbir kalemde yok, yaşlandırma bakiyeyle farkı 'Faturasız Alacak' diye yazıyor.
  - Rapor geneli (6 cari): Faturasız Alacak devirsiz 0 · yeni devirli 100; 1–30 Gün devirsiz 0 · yeni 100. Bakiye, Mizan, Gecikmiş aynı.
- Kök neden: parça karta taksitin kimliğiyle eşleniyor ama tutarı taksitin bugünkü tutarıyla sınırlanıyor; taksit küçülünce artan pay ne kartta ne carinin kaleminde gösteriliyor (devirCard işareti bütün parçayı gizliyor). Aynı yol, kartın taksitlere bölünmemiş kalanının (`t.<kart>`) yeni yılda taksite dağıtılıp küçülmesinde de açılır (DOĞRULANMADI — koşulmadı).
- Kullanıcıya etkisi: Alacak Yaşlandırma'da olmayan Faturasız Alacak ve yanlış dilim; Taksit Kartları'nda tahsilat yeni eklenen taksitte görünüyor (devirsizde şüpheli 1. taksitte). Gerçekçi iş akışı: davadaki borç için müşteriyle yeniden taksit planı yapılması.
- En küçük düzeltme önerisi: (i) assemble'da `devirCard` yalnız parça BÜTÜNÜYLE karta eşlenince yazılsın; kısmen eşlenen parçanın eşlenmeyen açık kalanı carinin kalemi olarak kalsın (yaşlandırma okuyucusu `view.remaining − karta eklenen pay`ı alsın); ya da (ii) withDevir (2b) taksit küçüldüyse artan payı kartın sonraki taksitlerine sırayla eşlesin (devirsizde şüpheli payı kartın kalan taksitlerinde durur). Para kuralı değil — karar "devirli = devirsiz".
- İlgili ÖNCEDEN VAR (gerileme değil; eski = yeni): şüpheliye alınmış taksit ya da öbür taksit SİLİNİRSE (Y1, Y6) devirli ≠ devirsiz (Y1: devirsiz Gecikmiş 0, 90+ 700; devirli Gecikmiş 300, 31–60 1.000) — parça kimliği silinen taksite bakıyor, parça carinin 'Tahsil Edilecek Borç' kalemine düşüyor. Taksit silme kilitli dönemdeki (≤ K) taksitte de 200 dönüyor (iki dosyada; dönem kilidi denetimi yok — SONRAKİ SÜRÜME). Vade değişikliği (Y2) ve kart kapatma (Y4) yeni kodda devirli = devirsiz (eski Y2'de farklıydı — iyileşme). Kart silme (Y5) iki dosyada 409, cümle açık Türkçe.

## BULGU YÜKSEK-3 (GERİLEME) — konu 2 / BAŞ MİMAR KARARI "2.5.2 ile devredilmiş dosyanın eksiz satırı aynen" ve S-P345D-1 = A: 2.5.2 ile devredilmiş dosyada ikinci devir eksiz şüpheli satırını KALEM (`:1k`) diye yazıyor; ikinci yılın Alacak Yaşlandırma'sında 'Faturasız Alacak' düşüyor

- Dosya:satır: server/lib/devir/plan.mjs:262 `const kalem = piece ? piece[1] !== "f" : kalemli;` (taban t253-p345c:254 `piece[1] === "k"`). Eksiz kimlikte (2.5.2'nin tek satırı, `devir-2026-supheli-<kayıt>`) `piece[1]` tanımsız → `undefined !== "f"` DOĞRU → parça kalem sayılıyor. Aynı dosyanın :236 yorumu "Eksiz kimlik (2.5.2'nin tek satırı) faturasız okunur" diyor; kod tersini yapıyor. Okuyucu server/lib/receivable-aging.mjs:19 KALEM_PIECE `:1k`yı kalem alıyor.
- Betikler: senaryo-12a.mjs (v2.5.2'nin GERÇEK koduyla — /root/destek-ortam/dk-p345d/v252 — dosya kurulur, 2026 verisi girilir, 2026 devri uygulanır; çıktı out/s12a.json), senaryo-12b.mjs (kopyayı yeni / eski kodla açar, 2027 işlemleri + ekranlar + ikinci devir ön izlemesi), senaryo-12c.mjs (12b + ikinci devri UYGULAR, 2028-01-05 sahte saatle Alacak Yaşlandırma ve kart okur). Çıktılar out/s12b-*.json, out/s12c-{yeni,eski}-{utc,ist}.json. İki TZ aynı; bütün adımlar 200, ön denetim durdurur [].
- Veri: cariler E1 / E2 / E3 — 2026'da fatura + kart taksiti + şüpheli (2.5.2 devriyle eksiz 128 satırı); 2027'de tahsilat, E3'te bağlı tahsilat + iade.
  - 2027 ekranları (yeni = eski): E1 [VG 600 · 90+ 1.000 · Gecikmiş 1.000 · Faturasız 600 · Toplam 1.600]; eksiz şüpheli Faturasız sütununda (karar 'aynen' tutuyor).
  - İkinci devir satırları: YENİ `devir-2027-supheli-*:1k` (E1 600 · E2 1.100 · E3 600; vade 01.10.2026 / 01.09.2026); ESKİ aynı tutar ve vadede `:1f`.
  - 2028 Alacak Yaşlandırma (yeni ↔ eski): dilimler aynı (hepsi 90+; Toplam 6.200; Toplam Gecikmiş 6.200; Şüpheli 2.300); 'Faturasız Alacak (dilimlere dahil)' YENİ 1.200 ↔ ESKİ 3.500; cari satırında Faturasız E1 400 ↔ 1.000, E2 400 ↔ 1.500, E3 400 ↔ 1.000. Bakiye ve Gecikmiş aynı.
- Kök neden: P345d'de `t.` eki eklenirken koşul "k mi?" yerine "f değil mi?" diye çevrildi; eksiz kimlik (eki yok) üçüncü durum olarak unutuldu. 2027 ekranı eksizi faturasız gösterdiği hâlde (S-P345D-1 = A 'ikinci devir yılın ekranlarını izler') ikinci devir kalem yazıyor.
- Kullanıcıya etkisi: 2.5.2'de devir yapmış BÜTÜN müşterilerin ikinci devrinden sonra Alacak Yaşlandırma'nın 'Faturasız Alacak' sütunu yanlış (şüpheli pay kaleme kayıyor); taksit ya da fatura yoksa dilim de etkilenebilir (bu veride dilim aynı — hepsi 90+; ayrı dilim farkı DOĞRULANMADI).
- En küçük düzeltme önerisi: `const kalem = piece ? (piece[1] ? piece[1] !== "f" : false) : kalemli;` (ya da `piece[1] === "k" || String(piece[1]).startsWith("t.")`). Test: 2.5.2'nin gerçek koduyla devredilmiş dosyada ikinci devrin şüpheli satır eki `f` (ders 59: bugünkü test bu yanlış kodu geçirir — 2.5.2 eksiz verisiyle ikinci devir yok). Para kuralı değil.

## BULGU DÜŞÜK (SONRAKİ SÜRÜME) — Devir Raporu kalem satırı kart ile faturayı ayırmıyor
- senaryo-7.mjs (s7-kalem-yeni-ist.json): yeni Devir Raporu "V2 Kart Fatura — Karşılık 0,00 TL — Kalemler: 1.000,00 TL (20.11.2026), 500,00 TL (20.11.2026)" — aynı günlü iki kalemden hangisinin taksit, hangisinin fatura olduğu yazmıyor. Tutarlar doğru; yalnız görünüm → SONRAKİ SÜRÜME.

## NE ARA — madde madde
- (a) Dört bulgu ve kenarları, iki TZ, eski kodla: DENENDİ — senaryo-1 (R1–RA), senaryo-5 (X1–X3), senaryo-6 (Y1–Y9: bağlı + iade, bağlı tam, iki kart aynı vade + fatura, kart + Borç Yaz + fatura, kısmen ödenmiş + şüpheli, eski kalem parçası fatura / kart, bağlı düzenle, 2. taksite bağlı + iade), senaryo-8 (taksit sil / vade değiş / böl, kart kapat / sil), senaryo-10 (karşılıksız çek bağlı / bağsız). Devirsiz taraf yeni = eski bütün koşularda (0 fark). Sonuç YÜKSEK-1, YÜKSEK-2.
- (b) KİLİT VE KAYIT BAĞI: DENENDİ — senaryo-9: kilitli dönemdeki tahsilatı düzenle / sil 409 + açık Türkçe cümle (yeni ve eski); kilitten sonra iade ve bağlı tahsilat devirli = devirsiz, veri tabanı satırları okundu. Kilitli dönemde taksit silme 200 (önceden var; senaryo-8) → SONRAKİ SÜRÜME.
- (c) KOMŞULAR: DENENDİ — Devir Raporu JSON / PDF / Excel, Yenile (Aralık düzeltmesiyle), Geri Al ve yeniden devir (senaryo-7; V1 / V2 ekranları kâhinle aynı; devir cümleleri okundu: durdurur [], uyarır yalnız "Önce Aralık Mahsubunu Yapın"); ikinci devir ön izlemesi (senaryo-4: `t.` kimlikleri taşınıyor, sorunlar []); WhatsApp hedefleri next / overdue / lastPayment (senaryo-11: devirli = devirsiz, yeni = eski); 2.5.2 dosyası + ikinci devir (senaryo-12a/b/c → YÜKSEK-3); her senaryoda Vade Takip (dues), Nakit Akış, Geciken Taksitler, Mizan, cari kartı. DENENMEYEN: mobil özet, Ekstre ve Cari Mizanı (defter tabanlı, fark dokunmuyor), 'Tahsil Et' yönlendirmesi, arayüz ekranları (yalnız API).
- (d) TESTLER: eski kırmızı YENİDEN KOŞULMADI (görev metni: farkın kendi testleri koşulmaz; ana oturumda). Ders 59 okumayla: test/devir-p4a-yaslandirma-253.test.mjs p345dVeri / BEKLENEN_D (R1, R2, R6–R9, X1, X2, C) bağlı + iade, bağlı karşılıksız çek, taksit tutarı değişimi / bölme ve 2.5.2 eksiz satırla ikinci devir içermiyor → YÜKSEK-1, -2, -3'ün yanlış kodu bu testi GEÇİRİR. Mutant koşulmadı.

## BAŞ MİMAR YORUMLARI — değerlendirme
- (1) `t.` kimliği ve okuyucuları: ayrıştırıcılar (plan, general-ledger, obligation-input) `t.` ekini doğru okuyor; Yenile, Geri Al, ikinci devir ön izlemesi temiz (senaryo-4 / 7). AMA taksit bölününce parça kısmen eşleniyor (YÜKSEK-2) ve eksiz kimlik kalem sayılıyor (YÜKSEK-3); taksit silinince devirli ≠ devirsiz (ÖNCEDEN VAR, eski = yeni).
- (2) Parçanın karta eklenip carinin kaleminden gizlenmesi: parça karta TAMAMEN eşlenince doğru (Y2, Y3/Y4/Y7 iyileşti); kısmen eşlenince gizleme fazla (YÜKSEK-2); iade sonrası bağlı yol (YÜKSEK-1). WhatsApp hedefleri aynı.
- (3) Bağlı tahsilatın şüpheli taksite gitmesi: tam bağlı tahsilat (Y2, 1.000) 200 ve devirli = devirsiz; Geciken Taksitler aynı; iade / karşılıksız sonrası YÜKSEK-1.
- (4) Girdide ÖNCEDEN VAR denen sınıf: eski = yeni gördüm; ayrıca yeniden ayrıştırmadım.
- (5) Kalem adı / kaynağı ('Tahsil Edilecek Borç' ↔ fatura): değişmedi, önceden var (R5, RA, Y3, Y4, Y6); R9'da 400 fatura kalanı yeni kodda 'Tahsil Edilecek Borç' olarak görünüyor (eskide hiç görünmüyordu) — tutar doğru.
- (6) Eski kalem parçası verisi kurulabiliyor mu: kuruldu (Y6 fatura, Y7 kart); yeni devirli = devirsiz.

## DOĞRULANMADI
- Kartın taksitlere bölünmemiş kalanı (`t.<kart>`) yeni yılda küçülünce YÜKSEK-2'nin aynı yolu (koşulmadı).
- YÜKSEK-2'de Vade Takip / takvimde parçanın kaybı (bu veride şüphesiz kalan yoktu).
- YÜKSEK-3'te dilim farkı (bu veride hepsi 90+).
- X1 'öne al' davranışının mutantla ayrıştırılması; YÜKSEK-1 kök nedeninin mutantla ayrıştırılması (koddan çıkarım).

## DENENMEYEN
- Farkın kendi testleri, tam npm test, kâhin koşucuları, mutabakat / güvenilirlik, e2e yığını (görev metni gereği). Mobil özet, arayüz ekranları, Ekstre, Cari Mizanı, Tahsil Et yönlendirmesi.

## SONRAKİ SÜRÜME
- Kilitli dönemdeki (≤ K) taksit silme 200 dönüyor (iki dosyada; önceden var).
- Devir Raporu kalem satırında kart / fatura ayrımı (DÜŞÜK).

ANA OTURUM YENİDEN ÜRETTİ (17.12.2026; dk-p345d'nin senaryo-6 / 8 / 10 / 12a / 12c betikleri ana oturumun KENDİ kopyasında; o turun kodu t253-p345d, ondan önceki t253-p345c, 12a v2.5.2'nin GERÇEK koduyla; TZ=UTC ve Europe/Istanbul; iki TZ AYNI). Alacak Yaşlandırma cari satırı [Vadesi Gelmemiş · 1–30 · 31–60 · 61–90 · 90+ · Faturasız · Şüpheli · Toplam]:
- Y1 (1. taksite BAĞLI 400 + Taksit İadesi 400): devirsiz [1.000 · 0 · 1.000 · 0 · 0 · 0 · 600 · 2.000]; t253-p345d devirli [600 · 400 · 1.000 · 0 · 0 · 400 · 600 · 2.000]. Taksit Kartları devirsiz Ödenen 0 / Kalan 2.000; t253-p345d 400 / 1.600 (1. taksit 1.000 · ödenen 400 · kalan 1.000 — Tutar ≠ Ödenen + Kalan).
- Y9 (2. taksite BAĞLI 500 + Taksit İadesi 500): devirsiz [1.000 · 0 · 0 · 1.000 · 1.000 · 0 · 1.500 · 3.000]; t253-p345d [500 · 500 · 0 · 1.000 · 1.000 · 500 · 1.500 · 3.000].
- K1 (1. taksite BAĞLI çek 400 → karşılıksız): devirsiz [1.000 · 0 · 1.000 · 0 · 0 · 0 · 600 · 2.000]; t253-p345d [600 · 400 · 1.000 · 0 · 0 · 400 · 600 · 2.000].
- Y3 (devirden sonra 1. taksit 1.000 → 600 + yeni 400'lük taksit 05.12.2026; 03.01.2027'de karta 300): devirsiz [1.000 · 0 · 700 · 0 · 0 · 0 · 700 · 1.700]; t253-p345d [1.000 · 100 · 600 · 0 · 0 · 100 · 700 · 1.700]; kart devirsiz 300 / 1.700, t253-p345d 400 / 1.600.
- ÖNCEDEN VAR (t253-p345c'de de): taksit silme — devirsiz [1.000 · 0 · 0 · 0 · 700 · 0 · 700 · 1.700] Gecikmiş 0, devirli [700 · 0 · 1.000 · 0 · 0 · 0 · 700 · 1.700] Gecikmiş 300.
- E1–E3 (2.5.2 ile devredilmiş dosya; ikinci devir 31.12.2027): t253-p345d şüpheli satırları ':1k' (t253-p345c ':1f'); 2028 'Faturasız Alacak' t253-p345d 1.200, t253-p345c 3.500.

ORTAK İLKE (S-DKP345D-FREN = A ile kullanıcıya gösterilen son düzeltme turunun ölçüsü): devirli dosya, aynı işlemleri görmüş DEVİRSİZ eşiyle Alacak Yaşlandırma, Gecikmiş, Nakit Akış, takvim / Vade Takip, Geciken Taksitler, Taksit Kartları ve Mizan 120 / 128 / 129'da AYNI görünür; devirsiz dosyanın davranışı değişmez.

## B. Kullanıcı kararları (sorular ve yanıtlar; AYNEN)

- S-DKP345D-FREN (SORULDU 17.12 06:17 UTC → YANITLANDI 17.12 ~06:25 UTC, kullanıcı AYNEN: "ÖNERİNİ UYGULA, SON DÜZELTME TURUNU YAPACAK AJAN MAXIMUM ÇABA EFORUYLA ÇALIŞSIN" → A; P345e ajanının eforu max — YALNIZ o; ders 46 / 53 — yanıt BEKLENİR, 5 dk yetkisi yok): borç sırası ailesinde dar kontrol üst üste ÜÇÜNCÜ kez gerileme buldu (dk-p345b, dk-p345c, dk-p345d). A (ÖNERİ): SON bir tur P345e — üç bulgu + düzeltme ajanı devirli ↔ devirsiz karşılaştırmasını tek tek veriyle değil İŞLEM MATRİSİYLE kalıcı teste bağlar (bağlı / bağsız tahsilat, iade, karşılıksız çek, taksit tutarı değiştir / böl / sil, fatura, 2.5.2 dosyası, ikinci devir; her birinde yaşlandırma dilimleri, Faturasız, Gecikmiş, Nakit Akış, kart devirsizle aynı); sonra dar kontrol; o da gerileme bulursa A'nın yerine B uygulanır. Bedel ~3–4 saat. B: yalnız YÜKSEK-3 (tek satır; 2.5.2 ile devir yapmış her müşteriyi etkiler) düzeltilir; YÜKSEK-1 / 2 BİLİNEN SINIR (bakiye, Mizan, cari Gecikmiş doğru; yanlış olan yaşlandırma dilimi, 'Faturasız Alacak', Nakit Akış satırı ve kart Ödenen — yalnız devirden sonra bağlı tahsilata iade / karşılıksız ya da şüpheli taksitin bölünmesinde). Bedel ~1 saat. C: Uç durum böyle kalsın (BİLİNEN SINIR) — üçü de olduğu gibi kalır.

- S-P345D-1 (SORULDU 17.12 → YANITLANDI 17.12 04:39 UTC, kullanıcı AYNEN: "Önerini uygula" → A; program zaten A — kod değişmez; devirsiz dosyanın ikinci devir planının 2027 ekranından farklı dağıtması dk-p345d'ye baş mimar yorumu olarak verilir, ayrı bulgu; ders 43 — yanıt BEKLENİR): ikinci devirde kapama sırası. Veri W3 (R9 benzeri: kart 2.000 + aynı vadeli fatura 1.000, şüpheli faturada; 2027'de karta 400 tahsilat; ikinci devir 31.12.2027). Yeni kod: ikinci devir yılın kendi ekranlarını izler — 2. taksit 600 ve fatura kalanı 400 ayrı Açık Kalem (vade 20.11.2026); 2027 ekranları devirli = devirsiz. Devirsiz dosyanın tek devri ise 2. taksit 1.000, fatura kalanı Borç Toplamı içinde (eski kodda da böyle; devirsiz planın kuyruğu 2027 ekranından farklı dağıtıyor — kök neden okunmadı). Toplam taşınan, bakiye, 120 / 128, şüpheli 600 her durumda aynı. A (ÖNERİ): ikinci devir yılın ekranlarını izler (yeni davranış); devirsiz planın ekrandan farkı ayrı bulgu olarak incelenir. B: ikinci devir devirsiz planla aynı olur (plan / plan okuyucusuna ayrı kural). C: Uç durum böyle kalsın (BİLİNEN SINIR). Yaygın programlarda nasıl: okunmadı.

- S-DKP345C-1 (SORULDU 17.12 → YANITLANDI 17.12 ~03:30 UTC, kullanıcı AYNEN: "Önerini uygula" → A; ders 43 — yanıt BEKLENİR): devirden sonra şüpheliye alınmış taksitine tahsilat gelen kart Taksit Kartları'nda nasıl görünsün? Örnek R8 (kart 2.000; 1. taksit 1.000 şüpheliye alınıp devredildi; yeni yılda karta iki tahsilat toplam 800): devirsiz Ödenen 800 / Kalan 1.200; bugünkü yeni kod 1.000 / 1.000 (girilen 800 kartta görünmez); eski kod 1.800 / 200. Bakiye (1.200) üçünde aynı. A (ÖNERİ): devirsiz gibi — 800 / 1.200. B: bugünkü yeni hâl. C: Uç durum böyle kalsın (BİLİNEN SINIR). Yaygın programlarda nasıl: okunmadı.

- S-DKP345C-FREN (SORULDU 17.12 → YANITLANDI 17.12 ~03:30 UTC, kullanıcı AYNEN: "Önerini uygula" → A; ders 46 / 53 — yanıt BEKLENİR, 5 dk yetkisi yok): borç sırası ailesinde iki dar kontrol üst üste gerileme verdi. A (ÖNERİ): tek tur P345d — YÜKSEK-1 (parça kalem kimliğiyle eşlensin), YÜKSEK-2 (bağlı tahsilatın artanı önce öbür parçalara; yaşlandırma parçanın kuyruk kalanıyla), ORTA-1 (parça adı / kaynağı taksitten), S-DKP345C-1 yanıtı; kabul verisi dar kontrolün R6 / R8 / R9 / X1 / X2 verileri (düzeltme ajanının değil); sonra yeni dar kontrol. B: P345c geri alınır (t253-p345b'de kalınır; S-DKP345B-1 = A BİLİNEN SINIR, dk-p345b ORTA-1 açık kalır). C: P4a ailesinin tamamı (şüpheli satırın kalemlere bölünmesi) 2.5.4'e; 2.5.3 t253-p345 öncesi davranışla (devirli yaşlandırma dilim farkı BİLİNEN SINIR).

- S-DKP345B-1 (SORULDU → YANITLANDI 14.12 03:49 UTC, kullanıcı AYNEN: "Önerini uygula" → A; ders 43 — devirden sonra taksit tahsilatının kapama sırası; dk-p345b ÖNCE-1, ana oturum iki TZ yeniden üretti): taksit kartının (taksitler 20.11.2026 ve 20.01.2027, 1.000'er) 1. taksiti şüpheliye alınıp devredildi; yeni yılda karta 400 taksit tahsilatı girildi. Devirsiz dosyada 400 gecikmiş şüpheli 1. taksidi kapatır (Gecikmiş 0, VG 1.000 · 31–60 600). Devirli dosyada (eski ve yeni kod aynı) 400 gelecek 2. taksidi kapatır (VG 600 · 31–60 1.000; cari kartında Gecikmiş 400; Nakit Akış'ta ayrıca 400 'Tahsil Edilecek Borç'). Toplam 1.600 iki dosyada aynı. A (ÖNERİ): karta gelen taksit tahsilatı önce şüpheliye (128) alınmış taksit parçasını kapatsın — devirli = devirsiz, F-4 = A ile aynı yön. B: bugünkü gibi kalsın. C: Uç durum böyle kalsın (BİLİNEN SINIR). Yaygın programlarda nasıl: okunmadı.

KULLANICI YANITI (14.12.2026, AYNEN: "Önerini uygula") → S-DKP345B-1 = A.

BAŞ MİMAR KARARI (17.12.2026; kullanıcıya gösterildi, değiştirebilir): P345d iki dosyaya daha dokundu ve ikisi kabul edildi — (1) genel defterin devir kimliği ayrıştırması yeni parça kimliği biçimini (kart payı ':<n>t.<taksit kimliği>'; fatura payı 'k', faturasız pay 'f' aynen) tanıyor, yoksa devir 'Devir Denetimi Tutmadı' ile duruyordu; (2) cari ekranının vade kalemi okuyucusu devrin kart parçasını atlıyor (parça kartın taksitinde gösterildiği için). Parça kimliği biçimi önceki turda yayımlanmamıştı; 2.5.2 ile devredilmiş dosyanın eksiz satırı AYNEN (faturasız okunur); göç yok.

## C. Önceki turların kararları (bağlam; DEĞİŞMEZ)

### Plan — P4a ve F-4 (plan 278–283, 456–466)
**P4a — Devirli yaşlandırma dilimleri** (F-4 yanıtına bağlı; C seçilirse paket YOK)

- B: 235, 236, 228.

- Alan: `server/lib/receivable-aging.mjs`, `server/lib/devir/apply.mjs` + `renew.mjs` + `report.mjs` (şüpheli devir satırının kalemlere bölünmesi).

- Beklenen: F-4 yanıtı + devirsiz dosya (BM-UD4586-DVR-1 = A); B 235–236 örnek sayıları; KB-2.

- Toplam 4–8 saat (S-BRLD-2 devir uygulamasına dokunur — büyükse ikiye: dilim hesabı / devir satırı bölme).

- Çakışma: P2 (renew), P3a (report), P5 (apply).

**F-4 (ders 43) — devirden sonraki iki yaşlandırma dilimi (S-BRLD-1, S-BRLD-2 — B'de "2.5.3'te yeniden sorulur").**

- S-BRLD-1. Örnek: 16.12.2026'da açık alıştan iade 120; rapor günü 05.01.2027 → devirli dosyada "1–30 Gün", devirsiz dosyada "Vadesi Gelmemiş"

  (devirsizin cari kartı 120'yi gecikmiş gösteriyor; bakiye ve defter ikisinde de aynı).

  - **A (öneri):** belge günü esas — devirsiz de "1–30 Gün" (rapor kartla uyumlu). Mali müşavir görüşü: A yönü.

  - B: devirli de "Vadesi Gelmemiş" (devirsizin bugünkü hâli).

  - C: Uç durum böyle kalsın (BİLİNEN SINIR).

- S-BRLD-2. Örnek: 1.000 (20.08) + 1.000 (20.11), şüpheli 1.500, rapor 05.01.2027 → devirsiz 90+ 1.000 / 31–60 1.000; devirli 90+ 1.500 /

  31–60 500 (toplam, gecikmiş, bakiye aynı).

  - **A (öneri):** şüpheli devir satırı kalemlere bölünür (devir, Devir Raporu, Devri Yenile) — devirli = devirsiz. Mali müşavir: VUK 323 A'yı

    destekler. Bedeli P4a'nın büyük kısmı (devir uygulamasına dokunur).

  - B: devirsiz de şüpheliyi en eski kaleme yığar.

### İş listesi B 236 ve kararlar S-BRLD-2 / BM-SORU-46 (F-4 = A) (L 236, 362, 869)
- BİLİNEN SINIR (S-BRLD-2 = C; kullanıcı 11.12.2026 03:47 UTC, AYNEN: "önerilerini uygula"; D BM-SORU-32): şüpheli alacak payı birden çok kaleme düşen caride devirden sonra Alacak Yaşlandırma dilimleri farklı dağılır (örnek: 1.000 (20.08) + 1.000 (20.11), şüpheli 1.500, rapor günü 05.01.2027 — devirsiz 90+ 1.000 / 31–60 1.000; devirli 90+ 1.500 / 31–60 500: şüpheli devir satırı en eski kalemin günüyle); toplam, Toplam Gecikmiş, Şüpheli sütunu, kart bakiyesi ve gecikmiş devirli = devirsiz. 2.5.3'te A önerisiyle (şüpheli devir satırı kalemlere bölünür — devir, Devir Raporu, Yenile) yeniden sorulur; mali müşavir: VUK 323 A'yı destekler, 2.5.2 için C kabul edilebilir.

- S-BRLD-2 (YANITLANDI 11.12.2026 03:47 UTC = C (öneri — uç durum: böyle kalır, BİLİNEN SINIR; A 2.5.3'te yeniden sorulur) — kullanıcı AYNEN: "önerilerini uygula"; D BM-SORU-32, iş listesi B; en son 11.12.2026 03:30 UTC ara raporun son iletisinde yeniden gösterilmişti; SORULDU 11.12.2026 00:29 UTC; en son 11.12.2026 ~01:30 UTC turun son iletisinde S-MS-1 ile birlikte yeniden gösterildi — mali müşavir: VUK 323 A'yı (kalem bazlı) destekler, 2.5.2 için C kabul edilebilir; yanıt beklendi, ders 43 — 5 dk yetkisi uygulanmadı — 3 saatlik ara raporun (ortam alarmı 00:22) SON iletisinde beş soru birlikte [DÜZELTME: 00:24 UTC'de kaydedilmişti, ama o ileti kapsayıcı ~00:24 UTC'de yeniden başlayınca kullanıcıya GİTMEDİ; soruluş anı 00:29 UTC, 5 dk yetkisi bu andan sayılır] (S-DKSON-1, S-BRLD-1, S-BRLD-2, KS39-1, S-HIZ-BRL-1), her biri seçenekler ve öneriyle; ders 43 — 5 dk yetkisi UYGULANMAZ, yanıt beklenir; ÖNCE SORULACAK 10.12.2026 21:54 UTC — turun son iletisinde sorulacak; ders 43, 5 dk yetkisi UYGULANMAZ; D BM-BIRLESIK-D-R): şüpheli alacak payı birden çok kaleme düşen caride devirden sonra Alacak Yaşlandırma dilimleri. Veri: 1.000 (20.08) + 1.000 (20.11), şüpheli 1.500, rapor 05.01.2027. Devirsiz: 90+ 1.000 / 31–60 1.000; devirli: 90+ 1.500 / 31–60 500 (şüpheli devir satırı en eski kalemin günüyle — bu turun 'asıl gün' düzeltmesi; tur öncesinde şüpheli 1.500 1–30'a düşüyordu). Toplam, Toplam Gecikmiş, Şüpheli sütunu, kart bakiyesi ve gecikmiş: devirli = devirsiz. A: şüpheli devir satırı kalemlere bölünerek yazılır (devir satırı yapısı değişir — devir, Devir Raporu, Yenile; 2.5.3). B: en eski gün (programın bugünkü davranışı) kural olarak kalır. C (ÖNERİ — uç durum): böyle kalsın, BİLİNEN SINIR; A 2.5.3'te yeniden sorulur. Yaygın programlarda: okunmadı. Yanıt birleşik ağacı BEKLETMEZ.

- BM-SORU-46 (KULLANICI KARARI 11.12.2026 19:56 UTC; AYNEN: "önerilerinin hepsini uygun"): 2.5.3 plan taslağının sekiz sorusu ÖNERİYLE yanıtlandı — F-1 = B (Gider Ödemesi kodu Ödeme Hatırlatma ile 2.5.4'te, BM-PG-2 sırasıyla; 2.5.3'te yalnız kılavuz hap bilgisi), F-2 = A (2.5.4 Ödeme Hatırlatma + Gider Ödemesi, 2.5.5 Gelir Tablosu / Bilanço), F-3 = A (2.5.3 = ÇEKİRDEK: P00, KB-1, KB-2, P0, P1, P2, G1, P3a, P3b, P4a, P4b; kalan paketler kesme sırasıyla 2.5.4 listesine; çekirdek bitince bitiş çizgisi kuralları 2.5.3'e de), F-4 = A (S-BRLD-1 = A belge günü esas; S-BRLD-2 = A şüpheli devir satırı kalemlere bölünür — ders 43, kullanıcının kendi iletisi), F-5 = A (2.5.2'de yazılmış iadelerin kestiği taksit kaydı güncellemede olay sırasından yeniden kurulur, sonuç 2.5.1 ile aynı; okunamayan dosyada B'ye düşülür ve söylenir — ders 43), F-6 = A (mali müşavir kör noktaları 2.5.3'te yalnız inceleme), F-7 = A (Diğer Gider varsayılanı 659 kalır, formda 770 ipucu — ders 43), F-8 (a) = A (devirde defter türü şirket ayarından arşive), (b) = A (Muhasebe rolü Devir Raporu'nu okur). BAŞ MİMAR YORUMU (kullanıcıya gösterilir, değiştirebilir): bu ileti F-3 = A ile kapsamı da onayladığı için 2.5.3 PLANI ONAYLI sayılır; kod yine 2.5.2 PR'ı birleşip Açık iş 2.5.3'e geçince başlar. H-2 kör noktası (2.5.2 ile devredilmiş, S-KDVB-1 yoluna düşmüş dosyayı tanıyan uyarı) plan onayından önceki iletide gösterildi; 2.5.3'te ayrı soru olarak açılır.
