// İş emri hazırlığı: yaşayan mutantların hücreleri DEĞİŞMEMİŞ programda (withDevir saf işlevi) doğrulanır.
import path from "node:path"; import { pathToFileURL } from "node:url";
import { mkdirSync, readdirSync, readFileSync, writeFileSync, symlinkSync, existsSync, rmSync } from "node:fs";
const LIB = path.join(process.env.KOK, "server/lib"), kaynak = readFileSync(path.join(LIB, "obligation-queue.mjs"), "utf8");
const M = { asil: null, "havuz-biri-yeter": ["shareLines.every(line => line.sourceId)", "shareLines.some(line => line.sourceId)"], "fold-vade-satirdan": ["vade: dueDates.get(line.id) || line.date, left:", "vade: line.dueDate || line.date, left:"], "fold-vade-yok": ["text(y.vade, x.vade) || text(y.line.id, x.line.id)", "text(y.line.id, x.line.id)"], "fold-sira-ters": ["text(y.vade, x.vade) || text(y.line.id, x.line.id)", "text(x.vade, y.vade) || text(x.line.id, y.line.id)"], "hareket-gunu-yok": ["movementDayOf(line.note) || vade : cardDay.get(id)", "vade : cardDay.get(id)"], "fatura-payi-gunu-tasinmaz": ["if (share || line.devirLead) lastShareDay", "if (share) lastShareDay"], "en-eskiden-konur": ["const newestFirst = [...sorted].reverse();", "const newestFirst = [...sorted];"] };
for (const [ad, m] of Object.entries(M)) {
const kok = path.join(process.env.TMPDIR, "mut-" + ad, "server"), dir = path.join(kok, "lib"); rmSync(path.dirname(kok), { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
for (const f of readdirSync(LIB)) if (f !== "obligation-queue.mjs") symlinkSync(path.join(LIB, f), path.join(dir, f));
if (m && kaynak.split(m[0]).length !== 2) console.log("BULUNAMADI", ad, kaynak.split(m[0]).length);
writeFileSync(path.join(dir, "obligation-queue.mjs"), m ? kaynak.replace(m[0], m[1]) : kaynak);
const { withDevir } = await import(pathToFileURL(path.join(dir, "obligation-queue.mjs")).href); console.log("==", ad);
const net = n => ({ id: "devir-2026-cari-C-devir-bakiyesi", origin: "account", kind: "debt", date: "2027-01-01", at: "1", debit: n, credit: 0 });
const kart = (planId, toplam, odenen, pay) => ({ id: `plan:${planId}`, origin: "plan", kind: "plan", planId, date: "2026-12-01", at: "1", debit: toplam, credit: 0, devirCard: true, devirTotal: toplam, devirPaid: odenen, devirShare: pay });
const acilis = (planId, odenen) => ({ id: `plan-entry:devir-2026-kart-${planId}`, origin: "plan", kind: "in", planId, date: "2027-01-01", at: "1", debit: 0, credit: odenen, devirOpening: true });
const pay = (sira, kalem, tutar, sourceId, ek = {}) => ({ id: `devir-2026-supheli-S:${sira}${kalem}`, origin: "account", kind: "debt", date: "2027-01-01", at: "1", debit: tutar, credit: 0, sourceId, note: "", ...ek });
const t = (id, seq, dueDate, amount) => ({ id, seq, dueDate, amount });
const kos = (lines, schedules, dueDates = {}) => { const r = withDevir({ lines, schedules: new Map(Object.entries(schedules)), dueDates: new Map(Object.entries(dueDates)), offsets: [] }).lines; return { acilis: Object.fromEntries(r.filter(l => l.devirOpening).map(l => [l.planId, l.credit])), pay: Object.fromEntries(r.filter(l => l.id.includes("-supheli-")).map(l => [l.id.split(":")[1], [l.debit, l.devirDay || ""]])), yer: r.filter(l => l.devirPlaces).map(l => [l.planId, [...l.devirPlaces]]), kalem: r.filter(l => l.id.includes("-kalem-")).map(l => [l.debit, l.date]) }; };
const yaz = (ad, v) => console.log(ad, JSON.stringify(v));
const A2 = [t("A1", 1, "2027-02-01", 300), t("A2", 2, "2027-03-01", 300)], B2 = [t("B1", 1, "2027-01-15", 300), t("B2", 2, "2027-02-15", 300)];
yaz("Y2 havuz-biri-yeter", kos([net(300), kart("A", 300, 0, 200), acilis("A", 0), kart("B", 300, 100, 100), acilis("B", 100), pay(1, "t.A1", 100, "A"), pay(2, "t.SILINDI", 100, "")], { A: [t("A1", 1, "2027-02-01", 300)], B: [t("B1", 1, "2027-03-01", 300)] }));
yaz("Y3 fold-vade / vadeye-bakilmaz", kos([net(0), kart("A", 150, 0, 0), acilis("A", 50), pay(1, "t.S1", 100, "A"), pay(2, "t.S2", 100, "A")], { A: [t("A1", 1, "2027-04-01", 150)] }, { "devir-2026-supheli-S:1t.S1": "2027-03-01", "devir-2026-supheli-S:2t.S2": "2027-02-01" }));
yaz("Y4 en-eskiden-konur", kos([net(0), kart("A", 200, 0, 0), acilis("A", 100), pay(1, "t.S1", 100, "A")], { A: [t("A1", 1, "2027-02-01", 100), t("A2", 2, "2027-03-01", 100)] }, { "devir-2026-supheli-S:1t.S1": "2027-01-20" }));
yaz("Y5 hareket-gunu-yok", kos([net(0), pay(1, "f", 100, "", { note: "Şüpheli Alacak (S · Kalem 10.11.2026)" })], {}, { "devir-2026-supheli-S:1f": "2027-02-20" }));
yaz("Y6", kos([net(0), { id: "devir-2026-kalem-inv:F", origin: "account", kind: "debt", date: "2027-01-01", at: "1", debit: 100, credit: 0, note: "Devir: F1 (01.12.2026)" }, pay(1, "i.F", 200, "")], {}, { "devir-2026-kalem-inv:F": "2027-02-10", "devir-2026-supheli-S:1i.F": "2027-02-10" }));
rmSync(path.dirname(kok), { recursive: true, force: true }); }
