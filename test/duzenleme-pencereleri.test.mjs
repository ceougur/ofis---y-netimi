// DOKUNMADAN KAYDET'in tamlığı (kullanıcı kararı 23.12.2026; docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md §2 2b): istemcideki HER kayıt düzenleme çağrısı (PUT / PATCH / fatura `/edit`) bir listede durur —
// ya ekran senaryosunda denenir ya da neden düzenleme penceresi olmadığı yazılır. Yeni pencere eklenip listeye ve senaryoya yazılmazsa bu test kırmızıdır.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { fark, farkSatirlari } from "./e2e/dokunmadan-ortak.mjs";
import { PENCERELER as FATURA } from "./fixtures/duzenleme-fatura.mjs";
import { PENCERELER as GENEL } from "./fixtures/duzenleme-genel.mjs";
import { PENCERELER as PARA } from "./fixtures/duzenleme-para.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ASSETS = path.join(HERE, "..", "client", "assets");
const LISTELER = { fatura: FATURA, para: PARA, genel: GENEL };
const CAGRI = /method:\s*(?:[\w.!()\s]+\?\s*)?"(?:PUT|PATCH)"|\/edit[`"]/g;
const satirlar = Object.entries(LISTELER).flatMap(([senaryo, list]) => list.map(row => ({ ...row, senaryo })));

describe("Dokunmadan Kaydet: bütün düzenleme pencereleri listede", () => {
  test("istemcideki her PUT / PATCH / edit çağrısı listede (dosya başına adet)", () => {
    const kaynak = new Map();
    for (const name of fs.readdirSync(ASSETS).filter(file => /^(?:hof-.*|admin)\.js$/.test(file)).sort()) {
      const count = (fs.readFileSync(path.join(ASSETS, name), "utf8").match(CAGRI) || []).length;
      if (count) kaynak.set(name, count);
    }
    const liste = new Map();
    for (const { dosya, cagri = 1 } of satirlar) if (cagri) liste.set(dosya, (liste.get(dosya) || 0) + cagri);
    const sirali = map => Object.fromEntries([...map].sort(([a], [b]) => (a < b ? -1 : 1)));
    assert.deepEqual(sirali(liste), sirali(kaynak), "Yeni ya da kaldırılmış kayıt çağrısı: pencereyi test/fixtures/duzenleme-*.mjs listesine ve ekran senaryosuna ekleyin");
  });
  for (const [senaryo, list] of Object.entries(LISTELER)) {
    test(`${senaryo}: her satırın ya adımı ya nedeni var; adım senaryoda duruyor`, () => {
      const dosya = path.join(HERE, "e2e", `senaryo-dokunmadan-${senaryo}.mjs`);
      const metin = fs.existsSync(dosya) ? fs.readFileSync(dosya, "utf8") : "";
      for (const { dosya: kaynak, pencere, adim = "", neden = "" } of list) {
        assert.ok(pencere && Boolean(adim) !== Boolean(neden), `${kaynak} › ${pencere}: adım ya da neden (yalnız biri) yazılır`);
        if (adim) assert.ok(metin.includes(`"${adim}"`), `${kaynak} › ${pencere}: '${adim}' adımı senaryo-dokunmadan-${senaryo}.mjs içinde yok`);
      }
    });
  }
});

describe("Dokunmadan Kaydet: karşılaştırma aracı", () => {
  const id = no => `inv-0000000${no}-0000-4000-8000-000000000000`;
  const veri = (rows, lines = []) => new Map([["invoices", rows], ["invoice_lines", lines]]);
  test("değişen, silinen ve eklenen bilgiyi yakalar", () => {
    const once = veri([{ id: id(1), due_date: "2026-12-15", note: "a", updated_at: "1" }], [{ id: 1, invoice_id: id(1), name: "Mal" }]);
    const vade = fark(once, veri([{ id: id(1), due_date: "2026-10-01", note: "a", updated_at: "2" }], [{ id: 1, invoice_id: id(1), name: "Mal" }]));
    assert.deepEqual(farkSatirlari(vade), ['invoices.due_date: "2026-12-15" → "2026-10-01"']);
    assert.equal(fark(once, veri([{ id: id(1), due_date: "2026-12-15", note: "a", updated_at: "2" }])).length, 1, "silinen satır");
    assert.equal(fark(once, veri([...once.get("invoices"), { id: id(2), due_date: "", note: "" }], once.get("invoice_lines"))).length, 1, "eklenen satır");
  });
  test("güncelleme anı ve aynı içerikle yeniden yazılan kaydın kimliği fark değildir; JSON metnin içi okunur", () => {
    const row = (no, vade) => ({ id: id(no), payment_json: JSON.stringify({ ref: id(no), dueDate: vade }), updated_at: String(no) });
    assert.deepEqual(fark(veri([row(1, "2026-12-15")]), veri([row(2, "2026-12-15")])), []);
    assert.deepEqual(fark(veri([row(1, "2026-12-15")]), veri([row(2, "2026-10-01")])).map(item => item.sutun), ["payment_json"]);
  });
  test("izin verilen sütun nedeniyle dışarıda kalır, komşusu kalmaz", () => {
    const once = veri([{ id: id(1), seq: 1, note: "a" }]);
    assert.deepEqual(fark(once, veri([{ id: id(1), seq: 2, note: "a" }]), { izin: { invoices: ["seq"] } }), []);
    assert.equal(fark(once, veri([{ id: id(1), seq: 2, note: "b" }]), { izin: { invoices: ["seq"] } }).length, 1);
  });
});
