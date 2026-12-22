# P345e mutant koşucusu (yalnız kendi mutant kopyası /root/destek-ortam/p345e/mut üzerinde).
# Kullanım: python3 -I mutant.py <mutant-kimliği | hepsi>
import json, os, re, shutil, subprocess, sys, time

SRC = "/home/user/ofis---y-netimi/.claude/worktrees/agent-ac9bc557a60a488e4"
MUT = "/root/destek-ortam/p345e/mut"
OUT = "/root/destek-ortam/p345e/kanit/mutant"
FILES = ["server/lib/obligation-queue.mjs", "server/lib/devir/plan.mjs", "server/lib/receivable-aging.mjs", "server/lib/general-ledger.mjs", "server/lib/obligation-input.mjs"]
Q, P, A, G, I = FILES

MUTANTS = [
    ("MUT-01", "YÜKSEK-3 kök nedeni: eksiz (2.5.2) şüpheli kimliğini KALEM say", P, [
        ('const kalem = piece ? Boolean(piece[1]) && piece[1] !== "f" : kalemli;', 'const kalem = piece ? piece[1] !== "f" : kalemli;')]),
    ("MUT-02", "YÜKSEK-1 kök nedeni: bağlı payı iade / karşılıksızla NETLEMEYEN (eksi havuz açılıştan düşer)", Q, [
        ("if (targets.length && (devirParts.length || card.payments.some(p => p.line.devirOpening))) {", "if (false && targets.length && (devirParts.length || card.payments.some(p => p.line.devirOpening))) {")]),
    ("MUT-03a", "YÜKSEK-2 kök nedeni: kısmen eşlenen parçayı BÜTÜNÜYLE gizle (yerleşmeyen artık eşlemede kalır)", Q, [
        ("        if (part.left > 0) {\n          for (const row of part.rows) free.set(row.piece, free.get(row.piece) + row.minor);\n          continue;\n        }",
         "        if (false) {\n          for (const row of part.rows) free.set(row.piece, free.get(row.piece) + row.minor);\n          continue;\n        }")]),
    ("MUT-03b", "YÜKSEK-2: parçayı YALNIZ kendi kalemine eşle (artan güncel taksitlere kaymaz) + kısmen eşleneni gizle (taban davranışı)", Q, [
        ("        const planId = cardOfRef.get(part.ref) || (spare.length === 1 ? spare[0] : \"\");\n        if (!planId) continue;",
         "        const planId = cardOfRef.get(part.ref) || (spare.length === 1 ? spare[0] : \"\");\n        if (planId || !planId) continue;"),
        ("        if (part.left > 0) {\n          for (const row of part.rows) free.set(row.piece, free.get(row.piece) + row.minor);\n          continue;\n        }",
         "        if (false) {\n          for (const row of part.rows) free.set(row.piece, free.get(row.piece) + row.minor);\n          continue;\n        }")]),
    ("MUT-04", "Önceki yanlış yol: parçayı YALNIZ VADEYLE eşle (fatura / Borç Yaz payı da karta)", Q, [
        ("      const ref = DEVIR_DOUBTFUL_CARD.exec(String(line.id))?.[1];\n      if (!ref || !(cents(line.debit) > 0)) continue;",
         "      const ref = DEVIR_DOUBTFUL_LINE.test(String(line.id)) ? \"vade\" : \"\";\n      if (!ref || !(cents(line.debit) > 0)) continue;"),
        ("for (const part of cardParts) for (const piece of sorted) if ((piece.itemId || piece.planId) === part.ref) take(part, piece);",
         "for (const part of cardParts) for (const piece of sorted) if (piece.vade === part.vade) take(part, piece);")]),
    ("MUT-05", "Önceki yanlış yol: 'Hangi Taksite' seçimini yok say (bağlı tahsilat her parçayı kapatır)", Q, [
        ("p.viaParts = toParts(p, p.amount, devirParts.filter(row => row.itemId === p.line.itemId));", "p.viaParts = toParts(p, p.amount, devirParts);")]),
    ("MUT-06", "Önceki yanlış yol: artanı KAPANMIŞ taksite yaz (bağlı tahsilat açılışın payını da alır)", Q, [
        ("let take = Math.min(Math.max(0, inst.left - (openingShare.get(inst) || 0)), p.amount - (p.viaParts || 0));", "let take = Math.min(inst.left, p.amount - (p.viaParts || 0));")]),
    ("MUT-07", "Önceki yanlış yol: kartta parçaya giden tahsilatı GÖSTERME (taksitin Ödenen'ine eklenmez)", Q, [
        ("slot.collected = tl(Math.max(0, minor(slot.collected) - share + collected));", "slot.collected = tl(Math.max(0, minor(slot.collected) - share));")]),
    ("MUT-08", "Önceki yanlış yol: parçayı HER ZAMAN öne al (vadeden önce)", Q, [
        ("const s2 = (a, b) =>\n  a.vade !== b.vade ? (a.vade < b.vade ? -1 : 1)\n  : (a.lead || 0) !== (b.lead || 0) ? (b.lead || 0) - (a.lead || 0)",
         "const s2 = (a, b) =>\n  (a.lead || 0) !== (b.lead || 0) ? (b.lead || 0) - (a.lead || 0)\n  : a.vade !== b.vade ? (a.vade < b.vade ? -1 : 1)")]),
    ("MUT-09", "Önceki yanlış yol: şüpheli payları BELGE TARİHİNE göre sırala (vade yerine)", P, [
        ("const gun = kalemli || piece ? item.vade || item.date : item.date;", "const gun = item.date;")]),
    ("MUT-10", "Bu tur (ikinci devir): kalem payı parçasının şüphesiz kalanını FATURASIZ say", A, [
        ("if (names && hasDevirRows && (KALEM_PIECE.test(row.id) || KALEM_PIECE_REST.test(row.id))) {", "if (names && hasDevirRows && KALEM_PIECE.test(row.id)) {")]),
    ("MUT-11", "Bu tur (ikinci devir): kalanı AÇIKLAMADAKİ günle yaşlandır (vade yerine)", A, [
        ("const date = KALEM_PIECE_REST.test(row.id) ? row.dueDate || row.date : row.date;", "const date = row.date;")]),
    ("MUT-12", "Bu tur: bağlı payı geri alırken kilit sınırı kullanımını (lockTaken) GERİ ALMA", Q, [
        ("            if (lockCaps?.has(`card:${card.planId}:${t.inst.key}:${t.p.line.id}`)) t.inst.lockTaken = Math.max(0, (t.inst.lockTaken || 0) - cut);\n", "")]),
    ("MUT-13", "Önceki yanlış yol: taşmayı EN ESKİ boş paya yaz", Q, [
        ("        for (const piece of [...sorted].reverse()) {\n          if (!(part.left > 0)) break;", "        for (const piece of sorted) {\n          if (!(part.left > 0)) break;")]),
    ("MUT-14", "YÜKSEK-1: parçayı kapatan bağlı payı açılıştan AYIRMA (reserve yok)", Q, [
        ("const held = Math.min((t.p.viaParts || 0) - (t.p.reserved || 0), -neg);", "const held = 0;")]),
    ("MUT-15", "YÜKSEK-1: iade kuralını yalnız PARÇALI kartta uygula (açılışlı parçasız kartta değil)", Q, [
        ("if (targets.length && (devirParts.length || card.payments.some(p => p.line.devirOpening))) {", "if (targets.length && devirParts.length) {")]),
    ("MUT-16", "YÜKSEK-3 komşusu (ikinci devir): önceki devrin `:<n>f` parçasını KALEM say", P, [
        ('const kalem = piece ? Boolean(piece[1]) && piece[1] !== "f" : kalemli;', 'const kalem = piece ? Boolean(piece[1]) : kalemli;')]),
    ("MUT-17", "Üç biçim (genel defter): ekli parça kimliğini (`:<n>k|f|t.`) şüpheli SAYMA (yalnız eksiz)", G, [
        ("const doubtfulOf = /^devir-\\d{4}-supheli-([^:]+)(?::\\d+(?:[kf]|t\\.[^:]+))?$/.exec(String(row.id));", "const doubtfulOf = /^devir-\\d{4}-supheli-([^:]+)$/.exec(String(row.id));")]),
    ("MUT-18", "Üç biçim (genel defter): EKSİZ (2.5.2) kimliği şüpheli SAYMA (yalnız ekli)", G, [
        ("const doubtfulOf = /^devir-\\d{4}-supheli-([^:]+)(?::\\d+(?:[kf]|t\\.[^:]+))?$/.exec(String(row.id));", "const doubtfulOf = /^devir-\\d{4}-supheli-([^:]+)(?::\\d+(?:[kf]|t\\.[^:]+))$/.exec(String(row.id));")]),
    ("MUT-19", "Üç biçim (borç sırası girdisi): kayıt kimliğini ekten ayırma (bütün kimlik)", I, [
        ("JOIN doubtful_receivables d ON d.id = CASE WHEN instr(e.rest, ':') > 0 THEN substr(e.rest, 1, instr(e.rest, ':') - 1) ELSE e.rest END", "JOIN doubtful_receivables d ON d.id = e.rest")]),
    ("MUT-20", "Üç biçim (yaşlandırma): kart parçası `t.` kimliğini kalem parçası SAYMA", A, [
        ("const KALEM_PIECE = /^devir-\\d{4}-supheli-[^:]+:\\d+(?:k|t\\.[^:]+)$/;", "const KALEM_PIECE = /^devir-\\d{4}-supheli-[^:]+:\\d+(?:k)$/;")]),
]

def restore():
    for f in FILES:
        shutil.copyfile(os.path.join(SRC, f), os.path.join(MUT, f))

def apply(target, edits):
    path = os.path.join(MUT, target)
    s = open(path, encoding="utf-8").read()
    for old, new in edits:
        n = s.count(old)
        if n != 1:
            raise SystemExit(f"eşleşme {n}: {old[:90]}")
        s = s.replace(old, new, 1)
    open(path, "w", encoding="utf-8").write(s)

def summary(log):
    nums = {k: int(v) for k, v in re.findall(r"^# (tests|pass|fail|cancelled|skipped) (\d+)$", log, re.M)}
    failed = [t.strip() for t in re.findall(r"^\s*not ok \d+ - (.*)$", log, re.M)]
    cells = sorted(set(re.findall(r"[+]\s+'(?:devirli |devirsiz )?(M\d\d)[ :]", log)))
    return nums, failed, cells

def run(test, name):
    env = dict(os.environ, TZ="UTC", TMPDIR="/root/destek-ortam/p345e/tmp", HUKUK_LICENSE_URL="http://127.0.0.1:9")
    env.pop("GIT_DIR", None); env.pop("GIT_WORK_TREE", None)
    t0 = time.time()
    r = subprocess.run(["timeout", "-k", "5", "900", "bash", "/root/destek-ortam/yuk-kilit.sh", "node", "--test", test], cwd=MUT, env=env, capture_output=True, text=True)
    log = r.stdout + r.stderr
    open(os.path.join(OUT, f"{name}.log"), "w", encoding="utf-8").write(log)
    return r.returncode, log, round(time.time() - t0, 1)

want = sys.argv[1]
rows = []
for mid, desc, target, edits in MUTANTS:
    if want != "hepsi" and want != mid:
        continue
    restore()
    apply(target, edits)
    code, log, sure = run(os.environ.get("P345E_MUT_TEST", "test/devir-p345e-matris-253.test.mjs"), f"{mid}-matris-UTC{os.environ.get('P345E_MUT_EK', '')}")
    nums, failed, cells = summary(log)
    row = {"mutant": mid, "aciklama": desc, "dosya": target, "matris_cikis": code, "matris": nums, "kirmizi_testler": failed, "kirmizi_hucreler": cells, "sure_sn": sure}
    if code == 0 and nums.get("fail", 0) == 0 and not os.environ.get("P345E_MUT_TEST"):
        code2, log2, sure2 = run("test/devir-p4a-yaslandirma-253.test.mjs", f"{mid}-p4a-UTC")
        n2, f2, _ = summary(log2)
        row.update({"p4a_cikis": code2, "p4a": n2, "p4a_kirmizi": f2})
    rows.append(row)
    print(json.dumps(row, ensure_ascii=False), flush=True)
restore()
with open(os.path.join(OUT, f"ozet-{want}{os.environ.get('P345E_MUT_EK', '')}.json"), "w", encoding="utf-8") as fh:
    json.dump(rows, fh, ensure_ascii=False, indent=1)
