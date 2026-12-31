// ANA OTURUM KABUL ARACI (2.5.8): aynı büyük veriyi verilen kodla açar; ya her kartın ve listenin YANITINI kaydeder (icerik) ya da uçların SÜRESİNİ ölçer (sure).
// Eski sürümün gerçek kodu kâhindir (KANIT KURALI 2): iki kökün çıktısı tara-fark.py ile karşılaştırılır; kararla değişmeyen hiçbir sayı farklı çıkmaz.
// Kullanım: node tara.mjs <icerik|sure> <kod kökü> <veri kopyası> <çıktı.json> [--parca i/n] [--gun 2026-12-29] [--arsiv 2026]
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const [kip, kok, veri, cikti, ...ek] = process.argv.slice(2); const sec = (ad, yok) => { const i = ek.indexOf(ad); return i < 0 ? yok : ek[i + 1]; };
const [parca, parcaSayisi] = sec("--parca", "0/1").split("/").map(Number); const gun = sec("--gun", "2026-12-29");
const al = yol => import(pathToFileURL(path.join(kok, yol)).href); const yuk = () => readFileSync("/proc/loadavg", "utf8").split(" ").slice(0, 3).join(" ");
const PASS = `Tara-${createHash("sha256").update(`${process.pid}${Date.now()}`).digest("hex").slice(0, 12)}-A1!`;
{ const { hashPassword } = await al("server/lib/passwords.mjs"); const db = new DatabaseSync(path.join(veri, "data", "destekofis.sqlite")); const n = db.prepare("UPDATE users SET password_hash=? WHERE username='admin'").run(hashPassword(PASS)); db.close(); if (n.changes !== 1) throw new Error("yönetici yok"); }
const { createApp } = await al("server/app.mjs"); const { createClient } = await al("test/helpers.mjs"); let t = performance.now();
const app = createApp({ dataDir: path.join(veri, "data"), backupDir: path.join(veri, "backups"), logLevel: "silent", scheduleBackups: false, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" },
  license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" }, startLicenseTimers: false, integrityScan: false, analysisWorker: false, now: `${gun}T12:00:00+03:00`, moneyStrict: false });
const { port } = await app.listen(0, "127.0.0.1"); const c = createClient(`http://127.0.0.1:${port}`); if ((await c.login("admin", PASS)).status !== 200) throw new Error("giriş");
console.log(`${kip} · ${kok} · açılış ${((performance.now() - t) / 1000).toFixed(1)} sn · yük ${yuk()}`);
// --arsiv 2026: aynı uçlar kapanan yılın arşivinden okunur (kimlikler de arşiv dosyasından).
const arsiv = sec("--arsiv", ""); const oku = arsiv ? yol => c.get(`${yol}${yol.includes("?") ? "&" : "?"}hofArchive=${arsiv}`) : yol => c.get(yol);
const kaynak = arsiv ? await (async () => { const { archiveFileOf } = await al("server/lib/devir/archives.mjs"); const d = new DatabaseSync(archiveFileOf(path.join(veri, "data"), arsiv), { readOnly: true }); return { all: q => d.prepare(q).all(), get: (q, ...x) => d.prepare(q).get(...x) }; })() : app.store;
const idler = sql => kaynak.all(sql).map(r => r.id); const ARA = "from=2026-01-01&to=2027-12-31"; const yil = arsiv || gun.slice(0, 4), YIL = `from=${yil}-01-01&to=${yil}-12-31`;
const cariler = idler("SELECT id FROM accounts WHERE deleted_at IS NULL ORDER BY rowid"), kartlar = idler("SELECT id FROM plans WHERE deleted_at IS NULL ORDER BY rowid"), belgeler = idler("SELECT id FROM invoices ORDER BY rowid"), urunler = idler("SELECT id FROM stock_items ORDER BY rowid");
const yogun = kaynak.get("SELECT account_id AS id FROM account_entries GROUP BY account_id ORDER BY COUNT(*) DESC LIMIT 1").id; const kartli = kaynak.get("SELECT id FROM plans WHERE deleted_at IS NULL AND account_id = ? LIMIT 1", yogun)?.id || kartlar[0];
const RAPOR = ["cari-listesi", "cari-hareketleri", "mizan", "alacak-yaslandirma", "acik-faturalar", "taksit-kartlari", "geciken-taksitler", "taksit-vadeleri", "taksit-performans", "cari-tahsilat", "fatura-satis", "fatura-alis", "fatura-iade", "kasa-hareketleri", "banka-pos-hareketleri", "stok-durumu", "stok-hareketleri", "supheli-alacaklar", "kdv-ozeti", "hesap-mizani", "gelir-tablosu", "bilanco"];
const LISTE = { "liste cari": "/api/workspace/accounts?status=all&limit=50", "liste cari 2": "/api/workspace/accounts?status=all&limit=50&offset=50", "liste taksit": "/api/workspace/plans?limit=50", "liste fatura": "/api/workspace/invoices?limit=50", "liste stok": "/api/workspace/stock?limit=50", "liste cek": "/api/workspace/cheques?limit=50",
  "zil": "/api/workspace/dues", "vade takip": `/api/workspace/overview/vade-takip?${ARA}`, "nakit akisi": `/api/workspace/overview/nakit-akisi?${ARA}`, "mizan": `/api/workspace/overview/mizan?${YIL}`, "ozet": "/api/workspace/overview" };
const sonuc = {};
if (kip === "icerik") {
  const topla = async (ad, yol) => { const b = performance.now(); const r = await oku(yol); if (performance.now() - b > 2000) console.log(`  uzun: ${ad} ${((performance.now() - b) / 1000).toFixed(1)} sn`); sonuc[ad] = r.status === 200 ? r.data?.data ?? r.data : { DURUM: r.status, ileti: r.data?.error || r.data?.message || "" }; };
  const benim = (_, i) => i % parcaSayisi === parca; t = performance.now();
  for (const id of cariler.filter(benim)) await topla(`cari ${id}`, `/api/workspace/accounts/${id}`);
  for (const id of kartlar.filter((_, i) => i % 3 === 0).filter(benim)) await topla(`kart ${id}`, `/api/workspace/plans/${id}`);
  for (const id of belgeler.filter((_, i) => i % 12 === 0).filter(benim)) await topla(`fatura ${id}`, `/api/workspace/invoices/${id}`);
  for (const id of urunler.filter(benim)) await topla(`urun ${id}`, `/api/workspace/stock/${id}`);
  if (parca === 0) { for (const [ad, yol] of Object.entries(LISTE)) await topla(ad, yol); }
  // Raporların listesi programın kendisinden okunur: hiçbiri atlanmaz; cari isteyen rapor en kalabalık cariyle açılır.
  if (parca === parcaSayisi - 1) { const rm = await oku("/api/workspace/report-center"); const hepsi = (rm.data?.data ?? rm.data).reports; if (!(hepsi?.length > 50)) throw new Error("rapor listesi okunamadı");
    for (const r of hepsi) await topla(`rapor ${r.id}`, `/api/workspace/report-center/${r.id}?${YIL}${r.accountRequired ? `&account=${yogun}` : ""}`); console.log(`  rapor ${hepsi.length}`); }
  console.log(`${Object.keys(sonuc).length} yanıt · ${((performance.now() - t) / 1000).toFixed(1)} sn · 200 olmayan ${Object.entries(sonuc).filter(([, v]) => v?.DURUM).map(([k, v]) => `${k}=${v.DURUM}`).slice(0, 12).join(", ") || "yok"}`);
} else {
  const olc = async (ad, is, n = 3) => { const s = []; let durum; for (let i = 0; i < n; i += 1) { const b = performance.now(); durum = (await is(i)).status; s.push(Math.round(performance.now() - b)); } sonuc[ad] = { durum, ilk: s[0], ilik: Math.min(...s.slice(1)) }; };
  for (const [ad, yol] of Object.entries({ ...LISTE, "kart (en kalabalık cari)": `/api/workspace/accounts/${yogun}`, "taksit kartı": `/api/workspace/plans/${kartli}`, "cari arama": "/api/workspace/accounts?status=all&q=a&limit=50" })) await olc(ad, () => c.get(yol));
  for (const r of RAPOR.slice(0, 15)) await olc(`rapor ${r}`, () => c.get(`/api/workspace/report-center/${r}?${YIL}`), 2);
  const yaz = (ad, is) => olc(`YAZIM ${ad}`, is);
  await yaz("Borç Yaz", i => c.post(`/api/workspace/accounts/${yogun}/entries`, { kind: "debt", amount: "1", date: gun, note: `ölçüm ${i}` }));
  await yaz("cariden nakit tahsilat", i => c.post(`/api/workspace/accounts/${yogun}/entries`, { kind: "in", amount: "1", date: gun, method: "cash", note: `ölçüm ${i}`, cashForce: true }));
  await yaz("karttan nakit tahsilat", () => c.post(`/api/workspace/plans/${kartli}/entries`, { kind: "in", amount: "10", date: gun, method: "cash", cashForce: true }));
  await yaz("Kasa Giriş", () => c.post("/api/workspace/cash", { kind: "in", amount: "1", date: gun, description: "ölçüm", method: "cash" }));
  await olc("YAZIMDAN SONRA liste cari", () => c.get(LISTE["liste cari"])); await olc("YAZIMDAN SONRA vade takip", () => c.get(LISTE["vade takip"]));
}
writeFileSync(cikti, JSON.stringify(sonuc)); console.log(`yazıldı ${cikti} · yük ${yuk()}`); await app.close?.(); process.exit(0);
