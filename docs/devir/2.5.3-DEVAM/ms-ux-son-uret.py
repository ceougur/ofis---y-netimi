#!/usr/bin/env python3
# 2.5.3 SON ADAY — MALİ MÜŞAVİR S + UI/UX, TEK ajan (ajan 'ms-ux-son', yedek dalı claude/ajan-253-ms-ux-son). Dayanak: plan E.2 ("Son aday incelemeleri kapıdan ÖNCE,
# aynı anda: mali müşavir S + UI/UX") ve F-3 = A (çekirdek bitince bitiş çizgisi kuralları 2.5.3'e de). BAŞ MİMAR YORUMU (D BM-253-MSUX-0): ayrı bir 'TEK dar kontrol' YOK —
# her paket ailesinin son turu kendi dar kontrolünü gördü (yüksek / orta yok), aday = incelenmiş ağaçların birleşimi (fark denetimiyle).
# Görev metni ms-ux-son-istem.txt + karar özeti ms-ux-son-kararlar.md. Ajan kodu GÖRMEZ (docs/erp/MALI-MUSAVIR-AJANI.md §2) — UI/UX tarafı da.
# Kararlar AYNEN: 2.5.2 iş listesi D BM-SORU-46 (planın sekiz sorusunun yanıtı) + plan F ve E.2 + 2.5.3 iş listesi C (sorular ve yanıtları) + D BM-253-SORU-* + planın çekirdek
# paket satırları ve o satırların 2.5.2 iş listesindeki metni (plan commit'i 4728d9403) + 2.5.3 iş listesi B (üstü çizili hariç). 2.5.2'nin süren kararları:
# docs/devir/2.5.2-DEVAM/ms-ux-son-kararlar.md §1–§5 (ajan OKUR). VERİLMEZ: ana oturumun kanıtı, öbür ajanların görev metni / raporu, KAYIT ve iş listesinin kendisi.
# Emsal: docs/devir/2.5.2-DEVAM/ms-ux-son-uret.py. Ana oturum, 21.12.2026.
# Önizleme: DENEME=1 TABAN_B=t253-g1-brl python3 -I docs/devir/2.5.3-DEVAM/ms-ux-son-uret.py   (DENEME'de dosya yazılmaz; yalnız boyut ve denetim)
# Gerçek: python3 -I docs/devir/2.5.3-DEVAM/ms-ux-son-uret.py   (yerel etiket t253-son-aday = aday belgeleri birleşmiş son aday; etiket defterine yazılır)
import os, re, subprocess
ANA_ = '/home/user/ofis---y-netimi'
exec(open(ANA_ + '/docs/devir/2.5.3-DEVAM/ortak.py', encoding='utf-8').read())  # SP, ANA, DEVAM, PLAN, KURALLAR_KULLANICI, DEVIR_NEDEN, kurallar()
DENEME = os.environ.get('DENEME') == '1'
AD = 'ms-ux-son'
TABAN_B = os.environ.get('TABAN_B', 't253-son-aday')
ESKI = 'v2.5.2'
PLAN_C = '4728d9403'  # 2.5.3 plan taslağının ilk commit'i — planın "B n" numaraları bu commit'teki 2.5.2 iş listesinin satırları


def git(*a):
    r = subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True)
    assert r.returncode == 0, ' '.join(a) + ': ' + r.stderr
    return r.stdout


UC = git('rev-parse', TABAN_B + '^{commit}').strip()
assert subprocess.run(['git', '-C', ANA, 'merge-base', '--is-ancestor', 't253-g1d-aday', TABAN_B], capture_output=True).returncode == 0, 'taban G1d içermiyor'
ESKI_UC = git('rev-parse', ESKI + '^{commit}').strip()
if not DENEME:
    assert git('show', TABAN_B + ':package.json').count('"version": "2.5.3"') == 1, 'tabanda sürüm 2.5.3 değil (aday belgeleri birleşmedi mi?)'
    git('cat-file', '-e', TABAN_B + ':docs/2.5.3-DEGISIKLIKLER.md')
    assert os.path.exists(ANA + '/docs/2.5.3-DEGISIKLIKLER.md'), 'ana ağaçta DEGISIKLIKLER yok'
    assert git('rev-parse', 'HEAD').strip() == UC or subprocess.run(['git', '-C', ANA, 'merge-base', '--is-ancestor', UC, 'HEAD'], capture_output=True).returncode == 0, 'ana ağaç tabanı içermiyor'
assert os.path.exists(SP + '/' + AD + '/arac/baslat.mjs'), 'başlatıcı yok'

# ---- kaynaklar ----
L253 = open(ANA + '/docs/devir/2.5.3-IS-LISTESI.md', encoding='utf-8').read().split('\n')


def bolum(L, bas):
    a = [i for i, l in enumerate(L) if l.startswith(bas)]
    assert len(a) == 1, (bas, len(a))
    a = a[0]
    b = [i for i in range(a + 1, len(L)) if L[i].startswith('## ')]
    return L[a + 1:(b[0] if b else len(L))]


C = [l for l in bolum(L253, '## C. ') if l.strip()]
assert C and all(l.startswith('- ') for l in C), [l[:40] for l in C if not l.startswith('- ')]
assert len(C) >= 39, len(C)
DS = [l for l in bolum(L253, '## D. ') if l.startswith('- BM-253-SORU-')]
assert len(DS) >= 25, len(DS)


def kanitsiz(l):  # ana oturumun kanıt / ağaç yolu karar metninden çıkarılır (prensip §3: ana oturumun kanıtı verilmez); kalan metin AYNEN
    l = re.sub(r'(claude/ajan-253-ana\s+)?yedek-ana/[^\s;,)]+', '(ana oturumun kanıtı)', l)
    return re.sub(r'ana-yk/[^\s;,)]+', '(ana oturumun ağacı)', l)


_once = sum(1 for l in C + DS for y in ('yedek-ana/', 'ana-yk/') if y in l)
C, DS = [kanitsiz(l) for l in C], [kanitsiz(l) for l in DS]
assert _once >= 3 and not any(y in l for l in C + DS for y in ('yedek-ana/', 'ana-yk/', 'ajan-253-ana')), 'kanıt yolu kaldı'
BL = [l for l in bolum(L253, '## B. ') if l.strip() and not l.startswith('- ~~')]
assert len(BL) >= 45 and not any(l.startswith('#') for l in BL), len(BL)
for _k in ('S-G1-TAM-FREN', 'P1F-KAPSAYAN-KARTSIZ', 'S-P345F-1', 'S-P1-GOC-1'):
    assert any(_k in l for l in BL), _k

PL = open(ANA + '/' + PLAN, encoding='utf-8').read().split('\n')
_f = PL.index('## F. KULLANICIYA TEK İLETİDE SORULACAKLAR')
_g = [i for i, l in enumerate(PL) if l.startswith('## G.')][0]
F_BLOK = '\n'.join(PL[_f + 1:_g]).strip()
E2 = [l for l in PL if l.startswith('- Son aday incelemeleri kapıdan ÖNCE')]
assert len(E2) == 1, len(E2)
IS252S = open(ANA + '/docs/2.5.2-IS-LISTESI.md', encoding='utf-8').read().split('\n')
S46 = [s for s in IS252S if s.startswith('- BM-SORU-46 ')]
assert len(S46) == 1 and 'F-3 = A' in S46[0] and 'F-8 (a) = A' in S46[0]

# planın çekirdek paket satırları (B.1 para / defter / KDV ve B.3 görünüm) + o maddelerin 2.5.2 iş listesindeki metni (plan commit'i)
IS252 = git('show', PLAN_C + ':docs/2.5.2-IS-LISTESI.md').split('\n')
CEKIRDEK = re.compile(r'\b(P0|P1|P2|G1|P3a|P3b|P4a|P4b)\b')
TABLO, NUM = [], set()
for _s in ('### B.1', '### B.3'):
    _a = [i for i, l in enumerate(PL) if l.startswith(_s)][0]
    _b = [i for i in range(_a + 1, len(PL)) if PL[i].startswith('### ') or PL[i].startswith('## ')][0]
    _bas = [PL[i] for i in range(_a, _b) if PL[i].startswith('| B |')]
    assert len(_bas) == 1, (_s, len(_bas))
    _satir = []
    for i in range(_a, _b):
        l = PL[i]
        if not l.startswith('| ') or l.startswith('| B |') or l.startswith('|---'):
            continue
        h = [x.strip() for x in l.strip('|').split('|')]
        if not CEKIRDEK.search(h[-1]):
            continue
        _satir.append(l)
        for m in re.finditer(r'(\d{3})(?:\s*[–-]\s*(\d{3}))?', h[0]):
            NUM.update(range(int(m.group(1)), int(m.group(2) or m.group(1)) + 1))
    TABLO.append((PL[_a], _bas[0], '|' + '---|' * (_bas[0].count('|') - 1), _satir))
assert sum(len(t[3]) for t in TABLO) == 28, sum(len(t[3]) for t in TABLO)
assert len(NUM) == 38 and min(NUM) == 179 and max(NUM) == 267, sorted(NUM)
B252 = [(n, kanitsiz(IS252[n - 1])) for n in sorted(NUM)]
for n, t in B252:
    assert t.startswith('- '), (n, t[:40])
assert 'UX-1 ' in dict(B252)[222] and 'MM-2' in dict(B252)[219] and 'S-BRLD-1' in dict(B252)[235], 'satır numaraları kaydı'

KARARLAR = '\n'.join([
    "# 2.5.3 SON ADAY — Mali müşavir S + UI/UX için karar özeti (ana oturum, 21.12.2026; kararlar plandan, iş listesinden ve 2.5.2 iş listesinden AYNEN)",
    "",
    "Bu dosyada programın kodu yoktur; karar metinlerinde geçen dosya / alan / işlev adları, iç kodlar (S-…, KS…, KB2-…, BM-…, 'B n', M45 gibi senaryo adları) ve paket adları "
    "(P1, G1 …) yalnız karar metninin parçasıdır — KOD OKUMA; karar metnini mevzuata, yaygın uygulamaya ve ekranda gördüğüne göre değerlendir. Kararlar ürün sahibinin (kullanıcı) "
    "ya da baş mimarın; kullanıcı değiştirebilir. 'KULLANICI KARARI' / 'YANITLANDI' / 'kullanıcı AYNEN' satırları kullanıcının kendi iletisidir (para / kapama / defter kuralı — "
    "ders 43); 'BAŞ MİMAR KARARI' / 'BAŞ MİMAR YORUMU' satırları kullanıcıya gösterilmiş mimari / işletim kararlarıdır; 'ÖNERİ UYGULANDI' satırları kullanıcının 14.11 kuralıyla "
    "('bana sorun varsa önerilerini uygula') uygulanan önerilerdir. Bir konuda birden çok karar varsa SONRAKİ tarihli olan geçerlidir; 2.5.2'nin bir kararı 2.5.3'te değiştiyse "
    "2.5.3'ünki geçerlidir. Karar satırlarındaki ana oturum kanıt / ağaç yolları '(ana oturumun kanıtı)' / '(ana oturumun ağacı)' diye çıkarıldı (bağımsızlık); metnin "
    "geri kalanı AYNEN.",
    "",
    "## 0. Bu incelemenin ve 2.5.3'ün kapsamının dayanağı (AYNEN)",
    "",
    "Plan E.2 (kullanıcı 12.12.2026 planı onayladı):",
    E2[0],
    "",
    "2.5.2 iş listesi D — planın sekiz sorusunun yanıtı:",
    S46[0],
    "",
    "Plan F bölümü (soruların metni, seçenekler ve öneriler — yanıtları yukarıdaki satırda):",
    "",
    F_BLOK,
    "",
    "## 1. 2.5.3'ün soruları ve yanıtları (iş listesi C — AYNEN, sırayla)",
    "",
    *C,
    "",
    "## 2. 2.5.3'ün karar kayıtları — kullanıcı yanıtlarının uygulanışı (iş listesi D, kullanıcı kararı satırları — AYNEN, sırayla)",
    "",
    *DS,
    "",
    "## 3. 2.5.3'ün ele aldığı 2.5.2 maddeleri (plan B tablosunun çekirdek paket satırları + o maddelerin 2.5.2 iş listesindeki metni, plan commit'i " + PLAN_C + " — AYNEN)",
    "",
    "Bu maddelerde BULGU OLABİLİR: 2.5.2'deki 'BİLİNEN SINIR' / '2.5.3'E' damgası, madde 2.5.3'te ele alındığı için artık geçerli değildir; ne yapılacağı tablonun 'Karar' "
    "sütununda ve §0–§2'deki 2.5.3 kararlarındadır (ör. S-BRLD-1 / S-BRLD-2 2.5.2'de C idi, 2.5.3'te F-4 = A). Satırın 'Paket' sütununda çekirdek DIŞI bir paket (P9, P10, P11, "
    "GK…) geçen KISMI 2.5.4'e kaldı — o kısım hâlâ bilinen sınırdır (ör. B 232'nin KDV Mahsup kısmı).",
    "",
    *[x for t in TABLO for x in (t[0], '', t[1], t[2], *t[3], '')],
    "Maddelerin 2.5.2 iş listesindeki metni (B n = o commit'teki satır numarası):",
    "",
    *[f"B {n}: {t}" for n, t in B252],
    "",
    "## 4. 2.5.2'nin süren kararları",
    "",
    "`docs/devir/2.5.2-DEVAM/ms-ux-son-kararlar.md` §1 (devrin temel kararları), §2 (kapsam — 2.5.2'de olmayanlar: Ödeme Hatırlatma, Gider Ödemesi, Gelir Tablosu / Bilanço "
    "EKRANSIZ; 2.5.3'te de yok — §0 F-1 = B, F-2 = A), §3 (devir zinciri ve 7. adımın kararları), §4 (Dönem Kilidi ailesi — kilitten sonraki iade / tahsilat bunlara uyar), §5 "
    "(bitiş çizgisi — §0 F-3 = A ile 2.5.3'e de) — OKU; 2.5.3 kararları (§0–§3) onları değiştirdiği yerde 2.5.3'ünki geçerlidir. O dosyanın §6'sı (2.5.2'nin açık soruları) "
    "2.5.3'te yanıtlandı (§0 F-4; §1), §7'si aşağıda (§5); §8'i (2.5.2'nin bilinen sınırları) — bu dosyanın §3'ündeki maddeler dışında — hâlâ BİLİNEN SINIR'dır (BULGU SAYMA; "
    "etkisi yazılandan büyükse bulgu).",
    "",
    "## 5. 2.5.1'in KDV Özeti ve Değersiz / Şüpheli Alacak kararları",
    "",
    "`docs/devir/2.5.1-DEVAM/ms-kararlar.md` ve `docs/devir/2.5.1-DEVAM/m2-kararlar.md` (OKU — devirde KDV ve şüpheli alacak bu kurallarla taşınır).",
    "",
    "## 6. 2.5.3'ün bilinen sınırları ve sonraki sürüme bırakılanlar (iş listesi B — AYNEN; üstü çizili satırlar çıkarıldı)",
    "",
    "BULGU SAYMA — ama bir maddenin etkisi yazılandan büyükse (para / defter / KDV sayısı, veri kaybı, devrin yapılamaması / geri alınamaması) bulgu yaz ve hangi maddeyle "
    "ilişkili olduğunu söyle. Teknik (test düzeni, kâhin, sürücü, araç, mutant) satırları seni ilgilendirmez. Kullanıcıya dönük bilinen sınırların kullanıcı dilindeki özeti "
    "`docs/2.5.3-DEGISIKLIKLER.md` 'BİLİNEN SINIRLAR' bölümündedir.",
    "",
    *BL,
    "",
])

# ---- ortak kurallar: inceleme ajanına uymayan kod ajanı satırları çıkarılır (geri kalanı AYNEN) ----
_OK = kurallar(AD, kod=False).split('\n')
_AT = ('- ANA YANIT', '- AJAN KOŞAR', '- Para / kapama')
for _p in _AT:
    assert sum(1 for l in _OK if l.startswith(_p)) == 1, _p
ORTAK = '\n'.join(l for l in _OK if not l.startswith(_AT))
assert 'claude/ajan-253-ms-ux-son' in ORTAK and 'KESİNTİYE KARŞI' in ORTAK and 'BELLEK GRUBU' in ORTAK
_KK = KURALLAR_KULLANICI.split('\n')
assert sum(1 for l in _KK if l.startswith('DERS 58')) == 1
KULLANICI = '\n'.join(l for l in _KK if not l.startswith('DERS 58'))  # ders 58 test yazan ajan içindir

IST = f"""Sen DestekOfis projesinde 2.5.3 SON ADAYININ MALİ MÜŞAVİR S (son aday denetimi) + UI/UX (arayüz ve kullanılabilirlik) incelemecisisin — TEK ajan, TEK tur (eforun high). Dayanak: 2.5.3 planı E.2 (kullanıcı 12.12.2026 planı onayladı, AYNEN: "2.5.3 planını onaylıyorum"): "Son aday incelemeleri kapıdan ÖNCE, aynı anda: mali müşavir S + UI/UX (MALI-MUSAVIR-AJANI)"; plan F-3 = A (kullanıcı 11.12.2026, AYNEN: "önerilerinin hepsini uygun"): 2.5.3 = ÇEKİRDEK, "çekirdek bitince bitiş çizgisi kuralları 2.5.3'e de" (2.5.2'nin S-BITIS-1 = A kuralları — kararlar §4 → 2.5.2 kararlarının §5'i). Bu sürümün her paket ailesinin son turu kodu okuyan ayrı bir dar kontrolden geçti; son aday için ayrıca kod okuyan ajan YOK — sen kodu görmeyen SON bakışsın. SEN KODU GÖRMEZSİN — UI/UX tarafında da: ekranı tarayıcıda gördüğün adlarla, rollerle ve sayfanın ÇALIŞAN DOM'uyla (erişilebilirlik ağacı, hesaplanmış stil) bulursun; kaynak dosyası açmazsın. Tanımın: `{ANA}/.claude/agents/mali-musavir.md` ve `{ANA}/docs/erp/MALI-MUSAVIR-AJANI.md` — TAMAMINI oku ve AYNEN uygula (temas noktası S: "sıfırdan bir yıllık iş akışı, ay ay mizan, yıl sonu, devir, arşiv raporları …; iki şirket; eski sürüm verisi. Her adımda kendi elle hesapladığı beklenen sayı ↔ ekran ↔ PDF ↔ Excel" — bu sürümde aşağıdaki KAPSAM'ın öncelik sırasıyla). Yalnız HATA ve mevzuat / kullanılabilirlik sorunu ararsın; programın, testlerin ve belgelerin dosyalarını DEĞİŞTİRMEZSİN. Tanımındaki "commit ya da push yapma" programın / testlerin / belgelerin dosyaları içindir; kullanıcının YEDEK DALI kuralı gereği (aşağıda) YALNIZ kendi rapor taslağını ve kendi kanıt klasörünü kendi yedek dalına commit + push edersin. Yanıtın ve raporun Türkçe.

ÖNCE oku (dosyalar ana deponun MUTLAK yollarında; çok uzun satırları araç keserse o satırı `sed -n '<n>p' <dosya>` ile tam oku): `{ANA}/CLAUDE.md` (anayasa, kalite çıtası, test kuralı, yazım düzeni, kılavuz kuralı, kalıcı ürün kararları, DEVİR NEDEN DURDU, REFERANS PROGRAMLAR, SORU DÜZENİ, HIZ İLKESİ, dersler — özellikle 11, 12, 13, 14, 39, 43, 57, 59), `{ANA}/docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md`, `{ANA}/{DEVAM}/{AD}-kararlar.md` (TAMAMI — kararlar AYNEN), `{ANA}/docs/2.5.3-DEGISIKLIKLER.md` (bu sürümün değişiklikleri ve bilinen sınırları — kullanıcı diliyle), `{ANA}/docs/devir/2.5.2-DEVAM/ms-ux-son-kararlar.md` §1–§5 (2.5.2'nin süren devir / kilit kararları — kararlar §4), `{ANA}/docs/devir/DEVIR-PLANI.md` (devrin ne yapması gerektiği), kullanım kılavuzu `{ANA}/docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.html` (2.5.3 sürümü — taksit, iade, Dönem Kilidi, 'Yıl Sonu Devri' ve 'Devir durursa', KDV Özeti / KDV Mahsup, Banka 'Diğer İşlem', faturasız gider ödemesi, Şüpheli / Değersiz Alacak bölümleri), muhasebeleştirme kural kitabı `{ANA}/docs/erp/MUHASEBELESTIRME-KURAL-KITABI.md` + `-EK-1.md`, `-EK-2.md`, `-EK-2B.md` (iade, taksit, açılış, kapanış, devir, KDV, şüpheli alacak, avans, banka gider bölümleri), 2.5.1'in KDV ve Değersiz Alacak kararları `{ANA}/docs/devir/2.5.1-DEVAM/ms-kararlar.md` ve `m2-kararlar.md`.

OKUMA (bağımsızlık — tanımın §2; ana oturum araç kaydını denetler, yasak yola dokunulursa tur GEÇERSİZ sayılır ve yeni ajanla yinelenir): `server/`, `client/` (derlenmiş `client/assets` dahil), `test/`, `tools/`, `bulut/`, `docs/kanit/` — HER ağaçta (kendi çalışma ağacın ve 2.5.2 kopyası dahil); git geçmişi / log / fark / show; kâhin kodu; iş listeleri ve kayıtları (`docs/*IS-LISTESI*.md`, `docs/devir/2.5.3-IS-LISTESI*.md`), `docs/GECMIS-KARARLAR.md`, `{PLAN}` (kararları sana `{AD}-kararlar.md`'de AYNEN verildi), `docs/erp/` altında yukarıda adı geçenler DIŞINDAKİ her belge (tasarım notları program adı taşır); `{DEVAM}/` altında kendi `{AD}-*` dosyaların DIŞINDAKİ her şey (öbür ajanların görev metinleri, girdileri, raporları); `docs/devir/2.5.2-DEVAM/` altında `ms-ux-son-kararlar.md` DIŞINDAKİ her şey; `docs/devir/2.5.1-DEVAM/` altında yukarıdaki iki dosya dışındaki her şey; öbür ajanların yedek dalları (`claude/ajan-25*` — kendi dalın HARİÇ) ve klasörleri (`{SP}/` altında kendi `{AD}` klasörün DIŞINDAKİ her şey — `{SP}/pw-1194`, `{SP}/yuk-kilit.sh` ve kilitler yalnız KULLANILIR); `{ANA}/.claude/worktrees/**` (kendi ağacında da yalnız programı ÇALIŞTIRIRSIN). Başlatıcı `{SP}/{AD}/arac/baslat.mjs` ana oturumun yazdığı araçtır — OKUMAZ, yalnız ÇALIŞTIRIRSIN.

ORTAM:
- Kendi çalışma ağacında (kendi commit'in YOKKEN) `git reset --hard {TABAN_B}`; `git log --oneline -1` ile doğrula ({UC[:9]}; başka bir şey görürsen DUR ve bildir — git geçmişinde YALNIZ bu tek doğrulama komutu serbest) — bu ağaç YALNIZ programı çalıştırmak içindir. `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK). Not defterin BENZERSİZ: `{SP}/{AD}/` (ders 25) — veri klasörleri, betiklerin, indirdiğin PDF / Excel, ekran görüntüleri, hesap çizelgen orada (DİSKTE). Kanıt olacak olanı (hesap çizelgesi, karşılaştırma tabloları, bulgunun ekran görüntüsü / PDF / Excel'i, betiklerin) kendi ağacında `{DEVAM}/{AD}-kanit/` altına kopyalayıp commit et (ekran görüntüleri ölçek 1, yalnız bulgu ve kanıt olanlar; toplam ~30 MB'ı aşma; dosya adlarında Windows'ta açılmayan karakter ve yalnız harf büyüklüğüyle ayrışan iki ad YOK — ders 33).
- PROGRAMI BAŞLAT (gerçek kurulumun bayraklarıyla: e-Belge açık ama entegratör ayarı GİRİLMEZ — gerçek EDM / GİB / Meta / lisans servisine istek YOK; lisans servisi ölü adres; zamanlanmış yedek kapalı): `mkdir -p {SP}/{AD}/tmp && TMPDIR={SP}/{AD}/tmp KOD=<kendi ağacının mutlak yolu> nohup node {SP}/{AD}/arac/baslat.mjs --veri {SP}/{AD}/<veri-klasörü> --port 0 --saat <ISO, ör. 2026-01-05T09:00:00+03:00> > {SP}/{AD}/sunucu-<ad>.log 2>&1 &` → günlükteki `HAZIR http://127.0.0.1:<port> kullanıcı: admin parola: ...` satırından adresi ve girişi al; süreç numarasını (`$!`) not et. Sahte saat verilen andan İLERİ AKAR; gün değiştirmek için KENDİ sürecini durdur (`kill <pid>`; `pkill` YOK) ve aynı `--veri` klasörüyle yeni `--saat` ile yeniden başlat. Tarayıcı: Playwright (projenin sürümü, ağacındaki node_modules), `PLAYWRIGHT_BROWSERS_PATH={SP}/pw-1194` (`playwright install` YOK); tarayıcının saati sunucunun sahte saatiyle AYNI güne alınır — sayfa açılmadan önce `page.clock.install({{ time: new Date('<aynı an>') }})` (ders 14); pencere seçicisi ders 39'a göre (pencerenin DOM'daki sınıfıyla `<seçici>:nth-last-child(1 of <seçici>)` kalıbı — konuma ve kareye bağlanma; okumayı görünürlük beklemesinden sonra yap). Veri girişini hızlandırmak için programın kullanıcıya açık API'sini KARA KUTU olarak kullanabilirsin (adresleri tarayıcının ağ isteklerinden öğren); sonuçlar EKRANDAN ve ÇIKTILARDAN (PDF / Excel) okunur; 2.5.3'ün değiştirdiği akışlar (KAPSAM (1)–(3)) en az bir kez BAŞTAN SONA ekrandan, insan hızında yürütülür. Müşteri verisi YOK — veriyi kendin kurgula.
- ESKİ SÜRÜM (2.5.2 — kullanıcıların bugün kullandığı yayın; 2.5.3 onun güncellemesi olarak kurulacak): `git -C {ANA} worktree add --detach {SP}/{AD}/v252 {ESKI}` ({ESKI_UC[:9]}) + `ln -s {ANA}/node_modules {SP}/{AD}/v252/node_modules`; aynı başlatıcıyla `KOD={SP}/{AD}/v252` — 2.5.2'de veri gir, sunucuyu kapat, veri klasörünün KOPYASINI (`cp -a`, sunucu KAPALIYKEN) son aday koduyla aç (güncelleme gibi), sonra karşılaştır. Bitince önce `{SP}/{AD}/v252/node_modules` bağını tam yoluyla sil, sonra `git -C {ANA} worktree remove {SP}/{AD}/v252` (zorlamasız).
- YÜK: aynı makinede ana oturumun son aday koşuları (tam test, uçtan uca, gerçek veri) çalışabilir. Aynı anda en çok İKİ program sunucusu ve TEK tarayıcı açık tut; işin bitince hepsini kapat (yalnız kendi süreçlerin). Ağır iş YOK: tam `npm test`, kâhin, mutasyon, ölçek / hız ölçümü YOK (hız ana oturumda; kullanıcı kuralı AYNEN: "Kullanıcının farkedemeyeceği yavaşlıkları düzeltmeye çalışma. Ms niyeleri insan gözü farkedemez" — yalnız SANİYE düzeyinde fark edilen yavaşlığı ekran adı ve süresiyle not et). Her sunucu / tarayıcı açılışından önce `cat /proc/loadavg`; 4'ün üstündeyse tek seferlik bekle.
- SÜRE: HEDEF ~3 saat (bitiş çizgisi — kullanıcı 10.12.2026, AYNEN: "bu sürüm hiç bitmeyecekmiş gibi gelmeye başladı"; F-3 = A ile 2.5.3'e de); 4 saati AŞMA — yetişmeyen maddeleri DENENMEYEN'e nedeniyle yaz. Öncelik sırası aşağıda; süre biterken alttan kes.

KAPSAM — MALİ MÜŞAVİR S (öncelik sırasıyla; 2.5.3'ün değiştirdiği yerler odaklı — 2.5.2'nin tam yıllık devir denetimi 2.5.2 son adayında yapıldı, burada devir kısaltılmış gerileme denetimidir):
(1) KİLİTTEN SONRAKİ İADE VE TAKSİT (kararlar §1 KS41-1…5, KS42-1…4, KS43-1 / -2, KS44-1, S-P1-GOC-1, S-P1-FREN, S-DKP1F-1, S-P1F-KARTSIZ, S-DKP1G-1, S-G1C-NOT-1, S-G1-TAM-FREN; §2'nin ilgili satırları; §3 B 179, 203, 212, 258–263, 267): şirket 001'de taksitli satış faturaları (ör. 900 TL / 3 × 300), Dönem Kilidi, kilitten SONRA iade (tam ve kısmi; stoklu ve stoksuz; faturasız stok iadesi), kart seçilmeden alınan tahsilat, Kapatılacak Fatura ile tahsilat, karttan Taksit Tahsilatı (sınırı ve 'Kalanı Aşan Tutar'; 'Fazlasını Avans Yaz'), Kartı Kapat / Yeniden Aç, kilidi kaldır / yeniden koy. KARARLARDAKİ ÖRNEKLERİ AYNEN KUR (KS41-1, KS41-2, KS41-3, KS42-1, KS42-2, KS42-4 — sayılar ve kullanıcının seçtiği seçenek orada yazılı) ve her birinde ekranın, kullanıcının SEÇTİĞİ seçeneğin sayısını verdiğini gör: taksit kartı (Toplam / Ödenen / Kalan, gecikmiş, iade ile kapanan kısmın notu, '(kalan)'), tahsilat / iade formunun sınırı ve notu, Taksitler listesi, cari bakiyesi ve ekstresi, Açık Faturalar, Alacak Yaşlandırma, Tahsilat Takvimi / bildirimler, yevmiye / Büyük Defter / Mizan (iade fişinin hesapları ve tutarları — kendi beklentinle). KENDİ ÇİZELGENDE her adımın beklenen sayısını kararlardan ve mevzuattan elle hesapla.
(2) KDV VE DEVİR ÖN DENETİMİ (kararlar §1 KB2-1…6, S-P2D-1 / -2, S-P2-ESKI-B, S-P2-OZET-1, S-K2DUS-1, S-K32-TEYIT, S-KSEML-S20 / -S20b, S-KD3AF-1; §3 B 241, 243, 244, 249–251): KDV'li alış / satış, ay ay KDV Mahsup; mahsuptan SONRA Aralık'ta İndirilecek KDV azalışı (alış iadesi, alış faturası düzeltme / silme) ve Hesaplanan KDV değişimi; Ocak'ın kendi mahsubu; kalemsiz iade (KB2-4: matrah önce); iki yıl önceki ayda düşülmemiş azalış. DENETLE: devir kararlarda yazılı durumlarda DURUYOR mu, durmaması gerekenlerde durmuyor mu; her durdurmada ileti DEVİR NEDEN DURDU'nun dört alanıyla mı (ne oldu — kayıt / cari / tutar / tarih; neden duruyor; ne yapmalı; nereye) ve 'Ne Yapmalı' adımı ekranda GERÇEKTEN var mı (adımı uygula, devrin açıldığını gör); Devir Raporu'nda da var mı; KDV Mahsup Fişi listesinde 'Mahsuptan Sonra Değişti' görünüyor mu; Devri Yenile'de Bitir durunca 'ne yapmalı' adımı Devri Yenile'nin dilinde mi (B 244); KDV Özeti Ocak 2027 ve devreden KDV kendi hesabınla aynı mı. Y-1d (S-P2D-2 = C) BİLİNEN SINIR — etkisine (7)'de GÖRÜŞ yaz.
(3) BİR YIL + DEVİR, DEVİRLİ = DEVİRSİZ (kararlar §0 F-4 = A — S-BRLD-1 belge günü esas, S-BRLD-2 şüpheli devir satırı kalemlere bölünür; F-8 (a) defter türü şirket ayarından arşive, (b) Muhasebe rolü Devir Raporu'nu okur; §1 S-P4B-1, S-P3A-1, S-DKP345*, S-P345*; §3 B 207–209, 211, 212, 214, 215, 222–228, 231, 233, 235, 236; 2.5.2 kararlarının §1 'UZMAN GÖRÜŞÜ'): (1) ve (2)'nin verisine ekle — küçük ama ay ay: 6–10 cari (aynı adlı iki kişi), farklı KDV oranlı satış / alış, satış ve alış iadesi, kasa / banka / POS (Aralık sonunda bankaya geçmemiş POS dahil), alınan / verilen çek ve senet, stoklu ürün, sipariş avansı, şüpheli alacak (biri birden çok faturaya düşen), Dönem Kilidi. Uzmanın İLK KABUL TESTİ'ni AYNEN kur (Aralık 10.000 TL fatura, 4.000 tahsil; devirden önce 2 Ocak 1.000 TL banka tahsilatı; devir 5 Ocak'ta → açılış 6.000, Ocak tahsilatı 1.000, güncel açık bakiye 5.000, Yaşlandırma faturanın orijinal vadesi). Devirden ÖNCE veri klasörünün kopyasını al (sunucu KAPALIYKEN `cp -a`) — DEVİRSİZ karşılaştırma tabanı. Yıl Sonu Devri (Başlangıç → Ön Denetim → 'Borç ve Alacakları Aktar' → Ön İzleme → Onay; ayrı kopyada 'Sadece Bakiyeyi Aktar' kısaca). DENETLE: (a) açılış fişi (yevmiye / Büyük Defter / Mizan) = kapanış bakiyeleri — her bilanço hesabı, borç = alacak, dönem kârı → geçmiş yıllar; KENDİ ÇİZELGENDE elle hesapla; (b) DEVİRLİ = DEVİRSİZ — 2027 tarihli cari bakiyesi ve ekstresi, Açık Faturalar ('Fatura Tutarı'), Cari Listesi Borç / Alacak, Alacak Yaşlandırma dilimleri (şüpheli satırı dahil), Stok Özeti / Değerleme (açılış sütunu), taksit kartları (şüpheli payı), Nakit Akışı / Tahsilat Takvimi, Kasa / Banka, Çek / Senet Portföyü, Mizan bakiyeleri, KDV Özeti Ocak 2027 — iki dosyada aynı mı; ayrılan her sayı (kararlarda yazılı bilinen ayrım dışında) bulgu adayıdır; (c) Devir Raporu: ekran = PDF = Excel, alt TOPLAM, durduran neden, hareket listesinde iç tablo adı yok, defter türü; Muhasebe rolüyle Devir Raporu'nu aç.
(4) 2.5.2 VERİSİ (kararlar §0 F-5 = A; §1 S-P1-GOC-1, S-P2-ESKI-B; §6'daki P1F-KARTSIZ-ARSIV, P1F-KAPSAYAN-KARTSIZ ve S-P1-GOC-1 BİLİNEN SINIR satırları): ESKİ SÜRÜM düzeniyle 2.5.2'de küçük ama ay ay dosya kur — taksitli fatura, Dönem Kilidi, kilit VARKEN iade (tam ve kısmi), kart seçilmeden tahsilat, POS, KDV mahsubu, şüpheli alacak; ikinci bir kopyada 2.5.2 ile Yıl Sonu Devri de yap. Sunucu KAPALIYKEN kopyala, son aday koduyla aç (güncelleme gibi). DENETLE: cari bakiyeleri, Mizan, KDV sayıları DEĞİŞMEDİ mi (sessiz para hareketi YOK); taksit kartlarında değişen her sayı kararların söylediği yönde mi (F-5 = A: kestiği taksit kaydı olay sırasından yeniden kurulur, sonuç 2.5.1 ile aynı; kurulamayan dosyada kullanıcıya söylenir) — değişen her kartı önce / sonra sayılarıyla tabloya; 2.5.2 ile devredilmiş dosyada ön denetim ve iletiler.
(5) BANKA 'DİĞER İŞLEM' VE FATURASIZ GİDER (kararlar §0 F-1 = B, F-7 = A; §1 S-H1DK2-1, S-MMI-H1; §6'nın H1 / H1b satırları): kira gibi faturasız gider ödemesi — Banka '+ Diğer İşlem' → Diğer Gider (varsayılan hesap ve ipucu; hesabı değiştirince yevmiye / Mizan / Banka hareketleri doğru hesapta mı), tekrarlayan gider ('+ Planlı İşlem'), cari tutulacaksa Hizmet ve Gider Alışı ya da Alacak Yaz + Ödeme yolu; kılavuzdaki 'faturasız gider ödemesi' hap bilgisinin adları ve adımları ekranla aynı mı.
(6) GERİ AL / YENİLE / ARŞİV / İKİ ŞİRKET — kısa gerileme denetimi (2.5.2'de ayrıntılı denetlendi): Devri Geri Al → sayılar devir öncesiyle BİREBİR; Devri Yenile — geç gelen Aralık faturası (Düzeltme Oturumu → fatura → Bitir); arşivin salt okunurluğu ve 'Arşiv 2026' kalemiyle yeni yılda eski yılın faturasına tahsilat; 002 devirsiz kalırken 001 devirli — şirket değiştirince arşiv bandı, Dönem Kilidi, raporlar karışıyor mu.
(7) GÖRÜŞ: BİLİNEN SINIR'a bırakılan para / KDV / kapama satırlarının (kararlar §1–§2 ve §6: S-P2D-2 = C (Y-1d), S-DKP1G-1 = C, S-G1C-NOT-1 = B, S-P345E-1, S-DKP345E-FREN, S-P345F-1, S-P1-GOC-1 = B, S-G1-TAM-FREN = A) ve 2.5.4'e bırakılan mali müşavir kurallarının (§6 '2.5.4'E' satırları — S-MMI-…) etkisi yazılandan büyük mü — mevzuat / yaygın uygulama açısından GÖRÜŞ (dayanak ya da 'GÖRÜŞ'). 2.5.3'te açık kullanıcı sorusu yok; yeni bir para / kapama / defter kuralı gerekiyorsa 'KULLANICIYA SORULMALI'.

KAPSAM — UI/UX (yukarıdaki yürüyüş sırasında her adımda ekran görüntüsü al ve BAK; sonunda kısa ayrı tarama):
(a) 2.5.3'te değişen ekranlar — kararlar §3'ün UX / MM satırlarının her birinin DÜZELDİĞİNİ ekranda gör (UX-11'in KDV Mahsup kısmı 2.5.4'te — bilinen sınır; Dönem Kilidi tarih kutusu kısmı 2.5.3'te): taksit kartı ve tahsilat / iade formlarının notları ve sınır cümleleri, Taksitler listesi; Yıl Sonu Devri sihirbazı ve kartı (UX-1 390 px, UX-2 yedek adı, UX-3 durum bandı, UX-4 saat, UX-5 'Sadece Bakiye' metni, UX-10, UX-12 arşiv görünümü), Devir Raporu, Devri Geri Al / Yenile pencereleri; Dönem Kilidi kartı ve iletileri (MM-2, UX-8, UX-9; B 186); KDV ön denetimi iletileri ve KDV Mahsup Fişi listesi; Banka 'Diğer İşlem' hesap kutusu ve ipucu; devirli Cari Listesi Borç / Alacak (UX-6), Alacak Yaşlandırma şüpheli satırı (UX-7), Stok açılış sütunu; (b) DERS 57: yeni ya da değişen her düğme / kutu / seçici / not aynı satırdaki komşusuyla yazı ailesi, punto, yükseklik, çerçeve bakımından ekran görüntüsünde ve hesaplanmış stille (`getComputedStyle`) karşılaştırılır — sayılarıyla tabloya; (c) yazım düzeni (program adlarında her sözcüğün ilk harfi büyük; bağlaçlar küçük; cümleler cümle düzeninde), Türkçe terimlerin mali müşavir gözüyle doğruluğu, iç kod / İngilizce / ISO tarih içeren ileti; (d) dar ekran (390 px genişlik), klavye (Tab / Enter / Esc) ve insan hızı (ders 12), yetkisiz rol (Muhasebe rolü ve kısıtlı bir kullanıcı: Devir Raporu, Yıl Sonu Devri, Devri Geri Al / Yenile, Dönem Kilidi, iade — görünüyor / yapılabiliyor mu, kararlara göre), iki sekme (bir sekmede devir ya da kilit değişirken öbüründe kayıt); (e) kılavuzun (2.5.3 sürümü) taksit / iade / Dönem Kilidi / 'Yıl Sonu Devri' / 'Devir durursa' / Banka 'Diğer İşlem' / faturasız gider bölümlerindeki adlar ve adımlar ekranla aynı mı (kılavuz kuralı: kısa 'nasıl yapılır').

SINIFLAMA (bitiş çizgisi — 2.5.2 kararlarının §5'i S-BITIS-1 = A (2), F-3 = A ile 2.5.3'e de — etkiye göre): YÜKSEK / ORTA yalnız para / defter / KDV SAYISI yanlışı (mevzuata aykırı defter kaydı — yanlış hesap, tutar, tarih, eksik madde — dahil), veri kaybı / bozulması, devrin yapılamaması / geri alınamaması, kullanıcının SEÇTİĞİ kararın ekranda uygulanmaması (kararlar §1–§2); gerisi (ileti, görünüm, ders 57, yazım, klavye, dar ekran, kılavuz, öneri) DÜŞÜK → BİLİNEN SINIR + 2.5.4 — ama raporda AYRI başlıkta HEPSİNİ yaz (kullanıcı görür). Bu incelemeden sonra en çok bir düzeltme turu açılır (yalnız YÜKSEK / ORTA, ana oturum yeniden ürettikten sonra).

BİLİNEN: kararlar §6 ve 2.5.2 kararlarının §8'i (§3'teki maddeler dışında) — bulgu SAYMA (etkisi yazılandan büyükse bulgu). Gelir Tablosu ve Bilanço bu sürümde de EKRANSIZ (F-2 = A: 2.5.5) — yoklukları bulgu değildir; bilanço eşitliğini ve dönem kârını Mizan'dan / yevmiyeden kendin çıkar. Ödeme Hatırlatma ve Gider Ödemesi 2.5.4'te (F-1 = B, F-2 = A). 2.5.4'e bırakılan paketler (KDV raporu görünümü, Rapor Merkezi, Değersiz / S155 iletileri, rapor hızı, devir hızı) bu sürümde YOK — eski hâlleri bilinen sınırdır.

{KULLANICI}

{DEVIR_NEDEN}

{ORTAK}
- Para / kapama / defter kuralı ayrışması ya da kararların söylemediği bir durum çıkarsa kendin karar VERME — raporda 'KULLANICIYA SORULMALI' (iki seçenek + öneri + her okumada hangi sayı ne olur; uç durumsa üçüncü seçenek 'Uç durum böyle kalsın (BİLİNEN SINIR)'; 'yaygın programlarda nasıl' satırı yalnız belgesi / ekranı okunmuşsa).

RAPOR (son iletin; aynı zamanda `{DEVAM}/{AD}-rapor.md` — taslağı adım adım yaz ve commit + yedek dalı): EN BAŞTA üç-beş cümlelik sonuç; sonra MALİ MÜŞAVİR BULGULARI ve UI/UX BULGULARI ayrı başlıklarda — her bulgu: sınıf (yukarıdaki SINIFLAMA ölçüsüyle), ekran ya da rapor adı, adım listesi (girilen veri, saat), beklenen (KENDİ hesabın ya da kararın sayısı) ↔ görülen sayı, dayanak (mevzuat maddesi + bağlantı + erişim tarihi; ya da en az iki yaygın programın yayımlanmış belgesi; ya da kararın satırı; yoksa 'GÖRÜŞ'), etkisi (defter, beyanname, müşteri), en küçük öneri, kanıt yolu (`{DEVAM}/{AD}-kanit/...`); KULLANICIYA SORULMALI; BİLİNEN SINIRLARA GÖRÜŞ ((7)); KARAR ÖRNEKLERİ TABLOSU (karar · örnek · kararın sayısı · ekranın sayısı · aynı mı); 2.5.3 DÜZELTMELERİ TABLOSU (kararlar §3 madde · ekranda düzeldi mi · kanıt); DERS 57 TABLOSU (denetim · komşu · yazı ailesi / punto / yükseklik / çerçeve · uyuyor mu); DEVİRLİ = DEVİRSİZ TABLOSU (rapor · devirsiz · devirli · aynı mı); AÇILIŞ = KAPANIŞ TABLOSU (hesap · kapanış (senin hesabın) · açılış fişi · aynı mı); 2.5.2 VERİSİ TABLOSU (kart / rapor · 2.5.2'de · 2.5.3'te · kararla uyumlu mu); SONRAKİ SÜRÜME; DOĞRULANMADI; DENENMEYEN (nedeniyle); okuduğun dosyaların listesi (bağımsızlık denetimi); yedek dalının son commit'i (`git ls-remote origin claude/ajan-253-{AD}`). Bulgu yoksa açıkça 'YÜKSEK / ORTA YOK'. Sen lisanslı bir SMMM'nin görüşü yerine geçmezsin; emin olmadığın yerde bunu açıkça söyle."""

for _k in (TABAN_B, UC[:9], ESKI, 'F-3 = A', 'E.2', 'YEDEK DALI', 'KESİNTİYE KARŞI', 'BELLEK GRUBU', 'DERS 57', 'DEVİR NEDEN DURDU', 'KS42-1', 'KB2-1', 'F-5 = A',
           'Co-Authored-By: Claude <noreply@anthropic.com>', 'claude/ajan-253-ms-ux-son', 'ÖNERİYİ UYGULA', 'DÖNGÜYE GİRME', 'Ms niyeleri'):
    assert _k in IST, _k
for _k in ('BM-SORU-46', 'F-4 (ders 43)', 'KS41-1', 'BM-253-SORU-1 ', 'B 222:', 'S-G1-TAM-FREN', '2.5.2-DEVAM/ms-ux-son-kararlar.md'):
    assert _k in KARARLAR, _k
for _y in ('/tmp/claude-0', 'scratchpad', '.pem', 'yedek-ana/', 'ana-yk/', 'ajan-253-ana'):
    assert _y not in IST and _y not in KARARLAR, 'yasak söz: ' + _y
assert 'ANA YANIT' not in IST and 'AJAN KOŞAR' not in IST and 'DERS 58' not in IST

if __name__ == '__main__':
    print('taban', TABAN_B, UC[:9], '· eski', ESKI, ESKI_UC[:9], '· C', len(C), '· D-SORU', len(DS), '· B', len(BL), '· 2.5.2 maddesi', len(B252),
          '· kararlar', len(KARARLAR.encode()), 'bayt · istem', len(IST.encode()), 'bayt')
    if not DENEME:
        open(ANA + '/' + DEVAM + '/' + AD + '-kararlar.md', 'w', encoding='utf-8').write(KARARLAR)
        open(ANA + '/' + DEVAM + '/' + AD + '-istem.txt', 'w', encoding='utf-8').write(IST)
        print('yazıldı', DEVAM + '/' + AD + '-kararlar.md', '·', DEVAM + '/' + AD + '-istem.txt')
