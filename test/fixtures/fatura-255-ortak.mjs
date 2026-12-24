// 2.5.5 fatura-1 testlerinin ortak yardımcısı: BİR veri dosyası, duran sahte saat (her yazımdan önce 1 dakika ilerler — aynı ana düşen iki kayıtta sıra testi dişsizdir) ve programın kendi API'si.
// Her isteğin yanıt kodu okunur (ders 3). Kendiliğinden yanıtlanan sorular (ders 34): force (fatura uyarıları), cashForce, similarOk, stockForce — hiçbiri bu testlerin konusu değildir.
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { bootVersion, CURRENT } from "../guvenilirlik/surumler.mjs";

const bos = { cash: [], cheques: [], endorse: [] };
export const kurus = value => Math.round((Number(value) || 0) * 100);
/** Rapor hücresi ("−1.000,00 TL") → kuruş. */
export const hucre = text => kurus(String(text ?? "").replace(/\./g, "").replace(",", ".").replace("−", "-").replace(/[^\d.-]/g, ""));
export const klasor = () => {
  const root = mkdtempSync(path.join(tmpdir(), "destekofis-test-"));
  return { root, dataDir: path.join(root, "data"), backupDir: path.join(root, "backups") };
};

/** surum: CURRENT ya da etiket (o sürümün gerçek kodu). yer: klasor() sonucu; aynı yer ikinci kez açılırsa önceki sürümün verisi sürer. */
export async function dosyaAc(gun, { surum = CURRENT, yer = klasor(), ...overrides } = {}) {
  const srv = await bootVersion(surum, { ...yer, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" }, now: { time: `${gun}T09:00:00`, fixed: true }, ...overrides });
  const api = await srv.login();
  const D = islemler(srv.app, api);
  return Object.assign(D, { srv, yer, surum, close: () => srv.close() });
}

export function islemler(app, api, { adres = url => url } = {}) {
  const w = url => adres(`/api/workspace/${url}`);
  const now = app.config.now;
  const bodies = new Map();
  const ok = async (ad, promise) => {
    const res = await promise;
    assert.ok(res.status >= 200 && res.status < 300, `${ad}: ${res.status} ${JSON.stringify(res.data).slice(0, 500)} ${res.error || ""}`);
    return res.data;
  };
  const tik = () => now.advance({ minutes: 1 });
  const D = {
    app, api, ok, w, tik, bodies,
    saat: now,
    /** İş günü değişir (yerel 09:00). */
    gun: yeni => now.set(`${yeni}T09:00:00`),
    oku: url => ok(url, api.get(w(url))),
    yaz: async (ad, url, body = {}, yol = "post") => { tik(); return ok(ad, api[yol](w(url), body)); },
    /** Reddi beklenen istek: { status, code, error }. */
    dene: async (url, body = {}, yol = "post") => { tik(); const res = await api[yol](w(url), body); return { status: res.status, code: res.code ?? res.data?.code, error: res.error ?? res.data?.error, data: res.data }; },
    satirlar: (sql, ...args) => app.db.prepare(sql).all(...args),
    cari: async (name, type = "customer") => (await D.yaz("cari", "accounts", { name, type })).id,
    urun: async (name, ek = {}) => (await D.yaz("ürün", "stock", { name, unit: "Adet", ...ek })).id,
    /** Belge: lines ya da { net, kdv } ile tek hizmet satırı. */
    fatura: async (C, issueDate, { kind = "sale", net = 0, kdv = 0, qty = 1, lines = null, payment = {}, vade = "", ...ek } = {}) => {
      const body = {
        kind, accountId: C, issueDate, ...(kind === "purchase" ? { number: `A${String(D.sayac += 1).padStart(6, "0")}` } : {}),
        lines: lines || [{ name: "Hizmet", qty, unitPrice: net / qty, discountRate: 0, vatRate: kdv }],
        payment: { ...bos, rest: "open", ...payment, ...(vade ? { dueDate: vade } : {}) }, force: true, cashForce: true, ...ek,
      };
      const f = await D.yaz(`fatura ${issueDate}`, "invoices", body);
      bodies.set(f.id, body);
      return f.id;
    },
    /** Düzenle: gövde ilk kayıttaki + değişenler (açıklama, tutar, cari). */
    duzenle: async (id, degisen = {}) => {
      const eski = bodies.get(id);
      const body = { ...eski, ...degisen, payment: { ...eski.payment, ...(degisen.payment || {}) } };
      const out = await D.yaz("fatura düzenle", `invoices/${id}/edit`, body);
      bodies.set(id, body);
      return out;
    },
    fiyat: (id, unitPrice) => D.duzenle(id, { lines: [{ ...bodies.get(id).lines[0], unitPrice }] }),
    iptal: (id, ek = {}) => D.yaz("iptal", `invoices/${id}/cancel`, { reason: "vazgeçildi", force: true, cashForce: true, stockForce: true, ...ek }),
    iptalDene: (id, ek = {}) => D.dene(`invoices/${id}/cancel`, { reason: "vazgeçildi", force: true, cashForce: true, stockForce: true, ...ek }),
    sil: id => D.dene(`invoices/${id}?force=1&cashForce=1`, undefined, "del"),
    kayit: (C, kind, amount, date, ek = {}) => D.yaz(`${kind} ${date}`, `accounts/${C}/entries`, { kind, amount: String(amount), date, note: `${kind} ${amount}`, method: "cash", similarOk: true, cashForce: true, ...ek }),
    supheli: (C, amount, date) => D.yaz("şüpheli", `accounts/${C}/doubtful`, { amount: String(amount), date, reason: "other" }),
    kart: async (C, registeredOn, total, count, firstDue, coversBalance = true) => { const k = await D.yaz("kart", "plans", { name: "Kart", registeredOn, total: String(total), accountId: C, mode: "auto", count: String(count), firstDue, coversBalance }); return k.id ?? k.plan.id; },
    kilit: gun => { tik(); return ok(`Dönem Kilidi ${gun || "kalkar"}`, api.put(adres("/api/admin/period-lock"), { lockedUntil: gun, force: true })); },
    acik: async (...ids) => { const out = []; for (const id of ids) out.push(kurus((await D.oku(`invoices/${id}`)).open) / 100); return out; },
    /** Cari ekstresi: ["+1200 → 1200", "-500 → 700"] (borç artı). */
    ekstre: async C => (await D.oku(`accounts/${C}`)).ledger.map(line => { const n = kurus(line.debit) - kurus(line.credit); return `${n > 0 ? "+" : ""}${n / 100} → ${kurus(line.balance) / 100}`; }),
    stok: async item => (await D.oku(`stock/${item}`)).moves.map(m => `${m.kind === "in" ? "+" : "-"}${m.qty} → ${m.balance}`),
    /** Hesap Planı Mizanı: { "120": 6000 } (TL, borç artı); on: o günkü bakiye. */
    mizan: async (on = "") => Object.fromEntries((await D.oku(`ledger${on ? `?to=${on}` : ""}`)).trial.accounts.map(row => [row.code, kurus(row.balance) / 100])),
    rapor: (id, sorgu = "") => D.oku(`report-center/${id}${sorgu ? `?${sorgu}` : ""}`),
    /** Yevmiye: [gün, işlem, "HESAP B|A tutar"…]; madde başına bir satır. */
    yevmiye: async (from, to) => {
      const { rows } = await D.rapor("yevmiye", `from=${from}&to=${to}`);
      const out = [];
      let son = "";
      for (const [gun, islem, aciklama, hesap, borc, alacak] of rows) {
        const key = `${gun}|${islem}|${aciklama}`;
        if (key !== son) out.push([gun, islem, aciklama]);
        son = key;
        out.at(-1).push(`${hesap} ${borc ? `B ${hucre(borc) / 100}` : `A ${hucre(alacak) / 100}`}`);
      }
      return out;
    },
    /** KDV Özeti: belge satırları ve özet. */
    kdv: async (from, to) => {
      const r = await D.rapor("kdv-ozeti", `from=${from}&to=${to}`);
      return { satirlar: r.rows.map(row => `${row[0]} · ${row[1]} · ${row[5] ? hucre(row[5]) / 100 : ""}`), ozet: Object.fromEntries(r.summary.map(([ad, deger]) => [ad, hucre(deger) / 100])), altlar: Object.fromEntries((r.footers || []).map(row => [row[1] || row[0], hucre(row[5]) / 100])), notlar: r.notes || [], ham: r };
    },
    onizle: async month => { const { preview: p } = await D.oku(`tax/vat-offset?month=${month}`); return { h: p.outMinor / 100, i: p.inMinor / 100, devreden: p.carryInMinor / 100, odenecek: p.payableMinor / 100, sonraki: p.carryOutMinor / 100, uyari: p.warnings, engel: p.blocks }; },
    fisler: async () => (await D.oku("tax/vat-offset")).offsets,
    fisGeriAl: async month => D.yaz(`mahsup geri al ${month}`, `tax/vat-offset/${(await D.fisler()).find(row => row.month === month && row.status === "active").id}/reverse`),
    mahsup: month => D.yaz(`KDV mahsubu ${month}`, "tax/vat-offset", { month }),
    mutabakat: async ad => {
      const sonuc = await D.oku("ledger/integrity");
      assert.ok(sonuc.checks.length > 10, `${ad}: denetim listesi dolu (${sonuc.checks.length})`);
      assert.equal(sonuc.ok, true, `${ad}: mutabakat bozuk ${JSON.stringify(sonuc.checks.filter(item => item.ok === false)).slice(0, 900)}`);
    },
    sayac: 0,
  };
  return D;
}
