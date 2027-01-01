// 2.5.4 para turlarının (D1b, D1, D5, P1 EKİ, D4) ortak yardımcıları: akan sahte saat ve BİR dosyanın işlemleri — yalnız programın kendi API'si.
// Her isteğin yanıt kodu okunur (ders 3). Kendiliğinden yanıtlanan sorular (ders 34): force (fatura uyarıları), cashForce (kasa eksiye düşer), similarOk (benzer kayıt) — hiçbiri bu testlerin konusu değildir.
import assert from "node:assert/strict";
import { at } from "./devir-d4b2-ortak.mjs";

const bos = { cash: [], cheques: [], endorse: [] };
export const acik = { rest: "open" };
export const taksit = (count, cash = []) => ({ cash, rest: "installments", installments: { count, firstDue: "2027-02-01", everyMonths: 1 } });
export const kurus = value => Math.round((Number(value) || 0) * 100);
/** Rapor hücresindeki tutar ("3.600,00 TL") → kuruş. */
export const hucreKurus = text => kurus(String(text ?? "").replace(/\./g, "").replace(",", ".").replace(/[^\d.-]/g, ""));
/**
 * Raporun satırları KARŞILAŞTIRMA için sabit sütun sırasıyla. Taksit Kartları'nda kapanış sütunları (2.5.8, ET-44) yalnız listedeki bir kartta böyle tutar varsa gelir; başka müşterinin iadesi bu
 * müşterinin satırını farklı göstermesin. Karşılaştırmanın bilmediği yeni bir sütun burada durur (sessizce atlanmaz). Öbür raporlar olduğu gibi.
 */
const KAPANIS = ["İade / Değersiz ile Kapanan", "İndirim", "Alacak Yaz ile Kapanan", "Alış ile Kapanan"];
export const raporSatirlari = (id, { headers, rows }) => {
  if (id !== "taksit-kartlari") return rows;
  const at = ad => headers.indexOf(ad);
  assert.deepEqual([at("Toplam"), at("Ödenen")], [5, 6], `Taksit Kartları sütunları: ${headers.join(", ")}`);
  assert.deepEqual(headers.slice(7, at("Kalan")).filter(ad => !KAPANIS.includes(ad)), [], "Taksit Kartları'nda karşılaştırmanın bilmediği sütun");
  return rows.map(row => [...row.slice(0, 7), ...KAPANIS.map(ad => (at(ad) < 0 ? "" : row[at(ad)])), ...row.slice(at("Kalan"))]);
};
/** Taksit Kartları satırının parçaları (kuruş): [Toplam, Ödenen + kapanışlar + Kalan] — ikisi eşit olmalı. */
export const kartSatiriTutar = row => [hucreKurus(row[5]), row.slice(6, 8 + KAPANIS.length).reduce((q, hucre) => q + hucreKurus(hucre), 0)];
/** Kapanış sütunları olmayan eski sürümle karşılaştırılacak satır. */
export const kapanissiz = row => row.toSpliced(7, KAPANIS.length);

/** Akan sahte saat (yerel 10:00 — her saat diliminde aynı gün): gün değişir, gün içinde gerçek süre akar (aynı günün kayıtları yazım sırasını korur). */
export function saat(ilk) {
  let gun = ilk;
  let t0 = Date.now();
  return { now: () => new Date(new Date(`${gun}T10:00:00`).getTime() + (Date.now() - t0)), gun: yeni => { gun = yeni; t0 = Date.now(); } };
}

/** Bir dosyanın işlemleri. Tutarlar TL; okumalar kuruş. adres: isteğin adresi (varsayılan şirketin kendi dosyası; Devri Yenile'nin düzeltme oturumunda arşiv adresi). */
export function islemler(api, company, adres = url => at(url, company)) {
  const ok = async (ad, promise) => {
    const res = await promise;
    assert.ok(res.status >= 200 && res.status < 300, `${ad}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
    return res.data;
  };
  const w = url => adres(`/api/workspace/${url}`);
  const satir = (qty, unitPrice = 300) => ({ name: "Hizmet", qty, unitPrice, discountRate: 0, vatRate: 0 });
  const belge = (C, issueDate, qty, payment, { fiyat, kind, vade }) => ({
    kind, accountId: C, issueDate, ...(kind === "purchase" ? { number: `A${String(C).slice(-12)}-${issueDate}` } : {}),
    lines: [satir(qty, fiyat)], payment: { ...bos, ...payment, ...(vade ? { dueDate: vade } : {}) }, force: true, cashForce: true,
  });
  return {
    api, company, ok, w,
    cari: async (name, type = "customer") => (await ok("cari", api.post(w("accounts"), { name, type }))).id,
    fatura: async (C, issueDate, qty, payment, { fiyat = 300, kind = "sale", vade = "" } = {}) => {
      const f = await ok(`fatura ${issueDate}`, api.post(w("invoices"), belge(C, issueDate, qty, payment, { fiyat, kind, vade })));
      const okunan = await ok("fatura oku", api.get(w(`invoices/${f.id}`)));
      return { id: f.id, line: okunan.lines[0].id, kind, fiyat, no: okunan.number };
    },
    /** Kesilmiş faturanın düzeltilmesi (Düzenle): aynı belge, yeni vade. */
    vadeDegistir: (C, f, issueDate, qty, payment, vade) => ok("fatura düzenle", api.post(w(`invoices/${f.id}/edit`), belge(C, issueDate, qty, payment, { fiyat: f.fiyat, kind: f.kind, vade }))),
    /** f.arsiv: devirden sonra asıl fatura arşivdedir; iade onu 'arsiv:<yıl>:<fatura>' kimliğiyle gösterir. */
    iade: async (C, f, issueDate, qty) => (await ok(`iade ${issueDate}`, api.post(w("invoices"), { kind: `${f.kind}_return`, accountId: C, originalId: f.arsiv || f.id, issueDate, lines: [{ originLineId: f.line, ...satir(qty, f.fiyat) }], payment: { ...bos, rest: "open" }, force: true, cashForce: true }))).id,
    kayit: (C, kind, amount, date, ek = {}) => ok(`${kind} ${date}`, api.post(w(`accounts/${C}/entries`), { kind, amount: String(amount), date, note: `${kind} ${amount}`, method: "cash", similarOk: true, cashForce: true, ...ek })),
    supheli: (C, amount, date) => ok("şüpheli", api.post(w(`accounts/${C}/doubtful`), { amount: String(amount), date, reason: "other" })),
    /** Değersiz Alacak Yaz — carinin ilk açık şüpheli kaydından. */
    degersiz: async (C, amount, date) => {
      const { records } = await ok("şüpheli kayıtlar", api.get(w(`accounts/${C}/doubtful`)));
      return ok("değersiz", api.post(w(`accounts/${C}/doubtful/${records.find(row => row.status === "open").id}/write-off`), { amount: String(amount), date }));
    },
    /** Kesilmiş belgenin iptali. */
    iptal: faturaId => ok("fatura iptali", api.post(w(`invoices/${faturaId}/cancel`), { reason: "vazgeçildi", force: true, cashForce: true, stockForce: true })),
    kilit: gun => ok(`Dönem Kilidi ${gun || "kalkar"}`, api.put(at("/api/admin/period-lock", company), { lockedUntil: gun, force: true })),
    /** Elle açılan taksit kartı (kendi borcu). */
    kart: async (C, registeredOn, total, count, firstDue, coversBalance = false) => {
      const kart = await ok("kart", api.post(w("plans"), { name: "Kart", registeredOn, total: String(total), accountId: C, mode: "auto", count: String(count), firstDue, coversBalance }));
      return kart.id ?? kart.plan.id;
    },
    /** Mevcut Borcu Taksitlendir kartı: carinin bugünkü borcunu taksitlere bölen kart (yeni borç doğurmaz). */
    borcKarti(C, registeredOn, total, count, firstDue) { return this.kart(C, registeredOn, total, count, firstDue, true); },
    /** Kartın taksitleri "ödenen + iade → kalan" (kuruş) ve kartın Kalan'ı. */
    taksitler: async planId => {
      const { items, totals } = await ok("kart oku", api.get(w(`plans/${planId}`)));
      return { satirlar: items.map(item => `${kurus(item.amount) - kurus(item.remaining)}→${kurus(item.remaining)}`), kendi: items.map(item => kurus(item.ownRemaining ?? item.remaining)), kalan: kurus(totals.remaining), toplam: kurus(totals.total) };
    },
    /** Karttan Taksit Tahsilatı; kart verilmezse carinin tek kartından. */
    karttan: async (C, amount, date, planId = "") => {
      const id = planId || (await ok("cari oku", api.get(w(`accounts/${C}`)))).plans[0].id;
      return ok(`karttan ${date}`, api.post(w(`plans/${id}/entries`), { kind: "in", amount: String(amount), method: "cash", date, similarOk: true, cashForce: true }));
    },
    /** Mahsup Et: satış faturası ↔ alış faturası (ya da devirle gelen kalem — counterType "entry"). */
    mahsup: (faturaId, counterType, counterId, amount, date) => ok("Mahsup Et", api.post(w(`invoices/${faturaId}/offsets`), { counterType, counterId, amount: String(amount), date })),
    oku: async C => {
      const cari = await ok("cari oku", api.get(w(`accounts/${C}`)));
      const kartlar = [];
      for (const kart of cari.plans || []) {
        const { totals } = await ok("kart oku", api.get(w(`plans/${kart.id}`)));
        kartlar.push([kurus(totals.total), kurus(totals.paid), kurus(totals.returned), kurus(totals.remaining)].join("/"));
      }
      const t = cari.totals;
      return { bakiye: kurus(t.balance), gecikmis: [kurus(t.overdueDebt), kurus(t.overdueCredit ?? t.overduePayable)].join("/"), supheli: kurus(t.doubtfulQueue), kart: kartlar.join(" ") || "yok" };
    },
    /** Cari kartının hareketleri (ekranda görünen): [gün, açıklama, borç, alacak]. */
    hareketler: async C => (await ok("cari oku", api.get(w(`accounts/${C}`)))).ledger.map(line => [line.date, line.note, kurus(line.debit), kurus(line.credit)]),
    rapor: (id, sorgu = "") => ok(id, api.get(w(`report-center/${id}${sorgu ? `?${sorgu}` : ""}`))),
    /** Açık Faturalar raporu: satış satırları ({ no, vade, gun, tutar, kalan }), 'Açık Alacak' özeti ve raporun notları. */
    acikFaturalar: async (C = "") => {
      const r = await ok("Açık Faturalar", api.get(w(`report-center/acik-faturalar${C ? `?account=${C}` : ""}`)));
      const sutun = ad => { const i = r.headers.indexOf(ad); assert.ok(i >= 0, `sütun yok: ${ad} (${r.headers.join(" · ")})`); return i; };
      const [vade, no, taraf, gun, tutar, kalan] = ["Vade", "Fatura No", "Taraf", "Fatura Tarihi", "Fatura Tutarı", "Kalan"].map(sutun);
      return {
        satirlar: r.rows.filter(row => row[taraf] === "Alacak (Satış)").map(row => ({ no: row[no], vade: row[vade], gun: row[gun], tutar: hucreKurus(row[tutar]), kalan: hucreKurus(row[kalan]) })),
        acikAlacak: hucreKurus((r.summary.find(([ad]) => ad === "Açık Alacak") || [])[1]), notlar: r.notes || [],
      };
    },
    /** + Tahsilat → 'Kapatılacak Fatura' listesi (ekranın sorgusu ve süzgeciyle: taksitli fatura kendi kartından kapanır, burada seçilmez): yaşayan faturalar + devirle gelen fatura kalemleri. */
    secici: async (C, side = "sale") => {
      const r = await ok("Kapatılacak Fatura", api.get(w(`invoices?tab=all&status=issued&pay=open&side=${side}&account=${C}&limit=200`)));
      return [...(r.invoices || []).filter(row => !row.planId), ...(r.devirKalemleri || [])].map(row => ({ id: row.id, no: row.number, kalan: kurus(row.remaining ?? row.open) }));
    },
    /** Mizanda bir hesabın bakiyesi (kuruş). */
    hesap: async kod => kurus(((await ok("mizan", api.get(w("ledger")))).trial.accounts.find(row => String(row.code) === kod) || {}).balance),
    mutabakat: async ad => {
      const sonuc = await ok("Mutabakat Testi", api.get(w("ledger/integrity")));
      assert.ok(sonuc.checks.length > 10, `${ad}: denetim listesi dolu (${sonuc.checks.length})`);
      assert.equal(sonuc.ok, true, `${ad}: mutabakat bozuk ${JSON.stringify(sonuc.checks.filter(item => item.ok === false)).slice(0, 900)}`);
    },
  };
}
