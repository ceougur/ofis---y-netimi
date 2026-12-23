// 2.5.4 oh — H18: DEVİRLİ = DEVİRSİZ (yöntem B devri 31.12.2026, işlem 05.01.2027). Aynı şirkette devirden önce ve sonra: önizleme nedeni ve etiketleri, elle ileti kalem sayısı + tutarı, cari
// kartının Gecikmiş Borç'u ve en eski vadesi AYNI; gönderilen {{3}} / {{4}} ELLE hesaplanan sayılar (ders 5). Elle izi: canlı dosyada (devredilen yıl) işle birlikte kalır, arşiv dosyasında silinir.
// ELLE: A fatura 1.000 (vade 20.11) − 400 = 600 / 20.11 · B vadesiz 250 (01.10) + 200 (15.11) + 200 (15.12) = 650 / 01.10, 3 kalem · C 900, 300'ü (vade 05.08) şüpheli → 600 / 05.09 ·
// D 700 (20.09), söz 20.01.2027 · E tedarikçi. Hangi yanlış kod geçerdi: vadeyi devir gününden (01.01.2027) okuyan → {{3}} farklı; şüpheliyi yazan → C 900; yalnız taksiti sayan → A / C / D yok.
import assert from "node:assert/strict";
import path from "node:path";
import { it } from "node:test";
import { archiveFileOf } from "../server/lib/devir/archives.mjs";
import { apiOf } from "./banka-210-ortak.mjs";
import { NOW, basicScenario, devirYearsOf, readAll, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { SOZ, SUPHELI, metaError } from "./odeme-hatirlatma-254-ortak.mjs";
import { PNID, TOKEN, URLS, WABA, startWa } from "./whatsapp-248-ortak.mjs";

it("H18 — devirli dosyada hatırlatma devirsizle aynı (tutar, vade, kalem sayısı, neden, etiket); iz canlıda kalır, arşivde silinir; Yeniden Dene ve Yine de Ekle devirden sonra da çalışır", { timeout: 300_000 }, async () => {
  const ctx = await startWa({ now: NOW, maxCompanies: 2 });
  try {
    const { api } = ctx;
    const second = (await api.post("/api/companies", { name: "Hatırlatma Devir", select: false })).data.data.company;
    const u = url => `${url}${url.includes("?") ? "&" : "?"}hofCompany=${encodeURIComponent(second.id)}`;
    const ok = async (label, pending) => {
      const res = await pending;
      assert.equal(res.status, 200, `${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 500)}`);
      return res.data.data;
    };
    await ok("bağlantı", api.put(u(URLS.conn), { phoneNumberId: PNID, wabaId: WABA, token: TOKEN }));
    await ok("onay", api.put(u(URLS.ack), { ack: true }));
    await ok("ofis", api.put(u("/api/admin/office"), { name: "Hatırlatma Devir" }));
    await basicScenario(apiOf(api), second.id);
    const id = {};
    const tel = {};
    let n = 0;
    const cari = async (key, extra = {}) => {
      n += 1;
      tel[key] = `+9050040000${String(n).padStart(2, "0")}`;
      id[key] = (await ok(key, api.post(u("/api/workspace/accounts"), { name: `Kişi ${key}`, phone: `0500 400 00 ${String(n).padStart(2, "0")}`, type: "customer", registeredOn: "2026-07-01", ...extra }))).id;
    };
    const borc = (key, amount, date, dueDate = "", soz = "") => ok(`${key} borç`, api.post(u(`/api/workspace/accounts/${id[key]}/entries`), { kind: "debt", amount: String(amount), date, ...(dueDate ? { dueDate } : {}), ...(soz ? { expectedDate: soz } : {}), note: "Satış" }));
    for (const key of ["A", "B", "C", "D"]) await cari(key);
    await cari("E", { type: "supplier" });
    await ok("A fatura", api.post(u("/api/workspace/invoices"), { kind: "sale", accountId: id.A, issueDate: "2026-10-20", lines: [{ name: "Hizmet", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2026-11-20" }, force: true, cashForce: true }));
    await ok("A ödeme", api.post(u(`/api/workspace/accounts/${id.A}/entries`), { kind: "in", amount: "400", date: "2026-12-10", method: "cash", cashForce: true }));
    await borc("B", 250, "2026-10-01");
    await ok("B kart", api.post(u("/api/workspace/plans"), { accountId: id.B, name: "Taksit", total: "600", count: 3, firstDue: "2026-11-15", startDate: "2026-10-15" }));
    await borc("C", 300, "2026-08-01", "2026-08-05");
    await borc("C", 600, "2026-08-02", "2026-09-05");
    await ok("C şüpheli", api.post(u(`/api/workspace/accounts/${id.C}/doubtful`), { amount: "300", date: "2026-12-15", reason: "other", note: "icra" }));
    await borc("D", 700, "2026-08-01", "2026-09-20", "2027-01-20");
    await borc("E", 400, "2026-08-01", "2026-09-05");
    const ids = Object.values(id);
    const manual = [{ id: id.C, labels: [SUPHELI] }, { id: id.D, labels: [SOZ] }];
    const oku = async () => {
      const on = await ok("önizleme", api.post(u(URLS.preview), { kind: "reminder", ids }));
      const ekli = await ok("ekli önizleme", api.post(u(URLS.preview), { kind: "reminder", ids, manual }));
      const elle = await ok("elle", api.post(u("/api/workspace/whatsapp/targets"), { kind: "message", ids }));
      const out = {};
      for (const [key, who] of Object.entries(id)) {
        const kart = await ok("kart", api.get(u(`/api/workspace/accounts/${who}`)));
        const row = on.people.find(p => p.id === who);
        out[key] = { neden: row.skip, etiket: row.labels || [], ekli: ekli.people.find(p => p.id === who).skip, elle: elle.recipients.find(p => p.id === who).overdue, kart: [kart.totals.overdueDebt, kart.totals.overdueSince || ""] };
      }
      return { kisi: out, notes: on.notes };
    };
    const once = await oku();
    assert.deepEqual(once.kisi, {
      A: { neden: "", etiket: [], ekli: "", elle: { count: 1, amount: 600 }, kart: [600, "2026-11-20"] },
      B: { neden: "", etiket: [], ekli: "", elle: { count: 3, amount: 650 }, kart: [650, "2026-10-01"] },
      C: { neden: SUPHELI, etiket: [SUPHELI], ekli: "", elle: { count: 1, amount: 600 }, kart: [600, "2026-09-05"] },
      D: { neden: SOZ, etiket: [SOZ], ekli: "", elle: { count: 1, amount: 700 }, kart: [700, "2026-09-20"] },
      E: { neden: "Tedarikçi", etiket: [], ekli: "Tedarikçi", elle: { count: 0, amount: 0 }, kart: once.kisi.E.kart },
    }, "devirsiz (ELLE)");
    // D'ye elle eklenmiş hatırlatma Başarısız olur; iş (iz ile) devredilir.
    ctx.fake.state.recipientErrors[tel.D] = metaError(131026);
    const acilan = await ok("D elle", api.post(u(URLS.batches), { kind: "reminder", ids: [id.D], manual }));
    await ctx.drain();
    ctx.fake.state.recipientErrors = {};
    const isi = async () => (await ok("iş", api.get(u(`${URLS.batches}/${acilan.batch.id}`)))).jobs[0];
    assert.deepEqual([(await isi()).state, (await isi()).manual], ["failed", [SOZ]], "ön koşul");
    const ara = await oku();
    const { job } = await takas(apiOf(api), { company: second.id });
    assert.equal(job.state, "done", `devir: ${JSON.stringify(job.nedenler || job.error || []).slice(0, 600)}`);
    const live = ctx.server.app.companies.dirsOf(ctx.server.app.companies.get(second.id)).dataDir;
    const years = devirYearsOf(path.join(live, "destekofis.sqlite"));
    assert.equal(years.length, 1);
    assert.deepEqual(await oku(), ara, "devirli = devirsiz (notlar dahil)");
    assert.deepEqual((await isi()).manual, [SOZ], "iz devredilen yılda işle birlikte kalır (N30)");
    const arsiv = readAll(archiveFileOf(live, years[0].year), "SELECT params_json AS p FROM wa_jobs");
    assert.ok(arsiv.length >= 1 && arsiv.every(row => row.p === "[]"), `arşivde iz yok: ${JSON.stringify(arsiv)}`);
    // Devirden sonra: Yeniden Dene izi taşır, D 700 ile gider; öbürleri elle hesaplanan sayılarla.
    await ok("Yeniden Dene", api.post(u(`${URLS.batches}/${acilan.batch.id}/retry-failed`), {}));
    await ok("gönder", api.post(u(URLS.batches), { kind: "reminder", ids: [id.A, id.B, id.C, id.E], manual }));
    await ctx.drain();
    const giden = key => ctx.messages().filter(m => m.to === tel[key]).map(m => m.params.slice(2));
    assert.deepEqual(Object.fromEntries(Object.keys(id).map(key => [key, giden(key)])), {
      A: [["20.11.2026", "600,00 TL", "600,00 TL (Borçlu)"]],
      B: [["01.10.2026", "650,00 TL", "850,00 TL (Borçlu)"]],
      C: [["05.09.2026", "600,00 TL", "900,00 TL (Borçlu)"]],
      D: [["20.09.2026", "700,00 TL", "700,00 TL (Borçlu)"]],
      E: [],
    });
  } finally {
    await ctx.close();
  }
});
