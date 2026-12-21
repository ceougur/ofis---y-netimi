// MS/UX son aday bulguları — ana oturumun bağımsız yeniden üretimi: ORTA-2 (yıl sonuna kadar kilitlenip devredilmiş dosyada Devri Yenile oturumu 2026 kaydını reddediyor;
// ret iletisinin önerdiği kilit değişikliği oturumda yapılamıyor). Kontrol: kilit 30.11.2026 ile aynı kayıt kabul edilmeli.
// Kullanım: KOD=<program ağacı> HUKUK_LICENSE_URL=http://127.0.0.1:9 node repro2.mjs
import path from "node:path";
import { pathToFileURL } from "node:url";

const KOD = process.env.KOD;
const al = p => import(pathToFileURL(path.join(KOD, p)).href);
const { boot, takas, at } = await al("test/fixtures/devir-d4b2-ortak.mjs");
const { yenileBaslat, oturum } = await al("test/fixtures/d4c2-yenile-ortak.mjs");
const { must } = await al("test/fixtures/devir-d4c1-ortak.mjs");
const NOW = { time: "2027-01-05T10:15:00+03:00", fixed: true };

for (const kilit of ["2026-12-31", "2026-11-30"]) {
  const side = await boot({ now: NOW });
  try {
    const api = side.api;
    const B = (await must("şirket", api.post("/api/companies", { name: `Kilit ${kilit}` }))).company.id;
    const q = (l, u, b) => must(l, api.post(at(u, B), b));
    const zeta = (await q("Zeta", "/api/workspace/accounts", { name: "Zeta Kırtasiye", type: "customer" })).id;
    await q("Zeta borç", `/api/workspace/accounts/${zeta}/entries`, { kind: "debt", amount: "1100", date: "2026-12-10", note: "Aralık" });
    await must("kilit", api.put(at("/api/admin/period-lock", B), { lockedUntil: kilit }));
    const dd = await takas(api, { company: B });
    console.log(`\n== kilit ${kilit}: devir ${dd.job.state}`, JSON.stringify(dd.job.nedenler || []).slice(0, 200));
    const job = await yenileBaslat(api, B);
    const r = await api.post(oturum(`/api/workspace/accounts/${zeta}/entries`, B, job), { kind: "debt", amount: "100", date: "2026-12-30", note: "Oturum" });
    console.log(`   30.12.2026 kaydı → ${r.status} ${r.data?.code || ""} ${(r.data?.error || "").slice(0, 420)}`);
    if (r.data?.ileti) console.log(`   ileti: ${JSON.stringify(r.data.ileti).slice(0, 700)}`);
    const lock = await api.put(oturum("/api/admin/period-lock", B, job), { lockedUntil: "2026-12-29" });
    console.log(`   oturumda kilit 29.12 → ${lock.status} ${lock.data?.code || ""} ${(lock.data?.error || "").slice(0, 300)}`);
    const g = await api.get(oturum("/api/workspace/ledger/lock", B, job));
    console.log(`   oturumun kilit kartı → ${g.status} ${JSON.stringify(g.data).slice(0, 260)}`);
    if (r.status === 200) {
      const done = await api.post(`/api/admin/devir/yenile/${job.id}/bitir`, {});
      console.log(`   bitir → ${done.status}`);
    } else await api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {});
  } finally {
    await side.server.app.close().catch(() => {});
  }
}
