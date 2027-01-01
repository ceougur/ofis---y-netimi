// 2.5.8 (S-258-39 = A) hazir-rapor: Defter Mutabakatı, Hesap Planı Mizanı ve Alacak Yaşlandırma ikinci açılışta hazır gelir; arada bir şey değiştiyse yeniden hesaplanır.
// "Hazır" süreyle değil HESAP SAYISIYLA ölçülür (raporun kendi kaynağı kaç kez okundu). Her yeni yanıt BAŞTAN HESAPLA bayt bayt aynıdır: baştan hesap, sayaçlar kapatılarak (anahtar yok → saklama yok)
// aynı uçtan alınır.
// DERS 59 — "hangi yanlış kod geçerdi?": yalnız cari hareketine bakan sayaç → banka, stok, çek, mahsup ve kilit hücreleri · yalnız bu bağlantının sayacı → "başka bağlantı" · yalnız data_version → bütün API
//   yazımları · anahtarda gün yok → gün dönümü, kilit yok → kilit hücresi · süzgeç yok → iki dönem · yetkisi dar olanın maskeli yanıtını saklayan → iki yetki · anahtarı hesaptan sonra alan → "hesap sürerken yazma" ·
//   işlem içindeki sonucu saklayan → "geri alınan işlem" · sonucu paylaşıp değiştiren → dosyalardan sonra ekran aynı mı · sınırsız saklayan → dokuz dönem.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync, StatementSync } from "node:sqlite";
import { after, before, describe, it } from "node:test";
import { setFlagsFromString } from "node:v8";
import { runInNewContext } from "node:vm";
import { apiOf, boot, must } from "./banka-210-ortak.mjs";
import { acceptanceBase } from "./banka-220-pos-ortak.mjs";
import { devret } from "./fixtures/ikiz-255-ortak.mjs";
import { acik, islemler, saat } from "./fixtures/para-254-ortak.mjs";
import { lockAndWait } from "./fixtures/donma-bekle.mjs";
import { ADMIN_PASSWORD, createUser, removeTestDir } from "./helpers.mjs";

const W = "/api/workspace";
const ROOT = "sirket-001";
const MIZAN = "hesap-mizani";
const MUTABAKAT = "defter-mutabakati";
const YASLANDIRMA = "alacak-yaslandirma";
const gunEkle = (gun, n) => new Date(Date.parse(`${gun}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const klasor = () => {
  const root = mkdtempSync(path.join(tmpdir(), "hr258-"));
  const ayar = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups") };
  mkdirSync(ayar.dataDir);
  return { root, ayar };
};

/** Bir sunucunun üç raporu: hesap sayısı (raporun kendi kaynağının okunması), ham yanıt, baştan hesap. */
function olcer(side) {
  const ctx = side.app.context;
  const sayi = { [MIZAN]: 0, [MUTABAKAT]: 0, [YASLANDIRMA]: 0 };
  const kanca = { hesapta: null };
  const say = (servis, ad, is) => {
    const asil = servis[ad];
    servis[ad] = (...args) => {
      is(...args);
      return asil.apply(servis, args);
    };
  };
  say(ctx.ledger, "check", secenek => { if (secenek?.book) sayi[MIZAN] += 1; if (secenek?.book) kanca.hesapta?.(); });
  say(ctx.integrity, "run", () => { sayi[MUTABAKAT] += 1; kanca.hesapta?.(); });
  say(ctx.plans, "openItems", () => { sayi[YASLANDIRMA] += 1; kanca.hesapta?.(); });
  const adres = (id, q = "") => `${W}/report-center/${id}${q ? `?${q}` : ""}`;
  const ham = async (client, id, q = "") => {
    const res = await client.raw("GET", adres(id, q));
    assert.equal(res.status, 200, `${id}: ${res.status} ${res.buffer.toString().slice(0, 300)}`);
    return res.buffer.toString("utf8");
  };
  /** Yanıt ve kaç kez hesaplandığı. */
  const ac = async (id, q = "", client = side.api.client) => {
    const once = sayi[id];
    const metin = await ham(client, id, q);
    return { metin, hesap: sayi[id] - once };
  };
  const bastan = async (id, q = "", client = side.api.client) => {
    const asil = side.store.changeCounters;
    side.store.changeCounters = undefined;
    try {
      return await ham(client, id, q);
    } finally {
      side.store.changeCounters = asil;
    }
  };
  return { ac, bastan, kanca };
}

/** İş boyunca açık bütün dosyaların değişiklik sayaçları aynı sayıyı verir: dosyaları ayıran yalnız saklama yerinin kendisidir. */
async function esitSayaclarla(is) {
  const asil = StatementSync.prototype.get;
  StatementSync.prototype.get = function (...args) {
    if (this.sourceSQL === "SELECT total_changes() AS n") return { n: 7 };
    return this.sourceSQL === "PRAGMA data_version" ? { data_version: 7 } : asil.apply(this, args);
  };
  try {
    return await is();
  } finally {
    StatementSync.prototype.get = asil;
  }
}

/** Değişiklikten sonra: ilk açılış yeniden hesaplar ve baştan hesapla bayt bayt aynıdır; ikinci açılış hesaplamaz ve aynı baytları verir. */
async function yeni(o, sorgular, ad) {
  const out = {};
  for (const [id, q] of Object.entries(sorgular)) {
    const ilk = await o.ac(id, q);
    const ikinci = await o.ac(id, q);
    assert.deepEqual([ilk.hesap, ikinci.hesap], [1, 0], `${ad} · ${id}: ilk açılış hesaplar, ikincisi hazır`);
    assert.equal(ilk.metin, await o.bastan(id, q), `${ad} · ${id}: baştan hesapla bayt bayt aynı`);
    assert.equal(ikinci.metin, ilk.metin, `${ad} · ${id}: ikinci yanıt aynı baytlar`);
    out[id] = ilk.metin;
  }
  return out;
}

for (const bugun of ["2026-12-31", "2027-01-02"]) {
  describe(`bugün ${bugun} — her yazma türünden sonra üç rapor`, () => {
    const gun = n => gunEkle(bugun, n);
    const sorgular = { [MIZAN]: "from=2026-01-01&to=2027-12-31", [MUTABAKAT]: "", [YASLANDIRMA]: "" };
    const now = saat(bugun);
    let side, p, o, base, musteri, ted, root, onceki, kalan;
    const zar = {};
    before(async () => {
      const k = klasor();
      root = k.root;
      side = await boot({ now: now.now, ...k.ayar });
      p = islemler(side.api, ROOT);
      base = await acceptanceBase({ api: side.api });
      musteri = await p.cari("Ayşe Demir");
      ted = await p.cari("Tedarikçi", "supplier");
      await p.kart(musteri, gun(-60), 300, 3, gun(-40));
      o = olcer(side);
    });
    after(async () => {
      await side.server.close();
      removeTestDir(root);
    });
    // [ad, iş, değişmesi gereken raporlar]: satırı sayıya dokunan yazım yanıtı da değiştirir (sayaç boşuna artmıyor).
    const YAZMALAR = [
      ["cari (Borç Yaz)", async () => { zar.borc = (await p.kayit(musteri, "debt", 250, gun(-20))).entryId; }, [MIZAN, MUTABAKAT, YASLANDIRMA]],
      ["fatura", async () => { await p.fatura(musteri, gun(-15), 1, acik, { fiyat: 410, vade: gun(-5) }); }, [MIZAN, MUTABAKAT, YASLANDIRMA]],
      ["banka (fiş)", () => must("banka", side.api.post(`${W}/bank/vouchers`, { type: "other_out", accountId: base.acc.ziraat.id, amount: "40", date: gun(-4), description: "Aidat", similarOk: true })), [MIZAN, MUTABAKAT]],
      ["çek", () => p.ok("çek", side.api.post(`${W}/cheques`, { direction: "in", instrument: "cheque", amount: "90", issueDate: gun(-3), dueDate: gun(30), drawer: "X", serialNo: "C-1", accountId: musteri })), [MIZAN, MUTABAKAT, YASLANDIRMA]],
      ["stok", () => must("stok", side.api.post(`${W}/stock`, { name: "Açılışlı Mal", unit: "Adet", unitPrice: "10", openingQty: "3", openingDate: gun(-2) })), [MIZAN]],
      ["muhasebe fişi", () => {
        const user = side.store.get("SELECT id, username, display_name, role FROM users LIMIT 1");
        side.app.ledger.vouchers.post(user, { type: "rule-diff-correction", date: gun(-1), description: "Düzeltme", source: "Kural Farkı Düzeltme", requestKey: "hr258-fis-00000000001", lines: [{ account: "602", debit: 5000 }, { account: "602", sub: "602.90", credit: 5000 }] });
      }, [MUTABAKAT]],
      ["KDV'li alış ve KDV mahsubu", async () => {
        const ay = gun(-45).slice(0, 7);
        await p.ok("alış", side.api.post(`${W}/invoices`, { kind: "purchase", accountId: ted, issueDate: `${ay}-10`, number: "KA-1", lines: [{ name: "Hizmet", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], ...acik }, force: true }));
        zar.onceMahsup = await o.ac(MIZAN, sorgular[MIZAN]);
        zar.mahsup = (await must("KDV mahsubu", side.api.post(`${W}/tax/vat-offset`, { month: ay }))).offset.id;
      }, [MIZAN]],
      ["geri alma (KDV mahsubu)", () => must("geri al", side.api.post(`${W}/tax/vat-offset/${zar.mahsup}/reverse`, {})), [MIZAN]],
      ["silme", () => p.ok("sil", side.api.del(`${W}/accounts/${musteri}/entries/${zar.borc}`)), [MIZAN, MUTABAKAT, YASLANDIRMA]],
      ["geri yükleme (Silinenler)", async () => {
        const silinen = (await must("Silinenler", side.api.get("/api/admin/trash")))[0];
        await must("geri yükle", side.api.post("/api/admin/trash/restore", { id: silinen.id }));
      }, [MIZAN, MUTABAKAT, YASLANDIRMA]],
      ["başka bilgisayar (ikinci oturum)", async () => {
        const muh = apiOf(await createUser(side.server, side.api.client, { username: "muh", role: "muhasebe" }));
        await o.ac(MIZAN, sorgular[MIZAN]);
        await must("tahsilat", muh.post(`${W}/accounts/${musteri}/entries`, { kind: "in", amount: "33", date: gun(-1), note: "", method: "cash", similarOk: true }));
      }, [MIZAN, MUTABAKAT, YASLANDIRMA]],
      ["başka bağlantı (dosyayı açan ikinci program)", () => {
        const db = new DatabaseSync(side.app.config.dbPath);
        try {
          db.prepare("UPDATE accounts SET name = 'Ayşe Demir Yeni' WHERE id = ?").run(musteri);
        } finally {
          db.close();
        }
      }, [YASLANDIRMA]],
      ["dönem kilidi", () => lockAndWait(side.api.client, gun(-50)), []],
    ];
    it("ilk açılış", async () => { kalan = await yeni(o, sorgular, "ilk açılış"); });
    for (const [ad, is, degisen] of YAZMALAR) {
      it(ad, async () => {
        onceki = kalan;
        await is();
        kalan = await yeni(o, sorgular, ad);
        for (const id of degisen) assert.notEqual(kalan[id], onceki?.[id], `${ad}: ${id} yanıtı değişmeliydi`);
      });
    }
    it("gün dönümü: yazma yok, yalnız ertesi gün", async () => {
      for (const [id, q] of Object.entries(sorgular)) assert.equal((await o.ac(id, q)).hesap, 0, `${id}: ön koşul, hazır`);
      now.gun(gun(1));
      onceki = kalan;
      kalan = await yeni(o, sorgular, "gün dönümü");
      assert.notEqual(kalan[YASLANDIRMA], onceki[YASLANDIRMA], "gecikme günü arttı");
    });
  });
}

describe("süzgeç, yetki, dosyalar, sınır", () => {
  const DONEM = ["from=2026-01-01&to=2026-12-31", "from=2026-11-01&to=2026-11-30", "from=2026-01-01&to=2026-10-31"]; // sonuncu: başı ilkiyle aynı, sonu ayrı
  let side, p, o, musteri, dar, yetkisiz;
  before(async () => {
    side = await boot({ now: { time: "2026-12-26T12:00:00+03:00", fixed: true } });
    p = islemler(side.api, ROOT);
    const { ziraat } = (await acceptanceBase({ api: side.api })).acc;
    await p.kayit(await p.cari(`${ziraat.bankName} · ${ziraat.name}`), "debt", 70, "2026-10-20"); // adı banka hesabının adı: yetkisizde raporun her metninde koda döner
    musteri = await p.cari("Ayşe Demir");
    await p.kayit(musteri, "debt", 250, "2026-10-20");
    await p.kayit(musteri, "in", 50, "2026-11-20");
    const rol = await must("rol", side.api.post("/api/admin/roles", { name: "Yalnız Finans", permissions: ["overview.view"] }));
    dar = await createUser(side.server, side.api.client, { username: "dar", role: (rol.role || rol).id });
    const bankaci = await must("rol 2", side.api.post("/api/admin/roles", { name: "Yalnız Banka", permissions: ["bank.view", "bank.reports"] }));
    yetkisiz = await createUser(side.server, side.api.client, { username: "ban", role: (bankaci.role || bankaci).id }); // rapor penceresi açık, bu üç rapor kapalı
    o = olcer(side);
  });
  after(() => side.server.close());
  const yenile = () => p.kayit(musteri, "debt", 1, "2026-12-01"); // hazır sonuç eskisin

  it("iki süzgeç: dönemler birbirinin sonucunu almaz; ikisi de hazır kalır", async () => {
    const ilkler = [];
    for (const q of DONEM) ilkler.push(await o.ac(MIZAN, q));
    assert.deepEqual(ilkler.map(x => x.hesap), [1, 1, 1]);
    assert.equal(new Set(ilkler.map(x => x.metin)).size, 3);
    for (const [i, q] of DONEM.entries()) {
      const ilk = ilkler[i];
      const tekrar = await o.ac(MIZAN, q);
      assert.deepEqual([tekrar.hesap, tekrar.metin], [0, ilk.metin], q);
      assert.equal(ilk.metin, await o.bastan(MIZAN, q), q);
    }
  });
  it("iki yetki: banka adı yetkisize gitmez, yetkiliden eksilmez (iki sırada da); yetkisiz rol hazır sonucu da alamaz", async () => {
    for (const sira of [[side.api.client, dar], [dar, side.api.client]]) {
      await yenile();
      const ilk = await o.ac(YASLANDIRMA, "", sira[0]);
      const ikinci = await o.ac(YASLANDIRMA, "", sira[1]);
      assert.equal(ilk.hesap, 1);
      const [yonetici, maskeli] = sira[0] === dar ? [ikinci, ilk] : [ilk, ikinci];
      assert.match(yonetici.metin, /Ziraat/);
      assert.doesNotMatch(maskeli.metin, /Ziraat/);
      assert.equal(yonetici.metin, await o.bastan(YASLANDIRMA));
      assert.equal(maskeli.metin, await o.bastan(YASLANDIRMA, "", dar));
      assert.equal((await o.ac(YASLANDIRMA, "", sira[0])).metin, ilk.metin);
    }
    for (const id of [MIZAN, MUTABAKAT, YASLANDIRMA]) {
      await o.ac(id);
      assert.equal((await yetkisiz.raw("GET", `${W}/report-center/${id}`)).status, 403, id);
    }
  });
  it("ekran, PDF ve Excel tek hesaptan; dosyalardan sonra ekranın yanıtı bozulmaz", async () => {
    for (const id of [MIZAN, MUTABAKAT, YASLANDIRMA]) for (const tur of ["pdf", "xlsx"]) {
      await yenile();
      const ekran = await o.ac(id);
      const once = (await o.ac(id)).hesap;
      let hesap = 0;
      o.kanca.hesapta = () => { hesap += 1; };
      try {
        const dosya = await side.api.raw("GET", `${W}/report-center/${id}/${tur}`);
        assert.equal(dosya.status, 200, `${id} ${tur}`);
      } finally {
        o.kanca.hesapta = null;
      }
      assert.deepEqual([once, hesap], [0, 0], `${id} ${tur}: ekranın hazır sonucundan`);
      assert.equal((await o.ac(id)).metin, ekran.metin, `${id}: ${tur} sonrası ekran`);
    }
  });
  it("saklanan sonuç değiştirilemez; en çok 8 sonuç saklanır, en eskisi düşer", async () => {
    await yenile();
    const servis = side.app.context.financialStatements;
    let verilen = null;
    const asil = servis.compute;
    servis.compute = async (...args) => (verilen = await asil(...args));
    try {
      await o.ac(YASLANDIRMA);
    } finally {
      servis.compute = asil;
    }
    for (const is of [() => verilen.rows.push([]), () => { verilen.rows[0][0] = "x"; }, () => verilen.rows.splice(0, 1), () => { verilen.summary[0][1] = "0"; }, () => { verilen.subtitle = ""; }]) assert.throws(is, TypeError);
    const aylar = Array.from({ length: 9 }, (_, i) => `from=2026-0${i + 1}-01&to=2026-0${i + 1}-28`);
    for (const q of aylar) assert.equal((await o.ac(MIZAN, q)).hesap, 1, q);
    for (const q of aylar.slice(1)) assert.equal((await o.ac(MIZAN, q)).hesap, 0, q);
    assert.equal((await o.ac(MIZAN, aylar[0])).hesap, 1, "dokuzuncu, ilkini düşürdü");
  });
  it("veri değişip yeni sonuç saklanınca eski sonuç bellekten çıkar", async () => {
    setFlagsFromString("--expose_gc");
    const topla = runInNewContext("gc");
    const servis = side.app.context.financialStatements;
    const asil = servis.compute;
    const eski = [];
    servis.compute = async (...args) => {
      const data = await asil(...args);
      eski.push(new WeakRef(data));
      return data;
    };
    try {
      await yenile();
      for (const id of [YASLANDIRMA, MUTABAKAT]) await o.ac(id);
    } finally {
      servis.compute = asil;
    }
    const kalan = async () => {
      await new Promise(resolve => { setTimeout(resolve, 20); });
      topla();
      return eski.filter(ref => ref.deref()).length;
    };
    assert.equal(await kalan(), 2, "veri değişmeden ikisi de hazır");
    await yenile();
    await o.ac(MIZAN);
    assert.equal(await kalan(), 0);
  });
  it("hesap sürerken yazma (bu bağlantı, başka bağlantı): o sonuç saklanmaz, sonraki açılış yeni rakamla", async () => {
    for (const [ad, yaz] of [
      ["bu bağlantı", n => side.store.run("UPDATE accounts SET name = ? WHERE id = ?", `Ad ${n}`, musteri)],
      ["başka bağlantı", n => {
        const db = new DatabaseSync(side.app.config.dbPath);
        db.prepare("UPDATE accounts SET name = ? WHERE id = ?").run(`Ad ${n}`, musteri);
        db.close();
      }],
    ]) for (const id of [MIZAN, MUTABAKAT, YASLANDIRMA]) {
      await yenile();
      let bir = true;
      o.kanca.hesapta = () => { if (bir) yaz(`${ad} ${id}`); bir = false; };
      try {
        assert.equal((await o.ac(id)).hesap, 1);
      } finally {
        o.kanca.hesapta = null;
      }
      const sonra = await o.ac(id);
      assert.equal(sonra.hesap, 1, `${ad} · ${id}: araya yazım giren sonuç saklanmadı`);
      assert.equal(sonra.metin, await o.bastan(id), `${ad} · ${id}`);
    }
  });
  it("gece yarısı hesabın arasına girerse eski yılın adıyla yeni yılın rakamı saklanmaz", async () => {
    const servis = side.app.context.financialStatements;
    const asil = servis.compute;
    servis.compute = (...args) => { side.server.clock.set("2027-01-01T12:00:00+03:00"); return asil(...args); };
    let arada = null;
    try {
      arada = await o.ac(MIZAN); // Bu Yıl: 2026 iken istendi, hesap 2027'de sürdü
    } finally {
      servis.compute = asil;
    }
    const acik = await o.ac(MIZAN, DONEM[0]);
    side.server.clock.set("2026-12-26T12:00:00+03:00");
    assert.match(arada.metin, /01\.01\.2026 – 31\.12\.2026/);
    assert.match(acik.metin, /01\.01\.2026 – 31\.12\.2026/);
    assert.equal(acik.metin, await o.bastan(MIZAN, DONEM[0]));
  });
  it("kilit sayaçtan ayrıca da anahtardadır", async () => {
    await esitSayaclarla(async () => {
      for (const id of [MIZAN, MUTABAKAT, YASLANDIRMA]) assert.deepEqual([(await o.ac(id)).hesap, (await o.ac(id)).hesap], [1, 0], id);
      await must("kilit", side.api.put("/api/admin/period-lock", { lockedUntil: "2026-01-31", force: true }));
      for (const id of [MIZAN, MUTABAKAT, YASLANDIRMA]) assert.equal((await o.ac(id)).hesap, 1, id);
    });
  });
  it("geri alınan işlem: işlemin içinde okunan rakam saklanmaz", async () => {
    const { compute } = side.app.context.financialStatements;
    const ad = () => side.store.get("SELECT name FROM accounts WHERE id = ?", musteri).name;
    const is = () => ({ rows: [[ad()]] });
    const gercek = ad();
    let icerde = null;
    assert.throws(() => side.store.tx(() => {
      side.store.run("UPDATE accounts SET name = 'Yarım Kalan' WHERE id = ?", musteri);
      icerde = compute({ kind: "report", id: "deneme" }, is);
      throw new Error("vazgeç");
    }), /vazgeç/);
    assert.deepEqual((await icerde).rows, [["Yarım Kalan"]], "işlemin içi kendi yazımını görür");
    assert.deepEqual((await compute({ kind: "report", id: "deneme" }, is)).rows, [[gercek]], "geri alındıktan sonra gerçek ad");
  });
});

describe("iki şirket, yedekten geri yükleme, devir", () => {
  let side, p, root, iki, ayar;
  const now = saat("2026-11-03");
  const oku = async (sirket = "", arsiv = "") => {
    const out = [];
    for (const id of [MIZAN, MUTABAKAT, YASLANDIRMA]) {
      const res = await side.api.raw("GET", `${W}/report-center/${id}?${new URLSearchParams({ ...(sirket ? { hofCompany: sirket } : {}), ...(arsiv ? { hofArchive: arsiv } : {}) })}`);
      assert.equal(res.status, 200, `${id} ${sirket}`);
      out.push(res.buffer.toString("utf8"));
    }
    return out;
  };
  const farkli = (a, b, ad) => a.forEach((metin, i) => assert.notEqual(metin, b[i], `${ad}: ${i}`));
  before(async () => {
    ({ root, ayar } = klasor());
    side = await boot({ now: now.now, ...ayar });
    p = islemler(side.api, ROOT);
    await p.kayit(await p.cari("Birinci"), "debt", 100, "2026-10-20");
    iki = (await must("002", side.api.post("/api/companies", { name: "İkinci Şirket", select: false }))).company;
  });
  after(async () => {
    await side.server.close();
    removeTestDir(root);
  });

  it("iki şirket: birinin hazır sonucu öbürüne gitmez, birindeki yazma öbürünün sonucunu değiştirmez", async () => {
    const q = islemler(side.api, iki.id);
    await q.kayit(await q.cari("İkinci"), "debt", 222, "2026-10-21");
    const [bir, ikinci] = [await oku(), await oku(iki.id)];
    farkli(bir, ikinci, "iki şirket");
    assert.deepEqual(await esitSayaclarla(async () => [await oku(), await oku(iki.id)]), [bir, ikinci], "sayaçları eşit iki dosya");
    assert.deepEqual([await oku(), await oku(iki.id)], [bir, ikinci]);
    await q.kayit(await q.cari("Üçüncü"), "debt", 333, "2026-10-22");
    farkli(await oku(iki.id), ikinci, "002'de yazma");
    assert.deepEqual(await oku(), bir, "001 aynı");
  });
  it("yedekten geri yükleme: yedek anındaki rakam döner", async () => {
    const yedek = (await must("yedek", side.api.post("/api/admin/backups", { scope: "one", companyId: iki.id }))).backups[0].name;
    const an = await oku(iki.id);
    const q = islemler(side.api, iki.id);
    await q.kayit(await q.cari("Yedekten Sonra"), "debt", 444, "2026-10-23");
    farkli(await oku(iki.id), an, "yedekten sonra yazma");
    await must("geri yükle", side.api.post("/api/admin/backups/restore", { name: yedek, company: iki.id, confirm: iki.code, password: ADMIN_PASSWORD }));
    assert.deepEqual(await oku(iki.id), an, "yedek anı");
  });
  it("devir: yeni yılın raporları devirden önceki sonucu göstermez", async () => {
    now.gun("2027-01-05");
    const once = await oku();
    assert.deepEqual(await oku(), once);
    await devret(side.api, ROOT);
    await side.server.close();
    side = await boot({ now: now.now, ...ayar });
    const o = olcer(side);
    const sonra = await yeni(o, { [MIZAN]: "", [MUTABAKAT]: "", [YASLANDIRMA]: "" }, "devir");
    assert.notEqual(sonra[MIZAN], once[0]);
    await islemler(side.api, ROOT).kayit(side.store.get("SELECT id FROM accounts LIMIT 1").id, "debt", 5, "2027-01-04");
    farkli(Object.values(await yeni(o, { [MIZAN]: "", [MUTABAKAT]: "", [YASLANDIRMA]: "" }, "devirden sonra yazma")), Object.values(sonra), "devirden sonra yazma");
    // Geçen yılın arşivi kendi dosyasının sonucunu verir; iki dosya birbirinin hazır sonucunu almaz.
    const [canli, arsiv] = await esitSayaclarla(async () => [await oku(), await oku("", "2026")]);
    farkli(arsiv.slice(0, 2), canli.slice(0, 2), "arşiv");
    assert.deepEqual([await oku("", "2026"), await oku()], [arsiv, canli]);
  });
});
