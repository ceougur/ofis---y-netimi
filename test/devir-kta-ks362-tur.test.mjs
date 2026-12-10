// 2.5.2 KTA-HAZIR — KS36-2 = A (kullanıcı 05.12.2026 07:14 UTC, AYNEN: "önerini uygula" — "reddedilir — devirli = devirsiz"; KC-36 'KULLANICIYA SORULMALI'; D4a TUR 14 raporu §5;
// BM-KTA-1 (c)(d)): devredilen yılda (≤K) hareketi olup K bakiyesi 0 olduğu için devir satırı ALMAYAN carinin türü yeni yılda değiştirilemez — 409 devir-account-type, MEVCUT cümle
// ("… carisinin devredilmiş 2026 yılında (31.12.2026 ve öncesi) kaydı var …"). Devirsiz eşi (Dönem Kilidi K) 409 period-locked — DEĞİŞMEZ. Hiç hareketsiz cari ve ilk hareketi K'den
// SONRA olan cari ikisinde 200. İz devirde arşiv başvurusu olarak yazılır (archive_refs: src_table 'accounts', field 'type' — para / defter satırı değil; lib/devir/apply.mjs 1b).
// KÂHİN (ders 5): kullanıcı kararının metni (reddedilir — devirli = devirsiz) + programın DEVİRSİZ dosyası (aynı veri, Dönem Kilidi K). Veri programın API'sinden (ders 17); devir programın
// KENDİ takaslı devriyle (devirliKur); saat sahte (ders 13); sayılar yanıt gövdesinden ve veri tabanından (ders 3); iki TZ'de koşulur.
// TABANDA BEKLENEN KIRMIZI (t252-d2b): devirli dosyada 'Sıfır Bakiyeli Cari' / 'Sıfır Bakiyeli Tedarikçi' / hareketli 'Aynı Adlı Cari' tür değişikliği 200 (tür DEĞİŞTİ); işaret 0 satır.
// DERS 59 — hangi yanlış kod bu testi geçerdi?
//   · İşareti hiç yazmayan (taban): Z / T / A1 200 — kırmızı.
//   · İşareti HER cariye yazan (bakiyesiz / hareketsiz ayırt etmeyen): 'Hiç Hareketsiz Cari' (H) ve hareketsiz 'Aynı Adlı Cari' (A2) 409 olur — kırmızı; işaret kümesi {Z, T, A1} denetimi de.
//   · İşareti bakiyeli cariye de yazan: B (devir satırı alır) işaret kümesinde görünür — kırmızı (ret B'de zaten assertTypeFree'den; cümle o yoldan — denetlenir).
//   · K'den SONRAKİ hareketi de sayan (ör. hareket tarihine bakmayan): O (ilk hareketi 03.01.2027) 409 olur — kırmızı.
//   · İşareti tür değiştirme dışındaki yollara da bağlayan (movedThrough / lockedSince): cari silme / geri yükleme davranışı değişir — BS-12 adımı (silme yanıtı devirli tabanla AYNI).
//   · Ret cümlesini başka yoldan üreten: cümle mevcut assertTypeDevirBase cümlesiyle harfi harfine karşılaştırılır.
//   · Müşteri / tedarikçi: Z (Müşteri → Tedarikçi) ve T (Tedarikçi → Müşteri) ayrı ayrı.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { K, NOW } from "./fixtures/devir-d4b1-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";
import { removeTestDir } from "./helpers.mjs";

const tracked = [];
after(async () => {
  for (const side of tracked) {
    await side.server.close().catch(() => {});
    if (side.root) removeTestDir(side.root);
  }
});
const LABEL = { customer: "Müşteri", supplier: "Tedarikçi" };
/** Mevcut cümle (routes/accounts.mjs assertTypeDevirBase — 2.5.2 D4a TUR 12; KS36-2'de yeni cümle YAZILMAZ — BM-KTA-1 (c)). */
const devirCumlesi = (name, type) => `${name} carisinin devredilmiş 2026 yılında (31.12.2026 ve öncesi) kaydı var; 2026 yılı 31.12.2026 tarihinde yıl sonu devriyle arşive ayrıldı ve cari ${LABEL[type]} türüyle devredildi`;
const OTHER = { customer: "supplier", supplier: "customer" };
async function turDegistir(s, id) {
  const before = await must("cari", s.api.get(`/api/workspace/accounts/${id}`));
  const acc = before.account || before;
  const r = await s.api.put(`/api/workspace/accounts/${id}`, { name: acc.name, type: OTHER[acc.type] });
  const sonra = s.server.app.store.get("SELECT type FROM accounts WHERE id = ?", id).type;
  return { status: r.status, kod: r.data?.code || r.data?.error?.code || "", ileti: String(r.data?.error || r.data?.message || ""), tur: [acc.type, sonra], ad: acc.name };
}

describe("KTA-HAZIR KS36-2 — devirde satırı yazılmamış (K bakiyesi 0) ama ≤K hareketli carinin türü yeni yılda değişmez", () => {
  const ids = {};
  let devirsiz;
  let devirli;
  before(async () => {
    devirsiz = await boot({ now: NOW });
    tracked.push(devirsiz);
    const api = devirsiz.api;
    const post = (label, url, body) => must(label, api.post(url, body));
    await post("kasa", "/api/workspace/cash/opening", { amount: "5000", date: "2026-01-01" });
    const cari = async (key, name, type) => (ids[key] = (await post(name, "/api/workspace/accounts", { name, type, registeredOn: "2026-03-01" })).id);
    await cari("Z", "Sıfır Bakiyeli Cari", "customer");
    await cari("T", "Sıfır Bakiyeli Tedarikçi", "supplier");
    await cari("H", "Hiç Hareketsiz Cari", "customer");
    await cari("A1", "Aynı Adlı Cari", "customer");
    await cari("A2", "Aynı Adlı Cari", "customer");
    await cari("B", "Bakiyeli Cari", "customer");
    await cari("O", "Ocakta Hareketlenen Cari", "customer");
    const entry = (label, id, body) => post(label, `/api/workspace/accounts/${id}/entries`, body);
    await entry("Z borç", ids.Z, { kind: "debt", amount: "100", date: "2026-11-05", note: "Kasım satışı" });
    await entry("Z tahsilat", ids.Z, { kind: "in", amount: "100", date: "2026-11-20", note: "Kasım tahsilatı", method: "cash", cashForce: true });
    await entry("T alacak", ids.T, { kind: "credit", amount: "70", date: "2026-11-06", note: "Kasım alışı" });
    await entry("T ödeme", ids.T, { kind: "out", amount: "70", date: "2026-11-21", note: "Kasım ödemesi", method: "cash", cashForce: true });
    await entry("A1 borç", ids.A1, { kind: "debt", amount: "50", date: "2026-10-02", note: "Ekim satışı" });
    await entry("A1 tahsilat", ids.A1, { kind: "in", amount: "50", date: "2026-10-09", note: "Ekim tahsilatı", method: "cash", cashForce: true });
    await entry("B borç", ids.B, { kind: "debt", amount: "300", date: "2026-11-07", note: "Kasım satışı" });
    devirli = await devirliKur(devirsiz, { K, now: NOW });
    tracked.push(devirli);
    // K'den SONRA ilk hareket (iki dosyada da devirden sonra; devirsizde Dönem Kilidi K'den önce yazılır — kilit kalemi kapsamaz).
    for (const side of [devirsiz, devirli]) await must("O Ocak borcu", side.api.post(`/api/workspace/accounts/${ids.O}/entries`, { kind: "debt", amount: "40", date: "2027-01-03", note: "Ocak satışı" }));
    await must("Dönem Kilidi K", api.put("/api/admin/period-lock", { lockedUntil: K, force: true }));
  });

  it("işaret (veri tabanı, ders 3): yalnız ≤K hareketli + satırı yazılmamış carilere — {Z, T, A1}; alan 'type', yıl 2026, para satırı yok; bakiyeler değişmez", async () => {
    const marks = devirli.store.all("SELECT src_id AS id, field, year, doc_no AS no, archive_id AS hedef FROM archive_refs WHERE src_table = 'accounts' ORDER BY src_id");
    const byId = Object.fromEntries(Object.entries(ids).map(([key, id]) => [id, key]));
    assert.deepEqual(marks.map(row => byId[row.id]).sort(), ["A1", "T", "Z"], JSON.stringify(marks));
    for (const row of marks) assert.deepEqual([row.field, row.year, row.no, row.hedef], ["type", "2026", "", ""]);
    // Satırı yazılan (B) işaret almaz; Z / T / A1 devir satırı almadı (M12).
    const rows = devirli.store.all("SELECT account_id AS id, COUNT(*) AS n FROM account_entries WHERE devir_run <> '' GROUP BY account_id").map(row => [byId[row.id], row.n]);
    assert.deepEqual(rows, [["B", 1]]);
    const list = (await must("Cari Listesi", devirli.api.get("/api/workspace/accounts?status=all"))).accounts;
    const bal = Object.fromEntries(list.filter(row => byId[row.id]).map(row => [`${byId[row.id]}`, row.balance]));
    assert.deepEqual(bal, { Z: 0, T: 0, H: 0, A1: 0, A2: 0, B: 300, O: 40 });
  });

  it("tür değiştirme: devirsiz (Dönem Kilidi K) period-locked AYNEN; devirli Z / T / A1 409 devir-account-type (mevcut cümle); H / A2 / O 200; B 409 (açılış bakiyesi cümlesi)", async () => {
    const out = {};
    for (const [ad, side] of [["devirsiz", devirsiz], ["devirli", devirli]]) {
      out[ad] = {};
      for (const key of ["Z", "T", "A1", "A2", "H", "O", "B"]) out[ad][key] = await turDegistir(side, ids[key]);
    }
    console.log(`KTA-KS362 ${JSON.stringify({ tz: process.env.TZ || "", out })}`);
    for (const key of ["Z", "T", "A1", "B"]) {
      const v = out.devirsiz[key];
      assert.deepEqual([v.status, v.kod, v.tur[0] === v.tur[1]], [409, "period-locked", true], `devirsiz ${key}: ${JSON.stringify(v)}`);
      assert.match(v.ileti, /^Bu carinin 31\.12\.2026 ve öncesinde \(kapatılmış dönem\) hareketi var; cari türü değiştirilemez\./);
    }
    for (const key of ["Z", "T", "A1"]) {
      const v = out.devirli[key];
      assert.deepEqual([v.status, v.kod, v.tur[0] === v.tur[1]], [409, "devir-account-type", true], `devirli ${key}: ${JSON.stringify(v)}`);
      assert.ok(v.ileti.startsWith(devirCumlesi(v.ad, v.tur[0])), `devirli ${key} cümlesi: ${v.ileti}`);
    }
    const b = out.devirli.B;
    assert.deepEqual([b.status, b.kod, b.tur[0] === b.tur[1]], [409, "devir-account-type", true]);
    assert.ok(b.ileti.startsWith("Bakiyeli Cari carisinin 2026 yılından devreden açılış bakiyesi var"), b.ileti);
    for (const ad of ["devirsiz", "devirli"]) {
      for (const key of ["A2", "H", "O"]) {
        const v = out[ad][key];
        assert.deepEqual([v.status, v.tur[1]], [200, OTHER[v.tur[0]]], `${ad} ${key}: ${JSON.stringify(v)}`);
      }
    }
  });

  it("BS-12 (dosya sınırı): işaret yalnız tür değiştirme reddine bağlı — silme yolu kilit cümlesine ('… yönetici dönem kilidini açmalı' — devirli dosyada çıkmaz) düşmez", async () => {
    // Devirli dosyada Z'nin ≤K hareketi budandı; silme kuralı (hareket sayımı) ve kilit izi (movedThrough / lockedSince) bu turda DEĞİŞMEDİ. İşareti kilit izine bağlayan kod silmeyi
    // 409 period-locked'a (kilit devir tabanının altına inemediği için çıkmaz) çevirirdi — kırmızı. Silmenin devirli ↔ devirsiz farkı (devirsizde 409 account-has-movements) bu turun
    // kapsamı DEĞİL — rapor 'SONRAKİ DEVİR TURUNA'; yanıt yalnız kaydedilir.
    const sil = await devirli.api.del(`/api/workspace/accounts/${ids.Z}`);
    const silDevirsiz = await devirsiz.api.del(`/api/workspace/accounts/${ids.Z}`);
    console.log(`KTA-KS362-SIL ${JSON.stringify({ tz: process.env.TZ || "", devirli: [sil.status, sil.code || "", String(sil.error || "")], devirsiz: [silDevirsiz.status, silDevirsiz.code || "", String(silDevirsiz.error || "")] })}`);
    assert.deepEqual([silDevirsiz.status, silDevirsiz.code], [409, "account-has-movements"]);
    assert.notEqual(sil.code, "period-locked", `devirli silme kilit cümlesine düştü: ${JSON.stringify(sil).slice(0, 300)}`);
  });
});
