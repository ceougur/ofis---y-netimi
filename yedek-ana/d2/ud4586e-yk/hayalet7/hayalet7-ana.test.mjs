// hayalet7 (11.12.2026; ana oturum, ders 6 / 16 — dar kontrol dk-ud4586e B-2'nin yeniden üretimi + v2.5.1'in GERÇEK koduyla karşılaştırma): aynı faturaya kilitten SONRA iki
// işaretli iade (R1 10.01, R2 20.01); R1 iptal edilince R2'nin kapattığı / kestiği taksit hangisi? İki yol: (1) kaldır → R1 iptal → 31.12'ye yeniden koy → yeniden kaldır (ajanın yolu);
// (2) kilit hiç değişmeden R1 iptal → kaldır (ajanın denemediği yol). İki "bugün" (HAYALET_NOW): 15.02.2027 ve 15.03.2027. Beklenen BEKLENEN.txt'te (koşudan ÖNCE yazıldı).
// Düzen hayalet4'ten (aynı yardımcılar; hayalet4 → hayalet3 → hayalet2 → test/ud4586b-iade-kart-252.test.mjs). Lisans servisi yok (ders 30).
import assert from "node:assert/strict";
import { appendFileSync as eklemeYaz, mkdtempSync, rmSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { describe, it } from "node:test";
import { CURRENT, bootVersion } from "./guvenilirlik/surumler.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const NOW = { time: process.env.HAYALET_NOW || "2027-03-15T10:00:00+03:00", fixed: true };
const kurus = value => Math.round((Number(value) || 0) * 100);
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const bekle = () => new Promise(resolve => setTimeout(resolve, 15));
const okOf = async (label, promise) => {
  const res = await promise;
  assert.ok(res.status >= 200 && res.status < 300, `${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
  return res.data;
};
const lockTo = async (api, day) => {
  await bekle();
  await okOf(`kilit ${day || "kaldır"}`, api.put("/api/admin/period-lock", { lockedUntil: day, force: true }));
  await bekle();
};
const sale = (api, C, date, amount, qty = 1, name = "Eski Hizmet") =>
  okOf(`fatura ${date}`, api.post("/api/workspace/invoices", { kind: "sale", accountId: C, issueDate: date, lines: [{ name, qty, unitPrice: amount, discountRate: 0, vatRate: 0 }], payment: { ...pay, rest: "open" }, force: true, cashForce: true }));
const iadeYaz = async (api, ids, date, adet) =>
  (await okOf(`iade ${date}`, api.post("/api/workspace/invoices", { kind: "sale_return", accountId: ids.C, originalId: ids.F, issueDate: date, lines: [{ originLineId: ids.line, qty: adet }], payment: {}, force: true, cashForce: true }))).id;
// Veri: D 1.000 (01.11.2026); F 01.12.2026 900 = 3 × 300 (01.02 / 01.03 / 01.04.2027), kart tahsilatı yok; kilit 31.12; R1 10.01 ve R2 20.01, ikisi 1 adet (kilitten sonra → işaretli).
async function kur(api) {
  const ids = {};
  ids.C = (await okOf("cari", api.post("/api/workspace/accounts", { name: "Kart İade Kilit Aşan", type: "customer", registeredOn: "2026-10-01" }))).id;
  ids.D = (await sale(api, ids.C, "2026-11-01", 1000)).id;
  const f = await okOf("taksitli fatura", api.post("/api/workspace/invoices", {
    kind: "sale", accountId: ids.C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }],
    payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true,
  }));
  ids.F = f.id;
  ids.P = f.planId || f.plan?.id;
  assert.ok(ids.P, "faturanın kendi kartı açıldı");
  ids.line = f.lines?.[0]?.id || (await okOf("fatura", api.get(`/api/workspace/invoices/${ids.F}`))).lines[0].id;
  await lockTo(api, "2026-12-31");
  ids.R1 = await iadeYaz(api, ids, "2027-01-10", 1);
  ids.R2 = await iadeYaz(api, ids, "2027-01-20", 1);
  return ids;
}
async function oku(api, store, ids) {
  const plan = await okOf("kart", api.get(`/api/workspace/plans/${ids.P}`));
  const totals = plan.totals || plan.plan?.totals || {};
  const items = plan.items || plan.plan?.items || [];
  const open = async id => {
    const inv = await okOf("fatura", api.get(`/api/workspace/invoices/${id}`));
    return kurus("ownOpen" in inv ? inv.ownOpen : inv.open);
  };
  const acc = (await okOf("cari", api.get(`/api/workspace/accounts/${ids.C}`))).totals;
  return {
    db: [kurus(store.get("SELECT total FROM plans WHERE id = ?", ids.P)?.total), store.all("SELECT due_date AS d, amount FROM plan_items WHERE plan_id = ? ORDER BY due_date, seq", ids.P).map(row => `${row.d}:${kurus(row.amount)}`).join(" ")],
    kart: [kurus(totals.total), kurus(totals.paid), kurus(totals.remaining)],
    acikTaksit: items.filter(item => kurus(item.remaining) > 0).map(item => `${item.dueDate}:${kurus(item.remaining)}`).join(" "),
    f: await open(ids.F),
    d: await open(ids.D),
    bakiye: kurus(acc.balance),
    gecikmis: kurus(acc.overdueDebt),
  };
}
const isaret = (store, id) => store.get("SELECT json_extract(payment_json, '$.lockAwareReturn') AS v FROM invoices WHERE id = ?", id)?.v ?? null;
const OUT = process.env.HAYALET_OUT;
const HUCRE = [["yeni", CURRENT], ["v251", "v2.5.1"]];
// Adımlar: ["kaldır" | "31.12" | "iptal"] — iptal = R1'in iptali.
const YOL = [
  ["kaldir-iptal-31.12-kaldir", ["kaldır", "iptal", "31.12", "kaldır"]],
  ["kilitli-iptal-kaldir", ["iptal", "kaldır"]],
];
describe("ana oturum — hayalet7: iki işaretli iadeden birinin iptali (yeni ↔ v2.5.1)", () => {
  for (const [ad, surum] of HUCRE) for (const [yAd, adimlar] of YOL) {
    it(`${ad} · ${yAd}`, { timeout: 300_000 }, async t => {
      const root = mkdtempSync(path.join(tmpdir(), "hayalet7-"));
      const dirs = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups") };
      try {
        let ids;
        const satir = { surum: ad, yol: yAd, bugun: NOW.time.slice(0, 10), tz: process.env.TZ || "" };
        const a = await bootVersion(surum, { ...dirs, now: NOW, integrityScan: false });
        try {
          const api = await a.login();
          ids = await kur(api);
          satir.isaret = [isaret(a.app.store, ids.R1), isaret(a.app.store, ids.R2)];
          satir.adimlar = [["iki-iade", await oku(api, a.app.store, ids)]];
          for (const adim of adimlar) {
            if (adim === "iptal") await okOf("R1 iptal", api.post(`/api/workspace/invoices/${ids.R1}/cancel`, { reason: "hayalet7", cashForce: true }));
            else await lockTo(api, adim === "kaldır" ? null : "2026-12-31");
            satir.adimlar.push([adim, await oku(api, a.app.store, ids)]);
          }
        } finally {
          await a.close();
        }
        const b = await bootVersion(surum, { ...dirs, now: NOW, integrityScan: false });
        try {
          const api = await b.login();
          satir.adimlar.push(["acilis", await oku(api, b.app.store, ids)]);
        } finally {
          await b.close();
        }
        t.diagnostic(JSON.stringify(satir));
        if (OUT) eklemeYaz(OUT, JSON.stringify(satir) + "\n");
      } finally {
        rmSync(root, { recursive: true, force: true });
      }
    });
  }
});
