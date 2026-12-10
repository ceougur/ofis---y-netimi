// 2.5.2 KTA-2 (g) — S-KTAH-2 = A (KULLANICI KARARI 10.12.2026 03:46 UTC, AYNEN: "soruların için önerilerini uygula."): devirli dosyada devredilmiş yılda (≤K) hareketi olan cari silinmez
// — devirli = devirsiz. KTA-HAZIR §12-2: K bakiyesi 0 olan carinin yeni yılda satırı yok; devirsizde 409 account-has-movements ("Bu carinin 2 cari hareketi var. …") iken devirlide 200 (silindi).
// BAŞ MİMAR NETLEŞTİRMESİ: (1) ölçü arşiv başvurusu / devir izi — tür işareti silme / kilit ölçüsüne (movedThrough → 409 period-locked, çıkmaz cümle) BAĞLANMAZ; (2) ret devrin cümlesiyle,
// ne yapmalı programda gerçekten olan yol (devirsiz ret cümlesinin yolu: Pasife Al); (3) hareketsiz ve ilk hareketi K'den sonra olan cari devirsizdeki gibi; (4) Silinenler'den geri yükleme aynı.
// DERS 59 — HANGİ YANLIŞ KOD BU TESTİ GEÇERDİ?
//   - Arşivi / devir izini okumayan kod (taban): 'Sıfırlanan Cari' devirlide 200 döner (beklenen 409).
//   - Tür işaretini movedThrough'a bağlayan kod (KTA-HAZIR öneri yaması): 409 ama kod 'period-locked', cümle "yönetici dönem kilidini açmalı" — kod ve cümle ayrıca denetlenir.
//   - Her devirli dosyada (devir tabanı varsa) her cariyi reddeden kod: 'Hareketsiz Cari' ve 'Ocak'ta Açılan Cari' 200 beklenir.
//   - Sayımı bozan kod: 'Bakiyeli Cari' ve 'Ocak Hareketli Cari' devirsizdekiyle AYNI cümle ("Bu carinin 1 cari hareketi var.").
import "./fixtures/surec-saati-sabah.mjs";
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { takas, restart } from "./fixtures/devir-d4b2-ortak.mjs";
import { iletiDenetimi } from "../server/lib/devir/iletiler.mjs";

const NOW = { time: "2027-01-05T10:00:00+03:00", fixed: true };

async function kur(api) {
  await api.post("/api/workspace/bank/setup/dismiss", {});
  const open = async (name, type = "customer") => (await must(`cari ${name}`, api.post("/api/workspace/accounts", { name, type }))).id;
  const ids = {
    sifirlanan: await open("Sıfırlanan Cari"),
    bakiyeli: await open("Bakiyeli Cari"),
    hareketsiz: await open("Hareketsiz Cari"),
    ocakHareketli: await open("Ocak Hareketli Cari"),
    tedarikci: await open("Sıfırlanan Tedarikçi", "supplier"),
  };
  // ≤K: borç 100 + tahsilat 100 (K bakiyesi 0); tedarikçide alacak 40 + ödeme 40.
  await must("borç", api.post(`/api/workspace/accounts/${ids.sifirlanan}/entries`, { kind: "debt", amount: "100", date: "2026-12-10", note: "Borç" }));
  await must("tahsilat", api.post(`/api/workspace/accounts/${ids.sifirlanan}/entries`, { kind: "in", method: "cash", amount: "100", date: "2026-12-15", note: "Tahsilat", cashForce: true }));
  await must("alacak", api.post(`/api/workspace/accounts/${ids.tedarikci}/entries`, { kind: "credit", amount: "40", date: "2026-12-11", note: "Alacak" }));
  await must("ödeme", api.post(`/api/workspace/accounts/${ids.tedarikci}/entries`, { kind: "out", method: "cash", amount: "40", date: "2026-12-16", note: "Ödeme", cashForce: true }));
  await must("bakiyeli borç", api.post(`/api/workspace/accounts/${ids.bakiyeli}/entries`, { kind: "debt", amount: "300", date: "2026-12-12", note: "Borç" }));
  return ids;
}

async function silmeleri(api, ids) {
  ids.ocakAcilan = (await must("cari Ocak", api.post("/api/workspace/accounts", { name: "Ocak'ta Açılan Cari", type: "customer" }))).id;
  await must("ocak borç", api.post(`/api/workspace/accounts/${ids.ocakHareketli}/entries`, { kind: "debt", amount: "70", date: "2027-01-04", note: "Ocak" }));
  const out = {};
  for (const [key, id] of Object.entries(ids)) {
    const card = await must(`kart ${key}`, api.get(`/api/workspace/accounts/${id}`));
    const r = await api.del(`/api/workspace/accounts/${id}`);
    out[key] = { status: r.status, code: r.data?.code || r.data?.error?.code || "", mesaj: String(r.data?.error?.message || r.data?.error || r.data?.message || ""), kart: card.deleteBlock || "", ileti: r.data?.ileti || r.data?.error?.ileti || null };
  }
  return out;
}

const sides = [];
after(async () => {
  for (const side of sides) await side.server.close().catch(() => {});
});

describe("KTA-2 (g) — S-KTAH-2 = A: devirli dosyada devredilmiş yılda hareketi olan cari silinmez (devirli = devirsiz)", { timeout: 600_000 }, () => {
  let devirsiz;
  let devirli;
  it("devirsiz eşi (aynı veri, devir yok) — referans", async () => {
    const side = await boot({ now: NOW });
    sides.push(side);
    devirsiz = await silmeleri(side.api, await kur(side.api));
    console.log(`DEVİRSİZ ${JSON.stringify(devirsiz)}`);
    assert.equal(devirsiz.sifirlanan.status, 409);
    assert.equal(devirsiz.sifirlanan.code, "account-has-movements");
    assert.match(devirsiz.sifirlanan.mesaj, /^Bu carinin 2 cari hareketi var\. Hareketi olan cari silinmez; kullanmayacaksanız Pasife Al ile pasife alın/);
    assert.equal(devirsiz.tedarikci.status, 409);
    assert.equal(devirsiz.hareketsiz.status, 200);
    assert.equal(devirsiz.ocakAcilan.status, 200);
  });

  it("devirli: K bakiyesi 0 olan carinin silinmesi devrin cümlesiyle REDDEDİLİR; öbürleri devirsizle aynı", async () => {
    let side = await boot({ now: NOW });
    sides.push(side);
    const ids = await kur(side.api);
    const done = await takas(side.api, { option: "borc-alacak" });
    assert.equal(done.job.state, "done", JSON.stringify(done.job.nedenler || []).slice(0, 600));
    side = { ...side, ...(await restart({ server: side.server, api: side.api }, { now: NOW })) };
    sides.push(side);
    devirli = await silmeleri(side.api, ids);
    console.log(`DEVİRLİ ${JSON.stringify(devirli)}`);
    for (const key of ["sifirlanan", "tedarikci"]) {
      const row = devirli[key];
      assert.equal(row.status, 409, `${key}: ${JSON.stringify(row)}`);
      assert.equal(row.code, "account-has-movements", `${key}: kilit kodu değil (çıkmaz cümle)`);
      assert.doesNotMatch(row.mesaj, /dönem kilidi|Dönem Kilidi/, `${key}: kilit cümlesi`);
      assert.match(row.mesaj, /2026 yılında kaydı var/);
      assert.match(row.mesaj, /Hareketi olan cari silinmez/);
      assert.match(row.mesaj, /Pasife Al/);
      assert.equal(row.kart, row.mesaj, `${key}: cari kartının Sil nedeni silme ucuyla aynı`);
      assert.ok(row.ileti, `${key}: dört alanlı ileti`);
      assert.deepEqual(iletiDenetimi(row.ileti), [], key);
    }
    assert.match(devirli.sifirlanan.mesaj, /^Sıfırlanan Cari carisinin 2026 yılında kaydı var/);
    // Devirsizle aynı: satırı devreden ve Ocak'ta hareketi olan cari aynı cümle; hareketsizler silinir.
    assert.equal(devirli.bakiyeli.status, 409);
    assert.equal(devirli.bakiyeli.code, "account-has-movements");
    assert.equal(devirli.ocakHareketli.status, 409);
    assert.equal(devirli.ocakHareketli.mesaj, devirsiz.ocakHareketli.mesaj);
    assert.equal(devirli.hareketsiz.status, 200);
    assert.equal(devirli.ocakAcilan.status, 200);
  });

  it("Silinenler'den geri yükleme değişmedi (silinen hareketsiz cari geri gelir)", async () => {
    const side = sides.at(-1);
    const trash = await must("Silinenler", side.api.get("/api/admin/trash"));
    const item = trash.find(row => row.kind === "account" && /Hareketsiz Cari/.test(JSON.stringify(row)));
    assert.ok(item, "silinen cari Silinenler'de");
    assert.equal((await side.api.post("/api/admin/trash/restore", { id: item.id })).status, 200);
  });
});
