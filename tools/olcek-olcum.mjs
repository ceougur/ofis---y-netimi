// Büyük veride TEK KULLANICILI ölçüm (2.5.5; tasarım docs/devir/2.5.5-DEVAM/olcek-tasarim.md §3): programın açılışı, Cari Listesi, Banka Hareketleri, arama,
// Gelir Tablosu, Bilanço, Büyük Defter, her yazım türü, elle yedek, Mutabakat Testi, yıl sonu devri (ön denetim + devir) ve devirden sonraki açılış.
// Her satırda süre, olay döngüsünün en çok durduğu süre (o iş sürerken başka kullanıcının bekleyeceği süre) ve sürecin en yüksek belleği.
//
//   node tools/olcek-olcum.mjs [--klasor <dir>] [--yerinde] [--devirsiz] [--ekransiz] [--json <dosya>]
//
// Veri tools/olcek-veri.mjs'den (<klasor>/veri, tamam). --yerinde: kopya alınmaz, veri DEĞİŞİR (yalnız koşucuda: 1.000.000 satırda kopya yer kaplar).
// Süre bütçeyi aşarsa bulgu değil ölçümdür (kırmızı yapmaz); kırmızı yapan yalnız doğruluk denetimleridir. Ölçülemeyen satır nedeniyle yazılır (ders 62).
import { randomUUID } from "node:crypto";
import { cpSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { PASS, addDays, amountText, checklist, companyFiles, countMoney, createClient, dayStart, freeGB, log, machine, options, programBalances, r0, scoped, sleep, startServer, tarayiciSaati, tl, unwrap } from "./olcek-ortak.mjs";
import { beklenen, tasimaDenetimi } from "./olcek-veri.mjs";

const opt = options(process.argv.slice(2));
const klasor = path.resolve(opt("klasor", path.join(os.tmpdir(), "destekofis-olcek"), "OLCEK_KLASOR"));
const veri = path.join(klasor, "veri");
const info = JSON.parse(readFileSync(path.join(veri, "hazir.json"), "utf8"));
const list = checklist();
const sonuc = { makine: machine(klasor), satir: Object.fromEntries(Object.entries(info.sirketler).map(([code, s]) => [code, s.satir])), veriMB: r0(Object.values(info.dosyalar).reduce((sum, item) => sum + item.bayt, 0) / 1e6), olcumler: [] };
let besyuz = 0;

/** Bir satır ölçer. fn'in dönüşü yanıt ise durumu 200 olmalı; hata "ölçülemedi: neden" olur, koşu sürer. Sunucu ölürse kalan satırlar da öyle yazılır. */
async function olc(ad, server, fn, { butceMs = null, not = "" } = {}) {
  const row = { ad, ms: null, butceMs, donmaMs: null, bellekMB: null, not };
  try {
    if (server.exited) throw new Error("sunucu süreci kapalı");
    await server.ask("loop-reset");
    const started = performance.now();
    const answer = await fn();
    row.ms = r0(performance.now() - started);
    if (Number.isFinite(answer?.status)) {
      if (answer.status >= 500) besyuz += 1;
      if (answer.status !== 200) {
        row.ms = null;
        throw new Error(`yanıt ${answer.status} ${String(answer.data?.error || "").slice(0, 200)}`);
      }
      row.kb = r0((answer.bytes ?? answer.buffer?.length ?? 0) / 1024);
    }
    const loop = await server.ask("loop");
    row.donmaMs = r0(loop.max);
    row.bellekMB = server.peakRssMB();
    sonuc.olcumler.push(row);
    log(`· ${ad}: ${row.ms} ms${butceMs ? ` (bütçe ${butceMs})` : ""} · en çok donma ${row.donmaMs} ms · bellek ${row.bellekMB} MB${row.kb ? ` · ${row.kb} KB` : ""}`);
    return answer;
  } catch (error) {
    row.olculemedi = String(error.message || error).slice(0, 400);
    sonuc.olcumler.push(row);
    log(`· ${ad}: ÖLÇÜLEMEDİ — ${row.olculemedi}`);
    return null;
  } finally {
    if (opt("json", "")) writeFileSync(opt("json", ""), JSON.stringify(sonuc, null, 1));
  }
}
async function ac(dataDir, now, ad) {
  const started = performance.now();
  const server = await startServer(dataDir, now);
  const row = { ad, ms: r0(performance.now() - started), butceMs: null, donmaMs: null, bellekMB: server.peakRssMB(), not: "süreç başlatma dahil" };
  sonuc.olcumler.push(row);
  log(`· ${ad}: ${row.ms} ms · bellek ${row.bellekMB} MB`);
  const client = createClient(server.base);
  const login = await client.login("admin", PASS);
  if (login.status !== 200) throw new Error(`yönetici girişi ${login.status}`);
  return { server, client };
}

if (!info.tamam) throw new Error(`veri hedefe varmamış: ${JSON.stringify(sonuc.satir)}`);
log(`makine ${JSON.stringify(sonuc.makine)} · para satırı ${JSON.stringify(sonuc.satir)} · veri ${sonuc.veriMB} MB`);
await tasimaDenetimi(veri, info, list);
const work = opt.has("yerinde") ? veri : path.join(klasor, "calisma-olcum");
if (work !== veri) {
  rmSync(work, { recursive: true, force: true });
  cpSync(veri, work, { recursive: true });
}
const dataDir = path.join(work, "data");
const files = Object.fromEntries(companyFiles(dataDir).map(company => [company.code, company]));
const gun = addDays(info.gun, info.parca);
const yil = gun.slice(0, 4);
const want = Object.fromEntries(Object.entries(info.sirketler).map(([code, s]) => [code, beklenen(s)]));
const defter = { "001": info.sirketler["001"].defter, "002": info.sirketler["002"].defter };

let { server, client } = await ac(dataDir, dayStart(info.gun, info.parca), "Programın açılışı");
try {
  const api = scoped(client, files["001"].id);
  const rapor = (id, extra = "") => api.get(`/api/workspace/report-center/${id}?from=${yil}-01-01&to=${gun}${extra}`);
  await olc("Cari Listesi (ilk sayfa)", server, () => api.get("/api/workspace/accounts?status=active&limit=300&offset=0"));
  await olc("Cari Listesi (ikinci açılış)", server, () => api.get("/api/workspace/accounts?status=active&limit=300&offset=0"));
  await olc("Cari arama", server, () => api.get(`/api/workspace/accounts/search?q=${encodeURIComponent("Ölçek Carisi 001-00")}`), { butceMs: 1000 });
  await olc("Banka Hareketleri (ilk sayfa)", server, () => api.get("/api/workspace/bank/movements?limit=50"), { butceMs: 1000 });
  await olc("Banka Hareketleri (ana hesap)", server, () => api.get(`/api/workspace/bank/movements?limit=50&account=${info.sirketler["001"].anaHesap}`), { butceMs: 1000 });
  await olc("Banka Hareketleri'nde arama", server, () => api.get(`/api/workspace/bank/movements?limit=50&q=${encodeURIComponent("Doldurma 001-000012")}`), { butceMs: 1000 });
  await olc("Kasa (bu yıl)", server, () => api.get(`/api/workspace/cash?from=${yil}-01-01&to=${gun}&method=cash`));
  await olc("Gelir Tablosu", server, () => rapor("gelir-tablosu"));
  await olc("Bilanço", server, () => rapor("bilanco"));
  await olc("Büyük Defter (100 Kasa, bu yıl)", server, () => rapor("buyuk-defter", "&glAccount=100"));
  await olc("Banka Bakiye Raporu", server, () => rapor("banka-bakiye"));
  // SON-ADAY 22 EKİ madde 4–6: kalabalık raporlar, üç dönemle ve gelen satır sayısıyla (aç); en kalabalığın PDF ve Excel'i.
  const donemler = { "bugün": gun, "bu ay": `${gun.slice(0, 8)}01`, "bu yıl": `${yil}-01-01` };
  for (const [id, ad] of [["mizan", "Cari Mizanı"], ["hesap-mizani", "Mizan (hesaplar)"], ["yevmiye", "Yevmiye"], ["defter-mutabakati", "Defter Mutabakatı"], ["kasa-hareketleri", "Kasa Hareketleri"], ["banka-hareket", "Banka Hareketleri raporu"], ["bilanco", "Bilanço (dönemle)"]]) {
    for (const [donem, from] of Object.entries(donemler)) {
      const got = await olc(`Rapor: ${ad} · ${donem}`, server, () => api.get(`/api/workspace/report-center/${id}?from=${from}&to=${gun}`));
      if (got) Object.assign(sonuc.olcumler.at(-1), { satir: unwrap(got)?.total ?? unwrap(got)?.rows?.length ?? null });
      if (got) log(`    satır ${sonuc.olcumler.at(-1).satir}`);
    }
  }
  for (const bicim of ["pdf", "xlsx"]) await olc(`Rapor çıktısı: Kasa Hareketleri · bu ay · ${bicim}`, server, () => client.raw("GET", `/api/workspace/report-center/kasa-hareketleri/${bicim}?from=${donemler["bu ay"]}&to=${gun}&hofCompany=${encodeURIComponent(files["001"].id)}`));

  // Ekran (tek kullanıcı, gerçek Chromium): kullanıcının gördüğü süre.
  if (!opt.has("ekransiz")) {
    const { chromium } = await import("playwright");
    // Banka Kurulum Sihirbazı kişi başına bir kez önerilir; kullanıcı onu çoktan kapatmıştır (ölçüm sihirbazı değil, listeyi ölçer).
    const kapat = await api.post("/api/workspace/bank/setup/dismiss", {});
    if (kapat.status !== 200) throw new Error(`Kurulum Sihirbazı kapatılamadı: ${kapat.status}`);
    const browser = await chromium.launch();
    try {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "tr-TR" });
      await tarayiciSaati(context, dayStart(info.gun, info.parca) + 3_600_000);
      const page = await context.newPage();
      const MODAL = ".hof-modal-backdrop.is-visible";
      const sure = { timeout: 600_000 };
      await olc("Ekran: giriş", server, async () => {
        await page.goto(`${server.base}/?hofCompany=${files["001"].id}`, sure);
        await page.fill("#hof-auth input[name=username]", "admin");
        await page.fill("#hof-auth input[name=password]", PASS);
        await page.click('#hof-auth button[type="submit"]');
        await page.waitForSelector("#hof-sidecard [data-action=accounts]", sure);
      });
      await page.waitForTimeout(2000);
      for (let i = 0; i < 4 && (await page.$(MODAL)); i += 1) {
        await page.keyboard.press("Escape");
        await page.waitForTimeout(300);
      }
      await olc("Ekran: Cari Listesi açılışı", server, async () => {
        await page.click("#hof-sidecard [data-action=accounts]", sure);
        await page.waitForSelector(`${MODAL} tr[data-account]`, sure);
      });
      await olc("Ekran: Cari araması", server, async () => {
        await page.fill(`${MODAL} input[data-filter=q]`, "001-00123", sure);
        await page.waitForFunction(modal => {
          const rows = [...document.querySelectorAll(`${modal} tr[data-account]`)];
          return rows.length > 0 && rows.every(row => row.textContent.includes("001-00123"));
        }, MODAL, sure);
      });
      for (let i = 0; i < 4 && (await page.$(MODAL)); i += 1) {
        await page.keyboard.press("Escape");
        await page.waitForTimeout(300);
      }
      await olc("Ekran: Banka Hareketleri açılışı", server, async () => {
        await page.click('#hof-sidecard [data-action="bank"]', sure);
        await page.waitForSelector(".hof-bank-modal .hof-bank-tabs", sure);
        await page.click('.hof-bank-modal .hof-bank-tabs [data-tab="movements"]', sure);
        await page.waitForSelector(".hof-bank-modal .hof-bank-moves tbody tr[data-event]", sure);
      });
    } finally {
      await browser.close();
    }
  }

  // Yazım: programa tek kullanıcı girişi; tutar bağımsız deftere.
  const cari = defter["001"].cariler[7];
  const ana = info.sirketler["001"].anaHesap;
  const [banka, banka2] = info.sirketler["001"].vadesiz.filter(id => id !== ana).slice(-2);
  const yaz = async (ad, body, etki, url) => {
    const got = await olc(ad, server, () => api.post(url, { ...body, date: gun, requestId: randomUUID() }), { butceMs: 1000 });
    if (got) for (const [yer, kurus] of etki) {
      if (yer === "kasa") want["001"].kasa += kurus;
      else {
        want["001"].banka += kurus;
        want["001"].hesaplar[yer] += kurus;
      }
    }
    return got;
  };
  await yaz("Yazım: cari tahsilat (nakit)", { kind: "in", amount: amountText(12345), method: "cash", note: "Ölçüm" }, [["kasa", 12345]], `/api/workspace/accounts/${cari}/entries`);
  await yaz("Yazım: cari tahsilat (havale)", { kind: "in", amount: amountText(23456), method: "bank", bankAccountId: banka, note: "Ölçüm", similarOk: true }, [[banka, 23456]], `/api/workspace/accounts/${cari}/entries`);
  await yaz("Yazım: cari ödeme (nakit)", { kind: "out", amount: amountText(1234), method: "cash", note: "Ölçüm" }, [["kasa", -1234]], `/api/workspace/accounts/${cari}/entries`);
  await yaz("Yazım: Banka Fişi (masraf)", { type: "fee", accountId: banka, amount: amountText(1050), feeType: "eft", tax: "bsmv_incl", description: "Ölçüm", similarOk: true }, [[banka, -1050]], "/api/workspace/bank/vouchers");
  await yaz("Yazım: Banka Fişi (masraf), ana hesap (en kalabalık hesap)", { type: "fee", accountId: ana, amount: amountText(1050), feeType: "eft", tax: "bsmv_incl", description: "Ölçüm", similarOk: true }, [[ana, -1050]], "/api/workspace/bank/vouchers");
  await yaz("Yazım: bankalar arası transfer", { accountId: banka, toAccountId: banka2, amount: amountText(7777), description: "Ölçüm", similarOk: true }, [[banka, -7777], [banka2, 7777]], "/api/workspace/bank/transfers");
  await yaz("Yazım: satış faturası (peşin)", { kind: "sale", accountId: cari, issueDate: gun, note: "Ölçüm", lines: [{ itemId: defter["001"].urunler[3], name: "", qty: 1, unitPrice: 100, discountRate: 0, vatRate: 20 }], payment: { cash: [{ amount: 120, method: "cash" }], cheques: [], endorse: [], rest: "open" }, force: true }, [["kasa", 12000]], "/api/workspace/invoices");

  const yedek = await olc("Elle yedek (Tüm Şirketler)", server, () => client.post("/api/admin/backups", { scope: "all" }));
  if (yedek) {
    const dosyalar = unwrap(yedek).backups || [];
    list.check(dosyalar.length >= 2, `elle yedek: ${dosyalar.length} dosya (iki şirket)`);
    for (const item of dosyalar) {
      const file = path.join(item.folder || "", item.name);
      const db = new DatabaseSync(file, { readOnly: true });
      const integrity = db.prepare("PRAGMA integrity_check").all().map(row => Object.values(row)[0]).join(",");
      db.close();
      list.check(integrity === "ok", `yedek ${item.name} (${r0(statSync(file).size / 1e6)} MB) integrity_check: ${integrity}`);
      rmSync(file); // yalnız kendi ölçüm yedeği; yer açmak için
    }
  }
  for (const code of ["001", "002"]) {
    const got = await olc(`Mutabakat Testi (${code})`, server, () => scoped(client, files[code].id).get("/api/workspace/ledger/integrity"));
    const body = got && unwrap(got);
    list.check(body?.ok === true, `${code} Mutabakat Testi: ${body?.ok === true ? "TAMAM" : got ? `SORUN ${JSON.stringify(body?.failures || body).slice(0, 400)}` : "ölçülemedi"}`);
  }
  await bakiyeDenetimi("tek kullanıcılı yazımlardan sonra", "001", api);
  await bakiyeDenetimi("tek kullanıcılı yazımlardan sonra", "002", scoped(client, files["002"].id));
  list.check(!server.exited, "sunucu süreci ölçüm boyunca ayakta");
  client.close();
  await server.close();
  if (!opt.has("devirsiz")) await devir();
} catch (error) {
  list.check(false, `ölçüm yarıda kaldı: ${error.message}`);
  if (!server.exited && server.child.exitCode === null) await server.close().catch(() => null);
}
list.check(!besyuz, `5xx yanıt: ${besyuz}`);
sonuc.olculemeyen = sonuc.olcumler.filter(row => row.olculemedi).length;
sonuc.denetimler = list.items;
sonuc.makineSon = machine(klasor);
if (opt("json", "")) writeFileSync(opt("json", ""), JSON.stringify(sonuc, null, 1));
log(`${sonuc.olcumler.length} ölçüm, ${sonuc.olculemeyen} ölçülemedi · makine ${JSON.stringify(sonuc.makineSon)}`);
if (work !== veri) rmSync(work, { recursive: true, force: true });
list.finish();

async function bakiyeDenetimi(an, code, api) {
  const program = await programBalances(api);
  const w = want[code];
  const farkli = Object.entries(w.hesaplar).filter(([id, minor]) => program.accounts[id] !== minor);
  list.check(program.cash === w.kasa && program.bank === w.banka && !farkli.length, `${code} ${an}: Kasa ${tl(program.cash)} (defter ${tl(w.kasa)}), Banka ${tl(program.bank)} (defter ${tl(w.banka)}), farklı hesap ${farkli.length} / ${Object.keys(w.hesaplar).length}`);
}

/** Yıl sonu devri: 5 Ocak'ta, geçen yılın 31 Aralık'ı; ön denetim + devir + (001) yeniden açılış. Kasa ve banka bakiyeleri devirden sonra aynı kalmalı. */
async function devir() {
  const K = `${yil}-12-31`;
  const ocak = dayStart(`${Number(yil) + 1}-01-05`);
  for (const file of readdirSync(work)) if (file === "backups") rmSync(path.join(work, "backups"), { recursive: true, force: true });
  ({ server, client } = await ac(dataDir, ocak, "Programın açılışı (5 Ocak, devirden önce)"));
  const izle = async url => {
    for (;;) {
      const got = await client.get(url);
      if (got.status !== 200) return got;
      const job = unwrap(got);
      if (job.state !== "running") return got;
      await sleep(500);
    }
  };
  const nedenler = items => (items || []).map(item => `${item.baslik || item.kod || ""}: ${item.metin || item.neOldu || ""}`.slice(0, 220)).join(" | ");
  for (const code of ["002", "001"]) {
    const company = files[code].id;
    // Kullanıcının devirden önce yapacağı iki iş (yoksa ön denetim haklı olarak durdurur): taslak faturaları sil, KDV mahsubunu sırayla yap.
    const api = scoped(client, company);
    const taslak = (unwrap(await api.get("/api/workspace/invoices?status=draft&limit=200")).invoices || []).filter(row => row.status === "draft").map(row => row.id);
    if (taslak.length) await olc(`Devir hazırlığı: ${taslak.length} taslak fatura silme (${code})`, server, () => api.post("/api/workspace/invoices/bulk-delete", { ids: taslak, reason: "Devir hazırlığı" }));
    const mahsup = await olc(`Devir hazırlığı: ${yil} KDV mahsubu, Sırayla Mahsup Et (${code})`, server, () => api.post("/api/workspace/tax/vat-offset/sequential", { year: yil }));
    if (mahsup) log(`  mahsup edilen ay ${unwrap(mahsup).yapilan?.length ?? "okunamadı"}${unwrap(mahsup).durdu ? ` · durdu ${JSON.stringify(unwrap(mahsup).durdu).slice(0, 300)}` : ""}`);
    let preview = null;
    const on = await olc(`Devir ön denetimi (${code})`, server, async () => {
      const started = await client.post("/api/admin/devir/preview", { company, cutoff: K, option: "borc-alacak" });
      if (started.status !== 200) return started;
      const done = await izle(`/api/admin/devir/preview/${unwrap(started).id}`);
      preview = unwrap(done);
      return done;
    }, { butceMs: 600_000, not: "ön denetim + devir birlikte 10 dk" });
    if (!on) continue;
    const durduran = preview.result?.onDenetim?.durdurur || [];
    if (preview.state !== "done" || durduran.length) {
      sonuc.olcumler.push({ ad: `Devir (${code})`, ms: null, butceMs: 600_000, olculemedi: durduran.length ? `ön denetim durdurdu — ${nedenler(durduran)}` : `ön izleme ${preview.state}: ${JSON.stringify(preview.error || "").slice(0, 300)}` });
      log(`· Devir (${code}): ÖLÇÜLEMEDİ — ${sonuc.olcumler.at(-1).olculemedi}`);
      continue;
    }
    let job = null;
    const uygulama = await olc(`Devir (${code})`, server, async () => {
      const started = await client.post("/api/admin/devir/uygula", { company, cutoff: K, option: "borc-alacak", previewId: preview.id });
      if (started.status !== 200) return started;
      const done = await izle(`/api/admin/devir/uygula/${unwrap(started).id}`);
      job = unwrap(done);
      if (job?.state && job.state !== "done") throw new Error(`devir ${job.state}: ${nedenler(job.nedenler)}`);
      return done;
    }, { butceMs: 600_000 });
    list.check(uygulama && job?.state === "done", `${code} devir tamamlandı${job && job.state !== "done" ? ` (${job.state}: ${nedenler(job.nedenler)})` : ""}`);
    if (uygulama) sonuc.devirler = { ...sonuc.devirler, [code]: { sureler: job.sonuc?.sureler || null, uyarilar: (job.uyarilar || []).map(item => item.baslik) } };
  }
  list.check(!server.exited, "sunucu süreci devir boyunca ayakta");
  client.close();
  await server.close();
  if (!sonuc.devirler) return;
  // 001'in yeni yıl dosyası yeniden başlatmada yerine konur.
  ({ server, client } = await ac(dataDir, ocak + 3_600_000, "Programın açılışı (devirden sonra)"));
  for (const code of Object.keys(sonuc.devirler)) {
    const api = scoped(client, files[code].id);
    await bakiyeDenetimi("devirden sonra", code, api);
    const got = await olc(`Mutabakat Testi (${code}, devirden sonra)`, server, () => api.get("/api/workspace/ledger/integrity"));
    list.check(got && unwrap(got)?.ok === true, `${code} devirden sonra Mutabakat Testi: ${got && unwrap(got)?.ok === true ? "TAMAM" : JSON.stringify(got && unwrap(got)).slice(0, 300)}`);
    // Devir gerçekten uygulandı mı: yeni yıl dosyasında eski yılın para satırları kalmaz (yalnız devredenler).
    const yeni = (await countMoney(companyFiles(dataDir).find(item => item.code === code).file)).money;
    list.check(yeni < info.sirketler[code].satir / 2, `${code} yeni yıl dosyası: ${yeni} para satırı (devirden önce ${info.sirketler[code].satir})`);
    sonuc.yeniYilMB = { ...sonuc.yeniYilMB, [code]: r0(statSync(companyFiles(dataDir).find(item => item.code === code).file).size / 1e6) };
  }
  log(`boş disk ${freeGB(klasor)} GB`);
  client.close();
  await server.close();
}
