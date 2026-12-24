# Cari sürücüsünün parça çıktılarındaki farkları senaryo × anahtar öbeğine göre döker.
import re, sys, glob, collections
fark = collections.defaultdict(list); kapandi = collections.defaultdict(list); sen = None
for f in sorted(glob.glob(sys.argv[1])):
    for s in open(f, encoding="utf-8", errors="replace"):
        m = re.match(r"^([a-z0-9][\w\-çğıöşü]*): (\d+)/(\d+) tuttu", s)
        if m: sen = m.group(1); continue
        m = re.match(r"^\s+✗ \[(.*?)\] (.+?): program (.*)$", s)
        if m:
            (kapandi if "KAPANDI" in m.group(1) else fark)[sen].append((m.group(1), m.group(2), m.group(3).strip()))
print("KAPANDI", sum(map(len, kapandi.values())), {k: len(v) for k, v in kapandi.items()})
print("FARK", sum(map(len, fark.values())))
for k, v in fark.items():
    ob = collections.Counter(re.sub(r":[^:]+$", ":*", re.sub(r"^k\d+:", "", a)) if a.count(":") > 1 else a for _, a, _ in v)
    print("\n##", k, len(v), "·", dict(ob) if len(ob) < 12 else dict(list(ob.items())[:12]))
    if len(sys.argv) > 2:
        for e, a, g in v[: int(sys.argv[2])]: print("   ", e[:34], "|", a, "|", g[:230])
