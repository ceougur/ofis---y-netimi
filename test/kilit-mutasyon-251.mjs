#!/usr/bin/env node
// 2.5.1 KİLİT PAKETİ — MUTASYON (KANIT KURALI 3; ders 7): para çekirdeğine bilerek hata enjekte edilir, kilit paketinin testleri yakalamalı (yakalanmayan = eksik test).
// Kopya üzerinde çalışır (ders 23): node test/kilit-mutasyon-251.mjs --kopya <git archive HEAD kopyası; node_modules bağlı>  (HUKUK_LICENSE_URL=http://127.0.0.1:9 — ders 30)
// Her mutant: tek bir metin değişikliği (kaynakta TAM bir kez bulunmalı — bulunmazsa mutant GEÇERSİZ, başarısız sayılır), testler koşulur, çıkış kodu 0 değilse "yakalandı"; dosya geri yazılır.
// Çıktı TAP benzeri ("ok N - …" / "not ok N - …") + "# tests / pass / fail"; çıkış kodu yaşayan mutant varsa 1.
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const argv = process.argv.slice(2);
const COPY = path.resolve(argv[argv.indexOf("--kopya") + 1] || "");
if (!argv.includes("--kopya")) {
  console.error("Kullanım: node test/kilit-mutasyon-251.mjs --kopya <kopya>");
  process.exit(2);
}
const Q = "server/lib/obligation-queue.mjs";
const R = "server/routes/ledger.mjs";
const P = "server/lib/devir/preflight.mjs";
const T41 = ["test/kilit-s-t4-1-251.test.mjs"];
const KD = ["test/kilit-s-kd2-3-251.test.mjs"];
const BM = ["test/kilit-bm-t5-3-251.test.mjs"];
const MUTANTS = [
  { ad: "M1 kilit anı ölçümü kalksın (kilit duyarlı olmayan kapatıcılar sınırdan düşer)", file: Q, from: "    caps.fixed = fixedBy;\n", to: "\n", tests: T41 },
  { ad: "M2 fazla bağ faturada kalsın (sınır yok)", file: Q, from: "    return Math.max(0, target.amount - closedByL - (lockCaps.fixed?.get(link.id) || 0) - (target.lockTaken || 0));", to: "    return Infinity;", tests: T41 },
  { ad: "M3 iade bağı ölçümden düşsün (Bağlı kapatıcılar sınırda sayılmaz)", file: Q, from: '!c.reverse && c.mode !== "auto" && c.mode !== "locked").reduce', to: '!c.reverse && c.mode !== "auto" && c.mode !== "locked" && c.mode !== "linked").reduce', tests: T41 },
  { ad: "M4 kilit yokken de kural uygulansın (kilitsiz eşdeğerlik)", file: Q, from: '  if (!history.length) return Object.assign(() => "", { active: false });', to: '  if (!history.length) return Object.assign(() => "2026-12-31", { active: true });', tests: T41 },
  { ad: "M5 ödenecek yönü unutulsun (NET görünümde ters kapanış sayılmaz)", file: Q, from: '(target ? target.closures.filter(c => (c.mode === "auto" || c.mode === "locked") && c.date <= lock && (!c.reverse || !c.payer?.due))', to: '(target ? target.freeClosures.filter(c => c.date <= lock)', tests: T41 },
  { ad: "M12 NET görünümdeki netleşme (karar (5)) bağsız kapanış sayılsın", file: Q, from: " && c.date <= lock && (!c.reverse || !c.payer?.due))", to: " && c.date <= lock)", tests: ["test/devir-d3-mahsup-borc.test.mjs"] },
  { ad: "M6 aynı hedefe ikinci bağ ilk bağın aldığını görmesin", file: Q, from: "    if (take > 0 && lockCaps?.has(id)) target.lockTaken = (target.lockTaken || 0) + take;", to: "    if (false) target.lockTaken = take;", tests: T41 },
  { ad: "M7 Kilidi Aç reddi kalksın", file: R, from: "    if (block) throw new HttpError(409, block.metin,", to: "    if (false) throw new HttpError(409, block.metin,", tests: [...KD, ...BM] },
  { ad: "M8 geriye alma (kısmi açma) reddedilmesin", file: R, from: "    if (!previous || (target && target >= previous)) return null;", to: "    if (!previous || target) return null;", tests: KD },
  { ad: "M9 ret iletisinde 'Ters Kaydet' adımı düşsün", file: R, from: "      neYapmali: [`${DEVIR_TARGETS.kuralFarki.ekran}'nde Yazılmış Düzeltme Fişleri'nden ${fisler.length > 1 ? \"fişleri\" : \"fişi\"} Ters Kaydet ile geri alın`, ", to: "      neYapmali: [", tests: KD },
  { ad: "M10 devirin alt defter iletisinde 'önce Ters Kaydet' adımı düşsün", file: P, from: "    const reverseFirst = active.length\n", to: "    const reverseFirst = false\n", tests: BM },
  { ad: "M11 etkin fiş ekran yanıtında görünmesin (Kilidi Kaldır etkin görünür)", file: R, from: "    const block = lockedUntil ? unlockBlock(\"\", lockedUntil) : null;", to: "    const block = null;", tests: KD },
];

let tests = 0;
let failed = 0;
for (const mutant of MUTANTS) {
  tests += 1;
  const file = path.join(COPY, mutant.file);
  const original = readFileSync(file, "utf8");
  const count = original.split(mutant.from).length - 1;
  if (count !== 1) {
    failed += 1;
    console.log(`not ok ${tests} - ${mutant.ad} — GEÇERSİZ (kaynakta ${count} kez bulundu)`);
    continue;
  }
  writeFileSync(file, original.replace(mutant.from, mutant.to));
  try {
    const run = spawnSync(process.execPath, ["--test", "--test-concurrency=1", ...mutant.tests], { cwd: COPY, env: { ...process.env, HUKUK_LICENSE_URL: process.env.HUKUK_LICENSE_URL || "http://127.0.0.1:9" }, encoding: "utf8", timeout: 900_000 });
    const out = `${run.stdout || ""}${run.stderr || ""}`;
    const fail = Number(/^# fail (\d+)/m.exec(out)?.[1] || 0);
    const caught = run.status !== 0 && fail > 0;
    if (!caught) failed += 1;
    console.log(`${caught ? "ok" : "not ok"} ${tests} - ${mutant.ad} — ${caught ? `YAKALANDI (kırmızı test ${fail})` : `YAŞIYOR (çıkış ${run.status}, kırmızı ${fail})`}`);
  } finally {
    writeFileSync(file, original);
  }
}
console.log(`# tests ${tests}\n# pass ${tests - failed}\n# fail ${failed}`);
process.exit(failed ? 1 : 0);
