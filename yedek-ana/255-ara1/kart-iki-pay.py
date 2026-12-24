# Kart payı (bağımsız göz dk-para3-hesap O-1): bir Alacak Yaz / alışın başka kartın taksitini kapatan kısmı ikinci karta sayılmaz. Kullanım: python3 -I kart-iki-pay.py <ağaç>
import sys
p = sys.argv[1] + "/server/lib/obligation-queue.mjs"; t = open(p, encoding="utf-8").read()
for a, b in [
    ("""  const trimLeft = new Map();
  const trimShares = card => {""", """  // Kalemin kartların taksitlerini doğrudan kapatan kısmı orada sayılır (netted), burada ikinci kez sayılmaz.
  const trimLeft = new Map();
  const onInstallments = item => item.closures.reduce((sum, c) => (c.reverse && (c.payer?.kind === "installment" || c.payer?.kind === "plan-rest") ? sum + c.amount : sum), 0);
  const trimShares = card => {"""),
    ("""      const left = item ? trimLeft.get(item) ?? item.amount0 ?? item.amount : 0;
""", """      const left = item ? trimLeft.get(item) ?? Math.max(0, (item.amount0 ?? item.amount) - onInstallments(item)) : 0;
"""),
]:
    assert t.count(a) == 1, (t.count(a), a[:120]); t = t.replace(a, b)
open(p, "w", encoding="utf-8").write(t)
