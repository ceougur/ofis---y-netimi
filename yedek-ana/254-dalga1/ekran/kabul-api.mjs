// 2.5.4 'ekran' paketi — sunucu kabulü (S-OM-BILGI = A; EK-6'nın dokunmaması gereken görev / ad kuralları).
import { generateKeyPairSync } from "node:crypto";
import { al, startTestServer, loginAdmin, createUser, BUGUN, olsun, veri, defter } from "./ortak-ekran.mjs";
const BUGUN_TUTMAZ = ["A1"];
const { createReferenceLicenseService } = await al("tools/lib/license-service.mjs");
const D = defter(BUGUN_TUTMAZ), h = D.hucre, GUN = 86_400_000;
const k = generateKeyPairSync("ed25519"), TRUST = { "kabul-ekran": k.publicKey.export({ format: "der", type: "spki" }).toString("base64") };
const pem = k.privateKey.export({ format: "pem", type: "pkcs8" });
const saat = { t: Math.max(Date.parse(BUGUN), Date.now() + 3_600_000) };
let sayac = 0;
const lisansli = async () => {
  const servis = createReferenceLicenseService({ privateKeyPem: pem, keyId: "kabul-ekran", now: () => saat.t });
  const s = await startTestServer({ license: { enforce: true, trustedKeys: TRUST, services: ["https://lisans.test/api/lisans"], fetchImpl: servis.fetch, machineId: `${++sayac}`.padStart(32, "a"), now: () => saat.t, firstCheckDelayMs: 3_600_000 } });
  return { s, a: await loginAdmin(s), servis };
};
const durum = async c => veri(await c.get("/api/license"));
const T0 = saat.t;

const bir = await lisansli();
try {
  olsun("deneme", await bir.a.post("/api/license/trial", {}));
  await h("A1", "Denemenin ilk günü yöneticiye firma bilgisi sorulur", "askContact true", async () => { const d = await durum(bir.a); return { tuttu: d.state === "trial" && d.askContact === true, gorulen: `${d.state} · askContact ${d.askContact}` }; });
  const per = await createUser(bir.s, bir.a, { username: "personel1" });
  await h("A2", "DEĞİŞMEZ: personele sorulmaz", "alan yok, gönderim 403", async () => { const d = await durum(per), r = await per.post("/api/license/contact", { companyName: "X", phone: "0500 000 00 00" }); return { tuttu: d.askContact === undefined && r.status === 403, gorulen: `${d.askContact} · ${r.status}` }; });
  await h("A3", "DEĞİŞMEZ: telefon / e-posta yoksa nedeni yazılıp reddedilir", "400 · telefon veya e-posta", async () => { const r = await bir.a.post("/api/license/contact", { companyName: "Örnek Ofis" }); return { tuttu: r.status === 400 && /telefon veya e-posta/.test(r.data.error), gorulen: `${r.status} · ${r.data.error}` }; });
  saat.t = T0 + 2 * GUN + 3_600_000;
  await h("A4", "DEĞİŞMEZ: 3. gün bilgi hâlâ boşsa sorulur", "askContact true", async () => { const d = await durum(bir.a); return { tuttu: d.askContact === true, gorulen: `askContact ${d.askContact}` }; });
  saat.t = T0 + 31 * GUN;
  await h("A5", "DEĞİŞMEZ: deneme bitince bu soru sorulmaz", "expired · false", async () => { const d = await durum(bir.a); return { tuttu: d.state === "expired" && d.askContact === false, gorulen: `${d.state} · ${d.askContact}` }; });
  await h("A6", "DEĞİŞMEZ: salt okunurda görev atama yetkisi ekrana verilmez, sunucu reddeder", "izin yok · 403 LICENSE_READ_ONLY", async () => { const me = veri(await bir.a.get("/api/auth/me")), izin = (me.user || me).permissions || [], r = await bir.a.post("/api/workspace/tasks", { title: "Örnek" }); return { tuttu: izin.length > 0 && !izin.includes("tasks.create") && r.status === 403 && /LICENSE_READ_ONLY/.test(JSON.stringify(r.data)), gorulen: `izin sayısı ${izin.length}, tasks.create ${izin.includes("tasks.create")} · ${r.status}` }; });
} finally { await bir.s.close(); }

saat.t = T0;
const iki = await lisansli();
try {
  olsun("deneme", await iki.a.post("/api/license/trial", {}));
  await h("A7", "DEĞİŞMEZ: ilk gün gönderilen bilgi servise ulaşır; bir daha sorulmaz (10. gün de)", "200 · given true · ask false / false", async () => {
    const r = await iki.a.post("/api/license/contact", { companyName: "Örnek Ofis", phone: "0500 000 00 00" }), d1 = await durum(iki.a); saat.t = T0 + 10 * GUN; const d2 = await durum(iki.a);
    return { tuttu: r.status === 200 && d1.contactGiven === true && d1.askContact === false && d2.askContact === false && d2.companyName === "Örnek Ofis", gorulen: `${r.status} · given ${d1.contactGiven} · ask ${d1.askContact} / ${d2.askContact} · ${d2.companyName}` };
  });
} finally { await iki.s.close(); }

saat.t = T0;
const dort = await lisansli();
try {
  const { key } = dort.servis.admin.createLicense({ customer: "Örnek Ofis", expiresAt: new Date(T0 + 400 * GUN).toISOString() });
  olsun("lisans", await dort.a.post("/api/license/activate", { key, licenseKey: key }));
  await h("A12", "DEĞİŞMEZ: lisanslı kurulumda firma bilgisi sorulmaz (ilk gün ve 5. gün)", "licensed · false / false", async () => { const x = await durum(dort.a); saat.t = T0 + 5 * GUN; const y = await durum(dort.a); return { tuttu: x.state === "licensed" && x.askContact === false && y.askContact === false, gorulen: `${x.state} · ${x.askContact} / ${y.askContact}` }; });
} finally { await dort.s.close(); }

const uc = await startTestServer({ now: { time: BUGUN, fixed: true } });
try {
  const a = await loginAdmin(uc);
  await h("A8", "DEĞİŞMEZ: lisans kilidi olmayan kurulumda sorulmaz", "askContact false", async () => { const d = await durum(a); return { tuttu: d.askContact === false, gorulen: `${d.askContact}` }; });
  await h("A9", "DEĞİŞMEZ: ofisin verdiği eski düğme adı kaydedilir ve okunur (güncellemeden önce açılmış sayfa)", "200 · İş Ver / Vezne", async () => { const r = await a.put("/api/workspace/labels/batch", { labels: { "side.newTask": "İş Ver", "side.cash": "Vezne" } }), p = veri(await a.get("/api/workspace/profile")); return { tuttu: r.status === 200 && p.labels["side.newTask"] === "İş Ver" && p.labels["side.cash"] === "Vezne", gorulen: `${r.status} · ${p.labels["side.newTask"]} / ${p.labels["side.cash"]}` }; });
  const kisi = async (username, name, grants) => { const r = olsun(username, await a.post("/api/admin/users", { username, name, role: "personel", password: "Personel-2026!", mustChangePassword: false, ...(grants ? { grants } : {}) })); const c = uc.client(); await c.login(username, "Personel-2026!"); return { c, id: r.id || r.user?.id }; };
  const veren = await kisi("veren", "Görev Veren", { add: ["tasks.create"], remove: [] }), alan = await kisi("alan", "Görev Alan");
  olsun("başkasının görevi", await a.post("/api/workspace/tasks", { title: "Yöneticinin işi", assigneeId: alan.id }));
  await h("A10", "DEĞİŞMEZ: herkesi göremeyen görev verenin açık listesi: verdiği görev var, başkasının işi yok; 'mine' listesinde yok", "open [Evrakı al] · mine []", async () => {
    const r = await veren.c.post("/api/workspace/tasks", { title: "Evrakı al", assigneeId: alan.id }); const o = veri(await veren.c.get("/api/workspace/tasks?status=open")).map(t => t.title), m = veri(await veren.c.get("/api/workspace/tasks?status=open&mine=1")).map(t => t.title);
    return { tuttu: r.status === 200 && JSON.stringify(o) === '["Evrakı al"]' && m.length === 0, gorulen: `${r.status} · open ${JSON.stringify(o)} · mine ${JSON.stringify(m)}` };
  });
  await h("A11", "DEĞİŞMEZ: yetkisi olmayan görev atayamaz", "403", async () => { const r = await alan.c.post("/api/workspace/tasks", { title: "Olmaz" }); return { tuttu: r.status === 403, gorulen: `${r.status}` }; });
} finally { await uc.close(); }
process.exit(D.bitir());
