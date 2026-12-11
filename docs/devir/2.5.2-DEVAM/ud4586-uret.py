#!/usr/bin/env python3
# 2.5.2 UD #4586 DÜZELTME TURU (S-UD4586-1 = A; BM-UD4586-PLAN (5)) — görev metni üreticisi. Ana oturum.
# Ders 43: S-UD4586-1 kullanıcıca YANITLANDI (A). ZAMAN KOŞULU (BM-SORU-36): tur GitHub koşuları (CI #1172 + UD #4586) bitip bütün bulgular
# toplanınca başlar — gerçek üretim o kayıtlar (EK_D / GH_D / TOL_D / M1_D) iş listesi D'de varken yapılır; DENEME=1 önizlemedir (ajana VERİLMEZ).
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/ud4586-uret.py
#   Ortam: TABAN=<etiket> (gerçek üretimde ZORUNLU; kodu 1289379b6 ile aynı olmalı), GH_D / TOL_D / M1_D = GitHub okuması, gizli bulgu taraması ve
#   1 M ölçümü kayıtlarının D kodları, EK_D = aynı tura giren ek bulguların D kodları (virgülle; yoksa boş), EK_C = ek bulguların C soru satırı
#   başları (virgülle; ör. '- S-XXX-1 ('), IZIN_1M_YOK=1 (1 M ölçümü bitmeden başlatmaya BAŞ MİMAR KARARIYLA izin — gerekçe D'de).
import os
import subprocess
ANA = '/home/user/ofis---y-netimi'
exec(open(ANA + '/docs/devir/2.5.2-DEVAM/ortak.py', encoding='utf-8').read())  # SP, DEVAM, hazirlik, kurallar, rapor, KURALLAR_KULLANICI

DENEME = os.environ.get('DENEME') == '1'
ADAY = '1289379b6'  # son aday (UD #4586 = 93bd20bb3'ün kodu)


def _git(*a):
    r = subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True)
    assert r.returncode == 0, ('git', a, r.stderr)
    return r.stdout


def oku(yol):
    return open(ANA + '/' + yol, encoding='utf-8').read()


def tek(bas, metin):
    s = [l for l in metin.split('\n') if l.startswith(bas)]
    assert len(s) == 1, f'{bas!r}: {len(s)} satır'
    return s[0]


IS = oku('docs/2.5.2-IS-LISTESI.md')
CLAUDE = oku('CLAUDE.md')
D_BOL = IS.split('\n## D. KARARLAR', 1)[1]
D_SAT = D_BOL.split('\n')


def dblok(kod, zorunlu=True):
    """D kaydı (yeni düzen '- <kod> (' çok satırlı blok ya da eski düzen '- … — <kod> (' tek satır), AYNEN."""
    # Önce yeni düzen; yoksa eski düzen (yeni düzenli başka bir kaydın ilk satırı 'ana oturum — <kod> (…)' diye anabilir — 11.12 09:07).
    yer = [i for i, l in enumerate(D_SAT) if l.startswith('- ' + kod + ' (')]
    if not yer:
        yer = [i for i, l in enumerate(D_SAT) if l.startswith('- ') and ' — ' in l and l.split(' — ', 1)[1].startswith(kod + ' (')]
    if not yer and not zorunlu:
        return ''
    assert len(yer) == 1, (kod, len(yer))
    i = yer[0]
    j = i + 1
    while j < len(D_SAT) and D_SAT[j].strip() and not D_SAT[j].startswith('- ') and not D_SAT[j].startswith('#'):
        j += 1
    return '\n'.join(D_SAT[i:j]).rstrip()


AD = 'ud4586'
TABAN = os.environ.get('TABAN', '')
if DENEME and not TABAN:
    TABAN = ADAY
assert TABAN, 'TABAN etiketi verilmedi (gerçek üretim)'
UC = _git('rev-parse', '--short=9', TABAN + '^{commit}').strip()
# Taban, son adayla AYNI program kodu taşımalı (yalnız belge farkı serbest).
fark = _git('diff', '--name-only', ADAY, TABAN, '--', 'server', 'client', 'test', 'tools', 'package.json', 'package-lock.json', '.github').strip()
assert not fark, ('taban son adaydan kodda ayrışıyor', fark[:400])
TABAN_NE = f"çalışma dalının belge ucu ({UC}); program kodu son aday {ADAY} ile AYNI (UD #4586 = 93bd20bb3) — iş listesi D BM-UD4586-PLAN"

S_UD1 = tek('- S-UD4586-1 (', IS)
if not DENEME:
    assert S_UD1.startswith('- S-UD4586-1 (YANITLANDI') and '= A' in S_UD1[:120], 'S-UD4586-1 yanıtı A değil — ders 43'
SATIR = tek('25. Son aday denetimleri', IS)
BITIS = dblok('BM-SORU-28')
SORU36 = dblok('BM-SORU-36')
KARARLAR = '\n\n'.join(tek(b, IS) for b in ['- S-KS35-2 (', '- S-KLDK-2 (', '- S-K4B2-3 (', '- S-K4B3-2 (', '- S-K4B4-1 (', '- S-KTA2-1 (', '- KS38-3 (', '- S-D82-1 (', '- S-DKD2-3 ('])
K4A2 = dblok('BM-K4A-2')
BULGU = '\n\n'.join(dblok(k) for k in ['BM-UD4586-1', 'BM-UD4586-YU', 'BM-UD4586-SK'])


def ortam_kodlari(ad):
    return [k.strip() for k in os.environ.get(ad, '').split(',') if k.strip()]


GH_D, TOL_D, M1_D = (ortam_kodlari(x) for x in ('GH_D', 'TOL_D', 'M1_D'))
if not DENEME:
    assert GH_D, 'GitHub okumasının D kaydı (GH_D) verilmedi — zaman koşulu (BM-SORU-36)'
    assert TOL_D, 'gizli bulgu taramasının D kaydı (TOL_D) verilmedi — BM-UD4586-PLAN (2)'
    assert M1_D or os.environ.get('IZIN_1M_YOK') == '1', '1 M ölçümü kaydı (M1_D) yok — IZIN_1M_YOK=1 yalnız D gerekçesiyle'
TOPLAMA = '\n\n'.join(dblok(k, zorunlu=not DENEME) for k in GH_D + TOL_D + M1_D).strip() or '(DENEME — toplama kayıtları henüz yok)'
EK_D = ortam_kodlari('EK_D')
EK_C = ortam_kodlari('EK_C')
EK = '\n\n'.join([tek(b, IS) for b in EK_C] + [dblok(k) for k in EK_D]).strip()
B5 = 'BM-CI1172-B5' in EK_D
IS6 = ("\n6. EK İŞ — BM-CI1172-B5 (TEST DÜZENİ; PROGRAM DEĞİŞMEZ; D kaydı yukarıda EK BULGULAR'da AYNEN): `test/e2e/senaryo-d5t3-b5.mjs`'in (A) bölümünde alış ve alıştan iade girildikten SONRA, devirden (takas) ÖNCE programın kendi yolu izlenir — Aralık 2026 mahsubu Geri Al "
       "(`POST /api/workspace/tax/vat-offset/<kimlik>/reverse`; kimlik `GET /api/workspace/tax/vat-offset?month=2026-12` yanıtının `offsets` listesindeki etkin Aralık satırı) → yeniden mahsup (`POST /api/workspace/tax/vat-offset` { month: '2026-12' }); ikisinin de yanıtı 200 denetlenir (ders 3). "
       "Senaryonun ekran beklentileri ve (K1) / (C) bölümleri DEĞİŞMEZ; ortak fikstür `test/fixtures/d4c3-b5-ortak.mjs` (b5Verisi) DEĞİŞMEZ (sunucu testi test/devir-d4c3-b5.test.mjs onu kullanır). "
       "KOŞU: senaryoyu BİR KEZ (UTC) koş, yeşili gör — SÜRE VE KAPSAM'daki 'uçtan uca koşma' kuralının TEK istisnası budur; eski hâli bu kodda 'kdv-mahsup-sonrasi-degisti' ile kırmızı (CI #1172 ve ana oturum gördü — yeniden koşma). "
       "(K1) ya da (C) bölümü yeni kodda İLK KEZ koşacak (CI'de (A)'da durmuştu): kırmızı verirse nedenini oku (ders 38); program davranışı bir kullanıcı kararına aykırı görünüyorsa KODLAMA — raporda 'BAŞ MİMAR KARARI GEREKİYOR'. İki TZ koşusu ana oturumda (ders 28). Ayrı commit.") if B5 else ""
B5_IZIN = ", `test/e2e/senaryo-d5t3-b5.mjs` (YALNIZ İş 6 — (A) bölümünde alış / iadeden sonra Aralık mahsubunun yenilenmesi)" if B5 else ""
B5_KABUL = "\n- İş 6: senaryo-d5t3-b5 UTC'de YEŞİL (bütün bölümleri; denetim sayısı raporda)." if B5 else ""
B5_KALAN = ", İş 6 (EK — tek senaryo, UTC, bir kez)" if B5 else ""
SIRA6 = " → 6" if B5 else ""
EK_METIN = EK if EK else "YOK — GitHub koşuları, gizli bulgu taraması ve 1 M ölçümü başka (2) sınıfı bulgu vermedi (yukarıdaki TOPLAMA kayıtları). Bu turun TEK konusu UD #4586."
IZ = f'{SP}/ana-yk/ud4586-iz'
KANIT = f'{SP}/ana-yedek/yedek-ana/d2/ud4586'

s = f"""# 2.5.2 UD #4586 DÜZELTME TURU (ajan '{AD}'; yedek dalı claude/ajan-252-{AD})

Sen DestekOfis 2.5.2'nin son aday düzeltme ajanısın. Görevin: kilit VARKEN yazılmış (işaretli), kilitli döneme düşen taksitli faturaya bağlı satış iadesinin faturaya düşen tutarı (kendi geri ödemesinden sonra) faturanın açığını AŞINCA faturanın KENDİ taksit kartının yine küçülmesini (S-KS35-2 = A'ya aykırı; bir türünde faturanın açığı da yanlış kalıyor — 2.5.1'e göre GERİLEME) kullanıcı kararına (S-UD4586-1 = A) göre düzeltmek; varsa aşağıdaki EK BULGULAR da bu turda. Bu tur 2.5.2'nin SON kod turudur (S-BITIS-1 = A): kapsam dışı hiçbir şeyi düzeltme — gördüğün her şeyi raporda 'SONRAKİ SÜRÜME (2.5.3)' başlığına yaz. Devirden sonra geçen yılın bütün faturaları kilitli dönemde olduğundan bu yol devirli her dosyada açılır (uç durum değil).

## SÜRE VE KAPSAM (önce bunu oku — kullanıcı 11.12.2026 ~07:48 UTC, AYNEN: "DÜN AKŞAM ÖZ ELEŞTİRİNDE BAHSETTİĞİN AJANLARI GEREKSİZ UZUN ÇALIŞTIRMAMA KURALINI UYGULA"; CLAUDE.md Verimlilik ÖZ ELEŞTİRİ (3) + iş listesi D BM-S7B1-R VERİMLİLİK ve BM-SURE-1)
- Görevin DAR: kod + kendi yeni testlerin + mutasyon. Tam `npm test`, uçtan uca (e2e), komşu taraması, mevcut testlerin iki TZ'de geniş koşusu, mutabakat / güvenilirlik tohumları (UD'nin kırmızı tohumları dahil), kâhin / sürücü karşılaştırması, gerçek veri, hız ölçümü ve ekran yürüyüşü ANA OTURUMDA ve CI'de — sen KOŞMA (aynı işi iki kez yaptırma; ana oturum ve CI dahil).
- ÖNCE ANA YANIT: İş 0 + İş 1 + İş 2'nin ÇEKİRDEK testleri ((a) B2, (b) B, (c) tür b, (e) önceden ödenmiş kart, (g) değişmeyenler) iki TZ YEŞİL ve tabanda beklenen nedenle KIRMIZI → commit + yedek dalı + rapor taslağına 'ANA YANIT' bölümü (değişen dosyalar, yeni hedef formülü, tohum 4 / 5 / 6 / 7'nin kart Toplam'ı, kırmızı / yeşil sayıları, commit kimliği) → hemen commit + gönder. Ana oturum yeniden koşusuna bu commit'ten BAŞLAR; sen kalan maddelerle sürersin. Hedef: ana yanıt ~60–90 dk.
- SONRA KALAN: İş 2 (d) (f) (h) (i) (j) (k), İş 3 (yalnız doğrudan etkilenen dosyalar, tek TZ), İş 4 (mutasyon, tek TZ){B5_KALAN}. Toplam hedef ~3 saat; aşılıyorsa süren adımı bitir, kalanları DENENMEYEN'e yaz, raporu ver.
- KAPSAM DARALTMA: ana oturum 'bitir ve raporla' gönderirse süren koşunu bitir (yenisini başlatma), bitmeyenleri DENENMEYEN'e yaz, raporu ver (ders 46 — bu bildirim kapsamı yalnız daraltır).

{hazirlik(kod=True, taban=TABAN, taban_ne=TABAN_NE)} Bağımsız mutabakat modeli `test/mutabakat/**` ve güvenilirlik düzeni `test/guvenilirlik/**` OKUNMAZ, DEĞİŞTİRİLMEZ (UD kırmızısının bağımsız denetimi; ana oturum koşar) — yalnız `test/guvenilirlik/surumler.mjs`'in bootVersion'ını ÇAĞIRABİLİRSİN (2.5.1'in gerçek kodu için; içini değiştirmeden).
3. Sonra oku (YALNIZ OKU; o klasörlerde dosya yazma / commit YAPMA): ana oturumun yeniden üretimi ve 2.5.1 karşılaştırması `{KANIT}/` (OKU.md, surum-karsilastir.mjs + sk-UTC.out / sk-Europe-Istanbul.out, kos-iz.mjs, incele.mjs, iz-yama.diff, t4- / t5- / t6-incele.txt, t5-izli.out); saklanan veri tabanları `{IZ}/t4-veri`, `t5-veri`, `t6-veri`, `t7iz-veri` (iade sonrası, ilk uyuşmazlıkta durmuş hâl) — çalışmak için KENDİ klasörüne KOPYALA, asıllarını açma / değiştirme.

## SATIRIN (iş listesi A, AYNEN)
{SATIR}

## KULLANICI KARARLARI (iş listesi C / D, AYNEN)
{BITIS}

{SORU36}

{S_UD1}

{KARARLAR}

{K4A2}

## BULGU (iş listesi D, AYNEN — ana oturum yerelde birebir yeniden üretti, kök nedeni ve 2.5.1 karşılaştırmasını ölçtü)
{BULGU}

## TOPLAMA (GitHub koşuları, gizli bulgu taraması, 1 M ölçümü — iş listesi D, AYNEN)
{TOPLAMA}

## EK BULGULAR (aynı tur)
{EK_METIN}

## BAŞ MİMAR NETLEŞTİRMESİ (bu tur; kullanıcıya gösterilir, değiştirebilir — uygulanacak tasarım bu)
1. KURAL (S-KS35-2 = A, S-UD4586-1 = A): kuralına giren iade — işaretli (2.5.2'nin kilit VARKEN yazdığı), asıl fatura ≤ L, güncel kilit zinciri hâlâ kapsıyor (bugünkü ölçü AYNEN) — faturanın KENDİ kartını HİÇBİR durumda küçültmez; faturaya düşen tutarı faturanın açığını AŞSA da. Kartın kendi hedefi, kuralına giren iadeler HİÇ YAZILMAMIŞ gibi hesaplanır: bugün iadenin açığı KAPATAN kısmı hedefe geri ekleniyor, açığı AŞAN kısmı ise faturanın fazlasına girip hedeften DÜŞÜLÜYOR — ikincisi de düşülmez (iadeden gelmeyen fazla — örneğin iadeden önce fazla ödenmiş fatura — bugünkü gibi). İade faturanın açık taksitlerini en eski taksitten kapatır (bugünkü gösterim; K kurgusu), artanı K1 gereği carinin en eski açık borcuna gider (bugünkü dağıtım).
   BEKLENENLER (kullanıcı kuralından ve 2.5.1 kurgusundan — program kodundan TÜRETİLMEDİ; BM-UD4586-SK (2); kart Toplam / Ödenen / Kalan): B → 900 / 900 / 0, fatura açığı 0, bakiye −300. B2 → 900 / 900 / 0, fatura açığı 0, eski borç 700, bakiye 700, gecikmiş 700. A → 900 / 900 / 0 (değişmez). K → 900 / 600 / 300 (değişmez).
   BAĞIMSIZ MODELİN TOHUM BEKLENTİLERİ (GitHub ile birebir; BM-UD4586-YU — modeli OKUMA, yalnız bu sayılar): tohum 4 kart Toplam 572,51 · tohum 5 1.888,39 (fatura açığı 0; artan 1.130,32 diğer borçlara) · tohum 6 8.297 · tohum 7 6.979,49. Düzeltmen bu dört kartı bu toplamlarda bırakmalı; İş 0 (b)'de saklanan veri tabanlarıyla bileşen bileşen göster. Biri (özellikle tohum 4: fatura iadeden ÖNCE tamamen ödenmiş — 519,87 + 52,64 tahsilatla kapalı kart; tam iade 1.144,17, kendi POS geri ödemesi 51,79) düzeltilmiş hedefle tutmuyorsa KODLAMA — DUR, raporda 'BAŞ MİMAR KARARI GEREKİYOR' (sayılarla; iki seçenek; her birinde kart / açık / gecikmiş ne olur).
2. DEĞİŞMEYENLER (kullanıcı kararları — düzeltme bunlara SIZMAZ; her biri testte iddia edilir): işaretsiz iade (2.5.1 ve öncesinin yazdığı — S-K4B2-3 = A, S-KTA2-1 = B: güncellemede hiçbir sayı değişmez); kilitsizken yazılmış iade (işaret false — S-K4B3-2 = B, KS38-3 = A: kart eskisi gibi küçülür); kilitsizken yazılıp kilitten sonra düzenlenen iade (S-K4B4-1 = A — ölçü ilk yazılış anı); kilit kalkınca / geri alınınca kural düşer (bugünkü davranış); fazla ödenmiş faturaya kilit yokken yazılan iade (S-D82-1 = A); kapsayan Mevcut Borç kartı (S-KLDK-2 = A — kuralına giren iade bugün kesmiyor; carinin borcundan büyük kartın kırpılması AYNEN); yalnız testlerdeki eski kapama kuralı dalı.
3. KOMŞULAR (ders 10 — aynı hedef formülü, aynı kart / bağ defteri; liste `git grep` ile, raporda): açılış onarımı (yeniden başlatmada iade geri ödemeli kartların hedefi aynı 'açık − fazla' ölçüsüyle hesaplanıyor; kuralına giren iadeyi bilmiyor) — düzeltmeden sonra yeniden başlatma işaretli iadeli kartı küçültmemeli (geri ödemeli iade dahil; tabanda da küçültmüyorsa yalnız göster); iade Düzenle / İptal / Sil (kesim kayıtlarının geri yazımı); devirli dosyada yeni yılda geçen yılın faturasına iade (S-DKD2-3 = A yolu); Açık Kalemler, Cari Ekstre, Ödeme Hatırlatma ve Alacak Yaşlandırma (gecikmiş, dilim — B2 verisinde); Mahsup Et (iadenin artan alacağı). Komşuları LİSTELE; koşusu İş 3 sınırında — gerisini ana oturum koşar.
4. VERİ: 2.5.2 yayımlanmadı → müşteri verisinde bu hatayla küçülmüş kart YOK (işaretli iade yalnız 2.5.2'de yazılır). Göç, açılış onarımı ya da yeniden eşitleme EKLENMEZ.
5. HIZ: düzeltme yalnız kuralına giren iadesi olan faturada ek okuma getirebilir; okuma / SQL sayısındaki değişimi raporda yaz (değişiyorsa ana oturum birleşimde ölçer — ders 53 (a)).
6. KÂHİN / SÜRÜCÜ: dokunma; davranış değişikliğinin hangi kâhin / sürücü senaryosunu etkileyebileceğini raporda yaz (eşlemeyi ana oturum günceller).

## İşler (SIRA: 0 → 1 → 2 → 3 → 4 → 5{SIRA6}; her madde ayrı commit; biri soru doğurursa diğerleri sürer)
0. İLK İŞ (koddan ÖNCE, KISA — yalnız tasarım için gereken; tasarım notu `{DEVAM}/{AD}-tasarim.md`; commit + yedek dalı) — TABANINDA:
   (a) ana oturumun karşılaştırma betiğiyle (surum-karsilastir.mjs; kendi kopyanda) TEK TZ (UTC) yeniden üretim — B, B2, A, K sayıları BM-UD4586-SK (2) ile aynı mı (ana oturum iki TZ'de ölçtü, aynıydı);
   (b) saklanan veri tabanları (tohum 4 / 5 / 6 / 7; kopyada, YALNIZ OKUMA — koşu YOK): her tohumda kartın hedefinin bileşenleri (açık, kapatan kısım, fazla, iadenin geri ödemesi, kartın kendi tahsilatı) iadeden önce / sonra ve düzeltilmiş hedefin modelin kart Toplam'ını verdiği (netleştirme 1).
   Öbür durumların 'önce' sayıları ayrı tabloyla ÖLÇÜLMEZ — İş 2 testlerinin tabandaki kırmızısı onları gösterir (iletisi okunur). Bir durumda kuralın söylemediği bir şey çıkarsa KODLAMA — 'KULLANICIYA SORULMALI' (ders 43).
1. KOD — netleştirme 1–5.
2. TESTLER (kalıcı; yeni test dosyaların iki TZ; tabanda BEKLENEN NEDENLE kırmızı — iletisi okunur; ders 59: beklenen her sayı yanlış yolların her birinde FARKLI çıkacak veriyle; her test için 'hangi yanlış kod bu testi geçerdi?' yanıtı raporda; ÇEKİRDEK = (a) (b) (c) (e) (g) — ANA YANIT bunlarla; kalanı sonra):
   (a) B2 — kart 900 / 900 / 0, fatura açığı 0, eski borç 700, bakiye 700, gecikmiş 700; kartın taksit satırları (vade, tutar) ve kilitli dönemin taksit listesi DEĞİŞMEZ.
   (b) B — 900 / 900 / 0, fatura açığı 0, bakiye −300.
   (c) Tür b (açık < iadenin faturaya düşen tutarı < açık + eski borç) — fatura açığı 0, artan diğer borçlara (sayılar elle hesaplanır).
   (d) Geri ödemeli iade (nakit / banka / POS) — artan geri ödemeden sonra; kart küçülmez.
   (e) İadeden önce tamamen ödenmiş kart (tohum 4 türü) — kart küçülmez.
   (f) A ve K — sayılar aynen (gerileme koruması).
   (g) DEĞİŞMEYENLER (netleştirme 2): işaretsiz, kilitsizken yazılmış, kilitsizken yazılıp kilitten sonra düzenlenmiş iade; kilit kaldırılınca / geri alınınca — her birinde bugünkü sayılar.
   (h) Düzenle / İptal / Sil — tutar artınca / azalınca kart ve açık kalemler doğru; iptalde kart, fatura açığı ve eski borç iadeden önceki hâline döner.
   (i) Açılış onarımı — yeniden başlatmadan sonra kart aynı (geri ödemeli işaretli iade dahil).
   (j) Devirli dosya — kural; devirli = devirsiz (aynı veri, devirsiz eşdeğer; programın kendi devirsiz yolu).
   (k) 2.5.1 verisi (v2.5.1'in GERÇEK kodu — `git worktree add --detach` ayrı kopya, ders 23; BM-K4A-2; varsa mevcut 2.5.1 fikstürünü / bootVersion yardımcısını kullan, yenisini kurma): 2.5.1'de fatura + kart + Dönem Kilidi, 2.5.2'ye geçip açığı aşan iade → kural; 2.5.1'in kilitliyken yazdığı iade → güncellemede hiçbir sayı değişmez (S-KTA2-1 = B).
   Kapsayan Mevcut Borç kartı için yeni test YAZMA (S-KLDK-2 — kuralına giren iade bugün kesmiyor; mevcut testleri İş 3'te).
3. ETKİLENEN MEVCUT TESTLER (DAR; tek TZ — UTC; listeler `git grep` ile, kanıta): YALNIZ beklentisini değiştirdiğin ya da değiştirdiğin işlevi doğrudan çağıran dosyalar — kilit iade testleri (`git grep -l -E "lockAwareReturn|lockKept|S-KS35-2|S-K4B3-2" -- test ':!test/bagimsiz' ':!test/mutabakat' ':!test/guvenilirlik' ':!test/e2e'`), iade ↔ taksit kartı testleri (`git grep -l -E "ownCutItems|coverCuts|ownTarget" -- test ':!test/bagimsiz' ':!test/mutabakat' ':!test/guvenilirlik' ':!test/e2e'`), açılış onarımı (`git grep -l -E "repairOwnCards" -- test ':!test/e2e'`) ve yeni test dosyası eklediysen kaynak tarayıcılar (ders 58). Mevcut bir testin beklentisini değiştirirsen nedenini raporda yaz (kullanıcı kararı / eski hata). İkinci TZ, geniş komşu taraması, uçtan uca ve tam `npm test` ANA OTURUMDA — sen KOŞMA.
4. MUTASYON (TEK TZ — UTC; ayrı kopyada, DİSKTE; yalnız yeni test dosyaların + İş 3'ün kilit iade dosyaları koşulur): (m1) artan yine hedeften düşülürse (eski hata); (m2) kural işaretsiz ya da kilitsizken yazılmış iadeye de uygulanırsa; (m3) artan faturada kalırsa (diğer borçlara gitmezse); (m4) geri ödeme artandan düşülmezse; (m5) açılış onarımı işaretli iadeyi yok sayıp kartı küçültürse; (m6) kilit kalkınca kural sürerse — her biri en az bir testinle ÖLMELİ; ölmeyen = eksik test.
5. HIZ — netleştirme 5 (ölçüm YOK; yalnız okuma / SQL sayısı değişimi raporda).{IS6}

## Kabul
- ANA YANIT: 2 (a) (b) (c) (e) (g) iki TZ YEŞİL, tabanda beklenen nedenle KIRMIZI (nedenleri raporda); İş 0 (a) (b) tasarım notunda; tohum 4 / 5 / 6 / 7'nin kart Toplam'ı yenide modelin sayısında (İş 0 (b)).
- TAMAMI: 2 (d) (f) (h) (i) (j) (k) iki TZ YEŞİL ve tabanda kırmızı; 4'teki mutantların hepsi ÖLDÜ; 3'teki dosyalar UTC'de YEŞİL. Süre hedefini aşan ya da 'bitir ve raporla' ile kesilen madde DENENMEYEN'de adıyla.{B5_KABUL}
- `git diff {TABAN} --stat` yalnız DOSYA SINIRI içinde.

## DOSYA SINIRI
- İZİNLİ: `server/routes/invoices.mjs` (YALNIZ iade ↔ taksit kartı bölgesi: kartın kendi hedefi, kuralına giren iadelerin ölçüsü ve tutarı, gerekirse açılış onarımının hedef kararı — değişikliği bu bölgeyle sınırla, raporda gerekçesiyle), `server/lib/invoice-settle.mjs` (YALNIZ gerekiyorsa — önce tasarım notuna 'neden yalnız hedef yetmedi' yaz, commit et, sonra), yeni test dosyaları ve kendi fikstürün, `{DEVAM}/{AD}-*`, `docs/kanit/<tarih>/{AD}-*`{B5_IZIN}.
- YASAK: `server/lib/obligation-queue.mjs` (tek borç sırası), muhasebe çekirdeği ve Ana Defter, devir iş parçacığı ve devir rotaları, `client/**`, kâhin / sürücü (`test/bagimsiz/**`), `test/mutabakat/**`, `test/guvenilirlik/**`, `.github/**`, `package.json`, `tools/**`, göçler, kılavuz. Gerekiyorsa DUR, raporda 'BAŞ MİMAR KARARI GEREKİYOR'.

{KURALLAR_KULLANICI}

{kurallar(AD, kod=True, taban=TABAN)}

{rapor(kod=True)}
"""

hedef = (os.environ.get('CIKTI') or '/tmp/claude-0/s/464153500745/scratchpad/ud4586-istem-ONIZLEME.txt') if DENEME else f'{ANA}/{DEVAM}/{AD}-istem.txt'
open(hedef, 'w', encoding='utf-8').write(s)
print(hedef, len(s), 'DENEME' if DENEME else '')
