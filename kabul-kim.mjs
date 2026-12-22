// `oh` kabulü 1/… — KİME GİDER, KİM ELENİR, TUTAR VE VADE (T 1–3; S7, S16/17'nin önizleme yüzü, S52, S72, S73, S93, S220, S-C5C-1/2/3, SK-56). Bugün = 03.11.2026.
import { BUGUN_GUN, HATIRLATMA, OFFICE, SAAT, SOZ, SUPHELI, TEDARIKCI, YOK, bitir, borclu, durum, hucre, ileti, kisi, kur, startWa } from "./ortak-oh.mjs";

const BUGUN_TUTMAZ = ["K01", "K02", "K03", "K04", "K05", "K07", "K08", "K09", "K10", "K11", "K12", "K13", "K14", "K15", "K16", "K17", "K18", "K19", "K20", "K22", "K27", "K28", "K29", "K30", "K32", "K33", "K34", "K40", "K41", "K42", "K43", "K44", "K45", "K48", "K50", "K52"];
const ctx = await startWa({ now: SAAT });
const k = kur(ctx);
const DUN = "2026-11-02";
const YARIN = "2026-11-04";

// ---- Kişiler: kur = girdi; oniz = beklenen neden ("gider" = gönderilecek); i = [vade, tutar, bakiye]; yeni = eski kuralla (taksit) gitmeyecek; vadesiz = YALNIZ vadesiz kalem yüzünden listede.
const K = [
  { no: "K01", ad: "Yalnız Fatura", ne: "fatura 900, vade 20.09 (1.1)", yeni: 1, i: ["20.09.2026", "900,00", "900,00"], kur: c => k.fatura(c, 900, "2026-09-01", "2026-09-20") },
  { no: "K02", ad: "Kart ve Fatura", ne: "taksit 600 (05.10) + fatura 500 (30.09); 05.11 taksiti gelmedi (3.1, 3.2)", i: ["30.09.2026", "1.100,00", "1.700,00"],
    kur: async c => { await k.post("kart", "/api/workspace/plans", { accountId: c.id, name: "Kart", total: "1200", count: 2, firstDue: "2026-10-05", startDate: "2026-09-05", registeredOn: "2026-09-05" }); await k.fatura(c, 500, "2026-09-10", "2026-09-30"); } },
  { no: "K03", ad: "Kısmen Ödenmiş Fatura", ne: "fatura 900'ün 350'si ödendi", yeni: 1, i: ["20.09.2026", "550,00", "550,00"], kur: async c => { const f = await k.fatura(c, 900, "2026-09-01", "2026-09-20"); await k.tahsil(c, 350, "2026-10-01", { invoiceId: f.id }); } },
  { no: "K04", ad: "Elle Borç", ne: "Borç Yaz 500, vade 01.10", yeni: 1, i: ["01.10.2026", "500,00", "500,00"], kur: c => k.borc(c, 500, "2026-09-15", "2026-10-01") },
  { no: "K05", ad: "Borçta Kalsın", ne: "kapatılmış kart, 2 × 300 borçta kaldı (S220)", yeni: 1, i: ["05.09.2026", "600,00", "600,00"],
    kur: async c => { const f = await k.taksitliFatura(c, 600, "2026-08-05", 2, "2026-09-05"); await k.put("Kartı Kapat", `/api/workspace/plans/${f.planId || f.plan?.id}`, { status: "closed", closeRemaining: 600 }); } },
  { no: "K06", ad: "Vadesi Bugün", ne: "vade günü gecikmiş değildir (1.2)", oniz: YOK, kur: c => k.fatura(c, 610, "2026-10-01", BUGUN_GUN) },
  { no: "K07", ad: "Vadesiz Fatura", ne: "dün kesilen vadesiz 750 girer, bugünkü 120 girmez (S-C5C-1)", yeni: 1, vadesiz: 1, i: ["02.11.2026", "750,00", "870,00"], kur: async c => { await k.fatura(c, 750, DUN); await k.fatura(c, 120, BUGUN_GUN); } },
  { no: "K08", ad: "Tedarikçi Avansı", ne: "tedarikçiye 1.000 avans (S93)", oniz: TEDARIKCI, tip: "supplier", kur: c => k.hareket(c, { kind: "out", amount: 1000, date: DUN }) },
  { no: "K09", ad: "Diğer Türü", ne: "tür Diğer, 310 gecikmiş (S-C5C-2)", yeni: 1, i: ["11.09.2026", "310,00", "310,00"], tip: "other", kur: c => k.borc(c, 310, "2026-09-01", "2026-09-11") },
  { no: "K10", ad: "Şüpheli Kısmi", ne: "900'ün 300'ü şüpheli (S7)", oniz: SUPHELI, etiket: [SUPHELI], kur: async c => { await k.borc(c, 300, "2026-08-01", "2026-08-05"); await k.borc(c, 600, "2026-08-10", "2026-09-05"); await k.supheli(c, 300); } },
  { no: "K11", ad: "Şüpheli Tam", ne: "400'ün hepsi şüpheli; sıra Şüpheli → Gecikmiş Yok (2.5)", oniz: SUPHELI, etiket: [SUPHELI], kur: async c => { await k.borc(c, 400, "2026-08-10", "2026-09-05"); await k.supheli(c, 400); } },
  { no: "K12", ad: "Şüpheli Çıkarılmış", ne: "kayıt kapandı, kişi normale döner (2.2, E5)", yeni: 1, i: ["06.09.2026", "430,00", "430,00"], kur: async c => { await k.borc(c, 430, "2026-08-10", "2026-09-06"); const d = await k.supheli(c, 430); await k.supheliEylem(c, d, "release", {}); } },
  { no: "K13", ad: "Şüpheli Tahsil Edilmiş", ne: "300 şüpheli tahsil edildi, 270 kaldı (E5)", yeni: 1, i: ["10.09.2026", "270,00", "270,00"], kur: async c => { await k.borc(c, 300, "2026-08-01", "2026-08-05"); await k.borc(c, 270, "2026-08-10", "2026-09-10"); await k.supheli(c, 300); await k.tahsil(c, 300); } },
  { no: "K14", ad: "Şüpheli Değersiz", ne: "150 değersiz yazıldı, 280 kaldı (E5)", yeni: 1, i: ["12.09.2026", "280,00", "280,00"], kur: async c => { await k.borc(c, 150, "2026-08-01", "2026-08-05"); await k.borc(c, 280, "2026-08-10", "2026-09-12"); const d = await k.supheli(c, 150); await k.supheliEylem(c, d, "write-off", { amount: 150 }); } },
  { no: "K15", ad: "Söz Bugün", ne: "söz günü de girmez (S72)", oniz: SOZ, etiket: [SOZ], kur: c => k.borc(c, 700, "2026-09-01", "2026-09-21", BUGUN_GUN) },
  { no: "K16", ad: "Söz Dün", ne: "söz geçti, girer (S72)", yeni: 1, i: ["22.09.2026", "710,00", "710,00"], kur: c => k.borc(c, 710, "2026-09-01", "2026-09-22", DUN) },
  { no: "K17", ad: "Söz Yarın", ne: "söz sürüyor (S52)", oniz: SOZ, etiket: [SOZ], kur: c => k.borc(c, 720, "2026-09-01", "2026-09-23", YARIN) },
  { no: "K18", ad: "Söz Bütün Borcu Kapsar", ne: "sözlü 300 + sözsüz 200 gecikmiş (S73)", oniz: SOZ, etiket: [SOZ], kur: async c => { await k.borc(c, 300, "2026-09-01", "2026-09-10", "2026-11-10"); await k.borc(c, 200, "2026-09-02", "2026-09-25"); } },
  { no: "K19", ad: "Sözlü Kalem Ödendi", ne: "söz biter, başka 200 gider (SK-56)", yeni: 1, i: ["20.09.2026", "200,00", "200,00"], kur: async c => { await k.borc(c, 300, "2026-09-01", "2026-09-10", "2026-11-10"); await k.borc(c, 200, "2026-09-02", "2026-09-20"); await k.tahsil(c, 300); } },
  { no: "K20", ad: "İki Yönlü Cari", ne: "satış 900 − alış 350: gecikmiş net borcu aşmaz (karar 5)", yeni: 1, i: ["24.09.2026", "550,00", "550,00"],
    kur: async c => { await k.fatura(c, 900, "2026-09-01", "2026-09-24"); await k.fatura(c, 350, "2026-10-01", "", { kind: "purchase", number: "AL-KABUL-1" }); } },
  { no: "K21", ad: "Bize Alacaklı", ne: "500 borç, 650 alacak (2.4)", oniz: YOK, kur: async c => { await k.fatura(c, 500, "2026-09-01", "2026-09-20"); await k.hareket(c, { kind: "credit", amount: 650, date: "2026-10-01" }); } },
  { no: "K22", ad: "Kısmi İade", ne: "900'ün 300'ü iade", yeni: 1, i: ["18.09.2026", "600,00", "600,00"],
    kur: async c => { const f = await k.fatura(c, 900, "2026-09-01", "2026-09-18", { lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }] }); const s = f.lines?.[0]?.id || (await k.get("fatura", `/api/workspace/invoices/${f.id}`)).lines[0].id; await k.kes("iade", { kind: "sale_return", accountId: c.id, originalId: f.id, issueDate: "2026-10-01", lines: [{ originLineId: s, qty: 1 }], payment: {} }); } },
  { no: "K23", ad: "Silinmiş Cari", ne: "bugünkü kural", oniz: "Cari Silinmiş", kur: async c => { const r = await ctx.api.del(`/api/workspace/accounts/${c.id}`); k.kosul(r.status === 200, `cari silinemedi ${r.status}`); } },
  { no: "K24", ad: "Pasif ve Şüpheli", ne: "sıra: Pasif önce (2.5)", oniz: "Pasif Cari", etiket: [SUPHELI], kur: async c => { await k.borc(c, 320, "2026-08-10", "2026-09-05"); await k.supheli(c, 100); await k.duzelt(c, { status: "passive" }); } },
  { no: "K25", ad: "İstemiyor ve Sözlü", ne: "sıra: İstemiyor önce (2.5)", oniz: "WhatsApp Mesajı İstemiyor", etiket: [SOZ], ek: { waOptOut: true }, kur: c => k.borc(c, 330, "2026-09-01", "2026-09-23", YARIN) },
  { no: "K26", ad: "Telefonsuz Tedarikçi", ne: "sıra: numara Tedarikçi'den önce (2.5)", oniz: "Telefon yok", tip: "supplier", ek: { phone: "" }, kur: c => k.hareket(c, { kind: "out", amount: 90, date: DUN }) },
  { no: "K27", ad: "Tedarikçi ve Sözlü", ne: "sıra: Tedarikçi önce (2.5)", oniz: TEDARIKCI, tip: "supplier", kur: c => k.borc(c, 340, "2026-09-01", "2026-09-23", YARIN) },
  { no: "K28", ad: "Şüpheli ve Sözlü", ne: "tek neden Şüpheli, iki etiket (2.5, 3.4)", oniz: SUPHELI, etiket: [SUPHELI, SOZ], kur: async c => { await k.borc(c, 150, "2026-08-01", "2026-08-05"); await k.borc(c, 350, "2026-08-10", "2026-09-05", YARIN); await k.supheli(c, 150); } },
  { no: "K29", ad: "Borçsuz Tedarikçi", ne: "sıra: Tedarikçi, Gecikmiş Yok'tan önce", oniz: TEDARIKCI, tip: "supplier", kur: async () => {} },
  { no: "K30", ad: "Açılış Bakiyesi", ne: "açılış 640, vadesiz (1.1)", yeni: 1, vadesiz: 1, i: ["01.07.2026", "640,00", "640,00"], ek: { openingBalance: "640" }, kur: async () => {} },
  { no: "K31", ad: "Taksitli Değişmez", ne: "DEĞİŞMEZ: 3 × 300, bağsız 300 tahsilat → 600 / 05.09", i: ["05.09.2026", "600,00", "600,00"], kur: async c => { await k.taksitliFatura(c, 900, "2026-07-05", 3, "2026-08-05"); await k.tahsil(c, 300, "2026-08-10"); } },
  { no: "K32", ad: "Vadeli ve Vadesiz", ne: "260 (15.09) + vadesiz 140; vadesiz yüzünden GİRMEDİ", yeni: 1, i: ["15.09.2026", "400,00", "400,00"], kur: async c => { await k.fatura(c, 260, "2026-09-01", "2026-09-15"); await k.fatura(c, 140, "2026-10-20"); } },
  { no: "K33", ad: "Ortak Telefon A", ne: "aynı telefonlu iki cari ayrı ileti (E11)", yeni: 1, i: ["16.09.2026", "370,00", "370,00"], ek: { phone: "05007770077" }, kur: c => k.borc(c, 370, "2026-09-01", "2026-09-16") },
  { no: "K34", ad: "Ortak Telefon B", ne: "aynı telefonlu iki cari ayrı ileti (E11)", yeni: 1, i: ["17.09.2026", "380,00", "380,00"], ek: { phone: "05007770077" }, kur: c => k.borc(c, 380, "2026-09-01", "2026-09-17") },
  { no: "K35", ad: "Vadesi Gelecek", ne: "vade 20.11: gecikmiş yok", oniz: YOK, kur: c => k.fatura(c, 620, "2026-10-01", "2026-11-20") },
];
for (const x of K) {
  try {
    x.c = await k.cari(x.ad, { ...(x.tip ? { type: x.tip } : {}), ...(x.ek || {}) });
    await x.kur(x.c);
  } catch (error) {
    x.hata = error;
  }
}
const iyi = K.filter(x => x.c && !x.hata);
const cler = iyi.map(x => x.c);
const bul = no => { const x = K.find(y => y.no === no); if (x.hata) throw x.hata; return x.c; };
// Para ve cari satırlarının özeti: WhatsApp, denetim izi, oturum ve ayar dışındaki BÜTÜN tablolar.
const paraOzeti = () => {
  const tablolar = ctx.store.all("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").map(t => t.name).filter(n => !/^(wa_|message_|audit|session|settings|meta$)/.test(n));
  return Object.fromEntries(tablolar.map(n => [n, JSON.stringify(ctx.store.all(`SELECT * FROM "${n}"`))]));
};
let on1 = null; let on2 = null; let son = null; let once = null; let sonra = null; let isler = [];
try {
  on1 = await k.onizle(cler);
  // Araya giren Ekstre gönderimi ve hepsi elendiği için açılmayan hatırlatma "ilk hatırlatma gönderimi" SAYILMAZ (3.10b): on2'de satır sürmeli.
  await k.baslatOk(bul("K31"), { kind: "statement", preset: "thisMonth" }); await ctx.drain();
  k.kosul((await k.baslat(bul("K06"))).status === 400, "K06'ya gönderim açılmamalıydı");
  on2 = await k.onizle(cler);
  once = paraOzeti();
  const id = await k.baslatOk(cler);
  await ctx.drain();
  sonra = paraOzeti();
  isler = await k.isler(id);
  son = await k.onizle(cler);
} catch (error) {
  console.log(`(toplu gönderim yarıda kaldı: ${error.message})`);
}

// TANI=1: cari kartının bugünkü sayıları (beklenen DEĞİLDİR; veri kurulumunun doğru olduğunu görmek için).
if (process.env.TANI) for (const x of iyi) if (x.no !== "K23") { const a = await k.kart(x.c); const t = a.totals; console.log(`TANI ${x.no} ${t.overdueDebt} ${t.overdueSince} adet ${t.overdueDebtCount} bakiye ${t.balance} söz ${t.promiseActive} şüpheli ${a.doubtful?.openMinor ?? "-"} eski ${t.overdue} | elle ${x.i ? x.i.join(" ") : x.oniz}`); }

for (const x of K) {
  await hucre(x.no, `${x.ad} — ${x.ne}`, async () => {
    if (x.hata) throw x.hata;
    const j = isler.find(y => y.accountId === x.c.id);
    return {
      b: x.i ? { önizleme: "gider", ileti: [ileti(x.ad, x.i[0], x.i[1], borclu(x.i[2]))] } : { önizleme: x.oniz, ileti: [], iş: ["skipped", x.oniz] },
      g: x.i ? { önizleme: durum(on1, x.c), ileti: k.giden(x.c) } : { önizleme: durum(on1, x.c), ileti: k.giden(x.c), iş: j ? [j.state, j.reason] : null },
    };
  });
}
await hucre("K40", "Önizleme sayıları: gönderilecek ve nedenler (3.12)", async () => {
  const b = {};
  for (const x of iyi) { const n = x.i ? "gider" : x.oniz; b[n] = (b[n] || 0) + 1; }
  const sirali = o => Object.entries(o).sort((p, q) => (p[0] < q[0] ? -1 : 1));
  return { b: sirali(b), g: sirali({ gider: on1.sendable, ...on1.skipped }) };
});
await hucre("K41", "labels: etiketli kişilerde o anki BÜTÜN etiketler, öbürlerinde yok (3.4)", async () => ({
  b: iyi.filter(x => x.etiket).map(x => [x.no, x.etiket]),
  g: iyi.filter(x => (kisi(on1, x.c)?.labels || []).length).map(x => [x.no, kisi(on1, x.c).labels]),
}));
await hucre("K42", "notes.undated: YALNIZ vadesiz kalem yüzünden girenler (K07, K30; K32 değil) (3.10a)", async () => ({ b: iyi.filter(x => x.vadesiz).length, g: on1.notes?.undated }));
await hucre("K43", "notes.added: eski kuralla gitmeyecekler; yalnız önizleme, Ekstre gönderimi ve açılmayan gönderim satırı kaldırmaz (3.10b)", async () => { const n = iyi.filter(x => x.yeni).length; return { b: [n, n], g: [on1.notes?.added, on2.notes?.added] }; });
await hucre("K44", "notes.added ilk hatırlatma başlatıldıktan sonra 0; şirket ayarı yazıldı (3.10b)", async () => ({ b: [0, true], g: [son.notes?.added, Boolean(ctx.store.setting("whatsapp.reminder.scopeSeen", ""))] }));
await hucre("K45", "Her giden ileti: {{4}} / {{3}} = cari kartının Gecikmiş Borç'u / en eski vadesi; giden kişi sayısı elle", async () => {
  const fark = []; let n = 0;
  for (const x of iyi) for (const p of k.giden(x.c)) {
    n += 1;
    const t = (await k.kart(x.c)).totals;
    const v = `${t.overdueSince.slice(8, 10)}.${t.overdueSince.slice(5, 7)}.${t.overdueSince.slice(0, 4)}`;
    const tl = `${new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(t.overdueDebt)} TL`;
    if (p[2] !== v || p[3] !== tl) fark.push([x.no, p[2], p[3], v, tl]);
  }
  return { b: { giden: iyi.filter(x => x.i).length, fark: [] }, g: { giden: n, fark } };
});
await hucre("K46", "DEĞİŞMEZ: gönderimden önce / sonra para, cari, fatura, kart, yevmiye satırları aynı", async () => {
  k.kosul(once && sonra && Object.keys(once).length > 20 && once.account_entries?.length > 100, "tablo özeti");
  return { b: [], g: Object.keys(once).filter(n => once[n] !== sonra[n]) };
});
await hucre("K47", "DEĞİŞMEZ: aynı gün ikinci hatırlatma 'Daha Önce Gönderildi' (taksitli)", async () => ({ b: ["Daha Önce Gönderildi", 400], g: [durum(son, bul("K31")), (await k.baslat(bul("K31"))).status] }));
await hucre("K48", "Aynı gün ikinci hatırlatma, fatura borçlusu da 'Daha Önce Gönderildi' (4.1)", async () => ({ b: ["Daha Önce Gönderildi", 400], g: [durum(son, bul("K01")), (await k.baslat(bul("K01"))).status] }));
await hucre("K49", "DEĞİŞMEZ: Meta şablonu 5 değişken; sıra ad, firma, vade, gecikmiş, bakiye", async () => {
  const istek = ctx.messageRequests().map(r => r.body).find(b => b?.template?.name === HATIRLATMA && b.template.components?.some(c => c.parameters?.[0]?.text === "Taksitli Değişmez"));
  return { b: [[["body", ["Taksitli Değişmez", OFFICE, "05.09.2026", "600,00 TL", "600,00 TL (Borçlu)"]]], "tr"], g: [istek?.template.components.map(c => [c.type, c.parameters.map(p => p.text)]), istek?.template.language.code] };
});
await hucre("K50", "Hepsi etiketliyse ileti 'Yine de Ekle' yolunu söyler (3.12)", async () => {
  const r = await k.baslat([bul("K10"), bul("K15")]);
  return { b: [400, { [SUPHELI]: 1, [SOZ]: 1 }, true], g: [r.status, r.tam?.summary?.skipped, /Yine de Ekle/.test(JSON.stringify(r.tam))] };
});
await hucre("K51", "DEĞİŞMEZ: totals.overdue (eski anlam) aynı: K02 = 600 (yalnız taksit), K01 = 0", async () => ({ b: [600, 0], g: [(await k.kart(bul("K02"))).totals.overdue, (await k.kart(bul("K01"))).totals.overdue] }));
await hucre("K52", "Gecikmiş alanı okunamayan tek kişi: 'Gecikmiş Borç Okunamadı'; öbürü etkilenmez (3.1)", async () => {
  const servis = ctx.server.app.context.accounts;
  k.kosul(typeof servis?.waFacts === "function", "cari servisine ulaşılamadı");
  const a = await k.cari("Okunamayan"); const o = await k.cari("Okunan");
  await k.taksitliFatura(a, 200, "2026-08-01", 1, "2026-09-01"); await k.taksitliFatura(o, 210, "2026-08-01", 1, "2026-09-01");
  const asil = servis.waFacts;
  servis.waFacts = (id, ...r) => { const f = asil(id, ...r); if (id !== a.id) return f; const { overdueDebt, overdueSince, overdueDebtCount, ...t } = f.totals; return { ...f, totals: t }; };
  try { const p = await k.onizle([a, o]); return { b: ["Gecikmiş Borç Okunamadı", "gider"], g: [durum(p, a), durum(p, o)] }; } finally { servis.waFacts = asil; }
});
await hucre("K53", "DEĞİŞMEZ: Ekstre önizlemesi tür, şüpheli ve söze bakmaz; labels / notes yok", async () => {
  const p = await k.onizle([bul("K08"), bul("K10"), bul("K15"), bul("K06")], { kind: "statement", preset: "thisMonth" });
  return { b: ["gider", "gider", "gider", "gider", 0, 0], g: [durum(p, bul("K08")), durum(p, bul("K10")), durum(p, bul("K15")), durum(p, bul("K06")), p.people.filter(x => x.labels?.length).length, (p.notes?.undated || 0) + (p.notes?.added || 0)] };
});
await ctx.close();
bitir(BUGUN_TUTMAZ);
