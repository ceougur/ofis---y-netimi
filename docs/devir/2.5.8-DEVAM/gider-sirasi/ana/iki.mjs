// iki.mjs <ağaç>: iadeli kişi ve "mal arada" sonrası ön okuma — iki sürüm yan yana
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const { bootGO, must } = await import(`${process.argv[2]}/test/gider-odemesi-255-ortak.mjs`);
const go = await bootGO({ now: { time: "2026-11-05T10:00:00+03:00" } });
const ACC = "/api/workspace/accounts";
const g = (c, a, d) => go.gider(c, a, d, "rent").then(r => r.entryId);
const al = (c, a, d) => go.yaz(c, { kind: "in", amount: a, date: d });
for (const sira of ["eski-yeni", "yeni-eski"]) {
  const d = await go.cari(`iadeli ${sira}`, "other");
  await al(d, 10000, "2026-10-01");
  const f = await go.alis(d, 6000, "2026-10-05");
  const belge = await must("fatura", go.api.get(`/api/workspace/invoices/${f.id}`));
  await must("iade", go.api.post("/api/workspace/invoices", { kind: "purchase_return", accountId: d, originalId: f.id, issueDate: "2026-10-06", lines: [{ originLineId: belge.lines[0].id, name: "Hizmet", qty: 0.5, unitPrice: 6000, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" } }));
  const ids = {};
  for (const x of sira.split("-")) ids[x] = x === "eski" ? await g(d, 8000, "2026-10-10") : await g(d, 2000, "2026-10-20");
  console.log("iadeli", sira, "bakiye", await go.bakiye(d), "eski", go.tutar(ids.eski), "yeni", go.tutar(ids.yeni));
}
{
  const c = await go.cari("mal arada", "other");
  await al(c, 10000, "2026-09-01");
  const a = await g(c, 50000, "2026-09-10");
  await go.alis(c, 30000, "2026-09-15");
  const b = await g(c, 20000, "2026-09-20");
  console.log("mal arada bakiye", await go.bakiye(c), go.tutar(a), go.tutar(b), JSON.stringify((await go.api.get(`${ACC}/${c}/open-payable?date=2026-11-05`)).data.data));
  const e = await g(c, 1000, "2026-11-05");
  console.log("  yeni 1.000 gider", go.tutar(e), "bakiye", await go.bakiye(c));
}
process.exit(0);
