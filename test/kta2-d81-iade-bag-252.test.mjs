// 2.5.2 KTA-2 (a) — d81: borç sırasının iade bağındaki S-KLDK-2 kilit dalı YALNIZ iade kilit VARKEN yazıldıysa uygulanır. Kararlar (AYNEN, görev metni):
//   S-K4B3-2 = B (KULLANICI 05.12.2026 07:14 UTC, AYNEN: "önerini uygula"): "kural yalnız iade kilit VARKEN yazıldıysa uygulansın (kilitsizken yazılan iade eskisi gibi kartı küçültür)".
//   S-KLDK-2 = A (KULLANICI 03.12.2026 03:57 UTC): "Dönem Kilidi'nden SONRA, kilitli dönemdeki bir faturaya BAĞLI İADE faturası kesilirse ... iade de kilitten sonra bağlanan tahsilat gibi
//     davransın": d79 (iade kilitten SONRA yazılmış) sonucu DEĞİŞMEZ — SKF2 0, gecikmiş 0, kart 600 / 600 / 0.
//   S-K4B2-3 = A (KULLANICI 05.12.2026 03:35 UTC): 2.5.1 verisinde sessiz para hareketi yok.
//   BAŞ MİMAR NETLEŞTİRMESİ (KTA-2 görev metni (a)): hedef 2.5.1'in gerçek davranışı (kilitsiz yazılmış iade, kilit SONRADAN — SKF2 300 açık, gecikmiş 300, kart 600 / 300 / 300); yazım anı ölçüsü
//     tek (satış iadesinde 4b-4 işareti; işaret yoksa kilit geçmişinden yazım anındaki kilit).
// Dünya (d81): cari S 01.09.2026 · SKF satış 01.12.2026 900 (3 adet) · KS Mevcut Borç kartı 02.12 600 (3 taksit, ilk vade 01.02.2027) · 10.12 bağsız tahsilat 300 · SKF2 satış 05.01.2027 300 ·
// 10.01.2027 SKF'ye bağlı 1 adet iade. Bakış 15.01.2027 (sahte saat AKAR — yazım anı ile kilit kaydının sırası ayırt edilsin; gün değişmez).
// Ders 59 — hangi yanlış kod bu testi geçerdi?
//   "dal yalnız GÜNCEL kilide bakar" (taban t252-kta2-taban) → 'kilitsiz yazıldı → kilit sonra' satırında SKF2 0 / gecikmiş 0 / kart ödenen 0 (kırmızı; doğrusu 300 / 300 / 300);
//   "kural hiç uygulanmaz" (dal kaldırılmış) → d79 satırında SKF2 300 (kırmızı; doğrusu 0);
//   "yazım anı yerine kilidin konduğu ANDAKİ hedef tarihine bakılır / öne çekilmiş kilit yazım anı sayılır" → 'kilit öne çekilir' satırında SKF2 0 (kırmızı; yazıldığı anda SKF kilitli değildi);
//   "kilit ileri taşınınca yazım anı yeniden ölçülür" → 'ileri taşındı' satırında SKF2 0 (kırmızı);
//   "kilit kaldırılsa da kural sürer" → 'kilitliyken yazıldı → kilit kaldırıldı' satırında SKF2 0 (kırmızı; doğrusu 300 — 4b-4 kart tarafı KS35-1 = A ile aynı);
//   BİRLEŞİK DÜZELTME TURU K — S-KTA2-1 = B (KULLANICI 10.12.2026 10:21 UTC, AYNEN: "önerini uygula"; karar metni: "2.5.1'in (ve öncesinin) yazdığı, yazım anı işareti OLMAYAN satış
//     iadesi 2.5.1'deki gibi kalır — güncellemede açık fatura / Gecikmiş Borç / kart kalanı DEĞİŞMEZ (KTA-2 örneğinde SKF2 açık 300, Gecikmiş 300, kart 600 / Kalan 300 / Ödenen 300); kilit
//     kuralı (S-KLDK-2 = A) yalnız 2.5.2'nin yazdığı (işaretli) iadeye"; BM-SORU-23): beklenti BİLEREK DEĞİŞTİ — '2.5.1 kilitliyken yazdı' satırı artık 2.5.1'in kendi sayısı
//     (ESKI_GIBI; önceden KURAL — KTA-2'nin A davranışı).
//   "işaretsiz satış iadesi de kilit geçmişinden okunur" (KTA-2 kodu = A) → '2.5.1 kilitliyken yazdı' satırlarında SKF2 0 / gecikmiş 0 / kart 600 / 600 / 0 (kırmızı; doğrusu ESKI_GIBI);
//   "işaret hiç okunmaz, her satış iadesi işaretsiz gibi (kural yok)" → d79 satırında SKF2 300 (kırmızı; doğrusu 0); "işaret hiç okunmaz, hep kilit geçmişi" → '2.5.1 kilitliyken yazdı'
//     satırlarında KURAL (kırmızı). Alıştan iade bu karara GİRMEZ (BM-KTA2-R (8)): işaretsiz alış iadesi kilit geçmişinden okunmaya devam eder (birim testi).
//   AYIRT EDİLEMEYEN: 4b-4 işareti ile kilit geçmişinden yazım anı tek açılışta aynı cevabı verir (işaret yazım anındaki kilitle yazılır) — "işaret okunmaz, hep geçmiş okunur" yalnız birim
//   testinde (returnBondGate) ayrılır. Alıştan iadede kartsız dünyada iki okuma aynı kapanış toplamlarını verir (Mevcut Borç kartı yalnız alacak yönünde) — alış kolu birim testinde.
// Lisans servisi yok (ders 30). Sayılar API yanıtından (ders 3).
import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { describe, it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { CURRENT, bootVersion, tagsAvailable } from "./guvenilirlik/surumler.mjs";
import * as queue from "../server/lib/obligation-queue.mjs";

const { lockAtOf } = queue;
const returnBondGate = (...args) => {
  assert.equal(typeof queue.returnBondGate, "function", "returnBondGate yok (yazım anı ölçüsü kodlanmamış)");
  return queue.returnBondGate(...args);
};

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const NOW = { time: "2027-01-15T10:00:00+03:00" };
const NOW2 = { time: "2027-01-15T11:00:00+03:00" }; // yeni sürümün açılışı eski verinin yazımından SONRA (yazım anı sırası gerçek kurulumdaki gibi)
const ESKI = "v2.5.1";
const ESKI_VAR = tagsAvailable([ESKI]);
const kurus = value => Math.round((Number(value) || 0) * 100);
const bekle = () => new Promise(resolve => setTimeout(resolve, 15));
const okOf = async (label, promise) => {
  const res = await promise;
  assert.ok(res.status >= 200 && res.status < 300, `${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
  return res.data;
};
const lockTo = async (api, day) => {
  await bekle();
  await okOf(`kilit ${day || "kaldır"}`, api.put("/api/admin/period-lock", { lockedUntil: day, force: true }));
  await bekle();
};
// Kurulum (iadeden önceki kısım) — preLock: iadeden ÖNCE konan kilit ('' yok).
async function kur(api, { preLock = "" } = {}) {
  const ids = {};
  ids.S = (await okOf("cari", api.post("/api/workspace/accounts", { name: "Sevgi Kilitsiz İade", type: "customer", registeredOn: "2026-09-01" }))).id;
  const skf = await okOf("SKF", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.S, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }));
  ids.SKF = skf.id;
  ids.line = skf.lines?.[0]?.id || (await okOf("SKF oku", api.get(`/api/workspace/invoices/${ids.SKF}`))).lines[0].id;
  const ks = await okOf("KS", api.post("/api/workspace/plans", { name: "Sevgi Kilitsiz İade", registeredOn: "2026-12-02", total: "600", accountId: ids.S, mode: "auto", count: "3", firstDue: "2027-02-01", coversBalance: true }));
  ids.KS = ks.id ?? ks.plan?.id;
  assert.ok(ids.KS, "KS kartı açıldı");
  await okOf("10.12 tahsilat", api.post(`/api/workspace/accounts/${ids.S}/entries`, { kind: "in", amount: "300", date: "2026-12-10", method: "cash", cashForce: true, similarOk: true, note: "bağsız" }));
  ids.SKF2 = (await okOf("SKF2", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.S, issueDate: "2027-01-05", lines: [{ name: "Hizmet", qty: 1, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }))).id;
  if (preLock) await lockTo(api, preLock);
  await bekle();
  ids.SI = (await okOf("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: ids.S, originalId: ids.SKF, issueDate: "2027-01-10", lines: [{ originLineId: ids.line, qty: 1 }], payment: {}, force: true }))).id;
  await bekle();
  return ids;
}
async function oku(api, ids) {
  const plan = await okOf("KS", api.get(`/api/workspace/plans/${ids.KS}`));
  const t = plan.totals || plan.plan?.totals || {};
  const acc = (await okOf("cari", api.get(`/api/workspace/accounts/${ids.S}`))).totals;
  const own = async id => {
    const inv = await okOf("fatura", api.get(`/api/workspace/invoices/${id}`));
    return kurus("ownOpen" in inv ? inv.ownOpen : inv.open);
  };
  return { kart: [kurus(t.total), kurus(t.remaining), kurus(t.paid)], skf: await own(ids.SKF), skf2: await own(ids.SKF2), gecikmis: kurus(acc.overdueDebt), bakiye: kurus(acc.balance) };
}
// Beklenenler (kuruş): 2.5.1'in gerçek davranışı (kilitsiz yazılmış iade) ve S-KLDK-2 = A (kilitli yazılmış iade, kilit hâlâ kapsıyor).
const ESKI_GIBI = { kart: [60000, 30000, 30000], skf: 30000, skf2: 30000, gecikmis: 30000, bakiye: 60000 };
// 2.5.8 (S-258-76 = A): kilit varken yazılan iade de kendi işinin kartından düşer; d79'un sayıları kilitsiz yazılanla aynıdır (önceden SKF2'yi kapatıyordu: kart 600 / 600 / 0, SKF2 0, gecikmiş 0).
const KURAL = ESKI_GIBI;

describe("KTA-2 (a) d81 — iade bağının kilit dalı yalnız kilit VARKEN yazılmış iadede (tek tablo)", () => {
  const cell = (name, beklenen, fn) => it(name, { timeout: 180_000 }, async t => {
    const ctx = await boot({ now: NOW });
    try {
      const out = await fn(ctx.api);
      t.diagnostic(`${name}: ${JSON.stringify(out)}`);
      assert.deepEqual(out, beklenen, JSON.stringify(out));
    } finally {
      await ctx.server.close();
    }
  });
  cell("d81 — kilitsiz yazıldı, kilit SONRA 31.12: 2.5.1 gibi (SKF2 300 açık, gecikmiş 300, kart 600 / 300 / 300)", ESKI_GIBI, async api => {
    const ids = await kur(api);
    await lockTo(api, "2026-12-31");
    return oku(api, ids);
  });
  cell("kilitsiz yazıldı, kilit hiç yok (kontrol — d81 kilitsiz eşi)", ESKI_GIBI, async api => oku(api, await kur(api)));
  cell("kilitsiz yazıldı, kilit 31.12 sonra ve İLERİ 07.01'e taşındı: kural yine yok", ESKI_GIBI, async api => {
    const ids = await kur(api);
    await lockTo(api, "2026-12-31");
    await lockTo(api, "2027-01-07");
    return oku(api, ids);
  });
  cell("kilitsiz yazıldı, kilit 31.12 sonra konup KALDIRILDI: kural yok", ESKI_GIBI, async api => {
    const ids = await kur(api);
    await lockTo(api, "2026-12-31");
    await lockTo(api, "");
    return oku(api, ids);
  });
  cell("kilit öne çekilir — yazılırken kilit 30.11 (SKF 01.12 kilitli DEĞİL), sonra 31.12: kural yok (yazım anı ölçüsü)", ESKI_GIBI, async api => {
    const ids = await kur(api, { preLock: "2026-11-30" });
    await lockTo(api, "2026-12-31");
    return oku(api, ids);
  });
  cell("d79 — kilit 31.12 VARKEN yazıldı: S-258-76 = A (SKF2 300 açık, gecikmiş 300, kart 600 / 300 / 300)", KURAL, async api => oku(api, await kur(api, { preLock: "2026-12-31" })));
  cell("kilitliyken yazıldı, kilit İLERİ 07.01'e taşındı: aynı", KURAL, async api => {
    const ids = await kur(api, { preLock: "2026-12-31" });
    await lockTo(api, "2027-01-07");
    return oku(api, ids);
  });
  cell("DEĞİŞMEZ — kilitliyken yazıldı, kilit GERİ 30.11'e çekildi (SKF artık kilitli değil): kural düşer", ESKI_GIBI, async api => {
    const ids = await kur(api, { preLock: "2026-12-31" });
    await lockTo(api, "2026-11-30");
    return oku(api, ids);
  });
  cell("DEĞİŞMEZ — kilitliyken yazıldı, kilit KALDIRILDI: kural düşer (4b-4 kart tarafı KS35-1 = A ile aynı)", ESKI_GIBI, async api => {
    const ids = await kur(api, { preLock: "2026-12-31" });
    await lockTo(api, "");
    return oku(api, ids);
  });
});

// Mutasyon 'a-satis-alis' (girdinin SQL'i işareti satış iadesinden okumaz) yukarıdaki tabloyu GEÇİYORDU — işaretsizde kilit geçmişi aynı cevabı verir (AYIRT EDİLEMEYEN). Bu yüzden
// işaretin kuyruk girdisine GELDİĞİ ayrıca okunur: 4b-4'ün yazdığı işaret (kilitliyken true, kilitsizken false) girdide lockMark 1 / 0; işaretsiz belgede alan null.
describe("KTA-2 (a) — kuyruk girdisi iadenin yazım anı işaretini taşır (lockMark)", () => {
  const girdi = async (preLock, beklenen) => {
    const ctx = await boot({ now: NOW });
    try {
      const ids = await kur(ctx.api, { preLock });
      const { createObligationInput } = await import("../server/lib/obligation-input.mjs");
      const input = createObligationInput({ store: ctx.store }).accountInput(ids.S, "2027-01-15");
      const mark = id => input.invoices.find(item => item.id === id)?.lockMark;
      assert.equal(mark(ids.SI), beklenen, `iade lockMark ${mark(ids.SI)}`);
      assert.equal(mark(ids.SKF), null, "satış faturasında işaret alanı boş");
    } finally {
      await ctx.server.close();
    }
  };
  it("kilit 31.12 VARKEN yazılmış satış iadesi → lockMark 1", { timeout: 180_000 }, () => girdi("2026-12-31", 1));
  it("kilitsizken yazılmış satış iadesi → lockMark 0", { timeout: 180_000 }, () => girdi("", 0));
});

describe("KTA-2 (a) — yazım anı ölçüsü (returnBondGate): işaret önce; işaretsiz alış iadesinde kilit geçmişi, işaretsiz satış iadesinde kural yok (S-KTA2-1 = B)", () => {
  const history = lockAtOf([{ at: "2027-01-12T08:00:00.000Z", value: "2026-12-31" }]);
  it("işaret true → kural (bugünkü dal); işaret false → kural yok", () => {
    assert.deepEqual(returnBondGate({ kind: "sale_return", lockMark: 1, issuedAt: "2027-01-10T08:00:00.000Z" }, "", history), {});
    assert.deepEqual(returnBondGate({ kind: "sale_return", lockMark: 0, issuedAt: "2027-01-13T08:00:00.000Z" }, "", history), { lockable: false });
  });
  it("işaretsiz (alıştan iade / 2.5.1 iadesi): yazım anındaki kilit — kilitten ÖNCE yazılmış '' , SONRA yazılmış 31.12", () => {
    assert.deepEqual(returnBondGate({ kind: "purchase_return", lockMark: null, issuedAt: "2027-01-10T08:00:00.000Z" }, "", history), { writeLock: "" });
    assert.deepEqual(returnBondGate({ kind: "purchase_return", lockMark: null, issuedAt: "2027-01-13T08:00:00.000Z" }, "", history), { writeLock: "2026-12-31" });
    assert.deepEqual(returnBondGate({ kind: "purchase_return", issuedAt: "" }, "2027-01-13T08:00:00.000Z", history), { writeLock: "2026-12-31" }, "işaretsiz alış iadesi: an yoksa satırın kaydı");
  });
  it("S-KTA2-1 = B: işaretsiz SATIŞ iadesi (2.5.1 ve öncesinin yazdığı) kilit geçmişinden 'kilit varken yazıldı' diye okunmaz — kural yok (2.5.1'deki gibi)", () => {
    assert.deepEqual(returnBondGate({ kind: "sale_return", lockMark: null, issuedAt: "2027-01-13T08:00:00.000Z" }, "", history), { lockable: false }, "kilitten SONRA yazılmış işaretsiz satış iadesi");
    assert.deepEqual(returnBondGate({ kind: "sale_return", issuedAt: "" }, "2027-01-13T08:00:00.000Z", history), { lockable: false }, "an yoksa da");
    assert.deepEqual(returnBondGate({ kind: "sale_return", lockMark: 1, issuedAt: "2027-01-10T08:00:00.000Z" }, "", lockAtOf([])), {}, "işaretli satış iadesi geçmiş boş olsa da kural (d79 değişmez)");
  });
});

// 2.5.1'in GERÇEK koduyla yazılmış (işaretsiz) iade. Fark testi: veri v2.5.1'de kurulur; aynı okuma bir kopyada 2.5.1'in kendi koduyla, öbüründe bu sürümle (göç zinciri koşar).
describe("KTA-2 (a) + S-KTA2-1 = B — 2.5.1'in yazdığı iade (işaretsiz): kilitsiz ve kilitliyken yazılmışta eski ↔ yeni AYNI", { skip: ESKI_VAR ? false : `${ESKI} etiketi yok` }, () => {
  const fark = async ({ preLock = "", lockOld = "", lockNew = "" }) => {
    const root = mkdtempSync(path.join(tmpdir(), "kta2-d81-251-"));
    const dirs = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups") };
    const copy = { dataDir: path.join(root, "data2"), backupDir: path.join(root, "backups2") };
    try {
      let ids;
      const old = await bootVersion(ESKI, { ...dirs, now: NOW, integrityScan: false });
      try {
        const api = await old.login();
        ids = await kur(api, { preLock });
        if (lockOld) await lockTo(api, lockOld);
      } finally {
        await old.close();
      }
      cpSync(dirs.dataDir, copy.dataDir, { recursive: true });
      mkdirSync(copy.backupDir, { recursive: true });
      const run = async (version, where) => {
        const server = await bootVersion(version, { ...where, now: NOW2, integrityScan: false });
        try {
          const api = await server.login();
          if (lockNew) await lockTo(api, lockNew);
          return await oku(api, ids);
        } finally {
          await server.close();
        }
      };
      return { eski: await run(ESKI, copy), yeni: await run(CURRENT, dirs) };
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  };
  it("2.5.1'de kilitsiz yazıldı, kilit 2.5.1'de SONRA: eski ↔ yeni AYNI (SKF2 300, gecikmiş 300, kart 600 / 300 / 300)", { timeout: 300_000 }, async t => {
    const { eski, yeni } = await fark({ lockOld: "2026-12-31" });
    t.diagnostic(`eski ${JSON.stringify(eski)} · yeni ${JSON.stringify(yeni)}`);
    assert.deepEqual(eski, ESKI_GIBI, `2.5.1: ${JSON.stringify(eski)}`);
    assert.deepEqual(yeni, eski, JSON.stringify({ eski, yeni }));
  });
  it("2.5.1'de kilitsiz yazıldı, kilit 2.5.2'de SONRA: eski ↔ yeni AYNI", { timeout: 300_000 }, async t => {
    const { eski, yeni } = await fark({ lockNew: "2026-12-31" });
    t.diagnostic(`eski ${JSON.stringify(eski)} · yeni ${JSON.stringify(yeni)}`);
    assert.deepEqual(yeni, eski, JSON.stringify({ eski, yeni }));
  });
  it("S-KTA2-1 = B — 2.5.1'de kilitliyken yazıldı (kilit 31.12, iade 10.01): eski ↔ yeni AYNI, 2.5.1 sonucu (SKF2 300 açık, gecikmiş 300, kart 600 / 300 / 300)", { timeout: 300_000 }, async t => {
    const { eski, yeni } = await fark({ preLock: "2026-12-31" });
    t.diagnostic(`eski ${JSON.stringify(eski)} · yeni ${JSON.stringify(yeni)}`);
    assert.deepEqual(eski, ESKI_GIBI, `2.5.1'in kendi sayısı (karar metnindeki örnek): ${JSON.stringify(eski)}`);
    assert.deepEqual(yeni, eski, JSON.stringify({ eski, yeni }));
  });
  it("S-KTA2-1 = B — 2.5.1'de kilitliyken yazıldı, kilit İLERİ 07.01'e taşındı: eski ↔ yeni AYNI (kilit geçmişi okunmaz)", { timeout: 300_000 }, async t => {
    const { eski, yeni } = await fark({ preLock: "2026-12-31", lockNew: "2027-01-07" });
    t.diagnostic(`eski ${JSON.stringify(eski)} · yeni ${JSON.stringify(yeni)}`);
    assert.deepEqual(eski, ESKI_GIBI, `2.5.1: ${JSON.stringify(eski)}`);
    assert.deepEqual(yeni, eski, JSON.stringify({ eski, yeni }));
  });
});
