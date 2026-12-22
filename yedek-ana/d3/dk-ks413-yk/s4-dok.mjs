// Ana oturum: dk-ks413 'SONRAKİ SÜRÜME 1' (S4) yeniden üretimi ve sınıfı. Devirden ÖNCE yazılmış yeni yıl iadesi: devirli ↔ devirsiz.
// Kullanım: FARK_AGAC=<kod kopyası> TZ=… TMPDIR=… node s4.mjs
import path from "node:path"; import { pathToFileURL } from "node:url";
const A = process.env.FARK_AGAC, yukle = f => import(pathToFileURL(path.join(A, f)).href);
const { startTestServer, loginAdmin } = await yukle("test/helpers.mjs"); const { apiOf } = await yukle("test/banka-210-ortak.mjs"); const { takas } = await yukle("test/fixtures/devir-d4b2-ortak.mjs");
const W = p => `/api/workspace/${p}`, rest = { cash: [], cheques: [], endorse: [] };
// D: elle borç [gün, tutar, vade]; oede: [gün, tutar, karttan mı]; iade: [gün, adet]
const V = {
  V1: { D: ["2026-12-11", 1000], oede: ["2026-12-10", 300], iade: ["2027-01-03", 2] },
  V2: { D: ["2026-12-11", 1000], oede: ["2026-12-10", 300], iade: ["2027-01-03", 1] },
  V8: { D: ["2026-12-11", 1000], oede: ["2026-12-10", 300], iade: ["2026-12-20", 2] },
};
const sonuc = {};
for (const kip of ["devirli"]) {
  let gun = "2026-01-01", t0 = Date.now(); const setGun = g => { gun = g; t0 = Date.now(); };
  const s = await startTestServer({ now: () => new Date(Date.parse(`${gun}T10:00:00+03:00`) + (Date.now() - t0)) });
  try {
    const api = apiOf(await loginAdmin(s)); let co = "";
    const at = u => (co ? `${u}${u.includes("?") ? "&" : "?"}hofCompany=${co}` : u);
    const ok = async (ad, m, u, b) => { const r = await api[m](at(u), b); if (r.status !== 200) throw new Error(`${ad}: ${r.status} ${JSON.stringify(r.data).slice(0, 400)} ${r.error || ""}`); return r.data; };
    co = (await ok("şirket", "post", "/api/companies", { name: "S4 Şirketi" })).company.id;
    const L = {}; setGun("2026-12-01");
    for (const a of Object.keys(V)) { const C = (await ok("cari", "post", W("accounts"), { name: `Cari ${a}`, type: "customer" })).id;
      const f = await ok("fatura", "post", W("invoices"), { kind: "sale", accountId: C, issueDate: "2026-12-01", lines: [{ name: "Mal", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { ...rest, rest: "installments", installments: { count: 3, firstDue: "2027-02-01", everyMonths: 1 } } });
      const o = await ok("oku", "get", W(`invoices/${f.id}`)); L[a] = { C, f: f.id, line: o.lines[0].id, p: o.planId || o.plan?.id }; }
    const iade = (a, d, q) => ok(`iade ${a}`, "post", W("invoices"), { kind: "sale_return", accountId: L[a].C, originalId: L[a].f, issueDate: d, lines: [{ originLineId: L[a].line, name: "Mal", qty: q, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { ...rest, rest: "open" } });
    setGun("2026-12-10"); for (const [a, v] of Object.entries(V)) if (v.oede) { const b = { kind: "in", amount: String(v.oede[1]), method: "cash", date: v.oede[0], note: "ödeme", similarOk: true }; await ok("tahsilat", "post", v.oede[2] ? W(`plans/${L[a].p}/entries`) : W(`accounts/${L[a].C}/entries`), b); }
    setGun("2026-12-11"); for (const [a, v] of Object.entries(V)) if (v.D) await ok("borç", "post", W(`accounts/${L[a].C}/entries`), { kind: "debt", amount: String(v.D[1]), date: v.D[0], ...(v.D[2] ? { dueDate: v.D[2] } : {}), note: "D", similarOk: true });
    setGun("2026-12-20"); for (const [a, v] of Object.entries(V)) if (v.iade[0] === "2026-12-20") await iade(a, v.iade[0], v.iade[1]);
    setGun("2027-01-03"); for (const [a, v] of Object.entries(V)) if (v.iade[0] === "2027-01-03") await iade(a, v.iade[0], v.iade[1]);
    setGun("2027-01-05");
    if (kip === "devirli") { const r = await takas(api, { company: co }); if (r.job.state !== "done") throw new Error(`devir ${r.job.state} ${JSON.stringify(r.job.nedenler || r.job.error).slice(0, 700)}`); }
    if (kip === "devirsiz-kilitli") await ok("kilit", "put", "/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true });
    { const { DatabaseSync } = await import("node:sqlite"); const { readdirSync, statSync } = await import("node:fs");
      const bul = d => readdirSync(d).flatMap(n => { const f = path.join(d, n); return statSync(f).isDirectory() ? bul(f) : /\.(db|sqlite)$/.test(n) ? [f] : []; });
      const dosyalar = bul(s.dataDir); console.log(dosyalar.map(f => f.replace(s.dataDir, "")).join(" | "));
      const f = dosyalar.find(x => /002/.test(x) && !/arsiv|archive|devir/i.test(x.replace(s.dataDir, ""))) || dosyalar.find(x => /002/.test(x)); const db = new DatabaseSync(f, { readOnly: true });
      for (const a of Object.keys(V)) { console.log("\n##", a, f.replace(s.dataDir, ""));
        for (const t of ["account_entries", "plans", "invoices", "debt_opening_items", "devir_items", "opening_items"]) { if (!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(t)) continue; const cols = db.prepare(`PRAGMA table_info(${t})`).all().map(c => c.name); if (!cols.includes("account_id")) continue;
          for (const r of db.prepare(`SELECT rowid AS _r, * FROM ${t} WHERE account_id = ? ORDER BY rowid`).all(L[a].C)) console.log(t, JSON.stringify(Object.fromEntries(Object.entries(r).filter(([k, v]) => v !== null && v !== "" && v !== 0 && !/created|updated|user|version|search|^account_id$/.test(k)))).slice(0, 700)); }
        for (const r of db.prepare("SELECT * FROM plan_items WHERE plan_id IN (SELECT id FROM plans WHERE account_id = ?)").all(L[a].C)) console.log("plan_items", JSON.stringify(r).slice(0, 300)); }
      console.log("\ntablolar:", db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(x => x.name).join(" ")); db.close(); }
    setGun("2027-01-10"); for (const [a, v] of Object.entries(V)) if (v.sonra) await iade(a, v.iade[0], v.iade[1]);
    for (const g of ["2027-01-10", "2027-02-05", "2027-03-05", "2027-04-05"]) { setGun(g);
      for (const a of Object.keys(V)) { const c = await ok("cari", "get", W(`accounts/${L[a].C}`)); const k = (c.plans || [])[0]; const p = k ? await ok("kart", "get", W(`plans/${k.id}`)) : null;
        (sonuc[a] ??= {})[`${kip} ${g.slice(5)}`] = `bak ${c.totals.balance} gec ${c.totals.overdueDebt} kart ${p ? `${p.totals.total}/${p.totals.paid}/${p.totals.returned ?? 0}/${p.totals.remaining} [${p.items.map(i => `${i.dueDate.slice(5)} ${i.amount}→${i.remaining}`).join(", ")}]` : "yok"}`; } }
  } catch (e) { console.log(kip, "HATA", String(e.message).slice(0, 900)); } finally { await s.close(); }
}
for (const a of Object.keys(V)) { console.log(`\n${a} ${JSON.stringify(V[a])}`); for (const g of ["01-10", "02-05", "03-05", "04-05"]) { const [x, y, z] = ["devirsiz", "devirsiz-kilitli", "devirli"].map(k => sonuc[a]?.[`${k} ${g}`]); console.log(` ${g} ${x === z && y === z ? "=" : "≠"} devirsiz: ${x}${y !== x ? `\n         kilitli: ${y}` : ""}${z !== x ? `\n         devirli: ${z}` : ""}`); } }
