// 2.5.5 onizle — e-Belge görünümü önizlemesinin çizicisi (client/assets/hof-xslt.js) yalnız programın kendi şablonunun kullandığı öğeleri yorumlar. Şablona
// (server/lib/einvoice/gorunum.mjs viewXslt) yeni bir xsl: öğesi, özniteliği, XPath işlevi ya da sayı kalıbı girerse bu test kırılır: önce çiziciye eklenir.
// Destek listesi çizicinin KAYNAĞINDAN okunur; çizim test/e2e/senaryo-onizle-255.mjs'te gerçek tarayıcıda, SaxonJS'in çıktısıyla karşılaştırılır.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { viewXslt } from "../server/lib/einvoice/gorunum.mjs";

const FILE = new URL("../client/assets/hof-xslt.js", import.meta.url);
const read = () => {
  assert.ok(existsSync(FILE), "client/assets/hof-xslt.js yok: önizleme tarayıcının XSLT işlemcisine (XSLTProcessor) bağlı");
  return readFileSync(FILE, "utf8");
};
const JPEG = "data:image/jpeg;base64,AAAA";
const QR = "data:image/svg+xml;base64,AAAA";
// viewXslt()'in çıktısını değiştiren bütün seçenekler (2^9 = 512 birleşim).
const KEYS = ["logo", "banks", "footer", "stamp", "stampEfatura", "data", "qr", "test", "footerText"];
const sheets = new Set();
for (let bits = 0; bits < 2 ** KEYS.length; bits += 1) {
  const on = Object.fromEntries(KEYS.map((key, index) => [key, Boolean(bits & (1 << index))]));
  sheets.add(viewXslt({
    logo: on.data ? JPEG : "", stamp: on.data ? JPEG : "", banks: on.data ? [{ name: "Örnek Bankası", iban: "TR330006100519786457841326" }] : [],
    footer: on.footerText ? "Alt not <script>alert(1)</script> & {deneme}" : "", qr: on.qr ? QR : "", test: on.test,
    view: { enabled: true, logo: on.logo, banks: on.banks, footer: on.footer, stamp: on.stamp, stampEfatura: on.stampEfatura },
  }));
}
const all = pattern => {
  const found = new Set();
  for (const sheet of sheets) for (const match of sheet.matchAll(pattern)) found.add(match[1]);
  return found;
};
const expressions = [...all(/\s(?:select|test)="([^"]*)"/g)].map(text => text.replace(/&gt;/g, ">").replace(/&lt;/g, "<").replace(/&apos;/g, "'").replace(/&amp;/g, "&"));

// Kaynaktaki listeler: const ELEMENTS = { "value-of": ["select"], … }; ve const FUNCTIONS = ["concat", …];
function supported() {
  const source = read();
  const elements = /const ELEMENTS = \{([\s\S]*?)\n?\s*\};/.exec(source);
  const functions = /const FUNCTIONS = \[([^\]]*)\];/.exec(source);
  assert.ok(elements && functions, "destek listeleri (ELEMENTS, FUNCTIONS) kaynakta bulunamadı");
  const names = text => [...text.matchAll(/"([^"]+)"/g)].map(match => match[1]);
  return {
    elements: new Map([...elements[1].matchAll(/(?:"([a-z-]+)"|\b([a-z]+)): \[([^\]]*)\]/g)].map(match => [match[1] || match[2], names(match[3])])),
    functions: names(functions[1]),
  };
}

describe("hof-xslt.js: görünüm şablonunun bütün öğeleri destek listesinde", () => {
  it("ön koşul: seçenek birleşimleri birbirinden farklı şablonlar üretir ve şablon ifadeleri okunur", () => {
    assert.equal(sheets.size, 96, "logo 2 × kaşe 3 × banka 2 × alt not 2 × karekod 2 × test şeridi 2");
    assert.ok(expressions.length >= 60, `yalnız ${expressions.length} ifade`);
  });
  it("xsl: öğeleri ve öznitelikleri", () => {
    const { elements } = supported();
    const used = new Set();
    for (const sheet of sheets) {
      for (const [, name, attributes] of sheet.matchAll(/<xsl:([a-z-]+)((?:\s+[\w:.-]+="[^"]*")*)\s*\/?>/g)) {
        used.add(name);
        for (const [, attribute] of attributes.matchAll(/\s([\w:.-]+)="[^"]*"/g)) {
          if (!attribute.startsWith("xmlns")) assert.ok(elements.get(name)?.includes(attribute), `desteklenmeyen: xsl:${name}/@${attribute}`);
        }
      }
    }
    assert.deepEqual([...used].filter(name => !elements.has(name)), [], "listede olmayan öğe");
    // Etiketleri ayrıştıran düzenli ifade hiçbir öğeyi kaçırmadı mı (kaba sayımla karşılaştırma).
    assert.deepEqual([...all(/<xsl:([a-z-]+)/g)].sort(), [...used].sort());
  });
  it("XPath işlevleri", () => {
    const { functions } = supported();
    const used = new Set();
    for (const text of expressions) for (const match of text.replace(/'[^']*'/g, "''").matchAll(/([\w:-]+)\s*\(/g)) if (!["and", "or"].includes(match[1])) used.add(match[1]);
    assert.ok(used.has("format-number") && used.has("concat"), "ön koşul: işlevler okundu");
    assert.deepEqual([...used].filter(name => !functions.includes(name)), [], "listede olmayan işlev");
  });
  it("sayı kalıpları çizicinin tanıdığı biçimde", () => {
    const literal = /const PATTERN = \/(.+)\/;/.exec(read());
    assert.ok(literal, "kalıp denetimi (PATTERN) kaynakta bulunamadı");
    const pattern = new RegExp(literal[1]);
    const used = new Set(expressions.flatMap(text => [...text.matchAll(/, '([^']*)', 'tr'\)/g)].map(match => match[1])));
    assert.equal(used.size, 5, [...used].join(" "));
    assert.deepEqual([...used].filter(item => !pattern.test(item)), []);
    assert.equal(expressions.filter(text => text.includes("format-number(")).every(text => /^format-number\(.*, '[^']+', 'tr'\)$/.test(text)), true, "format-number yalnız ifadenin tamamı olarak kullanılır");
  });
  it("index.html çiziciyi hof-invoices.js'ten önce yükler; tarayıcının kaldırılan işlemcisine dal açılmaz", () => {
    const html = readFileSync(new URL("../client/index.html", import.meta.url), "utf8");
    const at = html.search(/<script defer src="\/assets\/hof-xslt\.js(?:\?v=[^"]+)?"><\/script>/);
    assert.ok(at > 0, "index.html'de hof-xslt.js yok");
    assert.ok(at < html.indexOf('src="/assets/hof-invoices.js'));
    const code = read().split(/\r?\n/).filter(row => !/^\s*(\/\/|\/?\*)/.test(row)).join("\n");
    assert.doesNotMatch(code, /XSLTProcessor/);
  });
});
