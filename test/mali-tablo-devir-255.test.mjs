// 2.5.5 tablo-2 H1 / H3: devredilmiş dosyada geçen yılın kârı (590 / 591) Bilanço'da "Geçmiş Yıllar" altında, YIL BAŞINA AYRI satırda; dönem kaleminde yalnız içinde bulunulan yıl.
//   Karar metinleri: S-1 = A ("590 / 591 aynen açılır, yeni yıl Bilanço'sunda "Geçmiş Yıllar" altında ayrı satırda görünür"), S-DKDV-1 = B (yıl içindeki Açılış Eşleştirme'nin 590'ı O YILIN
//   kârıdır), S174 = A (ters kaydın satırı ASIL fişin yılına aittir). Toplamlar DEĞİŞMEZ.
// BEKLENENLER ELLE (ders 5): 2026 kârı 5.000 (Kasa girişi), Ocak 2027 kârı 1.000 → 31.01.2027: Geçmiş Yıllar Kârları 5.000, Dönem Net Kârı 1.000. Veri programın API'sinden (ders 17); devir
// programın kendi Yeni Yıla Devret yolu; H1-12'de 2.5.4'ün GERÇEK koduyla. Saat sahte (ders 13).
// DERS 59 — hangi yanlış kod bu testi geçerdi? Payı yalnız V.D'ye ekleyip V.F'den düşmeyen: toplam 11.000 · V.F'yi hep Gelir Tablosu'na eşitleyen: H1-5 (12.300) ve H1-8 (1.400) · tersi kendi
//   yılına yazan: H1-7'de V.F −10.000 · yılı fişin yılı sayan (devrin Açılış Fişi 01.01.2027): satır (2027) · iki yılı tek satırda birleştiren: H1-3, H1-9 · 591'i kâr kalemine yazan: H1-2.
// Eski kodda (1a52d95f9) kırmızı: V.F 6.000 ve altında yalnız 590 satırı; H1-4 iki kodda da yeşil.
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { bootVersion, tagsAvailable } from "./guvenilirlik/surumler.mjs";
import { lockAndWait } from "./fixtures/donma-bekle.mjs";
import { ROOT, at, boot, must, restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { YIL, bitir, oturum, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { RC, rowOf } from "./fixtures/mali-tablo-255.mjs";
import { pdfText, xlsxRows } from "./fixtures/rapor-dosya-oku.mjs";
import { removeTestDir } from "./helpers.mjs";

const FS = "/api/workspace/financial-statements";
const ESKI = "v2.5.4";
const KAR = "Geçmiş Yıllar Kârları";
const ZARAR = "Geçmiş Yıllar Zararları (−)";
const DONEM = "Dönem Net Kârı (Zararı)";
const KAPANMAMIS = "Geçmiş Yıllar Kârları (Zararları) — Kapanmamış";
const saat = day => ({ time: `${day}T10:00:00+03:00`, fixed: true });
const DEVIR = saat("2027-01-05");
const SUBAT = "2027-02-05T10:00:00+03:00";
let seq = 0;
const rid = () => `t2-devir-${process.pid}-${String(++seq).padStart(6, "0")}`;

const kasa = (api, company, kind, amount, date) => must(`kasa ${date}`, api.post(at("/api/workspace/cash", company), { kind, amount: String(amount), method: "cash", date, description: "Danışmanlık" }));
const acilis = (api, company, date = "2026-01-01") => must("kasa açılışı", api.post(at("/api/workspace/cash/opening", company), { amount: "50.000", date }));
const esle = (api, date, lines) => must("Açılış Eşleştirme", api.post("/api/admin/ledger/opening-match", { requestId: rid(), date, confirm: true, lines }));
const ters = (api, id, date) => must("ters kayıt", api.post(`/api/admin/ledger/vouchers/${id}/reverse`, { requestId: rid(), date }));
const rapor = (api, day, company = ROOT) => must(`bilanço ${day}`, api.get(at(`${RC}/bilanco?to=${day}`, company)));
const sayi = text => Number(String(text).replace(/[^\d,-]/g, "").replace(",", "."));
/** Kalemin kendi satırı ve altındaki hesap satırları: [Hesap, Kalem, Önceki, Cari, düğmenin hesabı]; kalem yazılmamışsa []. */
function kalem(data, ad) {
  const start = data.rows.findIndex((row, index) => row[1] === ad && data.rowMarks[index] === "kalem");
  if (start < 0) return [];
  let end = start + 1;
  while (end < data.rows.length && ["hesap", "alt"].includes(data.rowMarks[end])) end += 1;
  return data.rows.slice(start, end).map((row, index) => [row[0], row[1], sayi(row[2]), sayi(row[3]), data.rowLinks?.[start + index]?.hesap || ""]);
}
const alt = (data, name) => data.footers.find(row => row[1] === name)?.slice(2).map(sayi);
/** Aktif = Pasif; hesap başına defter = bilanço; dönem kalemi = altındaki satırların toplamı. */
async function tutarli(api, day, data, company = ROOT) {
  assert.deepEqual(alt(data, "Aktif Toplamı"), alt(data, "Pasif Toplamı"), `${day}: Aktif = Pasif`);
  const out = await must("bilanço (ham)", api.get(at(`${FS}/balance-sheet?date=${day}`, company)));
  assert.equal(out.toplamlar.farkMinor, 0);
  for (const row of out.accounts) if (row.hesap !== "153") assert.equal(row.bilancoMinor, row.defterMinor, `${day} ${row.hesap}: defter = bilanço`);
  for (const ad of [KAR, ZARAR, DONEM]) {
    const [head, ...rows] = kalem(data, ad);
    if (!head || !rows.length) continue;
    const mains = rows.filter(row => !row[0].includes("."));
    for (const column of [2, 3]) assert.equal(mains.reduce((sum, row) => sum + row[column], 0), head[column], `${day} ${ad}: satırlar kaleme toplanır`);
  }
  return out;
}
/** 2026 kârı 5.000 → devir → Ocak 2027 kârı 1.000 iken 31.01.2027 (H1-1). */
const H1_1 = { donem: [["", DONEM, 5000, 1000, ""], ["590", "Dönem Net Kârı", 5000, 0, ""], ["", "Gelir Tablosu Sonucu", 0, 1000, ""]], kar: [["", KAR, 0, 5000, ""], ["590", "Önceki Yıl Kârı — Dağıtılmamış (2026)", 0, 5000, "590"]] };

describe("2.5.5 tablo-2 H1 — devredilmiş dosyada geçen yılın kârı", () => {
  let ctx;
  let api;
  const co = {};
  before(async () => {
    ctx = await boot({ now: DEVIR, maxCompanies: 10 });
    api = ctx.api;
    co.kar = ROOT;
    for (const [key, name] of [["zarar", "Zararlı Şirket"], ["iki", "İki Yıl Kârlı"], ["ikiZarar", "İki Yıl Zararlı"]]) co[key] = (await must(name, api.post("/api/companies", { name }))).company.id;
    await acilis(api, co.kar);
    await kasa(api, co.kar, "in", 5000, "2026-06-10");
    await acilis(api, co.zarar);
    await kasa(api, co.zarar, "out", 3000, "2026-06-10");
    await acilis(api, co.iki, "2025-01-01");
    await kasa(api, co.iki, "in", 700, "2025-06-10");
    await kasa(api, co.iki, "in", 5000, "2026-06-10");
    await acilis(api, co.ikiZarar, "2025-01-01");
    await kasa(api, co.ikiZarar, "out", 300, "2025-06-10");
    await kasa(api, co.ikiZarar, "out", 3000, "2026-06-10");
    // 001 en son: devri program yeniden açılınca devreye girer (o ana kadar şirket kapalı).
    for (const company of Object.values(co).reverse()) {
      const { job } = await takas(api, { company });
      assert.equal(job.state, "done", `${company} devri: ${JSON.stringify(job.nedenler || job.error || job).slice(0, 600)}`);
    }
    ctx = await restart(ctx, { now: saat("2027-02-05") });
    api = ctx.api;
    for (const company of Object.values(co)) await kasa(api, company, "in", 1000, "2027-01-10");
  });
  after(() => ctx?.server.close());

  it("H1-1: 31.01.2027 — Geçmiş Yıllar Kârları 5.000 (2026), Dönem Net Kârı 1.000 = Ocak Gelir Tablosu; Aktif = Pasif", async () => {
    const data = await rapor(api, "2027-01-31");
    assert.deepEqual(kalem(data, DONEM), H1_1.donem);
    assert.deepEqual(kalem(data, KAR), H1_1.kar);
    assert.deepEqual([kalem(data, ZARAR), kalem(data, KAPANMAMIS)], [[], []]);
    assert.deepEqual(alt(data, "Aktif Toplamı"), [55000, 56000]);
    const out = await tutarli(api, "2027-01-31", data);
    const profit = await must("Ocak", api.get(`${FS}/income-statement?from=2027-01-01&to=2027-01-31`));
    assert.equal(profit.subtotals.donemNetKari, 100000);
    assert.equal(out.accounts.find(row => row.hesap === "590").defterMinor, -500000);
  });

  it("H1-13: ekran, PDF ve Excel aynı satırlar", async () => {
    const pdf = pdfText((await api.raw("GET", `${RC}/bilanco/pdf?to=2027-01-31`)).buffer).replace(/\s+/g, " ");
    const at = [KAR, "Önceki Yıl Kârı — Dağıtılmamış (2026)", DONEM, "Gelir Tablosu Sonucu"].map(text => pdf.indexOf(text));
    assert.ok(at.every(index => index > 0) && at.every((index, i) => !i || index > at[i - 1]), `PDF sırası ${at}`);
    const rows = xlsxRows((await api.raw("GET", `${RC}/bilanco/xlsx?to=2027-01-31`)).buffer);
    const find = ad => rows.filter(row => row[1] === ad).map(row => row.slice(2, 4));
    assert.deepEqual([find("Önceki Yıl Kârı — Dağıtılmamış (2026)"), find(DONEM), find("Gelir Tablosu Sonucu"), find("Dönem Net Kârı")], [[[0, 5000]], [[5000, 1000]], [[0, 1000]], [[5000, 0]]]);
  });

  it("H1-2: 2026 zararı 3.000 → Geçmiş Yıllar Zararları −3.000, Dönem Net Kârı 1.000", async () => {
    const data = await rapor(api, "2027-01-31", co.zarar);
    assert.deepEqual(kalem(data, ZARAR), [["", ZARAR, 0, -3000, ""], ["591", "Önceki Yıl Zararı (2026)", 0, -3000, "591"]]);
    assert.deepEqual(kalem(data, DONEM), [["", DONEM, -3000, 1000, ""], ["591", "Dönem Net Zararı (−)", -3000, 0, ""], ["", "Gelir Tablosu Sonucu", 0, 1000, ""]]);
    assert.deepEqual(kalem(data, KAR), []);
    await tutarli(api, "2027-01-31", data, co.zarar);
  });

  it("H1-3 / H3: 2025 kârı 700 + 2026 kârı 5.000 → 5.700 iki ayrı satırda; 570.2025 '2025 Yılı Kârı' (zararda 580.2025); hesap seçicisinde de", async () => {
    const data = await rapor(api, "2027-01-31", co.iki);
    assert.deepEqual(kalem(data, KAR), [
      ["", KAR, 700, 5700, ""], ["570", "Geçmiş Yıllar Kârları", 700, 700, "570"], ["570.2025", "2025 Yılı Kârı", 700, 700, "570.2025"], ["590", "Önceki Yıl Kârı — Dağıtılmamış (2026)", 0, 5000, "590"],
    ]);
    assert.deepEqual(kalem(data, DONEM), H1_1.donem);
    await tutarli(api, "2027-01-31", data, co.iki);
    const loss = await rapor(api, "2027-01-31", co.ikiZarar);
    assert.deepEqual(kalem(loss, ZARAR), [
      ["", ZARAR, -300, -3300, ""], ["580", "Geçmiş Yıllar Zararları (−)", -300, -300, "580"], ["580.2025", "2025 Yılı Zararı", -300, -300, "580.2025"], ["591", "Önceki Yıl Zararı (2026)", 0, -3000, "591"],
    ]);
    const choices = async company => (await must("katalog", api.get(at(RC, company)))).choices.glAccount.filter(([code]) => /^5[78]0\./.test(code));
    assert.deepEqual(await choices(co.iki), [["570.2025", "570.2025 2025 Yılı Kârı"]]);
    assert.deepEqual(await choices(co.ikiZarar), [["580.2025", "580.2025 2025 Yılı Zararı"]]);
    assert.deepEqual(await choices(co.kar), [], "fişi olmayan yılın adı uydurulmaz");
    const ledger = await must("büyük defter", api.get(at(`${RC}/buyuk-defter?glAccount=570.2025&from=2027-01-01&to=2027-01-31`, co.iki)));
    assert.match(ledger.subtitle, /^570\.2025 2025 Yılı Kârı · /);
  });

  it("H1-4: devredilen yılın kendi arşivi DEĞİŞMEZ — 31.12.2026'da 590 dönem kaleminde, 30.06.2026'da hesaplanmış sonuç", async () => {
    const end = await rapor(api, "2026-12-31");
    assert.deepEqual([kalem(end, DONEM), kalem(end, KAR)], [[["", DONEM, 0, 5000, ""], ["590", "Dönem Net Kârı", 0, 5000, ""]], []]);
    const half = await rapor(api, "2026-06-30");
    assert.deepEqual([kalem(half, DONEM), kalem(half, KAR)], [[["", DONEM, 0, 5000, ""]], []]);
  });

  it("H1-8: devirli dosyada 10.01.2027 tarihli Açılış Eşleştirme'nin 400'ü 2027'nin kârıdır → 1.400; iki 590 satırında da düğme yok; ters kaydedilince eski hâl", async () => {
    const { voucher } = await esle(api, "2027-01-10", [{ account: "590", side: "credit", amount: "400" }]);
    const data = await rapor(api, "2027-01-31");
    assert.deepEqual(kalem(data, DONEM), [["", DONEM, 5000, 1400, ""], ["590", "Dönem Net Kârı", 5000, 400, ""], ["", "Gelir Tablosu Sonucu", 0, 1000, ""]]);
    assert.deepEqual(kalem(data, KAR), [["", KAR, 0, 5000, ""], ["590", "Önceki Yıl Kârı — Dağıtılmamış (2026)", 0, 5000, ""]]);
    await tutarli(api, "2027-01-31", data);
    await ters(api, voucher.id, "2027-01-10");
    const again = await rapor(api, "2027-01-31");
    assert.deepEqual([kalem(again, DONEM), kalem(again, KAR)], [H1_1.donem, H1_1.kar]);
  });

  it("H1-10: Ocak kilitlenince (donmuş defter) aynı satırlar, aynı sayılar", async () => {
    const open = await rapor(api, "2027-01-31");
    await lockAndWait(api.client, "2027-01-31");
    assert.equal(ctx.app.ledger.snapshots.state().coverage, "2027-01-31", "ön koşul: Ocak donmuş");
    const frozen = await rapor(api, "2027-01-31");
    assert.deepEqual([frozen.rows, frozen.rowLinks, frozen.footers], [open.rows, open.rowLinks, open.footers]);
    assert.deepEqual([kalem(frozen, DONEM), kalem(frozen, KAR)], [H1_1.donem, H1_1.kar]);
    await tutarli(api, "2027-01-31", frozen);
  });

  it("H1-9: devir yapılmadan 31.01.2028 — 5.000 hâlâ (2026); 2027'nin sonucu 'Kapanmamış'ta; dönem kaleminde yalnız Ocak 2028", async () => {
    ctx.server.clock.set("2028-02-05T10:00:00+03:00");
    await kasa(api, ROOT, "in", 250, "2028-01-10");
    const data = await rapor(api, "2028-01-31");
    assert.deepEqual(kalem(data, KAR), [["", KAR, 5000, 5000, ""], ["590", "Önceki Yıl Kârı — Dağıtılmamış (2026)", 5000, 5000, "590"]]);
    assert.deepEqual(kalem(data, KAPANMAMIS), [["", KAPANMAMIS, 0, 1000, ""], ["", KAR, 0, 1000, ""]]);
    assert.deepEqual(kalem(data, DONEM), [["", DONEM, 1000, 250, ""]]);
    await tutarli(api, "2028-01-31", data);
    // İki ayrı yılın payı aynı kalemde: 2027 içindeki Açılış Eşleştirme'nin 400'ü 2028'in tablosunda (2027) satırındadır, 2026'nınkiyle birleşmez; hesabın defteri 5.400 → düğme yok.
    await esle(api, "2027-06-01", [{ account: "590", side: "credit", amount: "400" }]);
    const both = await rapor(api, "2028-01-31");
    assert.deepEqual(kalem(both, KAR), [["", KAR, 5000, 5400, ""], ["590", "Önceki Yıl Kârı — Dağıtılmamış (2026)", 5000, 5000, ""], ["590", "Önceki Yıl Kârı — Dağıtılmamış (2027)", 0, 400, ""]]);
    assert.deepEqual(kalem(both, DONEM), [["", DONEM, 1400, 250, ""], ["590", "Dönem Net Kârı", 400, 0, ""], ["", "Gelir Tablosu Sonucu", 1000, 250, ""]]);
    await tutarli(api, "2028-01-31", both);
  });
});

describe("2.5.5 tablo-2 H1 — devredilmemiş dosyada Açılış Eşleştirme'nin 590'ı", () => {
  let ctx;
  let api;
  let voucher;
  before(async () => {
    ctx = await boot({ now: { time: SUBAT, fixed: true } });
    api = ctx.api;
    await acilis(api, ROOT, "2026-02-01");
    voucher = (await esle(api, "2026-02-01", [{ account: "500", side: "credit", amount: "40.000" }, { account: "590", side: "credit", amount: "10.000" }])).voucher;
    await kasa(api, ROOT, "in", 2300, "2026-06-10");
    await kasa(api, ROOT, "in", 600, "2027-01-10");
  });
  after(() => ctx?.server.close());

  it("H1-5: 31.12.2026 — 590'ın 10.000'i 2026'nın kârıdır (S-DKDV-1 = B): 12.300 = 10.000 + Gelir Tablosu Sonucu 2.300", async () => {
    const data = await rapor(api, "2026-12-31");
    assert.deepEqual(kalem(data, DONEM), [["", DONEM, 0, 12300, ""], ["590", "Dönem Net Kârı", 0, 10000, "590"], ["", "Gelir Tablosu Sonucu", 0, 2300, ""]]);
    assert.deepEqual(kalem(data, KAR), []);
    await tutarli(api, "2026-12-31", data);
  });

  it("H1-6: 31.01.2027, devir yok — 10.000 Geçmiş Yıllar Kârları'nda (2026), 2.300 'Kapanmamış'ta, dönem kaleminde yalnız Ocak", async () => {
    const data = await rapor(api, "2027-01-31");
    assert.deepEqual(kalem(data, KAR), [["", KAR, 0, 10000, ""], ["590", "Önceki Yıl Kârı — Dağıtılmamış (2026)", 0, 10000, "590"]]);
    assert.deepEqual(kalem(data, KAPANMAMIS), [["", KAPANMAMIS, 0, 2300, ""], ["", KAR, 0, 2300, ""]]);
    assert.deepEqual(kalem(data, DONEM), [["", DONEM, 12300, 600, ""], ["590", "Dönem Net Kârı", 10000, 0, ""], ["", "Gelir Tablosu Sonucu", 2300, 600, ""]]);
    await tutarli(api, "2027-01-31", data);
  });

  it("H1-7: fiş 10.01.2027'de ters kaydedilir (S174 = A: satırı 2026'nındır) — 590 net 0: ne Geçmiş Yıllar'da satır ne dönem kaleminde −10.000", async () => {
    await ters(api, voucher.id, "2027-01-10");
    const data = await rapor(api, "2027-01-31");
    assert.deepEqual(kalem(data, KAR), []);
    assert.deepEqual(kalem(data, DONEM), [["", DONEM, 12300, 600, ""], ["590", "Dönem Net Kârı", 10000, 0, "590"], ["", "Gelir Tablosu Sonucu", 2300, 600, ""]]);
    assert.equal(rowOf(data, "590")[3], "0,00 TL");
    await tutarli(api, "2027-01-31", data);
  });
});

describe("2.5.5 tablo-2 H1-11 — Devri Yenile", () => {
  let ctx;
  after(() => ctx?.server.close());
  it("2026 kârı 5.000 → 4.500 düzeltilince Geçmiş Yıllar Kârları 4.500, dönem kalemi 1.000 kalır", async () => {
    ctx = await boot({ now: DEVIR });
    const { api } = ctx;
    const company = (await must("002", api.post("/api/companies", { name: "Yenilenen Şirket" }))).company.id;
    await acilis(api, company);
    await kasa(api, company, "in", 5000, "2026-06-10");
    const { job } = await takas(api, { company });
    assert.equal(job.state, "done", JSON.stringify(job.nedenler || job).slice(0, 600));
    await kasa(api, company, "in", 1000, "2027-01-04");
    const before = await rapor(api, "2027-01-05", company);
    assert.deepEqual([kalem(before, DONEM), kalem(before, KAR)], [H1_1.donem, H1_1.kar]);
    const session = await yenileBaslat(api, company);
    await must("Aralık gideri", api.post(oturum("/api/workspace/cash", company, session), { kind: "out", amount: "500", method: "cash", date: "2026-12-20", description: "Unutulan gider" }));
    const done = await bitir(api, session);
    assert.equal(done.state, "done", JSON.stringify(done.nedenler || done).slice(0, 900));
    const data = await rapor(api, "2027-01-05", company);
    assert.deepEqual(kalem(data, KAR), [["", KAR, 0, 4500, ""], ["590", "Önceki Yıl Kârı — Dağıtılmamış (2026)", 0, 4500, "590"]]);
    assert.deepEqual(kalem(data, DONEM), [["", DONEM, 4500, 1000, ""], ["590", "Dönem Net Kârı", 4500, 0, ""], ["", "Gelir Tablosu Sonucu", 0, 1000, ""]]);
    await tutarli(api, "2027-01-05", data, company);
    assert.equal(YIL, "2026");
  });
});

describe(`2.5.5 tablo-2 H1-12 — ${ESKI}'ün gerçek koduyla devredilmiş iki şirket`, { skip: tagsAvailable([ESKI]) ? false : `${ESKI} etiketi yok` }, () => {
  let root;
  let ctx;
  after(async () => {
    await ctx?.server.app.close().catch(() => {});
    if (root) removeTestDir(root);
  });
  it("001 ve 002: 31.01.2027 Bilanço'su H1-1 ile aynı", async () => {
    root = mkdtempSync(path.join(tmpdir(), "tablo2-surum-"));
    const dirs = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } };
    let old = await bootVersion(ESKI, { ...dirs, now: DEVIR });
    let second;
    try {
      const api = await old.login();
      second = (await api.post("/api/companies", { name: "Eski Sürüm İki" })).data.company.id;
      for (const company of [second, ROOT]) {
        await acilis(api, company);
        await kasa(api, company, "in", 5000, "2026-06-10");
      }
      for (const company of [second, ROOT]) {
        const { job } = await takas(api, { company });
        assert.equal(job.state, "done", `${company} devri (${ESKI}): ${JSON.stringify(job.nedenler || job.error || {}).slice(0, 800)}`);
      }
      // 001'in devri 2.5.4 yeniden açılınca devreye girer (kendi koduyla).
      await old.close();
      old = await bootVersion(ESKI, { ...dirs, now: DEVIR });
      await old.login();
    } finally {
      await old.close();
    }
    ctx = await boot({ ...dirs, now: saat("2027-02-05") });
    for (const company of [ROOT, second]) {
      await kasa(ctx.api, company, "in", 1000, "2027-01-10");
      const data = await rapor(ctx.api, "2027-01-31", company);
      assert.deepEqual([kalem(data, DONEM), kalem(data, KAR)], [H1_1.donem, H1_1.kar], company);
      await tutarli(ctx.api, "2027-01-31", data, company);
    }
  });
});
