// Devir "Devir Denetimi Tutmadı" ile duruyor mu: hangi adım gerekli, 2.5.4'te nasıl
import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os"; import path from "node:path";
const T = (process.env.DEPO || "/home/user/ofis---y-netimi/.claude/worktrees/agent-a34a2d33cee999732") + "/test/"; const { bootVersion } = await import(T + "guvenilirlik/surumler.mjs");
const { devret, fatura, faturaya, iade, kos, parcaliFatura, supheli, borcYaz } = await import(T + "fixtures/ikiz-255-ortak.mjs");
const eskiAc = async a => { const kok = mkdtempSync(path.join(tmpdir(), "s5-")); const e = await bootVersion("v2.5.4", { dataDir: kok + "/d", backupDir: kok + "/b", now: a.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } }); return { server: { app: e.app, base: e.base, close: () => e.close() }, api: await e.login(), app: e.app }; };
const TEMEL = [parcaliFatura("01.10", 1000), fatura("02.10", 500), iade("05.10", 0, 400), supheli("06.10", 1100)];
const S = { "önce 800 (03.01), sonra kilit 31.12": [800, "", 0, "03.01", true], "önce 800 (03.01), sonra kilit 31.12 + 31.01": [800, "2027-01-31", 0, "03.01", true], "800 (06.01), HİÇ kilit yok": [800, "", 0, "06.01", false], "800 (06.01), yalnız 31.01 kilidi (05.02'de)": [800, "2027-01-31", 0, "06.01", false] };
for (const [surum, ac] of process.env.ESKI ? [["2.5.4", eskiAc]] : [["YENİ", null]]) for (const [ad, [t, kilit, borc, gun, k3112]] of Object.entries(S)) {
  try { await kos({ kilit: k3112, devirli: false, raporlu: false, mutabakat: false, okumalar: ["2027-01-20"], bootIle: ac, hucreler: { P: { adim: [...TEMEL, ...(borc ? [borcYaz("10.12", borc)] : []), faturaya(gun, 0, t)] } }, sonra: async ({ p, O, side, company, s }) => {
    const oku = async () => { const c = (await p.api.get(p.w(`accounts/${O.P.C}`))).data; const r = (await p.api.get(p.w(`accounts/${O.P.C}/doubtful`))).data.records; const m = (await p.api.get(p.w("ledger/integrity"))).data; const sp = r.reduce((q, x) => q + (x.status === "open" ? x.remainingMinor : 0), 0) / 100; return `bakiye ${c.totals.balance} şüpheli ${sp} Mutabakat ${m.ok ? "yeşil" : "KIRMIZI"}`; };
    s.gun("2027-02-05"); if (kilit) await p.kilit(kilit); const o = await oku(); s.gun("2027-02-10"); let son = "devir tamam"; try { await devret(side.api, company); } catch (e) { son = "DEVİR DURDU: " + String(e.message).replace(/\s+/g, " ").slice(0, 420); } console.log(`${surum} · ${ad}: ${o} → ${son}${son === "devir tamam" ? " · " + await oku() : ""}`);
  } }); } catch (e) { console.log(`${surum} · ${ad}: HATA ${String(e.message).replace(/\s+/g, " ").slice(0, 300)}`); }
}
process.exit(0);
