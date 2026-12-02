import sys, shutil, os
# Kullanım: mutant.py <tax.mjs> <ad>  (ad = asil → geri yükle)
p, name = sys.argv[1], sys.argv[2]
orig = p + ".asil"
if not os.path.exists(orig):
    shutil.copyfile(p, orig)
s = open(orig, encoding="utf-8").read()
COND = "if (!busySet.has(month) && (step.carried >= 0 || fisAfter(month))) continue;"
DEF = "const fisAfter = month => active.some(item => item.month > month);"
assert s.count(COND) == 1 and s.count(DEF) == 1
M = {
    "asil": (DEF, DEF, COND, COND),
    "M1-kosul-yok": (DEF, DEF, COND, "if (!busySet.has(month) && step.carried >= 0) continue;"),
    "M2-ayni-ay": (DEF, "const fisAfter = month => active.some(item => item.month === month);", COND, COND),
    "M3-kilit": (DEF, DEF, COND, "if (!busySet.has(month) && (step.carried >= 0 || (fisAfter(month) && !((period?.lockedUntil?.() || '') >= monthEnd(month))))) continue;"),
    "M4-yil-donumu": (DEF, "const fisAfter = month => active.some(item => item.month > month && item.month.slice(0, 4) === month.slice(0, 4));", COND, COND),
    "M5-hemen-sonraki-ay": (DEF, "const fisAfter = month => active.some(item => item.month === nextMonth(month));", COND, COND),
    "M6-geri-alinan-fis": (DEF, "const fisAfter = month => rows.some(item => item.month > month);", COND, COND),
    "M7-kosul-ters": (DEF, DEF, COND, "if (!busySet.has(month) && (step.carried >= 0 || !fisAfter(month))) continue;"),
}
a, b, c, d = M[name]
s = s.replace(a, b).replace(c, d)
open(p, "w", encoding="utf-8").write(s)
print("mutant", name)
