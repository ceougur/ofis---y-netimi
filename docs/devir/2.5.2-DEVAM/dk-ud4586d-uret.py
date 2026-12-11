#!/usr/bin/env python3
# 2.5.2 ud4586d (S-UD4586-3 = A — kilit değişince kart) DÜZELTMESİNİN DAR KONTROLÜ — görev metni: dk-ud4586d-istem.txt (ajan 'dk-ud4586d', yedek dalı claude/ajan-252-dk-ud4586d).
# KULLANICI KARARLARI: S-UD4586-3 = A + BM-SORU-38 (düzeltme şimdi, tam kapıya düzeltilmiş kod girer), S-BITIS-1 = A (yeni (2) sınıfı bulgu → fren sorusu),
# BM-SURE-1 (kullanıcı 11.12.2026 ~07:48 UTC: ajan gereksiz uzun çalışmaz), BM-UD4586D-0 (kullanıcı 11:29–11:35 UTC: kapsam büyütülmez).
# Fark: e8f58a955..UD (UD = ajan ud4586d'nin son commit'i; e8f58a955 = UD #4586 düzeltme turunun devirli adımının ucu, önceki dar kontrolün (dk-ud4586) incelediği kod).
# VERİLMEZ (prensip §3, §9): düzeltme ajanının görev metninin bütünü — YALNIZ kullanıcı kararları, bulgunun iş listesi satırları (AYNEN) ve BAŞ MİMAR KARARI / TASARIM /
# BEKLENEN SAYILAR bölümleri ('değerlendir' diye) alınır —, üreticisi, raporu, tasarım notu, kanıtı; KAYIT; iş listesi D'de ajan raporlarını özetleyen satırlar
# (BM-UD4586D-*, BM-DKUD4586-R ve sonrası); ana oturumun ham kanıtı.
# Ana oturum, 11.12.2026. Önizleme: DENEME=1 UD=<commit> python3 -I docs/devir/2.5.2-DEVAM/dk-ud4586d-uret.py (not defterine); gerçek: UD=<commit> python3 -I ... (DEVAM klasörüne).
import os, subprocess, datetime
ANA = '/home/user/ofis---y-netimi'
DEVAM = ANA + '/docs/devir/2.5.2-DEVAM'
SP = '/tmp/claude-0/s/464153500745/scratchpad'
DENEME = os.environ.get('DENEME') == '1'
UD_ARG = os.environ['UD']
AD = 'dk-ud4586d'
GUN = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d')


def git(*a):
    r = subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True)
    assert r.returncode == 0, ' '.join(a) + ': ' + r.stderr
    return r.stdout.strip()


def bolum(metin, baslik):
    """'## <baslik>' ile başlayan bölüm (başlık satırı hariç), bir sonraki '## ' başlığına kadar — AYNEN."""
    bas = metin.index('\n## ' + baslik)
    govde = metin.index('\n', bas + 1) + 1
    son = metin.find('\n## ', govde)
    return metin[govde:son if son >= 0 else len(metin)].strip('\n')


def baslik_satiri(metin, baslik):
    bas = metin.index('\n## ' + baslik) + 4
    return metin[bas:metin.index('\n', bas)]


def ata_mi(ata, torun):
    return subprocess.run(['git', '-C', ANA, 'merge-base', '--is-ancestor', ata, torun], capture_output=True).returncode == 0


ONCEKI = git('rev-parse', 'e8f58a955^{commit}')
assert ONCEKI == 'e8f58a9550dd2585e95d83edb6bc09ae5ac40c6c', ONCEKI
UD = git('rev-parse', UD_ARG + '^{commit}')
UD9 = UD[:9]
assert ata_mi(ONCEKI, UD), 'UD e8f58a955\'ten gelmiyor'
_ad = git('diff', '--name-status', ONCEKI, UD, '--', '.', ':!docs')
DEGISEN = []
for satir in _ad.split('\n'):
    if not satir:
        continue
    durum, yol = satir.split('\t', 1)
    DEGISEN.append((durum[0], yol))
PROGRAM = sorted(y for d, y in DEGISEN if not y.startswith('test/'))
assert set(PROGRAM) <= {'server/routes/invoices.mjs', 'server/routes/ledger.mjs', 'server/app.mjs'}, 'dosya sınırı dışı: ' + ', '.join(PROGRAM)
assert 'server/routes/invoices.mjs' in PROGRAM, PROGRAM
YENI_TEST = sorted(y for d, y in DEGISEN if y.startswith('test/') and d == 'A')
DEGISEN_TEST = sorted(y for d, y in DEGISEN if y.startswith('test/') and d != 'A')
assert all(d in 'AM' for d, y in DEGISEN), DEGISEN
assert YENI_TEST, 'yeni test yok'

T = open(DEVAM + '/ud4586d-istem.txt', encoding='utf-8').read()
T1 = open(DEVAM + '/ud4586-istem.txt', encoding='utf-8').read()
KARAR = bolum(T, 'KULLANICI KARARI S-UD4586-3 = A (iş listesi C, AYNEN)')
UYG = bolum(T, 'UYGULAMASI VE BAŞ MİMAR KARARI (iş listesi D, AYNEN;')
KURAL = bolum(T, 'KURAL KAYNAKLARI (AYNEN)')
BULGU = bolum(T, 'BULGU (iş listesi D, AYNEN)')
TAS = bolum(T, 'TASARIM (dar)')
BEK_BASLIK = baslik_satiri(T, 'BEKLENEN SAYILAR (program kodundan TÜRETİLMEDİ')
BEK = bolum(T, 'BEKLENEN SAYILAR (program kodundan TÜRETİLMEDİ')
ONCEKI_KARARLAR = bolum(T1, 'KULLANICI KARARLARI (iş listesi C / D, AYNEN)')
for ad, b in (('KARAR', KARAR), ('UYG', UYG), ('KURAL', KURAL), ('BULGU', BULGU), ('TAS', TAS), ('BEK', BEK), ('ONCEKI_KARARLAR', ONCEKI_KARARLAR)):
    assert len(b) > 300, ad
assert KARAR.lstrip('- ').startswith('S-UD4586-3 (YANITLANDI'), KARAR[:80]
assert 'BM-SORU-38' in UYG and 'KS35-1' in KURAL and 'S-T4-1' in KURAL and 'BM-UD4586-HAYALET-YU' in BULGU
for kod in ('S-KS35-2 (', 'S-KLDK-2 (', 'S-K4B4-1 (', 'S-KTA2-1 (', 'S-UD4586-1 (', 'BM-SORU-28 ('):
    assert kod in ONCEKI_KARARLAR, kod
# KS39-1 (kilit geri alınıp yeniden konunca) — iş listesi C'den AYNEN
_is = open(ANA + '/docs/2.5.2-IS-LISTESI.md', encoding='utf-8').read()
_c = _is[_is.index('\n## C. SORULAR'):_is.index('\n## D. KARARLAR')]
_i = _c.index('\n- KS39-1 (')
_j = _c.find('\n- ', _i + 1)
KS39 = _c[_i + 1:_j if _j >= 0 else len(_c)].strip('\n')
assert len(KS39) > 200 and 'YANITLANDI' in KS39, KS39[:120]
# Ajan raporlarının özeti verilmez (prensip §3). 'BM-DKUD4586-R' UYG'de (D BM-SORU-38 AYNEN) yalnız AD olarak geçer ("bu arada bitti: D BM-DKUD4586-R; onun B1'i bu bulgu") —
# önceki farkın dar kontrolüne işaret, bu farkın raporu değil; satırın kendisi OKUMA listesinde yasak. Başka bölümde geçmez.
for b in (KARAR, UYG, KURAL, BULGU, TAS, BEK, ONCEKI_KARARLAR, KS39):
    for yasak_iz in ('BM-UD4586D-R', 'BM-UD4586D-YK', 'ud4586d-rapor', 'ud4586c-rapor', 'dk-ud4586-rapor', 'ÖNCEKİ AJANIN SON RAPORU'):
        assert yasak_iz not in b, yasak_iz
    if b is not UYG:
        assert 'BM-DKUD4586-R' not in b
assert UYG.count('BM-DKUD4586-R') == 1 and "bu arada bitti: D BM-DKUD4586-R; onun B1'i bu bulgu" in UYG
# 11.12 12:1x: farka giren ana oturum değişikliği (ud4586b g3 / g4 — BM-UD4586D-G34, BAŞ MİMAR KARARI) ve devir yollarının BAŞ MİMAR DEĞERLENDİRMESİ (BM-UD4586D-DEVIR) iş listesi D'den.
# G34 AYNEN. DEVIR'den yalnız düzeltme ajanının raporuna işaret eden ibare çıkar (prensip §3 — ajan raporunun özeti verilmez); geri kalanı AYNEN (baş mimar yorumu — DEĞERLENDİR / ÇÜRÜT).
def d_satiri(kod):
    i = _is.index('\n- ' + kod + ' (') + 1
    return _is[i:_is.index('\n', i)]
G34 = d_satiri('BM-UD4586D-G34')
DEVIR = d_satiri('BM-UD4586D-DEVIR')
_iz = "; ajanın 'baş mimar kararı gereken ikinci nokta'sı"
assert DEVIR.count(_iz) == 1, 'DEVIR ibaresi'
DEVIR = DEVIR.replace(_iz, '')
assert 'BAŞ MİMAR KARARI = A' in G34 and '409 plan-paid' in G34 and 'setLock' in DEVIR and 'ajan' not in DEVIR.replace('ajanı', ''), DEVIR[:200]
for b in (G34, DEVIR):
    for yasak_iz in ('BM-UD4586D-R', 'BM-UD4586D-YK', 'ud4586d-rapor', 'ud4586c-rapor', 'dk-ud4586-rapor', 'ÖNCEKİ AJANIN SON RAPORU', 'BM-DKUD4586-R'):
        assert yasak_iz not in b, yasak_iz

# Genel kullanıcı kuralları ve bitiş çizgisi — önceki dar kontrol görev metinlerinden AYNEN (ders 56: yeniden yazılmaz)
_dk = open(DEVAM + '/dk-duz-istem.txt', encoding='utf-8').read().split('\n')
GENEL = [l for l in _dk if l.startswith(('KULLANICI KURALI — ', 'DERS 58 ', 'DERS 59 ', 'KULLANICI (03.12.2026 ~09:40 UTC'))]
assert len(GENEL) == 7, len(GENEL)
_dk2 = open(DEVAM + '/dk-ud4586-istem.txt', encoding='utf-8').read().split('\n')
BITIS = [l for l in _dk2 if l.startswith('BİTİŞ ÇİZGİSİ — SINIFLAMA (S-BITIS-1 = A')]
assert len(BITIS) == 1, len(BITIS)
BITIS = BITIS[0].replace('Ana Defter — bu farkın konusu', 'Ana Defter — bu farkın konusu kilit değişince kartın yeniden kurulması')
assert 'kilit değişince kartın yeniden kurulması' in BITIS


def yol_listesi(yollar):
    return ', '.join('`' + y + '`' for y in yollar) if yollar else 'YOK'


YASAK = ("düzeltme ajanlarının görev metinleri, üreticileri, raporları ve tasarım notları (`docs/devir/2.5.2-DEVAM/` altında `ud4586*` — `ud4586d-istem.txt`, `ud4586d-uret.py`, "
         "`ud4586d-rapor.md`, `ud4586d-tasarim.md` ve öbür `ud4586*` dosyaları —; öbür bütün `*-rapor.md`, `*-tasarim.md`, `*-istem.txt`, `*-uret.py`; `docs/devir/2.5.1-DEVAM/**`), "
         "dar kontrollerin görev metinleri ve raporları (`docs/devir/2.5.2-DEVAM/dk-*` — bu dosya dahil), kanıtlar (`docs/kanit/2026-12-*/` — farkta da görünürler, AÇMA; kendi "
         "klasörün HARİÇ), ajanların yedek dalları (`claude/ajan-252-*` — ud4586d'nin dalını YALNIZ `git fetch` + `git reset --hard` için kullan; kendi dalın HARİÇ), ana oturumun "
         "yeniden koşu ve ölçüm kanıtı (yedek dalı `claude/ajan-252-ana`, `/root/destek-ortam/ana-*`), öbür ajanların klasörleri (`/root/destek-ortam/` altında kendi "
         f"`{AD}` klasörün DIŞINDAKİ her şey — `pw-1194`, `yuk-kilit.sh` ve kilitler kullanılır), çalışma ağaçları (`/home/user/ofis---y-netimi/.claude/worktrees/**` — kendi "
         "ağacın HARİÇ); iş listesinin KAYIT dosyası (`docs/2.5.2-IS-LISTESI-KAYIT.md`); iş listesi D'nin ajan raporlarını özetleyen satırları (`BM-DKUD4586-R`, `BM-UD4586D-` ile "
         "başlayanlar ve çalışma dalında bunlardan sonra yazılanlar — gereken kararlar bu metinde AYNEN verildi)")

DK = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL incelemecisisin — 2.5.2 'kilit değişince kart' düzeltmesinin (S-UD4586-3 = A) TEK dar kontrolü (kullanıcı kararları S-UD4586-3 = A: düzeltme şimdi, yeni adayın tam kapısına düzeltilmiş kod girer; S-BITIS-1 = A: son adaydan sonra en çok bir düzeltme turu ve onun dar kontrolü; eforun high). Prensip: `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` §3 — yalnız HATA ararsın; kod YAZMAZSIN, düzeltme YAPMAZSIN (programın ve testlerin dosyalarına dokunma).

ÖNCE oku: `CLAUDE.md` (anayasa, test kuralı, dersler 1–60, Verimlilik 'ÖZ ELEŞTİRİ'), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (TAMAMI — §3 senin kuralların); gerekirse `docs/devir/DEVIR-PLANI.md` (devirli dosyada kilit). OKUMA (bağımsızlık — prensip §3; yalnız farkı, kararları ve programın kendisini kullan): {YASAK}.

KAPSAM (DURMA KURALI — yalnız bu fark ve onun komşuları): depo /home/user/ofis---y-netimi; kendi ağacında `git fetch -q origin claude/ajan-252-ud4586d && git reset --hard {UD}` ve `git log --oneline -1` ile doğrula ({UD9}). Taban e8f58a955 (UD #4586 düzeltme turunun önceki ucu; önceki dar kontrolün incelediği kod). FARK: `git diff e8f58a955..{UD9} -- . ':!docs'` — program: {yol_listesi(PROGRAM)}; yeni test dosyaları: {yol_listesi(YENI_TEST)}; değişen test dosyaları: {yol_listesi(DEGISEN_TEST)}. Programın başka dosyası DEĞİŞMEDİ. Bu ağacın programı yeni yayın adayının programıdır; güncellemeyle BÜTÜN müşterilere gider (2.5.2 yayımlanmadı — müşteri verisinde kilit işaretli iade YOK; işaret yalnız 2.5.2'nin kilitliyken yazdığı iadede, S-KTA2-1 = B). Konu: kilit altında yazılmış (işaretli) iadeden sonra Dönem Kilidi KALDIRILINCA / GERİ ALININCA / YENİDEN KONUNCA faturanın kendi taksit kartının güncel kilide göre yeniden kurulması (kilit kalkınca kart 2.5.1'deki gibi küçülür; yeniden konunca kilitteki hâline döner) ve açılışta bir kez aynı onarım.

{BITIS}

KULLANICI KARARI S-UD4586-3 = A (iş listesi C, AYNEN):
{KARAR}

UYGULAMASI VE BAŞ MİMAR KARARI (iş listesi D, AYNEN — BAŞ MİMAR KARARI kullanıcıya gösterilir, değiştirebilir; DEĞERLENDİR: kullanıcı kararlarının metnine uyuyor mu; para / kapama sırasında kullanıcı kararının ötesine geçen bir yorum var mı — varsa 'KULLANICIYA SORULMALI'):
{UYG}

FARKA GİREN TEST DEĞİŞİKLİĞİ — BAŞ MİMAR KARARI (iş listesi D, AYNEN — kullanıcıya gösterildi, değiştirebilir; DEĞERLENDİR: kullanıcı kararlarının metnine uyuyor mu, eski beklentinin gerçekten hayalete dayandığı ve ödenmiş karta tahsilatın 2.5.1'de de reddedildiği DOĞRU mu — 2.5.1'in gerçek koduyla dene):
{G34}

DEVİR YOLLARI — BAŞ MİMAR DEĞERLENDİRMESİ (iş listesi D; düzeltme ajanının raporuna işaret eden bir ibare çıkarıldı, gerisi AYNEN — ÇÜRÜTMEYE ÇALIŞ: kodda doğrulanmamış her iddiayı gerçek programda dene; para / devir yapılabilirliği etkisi çıkarsa YÜKSEK / ORTA):
{DEVIR}

KURAL KAYNAKLARI (AYNEN):
{KURAL}

ÖNCEKİ KULLANICI KARARLARI (iş listesi C / D, AYNEN — UD #4586 düzeltme turunun görev metninden):
{ONCEKI_KARARLAR}

KILIT GERİ ALINIP YENİDEN KONUNCA (iş listesi C, AYNEN):
{KS39}

BULGU (iş listesi D, AYNEN — ana oturum iki TZ'de 2.5.1'in gerçek koduyla yeniden üretti):
{BULGU}

TASARIM (BAŞ MİMAR, dar — DEĞERLENDİR):
{TAS}

{BEK_BASLIK} — AYNEN, DEĞERLENDİR:
{BEK}

""" + '\n'.join(GENEL) + f"""

NE ARA (her biri için raporda bir satır: denendi / denenmedi + betik):
(a) İKİ YAZICI, TEK SONUÇ: kilit iki yoldan değişir — Dönem Kilidi (`PUT /api/admin/period-lock`) ve fişlerin toplu kaydındaki kilitleme (`lockThrough`; `server/routes/ledger.mjs` — ikisi aynı ortak işlevden geçer mi, farkta çağrı nerede); ikisinde de kart aynı şekilde yeniden kuruluyor mu. Kilidi yazan BÜTÜN yolları `git grep -n "setLock(" -- server` ile listele (devir uygulaması, arşiv kopyası, Devri Geri Al / Devri Yenile, Şirket Verisini Sıfırla dahil — ders 10); farktaki çağrıya BAĞLANMAYAN her yol için bir kurguyla sayı (kart, açık taksit, Gecikmiş Borç — işlemden hemen sonra ve yeniden açılıştan sonra) ya da gerekçeli 'etkilenmez'. Kilit ileri alınınca (31.12 → iadenin gününü de kapsayan bir gün), geri alınınca (fatura kilit dışında kalır), kaldırılınca, aynı güne yeniden konunca, iki adımda (kaldır → ara gün → eski gün); kilit tarihi faturanın / iadenin gününe denk (gün dönümü); iki TZ (UTC ve Europe/Istanbul). Her durumda kartın Toplam / Ödenen / Kalan'ı, açık taksitler, faturanın açığı, carinin öbür borçları, Gecikmiş Borç, Alacak Yaşlandırma, bakiye — sayılarla, BEKLENEN SAYILAR'la yan yana.
(b) DEĞİŞİKLİKTEN SONRA YAZIM (yol bağımsızlığı): kilit kaldırıldıktan / yeniden konduktan sonra iadenin Düzenle'si (adet / tutar / tarih), iptali / silinmesi; kartın tahsilatının girilmesi / düzenlenmesi / silinmesi; aynı faturaya ikinci iade; faturanın kendisinin düzenlenmesi — sonuç, aynı kayıtlar o kilitle baştan yazılınca çıkan sayılarla aynı mı.
(c) KAPSAM: aynı faturaya iki işaretli iade; aynı caride iki taksitli fatura (biri yeni kilidin içinde, biri dışında — kısmi kapsam); başka carinin kartları; kapsayan Mevcut Borç kartı (S-KLDK-2 = A); kartsız (peşin / açık hesap) fatura; alış iadesi; 2.5.1'in yazdığı işaretsiz iade ve kilitsizken yazılmış iade (S-K4B4-1 = A) — kilit değişince bunlardan değişmemesi gerekenlerin HİÇBİRİ değişmemeli (önce / sonra sayılarla).
(d) AÇILIŞ, YEDEK, ESKİ VERİ: sunucu yeniden başlatılınca sayılar aynı mı; kilitliyken alınmış yedek kilit kaldırıldıktan sonra geri yüklenince (ve tersi) kart geri yüklenen verinin kilidine uyuyor mu; 2.5.1'in gerçek koduyla (etiket v2.5.1, ayrı kopya, API'den) yazılmış veri bu ağaçta açılıp kilidi değiştirilince HİÇBİR sayı değişmemeli (S-KTA2-1 = B).
(e) DEVİRLİ DOSYA: devirden sonra kilidin değişebildiği her yol (Dönem Kilidi, Devri Geri Al, Devri Yenile) — kilit devrin kesim gününün altına alınabiliyor mu; alınamıyorsa iletinin cümlesi açık Türkçe mi (DEVİR NEDEN DURDU kuralı); alınabiliyorsa arşiv başvurulu işaretli iadede kart devirli = devirsiz mi.
(f) YARIDA KESİLME VE AYNI ANDA: kart yeniden kurulurken hata olursa kilit değişikliği de geri alınıyor mu (kilit değişmiş ama kart eski kalmamalı, ya da tersi); kilit değişirken aynı anda iade / kart tahsilatı yazımı.
(g) PARA / DEFTER: kilit değişimi Ana Defter, KDV, Cari Mizanı, Kasa ve carinin bakiyesini DEĞİŞTİRMEMELİ (değişen yalnız kartın taksitleri ve açık kalemlerin dağılımı) — e8f58a955 ile yan yana, sayılarla.
(h) TESTLER: yeni testler e8f58a955'te BEKLENEN NEDENLE kırmızı mı (ders 7, 38; eski kopyaya yalnız yeni test girer — ders 51); ders 59 — testlerin verisi yanlış yolları AYIRT EDİYOR mu (yalnız Dönem Kilidi yolunu düzelten, bütün kartları yeniden kuran, yeniden kilitte kartı geri büyütmeyen, açılış onarımı olmayan, işaretsiz iadeye de dokunan kod — kendin yanıtla, geçeni sayılarla yaz); dosya adları (ders 33).
(i) KOMŞULAR (ders 10, 60): ana oturum farkın testlerini iki TZ'de, eski kod kırmızısını, kilit eylemlerini üç kodla (bu ağaç, e8f58a955, v2.5.1), e8f58a955'in yazdığı verinin bu ağaçta açılışını, komşu taramasını, mutabakat / güvenilirlik testlerini, kâhin koşucularını, Uzun Doğrulama'nın altı kırmızı tohumunu ve hız ölçümünü koşuyor — sen YENİDEN KOŞMA; yalnız bir kuşkunu sınayan tek dosyayı / tek kurguyu koş.

NE ARA (genel): prensip §3 listesi — iki kişi aynı anda, yarıda kesilme, eski sürümden gelen veri, sıra değiştir (kilit önce / iade önce; tahsilat önce / iade önce), sil + aynı adla yeniden aç, gün / ay / yıl dönümü, iki TZ.

YÖNTEM: prensip §3 — her bulgu GERÇEK programda betikle zorla üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; gerçek dış servis YOK), çıktıda sayı; eski kod AYRI kopyada DİSKTE (`git worktree add --detach /root/destek-ortam/{AD}/eski e8f58a955` → `ln -s /home/user/ofis---y-netimi/node_modules /root/destek-ortam/{AD}/eski/node_modules`; 2.5.1 için aynı düzenle `/root/destek-ortam/{AD}/v251` (etiket v2.5.1) — en çok iki eski kopyayı aynı anda tut, biri bitince `git worktree remove` zorlamasız; ders 23, 54; `git archive` KULLANMA — etiketler görünmez); test geçici dosyaları `TMPDIR=/root/destek-ortam/{AD}/tmp` (önce `mkdir -p`); not defterin BENZERSİZ: `/root/destek-ortam/{AD}/` (ders 25). BELLEK GRUBU: ana oturumun ve bütün ajanların süreçleri TEK bellek grubunu paylaşır (~13,7 GB) ve `/dev/shm` bu sınıra sayılır — `/dev/shm` KULLANILMAZ; ağır koşudan önce `free -g` ve `cat /proc/loadavg` okunur, kullanılabilir bellek 2 GB'ın altında ya da yük 4'ün üstündeyse ağır koşu BAŞLATILMAZ (tek seferlik bekle); öldürülen koşu ('Killed', sinyal 9) BELİRSİZ sayılır, yeniden koşulur (ders 2). Koşular `bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 <sn> <komut>` (ölçüm kilidini paylaşılan alır; çıkış 75 = bir ölçüm sürdü, sonra yeniden koş); 30 dakikayı aşacak koşu ≤ 30 dk'lık parçalara bölünür (kullanıcı 02.12, AYNEN: "kapsayıcı kopmasına önlem olarak sen ve ajanlar 30 dakikayı geçecek testleri bölerek yapın"). `npm ci` YOK; tarayıcı `PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194`. Tam `npm test` YOK. ANA OTURUMUN / CI'NİN KOŞULARI (kullanıcı 10.12.2026 ~16:29 UTC, AYNEN: "2 saattir ajan neyin kök nedenini arıyor bulamadı"; CLAUDE.md ÖZ ELEŞTİRİ (3)): (i) maddesindeki koşular, tam `npm test`, ci.yml'nin ve CI dışı listenin uçtan uca senaryoları, gerçek veri ve ekran yürüyüşü ana oturumda ve CI'de koşuluyor ya da koşulacak — bunları toptan YENİDEN KOŞMA; yalnız bir kuşkuyu sınayan ya da bir bulguyu zorla üreten DAR betik / tek kurgu / tek test dosyası koş (bulgunun eski kodda durumu için de yalnız o betik). Zamanını farkı okumaya, `git grep` komşu taramasına ve bulguyu üretmeye ayır. SÜRE (kullanıcı 11.12.2026 ~07:48 UTC, AYNEN: "DÜN AKŞAM ÖZ ELEŞTİRİNDE BAHSETTİĞİN AJANLARI GEREKSİZ UZUN ÇALIŞTIRMAMA KURALINI UYGULA"; kullanıcı 11.12.2026 11:29–11:35 UTC arası, AYNEN: "ajana öz eleştirine göre kapsamı büyütmeden ver görevi"): fark küçük — HEDEF ~1,5 saat, 2,5 saati AŞMA; İLK ~45–60 dakikada bulduğun her YÜKSEK / ORTA bulguyu (betik + sayılar) hemen rapor taslağına yaz ve gönder — ana oturum paralel yeniden üretir; yetişmeyen maddeleri DENENMEYEN'e nedeniyle yaz; 'bitir ve raporla' gelirse o an raporla.

KESİNTİYE KARŞI (kullanıcı 02.12.2026, AYNEN: "ortam kopmasına karşı çalışacak ajanlar iş bitince hep yüklesin"; 03.12.2026, AYNEN: "oertam kopması tam bir baş belası, bu yüzden ajanların biten işleri hemen kaydetmesi çok önemli değil mi"): kapsayıcı DİSKİYLE birlikte yenilenebilir. Rapor taslağın `docs/devir/2.5.2-DEVAM/{AD}-rapor.md`, betiklerin ve ham çıktıların `docs/kanit/{GUN}/{AD}/` altında; HER bölüm / bulgu biter bitmez yalnız bu yolları commit et (`git add <yol>`; `-A` / `-u` / `commit -a` YOK — ders 44) ve kendi yedek dalına gönder: `git push origin HEAD:refs/heads/claude/ajan-252-{AD}` (ağ hatasında 2 / 4 / 8 / 16 sn bekleyip en çok 4 kez; zorlama YOK). Programın ve testlerin dosyalarına commit YOK; çalışma dalına, master'a ve etiketlere PUSH YOK. Taslakta 'SÜREN KOŞU' satırı (koşu adı, başlangıç saati, çıktı yolu) koşu başlarken yazılır, bitince sonuçla değiştirilir. Kendi arka plan işin sürerken rapor vermeden BİTİRME. Commit iletisi sonunda TAM olarak şu iki satır (model adı HİÇBİR yerde yazılmaz):
  Co-Authored-By: Claude <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og

RAPOR (son iletin; aynı zamanda `docs/devir/2.5.2-DEVAM/{AD}-rapor.md`; Türkçe): EN BAŞTA üç cümlelik sonuç; her bulgu için sınıf (YÜKSEK / ORTA / DÜŞÜK — yukarıdaki BİTİŞ ÇİZGİSİ ölçüsüyle), dosya:satır, betik yolu + çıktı (sayılarla), kök neden, eski kodda durum (GERİLEME mi, önceden var mı — e8f58a955; gerekiyorsa v2.5.1), en küçük düzeltme önerisi; para / kapama / defter kuralı gerekiyorsa 'KULLANICIYA SORULMALI' (iki seçenek + öneri + sayılar; uç durumsa 'Uç durum böyle kalsın (BİLİNEN SINIR)'); NE ARA maddelerinin her biri için bir satır (denendi / denenmedi + betik); UYGULAMASI VE BAŞ MİMAR KARARI, TASARIM ve BEKLENEN SAYILAR için değerlendirme (uyuyor / uymuyor + neden); sonra DOĞRULANMADI ve DENENMEYEN; 'SONRAKİ SÜRÜME' (programı / kullanıcıyı etkilemeyenler — 20.11 kuralı). Bulgu yoksa açıkça 'YÜKSEK / ORTA YOK'. Okuduğun dosyaların listesi (bağımsızlık denetimi için). Yedek dalının son commit'i (`git ls-remote origin claude/ajan-252-{AD}`).
"""

for yasak in ('$(', '`$'):
    assert yasak not in DK, yasak
hedef = (SP + '/' if DENEME else DEVAM + '/') + AD + '-istem.txt'
open(hedef, 'w', encoding='utf-8').write(DK)
print(hedef, len(DK), 'karakter', DK.count('\n') + 1, 'satır', 'UD', UD9, 'program', PROGRAM, 'yeni', YENI_TEST, 'değişen', DEGISEN_TEST)
