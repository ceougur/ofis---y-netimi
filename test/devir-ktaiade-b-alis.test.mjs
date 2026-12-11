// 2.5.2 KTA-IADE (b) — S-DKD2-3 = A, ALIŞTAN İADE YÖNÜ (KULLANICI 10.12.2026 03:46 UTC, AYNEN: "soruların için önerilerini uygula"; DEVIR-PLANI G13 (1) / G14 'G13 yanıtları (1)':
// "arşivdeki faturaya salt okunur başvuru (yıl, belge no, tarih, kalemler); iade yeni yılda 610 / 191 ↔ cari; açık kalem varsa önce onu kapatır; KDV iade ayında; stok yeni yıla girer";
// görev metni: "alıştan iade 153 / 391 ↔ 320"): devirden SONRA geçen yılın (arşive ayrılmış) ALIŞ faturasına iade. Devirli sonuç devirsiz K kilitli eşle AYNI.
// KÂHİN (ders 5): programın DEVİRSİZ dosyası (aynı veri, Dönem Kilidi K) + elle yazılmış sayılar (aşağıda). Veri programın API'sinden (ders 17); devir programın KENDİ takaslı devriyle
// (devirliKur); saat sahte (ders 13); sayılar yanıt gövdesinden ve veri tabanından (ders 3, 12); iki TZ'de koşulur.
// TABANDA BEKLENEN KIRMIZI (t252-kta2-taban): devirli dosyada iade arama listesinde geçen yılın alış faturası YOK.
// DERS 59 — hangi yanlış kod bu testi geçerdi?
//   · İadeyi bağsız yazan yama: tedarikçide iade en eski açık belgeyi (P2, 100) kapatıp kalanı P1'e düşer → P2 0 / P1 340; beklenen P2 100 / P1 240 — kırmızı (P2'nin kalanı iade tutarından küçük).
//   · Arşivdeki alıştan iadeyi saymayan yama: ikinci iade 2 adet 'en çok 1' ile reddedilmeli (3 − 1 arşiv − 1 yeni yıl); saymayan kabul eder — kırmızı.
//   · İadeyi satış yönüyle (610 / 391) yazan yama: 153 farkı 0 ≠ −200 — kırmızı; KDV'yi Aralık'a yazan yama: Ocak KDV Özeti ayrışır.
//   · Stok çıkışını yazmayan yama: stok 3 − 1 − 1 = 1 ≠ 2 — kırmızı.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { K } from "./fixtures/devir-d4b1-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";
import { cariMizani, hesapMizani } from "./fixtures/devir-d4a9-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";

const NOW = { time: "2027-01-15T10:00:00+03:00", fixed: true };
const YIL = K.slice(0, 4);
const IADE_GUNU = "2027-01-04";
const open = { cash: [], cheques: [], endorse: [], rest: "open" };
const tracked = [];
after(async () => {
  for (const side of tracked) {
    await side.server.close().catch(() => {});
    if (side.root) removeTestDir(side.root);
  }
});
const tl = cell => String(cell || "");
const KODLAR = ["100", "153", "191", "320", "391", "600", "610"];

describe("KTA-IADE (b) — alıştan iade: devirden sonra geçen yılın alış faturasına iade (devirli = devirsiz K kilitli eş)", () => {
  const sides = {};
  const ids = {};
  const out = {};
  before(async () => {
    const side = await boot({ now: NOW });
    tracked.push(side);
    const api = side.api;
    ids.S = (await must("tedarikçi", api.post("/api/workspace/accounts", { name: "İade Tedarikçisi", type: "supplier", registeredOn: "2026-10-01" }))).id;
    ids.V = (await must("ürün", api.post("/api/workspace/stock", { name: "Alış Ürünü", unit: "Adet", minQty: "", unitPrice: "", openingQty: "", openingCash: false, openingDate: "" }))).id;
    await must("kasa açılış", api.post("/api/workspace/cash/opening", { amount: "5000", date: "2026-01-01" }));
    const inv = async (label, body) => must(label, api.post("/api/workspace/invoices", { payment: open, force: true, cashForce: true, ...body }));
    // P2 (01.12, 1 × 250 + KDV 20 = 300); P1 (10.12, 3 × V @200 + KDV 20 = 720); 15.12 bağsız ödeme 200 (P2 → 100); 16.12 arşivde 1 adet alıştan iade (240; P1 → 480).
    ids.P2 = (await inv("P2", { kind: "purchase", accountId: ids.S, number: "AL-KTAIADE-2", issueDate: "2026-12-01", lines: [{ name: "Hizmet Alımı", qty: 1, unitPrice: 250, discountRate: 0, vatRate: 20 }] })).id;
    ids.P1 = (await inv("P1", { kind: "purchase", accountId: ids.S, number: "AL-KTAIADE-1", issueDate: "2026-12-10", lines: [{ itemId: ids.V, name: "Alış Ürünü", qty: 3, unitPrice: 200, discountRate: 0, vatRate: 20 }] })).id;
    await must("bağsız ödeme", api.post(`/api/workspace/accounts/${ids.S}/entries`, { kind: "out", amount: "200", date: "2026-12-15", method: "cash", cashForce: true }));
    const d1 = await must("P1", api.get(`/api/workspace/invoices/${ids.P1}`));
    ids.P1Line = d1.lines[0].id;
    ids.P1No = d1.number;
    await inv("arşivdeki alıştan iade", { kind: "purchase_return", originalId: ids.P1, issueDate: "2026-12-16", lines: [{ originLineId: ids.P1Line, qty: 1 }] });
    await must("Aralık KDV mahsubu", api.post("/api/workspace/tax/vat-offset", { month: "2026-12" }));
    const devirli = await devirliKur(side, { K, now: NOW });
    tracked.push(devirli);
    await must("Dönem Kilidi K", api.put("/api/admin/period-lock", { lockedUntil: K, force: true }));
    sides.devirsiz = side;
    sides.devirli = devirli;
  });
  const ikisi = async fn => ({ devirsiz: await fn(sides.devirsiz, "devirsiz"), devirli: await fn(sides.devirli, "devirli") });
  const sec = async s => {
    const list = await must("iade arama", s.api.get(`/api/workspace/invoices/returnable?side=purchase&account=${ids.S}`));
    return list.invoices.find(row => row.id === ids.P1 || row.id === `arsiv:${YIL}:${ids.P1}`);
  };
  // Hesap Planı Mizanı: net (borç − alacak) iade ÖNCESİ ↔ SONRASI farkı (devirli dosyada 2027 açılışları devrin kuralıyla ayrışır — fark iki dosyada aynı olmalı).
  const mizan = async s => {
    const rows = (await hesapMizani(s.api, "2027-01-01", "2027-12-31")).rows;
    return Object.fromEntries(KODLAR.map(code => [code, Math.round(((rows[code]?.debit ?? 0) - (rows[code]?.credit ?? 0)) * 100) / 100]));
  };

  it("ön koşul: devirli dosyada P1 ve P2'nin devir kalemi var (480 / 100); P1 sayfası 404 (arşivde)", async () => {
    const kalemler = sides.devirli.store.all("SELECT id, amount FROM account_entries WHERE id LIKE 'devir-%-kalem-inv:%' ORDER BY id").map(row => [row.id.replace(/^devir-\d{4}-kalem-inv:/, ""), row.amount]);
    assert.deepEqual(kalemler.sort(), [[ids.P1, 480], [ids.P2, 100]].sort());
    assert.equal((await sides.devirli.api.get(`/api/workspace/invoices/${ids.P1}`)).status, 404);
    out.mizanOnce = { devirsiz: await mizan(sides.devirsiz), devirli: await mizan(sides.devirli) };
  });

  it("iade penceresi (Alıştan İade): P1 '<yıl> (Devredilmiş Yıl)' grubunda; iade edilebilir 3 − 1 = 2", async () => {
    const v = {};
    for (const ad of ["devirsiz", "devirli"]) {
      const hit = await sec(sides[ad]);
      assert.ok(hit, `${ad}: arama listesinde P1 yok`);
      v[ad] = { no: hit.number, kalan: hit.lines.map(line => line.left), grup: hit.group || "" };
    }
    out.pencere = v;
    assert.deepEqual(v.devirsiz.kalan, [2]);
    assert.deepEqual(v.devirli.kalan, [2]);
    assert.equal(v.devirli.grup, `${YIL} (Devredilmiş Yıl)`);
    assert.equal(v.devirli.no, v.devirsiz.no);
  });

  it("iade yazılır (04.01, 1 Adet = 240); ikinci 2 Adet reddedilir; sonuç devirli = devirsiz (bakiye, Açık Faturalar, Hesap Mizanı farkı, KDV Özeti, stok, Cari Mizanı, Mutabakat)", async () => {
    const r = await ikisi(async (s, ad) => {
      const hit = await sec(s);
      const res = await s.api.post("/api/workspace/invoices", { kind: "purchase_return", originalId: hit.id, issueDate: IADE_GUNU, lines: [{ originLineId: ids.P1Line, qty: 1 }], payment: {}, force: true });
      assert.equal(res.status, 200, `${ad}: ${JSON.stringify(res.data || res.error).slice(0, 400)}`);
      ids[`r_${ad}`] = res.data.id;
      const hit2 = await sec(s);
      const ikinci = await s.api.post("/api/workspace/invoices", { kind: "purchase_return", originalId: hit2.id, issueDate: IADE_GUNU, lines: [{ originLineId: ids.P1Line, qty: 2 }], payment: {}, force: true });
      const det = await must("iade kartı", s.api.get(`/api/workspace/invoices/${res.data.id}`));
      const liste = await must("Cari Listesi", s.api.get("/api/workspace/accounts?status=all"));
      const acik = await must("Açık Faturalar", s.api.get("/api/workspace/report-center/acik-faturalar"));
      const kdv = await must("KDV Özeti", s.api.get("/api/workspace/report-center/kdv-ozeti?from=2027-01-01&to=2027-01-31"));
      const stok = (await must("stok", s.api.get("/api/workspace/stock"))).items.find(item => item.id === ids.V);
      const hm = await mizan(s);
      const cm = (await cariMizani(s.api, "2027-01-01", "2027-12-31")).rows;
      const integrity = await must("Mutabakat Testi", s.api.get("/api/workspace/ledger/integrity"));
      return {
        kalanSonra: hit2.lines.map(line => line.left),
        ikinci: [ikinci.status, ikinci.data?.code || ikinci.code || ""],
        asil: [det.originalNumber, det.originalDate],
        tutar: det.tryPayable,
        bakiye: liste.accounts.find(row => row.id === ids.S)?.balance,
        acikOzet: acik.summary,
        acikSatir: (acik.rows || []).map(row => [tl(row[1]), tl(row[6])]).sort(),
        kdv: kdv.summary,
        stok: stok ? stok.qty : null,
        hmFark: Object.fromEntries(KODLAR.map(code => [code, Math.round((hm[code] - out.mizanOnce[ad][code]) * 100) / 100])),
        cm: cm["İade Tedarikçisi"]?.closing ?? null,
        mutabakat: Boolean(integrity.ok),
        kirmizi: (integrity.checks || []).filter(check => !check.ok).map(check => check.code),
      };
    });
    out.sonuc = r;
    const bag = sides.devirli.store.get("SELECT original_id AS o FROM invoices WHERE id = ?", ids.r_devirli)?.o;
    const ref = sides.devirli.store.get("SELECT year, doc_no AS no, archive_id AS a, devir_run AS run FROM archive_refs WHERE src_table = 'invoices' AND src_id = ? AND field = 'original_id'", ids.r_devirli);
    out.bag = { bag, ref };
    console.log(`KTAIADE-B-ALIS ${JSON.stringify({ tz: process.env.TZ || "", ...out })}`);
    for (const [ad, v] of Object.entries(r)) {
      assert.deepEqual(v.kalanSonra, [1], `${ad}: kalan iade edilebilir (3 − 1 arşiv − 1 yeni yıl)`);
      assert.deepEqual(v.ikinci, [400, "return-exceeds"], `${ad}: ikinci 2 Adet reddedilir`);
      assert.equal(v.tutar, 240, `${ad}: iade tutarı`);
      assert.deepEqual(v.asil, [ids.P1No, "2026-12-10"], `${ad}: iade kartında asıl fatura`);
      // Elle (kâhin): 320 net +240 (borç); 153 net −200 (alacak); KDV 40 (191 alacak ya da 391 — iki hesabın net toplamı −40).
      assert.equal(v.hmFark["320"], 240, `${ad}: 320 farkı ${JSON.stringify(v.hmFark)}`);
      assert.equal(v.hmFark["153"], -200, `${ad}: 153 farkı`);
      assert.equal(Math.round((v.hmFark["191"] + v.hmFark["391"]) * 100) / 100, -40, `${ad}: KDV farkı`);
      assert.equal(v.hmFark["610"], 0, `${ad}: satış iadesi hesabı değişmez`);
      assert.equal(v.stok, 1, `${ad}: stok 3 − 1 (Aralık) − 1 (Ocak) = 1`);
      assert.equal(v.mutabakat, true, `${ad}: Mutabakat ${v.kirmizi}`);
      assert.equal(Math.abs(v.bakiye), 340, `${ad}: tedarikçi bakiyesi |300 + 720 − 200 − 240 − 240| = 340`);
    }
    // Açık Faturalar: iade ASIL faturayı (P1) kapatır — P1 480 → 240, P2 100 kalır (bağsız dağılımda P2 0 / P1 340).
    const kalanlar = r.devirsiz.acikSatir.map(row => row[1]).sort();
    assert.deepEqual(kalanlar, ["100,00 TL", "240,00 TL"], `devirsiz satırlar ${JSON.stringify(r.devirsiz.acikSatir)}`);
    assert.equal(bag, `devir-${YIL}-kalem-inv:${ids.P1}`, "açık alış faturasında bağ devir kalemine");
    assert.deepEqual(ref && [ref.year, ref.no, ref.a, ref.run], [YIL, ids.P1No, ids.P1, ""], "arşiv başvurusu (kullanıcıya ait)");
    assert.deepEqual(r.devirli, r.devirsiz, "devirli = devirsiz");
  });
});
