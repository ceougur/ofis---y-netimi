// 2.5.3 P1f — B4 (S-P1-FREN = A — KULLANICI 21.12.2026 08:58 UTC, AYNEN: "önerini uygula ANCAK düzeltmeleri ana oturumda sen yap, ajana verme"; iş listesi D BM-253-SORU-P1FREN:
// "Kartı Kapat'la kapanmış kartta var olan tahsilat büyütülemez").
// Olay (dar kontrol dk-p1 B4): KS41-5 = A ("kapalı karta Taksit Tahsilatı girilemez") yeni tahsilatı ve Silinenler'den geri yüklemeyi reddediyordu; kapalı karttaki 300'lük tahsilat ise
// düzeltmeyle 500'e büyütülebiliyordu (kapalı karta 200 TL para giriyordu).
// KÂHİN (ders 5): kararın metni + KS41-5 = A + KS42-3 = A ("Yeniden Aç görmüş kart açık sayılır, normal sınırla"). Sayılar elle: F 900 = 3 × 300; karttan 300 + 100 tahsilat → Ödenen 400,
// Kalan 500, cari bakiyesi 500; Kartı Kapat (Borçta Kalsın: kalan carinin borcunda kalır).
// DERS 59 — hangi yanlış kod bu dosyayı geçerdi? (her biri en az bir denetimde kırmızı):
//   (a) eski kod: büyütme 200 → kırmızı; (b) kapalı kartta HER düzeltmeyi reddeden kod: küçültme / tutarı aynı not düzeltmesi 200 beklenir → kırmızı;
//   (c) "Fazlasını Avans Yaz" (overpay) ile kuralı aşan kod: overpay'li büyütme de 409 beklenir → kırmızı; (d) bir kez kapatılmış kartı Yeniden Aç'tan sonra da reddeden kod: açılmış
//   kartta büyütme 200 beklenir → kırmızı; (e) reddi yazdıktan sonra veren / yarım yazan kod: her retten sonra satırın tutarı, kartın Ödenen'i ve cari bakiyesi okunur → kırmızı.
// Gerçek program, akan sahte saat (ders 13 / 14), lisans servisi yalıtık (ders 30).
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { loginAdmin, startTestServer } from "./helpers.mjs";

const NOW = "2027-02-02T10:00:00+03:00";
const unwrap = response => ({ ...response, data: response.data && typeof response.data === "object" && "ok" in response.data ? (response.data.ok ? response.data.data : response.data) : response.data });

describe("2.5.3 P1f B4 — Kartı Kapat'la kapanmış kartta var olan tahsilat büyütülemez; küçültme, silme, tutarı değişmeyen düzeltme serbest; Yeniden Aç'ta normal sınır", () => {
  let server;
  let api;
  before(async () => {
    server = await startTestServer({ now: { time: NOW, fixed: false }, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
    const client = await loginAdmin(server);
    api = {
      get: async url => unwrap(await client.get(url)),
      post: async (url, body) => unwrap(await client.post(url, body)),
      put: async (url, body) => unwrap(await client.put(url, body)),
      del: async url => unwrap(await client.del(url)),
    };
  });
  after(async () => server?.close());
  const must = async (label, promise) => {
    const res = await promise;
    assert.equal(res.status, 200, `${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
    return res.data;
  };
  const store = () => server.app.store;
  // F 01.12 900 = 3 × 300 (01.02 / 01.03 / 01.04.2027); karttan 10.12 300 (E1) + 12.12 100 (E2); Kartı Kapat (onaylanan kalan 500).
  async function closedCard(name) {
    const acc = await must("cari", api.post("/api/workspace/accounts", { name, type: "customer", registeredOn: "2026-09-01" }));
    const f = await must("satış faturası", api.post("/api/workspace/invoices", { kind: "sale", accountId: acc.id, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true }));
    const planId = f.planId || f.plan?.id;
    assert.ok(planId, "faturanın taksit kartı");
    await must("kart tahsilatı 300", api.post(`/api/workspace/plans/${planId}/entries`, { kind: "in", amount: "300", method: "cash", date: "2026-12-10", cashForce: true }));
    await must("kart tahsilatı 100", api.post(`/api/workspace/plans/${planId}/entries`, { kind: "in", amount: "100", method: "cash", date: "2026-12-12", cashForce: true }));
    const [e1, e2] = store().all("SELECT id FROM plan_entries WHERE plan_id = ? AND kind = 'in' ORDER BY rowid", planId).map(row => row.id);
    const card = await must("kart penceresi", api.get(`/api/workspace/plans/${planId}`));
    assert.deepEqual([card.totals.paid, card.totals.remaining], [400, 500], "kapatmadan önce (kâhin)");
    await must("Kartı Kapat", api.put(`/api/workspace/plans/${planId}`, { status: "closed", closeRemaining: 500 }));
    assert.equal(store().get("SELECT status FROM plans WHERE id = ?", planId).status, "closed");
    return { accountId: acc.id, planId, e1, e2 };
  }
  // Para durumu: satırların tutarı (sırayla), kartın Ödenen'i, cari bakiyesi.
  async function money(c) {
    const rows = store().all("SELECT amount FROM plan_entries WHERE plan_id = ? AND kind = 'in' ORDER BY rowid", c.planId).map(row => row.amount);
    const card = await must("kart penceresi", api.get(`/api/workspace/plans/${c.planId}`));
    const acc = await must("cari kartı", api.get(`/api/workspace/accounts/${c.accountId}`));
    return { satirlar: rows, odenen: card.totals.paid, bakiye: acc.totals.balance };
  }
  const edit = (c, id, amount, date, extra = {}) => api.put(`/api/workspace/plans/${c.planId}/entries/${id}`, { kind: "in", amount: String(amount), method: "cash", date, cashForce: true, ...extra });
  const rejected = (res, label) => {
    assert.equal(res.status, 409, `${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
    assert.equal(res.data.code, "plan-closed", `${label}: ret kodu`);
    assert.match(String(res.data.error), /Kartı Kapat.*tahsilat tutarı büyütülmez.*Yeniden Aç/, `${label}: ret iletisi nedeni ve yolu söylemeli: ${res.data.error}`);
  };

  it("kapalı kart: büyütme (Fazlasını Avans Yaz ile de) 409 ve hiçbir şey yazılmaz; tutarı aynı not düzeltmesi, küçültme ve silme serbest; Silinenler'den geri yükleme 409 (KS41-5 aynen)", async () => {
    const c = await closedCard("B4 Kapalı Kart");
    assert.deepEqual(await money(c), { satirlar: [300, 100], odenen: 400, bakiye: 500 }, "kapatma parayı değiştirmez");
    rejected(await edit(c, c.e1, 500, "2026-12-10"), "300 → 500");
    assert.deepEqual(await money(c), { satirlar: [300, 100], odenen: 400, bakiye: 500 }, "ret sonrası para aynı");
    rejected(await edit(c, c.e1, 500, "2026-12-10", { overpay: true }), "300 → 500 Fazlasını Avans Yaz");
    rejected(await edit(c, c.e2, 100.01, "2026-12-12"), "100 → 100,01 (kuruş)");
    assert.deepEqual(await money(c), { satirlar: [300, 100], odenen: 400, bakiye: 500 }, "ret sonrası para aynı");
    await must("tutarı aynı not düzeltmesi", edit(c, c.e1, 300, "2026-12-10", { note: "makbuz no düzeltildi" }));
    assert.equal(store().get("SELECT note FROM plan_entries WHERE id = ?", c.e1).note, "makbuz no düzeltildi");
    await must("100 → 50 küçültme", edit(c, c.e2, 50, "2026-12-12"));
    assert.deepEqual(await money(c), { satirlar: [300, 50], odenen: 350, bakiye: 550 }, "küçültme yazıldı");
    await must("silme", api.del(`/api/workspace/plans/${c.planId}/entries/${c.e2}`));
    assert.deepEqual(await money(c), { satirlar: [300], odenen: 300, bakiye: 600 }, "silme yazıldı");
    const trash = await must("Silinenler", api.get("/api/admin/trash"));
    const item = (Array.isArray(trash) ? trash : trash.items || []).find(row => JSON.stringify(row).includes(c.e2));
    assert.ok(item, "silinen tahsilat Silinenler'de");
    const restore = await api.post("/api/admin/trash/restore", { id: item.id });
    assert.equal(restore.status, 409, `geri yükleme: ${restore.status} ${JSON.stringify(restore.data).slice(0, 200)}`);
    assert.equal(restore.data.code, "plan-closed");
    assert.deepEqual(await money(c), { satirlar: [300], odenen: 300, bakiye: 600 }, "geri yükleme reddi sonrası para aynı");
  });

  it("Yeniden Aç görmüş kart açık sayılır (KS42-3 = A): aynı büyütme normal sınırla yazılır", async () => {
    const c = await closedCard("B4 Yeniden Açılan Kart");
    await must("Yeniden Aç", api.put(`/api/workspace/plans/${c.planId}`, { status: "active" }));
    assert.equal(store().get("SELECT status FROM plans WHERE id = ?", c.planId).status, "active");
    await must("300 → 500 açık kartta", edit(c, c.e1, 500, "2026-12-10"));
    assert.deepEqual(await money(c), { satirlar: [500, 100], odenen: 600, bakiye: 300 }, "açık kartta büyütme yazıldı");
  });
});
