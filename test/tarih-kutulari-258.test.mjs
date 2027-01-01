// 2.5.8 S-258-57 (3): takvimde olmayan gün (31.11) hiçbir formda sessizce boş sayılmaz. Kutunun değeri boş okunur; onu ayıran tek yer HOF.dateProblem'dir (hof-core.js).
// Bu sınama kaynağı tarar: formdaki her tarih kutusu ya ortak formdan (HOF.formModal) geçer ya da kendi Kaydet'inde HOF.dateProblem'i çağırır. Ekrandaki davranış: test/e2e/senaryo-form-258.mjs.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const client = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../client");
const oku = dosya => readFileSync(path.join(client, dosya), "utf8");
const betikler = readdirSync(path.join(client, "assets")).filter(ad => /^(hof-.*|admin)\.js$/.test(ad)).map(ad => `assets/${ad}`);
// Kayıt yazmayan süzgeç kutuları: rapor / liste dönemleri, denetim ve silinenler süzgeci, aktarma önizlemesinin seçeneği (geçersiz günde önizleme satırı "ilk vade yok" der).
const SUZGEC = /data-(filter|range|param|mv|pos-filter|period-(from|to)|inbox-(from|to)|wa-api-(from|to)|from|to)\b|data-opt="firstDue"|id="adm-(audit|trash)-(from|to)"/;
const kutular = kaynak => [...kaynak.matchAll(/<input type="date"[^>]*/g)].map(m => m[0]);

test("formdaki her tarih kutusunun dosyası HOF.dateProblem'i çağırır", () => {
  const eksik = [];
  let form = 0;
  for (const dosya of betikler) {
    const kaynak = oku(dosya);
    const formda = kutular(kaynak).filter(kutu => !SUZGEC.test(kutu));
    form += formda.length;
    // POS oranlarının kutusu ortak formun içindedir (extraHtml).
    if (formda.length && !kaynak.includes("HOF.dateProblem(") && !(dosya.endsWith("hof-bank-pos.js") && formda.every(kutu => kutu.includes("data-rate-from")))) eksik.push(`${dosya}: ${formda.join(" | ")}`);
  }
  assert.deepEqual(eksik, []);
  assert.ok(form >= 12, `taranan form kutusu ${form}`);
  assert.deepEqual(kutular(oku("admin.html")).filter(kutu => !SUZGEC.test(kutu)), ['<input type="date" id="adm-period-date"'], "Yönetim'deki tek form kutusu Dönem Kilidi (admin.js HOF.dateProblem)");
});

test("ortak form ve alan listesini kendisi çizen formlar", () => {
  const core = oku("assets/hof-core.js");
  const gonder = core.slice(core.indexOf("HOF.formModal = "));
  const denetim = gonder.indexOf("HOF.dateProblem(form)");
  assert.ok(denetim > 0 && denetim < gonder.indexOf("alanı boş bırakılamaz"), "ortak form önce tarihi söyler");
  // Alanları HOF.fieldHtml ile kendisi çizen ve tarih alanı olan formlar yalnız burada sayılanlardır.
  const kendisi = betikler.filter(dosya => dosya !== "assets/hof-core.js" && /\.map\(HOF\.fieldHtml\)/.test(oku(dosya)) && /type: "date"/.test(oku(dosya)));
  assert.deepEqual(kendisi, ["assets/hof-bank.js"]);
  assert.ok(oku("assets/hof-bank.js").includes("HOF.dateProblem(form)"));
});
