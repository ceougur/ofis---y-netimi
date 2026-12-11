#!/usr/bin/env python3
# 2.5.2 SON ADAYIN TEK DÜZELTME TURU — İKİNCİ AJAN: O-1 (S-DKSON-1 = A). Ders 43: YALNIZ kullanıcı yanıtından sonra üretilir (yanıt A değilse üretici durur).
# 'son-mm1' (MM-1 + UX-13) ile AYNI tur: ikisi ana oturumda birlikte birleşir, TEK dar kontrolden geçer (BM-MSUX-R (5), BM-SON-DUZ-0).
# Ana oturum. Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/son-o1-uret.py   (DENEME=1: yanıt beklenirken önizleme — çıktı scratchpad'e, ajana VERİLMEZ)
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


AD = 'son-o1'
TABAN = 't252-b2'
UC = _git('rev-parse', '--short=9', TABAN + '^{commit}').strip()
assert UC == '04fa11d18', UC
TABAN_NE = ("son aday tabanı: birleşik ağaç 7244baf60 (7. adım + birleşik düzeltme turu K + D) + KC-39 kâhin bakımı + koşucu eşlemesi + yapım listesi; "
            "program kodu birleşik ağaçla AYNI — iş listesi D BM-B2-SURUCU / BM-B2-MUT2")
DKSON_UC = '334fcc19f'  # tek dar kontrolün yedek dalı ucu (claude/ajan-252-dk-son)
DKSON = _git('show', DKSON_UC + ':docs/devir/2.5.2-DEVAM/dk-son-rapor.md')
BETIK = 'docs/kanit/2026-12-10/dk-son/d-kdv-azalan.mjs'
_git('cat-file', '-e', DKSON_UC + ':' + BETIK)  # betik o commit'te var mı (ders 4)

IS = oku('docs/2.5.2-IS-LISTESI.md')
CLAUDE = oku('CLAUDE.md')
D_BOL = IS.split('\n## D. KARARLAR', 1)[1]


def dsat(kod):
    s = [l for l in D_BOL.split('\n') if l.startswith('- ') and ' — ' in l and l.split(' — ', 1)[1].startswith(kod + ' (')]
    assert len(s) == 1, (kod, len(s))
    return s[0]


S_DKSON1 = tek('- S-DKSON-1 (', IS)
if not DENEME:
    assert S_DKSON1.startswith('- S-DKSON-1 (YANITLANDI'), 'S-DKSON-1 henüz yanıtlanmadı — ders 43: O-1 görev metni yanıttan ÖNCE verilmez'
    assert '= A' in S_DKSON1[:200], 'S-DKSON-1 yanıtı A değil — üreticiyi uyarla (B / C başka iş)'

SATIR = tek('25. Son aday denetimleri', IS)
BITIS = dsat('BM-SORU-28')
S_DKD2_2 = tek('- S-DKD2-2 (', IS)
S_D4A8_2 = tek('- S-D4A8-2 (', IS)
S_D4A2_1 = tek('- S-D4A2-1 (', IS)
SORU4 = dsat('BM-SORU-4')
K4A2 = dsat('BM-K4A-2')
NEDEN_DURDU = tek('- DEVİR NEDEN DURDU', CLAUDE)
DKSONR = dsat('BM-DKSON-R')
SONDUZ0 = dsat('BM-SON-DUZ-0')
O1 = bolum('### (d) — KDV olgusu', DKSON, bitis='### ')
D2 = bolum('### (m) — DEVİR NEDEN DURDU', DKSON, bitis='### ')

s = f"""# 2.5.2 SON ADAYIN TEK DÜZELTME TURU — İKİNCİ AJAN: O-1 (ajan '{AD}'; yedek dalı claude/ajan-252-{AD})

Sen DestekOfis 2.5.2'nin son aday düzeltme ajanlarından birisin. Görevin: devredilen yılın KDV mahsubundan SONRA İndirilecek KDV AZALINCA devrin durmamasını (O-1; devirli dosyada eksik ödenecek KDV, 191'de kapanmayan alacak) kullanıcı kararına (S-DKSON-1 = A) göre düzeltmek. AYNI turda AYRI bir ajan ('son-mm1') Devri Yenile'nin durma akışını, Yenile iletilerini ve ön denetim dosyasındaki neden satırlarının SON adımının Yenile bağlamını değiştiriyor — onun alanına DOKUNMA; ikiniz ana oturumda birlikte birleşir, TEK dar kontrolden geçersiniz. Bu tur 2.5.2'nin SON kod turudur (S-BITIS-1 = A): kapsam dışı hiçbir şeyi düzeltme — gördüğün her şeyi raporun 'SONRAKİ SÜRÜME (2.5.3)' bölümüne yaz.

{hazirlik(kod=True, taban=TABAN, taban_ne=TABAN_NE)}
3. Sonra oku: aşağıdaki dar kontrol bulgusu (O-1, AYNEN), dar kontrolün betiği (`git show {DKSON_UC}:{BETIK}` — dosya senin tabanında YOK, nesne depoda var; kendi kanıt klasörüne kopyala) ve ana oturumun yeniden üretimi `{SP}/ana-yedek/yedek-ana/d2/dkson/` (kos-o1.sh; o1-b2-*.json iki TZ aynı; o1-s7d-UTC.json eski ağaç).

## SATIRIN (iş listesi A, AYNEN)
{SATIR}

## KULLANICI KARARLARI (iş listesi C / D ve CLAUDE.md, AYNEN)
{BITIS}

{S_DKSON1}

{S_DKD2_2}

{S_D4A2_1}

{S_D4A8_2}

{SORU4}

{K4A2}

{NEDEN_DURDU}

## BULGU (iş listesi D, AYNEN — ana oturum yeniden üretti)
{DKSONR}

## DAR KONTROL RAPORUNDAN (AYNEN; yedek dalı ucu {DKSON_UC})
{O1}

{D2}

## AYNI TURDAKİ ÖBÜR AJAN (iş listesi D, AYNEN — alanına dokunma)
{SONDUZ0}

## BAŞ MİMAR NETLEŞTİRMESİ (bu tur; kullanıcıya gösterilir, değiştirebilir — uygulanacak tasarım bu)
1. KURAL (S-DKSON-1 = A; S-DKD2-2 = A'nın eksik kolu — karar metni 'mahsuptan sonra değişmiş ay' diyor, yön ayırmıyor): devredilen yılın (K yılının) mahsuplu ayında mahsuptan sonra KDV'nin HER yöndeki değişimi devri durdurur. Tabanda Hesaplanan artışı / azalışı ve İndirilecek artışı duruyor (İş 0'da ÖLÇ, tabloya yaz — biri durmuyorsa o da bu işin kapsamında); eksik kol İndirilecek AZALIŞI. ÖLÇÜ (programın S4 kuralıyla tutarlı — dar kontrolün 'daha dar' önerisi): K yılının bir ayında mahsuptan sonra oluşan İndirilecek azalışı S4 gereği bir SONRAKİ mahsuba düşer; o sonraki mahsup ancak K'den SONRA (yeni yılda) olabilecekse — yani K'ye kadarki son etkin mahsuptan sonra karşılanmamış azalış ≠ 0 VE azalışın ayından sonra K'ye kadar mahsubu yapılmamış ay YOKSA — devir DURUR.
   - K'ye kadarki bir mahsupta (sonraki ayın mahsubu ya da yeniden yapılmış mahsup) zaten düşülmüş azalış DURDURMAZ (devirli = devirsiz; testle göster).
   - Azalışın ayından sonra K'ye kadar mahsubu yapılmamış ay varsa azalış o mahsupta düşülecektir: o ay zaten 'mahsup yapılmamış' nedeniyle durdurur (S-D4A2-1 = A) — bu ölçü AYRICA durdurmaz (çelişen iki yol önerilmesin).
   - 'Her azalış durdurur' (`input !== inMinor`) KULLANILMAZ: K'den önce karşılanmış azalışta devri yersiz durdurur.
2. SINIF (S-D4A8-2 = B + C, BM-SORU-4; programın bugünkü 'önceki yıl' ayrımıyla aynı): karşılanmamış azalışın kaynağı K yılının ayıysa DURDURUR; önceki yılın ayıysa bugünkü 'önceki yıl' sınıfı gibi UYARIR (durdurmaz). Kaynağa göre ayırmak orantısız karmaşık çıkarsa DUR ve raporda 'BAŞ MİMAR KARARI GEREKİYOR' (iki seçenek + her birinde hangi dosyada ne olur).
3. İLETİ (DEVİR NEDEN DURDU; dört alan): MEVCUT neden kullanılır — aynı neden kodu, aynı dört alan, aynı adım üreticisi; YENİ KOD AÇILMAZ (ileti katalogları, sürücü eşlemesi ve 'her neden üretilir' testleri bu kodları okuyor). Ne Oldu 'azaldı' ve tutarı doğru yazmalı (changeText); Neden Duruyor ve Ne Yapmalı azalış için de DOĞRU olmalı — değilse YALNIZ azalış koluna uygun cümle eklenir. Adımlar YAZILDIĞI GİBİ izlenince devir geçmeli; ikinci bir durdurma çıkarsa ('mahsup yapılmamış' — dar kontrolün D-2'si, BİLİNEN SINIR, DÜZELTME) testte AÇIKÇA iddia edilir ve o da izlenir. Son adım RESTART sabitinden, mevcut iletilerin kullandığı biçimde gelir — DEĞİŞTİRME (Yenile bağlamı son-mm1'in işi). İç kod / İngilizce yok; iletiDenetimi'nden geçer.
4. KDV Mahsup Fişi listesi ('Mahsuptan Sonra Değişti' durumu) ve S4 kuralı DEĞİŞMEZ: devirsiz dosyada S4 doğru çalışıyor; değişiklik YALNIZ devrin ön denetimindeki ölçüde. Ölçünün yanındaki 'vergi listesiyle AYNI ölçü' açıklamasını gerçeğe göre güncelle.
5. DEVRİ YENİLE: aynı ön denetim Yenile'nin Bitir'inde de çalışır. Yenile testinde YALNIZ nedenin varlığını ve 'azaldı' metnini iddia et; oturumun açık / kapalı kalmasını ve son adımın metnini İDDİA ETME (son-mm1 değiştiriyor — birleşince ana oturum ikisini birlikte koşar).
6. SÜRÜCÜ: bağımsız muhasebe sürücüsü bu neden kodlarını okuyor — DOKUNMA; davranış değişikliğinin sürücünün hangi senaryosunu etkileyebileceğini raporda yaz (eşlemeyi ana oturum birleşimde günceller).

## İşler (SIRA: 0 → 1 → 2 → 3 → 4 → 5 → 6; her madde ayrı commit; biri soru doğurursa diğerleri sürer)
0. İLK İŞ (koddan ÖNCE; tasarım notu `{DEVAM}/{AD}-tasarim.md`; commit + yedek dalı) — TABANINDA, iki TZ:
   (a) dar kontrolün betiğiyle yeniden üretim (sayılar dar kontrolle aynı mı);
   (b) DÖRT YÖN tablosu (Hesaplanan / İndirilecek × artış / azalış; her biri için: devir durdu mu, neden kodu, Ocak ödenecek devirli / devirsiz, 191 / 360 açılışı);
   (c) karşılanmış azalış (Kasım alışı Kasım mahsubundan sonra, Aralık mahsubundan ÖNCE iptal);
   (d) önceki yıl ayının azalışı (programın kendi çok yıllı fikstürüyle; yoksa DENENMEYEN);
   (e) eski dosyada devirden ÖNCE K'den sonraki bir ayın (Ocak) mahsubu da yapılmışsa (azalış o mahsupta düşülmüş): devir duruyor mu, devirli = devirsiz mi — ölç ve yaz; devirli ≠ devirsiz ise bu da kapsamda (aynı ölçü ve aynı ileti düzeniyle), ayrı kural gerekiyorsa 'BAŞ MİMAR KARARI GEREKİYOR'.
1. KOD — netleştirme 1, 2, 4.
2. İLETİ — netleştirme 3.
3. TESTLER (kalıcı; iki TZ; tabanda BEKLENEN NEDENLE kırmızı — iletisi okunur; ders 59: beklenen her sayı yanlış yolların her birinde FARKLI; her test için 'hangi yanlış kod bu testi geçerdi?' yanıtı raporda):
   (a) O-1 akışı (dar kontrolün verisi; beklenenler ELLE hesaplandı — program kodundan türetme): TABANDA devir 'tamam', 191 açılışı −60,00, Şubat sonu 360 −280,00 (kırmızı nedeni); YENİDE ön denetim DURUR, ileti 'azaldı' ve 60,00 TL; adımlar YAZILDIĞI GİBİ izlenince (Aralık Geri Al → Aralık yeniden mahsup → Ön İzleme) Aralık ödenecek 100,00 olur, devir tamam; yeni yılda 191 açılışı 0, Ocak ödenecek 40,00, Şubat sonu mizan 191 = 0 ve 360 −340,00 (Kasım 200 + Aralık 100 + Ocak 40). Devirsiz eş: AYNI veriye AYNI adımlar → aynı sayılar (programın kendi devirsiz yolu; kod kopyalanmaz); adımsız devirsiz (S4) yolda da toplam ödenecek 340,00 (Ocak 100). DİKKAT: 'Ocak ödenecek 40' tabanda da 40 — tek başına AYIRT ETMEZ; ayırt edenler durdurma, Aralık 100, 191 ve 360.
   (b) Dört yön tablosu testte: dördü de durdurur (tabanda yalnız İndirilecek azalışı durmuyor).
   (c) Karşılanmış azalış (İş 0 (c)): devir DURMAZ, devirli = devirsiz ('her azalış durdurur' yanlış kodunu yakalar).
   (c2) Azalışın ayından sonra K'ye kadar mahsubu yapılmamış ay (Kasım alışı Kasım mahsubundan sonra iptal, Aralık mahsupsuz): YALNIZ 'mahsup yapılmamış' durdurur, bu ölçü durdurmaz; Aralık mahsubu yapılınca devir geçer, devirli = devirsiz.
   (d) İki ayda azalış (Kasım ve Aralık alışları Aralık mahsubundan SONRA iptal): durdurma, tutar iki ayın toplamı (ya da ay ay — iletinin düzeni neyse), adımlar yürür, yeni yılda 191 = 0, devirli = devirsiz (aynı adımlarla).
   (e) Kilitli Aralık (Dönem Kilidi 31.12): ileti önce kilit adımını söyler (mevcut düzen); adımlar yürür.
   (f) Önceki yıl ayının azalışı: UYARIR, durdurmaz (netleştirme 2).
   (g) 2.5.1'in GERÇEK koduyla (etiket v2.5.1, `git worktree add --detach` — ders 23; BM-K4A-2) üretilmiş veride: Aralık mahsubu ve alışın iptali 2.5.1'de yapılmış dosya 2.5.2'ye geçince ön denetim durur; adımlar yürür.
   (h) Devri Yenile: aynı neden Bitir'de görülür (netleştirme 5).
   (i) Eşik: 0,01 TL azalış da durdurur.
   (j) İş 0 (e) kapsamdaysa onun testi (değilse raporda neden).
4. ETKİLENEN MEVCUT TESTLER (dar; iki TZ; listeler `git grep` ile, kanıta): KDV mahsup sonrası ön denetim testleri (`git grep -l -E "kdv-mahsup-sonrasi|kdvMahsupSonrasi|onceki-yil-kdv" -- test ':!test/bagimsiz'`), S4 ve KDV Mahsup Fişi testleri (`git grep -l -E "carriedIn|Mahsuptan Sonra Değişti" -- test`), devir ileti testleri (`git grep -l -E "iletiDenetimi|devirUygulamaIletisi" -- test`) ve kaynak tarayıcılar (ders 58). Uçtan uca (`test/e2e/**`) olanları KOŞMA — listede adıyla yaz. TAM `npm test`, bütün e2e, komşu taraması, kâhin / sürücü karşılaştırması ve gerçek veri ANA OTURUMDA (ÖZ ELEŞTİRİ (3)) — sen KOŞMA.
5. MUTASYON (iki TZ; ayrı kopyada, DİSKTE): (m1) azalış kolu kaldırılırsa; (m2) karşılanmış azalış da durdurursa; (m3) mahsupsuz ay varken de durdurursa; (m4) önceki yıl azalışı durdurursa; (m5) ileti 'arttı' yazarsa ya da tutar yanlışsa; (m6) eşik 1 kuruşu kaçırırsa — her biri en az bir testinle ÖLMELİ; ölmeyen = eksik test.
6. HIZ: ölçü bellekteki ay tablosu üzerinde değişiyorsa süre değişimi beklenmez — değişikliğin okuma / SQL sayısını değiştirip değiştirmediğini raporda yaz; değiştiriyorsa ana oturum birleşim adayında ölçer (ders 53 (a)).

## Kabul
- 3 (a)–(j) iki TZ YEŞİL, tabanda beklenen nedenle KIRMIZI (nedenleri raporda); 5'teki mutantların hepsi ÖLDÜ; 4'teki mevcut testler iki TZ YEŞİL; İş 0'ın tablosu tabanda ve yenide.
- `git diff {TABAN} --stat` yalnız DOSYA SINIRI içinde.

## DOSYA SINIRI
- İZİNLİ: `server/lib/devir/preflight.mjs` (YALNIZ KDV mahsup sonrası ölçüsü kdvMahsupSonrasiAylar ve gerekirse kdvMahsupSonrasiIletisi'nin azalış cümlesi; yeni yardımcı gerekiyorsa bu ikisinin hemen yanına — RESTART sabitine ve Yenile bağlamına DOKUNMA, son-mm1 aynı dosyada çalışıyor; çakışmayı ana oturum çözer, sen değişikliği bu bölgeyle sınırla), `server/lib/devir/plan-reader.mjs` (YALNIZ kdvMahsupSonrasiAylar çağrısının argümanları, gerekirse; raporda gerekçesiyle), yeni test dosyaları ve kendi fikstürün, `{DEVAM}/{AD}-*`, `docs/kanit/<tarih>/{AD}-*`.
- YASAK: KDV Mahsup Fişi listesi ve S4 (vergi rotası), yeni yıl ay tablosunun devir KDV açılışı okuması, `server/routes/devir.mjs`, `server/lib/devir/iletiler.mjs`, `client/**` (son-mm1'in alanı ve ekran), devir iş parçacığının hesapları (açılışlar, KDV açılışı, takas), muhasebe çekirdeği, kâhin / sürücü (`test/bagimsiz/**`), `.github/**`, `package.json`, `tools/**`, göçler, kılavuz. Gerekiyorsa DUR, raporda 'BAŞ MİMAR KARARI GEREKİYOR'.

{KURALLAR_KULLANICI}

{kurallar(AD, kod=True, taban=TABAN)}

{rapor(kod=True)}
"""

hedef = (os.environ.get('CIKTI') or '/tmp/claude-0/s/464153500745/scratchpad/son-o1-istem-ONIZLEME.txt') if DENEME else f'{ANA}/{DEVAM}/{AD}-istem.txt'
open(hedef, 'w', encoding='utf-8').write(s)
print(hedef, len(s), 'DENEME' if DENEME else '')
