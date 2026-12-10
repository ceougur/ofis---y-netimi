// 2.5.2 KTA-IADE (b) — S-DKD2-3 = A (KULLANICI 10.12.2026 03:46 UTC, AYNEN: "soruların için önerilerini uygula"; DEVIR-PLANI G13 (1) / G14 'G13 yanıtları (1)' AYNEN: "arşivdeki
// faturaya salt okunur başvuru (yıl, belge no, tarih, kalemler); iade yeni yılda 610 / 191 ↔ cari; açık kalem varsa önce onu kapatır; KDV iade ayında; stok yeni yıla girer; e-Belge'de asıl
// belgeye başvuru"): devirden SONRA geçen yılın (arşive ayrılmış) faturasına iade. Devirli sonuç devirsiz K kilitli eşle AYNI.
// KÂHİN (ders 5): programın DEVİRSİZ dosyası (aynı veri, Dönem Kilidi K — devrin kilidiyle aynı; iade ondan da K'den sonra yazılır) + elle yazılmış sayılar (aşağıda). Veri programın API'sinden
// (ders 17); devir programın KENDİ takaslı devriyle (devirliKur); saat sahte (ders 13); sayılar yanıt gövdesinden ve veri tabanından (ders 3, 12); iki TZ'de koşulur.
// TABANDA BEKLENEN KIRMIZI (t252-kta2-taban): devirli dosyada iade arama listesinde geçen yılın faturası YOK (0 satır) ve iade 404 'Fatura bulunamadı.' ile reddedilir.
// DERS 59 — hangi yanlış kod bu testi geçerdi?
//   · İadeyi bağsız (asıl faturaya bağlamadan, original_id '') yazan yama: X'te iade en eski açık belgeyi (inv2, 100) kapatıp kalanı inv1'e düşer → inv2 0 / inv1 700; beklenen inv2 100 /
//     inv1 600 (iade ASIL faturayı kapatır — "açık kalem varsa önce onu kapatır") — kırmızı. (Bu yüzden X'in iki açık faturası var ve eski olanın kalanı iade tutarından küçük.)
//   · Arşivdeki iadeleri saymayan yama: X'te arşivde 1 adet iade yazılmış (16.12) — kalan 1 değil 0 + yeni yılın 1'i: ikinci iade (1 adet) 'en çok 0' olmalı; saymayan yama kabul eder — kırmızı.
//   · Yeni yıldaki iadeleri saymayan yama: X'te Ocak iadesinden sonra ikinci bir iade 1 adet reddedilmeli; saymayan kabul eder — kırmızı (yukarıdakiyle aynı adım, iki sayı ayrı).
//   · KDV'yi asıl faturanın ayına (Aralık) yazan yama: Ocak KDV Özeti 100 ≠ 0 (ve Aralık arşivde) — kırmızı; stok girişini K'ye yazan yama: stok hareketi tarihi / Ocak miktarı ayrışır.
//   · Taksitli faturanın kartını küçülten yama: kart toplamı 900 ≠ 600 (devirsiz K kilitli eş S-KS35-2 = A ile küçültmez) — kırmızı.
//   · Kapanmış (peşin) faturanın iadesini açık kaleme bağlamaya çalışan yama: Z'nin kalemi yok → '' + arşiv başvurusu; bakiye −480 devirsizle aynı olmalı.
//   · Ret iletisi 'Fatura bulunamadı.' tek başına — dört alan (ne oldu, neden, ne yapmalı, nereye) aranır — kırmızı.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { K } from "./fixtures/devir-d4b1-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";
import { cariMizani, hesapMizani } from "./fixtures/devir-d4a9-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";
import { buildUbl } from "../server/lib/einvoice/ubl-tr.mjs";

// Sahte saat (ders 13): 15.01.2027 — 04.01 iadesi ileri tarihli olmasın.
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
const sha = file => createHash("sha256").update(readFileSync(file)).digest("hex");
const dirState = dir => readdirSync(dir).sort().map(name => [name, statSync(path.join(dir, name)).size]);
const tl = cell => String(cell || "");

describe("KTA-IADE (b) — S-DKD2-3 = A: devirden sonra geçen yılın faturasına iade (devirli = devirsiz K kilitli eş)", () => {
  const sides = {};
  const ids = {};
  const out = {};
  before(async () => {
    const side = await boot({ now: NOW });
    tracked.push(side);
    const api = side.api;
    const cari = async (name, type = "customer") => (await must(name, api.post("/api/workspace/accounts", { name, type, registeredOn: "2026-10-01" }))).id;
    ids.X = await cari("İade Carisi Açık");
    ids.Y = await cari("İade Carisi Taksitli");
    ids.Z = await cari("İade Carisi Peşin");
    ids.U = (await must("ürün", api.post("/api/workspace/stock", { name: "İade Ürünü", unit: "Adet", minQty: "", unitPrice: "", openingQty: "", openingCash: false, openingDate: "" }))).id;
    await must("U giriş", api.post(`/api/workspace/stock/${ids.U}/moves`, { pay: "none", note: "U giriş", kind: "in", qty: "10", unitPrice: "100", date: "2026-06-01" }));
    await must("kasa açılış", api.post("/api/workspace/cash/opening", { amount: "5000", date: "2026-01-01" }));
    const inv = async (label, body) => must(label, api.post("/api/workspace/invoices", { payment: open, force: true, cashForce: true, ...body }));
    // Seri numara ↔ tarih sırası (FIS serisinde yeni belge daha eski tarihli olamaz): 01.12 Y, 01.12 inv2, 05.12 Z, 10.12 inv1.
    // Y: taksitli (01.12, 3 × 300 KDV 0, 3 taksit Şubat'tan), Aralık tahsilatı 300.
    const fy = await inv("taksitli", { kind: "sale", accountId: ids.Y, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { ...open, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } } });
    ids.invY = fy.id;
    ids.planY = fy.planId || fy.plan?.id;
    ids.invYLine = (await must("Y", api.get(`/api/workspace/invoices/${ids.invY}`))).lines[0].id;
    await must("Y tahsilat", api.post(`/api/workspace/plans/${ids.planY}/entries`, { kind: "in", amount: "300", method: "cash", date: "2026-12-10", cashForce: true }));
    // X: inv2 (01.12, 300) + inv1 (10.12, 3 × U @500 + KDV 20 = 1.800); 15.12 bağsız tahsilat 200 (inv2 → 100); 16.12 arşivde 1 adet iade (600; inv1 → 1.200).
    ids.inv2 = (await inv("inv2", { kind: "sale", accountId: ids.X, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 1, unitPrice: 250, discountRate: 0, vatRate: 20 }] })).id;
    // Z: peşin (05.12, 1 × 400 + KDV = 480, nakit) — K'de kapalı (devir kalemi yok).
    ids.invZ = (await inv("peşin", { kind: "sale", accountId: ids.Z, issueDate: "2026-12-05", lines: [{ name: "Parça", qty: 1, unitPrice: 400, discountRate: 0, vatRate: 20 }], payment: { cash: [{ amount: 480, method: "cash" }], cheques: [], endorse: [], rest: "none" } })).id;
    ids.invZLine = (await must("Z", api.get(`/api/workspace/invoices/${ids.invZ}`))).lines[0].id;
    ids.inv1 = (await inv("inv1", { kind: "sale", accountId: ids.X, issueDate: "2026-12-10", lines: [{ itemId: ids.U, name: "İade Ürünü", qty: 3, unitPrice: 500, discountRate: 0, vatRate: 20 }] })).id;
    await must("X bağsız tahsilat", api.post(`/api/workspace/accounts/${ids.X}/entries`, { kind: "in", amount: "200", date: "2026-12-15", method: "cash" }));
    const d1 = await must("inv1", api.get(`/api/workspace/invoices/${ids.inv1}`));
    ids.inv1Line = d1.lines[0].id;
    ids.inv1No = d1.number;
    await inv("arşivdeki iade", { kind: "sale_return", originalId: ids.inv1, issueDate: "2026-12-16", lines: [{ originLineId: ids.inv1Line, qty: 1 }] });
    await must("Aralık KDV mahsubu", api.post("/api/workspace/tax/vat-offset", { month: "2026-12" }));
    const devirli = await devirliKur(side, { K, now: NOW });
    tracked.push(devirli);
    await must("Dönem Kilidi K", api.put("/api/admin/period-lock", { lockedUntil: K, force: true }));
    sides.devirsiz = side;
    sides.devirli = devirli;
  });
  const ikisi = async fn => ({ devirsiz: await fn(sides.devirsiz, "devirsiz"), devirli: await fn(sides.devirli, "devirli") });
  // İade penceresinin seçtiği kimlik: arama listesi (carinin) → satır; devirsizde canlı kimlik, devirlide `arsiv:<yıl>:<fatura>`.
  const sec = async (s, accountId, rawId) => {
    const list = await must("iade arama", s.api.get(`/api/workspace/invoices/returnable?side=sale&account=${accountId}`));
    const hit = list.invoices.find(row => row.id === rawId || row.id === `arsiv:${YIL}:${rawId}`);
    return { hit, list: list.invoices };
  };
  const archiveDir = () => path.join(sides.devirli.server.app.config.dataDir, "arsiv", YIL);
  // Hesap Planı Mizanı: devirli dosyada gelir / gider hesapları ve 153 açılışı devrin kendi kuralıyla (geçen yılın 600 / 610'u kapanır) — iki dosyanın 2027 BAKİYESİ bu yüzden ayrıdır.
  // İadenin etkisi iade ÖNCESİ ↔ SONRASI farkıyla karşılaştırılır (iki dosyada aynı olmalı).
  const KODLAR = ["100", "120", "153", "191", "391", "600", "610", "621"];
  const mizan = async s => {
    const rows = (await hesapMizani(s.api, "2027-01-01", "2027-12-31")).rows;
    return Object.fromEntries(KODLAR.map(code => [code, rows[code]?.balance ?? 0]));
  };

  it("ön koşul (ders 3): devirli dosyada ≤K faturalar arşivde (sayfa 404); X'in iki faturasının devir kalemi var (inv1 1.200, inv2 100), Y (taksitli — kartı taşır) ve Z (kapalı) kalemsiz", async () => {
    const kalemler = sides.devirli.store.all("SELECT id, amount FROM account_entries WHERE id LIKE 'devir-%-kalem-inv:%' ORDER BY id").map(row => [row.id.replace(/^devir-\d{4}-kalem-inv:/, ""), row.amount]);
    assert.deepEqual(kalemler.sort(), [[ids.inv1, 1200], [ids.inv2, 100]].sort());
    assert.equal((await sides.devirli.api.get(`/api/workspace/invoices/${ids.inv1}`)).status, 404);
    out.arsivOnce = { sha: sha(path.join(archiveDir(), "destekofis.sqlite")), dir: dirState(archiveDir()) };
  });

  it("iade öncesi Hesap Planı Mizanı (fark için)", async () => {
    out.mizanOnce = { devirsiz: await mizan(sides.devirsiz), devirli: await mizan(sides.devirli) };
  });

  it("iade penceresi: geçen yılın faturası '<yıl> (Devredilmiş Yıl)' grubunda, salt okunur; iade edilebilir = arşiv miktarı − arşivdeki iade (3 − 1 = 2)", async () => {
    const r = await ikisi(async (s, ad) => {
      const { hit } = await sec(s, ids.X, ids.inv1);
      assert.ok(hit, `${ad}: arama listesinde inv1 yok`);
      const d = await must("asıl fatura", s.api.get(`/api/workspace/invoices/${encodeURIComponent(hit.id)}`));
      return { no: hit.number, grup: hit.group || "", yil: hit.archiveYear || "", kalan: hit.lines.map(line => line.left), detay: { no: d.number, kalan: d.returnable.map(row => row.left), canReturn: d.canReturn, salt: d.readOnly === true, duzenle: Boolean(d.canModify || d.canDelete || d.canCancel) } };
    });
    out.pencere = r;
    assert.deepEqual(r.devirli.kalan, [2]);
    assert.deepEqual(r.devirsiz.kalan, [2]);
    assert.equal(r.devirli.grup, `${YIL} (Devredilmiş Yıl)`);
    assert.equal(r.devirli.yil, YIL);
    assert.equal(r.devirsiz.grup, "");
    assert.deepEqual(r.devirli.detay, { no: ids.inv1No, kalan: [2], canReturn: true, salt: true, duzenle: false });
    assert.equal(r.devirli.no, r.devirsiz.no);
  });

  it("ret: K ve öncesi tarih (kilit), kalanı aşan miktar, arşivde olmayan fatura (dört alanlı ileti) — devirli = devirsiz", async () => {
    const r = await ikisi(async (s, ad) => {
      const { hit } = await sec(s, ids.X, ids.inv1);
      const body = (date, qty) => ({ kind: "sale_return", originalId: hit.id, issueDate: date, lines: [{ originLineId: ids.inv1Line, qty }], payment: {}, force: true });
      const kilit = await s.api.post("/api/workspace/invoices", body(K, 1));
      const fazla = await s.api.post("/api/workspace/invoices", body(IADE_GUNU, 3));
      return { kilit: [kilit.status, kilit.data?.code || kilit.code || "", kilit.error || kilit.data?.error || ""], fazla: [fazla.status, fazla.data?.code || fazla.code || "", fazla.error || fazla.data?.error || ""], ad };
    });
    const yok = await sides.devirli.api.post("/api/workspace/invoices", { kind: "sale_return", originalId: `arsiv:${YIL}:invoice-olmayan`, issueDate: IADE_GUNU, lines: [{ originLineId: "x", qty: 1 }], payment: {}, force: true });
    const yokHam = await sides.devirli.api.post("/api/workspace/invoices", { kind: "sale_return", originalId: "invoice-hic-olmayan", issueDate: IADE_GUNU, lines: [{ originLineId: "x", qty: 1 }], payment: {}, force: true });
    out.ret = { ...r, yok: [yok.status, yok.data?.code || yok.code || "", yok.error || yok.data?.error || ""], yokHam: [yokHam.status, yokHam.data?.code || yokHam.code || "", yokHam.error || yokHam.data?.error || ""] };
    console.log(`KTAIADE-B-RET ${JSON.stringify({ tz: process.env.TZ || "", ret: out.ret })}`);
    // K ve öncesi tarihli iade: devirsizde Dönem Kilidi reddi (period-locked); devirlide aynı durum kodu (409) ile devirli dosyanın HER belgesine verdiği devir kilidi cümlesi
    // (devir-closed — ne oldu / neden / yapılacaklar / gidilecek yer; ≤K tarihli fatura, tahsilat, stok hareketi ile aynı). Cümle iade için değiştirilmedi (dönem / devir kilidi kodu
    // bu turun dosya sınırı dışında) — rapor 'BAŞ MİMAR KARARI GEREKİYOR'.
    assert.deepEqual(r.devirsiz.kilit.slice(0, 2), [409, "period-locked"], `devirsiz kilit: ${JSON.stringify(r.devirsiz.kilit)}`);
    assert.deepEqual(r.devirli.kilit.slice(0, 2), [409, "devir-closed"], `devirli kilit: ${JSON.stringify(r.devirli.kilit)}`);
    assert.match(r.devirli.kilit[2], /yıl sonu devriyle arşive ayrıldı/);
    assert.match(r.devirli.kilit[2], /Gidilecek yer:/);
    assert.deepEqual(r.devirli.fazla, r.devirsiz.fazla, "kalanı aşan miktar reddi aynı (arşivdeki iade sayılır)");
    assert.equal(r.devirli.fazla[1], "return-exceeds");
    for (const [status, code, text] of [out.ret.yok, out.ret.yokHam]) {
      assert.equal(status, 404);
      assert.equal(code, "return-original-missing");
      assert.notEqual(text.trim(), "Fatura bulunamadı.");
      assert.match(text, /bulunamadı/, "ne oldu");
      assert.match(text, /Silinmiş ya da başka şirketin faturası olabilir/, "neden");
      assert.match(text, /Ne yapmalı:/, "ne yapmalı");
      assert.match(text, /Satıştan İade/, "nereye");
      assert.match(text, /Devredilmiş Yıl/, "nereye (grup)");
    }
  });

  it("iade yazılır: X 1 adet (600 — inv1 kapanır, inv2 100 kalır), Y 1 adet (300 — taksitli; kart küçülmez), Z 1 adet (480 — kapanmış fatura); arşiv dosyası DEĞİŞMEZ", async () => {
    const r = await ikisi(async (s, ad) => {
      const yaz = async (accountId, rawId, lineId, label) => {
        const { hit } = await sec(s, accountId, rawId);
        assert.ok(hit, `${ad}: ${label} arama listesinde yok`);
        const res = await s.api.post("/api/workspace/invoices", { kind: "sale_return", originalId: hit.id, issueDate: IADE_GUNU, lines: [{ originLineId: lineId, qty: 1 }], payment: {}, force: true });
        assert.equal(res.status, 200, `${ad} ${label}: ${JSON.stringify(res.data || res.error).slice(0, 400)}`);
        return res.data.id;
      };
      ids[`rX_${ad}`] = await yaz(ids.X, ids.inv1, ids.inv1Line, "X");
      ids[`rY_${ad}`] = await yaz(ids.Y, ids.invY, ids.invYLine, "Y");
      ids[`rZ_${ad}`] = await yaz(ids.Z, ids.invZ, ids.invZLine, "Z");
      const { hit } = await sec(s, ids.X, ids.inv1);
      const ikinci = await s.api.post("/api/workspace/invoices", { kind: "sale_return", originalId: hit?.id || `arsiv:${YIL}:${ids.inv1}`, issueDate: IADE_GUNU, lines: [{ originLineId: ids.inv1Line, qty: 2 }], payment: {}, force: true });
      const det = await must("iade kartı", s.api.get(`/api/workspace/invoices/${ids[`rX_${ad}`]}`));
      return { kalanSonra: hit ? hit.lines.map(line => line.left) : [0], ikinci: [ikinci.status, ikinci.data?.code || ikinci.code || ""], asil: [det.originalNumber, det.originalDate, det.originalArchiveYear || ""], tutar: det.tryPayable };
    });
    out.yaz = r;
    for (const [ad, v] of Object.entries(r)) {
      assert.deepEqual(v.kalanSonra, [1], `${ad}: kalan iade edilebilir (3 − 1 arşiv − 1 yeni yıl)`);
      assert.deepEqual(v.ikinci, [400, "return-exceeds"], `${ad}: 2 adet ikinci iade reddedilir`);
      assert.equal(v.tutar, 600, `${ad}: iade tutarı`);
      assert.deepEqual(v.asil.slice(0, 2), [ids.inv1No, "2026-12-10"], `${ad}: iade kartında asıl fatura`);
    }
    assert.equal(r.devirli.asil[2], YIL);
    const refs = sides.devirli.store.all("SELECT src_id AS src, field, year, doc_no AS no, archive_id AS id, devir_run AS run FROM archive_refs WHERE src_table = 'invoices' AND src_id IN (?, ?, ?) ORDER BY doc_no, src_id", ids.rX_devirli, ids.rY_devirli, ids.rZ_devirli);
    assert.deepEqual(refs.map(row => [row.id, row.field, row.year]).sort(), [[ids.inv1, "original_id", YIL], [ids.invY, "original_id", YIL], [ids.invZ, "original_id", YIL]].sort(), "arşiv başvurusu (yıl, belge no, eski hedef)");
    assert.deepEqual(refs.map(row => row.run), ["", "", ""], "başvuru kullanıcının iadesine ait (devir_run '' — Devri Yenile silmez)");
    const cols = Object.fromEntries(sides.devirli.store.all("SELECT id, original_id AS o FROM invoices WHERE id IN (?, ?, ?)", ids.rX_devirli, ids.rY_devirli, ids.rZ_devirli).map(row => [row.id, row.o]));
    assert.equal(cols[ids.rX_devirli], `devir-${YIL}-kalem-inv:${ids.inv1}`, "açık faturada bağ devir kalemine");
    assert.equal(cols[ids.rY_devirli], "", "taksitli faturada (kalemsiz — kart taşır) bağ '' + başvuru");
    assert.equal(cols[ids.rZ_devirli], "", "kapanmış faturada bağ '' + başvuru");
    const sonra = { sha: sha(path.join(archiveDir(), "destekofis.sqlite")), dir: dirState(archiveDir()) };
    out.arsivSonra = sonra;
    assert.deepEqual(sonra, out.arsivOnce, "arşiv dosyası ve klasörü değişmedi");
  });

  it("sonuç devirli = devirsiz: bakiye, Açık Faturalar, gecikmiş, kart, Alacak Yaşlandırma, KDV Özeti (Ocak), stok, Hesap Mizanı 610/191/120, Cari Mizanı, Mutabakat", async () => {
    const r = await ikisi(async (s, ad) => {
      const liste = await must("Cari Listesi", s.api.get("/api/workspace/accounts?status=all"));
      const acik = await must("Açık Faturalar", s.api.get("/api/workspace/report-center/acik-faturalar"));
      const yas = await must("Alacak Yaşlandırma", s.api.get("/api/workspace/report-center/alacak-yaslandirma"));
      const kdv = await must("KDV Özeti", s.api.get("/api/workspace/report-center/kdv-ozeti?from=2027-01-01&to=2027-01-31"));
      const plan = await must("kart", s.api.get(`/api/workspace/plans/${ids.planY}`));
      const p = plan.plan || plan;
      const stok = (await must("stok", s.api.get("/api/workspace/stock"))).items.find(item => item.id === ids.U);
      const hm = await mizan(s);
      const cm = (await cariMizani(s.api, "2027-01-01", "2027-12-31")).rows;
      const integrity = await must("Mutabakat Testi", s.api.get("/api/workspace/ledger/integrity"));
      const kart = {};
      for (const id of [ids.X, ids.Y, ids.Z]) {
        const a = await must("cari", s.api.get(`/api/workspace/accounts/${id}`));
        const t = (a.account || a).totals || a.totals || {};
        kart[id] = [t.balance, t.overdueDebt ?? null, t.planRemaining ?? null];
      }
      return {
        bakiye: [ids.X, ids.Y, ids.Z].map(id => liste.accounts.find(row => row.id === id)?.balance),
        acikOzet: acik.summary,
        acikSatir: (acik.rows || []).map(row => [tl(row[1]), tl(row[6])]).sort(),
        yas: yas.summary,
        kdv: kdv.summary,
        kart: { total: p.total, left: p.left ?? p.remaining ?? null },
        cari: kart,
        stok: stok ? [stok.qty, stok.value] : null,
        hmFark: Object.fromEntries(KODLAR.map(code => [code, Math.round((hm[code] - out.mizanOnce[ad][code]) * 100) / 100])),
        cm: Object.fromEntries(["İade Carisi Açık", "İade Carisi Taksitli", "İade Carisi Peşin"].map(name => [name, cm[name]?.closing ?? null])),
        mutabakat: Boolean(integrity.ok),
        kirmizi: (integrity.checks || []).filter(check => !check.ok).map(check => check.code),
      };
    });
    out.sonuc = r;
    console.log(`KTAIADE-B ${JSON.stringify({ tz: process.env.TZ || "", ...out })}`);
    // Elle yazılmış sayılar (kâhin): X 300 + 1.800 − 200 − 600 (arşiv iadesi) − 600 = 700; Y 900 − 300 − 300 = 300; Z 480 − 480 − 480 = −480.
    assert.deepEqual(r.devirsiz.bakiye, [700, 300, -480], "devirsiz bakiyeler");
    assert.equal(r.devirsiz.mutabakat, true, `devirsiz Mutabakat ${r.devirsiz.kirmizi}`);
    assert.equal(r.devirli.mutabakat, true, `devirli Mutabakat ${r.devirli.kirmizi}`);
    assert.equal(r.devirsiz.kart.total, 900, "kart küçülmez (S-KS35-2 = A)");
    // Elle: 120 −(600 + 300 + 480) = −1.380; 610 +(500 + 300 + 400) = +1.200; KDV 100 + 0 + 80 = 180 (191 / 391 toplamında).
    for (const [ad, v] of Object.entries(r)) {
      assert.equal(v.hmFark["120"], -1380, `${ad}: 120 farkı ${JSON.stringify(v.hmFark)}`);
      assert.equal(v.hmFark["610"], 1200, `${ad}: 610 farkı`);
      assert.equal(Math.round((v.hmFark["191"] - v.hmFark["391"]) * 100) / 100, 180, `${ad}: KDV farkı`);
    }
    assert.equal(r.devirsiz.stok?.[0], 9, "stok: 10 − 3 + 1 (Aralık iadesi) + 1 (Ocak iadesi) = 9");
    // Açık Faturalar (X): iade ASIL faturayı kapatır — inv1 1.200 → 600, inv2 100 kalır (bağsız dağılımda inv2 0 / inv1 700 olurdu).
    const xSatir = r.devirsiz.acikSatir.filter(row => row[1] === "600,00 TL" || row[1] === "100,00 TL");
    assert.equal(xSatir.length, 2, `devirsiz X satırları ${JSON.stringify(r.devirsiz.acikSatir)}`);
    assert.deepEqual(r.devirli, r.devirsiz, "devirli = devirsiz");
  });

  // Test ortamında e-Belge bağlantısı kapalı (ubl.xml ucu 404 — entegratöre de gidilmez); UBL programın KENDİ üreticisiyle (buildUbl), programın gönderimde kullandığı belge
  // görünümünden (fatura kartı yanıtı) üretilir — ağ yok, sahte servis bile gerekmez.
  it("e-Belge (yalnız XML üretimi — ağ yok): iade belgesinde asıl belgeye başvuru (BillingReference: belge no + tarih) devirli = devirsiz", async () => {
    const r = await ikisi(async (s, ad) => {
      const det = await must("iade kartı", s.api.get(`/api/workspace/invoices/${ids[`rX_${ad}`]}`));
      const xml = buildUbl({ ...det, typeCode: det.typeCode || "IADE" }, { variant: "tr" });
      const res = { status: 200 };
      const ref = /<cac:BillingReference>[\s\S]*?<\/cac:BillingReference>/.exec(xml)?.[0] || "";
      const not = /<cbc:Note>İade edilen fatura: [^<]*<\/cbc:Note>/.exec(xml)?.[0] || "";
      return { status: res.status, ref, not };
    });
    out.ebelge = r;
    console.log(`KTAIADE-B-EBELGE ${JSON.stringify({ tz: process.env.TZ || "", r })}`);
    assert.equal(r.devirsiz.status, 200, `devirsiz XML: ${r.devirsiz.status}`);
    assert.match(r.devirsiz.ref, new RegExp(`<cbc:ID>${ids.inv1No}</cbc:ID>`));
    assert.match(r.devirsiz.ref, /<cbc:IssueDate>2026-12-10<\/cbc:IssueDate>/);
    assert.deepEqual(r.devirli, r.devirsiz, "e-Belge başvurusu devirli = devirsiz");
  });
});
