#!/usr/bin/env python3
# 2.5.3 KB-1c — CARİ KÂHİNİ BAKIMI 43: karar girdisi + görev metni (ana oturum, 12.12.2026).
# Dayanak: kullanıcı 12.12.2026 ~10:50 UTC AYNEN "1A 2A 3A 4A" (2.5.3 iş listesi D BM-253-SORU-5) — bakım 42'nin üç sorusu (KS42-1…3) ve
# bakım 42 raporunun 'BAŞ MİMAR KARARI GEREKİYOR' maddesinden ana oturumun sorduğu KS42-4. TOPLU KÂHİN BAKIMI: yanıtlar TEK bakımda.
# Kodu GÖRMEYEN ajan (ders 5, 40). Soru metinleri kâhinin kendi bakım 42 raporundan AYNEN (git show TABAN_C). Bakım 41'in görev metninin
# (kb1-uret.py) Yasaklar / Yöntem bölümleri ad değiştirilerek kullanılır (kb1b-uret.py ile aynı yol).
# Çalıştır (depo kökünden): python3 -I docs/devir/2.5.3-DEVAM/kb1c-uret.py  → kb1c-kararlar.md + kb1c-istem.txt
import re
import subprocess

ANA = "/home/user/ofis---y-netimi"
NS = {'__name__': 'kb1c'}
exec(open(ANA + '/docs/devir/2.5.3-DEVAM/kb1-uret.py', encoding='utf-8').read(), NS)
SP, DEVAM = NS['SP'], NS['DEVAM']
KURALLAR_KULLANICI, kurallar = NS['KURALLAR_KULLANICI'], NS['kurallar']
KB1 = NS['KB1']

TABAN_C = 'afbdac74d'      # bakım 42'nin (KB-1b) son commit'i (yedek dalı ucu; D BM-253-KB1B-R)
SON_KARAR_C = '70bdaaa9f'  # test/bagimsiz/cari/KARARLAR.md'nin TABAN_C'deki son commit'i
SON_MODEL_C = '623fe6cd7'  # test/bagimsiz/cari/model.py'nin TABAN_C'deki son commit'i


def git(*a):
    return subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True, check=True).stdout


assert git('log', '--format=%h', '--abbrev=9', '-1', TABAN_C, '--', 'test/bagimsiz/cari/KARARLAR.md').strip() == SON_KARAR_C
assert git('log', '--format=%h', '--abbrev=9', '-1', TABAN_C, '--', 'test/bagimsiz/cari/model.py').strip() == SON_MODEL_C
_k = git('show', TABAN_C + ':test/bagimsiz/cari/KARARLAR.md')
assert '\n## 54. 2.5.3 — Cari kâhini bakımı 42' in _k and '\n## 55.' not in _k, 'KARARLAR son bölümü 54 değil'

# --- §1: bakım 42 raporunun KULLANICIYA SORULMALI ve BAŞ MİMAR KARARI GEREKİYOR bölümleri (AYNEN)
R = git('show', TABAN_C + ':docs/devir/2.5.3-DEVAM/kb1b-rapor.md')
i, j, k = R.index('## KULLANICIYA SORULMALI'), R.index('## BAŞ MİMAR KARARI GEREKİYOR'), R.index('## SONRAKİ SÜRÜME')
assert i < j < k
bolum = R[i:j].rstrip()
bm = R[j + len('## BAŞ MİMAR KARARI GEREKİYOR'):k].strip()
sorular = {}
for m in re.finditer(r'^\d\. \*\*KS42-(\d)\b.*?(?=^\d\. \*\*KS42-|\Z)', bolum, re.M | re.S):
    sorular[int(m.group(1))] = m.group(0).rstrip()
assert sorted(sorular) == [1, 2, 3], sorted(sorular)
assert 'ÖNERİ: A' in sorular[1] and 'ÖNERİ: A' in sorular[2] and 'ÖNERİ: A' in sorular[3]
assert '500' in sorular[1] and '600' in sorular[1] and '550' in sorular[1]
assert 'Y41-1 (d)' in bm and 'k41-08' in bm

KARARLAR = f"""# CARİ KÂHİNİ BAKIMI 43 — KARAR GİRDİSİ (2.5.3; bakım 42'nin soruları KS42-1 … KS42-4'ün yanıtı; ana oturum yazdı, 12.12.2026)

Bu dosya bu bakımın TEK yeni karar kaynağıdır (CLAUDE.md ders 5, 40, 43). Önceki kararlar YALNIZ kâhinin kendi belgelerinden okunur (`test/bagimsiz/cari/KARARLAR.md` — son bakım 42 = §54).
OKUMA KURALI (bağlayıcı): §1'deki soru metinleri SENİN bakım 42 raporundan AYNEN alınmıştır (içlerindeki senaryo ve kural adları senin belgelerine işaret eder). İçlerindeki "2.5.1 …", "bugün …" sözleri
seçilmeyen bir şıkkın gerekçesidir — kural kaynağı DEĞİLDİR; kural, seçilen şıkkın kendi cümlesidir. "KÂHİNE DÜŞEN" satırları ana oturumun kısa yorumudur — seçilen şıkkın cümlesiyle
çelişirse ŞIKKIN cümlesi geçer, farkı raporda yaz. Kararların kendi örnek sayılarını ELLE yeniden hesaplarsın; tutmazsa kuralın metnine göre hesapladığını yaz, farkı raporda göster. Bir kuralın
iki okuması çıkarsa KODLAMA — raporda "KULLANICIYA SORULMALI" (o alanlarda SUS). Konusu modelde ya da dilde HİÇ olmayan madde yalnız belgene yazılır (DENENMEYEN, nedeniyle).

## 0. Yanıtların dayanağı (kullanıcının kendi iletisi, AYNEN)
- 12.12.2026 ~10:50 UTC, AYNEN: "1A 2A 3A 4A" — KS42-1 = A, KS42-2 = A, KS42-3 = A (bakım 42 raporunun KULLANICIYA SORULMALI bölümündeki üç soru; hepsinde ÖNERİ) ve KS42-4 = A
  (bakım 42 raporunun BAŞ MİMAR KARARI GEREKİYOR maddesi kullanıcıya soru olarak soruldu — soru metni §1.4'te; seçilen şık bugünkü kuralın AYNEN kalmasıdır).

## 1. Soru metinleri (senin raporundan AYNEN), yanıt, KÂHİNE DÜŞEN

### 1.1 KS42-1 = A
{sorular[1]}
YANIT: A (öneri).
KÂHİNE DÜŞEN: bakım 42'nin 1.2 (b) alt hâlinde (kapsayan Mevcut Borç kartı, kilit faturayı hâlâ kapsıyor, kart seçilmeden alınan paranın karta düşen payı Kalan'ı düşürmüş) karttan Taksit
Tahsilatının sınırı kartın GÖRÜNEN Kalan'ıdır (kart seçilmeden alınan paranın payı DAHİL düşülmüş sayı): aşan tutar 'Kalanı Aşan Tutar', yanıtsız RET, hiçbir satır yazılmaz; eşit tutar KABUL.
Bu alt hâldeki SUS KALKAR (k42-03 M4 ve aynı sınıftaki anahtarlar DEĞERLE). 1.2'nin ana sınıfı ve (a) / (d) alt hâlleri DEĞİŞMEZ. Ayırt edici (ders 59): B'yi uygulayan yanlış kod iki sayının
ARASINDAKİ tutarı (örnekte 550) KABUL eder (bakiye −50, Kasa +550); sınır kenarında görünen Kalan'a EŞİT tutar KABUL, bir kuruş fazlası RET — ikisi de senaryoda olmalı.

### 1.2 KS42-2 = A
{sorular[2]}
YANIT: A (öneri).
KÂHİNE DÜŞEN: bakım 42'nin 1.2 (c) alt hâlinde 'Fazlasını Avans Yaz'lı aşan Taksit Tahsilatında fazla = tutar − kartın GÖRÜNEN Kalan'ı (KS42-1 ile aynı sayı) ve carinin AVANSIDIR (S118 B'nin
tek kuyruk sırasıyla açık borçlara); kart görünen Kalan kadar tahsilatla kapanır, iade kartta kalır, iade belgesinde açık 0. Bu alt hâldeki SUS (carinin kuyruğu, iade belgesi açığı, taksit
Ödenen'i, avans) KALKAR — DEĞERLE. Bakiye / Kasa / adım durumu bakım 42'de zaten değerliydi, DEĞİŞMEZ. Ayırt edici (ders 59): B'yi uygulayan yanlış kod iade belgesinde 100 açık, taksit
Ödenen'i 700 gösterir; bakiye iki okumada aynı olduğu için iade belgesi açığı ve kart sütunları denetlenmeden ayırt EDİLMEZ; verinde avansın kapatacağı başka açık borç varsa sıra da.

### 1.3 KS42-3 = A
{sorular[3]}
YANIT: A (öneri).
KÂHİNE DÜŞEN: Kartı Kapat görmüş, sonra Yeniden Aç ile açılmış kendi kart AÇIKTIR — Taksit Tahsilatı normal sınırla (S165 A; kapsayan kart sınıfındaysa bakım 42'nin 1.2'si ve bu bakımın 1.1'i)
KABUL. Bakım 42'nin 1.5 (c) SUS'u KALKAR. 1.5 (a) (Yeniden Aç görmemiş kapalı kart → RET) ve 1.5 (b) DEĞİŞMEZ. Yeniden Aç adımı dilde YOKSA yeni adım EKLENMEZ (§4): DENENMEYEN + 'SÜRÜCÜ İÇİN'.
Ayırt edici (ders 59): B'yi uygulayan yanlış kod Yeniden Aç görmüş karta tahsilatı RET eder (Kasa ve kart Kalan ayrışır); Yeniden Aç'ı görmezden gelen yanlış kod için aynı senaryoda Yeniden Aç'tan
ÖNCEKİ bir tahsilat denemesi de RET beklenmeli.

### 1.4 KS42-4 = A (bugünkü kural AYNEN)
Senin bakım 42 raporunun 'BAŞ MİMAR KARARI GEREKİYOR' maddesi (AYNEN):
{bm}
Kullanıcıya sorulan şıklar (ana oturumun sorusu; örnek senin k41-08 senaryon): A — böyle kalsın: kilit VARKEN yazılmış iade, kilit sonradan KALKINCA kartı iade KAYDINA göre küçültür (Y41-1 (d);
örnekte Toplam 0, kart seçilmeden alınmış 300 avans); B — kilitsiz iadedeki gibi (KS41-3 = A): ödenmiş 300'lük taksit kartta kalır (Toplam 300, Ödenen 300). Avans 300 ve bakiye −300 iki
yolda da aynı.
YANIT: A.
KÂHİNE DÜŞEN: model ve beklentiler DEĞİŞMEZ (Y41-1 (d) AYNEN; k41-08 Toplam 0 AYNEN). Yalnız §55'e tek satır: iki hâlin (KS41-3 = A — kilitsiz yazılmış iade; Y41-1 (d) — kilitliyken yazılmış,
sonra kilidi kalkmış iade) FARKLI olması kullanıcı kararıdır (KS42-4 = A); öz testin bu iki değeri birbirine bağlayan bir değişmezi varsa bu kararla tutarlı olduğu yazılır. Bu madde için yeni
senaryo / mutant GEREKMEZ (476 ve 443 bakım 41 / 42'de zaten var — hâlâ öldüklerini TAM mutasyon gösterir).

## 2. ANA YANITTAN SONRA (süre hedefi içinde; kalmazsa raporun SONRAKİ SÜRÜME başlığına)
- G3 tam dökümü ve TAM mutasyon (yalnız UTC, parçalı; bakım 41'deki tamamlayıcı taramayla birlikte — her elle senaryo × beş kip; YAŞAYAN hükmü birleşik sonuçtan). Yalnız süre kalırsa
  KARARLAR'ın DENENMEYEN / BİLİNEN SINIRLAR'ı.

## 3. BU BAKIMA GİRMEYENLER
- Muhasebe kâhini (`test/bagimsiz/muhasebe/**`) — DEĞİŞMEZ ve okunmaz.
- Bakım 42 raporunun SONRAKİ SÜRÜME maddeleri (rastgele üreticiye 1.2 / 1.4 / 1.5 sınıfları; G3 döküm aracının TAP özeti) — programın davranışını değiştirmez → sonraki sürüm (kullanıcının 20.11
  'döngüye girme' kuralı). Rastgele üretici bu bakımda DEĞİŞMEZ.
- Bakım 41'in 1.3'ü (devirli dosya) — kapsam dışı AYNEN.

## 4. DİL
Yeni dil adımı ya da var olan adıma yeni alan EKLENMEZ. Eksik varsa: SUS + DENENMEYEN + raporda "SÜRÜCÜ İÇİN" satırı (adım adı, alanlar, anlamı, hangi kullanıcı işlemine denk geldiği —
programın ekranındaki adıyla). Var olan alanın anlamı değişiyorsa "SÜRÜCÜ İÇİN"de alan alan yazılır.
"""

YASAK_SOZ = NS['YASAK_SOZ'] + ['BM-253', 'KB-1b', 'KB-1c', 'P1b', TABAN_C, 'fazlasini', 'kart_tahsilat', 'SORU-5', 'ajan-253', 'yedek dal', 'kb1-', 'kb1b', 'kb1c']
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
    """Bakım 41 görev metnindeki kendi yollarını (kb1-…, /kb1/) bakım 43'e çevirir."""
    yeni = re.sub(r'kb1(?=-kararlar|-\*|-rapor|-<ad>|/)', 'kb1c', metin)
    kalan = re.sub(r'kb1c', '', yeni)
    assert 'kb1-' not in kalan and 'kb1/' not in kalan, 'çevrilmemiş kb1 yolu kaldı'
    return yeni


YASAKLAR = kb1den(bolum_al(KB1, '## Yasaklar', '## İş (sırayla)'))
YONTEM = kb1den(bolum_al(KB1, '## Yöntem', '## Ortak kurallar'))
assert 'kb1c-kararlar.md' in YASAKLAR and 'docs/kanit/<bugünün tarihi>/kb1c-*' in YASAKLAR and 'kb1c-rapor.md' in YASAKLAR
assert f'{SP}/kb1c/kanit' in YONTEM and 'kos kb1c-<ad>' in YONTEM and 'kb1c-*' in YONTEM

KB1C = f"""Sen DestekOfis projesinde KÂHİN BAKIMI ajanısın (2.5.3): CARİ KÂHİNİ BAKIMI 43 (`test/bagimsiz/cari/`) — PARA ÇEKİRDEĞİNİN kodu görmeyen temiz oda modeli. PROGRAMIN KODUNU GÖRMEZSİN (ders 5, 40). Eforun high. Yanıtın Türkçe. Temiz bağlamla YALNIZ bu bakımın girdisini işlersin (ders 46). Muhasebe kâhinine DOKUNMAZSIN (ayrı bakım, aynı anda sürebilir). Bu DAR bir bakımdır: bakım 42'nin üç SUS alt hâli değere çevrilir, dördüncü madde yalnız belgeye yazılır.

{KURALLAR_KULLANICI}
KULLANICI KURALI — AJAN SÜRESİ (11.12.2026 ~07:48 UTC, AYNEN: "DÜN AKŞAM ÖZ ELEŞTİRİNDE BAHSETTİĞİN AJANLARI GEREKSİZ UZUN ÇALIŞTIRMAMA KURALINI UYGULA"): önce ANA YANIT — girdinin §1'i için İş 0–4 + rapor taslağı (hedef: başlangıçtan ≤ 60 dk — dar bakım; aşacaksan nedeniyle rapora yaz ve ANA YANITI yine o noktada commit + yedek dalına gönder; taslağın EN BAŞINA 'ANA YANIT HAZIR: <commit> (<saat UTC>)'); sonra girdinin §2'si ve İş 5–7 (hedef: ~1 saat daha). Ana oturum 'bitir ve raporla' derse yarım kalanı DENENMEYEN'e yazıp raporlarsın.
Aşağıdaki ortak kurallardaki 'ANA YANIT' ve 'AJAN KOŞAR' satırları senin için şöyle okunur: düzeltme = kural yorumu + model + elle senaryolar; eski kod kırmızısı = ESKİ KÂHİN kırmızısı (İş 4); mutant = kâhin mutantları (İş 3, 6). Kâhin ↔ program karşılaştırması (`npm run test:kahin-cari`) ANA OTURUMUNDUR.
YÜK: ortam yükü 4'ü (çekirdek sayısı) aşıyorsa uzun koşu (öz test, TAM mutasyon) BAŞLATILMAZ; bekle ya da DENENMEYEN'e yaz (ana oturum koşar) — bakım 42 böyle yaptı, doğruydu. `tools/kanit.mjs`'i yalnız ÇALIŞTIRIRSIN (`node tools/kanit.mjs kos <ad> -- <komut>`); kaynağını okumazsın.

## Girdi
Tek YENİ karar kaynağın: `{ANA}/{DEVAM}/kb1c-kararlar.md` (TAMAMINI oku — ana ağaçtan oku, kopyalama; başındaki OKUMA KURALI bağlayıcı). Önceki kararlar YALNIZ kâhinin kendi belgelerinden.

## Hazırlık
1. Kendi ağacında (kendi commit'in YOKKEN) `git fetch origin claude/ajan-253-kb1b && git reset --hard {TABAN_C}`; `git log --oneline -1` ile doğrula. `git log --oneline -1 -- test/bagimsiz/cari/KARARLAR.md` {SON_KARAR_C}'i, `git log --oneline -1 -- test/bagimsiz/cari/model.py` {SON_MODEL_C}'i göstermeli (kâhin bakımı 42'nin son hâli); değilse DUR ve bildir. G3 tabanı {TABAN_C}. `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK). Çalışma klasörün `{SP}/kb1c` (yoksa aç; `TMPDIR={SP}/kb1c/tmp`).
2. ÖNCE oku: `CLAUDE.md` (dersler 1–60; özellikle 5, 6, 7, 13, 16, 22, 31, 38, 40, 43, 44, 52, 54, 55, 56, 59), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md`, girdi dosyası; `test/bagimsiz/cari/KARARLAR.md` (başlıklar; §54 TAMAMI — Y42-1 … ve 'kod sırasında netleşen'; §53'ün Y41-1 (d)'si; 'KS42', 'S118', 'S165', 'Kalanı Aşan', 'Fazlasını Avans', 'Kartı Kapat', 'Yeniden Aç', 'k42-03', 'k41-08' geçen yerler — başlık + arama; uzun satırlı belgede düzenli ifadeli grep takılabilir — python ile satır satır); kendi `model.py`, `oz-test.py`, `senaryolar/` (kendi kodun — gereken kadar); bakım 42'nin araçları `docs/kanit/2026-12-12/kb1b-*.py` (KENDİ araçların — kâhin ailesinin; kopyalayıp kb1c adıyla kullanabilirsin).

{YASAKLAR}## İş (sırayla)
0. KURAL BAŞINA YORUM (KODDAN ÖNCE, AYRI commit — ders 40): `KARARLAR.md`'ye yeni '## 55. 2.5.3 — Cari kâhini bakımı 43 …' bölümü (Y43-1 …). Girdinin her maddesi (1.1–1.4; §2–§4 tek satır) için: modelde bugün ne var, ne değişir, hangi alan SUS'tan çıkar, hangi eski beklenti değişir (eski → yeni, karar adıyla), kararın hangi sözüne dayanır; 1.4 için 'model değişmez — kullanıcı kararı KS42-4 = A' satırı; konusu modelde / dilde yoksa 'kapsam dışı — <neden>' (DENENMEYEN). Okumanın tek mi iki mi olduğu gerekçesiyle BU commit'te.
1. MODEL: 1.1 (1.2 (b) alt hâlinde sınır görünen Kalan — SUS kalkar), 1.2 (1.2 (c) alt hâlinde fazla = tutar − görünen Kalan, avans; iade belgesinde açık 0 — SUS kalkar), 1.3 (Yeniden Aç görmüş kart açık — normal sınırla KABUL; dilde varsa). 1.4: değişiklik YOK. Yeni dil adımı / alanı YOK (girdi §4).
2. ELLE SENARYOLAR: k42-03'ün SUS sınıflarını DEĞERE çevir (M4 → KS42-1: görünen Kalan'a eşit KABUL, bir kuruş fazlası RET, iki sayının arasındaki tutar RET; M5 → KS42-2: iade belgesi açığı, taksit Ödenen'i, avans, kuyruk; KS42-3 hâli: Yeniden Aç'tan ÖNCE RET, SONRA KABUL). Gerekiyorsa yeni senaryo (k43-…). Soru metnindeki sayılar kararın kendi örnekleridir: ELLE yeniden hesapla, tutmazsa farkı yaz. Beklenenler ELLE (model koşulmadan; hesap yorumda). Her kabul verisi AYIRT EDİCİ (ders 59): her senaryonun yorumunda 'hangi yanlış kod bu testi geçerdi?' sorusunun yazılı yanıtı (girdideki 'Ayırt edici' satırları en azını söyler). İki saat dilimine duyarlı tarih seç (gece yarısı İstanbul ↔ UTC; ders 13).
3. ÖZ TEST + MUTASYON: her yeni kuralın tersi en az bir mutant — en az: 1.1'de sınır 2.5.1'deki gibi (şık B: kart dışı pay sınırı küçültmez); 1.1'de sınır kenarı (eşit tutar RET); 1.2'de tamamı karta, artan iade belgesinde açık (şık B); 1.3'te Yeniden Aç görmüş karta RET (şık B) — dilde varsa. Her biri en az bir testte BEKLENEN NEDENLE kırmızı (iletisi okunur — ders 38). Yeni mutantlar iki saat diliminde, ayrı ayrı. Önceki bakımların mutantlarının hâlâ öldüğü TAM mutasyonda (İş 6).
4. ESKİ KÂHİN KIRMIZISI: değişiklikten ÖNCE `mkdir -p {SP}/kb1c/eski && git archive HEAD test/bagimsiz/cari | tar -x -C {SP}/kb1c/eski/` (yalnız kâhin dosyaları; benzersiz klasör — ders 23, 25; DİSKTE); yeni / değişen senaryolar eski modelde BEKLENEN NEDENLE kırmızı ya da 'eski modelde SUS — değer yok' — İKİ saat diliminde; her birinin nedeni yazılır. Her senaryo AYRI süreçte koşulur; koşulan senaryo sayısı = yeni + değişen senaryo sayısı (ikisi de rapora). → ANA YANIT: buraya kadar commit + yedek dalı + rapor taslağı.
5. G3: bakım 42'ye göre (taban {TABAN_C}) değişen / yeni / kalkan beklenenler senaryo senaryo, beş kipte; girdinin maddelerinin alanları DIŞINDA BEKLENMEYEN 0. SUS'tan çıkan her anahtar adıyla ve maddesiyle.
6. TOPLU SORULAR + TAM MUTASYON: kararların söylemediği HER alt durum raporun 'KULLANICIYA SORULMALI' bölümünde TEK listede (durum, en küçük örnek, iki okuma, her okumada bakiye / açık taksit / gecikmiş / kart sütunları; çok uç durumsa üçüncü seçenek 'Uç durum böyle kalsın (BİLİNEN SINIR)'; 'Yaygın programlarda nasıl' — belgesi okunmadıysa 'okunmadı'); o alanlarda SUS. Bakım 41 / 42'de sorulanları YİNELEME. TAM mutasyon EN SONDA bir kez, YALNIZ TZ=UTC, parçalara bölünmüş (aşağıda; bakım 42'nin parçalı aracı kullanılabilir); tamamlayıcı tarama (her elle senaryo × beş kip) da — YAŞAYAN hükmü birleşik sonuçtan. Yük 4'ü aşıyorsa koşma — DENENMEYEN'e yaz.
7. Yalnız süre kalırsa: KARARLAR'ın 'DENENMEYEN / BİLİNEN SINIRLAR'ı bu bakıma göre.

{YONTEM}{kurallar('kb1c', kod=False, taban=TABAN_C)}

## Rapor (son iletin; Türkçe; kısa cümle, madde, tablo)
EN BAŞTA 'ANA YANIT HAZIR' satırı ve beş-altı cümlelik sonuç. Sonra: madde madde yorum (1.1–1.4; 'kapsam dışı' olanlar dahil; §2–§4 tek satır); okumanın tek / iki olduğu ve gerekçesi; SÜRÜCÜ İÇİN (anlamı değişen alanlar, alan alan; değişmediyse 'değişmedi'); SUS'tan çıkan anahtarların TAM listesi (senaryo + anahtar + madde); yeni / değişen elle senaryolar ve DERS 59 TABLOSU; mutant tablosu (iki TZ; tam mutasyonun UTC parçaları ve tamamlayıcı tarama); eski kâhin kırmızısı tablosu (iki TZ, nedenleriyle; koşulan senaryo sayısı); G3 özeti (beklenmeyen 0 mı); KULLANICIYA SORULMALI (numaralı, öneriyle); BAŞ MİMAR KARARI GEREKİYOR; SONRAKİ SÜRÜME; DOĞRULANMADI; DENENMEYEN; commit listesi; yedek dalının ucu; ana oturumun yeniden koşacağı komutlar (öz test iki TZ, yeni mutant aralığı, eski kâhin kırmızısı betiği, G3, TAM mutasyon parçaları); okunan dosyalar (ders 5 beyanı — kural kayması varsa AÇIKÇA).
"""

for _s in ('t253-', 'BM-253', 'D BM-', 'P1b', 'program.mjs', 'kb1-kararlar', 'kb1-rapor', 'kb1/'):
    assert _s not in KB1C, 'görev metninde yasak söz: ' + _s

if __name__ == '__main__':
    for ad, metin in (('kb1c-kararlar.md', KARARLAR), ('kb1c-istem.txt', KB1C)):
        yol = ANA + '/' + DEVAM + '/' + ad
        open(yol, 'w', encoding='utf-8').write(metin)
        print('yazıldı', yol, len(metin), 'karakter', metin.count('\n') + 1, 'satır')
