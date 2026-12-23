// yonlu: SENARYO dosyasi { ad: [adim..] }, DEVIRLER ve OKU ortamdan
// node fuzz.mjs <kod> <devirli 0|1> <tohum> <adet> <cikti> [profil] [yalniz cari no,..]
import { writeFileSync } from "node:fs";
import { yukle, saat, rng, bekle, islem, devret, oku, raporlar, kurus, Red, at } from "./ortak.mjs";
const [kod, dev, tohum, adet, cikti, profil = "genel", yalniz = ""] = process.argv.slice(2);
const devirli = dev === "1";
export function uret(seed, no, profil) {
  const r = rng(seed * 7919 + no * 104729 + 17);
  const sec = l => l[Math.floor(r() * l.length)];
  const VADE = ["2027-01-10", "2027-02-10", "2027-02-10", "2027-03-10", "2027-04-10"];
  const G1 = ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-05", "2026-12-08"];
  const once = [];
  const kartSay = profil === "sira" ? 1 + Math.floor(r() * 2) : 1 + Math.floor(r() * 3);
  const kart = gun => ({ gun, op: sec(["fkart", "fkart", "elkart", "pkart", "bkart"]), tutar: sec([100, 200, 300, 400, 600]), adet: sec([1, 1, 2, 2, 3]), vade: sec(VADE), pesin: sec([50, 100]) });
  for (let i = 0; i < kartSay; i += 1) once.push(kart(sec([...G1, "2026-12-15", "2026-12-20"])));
  const f = profil === "sira" ? 1 + Math.floor(r() * 3) : r() < 0.6 ? 1 + Math.floor(r() * 2) : 0;
  for (let i = 0; i < f; i += 1) {
    const x = r();
    const gun = sec([...G1, "2026-12-15"]);
    if (x < 0.5) once.push({ gun, op: "fatura", tutar: sec([80, 120, 200, 250]), vade: sec(VADE) });
    else if (x < 0.8) once.push({ gun, op: "borc", tutar: sec([70, 110, 160]), vade: r() < 0.7 ? sec(VADE) : "" });
    else once.push({ gun, op: "geri", tutar: sec([30, 60]) });
  }
  const para = Math.floor(r() * 3);
  for (let i = 0; i < para; i += 1) once.push({ gun: sec([...G1, "2026-12-12", "2026-12-18", "2026-12-22"]), op: sec(["tahsilat", "tahsilat", "karttan", "bagli"]), tutar: sec([50, 90, 130, 210, 350]), k: Math.floor(r() * 3) });
  const sup = r() < 0.1 ? 0 : r() < 0.7 ? 1 : 2;
  for (let i = 0; i < sup; i += 1) once.push({ gun: sec(["2026-12-04", "2026-12-10", "2026-12-21", "2026-12-28"]), op: "supheli", oran: sec([0.15, 0.35, 0.5, 0.8, 1]) });
  const sonra = [];
  const n = 1 + Math.floor(r() * 4);
  for (let i = 0; i < n; i += 1) {
    const op = sec(["dagit", "dagit", "dagit", "taksitsil", "taksitekle", "taksittutar", "taksitvade", "taksitvade", "tahsilat", "tahsilat", "karttan", "karttan", "bagli", "kiade", "siade", "coz", "degersiz", "alis", "kapat", "kapatkalsin", "kartsil", "yfatura", "ykart", "yborc", "geri", "supheli"]);
    sonra.push({ gun: sec(["2027-01-06", "2027-01-08", "2027-01-11", "2027-01-13", "2027-02-01", "2027-02-15"]), op, k: Math.floor(r() * 3), no: Math.floor(r() * 3), tutar: sec([40, 90, 130, 200, 320]), adet: sec([1, 2, 3, 4]), vade: sec([...VADE, "2027-01-25", "2027-05-10"]), oran: sec([0.2, 0.5, 1]) });
  }
  if (r() < 0.8) sonra.push({ gun: sec(["2027-01-13", "2027-02-01"]), op: "tahsilat", tutar: sec([50, 100, 150]) });
  const sirala = l => l.map((x, i) => [x, i]).sort((a, b) => a[0].gun.localeCompare(b[0].gun) || a[1] - b[1]).map(([x]) => x);
  return [...sirala(once), ...sirala(sonra)];
}
async function uygula(p, o, s) {
  const { C } = o; const { gun } = s;
  const K = () => { if (!o.k.length) throw new Red("kart yok"); return o.k[s.k % o.k.length]; };
  const item = async () => { const pl = await p.plan(K()); if (!pl.items.length) throw new Red("taksit yok"); return pl.items[s.no % pl.items.length]; };
  const post = (ad, u, b) => p.ok(ad, p.api.post(p.w(u), b));
  switch (s.op) {
    case "fkart": case "pkart": {
      const f = await p.fatura(C, gun, s.tutar + (s.op === "pkart" ? s.pesin : 0), { taksit: { count: s.adet, firstDue: s.vade, everyMonths: 1 }, pesin: s.op === "pkart" ? s.pesin : 0 });
      o.f.push(f); o.k.push(f.planId); return;
    }
    case "elkart": case "bkart": case "ykart": {
      const id = await p.kart(C, gun, s.tutar, s.adet, s.vade); o.k.push(id);
      if (s.op === "bkart") { const pl = await p.plan(id); const it = pl.items.at(-1); await p.ok("taksit düşür", p.api.put(p.w(`plans/${id}/items/${it.id}`), { amount: String(Math.max(10, Math.floor(it.amount / 2))) })); }
      return;
    }
    case "fatura": case "yfatura": { const f = await p.fatura(C, gun, s.tutar, { vade: s.vade < gun ? gun : s.vade }); o.f.push(f); return; }
    case "borc": case "yborc": return p.kayit(C, "debt", s.tutar, gun, s.vade && s.vade >= gun ? { dueDate: s.vade } : {});
    case "geri": return p.kayit(C, "out", s.tutar, gun);
    case "tahsilat": return p.kayit(C, "in", s.tutar, gun);
    case "karttan": return post("karttan", `plans/${K()}/entries`, { kind: "in", amount: String(s.tutar), method: "cash", date: gun, similarOk: true, cashForce: true });
    case "kiade": return post("taksit iadesi", `plans/${K()}/entries`, { kind: "out", amount: String(s.tutar), method: "cash", date: gun, similarOk: true, cashForce: true });
    case "bagli": { const l = await p.secici(C); if (!l.length) throw new Red("fatura yok"); l.sort((a, b) => String(a.no).localeCompare(String(b.no))); const x = l[(s.k || 0) % l.length]; return p.kayit(C, "in", Math.min(s.tutar, x.kalan / 100), gun, { invoiceId: x.id }); }
    case "supheli": { const c = await p.ok("cari", p.api.get(p.w(`accounts/${C}`))); const b = Math.floor((kurus(c.totals.balance) - kurus(c.totals.doubtfulQueue)) / 1000 * s.oran) * 10; if (b < 10) throw new Red("şüpheli için bakiye yok"); return p.supheli(C, b, gun); }
    case "dagit": return post("dağıt", `plans/${K()}/distribute`, { count: s.adet, firstDue: s.vade < gun ? gun : s.vade, everyMonths: 1 });
    case "taksitsil": { const it = await item(); return p.ok("taksit sil", p.api.del(p.w(`plans/${K()}/items/${it.id}`))); }
    case "taksitekle": return post("taksit ekle", `plans/${K()}/items`, { amount: String(s.tutar), dueDate: s.vade });
    case "taksittutar": { const it = await item(); return p.ok("taksit tutar", p.api.put(p.w(`plans/${K()}/items/${it.id}`), { amount: String(s.tutar) })); }
    case "taksitvade": { const it = await item(); return p.ok("taksit vade", p.api.put(p.w(`plans/${K()}/items/${it.id}`), { dueDate: s.vade })); }
    case "siade": { const l = o.f.filter(f => f.kind === "sale"); if (!l.length) throw new Red("iade: fatura yok"); const f = l[s.k % l.length]; return p.iade(C, f, gun, Math.min(s.tutar, f.fiyat)); }
    case "coz": { const l = (await p.kayitlar(C)).filter(x => x.status === "open"); if (!l.length) throw new Red("şüpheli yok"); return post("şüpheliden çıkar", `accounts/${C}/doubtful/${l[0].id}/release`, { date: gun, reason: "other", note: "x" }); }
    case "degersiz": { const l = (await p.kayitlar(C)).filter(x => x.status === "open"); if (!l.length) throw new Red("şüpheli yok"); return post("değersiz", `accounts/${C}/doubtful/${l[0].id}/write-off`, { amount: String(s.tutar), date: gun }); }
    case "alis": return p.fatura(C, gun, s.tutar, { kind: "purchase", vade: s.vade < gun ? gun : s.vade });
    case "kapat": return p.ok("kart kapat", p.api.put(p.w(`plans/${K()}`), { status: "closed", closeRule: "drop", remainder: "drop" }));
    case "kapatkalsin": return p.ok("kart kapat", p.api.put(p.w(`plans/${K()}`), { status: "closed" }));
    case "kartsil": return p.ok("kart sil", p.api.del(p.w(`plans/${K()}`)));
    default: throw new Error(s.op);
  }
}
if (cikti) {
  const m = await yukle(kod);
  const s = saat("2026-01-02");
  const side = await m.boot({ now: s.now });
  const SEN = JSON.parse((await import("node:fs")).readFileSync(process.env.SENARYO)); const nolar = Object.keys(SEN).filter(k => !yalniz || yalniz.split(",").includes(k));
  const sonuc = { kod, devirli, tohum, profil, cari: {}, mutabakat: {}, kesik: {} };
  try {
    const company = (await side.api.post("/api/companies", { name: "DK Son" })).data.company.id;
    const p = islem(side.api, company);
    s.gun("2026-11-30");
    const O = {};
    for (const no of nolar) { O[no] = { ad: `Cari Z${no}Q`, k: [], f: [], adim: SEN[no], red: [] }; O[no].C = await p.cari(O[no].ad); sonuc.cari[no] = { adim: O[no].adim, red: O[no].red, oku: {} }; }
    const DEVIRLER = JSON.parse(process.env.DEVIRLER || '{"2027-01-05":"2026-12-31"}'); const OKU = (process.env.OKU || "2027-01-15,2027-02-12,2027-03-12").split(",");
    const gunler = [...new Set([...Object.values(O).flatMap(o => o.adim.map(a => a.gun)), ...Object.keys(DEVIRLER), ...OKU])].sort();
    for (const gun of gunler) {
      s.gun(gun);
      if (DEVIRLER[gun] && devirli) { await devret(side.api, company, DEVIRLER[gun]); for (const o of Object.values(O)) for (const f of o.f) f.arsiv ||= `arsiv:${DEVIRLER[gun].slice(0, 4)}:${f.id}`; }
      for (let j = 0; ; j += 1) {
        const is = Object.values(O).map(o => [o, o.adim.filter(a => a.gun === gun)[j]]).filter(([, a]) => a);
        if (!is.length) break;
        if (j) await bekle(1050);
        for (const [o, a] of is) try { await uygula(p, o, a); } catch (e) { if (!(e instanceof Red)) throw e; o.red.push(`${gun} ${a.op}: ${e.message.slice(0, 170)}`); }
      }
      if (OKU.includes(gun)) {
        const { raporlar: rap, kesik } = await raporlar(p, Object.values(O).map(o => o.ad));
        if (kesik) sonuc.kesik[gun] = kesik;
        const dues = await side.api.get(p.w("dues?days=60"));
        for (const no of nolar) {
          const x = await oku(p, O[no], rap);
          const metin = l => JSON.stringify(l);
          x.takvim = dues.status === 200 ? (Array.isArray(dues.data) ? dues.data : dues.data.items || dues.data.rows || []).filter(d => metin(d).includes(O[no].ad)).map(d => `${d.date || d.dueDate}:${kurus(d.amount ?? d.remaining)}`).sort().join(" ") : `d${dues.status}`;
          sonuc.cari[no].oku[gun] = x;
        }
        const h = await p.ok("mizan", p.api.get(p.w("ledger")));
        sonuc.hesap = { ...(sonuc.hesap || {}), [gun]: Object.fromEntries(["120", "128", "129", "320", "340", "159"].map(k => [k, kurus(h.trial.accounts.find(a => String(a.code) === k)?.balance)])) };
        sonuc.mutabakat[gun] = await p.mutabakat();
      }
    }
  } finally { try { await side.server.close(); } catch {} }
  writeFileSync(cikti, JSON.stringify(sonuc));
  console.log(kod, devirli, tohum, "tamam", Object.keys(sonuc.cari).length, "red", Object.values(sonuc.cari).reduce((a, c) => a + c.red.length, 0), "mutabakat", Object.values(sonuc.mutabakat).filter(Boolean).length, "kesik", JSON.stringify(sonuc.kesik), JSON.stringify(Object.values(sonuc.cari).flatMap(c => c.red).slice(0, 3)));
  process.exit(0);
}
