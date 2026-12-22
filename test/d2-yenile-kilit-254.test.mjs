// 2.5.4 yenile (iş emri 5–7): Bitir, düzeltme oturumunda geriye alınıp yeniden konmamış Dönem Kilidi'ni devirdeki gününe KENDİSİ geri koyar; bekleyen kilit isteği genel hata almaz; program kapanırken
// açık düzeltme oturumunun dosyası serbest kalır.
// KÂHİN (ders 5): aynı düzeltmelerin aynı oturumda yapılıp kilidin ELLE 31.12'ye konduğu ikinci kurulum (2.5.3'ten beri sınanan yol) + elle sayı.
// DERS 59 — hangi yanlış kod bu testi geçerdi? Kilidi kartı yeniden kurmadan yazan: Y12 (pencere kartının taksitleri); kilidi koymayan: Y12 (saklanan kaynağın kilidi); her Bitir'de yazan: Y13; genel
//   500'ü bırakan: Y15 (iki bekleme noktası); kilit yazılmış isteğe 'değiştirilmedi' diyen: Y15'in ikinci isteği; oturum örneğini açık bırakan: Y16.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readlinkSync, rmSync } from "node:fs";
import path from "node:path";
import { after, afterEach, before, describe, it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { acilislar, bitir, oturum, read, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { K, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { dataDirOf, liveOf } from "./fixtures/devir-d4c1-ortak.mjs";
import { islemler, saat } from "./fixtures/para-254-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";
import { archiveDirOf, archiveFileOf } from "../server/lib/devir/archives.mjs";
import { devirYenileIletisi, iletiDenetimi } from "../server/lib/devir/iletiler.mjs";
import { DEVIR_SOURCE_FILE } from "../server/lib/devir/renew.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const YIL = K.slice(0, 4);
const GERI = "2026-11-30";
const GUN = "2026-12-10";
const KILIT = "/api/admin/period-lock";
const taksitli = { cash: [], rest: "installments", installments: { count: 3, firstDue: "2026-12-15", everyMonths: 1 } };

const sides = [];
after(async () => {
  for (const side of sides) {
    await side.server.app.close().catch(() => {});
    removeTestDir(side.server.root);
  }
});
/** 31.12'ye kilitlenip devredilmiş şirket: 700 borç (10.12), taksitli A 1.200, taksitli B 1.200 + 05.12 iadesi 300 (kilit penceresine düşer). */
async function kur(kanca = null) {
  const s = saat("2027-01-05");
  const side = await boot({ now: s.now, ...(kanca ? { __testFreezeHook: kanca } : {}) });
  sides.push(side);
  side.company = (await islemler(side.api, "").ok("şirket", side.api.post("/api/companies", { name: "Kilit Şirketi" }))).company.id;
  const p = (side.p = islemler(side.api, side.company));
  const d = (side.d = {});
  d.borc = await p.cari("Borç Carisi");
  d.entry = (await p.kayit(d.borc, "debt", 700, GUN)).entryId;
  for (const ad of ["A", "B"]) {
    const C = await p.cari(`${ad} Carisi`);
    d[ad] = { C, f: await p.fatura(C, "2026-12-01", 4, taksitli) };
    d[ad].plan = (await p.ok("cari", side.api.get(p.w(`accounts/${C}`)))).plans[0].id;
  }
  await p.iade(d.B.C, d.B.f, "2026-12-05", 1);
  await p.kilit(K);
  const { job } = await takas(side.api, { company: side.company });
  assert.equal(job.state, "done", JSON.stringify(job.nedenler || []).slice(0, 900));
  return side;
}
const kilitOf = file => read(file, "SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")[0]?.value || "";
const kaynakOf = side => path.join(archiveDirOf(dataDirOf(side, side.company), YIL), DEVIR_SOURCE_FILE);
const kilitle = (side, job, lockedUntil) => side.api.put(oturum(KILIT, side.company, job), { lockedUntil, force: true });
const oturumDosyasi = side => {
  const kok = dataDirOf(side, side.company);
  return path.join(kok, readdirSync(kok, { recursive: true }).map(String).find(ad => ad.endsWith("yenile-kaynak.sqlite")));
};
/** Denetim yarıda düşerse açık oturum kapatılır: sonraki denetimin kırmızısı kendi nedeniyle okunur (ders 38). */
const acikIsler = new Map();
const oturumAc = async side => {
  const job = await yenileBaslat(side.api, side.company);
  acikIsler.set(job.id, side);
  return job;
};
afterEach(async () => {
  for (const [id, side] of acikIsler) await side.api.post(`/api/admin/devir/yenile/${id}/vazgec`, {}).catch(() => null);
  acikIsler.clear();
});
/** Yeni yılın ve saklanan kaynağın karşılaştırılabilir hâli (kimliksiz). */
async function hal(side) {
  const { p, d } = side;
  const taksit = file => ["A", "B"].map(ad => read(file, "SELECT due_date AS vade, amount AS tutar FROM plan_items WHERE plan_id = ? ORDER BY due_date", d[ad].plan).map(row => `${row.vade}:${row.tutar}`));
  const arsiv = archiveFileOf(dataDirOf(side, side.company), YIL);
  return {
    acilis: acilislar(liveOf(side, side.company)), borc: (await p.oku(d.borc)).bakiye, A: await p.oku(d.A.C), B: await p.oku(d.B.C),
    yeni: taksit(liveOf(side, side.company)), arsiv: taksit(arsiv), kaynak: taksit(kaynakOf(side)), kilitler: [liveOf(side, side.company), arsiv, kaynakOf(side)].map(kilitOf),
  };
}

describe("2.5.4 — Bitir, düzeltme oturumunda geriye alınan Dönem Kilidi'ni geri koyar", { concurrency: false }, () => {
  let asil, elle;
  before(async () => {
    asil = await kur();
    elle = await kur();
  });
  const DUZELTME = {
    "(a) 10.12 kaydı 700 → 900": (side, o) => o.ok("düzelt", side.api.put(o.w(`accounts/${side.d.borc}/entries/${side.d.entry}`), { kind: "debt", amount: "900", date: GUN, note: "Aralık" })),
    "(b) 10.12 tarihli 300 iade": (side, o) => o.iade(side.d.A.C, side.d.A.f, GUN, 1),
  };
  for (const [ad, duzelt] of Object.entries(DUZELTME)) {
    it(`Y12 ${ad}: kilit geri konmadan Bitir = elle 31.12 konup Bitir`, async () => {
      for (const side of [asil, elle]) {
        const job = await oturumAc(side);
        assert.equal((await kilitle(side, job, GERI)).status, 200);
        await duzelt(side, islemler(side.api, side.company, url => oturum(url, side.company, job)));
        if (side === elle) assert.equal((await kilitle(side, job, K)).status, 200);
        const done = await bitir(side.api, job);
        assert.equal(done.state, "done", JSON.stringify((done.nedenler || []).map(row => row.metin)).slice(0, 1200));
        await side.p.mutabakat(ad);
      }
      const [a, b] = [await hal(asil), await hal(elle)];
      assert.deepEqual(a, b);
      assert.deepEqual(a.kilitler, [K, K, K], "yeni yıl, arşiv ve saklanan oturum kaynağı 31.12'de kilitli");
      assert.deepEqual([a.borc, a.A.bakiye, a.B.bakiye], [90000, ad.startsWith("(b)") ? 90000 : 120000, 90000]);
    });
  }
  it("Y13: kilide dokunulmamış oturumda bu adım oturum dosyasına hiç yazmaz (kilit izi ve dondurma koşusu eklenmez)", async () => {
    const iz = () => [read(kaynakOf(asil), "SELECT COUNT(*) AS n FROM audit_events WHERE type LIKE 'ledger.period.%'")[0].n, read(kaynakOf(asil), "SELECT no, state, through FROM ledger_snapshot_runs ORDER BY no")];
    const once = iz();
    assert.ok(once[0] >= 1, "ön koşul: kilit izi okunabiliyor");
    const job = await oturumAc(asil);
    assert.equal((await asil.api.get(oturum("/api/workspace/ledger/lock", asil.company, job))).data.lockedUntil, K, "oturum örneği açık");
    assert.equal((await bitir(asil.api, job)).state, "done");
    assert.deepEqual(iz(), once);
  });
  it("kilit konamazsa Bitir başlamaz: 409 + neden (dört alan), oturum açık kalır; engel kalkınca Bitir geçer", async () => {
    const job = await oturumAc(asil);
    assert.equal((await kilitle(asil, job, GERI)).status, 200);
    // Engel zorla kurulur (ders 20): oturum dosyasının kilit ayarı yazılamaz.
    const { DatabaseSync } = await import("node:sqlite");
    const sql = komut => {
      const db = new DatabaseSync(oturumDosyasi(asil));
      db.exec(komut);
      db.close();
    };
    sql("CREATE TRIGGER engel BEFORE UPDATE ON settings WHEN NEW.key = 'ledger.lockedUntil' BEGIN SELECT RAISE(ABORT, 'test engeli'); END");
    const red = await asil.api.post(`/api/admin/devir/yenile/${job.id}/bitir`, {});
    assert.equal(red.status, 409, JSON.stringify(red.data).slice(0, 300));
    assert.equal(red.data.ileti.baslik, "Dönem Kilidi Geri Konamadı");
    assert.match(red.data.ileti.neOldu, /Dönem Kilidi 31\.12\.2026 gününe geri konamadı/);
    assert.doesNotMatch(JSON.stringify(red.data), /test engeli/, "beklenmeyen hatanın ham iletisi yanıta yazılmaz");
    assert.deepEqual(iletiDenetimi(red.data.ileti), []);
    assert.equal((await asil.api.get(`/api/admin/devir/yenile/${job.id}`)).data.state, "oturum");
    sql("DROP TRIGGER engel");
    assert.equal((await bitir(asil.api, job)).state, "done");
    assert.equal(kilitOf(kaynakOf(asil)), K);
    const engelli = devirYenileIletisi("kilit-konamadi", { kilit: K, engel: "Önceki dönemin defter temizliği sürüyor." });
    assert.match(engelli.neOldu, /geri konamadı: Önceki dönemin defter temizliği sürüyor\.$/);
  });
});

describe("2.5.4 — bekleyen kilit isteği ve program kapanışı", { concurrency: false }, () => {
  const kanca = { fn: null };
  const CUMLE = "Düzeltme oturumu bitirildiği için Dönem Kilidi değiştirilmedi.";
  let side;
  before(async () => {
    side = await kur(kanca);
  });
  /** Kancanın verilen aşamasını tutar. Dönüş: { girdi (aşamaya ilk kez girildi), ikinci (ikinci kez girildi), birak }. */
  const tut = asama => {
    let birak, gir, gir2, kac = 0;
    const kapi = new Promise(resolve => (birak = resolve));
    const girdi = new Promise(resolve => (gir = resolve));
    const ikinci = new Promise(resolve => (gir2 = resolve));
    kanca.fn = phase => (phase === asama ? (((kac += 1) === 1 ? gir : gir2)(), kapi) : undefined);
    return { girdi, ikinci, birak: () => { kanca.fn = null; birak(); } };
  };
  const bekle = ms => new Promise(resolve => setTimeout(resolve, ms));

  it("Y15: kilidi geriye alan istek beklerken Bitir → Bitir kilidi geri koyar, istek 409 + cümle alır (500 yok)", async () => {
    const job = await oturumAc(side);
    const kapi = tut("trace");
    const istek = kilitle(side, job, GERI);
    await kapi.girdi;
    const son = bitir(side.api, job);
    await bekle(300);
    kapi.birak();
    const [yanit, done] = [await istek, await son];
    assert.deepEqual([yanit.status, yanit.error || yanit.data.error], [409, CUMLE]);
    assert.equal(done.state, "done", JSON.stringify(done.nedenler || []).slice(0, 600));
    assert.equal(kilitOf(kaynakOf(side)), K);
  });
  it("Y15: süren dondurmanın durmasını bekleyen istek 409; kilidi yazılmış öbür istek başarı alır", async () => {
    const job = await oturumAc(side);
    assert.equal((await kilitle(side, job, GERI)).status, 200);
    const kapi = tut("batch");
    const yazilan = kilitle(side, job, K);
    await kapi.girdi;
    const bekleyen = kilitle(side, job, "2026-12-15");
    await bekle(200);
    const son = bitir(side.api, job);
    await bekle(300);
    kapi.birak();
    const [a, b, done] = [await yazilan, await bekleyen, await son];
    assert.deepEqual([a.status, a.data.lockedUntil], [200, K]);
    assert.deepEqual([b.status, b.error || b.data.error], [409, CUMLE]);
    assert.equal(done.state, "done", JSON.stringify(done.nedenler || []).slice(0, 600));
    assert.equal(kilitOf(kaynakOf(side)), K);
  });
  // Sıra zorla kurulur (ders 20): bekleyen isteğin kilidi (15.12) yazılmış, kendi dondurması satır yazmışken Bitir gelir — Bitir o dondurmayı durdurunca istek, kilit geri konmadan yanıtlanıyordu (200 + 15.12).
  it("Y15b: isteğin kendi dondurması sürerken Bitir → yanıt kilidin kesinleşen gününe göre: 409, kilit 31.12", async () => {
    const job = await oturumAc(side);
    assert.equal((await kilitle(side, job, GERI)).status, 200);
    const kapi = tut("batch");
    const yazilan = kilitle(side, job, K);
    await kapi.girdi;
    const bekleyen = kilitle(side, job, "2026-12-15");
    await kapi.ikinci;
    const son = bitir(side.api, job);
    await bekle(300);
    kapi.birak();
    const [a, b, done] = [await yazilan, await bekleyen, await son];
    assert.deepEqual([a.status, a.data.lockedUntil], [200, K]);
    assert.deepEqual([b.status, b.error || b.data.error], [409, CUMLE]);
    assert.equal(done.state, "done", JSON.stringify(done.nedenler || []).slice(0, 600));
    assert.equal(kilitOf(kaynakOf(side)), K);
  });
  it("Y16: düzeltme oturumu açıkken program kapanır → oturum dosyası serbest", async () => {
    const job = await oturumAc(side);
    assert.equal((await side.api.get(oturum("/api/workspace/ledger/lock", side.company, job))).status, 200, "oturum örneği açık");
    const file = oturumDosyasi(side);
    const acikMi = () => existsSync("/proc/self/fd") && readdirSync("/proc/self/fd").some(fd => { try { return readlinkSync(`/proc/self/fd/${fd}`).startsWith(file); } catch { return false; } });
    if (process.platform === "linux") assert.equal(acikMi(), true, "ön koşul: dosya açık");
    await side.server.app.close();
    assert.equal(acikMi(), false, "dosya tutamağı bırakıldı");
    rmSync(file); // Windows'ta açık dosya silinemez
    assert.equal(existsSync(file), false);
  });
});
