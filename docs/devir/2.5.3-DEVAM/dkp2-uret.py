# -*- coding: utf-8 -*-
# 2.5.3 P2 + P2b DAR KONTROLÜ (dk-p2) — görev metni dk-p2-istem.txt, girdi dk-p2-girdi.md (ajan 'dk-p2', yedek dalı claude/ajan-253-dk-p2).
# Prensip §3 / §9 iskeleti: fark (t253-kucuk1 → t253-p2b = P2 + P2b paketleri; kâhin dizini test/bagimsiz HARİÇ) + karar metinleri AYNEN (planın C.0 ve P2 bölümü, B satırları,
# 2.5.2 iş listesinin P2 maddeleri ve karar satırları, S4 kararı — P2 girdisinin §1–§6'sı; 2.5.3 C / D karar satırları) + baş mimar yorumları ('değerlendir').
# VERİLMEZ (prensip §3): düzeltme ajanlarının görev metni, girdisinin karar DIŞI bölümleri (kâhin raporlarından alıntılar, sürücü özeti, P2 raporundan alıntılar), raporları,
# kanıtı, yedek dalları; D BM-253-P2-R / P2-YK / P2B-R / P2B-YK / P2B-SUR / KB2-R (raporların ve ana oturum koşularının okunması); 2.5.3 iş listesi ve KAYIT.
# Ana oturum, 13.12.2026. Önizleme: DENEME=1 python3 -I docs/devir/2.5.3-DEVAM/dkp2-uret.py (not defterine); gerçek: python3 -I ... (DEVAM klasörüne).
import os, subprocess

ANA = '/home/user/ofis---y-netimi'
DEVAM = 'docs/devir/2.5.3-DEVAM'
SP = '/root/destek-ortam'
DENEME = os.environ.get('DENEME') == '1'
CIKTI = '/tmp/claude-0/s/464153500745/scratchpad' if DENEME else ANA + '/' + DEVAM
KANIT_GUN = '2026-12-13'
AD = 'p2'


def git(*a):
    r = subprocess.run(['git', '-C', ANA, *a], capture_output=True, text=True)
    assert r.returncode == 0, ' '.join(a) + ': ' + r.stderr
    return r.stdout.strip()


UC = {'taban': '2b3282a3a', 'd3e': '5ec8fb376', 'kucuk1': '72e090251', 'p2b': '5323a7d62'}
for ad, sha in UC.items():
    assert git('rev-parse', f't253-{ad}^{{commit}}').startswith(sha), f't253-{ad} beklenen {sha} değil'
assert subprocess.run(['git', '-C', ANA, 'merge-base', '--is-ancestor', 't253-kucuk1', 't253-p2b'], capture_output=True).returncode == 0
assert git('rev-parse', 'origin/claude/ajan-253-p2b').startswith(UC['p2b']), 'p2b yedek dalı ucu değişmiş'

SUNUCU = {'client/assets/hof-tax.js', 'server/lib/devir/iletiler.mjs', 'server/lib/devir/plan-reader.mjs', 'server/lib/devir/plan.mjs', 'server/lib/devir/preflight.mjs',
          'server/lib/general-ledger.mjs', 'server/lib/vat-carry.mjs', 'server/routes/devir.mjs', 'server/routes/tax.mjs'}
gercek = set(y for y in git('diff', '--name-only', 't253-kucuk1', 't253-p2b', '--', '.', ':!docs', ':!test').split('\n') if y)
assert gercek == SUNUCU, 'P2 + P2b program farkının yolları değişmiş: ' + ', '.join(sorted(gercek ^ SUNUCU))
TESTLER = sorted(y for y in git('diff', '--name-only', 't253-kucuk1', 't253-p2b', '--', 'test', ':!test/bagimsiz').split('\n') if y)

L253 = f'{ANA}/docs/devir/2.5.3-IS-LISTESI.md'
IS3 = open(L253, encoding='utf-8').read().split('\n')


def satir(bas, im):
    s = [l for l in IS3 if l.startswith(bas)]
    assert len(s) == 1, f'{bas}: {len(s)} satır'
    assert im in s[0], (bas, im)
    return s[0]


def bolum(metin, bas, bitis):
    L = metin.split('\n')
    i = [k for k, s in enumerate(L) if s.startswith(bas)]
    assert len(i) == 1, (bas, len(i))
    j = next(k for k in range(i[0] + 1, len(L)) if L[k].startswith(bitis))
    return '\n'.join(L[i[0] + 1:j]).strip()


P2G = open(f'{ANA}/{DEVAM}/p2-girdi.md', encoding='utf-8').read()
PARCA = [
    ('Planın ortak kuralları (C.0) — docs/devir/2.5.3-PLAN-TASLAK.md satır 182–190', bolum(P2G, '## 1. Planın ortak kuralları', '## 2. ')),
    ('Planın P2 bölümü — docs/devir/2.5.3-PLAN-TASLAK.md satır 266–276', bolum(P2G, '## 2. Planın P2 bölümü', '## 3. ')),
    ('Planın B tablolarındaki P2 satırları (başlıklarıyla)', bolum(P2G, '## 3. Planın B tablolarındaki', '## 4. ')),
    ('Maddeler — docs/2.5.2-IS-LISTESI.md B bölümü (satır numarasıyla)', bolum(P2G, '## 4. Maddelerin', '## 5. ')),
    ('Soru / karar kayıtları — docs/2.5.2-IS-LISTESI.md C ve D bölümleri (satır numarasıyla; KULLANICI KARARLARI)', bolum(P2G, '## 5. İlgili soru', '## 6. ')),
    ('S4 kararı (yıl içi taşıma; 2.5.0 — docs/devir/2.5.0-DEVAM/c7b-istem.txt satır 36 ve 47)', bolum(P2G, '## 6. S4 kararı', '## 7. ')),
]
for _, m in PARCA:
    # 2.5.2 iş listesinin AYNEN satırları geçmiş kanıt yollarını (ana yedek dalı) anar — OKUMA listesi onları yasaklar; 2.5.3 düzeltme turunun raporu anılmaz.
    assert m and 'p2-rapor' not in m and 'p2b-rapor' not in m, 'karar metninde düzeltme turu işareti'
KARAR253 = [
    satir('- KB2-1…6 (', 'SORULDU'),
    satir('- BM-253-SORU-1 (', 'hepsinde önerin'),
    satir('- BM-253-P2-OKU (', 'BAŞ MİMAR OKUMASI'),
    satir('- S-P2-ESKI-B (', '2.5.2'),
    satir('- BM-253-SORU-6 (', 'hepsinde önerin'),
    satir('- S-K2DUS-1 (', 'iki yıl önceki Aralık'),
    satir('- S-K32-TEYIT (', 'güncel kilit'),
    satir('- BM-253-SORU-8 (', 'hepsinde önerin'),
    satir('- BM-253-P2B-0 (', 'P1b'),
]
for k in KARAR253:
    for yasak in ('yedek-ana/', 'ANA YANIT', 'p2-rapor', 'p2b-rapor'):
        assert yasak not in k, (k[:60], yasak)

GIRDI = '\n'.join([f'# DAR KONTROL P2 + P2b — KARAR METİNLERİ (AYNEN; üretici {DEVAM}/dkp2-uret.py)', '',
                   'Bu dosyadaki her metin kullanıcıya gösterilmiş plan / karar metnidir; dayanağın bunlar ve programın kendisi.', ''] +
                  [x for i, (b, m) in enumerate(PARCA, 1) for x in (f'## {i}. {b}', '', m, '')] +
                  [f'## {len(PARCA) + 1}. 2.5.3 soru / karar kayıtları — docs/devir/2.5.3-IS-LISTESI.md C ve D (AYNEN; KULLANICI KARARLARI ve BAŞ MİMAR OKUMASI)', '',
                   '\n\n'.join(KARAR253), ''])

ONCE = ("ÖNCE oku: `CLAUDE.md` (anayasa, test kuralı, dersler 1–60 — özellikle 5, 6, 10, 13, 22, 31, 43, 53, 59, 60; Açık iş'teki 'DEVİR NEDEN DURDU' ürün kuralı; Verimlilik 'ÖZ "
        "ELEŞTİRİ'), `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (TAMAMI — §3 senin kuralların), `docs/devir/DEVIR-PLANI.md` (KDV ve ön denetim bölümleri), "
        "`docs/erp/MUHASEBELESTIRME-KURAL-KITABI.md` (KDV mahsubu, 190 / 191 / 391 / 360, iade, devir — gereken bölümler), karar metinleri dosyası "
        f"`{DEVAM}/dk-{AD}-girdi.md` (TAMAMI). OKUMA (bağımsızlık — prensip §3; yalnız farkı, kararları, planı ve programın kendisini kullan): düzeltme ajanlarının ve öbür "
        f"ajanların görev metinleri, girdileri, raporları ve üreticileri (`{DEVAM}/` altında HER dosya — bu görev metni, karar metinleri dosyan ve kendi rapor dosyan HARİÇ; "
        "`docs/devir/2.5.2-DEVAM/**`, `docs/devir/2.5.1-DEVAM/**`), 2.5.3 iş listesi ve KAYIT dosyası (`docs/devir/2.5.3-IS-LISTESI*.md` — gereken kararlar girdi dosyanda "
        "AYNEN), kâhin dizini ve sürücüleri (`test/bagimsiz/**` — kâhinin kendisi; farka girmez), kanıtlar (`docs/kanit/` altında bütün günler — farkı `':!docs'` ile al; "
        "düzeltme turlarının kanıt klasörleri farkta görünür, AÇMA; kendi klasörün HARİÇ), ajanların yedek dalları (`claude/ajan-253-*` — kendi dalın HARİÇ), ana oturumun yeniden "
        "koşu ve ölçüm kanıtı (yedek dalı `claude/ajan-253-ana`, `/root/destek-ortam/ana-*`), öbür ajanların klasörleri (`/root/destek-ortam/` altında kendi klasörünün DIŞINDAKİ "
        "her şey — `pw-1194`, `yuk-kilit.sh` ve kilitler kullanılır), çalışma ağaçları (`/home/user/ofis---y-netimi/.claude/worktrees/**` — kendi ağacın HARİÇ). Farktaki TEST "
        "dosyalarını (yeni testler, beklentisi değişen testler, fixture'lar) OKURSUN — onlar incelemenin konusu; yorumlarındaki gerekçeyi kanıt sayma, davranışı programda kendin "
        "üret.")

AGAC = (f"kendi ağacında (worktree) `git checkout -q --detach t253-p2b` ve `git log --oneline -1` ile doğrula ({UC['p2b']} — P2b paketinin ucu); FARKIN TABANI t253-kucuk1 "
        f"({UC['kucuk1']} — çalışma dalının kodu: v2.5.2'nin kodu t253-taban ({UC['taban']}) + Dalga 0 paketleri + DZ1 + H1 / H1b + kâhin bakımları + küçük düzeltme turu 1; "
        f"KDV / devir dosyalarına t253-taban'dan bu yana Dalga 0 dokundu); `ln -s {ANA}/node_modules node_modules` (`npm ci` YOK).")

K = f'{SP}/dk-{AD}'
YONTEM = (f"YÖNTEM: prensip §3 — her bulgu GERÇEK programda betikle zorla üretilir (`HUKUK_LICENSE_URL=http://127.0.0.1:9`; gerçek dış servis YOK; programın API'si ya da ekranı; "
          f"sahte saat `config.now` — ders 13), çıktıda sayı (KDV Özeti satırları, mahsup fişinin 191 / 391 / 190 / 360 tutarları, devir ön denetiminin durdurur / uyarı listesi, "
          f"yevmiye satırları) VE veri tabanındaki kayıt (ders 3). Eski kod AYRI kopyada DİSKTE: P2 + P2b'den önceki kod `git worktree add --detach {K}/eski t253-kucuk1`; "
          f"yayındaki 2.5.2'nin kodu `git worktree add --detach {K}/v252 t253-taban` (2.5.2 ile DEVREDİLMİŞ dosya o sürümün GERÇEK koduyla API'den üretilir — test kuralı; sonra "
          f"yeni kod AYNI veri klasörünün KOPYASIYLA açılır); her kopyada `ln -s {ANA}/node_modules <kopya>/node_modules`; en çok İKİ eski kopyayı aynı anda tut, biri bitince "
          "`git worktree remove` zorlamasız (ders 23, 54; `git archive` KULLANMA — etiketler görünmez); test geçici dosyaları "
          f"`TMPDIR={K}/tmp`; not defterin BENZERSİZ: `{K}/` (ders 25). İKİ SAAT DİLİMİ: yıl / ay sınırı içeren her betik `TZ=UTC` ve `TZ=Europe/Istanbul` ile (ders 22). "
          "BELLEK GRUBU: ana oturumun ve bütün ajanların süreçleri TEK bellek grubunu paylaşır (~13,7 GB) ve `/dev/shm` bu sınıra sayılır — `/dev/shm` KULLANILMAZ; ağır koşudan "
          "önce `free -g` ve `cat /proc/loadavg` okunur, kullanılabilir bellek 2 GB'ın altında ya da yük 4'ün üstündeyse ağır koşu BAŞLATILMAZ (tek seferlik bekle); öldürülen "
          "koşu ('Killed', sinyal 9) BELİRSİZ sayılır, yeniden koşulur (ders 2). Koşular `bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 <sn> <komut>` (ölçüm kilidini "
          "paylaşılan alır; çıkış 75 = bir ölçüm sürdü, sonra yeniden koş); 30 dakikayı aşacak koşu ≤ 30 dk'lık parçalara bölünür (kullanıcı 02.12, AYNEN: \"kapsayıcı kopmasına "
          "önlem olarak sen ve ajanlar 30 dakikayı geçecek testleri bölerek yapın\"). Tam `npm test` YOK. ANA OTURUMUN / CI'NİN KOŞULARI (CLAUDE.md ÖZ ELEŞTİRİ (3)): farkın yeni ve "
          "değişen testleri (iki TZ, eski kod kırmızısı, mutantlar), kâhin koşucuları (muhasebe kâhini ve sürücüsü dahil), hız ölçümü (100 binlik veride KDV yolları ve devir "
          "adımları), tam `npm test`, mutabakat / güvenilirlik testleri ve ci.yml'nin uçtan uca senaryoları ana oturumda ve CI'de koşuldu ya da koşulacak — bunları toptan YENİDEN "
          "KOŞMA; yalnız bir kuşkuyu sınayan ya da bir bulguyu zorla üreten DAR betik / tek test koş (bulgunun eski kodda durumu için de yalnız o betik). Zamanını farkı okumaya, "
          "`git grep` komşu taramasına ve bulguyu üretmeye ayır. HEDEF SÜRE ~2,5 saat (fark: 9 program dosyası, ~400 satır; KDV yürüyüşü ve devir ön denetimi): 3,5 saati aşma; "
          "yetişmeyen maddeleri DENENMEYEN'e nedeniyle yaz. İLK YÜKSEK / ORTA bulguyu üretir üretmez rapor taslağına yaz + commit + yedek dalı (ana oturum düzeltme turunu "
          "hazırlamaya başlar). `pkill` / `killall` / joker `rm` YOK; yalnız kendi tam yolun silinir (ders 36). GIT_DIR / GIT_WORK_TREE VERME (ders 54). Disk 5 GB'ın altına düşmez.")

KESINTI = (f"KESİNTİYE KARŞI (kullanıcı 02.12.2026, AYNEN: \"ortam kopmasına karşı çalışacak ajanlar iş bitince hep yüklesin\"; 03.12.2026, AYNEN: \"oertam kopması tam bir baş "
           f"belası, bu yüzden ajanların biten işleri hemen kaydetmesi çok önemli değil mi\"): kapsayıcı DİSKİYLE birlikte yenilenebilir. Rapor taslağın `{DEVAM}/dk-{AD}-rapor.md`, "
           f"betiklerin ve ham çıktıların `docs/kanit/{KANIT_GUN}/dk-{AD}/` altında; HER bölüm / bulgu biter bitmez yalnız bu yolları commit et (`git add <yol>`; "
           f"`-A` / `-u` / `commit -a` YOK — ders 44) ve kendi yedek dalına gönder: `git push origin HEAD:refs/heads/claude/ajan-253-dk-{AD}` (ağ hatasında 2 / 4 / 8 / 16 sn "
           "bekleyip en çok 4 kez; zorlama YOK). Programın ve testlerin dosyalarına commit YOK; çalışma dalına, master'a ve etiketlere PUSH YOK. Taslakta 'SÜREN KOŞU' satırı (koşu "
           "adı, başlangıç saati, çıktı yolu) koşu başlarken yazılır, bitince sonuçla değiştirilir. Kendi arka plan işin sürerken rapor vermeden BİTİRME — uzun koşuyu arka planda "
           "başlattıysan bitişini ÖN PLANDA bekle (`timeout 580 tail --pid=<pid> -f /dev/null`, gerekirse art arda), `sleep`li boş döngü kurma. Commit iletisi sonunda TAM olarak "
           "şu iki satır (model adı HİÇBİR yerde yazılmaz):\n  Co-Authored-By: Claude <noreply@anthropic.com>\n  Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og")

RAPOR = (f"RAPOR (son iletin; aynı zamanda `{DEVAM}/dk-{AD}-rapor.md`): EN BAŞTA üç cümlelik sonuç; her bulgu için sınıf (YÜKSEK / ORTA / DÜŞÜK — ölçü: deftere / KDV "
         "beyanına / mahsup fişine / devire giden tutar ya da kullanıcının gördüğü para sayısı yanlış olabiliyorsa, devir haksız durabiliyor ya da durması gerekirken geçebiliyorsa, "
         "kayıt kullanıcı fark etmeden değişebiliyorsa YÜKSEK; yanlış ama dar / kendiliğinden düzelen ya da görünümse ORTA / DÜŞÜK — CLAUDE.md ÖZ ELEŞTİRİ (1)), madde (NE ARA "
         "harfi / komşu), dosya:satır, betik yolu + çıktı (sayılarla), kök neden, eski kodda durum (GERİLEME mi, önceden var mı — t253-kucuk1; gerekirse t253-taban), en küçük "
         "düzeltme önerisi; KDV / kapama / devir kuralı gerekiyorsa 'KULLANICIYA SORULMALI' (iki seçenek + öneri + sayılar + 'yaygın programlarda nasıl' satırı yalnız belgesini "
         "okuduysan; uç durumsa 'Uç durum böyle kalsın (BİLİNEN SINIR)'; ders 43 — kuralı sen koyma); NE ARA maddelerinin her biri için bir satır (denendi / denenmedi + betik); "
         "BAŞ MİMAR YORUMLARI için değerlendirme (uyuyor / uymuyor + neden); sonra DOĞRULANMADI ve DENENMEYEN; 'SONRAKİ SÜRÜME' (programı / kullanıcıyı etkilemeyenler — 20.11 "
         "kuralı, AYNEN: \"yapılan işlerde döngüye girmeyelim detaylara boğulup, programı yada kullanıcıyı etkileyemem hususları 2.5.1 sürümüne bırakalım\" — 2.5.3'te de aynen; "
         "önerdiğin YENİ denetim / uyarı / özellik de buraya — ÖZ ELEŞTİRİ (4)). Bulgu yoksa açıkça 'YÜKSEK / ORTA YOK'. Okuduğun dosyaların listesi (bağımsızlık denetimi için). "
         f"Yedek dalının son commit'i (`git ls-remote origin claude/ajan-253-dk-{AD}`).")

TEST_LISTESI = ', '.join(f'`{t}`' for t in TESTLER)

METIN = f"""Sen DestekOfis projesinde bağımsız DAR KONTROL P2 incelemecisisin — 2.5.3'ün KDV devri paketleri P2 ve P2b: (P2) önceki yılın mahsubundan SONRA girilen, İndirilecek KDV'yi azaltan kayıtların yıl sınırında ele alınışı (yeni yılın mahsubuna katılmaz; yalnız Aralık mahsubu ayrı satırla düşer; 'Mahsuptan Sonra Değişti'; KDV Özeti / mahsup listesi / ön izleme / devir ön denetimi ve devir planı TEK yürüyüşü okur) ve devir ön denetiminin KDV iletileri; (P2b) iki yıl ve daha eski yılın azalışı (K−2), 2.5.2 ile ZATEN devredilmiş dosyadaki açılış artığı, KDV dahil tutarla girilen kalemsiz iadenin matrah / KDV bölmesi.

{ONCE}

KAPSAM (DURMA KURALI — yalnız bu fark ve onun komşuları): depo {ANA}; {AGAC} FARK: `git diff t253-kucuk1..t253-p2b -- . ':!docs' ':!test/bagimsiz'` — program: `server/lib/vat-carry.mjs` (yeni: yıl sınırlı taşıma yürüyüşü, açılış artığı), `server/routes/tax.mjs` (mahsup listesi / ön izleme / KDV Özeti / Sırayla Mahsup), `server/lib/devir/preflight.mjs`, `server/lib/devir/plan.mjs`, `server/lib/devir/plan-reader.mjs`, `server/lib/devir/iletiler.mjs`, `server/routes/devir.mjs`, `server/lib/general-ledger.mjs` (DEFTER), `client/assets/hof-tax.js`; testler (yeni ve beklentisi DEĞİŞEN): {TEST_LISTESI}. `test/kf-guncel-kilit-253.p1b-bekliyor.mjs` bilerek npm deseninin DIŞINDA (aşağıda BAŞ MİMAR YORUMU (P2-b)). Kâhin dizini (`test/bagimsiz/**`) farka GİRMEZ ve OKUNMAZ.

KARAR METİNLERİ: `{DEVAM}/dk-{AD}-girdi.md` (AYNEN; kullanıcıya gösterildi) — planın C.0 ve P2 bölümü, B satırları, 2.5.2 iş listesinin P2 maddeleri ve karar kayıtları, S4 kararı, 2.5.3'ün KB2-1…6 soruları ve yanıtları (BM-253-SORU-1), BAŞ MİMAR OKUMASI (BM-253-P2-OKU), S-P2-ESKI-B / S-K2DUS-1 / S-K32-TEYIT ve yanıtları (BM-253-SORU-6 / -8), P2b'nin kapsam kaydı (BM-253-P2B-0). Önceden yazılmış sayılar (kabul tablosu) varsa onlar KÂHİN'dir — programın çıktısını onlarla karşılaştır; program koduna bakarak beklenen türetme (ders 5).

DEVİR NEDEN DURDU (ürün kuralı; kullanıcı 27.11.2026 11:39 UTC, AYNEN: "devir yapılırken bir sebeple duruyorya, nedenini kullanıcıya açıkça türkçe yazsın program, önerilerine ek olarak bunuda uygula."): devri durduran HER neden (ön denetim, hesap tutarsızlığı, uygulama hatası, geri alma / yenileme reddi) kullanıcıya açık Türkçe cümleyle yazılır — ne oldu (kayıt / cari / tutar / tarih), devir neden duruyor, ne yapmalı, nereye gidilecek; iç kod / İngilizce ileti yok; birden çok neden birlikte; Devir Raporu'nda da. Bu farkın eklediği / değiştirdiği HER KDV iletisini (ön denetim, mahsup reddi, uyarılar, KDV Özeti notları) bu ölçüyle oku ve raporda cümleleri AYNEN yaz.

BAŞ MİMAR YORUMLARI (değerlendir — karar metnine uyuyor mu; kullanıcıya gösterilir, değiştirebilir):
- (P2-a) P2b'nin alanı dışında tek satırlık değişiklik `server/lib/devir/plan-reader.mjs`'te KABUL edildi (açılış artığının devir planında okunması). Bu satır devir planının başka okuyucularını (Devir Raporu, geri alma / yenileme, arşiv) etkiliyor mu; plan ile ön denetim aynı sayıyı mı görüyor?
- (P2-b) KB2-6 = B / S-K32-TEYIT = A'nın (Kapatılacak Fatura bağında güncel kilit tarihi bağın gününü kapsar mı) program tarafı başka bir paketin dosyasına (taksit / yükümlülük kuyruğu) düştüğü için bu pakette KODLANMADI; o paketin ikinci turuna (P1b) gidiyor. Testi `test/kf-guncel-kilit-253.p1b-bekliyor.mjs` adıyla npm deseninin dışında bekliyor (bugün bir iddiası beklenen biçimde kırmızı). Bu fark o kuralın bugünkü (eski) davranışını kötüleştiriyor mu — yani P2 / P2b ile kilit ↔ bağ ↔ KDV yürüyüşü arasında yeni bir tutarsızlık doğuyor mu? (Kuralın kendisini bulgu sayma; P1b'de.)
- (P2-c) Kalemsiz iade bölmesi (KB2-4 = A): KDV dahil tutardan matrah önce yuvarlanır, KDV = toplam − matrah. Bu kural iade faturasının BÜTÜN yazım yollarında (form, düzenleme, e-Belge, toplu / Excel yolu varsa, devirde arşivden okunan iade) aynı mı uygulanıyor; kalemli iade ve normal fatura değişmedi mi (eski kodla aynı sayılar)?
- (P2-d) Ders 60 komşuluğu: fark `server/lib/general-ledger.mjs`'e (defter) dokunuyor → mutabakat / güvenilirlik testleri ana oturumun birleşim adayında koşar; sen yalnız farkın defter satırlarını (hangi hesaba, hangi tarihle, hangi açıklamayla) KDV mahsubu ve iade için eski kodla karşılaştır.
- (P2-e) Beklentisi DEĞİŞEN eski testler (c7b, devir-son-o1, kdv-ozeti-*, kta2, son-mm1): her değişiklik bir karar metnine dayanıyor mu (hangisi)? Dayanağı olmayan beklenti değişikliği = programı teste uydurma (ders 40) — bulgu.
- (P2-f) Tek hesap ilkesi: mahsup listesi, ön izleme, KDV Özeti, devir ön denetimi ve devir planı aynı yürüyüşü okuyor (kod yorumlarına göre). Aynı veride beşinin gösterdiği devreden / ödenecek / düşülen azalış sayılarını yan yana koy — biri ayrışıyor mu?

NE ARA (her biri için raporda bir satır: denendi / denenmedi + betik):
(a) YIL SINIRI (K−1): Aralık K mahsup edildi → K'ye ait İndirilecek KDV'yi azaltan kayıt (alış iadesi, alış faturası düzeltmesi / silme, KDV İndirim Dönemi değişikliği) mahsuptan SONRA girilir → Ocak K+1 mahsubu, ön izleme, KDV Özeti, mahsup listesi ('Mahsuptan Sonra Değişti'), devir ön denetimi. Aralık Geri Al + yeniden mahsup → ayrı satır, dönem etiketi, 191 / 360 / 190. Azalış Aralık DIŞI bir ayda mı, Aralık'ın kendisinde mi, birden çok ayda mı — her biri.
(b) K−2 / K−3: iki ve daha fazla yıl önceki azalış; reddin ay listesi ve cümlesi (hangi ay geri alınmalı); birleşik K−2 + K−1; Dönem Kilidi azalışın ayını / Aralık'ı kapsıyorken (kilit tarihi azalıştan ÖNCE / SONRA).
(c) 2.5.2 İLE DEVREDİLMİŞ DOSYA (S-P2-ESKI-B = A): t253-taban'ın GERÇEK koduyla kur → mahsup et → 2.5.2 ile devret → yeni kodla aç: Ocak mahsubu, KDV Özeti, 191 / 360, devir ön denetimi (ikinci devir); 2.5.2'den gelen dosyada açılış artığı İKİ KEZ düşülüyor mu ya da hiç düşülmüyor mu; açılış artığı olmayan 2.5.2 dosyasında davranış eski kodla aynı mı.
(d) KALEMSİZ İADE (P2-c): KDV dahil tutar × oran (%1 / %10 / %20, tevkifatlı varsa) × kuruş yuvarlamasının sınır değerleri (x,xx5); defterdeki 191 / 391 ve cari tutarı; KDV Özeti'nin iade satırı; eski kodla fark yalnız bölmede mi.
(e) SIRAYLA MAHSUP ET ve GERİ AL: yıl sınırında sırayla mahsup; arada azalış girilmiş yıl; mahsubu ters kaydetme (iptal) sonrası yürüyüş; iki kişi aynı anda (iki istek — çift fiş var mı, veri tabanından say).
(f) DEVİR ÖN DENETİMİ İLETİLERİ: yukarıdaki her durumda devir duruyor mu / geçiyor mu, cümle DEVİR NEDEN DURDU ölçüsüne uyuyor mu, Devir Raporu'nda aynı neden var mı; uyarı ile durdurur ayrımı karar metniyle uyuşuyor mu.
(g) SAAT DİLİMİ VE TARİH: 31.12 / 01.01 sınırında kayıt, mahsup tarihi ayın son günü, Europe/Istanbul ile UTC'de ay anahtarı (ders 13, 22); bugün ≠ yıl sonu (sahte saat ile Ocak ortası, Aralık ortası).
(h) TESTLER: yeni testler eski kodda (t253-kucuk1) BEKLENEN NEDENLE kırmızı mı (ders 7, 38; eski kopyaya YALNIZ yeni test dosyası + fixture — ders 51; beklentisi değişen testin değişikliği testin kendisinde → eski kopyaya ESKİ test); ders 59 — kabul sayıları olası yanlış yolların (azalışı Ocak'a katan, K−2'yi düşmeyen, matrahı önce yuvarlamayan, açılış artığını iki kez sayan) her birinde FARKLI mı; 'hangi yanlış kod bu testi geçerdi?'
(i) KOMŞULAR (ders 10): `git grep` ile yürüyüşün ve değişen işlevlerin (taxOf, vatOffsetLines, vatCarryAt, vatCarryWalk, vatOpeningResidue, ön denetimin KDV denetimi, devir planının KDV kalemi) BÜTÜN çağıranları — Vergi Ödemesi (360 bakiyesi, aşım uyarısı), Gelir Tablosu / Bilanço, Mizan, Yevmiye, Anlık Durum, mobil özet varsa; her biri yeni kodla aynı / beklenen sayıyı gösteriyor mu (tek tek, dar betik).
(j) YETKİ: Muhasebe rolü ve vergi yetkisi olmayan kullanıcı — KDV Özeti / mahsup / ön izleme yanıtları ve devir ön denetimi eski kodla aynı yetki davranışında mı.
NE ARA (genel): prensip §3 listesi — iki kişi aynı anda, yarıda kesilme, eski sürümden gelen veri, sıra değiştir (kayıt önce / mahsup önce), sil + aynı ayı yeniden mahsup et, gün / ay / yıl dönümü.
{YONTEM}
{KESINTI}
{RAPOR}
"""

YASAK_SOZ = ('opus', 'sonnet', 'haiku', 'fable', 'claude-')
for metin in (METIN, GIRDI):
    kucuk = metin.lower()
    for s in YASAK_SOZ:
        assert s not in kucuk.replace('claude/ajan', '').replace('claude.md', '').replace('claude <noreply', '').replace('claude.ai/code', '').replace('.claude/worktrees', '').replace('claude-session:', ''), f'yasak söz {s}'
_D = METIN.replace(f'dk-{AD}-', 'dk-?-')
for r in ('p2-rapor', 'p2b-rapor', 'p2-istem', 'p2b-istem', 'p2b-girdi', 'p2-surucu', 'p2b-surucu', 'yedek-ana/', 'ANA YANIT', 'BM-253-P2-R', 'BM-253-P2B-R', 'BM-253-P2-YK', 'BM-253-P2B-YK'):
    assert r not in _D, f'düzeltme ajanının / ana oturumun dosya adı ({r})'
# girdideki AYNEN satırlardan yalnız BM-253-P2B-0 düzeltme turunun görev metni adlarını anabilir (OKUMA listesi yasaklar)
_G = GIRDI.replace(KARAR253[-1], '')
for r in ('p2-rapor', 'p2b-rapor', 'BM-253-P2-YK (', 'BM-253-P2B-YK ('):  # BM-253-SORU-6 kullanıcı kararı BM-253-P2-R (1)'i anar (karar) — izinli
    assert r not in _G, f'girdide düzeltme turu / ana oturum işareti ({r})'
for ad, m in ((f'dk-{AD}-girdi.md', GIRDI), (f'dk-{AD}-istem.txt', METIN)):
    yol = f'{CIKTI}/{ad}'
    open(yol, 'w', encoding='utf-8').write(m)
    print(yol, len(m), 'karakter', m.count('\n') + 1, 'satır')
