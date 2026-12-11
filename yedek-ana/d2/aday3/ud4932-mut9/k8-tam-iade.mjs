// UD #4932 tohum 9 (ana oturum, ders 6): işlem 2789'un sınıfı — kilit altında yazılmış TAM tutarlı iadesi olan taksitli faturanın kartına tahsilat.
// Aynı kurgu 2.5.1'in GERÇEK koduyla (ROOT=/root/destek-ortam/ana-yk/eski-v2.5.1) ve aday 3'le (ROOT=/root/destek-ortam/ana-yk/aday3k) koşulur;
// her tahsilat denemesinin yanıt kodu / kalanı ve kartın toplamları yazılır. Beklenen (kodu görmeden, kararlardan): BM-UD4586E-K8 / BM-SORU-39 (5) —
// kilitli hâlde kartın KENDİ tahsilat sınırı 2.5.1'deki gibi; 2.5.1'de tam iade kartı sıfıra keser → kalan 0 → 409 plan-paid (iki kodda da).
// Kullanım: ROOT=<kod> TZ=<dilim> HUKUK_LICENSE_URL=http://127.0.0.1:9 node --disable-warning=ExperimentalWarning k8-tam-iade.mjs
const ROOT = process.env.ROOT;
if (!ROOT) throw new Error("ROOT verilmedi");
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const { startTestServer, loginAdmin } = await import(`${ROOT}/test/helpers.mjs`);
const bekle = () => new Promise(resolve => setTimeout(resolve, 15));
const kurus = v => Math.round((Number(v) || 0) * 100);
const okOf = async (label, promise) => {
  const res = await promise;
  if (!(res.status >= 200 && res.status < 300)) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
  return res.data?.data ?? res.data;
};
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
// Saat AKAR (hayalet5'teki NOW_AKAN gibi): kilidin ve kayıtların yazım anları sıralı.
const server = await startTestServer({ now: { time: "2027-01-15T10:00:00+03:00" } });
try {
  const api = await loginAdmin(server);
  const C = (await okOf("cari", api.post("/api/workspace/accounts", { name: "Tam İade Kilit", type: "customer", registeredOn: "2026-10-01" }))).id;
  const f = await okOf("taksitli fatura", api.post("/api/workspace/invoices", {
    kind: "sale", accountId: C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }],
    payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true,
  }));
  const P = f.planId || f.plan?.id;
  if (!P) throw new Error("faturanın kartı açılmadı");
  const line = f.lines?.[0]?.id || (await okOf("fatura", api.get(`/api/workspace/invoices/${f.id}`))).lines[0].id;
  await bekle();
  await okOf("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  await bekle();
  const R = await okOf("tam iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: C, originalId: f.id, issueDate: "2027-01-10", lines: [{ originLineId: line, qty: 3 }], payment: {}, force: true, cashForce: true }));
  await bekle();
  const kart = async label => {
    const d = await okOf("kart", api.get(`/api/workspace/plans/${P}`));
    const t = d.totals || {};
    console.log(`${label}: kart toplam ${kurus(d.total ?? t.total)} · ödenen ${kurus(t.paid)} · kalan ${kurus(t.remaining)} · taksit ${(d.items || []).map(i => `${i.dueDate}:${kurus(i.amount)}/${kurus(i.remaining)}`).join(" ") || "-"}`);
  };
  console.log(`KÖK ${ROOT} · TZ ${process.env.TZ || "-"} · iade ${R.number || R.id}`);
  await kart("iadeden sonra");
  for (const amount of ["5969", "500", "1"]) {
    const r = await api.post(`/api/workspace/plans/${P}/entries`, { kind: "in", amount, method: "cash", date: "2027-01-15", cashForce: true });
    const body = r.data || {};
    console.log(`tahsilat ${amount}: ${r.status} ${body.code || ""} kalan ${body.remaining ?? "-"} · ${String(body.error || "").slice(0, 90)}`);
  }
  await kart("denemelerden sonra");
} finally {
  await server.close?.();
}
