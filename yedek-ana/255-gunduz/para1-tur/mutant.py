# para-1 düzeltme turunun mutantları: her biri ayrı kopyada devir-goz-255. Beklenen: hepsi KIRMIZI.
import os, re, subprocess, sys
A="/root/destek-ortam/ana-yk/ek-tmp/p1mut"; T="/root/destek-ortam/ana-yk/ek-tmp/p1dene/tmp"
H="server/lib/devir/history.mjs"; R="server/lib/devir/renew.mjs"; P="server/routes/plans.mjs"
M=[("taban",None,"",""),
 ("m1-yenileme-ani","server/lib/obligation-input.mjs","const at = year?.first || year?.at;","const at = year?.at;"),
 ("m2-elle-degisen-kart",R,"    if (ayni) {\n","    if (ayni || !oturumda) {\n"),
 ("m3-vadesi-degisen",R,"&& !itemsChangedAfter(store, planId, row.at) ?","?"),
 ("m4-dugme",P,"const ledger = past === entries ? own.ledger : heldLedger(plan, itemsOf(plan.id), past, past, held).ledger;","const ledger = own.ledger;"),
 ("m5-yazim",P,"const held = own && history !== all ? heldLedger(card, rows, history, entries, invoices()?.ownCardHeld?.(planId)) : own;","const held = own;"),
 ("m6-netlesme-tek-yon",H,"Boolean(reverse) === item.sign < 0 && item.due && payer?.due","!reverse && payer?.due"),
 ("m6b-netlesme-hep",H,"for (const item of sides && net.oldNetting ? net.items : []) {","for (const item of sides ? net.items : []) {"),
 ("m7-iade-siler",H,"|| { remaining: roundMoney(Math.max(0, item.left - (item.refundExcess || 0)) / 100), covered: 0 };","|| { remaining: 0, covered: 0 };"),
 ("m7b-avans-satir","server/lib/obligation-queue.mjs","const left = advance ? 0 : Math.max(0, item.left - (item.refundExcess || 0));","const left = Math.max(0, item.left - (item.refundExcess || 0));"),
 ("m7c-avans-dongu",H,"    if (state.advance) continue;\n",""),
 ("m8-taksitli-tahsilat",H,'if (row.kind !== "in" || loose ||','if (row.kind !== "in" || (!row.itemId && loose) ||'),
 ("m9-bozuk-satir",H,"    if (tolerant) return null;\n",""),
 ("m10-stok-sorar","server/app.mjs","force: { negative: true, stock: true, cash: true, copy: true }","force: { negative: true, cash: true, copy: true }"),
 ("m11-banka-engeli","server/routes/invoices.mjs","banking.negative(force?.copy === true ? [] : refs,","banking.negative(refs,"),
 ("m12-kart-yarim",R,"      if (!heldPlans.has(id)) writeCard(store, id);\n",""),
]
env=dict(os.environ,HUKUK_LICENSE_URL="http://127.0.0.1:9",NODE_NO_WARNINGS="1",TMPDIR=T,TZ="UTC")
sec=set(sys.argv[1:])
for ad,yol,eski,yeni in M:
    if sec and ad.split("-")[0] not in sec: continue
    if yol:
        p=f"{A}/{yol}"; asil=open(p,encoding="utf-8",newline="").read()
        if asil.count(eski)!=1: print(ad,"UYGULANMADI",asil.count(eski)); continue
        open(p,"w",encoding="utf-8",newline="").write(asil.replace(eski,yeni))
    try: out=subprocess.run(["timeout","-k","5","300","node","--test","--test-reporter=spec","test/devir-goz-255.test.mjs"],cwd=A,env=env,capture_output=True,text=True)
    finally:
        if yol: open(p,"w",encoding="utf-8",newline="").write(asil)
    s=out.stdout; g=lambda k:(re.search(rf"^ℹ {k} (\d+)",s,re.M) or [0,"?"])[1]
    red=sorted(set(x.strip()[2:60] for x in re.findall(r"^\s+✖ .*$",s,re.M)))
    print(f"{ad}: çıkış {out.returncode} geçti {g('pass')} kırmızı {g('fail')} · {'YAKALANDI' if out.returncode==1 and g('fail') not in ('0','?') else 'YEŞİL' if out.returncode==0 else 'BELİRSİZ'} · {' | '.join(red[:4])}"); sys.stdout.flush()
