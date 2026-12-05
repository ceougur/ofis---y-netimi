import sys
# Kullanım: python3 -I m4-uygula.py <uygula|geri>  — /dev/shm/d4a13-mut içinde M4'ü (ledgerPlansOf işaretlemez; ikinci geçiş) uygular / geri alır.
P = "/dev/shm/d4a13-mut/server/lib/account-lines.mjs"
OLD = "...(pinned.has(plan.id) ? { pinnedOld: 1 } : {})"
MARK = "/*M4*/"
src = open(P, encoding="utf-8").read()
if sys.argv[1] == "uygula":
    assert MARK not in src
    first = src.index(OLD)
    second = src.index(OLD, first + 1)
    src = src[:second] + MARK + src[second + len(OLD):]
else:
    assert src.count(MARK) == 1
    src = src.replace(MARK, OLD)
open(P, "w", encoding="utf-8").write(src)
print("tamam", sys.argv[1], src.count(OLD), src.count(MARK))
