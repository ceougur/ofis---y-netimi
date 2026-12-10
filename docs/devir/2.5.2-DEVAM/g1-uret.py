#!/usr/bin/env python3
# 2.5.2 DEVİR TURU G1 — 2.4.9 kilidinin İÇİNDEKİ Excel kartının ödenen kısmı cari tarafta da eski yerinde (S-DKA611-1 = A'nın 'ikisi de içeride' alt sınıfı).
# Kullanıcı 10.12.2026 ~11:50 UTC AYNEN: "G1 birleşik düzeltme turunu beklemek zorunda mı? şimdi başlayamaz mı?" → BAŞ MİMAR KARARI BM-G1-0 (iş listesi D).
# Maddeler ve kararlar iş listesinden / raporlardan AYNEN çekilir (elle yazılmaz).
# Ana oturum. Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/g1-uret.py
import subprocess
ANA = '/home/user/ofis---y-netimi'
exec(open(ANA + '/docs/devir/2.5.2-DEVAM/ortak.py', encoding='utf-8').read())  # SP, DEVAM, hazirlik, kurallar, rapor, KURALLAR_KULLANICI


def _git(*a):
    r = subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True)
    assert r.returncode == 0, ('git', a, r.stderr)
    return r.stdout


def oku(yol):
    return open(ANA + '/' + yol, encoding='utf-8').read()


TABAN = 't252-g1-taban'
TABAN_NE = ("7. adımın birleşik sınama ağacı t252-s7-a ile AYNI commit: çalışma dalı 7d8bf76d5 + KTB 171c5ccf7 + KTA-2 bfa7d0816 + KTA-POS 8b792e41c "
            "+ KTA-IADE b3f69c1e5'in yerel birleşimi (dördü çakışmasız; iş listesi D BM-G1-0)")
UC = _git('rev-parse', '--short=9', TABAN + '^{commit}').strip()
assert UC == 'a81f6f6e9', UC


def tabandan(yol):
    return _git('show', TABAN + ':' + yol)


def var_mi(yol):
    return subprocess.run(['git', '-C', ANA, 'cat-file', '-e', TABAN + ':' + yol]).returncode == 0


IS = oku('docs/2.5.2-IS-LISTESI.md')          # ana ağaç (BM-G1-0 tabanda YOK — metne AYNEN girer)
CLAUDE = oku('CLAUDE.md')
I4A14 = tabandan(DEVAM + '/d4a14-istem.txt')
RK2 = tabandan(DEVAM + '/kta2-rapor.md')
OZET_C = tabandan('docs/kanit/2026-12-10/kta2-c/ozet.txt').strip()


def tek(bas, metin, basta=True):
    s = [l for l in metin.split('\n') if (l.startswith(bas) if basta else bas in l)]
    assert len(s) == 1, f'{bas!r}: {len(s)} satır'
    return s[0]


def bolum(baslik, metin, bitis='## '):
    """'baslik' satırından 'bitis' ile başlayan ilk satıra kadar (bitiş dahil değil) AYNEN."""
    t = metin.split('\n')
    b = [i for i, l in enumerate(t) if l.startswith(baslik)]
    assert len(b) == 1, baslik
    son = next(j for j in range(b[0] + 1, len(t)) if t[j].startswith(bitis))
    return '\n'.join(t[b[0]:son]).strip()


def arasi(metin, bas, son):
    """metin içinde 'bas'tan 'son'a kadar (son dahil değil) AYNEN; ikisi de bir kez geçmeli."""
    assert metin.count(bas) == 1, bas
    i = metin.index(bas)
    j = metin.index(son, i)
    return metin[i:j].strip()


# --- iş listesi (AYNEN) ---
G1_0 = tek('BM-G1-0 (G1 ÖNE ALINDI', IS, basta=False)
S_DKA611_1 = tek('- S-DKA611-1 (SORULACAK', IS)
DKA_G1 = arasi(tek('- BAŞ MİMAR KARARI 05.12.2026 02:42 UTC — BM-DKA1213-1', IS), '(G1, ORTA)', '(F, ORTA')
KTA2_R = tek('- BAŞ MİMAR KARARI 10.12.2026 10:18 UTC — BM-KTA2-R', IS)
CI1161 = arasi(tek('- BAŞ MİMAR KARARI 05.12.2026 02:41 UTC — BM-CI1161-1', IS), 'NEDEN (ana oturum', "Bu commit'in CI'si")
NEDEN = tek('- DEVİR NEDEN DURDU — 2.5.1 ve 2.5.2', CLAUDE)

# --- görev metinleri / raporlar (AYNEN) ---
IS4 = tek('4. G1 (BM-DKA1213-1', I4A14)
IS0_D = arasi(tek('0. İLK İŞ — YENİDEN ÜRET', I4A14), '(d) G1', '(e) NASIL BOZULUR')
K2_8 = bolum('## 8. G1 TABLOSU', RK2)
K2_24_2 = tek('2. **(c) G1**', RK2)

# Görev metninde adı geçen dosyalar tabanda VAR mı (yanlış yol yazılmasın)
YOLLAR = """server/lib/ledger-opening.mjs server/lib/account-lines.mjs server/routes/plans.mjs server/lib/accounts.mjs server/routes/ledger.mjs
server/lib/general-ledger.mjs test/devir-d4a13-o1.test.mjs test/g1-hiz-esdegerlik-250.test.mjs test/fixtures/kta2-g1/uretim.json
test/fixtures/kta2-g1/g1-uret.mjs.txt test/fixtures/kta2-g1/g1-kilit.mjs.txt test/fixtures/kta2-g1/v249-g1-251.sqlite.gz test/fixtures/kta2-g1/v249-kilitsiz-251.sqlite.gz
docs/kanit/2026-12-10/kta2-c/g1-oneri.diff docs/kanit/2026-12-10/kta2-c/g1-oneri-yama.py docs/kanit/2026-12-10/kta2-c/kta2-g1-252.test.mjs.txt
docs/kanit/2026-12-10/kta2-c/g1-dort.sh docs/kanit/2026-12-10/kta2-c/g1-oku.mjs.txt
docs/devir/2.5.2-DEVAM/kta2-rapor.md docs/devir/2.5.2-DEVAM/d4a13-rapor.md docs/devir/2.5.2-DEVAM/d4a14-rapor.md docs/devir/2.5.2-DEVAM/d4a14-istem.txt""".split()
for y in YOLLAR:
    assert var_mi(y), ('tabanda yok', y)
assert 'frozenInside' not in tabandan('server/lib/ledger-opening.mjs')  # yama tabanda yok


def ortam(ad):
    return f"""ORTAM: aynı makinede KTA-POS2 (devir kod ajanı), KC-38 (kâhin bakımı) ve ana oturumun 7. adım birleşik sınaması (tam test, üç parça; tam test kilidini TUTUYOR — sen tam `npm test` KOŞMA, gerekmiyor) çalışıyor — dört ajan yerinden üçü dolu; yük yüksek olabilir. Her büyük kopyadan önce `df -h /` ve bellek grubu boşluğu (aşağıda BELLEK GRUBU komutu) — disk 5 GB'ın altına inecekse kopyayı AÇMA; aynı anda en çok BİR 100 bin kopyası, DİSKTE kendi klasöründe (`{SP}/{ad}/`; /dev/shm KULLANILMAZ); grup boşluğu 2048 MB'ın, 1 dk yük 4'ün altındayken ağır koşu; kendi kopyalarını iş bitince TAM yoluyla sil (`git worktree remove --force <tam yol>`). 100 bin veri `{SP}/temiz-100k`'nın TAZE kopyası (yoksa `bash {DEVAM}/ortam/veri-100k.sh` — yük kuralıyla). Ölçüm kilidi başka ajanın / ana oturumun uzun koşusunda olabilir: özel kilidi GÖRÜNÜR biçimde bekleyerek iste (`flock -x -w 3600 {SP}/olcum.lock <komut>`), beklediğin süreyi kanıta yaz; alamazsan o ölçüm 'DOĞRULANMADI' + betik yolu (ana oturum ölçer) — bekleme yüzünden öbür işleri durdurma. Bu tur YEREL bir etiketten başlıyor: İLK commit'ini (tasarım notu) HEMEN yedek dalına gönder — taban ancak o zaman kopmaya karşı korunur."""


def kuru(ad, kardes):
    k = ', '.join(f'`origin/claude/ajan-252-{x}`' for x in kardes)
    return f"""BİTİŞTE KURU BİRLEŞİM (ZORUNLU, rapora): `git merge-tree --write-tree HEAD <hedef>` — `claude/epic-thompson-w0lc2l` (bitişte `git fetch origin claude/epic-thompson-w0lc2l`), {k} (her biri için önce `git fetch origin <dal>`; dal yoksa ya da tabanla aynıysa 'gönderim yok' yaz) — çakışma varsa SENİN tarafını daralt (aynı dosyada yalnız kendi çağrı satırların; komşu satırlara dokunma). Çakışmasızsa etkileşen dosyaların testlerini birleşik ağaçta (ayrı kopya, DİSKTE) iki TZ koş, sayıları rapora."""


G1 = f"""Sen DestekOfis projesinde 2.5.2'nin DEVİR TURU G1 kod ajanısın (DEVİR YERİ; eforun high; para çekirdeği — cari defter tarafı). İŞİN TEK MADDE: S-DKA611-1 = A'nın eksik 'ikisi de içeride' alt sınıfı — 2.4.9 kuralıyla donmuş (2.5.0'dan önce kilitlenmiş) dönemin İÇİNDE hem yüklenmiş hem ödenmiş Excel kartının ödenen kısmı, cari tarafta da (Cari Mizanı, Cari Ekstre, plan kartı, cari bakiye okuyucuları) eski yerinde kalır — 2.5.1'deki gibi, Ana Defter'le uyumlu. Bugün (taban) Ana Defter doğru (Hesap 120 2.400 / 0 / 2.400), cari taraf kartı Kayıt Tarihi'ne kaydırıyor (Cari Mizanı 30.06 2.400 / 600 / 1.800; ekstre satırı 15.06 — 2.5.1'de 20.11). Kök neden ve öneri yaması KTA-2'den hazır (aşağıda AYNEN). AYNI ANDA KTA-POS2 (bekleyen POS'un devri) ve KC-38 (kâhin bakımı) çalışıyor — dosya sınırı aşağıda; onların yerlerine dokunma.

{hazirlik(taban=TABAN, taban_ne=TABAN_NE)} A tablosunda satırın 7. adım (yalnız G1 notu); D'deki kararlar aşağıda AYNEN.
3. Sonra oku (kendi ağacında): KTA-2 raporu `{DEVAM}/kta2-rapor.md` (§8 G1 TABLOSU ve §24 #2 aşağıda AYNEN; §26 DOĞRULANMADI); KTA-2'nin G1 kanıt klasörü `docs/kanit/2026-12-10/kta2-c/` BAŞTAN SONA (öneri yaması `g1-oneri.diff`, uygulayıcısı `g1-oneri-yama.py`, okuma betikleri `g1-dort.sh` / `g1-oku.mjs.txt`, kalıcı test önerisi `kta2-g1-252.test.mjs.txt`, ham çıktılar ve `ozet.txt`); fikstürler `test/fixtures/kta2-g1/` (`uretim.json` üretim düzenini söyler — gerçek eski sürüm koduyla mı üretildiğini DOĞRULA); D4a TUR 13 raporu `{DEVAM}/d4a13-rapor.md` (O1 — S-DKA611-1 = A'nın ilk uygulaması; `test/devir-d4a13-o1.test.mjs`); D4a TUR 14 raporu `{DEVAM}/d4a14-rapor.md` ('G1 TABLOSU — YAPILMADI'); eski kural yardımcısı `server/lib/ledger-opening.mjs` (oldRulePinnedPlans ve çevresi) ile çağıranları (`git grep -n "oldRulePinnedPlans\\|pinnedOld\\|excelPaid" -- server`).

## KULLANICI KARARI (iş listesi C, AYNEN)
{S_DKA611_1}

## BAŞ MİMAR KARARLARI VE BULGULAR (iş listesi D, AYNEN)
{G1_0}
Dar kontrol bulgusu (BM-DKA1213-1, AYNEN): {DKA_G1}
{KTA2_R}
Sınıf (a)'nın Mutabakat / Kural Değişikliği Farkı davranışı (BM-CI1161-1, AYNEN): {CI1161}

{KURALLAR_KULLANICI}
{NEDEN}

## D4a TUR 14'TEN (AYNEN)
{IS4}
Veri düzeni (İş 0'dan): {IS0_D}
BU TURDA (BAŞ MİMAR, BM-G1-0): (i) eski kural yardımcısı D4a TUR 14'te ve KTA-2'de YAZILMAZ idi — bu turda YALNIZ cari tarafı seçeneği için YAZAR (aşağıda DOSYA SINIRI); TEK kaynak ilkesi AYNEN. (ii) Yukarıdaki /dev/shm yolları ESKİDİ (10.12.2026'dan beri /dev/shm KULLANILMAZ) — kopyalar `{SP}/g1/v249` ve `{SP}/g1/v251` (DİSKTE).

## KTA-2 RAPORUNDAN (AYNEN)
{K2_8}

{K2_24_2}
('ledger-opening.mjs bu turda yazılmaz dosya' KTA-2'nin turu içindi — bu turda yukarıdaki BU TURDA (i).)

KTA-2 G1 kanıt özeti (`docs/kanit/2026-12-10/kta2-c/ozet.txt`, AYNEN):
{OZET_C}

## BAŞ MİMAR NETLEŞTİRMESİ (bu tur; kullanıcıya gösterilir)
(1) KURAL AYNEN (S-DKA611-1 = A): hedef 2.5.1'in GERÇEK davranışı — 'ikisi de içeride' sınıfında cari taraf Ana Defter'le aynı yerde (KTA-2 §8: Cari Mizanı 30.06 2.400 / 0 / 2.400; ekstre satırı 20.11), iki TZ. Sınıf (a), sınıf (b) ve kilitsiz dosyada sonuç TABANLA AYNI (§8: 'üç kodda aynı' / 'taban = öneri'); 2.5.0'dan SONRA kilitlenmiş dosya DEĞİŞMEZ. (2) YOL (BAŞ MİMAR KARARI): eski kural yardımcısı (`server/lib/ledger-opening.mjs`) TEK KAYNAK kalır — cari tarafında bölge mantığı YENİDEN YAZILMAZ; KTA-2'nin öneri yaması (yalnız cari tarafı çağrılarının verdiği seçenek) BAŞLANGIÇ noktası. Körü körüne uygulama: önce tabanda kırmızıyı üret, yamanın her koşulunun ('iki yerleşim de bölgede', 'eski maddelerin hepsi bölgede', 'eski maddelerden biri donmuş satırlarda GERÇEKTEN var') neden gerektiğini tasarım notuna yaz; aynı tek kaynakla daha sade / daha doğru bir yol görürsen gerekçesiyle o. Ana Defter'in çağrısı (`server/routes/ledger.mjs`) ve kural farkı hesabı (ruleDiff) DEĞİŞMEZ — Ana Defter / yevmiye / mizan / Hesap 120 / Mutabakat'ın kural farkı denetimi G1 dosyasında da BAYT BAYT aynı. (3) TEK CEVAP: eski kural kararını okuyan BÜTÜN cari tarafı okuyucuları (OKUYUCU TABLOSU — `git grep` ile; tahminle değil: cari satırları — iki çağrı, plan kartı yolu, `server/lib/accounts.mjs`'in pinnedOld / excelPaid okuması, bunlardan beslenen Cari Mizanı, Cari Ekstre, Cari Listesi / cari kartı bakiyesi, Alacak Yaşlandırma, Açık Faturalar, PDF / Excel çıktıları) aynı kartı AYNI yerde gösterir; bir okuyucu seçeneği almazsa iki ekran çelişir — her okuyucuya en az bir sınama. (4) DEVİRLİ HÂL: 'ikisi de içeride' dosyasının devri bugün 'Kural Değişikliği Farkı' ile 409 duruyor (sınıf (a) ile aynı; 2.5.1'de de Mutabakat'ta aynı uyarı — yukarıda BM-CI1161-1). Senden sonra yeniden üret (iki TZ, iki devir seçeneği): durma sürüyor mu, iletisi DEVİR NEDEN DURDU'nun dört alanına uyuyor mu (ne oldu / neden / ne yapmalı — Kural Farkı Düzeltme Fişi / nereye); fiş yazıldıktan sonra devir açılıyor mu, açılırsa devirli = devirsiz mi (Cari Mizanı — Devir sütunu, Cari Ekstre, kart, Alacak Yaşlandırma, Mutabakat). İleti ya da devir dosyası değişmesi gerekiyorsa KODLAMA (devir dosyaları başka ajanların alanı) — öneri yaması + 'BİRLEŞİK DÜZELTME TURUNA'; yeni bir para / kapama kuralı gerekiyorsa 'KULLANICIYA SORULMALI'. (5) VERİ (anayasa TEST VERİSİ kuralı; kullanıcı 04.12: '2.5.1 son sürüm'): 2.4.9 kilidi yalnız 2.5.0'dan önceki sürümlerde kurulabilir — veri o sürümün GERÇEK koduyla (`git worktree add --detach {SP}/g1/v249 v2.4.9`; etiket yoksa tabanda `git tag -l 'v2.4.*'` ile en yakın) API'sinden üretilir, sonra v2.5.1'in gerçek koduyla (`git worktree add --detach {SP}/g1/v251 v2.5.1`) açılıp (göç + dondurma — dondurmanın BİTMESİNİ bekle: BM-CI1161-1'in yarışı) karşılaştırma yapılır. KTA-2'nin fikstürleri bu düzende üretildiyse kullan (`uretim.json`'u oku, üretimi bir kez yeniden koşup aynı sonucu gör); değilse yeniden üret. (6) KAPSAM: yalnız bu alt sınıf. Kararların söylemediği yeni bir sınıf (ör. kilit kaldırılıp yeniden konmuş, kilit ileri / geri taşınmış, aynı carinin iki kartı — biri içeride biri dışarıda, kart silinip yeniden yüklenmiş) farklı sonuç veriyorsa ve kural iki okumaya izin veriyorsa KODLAMA — 'KULLANICIYA SORULMALI' (iki seçenek + öneri + her okumada sayılar; uç durumsa üçüncü seçenek 'Uç durum böyle kalsın (BİLİNEN SINIR)').

## İşler (SIRA: 0 → 1 → 2 → 3, sonra kanıt; her madde ayrı commit'lerde)
0. İLK İŞ (koddan ÖNCE, commit + yedek dalına gönder; `{DEVAM}/g1-tasarim.md`): TABANINDA yeniden üretim (iki TZ) — §8'in dört sınıfı × devirsiz / devirli × (Cari Mizanı 30.06 B / A / Bakiye, Hesap 120, Cari Ekstre satır günü, plan kartında ödenen kısmın günü, cari bakiye, Alacak Yaşlandırma dilimi) — taban · v2.5.1'in gerçek kodu · öneri yaması (KTA-2'nin `g1-dort.sh` düzeniyle; kendi klasöründe uyarla); OKUYUCU TABLOSU ((3)); NASIL BOZULUR listesi (kilit sınır günü tam K, gece yarısı İstanbul ↔ UTC, iki kilitli dönem, kilit kaldırılıp yeniden konmuş, kilit ileri taşınmış, kartın bir kısmı / tamamı ödenmiş, aynı carinin içeride + dışarıda iki kartı, kart silinip yeniden yüklenmiş, Kural Farkı Düzeltme Fişi yazılmış / yazılmamış, devir iki seçenek + Geri Al + Devri Yenile, yedekten geri yükleme, 2.5.1'den gelen veri); DERS 59: kalıcı kabul testinin her beklenen sayısı için 'hangi yanlış kod bu testi geçerdi?' (seçenek hiç verilmezse = taban; seçenek Ana Defter çağrısına da verilirse; 'GERÇEKTEN var' koşulu atlanırsa; 'hepsi bölgede' koşulu 'biri bölgede'ye inerse; okuyuculardan biri seçeneği almazsa).
1. KOD ((2), (3)): tek kaynakta seçenek + cari tarafı çağrıları; değişen her dosya ayrı açıklamalı commit.
2. KALICI TEST: KTA-2'nin önerisinden (`kta2-g1-252.test.mjs.txt` → `test/` altında gerçek test; fikstür `.txt` dosyaları gerçek fikstüre) — dört sınıf BİRLİKTE + devirli hâl + OKUYUCU TABLOSU'nun her okuyucusu; tabanda BEKLENEN NEDENLE kırmızı (§: '30.06 cari Alacak 600 ↔ beklenen 0'), sende yeşil, iki TZ; DERS 59 TABLOSU testin başında kısa yorum + raporda. Ana Defter tarafı için ayrı iddia: G1 dosyasında Ana Defter / Hesap 120 / Mutabakat'ın kural farkı satırı taban = sen (bayt bayt).
3. DEVİRLİ HÂL ((4)): yeniden üretim + tablo; kod yalnız dosya sınırı içinde.
4. KÂHİN KARŞILAŞTIRMASI (kâhin DEĞİŞMEZ): `npm run test:kahin-cari`, `npm run test:kahin-defter` ve muhasebe sürücüsü (`npm run test:surucu-muhasebe`; iki TZ; TEST BÖLME) tabanda ve sende; değişen her satırın nedeni karar numarasıyla (S-DKA611-1); muhasebe kâhininin S-DKA611 senaryoları (s170 / s181 aileleri) ve cari kâhininin bu karara ait satırları ayrıca; kapanması beklenen yapım aşaması kayıtları raporda (listeyi ANA OTURUM yeniden üretir — sen `test/bagimsiz/**`'a YAZMA).
5. HIZ (ders 47, 52, 53 (a) — DEĞİŞEN HER YOL): 100 bin temiz veride (2.4.9 kilidi YOK — 'donmuş eski kurallı koşu yoksa sorgu yok' yolu; sonuç ve süre bayt bayt / aynı bantta olmalı) eski ↔ yeni: Cari Listesi, cari kartı, Cari Ekstre, Cari Mizanı, plan kartı, Alacak Yaşlandırma, Mutabakat tam tarama; 2.4.9 kilitli büyük veri varsa (`test/g1-hiz-esdegerlik-250.test.mjs`'in düzeni) aynı yollar; "olay döngüsü en çok" ayrıca; ölçümden hemen önce `cat /proc/loadavg` — 1 dk yük 2'nin üstündeyse o ölçüm GEÇERSİZ (yük düşmüyorsa ölçümü 'DOĞRULANMADI' + betik yolu bırak, ana oturum ölçer); iki sıra. BM-HIZ-D2 (kullanıcı: 'bu civarlardaysa düzeltme yapmayalım').
6. MUTASYON (iki TZ; ayrı kopyada, DİSKTE): seçenek Ana Defter çağrısına da verilir; 'GERÇEKTEN var' koşulu atlanır; 'hepsi bölgede' → 'biri bölgede'; cari tarafı çağrılarından her biri AYRI AYRI seçeneksiz bırakılır (her biri farklı bir test yakalamalı); seçenek her kartta (bölge denetimi olmadan) eski yere koyar — testler yakalamalı; yaşayan mutant = eksik test.
7. KOMŞULAR (ders 10, 58, 60): `git grep` taramasıyla — eski kural yardımcısını / pinnedOld / excelPaid okuyan her yolun testleri (`test/devir-d4a13-o1.test.mjs`, `test/g1-hiz-esdegerlik-250.test.mjs`, defter hız eşdeğerlik testleri dahil), cari satırları / plan kartı / Cari Mizanı / Cari Ekstre / Alacak Yaşlandırma / Açık Faturalar testleri, Dönem Kilidi ve 2.4.9 dondurma testleri, Kural Farkı Düzeltme testleri, devir testleri (`test/devir-*`); cari defterine dokunduğundan BÜTÜN mutabakat ve güvenilirlik testleri ZORUNLU komşu (ders 60); beş kaynak tarayıcı (ders 58); dokunan e2e'ler (cari ekstre / plan kartı). Parça listeleri kanıta.
8. EKRAN: 'ikisi de içeride' dosyasında cari kartı, Cari Ekstre, Cari Mizanı (ekran + PDF + Excel) taban ↔ sen ekran görüntüsü — sayılar ve tarih satırı; görünüm değişmez (ders 57 — yeni denetim yok); EKRAN YÜRÜYÜŞÜ İÇİN adımlar (ana oturum yürür).

## Kabul
Her yeni / değişen sınama: tabanda (AYRI kopya, DİSKTE — `git worktree add --detach {SP}/g1/eski {TABAN}` → `ln -s {ANA}/node_modules {SP}/g1/eski/node_modules`; iş bitince önce bağlantıyı sil, sonra `git worktree remove --force {SP}/g1/eski`) BEKLENEN NEDENLE kırmızı (iletisi okunur), sende yeşil, iki TZ. 'İkisi de içeride': sen = v2.5.1'in gerçek kodu (cari taraf) ve Ana Defter = taban. Sınıf (a), (b), kilitsiz, 2.5.0'dan sonra kilitlenmiş: sen = taban (bütün okuyucular). 100 bin temiz veride hiçbir gözlenebilir sayı / ileti değişmez (Cari Listesi, Cari Mizanı, Cari Ekstre, plan kartı, Alacak Yaşlandırma, Hesap Mizanı, Ana Defter, Mutabakat — zaman alanları hariç, bayt bayt). Devirli hâl tablosu raporda. DERS 59 TABLOSU raporda.
KESİNTİYE DAYANIKLILIK: her koşu parçası ≤ ~10–15 dk; her bitmiş parçanın ham çıktısı ve her kod adımı HEMEN commit edilip yedek dalına gönderilir; rapor taslağı adım adım; 'SÜREN KOŞU' satırı her uzun koşudan önce.

## DOSYA SINIRI
YAZAR: `server/lib/ledger-opening.mjs` (YALNIZ eski kural yardımcısının cari tarafı seçeneği — Ana Defter'in kararı, kural farkı hesabı ve öbür işlevler DEĞİŞMEZ); `server/lib/account-lines.mjs` (YALNIZ eski kural yardımcısının iki çağrısı — KTA-POS2 aynı dosyanın POS / iz kollarına yazabilir, o satırlara dokunma); `server/routes/plans.mjs` (YALNIZ o çağrı); `server/lib/accounts.mjs` (YALNIZ pinnedOld / excelPaid satırları ve YALNIZ gerekiyorsa — gerekçe tasarım notunda; POS / iz kolları KTA-POS2'nin); OKUYUCU TABLOSU'nda cari tarafı okuyucusu olarak adıyla listelenen ve seçeneği alması gereken başka bir çağrı varsa YALNIZ o çağrı (gerekçe tasarım notunda); testler ve fikstürler (`test/**`; `test/bagimsiz/**` HARİÇ); yeni uçtan uca senaryo (`test/e2e/**`; ci.yml'ye EKLEME).
YAZILMAZ (yalnız OKU): `server/routes/ledger.mjs` (Ana Defter'in çağrısı DEĞİŞMEZ; dosyanın devir POS bloğu KTA-POS2'nin), `server/lib/general-ledger.mjs`, `server/lib/ledger-rule-249/**`, `server/lib/devir/**`, `server/lib/bank/**`, `server/lib/migrations.mjs` (göç YOK), `server/lib/integrity.mjs`, `server/lib/integrity-scope.mjs`, `server/lib/financial-statements.mjs`, `server/routes/invoices.mjs`, `server/routes/tax.mjs`, `server/routes/devir.mjs`, `server/lib/obligation-queue.mjs`, `server/lib/insight/**`, `client/**`, `test/bagimsiz/**`, `.github/**`, `package.json`, `tools/**`.
DOSYA SINIRI DIŞINDA KALIRSA KODLAMA: iş YAZILMAZ dosyalarından birine dokunmadan yapılamıyorsa DUR — 'BAŞ MİMAR KARARI GEREKİYOR' (neden, hangi satır, en küçük değişiklik önerisi + öneri yaması kanıta).
{kuru('g1', ['ktapos2', 'kc38'])}
{ortam('g1')}

{kurallar('g1', taban=TABAN)}

{rapor()}
ZORUNLU EK TABLOLAR: G1 TABLOSU (KTA-2 §8 biçimi: sınıf · devirli / devirsiz · Cari Mizanı 30.06 B / A / Bakiye · Hesap 120 · ekstre satırı · plan kartı · cari bakiye · Alacak Yaşlandırma — 2.5.1 · taban · sen; iki TZ); OKUYUCU TABLOSU (okuyucu · dosya:satır · seçeneği alıyor mu · sınama); ANA DEFTER DEĞİŞMEZ tablosu (G1 dosyasında yevmiye / mizan / Hesap 120 / Mutabakat kural farkı — taban · sen); DEVİRLİ HÂL tablosu ((4): durma · ileti AYNEN · dört alan uyuyor mu · fişten sonra devir · devirli = devirsiz); 100 BİN BAYT BAYT tablosu; DERS 59 TABLOSU; MUTANT TABLOSU; HIZ TABLOSU; KÂHİN / SÜRÜCÜ (taban ↔ sen, iki TZ; kapanması beklenen yapım aşaması kayıtları); KOMŞU tablosu (parça listeleriyle; ders 60 satırları ayrıca); KURU BİRLEŞİM sonucu; CI LİSTESİ; EKRAN GÖRÜNTÜLERİ (yolları); EKRAN YÜRÜYÜŞÜ İÇİN (adımlar + beklenen sayı); KILAVUZ önerisi (varsa); KULLANICIYA SORULMALI (numaralı); BAŞ MİMAR KARARI GEREKİYOR; 'BİRLEŞİK DÜZELTME TURUNA'; KÂHİN BAKIMINA GİRDİ.
"""

if __name__ == '__main__':
    assert '[doldurulacak]' not in G1
    yol = ANA + '/' + DEVAM + '/g1-istem.txt'
    open(yol, 'w', encoding='utf-8').write(G1)
    print('yazıldı', yol, len(G1), 'satır', G1.count('\n') + 1, 'taban', UC)
