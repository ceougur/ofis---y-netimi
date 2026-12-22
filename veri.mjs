// Uydurma veri. Bugün = 10.02.2027 12:00 (İstanbul); beklenen sayılar bu dosyadan ELLE sayıldı (yorumlarda).
import { gunEkle, ist, makine as m } from "./ortak-kabul.mjs";
export const BUGUN = Date.parse(ist("2027-02-10"));
let no = 0;
const kurulum = (n, state, bitis, ek = {}, son = "2026-11-20") => ({ machine: m(n), officeName: "", contact: "", phone: "", email: "", note: "", version: "2.5.3", firstSeen: ist("2026-10-01"), lastSeen: ist(son), lastCheckAt: null, trial: bitis ? { id: `DEN-${n}`, startedAt: ist("2026-10-01"), expiresAt: bitis, status: state === "blocked" ? "blocked" : "active", message: "", daysLeft: state === "trial" ? 5 : 0 } : null, license: null, state, ...ek });
const lisansOzet = (id, customer, expiresAt) => ({ id, key: `DO-AAAAA-BBBBB-CCCCC-0000${id.at(-1)}`, customer, status: "active", expiresAt, offline: false, daysLeft: 10 });
// Kullananlar: 17 kurulum; 3'ü gizlenecek (1, 2, 3) → Tümü 14 · Denemede 2 · Denemesi biten 8 (toplam 11) · Lisanslı 2 · Engelli / süresi biten 2
export const kurulumlar = () => [
  kurulum(1, "trial_expired", ist("2026-12-09", "14:00")),
  kurulum(2, "trial_expired", ist("2026-12-10", "23:30"), {}, "2027-02-08"), // tam 2 ay; son 7 günde bağlandı → 7 gün sayısına girmemeli
  kurulum(3, "trial_expired", ist("2026-10-01"), { note: "Kişisel bilgiler silindi (KVKK) · 05.01.2027" }),
  kurulum(4, "trial_expired", ist("2026-12-11", "00:30")), // UTC'de 10 Aralık, İstanbul'da 11 Aralık → görünür
  kurulum(5, "trial_expired", ist("2026-11-15"), { phone: "0500 000 00 05" }),
  kurulum(6, "trial_expired", ist("2026-11-15"), { note: "aradım, ocakta dönecek" }),
  kurulum(7, "trial_expired", ist("2026-11-15"), { officeName: "Örnek Danışmanlık" }),
  kurulum(8, "trial_expired", ist("2026-11-15"), { email: "sekiz@ornek.test" }),
  kurulum(9, "trial_expired", ist("2026-11-15"), { contact: "Deniz Örnek" }),
  kurulum(10, "trial", ist("2027-02-12"), {}, "2027-02-09"), // aranacak, iletişimsiz deneme → sayılır
  kurulum(11, "trial", ist("2027-03-05"), { officeName: "Kaya Ofis", phone: "0500 000 00 11" }, "2027-02-09"),
  kurulum(12, "trial_expired", ist("2027-01-25")), // aranacak, iletişimsiz deneme → sayılır
  kurulum(13, "trial_expired", ist("2027-01-20"), { officeName: "Ardıç Büro", phone: "0500 000 00 13" }), // satır
  kurulum(14, "licensed", null, { officeName: "Çınar Örnek Ltd", license: lisansOzet("LIS-4", "Çınar Örnek Ltd", ist("2027-02-20")) }, "2027-02-09"), // telefonsuz, lisansı bitiyor → satır
  kurulum(15, "license_expired", null, { officeName: "Meşe Örnek Ltd", license: lisansOzet("LIS-5", "Meşe Örnek Ltd", ist("2027-02-01")) }), // telefonsuz, lisansı bitti → satır
  kurulum(16, "blocked", ist("2026-11-01")),
  kurulum(17, "licensed", ist("2026-11-01"), { officeName: "Zeytin Örnek AŞ", license: { ...lisansOzet("LIS-6", "Zeytin Örnek AŞ", null) } }, "2027-02-09"),
];
const lisans = (n, customer, ek = {}) => ({ id: `LIS-${n}`, key: `DO-AAAAA-BBBBB-CCCCC-0000${n}`, customer, contact: "", email: "", phone: "", note: "", status: "active", message: "", expiresAt: ist("2027-12-31"), offline: false, mobileDevices: 3, machine: m(50 + n), activatedAt: ist("2026-11-21"), createdAt: ist("2026-11-20"), updatedAt: ist("2026-11-21"), daysLeft: 300, state: "active", everBound: true, installation: null, ...ek });
export const lisanslar = () => [lisans(1, "Birinci Örnek Büro"), lisans(2, "İkinci Örnek Büro"), lisans(3, "Üçüncü Örnek Büro"), lisans(7, "Yedinci Örnek Büro"), lisans(8, "Sekizinci Örnek Büro")];
const olay = (type, gun, ek = {}, saat = "09:00") => ({ id: ++no, at: ist(gun, saat), type, actor: "servis", machine: null, licenseId: null, ip: "", detail: {}, ...ek });
const op = ek => ({ actor: "operator", ...ek });
const durdur = (pc, l, ilk, n) => Array.from({ length: n }, (_, i) => olay("license.stop_sent", gunEkle(ilk, i), { machine: m(pc), licenseId: `LIS-${l}` }));
// Hareketler (son 2 ay = 11.12.2026 ve sonrası) SATIR sayısı: durduruldu 5 (LIS-1, LIS-3, LIS-7, LIS-8 iki satır) + deneme 2 + bilgi düzenlendi 13 + giriş 520 + bitiş 2 + lisans düzenlendi 1 = 543
// Deneme 2 · Lisans 5 + 2 + 1 = 8 · Operatör 1 + 13 + 520 + 2 + 1 = 537 · Uyarılar 5. Ham kayıt 635 (< 1.000).
export const olaylar = () => [
  ...durdur(31, 1, "2026-12-13", 60), // 13.12.2026 … 10.02.2027
  ...durdur(33, 3, "2027-02-01", 10),
  ...durdur(37, 7, "2026-12-01", 20), // 2 ay sınırına dayanıyor: son 2 ayda 10 kayıt (11–20 Aralık)
  ...durdur(38, 8, "2026-12-15", 1), ...durdur(38, 8, "2027-02-09", 1), // aralıklı yeniden başlama
  olay("trial.extended", "2027-02-07", op({ machine: m(5), detail: { to: ist("2027-03-01") } })),
  olay("trial.started", "2027-02-05", { machine: m(11), detail: { contact: "Kaya Örnek", phone: "0500 000 00 11" } }),
  ...Array.from({ length: 13 }, (_, i) => olay("installation.updated", gunEkle("2027-01-10", i), op({ machine: m(7) }))),
  ...Array.from({ length: 520 }, (_, i) => ({ ...olay("operator.login", "2027-01-30", op()), at: new Date(Date.parse(ist("2027-01-30")) + i * 60_000).toISOString() })),
  olay("license.extended", "2026-12-21", op({ licenseId: "LIS-3", detail: { to: ist("2027-06-30") } })),
  olay("license.extended", "2026-12-22", op({ licenseId: "LIS-3", detail: { to: ist("2027-12-31") } })),
  olay("license.updated", "2026-12-11", op({ licenseId: "LIS-2" }), "00:30"), // İstanbul'da 2 ay − 1 gün; UTC'de tam 2 ay
  olay("license.mobile_devices", "2026-12-10", op({ licenseId: "LIS-2", detail: { from: 3, to: 5 } }), "23:30"),
  olay("license.blocked", "2026-12-09", op({ licenseId: "LIS-2" })),
  olay("license.released", "2026-11-30", op({ licenseId: "LIS-1", machine: m(31) })),
  olay("license.activated", "2026-11-21", { licenseId: "LIS-1", machine: m(31) }),
  olay("license.created", "2026-11-20", op({ licenseId: "LIS-1" })),
];
