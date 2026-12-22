# -*- coding: utf-8 -*-
# 2.5.3 G1 — KART GÖRÜNÜMÜ FARKININ DAR KONTROLÜ (dk-g1). Farkı G1 ajanı yazdı (yedi madde; taban t253-g1-taban = t253-p1f-brl = 0f07fcb3d, uç t253-g1-aday = 7a6a3044f).
# YALNIZ bu farka dar kontrol, YENİ ajan, high (bağımsız doğrulama prensibi; DÖNGÜ FRENİ (3): ana oturumun yeniden koşusu / kâhin / tam testi bu ajanı BEKLETMEZ).
# Görev metni dk-g1-istem.txt, girdi dk-g1-girdi.md (ajan 'dk-g1', yedek dalı claude/ajan-253-dk-g1). Prensip §3 / §9 iskeleti: YALNIZ fark (belgeler, kanıt ve kâhin HARİÇ)
# + karar metinleri AYNEN (2.5.2 iş listesinin G1'e düşen maddeleri ve kararları, 2.5.3 planı, 2.5.3 kullanıcı kararları KS41 / KS42, kullanıcıya gösterilmiş baş mimar kararları)
# + baş mimar yorumları ('değerlendir') + ana oturumun ZATEN BİLDİĞİ noktalar (yeniden üretmesin).
# VERİLMEZ (prensip §3): G1'in görev metni, girdisi, raporu, kanıtı ve yedek dalı; ana oturumun D kayıtları ve kanıtı (kullanıcı KARARI satırları etiketi silinerek AYNEN verilir); 2.5.3 KAYIT.
# Ana oturum, 21.12.2026. Kullanım (depo kökünden): python3 -I docs/devir/2.5.3-DEVAM/dkg1-uret.py
import os, re, subprocess
ANA = '/home/user/ofis---y-netimi'
DEVAM = 'docs/devir/2.5.3-DEVAM'
SP = '/root/destek-ortam'
KANIT_GUN = '2026-12-21'
AD = 'g1'
TABAN = 't253-g1-taban'
HEDEF = 't253-g1-aday'
def git(*a):
    r = subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True)
    assert r.returncode == 0, ' '.join(a) + ': ' + r.stderr
    return r.stdout.strip()
TABAN_SHA = git('rev-parse', f'{TABAN}^{{commit}}')
HEDEF_SHA = git('rev-parse', f'{HEDEF}^{{commit}}')
assert TABAN_SHA.startswith('0f07fcb3d'), 'taban beklenen değil'
assert HEDEF_SHA.startswith('7a6a3044f'), 'hedef beklenen değil'
assert git('merge-base', TABAN, HEDEF) == TABAN_SHA, 'taban hedefin atası değil'
assert git('rev-parse', 'v2.5.2^{commit}').startswith('bad65977a'), 'v2.5.2 beklenen değil'
PROGRAM = sorted(y for y in git('diff', '--name-only', TABAN, HEDEF, '--', 'server', 'client').split('\n') if y)
TESTLER = sorted(y for y in git('diff', '--name-only', TABAN, HEDEF, '--', 'test', ':!test/bagimsiz').split('\n') if y)
KOD = sorted(y for y in git('diff', '--name-only', TABAN, HEDEF, '--', '.', ':!docs').split('\n') if y)
assert PROGRAM == ['client/assets/hof-accounts.js', 'client/assets/hof-invoices.js', 'client/assets/hof-plans.js', 'server/routes/accounts.mjs',
                   'server/routes/invoices.mjs', 'server/routes/overview.mjs', 'server/routes/plans.mjs'], PROGRAM
YENI_TEST = ['test/e2e/senaryo-g1-kart-253.mjs', 'test/g1-iade-kapanan-253.test.mjs', 'test/g1-kalan-eki-253.test.mjs', 'test/g1-kart-notlari-253.test.mjs',
             'test/g1-pos-iade-kalan-253.test.mjs', 'test/g1-tahsilat-siniri-253.test.mjs']
DEGISEN_TEST = ['test/kilit4b3-iade-kart-252.test.mjs', 'test/p1-devirli-253.test.mjs', 'test/p1c-b259-devirli-253.test.mjs', 'test/ud4586b-iade-kart-252.test.mjs',
                'test/ud4586c-devirli-iade-252.test.mjs', 'test/ud4586d-kilit-degisimi-252.test.mjs', 'test/ud4586e-kilit-kaydi-252.test.mjs']
assert TESTLER == sorted(YENI_TEST + DEGISEN_TEST), TESTLER
assert KOD == sorted(PROGRAM + TESTLER), KOD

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

# A. 2.5.2 iş listesinin G1'e düşen maddeleri (B bölümü; AYNEN) — satır numaraları 21.12.2026'da doğrulandı
B252 = [(179, 'G3 sınıfındaki bağ notu'), (203, 'S-K4B3-1 = C'), (212, 'BM-KALEM-KALAN'), (258, 'Kapatanlar'), (262, 'tahsilat seçicisi')]
B252 = [f'### 2.5.2 iş listesi satır {n}\n' + l252(n, k) for n, k in B252]
# B. 2.5.2 kararları (C / D bölümleri; AYNEN)
C252 = [(333, 'S-K4B3-1 ('), (521, 'BM-K4B3-1 (KİLİT 4b-3'), (525, 'BM-SORU-17 (kullanıcı AYNEN'), (599, 'BM-KALEM-KALAN (BAŞ MİMAR KARARI'),
        (606, 'BM-S7D-EKRAN (7. ADIM EKRAN'), (619, 'En çok null Adet'), (806, 'BM-DKUD4586-R '), (828, 'BM-UD4586E-B2 ')]
C252 = [f'### 2.5.2 iş listesi satır {n}\n' + l252(n, k) for n, k in C252]
# C. 2.5.3 planı (kullanıcı onaylı; AYNEN)
assert PLANL[305 - 1].startswith('| **G1**') and 'Küçük görünüm paketleri (G1' in PLANL[379 - 1] and PLANL[411 - 1].startswith('| 57 |')
PLAN = [plan(301, 305), plan(379, 380), '| No | … |\n' + PLANL[411 - 1]]
# D. 2.5.3 kullanıcı kararları (madde 5'in sınırı — kapsayan kart; AYNEN, iç kayıt etiketleri silindi)
KS = [tek('- KS41-1…5 (', 'KS41-2', 'KS41-4'), tek('- KS42-1…4 (', 'KS42-1', '"1A 2A 3A 4A"')]
# E. 2.5.3 baş mimar kararları (kullanıcıya gösterildi; G1'i ilgilendiren cümleler AYNEN alıntı)
BMK = [alinti('- BM-253-D0-R ', 'BM-P3A-4 (B 212 (3)', "G1'de ağırsa SONRAKİ SÜRÜME)"),
       alinti('- BM-253-G1-0 ', 'BAŞ MİMAR KARARI (2):', '(yeni formül yok — ders 10 / 47);')]
assert 'g1-istem' not in BMK[1] and 'Ana yanıt' not in BMK[1]

YORUM = f"""BAŞ MİMAR YORUMLARI (değerlendir — karar metnine uyuyor mu; ders 40: test beklentisi programa uydurulmaz). Farkın iddiası: YALNIZ GÖRÜNÜM — para (bakiye, kartın / taksitin / faturanın Kalan'ı, Gecikmiş Borç, Geciken Taksitler, kapama sırası, tahsilat sınırı ve ret kodları, defter) {TABAN} = {HEDEF}. Para sayısında açıklanmamış her fark GERİLEME'dir.
- (1) MADDE 1 — KALEM-KALAN (2.5.2 satır 212 (3) ilk madde, satır 599; baş mimar kararı (3)): `server/routes/accounts.mjs` posRefundRemaining — cari kartının hareket satırında ayrı 'POS İadesi' kalemi olan ödeme satırına (Ödeme, Kredi Kartı yolu, POS terminaline yazılmış, elle, fatura / iade bağı yok; kaynaksız 'Eski Satış' iadesi dahil) `remaining` alanı: kuyruğun açık kaleminde varsa onun kalanı; açık kalemlerde yoksa ve iade asıl tahsilattan düşmemişse 0 ('Kapandı'); tamamen düşmüşse alan YOK. `client/assets/hof-accounts.js` dueNote vadesiz bu satıra 'Kalan <tutar>' / 'Kapandı' yazar. DEĞERLENDİR: değer Tahsilat Takvimi / Vade Takip'in aynı kalem için gösterdiğiyle her durumda aynı mı (açık, kısmen kapanmış, kapanmış, bir kısmı asıl tahsilattan düşmüş); POS terminali OLMAYAN Kredi Kartı ödemesi (tedarikçiye kartla ödeme) ve faturaya / iadeye bağlı kart ödemesi alan ALMAMALI; iki şirketli kurulumda ikinci şirketin cari kartı (değer doğru şirketin kuyruğundan mı).
- (2) MADDE 2 — 'En çok' (satır 212 (3) ikinci madde, satır 619): `client/assets/hof-invoices.js` iade formunda kalemin iade edilebilir üst sınırı bilinmiyorsa (null) 'En çok …' parçası yazılmaz; biliniyorsa aynen. DEĞERLENDİR: sınırı 0 olan kalem, ondalıklı miktar / birim; formda başka 'null' / 'undefined' kalıyor mu; yazım düzeni.
- (3) MADDE 3 — '(kalan)' eki (baş mimar kararları BM-P3A-4 ve (2): iki gözde; koşul istek başına en çok bir salt okunur arşiv okuması): `server/routes/accounts.mjs` devirPartials (yönetici gözü: Vade Takip / Nakit Akış / takvim / zil'in okuduğu açık kalemler) ve `server/routes/overview.mjs` (Cari görüntüleme yetkisi OLMAYAN kişinin Nakit Akış Projeksiyonu): devirli dosyada K'de açık kalan faturanın yeni yıldaki kalemi belgenin özgün tutarından azsa 'kısmen' (ekranda '(kalan)'); özgün tutar arşivden (`server/lib/devir/open-items.mjs` withOriginalPayables — mevcut okuyucu). Tutar, gün, durum, etiket, kimlik değişmez (iddia). DEĞERLENDİR: aynı işlemler devirsiz dosyada girilince ek ve sayılar aynı mı (her iki göz, her ekran); K'den önce hiç ödenmemiş faturanın kalemi ek ALMAMALI; K'den sonra kısmen ödenen; alış faturası kalemi; iki ardışık devir; arşiv bulunamaz / açılamaz → hata yok, ek yok; istek başına arşiv açılış sayısı (öğe başına açılış olmamalı).
- (4) MADDE 4 — 'İade ile Kapandı' (satır 203, 333 S-K4B3-1 = C, 521, 525): `server/routes/plans.mjs` heldNotesOf / notedRow / returnRowsOf + `client/assets/hof-plans.js`: kilit VARKEN kilitli döneme ait taksitli faturaya yazılan iadenin kartın taksitini kapatan payı gösterimde Tahsil Edilen'den İade ile Kapanan'a ('returned') geçer; taksitin TAMAMI bu iadeyle (para almadan) kapandıysa rozet 'İade ile Kapandı'; kart penceresinin Hareketler'inde iade satırı (tahsilat değil, toplama girmez). Sınıf: iade kartın KENDİ faturasının iadesi ya da iadenin yazıldığı andaki kesim kaydı bu kartı taşıyor (devirli dosya); Mevcut Borç kartı (kapsayan) seçilmez. Ayrı bir 'İade ile Kapanan' kutusu AÇILMADI — kart penceresinin mevcut 'iade / değersiz ile kapanan ₺X' gösterimi kullanıldı (karar metni: "ayrı 'İade ile Kapanan' göstergesi"). DEĞERLENDİR: (i) bu sınıfta ve sınıf dışında Kalan / Gecikmiş / Geciken Taksitler / bakiye / Tahsilat Takvimi / Vade Takip / Nakit Akış {TABAN} = {HEDEF}; (ii) Tahsil Edilen'i okuyan HER yer (kart penceresi, Taksitler listesi, cari kartının kart özeti, PDF / Excel, raporlar, mobil özet, Mutabakat Testi'nin 'rapor = ekran' karşılaştırması) birbiriyle tutarlı mı; Kasa ve tahsilat raporları (para hareketi) DEĞİŞMEMELİ; (iii) aynı taksitte para + iade, birden çok iade, iade iptali, kilit kaldırılıp yeniden konunca, kart silinip geri yüklenince; (iv) devirli = devirsiz; (v) kullanıcının gördüğü ekran karar metnindeki dört parçayı ('İade ile Kapandı', iade satırı, 'Tahsil Edilen yalnız para', ayrı 'İade ile Kapanan' göstergesi) karşılıyor mu — ekran görüntüsüne BAK; karşılamıyorsa sınıfla.
- (5) MADDE 5 — Tahsilat seçicisi (satır 262, 828; KS41-2 = B, KS42-1 = A, KS42-2 = A): `server/routes/plans.mjs` roomOf (assertRoom'un kalan hesabı AYNEN taşındı; assertRoom onu çağırır) + `server/routes/accounts.mjs` totals.collectLeft (yalnız kilitli iadenin kartta tuttuğu payı olan kartlarda ve kapsayan Mevcut Borç kartında) + `client/assets/hof-accounts.js` collect(): seçici kartı 'collectLeft ?? ownRemaining ?? remaining' > 0 ise önerir. Ret kodları / iletileri değişmedi (iddia). DEĞERLENDİR: (i) roomOf ↔ {TABAN}'daki assertRoom gövdesi birebir mi (exceptId, 'update', 'Fazlasını Avans Yaz'; Taksit Tahsilatı, kart seçilmeden tahsilat, çek / senet, geri yükleme); (ii) seçicinin önerdiği her kartı sunucu kabul ediyor, önermediğini ('Bu kart ödendi') reddediyor mu — tutulan pay, kapsayan kart, ikisi birden, sınıf dışı kart; (iii) sınırı okuyan öbür yerler — hangileri hâlâ farklı sayı gösteriyor (aşağıdaki Z1 hariç).
- (6) MADDE 6 — Kapatanlar (satır 258, 806): `server/routes/invoices.mjs` returnInstallmentClosers: iade belgesinin Kapatanlar verisinde adı / kimliği boş satırlar (iadenin kapattığı taksitler) aynı kuyruğun taksit dökümünden 'Taksit Kartı · N. taksit' satırlarıyla doldurulur; yalnız boş satırların toplamı taksit paylarının toplamına kuruşu kuruşuna eşit ve hepsi aynı günlüyse; Kapatanlar toplamı değişmez. DEĞERLENDİR: birden çok kart / taksit, taksitlere bölünmemiş kalan, kısmi; eşitlik tutmayınca satırlar aynen mi; alış iadesi; fatura penceresi ve API.
- (7) MADDE 7 — kilit kesimi notu (satır 179): `server/routes/accounts.mjs` + `server/routes/invoices.mjs` lockCutRestOf + iki istemci cümlesi: fatura hâlâ açık VE açığı kartta (kendi kartı ya da Mevcut Borç kartının kapsadığı kısım) ise not 'faturanın kart dışı kısmı kilitli dönemde kapandığı için …' der; değilse eski cümle. Tutar değişmez. DEĞERLENDİR: cümle gerçeğe uyuyor mu (kapanan gerçekten kart dışı kısım mı); birden çok faturaya bağlı kesim; fatura sonradan tam kapanınca; cari kartı ve fatura penceresi aynı şeyi mi söylüyor.
- (8) TESTLER: yeni beş düğüm testi + bir uçtan uca senaryo; değişen yedi eski testte iddia 'Tahsil Edilen' yerine 'Tahsil Edilen + İade ile Kapanan' (beklenen sayılar aynı). DEĞERLENDİR: ders 59 — 'hangi yanlış kod bu testleri geçerdi?'; değişen yedi testin iddiası zayıfladı mı (önceki sayıyı ayırt ediyor mu); farktaki testlerin iki TZ / eski kod koşusu ana oturumda — YENİDEN KOŞMA.
ZATEN BİLİNEN (ana oturum biliyor ve sınıyor — YENİDEN ÜRETME; yalnız başka bir okuyucu / sınıf bulursan yaz):
- (Z1) Kapsayan Mevcut Borç kartında, kilitli iade sınıfında, kart penceresinin '+ Tahsilat' formunun önerdiği tutar kartın kendi kalanı (ör. 900); sunucunun sınırı görünen Kalan (ör. 600).
- (Z2) `test/e2e/senaryo-kilit3-takvim-252.mjs`'in bir beklentisi madde 7'nin yeni cümlesine göre güncellenecek.
- (Z3) Kâhin karşılaştırması (cari ve defter), tam `npm test`, mutabakat / güvenilirlik koşucuları, uçtan uca yığını ve hız ölçümü ana oturumda."""

GIRDI = '\n'.join([
    f'# DAR KONTROL — 2.5.3 G1 (KART GÖRÜNÜMÜ, YEDİ MADDE) — KARAR METİNLERİ (AYNEN; üretici {DEVAM}/dkg1-uret.py)', '',
    'Karar metinleri kullanıcıya gösterildi; dayanağın bunlar ve programın kendisi. Satırlardaki "(kayıt)" iç kayıt etiketinin silindiği yerdir; satırların geri kalanı AYNEN.', '',
    '## A. 2.5.2 iş listesinin G1\'e düşen maddeleri (2.5.3\'e devredilen işler; AYNEN)', '', *[x + '\n' for x in B252],
    '## B. 2.5.2 kararları (AYNEN)', '', *[x + '\n' for x in C252],
    '## C. 2.5.3 planı (kullanıcı onaylı; AYNEN)', '', *[x + '\n' for x in PLAN],
    '## D. 2.5.3 kullanıcı kararları — kapsayan Mevcut Borç kartının tahsilat sınırı (madde 5; soru ve yanıt AYNEN)', '', *[x + '\n' for x in KS],
    '## E. 2.5.3 baş mimar kararları (kullanıcıya gösterildi; G1\'i ilgilendiren cümleler AYNEN alıntı)', '', *[x + '\n' for x in BMK],
    '## F. Daha eski kararlar', '', 'S118 = B (tahsilat formunun sınırı / sorusu / önerilen tutarı kartın kendi kalanından), S129 = A ve S142 = A (kartın gösterilen Tahsil Edilen / Kalan\'ı tek kuyruktan — "ekranda tek sayı"), S151 = B / S158 = A (iade tahsilat değildir, ayrı gösterilir), 2.5.1 KİLİT PAKETİ TUR 2 karar 28 = A (kilit sınırıyla faturaya yazılamayan bağ "program bunu kayıtta yazar"), kilitli dönemdeki tahsilatın kilitten sonraki POS iadesinin ayrı kalem olması, devir ve arşiv kararları: `docs/GECMIS-KARARLAR.md`\'de AYNEN (grep ile bul; kodun yorumundaki özet dayanak değildir).', ''])
for yasak in ('BM-253-', 'g1-rapor', 'g1-istem', 'g1-girdi', 'yedek-ana/', 'ana-yk/', 'docs/kanit/2026-12-2', 'ANA YANIT', 'Ana yanıt'):
    assert yasak not in GIRDI, yasak
K = f'{SP}/dk-{AD}'
PRG = ', '.join(f'`{y}`' for y in PROGRAM)
TST = ', '.join(f'`{y}`' for y in TESTLER)
METIN = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin — 2.5.3'ün G1 paketinin (KART GÖRÜNÜMÜ: yedi madde — ayrı POS iadesi kaleminin Kalan'ı, iade formunun 'En çok' parçası, devir kaleminin '(kalan)' eki, kilit sonrası iadenin 'İade ile Kapandı' gösterimi, cari kartının Tahsilat seçicisi, iade belgesinin Kapatanlar satırları, kilit kesimi notu) dar kontrolü. Farkı düzeltme ajanı yazdı; paketin iddiası YALNIZ GÖRÜNÜM (para sayısı değişmez). İşin: YALNIZ bu farkın kullanıcı kararlarına AYKIRI ya da bir önceki duruma ({TABAN}) göre GERİLEME getiren davranışını GERÇEK programda bulmak. Sorun bulmak işin; onay vermek değil.

ÖNCE oku: `CLAUDE.md` (anayasa, test kuralı, dersler 1–61 — özellikle 3, 5, 6, 9, 10, 11, 13, 22, 40, 43, 47, 57, 59, 60; Açık iş'teki 'DEVİR NEDEN DURDU' ürün kuralı; Verimlilik 'ÖZ ELEŞTİRİ'; Yazım düzeni), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (TAMAMI — §3 senin kuralların), karar metinleri dosyası `{ANA}/{DEVAM}/dk-{AD}-girdi.md` (TAMAMI; ağacını {HEDEF}'e geçirmeden ÖNCE, ana deponun bu mutlak yolundan). OKUMA (bağımsızlık — prensip §3): `docs/devir/2.5.3-DEVAM/` altında bu görev metni, karar metinleri dosyan ve kendi rapor dosyan DIŞINDAKİ her dosya (düzeltme ajanının görev metni, girdisi ve raporu dahil — hedef ağaçta da durur, AÇMA); `docs/devir/2.5.2-DEVAM/**`; 2.5.3 iş listesi ve KAYIT (`docs/devir/2.5.3-IS-LISTESI*.md`); `test/bagimsiz/**`; `docs/kanit/` (kendi klasörün HARİÇ — hedef ağaçtaki düzeltme ajanının kanıtı dahil); ajanların ve ana oturumun yedek dalları (`claude/ajan-253-*` — kendi dalın HARİÇ); `{SP}/` altında kendi klasörünün dışı (`pw-1194`, `yuk-kilit.sh` ve kilitler kullanılır); `{ANA}/.claude/worktrees/**` (kendi ağacın HARİÇ); commit iletilerinin gövdesi (`git log` yalnız tek satır başlıkla). Farktaki TEST dosyalarını OKURSUN — incelemenin konusu; yorumlarındaki gerekçeyi kanıt sayma, davranışı programda kendin üret ve karar metniyle karşılaştır.

KAPSAM (DURMA KURALI): depo {ANA}; kendi ağacında `git checkout -q --detach {HEDEF}`, `git log --oneline -1` ile doğrula ({HEDEF_SHA[:9]}); `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK). FARK: `git diff {TABAN}..{HEDEF} -- . ':!docs' ':!test/bagimsiz'` — program: {PRG}; test: {TST}. KARŞILAŞTIRMA KODLARI: {TABAN} ({TABAN_SHA[:9]}; G1'den önceki kod — GERİLEME ölçütü), v2.5.2 (yayımdaki sürüm; eski sürümden gelen veri bu sürümün GERÇEK koduyla, API'sinden girilerek üretilir — CLAUDE.md test kuralı; elle yazılmış veri kanıt sayılmaz).

ÖLÇÜT VE SINIFLAMA: her farkı şu üç sınıftan birine koy: (i) KARARA AYKIRI: programın sayısı / davranışı / cümlesi girdideki bir kullanıcı kararının metnine uymuyor → YÜKSEK (para / kart / fatura / defter sayısı, veri) / ORTA (kullanıcının gördüğü cümle / gösterge / rapor); (ii) GERİLEME: {TABAN}'da doğru olan {HEDEF}'te bozulmuş ve bunu bir karar açıklamıyor → YÜKSEK / ORTA; (iii) KARARLA AÇIKLANAN: fark bir karar metninin doğrudan sonucu → yalnız sonucun karar metniyle uyduğunu doğrula. Karar susuyorsa ya da iki karar çelişiyorsa 'KULLANICIYA SORULMALI' (ders 43; kuralı sen koyma; uç durumsa seçeneklere 'Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır)' eklenir). Bu farktan ÖNCE de var olan ve bu farkın dokunmadığı davranış bu kontrolün konusu DEĞİL — 'SONRAKİ SÜRÜME'ye yaz.

KARAR METİNLERİ: `{ANA}/{DEVAM}/dk-{AD}-girdi.md` (AYNEN).

DEVİR NEDEN DURDU (ürün kuralı; kullanıcı 27.11.2026 11:39 UTC, AYNEN: "devir yapılırken bir sebeple duruyorya, nedenini kullanıcıya açıkça türkçe yazsın program, önerilerine ek olarak bunuda uygula."): devri durduran HER neden kullanıcıya açık Türkçe cümleyle yazılır; devir durursa cümleyi OKU ve raporla.

{YORUM}

NE ARA (her biri için raporda bir satır: denendi / denenmedi + betik):
(a) Madde 1–7'nin her biri için yukarıdaki DEĞERLENDİR soruları — her hücrede {TABAN} ↔ {HEDEF} yan yana (API yanıtı + veri tabanı + gerekiyorsa ekran).
(b) EŞDEĞERLİK (paketin iddiası): G1'in dokunduğu sınıflarda (kilit sonrası iade, kapsayan kart, tutulan pay, ayrı POS iadesi, devirli fatura kalemi) cari bakiyesi, kartın / taksitin Kalan'ı, Gecikmiş Borç, Geciken Taksitler, Tahsilat Takvimi / Vade Takip / Nakit Akış kalemleri, Cari Listesi, ekstre, mizan / defter — {TABAN} = {HEDEF} mi (yalnız gösterim alanları farklı olmalı).
(c) Komşular (ders 10, 60): değişen API alanlarını okuyan her yer (`git grep`: kartın totals.paid / returned, taksitin paid / returned / state, hareket satırının remaining, iade belgesinin closers, açık kalemlerin partial; istemci, PDF / Excel, mobil özet, raporlar, mutabakat motoru / Mutabakat Testi) — açıklanmamış yeni fark var mı.
(d) Eski sürüm verisi: v2.5.2'nin GERÇEK koduyla yazılmış kilit sonrası iade / ayrı POS iadesi / devirli dosya {HEDEF} ile açılınca gösterim doğru mu, sayılar {TABAN} ile aynı mı.
(e) Görünüm (ders 57): eklenen rozet / satır / not komşusuyla aynı görünüyor mu (yazı ailesi, punto, renk); yazım düzeni (program adları her sözcüğün ilk harfi büyük; cümleler cümle düzeninde).
YÖNTEM: prensip §3 — her bulgu GERÇEK programda betikle zorla üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; programın API'si; sahte saat `config.now` AKAN — ders 13 / 14), çıktıda sayı VE veri tabanındaki kayıt (ders 3). Eski kodlar AYRI kopyalarda DİSKTE: `git worktree add --detach {K}/t {TABAN}`, gerekirse `git worktree add --detach {K}/v252 v2.5.2`; her kopyada `ln -s {ANA}/node_modules <kopya>/node_modules`; `git archive` KULLANMA; `TMPDIR={K}/tmp`; not defterin `{K}/` (ders 23, 25, 54). Ekran için Playwright (`PLAYWRIGHT_BROWSERS_PATH={SP}/pw-1194`; `playwright install` KOŞMA). İKİ SAAT DİLİMİ: `TZ=UTC` ve `TZ=Europe/Istanbul` (ders 22). /dev/shm KULLANILMAZ; ağır koşudan önce `free -g` ve `cat /proc/loadavg` — 2 GB'ın altı / yük 4'ün üstü ise bekle; öldürülen koşu BELİRSİZ (ders 2). Koşular `bash {SP}/yuk-kilit.sh timeout -k 5 <sn> <komut>`; 30 dakikayı aşacak koşu parçalara bölünür. Tam `npm test`, kâhin koşucuları, mutabakat / güvenilirlik koşucuları, uçtan uca yığını, farktaki testlerin iki TZ / eski kod koşusu ve hız ölçümü ANA OTURUMDA koşuluyor — YENİDEN KOŞMA (ÖZ ELEŞTİRİ (3)); yalnız kuşkuyu sınayan DAR betik. HEDEF SÜRE ~1,5 saat; 2 saati aşma; yetişmeyeni DENENMEYEN'e nedeniyle yaz. İLK YÜKSEK / ORTA bulguyu üretir üretmez rapor taslağına yaz + commit + yedek dalı. `pkill` / `killall` / joker `rm` YOK (ders 36). GIT_DIR / GIT_WORK_TREE VERME (ders 54). Disk 5 GB'ın altına düşmez.
KESİNTİYE KARŞI (kullanıcı 02.12.2026, AYNEN: "ortam kopmasına karşı çalışacak ajanlar iş bitince hep yüklesin"; 03.12.2026, AYNEN: "oertam kopması tam bir baş belası, bu yüzden ajanların biten işleri hemen kaydetmesi çok önemli değil mi"): rapor taslağın `{DEVAM}/dk-{AD}-rapor.md`, betiklerin ve ham çıktıların `docs/kanit/{KANIT_GUN}/dk-{AD}/` altında; HER bölüm / bulgu biter bitmez yalnız bu yolları commit et (`git add <yol>`; `-A` / `-u` / `commit -a` YOK — ders 44) ve kendi yedek dalına gönder: `git push origin HEAD:refs/heads/claude/ajan-253-dk-{AD}` (ağ hatasında 2 / 4 / 8 / 16 sn bekleyip en çok 4 kez; zorlama YOK). Programın ve testlerin dosyalarına commit YOK; çalışma dalına, master'a ve etiketlere PUSH YOK. Taslakta 'SÜREN KOŞU' satırı. Kendi arka plan işin sürerken rapor vermeden BİTİRME (`timeout 580 tail --pid=<pid> -f /dev/null` ile ön planda bekle; `sleep`li döngü yok). Commit iletisi sonunda TAM olarak şu iki satır (model adı HİÇBİR yerde yazılmaz):
  Co-Authored-By: Claude <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og
RAPOR (son iletin; aynı zamanda `{DEVAM}/dk-{AD}-rapor.md`): EN BAŞTA üç cümlelik sonuç ve AÇIK HÜKÜM: 'KARARA AYKIRI ya da GERİLEME bulgusu VAR / YOK'; her bulgu için madde no, sınıf (KARARA AYKIRI / GERİLEME / KARARLA AÇIKLANAN) ve önem (YÜKSEK: kullanıcının gördüğü para sayısı, kart / fatura / iade açığı, defter, veri kaybı / çift kayıt; ORTA: kullanıcının gördüğü yanlış / eksik cümle, gösterge ya da öneri; DÜŞÜK: dar / görünüm), dosya:satır, betik yolu + çıktı (sayılarla; {TABAN} ve {HEDEF} yan yana; ilgili karar metni AYNEN), kök neden, en küçük düzeltme önerisi; 'KULLANICIYA SORULMALI' (iki seçenek + öneri + her seçeneğin bu veride verdiği sonuç; uç durumsa 'Uç durum böyle kalsın (BİLİNEN SINIR)'); NE ARA maddelerinin her biri için bir satır; BAŞ MİMAR YORUMLARI (1)–(8) için değerlendirme; DOĞRULANMADI; DENENMEYEN; 'SONRAKİ SÜRÜME' (20.11 kuralı, AYNEN: "yapılan işlerde döngüye girmeyelim detaylara boğulup, programı yada kullanıcıyı etkileyemem hususları 2.5.1 sürümüne bırakalım" — 2.5.3'te de aynen). Okuduğun dosyaların listesi. Yedek dalının son commit'i (`git ls-remote origin claude/ajan-253-dk-{AD}`).
"""
YASAK_SOZ = ('opus', 'sonnet', 'haiku', 'fable', 'claude-')
for metin in (METIN, GIRDI):
    kucuk = metin.lower()
    for s in YASAK_SOZ:
        assert s not in kucuk.replace('claude/ajan', '').replace('claude.md', '').replace('claude <noreply', '').replace('claude.ai/code', '').replace('.claude/worktrees', '').replace('claude-session:', ''), f'yasak söz {s}'
_D = METIN.replace(f'dk-{AD}-', 'dk-?-')
for r in ('g1-rapor', 'g1-istem', 'g1-girdi', 'BM-253-', 'yedek-ana/', 'ana-yk/', 'ANA YANIT', 'docs/kanit/2026-12-21/g1'):
    assert r not in _D, f'ana oturumun / düzeltme ajanının işareti ({r})'
for ad, m in ((f'dk-{AD}-girdi.md', GIRDI), (f'dk-{AD}-istem.txt', METIN)):
    yol = f'{ANA}/{DEVAM}/{ad}'
    open(yol, 'w', encoding='utf-8').write(m)
    print(yol, len(m), 'karakter', m.count('\n') + 1, 'satır')
print('B252:', len(B252), 'C252:', len(C252), 'PLAN:', len(PLAN), 'KS:', len(KS), 'BMK:', len(BMK), 'PROGRAM:', len(PROGRAM), 'TESTLER:', len(TESTLER), 'TABAN:', TABAN_SHA[:9], 'HEDEF:', HEDEF_SHA[:9])
