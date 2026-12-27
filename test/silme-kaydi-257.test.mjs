// 2.5.7 K1 — Silme kaydı okunur: kabul cümlesi KAPSAM'daki her tür için, toplu silme tek satır, süzgeç ve sayfalama SQL'de, "kaydım nerede" yanıtı ("silinmiş" yalnız izi varsa).
// ESKİ KODDA (v2.5.6) KIRMIZI: /api/admin/audit yalnız dizi döner (rows yok), /audit/where, /audit/batch, /audit/people yok (404); silme izinde bilgisayar ve birlikte silinen sayısı yok.
// DERS 59 — HANGİ YANLIŞ KOD GEÇERDİ? Sayıyı seçimden okuyan kod: 4 belge seçilip 1'i reddedilir, 3 beklenir. Kişiyi son kullanıcıdan okuyan kod: iki kişi ve silinmiş kullanıcı.
// Toplu grubu zamandan kuran kod: iki kişi aynı dakikada ayrı toplu siler. Sayfayı bellekten bölen kod: 60 kayıtta 1. ve 2. sayfa + toplam.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { ADMIN_PASSWORD, createUser, loginAdmin, startTestServer } from "./helpers.mjs";

// Eski kodda dosya yoktur: içe aktarma bütün dosyayı değil yalnız saf sınamayı düşürsün.
const { amountOf, dayOf, globOf } = await import("../server/lib/audit-log.mjs").catch(() => ({}));
const W = "/api/workspace";
const PC = "192.168.1.20";
const GUN = "26.12.2026";
const AN = "26.12.2026 14.32'de";
const kurus = value => new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format(value);
const must = async (ad, promise) => {
  const response = await promise;
  assert.equal(response.status, 200, `${ad}: ${JSON.stringify(response.data)?.slice(0, 400)}`);
  return response.data.data;
};

describe("2.5.7 K1 — arama parçaları (saf)", () => {
  it("tutar, tarih ve Türkçe harf kalıbı", () => {
    assert.deepEqual(["1.250,50", "1250,5", "1250", "1250.5", "1.250", "₺75", "75 TL".replace(" ", ""), "SAT12", "1.2.3"].map(amountOf), [1250.5, 1250.5, 1250, 1250.5, 1250, 75, 75, null, null]);
    assert.deepEqual(["26.12.2026", "6/1/2026", "2026-12-26", "45.45.2026", "26.12", "abc"].map(dayOf), ["2026-12-26", "2026-01-06", "2026-12-26", "", "", ""]);
    assert.equal(globOf("a*İ"), "*[aA][*][iıİI]*");
  });
});

describe("2.5.7 K1 — silme kaydı ve geçmiş", () => {
  let server;
  let admin;
  let personel;
  const ids = {};
  // Bilgisayar: servis yöneticisinin arkasındaki gibi (X-Forwarded-For).
  const from = { "x-forwarded-for": PC };
  const page = async (query, client = admin) => must("geçmiş", client.get(`/api/admin/audit?page=1&${query}`));
  const nerede = async q => (await must("nerede", admin.get(`/api/admin/audit/where?q=${encodeURIComponent(q)}`))).answers;
  const fatura = (accountId, tutar, extra = {}) => must("fatura", admin.post(`${W}/invoices`, { kind: "sale", accountId, issueDate: "2026-12-20", pricesIncludeVat: true, lines: [{ name: "Uydurma Kalem", qty: 1, unitPrice: tutar, vatRate: 0 }], payment: { rest: "open" }, force: true, similarOk: true, ...extra }));

  before(async () => {
    server = await startTestServer({ now: { time: "2026-12-26T14:32:00", fixed: true }, env: { HUKUK_TRUST_PROXY: "1" } });
    admin = await loginAdmin(server);
    personel = await createUser(server, admin, { username: "zeynep", name: "Zeynep Ak", role: "muhasebe" });
    ids.cari = (await must("cari", admin.post(`${W}/accounts`, { name: "Işıl Çiçekçilik", type: "customer" }))).id;
    ids.bos = (await must("boş cari", admin.post(`${W}/accounts`, { name: "Boş Kart Ltd", type: "customer" }))).id;
    await must("kasa", admin.post(`${W}/cash`, { kind: "in", amount: "9.000", date: "2026-12-01", description: "Açılış parası" }));
    const matrix = [["Dosya No", "Müşteri", "Tutar"], ["2026/1", "Tablo Kişisi", "1.000 TL"], ["2026/2", "Öbür Kişi", "2.000 TL"]];
    const staged = await must("tablo", admin.post(`${W}/dataset/stage`, { kind: "excel", fileName: "veri.xlsx", sheets: [{ name: "Aktif", matrix }, { name: "Eski", matrix: [["Dosya No", "Müşteri"], ["2025/1", "Eski Kişi"]] }] }));
    await must("tablo yükle", admin.post(`${W}/dataset/commit`, { stageId: staged.stageId, mode: "replace" }));
  });
  after(() => server.close());

  // KAPSAM (kullanıcı, 26.12.2026): her tür için kur → sil → aranan cümle. ara: müşterinin bildiği bilgi (numara / ad / tutar).
  const KAPSAM = [
    ["fatura", async () => { const f = await fatura(ids.cari, 1180); return { sil: () => admin.del(`${W}/invoices/${f.id}?reason=Yanl%C4%B1%C5%9F`, from), ara: f.number, cumle: `${f.number} (Işıl Çiçekçilik, ${kurus(1180)})`, son: "silindi", neden: "Yanlış" }; }],
    ["taslak fatura", async () => { const f = await fatura(ids.cari, 333.4, { status: "draft" }); return { sil: () => admin.del(`${W}/invoices/${f.id}`, from), ara: "333,40", cumle: `Satış Faturası Işıl Çiçekçilik (${kurus(333.4)})`, son: "silindi" }; }],
    ["fatura iptali", async () => { const f = await fatura(ids.cari, 77.7); return { sil: () => admin.post(`${W}/invoices/${f.id}/cancel`, { reason: "Vazgeçildi" }, from), ara: f.number, cumle: `${f.number} (Işıl Çiçekçilik, ${kurus(77.7)})`, son: "iptal edildi; silinmedi, Faturalar › İptal Edilenler sekmesinde duruyor", neden: "Vazgeçildi" }; }],
    ["cari", async () => ({ sil: () => admin.del(`${W}/accounts/${ids.bos}`, from), ara: "boş kart", cumle: "Cari Boş Kart Ltd", son: "silindi" })],
    ...[["in", "tahsilat", 501], ["out", "ödeme", 502], ["debt", "Borç Yaz", 503], ["credit", "Alacak Yaz", 504]].map(([kind, ad, tutar]) => [`cari hareketi (${ad})`, async () => {
      const kart = await must(ad, admin.post(`${W}/accounts/${ids.cari}/entries`, { kind, amount: String(tutar), date: "2026-12-21", similarOk: true }));
      const satir = server.app.store.get("SELECT id FROM account_entries WHERE amount = ?", tutar).id;
      assert.ok(kart);
      return { sil: () => admin.del(`${W}/accounts/${ids.cari}/entries/${satir}`, from), ara: `${tutar},00`, cumle: kind === "in" ? `(Işıl Çiçekçilik, ${kurus(tutar)})` : `Cari hareketi Işıl Çiçekçilik (${kurus(tutar)})`, son: "silindi", makbuz: kind === "in" };
    }]),
    ["taksit kartı", async () => { const k = await must("kart", admin.post(`${W}/plans`, { name: "Kart Bir", total: "900", registeredOn: "2026-12-01" })); return { sil: () => admin.del(`${W}/plans/${k.id}`, from), ara: "Kart Bir", cumle: `Taksit kartı Kart Bir (${kurus(900)})`, son: "silindi" }; }],
    ["taksit", async () => { ids.kart = (await must("kart", admin.post(`${W}/plans`, { name: "Kart İki", total: "1.200", registeredOn: "2026-12-01" }))).id; await must("taksit", admin.post(`${W}/plans/${ids.kart}/items`, { dueDate: "2027-01-05", amount: "511" })); const t = server.app.store.get("SELECT id FROM plan_items WHERE amount = 511").id; return { sil: () => admin.del(`${W}/plans/${ids.kart}/items/${t}`, from), ara: "511", cumle: `Taksit Kart İki (${kurus(511)})`, son: "silindi" }; }],
    ["taksit tahsilatı", async () => { await must("tahsilat", admin.post(`${W}/plans/${ids.kart}/entries`, { kind: "in", amount: "122", date: "2026-12-22" })); const t = server.app.store.get("SELECT id FROM plan_entries WHERE amount = 122").id; return { sil: () => admin.del(`${W}/plans/${ids.kart}/entries/${t}`, from), ara: "122", cumle: `(Kart İki, ${kurus(122)})`, son: "silindi", makbuz: true }; }],
    ["taksit kartını kapatma", async () => { const k = await must("kart", admin.post(`${W}/plans`, { name: "Kapanan Kart", total: "640", registeredOn: "2026-12-01" })); return { sil: () => admin.put(`${W}/plans/${k.id}`, { name: "Kapanan Kart", total: "640", registeredOn: "2026-12-01", status: "closed" }, from), ara: "kapanan", cumle: `Taksit kartı Kapanan Kart (${kurus(640)})`, son: "kapatıldı" }; }],
    ["çek", async () => { const c = await must("çek", admin.post(`${W}/cheques`, { direction: "in", instrument: "cheque", amount: "1.500", issueDate: "2026-12-10", dueDate: "2027-02-10", drawer: "Uydurma Keşideci", serialNo: "K1-7788", bank: "Örnek Banka", accountId: ids.cari })); return { sil: () => admin.del(`${W}/cheques/${c.id}`, from), ara: "K1-7788", cumle: `K1-7788 (Işıl Çiçekçilik, ${kurus(1500)})`, son: "silindi" }; }],
    ["Kasa hareketi", async () => { await must("kasa", admin.post(`${W}/cash`, { kind: "in", amount: "88", date: "2026-12-23", description: "Hurda satışı" })); const k = server.app.store.get("SELECT id FROM cash_entries WHERE amount = 88").id; return { sil: () => admin.del(`${W}/cash/${k}`, from), ara: "hurda", cumle: `Kasa hareketi Hurda satışı (${kurus(88)})`, son: "silindi" }; }],
    ["banka hareketi", async () => { ids.banka = (await must("hesap", admin.post(`${W}/bank/accounts`, { bankName: "Örnek Banka", name: "Ana Hesap", kind: "demand", currency: "TRY", opening: { date: "2026-12-01", amount: "5.000", confirmed: true } }))).id; const fis = await must("fiş", admin.post(`${W}/bank/vouchers`, { type: "fee", accountId: ids.banka, amount: "42", feeType: "eft", tax: "none", date: "2026-12-24", description: "Havale masrafı" })); const id = fis.id || server.app.store.get("SELECT id FROM fin_events WHERE type <> 'opening' ORDER BY rowid DESC LIMIT 1").id; return { sil: () => admin.post(`${W}/bank/events/${id}/reverse`, { reason: "Yanlış fiş", date: "2026-12-26" }, from), ara: "havale masrafı", cumle: `Havale masrafı, ${kurus(42)}`, son: "ters kaydedildi" }; }],
    ["banka hesabı", async () => { const h = await must("hesap 2", admin.post(`${W}/bank/accounts`, { bankName: "Silinen Banka", name: "Yan Hesap", kind: "demand", currency: "TRY" })); return { sil: () => admin.del(`${W}/bank/accounts/${h.id}`, from), ara: "yan hesap", cumle: "Banka hesabı ", son: "silindi" }; }],
    ["stok ürünü", async () => { const u = await must("ürün", admin.post(`${W}/stock`, { name: "Uydurma Vida", unit: "adet" })); return { sil: () => admin.del(`${W}/stock/${u.id}`, from), ara: "vida", cumle: "Stok ürünü Uydurma Vida", son: "silindi" }; }],
    ["stok hareketi", async () => { const u = await must("ürün", admin.post(`${W}/stock`, { name: "Uydurma Somun", unit: "adet" })); await must("giriş", admin.post(`${W}/stock/${u.id}/moves`, { kind: "in", qty: "4", unitPrice: "10", date: "2026-12-20", pay: "none" })); const h = server.app.store.get("SELECT id FROM stock_moves WHERE item_id = ?", u.id).id; return { sil: () => admin.del(`${W}/stock/${u.id}/moves/${h}`, from), ara: "somun", cumle: `Stok hareketi Uydurma Somun (${kurus(40)})`, son: "silindi" }; }],
    ["tablo kaydı", async () => ({ sil: () => admin.post(`${W}/deleted`, { caseKey: "2026/1" }, from), ara: "tablo kişisi", cumle: "Tablo kaydı 2026/1 · Tablo Kişisi", son: "silindi" })],
    ["sekme", async () => ({ sil: () => admin.post(`${W}/tabs/hide`, { tab: "Eski" }, from), ara: "eski", cumle: "Sekme Eski", son: "silindi" })],
    ["sütun", async () => ({ sil: () => admin.post(`${W}/columns/hide`, { tab: "Aktif", column: "Tutar" }, from), ara: "tutar", cumle: "Sütun Tutar", son: "silindi" })],
    ["kayıt tahsilatı", async () => { await must("tahsilat", admin.post(`${W}/cases/${encodeURIComponent("2026/2")}/payments`, { caseTitle: "Öbür Kişi", amount: "61", date: "2026-12-22" })); const t = server.app.store.get("SELECT id FROM payments WHERE amount = 61").id; return { sil: () => admin.del(`${W}/payments/${t}`, from), ara: "öbür kişi", cumle: `Tahsilat Öbür Kişi (${kurus(61)})`, son: "silindi" }; }],
    ["belge", async () => { const b = await admin.raw("POST", `${W}/cases/${encodeURIComponent("2026/2")}/documents?name=${encodeURIComponent("sozlesme.pdf")}`, { body: Buffer.from("%PDF-1.4\n%uydurma\n%%EOF"), headers: { "content-type": "application/octet-stream", "x-hof-upload": "1" } }); assert.equal(b.status, 200, JSON.stringify(b.data)); return { sil: () => admin.del(`${W}/documents/${b.data.data.id}`, from), ara: "sozlesme", cumle: "Belge sozlesme.pdf", son: "silindi" }; }],
    ["kullanıcı", async () => { const u = await must("kullanıcı", admin.post("/api/admin/users", { username: "gecici", name: "Geçici Kişi", role: "personel", password: "Personel-2026!" })); return { sil: () => admin.del(`/api/admin/users/${u.id}`, from), ara: "geçici", cumle: "Kullanıcı Geçici Kişi", son: "silindi" }; }],
    ["personel kartı", async () => { const p = await must("personel", admin.post(`${W}/staff`, { fullName: "Gizli Çalışan", phone: "0500 111 22 33" })); ids.personel = p.id; return { sil: () => admin.del(`${W}/staff/${p.id}`, from), ara: p.id, cumle: "Personel kartı", son: "silindi" }; }],
    ["şüpheli alacak", async () => { const c = (await must("cari", admin.post(`${W}/accounts`, { name: "Geciken Müşteri", type: "customer" }))).id; await must("borç", admin.post(`${W}/accounts/${c}/entries`, { kind: "debt", amount: "700", date: "2026-12-01" })); const d = await must("şüpheli", admin.post(`${W}/accounts/${c}/doubtful`, { amount: "700", date: "2026-12-05", reason: "lawsuit" })); return { sil: () => admin.del(`${W}/accounts/${c}/doubtful/${d.record.id}`, from), ara: "geciken", cumle: `Şüpheli alacak Geciken Müşteri (${kurus(700)})`, son: "silindi" }; }],
  ];
  for (const [ad, kur] of KAPSAM) {
    it(`kabul cümlesi — ${ad}`, async () => {
      const { sil, ara, cumle, son, neden, makbuz } = await kur();
      const once = (await nerede(ara)).filter(item => ["deleted", "cancelled"].includes(item.state) && item.text.includes(cumle));
      assert.deepEqual(once, [], "silinmeden önce 'silindi' denmez");
      const silme = await sil();
      assert.equal(silme.status, 200, JSON.stringify(silme.data)?.slice(0, 300));
      const texts = (await nerede(ara)).map(item => item.text);
      const bulunan = texts.find(text => text.includes(cumle));
      assert.ok(bulunan, `${ara} → ${JSON.stringify(texts)}`);
      const bas = makbuz ? "Makbuz " : "";
      assert.ok(bulunan.startsWith(bas), bulunan);
      assert.ok(bulunan.endsWith(` ${AN} ${server.app.store.get("SELECT display_name AS ad FROM users WHERE username = 'admin'").ad} tarafından ${PC} adresli bilgisayardan ${son}.`), bulunan);
      assert.ok(!/undefined|null|NaN|\(\)|\s{2}|, ,/.test(bulunan), bulunan);
      // Aynı silme ekranda Silmeler süzgecinde, ayrıntısı dolu ve bilgisayarıyla.
      const satir = (await page(`type=silmeler&q=${encodeURIComponent(ara)}`)).rows[0];
      assert.ok(satir, "Silmeler süzgecinde satır yok");
      assert.ok(satir.detail.includes(`IP ${PC}`), satir.detail);
      if (neden) assert.ok(satir.detail.includes(`Neden: ${neden}`), satir.detail);
    });
  }

  it("personel kartının geçmişinde değer yok (KVKK, 2.4.4 kararı)", async () => {
    const izler = JSON.stringify(server.app.store.all("SELECT * FROM audit_events WHERE type LIKE 'staff.%'"));
    assert.ok(izler.includes(ids.personel) && !/Gizli Çalışan|111 22 33/.test(izler), izler);
    assert.deepEqual((await nerede("Gizli Çalışan")).map(item => item.state), ["none"]);
  });

  it("toplu silme: 4 belge seçilir, 1'i reddedilir → tek satır '3 belge birlikte', açılınca 3 belge; cümle '3 belgeyle birlikte'; ret Hata Kaydı'nda", async () => {
    const belgeler = [await fatura(ids.cari, 101), await fatura(ids.cari, 102), await fatura(ids.cari, 103), await fatura(ids.cari, 104)];
    const { silen: iade } = { silen: await must("iade", admin.post(`${W}/invoices`, { kind: "sale_return", originalId: belgeler[3].id, accountId: ids.cari, issueDate: "2026-12-22", pricesIncludeVat: true, lines: [{ originLineId: server.app.store.get("SELECT id FROM invoice_lines WHERE invoice_id = ?", belgeler[3].id).id, name: "Uydurma Kalem", qty: 1, unitPrice: 104, vatRate: 0 }], payment: { rest: "open" }, force: true, similarOk: true })) };
    assert.ok(iade.id);
    const sonuc = await must("toplu sil", admin.post(`${W}/invoices/bulk-delete`, { ids: belgeler.map(b => b.id), reason: "Deneme", force: true }, from));
    assert.deepEqual([sonuc.deleted, sonuc.failed], [3, 1]);
    const sayfa = await page("type=silmeler&q=Deneme");
    assert.equal(sayfa.total, 1, JSON.stringify(sayfa.rows.map(row => row.detail)));
    const satir = sayfa.rows[0];
    assert.equal(satir.label, "Faturaları birlikte sildi");
    assert.match(satir.detail, /^3 belge birlikte silindi · 4 belge seçilmişti · Neden: Deneme · IP 192\.168\.1\.20 · toplam ₺306,00$/);
    const liste = await must("belgeler", admin.get(`/api/admin/audit/batch/${satir.batch.id}`));
    assert.deepEqual(liste.map(item => item.payload.number).sort(), belgeler.slice(0, 3).map(b => b.number).sort());
    assert.ok(liste.every(item => /Işıl Çiçekçilik · ₺10[123],00/.test(item.detail)), JSON.stringify(liste.map(item => item.detail)));
    // Gruptan yalnız bir belge aranınca da satır bulunur, sayı gruptan okunur.
    assert.deepEqual((await page(`type=silmeler&q=${belgeler[0].number}`)).rows.map(row => row.batch.count), [3]);
    const [cumle] = await nerede(belgeler[1].number);
    assert.ok(cumle.text.endsWith(`tarafından ${PC} adresli bilgisayardan, 3 belgeyle birlikte silindi.`), cumle.text);
    const ret = server.app.store.all("SELECT kind, status, count, entity_id AS id, message FROM error_log WHERE entity_id = ?", belgeler[3].id);
    assert.deepEqual(ret.map(row => [row.kind, row.status, row.count]), [["refused", 409, 1]]);
    assert.match(ret[0].message, /iade faturası var/);
    // Bütün geçmişte belge başına tek 'silme' satırı; silmenin parçası olan iptal izi ayrı satır olmaz.
    assert.equal((await page(`q=${belgeler[0].number}&type=fatura`)).rows.filter(row => row.deletion).length, 1);
  });

  it("aynı anda iki kişi toplu siler: iki ayrı satır, her biri kendi kişisi ve sayısıyla", async () => {
    const a = [await fatura(ids.cari, 201), await fatura(ids.cari, 202)];
    const b = [await fatura(ids.cari, 211), await fatura(ids.cari, 212), await fatura(ids.cari, 213)];
    await Promise.all([must("a", admin.post(`${W}/invoices/bulk-delete`, { ids: a.map(x => x.id), reason: "İkikişi", force: true })), must("b", personel.post(`${W}/invoices/bulk-delete`, { ids: b.map(x => x.id), reason: "İkikişi", force: true }))]);
    const rows = (await page("type=silmeler&q=%C4%B0kiki%C5%9Fi")).rows;
    assert.deepEqual(rows.map(row => `${row.actorName} ${row.batch.count}`).sort(), [`${server.app.store.get("SELECT display_name AS ad FROM users WHERE username = 'admin'").ad} 2`, "Zeynep Ak 3"].sort());
  });

  it("'Yine de Sil' ile yinelenen toplu istek ilk grubun kimliğini taşır; uydurma kimlik yeni grup açar", async () => {
    const x = [await fatura(ids.cari, 221), await fatura(ids.cari, 222), await fatura(ids.cari, 223)];
    const ilk = await must("ilk", admin.post(`${W}/invoices/bulk-delete`, { ids: x.slice(0, 2).map(b => b.id), force: true, reason: "Bölünen" }));
    await must("ikinci", admin.post(`${W}/invoices/bulk-delete`, { ids: [x[2].id], force: true, reason: "Bölünen", batch: ilk.batch }));
    assert.deepEqual((await page("type=silmeler&q=b%C3%B6l%C3%BCnen")).rows.map(row => row.batch.count), [3]);
    const y = [await fatura(ids.cari, 231), await fatura(ids.cari, 232)];
    const sahte = await must("sahte", admin.post(`${W}/invoices/bulk-delete`, { ids: y.map(b => b.id), force: true, batch: { id: "<b>", size: 5 } }));
    assert.match(sahte.batch.id, /^batch-[0-9a-f-]{36}$/);
  });

  it("silinmemiş kayda 'silinmiş' denmez: taslak, kayıtlı, iptal edilmiş ve izi olmayan ayrı söylenir", async () => {
    const taslak = await fatura(ids.cari, 444.44, { status: "draft" });
    assert.ok(taslak.id);
    assert.deepEqual((await nerede("444,44")).map(item => [item.state, /silinmedi; kaydedilmemiş taslak olarak duruyor/.test(item.text)]), [["draft", true]]);
    const kayitli = await fatura(ids.cari, 555.55);
    assert.match((await nerede(kayitli.number))[0].text, /silinmedi; 20\.12\.2026 tarihiyle kayıtlı\.$/);
    const yok = await nerede("SAT2031000009999");
    assert.equal(yok[0].state, "none");
    assert.ok(!/silinmiş/.test(yok[0].text) && /başka şirkette ya da bir arşiv yılında/.test(yok[0].text), yok[0].text);
  });

  it("silinip geri yüklenen fatura: silme cümlesinin ardından kimin geri yüklediği", async () => {
    const f = await fatura(ids.cari, 610);
    await must("sil", admin.del(`${W}/invoices/${f.id}`, from));
    const oge = (await must("silinenler", admin.get("/api/admin/trash"))).find(item => item.ref === f.id);
    await must("geri yükle", admin.post("/api/admin/trash/restore", { id: oge.id }));
    const metinler = (await nerede(f.number)).map(item => item.text);
    assert.match(metinler[0], /silindi\. 26\.12\.2026 14\.32'de .* tarafından Silinenler'den geri yüklendi\.$/);
    // v2.0.17 değişmez: etkisiz, İptal Edildi olarak döner.
    assert.equal(server.app.store.get("SELECT status FROM invoices WHERE id = ?", f.id).status, "cancelled");
  });

  it("silinmiş kullanıcının silmesi adıyla okunur; kişi süzgecinde durur", async () => {
    const f = await fatura(ids.cari, 620);
    await must("sil", personel.del(`${W}/invoices/${f.id}`));
    const user = server.app.store.get("SELECT id FROM users WHERE username = 'zeynep'").id;
    await must("kullanıcı sil", admin.del(`/api/admin/users/${user}`));
    assert.match((await nerede(f.number))[0].text, / Zeynep Ak tarafından sunucu bilgisayarından silindi\.$/);
    assert.ok((await must("kişiler", admin.get("/api/admin/audit/people"))).some(item => item.id === user && item.name === "Zeynep Ak"));
    const rows = (await page(`actor=${user}&type=silmeler`)).rows;
    assert.ok(rows.length >= 2 && rows.every(row => row.actorName === "Zeynep Ak"));
  });

  it("eski sürümün izi (bilgisayarsız, adsız): boş parça yazılmaz, cari adı ve numara kayıttan / Silinenler'den bulunur", async () => {
    const f = await fatura(ids.cari, 630);
    await must("sil", admin.del(`${W}/invoices/${f.id}`));
    const store = server.app.store;
    // 2.5.6'nın yazdığı biçim (gerçek v2.5.6 yükü: number, kind, accountId, payable, wasStatus, reason).
    store.run("UPDATE audit_events SET payload_json = ? WHERE entity_id = ? AND type = 'invoice.deleted'", JSON.stringify({ number: f.number, kind: "sale", accountId: ids.cari, payable: 630, wasStatus: "issued", reason: "" }), f.id);
    const [yanit] = await nerede(f.number);
    assert.match(yanit.text, new RegExp(`^${f.number} \\(Işıl Çiçekçilik, ₺630,00\\) ${GUN.replace(/\./g, "\\.")} 14\\.32'de \\S.* tarafından silindi\\.$`));
    const satir = (await page(`type=silmeler&q=${f.number}`)).rows[0];
    assert.equal(satir.detail, `${f.number} · Işıl Çiçekçilik · ₺630,00 · 20.12.2026`);
    // Yalnız türü ve kimliği kalan iz: numara ve ad Silinenler'den.
    store.run("UPDATE audit_events SET payload_json = '{}' WHERE entity_id = ? AND type = 'invoice.deleted'", f.id);
    assert.equal((await page(`type=silmeler&q=${encodeURIComponent("Fatura " + f.number)}`)).rows[0]?.detail, `${f.number} · Işıl Çiçekçilik · ₺630,00 · 20.12.2026`);
  });

  it("süzgeç ve sayfalama: tür, tarih, kişi, metin birlikte; sayfalar örtüşmez, toplam bütün satırlar", async () => {
    const store = server.app.store;
    const ekle = store.db.prepare("INSERT INTO audit_events (id, type, entity_id, actor_id, actor_name, payload_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)");
    for (let k = 0; k < 130; k += 1) ekle.run(`event-sayfa-${k}`, k % 2 ? "cheque.deleted" : "stock.item.created", `sayfa-${k}`, "user-sayfa", "Sayfa Deneme", JSON.stringify({ name: `Sayfalı Ürün ${k}`, serialNo: `S${k}` }), new Date(2026, 5, 1 + (k % 30), 12, 0, k % 60).toISOString());
    const bir = await page("actor=user-sayfa&size=50");
    const uc = (await must("3", admin.get("/api/admin/audit?page=3&actor=user-sayfa&size=50")));
    assert.deepEqual([bir.total, bir.pages, bir.rows.length, uc.page, uc.rows.length], [130, 3, 50, 3, 30]);
    assert.ok(!bir.rows.some(row => uc.rows.some(other => other.id === row.id)));
    assert.equal((await page("actor=user-sayfa&type=cek")).total, 65);
    assert.equal((await page("actor=user-sayfa&from=2026-06-03&to=2026-06-03")).total, 5);
    assert.equal((await page(`q=${encodeURIComponent("sayfali urun 12")}`)).total, 12); // 12, 112 ve 120–129
    assert.equal((await must("sınır", admin.get("/api/admin/audit?page=99&actor=user-sayfa"))).page, 3);
    assert.equal((await page("type=constructor")).total, 0);
    assert.equal((await must("eski biçim", admin.get("/api/admin/audit?limit=5"))).length, 5);
  });

  it("Excel: süzgeçteki bütün satırlar, Türkçe ad ve ayrıntıyla; indirme de geçmişe yazılır", async () => {
    const dosya = await admin.raw("GET", "/api/admin/audit/export.xlsx?type=silmeler");
    assert.equal(dosya.status, 200);
    assert.match(dosya.headers.get("content-type"), /spreadsheetml/);
    const { unzipSync } = await import("./fixtures/xlsx-oku.mjs");
    const xml = unzipSync(dosya.buffer);
    assert.ok(xml.includes("Faturayı sildi") && !xml.includes("invoice.deleted"));
    assert.equal((await page("type=rapor")).rows[0].label, "Değişiklik Geçmişi'ni Excel'e aktardı");
  });

  it("yetkisiz kullanıcı hiçbir geçmiş ucunu okuyamaz; Destek Dosyası ve Hata Kaydı yalnız yöneticide", async () => {
    const staff = await createUser(server, admin, { username: "stajyer", role: "personel" });
    const uzman = await createUser(server, admin, { username: "uzman", role: "avukat" });
    for (const url of ["?page=1", "/people", "/batch/batch-x", "/where?q=a", "/export.xlsx", "/errors", "/support.xlsx"]) assert.equal((await staff.get(`/api/admin/audit${url}`)).status, 403, url);
    assert.equal((await uzman.get("/api/admin/audit?page=1")).status, 200);
    for (const url of ["/errors", "/support.xlsx"]) assert.equal((await uzman.get(`/api/admin/audit${url}`)).status, 403, url);
  });

  it("Şirket Verisini Sıfırla: geçmiş ve Hata Kaydı birlikte silinir; sıfırlamanın kendi izi kim / nereden ile kalır", async () => {
    assert.ok(server.app.store.get("SELECT COUNT(*) AS n FROM error_log").n > 0);
    await must("sıfırla", admin.post("/api/companies/sirket-001/reset", { mode: "movements", confirm: "001", password: ADMIN_PASSWORD }, from));
    assert.equal(server.app.store.get("SELECT COUNT(*) AS n FROM error_log").n, 0);
    const rows = (await page("type=silmeler")).rows;
    assert.ok(rows.length >= 1 && rows.every(row => row.type === "company.reset"), JSON.stringify(rows.map(row => row.type)));
    assert.match(rows[0].detail, /IP 192\.168\.1\.20/);
  });
});
