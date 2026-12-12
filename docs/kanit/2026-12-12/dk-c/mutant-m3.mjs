// dk-c ders 59: Geri Al metninde kişiyi başlık metninden AYRIŞTIRAN mutant (K3'e aykırı) — DZ1 testinin M3 iddiaları bellekte (dosya değişmeden) koşulur.
import { readFileSync } from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
const src0 = readFileSync(process.argv[2], "utf8");
const ASIL = 'const alan = String(y.alan || "").trim();';
const MUT = 'const alan = String(y.baslik || "").split(" · ").slice(3).join(" · ").trim();';
const load = src => { const box = { Intl, URLSearchParams, Date }; vm.runInNewContext(`${src.slice(src.indexOf("/* D5-SAF-BASLA */"), src.indexOf("/* D5-SAF-BITIS */"))}\nthis.D5 = D5;`, box); return box.D5; };
for (const [ad, src] of [["asıl", src0], ["mutant", src0.replace(ASIL, MUT)]]) {
  assert.ok(src0.includes(ASIL));
  const D5 = load(src);
  // test/devir-dz1-253.test.mjs M3 iddiaları (sunucu yanıtı gerçek 2.5.2 yedeğinden, TZ'ye göre başlık)
  const y = { ad: "2026-12-12T06-40-44-762Z-devir-oncesi-2026", baslik: `Devir Öncesi Yedek · 2026 · ${process.env.TZ === "UTC" ? "12.12.2026 06:40" : "12.12.2026 09:40"} · Ofis yöneticisi`, alindi: "2026-12-12T06:40:44.822Z", alan: "Ofis yöneticisi", boy: 1 };
  const at = new Date(y.alindi); const pad = n => String(n).padStart(2, "0");
  const local = `${pad(at.getDate())}.${pad(at.getMonth() + 1)}.${at.getFullYear()} ${pad(at.getHours())}:${pad(at.getMinutes())}`;
  let fail = 0; const chk = (l, f) => { try { f(); } catch (e) { fail += 1; console.log(`   ✗ ${l}: ${e.message.split("\n")[0]}`); } };
  chk("metin", () => assert.equal(D5.geriAlYedekMetni(y), `${local} — Devir Öncesi Yedek (2026) · Ofis yöneticisi`));
  chk("kişisiz", () => assert.equal(D5.geriAlYedekMetni({ ad: "2026-12-11T00-21-27-882Z-devir-oncesi-2026" }), D5.yedekAdi("2026-12-11T00-21-27-882Z-devir-oncesi-2026")));
  chk("tanınmayan", () => assert.equal(D5.geriAlYedekMetni({ ad: "elle-yedek", baslik: "Devir Öncesi Yedek · 2026 · 11.12.2026 03:21 · Ayşe", alan: "Ayşe" }), "Devir Öncesi Yedek · 2026 · 11.12.2026 03:21 · Ayşe"));
  chk("null", () => assert.equal(D5.geriAlYedekMetni(null), ""));
  console.log(`${ad}: DZ1 testinin M3 iddiaları ${fail ? `${fail} KIRMIZI` : "HEPSİ GEÇTİ"}`);
}
