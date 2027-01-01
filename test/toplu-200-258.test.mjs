// 2.5.8 (S-258-42; 1-k1.92 = ET-49): 200'den çok belge seçilince hepsi işlenir. Ekranın kendi kodu (hof-invoices.js bulkIssue … bulkOutcome) gerçek sunucuya karşı, tarayıcısız koşar.
// ESKİ KODDA (v2.5.7) KIRMIZI: 205 taslaktan yalnız 200'ü işlenir, kalan 5 söylenmez; 201 kimlikli istek 200 döner. Yarıda kalınca seçili kalması gereken belge 200 satırla yenilenen listede
// yoktur (0 ≠ 5), düğmeler onu görmez.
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
  const ofis = async () => {
    ({ server, api: admin } = await boot({ now: SIMDI }));
    cari = (await must("cari", admin.post(`${W}/accounts`, { name: "Işıl Çiçekçilik", type: "customer" }))).id;
  };
  /** Fiş numarası geri tarihe verilmez: yeni bir 200'lük kaydetme boş dosyada başlar. */
  const yeniOfis = async () => {
    await server.close();
    await ofis();
  };
  before(ofis);
  after(() => server.close());

  // Yazım sırası tarih sırasından farklı: taslaklar karışık günlerle girilir (seri numarası tarih sırasında verilmeli).
  async function taslaklar(adet, fiyat = 10) {
    const out = [];
    for (let i = 0; i < adet; i += 1) out.push((await must("taslak", admin.post(`${W}/invoices`, { kind: "sale", status: "draft", accountId: cari, issueDate: gunOnce(1 + ((i * 37) % 60)), lines: [{ name: "Halı", qty: 1, unitPrice: fiyat + i, vatRate: 20 }] }))).id);
    return out;
  }
  const satirlar = ids => server.app.store.all("SELECT id, status, issue_date AS gun, issue_time AS saat, created_at AS yazim, seq FROM invoices WHERE id IN (SELECT value FROM json_each(?))", JSON.stringify(ids));
  const eskidenYeniye = rows => [...rows].sort((a, b) => `${a.gun} ${a.saat} ${a.yazim}`.localeCompare(`${b.gun} ${b.saat} ${b.yazim}`));
  const koptu = () => Object.assign(new Error("Sunucuya ulaşılamadı. Ağ bağlantısını kontrol edin."), { status: 0 });
  /** Ekran: listedeki ids seçili; listeyi ekranın kendi loadList'i yükler, Daha Fazla Göster'e sonuna kadar basılır. araya(n, url, body): n'inci
   *  toplu istekten önce çalışır; hata atarsa istek gitmez. sonra(n, yanıt): istek işlendikten sonra; hata atarsa yanıt kaybolur. kayit.agYok: liste de alınamaz.
   *  kayit.sayfa(istek): liste isteğinden önce çalışır; hata atarsa o sayfa alınamaz. */
  async function ekran(ids, { araya = null, sonra = null, onayla = true, tab = "all" } = {}) {
    const src = readFileSync(new URL("../client/assets/hof-invoices.js", import.meta.url), "utf8");
    const core = readFileSync(new URL("../client/assets/hof-core.js", import.meta.url), "utf8");
    const parca = (bas, son) => {
      const at = src.indexOf(bas);
      const end = src.indexOf(son, at);
      assert.ok(at > 0 && end > at, `kaynakta yok: ${bas}`);
      return src.slice(at, end);
    };
    const kod = [parca("  const listParams = (extra = {}) =>", "  const statusPill = doc =>"), parca("  const selectedBy = status =>", "  const emptyText = () =>"), parca("  async function bulkIssue() {", "  // Gözden geçirme 2.4.3 (S2): Gönderilecekler'in tamamı")].join("\n");
    const kayit = { istek: [], liste: [], ileti: [], soru: 0, pencere: null, yuk: null, agYok: false, sayfa: null };
    const view = { mode: "list", tab, q: "", from: "", to: "", pay: "", profile: "", account: null, list: null, selected: new Set() };
    const meta = (await must("meta", admin.get(`${W}/invoices/meta`)));
    const isReturn = kind => Boolean(meta.kinds?.[kind]?.return);
    const isOwn = kind => Boolean(meta.kinds?.[kind]?.own);
    const HOF = {
      esc: String,
      confirm: async () => { kayit.soru += 1; return onayla; },
      toast: message => kayit.ileti.push(message),
      toastError: error => kayit.ileti.push(`HATA ${error.message}`),
      emit: () => {},
      formModal: options => { kayit.pencere = options; },
      api: async (url, { method = "GET", body } = {}) => {
        if (method === "GET") {
          if (kayit.agYok) throw koptu();
          const istek = Object.fromEntries(new URL(url, "http://x").searchParams);
          await kayit.sayfa?.(istek);
          kayit.liste.push(istek);
          return must("liste", admin.get(url));
        }
        const sira = kayit.istek.length;
        await araya?.(sira, url, body);
        kayit.istek.push(JSON.parse(JSON.stringify(body)));
        const res = await admin.post(url, body);
        if (res.status !== 200) throw Object.assign(new Error(res.data?.error || res.error), { status: res.status, data: res.data });
        return (await sonra?.(sira, res.data)) || res.data;
      },
    };
    const kapi = core.indexOf("HOF.listGate = () => {");
    vm.runInNewContext(core.slice(kapi, core.indexOf("HOF.listPending =", kapi)), { HOF });
    const yinele = HOF.listRetry;
    HOF.listRetry = load => (kayit.yuk = yinele(load));
    const api = vm.runInNewContext(`${kod}; ({ bulkIssue, bulkDelete, bulkCancel, bulkWithNegative, bulkOutcome, loadList, selectedBy })`, {
      HOF, view, meta, isReturn, isOwn, URLSearchParams, lists: HOF.listGate(), renderList: () => {}, edoc: () => false, money: value => String(value), docTitle: doc => doc.displayNo, posOutcomeField: () => ({}), posOutcomeOf: () => "refunded",
    });
    await api.loadList();
    while (view.list.hasMore) await api.loadList(true);
    for (const id of ids) view.selected.add(id);
    kayit.liste.length = 0;
    return {
      ...api, view, kayit,
      gonder: data => kayit.pencere.onSubmit(data, { close: () => {} }),
      /** Yenilenen ekran: [seçim çubuğundaki sayı, listede görünen seçili, Seçilenleri Kaydet (n), Seçilenleri İptal Et (n)]. */
      ekranda: async () => {
        await kayit.yuk;
        return [view.selected.size, view.list.invoices.filter(doc => view.selected.has(doc.id)).length, api.selectedBy("draft").length, api.selectedBy("issued").length];
      },
    };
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
      if (sira === 1) throw koptu();
    };
    const kaydet = await ekran(ids, { araya: kes });
    await kaydet.bulkIssue();
    assert.deepEqual(kaydet.kayit.ileti, ["200 belge kaydedildi; işlem yarıda kaldı, 4 belgenin sonucu alınamadı, işlenmeyenler seçili bırakıldı: Sunucuya ulaşılamadı. Ağ bağlantısını kontrol edin."]);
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
    iptal.view.list.invoices.reverse(); // liste zaten yeni tarihli önce gelir; sırayı ekranın kendisi kurmalı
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
        if (body.negativeOk && istek.length > 5) throw Object.assign(new Error("Koptu."), { status: 0 });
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
    assert.deepEqual(e.kayit.ileti, ["405 belge silindi; işlem yarıda kaldı, 5 belgenin sonucu alınamadı, işlenmeyenler seçili bırakıldı: Koptu."]);
    assert.equal(e.view.selected.size, 5);
  });

  // "Seçili bırakıldı" denen belge ekranda da seçili olmalı: düğmeler yalnız listedekini görür, liste ise baştan 200 satır yüklenir.
  it("iptal yarıda kalır, bağlantı listeyi de yükletmez, o arada yeni fatura girilir: kalan 5 belge listede ve düğmede durur; yeniden denenince biter", async () => {
    await yeniOfis();
    const ids = await taslaklar(205, 3000);
    const kaydet = await ekran(ids);
    await kaydet.bulkIssue();
    const son = eskidenYeniye(satirlar(ids)).slice(0, 5).map(row => row.id);
    const iptal = await ekran(ids, {
      araya: async sira => {
        if (sira !== 1 || iptal.kayit.ikinci) return;
        iptal.kayit.agYok = true;
        throw koptu();
      },
    });
    await iptal.bulkCancel();
    await iptal.gonder({ reason: "Deneme" });
    assert.equal(iptal.kayit.ileti[0], "200 belge iptal edildi; işlem yarıda kaldı, 5 belgenin sonucu alınamadı, işlenmeyenler seçili bırakıldı: Sunucuya ulaşılamadı. Ağ bağlantısını kontrol edin.");
    assert.deepEqual((await iptal.ekranda()).slice(0, 2), [5, 5], "liste alınamadı: seçim durur");
    await must("yeni fatura", admin.post(`${W}/invoices`, { kind: "sale", accountId: cari, issueDate: gunOnce(0), lines: [{ name: "Halı", qty: 1, unitPrice: 10, vatRate: 20 }] }));
    iptal.kayit.agYok = false;
    for (const quiet of [true, false]) {
      iptal.loadList(false, { quiet });
      assert.deepEqual(await iptal.ekranda(), [5, 5, 0, 5], `bağlantı gelince (${quiet ? "arka plan" : "karttan dönüş"})`);
    }
    assert.deepEqual([...iptal.view.selected].sort(), [...son].sort());
    Object.assign(iptal.kayit, { ikinci: true, ileti: [] });
    await iptal.bulkCancel();
    assert.equal(iptal.kayit.pencere.title, "5 Belge İptal Edilsin mi?");
    await iptal.gonder({ reason: "Deneme" });
    assert.deepEqual([iptal.kayit.ileti, await iptal.ekranda()], [["5 belge iptal edildi."], [0, 0, 0, 0]]);
    assert.ok(satirlar(ids).every(row => row.status === "cancelled"));
  });

  it("kopma olmadan: iptal edilemeyen en eski 3 belge listede seçili kalır; silme kaydında seçimin sayısı yazar", async () => {
    await yeniOfis();
    const ids = await taslaklar(205, 4000);
    await (await ekran(ids)).bulkIssue();
    const iadeli = eskidenYeniye(satirlar(ids)).slice(0, 3);
    for (const row of iadeli) {
      const line = server.app.store.get("SELECT id FROM invoice_lines WHERE invoice_id = ?", row.id).id;
      await must("iade", admin.post(`${W}/invoices`, { kind: "sale_return", originalId: row.id, accountId: cari, issueDate: row.gun, lines: [{ originLineId: line, qty: 1 }] }));
    }
    const iptal = await ekran(ids);
    await iptal.bulkCancel();
    await iptal.gonder({ reason: "Üç iadeli" });
    assert.match(iptal.kayit.ileti[0], /^202 belge iptal edildi; 3 belge iptal edilemedi: /);
    assert.deepEqual(await iptal.ekranda(), [3, 3, 0, 3]);
    assert.deepEqual([...iptal.view.selected].sort(), iadeli.map(row => row.id).sort());
    const { rows } = await must("geçmiş", admin.get(`/api/admin/audit?page=1&q=${encodeURIComponent("Üç iadeli")}`));
    assert.deepEqual(rows.filter(row => row.batch).map(row => [row.batch.count, /205 belge seçilmişti/.test(row.detail)]), [[202, true]]);
  });

  it("420 taslağın silinmesi ikinci parçada koparsa sonucu alınamayan ile hiç gönderilmeyen ayrı yazılır; ikinci tur 220'sini de siler", async () => {
    await yeniOfis();
    const ids = await taslaklar(420, 5000);
    const sil = await ekran(ids, {
      araya: async sira => {
        if (sira === 1 && !sil.kayit.ikinci) throw koptu();
      },
    });
    await sil.bulkDelete();
    await sil.gonder({ reason: "" });
    assert.deepEqual(sil.kayit.ileti, ["200 belge silindi (Silinenler'den geri alınabilir); işlem yarıda kaldı, 200 belgenin sonucu alınamadı, 20 belge hiç gönderilmedi, işlenmeyenler seçili bırakıldı: Sunucuya ulaşılamadı. Ağ bağlantısını kontrol edin."]);
    assert.deepEqual(await sil.ekranda(), [220, 220, 220, 0]);
    Object.assign(sil.kayit, { ikinci: true, ileti: [] });
    await sil.bulkDelete();
    assert.equal(sil.kayit.pencere.title, "220 Belge Silinsin mi?");
    await sil.gonder({ reason: "" });
    assert.deepEqual([sil.kayit.ileti, await sil.ekranda(), satirlar(ids).length], [["220 belge silindi (Silinenler'den geri alınabilir)."], [0, 0, 0, 0], 0]);
  });

  it("ikinci parça işlendi ama yanıtı kayboldu: işlenen belge yenilenen listede seçimden düşer (kaydet, iptal, sil; Taslaklar sekmesinde de)", async () => {
    await yeniOfis();
    const ids = await taslaklar(203, 6000);
    const sonra = async sira => {
      if (sira === 1) throw koptu();
    };
    const cumle = (kac, is) => [`200 belge ${is}; işlem yarıda kaldı, ${kac} belgenin sonucu alınamadı, işlenmeyenler seçili bırakıldı: Sunucuya ulaşılamadı. Ağ bağlantısını kontrol edin.`];
    const kaydet = await ekran(ids, { sonra, tab: "drafts" });
    await kaydet.bulkIssue();
    assert.deepEqual([kaydet.kayit.ileti, await kaydet.ekranda()], [cumle(3, "kaydedildi"), [0, 0, 0, 0]]);
    assert.ok(satirlar(ids).every(row => row.status === "issued"));
    const iptal = await ekran(ids, { sonra });
    await iptal.bulkCancel();
    await iptal.gonder({ reason: "" });
    assert.deepEqual([iptal.kayit.ileti, await iptal.ekranda()], [cumle(3, "iptal edildi"), [0, 0, 0, 0]]);
    const taslak = await taslaklar(203, 6500); // iptal edilmiş belgenin defteri varsa silinmez
    const sil = await ekran(taslak, {
      // Yanıt beklenirken canlı yenileme silinenleri listeden düşürmüş olabilir.
      sonra: async sira => {
        if (sira !== 1) return;
        await sil.loadList(false, { quiet: true });
        throw koptu();
      },
    });
    await sil.bulkDelete();
    await sil.gonder({ reason: "" });
    assert.deepEqual([sil.kayit.ileti, await sil.ekranda(), satirlar(taslak).length], [cumle(3, "silindi (Silinenler'den geri alınabilir)"), [0, 0, 0, 0], 0]);
  });

  it("ikinci parçanın entegratör uyarısı da bir kez söylenir", async () => {
    await yeniOfis();
    const uyari = "Entegratör girişi reddedildi.";
    const kaydet = await ekran(await taslaklar(201, 7000), { sonra: async (sira, yanit) => (sira === 1 ? { ...yanit, notice: uyari } : yanit) });
    await kaydet.bulkIssue();
    assert.deepEqual(kaydet.kayit.ileti, ["201 belge kaydedildi.", uyari]);
  });

  it("süzgeç değişince seçim eskisi gibi: seçilenler durur, yeni liste 200 satırla gelir; başkasının sildiği belge yenilemede seçimden düşer; yeni süzgeç yüklenemezse seçim boşalır", async () => {
    await yeniOfis();
    const ids = await taslaklar(203, 8000);
    const e = await ekran(ids);
    e.view.q = "bulunmayan";
    await e.loadList();
    assert.deepEqual([await e.ekranda(), e.kayit.liste.map(istek => istek.limit)], [[203, 0, 0, 0], ["200"]]);
    e.view.q = "";
    await e.loadList();
    assert.deepEqual([(await e.ekranda())[0], e.kayit.liste.at(-1).limit], [203, "200"]);
    await e.loadList(true);
    await must("başkası siler", admin.del(`${W}/invoices/${ids[7]}`));
    await e.loadList(false, { quiet: true });
    assert.deepEqual(await e.ekranda(), [202, 202, 202, 0]);
    // Seçim yokken yenileme bugünkü gibi baştan 200 satır.
    e.view.selected.clear();
    await e.loadList();
    assert.equal(e.view.list.invoices.length, 200);
    e.view.selected.add(ids[0]);
    e.view.q = "başka";
    e.kayit.agYok = true;
    await e.loadList();
    assert.deepEqual([e.view.selected.size, e.view.list, e.view.listError], [0, null, "Sunucuya ulaşılamadı. Ağ bağlantısını kontrol edin."]);
  });

  it("işlem sürerken ya da pencere açıkken süzgeç değişirse seçili bırakıldı denen belgeler seçimde kalır (kaydet, iptal, sil)", async () => {
    await yeniOfis();
    const ids = await taslaklar(205, 9000);
    const cumle = is => `200 belge ${is}; işlem yarıda kaldı, 5 belgenin sonucu alınamadı, işlenmeyenler seçili bırakıldı: Sunucuya ulaşılamadı. Ağ bağlantısını kontrol edin.`;
    const suz = async (e, q) => {
      e.view.q = q;
      await e.loadList();
    };
    const bak = async (e, is) => {
      assert.deepEqual([e.kayit.ileti, await e.ekranda()], [[cumle(is)], [5, 0, 0, 0]]);
      await suz(e, "");
      await e.loadList(true);
    };
    const kaydet = await ekran(ids, {
      araya: async sira => {
        if (sira !== 1) return;
        await suz(kaydet, "bulunmayan");
        throw koptu();
      },
    });
    await kaydet.bulkIssue();
    await bak(kaydet, "kaydedildi");
    assert.deepEqual(await kaydet.ekranda(), [5, 5, 5, 0]);
    await (await ekran(ids)).bulkIssue();
    // Arama kutusuna yazılanın listesi pencere açıldıktan sonra gelir.
    const kes = async sira => {
      if (sira === 1) throw koptu();
    };
    const iptal = await ekran(ids, { araya: kes });
    await iptal.bulkCancel();
    await suz(iptal, "bulunmayan");
    await iptal.gonder({ reason: "" });
    await bak(iptal, "iptal edildi");
    assert.deepEqual(await iptal.ekranda(), [5, 5, 0, 5]);
    const taslak = await taslaklar(205, 9500);
    const sil = await ekran(taslak, { araya: kes });
    await sil.bulkDelete();
    await suz(sil, "bulunmayan");
    await sil.gonder({ reason: "" });
    await bak(sil, "silindi (Silinenler'den geri alınabilir)");
    assert.equal((await sil.ekranda())[0], 5);
  });

  it("listenin devamı alınamazsa gelen ilk sayfa yazılır, seçim durur; bağlantı gelince kalanlar yine listede", async () => {
    await yeniOfis();
    const ids = await taslaklar(205, 10000);
    await (await ekran(ids)).bulkIssue();
    const iptal = await ekran(ids, {
      araya: async sira => {
        if (sira === 1) throw koptu();
      },
    });
    iptal.kayit.sayfa = async ({ offset }) => {
      if (Number(offset)) throw koptu();
    };
    await iptal.bulkCancel();
    await iptal.gonder({ reason: "" });
    assert.deepEqual(await iptal.ekranda(), [5, 0, 0, 0]);
    assert.deepEqual([iptal.view.list.invoices.length, iptal.view.list.invoices.filter(doc => doc.status === "cancelled").length], [200, 200], "iptal edilenler ekranda iptal görünür");
    assert.equal(iptal.kayit.ileti.at(-1), "HATA Sunucuya ulaşılamadı. Ağ bağlantısını kontrol edin.");
    // Arka plan yenilemesi hatayı yenileyiciye iletir (yeniden denesin).
    await assert.rejects(iptal.loadList(false, { quiet: true }), /Sunucuya ulaşılamadı/);
    iptal.kayit.sayfa = null;
    await iptal.loadList(false, { quiet: true });
    assert.deepEqual(await iptal.ekranda(), [5, 5, 0, 5]);
  });

  it("seçili belge aramanın sınırının ötesine kayarsa ya da sayfalar arasında liste kısalırsa seçimden düşmez; eskimiş yanıt da düşürmez", async () => {
    await yeniOfis();
    const ids = await taslaklar(205, 11000);
    const sirali = eskidenYeniye(satirlar(ids)).map(row => row.id).reverse(); // ekrandaki sıra
    const yeni = async adet => {
      for (let i = 0; i < adet; i += 1) await must("yeni", admin.post(`${W}/invoices`, { kind: "sale", status: "draft", accountId: cari, issueDate: gunOnce(0), lines: [{ name: "Halı", qty: 1, unitPrice: 10, vatRate: 20 }] }));
    };
    // Sayfalar arasında üstteki bir belge silinir: 201. sıradaki seçili belge iki sayfanın arasına düşer.
    const kisa = await ekran([sirali[200]]);
    kisa.kayit.sayfa = async ({ offset }) => {
      if (!Number(offset)) return;
      kisa.kayit.sayfa = null;
      await must("başkası siler", admin.del(`${W}/invoices/${sirali[5]}`));
    };
    await kisa.loadList();
    assert.deepEqual((await kisa.ekranda()).slice(0, 2), [1, 0]);
    await kisa.loadList(false, { quiet: true });
    assert.deepEqual((await kisa.ekranda()).slice(0, 2), [1, 1]);

    // Eskimiş yanıt: seçili belge süzgecin dışına taşındı, devamı beklenirken süzgeç kaldırıldı; belge yeni listede var.
    const eski = await ekran([]);
    eski.view.from = gunOnce(70);
    await eski.loadList();
    await eski.loadList(true);
    const tasinan = sirali[0];
    eski.view.selected.add(tasinan);
    await must("başkası tarihini değiştirir", admin.put(`${W}/invoices/${tasinan}`, { kind: "sale", status: "draft", accountId: cari, issueDate: gunOnce(80), lines: [{ name: "Halı", qty: 1, unitPrice: 10, vatRate: 20 }] }));
    eski.kayit.liste.length = 0;
    eski.kayit.sayfa = async ({ offset }) => {
      if (!Number(offset)) return;
      eski.kayit.sayfa = null;
      eski.view.from = "";
      await eski.loadList();
    };
    await eski.loadList();
    assert.deepEqual(eski.kayit.liste.map(istek => [istek.from || "", istek.offset]), [[gunOnce(70), "0"], ["", "0"], [gunOnce(70), "200"]]);
    assert.deepEqual([...eski.view.selected], [tasinan]);

    // Araya 200'den çok yeni belge girer.
    const uzak = await ekran([]);
    uzak.view.selected.add(uzak.view.list.invoices[199].id);
    await uzak.loadList();
    assert.equal(uzak.view.list.invoices.length, 200);
    await yeni(201);
    uzak.kayit.liste.length = 0;
    await uzak.loadList(false, { quiet: true });
    assert.deepEqual([(await uzak.ekranda()).slice(0, 2), uzak.kayit.liste.length], [[1, 0], 2]);
    await uzak.loadList(true);
    assert.deepEqual((await uzak.ekranda()).slice(0, 2), [1, 1], "Daha Fazla Göster ile listede seçili");
  });

  it("yarıda kalan kaydetmeden sonra yeniden işaretlenen belge sonraki yenilemede seçimden düşmez", async () => {
    await yeniOfis();
    const ids = await taslaklar(202, 12000);
    const e = await ekran(ids, {
      araya: async sira => {
        if (sira === 1) throw koptu();
      },
    });
    await e.bulkIssue();
    assert.deepEqual(await e.ekranda(), [2, 2, 2, 0]);
    const [ilk] = e.view.selected;
    await must("başka oturum kaydeder", admin.post(`${W}/invoices/${ilk}/issue`, {}));
    e.view.selected.clear();
    e.view.selected.add(ilk); // bu kez iptal edilmek için
    await e.loadList(false, { quiet: true });
    assert.deepEqual(await e.ekranda(), [1, 1, 0, 1]);
  });
});
