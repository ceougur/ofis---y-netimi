#!/usr/bin/env node
// 2.5.1 KİLİT PAKETİ — MUTASYON (KANIT KURALI 3; ders 7): para çekirdeğine bilerek hata enjekte edilir, kilit paketinin testleri yakalamalı (yakalanmayan = eksik test).
// Kopya üzerinde çalışır (ders 23): node test/kilit-mutasyon-251.mjs --kopya <kopya> [--kur]  (HUKUK_LICENSE_URL=http://127.0.0.1:9 — ders 30)
//   2.5.2 KİLİT TUR 4b-2 (BM-DY3-2 (3)(a)): kopya `git worktree add --detach <kopya> HEAD` ile kurulur (.git'li — sürüm etiketi / git okuyan testler kopyada da çalışır; ders 54: GIT_DIR /
//   GIT_WORK_TREE verilmez). `--kur`: araç kopyayı KENDİSİ kurar (kopya klasörü yok olmalı; node_modules deponun kökündekine bağlanır) ve iş bitince `git worktree remove --force` ile kaldırır.
//   `--kur` yoksa kopya hazır verilir (eski kullanım: git archive kopyası — .git'siz kopyada git okuyan testler atlanabilir).
// Her mutant: tek bir metin değişikliği (kaynakta TAM bir kez bulunmalı — bulunmazsa mutant GEÇERSİZ, başarısız sayılır), testler koşulur; "# fail" > 0 ve çıkış ≠ 0 ise "yakalandı".
// 2.5.2 KİLİT TUR 4b-2: test koşusu "# tests 0" (ya da özet satırı yok — süre doldu / dosya yok) ya da "# cancelled" > 0 verirse sonuç BELİRSİZ (yaşıyor DENMEZ, yakalandı da
// denmez; başarısız sayılır — ders 2). Çıktı TAP benzeri ("ok N - …" / "not ok N - …") + "# tests / pass / fail"; çıkış kodu yaşayan ya da belirsiz mutant varsa 1.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";

const argv = process.argv.slice(2);
const COPY = path.resolve(argv[argv.indexOf("--kopya") + 1] || "");
if (!argv.includes("--kopya")) {
  console.error("Kullanım: node test/kilit-mutasyon-251.mjs --kopya <kopya> [--kur] [--secim M1,N5]");
  process.exit(2);
}
const KUR = argv.includes("--kur");
if (KUR) {
  if (existsSync(COPY)) {
    console.error(`--kur: kopya klasörü zaten var (${COPY}) — araç yalnız kendi kurduğu kopyayı kaldırır`);
    process.exit(2);
  }
  const add = spawnSync("git", ["worktree", "add", "--detach", COPY, "HEAD"], { encoding: "utf8" });
  if (add.status !== 0) {
    console.error(`git worktree add başarısız: ${add.stderr}`);
    process.exit(2);
  }
  symlinkSync(path.resolve("node_modules"), path.join(COPY, "node_modules"), "dir");
}
if (!existsSync(path.join(COPY, ".git"))) console.log(`# UYARI: kopya .git'siz (${COPY}) — git okuyan testler kopyada atlanabilir; 'git worktree add --detach' ile kurun (--kur)`);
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
// 2.5.2 KİLİT TUR 4b-2: iade / Mahsup Et kalıcı testi; Kural Farkı yıl testi; Mutabakat Testi'nin fazla fiş ölçüsü.
const K4B2 = ["test/kilit4b2-iade-mahsup-252.test.mjs"];
const KFY = ["test/kural-farki-yil-250.test.mjs"];
const S = "server/lib/ledger-snapshots.mjs";
// 2.5.2 KİLİT TUR 4b-3 — BM 1 (S-K4B2-4 = A: devirli dosyada Mahsup Et) + BM 2 (S-KS35-2 = A / S-KLDK-2 = A / S-K4B2-3 = A: kilitten sonraki iade kartı küçültmez).
const PR = "server/lib/devir/plan-reader.mjs";
const INV = "server/routes/invoices.mjs";
const K4B3 = ["test/kilit4b3-iade-kart-252.test.mjs"];
const K4B3D = ["test/kilit4b3-devir-mahsup-252.test.mjs", "test/devir-d3-bag.test.mjs", "test/devir-d3-tarih.test.mjs", "test/devir-d3-mahsup.test.mjs"];
const K4B4 = ["test/kilit4b4-iade-kart-252.test.mjs"];
const MZ = "test/mutabakat/motor.mjs";
const MZYIL = ["test/mutabakat-yil-donumu.test.mjs"];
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
  // P3 (2.5.2 KİLİT TUR 4b-2): sıra 4 (iade) de kartın tuttuğunu düşüyor (S-KLDK-2 = A) — mutantın anlamı AYNEN (kartın tuttuğu kısım hiçbir bağda düşülmez), metni genişledi.
  { ad: "P3 bağın kilit sınırı kartın tuttuğu kısmı düşmesin (G3 — 28 = A + S255 = A)", file: Q, from: "linkCap(link, target, order === 3 ? held : linkHolds.get(target.key) || 0)", to: "linkCap(link, target, 0)", tests: [...S255K, ...ZINCIR] },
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
  // 4b-1'in iki yaşayan mutantı (BM-DKK4B1-1 (1)) — 4b-2'de tablo testi genişledi (ipucu metni ↔ yapısal adım 1:1; aynı günü düzelten iki fiş):
  { ad: "T10 aynı günü düzelten öteki fiş 'daha geç' sayılsın (> yerine ≥)", file: R, from: "other.duzelttigiGun > row.duzelttigiGun);", to: "other !== row && other.duzelttigiGun >= row.duzelttigiGun);", tests: K4B1 },
  { ad: "T11 ipucu metni yalnız ilk adımı yazsın", file: R, from: "${before.map((text, index) => `(${index + 1}) ${text}.`).join(\" \")}", to: "${before.slice(0, 1).map((text, index) => `(${index + 1}) ${text}.`).join(\" \")}", tests: K4B1 },
  // ---- KİLİT TUR 4b-2 mutantları (2.5.2; S-KLDK-2 = A, S-K3-1 = A, S-KS35-6 = A, S-SONDA-K1 = A) ----
  { ad: "V1 iade kilitten önce yazılmış sayılsın (sıra 4'te kilit sınırı yok)", file: Q, from: "      if (lock && target.date <= lock) {\n        // 2.5.2 KİLİT TUR 4b-2 — S-KLDK-2", to: "      if (lock && target.date <= lock && order !== 4) {\n        // 2.5.2 KİLİT TUR 4b-2 — S-KLDK-2", tests: K4B2 },
  { ad: "V2 iadenin kilit sınırı kartın tuttuğunu düşmesin (taban — S-KLDK-2 öncesi)", file: Q, from: "order === 3 ? held : linkHolds.get(target.key) || 0)", to: "order === 3 ? held : 0)", tests: K4B2 },
  { ad: "V3 Mahsup Et'in kesilen kısmı karşı (kilitsiz) belgede de kesilsin (karşı belgede açık kalır)", file: Q, from: "      if (full > 0) close(free, payer, full, \"offset\");\n      if (take > 0) {", to: "      if (take > 0) close(free, payer, take, \"offset\");\n      if (take > 0) {", tests: K4B2 },
  { ad: "V4 Mahsup Et'in kesilen kısmı bağsız para kalemi olmasın (kaybolur)", file: Q, from: "      const cut = full - Math.max(0, take);\n      // Kesilen kısım:", to: "      const cut = 0;\n      // Kesilen kısım:", tests: K4B2 },
  { ad: "V5 alış yönü atlansın (kilitli taraf alış / Alacak Yaz iken tek taraflı kural yok)", file: Q, from: "    if (lockedA !== lockedB) {", to: "    if (lockedA !== lockedB && (lockedA ? a : b).side === \"r\") {", tests: K4B2 },
  { ad: "V6 kural yalnız mahsubun girildiği faturada (taban: karşı belgenin sayfasından girilince kural yok)", file: Q, from: "    if (lockedA !== lockedB) {", to: "    if (lockedA && !lockedB) {", tests: K4B2 },
  { ad: "V7 sınır: kilit günündeki belge (mahsubun girildiği) kilitsiz sayılsın (≤ yerine <)", file: Q, from: "    const lockedA = Boolean(lock) && a.date <= lock;", to: "    const lockedA = Boolean(lock) && a.date < lock;", tests: K4B2 },
  { ad: "V8 sınır: kilit günündeki belge (karşı belge) kilitsiz sayılsın (≤ yerine <)", file: Q, from: "    const lockedB = Boolean(lock) && b.date <= lock;", to: "    const lockedB = Boolean(lock) && b.date < lock;", tests: K4B2 },
  { ad: "V9 kilit anındaki kapanış NET görünümdeki netleşmeyi saymasın (S-KS35-6 örneği)", file: Q, from: "const lockClosedBy = (target, link) => (link.netting ?", to: "const lockClosedBy = (target, link) => (false ?", tests: K4B2 },
  { ad: "V10 kesilen kalem kilitli dönemdeki netleşmeyi geri alsın", file: Q, from: " && !(item.offsetCut && row.date <= item.lockDay)", to: "", tests: K4B2 },
  { ad: "V11 fazla fiş ölçüsü: kısmi fazla tam sayılsın (fark varken de 'artık fazla')", file: R, from: "const wholeOver = overState.over && posted.active.length > 0", to: "const wholeOver = posted.active.length > 0", tests: K4B1 },
  { ad: "V12 fazla fiş ölçüsü: tam fazla kısmi sayılsın (ikinci fiş önerilir — S-SONDA-K1 öncesi)", file: S, from: "over: (diff.count === 0 && remainderMinor > 0) || ownYearMinor > 0 };", to: "over: ownYearMinor > 0 };", tests: [...K4B1, ...KFY] },
  { ad: "W1 devir planı ≤K belgeye mahsubun TAMAMINI ayırsın (kendi payı değil — taban okuması)", file: PR, from: "const takeOf = key => Math.max(0, Math.round(own.get(key) || 0));", to: "const takeOf = key => Math.max(0, ...[...own.values()].map(value => Math.round(value || 0)));", tests: K4B3D },
  { ad: "W3 devirli dosyada ≤K taraf (devir kalemi) mahsubun tamamını alsın (K'deki açığıyla sınırlanmasın)", file: Q, from: "const take = old ? Math.min(full, Math.max(0, old.left)) : 0;", to: "const take = old ? full : 0;", tests: K4B3D },
  { ad: "W4 devirli tek taraflı kural yalnız iki taraf da kuyrukta iken (arşivdeki karşı belge atlansın)", file: Q, from: "if ((a && devirB && !devirA) || (b && devirA && !devirB)) {", to: "if (a && b && ((devirB && !devirA) || (devirA && !devirB))) {", tests: K4B3D },
  { ad: "W5 devirli tek taraflı kural alış yönünde atlansın (kilitsiz taraf satış iken)", file: Q, from: "if ((a && devirB && !devirA) || (b && devirA && !devirB)) {", to: "if (((a && devirB && !devirA) || (b && devirA && !devirB)) && (devirA ? b : a).side !== \"r\") {", tests: K4B3D },
  // KİLİT TUR 4b-4: W6–W9'un 'from' metni yeni koda uyarlandı (S-K4B3-2 = B: sınır underLock'ta, işaret üç durumlu, Düzenle lockMark taşır); anlamları AYNEN.
  { ad: "W6 iade kuralı kilit sınırına bakmasın (her işaretli iade kartı korur)", file: INV, from: "for (const row of rows) if (underLock(bond, day, row.date)) out.add(row.id);", to: "for (const row of rows) out.add(row.id);", tests: [...K4B3, ...K4B4] },
  { ad: "W7 sınır: kilit GÜNÜNDEKİ fatura kural dışı (≤ yerine <)", file: INV, from: "return Boolean(lock && originalDay && originalDay <= lock);", to: "return Boolean(lock && originalDay && originalDay < lock);", tests: [...K4B3, ...K4B4] },
  { ad: "W8 işaret yok sayılsın (2.5.1'in yazdığı iade de kartı korur — S-K4B2-3 öncesi)", file: INV, from: "const lockAwareOf = json => lockMarkOf(json) === true;", to: "const lockAwareOf = json => true;", tests: [...K4B3, ...K4B4] },
  { ad: "W9 iade Düzenle'de işaret düşsün (Düzenle kartı küçültür)", file: INV, from: "{ lockMark: edit ? lockMarkOf(edit.paymentJson) : \"yeni\" }", to: "{ lockMark: edit ? false : \"yeni\" }", tests: [...K4B3, ...K4B4] },
  { ad: "W10 kapsayan Mevcut Borç kartı kesilsin (S-KLDK-2 öncesi)", file: INV, from: "for (const planId of keptReturn ? [] : Object.keys(pre.coveredBy)) {", to: "for (const planId of Object.keys(pre.coveredBy)) {", tests: K4B3 },
  { ad: "W11 faturanın kendi kartının hedefi iadenin kapattığını geri eklemesin (yeniden hesapta küçülür)", file: INV, from: "(state?.open ?? 0) + lockKeptAmount(state) - ", to: "(state?.open ?? 0) - ", tests: K4B3 },
  { ad: "W12 devirli dosyada kesilen kısım bağsız para kalemi olmasın (kaybolur)", file: Q, from: "      const cut = full - Math.max(0, take);\n      if (cut > 0) {\n        const side = free.side", to: "      const cut = 0;\n      if (cut > 0) {\n        const side = free.side", tests: K4B3D },
  { ad: "W13 devirli dosyada kesilen kalem ≤K tarafın yönünde değil kilitsiz tarafın yönünde olsun", file: Q, from: "const side = free.side === \"r\" ? \"p\" : \"r\";", to: "const side = free.side;", tests: K4B3D },
  // KİLİT TUR 4b-4 — S-K4B3-2 = B (işaret YAZIM ANINDAKİ kilitle) ve BM-MZ4B3-1 (mutabakat modeli S-KS35-2 = A + S-K4B3-2 = B ile güncellendi; Z = model mutantı).
  { ad: "X1 işaret kilitsizken de yazılsın (her yeni iade kural içinde — 4b-3 davranışı, NASIL BOZULUR #17)", file: INV, from: "        mark = underLock(bondLockNow(), day(pre.row.id), day(returnId));", to: "        mark = true;", tests: K4B4 },
  { ad: "X2 işaret yazım anı yerine güncel kilitle (false işaretli iade de sonradan konan kilitte kartı korur)", file: INV, from: "const lockAwareOf = json => lockMarkOf(json) === true;", to: "const lockAwareOf = json => lockMarkOf(json) !== null;", tests: K4B4 },
  { ad: "X3 yeniden hesapta işaret yok sayılsın (kilit varken yazılan iade kartı yeniden küçültür)", file: INV, from: "const lockAwareOf = json => lockMarkOf(json) === true;", to: "const lockAwareOf = json => false;", tests: K4B4 },
  { ad: "X4 Düzenle işareti yeniden ölçsün (düzenleme anındaki kilit — ilk yazılış taşınmaz)", file: INV, from: "{ lockMark: edit ? lockMarkOf(edit.paymentJson) : \"yeni\" }", to: "{ lockMark: edit && lockMarkOf(edit.paymentJson) === null ? null : \"yeni\" }", tests: K4B4 },
  { ad: "X5 2.5.1'in iadesinin Düzenle'sinde işaret yazılsın (S-K4B2-3 = A bozulur)", file: INV, from: "{ lockMark: edit ? lockMarkOf(edit.paymentJson) : \"yeni\" }", to: "{ lockMark: edit ? lockMarkOf(edit.paymentJson) ?? \"yeni\" : \"yeni\" }", tests: K4B4 },
  { ad: "X6 sınır: yazım anında kilit GÜNÜNDEKİ fatura kural dışı (≤ yerine <, yalnız yazım ölçüsü)", file: INV, from: "        mark = underLock(bondLockNow(), day(pre.row.id), day(returnId));", to: "        mark = underLock(bondLockNow(), day(pre.row.id), day(returnId)) && day(pre.row.id) < bondLockNow()(day(returnId));", tests: K4B4 },
  { ad: "Z1 MODEL: kural kalksın (BM-MZ4B3-1 öncesi model — kilit varken yazılan iade de kartı küçültür)", file: MZ, from: " && x.originalId === inv.id && !x.lockKept);", to: " && x.originalId === inv.id);", tests: MZYIL },
  { ad: "Z2 MODEL: ölçü yazım anı yerine güncel kilit (karar dışı dal — kilitsiz yazılan iade de kartı korur)", file: MZ, from: " && x.originalId === inv.id && !x.lockKept);", to: " && x.originalId === inv.id && !(lock && inv.date <= lock));", tests: MZYIL },
  { ad: "Z3 MODEL: sınır — kilit GÜNÜNDEKİ fatura kural dışı (≤ yerine <)", file: MZ, from: "inv.lockKept = Boolean(lock && (M.invoices.get(originalId)?.date || \"\") <= lock);", to: "inv.lockKept = Boolean(lock && (M.invoices.get(originalId)?.date || \"\") < lock);", tests: MZYIL },
];
// 4b-2'de UYGULANAMAYAN iki mutant ("taksitli faturanın kendi kartını küçült" — S-KS35-2 = A; "devirli dalda K'yi kilit sayma" — S-K4B2-4 = A) KİLİT TUR 4b-3'te kodlandı:
// W6–W11 (iade ↔ kart) ve W1–W5 (devirli Mahsup Et) bu kodun mutantlarıdır.
// EŞDEĞER (koşulmaz): "devir planı payı olmayan ≤K belgeye de ayırsın (iki tarafa aynı tutar)" — iki belgesi ≤K mahsupta ('k-de-kapandi') tek borç sırası iki tarafa HEP aynı
// tutarı yazar (iki taraf kilitliyken 0. adımın iki taraflı yolu: close(a, take) + close(b, take)); tek ≤K belgede take = o belgenin payı. Gözlenebilir fark üretecek geçerli veri yok
// (KİLİT TUR 4b-3 koşusunda YAŞADI — 0 / 24; raporda nedeniyle).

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
    const count = name => (new RegExp(`^# ${name} (\\d+)`, "m").exec(out) ? Number(new RegExp(`^# ${name} (\\d+)`, "m").exec(out)[1]) : null);
    const ran = count("tests");
    const fail = count("fail") || 0;
    const cancelled = count("cancelled") || 0;
    // 2.5.2 KİLİT TUR 4b-2: koşu sayılamıyorsa (özet yok / tests 0 / iptal) BELİRSİZ — yaşıyor da yakalandı da denmez (ders 2).
    const unclear = ran === null || ran === 0 || cancelled > 0;
    const caught = !unclear && run.status !== 0 && fail > 0;
    if (!caught) failed += 1;
    console.log(`${caught ? "ok" : "not ok"} ${tests} - ${mutant.ad} — ${unclear ? `BELİRSİZ (tests ${ran ?? "okunamadı"}, iptal ${cancelled}, çıkış ${run.status}${run.error ? `, ${run.error.code || run.error.message}` : ""})` : caught ? `YAKALANDI (kırmızı test ${fail} / ${ran})` : `YAŞIYOR (çıkış ${run.status}, kırmızı ${fail} / ${ran})`}`);
  } finally {
    writeFileSync(file, original);
  }
}
console.log(`# tests ${tests}\n# pass ${tests - failed}\n# fail ${failed}`);
if (KUR) {
  const removed = spawnSync("git", ["worktree", "remove", "--force", COPY], { encoding: "utf8" });
  if (removed.status !== 0) console.log(`# UYARI: git worktree remove başarısız: ${removed.stderr}`);
}
process.exit(failed ? 1 : 0);
