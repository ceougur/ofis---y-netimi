// 2.5.3 P3a — Devir görünüm paketi (SAYI DEĞİŞMEZ): B 211 (1) son denetimde duran devrin Devir Raporu, B 211 (2) 'Hareketler' Kod sütununda Türkçe tablo adı, B 221 (F-8 (b) = A)
// Muhasebe rolü Devir Raporu'nu okur (yazma uçları kapalı), B 223 / B 225 okunur yedek adı (tek saat; UTC ve Europe/Istanbul), B 224 Geri Al'dan sonra bekleyen işlemin adı,
// B 207 (1) yönetici gözündeki devir fatura kaleminin etiketi devirsizdekiyle aynı.
// Veri programın KENDİ API'sinden (ders 17); son denetim reddi YALNIZ TEST kancasıyla (boz = "kasa": kopyada yeni yılın kasa açılışı bozulur — 2.5.2 D4a TUR 6 ile aynı yol).
// DERS 59 — HANGİ YANLIŞ KOD BU TESTİ GEÇERDİ?
//   - Son denetimin reddini rapora taşımayan kod (taban): ön izleme yanıtında 'durmaRaporu' yok, Özet 'Devri Durduran Neden: Yok' → KIRMIZI.
//   - Nedeni ekleyip tutar satırlarını yeniden hesaplayan / değiştiren kod: durma raporunun 'Devri Durduran Nedenler' ve Özet satırı DIŞINDAKİ bütün satırları ön izlemenin raporuyla
//     BİREBİR karşılaştırılır (eşdeğerlik) → KIRMIZI. Sayacı yanlış (ön denetim nedenleri + son denetim) toplayan kod: özet kutusu tam '1' beklenir.
//   - İkinci (başarılı) denemeden sonra eski nedeni bırakan kod: ikinci Denetle bitince 'durmaRaporu' YOK beklenir.
//   - Yalnız ekran verisini düzeltip PDF / Excel'i ön denetim raporuyla bırakan kod: PDF ve Excel'de 'Devir Denetimi Tutmadı' cümlesi aranır.
//   - Tablo adını yalnız bilinen birkaç tabloda çeviren kod: planın B / A / O sınıfındaki HER tablo için Türkçe ad zorunlu; rapordaki Hareketler satırlarında iç ad (küçük harf + alt çizgi) yok.
//   - Muhasebe'ye bütün devir uçlarını açan kod: ön izleme / Denetle / Devri Başlat / Geri Al / Devir Yedekleri Muhasebe'de 403 beklenir; Avukat ve Personel raporda da 403.
//   - Yedek adındaki saati sunucunun saat diliminden bir kez, istemcinin saat diliminden bir kez yazan kod (taban: '11.12.2026 00:31' + '03:31'): adda TEK saat (HH:MM) beklenir ve o saat
//     bu sürecin yerel saatidir (test iki TZ'de koşulur: UTC ve Europe/Istanbul farklı saat verir).
//   - Geri Al'dan sonra da 'Devri Yenile:' yazan kod: bekleyen işlem 'devri-geri-al' ve düğme cümlesi 'Devri Geri Al: …' beklenir.
//   - Devir kalemini 'Devir: <no> (<gün>)' diye bırakan kod (taban): devirli yönetici gözündeki etiket devirsiz yönetici gözündekiyle ('Satış faturası <no>') aynı beklenir.
import "./fixtures/surec-saati-sabah.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { after, describe, it } from "node:test";
import { apiOf, boot, must, pdfText, xlsxSheets } from "./banka-210-ortak.mjs";
import { applyDry, NOW } from "./fixtures/devir-d4b1-ortak.mjs";
import { ROOT, restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { geriAl } from "./fixtures/devir-d4c1-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";
import { createUser, removeTestDir } from "./helpers.mjs";
import { DEVIR_TABLE_CLASSES } from "../server/lib/devir/plan-reader.mjs";
import * as report from "../server/lib/devir/report.mjs";
import { devirYenileIletisi } from "../server/lib/devir/iletiler.mjs";
import * as routes from "../server/routes/devir.mjs";

const K = "2026-12-31";
const STOP = "Devri Durduran Nedenler";
const INTERNAL = /^[a-z]+(_[a-z]+)+$|^(payments|invoices|trash|cheques|plans|users|roles|sessions)$/;

function loadD5() {
  const src = readFileSync(new URL("../client/assets/hof-devir.js", import.meta.url), "utf8");
  const start = src.indexOf("/* D5-SAF-BASLA */");
  const end = src.indexOf("/* D5-SAF-BITIS */");
  assert.ok(start > 0 && end > start, "hof-devir.js saf blok işaretleri bulunamadı");
  const box = { Intl, URLSearchParams, Date };
  vm.runInNewContext(`${src.slice(start, end)}\nthis.D5 = D5;`, box);
  return box.D5;
}
const fn = name => {
  const D5 = loadD5();
  assert.equal(typeof D5[name], "function", `D5.${name} yok`);
  return D5[name];
};

describe("P3a B 211 (2) — 'Hareketler' Kod sütunu Türkçe tablo adı", () => {
  it("planın B / A / O sınıfındaki (raporda görünen) her tablonun Türkçe adı var; ad iç ad değil", () => {
    assert.equal(typeof report.tableName, "function", "report.tableName yok");
    const shown = Object.entries(DEVIR_TABLE_CLASSES).filter(([, rule]) => rule.sinif !== "D").map(([table]) => table);
    assert.ok(shown.length >= 20, `ön koşul: tablo listesi dolu (${shown.length})`);
    const missing = shown.filter(table => !Object.hasOwn(report.TABLE_NAMES, table));
    assert.deepEqual(missing, [], "Türkçe adı olmayan tablolar");
    for (const table of shown) {
      const name = report.tableName(table);
      assert.ok(!INTERNAL.test(name) && /^[A-ZÇĞİÖŞÜ]/.test(name), `${table} → ${name}`);
    }
    assert.equal(report.tableName("yeni_bir_tablo"), "Diğer Kayıtlar");
  });
});

describe("P3a B 211 (1) — devir SON DENETİMDE durunca Devir Raporu nedeni gösterir (ekran = PDF = Excel; tutar satırları aynen)", () => {
  const opened = [];
  after(async () => {
    routes.__devirUygulamaTest.boz = "";
    for (const side of opened) await side.server.close().catch(() => {});
  });
  it("Denetle son denetimde durur → ön izlemenin raporu 1 neden; Özet 'Yok' değil; öbür satırlar BİREBİR; ikinci başarılı Denetle'de neden kalkar", async () => {
    const side = await boot({ now: NOW });
    opened.push(side);
    const api = side.api;
    await api.post("/api/workspace/bank/setup/dismiss", {});
    await must("Kasa", api.post("/api/workspace/cash", { kind: "in", amount: "50", date: "2026-12-01", description: "Kasa", cashForce: true }));
    await must("Ocak gider", api.post("/api/workspace/cash", { kind: "out", amount: "5", date: "2027-01-03", description: "Ocak gideri" }));
    routes.__devirUygulamaTest.boz = "kasa";
    let preview;
    let job;
    try {
      ({ preview, job } = await applyDry(api, { option: "borc-alacak" }));
    } finally {
      routes.__devirUygulamaTest.boz = "";
    }
    assert.equal(job.state, "stopped", "ön koşul: son denetim durdurdu");
    assert.equal(job.nedenler[0].kod, "degismez");
    const base = preview.result.rapor;
    assert.equal(base.summary.find(([label]) => label === "Devri Durduran Neden")[1], "Yok", "ön koşul: ön denetim temiz (taban gösterimi Yok)");
    const view = await must("ön izleme", api.get(`/api/admin/devir/preview/${preview.id}`));
    const durma = view.durmaRaporu;
    assert.ok(durma && Array.isArray(durma.rows), `durmaRaporu yok: ${Object.keys(view).join(",")}`);
    assert.equal(durma.summary.find(([label]) => label === "Devri Durduran Neden")[1], "1");
    const ozet = durma.rows.find(row => row[0] === "Özet" && row[1] === "Devri Durduran Neden");
    assert.equal(ozet[2], "1 neden (Devri Durduran Nedenler bölümünde)");
    const stopRows = durma.rows.filter(row => row[0] === STOP);
    const ileti = job.nedenler[0];
    assert.deepEqual(stopRows.slice(0, 4).map(row => [row[1], row[2]]), [
      [ileti.baslik, `Ne Oldu: ${ileti.neOldu}`],
      [ileti.baslik, `Neden Duruyor: ${ileti.neden}${ileti.guvence ? ` ${ileti.guvence}` : ""}`],
      [ileti.baslik, `Ne Yapmalı: ${ileti.neYapmali.map((step, index) => `(${index + 1}) ${step}`).join(" ")}`],
      [ileti.baslik, `Nereye: ${ileti.nereye.ekran}`],
    ]);
    assert.equal(ileti.baslik, "Devir Denetimi Tutmadı");
    assert.ok(!stopRows.some(row => row[1] === "Yok"), "'Yok' satırı kalktı");
    assert.match(durma.subtitle, / · Devir Durdu$/);
    // Eşdeğerlik: neden bölümü ve Özet satırı dışındaki her satır (tutarlar dahil) ön izlemenin raporuyla aynı.
    const rest = rapor => rapor.rows.filter(row => row[0] !== STOP && !(row[0] === "Özet" && row[1] === "Devri Durduran Neden"));
    assert.deepEqual(rest(durma), rest(base));
    assert.deepEqual(durma.headers, base.headers);
    assert.deepEqual(durma.summary.filter(([label]) => label !== "Devri Durduran Neden"), base.summary.filter(([label]) => label !== "Devri Durduran Neden"));
    // Hareketler Kod sütunu iç ad taşımaz (B 211 (2), programın gerçek raporunda).
    const moves = durma.rows.filter(row => row[0] === "Hareketler" && row[1] !== "TOPLAM");
    assert.ok(moves.length >= 2, `ön koşul: Hareketler dolu (${moves.length})`);
    for (const row of moves) assert.ok(!INTERNAL.test(String(row[1])), `iç ad: ${row[1]}`);
    assert.ok(moves.some(row => row[1] === "Kasa Hareketleri"), JSON.stringify(moves.map(row => row[1])));
    // PDF ve Excel aynı veriyi taşır.
    const pdf = await api.raw("GET", `/api/admin/devir/preview/${preview.id}/report.pdf`);
    assert.equal(pdf.status, 200);
    const flat = pdfText(pdf.buffer).replace(/\s+/g, "");
    for (const row of stopRows) assert.ok(flat.includes(String(row[2]).replace(/\s+/g, "")), `PDF'te yok: ${row[2]}`);
    assert.ok(flat.includes("1neden(DevriDurduranNedenlerbölümünde)"), "PDF Özet satırı");
    const xlsx = await api.raw("GET", `/api/admin/devir/preview/${preview.id}/report.xlsx`);
    assert.equal(xlsx.status, 200);
    const sheet = xlsxSheets(xlsx.buffer)["Devir Raporu"];
    const header = sheet.findIndex(row => row[0] === "Bölüm");
    const body = sheet.slice(header + 1).filter(row => row.length && row[0]);
    assert.deepEqual(body.filter(row => row[0] === STOP).map(row => [String(row[1]), row[2]]), stopRows.map(row => [row[1], row[2]]), "Excel neden satırları");
    // İkinci deneme (kanca yok) başarılı → durma raporu kalkar (rapor yeniden yalnız ön denetimi taşır).
    const again = await api.post("/api/admin/devir/uygula-dene", { company: ROOT, cutoff: K, option: "borc-alacak", previewId: preview.id });
    assert.equal(again.status, 200, JSON.stringify(again.data).slice(0, 400));
    let second;
    for (let i = 0; i < 12000; i += 1) {
      second = (await api.get(`/api/admin/devir/uygula-dene/${again.data.id}`)).data;
      if (second.state !== "running") break;
      await new Promise(resolve => setTimeout(resolve, 25));
    }
    assert.equal(second.state, "done", JSON.stringify(second.nedenler || []).slice(0, 400));
    const view2 = await must("ön izleme 2", api.get(`/api/admin/devir/preview/${preview.id}`));
    assert.equal(view2.durmaRaporu, undefined, "başarılı denemeden sonra eski neden kalmaz");
    console.log(`P3A-DURMA ${JSON.stringify({ ozet: ozet[2], kutu: durma.summary.find(([label]) => label === "Devri Durduran Neden")[1], neden: stopRows.map(row => row[2]) })}`);
  });
});

describe("P3a B 221 (F-8 (b) = A) — Muhasebe rolü Devir Raporu'nu okur; devir işlemleri kapalı", () => {
  const opened = [];
  after(async () => {
    for (const side of opened) await side.server.close().catch(() => {});
  });
  it("iki rol × uç tablosu: yönetici ve Muhasebe rapor / PDF / Excel 200; Avukat / Personel 403; Muhasebe yazma uçlarında 403", async () => {
    const first = await boot({ now: NOW });
    opened.push(first);
    await first.api.post("/api/workspace/bank/setup/dismiss", {});
    await must("kasa açılışı", first.api.post("/api/workspace/cash/opening", { amount: "1000", date: "2026-01-01" }));
    await must("Ocak gider", first.api.post("/api/workspace/cash", { kind: "out", amount: "75", date: "2027-01-04", description: "Ocak gideri" }));
    const { job } = await takas(first.api, { company: ROOT });
    assert.equal(job.state, "done", JSON.stringify(job.nedenler || []).slice(0, 600));
    const side = await restart(first);
    opened.push(side);
    const q = `company=${ROOT}&year=2026`;
    const clients = {};
    for (const role of ["muhasebe", "avukat", "personel"]) clients[role] = apiOf(await createUser(side.server, side.api.client, { username: `p3a-${role}`, role }));
    const table = [];
    const read = ["/api/admin/devir/rapor", "/api/admin/devir/rapor.pdf", "/api/admin/devir/rapor.xlsx"];
    for (const url of read) {
      for (const [role, api] of [["admin", side.api], ...Object.entries(clients)]) {
        const res = url.endsWith("rapor") ? await api.get(`${url}?${q}`) : await api.raw("GET", `${url}?${q}`);
        table.push(`${role} GET ${url} ${res.status}`);
        assert.equal(res.status, role === "admin" || role === "muhasebe" ? 200 : 403, `${role} ${url}`);
      }
    }
    const raporMuhasebe = await must("muhasebe rapor", clients.muhasebe.get(`/api/admin/devir/rapor?${q}`));
    const raporAdmin = await must("admin rapor", side.api.get(`/api/admin/devir/rapor?${q}`));
    assert.deepEqual(raporMuhasebe.rapor, raporAdmin.rapor, "Muhasebe aynı raporu görür");
    const writes = [
      ["POST", "/api/admin/devir/preview", { company: ROOT, cutoff: K, option: "borc-alacak" }],
      ["POST", "/api/admin/devir/uygula-dene", { company: ROOT, cutoff: K, option: "borc-alacak", previewId: "x" }],
      ["POST", "/api/admin/devir/uygula", { company: ROOT, cutoff: K, option: "borc-alacak", previewId: "x" }],
      ["POST", "/api/admin/devir/geri-al", { company: ROOT, confirm: "001" }],
      ["POST", "/api/admin/devir/yenile", { company: ROOT, year: "2026" }],
      ["POST", "/api/admin/devir/archives/verify", { company: ROOT, year: "2026" }],
      ["POST", "/api/admin/devir/backups/verify", {}],
      ["GET", "/api/admin/devir/backups"],
      ["GET", "/api/admin/devir/archives"],
      ["GET", `/api/admin/devir/geri-al/on-bilgi?company=${ROOT}`],
    ];
    for (const [method, url, body] of writes) {
      const res = method === "GET" ? await clients.muhasebe.get(url) : await clients.muhasebe.post(url, body);
      table.push(`muhasebe ${method} ${url} ${res.status}`);
      assert.equal(res.status, 403, `muhasebe ${method} ${url}: ${res.status}`);
    }
    console.log(`P3A-YETKI\n${table.join("\n")}`);
  });
});

describe("P3a B 224 — Geri Al'dan sonra bekleyen işlem 'Devri Geri Al' adıyla (yalnız etiket; ileti aynen)", () => {
  const opened = [];
  after(async () => {
    for (const side of opened) await side.server.close().catch(() => {});
  });
  it("001: devir → yeniden başlat → Geri Al hazırlandı → archives[].yenile.bekleyen = 'devri-geri-al'; düğme cümlesi 'Devri Geri Al: …'", async () => {
    const first = await boot({ now: NOW });
    opened.push(first);
    await first.api.post("/api/workspace/bank/setup/dismiss", {});
    await must("kasa açılışı", first.api.post("/api/workspace/cash/opening", { amount: "1000", date: "2026-01-01" }));
    const { job } = await takas(first.api, { company: ROOT });
    assert.equal(job.state, "done", JSON.stringify(job.nedenler || []).slice(0, 600));
    const pendingDevir = (await must("arşivler", first.api.get("/api/admin/devir/archives"))).archives.filter(row => row.companyId === ROOT && row.yenile?.durum === "yeniden-baslatma-bekliyor");
    const side = await restart(first);
    opened.push(side);
    const { job: undo } = await geriAl(side.api, { company: ROOT, code: "001" });
    assert.equal(undo.state, "done", JSON.stringify(undo.nedenler || []).slice(0, 600));
    const rows = (await must("arşivler", side.api.get("/api/admin/devir/archives"))).archives.filter(row => row.companyId === ROOT);
    assert.ok(rows.length >= 1, "ön koşul: 2026 arşivi listede");
    const pending = rows.filter(row => row.yenile?.durum === "yeniden-baslatma-bekliyor");
    assert.ok(pending.length >= 1, `ön koşul: bekleyen yeniden başlatma: ${JSON.stringify(rows.map(row => row.yenile)).slice(0, 400)}`);
    for (const row of pending) assert.equal(row.yenile.bekleyen, "devri-geri-al");
    for (const row of pendingDevir) assert.equal(row.yenile.bekleyen, "devir", "devirden sonra (yeniden başlatmadan önce) bekleyen işlem devir");
    const d = fn("yenileDugmesi")(pending[0].yenile);
    assert.equal(d.acik, false);
    assert.match(d.cumle, /^Devri Geri Al: /);
    assert.doesNotMatch(d.cumle, /^Devri Yenile/);
    console.log(`P3A-BANT ${JSON.stringify({ once: `Devri Yenile: ${String(pending[0].yenile.neden?.baslik || "").replace(/[.!]+$/, "")}.`, sonra: d.cumle })}`);
  });
  it("saf: bekleyen alanı yoksa / bilinmiyorsa eski cümle (Devri Yenile: …) aynen", () => {
    const neden = devirYenileIletisi("yeniden-baslatma-bekliyor", { sirket: "001 · Test" });
    for (const [bekleyen, want] of [[undefined, "Devri Yenile"], ["bilinmeyen", "Devri Yenile"], ["devri-yenile", "Devri Yenile"], ["devir", "Yıl Sonu Devri"], ["devri-geri-al", "Devri Geri Al"]]) {
      const d = fn("yenileDugmesi")({ mumkun: false, durum: "yeniden-baslatma-bekliyor", neden, ...(bekleyen ? { bekleyen } : {}) });
      assert.ok(d.cumle.startsWith(`${want}: `), `${bekleyen}: ${d.cumle}`);
    }
    // Başka durumda bekleyen alanı yok sayılır.
    assert.ok(fn("yenileDugmesi")({ mumkun: false, durum: "engel", neden, bekleyen: "devri-geri-al" }).cumle.startsWith("Devri Yenile: "));
  });
});

describe("P3a B 223 / B 225 — okunur yedek adı, TEK saat (bu sürecin saat dilimi)", () => {
  it(`${process.env.TZ || "(TZ yok)"}: '2026-12-11T00-21-27-882Z-devir-oncesi-2026' → '<gün.ay.yıl SS:DD> — Devir Öncesi Yedek (2026)'`, () => {
    const yedekAdi = fn("yedekAdi");
    const at = new Date("2026-12-11T00:21:27.882Z");
    const pad = n => String(n).padStart(2, "0");
    const local = `${pad(at.getDate())}.${pad(at.getMonth() + 1)}.${at.getFullYear()} ${pad(at.getHours())}:${pad(at.getMinutes())}`;
    const name = yedekAdi("2026-12-11T00-21-27-882Z-devir-oncesi-2026");
    assert.equal(name, `${local} — Devir Öncesi Yedek (2026)`);
    assert.equal((name.match(/\d{2}:\d{2}/g) || []).length, 1, "tek saat");
    if (process.env.TZ === "Europe/Istanbul") assert.equal(name, "11.12.2026 03:21 — Devir Öncesi Yedek (2026)");
    if (process.env.TZ === "UTC") assert.equal(name, "11.12.2026 00:21 — Devir Öncesi Yedek (2026)");
    // Alındı anı (sunucunun ISO zamanı) verilirse o okunur; tür adları.
    assert.equal(yedekAdi("2026-12-11T00-21-27-882Z-devri-geri-al-oncesi-2026", { alindi: "2026-12-11T00:21:27.882Z" }), `${local} — Devri Geri Al Öncesi Yedek (2026)`);
    assert.equal(yedekAdi("2026-12-11T00-21-27Z-devri-yenile-oncesi-2026"), `${local} — Devri Yenile Öncesi Yedek (2026)`);
    // Tanınmayan ad aynen (kullanıcının elle adlandırdığı yedek).
    assert.equal(yedekAdi("benim-yedegim"), "benim-yedegim");
    assert.equal(yedekAdi(""), "");
  });
});

describe("P3a B 207 (1) — yönetici gözünde devir fatura kaleminin etiketi devirsizdekiyle aynı (Nakit Akış)", () => {
  let devirsiz;
  let devirli;
  after(async () => {
    await devirli?.server.close().catch(() => {});
    if (devirli?.root) removeTestDir(devirli.root);
    await devirsiz?.server.close().catch(() => {});
  });
  it("K'de açık satış ve alış faturası: devirli 'Satış faturası <no>' / 'Alış faturası <no>' (devirsizdeki gibi); tarih / tutar / yön aynen", async () => {
    devirsiz = await boot({ now: NOW, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
    const api = devirsiz.api;
    const clock = devirsiz.server.clock;
    await api.post("/api/workspace/bank/setup/dismiss", {});
    clock.set("2026-12-30T10:00:00+03:00");
    await must("kasa açılışı", api.post("/api/workspace/cash/opening", { amount: "90000", date: "2026-01-01" }));
    const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
    const customer = (await must("müşteri", api.post("/api/workspace/accounts", { name: "P3a Müşteri", type: "customer" }))).id;
    const supplier = (await must("tedarikçi", api.post("/api/workspace/accounts", { name: "P3a Tedarikçi", type: "supplier" }))).id;
    const invoice = (kind, accountId, issueDate, amount, dueDate) => must(`fatura ${kind}`, api.post("/api/workspace/invoices", { kind, accountId, issueDate, ...(kind === "purchase" ? { number: "TED2026000000077" } : {}), lines: [{ name: "Hizmet", qty: 1, unitPrice: amount, discountRate: 0, vatRate: 0 }], payment: { ...pay, dueDate }, force: true }));
    await invoice("sale", customer, "2026-12-10", 1200, "2027-01-20");
    await invoice("purchase", supplier, "2026-12-12", 800, "2027-01-25");
    clock.set(NOW.time);
    devirli = await devirliKur(devirsiz, { K, option: "borc-alacak", now: NOW });
    const rowsOf = async side => {
      const flow = await must("nakit akış", side.api.get("/api/workspace/overview/nakit-akisi?preset=next30&overdue=1"));
      return [...flow.rows, ...flow.overdue].filter(row => /^P3a /.test(row.party || "")).map(row => [row.party, row.date, row.amount, row.direction, row.label].join("|")).sort();
    };
    const want = await rowsOf(devirsiz);
    assert.equal(want.length, 2, `ön koşul: iki fatura satırı: ${JSON.stringify(want)}`);
    assert.ok(want.every(row => /\|(Satış|Alış) faturası /.test(row)), JSON.stringify(want));
    const got = await rowsOf(devirli);
    assert.deepEqual(got, want, "devirli yönetici gözü (gün / tutar / yön / etiket) = devirsiz");
    console.log(`P3A-ETIKET ${JSON.stringify({ devirsiz: want, devirli: got })}`);
  });
});

// B 220 — F-8 (a) = A ("devirde defter türü şirket ayarından arşive"): DOĞRULAMA (kod değişmedi). Hangi yanlış kod geçerdi? Defter türünü sabit 'Seçilmedi' yazan ya da arşive
// taşımayan kod: şirkette 'Bilanço Esası' seçiliyken rapor kutusu ve arşivin ayarı 'Bilanço Esası' / 'balance' beklenir; seçilmemişse 'Seçilmedi' (sessiz çıkarım yok).
describe("P3a B 220 — defter türü şirket ayarından Devir Raporu'na ve arşive", () => {
  const opened = [];
  after(async () => {
    for (const side of opened) await side.server.close().catch(() => {});
  });
  it("Fatura Ayarları'nda 'Bilanço Esası' → ön izleme raporu, uygulanan rapor ve 2026 arşivinin ayarı 'Bilanço Esası'", async () => {
    const first = await boot({ now: NOW });
    opened.push(first);
    const api = first.api;
    await api.post("/api/workspace/bank/setup/dismiss", {});
    await must("kasa açılışı", api.post("/api/workspace/cash/opening", { amount: "1000", date: "2026-01-01" }));
    const before = await must("ayarlar", api.get("/api/workspace/invoices/settings"));
    assert.equal(before.bookType, "unset", "ön koşul: seçilmemiş");
    const put = await api.put("/api/workspace/invoices/settings", { bookType: "balance" });
    assert.equal(put.status, 200, JSON.stringify(put.data).slice(0, 300));
    assert.equal((await must("ayarlar", api.get("/api/workspace/invoices/settings"))).bookType, "balance");
    const { preview, job } = await takas(api, { company: ROOT });
    assert.equal(job.state, "done", JSON.stringify(job.nedenler || []).slice(0, 600));
    assert.equal(preview.result.rapor.summary.find(([label]) => label === "Defter Türü (Arşivin)")[1], "Bilanço Esası");
    const side = await restart(first);
    opened.push(side);
    const applied = await must("uygulanan rapor", side.api.get(`/api/admin/devir/rapor?company=${ROOT}&year=2026`));
    assert.equal(applied.rapor.summary.find(([label]) => label === "Defter Türü (Arşivin)")[1], "Bilanço Esası");
    assert.equal((await must("arşiv ayarı", side.api.get("/api/workspace/invoices/settings?hofArchive=2026"))).bookType, "balance", "arşiv şirketin defter türünü taşır");
    assert.equal((await must("yeni yıl ayarı", side.api.get("/api/workspace/invoices/settings"))).bookType, "balance", "yeni yıl da aynı ayarla sürer");
  });
});
