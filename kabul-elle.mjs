// `oh` kabulü 3/… — "YİNE DE EKLE", ELLE İZİ, YENİDEN DENE, KVKK (T 6.1, S-C5C-7, S-W21-2, S7-a, S17, S-C5C-10; iş emri 3.4, 3.5, 3.9). Bugün = 03.11.2026.
import { HATIRLATMA, SAAT, SOZ, SUPHELI, TEDARIKCI, YOK, atlandi, bitir, borclu, hucre, ileti, kisi, kur, metaHata, startWa } from "./ortak-oh.mjs";

const BUGUN_TUTMAZ = ["E01", "E02", "E03", "E04", "E05", "E06", "E07", "E08", "E09", "E10", "E15", "E17", "E18", "E19", "E20", "E22", "E25", "E26"];
const ctx = await startWa({ now: SAAT });
const k = kur(ctx);
const elle = (c, ...labels) => ({ manual: [{ id: c.id, labels }] });
// Kişiler TAKSİTLİ faturayla kurulur: bugünkü program da kuyruğa alır, hücrenin bütün adımları iki programda da koşar (yalnız beklenen fark kırmızı).
// Şüpheli kısmi: 300 (05.08) şüpheliye, 600 (05.09) şüphesiz → {{3}} 05.09, {{4}} 600, {{5}} 900 (S-C5C-10: bütün bakiye). Bugünkü program 900 / 05.08 yazar.
const supheliKisi = async ad => { const c = await k.cari(ad); await k.taksitliFatura(c, 300, "2026-07-10", 1, "2026-08-05"); await k.taksitliFatura(c, 600, "2026-08-10", 1, "2026-09-05"); c.did = await k.supheli(c, 300); return c; };
// Sözlü: (tutar − 40) tek taksit, vade 21.09 + 40'lık borç kaydı (25.09) ve 10.11'e söz → gecikmiş = tutar / 21.09. Bugünkü program (tutar − 40) yazar.
const sozlu = async (ad, tutar = 1000, soz = "2026-11-10") => { const c = await k.cari(ad); await k.taksitliFatura(c, tutar - 40, "2026-08-21", 1, "2026-09-21"); await k.borc(c, 40, "2026-09-01", "2026-09-25", soz); return c; };
const taksitli = async ad => { const c = await k.cari(ad); await k.taksitliFatura(c, 800, "2026-08-05", 2, "2026-09-05"); return c; };
const hamIz = isId => ctx.store.get("SELECT params_json AS p FROM wa_jobs WHERE id = ?", isId)?.p;
const gonder = async (c, ek) => { const id = await k.baslatOk(c, ek); await ctx.drain(); return k.is(id, c); };
const sonucu = (j, c) => ({ iş: j.state === "accepted" ? "accepted" : atlandi(j), ileti: k.giden(c) });

await hucre("E01", "Şüpheli: önizlemede kutusuz elenir, 'Yine de Ekle' ile gider satırına geçer (skip '', manual true)", async () => {
  const c = await supheliKisi("Elle E01"); const p1 = kisi(await k.onizle(c), c); const p2 = kisi(await k.onizle(c, elle(c, SUPHELI)), c);
  return { b: [[SUPHELI, [SUPHELI]], ["", true]], g: [[p1.skip, p1.labels], [p2.skip, p2.manual]] };
});
await hucre("E02", "Şüpheli elle: 600 / 05.09, bakiye 900 (900 / 05.08 ya da bakiye 600 değil)", async () => { const c = await supheliKisi("Elle E02"); return { b: { iş: "accepted", ileti: [ileti(c.ad, "05.09.2026", "600,00", borclu("900,00"))] }, g: sonucu(await gonder(c, elle(c, SUPHELI)), c) }; });
await hucre("E03", "Sözlü elle: 1.000 / 21.09", async () => { const c = await sozlu("Elle E03"); return { b: { iş: "accepted", ileti: [ileti(c.ad, "21.09.2026", "1.000,00", borclu("1.000,00"))] }, g: sonucu(await gonder(c, elle(c, SOZ)), c) }; });
await hucre("E04", "Söz için eklendi, kuyruktayken ŞÜPHELİ açıldı → Atlandı — Şüpheli Alacağı Var (S-W21-2, H16)", async () => { const c = await sozlu("Elle E04"); const id = await k.baslatOk(c, elle(c, SOZ)); await k.supheli(c, 300); await ctx.drain(); return { b: { iş: ["skipped", SUPHELI], ileti: [] }, g: sonucu(await k.is(id, c), c) }; });
await hucre("E05", "Şüpheli için eklendi, kuyruktayken SÖZ geldi → Atlandı — Ödeme Sözü Var (neden: izde olmayan etiket)", async () => {
  const c = await sozlu("Elle E05", 700, ""); await k.supheli(c, 200);
  const id = await k.baslatOk(c, elle(c, SUPHELI)); await k.sozVer(c, "2026-11-10"); await ctx.drain();
  return { b: { iş: ["skipped", SOZ], ileti: [] }, g: sonucu(await k.is(id, c), c) };
});
const ikiEtiket = async ad => { const c = await supheliKisi(ad); await k.borc(c, 50, "2026-09-01", "2026-09-28", "2026-11-10"); return c; };
await hucre("E06", "İki etiket birlikte eklendi → gider: 650 / 05.09, bakiye 950 (E8)", async () => { const c = await ikiEtiket("Elle E06"); return { b: { iş: "accepted", ileti: [ileti(c.ad, "05.09.2026", "650,00", borclu("950,00"))] }, g: sonucu(await gonder(c, elle(c, SUPHELI, SOZ)), c) }; });
await hucre("E07", "İki etiketten yalnız biri yazıldı → gitmez; neden yazılmayan etiket, labels ikisi de", async () => {
  const c = await ikiEtiket("Elle E07"); const p = kisi(await k.onizle(c, elle(c, SUPHELI)), c); const r = await k.baslat(c, elle(c, SUPHELI)); await ctx.drain();
  return { b: [SOZ, [SUPHELI, SOZ], 400, 0], g: [p.skip, p.labels, r.status, k.giden(c).length] };
});
await hucre("E08", "Tedarikçi hiçbir etiketle eklenemez (S-C5C-3)", async () => {
  const c = await k.cari("Elle E08", { type: "supplier" }); await k.hareket(c, { kind: "out", amount: 1000, date: "2026-11-02" });
  const p = kisi(await k.onizle(c, elle(c, TEDARIKCI, SUPHELI, SOZ)), c); const r = await k.baslat(c, elle(c, TEDARIKCI, SUPHELI, SOZ)); await ctx.drain();
  return { b: [TEDARIKCI, false, 400, 0], g: [p.skip, Boolean(p.manual), r.status, k.giden(c).length] };
});
await hucre("E09", "Şüphesiz gecikmiş yok: elle seçilse de 'Gecikmiş Borç Yok' (S7-a, E6)", async () => {
  const c = await k.cari("Elle E09"); await k.taksitliFatura(c, 400, "2026-08-05", 1, "2026-09-05"); await k.supheli(c, 400);
  const p = kisi(await k.onizle(c, elle(c, SUPHELI)), c); const r = await k.baslat(c, elle(c, SUPHELI)); await ctx.drain();
  return { b: [YOK, 400, { [YOK]: 1 }, 0], g: [p.skip, r.status, r.tam?.summary?.skipped, k.giden(c).length] };
});
await hucre("E10", "Şüphesiz gecikmiş, şüpheli HARİÇ net borçla sınırlı: 900 + 300 (şüpheli) − 500 alacak → 400, bakiye 700 (S17, E7)", async () => {
  const c = await k.cari("Elle E10"); await k.taksitliFatura(c, 900, "2026-08-10", 1, "2026-09-10"); await k.borc(c, 300, "2026-08-11", "2026-08-15"); await k.hareket(c, { kind: "credit", amount: 500, date: "2026-09-19" }); await k.supheli(c, 300, "2026-09-20"); /* alacak şüpheliden ÖNCE: sonra girilen alacak en eski borcu (şüpheliyi) kapatır, kart 2.5.3'te de 700 gösterir */
  const j = await gonder(c, elle(c, SUPHELI));
  return { b: { iş: "accepted", ileti: [ileti(c.ad, "10.09.2026", "400,00", borclu("700,00"))] }, g: sonucu(j, c) };
});
await hucre("E11", "Aynı gün almış kişi elle eklemeyle aşılmaz: 'Daha Önce Gönderildi' (6.4)", async () => { const c = await sozlu("Elle E11", 410); await gonder(c, elle(c, SOZ)); const p = kisi(await k.onizle(c, elle(c, SOZ)), c); return { b: ["Daha Önce Gönderildi", 1], g: [p.skip, k.giden(c).length] }; });
await hucre("E12", "Kuyruktaki kişi elle eklemeyle aşılmaz: 'Zaten Kuyrukta' (6.4)", async () => { const c = await sozlu("Elle E12", 420); await k.baslatOk(c, elle(c, SOZ)); const p = kisi(await k.onizle(c, elle(c, SOZ)), c); await ctx.drain(); return { b: ["Zaten Kuyrukta", 1], g: [p.skip, k.giden(c).length] }; });
await hucre("E13", "DEĞİŞMEZ: tanınmayan etiket hiçbir şeyi aşmaz (Pasif Cari); bozuk gövde 500 vermez", async () => {
  const c = await taksitli("Elle E13"); await k.duzelt(c, { status: "passive" });
  const g = [kisi(await k.onizle(c, elle(c, "Pasif Cari", SOZ)), c).skip];
  for (const manual of ["x", { id: c.id }, [null], [{ id: c.id }], [{ id: c.id, labels: "Pasif Cari" }]]) { const r = await k.ham("/api/workspace/whatsapp/batches/preview", { kind: "reminder", ids: [c.id], manual }); g.push(r.status === 200 ? kisi(r.d, c).skip : r.status >= 500 ? "500" : "Pasif Cari"); }
  return { b: Array(6).fill("Pasif Cari"), g };
});
await hucre("E14", "Seçimde olmayan kişi manual'a yazılırsa gönderime girmez", async () => {
  const c = await sozlu("Elle E14", 430); const d = await taksitli("Elle E14 Eşi"); const id = await k.baslatOk(d, elle(c, SOZ)); await ctx.drain();
  return { b: [1, 0, 1], g: [(await k.isler(id)).length, k.giden(c).length, k.giden(d).length] };
});
await hucre("E15", "Elle izi: hazırlanmadan önce ve sonra params_json DİZİ, sonunda {elle:[…]}; ekrana / Meta'ya sızmaz, job.manual var (3.5)", async () => {
  const c = await sozlu("Elle E15", 440); const id = await k.baslatOk(c, elle(c, SOZ)); const o = await k.is(id, c); const ham1 = hamIz(o.id); await ctx.drain(); const s = await k.is(id, c); const ham2 = JSON.parse(hamIz(o.id));
  const istek = ctx.messageRequests().map(r => r.body).filter(b => b?.to === c.tel && b.template?.name === HATIRLATMA);
  const bek = ileti(c.ad, "21.09.2026", "440,00", borclu("440,00"));
  return { b: { önce: [{ elle: [SOZ] }], sonra: [...bek, { elle: [SOZ] }], ekran: [[], [SOZ], bek, [SOZ]], meta: 5, sızıntı: false }, g: { önce: JSON.parse(ham1), sonra: ham2, ekran: [o.params, o.manual, s.params, s.manual], meta: istek[0]?.template.components[0].parameters.length, sızıntı: /elle|Ödeme Sözü/.test(JSON.stringify(istek)) } };
});
await hucre("E16", "DEĞİŞMEZ: elle eklenmemiş işte iz yok; params yalnız 5 değişken", async () => { const c = await taksitli("Elle E16"); const j = await gonder(c); return { b: [ileti(c.ad, "05.09.2026", "800,00", borclu("800,00")), 5, 0], g: [j.params, JSON.parse(hamIz(j.id)).length, (j.manual || []).length] }; });
await hucre("E17", "Duraklat → Devam Et izi taşır (6.1)", async () => { const c = await sozlu("Elle E17", 450); const id = await k.baslatOk(c, elle(c, SOZ)); await k.ham(`/api/workspace/whatsapp/batches/${id}/pause`, {}); await k.ham(`/api/workspace/whatsapp/batches/${id}/resume`, {}); await ctx.drain(); return { b: ["accepted", "450,00 TL"], g: [(await k.is(id, c)).state, k.giden(c)[0]?.[3]] }; });

// ---- Başarısızları Yeniden Dene
const basarisiz = async (c, ek) => { ctx.fake.state.recipientErrors[c.tel] = metaHata(131026, "Message undeliverable"); const id = await k.baslatOk(c, ek); await ctx.drain(); delete ctx.fake.state.recipientErrors[c.tel]; k.kosul((await k.is(id, c)).state === "failed", "iş Başarısız olmadı"); return id; };
await hucre("E18", "Elle eklenen kişi Başarısız → Yeniden Dene: iz taşınır, gider (3.9, E4)", async () => { const c = await sozlu("Elle E18", 460); const id = await basarisiz(c, elle(c, SOZ)); const r = await k.yenidenDene(id); await ctx.drain(); const j = r.status === 200 ? await k.is(r.d.batch.id, c) : null; return { b: [200, "accepted", [SOZ], ["460,00 TL"]], g: [r.status, j?.state, j?.manual, k.giden(c).map(p => p[3])] }; });
await hucre("E19", "Yeniden Dene'den önce YENİ etiket (şüpheli) geldi → gitmez, neden Şüpheli (3.9, S-W21-2)", async () => {
  const c = await sozlu("Elle E19", 470); const id = await basarisiz(c, elle(c, SOZ)); await k.supheli(c, 70); const r = await k.yenidenDene(id); await ctx.drain();
  const neden = r.status === 200 ? (await k.is(r.d.batch.id, c)).reason : Object.keys(r.tam?.summary?.skipped || {})[0];
  return { b: [SUPHELI, 0], g: [neden, k.giden(c).length] };
});
await hucre("E20", "Eklenmemiş kişi Başarısız, sonra söz verildi → Yeniden Dene gitmez, neden Ödeme Sözü Var (5.3)", async () => {
  const c = await taksitli("Elle E20"); await k.borc(c, 60, "2026-09-01", "2026-09-25"); const id = await basarisiz(c); await k.sozVer(c, "2026-11-10"); const r = await k.yenidenDene(id); await ctx.drain();
  const neden = r.status === 200 ? (await k.is(r.d.batch.id, c)).reason : Object.keys(r.tam?.summary?.skipped || {})[0];
  return { b: [SOZ, 0], g: [neden, k.giden(c).length] };
});
await hucre("E21", "DEĞİŞMEZ: Başarısız taksitli kişi Yeniden Dene ile gider; tutar güncel (300 ödendi → 500)", async () => { const c = await taksitli("Elle E21"); const id = await basarisiz(c); await k.tahsil(c, 300); const r = await k.yenidenDene(id); await ctx.drain(); return { b: [200, ["500,00 TL"]], g: [r.status, k.giden(c).map(p => p[3])] }; });

// ---- KVKK silmesi
await hucre("E22", "KVKK silmesi izi de siler; silinmiş içerik işareti bozulmaz (3.5)", async () => {
  const c = await sozlu("Elle E22", 480); const j = await gonder(c, elle(c, SOZ)); const once = /Ödeme Sözü/.test(hamIz(j.id));
  const r = await k.ham("/api/workspace/whatsapp/kvkk-erase", { accountId: c.id, confirm: true }); const s = (await k.isler(j.batchId || ctx.store.get("SELECT batch_id AS b FROM wa_jobs WHERE id = ?", j.id).b))[0]; const ham = hamIz(j.id);
  return { b: { önce: true, silme: 200, ham: ["{", false], params: [], manual: 0, silindi: true }, g: { önce: once, silme: r.status, ham: [ham.slice(0, 1), /elle|Ödeme Sözü/.test(ham)], params: s.params, manual: (s.manual || []).length, silindi: Boolean(s.contentErased) } };
});
await hucre("E23", "KVKK silmesi: BEKLEYEN elle izli iş durur, iz gider, ileti gitmez", async () => {
  const c = await sozlu("Elle E23", 490); const id = await k.baslatOk(c, elle(c, SOZ)); const j = await k.is(id, c);
  await k.ham("/api/workspace/whatsapp/kvkk-erase", { accountId: c.id, confirm: true }); await ctx.drain(); const ham = hamIz(j.id);
  return { b: ["skipped", "{", false, 0], g: [ctx.store.get("SELECT state AS s FROM wa_jobs WHERE id = ?", j.id).s, ham.slice(0, 1), /elle|Ödeme Sözü/.test(ham), k.giden(c).length] };
});
await hucre("E24", "DEĞİŞMEZ: Ekstre gönderiminde manual okunmaz; sözlü ve şüpheli cariye Ekstre gider, 4 değişken", async () => {
  const c = await supheliKisi("Elle E24"); const r = await k.baslat(c, { kind: "statement", preset: "thisMonth", ...elle(c, SUPHELI) }); await ctx.drain(); const p = k.giden(c, "destekofis_ekstre");
  return { b: [200, 1, 4, borclu("900,00"), 0], g: [r.status, p.length, p[0]?.length, p[0]?.[3], ((await k.is(r.d.batch.id, c)).manual || []).length] };
});
await hucre("E25", "Kalabalık seçim (600 kişi): sondaki etiketli kişi yanıtta, etiketiyle (3.4 — çıkmaz yok)", async () => {
  const cok = []; for (let i = 0; i < 598; i += 1) cok.push(await k.cari(`Kalabalık ${i}`)); const c = await sozlu("Elle E25", 500); const d = await supheliKisi("Elle E25 Şüpheli"); const p = await k.onizle([...cok, c, d]);
  return { b: [600, [SOZ], [SUPHELI]], g: [p.total, kisi(p, c)?.labels, kisi(p, d)?.labels] };
});
await hucre("E26", "1 yıllık saklama dolunca iz de silinir (3.5; saat 1 yıl 1 dk ileri)", async () => {
  const c = await sozlu("Elle E26", 510); const j = await gonder(c, elle(c, SOZ)); const once = /Ödeme Sözü/.test(hamIz(j.id)); ctx.clock.set("2027-11-03T10:01:00+03:00"); await ctx.drain(); const ham = hamIz(j.id);
  return { b: [true, "{", false], g: [once, ham.slice(0, 1), /elle|Ödeme Sözü/.test(ham)] };
});
await ctx.close();
bitir(BUGUN_TUTMAZ);
