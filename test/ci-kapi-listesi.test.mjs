// Doğrulama Kapısı'nın beklenen kayıt listesi CI'nin gerçekten koştuğu adımlarla aynı mı (10.10.2026). Kapı yalnız --beklenen listesindeki
// kayıtların VARLIĞINI arar; listeye yazılmamış bir adım hiç koşmasa (silinse, adı değişse, atlansa) kapı bunu görmez. Liste elle tutulduğu
// için kayar: senaryo-banka-210b CI'ye eklendiğinde listeye eklenmemişti. Bu test ci.yml'deki her `kanit.mjs kos <ad>` adımını (matrisli
// adlar açılarak) kapının listesiyle iki yönlü karşılaştırır; yayın iş akışı da CI'nin koştuğu her arayüz senaryosunu koşmalıdır.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ci = readFileSync(path.join(ROOT, ".github", "workflows", "ci.yml"), "utf8");
const release = readFileSync(path.join(ROOT, ".github", "workflows", "release.yml"), "utf8");

const listOf = (text, key) => {
  const match = text.match(new RegExp(`^\\s*${key}:\\s*\\[([^\\]]*)\\]`, "m"));
  assert.ok(match, `ci.yml matrisinde ${key} listesi`);
  return match[1].split(",").map(item => item.trim()).filter(Boolean);
};

/** ci.yml'de kanıt aracıyla koşan adların tamamı; matris değişkenleri her birleşimle açılır. */
function recordNames(text) {
  const os = listOf(text, "os");
  const node = listOf(text, "node");
  const parca = listOf(text, "parca");
  const names = new Set();
  // Ad "${{ matrix.os }}" gibi boşluklu ifadeler içerebilir; ifade bütün olarak alınır.
  for (const [, name] of text.matchAll(/kanit\.mjs kos ((?:\$\{\{[^}]*\}\}|\S)+)/g)) {
    if (!name.includes("${{")) {
      names.add(name);
      continue;
    }
    for (const o of os) for (const n of node) for (const p of parca) names.add(name.replaceAll("${{ matrix.os }}", o).replaceAll("${{ matrix.node }}", n).replaceAll("${{ matrix.parca }}", p));
  }
  return names;
}

describe("Doğrulama Kapısı — beklenen liste ↔ CI adımları", () => {
  it("ci.yml'de koşan her kanıt kaydı kapının --beklenen listesinde, listede koşmayan ad yok", () => {
    const match = ci.match(/--beklenen (\S+)/);
    assert.ok(match, "kapı adımında --beklenen");
    const expected = new Set(match[1].split(","));
    const ran = recordNames(ci);
    for (const name of ran) assert.ok(!name.includes("${{"), `açılmamış matris değişkeni: ${name}`);
    const missing = [...ran].filter(name => !expected.has(name));
    const extra = [...expected].filter(name => !ran.has(name));
    assert.deepEqual(missing, [], `CI'de koşuyor ama kapı beklemiyor (koşmasa fark edilmez): ${missing.join(", ")}`);
    assert.deepEqual(extra, [], `kapı bekliyor ama CI'de koşan adım yok: ${extra.join(", ")}`);
    assert.ok(ran.size >= 16, `en az 4 platform + 12 arayüz kaydı (bulunan ${ran.size})`);
  });

  // 2.5.5: test işi iki parça. Parça sayısı dört yerde yazılır (matris, koşan komut, iş adı, kapının --parca seçeneği); biri değişip öbürü kalırsa bazı dosyalar hiç
  // koşmaz ya da kapı yanlış sayıyı bekler. Aynı sayıda test kuralı her parça için ayrı istenir (iki parçanın sayısı birbirinden farklıdır).
  it("parça sayısı matriste, komutta ve kapıda aynı; her parça --ayni-sayi listesinde", () => {
    const parca = listOf(ci, "parca");
    const n = parca.length;
    assert.deepEqual(parca, Array.from({ length: n }, (_, i) => String(i + 1)));
    assert.ok(n >= 2, `parça sayısı (${n})`);
    assert.ok(ci.split(/\r?\n/).some(line => line.endsWith(`node tools/test-parca.mjs \${{ matrix.parca }}/${n}`)), "koşan komut");
    assert.ok(ci.includes(`\${{ matrix.parca }}/${n})`), "iş adı");
    assert.equal(ci.match(/--parca (\S+)/)?.[1], `npm-test-p:${n}`);
    assert.deepEqual(ci.match(/--ayni-sayi (\S+)/)?.[1].split(","), parca.map(p => `npm-test-p${p}-`));
    assert.equal(ci.match(/--atlanan-yok (\S+)/)?.[1], "npm-test-");
    assert.doesNotMatch(ci, /kanit\.mjs kos \S+ npm test\b/, "CI'de bölünmemiş npm test kalmadı");
  });

  it("yayın iş akışı CI'nin koştuğu her arayüz senaryosunu koşar", () => {
    const scripts = [...ci.matchAll(/kanit\.mjs kos e2e-\S+ npm run (test:\S+)/g)].map(match => match[1]);
    assert.ok(scripts.length >= 12, `CI arayüz senaryoları (${scripts.length})`);
    const missing = scripts.filter(script => !release.includes(`npm run ${script}`));
    assert.deepEqual(missing, [], `release.yml'de koşmayan arayüz senaryosu: ${missing.join(", ")}`);
  });

  // 2.5.5: kâhinler uçtan uca işten ayrıldı. Kayıt üreten iş kapının needs'inde değilse kapı o işin kırmızısını okumaz; kayıtlarını kapının indirdiği adla yüklemezse kayıtlar eksik sayılır.
  it("kayıt üreten her iş kapının needs'inde ve kayıtlarını kanit-* adıyla yükler", () => {
    const jobs = ci.slice(ci.indexOf("\njobs:")).split(/\r?\n(?=  [a-z0-9-]+:\r?\n)/).slice(1).map(text => [text.match(/^ {2}([a-z0-9-]+):/)[1], text]);
    const needs = jobs.find(([name]) => name === "kapi")[1].match(/^ {4}needs: \[([^\]]*)\]/m)[1].split(",").map(item => item.trim());
    const recorders = jobs.filter(([, text]) => /kanit\.mjs kos /.test(text));
    assert.deepEqual(needs, recorders.map(([name]) => name));
    for (const [name, text] of recorders) assert.match(text, /^ {10}name: kanit-/m, name);
  });

  // 2.5.5: yayının testleri iki işte (birim, ekran). Biri `needs`ten düşerse kırmızısı yayını durdurmaz.
  it("yayının birim ve ekran işleri: adımlar tek işte ve bir kez, Windows paketi ikisini de bekler", () => {
    const jobs = new Map(release.slice(release.indexOf("\njobs:")).split(/\r?\n(?=  [a-z]+:\r?\n)/).slice(1).map(text => [text.match(/^ {2}([a-z]+):/)[1], text]));
    const steps = name => [...jobs.get(name).matchAll(/^ {6}- run: (npm (?:run )?\S+)/gm)].map(match => match[1]).filter(step => step !== "npm ci");
    assert.deepEqual([...jobs.keys()], ["test", "ekran", "windows", "publish"]);
    assert.deepEqual(steps("test"), ["npm run check", "npm test"]);
    const ekran = steps("ekran");
    assert.ok(ekran.length >= 160 && ekran.every(step => step.startsWith("npm run test:")), `ekran adımı ${ekran.length}`);
    assert.equal(new Set(ekran).size, ekran.length, "iki kez koşan adım");
    assert.match(jobs.get("windows"), /^ {4}needs: \[test, ekran\]\r?$/m);
    assert.match(jobs.get("publish"), /^ {4}needs: windows\r?$/m);
  });
});

// Bağımsız kâhinler (2.4.4, iş listesi 27): package.json'daki her test:kahin-* betiği bir iş akışında (CI ya da Uzun Doğrulama) kanıt aracıyla
// koşar ve o iş akışının kapısı kaydı bekler; yoksa kâhin yalnız elle koşulur ve bozulduğu görülmez (defter kâhini 2.4.3'ten beri hiçbir işte değildi).
describe("Bağımsız kâhinler iş akışında koşar", () => {
  it("her test:kahin-* betiği ci.yml ya da uzun-dogrulama.yml'de kanit.mjs kos ile koşar ve kapı listesinde", () => {
    const pkg = JSON.parse(readFileSync(path.join(ROOT, "package.json"), "utf8"));
    const scripts = Object.keys(pkg.scripts).filter(name => name.startsWith("test:kahin-"));
    assert.ok(scripts.length >= 2, `kâhin betikleri (${scripts.join(", ")})`);
    const flows = { "ci.yml": ci, "uzun-dogrulama.yml": readFileSync(path.join(ROOT, ".github", "workflows", "uzun-dogrulama.yml"), "utf8") };
    const missing = [];
    for (const script of scripts) {
      const found = Object.entries(flows).find(([, text]) => new RegExp(`kanit\\.mjs kos (\\S+)(?: --sure \\d+)?(?: --)? npm run ${script.replace(/[-:]/g, "\\$&")}(?:\\s|$)`, "m").test(text));
      if (!found) {
        missing.push(`${script}: hiçbir iş akışında kanit.mjs kos ile koşmuyor`);
        continue;
      }
      const [file, text] = found;
      const name = text.match(new RegExp(`kanit\\.mjs kos (\\S+)(?: --sure \\d+)?(?: --)? npm run ${script.replace(/[-:]/g, "\\$&")}(?:\\s|$)`, "m"))[1];
      const expected = text.match(/--beklenen (\S+)/)?.[1].split(",") || [];
      if (!expected.includes(name)) missing.push(`${script}: ${file} kaydı "${name}" kapının --beklenen listesinde yok`);
    }
    assert.deepEqual(missing, []);
  });
});

// Uzun Doğrulama iş akışı (10.10.2026): matris (os × taban × tohum + include) açılınca çıkan kayıt adları "Uzun Doğrulama Kapısı"nın
// beklenen listesiyle aynı olmalı; yoksa bir tohum hiç koşmasa da kapı fark etmez.
describe("Uzun Doğrulama Kapısı — beklenen liste ↔ matris", () => {
  const uzun = readFileSync(path.join(ROOT, ".github", "workflows", "uzun-dogrulama.yml"), "utf8").replace(/\r/g, "");
  const blockOf = job => {
    const start = uzun.indexOf(`\n  ${job}:\n`);
    assert.ok(start >= 0, `iş bulunamadı: ${job}`);
    const rest = uzun.slice(start + 1);
    const next = rest.slice(1).search(/\n {2}[a-z_]+:\n/);
    return next < 0 ? rest : rest.slice(0, next + 1);
  };
  const namesOf = job => {
    const block = blockOf(job);
    const arr = key => (block.match(new RegExp(`^ {8}${key}:\\s*\\[([^\\]]*)\\]`, "m"))?.[1] || "").split(",").map(item => item.trim()).filter(Boolean);
    const keys = ["os", "taban", "tohum", "bolum"].filter(key => arr(key).length);
    let combos = [{}];
    for (const key of keys) combos = combos.flatMap(combo => arr(key).map(value => ({ ...combo, [key]: value })));
    // include listesi: "include:" satırından sonra girintisi 10 ve üstü olan satırlar; her "- " yeni bir birleşim.
    const after = (block.split(/\n {8}include:\n/)[1] || "").split("\n");
    const stop = after.findIndex(line => line.trim() && line.search(/\S/) < 10);
    const include = `\n${after.slice(0, stop < 0 ? after.length : stop).join("\n")}`;
    for (const item of include.split(/\n {10}- /).slice(1)) {
      const combo = {};
      for (const line of `  ${item}`.split("\n")) {
        const kv = line.match(/^\s*([a-z]+):\s*(\S+)\s*$/);
        if (kv) combo[kv[1]] = kv[2];
      }
      combos.push(combo);
    }
    const template = block.match(/kanit\.mjs kos ((?:\$\{\{[^}]*\}\}|\S)+)/)?.[1];
    assert.ok(template, `${job}: kanıt aracıyla koşan adım`);
    return combos.map(combo => template.replace(/\$\{\{\s*matrix\.([a-z]+)\s*\}\}/g, (_, key) => {
      assert.ok(key in combo, `${job}: matriste ${key} yok (${JSON.stringify(combo)})`);
      return combo[key];
    }));
  };
  it("mutabakat ve güvenilirlik matrislerinin her kaydı kapıda bekleniyor, fazlası yok; plan alt sınırı karşılanıyor", () => {
    const ran = new Set([...namesOf("mutabakat"), ...namesOf("mutabakat_uzun"), ...namesOf("guvenilirlik"), ...namesOf("kahin_ebelge"), ...namesOf("kahin_cari"), ...namesOf("kahin_tutar"), ...namesOf("ikiz"), ...namesOf("motor_firefox"), ...namesOf("motor_webkit")]);
    const expected = new Set((uzun.match(/--beklenen (\S+)/)?.[1] || "").split(","));
    assert.deepEqual([...ran].filter(name => !expected.has(name)), [], "koşuyor ama kapı beklemiyor");
    assert.deepEqual([...expected].filter(name => !ran.has(name)), [], "kapı bekliyor ama koşmuyor");
    assert.ok([...ran].filter(name => name.startsWith("mutabakat-ubuntu")).length >= 10, "mutabakat en az 10 tohum (plan §10.7)");
    assert.ok([...ran].filter(name => name.startsWith("guvenilirlik-ubuntu")).length >= 10, "güvenilirlik 5 tohum × 2 taban");
    assert.match(uzun, /MUTABAKAT_ISLEM: \$\{\{ inputs\.mutabakat_islem \|\| '5000' \}\}/, "mutabakat varsayılanı 5.000 işlem");
    assert.match(uzun, /GUVENILIRLIK_ISLEM: \$\{\{ inputs\.guvenilirlik_islem \|\| '10000' \}\}/, "güvenilirlik varsayılanı 10.000 işlem");
    // Hesabın eşzamanlı iş sınırı (Free: 20) normal CI ile paylaşılır: uzun koşular en çok 6 + 6 iş.
    for (const job of ["mutabakat", "guvenilirlik"]) assert.match(blockOf(job), /\n {6}max-parallel: [1-6]\n/, `${job}: max-parallel en çok 6`);
    // Maliyet güvencesi: depo özel yapılırsa (dakikalar ücretli) uzun işler hiç başlamaz.
    for (const job of ["mutabakat", "mutabakat_uzun", "guvenilirlik", "kahin_ebelge", "kahin_cari", "kahin_tutar", "ikiz", "motor_firefox", "motor_webkit", "kapi"]) assert.match(blockOf(job), /\n {4}if: .*\(!github\.event\.repository\.private\)/, `${job}: yalnız herkese açık depoda`);
    // Tek sıralı uzun mutabakat (kullanıcı önerisi + baş mimar kararı 10.10.2026): 10.000 işlem, her işlemde doğrulama, kapıda bekleniyor.
    // 29.12.2026: tek işe sığmadığı için bölümlere ayrıldı (31.12.2026: altı bölüm; 8601-10000 bölümü 296 dk sürmüştü); her bölüm aynı diziyi yürütür, bölümler 1 … 10.000'i boşluksuz ve çakışmasız kapsar (doğrulanmayan işlem kalmaz).
    assert.match(blockOf("mutabakat_uzun"), /--islem 10000 --tohum \d+ --tohumlar 1 --bolum \$\{\{ matrix\.bolum \}\}\n/);
    const parts = [...expected].filter(name => name.startsWith("mutabakat-uzun-10000-")).map(name => name.split("-").slice(-2).map(Number)).sort((a, b) => a[0] - b[0]);
    assert.equal(parts.reduce((next, [from, to]) => (from === next && to >= from ? to + 1 : NaN), 1), 10001, `bölümler 1 … 10.000'i kapsamıyor: ${JSON.stringify(parts)}`);
    // İkiz karşılaştırması (prensip belgesi §2 2c (1)): son adayda en az 1.000 dizi.
    assert.match(blockOf("ikiz"), /--adet 1000\n/);
    // 2.5.8 Z-4: gezinti gerçekten o motorda koşar (E2E_MOTOR düşerse senaryo sessizce Chromium'a döner ve yeşil kalırdı).
    for (const [job, motor] of [["motor_firefox", "firefox"], ["motor_webkit", "webkit"]]) {
      assert.match(blockOf(job), new RegExp(`\\n {6}E2E_MOTOR: ${motor}\\n`), `${job}: motor seçimi`);
      assert.match(blockOf(job), new RegExp(`playwright install --with-deps ${motor}\\n`), `${job}: motorun kurulumu`);
    }
  });
});

// 2.5.3 P00 (B 182 (a) / B 190 (a)): yukarıdaki karşılaştırmalar yalnız ADLARA bakar. (1) Bir iş akışı `npm run X` koşar ama package.json'da X
// yoksa ya da betiğin gösterdiği test / senaryo dosyası silinmişse ad listeleri yine tutar — hata ancak CI'de görülür. (2) ci.yml'deki bir arayüz
// adımı kapının --beklenen listesindeki adıyla BİRLİKTE silinirse iki yönlü karşılaştırma yeşil kalır ve senaryo sessizce CI'den düşer.
// Artık: her iş akışındaki her `npm run X` package.json'da var, her betiğin gösterdiği dosya var; package.json'da arayüz senaryosu (test/e2e/…)
// koşan her betik ya ci.yml'de koşar ya da aşağıdaki CI DIŞI listesinde adıyla durur (ders 8: CI dışı senaryo elle koşulur).
//
// DERS 59 — hangi yanlış durum eski testi geçerdi, bu testte düşer?
//  - ci.yml'den "e2e-senaryo-219" adımı ve --beklenen'den adı birlikte silinir → test:senaryo-219 ne ci.yml'de ne CI DIŞI listesinde → düşer.
//  - package.json'dan test:senaryo-220-yedek silinir (adım durur) → "package.json'da yok" → düşer.
//  - test/e2e/senaryo-219.mjs silinir / adı değişir → "dosya yok" → düşer.
//  - Bir senaryo CI'ye alınır ama CI DIŞI listesinde kalır → liste bayatladı → düşer (liste ancak gerçekle aynıyken geçer).
const CI_DISI_ARAYUZ = [
  // ders 8 / 37: CI'de koşmayan arayüz senaryoları; adayda elle koşulur (CLAUDE.md "BÜTÜN arayüz senaryoları").
  "test:senaryo", "test:senaryo-rapor", "test:senaryo-taslak",
  "test:senaryo-210", "test:senaryo-211", "test:senaryo-212", "test:senaryo-213", "test:senaryo-214", "test:senaryo-215", "test:senaryo-216",
  "test:senaryo-217", "test:senaryo-218", "test:senaryo-whatsapp",
];

describe("İş akışı betikleri ve dosyaları var; arayüz senaryosu CI'den sessizce düşmez (2.5.3 B 182 / B 190)", () => {
  const pkg = JSON.parse(readFileSync(path.join(ROOT, "package.json"), "utf8"));
  const flowDir = path.join(ROOT, ".github", "workflows");
  const flows = Object.fromEntries(readdirSync(flowDir).filter(name => /\.ya?ml$/.test(name)).map(name => [name, readFileSync(path.join(flowDir, name), "utf8")]));
  const runsIn = text => new Set([...text.matchAll(/npm run ([\w:.-]+)/g)].map(match => match[1]));
  // Betik metnindeki depo yolları (joker içerenler hariç: "test/**/*.test.mjs" gibi).
  const pathsOf = command => [...command.matchAll(/(?:^|[\s="'])((?:test|docs|tools|server|client|scripts)\/[^\s"'`]+)/g)].map(match => match[1]).filter(file => !/[*?]/.test(file));

  it("her iş akışındaki her `npm run X` package.json'da tanımlı", () => {
    const missing = [];
    for (const [file, text] of Object.entries(flows)) for (const script of runsIn(text)) if (!(script in pkg.scripts)) missing.push(`${file}: npm run ${script}`);
    assert.ok(runsIn(flows["ci.yml"]).size >= 12, "ci.yml'de npm run adımları");
    assert.deepEqual(missing, [], "iş akışı package.json'da olmayan betiği koşuyor");
  });

  it("her package.json betiğinin gösterdiği test / senaryo / araç dosyası var", () => {
    const missing = [];
    let checked = 0;
    for (const [script, command] of Object.entries(pkg.scripts)) {
      for (const file of pathsOf(command)) {
        checked += 1;
        if (!existsSync(path.join(ROOT, ...file.split("/")))) missing.push(`${script}: ${file}`);
      }
    }
    assert.ok(checked >= 150, `denetlenen yol sayısı (${checked})`);
    assert.deepEqual(missing, [], "betiğin gösterdiği dosya yok");
  });

  it("arayüz senaryosu koşan her betik ya ci.yml'de koşar ya da CI DIŞI listesinde; liste bayat değil", () => {
    const e2e = Object.entries(pkg.scripts).filter(([, command]) => pathsOf(command).some(file => file.startsWith("test/e2e/"))).map(([script]) => script);
    const ciRuns = runsIn(flows["ci.yml"]);
    assert.ok(e2e.length >= 100, `arayüz senaryosu betikleri (${e2e.length})`);
    const dropped = e2e.filter(script => !ciRuns.has(script) && !CI_DISI_ARAYUZ.includes(script));
    assert.deepEqual(dropped, [], "arayüz senaryosu ne ci.yml'de koşuyor ne CI DIŞI listesinde (adım kapı adıyla birlikte silinmiş olabilir)");
    const stale = CI_DISI_ARAYUZ.filter(script => !(script in pkg.scripts) || ciRuns.has(script) || !e2e.includes(script));
    assert.deepEqual(stale, [], "CI DIŞI listesi bayat (betik yok, arayüz senaryosu değil ya da artık ci.yml'de koşuyor)");
  });
});
