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

