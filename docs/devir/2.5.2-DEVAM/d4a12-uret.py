#!/usr/bin/env python3
# 2.5.2 D4a TUR 12 görev metni — DEVİR YERİ: D4a TUR 11'in raporundan sonra → D4a TUR 12 (BM-D4A11-1 (4): İş 5 — TUR 10'un kalanları 5a → 5d, BM-D4A10-1 (4)
# AYNEN; + S-D4A11-1 / -2 / -3'ün yanıtları geldiyse kodları; + TUR 11'in DOĞRULANMADI'larından iki kabul eki). TABAN: t252-d4a12-taban = TUR 11'in son ucu (4c27bbf25).
# Kararlar iş listesinden AYNEN (d4a11-uret.py'nin çekim bölümü AYNEN + BM-D4A11-1 + üç soru) + TUR 11 raporunun seçilmiş bölümleri. Ana oturum, 04.12.2026.
# Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/d4a12-uret.py   (ÖNCE: etiketler t252-d4a11-uc ve t252-d4a12-taban; iş listesi D'de BM-D4A11-1;
#           aşağıdaki BASLATMA12 sözlüğü başlatma anına göre doldurulur; yanıtı gelmeyen soru KODLANMAZ — metin bunu kendisi yazar)
import os, re, subprocess
ANA = '/home/user/ofis---y-netimi'
_d4a11 = open(ANA + '/docs/devir/2.5.2-DEVAM/d4a11-uret.py', encoding='utf-8').read()
_son = 'D4A11 = f"""'
assert _d4a11.count(_son) == 1, 'd4a11 çekim bölümü bulunamadı'
_onek = _d4a11[:_d4a11.index(_son)]
_eski_anahtar = "satir('BM-D4A10-1 (', IS2)"
assert _onek.count(_eski_anahtar) == 1
# BM-D4A11-1 de 'BM-D4A10-1 (4)' içerir → anahtar daraltılır (karar satırının kendisi değişmez)
exec(_onek.replace(_eski_anahtar, "satir('BM-D4A10-1 (D4a TUR 10 RAPORUNUN', IS2)"))  # d4a10 / d4a9 / … çekimleri + BM_D4A10_1, BM_SORU4, S_D4A8_2, BM_D4A8_3, X_TASARIM, KARARLAR_D4A2, ZINCIR …
assert not TASLAK, 'TUR 12 metni TASLAK kipinde üretilmez'

BM_D4A11_1 = satir('BM-D4A11-1 (D4a TUR 11 RAPORU', IS2)
assert 'TUR 12' in BM_D4A11_1 and 'B6B' in BM_D4A11_1, 'BM-D4A11-1 beklenmedik'
S11 = {k: satir(f'S-D4A11-{k} (SORULACAK', IS2) for k in (1, 2, 3)}

def _yanit(metin):
    m = re.search(r'YANITLANDI[^=]{0,80}= ([A-D])\b', metin)
    return m.group(1) if m else None

Y = {k: _yanit(v) for k, v in S11.items()}

TABAN = 't252-d4a12-taban'
_uc = subprocess.run(['git', '-C', ANA, 'rev-parse', '--short=9', TABAN], capture_output=True, text=True)
assert _uc.returncode == 0, 'etiket yok: ' + TABAN
UC = _uc.stdout.strip()
_rap11 = _git_show('t252-d4a11-uc:docs/devir/2.5.2-DEVAM/d4a11-rapor.md')

def _bolum11(anahtar, duzey='## '):
    s = _rap11.split('\n')
    bas = [i for i, x in enumerate(s) if x.startswith(duzey) and anahtar in x]
    assert len(bas) == 1, f'TUR 11 raporunda bölüm tekil değil: {anahtar} ({len(bas)})'
    son = next((j for j in range(bas[0] + 1, len(s)) if s[j].startswith('## ') or (duzey == '### ' and s[j].startswith('### '))), len(s))
    return '\n'.join(s[bas[0]:son]).strip()

R11 = {k: _bolum11(k) for k in ('1. ÖNCE → SONRA', '9. DEVİR NEDEN DURDU', '11. BAŞ MİMAR KARARI GEREKİYOR', '12. SONRAKİ DEVİR TURUNA',
                                 '13. D4c TUR 2', '16. DOĞRULANMADI', '18. CI LİSTESİNE')}
R11['X'] = _bolum11('X TABLOSU', '### ')
R11['B4'] = _bolum11('B4 TABLOSU', '### ')

# Başlatma anına göre doldurulur.
BASLATMA12 = {
    'goc': "64 BOŞ (TUR 6–11 kullanmadı — tabanda en büyük göç 63) — yalnız S-D4A11-3 = A'nın işi için SENİN; birden fazla göç gerekirse KODLAMA, 'BAŞ MİMAR KARARI GEREKİYOR' (65 ve sonrası Gider Ödemesi'nin)",
    'kuru_hedefler': "`claude/epic-thompson-w0lc2l` (bitişte `git fetch origin claude/epic-thompson-w0lc2l` — o anki uç; arada ana oturumun TUR 6–11 birleşimi, BM-CI-3 test düzeltmesi ve kâhin bakımı gelmiş olabilir) ve `t252-c6on-uc` (Ç6-ÖN — sonraki sürümün işi; yalnız çakışma bilgisi)",
    'calisan': "ana oturum (`/dev/shm/ana-a611`, `/dev/shm/ana-a611-eski`, `/dev/shm/ana-a611-veri`, `/dev/shm/ana-a611-tmp`, `/dev/shm/ana-ci3`, `/dev/shm/ana-ci3-tmp`, `/dev/shm/dy3-sin`; not defterinde `ana-kabul/`, `ana-a611/`, `ana-ci3/`, `ana-dy3/`, `k252-*/`) — TUR 6–11'in AKIŞ'ını (yeniden koşu, hız ölçümü — ölçüm kilidini alır, ekran yürüyüşü, birleşim) paralel yürütüyor; eski ajan ağaçları `.claude/worktrees/agent-*` (TUR 11'in ağacı `agent-aeb3a323275a772bb` DAHİL — yalnız OKU), `/dev/shm/rclone-vfscache`, `/tmp/kahin-*` — DOKUNMA.",
    'disk': "ORTAM (ana oturum, başlatma anı 17:17 UTC): disk boş 7.8G, bellek 4 GB boş, 6 GB kullanılabilir, yük 1.16 1.05 1.08 / 4 çekirdek; ana oturumun devirli 100 bin hız ölçümü şu an ölçüm kilidini TEK BAŞINA tutuyor (bitince bırakır) — senin yük koşuların paylaşılan kilitle onu bekler — disk 5 GB'ın altına düşürülmez (büyük kopya / ham çıktı biter bitmez TAM yolla silinir); bellek kullanılabilir 2 GB'ın, yük 4'ün üstündeyken yeni ağır koşu başlatma, bekle.",
}

def _is_x():
    if Y[2] is None:
        return ("2. X — K'DE BEKLEYEN POS SATIŞI: S-D4A11-2 YANITLANMADI → KODLAMA. 'pos-bekleyen' durdurması AYNEN kalır (cümle AYNEN); rapora 'yanıt bekleniyor'. "
                "Yanıt bu tur sürerken gelirse SANA GÖNDERİLMEZ (ders 46) — sonraki devir turunun işi.")
    kural = {'A': "devir izli POS kaynak satırı yeni yılda B 108.T BRÜT / A 519 + ≤K'de yazılmış komisyon için A 108.T / B 519 açılış satırı (ödeme kuruluşunda 0) — 108.T açılışı = K'deki defter bakiyesi (net); yeni yılda bankaya geçiş ekranı bankanın POS dökümündeki brüt / komisyon tutarlarını AYNEN gösterir",
             'B': "devir izli POS kaynak satırı yeni yılda TEK satır NET tutarla (B 108.T net / A 519) — 108.T açılışı = K'deki defter bakiyesi; yeni yılda bankaya geçişte brüt / komisyon ayrımı görünmez, ikinci kez komisyon YAZILMAZ"}.get(Y[2])
    if kural is None:
        return f"2. X — S-D4A11-2'nin yanıtı ({Y[2]}) beklenen seçeneklerden değil → KODLAMA; rapora yaz."
    return ("2. X — K'DE BANKAYA GEÇMEMİŞ POS SATIŞI DEVRİ DURDURMAZ (S-D4A11-2 = " + Y[2] + " — KULLANICI KARARI, aşağıda AYNEN; TUR 9 tasarımı §X AYNEN, X.2 (2) bu kararla DEĞİŞTİ; dosya sınırı X.6 AYNEN): KURAL: " + kural +
            ". TUR 11'in ölçümü (X TABLOSU ve tasarım notu (b), aşağıda AYNEN): banka POS'unda komisyon SATIŞTA (K'de 108 = 780, 653 = 20), ödeme kuruluşunda AKTARIMDA (108 = 800). 'pos-bekleyen' durdurması X kodu girince kalkar (X.2 (6)). "
            "KABUL (iki TZ): X.3 tablosunun her alt durumu (banka POS'u VE ödeme kuruluşu, KDV'li komisyon dahil) devirli = devirsiz sütun (Ocak POS aktarımı, 102.NN, 108.NN, 653, Banka › POS bekleyen net, Mutabakat — 'Asıl POS İşlemi' listesinde 30.12 satışı dahil); komisyon İKİ KEZ yazılmaz (yeni yıl 653 = devirsizin Ocak 653'ü); "
            "X.4'ün her satırı testte (6 → D4c TUR 2'ye not; 7 → v2.5.1'in GERÇEK kodunun ürettiği veride); carinin bakiyesi ve Cari Ekstre devirli = devirsiz (çift sayım YOK); Devri Geri Al'dan sonra eski yıl dosyası AYNEN (mantığına DOKUNMADAN test); "
            "bekçi testi: `pos.mjs` / `integrity.mjs` / `bank/repair.mjs` değişmedi; 100 bin veride K'de bekleyen POS satışlı takaslı devir kancasız 'done', yeni yıl Mutabakat yeşil; eski kod kırmızısı (tabanda devir DURUYOR — cümle AYNEN); DERS 59: kararın öbür seçeneğini uygulayan kod testi GEÇEMEMELİ (ayırt edici veri: komisyonlu banka POS'u + ödeme kuruluşu birlikte).")

def _is_mahsup():
    if Y[1] is None:
        return "3. 'SIRAYLA MAHSUP ET': S-D4A11-1 YANITLANMADI → KODLAMA; rapora 'yanıt bekleniyor' (ders 46 — tur sürerken gelen yanıt sana gönderilmez)."
    if Y[1] == 'D':
        return "3. 'SIRAYLA MAHSUP ET': S-D4A11-1 = D (BİLİNEN SINIR — düğme YAPILMAZ). İŞ YOK; ön denetim cümlesi tek tek mahsubu söylemeye devam eder."
    yil = {'A': "GEÇEN YIL (bugünün yılı − 1); o yıl zaten devredildiyse (son devrin K'si o yılın sonu ya da sonrası) düğme GÖRÜNMEZ",
           'B': "son devirden sonraki İLK yıl (devirsiz dosyada: KDV hareketi olan en eski yıl); o yıl bugünün yılıysa düğme görünmez",
           'C': "açılır listede SEÇİLİ ayın yılı — o yılın seçili aya kadarki (seçili ay DAHİL) mahsupsuz ayları"}.get(Y[1])
    if yil is None:
        return f"3. 'SIRAYLA MAHSUP ET': S-D4A11-1'in yanıtı ({Y[1]}) beklenmedik → KODLAMA; rapora yaz."
    return ("3. 'SIRAYLA MAHSUP ET' DÜĞMESİ (S-D4A8-2 = C — BM-SORU-4 (1) AYNEN; 'devredilen yıl' = S-D4A11-1 = " + Y[1] + " — KULLANICI KARARI, aşağıda AYNEN: " + yil +
            "; ekran işi — istemci yazma izni YALNIZ bu iş için, dosya sınırındaki iki istemci dosyasında): TUR 11 görev metnindeki İş 3'ün tanımı, BAŞ MİMAR KARARI (onay penceresi + sonuç penceresi) ve KABUL'ü AYNEN (aşağıda) — 'devredilen yıl'ın tanımı artık yukarıdaki karar; "
            "ek KABUL: iki yıldan uzun süre devir yapılmamış dosyada düğmenin mahsup ettiği yıl kararla AYNI (öbür iki seçenek farklı yıl verir — DERS 59: bu veriyle öbür seçeneği uygulayan kod testi GEÇEMEMELİ); devir ön denetiminin mahsupsuz ay cümlesinin 'ne yapmalı' adımı düğmeyi adıyla ve ekran yoluyla gösterir (DEVİR NEDEN DURDU; eski cümle AYNEN yanında).\n"
            "TUR 11'İN İş 3 METNİ (AYNEN, başvuru):\n" + _d4a11[_d4a11.index("3. 'SIRAYLA MAHSUP ET' DÜĞMESİ"):_d4a11.index("\n4. DK B6")].strip())

def _is_s10():
    if Y[3] is None:
        return "S. VADELİ BORÇ YAZ YAŞLANDIRMASI (TUR 11 S10): S-D4A11-3 YANITLANMADI → KODLAMA; rapora 'yanıt bekleniyor'."
    if Y[3] == 'B':
        return "S. VADELİ BORÇ YAZ YAŞLANDIRMASI: S-D4A11-3 = B (BİLİNEN SINIR). İŞ YOK; TUR 11'in yaşlandırma testindeki bilinen fark satırı KALIR, açıklamasına karar numarası yazılır."
    if Y[3] == 'A':
        return ("S. VADELİ BORÇ YAZ YAŞLANDIRMASI (S-D4A11-3 = A — KULLANICI KARARI, aşağıda AYNEN): devirli dosya devirsiz gibi gösterir — devir kalemine asıl hareket günü yazılır (göç 64 — GÖÇ NUMARASI satırı), Alacak Yaşlandırma faturasız devir kalemini o günden yaşlandırır. "
                "KABUL (iki TZ, iki devir seçeneği): TUR 11'in S10 örneği (28.12.2026, vade 10.02.2027, 700 TL; bugün 05.01.2027) devirli = devirsiz (1–30 Gün; Toplam Gecikmiş 19.800 iki tarafta); TUR 11 B4 tablosunun S1–S9'u AYNEN; "
                "göç: boş veride, TUR 11 ucunun ürettiği devirli veride (alan dolar — kaynağı veri tabanından okunur) ve v2.5.1'in GERÇEK kodunun ürettiği veride koşar, yarıda kesilince yeniden koşulabilir, yedekten geri yüklemede uygulanır (şema kapısı + geri yükleme testleri KOMŞU — ders 10); "
                "devirsiz dosyada yaşlandırma 100 bin veride bayt bayt; eski kod kırmızısı; DERS 59: vadeden yaşlandıran kod testi GEÇEMEMELİ.")
    if Y[3] == 'C':
        return ("S. VADELİ BORÇ YAZ YAŞLANDIRMASI (S-D4A11-3 = C — KULLANICI KARARI, aşağıda AYNEN): devirli ve devirsiz dosya faturasız vadeli harekette VADEYE göre yaşlandırır — devirsiz dosyanın bugünkü sayıları DEĞİŞİR (kullanıcı kararı). "
                "KABUL (iki TZ): TUR 11'in S10 örneği iki tarafta 'Vadesi Gelmemiş' 700 (Toplam Gecikmiş 19.100 iki tarafta); vadesiz faturasız hareket bugünkü gibi hareket gününden; değişen her rapor (komşular `git grep` ile — Nakit Akış Projeksiyonu dahil) önce / sonra tabloda; 100 bin veride değişen satır sayısı ve örnekleri; eski kod kırmızısı.")
    return f"S. VADELİ BORÇ YAZ YAŞLANDIRMASI: S-D4A11-3'ün yanıtı ({Y[3]}) beklenmedik → KODLAMA; rapora yaz."

ISLER_SORU = '\n'.join([_is_x(), _is_mahsup(), _is_s10()])

D4A12 = f"""Sen DestekOfis projesinde 2.5.2'nin D4a TUR 12 kod ajanısın (DEVİR YERİ — kullanıcı 02.12.2026: "devir işine hep bir ajan çalışacak şekilde yapalım"; TUR 10'UN KALANLARI (İş 5: sıfırlamada KDV açılışı ve arşiv başvurusu + kilidin devir tabanına bağlanması, devirli dosyada kapalı kartlı carinin türü / devir evrakının kart notu, devir satırının düzenlenemezliği, Genel Bakış 'Bu Ay' toplamları) + TUR 11'İN AÇIK SORULARININ YANITLANANLARI (K'de bekleyen POS satışı, 'Sırayla Mahsup Et', vadeli Borç Yaz yaşlandırması) + TUR 11'in iki doğrulanmamış kabulü). Programın kodunu yazarsın; kâhin dosyalarını okumazsın.

{hazirlik(taban=TABAN, taban_ne=f"{UC} — D4a TUR 11'in son ucu (rapor dahil; kod son hâli a8e147c23); içinde D4a TUR 6–11 + çalışma dalının TUR 11 başladığı andaki hâli (BKT-2 / BKT-3, KC-35 + SE2, Kilit 4a / 4b-1). D4a TUR 6–11 senin tabanında KOD olarak VAR ama ana oturumun AKIŞ'ı sürüyor — birleşme sırası TUR 6–11 TEK birleşim, sonra TUR 12. İÇİNDE OLMAYAN: KİLİT 4b-2, Gider Ödemesi, Ödeme Hatırlatma, D4c TUR 2, Ç6-ÖN (sonraki sürüm), BM-CI-3 test düzeltmesi")}
3. Sonra oku: `{DEVAM}/d4a11-rapor.md` (TAMAMI) ve `{DEVAM}/d4a11-tasarim.md`; `{DEVAM}/d4a10-rapor.md` §5–§8 (İş 5'in girdisi) ve `{DEVAM}/d4a10-tasarim.md`; `{DEVAM}/d4a9-tasarim.md` §X (İş 2'nin tasarımı — aşağıda AYNEN); TUR 11'in betikleri ve kanıtı `docs/kanit/2026-12-04/d4a11-*` (B4 sınıf verisi, X deney kopyası `d4a11-x/`, hız betikleri `d4a11-betik/` — YALNIZ OKU, kendi klasörüne kopyalayıp çalıştır); DAR KONTROL RAPORU `git show claude/epic-thompson-w0lc2l:docs/devir/2.5.2-DEVAM/dk-d4a2345-rapor.md` (B2, B7, D1, D2) ve ana oturumun yeniden üretimi `git show claude/epic-thompson-w0lc2l:docs/devir/2.5.2-DEVAM/kanit-ana-dkd4a2345/<dosya>`; v2.5.1 zincir fikstürü `test/fixtures/d4a6-v251/`. KOD: sıfırlama (`server/app.mjs` resetData), cari (`server/routes/accounts.mjs`), evrak kartı (`server/routes/cheques.mjs`), Genel Bakış toplamları (`server/lib/bank/money-lines.mjs`), devir (`server/lib/devir/*.mjs`, `server/routes/devir.mjs`; iletiler `server/lib/devir/iletiler.mjs`), Alacak Yaşlandırma (`server/lib/receivable-aging.mjs`), POS (`server/lib/bank/pos.mjs`, `pos-commission.mjs`), KDV Mahsup Fişi (`server/routes/tax.mjs`, `client/assets/hof-tax.js`), devir test yardımcısı `test/fixtures/devir-d4a-yeni-yil.mjs` (programın KENDİ devrini çağırır).

## DOSYA SINIRI
YAZAR: İş 5: BM-D4A10-1 (4)'ün DOSYA SINIRI (İş 5) AYNEN (`server/app.mjs` YALNIZ resetData; `server/routes/accounts.mjs` YALNIZ (5b)'nin cari türü yolu ve (5c)'nin cari detay satırının düzenlenebilir işareti; `server/routes/cheques.mjs` YALNIZ kart notunun işlem görmüş devir evrakı dalı; `server/lib/bank/money-lines.mjs` YALNIZ 'Bu ay' giriş / çıkış toplamlarında devir açılışı; istemci YAZILMAZ); İş 2 (yanıtlandıysa): TUR 9 tasarımı X.6'nın YAZAR listesi AYNEN; İş 3 (yanıtlandıysa ve D değilse): TUR 11 görev metnindeki İş 3 sınırı AYNEN (`server/routes/tax.mjs` YALNIZ sırayla mahsup ucu, `client/assets/hof-tax.js` YALNIZ KDV Mahsup Fişi ekranındaki düğme / onay / sonuç penceresi, `client/assets/hof-ui.css` YALNIZ var olan sınıflar yetmezse — ders 57, `server/lib/permissions.mjs` YALNIZ yeni ucun yetki eşlemesi); İş S (A ya da C ise): `server/lib/receivable-aging.mjs` (YALNIZ faturasız hareketin yaşlandırma günü) + A'da devrin yazdığı kalemin asıl hareket günü (`server/lib/devir/*.mjs`) ve göç 64; `server/lib/devir/*.mjs` ve `server/routes/devir.mjs` (Devri Geri Al / Devri Yenile'nin MANTIĞI HARİÇ — D4c TUR 2'nin); testler (`test/**`, `test/bagimsiz/**` HARİÇ).
YAZILMAZ (yalnız OKU): `server/lib/bank/pos.mjs`, `server/lib/integrity.mjs`, `server/lib/bank/repair.mjs` (bekçi testiyle değişmediği gösterilir); `client/**` (İş 3'ün dosyaları HARİÇ; Rapor Merkezi `client/assets/hof-report-center.js` ve ortak canlı yenileme katmanı `hof-core.js` / `hof-live.js` kesinlikle yalnız OKU — TUR 11'in İş R'si ve BM-CI-3 ana oturumda); `server/lib/financial-statements.mjs` (Ç6-ÖN / Bilanço — sonraki sürüm); Dönem Kilidi'nin kilit uçları, kilit kartı ve kilit iletisinin TEK YER işlevi (`server/routes/ledger.mjs` — X.6'nın rows() kuralı HARİÇ; `server/lib/ledger-snapshots.mjs` — KİLİT 4b-2'nin işi, S-DKK4A-1 = A); `server/lib/account-collections.mjs`, `server/routes/report-center.mjs`; Açık Faturalar / yaşlandırmanın 'Faturasız' etiketi (DK B5 — D4c TUR 2 / D5'in); `server/lib/finance-report.mjs`; `test/kilit-mutasyon-251.mjs` (KİLİT 4b-2'nin); `test/platform-tasinabilirlik.test.mjs`; kâhin ve sürücü (`test/bagimsiz/**`); `.github/**`, `package.json`, `tools/**`.
DOSYA SINIRI DIŞINDA KALIRSA KODLAMA: bir iş yukarıdaki YAZILMAZ dosyalarından birine dokunmadan yapılamıyorsa DUR — 'BAŞ MİMAR KARARI GEREKİYOR' (neden, hangi satır, en küçük değişiklik önerisi + öneri yaması ve öneri testi kanıta); öbür işlere geç.
GÖÇ NUMARASI: {BASLATMA12['goc']}. Göç yazarsan: boş veride, TUR 11'in ucunun ürettiği veride ve v2.5.1'in gerçek kodunun ürettiği veride koşar; yarıda kesilince yeniden koşulabilir; yedekten geri yüklemede uygulanır — şema kapısı (`sema-kapisi-bs7`) ve geri yükleme testleri KOMŞUDUR (ders 10).
BİTİŞTE KURU BİRLEŞİM (ZORUNLU, rapora): `git merge-tree --write-tree HEAD <hedef>` — {BASLATMA12['kuru_hedefler']} için ÇAKIŞMASIZ; çakışma varsa senin tarafını daralt (onların satırlarına dokunmadan) ve rapora yaz.
TEK BORÇ SIRASI ZİNCİRİ (KULLANICI KARARIYLA KURULDU, AYNEN): {ZINCIR}
ZİNCİRİN SONRAKİ HALKASI: Ödeme Hatırlatma kod turu, KİLİT TUR 4b-2 ve Gider Ödemesi kod turu D4a'nın ANA DALA girmiş hâlinden başlar — değişikliklerin DAR ve gerekçeli olsun; devirsiz dosyada hiçbir sayı değişmez (eşdeğerlik testiyle — Alacak Yaşlandırma, Vade Takip, Açık Faturalar, Mutabakat, Ana Defter, Hesap Planı Mizanı, Alt Hesap Mizanı, Cari Mizanı, Cari Ekstre, KDV Özeti, KDV Mahsup Fişi ön izlemesi, Genel Bakış, POS / Banka ekranları dahil; zaman alanları hariç) — İş S = C bu kuralın kullanıcı kararıyla tek istisnasıdır.
ÇALIŞAN ÖBÜR İŞLER (dokunma): {BASLATMA12['calisan']} Kendi kopyaların `/dev/shm/d4a12-*` ve not defterinde `{SP}/d4a12/`. Ölçüm kilidi ortak: `{SP}/olcum.lock` (sıra beklenir, kilit zorlanmaz). {BASLATMA12['disk']} Büyük veriyi DİSKE AÇMA, `/dev/shm` kullan (bellektir: kopma ve yenilemede silinir — sonucu hemen commit'le); bitmiş kopyayı TAM yolla sil. BELLEK: `free -g` boş < 2 GB iken yeni 100 bin kopyası açma; aynı anda en çok BİR 100 bin kopyası.

## Kararlar (AYNEN)
D4a TUR 11 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2 iş listesi D, AYNEN — bu turun kapsamı (4); B6B kararı (3)): {BM_D4A11_1}
S-D4A11-1 (2.5.2 iş listesi C, AYNEN): {S11[1]}
S-D4A11-2 (2.5.2 iş listesi C, AYNEN): {S11[2]}
S-D4A11-3 (2.5.2 iş listesi C, AYNEN): {S11[3]}
D4a TUR 10 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2 iş listesi D, AYNEN — İş 5'in kapsamı, sırası, kabulü ve dosya sınırı (4)): {BM_D4A10_1}
S-D4A8-2 = B + C — KULLANICI KARARI (2.5.2 BM-SORU-4, AYNEN — 'Sırayla Mahsup Et'in kaynağı): {BM_SORU4}
D4a TUR 8 RAPORUNUN BAŞ MİMAR KARARLARI (2.5.2 iş listesi D, AYNEN — X'in kaynağı (1)): {BM_D4A8_3}
DK-D4a2345 TEK DAR KONTROLÜNÜN SINIFLAMASI VE ANA OTURUMUN YENİDEN ÜRETİMİ (2.5.2 iş listesi D, AYNEN — B2 / B7 / D1 / D2 bu turun; B5 / B8 D4c TUR 2 / D5'in): {BM_DKD4A2345}
KİLİT FREN SORUSU — KULLANICI KARARI (2.5.2 iş listesi D, AYNEN — kilit ileti / ipucunun tek yer işlevi KİLİT 4b-2'nin; sen DOKUNMAZSIN): {S_DKK4A_1_K}
2.5.1'DEN GELEN VERİ (2.5.2 iş listesi D, AYNEN): {BM_K4A_2}
DERS 59 — KULLANICI KARARI (2.5.2 iş listesi D, AYNEN; bu turun her kalıcı kabul testine uygulanır): {BM_SORU6}
D4a TUR 2'NİN KARAR BLOĞU (D4a TUR 2–11'in görev metinlerinde de AYNEN; tek borç sırası / defter rotası / 519 / şüpheli kuralları buradan):
{KARARLAR_D4A2}
DEVİR NEDEN DURDU: yukarıdaki karar bloğundaki kullanıcı kararı bu turda eklediğin / değiştirdiğin / kaldırdığın HER durma nedeni, uyarı ve devirli dosyada gösterilen HER ret iletisi için geçerli (açık Türkçe cümle: ne oldu — kayıt / cari / hesap / tutar / tarih, neden duruyor, ne yapmalı, nereye gidilecek; iç kod / iç iş adı / İngilizce yok; birden çok neden birlikte listelenir; Devir Raporu'nda da yer alır). (5b)'nin yeni devir cümleleri, 'pos-bekleyen' durdurmasının kalkışı (İş 2 yanıtlandıysa) ve mahsupsuz ay cümlesinin yeni 'ne yapmalı' adımı (İş 3 yanıtlandıysa) bu kurala AYNEN uyar; değişen her cümle rapora AYNEN.

TUR 9 TASARIMI — §X POS TAŞIMA (AYNEN; İş 2 yanıtlandıysa tasarımı — X.2 (2) S-D4A11-2 kararıyla DEĞİŞTİ; başlıktaki iş / tur numaraları TUR 9'un kendi planıydı):
{X_TASARIM}

D4a TUR 11 RAPORU — SEÇİLMİŞ BÖLÜMLER (AYNEN; senin tabanın bu; tamamı `{DEVAM}/d4a11-rapor.md`):
{R11['1. ÖNCE → SONRA']}

{R11['B4']}

{R11['X']}

{R11['9. DEVİR NEDEN DURDU']}

{R11['11. BAŞ MİMAR KARARI GEREKİYOR']}

{R11['12. SONRAKİ DEVİR TURUNA']}

{R11['13. D4c TUR 2']}

{R11['16. DOĞRULANMADI']}

{R11['18. CI LİSTESİNE']}

## İşler (SIRA ÖNEMLİ: 0 → 5a → 5b → 5c → 5d → 2 → 3 → S → V, sonra kanıt 6 → 9. ZAMAN YETMEZSE 3, S ve V sonraki devir turuna yazılır; 0, 5a–5d, 2 (yanıtlandıysa) ve kanıtı (6–9) MUTLAKA biter)
0. İLK İŞ — YENİDEN ÜRET + NASIL BOZULUR + KISA TASARIM (koddan ÖNCE, commit; `{DEVAM}/d4a12-tasarim.md`): (a) 5a — sıfırlamadan sonra TABANINDA (iki kip — devirli / devirsiz, iki TZ): KDV açılışı ve arşiv başvurusu satır sayısı, Hesap Mizanı 2027'nin 190 / 191 / 391 / 519 satırları, Mutabakat, dönem kilidi, devir yılı kaydı; zorunlu yedekten geri yüklemede ne geliyor; sıfırlamadan sonra Devri Geri Al'ın yanıtı (cümle AYNEN — GÖZLEM). (b) 5b — TUR 10 raporu §6 tablosunun beş satırı TABANINDA (cümleler AYNEN). (c) 5c — devir satırının cari detay yanıtındaki düzenlenebilir işareti ve 409 iletisi AYNEN; ekran görüntüsü. (d) 5d — dar kontrolün örneği (devirli 60.075 ↔ devirsiz 3.200) TABANINDA; banka ve kart 'Bu Ay' toplamları. (e) İş 2 / 3 / S yanıtlandıysa — TUR 11 tasarım notunun (b) / (d) / S10 ölçümü TABANINDA yeniden. (f) NASIL BOZULUR listesi — 5a: iki şirket (öbürü değişmez), sıfırlamayı iki kez, sıfırlama → geri yükleme → yeniden sıfırlama, kilit K'den ileride / K'de / K'den geride, devirsiz dosya; 5b: açık / kapalı kartlı cari, tedarikçi, işlem görmüş / görmemiş evrak, devirsiz dosya; 5c: devir satırı, sıradan satır, devir satırına başka yoldan (doğrudan istek) düzenleme; 5d: ayın 1'i, ay sonu, devir ayı ile sonraki ay, kasa / banka / kart, devirsiz; X / mahsup / S için TUR 11 görev metnindeki NASIL BOZULUR AYNEN; gece yarısı İstanbul ↔ UTC; v2.5.1'den gelen veri. (g) DERS 59: aşağıdaki her kalıcı kabul testi için 'hangi yanlış kod bu testi geçerdi?' yazılı yanıt + seçtiğin ayırt edici veri (tasarım notunda tablo).
5a. DK B2 + B2 eki (c) — SIFIRLAMADA KDV AÇILIŞI + ARŞİV BAŞVURUSU, KİLİT DEVİR TABANINDA: BM-D4A10-1 (4)'ün (5a)'sı AYNEN (kabul dahil). Sıfırlamadan sonra Devri Geri Al'ın yanıtı GÖZLEM — rapora 'D4c TUR 2'YE' başlığıyla.
5b. DK B7 DEVİR YANI — BM-D4A10-1 (4)'ün (5b)'si AYNEN (kabul dahil; kilit iletisinin metni ve TEK YER işlevi KİLİT 4b-2'nin — DOKUNMA).
5c. D1 — DEVİR SATIRI DÜZENLENEMEZ GÖRÜNÜR: BM-D4A10-1 (4)'ün (5c)'si AYNEN (kabul dahil; istemci değişikliği gerekirse DUR — 'BAŞ MİMAR KARARI GEREKİYOR').
5d. D2 — GENEL BAKIŞ 'BU AY' TOPLAMLARI DEVİR AÇILIŞINI SAYMAZ: BM-D4A10-1 (4)'ün (5d)'si AYNEN (kabul dahil).
{ISLER_SORU}
V. TUR 11'İN İKİ DOĞRULANMAMIŞ KABULÜ (rapor §16 AYNEN — kod değişikliği BEKLENMİYOR; bulgu çıkarsa küçükse düzelt, değilse 'BAŞ MİMAR KARARI GEREKİYOR'): (a) İş 1 (devirli Alacak Yaşlandırma) v2.5.1'in GERÇEK kodunun ürettiği veride (`git worktree add --detach /dev/shm/d4a12-v251 v2.5.1`; fikstür `test/fixtures/d4a6-v251/`; BM-K4A-2) — devirli = devirsiz dilimler, iki TZ, kalıcı teste; (b) Nakit Akış Projeksiyonu'nun 'Faturasız Cari Alacağı' satırı için AYIRT EDİCİ veri (ders 59 — TUR 11'in iki verisinde satır çıkmıyordu): devirli = devirsiz, eski sıra (devir satırı önce) testi GEÇEMEMELİ; kalıcı teste.
Her iş için ÖNCE küçük senaryoda kırmızı test (tabanda BEKLENEN NEDENLE kırmızı — iletisi okunur), sonra düzeltme, sonra 100 bin veride ölçüm.
6. KÂHİN KARŞILAŞTIRMASI (kâhin DEĞİŞMEZ): `npm run test:kahin-cari`, `npm run test:kahin-defter` ve muhasebe sürücüsü (`test/bagimsiz/muhasebe-surucu/kos.mjs`, devirli senaryolar, iki TZ — TEST BÖLME: sürücü koşusu senaryo grubuyla en az iki parçaya bölünür, her parça ≤ ~30 dk — DY3 t9 koşusu 1.906 sn sürmüştü) tabanda ve sende; fark satırları birebir mi (TUR 11'in yöntemi), değişen her satırın nedeni karar numarasıyla — 'kâhinin sonraki bakımına girdi' listesi ayrı.
7. HIZ (ders 47, 52, 53 (a)): değişen HER yol 100 bin veride eski ↔ yeni — Şirket Verisini Sıfırla (devirli ve devirsiz), Cari detay ve cari türü değişikliği, evrak kartı, Genel Bakış (devirli ve devirsiz), yanıtlanan işlerin yolları (Ocak POS aktarımı, ön izleme / kuru koşu / takaslı devir; KDV Mahsup Fişi + 'Sırayla Mahsup Et' 12 ay; Alacak Yaşlandırma ve Nakit Akış Projeksiyonu); "olay döngüsü en çok" ayrıca. Özel kilidi GÖRÜNÜR biçimde bekleyerek iste: `flock -x -w 3600 {SP}/olcum.lock <komut>` (bekleme süresini kanıta yaz; alamazsan ölçümü 'DOĞRULANMADI' yaz + betik yolu, ana oturum ölçer); ölçümden hemen önce `cat /proc/loadavg` — 1 dk yük 2'nin üstündeyse o ölçüm GEÇERSİZ; iki sıra — UTC'de eski önce, İstanbul'da yeni önce; TUR 11'in hız betikleri başlangıç. Kötüleşen yol birleşmez — nedeni ve önerisi rapora.
8. MUTASYON: her düzeltilen kural için en az bir mutant (iki TZ; ayrı kopyada) — sıfırlama KDV açılışını / arşiv başvurusunu yine bırakırsa ya da kilidi devir tabanına koymazsa (5a); kapalı kartlı carinin türünde yine kilit cümlesi gelirse (5b); devir satırı yine düzenlenebilir işaretlenirse (5c); 'Bu Ay' yine devir açılışını sayarsa (5d); yanıtlanan işlerde kararın öbür seçeneği uygulanırsa (X, mahsup yılı, S) testler yakalamalı; yaşayan mutant = eksik test → test eklenir, yeniden koşulur.
9. TAM `npm test` (ders 41 — 5a ortak katmana (sıfırlama) dokunur; aşağıdaki ortak kurallardaki 'Tam `npm test` YOK (ana oturum koşar)' satırı BU TUR İÇİN GEÇERSİZ — bu madde onun yerine geçer): bitişte BİR KEZ, DÖRT PARÇA, UTC, `--test-concurrency=1`, package.json "test" ile AYNI küme, her parça ≤ ~30 dk. TAM test SEYREK kopyada KOŞULMAZ — `git worktree add --detach /dev/shm/d4a12-tam <son commit'in>` TAM kopyasında (+ `ln -s {ANA}/node_modules /dev/shm/d4a12-tam/node_modules`); her kırmızının tabanda da olup olmadığı ve nedeni tabloda; kırmızıyı düzelttiysen o dosyalar SON kodda iki TZ yeniden koşulur.

## Kabul
Her iş: eski kodda (taban; ayrı SEYREK kopya — `git worktree add --detach --no-checkout <yer> {TABAN}` → `git -C <yer> sparse-checkout set server client test tools docs/kilavuz .claude package.json package-lock.json` → `git -C <yer> checkout` → `ln -s {ANA}/node_modules <yer>/node_modules`; yer `/dev/shm/d4a12-<kısa>/…`; iş bitince `git worktree remove --force <yer>`) BEKLENEN NEDENLE kırmızı, sende yeşil, iki TZ. Devirsiz dosyada hiçbir gözlenebilir sayı değişmez (İş S = C hariç — kullanıcı kararı): değişen her okuma yolunun yanıtı 100 bin veride eski ↔ yeni bayt bayt (zaman alanları hariç). 100 bin veride takaslı devir KANCASIZ 'done', yeni yılın Mutabakat'ı yeşil, devirli-devirsiz satırları 0 (iki TZ). DERS 59 TABLOSU raporda.
KESİNTİYE DAYANIKLILIK: her koşu parçası ≤ ~10–15 dk; her bitmiş parçanın ham çıktısı ve her kod adımı HEMEN commit edilip yedek dalına gönderilir; rapor taslağı adım adım; 'SÜREN KOŞU' satırı her uzun koşudan önce.
BEKLEME (ders 50): arka plan koşusunu `sleep` / `while` döngüsüyle YOKLAMA; koşuyu arka planda başlat, bitiş bildirimini bekle ya da ön planda süre sınırıyla koş. Kendi arka plan işin sürerken turunu BİTİRME — rapor vermeden bitirme.
KOMŞU TARAMASI GEÇİŞLİ (BM-DY2-1 (3)(a)): değişen her işlevin çağıranları uzaklık 2'ye kadar `git grep` ile (DY2'nin betiği `git show origin/claude/ajan-252-dy2:docs/devir/2.5.2-DEVAM/betik-komsu.py.txt` başlangıç); liste rapora.

{KURALLAR_KULLANICI}
{kurallar('d4a12', taban=TABAN)}
{rapor()}
Rapora AYRICA: 5a TABLOSU (kip · şirket · KDV açılışı / arşiv başvurusu satırı · 190 / 191 / 391 / 519 · Mutabakat · kilit · devir yılı kaydı · geri yükleme · taban ↔ bu tur · iki TZ; Devri Geri Al GÖZLEMİ cümlesi AYNEN); 5b TABLOSU (TUR 10 §6'nın beş satırı · eski cümle AYNEN · yeni cümle AYNEN · iki TZ); 5c / 5d TABLOLARI (önce / sonra; ekran görüntüsü yolu); yanıtlanan her soru için tablo (X: X.3 alt durumları · devirli · devirsiz · 653 · iki TZ; MAHSUP: senaryo · tek tek · sırayla · fark · ileti AYNEN; S: sınıf · devirsiz · devirli · iki TZ); V TABLOSU; DERS 59 TABLOSU; 100 BİN SINIF TABLOSU; devirsiz eşdeğerlik tablosu; GÖÇ; muhasebe sürücüsü red / ölçülemedi sayıları taban ↔ bu tur; TAM TEST parça tablosu; DEVİR NEDEN DURDU (eklenen / değişen / kaldırılan her neden, uyarı ve ret iletisi — AYNEN); KURU BİRLEŞİM sonucu; CI LİSTESİ; 'SONRAKİ DEVİR TURUNA' listesi (yanıtlanmamış sorular dahil); D4c TUR 2'nin ve D5'in görev metnine girmesi gerekenler (5a'nın Devri Geri Al gözlemi dahil); KİLİT 4b-2 / Gider Ödemesi / Ödeme Hatırlatma'nın görev metnine girmesi gerekenler; KILAVUZ önerisi.
"""

if __name__ == '__main__':
    assert '[doldurulacak]' not in D4A12, 'BASLATMA12 doldurulmadı'
    yol = ANA + '/' + DEVAM + '/d4a12-istem.txt'
    open(yol, 'w', encoding='utf-8').write(D4A12)
    print('yazıldı', yol, len(D4A12), 'yanıtlar:', Y)
