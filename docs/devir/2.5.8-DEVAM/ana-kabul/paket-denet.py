#!/usr/bin/env python3
"""ANA OTURUMUN KABUL ARACI (2.5.8). Bir ajan paketini, ajanın raporuna bakmadan denetler.

  python3 -I paket-denet.py <ad> [--adim fark,yeni,eski] [--taban <sha>] [--tz UTC,Europe/Istanbul] [--yalniz <dosya,dosya>]

fark : commit satırları (imza, model adı), dokunulmaması gereken dosya, göç, atlanan test, özel bilgi / anahtar izi, rapor.
yeni : yeni ya da değişen testler paketin kendi kodunda, her saat diliminde.
eski : aynı testler TABAN kodunda; kırmızı beklenir, kırmızının iletisi okunur (ders 38).
Ağaçlar <not>/kabul258/<ad>/{yeni,eski}; bitince `--adim temizle` ile yalnız bu iki ağaç kaldırılır.
"""
import argparse, os, re, subprocess, sys, time

DEPO = '/home/user/ofis---y-netimi'
NOT = '/tmp/claude-0/s/464153500745/scratchpad/kabul258'
CALISMA = 'origin/claude/epic-thompson-w0lc2l'
YUK = '/root/destek-ortam/yuk-kilit.sh'

ap = argparse.ArgumentParser()
ap.add_argument('ad'); ap.add_argument('--adim', default='fark,yeni,eski'); ap.add_argument('--taban', default='')
ap.add_argument('--tz', default='UTC,Europe/Istanbul'); ap.add_argument('--yalniz', default=''); ap.add_argument('--dal', default='')
A = ap.parse_args(); ADIM = A.adim.split(',')

def sh(*k, cwd=DEPO, hata=True):
    r = subprocess.run(k, cwd=cwd, capture_output=True, text=True)
    if hata and r.returncode: sys.exit(f"HATA: {' '.join(k)}\n{r.stderr[:800]}")
    return r.stdout

dal = A.dal or f'claude/ajan-258-{A.ad}'
sh('git', 'fetch', '-q', 'origin', f'refs/heads/{dal}'); SHA = sh('git', 'rev-parse', 'FETCH_HEAD').strip()
TABAN = A.taban or sh('git', 'merge-base', SHA, CALISMA).strip()
KOK = f'{NOT}/{A.ad}'; os.makedirs(f'{KOK}/tmp', exist_ok=True)
print(f'■ {A.ad}: taban {TABAN[:9]} → {SHA[:9]} ({dal})')
durum = [x.split('\t') for x in sh('git', 'diff', '--name-status', '-M', TABAN, SHA).splitlines()]
dosyalar = [x[-1] for x in durum]
testler = [x[-1] for x in durum if x[0][0] in 'AMR' and re.match(r'test/(?!bagimsiz/|e2e/).*\.test\.mjs$', x[-1])]
if A.yalniz: testler = [x for x in A.yalniz.split(',') if x]

if 'fark' in ADIM:
    kusur = []
    for satir in sh('git', 'log', '--format=%H%x1f%s%x1f%B%x1e', f'{TABAN}..{SHA}').split('\x1e'):
        if not satir.strip(): continue
        h, konu, govde = satir.strip('\n').split('\x1f')
        print('  ', h[:9], konu[:150])
        if 'Co-Authored-By: Claude <noreply@anthropic.com>' not in govde: kusur.append(f'{h[:9]} imza satırı eksik ya da farklı')
        if 'Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og' not in govde: kusur.append(f'{h[:9]} oturum satırı eksik')
        if re.search(r'\b(opus|sonnet|haiku|fable)\b|claude-[a-z]+-\d', govde, re.I): kusur.append(f'{h[:9]} iletide model adı')
    YASAK = r'^(CLAUDE\.md|CHANGELOG\.md|docs/devir/.*IS-LISTESI.*|docs/devir/2\.5\.8-PLAN\.md|docs/kilavuz/.*|client/kilavuz/.*|test/bagimsiz/.*|server/lib/licen[sc]e.*|server/lib/lisans.*|tools/release.*|\.github/workflows/release\.yml)$'
    for x in durum:
        yol = x[-1]
        if re.match(YASAK, yol): kusur.append(f'dokunulmaması gereken dosya: {yol}')
        if re.search(r'migrations\.mjs$', yol): kusur.append(f'GÖÇ dosyası değişmiş: {yol} (yalnız Teklif 71 ve Değersiz 72)')
        if re.search(r'server/lib/update|server/supervisor', yol): kusur.append(f'güncelleyici değişmiş: {yol} (yalnız devir-sayi, ET-56)')
        if x[0] == 'D': kusur.append(f'SİLİNEN dosya: {yol}')
    ek = [(d, s[1:]) for d, s in ((m, l) for m in dosyalar for l in sh('git', 'diff', '-U0', TABAN, SHA, '--', m).splitlines()) if s.startswith('+') and not s.startswith('+++')]
    cik = [(m, l[1:]) for m in dosyalar if m.startswith('test/') for l in sh('git', 'diff', '-U0', TABAN, SHA, '--', m).splitlines() if l.startswith('-') and not l.startswith('---')]
    IZLER = [('atlanan / yalnız test', r'\b(test|it|describe)\.(skip|only|todo)\b|\bskip:\s*true|\btodo:\s*true'), ('e-posta', r'[\w.+-]+@(?!example\.|noreply|anthropic\.com|ornek\.|test\.|destekofis\.)[\w-]+\.[a-z]{2,}'),
             ('telefon', r'(?<!\d)(?:\+?90|0)?\s?5\d{2}[ .-]?\d{3}[ .-]?\d{2}[ .-]?\d{2}(?!\d)'), ('gizli anahtar', r'BEGIN [A-Z ]*PRIVATE KEY|\bEAA[A-Za-z0-9]{20,}|\bsk-[A-Za-z0-9]{16,}|service_role'),
             ('model adı', r'\b(opus|sonnet|haiku|fable)\b|claude-(opus|sonnet|haiku|fable)'), ('gerçek servis', r'https://(graph\.facebook\.com|[a-z0-9-]+\.supabase\.co|[a-z0-9.-]+\.edmbilisim)')]
    IZINLI = {'05001112233', '05321234567', '05321112233', '05367715055', '905001112233', '905321234567', '905321112233', '5321234567', '5001112233', '5321112233'}
    for ad, desen in IZLER:
        bul = [(m, l) for m, l in ek for g in [re.search(desen, l, re.I if ad == 'model adı' else 0)] if g and not (ad == 'telefon' and re.sub(r'\D', '', g.group(0)) in IZINLI)]
        if bul:
            print(f'   BAK · {ad}: {len(bul)} satır'); [print(f'      {m}: {l.strip()[:170]}') for m, l in bul[:6]]
    beklenti = [(m, l) for m, l in cik if re.search(r'assert|equal|ok\(|deepEqual|match\(', l)]
    print(f'   değişen dosya {len(dosyalar)} · eklenen satır {len(ek)} · testlerden ÇIKARILAN beklenti satırı {len(beklenti)}')
    for m, l in beklenti[:25]: print(f'      − {m}: {l.strip()[:190]}')
    for x in durum: print('   ', x[0].ljust(5), ' '.join(x[1:]))
    rapor = f'docs/devir/2.5.8-DEVAM/{A.ad}/RAPOR.md'
    boy = len(sh('git', 'show', f'{SHA}:{rapor}', hata=False)); print(f'   rapor {rapor}: {boy or "YOK"} karakter')
    print('   KUSUR:' if kusur else '   kusur yok'); [print('     ✗', k) for k in kusur]

def agac(ad, sha):
    yol = f'{KOK}/{ad}'
    if os.path.isdir(yol):
        if sh('git', 'rev-parse', 'HEAD', cwd=yol).strip() == sha: return yol
        sh('git', 'worktree', 'remove', '--force', yol)
    sh('git', 'worktree', 'add', '-q', '--detach', yol, sha); os.symlink(f'{DEPO}/node_modules', f'{yol}/node_modules')
    return yol

def kos(yol, tz, dosya):
    ortam = {**os.environ, 'HUKUK_LICENSE_URL': 'http://127.0.0.1:9', 'TMPDIR': f'{KOK}/tmp', 'TZ': tz, 'PLAYWRIGHT_BROWSERS_PATH': '/root/destek-ortam/pw-1194'}
    ortam.pop('GIT_DIR', None); ortam.pop('GIT_WORK_TREE', None); t = time.time()
    try: r = subprocess.run(['bash', YUK, 'node', '--disable-warning=ExperimentalWarning', '--test', '--test-reporter=tap', dosya], cwd=yol, env=ortam, capture_output=True, text=True, timeout=1500); c, kod = r.stdout + r.stderr, r.returncode
    except subprocess.TimeoutExpired as e: c, kod = (e.stdout or b'').decode() if isinstance(e.stdout, bytes) else (e.stdout or ''), 'SÜRE'
    s = {k: int(v) for k, v in re.findall(r'^# (tests|pass|fail|cancelled|skipped|todo) (\d+)', c, re.M)}
    with open(f'{KOK}/{os.path.basename(yol)}-{tz.replace("/", "-")}-{os.path.basename(dosya)}.tap', 'w') as f: f.write(c)
    ilet = [(m.group(1), re.sub(r'\s+', ' ', (re.search(r"error: (?:\|-\n)?([\s\S]*?)\n\s*(?:code|name|stack|expected|failureType):", c[m.end():m.end() + 6000]) or [None, ''])[1])[:230]) for m in re.finditer(r'^\s*not ok \d+ - (.*)$', c, re.M)]
    gecti = kod == 0 and s.get('tests', 0) > 0 and not s.get('fail') and not s.get('cancelled')
    return gecti, kod, s, ilet, time.time() - t

for ad, sha, tzler in [('yeni', SHA, A.tz.split(',')), ('eski', TABAN, ['UTC'])]:
    if ad not in ADIM: continue
    yol = agac(ad, sha)
    if ad == 'eski':
        # Eski koda YENİ testler ve yeni test yardımcıları girer; ürün kodu tabandır.
        for d in dosyalar:
            if d.startswith('test/') and not d.startswith('test/bagimsiz/') and sh('git', 'ls-tree', SHA, '--', d):
                os.makedirs(os.path.dirname(f'{yol}/{d}'), exist_ok=True)
                with open(f'{yol}/{d}', 'wb') as f: f.write(subprocess.run(['git', 'show', f'{SHA}:{d}'], cwd=DEPO, capture_output=True).stdout)
    print(f'\n■ {ad.upper()} KOD ({sha[:9]}) · {len(testler)} test dosyası' + (' · kırmızı BEKLENİR' if ad == 'eski' else ''))
    for tz in tzler:
        for t in testler:
            g, kod, s, ilet, sn = kos(yol, tz, t)
            print(f"  {'YEŞİL ' if g else 'KIRMIZI'} {tz:16} {t} · {s.get('pass', 0)}/{s.get('tests', 0)} geçti, {s.get('fail', 0)} düştü, {s.get('cancelled', 0)} iptal, {s.get('skipped', 0)} atlanan · çıkış {kod} · {sn:.0f} sn", flush=True)
            for a, i in ilet[:14]: print(f'        ✗ {a[:120]} → {i}')

if 'temizle' in ADIM:
    for ad in ('yeni', 'eski'):
        if os.path.isdir(f'{KOK}/{ad}'): sh('git', 'worktree', 'remove', '--force', f'{KOK}/{ad}'); print('kaldırıldı', f'{KOK}/{ad}')
