# Yoğunlaştırılmış motor: 2 müşteri, kart / fatura iptali sık. Yeni ve eski model kuralıyla ayrı dosya.
import re
for src,dst in (("test/mutabakat/motor.mjs","test/mutabakat/dkm3-yogun-yeni.mjs"),("test/mutabakat/dkm3-eski-motor.mjs","test/mutabakat/dkm3-yogun-eski.mjs")):
    s=open(src,encoding='utf8').read()
    def r(a,b,n=1):
        global s
        assert s.count(a)==n,(dst,a,s.count(a)); s=s.replace(a,b)
    r('const customers = accounts.filter(a => a.type === "customer");','const customers = accounts.filter(a => a.type === "customer").slice(0, Number(process.env.DK_MUS || 2));')
    r('const k = R.pick(["debt", "credit", "in", "out"]);','const k = R.pick(["debt", "credit", "in", "in", "credit", "out"]);')
    r('const pay = R.pick(["cash", "cash", "card", "bank", "account", "none"]);','const pay = "account";')
    r('const plan = pay === "account" && R.chance(0.3)','const plan = pay === "account" && R.chance(0.6)')
    r('const total = covers ? Math.max(1, Math.min(free, moneyCents(1, 20000)))','const total = covers ? free')
    r('const covers = R.chance(0.5);','const covers = R.chance(0.85);')
    i=s.index('  const WEIGHTS = ['); j=s.index('  ].filter(',i)
    s=s[:i]+'''  const WEIGHTS = [
    ["satis", 24], ["alim", 5], ["kasa", 2], ["cari", 12], ["taksit-tahsil", 9], ["kart", 10], ["iade", 4], ["cari-duzelt", 2], ["cari-sil", 2], ["taksit-sil", 2], ["kart-kapat", 1], ["kart-sil", 2],
    ["fatura-satis", 18], ["fatura-iade", 3], ["fatura-iptal", 20], ["cek-tahsil", 2], ["pos-tahsil", 3], ["pos-iade", 1],
'''+s[j:]
    r('const acc = R.pick(accounts);','const acc = R.pick(R.chance(0.8) ? customers : accounts);')
    if 'yeni' in dst:
        r('        for (const row of rows) row.p.total = row.now;','        for (const row of rows) row.p.total = row.now;\n          (report.benimsenen ||= []).push({ bakiye: M.cari.get(accountId), cash, gone, rows: rows.map(({ p, ...x }) => x) });')
    i=s.index('    const cash = (await api("GET", "/api/workspace/cash?method=all")).data;', s.index('  async function verify(where)')); j=s.index('    const list = (await api("GET", "/api/workspace/accounts?status=all&limit=500"',i); s=s[:i]+s[j:]
    a='programda yok (model ${tl(p.total)})`);\n'
    r(a,a+'    if (problems.length) report.mismatches.push({ at: where, problems });\n    if (problems.length || !process.env.DK_TAM) return problems;\n')
    open(dst,'w',encoding='utf8').write(s)
