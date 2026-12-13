#!/usr/bin/env python3
# 2.5.3 KB-1e — CARİ KÂHİNİ BAKIMI 45: karar girdisi + görev metni (ana oturum, 13.12.2026).
# Dayanak: kullanıcı 13.12.2026 AYNEN "Öenirini uygula" (2.5.3 iş listesi D BM-253-SORU-9) — bakım 44'ün tek sorusu (KS44-1) = A.
# TOPLU KÂHİN BAKIMI: tek yanıt, tek bakım. Kodu GÖRMEYEN ajan (ders 5, 40). Soru metni kâhinin kendi bakım 44 raporundan AYNEN
# (git show TABAN_E). Bakım 41'in görev metninin (kb1-uret.py) Yasaklar / Yöntem bölümleri ad değiştirilerek kullanılır (kb1d-uret.py ile aynı yol).
# Çalıştır (depo kökünden): python3 -I docs/devir/2.5.3-DEVAM/kb1e-uret.py  → kb1e-kararlar.md + kb1e-istem.txt
import re
import subprocess

ANA = "/home/user/ofis---y-netimi"
NS = {'__name__': 'kb1e'}
exec(open(ANA + '/docs/devir/2.5.3-DEVAM/kb1-uret.py', encoding='utf-8').read(), NS)
SP, DEVAM = NS['SP'], NS['DEVAM']
KURALLAR_KULLANICI, kurallar = NS['KURALLAR_KULLANICI'], NS['kurallar']
KB1 = NS['KB1']

TABAN_E = '8d7e09aef'      # bakım 44'ün (KB-1d) son commit'i (yedek dalı ucu; D BM-253-KB1D-R / KB1D-YK)
SON_KARAR_E = '165c9efc5'  # test/bagimsiz/cari/KARARLAR.md'nin TABAN_E'deki son commit'i
SON_MODEL_E = '4f073362e'  # test/bagimsiz/cari/model.py'nin TABAN_E'deki son commit'i


def git(*a):
    return subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True, check=True).stdout


assert git('log', '--format=%h', '--abbrev=9', '-1', TABAN_E, '--', 'test/bagimsiz/cari/KARARLAR.md').strip() == SON_KARAR_E
assert git('log', '--format=%h', '--abbrev=9', '-1', TABAN_E, '--', 'test/bagimsiz/cari/model.py').strip() == SON_MODEL_E
_k = git('show', TABAN_E + ':test/bagimsiz/cari/KARARLAR.md')
assert '\n## 56. 2.5.3 — Cari kâhini bakımı 44' in _k and '\n## 57.' not in _k, 'KARARLAR son bölümü 56 değil'

# --- §1: bakım 44 raporunun KULLANICIYA SORULMALI bölümü (AYNEN)
R = git('show', TABAN_E + ':docs/devir/2.5.3-DEVAM/kb1d-rapor.md')
i, j = R.index('## KULLANICIYA SORULMALI'), R.index('## BAŞ MİMAR KARARI GEREKİYOR')
assert i < j
bolum = R[i:j].rstrip()
sorular = {}
for m in re.finditer(r'^\d\. \*\*KS44-(\d)\b.*?(?=^\d\. \*\*KS44-|\Z)', bolum, re.M | re.S):
    sorular[int(m.group(1))] = m.group(0).rstrip()
assert sorted(sorular) == [1], sorted(sorular)
assert 'ÖNERİ: A' in sorular[1] and '700' in sorular[1] and '600' in sorular[1] and 'k44-01' in sorular[1]

KARARLAR = f"""# CARİ KÂHİNİ BAKIMI 45 — KARAR GİRDİSİ (2.5.3; bakım 44'ün sorusu KS44-1'in yanıtı; ana oturum yazdı, 13.12.2026)

Bu dosya bu bakımın TEK yeni karar kaynağıdır (CLAUDE.md ders 5, 40, 43). Önceki kararlar YALNIZ kâhinin kendi belgelerinden okunur (`test/bagimsiz/cari/KARARLAR.md` — son bakım 44 = §56).
OKUMA KURALI (bağlayıcı): §1'deki soru metni SENİN bakım 44 raporundan AYNEN alınmıştır (içindeki senaryo ve kural adları senin belgelerine işaret eder). Seçilmeyen şıkkın cümlesi
kural kaynağı DEĞİLDİR; kural, seçilen şıkkın kendi cümlesidir. "KÂHİNE DÜŞEN" satırı ana oturumun kısa yorumudur — seçilen şıkkın cümlesiyle çelişirse ŞIKKIN cümlesi geçer, farkı raporda
yaz. Kararın kendi örnek sayılarını ELLE yeniden hesaplarsın; tutmazsa kuralın metnine göre hesapladığını yaz, farkı raporda göster. Bir kuralın iki okuması çıkarsa KODLAMA — raporda
"KULLANICIYA SORULMALI" (o alanlarda SUS). Konusu modelde ya da dilde HİÇ olmayan madde yalnız belgene yazılır (DENENMEYEN, nedeniyle).

## 0. Yanıtın dayanağı (kullanıcının kendi iletisi, AYNEN)
- 13.12.2026, AYNEN: "Öenirini uygula" — KS44-1 = A (bakım 44 raporunun KULLANICIYA SORULMALI bölümündeki tek soru; ÖNERİ).

## 1. Soru metni (senin raporundan AYNEN), yanıt, KÂHİNE DÜŞEN

### 1.1 KS44-1 = A
{sorular[1]}
YANIT: A (öneri).
KÂHİNE DÜŞEN: sınıfı bitmiş (iade iptal edilmiş), yeniden açık kalan kartta 'Tahsil Edilen' göstergesi KARTTAN ALINAN PARANIN TAMAMIDIR (örnekte 700) — bakım 44'teki 1.1 ve S154 B
gösterimiyle aynı ilke; sınıfın bitmesi bu göstergeyi küçültmez. Bu alandaki SUS KALKAR (k44-01'deki 'Tahsil Edilen' anahtarı ve aynı alt hâldeki anahtarlar DEĞERLE). Bakiye, Kalan, taksit
Ödenen'i, gecikmiş bakım 44'teki gibi DEĞİŞMEZ. Ayırt edici (ders 59): B'yi uygulayan yanlış kod 600 gösterir; ayrışan YALNIZ bu gösterge olduğundan senaryo bu sütunu ayrıca denetlemeli.

## 2. ANA YANITTAN SONRA (süre hedefi içinde; kalmazsa raporun SONRAKİ SÜRÜME başlığına)
- G3 tam dökümü ve TAM mutasyon (yalnız UTC, parçalı; tamamlayıcı tarama dahil — her elle senaryo × beş kip; YAŞAYAN hükmü birleşik sonuçtan).

## 3. BU BAKIMA GİRMEYENLER
- Muhasebe kâhini (`test/bagimsiz/muhasebe/**`) — DEĞİŞMEZ ve okunmaz.
- Bakım 44 raporunun SONRAKİ SÜRÜME maddeleri (rastgele üreticiye yeni sınıflar; G3 döküm aracının TAP özeti) — programın davranışını değiştirmez → sonraki sürüm. Rastgele üretici bu bakımda DEĞİŞMEZ.
- Bakım 41'in 1.3'ü (devirli dosya) — kapsam dışı AYNEN.

## 4. DİL
Yeni dil adımı ya da var olan adıma yeni alan EKLENMEZ. Eksik varsa: SUS + DENENMEYEN + raporda "SÜRÜCÜ İÇİN" satırı (adım adı, alanlar, anlamı, hangi kullanıcı işlemine denk geldiği —
programın ekranındaki adıyla). Var olan alanın anlamı değişiyorsa "SÜRÜCÜ İÇİN"de alan alan yazılır.
"""

YASAK_SOZ = NS['YASAK_SOZ'] + ['BM-253', 'KB-1b', 'KB-1c', 'KB-1d', 'KB-1e', 'P1b', TABAN_E, 'fazlasini', 'kart_tahsilat', 'SORU-9', 'ajan-253', 'yedek dal', 'kb1-', 'kb1b', 'kb1c', 'kb1d', 'kb1e']
for _s in YASAK_SOZ:
    assert _s not in KARARLAR, 'karar girdisinde yasak söz: ' + _s
_kural = KARARLAR[KARARLAR.index('\n## 1. '):]
for _s in ('dar kontrol', 'ajan', 'aday kapısı', 'GitHub', 'CI ', 'tam test', 'tohum'):
    assert _s not in _kural, 'kural bölümlerinde süreç sözü: ' + _s


def bolum_al(metin, bas, son):
    a = metin.index(bas)
    b = metin.index(son, a)
    return metin[a:b]


def kb1den(metin):
    """Bakım 41 görev metnindeki kendi yollarını (kb1-…, /kb1/) bakım 45'e çevirir."""
    yeni = re.sub(r'kb1(?=-kararlar|-\*|-rapor|-<ad>|/)', 'kb1e', metin)
    kalan = re.sub(r'kb1e', '', yeni)
    assert 'kb1-' not in kalan and 'kb1/' not in kalan, 'çevrilmemiş kb1 yolu kaldı'
    return yeni


YASAKLAR = kb1den(bolum_al(KB1, '## Yasaklar', '## İş (sırayla)'))
YONTEM = kb1den(bolum_al(KB1, '## Yöntem', '## Ortak kurallar'))
assert 'kb1e-kararlar.md' in YASAKLAR and 'docs/kanit/<bugünün tarihi>/kb1e-*' in YASAKLAR and 'kb1e-rapor.md' in YASAKLAR
assert f'{SP}/kb1e/kanit' in YONTEM and 'kos kb1e-<ad>' in YONTEM and 'kb1e-*' in YONTEM

KB1E = f"""Sen DestekOfis projesinde KÂHİN BAKIMI ajanısın (2.5.3): CARİ KÂHİNİ BAKIMI 45 (`test/bagimsiz/cari/`) — PARA ÇEKİRDEĞİNİN kodu görmeyen temiz oda modeli. PROGRAMIN KODUNU GÖRMEZSİN (ders 5, 40). Eforun high. Yanıtın Türkçe. Temiz bağlamla YALNIZ bu bakımın girdisini işlersin (ders 46). Muhasebe kâhinine DOKUNMAZSIN. Bu ÇOK DAR bir bakımdır: bakım 44'ün TEK SUS alt hâli değere çevrilir.

{KURALLAR_KULLANICI}
KULLANICI KURALI — AJAN SÜRESİ (11.12.2026 ~07:48 UTC, AYNEN: "DÜN AKŞAM ÖZ ELEŞTİRİNDE BAHSETTİĞİN AJANLARI GEREKSİZ UZUN ÇALIŞTIRMAMA KURALINI UYGULA"): önce ANA YANIT — girdinin §1'i için İş 0–4 + rapor taslağı (hedef: başlangıçtan ≤ 30 dk — tek alanlık bakım; aşacaksan nedeniyle rapora yaz ve ANA YANITI yine o noktada commit + yedek dalına gönder; taslağın EN BAŞINA 'ANA YANIT HAZIR: <commit> (<saat UTC>)'); sonra girdinin §2'si ve İş 5–7 (hedef: ~40 dk daha). Ana oturum 'bitir ve raporla' derse yarım kalanı DENENMEYEN'e yazıp raporlarsın.
KULLANICI KURALI — AJANLAR TEK TEK (12.12.2026 11:02 UTC): bu oturumda aynı anda yalnız sen çalışıyorsun; yine de ana oturumun ölçüm / test koşuları sürebilir — yük kuralına uy.
Aşağıdaki ortak kurallardaki 'ANA YANIT' ve 'AJAN KOŞAR' satırları senin için şöyle okunur: düzeltme = kural yorumu + model + elle senaryolar; eski kod kırmızısı = ESKİ KÂHİN kırmızısı (İş 4); mutant = kâhin mutantları (İş 3, 6). Kâhin ↔ program karşılaştırması (`npm run test:kahin-cari`) ANA OTURUMUNDUR.
YÜK: ortam yükü 4'ü (çekirdek sayısı) aşıyorsa uzun koşu (öz test, TAM mutasyon) BAŞLATILMAZ; bekle ya da DENENMEYEN'e yaz (ana oturum koşar). `tools/kanit.mjs`'i yalnız ÇALIŞTIRIRSIN (`node tools/kanit.mjs kos <ad> -- <komut>`); kaynağını okumazsın.

## Girdi
Tek YENİ karar kaynağın: `{ANA}/{DEVAM}/kb1e-kararlar.md` (TAMAMINI oku — ana ağaçtan oku, kopyalama; başındaki OKUMA KURALI bağlayıcı). Önceki kararlar YALNIZ kâhinin kendi belgelerinden.

## Hazırlık
1. Kendi ağacında (kendi commit'in YOKKEN) `git fetch origin claude/ajan-253-kb1d && git reset --hard {TABAN_E}`; `git log --oneline -1` ile doğrula. `git log --oneline -1 -- test/bagimsiz/cari/KARARLAR.md` {SON_KARAR_E}'i, `git log --oneline -1 -- test/bagimsiz/cari/model.py` {SON_MODEL_E}'i göstermeli (kâhin bakımı 44'ün son hâli); değilse DUR ve bildir. G3 tabanı {TABAN_E}. `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK). Çalışma klasörün `{SP}/kb1e` (yoksa aç; `TMPDIR={SP}/kb1e/tmp`).
2. ÖNCE oku: `CLAUDE.md` (dersler 1–60; özellikle 5, 6, 7, 13, 16, 22, 31, 38, 40, 43, 44, 52, 54, 55, 56, 59), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md`, girdi dosyası; `test/bagimsiz/cari/KARARLAR.md` (başlıklar; §56 TAMAMI; 'KS44', 'KS43', 'S154', 'Tahsil Edilen', 'k44-01' geçen yerler — başlık + arama; uzun satırlı belgede düzenli ifadeli grep takılabilir — python ile satır satır); kendi `model.py`, `oz-test.py`, `senaryolar/` (kendi kodun — gereken kadar); bakım 44'ün araçları `docs/kanit/2026-12-12/kb1d-*.py` (KENDİ araçların — kâhin ailesinin; kopyalayıp kb1e adıyla kullanabilirsin).

{YASAKLAR}## İş (sırayla)
0. KURAL BAŞINA YORUM (KODDAN ÖNCE, AYRI commit — ders 40): `KARARLAR.md`'ye yeni '## 57. 2.5.3 — Cari kâhini bakımı 45 …' bölümü (Y45-1 …). Girdinin maddesi (1.1; §2–§4 tek satır) için: modelde bugün ne var, ne değişir, hangi alan SUS'tan çıkar, hangi eski beklenti değişir (eski → yeni, karar adıyla), kararın hangi sözüne dayanır; konusu modelde / dilde yoksa 'kapsam dışı — <neden>' (DENENMEYEN). Okumanın tek mi iki mi olduğu gerekçesiyle BU commit'te.
1. MODEL: 1.1 (sınıfı bitmiş, yeniden açık kartta 'Tahsil Edilen' = karttan alınan paranın tamamı — SUS kalkar). Yeni dil adımı / alanı YOK (girdi §4).
2. ELLE SENARYOLAR: k44-01'in SUS anahtarını DEĞERE çevir; gerekiyorsa aynı alt hâlin ikinci ayırt edici örneği (ör. kilit kaldırma yoluyla biten sınıf). Soru metnindeki sayılar kararın kendi örnekleridir: ELLE yeniden hesapla, tutmazsa farkı yaz. Beklenenler ELLE (model koşulmadan; hesap yorumda). Her kabul verisi AYIRT EDİCİ (ders 59): her senaryonun yorumunda 'hangi yanlış kod bu testi geçerdi?' sorusunun yazılı yanıtı. İki saat dilimine duyarlı tarih seç (gece yarısı İstanbul ↔ UTC; ders 13).
3. ÖZ TEST + MUTASYON: kuralın tersi en az bir mutant — en az: 1.1'de gösterge karta bağlanan kısım (şık B, 600). BEKLENEN NEDENLE kırmızı (iletisi okunur — ders 38). Yeni mutant iki saat diliminde, ayrı ayrı. Önceki bakımların mutantlarının hâlâ öldüğü TAM mutasyonda (İş 6).
4. ESKİ KÂHİN KIRMIZISI: değişiklikten ÖNCE `mkdir -p {SP}/kb1e/eski && git archive HEAD test/bagimsiz/cari | tar -x -C {SP}/kb1e/eski/` (yalnız kâhin dosyaları; benzersiz klasör — ders 23, 25; DİSKTE); yeni / değişen senaryolar eski modelde BEKLENEN NEDENLE kırmızı ya da 'eski modelde SUS — değer yok' — İKİ saat diliminde; her birinin nedeni yazılır. Her senaryo AYRI süreçte koşulur; koşulan senaryo sayısı = yeni + değişen senaryo sayısı (ikisi de rapora). → ANA YANIT: buraya kadar commit + yedek dalı + rapor taslağı.
5. G3: bakım 44'e göre (taban {TABAN_E}) değişen / yeni / kalkan beklenenler senaryo senaryo, beş kipte; girdinin maddesinin alanları DIŞINDA BEKLENMEYEN 0. SUS'tan çıkan her anahtar adıyla ve maddesiyle.
6. TOPLU SORULAR + TAM MUTASYON: kararın söylemediği HER alt durum raporun 'KULLANICIYA SORULMALI' bölümünde TEK listede (durum, en küçük örnek, iki okuma, her okumada bakiye / açık taksit / gecikmiş / kart sütunları; çok uç durumsa üçüncü seçenek 'Uç durum böyle kalsın (BİLİNEN SINIR)'; 'Yaygın programlarda nasıl' — belgesi okunmadıysa 'okunmadı'); o alanlarda SUS. Bakım 41–44'te sorulanları YİNELEME. TAM mutasyon EN SONDA bir kez, YALNIZ TZ=UTC, parçalara bölünmüş (bakım 44'ün parçalı aracı kullanılabilir); tamamlayıcı tarama (her elle senaryo × beş kip) da — YAŞAYAN hükmü birleşik sonuçtan. Yük 4'ü aşıyorsa koşma — DENENMEYEN'e yaz.
7. Yalnız süre kalırsa: KARARLAR'ın 'DENENMEYEN / BİLİNEN SINIRLAR'ı bu bakıma göre.

{YONTEM}{kurallar('kb1e', kod=False, taban=TABAN_E)}

## Rapor (son iletin; Türkçe; kısa cümle, madde, tablo)
EN BAŞTA 'ANA YANIT HAZIR' satırı ve dört-beş cümlelik sonuç. Sonra: madde madde yorum (1.1; §2–§4 tek satır); okumanın tek / iki olduğu ve gerekçesi; SÜRÜCÜ İÇİN (anlamı değişen alanlar, alan alan; değişmediyse 'değişmedi'); SUS'tan çıkan anahtarların TAM listesi (senaryo + anahtar + madde); yeni / değişen elle senaryolar ve DERS 59 TABLOSU; mutant tablosu (iki TZ; tam mutasyonun UTC parçaları ve tamamlayıcı tarama); eski kâhin kırmızısı tablosu (iki TZ, nedenleriyle; koşulan senaryo sayısı); G3 özeti (beklenmeyen 0 mı); KULLANICIYA SORULMALI (numaralı, öneriyle); BAŞ MİMAR KARARI GEREKİYOR; SONRAKİ SÜRÜME; DOĞRULANMADI; DENENMEYEN; commit listesi; yedek dalının ucu; ana oturumun yeniden koşacağı komutlar (öz test iki TZ, yeni mutant aralığı, eski kâhin kırmızısı betiği, G3, TAM mutasyon parçaları); okunan dosyalar (ders 5 beyanı — kural kayması varsa AÇIKÇA).
"""

for _s in ('t253-', 'BM-253', 'D BM-', 'P1b', 'program.mjs', 'kb1-kararlar', 'kb1-rapor', 'kb1/', 'kb1d-kararlar', 'kb1d-rapor'):
    assert _s not in KB1E, 'görev metninde yasak söz: ' + _s

if __name__ == '__main__':
    for ad, metin in (('kb1e-kararlar.md', KARARLAR), ('kb1e-istem.txt', KB1E)):
        yol = ANA + '/' + DEVAM + '/' + ad
        open(yol, 'w', encoding='utf-8').write(metin)
        print('yazıldı', yol, len(metin), 'karakter', metin.count('\n') + 1, 'satır')
