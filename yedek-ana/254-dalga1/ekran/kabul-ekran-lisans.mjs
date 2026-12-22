// 2.5.4 'ekran' paketi — S-OM-BILGI = A ekran kabulü: firma bilgisi denemenin ilk açılışında da sorulur, 'Daha Sonra' ile geçilir, 3 günde bir yinelenir.
import { generateKeyPairSync } from "node:crypto";
import { al, startTestServer, loginAdmin, createUser, ADMIN_PASSWORD, BUGUN, TOP, olsun, veri, yukle, tarayici, sayfaAc, otur, girisYap, metin, baslik, kapat, pencereSayisi, defter } from "./ortak-ekran.mjs";
import * as V from "./veri.mjs";
const BUGUN_TUTMAZ = ["L1", "L2", "L3", "L5"];
const { createReferenceLicenseService } = await al("tools/lib/license-service.mjs");
const D = defter(BUGUN_TUTMAZ), h = D.hucre, GUN = 86_400_000;
const k = generateKeyPairSync("ed25519"), TRUST = { "kabul-ekran": k.publicKey.export({ format: "der", type: "spki" }).toString("base64") }, pem = k.privateKey.export({ format: "pem", type: "pkcs8" });
const br = await tarayici();
let sira = 0;
// Sunucu saati, lisans saati ve sayfa saati birlikte yürür (ders 13). Lisans saati gerçek saatten geri kalmasın diye başlangıç gerçekten ileridedir.
const kur = async () => {
  const basla = Math.max(Date.parse(BUGUN), Date.now() + 3_600_000), z = { t: basla };
  const servis = createReferenceLicenseService({ privateKeyPem: pem, keyId: "kabul-ekran", now: () => z.t });
  const s = await startTestServer({ now: { time: new Date(basla).toISOString(), fixed: true }, license: { enforce: true, trustedKeys: TRUST, services: ["https://lisans.test/api/lisans"], fetchImpl: servis.fetch, machineId: `${++sira}`.padStart(32, "b"), now: () => z.t, firstCheckDelayMs: 3_600_000 } });
  return { s, a: await loginAdmin(s), z, basla };
};
const FORM = `${TOP} input[name="companyName"]`;
// Pencere program tarafından 2,5 sn sonra açılır; en çok 'ms' beklenir (gelirse hemen döner).
const soruldu = (p, ms = 7000) => p.waitForSelector(FORM, { timeout: ms }).then(() => true).catch(() => false);
const gun = async (o, p, g) => { o.z.t = o.basla + g * GUN; o.s.clock.set(new Date(o.z.t).toISOString()); await p.clock.setFixedTime(o.z.t); await p.goto(`${o.s.base}/`, { waitUntil: "load" }); await p.waitForSelector("#hof-sidecard .hof-side-item", { timeout: 20000 }); };
const o1 = await kur();
try {
  olsun("deneme", await o1.a.post("/api/license/trial", {})); await yukle(o1.a, "dosya takip.xlsx", V.DOSYA, "replace"); await createUser(o1.s, o1.a, { username: "personel1", name: "Örnek Personel" });
  const { page: p } = await sayfaAc(br, o1.s);
  await h("L1", "Denemenin ilk açılışında yöneticiye firma bilgisi penceresi gelir", "pencere · Firma Adı, Yetkili Kişi, Telefon, E-Posta · Daha Sonra", async () => { const v = await soruldu(p); if (!v) return { tuttu: false, gorulen: "sorulmadı" }; const l = await p.$$eval(`${TOP} .hof-field > span`, l => l.map(n => n.textContent.replace(/\s*\*\s*$/, "").trim())), d = await p.locator(TOP).getByRole("button", { name: "Daha Sonra" }).count(); return { tuttu: l.join() === "Firma Adı,Yetkili Kişi,Telefon,E-Posta" && d === 1, gorulen: `${l.join(", ")} · Daha Sonra ${d}` }; });
  await h("L2", "İlk gün metni '3. gün' ya da 'kullanmaya devam ettiğiniz için' demez; kalan günü ve KVKK bağlantısını yazar", "3. gün yok · 30 gün · KVKK", async () => { const m = await metin(p, TOP); return m ? { tuttu: !/3\. ?g[üÜ]n/i.test(m) && !/devam ettiğiniz için/i.test(m) && /30 gün/.test(m) && /KVKK Aydınlatma Metni/.test(m), gorulen: m.slice(0, 200) } : { tuttu: false, gorulen: "pencere yok" }; });
  await h("L3", "'Daha Sonra' pencereyi kapatır; program kullanılır; aynı gün yeniden sorulmaz", "kapandı · görev yazıldı · yeniden sorulmadı", async () => { const b = p.locator(TOP).getByRole("button", { name: "Daha Sonra" }); if (!(await b.count())) return { tuttu: false, gorulen: "pencere yok" }; await b.click(); await p.waitForFunction(() => !document.querySelector(".hof-modal-backdrop")); const r = await o1.a.post("/api/workspace/tasks", { title: "Örnek" }); await gun(o1, p, 0.1); const v = await soruldu(p, 4500); return { tuttu: r.status === 200 && !v, gorulen: `kapandı · ${r.status} · ${v ? "yeniden soruldu" : "yeniden sorulmadı"}` }; });
  await h("L5", "3 gün dolmadan (2 gün 23 saat) sorulmaz, dolunca (3 gün 1 saat) yeniden sorulur", "hayır → evet", async () => { await gun(o1, p, 2 + 23 / 24); const x = await soruldu(p, 4500); await kapat(p); await gun(o1, p, 3 + 1 / 24); const y = await soruldu(p); await kapat(p); return { tuttu: !x && y, gorulen: `${x ? "evet" : "hayır"} → ${y ? "evet" : "hayır"}` }; });
  await h("L6", "DEĞİŞMEZ: bilgi gönderilince pencere kapanır; 3 gün sonra da sorulmaz", "given true · sorulmadı", async () => { await gun(o1, p, 6 + 2 / 24); if (!(await soruldu(p))) return { tuttu: false, gorulen: "6. gün sorulmadı" }; await p.fill(FORM, "Örnek Ofis"); await p.fill(`${TOP} input[name=phone]`, "0500 000 00 00"); await p.locator(TOP).getByRole("button", { name: "Bilgileri Gönder" }).click(); await p.waitForFunction(() => !document.querySelector(".hof-modal-backdrop"), null, { timeout: 8000 }); const d = veri(await o1.a.get("/api/license")); await gun(o1, p, 9.5); const v = await soruldu(p, 4500); return { tuttu: d.contactGiven === true && !v, gorulen: `given ${d.contactGiven} · ${v ? "yeniden soruldu" : "sorulmadı"}` }; });
  const { page: q } = await sayfaAc(br, o1.s, { kullanici: "personel1", parola: "Personel-2026!" });
  await h("L4", "DEĞİŞMEZ: personele hiç sorulmaz", "sorulmadı", async () => { const v = await soruldu(q, 4500); return { tuttu: !v, gorulen: v ? "soruldu" : "sorulmadı" }; });

} catch (e) { console.log(`KURULUM HATASI: ${e.stack}`); process.exitCode = 2; } finally { await br.close(); await o1.s.close(); }
process.exit(process.exitCode || D.bitir());
