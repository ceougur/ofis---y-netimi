# -*- coding: utf-8 -*-
# 2.5.3 G1c — G1 AİLESİNİN SON TURUNUN DAR KONTROLÜ (dk-g1c). Fren sorusu S-G1-FREN = A (kullanıcı 21.12.2026 16:40 UTC, AYNEN: "Önerini yap"); farkı ANA OTURUM yazdı (kullanıcı
# 21.12.2026 ~15:34 UTC, AYNEN: "çıkan bulgu ve düzeltmeleri ana oturumda kendin yap gerçekten bir hataysa"); taban t253-g1b-aday = 816a18861 (G1b; ardındaki 03b507b74 yalnız
# test/bagimsiz — farkın dışında), uç t253-g1c-aday = 27233ba09. YALNIZ bu farka dar kontrol, YENİ ajan, high (bağımsız doğrulama prensibi; DÖNGÜ FRENİ (3): ana oturumun tam test /
# uçtan uca / komşu / hız koşuları bu ajanı BEKLETMEZ). Görev metni dk-g1c-istem.txt, girdi dk-g1c-girdi.md (ajan 'dk-g1c', yedek dalı claude/ajan-253-dk-g1c). Prensip §3 / §9
# iskeleti: YALNIZ fark (belgeler, kanıt ve kâhin HARİÇ) + karar metinleri AYNEN + ilgili D satırı (kullanıcı kararı + baş mimarın 'gerçekten hata mı' süzgeci; etiketler silinerek
# AYNEN) + baş mimar yorumları ('değerlendir') + ana oturumun ZATEN BİLDİĞİ noktalar.
# VERİLMEZ (prensip §3): düzeltmeyi yapanın (ana oturum) D kaydı / KAYIT'ı / kanıtı / yedek dalları; önceki dar kontrollerin (dk-g1b dahil) raporu ve görev metni; G1 ajanının görev
# metni, girdisi, raporu.
# Ana oturum, 21.12.2026. Kullanım (depo kökünden): python3 -I docs/devir/2.5.3-DEVAM/dkg1c-uret.py
import os, re, subprocess
ANA = '/home/user/ofis---y-netimi'
DEVAM = 'docs/devir/2.5.3-DEVAM'
SP = '/root/destek-ortam'
KANIT_GUN = '2026-12-21'
AD = 'g1c'
TABAN = 't253-g1b-aday'
ONCEKI = 't253-g1-taban'
HEDEF = 't253-g1c-aday'
def git(*a):
    r = subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True)
    assert r.returncode == 0, ' '.join(a) + ': ' + r.stderr
    return r.stdout.strip()
TABAN_SHA = git('rev-parse', f'{TABAN}^{{commit}}')
ONCEKI_SHA = git('rev-parse', f'{ONCEKI}^{{commit}}')
HEDEF_SHA = git('rev-parse', f'{HEDEF}^{{commit}}')
assert TABAN_SHA.startswith('816a18861'), 'taban beklenen değil'
assert ONCEKI_SHA.startswith('0f07fcb3d'), 'önceki beklenen değil'
assert HEDEF_SHA.startswith('27233ba09'), 'hedef beklenen değil'
assert git('merge-base', TABAN, HEDEF) == TABAN_SHA, 'taban hedefin atası değil'
assert git('merge-base', ONCEKI, TABAN) == ONCEKI_SHA, 'önceki tabanın atası değil'
assert git('rev-parse', 'v2.5.2^{commit}').startswith('bad65977a'), 'v2.5.2 beklenen değil'
PROGRAM = sorted(y for y in git('diff', '--name-only', TABAN, HEDEF, '--', 'server', 'client').split('\n') if y)
TESTLER = sorted(y for y in git('diff', '--name-only', TABAN, HEDEF, '--', 'test', ':!test/bagimsiz').split('\n') if y)
AYAR = sorted(y for y in git('diff', '--name-only', TABAN, HEDEF, '--', '.github', 'package.json').split('\n') if y)
KOD = sorted(y for y in git('diff', '--name-only', TABAN, HEDEF, '--', '.', ':!docs', ':!test/bagimsiz').split('\n') if y)
assert PROGRAM == ['client/assets/hof-plans.js'], PROGRAM
assert TESTLER == ['test/e2e/senaryo-g1-kart-253.mjs', 'test/p0-kilit-artimli-253.test.mjs'], TESTLER
assert AYAR == [], AYAR
assert KOD == sorted(PROGRAM + TESTLER), KOD
# 03b507b74 (G1b'nin ardındaki commit) yalnız kâhinin yapım aşaması listesi — farkın dışında
assert git('diff', '--name-only', TABAN, '03b507b74') == 'test/bagimsiz/cari/YAPIM-ASAMASI.json'

def satirlar(yol):
    return open(os.path.join(ANA, yol), encoding='utf-8').read().split('\n')
L253 = satirlar('docs/devir/2.5.3-IS-LISTESI.md')
L252 = satirlar('docs/2.5.2-IS-LISTESI.md')
L250 = satirlar('docs/2.5.0-IS-LISTESI.md')
K250 = satirlar('docs/2.5.0-IS-LISTESI-KAYIT.md')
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
def satir(L, n, bas, *icerir):
    s = L[n - 1]
    assert s.startswith(bas), (n, s[:80])
    for k in icerir:
        assert k in s, (n, k)
    return s
def parca(L, n, ilk, son):
    s = L[n - 1]
    i = s.find(ilk); j = s.find(son, i)
    assert i >= 0 and j > i, (n, ilk, son)
    return s[i:j + len(son)]

# A. 2.5.2 iş listesinin G1 ailesine devredilen maddesi (B bölümü; AYNEN) — satır numaraları 21.12.2026'da doğrulandı
B252 = ['### 2.5.2 iş listesi satır 203\n' + satir(L252, 203, '- SONRAKİ SÜRÜME (S-K4B3-1 = C', "ayrı 'İade ile Kapanan' göstergesi", 'Para değişmez.')]
# B. 2.5.2 kararları (C / D bölümleri; AYNEN) — kilitten sonra kilitli döneme ait taksitli faturaya yazılan iadenin sınıfı ve ayrı gösterimi
C252 = [(333, '- S-K4B3-1 (', 'YANITLANDI'), (521, '- BAŞ MİMAR KARARI 05.12.2026 06:54 UTC — BM-K4B3-1', 'KÜÇÜLTMEZ'), (525, '- KULLANICI KARARI 05.12.2026 07:14 UTC — BM-SORU-17', 'S-K4B3-1 = C')]
C252 = [f'### 2.5.2 iş listesi satır {n}\n' + satir(L252, n, bas, k) for n, bas, k in C252]
# C. 2.5.0 kararları (AYNEN): kart küçülmesi (2B-S3 = A), tahsilat formunun sınırı / önerisi (S118), kart penceresinin gösterilen sayısı (S129, S142), iade tahsilat değildir (S151, S158),
#    formun tanıtım cümlesi ↔ satırın durumu (DÜŞÜK-4 — Ç5-B kapanış dar kontrolü; Ç5-B tek düzeltme turunda S129 = A ile birlikte düzeltildi)
KUCULME = '\n'.join([satir(L250, 1045, '- KULLANICI KARARLARI 05.11', 'önerilerini uygula'), satir(L250, 1051, '  (4) 2B-S3 = A:', 'vadesi en önce gelen açık taksitten'),
                     satir(L250, 1052, '      parası geri verilen iadede kart değişmez.')])
C250 = [(473, '  S118 (', 'YANITLANDI'), (484, '  S129 (', 'YANITLANDI'), (497, '  S142 (', 'YANITLANDI'), (506, '  S151 (', 'YANITLANDI'), (513, '  S158 (', 'YANITLANDI')]
C250 = ['### 2.5.0 iş listesi satır 1045 + 1051–1052\n' + KUCULME] + [f'### 2.5.0 iş listesi satır {n}\n' + satir(L250, n, bas, k) for n, bas, k in C250]
D4 = satir(K250, 1055, '- 12.11 17:51 UTC — Ç5-B KAPANIŞ DAR KONTROLÜ RAPORU', 'DÜŞÜK-4 (taksit tahsilatı formu açıklaması ↔ satır durumu çelişiyor)')
D4 = D4[:D4.find(' (a1f2aaed')] + ' … ' + parca(K250, 1055, 'DÜŞÜK-4 (taksit tahsilatı', 'çelişiyor)') + ' …'
D4K = satir(K250, 1057, '- 12.11 18:21 UTC — KULLANICI: "hepsi önerin olsun"', 'S129 = A + DÜŞÜK-4')
C250 += ['### 2.5.0 iş listesi KAYIT satır 1055 (alıntı; "…" atlanan yer)\n' + D4, '### 2.5.0 iş listesi KAYIT satır 1057\n' + D4K]
# D. 2.5.3 kullanıcı kararları — kapsayan Mevcut Borç kartının tahsilat sınırı (formun sınırı ve önerisi bu farkta DEĞİŞMEMELİ; AYNEN, iç kayıt etiketleri silindi)
KS = [tek('- KS41-1…5 (', 'KS41-2', 'KS41-4'), tek('- KS42-1…4 (', 'KS42-1', '"1A 2A 3A 4A"')]
# E. Bu turun kapsamı: G1 ailesinin düzeltmeleri ana oturumda (kullanıcı kararı + süzgeç) ve fren sorusu S-G1-FREN (soru + yanıt AYNEN)
G1ANA = alinti('- BM-253-SORU-G1ANA ', 'YANITLANDI', "aynı süzgeçle G1b'ye eklenir.")
assert 'çıkan bulgu ve düzeltmeleri ana oturumda kendin yap gerçekten bir hataysa' in G1ANA
FREN = tek('- BM-253-SORU-G1FREN ', 'S-G1-FREN: A (ÖNERİ)', 'Önerini yap', 'satırın gerçek durumundan')

YORUM = f"""BAŞ MİMAR YORUMLARI (değerlendir — karar metnine uyuyor mu; ders 40: test beklentisi programa uydurulmaz). Farkın iddiası: programda YALNIZ kart penceresinin '+ Tahsilat' formundaki tanıtım cümlesi değişti — para (bakiye, kartın / taksitin / faturanın Kalan'ı, Tahsil Edilen, İade ile Kapanan, Gecikmiş Borç, Geciken Taksitler, kapama sırası, tahsilat sınırı ve ret kodları / iletileri, formun önerdiği tutar, 'Hangi Taksite' seçenekleri, kapsama notu, defter) ve bütün API yanıtları {TABAN} = {HEDEF}. Para sayısında ya da API yanıtında açıklanmamış her fark GERİLEME'dir. Farkı yazan ana oturumdur (düzeltme ajanı yok).
- (1) FORMUN TANITIM CÜMLESİ (girdi C: DÜŞÜK-4, S129 = A, S142 = A; girdi E: S-G1-FREN = A): `client/assets/hof-plans.js` (`editEntry`) — cümlenin '(… kapalı görünüyor)' dalı artık kartın kapsama farkına (kart düzeyi, yalnız yeni tahsilat formunda) bağlı değil; SATIRDAN seçiliyor: sıradaki taksit (kartın kendi hesabı) için fark = taksitin kartın kendi hesabındaki kalanı − satırın gösterilen (tek kuyruk) kalanı; fark > 0 iken satır tamamen kapalıysa '(… kapalı görünüyor)', kısmen kapalıysa '(₺X kadarı … kapalı görünüyor)'; fark yoksa önceki gibi gün sayısı. Neden satırdan okunur: satırın kuyrukta tahsil edilen kısmı ile kartın kendi tahsilatı arasındaki pay 'carinin avansı', farkın kalanı — satırda iade / değersiz kapaması varsa — 'iade / değersiz'; ikisi birden ise 'iade / değersiz ve carinin avansıyla'. Formun sınırı, önerdiği tutar, kapsama notu ve 'Hangi Taksite' seçenekleri DEĞİŞMEDİ (KS41-2 = B / KS42-1 = A; S118 = B). {TABAN}'daki davranış (ana oturum yeniden üretti; akan saat 20.01.2027, iki saat dilimi): kapsayan Mevcut Borç kartı 3 × 300 (ilk vade 15.01.2027), Dönem Kilidi 31.12.2026, 10.01.2027'de asıl faturaya iade 300 → form 'Kalan ₺600,00 · sıradaki 1. taksit ₺300,00 (5 gün gecikti)', aynı pencerede 1. taksit 'iade / değersiz ₺300,00 · Ödendi', gösterge 'Geciken ₺0,00 · 0 taksit'. {HEDEF}: '(iade / değersiz ile kapalı görünüyor)'. DEĞERLENDİR:
  - cümle karar metinlerine uyuyor mu (DÜŞÜK-4: formun açıklaması satırın durumuyla çelişmesin; S129 = A / S142 = A: ekranda tek sayı; S-G1-FREN = A'nın biçimleri: tam iade, kısmi iade, avans sınıfında bugünkü cümle; 'sınır / öneri / not AYNEN');
  - BAŞ MİMAR KARARI (kullanıcıya gösterilir — değerlendir): A'nın metni üç biçim sayıyor; aynı taksit hem iade / değersiz hem carinin avansıyla kapalıysa ('karma': fatura 6 × 150 kapsayan kart, iade 150, bağsız tahsilat 150) dördüncü biçim '(iade / değersiz ve carinin avansıyla kapalı görünüyor)' yazıldı — 'satırın gerçek durumundan' ilkesine mi uyuyor, A'nın metnine mi aykırı (aykırıysa KULLANICIYA SORULMALI)?
  - kısmi biçim gecikme gününü yazmıyor (satır '5 gün gecikti · Kısmen · Gecikti', gösterge 'Geciken ₺150,00 · 1 taksit'); {TABAN}'ın avans kısmi biçimi de yazmıyordu — bu, DÜŞÜK-4'ün söylediği türden bir çelişki mi (karar metni ne diyor)?
  - nedenin paylaştırılması doğru mu: kendi kartında (iade kartı KÜÇÜLTÜR — 2B-S3 = A — farka girmez), kapsayan kartta (sınıf — küçülmez, iade taksiti kapatır), değersiz alacakla kapanan satır, kart seçilmeden alınmış tahsilat, çek / senet tahsilatı, iadenin silinmesi / düzeltilmesi, kilidin kaldırılması / başka güne alınması (sınıfa giriş / çıkış), KENDİ kartında aynı taksitte kısmi iade + carinin avansı (uçtan uca testte DENENMEDİ) — cümle her birinde doğru nedeni ve tutarı söylüyor mu?
  - YAN ETKİ: {TABAN}'da '(… kapalı görünüyor)' dalı yalnız YENİ tahsilat formunda çalışıyordu (düzeltme formunda kapsama farkı 0 idi); {HEDEF}'te var olan tahsilatı DÜZELTME formu da sıradaki taksit satırda kapalı / kısmen kapalı görünüyorsa bu cümleyi yazıyor — doğru mu; düzeltilen tahsilatın kendisi o satırı kapatıyorsa cümle yanlış neden söylüyor mu?
  - aynı formu açan öbür yollar (Taksitler tablosundaki ₺ düğmesi, kayıt sayfasının Taksit Planı'ndan açılan form) aynı cümleyi mi veriyor; ödeme / iade yönündeki form (kind 'out') etkileniyor mu?
- (2) P0 TESTİNİN BEKLENTİSİ: `test/p0-kilit-artimli-253.test.mjs` (2.5.3 P0: Dönem Kilidi değişiminde yalnız durumu değişen kartların yeniden kurulması; test her adımda kartların para özetini v2.5.2'nin GERÇEK koduyla aynı veride karşılaştırıyor). G1'den sonra (S-K4B3-1 = C) kartın 'Tahsil Edilen'i iadeyi saymıyor; test bu yüzden kırmızıydı. Güncelleme: v2.5.2 ile karşılaştırma 'Tahsil Edilen + İade ile Kapanan' TOPLAMIYLA (v2.5.2'nin Tahsil Edilen'i iadeyi de sayıyordu); ayrım her adımda ayrıca, karar metinlerinden yazılmış beklentiyle sınanıyor: İade ile Kapanan yalnız asıl faturası o adımdaki kilidin içinde (fatura tarihi ≤ kilit günü) kalan ve kilitten SONRA yazılmış iadelerde; kilitsiz yazılmış iade (kart küçülür — 2B-S3 = A) ve sınıf dışı kart 0. İlk taslak beklenti (her iade her adımda İade ile Kapanan) yanlıştı; ana oturum programın çıktısına bakmadan karar metinlerinden düzeltti (ders 6 / 40). DEĞERLENDİR: beklenti karar metinlerine uyuyor mu (2B-S3 = A; BM-K4B3-1'in sınıfı; S-K4B3-1 = C; kilit kaldırılınca / ileri / geri alınınca / yeniden konunca sınıfa giriş ve çıkış) — yoksa programa uydurulmuş mu; toplam karşılaştırması bir gerilemeyi gizler mi (ör. tutar Tahsil Edilen ile İade ile Kapanan arasında yanlış kaysa — ayrım beklentisi her adımda bunu yakalıyor mu); testin kurulan kart kümesi ve sayaç beklentileri değişmedi mi; 'hangi yanlış kod bu testi geçerdi' (ders 59).
- (3) AKAN SAATLİ KABUL TESTİ: `test/e2e/senaryo-g1-kart-253.mjs` — yeni sunucu D (AKAN saat 20.01.2027 10:00; ders 13 / 14): kapsayan kart 3 × 300 + kilit + kilitten sonra iade ('tam'), kısmi iade ('kısmi', fatura 6 × 150), kısmi iade + bağsız 150 ('karma'), kendi taksit kartı + kart tahsilatı 300 + iade ('kendi'), kendi kartı + bağsız 300 ('avans'); her birinde satır, gösterge, cümle, önerilen tutar ve kapsama notu. DEĞERLENDİR: ders 59 — hangi yanlış kod bu adımları geçerdi (ör. neden kartın türünden seçilse, gecikme günü her durumda yazılsa, kısmi tutar satırın değil kartın farkından hesaplansa, iade ile avans karışsa); beklenen sayılar ayırt edici mi; DENENMEYEN (kendi kartında kısmi iade + avans) önemli bir boşluk mu.
- (4) 'ÖNCEDEN VAR' diye ayrılanlar (değerlendir — gerçekten önceden mi, yoksa bu farkın getirdiği bir karar aykırılığı mı): kapsayan kartta (sınıf) carinin avansı taksiti kapatırken kapsama notu ('Carinin avansı bu kartın … TL'sini kapatıyor') çıkmıyor — sınır görünen Kalan olduğundan fark 0 ('karma'da Tahsil Edilen 150, İade ile Kapanan 150, Kalan 600, not yok; {TABAN}'da da yok).
ZATEN BİLİNEN (ana oturum biliyor ve sınıyor ya da SONRAKİ SÜRÜME'ye yazdı — YENİDEN ÜRETME; yalnız başka bir okuyucu / sınıf bulursan yaz):
- (Z1) Farktaki testlerin iki saat dilimi + eski kod koşusu, uçtan uca yığını (formun komşu senaryoları dahil), tam `npm test` (aday kapısında), kâhin karşılaştırması (bu fark kâhinin okuduğu hesaba dokunmuyor) ana oturumda.
- (Z2) SONRAKİ SÜRÜME'de (önceden var): kart penceresinde 'Ödeme / İade' çipi iade satırını saymıyor; kapsayan kartta iadenin kapattığı taksit 'Ödendi' görünüyor, Hareketler'de iade satırı yok; sunucunun kapsayan karttaki tahsilatı görünen Kalan'ı aşacak biçimde DÜZELTMEYE izin vermesi; kapsayan kartta aynı veride SABİT saatte iadenin son taksite, AKAN saatte ilk taksite yazılması (kök neden okunmadı); kayıt sayfasının kısa 'Taksit Planı' bölümünde ayrı 'İade ile Kapanan' kutusu olmaması."""

GIRDI = '\n'.join([
    f'# DAR KONTROL — 2.5.3 G1c (G1 AİLESİNİN SON TURU) — KARAR METİNLERİ (AYNEN; üretici {DEVAM}/dkg1c-uret.py)', '',
    'Karar metinleri kullanıcıya gösterildi; dayanağın bunlar ve programın kendisi. Satırlardaki "(kayıt)" iç kayıt etiketinin silindiği yerdir; satırların geri kalanı AYNEN ("…" yalnız işaretli alıntılarda atlanan yer).', '',
    "## A. 2.5.2 iş listesinin G1 ailesine devredilen maddesi (AYNEN)", '', *[x + '\n' for x in B252],
    '## B. 2.5.2 kararları — kilitten sonra kilitli döneme ait taksitli faturaya yazılan iade (AYNEN)', '', *[x + '\n' for x in C252],
    '## C. 2.5.0 kararları — kart küçülmesi, tahsilat formunun sınırı, kart penceresinin gösterilen sayısı, iade tahsilat değildir, formun tanıtım cümlesi (AYNEN)', '', *[x + '\n' for x in C250],
    '## D. 2.5.3 kullanıcı kararları — kapsayan Mevcut Borç kartının tahsilat sınırı (soru ve yanıt AYNEN)', '', *[x + '\n' for x in KS],
    "## E. Bu turun kapsamı — kullanıcı kararları ve baş mimarın 'gerçekten hata mı' süzgeci (kullanıcıya gösterildi; AYNEN, iç kayıt etiketleri silindi)", '',
    "Bağlam (baş mimar): G1b farkının dar kontrolü bir ORTA bulgu bildirdi (B-1); ana oturum iki saat diliminde, akan saatle yeniden üretti: kapsayan Mevcut Borç kartı 3 × 300 (ilk vade 15.01.2027), Dönem Kilidi 31.12.2026, 10.01.2027'de asıl faturaya iade 300; 20.01.2027'de kart penceresinin '+ Tahsilat' formu 'Kalan ₺600,00 · sıradaki 1. taksit ₺300,00 (5 gün gecikti)' yazıyordu, aynı pencerede 1. taksit 'iade / değersiz ₺300,00 · Ödendi' ve gösterge 'Geciken ₺0,00 · 0 taksit'. Formun sınırı (600) ve önerdiği tutar (300) doğruydu; yalnız cümle yanlıştı. Testler kapsayan kartı tek taksit ve SABİT saatle kurduğu için yakalamamıştı. Ayrıca G1'in tam testinde P0 testi (girdi B'nin ayrı gösterimi yüzünden) kırmızıydı. Aşağıdaki iki satır bu turun kapsamını koyan kullanıcı kararlarıdır:", '',
    G1ANA, '', FREN, '',
    '## F. Daha eski kararlar', '', '2.5.1 KİLİT PAKETİ TUR 2 karar 28 = A (kilit sınırıyla faturaya yazılamayan bağ "program bunu kayıtta yazar"), devir ve arşiv kararları: `docs/GECMIS-KARARLAR.md`\'de AYNEN (grep ile bul; kodun yorumundaki özet dayanak değildir).', ''])
for yasak in ('BM-253-', 'g1-rapor', 'g1-istem', 'g1-girdi', 'g1b-rapor', 'g1b-istem', 'g1b-girdi', 'yedek-ana/', 'ana-yk/', 'docs/kanit/2026-12-2', 'ANA YANIT', 'Ana yanıt', 'ajan-253-g1', 'ajan-253-ana', 'ajan-253-dk-g1b'):
    assert yasak not in GIRDI, yasak
K = f'{SP}/dk-{AD}'
PRG = ', '.join(f'`{y}`' for y in PROGRAM)
TST = ', '.join(f'`{y}`' for y in TESTLER)
METIN = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin — 2.5.3'ün G1c farkının (G1 KART GÖRÜNÜMÜ ailesinin SON turu: kart penceresinin '+ Tahsilat' formundaki tanıtım cümlesinin satırın gerçek durumundan seçilmesi, akan saatli üç taksitli kabul testi, P0 testinin beklentisinin G1'in ayrı 'İade ile Kapanan' gösterimine göre güncellenmesi) dar kontrolü. Farkı ana oturum yazdı; iddiası programda YALNIZ formun cümlesi (para sayısı ve API yanıtları değişmez). İşin: YALNIZ bu farkın kullanıcı kararlarına AYKIRI ya da bir önceki duruma ({TABAN}) göre GERİLEME getiren davranışını GERÇEK programda bulmak ve farktaki iki testin beklentisinin karar metinlerinden mi yoksa programdan mı geldiğini sınamak. Sorun bulmak işin; onay vermek değil.

ÖNCE oku: `CLAUDE.md` (anayasa, test kuralı, dersler 1–61 — özellikle 3, 5, 6, 9, 10, 11, 13, 14, 22, 40, 43, 59; Açık iş'teki 'BULGU DÜZELTMELERİ ANA OTURUMDA', 'DÖNGÜ FRENİ' ve 'HIZ İLKESİ'; Verimlilik 'ÖZ ELEŞTİRİ'; Yazım düzeni), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (TAMAMI — §3 senin kuralların), karar metinleri dosyası `{ANA}/{DEVAM}/dk-{AD}-girdi.md` (TAMAMI; ağacını {HEDEF}'e geçirmeden ÖNCE, ana deponun bu mutlak yolundan). OKUMA (bağımsızlık — prensip §3): `docs/devir/2.5.3-DEVAM/` altında bu görev metni, karar metinleri dosyan ve kendi rapor dosyan DIŞINDAKİ her dosya (önceki dar kontrollerin ve G1 ajanının görev metni / girdisi / raporu dahil — hedef ağaçta da durabilir, AÇMA); `docs/devir/2.5.2-DEVAM/**`; 2.5.3 iş listesi ve KAYIT (`docs/devir/2.5.3-IS-LISTESI*.md`); `test/bagimsiz/**`; `docs/kanit/` (kendi klasörün HARİÇ); ajanların ve ana oturumun yedek dalları (`claude/ajan-253-*` — kendi dalın HARİÇ); `{SP}/` altında kendi klasörünün dışı (`pw-1194`, `yuk-kilit.sh` ve kilitler kullanılır); `{ANA}/.claude/worktrees/**` (kendi ağacın HARİÇ); commit iletilerinin gövdesi (`git log` yalnız tek satır başlıkla). Farktaki TEST dosyalarını OKURSUN — incelemenin konusu; yorumlarındaki gerekçeyi kanıt sayma, davranışı programda kendin üret ve karar metniyle karşılaştır.

KAPSAM (DURMA KURALI): depo {ANA}; kendi ağacında `git checkout -q --detach {HEDEF}`, `git log --oneline -1` ile doğrula ({HEDEF_SHA[:9]}); `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK). FARK: `git diff {TABAN}..{HEDEF} -- . ':!docs' ':!test/bagimsiz'` — program: {PRG}; test: {TST}; iş akışı / betik listesi değişmedi. KARŞILAŞTIRMA KODLARI: {TABAN} ({TABAN_SHA[:9]}; bu farktan önceki kod — GERİLEME ölçütü), {ONCEKI} ({ONCEKI_SHA[:9]}; G1 ailesinden de önceki kod — para eşdeğerliği ölçütü), v2.5.2 (yayımdaki sürüm; eski sürümden gelen veri bu sürümün GERÇEK koduyla, API'sinden girilerek üretilir — CLAUDE.md test kuralı; elle yazılmış veri kanıt sayılmaz).

ÖLÇÜT VE SINIFLAMA: her farkı şu üç sınıftan birine koy: (i) KARARA AYKIRI: programın sayısı / davranışı / cümlesi ya da bir testin beklentisi girdideki bir kullanıcı kararının metnine uymuyor → YÜKSEK (para / kart / fatura / defter sayısı, veri) / ORTA (kullanıcının gördüğü cümle / gösterge / öneri; kararla çelişen test beklentisi); (ii) GERİLEME: {TABAN}'da doğru olan {HEDEF}'te bozulmuş ve bunu bir karar açıklamıyor → YÜKSEK / ORTA; (iii) KARARLA AÇIKLANAN: fark bir karar metninin doğrudan sonucu → yalnız sonucun karar metniyle uyduğunu doğrula. Karar susuyorsa ya da iki karar çelişiyorsa 'KULLANICIYA SORULMALI' (ders 43; kuralı sen koyma; uç durumsa seçeneklere 'Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır)' eklenir). Bu farktan ÖNCE de var olan ve bu farkın dokunmadığı davranış bu kontrolün konusu DEĞİL — 'SONRAKİ SÜRÜME'ye yaz. Bu, G1 ailesinin SON turudur (DÖNGÜ FRENİ (2); kullanıcı fren sorusunda bu turu son tur olarak onayladı): yeni bir düzeltme turu ancak kullanıcı kararıyla açılır — bu yüzden her bulguda 'gerçekten hata mı' sorusunu (karar metni + yeniden üretim) açıkça yanıtla.

KARAR METİNLERİ: `{ANA}/{DEVAM}/dk-{AD}-girdi.md` (AYNEN).

{YORUM}

NE ARA (her biri için raporda bir satır: denendi / denenmedi + betik):
(a) (1)'in DEĞERLENDİR soruları — her sınıfta {TABAN} ↔ {HEDEF} yan yana: formun cümlesi + satır + gösterge (ekrandan; ekran görüntüsüne BAK) ve aynı verinin API yanıtı.
(b) EŞDEĞERLİK (farkın iddiası): aynı veri ve aynı saatte kart görünümünün ve kaydın Taksit Planı ucunun yanıtı, formun sınırı / önerdiği tutar / kapsama notu / 'Hangi Taksite' seçenekleri, tahsilatın kabul / ret kararı ve iletisi {TABAN} = {HEDEF} mi (bu fark yalnız istemcinin cümlesini değiştirmeli).
(c) Komşular (ders 10): formun cümlesini kuran her yol (kart penceresinin '+ Tahsilat'ı, Taksitler tablosundaki ₺ düğmesi, kayıt sayfasının Taksit Planı'ndan açılan form, var olan tahsilatı düzeltme formu, ödeme / iade formu) — açıklanmamış yeni fark var mı; `git grep` ile formun kullandığı satır alanlarının başka okuyucusu.
(d) Eski sürüm verisi: v2.5.2'nin GERÇEK koduyla yazılmış kapsayan kart + kilit + kilitten sonra iade {HEDEF} ile açılınca cümle doğru mu, sayılar {TABAN} ile aynı mı.
(e) Testlerin dişi (ders 59): (2) ve (3)'teki beklentileri karar metinlerinden KENDİN yaz, programın çıktısıyla ve testin beklentisiyle karşılaştır (en az bir kilit adımında P0'ın ayrımı; kabul testinin her kartı); farklıysa hangisinin karara uyduğunu yaz.
(f) Yazım: cümleler cümle düzeninde, para biçimi '₺1.234,56', dar ekranda form taşmıyor mu (yeni denetim yok — ders 57 gerekmez).
YÖNTEM: prensip §3 — her bulgu GERÇEK programda betikle zorla üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; programın API'si; sahte saat `config.now` AKAN — ders 13 / 14), çıktıda sayı VE veri tabanındaki kayıt (ders 3). Eski kodlar AYRI kopyalarda DİSKTE: `git worktree add --detach {K}/t {TABAN}`, gerekirse `git worktree add --detach {K}/o {ONCEKI}` ve `git worktree add --detach {K}/v252 v2.5.2`; her kopyada `ln -s {ANA}/node_modules <kopya>/node_modules`; `git archive` KULLANMA; `TMPDIR={K}/tmp`; not defterin `{K}/` (ders 23, 25, 54). Ekran için Playwright (`PLAYWRIGHT_BROWSERS_PATH={SP}/pw-1194`; `playwright install` KOŞMA). İKİ SAAT DİLİMİ: `TZ=UTC` ve `TZ=Europe/Istanbul` (ders 22). /dev/shm KULLANILMAZ; ağır koşudan önce `free -g` ve `cat /proc/loadavg` — 2 GB'ın altı / yük 4'ün üstü ise bekle; öldürülen koşu BELİRSİZ (ders 2). Koşular `bash {SP}/yuk-kilit.sh timeout -k 5 <sn> <komut>`; 30 dakikayı aşacak koşu parçalara bölünür. Tam `npm test`, kâhin koşucuları, mutabakat / güvenilirlik koşucuları, uçtan uca yığını, farktaki testlerin iki TZ / eski kod koşusu ve hız ölçümü ANA OTURUMDA koşuluyor — YENİDEN KOŞMA (ÖZ ELEŞTİRİ (3)); yalnız kuşkuyu sınayan DAR betik. HEDEF SÜRE ~1 saat; 1,5 saati aşma; yetişmeyeni DENENMEYEN'e nedeniyle yaz. İLK YÜKSEK / ORTA bulguyu üretir üretmez rapor taslağına yaz + commit + yedek dalı. `pkill` / `killall` / joker `rm` YOK (ders 36). GIT_DIR / GIT_WORK_TREE VERME (ders 54). Disk 5 GB'ın altına düşmez.
KESİNTİYE KARŞI (kullanıcı 02.12.2026, AYNEN: "ortam kopmasına karşı çalışacak ajanlar iş bitince hep yüklesin"; 03.12.2026, AYNEN: "oertam kopması tam bir baş belası, bu yüzden ajanların biten işleri hemen kaydetmesi çok önemli değil mi"): rapor taslağın `{DEVAM}/dk-{AD}-rapor.md`, betiklerin ve ham çıktıların `docs/kanit/{KANIT_GUN}/dk-{AD}/` altında; HER bölüm / bulgu biter bitmez yalnız bu yolları commit et (`git add <yol>`; `-A` / `-u` / `commit -a` YOK — ders 44) ve kendi yedek dalına gönder: `git push origin HEAD:refs/heads/claude/ajan-253-dk-{AD}` (ağ hatasında 2 / 4 / 8 / 16 sn bekleyip en çok 4 kez; zorlama YOK). Programın ve testlerin dosyalarına commit YOK; çalışma dalına, master'a ve etiketlere PUSH YOK. Taslakta 'SÜREN KOŞU' satırı. Kendi arka plan işin sürerken rapor vermeden BİTİRME (`timeout 580 tail --pid=<pid> -f /dev/null` ile ön planda bekle; `sleep`li döngü yok). Commit iletisi sonunda TAM olarak şu iki satır (model adı HİÇBİR yerde yazılmaz):
  Co-Authored-By: Claude <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og
RAPOR (son iletin; aynı zamanda `{DEVAM}/dk-{AD}-rapor.md`): EN BAŞTA üç cümlelik sonuç ve AÇIK HÜKÜM: 'KARARA AYKIRI ya da GERİLEME bulgusu VAR / YOK'; her bulgu için yorum no, sınıf (KARARA AYKIRI / GERİLEME / KARARLA AÇIKLANAN) ve önem (YÜKSEK: kullanıcının gördüğü para sayısı, kart / fatura / iade açığı, defter, veri kaybı / çift kayıt; ORTA: kullanıcının gördüğü yanlış / eksik cümle, gösterge ya da öneri, kararla çelişen test beklentisi; DÜŞÜK: dar / görünüm), dosya:satır, betik yolu + çıktı (sayılarla; {TABAN} ve {HEDEF} yan yana; ilgili karar metni AYNEN), kök neden, en küçük düzeltme önerisi; 'KULLANICIYA SORULMALI' (iki seçenek + öneri + her seçeneğin bu veride verdiği sonuç; uç durumsa 'Uç durum böyle kalsın (BİLİNEN SINIR)'); NE ARA maddelerinin her biri için bir satır; BAŞ MİMAR YORUMLARI (1)–(4) için değerlendirme; DOĞRULANMADI; DENENMEYEN; 'SONRAKİ SÜRÜME' (20.11 kuralı, AYNEN: "yapılan işlerde döngüye girmeyelim detaylara boğulup, programı yada kullanıcıyı etkileyemem hususları 2.5.1 sürümüne bırakalım" — 2.5.3'te de aynen). Okuduğun dosyaların listesi. Yedek dalının son commit'i (`git ls-remote origin claude/ajan-253-dk-{AD}`).
"""
YASAK_SOZ = ('opus', 'sonnet', 'haiku', 'fable', 'claude-')
for metin in (METIN, GIRDI):
    kucuk = metin.lower()
    for s in YASAK_SOZ:
        assert s not in kucuk.replace('claude/ajan', '').replace('claude.md', '').replace('claude <noreply', '').replace('claude.ai/code', '').replace('.claude/worktrees', '').replace('claude-session:', ''), f'yasak söz {s}'
_D = METIN.replace(f'dk-{AD}-', 'dk-?-')
for r in ('g1-rapor', 'g1-istem', 'g1-girdi', 'g1b-rapor', 'g1b-istem', 'g1b-girdi', 'BM-253-', 'yedek-ana/', 'ana-yk/', 'ANA YANIT', 'docs/kanit/2026-12-21/g1', 'ajan-253-g1', 'ajan-253-ana', 'ajan-253-dk-g1b'):
    assert r not in _D, f'ana oturumun / düzeltmeyi yapanın işareti ({r})'
for ad, m in ((f'dk-{AD}-girdi.md', GIRDI), (f'dk-{AD}-istem.txt', METIN)):
    yol = f'{ANA}/{DEVAM}/{ad}'
    open(yol, 'w', encoding='utf-8').write(m)
    print(yol, len(m), 'karakter', m.count('\n') + 1, 'satır')
print('B252:', len(B252), 'C252:', len(C252), 'C250:', len(C250), 'KS:', len(KS), 'PROGRAM:', len(PROGRAM), 'TESTLER:', len(TESTLER), 'AYAR:', len(AYAR), 'TABAN:', TABAN_SHA[:9], 'ONCEKI:', ONCEKI_SHA[:9], 'HEDEF:', HEDEF_SHA[:9])
