// d/a kopyasına 230 cari + kullanıcılar (yeni kodla)
import { ac, saat, YENI, yukle, kaydet, islemler } from "./ortak.mjs";
const [dir] = process.argv.slice(2); const S = saat("2026-12-20"); const side = await ac(YENI, dir, S.now); const x = islemler(side.api, "sirket-001"); const C = yukle(`${dir}/C.json`);
for (let i = 1; i <= 230; i += 1) { const ad = `Z${String(i).padStart(3, "0")}`; const id = await x.cari(ad, i % 3 === 0 ? "supplier" : i % 7 === 0 ? "other" : "customer"); const gec = i % 2; await x.kayit(id, "debt", i, "2026-12-01", gec ? {} : { dueDate: "2027-02-01" }); C[ad] = { id, b: [gec ? i * 100 : 0] }; }
for (const role of ["muhasebe", "avukat", "personel"]) await x.ok(role, side.api.post("/api/admin/users", { username: `y-${role}`, name: role, role, password: "Personel-2026!", mustChangePassword: false }));
kaydet(`${dir}/C.json`, C); await side.kapat();
