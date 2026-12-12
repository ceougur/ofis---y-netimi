#!/usr/bin/env python3
# 2.5.3 KB-2c — MUHASEBE / DEVİR KÂHİNİ BAKIMI 22 / K-D 10: karar girdisi + görev metni (ana oturum, 12.12.2026).
# Dayanak: kullanıcı 12.12.2026 15:58 / 15:59 UTC "hepsinde önerin" (2.5.3 iş listesi D BM-253-SORU-8: S-K2DUS-1 = A, S-K32-TEYIT = A, S-KSEML-S20 = B,
# S-KD3AF-1 = A; S-KSEML-S20b = A). TOPLU KÂHİN BAKIMI: yanıtlar TEK bakımda. Kodu GÖRMEYEN ajan (ders 5, 40).
# Soru metinleri kâhinin kendi bakım 21 raporundan AYNEN (git show 094811db1 — §9 KULLANICIYA SORULMALI 1–3, §10 BAŞ MİMAR KARARI GEREKİYOR);
# S-KD3AF-1 ve S-KSEML-S20b'nin kullanıcıya sorulan metni 2.5.3 iş listesi C'den AYNEN — yalnız baştaki süreç parantezi ve sondaki yanıt kaydı atılır
# (substring denetimiyle). Bakım 20'nin görev metninin (kb2-uret.py) Yasaklar / Yöntem bölümleri ad değiştirilerek kullanılır.
# Çalıştır (depo kökünden): python3 -I docs/devir/2.5.3-DEVAM/kb2c-uret.py  → kb2c-kararlar.md + kb2c-istem.txt
import re
import subprocess

ANA = "/home/user/ofis---y-netimi"
NS = {'__name__': 'kb2c'}
exec(open(ANA + '/docs/devir/2.5.3-DEVAM/kb2-uret.py', encoding='utf-8').read(), NS)
SP, DEVAM = NS['SP'], NS['DEVAM']
KURALLAR_KULLANICI, DEVIR_NEDEN, kurallar = NS['KURALLAR_KULLANICI'], NS['DEVIR_NEDEN'], NS['kurallar']
arasi = NS['arasi']
KB2 = NS['KB2']

TABAN_C = '094811db1'      # bakım 21'in (KB-2b) son commit'i — yedek dalı claude/ajan-253-kb2b ucu (D BM-253-KB2B-R)
SON_MUH_C = '133517759'    # test/bagimsiz/muhasebe/ klasörünün bakım 21'deki son commit'i (094811db1'de doğrulandı)


def git_show(yol):
    return subprocess.run(['git', '-C', ANA, 'show', yol], capture_output=True, text=True, check=True).stdout


assert git_show(f'{TABAN_C}:test/bagimsiz/muhasebe/README.md').count('## Kâhin bakımı 21 / K-D 9') == 1
_son = subprocess.run(['git', '-C', ANA, 'log', '--format=%h', '-1', TABAN_C, '--', 'test/bagimsiz/muhasebe/'],
                      capture_output=True, text=True, check=True).stdout.strip()
assert SON_MUH_C.startswith(_son[:9]) or _son.startswith(SON_MUH_C), _son

# --- §1: bakım 21 raporunun KULLANICIYA SORULMALI bölümü (AYNEN)
R = git_show(TABAN_C + ':docs/devir/2.5.3-DEVAM/kb2b-rapor.md')
bolum = arasi(R, '## 9. KULLANICIYA SORULMALI', '## 10. BAŞ MİMAR KARARI GEREKİYOR')
bolum = bolum[:bolum.index('## 10. BAŞ MİMAR KARARI GEREKİYOR')]
bolum = bolum[len('## 9. KULLANICIYA SORULMALI'):].strip()
sorular = {}
for m in re.finditer(r'^(\d)\. \*\*(S-[A-Z0-9-]+) .*?(?=^\d\. \*\*S-|\Z)', bolum, re.M | re.S):
    sorular[m.group(2)] = m.group(0).rstrip()
assert sorted(sorular) == ['S-K2DUS-1', 'S-K32-TEYIT', 'S-KSEML-S20'], sorted(sorular)
assert 'A (ÖNERİ)' in sorular['S-K2DUS-1'] and 'A (ÖNERİ' in sorular['S-K32-TEYIT'] and 'B (ÖNERİ)' in sorular['S-KSEML-S20']

bm = arasi(R, '## 10. BAŞ MİMAR KARARI GEREKİYOR', '## 11. SONRAKİ SÜRÜME')
bm = bm[:bm.index('## 11. SONRAKİ SÜRÜME')][len('## 10. BAŞ MİMAR KARARI GEREKİYOR'):].strip()
assert bm.startswith('- (değerlendirmeye) İ21-7 × KD3-AF') and 'KD3-17 (iv)' in bm, bm[:80]

# --- §2: kullanıcıya sorulan iki sorunun metni (iş listesi C — AYNEN, baş / son süreç parçası atılmış)
IS3 = open(ANA + '/docs/devir/2.5.3-IS-LISTESI.md', encoding='utf-8').read()
Q_AF = ("devirli dosyada Açık Faturalar devirsizden ayrışınca devir açık faturayı hangi kalanla taşır? A (ÖNERİ): fatura görünümündeki kalanıyla; "
        "B: Uç durum böyle kalsın (kâhin susar, BİLİNEN SINIR).")
Q_S20B = ("yedekten gelen Mahsup Et alışı kapatırken satış faturası zaten bağsız tahsilatla kapanmışsa satış tarafında ne görünür? A (ÖNERİ): satış faturası 0 kalır, "
          "fazla 100,00 carinin karşı bakiyesinde (avans / alacak) görünür — cari bakiyesi değişmez; B: satış faturası −100,00 (fazla kapanmış) görünür; "
          "C: Uç durum böyle kalsın (BİLİNEN SINIR; kâhin susar). Yaygın programlarda: okunmadı.")
assert Q_AF in IS3 and Q_S20B in IS3

KARARLAR = f"""# MUHASEBE / DEVİR KÂHİNİ BAKIMI 22 / K-D 10 — KARAR GİRDİSİ (2.5.3; bakım 21'in üç sorusu + bir baş mimar sorusu + bir ek sorunun yanıtı; ana oturum yazdı, 12.12.2026)

Bu dosya bu bakımın TEK yeni karar kaynağıdır (CLAUDE.md ders 5, 40, 43). Önceki kararlar YALNIZ kâhinin kendi belgelerinden okunur (`test/bagimsiz/muhasebe/README.md` — son bakım 21 / K-D 9, İ21-…).
OKUMA KURALI (bağlayıcı): §1'deki soru metinleri SENİN bakım 21 raporundan AYNEN alınmıştır; §2'deki iki metin kullanıcıya sorulan metindir, AYNEN (yalnız baştaki kayıt / süreç parantezi
ve sondaki yanıt kaydı atıldı). İçlerindeki "kodlandı", "Kâhin şimdi …" sözleri bakım 21'deki kâhin hâlinin anlatımıdır — kural kaynağı DEĞİLDİR; kural, seçilen şıkkın kendi cümlesidir.
"KÂHİNE DÜŞEN" satırları ana oturumun kısa yorumudur — seçilen şıkkın cümlesiyle çelişirse ŞIKKIN cümlesi geçer, farkı raporda yaz. Kararların kendi örnek sayılarını ELLE yeniden
hesaplarsın; tutmazsa kuralın metnine göre hesapladığını yaz, farkı raporda göster. Bir kuralın iki okuması çıkarsa KODLAMA — raporda "KULLANICIYA SORULMALI" (o alanlarda SUS). Konusu
modelde HİÇ olmayan madde yalnız belgene yazılır (DENENMEYEN, nedeniyle).

## 0. Yanıtların dayanağı (kullanıcının kendi iletileri, AYNEN)
- 12.12.2026 15:58 UTC, AYNEN: "hepsinde önerin" — bakım 21 raporunun KULLANICIYA SORULMALI bölümündeki üç soru ile BAŞ MİMAR KARARI GEREKİYOR maddesinden kullanıcıya sorulan soru
  (S-KD3AF-1) birlikte soruldu; HEPSİNDE ÖNERİ seçildi: S-K2DUS-1 = A, S-K32-TEYIT = A, S-KSEML-S20 = B, S-KD3AF-1 = A.
- 12.12.2026 15:59 UTC, AYNEN: "hepsinde önerin" — S-KSEML-S20 = B'nin devamı olarak AYNI iletide sorulan S-KSEML-S20b'de ÖNERİ: A.

## 1. Bakım 21'in üç sorusu — soru metni (senin raporundan AYNEN), yanıt, KÂHİNE DÜŞEN

### 1.1 S-K2DUS-1 = A
{sorular['S-K2DUS-1']}
YANIT: A (öneri).
KÂHİNE DÜŞEN: (s1) / (s2) SUS'u kalkar. K−2 ve öncesinin mahsuplu ayındaki, mahsuptan sonra oluşmuş ve düşülmemiş İndirilecek KDV azalışını DEVREDİLEN YILIN (K) Aralık mahsubu düşer;
ara yılın (K−1) fişleri ve kilidi DEĞİŞMEZ. Düşen satırın hesabı, borç / alacak yönü ve dönem etiketi senin bakım 20 İ20-3 (ii) düzeninle (bir yılın Aralık mahsubu önceki yılın artığını ayrı
satırla düşer) AYNI biçimde kurulur; şıktaki "Al 191 10,00" yazılışının yönü bu düzenle çelişirse düzenin yönü geçer, farkı yaz. Devir RET'inin kalkması: K'nin Aralık mahsubu azalıştan SONRA
yapılmışsa (ya da Geri Al + yeniden yapılmışsa) ve azalışı düşmüşse devir o neden için durmaz; azalış K'nin Aralık mahsubundan SONRA oluşmuşsa devir RET kalır (kb2-2 = A aynen). Bu iki
sıranın okuması tek değilse o alanda SUS + KULLANICIYA SORULMALI. En az bir elle senaryo (s206 verisinden türetilebilir): azalıştan sonra K Aralık mahsubu → fişte düşen satır, K'nin 360'ı ve
ödenecek / devreden KDV'si, devir geçer; aynı veride K Aralık mahsubu azalıştan ÖNCE → devir RET. Ayırt edici (ders 59): şık B'yi (K−1 Aralık mahsubu düşer) uygulayan yanlış kod K'nin 360'ında
ve K−1'in fişinde farklı sayı vermeli; azalışı hiç düşmeyen (bakım 21 hâli) kod devri RET'te bırakmalı.

### 1.2 S-K32-TEYIT = A
{sorular['S-K32-TEYIT']}
YANIT: A (öneri) — teyit.
KÂHİNE DÜŞEN: zaten var (bakım 21'de kodlandı). Model DEĞİŞMEZ; README'de "açık soru" değil KARAR olarak yazılır (s160: TF2 408,00 açık, gecikmiş 408,00).

### 1.3 S-KSEML-S20 = B (ve devamı S-KSEML-S20b = A — §2.2)
{sorular['S-KSEML-S20']}
YANIT: B (öneri).
KÂHİNE DÜŞEN: "İ21-7 × S20" SUS'u kalkar. `yedekten` işaretli (geri yüklenen / eski sürümden gelen) Mahsup Et, girildiği anki açığı aşsa da AYNEN kabul edilir; Mahsup Et açık sınırı
(S-KSEML-1 = A) YALNIZ yeni girilen Mahsup Et'te. Alış (A1) Mahsup Et ile kapanır. Satış tarafının görünümü §2.2'deki S-KSEML-S20b = A ile.

## 2. Kullanıcıya sorulan iki ek soru — metin (AYNEN), yanıt, KÂHİNE DÜŞEN

### 2.1 S-KD3AF-1 = A (senin bakım 21 raporunun BAŞ MİMAR KARARI GEREKİYOR maddesinden)
Senin maddenin metni (AYNEN): {bm}
Kullanıcıya sorulan metin (AYNEN): {Q_AF}
YANIT: A (öneri).
KÂHİNE DÜŞEN: KD3-17 (iv) kapanır. Devir, açık faturayı (fatura görünümü — Açık Faturalar raporu) FATURA GÖRÜNÜMÜNDEKİ KALANIYLA taşır; devirli dosyanın Açık Faturalar'ı devirsiz eşinkiyle
AYNI olur. Böylece "İ21-7 × KD3-AF" SUS'u kalkar (Mahsup Et açık sınırı devirli dosyada da hesaplanır). Carinin devir bakiyesi (toplam) DEĞİŞMEZ; fatura görünümü kalanı ile açık kalem kalanı
arasındaki fark carinin devirde nereye düştüğü (bağsız artık / avans, karşı belgenin kalanı) senin modelinde TEK okumaysa kodla ve gerekçesini yaz; iki okumaysa YALNIZ o alanlarda SUS +
KULLANICIYA SORULMALI. Gecikmiş / hatırlatma / Tek Yükümlülük Kuyruğu sayıları değişiyorsa alan alan G3'te ve 'SÜRÜCÜ İÇİN'de. En az bir elle senaryo: kısmi mahsuplu, karşı yönlü faturası bağsız
kapanmış cari (B16 / C8 türü) — devirli ve devirsiz Açık Faturalar aynı, devirli dosyada Mahsup Et sınırı RET / KABUL'ü devirsizle aynı. Ayırt edici (ders 59): açık kalem (TYK) kalanıyla taşıyan
(bakım 21 hâli) kod devirli Açık Faturalar'da farklı sayı vermeli; farkı cari bakiyesine yansıtan yanlış kod cari bakiyesinde farklı sayı vermeli.

### 2.2 S-KSEML-S20b = A (S-KSEML-S20 = B'nin devamı)
Kullanıcıya sorulan metin (AYNEN): {Q_S20B}
YANIT: A (öneri).
KÂHİNE DÜŞEN: soru metnindeki örnek senin 1.3'teki B21 verindir (F1 100,00 satış, 10.11 bağsız nakit tahsilat 100,00, A1 100,00 alış, yedekte 20.11 Mahsup Et 100,00). Beklenen: A1 Mahsup Et ile
kapanır (açık 0); F1 Açık Faturalar'da 0 (eksi değil); fazla 100,00 carinin karşı bakiyesinde (avans / alacak) görünür; carinin bakiyesi Mahsup Et öncesiyle AYNI. Mizan (120 / 320 ve karşı
hesaplar) ve büyük defter ELLE hesaplanır. Ayırt edici (ders 59): şık B (F1 −100,00) ve S-KSEML-S20 şık A (yedekteki Mahsup Et reddedilir, A1 100,00 açık) uygulayan yanlış kodlar bu senaryoda
farklı sayı vermeli. Fazlanın "avans / alacak" olarak hangi açık kalem / hangi hesap satırında göründüğü senin modelinde tek okumaysa kodla; iki okumaysa o alanda SUS + SORULMALI.

## 3. ANA YANITTAN SONRA (süre hedefi içinde; kalmazsa raporun SONRAKİ SÜRÜME başlığına)
- G3 tam dökümü ve TAM mutasyon (yalnız UTC, parçalı). Yalnız süre kalırsa README'nin DENENMEYEN / BİLİNEN SINIRLAR'ı.

## 4. BU BAKIMA GİRMEYENLER
- Cari kâhini (`test/bagimsiz/cari/**`) — dokunulmaz.
- Bakım 21 raporunun SONRAKİ SÜRÜME maddeleri (rastgele üreticinin S-T2-1 ekleri / S-K3-1 sırası) — programın davranışını değiştirmez → sonraki sürüm (kullanıcının 20.11 'döngüye girme'
  kuralı). Rastgele üretici bu bakımda DEĞİŞMEZ.
- Alacak Yaşlandırma raporu ve Mutabakat Testi modelde yok — dile EKLENMEZ.

## 5. DİL
Yeni dil adımı ya da var olan adıma yeni alan EKLENMEZ. Eksik varsa: SUS + DENENMEYEN + raporda "SÜRÜCÜ İÇİN" satırı (adım adı, alanlar, anlamı, hangi kullanıcı işlemine denk geldiği —
programın ekranındaki adıyla). Var olan alanın anlamı değişiyorsa "SÜRÜCÜ İÇİN"de alan alan yazılır.
"""

YASAK_SOZ = ['server/', 'client/', '.mjs', 'yedek-ana', '/root/', 'docs/kanit/', '-rapor.md', 'IS-LISTESI', 'PLAN-TASLAK', 'D BM-', 'BM-SORU', 'BM-DKSON',
             'BM-KDVB', 'BM-DKDUZ', 'BM-DKKCSE', 'BM-KC35', 'BM-253', 'BM-SUR', 'KİLİT TUR', 'siniflama', 'sınıflama.json', 't252-', 't253-', 'p-kusku',
             'party:', 'accounts-at-lock', 'rule-diff', 'kdvMahsup', 'facts.', 'offset-exceeds', '409', 'U-K31', 'K-S-KSEML', 'Uzun Doğrulama', 'UD #',
             'invoices', 'ledger', 'program.mjs', 'karsilastir', 'yedek dal', 'sürücü eşlemesi', 'SORULACAK', 'SORULDU']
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
    """Bakım 20 görev metnindeki kendi yollarını (kb2-…, /kb2/) bakım 22'ye çevirir; soru adlarına (kb2-1 …) dokunmaz."""
    yeni = re.sub(r'kb2(?=-kararlar|-\*|-rapor|-<ad>|/)', 'kb2c', metin)
    assert 'kb2-' not in re.sub(r'kb2c', '', yeni), 'çevrilmemiş kb2 yolu kaldı'
    return yeni


YASAKLAR = kb2den(bolum_al(KB2, '## Yasaklar', '## İş (sırayla)'))
YONTEM = kb2den(bolum_al(KB2, '## Yöntem', '## Ortak kurallar'))
assert 'kb2c-kararlar.md' in YASAKLAR and 'docs/kanit/<bugünün tarihi>/kb2c-*' in YASAKLAR and 'kb2c-rapor.md' in YASAKLAR
assert f'{SP}/kb2c/kanit' in YONTEM and 'kos kb2c-<ad>' in YONTEM and 'kb2c-*' in YONTEM

KB2C = f"""Sen DestekOfis projesinde KÂHİN BAKIMI ajanısın (2.5.3): MUHASEBE / DEVİR KÂHİNİ BAKIMI 22 / K-D 10 (`test/bagimsiz/muhasebe/`) — defter ve yıl sonu devrinin kodu görmeyen temiz oda modeli. PROGRAMIN KODUNU GÖRMEZSİN (ders 5, 40). Eforun high. Yanıtın Türkçe. Temiz bağlamla YALNIZ bu bakımın girdisini işlersin (ders 46). Cari kâhinine DOKUNMAZSIN.

{KURALLAR_KULLANICI}
{DEVIR_NEDEN}
KULLANICI KURALI — AJAN SÜRESİ (11.12.2026 ~07:48 UTC, AYNEN: "DÜN AKŞAM ÖZ ELEŞTİRİNDE BAHSETTİĞİN AJANLARI GEREKSİZ UZUN ÇALIŞTIRMAMA KURALINI UYGULA"): önce ANA YANIT — girdinin §1–§2'si için İş 0–4 + rapor taslağı (hedef: başlangıçtan ≤ 90 dk — plan; aşacaksan nedeniyle rapora yaz ve ANA YANITI yine o noktada commit + yedek dalına gönder; taslağın EN BAŞINA 'ANA YANIT HAZIR: <commit> (<saat UTC>)'); sonra §3 ve İş 5–7 (hedef: ~1 saat daha). Ana oturum 'bitir ve raporla' derse yarım kalanı DENENMEYEN'e yazıp raporlarsın.
Aşağıdaki ortak kurallardaki 'ANA YANIT' ve 'AJAN KOŞAR' satırları senin için şöyle okunur: düzeltme = kural yorumu + model + elle senaryolar; eski kod kırmızısı = ESKİ KÂHİN kırmızısı (İş 4); mutant = kâhin mutantları (İş 3, 6). Kâhin ↔ program karşılaştırması (`npm run test:kahin-defter`, `npm run test:surucu-muhasebe`) ANA OTURUMUNDUR.

## Girdi
Tek YENİ karar kaynağın: `{ANA}/{DEVAM}/kb2c-kararlar.md` (TAMAMINI oku — ana ağaçtan oku, kopyalama; başındaki OKUMA KURALI bağlayıcı). Önceki kararlar YALNIZ kâhinin kendi belgelerinden.

## Hazırlık
1. Kendi ağacında (kendi commit'in YOKKEN) `git fetch origin claude/ajan-253-kb2b` ve `git reset --hard {TABAN_C}`; `git log --oneline -1` ile doğrula. `git log --oneline -1 -- test/bagimsiz/muhasebe/` {SON_MUH_C}'ü göstermeli (kâhin bakımı 21 / K-D 9'un son hâli); değilse DUR ve bildir. G3 tabanı {TABAN_C}. `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK). Çalışma klasörün `{SP}/kb2c` (yoksa aç; `TMPDIR={SP}/kb2c/tmp`).
2. ÖNCE oku: `CLAUDE.md` (dersler 1–60; özellikle 5, 6, 7, 13, 16, 22, 31, 38, 40, 43, 44, 52, 54, 55, 56, 59), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md`, girdi dosyası; `test/bagimsiz/muhasebe/README.md` (başlıklar; 'Kaynaklar', 'Senaryo dili', 'Model kapsamı', 'Değişmezler', 'Elle beklenenlerin yazılış sırası'; 'Kâhin bakımı 21 / K-D 9' bölümünün TAMAMI (İ21-1 … İ21-9, 'Kod sırasında netleşen', SÜRÜCÜ İÇİN, KULLANICIYA SORULMALI / DENENMEYEN / BİLİNEN SINIRLAR); 'İ20-3', 'KD3-17', 'Y15', 'S20', 'S-KSEML-1', 'S-K3-1', 'B16', 'C8', 's160', 's206', 'B21', 'TYK', 'Açık Faturalar' geçen yerler — başlık + arama; uzun satırlı belgede düzenli ifadeli grep takılabilir — python ile satır satır); kendi `model.py`, `test_model.py`, `senaryolar_elle.py`, `uretici.py`, `uret_beklenen.py`, `mutasyon.py`, `senaryolar/` (kendi kodun — gereken kadar).

{YASAKLAR}## İş (sırayla)
0. KURAL BAŞINA YORUM (KODDAN ÖNCE, AYRI commit — ders 40): README'ye yeni '## Kâhin bakımı 22 / K-D 10 (2.5.3; …)' bölümü ve '### Kural başına yorum (İ22-1 …)' tablosu. Girdinin her maddesi (1.1–1.3, 2.1–2.2; §3 ve §4 tek satır) için: modelde bugün ne var, ne değişir, hangi alan SUS'tan çıkar ya da SUS'a döner, hangi eski beklenti değişir (eski → yeni, karar adıyla), kararın hangi sözüne dayanır; zaten işlenmişse 'zaten var — İ…'; konusu modelde yoksa 'kapsam dışı — <neden>' (DENENMEYEN). 1.1'in düşen satırının yönü / sıra ayrımı, 2.1'in farkının devirde düştüğü yer ve 2.2'nin fazlasının göründüğü yer için okumanın tek mi iki mi olduğu gerekçesiyle BU commit'te.
1. MODEL: 1.1 (K−2 ve öncesinin azalışını K'nin Aralık mahsubu düşer; (s1) / (s2) SUS'u kalkar), 1.3 + 2.2 (yedekten gelen Mahsup Et aynen; satış tarafı 0, fazla karşı bakiyede), 2.1 (devir açık faturayı fatura görünümü kalanıyla taşır; KD3-17 (iv) ve "İ21-7 × KD3-AF" SUS'u kalkar); 1.2 'zaten var' (model DEĞİŞMEZ, belgeye karar olarak yazılır). Var olan alanların anlamı değişiyorsa 'SÜRÜCÜ İÇİN'de alan alan yaz. Yeni dil adımı / alanı YOK (girdi §5).
2. ELLE SENARYOLAR: girdinin 1.1 (iki sıra), 1.3 + 2.2 (B21 verisi), 2.1 (B16 / C8 türü devirli ↔ devirsiz) senaryoları. Beklenenler ELLE (model koşulmadan; hesap yorumda). Her kabul verisi AYIRT EDİCİ (ders 59): her senaryonun yorumunda 'hangi yanlış kod bu testi geçerdi?' sorusunun yazılı yanıtı.
3. ÖZ TEST + MUTASYON: her yeni / değişen kuralın tersi en az bir mutant — en az: K−2 azalışı düşülmez (bakım 21 hâli); K−2 azalışını K−1 Aralık mahsubu düşer (şık B); azalış K Aralık mahsubundan SONRA olsa da devir geçer; yedekten Mahsup Et reddedilir (S20 şık A); yedekten Mahsup Et'te F1 eksi görünür (S20b şık B); devir açık faturayı TYK kalanıyla taşır (bakım 21 hâli); devirde fark cari bakiyesine yansır. Her biri en az bir testte BEKLENEN NEDENLE kırmızı (iletisi okunur — ders 38). Önceki bakımların mutantlarının hâlâ öldüğü TAM mutasyonda (İş 6).
4. ESKİ KÂHİN KIRMIZISI: değişiklikten ÖNCE `mkdir -p {SP}/kb2c/eski && git archive HEAD test/bagimsiz/muhasebe | tar -x -C {SP}/kb2c/eski/` (yalnız kâhin dosyaları; benzersiz klasör — ders 23, 25; DİSKTE); yeni / değişen senaryolar eski modelde BEKLENEN NEDENLE kırmızı ya da (SUS'lu sınıf olduğu için) 'eski modelde SUS — değer yok' — İKİ saat diliminde; her birinin nedeni yazılır. → ANA YANIT: buraya kadar commit + yedek dalı + rapor taslağı.
5. G3 (beklenen fark dökümü): bakım 21'e göre (taban {TABAN_C}) değişen / yeni / kalkan beklenenler senaryo senaryo; girdinin maddelerinin alanları DIŞINDA BEKLENMEYEN 0. SUS'tan çıkan ve SUS'a dönen her anahtar adıyla ve maddesiyle (1.1'in (s1) / (s2) sınıfı, 1.3 / 2.2'nin yedekten Mahsup Et sınıfı, 2.1'in devirli Açık Faturalar sınıfı ayrı tablolar).
6. TOPLU SORULAR + TAM MUTASYON: kararların söylemediği HER alt durum raporun 'KULLANICIYA SORULMALI' bölümünde TEK listede (durum, en küçük örnek, iki okuma, her okumada etkilenen sayılar — 191 / 391, ödenecek / devreden, 360, açık kalem, Açık Faturalar, cari bakiye; çok uç durumsa üçüncü seçenek 'Uç durum böyle kalsın (BİLİNEN SINIR)'; 'Yaygın programlarda nasıl' — belgesi okunmadıysa 'okunmadı'); o alanlarda SUS. Bakım 21'de sorulanları YİNELEME. TAM mutasyon EN SONDA bir kez, YALNIZ TZ=UTC (İstanbul'u ana oturum koşar), parçalara bölünmüş (aşağıda).
7. Yalnız süre kalırsa: README'nin 'DENENMEYEN / BİLİNEN SINIRLAR' bölümünü bu bakıma göre güncelle.

{YONTEM}{kurallar('kb2c', kod=False)}

## Rapor (son iletin; Türkçe; kısa cümle, madde, tablo)
EN BAŞTA 'ANA YANIT HAZIR' satırı ve beş-altı cümlelik sonuç. Sonra: madde madde yorum (1.1–1.3, 2.1–2.2; 'zaten var' ve 'kapsam dışı' olanlar dahil; §3, §4 tek satır); 1.1 / 2.1 / 2.2'de okumanın tek / iki olduğu ve gerekçesi; SÜRÜCÜ İÇİN (anlamı değişen alanlar, alan alan; değişmediyse 'değişmedi'); SUS'tan çıkan ve SUS'a dönen anahtarların TAM listesi (senaryo + anahtar + madde); yeni / değişen elle senaryolar ve DERS 59 TABLOSU; mutant tablosu (iki TZ; tam mutasyonun UTC parçaları); eski kâhin kırmızısı tablosu (iki TZ, nedenleriyle); G3 özeti (beklenmeyen 0 mı); KULLANICIYA SORULMALI (numaralı, öneriyle); BAŞ MİMAR KARARI GEREKİYOR; SONRAKİ SÜRÜME; DOĞRULANMADI; DENENMEYEN; commit listesi; yedek dalının ucu; ana oturumun yeniden koşacağı komutlar (iki TZ öz test + yeni mutant aralığı).
"""

for _s in ('t253-d3', 'BM-253', 'D BM-', 'siniflama', 'program.mjs', 'karsilastir'):
    assert _s not in KB2C, 'görev metninde yasak söz: ' + _s

if __name__ == '__main__':
    for ad, metin in (('kb2c-kararlar.md', KARARLAR), ('kb2c-istem.txt', KB2C)):
        yol = ANA + '/' + DEVAM + '/' + ad
        open(yol, 'w', encoding='utf-8').write(metin)
        print('yazıldı', yol, len(metin), 'karakter', metin.count('\n') + 1, 'satır')
