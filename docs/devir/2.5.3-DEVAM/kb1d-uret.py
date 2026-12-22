#!/usr/bin/env python3
# 2.5.3 KB-1d — CARİ KÂHİNİ BAKIMI 44: karar girdisi + görev metni (ana oturum, 12.12.2026).
# Dayanak: kullanıcı 12.12.2026 AYNEN "hepsinde önerin" (2.5.3 iş listesi D BM-253-SORU-7) — bakım 43'ün iki sorusu (KS43-1, KS43-2).
# TOPLU KÂHİN BAKIMI: yanıtlar TEK bakımda. Kodu GÖRMEYEN ajan (ders 5, 40). Soru metinleri kâhinin kendi bakım 43 raporundan AYNEN
# (git show TABAN_D). Bakım 41'in görev metninin (kb1-uret.py) Yasaklar / Yöntem bölümleri ad değiştirilerek kullanılır (kb1c-uret.py ile aynı yol).
# Çalıştır (depo kökünden): python3 -I docs/devir/2.5.3-DEVAM/kb1d-uret.py  → kb1d-kararlar.md + kb1d-istem.txt
import re
import subprocess

ANA = "/home/user/ofis---y-netimi"
NS = {'__name__': 'kb1d'}
exec(open(ANA + '/docs/devir/2.5.3-DEVAM/kb1-uret.py', encoding='utf-8').read(), NS)
SP, DEVAM = NS['SP'], NS['DEVAM']
KURALLAR_KULLANICI, kurallar = NS['KURALLAR_KULLANICI'], NS['kurallar']
KB1 = NS['KB1']

TABAN_D = '22cd50715'      # bakım 43'ün (KB-1c) son commit'i (yedek dalı ucu; D BM-253-KB1C-R)
SON_KARAR_D = '465cf7b74'  # test/bagimsiz/cari/KARARLAR.md'nin TABAN_D'deki son commit'i
SON_MODEL_D = 'eea011e5c'  # test/bagimsiz/cari/model.py'nin TABAN_D'deki son commit'i


def git(*a):
    return subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True, check=True).stdout


assert git('log', '--format=%h', '--abbrev=9', '-1', TABAN_D, '--', 'test/bagimsiz/cari/KARARLAR.md').strip() == SON_KARAR_D
assert git('log', '--format=%h', '--abbrev=9', '-1', TABAN_D, '--', 'test/bagimsiz/cari/model.py').strip() == SON_MODEL_D
_k = git('show', TABAN_D + ':test/bagimsiz/cari/KARARLAR.md')
assert '\n## 55. 2.5.3 — Cari kâhini bakımı 43' in _k and '\n## 56.' not in _k, 'KARARLAR son bölümü 55 değil'

# --- §1: bakım 43 raporunun KULLANICIYA SORULMALI bölümü (AYNEN)
R = git('show', TABAN_D + ':docs/devir/2.5.3-DEVAM/kb1c-rapor.md')
i, j = R.index('## KULLANICIYA SORULMALI'), R.index('## BAŞ MİMAR KARARI GEREKİYOR')
assert i < j
bolum = R[i:j].rstrip()
sorular = {}
for m in re.finditer(r'^\d\. \*\*KS43-(\d)\b.*?(?=^\d\. \*\*KS43-|\Z)', bolum, re.M | re.S):
    sorular[int(m.group(1))] = m.group(0).rstrip()
assert sorted(sorular) == [1, 2], sorted(sorular)
assert 'ÖNERİ: A' in sorular[1] and 'ÖNERİ: A' in sorular[2]
assert '700' in sorular[1] and '600' in sorular[1] and 'k43-04' in sorular[2]

KARARLAR = f"""# CARİ KÂHİNİ BAKIMI 44 — KARAR GİRDİSİ (2.5.3; bakım 43'ün soruları KS43-1 ve KS43-2'nin yanıtı; ana oturum yazdı, 12.12.2026)

Bu dosya bu bakımın TEK yeni karar kaynağıdır (CLAUDE.md ders 5, 40, 43). Önceki kararlar YALNIZ kâhinin kendi belgelerinden okunur (`test/bagimsiz/cari/KARARLAR.md` — son bakım 43 = §55).
OKUMA KURALI (bağlayıcı): §1'deki soru metinleri SENİN bakım 43 raporundan AYNEN alınmıştır (içlerindeki senaryo ve kural adları senin belgelerine işaret eder). Seçilmeyen şıkkın cümlesi
kural kaynağı DEĞİLDİR; kural, seçilen şıkkın kendi cümlesidir. "KÂHİNE DÜŞEN" satırları ana oturumun kısa yorumudur — seçilen şıkkın cümlesiyle çelişirse ŞIKKIN cümlesi geçer, farkı raporda
yaz. Kararların kendi örnek sayılarını ELLE yeniden hesaplarsın; tutmazsa kuralın metnine göre hesapladığını yaz, farkı raporda göster. Bir kuralın iki okuması çıkarsa KODLAMA — raporda
"KULLANICIYA SORULMALI" (o alanlarda SUS). Konusu modelde ya da dilde HİÇ olmayan madde yalnız belgene yazılır (DENENMEYEN, nedeniyle).

## 0. Yanıtların dayanağı (kullanıcının kendi iletisi, AYNEN)
- 12.12.2026, AYNEN: "hepsinde önerin" — KS43-1 = A, KS43-2 = A (bakım 43 raporunun KULLANICIYA SORULMALI bölümündeki iki soru; ikisinde de ÖNERİ).

## 1. Soru metinleri (senin raporundan AYNEN), yanıt, KÂHİNE DÜŞEN

### 1.1 KS43-1 = A
{sorular[1]}
YANIT: A (öneri).
KÂHİNE DÜŞEN: kapsayan Mevcut Borç kartının kilitli iadeli sınıfında 'Fazlasını Avans Yaz'lı, görünen Kalan'ı aşan tahsilatta kartın 'Tahsil Edilen' göstergesi KARTTAN ALINAN PARANIN TAMAMIDIR
(örnekte 700) — normal kartın S154 B gösterimiyle aynı. Bu alandaki SUS KALKAR (k42-03 M5 ve aynı sınıftaki anahtarlar DEĞERLE). Bakiye, Kalan, taksit Ödenen'i, gecikmiş, iade açığı bakım 43'teki
gibi DEĞİŞMEZ. Ayırt edici (ders 59): B'yi uygulayan yanlış kod 600 gösterir; ayrışan YALNIZ bu gösterge olduğundan senaryo bu sütunu ayrıca denetlemeli.

### 1.2 KS43-2 = A
{sorular[2]}
YANIT: A (öneri).
KÂHİNE DÜŞEN: avanslı aşan tahsilat YAZILDIĞI ANDA bir kez bölünür (karta görünen Kalan kadar, fazlası avans); sınıf sonradan biterse (kilit kaldırılır ya da iade iptal edilir) bölünme DEĞİŞMEZ.
Bu alandaki SUS KALKAR (k43-04 ve aynı sınıf DEĞERLE). İade İPTALİNDE ve carinin başka açık borcu varken soru metnindeki A sayıları geçer (avans S118 B'nin tek kuyruk sırasıyla o borcu kapatır,
kartta iade kadar açık kalır) — ELLE yeniden hesapla. Ayırt edici (ders 59): kilit kaldırma örneğinde iki okuma aynı sayıyı verir → kabul verisinde iade İPTALİ + başka açık borç hâli ZORUNLU
(B'yi uygulayan yanlış kod 700'ü karta yazar, Kalan 200, borç açık).

## 2. ANA YANITTAN SONRA (süre hedefi içinde; kalmazsa raporun SONRAKİ SÜRÜME başlığına)
- G3 tam dökümü ve TAM mutasyon (yalnız UTC, parçalı; tamamlayıcı tarama dahil — her elle senaryo × beş kip; YAŞAYAN hükmü birleşik sonuçtan).

## 3. BU BAKIMA GİRMEYENLER
- Muhasebe kâhini (`test/bagimsiz/muhasebe/**`) — DEĞİŞMEZ ve okunmaz.
- Bakım 43 raporunun SONRAKİ SÜRÜME maddeleri (rastgele üreticiye yeni sınıflar; G3 döküm aracının TAP özeti) — programın davranışını değiştirmez → sonraki sürüm. Rastgele üretici bu bakımda DEĞİŞMEZ.
- Bakım 41'in 1.3'ü (devirli dosya) — kapsam dışı AYNEN.

## 4. DİL
Yeni dil adımı ya da var olan adıma yeni alan EKLENMEZ. Eksik varsa: SUS + DENENMEYEN + raporda "SÜRÜCÜ İÇİN" satırı (adım adı, alanlar, anlamı, hangi kullanıcı işlemine denk geldiği —
programın ekranındaki adıyla). Var olan alanın anlamı değişiyorsa "SÜRÜCÜ İÇİN"de alan alan yazılır.
"""

YASAK_SOZ = NS['YASAK_SOZ'] + ['BM-253', 'KB-1b', 'KB-1c', 'KB-1d', 'P1b', TABAN_D, 'fazlasini', 'kart_tahsilat', 'SORU-7', 'ajan-253', 'yedek dal', 'kb1-', 'kb1b', 'kb1c', 'kb1d']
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
    """Bakım 41 görev metnindeki kendi yollarını (kb1-…, /kb1/) bakım 44'e çevirir."""
    yeni = re.sub(r'kb1(?=-kararlar|-\*|-rapor|-<ad>|/)', 'kb1d', metin)
    kalan = re.sub(r'kb1d', '', yeni)
    assert 'kb1-' not in kalan and 'kb1/' not in kalan, 'çevrilmemiş kb1 yolu kaldı'
    return yeni


YASAKLAR = kb1den(bolum_al(KB1, '## Yasaklar', '## İş (sırayla)'))
YONTEM = kb1den(bolum_al(KB1, '## Yöntem', '## Ortak kurallar'))
assert 'kb1d-kararlar.md' in YASAKLAR and 'docs/kanit/<bugünün tarihi>/kb1d-*' in YASAKLAR and 'kb1d-rapor.md' in YASAKLAR
assert f'{SP}/kb1d/kanit' in YONTEM and 'kos kb1d-<ad>' in YONTEM and 'kb1d-*' in YONTEM

KB1D = f"""Sen DestekOfis projesinde KÂHİN BAKIMI ajanısın (2.5.3): CARİ KÂHİNİ BAKIMI 44 (`test/bagimsiz/cari/`) — PARA ÇEKİRDEĞİNİN kodu görmeyen temiz oda modeli. PROGRAMIN KODUNU GÖRMEZSİN (ders 5, 40). Eforun high. Yanıtın Türkçe. Temiz bağlamla YALNIZ bu bakımın girdisini işlersin (ders 46). Muhasebe kâhinine DOKUNMAZSIN. Bu ÇOK DAR bir bakımdır: bakım 43'ün iki SUS alt hâli değere çevrilir.

{KURALLAR_KULLANICI}
KULLANICI KURALI — AJAN SÜRESİ (11.12.2026 ~07:48 UTC, AYNEN: "DÜN AKŞAM ÖZ ELEŞTİRİNDE BAHSETTİĞİN AJANLARI GEREKSİZ UZUN ÇALIŞTIRMAMA KURALINI UYGULA"): önce ANA YANIT — girdinin §1'i için İş 0–4 + rapor taslağı (hedef: başlangıçtan ≤ 45 dk — çok dar bakım; aşacaksan nedeniyle rapora yaz ve ANA YANITI yine o noktada commit + yedek dalına gönder; taslağın EN BAŞINA 'ANA YANIT HAZIR: <commit> (<saat UTC>)'); sonra girdinin §2'si ve İş 5–7 (hedef: ~45 dk daha). Ana oturum 'bitir ve raporla' derse yarım kalanı DENENMEYEN'e yazıp raporlarsın.
KULLANICI KURALI — AJANLAR TEK TEK (12.12.2026 11:02 UTC): bu oturumda aynı anda yalnız sen çalışıyorsun; yine de ana oturumun ölçüm / test koşuları sürebilir — yük kuralına uy.
Aşağıdaki ortak kurallardaki 'ANA YANIT' ve 'AJAN KOŞAR' satırları senin için şöyle okunur: düzeltme = kural yorumu + model + elle senaryolar; eski kod kırmızısı = ESKİ KÂHİN kırmızısı (İş 4); mutant = kâhin mutantları (İş 3, 6). Kâhin ↔ program karşılaştırması (`npm run test:kahin-cari`) ANA OTURUMUNDUR.
YÜK: ortam yükü 4'ü (çekirdek sayısı) aşıyorsa uzun koşu (öz test, TAM mutasyon) BAŞLATILMAZ; bekle ya da DENENMEYEN'e yaz (ana oturum koşar). `tools/kanit.mjs`'i yalnız ÇALIŞTIRIRSIN (`node tools/kanit.mjs kos <ad> -- <komut>`); kaynağını okumazsın.

## Girdi
Tek YENİ karar kaynağın: `{ANA}/{DEVAM}/kb1d-kararlar.md` (TAMAMINI oku — ana ağaçtan oku, kopyalama; başındaki OKUMA KURALI bağlayıcı). Önceki kararlar YALNIZ kâhinin kendi belgelerinden.

## Hazırlık
1. Kendi ağacında (kendi commit'in YOKKEN) `git fetch origin claude/ajan-253-kb1c && git reset --hard {TABAN_D}`; `git log --oneline -1` ile doğrula. `git log --oneline -1 -- test/bagimsiz/cari/KARARLAR.md` {SON_KARAR_D}'i, `git log --oneline -1 -- test/bagimsiz/cari/model.py` {SON_MODEL_D}'i göstermeli (kâhin bakımı 43'ün son hâli); değilse DUR ve bildir. G3 tabanı {TABAN_D}. `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK). Çalışma klasörün `{SP}/kb1d` (yoksa aç; `TMPDIR={SP}/kb1d/tmp`).
2. ÖNCE oku: `CLAUDE.md` (dersler 1–60; özellikle 5, 6, 7, 13, 16, 22, 31, 38, 40, 43, 44, 52, 54, 55, 56, 59), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md`, girdi dosyası; `test/bagimsiz/cari/KARARLAR.md` (başlıklar; §55 TAMAMI; 'KS43', 'S154', 'S118', 'S144', 'Tahsil Edilen', 'Fazlasını Avans', 'k42-03', 'k43-04' geçen yerler — başlık + arama; uzun satırlı belgede düzenli ifadeli grep takılabilir — python ile satır satır); kendi `model.py`, `oz-test.py`, `senaryolar/` (kendi kodun — gereken kadar); bakım 43'ün araçları `docs/kanit/2026-12-12/kb1c-*.py` (KENDİ araçların — kâhin ailesinin; kopyalayıp kb1d adıyla kullanabilirsin).

{YASAKLAR}## İş (sırayla)
0. KURAL BAŞINA YORUM (KODDAN ÖNCE, AYRI commit — ders 40): `KARARLAR.md`'ye yeni '## 56. 2.5.3 — Cari kâhini bakımı 44 …' bölümü (Y44-1 …). Girdinin her maddesi (1.1–1.2; §2–§4 tek satır) için: modelde bugün ne var, ne değişir, hangi alan SUS'tan çıkar, hangi eski beklenti değişir (eski → yeni, karar adıyla), kararın hangi sözüne dayanır; konusu modelde / dilde yoksa 'kapsam dışı — <neden>' (DENENMEYEN). Okumanın tek mi iki mi olduğu gerekçesiyle BU commit'te.
1. MODEL: 1.1 ('Tahsil Edilen' = karttan alınan paranın tamamı — SUS kalkar), 1.2 (yazıldığı andaki bölünme sınıf bitince değişmez — SUS kalkar). Yeni dil adımı / alanı YOK (girdi §4).
2. ELLE SENARYOLAR: k42-03 M5'in ve k43-04'ün SUS anahtarlarını DEĞERE çevir; KS43-2 için iade İPTALİ + carinin başka açık borcu olan ayırt edici senaryo (gerekirse yeni k44-…). Soru metnindeki sayılar kararın kendi örnekleridir: ELLE yeniden hesapla, tutmazsa farkı yaz. Beklenenler ELLE (model koşulmadan; hesap yorumda). Her kabul verisi AYIRT EDİCİ (ders 59): her senaryonun yorumunda 'hangi yanlış kod bu testi geçerdi?' sorusunun yazılı yanıtı. İki saat dilimine duyarlı tarih seç (gece yarısı İstanbul ↔ UTC; ders 13).
3. ÖZ TEST + MUTASYON: her yeni kuralın tersi en az bir mutant — en az: 1.1'de gösterge kartı kapatan kısım (şık B); 1.2'de sınıf bitince yeniden bölme (şık B). Her biri en az bir testte BEKLENEN NEDENLE kırmızı (iletisi okunur — ders 38). Yeni mutantlar iki saat diliminde, ayrı ayrı. Önceki bakımların mutantlarının hâlâ öldüğü TAM mutasyonda (İş 6).
4. ESKİ KÂHİN KIRMIZISI: değişiklikten ÖNCE `mkdir -p {SP}/kb1d/eski && git archive HEAD test/bagimsiz/cari | tar -x -C {SP}/kb1d/eski/` (yalnız kâhin dosyaları; benzersiz klasör — ders 23, 25; DİSKTE); yeni / değişen senaryolar eski modelde BEKLENEN NEDENLE kırmızı ya da 'eski modelde SUS — değer yok' — İKİ saat diliminde; her birinin nedeni yazılır. Her senaryo AYRI süreçte koşulur; koşulan senaryo sayısı = yeni + değişen senaryo sayısı (ikisi de rapora). → ANA YANIT: buraya kadar commit + yedek dalı + rapor taslağı.
5. G3: bakım 43'e göre (taban {TABAN_D}) değişen / yeni / kalkan beklenenler senaryo senaryo, beş kipte; girdinin maddelerinin alanları DIŞINDA BEKLENMEYEN 0. SUS'tan çıkan her anahtar adıyla ve maddesiyle.
6. TOPLU SORULAR + TAM MUTASYON: kararların söylemediği HER alt durum raporun 'KULLANICIYA SORULMALI' bölümünde TEK listede (durum, en küçük örnek, iki okuma, her okumada bakiye / açık taksit / gecikmiş / kart sütunları; çok uç durumsa üçüncü seçenek 'Uç durum böyle kalsın (BİLİNEN SINIR)'; 'Yaygın programlarda nasıl' — belgesi okunmadıysa 'okunmadı'); o alanlarda SUS. Bakım 41–43'te sorulanları YİNELEME. TAM mutasyon EN SONDA bir kez, YALNIZ TZ=UTC, parçalara bölünmüş (bakım 43'ün parçalı aracı kullanılabilir); tamamlayıcı tarama (her elle senaryo × beş kip) da — YAŞAYAN hükmü birleşik sonuçtan. Yük 4'ü aşıyorsa koşma — DENENMEYEN'e yaz.
7. Yalnız süre kalırsa: KARARLAR'ın 'DENENMEYEN / BİLİNEN SINIRLAR'ı bu bakıma göre.

{YONTEM}{kurallar('kb1d', kod=False, taban=TABAN_D)}

## Rapor (son iletin; Türkçe; kısa cümle, madde, tablo)
EN BAŞTA 'ANA YANIT HAZIR' satırı ve beş-altı cümlelik sonuç. Sonra: madde madde yorum (1.1–1.2; §2–§4 tek satır); okumanın tek / iki olduğu ve gerekçesi; SÜRÜCÜ İÇİN (anlamı değişen alanlar, alan alan; değişmediyse 'değişmedi'); SUS'tan çıkan anahtarların TAM listesi (senaryo + anahtar + madde); yeni / değişen elle senaryolar ve DERS 59 TABLOSU; mutant tablosu (iki TZ; tam mutasyonun UTC parçaları ve tamamlayıcı tarama); eski kâhin kırmızısı tablosu (iki TZ, nedenleriyle; koşulan senaryo sayısı); G3 özeti (beklenmeyen 0 mı); KULLANICIYA SORULMALI (numaralı, öneriyle); BAŞ MİMAR KARARI GEREKİYOR; SONRAKİ SÜRÜME; DOĞRULANMADI; DENENMEYEN; commit listesi; yedek dalının ucu; ana oturumun yeniden koşacağı komutlar (öz test iki TZ, yeni mutant aralığı, eski kâhin kırmızısı betiği, G3, TAM mutasyon parçaları); okunan dosyalar (ders 5 beyanı — kural kayması varsa AÇIKÇA).
"""

for _s in ('t253-', 'BM-253', 'D BM-', 'P1b', 'program.mjs', 'kb1-kararlar', 'kb1-rapor', 'kb1/', 'kb1c-kararlar', 'kb1c-rapor'):
    assert _s not in KB1D, 'görev metninde yasak söz: ' + _s

if __name__ == '__main__':
    for ad, metin in (('kb1d-kararlar.md', KARARLAR), ('kb1d-istem.txt', KB1D)):
        yol = ANA + '/' + DEVAM + '/' + ad
        open(yol, 'w', encoding='utf-8').write(metin)
        print('yazıldı', yol, len(metin), 'karakter', metin.count('\n') + 1, 'satır')
