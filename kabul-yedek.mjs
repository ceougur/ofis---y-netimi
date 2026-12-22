// `oh` kabulü 6/… — YEDEKTEN DÖNÜŞ ve İKİ ŞİRKET (T 8.3, 9.1; E11, E13; iş emri 3.5 "geri yüklenen yedekte iz işle birlikte kalır"). İkinci şirkette (geri yükleme hemen uygulanır). Bugün = 03.11.2026.
import { ADMIN_PASSWORD, OFFICE, PNID, SAAT, SOZ, TOKEN, URLS, WABA, bitir, borclu, durum, hucre, ileti, kur, startWa } from "./ortak-oh.mjs";

const BUGUN_TUTMAZ = ["R01", "R02", "R05"];
const ctx = await startWa({ maxCompanies: 2, now: SAAT });
const ana = kur(ctx);
const elle = (c, ...labels) => ({ manual: [{ id: c.id, labels }] });
const s = await ana.post("ikinci şirket", "/api/companies", { name: OFFICE, select: false });
const sirket = s.company || s;
const k = kur(ctx, `hofCompany=${encodeURIComponent(sirket.id)}`);
k.taban = 5000000; // 001'in telefonlarıyla karışmasın
await k.put("bağlantı", URLS.conn, { phoneNumberId: PNID, wabaId: WABA, token: TOKEN });
await k.put("onay", URLS.ack, { ack: true });

const taksitli = async (kk, ad, ek) => { const c = await kk.cari(ad, ek); await kk.taksitliFatura(c, 1000, "2026-08-05", 2, "2026-09-05"); return c; };
const sozlu = async ad => { const c = await k.cari(ad); await k.taksitliFatura(c, 960, "2026-08-21", 1, "2026-09-21"); await k.borc(c, 40, "2026-09-01", "2026-09-25", "2026-11-10"); return c; };

let v = null;
try {
  const almis = await taksitli(k, "Yedek Almış"); const odeyen = await taksitli(k, "Yedek Ödeyen"); const bekleyen = await sozlu("Yedek Bekleyen");
  // Yedekten ÖNCE: elle izli iş kuyrukta (işçi çalışmadı). Yedekten SONRA: "Almış"a hatırlatma gitti, "Ödeyen" 400 ödedi.
  const isId = await k.baslatOk(bekleyen, elle(bekleyen, SOZ));
  const once = await k.is(isId, bekleyen);
  const yedek = (await ana.post("yedek", "/api/admin/backups", { scope: "one", companyId: sirket.id })).backups[0].name;
  await k.ham(`${URLS.batches}/${isId}/cancel`, {});
  await k.baslatOk(almis); await ctx.drain();
  await k.tahsil(odeyen, 400);
  await ana.post("geri yükleme", "/api/admin/backups/restore", { name: yedek, company: sirket.id, confirm: sirket.code, password: ADMIN_PASSWORD });
  await ctx.drain();
  v = { almis, odeyen, bekleyen, isId, once };
} catch (error) { v = { hata: error }; }
const al = () => { if (v.hata) throw v.hata; return v; };
await hucre("R01", "Geri yüklenen dosyada elle izli iş 'Durduruldu', kendiliğinden gitmez; iz işle birlikte kalır (3.5, 8.3)", async () => { const { bekleyen, isId, once } = al(); const j = await k.is(isId, bekleyen); return { b: [[SOZ], "stopped", [SOZ], 0], g: [once.manual, j.state, j.manual, k.giden(bekleyen).length] }; });
await hucre("R02", "Duran işin izi YENİ gönderime taşınmaz: kutusuz 'Ödeme Sözü Var', kutuyla gider 1.000", async () => { const { bekleyen } = al(); const p = durum(await k.onizle(bekleyen), bekleyen); await k.baslatOk(bekleyen, elle(bekleyen, SOZ)); await ctx.drain(); return { b: [SOZ, [ileti(bekleyen.ad, "21.09.2026", "1.000,00", borclu("1.000,00"))]], g: [p, k.giden(bekleyen)] }; });
await hucre("R03", "DEĞİŞMEZ: yedekten sonra bugün almış kişi geri yüklemeden sonra 'Daha Önce Gönderildi' (E13)", async () => { const { almis } = al(); return { b: ["Daha Önce Gönderildi", 1], g: [durum(await k.onizle(almis), almis), k.giden(almis).length] }; });
await hucre("R04", "DEĞİŞMEZ: tutar geri yüklenen dosyanın borcundan (400'lük tahsilat yedekte yok → 1.000)", async () => { const { odeyen } = al(); await k.baslatOk(odeyen); await ctx.drain(); return { b: [ileti(odeyen.ad, "05.09.2026", "1.000,00", borclu("1.000,00"))], g: k.giden(odeyen) }; });
await hucre("R05", "İki şirkette cari olan aynı kişi aynı gün iki ileti alır, her biri kendi borcuyla (9.1): 001'de taksit 600 + fatura 100, 002'de taksit 1.000", async () => {
  const ek = { phone: "05006660066" }; const a = await ana.cari("Yedek Ortak", ek); await ana.taksitliFatura(a, 600, "2026-08-20", 1, "2026-09-20"); await ana.fatura(a, 100, "2026-09-01", "2026-09-22"); const b = await taksitli(k, "Yedek Ortak", ek);
  await ana.baslatOk(a); await ctx.drain(); const p = durum(await k.onizle(b), b); await k.baslatOk(b); await ctx.drain();
  return { b: ["gider", ["700,00 TL", "1.000,00 TL"]], g: [p, k.giden(b).map(x => x[3])] };
});
await ctx.close();
bitir(BUGUN_TUTMAZ);
