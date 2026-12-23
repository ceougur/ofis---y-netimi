// Ortak koşucu: AGAC=<kod ağacı> MOD=siz|li|li2 HUCRE=<json> CIKTI=<json>. Hücre = { no: [ {gun, tip, ...} ] }
import { pathToFileURL } from "node:url";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const { AGAC, MOD, HUCRE, CIKTI } = process.env;
const im = f => import(pathToFileURL(path.join(AGAC, f)).href);
const { islemler, saat, kurus } = await im("test/fixtures/para-254-ortak.mjs");
const { boot } = await im("test/banka-210-ortak.mjs");
const { previewOf } = await im("test/fixtures/devir-d4b1-ortak.mjs");
const { waitJob } = await im("test/fixtures/devir-d4b2-ortak.mjs");
const { bitir, yenileBaslat } = await im("test/fixtures/d4c2-yenile-ortak.mjs");
const girdi = JSON.parse(readFileSync(HUCRE, "utf8"));
const H = girdi.hucreler, OKU = girdi.okumalar, OLAY = girdi.olaylar || {}; // OLAY: gun → [{kilit:gun}|{yenile:true}]
const KESIM = MOD === "siz" ? {} : { "2027-01-05": "2026-12-31", ...(MOD === "li2" ? { "2028-01-05": "2027-12-31" } : {}) };
const s0 = saat(girdi.ilk || "2026-05-01"), OFS = Number(process.env.OFS || 0) * 60000;
const s = { gun: s0.gun, now: () => new Date(s0.now().getTime() + OFS) };
let side = await boot({ now: s.now });
const GECIS = process.env.GECIS || "", AGAC2 = process.env.AGAC2 || "";
const out = { hata: {}, bagli: {}, okuma: {}, genel: {}, devir: [] };
const t0 = Date.now();
try {
  const company = (await side.api.post("/api/companies", { name: "Dar Kontrol" })).data.company.id;
  let p = islemler(side.api, company);
  const O = {};
  for (const no of Object.keys(H)) O[no] = { no, C: await p.cari(`Cari ${no}`, H[no].tur || "customer"), f: [], k: [], r: [], h: [] };
  let sonKesim = "";
  const hedef = f => (sonKesim && f.gun <= sonKesim ? `devir-${sonKesim.slice(0, 4)}-kalem-inv:${f.id}` : f.id);
  const E = {
    async fatura(o, a) { const f = await p.fatura(o.C, a.gun, a.tutar / 10, { rest: "open", cash: a.pesin ? [{ method: "cash", amount: a.pesin }] : [] }, { fiyat: 10, vade: a.vade, kind: a.alis ? "purchase" : "sale" }); f.gun = a.gun; o.f.push(f); },
    async faturaKart(o, a) { const f = await p.fatura(o.C, a.gun, a.tutar / 10, { cash: [], rest: "installments", installments: { count: a.adet, firstDue: a.vade, everyMonths: 1 } }, { fiyat: 10 }); f.gun = a.gun; f.kartli = true; o.f.push(f); o.k.push((await p.ok("fatura", p.api.get(p.w(`invoices/${f.id}`)))).planId); },
    async kart(o, a) { o.k.push(await p.kart(o.C, a.kayit || a.gun, a.tutar, a.adet, a.vade, Boolean(a.mevcut))); },
    async borc(o, a) { const r = await p.kayit(o.C, a.alacak ? "credit" : "debt", a.tutar, a.gun, a.vade ? { dueDate: a.vade } : {}); o.h.push(r.entry?.id || r.entryId || r.id); },
    async supheli(o, a) { await p.supheli(o.C, a.tutar, a.gun); },
    async tahsil(o, a) { const r = await p.kayit(o.C, a.odeme ? "out" : "in", a.tutar, a.gun); o.h.push(r.entry?.id || r.entryId || r.id); },
    async bagli(o, a, no) {
      const id = hedef(o.f[a.f]);
      const aday = (await p.secici(o.C, a.alis ? "purchase" : "sale")).find(x => x.id === id);
      const t = Math.min(a.tutar, (aday?.kalan || 0) / 100);
      (out.bagli[no] ||= []).push(`${a.gun}:${t}`);
      if (t > 0) await p.kayit(o.C, a.alis ? "out" : "in", t, a.gun, { invoiceId: id, ...(a.yontem ? { method: a.yontem } : {}) });
    },
    async karttan(o, a, no) {
      const { kalan } = await p.taksitler(o.k[a.k]);
      const t = Math.min(a.tutar, kalan / 100);
      (out.bagli[no] ||= []).push(`${a.gun}:k${t}`);
      if (t > 0) await p.karttan(o.C, t, a.gun, o.k[a.k]);
    },
    async cek(o, a, no) {
      let ek = {};
      if (a.f !== undefined) { const id = hedef(o.f[a.f]); const aday = (await p.secici(o.C)).find(x => x.id === id); if (!aday || aday.kalan < a.tutar * 100) { (out.bagli[no] ||= []).push(`${a.gun}:cek-yok${aday?.kalan}`); return; } ek = { invoiceId: id }; }
      const r = await p.ok("çek", p.api.post(p.w("cheques"), { direction: "in", instrument: "cheque", amount: String(a.tutar), accountId: o.C, serialNo: `C${no}-${a.gun}`, bankName: "Banka", issueDate: a.gun, receivedDate: a.gun, date: a.gun, dueDate: a.vade || "2027-04-01", allowDuplicate: true, ...ek }));
      (o.c ||= []).push(r.id || r.cheque?.id);
    },
    async cekDurum(o, a) { await p.ok("çek durumu", p.api.post(p.w(`cheques/${o.c[a.c || 0]}/${a.yol || "status"}`), { status: a.durum, action: a.durum, date: a.gun, note: "x", ...(a.ek || {}) })); },
    async iade(o, a) { const f = o.f[a.f]; await p.iade(o.C, { ...f, ...(sonKesim && f.gun <= sonKesim ? { arsiv: `arsiv:${f.gun.slice(0, 4)}:${f.id}` } : {}) }, a.gun, a.tutar / 10); },
    async dagit(o, a) { await p.ok("dağıt", p.api.post(p.w(`plans/${o.k[a.k]}/distribute`), { count: a.adet, firstDue: a.vade, everyMonths: 1 })); },
    async taksit(o, a) { const { items } = await p.ok("kart", p.api.get(p.w(`plans/${o.k[a.k]}`))); const u = p.w(`plans/${o.k[a.k]}/items/${items[a.i].id}`); await p.ok("taksit", a.govde ? p.api.put(u, a.govde) : p.api.del(u)); },
    async kartPut(o, a) { await p.ok("kart yaz", p.api.put(p.w(`plans/${o.k[a.k]}`), a.govde)); },
    async kartSil(o, a) { await p.ok("kart sil", p.api.del(p.w(`plans/${o.k[a.k]}`))); },
    async kartGeri(o, a) { await p.ok("kart geri", p.api.post(p.w(`plans/${o.k[a.k]}/restore`), {})); },
    async cikar(o, a) { const { records } = await p.ok("şk", p.api.get(p.w(`accounts/${o.C}/doubtful`))); const asil = H[o.no].adim.filter(x => x.tip === "supheli")[a.r]; const r = records.find(x => x.date === asil.gun && Number(x.amount) === asil.tutar); if (!r) throw new Error("kayıt listede yok"); await p.ok("çıkar", p.api.post(p.w(`accounts/${o.C}/doubtful/${r.id}/release`), { date: a.gun, reason: "other", note: "x", ...(a.tutar ? { amount: String(a.tutar) } : {}) })); },
    async degersiz(o, a) { await p.degersiz(o.C, a.tutar, a.gun); },
    async hareketSil(o, a) { await p.ok("hareket sil", p.api.del(p.w(`accounts/${o.C}/entries/${o.h[a.h]}`))); },
    async ham(o, a) { const y = a.url.replace("{C}", o.C).replace("{h0}", o.h[0]).replace("{k0}", o.k[0]).replace("{k1}", o.k[1]).replace("{f0}", o.f[0]?.id).replace("{f1}", o.f[1]?.id); await p.ok(a.url, p.api[a.m || "post"](p.w(y), a.govde || {})); },
  };
  async function devret(cutoff) {
    const g = { company, cutoff, option: girdi.secenek || "borc-alacak" };
    const on = await previewOf(side.api, g);
    if (on.state !== "done") { out.devir.push({ cutoff, on: on.state, h: JSON.stringify(on.error || on).slice(0, 1500) }); return false; }
    const b = await side.api.post("/api/admin/devir/uygula", { ...g, previewId: on.id });
    if (b.status !== 200) { out.devir.push({ cutoff, b: b.status, h: JSON.stringify(on.result?.onDenetim?.durdurur || b.data).slice(0, 2500) }); return false; }
    const is = await waitJob(side.api, b.data.id);
    out.devir.push({ cutoff, state: is.state, ...(is.state === "done" ? {} : { h: JSON.stringify(is.nedenler || is.error || is).slice(0, 3500) }) });
    if (is.state === "done") sonKesim = cutoff;
    return is.state === "done";
  }
  async function oku(gun) {
    const G = (out.okuma[gun] = {});
    const yas = await p.rapor("alacak-yaslandirma", "limit=1000");
    const vt = await p.ok("Vade Takip", p.api.get(p.w("overview/vade-takip")));
    const rap = {};
    for (const [id, q] of [["taksit-kartlari", "planStatus=all"], ["geciken-taksitler", ""]]) rap[id] = (await p.rapor(id, q)).rows;
    const liste = (await p.ok("Cari Listesi", p.api.get(p.w("accounts?limit=500")))).accounts;
    for (const no of Object.keys(H)) {
      if (girdi.yalniz2 && !girdi.yalniz2.includes(no)) continue;
      const o = O[no], ad = `Cari ${no}`;
      const c = await p.ok("cari", p.api.get(p.w(`accounts/${o.C}`)));
      const t = c.totals;
      const kart = [];
      for (const id of o.k) { try { const x = await p.taksitler(id); kart.push(`${x.toplam / 100}:${x.satirlar.map(r => r.split("→")[1] / 100).join("/")}=${x.kalan / 100}`); } catch (e) { kart.push("okunamadı"); } }
      const { records } = await p.ok("şk", p.api.get(p.w(`accounts/${o.C}/doubtful`)));
      const l = liste.find(r => r.id === o.C) || {};
      const af = await p.acikFaturalar(o.C);
      G[no] = {
        bakiye: t.balance, gecikmis: t.overdueDebt, gecikmisAdet: t.overdueDebtCount, gecikenBorcumuz: t.overdueCredit ?? t.overduePayable, supheliToplam: t.doubtfulQueue,
        kart: kart.join(" "), kayit: records.map(r => `${r.date} ${r.amount}→${r.remaining ?? r.openAmount ?? (r.remainingMinor ?? r.openMinor) / 100} ${r.status}`).sort().join(" | "),
        acikFat: af.satirlar.map(r => `${o.f.findIndex(f => f.no === r.no)}:${r.vade}:${r.kalan / 100}`).sort().join(" "), acikAlacak: af.acikAlacak / 100,
        secici: (await p.secici(o.C)).filter(r => r.kalan).map(r => `${o.f.findIndex(f => f.id === r.id.split(":").at(-1))}:${r.kalan / 100}`).sort().join(" "),
        yas: (yas.rows.filter(r => r.includes(ad))[0] || ["yok"]).slice(1).join(" · "),
        vade: (vt.rows || []).filter(r => r.party === ad).map(r => `${r.date} ${r.amount} ${r.direction}`).sort().join(" "),
        geciken: rap["geciken-taksitler"].filter(r => r.includes(ad)).map(r => r.join("·")).join(" # "), taksitK: rap["taksit-kartlari"].filter(r => r.includes(ad)).map(r => r.join("·")).join(" # "),
        liste: `${l.balance}/${l.overdueDebt ?? l.overdue}`,
      };
    }
    const m = await p.ok("Mutabakat", p.api.get(p.w("ledger/integrity")));
    out.genel[gun] = { h120: await p.hesap("120"), h128: await p.hesap("128"), h129: await p.hesap("129"), h320: await p.hesap("320"), mutabakat: m.ok, bozuk: m.checks.filter(x => x.ok === false).map(x => `${x.name || x.code}: ${JSON.stringify(x).slice(0, 700)}`), uyari: m.checks.filter(x => x.warn || x.warning || (x.ok !== true && x.ok !== false)).map(x => x.name || x.code), denetim: m.checks.length, yasSatir: `${yas.rows.length}/${yas.total}`, vtSatir: `${(vt.rows || []).length}/${vt.total}` };
    for (const ay of girdi.mizan || []) { if (ay > gun) continue; const r = await p.api.get(p.w(`ledger?from=2027-01-01&to=${ay}`)); const T = r.data?.trial?.accounts || []; const b = k => (T.find(x => String(x.code) === k) || {}).balance; (out.genel[gun].mizan ||= {})[ay] = `${b("120")}/${b("128")}`; }
  }
  const adimlar = Object.entries(H).flatMap(([no, h]) => h.adim.map((a, i) => ({ ...a, no, i })));
  const gunler = [...new Set([...adimlar.map(a => a.gun), ...OKU, ...Object.keys(OLAY), ...Object.keys(KESIM)])].filter(g => g <= OKU.at(-1)).sort();
  for (const gun of gunler) {
    s.gun(gun);
    if (KESIM[gun] && !(await devret(KESIM[gun]))) break;
    if (GECIS && gun >= GECIS && !out.gecis) {
      const { dataDir, backupDir } = side.server; await side.server.app.close();
      const h = await import(pathToFileURL(path.join(AGAC2, "test/helpers.mjs")).href), b2 = await import(pathToFileURL(path.join(AGAC2, "test/banka-210-ortak.mjs")).href);
      const server = await h.startTestServer({ dataDir, backupDir, now: s.now }); side = { server, api: b2.apiOf(await h.loginAdmin(server)), app: server.app };
      p = (await import(pathToFileURL(path.join(AGAC2, "test/fixtures/para-254-ortak.mjs")).href)).islemler(side.api, company); out.gecis = `${gun} ${AGAC2}`;
    }
    for (const e of OLAY[gun] || []) {
      if (e.geriAl && MOD !== "siz") { try { const m = await im("test/fixtures/devir-d4c1-ortak.mjs"); const kod = (await side.api.get("/api/companies")).data.companies.find(c => c.id === company).code; const g = await m.geriAl(side.api, { company, code: kod, ikinciOnay: true }); sonKesim = ""; out.devir.push({ geriAl: g.job.state, ...(g.job.state === "done" ? {} : { h: JSON.stringify(g.job).slice(0, 900) }) }); if (e.oku) await oku(`${gun}-geri`); await devret("2026-12-31"); } catch (x) { out.devir.push({ geriAl: "HATA", h: x.message.slice(0, 1200) }); } }
      if (e.kilit !== undefined) await p.kilit(e.kilit).catch(x => { (out.hata._ ||= []).push(`${gun} kilit ${x.message.slice(0, 600)}`); });
      if (e.yenile && MOD !== "siz") { try { const job = await yenileBaslat(side.api, company); const b = await bitir(side.api, job); out.devir.push({ yenile: b.state, ...(b.state === "done" ? {} : { h: JSON.stringify(b.nedenler || b).slice(0, 2500) }) }); } catch (x) { out.devir.push({ yenile: "HATA", h: x.message.slice(0, 1500) }); } }
    }
    for (const a of adimlar.filter(x => x.gun === gun).sort((x, y) => x.i - y.i)) {
      try { await E[a.tip](O[a.no], a, a.no); } catch (e) { (out.hata[a.no] ||= []).push(`${gun} ${a.tip}: ${String(e.message).replace(/[0-9a-f-]{36}/g, "#").slice(0, 260)}`); }
    }
    if (OKU.includes(gun)) await oku(gun);
  }
} finally { await side.server.close(); }
out.sure = Math.round((Date.now() - t0) / 1000);
writeFileSync(CIKTI, JSON.stringify(out, null, 1));
out.genel && console.log(out.gecis || "", MOD, AGAC.split("/").at(-1), "süre", out.sure, "devir", JSON.stringify(out.devir), "hatalı adım", Object.values(out.hata).flat().length, "genel", JSON.stringify(out.genel).slice(0, 1500));
