#!/usr/bin/env python3
# 2.5.2 SON ADAYIN TEK DÜZELTME TURUNUN TEK DAR KONTROLÜ — görev metni: dk-duz-istem.txt (ajan 'dk-duz', yedek dalı claude/ajan-252-dk-duz).
# KULLANICI KARARLARI: S-LIMIT-2 = A (KAYIT 05.12 17:16: "TEK birleşik düzeltme turu + TEK dar kontrol"), S-BITIS-1 = A (3) (D BM-SORU-28: "en çok bir düzeltme turu"
# + onun dar kontrolü; bu dar kontrol yeni (2) sınıfı hata bulursa kullanıcıya fren sorusu).
# Fark: t252-b2..t252-son-mm1 (MM-1 + UX-13; S-MS-1 = A — BM-SORU-31) ve, S-DKSON-1 = A ise, t252-b2..t252-son-o1 (O-1; ortam değişkeni O1=1 + etiket t252-son-o1).
# VERİLMEZ (prensip §3, §9): düzeltme ajanlarının görev metni (YALNIZ 'BAŞ MİMAR NETLEŞTİRMESİ' bölümü — kararın baş mimar yorumu, 'değerlendir' diye), üreticisi,
# tasarım notu, raporu, kanıtı; önceki dar kontrollerin ve MS/UX incelemesinin raporları; KAYIT; ana oturumun ham kanıtı.
# Ana oturum, 11.12.2026. Önizleme: DENEME=1 python3 -I docs/devir/2.5.2-DEVAM/dk-duz-uret.py (not defterine); gerçek: python3 -I ... (DEVAM klasörüne).
import os, subprocess, datetime
ANA = '/home/user/ofis---y-netimi'
_ns = {'__name__': 'dk_s7_ice'}  # dk-s7-uret.py'nin temel karar bloklarını al; onun dosyasını YAZMA (yazma yalnız __main__'de)
exec(open(ANA + '/docs/devir/2.5.2-DEVAM/dk-s7-uret.py', encoding='utf-8').read(), _ns)
SP, DEVAM, KURALLAR_KULLANICI, IS2 = _ns['SP'], _ns['DEVAM'], _ns['KURALLAR_KULLANICI'], _ns['IS2']
TEMEL, KAPSAM_D1 = _ns['TEMEL'], _ns['KAPSAM_D1']
DENEME = os.environ.get('DENEME') == '1'
O1 = os.environ.get('O1') == '1'


def git(*a):
    r = subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True)
    assert r.returncode == 0, ' '.join(a) + ': ' + r.stderr
    return r.stdout.strip()


def csat(kod):
    s = [l for l in IS2.split('\n') if l.startswith(f'- {kod} (')]
    assert len(s) == 1, f'C {kod}: {len(s)} satır'
    return s[0]


_D = IS2.split('\n## D. KARARLAR', 1)[1]


def dsat(kod):
    s = [l for l in _D.split('\n') if l.startswith('- ') and ' — ' in l and l.split(' — ', 1)[1].startswith(kod + ' (')]
    assert len(s) == 1, f'D {kod}: {len(s)} satır'
    return s[0]


def netlestirme(dosya):
    t = open(ANA + '/' + dosya, encoding='utf-8').read()
    bas = t.index('## BAŞ MİMAR NETLEŞTİRMESİ')
    son = t.index('\n## ', bas + 5)
    return t[bas:son].strip()


B2 = git('rev-parse', 't252-b2^{commit}')
assert B2.startswith('04fa11d18'), B2
MM1 = git('rev-parse', 't252-son-mm1^{commit}')
assert MM1.startswith('cf3d4762c'), MM1
assert subprocess.run(['git', '-C', ANA, 'merge-base', '--is-ancestor', 't252-b2', 't252-son-mm1'], capture_output=True).returncode == 0
_yollar = set(y for y in git('diff', '--name-only', 't252-b2', 't252-son-mm1', '--', '.', ':!docs').split('\n') if y)
_beklenen = {'client/assets/hof-devir.js', 'server/lib/devir/iletiler.mjs', 'server/lib/devir/preflight.mjs', 'server/routes/devir.mjs', 'test/devir-d4c2-yenile.test.mjs',
             'test/devir-d4c4-cakisma.test.mjs', 'test/devir-d4c4-neden.test.mjs', 'test/devir-ktapos2.test.mjs', 'test/e2e/senaryo-d5t2-yenile.mjs', 'test/e2e/senaryo-son-mm1.mjs',
             'test/son-mm1-ileti.test.mjs', 'test/son-mm1-yenile-durma.test.mjs'}
assert _yollar == _beklenen, 'MM-1 farkının yolları değişmiş: ' + ', '.join(sorted(_yollar ^ _beklenen))

S_MS1 = csat('S-MS-1')
assert S_MS1.startswith('- S-MS-1 (YANITLANDI') and '= A' in S_MS1[:80], 'S-MS-1 yanıtı beklenen biçimde değil'
S_BITIS1 = csat('S-BITIS-1')
S_DKSON1 = csat('S-DKSON-1')
KARAR_MM1 = '\n'.join([S_MS1, dsat('BM-SORU-31'), S_BITIS1, dsat('BM-SORU-28')])
YENILE_D = '\n'.join(dsat(k) for k in ('BM-D4C1', 'BM-D4C2-1', 'BM-D4C3-1'))
TUR_D = '\n'.join(dsat(k) for k in ('BM-MSUX-R', 'BM-SON-DUZ-0'))
NET_MM1 = netlestirme(DEVAM + '/son-mm1-istem.txt')
_B = IS2[IS2.find('\n## B'):IS2.find('\n## C')]
BILINEN = '\n'.join(l for l in _B.split('\n') if l.startswith('- [BİLİNEN SINIR — 2.5.3]') and ('Yenile' in l or 'MM-2' in l))
assert BILINEN.count('\n') >= 1, 'Yenile ile ilgili BİLİNEN SINIR satırları bulunamadı'

if O1:
    O1UC = git('rev-parse', 't252-son-o1^{commit}')
    assert subprocess.run(['git', '-C', ANA, 'merge-base', '--is-ancestor', 't252-b2', 't252-son-o1'], capture_output=True).returncode == 0
    assert S_DKSON1.startswith('- S-DKSON-1 (YANITLANDI') and '= A' in S_DKSON1[:200], 'S-DKSON-1 = A değil — O-1 dar kontrole giremez'
    KARAR_O1 = '\n'.join([S_DKSON1, csat('S-DKD2-2'), csat('S-D4A2-1'), csat('S-D4A8-2'), dsat('BM-SORU-4'), dsat('BM-DKSON-R'), dsat('BM-SORU-32')])
    NET_O1 = netlestirme(DEVAM + '/son-o1-istem.txt')
    # 11.12.2026 ~05:00 UTC: iki fark son aday ağacında TEK ağaçta (t252-son-aday = t252-aday-belge + merge --no-ff t252-son-o1 + DEĞİŞİKLİKLER cümlesi); ajan o ağacı koşar.
    SONADAY = git('rev-parse', 't252-son-aday^{commit}')
    for _ata in ('t252-son-mm1', 't252-son-o1', 't252-aday-belge'):
        assert subprocess.run(['git', '-C', ANA, 'merge-base', '--is-ancestor', _ata, 't252-son-aday'], capture_output=True).returncode == 0, _ata + ' son adayda değil'
    _o1_yollar = set(y for y in git('diff', '--name-only', 't252-b2', 't252-son-o1', '--', '.', ':!docs').split('\n') if y)
    assert _o1_yollar == {'server/lib/devir/preflight.mjs', 'test/devir-son-o1-kdv-azalis-252.test.mjs', 'test/kta2-kdv-mahsup-sonrasi-252.test.mjs', 'test/fixtures/son-o1-v251/destekofis.sqlite.gz',
                          'test/fixtures/son-o1-v251/uret.mjs.txt', 'test/fixtures/son-o1-v251/v251.json'}, 'O-1 farkının yolları değişmiş: ' + ', '.join(sorted(_o1_yollar))
    _program = set(y for y in git('diff', '--name-only', 't252-b2', 't252-son-aday', '--', 'server', 'client/assets').split('\n') if y)
    assert _program == {'server/lib/devir/preflight.mjs', 'server/lib/devir/iletiler.mjs', 'server/routes/devir.mjs', 'client/assets/hof-devir.js'}, 'son adayın program farkı beklenenden farklı: ' + ', '.join(sorted(_program))
    S_O1K1 = csat('S-O1K-1')
    AGAC = (f"`git reset --hard t252-son-aday` ve `git log --oneline -1` ile doğrula ({SONADAY[:9]} — SON ADAY: t252-aday-belge (MM-1 + sürüm belgeleri: sürüm numarası 2.5.2, CHANGELOG, "
            "DEĞİŞİKLİKLER, kılavuz HTML / PDF) + `git merge --no-ff t252-son-o1` (çakışmasız) + DEĞİŞİKLİKLER cümlesi; t252-b2'ye göre program farkı YALNIZ MM-1'in dört dosyası ve O-1'in "
            "`server/lib/devir/preflight.mjs`'i)")
    KAPSAM_O1 = (f"\nO-1 FARKI (S-DKSON-1 = A): `git diff t252-b2..t252-son-o1 -- . ':!docs'` (uç {O1UC[:9]}; aynı tabandan ayrı ajan; `server/lib/devir/preflight.mjs` — devir ön denetiminin "
                 "'mahsuptan sonra değişen KDV ayı' ölçüsü ve iletisi; yeni bir birim test dosyası + 2.5.1'in gerçek koduyla üretilmiş fikstür; beklentisi değişen bir birim test). İKİSİ BİRLİKTE: "
                 "ana oturum iki farkı yukarıdaki SON ADAY ağacında birleştirdi; programı o ağaçtan koş ve birleşik davranışı da dene (aşağıda (o)).")
    BLOK_O1 = f"""
O-1 — KULLANICI KARARLARI (AYNEN):
{KARAR_O1}
O-1 — BAŞ MİMAR NETLEŞTİRMESİ (düzeltme turunun görev metnindeki bölüm AYNEN — DEĞERLENDİR: karar metnine uyuyor mu; uymuyorsa ya da iki okuma çıkıyorsa 'KULLANICIYA SORULMALI'):
{NET_O1}
(n) O-1 — AZALAN KDV: mahsuptan sonra İndirilecek KDV'si AZALAN devredilen yıl ayı devri durduruyor mu (S-DKD2-2 = A'nın 'değişen ay' kuralı — artış zaten duruyordu); ölçü: karşılanmamış azalış; dört yön (artış / azalış × İndirilecek / Hesaplanan), aynı ayda artış + azalış, iki ay, 0,01 TL eşik, satış / alış iadesinin KDV'si, mahsup fişi silinip yeniden oluşturulmuş ay, Aralık kilitli (Dönem Kilidi), önceki yılın ayı UYARIR (S-D4A8-2 = B + C — 1 Ocak / 31 Aralık sınırı, iki TZ), devirden önce yeni yılın Ocak mahsubu yapılmış dosya; adımlar izlenince (Geri Al → yeniden mahsup → devir) yeni yılın 191 / 360 açılışları ve ilk mahsubun ödenecek KDV'si DEVİRSİZ eşle (aynı veri, Dönem Kilidi 31.12) AYNI mı — sayılarla, kendin hesapla (kâhin bağımsızlığı: beklenen sayıyı programın kodundan TÜRETME); 'devri durduran' olmayan bir azalış (bir sonraki mahsupta düşülmüş) yanlışlıkla durduruyor mu; ileti DEVİR NEDEN DURDU'nun dört alanıyla, 'azaldı' / 'arttı' yönü doğru; Devir Raporu'nda da; KDV Özeti / KDV Mahsup Fişi sayıları değişmedi mi (fark yalnız ön denetimde olmalı).
(o) MM-1 × O-1: Devri Yenile oturumunda Aralık'ın KDV'sini AZALTAN düzeltme (ör. Aralık alışını silmek) → Bitir O-1 nedeniyle durur → oturum AÇIK (MM-1) → oturumda Geri Al + yeniden mahsup → Bitir → yenileme tamam; yeni yılın 191 / 360 açılışları devirsiz eşle aynı; ileti Yenile bağlamında (son adım 'Düzeltme oturumunda Bitir'e yeniden basın'); 001 ve 002.
(p) BAŞ MİMAR KUŞKUSU (ana oturum, 11.12.2026 — yalnız saf işlevde görüldü, GERÇEK PROGRAMDA DOĞRULANMADI; DEĞERLENDİR, gerçek programda zorla üret): O-1'in karşılanmamış azalış ölçüsü, devir kesiminden (K) SONRAKİ ayların mahsuplarındaki artı farkı (o ayın bugünkü İndirilecek KDV'si fişteki İndirilecek'ten büyükse) 'önceki ayların azalışını bu mahsup düştü' diye sayıyor; ama aynı artı fark o ayın KENDİ mahsubundan sonra girilmiş bir alıştan da doğar. Senaryo: Aralık ve Ocak mahsupları yapılmış; SONRA Aralık'a ait bir alış silinir ya da iptal edilir (İndirilecek Y azalır) VE Ocak mahsubundan sonra Ocak'a geç alış girilir (İndirilecek X artar). Saf işlevde X ≥ Y iken devir DURMUYOR (azalış gizleniyor), X < Y iken duruyor ama ileti Y − X diyor (gerçek azalış Y). Değerlendir: gerçek programda (001, iki TZ) devir durmuyor mu; devir yapılırsa yeni yılın 191 / 360 açılışları ve Ocak'ın yeniden mahsubu DEVİRSİZ eşle (aynı veri, Dönem Kilidi 31.12) AYNI mı — sayılarla, kendin hesapla; fark varsa BİTİŞ ÇİZGİSİ ölçüsüyle sınıfla (seyrekliği de yaz: K'den sonraki ayın mahsubu devirden önce yapılmış ve iki değişiklik o mahsuptan sonra girilmiş olmalı) ve en küçük düzeltme önerisini yaz (veri tabanı göçü gerektiriyorsa söyle); t252-b2'de durum (orada azalış hiç durdurmuyordu — önceden var mı).
(K4) O-1, görev metninin dosya sınırı DIŞINDA `test/kta2-kdv-mahsup-sonrasi-252.test.mjs`'in beklentisini değiştirdi (eski iddia 'İndirilecek azaldı → devir durmaz' S-DKSON-1 = A'nın tersiydi; yeni iddialar: azalış satırı İndirilecek 4.000, S4 taşımasında kalan azalışla 5.500, karşılanmış azalışta satır yok): KABUL (karar gereği; ana oturum üç sayıyı elle hesapladı). Değerlendir: beklenti karar gereğinden gevşek ya da yanlış mı; ders 59 — bu veri yanlış yolları ayırt ediyor mu.
AÇIK SORU (kullanıcıda, ders 43 — BULGU SAYMA; yalnız programın bugünkü davranışını doğrula ve seçeneklerin sayılarını yaz):
{S_O1K1}"""
else:
    AGAC = f"`git reset --hard t252-son-mm1` ve `git log --oneline -1` ile doğrula ({MM1[:9]})"
    KAPSAM_O1 = ("\nO-1 (Aralık KDV'sinin mahsuptan sonra AZALMASI — S-DKSON-1) bu turda KODLANMADI: kullanıcının yanıtı (ders 43) bekleniyor; ona dokunan bulgu arama, "
                 "yalnız MM-1 farkının ön denetim iletilerini nasıl taşıdığına bak.")
    BLOK_O1 = f"""
AÇIK SORU (BULGU SAYMA — kullanıcıda; MM-1'in bu nedeni nasıl taşıdığına bakman yeter):
{S_DKSON1}"""

KILAVUZ_YER = ("eklenen madde; son aday ağacında (t252-son-aday) VAR — aday belgeleriyle eklendi" if O1 else "eklenecek madde; bu farkta YOK")
KILAVUZ_O1 = (" O-1 için: aynı kılavuzun yıl sonu devri bölümündeki 'Devir durursa' maddesi ('Mahsuptan Sonra Değişen KDV Ayı Var' derse Mahsup Edilen Aylar'dan Geri Al → yeniden mahsup) "
              "İndirilecek KDV'nin AZALDIĞI durumda da kullanıcıyı doğru yere götürüyor mu (azalış KDV Mahsup Fişi listesinde 'Mahsuptan Sonra Değişti' olarak görünmüyor — kullanıcı hangi ayın "
              "mahsubunu geri alacağını nereden öğreniyor; ekranda deneyerek)." if O1 else "")
AD = 'dk-duz'
GUN = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d')
YASAK = ("düzeltme / inceleme ajanlarının görev metinleri, üreticileri, girdileri, raporları ve tasarım notları (`docs/devir/2.5.2-DEVAM/` altında `son-*`, `ms-ux*`, `birlesik*`, `sur*`, `kc3*`, `ktb*`, "
         "`kta*`, `ktapos*`, `ktaiade*`, `g1*`, `cik*`, `s7b1*`, `d4*`, `d5*`, `kilit*`, `hiz*`, `surdurme*`; `docs/devir/2.5.1-DEVAM/**`), dar kontrollerin görev metinleri ve raporları "
         "(`docs/devir/2.5.2-DEVAM/dk-*` — bu dosya dahil), kanıtları (`docs/kanit/2026-12-*/` — farkta da görünürler, AÇMA; kendi klasörün HARİÇ), ajanların yedek dalları (`claude/ajan-252-*` — "
         "kendi dalın HARİÇ), ana oturumun yeniden koşu ve ölçüm kanıtı (yedek dalı `claude/ajan-252-ana`, `" + SP + "/ana-*`), öbür ajanların klasörleri (`" + SP + "/` altında kendi `" + AD +
         "` klasörün DIŞINDAKİ her şey — `pw-1194`, `yuk-kilit.sh` ve kilitler kullanılır), çalışma ağaçları (`" + ANA + "/.claude/worktrees/**` — kendi ağacın HARİÇ); iş listesinin KAYIT dosyası; "
         "`docs/erp/BILANCO.md`. İş listesinin (`docs/2.5.2-IS-LISTESI.md`) B / C / D satırlarına bir kararı aramak için bakabilirsin. Farktaki TEST dosyalarını (yeni ve değişen testler, "
         "uçtan uca senaryolar) OKURSUN — onlar incelemenin konusu; yorumlarındaki gerekçeyi kanıt sayma, davranışı programda kendin üret.")

DK = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin — 2.5.2 SON ADAYININ TEK DÜZELTME TURUNUN TEK dar kontrolü (kullanıcı kararları S-LIMIT-2 = A: "TEK birleşik düzeltme turu + TEK dar kontrol" ve S-BITIS-1 = A: son aday incelemelerinden sonra EN ÇOK bir düzeltme turu ve onun dar kontrolü; eforun high). Fark: MM-1 — Devri Yenile'de Bitir, takas başlamadan durunca düzeltme oturumu AÇIK kalır, girilen düzeltmeler korunur, iletiler oturumda yapılacakları söyler (S-MS-1 = A); UX-13 — durma ekranında 'Devri Durduran Nedenler' başlığındaki sayı gerçek neden sayısı.{' O-1 — mahsuptan sonra İndirilecek KDV’si azalan Aralık devri durdurur (S-DKSON-1 = A).' if O1 else ''} Yalnız HATA ararsın; ürün / test dosyasına dokunmazsın.

ÖNCE oku: `CLAUDE.md` (anayasa, test kuralı, dersler 1–60, DEVİR NEDEN DURDU, Verimlilik 'ÖZ ELEŞTİRİ'), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (TAMAMI — §3 senin kuralların), `docs/devir/DEVIR-PLANI.md` (plan — Devri Yenile dahil, devrin ne yapması gerektiği). OKUMA (bağımsızlık — prensip §3; yalnız farkı, kararları, planı ve programın kendisini kullan): {YASAK}
KAPSAM (DURMA KURALI — yalnız bu fark ve onun komşuları): depo {ANA}; kendi ağacında {AGAC}; MM-1 FARKI: `git diff t252-b2..t252-son-mm1 -- . ':!docs'` (taban t252-b2 = {B2[:9]} — son aday incelemelerinin (dar kontrol, mali müşavir + UI/UX) gördüğü ağaç; fark: `server/routes/devir.mjs` — Yenile'nin Bitir / durma / Vazgeç / süre kolu ve test kancası, `server/lib/devir/iletiler.mjs` — Yenile durma iletileri, `server/lib/devir/preflight.mjs` — yalnız neden satırının son adımının Yenile karşılığı, `client/assets/hof-devir.js` — durma kartı ve başlık sayısı; yeni iki birim test + bir uçtan uca senaryo; beklentisi değişen dört birim test + bir uçtan uca senaryo).{KAPSAM_O1} Son aday ağacının kendisi AYRI bir TEK dar kontrolden ve mali müşavir + UI/UX incelemesinden geçti — onların kapsamını YENİDEN inceleme; yalnız bu farkı ve onun dokunduğu yolları. ÖNEMLİ: bu ağaç güncellemeyle BÜTÜN müşterilere gider; Devri Yenile 2.5.2'de ilk kez geliyor (müşterilerin hiçbirinde devirli dosya yok) — ama olağan devrin (Yenile olmayan) davranışı ve iletileri değişmemeli.
BİTİŞ ÇİZGİSİ — SINIFLAMA (S-BITIS-1 = A, BM-SORU-28 (2) — etkiye göre): YÜKSEK / ORTA yalnız para / defter / KDV SAYISI yanlışı, veri kaybı / bozulması (oturuma girilen düzeltmelerin kaybı DAHİL — bu farkın konusu), devrin ya da yenilemenin yapılamaması / geri alınamaması, şirketin bakım kipinde ya da 'işlem sürüyor' durumunda ASILI kalması; gerisi (ileti, görünüm, test düzeni, ölçüm nüansı) DÜŞÜK → BİLİNEN SINIR + 2.5.3. Bu dar kontrol yeni bir (2) sınıfı hata bulursa kullanıcıya fren sorusu sorulur — bulguyu sayılarla ve en küçük düzeltme önerisiyle yaz.
KULLANICI KARARLARI VE BAŞ MİMAR KARARLARI (AYNEN — devrin temel kararları):
{TEMEL}
KAPSAM KARARLARI (AYNEN):
{KAPSAM_D1}
MM-1 — KULLANICI KARARLARI VE BİTİŞ ÇİZGİSİ (AYNEN):
{KARAR_MM1}
DEVRİ YENİLE'NİN TASARIM KARARLARI (iş listesi D — AYNEN, sırayla; Yenile'nin oturum, bakım kipi, süre, çakışma ve takas düzeni bunlardan):
{YENILE_D}
BULGU VE DÜZELTME TURUNUN AÇILIŞI (iş listesi D — AYNEN; ajanın görev metni ve raporu VERİLMEZ):
{TUR_D}
MM-1 — BAŞ MİMAR NETLEŞTİRMESİ (düzeltme turunun görev metnindeki bölüm AYNEN — DEĞERLENDİR: S-MS-1'in metnine uyuyor mu; uymuyorsa ya da iki okuma çıkıyorsa 'KULLANICIYA SORULMALI'):
{NET_MM1}
BU TURUN BAŞ MİMAR KARARLARI (ana oturum, 11.12.2026 — DEĞERLENDİR):
(K1) Dosya işlemlerinin TEST kancası (`server/routes/devir.mjs`, yalnız testte etkin `__devirUygulamaTest.kilitli`): silme de etiketle zorla hata verdirilebilir — YALNIZ 'yenile-cikti' etiketinde; öbür etiketlerde ve üretimde davranış aynı. KABUL (çıktı silinemeyen durma yolunu sınamanın tek yolu). Değerlendir: üretim yolunda (kanca kapalıyken) bir fark doğuruyor mu.
(K2) Durmadan sonra iş parçacığının çıktıları silinemezse (ör. dosya başka programda açık) iş 'işlem sürüyor' durumunda ASILI kalmaz: uyarı günlüğe yazılır, oturum yine açılır, sonraki Bitir silmeyi yeniden dener. KABUL (yeni durma kolunun kendi hata yolu; eski kolda klasör silme hatası zaten günlüğe yazılıp geçiliyordu). Değerlendir: silinemeyen çıktı sonraki Bitir'i bozuyor mu (eski çıktı yeni çalışmaya karışır mı, disk denetimi, iki şirket).
(K3) Beklentisi değişen dört birim test ve bir uçtan uca senaryo: durma sonrası 'stopped' → 'oturum' (+ testin sonunda oturum Vazgeç ile kapatılır), takas aşaması iletilerinde 'düzeltmeler aktarılamadı' eki, durma kartının işareti. KABUL (S-MS-1 = A'nın doğrudan sonucu). Değerlendir: beklenti karar gereğinden FAZLA gevşedi mi (eski hâliyle yan yana).
2.5.3'E BIRAKILAN VE BİLİNEN SINIRLAR (iş listesi B — AYNEN; BULGU SAYMA, ama etkisi yazılandan büyükse — para / defter / KDV sayısı, veri, devir — yaz):
{BILINEN}
{BLOK_O1}
{KURALLAR_KULLANICI}
KULLANICI (03.12.2026 ~09:40 UTC, AYNEN): "BİZ ŞUAN 2.5.1 SÜRÜMÜNÜ KULLANIYORUZ"; (04.12.2026 19:04 UTC, AYNEN): "2.5.1 son sürüm" — eski veri denemesi gerekirse 2.5.1'in GERÇEK koduyla (etiket v2.5.1, ayrı kopya, programı çalıştırıp API'sinden girerek) üretilmiş veride yapılır; 2.5.1'de devir yok, girdisi 2.5.1 verisidir.
NE ARA (her biri için raporda bir satır: denendi / denenmedi + betik):
(a) KARAR UYUMU: S-MS-1 = A ve netleştirme ↔ program — takas başlamadan duran HER Bitir'de oturum açık mı: ön denetim, değişmez denetimi, Yenile'nin kendi nedenleri (yeni yıla dokunan kayıt, bağlı kayıt çakışması, taşınan kalem, iki yerde değişen kart, açılış fişinin ters kaydı, mutabakat, şema farkı), disk dolu, yazım reddi, iş parçacığı kesintisi / süre aşımı / çöküşü, beklenmeyen hata; hangi durmalar hâlâ oturumu KAPATIYOR ve bu netleştirme 2'ye uyuyor mu; oturumda giderilemeyen nedende (ör. açılış fişinin ters kaydı yeni yılda) açık kalan oturum kullanıcıyı çıkmaza sokuyor mu (ileti Vazgeç'i söylüyor mu, Vazgeç çalışıyor mu).
(b) DÜZELTMELER GERÇEKTEN DURUYOR MU (VERİ): durmadan sonra oturuma girilen kayıtlar oturumda aynen mi (sayılarla — oturum adresinden okuyarak); iş parçacığı oturum dosyasını yazıyor / değiştiriyor mu (özet karşılaştırması; WAL); Bitir'in başında silinen dosyalar YALNIZ iş parçacığının çıktıları mı (oturumun tabanı ve oturum dosyası, -wal / -shm eşleri, başka yardımcı dosya — çalışma klasörünün durma öncesi / sonrası dosya listesi); ikinci Bitir'in sonucu, aynı düzeltmenin TEK Bitir'le (durmasız) uygulanmasıyla AYNI mı — yeni yılın açılışları (cari, 120 / 320, 191 / 391 / 360, kasa / banka, stok), arşiv, Devir Raporu — sayılarla, iki TZ, 001 (yeniden başlatmalı takas) ve 002.
(c) DURUM, KİLİT VE BAKIM KİPİ (ASILI KALMA): 'oturum' → 'running' → 'oturum' döngüsü; üst üste iki / üç durma; durmadan sonra Vazgeç, süre aşımı (oturum süresi her durmada tam süreyle mi yeniden başlıyor; süre aşımında bakım kipi ve tek devir işlemi kilidi bırakılıyor mu), program yeniden başlatma (durmadan sonra açık oturum + yeniden başlatma — günlük dosyası, çalışma klasörü, bakım kipi; netleştirme 6: bugünkü davranış değişmemeli); iki sekme / iki kullanıcı aynı anda Bitir (ikinci istek reddediliyor mu), Bitir sürerken oturuma yazma (ret), durmadan sonra açık oturumdayken Devri Geri Al / yeni devir / yedekten geri yükleme / şirket silme / Şirket Verisini Sıfırla reddediliyor mu; hata kolunda (catch içinde) bir istisna işi 'running'de ya da şirketi bakımda bırakabilir mi (finally kolu — `st.reopened`).
(d) TAKAS AŞAMASI (netleştirme 2): takas başladıktan sonra duran Bitir bugünkü güvenli geri dönüşle kapanıyor mu (önceki çift; canlı ve arşiv bayt bayt aynı); iletisi dürüst mü; 'takas başladı' işaretinin konduğu an doğru mu — iş parçacığı bitti ama takasın ilk dosya adımından ÖNCE duran yol (ör. 001'de bekleyen başka hazırlık, disk denetimi) oturumu gereksiz yere kapatıp düzeltmeleri kaybettiriyor mu (veri kaybı sınıfı — sayılarla göster).
(e) İLETİLER (DEVİR NEDEN DURDU — dört alan; CLAUDE.md): Yenile durma iletilerinde devrin cümleleri ('devir başlatılmadı', 'Ön İzleme'yi yeniden başlatın', 'devri yeniden onaylayın', tek başına 'Verileriniz değişmedi') YOK mu — ön denetimin BÜTÜN neden üreticileri `git grep` ile (ders 10): RESTART'tan başka 'Ön İzleme' / 'Yıl Sonu Devri'ne dön' adımı kalan neden var mı ve Yenile bağlamında kullanıcıyı yanlış ekrana mı gönderiyor; 'Nereye' hedefleri oturumdayken gerçekten açılıyor mu (şirket bakımdayken canlı şirkete giden bağlantı ne gösteriyor); olağan devrin iletileri DEĞİŞMEDİ mi (t252-b2 ile yan yana, bütün kodlar); iç kod / İngilizce / ISO tarih yok; yeni cümleler ileti denetiminden (`iletiDenetimi`) geçiyor mu; birden çok neden birlikte.
(f) UX-13 VE EKRAN: başlık sayısı = gerçek neden sayısı = özet metnindeki sayı — Yenile durma kartında, olağan devrin durma ekranında, Ön İzleme'nin neden listesinde ve aynı bileşeni kullanan HER ekranda (Devri Geri Al nedenleri dahil — `git grep`); 'özet' sayılan öğe gerçek bir nedeni GİZLİYOR mu (özet koduyla gelen gerçek neden var mı); 'Devri Yenileme Durdu' kartı yalnız bir durmadan sonra mı görünüyor (durmasız açık oturumda — ör. yeniden başlatmadan sonra — 'nedenler' dolu gelebilir mi); 'Düzeltme Oturumuna Dön' 'Düzeltme Oturumuna Git' ile aynı yere ve aynı görünüşte mi (ders 57 — hesaplanmış stil; masaüstü + 390 px); ekran görüntüsüne BAK.
(g) TESTLER: yeni testler eski kodda (t252-b2) BEKLENEN NEDENLE kırmızı mı (ders 7, 38 — yalnız 'işlev yok' kırmızısı yetmez; eski kopyaya yalnız yeni test girer, ders 51); değişen dört test ve bir uçtan uca senaryonun beklentisi GEVŞEDİ mi (K3); ders 59 — kabul testlerinin verisi yanlış yolları AYIRT EDİYOR mu ('hangi yanlış kod bu testi geçerdi?' — kendin yanıtla, geçeni sayılarla yaz); test kancası (K1) üretim yolunu etkiliyor mu; dosya adları (ders 33); Windows (ders 48 — silme / kilitli dosya yolu: hangi kısım yalnız Linux'ta sınanmış).
(h) PARA / DEFTER: farkın para hesabına dokunmadığını doğrula — durma + oturumda düzeltme + ikinci Bitir sonrası yeni yılın bakiyeleri, aynı düzeltmenin TEK Bitir'le uygulanmasıyla AYNI ((b) ile birlikte); KDV Özeti / KDV Mahsup Fişi, Ana Defter ve Cari Mizanı sayıları yenilemeden sonra iki yolda aynı.
(i) KOMŞULAR (ders 10, 60): değişen yardımcıları (Yenile'nin durma kolu, çıktı silme, oturumun yeniden açılması, iletilerin Yenile karşılığı, durma kartı, başlık sayısı) kullanan HER çağıran `git grep` ile; para çekirdeğine dokunmuyorsa mutabakat testleri ana oturumun tam kapısında koşulur — sen yalnız bir kuşkunu sınayan tek dosyayı koş.
(j) ESKİ VERİ / İKİ ŞİRKET: 2.5.1'in gerçek koduyla üretilmiş dosyada devir → Yenile → durma → oturum açık → düzelt → Bitir (gerekiyorsa); iki şirket (biri Yenile oturumundayken öbüründe olağan işlem ve devir — tek devir işlemi kilidi); yedekten geri yükleme açık oturumda.
(k) KILAVUZ (ana oturumun önerisi — birleşimde `docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.html`'in Devri Yenile bölümüne, 'Yeni yılda bir tahsilat ya da ödeme …' maddesinin altına {KILAVUZ_YER}; DEĞERLENDİR: programın davranışıyla birebir uyuyor mu — takas aşamasında duran Bitir dahil —, kullanıcıyı yanlış yönlendiren ya da eksik söz var mı; ekran adları ekrandakiyle aynı mı): «Bitir'e bastığınızda yenileme durursa nedenleri ve ne yapmanız gerektiği ekranda yazar. Ekranda <b>Devri Yenileme Durdu</b> kartı varsa düzeltme oturumunuz açıktır ve girdiğiniz düzeltmeler durur: <b>Düzeltme Oturumuna Dön</b> ile oturuma girin, nedenleri giderin ve <b>Bitir</b>'e yeniden basın. Vazgeçmek isterseniz <b>Vazgeç</b>'e basın; şirketin verisi ve arşiv değişmez.» Kılavuzun aynı bölümündeki öbür maddeler (Vazgeç, oturum süresi, ilk şirket (001), bağlı tahsilat / ödeme) bu farktan sonra hâlâ doğru mu.{KILAVUZ_O1}
NE ARA (genel): prensip §3 listesi — iki kişi aynı anda, yarıda kesilme (Bitir'in ortasında süreç ölür — durma öncesi / sonrası), eski sürümden gelen veri, sıra değiştir, sil + aynı adla yeniden aç.
YÖNTEM: prensip §3 — her bulgu GERÇEK programda betikle zorla üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; gerçek dış servis YOK), çıktıda sayı; eski kod AYRI kopyada DİSKTE (`git worktree add --detach {SP}/{AD}/eski t252-b2` → `ln -s {ANA}/node_modules {SP}/{AD}/eski/node_modules`; 2.5.1 için aynı düzenle `{SP}/{AD}/v251` (etiket v2.5.1) — en çok iki eski kopyayı aynı anda tut, biri bitince `git worktree remove` zorlamasız; ders 23, 54; `git archive` KULLANMA — etiketler görünmez); test geçici dosyaları `TMPDIR={SP}/{AD}/tmp`; not defterin BENZERSİZ: `{SP}/{AD}/` (ders 25). BELLEK GRUBU (iş listesi D BM-ORTAM-OOM / -2): ana oturumun ve bütün ajanların süreçleri TEK bellek grubunu paylaşır (~13,7 GB) ve `/dev/shm` bu sınıra sayılır — `/dev/shm` KULLANILMAZ; ağır koşudan önce `free -g` ve `cat /proc/loadavg` okunur, kullanılabilir bellek 2 GB'ın altında ya da yük 4'ün üstündeyse ağır koşu BAŞLATILMAZ (tek seferlik bekle); öldürülen koşu ('Killed', sinyal 9) BELİRSİZ sayılır, yeniden koşulur (ders 2). Koşular `bash {SP}/yuk-kilit.sh timeout -k 5 <sn> <komut>` (ölçüm kilidini paylaşılan alır; çıkış 75 = bir ölçüm sürdü, sonra yeniden koş); 30 dakikayı aşacak koşu ≤ 30 dk'lık parçalara bölünür (kullanıcı 02.12, AYNEN: "kapsayıcı kopmasına önlem olarak sen ve ajanlar 30 dakikayı geçecek testleri bölerek yapın"). `npm ci` YOK; tarayıcı `PLAYWRIGHT_BROWSERS_PATH={SP}/pw-1194`; ekran denemesinde tarayıcının saati sunucunun sahte saatiyle aynı güne alınır (ders 14). Tam `npm test` YOK. ANA OTURUMUN / CI'NİN KOŞULARI (kullanıcı 10.12.2026 ~16:29 UTC, AYNEN: "2 saattir ajan neyin kök nedenini arıyor bulamadı"; CLAUDE.md ÖZ ELEŞTİRİ (3)): farkın yeni ve değişen testleri (iki TZ, eski kod kırmızısı, mutantlar), tam `npm test`, iki TZ komşu taraması, ci.yml'nin ve CI dışı listenin uçtan uca senaryoları, kâhin koşucuları, 100 bin satırlık hız ölçümü, d3 gerçek veri ve ekran yürüyüşü ana oturumda ve CI'de koşuluyor ya da koşulacak — bunları toptan YENİDEN KOŞMA; yalnız bir kuşkuyu sınayan ya da bir bulguyu zorla üreten DAR betik / tek senaryo / tek test dosyası koş (bulgunun eski kodda durumu için de yalnız o betik). Zamanını farkı okumaya, `git grep` komşu taramasına ve bulguyu üretmeye ayır. HEDEF SÜRE ~2 saat (bitiş çizgisi — kullanıcı 10.12.2026, AYNEN: "bu sürüm hiç bitmeyecekmiş gibi gelmeye başladı"): 3 saati aşma; yetişmeyen maddeleri DENENMEYEN'e nedeniyle yaz. `pkill` / `killall` / joker `rm` YOK; yalnız kendi tam yolun silinir (ders 36). GIT_DIR / GIT_WORK_TREE VERME (ders 54). Disk 5 GB'ın altına düşmez.
KESİNTİYE KARŞI (kullanıcı 02.12.2026, AYNEN: "ortam kopmasına karşı çalışacak ajanlar iş bitince hep yüklesin"; 03.12.2026, AYNEN: "oertam kopması tam bir baş belası, bu yüzden ajanların biten işleri hemen kaydetmesi çok önemli değil mi"): kapsayıcı DİSKİYLE birlikte yenilenebilir. Rapor taslağın `{DEVAM}/{AD}-rapor.md`, betiklerin ve ham çıktıların `docs/kanit/{GUN}/{AD}/` altında; HER bölüm / bulgu biter bitmez yalnız bu yolları commit et (`git add <yol>`; `-A` / `-u` / `commit -a` YOK — ders 44) ve kendi yedek dalına gönder: `git push origin HEAD:refs/heads/claude/ajan-252-{AD}` (ağ hatasında 2 / 4 / 8 / 16 sn bekleyip en çok 4 kez; zorlama YOK). Programın ve testlerin dosyalarına commit YOK; çalışma dalına, master'a ve etiketlere PUSH YOK. Taslakta 'SÜREN KOŞU' satırı (koşu adı, başlangıç saati, çıktı yolu) koşu başlarken yazılır, bitince sonuçla değiştirilir. Kendi arka plan işin sürerken rapor vermeden BİTİRME. Commit iletisi sonunda TAM olarak şu iki satır (model adı HİÇBİR yerde yazılmaz):
  Co-Authored-By: Claude <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og
RAPOR (son iletin; aynı zamanda `{DEVAM}/{AD}-rapor.md`): EN BAŞTA üç cümlelik sonuç; her bulgu için sınıf (YÜKSEK / ORTA / DÜŞÜK — yukarıdaki BİTİŞ ÇİZGİSİ ölçüsüyle), dosya:satır, betik yolu + çıktı (sayılarla), kök neden, eski kodda durum (GERİLEME mi, önceden var mı — t252-b2), en küçük düzeltme önerisi; para / kapama / defter kuralı gerekiyorsa 'KULLANICIYA SORULMALI' (iki seçenek + öneri + sayılar; uç durumsa 'Uç durum böyle kalsın (BİLİNEN SINIR)'); NE ARA maddelerinin her biri için bir satır (denendi / denenmedi + betik); BAŞ MİMAR NETLEŞTİRMESİ ve K1–K3 için değerlendirme (uyuyor / uymuyor + neden); sonra DOĞRULANMADI ve DENENMEYEN; 'SONRAKİ SÜRÜME' (programı / kullanıcıyı etkilemeyenler — 20.11 kuralı). Bulgu yoksa açıkça 'YÜKSEK / ORTA YOK'. Okuduğun dosyaların listesi (bağımsızlık denetimi için). Yedek dalının son commit'i (`git ls-remote origin claude/ajan-252-{AD}`).
"""

if __name__ == '__main__':
    yol = ('/tmp/claude-0/s/464153500745/scratchpad/dk-duz-istem-ONIZLEME.txt' if DENEME else ANA + '/' + DEVAM + '/dk-duz-istem.txt')
    open(yol, 'w', encoding='utf-8').write(DK)
    print('yazıldı', yol, len(DK), 'O1:', O1, 'satır:', DK.count('\n'))
