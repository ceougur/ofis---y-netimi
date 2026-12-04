#!/usr/bin/env node
// 2.5.1 KİLİT PAKETİ — MUTASYON (KANIT KURALI 3; ders 7): para çekirdeğine bilerek hata enjekte edilir, kilit paketinin testleri yakalamalı (yakalanmayan = eksik test).
// Kopya üzerinde çalışır (ders 23): node test/kilit-mutasyon-251.mjs --kopya <git archive HEAD server client test package.json kopyası; node_modules bağlı> (tur 2: client — ileti testi ekranın kaynağını okur)  (HUKUK_LICENSE_URL=http://127.0.0.1:9 — ders 30)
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
// 2.5.1 KİLİT PAKETİ TUR 2: yeni testler (S-T4-1-K = A, S-SUR-1 = B, BM (b) (c) (d)).
const T41K = ["test/kilit2-s-t4-1-k-251.test.mjs"];
const SUR = ["test/kilit2-s-sur-1-251.test.mjs"];
const KD31 = ["test/kilit-s-kd3-1-251.test.mjs"];
const ILETI = ["test/kilit2-ileti-adimlari-251.test.mjs"];
const IZ = ["test/kilit2-bag-izi-251.test.mjs"];
// 2.5.2 KİLİT PAKETİ TUR 3: kilit zinciri (SK-65 = A), S255 + kilit (G3), önbellek anahtarı (G1).
const I = "server/lib/obligation-input.mjs";
const SK65 = ["test/kilit3-sk65-252.test.mjs"];
const ZINCIR = ["test/kilit3-zincir-252.test.mjs"];
const S255K = ["test/kilit3-s255-kilit-252.test.mjs"];
// 2.5.2 KİLİT TUR 4a: S-KLDK-1 = A.
const K4A = ["test/kilit4a-s-kldk-1-252.test.mjs"];
// 2.5.2 KİLİT TUR 4b-1: tek tablo testi (S-DKK4A-1 = A).
const K4B1 = ["test/kilit4b1-tablo-252.test.mjs"];
const MUTANTS = [
  { ad: "M1 kilit anı ölçümü kalksın (kilit duyarlı olmayan kapatıcılar sınırdan düşer)", file: Q, from: "    caps.fixed = fixedBy;\n", to: "\n", tests: T41 },
  // M2 (tur 3): sınırın satırına kartın tuttuğu kısım (held) eklendi — anlam AYNEN.
  { ad: "M2 fazla bağ faturada kalsın (sınır yok)", file: Q, from: "    return Math.max(0, target.amount - held - closedByL - (lockCaps.fixed?.get(link.id) || 0) - (target.lockTaken || 0));", to: "    return Infinity;", tests: T41 },
  { ad: "M3 iade bağı ölçümden düşsün (Bağlı kapatıcılar sınırda sayılmaz)", file: Q, from: '!c.reverse && c.mode !== "auto" && c.mode !== "locked").reduce', to: '!c.reverse && c.mode !== "auto" && c.mode !== "locked" && c.mode !== "linked").reduce', tests: T41 },
  // M4 (tur 2): kilitsiz eşdeğerliğin kaynağı artık bondLockOf (güncel kilit ayardan; S-T4-1-K = A) — mutantın anlamı AYNEN, yeri değişti.
  { ad: "M4 kilit yokken de kural uygulansın (kilitsiz eşdeğerlik)", file: Q, from: '  if (!now) return () => "";', to: '  if (!now) return () => "2026-12-31";', tests: T41 },
  { ad: "M5 ödenecek yönü unutulsun (NET görünümde ters kapanış sayılmaz)", file: Q, from: '(target ? target.closures.filter(c => (c.mode === "auto" || c.mode === "locked") && c.date <= lock && (!c.reverse || !c.payer?.due))', to: '(target ? target.freeClosures.filter(c => c.date <= lock)', tests: T41 },
  { ad: "M12 NET görünümdeki netleşme (karar (5)) bağsız kapanış sayılsın", file: Q, from: " && c.date <= lock && (!c.reverse || !c.payer?.due))", to: " && c.date <= lock)", tests: ["test/devir-d3-mahsup-borc.test.mjs"] },
  { ad: "M6 aynı hedefe ikinci bağ ilk bağın aldığını görmesin", file: Q, from: "    if (take > 0 && lockCaps?.has(id)) target.lockTaken = (target.lockTaken || 0) + take;", to: "    if (false) target.lockTaken = take;", tests: T41 },
  { ad: "M7 Kilidi Aç reddi kalksın", file: R, from: "    if (block) throw new HttpError(409, block.metin,", to: "    if (false) throw new HttpError(409, block.metin,", tests: [...KD, ...BM] },
  { ad: "M8 geriye alma (kısmi açma) reddedilmesin", file: R, from: "    if (!previous || (target && target >= previous)) return null;", to: "    if (!previous || target) return null;", tests: KD },
  // M9 (2.5.2 kilit tur 4a): 'Ters Kaydet' adımı artık fiş grubu başına (S-KLDK-1 = A — adımlar en geç düzelttiği günden) — anlam AYNEN, yeri değişti.
  // (2.5.2 kilit tur 4b-1): adımlar artık yapısal planda (lockGuide plan; metin stepText'ten 1:1) — anlam AYNEN, yeri değişti.
  { ad: "M9 ret iletisinde 'Ters Kaydet' adımı düşsün", file: R, from: "        steps.push({ tur: \"ters\", fisler:", to: "        if (false) steps.push({ tur: \"ters\", fisler:", tests: KD },
  // M10 (tur 2): 'önce Ters Kaydet' adımı iki iletinin ortak işlevinde (reverseFirst) — anlam AYNEN.
  // M10 (2.5.2 D4a TUR 11 İş K): reverseFirst D4a TUR 7'den beri engelleyen fişleri süzüyor (lockTo) — anlam AYNEN (adım düşer).
  { ad: "M10 devirin alt defter iletisinde 'önce Ters Kaydet' adımı düşsün", file: P, from: "    return blocking.length\n", to: "    return false\n", tests: BM },
  // ---- TUR 2 mutantları ----
  { ad: "N1 bağın kilidi yazım anına dönsün (S-T4-1-K = A)", file: Q, from: '      const lock = link.lockable ? bondLock(link.from.date) : "";', to: '      const lock = link.lockable ? lockAt(link.from.at) : "";', tests: T41K },
  // N2 (2.5.2 D4a TUR 11 İş K): girdi D4a TUR 3'ten beri withDevir ile sarılı — anlam AYNEN (POS iadesi yine ayrı kalem).
  { ad: "N2 POS iadesi yine ayrı kalem olsun (S-SUR-1 = B)", file: Q, from: "  const input = withDevir(withPosRefunds(withEditCuts(given)));", to: "  const input = withDevir(withEditCuts(given));", tests: SUR },
  { ad: "N3 ileti eski düğme adını söylesin ('Kilidi Aç')", file: P, from: "\"Yönetim › Sistem › Dönem Kilidi'nde Kilidi Kaldır'ı seçin\"", to: "\"Yönetim › Sistem › Dönem Kilidi'nde Kilidi Aç'ı seçin\"", tests: ILETI },
  { ad: "N4 kilitli dönemdeki tahsilatın kilitten sonraki POS iadesi de tahsilattan düşsün (S-KD3-1 = a bozulur)", file: Q, from: "    if (lock && origin.date <= lock) continue;", to: "", tests: KD31 },
  // N5 (tur 3): bondLockOf artık zincirden okur (güncel kilitle kırpma zincirin içinde) — anlam AYNEN.
  { ad: "N5 kilit ileri alınınca güncel kilit esas alınsın (literal okuma)", file: Q, from: "      best = value;\n    }\n    return best;\n  };", to: "      best = value;\n    }\n    return day > now ? now : \"\";\n  };", tests: T41K },
  { ad: "N6 kesilen bağın izi faturada / harekette yazılmasın (BM (d))", file: Q, from: "        (target.lockCuts ||= []).push({ payer: link.from, amount: cutAmount });", to: "", tests: IZ },
  // N7 (2.5.2 kilit tur 4a): son adım artık tek metin ("…; o dönemde fark hâlâ varsa …") — anlam AYNEN.
  { ad: "N7 kilit ucunun geriye alma iletisi eski adımı söylesin ('kilidi yeni güne alın')", file: R, from: "`Sonra Dönem Kilidi'nde Son Kapalı Gün (Dahil) alanına ${devirDay(target)} yazıp Kilitle'yi seçin; o dönemde", to: "`Sonra kilidi yeni güne alın; o dönemde", tests: ILETI },
  { ad: "N8 S-KD-2 iletisinde etkin fişte 'önce Ters Kaydet' adımı düşsün (BM (c))", file: P, from: "        neYapmali: [...reverseFirst(`${dayText(dayBefore(K))} gününe alınamaz`, dayBefore(K)), ...lockSteps(dayBefore(K))],", to: "        neYapmali: lockSteps(dayBefore(K)),", tests: ILETI },
  // M11 (2.5.2 D4a TUR 11 İş K): ekran yanıtında D4a TUR 2'den beri devir engeli önce gelir (devir ||) — anlam AYNEN (etkin fiş engeli düşer).
  { ad: "M11 etkin fiş ekran yanıtında görünmesin (Kilidi Kaldır etkin görünür)", file: R, from: "    const block = devir || (lockedUntil ? unlockBlock(\"\", lockedUntil) : null);", to: "    const block = devir || null;", tests: KD },
  // ---- TUR 3 mutantları (2.5.2) ----
  { ad: "P1 kilit zinciri yerine izdeki BÜTÜN günler (SK-65 = A bozulur — tur 2'nin okuması)", file: Q, from: "  return chain;\n}", to: "  return [...new Set(days.filter(Boolean).map(String))].sort();\n}", tests: [...SK65, ...ZINCIR] },
  { ad: "P2 kaldırma zinciri boşaltmasın (SK-65 = A'nın kaldırma kolu)", file: Q, from: "      chain.length = 0;\n", to: "", tests: SK65 },
  { ad: "P3 bağın kilit sınırı kartın tuttuğu kısmı düşmesin (G3 — 28 = A + S255 = A)", file: Q, from: "linkCap(link, target, order === 3 ? held : 0)", to: "linkCap(link, target, 0)", tests: [...S255K, ...ZINCIR] },
  { ad: "P4 önbellek anahtarlarında Dönem Kilidi olmasın (G1 — takvim / Anlık Durum / bütün cariler)", file: I, from: "    return `${trail}|${now}`;", to: "    return \"\";", tests: ZINCIR },
  // ---- KİLİT TUR 4a mutantları (2.5.2; S-KLDK-1 = A — kilit, etkin fişin düzelttiği güne kadar geri alınabilir) ----
  { ad: "R1 sınır: düzelttiği güne geri alma da reddedilsin (< yerine ≤)", file: R, from: "const blocking = active.filter(voucher => !target || target < correctedThrough(voucher.date));", to: "const blocking = active.filter(voucher => !target || target <= correctedThrough(voucher.date));", tests: K4A },
  { ad: "R2 düzelttiği gün yerine fişin tarihi", file: R, from: "  const correctedThrough = date => {\n", to: "  const correctedThrough = date => date;\n  const correctedThroughOld = date => {\n", tests: K4A },
  { ad: "R3 düzelttiği gün yerine şimdiki kilit (BULGU 1)", file: R, from: "!target || target < correctedThrough(voucher.date));", to: "!target || target < previous);", tests: K4A },
  { ad: "R4 ters kaydedilmiş fiş de etkin sayılsın", file: R, from: "    const active = postedRuleDiffCorrections(store).active;\n", to: "    const active = store.all(\"SELECT v.id, v.year, v.no, v.date FROM ledger_vouchers v WHERE v.type = 'rule-diff-correction' ORDER BY v.date, v.rowid\");\n", tests: K4A },
  { ad: "R5 iki fişte yalnız ilki (en erken tarihli) denetlensin", file: R, from: "const blocking = active.filter(", to: "const blocking = active.slice(0, 1).filter(", tests: K4A },
  { ad: "R6 iki fişte yalnız sonuncusu (en geç tarihli) denetlensin", file: R, from: "const blocking = active.filter(", to: "const blocking = active.slice(-1).filter(", tests: K4A },
  { ad: "R7 kaldırma (boş hedef) serbest kalsın", file: R, from: "    if (!previous || (target && target >= previous)) return null;", to: "    if (!previous || !target || target >= previous) return null;", tests: K4A },
  // R8 (2.5.2 kilit tur 4b-1): dönem günü artık görünen gruptan (min(düzelttiği gün, kilit) — BM-K4A-2) — anlam AYNEN, yeri değişti.
  { ad: "R8 iletide dönem yine şimdiki kilitten yazılsın", file: R, from: "kilitli dönemin (${devirDay(shownGroups[0].day)} ve öncesi)", to: "kilitli dönemin (${devirDay(previous)} ve öncesi)", tests: K4A },
  { ad: "R9 adımlarda 'kilidi düzelttiği güne al' düşsün (çıkışsız)", file: R, from: "      if (lockAt > group.day) steps.push(", to: "      if (false) steps.push(", tests: K4A },
  // ---- KİLİT TUR 4b-1 mutantları (2.5.2; S-DKK4A-1 = A — ileti / kart / ipucu tek hesaptan, kilidin şimdiki yerinden; TEK TABLO TESTİ yakalamalı) ----
  { ad: "T1 kilit adımı koşulsuz yazılsın (ileri / aynı gün adım)", file: R, from: "        if (lockAt > group.day) steps.push({ tur: \"kilit\"", to: "        steps.push({ tur: \"kilit\"", tests: K4B1 },
  { ad: "T2 kilit grubun gününe taşınsın (KİLİT 4a'daki DÜŞÜK-1: ileri adım)", file: R, from: "        lockAt = lockAt < group.day ? lockAt : group.day;", to: "        lockAt = group.day;", tests: K4B1 },
  { ad: "T3 'en erken' cümlesi kilitten ileride / aynı günde de yazılsın (BM-K4A-2)", file: R, from: "const earliest = latest && latest < previous ? latest : \"\";", to: "const earliest = latest;", tests: K4B1 },
  { ad: "T4 ipucu öteki etkin fişi saymasın (DÜŞÜK-2)", file: R, from: "const blockers = rows.filter(other => other.duzelttigiGun > row.duzelttigiGun);", to: "const blockers = [];", tests: K4B1 },
  { ad: "T5 fiş sırası tersine (en erken düzelttiği günden başlasın)", file: R, from: "[...new Set(list.map(row => row.duzelttigiGun))].sort().reverse()", to: "[...new Set(list.map(row => row.duzelttigiGun))].sort()", tests: K4B1 },
  { ad: "T6 sınır: kilit adımı kilit fişin gününde de yazılsın (> yerine ≥)", file: R, from: "if (lockAt > group.day) steps.push({ tur: \"kilit\"", to: "if (lockAt >= group.day) steps.push({ tur: \"kilit\"", tests: K4B1 },
  { ad: "T7 sınır: 'en erken' kilit gününe eşitken de yazılsın (< yerine ≤)", file: R, from: "latest && latest < previous ? latest", to: "latest && latest <= previous ? latest", tests: K4B1 },
  { ad: "T8 sınır: kilit fişin tarihindeyken Ters Kaydet serbest sayılsın (> yerine ≥)", file: R, from: "row.tarih > previous) return { serbest: true };", to: "row.tarih >= previous) return { serbest: true };", tests: K4B1 },
  { ad: "T9 dönem günü kilit fişin gününden önceyken de düzelttiği gün (BM-K4A-2)", file: R, from: "const shownDay = day => (day < previous ? day : previous);", to: "const shownDay = day => day;", tests: K4B1 },
];

// 2.5.2 (TEST BÖLME — kullanıcı 02.12: 30 dakikayı aşacak koşu parçalara bölünür): --secim M1,N5,P1 yalnız adı bu öneklerle başlayan mutantları koşar (parçalar birlikte tam koşunun yerini tutar).
const pick = argv.includes("--secim") ? new Set(String(argv[argv.indexOf("--secim") + 1] || "").split(",").filter(Boolean)) : null;
let tests = 0;
let failed = 0;
for (const mutant of MUTANTS.filter(m => !pick || pick.has(m.ad.split(" ")[0]))) {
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
