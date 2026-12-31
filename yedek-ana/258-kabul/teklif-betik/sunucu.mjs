// ANA OTURUM KABULÜ, teklif sunucusu: (A) 2.5.7'nin gerçek koduyla üretilmiş dosya yeni kodla açılır, sayılar aynı; eski ve yeni yedekten dönüş; (B) iki kişi aynı anda; (C) teklif tutarı = fatura tutarı.
// node sunucu.mjs <eski kök> <yeni kök>
import assert from "node:assert/strict"; import path from "node:path"; import { mkdtempSync, readdirSync } from "node:fs"; import { tmpdir } from "node:os"; import { pathToFileURL } from "node:url"; import { createHash } from "node:crypto";
const [eskiKok, yeniKok] = process.argv.slice(2); const al = (kok, y) => import(pathToFileURL(path.join(kok, y)).href);
const E = await al(eskiKok, "test/helpers.mjs"), Y = await al(yeniKok, "test/helpers.mjs"); const W = "/api/workspace", T = `${W}/offers`; const kok = mkdtempSync(path.join(tmpdir(), "teklif-kabul-"));
const dirs = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups") }; const now = { time: "2027-01-10T09:00:00", fixed: true };
const v = (r, d = 200) => { const b = r.data ?? r.body; assert.equal(r.status, d, JSON.stringify(b)?.slice(0, 400)); return d === 200 ? b?.data ?? b : b; };
const satir = (n, p, k = 20) => ({ name: "Kapı", qty: n, unit: "Adet", unitPrice: p, vatRate: k }); const say = [];
const bak = (ad, ok, ek = "") => { say.push(ok); console.log(`${ok ? "✓" : "✗"} ${ad}${ek ? ` · ${ek}` : ""}`); };
// ---------- A: eski sürümün verisi
let s = await E.startTestServer({ ...dirs, now }); let a = await E.loginAdmin(s);
const c1 = v(await a.post(`${W}/accounts`, { name: "Yıldız İnşaat", type: "customer", phone: "0500 111 22 33" })); const c2 = v(await a.post(`${W}/accounts`, { name: "Kuzey Mobilya", type: "customer" }));
const u = v(await a.post(`${W}/stock`, { name: "Kapı", unit: "Adet", kind: "product", code: "K-1", openingQty: 20 }));
const f = []; for (let i = 0; i < 6; i += 1) f.push(v(await a.post(`${W}/invoices`, { kind: "sale", profile: "KAGIT", accountId: i % 2 ? c1.id : c2.id, issueDate: `2027-01-0${i + 1}`, lines: [{ ...satir(i + 1, 1234.56), itemId: u.id }, satir(2, 99.9, 10)], status: "issued", stockForce: true, negativeOk: true })));
v(await a.post(`${W}/accounts/${c1.id}/entries`, { kind: "in", amount: "1500", date: "2027-01-08", method: "cash" }));
const roller = (r => (r.status === 200 ? r.data?.data ?? r.data : r.status))(await a.post("/api/admin/roles", { name: "Faturacı", permissions: ["accounts.view", "invoices.view", "invoices.manage"] })); const rol2 = await a.post("/api/admin/roles", { name: "Bakan", permissions: ["accounts.view", "invoices.view"] }); const rol3 = await a.post("/api/admin/roles", { name: "Depocu", permissions: ["stock.view"] });
console.log("rol yanıtları", typeof roller, rol2.status, rol3.status);
const YOLLAR = [`${W}/accounts?status=all&limit=50`, `${W}/accounts/${c1.id}`, `${W}/accounts/${c2.id}`, `${W}/stock`, `${W}/stock/${u.id}`, `${W}/invoices?limit=50`, ...f.map(x => `${W}/invoices/${x.id}`), `${W}/cash`, `${W}/dues`, `${W}/overview/mizan?from=2027-01-01&to=2027-12-31`, ...["cari-listesi", "acik-faturalar", "fatura-satis", "stok-durumu", "alacak-yaslandirma"].map(r => `${W}/report-center/${r}?from=2027-01-01&to=2027-12-31`)];
const topla = async x => Object.fromEntries(await Promise.all(YOLLAR.map(async y => [y, JSON.stringify(v(await x.get(y)))]))); const once = await topla(a);
const pdfOnce = createHash("sha256").update((await a.raw("GET", `${W}/invoices/${f[0].id}/pdf`)).buffer).digest("hex");
const yedekE = v(await a.post("/api/admin/backups", {})); console.log("eski yedek", JSON.stringify(yedekE).slice(0, 160)); await s.close();
s = await Y.startTestServer({ ...dirs, now }); a = await Y.loginAdmin(s); const sema = () => s.app.store.get("PRAGMA user_version").user_version;
bak("2.5.7 dosyası açıldı, şema 71", sema() === 71, String(sema()));
const sonra = await topla(a); const fark = YOLLAR.filter(y => sonra[y] !== once[y]); bak(`${YOLLAR.length} yanıt eski sürümle aynı`, fark.length === 0, fark.slice(0, 4).join(" | "));
for (const y of fark.slice(0, 2)) { const p = once[y], q = sonra[y]; let i = 0; while (p[i] === q[i]) i += 1; console.log("   ", p.slice(Math.max(0, i - 60), i + 120), "\n   ", q.slice(Math.max(0, i - 60), i + 120)); }
bak("fatura PDF'i bayt bayt aynı", pdfOnce === createHash("sha256").update((await a.raw("GET", `${W}/invoices/${f[0].id}/pdf`)).buffer).digest("hex"));
const rolleri = s.app.store.all("SELECT name, permissions_json AS p FROM roles").map(r => [r.name, JSON.parse(r.p).filter(x => x.startsWith("offers")).join("+") || "-"]); console.log("roller", JSON.stringify(rolleri));
// ---------- B: iki kişi aynı anda
const b = await Y.loginAdmin(s); const teklif = async (ek = {}) => v(await a.post(T, { kind: "offer", party: { name: "Yeni Müşteri", phone: "0532 123 45 67" }, lines: [satir(10, 1500)], ...ek }));
const t1 = await teklif(); const iki = await Promise.all([a, b].map(x => x.post(`${T}/${t1.id}/accept`, { updatedAt: t1.updatedAt })));
bak("aynı teklif iki kişide aynı anda: tek sipariş, tek cari", iki.map(r => r.status).sort().join() === "200,409" && s.app.store.get("SELECT COUNT(*) AS n FROM trade_docs WHERE kind='order'").n === 1 && s.app.store.get("SELECT COUNT(*) AS n FROM accounts WHERE name='Yeni Müşteri'").n === 1, iki.map(r => `${r.status} ${r.data?.code || ""}`).join(" / "));
const [t2, t3] = [await teklif({ party: { name: "Çift Kayıt Ltd", taxNo: "1234567890" } }), await teklif({ party: { name: "ÇİFT KAYIT LTD", taxNo: "1234567890" } })]; const cift = await Promise.all([a.post(`${T}/${t2.id}/accept`, {}), b.post(`${T}/${t3.id}/accept`, {})]);
bak("aynı müşterinin iki teklifi aynı anda: ikinci cari kendiliğinden açılmaz", cift.map(r => r.status).sort().join() === "200,409" && s.app.store.get("SELECT COUNT(*) AS n FROM accounts WHERE tax_no='1234567890'").n === 1, cift.map(r => `${r.status} ${r.data?.code || ""}`).join(" / "));
const ayni = { kind: "offer", requestId: "ana-kabul-istek-1", party: { name: "Tekrar" }, lines: [satir(1, 10)] }; const yine = await Promise.all([a.post(T, ayni), a.post(T, ayni), a.post(T, ayni)]); bak("aynı form üç kez gönderildi: tek teklif", new Set(yine.map(r => v(r).id)).size === 1);
// ---------- C: teklif tutarı = faturanın tutarı (gerçek fatura kaydı)
let r = 20271231; const rnd = n => ((r = (r * 48271) % 2147483647) % n); let ayri = 0; const ornek = 60;
for (let i = 0; i < ornek; i += 1) { const lines = Array.from({ length: 1 + rnd(6) }, () => ({ name: `Kalem ${rnd(99)}`, unit: "Adet", qty: (1 + rnd(40000)) / [1, 10, 1000][rnd(3)], unitPrice: (1 + rnd(9999999)) / [1, 100, 10000][rnd(3)], discountRate: rnd(3) ? 0 : rnd(9000) / 100, vatRate: [0, 1, 10, 20][rnd(4)] }));
  const ek = { lines, discountRate: rnd(2) ? 0 : rnd(5000) / 100, pricesIncludeVat: rnd(2) === 1 }; const o = v(await a.post(T, { kind: "offer", party: { name: "Hesap" }, ...ek })); const d = v(await a.post(`${W}/invoices`, { kind: "sale", profile: "KAGIT", accountId: c1.id, issueDate: "2027-01-10", status: "draft", ...ek }));
  const p = [o.totals.net, o.totals.vat, o.totals.payable, JSON.stringify(o.totals.byRate.map(x => [x.rate, x.net, x.vat])), o.amountInWords], q = [d.netTotal, d.vatTotal, d.payableTotal, JSON.stringify(d.byRate.map(x => [x.rate, x.net, x.vat])), d.amountInWords]; if (JSON.stringify(p) !== JSON.stringify(q)) { ayri += 1; if (ayri < 3) console.log("   ", JSON.stringify(p), "\n   ", JSON.stringify(q)); } }
bak(`${ornek} rastgele belgede teklif = fatura (matrah, KDV, toplam, oran dökümü, yazıyla)`, ayri === 0, `ayrılan ${ayri}`);
// ---------- A2: yedekler
const sayi = () => s.app.store.get("SELECT (SELECT COUNT(*) FROM trade_docs) AS b, (SELECT COUNT(*) FROM trade_doc_lines) AS k"); const dolu = sayi(); const yedekY = v(await a.post("/api/admin/backups", {})); const adlar = dir => readdirSync(dir, { recursive: true }).filter(x => String(x).endsWith(".sqlite") || String(x).endsWith(".zip")); console.log("yedekler", JSON.stringify(adlar(dirs.backupDir)).slice(0, 300));
const liste = v(await a.get("/api/admin/backups")); const hepsi = liste.items || liste.backups || liste; const adi = y => y?.name || y?.file || y?.backup?.name; console.log("dönüş için", adi(yedekE), adi(yedekY), JSON.stringify(hepsi).slice(0, 200));
const don = async (ad, bekle) => { const y = await a.post("/api/admin/backups/restore", { name: ad, confirm: "001", password: Y.ADMIN_PASSWORD }); console.log("   geri yükleme", y.status, JSON.stringify(y.data).slice(0, 200)); await s.close(); s = await Y.startTestServer({ ...dirs, now }); a = await Y.loginAdmin(s); return sayi(); };
const e = await don(adi(yedekE)); bak("2.5.7'nin yedeğine dönüldü: teklif yok, şema 71, sayılar aynı", e.b === 0 && sema() === 71 && Object.entries(await topla(a)).every(([y, x]) => x === once[y])); const ilk = await teklif(); bak("eski yedekten sonra yeni teklif yazılır", ilk.number === "TKF2027000001", ilk.number);
const y = await don(adi(yedekY)); bak("yeni yedeğe dönüldü: teklif ve siparişler aynen", y.b === dolu.b && y.k === dolu.k, `${y.b} belge ${y.k} kalem`);
await s.close(); console.log(`${say.filter(Boolean).length}/${say.length}`); process.exit(say.every(Boolean) ? 0 : 1);
