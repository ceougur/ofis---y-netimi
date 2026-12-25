// 2.5.5 — Kaydın işlem geçmişi yetkiye uyar: Taksit Kartlarını Görme yetkisi kaldırılmış kullanıcı, kayda bağlı taksit kartının hareketini ve toplamını görmez (cari hareketleriyle aynı kural).
// DERS 59: yanlış kod yetkisiz kullanıcıya da 300,00'lık satırı ve toplamı verir; satırı saklayıp toplamı bırakan kod paidTotal 300 döner. Yetkisi olan (yönetici, yerleşik personel) değişmeden görür.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { apiOf, boot, localDay, must } from "./banka-210-ortak.mjs";

const PAROLA = "Deneme-2026!x";
describe("kayıt geçmişinde taksit hareketleri yetkiye uyar", () => {
  let side;
  const kisi = {};
  before(async () => {
    side = await boot();
    const { api, db, server } = side;
    const cari = await must("cari", api.post("/api/workspace/accounts", { name: "Geçmiş Müşterisi", type: "customer", registeredOn: localDay(-30) }));
    const kart = await must("kart", api.post("/api/workspace/plans", { accountId: cari.id, name: "Eski Kart", total: "900", mode: "auto", count: "3", firstDue: localDay(10) }));
    await must("tahsilat", api.post(`/api/workspace/plans/${kart.id}/entries`, { kind: "in", amount: "300", date: localDay(), method: "cash", similarOk: true }));
    // Kayıttan açılmış eski kart (yeni kart cariden açılır).
    db.prepare("UPDATE plans SET case_key = 'K-1', case_source = ? WHERE id = ?").run(server.app.context.dataset.currentKey() || "", kart.id);
    const rol = await must("özel rol", api.post("/api/admin/roles", { name: "Taksit Görmez", permissions: ["accounts.view", "records.edit", "notes.write"] }));
    for (const [ad, role] of [["gormez", rol.id], ["personel", "personel"]]) {
      await must(`kullanıcı ${ad}`, api.post("/api/admin/users", { username: ad, name: ad, role, password: PAROLA, mustChangePassword: false }));
      const client = server.client();
      assert.equal((await client.login(ad, PAROLA)).status, 200);
      kisi[ad] = apiOf(client);
    }
    kisi.yonetici = api;
  });
  after(() => side.server.close());

  for (const [ad, satir, toplam] of [["yonetici", 1, 300], ["personel", 1, 300], ["gormez", 0, 0]])
    it(`${ad}: ${satir} satır, toplam ${toplam}`, async () => {
      const { items, paidTotal, planPaid } = await must("geçmiş", kisi[ad].get("/api/workspace/cases/K-1/activity"));
      assert.deepEqual([items.filter(item => item.type === "plan-entry").length, paidTotal, planPaid], [satir, toplam, toplam]);
    });
});
