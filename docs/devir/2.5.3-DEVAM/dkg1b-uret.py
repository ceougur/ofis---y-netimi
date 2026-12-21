# -*- coding: utf-8 -*-
# 2.5.3 G1b — G1 AİLESİNİN İKİNCİ VE SON TURUNUN DAR KONTROLÜ (dk-g1b). Farkı ANA OTURUM yazdı (kullanıcı 21.12.2026 ~15:34 UTC, AYNEN: "çıkan bulgu ve düzeltmeleri ana oturumda
# kendin yap gerçekten bir hataysa"); taban t253-g1-aday = 7a6a3044f (G1), uç t253-g1b-aday = 816a18861. YALNIZ bu farka dar kontrol, YENİ ajan, high (bağımsız doğrulama prensibi;
# DÖNGÜ FRENİ (3): ana oturumun kâhin / tam test / uçtan uca / hız koşuları bu ajanı BEKLETMEZ). Görev metni dk-g1b-istem.txt, girdi dk-g1b-girdi.md (ajan 'dk-g1b', yedek dalı
# claude/ajan-253-dk-g1b). Prensip §3 / §9 iskeleti: YALNIZ fark (belgeler, kanıt ve kâhin HARİÇ) + karar metinleri AYNEN + ilgili D satırı (kullanıcı kararı + baş mimarın 'gerçekten
# hata mı' süzgeci; etiketler silinerek AYNEN) + baş mimar yorumları ('değerlendir') + ana oturumun ZATEN BİLDİĞİ noktalar.
# VERİLMEZ (prensip §3): düzeltmeyi yapanın (ana oturum) D kaydı / KAYIT'ı / kanıtı / yedek dalları; önceki dar kontrolün raporu ve görev metni; G1 ajanının görev metni, girdisi, raporu.
# Ana oturum, 21.12.2026. Kullanım (depo kökünden): python3 -I docs/devir/2.5.3-DEVAM/dkg1b-uret.py
import os, re, subprocess
ANA = '/home/user/ofis---y-netimi'
DEVAM = 'docs/devir/2.5.3-DEVAM'
SP = '/root/destek-ortam'
KANIT_GUN = '2026-12-21'
AD = 'g1b'
TABAN = 't253-g1-aday'
ONCEKI = 't253-g1-taban'
HEDEF = 't253-g1b-aday'
def git(*a):
    r = subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True)
    assert r.returncode == 0, ' '.join(a) + ': ' + r.stderr
    return r.stdout.strip()
TABAN_SHA = git('rev-parse', f'{TABAN}^{{commit}}')
ONCEKI_SHA = git('rev-parse', f'{ONCEKI}^{{commit}}')
HEDEF_SHA = git('rev-parse', f'{HEDEF}^{{commit}}')
assert TABAN_SHA.startswith('7a6a3044f'), 'taban beklenen değil'
assert ONCEKI_SHA.startswith('0f07fcb3d'), 'önceki beklenen değil'
assert HEDEF_SHA.startswith('816a18861'), 'hedef beklenen değil'
assert git('merge-base', TABAN, HEDEF) == TABAN_SHA, 'taban hedefin atası değil'
assert git('merge-base', ONCEKI, TABAN) == ONCEKI_SHA, 'önceki tabanın atası değil'
assert git('rev-parse', 'v2.5.2^{commit}').startswith('bad65977a'), 'v2.5.2 beklenen değil'
PROGRAM = sorted(y for y in git('diff', '--name-only', TABAN, HEDEF, '--', 'server', 'client').split('\n') if y)
TESTLER = sorted(y for y in git('diff', '--name-only', TABAN, HEDEF, '--', 'test', ':!test/bagimsiz').split('\n') if y)
AYAR = sorted(y for y in git('diff', '--name-only', TABAN, HEDEF, '--', '.github', 'package.json').split('\n') if y)
KOD = sorted(y for y in git('diff', '--name-only', TABAN, HEDEF, '--', '.', ':!docs', ':!test/bagimsiz').split('\n') if y)
assert PROGRAM == ['client/assets/hof-plans.js', 'client/assets/hof-ui.css', 'server/lib/obligation-queue.mjs', 'server/routes/accounts.mjs',
                   'server/routes/invoices.mjs', 'server/routes/plans.mjs'], PROGRAM
assert TESTLER == ['test/e2e/senaryo-g1-kart-253.mjs', 'test/e2e/senaryo-kilit3-takvim-252.mjs', 'test/g1-kart-notlari-253.test.mjs', 'test/g1-tahsilat-siniri-253.test.mjs'], TESTLER
assert AYAR == ['.github/workflows/ci.yml', '.github/workflows/release.yml', 'package.json'], AYAR
assert KOD == sorted(PROGRAM + TESTLER + AYAR), KOD

def satirlar(yol):
    return open(os.path.join(ANA, yol), encoding='utf-8').read().split('\n')
L253 = satirlar('docs/devir/2.5.3-IS-LISTESI.md')
L252 = satirlar('docs/2.5.2-IS-LISTESI.md')
PLANL = satirlar('docs/devir/2.5.3-PLAN-TASLAK.md')
def temizle(s):
    s = re.sub(r"\s*[;,]?\s*—?\s*D BM-253-[A-Z0-9-]+(\s*\([^)]*\))?", "", s)
    s = re.sub(r"\bBM-253-[A-Z0-9-]+", "(kayıt)", s)
    return s
def tek(bas, *icerir):
    s = [x for x in L253 if x.startswith(bas)]
    assert len(s) == 1, (bas, len(s))
    for k in icerir:
        assert k in s[0], (bas, k)
    return temizle(s[0])
def alinti(bas, ilk, son):
    s = [x for x in L253 if x.startswith(bas)]
    assert len(s) == 1, (bas, len(s))
    i = s[0].find(ilk); j = s[0].find(son, i)
    assert i >= 0 and j > i, (bas, ilk, son)
    return temizle(s[0][i:j + len(son)])
def l252(n, *icerir):
    s = L252[n - 1]
    assert s.startswith('- '), (n, s[:60])
    for k in icerir:
        assert k in s, (n, k)
    return s
def plan(i, j):
    return '\n'.join(PLANL[i - 1:j])

# A. 2.5.2 iş listesinin G1b'nin dokunduğu maddeleri (B bölümü; AYNEN) — satır numaraları 21.12.2026'da doğrulandı
B252 = [(179, 'G3 sınıfındaki bağ notu'), (203, 'S-K4B3-1 = C'), (262, 'tahsilat seçicisi')]
B252 = [f'### 2.5.2 iş listesi satır {n}\n' + l252(n, k) for n, k in B252]
# B. 2.5.2 kararları (C / D bölümleri; AYNEN)
C252 = [(333, 'S-K4B3-1 ('), (521, 'BM-K4B3-1 (KİLİT 4b-3'), (525, 'BM-SORU-17 (kullanıcı AYNEN'), (828, 'BM-UD4586E-B2 ')]
C252 = [f'### 2.5.2 iş listesi satır {n}\n' + l252(n, k) for n, k in C252]
# C. 2.5.3 planı (kullanıcı onaylı; AYNEN)
assert PLANL[305 - 1].startswith('| **G1**') and 'Küçük görünüm paketleri (G1' in PLANL[379 - 1] and PLANL[411 - 1].startswith('| 57 |')
PLAN = [plan(301, 305), plan(379, 380), '| No | … |\n' + PLANL[411 - 1]]
# D. 2.5.3 kullanıcı kararları (kapsayan kartın tahsilat sınırı; AYNEN, iç kayıt etiketleri silindi) + bu turun kapsamını koyan kullanıcı kararı ve baş mimar süzgeci
KS = [tek('- KS41-1…5 (', 'KS41-2', 'KS41-4'), tek('- KS42-1…4 (', 'KS42-1', '"1A 2A 3A 4A"')]
G1ANA = alinti('- BM-253-SORU-G1ANA ', 'YANITLANDI', "aynı süzgeçle G1b'ye eklenir.")
assert 'çıkan bulgu ve düzeltmeleri ana oturumda kendin yap gerçekten bir hataysa' in G1ANA

YORUM = f"""BAŞ MİMAR YORUMLARI (değerlendir — karar metnine uyuyor mu; ders 40: test beklentisi programa uydurulmaz). Farkın iddiası: YALNIZ GÖRÜNÜM — para (bakiye, kartın / taksitin / faturanın Kalan'ı, Gecikmiş Borç, Geciken Taksitler, kapama sırası, tahsilat sınırı ve ret kodları / iletileri, defter) {TABAN} = {HEDEF} ve {ONCEKI} (G1'den önce) = {HEDEF}. Para sayısında açıklanmamış her fark GERİLEME'dir. Farkı yazan ana oturumdur (düzeltme ajanı yok); yalnız yeniden üretilmiş gerçek hatalar düzeltildi (girdi D bölümündeki kullanıcı kararı ve süzgeç).
- (1) KİLİT KESİMİ NOTU (2.5.2 satır 179): `server/lib/obligation-queue.mjs` — kilit kesim bloğunda kesilen alacağa kilit günü yazılır; birleştirmede faturanın kart açığı o gün için okunur (kartın taksitlerinin kalanı + kapsama kalanı + o günden SONRA tarihli kapamalar) ve kesim kaydı 'kalan kartta' diye işaretlenir; `server/routes/accounts.mjs` (hareket satırının işareti: aynı kimlikli bütün kesimler işaretliyse) ve `server/routes/invoices.mjs` (fatura penceresi; API'deki kesim listesinin biçimi değişmez, ayrı işaret alanı). İstemci cümleleri değişmedi: işaret varsa 'faturanın kart dışı kısmı kilitli dönemde kapandığı için…', yoksa önceki cümle. {TABAN}'daki davranış: işaret faturanın BUGÜNKÜ durumundan → kart kilitten sonra tamamen ödenince not önceki cümleye dönüyordu. DEĞERLENDİR: kilit günü ölçütü karar metnine uyuyor mu; kart kilitten sonra kısmen / tamamen ödenince, kart kilit gününden önce ödenmişse, kilit kaldırılıp başka güne konunca, aynı kesimin birden çok faturaya bağlı olduğu durum, Mevcut Borç kartının kapsadığı fatura, devirli dosya, v2.5.2 ile yazılmış veri; cari kartı ve fatura penceresi aynı şeyi mi söylüyor; kesim TUTARI ve bakiye değişmiyor mu.
- (2) AYRI 'İADE İLE KAPANAN' GÖSTERGESİ (satır 203, 333, 521, 525): `client/assets/hof-plans.js` — kart penceresinin gösterge satırında iade / değersiz ile kapanan tutar (yalnız > 0 iken) Tahsil Edilen ile Kalan arasında AYRI kutu ('İade ile Kapanan · iade / değersiz, tahsilat sayılmaz'); Tahsil Edilen'in alt yazısından 'iade / değersiz ile kapanan' çıktı; `client/assets/hof-ui.css` beş kutulu satır (dar ekranda ikişerli). DEĞERLENDİR: karar 203'ün dört parçası ekranda karşılanıyor mu — ekran görüntüsüne BAK; yeni kutu komşusuyla (Tahsil Edilen) aynı görünüyor mu (ders 57: çerçeve, köşe, iç boşluk, zemin, yükseklik, yazı ailesi / punto / renk); dar ekran; değersiz alacakla kapanan tutarın aynı kutuda olması karar metnine uyuyor mu. AYRICA (baş mimar — SONRAKİ SÜRÜME önerisi, değerlendir): kayıt sayfasının kısa 'Taksit Planı' bölümü (`client/assets/hof-workspace.js` — bu farkta DEĞİŞMEDİ, G1'den önce de böyle) hâlâ 'Ödenen · %… · iade / değersiz ile kapanan ₺X' alt yazısını gösteriyor; karar 203 'kartta' diyor, bölümün sayıları kart penceresiyle aynı (S129 = A) — bu bir karar aykırılığı mı, yoksa önceden var olan görünüm mü?
- (3) HAREKETLER SAYACI: `client/assets/hof-plans.js` — kart penceresinin 'Hareketler' başlığındaki sayı ve süzgeç çiplerinin 'Tümü'sü G1'in eklediği iade satırlarını da sayar ({TABAN}'da sayaç 1 iken görünen satır 2). İade satırı 'Tahsilat' ve 'Ödeme / İade' çiplerinde sayılmaz (tahsilat değil, para iadesi değil). DEĞERLENDİR: her süzgeçte sayı = görünen satır (ders 11); 'Ödeme / İade' çipinin iade satırını göstermemesi kullanıcıyı yanıltıyor mu (yalnız görünüm — öneri olarak yaz).
- (4) KART PENCERESİNİN TAHSİLAT FORMU: `server/routes/plans.mjs` — kart görünümü ve kaydın Taksit Planı ucu, kapsayan Mevcut Borç kartında ya da kilitli iadenin tutulan payı olan kendi kartında sunucunun tahsilat sınırını (tahsilatı reddeden hesabın AYNISI) `totals.collectLeft` olarak taşır (öbür kartlarda alan yok); `client/assets/hof-plans.js` formun önerdiği tutarı, girişteki 'Kalan' ve 'sıradaki taksit' tutarını ve 'Hangi Taksite' seçeneklerindeki kalanları bu sınırla kırpar; 'carinin avansı' kapsama notu yalnız sınır kuyruktaki kalandan büyükse. {TABAN}'daki davranış (yeniden üretildi): kapsayan kartta kilitli iade 300 → form Kalan 900 / öneri 900 / 'Carinin avansı bu kartın 300 TL'sini kapatıyor' notu; sunucu 900'ü 409 ile reddediyor. DEĞERLENDİR: form sınırı = sunucu sınırı her sınıfta (S118 = B; KS41-2 = B / KS42-1 = A — tutulan pay, kapsayan kart, ikisi birden, kart seçilmeden alınmış tahsilat, iadesiz kart, sınıf dışı kart); kapsama notu yalnız carinin parası kartın taksitini gerçekten kapattığında mı; mevcut bir tahsilatı DÜZELTME formu (kendi tutarı sınırın dışında sayılmalı) — sınır yanlışlıkla küçülüyor mu; kayıt sayfasından açılan form ve Taksitler tablosundaki ₺ düğmesi (ekrandan); cari kartının Tahsilat seçicisiyle aynı sayı.
- (5) CI / YAYIN LİSTESİ: `test/e2e/senaryo-kilit3-takvim-252.mjs`'in bir beklentisi G1'in yeni not cümlesine; yeni uçtan uca senaryo `test/e2e/senaryo-g1-kart-253.mjs` `.github/workflows/ci.yml` (adım + kapının --beklenen listesi), `.github/workflows/release.yml` ve `package.json`'da. DEĞERLENDİR: yalnız eksik / fazla yer varsa yaz (liste testleri ana oturumda koşuldu — YENİDEN KOŞMA).
- (6) TESTLER: `test/g1-kart-notlari-253.test.mjs` (kilit kesimi notu, üç durum), `test/g1-tahsilat-siniri-253.test.mjs` (form sınırı, beş durum — istemcinin formül kopyasıyla), `test/e2e/senaryo-g1-kart-253.mjs` (ayrı kutu + ders 57 + sayaç adımı; kapsayan kartın formu adımı). DEĞERLENDİR: ders 59 — 'hangi yanlış kod bu testleri geçerdi?' (özellikle formül KOPYASIYLA sınayan düğüm testi istemci kodu değişirse yakalar mı; uçtan uca adım bunu kapatıyor mu); farktaki testlerin iki TZ / eski kod koşusu ana oturumda — YENİDEN KOŞMA.
- (7) 'HATA DEĞİL' diye ayrılanlar (girdi D bölümündeki süzgeç — baş mimar yorumu): her birinde değerlendir — gerçekten önceden mi vardı / tasarım mı, yoksa bu farkın ya da G1'in getirdiği bir karar aykırılığı mı.
ZATEN BİLİNEN (ana oturum biliyor ve sınıyor — YENİDEN ÜRETME; yalnız başka bir okuyucu / sınıf bulursan yaz):
- (Z1) Kâhin karşılaştırması (cari ve defter), tam `npm test`, komşu taraması (mutabakat / güvenilirlik dahil), uçtan uca yığını, hız ölçümü ve farktaki testlerin iki TZ + eski kod koşusu ana oturumda.
- (Z2) Yukarıdaki (2)'nin kayıt sayfası notu."""

GIRDI = '\n'.join([
    f'# DAR KONTROL — 2.5.3 G1b (G1 AİLESİNİN İKİNCİ VE SON TURU) — KARAR METİNLERİ (AYNEN; üretici {DEVAM}/dkg1b-uret.py)', '',
    'Karar metinleri kullanıcıya gösterildi; dayanağın bunlar ve programın kendisi. Satırlardaki "(kayıt)" iç kayıt etiketinin silindiği yerdir; satırların geri kalanı AYNEN.', '',
    "## A. 2.5.2 iş listesinin G1b'nin dokunduğu maddeleri (2.5.3'e devredilen işler; AYNEN)", '', *[x + '\n' for x in B252],
    '## B. 2.5.2 kararları (AYNEN)', '', *[x + '\n' for x in C252],
    '## C. 2.5.3 planı (kullanıcı onaylı; AYNEN)', '', *[x + '\n' for x in PLAN],
    '## D. 2.5.3 kullanıcı kararları — kapsayan Mevcut Borç kartının tahsilat sınırı (soru ve yanıt AYNEN)', '', *[x + '\n' for x in KS],
    "## E. Bu turun kapsamı — kullanıcı kararı ve baş mimarın 'gerçekten hata mı' süzgeci (kullanıcıya gösterildi; AYNEN, iç kayıt etiketleri silindi)", '',
    "Bağlam: önceki dar kontrol G1'in farkında iki ORTA bulgu (B1 kilit kesimi notu, B2 ayrı gösterge) ve D1–D4 gözlemleri bildirdi; ana oturum B1 / B2'yi iki saat diliminde yeniden üretti. Aşağıdaki satır kullanıcının kararı ve süzgecin sonucudur:", '',
    G1ANA, '',
    '## F. Daha eski kararlar', '', 'S118 = B (tahsilat formunun sınırı / sorusu / önerilen tutarı kartın kendi kalanından), S129 = A ve S142 = A (kartın gösterilen Tahsil Edilen / Kalan\'ı tek kuyruktan — "ekranda tek sayı"; kaydın Taksit Planı kart penceresiyle aynı görünüm), S151 = B / S158 = A (iade tahsilat değildir, ayrı gösterilir), 2.5.1 KİLİT PAKETİ TUR 2 karar 28 = A (kilit sınırıyla faturaya yazılamayan bağ "program bunu kayıtta yazar"), devir ve arşiv kararları: `docs/GECMIS-KARARLAR.md`\'de AYNEN (grep ile bul; kodun yorumundaki özet dayanak değildir).', ''])
for yasak in ('BM-253-', 'g1-rapor', 'g1-istem', 'g1-girdi', 'g1b-rapor', 'yedek-ana/', 'ana-yk/', 'docs/kanit/2026-12-2', 'ANA YANIT', 'Ana yanıt', 'ajan-253-g1', 'ajan-253-ana'):
    assert yasak not in GIRDI, yasak
K = f'{SP}/dk-{AD}'
PRG = ', '.join(f'`{y}`' for y in PROGRAM)
TST = ', '.join(f'`{y}`' for y in TESTLER)
AYR = ', '.join(f'`{y}`' for y in AYAR)
METIN = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin — 2.5.3'ün G1b farkının (G1 KART GÖRÜNÜMÜ paketinin ikinci ve son düzeltme turu: kilit kesimi notunun kilit gününe göre yazılması, kart penceresinde ayrı 'İade ile Kapanan' göstergesi, Hareketler sayacı, kart penceresinin tahsilat formunun sunucunun sınırını okuması, CI / yayın listesi) dar kontrolü. Farkı ana oturum yazdı; iddiası YALNIZ GÖRÜNÜM (para sayısı değişmez). İşin: YALNIZ bu farkın kullanıcı kararlarına AYKIRI ya da bir önceki duruma ({TABAN}) göre GERİLEME getiren davranışını GERÇEK programda bulmak. Sorun bulmak işin; onay vermek değil.

ÖNCE oku: `CLAUDE.md` (anayasa, test kuralı, dersler 1–61 — özellikle 3, 5, 6, 9, 10, 11, 13, 22, 40, 43, 47, 57, 59, 60; Açık iş'teki 'BULGU DÜZELTMELERİ ANA OTURUMDA', 'DÖNGÜ FRENİ' ve 'DEVİR NEDEN DURDU'; Verimlilik 'ÖZ ELEŞTİRİ'; Yazım düzeni), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (TAMAMI — §3 senin kuralların), karar metinleri dosyası `{ANA}/{DEVAM}/dk-{AD}-girdi.md` (TAMAMI; ağacını {HEDEF}'e geçirmeden ÖNCE, ana deponun bu mutlak yolundan). OKUMA (bağımsızlık — prensip §3): `docs/devir/2.5.3-DEVAM/` altında bu görev metni, karar metinleri dosyan ve kendi rapor dosyan DIŞINDAKİ her dosya (önceki dar kontrolün ve G1 ajanının görev metni / girdisi / raporu dahil — hedef ağaçta da durabilir, AÇMA); `docs/devir/2.5.2-DEVAM/**`; 2.5.3 iş listesi ve KAYIT (`docs/devir/2.5.3-IS-LISTESI*.md`); `test/bagimsiz/**`; `docs/kanit/` (kendi klasörün HARİÇ); ajanların ve ana oturumun yedek dalları (`claude/ajan-253-*` — kendi dalın HARİÇ); `{SP}/` altında kendi klasörünün dışı (`pw-1194`, `yuk-kilit.sh` ve kilitler kullanılır); `{ANA}/.claude/worktrees/**` (kendi ağacın HARİÇ); commit iletilerinin gövdesi (`git log` yalnız tek satır başlıkla). Farktaki TEST dosyalarını OKURSUN — incelemenin konusu; yorumlarındaki gerekçeyi kanıt sayma, davranışı programda kendin üret ve karar metniyle karşılaştır.

KAPSAM (DURMA KURALI): depo {ANA}; kendi ağacında `git checkout -q --detach {HEDEF}`, `git log --oneline -1` ile doğrula ({HEDEF_SHA[:9]}); `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK). FARK: `git diff {TABAN}..{HEDEF} -- . ':!docs' ':!test/bagimsiz'` — program: {PRG}; test: {TST}; iş akışı / betik listesi: {AYR}. KARŞILAŞTIRMA KODLARI: {TABAN} ({TABAN_SHA[:9]}; bu farktan önceki kod — GERİLEME ölçütü), {ONCEKI} ({ONCEKI_SHA[:9]}; G1'den de önceki kod — para eşdeğerliği ölçütü), v2.5.2 (yayımdaki sürüm; eski sürümden gelen veri bu sürümün GERÇEK koduyla, API'sinden girilerek üretilir — CLAUDE.md test kuralı; elle yazılmış veri kanıt sayılmaz).

ÖLÇÜT VE SINIFLAMA: her farkı şu üç sınıftan birine koy: (i) KARARA AYKIRI: programın sayısı / davranışı / cümlesi girdideki bir kullanıcı kararının metnine uymuyor → YÜKSEK (para / kart / fatura / defter sayısı, veri) / ORTA (kullanıcının gördüğü cümle / gösterge / öneri / rapor); (ii) GERİLEME: {TABAN}'da doğru olan {HEDEF}'te bozulmuş ve bunu bir karar açıklamıyor → YÜKSEK / ORTA; (iii) KARARLA AÇIKLANAN: fark bir karar metninin doğrudan sonucu → yalnız sonucun karar metniyle uyduğunu doğrula. Karar susuyorsa ya da iki karar çelişiyorsa 'KULLANICIYA SORULMALI' (ders 43; kuralı sen koyma; uç durumsa seçeneklere 'Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır)' eklenir). Bu farktan ÖNCE de var olan ve bu farkın dokunmadığı davranış bu kontrolün konusu DEĞİL — 'SONRAKİ SÜRÜME'ye yaz. Bu, G1 ailesinin SON turudur (DÖNGÜ FRENİ (2)): yeni bir düzeltme turu ancak kullanıcı kararıyla açılır — bu yüzden her bulguda 'gerçekten hata mı' sorusunu (karar metni + yeniden üretim) açıkça yanıtla.

KARAR METİNLERİ: `{ANA}/{DEVAM}/dk-{AD}-girdi.md` (AYNEN).

DEVİR NEDEN DURDU (ürün kuralı; kullanıcı 27.11.2026 11:39 UTC, AYNEN: "devir yapılırken bir sebeple duruyorya, nedenini kullanıcıya açıkça türkçe yazsın program, önerilerine ek olarak bunuda uygula."): devri durduran HER neden kullanıcıya açık Türkçe cümleyle yazılır; devir durursa cümleyi OKU ve raporla.

{YORUM}

NE ARA (her biri için raporda bir satır: denendi / denenmedi + betik):
(a) (1)–(4)'ün her biri için yukarıdaki DEĞERLENDİR soruları — her hücrede {TABAN} ↔ {HEDEF} yan yana (API yanıtı + veri tabanı + gerekiyorsa ekran).
(b) EŞDEĞERLİK (farkın iddiası): bu farkın dokunduğu sınıflarda (kilit kesimi, kilit sonrası iade, kapsayan kart, tutulan pay) cari bakiyesi, kartın / taksitin Kalan'ı, Gecikmiş Borç, Geciken Taksitler, Tahsilat Takvimi / Vade Takip / Nakit Akış kalemleri, Cari Listesi, ekstre, mizan / defter, tahsilatın kabul / ret kararı ve iletisi — {TABAN} = {HEDEF} ve {ONCEKI} = {HEDEF} mi (yalnız gösterim alanları farklı olmalı).
(c) Komşular (ders 10, 60): değişen API alanlarını ve hesapları okuyan her yer (`git grep`: kesim kaydının yeni işaretleri, `collectLeft`, kart görünümünün `totals`, kaydın Taksit Planı ucu; istemci, PDF / Excel, mobil özet, raporlar, mutabakat motoru / Mutabakat Testi, yedek / geri yükleme) — açıklanmamış yeni fark var mı; kesim hesabına eklenen okumanın büyük veride fark edilir (saniye düzeyi) yavaşlık getirip getirmediği yalnız kuşku varsa dar ölçümle (HIZ İLKESİ: milisaniye farkı bulgu değildir).
(d) Eski sürüm verisi: v2.5.2'nin GERÇEK koduyla yazılmış kilitli dönem + kilit sonrası iade + kapsayan kart {HEDEF} ile açılınca not / gösterge / form doğru mu, sayılar {TABAN} ile aynı mı.
(e) Görünüm (ders 57): yeni kutu komşusuyla aynı görünüyor mu; beş kutulu satır geniş ve dar ekranda taşmıyor mu; yazım düzeni (program adları her sözcüğün ilk harfi büyük; cümleler cümle düzeninde).
YÖNTEM: prensip §3 — her bulgu GERÇEK programda betikle zorla üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; programın API'si; sahte saat `config.now` AKAN — ders 13 / 14), çıktıda sayı VE veri tabanındaki kayıt (ders 3). Eski kodlar AYRI kopyalarda DİSKTE: `git worktree add --detach {K}/t {TABAN}`, gerekirse `git worktree add --detach {K}/o {ONCEKI}` ve `git worktree add --detach {K}/v252 v2.5.2`; her kopyada `ln -s {ANA}/node_modules <kopya>/node_modules`; `git archive` KULLANMA; `TMPDIR={K}/tmp`; not defterin `{K}/` (ders 23, 25, 54). Ekran için Playwright (`PLAYWRIGHT_BROWSERS_PATH={SP}/pw-1194`; `playwright install` KOŞMA). İKİ SAAT DİLİMİ: `TZ=UTC` ve `TZ=Europe/Istanbul` (ders 22). /dev/shm KULLANILMAZ; ağır koşudan önce `free -g` ve `cat /proc/loadavg` — 2 GB'ın altı / yük 4'ün üstü ise bekle; öldürülen koşu BELİRSİZ (ders 2). Koşular `bash {SP}/yuk-kilit.sh timeout -k 5 <sn> <komut>`; 30 dakikayı aşacak koşu parçalara bölünür. Tam `npm test`, kâhin koşucuları, mutabakat / güvenilirlik koşucuları, uçtan uca yığını, farktaki testlerin iki TZ / eski kod koşusu ve hız ölçümü ANA OTURUMDA koşuluyor — YENİDEN KOŞMA (ÖZ ELEŞTİRİ (3)); yalnız kuşkuyu sınayan DAR betik. HEDEF SÜRE ~1,5 saat; 2 saati aşma; yetişmeyeni DENENMEYEN'e nedeniyle yaz. İLK YÜKSEK / ORTA bulguyu üretir üretmez rapor taslağına yaz + commit + yedek dalı. `pkill` / `killall` / joker `rm` YOK (ders 36). GIT_DIR / GIT_WORK_TREE VERME (ders 54). Disk 5 GB'ın altına düşmez.
KESİNTİYE KARŞI (kullanıcı 02.12.2026, AYNEN: "ortam kopmasına karşı çalışacak ajanlar iş bitince hep yüklesin"; 03.12.2026, AYNEN: "oertam kopması tam bir baş belası, bu yüzden ajanların biten işleri hemen kaydetmesi çok önemli değil mi"): rapor taslağın `{DEVAM}/dk-{AD}-rapor.md`, betiklerin ve ham çıktıların `docs/kanit/{KANIT_GUN}/dk-{AD}/` altında; HER bölüm / bulgu biter bitmez yalnız bu yolları commit et (`git add <yol>`; `-A` / `-u` / `commit -a` YOK — ders 44) ve kendi yedek dalına gönder: `git push origin HEAD:refs/heads/claude/ajan-253-dk-{AD}` (ağ hatasında 2 / 4 / 8 / 16 sn bekleyip en çok 4 kez; zorlama YOK). Programın ve testlerin dosyalarına commit YOK; çalışma dalına, master'a ve etiketlere PUSH YOK. Taslakta 'SÜREN KOŞU' satırı. Kendi arka plan işin sürerken rapor vermeden BİTİRME (`timeout 580 tail --pid=<pid> -f /dev/null` ile ön planda bekle; `sleep`li döngü yok). Commit iletisi sonunda TAM olarak şu iki satır (model adı HİÇBİR yerde yazılmaz):
  Co-Authored-By: Claude <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og
RAPOR (son iletin; aynı zamanda `{DEVAM}/dk-{AD}-rapor.md`): EN BAŞTA üç cümlelik sonuç ve AÇIK HÜKÜM: 'KARARA AYKIRI ya da GERİLEME bulgusu VAR / YOK'; her bulgu için yorum no, sınıf (KARARA AYKIRI / GERİLEME / KARARLA AÇIKLANAN) ve önem (YÜKSEK: kullanıcının gördüğü para sayısı, kart / fatura / iade açığı, defter, veri kaybı / çift kayıt; ORTA: kullanıcının gördüğü yanlış / eksik cümle, gösterge ya da öneri — sunucunun reddedeceği tutarı önermek dahil; DÜŞÜK: dar / görünüm), dosya:satır, betik yolu + çıktı (sayılarla; {TABAN} ve {HEDEF} yan yana; ilgili karar metni AYNEN), kök neden, en küçük düzeltme önerisi; 'KULLANICIYA SORULMALI' (iki seçenek + öneri + her seçeneğin bu veride verdiği sonuç; uç durumsa 'Uç durum böyle kalsın (BİLİNEN SINIR)'); NE ARA maddelerinin her biri için bir satır; BAŞ MİMAR YORUMLARI (1)–(7) için değerlendirme; DOĞRULANMADI; DENENMEYEN; 'SONRAKİ SÜRÜME' (20.11 kuralı, AYNEN: "yapılan işlerde döngüye girmeyelim detaylara boğulup, programı yada kullanıcıyı etkileyemem hususları 2.5.1 sürümüne bırakalım" — 2.5.3'te de aynen). Okuduğun dosyaların listesi. Yedek dalının son commit'i (`git ls-remote origin claude/ajan-253-dk-{AD}`).
"""
YASAK_SOZ = ('opus', 'sonnet', 'haiku', 'fable', 'claude-')
for metin in (METIN, GIRDI):
    kucuk = metin.lower()
    for s in YASAK_SOZ:
        assert s not in kucuk.replace('claude/ajan', '').replace('claude.md', '').replace('claude <noreply', '').replace('claude.ai/code', '').replace('.claude/worktrees', '').replace('claude-session:', ''), f'yasak söz {s}'
_D = METIN.replace(f'dk-{AD}-', 'dk-?-')
for r in ('g1-rapor', 'g1-istem', 'g1-girdi', 'g1b-rapor', 'BM-253-', 'yedek-ana/', 'ana-yk/', 'ANA YANIT', 'docs/kanit/2026-12-21/g1', 'ajan-253-g1', 'ajan-253-ana'):
    assert r not in _D, f'ana oturumun / düzeltmeyi yapanın işareti ({r})'
for ad, m in ((f'dk-{AD}-girdi.md', GIRDI), (f'dk-{AD}-istem.txt', METIN)):
    yol = f'{ANA}/{DEVAM}/{ad}'
    open(yol, 'w', encoding='utf-8').write(m)
    print(yol, len(m), 'karakter', m.count('\n') + 1, 'satır')
print('B252:', len(B252), 'C252:', len(C252), 'PLAN:', len(PLAN), 'KS:', len(KS), 'PROGRAM:', len(PROGRAM), 'TESTLER:', len(TESTLER), 'AYAR:', len(AYAR), 'TABAN:', TABAN_SHA[:9], 'ONCEKI:', ONCEKI_SHA[:9], 'HEDEF:', HEDEF_SHA[:9])
