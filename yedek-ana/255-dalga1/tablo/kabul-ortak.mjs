// `tablo` kabul betiklerinin ortak düzeneği: hücre yazımı (--bugun), rapor okuma, TEK senaryo ("Örnek Ticaret 2", kendi sayıları). Program kökü yalnız process.env.KOK.
import path from "node:path";
import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
if (!process.env.KOK) throw new Error("KOK (program kökü) verilmedi");
export const KOK = path.resolve(process.env.KOK);
export const imp = rel => import(pathToFileURL(path.join(KOK, rel)).href);
const banka = await imp("test/banka-210-ortak.mjs");
export const { apiOf, boot, xlsxSheets, pdfText } = banka;
export const { ADMIN_PASSWORD, createUser, installPageClock } = await imp("test/helpers.mjs");
export const { lockAndWait } = await imp("test/fixtures/donma-bekle.mjs");
export const W = "/api/workspace";
export const must = async (ad, istek) => {
  const r = await istek;
  if (r.status !== 200) throw new Error(`${ad}: ${r.status} ${r.code || ""} ${r.error || JSON.stringify(r.data).slice(0, 300)}`);
  return r.data;
};
export const kurus = v => Math.round((Number(v) || 0) * 100);
/** "1.234,50 TL" / "-17,50 TL" / "₺1.234,50" / 1234.5 (Excel) → kuruş; boş hücre null. */
export const tutar = v => {
  if (v === "" || v === null || v === undefined) return null;
  if (typeof v === "number") return kurus(v);
  const eksi = /^\s*[-−(]/.test(v);
  const n = kurus(String(v).replace(/[^\d,]/g, "").replace(",", "."));
  return eksi ? -n : n;
};
/** Kuruş → "1.234,50" (beklenen / görülen yazımı). */
export const tl = m => (m === null || m === undefined ? "boş" : `${m < 0 ? "-" : ""}${Math.floor(Math.abs(m) / 100).toString().replace(/\B(?=(\d{3})+$)/g, ".")}${Math.abs(m) % 100 ? `,${String(Math.abs(m) % 100).padStart(2, "0")}` : ""}`);

export function defter(BUGUN_TUTMAZ) {
  const sonuc = new Map();
  const tek = v => String(typeof v === "string" ? v : JSON.stringify(v)).replace(/\s+/g, " ").replaceAll("|", "/").trim();
  const kes = v => (v.length > 900 ? `${v.slice(0, 900)}…` : v);
  return {
    /** beklenen: tam eşit olacak değer; kural verilirse beklenen yalnız açıklamadır. */
    async hucre(no, ad, beklenen, is, kural = null) {
      if (sonuc.has(no)) throw new Error(`hücre iki kez: ${no}`);
      try {
        const g = await is();
        const tuttu = kural ? Boolean(kural(g)) : tek(g) === tek(beklenen);
        sonuc.set(no, tuttu ? "tuttu" : "tutmadı");
        console.log(`${no} | ${ad} | beklenen ${kes(tek(beklenen))} | görülen ${kes(tek(g ?? "yok"))} | ${tuttu ? "TUTTU" : "TUTMADI"}`);
      } catch (e) {
        sonuc.set(no, "hata");
        console.log(`${no} | ${ad} | beklenen ${kes(tek(beklenen))} | HATA: ${tek(e?.message || e).slice(0, 300)} | TUTMADI`);
      }
    },
    /** Kurulum düşerse tek 'KURULUM' satırı; sonraki bölümler koşar. */
    async bolum(ad, fn) {
      try { await fn(); } catch (e) {
        sonuc.set(`KURULUM-${ad}`, "hata");
        console.log(`KURULUM-${ad} | kurulum | beklenen tamam | HATA: ${tek(e?.stack || e).slice(0, 500)} | TUTMADI`);
      }
    },
    bitir() {
      const say = t => [...sonuc.values()].filter(v => v === t).length;
      let k = say("tuttu") === sonuc.size && sonuc.size ? 0 : 1;
      if (process.argv.includes("--bugun")) {
        const kirmizi = [...sonuc].filter(([, v]) => v !== "tuttu").map(([no]) => no);
        const fazla = kirmizi.filter(no => !BUGUN_TUTMAZ.includes(no)), eksik = BUGUN_TUTMAZ.filter(no => !kirmizi.includes(no));
        k = fazla.length || eksik.length ? 1 : 0;
        console.log(k ? `--bugun FARKLI: beklenmeyen kırmızı [${fazla}] · listede ama yeşil [${eksik}]` : `--bugun: listeyle birebir (${kirmizi.length} kırmızı)`);
      }
      console.log(`hücre ${sonuc.size} · tuttu ${say("tuttu")} · tutmadı ${say("tutmadı")} · hata ${say("hata")}`);
      return k;
    },
  };
}

// ---------- Okuma ----------
export const sorgu = o => new URLSearchParams(Object.entries(o).filter(([, v]) => v !== "" && v !== undefined)).toString();
export const rapor = (api, id, o = {}) => must(id, api.get(`${W}/report-center/${id}?${sorgu(o)}`));
/** Mali tablo satırları: [{ hesap, kalem, onceki, cari, tur }] — sütunlar başlık adıyla bulunur. */
export function satirlar(r) {
  const s = ad => { const i = r.headers.indexOf(ad); if (i < 0) throw new Error(`sütun yok: ${ad} (${r.headers.join(" · ")})`); return i; };
  const [h, k, o, c] = ["Hesap", "Kalem", "Önceki Dönem", "Cari Dönem"].map(s);
  return r.rows.map((row, i) => ({ hesap: row[h], kalem: String(row[k]).trim(), onceki: tutar(row[o]), cari: tutar(row[c]), tur: r.rowMarks?.[i] || "", link: r.rowLinks?.[i] ?? null, i }));
}
/** Adı verilen kalem / ara / grup satırının iki tutarı: "cari ‖ önceki". Aynı adlı hesap satırı sayılmaz (tur süzülür). */
export const kalemOku = (rows, adlar) => adlar.map(ad => { const r = rows.find(x => x.kalem === ad && (x.tur === "kalem" || x.tur === "ara")); return `${ad}=${r ? `${tl(r.cari)}/${tl(r.onceki)}` : "YOK"}`; }).join(" · ");
/** hesap ve alt satırları: "600:8.700/3.000". */
export const hesapOku = (rows, tur = "hesap") => rows.filter(x => x.tur === tur).map(x => `${x.hesap || "·"}:${tl(x.cari)}/${tl(x.onceki)}`).join(" ");
export const footOku = r => (r.footers || []).map(f => { const i = r.headers.indexOf("Cari Dönem"), o = r.headers.indexOf("Önceki Dönem"); return `${f.filter((c, n) => n !== i && n !== o && c !== "").join(" ")}=${tl(tutar(f[i]))}/${tl(tutar(f[o]))}`; }).join(" · ");
export const ozet = (r, ad) => (r.summary.find(([a]) => a === ad) || [])[1];
/** Mizan (Rapor Merkezi): "hesap → [devir, borç, alacak, işaretli bakiye]" kuruş. */
export async function mizan(api, from, to) {
  const r = await rapor(api, "hesap-mizani", { from, to });
  return new Map(r.rows.map(x => [x[0], [tutar(x[2]), tutar(x[3]), tutar(x[4]), (x[6] === "Alacak" ? -1 : 1) * tutar(x[5])]]));
}
export const mizanBakiye = async (api, from, to) => [...(await mizan(api, from, to))].filter(([, v]) => v[3]).map(([k, v]) => `${k}:${tl(v[3])}`).join(" ");

/**
 * SENARYO (KDV %20; hepsi programın kendi API'si; sahte saat 31.12.2026). Her tutar başka → yanlış yol başka sayı verir.
 *   10.11.2025 Deniz Yapı'ya hizmet 3.000 + 600                          120 3.600 / 600 3.000 / 391 600
 *   01.01.2026 Kasa açılışı 15.000 · 02.01 Ürün P açılış stoku 10 × 50 = 500   (karşısı 519)
 *   12.02 alış 90 × 100, iskonto %5 → 8.550 + 1.710 = 10.260 (Toptan Gıda)      153 / 191 / 320      birim maliyet (500 + 8.550) / 100 = 90,50
 *   05.03 satış 40 × 200, iskonto %10 → 7.200 + 1.440 = 8.640 (Deniz Yapı)      600 net matrah (kural kitabı §1 M)
 *   20.03 bu satıştan 5 iade: 5 × 180 = 900 + 180 = 1.080                       610 / 191 / 120       kalan stok 10 + 90 − 40 + 5 = 65 → 65 × 90,50 = 5.882,50
 *   10.04 kira faturası 2.000 + 400 (Yılmaz Emlak)                              770 / 191 / 320
 *   15.04 Deniz Yapı'dan çek 4.000 (20.05'te bankaya tahsil) · 20.05 ikinci çek 1.500 (portföyde kalır)
 *   30.04 Kasa'dan maaş 2.500 (Diğer Gider → 770.90) · 02.05 Kasa → Banka 6.000 · 15.05 faiz 350 (bankadan)
 *   01.06 demirbaş 5.000 + 1.000 (Yılmaz Emlak)                                 255 / 191 / 320
 *   10.07 Çınar Ticaret'e hizmet 1.500 + 300 = 1.800
 *   10.08 Selin Ak (1) taksit kartı, Yeni Borç 1.200 (3 × 400; KG-2: 600.90, KDV ayrılmaz) · 10.09 bir taksit 400 nakit
 *   01.10 Çınar'ın 1.800'ü şüpheliye, 1.000 karşılık                             128 / 120 · 654 / 129
 *   05.11 AYNI ADLI Selin Ak (2)'den 250 nakit avans (borcu yok → 340)
 *   15.11 Toptan Gıda'ya havale 2.900
 *   KDV mahsupları 2025-11, 2026-02, 03, 04, 06, 07: 360 600 | 190: 1.710 → 1.710 + 180 − 1.440 = 450 → 850 → 1.850 → 1.550
 */
export async function senaryo(api, { defterTuru = "balance" } = {}) {
  const post = (ad, url, b) => must(ad, api.post(`${W}/${url}`, b));
  const cari = async (name, type, ek = {}) => (await post(name, "accounts", { name, type, phone: "0500 111 22 33", force: true, ...ek })).id;
  const id = {};
  if (defterTuru) await must("defter türü", api.put(`${W}/invoices/settings`, { bookType: defterTuru }));
  id.deniz = await cari("Deniz Yapı", "customer"); id.cinar = await cari("Çınar Ticaret", "customer");
  id.selin1 = await cari("Selin Ak", "customer"); id.selin2 = await cari("Selin Ak", "customer");
  id.toptan = await cari("Toptan Gıda", "supplier"); id.emlak = await cari("Yılmaz Emlak", "supplier");
  const fat = (ad, b) => post(ad, "invoices", { force: true, cashForce: true, ...b, payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: b.issueDate } });
  const L = (unitPrice, qty = 1, x = {}) => ({ name: "Hizmet", qty, unitPrice, discountRate: 0, vatRate: 20, ...x });
  id.fat = fat;
  await fat("2025 hizmet", { kind: "sale", accountId: id.deniz, issueDate: "2025-11-10", lines: [L(3000)] });
  await post("kasa açılışı", "cash/opening", { amount: "15000", date: "2026-01-01" });
  id.urun = (await post("ürün", "stock", { name: "Ürün P", unit: "Adet", unitPrice: "50", openingQty: "10", openingDate: "2026-01-02" })).id;
  await fat("alış", { kind: "purchase", number: "AL-1", accountId: id.toptan, issueDate: "2026-02-12", lines: [L(100, 90, { itemId: id.urun, name: "", discountRate: 5 })] });
  id.satis = (await fat("satış", { kind: "sale", accountId: id.deniz, issueDate: "2026-03-05", lines: [L(200, 40, { itemId: id.urun, name: "", discountRate: 10 })] })).id;
  const kart = await must("fatura oku", api.get(`${W}/invoices/${id.satis}`));
  await fat("iade", { kind: "sale_return", accountId: id.deniz, originalId: id.satis, issueDate: "2026-03-20", lines: [{ originLineId: kart.lines[0].id, qty: 5 }] });
  await fat("kira", { kind: "purchase", number: "KR-1", accountId: id.emlak, scenario: "expense_purchase", issueDate: "2026-04-10", lines: [L(2000, 1, { name: "Kira", expenseCode: "rent" })] });
  const cek = (serialNo, amount, issueDate) => post(serialNo, "cheques", { direction: "in", instrument: "cheque", serialNo, bank: "Örnek Bank", accountId: id.deniz, amount: String(amount), issueDate, dueDate: "2026-12-30" });
  id.cek1 = (await cek("CK-1", 4000, "2026-04-15")).id;
  id.maas = (await post("maaş", "cash", { kind: "out", amount: "2500", description: "Maaş", date: "2026-04-30" })).id;
  const b = await post("banka", "bank/accounts", { kind: "demand", bankName: "Örnek Bank", name: "Ana Hesap", currency: "TRY", opening: { amount: "0", date: "2026-01-01", confirmed: true } });
  id.banka = b.account?.id || b.id;
  await post("kasadan bankaya", "cash/transfer", { direction: "to-bank", amount: "6000", date: "2026-05-02", bankAccountId: id.banka });
  await post("faiz", "bank/vouchers", { type: "interest_out", accountId: id.banka, amount: "350", taxAmount: "0", date: "2026-05-15", description: "Kredi faizi" });
  await post("çek tahsil", `cheques/${id.cek1}/actions`, { action: "collect", date: "2026-05-20", method: "bank", bankAccountId: id.banka });
  id.cek2 = (await cek("CK-2", 1500, "2026-05-20")).id;
  await fat("demirbaş", { kind: "purchase", number: "DM-1", accountId: id.emlak, scenario: "expense_purchase", issueDate: "2026-06-01", lines: [L(5000, 1, { name: "Bilgisayar", expenseCode: "asset" })] });
  id.cinarFat = (await fat("Çınar hizmet", { kind: "sale", accountId: id.cinar, issueDate: "2026-07-10", lines: [L(1500)] })).id;
  const k = await post("taksit kartı", "plans", { name: "Selin Ak Kartı", registeredOn: "2026-08-10", total: "1200", accountId: id.selin1, mode: "auto", count: "3", firstDue: "2026-09-10", coversBalance: false });
  id.kart = k.id ?? k.plan.id;
  await post("taksit", `plans/${id.kart}/entries`, { kind: "in", amount: "400", method: "cash", date: "2026-09-10", similarOk: true });
  const s = await post("şüpheli", `accounts/${id.cinar}/doubtful`, { date: "2026-10-01", reason: "lawsuit", amount: "1800" });
  const sid = s.record?.id || s.id || (await must("şüpheli oku", api.get(`${W}/accounts/${id.cinar}/doubtful`))).records[0].id;
  await post("karşılık", `accounts/${id.cinar}/doubtful/${sid}/provision`, { date: "2026-10-01", amount: "1000" });
  await post("avans", `accounts/${id.selin2}/entries`, { kind: "in", amount: "250", date: "2026-11-05", note: "Avans", method: "cash", similarOk: true });
  await post("havale", `accounts/${id.toptan}/entries`, { kind: "out", amount: "2900", date: "2026-11-15", note: "Ödeme", method: "bank", bankAccountId: id.banka, similarOk: true });
  for (const month of ["2025-11", "2026-02", "2026-03", "2026-04", "2026-06", "2026-07"]) await post(`mahsup ${month}`, "tax/vat-offset", { month });
  return id;
}
export const SAAT = { time: "2026-12-31T12:00:00+03:00", fixed: true };
export const OCAK = "2027-01-05T10:00:00+03:00";
/** Şirketi 2026 için devreder (programın kendi devri, takaslı), saat 05.01.2027; sunucu aynı klasörlerle yeniden açılır. Dönüş: yeni { server, api, app }. */
export async function devret(ctx, once = null) {
  const { takas, restart } = await imp("test/fixtures/devir-d4b2-ortak.mjs");
  ctx.server.clock.set(OCAK);
  const { job } = await takas(ctx.api);
  if (job.state !== "done") throw new Error(`devir bitmedi: ${JSON.stringify(job).slice(0, 600)}`);
  return restart(ctx, { now: { time: OCAK, fixed: true }, whileClosed: once });
}
/** Devredilmiş şirketin arşiv dosyaları (veri klasöründe adında yıl geçen .sqlite). */
export async function arsivDosyalari(dataDir) {
  const { readdirSync } = await import("node:fs");
  return readdirSync(dataDir, { recursive: true }).map(String).filter(ad => /2026/.test(ad) && /\.(sqlite|db)$/.test(ad));
}
/** Silinen kaydı Silinenler'den geri yükler (kaynak kimliği içinde geçen en yeni satır). */
export async function geriYukle(api, kimlik) {
  const cop = await must("silinenler", api.get("/api/admin/trash"));
  const liste = Array.isArray(cop) ? cop : cop.items || cop.rows || cop.trash || Object.values(cop).find(Array.isArray) || [];
  const s = liste.find(x => JSON.stringify(x).includes(kimlik));
  if (!s) throw new Error(`Silinenler'de yok: ${kimlik} (${liste.length} satır)`);
  return must("geri yükle", api.post("/api/admin/trash/restore", { id: s.id, ids: [s.id] }));
}
