// Bağımsız ikiz motoru (dar kontrol). İşlem = { no, gun, once, tur, ...girdi, ref }. Nesneler işlem numarasıyla anılır.
const A = process.env.AGAC;
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const { boot } = await import(`${A}/test/banka-210-ortak.mjs`);
const { at } = await import(`${A}/test/fixtures/devir-d4b2-ortak.mjs`);
const { saat, kurus } = await import(`${A}/test/fixtures/para-254-ortak.mjs`);
const { previewOf } = await import(`${A}/test/fixtures/devir-d4b1-ortak.mjs`);
const { waitJob } = await import(`${A}/test/fixtures/devir-d4b2-ortak.mjs`);
const { liveOf } = await import(`${A}/test/fixtures/devir-d4c1-ortak.mjs`);
export { saat, kurus, at, boot, liveOf, previewOf, waitJob };
export const K = "2026-12-31";
const bos = { cash: [], cheques: [], endorse: [] };

export async function devret(api, company, cutoff = K) {
  const govde = { company, cutoff, option: "borc-alacak" };
  const on = await previewOf(api, govde);
  if (on.state !== "done") throw new Error(`ON IZLEME ${JSON.stringify(on.error).slice(0, 1500)}`);
  const b = await api.post("/api/admin/devir/uygula", { ...govde, previewId: on.id });
  if (b.status !== 200) throw new Error(`DEVIR RET ${JSON.stringify(b.data).slice(0, 3000)}`);
  const is = await waitJob(api, b.data.id);
  if (is.state !== "done") throw new Error(`DEVIR DURDU ${JSON.stringify(is.nedenler || is.error || is).slice(0, 4000)}`);
  return is;
}
const w = (co, u) => at(`/api/workspace/${u}`, co);
const ort = { similarOk: true, cashForce: true, force: true, stockForce: true, overpay: true };

/** Tek işlem; dönüş "tamam" | "yok" (nesne yok) | "liste" (Kapatılacak Fatura'da yok) | "ret <kod>" */
export async function uygula(c, o, i) {
  const { api, co, s } = c;
  const u = x => w(co, x);
  const n = id => o.n[id];
  const son = (r, f) => { if (r.status >= 200 && r.status < 300) { f?.(r.data); c.sonYanit = r.data; return "tamam"; } return `ret ${r.status} ${r.code || ""} ${String(r.error || "").slice(0, 150)}`; };
  const belge = (kind, x) => ({ kind, accountId: o.C, issueDate: x.tarih, ...(kind === "purchase" ? { number: `A${o.ad}-${i.no}` } : {}), lines: [{ name: "Hizmet", qty: x.tutar / 10, unitPrice: 10, discountRate: 0, vatRate: 0 }],
    payment: { ...bos, ...(x.pesin ? { cash: [{ amount: x.pesin, method: "cash" }] } : {}), ...(x.taksit ? { rest: "installments", installments: { count: x.taksit, firstDue: x.ilk, everyMonths: 1 } } : { rest: "open", ...(x.vade ? { dueDate: x.vade } : {}) }) }, force: true, cashForce: true });
  const listeden = () => seciciOku(api, co, o.C);
  const kapat = async f => { const r = await listeden(); const y = [...(r.invoices || []).filter(row => !row.planId), ...(r.devirKalemleri || [])].find(row => row.number === f.number); return y?.id; };
  const taksit = async (k, sira) => { const r = await api.get(u(`plans/${k.id}`)); const it = r.data.items || []; return it.length ? it[sira % it.length].id : null; };
  switch (i.tur) {
    case "satis": case "alis": {
      const r = await api.post(u("invoices"), belge(i.tur === "satis" ? "sale" : "purchase", i));
      if (r.status !== 200) return son(r);
      const f = (await api.get(u(`invoices/${r.data.id}`))).data;
      o.n[i.no] = { t: "fatura", id: r.data.id, line: f.lines[0].id, number: f.number, tarih: i.tarih, kind: i.tur === "satis" ? "sale" : "purchase", planId: f.planId };
      if (f.planId) o.n[`${i.no}k`] = { t: "kart", id: f.planId, tarih: i.tarih };
      return son(r);
    }
    case "satisDuzelt": { const f = n(i.ref); if (!f) return "yok"; return son(await api.post(u(`invoices/${f.id}/edit`), { ...belge(f.kind, { ...i, tarih: f.tarih }), ...(f.kind === "purchase" ? { number: f.number } : {}) }), d => { if (d.id) { f.id = d.id; f.number = d.number || f.number; f.line = d.lines?.[0]?.id || f.line; } }); }
    case "iptal": { const f = n(i.ref); if (!f) return "yok"; return son(await api.post(u(`invoices/${f.id}/cancel`), { reason: "vazgeçildi", ...ort })); }
    case "iade": { const f = n(i.ref); if (!f) return "yok"; const ars = c.devirli && c.devredildi && f.tarih <= K; return son(await api.post(u("invoices"), { kind: `${f.kind}_return`, accountId: o.C, originalId: ars ? `arsiv:2026:${f.id}` : f.id, issueDate: i.tarih, lines: [{ originLineId: f.line, name: "Hizmet", qty: i.tutar / 10, unitPrice: 10, discountRate: 0, vatRate: 0 }], payment: { ...bos, rest: "open" }, force: true, cashForce: true }), d => { o.n[i.no] = { t: "iade", id: d.id, tarih: i.tarih, kind: `${f.kind}_return` }; }); }
    case "kayit": { // tahsilat / ödeme / borç / alacak
      const g = { kind: i.yon, amount: String(i.tutar), date: i.tarih, note: `n${i.no}`, method: "cash", similarOk: true, cashForce: true, ...(i.vade ? { dueDate: i.vade } : {}), ...(i.soz ? { expectedDate: i.soz } : {}) };
      if (i.ref) { const f = n(i.ref); if (!f) return "yok"; const id = await kapat(f); if (!id) return "liste"; g.invoiceId = id; }
      return son(await api.post(u(`accounts/${o.C}/entries`), g), d => { o.n[i.no] = { t: "kayit", id: d.entryId, tarih: i.tarih }; });
    }
    case "kayitDuzelt": { const e = n(i.ref); if (!e?.id) return "yok"; const g = { ...ort }; if (i.tutar) g.amount = String(i.tutar); if (i.tarih) g.date = i.tarih; if (i.vade) g.dueDate = i.vade; if (i.bag !== undefined) { if (i.bag === "") g.invoiceId = ""; else { const f = n(i.bag); if (!f) return "yok"; const id = await kapat(f); if (!id) return "liste"; g.invoiceId = id; } } return son(await api.put(u(`accounts/${o.C}/entries/${e.id}`), g)); }
    case "kayitSil": { const e = n(i.ref); if (!e?.id) return "yok"; return son(await api.del(u(`accounts/${o.C}/entries/${e.id}?cashForce=1`)), () => { e.silindi = true; }); }
    case "geriYukle": { const e = n(i.ref); if (!e?.silindi) return "yok"; const l = (await api.get(at("/api/admin/trash", co))).data; const it = (l.items || l).find(x => x.ref === e.id || String(x.id).endsWith(e.id) || x.refId === e.id); if (!it) return `ret copte-yok ${JSON.stringify((l.items || l)[0] || {}).slice(0, 200)}`; return son(await api.post(at("/api/admin/trash/restore", co), { id: it.id, ...ort }), () => { e.silindi = false; }); }
    case "kart": {
      const elle = Array.isArray(i.taksitler);
      const r = await api.post(u("plans"), { name: `Kart ${o.ad}`, registeredOn: i.tarih, total: String(i.tutar), accountId: o.C, coversBalance: Boolean(i.mevcut), ...(elle ? { mode: "manual" } : { mode: "auto", count: String(i.adet), firstDue: i.ilk }) });
      if (r.status !== 200) return son(r);
      const id = r.data.id ?? r.data.plan?.id;
      o.n[i.no] = { t: "kart", id, tarih: i.tarih };
      if (elle) for (const [v, tt] of i.taksitler) { const q = await api.post(u(`plans/${id}/items`), { dueDate: v, amount: String(tt) }); if (q.status !== 200) return son(q); }
      return "tamam";
    }
    case "kartKayit": { const k = n(i.ref); if (!k) return "yok"; const g = { kind: i.yon, amount: String(i.tutar), method: "cash", date: i.tarih, similarOk: true, cashForce: true }; if (i.sira !== undefined) { g.itemId = await taksit(k, i.sira); if (!g.itemId) return "yok"; } return son(await api.post(u(`plans/${k.id}/entries`), g), d => { o.n[i.no] = { t: "kartKayit", id: d.entryId, k: k.id, tarih: i.tarih }; }); }
    case "kartKayitDuzelt": { const e = n(i.ref); if (!e) return "yok"; return son(await api.put(u(`plans/${e.k}/entries/${e.id}`), { amount: String(i.tutar), ...(i.tarih ? { date: i.tarih } : {}), similarOk: true, cashForce: true })); }
    case "kartKayitSil": { const e = n(i.ref); if (!e) return "yok"; return son(await api.del(u(`plans/${e.k}/entries/${e.id}?cashForce=1`)), () => { e.silindi = true; }); }
    case "dagit": { const k = n(i.ref); if (!k) return "yok"; return son(await api.post(u(`plans/${k.id}/distribute`), { count: i.adet, firstDue: i.ilk, everyMonths: 1 })); }
    case "taksitDuzelt": { const k = n(i.ref); if (!k) return "yok"; const id = await taksit(k, i.sira); if (!id) return "yok"; return son(await api.put(u(`plans/${k.id}/items/${id}`), { ...(i.vade ? { dueDate: i.vade } : {}), ...(i.tutar ? { amount: String(i.tutar) } : {}) })); }
    case "taksitSil": { const k = n(i.ref); if (!k) return "yok"; const id = await taksit(k, i.sira); if (!id) return "yok"; return son(await api.del(u(`plans/${k.id}/items/${id}`))); }
    case "taksitEkle": { const k = n(i.ref); if (!k) return "yok"; return son(await api.post(u(`plans/${k.id}/items`), { dueDate: i.vade, amount: String(i.tutar) })); }
    case "kartDurum": { const k = n(i.ref); if (!k) return "yok"; return son(await api.put(u(`plans/${k.id}`), { status: i.durum })); }
    case "kartTutar": { const k = n(i.ref); if (!k) return "yok"; return son(await api.put(u(`plans/${k.id}`), { total: String(i.tutar) })); }
    case "kartSil": { const k = n(i.ref); if (!k) return "yok"; return son(await api.del(u(`plans/${k.id}?cashForce=1`)), () => { k.silindi = true; }); }
    case "cek": return son(await api.post(u("cheques"), { direction: i.yon || "in", instrument: "cheque", accountId: o.C, amount: String(i.tutar), issueDate: i.tarih, dueDate: i.vade, serialNo: `${o.ad}-${i.no}`, bank: "Ziraat", ...(i.ref && n(i.ref) ? { invoiceId: await kapat(n(i.ref)) || "" } : {}) }), d => { o.n[i.no] = { t: "cek", id: d.id, tarih: i.tarih }; });
    case "cekIslem": { const q = n(i.ref); if (!q) return "yok"; return son(await api.post(u(`cheques/${q.id}/actions`), { action: i.islem, date: i.tarih, method: "cash", cashForce: true, similarOk: true })); }
    case "cekGeri": { const q = n(i.ref); if (!q) return "yok"; return son(await api.post(u(`cheques/${q.id}/undo`), { cashForce: true })); }
    case "mahsup": { const [a, b] = [n(i.ref), n(i.ref2)]; if (!a || !b) return "yok"; const kim = f => (c.devirli && c.devredildi && f.tarih <= K ? `arsiv:2026:${f.id}` : f.id); return son(await api.post(u(`invoices/${kim(a)}/offsets`), { counterType: "invoice", counterId: kim(b), amount: String(i.tutar), date: i.tarih }), d => { o.n[i.no] = { t: "mahsup", f: kim(a), d }; }); }
    case "supheli": return son(await api.post(u(`accounts/${o.C}/doubtful`), { amount: String(i.tutar), date: i.tarih, reason: "other" }));
    case "supheliCoz": case "degersiz": { const r = (await api.get(u(`accounts/${o.C}/doubtful`))).data; const k = (r.records || []).filter(x => x.status === "open").sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.createdAt < b.createdAt ? -1 : 1))[i.sira || 0]; if (!k) return "yok"; return son(await api.post(u(`accounts/${o.C}/doubtful/${k.id}/${i.tur === "degersiz" ? "write-off" : "release"}`), i.tur === "degersiz" ? { amount: String(i.tutar), date: i.tarih } : { date: i.tarih, reason: "other", note: "x" })); }
    default: throw new Error(i.tur);
  }
}

async function seciciOku(api, co, C) {
  const [a, b] = [(await api.get(w(co, `invoices?tab=all&status=issued&pay=open&side=sale&account=${C}&limit=200`))).data, (await api.get(w(co, `invoices?tab=all&status=issued&pay=open&side=purchase&account=${C}&limit=200`))).data];
  return { invoices: [...(a.invoices || []), ...(b.invoices || [])], devirKalemleri: [...(a.devirKalemleri || []), ...(b.devirKalemleri || [])] };
}
const sade = x => (x ? { vade: x.dueDate, kalan: kurus(x.remaining), no: x.no ?? x.seq } : null);
/** Tek carinin görünümü. */
export async function cariGor(c, o) {
  const { api, co } = c;
  const v = (await api.get(w(co, `accounts/${o.C}`))).data;
  const t = v.totals;
  const out = { bakiye: kurus(t.balance), gecikmis: kurus(t.overdueDebt), gecikenAdet: t.overdueDebtCount, gecikmeGunu: t.overdueSince, supheli: kurus(t.doubtfulQueue), soz: `${t.promiseUntil}|${t.promiseActive}`, planKalan: kurus(t.planRemaining), planGecikmis: [kurus(t.overdue), t.overdueCount, kurus(t.overdueInstallments)].join("/") };
  out.kartlar = {};
  for (const [no, k] of Object.entries(o.n)) if (k.t === "kart" && !k.silindi) {
    const r = await api.get(w(co, `plans/${k.id}`));
    if (r.status !== 200) { out.kartlar[no] = `yok ${r.status}`; continue; }
    const d = r.data;
    out.kartlar[no] = { satir: d.items.map(x => [x.no, x.dueDate, kurus(x.amount), "k" + kurus(x.remaining), "ö" + kurus(x.paid), "i" + kurus(x.returned), x.state].join(" ")), kendi: d.items.map(x => kurus(x.ownRemaining)), cariden: d.items.map(x => kurus(x.accountPaid)), top: ["remaining", "overdue", "overdueCount", "returned"].map(a => a + kurus(d.totals[a])).join(" "), bolunmemis: kurus(d.totals.unplanned), sonraki: sade(d.next), kendiSonraki: sade(d.ownNext), durum: d.state };
  }
  out.yeni = {}; // yeni yılın kendi satırlarının Kalan'ı
  for (const e of v.entries) { const m = /^n(\d+)$/.exec(e.note || ""); if (m && e.date > K) out.yeni[m[1]] = [e.kind, kurus(e.amount), kurus(e.remaining)].join(" "); }
  const { records } = (await api.get(w(co, `accounts/${o.C}/doubtful`))).data;
  out.kayitlar = (records || []).filter(r => r.status === "open").map(r => [r.date, r.remainingMinor, r.writeOff?.anyMinor].join(" ")).sort();
  const f = await seciciOku(api, co, o.C);
  out.secici = [...(f.invoices || []).filter(r => !r.planId).map(r => [r.number, kurus(r.remaining ?? r.open)]), ...(f.devirKalemleri || []).map(r => [r.number, kurus(r.remaining ?? r.open)])].map(x => x.join(" ")).sort();
  // satır toplamı = Gecikmiş + vadesi gelmemiş: cari kartının görünen kalanları
  return out;
}
/** Bütün ekranlar: { cari adı → alan } + genel */
export async function ekranlar(c, O) {
  const { api, co } = c;
  const g = async u => { const r = await api.get(w(co, u)); if (r.status !== 200) throw new Error(`${u}: ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`); return r.data; };
  const out = Object.fromEntries(Object.keys(O).map(k => [k, {}]));
  const adi = metin => /C(\d+)_/.exec(String(metin))?.[1];
  const ekle = (ad, no, x) => { if (no !== undefined && out[no]) (out[no][ad] ||= []).push(x); };
  for (const a of (await g("accounts?limit=500&status=all")).accounts) ekle("liste", adi(a.name), { bakiye: kurus(a.balance), planKalan: kurus(a.planRemaining), gecikmis: kurus(a.overdue), adet: a.overdueCount, taksitGecikmis: kurus(a.overdueInstallments), tAdet: a.overdueInstallmentCount, sonraki: sade(a.next), supheli: a.doubtfulOpen });
  const vt = await g("overview/vade-takip?preset=all&from=2020-01-01&to=2035-01-01");
  for (const r of vt.rows) ekle("vadeTakip", adi(r.party) ?? adi(r.accountName) ?? adi(r.detail), [r.date, r.direction, kurus(r.amount), r.source === "invoice" || r.source === "account" ? "belge" : r.source, r.state, r.source === "plan" ? r.label : ""].join(" "));
  const na = await g("overview/nakit-akisi?from=" + vt.today + "&to=2032-01-01&includeOverdue=1");
  for (const r of [...na.rows, ...na.overdue.map(x => ({ ...x, g: 1 }))]) ekle("nakit", adi(r.party) ?? adi(r.accountName) ?? adi(r.detail), [r.date, r.direction, kurus(r.amount), r.g ? "gecikmis" : ""].join(" "));
  for (const r of (await g("dues")).items) ekle("takvim", adi(r.person) ?? adi(r.party), [r.dueDate, r.direction || "in", kurus(r.amount), r.state].join(" "));
  const wa = (await api.post(w(co, "whatsapp/targets"), { all: true, kind: "statement", status: "all" })).data;
  for (const r of wa.recipients) ekle("wa", adi(r.name), [JSON.stringify(sade(r.next && { ...r.next, remaining: r.next.amount })), r.overdue.count, kurus(r.overdue.amount), kurus(r.balance), (r.statement || "").split("\n").filter(l => /geçen|Sıradaki/i.test(l)).join("~")].join(" "));
  for (const [id, sor] of [["acik-faturalar", ""], ["alacak-yaslandirma", ""], ["taksit-kartlari", "?planStatus=all"], ["geciken-taksitler", ""], ["taksit-vadeleri", "?from=2026-01-01&to=2031-12-31"]]) {
    const r = await g(`report-center/${id}${sor}`);
    if (r.rows.length !== r.total) throw new Error(`${id} kesik ${r.rows.length}/${r.total}`);
    for (const row of r.rows) ekle(id, adi(row.join("|")), (id === "acik-faturalar" && vt.today > "2028" ? row.filter((_, q) => q !== 1 && q !== 5) : row).map(String).join("|"));
  }
  for (const v of Object.values(out)) for (const [k, x] of Object.entries(v)) if (k !== "liste" && k !== "wa") x.sort();
  const l = await g("ledger");
  out.defter = Object.fromEntries(l.trial.accounts.filter(a => /^(12|15|32|33|34|10|68)/.test(a.code)).map(a => [a.code, kurus(a.balance)]));
  const m = await g("ledger/integrity");
  out.mutabakat = m.ok ? "yesil" : JSON.stringify(m.failures || m.checks.filter(x => x.ok === false)).slice(0, 1500);
  return out;
}
/** hucreler: { no: [islem…] }. Dönüş: { iz: { no: [[yanıt, görünüm|null]…] }, ekran: { gün: … } } */
export async function kos({ devirli, hucreler, okumalar, tipler = {}, ikinci = true, bootIle = null, devirSonrasi = null, sonra = null, adimOku = true }) {
  const s = saat("2026-09-01");
  const side = await (bootIle || boot)({ now: s.now });
  try {
    const co = (await side.api.post("/api/companies", { name: "Ikiz" })).data.company.id;
    const c = { api: side.api, co, s, devirli, devredildi: false, side, dosya: liveOf(side, co) };
    const O = {};
    for (const no of Object.keys(hucreler)) { const r = await side.api.post(w(co, "accounts"), { name: `C${no}_`, type: tipler[no] || "customer" }); O[no] = { ad: `C${no}_`, C: r.data.id, n: {} }; }
    const sonuc = { iz: Object.fromEntries(Object.keys(hucreler).map(n => [n, []])), ekran: {}, uyari: [] };
    const DG = "2027-01-05";
    const gunler = [...new Set([...Object.values(hucreler).flatMap(h => h.map(i => i.gun)), ...okumalar, DG, ...(ikinci ? ["2028-01-05", "2028-01-20", "2028-03-10"] : [])])].sort();
    const yurut = async (gun, once) => {
      for (const [no, h] of Object.entries(hucreler)) for (const [idx, i] of h.entries()) if (i.gun === gun && Boolean(i.once) === once) {
        c.sonYanit = null;
        let y;
        try { y = await uygula(c, O[no], i); } catch (e) { y = `HATA ${e.message.slice(0, 200)}`; }
        let g = null;
        if (adimOku && gun >= DG && !once) {
          g = await cariGor(c, O[no]);
          if (y === "tamam" && c.sonYanit?.totals?.overdueDebt !== undefined && c.sonYanit.id === O[no].C && (kurus(c.sonYanit.totals.overdueDebt) !== g.gecikmis || kurus(c.sonYanit.totals.balance) !== g.bakiye)) sonuc.uyari.push(`${no}/${i.no} yazım yanıtı ≠ okuma: ${kurus(c.sonYanit.totals.overdueDebt)} / ${g.gecikmis}`);
        }
        sonuc.iz[no][idx] = [y, g];
      }
    };
    for (const gun of gunler) {
      s.gun(gun);
      await yurut(gun, true);
      if (gun === DG || gun === "2028-01-05") {
        const k = gun === DG ? K : "2027-12-31";
        if (devirli) { sonuc.devir = await devret(side.api, co, k); c.devredildi = true; if (gun === DG) await devirSonrasi?.(c, O); }
        else { const r = await side.api.put(at("/api/admin/period-lock", co), { lockedUntil: k, force: true }); if (r.status !== 200) throw new Error(`kilit ${r.status} ${JSON.stringify(r.data)}`); }
        sonuc.ekran[gun] = { ek: await ekranlar(c, O), cari: Object.fromEntries(await seri(Object.keys(O), async no => [no, await cariGor(c, O[no])])) };
      }
      await yurut(gun, false);
      if (okumalar.includes(gun) || gun > "2028-01-05") sonuc.ekran[gun] = { ek: await ekranlar(c, O), cari: Object.fromEntries(await seri(Object.keys(O), async no => [no, await cariGor(c, O[no])])) };
    }
    if (sonra) sonuc.sonra = await sonra(c, O);
    return sonuc;
  } finally { await side.server.close(); }
}
export async function seri(d, f) { const o = []; for (const x of d) o.push(await f(x)); return o; }
/** İki sonuç → farklar [{ no, yer, alan, a, b }] (her carinin ilk ayrışan adımında durur) */
export function karsilastir(x, y, { sozluk = {} } = {}) {
  const fark = [];
  const J = JSON.stringify;
  const dur = new Set();
  const alanlar = (no, yer, a, b) => { for (const k of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) if (J(a?.[k]) !== J(b?.[k])) fark.push({ no, yer, alan: k, a: J(a?.[k]), b: J(b?.[k]) }); };
  for (const no of Object.keys(x.iz)) for (const [i, [ya, ga]] of x.iz[no].entries()) {
    if (dur.has(no)) break;
    const [yb, gb] = y.iz[no][i];
    const ol = v => (v === "tamam" ? "tamam" : "olmadi");
    if (ol(ya) !== ol(yb)) { fark.push({ no, yer: `adim ${i}`, alan: yb === "liste" ? "LISTEDE-YOK" : "YANIT", a: ya, b: yb }); dur.add(no); break; }
    if (ga && gb) alanlar(no, `adim ${i}`, ga, gb);
  }
  for (const gun of Object.keys(x.ekran)) {
    const [a, b] = [x.ekran[gun], y.ekran[gun]];
    if (!b) continue;
    for (const no of Object.keys(x.iz)) { if (dur.has(no)) continue; alanlar(no, gun, a.cari[no], b.cari[no]); alanlar(no, gun, a.ek[no], b.ek[no]); }
    if (!dur.size && J(a.ek.defter) !== J(b.ek.defter)) fark.push({ no: "*", yer: gun, alan: "defter", a: J(a.ek.defter), b: J(b.ek.defter) });
    for (const [ad, z] of [["ikiz", a], ["devirli", b]]) if (z.ek.mutabakat !== "yesil") fark.push({ no: "*", yer: gun, alan: `MUTABAKAT ${ad}`, a: z.ek.mutabakat, b: "" });
  }
  return { fark, dur };
}
