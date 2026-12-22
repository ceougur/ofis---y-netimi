// 2.5.4 `oh` kabul betiklerinin ortak düzeneği. Program kökü process.env.KOK; sunucu ve sahte Meta o kökün KENDİ yardımcılarından (test/whatsapp-248-ortak.mjs).
// Beklenen sayılar karar metninden ve hücredeki girdiden ELLE (ders 5, 59); gönderilen ileti sahte Meta'nın aldığı istekten okunur.
import path from "node:path";
import { pathToFileURL } from "node:url";

export const KOK = process.env.KOK;
if (!KOK) throw new Error("KOK verilmedi");
export const yukle = yol => import(pathToFileURL(path.join(KOK, yol)).href);
export const { startWa, URLS, OFFICE, PNID, WABA, TOKEN } = await yukle("test/whatsapp-248-ortak.mjs");
export const { ADMIN_PASSWORD } = await yukle("test/helpers.mjs");
export const HATIRLATMA = "destekofis_odeme_hatirlatma";
export const EKSTRE = "destekofis_ekstre";
export const SUPHELI = "Şüpheli Alacağı Var";
export const SOZ = "Ödeme Sözü Var";
export const YOK = "Gecikmiş Borç Yok";
export const TEDARIKCI = "Tedarikçi";
export const BUGUN_GUN = "2026-11-03"; // Salı, 10.00 (Türkiye); bütün hücrelerin "bugün"ü
export const SAAT = { time: `${BUGUN_GUN}T10:00:00+03:00`, fixed: true };
export const DK = 60_000;
export const GUN = 86_400_000;
export const kisalt = (v, n = 260) => String(typeof v === "string" ? v : JSON.stringify(v)).slice(0, n);
/** İletinin beklenen değişkenleri: [ad, firma, vade, tutar, bakiye] — sıra Meta şablonundan. */
export const ileti = (ad, vade, tutar, bakiye) => [ad, OFFICE, vade, `${tutar} TL`, bakiye];
export const borclu = t => `${t} TL (Borçlu)`;

// ---------- Hücre defteri ----------
const satirlar = [];
const esit = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export function yaz(no, ad, beklenen, gorulen) {
  const tuttu = esit(beklenen, gorulen);
  satirlar.push({ no, durum: tuttu ? "TUTTU" : "TUTMADI" });
  console.log(`${no} | ${ad} | beklenen ${kisalt(beklenen, 420)} | görülen ${kisalt(gorulen === undefined ? "(yok)" : gorulen, 420)} | ${tuttu ? "TUTTU" : "TUTMADI"}`);
}
/** fn → { b: beklenen, g: görülen }; hata öbür hücreleri durdurmaz. */
export async function hucre(no, ad, fn) {
  try {
    const { b, g } = await fn();
    yaz(no, ad, b, g);
  } catch (error) {
    satirlar.push({ no, durum: "HATA" });
    console.log(`${no} | ${ad} | beklenen (hesaplanamadı) | görülen (hata) | HATA: ${kisalt(String(error?.message || error).replace(/\s+/g, " "), 400)}`);
  }
}
/** Son satır ve çıkış kodu. bugunTutmaz: bugünkü programda tutmaması beklenen hücre numaraları. */
export function bitir(bugunTutmaz) {
  const say = d => satirlar.filter(s => s.durum === d).length;
  let kod = say("TUTTU") === satirlar.length && satirlar.length > 0 ? 0 : 1;
  if (process.argv.includes("--bugun")) {
    const kirmizi = satirlar.filter(s => s.durum !== "TUTTU").map(s => s.no);
    const fazla = kirmizi.filter(n => !bugunTutmaz.includes(n));
    const eksik = bugunTutmaz.filter(n => !kirmizi.includes(n));
    const hata = satirlar.filter(s => s.durum === "HATA").map(s => s.no);
    if (fazla.length || eksik.length) console.log(`BUGUN_TUTMAZ FARKI: listede olmayıp tutmayan [${fazla.join(", ")}] · listede olup tutan [${eksik.join(", ")}]`);
    else console.log(`BUGUN_TUTMAZ ile birebir (${kirmizi.length} hücre${hata.length ? `; hata ile: ${hata.join(", ")}` : ""})`);
    kod = fazla.length || eksik.length ? 1 : 0;
  }
  console.log(`hücre ${satirlar.length} · tuttu ${say("TUTTU")} · tutmadı ${say("TUTMADI")} · hata ${say("HATA")}`);
  process.exit(kod);
}

// ---------- Veri kurucu (programın kendi API'si) ----------
export const metaHata = (code, message) => ({ status: 400, body: { error: { message, type: "OAuthException", code, error_data: { messaging_product: "whatsapp", details: message }, fbtrace_id: "x" } } });
export function kur(ctx, sorgu = "") {
  const u = yol => (sorgu ? `${yol}${yol.includes("?") ? "&" : "?"}${sorgu}` : yol);
  const coz = r => (r.data && typeof r.data === "object" && "ok" in r.data ? (r.data.ok ? r.data.data : r.data) : r.data);
  const olmali = async (etiket, soz) => {
    const r = await soz;
    if (r.status !== 200) throw new Error(`${etiket}: ${r.status} ${kisalt(r.data, 300)}`);
    return coz(r);
  };
  let sira = 0;
  let belge = 0;
  // Her belge kendi serisinde: geriye tarihli belgeler numara / tarih sırası denetimine takılmasın (veri kurma ayrıntısı; ayar ekranındaki seri alanı).
  const yeniSeri = async () => { belge += 1; const h = String.fromCharCode(65 + Math.floor(belge / 26), 65 + (belge % 26)); await k.put("belge serisi", "/api/workspace/invoices/settings", { series: { paper: `X${h}`, internal: `Y${h}` } }); };
  const kes = async (etiket, g) => { await yeniSeri(); return k.post(etiket, "/api/workspace/invoices", { force: true, cashForce: true, ...g }); };
  // TANI=1: cari kartının o anki Gecikmiş Borç'u yazılır (yalnız veri kurulumunu görmek için; beklenen buradan ALINMAZ).
  const tani = async c => { if (process.env.TANI) { const t = (await k.kart(c)).totals; console.log(`TANI ${c.ad} ${t.overdueDebt} ${t.overdueSince} bakiye ${t.balance}`); } };
  const k = {
    ctx, u, olmali, coz, kes,
    get: (e, yol) => olmali(e, ctx.api.get(u(yol))),
    post: (e, yol, g) => olmali(e, ctx.api.post(u(yol), g)),
    put: (e, yol, g) => olmali(e, ctx.api.put(u(yol), g)),
    ham: async (yol, g) => { const r = await ctx.api.post(u(yol), g); return { status: r.status, d: coz(r), tam: r.data }; },
    /** Uydurma telefon 0500 …; tel = "+90500…" (sahte Meta'nın gördüğü). */
    async cari(ad, ek = {}) {
      sira += 1;
      const no = `0500${String((k.taban || 1000000) + sira)}`;
      const tam = { name: ad, phone: no, type: "customer", registeredOn: "2026-07-01", ...ek };
      const a = await k.post(`cari ${ad}`, "/api/workspace/accounts", tam);
      return { id: a.id, ad, telefon: tam.phone, tel: `+90${String(tam.phone).slice(1)}` };
    },
    /** Vadeli ya da vadesiz (vade boş) açık satış faturası. */
    fatura: (c, tutar, tarih, vade = "", ek = {}) => kes(`fatura ${c.ad}`, { kind: "sale", accountId: c.id, issueDate: tarih, lines: [{ name: "Hizmet", qty: 1, unitPrice: tutar, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", ...(vade ? { dueDate: vade } : {}) }, ...ek }),
    taksitliFatura: (c, tutar, tarih, adet, ilk) => kes(`taksitli fatura ${c.ad}`, { kind: "sale", accountId: c.id, issueDate: tarih, lines: [{ name: "Hizmet", qty: adet, unitPrice: tutar / adet, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: adet, firstDue: ilk } } }),
    hareket: (c, g) => k.post(`hareket ${c.ad} ${g.kind} ${g.amount}`, `/api/workspace/accounts/${c.id}/entries`, { similarOk: true, cashForce: true, note: "Kabul", ...g, amount: String(g.amount), ...(g.kind === "in" || g.kind === "out" ? { method: "cash" } : {}) }),
    borc: (c, tutar, tarih, vade = "", soz = "") => k.hareket(c, { kind: "debt", amount: tutar, date: tarih, ...(vade ? { dueDate: vade } : {}), ...(soz ? { expectedDate: soz } : {}) }),
    tahsil: (c, tutar, tarih = BUGUN_GUN, ek = {}) => k.hareket(c, { kind: "in", amount: tutar, date: tarih, ...ek }),
    supheli: async (c, tutar, tarih = BUGUN_GUN) => (await k.post(`şüpheli ${c.ad}`, `/api/workspace/accounts/${c.id}/doubtful`, { amount: tutar, date: tarih, reason: "enforcement", note: "İcra" })).record.id,
    supheliEylem: (c, did, yol, g) => k.post(`şüpheli ${yol} ${c.ad}`, `/api/workspace/accounts/${c.id}/doubtful/${did}/${yol}`, { date: BUGUN_GUN, ...g }),
    /** Açık borç kaydına söz ver (kaydı düzelterek). */
    async sozVer(c, soz) {
      const kart = await k.kart(c);
      const e = kart.entries.find(x => x.kind === "debt" && !x.source);
      if (!e) throw new Error(`söz verilecek borç kaydı yok: ${c.ad}`);
      return k.put(`söz ${c.ad}`, `/api/workspace/accounts/${c.id}/entries/${e.id}`, { kind: "debt", amount: String(e.amount), date: e.date, note: e.note || "Kabul", dueDate: e.dueDate || "", expectedDate: soz, similarOk: true });
    },
    kart: c => k.get(`cari kartı ${c.ad}`, `/api/workspace/accounts/${c.id}`),
    duzelt: async (c, ek) => { const a = await k.kart(c); return k.put(`cari düzelt ${c.ad}`, `/api/workspace/accounts/${c.id}`, { name: a.name, phone: a.phone, type: a.type, ...ek }); },
    onizle: (cler, ek = {}) => k.post("önizleme", URLS.preview, { kind: "reminder", ids: [].concat(cler).map(c => c.id), ...ek }),
    baslat: (cler, ek = {}) => k.ham(URLS.batches, { kind: "reminder", ids: [].concat(cler).map(c => c.id), ...ek }),
    async baslatOk(cler, ek = {}) { const r = await k.baslat(cler, ek); if (r.status !== 200) throw new Error(`gönderim başlamadı: ${r.status} ${r.d?.summary ? kisalt(r.d.summary.skipped) : kisalt(r.d)}`); return r.d.batch.id; },
    isler: async id => (await k.get("toplu iş", `${URLS.batches}/${id}`)).jobs,
    is: async (id, c) => { await tani(c); return (await k.isler(id)).find(j => j.accountId === c.id); },
    yineDe: (isId, g = { confirm: true }) => k.ham(`/api/workspace/whatsapp/jobs/${isId}/send-anyway`, g),
    yenidenDene: id => k.ham(`${URLS.batches}/${id}/retry-failed`, {}),
    /** Bu kişiye giden iletilerin değişkenleri (sahte Meta'nın aldığı istek). */
    giden: (c, sablon = HATIRLATMA) => ctx.messages().filter(m => m.template === sablon && m.to === c.tel && m.params?.[0] === c.ad).map(m => m.params),
    kosul: (dogru, ne) => { if (!dogru) throw new Error(`ön koşul kurulamadı: ${ne}`); },
  };
  return k;
}
export const kisi = (onizleme, c) => (onizleme.people || []).find(p => p.id === c.id);
/** Kişinin önizleme durumu: neden ya da "gider". */
export const durum = (onizleme, c) => { const p = kisi(onizleme, c); return p ? p.skip || "gider" : "(listede yok)"; };
export const atlandi = j => (j ? [j.state, j.reason] : null);
