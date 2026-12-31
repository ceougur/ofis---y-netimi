// 13/7-1.11 madde 4: arşiv okunamazken silinmiş Değersiz satırı geri yüklenir (pay ikinci kez alınabiliyor mu) + madde 6 ikizi.
import { agac } from "./ortak.mjs"; import { renameSync } from "node:fs"; import path from "node:path"; import { DatabaseSync } from "node:sqlite";
const { archiveFileOf } = await import(`${agac}/server/lib/devir/archives.mjs`); const { liveOf } = await import(`${agac}/test/fixtures/devir-d4c1-ortak.mjs`);
const { previewOf } = await import(`${agac}/test/fixtures/devir-d4b1-ortak.mjs`); const { at, waitJob } = await import(`${agac}/test/fixtures/devir-d4b2-ortak.mjs`);
const { degersiz } = await import(`${agac}/test/fixtures/degersiz-kdv-255-ortak.mjs`); const { dosyaAc, islemler } = await import(`${agac}/test/fixtures/fatura-255-ortak.mjs`);
const D = await dosyaAc("2026-11-10"); D.tik(); const company = (await D.ok("şirket", D.api.post("/api/companies", { name: "Devirli", select: false }))).company.id;
const p = degersiz(islemler(D.srv.app, D.api, { adres: u => at(u, company) })); const canli = liveOf({ server: { app: D.srv.app }, api: D.api }, company);
p.satirlar = (sql, ...a) => { const db = new DatabaseSync(canli, { readOnly: true }); try { return db.prepare(sql).all(...a); } finally { db.close(); } };
const C = await p.cari("Arşiv"); await p.fatura(C, "2026-11-10", { net: 5000, kdv: 20, vade: "2026-11-15" }); await p.fatura(C, "2026-11-10", { net: 5000, kdv: 10, vade: "2026-11-20" });
D.gun("2026-12-01"); const did = await p.supheliAl(C, 11500, "2026-12-01"); D.gun("2026-12-10"); await p.degersiz(C, did, 3000, "2026-12-10", { vatShare: true });
D.gun("2027-01-02"); for (const m of ["2026-11", "2026-12"]) await p.mahsup(m); D.gun("2027-01-05"); const pr = await previewOf(D.api, { company, cutoff: "2026-12-31" }); const st = await D.api.post("/api/admin/devir/uygula", { company, cutoff: "2026-12-31", option: "borc-alacak", previewId: pr.id }); console.log("devir", (await waitJob(D.api, st.data.id)).state);
D.gun("2027-02-20"); await p.degersiz(C, did, 3000, "2027-02-20", { vatShare: true }); await p.sil2(C, did, p.satir(did)); await p.degersiz(C, did, 3000, "2027-02-20", { vatShare: true }); console.log("2027 payları", p.paylar(did), "(2026'da 500; faturanın KDV'si 1.000)");
const dene = async ad => { try { await p.geriYukle(); console.log(ad, "KABUL; 2027 payları", p.paylar(did)); } catch (e) { console.log(ad, "RET", String(e.message).slice(0, 180)); } };
await dene("arşiv yerinde"); const f = archiveFileOf(path.dirname(canli), "2026"); renameSync(f, `${f}.gizli`); await dene("arşiv yok"); renameSync(`${f}.gizli`, f);
const m = await p.oku("ledger/integrity"); console.log("mutabakat", m.ok); await D.close(); process.exit(0);
