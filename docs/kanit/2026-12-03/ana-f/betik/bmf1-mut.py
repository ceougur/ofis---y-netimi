# BM-F-1 mutasyon — genişletilmiş bankalı rapor testinin dişi var mı? Kullanım: python3 -I bmf1-mut.py <kopya kökü> <çıktı.txt>
# Her mutant ayrı uygulanır, yalnız test/raporlar-210-banka.test.mjs koşulur (UTC), dosya geri alınır. Beklenen: hepsi YAKALANIR (çıkış ≠ 0).
import subprocess, sys, os
root, out = sys.argv[1], sys.argv[2]
RC = "server/routes/report-center.mjs"
AG = "server/lib/account-groups.mjs"
MUTANTS = [
    ("M1 Cari Bazında Tahsilat grup süzgecini yok sayar", RC,
     "if (filter && !filter.keep(account.id)) continue;", "if (false && filter && !filter.keep(account.id)) continue;"),
    ("M2 Taksit Tahsilatları grup süzgecini yok sayar", RC,
     "const list = filter ? all.filter(row => filter.keep(row.accountId)) : all;", "const list = all;"),
    ("M3 Geciken Taksitler grup süzgecini yok sayar", RC,
     "planFilter: filter ? plan => filter.keep(plan.accountId) : null", "planFilter: null"),
    ("M4 alt grup süzgeci yok sayılır (üç rapor)", AG,
     "  if (subgroup === NO_GROUP ? Boolean(row.subgroupName) : subgroup && row.subgroupId !== subgroup) return false;\n", ""),
    ("M5 Grupsuz seçimi herkesi geçirir", AG,
     "if (group === NO_GROUP ? Boolean(row.groupName) : group && row.groupId !== group) return false;",
     "if (group === NO_GROUP ? false : group && row.groupId !== group) return false;"),
]
env = dict(os.environ, TZ="UTC", HUKUK_LICENSE_URL="http://127.0.0.1:9")
lines = []
for name, rel, old, new in MUTANTS:
    path = os.path.join(root, rel)
    src = open(path, encoding="utf-8").read()
    if src.count(old) != 1:
        lines.append(f"{name}: UYGULANAMADI (eşleşme {src.count(old)})")
        continue
    open(path, "w", encoding="utf-8").write(src.replace(old, new))
    try:
        r = subprocess.run(["node", "--disable-warning=ExperimentalWarning", "--test", "test/raporlar-210-banka.test.mjs"],
                           cwd=root, env=env, capture_output=True, text=True, timeout=600)
        fails = [l.strip() for l in r.stdout.splitlines() if l.lstrip().startswith("not ok")][:3]
        summary = [l for l in r.stdout.splitlines() if l.startswith("# pass") or l.startswith("# fail")]
        verdict = "YAKALANDI" if r.returncode != 0 else "YAŞADI"
        lines.append(f"{name}: {verdict} (çıkış {r.returncode}; {' '.join(summary)}) — {' | '.join(fails)[:400]}")
    finally:
        open(path, "w", encoding="utf-8").write(src)
open(out, "w", encoding="utf-8").write("\n".join(lines) + "\n")
print("\n".join(lines))
