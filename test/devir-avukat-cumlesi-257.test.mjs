// 2.5.7 1.10 — Devredilmiş dosyada cari kartının "Geçen yıldan faturası varsa arşivdedir." cümlesi devrin son gününü fatura listesinden okur: listeyi okuyabilen her rol
// (Avukat dahil) aynı günü alır; önceden dönem kilidi isteğinden okunuyordu, o istek Avukat'a kapalıdır. Yetki genişlemez, devredilmemiş dosyada yeni alan yok.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { boot, must, restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { apiOf } from "./banka-210-ortak.mjs";
import { createUser, loginAdmin } from "./helpers.mjs";

const W = "/api/workspace";

describe("2.5.7 1.10 — devrin son günü fatura listesinde", () => {
  it("yönetici, muhasebe ve avukat aynı günü alır; devirden önce alan yok; dönem kilidi avukata kapalı kalır", async () => {
    let side = await boot({ now: { time: "2027-01-05T10:00:00+03:00", fixed: true } });
    try {
      const { id } = await must("cari", side.api.post(`${W}/accounts`, { name: "Ödeyen Müşteri", type: "customer", registeredOn: "2026-06-01" }));
      await must("fatura", side.api.post(`${W}/invoices`, { kind: "sale", accountId: id, issueDate: "2026-12-12", lines: [{ name: "Hizmet", qty: 1, unitPrice: 700, vatRate: 0 }], payment: { rest: "open" } }));
      await must("tahsilat", side.api.post(`${W}/accounts/${id}/entries`, { kind: "in", amount: 700, date: "2026-12-15", method: "cash" }));
      const adres = `${W}/invoices?tab=all&account=${id}&limit=8`;
      const once = await must("liste", side.api.get(adres));
      assert.deepEqual([once.total, "devirBase" in once], [1, false]);
      const { job } = await takas(side.api);
      assert.equal(job.state, "done");
      side = await restart(side);
      const yonetici = await loginAdmin(side.server);
      const roller = [["yönetici", side.api]];
      for (const role of ["muhasebe", "avukat"]) roller.push([role, apiOf(await createUser(side.server, yonetici, { username: role, role }))]);
      for (const [rol, api] of roller) {
        const liste = await must(rol, api.get(adres));
        assert.deepEqual([rol, liste.total, liste.devirBase], [rol, 0, "2026-12-31"]);
      }
      assert.equal((await roller.at(-1)[1].get(`${W}/ledger/lock`)).status, 403);
    } finally {
      await side.server.close();
    }
  });

  it("cari kartı günü bu yanıttan okur", () => {
    const kaynak = readFileSync(new URL("../client/assets/hof-accounts.js", import.meta.url), "utf8");
    assert.match(kaynak, /const closedYear = !data\.invoices\.length && !carried && Boolean\(data\.devirBase\);/);
  });
});
