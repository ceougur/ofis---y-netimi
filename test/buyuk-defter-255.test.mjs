// 2.5.5 tablo-b — BÜYÜK DEFTER (server/lib/account-ledger.mjs, server/routes/reports-defter.mjs; iş emri docs/devir/2.5.5-DEVAM/tablo-b-girdi.md §5, B1–B9 ve B13–B21). Şirket ve sayılar iş
// emrinden ELLE; veri programın kendi API'sinden (test/fixtures/buyuk-defter-255.mjs). İskelet kodunda (t255-iskelet) KIRMIZI: rapor satır döndürmez, süzgeç hatası vermez.
// DERS 59 — hangi yanlış kod bu testi geçerdi? Her hücrede yanlış yolun vereceği sayı iletide / yanında yazılıdır (devreden 0 → 13.200; yalnız donmuş toplam → 0 / 4.800 / 18.000 …).
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { integrityOk, must } from "./banka-210-ortak.mjs";
import { createUser } from "./helpers.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";
import { lockAndWait } from "./fixtures/donma-bekle.mjs";
import { BUGUN, YIL, kes, ornekTicaret, raporUrl, sayi } from "./fixtures/buyuk-defter-255.mjs";

const ACC = "/api/workspace/accounts";
const HEADERS = ["Tarih", "İşlem", "Açıklama", "Hesap", "Cari", "Borç", "Alacak", "Bakiye", "Yön"];
const isaretli = (tutar, yon) => (yon === "Alacak" ? -sayi(tutar) : sayi(tutar));

/** Raporu okur: sayılarla { devreden, bakiyeler, satirlar, borc, alacak, son, ham }. Bakiyede borç artı. */
async function defter(api, hesap, query = {}) {
  const ham = await must(`Büyük Defter ${hesap}`, api.get(raporUrl("buyuk-defter", { ...YIL, glAccount: hesap, ...query })));
  const [ilk, ...satirlar] = ham.rows;
  assert.ok(ilk, `satır yok (Büyük Defter ${hesap} ${JSON.stringify(query)})`);
  assert.deepEqual(ham.headers, HEADERS);
  assert.equal(ilk[1], "Devreden");
  assert.deepEqual(ham.rowMarks, ["ara", ...satirlar.map(() => "")]);
  assert.equal(ham.footers.length, 2);
  const [toplam, son] = ham.footers;
  assert.deepEqual([toplam[0], son[0]], ["Dönem Toplamı", "Dönem Sonu Bakiyesi"]);
  assert.deepEqual([toplam[7], son[5], son[6]], ["", "", ""]);
  const out = { devreden: isaretli(ilk[7], ilk[8]), bakiyeler: satirlar.map(row => isaretli(row[7], row[8])), satirlar, borc: sayi(toplam[5]), alacak: sayi(toplam[6]), son: isaretli(son[7], son[8]), ham };
  // Özet = alt satırlar; bakiye zinciri = devreden + borç − alacak (satır satır).
  const ozet = Object.fromEntries(ham.summary);
  const harfli = value => `${sayi(ozet[value]) * (/ A$/.test(ozet[value]) ? -1 : 1)}`;
  assert.deepEqual([Number(harfli("Devreden")), sayi(ozet["Dönem Borç"]), sayi(ozet["Dönem Alacak"]), Number(harfli("Dönem Sonu Bakiyesi"))].map(v => v + 0), [out.devreden, out.borc, out.alacak, out.son].map(v => v + 0));
  let kurus = Math.round(out.devreden * 100);
  satirlar.forEach((row, index) => {
    kurus += Math.round((sayi(row[5]) || 0) * 100) - Math.round((sayi(row[6]) || 0) * 100);
    assert.equal(Math.round(out.bakiyeler[index] * 100), kurus, `satır ${index + 1} bakiyesi`);
  });
  return out;
}
const ozetle = d => ({ devreden: d.devreden + 0, borc: d.borc, alacak: d.alacak, son: d.son + 0 });
const mizanSatirlari = async (api, aralik = YIL) => (await must("mizan", api.get(raporUrl("hesap-mizani", aralik)))).rows;
/** B5: aralıktaki her ana hesapta Büyük Defter = Hesap Planı Mizanı. */
async function mizanlaAyni(api, aralik, label) {
  const rows = await mizanSatirlari(api, aralik);
  assert.ok(rows.length > 5, "ön koşul: mizan dolu");
  for (const row of rows) {
    // Devri de hareketi de olmayan hesap (kapanmış 191 …) Mizan'da sıfır satırıdır; Büyük Defter'de satır yok (ipucu çıkar).
    if ([row[2], row[3], row[4]].every(cell => sayi(cell) === 0)) {
      assert.deepEqual((await must(row[0], api.get(raporUrl("buyuk-defter", { ...aralik, glAccount: row[0] })))).rows, [], row[0]);
      continue;
    }
    const d = await defter(api, row[0], aralik);
    assert.deepEqual(ozetle(d), { devreden: sayi(row[2]) + 0, borc: sayi(row[3]), alacak: sayi(row[4]), son: isaretli(row[5], row[6]) + 0 }, `${label}: ${row[0]} Büyük Defter ≠ Mizan`);
  }
}

describe("2.5.5 Büyük Defter — Örnek Ticaret (okuma, kilit durumları)", () => {
  let side;
  let api;
  before(async () => {
    side = await ornekTicaret();
    api = side.api;
  });
  after(() => side?.server.close());

  it("B1: 120, Bu Yıl — devreden 4.800 B, dört hareket ve bakiyeleri, iki alt satır, özet, alt başlık", async () => {
    const d = await defter(api, "120");
    assert.deepEqual(ozetle(d), { devreden: 4800, borc: 15600, alacak: 2400, son: 18000 }, "devreden 0 alınırsa son 13.200");
    assert.deepEqual(d.bakiyeler, [19200, 18000, 19200, 18000]);
    assert.deepEqual(d.ham.rows[0], ["01.01.2026", "Devreden", "", "", "", "", "", "4.800,00 TL", "Borç"]);
    assert.deepEqual(d.satirlar.map(row => row[0]), ["05.03.2026", "20.03.2026", "10.07.2026", "01.10.2026"]);
    const kart = await must("Deniz kartı", api.get(`${ACC}/${side.ids.deniz}`));
    assert.equal(d.satirlar[0][4], `Deniz Yapı · ${(kart.account || kart).refNo}`);
    assert.deepEqual([d.satirlar[0][1], d.satirlar[0][3], d.satirlar[0][5], d.satirlar[0][6]], ["Satış faturası", "120", "14.400,00 TL", ""]);
    assert.deepEqual(d.ham.types, ["", "", "", "", "", "money", "money", "money", ""]);
    assert.match(d.ham.subtitle, /^120 Alıcılar.* · 01\.01\.2026 – 31\.12\.2026$/);
    assert.deepEqual(d.ham.summary, [["Devreden", "4.800,00 TL B"], ["Dönem Borç", "15.600,00 TL"], ["Dönem Alacak", "2.400,00 TL"], ["Dönem Sonu Bakiyesi", "18.000,00 TL B"]]);
    const varsayilan = await must("süzgeçsiz", api.get(raporUrl("buyuk-defter")));
    assert.match(varsayilan.subtitle, /^100 Kasa/, "hesap boşsa 100; dönem Bu Yıl");
    assert.equal(varsayilan.rows.length, 4, "Devreden + açılış, maaş, bankaya");
  });

  it("B5: her ana hesap, Bu Yıl ve ara aralık — Büyük Defter = Hesap Planı Mizanı; elle sayılar", async () => {
    await mizanlaAyni(api, YIL, "Bu Yıl");
    await mizanlaAyni(api, { from: "2026-03-20", to: "2026-07-31" }, "ara aralık");
    assert.deepEqual(ozetle(await defter(api, "190")), { devreden: 0, borc: 5400, alacak: 4000, son: 1400 });
    assert.deepEqual(ozetle(await defter(api, "191")), { devreden: 0, borc: 3800, alacak: 3800, son: 0 });
    assert.deepEqual(ozetle(await defter(api, "391")), { devreden: 0, borc: 2600, alacak: 2600, son: 0 });
    const satis = await defter(api, "600");
    assert.deepEqual(ozetle(satis), { devreden: -4000, borc: 0, alacak: 13000, son: -17000 }, "devir düşerse 13.000 A");
    assert.equal(satis.ham.summary.at(-1)[1], "17.000,00 TL A");
    const haziran = (await defter(api, "190", { from: "2026-06-01", to: "2026-06-30" })).satirlar;
    assert.equal(haziran.length, 2, "bir maddede aynı hesap iki kez → iki satır");
  });

  it("B6: 770 ↔ 770.90 — ana hesap alt hesapları kapsar, alt hesap yalnız kendini; 102.01 = 102 ve adı", async () => {
    const ana = await defter(api, "770");
    assert.deepEqual([ana.son, ana.satirlar.map(row => row[3])], [5000, ["770", "770.90"]]);
    const alt = await defter(api, "770.90");
    assert.deepEqual([alt.son, alt.satirlar.length, alt.satirlar[0][2]], [3000, 1, "Maaş"], "ana hesap gibi süzülürse 5.000");
    const banka = await defter(api, "102.01");
    assert.deepEqual(ozetle(banka), { devreden: 0, borc: 5000, alacak: 500, son: 4500 });
    assert.match(banka.ham.subtitle, /^102\.01 Örnek Bank · Ana Hesap · /);
    const altMizan = await must("Alt Hesap Mizanı", api.get("/api/workspace/bank/sub-trial"));
    assert.equal(altMizan.rows.find(row => row.sub === "102.01").balance, 4500, "Alt Hesap Mizanı'yla tutar");
    const bos = await must("hareketsiz alt hesap", api.get(raporUrl("buyuk-defter", { ...YIL, glAccount: "102.77" })));
    assert.deepEqual(bos.rows, [], "bugün hareketi olmayan alt hesap hata değildir");
  });

  it("B8: cari süzgeci cari hesabı değilse 400, olmayan cari 404, planda olmayan hesap 400", async () => {
    const red = async query => {
      const res = await api.get(raporUrl("buyuk-defter", { ...YIL, ...query }));
      return [res.status, res.code, res.error];
    };
    assert.deepEqual(await red({ glAccount: "770", account: side.ids.deniz }), [400, "buyuk-defter-cari", "Cari süzgeci yalnız cari hesaplarında (120, 127, 128, 320, 336) kullanılır."]);
    const yok = await red({ glAccount: "120", account: "account-yok" });
    assert.deepEqual([yok[0], yok[2]], [404, "Cari bulunamadı."]);
    for (const glAccount of ["999", "999.01", "12", "120.", "constructor", "Kasa"]) assert.deepEqual(await red({ glAccount }), [400, "hesap-yok", "Hesap bulunamadı; listeden bir hesap seçin."], glAccount);
  });

  it("B15: kayıtsız dönem → satır yok (ipucu); yalnız devreden varsa Devreden satırı ve 0 / 0", async () => {
    const bos = await must("100, 2024", api.get(raporUrl("buyuk-defter", { glAccount: "100", from: "2024-01-01", to: "2024-12-31" })));
    assert.deepEqual([bos.rows, bos.footers, bos.total], [[], [], 0]);
    const d = await defter(api, "255", { from: "2026-07-01", to: "2026-12-31" });
    assert.deepEqual([ozetle(d), d.satirlar.length], [{ devreden: 6000, borc: 0, alacak: 0, son: 6000 }, 0]);
  });

  it("B16: Tüm Zamanlar — devreden 0, Yön boş, başlangıç günü yazılmaz", async () => {
    const d = await defter(api, "120", { from: "", to: "", preset: "all" });
    assert.deepEqual(ozetle(d), { devreden: 0, borc: 20400, alacak: 2400, son: 18000 });
    assert.deepEqual(d.ham.rows[0], ["", "Devreden", "", "", "", "", "", "0,00 TL", ""]);
    assert.doesNotMatch(JSON.stringify([d.ham.subtitle, d.ham.rows, d.ham.summary]), /19\d\d/);
  });

  it("B19: Muhasebe görür; Personel ve Avukat 403 ve listede yok; banka adı yalnız Banka Raporları yetkisine", async () => {
    const oku = client => client.get(raporUrl("buyuk-defter", { ...YIL, glAccount: "102.01" }));
    const muhasebe = await createUser(side.server, api.client, { username: "muh", role: "muhasebe" });
    assert.equal((await oku(muhasebe)).status, 200);
    for (const role of ["personel", "avukat"]) {
      const client = await createUser(side.server, api.client, { username: `k-${role}`, role });
      assert.equal((await oku(client)).status, 403, role);
      const liste = await client.get("/api/workspace/report-center");
      assert.ok(liste.status === 403 || !liste.data.data.reports.some(report => report.id === "buyuk-defter"), `${role}: listede`);
    }
    const rol = await must("rol", api.post("/api/admin/roles", { name: "Yalnız Finans", permissions: ["overview.view"] }));
    const dar = await createUser(side.server, api.client, { username: "dar", role: (rol.role || rol).id });
    const yanit = await oku(dar);
    assert.equal(yanit.status, 200);
    assert.match(yanit.data.data.subtitle, /^102\.01 · 01\.01\.2026/, "banka hesabı adı yetkisizde yazılmaz (2.4.3 C14)");
    assert.doesNotMatch(JSON.stringify(yanit.data.data), /Örnek Bank/);
  });

  const AGUSTOS = { from: "2026-08-01", to: BUGUN };
  const agustosBeklenen = { devreden: 19200, borc: 0, alacak: 1200, son: 18000 };
  const yerindeAyni = async (hesap, aralik) => {
    const job = { kind: "account-ledger", hesap, cari: "", ...aralik };
    const servis = side.app.context.financialStatements;
    assert.deepEqual(await servis.compute(job), servis.inline(job), "iş parçacığı = yerinde");
  };

  it("B2: 120, 01.08–31.12 — kilitsiz, kilit 31.12.2025, kilit 31.03.2026: üçünde de aynı sayılar", async () => {
    assert.deepEqual(ozetle(await defter(api, "120", AGUSTOS)), agustosBeklenen, "kilitsiz (yalnız donmuş toplam: 0)");
    await lockAndWait(api.client, "2025-12-31");
    assert.equal(side.app.ledger.snapshots.state().coverage, "2025-12-31");
    assert.deepEqual(ozetle(await defter(api, "120", AGUSTOS)), agustosBeklenen, "kilit 31.12.2025 (yalnız donmuş toplam: 4.800)");
    await mizanlaAyni(api, YIL, "yıl sonu kilitli");
    await lockAndWait(api.client, "2026-03-31");
    assert.equal(side.app.ledger.snapshots.state().coverage, "2026-03-31");
    assert.deepEqual(ozetle(await defter(api, "120", AGUSTOS)), agustosBeklenen, "kilit 31.03.2026 (yalnız donmuş toplam: 18.000)");
    await mizanlaAyni(api, AGUSTOS, "başlangıç kapsamdan sonra");
    await yerindeAyni("120", AGUSTOS);
  });

  it("B3: başlangıç kilitli dönemin içinde — devreden yalnız başlangıçtan önce; bitiş de içindeyse; cari ve alt hesapla", async () => {
    const d = await defter(api, "120", { from: "2026-02-01", to: BUGUN });
    assert.deepEqual(ozetle(d), { devreden: 4800, borc: 15600, alacak: 2400, son: 18000 }, "donmuş toplam tarih ≤ kapsam alınırsa 18.000");
    assert.deepEqual(ozetle(await defter(api, "120", { from: "2026-03-10", to: "2026-03-25" })), { devreden: 19200, borc: 0, alacak: 1200, son: 18000 });
    assert.deepEqual(ozetle(await defter(api, "120", { from: "2026-04-01", to: BUGUN })), { devreden: 18000, borc: 1200, alacak: 1200, son: 18000 }, "kapsamın ertesi günü");
    assert.deepEqual(ozetle(await defter(api, "120", { from: "2026-02-01", to: BUGUN, account: side.ids.deniz })), { devreden: 4800, borc: 14400, alacak: 1200, son: 18000 });
    assert.deepEqual(ozetle(await defter(api, "770.90", { from: "2026-05-01", to: BUGUN })), { devreden: 3000, borc: 0, alacak: 0, son: 3000 });
    await mizanlaAyni(api, { from: "2026-02-01", to: BUGUN }, "başlangıç kapsamın içinde");
    await yerindeAyni("120", { from: "2026-02-01", to: BUGUN });
  });

  it("B4: ayrıca bitmemiş 2.4.9 kurallı dondurma koşusu (30.06.2026'ya kadar) — aynı sayılar, ara dilim düşmez", async () => {
    side.store.setSetting("ledger.lockedUntil", "2026-06-30");
    side.app.ledger.snapshots.repairOnOpen();
    const durum = side.app.ledger.snapshots.state();
    assert.deepEqual([durum.coverage, durum.pending?.rule, durum.pending?.through], ["2026-03-31", "2.4.9", "2026-06-30"], "ön koşul: bekleyen eski kurallı koşu");
    assert.deepEqual(ozetle(await defter(api, "120", AGUSTOS)), agustosBeklenen);
    assert.deepEqual(ozetle(await defter(api, "770", AGUSTOS)), { devreden: 5000, borc: 0, alacak: 0, son: 5000 }, "book({ from }) ara dilimi düşürürse 0");
    await mizanlaAyni(api, AGUSTOS, "bekleyen koşu");
    assert.equal(side.app.ledger.snapshots.state().pending?.rule, "2.4.9", "koşu sınama boyunca bekledi");
  });
});

describe("2.5.5 Büyük Defter — yazarak (aynı ad, aynı gün, sil / geri yükle, kaynak bağları)", () => {
  let side;
  let api;
  const yeniCari = async (name, extra = {}) => (await must(name, api.post(ACC, { name, type: "customer", registeredOn: "2026-01-02", ...extra }))).id;
  const borcYaz = async (id, amount, date, note = "Borç") => (await must("Borç Yaz", api.post(`${ACC}/${id}/entries`, { kind: "debt", amount: String(amount), date, note, similarOk: true }))).entryId;
  before(async () => {
    side = await ornekTicaret();
    api = side.api;
  });
  after(() => side?.server.close());

  it("B7: 120 + Çınar; aynı adlı ikinci cari borçlanınca ilki değişmez, Cari hücreleri numarayla ayrışır", async () => {
    const ilk = await defter(api, "120", { account: side.ids.cinar });
    assert.deepEqual(ozetle(ilk), { devreden: 0, borc: 1200, alacak: 1200, son: 0 });
    assert.match(ilk.ham.subtitle, / · Çınar Ticaret$/);
    const ikinci = await yeniCari("Çınar Ticaret", { force: true, similarOk: true, sameNameOk: true });
    await borcYaz(ikinci, 700, "2026-08-08");
    assert.deepEqual(ozetle(await defter(api, "120", { account: side.ids.cinar })), { devreden: 0, borc: 1200, alacak: 1200, son: 0 }, "adla süzülürse 1.900 / 1.200");
    const d2 = await defter(api, "120", { account: ikinci });
    assert.deepEqual(ozetle(d2), { devreden: 0, borc: 700, alacak: 0, son: 700 });
    assert.notEqual(ilk.satirlar[0][4], d2.satirlar[0][4]);
    for (const cell of [ilk.satirlar[0][4], d2.satirlar[0][4]]) assert.match(cell, /^Çınar Ticaret · \S+$/);
  });

  it("B9: aynı gün satış 1.200, iade 200, satış 300 — sıra Yevmiye'ninki; kilitsiz ve o gün kilitli aynı", async () => {
    const cari = await yeniCari("Sıra Müşterisi");
    const satis = (label, unitPrice, qty) => kes(api, label, { scenario: "service_sale", accountId: cari, issueDate: "2026-12-20", pricesIncludeVat: true, lines: [{ name: "Hizmet", qty, unitPrice, vatRate: 20 }] });
    const ilk = await satis("satış 1.200", 200, 6);
    const kart = await must("kart", api.get(`/api/workspace/invoices/${ilk.id}`));
    await kes(api, "iade 200", { kind: "sale_return", accountId: cari, originalId: ilk.id, issueDate: "2026-12-20", pricesIncludeVat: true, lines: [{ originLineId: (kart.invoice || kart).lines[0].id, qty: 1 }], payment: { cash: [] } });
    await satis("satış 300", 300, 1);
    const once = await defter(api, "120", { account: cari });
    assert.deepEqual(once.bakiyeler, [1200, 1000, 1300], "kimlikle / tutarla sıralanırsa ara bakiye değişir");
    const yevmiye = (await must("yevmiye", api.get(raporUrl("yevmiye", { from: "2026-12-20", to: "2026-12-20" })))).rows.filter(row => row[3] === "120").map(row => [row[1], row[2], row[4], row[5]]);
    assert.deepEqual(once.satirlar.map(row => [row[1], row[2], row[5], row[6]]), yevmiye);
    await lockAndWait(api.client, "2026-12-20");
    assert.deepEqual((await defter(api, "120", { account: cari })).ham.rows, once.ham.rows, "o gün kilitlenince aynı satırlar");
    await lockAndWait(api.client, "");
  });

  it("B13: 250 hareketli hesap — ekranda 200 satır, toplam ve son bakiye bütün satırlardan (Mizan'la aynı)", async () => {
    const cari = await yeniCari("Çok Hareketli");
    let kurus = 0;
    for (let i = 1; i <= 250; i += 1) {
      kurus += i * 100 + 37;
      await borcYaz(cari, `${i},37`, i % 2 ? "2026-09-01" : "2026-09-02");
    }
    const query = { ...YIL, glAccount: "120", account: cari };
    const ham = await must("250", api.get(raporUrl("buyuk-defter", query)));
    assert.deepEqual([ham.rows.length, ham.total, ham.rowMarks.length, ham.rowLinks.length], [200, 251, 200, 200]);
    assert.deepEqual([sayi(ham.footers[0][5]), sayi(ham.footers[1][7])], [kurus / 100, kurus / 100], "toplam görünen satırlardan alınırsa küçük");
    const mizan = (await mizanSatirlari(api)).find(row => row[0] === "602");
    const d602 = await must("602", api.get(raporUrl("buyuk-defter", { ...YIL, glAccount: "602" })));
    assert.ok(d602.total > 200);
    assert.deepEqual([d602.footers[0][6], d602.footers[1][7], d602.footers[1][8]], [mizan[4], mizan[5], mizan[6]]);
    const xlsx = await api.client.raw("GET", raporUrl("buyuk-defter", query).replace("?", "/xlsx?"));
    assert.equal(xlsx.status, 200);
  });

  it("B14: kaynak bağları — fatura, taksit, cari, çek, stok, banka, POS dışı kasa; kaynağı yetkisiz / fiş satırında yok; tablo başına bir sorgu", async () => {
    const plan = await must("kart", api.post("/api/workspace/plans", { name: "Taksitli", accountId: side.ids.deniz, total: "900", mode: "auto", count: 3, firstDue: "2027-01-15", registeredOn: "2026-11-05" }));
    await must("taksit tahsilatı", api.post(`/api/workspace/plans/${plan.id}/entries`, { kind: "in", amount: "300", date: "2026-11-06", method: "cash" }));
    const carisiz = await must("carisiz kart", api.post("/api/workspace/plans", { name: "Carisiz Kart", total: "450", mode: "auto", count: 1, firstDue: "2027-01-15", registeredOn: "2026-11-05" }));
    side.db.prepare("UPDATE plans SET account_id = '' WHERE id = ?").run(carisiz.id); // eski sürümün carisiz kartı (bugün her yeni kart cari açar)
    await borcYaz(side.ids.deniz, 111, "2026-11-07", "Kaynak Borcu");
    const cek = await must("çek", api.post("/api/workspace/cheques", { instrument: "cheque", direction: "in", serialNo: "C-1", bank: "Test Bankası", accountId: side.ids.deniz, amount: "222", issueDate: "2026-11-08", dueDate: "2026-11-20" }));
    await must("çek tahsili", api.post(`/api/workspace/cheques/${cek.id}/actions`, { action: "collect", date: "2026-11-21", method: "cash" }));
    const bag = async (hesap, islemler, client = api, query = {}) => {
      const ham = await must(`bağ ${hesap}`, client.get(raporUrl("buyuk-defter", { ...YIL, glAccount: hesap, ...query })));
      assert.ok(ham.rows.length, `satır yok: ${hesap}`);
      assert.equal(ham.rowLinks.length, ham.rows.length);
      assert.equal(ham.rowLinks[0], null, "Devreden satırında düğme yok");
      const at = ham.rows.findIndex(row => row[1] !== "Devreden" && islemler(row));
      assert.ok(at > 0, `satır bulunamadı (${hesap}): ${JSON.stringify(ham.rows.map(row => row.slice(0, 4))).slice(0, 900)}`);
      return ham.rowLinks[at];
    };
    assert.deepEqual(await bag("120", row => row[0] === "05.03.2026", api, { account: side.ids.deniz }), { tur: "fatura", id: side.ids.satis });
    assert.deepEqual(await bag("100", row => row[0] === "06.11.2026"), { tur: "taksit", id: plan.id });
    assert.deepEqual(await bag("127", row => row[4] === "Carisiz Kart"), { tur: "taksit", id: carisiz.id });
    assert.deepEqual(await bag("120", row => row[2].includes("Kaynak Borcu"), api, { account: side.ids.deniz }), { tur: "cari", id: side.ids.deniz });
    assert.deepEqual(await bag("101", row => row[0] === "21.11.2026"), { tur: "cek", id: cek.id });
    assert.deepEqual(await bag("101", row => row[0] === "08.11.2026"), { tur: "cek", id: cek.id }, "çekin alış satırı da evrakı açar (S-258-38 = A)");
    const olay = side.store.get("SELECT id FROM fin_events WHERE type = 'interest_out'").id;
    assert.deepEqual(await bag("780", row => row[0] === "15.05.2026"), { tur: "banka", id: olay });
    assert.deepEqual(await bag("770", row => row[2] === "Maaş"), { tur: "kasa", gun: "2026-04-30" });
    assert.deepEqual(await bag("102", row => row[0] === "02.05.2026"), { tur: "kasa", gun: "2026-05-02" });
    assert.equal(await bag("191", row => row[1] === "KDV Mahsup Fişi"), null);
    assert.equal(await bag("654", () => true), null, "şüpheli alacak karşılığı: tanınmayan önek");
    await must("stok açılışı", api.post("/api/workspace/stock", { name: "Açılışlı Mal", unit: "Adet", unitPrice: "10", openingQty: "3", openingDate: "2026-11-09" }));
    const urun = side.store.get("SELECT id FROM stock_items WHERE name = 'Açılışlı Mal'").id;
    assert.deepEqual(await bag("153", row => row[0] === "09.11.2026"), { tur: "stok", id: urun });

    // bank.view'i olmayan rol: banka satırında düğme yok, faturada var.
    const rol = await must("rol", api.post("/api/admin/roles", { name: "Bankasız", permissions: ["overview.view", "invoices.view", "cash.view"] }));
    const dar = await createUser(side.server, api.client, { username: "bankasiz", role: (rol.role || rol).id });
    const darApi = { get: async url => { const r = await dar.get(url); return { status: r.status, data: r.data?.data ?? r.data }; } };
    assert.equal(await bag("780", row => row[0] === "15.05.2026", darApi), null, "403 verecek düğme çıkmaz");
    assert.equal(await bag("120", row => row[2].includes("Kaynak Borcu"), darApi, { account: side.ids.deniz }), null);
    assert.deepEqual(await bag("120", row => row[0] === "05.03.2026", darApi, { account: side.ids.deniz }), { tur: "fatura", id: side.ids.satis });

    // Sorgu sayısı: ön izlemede kaynak tablosu başına bir sorgu (satır başına değil).
    const asil = side.store.all;
    const sorgular = [];
    side.store.all = (sql, ...args) => {
      sorgular.push(sql);
      return asil.call(side.store, sql, ...args);
    };
    try {
      await bag("120", () => true, api, { account: side.ids.deniz });
    } finally {
      side.store.all = asil;
    }
    for (const tablo of ["invoices", "plans", "plan_entries", "account_entries"]) {
      const kac = sorgular.filter(sql => new RegExp(`FROM ${tablo}\\b`).test(sql)).length;
      assert.ok(kac <= 2, `${tablo}: ${kac} sorgu`);
    }
  });

  it("B18: silinen Borç Yaz satırı kalkar, Silinenler'den gelince bakiye ilk hâli; geri yüklenen kesilmiş fatura etkisiyle döner, satırı bir kez gelir", async () => {
    const cari = await yeniCari("Silinen Müşterisi");
    await borcYaz(cari, 50, "2026-12-02");
    const entry = await borcYaz(cari, 300, "2026-12-05");
    const oku = async () => { const d = await defter(api, "120", { account: cari }); return [d.satirlar.length, d.son]; };
    assert.deepEqual(await oku(), [2, 350]);
    await must("sil", api.del(`${ACC}/${cari}/entries/${entry}`));
    assert.deepEqual(await oku(), [1, 50]);
    const geri = async uygun => {
      const item = (await must("Silinenler", api.get("/api/admin/trash"))).find(uygun);
      assert.ok(item, "Silinenler'de bulunamadı");
      await must("geri yükle", api.post("/api/admin/trash/restore", { id: item.id }));
    };
    await geri(row => row.ref === entry);
    assert.deepEqual(await oku(), [2, 350]);
    const fatura = await kes(api, "1.000'lik", { scenario: "service_sale", accountId: cari, issueDate: "2026-12-22", pricesIncludeVat: true, lines: [{ name: "Hizmet", qty: 1, unitPrice: 1000, vatRate: 20 }] });
    assert.deepEqual(await oku(), [3, 1350]);
    await must("fatura sil", api.del(`/api/workspace/invoices/${fatura.id}`));
    assert.deepEqual(await oku(), [2, 350]);
    await geri(row => row.ref === fatura.id);
    assert.equal(side.store.get("SELECT status FROM invoices WHERE id = ?", fatura.id).status, "issued"); // 2.5.8 (S-258-31 = A): "İptal Edildi" değil, hiç silinmemiş gibi
    assert.deepEqual(await oku(), [3, 1350], "iki satır getiren 1.000 fazla gösterir");
    await integrityOk(api, "B18 sonrası");
  });

  it("K2 (tablo-2): ekran cari kutusunu rapor tanımındaki hesap listesinden çizer — listedeki her hesapta cari süzgeci 200, dışındakinde 400", async () => {
    const rapor = (await must("katalog", api.get("/api/workspace/report-center"))).reports.find(item => item.id === "buyuk-defter");
    assert.deepEqual([...rapor.cariHesaplari].sort(), ["120", "127", "128", "320", "336"]);
    for (const hesap of rapor.cariHesaplari) assert.equal((await api.get(raporUrl("buyuk-defter", { ...YIL, glAccount: hesap, account: side.ids.deniz }))).status, 200, hesap);
    const red = await api.get(raporUrl("buyuk-defter", { ...YIL, glAccount: "100", account: side.ids.deniz }));
    assert.deepEqual([red.status, red.code], [400, "buyuk-defter-cari"], "doğrudan adres için sunucunun cümlesi durur");
  });

  it("B20: 002 şirketinde yalnız 002'nin hareketleri", async () => {
    await must("002", api.post("/api/companies", { name: "İkinci Şirket", select: false }));
    const sirket = (await must("şirketler", api.get("/api/companies"))).companies.find(row => row.code === "002").id;
    const q = `hofCompany=${sirket}`;
    await must("002 kasa", api.post(`/api/workspace/cash?${q}`, { kind: "in", amount: "77", date: "2026-06-06", description: "002 girişi" }));
    const ham = await must("002 defteri", api.get(`${raporUrl("buyuk-defter", { ...YIL, glAccount: "100" })}&${q}`));
    assert.deepEqual([ham.total, sayi(ham.footers[1][7])], [2, 77]);
  });

  it("B17: saat 15.01.2027, 500'lük Borç Yaz — 2026 aralığında yok, Tüm Zamanlar'da var", async () => {
    const once = (await defter(api, "120")).son;
    side.server.clock.set("2027-01-15T12:00:00+03:00");
    const giris = await api.client.login?.("admin", "Test-Admin-2026!");
    assert.ok(!giris || giris.status === 200);
    await borcYaz(side.ids.deniz, 500, "2027-01-15");
    assert.equal((await defter(api, "120", { from: "2026-01-01", to: "2026-12-31" })).son, once, "bitiş süzülmezse 500 fazla");
    assert.equal((await defter(api, "120", { from: "", to: "", preset: "all" })).son, once + 500);
  });

  it("cari süzgeci, donmuş defterde carisiz (plan:) yazılmış ve sonradan cariye bağlanmış kartı da kapsar; başkasının kartını kapsamaz", async () => {
    await lockAndWait(api.client, "2026-12-31");
    const kart = side.store.get("SELECT id FROM plans WHERE name = 'Carisiz Kart'").id;
    assert.equal(side.store.get("SELECT COUNT(*) AS n FROM ledger_snapshots WHERE party = ?", `plan:${kart}`).n, 1, "ön koşul: donmuş satır plan: kimlikli");
    side.db.prepare("UPDATE plans SET account_id = ? WHERE id = ?").run(side.ids.cinar, kart);
    assert.deepEqual(ozetle(await defter(api, "127", { account: side.ids.cinar })), { devreden: 0, borc: 450, alacak: 0, son: 450 }, "yalnız party = cari alınırsa satır yok");
    assert.deepEqual(ozetle(await defter(api, "127", { account: side.ids.cinar, from: "2027-01-01", to: "2027-01-15" })), { devreden: 450, borc: 0, alacak: 0, son: 450 });
    const baska = await must("başka cari", api.get(raporUrl("buyuk-defter", { ...YIL, glAccount: "127", account: side.ids.deniz })));
    assert.deepEqual(baska.rows, []);
    // Kapsamdan sonraki bayat donmuş satır (geri çekilmiş kilidin henüz temizlenmemiş kalıntısı) devredene girmez — ön koşul zorla kurulur (ders 20).
    side.db.exec("DROP TRIGGER ledger_snapshots_insert");
    side.db.prepare("INSERT INTO ledger_snapshots (run, run_seq, entry_id, line_no, date, cls, account, party, debit_minor, credit_minor, source, text, rule_version) VALUES (999, 1, 'bayat:1', 1, '2027-01-02', 1, '127', ?, 99900, 0, 'Bayat', '', '2.4.9')").run(side.ids.cinar);
    assert.deepEqual(ozetle(await defter(api, "127", { account: side.ids.cinar, from: "2027-01-10", to: "2027-01-15" })), { devreden: 450, borc: 0, alacak: 0, son: 450 }, "date <= kapsam düşerse 1.449");
  });
});

describe("2.5.5 Büyük Defter — 2026 devredilmiş dosya (B21)", () => {
  let kaynak;
  let yeni;
  before(async () => {
    kaynak = await ornekTicaret();
    const now = { time: "2027-01-05T10:00:00+03:00", fixed: true };
    kaynak.server.clock.set(now.time);
    await kaynak.api.client.login?.("admin", "Test-Admin-2026!");
    // Devir, KDV'si mahsup edilmemiş ayda durur: Aralık'a kadar mahsupsuz KDV yok (senaryo §5).
    yeni = await devirliKur({ server: kaynak.server, api: kaynak.api }, { K: "2026-12-31", now });
  });
  after(async () => {
    await yeni?.server.close();
    await kaynak?.server.close();
  });

  it("Bu Yıl: açılış dönemde, her hesapta Mizan'la aynı; 2026 aralığı da Mizan'la aynı", async () => {
    const YENI = { from: "2027-01-01", to: "2027-12-31" };
    const d = await defter(yeni.api, "120", YENI);
    assert.deepEqual(ozetle(d), { devreden: 0, borc: 18000, alacak: 0, son: 18000 });
    await mizanlaAyni(yeni.api, YENI, "devirden sonra Bu Yıl");
    const eski = await must("mizan 2026", yeni.api.get(raporUrl("hesap-mizani", YIL)));
    for (const row of eski.rows) {
      const ham = await must(row[0], yeni.api.get(raporUrl("buyuk-defter", { ...YIL, glAccount: row[0] })));
      const toplam = ham.footers.length ? [ham.footers[0][5], ham.footers[0][6], ham.footers[1][7]] : ["0,00 TL", "0,00 TL", "0,00 TL"];
      assert.deepEqual(toplam, [row[3], row[4], row[5]], row[0]);
    }
  });
});
