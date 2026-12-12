#!/usr/bin/env python3
# 2.5.3 KB-2b — MUHASEBE / DEVİR KÂHİNİ BAKIMI 21 / K-D 9: karar girdisi + görev metni (ana oturum, 12.12.2026).
# Dayanak: kullanıcı 12.12.2026 07:57 UTC "hepsinde önerin" (2.5.3 iş listesi D BM-253-SORU-1: kb2-1 = A, kb2-2 = A, kb2-3 = B, kb2-4 = A,
# kb2-5 = A, kb2-6 = B — bakım 20'nin altı sorusu) + bakım 20 raporunun "BAŞ MİMAR KARARI GEREKİYOR" iki maddesi (BM35-1'in daraltılması = kb2-6 B;
# S-KSEML-1 = A metninin kâhine verilmesi). TOPLU KÂHİN BAKIMI: yanıtlar TEK bakımda. Kodu GÖRMEYEN ajan (ders 5, 40).
# Soru metinleri kâhinin kendi bakım 20 raporundan AYNEN (git show 974436858); S-KSEML-1 soru metni 2.5.1 iş listesinden, BM-DKKCSE-1 (1) 2.5.2 iş
# listesinden AYNEN — yalnız baş parantez (kayıt / kaynak), iç tur / araç / sınıflama adları ve süreç cümleleri atılır (her kesim tekil denetlenir);
# yerine konan kısa söz [köşeli parantez] içindedir. Bakım 20'nin görev metninin (kb2-uret.py) Yasaklar / Yöntem bölümleri ad değiştirilerek kullanılır.
# Çalıştır (depo kökünden): python3 -I docs/devir/2.5.3-DEVAM/kb2b-uret.py  → kb2b-kararlar.md + kb2b-istem.txt
import re
import subprocess

ANA = "/home/user/ofis---y-netimi"
NS = {'__name__': 'kb2b'}
exec(open(ANA + '/docs/devir/2.5.3-DEVAM/kb2-uret.py', encoding='utf-8').read(), NS)
SP, DEVAM = NS['SP'], NS['DEVAM']
KURALLAR_KULLANICI, DEVIR_NEDEN, kurallar = NS['KURALLAR_KULLANICI'], NS['DEVIR_NEDEN'], NS['kurallar']
kes, kes_arasi, arasi = NS['kes'], NS['kes_arasi'], NS['arasi']
k35_2 = NS['k35_2']
KB2 = NS['KB2']

TABAN_B = '974436858'      # bakım 20'nin (KB-2) son commit'i — ana oturum yeniden koştu (D BM-253-KB2-R)
SON_MUH_B = '9b1c6e319'    # test/bagimsiz/muhasebe/ klasörünün bakım 20'deki son commit'i (974436858'de doğrulandı)


def git_show(yol):
    return subprocess.run(['git', '-C', ANA, 'show', yol], capture_output=True, text=True, check=True).stdout


# --- §1: bakım 20 raporunun KULLANICIYA SORULMALI bölümü (AYNEN)
R = git_show(TABAN_B + ':docs/devir/2.5.3-DEVAM/kb2-rapor.md')
bolum = arasi(R, '## KULLANICIYA SORULMALI', '## BAŞ MİMAR KARARI GEREKİYOR')
bolum = bolum[:bolum.index('## BAŞ MİMAR KARARI GEREKİYOR')].rstrip()
sorular = {}
for m in re.finditer(r'^(\d)\. \*\*kb2-(\d) — .*?(?=^\d\. \*\*kb2-|\Z)', bolum, re.M | re.S):
    assert m.group(1) == m.group(2), m.group(0)[:60]
    sorular[int(m.group(2))] = m.group(0).rstrip()
assert sorted(sorular) == [1, 2, 3, 4, 5, 6], sorted(sorular)
assert 'A (ÖNERİ)' in sorular[1] and 'A (ÖNERİ)' in sorular[2] and 'B (ÖNERİ)' in sorular[3]
assert 'A (ÖNERİ)' in sorular[4] and 'A (ÖNERİ)' in sorular[5] and 'B (ÖNERİ)' in sorular[6]

# --- §2: S-KSEML-1 soru metni (2.5.1 iş listesi, C bölümü — AYNEN, kesimli)
IS1 = open(ANA + '/docs/2.5.1-IS-LISTESI.md', encoding='utf-8').read().split('\n')
q98 = IS1[97]
assert q98.startswith('- YANITLANDI (28.11 03:52 UTC — KULLANICI KARARIYLA ÖNERİ UYGULANDI'), q98[:80]
q98 = kes_arasi(q98, '- YANITLANDI (28.11 03:52 UTC', 'kullanıcı dönünce değiştirebilir) ', '')
q98 = kes(q98, '(cari sürücü eşlemesi raporu; ', '(')
q98 = kes(q98, "— program bugün (v2.5.0'da da) 409 'Mahsup tutarı faturanın açık tutarını (0,00 TL) aşamaz' veriyor.",
          "— [programın 2.5.0'daki ölçümü — kural kaynağı DEĞİL]: Mahsup Et reddediliyor ('Mahsup tutarı faturanın açık tutarını (0,00 TL) aşamaz').")
q98 = kes(q98, '(ÖNERİ; uygulandı — program değişmez)', '(ÖNERİ; uygulandı)')
q98 = kes(q98, '; kâhin bu sınıfta susar', '')
q98 = kes(q98, '; program kodu değişir', '')
assert q98.startswith('S-KSEML-1 (MAHSUP ET SINIRI'), q98[:60]

# --- §2: BAŞ MİMAR KARARI 04.12.2026 BM-DKKCSE-1 (1) — iki kararın ayrımı (2.5.2 iş listesi D — AYNEN, kesimli)
IS2 = open(ANA + '/docs/2.5.2-IS-LISTESI.md', encoding='utf-8').read().split('\n')
d487 = IS2[486]
assert d487.startswith('- BAŞ MİMAR KARARI 04.12.2026 11:34 UTC — BM-DKKCSE-1'), d487[:80]
dk = arasi(d487, 'TEK OKUMA — iki karar çelişmiyor', "S-KSEML-1 = A'ya aykırı")
dk = kes(dk, 'SINIFLAMA YANLIŞ', '[iki ayrı olay sırası]')
dk = kes(dk, ' (2.5.1 iş listesi C, 28.11)', ' [28.11.2026]')
dk = kes(dk, "(s159'un sırası — program doğru)", "(s159'un sırası)")
dk = kes(dk, ' (03.12)', ' [03.12.2026]')
dk = kes(dk, '(kâhinin d75 kurgusu — mahsup kabul)', '([cari kâhininin bir senaryosundaki kurgu] — mahsup kabul)')

KARARLAR = f"""# MUHASEBE / DEVİR KÂHİNİ BAKIMI 21 / K-D 9 — KARAR GİRDİSİ (2.5.3; bakım 20'nin altı sorusunun yanıtı + Mahsup Et sınırı metni; ana oturum yazdı, 12.12.2026)

Bu dosya bu bakımın TEK yeni karar kaynağıdır (CLAUDE.md ders 5, 40, 43). Önceki kararlar YALNIZ kâhinin kendi belgelerinden okunur (`test/bagimsiz/muhasebe/README.md` — son bakım 20 / K-D 8, İ20-…).
OKUMA KURALI (bağlayıcı): §1'deki soru metinleri SENİN bakım 20 raporundan AYNEN alınmıştır (içlerindeki "girdi …" sözü bakım 20'nin girdisine işaret eder); §2'deki metinler kararların kaydından
AYNEN alınmıştır (yalnız baştaki kayıt / kaynak parantezi, programın iç tur / araç / sınıflama adları ve süreç cümleleri atıldı; yerine konan kısa söz [köşeli parantez] içindedir). İçlerindeki
"program …", "bugün …", "ölçümüne göre …" cümleleri programın DAVRANIŞININ ÖLÇÜMÜDÜR — kural kaynağı DEĞİLDİR; kural, seçilen şıkkın kendi cümlesidir. "BAŞ MİMAR KARARI" satırları kullanıcıya
gösterilmiş, itiraz edilmemiş baş mimar kararlarıdır (ders 40 — kaynak olarak geçerli, adıyla yazılır). "KÂHİNE DÜŞEN" satırları ana oturumun kısa yorumudur — seçilen şıkkın cümlesiyle çelişirse
ŞIKKIN cümlesi geçer, farkı raporda yaz. Kararların kendi örnek sayılarını ELLE yeniden hesaplarsın; tutmazsa kuralın metnine göre hesapladığını yaz, farkı raporda göster. Bir kuralın iki okuması
çıkarsa KODLAMA — raporda "KULLANICIYA SORULMALI" (o alanlarda SUS). Konusu modelde HİÇ olmayan madde yalnız belgene yazılır (DENENMEYEN, nedeniyle).

## 0. Yanıtların dayanağı (kullanıcının kendi iletileri, AYNEN)
- 12.12.2026 07:57 UTC, AYNEN: "hepsinde önerin" — bakım 20 raporunun KULLANICIYA SORULMALI bölümündeki altı sorunun HEPSİNDE ÖNERİ seçildi: kb2-1 = A, kb2-2 = A, kb2-3 = B, kb2-4 = A,
  kb2-5 = A, kb2-6 = B. (Aynı ileti başka işlerin sorularını da yanıtladı — bu bakıma girmez.)
- 12.12.2026, AYNEN: "2.5.3 planını onaylıyorum, tek isteğim mümkünse tüm ajanlarla önce düzeltme işlerini başlatman, bir birini bekleyen iş yoksa. ajan kapsamlarını özeleştirine uygun başlat"
  — bu bakımın kendisi (yanıtlar TEK bakımda işlenir).
- 27.11.2026 20:26 UTC, AYNEN: "bir süre ekran başında olmayacağım. sorularına baş mimar önerilerini uygula" — bu yetkiyle 28.11.2026 03:52 UTC'de S-KSEML-1 = A (öneri) uygulandı; kullanıcı
  dönünce değiştirmedi (2.5.1'den beri yürürlükte).

## 1. Bakım 20'nin altı sorusu — soru metni (senin raporundan AYNEN), yanıt, KÂHİNE DÜŞEN

### 1.1 kb2-1 = A
{sorular[1]}
YANIT: A (öneri).
KÂHİNE DÜŞEN: yazılı kuralın (EK-1 M8-4 / §4 (10): Ocak mahsubu dönemi ≤ Aralık satırı içermez) seçilen şıkla AYNI → 'zaten var'; kural DEĞİŞMEZ. Bakım 20'deki "BİLİNEN AYRIŞMA (kb2-1)" notu
README'de kararın kendisi olarak yeniden yazılır (artık açık soru değil). Devirsiz dosyada, mahsuptan sonra Aralık İndirilecek KDV'si azalan ve Geri Al + yeniden mahsup YAPILMADAN Ocak mahsubu
alınan ADIMSIZ bir elle senaryo yoksa ekle (ara rapor: Ocak mahsubundan sonra 191 / 391 / 360, ödenecek / devreden); B'yi uygulayan yanlış kod bu senaryoda farklı sayı vermeli (ders 59).

### 1.2 kb2-2 = A
{sorular[2]}
YANIT: A (öneri).
KÂHİNE DÜŞEN: bakım 20'nin İ20-3 (i)'si K−2 ve öncesinin mahsuplu ayına GENİŞLER — SUS kalkar → devir RET (aynı neden), `aylar` = azalışın ayı (K ve K−1 aylarıyla tek listede, artan). Şıkkın
"düşen fiş" ve "o yılın Aralık mahsubu kilitli olabilir, adım yolu yazılmalı" sözü için kendi İ20-3 (ii)'ni (bir yılın Aralık mahsubu önceki yılın artığını ayrı satırla düşer) oku: tek okuma
çıkıyorsa kodla ve gerekçesini yaz; iki okuma çıkıyorsa YALNIZ düşen fiş / adım alanlarında SUS + KULLANICIYA SORULMALI (devrin DURMASI kesin — şık A). En az bir elle senaryo: K−2'nin mahsuplu
ayında mahsuptan sonra düşülmemiş azalış → K devri RET; kuralı yalnız bir yıl geriye (K−1) uygulayan yanlış kod bu senaryoyu GEÇİRMELİ (ders 59).

### 1.3 kb2-3 = B
{sorular[3]}
YANIT: B (öneri).
KÂHİNE DÜŞEN: zaten var — K−1'in mahsuplu ayında mahsuptan sonraki Hesaplanan KDV değişimi ya da İndirilecek ARTIŞI yalnız bilgi kalır (s189 aynen). Model DEĞİŞMEZ; README'de kararın kendisi
olarak yazılır.

### 1.4 kb2-4 = A
{sorular[4]}
YANIT: A (öneri) — matrah önce yuvarlanır, KDV = toplam − matrah (999,99 TL %20 → 833,33 + 166,66).
KÂHİNE DÜŞEN: kalemsiz (yalnız tutarlı, KDV dahil) iadede bölme: matrah = toplam ÷ (1 + oran), kuruşa yuvarlanmış; KDV = toplam − matrah. Örneğin kendisi (999,99 ÷ 1,20 = 833,325 → 833,33)
yarım kuruşun yönünü gösterir; kendi kitabındaki yuvarlama kuralıyla çelişirse KODLAMA — SORULMALI. Bakım 20'de "kâhin kalemsiz iadenin M / K'sini senaryodan alır; bölmeye bağlı alan yok"
demiştin: dilinde KDV dahil tutardan bölme yolu VARSA şık A ile kodla; YOKSA yeni dil alanı EKLENMEZ (§5) — kalemsiz iadenin M / K'sinin şık A ile tutarlılığı (M + K = toplam, M = yuvarla(toplam
÷ (1 + oran))) öz teste DEĞİŞMEZ olarak girer ve 'SÜRÜCÜ İÇİN' satırı yazılır (programa hangi tutar girilir, hangi alanlar şık A ile karşılaştırılır). En az bir elle senaryo: kalemsiz iade
999,99 TL %20 (M 833,33, K 166,66); mizan ve devir etkisi elle. Ayırt edici (ders 59): KDV'yi önce yuvarlayan yanlış kod 833,32 + 166,67 verir; s186'nın 150 = 125,00 + 25,00'ı iki okumada AYNI
olduğu için ayırt ETMEZ.

### 1.5 kb2-5 = A
{sorular[5]}
YANIT: A (öneri).
KÂHİNE DÜŞEN: zaten var (yalnız K'nin Aralık mahsubu K−1 artığını düşer; Aralık hareketi yoksa da Aralık mahsubu yapılabilir). Şıktaki ileti sözü ("Aralık mahsubunu yapın") programın ileti
metnidir — kâhinde alan YOK (DENENMEYEN; 'SÜRÜCÜ İÇİN'e bir satır). Bakım 20'de DENENMEYEN kalan "K'nin Aralık mahsubu olmayan sınıf" için elle senaryo: K−1 artığı var, K'nin yalnız Aralık
dışı mahsubu var → devir RET (`aylar` = azalışın ayı); Aralık hareketi OLMADAN Aralık mahsubu yapılınca → devir geçer. B'yi (K'nin son yapılmış mahsubu düşer) uygulayan yanlış kod ilk adımda
devri GEÇİRİR (ders 59).

### 1.6 kb2-6 = B
{sorular[6]}
YANIT: B (öneri).
BAŞ MİMAR KARARI 03.12.2026 (bakım 20 girdisinde verilmişti; kullanıcıya gösterildi), AYNEN: {k35_2}
BAŞ MİMAR KARARI 12.12.2026 (kullanıcının kb2-6 = B yanıtıyla; kullanıcıya gösterildi): yukarıdaki kararın kb2-6 B ile çelişen kısmı GERİ ÇEKİLDİ — GÜNCEL kilit YALNIZ Kapatılacak Fatura ve
kart tahsilatı bağında; iade küçültmesi (S-K4B3-2 = B) ve Mahsup Et (S-T2-1 = B) yazılış kilidinde kalır; S19 (karşılıksız çek) yazım anında kalır.
KÂHİNE DÜŞEN: bakım 3'teki Y11 / Y12 "yazıldığı anın kilidi" okuman YALNIZ Kapatılacak Fatura ve kart tahsilatı bağı için GÜNCEL kilide çevrilir; iade küçültmesi, Mahsup Et ve S19 DEĞİŞMEZ.
Bakım 20'de ayrı kopyada denediğin 18 test (s67, s73, s136a, s137a, s137c, s138a, s149a, s149b, s155, s156, s160, s162, s197, ST21 × 2, KD3_AF, KD3 rastgele, Dosyalar) bu DARALTILMIŞ kuralla
yeniden okunur: hangilerinin beklentisi değişir (eski → yeni, alan alan) G3'te adıyla; iade / Mahsup Et sınıfındakiler değişmez. "Kart tahsilatı bağı"nın senin dilindeki karşılığı (adım / alan)
README'de adıyla yazılır; dilinde yoksa DENENMEYEN + 'SÜRÜCÜ İÇİN'. En az bir elle senaryo aynı veride üç bağı birlikte taşır (Kapatılacak Fatura bağı → güncel kilit; iade küçültmesi ve Mahsup
Et → yazılış kilidi): her bağa GÜNCEL ya da her bağa YAZILIŞ kilidini uygulayan yanlış kod farklı sayı vermeli (ders 59).

## 2. S-KSEML-1 = A — MAHSUP ET SINIRI (bakım 20 raporun bu metni istedi: "bir sonraki bakım girdisine metin olarak eklenmeli")
Soru metni (kararın kaydından AYNEN; baştaki kayıt parantezi atıldı): {q98}
YANIT: A (öneri; 27.11.2026 20:26 yetkisiyle uygulandı — §0; kullanıcı değiştirmedi).
BAŞ MİMAR KARARI 04.12.2026 (kullanıcıya gösterildi, değiştirilmedi) — iki kararın ayrımı, AYNEN (kesimli): {dk}.
Aynı kararın cari tarafı: `test/bagimsiz/cari/KARARLAR.md`'de 'S-KSEML-1' ve 'Y34-4' geçen satırlar (OKUNUR, YAZILMAZ — öbür kâhinin okuması; kendi modelinle AYRI yazarsın, farkı raporda göster).
KÂHİNE DÜŞEN: bakım 20 girdisinin 5.1 (e) maddesindeki altı senaryoyu (s138a, s138b, s149a, s149b, s149c, s159) S-T2-1 = B ailesinde KABUL okumuştun; bu metinle yeniden oku: Mahsup Et
girildiği anda tutar, faturanın (ve karşı belgenin) bağsız tahsilat / ödemeden SONRA kalan açığını aşıyorsa RET (hiçbir satır yazılmaz; ret nedeni adıyla). S-T2-1 = B (kilit ölçüsü) ile
S-KSEML-1 = A (açık ölçüsü) AYRI koşullardır — ikisi birlikte varsa ikisi de uygulanır. Olay sırası S-K3-1 = A'nınki gibiyse (Mahsup Et ÖNCE kabul, geriye tarihli bağsız tahsilat SONRA, kilit
en son) mahsup KABUL kalır. Her senaryonun hangi sıraya düştüğü ve değişen beklentileri G3'te adıyla. En az bir elle senaryo AYNI veriyle iki sırayı taşır (önce bağsız tahsilat → Mahsup Et RET;
önce Mahsup Et → sonra geriye tarihli bağsız tahsilat → KABUL); "bağlar önce" okuyan (şık B) ya da sırayı görmeyen yanlış kod farklı sayı vermeli (ders 59).

## 3. ANA YANITTAN SONRA (süre hedefi içinde; kalmazsa raporun SONRAKİ SÜRÜME başlığına)
- G3 tam dökümü ve TAM mutasyon (yalnız UTC, parçalı). Yalnız süre kalırsa README'nin DENENMEYEN / BİLİNEN SINIRLAR'ı.

## 4. BU BAKIMA GİRMEYENLER
- Cari kâhini (`test/bagimsiz/cari/**`) — yalnız §2'deki satırlar OKUNUR, YAZILMAZ.
- Bakım 20 raporunun SONRAKİ SÜRÜME maddeleri (rastgele üreticiye çok yıllı akış, çok kalemli şüpheli devri, kilit geri alınıp yeniden konan POS iadesi) — programın davranışını değiştirmez →
  sonraki sürüm (kullanıcının 20.11 'döngüye girme' kuralı). Rastgele üretici bu bakımda DEĞİŞMEZ.
- Alacak Yaşlandırma raporu ve Mutabakat Testi modelde yok — dile EKLENMEZ.

## 5. DİL
Yeni dil adımı ya da var olan adıma yeni alan EKLENMEZ. Eksik varsa: SUS + DENENMEYEN + raporda "SÜRÜCÜ İÇİN" satırı (adım adı, alanlar, anlamı, hangi kullanıcı işlemine denk geldiği —
programın ekranındaki adıyla). Var olan alanın anlamı değişiyorsa "SÜRÜCÜ İÇİN"de alan alan yazılır.
"""

YASAK_SOZ = ['server/', 'client/', '.mjs', 'yedek-ana', '/root/', 'docs/kanit/', '-rapor.md', 'IS-LISTESI', 'PLAN-TASLAK', 'D BM-', 'BM-SORU', 'BM-DKSON',
             'BM-KDVB', 'BM-DKDUZ', 'BM-DKKCSE', 'BM-KC35', 'BM-253', 'BM-SUR', 'KİLİT TUR', 'siniflama', 'sınıflama.json', 't252-', 't253-', 'p-kusku',
             'party:', 'accounts-at-lock', 'rule-diff', 'kdvMahsup', 'facts.', 'offset-exceeds', '409', 'U-K31', 'K-S-KSEML', 'Uzun Doğrulama', 'UD #',
             'invoices', 'ledger', 'program.mjs', 'karsilastir', 'yedek dal', 'sürücü eşlemesi']
for _s in YASAK_SOZ:
    assert _s not in KARARLAR, 'karar girdisinde yasak söz: ' + _s
_kural = KARARLAR[KARARLAR.index('\n## 1. '):]
for _s in ('dar kontrol', 'ajan', 'aday kapısı', 'GitHub', 'CI ', 'tam test', 'tohum'):
    assert _s not in _kural, 'kural bölümlerinde süreç sözü: ' + _s


def bolum_al(metin, bas, son):
    i = metin.index(bas)
    j = metin.index(son, i)
    return metin[i:j]


def kb2den(metin):
    """Bakım 20 görev metnindeki kendi yollarını (kb2-…, /kb2/) bakım 21'e çevirir; soru adlarına (kb2-1 …) dokunmaz."""
    yeni = re.sub(r'kb2(?=-kararlar|-\*|-rapor|-<ad>|/)', 'kb2b', metin)
    assert 'kb2-' not in re.sub(r'kb2b', '', yeni), 'çevrilmemiş kb2 yolu kaldı'
    return yeni


YASAKLAR = kb2den(bolum_al(KB2, '## Yasaklar', '## İş (sırayla)'))
YONTEM = kb2den(bolum_al(KB2, '## Yöntem', '## Ortak kurallar'))
assert 'kb2b-kararlar.md' in YASAKLAR and 'docs/kanit/<bugünün tarihi>/kb2b-*' in YASAKLAR and 'kb2b-rapor.md' in YASAKLAR
assert f'{SP}/kb2b/kanit' in YONTEM and 'kos kb2b-<ad>' in YONTEM and 'kb2b-*' in YONTEM

KB2B = f"""Sen DestekOfis projesinde KÂHİN BAKIMI ajanısın (2.5.3): MUHASEBE / DEVİR KÂHİNİ BAKIMI 21 / K-D 9 (`test/bagimsiz/muhasebe/`) — defter ve yıl sonu devrinin kodu görmeyen temiz oda modeli. PROGRAMIN KODUNU GÖRMEZSİN (ders 5, 40). Eforun high. Yanıtın Türkçe. Temiz bağlamla YALNIZ bu bakımın girdisini işlersin (ders 46). Cari kâhinine DOKUNMAZSIN (ayrı bakım, aynı anda sürebilir).

{KURALLAR_KULLANICI}
{DEVIR_NEDEN}
KULLANICI KURALI — AJAN SÜRESİ (11.12.2026 ~07:48 UTC, AYNEN: "DÜN AKŞAM ÖZ ELEŞTİRİNDE BAHSETTİĞİN AJANLARI GEREKSİZ UZUN ÇALIŞTIRMAMA KURALINI UYGULA"): önce ANA YANIT — girdinin §1–§2'si için İş 0–4 + rapor taslağı (hedef: başlangıçtan ≤ 90 dk — plan; aşacaksan nedeniyle rapora yaz ve ANA YANITI yine o noktada commit + yedek dalına gönder; taslağın EN BAŞINA 'ANA YANIT HAZIR: <commit> (<saat UTC>)'); sonra §3 ve İş 5–7 (hedef: ~1 saat daha). Ana oturum 'bitir ve raporla' derse yarım kalanı DENENMEYEN'e yazıp raporlarsın.
Aşağıdaki ortak kurallardaki 'ANA YANIT' ve 'AJAN KOŞAR' satırları senin için şöyle okunur: düzeltme = kural yorumu + model + elle senaryolar; eski kod kırmızısı = ESKİ KÂHİN kırmızısı (İş 4); mutant = kâhin mutantları (İş 3, 6). Kâhin ↔ program karşılaştırması (`npm run test:kahin-defter`, `npm run test:surucu-muhasebe`) ANA OTURUMUNDUR.

## Girdi
Tek YENİ karar kaynağın: `{ANA}/{DEVAM}/kb2b-kararlar.md` (TAMAMINI oku — ana ağaçtan oku, kopyalama; başındaki OKUMA KURALI bağlayıcı). Önceki kararlar YALNIZ kâhinin kendi belgelerinden.

## Hazırlık
1. Kendi ağacında (kendi commit'in YOKKEN) `git reset --hard {TABAN_B}`; `git log --oneline -1` ile doğrula. `git log --oneline -1 -- test/bagimsiz/muhasebe/` {SON_MUH_B}'i göstermeli (kâhin bakımı 20 / K-D 8'in son hâli); değilse DUR ve bildir. G3 tabanı {TABAN_B}. `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK). Çalışma klasörün `{SP}/kb2b` (yoksa aç; `TMPDIR={SP}/kb2b/tmp`).
2. ÖNCE oku: `CLAUDE.md` (dersler 1–60; özellikle 5, 6, 7, 13, 16, 22, 31, 38, 40, 43, 44, 52, 54, 55, 56, 59), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md`, girdi dosyası; `test/bagimsiz/muhasebe/README.md` (başlıklar; 'Kaynaklar', 'Senaryo dili', 'Model kapsamı', 'Değişmezler', 'Elle beklenenlerin yazılış sırası'; 'Kâhin bakımı 20 / K-D 8' bölümünün TAMAMI (İ20-1 … İ20-12, 'Kod sırasında netleşen', 'Ana yanıttan sonra', SÜRÜCÜ İÇİN, KULLANICIYA SORULMALI); 'İ18-6', 'İ19-5', 'Y11', 'Y12', 'S-T4-1-K', 'S-T2-1', 'S-K4B3-2', 'S19', 'S-KSEML-1', 'S-K3-1', 'M8-4', 'G-1', 'yuvarla', 'kalemsiz', 'Kapatılacak', 's138', 's149', 's159', 's186', 's189' geçen yerler — başlık + arama; uzun satırlı belgede düzenli ifadeli grep takılabilir — python ile satır satır); kendi `model.py`, `test_model.py`, `senaryolar_elle.py`, `uretici.py`, `uret_beklenen.py`, `mutasyon.py`, `senaryolar/` (kendi kodun — gereken kadar); kendi 'Kaynaklar'ındaki belgeler (gereken kadar; KDV mahsup ve kilit maddeleri); `test/bagimsiz/cari/KARARLAR.md` (yalnız 'S-KSEML-1', 'Y34-4' ve 'S-K4B3-2' geçen satırlar — OKUNUR, YAZILMAZ).

{YASAKLAR}## İş (sırayla)
0. KURAL BAŞINA YORUM (KODDAN ÖNCE, AYRI commit — ders 40): README'ye yeni '## Kâhin bakımı 21 / K-D 9 (2.5.3; …)' bölümü ve '### Kural başına yorum (İ21-1 …)' tablosu. Girdinin her maddesi (1.1–1.6, 2; §3 ve §4 tek satır) için: modelde bugün ne var, ne değişir, hangi alan SUS'tan çıkar ya da SUS'a döner, hangi eski beklenti değişir (eski → yeni, karar adıyla), kararın hangi sözüne dayanır; zaten işlenmişse 'zaten var — İ…'; konusu modelde yoksa 'kapsam dışı — <neden>' (DENENMEYEN). 1.2'nin düşen fişi / adımı, 1.4'ün bölme yolu (dilde var mı) ve 1.6'nın "kart tahsilatı bağı" karşılığı için okumanın tek mi iki mi olduğu gerekçesiyle BU commit'te.
1. MODEL: 1.2 (K−2 ve öncesinin mahsuplu ayındaki azalış devri durdurur), 1.4 (bölme şık A — dilde yolu varsa; yoksa değişmez + SÜRÜCÜ İÇİN), 1.6 (Y11 / Y12 güncel kilit YALNIZ Kapatılacak Fatura / kart tahsilatı bağında), 2 (Mahsup Et açık sınırı — RET; S-K3-1 sırası kabul); 1.1, 1.3, 1.5 'zaten var' (model DEĞİŞMEZ, belgeye karar olarak yazılır). Var olan alanların anlamı değişiyorsa 'SÜRÜCÜ İÇİN'de alan alan yaz. Yeni dil adımı / alanı YOK (girdi §5).
2. ELLE SENARYOLAR: girdinin 1.1 (adımsız devirsiz), 1.2 (K−2 azalışı), 1.4 (999,99 TL %20), 1.5 (K'nin Aralık mahsubu yok → RET; hareketsiz Aralık mahsubu → geçer), 1.6 (üç bağ aynı veride), 2 (aynı veriyle iki sıra) senaryoları. Beklenenler ELLE (model koşulmadan; hesap yorumda). Her kabul verisi AYIRT EDİCİ (ders 59): her senaryonun yorumunda 'hangi yanlış kod bu testi geçerdi?' sorusunun yazılı yanıtı.
3. ÖZ TEST + MUTASYON: her yeni / değişen kuralın tersi en az bir mutant — en az: K−2 azalışında SUS ya da yalnız bilgi (bakım 20'nin hâli); durdurma yalnız K−1'e; bölmede KDV önce yuvarlanır (şık B); bölmede yarım kuruş aşağı; güncel kilit HER bağda (iade küçültmesi ve Mahsup Et dahil); güncel kilit HİÇBİR bağda (bakım 20'nin hâli); Mahsup Et açık sınırı yok ('bağlar önce'); açık sınırı yalnız satış belgesinde (karşı belge görülmez); S-K3-1 sırasında da RET. Her biri en az bir testte BEKLENEN NEDENLE kırmızı (iletisi okunur — ders 38). Önceki bakımların mutantlarının hâlâ öldüğü TAM mutasyonda (İş 6).
4. ESKİ KÂHİN KIRMIZISI: değişiklikten ÖNCE `mkdir -p {SP}/kb2b/eski && git archive HEAD test/bagimsiz/muhasebe | tar -x -C {SP}/kb2b/eski/` (yalnız kâhin dosyaları; benzersiz klasör — ders 23, 25; DİSKTE); yeni / değişen senaryolar eski modelde BEKLENEN NEDENLE kırmızı ya da (SUS'lu sınıf olduğu için) 'eski modelde SUS — değer yok' — İKİ saat diliminde; her birinin nedeni yazılır. → ANA YANIT: buraya kadar commit + yedek dalı + rapor taslağı.
5. G3 (beklenen fark dökümü): bakım 20'ye göre (taban {TABAN_B}) değişen / yeni / kalkan beklenenler senaryo senaryo; girdinin maddelerinin alanları DIŞINDA BEKLENMEYEN 0. SUS'tan çıkan ve SUS'a dönen her anahtar adıyla ve maddesiyle (1.2'nin K−2 sınıfı, 1.6'nın bağ sınıfı, 2'nin altı senaryosu ayrı tablolar).
6. TOPLU SORULAR + TAM MUTASYON: kararların söylemediği HER alt durum raporun 'KULLANICIYA SORULMALI' bölümünde TEK listede (durum, en küçük örnek, iki okuma, her okumada etkilenen sayılar — 191 / 391, ödenecek / devreden, 360, açık kalem, cari bakiye; çok uç durumsa üçüncü seçenek 'Uç durum böyle kalsın (BİLİNEN SINIR)'; 'Yaygın programlarda nasıl' — belgesi okunmadıysa 'okunmadı'); o alanlarda SUS. Bakım 20'de sorulanları YİNELEME. TAM mutasyon EN SONDA bir kez, YALNIZ TZ=UTC (İstanbul'u ana oturum koşar), parçalara bölünmüş (aşağıda).
7. Yalnız süre kalırsa: README'nin 'DENENMEYEN / BİLİNEN SINIRLAR' bölümünü bu bakıma göre güncelle.

{YONTEM}{kurallar('kb2b', kod=False)}

## Rapor (son iletin; Türkçe; kısa cümle, madde, tablo)
EN BAŞTA 'ANA YANIT HAZIR' satırı ve beş-altı cümlelik sonuç. Sonra: madde madde yorum (1.1–1.6, 2; 'zaten var' ve 'kapsam dışı' olanlar dahil; §3, §4 tek satır); 1.2 / 1.4 / 1.6'da okumanın tek / iki olduğu ve gerekçesi; SÜRÜCÜ İÇİN (anlamı değişen alanlar, alan alan; değişmediyse 'değişmedi'; 1.4 ve 1.5'in satırları); SUS'tan çıkan ve SUS'a dönen anahtarların TAM listesi (senaryo + anahtar + madde); yeni / değişen elle senaryolar ve DERS 59 TABLOSU; mutant tablosu (iki TZ; tam mutasyonun UTC parçaları); eski kâhin kırmızısı tablosu (iki TZ, nedenleriyle); G3 özeti (beklenmeyen 0 mı; 2'nin altı senaryosu ve 1.6'nın 18 testi adıyla); KULLANICIYA SORULMALI (numaralı, öneriyle); BAŞ MİMAR KARARI GEREKİYOR; SONRAKİ SÜRÜME; DOĞRULANMADI; DENENMEYEN; commit listesi; yedek dalının ucu; ana oturumun yeniden koşacağı komutlar (iki TZ öz test + yeni mutant aralığı).
"""

for _s in ('t253-d3', 'BM-253', 'D BM-', 'siniflama', 'program.mjs', 'karsilastir'):
    assert _s not in KB2B, 'görev metninde yasak söz: ' + _s

if __name__ == '__main__':
    for ad, metin in (('kb2b-kararlar.md', KARARLAR), ('kb2b-istem.txt', KB2B)):
        yol = ANA + '/' + DEVAM + '/' + ad
        open(yol, 'w', encoding='utf-8').write(metin)
        print('yazıldı', yol, len(metin), 'karakter', metin.count('\n') + 1, 'satır')
