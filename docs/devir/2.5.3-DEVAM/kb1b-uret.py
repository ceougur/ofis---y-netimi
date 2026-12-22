#!/usr/bin/env python3
# 2.5.3 KB-1b — CARİ KÂHİNİ BAKIMI 42: karar girdisi + görev metni (ana oturum, 12.12.2026).
# Dayanak: kullanıcı 12.12.2026 07:57 UTC "hepsinde önerin" (2.5.3 iş listesi D BM-253-SORU-1: KS41-1 = B, KS41-2 = B, KS41-3 = A,
# KS41-4 = A, KS41-5 = A — bakım 41'in beş sorusu). TOPLU KÂHİN BAKIMI: yanıtlar TEK bakımda (BM-253-SORU-1 (1)). Kodu GÖRMEYEN ajan (ders 5, 40).
# Soru metinleri kâhinin kendi bakım 41 raporundan AYNEN (git show 36a812c1d). Bakım 41'in görev metninin (kb1-uret.py) Yasaklar / Yöntem
# bölümleri ad değiştirilerek kullanılır.
# Çalıştır (depo kökünden): python3 -I docs/devir/2.5.3-DEVAM/kb1b-uret.py  → kb1b-kararlar.md + kb1b-istem.txt
import re
import subprocess

ANA = "/home/user/ofis---y-netimi"
NS = {'__name__': 'kb1b'}
exec(open(ANA + '/docs/devir/2.5.3-DEVAM/kb1-uret.py', encoding='utf-8').read(), NS)
SP, DEVAM = NS['SP'], NS['DEVAM']
KURALLAR_KULLANICI, kurallar = NS['KURALLAR_KULLANICI'], NS['kurallar']
arasi = NS['arasi']
KB1 = NS['KB1']

TABAN_B = '36a812c1d'      # bakım 41'in (KB-1) son commit'i — ana oturum yeniden koştu (D BM-253-KB1-R)
SON_KARAR_B = 'cf66701c4'  # test/bagimsiz/cari/KARARLAR.md'nin TABAN_B'deki son commit'i
SON_MODEL_B = '40b287cce'  # test/bagimsiz/cari/model.py'nin TABAN_B'deki son commit'i


def git(*a):
    return subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True, check=True).stdout


assert git('log', '--format=%h', '--abbrev=9', '-1', TABAN_B, '--', 'test/bagimsiz/cari/KARARLAR.md').strip() == SON_KARAR_B
assert git('log', '--format=%h', '--abbrev=9', '-1', TABAN_B, '--', 'test/bagimsiz/cari/model.py').strip() == SON_MODEL_B
_k = git('show', TABAN_B + ':test/bagimsiz/cari/KARARLAR.md')
assert '\n## 53. 2.5.3 — Cari kâhini bakımı 41' in _k and '\n## 54.' not in _k, 'KARARLAR son bölümü 53 değil'

# --- §1: bakım 41 raporunun KULLANICIYA SORULMALI bölümü (AYNEN)
R = git('show', TABAN_B + ':docs/devir/2.5.3-DEVAM/kb1-rapor.md')
bolum = arasi(R, '## KULLANICIYA SORULMALI', '## BAŞ MİMAR KARARI GEREKİYOR')
bolum = bolum[:bolum.index('## BAŞ MİMAR KARARI GEREKİYOR')].rstrip()
sorular = {}
for m in re.finditer(r'^\*\*KS41-(\d)\b.*?(?=^\*\*KS41-|\Z)', bolum, re.M | re.S):
    sorular[int(m.group(1))] = m.group(0).rstrip()
assert sorted(sorular) == [1, 2, 3, 4, 5], sorted(sorular)
assert '- B (ÖNERİ)' in sorular[1] and '- B (ÖNERİ)' in sorular[2] and '- A (ÖNERİ' in sorular[3]
assert 'A (ÖNERİ): Mevcut Borç kartındaki S118 B' in sorular[4] and 'A (ÖNERİ): Kartı Kapat görmüş karta' in sorular[5]

KARARLAR = f"""# CARİ KÂHİNİ BAKIMI 42 — KARAR GİRDİSİ (2.5.3; bakım 41'in beş sorusunun yanıtı; ana oturum yazdı, 12.12.2026)

Bu dosya bu bakımın TEK yeni karar kaynağıdır (CLAUDE.md ders 5, 40, 43). Önceki kararlar YALNIZ kâhinin kendi belgelerinden okunur (`test/bagimsiz/cari/KARARLAR.md` — son bakım 41 = §53).
OKUMA KURALI (bağlayıcı): §1'deki soru metinleri SENİN bakım 41 raporundan AYNEN alınmıştır (içlerindeki senaryo ve kural adları senin belgelerine işaret eder). İçlerindeki "program …", "bugün …",
"2.5.1 …", "BAŞ MİMAR …" sözleri programın DAVRANIŞININ ÖLÇÜMÜ ya da seçilmeyen bir şıktır — kural kaynağı DEĞİLDİR; kural, seçilen şıkkın kendi cümlesidir. "KÂHİNE DÜŞEN" satırları ana oturumun
kısa yorumudur — seçilen şıkkın cümlesiyle çelişirse ŞIKKIN cümlesi geçer, farkı raporda yaz. Kararların kendi örnek sayılarını ELLE yeniden hesaplarsın; tutmazsa kuralın metnine göre
hesapladığını yaz, farkı raporda göster. Bir kuralın iki okuması çıkarsa KODLAMA — raporda "KULLANICIYA SORULMALI" (o alanlarda SUS). Konusu modelde ya da dilde HİÇ olmayan madde yalnız belgene
yazılır (DENENMEYEN, nedeniyle).

## 0. Yanıtların dayanağı (kullanıcının kendi iletileri, AYNEN)
- 12.12.2026 07:57 UTC, AYNEN: "hepsinde önerin" — bakım 41 raporunun KULLANICIYA SORULMALI bölümündeki beş sorunun HEPSİNDE ÖNERİ seçildi: KS41-1 = B, KS41-2 = B, KS41-3 = A,
  KS41-4 = A, KS41-5 = A. (Aynı ileti başka işlerin sorularını da yanıtladı — bu bakıma girmez.)
- 12.12.2026, AYNEN: "2.5.3 planını onaylıyorum, tek isteğim mümkünse tüm ajanlarla önce düzeltme işlerini başlatman, bir birini bekleyen iş yoksa. ajan kapsamlarını özeleştirine uygun başlat"
  — bu bakımın kendisi (yanıtlar TEK bakımda işlenir).

## 1. Bakım 41'in beş sorusu — soru metni (senin raporundan AYNEN), yanıt, KÂHİNE DÜŞEN

### 1.1 KS41-1 = B
{sorular[1]}
YANIT: B (öneri).
KÂHİNE DÜŞEN: kilit VARKEN yazılmış taksitli fatura iadesinin, faturanın kilit günündeki açığını ve sırayla kapattığı açık borçları aşan kalanı carinin AVANSIDIR: iade belgesinde açık
görünmez (açık 0); gösterim kilitsiz hâlin kararıyla (S-D82-1 = A — bakım 41'in 1.4 okuması) AYNI; bakiye ve gecikmiş değişmez. Kilit kalkınca da gösterim DEĞİŞMEZ (şıkkın sözü). Bakım 41'de
bu sınıfa koyduğun SUS KALKAR (k40-05 … k40-08'in iade belgesi açığı ve rastgele bölümün kilitli hâl anahtarları DEĞERLE). Taksitsiz faturanın açığını aşan iade (C13.4 (10)) DEĞİŞMEZ — şık
yalnız taksitli faturanın bu sınıfını söyler. Ayırt edici (ders 59): A'yı uygulayan yanlış kod iade belgesinde 100 açık gösterir; kilit kalkınca artanı belgeye geri taşıyan yanlış kod için
kilidin sonradan kalktığı bir senaryo gerekir (bakım 41'in senaryolarında yoksa ekle).

### 1.2 KS41-2 = B
{sorular[2]}
YANIT: B (öneri).
KÂHİNE DÜŞEN: kart küçülmez — S-KLDK-2 = A ve bakım 41'deki okuman AYNEN (örnekte Toplam 900, Kalan 600). DEĞİŞEN yalnız karttan Taksit Tahsilatının sınırı: kilit sürerken sınır kartın
GÖRÜNEN Kalan'ıdır (şıkkın sözü: K8'in "kilitli hâlde tahsilat sınırı 2.5.1'deki gibi" kuralı bu karta da); Kalan'ı aşan tutar "Kalanı Aşan Tutar", yanıtsız RET, hiçbir satır yazılmaz.
Bakım 41'deki "kartın kendi kalanı = kart tutarı − karttan alınan para" sınırı bu sınıfta (faturanın tamamını içine alan Mevcut Borç kartı, kilit varken yazılmış iade) GEÇERSİZ. Sorunun C
şıkkındaki beklenti (kart 2.5.1'deki gibi küçülür) kullanıcı B'yi seçtiği için GEÇERSİZ; bakım 41 girdisinin 1.5'indeki baş mimar beklentisi de bununla kapanır (kullanıcı kararı — ders 43).
Kilit KALKTIKTAN sonraki hâl bu sorunun konusu değil: kendi kuralların tek okuma veriyorsa onunla (gerekçesiyle); iki okuma çıkarsa KODLAMA — SORULMALI. "Fazlasını Avans Yaz"lı hâl kendi
S118 B kuralınla: sınırın değişmesi tek okuma veriyorsa değerle, iki okumaysa SUS + SORULMALI. Ayırt edici (ders 59): A'yı uygulayan yanlış kod 700'ü KABUL eder (bakiye −100, Kasa +700,
gecikmiş 0); C'yi uygulayan yanlış kod Toplam 600 gösterir; sınır kenarında (Kalan'a EŞİT tutar KABUL, bir kuruş fazlası RET) iki karşılaştırmayı karıştıran yanlış kod ayrışır.

### 1.3 KS41-3 = A
{sorular[3]}
YANIT: A (öneri) — bakım 41'deki okuman.
KÂHİNE DÜŞEN: okuma zaten var (bakım 41'in 1.6 okuması); bu sınıftaki SUS KALKAR — kilit yokken yazılan iadenin küçültmesi kartın açık kalanını aştığında ödenmiş taksit kartta kalır: kart
Toplam / Ödenen / Kalan DEĞERLE (örnekte 300 / 300 / 0), aşan kısım carinin avansı. 'Taksitte' sütunu SUS AYNEN (soru metni: Y23-6 (ii), ayrı baş mimar maddesi). Bakım 41'de bu sınıfta SUS'a
dönen kendi kart Toplam anahtarları (d82 ve k40-02 … k40-04) DEĞERLE. Bakım 41 girdisinin 1.6'sındaki "BELİRSİZ ve etiketli" sınıfın bu sorunun sözüne GİRMEYEN alt hâli kalıyorsa adıyla yaz:
tek okuma mı (gerekçesiyle); iki okumaysa SUS + SORULMALI. Ayırt edici (ders 59): B'yi uygulayan yanlış kod Toplam 0 / Ödenen 0 gösterir; bakiye ve gecikmiş iki okumada aynı olduğu için kart
sütunları denetlenmeden ayırt EDİLMEZ.

### 1.4 KS41-4 = A
{sorular[4]}
YANIT: A (öneri) — Mevcut Borç kartındaki S118 B kuralın AYNEN.
KÂHİNE DÜŞEN: faturanın KENDİ kartına "Fazlasını Avans Yaz" ile kalanı aşan Taksit Tahsilatında kartın kendi kalanı kadarı kartı kapatır, artanı carinin avansıdır (S118 B'nin kendi sözüyle).
Örnek sayılar soru metninde (kart Kalan 0, avans 400, D açık 600, 02.04 gecikmiş 600, bakiye 600). Bakım 41'de bu hâl için koyduğun SUS / DENENMEYEN KALKAR — dilinde bu seçenek kendi kart
tahsilatı adımında VARSA değerle; YOKSA yeni alan EKLENMEZ (§4): DENENMEYEN + 'SÜRÜCÜ İÇİN'. Ayırt edici (ders 59): B'yi uygulayan yanlış kod kart Kalan −400 ve D açık 1.000 verir; verinde
avansın kapatacağı iki açık borç varsa sıra da ayırt edilmeli.

### 1.5 KS41-5 = A
{sorular[5]}
YANIT: A (öneri).
KÂHİNE DÜŞEN: Kartı Kapat görmüş faturanın kendi kartına Taksit Tahsilatı girilemez — adım RET, hiçbir satır yazılmaz (ret nedeni adıyla: kart kapalı); Düzenle görmüş kartta bakım 41'deki
sınırın "kart tutarı" düzenlenmiş tutardır. Dilinde faturanın KENDİ kartı için kapatma / düzenleme adımı VARSA değerle; YOKSA yeni adım EKLENMEZ (§4): DENENMEYEN + 'SÜRÜCÜ İÇİN'. Ayırt edici
(ders 59): B'yi uygulayan yanlış kodu yakalamak için tahsilat tutarı iki sınırın (ilk tutara ve düzenlenmiş tutara göre) ARASINA düşecek biçimde seçilir; kapalı karta tahsilatı kabul eden
yanlış kod Kasa'da ve kartta ayrışır.

## 2. ANA YANITTAN SONRA (süre hedefi içinde; kalmazsa raporun SONRAKİ SÜRÜME başlığına)
- G3 tam dökümü ve TAM mutasyon (yalnız UTC, parçalı; bakım 41'deki tamamlayıcı taramayla birlikte — her elle senaryo × beş kip; YAŞAYAN hükmü birleşik sonuçtan). Yalnız süre kalırsa
  KARARLAR'ın DENENMEYEN / BİLİNEN SINIRLAR'ı.

## 3. BU BAKIMA GİRMEYENLER
- Muhasebe kâhini (`test/bagimsiz/muhasebe/**`) — DEĞİŞMEZ ve okunmaz (bu bakımın maddelerinde onun sözü yok).
- Bakım 41 raporunun SONRAKİ SÜRÜME maddeleri (öz teste bölüm seçeneği, tam mutasyon aracının kip seçimi, rastgele bölümün yeni değişmezlerinin mutant dişi, kanıt parça özeti) — programın
  davranışını değiştirmez → sonraki sürüm (kullanıcının 20.11 'döngüye girme' kuralı). Rastgele üretici bu bakımda DEĞİŞMEZ; SUS'u kalkan alanlar rastgele bölümde DEĞERLE denetlenir.
- Bakım 41'in 1.3'ü (devirli dosya) — devir adımı dilde yok, kapsam dışı AYNEN.

## 4. DİL
Yeni dil adımı ya da var olan adıma yeni alan EKLENMEZ. Eksik varsa: SUS + DENENMEYEN + raporda "SÜRÜCÜ İÇİN" satırı (adım adı, alanlar, anlamı, hangi kullanıcı işlemine denk geldiği —
programın ekranındaki adıyla). Var olan alanın anlamı değişiyorsa "SÜRÜCÜ İÇİN"de alan alan yazılır.
"""

YASAK_SOZ = NS['YASAK_SOZ'] + ['BM-253', 'KB-1b', 'P1b', TABAN_B, 'fazlasini', 'kart_tahsilat', 'SORU-1', 'ajan-253', 'yedek dal', 'kb1-', 'kb1b']
for _s in YASAK_SOZ:
    assert _s not in KARARLAR, 'karar girdisinde yasak söz: ' + _s
# Süreç sözleri yalnız §0'daki kullanıcı alıntılarında (AYNEN) geçebilir; kural bölümlerinde YOK.
_kural = KARARLAR[KARARLAR.index('\n## 1. '):]
for _s in ('dar kontrol', 'ajan', 'aday kapısı', 'GitHub', 'CI ', 'tam test', 'tohum'):
    assert _s not in _kural, 'kural bölümlerinde süreç sözü: ' + _s


def bolum_al(metin, bas, son):
    i = metin.index(bas)
    j = metin.index(son, i)
    return metin[i:j]


def kb1den(metin):
    """Bakım 41 görev metnindeki kendi yollarını (kb1-…, /kb1/) bakım 42'ye çevirir."""
    yeni = re.sub(r'kb1(?=-kararlar|-\*|-rapor|-<ad>|/)', 'kb1b', metin)
    kalan = re.sub(r'kb1b', '', yeni)
    assert 'kb1-' not in kalan and 'kb1/' not in kalan, 'çevrilmemiş kb1 yolu kaldı'
    return yeni


YASAKLAR = kb1den(bolum_al(KB1, '## Yasaklar', '## İş (sırayla)'))
YONTEM = kb1den(bolum_al(KB1, '## Yöntem', '## Ortak kurallar'))
assert 'kb1b-kararlar.md' in YASAKLAR and 'docs/kanit/<bugünün tarihi>/kb1b-*' in YASAKLAR and 'kb1b-rapor.md' in YASAKLAR
assert f'{SP}/kb1b/kanit' in YONTEM and 'kos kb1b-<ad>' in YONTEM and 'kb1b-*' in YONTEM

KB1B = f"""Sen DestekOfis projesinde KÂHİN BAKIMI ajanısın (2.5.3): CARİ KÂHİNİ BAKIMI 42 (`test/bagimsiz/cari/`) — PARA ÇEKİRDEĞİNİN kodu görmeyen temiz oda modeli. PROGRAMIN KODUNU GÖRMEZSİN (ders 5, 40). Eforun high. Yanıtın Türkçe. Temiz bağlamla YALNIZ bu bakımın girdisini işlersin (ders 46). Muhasebe kâhinine DOKUNMAZSIN (ayrı bakım, aynı anda sürebilir).

{KURALLAR_KULLANICI}
KULLANICI KURALI — AJAN SÜRESİ (11.12.2026 ~07:48 UTC, AYNEN: "DÜN AKŞAM ÖZ ELEŞTİRİNDE BAHSETTİĞİN AJANLARI GEREKSİZ UZUN ÇALIŞTIRMAMA KURALINI UYGULA"): önce ANA YANIT — girdinin §1'i için İş 0–4 + rapor taslağı (hedef: başlangıçtan ≤ 90 dk — plan; aşacaksan nedeniyle rapora yaz ve ANA YANITI yine o noktada commit + yedek dalına gönder; taslağın EN BAŞINA 'ANA YANIT HAZIR: <commit> (<saat UTC>)'); sonra girdinin §2'si ve İş 5–7 (hedef: ~1 saat daha). Ana oturum 'bitir ve raporla' derse yarım kalanı DENENMEYEN'e yazıp raporlarsın.
Aşağıdaki ortak kurallardaki 'ANA YANIT' ve 'AJAN KOŞAR' satırları senin için şöyle okunur: düzeltme = kural yorumu + model + elle senaryolar; eski kod kırmızısı = ESKİ KÂHİN kırmızısı (İş 4); mutant = kâhin mutantları (İş 3, 6). Kâhin ↔ program karşılaştırması (`npm run test:kahin-cari`) ANA OTURUMUNDUR.

## Girdi
Tek YENİ karar kaynağın: `{ANA}/{DEVAM}/kb1b-kararlar.md` (TAMAMINI oku — ana ağaçtan oku, kopyalama; başındaki OKUMA KURALI bağlayıcı). Önceki kararlar YALNIZ kâhinin kendi belgelerinden.

## Hazırlık
1. Kendi ağacında (kendi commit'in YOKKEN) `git reset --hard {TABAN_B}`; `git log --oneline -1` ile doğrula. `git log --oneline -1 -- test/bagimsiz/cari/KARARLAR.md` {SON_KARAR_B}'i, `git log --oneline -1 -- test/bagimsiz/cari/model.py` {SON_MODEL_B}'i göstermeli (kâhin bakımı 41'in son hâli); değilse DUR ve bildir. G3 tabanı {TABAN_B}. `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK). Çalışma klasörün `{SP}/kb1b` (yoksa aç; `TMPDIR={SP}/kb1b/tmp`).
2. ÖNCE oku: `CLAUDE.md` (dersler 1–60; özellikle 5, 6, 7, 13, 16, 22, 31, 38, 40, 43, 44, 52, 54, 55, 56, 59), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md`, girdi dosyası; `test/bagimsiz/cari/KARARLAR.md` (başlıklar; §53 TAMAMI — Y41-1 … Y41-10, 'Elle sayılar', dil tasarım notu; §13 C13.4 (1)–(11) ve 'Tanımsız' listesi; 'KS41', 'S-KLDK-2', 'S118', 'K8', 'Y23-6', 'S-D82-1', 'S234', 'Kalanı Aşan', 'Fazlasını Avans', 'Kartı Kapat', 'Düzenle', 'k40-02', 'k40-05', 'k40-16', 'k41-06', 'd82' geçen yerler — başlık + arama; uzun satırlı belgede düzenli ifadeli grep takılabilir — python ile satır satır); kendi `model.py`, `oz-test.py`, `uretici.py`, `senaryolar/` (kendi kodun — gereken kadar); `docs/erp/MUHASEBELESTIRME-KURAL-KITABI-EK-2B.md` (yalnız madde 24, 28, 32, 35 — gereken kadar).

{YASAKLAR}## İş (sırayla)
0. KURAL BAŞINA YORUM (KODDAN ÖNCE, AYRI commit — ders 40): `KARARLAR.md`'ye yeni '## 54. 2.5.3 — Cari kâhini bakımı 42 …' bölümü (Y42-1 …). Girdinin her maddesi (1.1–1.5; §2–§4 tek satır) için: modelde bugün ne var, ne değişir, hangi alan SUS'tan çıkar ya da SUS'a döner, hangi eski beklenti değişir (eski → yeni, karar adıyla), kararın hangi sözüne dayanır; zaten işlenmişse 'zaten var — §X'; konusu modelde / dilde yoksa 'kapsam dışı — <neden>' (DENENMEYEN). 1.2'nin kilit kalktıktan sonraki hâli ve 'Fazlasını Avans Yaz'lı hâli, 1.3'ün 1.6 sınıfında kalan alt hâli, 1.4 / 1.5'in dildeki karşılığı (var / yok) için okumanın tek mi iki mi olduğu gerekçesiyle BU commit'te.
1. MODEL: 1.1 (SUS kalkar — artan carinin avansı, kilit kalkınca da), 1.2 (kart küçülmez AYNEN; karttan tahsilat sınırı görünen Kalan), 1.3 (SUS kalkar — kart Toplam / Ödenen değerle; 'Taksitte' SUS AYNEN), 1.4 (S118 B — dilde varsa), 1.5 (kapalı karta RET, düzenlenmiş kartta sınır — dilde varsa). Var olan alanların anlamı değişiyorsa 'SÜRÜCÜ İÇİN'de alan alan yaz. Yeni dil adımı / alanı YOK (girdi §4).
2. ELLE SENARYOLAR: girdinin örnekleri: 1.1 (k40-05'in kurgusu; kilidin sonradan kalktığı hâl bakım 41 senaryolarında yoksa yeni senaryo), 1.2 (k40-16'nın kurgusu + sınır kenarı: Kalan'a eşit tutar KABUL, bir kuruş fazlası RET), 1.3 (k40-02'nin kurgusu), 1.4 (k41-06'nın 20.01 adımı 'Fazlasını Avans Yaz' ile — dilde varsa), 1.5 (kapalı karta tahsilat RET; düzenlenmiş kartta iki sınırın ARASINA düşen tutar — dilde varsa). Soru metnindeki sayılar kararın kendi örnekleridir: ELLE yeniden hesapla, tutmazsa farkı yaz. Beklenenler ELLE (model koşulmadan; hesap yorumda). Her kabul verisi AYIRT EDİCİ (ders 59): her senaryonun yorumunda 'hangi yanlış kod bu testi geçerdi?' sorusunun yazılı yanıtı (girdideki 'Ayırt edici' satırları en azını söyler). İki saat dilimine duyarlı tarih seç (gece yarısı İstanbul ↔ UTC; ders 13).
3. ÖZ TEST + MUTASYON: her yeni / değişen kuralın tersi en az bir mutant — en az: 1.1'de artan iade belgesinde açık (şık A); 1.1'de kilit kalkınca artan belgeye döner; 1.2'de sınır kart tutarı − karttan alınan (bakım 41'in hâli); 1.2'de kart küçülür (şık C); 1.2'de sınır kenarı (eşit tutar RET); 1.3'te kart iade kadar kesilir (şık B: Toplam 0 / Ödenen 0); 1.4'te tamamı karta (şık B) — dilde varsa; 1.5'te kapalı karta tahsilat kabul ve sınır ilk tutara göre (şık B) — dilde varsa. Her biri en az bir testte BEKLENEN NEDENLE kırmızı (iletisi okunur — ders 38). Yeni mutantlar iki saat diliminde, ayrı ayrı. Önceki bakımların mutantlarının hâlâ öldüğü TAM mutasyonda (İş 6).
4. ESKİ KÂHİN KIRMIZISI: değişiklikten ÖNCE `mkdir -p {SP}/kb1b/eski && git archive HEAD test/bagimsiz/cari | tar -x -C {SP}/kb1b/eski/` (yalnız kâhin dosyaları; benzersiz klasör — ders 23, 25; DİSKTE); yeni / değişen senaryolar eski modelde BEKLENEN NEDENLE kırmızı ya da (SUS'lu sınıf olduğu için) 'eski modelde SUS — değer yok' — İKİ saat diliminde; her birinin nedeni yazılır. Her senaryo AYRI süreçte koşulur (biri çökerse öbürleri yine koşar); koşulan senaryo sayısı = yeni + değişen senaryo sayısı (ikisi de rapora). → ANA YANIT: buraya kadar commit + yedek dalı + rapor taslağı.
5. G3: bakım 41'e göre (taban {TABAN_B}) değişen / yeni / kalkan beklenenler senaryo senaryo, beş kipte; girdinin maddelerinin alanları DIŞINDA BEKLENMEYEN 0. SUS'tan çıkan ve SUS'a dönen her anahtar adıyla ve maddesiyle (1.1: k40-05 … -08 ve rastgele bölüm; 1.2: kapsayan kart senaryoları; 1.3: d82, k40-02 … -04 — ayrı tablolar). Eski kiplerde değer değişiyorsa nedeniyle (bakım 41'deki tek bilinçli sapma KS39-1'di).
6. TOPLU SORULAR + TAM MUTASYON: kararların söylemediği HER alt durum raporun 'KULLANICIYA SORULMALI' bölümünde TEK listede (durum, en küçük örnek, iki okuma, her okumada bakiye / açık taksit / gecikmiş / kart sütunları; çok uç durumsa üçüncü seçenek 'Uç durum böyle kalsın (BİLİNEN SINIR)'; 'Yaygın programlarda nasıl' — belgesi okunmadıysa 'okunmadı'); o alanlarda SUS. Bakım 41'de sorulanları YİNELEME. TAM mutasyon EN SONDA bir kez, YALNIZ TZ=UTC (İstanbul'u ana oturum koşar), parçalara bölünmüş (aşağıda); bakım 41'deki tamamlayıcı tarama (her elle senaryo × beş kip) da — YAŞAYAN hükmü birleşik sonuçtan.
7. Yalnız süre kalırsa: KARARLAR'ın 'DENENMEYEN / BİLİNEN SINIRLAR'ı bu bakıma göre.

{YONTEM}{kurallar('kb1b', kod=False, taban=TABAN_B)}

## Rapor (son iletin; Türkçe; kısa cümle, madde, tablo)
EN BAŞTA 'ANA YANIT HAZIR' satırı ve beş-altı cümlelik sonuç. Sonra: madde madde yorum (1.1–1.5; 'zaten var' ve 'kapsam dışı' olanlar dahil; §2–§4 tek satır); 1.2 / 1.3 / 1.4 / 1.5'te okumanın tek / iki olduğu ve gerekçesi; SÜRÜCÜ İÇİN (anlamı değişen alanlar, alan alan; değişmediyse 'değişmedi'; 1.4 / 1.5 dilde yoksa satırları); SUS'tan çıkan ve SUS'a dönen anahtarların TAM listesi (senaryo + anahtar + madde); yeni / değişen elle senaryolar ve DERS 59 TABLOSU; mutant tablosu (iki TZ; tam mutasyonun UTC parçaları ve tamamlayıcı tarama); eski kâhin kırmızısı tablosu (iki TZ, nedenleriyle; koşulan senaryo sayısı); G3 özeti (beklenmeyen 0 mı); KULLANICIYA SORULMALI (numaralı, öneriyle); BAŞ MİMAR KARARI GEREKİYOR; SONRAKİ SÜRÜME; DOĞRULANMADI; DENENMEYEN; commit listesi; yedek dalının ucu; ana oturumun yeniden koşacağı komutlar (öz test iki TZ, yeni mutant aralığı, eski kâhin kırmızısı betiği).
"""

for _s in ('t253-', 'BM-253', 'D BM-', 'P1b', 'program.mjs', 'kb1-kararlar', 'kb1-rapor', 'kb1/'):
    assert _s not in KB1B, 'görev metninde yasak söz: ' + _s

if __name__ == '__main__':
    for ad, metin in (('kb1b-kararlar.md', KARARLAR), ('kb1b-istem.txt', KB1B)):
        yol = ANA + '/' + DEVAM + '/' + ad
        open(yol, 'w', encoding='utf-8').write(metin)
        print('yazıldı', yol, len(metin), 'karakter', metin.count('\n') + 1, 'satır')
