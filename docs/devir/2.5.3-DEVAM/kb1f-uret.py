#!/usr/bin/env python3
# 2.5.3 KB-1f — CARİ KÂHİNİ BAKIMI 46: karar girdisi + görev metni (ana oturum, 18.12.2026).
# Dayanak: kullanıcı 18.12.2026 AYNEN "Önerilerini uygula" (2.5.3 iş listesi D BM-253-SORU-P1C) — iki kullanıcı kararının çelişkisi (S-P1B2-2) = A.
# TOPLU KÂHİN BAKIMI: tek yanıt, tek bakım. Kodu GÖRMEYEN ajan (ders 5, 40). Karar metni ana oturumun yazdığı özet (program adı yok).
# Bakım 41'in görev metninin (kb1-uret.py) Yasaklar / Yöntem bölümleri ad değiştirilerek kullanılır (kb1e-uret.py ile aynı yol).
# Çalıştır (depo kökünden): python3 -I docs/devir/2.5.3-DEVAM/kb1f-uret.py  → kb1f-kararlar.md + kb1f-istem.txt
import re
import subprocess

ANA = "/home/user/ofis---y-netimi"
NS = {'__name__': 'kb1f'}
exec(open(ANA + '/docs/devir/2.5.3-DEVAM/kb1-uret.py', encoding='utf-8').read(), NS)
SP, DEVAM = NS['SP'], NS['DEVAM']
KURALLAR_KULLANICI, kurallar = NS['KURALLAR_KULLANICI'], NS['kurallar']
KB1 = NS['KB1']

TABAN_E = '064532442'      # bakım 45'in (KB-1e) son commit'i (yedek dalı ucu claude/ajan-253-kb1e)
SON_KARAR_E = 'f99750c2f'  # test/bagimsiz/cari/KARARLAR.md'nin TABAN_E'deki son commit'i
SON_MODEL_E = '5161377bc'  # test/bagimsiz/cari/model.py'nin TABAN_E'deki son commit'i


def git(*a):
    return subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True, check=True).stdout


assert git('log', '--format=%h', '--abbrev=9', '-1', TABAN_E, '--', 'test/bagimsiz/cari/KARARLAR.md').strip() == SON_KARAR_E
assert git('log', '--format=%h', '--abbrev=9', '-1', TABAN_E, '--', 'test/bagimsiz/cari/model.py').strip() == SON_MODEL_E
_k = git('show', TABAN_E + ':test/bagimsiz/cari/KARARLAR.md')
assert '\n## 57. 2.5.3 — Cari kâhini bakımı 45' in _k and '\n## 58.' not in _k, 'KARARLAR son bölümü 57 değil'
_d = git('show', TABAN_E + ':test/bagimsiz/cari/senaryolar/d78-c5c-s-k3-2-geri-alinmamis-kilit-gunu.json')
assert '"k2:fatura:TF2:acik": 28000' in _d and '"k2:hareket:tb:kalan": 124540' in _d and '"k2:cari:T:gecikmis": 28000' in _d

KARARLAR = """# CARİ KÂHİNİ BAKIMI 46 — KARAR GİRDİSİ (2.5.3; iki kullanıcı kararının çelişkisinin yanıtı; ana oturum yazdı, 18.12.2026)

Bu dosya bu bakımın TEK yeni karar kaynağıdır (CLAUDE.md ders 5, 40, 43). Önceki kararlar YALNIZ kâhinin kendi belgelerinden okunur (`test/bagimsiz/cari/KARARLAR.md` — son bakım 45 = §57).
OKUMA KURALI (bağlayıcı): §1'deki soru metni ana oturumun kullanıcıya sorduğu metnin kâhin diline çevrilmiş hâlidir (senaryo ve kural adları SENİN belgelerine işaret eder). Seçilmeyen şıkkın
cümlesi kural kaynağı DEĞİLDİR; kural, seçilen şıkkın kendi cümlesidir. "KÂHİNE DÜŞEN" satırı ana oturumun kısa yorumudur — seçilen şıkkın cümlesiyle çelişirse ŞIKKIN cümlesi geçer, farkı
raporda yaz. Örnek sayıları ELLE yeniden hesaplarsın; tutmazsa kuralın metnine göre hesapladığını yaz, farkı raporda göster. Bir kuralın iki okuması çıkarsa KODLAMA — raporda
"KULLANICIYA SORULMALI" (o alanlarda SUS). Konusu modelde ya da dilde HİÇ olmayan madde yalnız belgene yazılır (DENENMEYEN, nedeniyle).

## 0. Yanıtın dayanağı (kullanıcının kendi iletisi, AYNEN)
- 18.12.2026, AYNEN: "Önerilerini uygula" — aşağıdaki sorunun ÖNERİSİ (A) seçildi.

## 1. Soru metni, yanıt, KÂHİNE DÜŞEN

### 1.1 İki kullanıcı kararının çelişkisi = A
SORU (ders 43 — iki kararın çelişkisi): senin senaryon d78'in kurgusu — kilit 31.03 → 31.12 → 30.06'ya GERİ alınır; 15.05 tarihli tahsilat faturaya (TF) bağlıdır; TF2 408,00.
- 03.12.2026 kararı S-K3-2 = A (senin §47 Y35-12): hiç geri alınmamış 31.03 kilit günü zincirde kalır ve 15.05 bağının sınırında SAYILIR → k2'de TF2 açığı 280,00, gecikmiş 280,00.
- 12.12.2026 kararı S-K32-TEYIT = A (kullanıcı AYNEN "hepsinde önerin"; şıkkın cümlesi: "güncel kilit bağın gününü kapsar … kilit 30.06 → fatura açığı 408,00, gecikmiş 408,00"; seçilmeyen
  B: "eski sayı (kilit 31.03) 280,00"): GÜNCEL kilit (geri alınmış hâli, 30.06) bağın gününü (15.05) kapsıyorsa bağın sınırı güncel kilittir → TF2 açığı 408,00, gecikmiş 408,00.
- İki kararda da cari bakiyesi aynı.
ŞIKLAR: A (ÖNERİ) sonraki karar geçerli — 408,00; B 03.12 kararı geçerli — 280,00; C Uç durum böyle kalsın (BİLİNEN SINIR).
YANIT: A (öneri).
KÂHİNE DÜŞEN: kilit ileri alınıp sonra GERİ alındığında, bir bağın günü güncel (geri alınmış) kilidin İÇİNDEYSE o bağın sınırı GÜNCEL kilittir; hiç geri alınmamış daha eski kilit günü
(örnekte 31.03) o bağ için sınır OLMAZ. Y35-12'nin zinciri (eski günlerin zincirde kalması) bağın günü güncel kilidin DIŞINDA kalan durumlar için AYNEN sürer — yalnız bu çelişen alt hâl değişir;
değişikliğin kapsamını (hangi bağlar, hangi senaryolar) Y46-… yorumunda açıkça yaz. d78 k2: TF2 açığı 408,00, cari gecikmişi 408,00; 128,00'lik bağlı tahsilatın düştüğü yer buna göre değişir
(03.12 sorusunun B sayısı: TF2 408,00 / borç kalemi tb kalanı 1.117,40 — ELLE yeniden hesapla); cari bakiyesi DEĞİŞMEZ; k0 ve k1 (kilit henüz geri alınmamış) DEĞİŞMEZ. Ayırt edici (ders 59):
03.12 okumasını (eski günü sayan) uygulayan yanlış kod 280,00 / 1.245,40 verir; kilidin geçmişini hiç tutmayan (yalnız güncel kilide bakan) yanlış kod d78'de de 408 verir → onu ayıran
ikinci bir örnek gerekir (bağın günü güncel kilidin DIŞINDA, eski geri alınmamış günün içinde — Y35-12'nin sürdüğü kol).

## 2. ANA YANITTAN SONRA (süre hedefi içinde; kalmazsa raporun SONRAKİ SÜRÜME başlığına)
- G3 tam dökümü ve TAM mutasyon (yalnız UTC, parçalı; tamamlayıcı tarama dahil — her elle senaryo × beş kip; YAŞAYAN hükmü birleşik sonuçtan).

## 3. BU BAKIMA GİRMEYENLER
- Muhasebe kâhini (`test/bagimsiz/muhasebe/**`) — DEĞİŞMEZ ve okunmaz.
- Bakım 45 raporunun SONRAKİ SÜRÜME maddeleri — programın davranışını değiştirmez → sonraki sürüm. Rastgele üretici bu bakımda DEĞİŞMEZ.
- Bakım 41'in 1.3'ü (devirli dosya) — kapsam dışı AYNEN.

## 4. DİL
Yeni dil adımı ya da var olan adıma yeni alan EKLENMEZ. Eksik varsa: SUS + DENENMEYEN + raporda "SÜRÜCÜ İÇİN" satırı (adım adı, alanlar, anlamı, hangi kullanıcı işlemine denk geldiği —
programın ekranındaki adıyla). Var olan alanın anlamı değişiyorsa "SÜRÜCÜ İÇİN"de alan alan yazılır.
"""

YASAK_SOZ = NS['YASAK_SOZ'] + ['BM-253', 'KB-1b', 'KB-1c', 'KB-1d', 'KB-1e', 'KB-1f', 'P1b', 'P1c', 'P1d', 'P2b', TABAN_E, 'SORU-P1C', 'S-P1B2', 'ajan-253', 'yedek dal', 'kb1-', 'kb1b', 'kb1c', 'kb1d', 'kb1e', 'kb1f', 'program ', 'muhasebe kâhini ve']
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
    """Bakım 41 görev metnindeki kendi yollarını (kb1-…, /kb1/) bakım 46'ya çevirir."""
    yeni = re.sub(r'kb1(?=-kararlar|-\*|-rapor|-<ad>|/)', 'kb1f', metin)
    kalan = re.sub(r'kb1f', '', yeni)
    assert 'kb1-' not in kalan and 'kb1/' not in kalan, 'çevrilmemiş kb1 yolu kaldı'
    return yeni


YASAKLAR = kb1den(bolum_al(KB1, '## Yasaklar', '## İş (sırayla)'))
YONTEM = kb1den(bolum_al(KB1, '## Yöntem', '## Ortak kurallar'))
assert 'kb1f-kararlar.md' in YASAKLAR and 'docs/kanit/<bugünün tarihi>/kb1f-*' in YASAKLAR and 'kb1f-rapor.md' in YASAKLAR
assert f'{SP}/kb1f/kanit' in YONTEM and 'kos kb1f-<ad>' in YONTEM and 'kb1f-*' in YONTEM

KB1F = f"""Sen DestekOfis projesinde KÂHİN BAKIMI ajanısın (2.5.3): CARİ KÂHİNİ BAKIMI 46 (`test/bagimsiz/cari/`) — PARA ÇEKİRDEĞİNİN kodu görmeyen temiz oda modeli. PROGRAMIN KODUNU GÖRMEZSİN (ders 5, 40). Eforun high. Yanıtın Türkçe. Temiz bağlamla YALNIZ bu bakımın girdisini işlersin (ders 46). Muhasebe kâhinine DOKUNMAZSIN. Bu ÇOK DAR bir bakımdır: iki kullanıcı kararının çeliştiği TEK alt hâlde (d78 k2) sonraki karar geçerli olur.

{KURALLAR_KULLANICI}
KULLANICI KURALI — AJAN SÜRESİ (11.12.2026 ~07:48 UTC, AYNEN: "DÜN AKŞAM ÖZ ELEŞTİRİNDE BAHSETTİĞİN AJANLARI GEREKSİZ UZUN ÇALIŞTIRMAMA KURALINI UYGULA"): önce ANA YANIT — girdinin §1'i için İş 0–4 + rapor taslağı (hedef: başlangıçtan ≤ 30 dk — tek alt hâllik bakım; aşacaksan nedeniyle rapora yaz ve ANA YANITI yine o noktada commit + yedek dalına gönder; taslağın EN BAŞINA 'ANA YANIT HAZIR: <commit> (<saat UTC>)'); sonra girdinin §2'si ve İş 5–7 (hedef: ~40 dk daha). Ana oturum 'bitir ve raporla' derse yarım kalanı DENENMEYEN'e yazıp raporlarsın.
KULLANICI KURALI — AJANLAR TEK TEK (12.12.2026 11:02 UTC): bu oturumda aynı anda yalnız sen çalışıyorsun; yine de ana oturumun ölçüm / test koşuları sürebilir — yük kuralına uy.
Aşağıdaki ortak kurallardaki 'ANA YANIT' ve 'AJAN KOŞAR' satırları senin için şöyle okunur: düzeltme = kural yorumu + model + elle senaryolar; eski kod kırmızısı = ESKİ KÂHİN kırmızısı (İş 4); mutant = kâhin mutantları (İş 3, 6). Kâhin ↔ program karşılaştırması (`npm run test:kahin-cari`) ANA OTURUMUNDUR.
YÜK: ortam yükü 4'ü (çekirdek sayısı) aşıyorsa uzun koşu (öz test, TAM mutasyon) BAŞLATILMAZ; bekle ya da DENENMEYEN'e yaz (ana oturum koşar). `tools/kanit.mjs`'i yalnız ÇALIŞTIRIRSIN (`node tools/kanit.mjs kos <ad> -- <komut>`); kaynağını okumazsın.

## Girdi
Tek YENİ karar kaynağın: `{ANA}/{DEVAM}/kb1f-kararlar.md` (TAMAMINI oku — ana ağaçtan oku, kopyalama; başındaki OKUMA KURALI bağlayıcı). Önceki kararlar YALNIZ kâhinin kendi belgelerinden.

## Hazırlık
1. Kendi ağacında (kendi commit'in YOKKEN) `git fetch origin claude/ajan-253-kb1e && git reset --hard {TABAN_E}`; `git log --oneline -1` ile doğrula. `git log --oneline -1 -- test/bagimsiz/cari/KARARLAR.md` {SON_KARAR_E}'i, `git log --oneline -1 -- test/bagimsiz/cari/model.py` {SON_MODEL_E}'i göstermeli (kâhin bakımı 45'in son hâli); değilse DUR ve bildir. G3 tabanı {TABAN_E}. `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK). Çalışma klasörün `{SP}/kb1f` (yoksa aç; `TMPDIR={SP}/kb1f/tmp`).
2. ÖNCE oku: `CLAUDE.md` (dersler 1–60; özellikle 5, 6, 7, 13, 16, 22, 31, 38, 40, 43, 44, 52, 54, 55, 56, 59), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md`, girdi dosyası; `test/bagimsiz/cari/KARARLAR.md` (başlıklar; §47 (Y35-12 ve 'S-K3-2' düzeltmesi), §46 Y34-6, §57 TAMAMI; 'Y35-12', 'Y34-6', 'SK-65', 'd78', '441' geçen yerler — başlık + arama; uzun satırlı belgede düzenli ifadeli grep takılabilir — python ile satır satır); kendi `model.py`, `oz-test.py`, `senaryolar/` (kendi kodun — gereken kadar); bakım 44–45'in araçları `docs/kanit/2026-12-1*/kb1d-*.py`, `kb1e-*.py` (yoksa `git log` ile bul) (KENDİ araçların — kâhin ailesinin; kopyalayıp kb1f adıyla kullanabilirsin).

{YASAKLAR}## İş (sırayla)
0. KURAL BAŞINA YORUM (KODDAN ÖNCE, AYRI commit — ders 40): `KARARLAR.md`'ye yeni '## 58. 2.5.3 — Cari kâhini bakımı 46 …' bölümü (Y46-1 …). Girdinin maddesi (1.1; §2–§4 tek satır) için: modelde bugün ne var (Y35-12, Y34-6 (a)), ne değişir, hangi bağlar / senaryolar etkilenir (d78 k2 ve aynı alt hâli taşıyan başka elle senaryo varsa adıyla), hangi eski beklenti değişir (eski → yeni, karar adıyla), kararın hangi sözüne dayanır; Y35-12'nin hangi kolunun AYNEN sürdüğü. §47'deki 'Kâhinin BUGÜNKÜ okuması — S-K3-2' DÜZELTME paragrafına ve d78 tablosu satırına 'bakım 46 ile değişti' notu. Okumanın tek mi iki mi olduğu gerekçesiyle BU commit'te.
1. MODEL: 1.1 (bağın günü güncel — geri alınmış — kilidin içindeyse bağın sınırı güncel kilit; hiç geri alınmamış daha eski gün o bağ için sınır değil). Yeni dil adımı / alanı YOK (girdi §4).
2. ELLE SENARYOLAR: d78'in k2 beklenenlerini yeni kurala göre ELLE yeniden hesapla (TF2 açık, cari gecikmiş, tb kalanı; bakiye ve k0 / k1 değişmez — değişmediklerini yorumda göster); açıklama / dayanak metnini güncelle. İKİNCİ AYIRT EDİCİ örnek ZORUNLU (girdi §1.1 son cümlesi): bağın günü güncel kilidin DIŞINDA, hiç geri alınmamış eski günün içinde — Y35-12'nin sürdüğü kol (yalnız güncel kilide bakan yanlış kod burada ayrışmalı). Beklenenler ELLE (model koşulmadan; hesap yorumda). Her kabul verisi AYIRT EDİCİ (ders 59): her senaryonun yorumunda 'hangi yanlış kod bu testi geçerdi?' sorusunun yazılı yanıtı. İki saat dilimine duyarlı tarih seç (gece yarısı İstanbul ↔ UTC; ders 13).
3. ÖZ TEST + MUTASYON: kuralın tersi en az iki mutant — (a) 03.12 okuması (eski geri alınmamış gün bağın sınırı; d78 k2'de 280,00 verir); (b) kilit geçmişini yok sayan, yalnız güncel kilide bakan okuma (ikinci örnekte ayrışır). BEKLENEN NEDENLE kırmızı (iletisi okunur — ders 38). Yeni mutantlar iki saat diliminde, ayrı ayrı. Mutant 441'in hükmünü yeniden oku (hâlâ öldü mü, neden). Önceki bakımların mutantlarının hâlâ öldüğü TAM mutasyonda (İş 6).
4. ESKİ KÂHİN KIRMIZISI: değişiklikten ÖNCE `mkdir -p {SP}/kb1f/eski && git archive HEAD test/bagimsiz/cari | tar -x -C {SP}/kb1f/eski/` (yalnız kâhin dosyaları; benzersiz klasör — ders 23, 25; DİSKTE); yeni / değişen senaryolar eski modelde BEKLENEN NEDENLE kırmızı (d78 k2: 280 ↔ 408) — ikinci örnek eski modelde YEŞİL olabilir (Y35-12 kolu değişmedi; öyleyse 'eski modelde yeşil — değişmeyen kol' yaz) — İKİ saat diliminde; her birinin nedeni yazılır. Her senaryo AYRI süreçte koşulur; koşulan senaryo sayısı = yeni + değişen senaryo sayısı (ikisi de rapora). → ANA YANIT: buraya kadar commit + yedek dalı + rapor taslağı.
5. G3: bakım 45'e göre (taban {TABAN_E}) değişen / yeni / kalkan beklenenler senaryo senaryo, beş kipte; girdinin maddesinin alanları DIŞINDA BEKLENMEYEN 0. SUS'tan çıkan her anahtar adıyla ve maddesiyle.
6. TOPLU SORULAR + TAM MUTASYON: kararın söylemediği HER alt durum raporun 'KULLANICIYA SORULMALI' bölümünde TEK listede (durum, en küçük örnek, iki okuma, her okumada bakiye / açık taksit / gecikmiş / kart sütunları; çok uç durumsa üçüncü seçenek 'Uç durum böyle kalsın (BİLİNEN SINIR)'; 'Yaygın programlarda nasıl' — belgesi okunmadıysa 'okunmadı'); o alanlarda SUS. Bakım 41–45'te sorulanları YİNELEME. TAM mutasyon EN SONDA bir kez, YALNIZ TZ=UTC, parçalara bölünmüş (bakım 45'in parçalı aracı kullanılabilir); tamamlayıcı tarama (her elle senaryo × beş kip) da — YAŞAYAN hükmü birleşik sonuçtan. Yük 4'ü aşıyorsa koşma — DENENMEYEN'e yaz.
7. Yalnız süre kalırsa: KARARLAR'ın 'DENENMEYEN / BİLİNEN SINIRLAR'ı bu bakıma göre.

{YONTEM}{kurallar('kb1f', kod=False, taban=TABAN_E)}

## Rapor (son iletin; Türkçe; kısa cümle, madde, tablo)
EN BAŞTA 'ANA YANIT HAZIR' satırı ve dört-beş cümlelik sonuç. Sonra: madde madde yorum (1.1; §2–§4 tek satır); okumanın tek / iki olduğu ve gerekçesi; SÜRÜCÜ İÇİN (anlamı değişen alanlar, alan alan; değişmediyse 'değişmedi'); SUS'tan çıkan anahtarların TAM listesi (senaryo + anahtar + madde); yeni / değişen elle senaryolar ve DERS 59 TABLOSU; mutant tablosu (iki TZ; tam mutasyonun UTC parçaları ve tamamlayıcı tarama); eski kâhin kırmızısı tablosu (iki TZ, nedenleriyle; koşulan senaryo sayısı); G3 özeti (beklenmeyen 0 mı); KULLANICIYA SORULMALI (numaralı, öneriyle); BAŞ MİMAR KARARI GEREKİYOR; SONRAKİ SÜRÜME; DOĞRULANMADI; DENENMEYEN; commit listesi; yedek dalının ucu; ana oturumun yeniden koşacağı komutlar (öz test iki TZ, yeni mutant aralığı, eski kâhin kırmızısı betiği, G3, TAM mutasyon parçaları); okunan dosyalar (ders 5 beyanı — kural kayması varsa AÇIKÇA).
"""

for _s in ('t253-', 'BM-253', 'D BM-', 'P1b', 'program.mjs', 'kb1-kararlar', 'kb1-rapor', 'kb1/', 'kb1d-kararlar', 'kb1d-rapor', 'kb1e-kararlar', 'kb1e-rapor', 'P1c', 'P1d', 'S-P1B2'):
    assert _s not in KB1F, 'görev metninde yasak söz: ' + _s

if __name__ == '__main__':
    for ad, metin in (('kb1f-kararlar.md', KARARLAR), ('kb1f-istem.txt', KB1F)):
        yol = ANA + '/' + DEVAM + '/' + ad
        open(yol, 'w', encoding='utf-8').write(metin)
        print('yazıldı', yol, len(metin), 'karakter', metin.count('\n') + 1, 'satır')
