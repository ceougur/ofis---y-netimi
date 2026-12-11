#!/usr/bin/env python3
# 2.5.2 D4c TUR 4 görev metni — DEVİR YERİ (BM-D5T3-1 (6): eski D4a TUR 14 kapsamı İKİYE bölündü; bu yarı DEVİR ÖN DENETİMİ / İLETİLER / SIFIRLAMA / KDV, öbür yarı D4a TUR 14 — d4a14-uret.py; ikisi paralel, aynı taban).
# Sıra: 0 → B1 (MUTLAKA) → yanlış neden → F → K → K1 → KDV (D5 TUR 2 §15) → cari adı / belge no → Sırayla Mahsup Et → Mahsup Et devir kalemi (doğrula) → O2 iki şirket; sonra kanıt.
# TABAN: t252-d4a14-taban = t252-snm8 (D4a TUR 14 ile AYNI).
# Kararlar iş listesinden AYNEN (d4a14-uret.py'nin çekim bölümü AYNEN — o da d5t3 / d5t2 / d4c2 / d4a13 … zincirini çeker).
# Ana oturum, 05.12.2026. Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/d4c4-uret.py
ANA = '/home/user/ofis---y-netimi'
_d4a14 = open(ANA + '/docs/devir/2.5.2-DEVAM/d4a14-uret.py', encoding='utf-8').read()
_son = 'BASLATMA = {'
assert _d4a14.count(_son) == 1, 'd4a14 çekim bölümü bulunamadı'
exec(_d4a14[:_d4a14.index(_son)])  # TABAN, UC, BM_D5T3_1, BM_D4A13_1, BM_DKA1213_1, BM_D4C3_1, BM_SORU17/19, _rb, hazirlik, kurallar, rapor, _is_mahsup …

R13_BULGU = _rb('t252-d4a13-uc', 'd4a13-rapor.md', 'YENİ BULGU')
R13_O2M = _rb('t252-d4a13-uc', 'd4a13-rapor.md', 'O2 — MUTABAKAT DEĞERLENDİRMESİ')
R13_DOG = _rb('t252-d4a13-uc', 'd4a13-rapor.md', 'DOĞRULANMADI')
R_D4C3_10 = _rb('t252-d4c3-uc', 'd4c3-rapor.md', '10. BAŞ MİMAR KARARI GEREKİYOR')
R_D5T2_15 = _rb('t252-d5t2-uc', 'd5t2-rapor.md', "15. 'D4c TUR 3'E'")
R_D5T2_7 = _rb('t252-d5t2-uc', 'd5t2-rapor.md', '7. F TABLOSU')
assert 'Devir Denetimi Tutmadı' in R13_BULGU and 'createLockGuide' in R_D4C3_10 and 'kilit: {onceki' in R_D5T2_15, 'rapor bölümleri beklenmedik'

BASLATMA4 = {
    'taban_ne': "ana oturumun sınama birleşimi t252-snm8 (= t252-snm7 + D5 TUR 3 ucu 15e4ba0ae; çakışmasız, sunucu farkı YOK). t252-snm7 = 5ac280c87 = KİLİT 4b-2 / 4b-3 / 4b-4 + D4c TUR 2 / TUR 3 + D5 TUR 2 + KC-36 + H1 sınama ağacı (DALGA 1). Ana oturum KİLİT 4b-4'ü bu ağaçta yeniden koştu: ajanla BİREBİR; tam npm test parçaları SÜRÜYOR; DALGA 1 çalışma dalına girince bu taban oraya taşınır (aynı kod). AYNI TABANDAN paralel D4a TUR 14 çalışıyor.",
    'calisan': "ÇALIŞAN PARALEL AJAN (dokunma): D4a TUR 14 (aynı taban; yedek dalı claude/ajan-252-d4a14; kopyaları /dev/shm/d4a14-*). YAZDIĞI (sen YAZMAZSIN): `server/lib/accounts.mjs`, `server/routes/accounts.mjs`, `server/routes/plans.mjs`, `server/lib/account-lines.mjs`, `server/lib/account-collections.mjs`, kayıt tahsilatı okuyucuları, `server/lib/obligation-input.mjs`, `server/lib/receivable-aging.mjs`, `server/lib/bank/accounts.mjs`, `server/lib/bank/pos.mjs`, `server/lib/integrity.mjs`, `server/lib/devir/open-items.mjs`; `server/lib/devir/plan-reader.mjs` / `apply.mjs`'te POS bekleyen, iade alacağı kalemi, iade ↔ kart bağı ve asıl hareket günü blokları; `preflight.mjs` / `iletiler.mjs`'te 'pos-bekleyen' durdurması ve iletisi; göç 64. Ana oturumun kopyaları /dev/shm/ana-* (dokunma). DALGA 1 dar kontrol ajanı (başlarsa) yalnız OKUR. Eski ajan ağacı `.claude/worktrees/agent-aa660861cba7cd284`, `/dev/shm/rclone-vfscache`, `/tmp/kahin-*` — DOKUNMA.",
    'kuru_hedefler': "`claude/epic-thompson-w0lc2l` (bitişte `git fetch origin claude/epic-thompson-w0lc2l` — arada DALGA 1 birleşimi gelmiş olabilir) ve `origin/claude/ajan-252-d4a14` (paralel D4a TUR 14 — `git fetch origin claude/ajan-252-d4a14`; yoksa 'gönderim yok' yaz) — çakışma varsa SENİN tarafını daralt",
}
_d = open(ANA + '/docs/devir/2.5.2-DEVAM/d4a14-uret.py', encoding='utf-8').read()
_g = dict(globals())
exec(_d[_d.index('BASLATMA = {'):_d.index('D4A14 = f"""')], _g)
ORTAM4 = _g['BASLATMA']['ortam'].replace('paralel D4c TUR 4 de aynı makinede', 'paralel D4a TUR 14 de aynı makinede')

_m = _is_mahsup()
assert _m.startswith("3. 'SIRAYLA MAHSUP ET'"), _m[:40]
IS8 = '8.' + _m[2:]

D4C4 = f"""Sen DestekOfis projesinde 2.5.2'nin D4c TUR 4 kod ajanısın (DEVİR YERİ — kullanıcı 02.12.2026: "devir işine hep bir ajan çalışacak şekilde yapalım"; 04.12.2026: "en az 1 ajan ... birbirine dokunmayan devir adımlarına diğer ajanları verebilirsin"; eforun high). Bu tur eski D4a TUR 14 kapsamının DEVİR ÖN DENETİMİ / İLETİLER / SIFIRLAMA / KDV yarısıdır (BM-D5T3-1 (6)); öbür yarısını (cari / para çekirdeği: POS bekleyen, iade alacağı, kilitli Excel kartı) AYNI ANDA D4a TUR 14 yapıyor. İŞİN: 2.4.9'da kilitlenmiş dosyada Kural Farkı Düzeltme Fişi'nden sonra devrin 519 ayna farkıyla durması (BM-D4A13-B1); Devri Yenile'nin yanlış nedeni; devirli sıfırlamanın kilit yanıtı (F); ön denetimin kilit cümlesinin tek yerden gelmesi (K); 'Bugün' hesaplarında devir açılışı (K1 kökü); KDV Özeti / KDV Mahsup Fişi'nin devirle ilgili iki eksiği; çakışma iletisinde cari adı / belge no; 'Sırayla Mahsup Et'; Mahsup Et'te devir kalemi (doğrulama); sıfırlamanın iki şirkette doğrulaması. Programın kodunu yazarsın; kâhin dosyalarını okumazsın.

{hazirlik(taban=TABAN, taban_ne=f"{UC} — {BASLATMA4['taban_ne']}")}
3. Sonra oku (kendi ağacında): D4a TUR 13 raporu `{DEVAM}/d4a13-rapor.md` (YENİ BULGU, O2 bölümleri, DOĞRULANMADI — aşağıda AYNEN; yeniden üretim betiği `docs/kanit/2026-12-04/d4a13-o1/bulgu-a/` — bulgu-a.sh + devir-a-bulgu.mjs); D4c TUR 3 raporu `{DEVAM}/d4c3-rapor.md` (§10 aşağıda AYNEN — K ve K1 yamaları; §0, §4, §15 — 001 Yenile'nin test düzeneği) ve `{DEVAM}/d4c3-tasarim.md`; D5 TUR 2 raporu `{DEVAM}/d5t2-rapor.md` (§7 F TABLOSU ve §15 aşağıda AYNEN); D5 TUR 3 raporu `{DEVAM}/d5t3-rapor.md` (§13 — 2. madde yanlış neden; not defterindeki betik `{SP}/d5t3/iki-yenile-deneme.mjs` ve günlükleri `{SP}/d5t3/iki-yenile*.log` — YALNIZ OKU, kendi klasörüne kopyala); TUR 11 / TUR 12'nin 'Sırayla Mahsup Et' metni (`{DEVAM}/d4a12-istem.txt`, `{DEVAM}/d4a11-tasarim.md`). KOD: devir (`server/lib/devir/*.mjs`, `server/routes/devir.mjs`; iletiler `server/lib/devir/iletiler.mjs`; ön denetim `server/lib/devir/preflight.mjs`), Dönem Kilidi (`server/routes/ledger.mjs` lockGuide), Kasa / Genel Bakış özetleri (`server/lib/bank/money-lines.mjs`, Genel Bakış'ın K1 bloğu), sıfırlama (`server/app.mjs` resetData), KDV (`server/routes/tax.mjs`, `client/assets/hof-tax.js`), Mahsup Et (`server/routes/invoices.mjs` offsets), devir test yardımcısı `test/fixtures/devir-d4a-yeni-yil.mjs`.

## DOSYA SINIRI
YAZAR: `server/lib/devir/preflight.mjs` ve `server/lib/devir/iletiler.mjs` ('pos-bekleyen' durdurması ve iletisi HARİÇ — D4a TUR 14'ün), `server/routes/devir.mjs`, `server/lib/devir/plan-reader.mjs` / `apply.mjs` / kural farkı devir okuyucusu (YALNIZ B1'in kökü ve 001 takası — D4a TUR 14'ün blokları HARİÇ), `server/lib/lock-guide.mjs` (yeni — K), `server/routes/ledger.mjs` (YALNIZ lockGuide'ın taşınması — K; davranış AYNEN), `server/lib/bank/money-lines.mjs` (YALNIZ summary SQL'inin 'Bugün' CASE'leri — K1), Genel Bakış'ın K1 bloğu (`server/lib/insight/overview.mjs` ya da bloğun bulunduğu dosya — YALNIZ o blok), `server/app.mjs` (YALNIZ resetData'nın yanıtı ve denetim kaydı — F), `server/routes/tax.mjs` (YALNIZ KDV Özeti'nin 'önceki yıllar mahsupsuz' alanı, arşiv döneminde KDV Mahsup Fişi reddi, 'Sırayla Mahsup Et' ucu), `client/assets/hof-tax.js` (YALNIZ KDV Özeti / KDV Mahsup Fişi ekranındaki düğme, onay, sonuç penceresi, pasif neden ve bilinen fark cümlesi), `client/assets/hof-ui.css` (YALNIZ var olan sınıflar yetmezse — ders 57), `server/lib/permissions.mjs` (YALNIZ yeni ucun yetki eşlemesi), `server/routes/invoices.mjs` (YALNIZ İş 9 KOŞULLUYSA — Mahsup Et'in devir kalemini tanıması, ≤ ~40 satır), `server/lib/migrations.mjs` (YALNIZ göç 65 — gerekirse); testler ve fikstürler (`test/**`, `test/bagimsiz/**` HARİÇ).
YAZILMAZ (yalnız OKU): paralel D4a TUR 14'ün dosyaları (aşağıda 'ÇALIŞAN PARALEL AJAN'); `server/lib/obligation-queue.mjs`; `server/lib/ledger-opening.mjs` ve `server/lib/general-ledger.mjs` (eski kural ayrımının TEK kaynağı); `server/lib/financial-statements.mjs`; `client/**` (hof-tax.js / hof-ui.css HARİÇ; devir ekranı `client/assets/hof-devir.js` D5'in — ekran gerekirse raporun 'D5'E' başlığına); kâhin ve sürücü (`test/bagimsiz/**`); `.github/**`, `package.json`, `tools/**`.
DOSYA SINIRI DIŞINDA KALIRSA KODLAMA: bir iş yukarıdaki YAZILMAZ dosyalarından birine dokunmadan yapılamıyorsa DUR — 'BAŞ MİMAR KARARI GEREKİYOR' (neden, hangi satır, en küçük değişiklik önerisi + öneri yaması ve öneri testi kanıta); öbür işlere geç. ÖZELLİKLE: B1'in kökü cari / kart hesabındaysa (D4a TUR 14'ün dosyaları) DUR.
GÖÇ NUMARASI: tabanda en büyük göç 63; 64 paralel D4a TUR 14'ün; 65 SENİN (yalnız gerekirse); birden fazla göç gerekirse KODLAMA, 'BAŞ MİMAR KARARI GEREKİYOR'. Göç yazarsan şema kapısı (`sema-kapisi-bs7`) ve geri yükleme testleri KOMŞUDUR (ders 10).
BİTİŞTE KURU BİRLEŞİM (ZORUNLU, rapora): `git merge-tree --write-tree HEAD <hedef>` — {BASLATMA4['kuru_hedefler']}.
DEVİRSİZ DOSYA: hiçbir gözlenebilir sayı / ileti değişmez (eşdeğerlik testiyle — Dönem Kilidi iletileri, Kasa ekranı, Genel Bakış, KDV Özeti, KDV Mahsup Fişi, Şirket Verisini Sıfırla yanıtı (yeni alan EKLENEBİLİR, var olan alanlar AYNI), Mahsup Et; zaman alanları hariç).
{BASLATMA4['calisan']}
{ORTAM4}
Kendi kopyaların `/dev/shm/d4c4-*` ve not defterinde `{SP}/d4c4/`. Ölçüm kilidi ortak: `{SP}/olcum.lock` (sıra beklenir, kilit zorlanmaz).

## Kararlar (AYNEN)
D5 TUR 3 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2 iş listesi D, AYNEN — bu turun kapsamı, sırası ve bölünmesi (6) buradan; (3) ve (4) senin): {BM_D5T3_1}
D4a TUR 13 RAPORUNUN BAŞ MİMAR KARARLARI (AYNEN — YENİ BULGU (3) senin): {BM_D4A13_1}
D4a TUR 12 + D5 + TUR 13 TEK DAR KONTROLÜNÜN SINIFLAMASI (AYNEN — F'nin sunucu kısmı ve K1 senin; G1 D4a TUR 14'ün): {BM_DKA1213_1}
D4c TUR 3 RAPORUNUN BAŞ MİMAR KARARLARI (AYNEN — (2) K ve K1 kökü senin): {BM_D4C3_1}
D5 TUR 2 RAPORUNUN BAŞ MİMAR KARARLARI (AYNEN — sunucu ihtiyaçları): {BM_D5T2_1}
KİLİT FREN SORUSU — KULLANICI KARARI (AYNEN — K'nin tek tablo testi bundan): {S_DKK4A_1_K}
S-D4A8-2 = B + C — KULLANICI KARARI (AYNEN — 'Sırayla Mahsup Et' ve önceki yılların mahsupsuz ayları): {BM_SORU4}
S-D4A11-1 (2.5.2 iş listesi C, AYNEN — 'Sırayla Mahsup Et'in yılı): {S11[1]}
KULLANICI KARARLARI (AYNEN): {BM_SORU19}
KALAN İŞİN YÜRÜTÜLMESİ — KULLANICI KARARI (AYNEN; dar kontrol dalgaları): {BM_SORU18}
KAPSAM KARARLARI (AYNEN): {BM_SORU11}
{BM_SORU12}
2.5.1'DEN GELEN VERİ (AYNEN): {BM_K4A_2}
DERS 59 — KULLANICI KARARI (AYNEN; bu turun her kalıcı kabul testine uygulanır): {BM_SORU6}
DEVİR NEDEN DURDU (kullanıcı kararı, AYNEN — bu turun EN ÖNEMLİ kuralı; eklediğin / değiştirdiğin / kaldırdığın HER durma nedeni, uyarı ve ret iletisi için): {NEDEN}
D4a TUR 2'NİN KARAR BLOĞU (AYNEN; 519 / defter rotası kuralları buradan):
{KARARLAR_D4A2}

D4a TUR 13 RAPORU — YENİ BULGU (AYNEN; İş 1):
{R13_BULGU}

D4a TUR 13 RAPORU — O2 MUTABAKAT DEĞERLENDİRMESİ ve DOĞRULANMADI (AYNEN; İş 10):
{R13_O2M}

{R13_DOG}

D4c TUR 3 RAPORU — §10 (AYNEN; K ve K1 yamaları — İş 4 ve 5; KOMŞU TEST YAMASI ana oturumca UYGULANDI, tabanında var):
{R_D4C3_10}

D5 TUR 2 RAPORU — §7 F TABLOSU ve §15 (AYNEN; 'D4a TUR 14'E' maddeleri ve 'D4c TUR 3'E' 2. madde SENİN; 'D4c TUR 3'E' 1. ve 5. maddeler D4c TUR 3'te kapandı, 3. madde SONRAKİ SÜRÜME, 4. madde İş 9):
{R_D5T2_7}

{R_D5T2_15}

## İşler (SIRA ÖNEMLİ: 0 → 1 → … → 10, sonra kanıt 11 → 15. 0, 1 ve 2 MUTLAKA biter; ZAMAN YETMEZSE 8, 9, 10 raporun 'SONRAKİ DEVİR TURUNA' başlığına — 1'e zaman bırak)
0. İLK İŞ — YENİDEN ÜRET + NASIL BOZULUR + KISA TASARIM (koddan ÖNCE, commit; `{DEVAM}/d4c4-tasarim.md`): (a) B1 — TUR 13'ün yeniden üretim betiğini kendi kopyanda koş (v2.4.9 → v2.5.1 gerçek koduyla üretilmiş sınıf (a) dosyası; `git worktree add --detach /dev/shm/d4c4-v249 v2.4.9` ve `… /dev/shm/d4c4-v251 v2.5.1`, seyrek kopya yeter, işi bitince TAM yolla kaldır), iletinin DÖRT alanını oku, iki TZ; 519 ayna farkının KÖKÜ (iki karşılaştırma tarafı Kural Farkı Düzeltme Fişi'nin 519 satırını nereye bağlıyor — satır numarasıyla). (b) yanlış neden — D5 TUR 3'ün iki yenileme denemesini (donmuş saat / akan saat) yeniden üret; `takas-kesildi`'nin bütün tetikleri (ad çakışması, bekleyen başka 001 hazırlığı, test kancası, gerçek kilitli dosya) listesi. (c) F — D5 TUR 2 §7'nin verisiyle devirli / devirsiz sıfırlama yanıtı ve denetim kaydı (iki TZ). (d) K / K1 — d4c3 §10'un 'bugünkü fark'ını TABANINDA yeniden göster (ön denetim cümlesi ≠ Dönem Kilidi cümlesi olan veri; 1 Ocak devrinde Kasa 'Bugün'). (e) KDV — §15 'D4a TUR 14'E' 1. ve 3. maddeleri TABANINDA (önceki yıl mahsupsuz ay; arşiv döneminde KDV Mahsup Fişi Oluştur isteği → yanıt kodu + gövde + veri tabanı). (f) NASIL BOZULUR listesi — her iş için: sıra değiştir, iki şirket, devirli / devirsiz, kilitli / kilitsiz, K günü, gece yarısı İstanbul ↔ UTC, v2.5.1'den gelen veri, Devri Geri Al / Devri Yenile'den sonra (001 dahil), yarıda kesilme. (g) DERS 59: her kalıcı kabul testi için 'hangi yanlış kod bu testi geçerdi?' yazılı yanıt + ayırt edici veri (tasarım notunda tablo).
1. B1 — KURAL FARKI DÜZELTME FİŞİNDEN SONRA DEVİR DURUYOR (BM-D4A13-1 (3) AYNEN — MUTLAKA): 2.4.9'da kilitlenmiş ve kilitten sonra Excel kartı yüklenmiş dosyada kullanıcı önerilen yolu izleyip Kural Farkı Düzeltme Fişi'ni yazınca devrin kuru koşusu '519 … beklenen 1.800 / bulunan 4.200' ayna farkıyla DURMAZ: kök neden bulunur ve düzeltilir; devir 'done', yeni yılın Mutabakat'ı yeşil, devirli = devirsiz (519 / 120 / Cari Mizanı), iki TZ. Dosya gerçekten devredilemiyorsa (ör. veri tutarsız) ileti DEVİR NEDEN DURDU kuralına uyar: teknik cümle ('Hazırlanan kopyalarda … 6 / 7 Sınıfı Sıfır …') yerine ne oldu (hangi hesap / alt hesap / cari, tutar), neden, ne yapmalı, nereye — 'destek ekibine' tek çıkış OLAMAZ. KABUL (kalıcı test): v2.4.9 → v2.5.1 gerçek koduyla üretilmiş dosya (fikstür `test/fixtures/d4c4-b1/` — üretim komutu + kodun commit'i + sha256 yanında; boyut küçük) + Kural Farkı Düzeltme Fişi + takaslı devir; ders 59: fişin 519 satırını yanlış alt hesaba bağlayan kod GEÇEMEMELİ.
2. YANLIŞ NEDEN — 'DEVİR DOSYASI KULLANIMDA' (BM-D5T3-1 (3) AYNEN): Devri Yenile'nin takas kesilmesi nedenleri ayrı ayrı doğru başlık + ne yapmalı ile gösterilir ('kilitli-dosya' YALNIZ gerçekten kilitli dosyada); çöp / hazırlık klasör adı sabit saatte de benzersiz (iki ardışık 001 yenilemesi donmuş saatte İKİSİ DE biter); bilinmeyen kesilme nedeni genel ama DOĞRU bir cümleyle (virüs programı önerisi yalnız kilitli dosyada). KABUL (iki TZ, kalıcı test): her tetik için ileti dört alanla AYNEN; iki ardışık 001 yenilemesi sabit saatte; gerçek kilitli dosya (Windows'taki gibi açık tutulan dosya — Linux'ta test kancasıyla değil, gerçekten açık tutarak denenebiliyorsa) eski cümleyi alır.
3. F — DEVİRLİ SIFIRLAMANIN KİLİT YANITI (BM-DKA1213-1 (F) + D5 TUR 2 §15 'D4a TUR 14'E' 2. madde AYNEN): `POST /api/companies/:id/reset` yanıtı `kilit: {{onceki, sonraki, devirTabani}}` döner; devirli dosyada kilit devir tabanına İNER ('unlocked' denmez); kilit değişmediyse denetim kaydına 'kilit kaldırıldı' olayı YAZILMAZ; devirsiz dosyada var olan alanlar AYNI. KABUL (iki TZ, iki kip, kalıcı test): kilit 03.01.2027 → yanıt onceki 03.01.2027 / sonraki 31.12.2026 / devirTabani 31.12.2026, olay 'indirildi'; kilit 31.12.2026 → olay yok; devirsiz → bugünkü yanıt + yeni alan. İstemci (D5 TUR 2'nin saf işlevi) bu alanları zaten okuyabiliyor — istemciye YAZMA; ekran cümlesini ana oturum yürüyüşte okur.
4. K — ÖN DENETİMİN KİLİT CÜMLESİ TEK YERDEN (d4c3 §10 'K' yaması AYNEN; S-DKK4A-1 = A): `server/lib/lock-guide.mjs` (lockGuide gövdesi AYNEN taşınır; ledger.mjs davranışı DEĞİŞMEZ — Dönem Kilidi iletileri eski ↔ yeni bayt bayt); preflight'in kendi kopyası kalkar. KABUL: tek tablo testine satır — kilit yerleri × bir / iki fiş × iki TZ × 2.5.1 verisi: ön denetim cümlesi = Dönem Kilidi cümlesi.
5. K1 KÖKÜ (d4c3 §10 'K1' yaması AYNEN): 'Bugün' CASE'lerine devir dışı süzgeci; Genel Bakış'ın geçici K1 bloğu kalkar. KABUL (iki TZ): 1 Ocak'taki devirde Kasa ekranı 'Bugün' ve Genel Bakış 'Bugün' devir açılışını SAYMAZ; devirsiz dosyada ve devirli dosyanın başka günlerinde eski ↔ yeni aynı; `test/devir-d4c3-b5.test.mjs` K1'e Kasa 'Bugün' denetimi eklenir.
6. KDV (D5 TUR 2 §15 'D4a TUR 14'E' 1. ve 3. maddeler AYNEN; S-D4A8-2 = B + C): (a) KDV Özeti yanıtı 'önceki yıllarda mahsupsuz ay var' durumunu KOŞULLU döner (alan + ay listesi) — istemci yalnız koşul doğruysa bilinen fark cümlesini gösterir (hof-tax.js); (b) arşive alınmış dönemde (devir tabanı ≤ K) 'KDV Mahsup Fişi Oluştur' sunucuda açık Türkçe iletiyle REDDEDİLİR (yanıt kodu + gövde + veri tabanında fiş YOK) ve ekranda düğme pasif + görünür neden. KABUL (iki TZ, kalıcı test + ekran senaryosu varsa onun genişletmesi).
7. ÇAKIŞMA İLETİSİNDE CARİ ADI / BELGE NO (BM-D5T3-1 (4) AYNEN): Devri Yenile çakışma kalemlerinin 'Ne Oldu' cümlesi cari adını ve faturanın belge numarasını içerir (`cakisma[]` satırına `cariAd`, `belgeNo` alanları da); istemci DEĞİŞMEZ. KABUL: iki TZ, kalıcı test (iki aynı adlı cari — ders: kişi adı tek başına ayırt etmez, belge no ile).
{IS8}
9. MAHSUP ET'TE DEVİR KALEMİ — ÖNCE DOĞRULA (BM-D5T3-1 (4) AYNEN; D5 TUR 2 §15 'D4c TUR 3'E' 4. madde): devirli dosyada eski yılın açık faturası (devir kalemi) ile yeni yıl faturası Mahsup Et — devirsiz dosyadaki aynı veriyle karşılaştır (liste, kabul, cari bakiye, kart, Hesap Mizanı; iki TZ). Fark yoksa yalnız kalıcı test. Fark varsa: düzeltme yalnız `server/routes/invoices.mjs` offsets uçlarının devir kalemini tanımasıyla ≤ ~40 satırsa KODLA (KİLİT 4b-3 S-K4B2-4 = A kararıyla çelişmeden — kararı iş listesinden oku: `git grep -n "S-K4B2-4" docs/2.5.2-IS-LISTESI.md`); değilse KODLAMA — 'BAŞ MİMAR KARARI GEREKİYOR' + fark tablosu + öneri yaması.
10. O2 İKİ ŞİRKET (TUR 13 DOĞRULANMADI AYNEN): devirli şirket 002 + devirsiz 001; 002'de Şirket Verisini Sıfırla (iki kip) → 001 değişmez (bayt bayt), 002'nin açılış tabloları 0, kilit F'deki gibi; zorunlu yedekten geri yükleme; Devri Geri Al'ın sıfırlamadan sonraki davranışı (D4c TUR 2 notu). Yalnız test; bulgu çıkarsa küçükse düzelt (`server/app.mjs` resetData), değilse 'BAŞ MİMAR KARARI GEREKİYOR'.
Her iş için ÖNCE küçük senaryoda kırmızı test (tabanda BEKLENEN NEDENLE kırmızı — iletisi okunur), sonra düzeltme.
11. KÂHİN KARŞILAŞTIRMASI (kâhin DEĞİŞMEZ): `npm run test:kahin-cari`, `npm run test:kahin-defter` ve muhasebe sürücüsü (devirli senaryolar, iki TZ, en az iki parça ≤ ~30 dk) tabanda ve sende; değişen her satırın nedeni karar numarasıyla; 'kâhinin sonraki bakımına girdi' listesi ayrı.
12. HIZ (ders 47, 52, 53 (a)): değişen HER yol 100 bin veride eski ↔ yeni — ön izleme / kuru koşu / takaslı devir, Devri Yenile, Dönem Kilidi iletileri, Kasa ekranı, Genel Bakış, Şirket Verisini Sıfırla, KDV Özeti, KDV Mahsup Fişi + 'Sırayla Mahsup Et' 12 ay, Mahsup Et (İş 9 kodlandıysa); "olay döngüsü en çok" ayrıca. Özel kilidi GÖRÜNÜR biçimde bekleyerek iste: `flock -x -w 3600 {SP}/olcum.lock <komut>` (bekleme süresini kanıta yaz; alamazsan 'DOĞRULANMADI' + betik yolu, ana oturum ölçer); ölçümden hemen önce `cat /proc/loadavg` — 1 dk yük 2'nin üstündeyse o ölçüm GEÇERSİZ; iki sıra (UTC'de eski önce, İstanbul'da yeni önce). Kötüleşen yol birleşmez.
13. MUTASYON: her düzeltilen kural için en az bir mutant (iki TZ; ayrı kopya) — B1: düzeltme geri alınır; yanlış neden: her kesilme 'kilitli-dosya'; F: değişmeyen kilitte olay yazılır; K: preflight eski kopyaya döner; K1: süzgeç yalnız Kasa'da; KDV: koşulsuz cümle, arşiv döneminde fiş yazılır; mahsup yılı öbür seçenek; yaşayan mutant = eksik test → test eklenir.
14. KOMŞU TESTLERİ (ders 10, 58, 60): değişen her işlevin çağıranları uzaklık 2'ye kadar `git grep` ile (D4c TUR 3'ün komşu listeleri `docs/kanit/2026-12-05/d4c3-komsu-utc-p*-liste.txt` başlangıç); DERS 60: para çekirdeğine (KDV Mahsup Fişi, Kasa özeti, devir) dokunduğun için BÜTÜN mutabakat ve güvenilirlik testleri (package.json'daki kısa koşuları) komşu listesine ZORUNLU girer; Dönem Kilidi / kilit testleri (`test/kilit*`, `test/*lock*` — tarama ile) K için ZORUNLU; kaynak tarayıcılar (lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni, ci-kapi-listesi, kanit-araci) DAHİL; iki TZ, son kodda; dosya adlarıyla tek tek sayım. Tam `npm test` YOK — ana oturum D4a TUR 14 + D4c TUR 4 birleşiminde BİR KEZ koşar (ders 41).
15. UÇTAN UCA: değiştirdiğin istemci dosyası (hof-tax.js) ve değişen ileti / yanıtlara dokunan mevcut e2e'ler (`git grep` ile — KDV, devir / Yenile, Şirket Verisini Sıfırla, Kasa) iki TZ'de; 'Sırayla Mahsup Et' ve arşiv dönemi KDV düğmesi için insan hızında + klavyeyle (Tab / Enter) ekran senaryosu (`test/e2e/senaryo-d4c4-kdv.mjs` — ad önerisi; DERS 57: yeni düğme komşusuyla hesaplanmış stil denetimi; ekran görüntülerine BAK).

## Kabul
Her iş: eski kodda (taban; ayrı SEYREK kopya — `git worktree add --detach --no-checkout <yer> {TABAN}` → `git -C <yer> sparse-checkout set server client test tools docs .github .claude package.json package-lock.json` → `git -C <yer> checkout` → `ln -s {ANA}/node_modules <yer>/node_modules`; yer `/dev/shm/d4c4-<kısa>/…`; iş bitince `git worktree remove --force <yer>`) BEKLENEN NEDENLE kırmızı (iletisi okunur), sende yeşil, iki TZ. Devirsiz dosyada hiçbir gözlenebilir sayı / ileti değişmez (yalnız yeni alan eklenebilir). 100 bin veride takaslı devir KANCASIZ 'done', yeni yılın Mutabakat'ı yeşil, devirli-devirsiz satırları 0 (iki TZ). DERS 59 TABLOSU raporda.
KESİNTİYE DAYANIKLILIK: her koşu parçası ≤ ~10–15 dk; her bitmiş parçanın ham çıktısı ve her kod adımı HEMEN commit edilip yedek dalına gönderilir; rapor taslağı adım adım; 'SÜREN KOŞU' satırı her uzun koşudan önce.
BEKLEME (ders 50): arka plan koşusunu `sleep` / `while` döngüsüyle YOKLAMA; koşuyu arka planda başlat, bitiş bildirimini bekle ya da ön planda süre sınırıyla koş. Kendi arka plan işin sürerken turunu BİTİRME — rapor vermeden bitirme.

{KURALLAR_KULLANICI}
{kurallar('d4c4', taban=TABAN)}
{rapor()}
Rapora AYRICA: B1 TABLOSU (veri · adım · ileti dört alanı AYNEN · 519 / 120 / Cari Mizanı · devir sonucu · Mutabakat · taban ↔ sen · iki TZ) + kök neden (satır); NEDEN TABLOSU (Devri Yenile kesilme tetiği · eski ileti · yeni ileti AYNEN · test); F TABLOSU (kip · kilit önce · yanıt · veri tabanı kilidi · denetim kaydı · devirli / devirsiz · iki TZ); K TABLOSU (kilit yeri · fiş sayısı · ön denetim cümlesi · Dönem Kilidi cümlesi · aynı mı · 2.5.1 verisi); K1 TABLOSU (gün · Kasa Bugün · Genel Bakış Bugün · devirli / devirsiz); KDV TABLOSU; ÇAKIŞMA İLETİSİ (AYNEN); MAHSUP TABLOSU (senaryo · tek tek · sırayla · fark · ileti AYNEN); İŞ 9 FARK TABLOSU; O2 İKİ ŞİRKET TABLOSU; DERS 59 TABLOSU; devirsiz eşdeğerlik tablosu; GÖÇ; muhasebe sürücüsü red / ölçülemedi sayıları taban ↔ bu tur; KOMŞU tablosu (dosya adlarıyla; ders 60 satırları ayrıca); DEVİR NEDEN DURDU (eklenen / değişen / kaldırılan her neden, uyarı ve ret iletisi — AYNEN); KURU BİRLEŞİM sonucu (çalışma dalı + D4a TUR 14); CI LİSTESİ; 'SONRAKİ DEVİR TURUNA' listesi; D5'E (ekran gerektiren) listesi; kâhin bakımına girdi listesi; KILAVUZ önerisi.
"""

if __name__ == '__main__':
    assert '[doldurulacak]' not in D4C4
    yol = ANA + '/' + DEVAM + '/d4c4-istem.txt'
    open(yol, 'w', encoding='utf-8').write(D4C4)
    print('yazıldı', yol, len(D4C4), 'taban', UC)
