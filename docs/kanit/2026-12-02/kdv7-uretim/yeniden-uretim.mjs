// KDV-7 (2.5.2) — S-DKA-1 (ORTA-1) ve DÜŞÜK (1)(2) yeniden üretimi. ROOT=<kod ağacı> node yeniden-uretim.mjs
// Sayılar yanıt gövdesinden ve mizandan (ders 3). Sahte saat (ders 13). KDV %20.
import path from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = process.env.ROOT;
if (!ROOT) throw new Error("ROOT verilmedi");
const { boot, must } = await import(pathToFileURL(path.join(ROOT, "test/banka-210-ortak.mjs")).href);
const { lockPeriod, trialBalances } = await import(pathToFileURL(path.join(ROOT, "test/banka-210-hesap-ortak.mjs")).href);

const RC = "/api/workspace/report-center";
const INV = "/api/workspace/invoices";
const TAX = "/api/workspace/tax";
const LABELS = ["Önceki Dönemden Devreden KDV", "Ödenecek KDV", "Sonraki Döneme Devreden KDV"];
const R = "Önceki Dönem İndirilecek KDV Azalışı";
const G = "Mahsup Fişi ile Bugünkü İndirilecek KDV Farkı";
const isR = text => String(text).startsWith(R) || String(text).startsWith(G);
const NOTES = ["Mahsup Edilmemiş Ay", "Zincirle Uyuşmayan Mahsup Fişi", "Güncel Olmayan Önceki Fiş", "İndirilecek KDV Azalışı Düşülen Ay", "İndirilecek KDV Azalışı Düşülecek Ay", "Mahsuptan Sonra Değişen Ay"];
const minor = text => {
  const raw = String(text ?? "").trim();
  if (!/TL$/.test(raw)) return null;
  const sign = /^[-−]/.test(raw) ? -1 : 1;
  return sign * Number(raw.replace(/[^\d,]/g, "").replace(",", ""));
};
const monthEnd = month => {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
};
const tl = n => (n === null || n === undefined ? "—" : (n / 100).toLocaleString("tr-TR", { minimumFractionDigits: 0 }));

async function program(now, prefix) {
  const ctx = await boot({ now, maxCompanies: 2 });
  const api = ctx.api;
  const customer = (await must("müşteri", api.post("/api/workspace/accounts", { name: `${prefix} Müşteri`, type: "customer", registeredOn: "2025-01-01" }))).id;
  const supplier = (await must("tedarikçi", api.post("/api/workspace/accounts", { name: `${prefix} Tedarikçi`, type: "supplier", registeredOn: "2025-01-01" }))).id;
  let n = 0;
  return {
    ctx,
    api,
    buy: async (date, net) => (await must(`alış ${date}`, api.post(INV, { kind: "purchase", scenario: "expense_purchase", accountId: supplier, issueDate: date, number: `${prefix}-A${(n += 1)}`, lines: [{ name: "Kırtasiye", qty: 1, unitPrice: net, vatRate: 20, expenseCode: "office" }], payment: { rest: "open" } }))).id,
    sell: async (date, net) => (await must(`satış ${date}`, api.post(INV, { scenario: "service_sale", accountId: customer, issueDate: date, lines: [{ name: "Danışmanlık", qty: 1, unitPrice: net, vatRate: 20 }], payment: { rest: "open" } }))).id,
    cancel: async id => must("İptal Et", api.post(`${INV}/${id}/cancel`, { reason: "Hatalı fatura", force: true })),
    offset: async month => {
      const r = await api.post(`${TAX}/vat-offset`, { month });
      return r.status === 200 ? `fiş ${tl(r.data.offset.carryInMinor)} / ${tl(r.data.offset.payableMinor)} / ${tl(r.data.offset.carryOutMinor)}` : `RED ${r.status} ${String(r.data?.error || r.data?.message || JSON.stringify(r.data)).slice(0, 160)}`;
    },
    reverse: async month => {
      const list = (await must("fiş listesi", api.get(`${TAX}/vat-offset`))).offsets.filter(item => item.status === "active" && item.month === month);
      const r = await api.post(`${TAX}/vat-offset/${list[0].id}/reverse`, {});
      return r.status === 200 ? "geri alındı" : `RED ${r.status} ${String(r.data?.error || r.data?.message || JSON.stringify(r.data)).slice(0, 160)}`;
    },
    preview: async month => {
      const p = (await must(`ön izleme ${month}`, api.get(`${TAX}/vat-offset?month=${month}`))).preview;
      return `${tl(p.carryInMinor)} / ${tl(p.payableMinor)} / ${tl(p.carryOutMinor)}${p.allowed ? "" : ` [ENGEL: ${p.blocks.join(" | ").slice(0, 120)}]`}`;
    },
    report: async (from, to) => {
      const res = await api.get(`${RC}/kdv-ozeti?from=${from}&to=${to}`);
      if (res.status !== 200) return { text: `HATA ${res.status}` };
      const summary = Object.fromEntries(res.data.summary);
      const g = res.data.headers.indexOf("Belge Türü");
      const k = res.data.headers.indexOf("KDV");
      const rows = res.data.rows.filter(row => isR(row[g])).map(row => `${row[0]}: ${row[g]} ${tl(minor(row[k]))}`);
      const three = LABELS.map(name => minor(summary[name]));
      const h391 = minor(summary["Hesaplanan KDV (391) (İadeler Düşülmüş)"]);
      const h191 = minor(summary["İndirilecek KDV (191) (İadeler Düşülmüş)"]);
      const extra = Object.keys(summary).filter(isR).map(key => `${key} ${tl(minor(summary[key]))}`);
      const notes = NOTES.filter(key => key in summary).map(key => `«${key}: ${summary[key]}»`);
      return { three, h391, h191, text: `Önceki / Ödenecek / Sonraki = ${three.map(tl).join(" / ")}; 391 − 191 = ${tl(h391 - h191)}; Ödenecek − Sonraki + Önceki = ${tl(three[1] - three[2] + three[0])}${extra.length ? `; özet ${extra.join(", ")}` : ""}${rows.length ? `; satır ${rows.join(" | ")}` : ""}${notes.length ? `; notlar ${notes.join(" ")}` : ""}` };
    },
    mizan: async to => {
      const b = await trialBalances(api, `?to=${to}`);
      return ["190", "191", "391", "360"].map(code => `${code} ${tl(Math.round((b[code] ?? 0) * 100))}`).join(", ");
    },
    close: () => ctx.server.close(),
  };
}

const out = [];
const say = line => {
  out.push(line);
  console.log(line);
};

async function snapshot(h, title, months, extraRanges = []) {
  say(`  -- ${title}`);
  for (const m of months) say(`    Rapor ${m}: ${(await h.report(`${m}-01`, monthEnd(m))).text}`);
  for (const [label, from, to] of extraRanges) say(`    Rapor ${label}: ${(await h.report(from, to)).text}`);
  for (const m of months) say(`    Ön izleme ${m}: ${await h.preview(m)}`);
  const offsets = (await must("fiş listesi", h.api.get(`${TAX}/vat-offset`))).offsets.filter(item => item.status === "active").map(item => `${item.month} ${tl(item.carryInMinor)}/${tl(item.payableMinor)}/${tl(item.carryOutMinor)}${item.stale ? " (güncel değil)" : ""}`);
  say(`    Etkin fişler: ${offsets.join("; ")}`);
}

/** Ortak veri: Ocak–Haziran KDV'li, Temmuz KAYITSIZ, Ağustos satış KDV 200. Döner: Şubat alışının kimliği. */
async function data(h, { july = false } = {}) {
  await h.sell("2026-01-05", 10000);
  await h.buy("2026-01-10", 5000);
  await h.sell("2026-02-05", 5000);
  const sb = await h.buy("2026-02-10", 2500);
  await h.sell("2026-03-05", 2000);
  await h.buy("2026-03-10", 1000);
  await h.sell("2026-04-05", 2500);
  await h.sell("2026-05-05", 1500);
  await h.sell("2026-06-05", 1000);
  await h.buy("2026-06-10", 500);
  if (july) await h.sell("2026-07-05", 2500);
  await h.sell("2026-08-05", 1000);
  return sb;
}

const NOW = "2026-09-03T12:00:00+03:00";
const RANGES = [
  ["Temmuz–Ağustos", "2026-07-01", "2026-08-31"],
  ["Bu Yıl", "2026-01-01", "2026-12-31"],
  ["Tüm Zamanlar", "1976-01-01", "2026-09-03"],
];
say(`ROOT=${ROOT} TZ=${process.env.TZ || "(yok)"} bugün=${NOW}`);

// V1 — S-DKA-1 AYNEN (kilitsiz): Ocak–Haziran mahsup; Şubat alışı İptal Et (İ −500); Temmuz (kayıtsız) ATLANIR; Ağustos mahsup.
{
  const h = await program(NOW, "V1");
  try {
    const sb = await data(h);
    for (const m of ["2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06"]) say(`V1 ${m}: ${await h.offset(m)}`);
    await h.cancel(sb);
    say("V1 Şubat alışı İptal Et (İndirilecek KDV −500)");
    say(`V1 2026-08 (Temmuz atlandı): ${await h.offset("2026-08")}`);
    say(`V1 mizan 31.07: ${await h.mizan("2026-07-31")}; 31.08: ${await h.mizan("2026-08-31")}`);
    await snapshot(h, "V1 kilitsiz", ["2026-07", "2026-08", "2026-09"], RANGES);
    // V2 — aynı veri, Dönem Kilidi 31.07.2026 (Temmuz kapsanır); onarım denemesi.
    await lockPeriod(h.api, "2026-07-31");
    say("V2 Dönem Kilidi 31.07.2026");
    await snapshot(h, "V2 kilitli (onarımdan önce)", ["2026-07", "2026-08"], RANGES.slice(0, 2));
    say(`V2 onarım: Ağustos geri al → ${await h.reverse("2026-08")}`);
    say(`V2 onarım: Temmuz mahsup → ${await h.offset("2026-07")}`);
    say(`V2 onarım: Ağustos yeniden mahsup → ${await h.offset("2026-08")}`);
    await snapshot(h, "V2 kilitli (onarım denemesinden sonra)", ["2026-07", "2026-08"], RANGES.slice(0, 2));
    say(`V2 mizan 31.08: ${await h.mizan("2026-08-31")}`);
  } finally {
    await h.close();
  }
}

// V3 — sıra farkı: Ağustos mahsup ÖNCE, Şubat alışı İptal Et SONRA (azalış hiçbir fişte düşülmedi; Eylül'ün mahsubunda düşülecek).
{
  const h = await program(NOW, "V3");
  try {
    const sb = await data(h);
    for (const m of ["2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06", "2026-08"]) say(`V3 ${m}: ${await h.offset(m)}`);
    await h.cancel(sb);
    say("V3 Şubat alışı İptal Et (Ağustos fişinden SONRA)");
    await snapshot(h, "V3", ["2026-07", "2026-08", "2026-09"], RANGES);
  } finally {
    await h.close();
  }
}

// V4 — DÜŞÜK (1): bugün 31.08.2026 (ayın son günü); Temmuz satış 500 (kayıtlı); Ocak–Ağustos mahsup; sonra Şubat alışı İptal Et. Ertesi gün (01.09) yeniden.
{
  const h = await program("2026-08-31T12:00:00+03:00", "V4");
  try {
    const sb = await data(h, { july: true });
    for (const m of ["2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06", "2026-07", "2026-08"]) say(`V4 ${m}: ${await h.offset(m)}`);
    await h.cancel(sb);
    say("V4 Şubat alışı İptal Et (31.08, bütün aylar mahsuplu)");
    await snapshot(h, "V4 bugün 31.08", ["2026-08", "2026-09"], [["Bu Yıl", "2026-01-01", "2026-12-31"], ["Tüm Zamanlar", "1976-01-01", "2026-08-31"]]);
    h.ctx.server.clock.set("2026-09-01T09:00:00+03:00");
    await snapshot(h, "V4 ertesi gün 01.09", ["2026-08", "2026-09"], [["Bu Yıl", "2026-01-01", "2026-12-31"], ["Tüm Zamanlar", "1976-01-01", "2026-09-01"]]);
  } finally {
    await h.close();
  }
}

// V5 — DÜŞÜK (2): Ocak–Haziran mahsup; Şubat alışı İptal Et (−500); SONRA Haziran'a alış KDV +300 (Haziran'ın kendi İ'si arttı).
{
  const h = await program(NOW, "V5");
  try {
    const sb = await data(h);
    for (const m of ["2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06"]) say(`V5 ${m}: ${await h.offset(m)}`);
    await h.cancel(sb);
    await h.buy("2026-06-20", 1500);
    say("V5 Şubat alışı İptal Et (−500), sonra Haziran alış KDV +300");
    await snapshot(h, "V5", ["2026-06", "2026-07"], [["Haziran–Temmuz", "2026-06-01", "2026-07-31"], ["Bu Yıl", "2026-01-01", "2026-12-31"]]);
  } finally {
    await h.close();
  }
}

// V6 — kısmi: Şubat'ta ikinci alış (KDV 200); Ocak–Haziran mahsup; Şubat alışı (500) İptal Et → Temmuz atlanır, Ağustos mahsup (500'ü düşer) → SONRA ikinci Şubat alışı (200) İptal Et.
{
  const h = await program(NOW, "V6");
  try {
    const sb = await data(h);
    const sb2 = await h.buy("2026-02-15", 1000);
    for (const m of ["2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06"]) say(`V6 ${m}: ${await h.offset(m)}`);
    await h.cancel(sb);
    say("V6 Şubat alışı (KDV 500) İptal Et");
    say(`V6 2026-08 (Temmuz atlandı): ${await h.offset("2026-08")}`);
    await h.cancel(sb2);
    say("V6 ikinci Şubat alışı (KDV 200) İptal Et (Ağustos fişinden SONRA)");
    await snapshot(h, "V6", ["2026-07", "2026-08", "2026-09"], RANGES);
  } finally {
    await h.close();
  }
}
