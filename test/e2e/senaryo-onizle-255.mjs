// 2.5.5 onizle — e-Belge görünümü önizlemesinin çizicisi (client/assets/hof-xslt.js) GERÇEK Chromium'da, tarayıcının XSLT işlemcisi KALDIRILMIŞ hâlde.
// Belge ve şablon programın kendi API'sinden gelir; BEKLENEN her sayfa programdan bağımsız SaxonJS'in çıktısıdır (tools/ebelge/dogrula.mjs renderView).
//   O1 uçtaki örnek belge, beş görünüm seçimi: metin ve öğe ağacı aynı.            O2 örnek belgenin sayıları.
//   O3 ondalık hane: 0,0745 · 1.234,5 · %12,5.                                      O4 gerçek belgeler (e-Arşiv, iade, tevkifat, istisna, döviz, iki ödeme şekli).
//   O4b dövizli tutarın yuvarlanması (20,525 → 20,53 · 10,00499… → 10,00).          O5 firma alt notundaki <script> yazı kalır.
//   O6 para birimi özniteliği yoksa birim yazılmaz.                                 O7 desteklenmeyen öğe Türkçe hata verir (sessiz boş sayfa yok).
//   O8 önizleme çerçevesinde (hof-ui.css) iki çıktının genişliği aynı (390 ve 1360). O9 programın kendi sayfasında (index.html, gerçek CSP) çizici yüklü.
// Karşılaştırmada boşluk dizileri tek boşluğa iner, <meta> sayılmaz. Çıkış: "N geçti, M kaldı". Ekran görüntüleri EKRAN_DIR (yoksa geçici klasör).
import "../fixtures/surec-saati-sabah.mjs";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium } from "playwright";
import { embeddedXslt, renderView } from "../../tools/ebelge/dogrula.mjs";
import { CURRENT, REPO, bootVersion } from "../guvenilirlik/surumler.mjs";
import { ADMIN_PASSWORD } from "../helpers.mjs";

const LOGO = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=";
const NOTE = "Alt not: <script>alert(1)</script> & 'tek' \"çift\" {süslü}";
const SCRIPT = path.join(REPO, "client", "assets", "hof-xslt.js");
const root = mkdtempSync(path.join(tmpdir(), "senaryo-onizle-255-"));
const shots = process.env.EKRAN_DIR || root;

function vkn(nine) {
  const digits = String(nine).padStart(9, "0").split("").map(Number);
  let sum = 0;
  digits.forEach((digit, index) => {
    const tmp = (digit + (9 - index)) % 10;
    let value = (tmp * 2 ** (9 - index)) % 9;
    if (tmp !== 0 && value === 0) value = 9;
    sum += value;
  });
  return `${digits.join("")}${(10 - (sum % 10)) % 10}`;
}
let passed = 0;
let failed = 0;
const ok = (cond, what) => {
  if (cond) passed += 1;
  else failed += 1;
  console.log(`  ${cond ? "✓" : "✗"} ${what}`);
  return Boolean(cond);
};
const must = async (label, promise) => {
  const res = await promise;
  if (res.status !== 200) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
  return res.data;
};
const errors = [];
const noXslt = () => {
  delete window.XSLTProcessor;
};

const server = await bootVersion(CURRENT, { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", edocEnabled: true });
const browser = await chromium.launch();
try {
  if (!existsSync(SCRIPT)) throw new Error("client/assets/hof-xslt.js yok: önizleme tarayıcının kaldırılan XSLT işlemcisine (XSLTProcessor) bağlı");
  const admin = await server.login();
  await must("firma", admin.put("/api/workspace/invoices/settings", {
    seller: { name: "Deneme Ofis Ltd. Şti.", taxNo: vkn(123456789), taxOffice: "Çankaya", address: "Atatürk Blv. No:1", district: "Çankaya", city: "Ankara", email: "bilgi@deneme.com.tr", logo: LOGO, stamp: LOGO, banks: [{ name: "Örnek Bankası", iban: "TR330006100519786457841326" }] },
    efatura: true,
    earsiv: true,
    defaults: { footer: NOTE },
  }));
  const account = async body => {
    const data = await must(`cari ${body.name}`, admin.post("/api/workspace/accounts", body));
    return data.id || data.account?.id;
  };
  const firm = await account({ name: "Alıcı & Ticaret A.Ş.", type: "customer", taxNo: vkn(987654321), taxOffice: "Kavaklıdere", address: "Cinnah Cd. 10", district: "Çankaya", city: "Ankara", eInvoice: true, eAlias: "urn:mail:defaultpk@alici.com.tr" });
  const person = await account({ name: "Ahmet Yılmaz İnşaat", type: "customer", partyKind: "person", firstName: "Ahmet", familyName: "Yılmaz", taxNo: "10000000146", taxOffice: "Konak", city: "İzmir", address: "Alsancak 3", district: "Konak", email: "ahmet@example.com" });
  const supplier = await account({ name: "Tedarik A.Ş.", type: "supplier", taxNo: vkn(111222333), taxOffice: "Ulus", address: "Ulus 1", district: "Altındağ", city: "Ankara", eInvoice: true, eAlias: "urn:mail:defaultpk@tedarik.com.tr" });

  const page = await (await browser.newContext({ viewport: { width: 1360, height: 900 }, locale: "tr-TR" })).newPage();
  page.on("pageerror", error => errors.push(error.message));
  page.on("dialog", dialog => {
    errors.push(`iletişim kutusu: ${dialog.message()}`);
    dialog.dismiss().catch(() => null);
  });
  await page.setContent("<!doctype html><html><head></head><body></body></html>");
  await page.evaluate(noXslt);
  await page.evaluate(() => {
    window.HOF = {};
  });
  await page.addScriptTag({ content: readFileSync(SCRIPT, "utf8") });
  ok(await page.evaluate(() => typeof XSLTProcessor === "undefined" && typeof window.HOF.xslt?.render === "function"), "ön koşul: tarayıcıda XSLTProcessor yok, çizici yüklü");

  const draw = (xml, xslt) => page.evaluate(([a, b]) => window.HOF.xslt.render(a, b), [xml, xslt]);
  const textOf = html => page.evaluate(source => new DOMParser().parseFromString(source, "text/html").body.textContent.replace(/[\s\u00a0]+/g, " "), html);
  // İki sayfanın ağacı (ad, bütün öznitelikler, metin) — ilk farkın yolu; aynıysa "". Bölünmez boşluk ayrı tutulur.
  const difference = (mine, expected) =>
    page.evaluate(([a, b]) => {
      const list = html => {
        const rows = [];
        const visit = (node, at) => {
          if (node.nodeType === 3) {
            const text = node.data.replace(/[ \t\r\n]+/g, " ");
            if (text.trim() || text.includes("\u00a0")) rows.push(`${at} "${text}"`);
          } else if (node.nodeType === 1 && node.localName !== "meta") {
            const here = `${at}/${node.localName}`;
            rows.push(`${here} ${[...node.attributes].map(({ name, value }) => `${name}=${value}`).sort().join(" ")}`);
            node.childNodes.forEach(child => visit(child, here));
          }
        };
        const doc = new DOMParser().parseFromString(html, "text/html");
        doc.normalize();
        visit(doc.documentElement, "");
        return rows;
      };
      const [x, y] = [list(a), list(b)];
      if (y.length < 100) return `beklenen sayfa çok kısa (${y.length} satır)`;
      const at = y.findIndex((row, index) => row !== x[index]);
      if (at < 0 && x.length === y.length) return "";
      const row = at < 0 ? y.length : at;
      return `satır ${row}: çizici ${String(x[row]).slice(0, 200)} ≠ SaxonJS ${String(y[row]).slice(0, 200)}`;
    }, [mine, expected]);
  const same = async (label, xml, xslt, correct = html => html) => {
    const mine = await draw(xml, xslt);
    const expected = correct(renderView(xml, xslt));
    const diff = await difference(mine, expected);
    ok(diff === "", `${label}: SaxonJS ile aynı${diff && ` — ${diff}`}`);
    return { mine, expected, text: await textOf(mine), expectedText: await textOf(expected) };
  };
  const shows = (view, values, label) => {
    for (const value of values) ok(view.text.includes(value) && view.expectedText.includes(value), `${label}: “${value}” (çizici ${view.text.includes(value) ? "var" : "YOK"}, SaxonJS ${view.expectedText.includes(value) ? "var" : "YOK"})`);
  };

  console.log("O1 — örnek belge, beş görünüm seçimi");
  const all = { logo: true, banks: true, footer: true, stamp: true, stampEfatura: false };
  const choices = [["hepsi açık", {}], ["logo kapalı", { logo: false }], ["banka kapalı", { banks: false }], ["alt not kapalı", { footer: false }], ["kaşe e-Faturada açık", { stampEfatura: true }]];
  const samples = [];
  for (const [label, change] of choices) {
    const sample = await must("önizleme", admin.post("/api/workspace/invoices/view-preview", { eView: { ...all, ...change } }));
    samples.push({ ...sample, ...(await same(`O1 ${label}`, sample.xml, sample.xslt)) });
  }
  ok(new Set(samples.map(sample => sample.expected)).size === 5, "ön koşul: beş seçim beş ayrı sayfa veriyor");
  const [sample] = samples;

  console.log("O2 — örnek belgenin sayıları");
  const cells = html => page.evaluate(source => [...new DOMParser().parseFromString(source, "text/html").querySelectorAll("tr")].map(row => [...row.cells].map(cell => cell.textContent.replace(/[\s\u00a0]+/g, " ").trim()).join(" | ")), html);
  const row = async (html, wanted, label) => {
    const rows = await cells(html);
    ok(rows.includes(wanted), `${label}: satır “${wanted}”${rows.includes(wanted) ? "" : ` yok; ${rows.filter(item => item.startsWith(wanted.split(" | ")[0])).join(" ; ").slice(0, 300)}`}`);
  };
  for (const wanted of ["Ödenecek Tutar | 1.475,00 TL", "Hesaplanan KDV (%20) | 200,00 TL", "KDV Matrahı (%10) | 250,00 TL"]) await row(sample.mine, wanted, "O2");
  const lineRow = (await cells(sample.mine)).find(item => /Örnek Ürün/.test(item) && item.startsWith("1 |")) || "";
  ok(lineRow.split(" | ")[2] === "2 Adet" && lineRow.split(" | ")[3] === "500,00 TL", `O2: ilk kalem miktar “2 Adet”, birim fiyat “500,00 TL” — ${lineRow}`);

  const issue = async (label, body) => must(label, admin.post("/api/workspace/invoices", { scenario: "service_sale", accountId: firm, payment: { rest: "open" }, ...body }));
  const document = async (label, body, correct) => {
    const doc = await issue(label, body);
    const response = await admin.get(`/api/workspace/invoices/${doc.id}/ubl.xml`);
    const xml = typeof response.data === "string" ? response.data : response.text;
    if (response.status !== 200 || !embeddedXslt(xml)) throw new Error(`${label}: belge ya da gömülü şablon okunamadı (${response.status})`);
    return { doc, xml, ...(await same(label, xml, embeddedXslt(xml), correct)) };
  };
  const line = (extra = {}) => ({ name: "Danışmanlık", qty: 2, unitPrice: 500, vatRate: 20, ...extra });

  console.log("O3 — ondalık haneler");
  const fine = await document("O3 küçük birim fiyat", { lines: [line({ name: "Baskı", qty: 1234.5, unitPrice: 0.0745, discountRate: 12.5 })] });
  const fineRow = ((await cells(fine.mine)).find(item => /Baskı/.test(item) && item.startsWith("1 |")) || "").split(" | ");
  ok(fineRow[2] === "1.234,5 Adet" && fineRow[3] === "0,0745 TL" && fineRow[4] === "%12,5", `O3: miktar “${fineRow[2]}”, birim fiyat “${fineRow[3]}”, iskonto “${fineRow[4]}”`);

  // SaxonJS sınırı: yuvarlamadan sonra sondaki sıfırları tam atmaz (0,07 × 100 = 7,000000000000001 → "7,0"; 1,998 → "2,0"). Kalıbın kuralı ("0" sayısı en az
  // hane) "7" der; libxslt 1.1.43 ve Java'nın XSLT işlemcisi de "7" yazar (docs/kanit onizle-sayi-bicimi). Sayfanın geri kalanı yine birebir aynıdır.
  const seven = await document("O3 iskonto %7 (SaxonJS’in “%7,0” yazımı dışında)", { lines: [line({ discountRate: 7 })] }, html => html.replace(">%7,0<", ">%7<"));
  const sevenRow = ((await cells(seven.mine)).find(item => /Danışmanlık/.test(item) && item.startsWith("1 |")) || "").split(" | ");
  ok(sevenRow[4] === "%7", `O3: iskonto “${sevenRow[4]}”`);

  console.log("O4 — gerçek belgeler");
  const archive = await document("O4 e-Arşiv (şahıs firması)", { accountId: person, profile: "EARSIVFATURA", lines: [line({ description: "Yerinde <kurulum> & destek" })] });
  shows(archive, ["e-Arşiv Fatura", "Elektronik", "Yerinde <kurulum> & destek"], "O4 e-Arşiv");
  const purchase = await issue("alış", { scenario: undefined, kind: "purchase", accountId: supplier, number: "TDR2026000000001", lines: [line({ name: "Kırtasiye" })] });
  const back = await document("O4 iade", { scenario: undefined, kind: "purchase_return", accountId: undefined, originalId: purchase.id, lines: [{ originLineId: purchase.lines[0].id, qty: 1 }], force: true });
  shows(back, ["İade Edilen Fatura", "TDR2026000000001"], "O4 iade");
  const withheld = await document("O4 tevkifatlı", { lines: [line({ withholdingCode: "601" })] });
  shows(withheld, ["KDV Tevkifatı (%", "Hesaplanan KDV Tevkifatı (%"], "O4 tevkifat");
  const exempt = await document("O4 istisnalı", { lines: [line({ vatRate: 0, exemptionCode: "304" })] });
  shows(exempt, ["İstisna 304:"], "O4 istisna");
  const dollar = await document("O4 dövizli", { currency: "USD", rate: 41.25, lines: [line()] });
  await row(dollar.mine, "Döviz Kuru | 41,2500", "O4 döviz");
  await row(dollar.mine, "Ödenecek Tutar (TL) | 49.500,00 TL", "O4 döviz (1.200 USD × 41,25)");
  const paid = await document("O4 iki ödeme şekli", { lines: [line({ qty: 1, unitPrice: 1000 })], payment: { cash: [{ amount: 400, method: "cash" }], rest: "open" } });
  await row(paid.mine, "Ödeme Şekli | Nakit, Havale / EFT", "O4 ödeme");
  const many = await document("O4 çok satırlı, üç KDV oranı", { lines: Array.from({ length: 12 }, (_, index) => line({ name: `Kalem ${index + 1}`, qty: index + 0.75, unitPrice: 1234.56 * (index + 1), vatRate: [1, 10, 20][index % 3], discountRate: index % 7 })) });
  ok((await cells(many.mine)).filter(item => /\| Kalem \d+ \|/.test(item)).length === 12, "O4: 12 kalemin 12'si sayfada");

  console.log("O4b — dövizli tutarın yuvarlanması");
  for (const [amount, rate, expected] of [[0.5, 41.05, "20,53"], [0.29, 34.5, "10,00"]]) {
    const small = await document(`O4b ${amount} USD × ${rate}`, { currency: "USD", rate, lines: [line({ qty: 1, unitPrice: amount, vatRate: 0, exemptionCode: "304" })] });
    await row(small.mine, `Ödenecek Tutar (TL) | ${expected} TL`, "O4b");
    await row(small.expected, `Ödenecek Tutar (TL) | ${expected} TL`, "O4b SaxonJS");
  }

  console.log("O5 — alt nottaki etiket yazı kalır");
  const footer = await page.evaluate(source => {
    const doc = new DOMParser().parseFromString(source, "text/html");
    return { text: doc.querySelector(".alt")?.textContent, scripts: doc.querySelectorAll("script").length };
  }, sample.mine);
  ok(footer.text === NOTE && footer.scripts === 0, `O5: “${footer.text}”, sayfada ${footer.scripts} betik öğesi`);
  ok(await page.evaluate(() => document.body.childElementCount === 0), "O5: canlı sayfaya hiçbir öğe eklenmedi");

  console.log("O6 — para birimi özniteliği olmayan tutar");
  const bareXml = sample.xml.replace(/(<cbc:PayableAmount) currencyID="TRY"/, "$1");
  ok(bareXml !== sample.xml, "ön koşul: öznitelik belgeden çıkarıldı");
  const bare = await same("O6", bareXml, sample.xslt);
  await row(bare.mine, "Ödenecek Tutar | 1.475,00", "O6");

  console.log("O7 — desteklenmeyen öğe");
  const refusal = xslt =>
    page.evaluate(([a, b]) => {
      try {
        return `hata yok: ${window.HOF.xslt.render(a, b).length} karakter`;
      } catch (error) {
        return error.message;
      }
    }, [sample.xml, xslt]);
  const swap = (from, to) => {
    if (!sample.xslt.includes(from)) throw new Error(`şablonda bulunamadı: ${from}`);
    return sample.xslt.replace(from, to);
  };
  for (const [label, xslt, wanted] of [
    ["xsl:sort", swap('<xsl:for-each select="cac:InvoiceLine">', '<xsl:for-each select="cac:InvoiceLine"><xsl:sort select="cbc:ID"/>'), "Görünüm şablonunda desteklenmeyen öğe: xsl:sort"],
    ["işlev", swap('select="cbc:UUID"', 'select="normalize-space(cbc:UUID)"'), "Görünüm şablonunda desteklenmeyen işlev: normalize-space()"],
    ["sayı kalıbı", swap("'###.##0,00##'", "'#.##0,00'"), "Görünüm şablonunda desteklenmeyen sayı kalıbı: #.##0,00"],
    ["öznitelik", swap('<xsl:value-of select="cbc:UUID"/>', '<xsl:value-of select="cbc:UUID" disable-output-escaping="yes"/>'), "Görünüm şablonunda desteklenmeyen öznitelik: xsl:value-of/@disable-output-escaping"],
    ["öznitelikte süslü ayraç", swap('<div class="ettn">', '<div class="{cbc:ID}">'), "Görünüm şablonunda desteklenmeyen öznitelik: div/@class"],
    ["değişken ve göreli adres", swap('test="$p/cbc:WebsiteURI"', 'test="$p/cbc:WebsiteURI or cbc:ID"'), "Görünüm şablonunda desteklenmeyen ifade: $p/cbc:WebsiteURI or cbc:ID"],
    ["bozuk XML", sample.xslt.slice(0, -40), "Görünüm şablonu okunamadı (XML hatalı)."],
  ]) {
    const got = await refusal(xslt);
    ok(got === wanted, `O7 ${label}: “${got}”`);
  }

  console.log("O8 — önizleme çerçevesi, iki genişlik");
  await page.addStyleTag({ content: readFileSync(path.join(REPO, "client", "assets", "hof-ui.css"), "utf8") });
  for (const width of [390, 1360]) {
    await page.setViewportSize({ width, height: 900 });
    const sizes = [];
    for (const [who, html] of [["cizici", sample.mine], ["saxonjs", sample.expected]]) {
      await page.evaluate(source => {
        const frame = Object.assign(document.createElement("iframe"), { className: "hof-integ-preview", srcdoc: source });
        frame.setAttribute("sandbox", "");
        document.body.replaceChildren(frame);
      }, html);
      const frame = await (await page.waitForSelector("iframe.hof-integ-preview")).contentFrame();
      await frame.waitForSelector("table.toplam");
      sizes.push(await frame.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight, document.documentElement.clientWidth].join("×")));
      await page.screenshot({ path: path.join(shots, `onizle-${width}-${who}.png`) });
    }
    ok(sizes[0] === sizes[1] && Number(sizes[0].split("×")[0]) > 300, `O8 ${width}: iç genişlik×yükseklik×görünen — çizici ${sizes[0]}, SaxonJS ${sizes[1]}`);
  }

  console.log("O9 — programın kendi sayfasında (gerçek CSP)");
  const context = await browser.newContext({ viewport: { width: 1360, height: 900 }, locale: "tr-TR" });
  await context.addInitScript(noXslt);
  const app = await context.newPage();
  app.on("pageerror", error => errors.push(`program: ${error.message}`));
  await app.goto(`${server.base}/`);
  await app.fill("#hof-auth input[name=username]", "admin");
  await app.fill("#hof-auth input[name=password]", ADMIN_PASSWORD);
  await Promise.all([app.waitForEvent("load"), app.click('#hof-auth button[type="submit"]')]);
  await app.waitForSelector("#hof-sidecard", { timeout: 60000 });
  await app.waitForFunction(() => Boolean(window.HOF?.invoices?.open), null, { timeout: 20000 });
  const inApp = await app.evaluate(([a, b]) => {
    if (!window.HOF.xslt) return { html: "", ms: -1 };
    const start = performance.now();
    const html = window.HOF.xslt.render(a, b);
    return { html, ms: Math.round(performance.now() - start), native: typeof XSLTProcessor };
  }, [sample.xml, sample.xslt]);
  ok(inApp.html === sample.mine && inApp.native === "undefined", `O9: programın sayfasında aynı çıktı (XSLTProcessor ${inApp.native})`);
  ok(inApp.ms >= 0 && inApp.ms < 1000, `O9: örnek belge ${inApp.ms} ms'de çizildi (< 1.000)`);
} catch (error) {
  failed += 1;
  console.log(`✗ beklenmeyen hata: ${error.stack || error.message}`);
} finally {
  ok(errors.length === 0, `sayfa hatası yok${errors.length ? `: ${errors.slice(0, 5).join(" | ")}` : ""}`);
  console.log(`\n${failed ? "✗" : "✓"} senaryo-onizle-255: ${passed} geçti, ${failed} kaldı`);
  await browser.close();
  await server.close();
  rmSync(root, { recursive: true, force: true });
  process.exitCode = failed ? 1 : 0;
}
