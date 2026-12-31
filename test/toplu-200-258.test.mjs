// 2.5.8 (S-258-42; 1-k1.92 = ET-49): 200'den çok belge seçilince hepsi işlenir. Ekranın kendi kodu (hof-invoices.js bulkIssue … bulkOutcome) gerçek sunucuya karşı, tarayıcısız koşar.
// ESKİ KODDA (v2.5.7) KIRMIZI: 205 taslaktan yalnız 200'ü işlenir, kalan 5 söylenmez; 201 kimlikli istek 200 döner.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, describe, it } from "node:test";
import vm from "node:vm";
import { boot, must } from "./banka-210-ortak.mjs";

const W = "/api/workspace";
const SIMDI = "2026-12-26T14:00:00+03:00"; // günler tek yılda kalsın: numara yıl başında sıfırlanır
const gunOnce = n => new Date(Date.parse(SIMDI) - n * 86_400_000).toISOString().slice(0, 10);

describe("2.5.8 — toplu işlemde 200'den çok belge", () => {
  let server;
  let admin;
  let cari;
  before(async () => {
    ({ server, api: admin } = await boot({ now: SIMDI }));
    cari = (await must("cari", admin.post(`${W}/accounts`, { name: "Işıl Çiçekçilik", type: "customer" }))).id;
  });
  after(() => server.close());

  // Yazım sırası tarih sırasından farklı: taslaklar karışık günlerle girilir (seri numarası tarih sırasında verilmeli).
  async function taslaklar(adet, fiyat = 10) {
    const out = [];
    for (let i = 0; i < adet; i += 1) out.push((await must("taslak", admin.post(`${W}/invoices`, { kind: "sale", status: "draft", accountId: cari, issueDate: gunOnce(1 + ((i * 37) % 60)), lines: [{ name: "Halı", qty: 1, unitPrice: fiyat + i, vatRate: 20 }] }))).id);
    return out;
  }
  const satirlar = ids => server.app.store.all("SELECT id, status, issue_date AS gun, issue_time AS saat, created_at AS yazim, seq FROM invoices WHERE id IN (SELECT value FROM json_each(?))", JSON.stringify(ids));
  /** Ekran: listedeki ids seçili. araya(n, url, body): n'inci istekten önce çalışır; hata atarsa istek gitmez. */
  async function ekran(ids, { araya = null, onayla = true } = {}) {
    const src = readFileSync(new URL("../client/assets/hof-invoices.js", import.meta.url), "utf8");
    const bas = src.indexOf("  async function bulkIssue() {");
    const kod = src.slice(bas, src.indexOf("  // Gözden geçirme 2.4.3 (S2): Gönderilecekler'in tamamı", bas));
    const liste = (await must("liste", admin.get(`${W}/invoices?limit=5000`))).invoices;
    const kayit = { istek: [], ileti: [], soru: 0, pencere: null };
    const view = { list: { invoices: liste }, selected: new Set(ids) };
    const meta = (await must("meta", admin.get(`${W}/invoices/meta`)));
    const isReturn = kind => Boolean(meta.kinds?.[kind]?.return);
    const HOF = {
      esc: String,
      confirm: async () => { kayit.soru += 1; return onayla; },
      toast: message => kayit.ileti.push(message),
      toastError: error => kayit.ileti.push(`HATA ${error.message}`),
      emit: () => {},
      formModal: options => { kayit.pencere = options; },
      api: async (url, { body }) => {
        await araya?.(kayit.istek.length, url, body);
        kayit.istek.push(JSON.parse(JSON.stringify(body)));
        const res = await admin.post(url, body);
        if (res.status !== 200) throw Object.assign(new Error(res.data?.error || res.error), { status: res.status, data: res.data });
        return res.data;
      },
    };
    const api = vm.runInNewContext(`${kod}; ({ bulkIssue, bulkDelete, bulkCancel, bulkWithNegative, bulkOutcome })`, {
      HOF, view, meta, isReturn, edoc: () => false, money: value => String(value), docTitle: doc => doc.displayNo, posOutcomeField: () => ({}), posOutcomeOf: () => "refunded", loadList: () => {},
      selectedBy: status => view.list.invoices.filter(doc => view.selected.has(doc.id) && doc.status === status),
    });
    return { ...api, view, kayit, gonder: data => kayit.pencere.onSubmit(data, { close: () => {} }) };
  }

  it("sunucu 200'den fazlasını kesmez, 400 ile söyler; hiçbir belgeye dokunmaz; yinelenen kimlik fazla sayılmaz", async () => {
    const ids = await taslaklar(2);
    const cok = [...ids, ...Array.from({ length: 199 }, (_, i) => `yok-${i}`)];
    for (const uc of ["bulk-issue", "bulk-cancel", "bulk-delete"]) {
      const ret = await admin.post(`${W}/invoices/${uc}`, { ids: cok, force: true });
      assert.deepEqual([uc, ret.status, ret.data.code], [uc, 400, "bulk-too-many"]);
      assert.match(ret.data.error, /en çok 200 belge işlenir; 201 belge gönderildi\. Hiçbir belgeye dokunulmadı\./);
    }
    assert.deepEqual(satirlar(ids).map(row => row.status), ["draft", "draft"]);
    const tam = await must("200 ve yineleme", admin.post(`${W}/invoices/bulk-delete`, { ids: [...cok.slice(0, 200), ids[0], ids[1]], force: true }));
    assert.deepEqual([tam.results.length, tam.deleted], [200, 2]);
  });

  it("silme sürerken ikinci parçadaki taslak kaydedilirse o parça sorulmadan silinmez; ne kadarının silindiği yazılır", async () => {
    const ids = await taslaklar(202, 2500);
    const son = satirlar(ids).sort((a, b) => `${a.gun} ${a.saat} ${a.yazim}`.localeCompare(`${b.gun} ${b.saat} ${b.yazim}`)).slice(0, 2).map(row => row.id);
    const sil = await ekran(ids, {
      araya: async sira => {
        if (sira === 1) await must("başka oturum kaydeder", admin.post(`${W}/invoices/${son[0]}/issue`, {}));
      },
    });
    await sil.bulkDelete();
    await sil.gonder({ reason: "" });
    assert.deepEqual(sil.kayit.ileti, ["200 belge silindi (Silinenler'den geri alınabilir); işlem yarıda kaldı, kalan 2 belge seçili bırakıldı: Seçilenler arasında kaydedilmiş belge var. Silmek için seçili belge sayısını yazın."]);
    assert.deepEqual(satirlar(ids).map(row => row.id).sort(), [...son].sort());
    assert.deepEqual([...sil.view.selected].sort(), [...son].sort());
  });

  it("205 taslak kaydedilir: kalan 0, numaralar tarih sırasında, tek sonuç cümlesi; sonra üç iadesiyle birlikte silinir: önce iadeler, silme kaydında tek satır", async () => {
    const ids = await taslaklar(205, 100);
    const kaydet = await ekran(ids);
    await kaydet.bulkIssue();
    assert.deepEqual(kaydet.kayit.istek.map(body => body.ids.length), [200, 5]);
    assert.deepEqual(kaydet.kayit.ileti, ["205 belge kaydedildi."]);
    assert.equal(kaydet.view.selected.size, 0);
    const rows = satirlar(ids);
    assert.ok(rows.every(row => row.status === "issued" && row.seq > 0), "hepsi kaydedildi");
    const tarihSirasi = [...rows].sort((a, b) => `${a.gun} ${a.saat} ${a.yazim}`.localeCompare(`${b.gun} ${b.saat} ${b.yazim}`));
    assert.deepEqual(tarihSirasi.map(row => row.seq), rows.map(row => row.seq).sort((a, b) => a - b), "numaralar tarih sırasında");

    // En yeni üç faturanın aynı günlü iadesi: ekran listesi tersinden gelirse fatura iadesinden önceki parçaya düşer.
    const iadeler = [];
    for (const row of tarihSirasi.slice(-3)) {
      const line = server.app.store.get("SELECT id FROM invoice_lines WHERE invoice_id = ?", row.id).id;
      iadeler.push((await must("iade", admin.post(`${W}/invoices`, { kind: "sale_return", originalId: row.id, accountId: cari, issueDate: row.gun, lines: [{ originLineId: line, qty: 1 }] }))).id);
    }
    const sil = await ekran([...ids, ...iadeler]);
    sil.view.list.invoices.sort((a, b) => iadeler.includes(a.id) - iadeler.includes(b.id));
    await sil.bulkDelete();
    await assert.rejects(sil.gonder({ adet: "200", reason: "" }), /208 belge seçili/);
    await sil.gonder({ adet: "208", reason: "Yanlışlık" });
    assert.deepEqual(sil.kayit.istek.map(body => [body.ids.length, body.typedCount]), [[200, 200], [8, 8]]);
    assert.deepEqual(sil.kayit.ileti, ["208 belge silindi (Silinenler'den geri alınabilir)."]);
    assert.equal(satirlar(ids).length, 0);
    const { rows: kayitlar, total } = await must("silmeler", admin.get(`/api/admin/audit?page=1&type=silmeler&q=${encodeURIComponent("Yanlışlık")}`));
    assert.deepEqual([total, kayitlar[0].batch.count], [1, 208]);
  });

  it("silme kaydı seçimin tamamını yazar (parçanın değil)", async () => {
    const ids = await taslaklar(203, 900);
    const sil = await ekran(ids, {
      araya: async sira => {
        if (sira === 1) await must("başka oturum", admin.del(`${W}/invoices/${sil.kayit.sonra}`));
      },
    });
    const son = satirlar(ids).sort((a, b) => `${a.gun} ${a.saat} ${a.yazim}`.localeCompare(`${b.gun} ${b.saat} ${b.yazim}`))[0].id;
    sil.kayit.sonra = son;
    await sil.bulkDelete();
    await sil.gonder({ reason: "" });
    assert.match(sil.kayit.ileti[0], /^202 belge silindi \(Silinenler'den geri alınabilir\); 1 belge silinemedi: /);
    const { rows } = await must("silmeler", admin.get("/api/admin/audit?page=1&type=silmeler"));
    const satir = rows.find(row => row.batch?.count === 202);
    assert.match(satir.detail, /203 belge seçilmişti/);
  });

  it("ikinci parçada bağlantı koparsa kaç belgenin işlendiği tek cümlede; kalanlar seçili", async () => {
    const ids = await taslaklar(204, 1500);
    const kes = async sira => {
      if (sira === 1) throw new Error("Sunucuya ulaşılamadı. Ağ bağlantısını kontrol edin.");
    };
    const kaydet = await ekran(ids, { araya: kes });
    await kaydet.bulkIssue();
    assert.deepEqual(kaydet.kayit.ileti, ["200 belge kaydedildi; işlem yarıda kaldı, kalan 4 belge seçili bırakıldı: Sunucuya ulaşılamadı. Ağ bağlantısını kontrol edin."]);
    const kalan = satirlar(ids).filter(row => row.status === "draft").map(row => row.id);
    assert.deepEqual([...kaydet.view.selected].sort(), kalan.sort());
    assert.equal(kalan.length, 4);
    // İlk istek düşerse bugünkü gibi: hiçbir belge işlenmedi, seçim durur.
    const ilk = await ekran(kalan, { araya: async () => { throw new Error("Sunucuya ulaşılamadı."); } });
    await ilk.bulkIssue();
    assert.deepEqual([ilk.kayit.ileti, ilk.view.selected.size], [["HATA Sunucuya ulaşılamadı."], 4]);
    // Kalanlar yeniden denenince numaralar kaldığı yerden sürer.
    const devam = await ekran(kalan);
    await devam.bulkIssue();
    assert.deepEqual(devam.kayit.ileti, ["4 belge kaydedildi."]);

    // İptal de aynı yoldan: yeni tarihli önce, 200 + 4.
    const iptal = await ekran(ids);
    await iptal.bulkCancel();
    await iptal.gonder({ reason: "Deneme" });
    assert.deepEqual(iptal.kayit.istek.map(body => body.ids.length), [200, 4]);
    assert.deepEqual(iptal.kayit.ileti, ["204 belge iptal edildi."]);
    const gunler = new Map(satirlar(ids).map(row => [row.id, row.gun]));
    const sira = iptal.kayit.istek.flatMap(body => body.ids).map(id => gunler.get(id));
    assert.deepEqual(sira, [...sira].sort().reverse());
  });

  it("Yine de Sil bütün parçalar bittikten sonra bir kez sorulur; yinelenen istek de parçalanır", async () => {
    const ids = Array.from({ length: 410 }, (_, i) => `f${i}`);
    const riskli = new Set(ids.filter((_, i) => i % 2 === 0));
    const e = await ekran([]);
    const istek = [];
    const HOF = {
      confirm: async ({ message }) => { istek.push(message.slice(0, 60)); return true; },
      toast: () => {},
      api: async (_, { body }) => {
        istek.push([body.ids.length, body.typedCount, body.negativeOk === true, body.batch?.id || "", body.selected]);
        if (body.negativeOk && istek.length > 5) throw new Error("Koptu.");
        return { results: body.ids.map(id => (riskli.has(id) && !body.negativeOk ? { id, ok: false, code: "cash-negative", accountId: "b1", number: id, message: "eksi" } : { id, ok: true })), batch: { id: "batch-1" } };
      },
    };
    const src = readFileSync(new URL("../client/assets/hof-invoices.js", import.meta.url), "utf8");
    const kod = src.slice(src.indexOf("  const BULK_PART = 200;"), src.indexOf("  function bulkOutcome("));
    const { bulkWithNegative, bulkBody } = vm.runInNewContext(`${kod}; ({ bulkWithNegative, bulkBody })`, { HOF, isReturn: kind => kind === "sale_return" });
    // Aynı gün, iadenin saati faturasından önce: silmede yine iade öndedir.
    const gun = { issueDate: "2026-12-20", createdAt: "" };
    assert.deepEqual([...bulkBody([{ id: "fatura", kind: "sale", issueTime: "14:00", ...gun }, { id: "iade", kind: "sale_return", issueTime: "09:00", ...gun }], "delete").ids], ["iade", "fatura"]);
    const sonuc = await bulkWithNegative("/x", { ids, typedCount: 410, selected: 410 }, "delete");
    assert.deepEqual(istek, [
      [200, 200, false, "", 410],
      [200, 200, false, "batch-1", 410],
      [10, 10, false, "batch-1", 410],
      "Seçilenlerden 205 belge banka hesabını eksiye düşürüyor (f0:",
      [200, 200, true, "batch-1", 410],
      [5, 5, true, "batch-1", 410],
    ]);
    // Yinelenen istek de yarıda kalırsa ilk geçişin sonucu kaybolmaz.
    e.bulkOutcome(sonuc, "silindi", "silinemedi");
    assert.deepEqual(e.kayit.ileti, ["405 belge silindi; işlem yarıda kaldı, kalan 5 belge seçili bırakıldı: Koptu."]);
    assert.equal(e.view.selected.size, 5);
  });
});
