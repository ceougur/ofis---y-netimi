import os,re,subprocess
A="/root/destek-ortam/ana-yk/ek-tmp/nrk"; Q="server/lib/obligation-queue.mjs"; D="server/lib/bank/doubtful.mjs"
M=[("taban",None,"",""),
 ("m1-yalniz-kilit",Q,'out.loose = cut.origin === "cheque" ? total(item => item.lockCut) : Math.max(0, total(item => item.amount) - bonded);','out.loose = total(item => item.lockCut);'),
 ("m2-cekte-de",Q,'out.loose = cut.origin === "cheque" ? total(item => item.lockCut) : Math.max','out.loose = Math.max'),
 ("m3-son-kayit",D,"for (const record of view.open) {\n      if (cut <= 0) break;","for (const record of [...view.open].reverse()) {\n      if (cut <= 0) break;"),
 ("m4-tamami",Q,"Math.max(0, total(item => item.amount) - bonded)","total(item => item.amount)"),
 ("m5-kaydi-asar",D,"const take = Math.min(cut, Math.max(0, record.remainingMinor - (shares.get(record.id) || 0)));","const take = Math.min(cut, record.remainingMinor);")]
env=dict(os.environ,HUKUK_LICENSE_URL="http://127.0.0.1:9",NODE_NO_WARNINGS="1",TMPDIR="/root/destek-ortam/ana-yk/ek-tmp/gy/tmp",TZ="UTC")
import sys
for ad,yol,a,b in [m for m in M if not sys.argv[1:] or m[0].split("-")[0] in sys.argv[1:]]:
    if yol:
        p=f"{A}/{yol}"; asil=open(p,encoding="utf-8",newline="").read(); n=asil.count(a)
        if n!=1: print(ad,"UYGULANMADI",n); continue
        open(p,"w",encoding="utf-8",newline="").write(asil.replace(a,b))
    try: r=subprocess.run(["timeout","-k","5","60","node","--test","--test-reporter=spec","test/bagli-fazla-tahsilat-255.test.mjs"],cwd=A,env=env,capture_output=True,text=True)
    finally:
        if yol: open(p,"w",encoding="utf-8",newline="").write(asil)
    red=sorted(set(x.strip()[2:40] for x in re.findall(r"^  ✖ .*$",r.stdout,re.M))); print(f"{ad}: çıkış {r.returncode} · {len(red)} kırmızı · {' | '.join(red)[:260]}",flush=True)
