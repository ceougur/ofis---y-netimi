// 2.5.3 P1 — B 269 (S-UD4932-2 = A — KULLANICI 11.12.2026 21:03 UTC, AYNEN: "önerini uygula ve 2.5.3 iş planına da yaz"): mutabakat motorunun taksit-tahsil K8 dalı kilitli hâlde kartın
// KENDİ kalanını (Toplam − tutulan iade payı − ödenen) kullanır (test/mutabakat/motor.mjs k8Left). Kural karar metinlerinden (BM-SORU-39, BM-UD4586E-K8, S-KS35-2 = A — "kilitten sonra
// yazılan bağlı iade kilitli dönemdeki taksitli faturanın KENDİ kartını da küçültmez"); motor kâhin sayılmaz (ders 5 / 32) — bu test motorun beklentisini programın gerçek yanıtıyla
// karşılaştırır (UD #4932 tohum 9 işlem 2789'daki ret nedeni farkının küçük kurgusu): kart 900 = 3 × 300, Dönem Kilidi 31.12, kilitten sonra iade.
// DERS 59 — hangi yanlış kod bu testi geçerdi? Payı düşmeyen motor (mutant e: k8Left = Toplam − ödenen) tam iadeli kartta 900 der → 100 TL tahsilatı kabul bekler, program 'plan-paid' ile
// reddeder (kırmızı); 1 adet iadeli kartta 700 TL'yi kabul bekler, program 'plan-overpay' der (kırmızı). Payı iki kez düşen ya da iadenin tamamını (geri ödenen dahil) düşen motor 600 TL'lik
// kabulü 'plan-overpay' bekler (kırmızı). Kilitsiz yazılmış iadenin payını düşen motor (lockKept'i okumayan) K kurgusunda 600 yerine 300 der → 600'ü reddeder bekler (kırmızı).
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { describe, it } from "node:test";
import { CURRENT, bootVersion } from "./guvenilirlik/surumler.mjs";
import { k8Left } from "./mutabakat/motor.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const NOW = { time: "2027-02-15T10:00:00+03:00", fixed: true };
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
async function kur(api, ad) {
  const C = (await okOf("cari", api.post("/api/workspace/accounts", { name: ad, type: "customer", registeredOn: "2026-09-01" }))).id;
  const f = await okOf("taksitli fatura", api.post("/api/workspace/invoices", {
    kind: "sale", accountId: C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }],
    payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true,
  }));
  const line = f.lines?.[0]?.id || (await okOf("fatura", api.get(`/api/workspace/invoices/${f.id}`))).lines[0].id;
  return { C, F: f.id, P: f.planId || f.plan?.id, line };
}
const iade = (api, ids, date, qty) => okOf(`iade ${date}`, api.post("/api/workspace/invoices", { kind: "sale_return", accountId: ids.C, originalId: ids.F, issueDate: date, lines: [{ originLineId: ids.line, qty }], payment: {}, force: true, cashForce: true }));
const tahsilat = (api, ids, amount) => api.post(`/api/workspace/plans/${ids.P}/entries`, { kind: "in", amount: String(amount), method: "cash", date: "2027-02-10", cashForce: true });
// Motorun taksit-tahsil dalının beklentisi (K8): kalan 0 → plan-paid; tutar > kalan → plan-overpay; değilse kabul.
const beklenen = (left, amount) => (left <= 0 ? "plan-paid" : amount > left ? "plan-overpay" : "kabul");
const gelen = res => (res.status >= 200 && res.status < 300 ? "kabul" : res.data?.code || res.code || `${res.status}`);
// Motorun kendi modeli (kuruş): kart ve fatura modeli — programdan okunmaz, kurgudan yazılır.
const kart = invoiceId => ({ invoiceId, total: 90000, paid: 0 });
const iadeModel = (originalId, tl, lockKept) => ({ kind: "sale_return", status: "issued", originalId, tryPayable: tl * 100, lockKept, cashRows: [] });

describe("2.5.3 P1 — B 269: motorun K8 dalı kilitli hâlde kartın kendi kalanını kullanır (programın gerçek yanıtıyla)", () => {
  it("k8Left modeli: tam iadeli kart 0, 1 adet iadeli 600, kilitsiz yazılmış iade payı düşülmez (kart küçülmüş sayılır — motor Toplam'ı syncOwn'la küçültür), geri ödenen kısım düşülmez", () => {
    assert.equal(k8Left(kart("F"), [iadeModel("F", 900, true)]), 0);
    assert.equal(k8Left(kart("F"), [iadeModel("F", 300, true)]), 60000);
    assert.equal(k8Left(kart("F"), [iadeModel("F", 300, false)]), 90000);
    assert.equal(k8Left(kart("F"), [{ ...iadeModel("F", 300, true), cashRows: [{ kind: "out", amount: 10000 }] }]), 70000);
    assert.equal(k8Left({ ...kart("F"), paid: 20000 }, [iadeModel("F", 300, true), { ...iadeModel("F", 300, true), status: "cancelled" }, iadeModel("G", 300, true)]), 40000);
    assert.equal(k8Left({ invoiceId: "", total: 50000, paid: 10000 }, []), 40000);
  });
  it("program ↔ motor: tam iadeli kart (100 TL ret 'plan-paid'), 1 adet iadeli kart (600 kabul, 700 'plan-overpay'), kilitsizken yazılmış iade (kart küçülür; 600 kabul)", { timeout: 300_000 }, async t => {
    const tmpRoot = process.env.TMPDIR || tmpdir();
    mkdirSync(tmpRoot, { recursive: true });
    const root = mkdtempSync(path.join(tmpRoot, "p1-motor-k8-"));
    const a = await bootVersion(CURRENT, { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), now: NOW, integrityScan: false });
    try {
      const api = await a.login();
      const tam = await kur(api, "P1 K8 Tam");
      const bir = await kur(api, "P1 K8 Bir");
      const iki = await kur(api, "P1 K8 Iki");
      const kilitsiz = await kur(api, "P1 K8 Kilitsiz");
      await iade(api, kilitsiz, "2026-12-20", 1);
      await lockTo(api, "2026-12-31");
      await iade(api, tam, "2027-01-10", 3);
      await iade(api, bir, "2027-01-10", 1);
      await iade(api, iki, "2027-01-10", 1);
      const satirlar = [];
      const dene = async (label, ids, model, amount) => {
        const left = k8Left(model, model.returns);
        const res = await tahsilat(api, ids, amount);
        satirlar.push(`${label}: motor kalan ${left / 100}, tutar ${amount} → beklenen ${beklenen(left, amount * 100)}, program ${gelen(res)}`);
        return [gelen(res), beklenen(left, amount * 100)];
      };
      const sonuc = [
        await dene("tam iadeli", tam, { ...kart(tam.F), returns: [iadeModel(tam.F, 900, true)] }, 100),
        await dene("1 adet, kalan kadar", bir, { ...kart(bir.F), returns: [iadeModel(bir.F, 300, true)] }, 600),
        await dene("1 adet, kalanı aşan", iki, { ...kart(iki.F), returns: [iadeModel(iki.F, 300, true)] }, 700),
        await dene("kilitsizken yazılmış iade", kilitsiz, { invoiceId: kilitsiz.F, total: 60000, paid: 0, returns: [iadeModel(kilitsiz.F, 300, false)] }, 600),
      ];
      t.diagnostic(satirlar.join(" | "));
      assert.deepEqual(sonuc.map(([program]) => program), ["plan-paid", "kabul", "plan-overpay", "kabul"], `program (karar metinleri): ${satirlar.join(" | ")}`);
      for (const [index, [program, motor]] of sonuc.entries()) assert.equal(motor, program, `motor ↔ program: ${satirlar[index]}`);
    } finally {
      await a.close();
      rmSync(root, { recursive: true, force: true });
    }
  });
});
