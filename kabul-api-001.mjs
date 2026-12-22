// devirwa kabul 3/4 — 001 (ilk şirket): devir program yeniden açılırken uygulanır → iş ancak o zaman durur; uygulanamazsa sürer. 001'in Yenile'si durdurmaz, Geri Al'ı 'Geri Yükleme'.
import { existsSync, writeFileSync } from "node:fs";
import path from "node:path";
import { NOW, URLS, bitir, devirOldu, geriAl, giden, hucre, ilk, kurulum, ok, satir, sirket, startWa, temel, yenidenAc, yenile, yeniSirket } from "./ortak.mjs";
const DEVIR = ["Durduruldu", "Durduruldu (Devir)"], GERI = ["Durduruldu", "Durduruldu (Geri Yükleme)"];

const H = kurulum(async () => {
  let ctx = await startWa({ now: NOW, maxCompanies: 3 });
  let m = ilk(ctx);
  await temel(m);
  const k = [await m.cari("Süren 1", "0500 600 00 01"), await m.cari("Süren 2", "0500 600 00 02")], p = await m.cari("Duraklı", "0500 600 00 03");
  let s = await yeniSirket(ctx, "Öbür Şirket");
  const ok2 = await s.cari("Öbür Kişi", "0500 600 00 04");
  const is = await m.gonder(k), dur = await m.gonder([p]), is2 = await s.gonder([ok2]);
  await ok("duraklat", m.post(`${URLS.batches}/${dur}/pause`, {}));
  await devirOldu(m);
  const o = { bekleyis: satir(m.dosya(), "SELECT state FROM wa_batches ORDER BY rowid").map(r => r.state) };
  const ac = async secenek => {
    ctx = await yenidenAc(ctx, secenek);
    m = ilk(ctx);
    s = sirket(ctx, s);
  };
  await ac();
  o.uygulandi = Boolean(ctx.server.app.stagedRestore?.ok);
  o.hal = await m.hal(is); o.isler = await m.isler(is); o.dur = await m.hal(dur);
  await s.hal(is2); // öbür şirket açılır
  await ctx.drain();
  o.ileti = [...k, p].map(x => giden(ctx, x));
  o.obur = [(await s.hal(is2))[0], giden(ctx, ok2)];
  o.on = await m.onizleme([...k, p]);
  // Devirden sonra yeni iş; Yenile (yeniden açılışta uygulanır) onu durdurmaz.
  const y = await m.cari("Yeni Yıl Kişisi", "0500 600 00 05");
  const isY = await m.gonder([y]);
  await yenile(m);
  await ac();
  o.yenileUygulandi = Boolean(ctx.server.app.stagedRestore?.ok);
  o.yenile = [(await m.hal(isY))[0], ...(await m.isler(isY))];
  o.yenileEski = await m.hal(is);
  await ctx.drain();
  o.yenileSon = [(await m.hal(isY))[0], giden(ctx, y)];
  // Geri Al: devir öncesi dosya döner.
  await geriAl(m);
  await ac();
  await ctx.drain();
  o.geri = [await m.hal(is), await m.hal(dur)];
  o.geriIleti = [...k, p].map(x => giden(ctx, x));
  await ctx.close();
  return o;
});
const h = ad => async () => (await H())[ad];
await hucre("H1", "001: hazırlık bekleyişinde canlı dosyadaki işler değişmez", ["running", "paused"], h("bekleyis"));
await hucre("H2", "001: devir açılışta uygulandı → süren iş durur", [true, DEVIR, ["Durduruldu", "Durduruldu"]], async () => { const o = await H(); return [o.uygulandi, o.hal, o.isler]; }, { yeni: true });
await hucre("H3", "001: duraklatılmış iş de durur", DEVIR, h("dur"), { yeni: true });
await hucre("H4", "001: durmuş işlerden ileti gitmez", [0, 0, 0], h("ileti"), { yeni: true });
await hucre("H5", "001 devredilince 002'nin işi sürer ve biter", ["Tamamlandı", 1], h("obur"));
await hucre("H6", "001: gönderilmemiş üç kişi yeni gönderimde elenmez", ["gönderilecek", "gönderilecek", "gönderilecek"], h("on"), { yeni: true });
await hucre("H7", "001: Devri Yenile açılışta uygulanınca süren iş sürer", [true, ["Sürüyor", "Bekliyor"], ["Tamamlandı", 1]], async () => { const o = await H(); return [o.yenileUygulandi, o.yenile, o.yenileSon]; });
await hucre("H8", "001: Yenile'den sonra devrin durdurduğu iş (Devir) kalır", DEVIR, h("yenileEski"), { yeni: true });
await hucre("H9", "001: Geri Al'dan sonra iki iş de 'Durduruldu (Geri Yükleme)', ileti yok", [[GERI, GERI], [0, 0, 0]], async () => { const o = await H(); return [o.geri, o.geriIleti]; }, { yeni: true });

// ---------- I: 001'in hazırlığı açılışta UYGULANAMADI ----------
const I = kurulum(async () => {
  let ctx = await startWa({ now: NOW, maxCompanies: 3 });
  let m = ilk(ctx);
  await temel(m);
  const k = await m.cari("Uygulanamayan Kişi", "0500 700 00 01");
  const is = await m.gonder([k]);
  await devirOldu(m);
  ctx = await yenidenAc(ctx, { kapaliyken: dir => {
    const isaret = path.join(dir, "geri-yukleme.json");
    if (!existsSync(isaret)) throw new Error("ön koşul: 001 hazırlığı yok");
    const kaynak = satirOku(isaret);
    writeFileSync(path.isAbsolute(kaynak) ? kaynak : path.join(dir, kaynak), "bozuk hazırlık dosyası");
  } });
  m = ilk(ctx);
  const o = { uygulandi: ctx.server.app.stagedRestore?.ok, hal: (await m.hal(is))[0] };
  await ctx.drain();
  o.son = [(await m.hal(is))[0], giden(ctx, k)];
  await ctx.close();
  return o;
});
import { readFileSync } from "node:fs";
const satirOku = dosya => {
  const j = JSON.parse(readFileSync(dosya, "utf8"));
  if (!j.source) throw new Error(`hazırlık kaydında kaynak yok: ${Object.keys(j)}`);
  return j.source;
};
await hucre("I1", "001: hazırlık açılışta uygulanamadıysa iş sürer ve gider", { uygulandi: false, hal: "Sürüyor", son: ["Tamamlandı", 1] }, async () => I());
bitir();
