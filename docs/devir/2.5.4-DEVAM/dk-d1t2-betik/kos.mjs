// node kos.mjs <kök> <çıktı.json> <evreler: on,devir,ilk,son,oku,yenile,okuy,devir2,oku2> <tohum> <adet> [--alis] [--haric a,b] [--kls <kalıcı klasör>] [--hucre dosya.mjs]
import path from "node:path"; import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"; import { pathToFileURL } from "node:url";
const [kok, cikti, evreler, tohum, adet, ...ek] = process.argv.slice(2);
const opt = ad => { const i = ek.indexOf(ad); return i < 0 ? null : ek[i + 1] ?? true; };
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const { boot } = await import(pathToFileURL(path.join(kok, "test/banka-210-ortak.mjs")).href);
const { createUser } = await import(pathToFileURL(path.join(kok, "test/helpers.mjs")).href);
const { islemler, saat, kurus, hucreKurus } = await import("./para.mjs");
const { musteri } = await import("./uret.mjs");
const kls = opt("--kls"); const haric = new Set(String(opt("--haric") || "").split(",").filter(Boolean));
const durumDosya = kls ? path.join(kls, "durum.json") : ""; const devam = kls && existsSync(durumDosya) ? JSON.parse(readFileSync(durumDosya, "utf8")) : null;
const s = saat(devam?.gun || "2026-01-02"); if (kls) mkdirSync(kls, { recursive: true });
const side = await boot({ now: s.now, ...(kls ? { dataDir: path.join(kls, "d"), backupDir: path.join(kls, "y") } : {}) });
const api = side.api; const sonuc = { devir: {}, oku: {} };
const D = devam || { devirli: false, C: {}, O: {}, log: {} }; let p;
const H = opt("--hucre") ? (await import(pathToFileURL(path.resolve(opt("--hucre"))).href)).default : null; if (H) for (const k of haric) delete H[k]; if (H && opt("--yalniz")) for (const k of Object.keys(H)) if (!String(opt("--yalniz")).split(",").some(x => k.startsWith(x))) delete H[k];
const SEN = H || Object.fromEntries(Array.from({ length: Number(adet) }, (_, i) => [`M${Number(tohum) + i}`, i]).filter(([k]) => !haric.has(k)).map(([k]) => [k, musteri(Number(k.slice(1)) * 7919, { alis: ek.includes("--alis") })]));
const q = u => `${u}${u.includes("?") ? "&" : "?"}hofCompany=${D.company}`; const w = u => q(`/api/workspace/${u}`);
const get = async u => { const r = await api.get(u); if (r.status !== 200) throw new Error(`${u} ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`); return r.data; };
const bekle = async u => { for (;;) { const j = (await api.get(u)).data; if (j.state !== "running") return j; await new Promise(r => setTimeout(r, 40)); } };
const YENI = "2027-01-05";
async function adim(k, a, w1 = p) {
  const o = D.O[k]; const C = D.C[k]; const eski = a.g <= "2026-12-31";
  const id = ad => { const f = o[ad]; if (!f) throw new Error("fatura yok"); return D.devirli && !w1.arsiv && f.g <= "2026-12-31" ? `devir-2026-kalem-inv:${f.id}` : f.id; };
  const n = x => String(x / 100);
  if (a.tip === "fatura") { o[a.ad] = { ...(await p.fatura(C, a.g, 1, { cash: a.pes ? [{ method: "cash", amount: a.pes / 100 }] : [], rest: "open" }, { fiyat: a.t / 100, vade: a.vade })), g: a.g, t: a.t }; }
  else if (a.tip === "alis") await p.fatura(C, a.g, 1, { rest: "open" }, { fiyat: a.t / 100, kind: "purchase" });
  else if (a.tip === "borc") await p.kayit(C, "debt", a.t / 100, a.g, { ...(a.vade ? { dueDate: a.vade } : {}) });
  else if (a.tip === "kart") o.kart = await p.kart(C, a.g, a.t / 100, 2, a.vade);
  else if (a.tip === "karttan") await p.karttan(C, a.t / 100, a.g);
  else if (a.tip === "tahsilat") {
    const bag = a.hedef ? { invoiceId: id(a.hedef) } : {};
    let r;
    if (a.yol === "cek") r = await p.ok("çek", api.post(w("cheques"), { direction: "in", instrument: "cheque", amount: n(a.t), accountId: C, serialNo: `C-${k}-${a.i}`, bankName: "Banka", issueDate: a.g, receivedDate: a.g, date: a.g, dueDate: "2027-04-01", ...bag, allowDuplicate: true }));
    else r = await p.kayit(C, "in", a.t / 100, a.g, { method: a.yol || "cash", ...(a.yol === "bank" ? { bankAccountId: D.banka } : {}), ...bag });
    if (a.yol === "cek") o[`c${a.i}`] = r.id || r.cheque?.id; o[`t${a.i}`] = r.entry?.id || r.entryId || r.id;
  } else if (a.tip === "iade") { const f = o[a.hedef]; const t = f.t / 100; const adt = Math.round((a.t / f.t) * 1e6) / 1e6; if (!f) throw new Error("fatura yok"); const mik = Math.max(0.01, Math.round((a.t / f.t) * 100) / 100); void adt;
    await p.ok("iade", api.post(w("invoices"), { kind: "sale_return", accountId: C, originalId: D.devirli && f.g <= "2026-12-31" ? `arsiv:2026:${f.id}` : f.id, issueDate: a.g, lines: [{ originLineId: f.line, name: "Hizmet", qty: mik, unitPrice: t, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true })); }
  else if (a.tip === "supheli") { const c = await get(w(`accounts/${C}`)); const b = kurus(c.totals.balance) - kurus(c.totals.doubtfulQueue || 0); const t = a.t || (a.oran === 1 ? b : Math.floor((b * a.oran) / 1000) * 1000); if (!(t > 0)) throw new Error("şüpheliye alınacak yok"); await p.supheli(C, t / 100, a.g); return t; }
  else if (a.tip === "degersiz") await p.degersiz(C, a.t / 100, a.g);
  else if (a.tip === "cikar") { const { records } = await get(w(`accounts/${C}/doubtful`)); const r = records.find(x => x.status === "open" && Number(x.remaining ?? (x.remainingMinor ?? 0) / 100) > 0); if (!r) throw new Error("açık kayıt yok"); await p.ok("çıkar", api.post(w(`accounts/${C}/doubtful/${r.id}/release`), { date: a.g, reason: "ödeyecek", note: "ödeyecek" })); }
  else if (a.tip === "sil") await p.ok("sil", api.del ? api.del(w(`accounts/${C}/entries/${o[a.kayit]}`)) : null);
  else if (a.tip === "duzelt") { const govde = { kind: "in", amount: n(a.t), date: a.kg || a.g, note: "düzeltilmiş", method: "cash", similarOk: true, cashForce: true, invoiceId: a.hedef === undefined ? (await get(w(`accounts/${C}`))).ledger.find(l => l.id === o[a.kayit])?.invoiceId || "" : a.hedef ? id(a.hedef) : "" }; await p.ok("düzelt", api.put(w(`accounts/${C}/entries/${o[a.kayit]}`), govde)); }
  else if (a.tip === "karsiliksiz") await p.ok("karşılıksız", api.post(w(`cheques/${o[a.cek]}/actions`), { action: "bounce", date: a.g }));
  else if (a.tip === "iptal") await p.iptal(o[a.ad].id);
  else throw new Error(`tip ${a.tip}`);
}
async function yur(f) {
  const L = Object.entries(SEN).flatMap(([k, A]) => A.map(a => ({ k, a }))).filter(({ a }) => f(a.g)).sort((x, y) => (x.a.g < y.a.g ? -1 : x.a.g > y.a.g ? 1 : 0));
  for (const { k, a } of L) { s.gun(a.g); D.gun = a.g; try { const t = await adim(k, a); (D.log[k] ||= []).push(`${a.i}:${t || "ok"}`); } catch (e) { (D.log[k] ||= []).push(`${a.i}:RED ${String(e.message).replace(/[0-9a-f-]{36}/g, "#").slice(0, 330)}`); } }
}
async function devret(ad, cutoff, gun) {
  s.gun(gun); D.gun = gun;
  const t0 = Date.now(); const st = await api.post("/api/admin/devir/preview", { company: D.company, cutoff, option: "borc-alacak" }); if (st.status !== 200) return void (sonuc.devir[ad] = { hata: st.data });
  const on = await bekle(`/api/admin/devir/preview/${st.data.id}`);
  (sonuc.sure ||= {})[`${ad} ön izleme`] = Date.now() - t0;
  const u = await api.post("/api/admin/devir/uygula", { company: D.company, cutoff, option: "borc-alacak", previewId: st.data.id });
  if (u.status !== 200) return void (sonuc.devir[ad] = { onizleme: on.state, durdurur: on.result?.onDenetim?.durdurur || u.data });
  const j = await bekle(`/api/admin/devir/uygula/${u.data.id}`); sonuc.sure[`${ad} devir`] = Date.now() - t0;
  sonuc.devir[ad] = j.state === "done" ? "tamam" : { state: j.state, neden: j.nedenler || j.error || j };
  if (j.state === "done") D.devirli = true;
}
async function oku(ad, gun) {
  s.gun(gun); D.gun = gun; const R = {}; const isim = Object.fromEntries(Object.keys(D.C).map(k => [`Cari ${k}`, k])); for (const k in D.C) R[k] = { af: [], vt: [], nf: [], nl: [] };
  const fno = {}; for (const k in D.O) for (const f in D.O[k]) if (D.O[k][f]?.no) fno[D.O[k][f].no] = f;
  const af = await get(w("report-center/acik-faturalar")); const h = af.headers; const cx = h.findIndex(x => /Cari/.test(x)); const [vx, nx, tx, kx] = ["Vade", "Fatura No", "Taraf", "Kalan"].map(x => h.indexOf(x));
  for (const row of af.rows) { const k = isim[row[cx]]; if (k) R[k].af.push(`${fno[row[nx]] || row[nx]} ${row[tx][0]} ${row[vx]} ${hucreKurus(row[kx])}`); }
  const yas = await get(w("report-center/alacak-yaslandirma")); for (const row of yas.rows) if (isim[row[0]]) R[isim[row[0]]].yas = row.slice(1).join("|");
  const vt = await get(w("overview/vade-takip")); for (const x of vt.rows) if (isim[x.party]) R[isim[x.party]].vt.push(`${x.date} ${kurus(x.amount)} ${x.direction}`);
  const [y] = gun.split("-"); const yol = `overview/nakit-akisi?from=${gun}&to=${y}-12-31&overdue=1`; { const k0 = Object.keys(D.C)[0]; for (const [n, u] of [["yaş", "report-center/alacak-yaslandirma"], ["seçici", `invoices?tab=all&status=issued&pay=open&side=sale&account=${D.C[k0]}&limit=200`], ["nakit", yol]]) { const L = []; for (let i = 0; i < 3; i++) { const t = Date.now(); await get(w(u)); L.push(Date.now() - t); } (sonuc.sure ||= {})[`${ad} ${n}`] = L.join("/"); } }
  for (const [alan, a] of [["nf", api], ["nl", D.kisitli]]) { const r = await a.get(w(yol)); const v = r.data?.data ?? r.data; if (r.status !== 200) { sonuc.nakitHata = `${alan} ${r.status} ${JSON.stringify(v).slice(0, 200)}`; continue; } for (const x of [...v.rows, ...v.overdue]) if (isim[x.party]) R[isim[x.party]][alan].push(`${x.date} ${kurus(x.amount)} ${x.direction} ${x.source || ""}`); }
  const mob = (await get(w("accounts?limit=2000&status=all"))).accounts; for (const m of mob) if (isim[m.name]) R[isim[m.name]].mob = `${kurus(m.balance)}/${kurus(m.overdue ?? m.overdueDebt ?? 0)}`;
  for (const k in D.C) {
    const o = await p.oku(D.C[k]); Object.assign(R[k], { bak: o.bakiye, gec: o.gecikmis, sq: o.supheli, kart: o.kart });
    const d = await get(w(`accounts/${D.C[k]}/doubtful`)); R[k].kay = d.records.map(x => `${x.status}:${kurus(x.remaining ?? x.open ?? (x.remainingMinor ?? 0) / 100)}`).join(" ");
    R[k].sec = (await p.secici(D.C[k])).filter(x => x.kalan).map(x => `${fno[x.no] || x.no} ${x.kalan}`).sort();
    for (const x of ["af", "vt", "nf", "nl"]) R[k][x].sort();
  }
  const m = await get(w("ledger")); const hes = kod => kurus((m.trial.accounts.find(r => String(r.code) === kod) || {}).balance);
  const mut = await get(w("ledger/integrity"));
  sonuc.oku[ad] = { R, hesap: ["120", "128", "129", "654", "340"].map(x => `${x}=${hes(x)}`).join(" "), mut: mut.ok || JSON.stringify(mut.checks.filter(x => x.ok === false)).slice(0, 700) };
}
try {
  if (!devam) {
    D.company = (await api.post("/api/companies", { name: "Kontrol" })).data.company.id; p = islemler(api, D.company);
    await p.ok("b", api.post(w("bank/setup/dismiss"), {}));
    D.banka = (await p.ok("banka", api.post(w("bank/accounts"), { bankName: "Banka", name: "Vadesiz", kind: "demand", currency: "TRY", usePos: false, opening: { date: "2026-01-01", amount: "0", confirmed: true } }))).id;
    const rol = await p.ok("rol", api.post("/api/admin/roles", { name: "Kısıtlı", permissions: ["overview.view"] })); D.rol = rol.id || rol.role?.id;
    for (const k in SEN) { D.C[k] = await p.cari(`Cari ${k}`); D.O[k] = {}; }
  } else p = islemler(api, D.company);
  if (devam) { const c = side.server.client(); await c.login("kisitli", "Personel-2026!"); D.kisitli = c; } else D.kisitli = await createUser(side.server, api.client, { username: "kisitli", role: D.rol });
  if (!devam) { const us = await get("/api/admin/users"); const u = (us.users || us).find(x => x.username === "kisitli"); await p.ok("erişim", api.put(`/api/companies/access/${u.id}`, { companies: [D.company] })); }
  const E = { rapor: async () => { s.gun("2027-01-25"); D.gun = "2027-01-25"; const R = {}; const al = async (n, u, a = api) => { const r = await a.get(w(u)); R[n] = JSON.stringify(r.data).replace(/"(generatedAt|createdAt|updatedAt|now|serverTime)":"[^"]*"/g, ""); };
      const L = await get(w("report-center")); const ids = (L.reports || L.groups?.flatMap(g => g.reports) || []).map(x => x.id); R.idler = ids.length; for (const id of ids) await al(`r:${id}`, `report-center/${id}`);
      for (const u of ["overview", "dues", "accounts?limit=2000&status=all", "invoices?tab=all&limit=200", "overview/vade-takip", "overview/mizan", "ledger", "doubtful", "overview/nakit-akisi?from=2027-01-25&to=2027-12-31&overdue=1"]) await al(u.split("&")[0], u); await al("KISITLI nakit", "overview/nakit-akisi?from=2027-01-25&to=2027-12-31&overdue=1", D.kisitli); for (const k in D.C) await al(`cari ${k}`, `accounts/${D.C[k]}`);
      sonuc.rapor = R; }, onk: () => yur(g => g <= "2026-12-31"), okuk: () => oku("k", "2026-12-31"), geri: async () => { const g = await api.post("/api/admin/devir/geri-al", { company: D.company, confirm: "002", onay: "GERİ AL", password: (await import(pathToFileURL(path.join(kok, "test/helpers.mjs")).href)).ADMIN_PASSWORD, gerekce: "deneme" }); const j = g.status === 200 ? await bekle(`/api/admin/devir/geri-al/${g.data.id}`) : { state: g.status, neden: g.data }; sonuc.devir.geri = j.state === "done" ? "tamam" : j; D.devirli = false; },
    on: () => yur(g => g < YENI), devir: () => devret("birinci", "2026-12-31", YENI), ilk: () => oku("ilk", YENI), son: () => yur(g => g >= YENI && g < "2027-02-01"), oku: () => oku("son", "2027-01-25"),
    yenile: async () => {
      const b = await api.post("/api/admin/devir/yenile", { company: D.company, gerekce: "deneme", uyari: true }); let j = b.data; if (b.status !== 200) return void (sonuc.devir.yenile = { hata: b.data });
      if (j.state !== "oturum") j = await bekle(`/api/admin/devir/yenile/${j.id}`); if (j.state !== "oturum") return void (sonuc.devir.yenile = j);
      if (process.env.DUZELT) { const O2 = u => `${u}&hofArchive=2026&yenile=${j.id}`; for (const [k, l] of Object.entries((await import("./hucre.mjs")).duzeltme)) for (const x of l) { const C = D.C[k]; if (!C) continue; let r; const n = v => String(v / 100);
        if (x.tip === "sil") r = await api.del(O2(w(`accounts/${C}/entries/${D.O[k][`t${x.n}`]}`))); else if (x.tip === "duzelt") r = await api.put(O2(w(`accounts/${C}/entries/${D.O[k][`t${x.n}`]}`)), { kind: "in", amount: n(x.t), date: x.g, note: "arşivde düzeltme", method: "cash", similarOk: true, cashForce: true, invoiceId: "" }); else r = await api.post(O2(w(`accounts/${C}/entries`)), { kind: x.tip, amount: n(x.t), date: x.g, note: "arşivde ek", method: "cash", similarOk: true, cashForce: true });
        (sonuc.duzeltme ||= []).push(`${k} ${x.tip} ${r.status} ${r.status === 200 ? "" : JSON.stringify(r.data).slice(0, 250)}`); } }
      const f = await api.post(`/api/admin/devir/yenile/${j.id}/bitir`, {}); const z = f.status === 200 ? await bekle(`/api/admin/devir/yenile/${j.id}`) : { state: f.status, nedenler: f.data };
      (sonuc.devir.yenile ||= []).push(z.state === "done" ? "tamam" : z.nedenler || z);
    }, okuy: () => oku("yenilenmis", "2027-01-25"), devir2: () => devret("ikinci", "2027-12-31", "2028-01-05"), oku2: () => oku("ikinci", "2028-01-20"),
  };
  for (const e of evreler.split(",")) { await E[e](); if (e.startsWith("devir") && sonuc.devir[e === "devir" ? "birinci" : "ikinci"] !== "tamam") break; }
} finally {
  const { kisitli, ...yaz } = D; writeFileSync(cikti, JSON.stringify({ ...sonuc, log: D.log }, null, 1)); if (kls) { writeFileSync(durumDosya, JSON.stringify(yaz)); await side.server.app.close(); } else await side.server.close();
}
console.log(cikti, JSON.stringify(sonuc.devir).slice(0, 1500), sonuc.nakitHata || "", opt("--sure") ? JSON.stringify(sonuc.sure) : "", Object.entries(sonuc.oku).map(([k, v]) => `${k} ${v.hesap} mut=${v.mut}`).join("\n"));
process.exit(0);
