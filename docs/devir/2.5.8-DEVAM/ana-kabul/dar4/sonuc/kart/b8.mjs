// Satır 59: aynı gün sabah ödeme, öğleden sonra şüpheli; ödemenin tutarı/günü yanlış düzeltilir, sonra doğrusuna döner; sil / geri yükle ↔ hiç dokunulmamış ikizi
import { kur, yurut, rng } from "./lib.mjs"; const A = await kur(process.argv[2]); const s = A.saat("2026-11-08");
const side = await A.boot({ log: A.createLogger("silent"), now: s.now }); const G = "2026-11-08", DUN = "2026-11-07", YARIN = "2026-11-09";
try {
  const company = (await side.api.post("/api/companies", { name: "S" })).data.company.id, p = A.islemler(side.api, company); const Z = "?force=1&cashForce=1&stockForce=1";
  const geri = async ref => { const u = p.w("x").replace("/api/workspace/x", "/api/admin/trash"); const row = (await p.ok("ç", p.api.get(u))).find(r => r.ref === ref || r.id.endsWith(":" + ref)); return p.api.post(u.replace("/trash", "/trash/restore"), { id: row.id, force: true, cashForce: true }); };
  const hal = async C => { const c = await p.ok("c", p.api.get(p.w(`accounts/${C}`))); const { records } = await p.ok("ş", p.api.get(p.w(`accounts/${C}/doubtful`))); return JSON.stringify([c.totals.balance, c.totals.overdueDebt, records.map(r => r.remainingMinor / 100).sort()]); };
  const TUR = ["bağsız", "faturaya", "karttan", "artan"]; const say = {}, orn = [];
  const N = +process.argv[4] || 60; for (let t = +process.argv[3] || 1, n = 0; n < N; n++, t++) {
    const R = rng(t), tur = TUR[t % 4], borc = R.int(5, 12) * 100, od = R.int(1, 3) * 100, sup = borc - od - (R.ch(0.5) ? 0 : 100);
    const bas = async ad => { const C = await p.cari(ad); let inv = "", k = ""; if (tur === "karttan") { k = await p.kart(C, "2026-11-01", borc, 2, "2026-11-05"); } else inv = (await p.fatura(C, "2026-11-01", 1, { rest: "open" }, { fiyat: borc })).id;
      if (tur === "artan") await p.supheli(C, 50, "2026-11-05");
      let e; if (k) { await p.karttan(C, od, G, k); e = (await p.ok("k", p.api.get(p.w(`plans/${k}`)))).entries.at(-1).id; } else e = (await p.kayit(C, "in", od, G, tur === "faturaya" ? { invoiceId: inv } : {})).entryId;
      await p.supheli(C, tur === "artan" ? sup - 50 > 0 ? sup - 50 + 0 : 50 : sup, G); return { C, k, e, inv }; };
    const a = await bas(`A${t}`), b = await bas(`B${t}`); const iz = [];
    const put = async (tutar, gun) => { const r = a.k ? await p.api.put(p.w(`plans/${a.k}/entries/${a.e}`), { kind: "in", amount: String(tutar), date: gun, method: "cash", note: "", similarOk: true, cashForce: true }) : await (async () => { const row = (await p.ok("c", p.api.get(p.w(`accounts/${a.C}`)))).entries.find(x => x.id === a.e); return p.api.put(p.w(`accounts/${a.C}/entries/${a.e}`), { kind: "in", amount: String(tutar), date: gun, method: "cash", note: row.note, invoiceId: row.invoiceId || "", doubtfulSkip: row.doubtfulSkip, similarOk: true, cashForce: true }); })(); iz.push(`PUT ${tutar} ${gun} ${r.status}${r.status === 200 ? "" : " " + (r.code || r.data?.code)}`); };
    for (let i = R.int(1, 3); i > 0; i--) { if (R.ch(0.25)) { const u = a.k ? `plans/${a.k}/entries/${a.e}` : `accounts/${a.C}/entries/${a.e}`; const r = await p.api.del(p.w(u + Z)); const q = r.status === 200 ? await geri(a.e) : {}; iz.push(`SİL ${r.status} GERİ ${q.status}`); } else await put(R.int(1, Math.ceil(borc / 100) + 1) * 100, R.pick([G, G, G, DUN, "2026-11-05"])); }
    await put(od, G); const x = await hal(a.C), y = await hal(b.C); const q = (say[tur] ||= { top: 0, fark: 0 }); q.top++; if (x !== y) { q.fark++; orn.push([t, tur, `borç ${borc} ödeme ${od} şüpheli ${sup}`, iz.join(", "), "düzeltilen", x, "ikiz", y]); }
  }
  console.log(say); for (const o of orn.slice(0, 12)) console.log(...o); try { await p.mutabakat("x"); console.log("mutabakat ok"); } catch (e) { console.log(String(e.message).slice(0, 600)); }
} finally { await side.server.close(); }
