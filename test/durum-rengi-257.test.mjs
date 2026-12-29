// 2.5.7 F3 — Kişi adı durum değildir: "Red Kit" kırmızı, "Ayşe Açık" sarı daire almaz; harfi olmayan ad ("7") da daire alır. Durum noktasının varsayılan rengi, durumun kendi
// rengini ezmez (varsayılan kural özgüllüksüz). İstemci dosyası küçük bir taklitle, tarayıcısız çalışır.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import vm from "node:vm";

const oku = dosya => readFileSync(new URL(`../client/assets/${dosya}`, import.meta.url), "utf8");

describe("2.5.7 F3 — durum rengi ve baş harf dairesi", () => {
  const HOF = { on() {}, onDom() {}, home: true };
  const document = { createElement: () => ({ getContext: () => ({ measureText: () => ({ width: 0 }) }) }), body: { classList: { add() {}, contains: () => false } }, fonts: null, querySelector: () => null };
  vm.runInNewContext(oku("hof-chips.js"), { window: { HOF }, document, localStorage: { getItem: () => null }, console });

  it("durum kolonunda sözcük rengi verir, kişi kolonunda vermez", () => {
    const { tone } = HOF.chips;
    for (const [ad, durum] of [["Red Kit", "bad"], ["Ayşe Açık", "warn"], ["Evet Yılmaz", "good"], ["İptal Kaya", "bad"]]) {
      assert.equal(tone(ad), durum, `${ad}: durum kolonu aynen`);
      assert.match(tone(ad, true), /^h[0-7]$/, `${ad}: kişi kolonu`);
    }
    assert.equal(tone("Nil Er", true), tone("Nil Er"), "adında durum sözcüğü olmayanın rengi değişmez");
    assert.equal(tone("—", true), "");
  });

  it("baş harfler; harfi olmayan adda ilk rakam", () => {
    const { initials } = HOF.chips;
    assert.deepEqual(["Ayşe Açık", "ilker", "7", "3. Şahıs", "42 14", "?"].map(initials), ["AA", "İ", "7", "Ş", "4", ""]);
  });

  it("varsayılan gri nokta durum renginden ağır değil", () => {
    const css = oku("hof-ui.css");
    assert.match(css, /:where\(\.dynamic-table td\[data-tone\], \.detail-value\[data-tone\]\) \{[^}]*--hof-tone: #6b7a75;/);
    assert.equal((css.match(/--hof-tone: #6b7a75/g) || []).length, 1);
  });
});
