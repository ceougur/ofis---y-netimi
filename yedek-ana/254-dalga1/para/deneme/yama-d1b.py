# D1b DENEMESİ (ürün kodu değil; ana oturum, 22.12.2026): K sonrası KİLİTSİZ yazılmış satıştan iadenin ≤K faturasından aldığı pay K kuyruğunda ayrılır.
import sys
r=sys.argv[1]
def ed(f, pairs):
    p=r+"/"+f; s=open(p,encoding="utf-8").read()
    for a,b in pairs:
        assert s.count(a)==1,(f,s.count(a),a[:90]); s=s.replace(a,b)
    open(p,"w",encoding="utf-8").write(s)
ed("server/lib/obligation-queue.mjs",[
 ('  Object.defineProperty(result, "offsetShares", { get: () => (shares ||= offsetSharesOf(net)), enumerable: false });\n',
  '  Object.defineProperty(result, "offsetShares", { get: () => (shares ||= offsetSharesOf(net)), enumerable: false });\n  let returnShares = null;\n  Object.defineProperty(result, "returnShares", { get: () => (returnShares ||= returnSharesOf(net)), enumerable: false });\n'),
 ('// Mahsup Et payları (NET geçiş): mahsup kimliği',
  '''// İade payları (NET geçiş): iade faturası kimliği → Map(kalem anahtarı → kuruş). Yalnız iadenin asıl faturaya yazdığı (sıra 4, "linked").
function returnSharesOf(state) {
  const out = new Map();
  for (const item of state.items) {
    for (const closure of item.closures) {
      if (closure.mode !== "linked" || closure.reverse || closure.payer?.kind !== "note" || closure.payer.line?.origin !== "invoice") continue;
      const id = closure.payer.line.sourceId;
      if (!out.has(id)) out.set(id, new Map());
      const map = out.get(id);
      map.set(item.key, (map.get(item.key) || 0) + closure.amount);
    }
  }
  return out;
}

// Mahsup Et payları (NET geçiş): mahsup kimliği'''),
])
ed("server/lib/devir/plan-reader.mjs",[
 ("  if (!later.length) return { lines: own, reserved: new Map(), docs, rows: [] };\n",
  '''  const lateNotes = new Set(lines.filter(line => line.date > K && line.origin === "invoice" && line.kind !== "in" && line.kind !== "out").map(line => line.sourceId));
  const returns = (tables.invoicesOf?.get(party) || []).filter(row => row.kind === "sale_return" && lateNotes.has(row.id) && !Number(row.lockMark) && docs.has(`inv:${row.originalId}`));
  if (!later.length && !returns.length) return { lines: own, reserved: new Map(), docs, rows: [] };
'''),
 ("  if (!cut.size) return { lines: own, reserved, docs, rows };\n",
  '''  const returnShares = returns.length ? full.returnShares : new Map();
  for (const row of returns) {
    const key = `inv:${row.originalId}`;
    const take = Math.round(returnShares.get(row.id)?.get(key) || 0);
    if (!(take > 0)) continue;
    cut.set(key, (cut.get(key) || 0) + take);
    reserved.set(key, (reserved.get(key) || 0) + take);
  }
  if (!cut.size) return { lines: own, reserved, docs, rows };
'''),
])
