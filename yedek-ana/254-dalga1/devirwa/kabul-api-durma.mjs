// devirwa kabul 2/4 — 002: devir DURURSA / yalnız DENETLENİRSE iş sürer; Devri Yenile durdurmaz; Geri Al 'Durduruldu (Geri Yükleme)'; art arda iki devir; ön denetim cümlesi.
import { NOW, URLS, bitir, devir, devirOldu, geriAl, giden, grup, hucre, kanca, kancaTemizle, kurulum, ok, onDenetim, startWa, temel, yenile, yeniSirket } from "./ortak.mjs";
const DEVIR = ["Durduruldu", "Durduruldu (Devir)"], GERI = ["Durduruldu", "Durduruldu (Geri Yükleme)"];
const ac = async ad => {
  const ctx = await startWa({ now: NOW, maxCompanies: 3 });
  const s = await yeniSirket(ctx, ad);
  await temel(s);
  return { ctx, s };
};
const waUyari = p => (p.result?.onDenetim?.uyarir || []).find(r => r.kod === "whatsapp-gonderim");

// ---------- D: Denetle, ön denetimde durma, hesap tutarsızlığı, takasta kesinti → iş sürer; sonra başarılı devir durdurur ----------
const D = kurulum(async () => {
  const { ctx, s } = await ac("Duran Devir Şirketi");
  const k2 = await s.cari("Duraklı Kişi", "0500 200 00 09");
  const dur = await s.gonder([k2]);
  await ok("duraklat", s.post(`${URLS.batches}/${dur}/pause`, {}));
  let n = 0, sonIs;
  /** Süren YENİ bir iş aç → olayı yürüt → işin hâli + gerçekten gidiyor mu (yalnız ekrandaki ada bakılırsa defterde ölmüş iş 'Sürüyor' görünür). */
  const olay = async yurut => {
    const k = await s.cari(`Süren Kişi ${(n += 1)}`, `0500 200 00 0${n}`);
    const is = (sonIs = await s.gonder([k]));
    const sonuc = await yurut(k);
    const once = [(await s.hal(is))[0], (await s.hal(dur))[0]];
    await ctx.drain();
    return [...sonuc, ...once, (await s.hal(is))[0], giden(ctx, k), giden(ctx, k2)];
  };
  const o = {};
  o.denetle = await olay(async () => {
    o.uyari = waUyari(await onDenetim(s));
    return [(await devir(s, { uc: "uygula-dene" })).state];
  });
  // Ön denetim: taslak fatura devri durdurur.
  o.onDenetim = await olay(async k => {
    const f = await s.post("/api/workspace/invoices", { kind: "sale", accountId: k.id, issueDate: "2026-12-12", draft: true, status: "draft", lines: [{ name: "Hizmet", qty: 1, unitPrice: 10, discountRate: 0, vatRate: 0 }] });
    const red = await devir(s);
    const kod = (red.onizleme || (await onDenetim(s))).result.onDenetim.durdurur.map(r => r.kod);
    if (f.status !== 200 || !kod.includes("taslak-fatura")) throw new Error(`ön koşul: taslak fatura ön denetimi durdurmalı: ${f.status} ${JSON.stringify(kod)}`);
    const sil = await s.ctx.api.del(s.u(`/api/workspace/invoices/${f.data.data.id || f.data.data.invoice?.id}`));
    if (sil.status !== 200) throw new Error(`ön koşul: taslak silinmeli ${sil.status} ${JSON.stringify(sil.data).slice(0, 200)}`);
    return [red.red ? "başlamadı" : red.state];
  });
  try {
    kanca.boz = "kasa";
    o.tutarsiz = await olay(async () => {
      const t = await devir(s);
      return [t.state, t.nedenler?.[0]?.kod ? "neden var" : "neden yok"];
    });
    kanca.boz = "";
    kanca.takasKes = "arsiv";
    o.kesinti = await olay(async () => [(await devir(s)).state]);
  } finally {
    kancaTemizle();
  }
  await devirOldu(s);
  o.sonra = await s.hal(dur);
  o.bitmis = (await s.hal(sonIs))[0];
  await ctx.close();
  return o;
});
const d = ad => async () => (await D())[ad];
// süren iş, duraklatılmış iş → işçi çalışınca süren iş biter, kişisi 1 ileti alır; duraklatılmış işin kişisi 0
const SURER = ["Sürüyor", "Duraklatıldı", "Tamamlandı", 1, 0];
await hucre("D1", "ön denetim uyarısı: Devir UYGULANINCA durur (devir durursa iş sürer)", [true, false, "WhatsApp Gönderimi Durdurulacak", 2], async () => {
  const u = (await D()).uyari;
  return [/^Devir uygulanınca bu gönderimler Durduruldu \(Devir\) olur ve kendiliğinden sürmez; iletisi gitmemiş kişiler almamış sayılır/.test(u.neden), /Devir başlarken/.test(JSON.stringify(u)), u.baslik, u.adet];
}, { yeni: true });
await hucre("D2", "Denetle işi durdurmaz", ["done", ...SURER], d("denetle"));
await hucre("D3", "ön denetim durdurursa iş sürer", ["başlamadı", ...SURER], d("onDenetim"));
await hucre("D4", "hesap tutarsızlığıyla duran devirde iş sürer", ["stopped", "neden var", ...SURER], d("tutarsiz"));
await hucre("D5", "takas adımında kesilen devirde iş sürer", ["stopped", ...SURER], d("kesinti"));
await hucre("D6", "sonraki başarılı devir duraklatılmış işi durdurur", DEVIR, d("sonra"), { yeni: true });
await hucre("D7", "devirden önce bitmiş iş Tamamlandı kalır", "Tamamlandı", d("bitmis"));

// ---------- D8: yeni yıl canlıya geçtikten SONRA kesinti (kayıt adımı) → devir TAMAM sayılır, iş durur ----------
const D8 = kurulum(async () => {
  const { ctx, s } = await ac("Geç Kesinti Şirketi");
  const k = await s.cari("Geç Kesinti Kişisi", "0500 250 00 01");
  const is = await s.gonder([k]);
  try {
    kanca.takasKes = "kayit";
    await devirOldu(s);
  } finally {
    kancaTemizle();
  }
  const hal = await s.hal(is);
  await ctx.drain();
  const o = [hal, giden(ctx, k)];
  await ctx.close();
  return o;
});
await hucre("D8", "yeni yıl yerine geçtikten sonraki kesintide devir tamamdır: iş durur, ileti gitmez", [DEVIR, 0], async () => D8(), { yeni: true });

// ---------- D9: yeni yıl yerine geçti, bakım kipi HENÜZ kapanmadı; açık bir ekran 002'yi okur → şirket kip sürerken yeniden açılır (o açılışta kuyruk toparlanmaz, app.mjs:715) ----------
const D9 = kurulum(async () => {
  const { ctx, s } = await ac("Açık Ekran Şirketi");
  const k = await s.cari("Süren Kişi", "0500 260 00 01"), p = await s.cari("Duraklı Kişi", "0500 260 00 02");
  const is = await s.gonder([k]), dur = await s.gonder([p]);
  await ok("duraklat", s.post(`${URLS.batches}/${dur}/pause`, {}));
  const bakim = ctx.server.app.maintenance, kapat = bakim.exit;
  let okuma = "";
  bakim.exit = async (...x) => {
    okuma = `${(await s.get(`${URLS.batches}/${is}`)).status} ${bakim.has(s.id)}`;
    return kapat(...x);
  };
  try {
    await devirOldu(s);
  } finally {
    bakim.exit = kapat;
  }
  if (okuma !== "200 true") throw new Error(`ön koşul: 002 kip sürerken okunmalı: ${okuma}`);
  await ctx.drain();
  const o = [await s.hal(is), await s.hal(dur), giden(ctx, k), giden(ctx, p)];
  await ctx.close();
  return o;
});
await hucre("D9", "bakım kipi kapanmadan 002 okunursa da süren ve duraklatılmış iş 'Durduruldu (Devir)' olur", [DEVIR, DEVIR, 0, 0], async () => D9(), { yeni: true });

// ---------- E: devirden SONRA açılan iş + Devri Yenile ----------
const E = kurulum(async () => {
  const { ctx, s } = await ac("Yenileme Şirketi");
  const k = await s.cari("Yenileme Kişisi", "0500 300 00 01"), e = await s.cari("Eski İş Kişisi", "0500 300 00 02");
  const eski = await s.gonder([e]);
  await devirOldu(s);
  const eskiOnce = await s.hal(eski);
  const is = await s.gonder([k]);
  await yenile(s);
  const o = { eskiOnce, eskiSonra: await s.hal(eski), hal: await s.hal(is), isler: await s.isler(is) };
  await ctx.drain();
  o.son = [(await s.hal(is))[0], giden(ctx, k)];
  o.eskiIleti = giden(ctx, e);
  await ctx.close();
  return o;
});
await hucre("E1", "Devri Yenile süren işi durdurmaz", { hal: ["Sürüyor", ""], isler: ["Bekliyor"], son: ["Tamamlandı", 1] }, async () => { const o = await E(); return { hal: o.hal, isler: o.isler, son: o.son }; });
await hucre("E2", "devrin durdurduğu iş Yenile'den sonra da Durduruldu (Devir); kişiye ileti yok", [DEVIR, DEVIR, 0], async () => { const o = await E(); return [o.eskiOnce, o.eskiSonra, o.eskiIleti]; }, { yeni: true });

// ---------- F: Devri Geri Al ----------
const F = kurulum(async () => {
  const { ctx, s } = await ac("Geri Al Şirketi");
  const k = await s.cari("Geri Al Kişisi", "0500 400 00 01"), y = await s.cari("Yeni Yıl Kişisi", "0500 400 00 02");
  const is = await s.gonder([k]);
  await devirOldu(s);
  const devirli = await s.hal(is);
  const yeniIs = await s.gonder([y]);
  await geriAl(s);
  await ctx.drain();
  const o = { devirli, hal: await s.hal(is), isler: await s.isler(is), ileti: [giden(ctx, k), giden(ctx, y)], on: await s.onizleme([k]) };
  o.yeniIs = (await s.get(`${URLS.batches}/${yeniIs}`)).status;
  await s.gonder([k]);
  await ctx.drain();
  o.son = giden(ctx, k);
  await ctx.close();
  return o;
});
await hucre("F1", "Geri Al'dan sonra devir öncesi iş 'Durduruldu (Geri Yükleme)', kimseye ileti gitmez", { hal: GERI, isler: ["Durduruldu"], ileti: [0, 0] }, async () => { const o = await F(); return { hal: o.hal, isler: o.isler, ileti: o.ileti }; });
await hucre("F2", "Geri Al'dan sonra kişi almamış sayılır; yeni gönderimle TEK ileti alır", [["gönderilecek"], 1], async () => { const o = await F(); return [o.on, o.son]; });

// ---------- G: art arda iki devir (2025, 2026) + son devri Geri Al ----------
const G = kurulum(async () => {
  const { ctx, s } = await ac("İki Devir Şirketi");
  const a = await s.cari("Birinci Devir Kişisi", "0500 500 00 01"), b = await s.cari("İkinci Devir Kişisi", "0500 500 00 02");
  const isA = await s.gonder([a]);
  await devirOldu(s, { cutoff: "2025-12-31" });
  const bir = await s.hal(isA);
  const isB = await s.gonder([b]);
  await devirOldu(s);
  const iki = [await s.hal(isA), await s.hal(isB)];
  await geriAl(s);
  await ctx.drain();
  const o = { bir, iki, geri: [await s.hal(isA), await s.hal(isB)], ileti: [giden(ctx, a), giden(ctx, b)] };
  await ctx.close();
  return o;
});
await hucre("G1", "iki devir: her devir kendi anındaki açık işi durdurur", [DEVIR, [DEVIR, DEVIR]], async () => { const o = await G(); return [o.bir, o.iki]; }, { yeni: true });
await hucre("G2", "son devir geri alınınca: ilk devrin durdurduğu iş (Devir), ikincininki (Geri Yükleme); ileti yok", [DEVIR, GERI, [0, 0]], async () => { const o = await G(); return [...o.geri, o.ileti]; }, { yeni: true });
bitir();
