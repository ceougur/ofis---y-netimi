# (5) kabul testinin dişi: aday kodun AYRI kopyasında (m) tek mutant uygular / geri alır. python3 -I mutant.py <kopya> <ad|geri> <asıl dosyalar kökü>
import sys, shutil, os
M, ad, A = sys.argv[1:4]
for f in ["server/routes/invoices.mjs", "server/routes/plans.mjs"]: shutil.copyfile(os.path.join(A, f), os.path.join(M, f))
if ad == "geri": sys.exit(0)
p = os.path.join(M, "server/routes/invoices.mjs"); s = open(p, encoding="utf8").read()
fn = '''  function mutantPaid(original) {
    let map = null; try { map = obligationsOf(original.accountId, () => ledgerFor(original.accountId))?.installments?.get(original.planId) || null; } catch { map = null; }
    let sum = 0; for (const [key, row] of map || []) { if (key === "back") continue; sum += Math.max(0, (Number(row?.collected) || 0) - Object.values(row?.byNote || {}).reduce((t, v) => t + (Number(v) || 0), 0)); }
    return roundMoney(sum);
  }
'''
eski = "      if (p.shrinkPlan(user, original.planId, roundMoney(left - open), note, { log }) > 0) touched.plans.add(original.planId);"
taban = "      const total = Number(store.get(\"SELECT total FROM plans WHERE id = ?\", original.planId)?.total) || 0;\n      const kural = %s;\n      const keep = kural ? mutantPaid(original) : 0;\n      const cut = roundMoney(Math.min(left - open, Math.max(0, total - Math.max(keep, total - left))));\n      if (cut > 0.005 && p.shrinkPlan(user, original.planId, cut, note, { log }) > 0) touched.plans.add(original.planId);"
kural = {
  "M1-yalniz-kismi-iade": "open > 0.005 || total - left > 0.005",                # ödenmiş taksiti yalnız iade KISMİYKEN (faturanın açığı kalmışken) ya da kart parası varken tutan kod
  "M2-yalniz-kilit-kalkinca": "note.includes('Kilidi')",                            # yalnız kilit kalkınca yapılan küçültmede eski kural
  "M3-yalniz-ikinci-iade": "store.get(\"SELECT COUNT(*) n FROM invoices WHERE kind='sale_return' AND status='issued' AND original_id = ?\", original.id).n > 1",  # ikinci iadede eski kural
}
if ad in kural:
    assert s.count(eski) == 1; s = s.replace(eski, taban % kural[ad]); s = s.replace("  function ownCard(user, original,", fn + "  function ownCard(user, original,", 1)
elif ad == "M4-kart-parasini-da-keser":  # kartın kendi tahsilatı da kesilir: Toplam 0
    s = s.replace(eski, eski + "\n      if (open <= 0.005) store.run(\"UPDATE plans SET total = 0 WHERE id = ?\", original.planId);")
elif ad == "M5-sondan-keser":  # kart sondan küçülür
    pp = os.path.join(M, "server/routes/plans.mjs"); q = open(pp, encoding="utf8").read(); i = q.index("function shrinkPlan("); print(q[i:i+1500]); sys.exit(3)
elif ad == "M6-kalan-dusuk":  # (4): kapsayan kart sınıfında hem görünen Kalan hem sınır 100 TL düşük (tutarlı yanlış)
    a = "    return { left: roundMoney(sum), returnId };"; assert s.count(a) == 1; s = s.replace(a, "    return { left: roundMoney(Math.max(0, sum - 100)), returnId };")
    pp = os.path.join(M, "server/routes/plans.mjs"); q = open(pp, encoding="utf8").read(); b = "queueRemaining: remaining, accountPaid"; assert q.count(b) == 1
    q = q.replace(b, "queueRemaining: invoices()?.coverKeptLeft?.(plan.id) ? roundMoney(Math.max(0, remaining - 100)) : remaining, accountPaid"); open(pp, "w", encoding="utf8").write(q)
open(p, "w", encoding="utf8").write(s)
