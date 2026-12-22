// KABUL (API) — 'Devri Geri Al' sonucu: 001 ve 002, kesinti, gizleme (yeni devir, sıfırlama, geri yükleme). Beklenen: karar metinleri.
import { al, hucre, esit, bitir, startTestServer, loginAdmin, createUser, ADMIN_PASSWORD } from "./ortak.mjs";
const BUGUN_TUTMAZ = ["A1", "A2", "A3", "A4", "A5", "A6", "A7", "A8", "A9", "A10", "A11", "A12", "A13", "A14", "A15"];
const { ROOT, K, basicScenario, takas, at } = await al("test/fixtures/devir-d4b2-ortak.mjs");
const { geriAl, startGeriAl, waitUndo, onBilgi } = await al("test/fixtures/devir-d4c1-ortak.mjs");
const { apiOf, must } = await al("test/banka-210-ortak.mjs");
const { __devirUygulamaTest: kanca } = await al("server/routes/devir.mjs");
let dk = 0;
const saat = () => ({ time: new Date(Date.parse("2027-01-05T10:00:00+03:00") + (dk += 10) * 60_000).toISOString(), fixed: true });
let srv = null, api = null;
const ac = async (ek = {}) => { srv = await startTestServer({ now: saat(), ...ek }); api = apiOf(await loginAdmin(srv)); };
const yenidenAc = async () => { const { dataDir, backupDir } = srv; await srv.app.close(); await ac({ dataDir, backupDir }); };
const ileri = () => { srv.clock.advance(10 * 60_000); dk += 10; }; // yeniden açılışta saat geri gitmesin
const sonuc = async (sirket, is = "") => { const r = await api.get(`/api/admin/devir/geri-al/sonuc?company=${sirket}${is ? `&is=${encodeURIComponent(is)}` : ""}`); return r.status === 200 && r.data && "goster" in r.data ? r.data : { hata: `${r.status} ${r.code || r.error || ""}` }; };
const ozet = d => (d.hata ? d.hata : { goster: d.goster, ok: d.sonuc?.ok ?? null, yil: d.sonuc?.yil ?? null, kod: d.sonuc?.ileti?.kod ?? null });
const arsivler = async () => must("arşivler", api.get("/api/admin/devir/archives"));
await ac();
const ikinci = (await must("002", api.post("/api/companies", { name: "İkinci Şirket" }))).company;
await basicScenario(api, ROOT);
await basicScenario(api, ikinci.id);
const D = {};
const DORT = ileti => Boolean(ileti && ileti.baslik && ileti.neOldu && ileti.neden && ileti.neYapmali?.length && ileti.nereye?.ekran);

await hucre("A1", "hiç geri alma yokken sonuç boş, kart yok", async () => esit({ goster: false, ok: null, yil: null, kod: null }, ozet(await sonuc(ikinci.id))));
// ---- 002: başarılı geri alma
await takas(api, { company: ikinci.id }); ileri();
D.g2 = await geriAl(api, { company: ikinci.id, code: ikinci.code }); ileri();
await hucre("D1", "DEĞİŞMEZ: 002 geri alma yeniden başlatmasız biter, arşiv kalkar", async () => esit({ state: "done", ayni: false, arsiv: 0 }, { state: D.g2.job.state, ayni: D.g2.job.canli.ayni, arsiv: (await arsivler()).archives.filter(a => a.companyId === ikinci.id).length }));
await hucre("A2", "002'nin kendi sonucu: 2026 geri alındı, gösterilir; işin durumu tamam", async () => { const d = await sonuc(ikinci.id, D.g2.job.id); return esit([{ goster: true, ok: true, yil: "2026", kod: null }, "tamam"], [ozet(d), d.is?.durum ?? null]); });
await hucre("A3", "001'in sonucu 002'nin geri almasını göstermez", async () => esit({ goster: false, ok: null, yil: null, kod: null }, ozet(await sonuc(ROOT))));
// ---- gizleme: yeni devir
await takas(api, { company: ikinci.id }); ileri();
await hucre("A4", "002 yeniden devredilince satır gizlenir", async () => esit({ goster: false }, (({ goster, hata }) => (hata ? { hata } : { goster }))(await sonuc(ikinci.id))));
// ---- 002: disk dolu diye DURAN geri alma (devir.lastUndo yazılmaz): iş kendi nedenini söyler
const bilgiD = await must("ön bilgi", onBilgi(api, ikinci.id));
kanca.bosBayt = 1;
const dolu = await startGeriAl(api, { company: ikinci.id, code: ikinci.code, kayitSayisi: bilgiD.sonrakiKayit?.toplam ?? 0 });
const doluIs = await waitUndo(api, dolu.data.id); kanca.bosBayt = null;
await hucre("D6", "DEĞİŞMEZ: yer yokken geri alma durur, nedeni 'Diskte Yer Yok'", async () => esit(["stopped", "Diskte Yer Yok"], [doluIs.state, doluIs.nedenler?.[0]?.baslik ?? null]));
await hucre("A15", "durmuş işin sonucu: uygulanamadı + işin kendi nedeni ('sonucu okunamadı' değil)", async () => { const d = await sonuc(ikinci.id, dolu.data.id); return esit(["uygulanamadi", "Diskte Yer Yok"], [d.is?.durum ?? d.hata ?? null, d.is?.ileti?.baslik ?? null]); });
// ---- 002: yarıda kesilen geri alma (süreç ölümü; günlük yazıldı, dosya değişmedi) → açılışta sonuç
const bilgi2 = await must("ön bilgi", onBilgi(api, ikinci.id));
kanca.geriAlOl = "gunluk";
const kesik = await startGeriAl(api, { company: ikinci.id, code: ikinci.code, kayitSayisi: bilgi2.sonrakiKayit?.toplam ?? 0 });
await waitUndo(api, kesik.data.id, j => j.asama === "gunluk" || j.state !== "running");
await yenidenAc(); kanca.geriAlOl = "";
await hucre("A5", "002'de yarıda kesilen geri alma: kendi dosyasından, 'yarıda kesildi' iletisi dört alanıyla", async () => { const d = await sonuc(ikinci.id, kesik.data.id); return esit([{ goster: true, ok: false, yil: "2026", kod: "geri-al:kesinti" }, "uygulanamadi", true], [ozet(d), d.is?.durum ?? null, DORT(d.sonuc?.ileti)]); });
await hucre("D2", "DEĞİŞMEZ: kesintiden sonra 002 devirli kalır (arşiv kayıtlı)", async () => esit(["2026"], (await arsivler()).archives.filter(a => a.companyId === ikinci.id).map(a => String(a.year))));
await hucre("A6", "bilinmeyen iş 'geri alındı' sayılmaz: durum bilinmiyor + dört alanlı ileti", async () => { const d = await sonuc(ikinci.id, "geri-al-2026-olmayan"); return esit(["bilinmiyor", true], [d.is?.durum ?? d.hata ?? null, DORT(d.is?.ileti)]); });
// ---- 001: hazırlık, program kendiliğinden yeniden başlayamıyor
await takas(api, { company: ROOT }); await yenidenAc();
const g1 = await geriAl(api); ileri();
await hucre("D3", "DEĞİŞMEZ: 001'de geri alma yalnız hazırlanır (veri değişmez, arşiv kayıtlı, yeniden başlatma istenemedi)", async () => esit({ ayni: true, gerekli: true, istendi: false, arsiv: 1 }, { ayni: g1.job.canli.ayni, gerekli: g1.job.sonuc?.yenidenBaslatma?.gerekli, istendi: g1.job.sonuc?.yenidenBaslatma?.istendi, arsiv: (await arsivler()).archives.filter(a => a.companyId === ROOT).length }));
await hucre("A7", "001 yeniden başlamadan: iş durumu 'bekliyor', sonuç satırı yok", async () => { const d = await sonuc(ROOT, g1.job.id); return esit(["bekliyor", false], [d.is?.durum ?? d.hata ?? null, d.goster ?? null]); });
await hucre("A8", "bekleme iletisi geri almayı söyler, kalmayacak Devir Raporu'na göndermez", async () => { const n = (await arsivler()).archives.find(a => a.companyId === ROOT)?.yenile?.neden; return esit(["Programı yeniden başlatın.", "Açılışta Yıl Sonu Devri'nde geri almanın sonucunu kontrol edin."], n?.neYapmali); });
await yenidenAc();
await hucre("A9", "001 açılışta uygulandı: sonuç tamam ve gösterilir", async () => { const d = await sonuc(ROOT, g1.job.id); return esit([{ goster: true, ok: true, yil: "2026", kod: null }, "tamam"], [ozet(d), d.is?.durum ?? null]); });
await hucre("D4", "DEĞİŞMEZ: arşiv listesinin var olan alanları durur", async () => { const d = await arsivler(); return esit([true, true, true], [Array.isArray(d.archives), Array.isArray(d.orphans), "sonYenile" in d]); });
await hucre("D5", "DEĞİŞMEZ: geri alma ön bilgisi son geri almayı verir (001, 2026)", async () => { const d = await must("ön bilgi", onBilgi(api, ROOT)); return esit({ ok: true, yil: "2026" }, { ok: d.sonGeriAl?.ok, yil: d.sonGeriAl?.yil }); });
// ---- yedekten geri yükleme: 002'yi geri al, yedek al, geri yükle → satır kalkar
const g2b = await geriAl(api, { company: ikinci.id, code: ikinci.code }); ileri();
await hucre("A10", "002 ikinci geri alma: önceki 'uygulanamadı' yerine yeni sonuç", async () => esit({ goster: true, ok: true, yil: "2026", kod: null }, ozet(await sonuc(ikinci.id))));
const yedekAl = await api.post("/api/admin/backups", { scope: "one", companyId: ikinci.id });
const y2 = yedekAl.data?.backups?.find(b => b.companyId === ikinci.id);
ileri();
await hucre("A11", "yedekten geri yüklenen 002'de eski sonuç satırı görünmez", async () => {
  const r = await api.post("/api/admin/backups/restore", { company: ikinci.id, name: y2?.name, confirm: ikinci.code, password: ADMIN_PASSWORD });
  if (r.status !== 200) throw new Error(`geri yükleme ${r.status} ${r.error || ""} (yedek ${yedekAl.status}, ad ${y2?.name})`);
  return esit({ goster: false }, (({ goster, hata }) => (hata ? { hata } : { goster }))(await sonuc(ikinci.id)));
});
// ---- sıfırlama
ileri();
await hucre("A14", "002'nin sıfırlanması 001'in 'geri alındı' satırını gizlemez", async () => {
  const r = await api.post(`/api/companies/${ikinci.id}/reset`, { mode: "all", confirm: ikinci.code, password: ADMIN_PASSWORD });
  if (r.status !== 200) throw new Error(`sıfırlama ${r.status} ${r.error || ""}`);
  return esit({ goster: true }, (({ goster, hata }) => (hata ? { hata } : { goster }))(await sonuc(ROOT)));
});
ileri();
await hucre("A12", "001 Şirket Verisini Sıfırla'dan sonra 'geri alındı' satırı görünmez", async () => {
  const r = await api.post(`/api/companies/${ROOT}/reset`, { mode: "all", confirm: "001", password: ADMIN_PASSWORD });
  if (r.status !== 200) throw new Error(`sıfırlama ${r.status} ${r.error || ""}`);
  return esit({ goster: false }, (({ goster, hata }) => (hata ? { hata } : { goster }))(await sonuc(ROOT)));
});
await hucre("A13", "yetkisiz kullanıcı sonucu okuyamaz (403), yönetici okur (200)", async () => {
  const cli = await createUser(srv, await loginAdmin(srv), { username: "personel1" });
  const r = await cli.get(`/api/admin/devir/geri-al/sonuc?company=${ROOT}`);
  return esit([403, 200], [r.status, (await api.get(`/api/admin/devir/geri-al/sonuc?company=${ROOT}`)).status]);
});
bitir(BUGUN_TUTMAZ);
await srv.close();
process.exit();
