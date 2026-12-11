// hayalet6 (11.12.2026 ~12:40 UTC; ana oturum, ders 6 / 40): KEŞİF ÖLÇÜMÜ — kilitli hâlde (kilit değişmeden) kartın formda ÖNERDİĞİ sıradaki taksit / tutar ve 'Fazlasını Avans Yaz' (overpay) ile
// kalanı aşan tahsilatın sonucu — yeni (4a40408b3) ↔ v2.5.1 (gerçek kod). B3: kart tahsilatı yok, iade 300; B2: 10.12 kart tahsilatı 300, iade 600. v2.5.1'in sayıları ud4586e'nin beklenen sayılarıdır.
// Geri kalan düzen hayalet3 / hayalet5'ten AYNEN (yalnız VERI ve son adım değişti).
// hayalet2'nin başlığı (AYNEN): 2.5.2 ud4586d — ANA OTURUM YENİDEN KOŞUSU (ders 6, 16, 17; BM-SURE-1; 11.12.2026): S-UD4586-3 = A (BM-SORU-38) — kilit KALDIRILINCA / GERİ ALININCA / YENİDEN KONUNCA kart
// güncel kilide göre yeniden kurulur mu? Hücre = (veri, yazan kod, okuyan kod) × kilit eylemi. yeni = ajanın commit'i (ağacın kendi kodu); onceki = e8f58a955 (hayaletli aday);
// v251 = v2.5.1 (gerçek kod); goc = veriyi onceki yazar + kilit eylemi (hayalet oluşur), yeni kod AYNI veriyle açılır (açılış onarımı). Beklenen sayılar ayrı denetleyicide
// (denetle.py; kararlardan ve 2.5.1'den — kodu görmeden önce yazıldı). Yardımcılar test/ud4586b-iade-kart-252.test.mjs'ten (e8f58a955) AYNEN. Lisans servisi yok (ders 30).
import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { describe, it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { CURRENT, bootVersion, tagsAvailable } from "./guvenilirlik/surumler.mjs";
import { K as KESIM } from "./fixtures/devir-d4b1-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";
import { removeTestDir } from "./helpers.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const NOW = { time: process.env.HAYALET_NOW || "2027-03-15T10:00:00+03:00", fixed: true };
// d79 (kta2-d81 testindeki gibi): saat AKAR — kilidin ve kayıtların yazım anları sıralı (sabit saatte aynı an; kilit geçmişi okuması kta2 testinin koşuluyla aynı olsun).
const NOW_AKAN = { time: "2027-01-15T10:00:00+03:00" };
const ESKI = "v2.5.1";
const ESKI_VAR = tagsAvailable([ESKI]);
const kurus = value => Math.round((Number(value) || 0) * 100);
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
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
const sale = (api, C, date, amount, qty = 1, name = "Eski Hizmet") =>
  okOf(`fatura ${date}`, api.post("/api/workspace/invoices", { kind: "sale", accountId: C, issueDate: date, lines: [{ name, qty, unitPrice: amount, discountRate: 0, vatRate: 0 }], payment: { ...pay, rest: "open" }, force: true, cashForce: true }));
const cariTahsilat = (api, C, date, amount) =>
  okOf(`bağsız tahsilat ${date}`, api.post(`/api/workspace/accounts/${C}/entries`, { kind: "in", amount: String(amount), date, method: "cash", cashForce: true, similarOk: true, note: "bağsız" }));

// Veriyi kurar. tahsil: kart tahsilatları (10.12); bagsiz: [[gün, tutar]] carinin bağsız tahsilatları (kilitli dönemde); diger: eski borç D (01.11) tutarı; sonra: [[gün, tutar]] kilitten SONRA
// açılan açık hesap faturaları; adet: iadenin adedi; taksit: kartın taksit sayısı (adet × 300); lockFirst: kilit iadeden ÖNCE (false → iade kilitsiz yazılır, kilit sonra); iadeAdet0: Düzenle
// adımı için ilk adet (verilirse iade önce bu adetle yazılır).
async function kur(api, { tahsil = [300], bagsiz = [], diger = 0, sonra = [], adet = 3, taksit = 3, lockFirst = true, iade = true, odeme = {}, onceIade = null } = {}) {
  const ids = {};
  ids.C = (await okOf("cari", api.post("/api/workspace/accounts", { name: "Kart İade Kilit Aşan", type: "customer", registeredOn: "2026-10-01" }))).id;
  if (diger) ids.D = (await sale(api, ids.C, "2026-11-01", diger)).id;
  const f = await okOf("taksitli fatura", api.post("/api/workspace/invoices", {
    kind: "sale", accountId: ids.C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: taksit, unitPrice: 300, discountRate: 0, vatRate: 0 }],
    payment: { ...pay, rest: "installments", installments: { count: taksit, firstDue: "2027-02-01" } }, force: true, cashForce: true,
  }));
  ids.F = f.id;
  ids.P = f.planId || f.plan?.id;
  assert.ok(ids.P, "faturanın kendi kartı açıldı");
  ids.line = f.lines?.[0]?.id || (await okOf("fatura", api.get(`/api/workspace/invoices/${ids.F}`))).lines[0].id;
  for (const amount of tahsil) await okOf("kart tahsilatı", api.post(`/api/workspace/plans/${ids.P}/entries`, { kind: "in", amount: String(amount), method: "cash", date: "2026-12-10", cashForce: true }));
  for (const [date, amount] of bagsiz) await cariTahsilat(api, ids.C, date, amount);
  if (lockFirst) await lockTo(api, "2026-12-31");
  ids.G = [];
  for (const [date, amount] of sonra) ids.G.push((await sale(api, ids.C, date, amount, 1, "Sonraki Hizmet")).id);
  if (onceIade) await onceIade(ids);
  if (!iade) return ids;
  ids.R = await iadeYaz(api, ids, adet, odeme);
  if (!lockFirst) await lockTo(api, "2026-12-31");
  return ids;
}
const iadeYaz = async (api, ids, adet, odeme = {}) =>
  (await okOf("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: ids.C, originalId: ids.F, issueDate: "2027-01-10", lines: [{ originLineId: ids.line, qty: adet }], payment: odeme, force: true, cashForce: true }))).id;
// Okuma: veri tabanı (kartın toplamı, taksitleri) + taksit kartı (API) + fatura kartları + cari kartı + Alacak Yaşlandırma (carinin satırı).
async function oku(api, store, ids) {
  const plan = await okOf("kart", api.get(`/api/workspace/plans/${ids.P}`));
  const totals = plan.totals || plan.plan?.totals || {};
  const items = plan.items || plan.plan?.items || [];
  const open = async id => {
    const inv = await okOf("fatura", api.get(`/api/workspace/invoices/${id}`));
    return kurus("ownOpen" in inv ? inv.ownOpen : inv.open);
  };
  const acc = (await okOf("cari", api.get(`/api/workspace/accounts/${ids.C}`))).totals;
  return {
    db: [kurus(store.get("SELECT total FROM plans WHERE id = ?", ids.P)?.total), store.all("SELECT due_date AS d, amount FROM plan_items WHERE plan_id = ? ORDER BY due_date, seq", ids.P).map(row => `${row.d}:${kurus(row.amount)}`).join(" ")],
    kart: [kurus(totals.total), kurus(totals.paid), kurus(totals.remaining)],
    acikTaksit: items.filter(item => kurus(item.remaining) > 0).map(item => `${item.dueDate}:${kurus(item.remaining)}`).join(" "),
    bagsizPay: items.map(item => kurus(item.accountPaid)),
    f: await open(ids.F),
    d: ids.D ? await open(ids.D) : null,
    g: await Promise.all((ids.G || []).map(open)),
    bakiye: kurus(acc.balance),
    gecikmis: kurus(acc.overdueDebt),
  };
}
async function yaslandirma(api, ids) {
  const rep = await okOf("Alacak Yaşlandırma", api.get("/api/workspace/report-center/alacak-yaslandirma"));
  const row = (rep.rows || []).find(r => String(r[0]).includes("Kart İade Kilit Aşan"));
  // Hücreler biçimli metin ("1.300,00 TL") — kuruşa çevrilir.
  const tl = v => (typeof v === "number" ? kurus(v) : /TL$/.test(String(v)) ? kurus(String(v).replace(/[^\d,-]/g, "").replace(",", ".")) : v);
  return { columns: rep.columns || rep.headers || null, row: row ? row.map(tl) : null };
}
// Kart tahsilatı (12.01) girilip düzenlenir (100 → 50) — routes/plans.mjs → syncOwnCard → ownCard (kartın hedefi yeniden hesaplanır).
async function editTahsilat(api, ids) {
  const id = (await okOf("kart tahsilatı (12.01)", api.post(`/api/workspace/plans/${ids.P}/entries`, { kind: "in", amount: "100", method: "cash", date: "2027-01-12", cashForce: true }))).entryId;
  assert.ok(id, "12.01 tahsilatının kimliği");
  await okOf("kart tahsilatı düzenle", api.put(`/api/workspace/plans/${ids.P}/entries/${id}`, { kind: "in", amount: "50", method: "cash", date: "2027-01-12", note: "düzenlendi", cashForce: true }));
}
const isaret = (store, ids) => store.get("SELECT json_extract(payment_json, '$.lockAwareReturn') AS v FROM invoices WHERE id = ?", ids.R)?.v ?? null;
const TAKSIT3 = "2027-02-01:30000 2027-03-01:30000 2027-04-01:30000";

import { appendFileSync as eklemeYaz } from "node:fs";
const OUT = process.env.HAYALET_OUT;
const ONCEKI = process.env.HAYALET_ONCEKI || "e8f58a955";
const SIKI = { moneyStrict: true, gateVerify: true };
const ek = surum => (surum === CURRENT || surum === "v2.5.1" ? {} : SIKI);
const KISA = r => ({ db: r.db, kart: r.kart, acikTaksit: r.acikTaksit, f: r.f, d: r.d, bakiye: r.bakiye, gecikmis: r.gecikmis });
const onarimOzet = ctx => Object.fromEntries(Object.entries(ctx || {}).filter(([k]) => /repair/i.test(k)).map(([k, v]) => [k, v && typeof v === "object"
  ? Object.fromEntries(Object.entries(v).map(([kk, vv]) => [kk, Array.isArray(vv) ? vv.length : vv && typeof vv === "object" ? "nesne" : vv])) : v]));
// x1: kilitten SONRA, iadeden ÖNCE kart tahsilatı 100 (12.01). K2-isaretsiz: iade kilitsiz yazılır, kilit sonra (S-K4B4-1 = A — işaret yok, kilit eylemi kartı değiştirmez).
const VERI = [["B3", { diger: 1000, tahsil: [], adet: 1 }], ["B2", { diger: 1000 }]];
const EYLEM = [["yok", []]];
const HUCRE = [];
for (const [vAd, opts] of VERI) {
  HUCRE.push([vAd, opts, "yeni", CURRENT, CURRENT], [vAd, opts, "v251", "v2.5.1", "v2.5.1"]);
}
describe("ana oturum — hayalet6: yeniden kilitte taksit dağılımı ve gecikmiş; kilitli kartta K8 (yeni ↔ onceki ↔ son aday ↔ v2.5.1)", () => {
  for (const [vAd, opts, ad, yazan, okuyan] of HUCRE) for (const [eAd, gunler] of EYLEM) {
    it(`${ad} · ${vAd} · ${eAd}`, { timeout: 300_000 }, async t => {
      const root = mkdtempSync(path.join(tmpdir(), "hayalet6-"));
      const dirs = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups") };
      try {
        let ids;
        const satir = { surum: ad, veri: vAd, eylem: eAd, tz: process.env.TZ || "" };
        const a = await bootVersion(yazan, { ...dirs, now: NOW, integrityScan: false, ...ek(yazan) });
        try {
          const api = await a.login();
          const tahsilat12 = async i => okOf("12.01 kart tahsilatı", api.post(`/api/workspace/plans/${i.P}/entries`, { kind: "in", amount: "100", method: "cash", date: "2027-01-12", cashForce: true }));
          const { x1, ...kurOpts } = opts;
          ids = await kur(api, { ...kurOpts, ...(x1 ? { onceIade: tahsilat12 } : {}) });
          satir.isaret = isaret(a.app.store, ids);
          satir.kilitli = KISA(await oku(api, a.app.store, ids));
          for (const gun of gunler) await lockTo(api, gun);
          satir.kilitSonrasi = KISA(await oku(api, a.app.store, ids));
        } finally {
          await a.close();
        }
        const b = await bootVersion(okuyan, { ...dirs, now: NOW, integrityScan: false, ...ek(okuyan) });
        try {
          const api = await b.login();
          satir.acilisSonrasi = KISA(await oku(api, b.app.store, ids));
          satir.onarim = onarimOzet(b.app.context);
          // Son adım (okumalardan SONRA): (1) kartın ayrıntısında formun önerdiği sıradaki taksit (next) ve taksitlerin kendi kalanı (ownRemaining);
          // (2) 12.01'de kalanı aşan tahsilat 'Fazlasını Avans Yaz' ile (overpay: true; yönetici) — B3 700, B2 100 — yanıt ve sonraki sayılar.
          const pd = await okOf("kart ayrıntısı", api.get(`/api/workspace/plans/${ids.P}`));
          const kalem = pd.items || pd.plan?.items || [];
          satir.oneri = { next: pd.next ?? pd.plan?.next ?? null, ownNext: pd.ownNext ?? pd.plan?.ownNext ?? null, ownRemaining: kalem.map(item => `${item.dueDate}:${kurus(item.ownRemaining ?? item.remaining)}`).join(" ") };
          const tutar = vAd === "B3" ? "700" : "100";
          const dene = await api.post(`/api/workspace/plans/${ids.P}/entries`, { kind: "in", amount: tutar, method: "cash", date: "2027-01-12", cashForce: true, overpay: true });
          const d = dene.data || {};
          const e = typeof d.error === "object" && d.error ? d.error : {};
          satir.avans = { tutar, status: dene.status, code: d.code ?? e.code ?? null, remaining: d.remaining ?? e.remaining ?? null, ileti: String(e.message ?? d.error ?? d.message ?? "").slice(0, 160) };
          if (dene.status >= 200 && dene.status < 300) {
            satir.avans.sonra = KISA(await oku(api, b.app.store, ids));
            const pd2 = await okOf("kart ayrıntısı", api.get(`/api/workspace/plans/${ids.P}`));
            satir.avans.kartTotals = pd2.totals || pd2.plan?.totals || null;
          }
        } finally {
          await b.close();
        }
        t.diagnostic(JSON.stringify(satir));
        if (OUT) eklemeYaz(OUT, JSON.stringify(satir) + "\n");
      } finally {
        rmSync(root, { recursive: true, force: true });
      }
    });
  }
});
