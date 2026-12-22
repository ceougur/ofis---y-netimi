# -*- coding: utf-8 -*-
# 2.5.3 P345f DAR KONTROLÜ (dk-p345f) — borç sırası ailesinin SON dar kontrolü. Görev metni dk-p345f-istem.txt, girdi dk-p345f-girdi.md (ajan 'dk-p345f', yedek dalı claude/ajan-253-dk-p345f).
# Prensip §3 / §9 iskeleti: fark (t253-p345e → t253-p345f; belgeler HARİÇ) + karar metinleri AYNEN + dk-p345e'nin YÜKSEK-A bulgusu + baş mimar yorumları ('değerlendir').
# VERİLMEZ (prensip §3): düzeltme ajanının görev metni / girdisi / raporu / kanıtı; D BM-253-*; 2.5.3 iş listesi ve KAYIT. Düzeltmeyi ana oturum yaptı (kullanıcının döngü uyarısı üzerine).
# Ana oturum, 17.12.2026. Kullanım: python3 -I docs/devir/2.5.3-DEVAM/dkp345f-uret.py
import os, re, subprocess
ANA = '/home/user/ofis---y-netimi'
DEVAM = 'docs/devir/2.5.3-DEVAM'
SP = '/root/destek-ortam'
KANIT_GUN = '2026-12-17'
AD = 'p345f'
def git(*a):
    r = subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True)
    assert r.returncode == 0, ' '.join(a) + ': ' + r.stderr
    return r.stdout.strip()
UC = {'p345d': '18d883ebd', 'p345e': 'dc8ab2e08', 'p345f': 'ef3c373cc'}
for ad, sha in UC.items():
    assert git('rev-parse', f't253-{ad}^{{commit}}').startswith(sha), f't253-{ad} beklenen {sha} değil'
PROGRAM = set(y for y in git('diff', '--name-only', 't253-p345e', 't253-p345f', '--', 'server', 'client').split('\n') if y)
TESTLER = sorted(y for y in git('diff', '--name-only', 't253-p345e', 't253-p345f', '--', 'test', ':!test/bagimsiz').split('\n') if y)
assert PROGRAM == {'server/lib/obligation-queue.mjs'}, PROGRAM
assert TESTLER == ['test/devir-p345e-matris-253.test.mjs'], TESTLER
DK_UC = '6fa9ebcca'
RAP = git('show', f'{DK_UC}:{DEVAM}/dk-p345e-rapor.md').split('\n')
i = [k for k, s in enumerate(RAP) if s.startswith('## BULGU YÜKSEK-A')]
j = [k for k, s in enumerate(RAP) if s.startswith('## BULGU YÜKSEK-C')]
assert len(i) == 1 and len(j) == 1 and i[0] < j[0]
BUL = '\n'.join(RAP[i[0]:j[0]]).strip()
assert '| N45 |' in BUL and '| N53 |' in BUL
L253 = open(os.path.join(ANA, 'docs/devir/2.5.3-IS-LISTESI.md'), encoding='utf-8').read().split('\n')
def _tek(bas):
    s = [x for x in L253 if x.startswith(bas)]
    assert len(s) == 1, bas
    return re.sub(r"\s*(;|—)\s*D BM-253-[A-Z0-9-]+", "", s[0])
S_F1 = _tek('- S-P345F-1 ')
assert 'YANITLANDI' in S_F1 and 'döngüye' in S_F1
SORULAR = [S_F1, _tek('- S-DKP345E-FREN '), _tek('- S-P345E-1 '), _tek('- BİLİNEN SINIR (S-P345F-1 '), _tek('- BİLİNEN SINIR (S-DKP345E-FREN '), _tek('- BİLİNEN SINIR (S-P345E-1 ')]
YU = """ANA OTURUM YENİDEN ÜRETTİ (17.12.2026; dk-p345e'nin betiği ana oturumun kendi kopyasında; t253-p345e ve t253-p345d; TZ=UTC ve Europe/Istanbul; iki TZ AYNI): t253-p345e'de devirli ≠ devirsiz N31, N38, N45, N47, N48, N49, N53; t253-p345d'de yalnız N31, N38. N45 devirsiz [800 · 0 · 1.000] Gecikmiş 1.000, t253-p345e devirli [1.000 · 0 · 800] Gecikmiş 800; N53 800 ↔ 500; N48 900 ↔ 500.
DÜZELTME DENEMESİNDE ÜRETİLDİ (17.12.2026; iki TZ AYNI): netleme bloğu yalnız şüpheli parçalı kartta çalışınca N45 / N47 / N48 / N49 / N53 / L03 devirli = devirsiz olur; ama K'de 'Hangi Taksite' BAĞLI tahsilatlı parçasız kart (P01: devirsiz Gecikmiş 800, devirli 1.000) ve K'de cari tahsilatıyla kapanmış taksitli kart (M45: 400 ↔ 800) t253-p345d'deki hâline döner — devir açılışı K parasının türünü tutmuyor. Bu, kullanıcıya soruldu (S-P345F-1 aşağıda)."""
KARAR_BM = ("BAŞ MİMAR KARARI (17.12.2026; kullanıcının \"zaten girdik döngüye yapıp yapıp bozuyoruz\" uyarısı üzerine; kullanıcıya gösterildi): (1) düzeltmeyi ana oturum yaptı (yeni düzeltme ajanı açılmadı); "
            "(2) bu, ailenin SON dar kontrolü: ölçüt t253-p345d'ye göre YENİ gerileme. t253-p345d'de de olan fark ya da kullanıcı kararıyla BİLİNEN SINIR olan fark yeni tur AÇMAZ, BİLİNEN SINIR olarak yazılır; "
            "yalnız t253-p345d'ye göre YENİ ve yeniden üretilmiş gerileme bulunursa önceden kararlaştırılan B uygulanır (t253-p345d + YÜKSEK-3 tek satır; yeni tur yok); (3) aile bundan sonra kapanır, kalanlar 2.5.4.")
ORTAK_ILKE = ("ORTAK İLKE: devirli dosya, aynı işlemleri görmüş DEVİRSİZ eşiyle Alacak Yaşlandırma, Gecikmiş, Nakit Akış, takvim / Vade Takip, Geciken Taksitler, Taksit Kartları ve Mizan 120 / 128 / 129'da AYNI görünür; "
              "devirsiz dosyanın davranışı değişmez. İstisna yalnız kullanıcı kararıyla yazılmış BİLİNEN SINIR'lar (§B).")
GIRDI = '\n'.join([
    f'# DAR KONTROL P345f — KARAR METİNLERİ VE BULGU KAYDI (AYNEN; üretici {DEVAM}/dkp345f-uret.py)', '',
    'Karar metinleri kullanıcıya gösterildi; dayanağın bunlar ve programın kendisi.', '',
    '## A. Bu turun konusu — önceki dar kontrolün (dk-p345e) YÜKSEK-A bulgusu (AYNEN) ve ana oturumun yeniden üretimi', '', BUL, '', YU, '', ORTAK_ILKE, '',
    '## B. Kullanıcı kararları (sorular, yanıtlar ve BİLİNEN SINIR satırları; AYNEN)', '', *[x + '\n' for x in SORULAR], KARAR_BM, ''])
_G = GIRDI.replace('dk-p345e-', 'dk-?-')
for yasak in ('p345f-rapor', 'p345f-istem', 'p345f-girdi', '/p345f-uret', 'p345e-rapor', 'p345e-istem', 'BM-253-', 'yedek-ana/', 'docs/kanit/2026-12-17/p345', 'ANA YANIT'):
    assert yasak not in _G, yasak
K = f'{SP}/dk-{AD}'
METIN = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL P345f incelemecisisin — 2.5.3'ün borç sırası / şüpheli parça ailesinin SON dar kontrolü (PARA ÇEKİRDEĞİ). Önceki dar kontrol (dk-p345e) YÜKSEK-A gerilemesini buldu: yeni yıl Taksit İadesi / karşılıksız çek netlemesi şüpheli parçası OLMAYAN devir kartında da çalışıyordu. Bu turda netleme yalnız şüpheli parçalı karta daraltıldı (tek koşul); kullanıcı, daraltmanın bir yan etkisini (K'de taksite bağlı / cari tahsilatıyla kapanmış parçasız kart — P01 / M45) BİLİNEN SINIR olarak kabul etti (girdi §B, S-P345F-1). İşin: bu farkın t253-p345d'ye göre YENİ bir gerileme getirip getirmediğini GERÇEK programda bulmak. Sorun bulmak işin; onay vermek değil.

ÖNCE oku: `CLAUDE.md` (anayasa, test kuralı, dersler 1–60 — özellikle 5, 6, 10, 13, 22, 43, 59, 60; Açık iş'teki 'DEVİR NEDEN DURDU' ürün kuralı; Verimlilik 'ÖZ ELEŞTİRİ'), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (TAMAMI — §3 senin kuralların), karar metinleri dosyası `{DEVAM}/dk-{AD}-girdi.md` (TAMAMI). OKUMA (bağımsızlık — prensip §3): `{DEVAM}/` altında bu görev metni, karar metinleri dosyan ve kendi rapor dosyan DIŞINDAKİ her dosya; `docs/devir/2.5.2-DEVAM/**`; 2.5.3 iş listesi ve KAYIT (`docs/devir/2.5.3-IS-LISTESI*.md`); `test/bagimsiz/**`; `docs/kanit/` (kendi klasörün HARİÇ); ajanların ve ana oturumun yedek dalları (`claude/ajan-253-*` — kendi dalın HARİÇ; dk-p345e'nin betikleri İZİNLİ: `git show {DK_UC}:docs/kanit/2026-12-17/dk-p345e/<dosya>` — `n-matris.mjs`, `v252a.mjs`, `v252b.mjs`, `kos.sh`); `/root/destek-ortam/` altında kendi klasörünün dışı (`pw-1194`, `yuk-kilit.sh` ve kilitler kullanılır); `/home/user/ofis---y-netimi/.claude/worktrees/**` (kendi ağacın HARİÇ). Farktaki TEST dosyasını OKURSUN — incelemenin konusu; yorumlarındaki gerekçeyi ve 'BİLİNEN FARK' saydığı sınıfları kanıt sayma, davranışı programda kendin üret ve karar metniyle karşılaştır.

KAPSAM (DURMA KURALI): depo {ANA}; kendi ağacında `git checkout -q --detach t253-p345f`, `git log --oneline -1` ile doğrula ({UC['p345f']}); `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK); tarayıcı `PLAYWRIGHT_BROWSERS_PATH={SP}/pw-1194`. FARK: `git diff t253-p345e..t253-p345f -- . ':!docs' ':!test/bagimsiz'` — program: `server/lib/obligation-queue.mjs` (netleme bloğunun koşulu); test: `test/devir-p345e-matris-253.test.mjs` (parçasız kart hücreleri, M45 / P01 / 2028 BİLİNEN FARK iddiaları). KARŞILAŞTIRMA KODLARI: t253-p345e ({UC['p345e']}; düzeltmeden önce), t253-p345d ({UC['p345d']}; ÖLÇÜT — bu ailenin önceki kabul edilmiş durumu), gerekirse v2.5.2 (yayımdaki sürüm).

ÖLÇÜT VE SINIFLAMA (girdi §B BAŞ MİMAR KARARI — kullanıcıya gösterildi): her farkı DEVİRSİZ eşiyle ölç ve şu üç sınıftan birine koy: (i) GERİLEME: t253-p345f'de devirli ≠ devirsiz, t253-p345d'de devirli = devirsiz ve §B'deki BİLİNEN SINIR'larda yazılı DEĞİL → YÜKSEK (para sayısı) / ORTA; (ii) ÖNCEDEN VAR: t253-p345d'de de aynı ya da benzer fark → BİLİNEN SINIR adayı (yeni tur açtırmaz; sayılarıyla yaz); (iii) KARARLA KABUL: §B'deki BİLİNEN SINIR satırlarından biri → yalnız sayının karar metniyle uyduğunu doğrula. Para / kapama kuralı gerekiyorsa 'KULLANICIYA SORULMALI' (ders 43; kuralı sen koyma).

KARAR METİNLERİ: `{DEVAM}/dk-{AD}-girdi.md` (AYNEN).

DEVİR NEDEN DURDU (ürün kuralı; kullanıcı 27.11.2026 11:39 UTC, AYNEN: "devir yapılırken bir sebeple duruyorya, nedenini kullanıcıya açıkça türkçe yazsın program, önerilerine ek olarak bunuda uygula."): devri durduran HER neden kullanıcıya açık Türkçe cümleyle yazılır; ikinci devirde ya da Devri Yenile'de devir durursa cümleyi OKU ve raporla.

BAŞ MİMAR YORUMLARI (değerlendir — karar metnine uyuyor mu):
- (1) Koşul daraltıldı: netleme bloğu artık yalnız şüpheli PARÇASI olan devir kartında çalışıyor; parçasız devir kartı t253-p345d'deki yoldan gidiyor. Beklenti: parçasız devir kartında t253-p345f = t253-p345d (her işlemde), şüpheli parçalı kartta t253-p345f = t253-p345e. Bu iki eşitliği bozan bir işlem / sıra var mı (bağlı / bağsız tahsilat, iade, kısmi iade, iadenin silinmesi, karşılıksız çek, iki bağlı tahsilat, aynı gün sırası — ders 31, Dönem Kilidi altında ve üstünde, taksit değişikliği, kart silme, ikinci devir, Devri Yenile, Geri Al)?
- (2) Aynı koşul Dönem Kilidi'nin bağlı tahsilat sınırı kullanımının geri alınmasını da yönetiyor. Parçasız devir kartında kilitli güne bağlı tahsilat / iade / düzenleme / silme: reddedilmesi gereken işlem geçiyor ya da geçmesi gereken reddediliyor mu (yanıt kodu + gövde + veri tabanı), t253-p345d ile aynı mı?
- (3) Testteki BİLİNEN FARK iddiaları (M45, P01 ve parçasız kartların 2028 taksit dağılımı) yalnız §B kararlarının kapsadığı farkları mı içeriyor; iddia, kararın söylemediği bir farkı (ör. cari kartı Gecikmiş'i 2028'de, rapor Toplam'ı, Mizan'ı) sessizce kabul ediyor mu?
- (4) Devirsiz dosyanın davranışı değişmemeli (t253-p345e = t253-p345f, devir satırı olmayan caride).
- (5) Mobil özet, Ekstre, Cari Mizanı, WhatsApp hedefi ve Devir Raporu borç sırasını okuyorsa parçasız devir kartında t253-p345d ile aynı mı?

NE ARA (her biri için raporda bir satır: denendi / denenmedi + betik):
(a) dk-p345e YÜKSEK-A hücreleri (N45, N47, N48, N49, N53, L03) ve 2.5.2 ile devredilmiş GERÇEK dosyada E5: iki TZ, t253-p345f'de devirli = devirsiz mi.
(b) Yorum (1)–(2): parçasız devir kartlarında t253-p345f ↔ t253-p345d EŞİTLİĞİ; parçalı kartlarda t253-p345f ↔ t253-p345e eşitliği (dk-p345d Y1 / Y9 / K1 / Y3 ve dk-p345e N01–N39 hücreleri). dk-p345e'nin `n-matris.mjs`'i başlangıç olabilir; AYIRT EDİCİ yeni hücreler ekle (ders 59).
(c) Yorum (3): testin BİLİNEN FARK listesini karar metinleriyle karşılaştır.
(d) Komşular (ders 10, 60): koşulun bütün okuyucuları (`git grep`); farklı bir ekranda t253-p345d'ye göre yeni fark.
YÖNTEM: prensip §3 — her bulgu GERÇEK programda betikle zorla üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; programın API'si; sahte saat `config.now` — ders 13), çıktıda sayı VE veri tabanındaki kayıt (ders 3); HER bulguda DEVİRSİZ EŞ ve t253-p345d karşılığı. Eski kodlar AYRI kopyalarda DİSKTE: `git worktree add --detach {K}/d t253-p345d`, `git worktree add --detach {K}/e t253-p345e`, gerekirse `git worktree add --detach {K}/v252 v2.5.2`; her kopyada `ln -s {ANA}/node_modules <kopya>/node_modules`; `git archive` KULLANMA; `TMPDIR={K}/tmp`; not defterin `{K}/` (ders 23, 25, 54). İKİ SAAT DİLİMİ: `TZ=UTC` ve `TZ=Europe/Istanbul` (ders 22). /dev/shm KULLANILMAZ; ağır koşudan önce `free -g` ve `cat /proc/loadavg` — 2 GB'ın altı / yük 4'ün üstü ise bekle; öldürülen koşu BELİRSİZ (ders 2). Koşular `bash {SP}/yuk-kilit.sh timeout -k 5 <sn> <komut>`; 30 dakikayı aşacak koşu parçalara bölünür. Tam `npm test`, kâhin koşucuları, mutabakat / güvenilirlik, uçtan uca yığını, farkın kendi testinin iki TZ / eski kod koşusu ANA OTURUMDA koşuldu ya da koşuluyor — YENİDEN KOŞMA (ÖZ ELEŞTİRİ (3)); yalnız kuşkuyu sınayan DAR betik. HEDEF SÜRE ~1 saat (program farkı tek koşul); 1,5 saati aşma; yetişmeyeni DENENMEYEN'e nedeniyle yaz. İLK YÜKSEK / ORTA bulguyu üretir üretmez rapor taslağına yaz + commit + yedek dalı. `pkill` / `killall` / joker `rm` YOK (ders 36). GIT_DIR / GIT_WORK_TREE VERME (ders 54). Disk 5 GB'ın altına düşmez.
KESİNTİYE KARŞI (kullanıcı 02.12.2026, AYNEN: "ortam kopmasına karşı çalışacak ajanlar iş bitince hep yüklesin"; 03.12.2026, AYNEN: "oertam kopması tam bir baş belası, bu yüzden ajanların biten işleri hemen kaydetmesi çok önemli değil mi"): rapor taslağın `{DEVAM}/dk-{AD}-rapor.md`, betiklerin ve ham çıktıların `docs/kanit/{KANIT_GUN}/dk-{AD}/` altında; HER bölüm / bulgu biter bitmez yalnız bu yolları commit et (`git add <yol>`; `-A` / `-u` / `commit -a` YOK — ders 44) ve kendi yedek dalına gönder: `git push origin HEAD:refs/heads/claude/ajan-253-dk-{AD}` (ağ hatasında 2 / 4 / 8 / 16 sn bekleyip en çok 4 kez; zorlama YOK). Programın ve testlerin dosyalarına commit YOK; çalışma dalına, master'a ve etiketlere PUSH YOK. Taslakta 'SÜREN KOŞU' satırı. Kendi arka plan işin sürerken rapor vermeden BİTİRME (`timeout 580 tail --pid=<pid> -f /dev/null` ile ön planda bekle; `sleep`li döngü yok). Commit iletisi sonunda TAM olarak şu iki satır (model adı HİÇBİR yerde yazılmaz):
  Co-Authored-By: Claude <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og
RAPOR (son iletin; aynı zamanda `{DEVAM}/dk-{AD}-rapor.md`): EN BAŞTA üç cümlelik sonuç ve AÇIK HÜKÜM: 't253-p345d'ye göre YENİ GERİLEME VAR / YOK'; her bulgu için sınıf (GERİLEME / ÖNCEDEN VAR / KARARLA KABUL) ve önem (YÜKSEK: kullanıcının gördüğü para sayısı, defter, devir tutarı, devirli ≠ devirsiz para sayısı, devrin haksız durması / geçmesi, kilit hatası; ORTA / DÜŞÜK: dar / görünüm), dosya:satır, betik yolu + çıktı (sayılarla; devirsiz eş, t253-p345d, t253-p345e, t253-p345f yan yana), kök neden, en küçük düzeltme önerisi; 'KULLANICIYA SORULMALI' (iki seçenek + öneri + sayılar; uç durumsa 'Uç durum böyle kalsın (BİLİNEN SINIR)'); NE ARA maddelerinin her biri için bir satır; BAŞ MİMAR YORUMLARI için değerlendirme; DOĞRULANMADI; DENENMEYEN; 'SONRAKİ SÜRÜME' (20.11 kuralı, AYNEN: "yapılan işlerde döngüye girmeyelim detaylara boğulup, programı yada kullanıcıyı etkileyemem hususları 2.5.1 sürümüne bırakalım" — 2.5.3'te de aynen). Okuduğun dosyaların listesi. Yedek dalının son commit'i (`git ls-remote origin claude/ajan-253-dk-{AD}`).
"""
YASAK_SOZ = ('opus', 'sonnet', 'haiku', 'fable', 'claude-')
for metin in (METIN, GIRDI):
    kucuk = metin.lower()
    for s in YASAK_SOZ:
        assert s not in kucuk.replace('claude/ajan', '').replace('claude.md', '').replace('claude <noreply', '').replace('claude.ai/code', '').replace('.claude/worktrees', '').replace('claude-session:', ''), f'yasak söz {s}'
_D = METIN.replace(f'dk-{AD}-', 'dk-?-').replace('dk-p345e/', 'dk-?/')
for r in ('p345f-rapor', 'p345f-istem', 'p345f-girdi', 'p345e-rapor', 'BM-253-', 'yedek-ana/', 'ANA YANIT'):
    assert r not in _D, f'düzeltme ajanının / ana oturumun işareti ({r})'
for ad, m in ((f'dk-{AD}-girdi.md', GIRDI), (f'dk-{AD}-istem.txt', METIN)):
    yol = f'{ANA}/{DEVAM}/{ad}'
    open(yol, 'w', encoding='utf-8').write(m)
    print(yol, len(m), 'karakter', m.count('\n') + 1, 'satır')
