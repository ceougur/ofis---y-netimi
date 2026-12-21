// dk-g1 — madde 4 / 5 sondası: kilitli döneme ait taksitli faturaya kilitten sonra yazılan iade; HER okuyucu (kart penceresi, cari özeti, Taksitler
// listesi, Cari Listesi, Tahsilat Takvimi (dues), Vade Takip, Nakit Akış, rapor merkezi taksit raporları, Kasa). Kullanım: node <betik> <ağaç> <senaryo>
// Senaryolar: temel (iade 1 adet, 1. taksit gecikmiş), tam (iade 3 adet), iptal (iade sonra iptal), kilitac (iade sonra kilit kalkar),
// kapsayan (Mevcut Borç kartı), tahsil (iade sonra karttan Taksit Tahsilatı = collectLeft), sil (kart silinip geri yüklenir), coklu (iki iade),
// kilitsiztam (kilit yok, kart 900 parayla ödenmiş, sonra iade), sonrakilit (iade kilitsizken, kilit sonra)
const [tree, senaryo = "temel"] = process.argv.slice(2);
await import(`${tree}/test/fixtures/surec-saati-sabah.mjs`);
const P = await import(`${tree}/test/banka-220-pos-ortak.mjs`);
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const L = (name, price, qty = 1) => ({ name, qty, unitPrice: price, discountRate: 0, vatRate: 0 });
const k = P.kurus;
const ctx = await P.bootBank({ now: { time: "2027-01-20T10:00:00+03:00", fixed: true } });
const api = ctx.api;
const out = { tree: tree.split("/").pop(), senaryo, tz: process.env.TZ || "" };
try {
  const C = await P.must("cari", api.post("/api/workspace/accounts", { name: "Sonda İade", type: "customer", registeredOn: "2026-10-01" }));
  const kapsayan = senaryo === "kapsayan";
  const F = await P.must("fatura", api.post("/api/workspace/invoices", { kind: "sale", accountId: C.id, issueDate: "2026-12-01", lines: [L("Hizmet", 300, 3)], payment: kapsayan ? pay : { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-01-15" } }, force: true, cashForce: true }));
  let planId = F.planId || F.plan?.id;
  const lineId = (await P.must("fatura", api.get(`/api/workspace/invoices/${F.id}`))).lines[0].id;
  if (kapsayan) {
    const r = await P.must("Mevcut Borç kartı", api.post("/api/workspace/plans", { name: "Kart M", registeredOn: "2026-12-02", total: "900,00", accountId: C.id, mode: "auto", count: "3", firstDue: "2027-01-15", coversBalance: true }));
    planId = r.id ?? r.plan?.id;
  }
  await P.must("kart tahsilatı", api.post(`/api/workspace/plans/${planId}/entries`, { kind: "in", amount: senaryo === "kilitsiztam" ? "900" : "200", method: "cash", date: "2026-12-10", cashForce: true }));
  if (!["kilitsiztam", "sonrakilit"].includes(senaryo)) await P.must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  const adet = senaryo === "tam" ? 3 : 1;
  const R = await P.must("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: C.id, originalId: F.id, issueDate: "2027-01-10", lines: [{ originLineId: lineId, qty: adet }], payment: {}, force: true, cashForce: true }));
  const adim = {};
  if (senaryo === "sonrakilit") adim.kilit = (await api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true })).status;
  if (senaryo === "coklu") adim.iade2 = (await api.post("/api/workspace/invoices", { kind: "sale_return", accountId: C.id, originalId: F.id, issueDate: "2027-01-12", lines: [{ originLineId: lineId, qty: 1 }], payment: {}, force: true, cashForce: true })).status;
  if (senaryo === "iptal") {
    const r = await api.post(`/api/workspace/invoices/${R.id}/cancel`, { reason: "sonda" });
    adim.iptal = `${r.status} ${JSON.stringify(r.data).slice(0, 160)}`;
  }
  if (senaryo === "kilitac") {
    const r = await api.put("/api/admin/period-lock", { lockedUntil: "", force: true });
    adim.kilitac = `${r.status} ${JSON.stringify(r.data).slice(0, 120)}`;
  }
  if (senaryo === "sil") {
    const d = await api.del(`/api/workspace/plans/${planId}`);
    adim.sil = `${d.status} ${JSON.stringify(d.data).slice(0, 160)}`;
    const r = await api.post("/api/admin/trash/restore", { id: `plan:${planId}` });
    adim.geri = `${r.status} ${JSON.stringify(r.data).slice(0, 160)}`;
  }
  const oku = async () => {
    const o = {};
    const pen = await api.get(`/api/workspace/plans/${planId}`);
    if (pen.status !== 200) return { pencere: `${pen.status} ${JSON.stringify(pen.data).slice(0, 200)}` };
    const t = pen.data.totals;
    o.pencere = { toplam: k(t.total), tahsil: k(t.paid), iade: k(t.returned || 0), kalan: k(t.remaining), gecikmis: k(t.overdue || 0), gecikenSayi: t.overdueCount, kendi: [k(t.ownPaid), k(t.ownRemaining)], durum: pen.data.state };
    o.taksit = pen.data.items.map(i => `${i.no}:${k(i.paid)}/${k(i.returned)}/${k(i.remaining)}/${i.returnClosed ? "İADE" : i.state}`);
    o.iadeSatiri = (pen.data.returnRows || []).map(r => `${r.date}:${r.no}:${k(r.amount)}`);
    o.hareket = pen.data.entries.map(e => `${e.date}:${e.kind}:${k(e.amount)}`);
    const card = await P.must("cari kartı", api.get(`/api/workspace/accounts/${C.id}`));
    const oz = card.plans.find(p => p.id === planId);
    o.cariOzet = oz ? { tahsil: k(oz.totals.paid), iade: k(oz.totals.returned || 0), kalan: k(oz.totals.remaining), collectLeft: "collectLeft" in oz.totals ? k(oz.totals.collectLeft) : "yok", kendiKalan: k(oz.totals.ownRemaining ?? NaN), durum: oz.state } : "yok";
    o.cari = { bakiye: k(card.totals.balance), gecikmis: k(card.totals.overdueDebt), taksittenKalan: k(card.totals.planRemaining) };
    const liste = await P.must("liste", api.get("/api/workspace/plans?status=all"));
    const s = (liste.plans || []).find(p => p.id === planId);
    o.liste = s ? [k(s.totals.paid), k(s.totals.returned || 0), k(s.totals.remaining), s.state] : "yok";
    const accs = await P.must("cari listesi", api.get("/api/workspace/accounts"));
    const row = (accs.accounts || accs.rows || []).find(a => a.id === C.id);
    o.cariListesi = row ? JSON.stringify(Object.fromEntries(Object.entries(row).filter(([key]) => /balance|overdue|plan|remaining/i.test(key)))) : "yok";
    const dues = await api.get("/api/workspace/dues");
    o.dues = dues.status === 200 ? (dues.data.items || dues.data.dues || []).filter(i => JSON.stringify(i).includes(C.id) || JSON.stringify(i).includes(planId)).map(i => `${i.dueDate}:${k(i.amount)}:${i.label || i.title}`) : dues.status;
    const vt = await api.get("/api/workspace/overview/vade-takip?from=2026-01-01&to=2027-12-31");
    o.vade = vt.status === 200 ? (vt.data.items || vt.data.rows || []).filter(i => JSON.stringify(i).includes(C.id) || JSON.stringify(i).includes(planId)).map(i => `${i.date || i.dueDate}:${k(i.amount)}:${i.label}:${i.state || ""}`) : vt.status;
    const na = await api.get("/api/workspace/overview/nakit-akisi?from=2027-01-01&to=2027-12-31");
    o.nakit = na.status === 200 ? JSON.stringify(na.data.flows || na.data.items || na.data.rows || na.data).slice(0, 600) : na.status;
    for (const id of ["taksit-kartlari", "taksit-vadeleri", "geciken-taksitler", "taksit-performans", "taksit-tahsilatlari"]) {
      const r = await api.get(`/api/workspace/report-center/${id}?preset=thisYear&from=2026-01-01&to=2027-12-31`);
      o[id] = r.status === 200 ? JSON.stringify({ rows: r.data.rows, total: r.data.total }).slice(0, 700) : `${r.status}`;
    }
    return o;
  };
  out.adim = adim;
  out.okuma = await oku();
  const mt = await api.get("/api/workspace/ledger/integrity");
  out.mutabakat = mt.status === 200 ? (mt.data.checks || []).filter(c => !c.ok).map(c => `${c.code}:${c.name}:${JSON.stringify(c.sample || "").slice(0, 200)}`) : `${mt.status} ${JSON.stringify(mt.data).slice(0, 200)}`;
  out.mutabakatSayi = mt.status === 200 ? (mt.data.checks || []).length : null;
  // madde 5: seçicinin önerisi sunucuda kabul / ret
  if (["temel", "tam", "kapsayan", "tahsil", "coklu"].includes(senaryo)) {
    const oz = out.okuma.cariOzet;
    const secici = oz.collectLeft !== "yok" ? oz.collectLeft : Number.isFinite(oz.kendiKalan) ? oz.kendiKalan : oz.kalan;
    out.secici = { secici, oneriyor: secici > 0 };
    const tahsil = amount => api.post(`/api/workspace/plans/${planId}/entries`, { kind: "in", amount, method: "cash", date: "2027-01-20", cashForce: true, similarOk: true });
    const fazla = await tahsil(((secici + 1) / 100).toFixed(2).replace(".", ","));
    out.secici.fazla = `${fazla.status} ${fazla.data?.code || ""} ${String(fazla.data?.error || fazla.data?.message || "").slice(0, 140)}`;
    if (secici > 0) {
      const tam = await tahsil((secici / 100).toFixed(2).replace(".", ","));
      out.secici.tam = `${tam.status} ${tam.data?.code || ""}`;
      out.sonra = await oku();
    }
  }
  out.db = {
    kart: ctx.store.get("SELECT total, status FROM plans WHERE id = ?", planId),
    kasa: ctx.store.all("SELECT kind, amount, date FROM cash_entries ORDER BY date, rowid").map(r => `${r.date}:${r.kind}:${r.amount}`),
    kartHareket: ctx.store.all("SELECT kind, amount, date FROM plan_entries WHERE plan_id = ? ORDER BY date, rowid", planId).map(r => `${r.date}:${r.kind}:${r.amount}`),
  };
} catch (error) {
  out.hata = String(error?.stack || error).slice(0, 600);
} finally {
  await ctx.server.close();
}
console.log(JSON.stringify(out, null, 1));
