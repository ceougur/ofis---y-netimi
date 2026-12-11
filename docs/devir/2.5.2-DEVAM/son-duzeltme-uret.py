#!/usr/bin/env python3
# 2.5.2 SON ADAYIN TEK DÜZELTME TURU — MM-1 + UX-13 (S-MS-1'in sonucuyla); O-1 YALNIZ S-DKSON-1 kullanıcıca yanıtlandıysa (ders 43; BM-DKD2-1 düzeni).
# S-BITIS-1 = A (3): son aday incelemelerinden sonra EN ÇOK BİR düzeltme turu + TEK dar kontrol. Kararlar ve bulgular iş listesinden / rapordan AYNEN çekilir.
# Ana oturum. Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/son-duzeltme-uret.py   (DENEME=1: yanıt beklenirken önizleme — çıktı scratchpad'e, ajana VERİLMEZ)
import os
import subprocess
ANA = '/home/user/ofis---y-netimi'
exec(open(ANA + '/docs/devir/2.5.2-DEVAM/ortak.py', encoding='utf-8').read())  # SP, DEVAM, hazirlik, kurallar, rapor, KURALLAR_KULLANICI

DENEME = os.environ.get('DENEME') == '1'


def _git(*a):
    r = subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True)
    assert r.returncode == 0, ('git', a, r.stderr)
    return r.stdout


def oku(yol):
    return open(ANA + '/' + yol, encoding='utf-8').read()


def tek(bas, metin, basta=True):
    s = [l for l in metin.split('\n') if (l.startswith(bas) if basta else bas in l)]
    assert len(s) == 1, f'{bas!r}: {len(s)} satır'
    return s[0]


def bolum(baslik, metin, bitis='## '):
    t = metin.split('\n')
    b = [i for i, l in enumerate(t) if l.startswith(baslik)]
    assert len(b) == 1, baslik
    son = next(j for j in range(b[0] + 1, len(t)) if t[j].startswith(bitis))
    return '\n'.join(t[b[0]:son]).strip()


AD = 'son-mm1'
TABAN = 't252-b2'
UC = _git('rev-parse', '--short=9', TABAN + '^{commit}').strip()
assert UC == '04fa11d18', UC
TABAN_NE = ("son aday tabanı: birleşik ağaç 7244baf60 (7. adım + birleşik düzeltme turu K + D) + KC-39 kâhin bakımı + koşucu eşlemesi + yapım listesi; "
            "program kodu birleşik ağaçla AYNI — iş listesi D BM-B2-SURUCU / BM-B2-MUT2")
MSUX_UC = 'd72260eee'  # MS/UX son aday ajanının yedek dalı ucu (claude/ajan-252-ms-ux-son)
MSUX = _git('show', MSUX_UC + ':docs/devir/2.5.2-DEVAM/ms-ux-son-rapor.md')

IS = oku('docs/2.5.2-IS-LISTESI.md')
CLAUDE = oku('CLAUDE.md')
D_BOL = IS.split('\n## D. KARARLAR', 1)[1]


def dsat(kod):
    s = [l for l in D_BOL.split('\n') if l.startswith('- ') and ' — ' in l and l.split(' — ', 1)[1].startswith(kod + ' (')]
    assert len(s) == 1, (kod, len(s))
    return s[0]


S_MS1 = tek('- S-MS-1 (', IS)
S_DKSON1 = tek('- S-DKSON-1 (', IS)
if not DENEME:
    assert 'YANITLANDI' in S_MS1.split('—')[0] or S_MS1.startswith('- S-MS-1 (YANITLANDI'), 'S-MS-1 henüz yanıtlanmadı (ya da 5 dk yetkisi kayda geçmedi)'
    assert '= A' in S_MS1[:200], 'S-MS-1 yanıtı A değil — üreticiyi uyarla (B: yalnız ileti)'
O1 = S_DKSON1.startswith('- S-DKSON-1 (YANITLANDI')
if O1:
    assert '= A' in S_DKSON1[:200], 'S-DKSON-1 yanıtı A değil — üreticiyi uyarla'

SATIR = tek('25. Son aday denetimleri', IS)
BITIS = dsat('BM-SORU-28')
S_DKD2_2 = tek('- S-DKD2-2 (', IS)
NEDEN_DURDU = tek('- DEVİR NEDEN DURDU', CLAUDE)
MSUXR = dsat('BM-MSUX-R')
MM1 = bolum('### MM-1', MSUX, bitis='### MM-2')
UX13 = tek('- UX-13', MSUX)
SMS1_RAPOR = bolum('### S-MS-1', MSUX)
for ad, deger in [('SATIR', SATIR), ('BITIS', BITIS), ('S_DKD2_2', S_DKD2_2), ('NEDEN_DURDU', NEDEN_DURDU), ('MSUXR', MSUXR), ('MM1', MM1), ('UX13', UX13)]:
    assert '[doldurulacak]' not in deger, ad

baslik = 'MM-1 + UX-13' + (' + O-1' if O1 else '')
s = f"""# 2.5.2 SON ADAYIN TEK DÜZELTME TURU — {baslik} (ajan '{AD}'; yedek dalı claude/ajan-252-{AD})

Sen DestekOfis 2.5.2'nin son aday düzeltme ajanısın. Görevin: Devri Yenile'de Bitir takas başlamadan durunca oturuma girilen düzeltmelerin atılmasını ve yanıltıcı iletiyi kullanıcı kararına (S-MS-1) göre düzeltmek; durma ekranındaki neden sayısını (UX-13) düzeltmek{'; Aralık KDV mahsubundan sonra AZALAN KDV''nin devri durdurmaması (O-1) kullanıcı kararına (S-DKSON-1) göre' if O1 else ''}. Bu tur 2.5.2'nin SON kod turudur (S-BITIS-1 = A): kapsam dışı hiçbir şeyi düzeltme — gördüğün her şeyi raporun 'SONRAKİ SÜRÜME (2.5.3)' bölümüne yaz.

{hazirlik(kod=True, taban=TABAN, taban_ne=TABAN_NE)}
3. Sonra oku: aşağıdaki MM-1 bölümü (AYNEN) ve ana oturumun yeniden üretim testi `{SP}/ana-yedek/yedek-ana/d2/b2/mm1-yeniden.test.mjs` (programın kendi d4c2 / d4c3 fikstür verisiyle; iki TZ kanıtı aynı klasörde `mm1-kanit/`) — kalıcı testine temel alabilirsin; o dosyanın tek kırmızısı iddia satırındaki eksik noktadır (gözlenen 'Verileriniz değişmedi.').

## SATIRIN (iş listesi A, AYNEN)
{SATIR}

## KULLANICI KARARLARI (iş listesi C / D ve CLAUDE.md, AYNEN)
{BITIS}

{S_MS1}

{S_DKD2_2}

{NEDEN_DURDU}

## BULGU (iş listesi D, AYNEN — ana oturum yeniden üretti)
{MSUXR}

## MS/UX SON ADAY RAPORUNDAN (AYNEN; yedek dalı ucu {MSUX_UC})
{MM1}

{UX13}

{SMS1_RAPOR}
"""

if O1:
    s += f"""
## O-1 (kullanıcı kararı + bulgu, AYNEN)
{S_DKSON1}

{dsat('BM-DKSON-R')}

Ana oturumun O-1 yeniden üretim betiği ve çıktıları: `{SP}/ana-yedek/yedek-ana/d2/dkson/` (kos-o1.sh, o1-*.json).
"""

s += f"""
## BAŞ MİMAR NETLEŞTİRMESİ (bu tur; kullanıcıya gösterilir, değiştirebilir — uygulanacak tasarım bu)
1. 'TAKAS BAŞLAMADAN' = Yenile iş parçacığının (devir-worker, runRenewWorker) koşusu sırasında duran HER Bitir: ön denetim ('on-denetim'), değişmez ('degismez'), Yenile'nin kendi veri nedenleri (RENEW_STOP: k-sonrasi, cakisma, tasinan-kalem, iki-yerde, fis-ters, mutabakat, sema-farki), iş parçacığı kesintisi / süre aşımı ve diğer iş parçacığı hataları. Bu durumlarda: oturumun çalışma klasörü SİLİNMEZ; oturum dosyası (yenile-kaynak.sqlite) Bitir'den önceki hâliyle AYNI kalır (özetle kanıtla; iş parçacığı onu yazıyorsa DUR, raporda 'BAŞ MİMAR KARARI GEREKİYOR'); iş ve arşiv satırının Yenile durumu oturumun ilk açılışından sonraki hâline döner ('oturum'); oturum süresi TAM süreyle yeniden başlar; bakım kipi ve 'devirIsi' kilidi oturumun ilk açılışındaki gibi SÜRER; nedenler işin üstünde kalır (durma ekranı okur).
2. TAKAS AŞAMASINDA (renewSwap / renewSwapRoot; st.swapped yok ya da kısmi) duran Bitir: bugünkü güvenli geri dönüş (önceki çift, oturum kapanır) AYNEN — yalnız ileti dürüst olur: oturumdaki düzeltmelerin yeni yıla AKTARILAMADIĞI, canlı veri ve arşivin değişmediği, düzeltmelerin yeni bir Devri Yenile oturumunda yeniden girilmesi gerektiği açıkça yazılır; 'Verileriniz değişmedi' tek başına YAZILMAZ.
3. İLETİ (DEVİR NEDEN DURDU kuralı; dört alan): Yenile bağlamında ön denetim özeti devrin cümlelerini ('devir başlatılmadı, yedek de alınmadı', 'Ön İzleme'yi yeniden başlatın', 'devri yeniden onaylayın') KULLANMAZ; Yenile'ye özgü özet: Ne Oldu — devri yenileme ön denetimde durdu, n neden (her biri aşağıda); Neden Duruyor — nedenler giderilmeden yeniden üretilen yıl yanlış kurulur; canlı veriniz ve arşiv değişmedi; düzeltme oturumunuz açık, girdiğiniz düzeltmeler duruyor; Ne Yapmalı — Düzeltme Oturumuna Dön, aşağıdaki her nedeni oturumda giderin, Bitir'e yeniden basın; Nereye — Yönetim › Yıl Sonu Devri › Düzeltme Oturumuna Dön. Her nedenin kendi 'Ne Yapmalı'sındaki Ön İzleme / Yıl Sonu Devri'ne dönme adımı Yenile bağlamında 'Düzeltme oturumunda Bitir'e yeniden basın' olur; nedenin geri kalanı (ne oldu, ay, tutar, nereye) AYNEN. (Ana oturumun okuması: nedenlerin bu son adımı `server/lib/devir/preflight.mjs`'teki RESTART sabitinden — 'Yıl Sonu Devri'ne dönüp Ön İzleme'yi yeniden başlatın' — geliyor; Yenile bağlamında YALNIZ bu adımın metni bağlama göre seçilir, ön denetimin koşulları / kodları / sayıları DEĞİŞMEZ; metni sonradan dize değiştirerek düzeltme — kırılgan.) Olağan devrin (Yenile olmayan) iletileri DEĞİŞMEZ. Değişmez / RENEW_STOP / kesinti iletilerinde de oturumun açık kaldığı ve düzeltmelerin durduğu yazılır (o iletiler bugün 'oturum kapandı' diyorsa düzelt).
4. UX-13: 'Devri Durduran Nedenler' başlığındaki sayı GERÇEK neden sayısıdır (özet satırı sayılmaz) ve özet metnindeki sayıya EŞİTTİR — olağan devrin durma ekranı aynı bileşeni ya da aynı veri biçimini kullanıyorsa orada da aynı kural (taban davranışını iki ekranda ölç, raporla).
5. EKRAN: durma ekranında oturum açıksa 'Düzeltme Oturumuna Dön' düğmesi (bugünkü 'Düzeltme Oturumuna Git' ile aynı yere götürür; aynı görünüm — ders 57, ekran görüntüsü masaüstü + 390 px); Vazgeç oturum açık kaldıkça bugünkü yerinden erişilebilir.
6. YENİDEN BAŞLATMA: durmadan sonra oturum açıkken program yeniden başlatılırsa bugünkü 'açık oturum + yeniden başlatma' davranışı AYNEN (değiştirme; test et, sonucu raporla).

## İşler (SIRA: 0 → 1 → 2 → 3 → 4 → 5 → 6 → 7; her madde ayrı commit; biri soru doğurursa diğerleri sürer)
0. İLK İŞ (koddan ÖNCE; tasarım notu `{DEVAM}/{AD}-tasarim.md`; commit + yedek dalı): TABANINDA yeniden üretim, iki TZ (ana oturumun testi) + taban davranışının ölçümü: hangi durma kodları iş parçacığı aşamasında, oturum dosyası iş parçacığında salt okunur mu, bakım kipi / zamanlayıcı / devirIsi / arşiv satırının 'yenile' durumu durmadan sonra ne oluyor, olağan devrin durma ekranında başlık sayısı{'; O-1 için mahsuptan sonra Hesaplanan / İndirilecek × artış / azalış dört yönünün tabandaki ön denetim sonucu' if O1 else ''}.
1. KOD — netleştirme 1, 2, 6.
2. İLETİ — netleştirme 3, 4.
3. EKRAN — netleştirme 5; ekran görüntülerine BAK (ders 57).
"""
if O1:
    s += """3a. O-1 — S-DKSON-1 = A: mahsuptan sonra Aralık (ve devredilen yılın her ayı) KDV'sinin değişimi hangi yönde olursa olsun ön denetimde devri DURDURUR (S-DKD2-2 = A'nın dört alanlı iletisi; azalışta 'azaldı' yazar); dört yönün (Hesaplanan / İndirilecek × artış / azalış) hepsi testte; tabanda azalan kolun DURMADIĞI kırmızıyla görülür. Devir Yenile'de aynı ön denetim aynı kuralla durur (netleştirme 1'le oturum açık kalır).
"""
s += f"""4. TESTLER (kalıcı; iki TZ; tabanda BEKLENEN NEDENLE kırmızı — iletisi okunur; ders 59: beklenen her sayı yanlış yolların her birinde FARKLI):
   (a) MM-1 akışı (001): oturumda geç Aralık alış faturası → Bitir durur → iş 'oturum' → aynı oturum adresi 200, fatura 1 → oturumda Aralık mahsubunu Geri Al → yeniden mahsup → Bitir → done → yeniden başlatma → yeni arşivde 28.12 faturası 1; yeni yılın KDV / 191 / cari açılışları, aynı düzeltmenin devirden ÖNCE girildiği eşin programın KENDİ devriyle ürettiği açılışlarla AYNI (d4c3 kâhin deseni; kod kopyalanmaz).
   (b) 002 şirketinde (a)'nın kısa eşi (durma → oturum açık → düzelt → done).
   (c) Durmadan sonra Vazgeç → canlı ve arşiv özeti Yenile öncesiyle AYNI, çalışma klasörü silinir, bakım kipi kapanır.
   (d) Durmadan sonra süre aşımı → bugünkü 'sure-doldu' kapanışı.
   (e) Üst üste iki durma → oturum yine açık, düzeltmeler duruyor.
   (f) Takas aşamasında kesilen Bitir (mevcut test kancası, ör. takasKes) → oturum kapanır, netleştirme 2'nin dürüst iletisi; canlı / arşiv değişmedi.
   (g) İleti: Yenile durma iletilerinde (neden satırları dahil) 'Ön İzleme', 'devir başlatılmadı' ve tek başına 'Verileriniz değişmedi' geçmez; olağan devrin ön denetim iletisi ve neden satırları değişmedi (mevcut ileti testleri yeşil); bütün yeni cümleler mevcut ileti denetiminden (iletiDenetimi) geçer.
   (h) UX-13: başlık sayısı = özet metnindeki sayı (Yenile; olağan devir de aynı biçimdeyse orada da).
   (i) Durmadan sonra oturum açıkken yeniden başlatma → bugünkü davranış (sonucu raporla).
5. ETKİLENEN MEVCUT TESTLER (dar; iki TZ; listeler `git grep` ile, kanıta): Yenile testleri (`git grep -l -E "devir/yenile|yenileBaslat|Devri Yenile" test`), devir ileti testleri (`git grep -l -E "iletiDenetimi|devirYenileIletisi|devirUygulamaIletisi" test`) ve Yenile / durma ekranına dokunan uçtan uca senaryolar (`git grep -l -E "Devri Yenile|Devri Yenileme Durdu|Devri Durduran Nedenler|Düzeltme Oturumu" test/e2e`). TAM `npm test`, bütün e2e listesi, komşu taraması ve gerçek veri (d3) ANA OTURUMDA (ÖZ ELEŞTİRİ (3)) — sen KOŞMA.
6. MUTASYON (iki TZ; ayrı kopyada, DİSKTE): (m1) durmada çalışma klasörü yine silinirse; (m2) iş 'stopped' kalırsa; (m3) oturum süresi yeniden başlamazsa; (m4) Yenile iletisi devrin cümlesine dönerse; (m5) başlık sayısı özet satırını sayarsa; (m6) takas aşamasındaki durma da oturumu açık bırakırsa{'; (m7) azalan KDV yine durdurmazsa' if O1 else ''} — her biri en az bir testinle ÖLMELİ; ölmeyen = eksik test.
7. HIZ: değişen yol yalnız Yenile Bitir'in durma kolu, durum okuması ve durma ekranı — liste / rapor yolu değişmezse hız ölçümü GEREKMEZ (raporda yaz); değişirse ders 53 (a).

## Kabul
- 4 (a)–(i) iki TZ YEŞİL, tabanda beklenen nedenle KIRMIZI (nedenleri raporda); 6'daki mutantların hepsi ÖLDÜ; 5'teki mevcut testler iki TZ YEŞİL; ekran görüntüleri (durma ekranı + düğme, masaüstü + 390 px) ve komşu stil karşılaştırması.
- `git diff {TABAN} --stat` yalnız DOSYA SINIRI içinde.

## DOSYA SINIRI
- İZİNLİ: `server/routes/devir.mjs` (yalnız Yenile Bitir / iptal / durum kısmı), `server/lib/devir/iletiler.mjs` (yalnız Yenile iletileri, Yenile bağlamındaki yönerge ve neden sayımı{' + O-1 iletisinin azalış cümlesi' if O1 else ''}), `client/assets/hof-devir.js` (durma ekranı, düğme, sayı), `server/lib/devir/preflight.mjs` (YALNIZ neden satırlarının son adımının — RESTART — Yenile bağlamında seçilmesi{' ve O-1 koşulu' if O1 else ''}), yeni test dosyaları ve kendi fikstürün, `{DEVAM}/{AD}-*`, `docs/kanit/<tarih>/{AD}-*`.
- YASAK: {'ön denetimin O-1 dışındaki koşulları, kodları ve sayıları, ' if O1 else 'ön denetimin koşulları, kodları ve sayıları (O-1 ayrı bir kullanıcı sorusunda — S-DKSON-1; azalan KDV ile ilgili hiçbir şeyi değiştirme), '}devir iş parçacığının hesapları (açılışlar, KDV açılışı, takas), kâhin / sürücü (`test/bagimsiz/**`), `.github/**`, `package.json`, `tools/**`, göçler, kılavuz. Gerekiyorsa DUR, raporda 'BAŞ MİMAR KARARI GEREKİYOR'.

{KURALLAR_KULLANICI}

{kurallar(AD, kod=True, taban=TABAN)}

{rapor(kod=True)}
"""

hedef = (os.environ.get('CIKTI') or '/tmp/claude-0/s/464153500745/scratchpad/son-mm1-istem-ONIZLEME.txt') if DENEME else f'{ANA}/{DEVAM}/{AD}-istem.txt'
open(hedef, 'w', encoding='utf-8').write(s)
print(hedef, len(s), 'O1' if O1 else 'O1-yok', 'DENEME' if DENEME else '')
