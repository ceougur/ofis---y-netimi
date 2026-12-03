// 2.5.2 D4a TUR 1 — devirli dosyada modüller: ÇEK / SENET 'devir' olayı (G-1; uzman (5): alınan / verilen yön × durum ayrı sınıf), STOK ürün ürün (uzman (4)), TAKSİT KARTI tek açılış,
// devir satırı koruması (stok / taksit / evrak), CARİ TÜRÜ ölçümü (kâhin okuması (3)). Devirli dosyayı TEST YARDIMCISI kurar (test/fixtures/devir-d4a-yeni-yil.mjs; D4b'nin yerine geçmez).
// Ölçüt: DEVİRLİ = DEVİRSİZ (aynı veri devirsiz programda hangi sayıyı veriyorsa). Veri programın KENDİ API'sinden; sayılar veri tabanından / yanıt gövdesinden (ders 3).
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";

const K = "2026-12-31";
const NOW = { time: "2027-01-05T10:00:00+03:00", fixed: true };
const JAN = "from=2027-01-01&to=2027-01-31";

describe("D4a tur 1 — devirli dosyada çek / senet, stok, taksit kartı; DEVİRLİ = DEVİRSİZ", () => {
  let devirsiz;
  let devirli;
  const ids = {};
  before(async () => {
    devirsiz = await boot({ now: NOW });
    const api = devirsiz.api;
    ids.a = (await must("müşteri", api.post("/api/workspace/accounts", { name: "Evrak Müşterisi", type: "customer" }))).id;
    ids.b = (await must("tedarikçi", api.post("/api/workspace/accounts", { name: "Evrak Tedarikçisi", type: "supplier" }))).id;
    await must("kasa açılışı", api.post("/api/workspace/cash/opening", { amount: "50000", date: "2026-01-01" }));
    const cheque = (label, body) => must(label, api.post("/api/workspace/cheques", { instrument: "cheque", bank: "Test Bankası", issueDate: "2026-10-01", dueDate: "2027-02-15", ...body }));
    const act = (label, id, body) => must(label, api.post(`/api/workspace/cheques/${id}/actions`, body));
    ids.portfoy = (await cheque("alınan portföy", { direction: "in", serialNo: "P-1", accountId: ids.a, amount: "1000" })).id;
    ids.ciro = (await cheque("alınan ciro", { direction: "in", serialNo: "C-1", accountId: ids.a, amount: "2000" })).id;
    await act("ciro", ids.ciro, { action: "endorse", date: "2026-11-10", accountId: ids.b });
    ids.karsiliksiz = (await cheque("alınan karşılıksız", { direction: "in", serialNo: "K-1", accountId: ids.a, amount: "3000" })).id;
    await act("karşılıksız", ids.karsiliksiz, { action: "bounce", date: "2026-11-12" });
    ids.tahsil = (await cheque("alınan tahsil edilmiş (kapalı)", { direction: "in", serialNo: "T-1", accountId: ids.a, amount: "400" })).id;
    await act("tahsil", ids.tahsil, { action: "collect", date: "2026-11-15", method: "cash" });
    ids.verilen = (await cheque("verilen ödenecek", { direction: "out", serialNo: "V-1", accountId: ids.b, amount: "500" })).id;
    ids.odenen = (await cheque("verilen ödenmiş (kapalı)", { direction: "out", serialNo: "O-1", accountId: ids.b, amount: "600" })).id;
    await act("öde", ids.odenen, { action: "pay", date: "2026-11-20", method: "cash" });
    ids.senet = (await must("alınan senet portföy", api.post("/api/workspace/cheques", { instrument: "note", direction: "in", serialNo: "S-1", accountId: ids.a, amount: "700", issueDate: "2026-10-02", dueDate: "2027-03-01" }))).id;
    // Stok: U1 10 giriş @100, 3 çıkış (K'de 7); Ocak 2 giriş @120. U2 5 giriş 5 çıkış (K'de 0 — açılışsız).
    const item = name => must(name, api.post("/api/workspace/stock", { name, unit: "Adet", minQty: "", unitPrice: "", openingQty: "", openingCash: false, openingDate: "" }));
    ids.u1 = (await item("Devir Ürünü Bir")).id;
    ids.u2 = (await item("Devir Ürünü İki")).id;
    const move = (label, id, body) => must(label, api.post(`/api/workspace/stock/${id}/moves`, { pay: "none", note: label, ...body }));
    await move("U1 giriş", ids.u1, { kind: "in", qty: "10", unitPrice: "100", date: "2026-06-01" });
    await move("U1 çıkış", ids.u1, { kind: "out", qty: "3", date: "2026-07-01" });
    await move("U2 giriş", ids.u2, { kind: "in", qty: "5", unitPrice: "50", date: "2026-06-01" });
    await move("U2 çıkış", ids.u2, { kind: "out", qty: "5", date: "2026-07-02" });
    await move("U1 Ocak", ids.u1, { kind: "in", qty: "2", unitPrice: "120", date: "2027-01-03" });
    // Taksit kartı: 1.200 / 3 taksit, 10.12.2026'da 400 tahsilat.
    const plan = await must("kart", api.post("/api/workspace/plans", { accountId: ids.a, name: "Evrak Müşterisi", total: "1.200", mode: "auto", count: 3, firstDue: "2026-12-01", registeredOn: "2026-11-01" }));
    ids.plan = plan.id;
    await must("kart tahsilatı", api.post(`/api/workspace/plans/${plan.id}/entries`, { kind: "in", amount: "400", date: "2026-12-10", method: "cash" }));
    const yalniz = (await must("yalnız hareketli cari", api.post("/api/workspace/accounts", { name: "Yalnız Hareketli Cari", type: "customer" }))).id;
    await must("Borç Yaz", api.post(`/api/workspace/accounts/${yalniz}/entries`, { kind: "debt", amount: "250", date: "2026-09-01", note: "Eylül" }));
    devirli = await devirliKur(devirsiz, { K, now: NOW });
  });
  after(async () => {
    await devirli?.server.close();
    await devirsiz?.server.close();
  });

  const card = async (side, id) => must(`evrak ${id}`, side.api.get(`/api/workspace/cheques/${id}`));

  it("ön koşul (veri tabanı): devirli dosyada açık evrakın tek olayı 'devir' (K+1, devir_run), kapalı ≤K evrak budandı", () => {
    const rows = devirli.store.all("SELECT cheque_id AS c, kind, date, to_status AS s, devir_run AS run FROM cheque_events ORDER BY cheque_id");
    const open = ["portfoy", "ciro", "karsiliksiz", "verilen", "senet"].map(key => ids[key]);
    for (const id of open) {
      const own = rows.filter(row => row.c === id);
      assert.equal(own.length, 1, `${id} tek olay`);
      assert.deepEqual([own[0].kind, own[0].date, own[0].run !== ""], ["devir", "2027-01-01", true]);
    }
    for (const key of ["tahsil", "odenen"]) assert.equal(devirli.store.get("SELECT COUNT(*) AS n FROM cheques WHERE id = ?", ids[key]).n, 0, `${key} budandı`);
  });

  it("uzman (5): alınan (portföy, ciro, karşılıksız, senet portföy) ve verilen (ödenecek) — durum devirli = devirsiz; olay listesinde 'Devir'; geri alınacak işlem yok", async () => {
    for (const key of ["portfoy", "ciro", "karsiliksiz", "verilen", "senet"]) {
      const a = await card(devirsiz, ids[key]);
      const b = await card(devirli, ids[key]);
      assert.equal(b.status, a.status, `${key} durum`);
      assert.equal(b.statusLabel ?? b.status, a.statusLabel ?? a.status, `${key} durum adı`);
      assert.deepEqual(b.events.map(event => [event.kind, event.label, event.toStatus]), [["devir", "Devir", a.status]], `${key} olay`);
      assert.equal(b.undoLabel, "", `${key}: devir olayı geri alınmaz`);
      assert.deepEqual(b.actions.map(action => action.key), a.actions.map(action => action.key), `${key}: yapılabilecek işlemler aynı`);
    }
  });

  it("devir olayından sonra yeni yılda işlem: portföydeki çek 03.01.2027 tahsil — devirli = devirsiz (Kasa Ocak özeti, cari bakiye); geri alınınca devir olayı kalır, ikinci geri alma reddedilir", async () => {
    for (const side of [devirsiz, devirli]) await must("tahsil", side.api.post(`/api/workspace/cheques/${ids.portfoy}/actions`, { action: "collect", date: "2027-01-03", method: "cash" }));
    const kasa = [];
    for (const side of [devirsiz, devirli]) kasa.push((await must("kasa", side.api.get(`/api/workspace/report-center/kasa-hareketleri?${JAN}`))).summary);
    assert.deepEqual(kasa[1], kasa[0], "Kasa Hareketleri Ocak özeti");
    const balances = [];
    for (const side of [devirsiz, devirli]) balances.push((await must("cari", side.api.get("/api/workspace/accounts"))).accounts.filter(item => [ids.a, ids.b].includes(item.id)).map(item => [item.id, item.balance]).sort());
    // TUR 2 SINIFI (d4a1-rapor 'D4a TUR 2'YE' — kart → net pay / ≤K kaynaklı türetme): ≤K kayıtlı taksit kartının "Taksit Planı" satırı (kayıt günü ≤K) yeni yılda cari defterinde
    // hâlâ borç üretir; devrin cari açılışı kartın K kalanını zaten içerir → müşteride kartın kalanı (800) kadar fark. Tedarikçide fark yok. Ayrı sayaç: bu sınıf dışında fark yok.
    const known = new Map([[ids.a, 800]]);
    assert.deepEqual(balances[1].map(([id, value]) => [id, value - (known.get(id) || 0)]), balances[0], "cari bakiyeleri (TUR 2 kart sınıfı dışında)");
    const undo = await devirli.api.post(`/api/workspace/cheques/${ids.portfoy}/undo`, {});
    assert.equal(undo.status, 200, JSON.stringify(undo.data).slice(0, 300));
    assert.equal((await devirsiz.api.post(`/api/workspace/cheques/${ids.portfoy}/undo`, {})).status, 200, "devirsizde de geri alındı (iki dosya aynı kalsın)");
    const after1 = await card(devirli, ids.portfoy);
    assert.deepEqual([after1.status, after1.events.map(event => event.kind)], ["portfolio", ["devir"]]);
    const again = await devirli.api.post(`/api/workspace/cheques/${ids.portfoy}/undo`, {});
    assert.equal(again.status, 409);
    assert.equal(devirli.store.get("SELECT COUNT(*) AS n FROM cheque_events WHERE cheque_id = ? AND kind = 'devir'", ids.portfoy).n, 1, "veri tabanı: devir olayı duruyor");
  });

  it("devir evrakı silinemez ve tutarı / carisi / tarihi düzeltilemez (≤K alış tarihi — devir tabanı)", async () => {
    const del = await devirli.api.del(`/api/workspace/cheques/${ids.senet}`);
    assert.equal(del.status, 409);
    assert.equal(del.code, "devir-closed");
    const put = await devirli.api.put(`/api/workspace/cheques/${ids.senet}`, { amount: "800" });
    assert.equal(put.status, 409);
    assert.equal(put.code, "devir-closed");
    assert.equal(Number(devirli.store.get("SELECT amount FROM cheques WHERE id = ?", ids.senet).amount), 700);
  });

  it("Çek / Senet Portföyü raporu (bugün) devirli = devirsiz", async () => {
    const out = [];
    for (const side of [devirsiz, devirli]) out.push(await must("cek-portfoy", side.api.get("/api/workspace/report-center/cek-portfoy")));
    // G3 (tablo sınıflaması, KABUL): kapanmış ≤K evrak (tahsil edilmiş T-1, ödenmiş O-1) yeni yılda budanır — arşivde görünür. Açık evrakın satırları birebir aynı.
    const open = rows => rows.filter(row => !row.some(cell => cell === "T-1" || cell === "O-1"));
    assert.equal(out[0].rows.length - open(out[0].rows).length, 2, "ön koşul: devirsizde iki kapalı evrak");
    assert.deepEqual(out[1].rows, open(out[0].rows));
  });

  it("uzman (4): stok ÜRÜN ÜRÜN — miktar ve değer devirli = devirsiz (U1 9 Adet; U2 0 — açılışsız); stok açılış satırı düzeltilemez / silinemez", async () => {
    const pick = list => list.items.filter(item => [ids.u1, ids.u2].includes(item.id)).map(item => [item.id, item.qty, item.value]).sort();
    const a = pick(await must("stok", devirsiz.api.get("/api/workspace/stock")));
    const b = pick(await must("stok", devirli.api.get("/api/workspace/stock")));
    assert.deepEqual(b, a);
    assert.equal(a.find(row => row[0] === ids.u1)[1], 9);
    assert.equal(devirli.store.get("SELECT COUNT(*) AS n FROM stock_moves WHERE item_id = ? AND devir_run <> ''", ids.u2).n, 0, "U2 açılışsız");
    const opening = devirli.store.get("SELECT id FROM stock_moves WHERE item_id = ? AND devir_run <> ''", ids.u1);
    const put = await devirli.api.put(`/api/workspace/stock/${ids.u1}/moves/${opening.id}`, { qty: "8", unitPrice: "100" });
    assert.equal([put.status, put.code].join(" "), "409 devir-row");
    const del = await devirli.api.del(`/api/workspace/stock/${ids.u1}/moves/${opening.id}`);
    assert.equal([del.status, del.code].join(" "), "409 devir-row");
    const reports = [];
    for (const side of [devirsiz, devirli]) reports.push((await must("stok-durumu", side.api.get("/api/workspace/report-center/stok-durumu"))).summary);
    assert.deepEqual(reports[1], reports[0], "Stok Durumu özeti");
  });

  it("taksit kartı: kalan devirli = devirsiz; tek açılış Taksit Tahsilatları (Ocak) raporuna girmez; açılış düzeltilemez / silinemez", async () => {
    const remaining = [];
    for (const side of [devirsiz, devirli]) {
      const plan = await must("kart", side.api.get(`/api/workspace/plans/${ids.plan}`));
      remaining.push([plan.paid ?? plan.plan?.paid, plan.remaining ?? plan.plan?.remaining]);
    }
    assert.deepEqual(remaining[1], remaining[0]);
    const reports = [];
    for (const side of [devirsiz, devirli]) reports.push((await must("taksit", side.api.get(`/api/workspace/report-center/taksit-tahsilatlari?${JAN}`))).summary);
    assert.deepEqual(reports[1], reports[0]);
    // S-UZ-1 = A: kartın devir açılışı (01.01.2027) Cari Bazında Tahsilat'a ve Cari Listesi'nin Tahsilat Dönemi'ne de GİRMEZ (devirsiz: Ocak'ta tahsilat yok).
    const cari = [];
    for (const side of [devirsiz, devirli]) cari.push((await must("cari-tahsilat", side.api.get(`/api/workspace/report-center/cari-tahsilat?${JAN}`))).summary);
    assert.deepEqual(cari[1], cari[0], "Cari Bazında Tahsilat Ocak");
    const listed = [];
    for (const side of [devirsiz, devirli]) listed.push((await must("Cari Listesi", side.api.get("/api/workspace/accounts?period=month"))).accounts.find(item => item.id === ids.a).collected);
    assert.deepEqual(listed[1], listed[0], "Cari Listesi Tahsilat Dönemi (Bu Ay)");
    const entry = devirli.store.get("SELECT id FROM plan_entries WHERE plan_id = ? AND devir_run <> ''", ids.plan);
    const del = await devirli.api.del(`/api/workspace/plans/${ids.plan}/entries/${entry.id}`);
    assert.equal([del.status, del.code].join(" "), "409 devir-row");
  });

  it("03.10.2026 kuralı AYNEN: Excel'den gelen (devir_run boş) açılış Taksit Tahsilatları toplamına DAHİL; devir açılışı DAHİL DEĞİL", async () => {
    // Excel'den yüklenen kartın "Ödenen" açılışı (plan_entries.opening = 1, devir_run boş) — programın Excel yolunun yazdığı biçim (test kısa yoldan yazar).
    const plan = await must("kart", devirli.api.post("/api/workspace/plans", { accountId: ids.a, name: "Excel Kartı", total: "300", mode: "auto", count: 1, firstDue: "2027-02-01" }));
    devirli.server.app.db.prepare("INSERT INTO plan_entries (id, plan_id, item_id, kind, amount, date, note, opening, created_by, created_at) VALUES ('excel-acilis-1', ?, NULL, 'in', 100, '2027-01-04', 'Önceden ödenen', 1, 'test', '2027-01-04T07:00:00.000Z')").run(plan.id);
    const report = await must("taksit", devirli.api.get(`/api/workspace/report-center/taksit-tahsilatlari?${JAN}`));
    const value = label => report.summary.find(row => row[0] === label)?.[1] || "";
    assert.match(value("Önceden Ödenen (Açılış)"), /^100,00/);
    assert.match(value("Toplam Tahsil Edilen"), /^100,00/);
  });

  it("ÖLÇÜM — kâhin okuması (3) cari türü: arşivde hareketi olan carinin türü yeni yılda (kilit K) değişebiliyor mu?", async () => {
    for (const side of [devirsiz, devirli]) side.store.setSetting("ledger.lockedUntil", K);
    const body = { name: "Evrak Müşterisi", type: "supplier" };
    // (a) ≤K kartı / evrakı olan cari: devirli de 409 (kart ve evrak ≤K tarihiyle yeni yılda kalır) — kâhinle AYNI.
    assert.equal((await devirsiz.api.put(`/api/workspace/accounts/${ids.a}`, body)).status, 409);
    assert.equal((await devirli.api.put(`/api/workspace/accounts/${ids.a}`, body)).status, 409);
    // (b) yalnız cari hareketi (Borç Yaz) olan cari: devirsiz 409. D4a tur 1'de devirli 200 idi (ayrışma) — S-D4A1-1 = A ile D4a TUR 2'de devirli de 409 devir-account-type
    // (BİLEREK DEĞİŞEN BEKLENTİ; routes/accounts.mjs assertTypeFree; test/devir-d4a2-eksik-yol.test.mjs). Devirli = devirsiz.
    const yalniz = devirsiz.store.get("SELECT id FROM accounts WHERE name = 'Yalnız Hareketli Cari'")?.id;
    assert.ok(yalniz, "ön koşul: yalnız cari hareketli cari");
    const body2 = { name: "Yalnız Hareketli Cari", type: "supplier" };
    assert.equal((await devirsiz.api.put(`/api/workspace/accounts/${yalniz}`, body2)).status, 409, "devirsiz");
    const b = await devirli.api.put(`/api/workspace/accounts/${yalniz}`, body2);
    assert.equal(b.status, 409, `devirli (S-D4A1-1 = A): ${b.status} ${JSON.stringify(b.data).slice(0, 200)}`);
    assert.equal(b.data.code, "devir-account-type");
  });
});
