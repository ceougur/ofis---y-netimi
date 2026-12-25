import subprocess, shutil, re, os
W="/home/user/ofis---y-netimi/.claude/worktrees/agent-aeb02bd3cbb7b6293"; E="/root/destek-ortam/tablo-b/eski"
AL="server/lib/account-ledger.mjs"; RD="server/routes/reports-defter.mjs"
T=["test/buyuk-defter-255.test.mjs","test/yevmiye-hesap-suzgeci-255.test.mjs"]
for f in [AL,RD,*T,"test/fixtures/buyuk-defter-255.mjs"]: shutil.copy(f"{W}/{f}",f"{E}/{f}")
M=[("M0 mutantsiz",AL,"",""),
("M1 book({ from }) dogrudan",AL,": ertesiGun(kapsam)",": from"),
("M2 donmus toplam date<from yok",AL,"date <= ? AND date < ?","date <= ? AND ? <> ''"),
("M3 yalniz donmus devreden",AL,"        devredenMinor += line.debit - line.credit;\n        continue;","        if (!kapsam) devredenMinor += line.debit - line.credit;\n        continue;"),
("M4 plan: kimligi yok",AL,"return [cari, ...plans.map(row => `plan:${row.id}`)]","return [cari]"),
("M5 alt hesap ana gibi",AL,"line => line.sub === hesap","line => line.account === hesap.slice(0, 3)"),
("M6 bitis suzulmez",AL,"(to && entry.date > to) || ",""),
("M7 bayat satir (kapsam siniri yok)",AL,"date <= ? AND date < ?","? <> '' AND date < ?"),
("M8 yetki bakilmaz",RD,"kaynak && gorur(kaynak.yetki)","kaynak"),
("M9 yalniz hesabin satirlari",RD,"return entries.filter(entry => entry.lines.some(hesapta));","return entries.map(entry => ({ ...entry, lines: entry.lines.filter(hesapta) })).filter(entry => entry.lines.length);"),
("M10 toplam ilk 200 satirdan",RD,"tutar(donem.borcMinor), tutar(donem.alacakMinor), \"\", \"\"]","tutar(satirlar.slice(0, 199).reduce((n, s) => n + s.borcMinor, 0)), tutar(donem.alacakMinor), \"\", \"\"]"),
]
for ad,f,a,b in M:
    src=open(f"{W}/{f}").read()
    if a and src.count(a)!=1: print(ad,"UYGULANAMADI",src.count(a),flush=True); continue
    open(f"{E}/{f}","w").write(src.replace(a,b) if a else src)
    r=subprocess.run(["timeout","-k","5","200","node","--no-warnings","--test","--test-reporter=tap",*T],cwd=E,capture_output=True,text=True)
    o=r.stdout; dusen=[re.sub(r"^\s*not ok \d+ - ","",l)[:60] for l in o.splitlines() if re.match(r"^    not ok",l)]
    n={k:re.search(rf"^# {k} (\d+)",o,re.M).group(1) if re.search(rf"^# {k} (\d+)",o,re.M) else "?" for k in("tests","pass","fail","cancelled")}
    print(ad,"cikis",r.returncode,n,dusen,flush=True)
    open(f"{E}/{f}","w").write(src)
