// 2.5.2 DEVİR KOD TURU B — (b) Mutabakat 'party:accounts-at-lock' önerisinin YANLIŞ ALARM ÖLÇÜMÜ (D4a TUR 14 İş 7; BM-D4A13-1 (4)). Program kodunu DEĞİŞTİRMEZ; önerilen karşılaştırmayı
// verilen veri dosyasında kendi başına hesaplar: kilit günündeki her carinin CARİ DEFTERİ bakiyesi (Cari Mizanı / Cari Ekstresi'nin okuduğu satırlar — accounts().allLedgers(), satır günü ≤ kilit;
// devir satırı Devir sütunundaki gibi) ↔ ANA DEFTER bakiyesi (karma yevmiye — kilitli dönem donmuş defterden: ledger.book({ to: kilit }), partyBalances). Fark = yanlış alarm adayı (kilitli
// dönemde ikisi ayrışmamalı). Ölçüm satırı: veri · TZ · kilit günü · cari sayısı · farklı cari · süre (ms) + ilk 10 farkın ayrıntısı.
// KULLANIM (ana oturum — 'BİRLEŞİK SINAMADA KOŞULACAK'):
//   node test/fixtures/ktb-kilit-cari-olcum.mjs --veri <veri klasörü | .sqlite | .sqlite.gz> [--kilit-koy GGGG-AA-GG] [--gunler GGGG-AA-GG,...] [--devir] [--bugun ISO] [--parola <yönetici parolası>] [--ad <etiket>]
//   --veri: kopyası geçici klasörde açılır (kaynak dosyaya dokunulmaz; klasörse içindeki destekofis.sqlite + sirketler/ ve sirketler.json kopyalanır).
//   --kilit-koy: ölçümden önce Dönem Kilidi o güne konur (programın kendi ucu; donma dahil). --gunler: kilitsiz dosyada 'kilit bu gün olsaydı' karşılaştırması (yalnız okur).
//   --devir: önce programın KENDİ devri (kuru koşu + takas + yeniden açılış; K = 31.12.2026) — devirli dosyanın kilidi K. --pos-bekleyen: senaryo kurar (K'de bankaya geçmemiş POS
//   satışı olan devirsiz dosya, sonra --devir) — KTA-X birleşik sınaması için; bu tabanda devrin ön denetimi durdurursa iletisi yazılır.
// Çıktı: her ölçüm için tek satır JSON (stdout) — beklenen 'farkli: 0'.
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";

process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const SERVER = path.join(HERE, "..", "..", "server");
const toCents = value => Math.round((Number(value) || 0) * 100);


/**
 * Önerilen denetimin hesabı (programın kendi okuyucularıyla). app: createApp sonucu (server.app). Dönüş: { kilit, cari, farkli, ornek: [...], ms }.
 */
export async function kilitCariFarki(app, kilit) {
  const { partyBalances } = await import(path.join(SERVER, "lib", "general-ledger.mjs"));
  const started = performance.now();
  const ctx = app.context;
  const ledgers = ctx.accounts.allLedgers();
  const live = ctx.ledger.build();
  const book = ctx.ledger.book({ to: kilit, live }).filter(entry => String(entry.date || "") <= kilit);
  const gl = partyBalances(book);
  const ornek = [];
  let farkli = 0;
  const seen = new Set();
  for (const account of ledgers.accounts) {
    seen.add(account.id);
    let cari = 0;
    // Cari Mizanı'nın kuralı (lib/finance-report.mjs trialBalance): satır günü ≤ kilit; devir satırı (devir-<yıl>-…) da günü ≤ kilitse Devir sütunu olarak bakiyeye girer.
    for (const line of ledgers.lines.get(account.id) || []) if (String(line.date || "") <= kilit) cari += toCents(line.debit) - toCents(line.credit);
    const defter = gl.get(account.id) || 0;
    if (cari !== defter) {
      farkli += 1;
      if (ornek.length < 10) ornek.push({ cari: account.name, cariDefteri: cari / 100, anaDefter: defter / 100, fark: (defter - cari) / 100 });
    }
  }
  for (const [party, value] of gl) if (!party.startsWith("plan:") && !seen.has(party) && value) {
    farkli += 1;
    if (ornek.length < 10) ornek.push({ cari: party, cariDefteri: null, anaDefter: value / 100, fark: value / 100, not: "listede yok" });
  }
  return { kilit, cari: ledgers.accounts.length, farkli, ornek, ms: Math.round(performance.now() - started) };
}

function prepare(source) {
  const root = mkdtempSync(path.join(tmpdir(), "ktb-kilit-cari-"));
  const dataDir = path.join(root, "data");
  mkdirSync(dataDir, { recursive: true });
  if (source && existsSync(source) && statSync(source).isDirectory()) {
    for (const name of ["destekofis.sqlite", "sirketler.json", "sirketler.yedek.json", "e-belge-kullanim.sqlite", "whatsapp-gonderim.sqlite", "whatsapp-silme-talepleri.sqlite"]) if (existsSync(path.join(source, name))) cpSync(path.join(source, name), path.join(dataDir, name));
    if (existsSync(path.join(source, "sirketler"))) cpSync(path.join(source, "sirketler"), path.join(dataDir, "sirketler"), { recursive: true });
  } else if (source && source.endsWith(".gz")) writeFileSync(path.join(dataDir, "destekofis.sqlite"), gunzipSync(readFileSync(source)));
  else if (source) cpSync(source, path.join(dataDir, "destekofis.sqlite"));
  return { root, dataDir };
}

async function main() {
  const args = process.argv.slice(2);
  const opt = name => {
    const index = args.indexOf(name);
    return index >= 0 ? args[index + 1] || "" : "";
  };
  const flag = name => args.includes(name);
  const helpers = await import(path.join(HERE, "..", "helpers.mjs"));
  const { apiOf } = await import(path.join(HERE, "..", "banka-210-ortak.mjs"));
  const now = opt("--bugun") ? { time: opt("--bugun"), fixed: true } : { time: "2027-01-05T10:00:00+03:00", fixed: true };
  const ad = opt("--ad") || path.basename(opt("--veri") || "senaryo");
  const { root, dataDir } = prepare(opt("--veri"));
  const tz = process.env.TZ || Intl.DateTimeFormat().resolvedOptions().timeZone;
  // --parola: verinin yönetici parolası (tools/kapi-olcum.mjs'in ürettiği 100 bin veride o aracın sınama parolası); verilmezse sınama yardımcısının parolası.
  const password = opt("--parola") || helpers.ADMIN_PASSWORD;
  let server = null;
  let api = null;
  const out = row => console.log(JSON.stringify({ veri: ad, tz, ...row }));
  try {
    server = await helpers.startTestServer({ dataDir, backupDir: path.join(root, "backups"), now, adminPassword: password, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
    const client = server.client();
    const login = await client.login("admin", password);
    if (login.status !== 200) throw new Error(`yönetici girişi: ${login.status} ${JSON.stringify(login.data)}`);
    api = apiOf(client);
    if (flag("--pos-bekleyen")) await posScenario(api, server);
    if (flag("--devir") || flag("--pos-bekleyen")) {
      const { applyDry } = await import(path.join(HERE, "devir-d4b1-ortak.mjs"));
      const { restart, takas } = await import(path.join(HERE, "devir-d4b2-ortak.mjs"));
      let dry;
      try {
        dry = await applyDry(api, { option: "borc-alacak" });
      } catch (error) {
        // Ön denetim devri durdurdu (409): ölçüm yapılamaz — iletinin başı yazılır (bu tabanda bekleyen POS satışı devri durdurur; KTA-X'li birleşik tabanda durmamalı).
        const { previewOf } = await import(path.join(HERE, "devir-d4b1-ortak.mjs"));
        const preview = await previewOf(api).catch(() => null);
        const stops = (preview?.result?.preflight || preview?.result?.onDenetim)?.durdurur || [];
        out({ devir: "ön denetim durdurdu", nedenler: stops.map(item => `${item.kod}: ${item.baslik}`).slice(0, 5), neOldu: stops.map(item => item.neOldu).slice(0, 5) });
        return;
      }
      if (dry.job?.state !== "done") {
        out({ devir: "kuru koşu durdu", nedenler: (dry.job?.nedenler || []).map(item => item.metin || item.neden || item).slice(0, 5) });
        return;
      }
      const done = await takas(api, { option: "borc-alacak" });
      if (done.job?.state !== "done") {
        out({ devir: "takas durdu", nedenler: (done.job?.nedenler || []).map(item => item.metin || item.neden || item).slice(0, 5) });
        return;
      }
      const next = await restart({ server, api }, { now });
      server = next.server;
      api = next.api;
    }
    if (opt("--kilit-koy")) {
      const res = await api.put("/api/admin/period-lock", { lockedUntil: opt("--kilit-koy"), force: true });
      if (res.status !== 200) {
        out({ kilitKoy: opt("--kilit-koy"), hata: `${res.status} ${JSON.stringify(res.data).slice(0, 300)}` });
        return;
      }
      await server.app.context.ledger?.snapshots?.runPending?.();
    }
    await server.app.context.ledger?.snapshots?.runPending?.(); // açılışın bekleyen dondurması bitsin (test/devir-d4a13-o1.test.mjs settle)
    const lock = server.app.context.period?.lockedUntil?.() || "";
    if (lock) out({ tur: "kilit", ...(await kilitCariFarki(server.app, lock)) });
    else out({ tur: "kilit", kilit: "", not: "kilit yok — denetim koşmaz" });
    for (const day of (opt("--gunler") || "").split(",").filter(Boolean)) out({ tur: "varsayım", ...(await kilitCariFarki(server.app, day)) });
  } finally {
    await server?.close().catch(() => {});
    rmSync(root, { recursive: true, force: true });
  }
}

/** K'de (31.12.2026) bankaya geçmemiş POS satışı olan devirsiz senaryo (test/devir-d3-banka.test.mjs'teki POS kurulumu). */
async function posScenario(api, server) {
  const must = async (label, promise) => {
    const res = await promise;
    if (res.status !== 200) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
    return res.data;
  };
  const opening = { amount: "0", date: "2026-01-01" };
  const z = (await must("banka", api.post("/api/workspace/bank/accounts", { bankName: "Ziraat Bankası", name: "Ziraat Vadesiz", kind: "demand", currency: "TRY", usePos: true, opening }))).id;
  await must("POS", api.post("/api/workspace/bank/pos", { name: "Mağaza POS", bankAccountId: z, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: 2, installmentPayout: "monthly", provisionDays: 0, refundCommission: "none", validFrom: "2026-01-01", rates: [{ installments: 1, rate: "2,5" }] }));
  const pos = server.app.store.get("SELECT id FROM pos_terminals WHERE name = 'Mağaza POS'").id;
  const m = (await must("müşteri", api.post("/api/workspace/accounts", { name: "POS Müşterisi", type: "customer" }))).id;
  await must("borç", api.post(`/api/workspace/accounts/${m}/entries`, { kind: "debt", amount: "1000", date: "2026-12-01", note: "Satış" }));
  await must("POS tahsilatı (K'den önce)", api.post(`/api/workspace/accounts/${m}/entries`, { kind: "in", amount: "800", date: "2026-12-30", note: "POS", method: "card", posId: pos, posInstallments: 1 }));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then(() => process.exit(0), error => {
    console.error(error?.stack || String(error));
    process.exit(1);
  });
}
