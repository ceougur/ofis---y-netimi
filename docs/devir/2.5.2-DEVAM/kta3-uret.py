#!/usr/bin/env python3
# 2.5.2 DEVİR KOD TURU A'nın kalanı — ÜÇ AJAN (KTA-2, KTA-POS, KTA-IADE; SÜRDÜRME PLANI 5. adım; iş listesi D BM-KTA2-PAKET + BM-KTA3-0).
# Kullanıcı 10.12.2026 03:46 UTC AYNEN: "devam et, ajanları kaldığı yerden devam ettir. soruların için önerilerini uygula." (D BM-SORU-21).
# Maddeler ve kararlar iş listesinden / görev metinlerinden / raporlardan AYNEN çekilir (elle yazılmaz).
# Ana oturum. Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/kta3-uret.py
import subprocess
ANA = '/home/user/ofis---y-netimi'
exec(open(ANA + '/docs/devir/2.5.2-DEVAM/ortak.py', encoding='utf-8').read())  # SP, DEVAM, hazirlik, kurallar, rapor, KURALLAR_KULLANICI


def _git(*a):
    r = subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True)
    assert r.returncode == 0, ('git', a, r.stderr)
    return r.stdout


def oku(yol):
    return open(ANA + '/' + yol, encoding='utf-8').read()


TABAN = 't252-kta2-taban'  # 10.12.2026: çalışma dalı c7c0927f9 + KTA-X f0ddf68a5 + KTA-HAZIR 53cbdc316 (D BM-KTA3-0 (1))
UC = _git('rev-parse', '--short=9', TABAN + '^{commit}').strip()
assert UC == '2b5262568', UC


def tabandan(yol):
    return _git('show', TABAN + ':' + yol)


def var_mi(yol):
    return subprocess.run(['git', '-C', ANA, 'cat-file', '-e', TABAN + ':' + yol]).returncode == 0


IS = oku('docs/2.5.2-IS-LISTESI.md')          # ana ağaç (BM-KC37-D81 / BM-KTA3-0 tabanda YOK — metne AYNEN girer)
CLAUDE = oku('CLAUDE.md')
PLAN = oku('docs/devir/DEVIR-PLANI.md')
I4A14 = tabandan(DEVAM + '/d4a14-istem.txt')
R4A14 = tabandan(DEVAM + '/d4a14-rapor.md')
R4C4 = tabandan(DEVAM + '/d4c4-rapor.md')
RX = tabandan(DEVAM + '/kta-x-rapor.md')
RH = tabandan(DEVAM + '/kta-hazir-rapor.md')


def tek(bas, metin, basta=True):
    s = [l for l in metin.split('\n') if (l.startswith(bas) if basta else bas in l)]
    assert len(s) == 1, f'{bas!r}: {len(s)} satır'
    return s[0]


def bolum(baslik, metin, bitis):
    """'baslik' satırından 'bitis' ile başlayan ilk satıra kadar (bitiş dahil değil) AYNEN."""
    t = metin.split('\n')
    b = [i for i, l in enumerate(t) if l.startswith(baslik)]
    assert len(b) == 1, baslik
    son = next(j for j in range(b[0] + 1, len(t)) if t[j].startswith(bitis))
    return '\n'.join(t[b[0]:son]).strip()


def arasi(metin, bas, son):
    """metin içinde 'bas'tan 'son'a kadar (son dahil değil) AYNEN; ikisi de bir kez geçmeli."""
    assert metin.count(bas) == 1, bas
    i = metin.index(bas)
    j = metin.index(son, i)
    return metin[i:j].strip()


# --- iş listesi (AYNEN) ---
ADIM5 = tek('5. DEVİR KOD TURU A', IS)
SORU21 = tek('- KULLANICI KARARI 10.12.2026 03:46 UTC — BM-SORU-21', IS)
PAKET = tek('- BAŞ MİMAR KARARI 10.12.2026 03:46 UTC — BM-KTA2-PAKET', IS)
D81 = tek('- BAŞ MİMAR KARARI 10.12.2026 04:11 UTC — BM-KC37-D81', IS)
KTA3 = tek('- BAŞ MİMAR KARARI 10.12.2026 04:11 UTC — BM-KTA3-0', IS)
DKD2 = tek('- BAŞ MİMAR KARARI 09.12.2026 16:07 UTC — BM-DKD2-1', IS)
KTAH_R = tek('- BM-KTAH-R 10.12.2026', IS)
KTAX_R = tek('- BAŞ MİMAR KARARI 10.12.2026 03:18 UTC — BM-KTAX-R', IS)
D4A5_3 = arasi(tek('- BAŞ MİMAR KARARI 03.12.2026 18:19 UTC — BM-D4A5-1', IS), '(3) §16 AÇIK KALAN', '(4) §18')
DKA_G1 = arasi(tek('- BAŞ MİMAR KARARI 05.12.2026 02:42 UTC — BM-DKA1213-1', IS), '(G1, ORTA)', '(F, ORTA')
S_DKD2_1 = tek('- S-DKD2-1 (SORULACAK', IS)
S_DKD2_2 = tek('- S-DKD2-2 (SORULACAK', IS)
S_DKD2_3 = tek('- S-DKD2-3 (SORULACAK', IS)
S_KTAH_1 = tek('- S-KTAH-1 (SORULACAK', IS)
S_KTAH_2 = tek('- S-KTAH-2 (SORULACAK', IS)
S_KTAX_1 = tek('- S-KTAX-1 (SORULACAK', IS)
S_KC37_1 = tek('- S-KC37-1 (SORULACAK', IS)
S_KLDK_2 = tek('- S-KLDK-2 (SORULACAK', IS)
S_K4B2_3 = tek('- S-K4B2-3 (SORULACAK', IS)
S_K4B3_2 = tek('- S-K4B3-2 (SORULACAK', IS)
S_K4B4_1 = tek('- S-K4B4-1 (YANITLANDI', IS)
S_D4A8_2 = tek('- S-D4A8-2 (SORULACAK', IS)
S_D4A11_2 = tek('- S-D4A11-2 (SORULACAK', IS)
NEDEN = tek('- DEVİR NEDEN DURDU — 2.5.1 ve 2.5.2', CLAUDE)

# --- görev metinleri / raporlar (AYNEN) ---
IS0_D = arasi(tek('0. İLK İŞ — YENİDEN ÜRET', I4A14), '(d) G1', '(e) NASIL BOZULUR')
IS3 = tek('3. DEVİRLİ DOSYADA AÇIK İADE ALACAĞI', I4A14)
IS4 = tek('4. G1 (BM-DKA1213-1', I4A14)
R6 = bolum('## 6. İŞ 3', R4A14, '## 7.')
B1_TABAN = tek('Taban iletisi (dört alan, AYNEN', R4C4)
B1_EKSIK = tek('EKSİK (DEVİR NEDEN DURDU)', R4C4)
B1_3 = tek("3. B1'in DEVİR NEDEN DURDU yarısı", R4C4)
G13_1 = tek("1. Ocak'ta Aralık faturasının iadesi", PLAN)
def madde(bas, metin):
    """'bas' ile başlayan madde satırı + devam satırları (iki boşlukla başlayanlar) AYNEN, tek satıra birleştirilmiş."""
    t = metin.split('\n')
    b = [i for i, l in enumerate(t) if l.startswith(bas)]
    assert len(b) == 1, bas
    s = [t[b[0]]]
    for l in t[b[0] + 1:]:
        if not l.startswith('  '):
            break
        s.append(l.strip())
    return ' '.join(s)


G14_1 = arasi(madde('- G13 yanıtları:', PLAN), '(1) Ocak', ' (2) kapanış')
X5 = bolum('## 5. X.4 SATIRLARI', RX, '## 6.')
X7 = bolum('## 7. DEVİR NEDEN DURDU', RX, '## 8.')
X20 = bolum('## 20. BAŞ MİMAR KARARI GEREKİYOR', RX, '## 21.')
X23 = bolum('## 23. SONRAKİ DEVİR TURUNA', RX, '## 24.')
X24 = bolum("## 24. D5'E", RX, '## 25.')
X25 = bolum('## 25. KÂHİN BAKIMINA GİRDİ', RX, '## 26.')
X26 = bolum('## 26. KILAVUZ ÖNERİSİ', RX, '## 27.')
X27 = bolum('## 27. DOĞRULANMADI / DENENMEYEN', RX, '## 28.')
H12 = bolum('## 12. SONRAKİ DEVİR TURUNA', RH, '## 13.')
H14 = bolum('## 14. KÂHİN BAKIMINA GİRDİ', RH, '## 15.')

# Görev metinlerinde adı geçen ürün dosyaları tabanda VAR mı (yanlış yol yazılmasın)
YOLLAR = """server/lib/obligation-queue.mjs server/lib/obligation-input.mjs server/lib/account-movements.mjs server/lib/accounts.mjs
server/lib/account-lines.mjs server/routes/accounts.mjs server/routes/plans.mjs server/lib/ledger-opening.mjs server/lib/insight/case-collections.mjs
server/lib/receivable-aging.mjs server/lib/bank/pos-commission.mjs server/lib/bank/accounts.mjs server/lib/bank/pos.mjs server/lib/bank/repair.mjs
server/lib/integrity.mjs server/routes/ledger.mjs server/lib/general-ledger.mjs server/routes/devir.mjs client/assets/hof-devir.js client/assets/hof-invoices.js
server/routes/invoices.mjs server/routes/tax.mjs client/assets/hof-tax.js server/lib/permissions.mjs server/app.mjs client/assets/hof-ui.css
server/lib/devir/preflight.mjs server/lib/devir/iletiler.mjs server/lib/devir/renew.mjs server/lib/devir/plan.mjs server/lib/devir/plan-reader.mjs
server/lib/devir/apply.mjs server/lib/devir/swap.mjs server/lib/devir/undo.mjs server/lib/devir/report.mjs server/lib/devir/open-items.mjs
server/lib/devir/archives.mjs server/lib/devir/archive-open.mjs server/lib/devir/devir-worker.mjs
docs/devir/2.5.2-DEVAM/kilit4b4-rapor.md docs/devir/2.5.2-DEVAM/d4c2-tasarim.md docs/devir/2.5.2-DEVAM/d4c2-rapor.md docs/devir/2.5.2-DEVAM/d4c4-istem.txt
docs/2.5.1-IS-LISTESI.md test/bagimsiz/muhasebe-surucu/kos.mjs docs/devir/2.5.2-DEVAM/d4c3-rapor.md test/fixtures/kta-x-v251/uret.mjs.txt
test/e2e/senaryo-kta-x-pos-devir-252.mjs""".split()
for y in YOLLAR:
    assert var_mi(y), ('tabanda yok', y)

DK2 = '/root/destek-ortam/ana-yedek/yedek-ana/d2/dk2-yeniden'   # DALGA 2 dar kontrol bulgularının ana oturum yeniden üretimi (yedek dalı claude/ajan-252-ana)
D81_KLASOR = '/root/destek-ortam/ana-yedek/yedek-ana/d2/yk-kc37/d81'
for y in (DK2 + '/d-kdv-bayat.mjs', DK2 + '/k12-yenile.mjs', DK2 + '/mutasyon.diff', DK2 + '/h-iade.mjs', D81_KLASOR + '/d81.json', D81_KLASOR + '/ozet.txt'):
    assert os.path.exists(y), y

TABAN_NE = (f"{UC} — çalışma dalı c7c0927f9 + KTA-X (f0ddf68a5, bankaya geçmemiş POS satışının devri) + KTA-HAZIR (53cbdc316, Mahsup Et devir kalemi + "
            "devirde cari türü) birleşimi (--no-ff, çakışmasız); ürün kodu ana oturumun KTA-X ↔ KTA-HAZIR birleşik sınamasıyla aynı")

ORTAK_KARAR = f"""## SATIRIN (iş listesi A, AYNEN)
{ADIM5}

## KULLANICI KARARI VE PAKETLEME (iş listesi D, AYNEN; son ikisi tabanındaki iş listesinde YOK)
{SORU21}
{PAKET}
{KTA3}

{KURALLAR_KULLANICI}
{NEDEN}"""


def ortam(ad):
    return f"""ORTAM: aynı makinede dört ajan (sen, KTB ve iki kardeşin) + ana oturum. Her büyük kopyadan önce `df -h /` ve `free -g` — disk 5 GB'ın altına inecekse kopyayı AÇMA; aynı anda en çok BİR 100 bin kopyası (not defterindeki kendi klasörüne, /dev/shm'ye DEĞİL — bellek); kullanılabilir bellek 2 GB'ın, yük 4'ün altındayken ağır koşu; kendi kopyalarını iş bitince TAM yoluyla sil. Kendi kopyaların `/dev/shm/{ad}-*`, not defterin `{SP}/{ad}/`. 100 bin veri `{SP}/temiz-100k`'nın TAZE kopyası (yoksa `bash {DEVAM}/ortam/veri-100k.sh` — yük kuralıyla). Ölçüm kilidi şu an başka ajanın uzun ölçümünde olabilir: özel kilidi GÖRÜNÜR biçimde bekleyerek iste (`flock -x -w 3600 {SP}/olcum.lock <komut>`), beklediğin süreyi kanıta yaz; alamazsan o ölçüm 'DOĞRULANMADI' + betik yolu (ana oturum ölçer) — bekleme yüzünden öbür işleri durdurma."""


def kuru(ad, kardes):
    k = ', '.join(f'`origin/claude/ajan-252-{x}`' for x in kardes)
    return f"""BİTİŞTE KURU BİRLEŞİM (ZORUNLU, rapora): `git merge-tree --write-tree HEAD <hedef>` — `claude/epic-thompson-w0lc2l` (bitişte `git fetch origin claude/epic-thompson-w0lc2l`), `origin/claude/ajan-252-ktb`, {k} (her biri için önce `git fetch origin <dal>`; dal yoksa ya da tabanla aynıysa 'gönderim yok' yaz) — çakışma varsa SENİN tarafını daralt (aynı dosyada yalnız kendi işlevin / dalın; komşu satırlara dokunma)."""


# =====================================================================================================================
KTA2 = f"""Sen DestekOfis projesinde 2.5.2'nin DEVİR KOD TURU A'sının kalanı için KTA-2 kod ajanısın (DEVİR YERİ — kullanıcı 02.12.2026: "devir işine hep bir ajan çalışacak şekilde yapalım"; eforun high). İŞİN YEDİ MADDE (SIRA aşağıda): (a) d81 — kilitsizken yazılmış iadeye borç sırasında kilit kuralı uygulanıyor (yeniden üretilmiş PROGRAM HATASI; S-KLDK-2 / S-K4B3-2 = B); (b) S-DKD2-2 = A — devredilen yılın mahsuptan sonra değişmiş KDV ayı devri durdurur; (c) G1 — 2.4.9 kilidinin içindeki Excel kartının ödenen kısmı cari tarafta eski yerinde (S-DKA611-1 = A'nın eksik alt sınıfı); (d) S-DKD2-1 = A'nın B1'i — Devri Yenile takastan önce yeni yılı devrin denetlenmiş yeni yılıyla karşılaştırır + Yenile POS izli dosyada; (e) S-KC37-1 = B — ÖNCE ÖLÇ; (f) 'Devir Denetimi Tutmadı' iletisinin 'Ne Oldu'su (DEVİR NEDEN DURDU); (g) S-KTAH-2 = A — devirli dosyada devredilmiş yılda hareketi olan cari silinmez. AYNI ANDA üç ajan daha çalışıyor: KTB ('Sırayla Mahsup Et', Mutabakat'ta kilit anı denetimi, iki şirket, TUR 11 kabulleri), KTA-POS (bankaya geçmemiş POS'un kalan dört alt durumu) ve KTA-IADE (devirden sonra geçen yılın faturasına iade + devirli Açık Faturalar) — dosya sınırı aşağıda; onların yerlerine dokunma.

{hazirlik(taban=TABAN, taban_ne=TABAN_NE)} A tablosunda satırın 5. adım (aşağıda AYNEN); D'deki paketleme kararları aşağıda AYNEN.
3. Sonra oku (kendi ağacında): KİLİT 4b-4 raporu `{DEVAM}/kilit4b4-rapor.md` (iadenin yazım anı işareti — kart tarafı; §4 tablosu); KTA-HAZIR raporu `{DEVAM}/kta-hazir-rapor.md` (§12-2 silme, §20, §21); KTA-X raporu `{DEVAM}/kta-x-rapor.md` (§5 X.4 #6 — aşağıda AYNEN; §23); D4c TUR 4 raporu `{DEVAM}/d4c4-rapor.md` ('Devir Denetimi Tutmadı' taban iletisi ve 'SONRAKİ DEVİR TURUNA' 3 — aşağıda AYNEN); D4c TUR 2 tasarımı `{DEVAM}/d4c2-tasarim.md` ve raporu `{DEVAM}/d4c2-rapor.md` (Devri Yenile); D4a TUR 14 görev metni `{DEVAM}/d4a14-istem.txt` (İş 0 (d) ve İş 4 — aşağıda AYNEN) ve raporu `{DEVAM}/d4a14-rapor.md` ('G1 TABLOSU — YAPILMADI'); `docs/2.5.1-IS-LISTESI.md`'de S-KD3-1 ve S-SUR-1 satırları (POS iadesi kuralları; `grep -n 'S-KD3-1\\|S-SUR-1' docs/2.5.1-IS-LISTESI.md`). YENİDEN ÜRETİM BETİKLERİ (ana oturumun; okunur, kopyalanıp uyarlanabilir — yerinde DEĞİŞTİRME): d81 senaryosu ve dört düzenin sonuçları `{D81_KLASOR}/` (d81.json, d81-kilitsiz.json, d79-…json, ozet.txt); DALGA 2 dar kontrolünün yeniden üretimi `{DK2}/` — KDV (B2) `d-kdv-bayat.mjs`, Yenile (B1 / B4) `k12-yenile.mjs` + yazma adımı mutasyonu `mutasyon.diff`.

{ORTAK_KARAR}

## Kararlar (AYNEN)
{S_KLDK_2}
{S_K4B3_2}
{S_K4B4_1}
{S_K4B2_3}
{S_DKD2_2}
{S_D4A8_2}
{S_DKD2_1}
{S_KC37_1}
{S_KTAH_2}
{DKD2}
{KTAH_R}

## (a) d81 — KİLİTSİZKEN YAZILMIŞ İADE, SONRA KİLİT (PROGRAM HATASI)
Ana oturumun yeniden üretimi ve kök neden (iş listesi D, AYNEN):
{D81}
Senaryo (d81.json): cari S (01.09.2026); SKF satış faturası 01.12.2026 900 TL (3 adet); KS Mevcut Borç kartı 02.12.2026 600 TL (3 taksit, ilk vade 01.02.2027); 10.12.2026 bağsız tahsilat 300 TL; SKF2 satış 05.01.2027 300 TL; 10.01.2027 SKF'ye bağlı 1 adet iade (kilit YOK); SONRA dönem kilidi 31.12.2026; bakış 15.01.2027 (gecikmiş dahil).
BAŞ MİMAR NETLEŞTİRMESİ (bu tur; kullanıcıya gösterilir): (1) KURAL: borç sırasının iade bağındaki S-KLDK-2 dalı YALNIZ iade kilit VARKEN yazıldıysa uygulanır; kilitsizken yazılmış iade, kilit sonradan konsa / ileri taşınsa da eskisi gibi davranır (hedef = 2.5.1'in gerçek davranışı: yukarıdaki tablonun B ve D satırları — SKF2 300 açık, gecikmiş 300, kart 600 / 300 / 300). (2) YAZIM ANI ÖLÇÜSÜ TEK: satış iadesinde KİLİT 4b-4'ün yazdığı işaret; işaret yoksa (alış iadesi; 2.5.1'de yazılmış iade) kilit geçmişinden yazım anındaki kilit — kart tarafıyla (4b-4) AYNI ölçü ve AYNI yardımcı (ikinci ölçü / ikinci formül YOK; kilit tarihçesi okuyucusu varsa onu çağır). (3) TEK TABLO TESTİ (S-DKK4A-1 = A'nın ilkesiyle): satış / alış iadesi × yazım anında kilitli / kilitsiz × kilit sonradan konmuş / kaldırılmış / ileri taşınmış / geri çekilmiş × iki TZ; her satırda kart (toplam / kalan / ödenen), SKF2 açık, gecikmiş, bakiye, Açık Faturalar — taban · sen · (2.5.1'de olan sınıflarda) v2.5.1'in gerçek kodu. Kart tarafının (4b-4) bugünkü cevabı ile borç sırasının cevabı aynı sınıfta ÇELİŞİYORSA ya da kararlar o sınıfı söylemiyorsa (ör. kilit kaldırılmış) o sınıfı KODLAMA — KULLANICIYA SORULMALI (iki seçenek + öneri + sayılar; uç durumsa üçüncü seçenek). (4) 2.5.1'DE YAZILMIŞ İADE (işaretsiz): veri v2.5.1'in GERÇEK koduyla üretilir (`git worktree add --detach /dev/shm/kta2-v251 v2.5.1`; o kodun sunucusu çalıştırılıp aynı dünya kendi API'sinden girilir — iade 2.5.1'de kilitsiz yazılmış / kilitliyken yazılmış; kilit 2.5.1'de ya da 2.5.2'de sonradan konmuş); bu sürüm açınca göç zinciri koşar. İki okuma (kilit geçmişinden yazım anı ↔ 2.5.1 davranışı — S-K4B2-3 = A'nın 'eski kayıtta sessiz para hareketi yok' ilkesi) FARKLI sayı veriyorsa o sınıf KODLANMAZ, KULLANICIYA SORULMALI (öneri S-K4B2-3 = A ilkesi); bugünkü davranış o sınıfta aynen kalır. (5) d79 (iade kilitten SONRA yazılmış — S-KLDK-2'nin kendi örneği) sonucu DEĞİŞMEZ (SKF2 0, gecikmiş 0, kart 600 / 600 / 0). (6) KÂHİN KALINTISI (kart toplam / ödenen — BM-KC37-D81 SONUÇ 2) senin işin DEĞİL; hedefin 2.5.1 davranışı. (7) Kasa raporu girişi farkı (SONUÇ 3) senin işin değil.

## (b) S-DKD2-2 = A — MAHSUPTAN SONRA DEĞİŞMİŞ KDV AYI DEVRİ DURDURUR
BAŞ MİMAR NETLEŞTİRMESİ (bu tur): (1) devir ön denetimine YENİ durdurma: devredilen yılın mahsubu yapılmış ama programın kendi KDV durumunda 'Mahsuptan Sonra Değişti' olan ayı (ikinci formül YOK — KDV ekranının kullandığı durum okunur); ön izleme ve başlatma reddi aynı seçimle. (2) ileti dört alanlı (DEVİR NEDEN DURDU): ne oldu (hangi ay, mahsuptan sonra hangi tutar değişti — fark tutarı ve yönü), neden duruyor (devredilirse fark yeni yılda hiçbir mahsupla kapanamaz), ne yapmalı (KDV Mahsup Fişi'nde o ayın mahsubunu geri al → yeniden mahsup et → Ön İzleme'yi yeniden başlat), nereye (menü yolundan okunmuş ekran yolu); iç kod / İngilizce yok. (3) S-D4A8-2 = B'nin ayrımı AYNEN: yalnız devredilen yılın ayı DURDURUR, önceki yılların mahsuptan sonra değişmiş ayı UYARIR (durdurmaz). (4) ALIŞ İADESİ EŞİ (S-DKD2-2'nin NOT'u): mahsuptan sonra girilen Aralık alış iadesi (İndirilecek KDV'yi azaltan) — aynı 'Mahsuptan Sonra Değişti' durumuna düşüyorsa aynı durdurma; FARKLI davranıyorsa KODLAMA — KULLANICIYA SORULMALI (yeni yıldaki sonuç sayılarıyla). (5) Yeni yılın KDV Mahsup Fişi penceresindeki yanlış adlandırma ('Devirden önce mahsubu yapılmamış önceki yıl ayı') KTB'nin dosyasında — DOKUNMA; (1) ile bu durum yeni devirde oluşmaz; kalan durum varsa raporda 'SONRAKİ DEVİR TURUNA'. (6) KTB aynı iki dosyada mahsupsuz ay iletisinin 'ne yapmalı' / 'nereye' alanını değiştiriyor: senin girişin AYRI ve 'Devir Denetimi Tutmadı' girişinin YANINDA (mahsupsuz ay girişine bitişik DEĞİL — birleşimde çakışmasın); ortak menü yolu üreticisi varsa DEĞİŞTİRME, çağır.

## (c) G1 — 2.4.9 KİLİDİNİN İÇİNDEKİ EXCEL KARTI
D4a TUR 14 İş 4 (AYNEN):
{IS4}
Dar kontrol bulgusu (iş listesi D BM-DKA1213-1, AYNEN): {DKA_G1}
Veri düzeni (D4a TUR 14 İş 0'dan, AYNEN): {IS0_D}
BAŞ MİMAR NETLEŞTİRMESİ (bu tur): eski kural yardımcısı (`server/lib/ledger-opening.mjs`) TEK kaynak — YAZILMAZ, çağrılır; değişmesi gerekiyorsa DUR ('BAŞ MİMAR KARARI GEREKİYOR' + öneri yaması). Kabul testine dört sınıf BİRLİKTE (ders 59) ve devirli dosyada aynı; kilitsiz dosya ve 2.5.0'dan sonra kilitlenmiş dosya DEĞİŞMEZ.

## (d) S-DKD2-1 = A — DEVRİ YENİLE'NİN DENETİMİ (B1) + POS İZLİ DOSYADA YENİLE
KTA-X raporu §5 (AYNEN; #6 bu maddenin):
{X5}
BAŞ MİMAR NETLEŞTİRMESİ (bu tur): (1) Yenile takastan ÖNCE yeni yılın devir satırlarının toplamlarını devrin denetlenmiş yeni yılıyla karşılaştırır — hesap kodu + alt hesap + cari başına GENEL karşılaştırma (kasa, stok, KDV, banka / POS, açılış fişi dahil; KTA-POS'un yeni taşıdığı POS satırları da ek kodsuz kapsansın); fark varsa Yenile dört alanlı açık Türkçe iletiyle DURUR, veri DEĞİŞMEZ (takas yok). (2) KABUL: dar kontrolün mutasyonu (`{DK2}/mutasyon.diff` — yazma adımına 1,00 TL) senin kodunda Yenile'yi DURDURUR (ileti: hangi cari / hesap, beklenen 900 / bulunan 901); mutasyonsuz Yenile 'done' ve sayılar önceki gibi; iki TZ. (3) B4 BİLİNEN SINIR — dokunma. (4) X.4 #6: Devri Yenile POS izli dosyada (K'de bekleyen POS) — iz satırları iki kez taşınmaz, 108 / 519 / cari aynı, Mutabakat yeşil; kalıcı test. (5) Yenile hızı 100 bin veride önce / sonra (karşılaştırma tek geçişte; öğe başına ağır okuma yok — ders 47).

## (e) S-KC37-1 = B — ÖNCE ÖLÇ
BAŞ MİMAR NETLEŞTİRMESİ (bu tur; BM-KTA3-0 (2)): kod yazmadan önce dört düzende × iki TZ ölç — (i) devirsiz, kilit 31.12, F1'in POS tahsilatı K'den önce bankaya geçmiş; (ii) devirsiz kilitli, F1'in POS'u K'de bekleyen; (iii) devirli (iki devir seçeneği), F1'in POS'u K'den önce bankaya geçmiş; (iv) devirli, F1'in POS'u K'de bekleyen (KTA-X izi); her birinde Açık Faturalar, kalem listesi (ayrı 'POS İadesi 08.01' 200 TL, vade 08.01), F1 kapalı mı, 20.01'de gecikmiş (200), bakiye (300). Hepsi B ise YALNIZ kalıcı test (dişi: S-KD3-1 = a dalını kaldıran mutant kırmızı); değilse borç sırasının POS iadesi kolunda kod. KİLİTSİZ dönemde S-SUR-1 = B AYNEN (asıl tahsilat kilitsiz → iade asıl tahsilattan düşer) — gerileme testi. POS tarafı (108 / bekleyen küme / POS iadesi muhasebesi) KTA-POS'un — gerekiyorsa 'BAŞ MİMAR KARARI GEREKİYOR'.

## (f) 'DEVİR DENETİMİ TUTMADI' — NE OLDU (DEVİR NEDEN DURDU)
İş listesi D BM-D4A5-1 (AYNEN): {D4A5_3}
D4c TUR 4 raporu (AYNEN):
{B1_TABAN}
{B1_EKSIK}
{B1_3}
BAŞ MİMAR NETLEŞTİRMESİ (bu tur): (1) 'Ne Oldu' kullanıcı dilinde: hangi hesap / alt hesap / cari, beklenen ve bulunan tutar (en çok ilk 3 fark); denetim adları ('Arşiv Kapanıştan Sonra 6 / 7 Sınıfı Sıfır' vb.) teknik ad olarak GÖRÜNMEZ — kısa kullanıcı adı. (2) 'Ne Yapmalı': canlı dosyada da Mutabakat Testi kırmızıysa o maddenin yol gösterdiği düzeltme + 'Mutabakat Testi'ni çalıştırın' adımı; canlı dosya yeşilse bu bir program hatasıdır — cümle bunu açıkça söyler (verileriniz değişmedi; Devir Raporu'nu destek ekibine iletin) — bu durumda destek tek çıkış olabilir, ama cümle nedenini söyler. (3) Neden / Nereye / güvence alanları DEVİR NEDEN DURDU kuralına göre; iç kod / İngilizce / undefined / NaN yok (testte denetlenir). (4) Değişmezlerin HESABI değişmez — yalnız ileti verisi.

## (g) S-KTAH-2 = A — DEVİRLİ DOSYADA HAREKETLİ CARİ SİLİNMEZ
KTA-HAZIR raporu §12 (AYNEN; 2. madde bu maddenin):
{H12}
BAŞ MİMAR NETLEŞTİRMESİ (bu tur): (1) ölçü: carinin devredilmiş yılda hareketi var mı (arşiv başvurusu / devir izi) — KTA-HAZIR'ın tür işaretini silme / kilit ölçüsüne BAĞLAMA (çıkmaz kilit cümlesi — KTA-HAZIR §21 (1), MK-4). (2) ret iletisi devrin cümlesiyle: carinin devredilmiş yılda (ör. 2026) kaydı var; hareketi olan cari silinmez; ne yapmalı = programda GERÇEKTEN var olan yol (devirsiz ret cümlesinin gösterdiği yolla aynı; programda olmayan bir eylem — ör. 'pasife al' yoksa — yazılmaz); nereye. (3) devirli = devirsiz: hareketsiz ve ilk hareketi K'den sonra olan cari aynı kuralla (devirsizdeki gibi) silinir / silinmez. (4) Silinenler'den geri yükleme davranışı değişmez.

## İşler (SIRA: 0 → (a) → (b) → (c) → (d) → (e) → (f) → (g), sonra kanıt; her madde ayrı commit'lerde; biri soruya takılırsa öbürüne geç; yetişmeyen madde raporda 'SONRAKİ DEVİR TURUNA')
0. İLK İŞ (koddan ÖNCE, commit; `{DEVAM}/kta2-tasarim.md`): (i) d81'i ve d79'u TABANINDA iki TZ yeniden üret (sayılar yukarıdaki tabloyla aynı mı — değilse DUR, nedenini yaz); kök nedeni koddan satırıyla doğrula (borç sırasının iade bağı ve S-KLDK-2 dalı; 4b-4'ün kart tarafındaki işaret okuması); (ii) (e)'nin dört düzen ölçümü; (iii) NASIL BOZULUR listesi — her madde için: sıra değiştir, sil + aynı adla yeniden aç, kilitli / kilitsiz, kilit sonradan konmuş / kaldırılmış / taşınmış, K'den önce / sonra / tam K günü, gece yarısı İstanbul ↔ UTC, v2.5.1'den gelen veri, Devri Geri Al / Devri Yenile'den sonra, devirli / devirsiz; (iv) DERS 59: her kalıcı kabul testi için 'hangi yanlış kod bu testi geçerdi?'.
1–7. Maddeler (a)…(g): kod değişen maddede ÖNCE küçük senaryoda tabanda BEKLENEN NEDENLE kırmızı test (iletisi okunur), sonra kod, sonra 100 bin veride ölçüm; ölçüm maddesinde ((e)) test tabanda YEŞİLSE bulgu yok — kalıcı test olarak kalır, dişi mutantla gösterilir.
8. KÂHİN KARŞILAŞTIRMASI (kâhin DEĞİŞMEZ): `npm run test:kahin-cari`, `npm run test:kahin-defter` ve muhasebe sürücüsü (`test/bagimsiz/muhasebe-surucu/kos.mjs`; iki TZ; TEST BÖLME) tabanda ve sende; değişen her satırın nedeni karar numarasıyla (d81 sınıfının değişen anahtarları S-K4B3-2 = B; d79 DEĞİŞMEZ); 'kâhinin sonraki bakımına girdi' listesi ayrı.
9. HIZ (ders 47, 52, 53 (a)): değişen HER yol 100 bin veride eski ↔ yeni — borç sırası (Cari Listesi, cari kartı, Açık Faturalar, Alacak Yaşlandırma; iadeli / kilitli veri), devir ön izlemesi / ön denetim (yeni KDV durdurması), Devri Yenile (yeni karşılaştırma), G1'in okuyucuları (Cari Mizanı, Cari Ekstre); "olay döngüsü en çok" ayrıca; ölçümden hemen önce `cat /proc/loadavg` — 1 dk yük 2'nin üstündeyse o ölçüm GEÇERSİZ; iki sıra (UTC'de eski önce, İstanbul'da yeni önce). BM-HIZ-D2 (kullanıcı: 'bu civarlardaysa düzeltme yapmayalım') — küçük artış raporlanır; belirgin kötüleşme birleşmez, nedeni + önerisi rapora.
10. MUTASYON: (a) S-KLDK-2 dalı yazım anı yerine yine güncel kilide bakarsa / işaret okunmazsa / satış ↔ alış karışırsa; (b) 'Mahsuptan Sonra Değişti' yerine yalnız mahsupsuz ay denetlenirse / önceki yıl da durdurursa; (c) eski kural dalı 'ikisi de içeride' sınıfını kaçırırsa; (d) karşılaştırma yalnız toplamı (cari başına değil) denetlerse; (e) S-KD3-1 = a dalı kaldırılırsa; (f) ileti teknik adı gösterirse; (g) devirli dosyada hareket sayımı arşivi okumazsa — testler yakalamalı (iki TZ; ayrı kopyada); yaşayan mutant = eksik test.
11. KOMŞULAR (ders 10, 58, 60): `git grep` taramasıyla — borç sırasını, iade işaretini, kilit geçmişini, ön denetimi, Yenile'yi, cari silmeyi, eski kural yardımcısını kullanan bütün testler; borç sırası para çekirdeği olduğundan BÜTÜN mutabakat ve güvenilirlik testleri ZORUNLU komşu (ders 60); şema kapısı ve geri yükleme testleri (göç yazarsan); beş kaynak tarayıcı. Parça listeleri kanıta.

## Kabul
Her madde: tabanda (AYRI seyrek kopya — `git worktree add --detach --no-checkout /dev/shm/kta2-eski {TABAN}` → `git -C /dev/shm/kta2-eski sparse-checkout set server client test tools docs/kilavuz .claude package.json package-lock.json` → `git -C /dev/shm/kta2-eski checkout` → `ln -s {ANA}/node_modules /dev/shm/kta2-eski/node_modules`; iş bitince `git worktree remove --force /dev/shm/kta2-eski`) BEKLENEN NEDENLE kırmızı, sende yeşil, iki TZ. DEVİRSİZ VE KİLİTSİZ DOSYA: hiçbir gözlenebilir sayı / ileti değişmez — Cari Listesi, cari kartı, Açık Faturalar, Alacak Yaşlandırma, Nakit Akışı, KDV Özeti, Mutabakat 100 bin veride eski ↔ yeni bayt bayt (zaman alanları hariç). İade kilit VARKEN yazılmış sınıflar (d79 dahil) DEĞİŞMEZ. DERS 59 TABLOSU raporda.
KESİNTİYE DAYANIKLILIK: her koşu parçası ≤ ~10–15 dk; her bitmiş parçanın ham çıktısı ve her kod adımı HEMEN commit edilip yedek dalına gönderilir; rapor taslağı adım adım; 'SÜREN KOŞU' satırı her uzun koşudan önce.

## DOSYA SINIRI
YAZAR: (a) / (e) `server/lib/obligation-queue.mjs` (YALNIZ iade bağının kilit dalı ve POS iadesi kolu — devir kolu KTA-IADE'nin), `server/lib/obligation-input.mjs` (YALNIZ iade işareti / yazım anı kilidi okuması), kilit tarihçesi okuyucusu (YALNIZ çağrı; yeni ortak yardımcı gerekiyorsa tek yerde, var olanların davranışı AYNEN); (b) / (f) `server/lib/devir/preflight.mjs` ve `server/lib/devir/iletiler.mjs` (YALNIZ yeni 'mahsuptan sonra değişmiş ay' durdurması ve iletisi + 'Devir Denetimi Tutmadı' girişinin alanları), devir denetiminin fark listesini üreten yer (`server/lib/devir/devir-worker.mjs` YALNIZ ileti verisi — değişmezlerin hesabı AYNEN); (d) `server/lib/devir/renew.mjs`; (g) `server/routes/accounts.mjs` (YALNIZ cari silme işlevi), `server/lib/account-movements.mjs` (YALNIZ hareket sayımı); (c) `server/lib/accounts.mjs`, `server/lib/account-lines.mjs`, `server/routes/plans.mjs` (YALNIZ Excel kartının eski kural dalı — KTA-X'in POS iz kolları ve KTA-POS'un yerleri HARİÇ); testler ve fikstürler (`test/**`; `test/bagimsiz/**` HARİÇ); yeni uçtan uca senaryo (`test/e2e/**`; ci.yml'ye EKLEME); göç YALNIZ gerekirse 68 (tabanda en büyük 63; 66 KTB'nin, 67 KTA-POS'un, 69 KTA-IADE'nin; birden fazla gerekirse KODLAMA, 'BAŞ MİMAR KARARI GEREKİYOR').
YAZILMAZ (yalnız OKU): KTB'nin yerleri — `server/routes/tax.mjs`, `client/assets/hof-tax.js`, `server/lib/permissions.mjs`, mahsupsuz ay iletisinin 'ne yapmalı' / 'nereye' alanı, `server/lib/integrity.mjs` (kilit anı cari denetimi KTB'nin, devir POS izi okuması KTA-POS'un), `server/app.mjs`; KTA-POS'un yerleri — `server/lib/devir/plan-reader.mjs`, `server/lib/devir/plan.mjs`, `server/routes/devir.mjs`, `server/lib/devir/apply.mjs`, `server/lib/devir/report.mjs`, `server/routes/ledger.mjs`, `server/lib/general-ledger.mjs`, `server/lib/bank/**`, `server/lib/insight/case-collections.mjs`, `server/lib/receivable-aging.mjs`, ön denetimin / iletilerin POS durdurmaları ve iletileri; KTA-IADE'nin yerleri — `server/routes/invoices.mjs` (iade işareti YAZIMI dahil — alış iadesine işaret gerekiyorsa yazım anı kilidi kilit tarihçesinden okunur; olmazsa DUR), `client/assets/hof-invoices.js`, `server/lib/devir/open-items.mjs`, `server/lib/devir/archives.mjs`, `server/lib/devir/archive-open.mjs`, borç sırasının devir kolu, `server/lib/einvoice/**`; `server/lib/devir/swap.mjs`, `server/lib/devir/undo.mjs`; `server/lib/ledger-opening.mjs`, `server/lib/ledger-rule-249/**`; `server/lib/financial-statements.mjs` (Bilanço — sonraki sürüm); `client/**` (devir ekranı D5'in — ekran gerekirse 'D5'E'); `test/bagimsiz/**`; `.github/**`, `package.json`, `tools/**`.
DOSYA SINIRI DIŞINDA KALIRSA KODLAMA: bir madde YAZILMAZ dosyalarından birine dokunmadan yapılamıyorsa DUR — 'BAŞ MİMAR KARARI GEREKİYOR' (neden, hangi satır, en küçük değişiklik önerisi + öneri yaması kanıta); öbür maddelere geç.
{kuru('kta2', ['ktapos', 'ktaiade'])}
{ortam('kta2')}

{kurallar('kta2', taban=TABAN)}

{rapor()}
ZORUNLU EK TABLOLAR: D81 TEK TABLOSU ((a): sınıf · TZ · kart toplam / kalan / ödenen · SKF2 açık · gecikmiş · bakiye · Açık Faturalar — taban · sen · 2.5.1; kart tarafı ↔ borç sırası aynı mı); KDV DURDURMA TABLOSU ((b): durum · beklenen · gelen · iki TZ; alış iadesi eşi; önceki yıl uyarısı); G1 TABLOSU ((c): dört sınıf × devirli / devirsiz × Cari Mizanı / Hesap 120 / ekstre satırı — 2.5.1 · taban · sen); YENİLE TABLOSU ((d): mutasyonlu / mutasyonsuz / POS izli × sonuç · ileti · sayılar); S-KC37-1 ÖLÇÜM TABLOSU ((e): düzen · TZ · Açık Faturalar · kalem · vade · F1 · gecikmiş · bakiye); SİLME TABLOSU ((g): devirli / devirsiz × hareket türü × yanıt · ileti); DEVİR NEDEN DURDU (yeni ve değişen ileti önce / sonra, AYNEN); DERS 59 TABLOSU; MUTANT TABLOSU; HIZ TABLOSU; KÂHİN / SÜRÜCÜ (taban ↔ sen, iki TZ); KOMŞU tablosu (parça listeleriyle; ders 60 satırları ayrıca); GÖÇ; KURU BİRLEŞİM sonucu; CI LİSTESİ; EKRAN GÖRÜNTÜLERİ (iletilerin göründüğü devir ekranı — yolları); EKRAN YÜRÜYÜŞÜ İÇİN (ana oturumun yürüyeceği adımlar + beklenen sayı / ileti); KILAVUZ önerisi; KULLANICIYA SORULMALI (numaralı); 'SONRAKİ DEVİR TURUNA'; D5'E; KÂHİN BAKIMINA GİRDİ.
"""

# =====================================================================================================================
KTAPOS = f"""Sen DestekOfis projesinde 2.5.2'nin DEVİR KOD TURU A'sının kalanı için KTA-POS kod ajanısın (DEVİR YERİ; eforun high). İŞİN: S-KTAX-1 = A — bankaya geçmemiş POS satışının KTA-X'te yeni yıla taşınmayan dört alt durumu (faturanın peşin tahsilatı olarak kartla alınmış POS; taksitlerinin bir kısmı bankaya geçmiş taksitli POS; kayıt tahsilatı; stok satışı) S-D4A11-2 = A'nın kuralıyla yeni yıla taşınır; veri onarımı isteyen uç durumlar (Banka Fişi'nden yazılmış POS satırı, Onarım Bekliyor, asıl işlemi bulunamayan, POS bakiyesi tutmazlığı) durdurmaya devam eder, iletileri DÜRÜST ('devri bekletin' yalnız beklemenin devri gerçekten açtığı yerde); Devir Raporu'nda yeni yıla taşınan bekleyen POS bölümü; KTA-X raporu §27'nin denenmemiş alt durumları kalıcı testle. AYNI ANDA üç ajan daha çalışıyor: KTB (KDV 'Sırayla Mahsup Et', Mutabakat'ta kilit anı denetimi, iki şirket), KTA-2 (borç sırasında iade / POS iadesi kuralları, yeni KDV durdurması, Devri Yenile, 'Devir Denetimi Tutmadı' iletisi, cari silme, G1) ve KTA-IADE (devirden sonra geçen yılın faturasına iade + devirli Açık Faturalar) — dosya sınırı aşağıda; onların yerlerine dokunma.

{hazirlik(taban=TABAN, taban_ne=TABAN_NE)} A tablosunda satırın 5. adım (aşağıda AYNEN); D'deki paketleme kararları aşağıda AYNEN.
3. Sonra oku (kendi ağacında): KTA-X raporu `{DEVAM}/kta-x-rapor.md` BAŞTAN SONA (bu işin tabanı; §0 NASIL BOZULUR, §2 değişen dosyalar, §4 X.3 tablosu, §6 S1 okuyucu tablosu, §10 ders 59, §15 hız — aşağıda AYNEN olanlar: §5, §7, §20, §24, §25, §26, §27); D4a TUR 14 görev metni `{DEVAM}/d4a14-istem.txt` (İş 1 X ve X GENİŞLETMESİ — kural, kabul, okuyucu listesi); KTA-X'in kalıcı testleri (`test/devir-kta-x-*.test.mjs`) ve e2e'si (`test/e2e/senaryo-kta-x-pos-devir-252.mjs`), v2.5.1 fikstürü (`test/fixtures/kta-x-v251/`).

{ORTAK_KARAR}

## Kararlar (AYNEN)
{S_D4A11_2}
{S_KTAX_1}
{KTAX_R}

## KTA-X RAPORUNDAN (AYNEN)
{X5}

{X7}

{X20}

{X24}

{X25}

{X26}

{X27}

## BAŞ MİMAR NETLEŞTİRMESİ (bu tur; kullanıcıya gösterilir)
(1) KURAL AYNEN (S-D4A11-2 = A + KTA-X'in X GENİŞLETMESİ): her alt durumda ≤ K iz satırı devir izi + POS rolü taşır, yeni yıl okuyucuları onu İZ sayar (tutar 0); yeni yıl açılışında POS alt hesabı BRÜT borç / 519 alacak + ≤ K'de yazılmış komisyonun ters satırı (ödeme kuruluşunda 0); çift sayım YOK; devirli = devirsiz (Ocak bankaya geçişi, 102 / 108 / 653, Banka › POS bekleyen net, cari bakiye, kart, Cari Ekstre, Alacak Yaşlandırma, Kasa tahsilat raporu, Mutabakat). (2) İZ İŞARETİNİN YERİ: KTA-X §20 (1) B'nin önerisi (iz işareti invoices / payments tarafına; okuyucular Açık Faturalar, kayıt tahsilatı raporu, Kasa tahsilat raporu) — ÖNCE göçsüz yol (var olan alanlar / devir başvuru tabloları); `server/routes/invoices.mjs` KTA-IADE'nin — fatura peşini için o dosyada değişiklik gerekiyorsa DUR ('BAŞ MİMAR KARARI GEREKİYOR' + öneri yaması), öbür alt durumlara geç. (3) KISMİ AKTARIM: taksitlerin ≤ K bankaya geçmiş kısmı eski yılda kalır, bekleyen taksitler brüt / komisyonlarıyla taşınır — taksit başına tablo (brüt, komisyon, valör) devirsizle aynı. (4) BEKLEYEN KÜME (BM-KTAX-R (4)): 'satış tarihi ≤ K ve kalemi bekleyen YA DA bankaya geçiş günü > K' seçimi — yeni yılda bankaya geçiş işlendikten sonra Devri Yenile / Geri Al → yeniden devir doğru kümeyi alır mı; iki kez taşıma YOK (Devri Yenile'nin kendisi KTA-2'nin işi — sen yalnız POS satırlarının yeniden devirde doğru seçildiğini test edersin). (5) DURDURMAYA DEVAM EDEN uç durumlar: her biri için ileti dört alanlı ve DÜRÜST — 'ne yapmalı' kullanıcının gerçekten yapabileceği adım (Banka › POS'ta onarım, Mutabakat Testi'nin POS maddesi, banka fişinin düzeltilmesi); beklemek devri açmıyorsa 'bekletin' YAZILMAZ; destek tek çıkışsa cümle nedenini söyler. KTA-X §27'nin 'SINAMASI YOK' satırlarının hepsi kalıcı testte (kayit-tahsilati, stok-satisi, kismi-aktarim, onarim, banka-fisi, kaynaksiz, 'bakiye tutmuyor'). (6) DEVİR RAPORU (KTA-X §24): yeni yıla taşınan bekleyen POS'lar ayrı bölüm — POS başına brüt / komisyon / net, valör; alt TOPLAM; ekran = PDF = Excel; yazım düzeni; ekran görüntüsü ve ders 57 stil denetimi (bölüm başlığı / tablo komşu bölümlerle aynı); yalnız bu bölüm (`client/assets/hof-devir.js`'te YALNIZ Devir Raporu'nun bu bölümü). (7) YENİ YILDA POS İADESİ (taşınmış bekleyen POS satışının iadesi): POS tarafı (108 / bekleyen / komisyon iadesi) devirli = devirsiz — senin; carinin hangi kalemi açılır (S-KC37-1 = B) KTA-2'nin — ölç, cari tarafında fark görürsen raporda 'BİRLEŞİK SINAMADA KOŞULACAK'. (8) Uç durum kapsamı S-KTAX-1 = A'daki dört türle sınırlı; yeni tür bulursan KODLAMA — 'KULLANICIYA SORULMALI' (para / defter kuralı — ders 43).

## İşler (SIRA: 0 → 1 fatura peşini → 2 kısmi aktarım → 3 kayıt tahsilatı → 4 stok satışı → 5 uç durum iletileri → 6 Devir Raporu bölümü → 7 POS iadesi ölçümü, sonra kanıt; her madde ayrı commit'lerde; biri soruya / DUR'a takılırsa öbürüne geç; yetişmeyen madde raporda 'SONRAKİ DEVİR TURUNA')
0. İLK İŞ (koddan ÖNCE, commit; `{DEVAM}/ktapos-tasarim.md`): dört alt durumun her biri için TABANINDA yeniden üretim (409 'pos-bekleyen-kismi' + neden; iki TZ, banka POS'u ve ödeme kuruluşu); her durumun ≤ K iz satırı hangi tabloda, iz işareti nereye, hangi okuyucular — S1 OKUYUCU TABLOSU biçiminde (okuyucu · satır · iz nasıl sayılacak · test); NASIL BOZULUR listesi (sıra değiştir, K'den önce / sonra / tam K günü valör, gece yarısı İstanbul ↔ UTC, iki devir seçeneği, Geri Al → yeniden devir, v2.5.1'den gelen veri, aynı faturada iki POS tahsilatı, kısmi iade, komisyon KDV'li); DERS 59: her kalıcı kabul testi için 'hangi yanlış kod bu testi geçerdi?'.
1–4. Alt durumlar: ÖNCE tabanda BEKLENEN NEDENLE kırmızı (409 'pos-bekleyen-kismi', iletisi okunur), sonra kod, sonra devirli = devirsiz kabulü (X.3 tablosu biçimi; iki TZ; banka POS'u ve ödeme kuruluşu; iki devir seçeneği); v2.5.1'in GERÇEK koduyla üretilmiş veride (`git worktree add --detach /dev/shm/ktapos-v251 v2.5.1`; o kodun API'sinden; KTA-X'in `test/fixtures/kta-x-v251/` düzeni) aynı kabul.
5–7. Yukarıdaki (5), (6), (7).
8. KÂHİN KARŞILAŞTIRMASI (kâhin DEĞİŞMEZ): `npm run test:kahin-cari`, `npm run test:kahin-defter` ve muhasebe sürücüsü (iki TZ; TEST BÖLME) tabanda ve sende; değişen her satırın nedeni karar numarasıyla; KTA-X §25'in dört kural cümlesinin yeni alt durumlara uzantısı 'kâhinin sonraki bakımına girdi' listesine.
9. HIZ (ders 47, 52, 53 (a)): 100 bin veride K'de HER türden bekleyen POS satışı varken eski ↔ yeni — devir ön izlemesi, kuru koşu, takaslı devir, devirli Mutabakat, devirli Ana Defter, Kasa tahsilat raporu, Devir Raporu; "olay döngüsü en çok" ayrıca; ölçümden hemen önce `cat /proc/loadavg` — 1 dk yük 2'nin üstündeyse o ölçüm GEÇERSİZ; iki sıra. BM-HIZ-D2 (kullanıcı: 'bu civarlardaysa düzeltme yapmayalım') — KTA-X'in kabul edilen artışları (devirli Mutabakat +%19, Ana Defter +%8) civarında kalırsa raporlanır; belirgin kötüleşme birleşmez.
10. MUTASYON: iz satırı iki kez sayılırsa; komisyon ters satırı unutulursa / iki kez yazılırsa; kısmi aktarımda bankaya geçmiş taksit de taşınırsa; peşin tahsilatın izi Açık Faturalar'da faturayı yeniden açarsa; uç durum durdurması kalkarsa; 'bekletin' cümlesi beklemenin devri açmadığı durumda çıkarsa — testler yakalamalı (iki TZ; ayrı kopyada); yaşayan mutant = eksik test.
11. KOMŞULAR (ders 10, 58, 60): `git grep` taramasıyla — POS'u, devir planını / uygulamasını, ön denetimi, Devir Raporu'nu, değişen okuyucuları kullanan bütün testler; defter yazdığından BÜTÜN mutabakat ve güvenilirlik testleri ZORUNLU komşu (ders 60); KTA-X'in bekçi testi (`pos.mjs` / `bank/repair.mjs` değişmedi); şema kapısı ve geri yükleme testleri (göç yazarsan); beş kaynak tarayıcı. Parça listeleri kanıta.

## Kabul
Her alt durum: tabanda (AYRI seyrek kopya — `git worktree add --detach --no-checkout /dev/shm/ktapos-eski {TABAN}` → `git -C /dev/shm/ktapos-eski sparse-checkout set server client test tools docs/kilavuz .claude package.json package-lock.json` → `git -C /dev/shm/ktapos-eski checkout` → `ln -s {ANA}/node_modules /dev/shm/ktapos-eski/node_modules`; iş bitince `git worktree remove --force /dev/shm/ktapos-eski`) BEKLENEN NEDENLE kırmızı, sende yeşil, iki TZ. DEVİRSİZ DOSYA: hiçbir gözlenebilir sayı / ileti değişmez (100 bin veride eski ↔ yeni bayt bayt — Banka › POS, Hesap Mizanı, Alt Hesap Mizanı, Kasa tahsilat raporu, Cari Listesi, Mutabakat; zaman alanları hariç). KTA-X'in 25 + 23 sınaması aynen yeşil. Devri Geri Al'dan sonra eski yıl dosyası AYNEN. DERS 59 TABLOSU raporda.
KESİNTİYE DAYANIKLILIK: her koşu parçası ≤ ~10–15 dk; her bitmiş parçanın ham çıktısı ve her kod adımı HEMEN commit edilip yedek dalına gönderilir; rapor taslağı adım adım; 'SÜREN KOŞU' satırı her uzun koşudan önce.

## DOSYA SINIRI
YAZAR: KTA-X'in POS devri dosyaları — `server/lib/devir/plan-reader.mjs`, `server/lib/devir/plan.mjs` (YALNIZ yeni yılın POS kısmı — iade kalemi KTA-IADE'nin), `server/lib/devir/preflight.mjs` ve `server/lib/devir/iletiler.mjs` (YALNIZ POS durdurmaları ve iletileri), `server/routes/devir.mjs` (YALNIZ POS reddi), `server/lib/devir/apply.mjs` (YALNIZ POS izi / açılış satırları), `server/lib/devir/report.mjs` (YALNIZ bekleyen POS bölümü), `server/routes/ledger.mjs` (YALNIZ devir POS bloğu), `server/lib/general-ledger.mjs` (YALNIZ grup kuralı), `server/lib/bank/pos-commission.mjs`, `server/lib/bank/accounts.mjs` (YALNIZ Alt Hesap Mizanı), `server/lib/integrity.mjs` (YALNIZ devir POS izi okuması — KTB'nin kilit anı denetimi HARİÇ), `server/lib/accounts.mjs` ve `server/lib/account-lines.mjs` (YALNIZ POS iz kolları — G1'in eski kural dalı KTA-2'nin), `server/routes/accounts.mjs` (YALNIZ liste / kart alacağının POS iz kısmı — silme işlevi KTA-2'nin), `server/lib/insight/case-collections.mjs`, `server/lib/receivable-aging.mjs` (YALNIZ POS iz okuması); kayıt tahsilatı / stok satışı OKUYUCULARI (tasarım notunda adıyla listelenen dosyalarda YALNIZ iz okuması); `client/assets/hof-devir.js` (YALNIZ Devir Raporu'nun bekleyen POS bölümü), `client/assets/hof-ui.css` (YALNIZ var olan sınıflar yetmezse — ders 57); testler ve fikstürler (`test/**`; `test/bagimsiz/**` HARİÇ); yeni uçtan uca senaryo (`test/e2e/**`; ci.yml'ye EKLEME); göç YALNIZ gerekirse 67 (tabanda en büyük 63; 66 KTB'nin, 68 KTA-2'nin, 69 KTA-IADE'nin; birden fazla gerekirse KODLAMA, 'BAŞ MİMAR KARARI GEREKİYOR').
YAZILMAZ (yalnız OKU): KTA-IADE'nin yerleri — `server/routes/invoices.mjs`, `client/assets/hof-invoices.js`, `server/lib/devir/open-items.mjs`, `server/lib/devir/archives.mjs`, `server/lib/devir/archive-open.mjs`, `server/lib/einvoice/**`; KTA-2'nin yerleri — `server/lib/obligation-queue.mjs`, `server/lib/obligation-input.mjs`, `server/lib/devir/renew.mjs`, `server/lib/devir/devir-worker.mjs`, `server/lib/account-movements.mjs`, ön denetimin yeni KDV durdurması ve 'Devir Denetimi Tutmadı' iletisi; KTB'nin yerleri — `server/routes/tax.mjs`, `client/assets/hof-tax.js`, `server/lib/permissions.mjs`, mahsupsuz ay iletisi, `server/app.mjs`; `server/lib/bank/pos.mjs`, `server/lib/bank/repair.mjs` (bekçi testi); `server/lib/devir/swap.mjs`, `server/lib/devir/undo.mjs`; `server/lib/ledger-opening.mjs`, `server/lib/ledger-rule-249/**`; `server/lib/financial-statements.mjs`; `client/**` (hof-devir.js'in Devir Raporu POS bölümü ve hof-ui.css HARİÇ); `test/bagimsiz/**`; `.github/**`, `package.json`, `tools/**`.
DOSYA SINIRI DIŞINDA KALIRSA KODLAMA: bir madde YAZILMAZ dosyalarından birine dokunmadan yapılamıyorsa DUR — 'BAŞ MİMAR KARARI GEREKİYOR' (neden, hangi satır, en küçük değişiklik önerisi + öneri yaması kanıta); öbür maddelere geç.
{kuru('ktapos', ['kta2', 'ktaiade'])}
{ortam('ktapos')}

{kurallar('ktapos', taban=TABAN)}

{rapor()}
ZORUNLU EK TABLOLAR: ALT DURUM TABLOSU (X.3 biçimi: alt durum · devirsiz · devirli · iki TZ; banka POS'u ve ödeme kuruluşu; iki devir seçeneği; v2.5.1 verisi satırı); S1 OKUYUCU TABLOSU (yeni / değişen okuyucular); KISMİ AKTARIM TAKSİT TABLOSU; DURDURMA TABLOSU (kalan neden · ileti AYNEN · beklemek devri açar mı · test); DEVİR NEDEN DURDU (değişen / kalkan iletiler önce / sonra, AYNEN); DEVİR RAPORU TABLOSU (ekran = PDF = Excel; alt TOPLAM); POS İADESİ TABLOSU ((7)); DERS 59 TABLOSU; MUTANT TABLOSU; HIZ TABLOSU; KÂHİN / SÜRÜCÜ (taban ↔ sen, iki TZ); KOMŞU tablosu (parça listeleriyle; ders 60 satırları ayrıca); GÖÇ; KURU BİRLEŞİM sonucu; CI LİSTESİ; EKRAN GÖRÜNTÜLERİ (yolları + stil denetimi sonucu); EKRAN YÜRÜYÜŞÜ İÇİN (ana oturumun yürüyeceği adımlar + beklenen sayı / ileti); KILAVUZ önerisi (KTA-X §26'nın son cümlesinin yeni hâli); KULLANICIYA SORULMALI (numaralı); 'SONRAKİ DEVİR TURUNA'; 'BİRLEŞİK SINAMADA KOŞULACAK'; KÂHİN BAKIMINA GİRDİ.
"""

# =====================================================================================================================
KTAIADE = f"""Sen DestekOfis projesinde 2.5.2'nin DEVİR KOD TURU A'sının kalanı için KTA-IADE kod ajanısın (DEVİR YERİ; eforun high). İŞİN ÜÇ MADDE: (a) S-KTAH-1 = A — devirli Açık Faturalar'da devredilmiş yılın kalemi, aynı carinin yeni yıldaki karşı yönlü açık faturasıyla (Mahsup Et yapılmadan) DÜŞMEZ (devirli = devirsiz; belge bazında kapama); (b) S-DKD2-3 = A — devirden SONRA geçen yılın faturasına iade (DEVIR-PLANI G13 (1) / G14 'G13 yanıtları (1)'); bugün iade hiç girilemiyor — en büyük ve kullanıcıyı en çok etkileyen madde; (c) D4a TUR 14 İş 3 — devirli dosyada K'de açık iade belgesi Açık Faturalar'da (yön doğru). AYNI ANDA üç ajan daha çalışıyor: KTB (KDV 'Sırayla Mahsup Et', Mutabakat'ta kilit anı denetimi, iki şirket), KTA-2 (borç sırasında iade bağının kilit kuralı ve POS iadesi, yeni KDV durdurması, Devri Yenile, 'Devir Denetimi Tutmadı' iletisi, cari silme, G1) ve KTA-POS (bankaya geçmemiş POS'un kalan dört alt durumu) — dosya sınırı aşağıda; onların yerlerine dokunma.

{hazirlik(taban=TABAN, taban_ne=TABAN_NE)} A tablosunda satırın 5. adım (aşağıda AYNEN); D'deki paketleme kararları aşağıda AYNEN.
3. Sonra oku (kendi ağacında): `docs/devir/DEVIR-PLANI.md` G13 ve G14 (iade — aşağıda AYNEN) ile arşiv / açık kalem bölümleri; KTA-HAZIR raporu `{DEVAM}/kta-hazir-rapor.md` (§12-1 — aşağıda AYNEN; §5 İş 9 fark tablosu: Mahsup Et'in devir kalemi); D4a TUR 14 görev metni `{DEVAM}/d4a14-istem.txt` (İş 3 — aşağıda AYNEN) ve raporu `{DEVAM}/d4a14-rapor.md` (§6 — aşağıda AYNEN); KİLİT 4b-4 raporu `{DEVAM}/kilit4b4-rapor.md` (kilitten sonra yazılan iadenin kart kuralı ve işareti); D4c TUR 3 raporu (`{DEVAM}/d4c3-rapor.md`, BİLİNEN SINIRLAR'daki iade cümleleri). YENİDEN ÜRETİM BETİĞİ (ana oturumun; okunur, kopyalanıp uyarlanabilir — yerinde DEĞİŞTİRME): DALGA 2 dar kontrolünün B3'ü `{DK2}/h-iade.mjs`.

{ORTAK_KARAR}

## Kararlar (AYNEN)
{S_KTAH_1}
{S_DKD2_3}
{S_KLDK_2}
{S_K4B3_2}
{S_K4B4_1}
{DKD2}
{KTAH_R}
DEVIR-PLANI G13 (AYNEN): {G13_1}
DEVIR-PLANI G14 'G13 yanıtları' (AYNEN): {G14_1}

## (a) S-KTAH-1 = A — DEVİRLİ AÇIK FATURALAR BELGE BAZINDA
KTA-HAZIR raporu §12 (AYNEN; 1. madde bu maddenin):
{H12}
KTA-HAZIR raporu §14 (AYNEN): {H14}
BAŞ MİMAR NETLEŞTİRMESİ (bu tur): (1) KURAL: karşı yönlü iki belge birbirini yalnız Mahsup Et ile kapatır — devirli Açık Alacak 1.200 / Açık Borç 600 (devirsizle aynı); devir kaleminin Kalan'ı = kalem − ona BAĞLI tahsilat / iade / Mahsup Et. (2) YER: devir açık kalem okuyucusu (`server/lib/devir/open-items.mjs`); kalem Kalan'ını fatura durum görünümünün NET hâlinden değil, devirsiz faturanın kullandığı belge bazlı durumdan oku — ikinci formül YOK; `server/routes/invoices.mjs`'in ortak durum işlevini değiştirmen gerekiyorsa önce öbür okuyucularını `git grep` ile listele, davranışları değişmeyecekse değiştir, değişecekse DUR. (3) DEĞİŞMEZ: cari bakiyesi, defter, Alacak Yaşlandırma özeti, devirsiz dosyanın HER sayısı. (4) KTA-HAZIR'ın İş 9 testinde devirli Açık Alacak eşitlikten çıkarılmıştı — bu turda eşitliğe GERİ al (devirli = devirsiz).

## (b) S-DKD2-3 = A — DEVİRDEN SONRA GEÇEN YILIN FATURASINA İADE
BAŞ MİMAR NETLEŞTİRMESİ (bu tur; kullanıcıya gösterilir): (1) PLAN AYNEN (G14 (1)): arşivdeki faturaya SALT OKUNUR başvuru (yıl, belge no, tarih, kalemler); iade yeni yılda 610 / 191 ↔ cari (alıştan iadenin eşi ters yönde — 153 / 391 ↔ 320); açık kalem varsa ÖNCE onu kapatır; KDV iade ayında; stok yeni yıla girer; e-Belge'de asıl belgeye başvuru. (2) DEĞİŞMEZ (kâhinin yerini tutan eş dosya): devirli dosyadaki iade = AYNI iadenin devirsiz ve K'de KİLİTLİ eş dosyadaki sonucu — cari bakiye, açık kalemler (Açık Faturalar, kalem listesi), gecikmiş, kart (toplam / kalan / ödenen), Alacak Yaşlandırma, KDV Özeti (iade ayı), stok miktarı / değeri, Hesap Mizanı (610 / 191 / 120; ters yönde 153 / 391 / 320), Cari Mizanı, Mutabakat — iki TZ. Devirsiz kilitli eşte S-KS35-2 = A (kilitten sonra yazılan iade kartı küçültmez) ve S-KLDK-2 = A (iade kilitten sonra bağlanan tahsilat gibi) zaten uygulanıyor; devirli dosyada iade K kilidi VARKEN yazıldığından aynı kurallar — devirli sonuç farklıysa hata senindir. (3) S-DKD2-3'ün örneği (01.12.2026 taksitli fatura 3 × 300, Aralık tahsilatı 300; 04.01.2027'de 1 adet iade): devirsiz 150 / Alacak Yaşlandırma 300 → senin kodunla devirli = devirsiz (bugün 450 / 600 — iade girilemiyor). (4) RET: arşivde de bulunamayan fatura için dört alanlı açık Türkçe ileti ('Fatura bulunamadı.' tek başına KALMAZ); K ya da öncesi tarihli iade → kilit reddi (devirsizdeki cümle); kalanı aşan iade → devirsizdeki ret (arşivde ve yeni yılda yazılmış iadeler birlikte sayılır; aynı faturaya iki iade). (5) İADE PENCERESİ: asıl fatura seçicisi carinin arşiv faturalarını AYRI grupta sunar (ör. '2026 (Devredilmiş Yıl)' — yazım düzeni), salt okunur, kalemler arşivden; iade edilebilir miktar = arşivdeki miktar − yazılmış iadeler; ekran görüntüsü + ders 57 stil denetimi; insan hızı + klavye e2e (ders 12). (6) E-BELGE: iade e-Fatura / e-Arşiv ise asıl belge başvurusu (belge no, tarih) arşivden; numaralama, gönderim, imza AYNEN; YALNIZ sahte servisle (gerçek EDM YOK — ders 30). (7) DEVRİ GERİ AL / DEVRİ YENİLE: yeni yılda yazılmış iade Geri Al'da yeni yılla birlikte gider (eski yıl dosyası AYNEN); Yenile'de iade ve arşiv başvurusu korunur — Devri Yenile'nin kodu KTA-2'nin (`renew.mjs` YAZILMAZ): iade için orada değişiklik gerekiyorsa DUR ('BİRLEŞİK SINAMADA KOŞULACAK' betiği + öneri). (8) v2.5.1'in GERÇEK koduyla üretilmiş veride (fatura 2.5.1'de, devir 2.5.2'de, iade yeni yılda) aynı kabul (`git worktree add --detach /dev/shm/ktaiade-v251 v2.5.1`). (9) Borç sırasında iade bağının kilit dalı KTA-2'nin (yazım anı ölçüsü değişiyor — d81); sen yalnız devir kolunu (devir kalemine bağlanan iade) gerekirse değiştirirsin; iki tarafın birlikte doğruluğu 7. adımın birleşik sınamasında — raporda 'BİRLEŞİK SINAMADA KOŞULACAK' (devirli iade × iade kilit varken yazılmış).

## (c) D4a TUR 14 İŞ 3 — DEVİRLİ DOSYADA AÇIK İADE BELGESİ
D4a TUR 14 İş 3 (AYNEN):
{IS3}
D4a TUR 14 raporu §6 (AYNEN):
{R6}
BAŞ MİMAR NETLEŞTİRMESİ (bu tur): (1) iade kalemi devir planında belge numarası + türüyle ('Devir: <belge no> Alıştan İade (<tarih>)'); satıştan iade için ayrı kalem — YALNIZ gösterim satırı: cari bakiye, gecikmiş, defter, Alacak Yaşlandırma özeti DEĞİŞMEZ (değişiyorsa KODLAMA → 'KULLANICIYA SORULMALI', ders 43). (2) Açık Faturalar'da 'Alacak (Alıştan İade)' / 'Borç (Satıştan İade)', Kalan = kalem − bağlı geri ödemeler; yön testi (ders 59: tutarı aynı, yönü ters veri). (3) Fatura Tutarı: arşivdeki özgün tutar okunabiliyorsa devirsizle aynı; okunamıyorsa raporun BİLİNEN SINIR cümlesi AYNEN. (4) D4c TUR 3'ün BİLİNEN SINIRLAR'ındaki iki cümle düzeltilmiş hâliyle rapora.

## İşler (SIRA: 0 → (a) → (b) → (c), sonra kanıt; her madde ayrı commit'lerde; biri soruya / DUR'a takılırsa öbürüne geç; (a) küçük tutulur — (b) yetişmeli; yetişmeyen madde raporda 'SONRAKİ DEVİR TURUNA')
0. İLK İŞ (koddan ÖNCE, commit; `{DEVAM}/ktaiade-tasarim.md`): (i) üç maddeyi TABANINDA iki TZ yeniden üret (S-KTAH-1 örneği; S-DKD2-3 örneği — 404 'Fatura bulunamadı.'; İş 3 tablosu) — sayılar karar metinleriyle aynı mı, değilse DUR, nedenini yaz; (ii) arşiv: arşiv dosyası nerede, nasıl salt okunur açılır, fatura / kalem / iade nasıl okunur, büyük arşivde hız (100 bin); (iii) iade yolunun bugünkü akışı (asıl fatura arama, iade edilebilir miktar, defter / KDV / stok / e-Belge yazımı) ve arşiv faturasının hangi adımda nasıl gireceği; (iv) NASIL BOZULUR listesi — sıra değiştir (iade → tahsilat / tahsilat → iade), sil + aynı adla yeniden aç, aynı faturaya iki iade, kalanı aşan iade, kısmi iade, taksitli fatura, kartlı (Mevcut Borç) fatura, K'den önce / sonra / tam K günü, gece yarısı İstanbul ↔ UTC, iki şirket, Devri Geri Al / Devri Yenile'den sonra, v2.5.1'den gelen veri, iki devir seçeneği, e-Fatura / e-Arşiv / kâğıt; (v) DERS 59: her kalıcı kabul testi için 'hangi yanlış kod bu testi geçerdi?'.
1–3. Maddeler (a), (b), (c): ÖNCE küçük senaryoda tabanda BEKLENEN NEDENLE kırmızı test (iletisi okunur), sonra kod, sonra 100 bin veride ölçüm.
4. KÂHİN KARŞILAŞTIRMASI (kâhin DEĞİŞMEZ): `npm run test:kahin-cari`, `npm run test:kahin-defter` ve muhasebe sürücüsü (iki TZ; TEST BÖLME) tabanda ve sende; değişen her satırın nedeni karar numarasıyla; 'kâhinin sonraki bakımına girdi' listesi ayrı (S-DKD2-3 = A ve S-KTAH-1 = A'nın kural cümleleri).
5. HIZ (ders 47, 52, 53 (a)): değişen HER yol 100 bin veride eski ↔ yeni — devirli / devirsiz Açık Faturalar, Alacak Yaşlandırma, iade penceresinin asıl fatura listesi (arşiv faturaları dahil), iade yazımı, devir ön izlemesi ((c) planı değiştiriyorsa); "olay döngüsü en çok" ayrıca; ölçümden hemen önce `cat /proc/loadavg` — 1 dk yük 2'nin üstündeyse o ölçüm GEÇERSİZ; iki sıra. BM-HIZ-D2 — küçük artış raporlanır; belirgin kötüleşme birleşmez.
6. MUTASYON: (a) kalem Kalan'ı yine net görünümden okunursa; (b) iade devirli dosyada açık kalemi kapatmazsa / iki kez kapatırsa / KDV'yi asıl faturanın ayına yazarsa / stok eski yıla yazılırsa / kalanı aşan iade kabul edilirse / kilit kuralı (S-KS35-2) uygulanmazsa; (c) iade kalemi yönü ters gösterilirse — testler yakalamalı (iki TZ; ayrı kopyada); yaşayan mutant = eksik test.
7. KOMŞULAR (ders 10, 58, 60): `git grep` taramasıyla — fatura / iade yolunu, açık kalem okuyucusunu, devir planını, arşivi, e-Belge başvurusunu kullanan bütün testler; fatura / iade defter yazdığından BÜTÜN mutabakat ve güvenilirlik testleri ZORUNLU komşu (ders 60); şema kapısı ve geri yükleme testleri (göç yazarsan); beş kaynak tarayıcı; e-Belge testleri yalnız sahte servisle. Parça listeleri kanıta.

## Kabul
Her madde: tabanda (AYRI seyrek kopya — `git worktree add --detach --no-checkout /dev/shm/ktaiade-eski {TABAN}` → `git -C /dev/shm/ktaiade-eski sparse-checkout set server client test tools docs/kilavuz .claude package.json package-lock.json` → `git -C /dev/shm/ktaiade-eski checkout` → `ln -s {ANA}/node_modules /dev/shm/ktaiade-eski/node_modules`; iş bitince `git worktree remove --force /dev/shm/ktaiade-eski`) BEKLENEN NEDENLE kırmızı, sende yeşil, iki TZ. DEVİRSİZ DOSYA: hiçbir gözlenebilir sayı / ileti değişmez — fatura / iade yazımı, Açık Faturalar, Alacak Yaşlandırma, cari kartı, KDV Özeti, stok, Mutabakat 100 bin veride eski ↔ yeni bayt bayt (zaman alanları hariç); devirsiz iade penceresi aynı. Arşiv dosyası iadeden sonra bayt bayt AYNI (salt okunur — dosya özeti önce / sonra). DERS 59 TABLOSU raporda.
KESİNTİYE DAYANIKLILIK: her koşu parçası ≤ ~10–15 dk; her bitmiş parçanın ham çıktısı ve her kod adımı HEMEN commit edilip yedek dalına gönderilir; rapor taslağı adım adım; 'SÜREN KOŞU' satırı her uzun koşudan önce.

## DOSYA SINIRI
YAZAR: (b) `server/routes/invoices.mjs` (YALNIZ iade dalı — asıl fatura arama (canlı + arşiv), iade edilebilir miktar, iade yazımı, ret iletisi; (a) için ortak durum işlevi yalnız (a)(2)'deki koşulla), `client/assets/hof-invoices.js` (YALNIZ iade penceresinin asıl fatura seçicisi ve kalemleri), `client/assets/hof-ui.css` (YALNIZ var olan sınıflar yetmezse — ders 57), arşive salt okunur başvuru (`server/lib/devir/archive-open.mjs` / `server/lib/devir/archives.mjs`'te YENİ işlev ya da `server/lib/devir/` altında yeni dosya — var olan arşiv işlevlerinin davranışı AYNEN), `server/lib/einvoice/**` (YALNIZ iade belgesinin asıl belge başvuru alanları); (a) / (c) `server/lib/devir/open-items.mjs`, `server/lib/devir/plan.mjs` (YALNIZ iade kalemi — POS kısmı KTA-POS'un); gerekirse `server/lib/obligation-queue.mjs` (YALNIZ devir kolu — iade bağının kilit dalı ve POS iadesi kolu KTA-2'nin); testler ve fikstürler (`test/**`; `test/bagimsiz/**` HARİÇ); yeni uçtan uca senaryo (`test/e2e/**`; ci.yml'ye EKLEME); göç YALNIZ gerekirse 69 (tabanda en büyük 63; 66 KTB'nin, 67 KTA-POS'un, 68 KTA-2'nin; birden fazla gerekirse KODLAMA, 'BAŞ MİMAR KARARI GEREKİYOR').
YAZILMAZ (yalnız OKU): KTA-2'nin yerleri — `server/lib/obligation-input.mjs`, borç sırasının iade kilit dalı ve POS iadesi kolu, `server/lib/devir/renew.mjs`, `server/lib/devir/devir-worker.mjs`, `server/lib/account-movements.mjs`, `server/routes/accounts.mjs`, `server/routes/plans.mjs`, `server/lib/accounts.mjs`, `server/lib/account-lines.mjs`; KTA-POS'un yerleri — `server/lib/devir/plan-reader.mjs`, `server/routes/devir.mjs`, `server/lib/devir/report.mjs`, `server/routes/ledger.mjs`, `server/lib/general-ledger.mjs`, `server/lib/bank/**`, `server/lib/insight/case-collections.mjs`, `server/lib/receivable-aging.mjs`, `client/assets/hof-devir.js`; KTB'nin yerleri — `server/routes/tax.mjs`, `client/assets/hof-tax.js`, `server/lib/permissions.mjs`, `server/lib/integrity.mjs`, `server/app.mjs`; devir uygulama / takas — `server/lib/devir/apply.mjs`, `server/lib/devir/swap.mjs`, `server/lib/devir/undo.mjs` (BM-KTA2-PAKET (4)); `server/lib/devir/preflight.mjs` ve `server/lib/devir/iletiler.mjs` (devir ön denetimi — iade için yeni durdurma gerekiyorsa DUR); `server/lib/ledger-opening.mjs`, `server/lib/ledger-rule-249/**` (iade normal fatura kuralıyla deftere yazılır — kural değişikliği gerekiyorsa DUR); `server/lib/financial-statements.mjs`; `client/**` (hof-invoices.js / hof-ui.css HARİÇ); `test/bagimsiz/**`; `.github/**`, `package.json`, `tools/**`.
DOSYA SINIRI DIŞINDA KALIRSA KODLAMA: bir madde YAZILMAZ dosyalarından birine dokunmadan yapılamıyorsa DUR — 'BAŞ MİMAR KARARI GEREKİYOR' (neden, hangi satır, en küçük değişiklik önerisi + öneri yaması kanıta); öbür maddelere geç.
{kuru('ktaiade', ['kta2', 'ktapos'])}
{ortam('ktaiade')}

{kurallar('ktaiade', taban=TABAN)}

{rapor()}
ZORUNLU EK TABLOLAR: AÇIK FATURALAR TABLOSU ((a) ve (c): durum · devirsiz · devirli taban · devirli sen · iki TZ; Açık Alacak / Açık Borç / Kalan / Fatura Tutarı / yön); İADE TABLOSU ((b): durum · devirsiz kilitli eş · devirli · iki TZ — bakiye, açık kalem, gecikmiş, kart, Alacak Yaşlandırma, KDV Özeti, stok, 610 / 191 / 120 (ters yönde 153 / 391 / 320), Cari Mizanı, Mutabakat; v2.5.1 verisi satırı; Geri Al / Yenile satırları); RET İLETİLERİ TABLOSU (durum · ileti AYNEN); E-BELGE TABLOSU (sahte servis; asıl belge başvurusu); ARŞİV BÜTÜNLÜĞÜ (dosya özeti önce / sonra); DEVİR NEDEN DURDU (yeni / değişen ileti varsa önce / sonra, AYNEN); DERS 59 TABLOSU; MUTANT TABLOSU; HIZ TABLOSU; KÂHİN / SÜRÜCÜ (taban ↔ sen, iki TZ); KOMŞU tablosu (parça listeleriyle; ders 60 satırları ayrıca); GÖÇ; KURU BİRLEŞİM sonucu; CI LİSTESİ; EKRAN GÖRÜNTÜLERİ (iade penceresi — yolları + stil denetimi sonucu); EKRAN YÜRÜYÜŞÜ İÇİN (ana oturumun yürüyeceği adımlar + beklenen sayı / ileti); KILAVUZ önerisi (geçen yılın faturasına iade için kısa 'nasıl yapılır'); KULLANICIYA SORULMALI (numaralı); 'SONRAKİ DEVİR TURUNA'; 'BİRLEŞİK SINAMADA KOŞULACAK'; KÂHİN BAKIMINA GİRDİ.
"""

if __name__ == '__main__':
    for ad, metin in (('kta2', KTA2), ('ktapos', KTAPOS), ('ktaiade', KTAIADE)):
        assert '[doldurulacak]' not in metin
        yol = ANA + '/' + DEVAM + f'/{ad}-istem.txt'
        open(yol, 'w', encoding='utf-8').write(metin)
        print('yazıldı', yol, len(metin), 'satır', metin.count('\n') + 1, 'taban', UC)
