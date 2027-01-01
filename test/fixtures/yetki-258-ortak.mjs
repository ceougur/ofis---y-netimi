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

// Döngüyle yazılmış uçlar: kalıptaki değişkenin alabildiği değerler.
const DONGU = { path: ["release", "provision", "write-off"], apiPath: ["notes", "phones", "liens"], action: ["pause", "resume", "cancel", "retry-failed"], name: ["reject", "reopen", "close", "open"] };
/** Yönlendiriciye yazılmış her uç (`${BASE}/…`, çıplak BASE ve döngüyle yazılanlar çözülür). Çözülemeyen kayıt testi düşürür: yeni uç taramaya kendiliğinden girer. */
export function routesOf(method) {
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
        registrations += [...text.matchAll(new RegExp(`\\brouter\\.${method}\\(`, "g"))].length;
        for (const match of text.matchAll(new RegExp(`\\brouter\\.${method}\\(\\s*(?:"(/api/[^"]+)"|\`([^\`]+)\`|([A-Z_]+)\\b)`, "g"))) {
          const route = match[1] ?? match[2]?.replace(/\$\{(\w+)\}/g, (all, name) => constants.get(name) ?? all) ?? constants.get(match[3]);
          const [all, name] = /\$\{(\w+)\}/.exec(route || "") || [];
          if (!route?.startsWith("/api/") || (all && !DONGU[name])) continue;
          resolved += 1;
          for (const value of all ? DONGU[name] : [""]) found.add(route.replace(all || "", value));
        }
      }
    }
  };
  walk(SERVER);
  assert.equal(resolved, registrations, `yönlendiriciye yazılmış her ${method} ucu çözülür`);
  return [...found].sort();
}
export const getRoutes = () => routesOf("get");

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
 * satışı, kapatılmış ve silinmiş kart, kayda bağlı kart, şüpheli alacak; faturayı içine almış kart (hesabı atanmamış banka ve POS tahsilatıyla), iadenin kapattığı taksit, kapatılmış
 * kartlı fatura; pazarlık indirimi yapılmış kart, karttan alınan çeki ciro eden alış taslağı. Kart adları ve taksit tutarları başka hiçbir yerde geçmez.
 */
export const KARTLAR = ["GİZLİKART", "SAKLIKART", "ÖRTÜLÜKART", "PERDELİKART", "KAPANANKART", "SİLİNMİŞKART", "KAPSAYANKART", "İADELİKART", "KİLİTLİKART", "İNDİRİMLİKART"];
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
  const fatura = (accountId, govde, tutar) => must("fatura", api.post(`${W}/invoices`, { kind: "sale", accountId, issueDate: "2026-11-06", lines: [{ name: "Hizmet", qty: 1, unitPrice: tutar, discountRate: 0, vatRate: 0 }], force: true, ...govde }));
  const karttan = (id, govde) => must("karttan", api.post(`${W}/plans/${id}/entries`, { kind: "in", method: "cash", date: "2026-11-06", similarOk: true, ...govde }));
  const acikKalan = { cash: [], cheques: [], endorse: [], rest: "open" };
  const besinci = await cari("Beşinci Kişi");
  const kapsanan = (await fatura(besinci, { issueDate: "2026-11-01", payment: acikKalan }, 5511)).id;
  const kapsayan = await kart({ name: "KAPSAYANKART", total: "4738", accountId: besinci, coversBalance: true }, [["2026-11-04", "2356"], ["2026-12-22", "2382"]]);
  await karttan(kapsayan, { amount: "118", method: "bank", date: "2026-11-01" }); // banka hesabı açılmadan: hesabı atanmamış hareket
  const banka = await must("banka", api.post(`${W}/bank/accounts`, { bankName: "Ziraat", name: "Vadesiz", kind: "demand", useCheque: true, usePos: true, opening: { date: "2026-11-01", amount: "1.000", confirmed: true } }));
  s.gun("2026-11-06");
  await karttan(gizli, { amount: "1111" });
  await karttan(gizli, { amount: "303", method: "bank", bankAccountId: banka.id || banka.account?.id });
  await must("çek", api.post(`${W}/cheques`, { direction: "in", instrument: "cheque", accountId: hasan, planId: gizli, amount: "404", issueDate: "2026-11-06", dueDate: "2026-11-20", serialNo: "77", drawer: "Hasan Çınar" }));
  const taksitle = { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: 2, firstDue: "2026-12-06", everyMonths: 1 } };
  const fatma = await cari("Fatma Yurt");
  const satis = await fatura(fatma, { payment: taksitle }, 6066);
  const ortulu = (await must("fatura oku", api.get(`${W}/invoices/${satis.id}`))).plan.id;
  await must("kart adı", api.put(`${W}/plans/${ortulu}`, { name: "ÖRTÜLÜKART" }));
  await karttan(ortulu, { amount: "505" });
  // Aynı cariden alış: satışın kartıyla mahsuplaşır (fatura kapamasında kart satırı).
  const alis = await fatura(fatma, { kind: "purchase", number: "A-1", payment: acikKalan }, 1717);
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
  const pos = await must("POS", api.post(`${W}/bank/pos`, { name: "Mağaza POS", bankAccountId: banka.id || banka.account?.id, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: 2, installmentPayout: "monthly", provisionDays: 0, refundCommission: "none", validFrom: "2026-11-01", rates: [{ installments: 1, rate: "0" }] }));
  await karttan(kapsayan, { amount: "119", method: "card", posId: pos.id, installments: 1 });
  // Peşin ödenmiş faturanın iadesi carinin alacağı olur ve kartın taksitini kapatır.
  const altinci = await cari("Altıncı Kişi");
  const pesin = await fatura(altinci, { payment: { ...acikKalan, cash: [{ amount: 800, method: "cash" }] } }, 800);
  const iadeli = await kart({ name: "İADELİKART", total: "4690", accountId: altinci }, [["2026-11-05", "2347"], ["2026-12-05", "2343"]]);
  const iade = await fatura(altinci, { kind: "sale_return", originalId: pesin.id, lines: [{ originLineId: (await must("peşin", api.get(`${W}/invoices/${pesin.id}`))).lines[0].id, qty: 1 }], payment: {} });
  const yedinci = await cari("Yedinci Kişi");
  const kilitliFatura = (await fatura(yedinci, { payment: taksitle }, 5934)).id;
  const kilitli = (await must("fatura oku", api.get(`${W}/invoices/${kilitliFatura}`))).plan.id;
  await karttan(kilitli, { amount: "121" });
  await must("kart adı", api.put(`${W}/plans/${kilitli}`, { name: "KİLİTLİKART", status: "closed" }));
  const sekizinci = await cari("Sekizinci Kişi");
  await must("borç", api.post(`${W}/accounts/${sekizinci}/entries`, { kind: "debt", amount: "77", date: "2026-11-01", note: "elle borç", similarOk: true })); // bakiye kartın kalanından ayrılsın
  const indirimli = await kart({ name: "İNDİRİMLİKART", total: "5290", accountId: sekizinci }, [["2026-11-25", "2657"], ["2026-12-05", "2633"]]);
  await must("indirim", api.post(`${W}/plans/${indirimli}/discount`, { amount: "346", spread: "last" }));
  const indirimSatiri = (await must("cari", api.get(`${W}/accounts/${sekizinci}`))).ledger.find(line => line.credit).id;
  const indirimliFatura = (await fatura(sekizinci, { payment: acikKalan }, 88)).id; // Mahsup Et listesi: indirim satırı aday değildir
  const taslak = await fatura(fatma, { kind: "purchase", number: "A-2", status: "draft", payment: { ...acikKalan, endorse: [(await must("çekler", api.get(`${W}/cheques`))).cheques[0].id] } }, 900);
  // Öbür uçların kimlikleri: teklif, belge, serbest sayfa, sohbet.
  await must("teklif", api.post(`${W}/offers`, { kind: "offer", accountId: hasan, lines: [{ name: "Danışma", qty: 1, unitPrice: 10, vatRate: 0 }] }));
  await must("belge", api.raw("POST", `${W}/cases/${encodeURIComponent(caseKey)}/documents?name=belge.txt`, { body: Buffer.from("Sözleşme"), headers: { "content-type": "application/octet-stream", "x-hof-upload": "1" } }));
  await must("personel kartı", api.post(`${W}/staff`, { fullName: "Zeynep Ak" }));
  await must("serbest sayfa", api.post(`${W}/free`, { name: "Serbest" }));
  s.gun("2026-11-10");
  return { caseKey, hasan, fatma, ucuncu, dorduncu, gizli, sakli, ortulu, stokKarti, kapanan, silinen, besinci, altinci, yedinci, sekizinci, kapsayan, iadeli, kilitli, indirimli, indirimSatiri, indirimliFatura, taslak: taslak.id, kapsanan, iade: iade.id, kilitliFatura, satis: satis.id, alis: alis.id, urun: satilan.id };
}

// Kart adı, taksit açıklaması, taksit tutarları ve kartların kalanı. Kart toplamı (7.777, 6.066, 5.150) borç satırının tutarı olarak görünür kalır.
export const KART_IZI = [...KARTLAR, "GİZLİNOT"].map(ad => new RegExp(ad)).concat(["3333", "4444", "2121", "2319", "3033", "2575", "5959", "8181", "2356", "2382", "4738", "2347", "2343", "2967", "2657", "2633", "2287"].map(n => new RegExp(`(?<![\\d.,a-f-])${n[0]}\\.?${n.slice(1)}(?![\\da-f-]|[.,]\\d*[1-9])`)));
const KIMLIK = /\b(?:[a-z][a-z-]*-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|ev-[0-9a-z]+(?:-[0-9a-f]+)+)\b/g;
export const izleri = (yazi, haric = "") => { const temiz = yazi.replace(KIMLIK, "#"); return KART_IZI.filter(iz => iz.test(temiz) && !(haric && iz.test(haric))).map(iz => temiz.slice(Math.max(0, temiz.search(iz) - 40), temiz.search(iz) + 40).replace(/\s+/g, " ")); };

const CARILER = ["hasan", "fatma", "ucuncu", "dorduncu", "besinci", "altinci", "yedinci", "sekizinci"];
/** Uç kalıbı → örnek kayıtların gerçek kimlikleriyle yazılmış adresler. Kimliği bulunamayan parametre "x" kalır. */
function dolduran(side, v) {
  const sut = sql => side.db.prepare(sql).all().map(row => Object.values(row)[0]);
  const kimlikler = [
    [`${W}/accounts/`, CARILER.map(ad => v[ad])],
    [`${W}/plans/`, [v.gizli, v.sakli, v.ortulu, v.stokKarti, v.kapanan, v.kapsayan, v.iadeli, v.kilitli, v.indirimli]],
    [`${W}/invoices/`, [v.satis, v.alis, v.kapsanan, v.iade, v.kilitliFatura, v.indirimliFatura, v.taslak]],
    [`${W}/cheques/`, sut("SELECT id FROM cheques")],
    [`${W}/stock/`, [v.urun]],
    [`${W}/cases/`, [encodeURIComponent(v.caseKey)]],
    [`${W}/bank/accounts/`, sut("SELECT id FROM bank_accounts")],
    [`${W}/bank/events/`, sut("SELECT id FROM fin_events")],
    [`${W}/bank/pos/sales/`, sut("SELECT id FROM pos_sales")],
    [`${W}/bank/pos/`, sut("SELECT id FROM pos_terminals")],
    [`${W}/documents/`, sut("SELECT id FROM case_documents")],
    [`${W}/free/`, sut("SELECT id FROM free_sheets")],
    [`${W}/staff/`, sut("SELECT id FROM staff_members")],
    [`${W}/templates/`, ["mobilya"]],
    ["/api/chat/conversations/", sut("SELECT id FROM chat_conversations")],
    ["/api/admin/audit/batch/", sut("SELECT id FROM audit_events")],
    [`${W}/reports/`, ["cari-ekstre", "vade-takip", "nakit-akis"]],
    [`${W}/report-center/`, v.raporlar || []],
    [`${W}/offers/`, sut("SELECT id FROM trade_docs")],
  ];
  const ikili = (sql, parca) => sut(sql).map(ref => ref.replace("|", parca));
  const ciftler = [
    [`${W}/accounts/:id/entries/:entryId`, ikili("SELECT account_id || '|' || id FROM account_entries", "/entries/")],
    [`${W}/plans/:id/entries/:entryId`, ikili("SELECT plan_id || '|' || id FROM plan_entries", "/entries/")],
    [`${W}/plans/:id/items/:itemId`, ikili("SELECT plan_id || '|' || id FROM plan_items", "/items/")],
    [`${W}/stock/:id/moves/:moveId`, ikili("SELECT item_id || '|' || id FROM stock_moves", "/moves/")],
    [`${W}/accounts/:id/doubtful/:did`, ikili("SELECT account_id || '|' || id FROM doubtful_receivables", "/doubtful/")],
  ];
  return route => {
    const cift = ciftler.find(([kalip]) => route.startsWith(kalip));
    if (cift) return cift[1].map(ref => `${cift[0].split(":")[0]}${ref}${route.slice(cift[0].length)}`.replace(/:[A-Za-z]+/g, "x"));
    const ids = kimlikler.find(([prefix]) => route.startsWith(`${prefix}:`))?.[1];
    return (ids?.length ? ids : ["x"]).map(id => route.replace(/:[A-Za-z]+/, id).replace(/:[A-Za-z]+/g, "x"));
  };
}

/** Bütün GET uçları: { uç kalıbı: [adres…] }. */
export function adresler(side, v) {
  const sut = sql => side.db.prepare(sql).all().map(row => Object.values(row)[0]);
  const doldur = dolduran(side, v);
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
    [`${W}/whatsapp/history`]: CARILER.map(ad => `?accountId=${v[ad]}`), [`${W}/plans/taksitlendirilebilir`]: CARILER.map(ad => `?account=${v[ad]}`),
    [`${W}/invoices/toplu.pdf`]: [`?ids=${[v.satis, v.kapsanan, v.iade].join(",")}`], [`${W}/invoices/last-prices`]: [`?item=${v.urun}&account=${v.ucuncu}`],
    [`${W}/bank/pos/preview`]: sut("SELECT id FROM pos_terminals").map(id => `?pos=${id}&amount=100&installments=1`), [`${W}/bank/pos/origins`]: [`?plan=${v.kapsayan}`, `?party=${v.besinci}`],
    [`${W}/bank/pos/row`]: sut("SELECT 'plan_entries:' || id FROM plan_entries WHERE method = 'card'").map(ref => `?row=${ref}`), [`${W}/document-share/fields`]: ["?tab=Dosyalar"], [`${W}/insight/records`]: ["?list=topAmount"],
    [`${W}/invoices/returnable`]: [`?kind=sale_return&account=${v.fatma}`, `?kind=sale_return&accountId=${v.fatma}`],
    "/api/admin/audit": ["?q=GİZLİKART"], "/api/admin/audit/where": ["?q=GİZLİKART"], "/api/admin/trash": ["?q=KART"],
    [`${W}/report-center/:id`]: ["?preset=all", `?preset=all&account=${v.hasan}`, "?preset=thisYear&planStatus=all"], [`${W}/report-center/:id/pdf`]: [`?preset=all&account=${v.hasan}`], [`${W}/report-center/:id/xlsx`]: [`?preset=all&account=${v.hasan}`],
  };
  const out = {};
  for (const route of getRoutes()) {
    if (route === "/api/events") continue; // canlı akış uzun bağlantıdır; ayrıca sınanır
    out[route] = doldur(route).flatMap(adres => ["", ...(ekler[route] || [])].map(ek => encodeURI(decodeURI(adres)).replace(/%252F/g, "%2F") + encodeURI(ek)));
  }
  const mobil = ["/session", "/accounts", "/accounts?q=GİZLİKART", "/accounts/search?q=Hasan", ...CARILER.map(ad => v[ad]).flatMap(id => [`/accounts/${id}`, `/accounts/${id}/statement.pdf`]), "/cash", "/bank", "/bank/accounts", "/stock", `/stock/${v.urun}`, "/plans", "/overview", "/reports", ...["mizan", "cari-listesi", "taksit-kartlari", "taksit-vadeleri", "geciken-taksitler", "taksit-tahsilatlari"].map(id => `/reports/${id}`)];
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

/** Oturumu, lisansı ve kurulumu ilgilendiren yazma uçları gövdesiz taramaya girmez (oturum kapanır, dışarı bağlanılır). */
const YAZMA_DISI = /^\/api\/(auth|license|admin\/(update|recovery|network|backups|devir|mobile)|companies|mobile)\b/;
/**
 * Yazma uçlarının hepsi (yönlendiriciden) boş gövdeyle ve gerçek kimliklerle: yanıtın ve ret iletisinin izleri (haric: tara'daki gibi). Silme uçları en sonda. { sizan: Map(yöntem uç → örnekler), tamam: 200 dönen uçlar, uc: sayı }.
 */
export async function yazmaTara(client, side, v, haric = "") {
  const doldur = dolduran(side, v);
  const istekler = ["post", "put", "patch", "delete"].flatMap(yontem => routesOf(yontem).filter(route => !YAZMA_DISI.test(route)).map(route => [yontem, route, doldur(route)]));
  const sizan = new Map();
  const tamam = new Set();
  for (const [yontem, route, adres] of istekler) for (const url of adres) {
    const res = await client.raw(yontem.toUpperCase(), url, yontem === "delete" ? {} : { body: "{}", headers: { "content-type": "application/json" } });
    if (res.status === 200) tamam.add(`${yontem} ${route}`);
    const izler = izleri(metin(res), haric);
    if (izler.length) sizan.set(`${yontem} ${route}`, izler);
  }
  return { sizan, tamam, uc: istekler.length };
}
