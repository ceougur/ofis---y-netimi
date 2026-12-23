// 2.5.5 `tablo` — BÜYÜK DEFTER ve YEVMİYE'DE HESAP SÜZGECİ kabul betiği (sunucudan). Beklenenler KARARDAN ELLE; senaryo kabul-ortak.mjs'te.
//
// ELLE — 120 ALICILAR, Bu Yıl. Devreden 3.600 (10.11.2025 hizmet, KDV dahil).
//   05.03 satış +8.640 → 12.240 · 20.03 iade −1.080 → 11.160 · 15.04 çek −4.000 → 7.160 · 20.05 çek −1.500 → 5.660 · 10.07 Çınar +1.800 → 7.460 · 10.08 taksit kartı +1.200 → 8.660 ·
//   10.09 taksit −400 → 8.260 · 01.10 şüpheliye −1.800 → 6.460 · 05.11 Selin(2) avans −250 → 6.210.   Dönem 11.640 / 9.030, son 3.600 + 11.640 − 9.030 = 6.210.
//   01.08–31.12: Devreden 7.460, Dönem 1.200 / 2.450, son 6.210 — kilit nerede olursa olsun. YANLIŞ KOD: yalnız donmuş toplam → kilitsiz 0, kilit 31.12.2025'te 3.600, 31.03.2026'da 11.160;
//   kapsam başlangıçtan sonrayken (kilit 15.08) `date <= kapsam` alan → 8.660.
// YEVMİYE 391, Bu Yıl: Mart satışı (120 / 600 / 391: 3 satır, 8.640) · Mart mahsubu (391 1.440 + 190 450 ↔ 191 180 + 190 1.710: 4 satır, 1.890) · Temmuz satışı (3, 1.800) · Temmuz mahsubu
//   (391 300 + 190 1.550 ↔ 190 1.850: 3, 1.850) → 4 madde, 13 satır, 14.180 = 14.180. Yalnız 391 satırları gelirse 4 satır, 1.740 / 1.740.
import { SAAT, W, apiOf, boot, createUser, defter, devret, geriYukle, lockAndWait, mizan, must, ozet, rapor, senaryo, tl, tutar } from "./kabul-ortak.mjs";
const BUGUN_TUTMAZ = [...Array.from({ length: 31 }, (_, i) => `B${String(i + 1).padStart(2, "0")}`), "Y01", "Y02", "Y03", "Y04"];
const { hucre, bolum, bitir } = defter(BUGUN_TUTMAZ);
const BD = "buyuk-defter", Y26 = { from: "2026-01-01", to: "2026-12-31" };
/** Raporu çözer: { devreden, borc, alacak, son, satirlar: [{ tarih, borc, alacak, bakiye, cari, hesap, link }] } — işaret Yön sütunundan (Borç +, Alacak −). */
async function oku(api, o) {
  const r = await rapor(api, BD, o), s = ad => r.headers.indexOf(ad);
  const [T, I, H, C, X, A, K, Y] = ["Tarih", "İşlem", "Hesap", "Cari", "Borç", "Alacak", "Bakiye", "Yön"].map(s);
  const imza = row => (row[Y] === "Alacak" ? -1 : 1) * (tutar(row[K]) ?? 0);
  const sat = r.rows.map((row, i) => ({ tarih: row[T], islem: row[I], hesap: row[H], cari: row[C], borc: tutar(row[X]), alacak: tutar(row[A]), bakiye: imza(row), yon: row[Y], tur: r.rowMarks?.[i] || "", link: r.rowLinks?.[i] ?? null }));
  const f = ad => (r.footers || []).find(x => x.includes(ad));
  const d = f("Dönem Toplamı"), e = f("Dönem Sonu Bakiyesi");
  return { r, ilk: sat[0], satirlar: sat.slice(1), devreden: sat[0] ? sat[0].bakiye : null, borc: d ? tutar(d[X]) : null, alacak: d ? tutar(d[A]) : null, son: e ? imza(e) : null };
}
const ozetle = x => `${tl(x.devreden)} + ${tl(x.borc)} / ${tl(x.alacak)} = ${tl(x.son)}`;
const yev = async (api, o) => { const r = await rapor(api, "yevmiye", o); return `${ozet(r, "Madde") ?? "?"} madde · ${r.total} satır · ${tl(tutar(r.footers[0]?.[4]))} = ${tl(tutar(r.footers[0]?.[5]))}`; };
const AGU = { from: "2026-08-01", to: "2026-12-31" };

const ctx = await boot({ now: SAAT });
const { api } = ctx;
await bolum("001", async () => {
  const id = await senaryo(api);
  const mizanlar = { "": await mizan(api, Y26.from, Y26.to) };
  await hucre("D01", "DEĞİŞMEZ: Mizan 120 satırı (devir · borç · alacak · bakiye)", "3.600 · 11.640 · 9.030 · 6.210", () => mizanlar[""].get("120").map(tl).join(" · "));
  await hucre("D02", "DEĞİŞMEZ: Yevmiye süzgeçsiz", "25 madde · 61 satır · 79.730 = 79.730", () => yev(api, Y26));
  await hucre("B01", "katalog: grup, varsayılan, süzgeçler, hesap seçenekleri", "Ana Defter · thisYear · range,glAccount,account · 100 100 Kasa (Nakit) · 102.01 var", async () => { const k = await must("katalog", api.get(`${W}/report-center`)); const r = k.reports.find(x => x.id === BD), g = k.choices?.glAccount || []; return r ? `${r.group} · ${r.preset} · ${r.params.join(",")} · ${g[0]?.join(" ")} · 102.01 ${g.find(([kod]) => kod === "102.01") ? "var" : "yok"}` : "rapor yok"; }, g => g.startsWith("Ana Defter · thisYear · range,glAccount,account · 100 100 Kasa") && g.endsWith("102.01 var"));
  let x;
  await hucre("B02", "120 Bu Yıl: Devreden + Dönem = Dönem Sonu", "3.600 + 11.640 / 9.030 = 6.210", async () => { x = await oku(api, { ...Y26, glAccount: "120" }); return ozetle(x); });
  await hucre("B03", "120: satır satır yürüyen bakiye", "12.240 11.160 7.160 5.660 7.460 8.660 8.260 6.460 6.210", () => x.satirlar.map(s => tl(s.bakiye)).join(" "));
  await hucre("B04", "ilk satır Devreden: tarih, tür, Yön; Borç / Alacak boş", "01.01.2026 Devreden ara 3.600 Borç boş boş", () => `${x.ilk.tarih} ${x.ilk.islem} ${x.ilk.tur} ${tl(x.ilk.bakiye)} ${x.ilk.yon} ${tl(x.ilk.borc)} ${tl(x.ilk.alacak)}`);
  await hucre("B05", "özet kutuları", "3.600 B · 11.640 · 9.030 · 6.210 B", () => { const o = ad => String(ozet(x.r, ad) ?? "yok"); const t = s => `${tl(tutar(s))}${/ [BA]$/.test(s) ? s.slice(-2) : ""}`; return [t(o("Devreden")), t(o("Dönem Borç")), t(o("Dönem Alacak")), t(o("Dönem Sonu Bakiyesi"))].join(" · "); });
  await hucre("B06", "Kayda Git hedefleri (Devreden ve şüpheli satırında yok)", "yok fatura fatura cari cari fatura taksit taksit yok cari", () => [x.ilk, ...x.satirlar].map(s => s.link?.tur || "yok").join(" "));
  await hucre("B07", "Kayda Git kimlikleri: satış faturası · çek alışı (cari hareketi → Deniz) · kart · ikinci Selin", "doğru doğru doğru doğru", () => [[0, id.satis], [2, id.deniz], [6, id.kart], [8, id.selin2]].map(([i, k]) => (x.satirlar[i].link?.id === k ? "doğru" : `YANLIŞ(${x.satirlar[i].link?.id})`)).join(" "));
  // 102.01: 02.05 Kasa → Banka · 15.05 faiz (Banka Fişi) · 20.05 çek tahsili · 15.11 cariye havale.
  await hucre("B31", "Kayda Git 102.01: virman kasa, faiz banka, çek tahsili çek (kimliği), havale cari", "yok kasa banka cek cari · çek doğru", async () => { const b = await oku(api, { ...Y26, glAccount: "102.01" }); return `${[b.ilk, ...b.satirlar].map(s => s.link?.tur || "yok").join(" ")} · çek ${b.satirlar[2].link?.id === id.cek1 ? "doğru" : "YANLIŞ"}`; });
  for (const [no, k] of [["B08", ""], ["B09", "2025-12-31"], ["B10", "2026-03-31"], ["B11", "2026-08-15"]]) await hucre(no, `120, 01.08–31.12.2026, kilit ${k || "yok"}`, "7.460 + 1.200 / 2.450 = 6.210", async () => { if (k) await lockAndWait(api.client, k, { body: { force: true } }); return ozetle(await oku(api, { ...AGU, glAccount: "120" })); });
  // Her hesap = Mizan satırı (kilit 15.08.2026 açıkken); alt hesaplar = Alt Hesap Mizanı.
  await hucre("B12", "her hesapta Büyük Defter = Mizan (Bu Yıl; kilit 15.08)", "19 hesap · fark yok", async () => { const m = await mizan(api, Y26.from, Y26.to), f = []; for (const [kod, v] of m) { const b = await oku(api, { ...Y26, glAccount: kod }); if (JSON.stringify([b.devreden ?? 0, b.borc, b.alacak, b.son]) !== JSON.stringify(v)) f.push(`${kod}: ${ozetle(b)} ≠ ${v.map(tl)}`); } return `${m.size} hesap · ${f.length ? f.join("; ") : "fark yok"}`; });
  await lockAndWait(api.client, "", { body: { force: true } });
  await hucre("B13", "her hesapta Büyük Defter = Mizan (01.08–31.12; kilitsiz)", "fark yok", async () => { const m = await mizan(api, AGU.from, AGU.to), f = []; for (const [kod, v] of m) { const b = await oku(api, { ...AGU, glAccount: kod }); if (JSON.stringify([b.devreden ?? 0, b.borc ?? 0, b.alacak ?? 0, b.son ?? 0]) !== JSON.stringify(v)) f.push(`${kod}: ${ozetle(b)} ≠ ${v.map(tl)}`); } return f.length ? f.join("; ") : "fark yok"; });
  await hucre("B14", "770 (kira 2.000 + maaş 2.500) ↔ 770.90 (yalnız maaş) ↔ 102.01", "0 + 4.500 / 0 = 4.500 · 2 satır ‖ 0 + 2.500 / 0 = 2.500 · 1 satır ‖ 0 + 10.000 / 3.250 = 6.750 · 4 satır", async () => { const o = []; for (const kod of ["770", "770.90", "102.01"]) { const b = await oku(api, { ...Y26, glAccount: kod }); o.push(`${ozetle(b)} · ${b.satirlar.length} satır`); } return o.join(" ‖ "); });
  // Aynı adlı iki Selin Ak: 1.200 − 400 = 800 ve −250; adla süzen kod ikisinde de 550 verir.
  await hucre("B15", "cari süzgeci kimlikle: aynı adlı iki Selin Ak; Çınar 128", "0 + 1.200 / 400 = 800 ‖ 0 + 0 / 250 = -250 ‖ 0 + 1.800 / 0 = 1.800", async () => { const o = []; for (const [h, c] of [["120", id.selin1], ["120", id.selin2], ["128", id.cinar]]) o.push(ozetle(await oku(api, { ...Y26, glAccount: h, account: c }))); return o.join(" ‖ "); });
  await hucre("B16", "Cari hücresi iki Selin'i numarayla ayırır", "2 ayrı yazı", () => `${new Set(x.satirlar.filter(s => s.cari.startsWith("Selin Ak")).map(s => s.cari)).size} ayrı yazı`);
  await hucre("B17", "hatalı süzgeç: 770 + cari / olmayan cari / 999", "400 buyuk-defter-cari · 404 Cari bulunamadı. · 400 hesap-yok", async () => { const g = q => api.get(`${W}/report-center/${BD}?from=2026-01-01&to=2026-12-31&${q}`); const [a, b, c] = [await g(`glAccount=770&account=${id.deniz}`), await g("glAccount=120&account=yok-boyle"), await g("glAccount=999")]; return `${a.status} ${a.code} · ${b.status} ${b.error} · ${c.status} ${c.code}`; });
  await hucre("B18", "boş dönem (100, 2024): satır yok · yalnız devreden (255, 01.07–31.12)", "0 satır 0 alt · 5.000 + 0 / 0 = 5.000 · 0 hareket", async () => { const a = await rapor(api, BD, { from: "2024-01-01", to: "2024-12-31", glAccount: "100" }), b = await oku(api, { from: "2026-07-01", to: "2026-12-31", glAccount: "255" }); return `${a.rows.length} satır ${a.footers.length} alt · ${ozetle(b)} · ${b.satirlar.length} hareket`; });
  await hucre("B19", "Tüm Zamanlar: Devreden 0, 1976 görünmez", "0 + 15.240 / 9.030 = 6.210 · tarih boş · 1976 yok", async () => { const b = await oku(api, { preset: "all", from: "1976-01-01", to: "2026-12-31", glAccount: "120" }); return `${ozetle(b)} · tarih ${b.ilk.tarih || "boş"} · 1976 ${JSON.stringify([b.r.subtitle, b.r.rows]).includes("1976") ? "VAR" : "yok"}`; });
  await hucre("B20", "varsayılan: hesap verilmezse 100, dönem Bu Yıl", "0 + 15.650 / 8.500 = 7.150", async () => ozetle(await oku(api, {})));
  await hucre("Y01", "Yevmiye 391: maddeler BÜTÜN satırlarıyla", "4 madde · 13 satır · 14.180 = 14.180", () => yev(api, { ...Y26, glAccount: "391" }));
  await hucre("Y02", "Yevmiye alt hesap 770.90: yalnız maaş maddesi", "1 madde · 2 satır · 2.500 = 2.500", () => yev(api, { ...Y26, glAccount: "770.90" }));
  await hucre("Y03", "Yevmiye geçersiz hesap", "400 hesap-yok", async () => { const a = await api.get(`${W}/report-center/yevmiye?from=2026-01-01&to=2026-12-31&glAccount=999`); return `${a.status} ${a.code || ""}`; });
  // ---- Ek kayıtlar (yeni cariler; yukarıdaki sayılar artık okunmaz) ----
  const cari = async ad => (await must(ad, api.post(`${W}/accounts`, { name: ad, type: "customer", phone: "0500 111 22 33", force: true }))).id;
  const hizmet = (accountId, gun, fiyat, qty = 1) => id.fat(`hizmet ${gun}`, { kind: "sale", accountId, issueDate: gun, lines: [{ name: "Hizmet", qty, unitPrice: fiyat, discountRate: 0, vatRate: 20 }] });
  await bolum("aynı gün", async () => {
    // 10.12.2026, yazım sırasıyla: satış 6 × 200 + KDV = 1.440 → iade 1 adet 240 → 1.200 → satış 300 + 60 = 360 → 1.560. Tutara / kimliğe göre sıralayan kod ara bakiyeyi değiştirir (ör. 240 önce → −240).
    const c = await cari("Aynı Gün Ltd"), o = { ...Y26, glAccount: "120", account: c };
    const f = await hizmet(c, "2026-12-10", 200, 6); const k = await must("oku", api.get(`${W}/invoices/${f.id}`));
    await id.fat("aynı gün iade", { kind: "sale_return", accountId: c, originalId: f.id, issueDate: "2026-12-10", lines: [{ originLineId: k.lines[0].id, qty: 1 }] }); await hizmet(c, "2026-12-10", 300);
    const sira = async () => (await oku(api, o)).satirlar.map(s => tl(s.bakiye)).join(" ");
    await hucre("B21", "aynı gün satış → iade → satış, kilitsiz: yazım sırası", "1.440 1.200 1.560", sira);
    await hucre("B22", "aynı, o gün kilitlenince: sıra ve bakiyeler aynı", "1.440 1.200 1.560", async () => { await lockAndWait(api.client, "2026-12-10", { body: { force: true } }); return sira(); });
    await lockAndWait(api.client, "", { body: { force: true } });
  });
  await bolum("sil", async () => {
    // Silinen cari hareketi geri gelince defter ilk hâline döner; silinen KESİLMİŞ FATURA ise 'İptal Edildi' (etkisiz) olarak döner (Silinenler'in kendi cümlesi) → defterde satır AÇILMAZ.
    const c = await cari("Silinen Kayıt Ltd"), o = { ...Y26, glAccount: "120", account: c }, okuSon = async () => { const b = await oku(api, o); return b.r.rows.length ? tl(b.son) : "satır yok"; };
    const e = await must("borç 90", api.post(`${W}/accounts/${c}/entries`, { kind: "debt", amount: "90", date: "2026-12-14", note: "Silinecek", similarOk: true })), eid = e.entry?.id || e.entryId || e.id;
    if (process.env.AYIKLA) console.log(JSON.stringify(e).slice(0, 600));
    const denge = async (sil, kimlik) => { await must("sil", sil()); let a = null, hata = null; try { a = await okuSon(); } catch (x) { hata = x; } await geriYukle(api, kimlik); if (hata) throw hata; return `${a} → ${await okuSon()}`; };
    await hucre("B23", "cari Borç Yaz 90 silinir → satır yok; geri yüklenir → 90", "satır yok → 90", () => denge(() => api.del(`${W}/accounts/${c}/entries/${eid}`), eid));
    const f = await hizmet(c, "2026-12-15", 500); // Aralık mahsupsuz: S-255-3 silmeyi yasaklamaz
    await hucre("B30", "kesilmiş fatura (600) silinir → 90; Silinenler'den etkisiz döner → yine 90", "90 → 90", () => denge(() => api.del(`${W}/invoices/${f.id}`), f.id));
  });
  await bolum("250", async () => {
    const c = await cari("Çok Hareketli Ltd"); // 1 + 2 + … + 250 = 31.375; ilk 199 hareketin toplamı 19.900
    for (let i = 1; i <= 250; i += 1) await must(`borç ${i}`, api.post(`${W}/accounts/${c}/entries`, { kind: "debt", amount: String(i), date: "2026-12-20", note: `Kalem ${i}`, similarOk: true }));
    await hucre("B24", "250 hareket: ekranda 200 satır, toplam bütün satırlardan", "200 / 251 · 0 + 31.375 / 0 = 31.375", async () => { const b = await oku(api, { ...Y26, glAccount: "120", account: c }); return `${b.r.rows.length} / ${b.r.total} · ${ozetle(b)}`; });
  });
  await bolum("ileri", async () => {
    // Program ileri tarihli kaydı reddeder (400 date-future) → kayıt 15.01.2027'de yazılır, dönem bitişinin süzgeci denenir.
    const c = await cari("Ocak Ltd"); await must("aralık", api.post(`${W}/accounts/${c}/entries`, { kind: "debt", amount: "70", date: "2026-12-30", note: "Aralık", similarOk: true }));
    await hucre("D03", "DEĞİŞMEZ: ileri tarihli kayıt reddedilir", "400 date-future", async () => { const a = await api.post(`${W}/accounts/${c}/entries`, { kind: "debt", amount: "500", date: "2027-01-15", note: "ileri" }); return `${a.status} ${a.code}`; });
    ctx.server.clock.set("2027-01-15T12:00:00+03:00"); await must("ocak", api.post(`${W}/accounts/${c}/entries`, { kind: "debt", amount: "500", date: "2027-01-15", note: "Ocak", similarOk: true }));
    await hucre("B25", "bitişten sonraki kayıt girmez; 2027'de Devreden olur", "0 + 70 / 0 = 70 ‖ 70 + 500 / 0 = 570", async () => `${ozetle(await oku(api, { ...Y26, glAccount: "120", account: c }))} ‖ ${ozetle(await oku(api, { from: "2027-01-01", to: "2027-12-31", glAccount: "120", account: c }))}`);
  });
  const muh = apiOf(await createUser(ctx.server, api.client, { username: "muh1", role: "muhasebe" })), per = apiOf(await createUser(ctx.server, api.client, { username: "per1", role: "personel" })), avk = apiOf(await createUser(ctx.server, api.client, { username: "avk1", role: "avukat" }));
  await hucre("B26", "yetki: Muhasebe / Personel / Avukat", "200 / 403 / 403", async () => (await Promise.all([muh, per, avk].map(u => u.get(`${W}/report-center/${BD}`)))).map(r => r.status).join(" / "));
});
await bolum("002", async () => {
  const c = (await must("002", api.post("/api/companies", { name: "İkinci Şirket" }))).company.id;
  await must("002 kasa", api.post(`${W}/cash?hofCompany=${c}`, { kind: "in", amount: "500", description: "Danışmanlık", date: "2026-09-05" }));
  await hucre("B27", "ikinci şirkette 100: yalnız kendi hareketi", "0 + 500 / 0 = 500", async () => ozetle(await oku(api, { ...Y26, glAccount: "100", hofCompany: c })));
});
await ctx.server.close().catch(() => {});
await bolum("devir", async () => {
  const c2 = await boot({ now: SAAT }); const id = await senaryo(c2.api); const y = await devret(c2), Y27 = { from: "2027-01-01", to: "2027-12-31" };
  await hucre("B28", "devredilmiş: 2027'de her hesap = Mizan; 120 devir açılışı Dönem'de", "fark yok · 6.210 · Deniz 5.660", async () => { const m = await mizan(y.api, Y27.from, Y27.to), f = []; for (const [kod, v] of m) { const b = await oku(y.api, { ...Y27, glAccount: kod }); if (JSON.stringify([b.devreden ?? 0, b.borc, b.alacak, b.son]) !== JSON.stringify(v)) f.push(`${kod}: ${ozetle(b)} ≠ ${v.map(tl)}`); } return `${f.length ? f.join("; ") : "fark yok"} · ${tl((await oku(y.api, { ...Y27, glAccount: "120" })).son)} · Deniz ${tl((await oku(y.api, { ...Y27, glAccount: "120", account: id.deniz })).son)}`; });
  await hucre("B29", "devredilmiş 2026 aralığı: Mizan gibi satır yok", "0 = 0", async () => `${(await rapor(y.api, BD, { ...Y26, glAccount: "120" })).rows.length} = ${(await rapor(y.api, "hesap-mizani", Y26)).rows.length}`);
  await hucre("Y04", "devredilmiş 2027'de Yevmiye 591 süzgeci: yalnız 591'li maddeler", "≥ 1 madde, borç = alacak, bütün yevmiyeden az", async () => { const a = await rapor(y.api, "yevmiye", { ...Y27, glAccount: "591" }), b = await rapor(y.api, "yevmiye", Y27); return `${a.total} / ${b.total} satır · ${tl(tutar(a.footers[0]?.[4]) - tutar(a.footers[0]?.[5]))}`; }, g => { const [, a, b] = /^(\d+) \/ (\d+) satır · 0$/.exec(g) || []; return Number(a) > 0 && Number(a) < Number(b); });
  await y.server.close().catch(() => {});
});
process.exit(bitir());
