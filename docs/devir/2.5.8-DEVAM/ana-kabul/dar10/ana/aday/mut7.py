# python3 -I mut7.py [ad,ad] — dokuzuncu bağımsız kontrolün düzeltmesinin (3f875b22a) mutantları; git ağacı kurt/mut4 (eski sürüm etiketi isteyen sınama için)
import os,re,shutil,subprocess,sys
B="/tmp/claude-0/s/464153500745/scratchpad/kabul258"; R=f"{B}/kurt/mut4"
E="server/lib/expense-payment.mjs"; V="server/lib/invoice-advance.mjs"; P="server/routes/plans.mjs"; A="server/routes/accounts.mjs"
G=["gider-sirasi-258"]; C=["kalan-avans-258"]; D=["kart-borcu-eski-surum-258"]; F=["gider-alinan-para-255"]
L=[
("kalkinca-arkadaki-kalir",G,E," || (sign > 0 && !undo && others.length > 0)",""),
("kalkinca-hep",G,E,"(sign > 0 && !undo && others.length > 0)","(!undo && others.length > 0)"),
("iki-unutulan-yok",G,E,"[unmarkedId, UNMARKED].map","[unmarkedId].map"),
("yeni-odeme-sirasiz",G+F,E,"return seen.own || payableAt(accountId, date, exceptId);","return payableAt(accountId, date, exceptId);"),
("tasinan-kendisi-durur",G,E,"withoutId: exceptId, seen","seen"),
("gorunen-odenen-yok",C,V,"Math.min(measured, listedPaid())","measured"),
("pesin-iki-kez",C,V,"Math.max(0, cents(listed) - cash) / 100","cents(listed) / 100"),
("karsilik-gorunenden",C,V,"reached - cents(measured)","reached - cents(credit)"),
("duzenle-bakilmaz",D,P,"row.resized || returned(row) || edited(row)","row.resized || returned(row)"),
("iade-bakilmaz",D,P,"row.resized || returned(row) || edited(row)","row.resized || edited(row)"),
("ayni-izi-kalir",D,P,"const near = cover.near && !changed.has(owner);","const near = cover.near;"),
("sonraki-fatura-da",D,P,"e.rowid > ?3 WHERE i.account_id = ?1 AND i.kind = 'sale' AND i.created_at <= ?2","e.rowid > ?3 WHERE i.account_id = ?1 AND i.kind = 'sale' AND ?2 <> ''"),
]
if len(sys.argv)>1: L=[x for x in L if x[0] in sys.argv[1].split(",")]
def kos(ad,testler):
    out=[]
    for t in testler:
        env={**os.environ,"HUKUK_LICENSE_URL":"http://127.0.0.1:9","TZ":"UTC","TMPDIR":f"{B}/kurt/gs/tmp"}
        p=subprocess.run(["timeout","500","node","--no-warnings","--test","--test-reporter=tap",f"test/{t}.test.mjs"],cwd=R,env=env,capture_output=True,text=True)
        open(f"{B}/kurt/mut7-{ad}.tap","w").write(p.stdout+p.stderr)
        say=dict(re.findall(r"^# (tests|pass|fail|cancelled) (\d+)",p.stdout,re.M)); out.append(f"{t} {say} çıkış {p.returncode}")
    return " | ".join(out)
print("taban:",kos("taban",G+F+C+D),flush=True)
for ad,testler,f,eski,yeni in L:
    y=f"{R}/{f}"; t=open(y,encoding="utf-8").read()
    if t.count(eski)!=1: print(ad,"DESEN",t.count(eski),flush=True); continue
    open(y,"w",encoding="utf-8").write(t.replace(eski,yeni))
    try: print(ad+":",kos(ad,testler),flush=True)
    finally: open(y,"w",encoding="utf-8").write(t)
