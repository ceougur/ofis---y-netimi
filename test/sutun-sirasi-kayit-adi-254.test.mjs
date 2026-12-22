// 2.5.4 tablo paketi — sütun sırası (MI-1), Kayıt Adı (MI-3), alanı boş kayıt kişi sütununu değiştirmez (EH-2). Sayılar iş emrinin kabul hücrelerinden
// (docs/devir/2.5.4-DEVAM/tablo-girdi.md §5); her testin adındaki "H" numarası o hücredir. Ekran yanı: test/e2e/senaryo-sutun-sirasi-254.mjs.
import "./fixtures/surec-saati-sabah.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, beforeEach, afterEach, describe, it } from "node:test";
import { readZip } from "../server/lib/zip.mjs";
import { createUser, loginAdmin, startTestServer } from "./helpers.mjs";

const NAME = "Kayıt Adı";
const B = ["TARİH", "TİP", "METRE", "ODA", "KAT"];
const B_ROWS = [["01.03.2026", "Daire", "110", "3+1", "4"], ["02.03.2026", "Dükkân", "60", "1", "0"]];
const T = ["TARİH", "ALICI", "SATICI", "VADE", "TUTAR"];
const T_ROWS = [
  ["01.03.2026", "Ali Yıldız", "Hasan Kurt", "01.06.2026", "1.000,00"],
  ["02.03.2026", "Veli Demir", "Osman Taş", "02.06.2026", "2.000,00"],
  ["03.03.2026", "Can Aksoy", "Murat Çelik", "03.06.2026", "3.000,00"],
  ["04.03.2026", "Ece Koç", "Selim Arslan", "04.06.2026", "4.000,00"],
];
const S = "Portföy";
const enc = encodeURIComponent;

let server;
let admin;
let staff;
const ok = async (label, promise, status = 200) => {
  const res = await promise;
  assert.equal(res.status, status, `${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
  return res.data?.data ?? res.data;
};
const view = async (client = admin) => (await client.get(`/api/trpc/sheets.getRows?input=${enc(JSON.stringify({ json: {} }))}`)).data.result.data.json;
const keysOf = row => Object.keys(row).filter(key => !key.startsWith("__"));
const sheet = (name, header, rows) => ({ name, matrix: [header, ...rows] });
const load = async (sheets, mode = "replace", extra = {}) => {
  const staged = await ok("stage", admin.post("/api/workspace/dataset/stage", { kind: "excel", fileName: "tablo.xlsx", sheets: Array.isArray(sheets) ? sheets : [sheets] }));
  return ok(`commit ${mode}`, admin.post("/api/workspace/dataset/commit", { stageId: staged.stageId, mode, confirm: true, ...extra }));
};
const add = (values, tab = S, client = staff) => ok("kayıt", client.post("/api/workspace/records", { values, sheet: tab }));
const edit = (caseKey, field, value, client = staff) => client.post("/api/workspace/overrides", { caseKey, field, value });
const setOrder = (order, extra = {}, client = admin) => client.post("/api/workspace/columns/order", { tab: S, order, ...extra });
const rowBy = async (column, value) => (await view()).rows.find(row => row[column] === value);
const formOf = async (tab = S) => ok("form", staff.get(`/api/workspace/sources/columns?tab=${enc(tab)}`));
const reportOf = async (tab = S) => ok("tablo verisi", admin.get(`/api/workspace/report-center/tablo-verisi?tab=${enc(tab)}`));
const excelOf = async (tab = S) => {
  const res = await admin.raw("GET", `/api/workspace/export.xlsx?tab=${enc(tab)}`);
  assert.equal(res.status, 200);
  const files = new Map(readZip(res.buffer).map(entry => [entry.name, entry.data.toString("utf8")]));
  const get = name => files.get(name) || "";
  const plain = text => text.replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
  const shared = [...get("xl/sharedStrings.xml").matchAll(/<si>([\s\S]*?)<\/si>/g)].map(match => plain(match[1]));
  const matrix = [];
  for (const line of get("xl/worksheets/sheet1.xml").matchAll(/<row [^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g)) {
    const cells = [];
    for (const cell of (line[1] || "").matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const at = [...cell[1]].reduce((sum, letter) => sum * 26 + letter.charCodeAt(0) - 64, 0) - 1;
      const value = plain(cell[3] || "");
      cells[at] = /t="s"/.test(cell[2]) ? shared[Number(value)] : value;
    }
    matrix.push(Array.from(cells, item => item ?? ""));
  }
  return matrix;
};
// "Dört yer": ekranın sırası (view.columns), Yeni Kayıt formu, Excel'e Aktar, 'Tablo Verisi'. name: programın Kayıt Adı sütunu (formda yalnız en üstte).
const fourPlaces = async (expected, { name = "" } = {}) => {
  const seen = await view();
  // Eski programda (view.columns yok) ekranın sırası satırların anahtar sırasıdır: kırmızının nedeni bozulan sıranın kendisi olarak okunur.
  const drawn = [...new Set(seen.rows.filter(row => row.__sheet === S).flatMap(keysOf))];
  assert.deepEqual(seen.columns?.[S]?.order ?? drawn, expected, "ekran");
  assert.equal(seen.columns?.[S]?.name ?? "", name, "ad sütunu");
  assert.deepEqual((await formOf()).columns, expected.filter(column => column !== name), "form");
  assert.deepEqual((await excelOf())[0], expected, "Excel'e Aktar");
  assert.deepEqual((await reportOf()).headers, expected, "Tablo Verisi");
};
const insight = async () => (await ok("analiz", admin.get("/api/workspace/insight"))).analysis;
const people = async () => (await ok("Tablodaki Kişiler", admin.get("/api/workspace/reports/cari-ekstre?preset=all"))).report;

const boot = async (sheets, options = {}) => {
  server = await startTestServer(options);
  admin = await loginAdmin(server);
  staff = await createUser(server, admin, { username: "selin", name: "Selin Kaya", role: "personel" });
  if (sheets) await load(sheets);
};
const down = async () => server.close();

describe("sütun sırası (MI-1)", () => {
  beforeEach(() => boot(sheet(S, B, B_ROWS)));
  afterEach(down);

  it("H1: yalnız ODA'sı dolu yeni kayıt sırayı bozmaz; kayıt bütün sütunlarla ve Excel sırasıyla gelir", async () => {
    await add({ ODA: "2+1" });
    await fourPlaces(B);
    const record = (await view()).rows.find(row => row.__hofRecord);
    assert.deepEqual(keysOf(record), B);
    assert.deepEqual(B.map(column => record[column]), ["", "", "", "2+1", ""]);
  });

  it("H2 + H4: yönetici KAT'ı başa alır, dört yer değişir; Excel'deki Sıraya Dön ve geri alma", async () => {
    await add({ ODA: "2+1" });
    const next = ["KAT", "TARİH", "TİP", "METRE", "ODA"];
    const saved = await ok("sıra", setOrder(next, { expected: B }));
    assert.deepEqual(saved, { order: next, name: "" });
    await fourPlaces(next);
    assert.deepEqual((await view(staff)).columns[S].order, next, "başka kullanıcı");
    // Tuzak: form da yöneticinin sırasıyla yollar; satır çözümlemeye yine doğal sırayla girer.
    await add({ KAT: "9", TARİH: "05.03.2026", TİP: "Ofis", METRE: "80", ODA: "5" });
    for (const row of (await view()).rows) assert.deepEqual(keysOf(row), B, "satırın anahtar sırası yöneticinin sırası değildir");
    assert.deepEqual((await ok("dön", setOrder(null))).order, B);
    await fourPlaces(B);
    await ok("geri al", setOrder(next));
    await fourPlaces(next);
  });

  it("H3: personel 403; eski listeyle ikinci yönetici 409; eksik / yinelenen / bozuk liste reddedilir, sıra durur", async () => {
    const next = ["KAT", "TARİH", "TİP", "METRE", "ODA"];
    assert.equal((await setOrder(next, {}, staff)).status, 403);
    assert.deepEqual((await view()).columns[S].order, B);
    await ok("ilk yönetici", setOrder(next, { expected: B }));
    const late = await setOrder(["ODA", "TARİH", "TİP", "METRE", "KAT"], { expected: B });
    assert.equal(late.status, 409);
    assert.match(late.data.error, /Siz bakarken sütunlar değişti\. Yeni sıra yüklendi; yeniden dizip kaydedin\./);
    for (const wrong of [B.slice(1), [...B, "KAT"], ["KAT", "KAT", "TİP", "METRE", "ODA"], [...B.slice(1), "YOK"], "KAT", { 0: "KAT" }, [], undefined]) {
      const res = await setOrder(wrong);
      assert.ok([400, 409].includes(res.status), `${JSON.stringify(wrong)} → ${res.status}`);
    }
    assert.equal((await admin.post("/api/workspace/columns/order", { tab: "Yok Böyle", order: null })).status, 404);
    await fourPlaces(next);
  });

  it("H5: Devamı Olarak Ekle — hepsi yeni satır, başka sıra; yeni CEPHE dosyadaki sol komşusunun (TARİH) sağına", async () => {
    await ok("sıra", setOrder(["KAT", "TARİH", "TİP", "METRE", "ODA"]));
    await load(sheet(S, ["ODA", "TARİH", "CEPHE", "KAT", "METRE", "TİP"], [["4+1", "07.03.2026", "Güney", "2", "150", "Villa"], ["1+0", "08.03.2026", "Kuzey", "1", "40", "Stüdyo"]]), "merge");
    await fourPlaces(["KAT", "TARİH", "CEPHE", "TİP", "METRE", "ODA"]);
  });

  it("H6: Yerine Koy ve Veriyi Kaldır + yeniden yükleme yöneticinin sırasını korur; bir yüklemede olmayan CEPHE eski yerine döner", async () => {
    const C = ["TARİH", "CEPHE", "TİP", "METRE", "ODA", "KAT"];
    const cRows = B_ROWS.map(row => [row[0], "Güney", ...row.slice(1)]);
    await load(sheet(S, C, cRows));
    const mine = ["KAT", "CEPHE", "ODA", "TARİH", "TİP", "METRE"];
    await ok("sıra", setOrder(mine));
    await load(sheet(S, B, B_ROWS));
    await fourPlaces(["KAT", "ODA", "TARİH", "TİP", "METRE"]);
    await load(sheet(S, C, cRows));
    await fourPlaces(mine);
    await ok("kaldır", admin.del("/api/workspace/dataset?confirm=1"));
    await load(sheet(S, C, cRows));
    await fourPlaces(mine);
  });

  it("H7: hiç dizilmemiş sekmeye başka sıralı Excel sırayı değiştirmez; Excel'deki Sıraya Dön yeni dosyanın sırasını getirir", async () => {
    const other = ["KAT", "ODA", "METRE", "TİP", "TARİH"];
    await load(sheet(S, other, B_ROWS.map(row => [...row].reverse())));
    await fourPlaces(B);
    assert.deepEqual((await ok("dön", setOrder(null))).order, other);
    await fourPlaces(other);
  });

  it("H8: + Ekle seçilen sütunun sağına; TİP silikken dizilir, geri alınınca TARİH'in sağında; öbür sekmenin işlemi sırayı silmez", async () => {
    await load([sheet(S, B, B_ROWS), sheet("Arşiv", ["NO", "NOT"], [["1", "a"], ["2", "b"]])]);
    await ok("sıra", setOrder(["KAT", "TARİH", "TİP", "METRE", "ODA"]));
    await ok("ekle", admin.post("/api/workspace/columns/add", { tab: S, after: "ODA", name: "CEPHE" }));
    await fourPlaces(["KAT", "TARİH", "TİP", "METRE", "ODA", "CEPHE"]);
    await ok("ekle", admin.post("/api/workspace/columns/add", { tab: S, after: "KAT", name: "BLOK" }));
    await ok("ekle", admin.post("/api/workspace/columns/add", { tab: S, after: "KAT", name: "SİTE" }));
    await fourPlaces(["KAT", "SİTE", "BLOK", "TARİH", "TİP", "METRE", "ODA", "CEPHE"]);
    await ok("sil", admin.post("/api/workspace/columns/hide", { tab: S, column: "TİP" }));
    await ok("dizilir", setOrder(["METRE", "TARİH", "ODA", "KAT", "SİTE", "BLOK", "CEPHE"]));
    const { tab } = await ok("öbür sekme", admin.post("/api/workspace/columns/hide", { tab: "Arşiv", column: "NOT" }));
    await ok("öbür sekme", admin.post("/api/workspace/columns/unhide", { tab, column: "NOT" }));
    await fourPlaces(["METRE", "TARİH", "ODA", "KAT", "SİTE", "BLOK", "CEPHE"]);
    await ok("geri al", admin.post("/api/workspace/columns/unhide", { tab: S, column: "TİP" }));
    await fourPlaces(["METRE", "TARİH", "TİP", "ODA", "KAT", "SİTE", "BLOK", "CEPHE"]);
  });

  it("H9: başa alınan METRE yeni dosyada METREKARE olunca başta kalır; sekme adı değişimi sırayı korur", async () => {
    // Programın ad eşlemesi (lib/schema-map.mjs) değer örtüşmesi için en az üç ayrı değer ister: üçüncü satır onun için.
    const rows = [...B_ROWS, ["03.03.2026", "Ofis", "85", "2+1", "2"]];
    await load(sheet(S, B, rows));
    await ok("sıra", setOrder(["METRE", "TARİH", "TİP", "ODA", "KAT"]));
    await load(sheet(S, ["TARİH", "TİP", "METREKARE", "ODA", "KAT"], rows));
    await fourPlaces(["METREKARE", "TARİH", "TİP", "ODA", "KAT"]);
    await ok("ad", admin.post("/api/workspace/tabs/rename", { tab: S, name: "Satılık" }));
    assert.deepEqual((await view()).columns["Satılık"].order, ["METREKARE", "TARİH", "TİP", "ODA", "KAT"]);
  });

  it("H10: bütün Excel satırları silinir, yalnız ODA'lı kayıt kalır → bütün sütunlar durur", async () => {
    await add({ ODA: "2+1" });
    for (const row of (await view()).rows.filter(item => !item.__hofRecord)) await ok("sil", admin.post("/api/workspace/deleted", { caseKey: row.__hofKey }));
    const seen = await view();
    assert.equal(seen.rows.length, 1);
    await fourPlaces(B);
  });

  it("H11: değeri karttan yazılmış sütun yeni Excel'de yok → sütun ve değeri görünür", async () => {
    await load(sheet(S, ["DOSYA NO", ...B], B_ROWS.map((row, index) => [`2026/${index + 1}`, ...row])));
    await ok("kart", edit("2026/1", "KAT", "7"));
    await load(sheet(S, ["DOSYA NO", ...B.slice(0, 4)], B_ROWS.map((row, index) => [`2026/${index + 1}`, ...row.slice(0, 4)])));
    await fourPlaces(["DOSYA NO", ...B]);
    assert.equal((await rowBy("DOSYA NO", "2026/1")).KAT, "7");
  });
});

describe("sütun sırası: Google Sheets (MI-1)", () => {
  let csv;
  const url = "https://docs.google.com/spreadsheets/d/BAGLI/edit";
  const html = `<title>Takip - Google E-Tablolar</title><script>"gid":"0","name":"${S}"</script>`;
  const fetchImpl = async target => (String(target).includes("/edit") ? new Response(html, { status: 200 }) : new Response(csv, { status: 200, headers: { "content-type": "text/csv" } }));
  before(() => boot(null, { fetchImpl }));
  after(down);
  const text = (header, rows) => [header, ...rows].map(row => row.join(",")).join("\n");
  const N = ["DOSYA NO", ...B];
  const rows = B_ROWS.map((row, index) => [`2026/${index + 1}`, ...row]);

  it("H7: eşitleme hiç dizilmemiş sekmenin sırasını değiştirmez; yeni sütun soldaki komşusunun sağına; Sheets sırasına dönülür", async () => {
    csv = text(N, rows);
    const staged = await ok("stage", admin.post("/api/workspace/dataset/stage", { kind: "sheets", url }));
    await ok("bağla", admin.post("/api/workspace/dataset/commit", { stageId: staged.stageId, mode: "replace", link: true }));
    const tab = (await view()).tabs[0]?.title ?? "";
    const order = async () => (await view()).columns[tab].order;
    assert.deepEqual(await order(), N);
    const mixed = ["KAT", "CEPHE", "DOSYA NO", "ODA", "METRE", "TİP", "TARİH"];
    csv = text(mixed, rows.map(row => [row[5], "Güney", row[0], row[4], row[3], row[2], row[1]]));
    await ok("eşitle", admin.post("/api/workspace/dataset/sync"));
    assert.deepEqual(await order(), [...N, "CEPHE"], "KAT'ın sağı");
    // Eşitleme sürdükçe ayar yeniden yazılmaz, sıra durur.
    await ok("eşitle", admin.post("/api/workspace/dataset/sync"));
    assert.deepEqual(await order(), [...N, "CEPHE"]);
    assert.deepEqual((await ok("dön", admin.post("/api/workspace/columns/order", { tab, order: null }))).order, mixed);
  });
});

describe("kişi sütunu: alanı boş kayıt (EH-2, K8)", () => {
  beforeEach(() => boot(sheet(S, T, T_ROWS)));
  afterEach(down);
  const persons = async () => {
    const report = await people();
    return report.table.rows.map(row => row.name ?? row.cari).filter(Boolean).map(String).sort((a, b) => a.localeCompare(b, "tr"));
  };

  it("H12: yalnız SATICI'sı dolu kayıt, alanları sonradan dolan kayıt ve ikinci dolu kayıt kişi sütununu ALICI'dan ayırmaz", async () => {
    assert.equal((await insight()).primary.person, "ALICI");
    const base = JSON.stringify(await persons());
    assert.match(base, /ali yıldız|Ali Yıldız/i);
    const one = await add({ SATICI: "Kemal Aydın" });
    assert.equal((await insight()).primary.person, "ALICI", "tek alanlı kayıt");
    assert.doesNotMatch(JSON.stringify(await persons()), /Hasan Kurt|Kemal Aydın/i, "satıcılar kişi diye yazılmaz");
    await ok("dolar", edit(one.caseKey, "TUTAR", "500,00"));
    await ok("dolar", edit(one.caseKey, "VADE", "05.06.2026"));
    assert.equal((await insight()).primary.person, "ALICI", "alanları sonradan dolan kayıt");
    await add({ TARİH: "06.03.2026", ALICI: "Ali Yıldız", SATICI: "Naci Öz", VADE: "06.06.2026", TUTAR: "600,00" });
    assert.equal((await insight()).primary.person, "ALICI", "ALICI'yı tekrar eden ikinci kayıt tekilliği düşürse de");
    assert.doesNotMatch(JSON.stringify(await persons()), /Hasan Kurt|Naci Öz/i);
  });

  it("H12: hiç kaynak satırı yoksa bugünkü gibi elle eklenen kayıtlardan seçilir", async () => {
    await ok("kaldır", admin.del("/api/workspace/dataset?confirm=1"));
    for (const name of ["Kemal Aydın", "Naci Öz", "Rıza Tan"]) await add({ SATICI: name, TUTAR: "100,00" }, "");
    assert.equal((await insight()).primary.person, "SATICI");
  });

  it("H13: yöneticinin sırası çözümlemeye girmez — kişi, Veri Sağlığı, takvim ve tablo raporları birebir aynı", async () => {
    await add({ SATICI: "Kemal Aydın" });
    await add({ TARİH: "06.03.2026", ALICI: "Nil Er", SATICI: "Naci Öz", VADE: "06.06.2026", TUTAR: "600,00" });
    const snap = async () => {
      const { generatedAt, ms, ...analysis } = await insight();
      const dues = await ok("vade", admin.get("/api/workspace/dues"));
      const report = await people();
      return JSON.parse(JSON.stringify({ analysis, dues: dues.items ?? dues, rows: report.table.rows, totals: report.table.totals ?? null }));
    };
    const before = await snap();
    await ok("sıra", setOrder(["SATICI", "TARİH", "VADE", "TUTAR", "ALICI"]));
    assert.deepEqual((await view()).columns[S].order[0], "SATICI");
    assert.deepEqual(await snap(), before);
    await add({ SATICI: "Veysel Ün", TARİH: "07.03.2026", VADE: "07.06.2026", TUTAR: "700,00", ALICI: "Oya Gül" });
    assert.equal((await insight()).primary.person, "ALICI");
  });

  it("alanı boş kayıt Veri Sağlığı'nda 'kişi boş' diye sayılmaz (puan ve denetim sayısı bugünkü gibi)", async () => {
    const clean = (await insight()).quality;
    await add({ TARİH: "09.03.2026" });
    const quality = (await insight()).quality;
    assert.equal(quality.score, clean.score);
    assert.equal(quality.checked, clean.checked + 1, "yalnız yazılan TARİH hücresi denetlenir");
    assert.ok(!quality.issues.some(item => /empty-person/.test(item.id)), JSON.stringify(quality.issues.map(item => item.title)));
    const record = (await view()).rows.find(row => row.__hofRecord);
    await ok("boşaltılan kişi", edit(record.__hofKey, "ALICI", ""));
    assert.ok((await insight()).quality.issues.some(item => /empty-person/.test(item.id)), "karttan boşaltılan kişi eskisi gibi sayılır");
  });

  it("H14: boş alanlı kayıt varken yapılan düzeltme ve cari bağı, tutarı değişen yeni yüklemede kopmaz", async () => {
    await add({ SATICI: "Kemal Aydın" });
    const target = await rowBy("ALICI", "Veli Demir");
    await ok("düzeltme", edit(target.__hofKey, "TARİH", "22.03.2026"));
    const account = await ok("cari", admin.post("/api/workspace/accounts", { name: "Veli Demir", type: "customer", caseKey: target.__hofKey, caseTitle: "Veli Demir" }));
    await load(sheet(S, T, T_ROWS.map(row => (row[1] === "Veli Demir" ? [...row.slice(0, 4), "2.500,00"] : row))));
    const next = await rowBy("ALICI", "Veli Demir");
    assert.equal(next.TUTAR, "2.500,00");
    assert.notEqual(next.__hofKey, target.__hofKey, "anahtar değişti (taşıma gerçekten sınandı)");
    assert.equal(next.TARİH, "22.03.2026", "düzeltme taşındı");
    const id = account.id || account.account?.id;
    assert.equal(server.app.store.get("SELECT case_key AS k FROM accounts WHERE id = ?", id).k, next.__hofKey, "cari bağı taşındı");
  });
});

describe("Kayıt Adı (MI-3)", () => {
  const E = ["TARİH", "ADRES", "MÜLK SAHİBİ", "TELEFON"];
  const E_ROWS = [["01.03.2026", "Lale Sok. 1", "Ayşe Kaya", "0532 111 22 33"], ["02.03.2026", "Gül Sok. 2", "Fatma Şen", "0533 111 22 33"], ["03.03.2026", "Nar Sok. 3", "Zeki Alp", "0534 111 22 33"]];
  beforeEach(() => boot(sheet(S, E, E_ROWS)));
  afterEach(down);
  const store = () => server.app.store;

  it("H15 + H23: personel formdan ad yazar; sütun tabloda sonda, formda yalnız en üstte; kişi değişmez, arama satırında ad var", async () => {
    assert.deepEqual(await formOf().then(({ columns, name }) => ({ columns, name })), { columns: E, name: NAME });
    const created = await add({ [NAME]: "Köşe Portföy Deniz Manzaralı", "MÜLK SAHİBİ": "Leyla Mert", ADRES: "Çam Sok. 9" });
    await fourPlaces([...E, NAME], { name: NAME });
    const row = (await view()).rows.find(item => item.__hofKey === created.caseKey);
    assert.equal(row[NAME], "Köşe Portföy Deniz Manzaralı");
    assert.equal(row["MÜLK SAHİBİ"], "Leyla Mert");
    assert.equal(row.ADRES, "Çam Sok. 9");
    assert.equal(row.__hofName, undefined, "iç alan ekrana gitmez");
    const analysis = await insight();
    assert.equal(analysis.primary.person, "MÜLK SAHİBİ");
    assert.ok(!analysis.columns.some(item => item.column === NAME), "çözümleme Kayıt Adı'nı görmez");
    const table = await excelOf();
    assert.equal(table.find(line => line.includes("Leyla Mert")).at(-1), "Köşe Portföy Deniz Manzaralı");
    assert.ok((await reportOf()).rows.some(line => line.at(-1) === "Köşe Portföy Deniz Manzaralı"));
    await ok("sil", admin.post("/api/workspace/deleted", { caseKey: created.caseKey }));
    const trash = await ok("silinenler", admin.get("/api/admin/trash"));
    assert.equal(trash.find(item => item.kind === "row").title, "Köşe Portföy Deniz Manzaralı", "H23");
  });

  it("H15: ADI / kişi sütunu olan tabloda ad o sütunlara kaymaz (Excel satırına karttan yazılınca da)", async () => {
    await load(sheet(S, ["NO", "ADI", "SOYADI"], [["1", "Ali", "Kaya"], ["2", "Veli", "Demir"], ["3", "Can", "Er"]]));
    const row = await rowBy("ADI", "Veli");
    await ok("boş ad işaretlemez", edit(row.__hofKey, NAME, ""));
    assert.equal((await rowBy("NO", "2")).ADI, "Veli", "boş ad ADI'nı silmez");
    assert.equal((await view()).columns[S].name, "");
    await ok("ad", edit(row.__hofKey, NAME, "Sarı Dükkân"));
    const next = await rowBy("NO", "2");
    assert.deepEqual([next.ADI, next.SOYADI, next[NAME]], ["Veli", "Demir", "Sarı Dükkân"]);
    await fourPlaces(["NO", "ADI", "SOYADI", NAME], { name: NAME });
  });

  it("H16: 80 karakter olur, 81 karakter 400 (kırpılmaz); ad boşaltılınca sütun durur, ad kalkar", async () => {
    const row = await rowBy("ADRES", "Gül Sok. 2");
    await ok("80", edit(row.__hofKey, NAME, "x".repeat(80)));
    assert.equal((await rowBy("ADRES", "Gül Sok. 2"))[NAME], "x".repeat(80));
    const long = await edit(row.__hofKey, NAME, "y".repeat(81));
    assert.equal(long.status, 400);
    assert.match(long.data.error, /Kayıt Adı en çok 80 karakter olabilir\./);
    assert.equal((await staff.post("/api/workspace/records", { sheet: S, values: { [NAME]: "z".repeat(81), ADRES: "a" } })).status, 400);
    assert.equal((await rowBy("ADRES", "Gül Sok. 2"))[NAME], "x".repeat(80), "eski ad durur");
    await ok("boşalt", edit(row.__hofKey, NAME, ""));
    assert.equal(String((await rowBy("ADRES", "Gül Sok. 2"))[NAME] ?? ""), "");
    assert.equal((await view()).columns[S].name, NAME);
  });

  it("H18: Excel'in KAYIT ADI (ve ADI) sütunu varken ad KAYIT ADI'na yazılır, ADI değişmez, ikinci sütun açılmaz", async () => {
    const K = ["NO", "ADI", "KAYIT ADI"];
    await load(sheet(S, K, [["1", "Ali", "Eski Ad"], ["2", "Veli", ""], ["3", "Can", ""]]));
    assert.deepEqual(await formOf().then(({ columns, name }) => ({ columns, name })), { columns: ["NO", "ADI"], name: "KAYIT ADI" });
    await ok("ad", edit((await rowBy("NO", "2")).__hofKey, NAME, "Yeni Ad"));
    const created = await add({ [NAME]: "Formdan", NO: "4" });
    const rows = (await view()).rows;
    const line = no => rows.find(row => row.NO === no);
    assert.deepEqual([line("2").ADI, line("2")["KAYIT ADI"], line("4")["KAYIT ADI"], line("1")["KAYIT ADI"]], ["Veli", "Yeni Ad", "Formdan", "Eski Ad"]);
    assert.equal(line("4").__hofKey, created.caseKey);
    await fourPlaces(K, { name: "KAYIT ADI" });
  });

  it("H18: görünen adı 'Kayıt Adı' yapılmış sütun ad sütunudur", async () => {
    await ok("ad", admin.put("/api/workspace/columns", { columns: { ADRES: "Kayıt Adı" } }));
    await ok("ad", edit((await rowBy("MÜLK SAHİBİ", "Zeki Alp")).__hofKey, NAME, "Yeni"));
    assert.equal((await rowBy("MÜLK SAHİBİ", "Zeki Alp")).ADRES, "Yeni");
    assert.equal((await view()).columns[S].name, "ADRES");
  });

  it("H19: ad yazıldıktan sonra Excel'e KAYIT ADI gelir → tek sütun, yazılan adlar (kayıt + düzeltme) durur", async () => {
    await ok("ad", edit((await rowBy("MÜLK SAHİBİ", "Fatma Şen")).__hofKey, NAME, "Karttan"));
    await add({ [NAME]: "Formdan", "MÜLK SAHİBİ": "Leyla Mert" });
    await load(sheet(S, [...E, "KAYIT ADI"], E_ROWS.map((row, index) => [...row, index === 2 ? "Excelden" : ""])));
    const rows = (await view()).rows;
    const nameOf = person => rows.find(row => row["MÜLK SAHİBİ"] === person)["KAYIT ADI"];
    assert.deepEqual([nameOf("Fatma Şen"), nameOf("Leyla Mert"), nameOf("Zeki Alp")], ["Karttan", "Formdan", "Excelden"]);
    assert.ok(rows.every(row => !(NAME in row)), "ikinci sütun yok");
    await fourPlaces([...E, "KAYIT ADI"], { name: "KAYIT ADI" });
  });

  it("H20: Excel'e Aktar → Yerine Koy ve yeni sayfa: adlar kendi kaydında; kişi ve Veri Sağlığı aynı", async () => {
    for (const [person, name] of [["Ayşe Kaya", "Bir"], ["Fatma Şen", "İki"], ["Zeki Alp", "Üç"]]) await ok("ad", edit((await rowBy("MÜLK SAHİBİ", person)).__hofKey, NAME, name));
    const before = await insight();
    const matrix = await excelOf();
    assert.deepEqual(matrix[0], [...E, NAME]);
    // Tarih hücresi dosyada Excel gün sayısıdır; yükleme penceresi onu gg.aa.yyyy okur (burada yalnız sunucu sınanır, dönüşüm testte).
    for (const line of matrix.slice(1)) line[0] = new Date(Date.UTC(1899, 11, 30) + Number(line[0]) * 864e5).toISOString().slice(0, 10).split("-").reverse().join(".");
    assert.deepEqual(matrix.slice(1).map(line => line[0]), E_ROWS.map(row => row[0]));
    const check = async tab => {
      const seen = await view();
      const names = Object.fromEntries(seen.rows.map(row => [row["MÜLK SAHİBİ"], row[NAME]]));
      assert.deepEqual(names, { "Ayşe Kaya": "Bir", "Fatma Şen": "İki", "Zeki Alp": "Üç" });
      assert.equal(seen.columns[tab].name, NAME);
      const now = await insight();
      assert.equal(now.primary.person, "MÜLK SAHİBİ");
      assert.deepEqual(now.quality.issues.map(item => item.title), before.quality.issues.map(item => item.title));
      assert.deepEqual([now.quality.score, now.quality.checked, now.quality.passed], [before.quality.score, before.quality.checked, before.quality.passed]);
      assert.ok(!now.columns.some(item => item.column === NAME));
    };
    await load(sheet(S, matrix[0], matrix.slice(1)));
    await check(S);
    await load(sheet("Yeni", matrix[0], matrix.slice(1)), "session", { name: "Yeni Sayfa" });
    await check("Yeni");
  });

  it("H21: 3 adlı sütunda × Sil 3 dolu hücre söyler, ad ve kutu kalkar; Silinenler'den geri gelince hepsi yerinde", async () => {
    for (const person of ["Ayşe Kaya", "Fatma Şen", "Zeki Alp"]) await ok("ad", edit((await rowBy("MÜLK SAHİBİ", person)).__hofKey, NAME, `Ad ${person}`));
    assert.equal((await ok("sil", admin.post("/api/workspace/columns/hide", { tab: S, column: NAME }))).filled, 3);
    await fourPlaces(E);
    assert.equal((await formOf()).name, "", "kutu yok");
    assert.ok((await view()).rows.every(row => !(NAME in row) && !("__hofName" in row)));
    const item = (await ok("silinenler", admin.get("/api/admin/trash"))).find(entry => entry.kind === "column");
    assert.match(item.detail, /3 kayıtta bilgi vardı/);
    await ok("geri", admin.post("/api/admin/trash/restore", { id: item.id }));
    await fourPlaces([...E, NAME], { name: NAME });
    assert.equal((await rowBy("MÜLK SAHİBİ", "Zeki Alp"))[NAME], "Ad Zeki Alp");
  });

  it("ad kişi / Vade Takip / Tablodaki Kişiler'e girmez; Veri Sağlığı'nın kayıt listesi adı yazar; raporların Kayıt sütunu adı yazar", async () => {
    const row = await rowBy("MÜLK SAHİBİ", "Zeki Alp");
    await ok("boş kişi", edit((await rowBy("MÜLK SAHİBİ", "Fatma Şen")).__hofKey, "MÜLK SAHİBİ", ""));
    const blank = (await view()).rows.find(item => item.ADRES === "Gül Sok. 2");
    await ok("ad", edit(blank.__hofKey, NAME, "Adsız Köşe"));
    const analysis = await insight();
    const issue = analysis.quality.issues.find(item => /empty-person/.test(item.id));
    assert.equal(issue.items[0].title, "Adsız Köşe");
    await ok("ad", edit(row.__hofKey, NAME, "Nar Evi"));
    store().run("INSERT INTO case_documents (id, case_key, case_title, name, kind, mime, size, sha256, created_by, created_at) SELECT 'belge-1', ?, '', 'tapu.pdf', 'Tapu', 'application/pdf', 10, 'x', id, '2026-03-05T10:00:00.000Z' FROM users LIMIT 1", row.__hofKey);
    const docs = await ok("belgeler", admin.get("/api/workspace/report-center/belgeler"));
    assert.equal(docs.rows[0][1], "Nar Evi");
  });
});

describe("WhatsApp numarası (EH-1)", () => {
  // İstemci betiğinin kendi işlevi (hof-workspace.js): yardımcılarıyla birlikte kaynaktan alınır.
  const source = readFileSync(new URL("../client/assets/hof-workspace.js", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  const start = Math.max(0, source.search(/  const (?:turkishPhone|extractPhones) = /));
  const extractPhones = new Function(`${source.slice(start, source.indexOf("  const openWhatsApp"))}\nreturn extractPhones;`)();
  const TR = "905001112233";

  it("H24: yurt dışı numara rakamlarıyla olduğu gibi; ülke kodu atılıp Türk cebi sayılmaz", () => {
    for (const [text, expected] of [
      ["+49 1512 3456789", "4915123456789"],
      ["+1 (505) 123-4567", "15051234567"],
      ["0049 1512 3456789", "4915123456789"],
      ["+44 7500 123456", "447500123456"],
      ["Tel:0049 1512 3456789", "4915123456789"],
      ["+53 5001 1122", "5350011122"],
    ]) assert.deepEqual(extractPhones(text), [expected], text);
  });

  it("H25: Türk cebinin her yazılışı; önünde tutar ya da saat olsa da", () => {
    const forms = ["0500 111 22 33", "500 111 22 33", "05001112233", "5001112233", "+90 500 111 22 33", "+905001112233", "0090 500 111 22 33", "90 500 111 22 33", "0(500) 111 22 33", "0500-111-22-33", "0500.111.22.33", "+0500 111 22 33", "+500 111 22 33", "+5001112233", "00500 111 22 33"];
    for (const form of forms) {
      assert.deepEqual(extractPhones(form), [TR], form);
      for (const lead of ["1.250,00 ", "09:00 ", "1.250,00\n", "Tel: "]) assert.deepEqual(extractPhones(lead + form), [TR], lead + form);
    }
  });

  it("H26: ilk numara soldakidir; sabit hat numara sayılmaz; satır sonu numarayı birleştirmez", () => {
    assert.deepEqual(extractPhones("+49 1512 3456789 / 0500 111 22 33"), ["4915123456789", TR]);
    assert.deepEqual(extractPhones("0500 111 22 33 / +49 1512 3456789"), [TR, "4915123456789"]);
    assert.deepEqual(extractPhones("+49 1512 3456789 - 0500 111 22 33"), ["4915123456789", TR]);
    assert.deepEqual(extractPhones("0212 555 11 22"), []);
    assert.deepEqual(extractPhones("+90 212 555 11 22"), []);
    assert.deepEqual(extractPhones("+49 1512 3456789\n12"), ["4915123456789"]);
    assert.deepEqual(extractPhones("0500 111 22 33 · 0500 111 22 33"), [TR]);
    assert.deepEqual(extractPhones(""), []);
  });
});
