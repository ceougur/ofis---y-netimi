// 2.5.2 D4c TUR 2 (G; docs/devir/2.5.2-DEVAM/d4c2-tasarim.md §A a1–a2): BM-DKF-0 DÜŞÜK-2 ve DÜŞÜK-3.
// DÜŞÜK-2: Devri Geri Al'ın "devirden sonra girilen kayıt" sayımı tarih sütunu olmayan tablolarda (cari, fatura, çek) SİLİNENİ görmüyordu; silinen fatura "Cari Hareketleri" adıyla sayılıyordu.
// DÜŞÜK-3: takasın canlı adımı kalıcı kilitliyken yarım arşiv kaldırılmış arşivlere TAŞINDIĞI hâlde ileti "bir sonraki devirde … taşınır" diyordu (DEVİR NEDEN DURDU: olan anlatılır).
// DERS 59: silinen kayıtlar devirden ÖNCE girildi (devir öncesi yedekte var) — devirden sonra girilip silinen kayıt sayıma hiç girmez, ayırt edemezdi. Fatura K'den sonra tarihli
// (yeni yılda kalır) ve cari satırı fatura kaynaklıdır: satırı ayrıca sayan kod "Cari Hareketleri 1" verir (kırmızı); yalnız `date` sütunlu tabloyu sayan kod Faturalar / Cariler /
// Çek ve Senetler'i hiç vermez (kırmızı).
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { after, describe, it } from "node:test";
import { removeTestDir } from "./helpers.mjs";
import { NOW, at, basicScenario, boot, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { must, onBilgi } from "./fixtures/devir-d4c1-ortak.mjs";

const routes = await import("../server/routes/devir.mjs");
const roots = [];
const servers = [];
const track = side => {
  roots.push(side.server.root);
  servers.push(side.server);
  return side;
};
after(async () => {
  for (const server of servers) await server.app.close().catch(() => {});
  for (const dir of roots) removeTestDir(dir);
});

describe("D4c TUR 2 — Geri Al sayımı silineni görür (DÜŞÜK-2)", () => {
  it("devirden ÖNCE girilen Ocak faturası, hareketsiz cari ve Ocak çeki devirden sonra silinince: Faturalar / Cariler / Çek ve Senetler silinen 1; fatura satırı Cari Hareketleri'ne girmez", async () => {
    const side = track(await boot({ now: NOW }));
    const api = side.api;
    const second = (await must("002", api.post("/api/companies", { name: "Sayım İkinci" }))).company;
    const ids = await basicScenario(api, second.id);
    const post = (label, url, body) => must(label, api.post(at(url, second.id), body));
    const invoice = await post("Ocak faturası", "/api/workspace/invoices", { kind: "sale", accountId: ids.c, issueDate: "2027-01-03", lines: [{ name: "Hizmet", qty: 1, unitPrice: 400, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-02-03" }, force: true });
    const idle = await post("hareketsiz cari", "/api/workspace/accounts", { name: "Hareketsiz Müşteri", type: "customer" });
    const cheque = await post("Ocak çeki", "/api/workspace/cheques", { direction: "in", instrument: "cheque", serialNo: "SAY-1", bank: "Akbank", accountId: ids.c, amount: "250", issueDate: "2027-01-04", dueDate: "2027-03-04" });
    const { job } = await takas(api, { company: second.id });
    assert.equal(job.state, "done", `takas: ${JSON.stringify(job.nedenler || []).slice(0, 600)}`);
    side.server.clock.advance(60 * 60_000);
    const del = async (label, url) => {
      const response = await api.del(at(url, second.id));
      assert.equal(response.status, 200, `${label}: ${response.status} ${JSON.stringify(response.data).slice(0, 400)}`);
    };
    await del("fatura silinir", `/api/workspace/invoices/${invoice.id}?reason=${encodeURIComponent("Yanlış kesildi")}&force=1&cashForce=1`);
    await del("çek silinir", `/api/workspace/cheques/${cheque.id}`);
    await del("cari silinir", `/api/workspace/accounts/${idle.id}`);
    const info = await must("ön bilgi", onBilgi(api, second.id));
    assert.deepEqual(info.nedenler, []);
    const rows = Object.fromEntries(info.sonrakiKayit.tablolar.map(row => [row.ad, [row.eklenen, row.degisen, row.silinen]]));
    assert.deepEqual(rows.Faturalar, [0, 0, 1], `Faturalar: ${JSON.stringify(info.sonrakiKayit)}`);
    assert.deepEqual(rows.Cariler, [0, 0, 1], `Cariler: ${JSON.stringify(info.sonrakiKayit)}`);
    assert.deepEqual(rows["Çek ve Senetler"], [0, 0, 1], `Çek ve Senetler: ${JSON.stringify(info.sonrakiKayit)}`);
    assert.equal(rows["Cari Hareketleri"], undefined, `faturanın cari satırı ayrıca sayılmaz: ${JSON.stringify(info.sonrakiKayit)}`);
    assert.equal(info.sonrakiKayit.silinen >= 3, true);
    assert.equal(info.ikinciOnayGerekli, true, "yalnız silme varken de ikinci onay");
  });
});

describe("D4c TUR 2 — 'Devir Dosyası Kullanımda' olanı anlatır (DÜŞÜK-3)", () => {
  it("canlı adımı kalıcı kilitli: yarım arşiv kaldırılmış arşivlere TAŞINDI → güvence 'taşındı' der, 'bir sonraki devirde' demez", async () => {
    const side = track(await boot({ now: NOW }));
    const second = (await must("002", side.api.post("/api/companies", { name: "Kilit Güvence" }))).company;
    await basicScenario(side.api, second.id);
    routes.__devirUygulamaTest.kilitli = { islem: "canli-takas", kez: 6 };
    let job;
    try {
      ({ job } = await takas(side.api, { company: second.id }));
    } finally {
      routes.__devirUygulamaTest.kilitli = null;
    }
    assert.equal(job.state, "stopped");
    assert.equal(job.nedenler[0].kod, "kilitli-dosya");
    assert.ok(job.takas.sahipsizTasindi && existsSync(job.takas.sahipsizTasindi), "ön koşul: yarım arşiv taşındı");
    assert.match(job.nedenler[0].guvence, /kaldırılmış arşivlere taşındı/, job.nedenler[0].guvence);
    assert.doesNotMatch(job.nedenler[0].metin, /bir sonraki devirde/, job.nedenler[0].metin);
    assert.match(job.nedenler[0].metin, /Şirketin verisi devirden önceki hâlinde/);
  });
});
