// dk-para-3 — KENDİ ikiz sürücüm. AGAC = kod ağacı. Aynı adımlar ikizde (05.01.2027'de kilit) ve devirli dosyada; her okuma gününde bütün ekranlar.
import { pathToFileURL } from "node:url";
const AGAC = process.env.AGAC || "/home/user/ofis---y-netimi/.claude/worktrees/agent-af384c5d15c73dfc2";
export const al = yol => import(pathToFileURL(`${AGAC}/${yol}`).href);
export const { boot } = await al("test/banka-210-ortak.mjs");
export const { devret, sorgu, g } = await al("test/fixtures/ikiz-255-ortak.mjs");
export const { islemler, saat, kurus } = await al("test/fixtures/para-254-ortak.mjs");
export const { liveOf } = await al("test/fixtures/devir-d4c1-ortak.mjs");
export const { oturum, yenileBekle } = await al("test/fixtures/d4c2-yenile-ortak.mjs");
const bos = { cash: [], cheques: [], endorse: [] };
// ---- adımlar: [gün, ad, f(p,o)] ; f hata verirse yanıt metni karşılaştırılır
export class Ret extends Error { constructor(s, k, i) { super(`${s} ${k}`); this.durum = s; this.kod = k; this.ileti = i; } }
const iste = async (p, yontem, url, govde) => {
  const r = await (yontem === "delete" ? (p.api.del).call(p.api, p.w(url), govde) : p.api[yontem](p.w(url), govde));
  if (r.status < 200 || r.status > 299) throw new Ret(r.status, r.data?.code || r.code || "", r.data?.error || r.error || r.data?.message || JSON.stringify(r.data).slice(0, 300));
  return r.data;
};
export { iste };
export const A = {
  fatura: (gun, tutar, vade, { tur = "sale", pesin = 0, taksit = 0, ilk = "" } = {}) => [gun, `fatura(${tur},${tutar},${vade},peşin ${pesin},taksit ${taksit} ${ilk})`, async (p, o) => {
    const f = await iste(p, "post", "invoices", { kind: tur, accountId: o.C, issueDate: g(gun), ...(tur === "purchase" ? { number: `AL${o.no}${o.f.length}` } : {}), lines: [{ name: "Hizmet", qty: tutar / 10, unitPrice: 10, discountRate: 0, vatRate: 0 }],
      payment: { ...bos, cash: pesin ? [{ method: "cash", amount: pesin }] : [], rest: taksit ? "installments" : "open", ...(taksit ? { installments: { count: taksit, firstDue: g(ilk), everyMonths: 1 } } : {}), ...(vade ? { dueDate: g(vade) } : {}) }, force: true, cashForce: true });
    const d = await iste(p, "get", `invoices/${f.id}`);
    o.f.push({ id: f.id, line: d.lines[0].id, tur, no: d.number, plan: d.planId || "", yil: g(gun).slice(0, 4) });
    if (d.planId) o.k.push(d.planId);
  }],
  iade: (gun, n, tutar) => [gun, `iade(${n},${tutar})`, async (p, o) => {
    const f = o.f[n]; if (!f) throw new Ret(0, 'yok', '');
    const r = await iste(p, "post", "invoices", { kind: `${f.tur}_return`, accountId: o.C, originalId: f.arsiv || f.id, issueDate: g(gun), lines: [{ originLineId: f.line, name: "Hizmet", qty: tutar / 10, unitPrice: 10, discountRate: 0, vatRate: 0 }], payment: { ...bos, rest: "open" }, force: true, cashForce: true });
    o.i.push({ id: r.id, yil: g(gun).slice(0, 4) });
  }],
  iadeIptal: (gun, n) => [gun, `iadeIptal(${n})`, (p, o) => { if (!o.i[n]) throw new Ret(0, 'yok', ''); return iste(p, "post", `invoices/${o.i[n].id}/cancel`, { reason: "x", force: true, cashForce: true, stockForce: true }); }],
  kart: (gun, adet, tutar, ilk) => [gun, `kart(${adet}x${tutar},${ilk})`, async (p, o) => { const r = await iste(p, "post", "plans", { name: `Kart${o.k.length}`, registeredOn: g(gun), total: String(adet * tutar), accountId: o.C, mode: "auto", count: String(adet), firstDue: g(ilk), coversBalance: false }); o.k.push(r.id ?? r.plan.id); }],
  kayit: (gun, tur, tutar, ek = {}) => [gun, `${tur}(${tutar}${ek.dueDate ? `,${ek.dueDate}` : ""})`, async (p, o) => { const r = await iste(p, "post", `accounts/${o.C}/entries`, { kind: tur, amount: String(tutar), date: g(gun), note: `${tur} ${tutar}`, method: "cash", similarOk: true, cashForce: true, ...ek, ...(ek.dueDate ? { dueDate: g(ek.dueDate) } : {}) }); o.e.push(r.entry?.id || r.entryId || r.id); }],
  faturaya: (gun, n, tutar) => [gun, `faturaya(${n},${tutar})`, async (p, o) => {
    if (!o.f[n]) throw new Ret(0, 'yok', ''); const aday = (await p.secici(o.C, o.f[n].tur === "purchase" ? "purchase" : "sale")).find(row => row.no === o.f[n].no);
    if (!aday) throw new Ret(0, "listede-yok", "");
    const r = await iste(p, "post", `accounts/${o.C}/entries`, { kind: o.f[n].tur === "purchase" ? "out" : "in", amount: String(tutar), date: g(gun), note: `bağlı ${tutar}`, method: "cash", similarOk: true, cashForce: true, invoiceId: aday.id }); o.e.push(r.entry?.id || r.entryId || r.id);
  }],
  kayitSil: (gun, n) => [gun, `kayitSil(${n})`, (p, o) => { if (!o.e.at(n)) throw new Ret(0, 'yok', ''); return iste(p, "delete", `accounts/${o.C}/entries/${o.e.at(n)}?cashForce=1`); }],
  kayitDuzenle: (gun, n, tur, tutar, tarih) => [gun, `kayitDuzenle(${n},${tutar})`, (p, o) => iste(p, "put", `accounts/${o.C}/entries/${o.e.at(n)}`, { kind: tur, amount: String(tutar), date: g(tarih), note: `düz ${tutar}`, method: "cash", similarOk: true, cashForce: true })],
  karttan: (gun, k, no, tutar, tur = "in") => [gun, `karttan(${k},${no || "-"},${tutar},${tur})`, async (p, o) => {
    const itemId = no ? (await iste(p, "get", `plans/${o.k[k]}`)).items[no - 1]?.id : "";
    const r = await iste(p, "post", `plans/${o.k[k]}/entries`, { kind: tur, amount: String(tutar), method: "cash", date: g(gun), ...(itemId ? { itemId } : {}), similarOk: true, cashForce: true });
    o.pe.push([o.k[k], r.entryId || r.entry?.id || r.id]);
  }],
  // Ekrandaki önerilen taksite önerilen tutar (Tahsil Et düğmesi)
  oneriyle: (gun, k) => [gun, `oneriyle(${k})`, async (p, o) => {
    const d = await iste(p, "get", `plans/${o.k[k]}`); const n = d.ownNext || d.next; if (!n) throw new Ret(0, "oneri-yok", "");
    const r = await iste(p, "post", `plans/${o.k[k]}/entries`, { kind: "in", amount: String(n.remaining), method: "cash", date: g(gun), itemId: n.id, similarOk: true, cashForce: true });
    o.pe.push([o.k[k], r.entryId || r.entry?.id || r.id]);
  }],
  kpSil: (gun, n) => [gun, `kartTahsilatSil(${n})`, async (p, o) => { if (!o.pe.at(n)) throw new Ret(0, 'yok', ''); const [k, e] = o.pe.at(n); await iste(p, "delete", `plans/${k}/entries/${e}?cashForce=1`); }],
  kpDuzenle: (gun, n, tutar, tarih) => [gun, `kartTahsilatDuzenle(${n},${tutar})`, async (p, o) => { if (!o.pe.at(n)) throw new Ret(0, 'yok', ''); const [k, e] = o.pe.at(n); const d = await iste(p, "get", `plans/${k}`); const w = (d.entries || []).find(x => x.id === e); await iste(p, "put", `plans/${k}/entries/${e}`, { kind: "in", amount: String(tutar), method: "cash", date: g(tarih), itemId: w?.itemId || "", similarOk: true, cashForce: true }); }],
  vade: (gun, k, no, yeni) => [gun, `taksitVadesi(${k},${no},${yeni})`, async (p, o) => { const it = (await iste(p, "get", `plans/${o.k[k]}`)).items[no - 1]; await iste(p, "put", `plans/${o.k[k]}/items/${it.id}`, { dueDate: g(yeni) }); }],
  dagit: (gun, k, adet, ilk) => [gun, `dagit(${k},${adet},${ilk})`, (p, o) => iste(p, "post", `plans/${o.k[k]}/distribute`, { count: adet, firstDue: g(ilk), everyMonths: 1 })],
  kartAd: (gun, k, name) => [gun, `kartAd(${k})`, async (p, o) => { const d = await iste(p, "get", `plans/${o.k[k]}`); await iste(p, "put", `plans/${o.k[k]}`, { name, note: "not", groupId: d.groupId || "" }); }],
  cek: (gun, tutar, vade, { plan = -1, no = 0, dir = "in" } = {}) => [gun, `cek(${tutar},${vade},${dir}${plan >= 0 ? `,kart ${plan}/${no}` : ""})`, async (p, o) => {
    const itemId = plan >= 0 && no ? (await iste(p, "get", `plans/${o.k[plan]}`)).items[no - 1]?.id : "";
    const r = await iste(p, "post", "cheques", { direction: dir, instrument: "cheque", accountId: o.C, amount: String(tutar), issueDate: g(gun), dueDate: g(vade), serialNo: `S${o.no}${o.c.length}`, bank: "Ziraat", ...(plan >= 0 ? { planId: o.k[plan], itemId } : {}) }); o.c.push(r.id ?? r.cheque?.id);
  }],
  cekIs: (gun, n, action) => [gun, `cek:${action}(${n})`, (p, o) => { if (!o.c[n]) throw new Ret(0, 'yok', ''); return iste(p, "post", `cheques/${o.c[n]}/actions`, { action, date: g(gun), method: "cash", cashForce: true }); }],
  supheli: (gun, tutar) => [gun, `supheli(${tutar})`, (p, o) => iste(p, "post", `accounts/${o.C}/doubtful`, { amount: String(tutar), date: g(gun), reason: "other" })],
  supheliCoz: gun => [gun, "supheliCoz", async (p, o) => { const { records } = await iste(p, "get", `accounts/${o.C}/doubtful`); const k = records.find(r => r.status === "open"); if (!k) throw new Ret(0, "yok", ""); await iste(p, "post", `accounts/${o.C}/doubtful/${k.id}/release`, { date: g(gun), reason: "other", note: "x" }); }],
  mahsup: (gun, a, b, tutar) => [gun, `mahsup(${a},${b},${tutar})`, async (p, o) => {
    const ac = o.f[a], kar = o.f[b]; const liste = await iste(p, "get", `invoices/${encodeURIComponent(ac.id)}/offsets`); const inv = liste.invoices.find(r => r.number === kar.no), ent = liste.entries.find(r => String(r.note).includes(kar.no));
    if (!inv && !ent) throw new Ret(0, "aday-yok", ""); await iste(p, "post", `invoices/${ac.id}/offsets`, { counterType: inv ? "invoice" : "entry", counterId: (inv || ent).id, amount: String(tutar), date: g(gun) });
  }],
};
const para = v => Math.round((Number(v) || 0) * 100) / 100;
export async function oku(p, O, { ham = null } = {}) {
  const rap = async (id, s = "limit=5000") => p.ok(id, p.api.get(p.w(`report-center/${id}?${s}`)));
  const adlar = Object.values(O).map(o => o.ad);
  const R = {};
  for (const [id, s] of [["acik-faturalar", ""], ["alacak-yaslandirma", ""], ["geciken-taksitler", ""], ["taksit-vadeleri", "from=2026-01-01&to=2027-12-31"], ["taksit-kartlari", "planStatus=all"], ["supheli-alacaklar", ""]]) {
    try { const r = await rap(id, s); R[id] = { h: r.headers, ...Object.fromEntries(adlar.map(ad => [ad, r.rows.filter(x => x.includes(ad)).map(x => x.map(String).join(" | ")).sort()])), ozet: JSON.stringify(r.summary) }; } catch (e) { R[id] = { hata: e.message.slice(0, 200), ozet: "" }; }
  }
  const dues = await iste(p, "get", "dues");
  const gen = await iste(p, "get", "overview");
  if (ham) { ham.dues = dues; ham.overview = gen; ham.R = R; }
  const S = { genel: { ozet: Object.fromEntries(Object.entries(R).map(([k, v]) => [k, v.ozet])), } };
  S.genel.anlik = { al: gen.receivable, bo: gen.payable, fat: gen.invoices };
  const dz = x => JSON.parse(JSON.stringify(x), (k, v) => (/^(id|entryId|invoiceId|planId|itemId|accountId|chequeId|source|label|kind|note|detail|entryDate|entryAmount|entryDueDate|tone|type|ref|at)$/.test(k) ? undefined : v));
  const na = await iste(p, "get", "overview/nakit-akisi?from=2026-11-01&to=2027-12-31"); const vt = await iste(p, "get", "overview/vade-takip?from=2026-01-01&to=2028-12-31");
  if (ham) { ham.na = na; ham.vt = vt; }
  const satirlar = (o, ad) => { const l = []; const gez = x => { if (Array.isArray(x)) x.forEach(gez); else if (x && typeof x === "object") { if (Object.values(x).some(v => typeof v === "string" && v.includes(ad))) l.push(JSON.stringify(dz(x))); else Object.values(x).forEach(gez); } }; gez(o); return l.sort(); };
  for (const [no, o] of Object.entries(O)) {
    const s = {};
    const cari = await p.api.get(p.w(`accounts/${o.C}`));
    if (cari.status !== 200) { S[no] = { hata: `${cari.status} ${cari.data?.code || cari.code}` }; continue; }
    const t = cari.data.totals;
    if (ham) (ham.cari ||= {})[no] = cari.data;
    s.toplam = { bakiye: para(t.balance), gecBorc: para(t.overdueDebt), gecAlacak: para(t.overdueCredit ?? t.overduePayable), adet: t.overdueDebtCount, suph: para(t.doubtfulQueue) };
    s.kart = [];
    for (const k of o.k) { const dr = await p.api.get(p.w(`plans/${k}`)); if (dr.status !== 200) { s.kart.push({ yok: dr.status }); continue; } const d = dr.data; if (ham) (ham.kart ||= {})[no] = d;
      s.kart.push({ ad: d.name, not: d.note || "", durum: d.status, top: para(d.totals.total), od: para(d.totals.paid), iade: para(d.totals.returned), kalan: para(d.totals.remaining), kendiKalan: d.totals.ownRemaining === undefined ? "-" : para(d.totals.ownRemaining), t: d.items.map(i => `${i.dueDate} ${para(i.amount)}/${para(i.remaining)}/${i.ownRemaining === undefined ? "-" : para(i.ownRemaining)}`).join("; "), oneri: d.ownNext !== undefined ? `${d.ownNext?.dueDate} ${d.ownNext?.remaining}` : `${d.next?.dueDate ?? d.totals.next?.dueDate} ${d.next?.remaining ?? ""}`, plannedToplam: para(d.items.reduce((a, i) => a + Number(i.amount), 0)) }); }
    for (const id of Object.keys(R)) s[id] = R[id][o.ad] || R[id].hata || [];
    s.vadeTakip = dues.items.filter(i => JSON.stringify(i).includes(o.ad)).map(i => [i.source === "account" ? "invoice" : i.source, i.direction || "", i.dueDate, para(i.amount), i.state || "", i.advance || i.avans ? "avans" : ""].join(" ")).sort();
    s.nakit = satirlar(na, o.ad); s.vadeRapor = satirlar(vt, o.ad);
    s.sec = (await p.secici(o.C, "sale")).map(x => `${x.no} ${x.kalan}`).sort(); s.secAl = (await p.secici(o.C, "purchase")).map(x => `${x.no} ${x.kalan}`).sort();
    s.belge = [];
    for (const f of o.f) { const r = await p.api.get(p.w(`invoices/${encodeURIComponent(f.arsiv || f.id)}`)); const d = r.data || {}; if (ham) ((ham.belge ||= {})[no] ||= []).push(d); if (!f.arsiv && f.yil === "2027") s.belge.push(`${f.no} ${r.status} ${d.payState || ""} öd ${para(d.paid)} açık ${para(d.open)}`); }
    for (const f of o.i.filter(x => x.yil === "2027")) { const d = (await p.api.get(p.w(`invoices/${f.id}`))).data || {}; s.belge.push(`iade ${d.number} ${d.status} ${d.payState || ""} öd ${para(d.paid)} açık ${para(d.open)}`); }
    s.adaylar = [];
    for (const f of o.f.filter(x => x.yil === "2027")) { const r = await p.api.get(p.w(`invoices/${f.id}/offsets`)); if (ham) (ham.off ||= {})[no] = r.data; s.adaylar.push(`${f.no}: ${JSON.stringify([...(r.data?.invoices || []).map(c => `${c.number} ${para(c.open)}`), ...(r.data?.entries || []).map(c => `${/Devir: ([^ ]+)/.exec(c.note || "")?.[1] || c.note} ${para(c.left)}`)].sort())}`); }
    S[no] = s;
  }
  return S;
}
export async function yenile(side, company, { isler = null, vazgec = false } = {}) {
  const b = await side.api.post("/api/admin/devir/yenile", { company, gerekce: "Aralık düzeltmesi", uyari: true, ikinciOnay: true });
  if (b.status !== 200) return { durum: `başlamadı ${b.status}`, nedenler: b.data };
  const job = b.data.state === "oturum" ? b.data : await yenileBekle(side.api, b.data.id, x => x.state !== "running");
  if (job.state !== "oturum") return { durum: `oturum yok: ${job.state}`, nedenler: job.nedenler };
  let hata = "";
  if (isler) { const q = islemler(side.api, company, url => oturum(url, company, job)); try { await q.ok("kilit", side.api.put(oturum("/api/admin/period-lock", company, job), { lockedUntil: "2026-09-30", force: true })); await isler(q); } catch (e) { hata = `${e.message} ${e.ileti || ""}`.slice(0, 400); } }
  const son = vazgec ? null : await side.api.post(`/api/admin/devir/yenile/${job.id}/bitir`, {});
  if (vazgec) { const v = await side.api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {}); return { durum: `vazgeç ${v.status}`, hata }; }
  if (son.status !== 200) { await side.api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {}); return { durum: `bitir ${son.status}`, nedenler: son.data, hata }; }
  const bit = await yenileBekle(side.api, job.id);
  if (bit.state !== "done") await side.api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {});
  return { durum: bit.state, nedenler: bit.nedenler, hata, uyarilar: bit.uyarilar, cakisma: bit.cakisma };
}
const uyarilar = [];
const { createLogger } = await al("server/lib/logger.mjs");
/** hucreler: { no: [adım…] }; okumalar: gün listesi; yenileler: { gün: async ({side, company, p, O}) => … } yalnız devirli dosyada, o günün adımlarından SONRA, okumadan önce. */
export async function yurut({ devirli, hucreler, okumalar, yenileler = {}, son = null, bootAyar = {}, bootIle = boot, ham = null, mutabakat = true }) {
  const s = saat("2026-09-01");
  const log = Object.assign(createLogger("silent"), { warn: (...x) => uyarilar.push(x.map(String).join(" ")), error: (...x) => uyarilar.push(x.map(String).join(" ")) });
  const side = await bootIle({ log, ...bootAyar, now: s.now });
  const cikti = { okuma: {}, yanit: {}, yenile: {}, mutabakat: {}, uyarilar };
  try {
    const company = (await side.api.post("/api/companies", { name: "Ikiz" })).data.company.id;
    const p = islemler(side.api, company); const dosya = liveOf(side, company);
    const O = Object.fromEntries(Object.keys(hucreler).map(no => [no, { no, ad: `Cari_${no}_`, k: [], f: [], i: [], e: [], pe: [], c: [], tip: hucreler[no].tip || "customer" }]));
    for (const o of Object.values(O)) { o.C = await p.cari(o.ad, o.tip); cikti.yanit[o.no] = []; }
    const DG = "05.01"; // 05.01.2027
    const adimlari = no => hucreler[no].adim || hucreler[no];
    const gunler = [...new Set([...Object.keys(hucreler).flatMap(no => adimlari(no).map(a => g(a[0]))), ...okumalar.map(g), ...Object.keys(yenileler).map(g), g(DG)])].sort();
    for (const gun of gunler) {
      s.gun(gun);
      if (gun === g(DG)) {
        if (devirli) { await devret(side.api, company); for (const o of Object.values(O)) for (const f of o.f) if (f.yil === "2026") f.arsiv ||= `arsiv:2026:${f.id}`; }
        else await p.kilit("2026-12-31");
      }
      for (const no of Object.keys(hucreler)) for (const [ag, ad, f] of adimlari(no)) if (g(ag) === gun) {
        try { await f(p, O[no]); cikti.yanit[no].push(`${ag} ${ad} → tamam`); } catch (e) { if (!(e instanceof Ret)) { cikti.yanit[no].push(`${ag} ${ad} → HATA ${e.message.slice(0, 200)}`); } else cikti.yanit[no].push(`${ag} ${ad} → ret ${e.durum} ${e.kod} ${e.ileti.slice(0, 160)}`); }
      }
      for (const [yg, f] of Object.entries(yenileler)) if (g(yg) === gun) cikti.yenile[yg] = devirli ? await f({ side, company, p, O, dosya, s }) : (f.ikiz ? await f.ikiz({ side, company, p, O, dosya, s }) : null);
      if (okumalar.map(g).includes(gun)) {
        cikti.okuma[gun] = await oku(p, O, { ham: ham ? (ham[gun] = {}) : null });
        if (mutabakat) { const m = await p.ok("mut", p.api.get(p.w("ledger/integrity"))); cikti.mutabakat[gun] = m.ok ? "ok" : JSON.stringify(m.checks.filter(x => x.ok === false)).slice(0, 700); if (m.checks.some(c => c.code === "devir:history")) cikti.mutabakat[gun] += " DEVIR:HISTORY"; }
      }
    }
    if (son) cikti.son = await son({ side, company, p, O, dosya, s });
    return cikti;
  } finally { await side.server.close(); }
}
export function fark(i, d, { atla = () => false } = {}) {
  const out = [];
  const yol = (a, b, y) => {
    if (JSON.stringify(a) === JSON.stringify(b) || atla(y)) return;
    if (a && b && typeof a === "object" && typeof b === "object" && !Array.isArray(a)) { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) yol(a[k], b[k], [...y, k]); return; }
    if (Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every(x => x && typeof x === "object")) { a.forEach((x, n) => yol(x, b[n], [...y, n])); return; }
    out.push(`${y.join(".")}: ikiz ${JSON.stringify(a)?.slice(0, 420)} ≠ devirli ${JSON.stringify(b)?.slice(0, 420)}`);
  };
  yol(i, d, []); return out;
}
