// 2.5.3 P1 AİLESİ HIZ KABULÜ (21.12.2026, ana oturum; ders 47 / 52 / 53 (a)) — olc-k8.mjs AYNEN + KAPI YAZIMI ölçümleri (P1e madde 1: Cari Listesi'nin kimlikli çağrısı — kapının süzgeç
// yolu — her yazımda tutulan paylı kartları carinin listesiyle okur; taban kodda bu okuma YOK). Eklenen ölçümler: kapiHavaleBos / kapiBorcYazBos (açılıştan hemen sonra, en çok hareketli
// müşteride; tutulan paylı kart yok), kapiHavaleTutulan (kilit altında iade yazılmış K8 carilerine, kilitliyken; liste dolu), kapiHavaleBuyukKilitli (en çok hareketli müşteriye, kilitliyken).
// Ölçümlerin tamamı iki kodda AYNI sırayla koşar (ABBA karşılaştırması geçerli).
// 2.5.2 aday kapısı (11.12.2026, ana oturum) — UD4586 d / e düzeltmelerinin YENİ yollarının hız ölçümü (ders 47 / 52 / 53 (a); BM-FARK251-KAPI).
// Değişen yeni yollar: Dönem Kilidi değişince kilitten sonra yazılmış (işaretli) iadelerin faturalarının KENDİ kartları yeniden kurulur (kilit uç noktası
// ve programın AÇILIŞI); kilitliyken kartın kendi hesabı (taksit tahsilatı sınırı — K8). Temiz 100 bin satırlık veride (salt okunur kaynağın TAZE kopyası)
// N işaretli iade KURULUR (kilit altındaki taksitli faturalara, kilitten sonra), sonra ölçülür:
//   acilisBos (kopya ilk açılış), kilit ileri / kaldır / yeniden koy döngüsü × 3, kart görünümü, kart listesi, cari kartı, kilitliyken taksit tahsilatı × 5,
//   acilisIsaretli (N iadeyle yeniden açılış).
// Aynı betik TABAN (son doğrulanmış kod) ve YENİ ağaçta koşar (ABBA — hiz-k8.sh). Her işlemin süresi + olay döngüsü en çok yazılır.
// Kullanım: node olc-k8.mjs <kod kökü> <veri kopyası (TAZE)> <çıktı.json> [N=200]
import { writeFileSync, readFileSync } from "node:fs";
import path from "node:path";
import { monitorEventLoopDelay } from "node:perf_hooks";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [root, dir, outFile, nText = "200"] = process.argv.slice(2);
if (!root || !dir || !outFile) throw new Error("kullanım: node olc-k8.mjs <kod kökü> <veri kopyası> <çıktı.json> [N]");
const N = Number(nText) || 200;
const load = () => readFileSync("/proc/loadavg", "utf8").trim().split(" ").slice(0, 3).join(" ");
const out = { kod: root, yukBasta: load(), N, olcum: {} };
const { createApp } = await import(pathToFileURL(path.join(root, "server", "app.mjs")).href);
const { createClient } = await import(pathToFileURL(path.join(root, "test", "helpers.mjs")).href);
const PASS = "Kapi-Olcum-2026!"; // temiz-100k'yı üreten aracın SABİT test parolası (olc-s7d.mjs ile aynı)
const h = monitorEventLoopDelay({ resolution: 5 });
h.enable();
const r = v => Math.round(v * 10) / 10;
const median = list => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const bekle = () => new Promise(resolve => setTimeout(resolve, 5));

async function ac() {
  h.reset();
  const s = performance.now();
  const app = createApp({
    dataDir: path.join(dir, "data"), backupDir: path.join(dir, "backups"), logLevel: "silent", scheduleBackups: false,
    env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" },
    startLicenseTimers: false, integrityScan: false, analysisWorker: false, now: { time: "2027-01-10T12:00:00+03:00", fixed: true }, moneyStrict: false,
  });
  const { port } = await app.listen(0, "127.0.0.1");
  const client = createClient(`http://127.0.0.1:${port}`);
  const g = await client.login("admin", PASS);
  const ms = r(performance.now() - s);
  if (g.status !== 200) throw new Error(`giriş ${g.status}`);
  return { app, client, ms, loop: r(h.max / 1e6) };
}
async function once(client, method, url, body) {
  h.reset();
  const s = performance.now();
  const res = method === "GET" ? await client.get(url) : await client[method.toLowerCase()](url, body);
  return { status: res.status, ms: r(performance.now() - s), loop: r(h.max / 1e6), data: res.data };
}
const ok = (label, res) => {
  if (res.status < 200 || res.status >= 300) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
  const d = res.data; // sunucu yanıtı { ok, data } zarfında (test/helpers createClient gövdeyi açmaz)
  return d && typeof d === "object" && d.ok === true && "data" in d ? d.data : d;
};
function kaydet(key, list) {
  out.olcum[key] = { durum: [...new Set(list.map(x => x.status))], ms: list.map(x => x.ms), medyan: median(list.map(x => x.ms)), olayDongusuEnCokMs: Math.max(...list.map(x => x.loop)) };
  console.log(`${key}: medyan ${out.olcum[key].medyan} ms · döngü en çok ${out.olcum[key].olayDongusuEnCokMs} ms · durum ${out.olcum[key].durum}`);
}

let { app, client, ms: acilisMs, loop: acilisLoop } = await ac();
out.olcum.acilisBos = { ms: [acilisMs], medyan: acilisMs, olayDongusuEnCokMs: acilisLoop };
const sonBelge = app.store.get("SELECT MAX(issue_date) AS d FROM invoices")?.d || "";
out.sonBelgeGunu = sonBelge;
if (sonBelge > "2027-01-01") throw new Error(`veri 2027-01-01'den sonra belge içeriyor (${sonBelge}) — kurulum günleri seçilemez`);
const F_GUN = "2027-01-02", KILIT = "2027-01-05", IADE_GUN = "2027-01-08";

// KAPI YAZIMI (P1e madde 1) — açılıştan hemen sonra: en çok hareketli müşteri (tutulan paylı kart yok; kimlikli okuma boş liste döner).
const buyuk = app.store.get("SELECT a.id AS id, COUNT(*) AS n FROM accounts a JOIN account_entries e ON e.account_id = a.id WHERE a.deleted_at IS NULL AND a.type = 'customer' GROUP BY a.id ORDER BY n DESC, a.id LIMIT 1");
if (!buyuk?.id) throw new Error("en çok hareketli müşteri okunamadı");
out.buyukCari = buyuk;
const kapiYaz = async (key, ids, body) => { const l = []; for (const id of ids) { await bekle(); l.push(await once(client, "POST", `/api/workspace/accounts/${id}/entries`, body)); } kaydet(key, l); return l; };
await kapiYaz("kapiHavaleBos", Array(7).fill(buyuk.id), { kind: "in", amount: 10, method: "bank", date: "2027-01-03", note: "Hız P1 kapı" });
await kapiYaz("kapiBorcYazBos", Array(7).fill(buyuk.id), { kind: "debt", amount: 10, date: "2027-01-03", note: "Hız P1 kapı" });

// KURULUM: N cari × taksitli fatura (3 taksit, ilk vade 01.02.2027) → kilit 05.01.2027 → her faturaya 08.01 tarihli 1 adetlik iade (kilitten sonra = işaretli).
const kur = [];
const sk = performance.now();
for (let i = 0; i < N; i += 1) {
  const cv = ok("cari", await client.post("/api/workspace/accounts", { name: `Hız K8 Cari ${i + 1}`, type: "customer", registeredOn: "2026-10-01" }));
  const C = cv?.id ?? cv?.account?.id;
  if (!C) throw new Error(`cari kimliği okunamadı: ${JSON.stringify(cv).slice(0, 300)}`);
  const f = ok("fatura", await client.post("/api/workspace/invoices", {
    kind: "sale", accountId: C, issueDate: F_GUN, lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }],
    payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true,
  }));
  const F = f.id, P = f.planId || f.plan?.id;
  const line = f.lines?.[0]?.id || ok("fatura oku", await client.get(`/api/workspace/invoices/${F}`)).lines[0].id;
  kur.push({ C, F, P, line });
}
ok("kilit", await client.put("/api/admin/period-lock", { lockedUntil: KILIT, force: true }));
const iadeler = [];
for (const x of kur) {
  await bekle();
  iadeler.push(await once(client, "POST", "/api/workspace/invoices", { kind: "sale_return", accountId: x.C, originalId: x.F, issueDate: IADE_GUN, lines: [{ originLineId: x.line, qty: 1 }], payment: {}, force: true, cashForce: true }));
}
out.kurulumSn = r((performance.now() - sk) / 1000);
kaydet("iadeYaz", iadeler);
out.iadeKabul = iadeler.filter(x => x.status >= 200 && x.status < 300).length;
out.isaretli = (() => {
  try {
    return app.store.get("SELECT COUNT(*) AS n FROM invoices WHERE kind = 'sale_return' AND status = 'issued' AND payment_json LIKE '%\"lockAwareReturn\":true%'")?.n ?? null;
  } catch {
    return "OKUNAMADI";
  }
})();

// KİLİT DÖNGÜSÜ × 3: ileri (06.01 — kapsam değişmez, yeniden kurma yine koşar) → kaldır (kartlar küçülür) → yeniden koy (05.01 — kartlar büyür)
const ileri = [], kaldir = [], koy = [];
for (let k = 0; k < 3; k += 1) {
  await bekle(); ileri.push(await once(client, "PUT", "/api/admin/period-lock", { lockedUntil: "2027-01-06", force: true }));
  await bekle(); kaldir.push(await once(client, "PUT", "/api/admin/period-lock", { lockedUntil: "", force: true }));
  await bekle(); koy.push(await once(client, "PUT", "/api/admin/period-lock", { lockedUntil: KILIT, force: true }));
}
kaydet("kilitIleri", ileri);
kaydet("kilitKaldir", kaldir);
kaydet("kilitYenidenKoy", koy);

// OKUMALAR (kilitli): kart görünümü, kart listesi, cari kartı
const ornek = kur[Math.floor(N / 2)];
const oku = async (key, url, n = 5) => { const l = []; for (let i = 0; i < n; i += 1) l.push(await once(client, "GET", url)); kaydet(key, l); const d = l[0].data; return d?.ok === true && "data" in d ? d.data : d; };
const kart = await oku("kartGorunumu", `/api/workspace/plans/${ornek.P}`);
await oku("kartListesi", "/api/workspace/plans");
await oku("cariKarti", `/api/workspace/accounts/${ornek.C}`);
out.ornekKart = { toplam: kart?.plan?.total ?? kart?.total ?? null, kalan: kart?.plan?.remaining ?? kart?.remaining ?? null };

// K8: kilitliyken taksit tahsilatı (kartın kendi hesabı) × 5 — farklı kartlara 10 TL
const tahsil = [];
for (let i = 0; i < 5; i += 1) {
  await bekle();
  tahsil.push(await once(client, "POST", `/api/workspace/plans/${kur[i % kur.length].P}/entries`, { kind: "in", amount: 10, method: "cash", date: "2027-01-09", cashForce: true }));
}
kaydet("kilitliTaksitTahsilati", tahsil);

// KAPI YAZIMI — kilitliyken: kilit altında iade yazılmış K8 carileri (tutulan paylı kart listesi dolu) ve en çok hareketli müşteri.
await kapiYaz("kapiHavaleTutulan", kur.slice(10, 17).map(x => x.C), { kind: "in", amount: 10, method: "bank", date: "2027-01-09", note: "Hız P1 kapı" });
await kapiYaz("kapiHavaleBuyukKilitli", Array(7).fill(buyuk.id), { kind: "in", amount: 10, method: "bank", date: "2027-01-09", note: "Hız P1 kapı" });

// YENİDEN AÇILIŞ (N işaretli iadeyle — açılışta kartlar kilit kapsamına göre kurulur)
await app.close();
({ app, client, ms: acilisMs, loop: acilisLoop } = await ac());
out.olcum.acilisIsaretli = { ms: [acilisMs], medyan: acilisMs, olayDongusuEnCokMs: acilisLoop };
console.log(`acilisBos ${out.olcum.acilisBos.medyan} ms · acilisIsaretli ${acilisMs} ms (döngü ${acilisLoop})`);
await oku("kartGorunumuAcilisSonrasi", `/api/workspace/plans/${ornek.P}`, 3);
out.yukSonda = load();
out.gecerli = Number(out.yukBasta.split(" ")[0]) <= 2 ? "evet" : "HAYIR (1 dk yük > 2)";
writeFileSync(outFile, JSON.stringify(out, null, 1));
console.log(`bitti · iade kabul ${out.iadeKabul}/${N} · işaretli ${out.isaretli} · geçerli ${out.gecerli} · yük başta ${out.yukBasta} · sonda ${out.yukSonda}`);
await app.close();
process.exit(0);
