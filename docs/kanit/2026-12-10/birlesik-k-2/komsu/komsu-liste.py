import subprocess, os, sys, re
W = "/home/user/ofis---y-netimi/.claude/worktrees/agent-a410c1a592262eeaa"
def grep(pat):
    r = subprocess.run(["git", "-C", W, "grep", "-l", "-E", pat, "--", "test/*.test.mjs"], capture_output=True, text=True)
    return set(x for x in r.stdout.split("\n") if x)
s = {}
def add(group, files):
    for f in sorted(files):
        s.setdefault(f, group)
add("borc-sirasi", grep(r"obligation-queue|returnBondGate|returnWrittenLocked|lockAwareReturn|obligation-input"))
tests = sorted(os.listdir(W + "/test"))
add("kilit-ailesi", {"test/" + t for t in tests if re.match(r"^(kilit|kta2-)", t) and t.endswith(".test.mjs")})
ders60 = ["banka-210-mutabakat-araci", "guvenilirlik-221-ariza", "guvenilirlik-221-bulgular", "guvenilirlik-221-goc",
          "guvenilirlik-221-rastgele", "guvenilirlik-221-tatbikat", "mutabakat-213", "mutabakat-araci-uyari-250",
          "mutabakat-cekirdek", "mutabakat-yil-donumu"]
add("ders60", {"test/" + d + ".test.mjs" for d in ders60})
add("cari-okuyan", grep(r"account-lines|accounts\.mjs|account-movements|routes/accounts"))
add("mutabakat-okuyan", grep(r"integrity\.mjs|/api/integrity|integrityOf|runIntegrity"))
missing = [f for f in s if not os.path.exists(W + "/" + f)]
if missing:
    print("YOK:", missing); sys.exit(1)
out = open("/root/destek-ortam/birlesik-k/komsu-liste.txt", "w")
for f, g in s.items():
    out.write(g + " " + f + "\n")
out.close()
from collections import Counter
print(len(s), Counter(s.values()))
