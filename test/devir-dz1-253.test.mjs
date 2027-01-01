// 2.5.3 DZ1 — Dalga 0 TEK DÜZELTME TURU (P3a alanı; görünüm turu — SAYI DEĞİŞMEZ):
//   M2 (DKB DÜŞÜK-1; K1): 2.5.2 ile yapılmış devrin SAKLI Devir Raporu'nda 'Hareketler' Kod sütunu (ve 'Listeler'in bağ satırları) iç tablo adı yerine Türkçe adla — ekran, PDF, Excel;
//      saklı dosya DEĞİŞMEZ; çeviri yeni raporların kullandığı TEK eşleme tablosundan (report.TABLE_NAMES / tableName).
//   M4 (DKB DÜŞÜK-3; K2): Devir Raporu 'Modüller'de Stok Kodu olmayan ürünün Kod hücresinde iç kimlik ('stock-…') yok — yeni raporda ve saklı raporda; kodlu ürün 'Stok · <kod>' aynen.
//   M3 (DKB DÜŞÜK-2; K3): Geri Al ön bilgisi yedeği ALAN KİŞİYİ yapılandırılmış alanda ('alan') verir; pencere metni okunur ad + bu bilgisayarın saati + kişi (iki TZ).
// TEST VERİSİ (K4; test kuralı): saklı raporun 2.5.2 biçimi test/fixtures/devir-dz1-252-sakli-rapor.json — GERÇEK 2.5.2 kodunun (t253-taban = 2b3282a3a) ürettiği
//   arsiv/2026/devir-raporu.json, bayt bayt AYNEN (sha256 a76f81c9…; betik eski-rapor-tablo-adi.mjs, 12.12.2026, TZ=UTC; ham çıktı docs/kanit/2026-12-12/dz1-*). Elle düzenlenmedi.
// DERS 59 — HANGİ YANLIŞ KOD BU TESTİ GEÇERDİ?
//   - Çeviriyi yalnız YENİ raporda yapıp saklı raporu okurken çevirmeyen kod (t253-d3b; mutant 'yalnız yeni rapor'): saklı raporun /rapor, PDF ve Excel çıktısında 32 iç ad aranır → KIRMIZI.
//   - Yalnız ekranı (/rapor) çevirip PDF / Excel'i dosyadan aynen basan kod: PDF metninde ve Excel hücrelerinde iç ad aranır → KIRMIZI.
//   - İkinci bir (ayrı) eşleme listesiyle çeviren kod: her çevrilen Kod report.tableName(<iç ad>) ile TAM eşit beklenir (listeler ayrışırsa KIRMIZI).
//   - Çevirirken satır ekleyen / silen / tutar hücresine dokunan kod: satır sayısı ve Kod DIŞINDAKİ her hücre saklı dosyayla BİREBİR beklenir.
//   - Saklı dosyayı yeniden yazan kod (K1): okumalardan sonra dosyanın sha256'sı aynı beklenir.
//   - Kodsuz üründe iç kimliği yazan kod (t253-d3b): 'stock-' hiçbir çıktıda yok; kodlu ürünü de 'Stok'a indiren kod: kodlu ürün 'Stok · DZ1-KOD' beklenir (iki ürün AYIRT EDER).
//   - Geri Al'da kişiyi düşüren kod (t253-d3b) ya da kişiyi başlık metninden ayrıştıran kod: ön bilgide 'alan' alanı beklenir; metin TAM eşitlikle; saat bu sürecin TZ'si (UTC 05:… /
//     İstanbul 08:… — iki TZ farklı metin verir).
import "./fixtures/surec-saati-sabah.mjs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { after, describe, it } from "node:test";
import { boot, must, pdfText, xlsxSheets } from "./banka-210-ortak.mjs";
import { previewOf } from "./fixtures/devir-d4b1-ortak.mjs";
import { NOW, basicScenario, restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import * as report from "../server/lib/devir/report.mjs";

const FIXTURE = new URL("./fixtures/devir-dz1-252-sakli-rapor.json", import.meta.url);
const FIXTURE_SHA = "a76f81c96a3054a3c0b28d9cdec612b2e40069a502086bdad576140b25eb184d";
const Q = "company=sirket-001&year=2026";
const INTERNAL = /^[a-z]+(?:_[a-z]+)*$/;
const STOCK_ID = /stock-[0-9a-f]{8}-/;
const sha = buffer => createHash("sha256").update(buffer).digest("hex");
const flat = value => String(value ?? "").replace(/\s+/g, " ");

function loadD5() {
  const src = readFileSync(new URL("../client/assets/hof-devir.js", import.meta.url), "utf8");
  const start = src.indexOf("/* D5-SAF-BASLA */");
  const end = src.indexOf("/* D5-SAF-BITIS */");
  assert.ok(start > 0 && end > start, "hof-devir.js saf blok işaretleri bulunamadı");
  const box = { Intl, URLSearchParams, Date };
  vm.runInNewContext(`${src.slice(start, end)}\nthis.D5 = D5;`, box);
  return box.D5;
}

const opened = [];
after(async () => {
  for (const side of opened) await side.server.app.close().catch(() => {});
});

/** basicScenario + takaslı devir (001; takas yeniden başlatmayla tamamlanır) — eski-rapor-tablo-adi.mjs'in kurduğu veriyle aynı yol. */
async function devirli() {
  let side = await boot({ now: NOW });
  opened.push(side);
  await basicScenario(side.api);
  const { job } = await takas(side.api);
  assert.equal(job.state, "done", `ön koşul: takas tamam (${job.state} ${job.asama || ""})`);
  side = await restart(side);
  opened.push(side);
  return side;
}

describe("DZ1 M2 / M4 — 2.5.2'nin SAKLI Devir Raporu okunurken Türkçe (ekran = PDF = Excel); saklı dosya ve sayılar aynen", () => {
  it("2.5.2 biçimli saklı rapor: 32 iç tablo adı + 1 iç stok kimliği → /rapor, rapor.pdf, rapor.xlsx'te YOK; Türkçe ad tableName ile aynı; satır / tutar BİREBİR", async () => {
    const raw = readFileSync(FIXTURE);
    assert.equal(sha(raw), FIXTURE_SHA, "ön koşul: fikstür 2.5.2 ham çıktısıyla bayt bayt aynı");
    const stored = JSON.parse(raw.toString("utf8"));
    const rows = stored.rapor.rows;
    const icAdlar = rows.filter(row => row[0] === "Hareketler" && INTERNAL.test(row[1])).map(row => row[1]);
    assert.equal(icAdlar.length, 32, `ön koşul: 2.5.2 saklı raporunda 32 iç tablo adı (${icAdlar.length})`);
    assert.equal(rows.filter(row => row[0] === "Modüller" && STOCK_ID.test(row[1])).length, 1, "ön koşul: 2.5.2 saklı raporunda kodsuz ürünün iç kimliği");

    const side = await devirli();
    const file = path.join(side.server.dataDir, "arsiv", "2026", "devir-raporu.json");
    assert.ok(existsSync(file), `ön koşul: uygulanmış devrin saklı raporu (${file})`);
    writeFileSync(file, raw); // 2.5.2'nin yazdığı dosya (eski sürümle yapılmış devir)
    const api = side.api;

    // Ekran (/rapor)
    const got = (await must("saklı rapor", api.get(`/api/admin/devir/rapor?${Q}`))).rapor;
    assert.equal(got.rows.length, rows.length, "satır sayısı aynı");
    // Önce M2'nin iddiası tek başına (kırmızının nedeni okunur — ders 38): Hareketler Kod sütunu = yeni raporların eşlemesi.
    const hareketBeklenen = rows.filter(row => row[0] === "Hareketler").map(row => (INTERNAL.test(row[1]) ? report.tableName(row[1]) : row[1]));
    assert.deepEqual(got.rows.filter(row => row[0] === "Hareketler").map(row => row[1]), hareketBeklenen, "saklı rapor: Hareketler Kod sütunu Türkçe (yeni raporla aynı eşleme)");
    let cevrilen = 0;
    // 2.5.4 (devir 3.3-2): 'Kapanış' satırının adı da okurken yeni raporun adına çevrilir (tutarlar aynen).
    const kapanisAdi = ad => String(ad).replace(/ — Kapanış Öncesi \/ Sonrası$/, " — Kapanış Öncesi / Kapanış Sonrası / Kapanış Tutarı");
    got.rows.forEach((row, i) => {
      const was = rows[i];
      assert.equal(row.length, was.length, `satır ${i} hücre sayısı`);
      for (let c = 0; c < was.length; c += 1) if (c !== 1) assert.equal(row[c], c === 2 && was[0] === "Kapanış" ? kapanisAdi(was[c]) : was[c], `satır ${i} hücre ${c} (Kod dışı) aynen`);
      if (was[0] === "Hareketler" && INTERNAL.test(was[1])) {
        assert.equal(row[1], report.tableName(was[1]), `Hareketler ${was[1]} → yeni raporla aynı eşleme`);
        assert.equal(row[1], report.TABLE_NAMES[was[1]], `${was[1]} eşleme tablosunda`);
        cevrilen += 1;
      } else if (was[0] === "Modüller" && STOCK_ID.test(was[1])) {
        assert.equal(row[1], "Stok", "kodsuz ürünün Kod hücresi iç kimliksiz");
        cevrilen += 1;
      } else assert.equal(row[1], was[1], `satır ${i} Kod aynen`);
    });
    assert.equal(cevrilen, 33, "32 tablo adı + 1 stok satırı çevrildi");
    for (const row of got.rows) {
      assert.ok(!(row[0] === "Hareketler" && INTERNAL.test(row[1])), `ekranda iç ad: ${row[1]}`);
      assert.ok(!row.some(cell => STOCK_ID.test(String(cell))), `ekranda iç stok kimliği: ${row.join(" | ")}`);
    }
    assert.ok(stored.rapor.summary.some(([ad]) => ad === "Veri Sürümü"), "ön koşul: 2.5.2 özetinde iç kimlik kutusu");
    assert.deepEqual(got.summary, stored.rapor.summary.filter(([ad]) => !["Veri Sürümü", "Devir Çalışma Kimliği"].includes(ad)), "özet aynen; iç kimlik kutuları (Veri Sürümü; 2.5.8 S-258-38 = A: Devir Çalışma Kimliği) okunurken atılır");

    // PDF
    const pdf = await api.raw("GET", `/api/admin/devir/rapor.pdf?${Q}`);
    assert.equal(pdf.status, 200, "rapor.pdf");
    const pdfMetin = flat(pdfText(pdf.buffer));
    for (const ad of icAdlar) assert.ok(!pdfMetin.includes(ad), `PDF'te iç ad: ${ad}`);
    assert.ok(!/stock-[0-9a-f]{4}/.test(pdfMetin), "PDF'te iç stok kimliği");
    for (const ad of ["Kasa Hareketleri", "Cari Hareketleri", "Silinenler", "Faturalar"]) assert.ok(pdfMetin.includes(ad), `PDF'te '${ad}'`);

    // Excel
    const xlsx = await api.raw("GET", `/api/admin/devir/rapor.xlsx?${Q}`);
    assert.equal(xlsx.status, 200, "rapor.xlsx");
    const cells = Object.values(xlsxSheets(xlsx.buffer)).flat(2).map(cell => String(cell));
    for (const ad of icAdlar) assert.ok(!cells.includes(ad), `Excel'de iç ad: ${ad}`);
    assert.ok(!cells.some(cell => STOCK_ID.test(cell)), "Excel'de iç stok kimliği");
    const hareketKod = Object.values(xlsxSheets(xlsx.buffer)).flat(1).filter(row => row[0] === "Hareketler").map(row => String(row[1]));
    assert.deepEqual(hareketKod, got.rows.filter(row => row[0] === "Hareketler").map(row => row[1]), "Excel Hareketler Kod = ekran");

    // K1: saklı dosya değişmedi
    assert.equal(sha(readFileSync(file)), FIXTURE_SHA, "saklı dosya yeniden yazılmadı");
  });

  it("saf işlev: yeni sürümün raporu aynen döner (deepEqual); bağ satırındaki iç tablo adı da çevrilir; girdi değişmez", () => {
    const stored = JSON.parse(readFileSync(FIXTURE, "utf8")).rapor;
    const once = JSON.stringify(stored);
    const out = report.readableStoredReport(stored);
    assert.equal(JSON.stringify(stored), once, "girdi değişmedi");
    assert.deepEqual(report.readableStoredReport(out), out, "çevrilmiş rapor ikinci kez aynen (yeni sürümün raporu)");
    // 2.5.2 report.mjs'in bağ satırı biçimi (kaynaktan: `${link.tablo} ${link.satir} (gün) → …`); bu veride bağ satırı oluşmadığından yalnız saf işlevde.
    const bag = { rows: [["Listeler", "Bağı Arşiv Başvurusuna Çevrilen Ödeme", "account_entries ae-1 (20.12.2026) → 2026 Arşivi F-1 (05.12.2026)", "", "", ""]] };
    assert.equal(report.readableStoredReport(bag).rows[0][2], "Cari Hareketleri (20.12.2026) → 2026 Arşivi F-1 (05.12.2026)");
    // 2.5.7 (plan §4 D9): satırın ve yeni hedefin iç kimliği de yazılmaz; ikinci okuma aynı.
    const kalem = { rows: [["Listeler", "Bağı Açık Kaleme Yönelen Ödeme", "invoice_offsets ioff-1 (20.01.2027) → devir-2026-kalem-inv:invoice-1", "", "", ""]] };
    const kalemOku = report.readableStoredReport(kalem);
    assert.equal(kalemOku.rows[0][2], "Fatura Mahsupları (20.01.2027) → Devreden Açık Kalem");
    assert.deepEqual(report.readableStoredReport(kalemOku), kalemOku);
    // Kodlu ürünün satırı ve kullanıcının kodu (iç kimlik biçiminde değilse) aynen.
    const kodlu = { rows: [["Modüller", "Stok · stock-1", "X — 1 Adet", "1,00 TL", "1,00 TL", "0,00 TL"]] };
    assert.deepEqual(report.readableStoredReport(kodlu), kodlu);
  });
});

describe("DZ1 M4 — yeni Devir Raporu: kodsuz üründe iç kimlik yok, kodlu ürün aynen (ekran = PDF = Excel)", () => {
  it("iki ürün (Stok Kodu 'DZ1-KOD' ve kodsuz): Kod 'Stok · DZ1-KOD' ve 'Stok'; 'stock-' hiçbir çıktıda yok", async () => {
    const side = await boot({ now: NOW });
    opened.push(side);
    const api = side.api;
    const post = (label, url, body) => must(label, api.post(url, body));
    const kodlu = (await post("kodlu ürün", "/api/workspace/stock", { name: "Kodlu Ürün", code: "DZ1-KOD", unit: "Adet" })).id;
    const kodsuz = (await post("kodsuz ürün", "/api/workspace/stock", { name: "Kodsuz Ürün", unit: "Adet" })).id;
    await post("kodlu giriş", `/api/workspace/stock/${kodlu}/moves`, { pay: "none", kind: "in", qty: "4", unitPrice: "25", date: "2026-06-01" });
    await post("kodsuz giriş", `/api/workspace/stock/${kodsuz}/moves`, { pay: "none", kind: "in", qty: "3", unitPrice: "70", date: "2026-06-02" });
    const p = await previewOf(api);
    assert.equal(p.state, "done", `ön izleme: ${JSON.stringify(p.error || {}).slice(0, 300)}`);
    const stok = p.result.rapor.rows.filter(row => row[0] === "Modüller" && String(row[1]).startsWith("Stok"));
    assert.deepEqual(
      stok.map(row => [row[1], row[2].split(" — ")[0], row[3]]).sort((a, b) => (a[1] < b[1] ? -1 : 1)),
      [["Stok · DZ1-KOD", "Kodlu Ürün", "100,00 TL"], ["Stok", "Kodsuz Ürün", "210,00 TL"]],
      "Modüller stok satırları",
    );
    assert.ok(!p.result.rapor.rows.flat().some(cell => STOCK_ID.test(String(cell))), "ekranda iç stok kimliği yok");
    const pdf = await api.raw("GET", `/api/admin/devir/preview/${encodeURIComponent(p.id)}/report.pdf`);
    assert.equal(pdf.status, 200);
    const pdfMetin = flat(pdfText(pdf.buffer));
    assert.ok(!/stock-[0-9a-f]{4}/.test(pdfMetin), "PDF'te iç stok kimliği yok");
    assert.ok(pdfMetin.includes("DZ1-KOD"), "PDF'te kodlu ürünün kodu");
    const xlsx = await api.raw("GET", `/api/admin/devir/preview/${encodeURIComponent(p.id)}/report.xlsx`);
    assert.equal(xlsx.status, 200);
    const xrows = Object.values(xlsxSheets(xlsx.buffer)).flat(1).filter(row => row[0] === "Modüller" && String(row[1]).startsWith("Stok"));
    assert.deepEqual(xrows.map(row => String(row[1])).sort(), ["Stok", "Stok · DZ1-KOD"], "Excel stok Kod hücreleri = ekran");
  });
});

describe("DZ1 M3 — Geri Al penceresinin 'Dönülecek Yedek' metni: okunur ad + bu bilgisayarın saati + yedeği ALAN KİŞİ", () => {
  it(`${process.env.TZ || "(TZ yok)"}: ön bilgide yapılandırılmış 'alan'; pencere metni '<gün.ay.yıl SS:DD> — Devir Öncesi Yedek (2026) · <kişi>'`, async () => {
    const side = await devirli();
    const me = await must("kullanıcı", side.api.get("/api/auth/me"));
    const kisi = me.user?.display_name || me.user?.name || me.display_name || me.name;
    assert.ok(kisi, `ön koşul: oturumdaki yöneticinin adı (${JSON.stringify(me).slice(0, 200)})`);
    const y = (await must("geri al ön bilgi", side.api.get(`/api/admin/devir/geri-al/on-bilgi?${Q}`))).yedek;
    assert.ok(y && /Z-devir-oncesi-2026$/.test(y.ad), `ön koşul: devir öncesi yedek (${JSON.stringify(y)})`);
    assert.equal(y.alan, kisi, "ön bilgi: yedeği alan kişi yapılandırılmış alanda");
    const at = new Date(y.alindi);
    const pad = n => String(n).padStart(2, "0");
    const local = `${pad(at.getDate())}.${pad(at.getMonth() + 1)}.${at.getFullYear()} ${pad(at.getHours())}:${pad(at.getMinutes())}`;
    const D5 = loadD5();
    assert.equal(typeof D5.geriAlYedekMetni, "function", "D5.geriAlYedekMetni yok");
    const metin = D5.geriAlYedekMetni(y);
    assert.equal(metin, `${local} — Devir Öncesi Yedek (2026) · ${kisi}`);
    assert.equal((metin.match(/\d{2}:\d{2}/g) || []).length, 1, "tek saat");
    // Yedeğin alındı anı duvar saatidir (sahte saat değil): iki TZ farklı saat verir — İstanbul'da UTC + 3.
    const utc = `${pad(at.getUTCHours())}:${pad(at.getUTCMinutes())}`;
    if (process.env.TZ === "UTC") assert.equal(metin.slice(11, 16), utc);
    if (process.env.TZ === "Europe/Istanbul") assert.equal(metin.slice(11, 16), `${pad((at.getUTCHours() + 3) % 24)}:${pad(at.getUTCMinutes())}`);
  });
  it("saf işlev: kişi yoksa yalnız okunur ad; ad tanınmazsa sunucunun başlığı (kişi zaten içinde) — kişi iki kez yazılmaz", () => {
    const D5 = loadD5();
    const okunur = D5.yedekAdi("2026-12-11T00-21-27-882Z-devir-oncesi-2026");
    assert.equal(D5.geriAlYedekMetni({ ad: "2026-12-11T00-21-27-882Z-devir-oncesi-2026" }), okunur);
    assert.equal(D5.geriAlYedekMetni({ ad: "elle-yedek", baslik: "Devir Öncesi Yedek · 2026 · 11.12.2026 03:21 · Ayşe", alan: "Ayşe" }), "Devir Öncesi Yedek · 2026 · 11.12.2026 03:21 · Ayşe");
    assert.equal(D5.geriAlYedekMetni(null), "");
  });
});
