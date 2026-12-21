# -*- coding: utf-8 -*-
# 2.5.3 P1f — S-P1F-KARTSIZ DÜZELTMESİNİN DAR KONTROLÜ (dk-p1g). Kullanıcı kararı S-P1F-KARTSIZ = A (21.12.2026 12:59 UTC, AYNEN: "önerini uygula"):
# düzeltmeyi ANA OTURUM yaptı (P1f içinde, tek tam testten önce); YALNIZ bu farka dar kontrol, YENİ ajan, high (bağımsız doğrulama prensibi; DÖNGÜ FRENİ (3)).
# Görev metni dk-p1g-istem.txt, girdi dk-p1g-girdi.md (ajan 'dk-p1g', yedek dalı claude/ajan-253-dk-p1g). Prensip §3 / §9 iskeleti: YALNIZ fark
# (t253-p1f-aday → t253-p1f-aday2; belgeler ve kâhin HARİÇ) + karar metinleri AYNEN + baş mimar yorumları ('değerlendir').
# VERİLMEZ (prensip §3): ana oturumun D kayıtları ve kanıtı (kullanıcı KARARI satırları etiketi silinerek AYNEN verilir); 2.5.3 KAYIT; önceki dar kontrolün raporu.
# Ana oturum, 21.12.2026. Kullanım (depo kökünden): python3 -I docs/devir/2.5.3-DEVAM/dkp1g-uret.py
import os, re, subprocess
ANA = '/home/user/ofis---y-netimi'
DEVAM = 'docs/devir/2.5.3-DEVAM'
SP = '/root/destek-ortam'
KANIT_GUN = '2026-12-21'
AD = 'p1g'
TABAN = 't253-p1f-aday'
HEDEF = 't253-p1f-aday2'
ONCEKI = 'c030d1351'
def git(*a):
    r = subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True)
    assert r.returncode == 0, ' '.join(a) + ': ' + r.stderr
    return r.stdout.strip()
TABAN_SHA = git('rev-parse', f'{TABAN}^{{commit}}')
HEDEF_SHA = git('rev-parse', f'{HEDEF}^{{commit}}')
assert TABAN_SHA.startswith('56b8dbc6f'), 'taban beklenen değil'
assert HEDEF_SHA.startswith('0ef61d15d'), 'hedef beklenen değil'
assert git('rev-parse', f'{HEDEF}^') == TABAN_SHA, 'hedef tabanın tek commit sonrası değil'
assert git('merge-base', ONCEKI, HEDEF).startswith(ONCEKI), 'çalışma dalı tabanı hedefin atası değil'
assert git('rev-parse', 'v2.5.2^{commit}').startswith('bad65977a'), 'v2.5.2 beklenen değil'
PROGRAM = sorted(y for y in git('diff', '--name-only', TABAN, HEDEF, '--', 'server', 'client').split('\n') if y)
TESTLER = sorted(y for y in git('diff', '--name-only', TABAN, HEDEF, '--', 'test', ':!test/bagimsiz').split('\n') if y)
HEPSI = sorted(y for y in git('diff', '--name-only', TABAN, HEDEF).split('\n') if y)
assert PROGRAM == ['server/lib/held-replay.mjs'], PROGRAM
assert TESTLER == ['test/p1-goc68-253.test.mjs'], TESTLER
assert HEPSI == PROGRAM + TESTLER, HEPSI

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
def karar(etiket, *icerir):
    s = [x for x in L253 if x.startswith(f'- {etiket} (')]
    assert len(s) == 1, (etiket, len(s))
    for k in icerir:
        assert k in s[0], (etiket, k)
    return temizle('- KARAR (' + s[0][len(f'- {etiket} ('):])
def plan_blok(ilk_bas, son_bas):
    i = [k for k, s in enumerate(PLANL) if s.startswith(ilk_bas)]
    assert len(i) == 1, ilk_bas
    j = next(k for k in range(i[0], len(PLANL)) if PLANL[k].startswith(son_bas))
    return '\n'.join(PLANL[i[0]:j + 1])
def l252(n, *icerir):
    s = L252[n - 1]
    assert s.startswith('- '), (n, s[:60])
    for k in icerir:
        assert k in s, (n, k)
    return s
def l252_bas(bas, *icerir):
    s = [x for x in L252 if x.startswith(bas)]
    assert len(s) == 1, (bas, len(s))
    for k in icerir:
        assert k in s[0], (bas, k)
    return s[0]

# A1. Bu farkı açan kullanıcı kararı (soru + yanıt; AYNEN, yalnız iç kayıt etiketleri silindi)
KARTSIZ = [
    tek('- S-P1F-KARTSIZ (', 'YANITLANDI', '"önerini uygula"', 'A (ÖNERİ)', 'Uç durum böyle kalsın'),
    karar('BM-253-SORU-P1F-KARTSIZ', 'KULLANICI KARARI', '"önerini uygula"', 'ATLAR', "'arşiv' nedeni AYNEN"),
]
# A2. Göç 68'in kararları (P1 ailesi; F-5'in uygulaması, okunamaz sınıfı, P1f'nin kapsamı ve göç 68'in B yolu)
GOC = [
    tek('- S-P1-GOC-1 (', 'asıl fatura arşivde'), karar('BM-253-SORU-4', 'S-P1-GOC-1 = B'),
    tek('- S-P1-FREN (', 'YANITLANDI'), karar('BM-253-SORU-P1FREN', 'S-P1-FREN = A'),
    karar('BM-253-SORU-P1F-DUZELT', 'bulguyu düzelt eğer gerçekten hataysa', 'GÖÇ 68'),
]
# Ana oturumun ağaç yolu (prensip §3: ana oturumun kanıt / çalışma yeri verilmez) — tek yerde, işaretle silinir
AGAC = 'P1f ağacı ana-yk/p1e-a'
assert sum(x.count(AGAC) for x in GOC) == 1 and sum(x.count('ana-yk/') for x in GOC) == 1, 'ağaç yolu beklenen yerde değil'
GOC = [x.replace(AGAC, 'P1f ağacı (ağaç yolu silindi)') for x in GOC]
# B. Plan (2.5.3 planı, kullanıcı onaylı) — F-5 ve yanıtı
F5_PLAN = plan_blok('**F-5 (ders 43; KÖR NOKTA)', '- C: Uç durum böyle kalsın (BİLİNEN SINIR) — kilitli dönemde iki iade')
F5_YANIT = l252_bas('- BM-SORU-46 (', 'F-5 = A')
# C. 2.5.2'den süren kararlar (2.5.2 iş listesi AYNEN)
B252 = [f'### 2.5.2 iş listesi satır {n}\n' + l252(n, k) for n, k in ((260, 'S-DKUD4586E-1 = B'), (377, 'S-DKUD4586E-1'))]
YORUM = f"""BAŞ MİMAR YORUMLARI (değerlendir — karar metnine uyuyor mu; ders 40: test beklentisi programa uydurulmaz):
- (1) DÜZELTME (server/lib/held-replay.mjs rebuildHeldCuts — yalnız göç 68'den, güncellemede BİR KEZ çağrılır): 2.5.2'nin Dönem Kilidi altında yazdığı işaretli satış iadesinin asıl faturası dosyada VAR ama taksit kartı YOKSA iade artık ATLANIR — ödeme alanına hiçbir şey yazılmaz (ne aday kayıt ne 'okunamadı' kaydı). {TABAN}'da bu iade 'asıl fatura yok' nedeniyle 'okunamadı' kaydı alıyordu; açılışta (server/routes/invoices.mjs settleLegacyHeld) kart kimliği boş olduğu için kesim kaydı YAZILMIYOR, kayıt siliniyor, Mutabakat Günlüğü'ne ('Açılış Onarımı') ve işlem geçmişine carinin adıyla yanlış cümle yazılıyordu ('… iadenin bağlı olduğu satış faturası bu dosyada yok (devirle arşive taşınmış olabilir) … iadeyi iptal edip yeniden yazın'). Beklenen: iadenin ödeme alanı, cari bakiyesi, fatura ve iade belgesinin açığı {TABAN} = {HEDEF} = {ONCEKI} (göç 68 {ONCEKI}'de yok); fark YALNIZ cümlenin (ve işlem geçmişindeki karşılığının) kalkması. Canlı yazım da kartsız faturada kesim kaydı tutmuyor (server/routes/invoices.mjs captureHeld: asıl faturanın kart kimliği yoksa kayıt yok) → güncellenen dosya = 2.5.3'te sıfırdan girilen dosya. DEĞERLENDİR: atlanan iadeyi bekleyen başka okuyucu var mı ('okunamadı' / aday kaydını, işaretli iadeyi ya da kesim kaydının yokluğunu okuyan her yer — `git grep`); atlama koşulu fazla geniş mi (kartı silinmiş fatura, kart kimliği dolu ama kartı olmayan fatura, kartı sonradan açılan fatura) ya da dar mı.
- (2) DEĞİŞMEYEN YOL: asıl fatura dosyada YOKSA (devirle arşive taşınmış; asıl fatura kimliği boş ya da dosyada olmayan bir faturayı gösteriyor) neden AYNEN 'asıl fatura yok' ve cümle AYNEN ('bir satış faturasına …'; cari adı yok). KARARLA AÇIKLANAN (kararın metni: "fatura dosyada YOKSA (devir arşivi) 'arşiv' nedeni AYNEN"): arşive taşınmış bir faturanın kartı olup olmadığı dosyadan bilinemiyorsa arşivlenmiş KARTSIZ faturanın iadesi de bu cümleyi alır — BULGU olarak raporlama; yalnız {HEDEF}'in bu yolu {TABAN}'a göre değiştirip değiştirmediğine bak.
- (3) TEST (test/p1-goc68-253.test.mjs, yeni iki hücre; veri v2.5.2'nin GERÇEK koduyla yazılıp güncel kodla açılıyor): G12 — kartsız satış faturası (3 × 300, KDV 0) + Dönem Kilidi + kilit altında iade: ödeme alanı 2.5.2'dekiyle aynı, bakiye aynı, Mutabakat Günlüğü'nde onarım satırı YOK, ikinci açılış aynı. G13 — kartlı fatura + kilit altında iade, asıl fatura kimliği dosyada olmayan bir değere çevrilerek arşiv BENZETİLİYOR: tam BİR onarım satırı (iade numarası, gün, 'yeniden kurulamadı', 'bu dosyada yok', 'Taksit kartını açıp'), ikinci açılışta yine bir satır. Ana oturumun beklentisi: G12 {TABAN}'da kırmızı (cümle var), {HEDEF}'te yeşil; G13 ikisinde de yeşil (aşırı atlamayı yakalar). DEĞERLENDİR: (i) ders 59 — 'hangi yanlış kod bu testi geçerdi?' (ör. arşiv yolunu da atlayan, cümleyi yalnız gizleyen, iptal edilmiş iadeyi farklı işleyen kod); (ii) G13'ün benzetimi gerçek devir arşivinin göç 68'e gösterdiği veriyle aynı mı (mümkünse v2.5.2'nin GERÇEK koduyla devir yapılmış dosyada dene; yapılamıyorsa nedenini yaz).
- (4) KAPSAM: düzeltme yalnız 2.5.2'den 2.5.3'e güncellenen (ya da 2.5.3'te geri yüklenen 2.5.2 yedeği olan) dosyayı etkiler; 2.5.3'ün kendi yazdığı iadeye dokunmaz. P1 ailesinin geri kalanı (canlı kesim kaydı, aday kayıt, B yolu, WhatsApp, kapalı kart, hız) bu farkta DEĞİŞMEDİ — onları yeniden inceleme; yalnız bu farkın onlara dokunup dokunmadığına bak."""
GIRDI = '\n'.join([
    f'# DAR KONTROL — S-P1F-KARTSIZ DÜZELTMESİ — KARAR METİNLERİ (AYNEN; üretici {DEVAM}/dkp1g-uret.py)', '',
    'Karar metinleri kullanıcıya gösterildi; dayanağın bunlar ve programın kendisi. Satırlardaki "(kayıt)" iç kayıt etiketinin, "(ağaç yolu silindi)" ana oturumun çalışma ağacı yolunun silindiği yerdir; satırların geri kalanı AYNEN.', '',
    '## A1. Bu farkı açan kullanıcı kararı (soru ve yanıt)', '', *[x + '\n' for x in KARTSIZ],
    '## A2. Göç 68\'in kararları (P1 ailesi: okunamaz sınıfı, P1f\'nin kapsamı, göç 68\'in B yolu)', '', *[x + '\n' for x in GOC],
    '## B. 2.5.3 planı (kullanıcı onaylı; AYNEN) — F-5 ve yanıtı', '', F5_PLAN, '', '### 2.5.2 iş listesi — planın sorularının yanıtı', F5_YANIT, '',
    '## C. 2.5.2\'den süren kararlar (2.5.2 iş listesi AYNEN)', '', *[x + '\n' for x in B252],
    '## D. Daha eski kararlar', '', 'KİLİT TUR 4b-4 (2.5.2: Dönem Kilidi altında yazılan iadenin işareti), S-KTA2-1 = B (2.5.1\'den gelen işaretsiz iadeye kural uygulanmaz), devir ve arşiv kararları: `docs/GECMIS-KARARLAR.md`\'de AYNEN (grep ile bul; kodun yorumundaki özet dayanak değildir).', ''])
for yasak in ('BM-253-', 'p1-rapor', 'dk-p1f-rapor', '-istem.txt', '-girdi.md', 'yedek-ana/', 'ana-yk/', 'docs/kanit/2026-12-2', 'ANA YANIT', '3755114fa', 'kartsiz-iade.mjs'):
    assert yasak not in GIRDI, yasak
K = f'{SP}/dk-{AD}'
PRG = ', '.join(f'`{y}`' for y in PROGRAM)
TST = ', '.join(f'`{y}`' for y in TESTLER)
METIN = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin — 2.5.3'ün iade – taksit kartı ailesinin (PARA ÇEKİRDEĞİ) son turu P1f'ye kullanıcı kararıyla eklenen TEK düzeltmenin (S-P1F-KARTSIZ = A) dar kontrolü. Düzeltmeyi ANA OTURUM yazdı (düzeltme ajanı yok): 2.5.2'den 2.5.3'e güncellemede (göç 68) taksit kartı OLMAYAN faturaya Dönem Kilidi altında yazılmış iade için Mutabakat Günlüğü'ne yazılan yanlış cümle kalkıyor. İşin: YALNIZ bu farkın kullanıcı kararlarına AYKIRI ya da bir önceki duruma ({TABAN} ve çalışma dalı {ONCEKI}) göre GERİLEME getiren davranışını GERÇEK programda bulmak. Sorun bulmak işin; onay vermek değil.

ÖNCE oku: `CLAUDE.md` (anayasa, test kuralı, dersler 1–61 — özellikle 3, 5, 6, 10, 13, 22, 40, 43, 59, 60; Açık iş'teki 'DEVİR NEDEN DURDU' ürün kuralı; Verimlilik 'ÖZ ELEŞTİRİ'), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (TAMAMI — §3 senin kuralların), karar metinleri dosyası `{ANA}/{DEVAM}/dk-{AD}-girdi.md` (TAMAMI; ağacını {HEDEF}'e geçirmeden ÖNCE, ana deponun bu mutlak yolundan). OKUMA (bağımsızlık — prensip §3): `docs/devir/2.5.3-DEVAM/` altında bu görev metni, karar metinleri dosyan ve kendi rapor dosyan DIŞINDAKİ her dosya (önceki dar kontrollerin raporları dahil); `docs/devir/2.5.2-DEVAM/**`; 2.5.3 iş listesi ve KAYIT (`docs/devir/2.5.3-IS-LISTESI*.md`); `test/bagimsiz/**`; `docs/kanit/` (kendi klasörün HARİÇ); ajanların ve ana oturumun yedek dalları (`claude/ajan-253-*` — kendi dalın HARİÇ); `{SP}/` altında kendi klasörünün dışı (`pw-1194`, `yuk-kilit.sh` ve kilitler kullanılır); `{ANA}/.claude/worktrees/**` (kendi ağacın HARİÇ); commit iletilerinin gövdesi (`git log` yalnız tek satır başlıkla). Farktaki TEST dosyasını OKURSUN — incelemenin konusu; yorumlarındaki gerekçeyi kanıt sayma, davranışı programda kendin üret ve karar metniyle karşılaştır.

KAPSAM (DURMA KURALI): depo {ANA}; kendi ağacında `git checkout -q --detach {HEDEF}`, `git log --oneline -1` ile doğrula ({HEDEF_SHA[:9]}); `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK). FARK: `git diff {TABAN}..{HEDEF} -- . ':!docs' ':!test/bagimsiz'` — program: {PRG}; test: {TST}. KARŞILAŞTIRMA KODLARI: {TABAN} ({TABAN_SHA[:9]}; düzeltmeden önceki P1f — GERİLEME ölçütü), {ONCEKI} (çalışma dalı, P1 ailesinden önce; göç 68 YOK; CI'de bütün işler yeşil), v2.5.2 (yayımdaki sürüm; güncellenen dosyanın verisi bu sürümün GERÇEK koduyla, API'sinden girilerek üretilir — CLAUDE.md test kuralı; elle yazılmış veri kanıt sayılmaz).

ÖLÇÜT VE SINIFLAMA: her farkı şu üç sınıftan birine koy: (i) KARARA AYKIRI: programın sayısı / davranışı girdideki bir kullanıcı kararının metnine uymuyor → YÜKSEK (para / kart / fatura / defter sayısı, veri) / ORTA (kullanıcının gördüğü cümle / rapor); (ii) GERİLEME: {TABAN}'da (ya da {ONCEKI}'de) doğru olan {HEDEF}'te bozulmuş ve bunu bir karar açıklamıyor → YÜKSEK / ORTA; (iii) KARARLA AÇIKLANAN: fark bir karar metninin doğrudan sonucu → yalnız sonucun karar metniyle uyduğunu doğrula. Karar susuyorsa ya da iki karar çelişiyorsa 'KULLANICIYA SORULMALI' (ders 43; kuralı sen koyma; uç durumsa seçeneklere 'Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır)' eklenir). Bu düzeltmeden ÖNCE de var olan ve bu farkın dokunmadığı davranış bu kontrolün konusu DEĞİL — 'SONRAKİ SÜRÜME'ye yaz.

KARAR METİNLERİ: `{ANA}/{DEVAM}/dk-{AD}-girdi.md` (AYNEN).

DEVİR NEDEN DURDU (ürün kuralı; kullanıcı 27.11.2026 11:39 UTC, AYNEN: "devir yapılırken bir sebeple duruyorya, nedenini kullanıcıya açıkça türkçe yazsın program, önerilerine ek olarak bunuda uygula."): devri durduran HER neden kullanıcıya açık Türkçe cümleyle yazılır; devir durursa cümleyi OKU ve raporla.

{YORUM}

NE ARA (her biri için raporda bir satır: denendi / denenmedi + betik):
(a) v2.5.2'nin GERÇEK koduyla yazılıp {HEDEF} ile açılan dosyada kartsız faturanın kilit altında yazılmış iadesinin varyantları — tek iade, iki iade, iptal edilmiş iade, para geri ödemeli iade (nakit / çek), iadeden sonra 2.5.2'de kilidin kaldırılması, aynı caride kartlı VE kartsız faturalar (ikisinin de işaretli iadesi var: kartlı olanın yolu — aday kayıt ya da B yolu + cümle — {TABAN} ile AYNI kalmalı, kartsız olanın cümlesi kalkmalı), {HEDEF}'te geri yüklenen 2.5.2 yedeği. Her hücrede: iadenin ödeme alanı (veri tabanından), Mutabakat Günlüğü satırları (sayı ve metin), cari bakiyesi, fatura açığı, iade belgesinin açığı; {TABAN}, {HEDEF}, {ONCEKI} yan yana (gerekirse v2.5.2'nin gösterdiği sayı). Aynı işlemler {HEDEF}'te sıfırdan girilince sonuç güncellenen dosyayla aynı mı.
(b) Güncellemeden sonra 2.5.3'te bu kartsız faturaya taksit kartı açılabiliyorsa (program izin veriyorsa): kartın Kalan'ı, Gecikmiş Borç, Geciken Taksitler, cari bakiyesi — {TABAN} ↔ {HEDEF} ↔ {ONCEKI}; program izin vermiyorsa bunu yaz.
(c) Taksit kartı 2.5.2'de silinmiş fatura (kart iadeden önce / sonra silinmiş) ve kart kimliği dolu ama kartı bulunmayan fatura: göç hangi yola giriyor, cümle ve sayılar doğru mu; {TABAN} ↔ {HEDEF}.
(d) Arşiv yolu (yorum (2)): mümkünse v2.5.2'nin GERÇEK koduyla devir yapılmış dosyada asıl faturası arşive taşınmış işaretli iade — cümle {TABAN} = {HEDEF} mi; testteki benzetimle aynı yola mı giriyor (yorum (3)(ii)).
(e) Komşular (ders 10, 60): göç 68'in çıktısını okuyan her yer (`git grep`: göçün yazdığı anahtarlar, işaretli iadeyi okuyanlar, açılıştaki onarım, Mutabakat Günlüğü raporu, devir ön denetimi, borç sırası); ikinci açılışta tekrar yok; farklı bir ekranda / raporda {TABAN}'a göre açıklanmamış yeni fark.
(f) Test (yorum (3)): G12 / G13'ün ayırt ediciliği — testi geçecek yanlış kod örnekleri (okuyarak ya da DAR bir mutant betiğiyle, kendi kopyanda; farktaki testin {TABAN}'da ve iki TZ'de koşusu ana oturumda — yeniden koşma).
YÖNTEM: prensip §3 — her bulgu GERÇEK programda betikle zorla üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; programın API'si; sahte saat `config.now` AKAN — ders 13 / 14), çıktıda sayı VE veri tabanındaki kayıt (ders 3). Eski kodlar AYRI kopyalarda DİSKTE: `git worktree add --detach {K}/t {TABAN}`, gerekirse `git worktree add --detach {K}/c {ONCEKI}` ve `git worktree add --detach {K}/v252 v2.5.2`; her kopyada `ln -s {ANA}/node_modules <kopya>/node_modules`; `git archive` KULLANMA; `TMPDIR={K}/tmp`; not defterin `{K}/` (ders 23, 25, 54). İKİ SAAT DİLİMİ: `TZ=UTC` ve `TZ=Europe/Istanbul` (ders 22). /dev/shm KULLANILMAZ; ağır koşudan önce `free -g` ve `cat /proc/loadavg` — 2 GB'ın altı / yük 4'ün üstü ise bekle; öldürülen koşu BELİRSİZ (ders 2). Koşular `bash {SP}/yuk-kilit.sh timeout -k 5 <sn> <komut>`; 30 dakikayı aşacak koşu parçalara bölünür. Tam `npm test`, kâhin koşucuları, mutabakat / güvenilirlik koşucuları, uçtan uca yığını, farktaki testin iki TZ / eski kod koşusu ve hız ölçümü ANA OTURUMDA koşuluyor — YENİDEN KOŞMA (ÖZ ELEŞTİRİ (3)); yalnız kuşkuyu sınayan DAR betik. HEDEF SÜRE ~1 saat; 1,5 saati aşma; yetişmeyeni DENENMEYEN'e nedeniyle yaz. İLK YÜKSEK / ORTA bulguyu üretir üretmez rapor taslağına yaz + commit + yedek dalı. `pkill` / `killall` / joker `rm` YOK (ders 36). GIT_DIR / GIT_WORK_TREE VERME (ders 54). Disk 5 GB'ın altına düşmez.
KESİNTİYE KARŞI (kullanıcı 02.12.2026, AYNEN: "ortam kopmasına karşı çalışacak ajanlar iş bitince hep yüklesin"; 03.12.2026, AYNEN: "oertam kopması tam bir baş belası, bu yüzden ajanların biten işleri hemen kaydetmesi çok önemli değil mi"): rapor taslağın `{DEVAM}/dk-{AD}-rapor.md`, betiklerin ve ham çıktıların `docs/kanit/{KANIT_GUN}/dk-{AD}/` altında; HER bölüm / bulgu biter bitmez yalnız bu yolları commit et (`git add <yol>`; `-A` / `-u` / `commit -a` YOK — ders 44) ve kendi yedek dalına gönder: `git push origin HEAD:refs/heads/claude/ajan-253-dk-{AD}` (ağ hatasında 2 / 4 / 8 / 16 sn bekleyip en çok 4 kez; zorlama YOK). Programın ve testlerin dosyalarına commit YOK; çalışma dalına, master'a ve etiketlere PUSH YOK. Taslakta 'SÜREN KOŞU' satırı. Kendi arka plan işin sürerken rapor vermeden BİTİRME (`timeout 580 tail --pid=<pid> -f /dev/null` ile ön planda bekle; `sleep`li döngü yok). Commit iletisi sonunda TAM olarak şu iki satır (model adı HİÇBİR yerde yazılmaz):
  Co-Authored-By: Claude <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og
RAPOR (son iletin; aynı zamanda `{DEVAM}/dk-{AD}-rapor.md`): EN BAŞTA üç cümlelik sonuç ve AÇIK HÜKÜM: 'KARARA AYKIRI ya da GERİLEME bulgusu VAR / YOK'; her bulgu için sınıf (KARARA AYKIRI / GERİLEME / KARARLA AÇIKLANAN) ve önem (YÜKSEK: kullanıcının gördüğü para sayısı, kart / fatura / iade açığı, defter, veri kaybı / çift kayıt; ORTA: kullanıcının gördüğü yanlış / eksik cümle; DÜŞÜK: dar / görünüm), dosya:satır, betik yolu + çıktı (sayılarla; {ONCEKI}, {TABAN}, {HEDEF} yan yana; ilgili karar metni AYNEN), kök neden, en küçük düzeltme önerisi; 'KULLANICIYA SORULMALI' (iki seçenek + öneri + her seçeneğin bu veride verdiği sonuç; uç durumsa 'Uç durum böyle kalsın (BİLİNEN SINIR)'); NE ARA maddelerinin her biri için bir satır; BAŞ MİMAR YORUMLARI için değerlendirme; DOĞRULANMADI; DENENMEYEN; 'SONRAKİ SÜRÜME' (20.11 kuralı, AYNEN: "yapılan işlerde döngüye girmeyelim detaylara boğulup, programı yada kullanıcıyı etkileyemem hususları 2.5.1 sürümüne bırakalım" — 2.5.3'te de aynen). Okuduğun dosyaların listesi. Yedek dalının son commit'i (`git ls-remote origin claude/ajan-253-dk-{AD}`).
"""
YASAK_SOZ = ('opus', 'sonnet', 'haiku', 'fable', 'claude-')
for metin in (METIN, GIRDI):
    kucuk = metin.lower()
    for s in YASAK_SOZ:
        assert s not in kucuk.replace('claude/ajan', '').replace('claude.md', '').replace('claude <noreply', '').replace('claude.ai/code', '').replace('.claude/worktrees', '').replace('claude-session:', ''), f'yasak söz {s}'
_D = METIN.replace(f'dk-{AD}-', 'dk-?-')
for r in ('dk-p1f-rapor', 'dk-p1-rapor', 'p1e-rapor', 'p1e-istem', 'p1e-girdi', 'BM-253-', 'yedek-ana/', 'ana-yk/', 'ANA YANIT', '3755114fa', 'kartsiz-iade.mjs'):
    assert r not in _D, f'ana oturumun / önceki ajanın işareti ({r})'
for ad, m in ((f'dk-{AD}-girdi.md', GIRDI), (f'dk-{AD}-istem.txt', METIN)):
    yol = f'{ANA}/{DEVAM}/{ad}'
    open(yol, 'w', encoding='utf-8').write(m)
    print(yol, len(m), 'karakter', m.count('\n') + 1, 'satır')
print('KARTSIZ:', len(KARTSIZ), 'GOC:', len(GOC), 'B252:', len(B252), 'PROGRAM:', PROGRAM, 'TESTLER:', TESTLER, 'TABAN:', TABAN_SHA[:9], 'HEDEF:', HEDEF_SHA[:9])
