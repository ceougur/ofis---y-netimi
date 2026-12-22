// 2.5.4 DEVİR (iş emri 3.1–3.3, 3.8; kabul hücreleri 2–8, 16 ve 25) — ekranda olmayan 'Ön İzleme'yi yeniden başlatın' adımı yok, Yenile oturumunun dili, Kapanış satırının adı, saklı
// raporun okunuşu, PDF özet kutularında kesilmeyen değer, oturumda kilitli faturanın nedeni. Devir hesabı DEĞİŞMEZ: sayılar elden, plandaki örnekten (satış 10.000, gider 4.000).
// DERS 59 — HANGİ YANLIŞ KOD BU TESTİ GEÇERDİ?
//   - Tek yeri unutan metin değişikliği: bütün devir kaynaklarının dize metinleri taranır (3); adı değiştirirken sayıyı / işareti değiştiren: üç sütun üç ayrı değer (5).
//   - Eski kalıbı silen yenileAdimi: eski cümleler aynı sonucu verir; genel kalıbı önce deneyen: 'Yıl Sonu Devri'ne dönüp düzeltme …' çıkardı (4).
//   - Kutuyu herkese yükselten PDF: sığan 3 ve 12 kutulu rapor 2.5.3'ün parmak iziyle bayt bayt (8); yalnız dikeyi düzelten: yatay da denenir (7).
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, it, after } from "node:test";
import { fileURLToPath } from "node:url";
import { inflateSync } from "node:zlib";
import { removeTestDir } from "./helpers.mjs";
import { K, NOW, ROOT, at, basicScenario, boot, must, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import * as preflight from "../server/lib/devir/preflight.mjs";
import * as iletiler from "../server/lib/devir/iletiler.mjs";
import { readableStoredReport } from "../server/lib/devir/report.mjs";
import { reportPdf } from "../server/lib/report-files.mjs";
import { previewOf } from "./fixtures/devir-d4b1-ortak.mjs";
import { oturum, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { pdfText } from "./banka-210-ortak.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const P = "Yıl Sonu Devri'ne dönüp Ön Denetim adımında Yeniden Denetle'ye basın";
const ESKI_P = "Yıl Sonu Devri'ne dönüp Ön İzleme'yi yeniden başlatın";
const BITIR = "Düzeltme oturumunda Bitir'e yeniden basın";
const YENI_AD = "Kapanış Öncesi / Kapanış Sonrası / Kapanış Tutarı";
const roots = [];
const servers = [];
after(async () => {
  for (const server of servers) await server.app.close().catch(() => {});
  for (const dir of roots) removeTestDir(dir);
});
const open = async () => {
  const side = await boot({ now: NOW });
  roots.push(side.server.root);
  servers.push(side.server);
  return side;
};
/** Yorumlar hariç kaynak satırları (dize metinleri). */
const codeLines = file => readFileSync(file, "utf8").split(/\r?\n/).filter(line => !/^\s*(\/\/|\*|\/\*)/.test(line)).map(line => line.replace(/\s\/\/ .*$/, ""));

describe("2.5.4 devir 3.1 — tek düğme adı", () => {
  it("3: devirle ilgili hiçbir sunucu ve ekran metninde 'Ön İzleme'yi (yeniden) başlat' yok (saklı kayıtları tanıyan kalıplar hariç)", () => {
    const dir = path.join(HERE, "..", "server", "lib", "devir");
    const files = [...readdirSync(dir).filter(name => name.endsWith(".mjs")).map(name => path.join(dir, name)), path.join(HERE, "..", "server", "routes", "devir.mjs"), path.join(HERE, "..", "client", "assets", "hof-devir.js")];
    const bulunan = files.flatMap(file => codeLines(file).filter(line => /Ön İzleme'yi (yeniden )?başlat/.test(line) && !/text\.match\(|^const RESTART_ESKI = /.test(line)).map(line => `${path.basename(file)}: ${line.trim().slice(0, 160)}`));
    assert.deepEqual(bulunan, []);
  });
  it("uygulama iletileri: adımlar yeni adla, öbür adımlar aynen", () => {
    assert.deepEqual(iletiler.devirUygulamaIletisi("on-denetim", { adet: 1 }).neYapmali, ["Aşağıdaki her nedenin yapılacaklarını sırayla uygulayın.", `${P}.`, "Durduran neden kalmayınca devri yeniden onaylayın."]);
  });
  it("2 ve 16: ön izlemesiz (409), bayat (409) ve bellekten düşen (404) ön izleme Ön Denetim'deki Yeniden Denetle'yi söyler; o düğme ekranda var", async () => {
    const side = await open();
    const { c } = await basicScenario(side.api);
    const uygula = previewId => side.api.post("/api/admin/devir/uygula", { company: ROOT, cutoff: K, option: "borc-alacak", ...(previewId ? { previewId } : {}) });
    const adimVar = (yanit, status, ad) => {
      assert.equal(yanit.status, status, `${ad}: ${JSON.stringify(yanit.data).slice(0, 400)}`);
      const metin = JSON.stringify(yanit.data);
      assert.doesNotMatch(metin, /Ön İzleme'yi (yeniden )?başlat/, ad);
      assert.ok(metin.includes(P), `${ad}: ${metin.slice(0, 600)}`);
    };
    adimVar(await uygula(""), 409, "ön izlemesiz");
    adimVar(await uygula("yok-boyle-bir-on-izleme"), 409, "bilinmeyen ön izlemeyle başlatma");
    const preview = await previewOf(side.api);
    await must("ön izlemeden sonra kayıt", side.api.post(`/api/workspace/accounts/${c}/entries`, { kind: "debt", amount: "10", date: "2026-12-06", note: "Sonradan" }));
    adimVar(await uygula(preview.id), 409, "bayat ön izleme");
    adimVar(await side.api.get("/api/admin/devir/preview/yok-boyle-bir-on-izleme"), 404, "bellekten düşen ön izleme");
    assert.match(readFileSync(path.join(HERE, "..", "client", "assets", "hof-devir.js"), "utf8"), />Yeniden Denetle</, "düğme ekranda yok");
  });
});

describe("2.5.4 devir 3.2 — yenileAdimi (hücre 4)", () => {
  const BEKLENEN = {
    [P]: BITIR,
    [`${P}.`]: `${BITIR}`,
    "Dondurma bitince Ön Denetim adımında Yeniden Denetle'ye basın": "Dondurma bitince düzeltme oturumunda Bitir'e yeniden basın",
    "Düzeltmeden sonra Ön Denetim adımında Yeniden Denetle'ye basın": "Düzeltmeden sonra düzeltme oturumunda Bitir'e yeniden basın",
    "Ön Denetim adımında Yeniden Denetle'ye basın ve devri yeniden onaylayın": BITIR,
    "Sonra Ön Denetim adımında Yeniden Denetle'ye basın ve devri yeniden onaylayın": "Sonra düzeltme oturumunda Bitir'e yeniden basın",
    // saklı kayıtlardaki eski biçimler
    [ESKI_P]: BITIR,
    [`${ESKI_P}.`]: BITIR,
    "Dondurma bitince Ön İzleme'yi yeniden başlatın": "Dondurma bitince düzeltme oturumunda Bitir'e yeniden basın",
    "Düzeltmeden sonra Ön İzleme'yi yeniden başlatın.": "Düzeltmeden sonra düzeltme oturumunda Bitir'e yeniden basın",
    "Faturalar'da belgeyi açın": "Faturalar'da belgeyi açın",
  };
  for (const [once, sonra] of Object.entries(BEKLENEN)) it(once, () => assert.equal(preflight.yenileAdimi(once), sonra));
});

/** Sıkıştırmasız sayfa akışlarının parmak izi (deflate çıktısı Node sürümüne göre değişebilir; çizim komutları değişmez). */
const parmakIzi = buffer => {
  const hash = createHash("sha256");
  let adet = 0;
  for (const match of buffer.toString("latin1").matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)) {
    try {
      hash.update(inflateSync(Buffer.from(match[1], "latin1")));
      adet += 1;
    } catch {
      hash.update(match[1]);
    }
  }
  assert.ok(adet > 0, "sayfa akışı okunamadı");
  return hash.digest("hex").slice(0, 16);
};
const rapor = (summary, columns) => ({ title: "Deneme Raporu", subtitle: "01.01.2026 – 31.12.2026", summary, headers: columns.map(item => item.label), types: columns.map(item => item.type), footers: null, rows: [["Satır Bir", ...columns.slice(1).map(() => 1500)]] });
const DAR = [{ label: "Ad", type: "text" }, { label: "Tutar", type: "money" }];
// 2.5.3'ün (v2.5.3 = t254-taban) kendi koduyla ölçülen parmak izleri: 3 / 12 kutu × dikey, 3 / 12 kutu × yatay.
const IZLER_253 = ["e6d2451aee745921", "355f7ea5733a6dff", "bbab2d788796d116", "5341d7a6d3c78029"];
const GENIS = [{ label: "Ad", type: "text" }, ...Array.from({ length: 9 }, (_, i) => ({ label: `Tutar ${i + 1}`, type: "money" }))];

describe("2.5.4 devir 3.3 — rapor ve PDF", () => {
  it("5: Kapanış satırları: ad 'Kapanış Tutarı' ile biter; 602 −10.000 / 0 / −10.000, 770 4.000 / 0 / 4.000, 590 0 / −6.000 / 6.000; Not kısa", async () => {
    const side = await open();
    const { api } = side;
    await must("kasa", api.post("/api/workspace/cash/opening", { amount: "50000", date: "2026-01-01" }));
    const cari = await must("cari", api.post("/api/workspace/accounts", { name: "Kapanış Cari", type: "customer" }));
    await must("satış 10.000", api.post(`/api/workspace/accounts/${cari.id}/entries`, { kind: "debt", amount: "10000", date: "2026-12-05", note: "Satış" }));
    await must("gider 4.000", api.post("/api/workspace/cash", { kind: "out", amount: "4000", date: "2026-12-06", description: "Gider" }));
    const preview = await previewOf(api);
    assert.equal(preview.state, "done", JSON.stringify(preview.error || {}).slice(0, 300));
    const devirRaporu = preview.result.rapor;
    const satir = { not: devirRaporu.summary.find(([ad]) => ad === "Not")[1] };
    const minor = metin => {
      const m = /^(-?)([\d.]+),(\d{2}) TL$/.exec(String(metin));
      assert.ok(m, `tutar okunamadı: ${metin}`);
      return Number(`${m[1]}${m[2].replaceAll(".", "")}${m[3]}`) || 0;
    };
    for (const row of devirRaporu.rows.filter(item => item[0] === "Kapanış" && item[1] !== "TOPLAM")) satir[String(row[1]).split(" · ")[0]] = { ad: String(row[2]), sayilar: row.slice(3, 6).map(minor) };
    const net = devirRaporu.rows.find(row => row[0] === "Kapanış" && row[1] === "TOPLAM" && /^Dönem Net Kârı/.test(String(row[2])));
    assert.ok(net, "Dönem Net Kârı satırı yok");
    assert.deepEqual(net.slice(3, 6).map(minor), [600000, 600000, 0], "Dönem Net Kârı ve farkı");
    for (const [kod, uc] of Object.entries({ 602: [-1000000, 0, -1000000], 770: [400000, 0, 400000], 590: [0, -600000, 600000] })) {
      assert.ok(satir[kod], `${kod} satırı yok: ${JSON.stringify(satir).slice(0, 1500)}`);
      assert.deepEqual(satir[kod].sayilar, uc, kod);
      assert.ok(satir[kod].ad.endsWith(` — ${YENI_AD}`), satir[kod].ad);
    }
    assert.equal(satir.not, "Kâr / zarar vergi öncesidir.");
  });
  it("6: 2.5.2'nin saklı raporu yeni adla okunur; sayılar aynı, girdi değişmez", () => {
    const sakli = JSON.parse(readFileSync(path.join(HERE, "fixtures", "devir-dz1-252-sakli-rapor.json"), "utf8"));
    const kaynak = sakli.rapor || sakli;
    const once = JSON.stringify(kaynak);
    const okunan = readableStoredReport(kaynak);
    assert.equal(JSON.stringify(kaynak), once, "saklı rapor değişti");
    const kapanis = r => r.rows.filter(row => row[0] === "Kapanış");
    const eski = kapanis(kaynak).filter(row => String(row[2]).endsWith("— Kapanış Öncesi / Sonrası"));
    assert.ok(eski.length > 0, "ön koşul: saklı raporda eski ad");
    assert.equal(kapanis(okunan).filter(row => String(row[2]).endsWith(`— ${YENI_AD}`)).length, eski.length);
    assert.deepEqual(kapanis(okunan).map(row => row.slice(3)), kapanis(kaynak).map(row => row.slice(3)));
    assert.equal(kapanis(okunan).filter(row => / — Kapanış Öncesi \/ Sonrası$/.test(row[2])).length, 0);
  });
  it("7: sığmayan değer kesilmez — dikeyde de yatayda da ikinci satıra iner; tek uzun sözcük bölünür; iki satıra da sığmayan ikinci satırda '…' ile kısalır", () => {
    const uzun = [["Şirket", "001 · A"], ["Hazırlayan", "Ali"], ["Gün", "31.12.2026"], ["Açılış", "01.01.2027"], ["Cari Bakiye Tipi", "Borç ve Alacak Ayrı Ayrı Devredilsin"], ["Tür", "İşletme"], ["Veri Sürümü", "devir-2026-0123456789abcdef0123456789abcdef"], ["Not", "Kâr / zarar vergi öncesidir."]];
    for (const [ad, kolonlar] of [["dikey", DAR], ["yatay", GENIS]]) {
      const metin = pdfText(reportPdf(rapor(uzun, kolonlar), { now: new Date("2026-12-22T10:00:00") }));
      const duz = metin.replace(/\s+/g, "");
      assert.doesNotMatch(duz, /…/, `${ad}: ${metin.slice(0, 600)}`);
      for (const [, deger] of uzun) assert.ok(duz.includes(deger.replace(/\s+/g, "")), `${ad}: ${deger}`);
    }
    const cok = pdfText(reportPdf(rapor([...uzun.slice(0, 7), ["Not", "çok uzun bir not ".repeat(20).trim()]], DAR), { now: new Date("2026-12-22T10:00:00") }));
    assert.match(cok, /…/);
  });
  it("8: değeri sığan 3 ve 12 kutulu raporun çizimi 2.5.3'ünkiyle aynı", () => {
    const uc = [["Borç", "1.000,00 TL"], ["Alacak", "250,00 TL"], ["Bakiye", "750,00 TL"]];
    // 5. kutu ("10.000.000,00 TL") tek satırda ancak küçülerek sığar (7–10 punto arası): küçülme yolu da aynı kalmalı.
    const onIki = Array.from({ length: 12 }, (_, i) => [`Kutu ${i + 1}`, i === 4 ? "10.000.000,00 TL" : `${i + 1}.000,00 TL`]);
    const izler = [rapor(uc, DAR), rapor(onIki, DAR), rapor(uc, GENIS), rapor(onIki, GENIS)].map(item => parmakIzi(reportPdf(item, { now: new Date("2026-12-22T10:00:00") })));
    assert.deepEqual(izler, IZLER_253);
  });
});

describe("2.5.4 devir 3.8 — kilitli faturanın nedeni (hücre 25)", () => {
  it("çalışma yılında bugünkü cümle; Devri Yenile oturumunda oturumun şeridi", async () => {
    const side = await open();
    const company = (await must("002", side.api.post("/api/companies", { name: "Kilitli Fatura" }))).company.id;
    const cari = await must("cari", side.api.post(at("/api/workspace/accounts", company), { name: "Fatura Cari", type: "customer" }));
    const fatura = await must("fatura", side.api.post(at("/api/workspace/invoices", company), { kind: "sale", accountId: cari.id, issueDate: "2026-12-10", lines: [{ name: "Hizmet", qty: 1, unitPrice: 100, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2026-12-10" }, force: true, cashForce: true }));
    await must("kilit", side.api.put(at("/api/admin/period-lock", company), { lockedUntil: K }));
    const kart = url => side.api.get(url).then(yanit => {
      assert.equal(yanit.status, 200, JSON.stringify(yanit.data).slice(0, 300));
      return JSON.stringify(yanit.data);
    });
    const yil = await kart(at(`/api/workspace/invoices/${fatura.id}`, company));
    assert.match(yil, /öncesi kilitli dönem\. Düzenlemek için dönem kilidi açılmalı\./);
    assert.match(yil, /öncesi kilitli dönem\. Silmek için dönem kilidi açılmalı\./);
    const { job: devir } = await takas(side.api, { company });
    assert.equal(devir.state, "done", JSON.stringify(devir.nedenler || []).slice(0, 400));
    const job = await yenileBaslat(side.api, company);
    const oturumda = await kart(oturum(`/api/workspace/invoices/${fatura.id}`, company, job));
    assert.match(oturumda, /Düzenlemek için bu oturumun üstündeki şeritte Dönem Kilidi'ni geriye alın\./);
    assert.match(oturumda, /Silmek için bu oturumun üstündeki şeritte Dönem Kilidi'ni geriye alın\./);
    assert.doesNotMatch(oturumda, /dönem kilidi açılmalı/);
  });
});
