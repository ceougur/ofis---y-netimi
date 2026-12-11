#!/usr/bin/env python3
# 2.5.2 DEVİR KOD TURU B (KTB; SÜRDÜRME PLANI 6. adım): S-LIMIT-3'te sonraki sürüme bırakılıp kullanıcının 05.12.2026 18:53 UTC kararıyla 2.5.2'ye DÖNEN dört iş.
# Kullanıcı AYNEN: "limit açılınca devir zincirinde 2. sürüme bıraktığımız işlerle beraber yapalım. sen iş listesini düzenle şimdi".
# Maddeler ve kararlar görev metinlerinden / iş listesinden AYNEN çekilir (elle yazılmaz).
# Ana oturum. Çalıştır: python3 -I docs/devir/2.5.2-DEVAM/ktb-uret.py
import subprocess
ANA = '/home/user/ofis---y-netimi'
exec(open(ANA + '/docs/devir/2.5.2-DEVAM/ortak.py', encoding='utf-8').read())  # SP, DEVAM, hazirlik, kurallar, rapor, KURALLAR_KULLANICI


def _git(*a):
    r = subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True)
    assert r.returncode == 0, ('git', a, r.stderr)
    return r.stdout


def oku(yol):
    return open(ANA + '/' + yol, encoding='utf-8').read()


IS = oku('docs/2.5.2-IS-LISTESI.md')
CLAUDE = oku('CLAUDE.md')
I4C4 = oku(DEVAM + '/d4c4-istem.txt')
I4A14 = oku(DEVAM + '/d4a14-istem.txt')
I4A11 = oku(DEVAM + '/d4a11-istem.txt')
R4A11 = oku(DEVAM + '/d4a11-rapor.md')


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


TABAN = 't252-ktb-taban'  # 10.12.2026: çalışma dalının ucu (D BM-KTB-0); önceki t252-d2-birlesim = c5579a16e
UC = _git('rev-parse', '--short=9', TABAN + '^{commit}').strip()
assert UC == 'a95d08a5f', UC

ADIM6 = tek('6. DEVİR KOD TURU B', IS)
LIMIT_NOTU = tek('LİMİT NOTU (baş mimar): 6 ile', IS)
S_D4A8_2 = tek('- S-D4A8-2 (SORULACAK', IS)
S_D4A11_1 = tek('- S-D4A11-1 (SORULACAK', IS)
NEDEN = tek('- DEVİR NEDEN DURDU — 2.5.1 ve 2.5.2', CLAUDE)
SURDURME = [l for l in CLAUDE.split('\n') if 'SÜRDÜRME PLANI (05.12 18:53 UTC' in l]
assert len(SURDURME) == 1
_s = SURDURME[0]
SURDURME = _s[_s.index('SÜRDÜRME PLANI (05.12 18:53 UTC'):_s.index("'devam'da önce okunur)") + len("'devam'da önce okunur)")]

IS_A = tek("8. 'SIRAYLA MAHSUP ET' DÜĞMESİ", I4C4)          # D4c TUR 4 İş 8
IS_A_TANIM = tek("3. 'SIRAYLA MAHSUP ET' DÜĞMESİ", I4A11)   # D4a TUR 11 İş 3 (tanım + BAŞ MİMAR KARARI + KABUL)
IS_A_MUT = tek('8. MUTASYON:', I4A11)
IS_B = tek('7. MUTABAKAT — KİLİT ANINDAKİ', I4A14)          # D4a TUR 14 İş 7
O1 = bolum('## O1 — MUTABAKAT DEĞERLENDİRMESİ', I4A14, 'D4a TUR 13 RAPORU — BAŞ MİMAR KARARI GEREKİYOR')
IS_C = tek('10. O2 İKİ ŞİRKET', I4C4)                       # D4c TUR 4 İş 10
D4C4_DOGR = bolum('## DOĞRULANMADI', I4C4, 'D4c TUR 3 RAPORU')
IS_D = tek("8. TUR 11'İN İKİ DOĞRULANMAMIŞ KABULÜ", I4A14)  # D4a TUR 14 İş 8
R11_16 = bolum('## 16. DOĞRULANMADI / DENENMEYEN / BİLİNEN SINIRLAR', R4A11, '## 17.')

KTB = f"""Sen DestekOfis projesinde 2.5.2'nin DEVİR KOD TURU B kod ajanısın (KTB; DEVİR YERİ — kullanıcı 02.12.2026: "devir işine hep bir ajan çalışacak şekilde yapalım"; eforun high). İŞİN DÖRT MADDE: (a) KDV Mahsup Fişi'nde 'Sırayla Mahsup Et' düğmesi, (b) Mutabakat'ta kilit anındaki cari hesapları denetimi, (c) iki şirketli dosyada devir + Şirket Verisini Sıfırla sınaması, (d) TUR 11'in iki doğrulanmamış kabulü. Bunlar 05.12'de limit yüzünden sonraki sürüme bırakılmış, kullanıcı aynı gün 2.5.2'ye geri almıştı. AYNI ANDA iki ajan daha çalışıyor (KTA-X: bankaya geçmemiş POS satışının devri; kâhin bakımı); KTA-HAZIR (Mahsup Et'te devir kalemi + devirde cari türü) ve CI kararlılık ajanı bitti, işleri birleşimi bekliyor — dosya sınırı aşağıda; onların yerlerine dokunma.

{hazirlik(taban=TABAN, taban_ne=f"{UC} — çalışma dalının ucu: DALGA 2 birleşimi + d4a11 e2e ölçüm düzeltmesi cb6d07bb8 + belge (ürün kodu — server / client — KTA-X / KTA-HAZIR'ın tabanı t252-d2b ile aynı)")} A tablosunda satırın 6. adım (aşağıda AYNEN); D'de BM-KTB-0 satırını oku.
3. Sonra oku (kendi ağacında): D4a TUR 11 görev metni `{DEVAM}/d4a11-istem.txt` (İş 3 — aşağıda AYNEN — ve 'Kabul' bölümü) ve raporu `{DEVAM}/d4a11-rapor.md` (§16 aşağıda AYNEN; İş 1 / B4 ve Nakit Akış bölümleri); D4c TUR 4 görev metni `{DEVAM}/d4c4-istem.txt` (İş 8 ve İş 10 aşağıda AYNEN; F TABLOSU ve DOSYA SINIRI'nın tax.mjs / hof-tax.js satırları) ve raporu `{DEVAM}/d4c4-rapor.md` (§10 F TABLOSU, §13 KDV TABLOSU, §24 DEVİR NEDEN DURDU, §28); D4a TUR 14 görev metni `{DEVAM}/d4a14-istem.txt` (İş 7 / İş 8 ve O1 değerlendirmesi aşağıda AYNEN) ve raporu `{DEVAM}/d4a14-rapor.md` (§10, §12 'İŞ 7 YANLIŞ ALARM ÖLÇÜMÜ — YAPILMADI'); D4c TUR 2 tasarımı `{DEVAM}/d4c2-tasarim.md` §A (a3 — Sıfırla → Geri Al) ve raporu `{DEVAM}/d4c2-rapor.md` (Sıfırla → Geri Al satırları); D4a TUR 13'ün O1 kalıcı testi `test/devir-d4a13-o1.test.mjs`.

## SATIRIN (iş listesi A, AYNEN)
{ADIM6}
{LIMIT_NOTU}
KULLANICI KARARI (CLAUDE.md, AYNEN): {SURDURME}

{KURALLAR_KULLANICI}

## Kararlar (AYNEN)
{S_D4A8_2}
{S_D4A11_1}
{NEDEN}

## (a) 'SIRAYLA MAHSUP ET' DÜĞMESİ
D4c TUR 4 İş 8 (AYNEN):
{IS_A}
D4a TUR 11 İş 3 — tanım, BAŞ MİMAR KARARI ve KABUL (AYNEN; 'devredilen yıl'ın tanımı artık yukarıdaki S-D4A11-1 = A):
{IS_A_TANIM}
MUTASYON (D4a TUR 11 İş 8'den, bu maddeye ait kısmı geçerli — AYNEN): {IS_A_MUT}
BAŞ MİMAR NETLEŞTİRMESİ (bu tur; kullanıcıya gösterilir): (1) tek ay mahsubunun bugünkü işlevi AYNEN çağrılır — ikinci formül, ikinci ön izleme hesabı YOK; (2) aynı ayın iki kez mahsubu sunucuda engellenir (iki sekme / iki kullanıcı aynı anda — kalıcı testte eşzamanlı iki istek); (3) yarıda engelde yapılan aylar KALIR (her ay kendi işleminde — toplu işlem geri almaz); (4) DEVİR NEDEN DURDU: devir ön denetiminin mahsupsuz ay iletisinin 'ne yapmalı' / 'nereye' alanı düğmeyi adıyla ve menü yolundan okunmuş ekran yoluyla söyler — eski cümle AYNEN yanında; değişen ileti raporun DEVİR NEDEN DURDU tablosunda önce / sonra; (5) ekran: düğme, onay ve sonuç pencereleri ekran görüntüsüyle BAKILIR, aynı satırdaki komşu düğmeyle stil denetimi e2e'de (ders 57); yeni uçtan uca senaryo (ci.yml'ye EKLEME — ana oturum ekler).

## (b) MUTABAKAT — KİLİT ANINDAKİ CARİ HESAPLARI DENETİMİ
D4a TUR 14 İş 7 (AYNEN):
{IS_B}
D4a TUR 13'ün O1 değerlendirmesi (D4a TUR 14 görev metninden AYNEN):
{O1}
BAŞ MİMAR NETLEŞTİRMESİ (bu tur): (1) SIRA: ÖNCE yanlış alarm ölçümü (kod yok) — dört veri × iki TZ: v2.5.1'in GERÇEK koduyla üretilmiş veri (`git worktree add --detach /dev/shm/ktb-v251 v2.5.1`; fikstür `test/fixtures/d4a6-v251/` ve BM-K4A-2), 100 bin veri (`{SP}/temiz-100k`'nın TAZE kopyası; yoksa `bash {DEVAM}/ortam/veri-100k.sh` — yük kuralıyla), devirli dosya, kilitsiz dosya; tablo: veri · TZ · kilit günü · cari sayısı · farklı cari · süre. Yanlış kırmızı YOKSA kodla; varsa KODLAMA — 'BAŞ MİMAR KARARI GEREKİYOR' + tablo. (2) KTA-X (bankaya geçmemiş POS satışının devri) bu tabanda YOK: 'devirli dosyada K'de bekleyen POS satışı' durumunu bu tabanda ölçemezsin — ölçüm BETİĞİNİ öyle yaz ki ana oturum birleşik sınamada (KTA-X + sen) aynı betiği o veride koşabilsin; raporda 'BİRLEŞİK SINAMADA KOŞULACAK' başlığı (betik yolu + beklenen: yanlış kırmızı 0). (3) Mutabakat'ın tam koşu süresi 100 bin veride önce / sonra (ders 47, 53 (a)); kilit gününde Cari Mizanı bir kez kurulur. (4) Mutabakat ekranı denetim adlarını sunucudan alıyorsa istemciye dokunma; istemci değişikliği gerekiyorsa 'D5'E' başlığına.

## (c) O2 İKİ ŞİRKET
D4c TUR 4 İş 10 (AYNEN):
{IS_C}
D4c TUR 4 görev metninin DOĞRULANMADI listesi (AYNEN; bu maddenin kaynağı ilk satır):
{D4C4_DOGR}
BAŞ MİMAR NETLEŞTİRMESİ (bu tur): devirli 002 + devirsiz 001 aynı kurulumda; 002'de Şirket Verisini Sıfırla iki kipte (hareketler / hepsi) → 001'in veri dosyası bayt bayt aynı (dosya özeti önce / sonra), 002'nin devir / açılış tabloları 0, kilit F TABLOSU'ndaki gibi; zorunlu yedekten geri yükleme → 002 sıfırlamadan önceki sayılarla aynı (Cari Listesi, Hesap Mizanı, KDV Özeti, Mutabakat); sıfırlamadan sonra Devri Geri Al'ın davranışı (d4c2-tasarim §A a3) ve iletisi (DEVİR NEDEN DURDU — iç kod / İngilizce yok). Dosyaya dokunan test Windows'ta da geçecek biçimde (ders 48). Bulgu küçükse (`server/app.mjs` resetData, ≤ ~30 satır) düzelt; değilse 'BAŞ MİMAR KARARI GEREKİYOR'.

## (d) TUR 11'İN İKİ DOĞRULANMAMIŞ KABULÜ
D4a TUR 14 İş 8 (AYNEN):
{IS_D}
D4a TUR 11 raporu §16 (AYNEN):
{R11_16}
BAŞ MİMAR NETLEŞTİRMESİ (bu tur): (d)(a) devirli = devirsiz dilim karşılaştırması v2.5.1'in gerçek kodunun ürettiği veride kalıcı teste; (d)(b) 'Faturasız Cari Alacağı' satırının ÇIKTIĞI ayırt edici veri (ders 59 tablosu: eski sıra — devir satırı önce — testi GEÇEMEMELİ; geçiyorsa veri yetersiz, yenisi). Bulgu çıkarsa küçükse (ilgili okuyucuda ≤ ~30 satır) düzelt; değilse 'BAŞ MİMAR KARARI GEREKİYOR'.

## İşler (SIRA: 0 → (a) → (d) → (c) → (b), sonra kanıt; her madde ayrı commit'lerde, biri soruya takılırsa öbürüne geç)
0. Taban yeşil mi: değişeceğin alanın testleri tabanda iki TZ (kırmızı varsa nedeni rapora — senin işin değilse dokunma).
1–4. Maddeler (a), (d), (c), (b) — kod değişen maddede ((a), (b)) ÖNCE küçük senaryoda tabanda BEKLENEN NEDENLE kırmızı test (iletisi okunur), sonra kod, sonra 100 bin veride ölçüm; sınama maddesinde ((c), (d)) test tabanda YEŞİLSE bulgu yok — kalıcı test olarak kalır, dişi 7. maddenin mutantıyla gösterilir; KIRMIZIYSA bulgu: nedeni okunur, eski sürümün gerçek koduyla karşılaştırılır (ders 6), küçükse düzeltilir (o zaman tabandaki kırmızı = eski kod kırmızısı).
5. KÂHİN KARŞILAŞTIRMASI (kâhin DEĞİŞMEZ): `npm run test:kahin-cari`, `npm run test:kahin-defter` ve muhasebe sürücüsü (`test/bagimsiz/muhasebe-surucu/kos.mjs`, devirli senaryolar; iki TZ; TEST BÖLME) tabanda ve sende; değişen her satırın nedeni karar numarasıyla ('Sırayla Mahsup Et' tek tek mahsupla aynı fişleri yazdığından defter farkı BEKLENMEZ — fark = hata, ders 6); 'kâhinin sonraki bakımına girdi' listesi ayrı.
6. HIZ (ders 47, 52, 53 (a)): değişen HER yol 100 bin veride eski ↔ yeni — KDV Mahsup Fişi ön izlemesi + 'Sırayla Mahsup Et' (12 ay), devir ön izlemesi / ön denetim (ileti değişti), Mutabakat tam koşu ((b) girdiyse), (d)'de değişen okuyucu varsa o rapor; "olay döngüsü en çok" ayrıca. Özel kilidi GÖRÜNÜR biçimde bekleyerek iste: `flock -x -w 3600 {SP}/olcum.lock <komut>` (bekleme süresini kanıta yaz; alamazsan 'DOĞRULANMADI' + betik yolu, ana oturum ölçer); ölçümden hemen önce `cat /proc/loadavg` — 1 dk yük 2'nin üstündeyse o ölçüm GEÇERSİZ; iki sıra (UTC'de eski önce, İstanbul'da yeni önce). Kötüleşen yol birleşmez — nedeni ve önerisi rapora.
7. MUTASYON: (a)'nın mutantları yukarıda; (b): denetim kilit günü yerine bugünü alırsa, ya da yalnız tutarı karşılaştırıp yeri kaçırırsa (O1 sınıf (a)); (c): sıfırlama öbür şirketin dosyasına dokunursa; (d): devir satırı yine önce sıralanırsa — testler yakalamalı (iki TZ; ayrı kopyada); yaşayan mutant = eksik test.
8. KOMŞULAR (ders 10, 58, 60): `git grep` taramasıyla — KDV mahsubunu, ön denetimi, Mutabakat'ı, resetData'yı, değişen okuyucuyu kullanan bütün testler; KDV mahsubu defter yazdığından BÜTÜN mutabakat ve güvenilirlik testleri ZORUNLU komşu (ders 60); şema kapısı ve geri yükleme testleri (göç yazarsan); beş kaynak tarayıcı. Parça listeleri kanıta.

## Kabul
Her madde: tabanda (AYRI seyrek kopya — `git worktree add --detach --no-checkout /dev/shm/ktb-eski {TABAN}` → `git -C /dev/shm/ktb-eski sparse-checkout set server client test tools docs/kilavuz .claude package.json package-lock.json` → `git -C /dev/shm/ktb-eski checkout` → `ln -s {ANA}/node_modules /dev/shm/ktb-eski/node_modules`; iş bitince `git worktree remove --force /dev/shm/ktb-eski`) BEKLENEN NEDENLE kırmızı, sende yeşil, iki TZ. DEVİRSİZ DOSYA: hiçbir gözlenebilir sayı / ileti değişmez — KDV Özeti, KDV Mahsup Fişi ön izlemesi, Mutabakat (yeni satır dışında), Şirket Verisini Sıfırla yanıtı (yeni alan eklenebilir, var olanlar AYNI), Alacak Yaşlandırma, Nakit Akışı 100 bin veride eski ↔ yeni bayt bayt (zaman alanları hariç). 'Sırayla Mahsup Et'in yazdığı fişler üç ayı tek tek mahsup etmekle bayt bayt aynı. DERS 59 TABLOSU raporda.
KESİNTİYE DAYANIKLILIK: her koşu parçası ≤ ~10–15 dk; her bitmiş parçanın ham çıktısı ve her kod adımı HEMEN commit edilip yedek dalına gönderilir; rapor taslağı adım adım; 'SÜREN KOŞU' satırı her uzun koşudan önce.

## DOSYA SINIRI
YAZAR: (a) `server/routes/tax.mjs` (YALNIZ 'Sırayla Mahsup Et' ucu — tek ay mahsubunun var olan işlevini çağırır), `client/assets/hof-tax.js` (YALNIZ KDV Mahsup Fişi ekranındaki düğme, onay / sonuç penceresi, pasif neden yazısı), `client/assets/hof-ui.css` (YALNIZ var olan sınıflar yetmezse — ders 57), `server/lib/permissions.mjs` (YALNIZ yeni ucun yetki eşlemesi), `server/lib/devir/preflight.mjs` ve `server/lib/devir/iletiler.mjs` (YALNIZ mahsupsuz ay iletisinin 'ne yapmalı' / 'nereye' alanı); (b) `server/lib/integrity.mjs` (YALNIZ yeni kilit anı cari denetimi — var olan denetimlerin davranışı AYNEN); (c) `server/app.mjs` (YALNIZ resetData — bulgu küçükse); (d) Alacak Yaşlandırma / Nakit Akış Projeksiyonu okuyucusu (YALNIZ bulgu küçükse, ≤ ~30 satır); testler ve fikstürler (`test/**`; `test/bagimsiz/**` HARİÇ); yeni uçtan uca senaryo (`test/e2e/**`; ci.yml'ye EKLEME); göç YALNIZ gerekirse 66 (tabanda en büyük 63; 64 KTA-X'in, 65 KTA-HAZIR'ın; birden fazla gerekirse KODLAMA, 'BAŞ MİMAR KARARI GEREKİYOR').
YAZILMAZ (yalnız OKU): KTA-X'in yerleri — `server/routes/ledger.mjs`, `server/lib/general-ledger.mjs`, `server/lib/devir/plan.mjs`, `server/lib/bank/pos-commission.mjs`, `server/lib/bank/pos.mjs`, `server/lib/insight/case-collections.mjs`, `server/routes/devir.mjs`, `server/lib/devir/apply.mjs`, `preflight.mjs` / `iletiler.mjs`'te 'pos-bekleyen' durdurması ve iletisi, `integrity.mjs`'te devir izi okuması; KTA-HAZIR'ın yerleri — `server/lib/obligation-queue.mjs`, `server/routes/accounts.mjs`; 'Devir Denetimi Tutmadı' iletisinin 'Ne Oldu' cümlesi (B1 — sonraki KTA-2 turunun); CI kararlılık ajanının yerleri — `server/lib/einvoice/**`, `test/edm-gercek-duzenek.test.mjs`, `test/esmm-mock.mjs`, `tools/edm-gercek.mjs`, `test/mobil-ozet-olcek-247.test.mjs`; ana oturumun düzeltmesi `test/e2e/senaryo-d4a11-rapor-merkezi-252.mjs`; `server/routes/invoices.mjs`; `server/lib/ledger-rule-249/**`, `server/lib/ledger-opening.mjs`; `server/lib/bank/repair.mjs`; `server/lib/financial-statements.mjs` (Bilanço — sonraki sürüm); `client/**` (hof-tax.js / hof-ui.css HARİÇ; devir ekranı `client/assets/hof-devir.js` D5'in — ekran gerekirse 'D5'E' başlığına); `test/bagimsiz/**`; `.github/**`, `package.json`, `tools/**`.
DOSYA SINIRI DIŞINDA KALIRSA KODLAMA: bir madde YAZILMAZ dosyalarından birine dokunmadan yapılamıyorsa DUR — 'BAŞ MİMAR KARARI GEREKİYOR' (neden, hangi satır, en küçük değişiklik önerisi + öneri yaması kanıta); öbür maddelere geç.
BİTİŞTE KURU BİRLEŞİM (ZORUNLU, rapora): `git merge-tree --write-tree HEAD <hedef>` — `claude/epic-thompson-w0lc2l` (bitişte `git fetch origin claude/epic-thompson-w0lc2l`), `origin/claude/ajan-252-kta-x`, `origin/claude/ajan-252-kta-hazir`, `origin/claude/ajan-252-cik` (her biri için önce `git fetch origin <dal>`; yoksa 'gönderim yok' yaz) — çakışma varsa SENİN tarafını daralt.
ORTAM: aynı makinede en çok dört ajan + ana oturum. Her büyük kopyadan önce `df -h /` ve `free -g` — disk 5 GB'ın altına inecekse kopyayı AÇMA; aynı anda en çok BİR 100 bin kopyası (not defterindeki kendi klasörüne, /dev/shm'ye DEĞİL — bellek); kullanılabilir bellek 2 GB'ın, yük 4'ün altındayken ağır koşu; kendi kopyalarını iş bitince TAM yoluyla sil. Kendi kopyaların `/dev/shm/ktb-*`, not defterin `{SP}/ktb/`.

{kurallar('ktb', taban=TABAN)}

{rapor()}
ZORUNLU EK TABLOLAR: MAHSUP TABLOSU ((a): durum · beklenen · gelen · iki TZ; eşdeğerlik satırları); YANLIŞ ALARM TABLOSU ((b): veri · TZ · kilit günü · cari · farklı cari · süre) + 'BİRLEŞİK SINAMADA KOŞULACAK'; O2 İKİ ŞİRKET TABLOSU ((c): adım · 001 özeti · 002 sayıları · beklenen · iki TZ); TUR 11 KABUL TABLOSU ((d)(a) / (d)(b)); DEVİR NEDEN DURDU (değişen ileti önce / sonra, AYNEN); DERS 59 TABLOSU; MUTANT TABLOSU; HIZ TABLOSU; KÂHİN / SÜRÜCÜ (taban ↔ sen, iki TZ); KOMŞU tablosu (parça listeleriyle; ders 60 satırları ayrıca); GÖÇ; KURU BİRLEŞİM sonucu; CI LİSTESİ; EKRAN GÖRÜNTÜLERİ (yolları + stil denetimi sonucu); EKRAN YÜRÜYÜŞÜ İÇİN (ana oturumun yürüyeceği adımlar + beklenen sayı / ileti); KILAVUZ önerisi ('Sırayla Mahsup Et' için kısa 'nasıl yapılır'); 'SONRAKİ DEVİR TURUNA'; D5'E; KÂHİN BAKIMINA GİRDİ.
"""

if __name__ == '__main__':
    assert '[doldurulacak]' not in KTB
    yol = ANA + '/' + DEVAM + '/ktb-istem.txt'
    open(yol, 'w', encoding='utf-8').write(KTB)
    print('yazıldı', yol, len(KTB), 'taban', UC)
