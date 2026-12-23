// devir.mjs <kok> <dir> <sirket> <secenek>: d kopyasını 10.01.2027'de devreder (o kökün gerçek koduyla)
import { ac, saat, at, waitJob, YENI, SON3, ESKI } from "./ortak.mjs";
const [kok, dir, company = "sirket-001", option = "borc-alacak"] = process.argv.slice(2); const root = { yeni: YENI, eski: ESKI, son3: SON3 }[kok];
const S = saat("2027-01-10"); const side = await ac(root, dir, S.now); const { api } = side; const K = "2026-12-31";
const p = await api.post("/api/admin/devir/preview", { company, cutoff: K, option }); if (p.status !== 200) { console.log("ön izleme", p.status, JSON.stringify(p.data).slice(0, 900)); process.exit(3); }
let job; for (;;) { job = (await api.get(`/api/admin/devir/preview/${p.data.id}`)).data; if (job.state !== "running") break; await new Promise(r => setTimeout(r, 50)); }
if (job.state !== "done") { console.log("ön izleme", JSON.stringify(job).slice(0, 1500)); process.exit(3); }
const s = await api.post("/api/admin/devir/uygula", { company, cutoff: K, option, previewId: job.id }); if (s.status !== 200) { console.log("uygula", s.status, JSON.stringify(s.data).slice(0, 2500)); await side.kapat(); process.exit(3); }
const u = await waitJob(api, s.data.id); console.log(kok, "devir", option, u.state, u.state === "done" ? "" : JSON.stringify(u).slice(0, 2500)); await side.kapat(); process.exit(u.state === "done" ? 0 : 3);
