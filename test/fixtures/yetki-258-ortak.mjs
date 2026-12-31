// 2.5.8 YETKİ testlerinin ortak yardımcıları: programın bütün GET uçları (kaynaktaki yönlendirici kayıtlarından) ve taksit kartı bilgisi taşıyan örnek veri.
// (Bu dosya test değildir: adı ".test.mjs" ile bitmez.)
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readZip } from "../../server/lib/zip.mjs";
import { DatabaseSync } from "node:sqlite";
import { resolveDbPath } from "../../server/lib/db-path.mjs";
import { apiOf, must, pdfText } from "../banka-210-ortak.mjs";
import { createUser } from "../helpers.mjs";

export const W = "/api/workspace";
const SERVER = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "server");

/** Yönlendiriciye yazılmış her GET ucu (`${BASE}/…` ve çıplak BASE çözülür). Çözülemeyen kayıt testi düşürür: yeni uç taramaya kendiliğinden girer. */
export function getRoutes() {
  const found = new Set();
  let registrations = 0;
  let resolved = 0;
  const walk = folder => {
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      const full = path.join(folder, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith(".mjs")) {
        const text = readFileSync(full, "utf8");
        const constants = new Map([...text.matchAll(/const (\w+) = "(\/api\/[^"]+)"/g)].map(match => [match[1], match[2]]));
        registrations += [...text.matchAll(/\brouter\.get\(/g)].length;
        for (const match of text.matchAll(/\brouter\.get\(\s*(?:"(\/api\/[^"]+)"|`([^`]+)`|([A-Z_]+)\b)/g)) {
          const route = match[1] ?? match[2]?.replace(/\$\{(\w+)\}/g, (all, name) => constants.get(name) ?? all) ?? constants.get(match[3]);
          if (!route?.startsWith("/api/") || route.includes("${")) continue;
          resolved += 1;
          found.add(route);
        }
      }
    }
  };
  walk(SERVER);
  assert.equal(resolved, registrations, "yönlendiriciye yazılmış her GET ucu çözülür");
  return [...found].sort();
}

/** Yanıtın okunabilir metni: JSON aynen, PDF yazıları, Excel / zip'in içindeki bütün dosyalar (iç içe). */
export function metin(res) {
  const buffer = res.buffer || Buffer.from("");
  const oku = data => {
    if (data.subarray(0, 5).toString("latin1") === "%PDF-") return pdfText(data);
    if (data.subarray(0, 2).toString("latin1") === "PK") return readZip(data).map(entry => `${entry.name}\n${oku(entry.data)}`).join("\n");
    return data.toString("utf8");
  };
  return oku(Buffer.from(buffer));
}

/** Ana tabloya Dosya No / Müvekkil sayfası yükler (mode: "replace" = açık sayfanın yerine, "session" = yeni sayfa). */
export async function tabloYukle(api, name, satirlar, mode = "replace", q = "") {
  const sheets = [{ name, matrix: [["Dosya No", "Müvekkil", "Durum"], ...satirlar.map(([no, ad]) => [no, ad, "Açık"])] }];
  const stage = await must(`${name} oku`, api.post(`${W}/dataset/stage${q}`, { kind: "excel", fileName: `${name}.xlsx`, sheets }));
  return must(`${name} yükle`, api.post(`${W}/dataset/commit${q}`, { stageId: stage.stageId, mode, name, confirm: true }));
}

/** İstemcinin her isteği verilen şirkete (ve arşiv yılına) gider; db(): şirketin dosyası (salt okunur). */
export function sirketten(side, sirket, arsiv = "") {
  const ek = url => `${url}${url.includes("?") ? "&" : "?"}hofCompany=${sirket}${arsiv ? `&hofArchive=${arsiv}` : ""}`;
  const { api } = side;
  return {
    api: { client: api.client, get: url => api.get(ek(url)), post: (url, body) => api.post(ek(url), body), put: (url, body) => api.put(ek(url), body), del: url => api.del(ek(url)), raw: (method, url, secenek) => api.raw(method, ek(url), secenek) },
    db: () => new DatabaseSync(resolveDbPath(side.app.companies.dirsOf(side.app.companies.get(sirket)).dataDir), { readOnly: true }),
  };
}

export async function kisi(server, api, username, role, grants = null) {
  const client = apiOf(await createUser(server, api.client, { username, role }));
  const id = (await must("kullanıcılar", api.get("/api/admin/users"))).find(user => user.username === username).id;
  if (grants) assert.equal((await api.client.patch(`/api/admin/users/${id}`, { grants: { add: [], remove: [], ...grants } })).status, 200, `${username} yetkisi`);
  return { client, id };
}

/**
 * Taksit kartı bilgisi geçen her ekranın bir örneği: elle ve mevcut borca kart, karttan nakit / banka / çekle tahsilat, taksitli fatura (alışla mahsup, iade), taksitli stok
 * satışı, kapatılmış ve silinmiş kart, kayda bağlı kart, şüpheli alacak. Kart adları ve taksit tutarları başka hiçbir yerde geçmez.
 */
export const KARTLAR = ["GİZLİKART", "SAKLIKART", "ÖRTÜLÜKART", "PERDELİKART", "KAPANANKART", "SİLİNMİŞKART"];
export async function taksitVerisi(side, s) {
  const { api } = side;
  s.gun("2026-11-01");
  await tabloYukle(api, "Dosyalar", [["2026/9", "Hasan Çınar"]]);
  const caseKey = "2026/9";
  const cari = async (name, extra = {}) => (await must(name, api.post(`${W}/accounts`, { name, type: "customer", ...extra }))).id;
  const hasan = await cari("Hasan Çınar", { phone: "0500 111 22 33" });
  const kart = async (govde, taksitler) => {
    const plan = await must(govde.name, api.post(`${W}/plans`, { registeredOn: "2026-11-01", mode: "manual", ...govde }));
    for (const [dueDate, amount] of taksitler) await must("taksit", api.post(`${W}/plans/${plan.id}/items`, { dueDate, amount, note: "GİZLİNOT" }));
    return plan.id;
  };
  await must("borç", api.post(`${W}/accounts/${hasan}/entries`, { kind: "debt", amount: "4440", date: "2026-11-01", note: "elle borç", similarOk: true }));
  const gizli = await kart({ name: "GİZLİKART", total: "7777", accountId: hasan, caseKey, caseTitle: "Hasan Çınar" }, [["2026-11-05", "3333"], ["2026-12-20", "4444"]]);
  const sakli = await kart({ name: "SAKLIKART", total: "4440", accountId: hasan, coversBalance: true }, [["2026-11-08", "2121"], ["2027-01-20", "2319"]]);
  const banka = await must("banka", api.post(`${W}/bank/accounts`, { bankName: "Ziraat", name: "Vadesiz", kind: "demand", useCheque: true, opening: { date: "2026-11-01", amount: "1.000", confirmed: true } }));
  s.gun("2026-11-06");
  const karttan = (id, govde) => must("karttan", api.post(`${W}/plans/${id}/entries`, { kind: "in", method: "cash", date: "2026-11-06", similarOk: true, ...govde }));
  await karttan(gizli, { amount: "1111" });
  await karttan(gizli, { amount: "303", method: "bank", bankAccountId: banka.id || banka.account?.id });
  await must("çek", api.post(`${W}/cheques`, { direction: "in", instrument: "cheque", accountId: hasan, planId: gizli, amount: "404", issueDate: "2026-11-06", dueDate: "2026-11-20", serialNo: "77", drawer: "Hasan Çınar" }));
  const fatura = (accountId, govde, tutar) => must("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId, issueDate: "2026-11-06", lines: [{ name: "Hizmet", qty: 1, unitPrice: tutar, discountRate: 0, vatRate: 0 }], force: true, ...govde }));
  const taksitle = { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: 2, firstDue: "2026-12-06", everyMonths: 1 } };
  const fatma = await cari("Fatma Yurt");
  const satis = await fatura(fatma, { payment: taksitle }, 6066);
  const ortulu = (await must("fatura oku", api.get(`${W}/invoices/${satis.id}`))).plan.id;
  await must("kart adı", api.put(`${W}/plans/${ortulu}`, { name: "ÖRTÜLÜKART" }));
  await karttan(ortulu, { amount: "505" });
  // Aynı cariden alış: satışın kartıyla mahsuplaşır (fatura kapamasında kart satırı).
  const alis = await fatura(fatma, { kind: "purchase", number: "A-1", payment: { cash: [], cheques: [], endorse: [], rest: "open" } }, 1717);
  const satilan = await must("ürün", api.post(`${W}/stock`, { kind: "goods", code: "K1", name: "Kapı", unit: "Adet", openingQty: "10", salePrice: "100" }));
  const ucuncu = await cari("Üçüncü Kişi");
  await must("stoktan satış", api.post(`${W}/stock/${satilan.id}/moves`, { kind: "out", reason: "sale", qty: "1", unitPrice: "5150", pay: "account", accountId: ucuncu, date: "2026-11-06", installments: { count: 2, firstDue: "2026-12-06", everyMonths: 1 } }));
  const stokKarti = (await must("kartlar", api.get(`${W}/plans`))).plans.find(plan => plan.accountId === ucuncu).id;
  await must("kart adı", api.put(`${W}/plans/${stokKarti}`, { name: "PERDELİKART" }));
  const dorduncu = await cari("Dördüncü Kişi");
  await must("borç", api.post(`${W}/accounts/${dorduncu}/entries`, { kind: "debt", amount: "900", date: "2026-11-01", note: "elle borç", similarOk: true }));
  await must("şüpheli", api.post(`${W}/accounts/${dorduncu}/doubtful`, { amount: "250", reason: "lawsuit", date: "2026-11-06" }));
  const kapanan = await kart({ name: "KAPANANKART", total: "640", accountId: dorduncu, coversBalance: true }, [["2026-11-03", "211"], ["2026-12-03", "429"]]);
  await must("kapat", api.put(`${W}/plans/${kapanan}`, { status: "closed" }));
  const silinen = await kart({ name: "SİLİNMİŞKART", total: "8181", accountId: ucuncu }, [["2026-12-15", "8181"]]);
  await must("sil", api.del(`${W}/plans/${silinen}`));
  s.gun("2026-11-10");
  return { caseKey, hasan, fatma, ucuncu, dorduncu, gizli, sakli, ortulu, stokKarti, kapanan, silinen, satis: satis.id, alis: alis.id, urun: satilan.id };
}

// Kart adı, taksit açıklaması, taksit tutarları ve kartların kalanı. Kart toplamı (7.777, 6.066, 5.150) borç satırının tutarı olarak görünür kalır.
export const KART_IZI = [...KARTLAR, "GİZLİNOT"].map(ad => new RegExp(ad)).concat(["3333", "4444", "2121", "2319", "3033", "2575", "5959", "8181"].map(n => new RegExp(`(?<![\\d.,a-f-])${n[0]}\\.?${n.slice(1)}(?![\\da-f-]|[.,]\\d*[1-9])`)));
const KIMLIK = /\b[a-z][a-z-]*-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/g;
export const izleri = (yazi, haric = "") => { const temiz = yazi.replace(KIMLIK, "#"); return KART_IZI.filter(iz => iz.test(temiz) && !(haric && iz.test(haric))).map(iz => temiz.slice(Math.max(0, temiz.search(iz) - 40), temiz.search(iz) + 40).replace(/\s+/g, " ")); };

/** Bütün GET uçları örnek kayıtların gerçek kimlikleriyle: { uç kalıbı: [adres…] }. Kimliği bulunamayan parametre "x" kalır. */
export function adresler(side, v) {
  const sut = sql => side.db.prepare(sql).all().map(row => Object.values(row)[0]);
  const kimlikler = [
    [`${W}/accounts/`, [v.hasan, v.fatma, v.ucuncu, v.dorduncu]],
    [`${W}/plans/`, [v.gizli, v.sakli, v.ortulu, v.stokKarti, v.kapanan]],
    [`${W}/invoices/`, [v.satis, v.alis]],
    [`${W}/cheques/`, sut("SELECT id FROM cheques")],
    [`${W}/stock/`, [v.urun]],
    [`${W}/cases/`, [encodeURIComponent(v.caseKey)]],
    [`${W}/bank/accounts/`, sut("SELECT id FROM bank_accounts")],
    [`${W}/bank/events/`, sut("SELECT DISTINCT id FROM plan_entries WHERE method <> 'cash'")],
    ["/api/admin/audit/batch/", sut("SELECT id FROM audit_events")],
    [`${W}/reports/`, ["overdue", "activity", "tasks", "liens", "payments", "performance", "notes"]],
    [`${W}/report-center/`, v.raporlar || []],
    [`${W}/offers/`, sut("SELECT id FROM trade_docs")],
  ];
  const hareket = { [`${W}/accounts/`]: sut("SELECT account_id || '/entries/' || id FROM account_entries"), [`${W}/plans/`]: sut("SELECT plan_id || '/entries/' || id FROM plan_entries") };
  const ekler = {
    [`${W}/accounts`]: ["?q=GİZLİKART", "?plan=has", "?plan=none", "?sort=overdue", "?balance=overdue", "?period=thisMonth", "?limit=1"],
    [`${W}/accounts/search`]: ["?q=Hasan", "?q=GİZLİKART"],
    [`${W}/accounts/liste.pdf`]: ["?plan=has", "?period=thisMonth"], [`${W}/accounts/export.xlsx`]: ["?plan=has", "?period=thisMonth"],
    [`${W}/accounts/group-summary`]: ["?plan=has", "?period=thisMonth"],
    [`${W}/accounts/:id/ekstre.pdf`]: ["?donem=1&from=&to=2026-11-10"], [`${W}/accounts/:id/open-payable`]: ["?date=2026-11-10"],
    [`${W}/cases/:key/account`]: ["?source=Dosyalar"],
    [`${W}/overview/ekstre`]: [`?account=${v.hasan}`], [`${W}/overview/ekstre.pdf`]: [`?account=${v.hasan}`], [`${W}/overview/ekstre.xlsx`]: [`?account=${v.hasan}`],
    [`${W}/overview/vade-takip`]: ["?preset=open", "?preset=all"], [`${W}/overview/vade-takip.pdf`]: ["?preset=all"], [`${W}/overview/vade-takip.xlsx`]: ["?preset=all"],
    [`${W}/cash`]: ["?q=GİZLİKART", "?from=2026-11-01&to=2026-11-30"], [`${W}/cash.pdf`]: ["?q=GİZLİKART"],
    [`${W}/cheques`]: ["?q=gizlikar", "?q=77"], [`${W}/cheques/liste.pdf`]: ["?q=gizlikar"], [`${W}/cheques/export.xlsx`]: ["?q=gizlikar"],
    [`${W}/invoices`]: ["?q=GİZLİKART"], [`${W}/doubtful`]: [`?account=${v.dorduncu}`],
    [`${W}/invoices/returnable`]: [`?kind=sale_return&account=${v.fatma}`, `?kind=sale_return&accountId=${v.fatma}`],
    "/api/admin/audit": ["?q=GİZLİKART"], "/api/admin/audit/where": ["?q=GİZLİKART"], "/api/admin/trash": ["?q=KART"],
    [`${W}/report-center/:id`]: ["?preset=all", `?preset=all&account=${v.hasan}`, "?preset=thisYear&planStatus=all"], [`${W}/report-center/:id/pdf`]: [`?preset=all&account=${v.hasan}`], [`${W}/report-center/:id/xlsx`]: [`?preset=all&account=${v.hasan}`],
  };
  const out = {};
  for (const route of getRoutes()) {
    if (route === "/api/events") continue; // canlı akış uzun bağlantıdır; ayrıca sınanır
    const [kok, ids] = kimlikler.find(([prefix]) => route.startsWith(`${prefix}:`)) || [];
    const dolu = route.includes("/entries/:entryId") ? hareket[kok].map(ref => `${kok}${ref}${route.split(":entryId")[1]}`) : (ids?.length ? ids : ["x"]).map(id => route.replace(/:[A-Za-z]+/, id).replace(/:[A-Za-z]+/g, "x"));
    out[route] = dolu.flatMap(adres => ["", ...(ekler[route] || [])].map(ek => encodeURI(decodeURI(adres)).replace(/%252F/g, "%2F") + encodeURI(ek)));
  }
  const mobil = ["/session", "/accounts", "/accounts?q=GİZLİKART", "/accounts/search?q=Hasan", ...[v.hasan, v.fatma, v.ucuncu, v.dorduncu].flatMap(id => [`/accounts/${id}`, `/accounts/${id}/statement.pdf`]), "/cash", "/bank", "/bank/accounts", "/stock", `/stock/${v.urun}`, "/plans", "/overview", "/reports", ...["mizan", "cari-listesi", "taksit-kartlari", "taksit-vadeleri", "geciken-taksitler", "taksit-tahsilatlari"].map(id => `/reports/${id}`)];
  out["/api/mobil"] = mobil.map(adres => encodeURI(`/api/mobil${adres}`));
  return out;
}

/** Kişinin okuyabildiği her adreste kart izi: Map(uç kalıbı → [örnekler]). okunan: 200 dönen uçlar. haric: iz sayılmayan tutar (o gün tek gecikmiş borç olan taksit). */
export async function tara(client, liste, haric = "") {
  const sizan = new Map();
  const okunan = new Set();
  for (const [route, adres] of Object.entries(liste)) for (const url of adres) {
    const res = await client.raw("GET", url);
    if (res.status === 200) okunan.add(route);
    assert.ok(res.status < 500 || /mobile\/tunnel|update/.test(route), `${url}: ${res.status} ${JSON.stringify(res.data)}`);
    const izler = izleri(metin(res), haric);
    if (izler.length) sizan.set(route, [...new Set([...(sizan.get(route) || []), ...izler])]);
  }
  return { sizan, okunan };
}
