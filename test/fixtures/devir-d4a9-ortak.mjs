// 2.5.2 D4a TUR 9 — testlerin ortak küçük devir senaryosu ve okuyucuları (docs/devir/2.5.2-DEVAM/d4a9-tasarim.md §1). Veri programın API'sinden (ders 17); sayılar yanıt gövdesinden (ders 3).
import { must } from "../banka-210-ortak.mjs";
import { NOW } from "./devir-d4b1-ortak.mjs";

export const ACC = "/api/workspace/accounts";
export const NAMES = Object.freeze({ a: "Çok Satırlı Müşteri", b: "Alacaklı Müşteri", t: "Devir Tedarikçisi", o: "Ortak Carisi", s: "Şüpheli Müşteri", z: "Kapanmış Müşteri" });

/** Küçük devir senaryosu (K = 31.12.2026; saat Ocak 2027). Dönüş: cari kimlikleri (ad → kimlik). */
export async function kg17Senaryo(side) {
  const api = side.api;
  const clock = side.server.clock;
  clock.set("2026-12-20T10:00:00+03:00");
  await api.post("/api/workspace/bank/setup/dismiss", {});
  const ids = {};
  const type = { a: "customer", b: "customer", t: "supplier", o: "other", s: "customer", z: "customer" };
  for (const [key, name] of Object.entries(NAMES)) ids[key] = (await must(name, api.post(ACC, { name, type: type[key], registeredOn: "2026-03-01" }))).id;
  const entry = (label, id, body) => must(label, api.post(`${ACC}/${id}/entries`, { note: label, ...body }));
  const tahsil = (label, id, amount, date) => entry(label, id, { kind: "in", amount, date, method: "cash", cashForce: true });
  const ode = (label, id, amount, date) => entry(label, id, { kind: "out", amount, date, method: "cash", cashForce: true });
  await must("kasa açılışı", api.post("/api/workspace/cash/opening", { amount: "50000", date: "2026-01-01" }));
  // A: çok satırlı borçlu müşteri (borç 6.000, tahsilat 3.500 → 2.500 borçlu; açık kalemleri var).
  await entry("A borç 1", ids.a, { kind: "debt", amount: "1000", date: "2026-03-05" });
  await entry("A borç 2", ids.a, { kind: "debt", amount: "2000", date: "2026-06-01" });
  await entry("A borç 3", ids.a, { kind: "debt", amount: "3000", date: "2026-09-01" });
  await tahsil("A tahsilat 1", ids.a, "800", "2026-07-01");
  await tahsil("A tahsilat 2", ids.a, "1700", "2026-10-01");
  await tahsil("A tahsilat 3", ids.a, "1000", "2026-12-15");
  // B: alacaklı müşteri (borç 300, tahsilat 500 → 200 alacaklı / avans).
  await entry("B borç", ids.b, { kind: "debt", amount: "300", date: "2026-04-01" });
  await tahsil("B tahsilat", ids.b, "500", "2026-05-01");
  // T: tedarikçi (Alacak Yaz 1.500, ödeme 600 → 900 alacaklı).
  await entry("T alacak", ids.t, { kind: "credit", amount: "1500", date: "2026-05-01" });
  await ode("T ödeme", ids.t, "600", "2026-08-01");
  // O: Diğer (336) — borç 400, tahsilat 100 → 300 borçlu.
  await entry("O borç", ids.o, { kind: "debt", amount: "400", date: "2026-06-10" });
  await tahsil("O tahsilat", ids.o, "100", "2026-07-10");
  // S: şüpheli müşteri — borç 1.000, 600'ü şüpheliye ayrıldı (128), kalan 400 kontrol hesabında.
  await entry("S borç", ids.s, { kind: "debt", amount: "1000", date: "2026-04-01" });
  await must("S Şüpheliye Al", api.post(`${ACC}/${ids.s}/doubtful`, { reason: "lawsuit", note: "Dava", date: "2026-09-15", amount: "600" }));
  // Z: hareketli ama K'de bakiyesi sıfır (M12 — devirde satır yok).
  await entry("Z borç", ids.z, { kind: "debt", amount: "500", date: "2026-05-01" });
  await tahsil("Z tahsilat", ids.z, "500", "2026-06-01");
  clock.set(NOW.time);
  return ids;
}

/** Hesap Planı Mizanı (from–to): hesap → { borç, alacak, bakiye } (TL; yanıt gövdesinden). */
export async function hesapMizani(api, from, to) {
  const ledger = await must("Hesap Planı Mizanı", api.get(`/api/workspace/ledger?from=${from}&to=${to}`));
  return { rows: Object.fromEntries(ledger.trial.accounts.map(row => [row.code, { debit: row.debit, credit: row.credit, balance: row.balance, opening: row.opening }])), entryCount: ledger.entryCount };
}
/** Cari Mizanı (from–to): cari adı → { Devir, Borç, Alacak, Bakiye }. */
export async function cariMizani(api, from, to) {
  const data = await must("Cari Mizanı", api.get(`/api/workspace/overview/mizan?from=${from}&to=${to}&idle=1`));
  return { rows: Object.fromEntries(data.rows.map(row => [row.name, { opening: row.opening, debit: row.debit, credit: row.credit, closing: row.closing }])), totals: data.totals };
}

// 2.5.2 D4a TUR 9 — İş 3 (S-SUR7-2): Excel'de ödenmiş kısmın yedi okumadaki tarihi (test/devir-d4a9-sur7.test.mjs; öneri testi docs/kanit/2026-12-04/d4a9-is3/).
export const num = cell => {
  const raw = String(cell ?? "").replace(/−/g, "-");
  const value = Number(raw.replace(/[^\d,]/g, "").replace(",", ".")) || 0;
  return raw.trim().startsWith("-") ? -value : value;
};
const summaryOf = (data, label) => num((data.summary || []).find(row => row[0] === label)?.[1]);

/** Yedi okuma (dönem iki: Haziran — Kayıt Tarihi'nin ayı; Aralık — yükleme ayı; tarihli bakiye 30.11.2026). */
export async function yediOkuma(api, accountId, name) {
  const out = {};
  const ekstre = await must("ekstre", api.get(`/api/workspace/report-center/cari-ekstre?account=${accountId}&from=2026-01-01&to=2026-12-31`));
  const opening = ekstre.rows.find(row => /Açılış/.test(String(row[1])) && num(row[4]) > 0);
  out.ekstreAcilisGunu = opening ? opening[0] : "";
  const until = await must("tarihli bakiye", api.get(`/api/workspace/report-center/cari-ekstre?account=${accountId}&from=2026-01-01&to=2026-11-30`));
  out.bakiye3011 = summaryOf(until, "Dönem Sonu");
  const mizan = async (from, to) => (await must("Cari Mizanı", api.get(`/api/workspace/overview/mizan?from=${from}&to=${to}&idle=1`))).rows.find(row => row.name === name) || null;
  const m = await mizan("2026-01-01", "2026-11-30");
  out.mizan3011 = m ? { debit: m.debit, credit: m.credit, closing: m.closing } : null;
  const ar = await mizan("2026-12-01", "2026-12-31");
  out.mizanAralik = ar ? { opening: ar.opening, debit: ar.debit, credit: ar.credit } : null;
  const vade = await must("Vade Takip", api.get("/api/workspace/overview/vade-takip?preset=open&sources=plan"));
  out.vadeTakip = (vade.rows || []).filter(row => row.accountId === accountId || row.accountName === name || String(row.label || "").includes(name)).map(row => [row.date, row.remaining ?? row.amount]);
  const tahsilat = async (from, to) => {
    const data = await must("Cari Bazında Tahsilat", api.get(`/api/workspace/report-center/cari-tahsilat?from=${from}&to=${to}`));
    const row = data.rows.find(cells => cells[1] === name);
    return row ? { acilis: num(row[5]), toplam: num(row[6]) } : null;
  };
  out.cariTahsilatHaziran = await tahsilat("2026-06-01", "2026-06-30");
  out.cariTahsilatAralik = await tahsilat("2026-12-01", "2026-12-31");
  const taksit = async (from, to) => summaryOf(await must("Taksit Tahsilatları", api.get(`/api/workspace/report-center/taksit-tahsilatlari?from=${from}&to=${to}`)), "Önceden Ödenen (Açılış)");
  out.taksitTahsilatHaziran = await taksit("2026-06-01", "2026-06-30");
  out.taksitTahsilatAralik = await taksit("2026-12-01", "2026-12-31");
  const liste = async (from, to) => {
    const data = await must("Cari ekranı", api.get(`/api/workspace/accounts?period=range&from=${from}&to=${to}&status=all`));
    const row = (data.accounts || []).find(item => item.id === accountId);
    return row?.collected ? { acilis: row.collected.opening, toplam: row.collected.total } : null;
  };
  out.cariEkraniHaziran = await liste("2026-06-01", "2026-06-30");
  out.cariEkraniAralik = await liste("2026-12-01", "2026-12-31");
  return out;
}
