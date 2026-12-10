#!/usr/bin/env python3
# 2.5.2 BİRLEŞİK DÜZELTME TURU — 7. adımın (sınama ağacı t252-s7-d) birleşiminden ÖNCE kalan YÜKSEK / ORTA bulgular (S-LIMIT-2 = A: TEK tur + TEK dar kontrol).
# S-BITIS-1 = A (kullanıcı 10.12.2026 ~18:12 UTC; D BM-SORU-28): bu tur 2.5.2'nin SON PLANLI kod turu; kod yalnız para / veri / devir etkisine; Mutabakat'ın kilit günü
# denetimi ÇIKARILIR; KALEM-KALAN, iade formunun 'En çok' iletisi ve '(kalan)' eki 2.5.3'e.
# BAŞ MİMAR KARARI (10.12.2026; kullanıcıya gösterilir, değiştirebilir): tur İKİ ajana bölünür, dosya sınırı ayrık — K (kilit, iade, Mutabakat'ın kilit günü
# denetimi, cari kartının iade kalemi) ve D (devir); dar kontrol ikisinin farkına BİR kez. Maddeler ve kararlar iş listesinden / raporlardan AYNEN çekilir.
# Dar kontrol (dk-s7) ve sürücü bakımı 8 (sur8) bulguları ana oturumca YENİDEN ÜRETİLDİKTEN sonra birlesik-girdi.md'ye yazılır; '[doldurulacak]' kalırsa üretici durur.
# Ana oturum. Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/birlesik-uret.py
import json
import subprocess
ANA = '/home/user/ofis---y-netimi'
exec(open(ANA + '/docs/devir/2.5.2-DEVAM/ortak.py', encoding='utf-8').read())  # SP, DEVAM, hazirlik, kurallar, rapor, KURALLAR_KULLANICI


def _git(*a):
    r = subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True)
    assert r.returncode == 0, ('git', a, r.stderr)
    return r.stdout


def oku(yol):
    return open(ANA + '/' + yol, encoding='utf-8').read()


TABAN = 't252-s7-d'
TABAN_NE = ("7. adımın son sınama ağacı: t252-s7-c (t252-s7-a + KTA-POS2 + G1 + KC-38) + üç yerel commit + t252-s7-oncesi (476cae1d2; ZIP "
            "düzeltmesi dahil) birleşimi — iş listesi D BM-S7D")
UC = _git('rev-parse', '--short=9', TABAN + '^{commit}').strip()
assert UC == 'c319431b4', UC
S7B1_UC = '94c06203b'   # S7-B1 kök neden ajanının yedek dalı ucu (claude/ajan-252-s7b1)
assert _git('rev-parse', '--short=9', S7B1_UC + '^{commit}').strip() == S7B1_UC


def tabandan(yol):
    return _git('show', TABAN + ':' + yol)


def var_mi(yol, ref=TABAN):
    return subprocess.run(['git', '-C', ANA, 'cat-file', '-e', ref + ':' + yol]).returncode == 0


IS = oku('docs/2.5.2-IS-LISTESI.md')          # ana ağaç (D satırlarının çoğu tabandan sonra yazıldı)
CLAUDE = oku('CLAUDE.md')
GIRDI = oku(DEVAM + '/birlesik-girdi.md')


def tek(bas, metin, basta=True):
    s = [l for l in metin.split('\n') if (l.startswith(bas) if basta else bas in l)]
    assert len(s) == 1, f'{bas!r}: {len(s)} satır'
    return s[0]


def bolum(baslik, metin, bitis='## '):
    """'baslik' satırından 'bitis' ile başlayan ilk satıra kadar (bitiş dahil değil) AYNEN."""
    t = metin.split('\n')
    b = [i for i, l in enumerate(t) if l.startswith(baslik)]
    assert len(b) == 1, baslik
    son = next(j for j in range(b[0] + 1, len(t)) if t[j].startswith(bitis))
    return '\n'.join(t[b[0]:son]).strip()


# --- iş listesi (AYNEN) ---
ADIM7 = tek('7. Ana oturum', IS)
NEDEN = tek('- DEVİR NEDEN DURDU — 2.5.1 ve 2.5.2', CLAUDE)
D = {k: tek(v, IS) for k, v in {
    'KTB_R': '- BAŞ MİMAR KARARI 10.12.2026 05:27 UTC — BM-KTB-R',
    'KTA2_R': '- BAŞ MİMAR KARARI 10.12.2026 10:18 UTC — BM-KTA2-R',
    'SORU23': '- KULLANICI KARARI 10.12.2026 10:21 UTC — BM-SORU-23',
    'KTAIADE_R': '- BAŞ MİMAR KARARI 10.12.2026 11:42 UTC — BM-KTAIADE-R',
    'KTAPOS2_R': '- BAŞ MİMAR KARARI 10.12.2026 14:33 UTC — BM-KTAPOS2-R',
    'KS38_OLC': '- 10.12.2026 15:15 UTC — BM-KS38-OLC',
    'D82': '- 10.12.2026 15:33 UTC — BM-D82',
    'KALEM': '- 10.12.2026 15:33 UTC — BM-KALEM-KALAN',
    'SORU25': '- KULLANICI KARARI 10.12.2026 16:03 UTC — BM-SORU-25',
    'S7B1B_YU': '- 10.12.2026 16:11 UTC — BM-S7B1B-YU',
    'SORU26': '- KULLANICI KARARI 10.12.2026 16:23 UTC — BM-SORU-26',
    'S7B1_R': '- 10.12.2026 16:32 UTC — BM-S7B1-R',
    'S7D': '- 10.12.2026 16:35 UTC — BM-S7D (',
    'S7D_EKRAN': '- 10.12.2026 16:47 UTC — BM-S7D-EKRAN (',
}.items()}
D['KTAPOS2_19'] = tek('- BAŞ MİMAR KARARI 10.12.2026 17:24 UTC — BM-KTAPOS2-19 (', IS)
D['S7D_EKRAN2'] = tek('- 10.12.2026 17:24 UTC — BM-S7D-EKRAN2 (', IS)
D['EIV_YU'] = tek('- 10.12.2026 17:24 UTC — BM-EIV-YU (', IS)
D['SORU28'] = tek('- KULLANICI KARARI 10.12.2026 ~18:12 UTC — BM-SORU-28 (', IS)   # S-BITIS-1 = A — bitiş çizgisi
D['SUZGEC'] = tek('- BAŞ MİMAR KARARI 10.12.2026 18:24 UTC — BM-BITIS-SUZGEC (', IS)   # (2) süzgeci; KALEM-KALAN / ileti / '(kalan)' 2.5.3'e
D['SUR8_R'] = tek('- 10.12.2026 18:33 UTC — BM-SUR8-R (', IS)   # sur8 raporu + yeniden üretim + sınıflama
C = {k: tek(f'- {k} (SORULACAK', IS) for k in (
    'S-D4A11-3', 'S-D4A11-2', 'S-DKD2-2', 'S-DKD2-3', 'S-KTAH-1', 'S-KTAX-1', 'S-KC37-1', 'S-KTB-1', 'S-KTA2-1', 'S-K4B3-2',
    'S-K4B2-3', 'S-KLDK-2', 'S-KS35-2', 'S-SUR7-1', 'S-SUR7-2', 'S-DKA611-1', 'KS38-1', 'KS38-2', 'KS38-3', 'S7B1-B', 'S-BITIS-1')}

# --- raporlar (AYNEN) ---
RP_S7B1 = _git('show', S7B1_UC + ':' + DEVAM + '/s7b1-rapor.md')
RP_KTB = tabandan(DEVAM + '/ktb-rapor.md')
RP_KTA2 = tabandan(DEVAM + '/kta2-rapor.md')
RP_KTAIADE = tabandan(DEVAM + '/ktaiade-rapor.md')
RP_KTAPOS2 = tabandan(DEVAM + '/ktapos2-rapor.md')
S7B1_EN = bolum('## EN BAŞTA', RP_S7B1)
S7B1_SINIF = bolum('## SINIF TABLOSU', RP_S7B1)
S7B1_AYNI = bolum('## AYNI OLAYI', RP_S7B1)
S7B1_ONERI = bolum('## ÖNERİLER', RP_S7B1)
KTA2_7 = bolum('## 7. KDV', RP_KTA2)
KTA2_10 = bolum('## 10. S-KC37-1', RP_KTA2)
KTAIADE_5 = bolum('## 5. AÇIK', RP_KTAIADE)
KTAIADE_23 = bolum('## 23. BAŞ', RP_KTAIADE)
KTAPOS2_19 = bolum('## 19. SONRAKİ', RP_KTAPOS2)
KTAPOS2_20 = bolum('## 20. BİRLEŞİK', RP_KTAPOS2)
KTB_11 = bolum('## TUR 11 KABUL', RP_KTB)
KTB_SONRAKI = bolum('## SONRAKİ DEVİR TURUNA', RP_KTB)
KTB_BMK = bolum('## BAŞ MİMAR KARARI GEREKİYOR', RP_KTB)

# --- girdi: ana oturumun yeniden ürettiği dar kontrol / sürücü bulguları ---
GIRDI_K = bolum('## K', GIRDI)
GIRDI_D = bolum('## D', GIRDI)

# --- yapım aşaması listesinin bu turda kapanması gereken kayıtları (kâhin modeli DEĞİL; yalnız senaryo · anahtar · paket) ---
YAPIM = json.loads(tabandan('test/bagimsiz/cari/YAPIM-ASAMASI.json'))['kayitlar']
YK = [e for e in YAPIM if str(e.get('paket', '')).startswith('Birleşik düzeltme turu — d82')]
assert len(YK) == 3, len(YK)
YK_KALEM = [e for e in YAPIM if 'BM-KALEM-KALAN' in str(e.get('paket', ''))]
assert len(YK_KALEM) == 4, len(YK_KALEM)   # S-BITIS-1 = A (2): görünüm → 2.5.3; ana oturum son adayda bilinen farklara taşır
YAPIM_K = '\n'.join(f"- {e['senaryo']} · {e['anahtar']} · paket '{e['paket']}'" for e in YK)

# Görev metninde adı geçen dosyalar tabanda VAR mı (yanlış yol yazılmasın)
YOLLAR = """server/lib/integrity.mjs server/lib/integrity-scope.mjs server/lib/ledger-snapshots.mjs server/lib/obligation-queue.mjs
server/lib/obligation-input.mjs server/lib/account-lines.mjs server/lib/accounts.mjs server/lib/account-movements.mjs server/routes/accounts.mjs
client/assets/hof-accounts.js server/lib/receivable-aging.mjs server/routes/report-center.mjs server/routes/overview.mjs server/routes/invoices.mjs
client/assets/hof-invoices.js client/assets/hof-devir.js server/routes/devir.mjs server/lib/devir/plan-reader.mjs server/lib/devir/plan.mjs
server/lib/devir/preflight.mjs server/lib/devir/iletiler.mjs server/lib/devir/apply.mjs server/lib/devir/report.mjs server/lib/devir/renew.mjs
server/lib/devir/open-items.mjs server/lib/devir/archive-invoices.mjs server/lib/devir/devir-worker.mjs server/lib/bank/pos.mjs
server/lib/bank/repair.mjs server/lib/ledger-opening.mjs server/lib/financial-statements.mjs server/lib/migrations.mjs server/lib/permissions.mjs
server/app.mjs test/s127-tek-kez-250.test.mjs test/banka-210-onarim.test.mjs test/t3hiz-esdegerlik-250.test.mjs
test/devir-ktb-kilit-cari.test.mjs test/mutabakat/kos.mjs test/guvenilirlik/kos.mjs test/bagimsiz/cari/YAPIM-ASAMASI.json
docs/kanit/2026-12-10/kta2-b/plan-reader-kdv.diff docs/kanit/2026-12-10/ktaiade-oneri/oneri-report-center.patch.txt
docs/kanit/2026-12-10/kta2-e/kc37-olc.mjs.txt docs/kanit/2026-12-10/kta2-e/ozet.txt""".split()
for y in YOLLAR:
    assert var_mi(y), ('tabanda yok', y)
for y in ('yama-a-agirlik.txt', 'yama-b-ters-sira.txt', 'yama-c-t3hiz-beklenti.txt'):
    assert var_mi('docs/kanit/2026-12-10/s7b1-oneri/' + y, S7B1_UC), y
assert 'familyOf' in tabandan('server/lib/integrity-scope.mjs')
assert "party:accounts-at-lock" in tabandan('server/lib/integrity.mjs')
DERS60 = [y for y in _git('ls-tree', '-r', '--name-only', TABAN, 'test').split('\n')
          if y.endswith('.test.mjs') and ('mutabakat' in y or 'guvenilirlik' in y)]
assert len(DERS60) == 10, DERS60


def ortam(ad, kardes_ne):
    return f"""ORTAM: aynı makinede {kardes_ne}, KC-39 kâhin bakımı ajanı (yalnız `test/bagimsiz/**`) ve ana oturum (7. adımın yeniden koşuları, ölçümler) — ajan yerlerinden üçü dolu. Her büyük kopyadan önce `df -h /` ve bellek grubu boşluğu (aşağıda BELLEK GRUBU komutu) — disk 5 GB'ın altına inecekse kopyayı AÇMA; aynı anda en çok BİR 100 bin kopyası, DİSKTE kendi klasöründe (`{SP}/{ad}/`; /dev/shm KULLANILMAZ); grup boşluğu 2048 MB'ın, 1 dk yük 4'ün altındayken ağır koşu; kendi kopyalarını iş bitince TAM yoluyla sil (`git worktree remove --force <tam yol>`). 100 bin veri `{SP}/temiz-100k`'nın TAZE kopyası (yoksa `bash {DEVAM}/ortam/veri-100k.sh` — yük kuralıyla). Ölçüm kilidi başka bir uzun ölçümde olabilir: özel kilidi GÖRÜNÜR biçimde bekleyerek iste (`flock -x -w 3600 {SP}/olcum.lock <komut>`), beklediğin süreyi kanıta yaz; alamazsan o ölçüm 'DOĞRULANMADI' + betik yolu (ana oturum ölçer) — bekleme yüzünden öbür işleri durdurma. Bu tur YEREL bir etiketten başlıyor: İLK commit'ini (tasarım notu) HEMEN yedek dalına gönder — taban ancak o zaman kopmaya karşı korunur."""


def kuru(ad, kardes):
    k = ', '.join(f'`origin/claude/ajan-252-{x}`' for x in kardes)
    return f"""BİTİŞTE KURU BİRLEŞİM (ZORUNLU, rapora): `git merge-tree --write-tree HEAD <hedef>` — `claude/epic-thompson-w0lc2l` (bitişte `git fetch origin claude/epic-thompson-w0lc2l`), {k} (her biri için önce `git fetch origin <dal>`; dal yoksa ya da tabanla aynıysa 'gönderim yok' yaz) — çakışma varsa SENİN tarafını daralt (aynı dosyada yalnız kendi işlevin / dalın; komşu satırlara dokunma). Çakışmasızsa etkileşen dosyaların testlerini birleşik ağaçta (ayrı kopya, DİSKTE) iki TZ koş, sayıları rapora."""


ORTAK_KARAR = f"""## KULLANICI KARARI VE BAŞ MİMAR KARARI — TURUN BİÇİMİ
S-LIMIT-2 = A (kullanıcı 05.12.2026 17:16 UTC; CLAUDE.md Açık iş 'LİMİT' satırı): yeniden üretilmiş YÜKSEK / ORTA bulgular TEK birleşik düzeltme turu + TEK dar kontrol. BAŞ MİMAR KARARI (10.12.2026; kullanıcıya gösterilir, değiştirebilir): bu TEK tur iki ajana bölündü — K (kilit, iade, Mutabakat'ın kilit günü denetiminin ÇIKARILMASI) ve D (devir); dosya sınırları ayrık, aynı dosyada iki ajan varsa YALNIZ adıyla verilen işlevler; dar kontrol ikisinin farkına BİR kez. 7. adım kırmızılarla birleşmez (ders 35) — birleşim bu turla BİRLİKTE (iş listesi D BM-SORU-26 sonu).

BİTİŞ ÇİZGİSİ — S-BITIS-1 = A (kullanıcı 10.12.2026 ~18:12 UTC; C / D satırları aşağıda AYNEN): bu tur 2.5.2'nin SON PLANLI kod turu. KOD yalnız şu sınıfa yazılır: para / defter / KDV sayısı yanlış, veri kaybı ya da bozulması, devir yapılamıyor ya da geri alınamıyor — sınıfı bulgunun ETKİSİ belirler, etiketi değil. Gerisi (ileti, görünüm, uç durumda eksik uyarı / ipucu, test / kâhin iç işi) KODLANMAZ — rapora 'SONRAKİ SÜRÜME (2.5.3)' başlığıyla, kaynağı ve yeniden üretimiyle yazılır. Kendi bulduğun yeni bir şey de bu süzgeçten geçer; yeni denetim / uyarı / özellik EKLEMEZSİN (CLAUDE.md Verimlilik 'ÖZ ELEŞTİRİ' (4)).

## SATIRIN (iş listesi A, AYNEN)
{ADIM7}

## 7. ADIMIN SINAMA AĞACI (iş listesi D, AYNEN)
{D['S7D']}"""

EKONOMI = """DOĞRULAMA EKONOMİSİ (iş listesi D BM-S7B1-R 'VERİMLİLİK' — kullanıcı 10.12.2026 ~16:29 UTC: "2 saattir ajan neyin kök nedenini arıyor bulamadı"): ana oturumun ya da CI'nin zaten koşacağı işler SENDE YOK — tam `npm test`, ci.yml'nin e2e listesi, uzun mutabakat / güvenilirlik koşuları (`npm run test:mutabakat`, `npm run test:guvenilirlik` — Uzun Doğrulama'da), muhasebe sürücüsü (sur8 bakımıyla birlikte ana oturumda). Sende: değişen alanın testleri, kendi yeni / değişen e2e'n (iki TZ), ders 60'ın on dosyası (aşağıda) + KISA DUMAN (`node test/mutabakat/kos.mjs --islem 500 --tohumlar 2` ve `node test/guvenilirlik/kos.mjs --islem 500 --tohumlar 2` — her biri ayrı parça, `kanit.mjs kos` ile), kâhin cari / defter (iki TZ, taban ↔ sen), mutasyon, kendi değişikliğinin DOĞRUDAN yollarının hız ölçümü (öbür yolların ölçüm betiğini yaz — ana oturum ölçer). Ana yanıtın (kök neden + düzeltme + kırmızı / yeşil) hazır olunca uzun doğrulamaları uzatma; rapor ver."""

DERS60_METIN = 'DERS 60 — mutabakat / güvenilirlik test dosyaları (tabanda, `git ls-tree` ile sayıldı; ZORUNLU komşu, iki TZ): ' + ', '.join(f'`{y}`' for y in DERS60) + '.'

K = f"""Sen DestekOfis projesinde 2.5.2'nin BİRLEŞİK DÜZELTME TURU — K kod ajanısın (kilit ve iade; Mutabakat'ın kilit günü denetiminin ÇIKARILMASI; eforun high; PARA ÇEKİRDEĞİ). Bu tur 7. adımın sınama ağacının (t252-s7-d) birleşiminden ÖNCE kalan para / veri bulgularını kapatır ve 2.5.2'nin SON PLANLI kod turudur (S-BITIS-1 = A). İŞİN dört parça: (A) d82 — KTA-2 birleşiminin getirdiği PARA ÇEKİRDEĞİ GERİLEMESİ (kilitsizken yazılmış iadenin belgesi açık görünmüyor); (B) S-KTA2-1 = B — 2.5.1'in kilit varken yazdığı satış iadesi 2.5.1'deki gibi kalır; (C) Mutabakat'ın 'Kilit Günündeki Cari Bakiyeleri' denetiminin 2.5.2'den ÇIKARILMASI (S-BITIS-1 = A (5)) — S7-B1'in kırmızı alt testleri dosyalarına dokunulmadan yeşile dönmeli; (D) dar kontrol / sürücü bakımının senin alanına düşen, ana oturumca yeniden üretilmiş ve bitiş çizgisinin süzgecinden geçmiş bulguları. AYNI ANDA D ajanı (devir; `claude/ajan-252-birlesik-d`) çalışıyor — dosya sınırı aşağıda; onun yerlerine dokunma.

{hazirlik(taban=TABAN, taban_ne=TABAN_NE)} A tablosunda satırın 7. adım (aşağıda AYNEN); D'deki kararlar aşağıda AYNEN.
3. Sonra oku: KTA-2 raporu `{DEVAM}/kta2-rapor.md` (kilitli / kilitsiz iade, d79 / d81; §10 AYNEN aşağıda) ve KTA-2 birleşiminin farkı (`git diff 5edca61e0^1 5edca61e0 -- server`); KTB raporunun '(b) Mutabakat' bölümü (`{DEVAM}/ktb-rapor.md`) ve denetimi ekleyen iki commit (`git show 621588c66 45beeecd2` — çıkarılacak izin TAMAMI: `server/lib/integrity.mjs`'te 25 satır, `test/devir-ktb-kilit-cari.test.mjs`, `test/fixtures/ktb-kilit-cari-olcum.mjs`); S7-B1 kök neden raporundan YALNIZ §SINIF TABLOSU (aşağıda AYNEN — hangi alt test neden kırmızı); S7-B1'in yamaları UYGULANMAZ (denetim çıkıyor).

{ORTAK_KARAR}

## KULLANICI KARARLARI (iş listesi C / D, AYNEN)
OKUMA KURALI (ana oturum): aşağıdaki satırlar AYNEN tarihçedir — ÇELİŞİRSE EN YENİSİ GEÇER: BM-SORU-28 / S-BITIS-1 (10.12.2026 ~18:12 UTC) ve BM-BITIS-SUZGEC (BAŞ MİMAR KARARLARI bölümünün başında) öncekileri bağlar — S7B1-B satırının (5) maddesi (A1 / kapı ailesi / 100 bin / C) DÜŞTÜ, KTB raporunun aile önerisi KONUSUZ, KALEM-KALAN / iade formunun 'En çok' iletisi / '(kalan)' eki 2.5.3'te.
{D['SORU28']}
{C['S-BITIS-1']}
{D['SORU26']}
{C['S7B1-B']}
{D['SORU23']}
{C['S-KTA2-1']}
{C['S-K4B3-2']}
{C['S-K4B2-3']}
{C['S-KLDK-2']}
{C['S-KS35-2']}
{C['S-SUR7-1']}
{C['S-SUR7-2']}
{C['S-DKA611-1']}
{C['S-KC37-1']}
{D['SORU25']}
{C['KS38-1']}
{C['KS38-2']}
{C['KS38-3']}

## BAŞ MİMAR KARARLARI VE ANA OTURUM KAYITLARI (iş listesi D, AYNEN)
{D['SUZGEC']}
{D['SUR8_R']}
{D['S7B1B_YU']}
{D['KTB_R']}
{D['KTA2_R']}
{D['D82']}
{D['KS38_OLC']}

{KURALLAR_KULLANICI}

## S7-B1 RAPORUNDAN — YALNIZ SINIF TABLOSU (AYNEN; öneriler ve yamalar UYGULANMAZ — denetim çıkıyor)
{S7B1_SINIF}

## KTA-2 RAPORUNDAN (AYNEN)
{KTA2_10}

## DAR KONTROL / SÜRÜCÜ BAKIMI BULGULARI — K (ana oturumca YENİDEN ÜRETİLDİ; AYNEN)
{GIRDI_K}

## YAPIM AŞAMASI LİSTESİNİN BU TURDA KAPANACAK KAYITLARI (senaryo · anahtar · paket)
{YAPIM_K}

## BAŞ MİMAR NETLEŞTİRMESİ (bu tur; kullanıcıya gösterilir)
(1) DENETİMİN ÇIKARILMASI (S-BITIS-1 = A (5); D BM-SORU-28 (b) AYNEN): KTB'nin 'party:accounts-at-lock' denetiminin BÜTÜN izi geri alınır — `server/lib/integrity.mjs`'teki kilit günü bloğu (45beeecd2'nin bu dosyadaki farkı; ölçüm / önbellek anahtarı dahil — t3hiz H3'ün gördüğü fazladan anahtar), `test/devir-ktb-kilit-cari.test.mjs` ve `test/fixtures/ktb-kilit-cari-olcum.mjs` SİLİNİR; o bloktan ÖNCE de var olan ve başka işlerin kullandığı yardımcılar (ör. `accounts()?.allLedgers`, `period()?.lockedUntil`) KALIR; `docs/kanit/**` altındaki kanıt dosyaları tarihçedir — DOKUNMA. KABUL: `git grep -n -I -e 'accounts-at-lock' -e 'ktb-kilit-cari' -e 'Kilit Günündeki Cari' -- server client test tools` BOŞ; S7-B1'in kırmızı alt testleri (`test/s127-tek-kez-250.test.mjs` (vi) / (v), `test/banka-210-onarim.test.mjs`, `test/t3hiz-esdegerlik-250.test.mjs` H3) bu üç dosyaya DOKUNULMADAN iki TZ'de TAM yeşil — yeşile dönmeyen alt test olursa DUR: denetim dışı bir neden demektir, iletisi ve kök nedeni rapora (BEKLENTİ DEĞİŞTİRME); kilitli sağlıklı şirkette Mutabakat denetim listesi t252-s7-oncesi (476cae1d2) ile aynı.
(2) S7B1-B = C — program DEĞİŞMEZ (ters sıralı Excel kartında ödenmiş kısım cari tarafta yükleme gününde; 2.5.1 ile aynı); 'testler sınırı açıkça iddia eder' maddesi KONUSUZ (D BM-SORU-28 (c)) — bu yol için kod / test YAZMA.
(3) d82 (BM-D82): kilitsizken yazılmış iadenin belgesi 2.5.1'deki gibi açık görünür (örnek: fazla ödenmiş taksitli fatura 900 / 950, kilitsiz 300 iade, sonra kilit 31.12 → iade belgesi 300 açık, bakiye −350) — S-K4B3-2 = B; d81 AYNEN; KTA-2'nin kilit varken yazılan iade kuralı (d79) DEĞİŞMEZ. Kök neden KTA-2 birleşiminin hangi satırı (`git diff 5edca61e0^1 5edca61e0`) — tasarım notuna; düzeltme yalnız kilitsizken yazılmış iadenin yolunu eski hâline döndürür.
(4) S-KTA2-1 = B (BM-SORU-23): yazım anı işareti OLMAYAN satış iadesi (2.5.1 ve öncesinin yazdığı) kilit geçmişinden 'kilit varken yazıldı' diye OKUNMAZ; güncellemede açık fatura / Gecikmiş Borç / kart kalanı DEĞİŞMEZ (KTA-2 örneği: SKF2 açık 300, Gecikmiş 300, kart 600 / Kalan 300 / Ödenen 300). İşaretin ne olduğu (hangi alan, kim yazıyor) KODDAN okunur, tasarım notuna yazılır; işaret yoksa ya da göç gerekiyorsa DUR — 'BAŞ MİMAR KARARI GEREKİYOR' (göç YASAK). Kalıcı testin v2.5.1 bölümü: v2.5.1'in GERÇEK koduyla (yukarıdaki kopya) kilit varken iade yazılmış veri, 2.5.2'ye güncellenince 2.5.1 sonucu (anayasa TEST VERİSİ kuralı; ders 17); d79 değişmez; d81 aynen; DERS 59: A kodu (işaretsizi de yeni kurala sokan) ve 'işareti hiç okumayan' kod AYRI AYRI kırmızı vermeli; alış iadesi bu karara GİRMEZ (BM-KTA2-R (8)).
(5) KALEM-KALAN 2.5.3'E (S-BITIS-1 = A (2) — görünüm; D BM-SORU-28): ayrı POS iadesi kaleminin cari kartındaki 'Kalan' notu bu turda YAZILMAZ; yapım listesindeki dört kaydı AÇIK kalır, ana oturum son adayda gerekçesiyle bilinen farklara taşır.
(6) YAPIM LİSTESİ: yukarıdaki 3 kayıt (d82) bu turda KAPANMALI — `npm run test:kahin-cari` çıktısında artık fark VERMEZ (liste dosyasını ana oturum yeniden üretir; sen `test/bagimsiz/**` YAZMA, kâhin modelini OKUMA). Başka değişen kâhin satırı olursa nedeni karar numarasıyla; nedensiz değişen satır = senin hatan.
(7) {EKONOMI}
(8) Kapsam bu maddelerle sınırlı (BİTİŞ ÇİZGİSİ yukarıda: para / veri / devir etkisi olmayan bulgu KODLANMAZ, 'SONRAKİ SÜRÜME (2.5.3)'); yeni para kuralı, iki okumaya izin veren durum ya da kararların söylemediği bir dağılım görürsen KODLAMA — 'KULLANICIYA SORULMALI' (ders 43; iki seçenek + öneri + her okumada sayılar; uç durumsa üçüncü seçenek).

## İşler (SIRA: 0 → 1 d82 → 2 S-KTA2-1 → 3 denetimin çıkarılması → 4 GİRDİ (K) → 5–8 doğrulama; her madde ayrı commit'lerde; biri soruya / DUR'a takılırsa öbürüne geç)
0. İLK İŞ (koddan ÖNCE; `{DEVAM}/birlesik-k-tasarim.md`; commit + yedek dalı): TABANINDA yeniden üretim, iki TZ — (a) S7-B1'in kırmızı alt testleri (`test/s127-tek-kez-250.test.mjs`, `test/banka-210-onarim.test.mjs`, `test/t3hiz-esdegerlik-250.test.mjs`; iletiler AYNEN — hepsi 'party:accounts-at-lock' kaynaklı olmalı, değilse rapora); (b) d82 örneği ürün API'siyle (iade belgesi açık 0 — beklenen 300; bakiye −350); (c) S-KTA2-1: v2.5.1'in kilit varken yazdığı satış iadesi tabanda güncellemeden sonra açık fatura / Gecikmiş / kart kalanını değiştiriyor (sayılar önce → sonra); (d) GİRDİ (K) bulguları. NASIL BOZULUR listesi (kilit önce / iade önce; kilitsiz iade sonra kilit; Kilidi Aç → Yeniden Kilitle; aynı gün iki iade; kısmi iade; gece yarısı İstanbul ↔ UTC; v2.5.1 verisi + güncelleme; yedekten geri yükle sonra kilit; aynı adlı iki cari; devirli dosyada kilit); DERS 59 planı.
1–3. Yukarıdaki (3), (4), (1). d82 ve S-KTA2-1: ÖNCE tabanda BEKLENEN NEDENLE kırmızı (iletisi okunur), sonra kod, sonra yeşil (iki TZ); 2.5.1 verisi bölümü olan her test etiketli kopyada (`git worktree`) — etiketsiz kopyada v2.5.1 bölümü SESSİZ atlanır (`# skipped` göstermez; BM-KTA2-R (8)). Denetimin çıkarılması: tabanda üç dosyanın kırmızısı (0 (a)) → sende yeşil; silinen iki dosyayı anan liste / tarayıcı varsa (`git grep`) o da.
4. GİRDİ (K) bulguları — her biri tabanda kırmızı, sende yeşil; para kuralı gerekiyorsa SOR.
5. KÂHİN KARŞILAŞTIRMASI ((6); kâhin DEĞİŞMEZ): `npm run test:kahin-cari`, `npm run test:kahin-defter` tabanda ve sende, iki TZ; d82'nin 3 kaydının kapandığı, KALEM-KALAN'ın 4 kaydının AÇIK kaldığı (beklenen) ve başka değişen satır olmadığı (ya da karar numarasıyla) tablo hâlinde.
6. HIZ (ders 47, 52, 53 (a) — DEĞİŞEN HER YOL; 100 bin veri; iki sıra: eski → yeni, yeni → eski; "olay döngüsü en çok" ayrıca; ölçümden hemen önce `cat /proc/loadavg` — 1 dk yük 2'nin üstündeyse o ölçüm GEÇERSİZ): kilitli şirkette Mutabakat tam tarama ve açılıştan sonraki ilk kayıt yazımı (denetim çıkınca t252-s7-oncesi düzeyine dönmeli); Cari Listesi + cari kartı + Açık Faturalar + Genel Bakış (kilitli ve kilitsiz şirkette — d82 / S-KTA2-1'in okuduğu borç sırası yolları). BM-HIZ-D2 ('bu civarlardaysa düzeltme yapmayalım'): belirgin kötüleşme birleşmez.
7. MUTASYON (iki TZ; ayrı kopyada, DİSKTE): d82 düzeltmesi geri alınırsa; kilitsiz iade kilitli gibi okunursa; işaretsiz iade kilit geçmişinden okunursa; işaretli iade eskisi gibi okunursa (d79 bozulur) — testler yakalamalı; yaşayan mutant = eksik test (denetimin çıkarılması silme olduğu için mutantı yok).
8. KOMŞULAR (ders 10, 58, 60; tahminle değil `git grep` ile — parça listeleri kanıta): denetimin adını ya da silinen dosyaları anan her test / liste; borç sırası / kart / açık fatura okuyan testler (`obligation-queue`, `account-lines`, `accounts`); kilit ailesi testleri (d79 / d81 / d82 / d86 / d87 düzenlerinin ürün testleri dahil); {DERS60_METIN} + KISA DUMAN ((7)); beş kaynak tarayıcı (ders 58 — test dosyası SİLDİĞİN için ZORUNLU); ortak katmana / ayara yazıyorsan şema kapısı ve geri yükleme.

## Kabul
Her yeni / değişen sınama: tabanda (AYRI kopya, DİSKTE — `git worktree add --detach {SP}/birlesik-k/eski {TABAN}` → `ln -s {ANA}/node_modules {SP}/birlesik-k/eski/node_modules`; iş bitince önce bağlantıyı sil, sonra `git worktree remove --force {SP}/birlesik-k/eski`) BEKLENEN NEDENLE kırmızı (iletisi okunur), sende yeşil, iki TZ. S7-B1'in üç dosyası sende iki TZ TAM yeşil (dosyalara dokunulmadan; fail 0, iptal 0, atlanan 0); denetimin iz taraması BOŞ. KİLİTSİZ dosyada ve 2.5.1'den gelen işaretsiz iadede hiçbir gözlenebilir sayı değişmez (Cari Listesi, cari kartı, Açık Faturalar, Gecikmiş, Alacak Yaşlandırma, Mutabakat — 100 bin veride eski ↔ yeni bayt bayt, zaman alanları hariç; kilitli dosyada Mutabakat'ın yalnız ayrışma varken görünen bu denetim satırının kaybolması beklenen); d79 / d81 aynen. DERS 59 TABLOSU raporda.
KESİNTİYE DAYANIKLILIK: her koşu parçası ≤ ~10–15 dk; her bitmiş parçanın ham çıktısı ve her kod adımı HEMEN commit edilip yedek dalına gönderilir; rapor taslağı adım adım; 'SÜREN KOŞU' satırı her uzun koşudan önce.

## DOSYA SINIRI
YAZAR: `server/lib/integrity.mjs` (YALNIZ 'party:accounts-at-lock' bloğunun SİLİNMESİ; D ajanı aynı dosyada YALNIZ 'invoice:offset' denetiminin devir izi koluna yazabilir — o satırlara dokunma), `server/lib/obligation-queue.mjs`, `server/lib/obligation-input.mjs`, `server/lib/account-lines.mjs`, `server/lib/accounts.mjs`, `server/lib/account-movements.mjs`, `server/routes/accounts.mjs`; testler ve fikstürler (`test/**`; `test/bagimsiz/**` HARİÇ); yeni uçtan uca senaryo (`test/e2e/**`; ci.yml'ye EKLEME).
YAZILMAZ (yalnız OKU): `server/lib/integrity-scope.mjs`, `client/assets/**` (bu turda arayüz işi yok — KALEM-KALAN 2.5.3'e); D ajanının yerleri — `server/lib/devir/**`, `server/routes/devir.mjs`, `server/lib/receivable-aging.mjs`, `server/routes/report-center.mjs`, `server/routes/overview.mjs`, `server/routes/invoices.mjs`, `client/assets/hof-invoices.js`, `client/assets/hof-devir.js`; `server/lib/bank/**`; `server/lib/ledger-snapshots.mjs`, `server/lib/ledger-opening.mjs`, `server/lib/ledger-rule-249/**`, `server/lib/financial-statements.mjs`; `server/lib/migrations.mjs` (göç YOK); `server/lib/permissions.mjs`, `server/app.mjs`; `test/bagimsiz/**`; `.github/**`, `package.json`, `tools/**`; kılavuz.
DOSYA SINIRI DIŞINDA KALIRSA KODLAMA: bir madde YAZILMAZ dosyalarından birine dokunmadan yapılamıyorsa DUR — 'BAŞ MİMAR KARARI GEREKİYOR' (neden, hangi satır, en küçük değişiklik önerisi + öneri yaması kanıta); öbür maddelere geç.
{kuru('birlesik-k', ['birlesik-d', 'kc39', 'sur8'])}
{ortam('birlesik-k', 'birleşik turun D ajanı (devir)')}

{kurallar('birlesik-k', taban=TABAN)}

{rapor()}
ZORUNLU EK TABLOLAR: DENETİM ÇIKARMA TABLOSU (üç dosyanın kırmızı alt testleri · tabanda · sende · iki TZ; iz taraması çıktısı; silinen dosyalar); D82 TABLOSU (örnek · tabanda · sende · 2.5.1); S-KTA2-1 TABLOSU (işaretli / işaretsiz satış iadesi × kilit önce / sonra · açık fatura · Gecikmiş · kart; v2.5.1 verisi satırları); YAPIM (d82'nin 3 kaydı kapandı · KALEM-KALAN'ın 4 kaydı açık; taban · sen); DERS 59 TABLOSU; MUTANT TABLOSU; HIZ TABLOSU; KÂHİN (taban ↔ sen, iki TZ); KOMŞU tablosu (parça listeleriyle; ders 60 satırları ve kısa duman ayrıca); KURU BİRLEŞİM sonucu; CI LİSTESİ; EKRAN YÜRÜYÜŞÜ İÇİN (ana oturumun yürüyeceği adımlar + beklenen sayı / cümle); KILAVUZ önerisi; KULLANICIYA SORULMALI (numaralı); BAŞ MİMAR KARARI GEREKİYOR; SONRAKİ SÜRÜME (2.5.3 — bitiş çizgisinin süzgecinden geçmeyenler, kaynak + yeniden üretimle); KÂHİN BAKIMINA GİRDİ (2.5.3).
"""

DV = f"""Sen DestekOfis projesinde 2.5.2'nin BİRLEŞİK DÜZELTME TURU — D kod ajanısın (devir; DEVİR YERİ; eforun high; PARA ÇEKİRDEĞİ). Bu tur 7. adımın sınama ağacının (t252-s7-d) birleşiminden ÖNCE devir zincirinin kalan para / veri / devir bulgularını kapatır ve 2.5.2'nin SON PLANLI kod turudur (S-BITIS-1 = A). İŞİN: (A) mahsuptan sonra değişen KDV ayının devir olgusu (S-DKD2-2 = A — YAYIN KAPISI); (B) (e)-iv — faturaya bağlı, kesimde bekleyen POS tahsilatlı dosyada devir 'Devir Denetimi Tutmadı' ile duruyor (YÜKSEK); (C) devirden sonra geçen yılın faturasına iadenin (KTA-IADE) kalan üç farkı (ileti maddesi 2.5.3'e); (D) KTB'nin Şüpheli alacak devir satırının yaşı ('(kalan)' eki 2.5.3'e); (E) devirli dosyada kısmen taşınmış POS satışının iptali — DENE; (F) dar kontrol / sürücü bakımının senin alanına düşen, ana oturumca yeniden üretilmiş ve bitiş çizgisinin süzgecinden geçmiş bulguları. AYNI ANDA K ajanı (kilit, iade, Mutabakat'ın kilit günü denetiminin çıkarılması; `claude/ajan-252-birlesik-k`) çalışıyor — dosya sınırı aşağıda; onun yerlerine dokunma.

{hazirlik(taban=TABAN, taban_ne=TABAN_NE)} A tablosunda satırın 7. adım (aşağıda AYNEN); D'deki kararlar aşağıda AYNEN.
3. Sonra oku (kendi ağacında): KTA-2 raporu `{DEVAM}/kta2-rapor.md` (§7 AYNEN aşağıda; öneri yaması `docs/kanit/2026-12-10/kta2-b/plan-reader-kdv.diff`); KTA-IADE raporu `{DEVAM}/ktaiade-rapor.md` BAŞTAN SONA (§5, §23 AYNEN aşağıda; öneri yaması `docs/kanit/2026-12-10/ktaiade-oneri/oneri-report-center.patch.txt`); KTB raporu `{DEVAM}/ktb-rapor.md` (§TUR 11 KABUL, §SONRAKİ DEVİR TURUNA, §BAŞ MİMAR KARARI GEREKİYOR AYNEN aşağıda); KTA-POS2 raporu `{DEVAM}/ktapos2-rapor.md` (§19, §20 AYNEN aşağıda); (e)-iv için ana oturumun betiği — `git fetch origin claude/ajan-252-ana` → `git show FETCH_HEAD:yedek-ana/d2/s7d/e-iv/kos-eiv.sh`, `…/e-iv/kc37-olc.mjs`, `…/e-iv/ozet.txt` (KTA-2'nin `docs/kanit/2026-12-10/kta2-e/kc37-olc.mjs.txt` ölçümünden uyarlandı).

{ORTAK_KARAR}

## KULLANICI KARARLARI (iş listesi C / D, AYNEN)
OKUMA KURALI (ana oturum): aşağıdaki satırlar AYNEN tarihçedir — ÇELİŞİRSE EN YENİSİ GEÇER: BM-SORU-28 / S-BITIS-1 (10.12.2026 ~18:12 UTC) ve BM-BITIS-SUZGEC (BAŞ MİMAR KARARLARI bölümünün başında) öncekileri bağlar — S7B1-B satırının (5) maddesi (A1 / kapı ailesi / 100 bin / C) DÜŞTÜ, KTB raporunun aile önerisi KONUSUZ, KALEM-KALAN / iade formunun 'En çok' iletisi / '(kalan)' eki 2.5.3'te.
{D['SORU28']}
{C['S-BITIS-1']}
{C['S-DKD2-2']}
{C['S-DKD2-3']}
{C['S-KTAH-1']}
{C['S-D4A11-3']}
{C['S-D4A11-2']}
{C['S-KTAX-1']}
{C['S-KC37-1']}

## BAŞ MİMAR KARARLARI VE ANA OTURUM KAYITLARI (iş listesi D, AYNEN)
{D['SUZGEC']}
{D['SUR8_R']}
{D['KTA2_R']}
{D['EIV_YU']}
{D['KTAIADE_R']}
{D['KTB_R']}
{D['KTAPOS2_R']}
{D['KTAPOS2_19']}
{D['S7D_EKRAN']}
{D['S7D_EKRAN2']}

{KURALLAR_KULLANICI}
{NEDEN}

## KTA-2 RAPORUNDAN (AYNEN)
{KTA2_7}

## KTA-IADE RAPORUNDAN (AYNEN)
{KTAIADE_5}

{KTAIADE_23}

## KTB RAPORUNDAN (AYNEN)
{KTB_11}

{KTB_SONRAKI}

{KTB_BMK}

## KTA-POS2 RAPORUNDAN (AYNEN)
{KTAPOS2_19}

{KTAPOS2_20}

## DAR KONTROL / SÜRÜCÜ BAKIMI BULGULARI — D (ana oturumca YENİDEN ÜRETİLDİ; AYNEN)
{GIRDI_D}

## BAŞ MİMAR NETLEŞTİRMESİ (bu tur; kullanıcıya gösterilir)
(1) KURAL AYNEN — DEVİRLİ = DEVİRSİZ: her maddenin kabulü aynı verinin DEVİRSİZ kopyasıyla (aynı Dönem Kilidi günü) yapılır — açık kalemler, cari bakiye, kart, Cari Ekstre, Alacak / Borç Yaşlandırma, Rapor Merkezi, Genel Bakış, Mutabakat; devirsiz dosyada hiçbir sayı / ileti değişmez.
(2) KDV OLGUSU (BM-KTA2-R (2); S-DKD2-2 = A) — ÖNCELİKLİ (yayın kapısı): KTA-2'nin öneri yaması tabanına uygulanır (uymazsa uyarlanır, farkı tasarım notunda); mahsuptan sonra değişmiş Aralık KDV'si devri durdurur ve iletisi (DEVİR NEDEN DURDU — dört alan) ekranda görünür; yamalı ölçüm kalıcı teste; mahsup yeniden yapılınca devir açılır.
(3) (e)-iv (BM-EIV-YU AYNEN): kabul — düzen iv devirli = devirsiz (bağsız eşi ivB'nin sayıları + F1 kapalı), Mutabakat (canlı, arşiv, yeni yıl) yeşil; yeni para kuralı YOK. Kök neden ÖNCE kanıtla (şüphe: yeni yıla taşınan POS izi arşivlenmiş F1'e bağını koruyor — DOĞRULANMADI); düzeltme devir tarafında (izin bağı / açılış satırı) olmalı; denetimin değişmesi gerekiyorsa `server/lib/integrity.mjs`'in YALNIZ 'invoice:offset' denetiminin devir izi kolu (gerekçe tasarım notunda). İki devir seçeneği, iki TZ, banka POS'u ve ödeme kuruluşu.
(4) KTA-IADE kalanları (BM-KTAIADE-R AYNEN): (a) Rapor Merkezi açık kalem raporunda iade satırı — öneri yaması ('returns: true'); devirli = devirsiz (120 / 70); (b) açık alıştan iadenin Alacak / Borç Yaşlandırma dilimi — devirsiz REFERANS ('Vadesi Gelmemiş 120'); okuyucu hangi günü kullanmalı (vade / belge tarihi / devir günü) iki okumaya izin veriyorsa KODLAMA → 'KULLANICIYA SORULMALI' (ders 43); (c) K'de açık SATIŞTAN iade → ayrı devir kalemi (devirli Açık Borç 0 ↔ devirsiz 120); (d) iade formundaki 'En çok null Adet' iletisi (BM-S7D-EKRAN) 2.5.3'E (S-BITIS-1 = A (2) — ileti; D BM-SORU-28) — DOKUNMA; KTA-IADE (4) ve (6) KABUL — değişmez.
(5) KTB kalanları (BM-KTB-R AYNEN): (a) Şüpheli alacak devir satırının yaşı — BAŞ MİMAR KARARI B: devir planı satırın ASIL gününü yazar (okuyucu not metnini AYRIŞTIRMAZ; kalem satırlarıyla aynı düzen; tek kaynak plan); kabul: devirli Alacak Yaşlandırma = devirsiz (90+ 1.800; dilimler tek tek); KTB testinin 'karar gelene kadar ayrık' tuttuğu dilim beklentisi devirsizle aynı olur (BEKLENTİ BİLEREK DEĞİŞTİ); v2.5.1 verisinde de; (b) '(kalan)' eki (fatura yetkisi olmayan kullanıcının gözünde) 2.5.3'E (S-BITIS-1 = A (2) — görünüm) — DOKUNMA.
(6) KTA-POS2 §19 ayrımı (D BM-KTAPOS2-19 AYNEN): (a) devirli dosyada KISMEN taşınmış POS satışının İPTALİ — DENE (iki TZ; banka POS'u ve ödeme kuruluşu; iptal izni / reddi, cari, POS bekleyen, 108 / 653, stok): devirsizdekiyle aynıysa yalnız kalıcı test; değilse düzelt (para kuralı gerekiyorsa SOR); (b)–(d) SONRAKİ SÜRÜM — dokunma; (e) sürücü eşlemesi sur8'in — dokunma.
(7) DEVİR NEDEN DURDU (yukarıda AYNEN): değişen / yeni her durdurma iletisi dört alanlı, açık Türkçe; ekran görüntüsünde okunur; Devir Raporu'nda da.
(8) {EKONOMI}
(9) Kapsam bu maddelerle sınırlı (BİTİŞ ÇİZGİSİ yukarıda: para / veri / devir etkisi olmayan bulgu KODLANMAZ, 'SONRAKİ SÜRÜME (2.5.3)'); yeni para kuralı ya da iki okumaya izin veren durum görürsen KODLAMA — 'KULLANICIYA SORULMALI' (ders 43; iki seçenek + öneri + her okumada sayılar; uç durumsa üçüncü seçenek).

## İşler (SIRA: 0 → 1 KDV olgusu → 2 (e)-iv → 3 KTA-IADE (a)(c)(b) → 4 KTB (a) → 5 iptal DENE → 6 GİRDİ (D) → 7–10 doğrulama; her madde ayrı commit'lerde; biri soruya / DUR'a takılırsa öbürüne geç)
0. İLK İŞ (koddan ÖNCE; `{DEVAM}/birlesik-d-tasarim.md`; commit + yedek dalı): TABANINDA yeniden üretim, iki TZ — (2) KDV olgusu üretilmiyor (devir duruyor mu, ileti ne); (3) (e)-iv (ana oturumun betiğiyle; sayılar ozet.txt ile aynı mı); (4) (a)–(c); (5) (a); (6) (a); GİRDİ (D) bulguları. NASIL BOZULUR listesi (K'den önce / sonra / tam K günü; iki devir seçeneği; Geri Al → yeniden devir; Devri Yenile; v2.5.1 verisi; aynı gün iki iade; kısmi iade; gece yarısı İstanbul ↔ UTC; yedekten geri yükle sonra devir; aynı adlı iki cari); DERS 59 planı.
1–6. Yukarıdaki (2), (3), (4), (5), (6) ve GİRDİ (D). Her biri: ÖNCE tabanda BEKLENEN NEDENLE kırmızı (iletisi okunur), sonra kod, sonra devirli = devirsiz kabulü (iki TZ; iki devir seçeneği); 2.5.1 verisi bölümü olan her test etiketli kopyada (`git worktree`) — etiketsiz kopyada v2.5.1 bölümü SESSİZ atlanır (`# skipped` göstermez; BM-KTA2-R (8)).
7. KÂHİN KARŞILAŞTIRMASI (kâhin DEĞİŞMEZ): `npm run test:kahin-cari`, `npm run test:kahin-defter` tabanda ve sende, iki TZ; değişen her satırın nedeni karar numarasıyla.
8. HIZ (ders 47, 52, 53 (a) — DEĞİŞEN HER YOL; 100 bin veri; iki sıra; "olay döngüsü en çok"; ölçümden hemen önce `cat /proc/loadavg` — 1 dk yük 2'nin üstündeyse o ölçüm GEÇERSİZ): DEVİRSİZ dosyada değişen her okuyucu (Rapor Merkezi açık kalem, Alacak / Borç Yaşlandırma, Genel Bakış nakit akışı) ve DEVİRLİ dosyada devir ön izlemesi, kuru koşu, devir, Devri Yenile, Devir Raporu, devirli Mutabakat. BM-HIZ-D2 ('bu civarlardaysa düzeltme yapmayalım'): belirgin kötüleşme birleşmez.
9. MUTASYON (iki TZ; ayrı kopyada, DİSKTE): KDV olgusu üretilmezse / yanlış aya yazılırsa; POS izinin bağı korunursa ((e)-iv geri gelir); iade satırı raporda unutulursa; yaşlandırma devir gününe dönerse; satıştan iade devir kalemi yazılmazsa / iki kez yazılırsa; Şüpheli satırı devir gününü yazarsa — testler yakalamalı; programın kendi kuru koşu denetiminin yakaladığı mutant DOĞRUDAN iddiayla da yakalanmalı; yaşayan mutant = eksik test.
10. KOMŞULAR (ders 10, 58, 60; `git grep` ile — parça listeleri kanıta): devir planı / okuyucusu / uygulaması / ön denetim / Devri Yenile / Geri Al / takas / Devir Raporu testleri; açık kalem, yaşlandırma, Rapor Merkezi, Genel Bakış, iade (KTA-IADE), POS (KTA-X / KTA-POS / KTA-POS2) testleri ve DEĞİŞEN yolların e2e'leri; {DERS60_METIN} + KISA DUMAN ((8)); beş kaynak tarayıcı (ders 58); şema kapısı ve geri yükleme (devir dosyasına yazdığın için).

## Kabul
Her yeni / değişen sınama: tabanda (AYRI kopya, DİSKTE — `git worktree add --detach {SP}/birlesik-d/eski {TABAN}` → `ln -s {ANA}/node_modules {SP}/birlesik-d/eski/node_modules`; iş bitince önce bağlantıyı sil, sonra `git worktree remove --force {SP}/birlesik-d/eski`) BEKLENEN NEDENLE kırmızı (iletisi okunur), sende yeşil, iki TZ. DEVİRSİZ DOSYA: hiçbir gözlenebilir sayı / ileti değişmez (100 bin veride eski ↔ yeni bayt bayt — Rapor Merkezi açık kalem, Alacak / Borç Yaşlandırma, Genel Bakış, Cari Listesi, Mutabakat; zaman alanları hariç). Devri Geri Al'dan sonra eski yıl dosyası AYNEN. KTA-X / KTA-POS / KTA-POS2 / KTA-IADE / KTB sınamaları aynen yeşil (beklentisi BİLEREK değişenler adıyla). DERS 59 TABLOSU raporda.
KESİNTİYE DAYANIKLILIK: her koşu parçası ≤ ~10–15 dk; her bitmiş parçanın ham çıktısı ve her kod adımı HEMEN commit edilip yedek dalına gönderilir; rapor taslağı adım adım; 'SÜREN KOŞU' satırı her uzun koşudan önce.

## DOSYA SINIRI
YAZAR: `server/lib/devir/**` (plan-reader, plan, preflight, iletiler, apply, report, renew, open-items, archive-invoices, devir-worker …), `server/routes/devir.mjs`, `server/lib/receivable-aging.mjs`, `server/routes/report-center.mjs`, `server/routes/invoices.mjs` (YALNIZ devirli iade kolu — gerekiyorsa), `client/assets/hof-devir.js`, `server/lib/bank/pos.mjs` (YALNIZ (6)(a) iptal kolu — gerekiyorsa), `server/lib/integrity.mjs` (YALNIZ 'invoice:offset' denetiminin devir izi kolu — gerekiyorsa; K ajanı aynı dosyada 'party:accounts-at-lock' bloğunu SİLİYOR); testler ve fikstürler (`test/**`; `test/bagimsiz/**` HARİÇ); yeni uçtan uca senaryo (`test/e2e/**`; ci.yml'ye EKLEME).
YAZILMAZ (yalnız OKU): `server/routes/overview.mjs` ve `client/assets/hof-invoices.js` (bu turdaki maddeleri 2.5.3'e kaldı); K ajanının yerleri — `server/lib/integrity-scope.mjs`, `server/lib/integrity.mjs`'in öbür denetimleri, `server/lib/obligation-queue.mjs`, `server/lib/obligation-input.mjs`, `server/lib/account-lines.mjs`, `server/lib/accounts.mjs`, `server/lib/account-movements.mjs`, `server/routes/accounts.mjs`, `client/assets/hof-accounts.js`; `server/lib/bank/repair.mjs` (onarım gerekiyorsa DUR) ve `server/lib/bank/**`'in öbürleri; `server/lib/ledger-opening.mjs`, `server/lib/ledger-rule-249/**`, `server/lib/financial-statements.mjs`; `server/lib/migrations.mjs` (göç YOK); `server/lib/permissions.mjs`, `server/app.mjs`; `test/bagimsiz/**`; `.github/**`, `package.json`, `tools/**`; kılavuz.
DOSYA SINIRI DIŞINDA KALIRSA KODLAMA: bir madde YAZILMAZ dosyalarından birine dokunmadan yapılamıyorsa DUR — 'BAŞ MİMAR KARARI GEREKİYOR' (neden, hangi satır, en küçük değişiklik önerisi + öneri yaması kanıta); öbür maddelere geç.
{kuru('birlesik-d', ['birlesik-k', 'kc39', 'sur8'])}
{ortam('birlesik-d', 'birleşik turun K ajanı (kilit, iade, Mutabakat)')}

{kurallar('birlesik-d', taban=TABAN)}

{rapor()}
ZORUNLU EK TABLOLAR: KDV OLGUSU TABLOSU (durum · tabanda · sende · ileti AYNEN); (e)-iv TABLOSU (düzen iv / ivB × iki seçenek × iki TZ · devir sonucu · Mutabakat · kalemler · Gecikmiş · Açık Faturalar · bakiye — devirli = devirsiz); KTA-IADE TABLOSU ((a)–(c) önce → sonra, devirsiz referans); KTB TABLOSU (Şüpheli satırı dilimleri devirli = devirsiz); İPTAL DENEMESİ TABLOSU; DEVİR NEDEN DURDU (değişen / yeni iletiler önce / sonra, AYNEN); DEVİRSİZ BAYT BAYT tablosu; DERS 59 TABLOSU; MUTANT TABLOSU; HIZ TABLOSU; KÂHİN (taban ↔ sen, iki TZ); KOMŞU tablosu (parça listeleriyle; ders 60 satırları ve kısa duman ayrıca); KURU BİRLEŞİM sonucu; CI LİSTESİ; EKRAN GÖRÜNTÜLERİ (yolları + stil denetimi); EKRAN YÜRÜYÜŞÜ İÇİN (ana oturumun yürüyeceği adımlar + beklenen sayı / ileti); KILAVUZ önerisi; KULLANICIYA SORULMALI (numaralı); BAŞ MİMAR KARARI GEREKİYOR; SONRAKİ SÜRÜME (2.5.3 — bitiş çizgisinin süzgecinden geçmeyenler, kaynak + yeniden üretimle); KÂHİN BAKIMINA GİRDİ (2.5.3).
"""

if __name__ == '__main__':
    for ad, metin in (('birlesik-k', K), ('birlesik-d', DV)):
        assert '[doldurulacak]' not in metin, ad
        yol = ANA + '/' + DEVAM + f'/{ad}-istem.txt'
        open(yol, 'w', encoding='utf-8').write(metin)
        print('yazıldı', yol, len(metin), 'satır', metin.count('\n') + 1, 'taban', UC)
