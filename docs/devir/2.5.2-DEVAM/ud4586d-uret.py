#!/usr/bin/env python3
# 2.5.2 UD #4586 DÜZELTME TURU — DEVAM 3 (ajan 'ud4586d'; KULLANICI KARARI S-UD4586-3 = A — BM-SORU-38) — görev metni üreticisi. Ana oturum, 11.12.2026.
# Bulgu: Dönem Kilidi kaldırılınca / geri alınınca kilit altında yazılmış iadenin faturasının taksit kartı yeniden kurulmuyor (hayalet açık taksit, eksik
# gecikmiş borç; açılış onarımı düzeltmiyor) — D BM-UD4586-HAYALET-YU; dar kontrolün B1'i (D BM-DKUD4586-R). Kullanıcı: "hemen şimdi bir ajana düzelttir,
# tam teste girsin düzeltilmiş hali" / "tam teste yetişir bence bu düzeltme". Kapsam (kullanıcı 11:29–11:35 UTC arası, AYNEN): "ajana öz eleştirine göre kapsamı büyütmeden ver görevi" → DAR.
# Bu metin ana metnin (ud4586-istem.txt) ve iki ekin (ud4586b-istem.txt, ud4586c-istem.txt) EKİDİR; çelişkide bu metin geçer.
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/ud4586d-uret.py   (çıktı: docs/devir/2.5.2-DEVAM/ud4586d-istem.txt — göndermeden önce OKUNUR, ders 56)
import subprocess

ANA = '/home/user/ofis---y-netimi'
DEVAM = 'docs/devir/2.5.2-DEVAM'
TABAN_C = 'e8f58a9550dd2585e95d83edb6bc09ae5ac40c6c'  # ud4586c'nin son commit'i (yedek dalı claude/ajan-252-ud4586c ucu)
DK_UC = '36038ffd0be11aaa1befd145c2401c53c7430e91'    # dar kontrol dk-ud4586'nın son commit'i (yedek dalı claude/ajan-252-dk-ud4586 ucu)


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


# Taban denetimi: e8f58a955 = ud4586c yedek dalının ucu; tabanın ve b506d2bd0'ın torunu; program farkı yalnız dört dosya.
_git('fetch', '-q', 'origin', 'claude/ajan-252-ud4586c', 'claude/ajan-252-dk-ud4586')
uc = _git('rev-parse', 'origin/claude/ajan-252-ud4586c').strip()
assert uc == TABAN_C, ('ud4586c yedek dalının ucu değişti', uc)
dk = _git('rev-parse', 'origin/claude/ajan-252-dk-ud4586').strip()
assert dk == DK_UC, ('dar kontrol yedek dalının ucu değişti', dk)
for ata in ('t252-ud4586-taban', 'b506d2bd0'):
    r = subprocess.run(['git', '-C', ANA, 'merge-base', '--is-ancestor', ata, TABAN_C])
    assert r.returncode == 0, (ata, 'e8f58a955\'in atası değil')
fark = sorted(_git('diff', '--name-only', 't252-ud4586-taban', TABAN_C, '--', 'server', 'client', 'tools', '.github', 'package.json').split())
assert fark == ['server/lib/devir/archive-invoices.mjs', 'server/lib/obligation-input.mjs', 'server/lib/obligation-queue.mjs', 'server/routes/invoices.mjs'], fark
_docs = _git('ls-tree', '--name-only', TABAN_C, DEVAM + '/').split()
for ad in ('ud4586b-rapor.md', 'ud4586b-tasarim.md', 'ud4586c-rapor.md', 'ud4586c-tasarim.md'):
    assert DEVAM + '/' + ad in _docs, ad

SORU = blok(C_SAT, 'S-UD4586-3')
assert SORU.startswith('- S-UD4586-3 (YANITLANDI 11.12.2026'), SORU[:80]
S38 = blok(D_SAT, 'BM-SORU-38')
HAY = blok(D_SAT, 'BM-UD4586-HAYALET-YU')
SURE = blok(D_SAT, 'BM-SURE-1')
for ad, b in (('SORU', SORU), ('S38', S38), ('HAY', HAY), ('SURE', SURE)):
    assert len(b) > 300, ad

# KS35-1 = A — iş listesi D'den AYNEN (baş mimar kararı + kullanıcı kararı satırındaki 'itiraz edilmedi' cümlesi)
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

METIN = """# 2.5.2 UD #4586 DÜZELTME TURU — DEVAM 3 (ajan 'ud4586d'; yedek dalı claude/ajan-252-ud4586d)

Sen bu turun ÜÇÜNCÜ DEVAM ajanısın (ders 46: her tur temiz bağlamlı yeni ajan). Önceki iki ajan kilit / devir altında yazılmış iadenin faturasının KENDİ taksit kartını düzeltti (son kod @@TABAN9@@). Kalan TEK sorun: Dönem Kilidi sonradan KALDIRILINCA ya da faturanın gününün gerisine ALINCA kart yeniden kurulmuyor — hayalet açık taksit, eksik gecikmiş borç; program yeniden açılınca da düzelmiyor. Kullanıcı ŞİMDİ düzeltilmesini istedi (S-UD4586-3 = A, aşağıda AYNEN); düzeltilmiş kod yeni adayın tam testine girecek.

## KAPSAM — DAR (kullanıcı 11.12.2026 11:29–11:35 UTC arası, AYNEN: "ajana öz eleştirine göre kapsamı büyütmeden ver görevi"; CLAUDE.md Verimlilik 'ÖZ ELEŞTİRİ' (1)–(5) + aşağıdaki BM-SURE-1)
- YAPILACAK (yalnız bunlar): (1) kilit değişince işaretli iadesi olan faturaların kartlarını MEVCUT hesapla yeniden kuran tek toplu işlev ve onun iki çağrısı; (2) çekirdek testler (a)–(f), iki TZ, + eski kopyada kırmızı; (3) değişen alanın mevcut testleri (UTC, ≤ 20 dk); (4) dört mutant.
- YAPILMAYACAK (ana oturum, dar kontrol ve aday kapısı yapar — sen KOŞMA, YAZMA): başka kurgular (x1, iki faturalı kapsam, iade Düzenle / İptal), eski yapımın verisiyle açılış, v2.5.1 karşılaştırması, devirli dosya testi, fişlerin toplu kaydındaki kilit yolunun ayrı testi, tam `npm test`, e2e, komşu taraması, mutabakat / güvenilirlik tohumları, kâhin / sürücü, gerçek veri, hız ölçümü, ekran yürüyüşü. Yeni denetim / uyarı / özellik / ileti EKLEME ve önerme (ÖZ ELEŞTİRİ 4) — gördüğün başka sorunu rapora TEK satır yaz, kovalama.
- SÜRE: ANA YANIT hedefi ~45 dk; toplam ≤ ~1,5 saat. Aşılıyorsa süren adımı bitir, kalanı DENENMEYEN'e yaz, raporu ver. Ana oturum 'bitir ve raporla' gönderirse süren koşunu bitir, yenisini başlatma (ders 46).
- ANA YANIT: İş 0 + 1 + 2 — (a)–(f) iki TZ YEŞİL, eski kopyada (a)–(d) beklenen nedenle KIRMIZI, ud4586b + ud4586c test dosyaları DEĞİŞTİRİLMEDEN yeni kodda iki TZ 43 / 43 → commit (iletisi `ud4586d ANA YANIT:` ile BAŞLAR — ana oturum yedek dalını bu iletiyle izler, yeniden koşusuna o commit'ten başlar) + yedek dalı + rapor taslağına 'ANA YANIT' bölümü → commit + gönder. Sonra İş 3 + 4 → son rapor.

## GÖREV METNİN KAYNAKLARI
1. ANA METİN `@@ANA@@/@@DEVAM@@/ud4586-istem.txt` — YALNIZ şu bölümleri oku ve uygula: KULLANICI KARARLARI, KULLANICI KURALI / DERS satırları, Ortak kurallar (kanit.mjs ve `yuk-kilit.sh` sarıcısı dahil), KESİNTİYE KARŞI, Rapor biçimi. Öbür bölümlerinin ve iki ekin (ud4586b / ud4586c-istem.txt) İş / Kabul / Dosya Sınırı maddeleri bu turda GEÇERSİZ.
2. Gerekirse, kodu anlamak için: `@@DEVAM@@/ud4586b-tasarim.md`, `ud4586c-tasarim.md` (kendi ağacında, Hazırlık 1'den sonra).
3. Bulgu kanıtı (gerekirse): dar kontrolün raporu `git show @@DK@@:@@DEVAM@@/dk-ud4586-rapor.md` — yalnız B1 bölümü (dar kontrol 'A: uç durum' önermişti — KULLANICI DÜZELTMEYİ SEÇTİ, öneri geçersiz).
4. BU DOSYA — çelişkide BU DOSYA GEÇER.
ADLAR: 'ud4586d' — yedek dalı `claude/ajan-252-ud4586d`, rapor `@@DEVAM@@/ud4586d-rapor.md`, tasarım notu `@@DEVAM@@/ud4586d-tasarim.md`, kanıt `docs/kanit/2026-12-11/ud4586d-*`, koşu adları `ud4586d-<ad>`, geçici klasör `TMPDIR=/root/destek-ortam/ud4586d/tmp` (ÖNCE `mkdir -p` — yoksa koşu mkdtemp ENOENT ile sıfır testle düşer), eski kopya `/root/destek-ortam/ud4586d/eski-c`.

## KULLANICI KARARI S-UD4586-3 = A (iş listesi C, AYNEN)
@@SORU@@

## UYGULAMASI VE BAŞ MİMAR KARARI (iş listesi D, AYNEN; BAŞ MİMAR KARARI kullanıcıya gösterilir, değiştirebilir)
@@S38@@

## KURAL KAYNAKLARI (AYNEN)
KS35-1 = A — baş mimar kararı BM-KC35-1 (3), iş listesi D:
@@KS351_BM@@
Kullanıcının aynı iletideki kararı (iş listesi D):
@@KS351_K@@
Dayandığı kullanıcı kararı S-T4-1-K = A (2.5.1 iş listesi C):
@@T4K@@

## BULGU (iş listesi D, AYNEN)
@@HAY@@

## AJAN SÜRESİ KURALI (iş listesi D, AYNEN)
@@SURE@@

## Hazırlık
1. Kendi ağacında (kendi commit'in YOKKEN): `git fetch origin claude/ajan-252-ud4586c` → `git reset --hard @@TABAN@@` → `git log --oneline -1` @@TABAN9@@ göstermeli; `git merge-base --is-ancestor t252-ud4586-taban HEAD` başarılı olmalı. Tutmazsa DUR, raporla.
2. `mkdir -p /root/destek-ortam/ud4586d/tmp`; ortam ölçümü (nproc, /proc/loadavg, free -g, df -h /) rapora. Bütün test koşuları `bash /root/destek-ortam/yuk-kilit.sh <komut...>` sarıcısıyla (ana metindeki kural). Ana oturumun arka planda mutabakat tohumları koşuyor (yük ~3): yük > 4 ise iki TZ koşusunu ARDIŞIK yap.
3. Okumaya başlangıç noktaları (tahmin değil — kodda doğrula): `server/routes/invoices.mjs` — `lockKeptReturns` (işaretli iade + GÜNCEL kilit), `ownTarget`, `ownCard` (küçültme `shrinkPlan`; büyütme dalı `growForInvoice`), `repairOwnCards`; `server/routes/ledger.mjs` — `PUT /api/admin/period-lock` ve fişlerin toplu kaydındaki `lockThrough` (kodda 'AYNI işlev' yorumu var); `server/app.mjs` — açılış onarımları (`ownCardRepair`).
4. Eski kopya (DİSKTE): `git worktree add --detach /root/destek-ortam/ud4586d/eski-c @@TABAN@@`. Eski kopyaya yalnız YENİ test dosyan girer (ders 51).

## TASARIM (dar)
1. KÖK NEDEN (kodda doğrula; tasarım notunda 3–5 cümle): kartın tutulması (`lockKeptReturns` / `ownTarget`) ve uzantı güncel kilide bakıyor; ama kartın taksit satırları yalnız iade yazılırken / düzenlenirken / iptalde ve karttaki tahsilat düzenlenince yeniden kuruluyor — kilit değişince kurulmuyor; açılış onarımı hedefi sıranın (hayaletli) açığından hesapladığı için düzeltmiyor.
2. TEK İŞLEV: işaretli (kuralına giren) iadesi olan KARTLI faturalar için MEVCUT `ownCard` hesabını çalıştıran toplu yeniden kurma işlevi — YENİ hedef formülü, YENİ küçültme / büyütme mekanizması YAZILMAZ. Aday seçimi TEK sorguyla (yalnız işaretli iadesi olan kartlı faturalar); fatura başına iş yalnız onlar için (ders 47).
3. İKİ ÇAĞRI: (a) Dönem Kilidi'ni yazan ORTAK işlevde (PUT period-lock ve lockThrough aynı işlevden geçiyorsa TEK yer), kilit yazıldıktan SONRA, AYNI veri tabanı işleminde; (b) açılışta bir kez, mevcut onarımların yanında. Kilidi yazan başka bir yol bulursan tasarım notunda listele; ortak işleve bağlanmıyorsa kod yazmadan rapora 'BAŞ MİMAR' diye yaz.
4. YENİDEN KONMA (BAŞ MİMAR KARARI — BM-SORU-38 (4)): aynı işlev kilit yeniden konunca da çalışır; `ownCard`'ın MEVCUT büyütme dalı kartı kilitteki hâline döndürmeli ((i)). Döndürmüyorsa YENİ büyütme kodu YAZMA ve (ii)'yi de YAZMA: ölçülen sayılarla 'BAŞ MİMAR KARARI GEREKİYOR' de, ana oturum karar verir (BM-SORU-38 (4)'teki 'ajan (ii) yolunu TAM uygular' cümlesi bu turda kullanıcının kapsam iletisiyle DARALTILDI). Yarım yol (yeniden konmada çift sayım ya da hayalet) birleşmez — test (e) iddia eder.
5. DEĞİŞMEZ: işaretsiz iade (kilit yokken ya da 2.5.1'in yazdığı) ve onun kartı, kapsayan Mevcut Borç kartı, başka kartlar; kilidin yazımı, ret koşulları, kilitten önceki adım, dondurulmuş defter; devir yolları — devirli dosyaya DOKUNMA, kilit zincirinin devir gününü (K) tutup tutmadığını yalnız KODDAN oku, rapora bir cümle.
6. Tasarım notu (≤ 15 dk) → commit + yedek dalı → kod.

## BEKLENEN SAYILAR (program kodundan TÜRETİLMEDİ — kaynak: KS35-1 = A + S-UD4586-3 = A'nın metni (kilit kalkınca 2.5.1 sayıları; v2.5.1'in gerçek koduyla ölçüldü — BULGU), S-KS35-2 = A (kilitli sayılar), BM-SORU-38 (4) (yeniden konma))
Kurgu = `test/ud4586b-iade-kart-252.test.mjs`'in yardımcılarıyla (`kur`, `lockTo`, `oku` — dosyayı DEĞİŞTİRMEDEN, gereken yardımcıları kendi dosyana AYNEN kopyala): D = eski borç satışı 1.000 (01.11.2026); F = 01.12.2026 taksitli satış 900 = 3 × 300 (kart taksitleri 01.02 / 01.03 / 01.04.2027); 10.12.2026 kart tahsilatı 300; Dönem Kilidi 31.12.2026; 10.01.2027 F'ye iade (B2: 3 adet = 900; K2: 1 adet = 300); saat 15.01.2027.
Sütunlar: kart Toplam / Ödenen / Kalan · açık taksitler · F açığı · D · bakiye · gecikmiş:
- KİLİTLİ (31.12): B2 900/900/0 · yok · 0 · 700 · 700 · 700 — K2 900/600/300 · 01.04 300 · 300 · 1.000 · 1.300 · 1.000.
- KİLİT KALDIRILINCA ve 30.11.2026'YA GERİ ALININCA (= 2.5.1): B2 300/300/0 · yok · 0 · 700 · 700 · 700 — K2 600/300/300 · 01.04 300 · 300 · 1.000 · 1.300 · 1.000.
- AYNI VERİYLE YENİDEN AÇILIŞTAN SONRA: bir önceki satırla AYNI.
- KALDIRILIP 31.12.2026'YA YENİDEN KONUNCA: KİLİTLİ satırla AYNI ((i)).
- DEĞİŞMEZ İDDİA (her eylemden sonra): F açığı, D, bakiye, gecikmiş KİLİTLİ hâldekiyle AYNI; kartın Ödenen + Kalan = Toplam; F'nin açığı = kartın Kalan'ı.
- ESKİ KOPYA (@@TABAN9@@) — kırmızıların BEKLENEN NEDENİ: kaldırılınca / geri alınınca B2 900/300/600 · 01.03 + 01.04 · 600 · 100 · 700 · 100; K2 900/300/600 · 01.03 + 01.04 · 600 · 700 · 1.300 · 700; yeniden açılışta aynı; yeniden konunca KİLİTLİ satırla aynı (o hücre eski kodda YEŞİL).
- Sayılar VERİ TABANINDAN / yanıt gövdesinden (ders 3, 12); göreli tarih + sahte saat (ders 13, 22).

## İşler (SIRA: 0 → 1 → 2 → 3 → 4; her madde ayrı commit + yedek dalı)
0. Tasarım notu (tasarım 6).
1. KOD — tasarım 2–5.
2. TESTLER — yeni dosya `test/ud4586d-kilit-degisimi-252.test.mjs` (kalıcı; iki TZ; DERS 59: her test için 'hangi yanlış kod bu testi geçerdi?' raporda bir satır): (a) B2 kaldır; (b) K2 kaldır; (c) B2 ve K2 30.11'e geri al; (d) kaldırılmış hâlde kapat → aynı veriyle aç — sayılar aynı; (e) kaldır → 31.12'ye yeniden koy; ayrıca (f) kilit YOKKEN yazılmış (işaretsiz) iadenin kartı kilit kaldırma / geri almada DEĞİŞMEZ. Her testte DEĞİŞMEZ İDDİA. `test/ud4586b-iade-kart-252.test.mjs` + `test/ud4586c-devirli-iade-252.test.mjs` DEĞİŞTİRİLMEDEN yeni kodda iki TZ 43 / 43.
3. DEĞİŞEN ALANIN MEVCUT TESTLERİ (UTC, tek koşu, ≤ 20 dk; aşarsa kalanı listele): `git grep -l -E "period-lock|repairOwnCards|ownCardRepair" -- test ':!test/bagimsiz' ':!test/mutabakat' ':!test/guvenilirlik' ':!test/e2e'`; liste ve sonuç rapora. Kırmızı çıkarsa nedenini oku; beklenti değiştirilecekse DUR, rapora (ders 28, 40).
4. MUTASYON (UTC; ayrı kopyada, DİSKTE; yeni test dosyan + ud4586b / ud4586c dosyaları): (n1) kilit değişince yeniden kurma yapılmaz; (n2) yeniden kurma yalnız kilit kaldırılınca çalışır, geri alınınca çalışmaz; (n3) yeniden konmada yeniden kurma yapılmaz; (n4) aday seçimi işaretsiz iadeleri de kapsar — dördü de ÖLMELİ; yaşayanın nedeni raporda.

## Kabul
- ANA YANIT: (a)–(f) iki TZ YEŞİL; eski kopyada (a)–(d) BEKLENEN NEDENLE KIRMIZI (iletisi okunur — ders 7, 38), (e) ve (f) YEŞİL (kırmızıysa nedenini oku, DUR, raporda); ud4586b + ud4586c dosyaları yeni kodda iki TZ 43 / 43.
- TAMAMI: İş 3 UTC'de YEŞİL (ya da listelenen kalan); İş 4'ün dört mutantı ÖLDÜ (ya da eşdeğerliği gerekçeli).
- `git diff @@TABAN9@@ --stat` yalnız DOSYA SINIRI içinde.

## DOSYA SINIRI
- İZİNLİ: `server/routes/invoices.mjs` (yalnız `lockKeptReturns` / `ownTarget` / `ownCard` / `repairOwnCards` bölgesi ve yeni toplu yeniden kurma işlevi); `server/routes/ledger.mjs` (YALNIZ kilit yazıldıktan sonra o işlevin çağrısı); `server/app.mjs` (YALNIZ açılıştaki çağrı); yeni test dosyan; `ud4586d-*` belgeleri ve kanıtı.
- YASAK: öbür bütün program dosyaları (plans.mjs ve obligation-queue.mjs dahil — gerekirse DUR, rapora 'BAŞ MİMAR'); `client/**`; `test/` altındaki mevcut dosyalar; `.github/**`; `package.json`; `tools/**`; önceki ajanların belgeleri ve kanıtı.

## Rapor (kısa; ana metnin Rapor biçimiyle)
- EN BAŞTA: B2 / K2 sayıları her kilit eyleminde önce (@@TABAN9@@) → sonra, iki TZ (tablo); kök neden (kodda doğrulanmış, 3–5 cümle); iki çağrının yeri ve işlem bütünlüğü; yeniden konmanın sonucu ((i) tuttu mu); devirli dosyada kilit zinciri (bir cümle).
- Aday seçimi sorgusu ve kilit değişiminde fatura başına iş sayısı (ölçüm YOK).
- Mutasyon sonucu; İş 3 listesi ve sonucu; DENENMEYEN; gördüğün başka sorunlar (yalnız birer satır).
- Ana oturumun yeniden koşacağı komutlar ve yedek dalının son commit'i (`git ls-remote origin claude/ajan-252-ud4586d`).
"""

DEGER = {'@@ANA@@': ANA, '@@DEVAM@@': DEVAM, '@@TABAN@@': TABAN_C, '@@TABAN9@@': TABAN_C[:9], '@@DK@@': DK_UC[:9],
         '@@SORU@@': SORU, '@@S38@@': S38, '@@KS351_BM@@': KS351_BM, '@@KS351_K@@': KS351_K, '@@T4K@@': T4K,
         '@@HAY@@': HAY, '@@SURE@@': SURE}
for k, v in DEGER.items():
    assert k in METIN, k
    METIN = METIN.replace(k, v)
assert '@@' not in METIN
open(ANA + '/' + DEVAM + '/ud4586d-istem.txt', 'w', encoding='utf-8').write(METIN)
print('yazıldı', len(METIN), 'karakter;', METIN.count('\n') + 1, 'satır; taban', TABAN_C[:9])
