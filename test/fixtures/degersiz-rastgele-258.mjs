// 2.5.8 iş 8 / ET-65 / iş 6 — Değersiz Alacak ağırlıklı, tohumlu rastgele dizi: fatura, taksitli fatura, Borç Yaz, şüpheli, Değersiz yaz / sil / geri yükle, Şüpheliden Çıkar, tahsilat (bağsız, faturaya
// bağlı, karttan, çek), stoktan iade, faturadan iade, belge iptali, hareket silme. Yalnız programın kendi API'si. İki bağımsız ölçü:
//   ikiz  — geri alınan işlem (yaz + sil, sil + geri yükle, iade + iptal, tahsilat + sil) ikiz caride hiç yoktur; kalanlar, Gecikmiş ve bakiye aynı çıkmalı;
//   model — aşağıdaki kısa kuyruk (belge: S2 sırası, karar (1), karar (2), S-258-50) her faturanın ve taksitin kalanını kendi hesaplar.
// Geri alınan işlem dururken yazılan Değersiz satırı düştüğü borcu O ANKİ hâliyle saklar (S-258-11 / S-258-50); öyle diziler ikizde ayrı sayılır (pencerede).
import { rng } from "../mutabakat/motor.mjs";
import { degersiz } from "./degersiz-kdv-255-ortak.mjs";
import { dosyaAc } from "./fatura-255-ortak.mjs";

const ILK = [2026, 8, 1];
const gun = n => new Date(Date.UTC(...ILK) + n * 86_400_000).toISOString().slice(0, 10);
const TERS = { yaz: "yazsil", yazsil: "yazgeri", iade: "iadeiptal", in: "insil" };

function diziUret(R, { boy, degersizsiz }) {
  const pick = liste => liste[R.int(0, liste.length - 1)];
  const adim = [];
  let k = 1;
  const ekle = x => { adim.push({ no: adim.length, k: (k += R.int(0, 2)), ...x }); return adim.at(-1); };
  for (let i = pick([2, 2, 3, 3, 4]); i > 0; i--) ekle({ a: pick(["fatura", "fatura", "fatura", "fatura", "taksitli", "borc"]), t: R.int(4, 40) * 30, v: R.int(5, 120) });
  const borclar = adim.slice();
  const acik = [];
  const sec = ["supheli", "supheli", "supheli", "yaz", "yaz", "yaz", "yaz", "cikar", "in", "bagli", "bagli", "karttan", "cek", "stokiade", "iade", "fatura", "iptal"].filter(a => !degersizsiz || a !== "yaz");
  // Ofisteki sıra: vadesi eski borçtan başlayarak ayrı ayrı şüpheliye alınır (sonraki kayıt sonraki borçta kalır), sonra biri değersiz yazılır, öbürü çıkarılır.
  for (const b of borclar.slice().sort((x, y) => x.v - y.v).slice(0, pick([1, 2, 2, 3]))) ekle({ a: "supheli", h: b.no, oran: 1 });
  while (adim.length < boy || acik.length) {
    if (acik.length && (adim.length >= boy || R.chance(0.45))) {
      const x = acik.splice(R.int(0, acik.length - 1), 1)[0];
      ekle({ a: TERS[x.a], h: x.a === "yazsil" ? x.h : x.no, cift: true });
      continue;
    }
    if (adim.length < boy && R.chance(0.3)) {
      const tur = pick(degersizsiz ? ["iade", "in"] : ["yaz", "yaz", "iade", "in"]);
      if (tur === "yaz" && R.chance(0.5)) { // kalıcı satır: silinir, geri gelir
        const w = ekle({ a: "yaz", r: R.int(0, 9), oran: pick([1, 1, 0.5]) });
        acik.push(ekle({ a: "yazsil", h: w.no, cift: true }));
      } else acik.push(ekle({ a: tur, r: R.int(0, 9), t: R.int(1, 30) * 10, h: tur === "iade" ? pick(borclar).no : undefined, oran: pick([1, 0.5]), cift: true }));
      continue;
    }
    const a = pick(sec);
    const x = ekle({ a, t: a === "fatura" ? R.int(4, 30) * 30 : R.int(1, 40) * 10, v: k + R.int(5, 90), r: R.int(0, 9), h: pick(borclar).no, oran: pick([1, 1, 0.5]) });
    if (a === "fatura") borclar.push(x);
  }
  return adim;
}
export const yaz = x => `${x.no}@${x.k}:${x.cift ? "*" : ""}${x.a}${x.t ? ` ${x.t}` : ""}${x.v ? ` v${x.v}` : ""}${x.h !== undefined ? ` ←${x.h}` : ""}`;

/** Model: borçlar doğduğu gün bekleyen avansı yer; bağ hedefini zamandan bağımsız önce kapatır; Değersiz satırı önce düştüğü borçları, artanı (ve bağsız ödeme) vadesi en önce gelen açık borcu kapatır. */
export function modelKalan(o) {
  const borc = [];
  const odeme = [];
  for (const x of o.olan) {
    if (x.tur === "borc") borc.push(...x.parca.map(([key, t, v], i) => ({ key, ev: x.ev, left: t, v, k: x.k, no: x.no, i, dogdu: false })));
    else odeme.push({ ...x, left: x.t });
  }
  const s2 = (a, b) => a.v - b.v || a.k - b.k || a.no - b.no || a.i - b.i;
  const kapat = (p, liste) => { for (const b of liste) { const n = Math.min(p.left, b.left); p.left -= n; b.left -= n; } };
  for (const p of odeme) if (p.bag) kapat(p, borc.filter(b => b.ev === p.bag).sort(s2));
  const gunler = [...new Set([...borc, ...odeme].map(x => x.k))].sort((a, b) => a - b);
  for (const k of gunler) {
    for (const b of borc.filter(x => x.k === k).sort(s2)) { b.dogdu = true; for (const p of odeme) if (p.girdi) kapat(p, [b]); }
    for (const p of odeme.filter(x => x.k === k).sort((a, b) => a.no - b.no)) {
      p.girdi = true;
      const acik = borc.filter(b => b.dogdu).sort(s2);
      for (const [no, i, minor] of p.dokum || []) { const pay = { left: Math.min(minor, p.left) }; const once = pay.left; kapat(pay, [...acik.filter(b => b.no === no && b.i === i), ...acik.filter(b => b.no === no)]); p.left -= once - pay.left; }
      kapat(p, acik);
    }
  }
  return { kalan: Object.fromEntries(borc.map(b => [b.key, b.left])), borc };
}

/** İş 6'nın kuralı (S-258-27 = A) modelden: yeni: işlemden sonraki olaylar. Faturanın kalanı (iadeler, işlem açığı düşürdüyse tahsilat da düşülmüş) ondan değersiz yazılanın altına iniyorsa ret. */
export function retBeklenir(o, no, yeni) {
  const yazilan = o.olan.reduce((t, x) => t + (x.dokum || []).reduce((n, [b, , minor]) => n + (b === no ? minor : 0), 0), 0);
  const f = o.olan.find(x => x.no === no && x.tur === "borc");
  const oku = olan => {
    const borc = olan.find(x => x === f);
    if (!borc) return [0, 0];
    const tutar = borc.parca.reduce((t, [, n]) => t + n, 0) - olan.reduce((t, x) => t + (x.iade && x.bag === f.ev ? x.t : 0), 0);
    const { borc: kalemler } = modelKalan({ olan: olan.filter(x => !x.dokum) });
    return [tutar, kalemler.reduce((t, b) => t + (b.no === no ? b.left : 0), 0)];
  };
  const [[tutar0, acik0], [tutar1, acik1]] = [oku(o.olan), oku(yeni)];
  return yazilan > 0 && tutar1 < tutar0 && yazilan > (acik1 < acik0 ? Math.min(tutar1, acik1) : tutar1);
}

/** dokumler: başka ağaçta okunmuş saklı dökümler ("müşteri-adım" → döküm; eski kodun modele karşı ölçümü için). Dönüş: sayılar + okunur farklar. */
export async function degersizRastgele({ tohum, adet, boy = 14, degersizsiz = false, dokumler = null }) {
  const D = degersiz(await dosyaAc(gun(0)));
  const R = rng(tohum);
  const sonuc = { adim: 0, kabul: 0, ret: {}, ikiz: 0, pencerede: 0, retFarkli: 0, ikizFark: [], pencereFark: [], model: 0, modelDisi: 0, dokumEtkili: 0, kural: 0, kuralRet: 0, kuralFark: [], modelFark: [], dokumler: {} };
  try {
    D.tik();
    const urun = (await D.yaz("ürün", "stock", { name: "Mal", unit: "Adet", unitPrice: "10", openingQty: "100000", openingCash: false, openingDate: gun(0) })).id;
    const cariler = [];
    for (let n = 0; n < adet; n++) {
      const adim = diziUret(R, { boy, degersizsiz });
      // Geri alınan işlem dururken Değersiz yazılıyor mu: çiftin açıldığı adımla kapandığı adım arası.
      const pencere = adim.some(x => x.cift && ["yazsil", "yazgeri", "iadeiptal", "insil"].includes(x.a) && adim.some(y => y.a === "yaz" && y.no < x.no && y.no > (x.a === "yazgeri" ? adim.find(z => z.a === "yazsil" && z.h === x.h).no : x.h)));
      const ciftli = adim.some(x => x.cift);
      for (const kim of ciftli ? ["A", "B"] : ["A"]) cariler.push({ n, kim, pencere, ciftli, adim: kim === "A" ? adim : adim.filter(x => !x.cift), C: await D.cari(`R${n} ${kim}`), id: {}, kayit: [], ret: [], olan: [], disi: "" });
    }
    const K = n => Math.round(n * 100);
    const satir = (t, ek = {}) => ({ name: "Hizmet", qty: t / 10, unitPrice: 10, discountRate: 0, vatRate: 0, ...ek });
    const yap = async (o, x) => {
      const date = gun(x.k);
      const dene = async (url, body, yol) => {
        const r = await D.dene(url, body, yol);
        sonuc.adim += 1;
        if (r.status === 200) { sonuc.kabul += 1; return r.data; }
        const ad = `${x.a} ${r.status} ${r.code}`;
        sonuc.ret[ad] = (sonuc.ret[ad] || 0) + 1;
        o.sonKod = r.code;
        o.ret.push(`${x.cift ? "çift " : ""}${ad}`);
        return null;
      };
      // Faturayı küçülten işlemin kabulü / reddi kurala uyuyor mu (bakiyeyi eksiye götüren işlem ayrı kuralın işidir: bakılmaz).
      const kural = (no, yeni, r, code) => {
        if (o.disi || !(r || code === "doubtful-writeoff-invoice")) return;
        const beklenen = retBeklenir(o, no, yeni);
        sonuc.kural += 1;
        if (!r) sonuc.kuralRet += 1;
        if (beklenen === Boolean(r)) sonuc.kuralFark.push(`#${o.n}${o.kim} ${x.no}:${x.a} ${r ? "kabul edildi" : "durdu"} · ${o.adim.map(yaz).join(" · ")}`);
      };
      const ekle = kayit => o.olan.push({ no: x.no, k: x.k, ...kayit });
      const cikar = no => { o.olan = o.olan.filter(y => y.no !== no); };
      const para = async (ek = {}, bag = "") => { const r = await dene(`accounts/${o.C}/entries`, { kind: "in", amount: String(x.t), date, note: "x", method: "cash", similarOk: true, cashForce: true, ...ek }); if (r) { o.id[x.no] = r.entryId; ekle({ tur: "odeme", t: K(x.t), bag }); } };
      const fatura = async ek => {
        const r = await dene("invoices", { kind: "sale", accountId: o.C, issueDate: date, lines: [satir(x.t)], payment: { cash: [], cheques: [], endorse: [], ...ek }, force: true, cashForce: true });
        if (!r) return;
        const f = await D.oku(`invoices/${r.id}`);
        o.id[x.no] = { id: r.id, satir: f.lines[0].id, plan: f.planId || "", t: x.t };
        const taksit = f.planId ? (await D.oku(`plans/${f.planId}`)).items.map(i => [`plan:${f.planId}:${i.id}`, K(i.amount), i.dueDate]) : [[`inv:${r.id}`, K(x.t), gun(x.v)]];
        ekle({ tur: "borc", ev: r.id, parca: taksit.map(([key, t, v]) => [key, t, Date.parse(v) / 86_400_000]) });
      };
      const dusum = url => `accounts/${o.C}/doubtful/${url}`;
      const aktif = o.kayit.filter(r => r.acik && r.kalan > 0);
      const islem = {
        fatura: () => fatura({ rest: "open", dueDate: gun(x.v) }),
        taksitli: () => fatura({ rest: "installments", installments: { count: 3, firstDue: gun(x.v), everyMonths: 1 } }),
        borc: async () => { const r = await dene(`accounts/${o.C}/entries`, { kind: "debt", amount: String(x.t), date, dueDate: gun(x.v), note: "borç", similarOk: true }); if (r) { o.id[x.no] = { borc: r.entryId, t: x.t }; ekle({ tur: "borc", ev: `line:${r.entryId}`, parca: [[`line:${r.entryId}`, K(x.t), Date.parse(gun(x.v)) / 86_400_000]] }); } },
        supheli: async () => { const t = Math.max(10, Math.floor(((o.id[x.h]?.t || x.t) * x.oran) / 10) * 10); const r = await dene(`accounts/${o.C}/doubtful`, { amount: String(t), date, reason: "other" }); if (r) o.kayit.push({ id: r.record.id, kalan: t, acik: true }); },
        yaz: async () => {
          const r = aktif[x.r % Math.max(1, aktif.length)];
          if (!r) return;
          const { limitMinor } = await D.form(o.C, r.id, date);
          if (limitMinor < 1000) return;
          const t = Math.max(10, Math.floor((Math.min(r.kalan, limitMinor / 100) * x.oran) / 10) * 10);
          if (!await dene(dusum(`${r.id}/write-off`), { amount: String(t), date })) return;
          const row = D.satirlar("SELECT * FROM account_entries WHERE source = 'doubtful' AND source_id = ? ORDER BY rowid", r.id).at(-1);
          const ad = `${o.n}${o.kim}-${x.no}`;
          // Döküm adım numarasıyla saklanır (belge kimlikleri her koşuda başkadır): [borcun adımı, kaçıncı taksit, kuruş].
          sonuc.dokumler[ad] = dokumler ? dokumler[ad] : JSON.parse(row.debt_detail || "[]").map(d => { const b = o.olan.find(y => y.tur === "borc" && y.parca.some(([key]) => key === d.key)); return [b.no, b.parca.findIndex(([key]) => key === d.key), d.minor]; });
          r.kalan -= t;
          o.id[x.no] = { satir: row.id, r, t, olan: { tur: "odeme", t: K(t), dokum: sonuc.dokumler[ad] || [] } };
          ekle(o.id[x.no].olan);
        },
        yazsil: async () => { const w = o.id[x.h]; if (w && await dene(dusum(`${w.r.id}/write-offs/${w.satir}`), undefined, "del")) { w.r.kalan += w.t; w.silindi = true; cikar(x.h); } },
        yazgeri: async () => {
          const w = o.id[x.h];
          if (!w?.silindi) return;
          const cop = D.w("").replace("/workspace/", "/admin/trash");
          const item = (await D.ok("Silinenler", D.api.get(cop))).find(row => row.kind === "doubtful-writeoff" && (row.ref === w.satir || row.id.includes(w.satir)));
          D.tik();
          const r = await D.api.post(`${cop}/restore`, { id: item.id });
          sonuc.adim += 1;
          if (r.status !== 200) { o.ret.push(`çift yazgeri ${r.status}`); sonuc.ret[`yazgeri ${r.status}`] = (sonuc.ret[`yazgeri ${r.status}`] || 0) + 1; return; }
          sonuc.kabul += 1;
          w.r.kalan -= w.t;
          o.olan.push({ no: x.h, k: o.adim.find(y => y.no === x.h).k, ...w.olan });
        },
        cikar: async () => { const r = aktif[x.r % Math.max(1, aktif.length)]; if (r && await dene(dusum(`${r.id}/release`), { date })) r.acik = false; },
        in: () => para(),
        insil: async () => { if (o.id[x.h] && await dene(`accounts/${o.C}/entries/${o.id[x.h]}?cashForce=1`, undefined, "del")) cikar(x.h); },
        bagli: () => (o.id[x.h]?.id && !o.id[x.h].plan ? para({ invoiceId: o.id[x.h].id }, o.id[x.h].id) : null),
        karttan: async () => { const f = Object.values(o.id).find(y => y?.plan); if (f && await dene(`plans/${f.plan}/entries`, { kind: "in", amount: String(x.t), method: "cash", date, similarOk: true, cashForce: true })) ekle({ tur: "odeme", t: K(x.t), bag: f.id }); },
        cek: async () => { if (await dene("cheques", { direction: "in", instrument: "cheque", accountId: o.C, amount: String(x.t), issueDate: date, dueDate: gun(x.k + 60), serialNo: `${o.n}${o.kim}${x.no}`, bank: "Z" })) ekle({ tur: "odeme", t: K(x.t) }); },
        stokiade: async () => { if (await dene(`stock/${urun}/moves`, { kind: "in", reason: "return", qty: String(x.t / 10), unitPrice: "10", pay: "account", accountId: o.C, date })) ekle({ tur: "odeme", t: K(x.t) }); },
        iade: async () => {
          const f = o.id[x.h];
          if (!f?.id) return;
          const r = await dene("invoices", { kind: "sale_return", accountId: o.C, originalId: f.id, issueDate: date, lines: [satir(x.t, { originLineId: f.satir })], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true });
          if (!f.plan) kural(x.h, [...o.olan, { no: x.no, k: x.k, tur: "odeme", t: K(x.t), bag: f.id, iade: true }], r, o.sonKod);
          if (!r) return;
          o.id[x.no] = r.id;
          ekle({ tur: "odeme", t: K(x.t), bag: f.id, iade: true });
          if (f.plan) o.disi = "taksitli faturanın iadesi kartı küçültür";
        },
        iadeiptal: async () => { if (o.id[x.h] && await dene(`invoices/${o.id[x.h]}/cancel`, { reason: "x", force: true, cashForce: true, stockForce: true })) cikar(x.h); },
        iptal: async () => {
          const f = o.id[x.h];
          if (!f?.id || f.iptal) return;
          const r = await dene(`invoices/${f.id}/cancel`, { reason: "x", force: true, cashForce: true, stockForce: true });
          kural(x.h, o.olan.filter(y => y.no !== x.h), r, o.sonKod);
          if (r) { f.iptal = true; cikar(x.h); }
        },
      };
      await islem[x.a]();
    };
    const son = Math.max(...cariler.flatMap(o => o.adim.map(x => x.k)));
    for (let k = 1; k <= son; k++) {
      D.gun(gun(k));
      for (const o of cariler) for (const x of o.adim) if (x.k === k) await yap(o, x);
    }
    D.gun(gun(son + 1));
    await D.mutabakat("dizi sonu");
    for (const o of cariler) {
      const { totals } = await D.oku(`accounts/${o.C}`);
      o.kalan = {};
      o.sira = [];
      for (const x of o.adim) {
        const f = o.id[x.no];
        if (!f?.id || f.iptal || !["fatura", "taksitli"].includes(x.a)) continue;
        if (f.plan) for (const i of (await D.oku(`plans/${f.plan}`)).items) o.kalan[`plan:${f.plan}:${i.id}`] = K(i.remaining);
        else o.kalan[`inv:${f.id}`] = K((await D.oku(`invoices/${f.id}`)).open);
      }
      o.gorunen = `bakiye ${totals.balance} gecikmiş ${totals.overdueDebt} kalan ${Object.values(o.kalan).map(n => n / 100).join(", ")}`;
      if (o.disi) { sonuc.modelDisi += 1; continue; }
      sonuc.model += 1;
      const m = modelKalan(o);
      // Dökümün sonucu değiştirdiği diziler (dökümsüz model başka sayı verir): bu sayı 0'sa ölçü dişsizdir.
      if (JSON.stringify(m.kalan) !== JSON.stringify(modelKalan({ olan: o.olan.map(y => ({ ...y, dokum: null })) }).kalan)) sonuc.dokumEtkili += 1;
      const beklenen = Object.keys(o.kalan).map(key => (m.kalan[key] ?? 0) / 100).join(", ");
      const bugun = Date.parse(gun(son + 1)) / 86_400_000;
      const gecikmis = m.borc.reduce((t, b) => t + (b.v < bugun ? b.left : 0), 0) / 100;
      const acikVar = o.kayit.some(r => r.acik && r.kalan > 0);
      if (beklenen !== Object.values(o.kalan).map(n => n / 100).join(", ") || (!acikVar && gecikmis !== Number(totals.overdueDebt))) sonuc.modelFark.push(`#${o.n}${o.kim} ${o.gorunen} · model: gecikmiş ${acikVar ? "-" : gecikmis} kalan ${beklenen} · ${o.adim.map(yaz).join(" · ")} · ret ${o.ret.join(", ")}`);
    }
    for (let i = 0; i < cariler.length; i++) {
      const [a, b] = [cariler[i], cariler[i + 1]];
      if (!a.ciftli || a.kim !== "A") continue;
      if (a.ret.filter(r => !r.startsWith("çift")).join() !== b.ret.join() || a.ret.some(r => r.startsWith("çift"))) { sonuc.retFarkli += 1; continue; }
      const ayni = a.gorunen === b.gorunen;
      if (a.pencere) { sonuc.pencerede += 1; if (!ayni) sonuc.pencereFark.push(`#${a.n} ${a.gorunen} · ikizi: ${b.gorunen} · ${a.adim.map(yaz).join(" · ")}`); continue; }
      sonuc.ikiz += 1;
      if (!ayni) sonuc.ikizFark.push(`#${a.n} ${a.gorunen} · ikizi: ${b.gorunen} · ${a.adim.map(yaz).join(" · ")}`);
    }
    return sonuc;
  } finally {
    await D.close();
  }
}
