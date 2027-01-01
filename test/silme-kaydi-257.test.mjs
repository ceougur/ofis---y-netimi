// 2.5.7 K1 — Silme kaydı okunur: kabul cümlesi KAPSAM'daki her tür için, toplu silme tek satır, süzgeç ve sayfalama SQL'de, "kaydım nerede" yanıtı ("silinmiş" yalnız izi varsa).
// ESKİ KODDA (v2.5.6) KIRMIZI: /api/admin/audit yalnız dizi döner (rows yok), /audit/where, /audit/batch, /audit/people yok (404); silme izinde bilgisayar ve birlikte silinen sayısı yok.
// DERS 59 — HANGİ YANLIŞ KOD GEÇERDİ? Sayıyı seçimden okuyan kod: 4 belge seçilip 1'i reddedilir, 3 beklenir. Kişiyi son kullanıcıdan okuyan kod: iki kişi ve silinmiş kullanıcı.
// Toplu grubu zamandan kuran kod: iki kişi aynı dakikada ayrı toplu siler. Sayfayı bellekten bölen kod: 60 kayıtta 1. ve 2. sayfa + toplam.
// Düzeltme turu (bağımsız göz, K1 ilk hâli 26cc7bea3'te KIRMIZI): "sonradan silinen her faturanın iptalini gizleyen" kod: ayrıca yapılmış iptal listede kalır; geri yüklemeyi yalnız ada bakarak
// eşleyen: iki sekmede aynı adlı sütun; sınırı iptallerle dolduran: 1 silme + 6 iptal; yetkiye bakmayan: yalnız geçmişi gören rol.
// Düzeltme 1 (3d3e95e4e'de KIRMIZI): satırı SQL'den tümden eleyen: peşin tutarıyla arama boş döner; satırı hep yazan: fatura numarasıyla arama 4 yanıt verir.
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

  it("toplu silme: 4 belge seçilir, 1'i reddedilir → tek satır, açılınca 3 belge; her yerde 'aynı seferde toplam 3 belge silindi'; ret Hata Kaydı'nda", async () => {
    const belgeler = [await fatura(ids.cari, 101), await fatura(ids.cari, 102), await fatura(ids.cari, 103), await fatura(ids.cari, 104)];
    const { silen: iade } = { silen: await must("iade", admin.post(`${W}/invoices`, { kind: "sale_return", originalId: belgeler[3].id, accountId: ids.cari, issueDate: "2026-12-22", pricesIncludeVat: true, lines: [{ originLineId: server.app.store.get("SELECT id FROM invoice_lines WHERE invoice_id = ?", belgeler[3].id).id, name: "Uydurma Kalem", qty: 1, unitPrice: 104, vatRate: 0 }], payment: { rest: "open" }, force: true, similarOk: true })) };
    assert.ok(iade.id);
    const sonuc = await must("toplu sil", admin.post(`${W}/invoices/bulk-delete`, { ids: belgeler.map(b => b.id), reason: "Deneme", force: true }, from));
    assert.deepEqual([sonuc.deleted, sonuc.failed], [3, 1]);
    const sayfa = await page("type=silmeler&q=Deneme");
    assert.equal(sayfa.total, 1, JSON.stringify(sayfa.rows.map(row => row.detail)));
    const satir = sayfa.rows[0];
    assert.equal(satir.label, "Faturaları birlikte sildi");
    assert.match(satir.detail, /^Aynı seferde toplam 3 belge silindi · 4 belge seçilmişti · Neden: Deneme · IP 192\.168\.1\.20 · toplam ₺306,00$/);
    const liste = await must("belgeler", admin.get(`/api/admin/audit/batch/${satir.batch.id}`));
    assert.deepEqual(liste.map(item => item.payload.number).sort(), belgeler.slice(0, 3).map(b => b.number).sort());
    assert.ok(liste.every(item => /Işıl Çiçekçilik · ₺10[123],00/.test(item.detail)), JSON.stringify(liste.map(item => item.detail)));
    // Gruptan yalnız bir belge aranınca da satır bulunur, sayı gruptan okunur.
    assert.deepEqual((await page(`type=silmeler&q=${belgeler[0].number}`)).rows.map(row => row.batch.count), [3]);
    const [cumle] = await nerede(belgeler[1].number);
    assert.ok(cumle.text.endsWith(`tarafından ${PC} adresli bilgisayardan silindi; aynı seferde toplam 3 belge silindi.`), cumle.text);
    // Dosyalarda belge başına satır vardır; sayı süzgeçten (burada tek belge) değil işlemin bütününden.
    const { unzipSync } = await import("./fixtures/xlsx-oku.mjs");
    const excel = unzipSync((await admin.raw("GET", `/api/admin/audit/export.xlsx?type=silmeler&q=${belgeler[0].number}`)).buffer);
    assert.equal(excel.split("Aynı seferde toplam 3 belge silindi").length - 1, 1);
    const destek = unzipSync((await admin.raw("GET", "/api/admin/audit/support.xlsx")).buffer);
    assert.equal(destek.split("Aynı seferde toplam 3 belge silindi").length - 1, 3);
    assert.ok(![satir.detail, cumle.text, excel, destek].some(text => /belgeyle birlikte|belge birlikte/.test(text)));
    // Geri yüklenen yalnız bu belgedir; cümle öbürlerini de sayınca hangisi olduğu yazılır.
    const oge = (await must("silinenler", admin.get("/api/admin/trash"))).find(item => item.ref === belgeler[2].id);
    await must("geri yükle", admin.post("/api/admin/trash/restore", { id: oge.id }));
    assert.match((await nerede(belgeler[2].number))[0].text, /aynı seferde toplam 3 belge silindi\. Bu belge 26\.12\.2026 14\.32'de .* tarafından Silinenler'den geri yüklendi\.$/);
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
    // 2.5.8 (S-258-31 = A): BEKLENTİ BİLEREK DEĞİŞTİ — silinen kaydedilmiş belge bütün etkileriyle döner.
    assert.equal(server.app.store.get("SELECT status FROM invoices WHERE id = ?", f.id).status, "issued");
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

  it("eski sürümün (2.5.6) silmesi iki satır olmaz; kullanıcının ayrıca yaptığı iptal kaybolmaz", async () => {
    const store = server.app.store;
    const b = [await fatura(ids.cari, 641), await fatura(ids.cari, 642), await fatura(ids.cari, 643)];
    const ayri = await fatura(ids.cari, 644);
    await must("toplu sil", admin.post(`${W}/invoices/bulk-delete`, { ids: b.map(x => x.id), force: true }));
    await must("iptal", admin.post(`${W}/invoices/${ayri.id}/cancel`, { reason: "" }));
    store.run("UPDATE invoices SET cancel_date = '' WHERE id = ?", ayri.id); // 2.5.4 ve öncesinde iptal edilmiş belge silinebiliyordu (S-255-3)
    await must("sonra sil", admin.del(`${W}/invoices/${ayri.id}`));
    // 2.5.6'nın yazdığı yükler (withDelete, bilgisayar, cari adı ve toplu kimliği yok).
    for (const x of [...b, ayri]) {
      const { payable, number } = JSON.parse(store.get("SELECT payload_json AS p FROM audit_events WHERE entity_id = ? AND type = 'invoice.deleted'", x.id).p);
      store.run("UPDATE audit_events SET payload_json = ? WHERE entity_id = ? AND type = 'invoice.cancelled'", JSON.stringify({ number, kind: "sale", payable, reason: x === ayri ? "" : "Silindi" }), x.id);
      store.run("UPDATE audit_events SET payload_json = ? WHERE entity_id = ? AND type = 'invoice.deleted'", JSON.stringify({ number, kind: "sale", accountId: ids.cari, payable, wasStatus: "cancelled", reason: "" }), x.id);
    }
    for (const x of b) {
      assert.deepEqual((await page(`type=silmeler&q=${x.number}`)).rows.map(row => row.type), ["invoice.deleted"]);
      const metinler = (await nerede(x.number)).map(item => item.text);
      assert.ok(metinler.length === 1 && / silindi\.$/.test(metinler[0]), metinler.join("\n"));
    }
    assert.deepEqual((await page(`type=silmeler&q=${ayri.number}`)).rows.map(row => row.type), ["invoice.deleted", "invoice.cancelled"]);
  });

  it("toplu silinenler 'iptal' aramasında iptal edilmiş görünmez; gerçek toplu iptal görünür", async () => {
    const b = [await fatura(ids.cari, 651), await fatura(ids.cari, 652)];
    const c = [await fatura(ids.cari, 653), await fatura(ids.cari, 654)];
    await must("toplu sil", admin.post(`${W}/invoices/bulk-delete`, { ids: b.map(x => x.id), reason: "Yanlışlık", force: true }));
    await must("toplu iptal", admin.post(`${W}/invoices/bulk-cancel`, { ids: c.map(x => x.id), reason: "Yanlışlık" }));
    const rows = (await page(`q=${encodeURIComponent("iptal yanlışlık")}`)).rows;
    assert.deepEqual(rows.map(row => [row.label, row.batch.count]), [["Faturaları birlikte iptal etti", 2]]);
    assert.ok(rows[0].detail.startsWith("Aynı seferde toplam 2 belge iptal edildi"), rows[0].detail);
    assert.match((await nerede(c[0].number))[0].text, /tarafından sunucu bilgisayarından iptal edildi; aynı seferde toplam 2 belge iptal edildi\. Bu belge silinmedi, Faturalar › İptal Edilenler sekmesinde duruyor\.$/);
  });

  it("silinip geri yüklenen tablo kaydı, sekme ve sütun: kimin geri yüklediği; öbür sekmedeki aynı adlı sütun sayılmaz", async () => {
    await must("sil", admin.post(`${W}/deleted`, { caseKey: "2026/2" }, from));
    assert.ok((await nerede("öbür kişi")).some(item => /^Tablo kaydı 2026\/2 .* silindi\.$/.test(item.text)));
    await must("geri al", admin.post(`${W}/deleted/restore`, { caseKey: "2026/2" }));
    assert.ok((await nerede("öbür kişi")).some(item => /^Tablo kaydı 2026\/2 .* silindi\. 26\.12\.2026 14\.32'de .* geri yüklendi\.$/.test(item.text)), JSON.stringify(await nerede("öbür kişi")));
    const { createAuditLog } = await import("../server/lib/audit-log.mjs");
    const store = server.app.store;
    const yaz = (id, type, yuk) => store.db.prepare("INSERT INTO audit_events (id, type, entity_id, actor_id, actor_name, payload_json, created_at) VALUES (?, ?, 'Ortaksütun', 'u', 'Bir', ?, '2026-12-26T10:00:00.000Z')").run(id, type, JSON.stringify(yuk));
    yaz("sutun-1", "source.column.hidden", { tab: "Bir", column: "Ortaksütun" });
    yaz("sutun-2", "source.column.hidden", { tab: "İki", column: "Ortaksütun" });
    yaz("sutun-3", "source.column.restored", { tab: "İki", column: "Ortaksütun" });
    const cevap = createAuditLog({ store }).whereIs("Ortaksütun").answers;
    assert.deepEqual(cevap.map(item => [item.eventId, /geri yüklendi/.test(item.text)]).sort(), [["sutun-1", false], ["sutun-2", true]]);
  });

  it("çok iptal silmeyi gizlemez; beşten çok silmede fazlası olduğu söylenir", async () => {
    const cari = (await must("cari", admin.post(`${W}/accounts`, { name: "Kalabalık Cari", type: "customer" }))).id;
    const silinen = await fatura(cari, 11);
    await must("sil", admin.del(`${W}/invoices/${silinen.id}`));
    for (let k = 0; k < 6; k += 1) await must("iptal", admin.post(`${W}/invoices/${(await fatura(cari, 20 + k)).id}/cancel`, { reason: "" }));
    const bir = await nerede("Kalabalık Cari");
    assert.deepEqual(bir.filter(item => item.state === "deleted").map(item => item.text.startsWith(silinen.number)), [true]);
    assert.ok(!bir.some(item => item.state === "more" && /silme/.test(item.text)));
    const cok = [];
    for (let k = 0; k < 6; k += 1) cok.push((await fatura(cari, 40 + k)).id);
    await must("toplu sil", admin.post(`${W}/invoices/bulk-delete`, { ids: cok, force: true }));
    const iki = await nerede("Kalabalık Cari");
    assert.equal(iki.filter(item => item.state === "deleted").length, 5);
    assert.ok(iki.some(item => item.state === "more" && /başka silme de var; hepsi aşağıdaki listede/.test(item.text)), JSON.stringify(iki));
  });

  it("duran kayda 'yok' denmez: tablo kaydı, belge, banka hesabı ve fişi, kullanıcı, taksit tahsilatı, stok hareketi", async () => {
    const belge = await admin.raw("POST", `${W}/cases/${encodeURIComponent("2026/2")}/documents?name=${encodeURIComponent("duranbelge.pdf")}`, { body: Buffer.from("%PDF-1.4\n%x\n%%EOF"), headers: { "content-type": "application/octet-stream", "x-hof-upload": "1" } });
    assert.equal(belge.status, 200);
    await must("fiş", admin.post(`${W}/bank/vouchers`, { type: "fee", accountId: ids.banka, amount: "47", feeType: "eft", tax: "none", date: "2026-12-24", description: "Duran masraf" }));
    await must("tahsilat", admin.post(`${W}/plans/${ids.kart}/entries`, { kind: "in", amount: "129", date: "2026-12-22" }));
    const urun = await must("ürün", admin.post(`${W}/stock`, { name: "Duran Pul", unit: "adet" }));
    await must("giriş", admin.post(`${W}/stock/${urun.id}/moves`, { kind: "in", qty: "3", unitPrice: "31", date: "2026-12-20", pay: "none" }));
    for (const [ara, beklenen] of [
      ["2026/2", /^Tablo kaydı 2026\/2 · Öbür Kişi silinmedi; tabloda duruyor\.$/], ["duranbelge", /^Belge duranbelge\.pdf.* silinmedi; kayıtlı\.$/], ["ana hesap", /^Banka hesabı Örnek Banka · Ana Hesap silinmedi; kayıtlı\.$/],
      ["duran masraf", /^Banka işlemi BNK-2026-\d{6} Duran masraf \(₺47,00, 24\.12\.2026\) silinmedi; kayıtlı\.$/], ["admin", /^Kullanıcı .* silinmedi; kayıtlı\.$/], ["129", /^Taksit tahsilatı \(Kart İki, ₺129,00, 22\.12\.2026\) silinmedi; kayıtlı\.$/], ["93", /^Stok hareketi \(Duran Pul, ₺93,00, 20\.12\.2026\) silinmedi; kayıtlı\.$/],
    ]) {
      const cevap = await nerede(ara);
      assert.ok(cevap.some(item => item.state === "live" && beklenen.test(item.text)), `${ara}: ${JSON.stringify(cevap)}`);
    }
    // Personel kartı adla aranmaz (KVKK); "hiç kaydedilmemiş" denip bırakılmaz.
    assert.match((await nerede("Duran Personel"))[0].text, /Personel kartı.* burada aranmaz; kendi ekranından bakın\.$/);
    // Silinen sekmedeki satır duruyor ama görünmez.
    await must("sekme", admin.post(`${W}/tabs/hide`, { tab: "Aktif" }));
    assert.match((await nerede("öbür kişi")).find(item => item.state === "hidden").text, /silinmedi; bulunduğu Aktif sekmesi silinmiş, Silinenler'den geri yüklenir\.$/);
    await must("sekme geri", admin.post(`${W}/tabs/unhide`, { tab: "Aktif", original: "Aktif" }));
  });

  // ANA TUR 5 (bağımsız göz; d3c55a5e9'da KIRMIZI). Hangi yanlış kod geçerdi? Silinen kartın satırını tümden eleyen: "bulunamadı … hiç kaydedilmemiştir" der. Kartın silinişini her taksit
  // için yazan: 5 kez aynı cümle. Kart geri yüklenince de "silindi" diyen: son adım.
  it("silinen taksit kartının tahsilatına ve taksitine 'kayıtlı' denmez: kartın silinişi bir kez söylenir; kart geri yüklenince yine kayıtlıdır", async () => {
    const kart = await must("kart", admin.post(`${W}/plans`, { name: "Silinen Buzdolabı", total: "1.145", registeredOn: "2026-12-01", accountId: ids.cari }));
    for (const ay of ["01", "02", "03", "04", "05"]) await must("taksit", admin.post(`${W}/plans/${kart.id}/items`, { dueDate: `2027-${ay}-11`, amount: "229" }));
    await must("tahsilat", admin.post(`${W}/plans/${kart.id}/entries`, { kind: "in", amount: "217", date: "2026-12-23", method: "cash" }));
    assert.match((await nerede("217"))[0].text, /^Taksit tahsilatı \(Silinen Buzdolabı, ₺217,00, 23\.12\.2026\) silinmedi; kayıtlı\.$/);
    await must("kartı sil", admin.del(`${W}/plans/${kart.id}`));
    const silindi = /kartıyla birlikte silindi: Taksit kartı Silinen Buzdolabı \(₺1\.145,00\) 26\.12\.2026 14\.32'de \S.* tarafından .*silindi\.$/;
    for (const [ara, bas] of [["217", /^Taksit tahsilatı \(Silinen Buzdolabı, ₺217,00, 23\.12\.2026\) /], ["229", /^Taksit \(Silinen Buzdolabı, ₺229,00, 11\.05\.2027\) /], ["11.03.2027", /^Taksit \(Silinen Buzdolabı, ₺229,00, 11\.03\.2027\) /]]) {
      const cevap = await nerede(ara);
      assert.deepEqual(cevap.map(item => item.state), ["deleted"], `${ara}: ${JSON.stringify(cevap)}`);
      assert.match(cevap[0].text, bas);
      assert.match(cevap[0].text, silindi);
    }
    // Kartın kendisi zaten silme izinden söylendiyse satırları yinelenmez.
    assert.equal((await nerede("Silinen Buzdolabı")).filter(item => item.state === "deleted").length, 1);
    server.app.store.run("UPDATE plans SET deleted_at = NULL, deleted_by = NULL WHERE id = ?", kart.id);
    assert.equal((await nerede("217"))[0].state, "live");
  });

  it("sayı ve sözcük programın iç kimliklerinde ve alan adlarında aranmaz; değerlerde aranır", async () => {
    server.app.store.db.prepare("INSERT INTO audit_events (id, type, entity_id, actor_id, actor_name, payload_json, created_at) VALUES ('kimlik-1', 'cash.entry.deleted', 'cash-x', 'u', 'Bir', ?, '2026-12-26T09:00:00.000Z')")
      .run(JSON.stringify({ accountId: "account-98765432-1abc-4def-8abc-1234567890ab", eventId: "ev-0my7f35ek0133-c8a8bd02-e365-49f9", description: "Kimlikli \"satır\"", amount: 58 }));
    for (const ara of ["98765432", "4def", "accountId", "0133", "8bd02"]) assert.equal((await nerede(ara))[0].state, "none", ara);
    for (const ara of ['kimlikli "satır"', "58"]) assert.ok((await nerede(ara)).some(item => item.eventId === "kimlik-1"), ara);
    server.app.store.run("DELETE FROM audit_events WHERE id = 'kimlik-1'");
  });

  it("ürünü silinmiş stok hareketi: hareket duruyor, ürünün silindiği söylenir", async () => {
    const urun = await must("ürün", admin.post(`${W}/stock`, { name: "Silinen Dübel", unit: "adet" }));
    await must("giriş", admin.post(`${W}/stock/${urun.id}/moves`, { kind: "in", qty: "7", unitPrice: "19", date: "2026-12-19", pay: "none" }));
    await must("ürünü sil", admin.del(`${W}/stock/${urun.id}`));
    assert.match((await nerede("133"))[0].text, /^Stok hareketi \(Silinen Dübel, ₺133,00, 19\.12\.2026\) silinmedi; kayıtlı, ürünü silinmiş\.$/);
  });

  it("programda 'Yeni Kayıt' ile eklenen tablo kaydı bulunur; silinince ve sekmesi silinince de doğru söylenir", async () => {
    await must("kayıt", admin.post(`${W}/records`, { caseKey: "2026/900", values: { "Dosya No": "2026/900", "Ad Soyad": "Nurten Kaya", Tutar: "500" }, sheet: "Aktif" }));
    for (const ara of ["Nurten Kaya", "2026/900"]) assert.match((await nerede(ara))[0].text, /^Tablo kaydı 2026\/900 · Nurten Kaya silinmedi; tabloda duruyor\.$/, ara);
    await must("sekme", admin.post(`${W}/tabs/hide`, { tab: "Aktif" }));
    assert.equal((await nerede("Nurten Kaya"))[0].state, "hidden");
    await must("sekme geri", admin.post(`${W}/tabs/unhide`, { tab: "Aktif", original: "Aktif" }));
    await must("sil", admin.post(`${W}/deleted`, { caseKey: "2026/900" }));
    const cevap = await nerede("Nurten Kaya");
    assert.deepEqual(cevap.map(item => item.state), ["deleted"], JSON.stringify(cevap));
    await must("geri al", admin.post(`${W}/deleted/restore`, { caseKey: "2026/900" }));
  });

  it("2.5.6'nın adsız tablo silme izi: kişinin adıyla bulunur, ad satırdan okunur (dosyadan gelen ve programda eklenen)", async () => {
    const store = server.app.store;
    for (const [key, ad] of [["2026/2", "Öbür Kişi"], ["2026/900", "Nurten Kaya"]]) {
      const { id } = await must("sil", admin.post(`${W}/deleted`, { caseKey: key }));
      const { sourceName } = JSON.parse(store.get("SELECT payload_json AS p FROM audit_events WHERE entity_id = ? AND type = 'source.row.deleted' ORDER BY rowid DESC LIMIT 1", id).p);
      // Gerçek v2.5.6 yükü: yalnız sourceName ve caseKey.
      store.run("UPDATE audit_events SET payload_json = ? WHERE entity_id = ? AND type = 'source.row.deleted'", JSON.stringify({ sourceName, caseKey: key }), id);
      const cevap = await nerede(ad);
      assert.ok(cevap.some(item => item.state === "deleted" && item.text.startsWith(`Tablo kaydı ${key} · ${ad} 26.12.2026 14.32'de `)), `${ad}: ${JSON.stringify(cevap)}`);
      assert.equal((await page(`type=silmeler&q=${encodeURIComponent(ad)}`)).rows[0]?.detail, `${key} · ${ad}`);
      await must("geri al", admin.post(`${W}/deleted/restore`, { caseKey: key }));
    }
  });

  it("planlı banka işlemi: dururken 'kayıtlı', silinince adıyla ve tutarıyla bulunur", async () => {
    const plan = await must("plan", admin.post(`${W}/bank/plans`, { type: "other_out", accountId: ids.banka, amount: "4.321", plannedDate: "2027-01-10", description: "Dükkan kirası", repeat: "monthly" }));
    for (const ara of ["dükkan kirası", "4.321", "10.01.2027"]) assert.match((await nerede(ara))[0].text, /^Planlı banka işlemi Dükkan kirası \(₺4\.321,00, 10\.01\.2027\) silinmedi; kayıtlı\.$/, ara);
    await must("sil", admin.del(`${W}/bank/plans/${plan.id}`));
    for (const ara of ["dükkan kirası", "4.321"]) assert.match((await nerede(ara))[0].text, /^Planlı banka işlemi Dükkan kirası \(₺4\.321,00\) 26\.12\.2026 14\.32'de .* silindi\.$/, ara);
  });

  it("İşlem Geçmişi raporu ekranla aynı satırları yazar: kayıtlı faturanın silinmesi tek satır", async () => {
    const f = await fatura(ids.cari, 641);
    await must("sil", admin.del(`${W}/invoices/${f.id}`));
    const rapor = await must("rapor", admin.get(`${W}/report-center/islem-gecmisi?from=2026-12-26&to=2026-12-26`));
    const satirlar = rapor.rows.filter(row => row.some(cell => String(cell).includes(f.number)));
    const ekran = (await page(`q=${f.number}`)).rows;
    assert.deepEqual(satirlar.map(row => row[2]).sort(), ekran.map(row => row.label).sort());
    assert.equal(satirlar.filter(row => /iptal/i.test(row[2])).length, 0, JSON.stringify(satirlar));
  });

  it("iki şirket: 002'nin sıfırlanması ve geri yüklenmesi 001'de söylenmez, 002'de söylenir; geçmiş satırında hangi şirket olduğu yazar", async () => {
    const yeni = await must("002", admin.post("/api/companies", { name: "İkinci Şirket" }));
    const co = yeni.company?.id || yeni.id;
    const sec = id => must("seç", admin.post("/api/companies/select", { id }));
    await must("yedek", admin.post("/api/admin/backups", { company: co }));
    const yedek = (await must("yedekler", admin.get("/api/admin/backups"))).find(item => item.companyId === co || item.code === "002" || /-002-/.test(item.name));
    assert.ok(yedek, "002'nin yedeği");
    await must("geri yükle", admin.post("/api/admin/backups/restore", { name: yedek.name, company: co, target: co, confirm: "002", password: ADMIN_PASSWORD }));
    const bulunmaz = async () => (await nerede("Hiç Olmayan Kayıt"))[0].text;
    assert.doesNotMatch(await bulunmaz(), /geri yüklendi|sıfırlandı/);
    await sec(co);
    assert.match(await bulunmaz(), /Şirket verisi 26\.12\.2026 14\.32'de \S.* tarafından yedekten geri yüklendi;/);
    await sec("sirket-001");
    await must("sıfırla", admin.post(`/api/companies/${co}/reset`, { mode: "all", confirm: "002", password: ADMIN_PASSWORD }));
    assert.doesNotMatch(await bulunmaz(), /sıfırlandı/);
    assert.match((await page("type=silmeler")).rows.find(row => row.type === "company.reset").detail, /^002 şirketi · Tümünü Sıfırla/);
    await sec(co);
    assert.match(await bulunmaz(), /tarafından sıfırlandı;/);
    assert.doesNotMatch((await page("type=silmeler")).rows.find(row => row.type === "company.reset").detail, /şirketi/);
    await sec("sirket-001");
  });

  it("faturada cari kimliği aranmaz: kimlikten bir parça faturayı getirmez, carinin adı getirir", async () => {
    const cari = (await must("cari", admin.post(`${W}/accounts`, { name: "Kimlikli Müşteri", type: "customer" }))).id;
    const f = await fatura(cari, 0, { lines: [{ name: "Uydurma Kalem", qty: 1, unitPrice: 8181.81, vatRate: 0 }] });
    const parca = cari.slice(0, 10);
    assert.ok(server.app.store.get("SELECT party_json AS metin FROM invoices WHERE number = ?", f.number).metin.includes(parca), "ön koşul: kimlik faturanın içinde yazılı");
    assert.deepEqual((await nerede(parca)).map(item => item.state), ["none"]);
    assert.ok((await nerede("Kimlikli")).some(item => item.text.startsWith(`${f.number} (Kimlikli Müşteri, `)));
  });

  it("belgenin satırı: belge aynı yanıttaysa ayrıca yazılmaz; yalnız satır bulunduysa hangi belgenin olduğu söylenir", async () => {
    const cari = (await must("cari", admin.post(`${W}/accounts`, { name: "Satırlı Müşteri", type: "customer" }))).id;
    const urun = await must("ürün", admin.post(`${W}/stock`, { name: "Satırlı Ürün", unit: "adet" }));
    await must("giriş", admin.post(`${W}/stock/${urun.id}/moves`, { kind: "in", qty: "50", unitPrice: "1", date: "2026-12-01", pay: "none" }));
    const kalem = tutar => [{ itemId: urun.id, name: "Satırlı Ürün", qty: 1, unitPrice: tutar, vatRate: 0 }];
    const pesin = await fatura(cari, 0, { lines: kalem(7171.71), payment: { cash: [{ amount: 1313.13, method: "cash" }, { amount: 1414.14, method: "bank", bankAccountId: ids.banka }], cheques: [{ instrument: "cheque", amount: 1515.15, dueDate: "2027-02-10", serialNo: "SR-55", bank: "Örnek Banka" }], rest: "open" } });
    const taksitli = await fatura(cari, 0, { lines: [{ name: "Uydurma Kalem", qty: 1, unitPrice: 6464.64, vatRate: 0 }], payment: { cash: [], cheques: [], rest: "installments", installments: { count: 4, firstDue: "2027-01-20", everyMonths: 1 } } });
    const store = server.app.store;
    assert.equal(store.get("SELECT COUNT(*) AS n FROM account_entries WHERE account_id = ?", cari).n, 5, "satırlar gerçekten var");
    const metin = async q => (await nerede(q)).map(item => item.text);
    const yalniz = async (q, sayi) => { const texts = await metin(q); assert.equal(texts.length, sayi, `${q}: ${texts.join(" | ")}`); return texts; };
    // Numara, tutar: cari, stok, Kasa / banka tahsilatı ve çekin cari satırı belgenin altında kalır.
    assert.match((await yalniz(pesin.number, 1))[0], new RegExp(`^${pesin.number} \\(.*silinmedi; 20\\.12\\.2026 tarihiyle kayıtlı\\.$`));
    await yalniz("7.171,71", 1);
    assert.match((await yalniz("1.515,15", 1))[0], /^Çek \/ senet SR-55 /);
    // Taksit kartı kendi kaydıdır, kalır; cari satırı yazılmaz.
    assert.deepEqual((await yalniz("6.464,64", 2)).map(text => text.split(" (")[0]), [taksitli.number, "Taksit kartı Satırlı Müşteri"]);
    // Yalnız satır: tutar belgeninkinden farklıdır, arama boş dönmez.
    for (const [q, bas, no] of [["1.313,13", "Cari hareketi (Satırlı Müşteri, ₺1.313,13, 20.12.2026)", pesin.number], ["1.414,14", "Cari hareketi (Satırlı Müşteri, ₺1.414,14, 20.12.2026)", pesin.number]]) assert.deepEqual(await yalniz(q, 1), [`${bas} silinmedi; kayıtlı. Satış Faturası ${no} belgesinin satırıdır.`]);
    const taksitler = await yalniz("1.616,16", 4);
    assert.ok(taksitler.every(text => text.startsWith("Taksit (Satırlı Müşteri, ₺1.616,16, ") && text.endsWith(` silinmedi; kayıtlı. Satış Faturası ${taksitli.number} belgesinin satırıdır.`)), taksitler.join(" | "));
    // Stoktan cariye satış: cari satırının üst kaydı stok hareketidir.
    await must("stok satışı", admin.post(`${W}/stock/${urun.id}/moves`, { kind: "out", qty: "1", unitPrice: "1717.17", date: "2026-12-21", pay: "account", accountId: cari }));
    assert.deepEqual(await yalniz("1.717,17", 1), ["Stok hareketi (Satırlı Ürün, ₺1.717,17, 21.12.2026) silinmedi; kayıtlı."]);
    assert.ok((await metin("21.12.2026 Satırlı")).concat(await metin("Satırlı Müşteri 1.717,17")).some(text => text.endsWith("Stok hareketi (Satırlı Ürün, ₺1.717,17, 21.12.2026) kaydının satırıdır.")));
    // Kullanıcının kendi tahsilatı bir belgenin satırı değildir: olduğu gibi yazılır; çok kayıtta elenenler onu gizlemez.
    for (let k = 0; k < 7; k += 1) await fatura(cari, 30 + k);
    await must("tahsilat", admin.post(`${W}/accounts/${cari}/entries`, { kind: "in", amount: "1.818,18", date: "2026-12-22", similarOk: true }));
    assert.deepEqual(await yalniz("1.818,18", 1), ["Cari hareketi (Satırlı Müşteri, ₺1.818,18, 22.12.2026) silinmedi; kayıtlı."]);
    assert.ok((await nerede("Satırlı Müşteri")).some(item => item.state === "more"), "sınırdan çok kayıt söylenir");
    // Belgeyi göremeyen kullanıcıya satırın belgesi söylenmez.
    const rol = await must("rol", admin.post("/api/admin/roles", { name: "Cari Denetçi", permissions: ["audit.view", "accounts.view"] }));
    const dar = await createUser(server, admin, { username: "caridenetci", name: "Cari Denetçi", role: rol.key || rol.id });
    assert.deepEqual((await must("dar", dar.get(`/api/admin/audit/where?q=${encodeURIComponent("1.313,13")}`))).answers.map(item => item.text), ["Cari hareketi (Satırlı Müşteri, ₺1.313,13, 20.12.2026) silinmedi; kayıtlı."]);
  });

  it("yetki: yalnız geçmişi gören rol, göremediği bölümün cari adını, tutarını ve duran kaydını okuyamaz", async () => {
    const rol = await must("rol", admin.post("/api/admin/roles", { name: "Denetçi", permissions: ["audit.view"] }));
    const denetci = await createUser(server, admin, { username: "denetci", name: "Denetçi Bir", role: rol.key || rol.id });
    const duran = await fatura(ids.cari, 9876.5);
    const eski = await fatura(ids.cari, 8765.4);
    await must("sil", admin.del(`${W}/invoices/${eski.id}`));
    // Adı ve tutarı izde olmayan eski kayıt: ad cariden / Silinenler'den okunur, bu kullanıcıya okunmaz.
    server.app.store.run("UPDATE audit_events SET payload_json = ? WHERE entity_id = ? AND type = 'invoice.deleted'", JSON.stringify({ number: eski.number, accountId: ids.cari }), eski.id);
    assert.equal((await denetci.get(`${W}/invoices`)).status, 403);
    const oku = async url => JSON.stringify((await must(url, denetci.get(url))));
    for (const q of [duran.number, "9.876,50", eski.number, "Çiçekçilik"]) {
      const metin = await oku(`/api/admin/audit/where?q=${encodeURIComponent(q)}`);
      assert.ok(!/9\.876,50|8\.765,40/.test(metin) && !/"live"/.test(metin), `${q}: ${metin}`);
      if (q === duran.number) assert.match(metin, /görme yetkiniz olmadığı için aranmayan: Fatura, Cari, Taksit/);
      if (q === eski.number) assert.ok(metin.includes(`${eski.number} 26.12.2026`) && !metin.includes("Çiçekçilik"), metin);
    }
    const satir = JSON.parse(await oku(`/api/admin/audit?page=1&type=silmeler&q=${eski.number}`)).rows[0];
    assert.equal(satir.detail, eski.number);
    // Cari adıyla arama da ada ulaşmanın yoludur: adı izde olmayan satır bulunmaz.
    assert.ok(!(await oku(`/api/admin/audit?page=1&type=silmeler&q=${encodeURIComponent("Çiçekçilik")}`)).includes(eski.number));
    assert.ok((await page(`type=silmeler&q=${encodeURIComponent("Çiçekçilik")}&size=200`)).rows.some(row => row.entityId === eski.id), "yönetici bulur");
    // Duran belgenin iptali izinden söylenir, belgeden okunmaz.
    await must("iptal", admin.post(`${W}/invoices/${duran.id}/cancel`, { reason: "" }));
    assert.match(await oku(`/api/admin/audit/where?q=${duran.number}`), /"cancelled".* iptal edildi; silinmedi/);
  });

  it("toplu silme satırına başkası eklenemez: kimlik yalnız aynı kişinin son bir saatteki silmesinden", async () => {
    const b = [];
    for (let k = 0; k < 6; k += 1) b.push((await fatura(ids.cari, 700 + k)).id);
    const muhasebe = await createUser(server, admin, { username: "selin", name: "Selin Ak", role: "muhasebe" });
    const { batch } = await must("yönetici", admin.post(`${W}/invoices/bulk-delete`, { ids: b.slice(0, 3), force: true, reason: "Kimlik" }));
    const sahte = await must("başkası", muhasebe.post(`${W}/invoices/bulk-delete`, { ids: [b[3]], force: true, reason: "Kimlik", batch }));
    assert.equal(sahte.batch, null);
    // Kendi kimliği ama başka işlemle (iptal) ya da bir saatten eski: yeni grup.
    const iptal = await must("iptal", admin.post(`${W}/invoices/bulk-cancel`, { ids: b.slice(4), reason: "", batch }));
    assert.notEqual(iptal.batch.id, batch.id);
    const satirlar = (await page("type=silmeler&q=Kimlik")).rows;
    assert.deepEqual(satirlar.map(row => [row.actorName, row.batch?.count || 1]).sort(), [["Selin Ak", 1], [satirlar.find(row => row.batch).actorName, 3]].sort());
    server.app.store.run("UPDATE audit_events SET created_at = ? WHERE instr(payload_json, ?) > 0", new Date("2026-12-26T13:30:00").toISOString(), batch.id); // yerel saat; şimdi 14.32
    const gec = await must("geç", admin.post(`${W}/invoices/bulk-delete`, { ids: b.slice(4), force: true, batch }));
    assert.notEqual(gec.batch.id, batch.id);
  });

  it("pencere açıkken seçili taslak kaydedildiyse adet sorulmadan silinmez: istek bütünüyle reddedilir, güncel liste döner", async () => {
    const t = [await fatura(ids.cari, 801, { status: "draft" }), await fatura(ids.cari, 802, { status: "draft" })];
    const idler = t.map(x => x.id);
    await must("kaydet", admin.post(`${W}/invoices/bulk-issue`, { ids: [idler[0]], force: true }));
    const say = () => server.app.store.get("SELECT COUNT(*) AS n FROM invoices WHERE id IN (?, ?)", ...idler).n;
    for (const typedCount of [0, 1, "3", ""]) {
      const ret = await admin.post(`${W}/invoices/bulk-delete`, { ids: idler, force: true, typedCount });
      assert.deepEqual([ret.status, ret.data.code, say()], [409, "bulk-count-required", 2], String(typedCount));
      assert.deepEqual(ret.data.documents.map(doc => [doc.status, Boolean(doc.number), doc.accountName, doc.tryPayable]).sort(), [["draft", false, "Işıl Çiçekçilik", 802], ["issued", true, "Işıl Çiçekçilik", 801]]);
    }
    assert.equal(server.app.store.get("SELECT COUNT(*) AS n FROM error_log WHERE code = 'bulk-count-required'").n, 0, "soru ret sayılmaz");
    assert.equal((await must("yazıldı", admin.post(`${W}/invoices/bulk-delete`, { ids: idler, force: true, typedCount: 2 }))).deleted, 2);
    // Yalnız taslak: adet sorulmaz (0 gönderilir).
    const iki = [await fatura(ids.cari, 803, { status: "draft" }), await fatura(ids.cari, 804, { status: "draft" })];
    assert.equal((await must("taslaklar", admin.post(`${W}/invoices/bulk-delete`, { ids: iki.map(x => x.id), force: true, typedCount: 0 }))).deleted, 2);
  });

  it("Excel satırı = ekranın açılmış satırları; sınır dışı sayfa ve ayrı yazılmış ₺ sorun çıkarmaz", async () => {
    const { zipParts } = await import("./fixtures/xlsx-oku.mjs");
    for (const suzgec of ["", "type=silmeler", "type=fatura"]) {
      let acik = 0;
      for (let p = 1, son = 1; p <= son; p += 1) {
        const veri = await must("sayfa", admin.get(`/api/admin/audit?page=${p}&size=200&${suzgec}`));
        son = veri.pages;
        acik += veri.rows.reduce((sum, row) => sum + (row.batch?.count || 1), 0);
      }
      const dosya = await admin.raw("GET", `/api/admin/audit/export.xlsx?${suzgec}`);
      assert.equal(zipParts(dosya.buffer).get("xl/worksheets/sheet1.xml").match(/<row /g).length - 1, acik, suzgec);
    }
    for (const p of ["1e999", "1e20", "-5", "abc"]) assert.equal((await admin.get(`/api/admin/audit?page=${p}`)).status, 200, p);
    const f = await fatura(ids.cari, 1250.5);
    await must("sil", admin.del(`${W}/invoices/${f.id}`));
    for (const q of ["1.250,50 ₺", "₺ 1.250,50", "1.250,50 TL", "1.250,50"]) assert.ok((await nerede(q)).some(item => item.text.startsWith(f.number)), q);
  });

  it("Şirket Verisini Sıfırla: geçmiş ve Hata Kaydı birlikte silinir; sıfırlamanın kendi izi kim / nereden ile kalır", async () => {
    assert.ok(server.app.store.get("SELECT COUNT(*) AS n FROM error_log").n > 0);
    await must("sıfırla", admin.post("/api/companies/sirket-001/reset", { mode: "movements", confirm: "001", password: ADMIN_PASSWORD }, from));
    assert.equal(server.app.store.get("SELECT COUNT(*) AS n FROM error_log").n, 0);
    const rows = (await page("type=silmeler")).rows;
    assert.ok(rows.length >= 1 && rows.every(row => row.type === "company.reset"), JSON.stringify(rows.map(row => row.type)));
    assert.match(rows[0].detail, /IP 192\.168\.1\.20/);
    // Sıfırlamadan önceki kayıt için "hiç kaydedilmemiştir" denmez: kim, ne zaman sıfırladığı söylenir.
    const [yanit] = await nerede("SAT2026000000001");
    assert.equal(yanit.state, "none");
    assert.match(yanit.text, /Şirket verisi 26\.12\.2026 14\.32'de \S.* tarafından sıfırlandı; ondan önceki kayıtlar ve silme izleri bu dosyada yoktur/);
    assert.ok(!/hiç kaydedilmemiştir/.test(yanit.text), yanit.text);
  });
});
