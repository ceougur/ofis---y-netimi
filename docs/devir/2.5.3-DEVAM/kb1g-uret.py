#!/usr/bin/env python3
# 2.5.3 KB-1g — CARİ KÂHİNİ BAKIMI 47: karar girdisi + görev metni (ana oturum, 22.12.2026).
# Dayanak: kullanıcı 22.12.2026 AYNEN "Önerini uygula, kuralı geri al" (2.5.3 iş listesi D BM-253-SORU-KS413) — KS41-3 = A geri alındı.
# TOPLU KÂHİN BAKIMI: tek yanıt, tek bakım. Kodu GÖRMEYEN ajan (ders 5, 40). Karar metni ana oturumun yazdığı özet (program adı yok).
# Bakım 41'in görev metninin (kb1-uret.py) Yasaklar / Yöntem bölümleri ad değiştirilerek kullanılır (kb1f-uret.py ile aynı yol).
# Çalıştır (depo kökünden): python3 -I docs/devir/2.5.3-DEVAM/kb1g-uret.py  → kb1g-kararlar.md + kb1g-istem.txt
import re
import subprocess

ANA = "/home/user/ofis---y-netimi"
NS = {'__name__': 'kb1g'}
exec(open(ANA + '/docs/devir/2.5.3-DEVAM/kb1-uret.py', encoding='utf-8').read(), NS)
SP, DEVAM = NS['SP'], NS['DEVAM']
KURALLAR_KULLANICI, kurallar = NS['KURALLAR_KULLANICI'], NS['kurallar']
KB1 = NS['KB1']

TABAN_F = 'f73cd0280'      # bakım 46'nın (KB-1f) son commit'i (yedek dalı ucu claude/ajan-253-kb1f)
SON_KARAR_F = '401f6f197'  # test/bagimsiz/cari/KARARLAR.md'nin TABAN_F'deki son commit'i
SON_MODEL_F = 'bbec0f4f5'  # test/bagimsiz/cari/model.py'nin TABAN_F'deki son commit'i


def git(*a):
    return subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True, check=True).stdout


assert git('log', '--format=%h', '--abbrev=9', '-1', TABAN_F, '--', 'test/bagimsiz/cari/KARARLAR.md').strip() == SON_KARAR_F
assert git('log', '--format=%h', '--abbrev=9', '-1', TABAN_F, '--', 'test/bagimsiz/cari/model.py').strip() == SON_MODEL_F
_k = git('show', TABAN_F + ':test/bagimsiz/cari/KARARLAR.md')
assert '\n## 58. 2.5.3 — Cari kâhini bakımı 46' in _k and '\n## 59.' not in _k, 'KARARLAR son bölümü 58 değil'
_d = git('show', TABAN_F + ':test/bagimsiz/cari/senaryolar/k42-04-c5c-ks41-3-odenmis-taksit-kartta-kalir.json')
assert '"k1:kart:fatura:FAB2:toplam": 30000' in _d and '"k1:kart:fatura:FAB5:toplam": 30000' in _d

KARARLAR = """# CARİ KÂHİNİ BAKIMI 47 — KARAR GİRDİSİ (2.5.3; kullanıcı KS41-3 = A kararını GERİ ALDI; ana oturum yazdı, 22.12.2026)

Bu dosya bu bakımın TEK yeni karar kaynağıdır (CLAUDE.md ders 5, 40, 43). Önceki kararlar YALNIZ kâhinin kendi belgelerinden okunur (`test/bagimsiz/cari/KARARLAR.md` — son bakım 46 = §58).
OKUMA KURALI (bağlayıcı): §1'deki soru metni ana oturumun kullanıcıya sorduğu metnin kâhin diline çevrilmiş hâlidir (senaryo ve kural adları SENİN belgelerine işaret eder). Seçilmeyen şıkkın
cümlesi kural kaynağı DEĞİLDİR; kural, seçilen şıkkın kendi cümlesidir. "KÂHİNE DÜŞEN" satırı ana oturumun kısa yorumudur — seçilen şıkkın cümlesiyle çelişirse ŞIKKIN cümlesi geçer, farkı
raporda yaz. Örnek sayıları ELLE yeniden hesaplarsın; tutmazsa kuralın metnine göre hesapladığını yaz, farkı raporda göster. Bir kuralın iki okuması çıkarsa KODLAMA — raporda
"KULLANICIYA SORULMALI" (o alanlarda SUS). Konusu modelde ya da dilde HİÇ olmayan madde yalnız belgene yazılır (DENENMEYEN, nedeniyle).

## 0. Yanıtın dayanağı (kullanıcının kendi iletisi, AYNEN)
- 22.12.2026, AYNEN: "Önerini uygula, kuralı geri al" — aşağıdaki sorunun ÖNERİSİ (A) seçildi. Bu yanıt, kullanıcının 12.12.2026'daki KS41-3 = A yanıtının (senin §54 Y42-3) YERİNE geçer.

## 1. Soru metni, yanıt, KÂHİNE DÜŞEN

### 1.1 KS41-3: 'ödenmiş taksit kartta kalır' kuralı geri alındı
SORU: iade sonrası ödenmiş taksit kartta kalsın mı? Kurgu senin k42-04 AB2'n: taksitli satış F 900 (3 × 300), kart SEÇİLMEDEN alınmış 300 (1. taksiti kapatır), eski borç D 1.000, F'nin tamamı iade.
ŞIKLAR:
- A (ÖNERİ): kural geri alınır, iade kartı 2.5.2'deki gibi küçültür (örnekte kart Toplam 0 / Ödenen 0 / Kalan 0; ödenen 300 cari hesapta durur). Bakiye 700, gecikmiş 700.
- B: 12.12'deki kural kalır (örnekte kart Toplam 300 / Ödenen 300 / Kalan 0).
- C: böyle kalsın (BİLİNEN SINIR).
Sorunun kullanıcıya gösterilen ikinci örneği (aynı kurgunun DEVAMI — ödeme sonradan kalkarsa): kart seçilmeden alınmış 300 silinir (ya da çek karşılıksız çıkar). A'da iade edilmiş mal yeniden
borç OLMAZ: kart Toplam 0 / Kalan 0, borç yalnız D 1.000 → bakiye 1.000, gecikmiş 1.000. (B'de kart Kalan 300 gösteriyordu — geri almanın nedenlerinden biri budur.)
YANIT: A.
Geri almayla yürürlüğe giren cümle, KS41-3'ün o günkü B şıkkıdır (senin bakım 41 raporundan AYNEN): "kart iade kadar kesilir — Toplam 0, Ödenen 0, Kalan 0; 1. taksite yatan 300 bağsız sayılır → D'yi kapatır."
KÂHİNE DÜŞEN:
(a) Y42-3 ve onun §54'teki "tek okuma — A" hükmü KALKAR. Yeni kural: taksitli faturaya yazılan iade, faturanın kendi kartını iade tutarı kadar küçültür. Küçültme hesabında bir taksitin 'açık' kısmı =
    taksit − KARTTAN alınmış para (kartın kendi tahsilatı). Kart SEÇİLMEDEN alınmış para bu hesapta taksiti kapatmış SAYILMAZ ("bağsız sayılır"): kapattığı taksit iadeye rağmen kartta TUTULMAZ. O para
    serbest kalır: carinin öbür açık borcuna, yoksa avansına gider (iade belgesinde açık görünmez — KS41-1 = B / S-D82-1 = A AYNEN).
(b) DEĞİŞMEYENLER: kartın KENDİ tahsilatı (karttan alınmış para) kartta kalır — karar (4) / 2B-S3 = A ("AÇIK taksitten küçültür") + §36 Y24-4 AYNEN; B şıkkının cümlesi yalnız "bağsız sayılır" dediği
    para içindir (k42-04 AB5: kendi kartına 300 → Toplam 300); parası geri verilen iadede kart değişmez (karar (4) 2B-S3 = A);
    iadenin hangi taksitten başlayarak küçülttüğü (sıra); bakiye, gecikmiş, Kalan, fatura / iade / D açıkları (iade anında iki şıkta AYNI). Dönem Kilidi hâlâ DURURKEN kart küçülmez (S-KS35-2 = A /
    S-KLDK-2 = A AYNEN; Toplam 900).
(c) KAPSAM — ana oturumun yorumu (kullanıcıya bu bakımla aynı anda yazılıyor; itirazı olursa bu madde yeniden açılır): aynı kural, iade Dönem Kilidi VARKEN yazılıp kilit sonradan KALKMIŞ (ya da faturanın gününden önceye alınmış) hâlde de geçerlidir. Dayanağı:
    seçilen şıkkın cümlesi ("iade kartı 2.5.2'deki gibi küçültür") kilit ayrımı yapmaz; KS42-4 = A'nın kullanıcıya gösterilen kendi örneği (senin k41-08'in) kilit kalkınca Toplam 0'dır; KS42-4'ün
    seçilmeyen B şıkkı ("kilitsiz iadedeki gibi, ödenmiş taksit kartta kalır") geri alınan kurala dayanıyordu. Y41-1 (d)'nin KAYDI yine hangi taksitlerin kesildiğini söyler; kaydın DIŞINDA kalan iade
    artanı da kart seçilmeden alınmış parayla kapanmış taksiti karttan çıkarır. Kilit yeniden konunca kartın geri büyümesi AYNEN (k42-01 k3: 900). Bu yorum seçilen şıkkın cümlesiyle çelişiyorsa
    yaz ve KODLAMA.
(d) Kararın söylemediği alt hâl (ör. faturaya bağlanmış ama karttan alınmamış para) bugünkü değerinde kalır, raporda tek satırla listelenir; kodlanmaz.
Hangi senaryoların ve anahtarların değiştiğini SEN bulursun (liste verilmez); bulduğun tam listeyi raporda yaz.

## 2. YENİ ELLE SENARYO (zorunlu)
Sorunun ikinci örneği (ödeme sonradan kalkar) bugün hiçbir elle senaryonda yok. Yeni bir elle senaryoya yaz: (i) kilit hiç yokken, (ii) iade kilit varken yazılmış, kilit sonra kalkmış; ikisinde de kart
seçilmeden alınmış 300 iadeden SONRA silinir. Beklenen ELLE: silmeden önce kart Toplam 0 / Kalan 0, bakiye 700, gecikmiş 700; silmeden sonra kart Toplam 0 / Kalan 0, bakiye 1.000, gecikmiş 1.000.
Dilinde karşılıksız çek adımı VARSA üçüncü cari de ekle (aynı sayılar); yoksa DENENMEYEN.

## 3. BU BAKIMA GİRMEYENLER
- Muhasebe kâhini (`test/bagimsiz/muhasebe/**`) — DEĞİŞMEZ ve okunmaz.
- Önceki bakımların SONRAKİ SÜRÜME maddeleri. Rastgele üretici bu bakımda DEĞİŞMEZ.
- Bakım 41'in 1.3'ü (devirli dosya) — kapsam dışı AYNEN.

## 4. DİL
Yeni dil adımı ya da var olan adıma yeni alan EKLENMEZ. Eksik varsa: SUS + DENENMEYEN + raporda "SÜRÜCÜ İÇİN" satırı (adım adı, alanlar, anlamı, hangi kullanıcı işlemine denk geldiği —
programın ekranındaki adıyla). Var olan alanın anlamı değişiyorsa "SÜRÜCÜ İÇİN"de alan alan yazılır.
"""

YASAK_SOZ = NS['YASAK_SOZ'] + ['BM-253', 'KB-1b', 'KB-1c', 'KB-1d', 'KB-1e', 'KB-1f', 'KB-1g', 'P1b', 'P1c', 'P1d', 'P2b', TABAN_F, 'SORU-KS413', 'S-KS413', 'ajan-253', 'yedek dal', 'kb1-', 'kb1b', 'kb1c', 'kb1d', 'kb1e', 'kb1f', 'kb1g', 'program ', 'muhasebe kâhini ve']
for _s in YASAK_SOZ:
    assert _s not in KARARLAR, 'karar girdisinde yasak söz: ' + _s
_kural = KARARLAR[KARARLAR.index('\n## 1. '):]
for _s in ('dar kontrol', 'ajan', 'aday kapısı', 'GitHub', 'CI ', 'tam test', 'tohum', 'Uzun Doğrulama'):
    assert _s not in _kural, 'kural bölümlerinde süreç sözü: ' + _s


def bolum_al(metin, bas, son):
    a = metin.index(bas)
    b = metin.index(son, a)
    return metin[a:b]


def kb1den(metin):
    """Bakım 41 görev metnindeki kendi yollarını (kb1-…, /kb1/) bakım 47'ye çevirir."""
    yeni = re.sub(r'kb1(?=-kararlar|-\*|-rapor|-<ad>|/)', 'kb1g', metin)
    kalan = re.sub(r'kb1g', '', yeni)
    assert 'kb1-' not in kalan and 'kb1/' not in kalan, 'çevrilmemiş kb1 yolu kaldı'
    return yeni


YASAKLAR = kb1den(bolum_al(KB1, '## Yasaklar', '## İş (sırayla)'))
YONTEM = kb1den(bolum_al(KB1, '## Yöntem', '## Ortak kurallar'))
assert 'kb1g-kararlar.md' in YASAKLAR and 'docs/kanit/<bugünün tarihi>/kb1g-*' in YASAKLAR and 'kb1g-rapor.md' in YASAKLAR
assert f'{SP}/kb1g/kanit' in YONTEM and 'kos kb1g-<ad>' in YONTEM and 'kb1g-*' in YONTEM

KB1G = f"""Sen DestekOfis projesinde KÂHİN BAKIMI ajanısın (2.5.3): CARİ KÂHİNİ BAKIMI 47 (`test/bagimsiz/cari/`) — PARA ÇEKİRDEĞİNİN kodu görmeyen temiz oda modeli. PROGRAMIN KODUNU GÖRMEZSİN (ders 5, 40). Eforun high. Yanıtın Türkçe. Temiz bağlamla YALNIZ bu bakımın girdisini işlersin (ders 46). Muhasebe kâhinine DOKUNMAZSIN. Bu DAR bir bakımdır: kullanıcı KS41-3 = A kararını geri aldı; kart seçilmeden alınmış parayla kapanmış taksit iadeden sonra kartta KALMAZ.

{KURALLAR_KULLANICI}
KULLANICI KURALI — AJAN SÜRESİ (11.12.2026 ~07:48 UTC, AYNEN: "DÜN AKŞAM ÖZ ELEŞTİRİNDE BAHSETTİĞİN AJANLARI GEREKSİZ UZUN ÇALIŞTIRMAMA KURALINI UYGULA"): önce ANA YANIT — İş 0–4 + rapor taslağı (hedef: başlangıçtan ≤ 40 dk; aşacaksan nedeniyle rapora yaz ve ANA YANITI yine o noktada commit + yedek dalına gönder; taslağın EN BAŞINA 'ANA YANIT HAZIR: <commit> (<saat UTC>)'); sonra İş 5–6 (hedef: ~20 dk daha). TAM mutasyon ve tamamlayıcı tarama ANA OTURUMUNDUR — KOŞMAZSIN. Ana oturum 'bitir ve raporla' derse yarım kalanı DENENMEYEN'e yazıp raporlarsın.
KULLANICI KURALI — AJANLAR TEK TEK (12.12.2026 11:02 UTC): bu oturumda aynı anda yalnız sen çalışıyorsun; ana oturumun test koşuları sürüyor — yük kuralına uy.
Aşağıdaki ortak kurallardaki 'ANA YANIT' ve 'AJAN KOŞAR' satırları senin için şöyle okunur: düzeltme = kural yorumu + model + elle senaryolar; eski kod kırmızısı = ESKİ KÂHİN kırmızısı (İş 4); mutant = kâhin mutantları (İş 3). Kâhin ↔ program karşılaştırması (`npm run test:kahin-cari`) ANA OTURUMUNDUR.
YÜK: ana oturumun koşuları yüzünden yük 4'ün biraz üstünde olabilir; öz test (dakikalar) yük ≤ 6 iken koşulur, üstündeyse bekle. `tools/kanit.mjs`'i yalnız ÇALIŞTIRIRSIN (`node tools/kanit.mjs kos <ad> -- <komut>`); kaynağını okumazsın.

## Girdi
Tek YENİ karar kaynağın: `{ANA}/{DEVAM}/kb1g-kararlar.md` (TAMAMINI oku — ana ağaçtan oku, kopyalama; başındaki OKUMA KURALI bağlayıcı). Önceki kararlar YALNIZ kâhinin kendi belgelerinden.

## Hazırlık
1. Kendi ağacında (kendi commit'in YOKKEN) `git fetch origin claude/ajan-253-kb1f && git reset --hard {TABAN_F}`; `git log --oneline -1` ile doğrula. `git log --oneline -1 -- test/bagimsiz/cari/KARARLAR.md` {SON_KARAR_F}'i, `git log --oneline -1 -- test/bagimsiz/cari/model.py` {SON_MODEL_F}'i göstermeli (kâhin bakımı 46'nın son hâli); değilse DUR ve bildir. G3 tabanı {TABAN_F}. `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK). Çalışma klasörün `{SP}/kb1g` (yoksa aç; `TMPDIR={SP}/kb1g/tmp`).
2. ÖNCE oku: `CLAUDE.md` (dersler; özellikle 5, 6, 7, 13, 16, 22, 31, 38, 40, 43, 44, 52, 54, 55, 56, 59), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md`, girdi dosyası; `test/bagimsiz/cari/KARARLAR.md` (başlıklar; §54 Y42-1 / Y42-3 ve kod sırasında netleşenler, §55 Y43-4, §53 Y41-1 (d) / Y41-4 / Y41-6, §52 Y40-3, §36 Y24-4, §58 TAMAMI; 'Y42-3', 'KS41-3', '487', 'KS42-4' geçen yerler — başlık + arama; uzun satırlı belgede düzenli ifadeli grep takılabilir — python ile satır satır); kendi `model.py`, `oz-test.py`, `senaryolar/` (kendi kodun — gereken kadar); bakım 42–46'nın araçları `docs/kanit/2026-12-1*/kb1*-*.py` (yoksa `git log` ile bul) (KENDİ araçların — kâhin ailesinin; kopyalayıp kb1g adıyla kullanabilirsin).

{YASAKLAR}## İş (sırayla)
0. KURAL BAŞINA YORUM (KODDAN ÖNCE, AYRI commit — ders 40): `KARARLAR.md`'ye yeni '## 59. 2.5.3 — Cari kâhini bakımı 47 …' bölümü (Y47-1 …). Girdinin 1.1 (a) – (d) maddeleri ve §2 için: modelde bugün ne var (Y42-3; kilidi kalkmış hâlde Y41-1 (d)), ne değişir, hangi senaryolar / anahtarlar etkilenir (TAM liste, eski → yeni; ELLE hesap), kararın hangi sözüne dayanır, neyin AYNEN sürdüğü (kartın kendi tahsilatı, kilit dururken 900, sıra, geri verilen para). §54 Y42-3 satırına, §55 Y43-4 satırına ve ilgili senaryo açıklamalarına 'bakım 47 ile değişti (kullanıcı geri aldı)' notu. Okumanın tek mi iki mi olduğu gerekçesiyle BU commit'te.
1. MODEL: 1.1. Yeni dil adımı / alanı YOK (girdi §4). Öz testinde kilitsiz ↔ kilidi kalkmış iki hâlin FARKLI olmasını kabul eden istisna varsa artık gereksizdir: kaldırıp değişmezi SIKILAŞTIR; kaldıramıyorsan nedenini yaz.
2. ELLE SENARYOLAR: etkilenen her elle senaryonun beklentisini ELLE yeniden hesapla (değişmeyenleri — bakiye, gecikmiş, Kalan, açıklar, kart tahsilatlı hâl, kilitli hâl — yorumda göster); açıklama / dayanak metnini güncelle (senaryo DOSYA ADLARI değişmez). Girdi §2'nin YENİ senaryosu ZORUNLU. Beklenenler ELLE (model koşulmadan; hesap yorumda). Her kabul verisi AYIRT EDİCİ (ders 59): senaryonun yorumunda 'hangi yanlış kod bu testi geçerdi?' sorusunun yazılı yanıtı. İki saat dilimine duyarlı tarih seç (gece yarısı İstanbul ↔ UTC; ders 13).
3. ÖZ TEST + MUTASYON: 487'nin formülünü kendin oku: yalnız kart seçilmeden alınmış parayı kapsıyorsa artık kuralın kendisidir → numara boşalır, not düşülür; kartın kendi tahsilatını da kapsıyorsa kural DEĞİLDİR (girdi 1.1 (b)) → açıklaması düzeltilip mutant olarak kalır (o zaman aşağıdaki (c) odur). Yeni mutantlar (en az üç): (a) geri alınan kural (kart seçilmeden ödenmiş taksit kartta kalır — kilitsiz iade); (b) aynı kural YALNIZ kilidi sonradan kalkmış iadede sürer (kaydın dışındaki artan kartı küçültmez); (c) kartın KENDİ tahsilatını da karttan çıkaran okuma (AB5'te Toplam 0). BEKLENEN NEDENLE kırmızı (iletisi okunur — ders 38); iki saat diliminde, ayrı ayrı. Doğrudan komşuları (443, 476, 482, 483) da koş: hâlâ öldü mü, neden.
4. ESKİ KÂHİN KIRMIZISI: değişiklikten ÖNCE `mkdir -p {SP}/kb1g/eski && git archive HEAD test/bagimsiz/cari | tar -x -C {SP}/kb1g/eski/` (yalnız kâhin dosyaları; benzersiz klasör — ders 23, 25; DİSKTE); yeni / değişen senaryolar eski modelde BEKLENEN NEDENLE kırmızı — İKİ saat diliminde; her birinin nedeni yazılır. Her senaryo AYRI süreçte koşulur; koşulan senaryo sayısı = yeni + değişen senaryo sayısı (ikisi de rapora). Öz test iki saat diliminde. → ANA YANIT: buraya kadar commit + yedek dalı + rapor taslağı.
5. G3: bakım 46'ya göre (taban {TABAN_F}) değişen / yeni / kalkan beklenenler senaryo senaryo, beş kipte; kart Toplam'ı ve yeni senaryo DIŞINDA BEKLENMEYEN 0. Değişen her anahtar adıyla.
6. TOPLU SORULAR: kararın söylemediği alt durum (girdi 1.1 (d)) raporun 'KULLANICIYA SORULMALI' bölümünde TEK listede (durum, en küçük örnek, iki okuma, her okumada bakiye / açık taksit / gecikmiş / kart sütunları; çok uç durumsa üçüncü seçenek 'Uç durum böyle kalsın (BİLİNEN SINIR)'; 'Yaygın programlarda nasıl' — belgesi okunmadıysa 'okunmadı'). Bakım 41–46'da sorulanları YİNELEME. KARARLAR'ın 'DENENMEYEN / BİLİNEN SINIRLAR'ı bu bakıma göre.

{YONTEM}{kurallar('kb1g', kod=False, taban=TABAN_F)}

## Rapor (son iletin; Türkçe; kısa cümle, madde, tablo)
EN BAŞTA 'ANA YANIT HAZIR' satırı ve dört-beş cümlelik sonuç. Sonra: madde madde yorum (1.1 (a)–(d), §2; §3–§4 tek satır); okumanın tek / iki olduğu ve gerekçesi; DEĞİŞEN ANAHTARLARIN TAM LİSTESİ (senaryo + anahtar + eski → yeni); SÜRÜCÜ İÇİN (anlamı değişen alanlar; değişmediyse 'değişmedi'); yeni / değişen elle senaryolar ve DERS 59 TABLOSU; mutant tablosu (iki TZ); eski kâhin kırmızısı tablosu (iki TZ, nedenleriyle; koşulan senaryo sayısı); G3 özeti (beklenmeyen 0 mı); KULLANICIYA SORULMALI (numaralı, öneriyle); BAŞ MİMAR KARARI GEREKİYOR; SONRAKİ SÜRÜME; DOĞRULANMADI; DENENMEYEN (TAM mutasyon dahil); commit listesi; yedek dalının ucu; ana oturumun yeniden koşacağı komutlar (öz test iki TZ, yeni mutant aralığı, eski kâhin kırmızısı betiği, G3, TAM mutasyon parçaları); okunan dosyalar (ders 5 beyanı — kural kayması varsa AÇIKÇA).
"""

for _s in ('t253-', 'BM-253', 'D BM-', 'P1b', 'program.mjs', 'kb1-kararlar', 'kb1-rapor', 'kb1/', 'kb1e-kararlar', 'kb1e-rapor', 'kb1f-kararlar', 'kb1f-rapor', 'P1c', 'P1d', 'S-KS413'):
    assert _s not in KB1G, 'görev metninde yasak söz: ' + _s

if __name__ == '__main__':
    pass
for ad, metin in (('kb1g-kararlar.md', KARARLAR), ('kb1g-istem.txt', KB1G)):
    yol = ANA + '/' + DEVAM + '/' + ad
    open(yol, 'w', encoding='utf-8').write(metin)
    print('yazıldı', yol, len(metin), 'karakter', metin.count('\n') + 1, 'satır')
