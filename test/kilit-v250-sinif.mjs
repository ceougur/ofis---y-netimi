#!/usr/bin/env node
// 2.5.1 KİLİT PAKETİ — ESKİ SÜRÜMLE SINIF SINIF (ders 53 (b); CLAUDE.md test kuralı "eski sürüm verisi, o sürümün GERÇEK kodu çalıştırılıp API'sinden girilerek üretilir").
// v2.5.0'ın GERÇEK kodu (`git worktree add --detach <yer> v2.5.0`; ders 23, 54) test/fixtures/kilit-siniflar.mjs sınıflarını kendi API'siyle üretir ve kendi tek borç sırasıyla okur; sonra YENİ kod
// AYNI veri klasörünü açar (göçler koşar) ve okur. Sınıflar: tam kapanmış (a, b, e, e2, g), kısmi (cb, ck, c2, d), boş (z — kilit anında hiç kapanmamış) × kilitli / kilitsiz; POS iadesi (f):
// tam / bağlı / kısmi × kilitli / kilitsiz. Fark kuralı: test/fixtures/kilit-v250-beklenen-farklar.json — yazılı olmayan fark BAŞARISIZ, yazılı fark gerçekten çıkmalı, yeni kod kilitli
// sınıflarda kararın sayısını vermeli.
// Kullanım: node test/kilit-v250-sinif.mjs --eski <v2.5.0 kopyası>   (HUKUK_LICENSE_URL=http://127.0.0.1:9 — ders 30). Çıktı TAP benzeri + "# tests / pass / fail"; başarısızlıkta çıkış 1.
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const argv = process.argv.slice(2);
const OLD = path.resolve(argv[argv.indexOf("--eski") + 1] || "");
if (!argv.includes("--eski")) {
  console.error("Kullanım: node test/kilit-v250-sinif.mjs --eski <v2.5.0 kopyası>");
  process.exit(2);
}
const NEW = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fx = await import(pathToFileURL(path.join(NEW, "test/fixtures/kilit-siniflar.mjs")).href);
const expectedDiffs = JSON.parse(readFileSync(path.join(NEW, "test/fixtures/kilit-v250-beklenen-farklar.json"), "utf8"));
const load = async root => ({
  base: await import(pathToFileURL(path.join(root, "test/banka-210-ortak.mjs")).href),
  pos: await import(pathToFileURL(path.join(root, "test/banka-220-pos-ortak.mjs")).href),
  queue: await import(pathToFileURL(path.join(root, "server/lib/obligation-queue.mjs")).href),
  input: await import(pathToFileURL(path.join(root, "server/lib/obligation-input.mjs")).href),
});
const oldCode = await load(OLD);
const newCode = await load(NEW);
let tests = 0;
let failed = 0;
const check = (ok, text) => {
  tests += 1;
  if (!ok) failed += 1;
  console.log(`${ok ? "ok" : "not ok"} ${tests} - ${text}`);
};
const SHAPE = { a: "tam", b: "tam", e: "tam", e2: "tam", g: "tam", cb: "kısmi", ck: "kısmi", c2: "kısmi", d: "kısmi", z: "boş" };
const viewsOf = (code, store, ids) => {
  const input = code.input.createObligationInput({ store });
  return Object.fromEntries(fx.CLASSES.map(key => [key, fx.viewOf({ store, input, buildObligations: code.queue.buildObligations, ids, key })]));
};
const short = v => JSON.stringify({ items: v.items.map(row => [row[0], row[2], row[3]]), overdue: v.overdue, balance: v.balance });

// 2.5.1 KİLİT PAKETİ TUR 2 (S-T4-1-K = A): üçüncü kip "sonradan" — v2.5.0 veriyi KİLİTSİZ üretir, bağlardan SONRA (10.01) Dönem Kilidi K'yi kendi API'siyle koyar (bağ kilitten ÖNCE yazılmış,
// tarihi kilitten sonra — kararın sorusundaki 1. satır). v2.5.0 yazım anı kuralıyla bağ önceliği verir; yeni kod tarih + güncel kilitle kararın sayısını (fikstürün EXPECTED'ı) vermeli.
for (const lock of [true, false, "sonradan"]) {
  const mode = lock === "sonradan" ? "sonradan" : lock ? "kilitli" : "kilitsiz";
  const root = mkdtempSync(path.join(tmpdir(), "kilit-v250-"));
  const dirs = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups") };
  try {
    const old = await oldCode.base.boot({ ...dirs, now: { time: "2027-01-05T10:00:00+03:00", fixed: true } });
    let ids;
    let before;
    try {
      ids = await fx.buildClasses({ api: old.api, must: oldCode.base.must, clock: iso => old.server.clock.set(iso), lock: lock === true });
      if (lock === "sonradan") {
        old.server.clock.set("2027-01-10T11:00:00+03:00");
        await oldCode.base.must("sonradan kilit", old.api.put("/api/admin/period-lock", { lockedUntil: fx.K }));
      }
      before = viewsOf(oldCode, old.store, ids);
    } finally {
      await old.server.close();
    }
    const now = await newCode.base.boot({ ...dirs, now: { time: "2027-01-10T12:00:00+03:00", fixed: true } });
    try {
      const after = viewsOf(newCode, now.store, ids);
      for (const key of fx.CLASSES) {
        const differs = short(before[key]) !== short(after[key]);
        const allowed = expectedDiffs[mode][key];
        const label = `${mode} · ${key} (${SHAPE[key]})`;
        if (allowed) {
          check(differs, `${label}: beklenen fark ÇIKTI (${allowed.split(" — ")[0]}) — v2.5.0 ${short(before[key])} → yeni ${short(after[key])}`);
          const want = fx.EXPECTED[key];
          check(JSON.stringify(after[key].items) === JSON.stringify(want.items) && after[key].overdue === want.overdue && after[key].balance === want.balance, `${label}: yeni kod kararın sayısı (${short(after[key])})`);
        } else check(!differs, `${label}: v2.5.0 = yeni (${short(after[key])})${differs ? ` — FARK: v2.5.0 ${short(before[key])}` : ""}`);
        if (lock && !allowed) check(JSON.stringify(after[key].items) === JSON.stringify(fx.EXPECTED[key].items), `${label}: kararın sayısı (aynı kalan sınıf)`);
        check(before[key].balance === after[key].balance, `${label}: bakiye aynı (${after[key].balance / 100})`);
      }
    } finally {
      await now.server.close();
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

// (f) POS iadesi — S-KD3-1 = a: her biçim × kilitli / kilitsiz, v2.5.0 ↔ yeni aynı veri.
for (const lock of [true, false]) {
  for (const [name, tahsilat, bagli] of [["tam", "500", false], ["bağlı", "500", true], ["kısmi", "300", false]]) {
    const mode = lock ? "kilitli" : "kilitsiz";
    const root = mkdtempSync(path.join(tmpdir(), "kilit-v250-pos-"));
    const dirs = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups") };
    const read = (code, store, party, invoice) =>
      ["2027-01-02", "2027-01-03"].map(day => {
        const r = code.queue.buildObligations(code.input.createObligationInput({ store }).accountInput(party, day));
        return [day, Math.round(r.overdue(day).amount * 100), r.items.filter(item => item.remaining > 0.005).map(item => [item.invoiceId === invoice ? "F1" : item.kind, item.vade, Math.round(item.remaining * 100)])];
      });
    try {
      const old = await oldCode.pos.bootBank({ ...dirs, now: { time: "2026-12-01T10:00:00+03:00", fixed: true } });
      let made;
      let before;
      try {
        made = await fx.buildPos({ P: oldCode.pos, api: old.api, clock: iso => old.server.clock.set(iso), lock, tahsilat, bagli });
        before = read(oldCode, old.store, made.party, made.invoice);
      } finally {
        await old.server.close();
      }
      const now = await newCode.pos.bootBank({ ...dirs, now: { time: "2027-01-03T10:00:00+03:00", fixed: true } });
      try {
        const after = read(newCode, now.store, made.party, made.invoice);
        const allowed = expectedDiffs.pos[`${mode}-${name}`];
        const differs = JSON.stringify(before) !== JSON.stringify(after);
        check(allowed ? differs : !differs, `pos · ${mode} · ${name}: v2.5.0 ${JSON.stringify(before)} ${differs ? "≠" : "="} yeni ${JSON.stringify(after)}`);
        // S-SUR-1 = B (kilitsiz; kararın metni — iade edilen tahsilat azalır, F1 o kadar kendi vadesiyle (15.12) açılır): tam / bağlı F1 10,00, kısmi F1 210,00; 02.01 ve 03.01'de gecikmiş aynı.
        if (!lock) check(after.every(([, overdue, items]) => overdue === (tahsilat === "500" ? 1000 : 21000) && JSON.stringify(items) === JSON.stringify([["F1", "2026-12-15", tahsilat === "500" ? 1000 : 21000]])), `pos · ${mode} · ${name}: S-SUR-1 = B (F1 kendi vadesiyle açık, ayrı kalem yok)`);
        if (lock) check(after[0][1] === (tahsilat === "500" ? 0 : 20000) && after[1][1] === (tahsilat === "500" ? 1000 : 21000) && after[0][2].some(row => row[0] === "payment" && row[1] === "2027-01-02" && row[2] === 1000), `pos · ${mode} · ${name}: S-KD3-1 = a (iade ayrı kalem 02.01; gecikmiş 02.01 / 03.01)`);
      } finally {
        await now.server.close();
      }
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  }
}
console.log(`# tests ${tests}\n# pass ${tests - failed}\n# fail ${failed}`);
process.exit(failed ? 1 : 0);
