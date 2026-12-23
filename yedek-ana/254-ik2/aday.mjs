// node aday.mjs <kod> <devirli 0|1> — kartının bir kısmı şüpheli müşteride, yeni yılda alış 80: Mahsup Et adayları (id, ad, açık)
import { ac, devret, geciciKlasor, islemler, saat, temizle } from "./ortak.mjs";
import { uygula } from "./uret.mjs";
const [kod, dv] = process.argv.slice(2); const s = saat("2026-01-02"); const kok = geciciKlasor(); const side = await ac(kod, kok, s.now);
try {
  const company = (await side.api.post("/api/companies", { name: "A" })).data.company.id; const p = islemler(side.api, company);
  for (const t of ["fatura", "elle", "borc"]) {
    const o = { ad: `A ${t}`, k: [], f: [], od: [], yeniOd: 1 }; s.gun("2026-12-01"); o.C = await p.cari(o.ad); s.gun("2026-12-04");
    const r = await uygula(p, o, { gun: "2026-12-04", op: "kart", i: 0, t, count: 3, ilk: "2027-05-05", toplam: 300, fiyat: 100, ay: 1 }); s.gun("2026-12-10");
    const r2 = await uygula(p, o, { gun: "2026-12-10", op: "supheli", tutar: 150 }); (globalThis.L ||= []).push([t, o, r, r2]);
  }
  s.gun("2027-01-05"); if (dv === "1") await devret(side.api, company, "2026-12-31"); s.gun("2027-01-12");
  for (const [t, o, r, r2] of globalThis.L) {
    const a = await side.api.post(p.w("invoices"), { kind: "purchase", accountId: o.C, issueDate: "2027-01-12", dueDate: "2027-06-01", serialNo: `ALIS-${t}`, number: `ALIS-${t}`, lines: [{ name: "Mal", qty: 1, unitPrice: 80, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true });
    const c = await p.ok("aday", side.api.get(p.w(`invoices/${a.data.id || a.data.invoice?.id}/offsets`)));
    console.log(kod, dv, t, r, r2, a.status, JSON.stringify((c.invoices || []).map(x => ["F", x.number || x.kindLabel, x.open])), JSON.stringify((c.entries || []).map(x => ["S", x.id.slice(0, 46), x.label, x.open ?? x.left])));
    if (process.env.BAGLA && (c.entries || []).length) {
      const id = a.data.id || a.data.invoice?.id; const oku = async () => { const k = await p.ok("kart", side.api.get(p.w(`plans/${o.k[0]}`))); const d = await p.ok("cari", side.api.get(p.w(`accounts/${o.C}`))); const f = await p.ok("fatura", side.api.get(p.w(`invoices/${id}`))); const m = await p.ok("m", side.api.get(p.w("ledger/integrity"))); return `kart ${k.items.map(i => i.remaining ?? i.left ?? i.open).join("/")} bakiye ${d.account?.balance ?? d.balance} alış ${f.payState?.open ?? f.open ?? f.remaining ?? "?"} mut ${m.ok}`; };
      const once = await oku(); const r = await side.api.post(p.w(`invoices/${id}/offsets`), { counterType: "entry", counterId: c.entries[0].id, amount: "80", date: "2027-01-12" });
      console.log("   önce ", once); console.log("   bağla", r.status, r.data?.code || "", String(r.data?.error || "").slice(0, 120)); console.log("   sonra", await oku());
    }
  }
} catch (e) { console.log("HATA", e.stack.slice(0, 900)); } finally { await side.kapat().catch(() => {}); temizle(kok); }
