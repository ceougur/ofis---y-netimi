// D4a TUR 8 — İş 0 yeniden üretim. (a) POS alt durumları: ön izleme cümlesi + devirsiz dosyanın 04.01 sonrası sayıları (+ devir sürerse devirli sayıları);
// (b) S-D4A2-1 KDV senaryosu: mahsupsuz Aralık'ta devir ne yapıyor, devirli ↔ devirsiz KDV Özeti / KDV Mahsubu.
// Kullanım: TZ=<tz> HUKUK_LICENSE_URL=http://127.0.0.1:9 node uret8.mjs <kod kökü> <senaryo>
// Veri programın KENDİ API'sinden (ders 17); saat sahte (NOW 05.01.2027); sayılar yanıttan / veri tabanından (ders 3). Çıktı: JSON satırları.
import path from "node:path";
import { pathToFileURL } from "node:url";

const [root, which = "pos-temel"] = process.argv.slice(2);
const imp = rel => import(pathToFileURL(path.join(root, rel)).href);
const { boot, must } = await imp("test/banka-210-ortak.mjs");
const { applyDry, NOW, previewOf } = await imp("test/fixtures/devir-d4b1-ortak.mjs");
const { restart, startTakas, waitJob } = await imp("test/fixtures/devir-d4b2-ortak.mjs");
const out = (label, value) => console.log(JSON.stringify({ [label]: value }));
const BANK = "/api/workspace/bank";

async function numbers(api, store, label) {
  const ledger = await must("mizan", api.get("/api/workspace/ledger"));
  const tb = Object.fromEntries(ledger.trial.accounts.map(row => [row.code, row.balance]));
  const jan = await must("mizan ocak", api.get("/api/workspace/ledger?from=2027-01-01&to=2027-01-31"));
  const tbJan = Object.fromEntries(jan.trial.accounts.map(row => [row.code, { borc: row.debit, alacak: row.credit, bakiye: row.balance }]));
  const sub = await must("alt hesap", api.get(`${BANK}/sub-trial`));
  const subs = Object.fromEntries(sub.rows.filter(row => /^10[28]\./.test(row.sub)).map(row => [row.sub, row.balance]));
  const pos = await must("POS", api.get(`${BANK}/pos`));
  const mut = await must("Mutabakat", api.get("/api/workspace/ledger/integrity"));
  const comm = store.all("SELECT s.date, s.kind, s.status FROM pos_sales s ORDER BY s.rowid");
  out(`${label}:sayilar`, {
    mizan: { 102: tb["102"] ?? 0, 108: tb["108"] ?? 0, 653: tb["653"] ?? 0 },
    ocak: { 102: tbJan["102"] || null, 108: tbJan["108"] || null, 653: tbJan["653"] || null },
    altHesap: subs,
    posBekleyen: pos.stats,
    posListe: (pos.pos || []).map(row => ({ ad: row.name, bekleyen: row.pendingMinor ?? row.pending ?? null })),
    mutabakat: { ok: mut.ok, kirmizi: mut.checks.filter(check => check.ok === false).map(check => ({ code: check.code, difference: check.difference })) },
    posSatislari: comm,
  });
}

async function runDevir(name, side) {
  const api = side.api;
  const preview = await previewOf(api, {});
  const plan = preview.result?.plan;
  out(`${name}:onIzleme`, { state: preview.state, durdurur: (preview.result?.onDenetim?.durdurur || []).map(row => ({ kod: row.kod, baslik: row.baslik, neOldu: row.neOldu, neden: row.neden, neYapmali: row.neYapmali, nereye: row.nereye?.ekran })), uyarir: (preview.result?.onDenetim?.uyarir || []).map(row => ({ kod: row.kod, baslik: row.baslik, neOldu: row.neOldu })) });
  out(`${name}:planBanka`, (plan?.newYear?.banka || []).map(row => [row.hesap, row.alt, row.minor, row.posTerminali ? "pos" : "", row.bankaHesabi ? "hesap" : "", row.atanmamis]));
  out(`${name}:planVergi`, (plan?.newYear?.vergi || []).map(row => [row.hesap, row.donem, row.minor, row.oncekiYil]));
  if ((preview.result?.onDenetim?.durdurur || []).length) return null;
  const dry = await applyDry(api, {});
  out(`${name}:kuruKosu`, { state: dry.job.state, nedenler: (dry.job.nedenler || []).map(row => [row.kod, row.baslik, row.neOldu]), kirmizi: (dry.job.sonuc?.degismezler || []).filter(row => !row.ok).map(row => ({ kod: row.kod, ayrinti: JSON.stringify(row.ayrinti).slice(0, 600) })) });
  if (dry.job.state !== "done") return null;
  const { started } = await startTakas(api);
  if (started.status !== 200) {
    out(`${name}:takasBaslat`, { status: started.status, data: JSON.stringify(started.data).slice(0, 800) });
    return null;
  }
  const job = await waitJob(api, started.data.id);
  out(`${name}:takas`, { state: job.state, nedenler: (job.nedenler || []).map(row => [row.kod, row.baslik, row.neOldu]) });
  if (job.state !== "done") return null;
  return restart(side);
}

// ---------- (a) POS ----------
async function posWorld(side, { variant }) {
  const api = side.api;
  const clock = side.server.clock;
  await api.post(`${BANK}/setup/dismiss`, {});
  clock.set("2026-11-01T10:00:00+03:00");
  const z = (await must("Z", api.post(`${BANK}/accounts`, { bankName: "Ziraat Bankası", name: "Ziraat Vadesiz", kind: "demand", currency: "TRY", usePos: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } }))).id;
  const rate = variant === "sifir" ? "0" : "2,5";
  const posBody = (name, bankAccountId, extra = {}) => ({ name, bankAccountId, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: 2, installmentPayout: "monthly", provisionDays: 0, refundCommission: "proportional", validFrom: "2026-01-01", rates: [{ installments: 1, rate }, { installments: 3, rate: "3,5" }], ...extra });
  const provider = variant === "kdv" ? (await must("Sağlayıcı", api.post("/api/workspace/accounts", { name: "Ödeme Kuruluşu A.Ş.", type: "supplier" }))).id : "";
  await must("P", api.post(`${BANK}/pos`, posBody("Ziraat POS", z, variant === "kdv" ? { providerKind: "payment_institution", tax: "vat_excl", providerAccountId: provider } : {})));
  const pos = side.server.app.store.get("SELECT id, gl_sub AS sub FROM pos_terminals WHERE name = 'Ziraat POS'");
  let pos2 = null;
  if (variant === "iki-pos") {
    const g = (await must("G", api.post(`${BANK}/accounts`, { bankName: "Garanti BBVA", name: "Garanti Vadesiz", kind: "demand", currency: "TRY", usePos: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } }))).id;
    await must("P2", api.post(`${BANK}/pos`, posBody("Garanti POS", g)));
    pos2 = side.server.app.store.get("SELECT id, gl_sub AS sub FROM pos_terminals WHERE name = 'Garanti POS'");
  }
  const m = (await must("M", api.post("/api/workspace/accounts", { name: "POS Müşterisi", type: "customer" }))).id;
  await must("borç", api.post(`/api/workspace/accounts/${m}/entries`, { kind: "debt", amount: "20000", date: "2026-11-01", note: "Hizmet", similarOk: true }));
  const sell = (amount, date, p = pos, extra = {}) => must(`POS ${amount} ${date}`, api.post(`/api/workspace/accounts/${m}/entries`, { kind: "in", amount, date, note: "POS", method: "card", posId: p.id, posInstallments: 1, similarOk: true, ...extra }));
  clock.set("2026-12-01T10:00:00+03:00");
  await sell("400", "2026-12-01");
  if (variant === "k-gunu") {
    clock.set("2026-12-29T10:00:00+03:00");
    await sell("800", "2026-12-29"); // valör 2 iş günü → 31.12 (K)
  } else if (variant === "k-oncesi") {
    clock.set("2026-12-24T10:00:00+03:00");
    await sell("800", "2026-12-24"); // valör 28.12
  } else if (variant === "taksit") {
    clock.set("2026-12-15T10:00:00+03:00");
    await sell("1200", "2026-12-15", pos, { posInstallments: 3 });
  } else {
    clock.set("2026-12-30T10:00:00+03:00");
    await sell("800", "2026-12-30");
    if (variant === "iki-pos") await sell("500", "2026-12-30", pos2);
  }
  clock.set("2026-12-31T23:00:00+03:00");
  out(`${variant}:aralikAktar`, await must("Aralık aktar", api.post(`${BANK}/settle`, {})));
  clock.set(NOW.time);
  return { pos, pos2, m };
}

async function posScenario(variant) {
  const side = await boot({ now: NOW });
  let devirli = null;
  try {
    const ids = await posWorld(side, { variant });
    if (variant === "iade-ocak") {
      // K'de satılıp Ocak'ta iade (valörden ÖNCE): 03.01.2027 400 TL POS iadesi
      side.server.clock.set("2027-01-03T10:00:00+03:00");
      const sale = side.server.app.store.get("SELECT id FROM pos_sales WHERE date = '2026-12-30' AND kind = 'sale'");
      out("iade-ocak:iade", await must("iade", side.api.post(`/api/workspace/accounts/${ids.m}/entries`, { kind: "out", amount: "400", date: "2027-01-03", note: "POS İade", method: "card", posId: ids.pos.id, posRefundOf: sale.id, similarOk: true })).then(data => ({ ok: true, id: data.id || "" })).catch(error => ({ hata: String(error.message).slice(0, 400) })));
      side.server.clock.set(NOW.time);
    }
    await numbers(side.api, side.server.app.store, `${variant}:devirsiz-once`);
    // DEVİRSİZ: 04.01 sonrası (05.01) Şimdi Aktar
    devirli = await runDevir(`${variant}`, side);
    if (devirli) {
      await numbers(devirli.api, devirli.server.app.store, `${variant}:devirli-aktarim-oncesi`);
      out(`${variant}:devirli-aktar`, await must("Ocak aktar", devirli.api.post(`${BANK}/settle`, {})));
      await numbers(devirli.api, devirli.server.app.store, `${variant}:devirli-sonra`);
    }
  } finally {
    await (devirli ? devirli.server.close() : side.server.close()).catch(() => {});
  }
  // Devirsiz eş: aynı veriyi yeniden üret, devir yapma, 05.01'de aktar.
  const twin = await boot({ now: NOW });
  try {
    const ids = await posWorld(twin, { variant });
    if (variant === "iade-ocak") {
      twin.server.clock.set("2027-01-03T10:00:00+03:00");
      const sale = twin.server.app.store.get("SELECT id FROM pos_sales WHERE date = '2026-12-30' AND kind = 'sale'");
      await must("iade", twin.api.post(`/api/workspace/accounts/${ids.m}/entries`, { kind: "out", amount: "400", date: "2027-01-03", note: "POS İade", method: "card", posId: ids.pos.id, posRefundOf: sale.id, similarOk: true }));
      twin.server.clock.set(NOW.time);
    }
    out(`${variant}:devirsiz-aktar`, await must("Ocak aktar", twin.api.post(`${BANK}/settle`, {})));
    await numbers(twin.api, twin.server.app.store, `${variant}:devirsiz-sonra`);
  } finally {
    await twin.server.close().catch(() => {});
  }
}

// ---------- (b) KDV (ana oturumun ölçüm senaryosu) ----------
async function kdvWorld(side, { aralikMahsup }) {
  const api = side.api;
  const c = (await must("müşteri", api.post("/api/workspace/accounts", { name: "KDV Müşterisi", type: "customer" }))).id;
  const s = (await must("tedarikçi", api.post("/api/workspace/accounts", { name: "KDV Tedarikçisi", type: "supplier" }))).id;
  const pay = { rest: "open" };
  const inv = (kind, accountId, number, issueDate, price, extra = {}) => must(`${kind} ${number}`, api.post("/api/workspace/invoices", { kind, accountId, number, issueDate, lines: [{ name: "Hizmet", qty: 1, unitPrice: price, discountRate: 0, vatRate: 20 }], payment: pay, force: true, ...extra }));
  await inv("sale", c, "S-11", "2026-11-10", 1000);
  await inv("purchase", s, "A-11", "2026-11-15", 500);
  await must("Kasım mahsup", api.post("/api/workspace/tax/vat-offset", { month: "2026-11" }));
  await inv("sale", c, "S-12", "2026-12-05", 2000);
  await inv("purchase", s, "A-12", "2026-12-20", 300, { vatPeriod: "2027-01" });
  await inv("purchase", s, "A-12b", "2026-12-22", 4000);
  if (aralikMahsup) await must("Aralık mahsup", api.post("/api/workspace/tax/vat-offset", { month: "2026-12" }));
  await inv("sale", c, "S-01", "2027-01-03", 700);
}
async function kdvRead(api, label) {
  const dec0 = await api.get("/api/workspace/tax/vat-offset?month=2026-12");
  const jan0 = await api.get("/api/workspace/tax/vat-offset?month=2027-01");
  const rep = await api.get("/api/workspace/report-center/kdv-ozeti?from=2027-01-01&to=2027-12-31");
  const pick = data => (data ? (({ outMinor, inMinor, carryInMinor, payableMinor, carryOutMinor, blocks }) => ({ out: outMinor, in: inMinor, carry: carryInMinor, payable: payableMinor, carryOut: carryOutMinor, blocks }))(data) : null);
  out(`${label}:kdv`, { aralik: dec0.status === 200 ? pick(dec0.data.preview) : dec0.status, ocak: jan0.status === 200 ? pick(jan0.data.preview) : jan0.status, ozetOcak: rep.status === 200 ? rep.data.rows : rep.status });
}
async function kdvScenario(aralikMahsup) {
  const name = aralikMahsup ? "kdv-mahsuplu" : "kdv-mahsupsuz";
  const side = await boot({ now: NOW });
  let devirli = null;
  try {
    await kdvWorld(side, { aralikMahsup });
    await kdvRead(side.api, `${name}:devirsiz`);
    out(`${name}:tablolar`, { vat_offsets: side.server.app.store.all("SELECT month, date, status, out_minor, in_minor, carry_in_minor, carry_out_minor, payable_minor FROM vat_offsets ORDER BY month") });
    devirli = await runDevir(name, side);
    if (devirli) await kdvRead(devirli.api, `${name}:devirli`);
  } finally {
    await (devirli ? devirli.server.close() : side.server.close()).catch(() => {});
  }
}

if (which.startsWith("pos-")) await posScenario(which.slice(4));
else if (which === "kdv-mahsupsuz") await kdvScenario(false);
else if (which === "kdv-mahsuplu") await kdvScenario(true);
else throw new Error(`bilinmeyen senaryo ${which}`);
