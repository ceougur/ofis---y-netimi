#!/usr/bin/env python3
# 2.5.2 UD #4586 DÜZELTME TURU — DEVAM 4 (ajan 'ud4586e'; KULLANICI KARARI S-UD4586-4 = A — BM-SORU-39) — görev metni üreticisi. Ana oturum, 11.12.2026.
# Bulgular: dar kontrol dk-ud4586d'nin iki ORTA'sı (aynı kök — kilit kalkarken kesilen taksitler kaydedilmiyor; yeniden kilitte / iade iptalinde büyüme SON taksite yığılıyor),
# DÜŞÜK K8 (kilitli hâlde ödenmiş görünen karta kalanı aşan tahsilat; kartın kendi hesabı kuralına giren iadeyi saymıyor — BM-UD4586E-K8) ve üç küçük (a1kilitliVade,
# açılış notu, "201" yorumu). Kullanıcı (12:21 UTC, AYNEN): "düşük bulguyu, fren sorusunu hemen bir ajana düzelltirelim. ajan kapsamını özeleştirine göre yap. dar kontrol
# sonucu gelen bulgu varsa ekleyelim düzeltmeye" → DAR kapsam.
# Bu metin ana metnin (ud4586-istem.txt) ve üç ekin (ud4586b / c / d-istem.txt) EKİDİR; çelişkide bu metin geçer.
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/ud4586e-uret.py   (çıktı: docs/devir/2.5.2-DEVAM/ud4586e-istem.txt — göndermeden önce OKUNUR, ders 56)
import subprocess

ANA = '/home/user/ofis---y-netimi'
DEVAM = 'docs/devir/2.5.2-DEVAM'
TABAN = '4a40408b32b343533158ec81dbefa43ab637064b'  # t252-ud4586d-son: ud4586d'nin son commit'i 42fba22c2 + ana oturumun G34 test değişikliği
AG_UC = '42fba22c22281a571bb0155bee1f3014e274decb'  # ud4586d yedek dalının ucu (claude/ajan-252-ud4586d)
DK_UC = 'ffc1165d1d4a0a6a36ec1d4775b51bd3f9d0b364'  # dar kontrol dk-ud4586d yedek dalının ucu (claude/ajan-252-dk-ud4586d; TABAN'ın torunu)


def _git(*a):
    r = subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True)
    assert r.returncode == 0, ('git', a, r.stderr)
    return r.stdout


def oku(yol):
    return open(ANA + '/' + yol, encoding='utf-8').read()


IS = oku('docs/2.5.2-IS-LISTESI.md')
C_SAT = IS.split('\n## C. SORULAR', 1)[1].split('\n## D. KARARLAR', 1)[0].split('\n')
D_SAT = IS.split('\n## D. KARARLAR', 1)[1].split('\n')


def blok(satirlar, kod):
    yer = [i for i, l in enumerate(satirlar) if l.startswith('- ' + kod + ' (')]
    assert len(yer) == 1, (kod, len(yer))
    i = yer[0]
    j = i + 1
    while j < len(satirlar) and satirlar[j].strip() and not satirlar[j].startswith('- ') and not satirlar[j].startswith('#'):
        j += 1
    return '\n'.join(satirlar[i:j]).rstrip()


def arasi(metin, bas, son):
    i = metin.index(bas)
    j = metin.index(son, i + len(bas))
    return metin[i:j].strip()


# Taban denetimi
_git('fetch', '-q', 'origin', 'claude/ajan-252-ud4586d', 'claude/ajan-252-dk-ud4586d')
assert _git('rev-parse', 'origin/claude/ajan-252-ud4586d').strip() == AG_UC, 'ud4586d yedek dalının ucu değişti'
assert _git('rev-parse', 'origin/claude/ajan-252-dk-ud4586d').strip() == DK_UC, 'dar kontrol yedek dalının ucu değişti'
assert _git('rev-parse', 't252-ud4586d-son^{commit}').strip() == TABAN, 't252-ud4586d-son etiketi TABAN değil'
for ata, torun in ((AG_UC, TABAN), (TABAN, DK_UC), ('e8f58a955', TABAN)):
    r = subprocess.run(['git', '-C', ANA, 'merge-base', '--is-ancestor', ata, torun])
    assert r.returncode == 0, (ata, torun, 'ata değil')
assert sorted(_git('diff', '--name-only', AG_UC, TABAN).split()) == ['test/ud4586b-iade-kart-252.test.mjs']
fark = sorted(_git('diff', '--name-only', 'e8f58a955', TABAN, '--', 'server', 'client', 'tools', '.github', 'package.json').split())
assert fark == ['server/app.mjs', 'server/routes/invoices.mjs', 'server/routes/ledger.mjs'], fark
_docs = _git('ls-tree', '--name-only', TABAN, DEVAM + '/').split()
for ad in ('ud4586d-rapor.md', 'ud4586d-tasarim.md'):
    assert DEVAM + '/' + ad in _docs, ad
_dk = _git('ls-tree', '-r', '--name-only', DK_UC, '--', DEVAM + '/dk-ud4586d-rapor.md', 'docs/kanit/2026-12-11/dk-ud4586d/').split()
for ad in (DEVAM + '/dk-ud4586d-rapor.md',) + tuple('docs/kanit/2026-12-11/dk-ud4586d/' + s for s in ('sonda.mjs', 'sonda2.mjs', 'sonda3.mjs')):
    assert ad in _dk, ad
assert 'test/ud4586d-kilit-degisimi-252.test.mjs' in _git('ls-tree', '-r', '--name-only', TABAN, 'test/').split()
_dkr = _git('show', DK_UC + ':' + DEVAM + '/dk-ud4586d-rapor.md')
for parca in ('## BULGU 1', '## BULGU 2', 'a1kilitliVade', 'c2ikinci', '"201"'):
    assert parca in _dkr, parca

SORU = blok(C_SAT, 'S-UD4586-4')
assert 'YANITLANDI 12:21 UTC' in SORU, SORU[:200]
S39 = blok(D_SAT, 'BM-SORU-39')
K8 = blok(D_SAT, 'BM-UD4586E-K8')
DKR = blok(D_SAT, 'BM-DKUD4586D-R')
S38 = blok(D_SAT, 'BM-SORU-38')
SURE = blok(D_SAT, 'BM-SURE-1')
for ad, b in (('SORU', SORU), ('S39', S39), ('K8', K8), ('DKR', DKR), ('S38', S38), ('SURE', SURE)):
    assert len(b) > 300, ad

# KS35-1 = A — iş listesi D'den AYNEN (ud4586d-uret.py ile aynı çıkarım)
_kc = [l for l in D_SAT if l.startswith('- BAŞ MİMAR KARARI 03.12.2026 14:10 UTC — BM-KC35-1')]
assert len(_kc) == 1
KS351_BM = arasi(_kc[0], '(3) KS35-1 (', ' (4) BM35-2')
_ks = [l for l in D_SAT if l.startswith('- KULLANICI KARARI 03.12.2026 14:12 UTC — S-KS35 (')]
assert len(_ks) == 1
KS351_K = _ks[0][2:_ks[0].index(';')] + ' … ' + arasi(_ks[0], 'Aynı iletide itiraz edilmedi: BM-KC35-1 (3) KS35-1 = A', ' NEREYE')
assert 'kilit kalkınca kural kalkar' in KS351_BM and 'kilit kalkınca kural kalkar' in KS351_K

# S-T4-1-K = A — 2.5.1 iş listesi C'den AYNEN
_t4 = [l for l in oku('docs/2.5.1-IS-LISTESI.md').split('\n') if 'S-T4-1-K (kilit paketi tur 1 raporu §9' in l]
assert len(_t4) == 1 and _t4[0].startswith('- YANITLANDI (28.11 00:40 UTC')
T4K = _t4[0]

# S118 (= B), S129 (= A), S238 (= A) — 2.5.0 iş listesi C'den AYNEN
_250 = oku('docs/2.5.0-IS-LISTESI.md').split('\n')


def tek(bas):
    y = [l for l in _250 if l.startswith(bas)]
    assert len(y) == 1, (bas, len(y))
    return y[0].strip()


S118 = tek('  S118 (PARA KURALI')
S129 = tek('  S129 (Ç5-B toplu sorusu TS-3')
S238 = tek("  S238 (cari kâhini bakımı 24'ün P-1'i")
assert 'B (öneri): kartın KENDİ kalanı' in S118 and 'YANITLANDI (06:14)' in S118
assert 'YANITLANDI (13:26) = A' in S129
assert 'A (ÖNERİ): geri gelen tutar küçülmenin TERSİYLE' in S238

METIN = """# 2.5.2 UD #4586 DÜZELTME TURU — DEVAM 4 (ajan 'ud4586e'; yedek dalı claude/ajan-252-ud4586e)

Sen bu turun DÖRDÜNCÜ DEVAM ajanısın (ders 46: her tur temiz bağlamlı yeni ajan). Önceki ajan (ud4586d) Dönem Kilidi değişince faturanın kendi taksit kartını yeniden kuran işlevi yazdı (son kod @@TABAN9@@ = o ajanın son commit'i @@AG9@@ + ana oturumun G34 test değişikliği). Dar kontrol (dk-ud4586d) AYNI kökten iki ORTA bulgu buldu: kilit kalkarken kesilen taksitler hiçbir yere yazılmıyor → kilit yeniden konunca (BULGU 1) ya da kilit kalkıkken iade iptal edilince (BULGU 2) kart geri büyürken tutar ESKİ vadelerine değil SON taksite yığılıyor (Gecikmiş Borç eksik; kalıcı). Kullanıcı bunların ŞİMDİ düzeltilmesini, DÜŞÜK bulgunun (K8: kilitli hâlde ödenmiş görünen karta kalanı aşan tahsilat yazılabiliyor) ve dar kontrolün küçük bulgularının da AYNI turda düzeltilmesini istedi (S-UD4586-4 = A, BM-SORU-39 — aşağıda AYNEN). Düzeltilmiş kod yeni adayın tam testine girecek.

## KAPSAM — DAR (kullanıcı 11.12.2026 12:21 UTC, AYNEN: "ajan kapsamını özeleştirine göre yap"; CLAUDE.md Verimlilik 'ÖZ ELEŞTİRİ' (1)–(5) + aşağıdaki BM-SURE-1)
- YAPILACAK (yalnız bunlar): (A) kilit kalkınca kesilen taksitlerin KALICI kaydı; kilit yeniden konunca ve kilit kalkıkken iade iptal edilince / düzenlenince AYNI taksitlere geri büyüme (BULGU 1, BULGU 2, a1kilitliVade); (B) K8: kilitli hâlde kartın KENDİ hesabı — tahsilat sınırı ve TEK kartın ayrıntısındaki kendi hesap alanları — kuralına giren iadenin kartta tutulan payını sayar (BM-UD4586E-K8); (C) iki küçük: açılıştaki yeniden kurmanın notu, G34 test yorumu "201" → "200"; (D) çekirdek testler E1–E5 iki TZ + eski kopyada kırmızı; değişen alanın mevcut testleri (UTC); mutantlar.
- YAPILMAYACAK (ana oturum, dar kontrol ve aday kapısı yapar — sen KOŞMA, YAZMA): v2.5.1 karşılaştırması, iki işaretli iadeli kurgu, devirli dosya, kapsayan Mevcut Borç kartı kurgusu, yedekten geri yükleme, eşzamanlılık, tam `npm test`, e2e, komşu taraması, mutabakat / güvenilirlik tohumları, kâhin / sürücüler (`test/bagimsiz/**` — K8 modelleri orada; DOKUNMA, KOŞMA), gerçek veri, hız ölçümü (açılış taraması dahil), ekran yürüyüşü. Yeni denetim / uyarı / ileti / özellik EKLEME ve önerme (ÖZ ELEŞTİRİ 4) — gördüğün başka sorunu rapora TEK satır yaz, kovalama.
- SÜRE: ANA YANIT hedefi ~1 saat; toplam ≤ ~2 saat. Aşılıyorsa süren adımı bitir, kalanı DENENMEYEN'e yaz, raporu ver. Ana oturum 'bitir ve raporla' gönderirse süren koşunu bitir, yenisini başlatma (ders 46).
- ANA YANIT: İş 0 + 1 + 2 + 3 — E1–E5 iki TZ YEŞİL; eski kopyada beklenen kırmızılar BEKLENEN NEDENLE; ud4586b + ud4586c + ud4586d test dosyaları yeni kodda iki TZ YEŞİL (yalnız aşağıdaki izinli değişikliklerle) → commit (iletisi `ud4586e ANA YANIT:` ile BAŞLAR — ana oturum yedek dalını bu iletiyle izler, yeniden koşusuna o commit'ten başlar) + yedek dalı + rapor taslağına 'ANA YANIT' bölümü → commit + gönder. Sonra İş 4 + 5 → son rapor.

## GÖREV METNİN KAYNAKLARI
1. ANA METİN `@@ANA@@/@@DEVAM@@/ud4586-istem.txt` — YALNIZ şu bölümleri oku ve uygula: KULLANICI KARARLARI, Ortak kurallar (kanit.mjs, `yuk-kilit.sh` sarıcısı, KESİNTİYE KARŞI dahil), Rapor. Öbür bölümlerinin ve üç ekin (ud4586b / ud4586c / ud4586d-istem.txt) İş / Kabul / Dosya Sınırı maddeleri bu turda GEÇERSİZ.
2. Kodu anlamak için (kendi ağacında, Hazırlık 1'den sonra): `@@DEVAM@@/ud4586d-tasarim.md` ve `ud4586d-rapor.md` (gerekirse ud4586b / ud4586c tasarım notları).
3. Bulgu kanıtı ve kurgu verisi: dar kontrolün raporu `git show @@DK9@@:@@DEVAM@@/dk-ud4586d-rapor.md` (BULGU 1, BULGU 2, DEĞERLENDİRMELER'deki a1kilitliVade satırı) ve sondaları `git show @@DK9@@:docs/kanit/2026-12-11/dk-ud4586d/sonda.mjs` (K2n), `sonda2.mjs` (b1iptal, a1kilitliVade), `sonda3.mjs` (c2ikinci). Sondaları KOŞMA; veriyi kendi testine taşı.
4. BU DOSYA — çelişkide BU DOSYA GEÇER.
ADLAR: 'ud4586e' — yedek dalı `claude/ajan-252-ud4586e`, rapor `@@DEVAM@@/ud4586e-rapor.md`, tasarım notu `@@DEVAM@@/ud4586e-tasarim.md`, kanıt `docs/kanit/2026-12-11/ud4586e-*`, koşu adları `ud4586e-<ad>`, geçici klasör `TMPDIR=/root/destek-ortam/ud4586e/tmp` (ÖNCE `mkdir -p` — yoksa koşu mkdtemp ENOENT ile sıfır testle düşer), eski kopya `/root/destek-ortam/ud4586e/eski-c`, mutasyon kopyaları `/root/destek-ortam/ud4586e/mut-<ad>`.

## KULLANICI KARARI S-UD4586-4 = A (iş listesi C, AYNEN)
@@SORU@@

## UYGULAMASI (iş listesi D, AYNEN — BM-SORU-39; BAŞ MİMAR yorumları kullanıcıya gösterilir, değiştirebilir)
@@S39@@

## K8 KAPSAMI — BAŞ MİMAR KARARI (iş listesi D, AYNEN; BM-SORU-39 (5)'teki 'formun önerdiği tutar ve taksit seçimi bu turda DEĞİŞMEZ' cümlesini GERİ ALIR)
@@K8@@

## DAR KONTROLÜN SONUCU VE ANA OTURUMUN YENİDEN ÜRETİMİ (iş listesi D, AYNEN)
@@DKR@@

## ÖNCEKİ KARAR (iş listesi D, AYNEN — BM-SORU-38; (4): kilit yeniden konunca kart kilitteki hâline döner)
@@S38@@

## KURAL KAYNAKLARI (AYNEN)
KS35-1 = A — baş mimar kararı BM-KC35-1 (3), iş listesi D:
@@KS351_BM@@
Kullanıcının aynı iletideki kararı (iş listesi D):
@@KS351_K@@
Dayandığı kullanıcı kararı S-T4-1-K = A (2.5.1 iş listesi C):
@@T4K@@
S238 = A (2.5.0 iş listesi C; kullanıcının 14.11 06:31 kuralıyla — "bana sorun varsa önerilerini uygula" — öneri A uygulandı; kesim kaydı ve 'aynı taksitlere geri' düzeni bu karardan):
@@S238@@
S118 = B (2.5.0 iş listesi C; YANITLANDI 11.11 06:14 = B — sınır, soru ve formun önerdiği tutar kartın KENDİ kalanından):
@@S118@@
S129 = A (2.5.0 iş listesi C — kartın GÖSTERDİĞİ sayılar tek kuyruktan; bu turda DEĞİŞMEZ):
@@S129@@

## AJAN SÜRESİ KURALI (iş listesi D, AYNEN)
@@SURE@@

## Hazırlık
1. Kendi ağacında (kendi commit'in YOKKEN): `git fetch origin claude/ajan-252-dk-ud4586d claude/ajan-252-ud4586d` → `git reset --hard @@TABAN@@` → `git log --oneline -1` @@TABAN9@@ göstermeli; `git merge-base --is-ancestor @@AG9@@ HEAD` başarılı olmalı. Tutmazsa DUR, raporla.
2. `mkdir -p /root/destek-ortam/ud4586e/tmp`; ortam ölçümü (nproc, /proc/loadavg, free -g, df -h /) rapora. Bütün test koşuları `bash /root/destek-ortam/yuk-kilit.sh <komut...>` sarıcısıyla (ana metindeki kural). Yük > 4 ise iki TZ koşusunu ARDIŞIK yap.
3. Okumaya başlangıç noktaları (tahmin değil — kodda doğrula): `server/routes/invoices.mjs` — `relockOwnCards` (ud4586d), `ownCard` (`log` / `restore`), `retarget` (iade yazımında `ownCutItems`), `undoReturnCuts` (iptal / Düzenle: `ownCutItems` → `restore`), `lockKeptReturns` / `lockKept` / `ownTarget`; `server/routes/plans.mjs` — `growForInvoice` (`items`: ters sırayla aynı taksitlere), `shrinkPlan` (`log`), `assertRoom` (K8: `netPaid`; plan-paid / plan-overpay / installment-paid), tek kartın ayrıntısı (`detail` → `shape` → `withQueue`: `ownNext`, satırların `ownRemaining`'i); `server/lib/plans.mjs` `allocate` (kartın kendi hesabı — DEĞİŞMEZ, aşağıda B4); `server/app.mjs` açılıştaki `relockOwnCards` çağrısı; istemcide formun okuduğu alanlar `client/assets/hof-plans.js` (`ownNext`, `ownRemaining`, `totals.ownRemaining` — YALNIZ OKU).
4. Eski kopya (DİSKTE): `git worktree add --detach /root/destek-ortam/ud4586e/eski-c @@TABAN@@`. Eski kopyaya yalnız YENİ test dosyan girer (ders 51).

## TASARIM (dar; tasarım notu ≤ 20 dk → commit + yedek dalı → kod)
A. KESİM KAYDI (BULGU 1, BULGU 2, a1kilitliVade — kök neden dar kontrol raporunun BULGU 1 'Kök neden' paragrafında; kodda doğrula, tasarım notunda 3–5 cümle).
 A1. `relockOwnCards`'ın küçültmesi kesilen taksitleri `ownCard`'ın MEVCUT `log`'uyla alır ve KALICI yazar: kuralını bu değişimde yitiren işaretli iadelerin ödeme alanındaki MEVCUT `ownCutItems` alanına (S238 = A düzeni; yeni alan / şema / göç YOK), iadelerin yazım sırasıyla (rowid) her birine kendi payı kadar bölünerek (toplam = kesilen); bölüşüm kuralını tasarım notunda yaz.
 A2. Kilit yeniden konunca (iade kuralına yeniden girince) büyüme o iadelerin kaydını `restore` olarak alır (`growForInvoice` aynı taksitlere, aynı vadelere yazar) ve kaydı SİLER — ikinci döngüde ve sonraki iptalde çift geri yazım olmaz.
 A3. Kilit kalkıkken işaretli iadenin İPTALİ ve Düzenle'si MEVCUT `undoReturnCuts` yolundan bu kaydı okur (yeni yol yazma; gerekiyorsa tasarım notunda neden).
 A4. Durumdan bağımsız ve idempotent: hangi iadenin kaydı yazılacağı / okunacağı yalnız şimdiki duruma bakar (kuralı dışında + kaydı yok → kesimi alır; kuralı içinde + kaydı var → geri büyür, kayıt silinir); aynı kilitle ikinci çağrı (açılış) hiçbir şey yazmaz. İşaretsiz iade (kilit yokken ya da 2.5.1'in yazdığı) ve onun `ownCutItems`'ı, kapsayan Mevcut Borç kartı, başka kartlar DEĞİŞMEZ.
 A5. Kilitli dönemdeki taksite geri yazım (a1kilitliVade): beklenen = kilitli hâl (taksit kendi vadesine döner). Kilitli dönem için ayrı denetim / ret EKLEME.
B. K8 VE KARTIN KENDİ HESABI (BM-UD4586E-K8).
 B1. TEK yardımcı (`server/routes/invoices.mjs`, dışa açık): verilen kartın faturası için kuralına giren (işaretli, GÜNCEL kilitle tutulan) iadelerin kartta tutulan payı — MEVCUT `lockKept` / `ownTarget` hesabından (kilitli hedef ile kuralı saymayan hedefin farkı; YENİ formül yok); kilit kuralı yoksa, iade kuralına girmiyorsa ya da kart bir faturanın kendi kartı değilse 0. Önce TEK SQL'le aday mı (işaretli etkin iadesi olan faturanın kartı) — değilse 0, ağır durum hesabı yapılmaz (ders 47); yalnız tek kart için çağrılır, listelerde kart başına çağrılmaz.
 B2. `assertRoom` (bütün çağıranları: kart tahsilatı, düzenleme, geri yükleme, çek): kalan = toplam − tutulan pay − net kart tahsilatı (0'da kırpılı); taksit seçiminde (installment-paid) dağılım tutulan payı en eski açık taksitten kapatmış sayar. Ret kodları ve iletileri 2.5.1'deki gibi (yeni ileti YOK).
 B3. TEK kartın ayrıntısında (tahsilat formunun okuduğu): `ownNext`, satırların `ownRemaining`'i, `totals.ownRemaining` ve `totals.extra` tutulan payla — pay iadenin gününde en eski açık taksiti kapatmış sayılır (2.5.1'de iade o taksitleri keserdi; beklenen sayılar aşağıda, v2.5.1'in gerçek kodundan). `totals.ownPaid` = net kart tahsilatı (DEĞİŞMEZ).
 B4. DEĞİŞMEZ (dokunma): `server/lib/plans.mjs` `allocate` (çıktısı Tek Yükümlülük Kuyruğu'nun girdisi — eskisiyle bayt bayt aynı kalır, test/obligation-input-250 hakemi); Taksitler listesi, cari kartının kart listesi (forAccount), özetler, takvim / zil; Mutabakat Testi'nin 'Taksit kartları' denetimi (liste yolundan okur: toplam / tahsilat / kalan = satırlar); kartın GÖSTERDİĞİ Toplam / Tahsil Edilen / Kalan ve satırların Ödenen / Kalan'ı (S129 = A, tek kuyruk); kart tahsilatının iadesinin sınırı. Yamayı bunları besleyen ortak işleve KOYMA. Formun dışındaki tahsilat girişlerinin (Taksitler sayfası, takvim, cari kartındaki kart seçicisi) kendi hesap alanını nereden okuduğunu ve B2-türü kartta ne önerdiğini YALNIZ rapora yaz (değiştirme) — ana oturum ekran yürüyüşünde bakar.
 B5. Kilit kalkınca kart zaten küçüldüğü için pay 0'dır (çift sayım yok) — E5 iddia eder.
C. KÜÇÜKLER. C1: `relockOwnCards`'a not parametresi; Dönem Kilidi yolu bugünkü notu ("Dönem Kilidi değişti") korur; açılış çağrısı (`server/app.mjs`) plan notu olarak "Açılış onarımı: Dönem Kilidi'ne göre yeniden kuruldu", günlük satırı olarak "Açılış onarımı: Dönem Kilidi'ne göre yeniden kurulan taksit kartları" verir (yalnız not / günlük; yeni ileti / bildirim değil). C2: `test/ud4586b-iade-kart-252.test.mjs`'teki "201" yorumu "200" (YALNIZ yorum).

## BEKLENEN SAYILAR (program kodundan TÜRETİLMEDİ — kaynak: kilitli hâl (BM-SORU-38 (4)), v2.5.1'in gerçek kodu (dar kontrolün s1 / s2 / s3 ölçümleri; ana oturumun hayalet3–6 ölçümleri — iş listesi D BM-DKUD4586D-R, BM-SORU-39, BM-UD4586E-K8), S238 = A, S-KS35-2 = A, S118 = B)
Kurgu yardımcıları: `test/ud4586b-iade-kart-252.test.mjs`'in `kur` / `lockTo` / `oku` (dosyayı DEĞİŞTİRMEDEN kendi dosyana AYNEN kopyala; sondanın verisine uyarlarken farkı yorumda yaz). Sahte saat: E1, E2, E4, E5 15.03.2027 10:00 (+03:00); E3 15.01.2027 10:00 (+03:00). Sayılar VERİ TABANINDAN (taksit satırları: vade:tutar) ve yanıt gövdesinden (ders 3, 12); göreli tarih + sahte saat (ders 13, 22).
Sütunlar: kart taksitleri (veri tabanı) · açık taksit · F açığı · D · bakiye · gecikmiş.
E1 (dar kontrolün K2n / b1iptal kurgusu): D 01.11.2026 1.000; F 01.12.2026 900 = 3 × 300 (01.02 / 01.03 / 01.04.2027); kart tahsilatı YOK; Dönem Kilidi 31.12.2026; 10.01.2027 F'ye 1 adet iade (300, işaretli).
- kilitli: 01.02:300 01.03:300 01.04:300 · 01.03:300 01.04:300 · 600 · 1.000 · 1.600 · 1.300
- kaldır: 01.03:300 01.04:300 · 01.03:300 01.04:300 · 600 · 1.000 · 1.600 · 1.300
- 31.12'ye yeniden koy: KİLİTLİ satırla AYNI — eski kod: 01.03:300 01.04:600 · 01.04:600 · 600 · 1.000 · 1.600 · 1.000
- ikinci döngü (kaldır → 31.12): birinci döngüyle AYNI; her adımdan sonra kapat → aynı veriyle aç: sayılar AYNI
- kaldır → iade iptal: 01.02:300 01.03:300 01.04:300 · üçü · 900 · 1.000 · 1.900 · 1.600 — eski kod: 01.03:300 01.04:600 · 01.03:300 01.04:600 · 900 · 1.000 · 1.900 · 1.300
- kaldır → iade iptal → 31.12'ye yeniden koy: bir önceki satırla AYNI
E2 (c2ikinci): başka borç YOK; F E1'deki gibi; 05.01.2027 F2 600 = 2 × 300 (01.03 / 01.04.2027); kilit 31.12.2026; 10.01.2027 F'ye 1 adet iade; adımlar kaldır → 31.12 → 30.11.2026 → kapat → aç.
- kilitli: F 01.02:300 01.03:300 01.04:300 · F'nin açık taksitleri 01.03:300 01.04:300 · gecikmiş 600
- kaldır: F 01.03:300 01.04:300 · aynı · 600
- 31.12: F 01.02:300 01.03:300 01.04:300 · 01.03:300 01.04:300 · 600 — eski kod: F 01.03:300 01.04:600 · 01.04:600 · 300
- 30.11 (fatura kilidin dışında → 2.5.1 hâli): F 01.03:300 01.04:300 · aynı · 600 — eski kod: F 01.04:600 · 01.04:600 · 300
- kapat → aç: 30.11 satırıyla AYNI. F2'nin kartı her adımda DEĞİŞMEZ.
E3 (a1kilitliVade): başka borç YOK; F 01.10.2026 600 = 2 × 300 (01.11 / 01.12.2026); tahsilat yok; kilit 31.12.2026; 10.01.2027 1 adet iade; adımlar kaldır → 31.12.
- kilitli: 01.11:300 01.12:300 · 01.12:300 · F 300 · bakiye 300 · gecikmiş 300
- kaldır: 01.12:300 · 01.12:300 · 300 · 300 · 300
- 31.12: KİLİTLİ satırla AYNI — eski kod: 01.12:600 (açık 01.12:300, gecikmiş 300)
E4 (K8 ve kartın kendi hesabı; kilit 31.12 DEĞİŞMEZ; tahsilatlar 12.01.2027, yönetici, kart tahsilatı ucundan). B3 = E1 verisi. B2 = E1 verisi + 10.12.2026 kart tahsilatı 300 ve iade 3 adet (900).
- B3 ayrıntı (tahsilattan önce): ownNext 01.03 / 300; satırların ownRemaining'i 01.02:0 01.03:300 01.04:300; totals.ownRemaining 600 — eski kod: ownNext 01.02 / 300; 300 / 300 / 300; 900
- B3 sırayla: 700 → 409 plan-overpay (gövdedeki kalan 600); 600 → 2xx, sonra F 0 · D 1.000 · bakiye 1.000 · gecikmiş 1.000; 100 → 409 plan-paid — eski kod: 700 → 2xx
- B3 (ayrı kurgu) 'Fazlasını Avans Yaz' (overpay: true) 700 → 2xx; F 0 · D 900 · bakiye 900 · gecikmiş 900; totals.extra 100; totals.ownRemaining 0 — eski kod: extra 0, ownRemaining 200
- B2 ayrıntı: ownNext YOK (null); satırların ownRemaining'i hepsi 0; 100 (overpay'siz) → 409 plan-paid — eski kod: ownNext 01.03 / 300; 100 → 2xx
- B2 (ayrı kurgu) 'Fazlasını Avans Yaz' 100 → 2xx; D 600 · bakiye 600 · gecikmiş 600; totals.extra 100 — eski kod: extra 0
- DEĞİŞMEZ (yeni ve eski kodda AYNI; testte eski kopyanın sayısıyla da karşılaştır): kartın GÖSTERDİĞİ totals.total / paid / remaining ve satırların paid / remaining'i (tahsilattan önce; B3'te 600'den sonra); totals.ownPaid; Mutabakat Testi'nin 'Taksit kartları' denetimi her adımda tamam.
E5 (kilit kalkınca çift sayım yok): B3 verisi, kilit kaldırılır → kart 01.03:300 01.04:300; ownNext 01.03 / 300; 600 → 2xx, sonra F 0 · D 1.000 (2.5.1 gibi). Eski kodda da YEŞİL (mutant m6'yı öldürür).
DEĞİŞMEZ İDDİA (E1–E3 her adımda): F açığı, D ve bakiye kilitli hâldekiyle AYNI (iade iptali satırları hariç — orada iadesiz faturanın sayıları); kartın Ödenen + Kalan = Toplam; F'nin açığı = kartın Kalan'ı.
DERS 59: testler taksit DAĞILIMINI (veri tabanı) ve vadesi geçmiş taksitli bir 'bugün'de Gecikmiş Borç'u iddia eder — "son taksite yığan" yanlış yol bu yüzden kırmızı olur; her test için raporda 'hangi yanlış kod bu testi geçerdi?' bir satır.

## İşler (SIRA: 0 → 1 → 2 → 3 → 4 → 5; her madde ayrı commit + yedek dalı)
0. Tasarım notu (A1–A5, B1–B5, C; okuyan yerler listesi).
1. KOD A + C.
2. KOD B.
3. TESTLER — yeni dosya `test/ud4586e-kilit-kaydi-252.test.mjs` (kalıcı; iki TZ): E1–E5. `test/ud4586b-iade-kart-252.test.mjs` (C2 yorumu), `test/ud4586c-devirli-iade-252.test.mjs`, `test/ud4586d-kilit-degisimi-252.test.mjs` yeni kodda iki TZ YEŞİL. Bu üç dosyada kırmızı çıkarsa nedenini oku: YALNIZ K8'in yeni reddinden (kilitli hâlde, kuralına giren iadenin payı sayılınca kalanı aşan tahsilat — BM-UD4586E-K8) geliyorsa testin KURULUMUNU en az değişiklikle uyarla (tutarı kartın 2.5.1'deki kendi kalanına indir ya da 'Fazlasını Avans Yaz' — testin amacını koruyan hangisiyse); beklenen sayılara DOKUNMA; her değişikliği raporda dosya:satır + neden + eski / yeni olarak yaz (ana oturum denetler). Başka nedenli kırmızıda DUR, rapora. Eski kopyada E1–E4'ün 'eski kod' hücreleri BEKLENEN NEDENLE KIRMIZI (iletisi okunur — ders 7, 38); kilitli / kaldır satırları ve E5 YEŞİL (kırmızıysa nedenini oku, DUR, raporda).
4. DEĞİŞEN ALANIN MEVCUT TESTLERİ (UTC; ≤ 30 dk'lık parçalar, toplam ≤ 45 dk; aşarsa kalanı listele): `git grep -l -E "period-lock|relockOwnCards|ownCutItems|plan-overpay|plan-paid|installment-paid|ownNext|ownRemaining" -- test ':!test/bagimsiz' ':!test/mutabakat' ':!test/guvenilirlik' ':!test/e2e'`; liste ve sonuç rapora. Kırmızı çıkarsa nedenini oku, testi DEĞİŞTİRME, rapora yaz (ana oturum karar verir) ve devam et (ders 28, 40).
5. MUTASYON (UTC; ayrı kopyada, DİSKTE; yeni test dosyan + ud4586d dosyası): (m1) kilit kalkınca kesim kaydı yazılmaz; (m2) yeniden konmada kayıt okunmaz; (m3) kayıt yeniden konmada silinmez; (m4) iptal kaydı okumaz; (m5) K8 sınırı tutulan payı saymaz; (m6) yardımcı kilidi denetlemez (pay kilit kalkınca da sayılır); (m7) ayrıntı görünümü payı saymaz — hepsi ÖLMELİ; yaşayanın nedeni (ya da eşdeğerliği) raporda.

## Kabul
- ANA YANIT: E1–E5 iki TZ YEŞİL; eski kopyada beklenen kırmızılar BEKLENEN NEDENLE, beklenen yeşiller YEŞİL; ud4586b + ud4586c + ud4586d yeni kodda iki TZ YEŞİL (yalnız izinli değişikliklerle, raporlu).
- TAMAMI: İş 4 UTC'de (kırmızılar nedenleriyle listeli); İş 5'in mutantları ÖLDÜ (ya da eşdeğerliği gerekçeli).
- `git diff @@TABAN9@@ --stat` yalnız DOSYA SINIRI içinde.

## DOSYA SINIRI
- İZİNLİ: `server/routes/invoices.mjs` (yalnız `relockOwnCards` / `ownCard` / `undoReturnCuts` / `retarget`'in `ownCutItems` kısmı / `lockKept` bölgesi + yeni yardımcı ve dışa açılması); `server/routes/plans.mjs` (YALNIZ `assertRoom` ve tek kartın ayrıntı yolu `detail` — liste yolunu da besleyen ortak işlevde değişiklik YASAK); `server/app.mjs` (YALNIZ açılıştaki `relockOwnCards` çağrısının notu); `test/ud4586b-iade-kart-252.test.mjs` (YALNIZ "201" yorumu ve İş 3'teki K8 kurulum uyarlaması); `test/ud4586c-devirli-iade-252.test.mjs` ve `test/ud4586d-kilit-degisimi-252.test.mjs` (YALNIZ İş 3'teki K8 kurulum uyarlaması); yeni test dosyan; `ud4586e-*` belgeleri ve kanıtı.
- YASAK: öbür bütün program dosyaları (`server/lib/plans.mjs`, `server/lib/integrity*.mjs`, `server/lib/obligation-*.mjs`, `server/routes/ledger.mjs`, `server/routes/accounts.mjs` dahil — gerekirse DUR, rapora 'BAŞ MİMAR'); `client/**`; öbür testler (`test/bagimsiz/**` dahil); `.github/**`; `package.json`; `tools/**`; önceki ajanların belgeleri ve kanıtı.

## Rapor (kısa; ana metnin Rapor biçimiyle)
- EN BAŞTA: E1–E4 sayıları önce (@@TABAN9@@) → sonra, iki TZ (tablo); kök neden (kodda doğrulanmış, 3–5 cümle); kayıt düzeni (alan, bölüşüm, silme, idempotentlik); K8 yardımcısı, aday sorgusu ve okuyan yerler (değişen: sınır + ayrıntı; değişmeyen giriş yolları ve B2-türü kartta ne önerdikleri).
- Test uyarlamaları (varsa, dosya:satır); mutasyon sonucu; İş 4 listesi ve sonucu; DENENMEYEN; gördüğün başka sorunlar (yalnız birer satır).
- Ana oturumun yeniden koşacağı komutlar ve yedek dalının son commit'i (`git ls-remote origin claude/ajan-252-ud4586e`).
"""

DEGER = {'@@ANA@@': ANA, '@@DEVAM@@': DEVAM, '@@TABAN@@': TABAN, '@@TABAN9@@': TABAN[:9], '@@AG9@@': AG_UC[:9], '@@DK9@@': DK_UC[:9],
         '@@SORU@@': SORU, '@@S39@@': S39, '@@K8@@': K8, '@@DKR@@': DKR, '@@S38@@': S38, '@@SURE@@': SURE,
         '@@KS351_BM@@': KS351_BM, '@@KS351_K@@': KS351_K, '@@T4K@@': T4K, '@@S238@@': S238, '@@S118@@': S118, '@@S129@@': S129}
for k, v in DEGER.items():
    assert k in METIN, k
    METIN = METIN.replace(k, v)
assert '@@' not in METIN
open(ANA + '/' + DEVAM + '/ud4586e-istem.txt', 'w', encoding='utf-8').write(METIN)
print('yazıldı', len(METIN), 'karakter;', METIN.count('\n') + 1, 'satır; taban', TABAN[:9])
