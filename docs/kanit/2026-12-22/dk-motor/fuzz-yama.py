# Motorun kopyasını sınıfa yoğunlaştıran yama (yalnız kopyada). Kullanım: python3 -I fuzz-yama.py <kopya>/test/mutabakat/motor.mjs
import sys
p=sys.argv[1]; s=open(p,encoding='utf-8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)>=1,(a,s.count(a)); s=s.replace(a,b,n)
rep('supheli = true, sigmaOf = null, log','supheli = true, sigmaOf = null, sonda = null, log')
rep('const customers = accounts.filter(a => a.type === "customer");','const customers = accounts.filter(a => a.type === "customer").slice(0, Number(process.env.DKM_CARI || 2));')
rep('const acc = R.pick(accounts);','const acc = R.chance(0.75) ? R.pick(customers) : R.pick(accounts);')
i=s.index('  const WEIGHTS = ['); j=s.index('  ].filter(([k])',i)
s=s[:i]+'''  const WEIGHTS = [
    ["satis", 6], ["alim", 6], ["kasa", 3], ["cari", 12], ["taksit-tahsil", 16], ["kart", 14], ["iade", 3],
    ["cari-duzelt", 5], ["cari-sil", 6], ["hareket-duzelt", 2], ["hareket-sil", 2], ["taksit-sil", 4], ["kart-kapat", 3], ["kart-sil", 4], ["geri-yukle", 5],
    ["fatura-satis", 22], ["fatura-iade", 26], ["fatura-iptal", 7], ["cek-tahsil", 3], ["cek-geri-al", 2], ["pos-tahsil", 3], ["pos-iade", 2],
'''+s[j:]
rep('for (const [at, back] of [[0.35, 7], [0.7, 3]])','for (const [at, back] of [[0.15, 2], [0.3, 2], [0.45, 1], [0.6, 1], [0.75, 1], [0.9, 1]])')
rep('''    if ((i + 1) % verifyEvery === 0) {
      const p = await verify(''','''    if (sonda && lock) { const p0 = await verify(`sonda ${i + 1}`); if (p0.length) { log("✗ doğrulama " + p0.join(" | ")); break; } await sonda({ i: i + 1, kind, M, api, lock, cur }); }
    if (!sonda && (i + 1) % verifyEvery === 0) {
      const p = await verify(''')
rep('const total = covers ? Math.max(1, Math.min(free, moneyCents(1, 20000)))','const total = covers ? (R.chance(0.7) ? free : Math.max(1, Math.min(free, moneyCents(1, 20000))))')
rep('const covers = R.chance(0.5);','const covers = R.chance(0.85);')
rep('const k = R.pick(["debt", "credit", "in", "out"]);','const k = R.pick(["debt", "in", "in", "in", "out"]);')
rep('const amount = moneyCents(1, 60000);','const amount = moneyCents(1, 6000);')
rep('const orig = R.pick(issuedInvoices(x => (x.kind === "sale" || x.kind === "purchase") && x.lines','const orig = R.pick(issuedInvoices(x => (x.kind === "sale" ? !lock || x.date <= lock || R.chance(0.1) : x.kind === "purchase" && R.chance(0.1)) && x.lines')
rep('["cash", "open", "inst", "mix", "mix", "cheque"]','["cash", "open", "open", "open", "inst", "mix", "cheque"]')
open(p,'w',encoding='utf-8').write(s)
