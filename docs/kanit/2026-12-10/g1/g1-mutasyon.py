# G1 mutasyon koşusu: python3 -I g1-mutasyon.py <kopya kökü> <çıktı klasörü> [TZ...] — her mutant kopyaya uygulanır, testler koşulur (her TZ), dosya geri yazılır.
# Testler: test/kta2-g1-252.test.mjs (yeni) + test/devir-d4a13-o1.test.mjs (komşu). Mutant yaşarsa (bütün testler geçerse) YAŞADI yazılır.
import os, subprocess, sys
root, out = sys.argv[1], sys.argv[2]
zones = sys.argv[3:] or ["UTC", "Europe/Istanbul"]
LO = "server/lib/ledger-opening.mjs"
AL = "server/lib/account-lines.mjs"
PL = "server/routes/plans.mjs"
LG = "server/routes/ledger.mjs"
CALL = "map(plan => plan.id), frozenInside: true });"
MUTANTS = {
    "M1-ana-defter-de-secenek": [(LG, "const pinned = oldRulePinnedPlans(store, filter ? { ids: [...out.plans.map(plan => plan.id), ...out.planEntries.map(entry => entry.planId)] } : {});",
                                  "const pinned = oldRulePinnedPlans(store, filter ? { ids: [...out.plans.map(plan => plan.id), ...out.planEntries.map(entry => entry.planId)], frozenInside: true } : { frozenInside: true });", 1)],
    "M2-gercekten-var-atlanir": [(LO, "      if (legacy.some(item => present(item.id, item.date))) out.add(card.id);\n      continue;", "      out.add(card.id);\n      continue;", 1)],
    "M3-hepsi-yerine-biri": [(LO, "if (frozenInside && freshInside && inside.length === legacy.length) {", "if (frozenInside && freshInside && inside.length > 0) {", 1)],
    "M4a-ledgerPlansByAccount-seceneksiz": [(AL, CALL, "map(plan => plan.id) });", 1, 0)],
    "M4b-ledgerPlansOf-seceneksiz": [(AL, CALL, "map(plan => plan.id) });", 1, 1)],
    "M4c-forAccount-seceneksiz": [(PL, "map(plan => plan.id), frozenInside: true }) : new Set();", "map(plan => plan.id) }) : new Set();", 1)],
    "M5-secenek-her-kartta-bolgesiz": [
        (LO, "  if (!old.length) return out;\n", "  if (!old.length && !frozenInside) return out;\n", 1),
        (LO, "  for (const card of cards) {\n", "  for (const card of cards) {\n    if (frozenInside) { out.add(card.id); continue; }\n", 1),
    ],
}
TESTS = ["test/kta2-g1-252.test.mjs", "test/devir-d4a13-o1.test.mjs"]
os.makedirs(out, exist_ok=True)
summary = []
for name, edits in MUTANTS.items():
    saved = {}
    for edit in edits:
        rel, old, new, count = edit[:4]
        which = edit[4] if len(edit) > 4 else None
        p = os.path.join(root, rel)
        s = saved.get(p) or open(p, encoding="utf-8").read()
        saved.setdefault(p, s)
        cur = open(p, encoding="utf-8").read()
        if which is None:
            assert cur.count(old) == count, (name, rel, cur.count(old))
            cur = cur.replace(old, new)
        else:
            parts = cur.split(old)
            assert len(parts) == 3, (name, rel, len(parts) - 1)
            cur = parts[0] + (new if which == 0 else old) + parts[1] + (new if which == 1 else old) + parts[2]
        open(p, "w", encoding="utf-8").write(cur)
    try:
        for z in zones:
            log = os.path.join(out, f"mut-{name}-{z.replace('/', '-')}.txt")
            env = dict(os.environ, TZ=z, HUKUK_LICENSE_URL="http://127.0.0.1:9", TMPDIR="/root/destek-ortam/g1/tmp")
            r = subprocess.run(["timeout", "-k", "5", "900", "node", "--test", *TESTS], cwd=root, env=env, capture_output=True, text=True)
            text = r.stdout + r.stderr
            open(log, "w", encoding="utf-8").write(text)
            fails = [l.strip() for l in text.splitlines() if l.lstrip().startswith("not ok")]
            counts = [l for l in text.splitlines() if l.startswith("# tests") or l.startswith("# fail")]
            summary.append(f"{name} {z}: çıkış {r.returncode} · {' · '.join(counts)} · {'ÖLDÜ' if r.returncode else 'YAŞADI'} · {fails[:4]}")
            print(summary[-1], flush=True)
    finally:
        for p, s in saved.items():
            open(p, "w", encoding="utf-8").write(s)
open(os.path.join(out, "mutasyon-ozet.txt"), "w", encoding="utf-8").write("\n".join(summary) + "\n")
