#!/usr/bin/env python3
# 2.5.2 D4a TUR 14 görev metni — DEVİR YERİ (BM-D5T3-1 (6): eski D4a TUR 14 kapsamı İKİYE bölündü; bu yarı CARİ / PARA ÇEKİRDEĞİ, öbür yarı D4c TUR 4 — d4c4-uret.py; ikisi paralel, aynı taban).
# Sıra: 0 → X (MUTLAKA) → BM-K4B4-DEVIR → açık iade alacağı (BM-D4C3-1 (7) + BM-D5T3-1 (2)) → G1 → KS36-2 → S → Mutabakat kilit anı → V; sonra kanıt.
# TABAN: t252-d4a14-taban = t252-snm8 = snm7 (KİLİT 4b-4 sınama ağacı) + D5 TUR 3 ucu.
# Kararlar iş listesinden AYNEN (d5t3-uret.py'nin çekim bölümü AYNEN — o da d5t2 / d4c2 / d4a13 / d4a12 … zincirini çeker; + bu turun D satırları).
# Ana oturum, 05.12.2026. Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/d4a14-uret.py
import subprocess
ANA = '/home/user/ofis---y-netimi'
_d5t3 = open(ANA + '/docs/devir/2.5.2-DEVAM/d5t3-uret.py', encoding='utf-8').read()
_son = 'D5T3 = f"""'
assert _d5t3.count(_son) == 1, 'd5t3 çekim bölümü bulunamadı'
exec(_d5t3[:_d5t3.index(_son)])  # tek, _rb, hazirlik, kurallar, rapor, KURALLAR_KULLANICI, ZINCIR, KARARLAR_D4A2, X_TASARIM, _is_x, _is_s10, IS_V, BM_* …

BM_D5T3_1 = tek('— BM-D5T3-1 (D5 TUR 3 RAPORU')
BM_K4B4_1 = tek('— BM-K4B4-1 (KİLİT 4b-4 RAPORU')
BM_SORU17 = tek('— BM-SORU-17 (kullanıcı AYNEN')
BM_SORU19 = tek('— BM-SORU-19 (kullanıcı AYNEN')
Q_KS36_2 = tek('- KS36-2 (SORULACAK')
Q_K4B3_2 = tek('- S-K4B3-2 (SORULACAK')
Q_K4B4_1 = tek('- S-K4B4-1 (YANITLANDI')
assert 'D4a TUR 14' in BM_D5T3_1 and 'D4c TUR 4' in BM_D5T3_1, 'BM-D5T3-1 beklenmedik'
assert 'BM-K4B4-DEVIR' in BM_K4B4_1 or 'D4a TUR 14' in BM_K4B4_1, 'BM-K4B4-1 beklenmedik'

TABAN = 't252-d4a14-taban'
_uc = subprocess.run(['git', '-C', ANA, 'rev-parse', '--short=9', TABAN], capture_output=True, text=True)
assert _uc.returncode == 0, 'etiket yok: ' + TABAN
UC = _uc.stdout.strip()

R13_X = _rb('t252-d4a13-uc', 'd4a13-rapor.md', 'X — İŞ 2')
R13_O1M = _rb('t252-d4a13-uc', 'd4a13-rapor.md', 'O1 — MUTABAKAT DEĞERLENDİRMESİ')
R13_BMK = _rb('t252-d4a13-uc', 'd4a13-rapor.md', 'BAŞ MİMAR KARARI GEREKİYOR')
R13_SON = _rb('t252-d4a13-uc', 'd4a13-rapor.md', 'SONRAKİ DEVİR TURUNA')
R_K4B4_4 = _rb('t252-k4b4-uc', 'kilit4b4-rapor.md', '4. Devirli dosya')
R_K4B4_2 = _rb('t252-k4b4-uc', 'kilit4b4-rapor.md', '2. S-K4B3-2 = B')
R_D5T3_12 = _rb('t252-d5t3-uc', 'd5t3-rapor.md', '12. B5 / K1 / İADE')
R_D5T3_13 = _rb('t252-d5t3-uc', 'd5t3-rapor.md', "13. 'D4a TUR 14'E'")
R_D4C3_9 = _rb('t252-d4c3-uc', 'd4c3-rapor.md', '9. DOĞRULANMADI')
assert 'S1 (öneri)' in R13_X and 'iade' in R_D5T3_13 and '#13' in R_K4B4_4, 'rapor bölümleri beklenmedik'

BASLATMA = {
    'taban_ne': "ana oturumun sınama birleşimi t252-snm8 (= t252-snm7 + D5 TUR 3 ucu 15e4ba0ae; çakışmasız, sunucu farkı YOK). t252-snm7 = 5ac280c87 = KİLİT 4b-2 / 4b-3 / 4b-4 + D4c TUR 2 / TUR 3 + D5 TUR 2 + KC-36 + H1 sınama ağacı (DALGA 1). Ana oturum KİLİT 4b-4'ü bu ağaçta yeniden koştu: ajanla BİREBİR (kâhin cari 29806 / 29806, defter 187 / 187 iki TZ); tam npm test parçaları SÜRÜYOR; DALGA 1 çalışma dalına girince bu taban oraya taşınır (aynı kod). BİLİNEN TABAN KIRMIZISI: `test/devir-d5t2-saf.test.mjs` snm7'de iki kırmızı (D4c TUR 3'ün iki uyarı iletisi) — senin tabanında D5 TUR 3'ün test düzeltmesiyle YEŞİL olmalı (değilse rapora).",
    'calisan': "ÇALIŞAN PARALEL AJAN (dokunma): D4c TUR 4 (aynı taban; yedek dalı claude/ajan-252-d4c4; kopyaları /dev/shm/d4c4-*). YAZDIĞI (sen YAZMAZSIN): `server/lib/devir/preflight.mjs` ve `server/lib/devir/iletiler.mjs` ('pos-bekleyen' durdurması ve iletisi HARİÇ — o blok SENİN), `server/routes/devir.mjs`, `server/lib/lock-guide.mjs` (yeni), `server/routes/ledger.mjs`, `server/lib/bank/money-lines.mjs`, Genel Bakış (`server/lib/insight/overview.mjs` ya da K1 bloğunun bulunduğu dosya), `server/app.mjs`, `server/routes/tax.mjs`, `client/assets/hof-tax.js`, `server/routes/invoices.mjs` (yalnız Mahsup Et'in devir kalemi — koşullu), göç 65; `server/lib/devir/plan-reader.mjs` / `apply.mjs`'te YALNIZ 519 ayna farkının (BM-D4A13-B1) kökü. Ana oturumun kopyaları /dev/shm/ana-* (dokunma). DALGA 1 dar kontrol ajanı (başlarsa) yalnız OKUR. Eski ajan ağacı `.claude/worktrees/agent-aa660861cba7cd284`, `/dev/shm/rclone-vfscache`, `/tmp/kahin-*` — DOKUNMA.",
    'ortam': "ORTAM (ana oturum, başlatma anı 05.12 ~11:5x UTC): yük ~2 / 4 çekirdek (ana oturumun tam npm test parçaları sürüyor; sonra hız ölçümü — ölçüm kilidini alır), bellek ~6 GB kullanılabilir, disk boş ~11 GB; paralel D4c TUR 4 de aynı makinede. Her büyük kopyadan önce `df -h /` ve `free -g` — disk 5 GB'ın altına inecekse kopyayı AÇMA; aynı anda en çok BİR 100 bin kopyası; bellek kullanılabilir 2 GB'ın, yük 4'ün üstündeyken yeni ağır koşu başlatma, bekle; işin bitince kendi kopyalarını TAM yoluyla sil.",
    'kuru_hedefler': "`claude/epic-thompson-w0lc2l` (bitişte `git fetch origin claude/epic-thompson-w0lc2l` — arada DALGA 1 birleşimi gelmiş olabilir) ve `origin/claude/ajan-252-d4c4` (paralel D4c TUR 4 — `git fetch origin claude/ajan-252-d4c4`; yoksa 'gönderim yok' yaz) — çakışma varsa SENİN tarafını daralt",
}

D4A14 = f"""Sen DestekOfis projesinde 2.5.2'nin D4a TUR 14 kod ajanısın (DEVİR YERİ — kullanıcı 02.12.2026: "devir işine hep bir ajan çalışacak şekilde yapalım"; 04.12.2026: "en az 1 ajan ... birbirine dokunmayan devir adımlarına diğer ajanları verebilirsin"; eforun high). Bu tur eski D4a TUR 14 kapsamının CARİ / PARA ÇEKİRDEĞİ yarısıdır (BM-D5T3-1 (6)); öbür yarısını (devir ön denetimi, iletiler, sıfırlama, KDV) AYNI ANDA D4c TUR 4 yapıyor. İŞİN: X — K'de bankaya geçmemiş POS satışı devri durdurmaz (KULLANICI KARARI S-D4A11-2 = A; TUR 13 dosya sınırında DURDU, baş mimar S1'i seçti — sınır GENİŞLEDİ); devirden önce yazılmış K sonrası iadenin devri durdurması (çıkış yolu yok); devirli dosyada açık iade alacağının Açık Faturalar'dan düşmesi; 2.5.0'dan önce kilitlenmiş Excel kartının kalan alt sınıfı (G1); KS36-2 sınaması; TUR 13'ten kalan İş S ve İş V; Mutabakat'a kilit anı cari denetimi. Programın kodunu yazarsın; kâhin dosyalarını okumazsın.

{hazirlik(taban=TABAN, taban_ne=f"{UC} — {BASLATMA['taban_ne']}")}
3. Sonra oku (kendi ağacında): D4a TUR 13 raporu `{DEVAM}/d4a13-rapor.md` (TAMAMI — X bölümü, O1 tablosu, YENİ BULGU, SONRAKİ DEVİR TURUNA) ve `{DEVAM}/d4a13-tasarim.md`; TUR 13'ün görev metni `{DEVAM}/d4a13-istem.txt` (X / S / V metinleri ve NASIL BOZULUR listeleri); TUR 9 tasarımı `{DEVAM}/d4a9-tasarim.md` §X; KİLİT 4b-4 raporu `{DEVAM}/kilit4b4-rapor.md` (§2 ve §4 aşağıda AYNEN; sonda betiği `docs/kanit/2026-12-05/kilit4b4-devirli-sonda.mjs.txt`); D4c TUR 3 raporu `{DEVAM}/d4c3-rapor.md` (§9 BİLİNEN SINIRLAR aşağıda AYNEN); D5 TUR 3 raporu `{DEVAM}/d5t3-rapor.md` (§12, §13 aşağıda AYNEN; iade verisi `test/e2e/senaryo-d5t3-b5.mjs`); TUR 13'ün kanıtı `docs/kanit/2026-12-04/d4a13-*` (O1 iki sınıf verisi, hız / komşu / mutasyon betikleri başlangıç). KOD: cari (`server/lib/accounts.mjs`, `server/routes/accounts.mjs`, `server/lib/account-lines.mjs`, `server/routes/plans.mjs`), POS (`server/lib/bank/pos.mjs`, `pos-commission.mjs`), devir (`server/lib/devir/*.mjs`), Açık Faturalar / yaşlandırma (`server/lib/devir/open-items.mjs`, `server/lib/receivable-aging.mjs`), tek borç sırası girdisi (`server/lib/obligation-input.mjs`), Mutabakat (`server/lib/integrity.mjs`), devir test yardımcısı `test/fixtures/devir-d4a-yeni-yil.mjs` (programın KENDİ devrini çağırır).

## DOSYA SINIRI
YAZAR (BM-D4A13-1 (1)'in genişletilmiş X sınırı + bu turun işleri): `server/lib/accounts.mjs`, `server/routes/accounts.mjs` (liste toplamı, kart `planCredit`, KS36-2'nin tür değiştirme yolu), `server/routes/plans.mjs`, `server/lib/account-lines.mjs`, `server/lib/account-collections.mjs`, kayıt tahsilatı okuyucuları (case-collections — koddan bul; YALNIZ devir POS izi), `server/lib/obligation-input.mjs` (YALNIZ devir POS izi satırının rolü — kilit / iade mantığı DEĞİŞMEZ), `server/lib/receivable-aging.mjs`, `server/lib/bank/accounts.mjs` (YALNIZ subTrialData'nın devir POS satırı), `server/lib/bank/pos.mjs` (YALNIZ Mutabakat `pos:source`'un devir izi), `server/lib/integrity.mjs` (YALNIZ X'in gerektirdiği okuma + İş 7'nin kilit anı denetimi), `server/lib/devir/open-items.mjs`, `server/lib/devir/plan-reader.mjs` ve `server/lib/devir/apply.mjs` (YALNIZ POS bekleyen, iade alacağı kalemi, iade ↔ kart bağı ve İş S'nin asıl hareket günü blokları), `server/lib/devir/preflight.mjs` + `server/lib/devir/iletiler.mjs` (YALNIZ 'pos-bekleyen' durdurmasının kalkışı / iletisi), `server/lib/migrations.mjs` (YALNIZ göç 64); testler ve fikstürler (`test/**`, `test/bagimsiz/**` HARİÇ).
YAZILMAZ (yalnız OKU): paralel D4c TUR 4'ün dosyaları (aşağıda 'ÇALIŞAN PARALEL AJAN'); `server/routes/invoices.mjs` ve `server/lib/obligation-queue.mjs` (KİLİT 4b-4'ün iade ↔ kart yolu — BM-K4B4-DEVIR bunları gerektirirse DUR); `server/lib/ledger-opening.mjs` ve `server/lib/general-ledger.mjs` (eski kural ayrımının TEK kaynağı — içe aktar, değiştirme); `server/lib/financial-statements.mjs` (Bilanço — sonraki sürüm); `client/**` (ekran gerekirse raporun 'D5'E' başlığına); kâhin ve sürücü (`test/bagimsiz/**`); `.github/**`, `package.json`, `tools/**`.
DOSYA SINIRI DIŞINDA KALIRSA KODLAMA: bir iş yukarıdaki YAZILMAZ dosyalarından birine dokunmadan yapılamıyorsa DUR — 'BAŞ MİMAR KARARI GEREKİYOR' (neden, hangi satır, en küçük değişiklik önerisi + öneri yaması ve öneri testi kanıta); öbür işlere geç.
GÖÇ NUMARASI: tabanda en büyük göç 63; 64 SENİN (İş S ve gerekirse X); 65 paralel D4c TUR 4'ün; birden fazla göç gerekirse KODLAMA, 'BAŞ MİMAR KARARI GEREKİYOR'. Göç yazarsan: boş veride, senin tabanının ürettiği devirli veride ve v2.5.1'in gerçek kodunun ürettiği veride koşar; yarıda kesilince yeniden koşulabilir; yedekten geri yüklemede uygulanır — şema kapısı (`sema-kapisi-bs7`) ve geri yükleme testleri KOMŞUDUR (ders 10).
BİTİŞTE KURU BİRLEŞİM (ZORUNLU, rapora): `git merge-tree --write-tree HEAD <hedef>` — {BASLATMA['kuru_hedefler']}.
TEK BORÇ SIRASI ZİNCİRİ (KULLANICI KARARIYLA KURULDU, AYNEN): {ZINCIR}
DEVİRSİZ DOSYA: hiçbir gözlenebilir sayı değişmez (eşdeğerlik testiyle — Cari Listesi, cari kartı, taksit kartı, Alacak Yaşlandırma, Vade Takip, Açık Faturalar, Mutabakat, Ana Defter, Hesap Planı Mizanı, Alt Hesap Mizanı, Cari Mizanı, Cari Ekstre, Genel Bakış, POS / Banka ekranları dahil; zaman alanları hariç) — İSTİSNA: G1'in kullanıcı kararlı sınıfı (S-DKA611-1 = A: 2.5.1'deki hâline DÖNER — fark tablosu raporda, v2.5.1 ↔ taban ↔ sen).
{BASLATMA['calisan']}
{BASLATMA['ortam']}
Kendi kopyaların `/dev/shm/d4a14-*` ve not defterinde `{SP}/d4a14/`. Ölçüm kilidi ortak: `{SP}/olcum.lock` (sıra beklenir, kilit zorlanmaz).

## Kararlar (AYNEN)
D5 TUR 3 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2 iş listesi D, AYNEN — bu turun kapsamı, sırası ve bölünmesi (6) buradan): {BM_D5T3_1}
D4a TUR 13 RAPORUNUN BAŞ MİMAR KARARLARI (AYNEN — X = S1 ve genişletilmiş sınır (1), YENİ BULGU (3) D4c TUR 4'ün, Mutabakat kilit anı (4) senin): {BM_D4A13_1}
D4a TUR 12 + D5 + TUR 13 TEK DAR KONTROLÜNÜN SINIFLAMASI (AYNEN — G1 senin, F ve K1 D4c TUR 4'ün): {BM_DKA1213_1}
D4c TUR 3 RAPORUNUN BAŞ MİMAR KARARLARI (AYNEN — (7) açık iade alacağı / Fatura Tutarı senin; (2) K ve K1 D4c TUR 4'ün): {BM_D4C3_1}
KİLİT 4b-4 RAPORUNUN BAŞ MİMAR KARARLARI (AYNEN — BM-K4B4-DEVIR ve durum #13 senin): {BM_K4B4_1}
KULLANICI KARARLARI (AYNEN): {BM_SORU17}
{BM_SORU19}
KS36-2 (2.5.2 iş listesi C, AYNEN): {Q_KS36_2}
S-K4B3-2 (2.5.2 iş listesi C, AYNEN): {Q_K4B3_2}
S-K4B4-1 (2.5.2 iş listesi C, AYNEN): {Q_K4B4_1}
D4a TUR 11 RAPORUNUN BAŞ MİMAR KARARLARI (AYNEN — X ve S'nin kaynağı): {BM_D4A11_1}
S-D4A11-2 (2.5.2 iş listesi C, AYNEN — X): {S11[2]}
S-D4A11-3 (2.5.2 iş listesi C, AYNEN — S ve açık iade alacağının ölçütü): {S11[3]}
S-DKA611-1 = A — KULLANICI KARARI (AYNEN — G1): {BM_SORU13}
KALAN İŞİN YÜRÜTÜLMESİ — KULLANICI KARARI (AYNEN; dar kontrol dalgaları): {BM_SORU18}
KAPSAM KARARLARI (AYNEN): {BM_SORU11}
{BM_SORU12}
2.5.1'DEN GELEN VERİ (AYNEN): {BM_K4A_2}
DERS 59 — KULLANICI KARARI (AYNEN; bu turun her kalıcı kabul testine uygulanır): {BM_SORU6}
DEVİR NEDEN DURDU (kullanıcı kararı, AYNEN — bu turda eklediğin / değiştirdiğin / kaldırdığın HER durma nedeni ve devirli dosyada gösterilen HER ret iletisi için): {NEDEN}
D4a TUR 2'NİN KARAR BLOĞU (AYNEN; tek borç sırası / defter rotası / 519 / şüpheli kuralları buradan):
{KARARLAR_D4A2}

TUR 9 TASARIMI — §X POS TAŞIMA (AYNEN; X.2 (2) S-D4A11-2 = A kararıyla DEĞİŞTİ; X.6 dosya sınırı BM-D4A13-1 (1) ile GENİŞLEDİ — yukarıdaki YAZAR listesi geçerli):
{X_TASARIM}

D4a TUR 13 RAPORU — X BÖLÜMÜ (AYNEN; S1 seçildi):
{R13_X}

D4a TUR 13 RAPORU — O1 MUTABAKAT DEĞERLENDİRMESİ (AYNEN; İş 7'nin kaynağı):
{R13_O1M}

D4a TUR 13 RAPORU — BAŞ MİMAR KARARI GEREKİYOR ve SONRAKİ DEVİR TURUNA (AYNEN; kararları yukarıda BM-D4A13-1):
{R13_BMK}

{R13_SON}

KİLİT 4b-4 RAPORU — §2 ve §4 (AYNEN; BM-K4B4-DEVIR'in kaynağı):
{R_K4B4_2}

{R_K4B4_4}

D5 TUR 3 RAPORU — §12 ve §13 (AYNEN; açık iade alacağının kaynağı — §13'ün 2.–6. maddeleri D4c TUR 4'ün):
{R_D5T3_12}

{R_D5T3_13}

D4c TUR 3 RAPORU — §9 (AYNEN; BİLİNEN SINIRLAR'daki iki görünüm cümlesi bu turda düzeltilir):
{R_D4C3_9}

## İşler (SIRA ÖNEMLİ: 0 → 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8, sonra kanıt 9 → 13. 0, 1 (X) ve 2 MUTLAKA biter; ZAMAN YETMEZSE 6, 7, 8 raporun 'SONRAKİ DEVİR TURUNA' başlığına — X'e zaman bırak, öbürlerini DAR tut)
0. İLK İŞ — YENİDEN ÜRET + NASIL BOZULUR + KISA TASARIM (koddan ÖNCE, commit; `{DEVAM}/d4a14-tasarim.md`): (a) X — TUR 13'ün X bölümündeki beş okumayı TABANINDA koddan doğrula (satır numaraları değişmiş olabilir — KİLİT 4b-2 / 4b-3 / 4b-4 obligation-input ve accounts yollarına dokundu); S1'in okuyucu listesini tam çıkar (her okuyucu için: hangi satır, iz satırı nasıl sayılır, hangi testle). (b) BM-K4B4-DEVIR — sonda betiğini kendi kopyanda koş (iadesiz / iade 20.12 / iade 03.01.2027 × iki TZ); 'Fatura ↔ taksit kartı bağı' farkının KÖKÜ (devir hangi kaydı neden bağsız bırakıyor). (c) Açık iade alacağı — §12'nin verisiyle devirli / devirsiz Açık Faturalar, Alacak Yaşlandırma, Genel Bakış Açık Alacak, Fatura Tutarı sütunu (iki TZ). (d) G1 — BM-DKA1213-1'in sınıfı ('ikisi de 2.4.9 kilidinin içinde') TUR 13'ün O1 verisi düzeniyle (v2.4.9 → v2.5.1 gerçek kodu; `git worktree add --detach /dev/shm/d4a14-v249 v2.4.9` ve `… /dev/shm/d4a14-v251 v2.5.1`, seyrek kopya yeter, işi bitince TAM yolla kaldır). (e) NASIL BOZULUR listesi — her iş için: sıra değiştir, sil + aynı adla yeniden aç, iki şirket, devirli / devirsiz, kilitli / kilitsiz, K'den önce / sonra / tam K günü, gece yarısı İstanbul ↔ UTC, v2.5.1'den gelen veri, Devri Geri Al / Devri Yenile'den sonra (D4c TUR 3'ün 001 Yenile'si dahil). (f) DERS 59: her kalıcı kabul testi için 'hangi yanlış kod bu testi geçerdi?' yazılı yanıt + seçtiğin ayırt edici veri (tasarım notunda tablo).
{_is_x()}
   X GENİŞLETMESİ (BM-D4A13-1 (1) AYNEN uygulanır): tutulan ≤K POS modül satırı devir izi + `devir_role = 'pos'` taşır (account_entries / plan_entries; payments için `fin_events.devir_run` birleştirmesi — göçsüz yol önce denenir); okuyucular bu satırı İZ sayar (tutar 0): Cari Listesi toplamı ve kart `planCredit` (çift sayım YOK), kartın `paid`'i, kayıt tahsilatı okuyucuları, tek borç sırası girdisi (yalnız rol), Alacak Yaşlandırma, tahsilat raporları (`devir_run = ''` süzgeci), Alt Hesap Mizanı ('alt = ana' kuralı — TUR 11 İş 4), Mutabakat `pos:source` ve `party:accounts`. KABUL (iki TZ, banka POS'u ve ödeme kuruluşu, iki devir seçeneği): devir 'done'; yeni yılın Mutabakat'ı yeşil; Cari Listesi = cari kartı = Hesap Mizanı (120 / 108.T / 519 / 653); devirli = devirsiz (Banka › POS bekleyen net, cari bakiye, kart, yaşlandırma); yeni yılda bankaya geçiş işlenince 102 / 108.T doğru; 'pos-bekleyen' durdurması ve iletisi KALKAR (kaldırılan ileti rapora AYNEN). KÂHİN: X'in karşılığı kâhinin sonraki bakımına girdi listesi olarak raporda (kâhin DEĞİŞMEZ).
2. DEVİRDEN ÖNCE YAZILMIŞ K SONRASI İADE (BM-K4B4-1 'BM-K4B4-DEVIR' AYNEN; durum #13): K'den önce kesilmiş taksitli faturaya K'den SONRA tarihli, devirden ÖNCE kilitsiz yazılmış iade varken takaslı devir yeni yılın Mutabakat'ında 'Fatura ↔ taksit kartı bağı' ile DURMAZ; devirli = devirsiz (KİLİT 4b-4 §4 tablosu: devirsiz kart 600, bakiye 150 — S-K4B3-2 = B, S-K4B4-1 = A); kökün nerede olduğu raporda. Kök `server/routes/invoices.mjs` / `obligation-queue.mjs`'teyse DUR ('BAŞ MİMAR KARARI GEREKİYOR' + öneri yaması). Durum hâlâ durduruyorsa (ör. veri gerçekten bağsızsa) ileti DEVİR NEDEN DURDU kuralına uyar: hangi fatura / iade / kart, ne yapmalı, nereye — 'destek ekibine iletin' tek çıkış OLAMAZ. KABUL (iki TZ, kalıcı test): sondanın üç verisi + v2.5.1'in gerçek koduyla üretilmiş veride aynı sıra (BM-K4A-2); devir 'done', Mutabakat yeşil, kart / bakiye devirli = devirsiz; taban kırmızısı beklenen nedenle.
3. DEVİRLİ DOSYADA AÇIK İADE ALACAĞI (BM-D5T3-1 (2) + BM-D4C3-1 (7) AYNEN): alıştan iadenin açık alacağı (D5 TUR 3 §12 verisi: alış 240 peşin, iade 120 açık) devirli dosyada Açık Faturalar'da 'Alacak (Alıştan İade)' satırı Kalan 120, özet Açık Alacak 120; Alacak Yaşlandırma devirsizdeki dilimde (Vadesi Gelmemiş 120); Genel Bakış / Şirketler Özeti aynı; satış gibi GÖRÜNMEZ (yön). Fatura Tutarı sütunu: arşivdeki özgün tutar / yön okunabiliyorsa devirsizle aynı (240), okunamıyorsa neden cümlesiyle BİLİNEN SINIR (raporda cümle AYNEN). Satıştan iade (ters yön) ve iki şirket ayrıca. D4c TUR 3'ün BİLİNEN SINIRLAR'ındaki iki cümle rapora düzeltilmiş hâliyle. KABUL: iki TZ, kalıcı test, devirli = devirsiz (ders 59: yön hatası yapan kod GEÇEMEMELİ — tutarı aynı, yönü ters veri).
4. G1 (BM-DKA1213-1 (G1) AYNEN — S-DKA611-1 = A'nın eksik uygulanan alt sınıfı): Kayıt Tarihi VE yükleme günü 2.4.9 kilidinin İÇİNDE olan Excel kartı — 30.06 Cari Mizanı 2.400 B / 0 A / 2.400 = Hesap 120; kilitli dönemin Cari Ekstresi'nde 'Açılış (devir) · 1. taksit' satırı YOK; satır 2.5.1'deki yerinde (BM-DKA1213-1'de yazılı tarih — 2.5.1'in gerçek koduyla karşılaştır). Kabul testine dört sınıf BİRLİKTE (ders 59): (a), (b), 'ikisi de içeride', kilitsiz dosya; devirli dosyada aynı (programın kendi devri). Eski kural yardımcısı TEK kaynak (yukarıda YAZILMAZ).
5. KS36-2 = A SINAMASI (BM-SORU-17 (4) AYNEN): devirden önce hareketi olup bakiyesi 0 olduğu için açılış satırı olmayan carinin türü yeni yılda DEĞİŞTİRİLEMEZ (devirli = devirsiz). Programın bugünkü davranışını kalıcı testle sına (iki TZ; tür değiştirme ekranının sunucu ucu); fark çıkarsa düzelt (`server/routes/accounts.mjs`) — ret iletisi açık Türkçe (ne oldu, neden, ne yapmalı, nereye).
{_is_s10()}
   NOT: D4c TUR 3 'Faturasız' sütununu devirli = devirsiz yaptı (B5; `test/devir-d4a1-uzman.test.mjs` tam eşitlik) — önce TABANINDA ölç: S'nin kalanı varsa kodla, yoksa yalnız kalıcı kabul testi (göç 64 gereksizse YAZMA).
7. MUTABAKAT — KİLİT ANINDAKİ CARİ HESAPLARI DENETİMİ (BM-D4A13-1 (4); TUR 13 O1 değerlendirmesi yukarıda AYNEN): önerilen denetim (`party:accounts-at-lock`) kilitli dönemde Cari Mizanı ↔ 120 farkını yakalar mı — ÖNCE yanlış alarm ölçümü: 2.5.1'in gerçek koduyla üretilmiş veri, 100 bin veri, devirli dosya, kilitsiz dosya (iki TZ) — hiçbirinde yanlış kırmızı YOKSA kodla (TUR 13'ün O1 sınıf (a) mutantında kırmızı, düzeltilmiş kodda yeşil); yanlış kırmızı varsa KODLAMA — 'BAŞ MİMAR KARARI GEREKİYOR' + ölçüm tablosu. Mutabakat ekranında yeni satırın adı yazım düzenine uyar.
{IS_V}
Her iş için ÖNCE küçük senaryoda kırmızı test (tabanda BEKLENEN NEDENLE kırmızı — iletisi okunur), sonra düzeltme, sonra 100 bin veride ölçüm.
9. KÂHİN KARŞILAŞTIRMASI (kâhin DEĞİŞMEZ): `npm run test:kahin-cari`, `npm run test:kahin-defter` ve muhasebe sürücüsü (`test/bagimsiz/muhasebe-surucu/kos.mjs`, devirli senaryolar, iki TZ — senaryo grubuyla en az iki parça, her parça ≤ ~30 dk) tabanda ve sende; değişen her satırın nedeni karar numarasıyla; 'kâhinin sonraki bakımına girdi' listesi ayrı (X'in Ocak POS satırları, G1, açık iade alacağı).
10. HIZ (ders 47, 52, 53 (a)): değişen HER yol 100 bin veride eski ↔ yeni — Cari Listesi, cari kartı, taksit kartı, Açık Faturalar, Alacak Yaşlandırma, Cari Mizanı / Cari Ekstre, Mutabakat (İş 7 girdiyse — tam koşu süresi), Banka › POS, Alt Hesap Mizanı, ön izleme / kuru koşu / takaslı devir; "olay döngüsü en çok" ayrıca. Özel kilidi GÖRÜNÜR biçimde bekleyerek iste: `flock -x -w 3600 {SP}/olcum.lock <komut>` (bekleme süresini kanıta yaz; alamazsan 'DOĞRULANMADI' + betik yolu, ana oturum ölçer); ölçümden hemen önce `cat /proc/loadavg` — 1 dk yük 2'nin üstündeyse o ölçüm GEÇERSİZ; iki sıra (UTC'de eski önce, İstanbul'da yeni önce). Kötüleşen yol birleşmez — nedeni ve önerisi rapora.
11. MUTASYON: her düzeltilen kural için en az bir mutant (iki TZ; ayrı kopya) — X: iz satırı tutarıyla sayılır (çift sayım), komisyon iki kez, ödeme kuruluşu banka POS'u gibi; 2: iade bağı devirde düşer; 3: iade alacağı satış yönünde; G1: alt sınıf ayrımı kalkar; 7: denetim kilit tarihini okumaz; yaşayan mutant = eksik test → test eklenir.
12. KOMŞU TESTLERİ (ders 10, 58, 60): değişen her işlevin çağıranları uzaklık 2'ye kadar `git grep` ile (TUR 13'ün betiği `docs/kanit/2026-12-04/d4a13-komsu/` başlangıç); DERS 60: para çekirdeğine dokunduğun için BÜTÜN mutabakat ve güvenilirlik testleri (`test/mutabakat*.test.mjs`, `test/guvenilirlik*` — package.json'daki kısa koşuları) komşu listesine ZORUNLU girer; kaynak tarayıcılar (lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni, ci-kapi-listesi, kanit-araci) DAHİL; iki TZ, son kodda; dosya adlarıyla tek tek sayım. Tam `npm test` YOK — ana oturum D4a TUR 14 + D4c TUR 4 birleşiminde BİR KEZ koşar (ders 41).
13. KUSURSUZ UÇTAN UCA (yalnız sunucu değiştiği için ekran senaryosu YAZMA): devirle ilgili mevcut e2e'lerden değişen yollarına dokunanları (Açık Faturalar, Banka › POS, cari kartı — `git grep` ile) iki TZ'de koş; tablo dosya adlarıyla.

## Kabul
Her iş: eski kodda (taban; ayrı SEYREK kopya — `git worktree add --detach --no-checkout <yer> {TABAN}` → `git -C <yer> sparse-checkout set server client test tools docs .github .claude package.json package-lock.json` → `git -C <yer> checkout` → `ln -s {ANA}/node_modules <yer>/node_modules`; yer `/dev/shm/d4a14-<kısa>/…`; iş bitince `git worktree remove --force <yer>`) BEKLENEN NEDENLE kırmızı (iletisi okunur), sende yeşil, iki TZ. Devirsiz dosyada hiçbir gözlenebilir sayı değişmez (G1'in kullanıcı kararlı istisnası hariç): değişen her okuma yolunun yanıtı 100 bin veride eski ↔ yeni bayt bayt (zaman alanları hariç). 100 bin veride takaslı devir KANCASIZ 'done', yeni yılın Mutabakat'ı yeşil, devirli-devirsiz satırları 0 (iki TZ) — K'de bekleyen POS satışlı ve açık iade alacaklı veriyle. DERS 59 TABLOSU raporda.
KESİNTİYE DAYANIKLILIK: her koşu parçası ≤ ~10–15 dk; her bitmiş parçanın ham çıktısı ve her kod adımı HEMEN commit edilip yedek dalına gönderilir; rapor taslağı adım adım; 'SÜREN KOŞU' satırı her uzun koşudan önce.
BEKLEME (ders 50): arka plan koşusunu `sleep` / `while` döngüsüyle YOKLAMA; koşuyu arka planda başlat, bitiş bildirimini bekle ya da ön planda süre sınırıyla koş. Kendi arka plan işin sürerken turunu BİTİRME — rapor vermeden bitirme.

{KURALLAR_KULLANICI}
{kurallar('d4a14', taban=TABAN)}
{rapor()}
Rapora AYRICA: X TABLOSU (X.3 alt durumları · banka POS'u / ödeme kuruluşu · devirli · devirsiz · Cari Listesi / kart / 120 / 102 / 108.T / 519 / 653 · Banka › POS bekleyen net · Mutabakat · iki TZ) + S1 OKUYUCU TABLOSU (okuyucu · satır · iz nasıl sayılıyor · test); BM-K4B4-DEVIR TABLOSU (sondanın üç verisi + v2.5.1 verisi · devir sonucu · kart · bakiye · Mutabakat · taban ↔ sen · iki TZ); İADE TABLOSU (ekran · devirli · devirsiz · Fatura Tutarı · iki TZ); G1 TABLOSU (dört sınıf · tarih · Cari Mizanı · 120 · ekstre satırı · v2.5.1 ↔ taban ↔ sen); KS36-2, S ve V TABLOLARI yapıldılarsa; İŞ 7 YANLIŞ ALARM ÖLÇÜMÜ; DERS 59 TABLOSU; 100 BİN SINIF TABLOSU; devirsiz eşdeğerlik tablosu; GÖÇ; muhasebe sürücüsü red / ölçülemedi sayıları taban ↔ bu tur; KOMŞU tablosu (dosya adlarıyla; ders 60 satırları ayrıca); DEVİR NEDEN DURDU (eklenen / değişen / kaldırılan her neden ve ret iletisi — AYNEN); KURU BİRLEŞİM sonucu (çalışma dalı + D4c TUR 4); CI LİSTESİ; 'SONRAKİ DEVİR TURUNA' listesi; D5'E (ekran gerektiren) listesi; kâhin bakımına girdi listesi; KILAVUZ önerisi.
"""

if __name__ == '__main__':
    assert '[doldurulacak]' not in D4A14
    for _e, _y in (("\n2. X — K'DE", "\n1. X — K'DE"), ("\nS. VADELİ BORÇ", "\n6. VADELİ BORÇ"), ("\nV. TUR 11'İN", "\n8. TUR 11'İN")):
        assert D4A14.count(_e) == 1, _e
        D4A14 = D4A14.replace(_e, _y)
    yol = ANA + '/' + DEVAM + '/d4a14-istem.txt'
    open(yol, 'w', encoding='utf-8').write(D4A14)
    print('yazıldı', yol, len(D4A14), 'taban', UC)
