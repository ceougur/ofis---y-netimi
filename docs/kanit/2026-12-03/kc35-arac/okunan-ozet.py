"""kc35: okunanlar-ham.txt'teki okuma komutlarından dosya başına satır aralıkları / okuma biçimi özeti + yasak yol denetimi.
python3 -I okunan-ozet.py <okunanlar-ham.txt>"""
import re
import sys
from collections import defaultdict

WT = "/home/user/ofis---y-netimi/.claude/worktrees/agent-a8ddd36a58c42634b"
ANA = "/home/user/ofis---y-netimi"
aral = defaultdict(set)
bicim = defaultdict(set)
OKU = ("sed", "cat", "head", "tail", "grep", "awk", "python3", "wc", "ls", "cut")


def tam(cwd, p):
    p = p.strip("'\"")
    if p.startswith("/"):
        return p
    return re.sub(r"/[^/]+/\.\./", "/", cwd.rstrip("/") + "/" + p)


for satir in open(sys.argv[1], encoding="utf-8"):
    if satir.startswith("READ\t"):
        _, p, o, l = satir.rstrip("\n").split("\t")
        bicim[p].add("Read %s/%s" % (o, l))
        continue
    if not satir.startswith("BASH\t"):
        continue
    cmd = satir[5:].rstrip("\n").replace(" ⏎ ", "\n")
    cwd = WT
    for parca in re.split(r"&&|;|\|\||\n", cmd):
        parca = parca.strip()
        m = re.match(r"cd\s+(\S+)", parca)
        if m:
            cwd = tam(cwd, m.group(1))
            continue
        for alt in parca.split("|"):
            alt = alt.strip()
            m = re.match(r"sed -n ['\"]?([0-9]+),([0-9]+|\$)p['\"]? (\S+)", alt)
            if m:
                aral[tam(cwd, m.group(3))].add("%s-%s" % (m.group(1), m.group(2)))
                continue
            m = re.match(r"sed -n ['\"]?\"?\$\(grep -n '([^']+)' (\S+) \| cut -d: -f1\),\+([0-9]+)p['\"]? (\S+)", alt)
            if m:
                aral[tam(cwd, m.group(4))].add("'%s' satırından +%s" % (m.group(1), m.group(3)))
                continue
            m = re.match(r"(cat|head|tail|grep|awk|wc)\b(.*)", alt)
            if m:
                for tok in re.findall(r"(?:^|\s)((?:/|\.\./|[A-Za-z_][\w.-]*/)[\w./*-]*\.(?:py|md|json|txt|mjs|jsonl))", m.group(2)):
                    bicim[tam(cwd, tok)].add(m.group(1))
                for tok in re.findall(r"(?:^|\s)([\w.-]+\.(?:py|md|json|txt))\b", m.group(2)):
                    bicim[tam(cwd, tok)].add(m.group(1))
        for tok in re.findall(r"open\('([^']+)'", parca):
            bicim[tam(cwd, tok)].add("python open")
izin = (WT + "/test/bagimsiz/cari/", WT + "/test/bagimsiz/muhasebe/", ANA + "/docs/devir/2.5.2-DEVAM/kc35-", WT + "/docs/devir/2.5.2-DEVAM/kc35-",
        "/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kc35-a", ANA + "/docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md", WT + "/docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md",
        WT + "/docs/kanit/2026-12-03/kc35", "/root/.claude/projects/", "/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/tasks/",
        "/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kd2.txt")
for p in sorted(set(aral) | set(bicim)):
    durum = "izinli" if p.startswith(izin) else "DENETLE"
    print("%s\t%s\t%s\t%s" % (durum, p.replace(WT + "/", "").replace(ANA + "/", "ANA:"), ",".join(sorted(aral.get(p, ()), key=lambda x: int(re.match(r"\d+", x).group()) if re.match(r"\d+", x) else 0)), ",".join(sorted(bicim.get(p, ())))))
