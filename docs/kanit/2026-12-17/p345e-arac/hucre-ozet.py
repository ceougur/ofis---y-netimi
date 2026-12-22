# Bir matris koşusunun günlüğünden hücre başına fark sınıflarını çıkarır (yalnız okuma).
import re, sys, json
s = open(sys.argv[1], encoding="utf-8").read()
lines = s.split("\n")
cells = {}
other = []
mode = None
for l in lines:
    if l.startswith("✖ ") or l.startswith("test at "):
        mode = l[:60]
    mt = re.match(r"\s*not ok \d+ - (.*)", l)
    if mt:
        mode = mt.group(1)[:60]
    m = re.match(r"\s+\+\s+'(M\d\d) ([^:]+):", l)
    if m and "her hücre" in (mode or ""):
        cells.setdefault(m.group(1), []).append(m.group(2))
    m2 = re.match(r"\s+\+\s+'(devirli|devirsiz) (M\d\d) ", l)
    if m2 and "Tutar" in (mode or ""):
        cells.setdefault(m2.group(2), []).append("Tutar≠Ödenen+Kalan(" + m2.group(1) + ")")
    m3 = re.match(r"\s+\+\s+'(M\d\d): hiç", l)
    if m3:
        cells.setdefault(m3.group(1), []).append("2028 alt küme")
for k in sorted(cells):
    print(k, "; ".join(dict.fromkeys(cells[k])))
