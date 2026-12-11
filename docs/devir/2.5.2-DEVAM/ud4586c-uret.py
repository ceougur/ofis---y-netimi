#!/usr/bin/env python3
# 2.5.2 UD #4586 DÜZELTME TURU — DEVAM 2 (ajan 'ud4586c'; BAŞ MİMAR KARARI BM-UD4586-DVR-1 = A) — görev metni üreticisi. Ana oturum.
# Önceki ajan (ud4586b) devirsiz dosyada düzeltmeyi bitirdi (b506d2bd0) ve devirli dosyada aynı hatanın kaldığını buldu; ana oturum iki TZ'de yeniden üretti
# (iş listesi D BM-UD4586B-R (5)). Bu metin ana metnin (ud4586-istem.txt) ve ud4586b-istem.txt'in EKİDİR; çelişkide bu metin geçer.
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/ud4586c-uret.py   (çıktı: docs/devir/2.5.2-DEVAM/ud4586c-istem.txt — göndermeden önce OKUNUR, ders 56)
import subprocess

ANA = '/home/user/ofis---y-netimi'
DEVAM = 'docs/devir/2.5.2-DEVAM'
TABAN_B = 'b506d2bd0'  # ud4586b'nin son commit'i (yedek dalı claude/ajan-252-ud4586b ucu)


def _git(*a):
    r = subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True)
    assert r.returncode == 0, ('git', a, r.stderr)
    return r.stdout


def oku(yol):
    return open(ANA + '/' + yol, encoding='utf-8').read()


IS = oku('docs/2.5.2-IS-LISTESI.md')
D_SAT = IS.split('\n## D. KARARLAR', 1)[1].split('\n')


def dblok(kod):
    yer = [i for i, l in enumerate(D_SAT) if l.startswith('- ' + kod + ' (')]
    assert len(yer) == 1, (kod, len(yer))
    i = yer[0]
    j = i + 1
    while j < len(D_SAT) and D_SAT[j].strip() and not D_SAT[j].startswith('- ') and not D_SAT[j].startswith('#'):
        j += 1
    return '\n'.join(D_SAT[i:j]).rstrip()


# Taban denetimi: b506d2bd0 yedek dalının ucu, t252-ud4586-taban'ın torunu; program farkı yalnız iki dosya.
_git('fetch', '-q', 'origin', 'claude/ajan-252-ud4586b')
uc = _git('rev-parse', '--short=9', 'FETCH_HEAD').strip()
assert uc == TABAN_B, ('yedek dalının ucu değişti', uc)
r = subprocess.run(['git', '-C', ANA, 'merge-base', '--is-ancestor', 't252-ud4586-taban', TABAN_B])
assert r.returncode == 0, 'b506d2bd0 tabanın torunu değil'
fark = sorted(_git('diff', '--name-only', 't252-ud4586-taban', TABAN_B, '--', 'server', 'client', 'tools', '.github', 'package.json').split())
assert fark == ['server/lib/obligation-queue.mjs', 'server/routes/invoices.mjs'], fark

DVR = dblok('BM-UD4586-DVR-1')
BR = dblok('BM-UD4586B-R')
LINKED = dblok('BM-UD4586B-LINKED')
SURE = dblok('BM-SURE-1')

METIN = f"""# 2.5.2 UD #4586 DÜZELTME TURU — DEVAM 2 (ajan 'ud4586c'; yedek dalı claude/ajan-252-ud4586c)

Sen bu turun İKİNCİ DEVAM ajanısın (ders 46: her tur temiz bağlamlı yeni ajan). Önceki ajan ('ud4586b') kilitli (devirsiz) dosyada düzeltmeyi bitirdi ({TABAN_B}) ve DEVİRLİ dosyada aynı hatanın düzelmediğini buldu; ana oturum bunu iki saat diliminde yeniden üretti. Baş mimar kararı BM-UD4586-DVR-1 = A (aşağıda AYNEN): devirli dosyada aynı uzantı BU turda. Görevin DAR: yalnız devirli dosyadaki arşiv başvurulu iade.

## GÖREV METNİN DÖRT KAYNAK
1. ANA METİN: `{ANA}/{DEVAM}/ud4586-istem.txt` — baştan sona OKU. KULLANICI KARARLARI, BULGU, KULLANICI KURALI / DERS satırları, Ortak kurallar ve Rapor bölümleri AYNEN geçerli.
2. BİRİNCİ EK: `{ANA}/{DEVAM}/ud4586b-istem.txt` — SÜRE VE KAPSAM, BAŞ MİMAR KARARI BM-UD4586-AJ-1, UYGULANACAK TASARIM ve BEKLENEN SAYILAR AYNEN geçerli (devirsiz yolun kuralı ve sayıları; senin işin bu kuralı devirli dosyaya taşımak).
3. Önceki ajanın raporu `{DEVAM}/ud4586b-rapor.md` ve tasarım notu `{DEVAM}/ud4586b-tasarim.md` (kendi ağacında, Hazırlık 1'den sonra).
4. BU DOSYA — ikisinin EKİDİR; ÇELİŞKİDE BU DOSYA GEÇER. 'Hazırlık', 'İşler', 'Kabul' ve 'DOSYA SINIRI' bölümlerinin yerine aşağıdakiler geçer.
ADLAR: ana metindeki 'ud4586' / ek metindeki 'ud4586b' adlarını 'ud4586c' oku — yedek dalı `claude/ajan-252-ud4586c`, rapor `{DEVAM}/ud4586c-rapor.md`, tasarım notu `{DEVAM}/ud4586c-tasarim.md`, kanıt `docs/kanit/2026-12-11/ud4586c-*`, koşu adları `ud4586c-<ad>`, geçici klasör `TMPDIR=/root/destek-ortam/ud4586c/tmp`, eski kopya `/root/destek-ortam/ud4586c/eski-b`.

## SÜRE VE KAPSAM (ek metindekinin yerine; kullanıcı kuralı iş listesi D, AYNEN:)
{SURE}

Bu turda:
- DAR: kod + kendi yeni test dosyan + yalnız yeni satırların mutasyonu. Tam `npm test`, uçtan uca (e2e), geniş komşu taraması, mevcut testlerin ikinci TZ'si, mutabakat / güvenilirlik tohumları, kâhin / sürücü karşılaştırması, gerçek veri, hız ölçümü ve ekran yürüyüşü ANA OTURUMDA ve CI'de — sen KOŞMA.
- ÖNCE ANA YANIT (hedef ~60–90 dk): İş 0 + İş 1 + İş 2 ÇEKİRDEK iki TZ YEŞİL, eski kopyada beklenen nedenle KIRMIZI, ud4586b'nin test dosyası yeni kodda iki TZ 29 / 29 → commit + yedek dalı + rapor taslağına 'ANA YANIT' bölümü → hemen commit + gönder. Ana oturum yeniden koşusuna bu commit'ten BAŞLAR; sen kalanla sürersin.
- SONRA KALAN: İş 2'nin kalanı, İş 3, İş 4. Toplam hedef ~2–2,5 saat; aşılıyorsa süren adımı bitir, kalanları DENENMEYEN'e yaz, raporu ver.
- KAPSAM DARALTMA: ana oturum 'bitir ve raporla' gönderirse süren koşunu bitir (yenisini başlatma), bitmeyenleri DENENMEYEN'e yaz, raporu ver (ders 46).

## Hazırlık (ana metnin ve ek metnin 'Hazırlık' maddelerinin yerine)
1. Kendi ağacında (kendi commit'in YOKKEN): `git fetch origin claude/ajan-252-ud4586b` → `git reset --hard {TABAN_B}` → `git log --oneline -1` {TABAN_B} göstermeli; `git merge-base --is-ancestor t252-ud4586-taban HEAD` başarılı olmalı; `git diff t252-ud4586-taban --stat -- server client` YALNIZ `server/lib/obligation-queue.mjs` ve `server/routes/invoices.mjs` göstermeli. Biri tutmazsa DUR, raporla.
2. Oku: önceki ajanın raporundaki 'BULGU: devirli dosyada' bölümü; yoklama `docs/kanit/2026-12-11/ud4586b-devirli-yoklama.mjs.txt` ve çıktıları `docs/kanit/2026-12-11/ud4586b-devirli-*.log`; ana oturumun yeniden üretimi: `git fetch origin claude/ajan-252-ana` → `git show FETCH_HEAD:yedek-ana/d2/ud4586-yk/devirli/ozet.txt`.
3. Arşiv iadesinin bugünkü yolu (okumaya başlangıç noktaları — tahmin değil, kodda doğrula): `server/routes/invoices.mjs` (arşivdeki faturaya iade — `arsiv:<yıl>:<fatura>` başvurusu; `parseArchiveInvoiceId` / `parseKalemInvoiceId` kullanan bölgeler; açık kalemde devir kalemi, K'de kapanmış faturada '' + arşiv başvurusu), `server/lib/devir/archive-invoices.mjs` (`writeReturnArchiveRef` — archive_refs satırı: src_table 'invoices', field 'original_id', archive_id = asıl fatura, doc_date = asıl faturanın tarihi, year), tek borç sırası `server/lib/obligation-queue.mjs` (`ownReturnLinks` — önceki ajanın uzantısı; iade bağının kilit dalı ve işaret kapısı).
4. Eski kopya (kırmızı kanıtı için; DİSKTE): `git worktree add --detach /root/destek-ortam/ud4586c/eski-b {TABAN_B}` — kırmızılar {TABAN_B}'a karşı (önceki ajanın son kodu). Eski kopyaya yalnız YENİ test dosyan ve kendi fikstürün girer (ders 51).

## BAŞ MİMAR KARARI BM-UD4586-DVR-1 = A (iş listesi D, AYNEN; kullanıcıya gösterilir, değiştirebilir)
{DVR}

## ÖNCEKİ AJANIN SON RAPORUNUN ANA OTURUM ÖZETİ (iş listesi D, AYNEN)
{BR}

{LINKED}

## UYGULANACAK TASARIM
1. TEK KURAL, TEK YER: devirli dosyada arşiv başvurulu iade için `ownReturnLinks`'in AYNI kuralı — işaretli; asıl faturanın tarihi (arşiv başvurusundaki tarih) güncel kilit gününde ya da öncesinde; güncel kilit zinciri kapsıyor. Faturanın kartı yeni yıla taşınan KENDİ kartı (kartın fatura bağını kodda doğrula); faturanın kalemi K'de kapanmışsa doğrudan kartın açık taksitleri en eski vadeden; üst sınır taksitin kilit anındaki açığı; artan bağsız (K1). İKİNCİ bir kural / kopya YAZILMAZ: iadeyi asıl faturasına bağlayan çözümleme (belge bağı ya da arşiv başvurusu) TEK yardımcıda, uzantı onu kullanır.
2. İŞARET: devirli dosyada arşiv yoluyla yazılan iadeye 'kuralına giren' işareti bugün yazılıyor mu — kodda doğrula. Yazılmıyorsa arşiv iadesi bölgesinde yazılır; ölçü devirsiz yolunkiyle AYNI (yalnız kilit varken yazılan iade).
3. TEK KAYNAK: kartın Ödenen / Kalan'ı, Açık Kalemler, Gecikmiş Borç, Alacak Yaşlandırma ve Ödeme Hatırlatma aynı sıradan okunur — ekranlara / raporlara ayrı düzeltme EKLENMEZ.
4. DEVİR YOLLARI: devir iş parçacığı, plan okuyucu, takas, Devri Yenile ve Geri Al koduna DOKUNULMAZ. Devri Yenile'den sonra sayılar aynı kalmalı (test); kalmıyorsa DUR, raporda (kod değişikliği yapmadan).
5. HIZ: tek borç sırası her cari okumasında koşar → ek okuma YALNIZ arşiv başvurulu iadesi olan carilerde, TOPLU (ders 47 — öğe başına sorgu yok). Okuma / SQL / döngü sayısındaki değişimi raporda yaz (ölçüm YOK — ana oturum ölçer).
6. Kodlamadan ÖNCE (≤ 20 dk): `{DEVAM}/ud4586c-tasarim.md` — bağın çözümlendiği yer, işaretin bugünkü durumu, kartın bulunuşu, kilit anı geçişi, uzantının devirli dosyada uygulanmadığı durumlar, çekirdek testlerin DERS 59 planı (her test: beklenen sayı · ayırt ettiği yanlış yollar). Commit + yedek dalı, SONRA kod.

## BEKLENEN SAYILAR (program kodundan TÜRETİLMEDİ — kaynak: devir ilkesi devirli = devirsiz (BM-UD4586-DVR-1; S-D4A11-3 = A emsali) + ek metnin BEKLENEN SAYILAR'ı (kullanıcı kararları S-UD4586-1 = A, S-KS35-2 = A, S-KLDK-2 = A))
Kurgu önceki ajanın yoklamasındaki gibi: cari 01.10.2026; D satışı 01.11.2026 (eski borç; B'de yok); F 01.12.2026 900 = 3 × 300, kart taksitleri 01.02 / 01.03 / 01.04.2027; 10.12.2026 kart tahsilatı 300 (nakit); Aralık KDV mahsubu; devir (K = 31.12.2026); kilit K; 10.01.2027 F'ye iade (B / B2: 3 adet = 900; K2: 1 adet = 300); saat 15.01.2027.
Sütunlar: kart Toplam / Ödenen / Kalan · açık taksitler · bakiye · gecikmiş — devirli = devirsiz:
- B  (eski borç yok):   900 / 900 / 0 · yok · −300 · 0          ({TABAN_B}'da da böyle — değişmemeli)
- B2 (eski borç 1.000): 900 / 900 / 0 · yok · 700 · 700
- K2 (iade 300 + eski borç 1.000): 900 / 600 / 300 · 01.04.2027 300 · 1.300 · 1.000
- Alacak Yaşlandırma: devirli = devirsiz (K2: Vadesi Gelmemiş 300 · 61–90 Gün 1.000 · Toplam 1.300).
- {TABAN_B} (eski kopya) devirli sayıları — kırmızıların BEKLENEN NEDENİ: B2 900 / 300 / 600 · 01.03 + 01.04 · 700 · 100; K2 900 / 300 / 600 · 01.03 + 01.04 · 1.300 · 700.
- Faturanın açığı / Açık Faturalar devirli dosyada devrin kendi biçimiyle (arşivdeki fatura, devir kalemi) görünür — devirsizle karşılaştırma YALNIZ kartın taksitleri, cari bakiyesi, gecikmiş borç ve Alacak Yaşlandırma'da İDDİA edilir; Açık Faturalar'daki gösterim raporda yazılır (fark varsa nedeniyle — iddia değil, ders 40).

## İşler (SIRA: 0 → 1 → 2 → 3 → 4; her madde ayrı commit; biri soru doğurursa diğerleri sürer)
0. Tasarım notu (tasarım 6).
1. KOD — tasarım 1–5.
2. TESTLER — yeni dosya `test/ud4586c-devirli-iade-252.test.mjs` (kalıcı; iki TZ; devirli dosya ajanın yoklamasındaki fikstürlerle — `devirliKur`; her testte devirli ve devirsiz AYNI veriyle; ders 59 tablosu raporda):
   ÇEKİRDEK (ANA YANIT bunlarla): (a) B2, (b) K2, (c) B — her biri devirli = devirsiz, sayılar yukarıda; (d) DEĞİŞMEYENLER — devirli dosyada kilit YOKKEN yazılmış arşiv iadesi (uzantı uygulanmaz; {TABAN_B} ile aynı sayılar).
   KALAN: (e) devirli dosyada geri ödemeli iade (nakit) — devirli = devirsiz; (f) devirli iadenin Düzenle ve İptal / Sil yolları — devirli = devirsiz; (g) Devri Yenile'den sonra sayılar aynı; (h) aynı carinin iki arşiv faturası (ikisi de kartlı) — iade yalnız KENDİ faturasının kartına.
   Ayrıca: `test/ud4586b-iade-kart-252.test.mjs` (DEĞİŞTİRİLMEDEN) yeni kodda iki TZ 29 / 29.
   Sayılar VERİ TABANINDAN / yanıt gövdesinden (ders 3, 12); göreli tarih + sahte saat (ders 13, 22).
3. ETKİLENEN MEVCUT TESTLER (DAR; tek TZ — UTC; toplam ≤ ~30 dk): arşiv iadesi ve devirli iade testleri — `git grep -l -E "arsiv:|archive_refs|writeReturnArchiveRef|returnable" -- test ':!test/bagimsiz' ':!test/mutabakat' ':!test/guvenilirlik' ':!test/e2e'` + önceki ajanın İş 3 listesi (raporunda); liste rapora. Kırmızı çıkarsa nedenini oku, düzelt ya da DUR (beklenti değiştirilecekse gerekçesi raporda — ders 28, 40).
4. MUTASYON (tek TZ — UTC; ayrı kopyada, DİSKTE; yalnız YENİ satırlar; yeni test dosyan + ud4586b'nin dosyası + İş 3'ün arşiv iadesi dosyaları): (n1) arşiv başvurusu çözümlenmez (eski davranış); (n2) asıl faturanın tarih koşulu (≤ kilit günü) yok sayılır; (n3) işaret koşulu yok sayılır; (n4) faturanın kendi kartı yerine carinin başka kartı / kapsayan Mevcut Borç kartı seçilir; (n5) bağın üst sınırı (kilit anındaki açık) yok sayılır — hepsi ÖLMELİ; yaşayanın nedeni raporda (eşdeğerse gerekçesiyle).

## Kabul (ana metnin ve ek metnin 'Kabul'ünün yerine)
- ANA YANIT: (a) (b) (c) (d) iki TZ YEŞİL; eski kopyada (a) ve (b) BEKLENEN NEDENLE KIRMIZI (iletisi okunur — ders 7, 38); (c) ve (d) eski kopyada da YEŞİL (kırmızıysa nedenini oku, DUR, raporda); ud4586b'nin dosyası yeni kodda iki TZ 29 / 29.
- TAMAMI: kalan testler iki TZ YEŞİL; 4'teki mutantların hepsi ÖLDÜ (ya da eşdeğerliği gerekçeli); 3'teki dosyalar UTC'de YEŞİL. Süre hedefini aşan ya da 'bitir ve raporla' ile kesilen madde DENENMEYEN'de adıyla.
- `git diff {TABAN_B} --stat` yalnız DOSYA SINIRI içinde.

## DOSYA SINIRI (ana metindekinin ve ek metindekinin yerine)
- İZİNLİ: `server/lib/obligation-queue.mjs` (yalnız iadeyi asıl faturasına bağlayan çözümleme, `ownReturnLinks` bölgesi ve onların toplu okuması), `server/routes/invoices.mjs` (yalnız arşivdeki faturaya iadenin işaret / bağ yazımı bölgesi — gerekiyorsa; önce tasarım notuna gerekçe), `server/lib/devir/archive-invoices.mjs` (yalnız gerekiyorsa okuma yardımcısı — önce gerekçe), yeni test dosyan ve kendi fikstürün, `ud4586c-*` belgeleri ve kanıtı.
- YASAK: devir iş parçacığı, plan okuyucu, takas, Devri Yenile / Geri Al ve devir rotaları; muhasebe çekirdeği ve Ana Defter; `client/**`; `test/bagimsiz/**`, `test/mutabakat/**`, `test/guvenilirlik/**`, `test/e2e/**`; `.github/**`; `package.json`; `tools/**`; `test/ud4586b-iade-kart-252.test.mjs` ve önceki ajanların `ud4586*` belgeleri / kanıtı (DEĞİŞMEZ).

## Rapor (ana metnin 'Rapor'una ek)
- EN BAŞTA: devirli B / B2 / K2 sayıları önce ({TABAN_B}) → sonra, iki TZ; bağın nasıl çözümlendiği (bir paragraf); işaretin durumu; Açık Faturalar'daki devirli gösterim.
- Kâhin / sürücü / mutabakat modelinin hangi senaryo türlerini etkileyebileceği (devirli iade + eski borç) — yalnız ad / tür; eşlemeyi ana oturum yapar.
- Ana oturumun yeniden koşacağı komutlar (yeni test dosyan, ud4586b dosyası, İş 3 listesi, mutasyon betiği) ve yedek dalının son commit'i (`git ls-remote origin claude/ajan-252-ud4586c`).
"""

open(ANA + '/' + DEVAM + '/ud4586c-istem.txt', 'w', encoding='utf-8').write(METIN)
print('yazıldı', len(METIN), 'karakter; taban', TABAN_B)
